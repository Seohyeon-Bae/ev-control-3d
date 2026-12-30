// The source recording rate is independent of the output device rate.
let ctx,master,motorGain,sound=true,lastMC=false,lastR='',lastFlash=false;
const buffers={},nominal=.82;
const AUDIO_CH=['master','motor','breaker','contactor','relays','flasher','switches','pedals','wiring','faults'];
const audioMix={master:1,motor:1,breaker:1,contactor:1,relays:1,flasher:1,switches:1,pedals:1,wiring:1,faults:1};
try{const m=JSON.parse(localStorage.getItem('evAudioMix')||'{}');for(const k of AUDIO_CH)if(typeof m[k]==='number'&&isFinite(m[k]))audioMix[k]=Math.max(0,Math.min(1,m[k]))}catch{}
const saveAudioMix=()=>{try{localStorage.setItem('evAudioMix',JSON.stringify(audioMix))}catch{}};
const syncAudioGains=()=>{
 if(!ctx)return;
 const t=ctx.currentTime;
 // Set the initial offline mix exactly. A mid-render mute still needs the live release.
 const apply=(gain,value)=>offlineSound&&(t===0||value!==0)?gain.setValueAtTime(value,t):gain.setTargetAtTime(value,t,.008);
 if(master)apply(master.gain,sound&&(offlineSound||!document.hidden)?nominal*audioMix.master:0);
 if(motorGain)apply(motorGain.gain,audioMix.motor);
 if(buffers.pedalBus)apply(buffers.pedalBus.gain,audioMix.pedals);
 for(const v of shots)if(v.chan!=='pedals')apply(v.g.gain,v.level*(audioMix[v.chan]??1));
 for(const [ch,v] of previews)if(ch!=='master')apply(v.g.gain,audioMix[ch]);
};
const muteLevels=new Map(),previewListeners=new Set(),previewBuffers=new Map();
const previews=new Map(),pendingPreviews=new Map(),sliderTimes=new Map();
function setAudioLevel(ch,val){
 if(!AUDIO_CH.includes(ch))return;
 audioMix[ch]=Math.max(0,Math.min(1,Number(val)||0));
 saveAudioMix();syncAudioGains();
 if(!ctx||audioMix[ch])return;
 const t=ctx.currentTime;
 if(ch==='master'||ch==='motor')stopMotor(t);
 if(ch==='master'||ch==='pedals'){stopSpring(gasSpring,t);stopSpring(brakeSpring,t)}
 if(ch==='master'||ch==='wiring')stopGrind(t);
}
function setAudioPower(on){
 sound=!!on;
 try{localStorage.setItem('evSound',sound?'1':'0')}catch{}
 const button=document.getElementById('sound'),title=sound?'Mute':'Unmute';
 if(button){
  button.setAttribute('aria-pressed',String(sound));
  button.title=typeof trUi==='function'?trUi(title):title
 }
 wakeSound();syncAudioGains();
 if(typeof syncSoundPower==='function')syncSoundPower();
 else if(!sound&&ctx&&!offlineSound)setTimeout(()=>{
  if(!sound&&ctx.state==='running')ctx.suspend().catch(()=>{})
 },120);
}
window.EV_AUDIO={
 channels:AUDIO_CH,tool:soundTool,
 get:()=>({...audioMix}),
 set:setAudioLevel,
 reset:()=>{muteLevels.clear();for(const k of AUDIO_CH)audioMix[k]=1;saveAudioMix();syncAudioGains()},
 isSoundOn:()=>!!sound,
 setSound:setAudioPower,
 toggleMute:ch=>{
  if(!AUDIO_CH.includes(ch))return;
  if(audioMix[ch]>0){muteLevels.set(ch,audioMix[ch]);setAudioLevel(ch,0)}
  else setAudioLevel(ch,muteLevels.get(ch)??1);
  return audioMix[ch]
 },
 preview:previewAudio,
 onPlay:fn=>{
  if(typeof fn!=='function')return ()=>{};
  previewListeners.add(fn);return ()=>previewListeners.delete(fn)
 },
 haptic:(pat,ch)=>{
  try{
   if(!sound||audioMix.master<=0)return;
   if(ch&&audioMix[ch]<=0)return;
   if(typeof EV_PREFS==='object'&&EV_PREFS&&EV_PREFS.haptics===false)return;
   navigator.vibrate?.(pat)
  }catch{}
 }
};
// Bake one mono clip per audition on demand, at the native sample rate.
// Each event is [sample, offset in ms, level, playback rate].
const auditionScores={
 master:[670,['power',0,.66,.82],['pull',36,.32],['relay',218,.63],['relay',384,.48,1.13]],
 breaker:[350,['power',0,.6,.81],['mcb',39,1.65,.93],['power',75,.3,.91]],
 contactor:[510,['pull',0,1],['drop',260,.91]],
 relays:[360,['relay',0,1.15,1.03],['relay',210,.97,1.17]],
 flasher:[1230,['tick',0,1.95],['tock',360,1.8],['tick',720,1.95],['tock',1080,1.8]],
 switches:[460,['hazard',0,1.2],['push',22,.78],['switch',140,.65,1.12],['detent',291,1.14,.95]],
 pedals:[735,['pedalPress',0,.84],['pedalSpring',12,.43,1.15],['stop',104,.63,1.25],['pedalBot',184,.84],['return',423,.47],['pedalTop',539,.92]],
 wiring:[630,['turn1',0,.95],['push',265,.92,1.15],['stop',313,.69,1.32],['lidOn',421,.83]],
 faults:[390,['blown',82,1.45]],
 motor:[1100]
};
function bakeAudition(ch){
 if(previewBuffers.has(ch))return previewBuffers.get(ch);
 const [ms,...events]=auditionScores[ch],buf=makeBuf(ctx,ms*24,24000),a=buf.getChannelData(0);
 for(const [key,offset,level,rate=1] of events){
  const src=buffers[key].getChannelData(0);
  for(let i=offset*24,x=0;i<a.length&&x<src.length-1;i++,x+=rate){
   const j=Math.floor(x);
   a[i]+=level*(src[j]+(x-j)*(src[j+1]-src[j]))
  }
 }
 if(ch==='motor')bakeMotor(a);
 // Round off high crest factor impacts before the linear channel and master faders.
 for(let i=0;i<a.length;i++)a[i]=.88*Math.tanh(1.32*a[i])*Math.min(1,i/24,(a.length-1-i)/480);
 previewBuffers.set(ch,buf);return buf
}
function fadePreview(ch){
 const v=previews.get(ch);if(!v)return;
 previews.delete(ch);
 const t=ctx.currentTime;
 v.fade.gain.setValueAtTime(1,t);
 v.fade.gain.linearRampToValueAtTime(0,t+.006);
 try{v.s.stop(t+.006)}catch{}
 buffers.auditionBus?.gain.setTargetAtTime(1/Math.max(1,previews.size),t,.012)
}
async function previewAudio(ch,opts){
 const skip={ok:false,durationMs:0},now=performance.now();
 if(!sound||!AUDIO_CH.includes(ch)||(!offlineSound&&document.hidden))return skip;
 if(opts?.fromSlider&&now-(sliderTimes.get(ch)??-Infinity)<160)return skip;
 if(opts?.fromSlider)sliderTimes.set(ch,now);
 const token={};pendingPreviews.set(ch,token);
 try{
  wakeSound();
  if(!ctx||ctx.state==='closed')return skip;
  soundReady(ctx);
  if(!offlineSound&&ctx.state!=='running')await (resuming||ctx.resume());
  if(pendingPreviews.get(ch)!==token||!audioReady()||!samplesReady)return skip;
  fadePreview(ch);
  if(!audioMix.master||!audioMix[ch])return skip;
  const buffer=bakeAudition(ch),durationMs=Math.round(buffer.duration*1000);
  const s=ctx.createBufferSource(),g=ctx.createGain(),fade=ctx.createGain();
  s.buffer=buffer;g.gain.value=ch==='master'?1:audioMix[ch];
  // Reserve headroom for overlapping auditions before the next attack.
  // Keep a single audition fully linear, including the last bit of a half-volume sample.
  if(!buffers.auditionBus){
   buffers.auditionBus=ctx.createGain();
   buffers.auditionBus.connect(master)
  }
  const sum=buffers.auditionBus.gain;
  sum.cancelScheduledValues(ctx.currentTime);
  sum.setTargetAtTime(1/(previews.size+1),ctx.currentTime,.001);
  s.connect(fade).connect(g).connect(buffers.auditionBus);
  const v={s,g,fade};
  s.onended=()=>{
   if(previews.get(ch)===v){
    previews.delete(ch);
    sum.setTargetAtTime(1/Math.max(1,previews.size),ctx.currentTime,.012)
   }
   s.disconnect();fade.disconnect();g.disconnect()
  };
  s.start(ctx.currentTime+.007);previews.set(ch,v);
  for(const fn of previewListeners)try{fn(ch,durationMs)}catch{}
  return {ok:true,durationMs}
 }catch{return skip}
 finally{if(pendingPreviews.get(ch)===token)pendingPreviews.delete(ch)}
}
const shots=new Set(),recentShots=new Map(),maxShots=16;
let offlineSound=false,resuming=false;
function releaseShot(v){
 if(!shots.delete(v))return;
 v.s.onended=null;
 v.s.disconnect();v.g.disconnect();v.p.disconnect()
}
function cutShot(v){
 try{v.s.stop()}catch{}
 releaseShot(v)
}
function clearShots(){
 pendingPreviews.clear();sliderTimes.clear();
 for(const ch of previews.keys())fadePreview(ch);
 for(const v of shots)cutShot(v);
 recentShots.clear();pushTimes.clear();nextGuide=nextCritical=0;stopMotor();
 stopGrind(ctx?.currentTime);stopSpring(gasSpring,ctx?.currentTime);stopSpring(brakeSpring,ctx?.currentTime)
}
function resumeSound(){
 // Before the first press the browser would leave the request hanging: the press itself starts the sound.
 if(navigator.userActivation?.hasBeenActive===false)return;
 if(offlineSound||resuming||document.hidden||!ctx||ctx.state==='running'||ctx.state==='closed')return;
 resuming=ctx.resume().catch(()=>{}).finally(()=>{resuming=false})
}
function audioReady(){
 if(!ctx||!sound)return false;
 if(offlineSound)return true;
 if(document.hidden)return false;
 if(ctx.state!=='running'){resumeSound();return false}
 return true
}
// The samples are unpacked while the page is idle. Falls back cleanly to ctx.createBuffer() if AudioBuffer() is unsupported.
let samplesReady=false;
function makeBuf(ac,len,rate){
 return ac?ac.createBuffer(1,len,rate):new AudioBuffer({length:len,sampleRate:rate})
}
function soundReady(ac){
 if(samplesReady)return;
 try{
  for(const [k,b64] of Object.entries(SOUNDS)){
   const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(b64):Uint8Array.from(atob(b64),ch=>ch.charCodeAt(0));
   const pcm=new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2);
   const buf=buffers[k]=makeBuf(ac,pcm.length,24000);
   const samples=buf.getChannelData(0);
   for(let i=0;i<pcm.length;i++)samples[i]=pcm[i]/32768;
  }
  samplesReady=true
 }catch{
  // If idle AudioBuffer() failed before ctx exists, wakeSound(ctx) will retry via ctx.createBuffer().
  if(!ac)samplesReady=false;
 }
}
(window.requestIdleCallback||setTimeout)(function rest(){if(!$('load').hidden)setTimeout(rest,700);else soundReady()});
for(const evName of ['pointerdown','touchstart','touchend','click','keydown']){
 addEventListener(evName,()=>{if(sound&&(!ctx||ctx.state!=='running'))wakeSound()},{capture:true,passive:true})
}
// Exact silence lets the browser or the output device doze after a while, so the next press sounds late.
// An inaudible looping hiss (about -80 dB) keeps it open; muting or hiding the page still suspends the context.
function keepOutputAwake(ac){
 const buf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=buf.getChannelData(0);
 for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*1e-4;
 const src=ac.createBufferSource();src.buffer=buf;src.loop=true;src.connect(ac.destination);src.start()
}
function wakeSound(ac){
 if(!sound){if(ctx)clearShots();return}
 if(ctx){resumeSound();return}
 if(ac)ctx=ac;
 else{
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  try{ctx=new Audio({latencyHint:'interactive'})}catch{try{ctx=new Audio()}catch{return}}
 }
 offlineSound=typeof ctx.startRendering==='function';
 if(!offlineSound){
  ctx.addEventListener('statechange',()=>{if(ctx.state!=='running')clearShots()});
  resumeSound();
  keepOutputAwake(ctx)
 }
 // Compression precedes each continuous fader so changing volume never changes its envelope.
 const bus=ctx.createGain(),lim=ctx.createDynamicsCompressor();
 lim.threshold.value=-9;lim.knee.value=9;lim.ratio.value=8;lim.attack.value=.002;lim.release.value=.14;
 master=ctx.createGain();master.gain.value=sound?nominal*audioMix.master:0;lim.connect(bus).connect(master);
 // Remove residual DC after gain modulation without changing the motor loop seam.
 // Equivalent 14 Hz high-pass with safe fallback for mobile/WebView engines lacking IIRFilterNode.
 try{
  const w=2*Math.PI*14/ctx.sampleRate,c=Math.cos(w),a=Math.sin(w)/(2*10**(-3/20));
  const dc=ctx.createIIRFilter([(1+c)/2,-1-c,(1+c)/2],[1+a,-2*c,1-a]);
  master.connect(dc).connect(ctx.destination);
 }catch{
  try{const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=14;master.connect(hp).connect(ctx.destination)}
  catch{master.connect(ctx.destination)}
 }
 soundReady(ctx);
 // Two short early reflections from opposite sides of the workbench.
 for(const [delay,pan,level] of [[.012,.36,.072],[.027,-.45,.048]]){
  const echo=ctx.createDelay(.05),soft=ctx.createBiquadFilter(),g=ctx.createGain(),p=ctx.createStereoPanner();
  p.pan.value=pan;g.gain.value=level;soft.frequency.value=3100;echo.delayTime.value=delay;
  bus.connect(echo).connect(soft).connect(p).connect(g).connect(master)
 }
 buffers.bus=lim;
 buffers.pedalBus=ctx.createGain();
 buffers.pedalBus.gain.value=audioMix.pedals;
 buffers.pedalBus.connect(bus);
 // Motor: steady bands and air loops -> level -> tone -> body -> load resonance -> pan -> limiter -> channel fader.
 motorGain=ctx.createGain();motorGain.gain.value=audioMix.motor;motorGain.connect(bus);
 const pan=ctx.createStereoPanner();pan.pan.value=.12;
 const motorLimiter=ctx.createDynamicsCompressor();
 motorLimiter.threshold.value=-2.5;motorLimiter.knee.value=6;motorLimiter.ratio.value=5;
 motorLimiter.attack.value=.002;motorLimiter.release.value=.14;
 const filter=(type,hz,q,gain=0)=>{
  const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;f.gain.value=gain;return f
 };
 motorLevel=ctx.createGain();motorLevel.gain.value=0;
 motorTone=filter('lowpass',Math.min(9500,ctx.sampleRate*.45),0);
 motorBody=filter('lowshelf',210,0);
 motorPresence=filter('peaking',1050,.50,4);
 motorAir=filter('highshelf',2400,0,5);
 motorFormant=filter('peaking',1350,1.4);
 motorMix=ctx.createGain();
 motorLevel.connect(motorTone).connect(motorBody).connect(motorPresence).connect(motorAir).connect(motorFormant).connect(motorMix).connect(pan).connect(motorLimiter).connect(motorGain);
 // Magnetic hum of a loaded shaft: the recording's own partial at twice the electrical frequency, brought forward.
 motorHum=ctx.createGain();motorHum.gain.value=0;
 motorHumBand=filter('bandpass',180,2.2);
 motorLevel.connect(motorHumBand).connect(filter('lowpass',720,0)).connect(motorHum).connect(motorMix);
 // The bench around the motor. It follows the fader, so muting the channel mutes its reflections too.
 const room=ctx.createConvolver(),wet=ctx.createGain();
 room.normalize=false;room.buffer=benchRoom();wet.gain.value=.105;
 motorLimiter.connect(room).connect(wet).connect(motorGain)
}
// ---- Motor ----
// Three club takes with separately overlapped bearing texture. Keep every band on
// the same shaft clock (even when silent), including through torque reversals.
// Samples per turn, phase offset in turns, crossover start/end Hz and the
// measured correlation with the next take at that alignment.
const MOTOR_BANDS=[
 ['mLow',720,0,34.5,48,0.35278],
 ['mMid',384,0.4921875,58.7,79,0.78944],
 ['mHigh',226,0.4372559]
];
const MOTOR_HZ=106.25,MOTOR_LEVEL=1.52;
let motorLevel,motorTone,motorBody,motorPresence,motorAir,motorFormant,motorMix,motorHum,motorHumBand,motorHold=0,trembleBuzz=null;
const motorLoops=new Map();
function motorPitch(v){
 // Ease the lowest part of the run into the lowest usable recorded rate
 // (0.55x). Match both pitch and slope where linear tracking takes over.
 const floor=24000/720*.55,join=30,hz=MOTOR_HZ*v;
 return hz>=join?hz:floor+(join-floor)*(hz/join)**(join/(join-floor))
}
function motorWeights(hz,gains){
 gains.fill(0);
 for(let i=0;i<MOTOR_BANDS.length;i++){
  const [,,,lo,hi,rho]=MOTOR_BANDS[i];
  if(lo===undefined||hz<=lo){gains[i]=1;return}
  if(hz>=hi)continue;
  const u=(hz-lo)/(hi-lo),a=Math.PI/2*u*u*(3-2*u);
  // Correlation-corrected equal power keeps the common bass from swelling.
  const trim=1/Math.sqrt(1+rho*Math.sin(2*a));
  gains[i]=trim*Math.cos(a);gains[i+1]=trim*Math.sin(a);return
 }
}
function recordedLoop(buffer,out,t,rate,offset=0,type,cut,pan){
 const s=ctx.createBufferSource(),g=ctx.createGain();
 s.buffer=buffer;s.loop=true;s.playbackRate.value=rate;g.gain.value=0;
 let node=s,f,p;
 if(type){
  f=ctx.createBiquadFilter();f.type=type;f.Q.value=type==='bandpass'?.9:0;f.frequency.value=cut;
  node=node.connect(f)
 }
 node.connect(g);
 if(pan!=null){
  p=ctx.createStereoPanner();p.pan.value=pan;g.connect(p).connect(out)
 }else g.connect(out);
 s.onended=()=>{s.disconnect();g.disconnect();f?.disconnect();p?.disconnect()};
 s.start(t,offset);return {s,g,f,p}
}
function releaseLoop(v,t,tau=.007){
 v.g.gain.cancelScheduledValues(t);
 v.g.gain.setTargetAtTime(0,t,tau);
 v.g.gain.setValueAtTime(0,t+9*tau);
 v.s.stop(t+9*tau)
}
const motorWeightsNow=new Float32Array(MOTOR_BANDS.length);
function motorFrame(v,t){
 const hz=motorPitch(v);
 motorWeights(hz,motorWeightsNow);
 for(let i=0;i<MOTOR_BANDS.length;i++){
  const [key,period,offset]=MOTOR_BANDS[i],buf=buffers[key],rate=hz*period/buf.sampleRate;
  let voice=motorLoops.get(key);
  if(!voice){
   voice=recordedLoop(buf,motorLevel,t,rate,offset*period/buf.sampleRate);
   motorLoops.set(key,voice)
  }
  motorGlide(voice.s.playbackRate,rate,t,.022);
  motorGlide(voice.g.gain,motorWeightsNow[i],t,.022)
 }
}
let _lastHallRev=false,faultEpoch=null;
const faultBank={
 hold:['faultHold',1.08],
 stutter:['faultStutter',.88],
 judder:['faultJudder',.92],
 openPhase:['faultOpenPhase',.94],
 stall:['faultStall',.96]
};
function stopTremble(t=ctx?.currentTime,fast=false){
 const b=trembleBuzz;
 if(!b)return;
 trembleBuzz=null;
 const now=t??ctx?.currentTime??0,end=now+(fast?0:.006);
 try{
  b.kill.gain.cancelScheduledValues(now);
  b.kill.gain.setValueAtTime(fast?0:1,now);
  if(!fast)b.kill.gain.linearRampToValueAtTime(0,end);
  for(const s of b.sources)try{s.stop(end)}catch{}
 }catch{}
}
function faultAudio(d,m,t){
 const c=ev.circuit||{},hall=c.hallFault||(c.hallRevPol?'revPol':'');
 const rev=hall==='revPol'&&!!d.controllerOn;
 if(rev&&!_lastHallRev)oneShot('revPolChime',t,.24,1,0,'faults');
 _lastHallRev=rev;
 const kind=c.motorFault,cfg=faultBank[kind];
 const e=Math.max(0,Math.min(1,((ev.hw.pedalPct||0)-4)/96));
 const blocked=!!hall||!!kind||!!m.stallCutoff||c.phases===false;
 if(blocked)stopMotor(t,true);
 const run=!hall&&cfg&&d.controllerOn&&d.motorCanDrive&&!m.pedalLock&&e>0;
 if(!run||faultEpoch?.kind!==kind||faultEpoch?.ctx!==ctx){
  if(!hall&&m.stallCutoff&&trembleBuzz&&e&&d.controllerOn&&faultEpoch?.kind===kind&&faultEpoch?.ctx===ctx&&t<(faultEpoch.end||0)+.15)return true;
  stopTremble(t,!!hall);
  faultEpoch=null;
 }
 if(!run)return blocked;
 if(m.stallCutoff){if(t>=(faultEpoch?.end||0)+.15)stopTremble(t);return true}
 const [key,level]=cfg;
 const locked=kind!=='stutter'&&kind!=='judder';
 if(!faultEpoch)faultEpoch={ctx,kind,start:t,end:locked?t+2.5:Infinity};
 const {start,end}=faultEpoch;
 if(t>=end)return true;
 if(!audioMix.master||!audioMix.motor||!buffers[key]){stopTremble(t);return true}
 // Preserve the recorded pitch. Use the shared tone filter as the only high cut.
 const p=e**1.15;
 motorGlide(motorTone.frequency,Math.min(ctx.sampleRate*.45,9700+1100*e),t,.030);
 motorGlide(motorBody.gain,-.6,t,.040);
 motorGlide(motorPresence.gain,.65,t,.040);
 motorGlide(motorAir.gain,.45,t,.040);
 motorGlide(motorFormant.gain,0,t,.040);
 if(!trembleBuzz){
  const kill=ctx.createGain(),gate=ctx.createGain(),out=ctx.createGain();
  const s=ctx.createBufferSource(),sources=[s],nodes=[kill,gate,out,s];
  kill.connect(motorTone);gate.connect(kill);out.connect(gate);
  s.buffer=buffers[key];s.loop=true;
  s.connect(out);s.start(t);
  out.gain.value=0;
  const cue=(id,when,amp,dest)=>{
   if(!buffers[id])return;
   const a=ctx.createBufferSource(),g=ctx.createGain();
   a.buffer=buffers[id];g.gain.value=amp;a.connect(g).connect(dest);a.start(when);sources.push(a);nodes.push(a,g);
  };
  if(t===start){cue('faultStartClunk',t,.24+.26*p,gate);window.EV_AUDIO?.haptic([26,16,32],'faults')}
  s.onended=()=>{setTimeout(()=>{for(const n of nodes)try{n.disconnect()}catch{}},60)};
  if(locked){
   gate.gain.setValueAtTime(1,Math.max(t,end-.011));
   gate.gain.linearRampToValueAtTime(0,end);
   for(const a of sources)a.stop(end);
   cue('faultCutTick',end,.24,kill);
  }
  trembleBuzz={sources,kill,gate,out,s};
 }
 const b=trembleBuzz;
 motorGlide(b.out.gain,level*(.26+.74*p),t,.018);
 return true;
}
function stopMotor(t=ctx?.currentTime,keepTremble=false){
 if(!keepTremble)stopTremble(t);
 motorHold=0;
 if(!motorLoops.size)return;
 for(const v of motorLoops.values())releaseLoop(v,t);
 motorLoops.clear();
 motorLevel.gain.cancelScheduledValues(t);
 motorLevel.gain.setTargetAtTime(0,t,.009);
 motorLevel.gain.setValueAtTime(0,t+.051);
 motorLevel.gain._last=0
}
// Air follows the load independently of the shaft's tonal bands.
function motorLoop(name,key,type,gain,rate,cut,t){
 let v=motorLoops.get(name);
 if(gain<=0){
  if(v){releaseLoop(v,t,.025);motorLoops.delete(name)}
  return
 }
 if(!v){
  v=recordedLoop(buffers[key],motorMix,t,rate,0,type,cut);
  motorLoops.set(name,v)
 }
 motorGlide(v.s.playbackRate,rate,t,.03);motorGlide(v.f.frequency,cut,t,.045);motorGlide(v.g.gain,gain,t,.05)
}
function motorGlide(param,target,t,tau){
 if(param._last===target)return;
 param.setTargetAtTime(target,t,tau);param._last=target
}


