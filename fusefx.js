// F1 opens the way a link does: the narrow strip runs from dull red to yellow-white, softens and sags, then parts.
// A short arc burns between the two ends inside the window, they draw back into beads, and metal smoke stays on the glass.
// Slowed down to be seen. The circuit opens immediately. The camera sees the slower thermal afterglow.
let fuseFx=null;
function initFuseFx(){
if(!G.fuseLink||!hardware.cartridge)return;
const ARC_MS=165,MID=[20,-835.5],SLOT={at:[20,835.5,16.4]},link=G.fuseLink,still=matchMedia('(prefers-reduced-motion:reduce)').matches,listeners=[];
ARC.fuse={life:ARC_MS,light:3,size:8,orange:0,white:0,speed:.1,smoke:2,heat:0,dim:0,burn:0,sound:['blown'],gain:.6,rate:1.08};
const ease=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
let seed=41;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const U={fHeat:{value:0},fEnds:{value:new T.Vector4(MID[0],MID[1],MID[0],MID[1])},fChar:{value:0}};
const RAMP=`vec3 hotMetal(float t){vec3 c=mix(vec3(.16,.006,.001),vec3(.85,.05,.004),smoothstep(.08,.4,t));c=mix(c,vec3(2.1,.5,.035),smoothstep(.4,.7,t));return mix(c,vec3(3.6,2.3,.95),smoothstep(.7,1.,t));}
float nearEnd(vec2 p){return min(length(p-fEnds.xy),length(p-fEnds.zw));}`;
const core=new T.Group();core.visible=false;scene.add(core);
const add=(m,order)=>{m.raycast=()=>{};m.renderOrder=order;m.userData.mat='floor.glow';m.frustumCulled=false;core.add(m);return m};
// ---- The strip itself, in two halves that can neck, part and bead ----
const src=[];link.traverse(m=>{if(m.isMesh)src.push(m)});
// Follows the link's own material, which changes with the graphics setting.
const metals=new Map(),metalOf=from=>{
 if(metals.has(from))return metals.get(from);
 const metal=from.clone();metals.set(from,metal);
metal.onBeforeCompile=(s,r)=>{
 from.onBeforeCompile.call(metal,s,r);Object.assign(s.uniforms,U);
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float fHeat,fChar;uniform vec4 fEnds;\n'+RAMP).replace('#include <alphamap_fragment>',`#include <alphamap_fragment>
  float fNear=nearEnd(vBurnAt.xy),fGrit=bn(vBurnAt*3.1)*.6+bn(vBurnAt*8.)*.4;
  diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.34,.27,.22),vec3(.72,.58,.46),smoothstep(.25,.75,fGrit)*smoothstep(.2,2.,fNear)),fChar);`)
 .replace('#include <colorspace_fragment>',`{float t=fHeat*exp(-fNear*fNear/9.)*(.86+.28*fGrit);
  float rim=.6+.4*max(0.,dot(normalize(normal),normalize(vViewPosition)));
  gl_FragColor.rgb=mix(gl_FragColor.rgb,hotMetal(t)*rim,smoothstep(.05,.34,t));}
  #include <colorspace_fragment>`)
};
 metal.customProgramCacheKey=()=>from.customProgramCacheKey()+'|fuse';return metal
};
const RING=16,ROWS=22,A=[18.99,-833.68],B=[21.01,-837.32],half=[0,1].map(i=>{
 const g=new T.BufferGeometry(),ix=[];g.setAttribute('position',new T.BufferAttribute(new Float32Array(RING*ROWS*3),3));
 for(let r=0;r<ROWS-1;r++)for(let k=0;k<RING;k++){const a=r*RING+k,b=r*RING+(k+1)%RING,c=a+RING,d=b+RING;i?ix.push(a,c,b,b,c,d):ix.push(a,b,c,b,d,c)}
 g.setIndex(ix);const wob=Array.from({length:6},()=>rnd()*6.283),m=add(new T.Mesh(g,metalOf(src[0].material)),0);return {g,m,wob,end:i?B:A,keep:i?.34:.52,bead:i?.66:.56}
});
// soft: how far it has softened, 0..1. gone: how far the ends have drawn back, 0..1.
function shape(soft,gone){
 half.forEach((h,i)=>{
  const P=h.g.attributes.position.array,reach=mix(1,h.keep,gone),dx=MID[0]-h.end[0],dy=MID[1]-h.end[1];
  for(let r=0;r<ROWS;r++){
   const s=r?1-(1-(r-1)/(ROWS-2))**1.7:-.012,u=s*reach,tip=clamp((s-.72)/.28,0,1),cap=gone?mix(1,Math.sqrt(Math.max(0,1-tip*tip)),Math.min(1,gone*3)):1;
   const neck=1-.62*soft*(1-gone)*Math.exp(-(((1-u)/.3)**2)),round=ease(.25,.8,s)*gone;
   const W=mix(1.04*neck,h.bead,round)*cap,H=mix(.25*(1-.25*soft*(1-gone)),.46,round)*cap,sag=-.34*soft*u*u*(1-gone)-.1*round;
   const cx=h.end[0]+dx*u+gone*.22*Math.sin(h.wob[0]+s*3)*s,cy=h.end[1]+dy*u,p=mix(.28,1,Math.max(round,soft*.5*Math.max(0,s)));
   for(let k=0;k<RING;k++){
    const q=k/RING*6.2832+.196,c=Math.cos(q),z=Math.sin(q),lump=1+gone*Math.max(0,s)*(.13*Math.sin(2*q+h.wob[1]+s*4)+.08*Math.sin(3*q+h.wob[2]-s*7)),o=3*(r*RING+k);
    P[o]=cx+Math.sign(c)*Math.abs(c)**p*W*lump;P[o+1]=cy+gone*.16*Math.sin(q*2+h.wob[3])*Math.max(0,s);P[o+2]=16.33+sag+Math.sign(z)*Math.abs(z)**p*H*lump
   }
  }
  h.g.attributes.position.needsUpdate=true;h.g.computeVertexNormals();
  const e=reach;U.fEnds.value.setComponent(2*i,gone?h.end[0]+dx*e:MID[0]);U.fEnds.value.setComponent(2*i+1,gone?h.end[1]+dy*e:MID[1])
 })
}
// ---- Heat running back into the blade ----
const skin=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:U,
 vertexShader:'varying vec3 at;void main(){vec4 p=modelMatrix*vec4(position,1.);at=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
 fragmentShader:'uniform float fHeat,fChar;uniform vec4 fEnds;varying vec3 at;\n'+RAMP+`void main(){
  float d=nearEnd(at.xy),t=fHeat*exp(-d*d/13.);vec3 c=hotMetal(t);float a=smoothstep(.07,.42,t)*.94;
  // Straw and brown oxide where the brass has been hot.
  float ox=fChar*exp(-d*d/20.)*.55;gl_FragColor=vec4(mix(vec3(.055,.034,.02),c,a/max(.001,a+ox*(1.-a))),a+ox*(1.-a));
  #include <colorspace_fragment>
 }`});
