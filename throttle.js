// A held key or finger supplies the demand. Moving a finger sets the travel
// relative to the first deliberate drag. Only the separate bench control latches.
let trimTime=0,footInput=null,returnAt=null,lastPedalTick=0;
// Keyboard foot. W pushes the pedal toward a held depth the way a foot does: it accelerates,
// then settles without overshoot (critically damped, about 0.30 s to 95 %), limited to 245 %/s travel.
// Up / Down move that depth while W is held. Letting go forgets it: every press starts from FOOT_DEPTH.
const FOOT_W=16,FOOT_MAX=245;let DEPTH_RATE=80,FOOT_DEPTH=30;
let footDepth=FOOT_DEPTH,pedalVel=0,trimStart=0,modOffset=0,modStart=0,modTime=0;
// Integral of a smooth adjustment velocity: 12 to 80 percentage points/s.
// Time-based so OS key repeat and renderer refresh rate do not set pedal depth.
function trimTravel(now,start=trimStart){
 const t=Math.max(0,(now-start)/1000),u=Math.min(1,t/.65);
 return 12*t+(DEPTH_RATE-12)*(.65*(u*u*u-.5*u*u*u*u)+Math.max(0,t-.65))
}
function footTrack(target,dt){
 let x=ev.hw.pedalPct;const x0=x;
 for(let n=Math.max(1,Math.ceil(dt*240)),h=dt/n;n--;){
  pedalVel=clamp(pedalVel+(FOOT_W*FOOT_W*(target-x)-2*FOOT_W*pedalVel)*h,-FOOT_MAX,FOOT_MAX);
  x=clamp(x+pedalVel*h,0,100);
 }
 if(Math.abs(target-x)<.05&&Math.abs(pedalVel)<.5){x=target;pedalVel=0}
 if(x!==x0){ev.setPedal(x);footDirty=true}
}
function footPress(){footDepth=FOOT_DEPTH;footInput=null;returnAt=null;pedalVel=0;lastPedalTick=performance.now()}
function footDepthStep(dir){footDepth=clamp(Math.round(footDepth+dir),0,100)}
// Lock the direction on the first deliberate drag so reversing it reduces pressure.
function pedalDrag(f,e,threshold){
 const dy=e.clientY-f.y;
 if(!f.direction&&Math.abs(dy)>=threshold){
  const mobile=document.documentElement.classList;
  f.direction=f.owner!==cv&&(mobile.contains('mPort')||mobile.contains('mLand'))&&dy<0?-1:1
 }
 return dy*(f.direction||1)
}
function gasStart(e){
 if(e.button!==0||footInput||arrange&&e.currentTarget===cv)return;
 wakeSound();if(down.has("accelerator")||!$('fine').hidden)stopGas();showFine(false);returnAt=null;
 footInput={id:e.pointerId,y:e.clientY,base:null,from:ev.hw.pedalPct,t:performance.now(),owner:e.currentTarget};
 try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}
 until=0;lastPedalTick=performance.now();
}
function gasMove(e){
 const f=footInput;if(!f||f.id!==e.pointerId)return;
 const dy=pedalDrag(f,e,5);
 if(f.base===null){
  if(Math.abs(dy)<5)return;
  // A press that turns straight into a drag starts from where the pedal was, not from the few percent
  // the press had ramped meanwhile; after a deliberate hold, the drag trims the pedal from where it is.
  // It never drops back to get there: the pedal waits where the press had brought it until the hand has caught up.
  f.base=performance.now()-f.t<250?f.from:ev.hw.pedalPct;f.wait=dy>0?ev.hw.pedalPct:0;f.low=dy
 }
 const k=100/clamp(innerHeight*.16,88,145);let want=f.base+dy*k;
 f.low=Math.max(f.low,dy);if(want>=f.wait||f.low-dy>2)f.wait=0;
 // Past either end the hand takes the pedal along again as soon as it turns round.
 if(want>100){f.base-=want-100;want=100}else if(want<0){f.base-=want;want=0}
 f.target=Math.max(want,f.wait);
}
function gasEnd(e){
 if(!footInput||footInput.id!==e.pointerId)return;
 footInput=null;releaseGas();
}
// Return spring: critically damped, x(t)=x0(1+wt)e^(-wt), fast initial return, soft landing.
const SPRING_W=13,BRAKE_W=21;
function releaseGas(){
 footDepth=FOOT_DEPTH;
 returnAt=ev.hw.pedalPct>0?{t:performance.now(),from:ev.hw.pedalPct}:null;
}
function stopGas(){
 footInput=null;returnAt=null;footDepth=FOOT_DEPTH;down.delete('accelerator');clearTrim();
 if(ev.hw.pedalPct)setGas(0)
}
function holdKeys(){
 const now=performance.now(),dt=clamp(now-lastPedalTick,0,120)/1000;lastPedalTick=now;
 stepBrake(now);
 const p=ev.hw.pedalPct;
 if(down.has('accelerator')){
  if(ev.hw.brakeSw){trimTime=modTime=now;syncMods(now)}
  else{
   syncMods(now);
   const dir=arrowDir(),m=modDir();
   if(dir&&now>trimTime){footDepth=clamp(footDepth+dir*(trimTravel(now)-trimTravel(trimTime)),0,100);trimTime=now}
   if(m&&now>modTime){modOffset=clamp(modOffset+m*(trimTravel(now,modStart)-trimTravel(modTime,modStart)),-footDepth,100-footDepth);modTime=now}
  }
  footTrack(clamp(footDepth+modOffset,0,100),dt);
  return
 }
 if(footInput){
  const target=footInput.target??100;
  const rate=footInput.target!=null?470:125;
  const v=p+clamp(target-p,-rate*dt,rate*dt);
  if(Math.abs(v-p)>.001){ev.setPedal(v);footDirty=true}
 }else if(returnAt){
  const wt=SPRING_W*(now-returnAt.t)/1000,v=returnAt.from*(1+wt)*Math.exp(-wt);
  ev.setPedal(v<.25?0:v);footDirty=true;
  if(v<.25)returnAt=null
 }
}
const throttleKey=$('pedalBtn');
throttleKey.onpointerdown=gasStart;
throttleKey.onpointermove=gasMove;
throttleKey.onpointercancel=throttleKey.onpointerup=throttleKey.onlostpointercapture=gasEnd;
throttleKey.oncontextmenu=e=>e.preventDefault();
throttleKey.addEventListener('wheel',e=>{
 e.preventDefault();wakeSound();returnAt=null;
 const next=clamp(Math.round((ev.hw.pedalPct+(e.deltaY>0?5:-5))/5)*5,0,100);
 if(next!==ev.hw.pedalPct){ev.setPedal(next);footDirty=true;if(typeof update==='function')update()}
},{passive:false});
// One analog demand for both the panel and 3D pedal. The caller owns click latching.
// Progressive pedal feel: crisp initial bite past the 10% switch, wide mid-band modulation, firm floor stop.
const brakeCurve=u=>{u=clamp(u,0,1);if(u<=0)return 0;return Math.min(100,(0.16*(1-Math.exp(-u*14))+0.84*(0.55*u+0.45*Math.pow(u,1.85)))*100)};
const brakeInv=p=>{
 p=clamp(p,0,100);if(p<=0)return 0;if(p>=100)return 1;
 let lo=0,hi=1;for(let i=0;i<12;i++){const m=(lo+hi)/2;if(brakeCurve(m)<p)lo=m;else hi=m}
 return (lo+hi)/2
};
let brakeInput=null,brakeReturn=null,brakeKeyboard=false,brakeTick=0,brakePrevSw=false,brakePrevFloor=false;
const brakeHaptic=ms=>{if(typeof navigator!=='undefined'&&navigator.vibrate)try{navigator.vibrate(ms)}catch{}};
function brakeStart(e){
 if(ev.specs.brakeType!=='analog'||brakeInput||e.button>0)return false;
 wakeSound();
 window._evClearBrakeLatch?.();brakeReturn=null;
 brakeInput={id:e.pointerId,owner:e.currentTarget,x:e.clientX,y:e.clientY,baseU:brakeInv(ev.hw.brakePct),axis:null,target:null};
 brakeTick=performance.now();
 try{e.currentTarget?.setPointerCapture(e.pointerId)}catch{}
 return true
}
function brakeMove(e){
 const f=brakeInput;
 if(!f||f.id!==e.pointerId)return false;
 const mobile=document.documentElement.classList,isMobPanel=f.owner!==cv&&(mobile.contains('mPort')||mobile.contains('mLand'));
 const dx=e.clientX-f.x,dyRaw=e.clientY-f.y;
 if(!f.axis){
  if(Math.hypot(dx,dyRaw)<4)return false;
  f.baseU=brakeInv(ev.hw.brakePct);
  if(isMobPanel&&Math.abs(dx)>Math.abs(dyRaw)*1.15)f.axis='x';
  else{f.axis='y';f.direction=isMobPanel&&dyRaw<0?-1:1}
 }
 let deltaU;
 if(f.axis==='x'){
  const span=Math.max(85,(f.owner?.clientWidth||140)*.82);
  deltaU=dx/span;
 }else{
  const dy=dyRaw*(f.direction||1);
  deltaU=dy/clamp(innerHeight*.16,88,145);
 }
 const u=clamp(f.baseU+deltaU,0,1);
 if(f.axis==='x')f.baseU+=u-(f.baseU+deltaU);else f.baseU+=u-(f.baseU+deltaU);
 f.target=brakeCurve(u);
 return true
}
function releaseBrake(latched){
 brakeReturn=!latched&&!brakeKeyboard&&!brakeInput&&ev.hw.brakePct>0 ?
   {t:performance.now(),from:ev.hw.brakePct}:null;
}
function brakeEnd(e,latched=false){
 if(!brakeInput||brakeInput.id!==e.pointerId)return false;
 const moved=brakeInput.target!==null;
 brakeInput=null;releaseBrake(latched && !moved);
 return moved
}
function brakeKeyStart(){
 if(brakeKeyboard||ev.specs.brakeType!=='analog')return;
 window._evClearBrakeLatch?.();brakeReturn=null;brakeKeyboard=true;brakeTick=performance.now()
}
function brakeKeyEnd(latched=false){
 if(!brakeKeyboard)return;
 brakeKeyboard=false;releaseBrake(latched===true)
}
function stopBrake(){
 brakeInput=brakeReturn=null;brakeKeyboard=false;brakePrevSw=brakePrevFloor=false;
 if(typeof window._evClearBrakeLatch==='function')window._evClearBrakeLatch();
 if(ev.specs.brakeType==='analog'&&ev.hw.brakePct){ev.setBrakePedal(0);footDirty=true}
}
function stepBrake(now){
 if(!brakeKeyboard&&!brakeInput&&!brakeReturn)return;
 if(ev.specs.brakeType!=='analog'){stopBrake();return}
 const dt=clamp(now-brakeTick,0,120)/1000; brakeTick=now;
 const p=ev.hw.brakePct;
 let next;
 if(brakeReturn){
  const wt=BRAKE_W*(now-brakeReturn.t)/1000; // stiffer than the gas: the lamp and the throttle lockout wait on it
  next=brakeReturn.from*(1+wt)*Math.exp(-wt);
  if(next<.25){next=0;brakeReturn=null}
 }else{
  const target=brakeInput?.target;
  if(target!=null){
   const delta=470*dt;
   next=p+clamp(target-p,-delta,delta);
  }else{
   // Progressive stiffness ramp on hold: snappy 0-18% bite past 10% switch, controllable 18-70% band, firm 70-100% floor stop.
   // Holding Ctrl+Space feathers braking 3x more gently (matching Ctrl+W throttle ease).
   const fine=brakeKeyboard&&typeof heldMods!=='undefined'&&(heldMods.has('ControlLeft')||heldMods.has('ControlRight'));
   const baseRate=p<18?320:(p<70?95:72);
   const rate=fine?baseRate*(p<18?.5:.34):baseRate;
   next=clamp(p+rate*dt,0,100);
  }
 }
 if(next!==p){
  ev.setBrakePedal(next);footDirty=true;
  const sw=next>10,fl=next>=98;
  if(sw&&!brakePrevSw)brakeHaptic(8);
  if(fl&&!brakePrevFloor)brakeHaptic(14);
  brakePrevSw=sw;brakePrevFloor=fl;
 }
}
$('brake')?.addEventListener('wheel',e=>{
 if(ev.specs.brakeType!=='analog')return;
 e.preventDefault();wakeSound();brakeReturn=null;
 const next=clamp(Math.round((ev.hw.brakePct+(e.deltaY>0?5:-5))/5)*5,0,100);
 if(next>0)window._evSetBrakeLatch?.(true);else window._evClearBrakeLatch?.();
 if(next!==ev.hw.brakePct){ev.setBrakePedal(next);footDirty=true;if(typeof update==='function')update()}
},{passive:false});
window._evBrakeApi={start:brakeStart,move:brakeMove,end:brakeEnd,keyStart:brakeKeyStart,keyEnd:brakeKeyEnd,stop:stopBrake};
// Canvas cancellation can bypass the ordinary pointerup handler.
for(const event of ['pointercancel','lostpointercapture'])cv.addEventListener(event,e=>{
 if(brakeInput?.owner===cv)brakeEnd(e,false)
});
addEventListener('blur',stopBrake);
addEventListener('pagehide',stopBrake);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopBrake()});
const pcFineHold=()=>typeof EV_PREFS==='object'&&EV_PREFS&&!!EV_PREFS.fineHold;
const syncPcFineTitle=()=>{
 const el=document.querySelector('#fine .spread b');
 if(!el||document.documentElement.classList.contains('mPort')||document.documentElement.classList.contains('mLand'))return;
 const raw=pcFineHold()?'Fine Throttle · Holds on close':'Fine Throttle · Resets on close';
 el.textContent=typeof EV_I18N==='object'&&EV_I18N?EV_I18N.t(raw):raw;
};
window._evSyncPcFine=syncPcFineTitle;
$('trimBtn').onclick=()=>{wakeSound();const opening=$('fine').hidden;if(!opening&&!pcFineHold())stopGas();else if(opening){if($('pedal'))$('pedal').value=ev.hw.pedalPct;if($('pedalNum'))$('pedalNum').value=ev.hw.pedalPct}syncPcFineTitle();showFine(opening)};
$('fineClose').onclick=()=>{if(!pcFineHold())stopGas();showFine(false)};
addEventListener('blur',stopGas);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopGas()});
addEventListener('pagehide',stopGas);