// A bench in a small workshop: a few early reflections, then a short warm tail.
function benchRoom(){
 const rate=ctx.sampleRate,n=Math.round(.16*rate),buf=ctx.createBuffer(2,n,rate);let seed=20461;
 for(const [ch,taps] of [[0,[[.0071,.62],[.0137,-.4],[.0223,.3],[.0341,-.2]]],[1,[[.0093,-.56],[.0169,.44],[.0261,-.27],[.0387,.18]]]].entries()){
  const a=buf.getChannelData(ch);let soft=0,mean=0,energy=0;
  for(const [at,g] of taps[1])a[Math.round(at*rate)]=g;
  const k=1-Math.exp(-2*Math.PI*3200/rate),low=1-Math.exp(-2*Math.PI*90/rate);
  for(let i=0;i<n;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const u=i/rate,noise=u<.006?0:(seed/2147483648-1)*.11*Math.sqrt(48000/rate)*Math.exp(-u/.032);
   soft+=k*(a[i]+noise-soft);mean+=low*(soft-mean);a[i]=(soft-mean)*Math.min(1,(n-1-i)/(.03*rate));energy+=a[i]**2
  }
  for(let i=0;i<n;i++)a[i]/=Math.sqrt(energy)
 }
 return buf
}
// The audition runs the same shaft clock and crossover law at audio rate.
// Its last 350 ms model an unloaded coast, including the closing low-pass.
function bakeMotor(a){
 const rate=24000,gains=new Float32Array(MOTOR_BANDS.length);
 const data=MOTOR_BANDS.map(([key])=>buffers[key].getChannelData(0));
 let turns=0,soft=0;
 for(let i=0;i<a.length;i++){
  const t=i/rate,coast=Math.max(0,(t-.75)/.35);
  const v=Math.sin(Math.PI/2*Math.min(1,t/.53))*(1-.86*coast);
  const hz=motorPitch(v);
  motorWeights(hz,gains);
  let sample=0;
  for(let j=0;j<data.length;j++){
   if(!gains[j])continue;
   const [,period,offset]=MOTOR_BANDS[j],x=data[j];
   const pos=(turns+offset)*period%x.length,k=Math.floor(pos);
   sample+=gains[j]*(x[k]+(pos-k)*(x[(k+1)%x.length]-x[k]))
  }
  turns+=hz/rate;
  const off=1-Math.exp(-coast*6),cut=10500-off*(8300-2600*v);
  soft+=(1-Math.exp(-2*Math.PI*cut/rate))*(sample-soft);
  a[i]=soft*(1.1-.28*off)*Math.min(1,t/.08,(1-coast)*3)
 }
}
// Opening the sound device holds the page for up to half a second, so it is done behind the loading screen.
// Touch devices keep starting the sound system at the first touch.
function openSound(){
 if(navigator.userActivation&&!compact&&!ctx&&sound)try{wakeSound()}catch(e){console.warn(e)}
}
const inferCh=key=>key==='blown'||key.startsWith('alert')?'faults':key==='pull'||key==='drop'?'contactor':key==='relay'?'relays':key==='tick'||key==='tock'?'flasher':key==='mcb'?'breaker':key.startsWith('pedal')?'pedals':key.startsWith('turn')||key==='lidOff'||key==='lidOn'?'wiring':'switches';
// Recordings whose natural take is duller than the rest of the bank.
const cueTrim={relay:1.35,blown:1.6};
function oneShot(key,t,level,rate=1,pan=0,ch){
 if(!ctx||!sound)return;
 const chan=ch||inferCh(key);
 const trimmed=level*(cueTrim[key]??1),scaled=trimmed*(audioMix[chan]??1);
 if(scaled<=.0005)return;
 if(!offlineSound){
  if(document.hidden)return;
  if(ctx.state!=='running'){
   const queuedAt=performance.now();
   resumeSound();
   (resuming||Promise.resolve()).then(()=>{
    if(ctx&&ctx.state==='running'&&sound&&!document.hidden&&performance.now()-queuedAt<350)
     oneShot(key,ctx.currentTime,level,rate,pan,chan)
   }).catch(()=>{});
   return
  }
 }
 if(!buffers[key])return;
 const now=ctx.currentTime;
 if(!offlineSound&&t<now-.08)return;
 const when=Math.max(now+.004,t||now);
 // Preserve the distinct relay pitches and the independent spring return.
 const id=key+':'+rate+':'+pan;
 if(!offlineSound&&when<(recentShots.get(id)??-1)+.018)return;
 // An offline score may contain many non-overlapping future sounds.
 if(!offlineSound&&shots.size>=maxShots){
  const victim=Array.from(shots).find(v=>!v.alert);
  if(!victim)return;
  cutShot(victim)
 }
 if(!offlineSound)recentShots.set(id,when);
 const s=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner();
 const v={s,g,p,chan,level:trimmed,alert:key.startsWith('alert')};shots.add(v);
 s.buffer=buffers[key];s.playbackRate.value=rate;
 s.onended=()=>releaseShot(v);g.gain.value=chan==='pedals'?trimmed:scaled;p.pan.value=pan;
 s.connect(g).connect(p).connect(chan==='pedals'?buffers.pedalBus:buffers.bus);s.start(Math.max(ctx.currentTime,when));
 return v
}
const screwAudio=new WeakMap(),lidAudio=new WeakMap();
// Small terminal screws: recorded strokes of a hand turning a metal thread. They sound only while a screw is
// really turning: threadMotion reports the speed of each screw, grindFrame starts, follows and stops the sound.
let grind=null,turnSpeed=0,turnPan=0,turnDir=1;
const turning=new Set();
function threadMotion(part,turns,initial,pan){
 const now=ctx.currentTime;let q=screwAudio.get(part);
 if(!q){q={last:initial,t:now-1/60};screwAudio.set(part,q)}
 const delta=turns-q.last,v=Math.abs(delta)/Math.max(1/240,Math.min(.1,now-q.t));
 q.last=turns;q.t=now;
 // Several screws moving together are heard as one hand at work.
 if(v>turnSpeed){turnSpeed=v;turnPan=pan;turnDir=Math.sign(delta)}
}
// turnLoop is the five recorded thread strokes, joined with 55 ms
// equal-power overlaps including the wrap. No frame-timed retriggers.
function stopGrind(t){
 if(grind)releaseLoop(grind,t);
 grind=null;turnSpeed=0
}
function grindFrame(t=ctx.currentTime){
 const v=turnSpeed;turnSpeed=0;
 if(!audioMix.wiring||!audioMix.master){stopGrind(t);return}
 if(v<.005){
  if(!grind)return;
  if(t-grind.moved>.11){stopGrind(t);return}
  motorGlide(grind.g.gain,0,t,.028);return
 }
 const intensity=Math.sqrt(v/(v+1.8)),rate=(turnDir>0?.73:.68)+.36*intensity;
 if(!grind)grind=recordedLoop(buffers.turnLoop,buffers.bus,t,rate,0,null,0,turnPan);
 grind.moved=t;
 motorGlide(grind.s.playbackRate,rate,t,.025);
 motorGlide(grind.p.pan,turnPan,t,.03);
 motorGlide(grind.g.gain,.45*audioMix.wiring*intensity,t,.015)
}
function hardwareFrame(){
 if(!audioReady()||typeof liftWatch==='undefined'){stopGrind(ctx?.currentTime);return}
 // A screw leaves the watch list in the frame it comes to rest: follow it through that last frame too.
 for(const g of liftWatch)turning.add(g);
 for(const g of turning){
  const p=g._parts;
  if(p)threadMotion(g,screwTurns(g,p.lv),screwTurns(g,p.from),-.1);
  if(!liftWatch.has(g))turning.delete(g)
 }
 for(const s of boxScrewList){
  if(s.u>0||screwAudio.has(s))threadMotion(s,2*_hand(s.u),0,.12)
 }
 for(const b of boxes){
  const u=coverState.phase[b.id],old=lidAudio.get(b)??u;
  if(u===old&&lidAudio.has(b))continue;
  lidAudio.set(b,u);
  if(b.id==='limit'){
   const pinch=2*_hand(clamp(clamp(u/.32,0,1)/.35,0,1));
   threadMotion(b.pinch||b.cover,pinch,0,.48);
   const turn=b.screws[0]?.rotation.z||0;
   threadMotion(b,Math.min(4,turn/(2*Math.PI)),0,.48);
   if(old<.5&&u>=.5)soundHardware('lidOff',.48);
   if(old>.48&&u<=.48)soundHardware('lidOn',.48);
   if(old<.66&&u>=.66)soundHardware('unlatch',.48);
   if(old>.64&&u<=.64)soundHardware('snap',.48);
   continue
  }
  const turn=b.screws[0]?.rotation.z||0;
  threadMotion(b,Math.min(4,turn/(2*Math.PI)),0,.11);
  // Lift begins at 42% of travel. Sound only the actual rim crossing.
  if(old<.46&&u>=.46)soundHardware('lidOff',.11);
  if(old>.435&&u<=.435)soundHardware('lidOn',.11)
 }
 grindFrame()
}
// Short, cached mono impulses share the recorded shots' mixer, voice cap and cleanup.
// Each mode is [frequency, decay time in seconds, amplitude].
const toolModes={
 wood:[[238,.032,.52],[618,.017,.29],[2110,.012,.2]],
 steel:[[760,.026,.28],[2330,.037,.29],[3820,.019,.18]],
 esd:[[145,.019,.54],[380,.011,.21],[1350,.004,.07]],
 jaw:[[310,.009,.36],[820,.006,.24],[1580,.003,.09]],
 latch:[[850,.012,.34],[1890,.014,.31],[3610,.008,.14]],
 ruler:[[565,.014,.28],[1430,.009,.4],[2750,.011,.15]],
 cloth:[]
};
function toolImpulse(kind){
 const key='tool_'+kind;
 if(buffers[key])return key;
 const rate=24000,cloth=kind==='cloth',n=Math.ceil(rate*(cloth?.19:.16));
 const data=ctx.createBuffer(1,n,rate);
 const a=data.getChannelData(0);
 let fast=0,slow=0;
 for(let i=0;i<n;i++){
  const t=i/rate,noise=Math.random()*2-1;
  fast+=.46*(noise-fast);slow+=.083*(noise-slow);
  if(cloth){
   a[i]=(fast-slow)*Math.sin(Math.PI*i/n)**2*(.72+.28*Math.cos(55*t));
   continue
  }
  let v=(fast-slow)*(kind==='esd'?.12:.48)*Math.exp(-t/.004);
  for(const [hz,tau,amp] of toolModes[kind])v+=amp*Math.sin(2*Math.PI*hz*t)*Math.exp(-t/tau);
  a[i]=v*Math.min(1,i/12,(n-i)/100)
 }
 buffers[key]=data;return key
}
function benchSurface(bench){
 const b=bench||(typeof EV_PREFS==='object'&&EV_PREFS?.workbench);
 return b==='steel'||b==='esd'?b:'wood'
}
function benchImpact(bench,t,gain,rate,pan){
 const key=toolImpulse(bench);
 oneShot(key,t,gain,rate,pan,'wiring');
 if(bench==='steel')oneShot(key,t+.047,gain*.26,rate*1.09,pan,'wiring')
}
function soundTool(kind,opts={}){
 if(!sound||!audioMix.master||!audioMix.wiring||(!offlineSound&&document.hidden))return;
 if(!ctx&&navigator.userActivation?.isActive)wakeSound();
 if(!ctx||ctx.state==='closed'||(!offlineSound&&ctx.state!=='running'&&!navigator.userActivation?.hasBeenActive))return;
 const t=ctx.currentTime+.005;
 if(kind==='land'){
  benchImpact(benchSurface(opts.bench),t,opts.heavy?.23:.17,opts.heavy?.81:1,0);
  return
 }
 if(!Object.hasOwn(toolModes,kind)||kind==='wood'||kind==='steel'||kind==='esd')return;
 const level={jaw:.125,latch:.115,ruler:.098,cloth:.083}[kind];
 oneShot(toolImpulse(kind),t,level,kind==='latch'?(opts.locked?.93:1.13):1,0,'wiring')
}
// Separate recorded textures for a sprung latch, a plug and a cartridge.
const hardwareCues={
 lidOff:[['lidOff',0,.56,1]],
 lidOn:[['lidOn',0,.60,1]],
 unlatch:[['switch',0,.27,1.08],['push',.031,.12,.83]],
 hinge:[['power',0,.23,.87],['stop',.041,.13,.88]],
 snap:[['push',0,.32,1.06],['switch',.023,.16,.95]],
 // A duct lid clicks like the terminal covers; going on, it clicks as it lands.
 ductOff:[['switch',0,.27,1.08],['push',.031,.12,.83]],
 ductOn:[['push',.19,.32,1.06],['switch',.213,.16,.95]],
 unplug:[['return',0,.21,.89],['switch',.023,.1,1.23]],
 plug:[['push',0,.27,1.12],['stop',.024,.13,1.32]],
 swap:[['push',0,.25,1.08],['stop',.037,.17,1.39]],
 extract:[['switch',0,.29,.88],['relay',.043,.13,1.24]],
 insert:[['power',0,.32,.94],['push',.027,.21,1.26]],
 fuseLand:[['stop',0,.15,1.42],['switch',.068,.065,1.52]],
 blown:[['blown',0,.72,1]]
};
function soundHardware(action,pan=0){
 if(!ctx||!sound||(!offlineSound&&document.hidden))return;
 const t=(ctx.currentTime||0)+.004,ch=action==='blown'?'faults':'wiring';
 if(action==='blown')window.EV_AUDIO?.haptic([35,40,65],'faults');
 // The existing changed() call owns the attack, including synchronous swaps.
 if(action==='plug'&&typeof swappingLugs!=='undefined'&&swappingLugs)action='swap';
 if(ch==='wiring'&&(!audioMix.master||!audioMix.wiring))return;
 const landing=['snap','hinge','lidOn','ductOn','fuseLand'].includes(action);
 const bench=landing?benchSurface():null;
 const gMul=bench==='esd'?.62:bench==='steel'?1.06:1;
 const rMul=bench==='esd'?.83:bench==='steel'?1.11:1;
 for(const [key,offset,gain,rate] of hardwareCues[action]){
  if(bench==='esd'&&action==='fuseLand'&&offset)continue;
  oneShot(key,t+offset,gain*gMul,rate*rMul,pan,ch)
 }
 if(landing)benchImpact(bench,t+hardwareCues[action][0][1],action==='lidOn'?.11:.073,action==='lidOn'?.76:1.12,pan);
 else if(action==='plug'||action==='swap'||action==='unplug')
  oneShot(toolImpulse('jaw'),t+(action==='swap'?.037:.009),.065,action==='unplug'?1.08:.86,pan,ch)
}
// Operational hints never suppress a fault. Keep the double chime clear of hints.
let nextGuide=0,nextCritical=0;
function soundAlert(level){
 if(!sound||(level!=='guide'&&level!=='critical'))return;
 if(!offlineSound)wakeSound();
 if(!audioReady())return;
 const now=ctx.currentTime,critical=level==='critical';
 if(now<(critical?nextCritical:nextGuide))return;
 const t=now+.004;
 nextGuide=now+(critical ? .45 : .24);
 if(critical)nextCritical=nextGuide;
 const ping=(hz,start,duration,peak)=>{
  const key='alert'+hz;
  if(!buffers[key]||buffers[key].sampleRate!==ctx.sampleRate){
   const rate=ctx.sampleRate;
   const buf=buffers[key]=ctx.createBuffer(1,Math.round(duration*rate),rate);
   const a=buf.getChannelData(0);
   for(let i=0;i<a.length;i++){
    const x=i/(a.length-1);
    const envelope=Math.sin(Math.PI*.5*(x<.08?x/.08:(1-x)/.92))**2;
    a[i]=envelope*Math.sin(2*Math.PI*hz*i/rate)
   }
  }
  oneShot(key,start,peak)
 };
 if(critical){
  ping(880,t,.098,.36);
  ping(660,t+.135,.118,.35)
 }else ping(740,t,.064,.175)
}
const pushTimes=new Map();
const soundPushKeys=new Set(['start','D','N','R','hazard']);
function soundDown(k,t=ctx?.currentTime){
 if(ctx&&sound&&!document.hidden&&soundPushKeys.has(k)){pushTimes.set(k,t);oneShot('hazard',t,.57,1,.07,'switches');window.EV_AUDIO?.haptic(10,'switches')}
}
function soundUp(k,t=ctx?.currentTime){
 if(!soundPushKeys.has(k))return;
 // Leave room for the second attack at 30-40 ms even on a near-instant tap.
 const start=pushTimes.get(k);pushTimes.delete(k);
 oneShot('return',start==null?t:Math.max(t,start+.058),.24,1.34,.07,'switches')
}
function soundOf(k,t=ctx?.currentTime){
 if(!ctx||!sound||k==='pedal'||(!offlineSound&&document.hidden))return;
 if(!offlineSound&&ctx.state==='running'&&t<ctx.currentTime-.08)return;
 const h=ev.hw;
 if(k==='breaker'){
  oneShot('mcb',t,.86,h.breakerA2?.98:1.13,-.45,'breaker');
  oneShot(h.breakerA2?'power':'switch',t+.036,.16,h.breakerA2?.91:1.07,-.45,'breaker');
  window.EV_AUDIO?.haptic(18,'breaker');
 }
 // ui.act plays the switch before toggling brakeSw. Both edges come from one switch.
 else if(k==='brake'){oneShot(h.brakeSw?'limitOff':'limitOn',t,.68,1,.51,'pedals');window.EV_AUDIO?.haptic(10,'pedals')}
 else if(['light','turn','left','right','center'].includes(k)){
  const position=({left:'L',right:'R',center:'OFF'})[k];
  if(!position||position!==h.turnPos){oneShot('detent',t,.52,1,.18,'switches');window.EV_AUDIO?.haptic(8,'switches')}
 }else if(soundPushKeys.has(k)){
  soundDown(k,t);
  soundUp(k,t+.11)
 }
}
// A separate joint and velocity envelope for each pedal. Small reversals
// stay inside the free play. A drag never retriggers a recorded attack.
let pedalPressArmed=true,pedalBotArmed=true,pedalTopArmed=false,lastPedalCue=-1;
const gasSpring={},brakeSpring={};
function stopSpring(j,t){
 if(j.voice)releaseLoop(j.voice,t);
 j.voice=null;j.pos=null;j.speed=0
}
function springFrame(j,pct,t){
 if(j.pos==null){j.pos=pct;j.time=t;j.speed=0;return false}
 const dt=Math.max(1/240,t-j.time),pos=clamp(j.pos,pct-.8,pct+.8),delta=pos-j.pos;
 j.pos=pos;j.time=t;
 if(!audioReady()||!audioMix.master||!audioMix.pedals||!buffers.pedalSpring){
  if(j.voice)stopSpring(j,t);
  return true
 }
 const velocity=Math.min(600,Math.abs(delta)/dt);
 j.speed+=(velocity-j.speed)*(1-Math.exp(-dt/(velocity>j.speed?.032:.052)));
 if(delta){j.lastMove=t;j.down=delta>0}
 if(!j.voice&&velocity===0)return true;
 if(t-j.lastMove>.18){stopSpring(j,t);j.pos=pos;return true}
 const brake=j===brakeSpring,depth=pct/100,strength=Math.sqrt(j.speed/(j.speed+105));
 const rate=(brake?.83:.9)+.12*depth+.17*strength+(j.down?0:.085);
 const cutoff=970+depth*520+strength*900+(j.down?0:240);
 if(!j.voice)j.voice=recordedLoop(buffers.pedalSpring,buffers.pedalBus,t,rate,brake?.31:0,'lowpass',cutoff,brake?-.18:.36);
 const v=j.voice;
 motorGlide(v.s.playbackRate,rate,t,.032);
 motorGlide(v.f.frequency,cutoff,t,.04);
 motorGlide(v.g.gain,t-j.lastMove>.075?0:(.17+.055*depth)*strength,t,.022);
 return true
}
function pedalFrame(t){
 const pct=ev?.hw?.pedalPct??0;
 if(!springFrame(gasSpring,pct,t))return;
 const active=audioReady()&&!!buffers.pedalSpring;
 if(pct<=1)pedalPressArmed=true;
 if(pct<=88)pedalBotArmed=true;
 if(pct>=10)pedalTopArmed=true;
 if(!active||!buffers.pedalBot||t-lastPedalCue<.22)return;
 if(pedalPressArmed&&pct>=5){
  pedalPressArmed=false;lastPedalCue=t;
  oneShot('pedalPress',t,.30,1.0,.36);
 }else if(pedalBotArmed&&pct>=98){
  pedalBotArmed=false;lastPedalCue=t;
  oneShot('pedalBot',t,.42,1.0,.36);
 }else if(pedalTopArmed&&pct<=1.5){
  pedalTopArmed=false;lastPedalCue=t;
  oneShot('pedalTop',t,.38,1.0,.36);
 }
}
let brkPressArmed=true,brkBotArmed=true,brkTopArmed=false,lastBrkCue=-1;
function brakePedalFrame(t){
 if(ev?.specs?.brakeType!=='analog'){stopSpring(brakeSpring,t);return}
 const pct=ev?.hw?.brakePct??0;
 if(!springFrame(brakeSpring,pct,t))return;
 const active=audioReady()&&!!buffers.pedalBot;
 if(pct<=1)brkPressArmed=true;
 if(pct<=88)brkBotArmed=true;
 if(pct>=10)brkTopArmed=true;
 if(!active||t-lastBrkCue<.20)return;
 if(brkPressArmed&&pct>=5){
  brkPressArmed=false;lastBrkCue=t;
  oneShot('pedalPress',t,.28,.94,-.18,'pedals');
 }else if(brkBotArmed&&pct>=98){
  brkBotArmed=false;lastBrkCue=t;
  oneShot('pedalBot',t,.38,.94,-.18,'pedals');
 }else if(brkTopArmed&&pct<=1.5){
  brkTopArmed=false;lastBrkCue=t;
  oneShot('pedalTop',t,.34,.94,-.18,'pedals');
 }
}
function soundFrame(d,m,t=ctx?.currentTime){
 hardwareFrame();
 if(t!=null){pedalFrame(t);brakePedalFrame(t)}
 const rel=[d.a6Ch1,d.a6Ch2,d.b8Ch1,d.b8Ch2,d.b8Ch3].map(Number).join('');
 const flashing=!!(ev.flasher.loadConnected&&ev.flasher.outL);
 if(lastMC!==d.mcMainClosed){
  const close=d.mcMainClosed;
  oneShot(close?'pull':'drop',t+.006,close?.64:.52,1,-.23,'contactor');
  if(sound&&close)window.EV_AUDIO?.haptic(14,'contactor');
 }
 if(lastR&&lastR!==rel){
  const changes=[...rel].filter((v,i)=>v!==lastR[i]).length;
  for(let i=0;i<rel.length;i++)if(rel[i]!==lastR[i]){
   const pull=rel[i]==='1';
   oneShot('relay',t+.006+.002*i,(pull?.33:.24)/Math.sqrt(changes),
    (pull?.96:1.12)+.018*(i%3),i<2?-.34:-.12)
  }
 }
 if(flashing!==lastFlash)oneShot(flashing?'tick':'tock',t+.006,flashing?.45:.41,1,-.33);
 lastR=rel;lastMC=d.mcMainClosed;lastFlash=flashing;
 if(!ctx||!sound||!offlineSound&&(ctx.state!=='running'||document.hidden))return;
 // Schedule all three source clocks before the same live render quantum.
 t=Math.max(ctx.currentTime,t||0)+(offlineSound?0:.009);
 const rpm=Math.abs(m.rpm)||0,shaft=ev.specs?.shaftLoad||'none';
 if(faultAudio(d,m,t))return;
 motorHold=rpm;
 if(motorHold<15||!audioMix.motor||!audioMix.master){
  stopMotor(t)
  return
 }
 const v=Math.min(1.3,motorHold/5000),speed=Math.min(1,v);
 // Shaft power tells drive from braking whichever way the shaft turns. It stays negative while D1 blocks pack charging.
 const watts=m.mechanicalW||(m.torqueNm||0)*m.rpm,torque=Math.min(1,Math.abs(m.torqueNm||0)/4.9);
 const brake=watts<0?Math.min(1,Math.max((m.regenA||0)/20,torque*1.8)):0;
 const powered=!brake&&(d.motorCanDrive&&Math.abs(m.targetRpm)>1&&watts>0);
 // Flooring the pedal surges until the shaft has caught up, then the note settles.
 const surge=powered?Math.max(0,Math.min(1,(Math.abs(m.targetRpm)-rpm)/1800)):0;
 const effort=powered?Math.min(1,.6*torque+.5*surge):brake;
 const heavy=shaft==='flywheel',dyno=shaft==='dyno45'||shaft==='dyno60';
 const rise=Math.sin(Math.PI/2*Math.min(1,Math.max(0,motorHold-15)/550));
 if(!motorLoops.size)motorLevel.gain.cancelScheduledValues(t);
 const hiPresence=Math.max(0,Math.min(1,(speed-.42)/.52));
 const hiEase=hiPresence*hiPresence*(3-2*hiPresence);
 const level=MOTOR_LEVEL*rise*(.54+.48*Math.sqrt(speed))*(1+.62*hiEase)*
  (powered?.88+.22*effort:brake?.74+.22*brake:heavy?.70:.65);
 motorGlide(motorLevel.gain,level,t,powered?.025:.05);
 motorGlide(motorTone.frequency,Math.min(ctx.sampleRate*.45,powered?9500:brake?5000+3400*Math.sqrt(brake)+1200*speed:3200+3800*speed),t,powered?.03:.06);
 // Keep full-range clarity across all RPMs without boosting high-frequency room hiss, and lift mid/upper clarity as mHigh takes over.
 motorGlide(motorPresence.gain,4.0+8.0*hiEase+1.0*speed,t,.05);
 motorGlide(motorAir.gain,5.0+3.0*hiEase,t,.05);
 // The same motor working against its own field: one broad resonance of the housing comes forward with the braking torque.
 motorGlide(motorFormant.gain,6*brake*Math.sqrt(speed),t,.05);
 motorGlide(motorFormant.frequency,1350+750*speed,t,.05);
 motorGlide(motorBody.gain,(shaft==='wheel'?2:heavy?1.5:dyno?1.5*effort:0)-4.5*hiEase,t,.08);
 motorGlide(motorHumBand.frequency,Math.max(55,Math.min(540,rpm/14)),t,.03);
 motorGlide(motorHum.gain,dyno?(shaft==='dyno60'?1.35:1.05)*Math.sqrt(effort):0,t,.06);
 motorFrame(v,t);
 motorLoop('fan','fan','lowpass',shaft==='fan'?.52*speed*speed:0,.7+.5*speed,800+6800*speed,t);
 motorLoop('roll','air','lowpass',shaft==='wheel'?.28*speed:0,.6+.4*speed,240+780*speed,t);
 motorLoop('mass','air','lowpass',heavy?.26*speed:0,.55+.3*speed,220+480*speed,t);
 motorLoop('field','air','bandpass',dyno?.34*speed*Math.sqrt(effort):0,.8+.25*speed,220+420*speed,t)
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  if(master)master.gain.setTargetAtTime(0,ctx.currentTime,.008);
  clearShots();
 }else{
  if(sound&&ctx)resumeSound();
  if(master)master.gain.setTargetAtTime(sound?nominal*audioMix.master:0,ctx.currentTime,.025);
 }
 if(typeof syncSoundPower==='function')syncSoundPower();
});
