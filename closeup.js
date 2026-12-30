// Close-up window at the top of the side panel. It turns by itself to whatever is happening: a short at the breaker or the fuse,
// an action at the indicator lamps, the contactor as it pulls in or drops out, the motor while it runs.
let closeUp=null;
function initCloseUp(){
if(!fuseFx)return;
const $=i=>document.getElementById(i),side=document.querySelector('main>aside'),IW=241,IH=195,HOLD={short:4400,run:2400,step:3000,lamp:2400},PRIO={idle:0,lamp:1,step:2,run:3,short:4};
const box=document.createElement('div');box.id='pip';box.setAttribute('role','region');box.setAttribute('aria-label','Close-up monitor');
box.innerHTML=
 '<div class="pipBody"><div class="pipBodyInner">'+
  '<button type="button" class="pipStage" title="Locate in 3D">'+
   '<canvas class="live"></canvas><canvas class="prev" aria-hidden="true"></canvas>'+
   '<span class="pipLoc" aria-hidden="true">Locate<svg viewBox="0 0 12 12"><path d="M3.5 8.5 8.5 3.5M4.5 3.5h4v4"/></svg></span>'+
  '</button>'+
  '<div class="pipSel">'+
   '<button type="button" class="pipSelBtn" aria-haspopup="menu" aria-expanded="false" title="Choose close-up target"><i></i><span>Auto</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5"/></svg></button>'+
   '<button type="button" class="pipSelReset" aria-label="Return to Auto" title="Back to Auto"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 3.5 8.5 8.5M8.5 3.5 3.5 8.5"/></svg></button>'+
  '</div>'+
  '<div class="pipMenu" role="menu" aria-label="Close-up target" hidden>'+
   '<button type="button" data-sub="auto" class="full on" role="menuitemradio" aria-checked="true"><span>Auto</span><small>Follow active</small></button>'+
   '<button type="button" data-sub="lamps" role="menuitemradio" aria-checked="false">Indicators</button>'+
   '<button type="button" data-sub="motor" role="menuitemradio" aria-checked="false">Motor</button>'+
   '<button type="button" data-sub="mc" role="menuitemradio" aria-checked="false">Contactor</button>'+
   '<button type="button" data-sub="fuse" role="menuitemradio" aria-checked="false">Fuse</button>'+
   '<button type="button" data-sub="breaker" role="menuitemradio" aria-checked="false">Breaker</button>'+
   '<button type="button" data-sub="pedals" role="menuitemradio" aria-checked="false">Pedals</button>'+
  '</div>'+
 '</div></div>'+
 '<div class="cap">'+
  '<button type="button" class="capMain" title="Locate in 3D">'+
   '<i></i><span></span>'+
   '<svg class="capGo" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 8.5 8.5 3.5M4.5 3.5h4v4"/></svg>'+
  '</button>'+
  '<button type="button" class="pipFold" aria-expanded="true" aria-label="Fold close-up" title="Fold">'+
   '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 7.5 6 4l3.5 3.5"/></svg>'+
  '</button>'+
 '</div>';
side.prepend(box);
const stageBtn=box.querySelector('.pipStage'),pic=box.querySelector('canvas.live'),g2=pic.getContext('2d',{alpha:false});
const prevPic=box.querySelector('canvas.prev'),prevG2=prevPic.getContext('2d',{alpha:false});
const selBtn=box.querySelector('.pipSelBtn'),selLbl=selBtn.querySelector('span'),selReset=box.querySelector('.pipSelReset');
const menuEl=box.querySelector('.pipMenu'),menuBtns=[...menuEl.querySelectorAll('button')];
const capBtn=box.querySelector('.capMain'),text=capBtn.querySelector('span'),foldBtn=box.querySelector('.pipFold');
const TARGET_NAME={auto:'Auto',lamps:'Indicators',motor:'Motor',mc:'Contactor',fuse:'Fuse',breaker:'Breaker',pedals:'Pedals'};
const reduceMotion=matchMedia('(prefers-reduced-motion:reduce)');
let folded=false,userOpen=false,foldSupp=0,locked=null,menuOpen=false,fadeTimer=0,capTimer=0;
function crossfade(){
 if(folded||reduceMotion.matches||!pic.width||!pic.height)return;
 if(prevPic.width!==pic.width||prevPic.height!==pic.height){prevPic.width=pic.width;prevPic.height=pic.height}
 prevG2.drawImage(pic,0,0);
 prevPic.classList.remove('fade');void prevPic.offsetWidth;prevPic.classList.add('fade');
 clearTimeout(fadeTimer);fadeTimer=setTimeout(()=>prevPic.classList.remove('fade'),360);
}
let rawCap='';
function setCap(label){
 rawCap=label;
 const shown=typeof EV_I18N==='object'&&EV_I18N?EV_I18N.t(label):label;
 if(text.textContent===shown)return;
 text.textContent=shown;
 if(!reduceMotion.matches){
  text.classList.remove('swap');void text.offsetWidth;text.classList.add('swap');
  clearTimeout(capTimer);capTimer=setTimeout(()=>text.classList.remove('swap'),240);
 }
}
// Live close-up state snapshot (zero artificial replay lag so PiP reacts in lockstep with the main 3D scene).
const past=[];let from=0,event=0;
function remember(l){
 const t=performance.now(),q=past.at(-1),flag=G.mcbFlag.children[0]?.material.color.getHex()||0,x=G.breaker.rotation.x,z=G.mc.position.z,key=Object.values(l).map(Number).join('');
 if(q&&q.x===x&&q.z===z&&q.flag===flag&&q.key===key)return;
 past.push({t,x,z,flag,key,lamps:{...l}});if(past.length>2)past.shift()
}
function delayed(){return past.at(-1)}
function asBefore(f){
 if(!now||small.matches)return false;
 return f()
}
// Only what reaches into the window is drawn: the merged wires alone are millions of triangles, nearly all outside it.
const NEAR=26,TP_NEAR=24;let pools=[],listed='',listedAt=0;
function listNear(){
 const M=new T.Matrix4(),VP=new T.Matrix4().multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse),inside=(q,o,pad)=>{M.multiplyMatrices(VP,o.matrixWorld);return boxNear(q,M.elements,0,0,W,H,pad)};
 pools=[];
 scene.traverse(o=>{
  if(o.isLight||o.isLine||o.isSprite||o.isPoints){o.layers.enable(NEAR);return}
  if(!o.isMesh)return;
  let on=o.layers.test(cam.layers);const g=o.geometry,items=g.userData.items;
  if(on&&items){
   let a=Infinity,b=-1;M.multiplyMatrices(VP,o.matrixWorld);
   for(const q of items)if(boxNear(wireBox(q.m),M.elements,0,0,W,H,4)){a=Math.min(a,q.first);b=Math.max(b,q.first+q.count)}
   if(on=b>0)pools.push([g,a,b-a])
  }else if(on&&o.frustumCulled){
   if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox,s=b.getSize(V());
   on=inside({c:b.getCenter(V()).toArray(),h:s.multiplyScalar(.5).addScalar(40).toArray()},o,2)
  }
  if(on)o.layers.enable(NEAR);else o.layers.disable(NEAR)
 })
}
let rt2=null,eye=null,now=null,until=0,last=-1e9;
// ---- what to look at ----
const partPts=k=>{const s=partShotOf(k),d=DEVICES[deviceOfTag(k)],own=d&&(d.tag===k||d.id===k),b=own&&d.box;if(b)return[cornersOf(b[0],b[3],b[1],b[4],0,b[5]),s];const a=nameTags.find(t=>t.k===k),{center:c,size:[w,h]}=framing(a);return[cornersOf(c.x-w/2,c.x+w/2,-c.y-h/2,-c.y+h/2,0,s.dz),s]};
const SUBJECT={
 breaker:()=>{
  // Sculpted 3/4 angle zoomed onto the toggle handle & red/green trip flag.
  const [p]=partPts('breaker'),c=p.reduce((a,v)=>a.add(v),V()).multiplyScalar(1/p.length);
  for(const v of p){v.x=c.x+(v.x-c.x)*.78;v.y=c.y+(v.y-c.y)*.62+4;v.z=Math.max(v.z,28)}
  return[p,{yaw:-.38,tilt:.68,fill:.92}]
 },
 mc:()=>{
  // 3/4 oblique close-up on the orange armature plunger so Z pull-in/drop-out stroke is unmistakable.
  const [p]=partPts('mc'),c=p.reduce((a,v)=>a.add(v),V()).multiplyScalar(1/p.length);
  for(const v of p){v.x=c.x+(v.x-c.x)*.54;v.y=c.y+(v.y-c.y)*.52+6;v.z=Math.max(v.z,64)}
  return[p,{yaw:-.42,tilt:.72,fill:.92}]
 },
 motor:()=>{
  // Tight front-3/4 macro centered directly on the spinning shaft & mounted load (wheel/flywheel/fan/dyno).
  const loaded=typeof EV_PREFS==='object'&&EV_PREFS&&EV_PREFS.shaftLoad&&EV_PREFS.shaftLoad!=='none';
  const r=loaded?60:38,yFront=loaded?1204:1182,yBack=loaded?1124:1118;
  return[cornersOf(547-r,547+r,yBack,yFront,52-r,52+r),{yaw:.36,tilt:1.06,fill:.88}]
 },
 fuse:()=>[cornersOf(9,31,814,857,13,19),{yaw:Math.PI/2,tilt:.32,fill:.94}],
 lamps:()=>{
  const c=['case3','case4','case5','case6'].map(k=>framing(nameTags.find(t=>t.k===k))),x=c.map(f=>f.center.x),y=c.map(f=>-f.center.y);
  return[cornersOf(Math.min(...x)-44,Math.max(...x)+44,Math.min(...y)-48,Math.max(...y)+52,0,66),{yaw:0,tilt:.18,fill:.95}]
 },
 pedals:()=>{
  // Low 3/4 side angle so accelerator depression stroke and brake limit-switch lever swing read clearly in 3D.
  const p=[...partPts('pedal')[0],...partPts('brake')[0]];
  return[p,{yaw:-.56,tilt:.82,fill:.92}]
 }
};
const RIGHT=(a)=>V(Math.cos(a),Math.sin(a),0),UP=(a,q)=>V(-Math.cos(q)*Math.sin(a),Math.cos(q)*Math.cos(a),Math.sin(q));
function aim(k){
 const [pts,s]=SUBJECT[k](),a=s.yaw||0,q=s.tilt||.2,R=RIGHT(a),U=UP(a,q),X=pts.map(p=>p.dot(R)),Y=pts.map(p=>p.dot(U)),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),fill=Math.min(.9,s.fill||.8);
 const hh=Math.max((y1-y0)/fill,(x1-x0)/fill*IH/IW)/2,mid=R.clone().multiplyScalar((x0+x1)/2).addScaledVector(U,(y0+y1)/2),N=V(Math.sin(a)*Math.sin(q),-Math.cos(a)*Math.sin(q),Math.cos(q)),z=pts.reduce((t,p)=>t+p.dot(N),0)/pts.length;
 eye??=cam.clone();eye.layers.mask=cam.layers.mask;Object.assign(eye,{left:-hh*IW/IH,right:hh*IW/IH,top:hh,bottom:-hh,zoom:1,near:cam.near,far:cam.far});
 const at=mid.addScaledVector(N,z);eye.position.copy(at).addScaledVector(N,3300);eye.up.set(0,0,1);eye.lookAt(at);eye.updateProjectionMatrix();eye.updateMatrixWorld(true);
 return {pts,wide:(x1-x0)/(2*hh*IW/IH)*IW,high:(y1-y0)/(2*hh)*IH}
}
function look(kind,subject,label,until_,at=performance.now()){
 const changed=!now||now.subject!==subject;
 if(changed){if(now&&!folded)crossfade();aim(subject);from=performance.now();listed=''}
 event=Math.min(at,from);
 now={kind,subject};until=until_;drawn='';last=-1e9;edgeDirty=true;box.dataset.kind=subject==='motor'&&(running||kind==='run')?'run':kind;
 setCap(label);
 const trCu=s=>typeof EV_I18N==='object'&&EV_I18N?EV_I18N.t(s):s;
 const aria=trCu(label+' · Locate in 3D');
 stageBtn.setAttribute('aria-label',aria);capBtn.setAttribute('aria-label',folded?trCu(label+' · Expand close-up'):aria);
}
function manualState(sub){
 if(sub==='motor'){const r=ev.motor.rpm;if(Math.abs(ev.motor.shake||0)>0.04)return{kind:'short',label:'Motor vibration · Wiring fault'};if(ev.motor.stallCutoff)return{kind:'short',label:'Start-up fault · Output cut'};return running?{kind:'run',label:r<0?'Motor REV':'Motor FWD'}:{kind:'idle',label:'Motor · Stopped'}}
 if(sub==='mc')return ev.derived.mcMainClosed?{kind:'step',label:'Contactor closed'}:{kind:'idle',label:'Contactor open'};
 if(sub==='fuse')return wiring.blown?{kind:'short',label:'Fuse blown'}:wiring.fuseOut?{kind:'idle',label:'Fuse removed'}:{kind:'idle',label:'Fuse · Intact'};
 if(sub==='breaker')return wiring.trip?{kind:'short',label:'Breaker trip'}:ev.hw.breakerA2?{kind:'run',label:'Breaker ON'}:{kind:'idle',label:'Breaker OFF'};
 if(sub==='pedals'){const pct=Math.round(ev.hw.pedalPct||0);if(ev.hw.brakeSw)return{kind:'step',label:'Pedals · Brake ON'};return pct>0?{kind:'run',label:'Throttle · '+pct+'%'}:{kind:'idle',label:'Pedals · Idle'}}
 return{kind:'idle',label:'Indicators'};
}
// Strict 4-tier priority: short(4) > run/motor(3) > step/contactor(2) > lamp(1) > idle(0).
// Auto mode starts calmly folded and unfolds smoothly on active events, then folds back when idle (no ping-pong).
let running=false;
const activePrio=t=>{
 if(!now)return 0;
 if(running&&now.subject==='motor'&&now.kind==='run')return PRIO.run;
 if(now.kind!=='idle'&&t<until)return PRIO[now.kind]||0;
 return 0;
};
const idle=(keepSubject=false)=>{
 if(locked){const s=manualState(locked);look(s.kind,locked,s.label,Infinity);return}
 const r=ev.motor.rpm;
 if(running){
  if(folded&&performance.now()>=foldSupp)setFolded(false);
  look('run','motor',r<0?'Motor REV':'Motor FWD',Infinity);
  return;
 }
 const sub=keepSubject&&now?now.subject:'lamps';
 if(userOpen){
  const s=manualState(sub);
  look('idle',sub,s.label,Infinity);
 }else{
  now={kind:'idle',subject:sub};until=Infinity;box.dataset.kind='idle';
  setCap('Standby');
  setFolded(true);
 }
};
const pipMode=()=>typeof EV_PREFS==='object'&&EV_PREFS?EV_PREFS.pipMode:'auto';
const holdMs=kind=>{
 const d=typeof EV_PREFS==='object'&&EV_PREFS?EV_PREFS.pipDwell:'normal';
 const mul=d==='short'?.6:d==='long'?1.75:1;
 return Math.round((HOLD[kind]||2600)*mul);
};
function show(kind,subject,label){
 const t=performance.now();
 if(pipMode()==='off')return;
 if(locked){
  if(subject===locked)look(kind,subject,label,t+holdMs(kind));
  return;
 }
 if(kind==='short')quiet=t+1500;else if(t<quiet)return;
 const p=PRIO[kind]||0,cur=activePrio(t);
 if(p<cur)return;
 if(folded&&(t>=foldSupp||kind==='short'))setFolded(false);
 look(kind,subject,label,t+holdMs(kind));
}
function setMenuOpen(on){
 const want=!!on&&!folded;if(want===menuOpen)return;
 menuOpen=want;menuEl.hidden=!menuOpen;
 box.classList.toggle('menuOpen',menuOpen);
 selBtn.setAttribute('aria-expanded',String(menuOpen));
}
function setFolded(on){
 const want=!!on;if(want===folded)return;
 const trCu=s=>typeof EV_I18N==='object'&&EV_I18N?EV_I18N.t(s):s;
 folded=want;if(folded)setMenuOpen(false);
 box.classList.toggle('folded',folded);
 foldBtn.setAttribute('aria-expanded',String(!folded));
 foldBtn.setAttribute('aria-label',trCu(folded?'Expand close-up':'Fold close-up'));
 foldBtn.title=trCu(folded?'Expand':'Fold');
 capBtn.title=trCu(folded?'Expand close-up':'Locate in 3D');
 capBtn.setAttribute('aria-label',trCu((rawCap||text.textContent)+(folded?' · Expand close-up':' · Locate in 3D')));
 if(!folded){drawn='';last=-1e9;edgeDirty=true}
}
function setTarget(sub){
 const trCu=s=>typeof EV_I18N==='object'&&EV_I18N?EV_I18N.t(s):s;
 locked=sub&&sub!=='auto'&&SUBJECT[sub]?sub:null;
 const key=locked||'auto';
 box.classList.toggle('pinned',!!locked);
 selLbl.textContent=trCu(TARGET_NAME[key]||'Auto');
 for(const b of menuBtns){
  const on=b.dataset.sub===key;
  b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on));
 }
 setMenuOpen(false);
 if(locked){userOpen=true;if(folded)setFolded(false);idle(false)}
 else{userOpen=false;idle(false)}
}
const locate=()=>{const k=now.subject;if(k==='lamps')viewAt('io');else if(k==='pedals')focusPart('pedal');else focusPart(k==='fuse'?'f1':k)};
stageBtn.onclick=()=>{if(menuOpen){setMenuOpen(false);return}locate()};
capBtn.onclick=()=>{
 if(folded){userOpen=true;setFolded(false);if(!locked&&now?.kind==='idle'){const s=manualState(now.subject);look('idle',now.subject,s.label,Infinity)}}
 else locate();
};
foldBtn.onclick=e=>{
 e.stopPropagation();
 if(folded){userOpen=true;setFolded(false);if(!locked&&now?.kind==='idle'){const s=manualState(now.subject);look('idle',now.subject,s.label,Infinity)}}
 else{userOpen=false;foldSupp=performance.now()+900;setFolded(true)}
};
selBtn.onclick=e=>{e.stopPropagation();setMenuOpen(!menuOpen)};
selReset.onclick=e=>{e.stopPropagation();setTarget('auto');if(e.detail)selReset.blur()};
for(const b of menuBtns)b.onclick=e=>{e.stopPropagation();setTarget(b.dataset.sub);if(e.detail)b.blur()};
document.addEventListener('pointerdown',e=>{if(menuOpen&&!box.contains(e.target))setMenuOpen(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menuOpen){e.preventDefault();e.stopPropagation();setMenuOpen(false);selBtn.focus()}});
const small=matchMedia('(max-width:740px),(max-height:520px)');small.addEventListener('change',()=>{drawn='';edgeDirty=true});
let quiet=0;
// ---- picture: drawn before the main frame, copied out, then covered by it ----
let drawn='';
// Sparks elsewhere count only while they throw light; smoke drifting through the window is fine at half the rate.
const sparks=()=>{const t=performance.now();let s='';for(const a of arcs){if(t-a.t0<a.k.life+40)return 'a'+t;const p=a.at.clone().project(eye);if(Math.abs(p.x)<1.3&&Math.abs(p.y)<1.3)s='s'+Math.floor(t/66)}return s};
// Parts that were moved or opened are drawn anew once they rest.
let settled=0;const wanted=()=>{if(!sceneInMotion())settled=sceneVersion-footVersion;return now.subject+settled+'/'+(now.subject==='fuse'?fuseFx.version():now.subject==='motor'?G.shaft.rotation.y.toFixed(4)+'/'+spinB+'/'+(G.motor?.position.x||0).toFixed(2)+'/'+(G.motor?.rotation.y||0).toFixed(4):now.subject==='pedals'?(G.pedal?.rotation.x||0).toFixed(4)+'/'+(G.brake?.rotation.z||0).toFixed(4)+'/'+(G.analogBrakePedal?.rotation.x||0).toFixed(4):delayed()?.t)+(quality?'h':'f')+cv.width+'x'+cv.height+(arcs.length?sparks():'')};
function shot(){
 const t=performance.now();// Render immediately on discrete state changes (lamps/breaker/mc/subject), and ~60 fps for continuous motion.
 if(small.matches||folded||pipMode()==='off')return false;
 const key=wanted();if(key===drawn)return false;
 const continuous=now.subject==='motor'||now.subject==='pedals'||now.subject==='fuse';
 if(continuous&&t-last<(now.subject==='motor'&&running?12:16))return false;
 drawn=key;
 if(listed!==now.subject+sceneVersion&&(!listed.startsWith(now.subject)||t-listedAt>400)){aim(now.subject);listNear();listed=now.subject+sceneVersion;listedAt=t}
 if(arcs.length)arcGroup.traverse(o=>o.layers.enable(NEAR));
 const pr=Math.min(2,renderer.getPixelRatio()),w=Math.min(cv.width,Math.round(IW*pr)),h=Math.min(cv.height,Math.round(IH*pr));last=t;
 if(pic.width!==w||pic.height!==h){pic.width=w;pic.height=h}
 const map=renderer.shadowMap,due=map.needsUpdate,k=renderer.getPixelRatio();map.needsUpdate=false;let ok=true;eye.layers.set(NEAR);for(const [g,a,n] of pools)g.setDrawRange(a,n);
 const blit=(world,camera)=>{const auto=renderer.autoClear;renderer.setRenderTarget(null);renderer.setViewport(0,0,(w+.01)/k,(h+.01)/k);renderer.setScissor(0,0,(w+.01)/k,(h+.01)/k);renderer.setScissorTest(true);renderer.clear(true,true,true);renderer.autoClear=false;try{renderer.render(world,camera)}finally{renderer.autoClear=auto;renderer.setScissorTest(false);renderer.setViewport(0,0,cv.width/k,cv.height/k)}};
 try{
  if(quality&&rt){
   if(!rt2||rt2.width!==w||rt2.height!==h){rt2?.dispose();const d=rt.depthTexture,z=new T.DepthTexture(w,h,d.type);z.format=d.format;z.minFilter=d.minFilter;z.magFilter=d.magFilter;const f=rt.texture;rt2=new T.WebGLRenderTarget(w,h,{type:f.type,format:f.format,minFilter:f.minFilter,magFilter:f.magFilter,colorSpace:f.colorSpace,generateMipmaps:f.generateMipmaps,samples:rt.samples,depthTexture:z,stencilBuffer:rt.stencilBuffer})}
   if(ok=freshPass(rt2,scene,eye)){
    const u=post.children[0].material.uniforms,old={};for(const n in u)if(u[n].value===rt.texture||u[n].value===rt.depthTexture){old[n]=u[n].value;u[n].value=old[n]===rt.texture?rt2.texture:rt2.depthTexture}
    try{u.inv.value.set(1/w,1/h);u.pitch.value=Math.max(.0001,h/(eye.top-eye.bottom));u.dim.value=now.subject==='fuse'?.5*fuseFx.heat():0;u.glow.value=+(arcs.length>0||lampsLit());blit(post,quadCam)}finally{for(const n in old)u[n].value=old[n]}
   }
  }else blit(scene,eye);
  if(ok){
   g2.drawImage(cv,0,cv.height-h,w,h,0,0,w,h)
  }
 }finally{map.needsUpdate=due;for(const [g] of pools)g.setDrawRange(0,Infinity)}
 return true
}
const df=drawFrame;drawFrame=()=>{asBefore(shot);termShot();return df()};
const sf=spinFrame;spinFrame=(edge,...a)=>{const tOn=termShot();return sf(asBefore(shot)||tOn||edge,...a)};
// A change in the window alone leaves the main picture as it is; it is only put back on the screen.
const of=overlayFrame;overlayFrame=()=>{asBefore(shot);termShot();return of()};

