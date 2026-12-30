(() => {
 'use strict';
 const defaults = {diodeInstalled:false, shaftLoad:'flywheel', brakeAction:'regen',
  brakeType:'analog', regenMode:'normal', batteryV:48};

 // Calculators use SI units unless the field suffix specifies otherwise.
 const num=(x,f=0,lo=0,hi=1e6)=>Math.min(hi,Math.max(lo,Number.isFinite(+x)?+x:f));
 const voltage=p=>num(p.batteryV,48,0,1000);
 const pct=x=>num(x,0,0,100);
 const rad=Math.PI/30;
 function batteryPack(p={}) {
  const mode=p.mode||'parallel', v=voltage(p), reverse=mode==='reverse';
  const blocked=reverse && p.diodeInstalled!==false, fault=reverse&&!blocked;
  const activePacks=fault?0:mode==='single'||blocked?1:2;
  const nominalV=fault?0:mode==='series'?2*v:v, lockout=fault||mode==='series'||!v;
  const rInt=activePacks===1?.122:mode==='series'?.244:.098;
  const loadA=lockout?0:Math.min(num(p.loadA,25),nominalV/rInt);
  const dropV=loadA*rInt, busV=nominalV-dropV;
  const packA=activePacks?loadA/activePacks:0;
  return {mode,activePacks,nominalV,busV,dropV,rInt,loadA,packA,pack1A:packA,
   pack2A:activePacks===2?packA:0,blocked,fault,lockout,lossW:dropV*loadA};
 }
 function prechargeRC(p={}) {
  // 1 mF with a 1 kΩ charging path and a permanent 47 kΩ bleeder.
  const v=voltage(p), tauBleedS=47,tauPreS=47/48,vSteadyV=v*tauPreS;
  const t=num(p.tSec), initial=num(p.initialV,p.bleed?v:0);
  const vcV=p.closed?v:p.bleed?initial*Math.exp(-t/tauBleedS):
   vSteadyV+(initial-vSteadyV)*Math.exp(-t/tauPreS);
  return {vcV,iPreMa:p.closed||p.bleed?0:Math.max(0,v-vcV),vSteadyV,tauPreS,tauBleedS,inrushNoPreA:v/.119};
 }
 function dcdcSupply(p={}) {
  const v=voltage(p), alive24V=v>=35&&p.breaker!==false;
  const ssr=p.ssrOn!==false, mc=p.mcOn!==false;
  const load24W=alive24V?5.04+.43*num(p.lampsOn,2)+9*mc+.36*ssr+
   .87*(p.controllerOn??ssr)+.226*num(p.relaysOn)+.36+.6*!!p.flasherOn:0;
  const in48W=alive24V?1.44+load24W/.9:0;
  return {out24V:alive24V?24:0,alive24V,load24W,in48W,in48A:v?in48W/v:0,driveAlive:alive24V&&!p.fuseBlown&&ssr&&mc};
 }
 function contactorHold(p={}) {
  const gear=p.gear??'D';
  const reason=p.startOn===false?'off':gear!=='D'&&gear!=='R'?'neutral':
   p.brakeOn&&p.brakeAction!=='regen'?'brake':p.coilOpen?'open':'held';
  const coilActive=reason==='held',coilA=coilActive?.375:0;
  return {coilActive,mainClosed:coilActive,coilA,coilW:24*coilA,gainRatio:coilA?num(p.driveA,32)/coilA:0,reason};
 }
 function bldcHall(p={}) {
  const elecDeg=((num(p.mechDeg,0,-1e6)*2%360)+360)%360,sector=Math.floor(elecDeg/60);
  const fault=p.fault, jitter=fault==='swap'||fault==='hall'||fault==='cycle';
  const HALL=['101','100','110','010','011','001'];
  const STEP=[[1,-1,0],[1,0,-1],[0,1,-1],[-1,1,0],[-1,0,1],[0,-1,1]];
  const hall=HALL[sector].split('').map(Number);
  if(fault==='hall') [hall[0],hall[1]]=[hall[1],hall[0]];
  if(fault==='reverse') [hall[0],hall[2]]=[hall[2],hall[0]];
  const ctrlSector=fault==='hall'||fault==='reverse'?HALL.indexOf(hall.join('')):sector;
  const phases=STEP[ctrlSector>=0?ctrlSector:sector].slice();
  if(fault==='swap'||fault==='reverse') [phases[0],phases[1]]=[phases[1],phases[0]];
  if(fault==='cycle') phases.push(phases.shift());
  if(fault==='open') phases.fill(0);
  // Swapping only 2 phases (or only 2 Hall wires) breaks commutation -> rapid vibration, 0 net speed.
  // Swapping 2 phases together with the matching Hall pair restores commutation in reverse.
  const speedMult=fault==='reverse'?-1:fault==='open'||jitter?0:1;
  return {elecDeg,sector,hall,bits:hall.join(''),phases,elecHz:Math.abs(num(p.rpm,1500,-1e6))/30,speedMult,jitter};
 }
 function pwmInverter(p={}) {
  // Illustrative buck ripple and switching overlap, 0.3 mH and 100 ns per cycle.
  const d=pct(p.dutyPct??50)/100,v=voltage(p),f=num(p.freqKhz,16,.01)*1000;
  const periodUs=1e6/f,avgV=v*d;
  return {avgV,estRpm:5000*avgV/48,periodUs,onUs:periodUs*d,rippleA:v*d*(1-d)/(.0003*f),
   swLossW:d>0&&d<1?.5*v*num(p.loadA,18)*1e-7*f:0};
 }
 const exponent=c=>c==='eco'?1.65:c==='sport'?.65:1;
 function throttleCurve(p={}) {
  const x=pct(p.pct??50),deadzone=x<=4,v=voltage(p),on=p.startOn!==false&&v>=35;
  const lockCode=deadzone?'':!on?'start':p.brakeOn?'brake':p.prevLock?'release':'';
  const locked=!!lockCode,sensorV=on?+(.8+x*.034).toFixed(2):0;
  const targetRpm=locked||deadzone?0:((x-4)/96)**exponent(p.curve)*num(p.maxRpm,5000)*v/48*
   (p.reverse?-pct(p.revLimit??100)/100:1);
  return {sensorV,targetRpm,deadzone,locked,lockCode};
 }
 function shaftLoadCompare(p={}) {
  const speed=Math.abs(num(p.rpm,3500,-1e6)),load=p.load;
  const loads={fan:[.00012,0],flywheel:[.0045,.11],wheel:[.0022,.14],
   dyno45:[.0012,2.12],dyno60:[.0016,3.74]};
  const [extra,k]=Object.hasOwn(loads,load)?loads[load]:[0,0];
  const inertia=.00018+extra;
  const attachment=r=>load==='fan'?.095*Math.min(1.2,r/5000)**2:k*Math.min(1,r/450);
  const friction=r=>.056+.22*Math.min(1.2,r/5000);
  const frictionNm=friction(speed),extraTorqueNm=attachment(speed),totalTorqueNm=frictionNm+extraTorqueNm;
  // Integrate passive coast time (no electrical braking). Estimate steady-state drive current.
  let coastStopS=0;
  for(let i=0;i<128;i++){
   const r=speed*(i+.5)/128;
   coastStopS+=inertia*rad*speed/128/(friction(r)+attachment(r));
  }
  const v=voltage(p),aux=dcdcSupply({lampsOn:3,relaysOn:1,batteryV:v}).in48W;
  const emf=.089*speed*rad,available=Math.max(0,v-.098*(aux/Math.max(1,v-8)+.06)-emf);
  const phase=speed?Math.min(55,totalTorqueNm/.089,available/(.041+.098/.95)):0;
  const watts=(emf*phase+phase*phase*.041)/.95;
  const v0=v-.098*.06,bus=(v0+Math.sqrt(Math.max(0,v0*v0-4*.098*(watts+aux))))/2;
  return {inertia,frictionNm,extraTorqueNm,totalTorqueNm,shaftW:extraTorqueNm*speed*rad,
   estCurrentA:bus>=35?.06+watts/bus:0,coastStopS,crossRpm:5381};
 }
 function brakeCompare(p={}) {
  const rpm=Math.abs(num(p.rpm,3000,-1e6)),x=pct(p.brakePct??50),analog=p.brakeType!=='switch';
  const regen=p.brakeAction!=='mc',mcClosed=regen||x<=10,v=voltage(p);
  const brakeCmd=regen&&x>10?(analog?(x-10)/90:1):0;
  const lift=p.regenMode==='coast'?0:3,strength=p.regenMode==='strong'?1.32:p.regenMode==='coast'?.66:1;
  const phaseA=regen&&v>=35?(lift+(30-lift)*brakeCmd)*strength*Math.min(1,rpm/100):0;
  const fade=Math.min(1,Math.max(0,(rpm-180)/280));
  const regenW=Math.min(v*20,Math.max(0,(rpm*rad*.089-phaseA*.041)*phaseA)*.86)*fade;
  const aux=dcdcSupply({batteryV:v,mcOn:mcClosed,lampsOn:3+(x>4),relaysOn:1+(x>4)}).in48W;
  const excess=regenW-aux-v*.06,v0=v-.098*.06;
  const busV=!v?0:p.diodeInstalled&&excess>0?v+5*excess/(excess+250):
   (v0+Math.sqrt(Math.max(0,v0*v0-4*.098*(aux-regenW))))/2;
  const current=busV>0?.06+(aux-regenW)/busV:0;
  return {brakeV:analog?+(.8+.034*x).toFixed(2):0,brakeCmd,phaseA,torqueNm:-.089*phaseA,
   regenW,packA:p.diodeInstalled?Math.max(0,current):current,busV,mcClosed};
 }
 function plcStep(state={},input={}) {
  const on=input.breaker!==false,prev={},edge=k=>prev[k]&&!state.prev?.[k];
  for(const k of ['start','d','n','r','haz']) prev[k]=on&&!!input[k];
  const m0=on&&(edge('start')?!state.m0:!!state.m0);
  let gear=!m0?'OFF':!state.m0?'N':state.m1?'D':state.m3?'R':'N';
  let edgeNote=edge('start')?'START':'';
  for(const k of ['d','n','r']) if(m0&&edge(k)){
   const allowed=k==='n'||input.brake;
   edgeNote=k.toUpperCase()+(allowed?'':' blocked');
   if(allowed) gear=k.toUpperCase();
  }
  // Turn outputs read the old counter before the hazard rung toggles it.
  const leftOut=on&&(input.turn==='L'||!!state.haz),rightOut=on&&(input.turn==='R'||!!state.haz);
  const haz=on&&(edge('haz')?!state.haz:!!state.haz);
  const m1=gear==='D',m2=gear==='N',m3=gear==='R';
  const mcCmd=(m1||m3)&&(!input.brake||input.brakeAction==='regen');
  return {m0,m1,m2,m3,haz,prev,scan:num(state.scan)+Number(on),scanMs:25,startLamp:m0,gear,
   leftOut,rightOut,mcCmd,edgeNote:edge('haz')?'HAZ':edgeNote};
 }
 function ssrFlasher(p={}) {
  const rail=p.rail24Ok!==false,ssrOn=rail&&p.ssrInput!==false;
  const load=rail&&p.lampOk!==false&&['L','R','haz'].includes(p.turn);
  const phaseMs=load?num(p.tMs,0,0,Number.MAX_SAFE_INTEGER)%720:0;
  return {ssrOn,optoMa:ssrOn?15:0,phaseMs,lampOn:load&&phaseMs<360,periodMs:720,halfMs:360};
 }
 // null means no pickup or no current path. Compare only finite clearing times.
 function clearing(r,fuse,heat=0) {
  if(r<=1.10) return null;
  const cold=!fuse&&r>=5?.009:Math.max(.0015,(fuse?4:9)/((r*r-1.21)*(fuse?1+(r/3)**4:1)));
  return cold*(1-num(heat,0,0,1));
 }
 function fuseTrip(p={}) {
  const a=Math.abs(num(p.currentA,0,-1e6));
  const rFuse=p.faultLoc==='upstream'?0:a/num(p.fuseRating,50,1),rMcb=a/num(p.breakerRating,63,1);
  const fuseTimeS=clearing(rFuse,true,p.preHeat),mcbTimeS=clearing(rMcb,false,p.mcbHeat);
  const firstTrip=fuseTimeS!==null&&(mcbTimeS===null||fuseTimeS<mcbTimeS)?'fuse':mcbTimeS!==null?'mcb':'none';
  return {rFuse,rMcb,fuseTimeS,mcbTimeS,firstTrip,fuseSafe:fuseTimeS===null};
 }
 function mcbTrip(p={}) {
  const shortA=Math.round(voltage(p)/(p.faultLoc==='upstream'?.087:.119));
  const trip=fuseTrip({...p,currentA:p.currentA??shortA});
  return {...trip,shortA,tripMode:trip.rMcb>=5?'magnetic':trip.rMcb>1.1?'thermal':'safe',winner:trip.firstTrip};
 }
 function coilFlyback(p={}) {
  // Illustrative switch-node voltage. Constant clamp with winding resistance;
  // RC trace approximates a damped oscillation. No measured parasitics available.
  const v=num(p.coilV,24),i=num(p.coilMa,375)/1000,L=num(p.inductanceMh,120)/1000;
  const diode=p.clamp==='diode',rc=p.clamp==='rc',energyMj=500*L*i*i;
  const kick=!energyMj?0:diode?.7:rc?i*Math.sqrt(L/4.7e-6):L*i/.0001;
  const peakV=v+kick,decayMs=!kick?0:1000*L*i*(v?Math.log1p(v/kick)/v:1/kick);
  function wave(tMs) {
   const t=num(tMs);
   if(!decayMs) return v;
   if(rc) return v+kick*Math.exp(-t/decayMs)*Math.cos(t/(1000*Math.sqrt(L*4.7e-6)));
   return t<decayMs?peakV:v;
  }
  return {peakV,decayMs,energyMj,clampCurrentMa:energyMj&& (diode||rc)?i*1000:0,
   stress:!energyMj||diode?'low':rc?'med':'high',wave};
 }
 function shortAwg(p={}) {
  const areaMm2=+p.awg===22?.326:+p.awg===16?1.31:5.26,length=num(p.lengthM,1.2);
  // Copper at room temperature. Calibrate each original loop to 1.2 m of 10 AWG per leg.
  const rWireOhm=.01724*length/areaMm2;
  const rLoopOhm=(p.faultLoc==='upstream'?.087:.119)+2*(rWireOhm-.01724*1.2/5.26);
  const shortA=Math.round(voltage(p)/rLoopOhm),trip=fuseTrip({...p,currentA:shortA});
  const clearMs=trip.firstTrip==='none'?null:1000*(trip.firstTrip==='mcb'?trip.mcbTimeS:trip.fuseTimeS);
  const tempRiseCPerS=length?shortA**2*rWireOhm/(.00896*areaMm2*length*385):0;
  return {areaMm2,rWireOhm,rLoopOhm,shortA,powerKw:shortA*voltage(p)/1000,tempRiseCPerS,
   clearMs,ok:areaMm2>=5.26&&clearMs!==null};
 }
 // Illustrative steady-state temperatures, not connector ratings.
 function contactLug({currentA=30,termType='xt90',oxidized=false}={}) {
  const amps=Math.abs(num(currentA,30,-1e6));
  const clean=termType==='loose'?35:termType==='bare'?14:termType==='ring'?1:.5;
  const rContactMohm=clean*(oxidized?2.5:1),dropMv=amps*rContactMohm;
  const heatW=amps*dropMv/1000,steadyTempC=Math.min(250,25+heatW*12);
  const status=steadyTempC>=150?'melt':steadyTempC>=80?'hot':steadyTempC>=45?'warm':'cool';
  return {rContactMohm,dropMv,heatW,steadyTempC,status};
 }
 // The coil always uses the 24 V rail. Dry contacts switch the controller's own supply.
 // A load short is shown after the load-side protection has cleared it.
 function relayIsolation({plcOut=true,channel='mc',fault='none',rail24Ok=true,hazard=false,turn='L'}={}) {
  const rail24V=rail24Ok?24:0,coilOn=!!(rail24Ok&&plcOut),coilW=coilOn?.226:0;
  const dry=channel==='dir'||channel==='brk',signalV=dry?5:24;
  const lampW=(hazard||turn==='haz') ? .86 : .43;
  const ratedW=dry ? .025 : channel==='turn' ? lampW :
   channel==='lamp' ? .43 : channel==='enable' ? .87 : 9;
  const loadW=coilOn&&fault==='none'?ratedW:0;
  const loadMa=loadW*1000/signalV,domain=dry?'5 V dry':'24 V';
  return {rail24V,plcLed:coilOn,coilOn,coilW,coilMa:coilW*1000/24,contactClosed:coilOn,
   signalV,domain,loadW,loadMa,gainRatio:coilOn?(dry?loadMa/(coilW*1000/24):loadW/coilW):0,plcSafe:true,
   diag:fault==='loadShort'?'isolated':fault};
 }
 function diodeProtection(p={}) {
  const scenario=p.scenario||'normal',diodeInstalled=p.diodeInstalled!==false;
  const v1=num(p.v1,48),v2=num(p.v2,scenario==='mismatch'?44:v1),load=num(p.loadA,25);
  const deltaV=v1-v2,drop=diodeInstalled?.4:0;
  let pack1A=load/2,pack2A=load/2,circulatingA=0,reverseA=0,busV=(v1+v2)/2-drop;
  let valveState=diodeInstalled?'open':'direct',safe=true,diag='normal',tradeoff=false;
  if(scenario==='regen'){
   // Reference readings at 5,000 rpm with the nominal 48 V pack.
   pack1A=pack2A=diodeInstalled?0:-8.5;
   busV=diodeInstalled?51.9:49.7;
   tradeoff=diodeInstalled;
   if(diodeInstalled) valveState='blocked';
   diag=diodeInstalled?'regenBlocked':'charging';
  }else if(scenario==='reverse'){
   pack1A=diodeInstalled?load:0;
   pack2A=0;
   busV=diodeInstalled?v1-drop:0;
   safe=diodeInstalled;
   valveState=safe?'blocked':'short';
   reverseA=safe?0:Math.round((v1+v2)/.174);
   diag=safe?'reverseBlocked':'short';
  }else if(scenario==='mismatch'&&deltaV!==0){
   if(diodeInstalled){
    valveState='blocked';
    pack1A=deltaV>0?load:0;
    pack2A=load-pack1A;
    busV=Math.max(v1,v2)-drop;
    diag='backfeedBlocked';
   }else{
    circulatingA=deltaV/(2*.122);
    pack1A+=circulatingA;
    pack2A-=circulatingA;
    safe=false;
    diag='backfeed';
   }
  }
  return {scenario,diodeInstalled,valveState,pack1A,pack2A,packA:pack1A+pack2A,deltaV,
   circulatingA,reverseA,busV:Math.max(0,busV),safe,diag,tradeoff};
 }
 function backemfCurrent(p={}) {
  const rpm=num(p.rpm,0,0,5000),batteryV=voltage(p),omega=rpm*rad;
  const backEmfV=.089*omega,netV=Math.max(0,batteryV-backEmfV),rEff=.041+.098/.95;
  const maxCurrentA=Math.min(55,netV/rEff);
  const {inertia,totalTorqueNm}=shaftLoadCompare({rpm,batteryV,load:p.load});
  const steadyA=totalTorqueNm/.089,accelHeadroomA=Math.max(0,maxCurrentA-steadyA);
  const target=throttleCurve({pct:p.throttlePct??100,batteryV}).targetRpm;
  const launchA=target?Math.min(55,batteryV/rEff,(.056+inertia*rad*target/.085)/.089):0;
  return {rpm,batteryV,backEmfV,netV,maxCurrentA,steadyA,launchA,accelHeadroomA,
   phase:rpm<500?'launch':rpm>4200?'cruise':'accel'};
 }
 function commonBusbar({fault='none',headOn=true,leftOn=true,rightOn=true,auxOn=true}={}) {
  // Teaching circuit with four branches sharing one return. The live board
  // has separate returns, so the guide below reads actual lamp outputs.
  const requested={head:headOn,left:leftOn,right:rightOn,aux:auxOn};
  const watts={head:.86,left:.43,right:.43,aux:.68},loads={},loadMa={};
  const activeRequested=Object.values(requested).filter(Boolean).length;
  let litCount=0,totalW=0;
  for(const k of Object.keys(requested)){
   const lit=!!requested[k]&&fault!=='commonOpen'&&!(fault==='oneOpen'&&k==='right');
   loads[k]=lit;
   loadMa[k]=lit?watts[k]*1000/24:0;
   if(lit){litCount++;totalW+=watts[k]}
  }
  const barV=fault==='commonOpen'&&activeRequested?24:0;
  return {fault,loads,loadMa,litCount,activeRequested,totalW,returnMa:totalW*1000/24,barV,floatingV:barV};
 }
 const physics={diodeProtection,backemfCurrent,commonBusbar,
  contactLug,relayIsolation,batteryPack,prechargeRC,dcdcSupply,contactorHold,bldcHall,pwmInverter,throttleCurve,
  shaftLoadCompare,brakeCompare,plcStep,ssrFlasher,fuseTrip,mcbTrip,coilFlyback,shortAwg};

 function sample(engine) {
  const m=engine.motor, {diodeInstalled,shaftLoad,batteryV}=engine.specs;
  const rpm=Math.abs(m.rpm), packA=m.packCurrentA, regenA=Math.max(0,-packA);
  const mode=!rpm ? 'stop' : regenA ? 'regen' :
   m.torqueNm<0 && diodeInstalled && m.busV>batteryV ? 'dynbrake' :
   m.targetRpm && m.torqueNm>0 ? 'drive' : 'coast';
  return {rpm,backEmfV:.089*rpm*Math.PI/30,busV:m.busV,driveA:m.estCurrentA,
   packA,regenA,auxW:m.controlW,torqueNm:m.torqueNm,mode,diodeInstalled,shaftLoad,batteryV,
   throttleV:m.throttleV,targetRpm:m.targetRpm,pedalLock:!!m.pedalLock,mcCoil:!!engine.derived?.mcCoil,
   mcMainClosed:!!engine.derived?.mcMainClosed,ssrOn:!!engine.derived?.ssrOn,capacitorV:m.capacitorV,
   prechargeActive:!!engine.derived?.prechargeActive,shaftW:m.shaftW,brakeV:m.brakeV,controlV:m.controlV};
 }

 function createMiniSim(opts={}) {
  const specs={...defaults,...opts};
  let engine, chargeAs, busPeakV, packMinA;
  function spinUp(rpm=5000, overrides=null) {
   Object.assign(specs,overrides);
   engine=new EVSimulatorEngine();
   Object.assign(engine.specs,specs);
   engine.setBreaker(true);
   engine.pulseButton('startBtn','Start');
   engine.setBrakePedal(100);
   engine.pulseButton('dBtn','D');
   engine.setBrakePedal(0);
   engine.stepScan();
   // Start at steady speed so lift-off braking doesn't contaminate the baseline.
   engine.motor.rpm=num(rpm);
   const ratio=engine.motor.rpm*48/Math.max(1,engine.specs.maxRpm*specs.batteryV);
   engine.setPedal(ratio ? 4+96*ratio**(1/exponent(engine.specs.throttleCurve)) : 0);
   engine.tickPhysics(0);
   chargeAs=0;
   busPeakV=engine.motor.busV;
   packMinA=engine.motor.packCurrentA;
   return read();
  }
  function read() {
   if (!engine) return spinUp();
   return {...sample(engine),energyWh:chargeAs*engine.specs.batteryV/3600,chargeAs,busPeakV,packMinA};
  }
  function step(dt,input={}) {
   if (!engine) spinUp();
   const p=typeof input==='number'?{throttlePct:input}:input||{};
   if(p.specs) setSpecs(p.specs);
   if((p.breaker??p.breakerOn)!=null) engine.setBreaker(p.breaker??p.breakerOn);
   const brake=pct(p.brakePct??(p.brakeOn||p.brake===true?100:p.brake??0));
   engine.setPedal(pct(p.throttlePct??p.pedalPct??p.throttle??0));
   engine.setBrakePedal(brake);
   if(p.startOn!=null&&!!p.startOn!==!!engine.plc.M00000) engine.pulseButton('startBtn','Start');
   if(['N','D','R'].includes(p.gear)) engine.pulseButton(p.gear.toLowerCase()+'Btn',p.gear);
   engine.stepScan();
   let left=num(dt,0,0,60);
   do {
    const h=Math.min(.05,left);
    engine.tickPhysics(h*1000);
    const m=engine.motor;
    chargeAs+=Math.max(0,-m.packCurrentA)*h;
    busPeakV=Math.max(busPeakV,m.busV);
    packMinA=Math.min(packMinA,m.packCurrentA);
    left-=h;
   } while(left>1e-10);
   return read();
  }
  function setSpecs(patch) {
   Object.assign(specs,patch);
   if (engine) {
    Object.assign(engine.specs,patch);
    engine.stepScan();
    engine.tickPhysics(0);
   }
  }
  return {spinUp,read,step,setSpecs,dispose(){engine=null}};
 }

 const board=()=>typeof ev==='object' && ev;
 function check3DReady() {
  const e=board(), w=typeof wiring==='object' && wiring;
  const sceneBusy=!!(!e?.motor || (typeof glLost!=='undefined' && glLost) || (typeof arcs!=='undefined' && arcs?.length) ||
   (typeof shorting!=='undefined' && shorting) || (typeof dragFrom!=='undefined' && dragFrom) ||
   (typeof editing!=='undefined' && editing) || (typeof arrange!=='undefined' && arrange) ||
   (typeof renderer!=='undefined' && renderer?.getContext?.()?.isContextLost?.()));
  const fault=w?.trip || w?.blown || w?.fuseOut || (w?.fault && w.fault!=='none') || e?.circuit?.motorFault;
  const dirtyWiring=!!(fault || w?.open?.size || (typeof dest!=='undefined' && dest?.size) ||
   (typeof coverState!=='undefined' && coverState?.removed?.size) ||
   (typeof plcChanged==='function' && plcChanged()));
  const [reasonKo,reasonEn]=sceneBusy ? ['보드 조작을 마친 뒤 다시 시도한다.','Finish the board interaction first.'] :
   fault ? ['고장 또는 보호 장치 상태를 확인한다.','Check faults and protective devices.'] :
   dirtyWiring ? ['배선, 덮개 또는 제어 프로그램이 바뀌었다.','Wiring, covers or control logic have changed.'] : ['',''];
  return {ok:!sceneBusy&&!dirtyWiring,dirtyWiring,reasonKo,reasonEn,sceneBusy};
 }

 let live=null;
 function syncVisuals(s) {
  window._evSetDiodeInstalled?.(s.diodeInstalled);
  (window._evSyncShaftLoad || window._evSetShaftLoad)?.(s.shaftLoad);
  window._evSetBrakeType?.(s.brakeType);
  if (typeof syncNet==='function') syncNet();
  if (typeof update==='function') update();
 }
 function stopLiveLab(shouldReturn=false) {
  if (!live) return;
  const a=live;
  live=null;
  clearInterval(a.timer);
  a.watch?.disconnect();
  window.removeEventListener('pagehide',a.exit);
  a.reset?.removeEventListener('click',a.exit,{capture:true});
  a.settings?.removeEventListener('click',a.exit,{capture:true});
  a.bar.remove();
  if (a.restorePill) a.pill.hidden=false;
  if (a.restore) {
   a.restore();
   syncVisuals(a.e.specs);
  }
  if (shouldReturn) a.onReturn?.(a.id);
 }

 function temporarySetup(e,setup) {
  const entries=[],w=typeof wiring==='object'&&wiring;
  for(const [key,value] of Object.entries(setup)) {
   if(['breakerRating','fuseRating'].includes(key)) entries.push([w||e.specs,key,value]);
   else if([...Object.keys(defaults),'throttleCurve'].includes(key)){
    entries.push([e.specs,key,value]);
    if(w&&key==='shaftLoad') entries.push([w,'load',value==='dyno60'?45:value==='dyno45'?25:0]);
   }
  }
  return {
   needed:()=>entries.some(([obj,k,v])=>obj[k]!==v),
   apply(a){
    if(!a.restore){
     const before=entries.map(([obj,k])=>[obj,k,obj[k],Object.hasOwn(obj,k)]);
     a.restore=()=>{for(const [obj,k,v,had] of before) if(had)obj[k]=v;else delete obj[k]};
    }
    for(const [obj,k,v] of entries) obj[k]=v;
   }
  };
 }
 function startLiveLab(cfg={},onReturn) {
  stopLiveLab();
  const e=board();
  if (!e?.motor) return;
  const byId=id=>document.getElementById(id);
  const modal=byId('modal'), pill=byId('catReturnPill');
  if (modal?.open) modal.close();
  const labViews={'relay-isolation':'B','contact-lug':'fuse','diode-protection':'bat',
   'backemf-current':'drive','common-busbar':'io'};
  if (!check3DReady().sceneBusy && typeof viewAt==='function')
   viewAt(cfg.view||labViews[cfg.id]||'drive');
  const ko=window.EV_I18N?.getLang?.()==='ko';
  const t=(k,en)=>ko?k:en;
  const id=cfg.id||'regen-diode';
  const setup=temporarySetup(e,cfg.recommendedSpecs||(id==='regen-diode'?defaults:{}));
  function add(parent,cls,text='',tag='div') {
   const el=document.createElement(tag);
   el.className=cls;
   el.textContent=text;
   parent.append(el);
   return el;
  }
  const bar=add(byId('stage')||document.body,'plLiveBar');
  bar.id='plLiveBar';
  bar.setAttribute('role','region');
  bar.setAttribute('aria-label',(ko?cfg.titleKo:cfg.titleEn)||t('보드 실험','Board lab'));
  const row=add(bar,'plLiveRow'), prog=add(row,'plLiveProg'), step=add(row,'plLiveStep'), read=add(row,'plLiveRead');
  prog.setAttribute('aria-hidden','true');
  let progTotal=0, progDots=[], progCnt=null;
  function setProg(at,total){
   if(total!==progTotal){
    prog.replaceChildren();progDots=[];
    for(let i=0;i<total;i++)progDots.push(add(prog,'plLiveDot','','i'));
    progCnt=add(prog,'plLiveCount','','span');
    progTotal=total;
   }
   for(let i=0;i<total;i++)progDots[i].className='plLiveDot'+(i<at?' done':i===at?' cur':'');
   const txt=(at+1)+'/'+total;
   if(progCnt.textContent!==txt)progCnt.textContent=txt;
  }
  const actions=add(bar,'plLiveActions');
  function button(label,fn) {
   const b=add(actions,'plLiveBtn',label,'button');
   b.type='button';
   b.onclick=fn;
   return b;
  }
  const a=live={e,bar,pill,restorePill:pill&&!pill.hidden,id:cfg.id||'regen-diode',onReturn,
   reset:byId('reset'),settings:byId('settingsBtn'),exit:()=>{if(live===a)stopLiveLab()}};
  if (a.restorePill) pill.hidden=true;
  let phase=0, peak=0, min=Infinity,launchPeak=0,lastRpm=0,stableTicks=0;
  const apply=button(t('실험 조건 자동 설정','Apply lab setup'),()=>{
   if (a!==live || apply.hidden || check3DReady().sceneBusy) return;
   setup.apply(a);
   syncVisuals(e.specs);
   seenTurn=seenCoil=seenDrive=false;
   phase=peak=launchPeak=lastRpm=stableTicks=0;
   min=Infinity;
   tick();
  });
  apply.classList.add('primary');
  button(t('원리 화면으로','Back to Lab'),()=>{if(live===a)stopLiveLab(true)});
  button('×',a.exit).setAttribute('aria-label',t('닫기','Close'));
  let seenDrive=false,seenCoil=false,seenTurn=false;
  function guide(s,h,ready,result) {
   const power=h.breakerA2,start=!!e.plc?.M00000,drive=e.plc?.M00001||e.plc?.M00003;
   const volts=s.busV.toFixed(1)+' V',amps=s.packA.toFixed(2)+' A',speed=Math.round(s.rpm)+' rpm';
   const coil=s.mcCoil?'MC ON':'MC OFF',ssr=s.ssrOn?'SSR ON':'SSR OFF';
   const breaker=t('차단기를 켠다','Switch on the breaker'),run=t('시동을 건다','Press Start');
   const wire=typeof wiring==='object'&&wiring;
   const active=power?start?2:1:0;
   const stage=drive?2:start?1:0;
   if(s.rpm>=400) seenDrive=true;
   if(s.mcCoil) seenCoil=true;
   // Each tuple contains a live stage, three cues, and the quantities to observe.
   switch(id){
    case 'diode-protection': {
     const packs=Number(e.circuit?.one??true)+Number(e.circuit?.two??true);
     const state=s.diodeInstalled?t('다이오드 장착','Diode fitted'):t('직결','Direct');
     return [active,breaker,t('배터리 연결 상태를 보고 시동을 건다','Check pack connections and press Start'),
      t('다이오드 장착 여부와 배터리 전류를 확인한다','Check the diode and pack current'),
      state+' · '+t('배터리 '+packs+'개',packs+' pack'+(packs===1?'':'s'))+' · '+amps];
    }
    case 'backemf-current': {
     // Signed shaft torque gives phase current. Pack current includes auxiliary loads.
     const phaseA=Math.abs(s.torqueNm)/.089,driving=drive&&s.targetRpm!==0;
     if(!drive||(!driving&&s.rpm<5)) launchPeak=0;
     if(driving&&s.rpm<1200) launchPeak=Math.max(launchPeak,phaseA);
     const target=Math.round((e.specs.maxRpm||5000)*s.batteryV/48*(e.plc.M00003?e.specs.revLimit:1));
     // A dynamometer can hold the shaft below the requested no-load speed.
     stableTicks=driving&&h.pedalPct>=99&&s.rpm>500&&Math.abs(lastRpm-s.rpm)<2?stableTicks+1:0;
     lastRpm=s.rpm;
     const cruising=stableTicks>=3;
     const cue=!launchPeak&&s.rpm>=1200?t('정지한 뒤 다시 출발한다','Stop and start again'):
      t('가속 페달을 끝까지 밟는다 (목표 '+target.toLocaleString('ko-KR')+' rpm)',
       'Press the throttle fully. Target '+target.toLocaleString('en-US')+' rpm');
     return [!drive?0:cruising&&launchPeak?2:1,ready,s.pedalLock?t('가속 페달을 놓아 잠금을 푼다','Release the throttle to unlock'):cue,
      t('기동 때와 지금의 상전류를 비교한다','Compare peak launch and cruising phase currents'),
      speed+' · '+t('기동 최대 ','Peak ')+(launchPeak?launchPeak.toFixed(1):'—')+' A · '+t('현재 ','Now ')+phaseA.toFixed(1)+' A'];
    }
    case 'common-busbar': {
     const {lamps,a6Ch2}=e.derived,bar=e.circuit?.bar!==false;
     const cue=!lamps.lamp?t('전조등을 켠다','Switch on the headlights'):
      t('오른쪽 방향지시등을 켠다','Select the right turn signal');
     return [!power?0:lamps.lamp&&a6Ch2?2:1,breaker,cue,
      t('공통 바 점퍼와 단자대 귀환선을 따라 램프 전류 경로를 확인한다',
       'Trace the shared return bar and jumper feeding the right lamp'),
      s.controlV+' V · '+t('전조등 ','Head ')+(lamps.lamp?'ON':'OFF')+' · R '+(lamps.right?'ON':'OFF')+
       ' · '+(bar?t('공통 바 연결','Bar connected'):t('공통 바 끊김','Bar open'))];
    }
    case 'contact-lug': {
     const current=Math.abs(s.driveA),ring=contactLug({currentA:current,termType:'ring'});
     return [!drive?0:seenDrive?2:1,ready,
      t('천천히 가속하며 퓨즈 단자 전류를 본다','Accelerate gently and watch the fuse current'),
      t('페달을 놓고 링 단자 발열이 줄어드는 변화를 본다','Release the pedal and compare ring lug heating'),
      current.toFixed(2)+' A · '+t('예상 발열 ','Est. heat ')+ring.heatW.toFixed(3)+' W'];
    }
    case 'relay-isolation': {
     const {a6Ch1:left,a6Ch2:right,b8Ch1:fwd,b8Ch2:rev,b8Ch3:brk}=e.derived;
     seenTurn=power&&(seenTurn||left||right);
     const lamps=left&&right?'L+R':left?'L':right?'R':'OFF';
     const cue=!start?run:!drive?t('브레이크를 밟고 D나 R을 누른다','Hold the brake and press D or R'):
      t('브레이크를 놓고 FWD·REV와 BRK 표시등을 비교한다','Release the brake and compare FWD/REV with BRK');
     return [!power?0:seenTurn?2:1,breaker,
      t('방향지시등을 켜고 릴레이 표시등을 본다','Switch on a turn signal and watch the relay LED'),cue,
      s.controlV+' V · '+lamps+' · '+(fwd?'FWD':rev?'REV':'N')+' · BRK '+(brk?'ON':'OFF')];
    }
    case 'battery-pack': return [active,breaker,run,t('가속하면서 전압 강하를 확인한다','Observe voltage sag under acceleration'),s.batteryV+' V · '+volts+' · '+amps];
    case 'precharge-rc': return [!power?0:s.prechargeActive&&s.capacitorV<.95*s.batteryV?1:2,breaker,
     t('시동을 걸기 전 충전 전압을 본다','Watch the capacitor before starting'),
     start?t('시동 후 전압을 비교한다','Compare the voltage after Start'):run,ssr+' · '+s.capacitorV.toFixed(2)+' V'];
    case 'dcdc-supply':return [!power?0:h.lampSw?2:1,breaker,t('전조등을 켠다','Switch on the lights'),
     t('전조등을 끄고 소비 전력을 비교한다','Turn lights off and compare power'),volts+' · '+s.controlV+' V · '+s.auxW.toFixed(2)+' W'];
    case 'plc-interlock': return [stage,ready,t('브레이크를 밟고 D를 다시 누른다','Hold brake and tap D again'),
     t('N을 눌러 중립으로 돌아간다','Press N to return to neutral'),(drive?e.plc.M00001?'D':'R':start?'N':'OFF')+' · '+coil];
    case 'ssr-flasher':return [!start?0:e.derived.a6Ch1||e.derived.a6Ch2?2:1,power?run:breaker,
     t('시동으로 SSR을 켜고 비상등이나 플래셔 다이얼을 돌린다','Press Start for SSR, then try hazards or the flasher dial'),
     t('SSR 표시등과 램프 점멸 주기를 함께 확인한다','Watch the SSR indicator and blink period together'),ssr+' · '+(e.flasher?.outL?'ON':'OFF')];
    case 'contactor-hold':case 'coil-flyback':return [seenCoil&&!s.mcCoil?2:s.mcCoil?1:0,ready,
     t('N을 눌러 코일 전류를 끊는다','Press N to de-energize the coil'),
     t('주접점이 열렸는지 확인한다','Check that the main contacts opened'),coil+' · '+(s.mcCoil?'0.375':'0')+' A'];
    case 'anl-fuse':case 'mcb-trip':case 'short-awg': {
     const fuse=id==='anl-fuse',rating=fuse?wire?.fuseRating:wire?.breakerRating;
     const current=fuse?s.driveA:s.packA;
     return [!power?0:seenDrive?2:1,breaker,ready,
      id==='short-awg'?t('전원선과 신호선 굵기를 비교한다','Compare power and signal wires'):t('전류를 정격과 비교한다','Compare current with the rating'),
      current.toFixed(2)+' A · '+(rating??(fuse?50:63))+' A'];
    }
    case 'throttle-lock':return [!drive?0:h.pedalPct>10?2:1,ready,t('페달을 천천히 밟으며 0.80~4.20 V 전압 변화를 본다','Press the pedal gently and watch 0.80–4.20 V change'),
     t('페달을 놓았을 때 0 V가 아닌 0.80 V로 돌아오는지 확인한다','Release the pedal and confirm it rests at 0.80 V, not 0 V'),s.throttleV.toFixed(2)+' V · '+Math.round(s.targetRpm)+' rpm'];
    case 'bldc-hall':case 'pwm-inverter':case 'shaft-loads':
     return [!drive?0:seenDrive?2:1,ready,t('가속 페달을 천천히 밟는다','Press throttle gradually'),
      id==='shaft-loads'?t('페달을 놓고 감속을 관찰한다','Release throttle and observe deceleration'):
      id==='bldc-hall'?t('회전수와 홀 신호 주파수를 비교한다','Compare speed and Hall frequency'):t('페달을 조절하며 속도를 비교한다','Vary throttle and compare speed'),
      speed+' · '+(id==='bldc-hall'?(s.rpm/30).toFixed(1)+' Hz':id==='shaft-loads'?s.shaftW.toFixed(1)+' W':s.throttleV.toFixed(2)+' V')+' · '+amps];
    case 'brake-modes':return [phase,ready,t('가속 페달을 놓고 제동한다','Release throttle and brake'),
     t('접촉기 상태와 전류를 확인한다','Check contactor and current'),coil+' · '+speed+' · '+amps];
    default:return [phase,ready,t('가속 페달을 놓고 제동한다','Release throttle and brake'),result];
   }
  }
  function tick() {
   if (live!==a) return;
   if (modal?.open && modal.classList.contains('settingsModal')) return a.exit();
   const s=sample(e), h=e.hw, brake=h.brakePct>10 || h.brakeSw;
   apply.hidden=!setup.needed();
   apply.style.display=apply.hidden?'none':'';
   if (!phase && s.rpm>=1200) phase=1;
   if (phase===1 && s.rpm<180) phase=0;
   if (phase && brake && s.rpm>0) {
    peak=Math.max(peak,s.busV);
    min=Math.min(min,s.packA);
    phase=2;
   }
   const result=min<-.5 ? t('배터리 충전','Pack charging') :
    s.diodeInstalled && peak>s.batteryV && min<.05 ? t('역전류 차단','Reverse current blocked') :
    t('충전 미확인','No charge detected');

   const ready=!h.breakerA2 ? t('차단기를 켠다','Switch on the breaker') :
    !e.plc?.M00000 ? t('시동을 건다','Press Start') :
    !e.plc.M00001 && !e.plc.M00003 ? t('브레이크를 밟고 D를 누른다','Hold brake and press D') :
    t('브레이크를 놓고 1,200 rpm까지 가속한다','Release brake, reach 1200 rpm');
   const [index,...cues]=guide(s,h,ready,result);
   const data={...s,busPeakV:peak||s.busV,packMinA:Number.isFinite(min)?min:s.packA,phase:index};
   const local=v=>typeof v==='function'?local(v(data)):typeof v==='string'?v:v?.[ko?'ko':'en'];
   const steps=Array.isArray(cfg.steps)?cfg.steps:cfg.steps?.[ko?'ko':'en'];
   const total=steps?.length||3,at=Math.min(index,total-1);
   setProg(at,total);
   const message=local(steps?.[at])||cues[index];
   if (step.textContent!==message) step.textContent=message;
   const values=local(cfg.telemetry)||cues[3]||
    Math.round(s.rpm)+' rpm · '+(phase===2?t('최저 ','min '):'')+data.packMinA.toFixed(1)+' A · '+
    (phase===2?t('최고 ','max '):'')+data.busPeakV.toFixed(1)+' V';
   if (read.textContent!==values) read.textContent=values;
  }
  window.addEventListener('pagehide',a.exit);
  a.reset?.addEventListener('click',a.exit,{capture:true});
  a.settings?.addEventListener('click',a.exit,{capture:true});
  if (modal && typeof MutationObserver==='function') {
   a.watch=new MutationObserver(tick);
   a.watch.observe(modal,{attributes:true,attributeFilter:['open','class']});
  }
  a.timer=setInterval(tick,100);
  tick();
 }
 window.EV_PRINCIPLES_LIVE={createMiniSim,physics,check3DReady,startLiveLab,stopLiveLab,isLiveActive:()=>!!live};
})();

