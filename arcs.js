// ---- Electric arcs and what they leave behind ----
// A battery short is refused: the lug strikes an arc on the terminal, springs back and stays loose. Every other
// short strikes where the wrong conductor is landed, then the breaker or the fuse clears it.
// Each strike burns the terminal a little more. The marks stay until Restore.
const BURN_MAX=16,burns=new Map(),burnU={
 uBurn:{value:Array.from({length:BURN_MAX},()=>new T.Vector4(0,0,0,1))},uHeat:{value:new Float32Array(BURN_MAX)},uBurnN:{value:0},
 uArc:{value:new T.Vector4(0,0,0,0)},uArcTint:{value:new T.Vector4(.90,.88,1,2200)},uHot:{value:new T.Vector4(0,0,0,0)}
};
const arcGroup=new T.Group(),arcs=[];let arcTurn=0;
scene.add(arcGroup);
// Soot, tempered metal and sagging plastic are worked out per pixel around each strike, so they follow the real shapes.
const BURN_HEAD=`
uniform vec4 uBurn[${BURN_MAX}];uniform float uHeat[${BURN_MAX}];uniform int uBurnN;
varying vec3 vBurnAt;
float bh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float bn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
function burnable(m,mat){
 if(!m||m.userData.burn||!(m.isMeshStandardMaterial||m.isMeshPhongMaterial)||m.transparent)return;
 m.userData.burn=true;
 const plastic=!/steel|(^|\.)al$|pewter|brass|copper|^lug|^bezel$/.test(mat||''),old=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.onBeforeCompile=(s,r)=>{
  old.call(m,s,r);Object.assign(s.uniforms,burnU);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aBurn;varying float vLug;\n'+BURN_HEAD).replace('#include <project_vertex>',`
  vLug=aBurn;
  vBurnAt=(modelMatrix*vec4(transformed,1.)).xyz;
  ${plastic?`for(int i=0;i<${BURN_MAX};i++){
   if(i>=uBurnN)break;
   float d=length((vBurnAt-uBurn[i].xyz)*vec3(1.,1.,.55))/(uBurn[i].w*.95);
   if(d<1.){
    // Softened plastic slumps and its edges run into beads.
    float soft=uHeat[i]*(1.-d*d);
    transformed.z-=soft*(1.7+2.6*bn(vBurnAt*.42));
    transformed.xy+=soft*1.7*(vec2(bn(vBurnAt*.5+7.),bn(vBurnAt*.5+31.))-.5);
   }
  }`:''}
  #include <project_vertex>`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 uArc,uHot,uArcTint;varying float vLug;\n'+BURN_HEAD+'float soot,temper;').replace('#include <alphamap_fragment>',`
  #include <alphamap_fragment>
  soot=0.;temper=0.;
  if(uBurnN>0||vLug>0.){
   float grit=bn(vBurnAt*.75)*.6+bn(vBurnAt*2.3)*.4;
   for(int i=0;i<${BURN_MAX};i++){
    if(i>=uBurnN)break;
    float d=length((vBurnAt-uBurn[i].xyz)*vec3(1.,1.,.6))/uBurn[i].w;
    if(d>1.6)continue;
    float e=d+(grit-.5)*.42;
    soot=max(soot,uHeat[i]*(1.-smoothstep(.3,1.25,e)));
    temper=max(temper,uHeat[i]*(1.-smoothstep(.8,1.45,e)));
   }
   // A lug keeps its own soot wherever it is moved.
   soot=max(soot,smoothstep(.12,.95,vLug));temper=max(temper,min(1.,vLug*1.25));
   ${plastic?`diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.27,.26,.25),temper*.85);
    // Black mouldings turn chalky and blistered around the strike.
    diffuseColor.rgb+=vec3(.022,.021,.020)*temper*(1.-soot*.8)*smoothstep(.38,.72,grit);`
    :`diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(vec3(.50,.485,.47),vec3(.13,.127,.123),smoothstep(.05,.5,temper)),min(1.,temper*2.6));`}
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.011,.010,.009)+.02*grit,min(.95,soot*1.12));
  }`).replace('#include <metalnessmap_fragment>',`
  #include <metalnessmap_fragment>
  roughnessFactor=mix(roughnessFactor,.93,min(1.,max(soot*1.2,temper*.8)));metalnessFactor*=1.-.85*min(1.,max(soot*1.2,temper*.8));`).replace('#include <opaque_fragment>',`
  if(uArc.w>0.){
   vec3 toArc=uArc.xyz-vBurnAt;float far=length(toArc);
   float facing=.3+.7*max(0.,dot(normalize(normal),normalize((viewMatrix*vec4(toArc,0.)).xyz)));
   outgoingLight+=(diffuseColor.rgb*.85+.03)*uArcTint.rgb*uArc.w*facing/(1.+far*far/uArcTint.w);
  }
  if(uHot.w>0.){
   // The contact keeps glowing and cools from yellow through orange to dull red.
   float h=uHot.w*(1.-smoothstep(1.2,5.4,length((uHot.xyz-vBurnAt)*vec3(1.,1.,.7))+2.2*(bn(vBurnAt*1.4)-.5)));
   outgoingLight+=vec3(3.1,1.25*h,.42*h*h)*h*h;
  }
  #include <opaque_fragment>`)
 };
 m.customProgramCacheKey=()=>key+'|burn'+(plastic?1:0);m.needsUpdate=true
}
function prepareBurns(){for(const [mesh,hi,lo] of catalog)for(const m of [hi,lo])burnable(m,mesh.userData.mat)}
function writeBurns(){
 if(typeof EV_PREFS==='object'&&EV_PREFS&&EV_PREFS.scorch===false){burnU.uBurnN.value=0;dirty=true;return}
 let i=0;
 for(const [s,q] of burns){if(i>=BURN_MAX)break;burnU.uBurn.value[i].set(s.at[0],-s.at[1],s.at[2]+.5,7.6+6.6*q);burnU.uHeat.value[i++]=q}
 burnU.uBurnN.value=i;dirty=true
}
// Soot on the struck end itself: worked out once on its rest shape and carried with it.
const lugBurn=new Map();
function burnLug(w,amount){
 const ref=w?.refs?.[0];if(!ref||w.refs.length!==1||w.group)return;
 const key=w.id,q=Math.min(1,(lugBurn.get(key)?.q||0)+amount),home=leadVec(ref.p);lugBurn.set(key,{w,q});
 paintLug(ref.tag,home,typeof EV_PREFS==='object'&&EV_PREFS&&EV_PREFS.scorch===false?0:q)
}
window._evSyncScorch=()=>{
 writeBurns();
 const hide=typeof EV_PREFS==='object'&&EV_PREFS&&EV_PREFS.scorch===false;
 for(const [,v] of lugBurn){const ref=v.w?.refs?.[0];if(ref)paintLug(ref.tag,leadVec(ref.p),hide?0:v.q)}
 dirty=true;
};
function paintLug(tag,home,q){
 for(const m of G[tag]?.children||[]){
  if(!RIGID_MAT.test(m.userData.mat||''))continue;
  const p=m.userData.rest||m.geometry.attributes.position.array,n=p.length/3,a=new Float32Array(n);
  for(let i=0;i<n;i++){
   const x=p[3*i],y=p[3*i+1],z=p[3*i+2],far=Math.hypot(x-home.x,y-home.y,z-home.z),grain=.84+.16*Math.sin(x*1.9+y*1.3)*Math.sin(y*2.1-z*1.7);
   a[i]=q*grain*(1-smooth((far-5)/(7+7*q)))
  }
  const put=(g,o)=>{
   let b=g.attributes.aBurn;if(!b)g.setAttribute('aBurn',b=new T.BufferAttribute(new Float32Array(g.attributes.position.count),1));
   // Both ends of a wire can share one mesh; only this end is written.
   for(let i=0;i<n;i++)if(Math.hypot(p[3*i]-home.x,p[3*i+1]-home.y,p[3*i+2]-home.z)<16)b.array[o+i]=a[i];
   b.needsUpdate=true
  };
  put(m.geometry,0);if(m.userData.pool)put(m.userData.pool.pooled,m.userData.pool.offset)
 }
 dirty=true
}
const lugsAt=s=>terminals.filter(u=>!u.blank&&!u.group&&u.refs?.length===1&&!isOpen(u)&&(target(u)===s||s.screw&&target(u)?.screw===s.screw));
function burn(s,amount){
 for(const u of lugsAt(s))burnLug(u,amount);
 const q=Math.min(1,(burns.get(s)||0)+amount);burns.delete(s);burns.set(s,q);
 if(burns.size>BURN_MAX)burns.delete(burns.keys().next().value);
 writeBurns();renderer.shadowMap.needsUpdate=true
}
function clearBurns(){burns.clear();writeBurns();for(const {w} of lugBurn.values())paintLug(w.refs[0].tag,leadVec(w.refs[0].p),0);lugBurn.clear()}
// ---- The strike ----
const softDisc=(()=>{
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);
 r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.12,'rgba(255,255,255,.82)');r.addColorStop(.35,'rgba(255,255,255,.22)');r.addColorStop(1,'rgba(255,255,255,0)');
 g.fillStyle=r;g.fillRect(0,0,128,128);return new T.CanvasTexture(c)
})();
function billboard(size,color,add){
 const s=new T.Sprite(new T.SpriteMaterial({map:softDisc,color,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,toneMapped:false}));
 s.scale.setScalar(size);s.raycast=()=>{};return s
}
const puffTex=(()=>{
 // Billowing smoke: many soft lobes, denser in the middle.
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');let q=7;const rnd=()=>(q=(q*16807)%2147483647)/2147483647;
 for(let i=0;i<46;i++){const a=rnd()*6.283,d=38*Math.sqrt(rnd()),x=64+Math.cos(a)*d,y=64+Math.sin(a)*d,h=8+17*rnd()*(1-d/60),r=g.createRadialGradient(x,y,0,x,y,h);r.addColorStop(0,'rgba(255,255,255,.17)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)}
 return new T.CanvasTexture(c)
})();
// Timed against footage of a real 48 V 240 Ah lithium bank being shorted: a burnt-out white core with a violet fringe, a
// shower of orange molten metal, then white droplets thrown up that hang and fall, a glowing contact and rolling grey smoke.
const ARC={
 battery:{life:470,light:7.5,size:120,orange:300,white:70,speed:1,smoke:9,heat:1,dim:.7,burn:.85,sound:['blown'],gain:.92,rate:.88},
 main:{life:320,light:5.5,size:90,orange:190,white:36,speed:.85,smoke:6,heat:.85,dim:.58,burn:.6,sound:['blown'],gain:.74,rate:1},
 low:{life:150,light:2,size:38,orange:40,white:5,speed:.5,smoke:2,heat:.45,dim:.12,burn:.34,sound:['blown'],gain:.46,rate:1.16}};
let lastArcSoundAt=-Infinity;
// Share of the soot that the struck terminal keeps; one 48 V short already leaves it visibly black.
const FIXED_SHARE=1;
const sparkLook=()=>new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
const dropLook=()=>new T.PointsMaterial({map:softDisc,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,sizeAttenuation:false,size:Math.max(3,Math.min(9,1.5*px))*renderer.getPixelRatio(),toneMapped:false});
// One of each thing a strike is drawn with, for prepareFirstUse(). Its materials are kept, so the shaders are too.
function arcSample(){
 const g=new T.Group(),geo=new T.BufferGeometry(),puff=billboard(1,0xffffff,false);puff.material.map=puffTex;
 for(const k of ['position','color'])geo.setAttribute(k,new T.Float32BufferAttribute(new Float32Array(6),3));
 g.add(billboard(1,0xffffff,true),puff,new T.LineSegments(geo,sparkLook()),new T.Points(geo,dropLook()));return g
}
function strike(s,kind='main',out=null){
 if(!s?.at)return;
 if(typeof window._evTriggerSurge==='function'){
  const pk=wiring.peak||wiring.amp||0;
  window._evTriggerSurge(kind==='fuse'?(pk||320):kind==='battery'?(pk||520):kind==='low'?42:(pk||340),kind==='low'?24:(ev.specs?.batteryV||48));
 }
 const k=ARC[kind],at=V(s.at[0],-s.at[1],s.at[2]+1.5),still=matchMedia('(prefers-reduced-motion:reduce)').matches,g=new T.Group(),t0=performance.now();
 const away=(out||V(0,0,1)).clone().normalize(),look=V(0,0,1).applyQuaternion(cam.quaternion);
 const halo=billboard(k.size,0x9b8cff,true),glare=billboard(k.size*.5,0xfff1e2,true),core=billboard(k.size*.2,0xffffff,true);
 [halo,glare,core].forEach((m,i)=>{m.material.depthTest=true;m.renderOrder=9;m.material.color.multiplyScalar([1.5,5,14][i]);m.position.copy(at).addScaledVector(look,6+i);g.add(m)});
 const n=still?0:k.orange+k.white,sp=[],line=new T.LineSegments(new T.BufferGeometry(),sparkLook());
 line.geometry.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(n*6),3));line.geometry.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(n*6),3));line.frustumCulled=false;line.raycast=()=>{};g.add(line);
 // Droplets are drawn as small discs so they keep a visible size at any zoom.
 const dots=new T.Points(new T.BufferGeometry(),dropLook());
 dots.geometry.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(n*3),3));dots.geometry.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(n*3),3));dots.frustumCulled=false;dots.raycast=()=>{};g.add(dots);
 for(let i=0;i<n;i++){
  const white=i>=k.orange,a=Math.random()*6.283,up=Math.random(),v=(white?120+150*Math.random():130+520*Math.random()**2.2)*k.speed,flat=Math.sqrt(1-up*up*.8);
  // Orange spray leaves during the whole burn, the white droplets at its end.
  sp.push({p:at.clone(),v:V(Math.cos(a)*v*flat*(white?.5:1),Math.sin(a)*v*flat*(white?.5:1),v*(white?1.15:.25+.8*up)).addScaledVector(away,45*k.speed),white,born:white?k.life*(.45+.5*Math.random()):k.life*.7*Math.random()**1.5,life:white?550+650*Math.random():220+480*Math.random(),tw:Math.random()*6.283})
 }
 const smoke=[];
 for(let i=0;i<(still?0:k.smoke);i++){
  const m=billboard(6,i%3===1?0x5d666d:0xd9dee3,false);m.material.map=puffTex;m.material.rotation=Math.random()*6.283;m.material.opacity=0;m.position.copy(at);
  smoke.push({m,lag:k.life*.25+i*150,life:2100+1500*Math.random(),dx:(Math.random()-.5)*34,dy:(Math.random()-.5)*34,h:70+70*Math.random(),spin:(Math.random()-.5)*1.1});g.add(m)
 }
 arcGroup.add(g);arcs.push({g,at,k,t0,last:t0,halo,glare,core,sp,line,dots,smoke,still});
 burn(s,k.burn*(out?FIXED_SHARE:1));
 if(ctx&&sound&&!document.hidden&&(kind!=='fuse'||performance.now()-lastArcSoundAt>=250)){const key=k.sound[arcTurn++%k.sound.length];lastArcSoundAt=performance.now();oneShot(key,(ctx.currentTime||0)+.004,k.gain,k.rate||1,Math.max(-.6,Math.min(.6,(at.x-focus.x)/900)))}
 dirty=true
}
let arcDim=0;
function arcFrame(t){
 if(!arcs.length)return;
 let light=0,where=null,heat=0,hotAt=null;arcDim=0;
 for(let i=arcs.length-1;i>=0;i--){
  const a=arcs[i],age=Math.max(0,t-a.t0),u=age/a.k.life,dt=Math.min(.05,Math.max(0,(t-a.last)/1000));a.last=t;
  // One strike: up at once, holds unevenly while the metal boils, then lets go. It never blinks on and off.
  const glow=u<1?(1-u**3)*(.84+.1*Math.sin(age*.061)+.06*Math.sin(age*.143+1)):0;
  if(glow*a.k.light>light){light=glow*a.k.light;where=a.at}
  const hot=a.k.heat*(u<1?1:Math.exp(-(age-a.k.life)/620));if(hot>heat){heat=hot;hotAt=a.at}
  // The eye and the camera close down for a moment and take about a second to recover.
  arcDim=Math.max(arcDim,a.k.dim*(u<1?Math.min(1,age/60):Math.max(0,1-(age-a.k.life)/950)**1.5));
  const blm=typeof graphicsCfg==='object'&&graphicsCfg?graphicsCfg.bloomLevel:'normal';
  const hOp=blm==='off'?.04:blm==='strong'?.95:.55;
  const gOp=blm==='off'?.22:blm==='strong'?1.25:.95;
  const hSc=blm==='off'?.32:blm==='strong'?1.95:1.0;
  const gSc=blm==='off'?.42:blm==='strong'?1.72:1.0;
  a.halo.material.opacity=hOp*glow;a.glare.material.opacity=Math.min(1,gOp*glow);a.core.material.opacity=Math.min(1,1.6*glow);
  a.halo.scale.setScalar(a.k.size*(.8+.3*glow)*hSc);a.glare.scale.setScalar(a.k.size*(.36+.2*glow)*gSc);
  const P=a.line.geometry.attributes.position,C=a.line.geometry.attributes.color,D=a.dots.geometry.attributes.position,E=a.dots.geometry.attributes.color;let alive=u<1||heat>.03;
  a.sp.forEach((s,j)=>{
   const w=(age-s.born)/s.life;
   if(w<0||w>=1){if(w<0)alive=true;P.setXYZ(2*j,a.at.x,a.at.y,a.at.z);P.setXYZ(2*j+1,a.at.x,a.at.y,a.at.z);C.setXYZ(2*j,0,0,0);C.setXYZ(2*j+1,0,0,0);E.setXYZ(j,0,0,0);D.setXYZ(j,a.at.x,a.at.y,a.at.z);return}
   alive=true;
   
   s.v.z-=2450*dt;s.v.multiplyScalar(1-(s.white?1.1:2.2)*dt);s.p.addScaledVector(s.v,dt);
   const floor=boardFloor(s.p.x,s.p.y)+.6;
   if(s.p.z<floor){s.p.z=floor;s.v.z=Math.abs(s.v.z)*.34;s.v.x*=.6;s.v.y*=.6}
   const f=1-w,len=s.white?.004:.016,tw=s.white?.75+.25*Math.sin(age*.05+s.tw):1;
   // Orange metal starts yellow-white and cools; the white droplets burn bright until they go out.
   const c=s.white?[1.9*tw*Math.min(1,f*3),1.75*tw*Math.min(1,f*2.4),1.55*tw*Math.min(1,f*2)]:[3.4*Math.min(1,f*2.2),1.15*f*(.3+f),.16*f*f*f];
   P.setXYZ(2*j,s.p.x,s.p.y,s.p.z);P.setXYZ(2*j+1,s.p.x-s.v.x*len,s.p.y-s.v.y*len,Math.max(s.p.z-s.v.z*len,boardFloor(s.p.x-s.v.x*len,s.p.y-s.v.y*len)+.6));
   C.setXYZ(2*j,c[0],c[1],c[2]);C.setXYZ(2*j+1,c[0]*.25,c[1]*.12,0);
   D.setXYZ(j,s.p.x,s.p.y,s.p.z);E.setXYZ(j,c[0]*(s.white?.9:.35),c[1]*(s.white?.9:.35),c[2]*(s.white?.9:.35))
  });P.needsUpdate=C.needsUpdate=D.needsUpdate=E.needsUpdate=true;
  for(const s of a.smoke){
   const v=(age-s.lag)/s.life;if(v<0){alive=true;continue}
   if(v<1){
    alive=true;const e=1-(1-v)**2;
    s.m.position.set(a.at.x+s.dx*e,a.at.y+s.dy*e+26*v,a.at.z+5+s.h*e);s.m.scale.setScalar(10+62*e);s.m.material.rotation+=s.spin*dt;
    s.m.material.opacity=.64*Math.min(1,v*9)*(1-v)**1.4
   }else s.m.material.opacity=0
  }
  if(!alive){a.g.traverse(o=>{if(o.isSprite)o.material.dispose();else if(o.geometry){o.geometry.dispose();o.material.dispose()}});arcGroup.remove(a.g);arcs.splice(i,1)}
 }
 if(!arcs.length)arcDim=heat=light=0;
 const q=burnU.uArc.value,h=burnU.uHot.value;q.w=light;if(where)q.set(where.x,where.y,where.z+9,light);h.w=heat>.03?heat:0;if(hotAt)h.set(hotAt.x,hotAt.y,hotAt.z,h.w);
 dirty=true
}
function clearArcs(){
 for(const a of arcs){a.g.traverse(o=>{if(o.isSprite)o.material.dispose();else if(o.geometry){o.geometry.dispose();o.material.dispose()}});arcGroup.remove(a.g)}
 arcs.length=0;shorting=null;arcDim=0;
 if(typeof burnU!=='undefined'){burnU.uArc.value.w=0;burnU.uHot.value.w=0}
 dirty=true
}
// ---- Battery terminals ----
const batteryPair=b=>b.short.length>1?'Batteries 1 and 2 were shorted together':'The + and − of Battery '+(b.short[0]+1)+' were shorted together';
// Make a connection. If it shorts live conductors the lug never gets under its screw: it strikes, is thrown back and
// goes back to its ordinary loosened place, everything else as before. A battery is always live; behind the breaker only while it is on.
// A short wired with the breaker off is accepted, and then the breaker drops the moment it is switched in.
const SHORT_HOLD=340;let shorting=null; // the lead on its way into a short
function connectSafely(w,s,apply){
 if(shorting)return false;
 const had=wiring.fault!=='none'||batteryScan().short.length>0||!!liveShort();
 const keep=[dest,bySlot,parked].map(m=>[m,[...m]]),open=[...wiring.open];
 apply();
 if(had)return true;
 const b=batteryScan(),battery=b.short.length>0;let hit=null;
 if(!battery){if(ev.hw.breakerA2){syncNet();hit=liveShort()}if(!hit)return true}
 for(const [m,list] of keep){m.clear();for(const [k,v] of list)m.set(k,v)}
 wiring.open.clear();for(const id of open)wiring.open.add(id);syncNet();
 const strikeNow=back=>{
  const low=hit&&/^(24 V|PLC)/.test(hit.reason);
  const kind=battery?'battery':low?'low':'main';strike(s,kind,back);burnLug(w,Math.min(1,ARC[kind].burn*1.5));syncNet();
  if(hit)clearShort(hit.blow,hit.reason,hit.peak,true);
  applyLeads();dirty=true;update();
  raiseDanger(battery?batteryPair(b)+'. The terminal arced and the wire was thrown off. Unplug a battery or choose another terminal.'
   :(low?'The 24 V supply was shorted':/phase/.test(hit.reason)?'Two motor phases were shorted':/reversed/.test(hit.reason)?'The supply was connected in reverse':'The 48 V supply was shorted')+'. The terminal arced and the wire was thrown off. The '+(hit.blow?(wiring.fuseRating||50)+' A fuse blew.':(wiring.breakerRating||63)+' A breaker tripped.'))
 };
 if(w.refs?.length!==1||w.group){strikeNow(null);return false}
 // The lug is carried over and lowered until its metal rests on the metal there. It strikes on that contact, stays
 // on it for a moment and swings back to where a click on its own screw would leave it.
 const from=target(w),back=unseatOffset(w,w.refs[0].p,w.refs[0].q),touch=contactPose(w,s);
 const stack=[...onTop],unstack=()=>{onTop.clear();for(const [k,v] of stack)onTop.set(k,v)},mine=()=>parked.get(w)===touch&&isOpen(w);
 wiring.open.add(w.id);if(s!==from)carryOver(w,from,s,null);
 w._arc={base:620,leave:V(0,0,20),land:V(0,0,16)};
 shorting=w;parked.set(w,touch);syncNet();applyLeads();dirty=true;update();
 const settle=()=>{shorting=null;if(parked.get(w)===touch)parked.delete(w);unstack();syncNet();applyLeads();dirty=true;update()};
 paceLead(w,mine,()=>{
  // Picked up again, restored or switched off on the way: nothing touches.
  if(!mine()||hit&&!ev.hw.breakerA2)return settle();
  strikeNow(back);let held=0,last=performance.now();
  const hold=()=>{
   const now=performance.now();held+=Math.min(60,now-last);last=now;
   if(mine()&&held<SHORT_HOLD){dirty=true;return requestAnimationFrame(hold)}
   if(mine())w._arc={base:950,soft:true,leave:slotOutAxis(s).multiplyScalar(10).setZ(20),land:V(0,0,12)};
   settle();paceLead(w,()=>isOpen(w)&&!parked.has(w)&&lead!==w,()=>{})
  };
  requestAnimationFrame(hold)
 });
 return false
}
// Follow one lead's move to its end. A frame that takes long holds the lug where it was, so no part of it is skipped.
function paceLead(w,going,done){
 const go=leadAnim.get(w.id+'|'+w.refs[0].tag);let last=performance.now();
 if(!go||!leadsReady){setTimeout(done,0);return}
 const step=()=>{
  const now=performance.now(),late=now-last-120;last=now;
  if(late>0&&go.t0+go.dur>now-late)go.t0+=late;
  if(going()&&now<go.t0+go.dur){dirty=true;requestAnimationFrame(step)}else done()
 };
 requestAnimationFrame(step)
}
// Where wire w, lowered onto slot s from above, first meets the metal there: the screw, its washer, or a lug under it.
const BARE=/^(lug|copper|bullet)(\.|$)/;
// Highest landing of points P (x, y, z in a row) on faces Q (nine numbers each), met going down (way -1) or up (way 1).
// Each pair is worked out exactly as Ray.intersectTriangle does it; the points are sorted into a grid in plan, so a
// face only visits those over or under it. A face standing on edge to within rounding still visits them all.
function landing(P,Q,way){
 const TOP=60,n=P.length/3;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,rise=-1e9;
 for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 const size=Math.max(1,(x1-x0)/64,(y1-y0)/64),nx=Math.floor((x1-x0)/size)+1,ny=Math.floor((y1-y0)/size)+1;
 const from=new Int32Array(nx*ny+1),cell=new Int32Array(n),S=new Float64Array(3*n);
 for(let i=0;i<n;i++)from[(cell[i]=Math.floor((P[3*i]-x0)/size)*ny+Math.floor((P[3*i+1]-y0)/size))+1]++;
 for(let k=0;k<nx*ny;k++)from[k+1]+=from[k];
 const put=from.slice();for(let i=0;i<n;i++){const o=3*put[cell[i]]++;S[o]=P[3*i];S[o+1]=P[3*i+1];S[o+2]=P[3*i+2]}
 for(let t=0;t<Q.length;t+=9){
  const ax=Q[t],ay=Q[t+1],az=Q[t+2],ux=Q[t+3]-ax,uy=Q[t+4]-ay,uz=Q[t+5]-az,vx=Q[t+6]-ax,vy=Q[t+7]-ay,vz=Q[t+8]-az;
  const X=uy*vz-uz*vy,Y=uz*vx-ux*vz,Z=ux*vy-uy*vx;let D=way*Z;if(!D)continue;
  const s=D>0?1:-1;D*=s;
  const all=D<1e-9,E=.01,bx=Q[t+3],by=Q[t+4],cx=Q[t+6],cy=Q[t+7];
  const l=all?x0:Math.min(ax,bx,cx)-E,r=all?x1:Math.max(ax,bx,cx)+E,b=all?y0:Math.min(ay,by,cy)-E,u=all?y1:Math.max(ay,by,cy)+E;
  if(l>x1||r<x0||b>y1||u<y0)continue;
  const i0=Math.max(0,Math.floor((l-x0)/size)),i1=Math.min(nx-1,Math.floor((r-x0)/size)),j0=Math.max(0,Math.floor((b-y0)/size)),j1=Math.min(ny-1,Math.floor((u-y0)/size));
  for(let i=i0;i<=i1;i++)for(let o=3*from[i*ny+j0],e=3*from[i*ny+j1+1];o<e;o+=3){
   const oz=S[o+2]-way*TOP,gx=S[o]-ax,gy=S[o+1]-ay,f=s*(way*(gx*vy-gy*vx));if(f<0)continue;
   const g=s*(way*(ux*gy-uy*gx));if(g<0||f+g>D)continue;
   const q=-s*(gx*X+gy*Y+(oz-az)*Z);if(q<0)continue;
   const z=oz+way*(q/D),h=way<0?z-S[o+2]:S[o+2]-z;if(h>rise)rise=h
  }
 }
 return rise
}
function contactPose(w,s){
 const seat=seatDelta(w,s),axis=slotOutAxis(s),fallback=seat.clone().addScaledVector(axis,8.5).setZ(seat.z+1.2),tag=w.refs[0].tag;
 if(w.box||s.box)return fallback;
 const at=leadVec(s.at),tri=[],ends=[];
 const take=(m,pos)=>{
  const ix=m.geometry.index?.array,n=ix?ix.length:pos.length/3,near=o=>Math.abs(pos[o]-at.x)<15&&Math.abs(pos[o+1]-at.y)<15&&Math.abs(pos[o+2]-at.z)<16;
  for(let t=0;t<n;t+=3){
   const a=3*(ix?ix[t]:t),b=3*(ix?ix[t+1]:t+1),c=3*(ix?ix[t+2]:t+2);if(!near(a)&&!near(b)&&!near(c))continue;
   tri.push(pos[a],pos[a+1],pos[a+2],pos[b],pos[b+1],pos[b+2],pos[c],pos[c+1],pos[c+2])
  }
 };
 const cx0=Math.floor((at.x-15)/STEEL_CELL),cx1=Math.floor((at.x+15)/STEEL_CELL),cy0=Math.floor((at.y-15)/STEEL_CELL),cy1=Math.floor((at.y+15)/STEEL_CELL);
 for(const {m,pos,cells} of steelGrid())if([cx0,cx1].some(x=>[cy0,cy1].some(y=>cells.get(x*4096+y)?.v.length)))take(m,pos);
 const others=new Set(terminals.filter(u=>u!==w&&!u.blank&&!u.group&&u.refs?.length===1&&!isOpen(u)&&target(u)&&(target(u)===s||s.screw&&target(u).screw===s.screw)).map(u=>u.refs[0].tag));
 for(const o of others)for(const m of G[o]?.children||[])if(BARE.test(m.userData.mat||''))take(m,m.geometry.attributes.position.array);
 // Height at which each point of the lug would land on each face below it; the highest landing is the contact.
 const home=leadVec(w.refs[0].p),d=seat.clone().addScaledVector(axis,3.5),lug=[];
 for(const m of G[tag]?.children||[]){
  if(!BARE.test(m.userData.mat||''))continue;const p=m.userData.rest||m.geometry.attributes.position.array,ix=m.geometry.index?.array,n=ix?ix.length:p.length/3;
  for(let i=0;i<p.length;i+=3)if(Math.hypot(p[i]-home.x,p[i+1]-home.y,p[i+2]-home.z)<14)ends.push(p[i]+d.x,p[i+1]+d.y,p[i+2]+d.z);
  for(let t=0;t<n;t+=3){
   const a=3*(ix?ix[t]:t);if(Math.hypot(p[a]-home.x,p[a+1]-home.y)>=16)continue;
   for(let k=0;k<3;k++){const o=3*(ix?ix[t+k]:t+k);lug.push(p[o]+d.x,p[o+1]+d.y,p[o+2]+d.z)}
  }
 }
 if(!tri.length||!ends.length)return fallback;
 // The other way round: corners of the terminal metal under the flat of the lug.
 const rise=Math.max(landing(ends,tri,-1),landing(tri,lug,1));
 if(rise<-3||rise>16)return fallback;
 d.z+=rise+.05;return d
}
// The place where a 48 V, 24 V or phase short strikes.
function shortSlot(c,upstream,phase){
 const by=n=>terminals.find(t=>t.title===n);
 if(wiring.fault==='shortA'&&upstream&&!c.faultA)return by('TB2 · 48 V +');
 // A downstream load short (shortB) clears inside the F1 S-link window (handled by fusefx.js),
 // NOT as an external arc on the tightly bolted Fuse · OUT + stud.
 if(wiring.fault==='shortB'&&!upstream&&!c.faultB&&!phase)return null;
 const off=t=>!t.group&&!t.blank&&!isOpen(t)&&target(t)!==t;
 const w=phase&&terminals.find(t=>/^phase/.test(t.net)&&off(t))||c.shortAt||terminals.find(off);
 return w&&target(w)
}
function strikeShort(c,upstream,phase){
 const s=shortSlot(c,upstream,phase),text=upstream?c.faultA:c.faultB;
 if(s)strike(s,/^(24 V|PLC)/.test(text||'')?'low':'main')
}