// ---- Live 3D close-up preview embedded inside the Terminals modal (PC + Mobile) ----
let tpCv=null,tpG2=null,tpEye=null,tpRt=null,tpPools=[],tpGoal=null,tpCur=null,tpVer=-1,tpLast=-1e9,tpFrames=0,tpListedAt=0,tpW=360,tpH=216,tpHilite=null;
function tpListNear(){
 const M=new T.Matrix4(),VP=new T.Matrix4().multiplyMatrices(tpEye.projectionMatrix,tpEye.matrixWorldInverse),inside=(q,o,pad)=>{M.multiplyMatrices(VP,o.matrixWorld);return boxNear(q,M.elements,0,0,W,H,pad)};
 tpPools=[];
 scene.traverse(o=>{
  if(o.isLight||o.isLine||o.isSprite||o.isPoints){o.layers.enable(TP_NEAR);return}
  if(!o.isMesh)return;
  let on=o.layers.test(cam.layers);const g=o.geometry,items=g.userData.items;
  if(on&&items){
   let a=Infinity,b=-1;M.multiplyMatrices(VP,o.matrixWorld);
   for(const q of items)if(boxNear(wireBox(q.m),M.elements,0,0,W,H,4)){a=Math.min(a,q.first);b=Math.max(b,q.first+q.count)}
   if(on=b>0)tpPools.push([g,a,b-a])
  }else if(on&&o.frustumCulled){
   if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox,s=b.getSize(V());
   on=inside({c:b.getCenter(V()).toArray(),h:s.multiplyScalar(.5).addScalar(40).toArray()},o,2)
  }
  if(on)o.layers.enable(TP_NEAR);else o.layers.disable(TP_NEAR)
 })
}
function tpPose(pts,s,asp){
 const a=s.yaw??0,q=s.tilt??.2,R=RIGHT(a),U=UP(a,q),X=pts.map(p=>p.dot(R)),Y=pts.map(p=>p.dot(U));
 const x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),fill=Math.min(.95,s.fill||.86);
 const hh=Math.max((y1-y0)/fill,(x1-x0)/fill/asp,(s.least||44))/2;
 const mid=R.clone().multiplyScalar((x0+x1)/2).addScaledVector(U,(y0+y1)/2);
 const N=V(Math.sin(a)*Math.sin(q),-Math.cos(a)*Math.sin(q),Math.cos(q));
 const z=pts.reduce((t,p)=>t+p.dot(N),0)/pts.length;
 return {at:mid.addScaledVector(N,z),hh:Math.max(hh,16),yaw:a,tilt:q}
}
function tpApply(p,asp){
 tpEye??=cam.clone();tpEye.layers.mask=cam.layers.mask;
 Object.assign(tpEye,{left:-p.hh*asp,right:p.hh*asp,top:p.hh,bottom:-p.hh,zoom:1,near:cam.near,far:cam.far});
 const N=V(Math.sin(p.yaw)*Math.sin(p.tilt),-Math.cos(p.yaw)*Math.sin(p.tilt),Math.cos(p.tilt));
 tpEye.position.copy(p.at).addScaledVector(N,3300);tpEye.up.set(0,0,1);tpEye.lookAt(p.at);
 tpEye.updateProjectionMatrix();tpEye.updateMatrixWorld(true);
}
function termShot(){
 if(!tpCv||!tpCv.isConnected||!tpGoal||!$('modal')?.open)return false;
 const rect=tpCv.getBoundingClientRect();
 if(rect.width<20||rect.height<20)return false;
 const t=performance.now();
 const inMotion=sceneInMotion()||tpFrames>0;
 const gliding=tpCur&&(tpCur.at.distanceTo(tpGoal.at)>.35||Math.abs(tpCur.hh-tpGoal.hh)>.25||Math.abs(tpCur.yaw-tpGoal.yaw)>.005||Math.abs(tpCur.tilt-tpGoal.tilt)>.005);
 const resized=Math.abs(rect.width-tpW)>1||Math.abs(rect.height-tpH)>1;
 if(!inMotion&&!gliding&&!resized&&tpVer===sceneVersion&&t-tpLast<450)return false;
 if((inMotion||gliding)&&!resized&&t-tpLast<16)return false;
 // Render at up to 2.5x supersampled HiDPI within main WebGL buffer bounds so screws & silkscreen text stay razor-sharp.
 const dpr=Math.min(2.5,Math.max(2,window.devicePixelRatio||1));
 const sc=Math.min(dpr,cv.width/rect.width,cv.height/rect.height);
 const w=Math.max(64,Math.min(cv.width,Math.floor(rect.width*sc)));
 const h=Math.max(48,Math.min(cv.height,Math.floor(rect.height*sc)));
 const asp=w/h;
 tpW=rect.width;tpH=rect.height;
 if(tpCv.width!==w||tpCv.height!==h){tpCv.width=w;tpCv.height=h}
 if(!tpCur||reduceMotion.matches){tpCur={at:tpGoal.at.clone(),hh:tpGoal.hh,yaw:tpGoal.yaw,tilt:tpGoal.tilt}}
 else if(gliding){
  const k=Math.min(1,(t-tpLast)/105)||.28;
  let dy=((tpGoal.yaw-tpCur.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
  tpCur.at.lerp(tpGoal.at,k);tpCur.hh+=(tpGoal.hh-tpCur.hh)*k;tpCur.yaw+=dy*k;tpCur.tilt+=(tpGoal.tilt-tpCur.tilt)*k;
 }
 tpApply(tpCur,asp);
 if(typeof syncBatches==='function')syncBatches();
 if(gliding||inMotion||resized||t-tpListedAt>350||tpVer!==sceneVersion){tpListNear();tpListedAt=t}
 if(arcs.length)arcGroup.traverse(o=>o.layers.enable(TP_NEAR));
 tpLast=t;tpVer=sceneVersion;if(tpFrames>0)tpFrames--;
 const map=renderer.shadowMap,due=map.needsUpdate,k=renderer.getPixelRatio();map.needsUpdate=false;let ok=true;
 tpEye.layers.set(TP_NEAR);for(const [g,a,n] of tpPools)g.setDrawRange(a,n);
 const blit=(world,camera)=>{const auto=renderer.autoClear;renderer.setRenderTarget(null);renderer.setViewport(0,0,(w+.001)/k,(h+.001)/k);renderer.setScissor(0,0,(w+.001)/k,(h+.001)/k);renderer.setScissorTest(true);renderer.clear(true,true,true);renderer.autoClear=false;try{renderer.render(world,camera)}finally{renderer.autoClear=auto;renderer.setScissorTest(false);renderer.setViewport(0,0,cv.width/k,cv.height/k)}};
 try{
  if(quality&&rt){
   if(!tpRt||tpRt.width!==w||tpRt.height!==h){
    tpRt?.dispose();
    const d=rt.depthTexture,z=new T.DepthTexture(w,h,d.type);z.format=d.format;z.minFilter=d.minFilter;z.magFilter=d.magFilter;
    const f=rt.texture,maxS=renderer.capabilities?.maxSamples||4,tpS=Math.min(maxS,Math.max(rt.samples||0,4));
    tpRt=new T.WebGLRenderTarget(w,h,{type:f.type,format:f.format,minFilter:f.minFilter,magFilter:f.magFilter,colorSpace:f.colorSpace,generateMipmaps:f.generateMipmaps,samples:tpS,depthTexture:z,stencilBuffer:rt.stencilBuffer})
   }
   if(ok=freshPass(tpRt,scene,tpEye)){
    const u=post.children[0].material.uniforms,old={};for(const n in u)if(u[n].value===rt.texture||u[n].value===rt.depthTexture){old[n]=u[n].value;u[n].value=old[n]===rt.texture?tpRt.texture:tpRt.depthTexture}
    try{u.inv.value.set(1/w,1/h);u.pitch.value=Math.max(.0001,h/(tpEye.top-tpEye.bottom));u.dim.value=0;u.glow.value=+(arcs.length>0||lampsLit());blit(post,quadCam)}finally{for(const n in old)u[n].value=old[n]}
   }
  }else blit(scene,tpEye);
  if(ok){
   if(tpHilite&&typeof drawTermEdge==='function')drawTermEdge(tpEye,w,h,tpW,tpH,k,tpHilite);
   tpG2.imageSmoothingEnabled=true;tpG2.imageSmoothingQuality='high';
   tpG2.drawImage(cv,0,cv.height-h,w,h,0,0,w,h);
  }
 }finally{map.needsUpdate=due;for(const [g] of tpPools)g.setDrawRange(0,Infinity)}
 if(gliding||inMotion)edgeDirty=true;
 return true
}
window._evTermPreview={
 mount(el,pts,opts={}){
  const same=tpCv===el&&el.isConnected;
  tpCv=el;tpG2=el.getContext('2d',{alpha:false});
  const rect=el.getBoundingClientRect();
  const asp=rect.width>20&&rect.height>20?rect.width/rect.height:(tpW/tpH||2.8);
  tpGoal=tpPose(pts,opts,asp);
  if(!same)tpCur=null;
  tpVer=-1;tpFrames=Math.max(tpFrames,same?36:6);tpLast=-1e9;edgeDirty=true;dirty=true;
 },
 aim(pts,opts={},snap=false){
  if(!tpCv||!tpCv.isConnected)return;
  const rect=tpCv.getBoundingClientRect();
  const asp=rect.width>20&&rect.height>20?rect.width/rect.height:(tpW/tpH||2.8);
  tpGoal=tpPose(pts,opts,asp);
  if(snap)tpCur=null;
  tpVer=-1;tpFrames=Math.max(tpFrames,36);tpLast=-1e9;edgeDirty=true;dirty=true;
 },
 hilite(h){tpHilite=h||null;if(!tpCv||!tpCv.isConnected)return;tpVer=-1;tpFrames=Math.max(tpFrames,2);tpLast=-1e9;edgeDirty=true;dirty=true},
 nudge(frames=45){if(!tpCv||!tpCv.isConnected)return;tpVer=-1;tpFrames=Math.max(tpFrames,frames);edgeDirty=true;dirty=true},
 unmount(){tpCv=null;tpG2=null;tpGoal=null;tpCur=null;tpFrames=0;tpHilite=null;tpRt?.dispose();tpRt=null;tpPools=[];if(typeof disposeTermEdge==='function')disposeTermEdge()}
};
// ---- when ----
const cs=clearShort;clearShort=(blow,reason,peak)=>{if(!blow)show('short','breaker','Breaker trip');return cs(blow,reason,peak)};
fuseFx.on((stage,amp)=>show('short','fuse',stage==='blown'?'Fuse blown':'Fuse · '+Math.round(amp)+' A'));
const read=(l=shownLamps())=>{const h=ev.hw;return {power:!!l.power,start:!!l.start,gear:l.d?'D':l.r?'R':l.n?'N':'',lamp:!!l.lamp,brake:!!l.brake,turn:ev.derived.bus24?h.turnPos:'OFF',haz:!!(ev.derived.bus24&&ev.plc?.C0001),mc:!!ev.derived.mcMainClosed}};
const NAME={power:v=>'Power lamp '+(v?'ON':'OFF'),start:v=>'System '+(v?'START':'STOP'),gear:v=>v?'Gear → '+v:'',lamp:v=>'Headlights '+(v?'ON':'OFF'),brake:v=>'Brake lamp '+(v?'ON':'OFF'),turn:v=>v==='OFF'?'Turn OFF':'Turn '+(v==='L'?'left':'right'),haz:v=>'Hazard '+(v?'ON':'OFF')};
let was=null,wasShake=false,wasCut=false;$('reset')?.addEventListener('click',()=>{was=null;wasShake=false;wasCut=false;running=false;userOpen=false;foldSupp=0;past.length=0;setTarget('auto');applyPrefs()},true);
function watch(){
 const l=shownLamps(),c=read(l),t=performance.now();remember(l);
 const v=Math.abs(ev.motor.rpm),spin=running?v>8:v>40;
 const faultShake=Math.abs(ev.motor.shake||0)>0.04,stallCut=!!ev.motor.stallCutoff;
 if(faultShake&&(!wasShake||now.subject!=='motor'||now.kind!=='short')){show('short','motor','Motor vibration · Wiring fault')}
 else if(stallCut&&!wasCut){show('short','motor','Start-up fault · Output cut')}
 wasShake=faultShake;wasCut=stallCut;
 if(locked){
  running=spin;
  if(t>=until||now.kind==='idle'||locked==='motor'||locked==='pedals'||locked==='breaker'){
   const s=manualState(locked);
   if(now.subject!==locked||now.kind!==s.kind||rawCap!==s.label)look(s.kind,locked,s.label,Infinity);
  }
  if(!small.matches&&!folded&&wanted()!==drawn)edgeDirty=true;
  was=c;return;
 }
 // Handle motor run start / stop with calm dwell (never snaps back to Indicators on stop)
 if(spin&&!running){
  running=true;
  if(activePrio(t)<=PRIO.run){
   if(folded&&t>=foldSupp)setFolded(false);
   look('run','motor',ev.motor.rpm<0?'Motor REV':'Motor FWD',Infinity);
  }
 }else if(!spin&&running){
  running=false;
  if(now.subject==='motor'&&now.kind==='run'){
   look('idle','motor','Motor · Stopped',t+holdMs('run'));
  }
 }else if(spin&&running&&now.subject==='motor'&&now.kind==='run'){
  const wantLbl=ev.motor.rpm<0?'Motor REV':'Motor FWD';
  if(rawCap!==wantLbl)setCap(wantLbl);
 }else if(spin&&running&&now.subject!=='motor'&&t>=until){
  if(folded&&t>=foldSupp)setFolded(false);
  look('run','motor',ev.motor.rpm<0?'Motor REV':'Motor FWD',Infinity);
 }else if(!spin&&t>=until){
  idle(true);
 }
 if(!small.matches&&!folded&&wanted()!==drawn)edgeDirty=true;
 // Evaluate highest-priority hardware events FIRST (mc tier 2 beats lamp tier 1 on same scan)
 if(was){
  if(c.mc!==was.mc&&t>=quiet)show('step','mc',c.mc?'Contactor closed':'Contactor open');
  for(const k of ['haz','turn','lamp','gear','start','power','brake']){
   if(c[k]!==was[k]){
    if(k==='brake'&&!c[k])continue; // releasing brake while shifting never hijacks view
    const n=NAME[k](c[k]);if(n){show('lamp','lamps',n);break}
   }
  }
 }
 was=c
}
const pn=protection;protection=ms=>{const r=pn(ms);watch();return r};
function applyPrefs(){
 const m=pipMode();
 if(m==='off'){setFolded(true);return}
 if(m==='open'){
  userOpen=true;
  if(folded){
   setFolded(false);
   if(!locked&&now?.kind==='idle'){const s=manualState(now.subject);look('idle',now.subject,s.label,Infinity)}
  }
 }else{
  userOpen=!!locked;
  if(!locked&&!running&&now?.kind==='idle')idle(true);
 }
}
if(typeof EV_I18N==='object'&&EV_I18N?.onChange)EV_I18N.onChange(()=>{
 const trCu=s=>EV_I18N.t(s);
 if(rawCap)setCap(rawCap);
 selLbl.textContent=trCu(TARGET_NAME[locked||'auto']||'Auto');
 foldBtn.setAttribute('aria-label',trCu(folded?'Expand close-up':'Fold close-up'));
 foldBtn.title=trCu(folded?'Expand':'Fold');
 capBtn.title=trCu(folded?'Expand close-up':'Locate in 3D');
 const lbl=rawCap||'Indicators';
 stageBtn.setAttribute('aria-label',trCu(lbl+' · Locate in 3D'));
 capBtn.setAttribute('aria-label',trCu(lbl+(folded?' · Expand close-up':' · Locate in 3D')));
});
aim('lamps');idle(false);applyPrefs();closeUp={show,fresh:()=>{last=-1e9;drawn='';if(now.kind!=='idle')until=performance.now()+4000},reaim:()=>{if(now?.subject){aim(now.subject);listed='';drawn='';last=-1e9;edgeDirty=true}},state:()=>({now,on:now.kind!=='idle',label:rawCap||text.textContent,folded,locked,userOpen}),shot,setFolded,setTarget,applyPrefs}
}