for(const h of half)h.glow=add(new T.Mesh(h.g,skin),4);
for(const m of hardware.cartridge.children){if(m.userData.mat!=='brass')continue;const p=m.geometry.attributes.position.array,ix=m.geometry.index.array,out=[];for(let i=0;i<ix.length;i+=3){let y=0,x=0;for(let k=0;k<3;k++){x+=p[3*ix[i+k]]/3;y+=p[3*ix[i+k]+1]/3}if(Math.abs(y+835.5)<16&&Math.abs(x-20)<7)for(let k=0;k<3;k++)out.push(...p.slice(3*ix[i+k],3*ix[i+k]+3))}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(out,3));add(new T.Mesh(g,skin),4)}
// ---- On the glass: metal smoke that stays, and the light of the arc filling the window ----
const LONG=17.5,WIDE=4.6;
function pane(draw,z,order,opt){
 const c=document.createElement('canvas');c.width=512;c.height=136;const g=c.getContext('2d');g.beginPath();g.roundRect(1,1,510,134,66);g.clip();draw(g);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 const m=add(new T.Mesh(new T.PlaneGeometry(LONG,WIDE),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false,opacity:0,...opt})),order);m.rotation.z=Math.PI/2;m.position.set(MID[0],MID[1],z);return m
}
const blot=(g,x,y,r,col,a,sx=1)=>{g.save();g.translate(x,y);g.scale(sx,1);const q=g.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,`rgba(${col},${a})`);q.addColorStop(.55,`rgba(${col},${a*.55})`);q.addColorStop(1,`rgba(${col},0)`);g.fillStyle=q;g.fillRect(-r,-r,2*r,2*r);g.restore()};
const smoke=pane(g=>{
 blot(g,256,70,120,'26,20,16',.55,1.9);
 for(let i=0;i<120;i++){const far=rnd()**1.5,a=rnd()*6.283;blot(g,256+Math.cos(a)*far*235,68+Math.sin(a)*(20+far*60),7+26*rnd(),rnd()<.25?'74,58,44':'20,16,13',(.3-.2*far)*(.5+rnd()),1+rnd()*1.4)}
 // Thrown metal: fine streaks and specks leading away from the gap.
 for(let i=0;i<150;i++){const a=rnd()*6.283,d=24+190*rnd()**1.6,x=256+Math.cos(a)*d*1.15,y=68+Math.sin(a)*d*.42,l=1+7*rnd();g.strokeStyle=rnd()<.3?`rgba(176,150,112,${.25+.35*rnd()})`:`rgba(14,11,9,${.35+.4*rnd()})`;g.lineWidth=.7+1.7*rnd();g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l*.5);g.stroke()}
 g.globalCompositeOperation='destination-out';blot(g,256,70,52,'0,0,0',.4,1.4);for(let i=0;i<9;i++)blot(g,60+400*rnd(),20+100*rnd(),10+20*rnd(),'0,0,0',.3,1.5)
},17.985,5);
const flash=pane(g=>{blot(g,256,68,250,'170,205,255',.55,1.1);blot(g,256,68,120,'225,238,255',.9,1.2)},17.99,7,{blending:T.AdditiveBlending});
// ---- The arc: a crooked, restless channel between the two ends ----
const beads=Array.from({length:11},(_,i)=>{const s=billboard(1,0xffffff,true);s.material.depthTest=true;return add(s,8)});
const spill=billboard(26,0x9fc4ff,true);spill.material.depthTest=false;add(spill,9);spill.position.set(MID[0],MID[1],20);
const ember=billboard(9,0xff6a1c,true);add(ember,6);ember.position.set(MID[0],MID[1],19);
// ---- Molten drops, caught by the glass and the blade ----
const N=20,drops=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),new T.MeshBasicMaterial({toneMapped:false}),N),D=[],mat=new T.Matrix4(),col=new T.Color();add(drops,3);
function throwDrops(){
 D.length=0;for(let i=0;i<N;i++){const a=(rnd()<.5?1.571:-1.571)+(rnd()-.5)*1.9,v=16+95*rnd()**1.6;D.push({x:MID[0]+(rnd()-.5)*1.4,y:MID[1]+(rnd()-.5)*1.6,z:16.9+.5*rnd(),vx:Math.cos(a)*v*.5,vy:Math.sin(a)*v,vz:(rnd()-.35)*30,r:.07+.17*rnd()**2,cool:380+650*rnd(),age:0,held:false})}
}
function stepDrops(ms){
 const dt=Math.min(.04,ms/1000);
 D.forEach((d,i)=>{
  d.age+=ms;
  if(!d.held){
   d.vx*=1-3*dt;d.vy*=1-3*dt;d.vz-=160*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;
   if(d.x<17.95||d.x>22.05){d.x=clamp(d.x,17.95,22.05);d.vx*=-.3}if(d.y>-827.5||d.y<-843.5){d.y=clamp(d.y,-843.5,-827.5);d.held=true}
   if(d.z>17.8){d.z=17.8;if(d.r<.13)d.held=true;else d.vz*=-.3}
   if(d.z<16.62+d.r*.5){d.z=16.62+d.r*.5;if(Math.abs(d.vz)<9)d.held=true;d.vz*=-.35;d.vx*=.6;d.vy*=.6}
  }
  const q=Math.exp(-d.age/d.cool*2.2),long=d.held?1:1+Math.min(3,Math.abs(d.vy)*.05);
  mat.makeScale(d.r,d.r*long,d.r*(d.held?.7:1));mat.setPosition(d.x,d.y,d.z);drops.setMatrixAt(i,mat);
  drops.setColorAt(i,col.setRGB(.035+3.6*q**1.2,.026+2.2*q**2.6,.02+.9*q**5))
 });drops.count=D.length;drops.instanceMatrix.needsUpdate=true;if(drops.instanceColor)drops.instanceColor.needsUpdate=true
}
// ---- State ----
let shown=0,version=0,parted=-1e9,wasBlown=false,lit=false,key='',soot=0,dropMs=0;
const tint=(r,g,b,reach)=>burnU.uArcTint?.value.set(r,g,b,reach);
function paint(h,t,ms){
 if(!h&&!shown&&!wiring.blown&&!wasBlown&&!lit&&!core.visible)return;
 const w=wiring,since=t-parted,arcing=w.blown&&since<ARC_MS,gone=w.blown?(still?1:ease(0,130,since)):0,sootTo=w.blown?.92:0;
 soot=w.blown?Math.min(sootTo,still||since>3000?sootTo:soot+ms/260):0;
 const lift=link.position.z-(link.userData.z0??link.position.z),on=h>.01||w.blown,pose=hardware.fusePose;
 const k=[on,h.toFixed(2),gone.toFixed(2),soot.toFixed(2),arcing,lift.toFixed(2),hardware.cartLift.toFixed(3),D.length&&dropMs<1900].join();
 shown=h;if(k===key&&!arcing&&!(D.length&&dropMs<1900))return;key=k;version++;dirty=true;
 core.visible=on&&(pose?.alpha??1)>.5;if(pose){core.quaternion.copy(pose.q);core.position.copy(pose.p)}
 const mine=on&&(w.blown||h>.12);for(const m of half){m.m.visible=m.glow.visible=mine;if(mine)m.m.material=metalOf(src[0].material)}for(const m of src)m.visible=!mine;
 U.fHeat.value=h;U.fChar.value=w.blown?mix(.25,1,ease(60,900,since)):.35*h*h;
 if(mine)shape(ease(.45,1,h),gone);
 smoke.material.opacity=soot;
 if(D.length&&dropMs<1900){stepDrops(ms);dropMs+=ms}drops.visible=w.blown&&D.length>0;
 ember.material.color.setRGB(1.5,.34+.4*h,.05+.3*h*h);ember.material.opacity=w.blown?.22*h*h:.5*h**3;ember.scale.setScalar(6+9*h);
 // Uneven light: the arc is restruck again and again before it dies.
 const v=arcing?(1-(since/ARC_MS)**2)*(.5+.5*Math.random()):0;
 flash.material.opacity=v;spill.userData.intensity=v;spill.material.opacity=.42*v;spill.scale.setScalar(27);flash.visible=spill.visible=arcing;
 const e=U.fEnds.value,bend=(Math.random()-.5)*1.5;
 beads.forEach((s,i)=>{s.visible=arcing;if(!arcing)return;const q=i/(beads.length-1),b=Math.sin(q*3.1416);s.position.set(mix(e.x,e.z,q)+b*(bend+(Math.random()-.5)*.55),mix(e.y,e.w,q)+(Math.random()-.5)*.3,17.1+b*.5);s.scale.setScalar((.9+1.1*Math.random())*(1.15-.4*b));s.material.color.setRGB(3.2,4.2,5.6);s.material.opacity=Math.min(1,1.3*v)});
 // The light it throws on the holder: orange while it glows, blue-white while it arcs.
 const a=burnU.uArc.value;
 if(arcing){tint(.74,.88,1,420);lit=true}
 else if(!arcs.length&&h>.2){tint(1,.36,.08,70);a.set(MID[0],MID[1],22.5,(w.blown?1.2:3.4)*h*h*(.94+.06*Math.sin(t*.05)));lit=true}
 else if(lit){tint(.90,.88,1,2200);if(!arcs.length)a.w=0;lit=false}
}
const tell=(stage,amp)=>listeners.forEach(f=>f(stage,amp));
const open=clearShort;
clearShort=(blow,reason,peak)=>{
 if(!blow||still||wiring.blown)return open(blow,reason,peak);
 const t=performance.now();
 tell('heat',peak);
 wiring.amp=peak;
 strike(SLOT,'fuse');burns.delete(SLOT);writeBurns();
 parted=t;throwDrops();dropMs=0;soot=0;
 open(true,reason,peak);paint(1,t,0);wasBlown=true;tell('blown',peak)
};
const guard=protection;
protection=ms=>{
 const r=guard(ms),t=performance.now(),w=wiring;
 if(wasBlown&&!w.blown){D.length=0;parted=-1e9;shown=0}
 const h=w.blown?(t-parted<ARC_MS?1:Math.max(0,1.06*Math.exp(-(t-parted-ARC_MS)/620)-.06)):
  w.fuseOut?0:Math.max(ease(.35,1,w.fuseHeat),shown-ms/700);
 paint(h,t,ms);
 wasBlown=w.blown;return r
};
for(let i=0;i<N;i++){mat.makeScale(0,0,0);drops.setMatrixAt(i,mat);drops.setColorAt(i,col.setRGB(0,0,0))}
shape(0,0);
$('reset')?.addEventListener('click',()=>queueMicrotask(()=>{D.length=0;parted=-1e9;soot=shown=0;key='';paint(0,performance.now(),0);wasBlown=false}));
fuseFx={parts:core,
// A still, scorched copy of the two broken halves, for the old fuse left on the bench.
spentLink:()=>{const burnt=new T.MeshStandardMaterial({color:0x4a3a30,metalness:.7,roughness:.6}),g=new T.Group();
 for(const s of half){const m=new T.Mesh(s.g.clone(),burnt);g.add(m)}
 // What a parted link leaves: a ragged black core at the break, spatter thrown along the blades and a brown heat
 // tint round it. Uneven on purpose; a smooth round shade reads as a shadow, not as scorching.
 const c=document.createElement('canvas');c.width=192;c.height=320;const x=c.getContext('2d');
 let k=977;const r=()=>(k=(k*16807)%2147483647)/2147483647;
 const blot=(px,py,rad,sx,turn,rgb,a)=>{x.save();x.translate(px,py);x.rotate(turn);x.scale(sx,1);
  const q=x.createRadialGradient(0,0,rad*.15,0,0,rad);q.addColorStop(0,'rgba('+rgb+','+a+')');q.addColorStop(.55,'rgba('+rgb+','+a*.55+')');q.addColorStop(1,'rgba('+rgb+',0)');
  x.fillStyle=q;x.beginPath();x.arc(0,0,rad,0,7);x.fill();x.restore()};
 const spread=n=>(r()+r()+r()-1.5)*n;
 for(let n=0;n<26;n++)blot(96+spread(58),160+spread(96),14+r()*30,.45+r()*.7,spread(1.2),r()<.5?'92,52,20':'62,38,22',.10+r()*.14); // heat tint
 for(let n=0;n<34;n++)blot(96+spread(40),160+spread(58),5+r()*17,.4+r()*.8,spread(2),'14,10,8',.22+r()*.42); // soot clumps
 for(let n=0;n<9;n++)blot(96+spread(14),160+spread(22),7+r()*11,.6+r()*.6,r()*3,'6,4,3',.75+r()*.2); // burnt core
 for(let n=0;n<28;n++){const a=(r()<.5?-1:1)*Math.PI/2+spread(.9),d=18+r()*r()*95,len=5+r()*26; // streaks blown outward
  x.save();x.translate(96+Math.cos(a)*d*.55,160+Math.sin(a)*d);x.rotate(a);const q=x.createLinearGradient(0,0,len,0);
  q.addColorStop(0,'rgba(22,15,10,'+(.2+r()*.35)+')');q.addColorStop(1,'rgba(22,15,10,0)');x.fillStyle=q;x.fillRect(0,-.6-r()*1.4,len,1.2+r()*2.6);x.restore()}
 for(let n=0;n<230;n++){const g2=r()*r();x.fillStyle='rgba('+(r()<.08?'205,190,170':'12,8,6')+','+(.25+r()*.55)+')';x.beginPath();x.arc(96+spread(62)*(1+g2),160+spread(112)*(1+g2),.5+r()*r()*2.4,0,7);x.fill()} // spatter and ash
 const soot=new T.Mesh(new T.PlaneGeometry(20,34),new T.MeshBasicMaterial({map:Object.assign(new T.CanvasTexture(c),{colorSpace:T.SRGBColorSpace,anisotropy:4}),transparent:true,depthWrite:false,side:T.DoubleSide}));
 soot.position.set(MID[0],MID[1],19.35);soot.renderOrder=3;g.add(soot);return g},optics:level=>{
 if(!spill.visible)return;
 const gain=level==='off'?0:level==='strong'?1.6:.45;
 spill.material.opacity=Math.min(1,spill.userData.intensity*gain);
 spill.scale.setScalar(18+gain*24);
 spill.updateMatrixWorld();
},on:f=>listeners.push(f),busy:()=>performance.now()-parted<ARC_MS,heat:()=>shown,version:()=>version}
}
