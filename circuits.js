// The two ends of a conductor can be released independently. A plug opens all its pins together.
const terminals=[],wiring={open:new Set(),fault:'none',breakerRating:63,fuseRating:50,fuseOut:false,blown:false,trip:false,amp:0,peak:0,heat:0,load:0,fuseHeat:0,reason:''};
function terminal(section,title,net,ends,group,at){
 const id='p'+terminals.length;
 const refs=ends.map(val=>{let n=Math.abs(val),end=val<0?2:1,[tag,a,b]=ENDS[n];return {tag,p:end===1?a:b,q:end===1?b:a,n,end}});
 terminals.push({id,section,title,net,refs,group,at:at||refs[0].p});
 return terminals[terminals.length-1]
}
const add=terminal,POWER='Battery & breaker',DC='DC power',DRIVE='Drive panel',CONTROL='Control panel',FLASH='Turn signals',PHASE='Motor',EXTERNAL='Connectors';
for(let j=0;j<2;j++){
 const n=j+1,i=9+13*j,k=26+j*5;
 add(POWER,'Battery '+n+' · XT90','bat'+n,[-i,-(i+2)],'xt'+n+'plug',[52.5+28.5*j,-100,12]);
 for(let [a,b,pol] of [[i+1,k,'+'],[i+3,k+3,'−']]){
  add(POWER,'TB1 · Battery '+n+' '+pol+' IN','bat'+n,[-a]);
  add(POWER,'TB1 · Battery '+n+' '+pol+' OUT','bat'+n,[b])
 }
 add(POWER,'Diode · '+n+' anode','bat'+n,[-k]).diodeOnly=true;
 add(POWER,'Diode · '+n+' cathode','bat'+n,[k+1]).diodeOnly=true;
 add(POWER,'Breaker · '+(1+j*2)+' IN','bat'+n,[-(k+1)]);
 add(POWER,'Breaker · '+(2+j*2)+' OUT','bat'+n,[k+2]);
 add(POWER,'TB2 · Battery '+n+' +','bat'+n,[-(k+2)]);
 add(POWER,'TB2 · Battery '+n+' −','bat'+n,[-(k+3)]);
 for(let e of [1,-1])add(POWER,'TB2 · Link '+(j?'−':'+')+' '+(e===1?'1':'2'),'parallel',[(k+4)*e])
}
for(let j=0;j<2;j++){
 const pol=j?'−':'+';
 for(const [i,name] of [[102+2*j,'TB2 · DC/DC '],[105-2*j,'DC/DC · OUT '],[106+j,'TB2 · 48 V '],[109+j*2,'TB3 · OUT '],[114+j*2,'TB4 · OUT ']]){
  const net=i<106?'dc':i<108?'feed':'bus';
  add(DC,name+pol,net,[i]);
  add(DC,(i<103||i===104?'DC/DC · IN ':i<106?'TB8 · IN ':i<108?'TB3 · IN ':i===109?'Fuse · IN ':i===111?'TB4 · IN ':i===114?'SSR · 1 ':'Controller · B')+pol,net,[-i])
 }
 add(DRIVE,'Contactor · A'+(j+1),'mc',[183+j]);
 add(DRIVE,'SSR · '+(j?3:4),'ssr',[117+j]);
}
add(DC,'Fuse · OUT +','bus',[110]);add(DC,'TB4 · IN +','bus',[-110]);add(DC,'SSR · 2','bus',[115]);add(DC,'Controller · B+','bus',[-115]);
for(let j=0;j<3;j++){
 const k=177+j*2,t='UVW'[j];
 add(PHASE,'Controller · '+t,'phase'+t,[k]);
 add(PHASE,'Contactor · L'+(j+1),'phase'+t,[-k]);
 add(PHASE,'Contactor · T'+(j+1),'phase'+t,[k+1]);
 add(PHASE,'Motor · '+t,'phase'+t,[-(237+j)]);
 add(EXTERNAL,['Hall plug','Drive plug','Pedal & brake plug'][j],'plug'+j,Array.from({length:j?4:5},(_,i)=>-(356+[0,5,9][j]+i)),'socket'+j,[258+j*31,906,25])
}
const pinNames=['+5 V','Hall A','Hall B','Hall C','RTN','+5 V','Signal','RTN'];
for(let j=0;j<8;j++){
 const t=(j<5?'TB6 · Hall ':'TB5 · Pedal ')+(1+j%5)+' '+pinNames[j],net=j<5?'hall':'gas';
 for(let side=0;side<2;side++){
  add(EXTERNAL,t+(side?' / load':' / supply'),net,[240+j*2+side]);
  add(DRIVE,'TB7 · '+pinNames[j]+(j<5?' Hall':' Pedal')+(side?' / B':' / A'),net,[119+j*2+side])
 }
}
for(let j=0;j<6;j++){
 const net=['fwd','rev','brk','startBus','mc','ret'][j],t=['FWD','REV','BRK','START','MC','GND'][j];
 add('TB12','TB12 · '+(j+1)+' '+t+' / A',net,[-(90+j*2)]);
 add('TB12','TB12 · '+(j+1)+' '+t+' / B',net,[91+j*2]);
 add(DRIVE,'TB7 · '+(j+9)+' '+t+' IN',net,[-(91+j*2)]);
 add(DRIVE,'TB7 · '+(j+9)+' '+t+' OUT',net,[135+j])
}
add(DRIVE,'TB7 · 12 PWR','pwr',[141]);
['FWD','REV','BRK','COM'].forEach((name,j)=>{
 add(DRIVE,'Drive relay · '+[5,6,7,1][j]+' '+name,['fwd','rev','brk','relayReturn'][j],[142+j*2]);
 add(DRIVE,'Drive relay · '+[9,10,11,15][j]+' '+name,['fwdSw','revSw','brkSw','rtn'][j],[143+j*2])
});
for(const [i,title,key] of [[64,'Flasher · L','flL'],[65,'Flasher · E','flE'],[66,'Flasher · B+','flB'],[-64,'Turn relay · 13 L','flL'],[68,'Turn relay · 5 LEFT','coilL'],[67,'Turn relay · 6 RIGHT','coilR'],[69,'Turn relay · 1 COM','coilNeg'],[70,'Turn relay · 9 LEFT','left'],[71,'Turn relay · 10 RIGHT','right']])add(FLASH,title,key,[i]);
add(FLASH,'Turn relay · 13–14 jumper','bar',[],'bridge13',[210,297,22]);
const inKeys=['start','D','N','R','brake','light','leftSel','rightSel','hazard','plcPwr','plcPwr','inCom'];
const inLabels=['START','Drive D','Neutral N','Reverse R','Brake','Headlights','Turn left','Turn right','Hazard','+24 V supply','24 V GND','Input COM'];
const inPins=['P00','P01','P02','P03','P04','P06','P07','P08','P09','24V','24G','COM'];
const inputWires=[36,38,41,44,46,49,51,54,56,58,60,62];
inputWires.forEach((k,i)=>add('PLC IN','PLC · '+inPins[i]+' '+inLabels[i],inKeys[i],[k]));
for(const [k,t,n] of [[37,'20','powerLamp'],[39,'21','startLamp'],[40,'21 / TB12','startBus'],[42,'22','dLamp'],[43,'22 / TB12','fwd'],[45,'23','nLamp'],[47,'24','rLamp'],[48,'24 / TB12','rev'],[50,'25','mc'],[52,'26','brakeLamp'],[53,'26 / TB12','brk'],[55,'28','lightLamp'],[57,'29','coilL'],[-283,'2A','coilR'],[59,'COM0','com1'],[61,'COM1','com2'],[63,'COM2','com3']])add('PLC OUT','PLC · '+(t.startsWith('COM')?'':'P')+t,n,[k]);
const tb8Names=['Status lamps','Gear lamps','Brake / headlights / reverse','Turn lamps','PLC GND','PLC input COM','Turn relay','Drive panel TB12','Flasher E','START / DC input','Gear switches','Headlight switches','Brake switch','PLC +24 V','PLC COM0','PLC COM1','PLC COM2','Flasher B+'];
['return0','return1','return2','return3','plcPwr','inCom','coilNeg','ret','flE','supply0','supply1','supply2','brake','plcPwr','com1','com2','com3','flB'].forEach((key,i)=>add('TB8','TB8 · '+(i<9?'GND · ':'24V · ')+tb8Names[i],key,[72+i]));
add('TB8','TB8 · 1–12 GND bar','dc',[],'negBar',[239,353.5,20.5]);
add('TB8','TB8 · 13–24 +24 V bar','dc',[],'posBar',[239,458,20.5]);
for(const [i,tag,net,xyz] of [[0,'coilBridge','a6coil',[150,289,22]],[1,'b8coil','b8coil',[302,734,22]],[2,'b8out','b8out',[298,793,22]]]){
 add(i?DRIVE:FLASH,['Turn relay · 1–4 jumper','Drive relay · 1–4 jumper','Drive relay · 13–15 jumper'][i],net,[],tag,xyz)
}
// External boxes in the conductor order used by nets.py.
const externalNets=['supply0','start','supply1','D','N','R','supply2','light','leftSel','rightSel','hazard','return0','powerLamp','startLamp','return1','dLamp','nLamp','gearR','return2','brakeLamp','lightLamp','reverseLamp','return3','left','right'];
const externalTitles=['Start +24 V','START','Gear +24 V','Drive','Neutral','Reverse','Lights +24 V','Lights','Turn L','Turn R','Hazard','Power GND','Power','Start','Gear GND','D','N','R','Lights GND','Stop','Lights','Reverse','Turn GND','Left','Right'];
externalNets.forEach((n,i)=>add(i<11?'Controls':'Indicators',externalTitles[i],n,[-(185+i)]));
// The two leads end on the N.O pair inside the limit switch; reachable once its cover is off.
for(const [n,x,label] of [[235,1033.6,'3 N.O'],[236,1048.4,'4 N.O']]){
 const i=ENDS.findIndex(q=>/^wire/.test(q[0])&&Math.hypot(q[2][0]-x,q[2][1]-978.6)<3);
 add(i<0?'Controls':'Limit switch',i<0?(n===235?'Brake +24 V':'Brake switch'):'Limit switch · '+label,'brake',[i<0?-n:-i])
}
// Dedicated 3-pin TB5B · Brake terminal block (exact twin of 3-pin TB5 · Pedal, side-by-side at x=540, y=-740)
for(const [idx,x,lbl,net] of [[1,532,'+5 V','brkAn'],[2,541,'BRK_AN (0.8–4.2 V)','brkAn'],[3,549,'RTN','brkAn']]){
 add('TB5B · Brake','TB5B · Brake '+idx+' '+lbl,net,[],'tb5b',[x,740,17]);
 terminals.at(-1).analogOnly=true;
}
// Conductor ends on the switch and lamp terminals inside the control boxes. Reachable once a box is open.
BOXENDS.forEach((e,i)=>{
 const n=ENDS.findIndex(q=>q[0]===e.tag);if(n<0)return;
 const far=p=>Math.hypot(p[0]-e.end[0],p[1]-e.end[1],p[2]-e.end[2]),first=far(ENDS[n][1])<far(ENDS[n][2]);
 add('Control boxes',e.box+' · '+e.device.replace(/^\S+ /,'')+' '+e.terminal,'box'+i,[first?n:-n]);
 const id='box'+(e.box[1]-1);
 Object.assign(terminals.at(-1),{box:id,coverId:id,node:e.device+'|'+e.terminal.split(' ')[0],feed:e.net,inner:true})
});
const diodeFitted=()=>ev.specs.diodeInstalled!==false;
const hiddenDiode=t=>t?.diodeOnly&&!diodeFitted();
const hiddenBrake=t=>ev.specs?.brakeType==='analog'?t?.section==='Limit switch':!!t?.analogOnly;
function powerState(){
 const w=wiring,dis=new Set(terminals.filter(q=>!hiddenDiode(q)&&!hiddenBrake(q)&&w.open.has(q.id)).map(q=>q.net)),ok=(...n)=>n.every(k=>!dis.has(k));
 const isPlcInPin=t=>t&&/^P0[0-9]$/.test(t.pin||'')&&(t.section==='PLC IN'||t.coverId==='plcIn');
 for(const t of terminals)if(crossed(t)){
  const s=target(t);
  if(isPlcInPin(t)&&isPlcInPin(s))continue;
  dis.add(t.net);if(!s.blank)dis.add(s.net)
 }
 const brkInOk=ok('inCom','brake');
 const inSrcOk=['start','D','N','R','brake',null,'light','leftSel','rightSel','hazard'].map((k,i)=>!!k&&(i===4?brkInOk:ok('inCom',k,'supply'+(i===0?0:i<4?1:2))));
 const q=ev.hw.breakerA2,one=ok('bat1'),two=ok('bat2'),joined=ok('parallel');
 const source=one||two,post=q&&source,ctrl=post&&(two||joined)&&ok('dc','plcPwr'),feed=post&&(one||joined)&&ok('feed');
 const bus=feed&&ok('bus')&&!w.blown&&!w.fuseOut;
 const inMask=['start','D','N','R','brake',null,'light','leftSel','rightSel','hazard'].map((k,i)=>i===4?brkInOk:ok('inCom',k,'supply'+(i===0?0:i<4?1:2)));
 const lamps={};['power','start','d','n','r','brake','lamp','revLight','left','right'].forEach((n,i)=>{
  lamps[n]=ok(['powerLamp','startLamp','dLamp','nLamp','rLamp','brakeLamp','lightLamp','rLamp','left','right'][i],'return'+(i<2?0:i<5?1:i<8?2:3),i<4?'com1':i<6||i===7?'com2':'com3')
 });
 lamps.revLight&&=ok('reverseLamp');lamps.r&&=ok('gearR');
 const coil=ok('ret','relayReturn'),rt=ok('rtn'),ign=ok('startBus','com1');
 const fl=ok('flL','flE','flB'),turn=ok('coilNeg','com3');
 const tb7PwrOk=!['wire129','wire133'].some(tag=>terminals.some(t=>w.open.has(t.id)&&t.refs.some(r=>r.tag===tag)));
 return patchState({source,post,ctrl,feed,bus,one,two,joined,inMask,inSrcOk,lamps,fl,bar:ok('bar'),coilL:turn&&ok('coilL'),coilR:turn&&ok('coilR','a6coil'),ign,
  pwr:ign&&ok('pwr','plug1'),ssr:ign&&ok('ssr','ret'),mc:ok('mc','ret','com2'),
  b1:coil&&ok('fwd','com1'),b2:coil&&ok('rev','com2','b8coil'),b3:coil&&ok('brk','com2','b8coil'),
  fwd:rt&&ok('fwdSw','plug1','b8out'),rev:rt&&ok('revSw','plug1','b8out'),brk:rt&&ok('brkSw','plug2'),
  hall:ok('hall','plug0'),gas:ok('gas','plug2'),brkAn:ok('brkAn','plug2')&&tb7PwrOk,phases:ok('phaseU','phaseV','phaseW')})
}
// ---- Short-circuit search on the conductors as they are landed now ----
// Screws joined inside a part are one node; a wire joins the screws its two lugs sit on. A short is one
// node holding both poles of a supply. A reversal is a polarised load with its two pins on the wrong poles.
// Runs that continue inside a duct share one far end.
const CONCEALED={60:76,58:85,237:178,238:180,239:182};
let netFixed=null;
function netParts(){
 if(netFixed)return netFixed;
 const ends=terminals.filter(t=>!t.group&&!t.inner&&t.refs.length===1),wires=new Map(),end=v=>ends.find(t=>t.refs[0].n===Math.abs(v)&&t.refs[0].end===(v<0?2:1));
 for(const t of ends){const r=t.refs[0];if(!wires.has(r.n))wires.set(r.n,[null,null]);wires.get(r.n)[r.end-1]=t}
 return netFixed={wires,pin:v=>end(v),screwId:new Map(screws.map((g,i)=>[g,'c'+i]))}
}
function netSolve(fuseIn,mcIn,line=true,out=[]){
 const P=netParts(),up=new Map(),find=k=>{let p=up.get(k);if(p===undefined||p===k)return k;p=find(p);up.set(k,p);return p},join=(a,b)=>{const x=find(a),y=find(b);if(x!==y)up.set(x,y)};
 const node=s=>s.screw?P.screwId.get(s.screw):s.id,home=v=>node(P.pin(v)),bridge=(a,b)=>join(home(a),home(b));
 // Rail poles: the IN and OUT screws of one column are one piece of metal. TB8 has a bar per half.
 const barIn=['negBar','posBar'].map(g=>!wiring.open.has(terminals.find(t=>t.group===g).id));
 for(const s of sockets){
  const c=coverForTerminal(s);
  if(/^tb[1-4]$/.test(c))join(node(s),c+':'+Math.round(s.at[0]));
  else if(c==='tb8'){const half=+(s.at[1]>406);if(barIn[half])join(node(s),'bar'+half)}
 }
 if(line){
  if(diodeFitted()){bridge(-26,27);bridge(-31,32)}
  bridge(-27,28);bridge(-32,33)
 }
 bridge(-114,115);
 if(fuseIn)bridge(-109,110);
 if(mcIn){bridge(-177,178);bridge(-179,180);bridge(-181,182)}
 const plug=[0,1].map(i=>!wiring.open.has(terminals.find(t=>t.group==='xt'+(i+1)+'plug').id));
 for(const [n,[a,b]] of P.wires){
  // Splice the two conductors in place of each removed diode. Only
  // their TB1 and breaker ends retain seats and open-circuit states.
  const at=(t,k)=>t&&hiddenDiode(t)?'bypass:'+t.net:t?(wiring.open.has(t.id)?'loose'+n+'.'+k:node(target(t))):'far'+(CONCEALED[n]||n);
  join(at(a,1),at(b,2))
 }
 const roots=a=>new Set(a.map(find));
 plug.forEach((p,i)=>{if(out.includes(i))plug[i]=false});
 return {find,home:v=>find(home(v)),pos:roots([plug[0]&&'far10',plug[1]&&'far23'].filter(Boolean)),neg:roots([plug[0]&&'far12',plug[1]&&'far25'].filter(Boolean))}
}
// ---- Battery side ----
// Two batteries, the diode after each positive lead and the two breaker poles as one small directed circuit.
// Current runs round a ring whose batteries add up to more than nothing. A ring through a breaker pole is the
// breaker's to clear; a ring without one stays shorted whatever the breaker does.
function batteryScan(){
 const g=netSolve(false,false,false),plugged=[0,1].filter(i=>!wiring.open.has(terminals.find(t=>t.group==='xt'+(i+1)+'plug').id));
 const pole=[[g.find('far10'),g.find('far12')],[g.find('far23'),g.find('far25')]],minus=g.home(-104),edges=[];
 for(const i of plugged){const [p,n]=pole[i];edges.push({a:n,b:p,v:48,bat:i},{a:p,b:n,v:-48,bat:i})}
 for(const k of [26,31]){
  const a=g.home(-k),c=g.home(k+1),i=g.home(-(k+1)),o=g.home(k+2);
  if(diodeFitted())edges.push({a,b:c,v:0});
  edges.push({a:i,b:o,v:0,brk:true},{a:o,b:i,v:0,brk:true})
 }
 const rings=[];
 for(const s of edges.filter(e=>e.v>0)){
  const walk=(at,used,seen)=>{
   if(at===s.a){if(used.reduce((x,e)=>x+e.v,0)>0)rings.push(used);return}
   if(seen.has(at))return;const on=new Set(seen).add(at);
   for(const e of edges)if(e.a===at&&!used.includes(e)&&!(e.bat!==undefined&&used.some(u=>u.bat===e.bat)))walk(e.b,[...used,e],on)
  };walk(s.b,[s],new Set())
 }
 const dead=rings.filter(r=>!r.some(e=>e.brk)),test=wiring.fault==='shortBat';
 const short=test?plugged:[0,1].filter(i=>dead.some(r=>r.some(e=>e.bat===i)));
 // Fitted the wrong way round, a battery is held off by its own diode.
 const reversed=plugged.filter(i=>pole[i][0]===minus&&pole[i][1]!==minus);
 // One battery's − on the other's +: no closed loop, but the two voltages add up on the 48 V supply.
 const series=plugged.length===2&&!short.length&&!reversed.length&&(pole[0][0]===pole[1][1]||pole[1][0]===pole[0][1]);
 return {short,reversed,series,line:rings.some(r=>r.some(e=>e.brk)),test}
}
const batteryText=b=>'Battery short: '+(b.short.length>1?'Battery 1 and 2 shorted together at TB1':'Battery '+(b.short[0]+1)+' + and − joined')+', Breaker cannot clear it';
// First power fault in one solved net, or null.
function netFault(g,line){
 const short=[...g.pos].find(r=>g.neg.has(r));
 if(short!==undefined&&!line)return null;
 if(short!==undefined)return {kind:'48 V short',root:short};
 const dp=g.home(-102),dm=g.home(-104);
 if(g.neg.has(dp)&&g.pos.has(dm))return {kind:'DC/DC + and − reversed',root:dp};
 const cp=g.home(-115),cm=g.home(-116);
 if(g.neg.has(cp)&&g.pos.has(cm))return {kind:'Controller + and − reversed',root:cp};
 if(g.pos.has(dp)&&g.neg.has(dm)){ // 24 V side, only while the DC/DC is fed
  const op=g.home(105),om=g.home(103);
  if(op===om)return {kind:'24 V short',root:op};
  if(g.home(58)===om&&g.home(60)===op)return {kind:'PLC 24 V and GND reversed',root:om}
 }
 return null
}
// faultA sits ahead of fuse F1 (the 63 A breaker must clear it), faultB only shows with F1 in circuit.
function faultScan(c,label){
 const b0=c.bat,off=diodeFitted()?[...b0.short,...b0.reversed]:b0.short,line=netSolve(false,true,true,off),all=netSolve(true,true,true,off);
 const crossedLine=[...line.pos].some(r=>line.neg.has(r)),a=netFault(line,b0.line),b=a||crossedLine?null:netFault(all,true);
 const text=(f,g)=>{
  if(!f)return '';
  if(label&&/ reversed/.test(f.kind))return label;
  const moved=terminals.find(t=>!t.group&&!t.inner&&!wiring.open.has(t.id)&&target(t)!==t&&g.find(target(t).screw?netParts().screwId.get(target(t).screw):target(t).id)===f.root);
  const w=moved||terminals.find(t=>!wiring.open.has(t.id)&&target(t)!==t);if(w)c.diagAt=c.shortAt=w;
  return f.kind+(w&&!/ reversed/.test(f.kind)?': '+landed(w):'')
 };
 c.faultA=text(a,line);c.faultB=text(b,all);
 if(!diodeFitted()&&b0.reversed.length&&!b0.short.length){
  // Require a closed path. A loose XT90, TB1 lug or link can break the loop.
  if(c.joined&&b0.line&&crossedLine)
   c.faultA='Battery polarity reversed without blocking diode (pack-to-pack short)';
  else if(a?.kind.startsWith('DC/DC')||(!wiring.fuseOut&&!wiring.blown&&b?.kind.startsWith('Controller')))
   c.faultA='Reversed 48 V bus without blocking diode (controller/DC-DC polarity fault)';
  if(c.faultA)c.faultB='';
 }
 // Motor side: which motor lead each controller output reaches through the contactor.
 const pins=g=>[177,179,181].map(v=>g.home(v)),legs=[-237,-238,-239].map(v=>all.home(v)),out=pins(all);
 const joined=o=>new Set(o).size<3;
 c.phaseShort=joined(pins(netSolve(true,false)))?'always':joined(out)?'mc':'';
 c.phaseMap=out.map(r=>{const j=legs.flatMap((x,i)=>x===r?[i]:[]);return j.length===1?j[0]:-1})
}
ev.onDiodeChange=()=>{syncNet();protection(0)};
function syncNet(){
 if(typeof initCovers==='function'&&!coverState.ready)initCovers();
 const changedDiode=ev.circuit?.diodeInstalled!==diodeFitted();
 ev.circuit=powerState();ev.circuit.diodeInstalled=diodeFitted();ev.stepScan();ev.tickPhysics(0);
 if(changedDiode)window._evSyncDiodeState?.();
}
// The device that clears a short: the fuse opens for good, the breaker handle is up for an instant and snaps back down.
function clearShort(blow,reason,peak){
 const w=wiring,c=ev.circuit;w.reason=reason;w.peak=peak;w.heat=0;
 if(blow){w.blown=true;w.fuseHeat=0;w.amp=0;if(!(typeof lastArcSoundAt==='number'&&performance.now()-lastArcSoundAt<250))soundHardware('blown');renderer.shadowMap.needsUpdate=true}
 else{
  w.trip=true;w.amp=0;ev.setBreaker(false);w.wasOn=false;
  Object.assign(springs.breaker??={},{x:1,v:0});soundOf('breaker',ctx?ctx.currentTime+.09:undefined)
 }
 syncNet();w.amp=ev.motor.packCurrentA;dirty=true
}
// Accelerated, illustrative cold curves. Thermal pickup above rating, magnetic knee at 5x.
// Estimate which device reaches its threshold first even when a frame spans both events.
function clearingSeconds(r,fuse){
 if(!fuse&&r>=5)return .009;
 if(r<=1.10)return Infinity;
 return Math.max(.0015,(fuse?4:9)/((r*r-1.21)*(fuse?1+(r/3)**4:1)));
}
function shortChoice(upstream,reason){
 const w=wiring,peak=Math.round((ev.specs.batteryV||48)/(upstream?.087:.119));
 const f=upstream?Infinity:clearingSeconds(peak/w.fuseRating,true)*(1-Math.min(1,w.fuseHeat));
 const b=clearingSeconds(peak/w.breakerRating,false)*(1-Math.min(1,w.heat));
 return {blow:f<b,reason,peak,ms:1000*Math.min(f,b)}
}
// What a short made right now would trip: {blow, reason} or null.
function liveShort(){
 const w=wiring,c=ev.circuit,h=ev.hw,d=ev.derived;if(!h.breakerA2||!c)return null;
 if(c.faultA)return shortChoice(true,c.faultA);
 if(w.blown||w.fuseOut)return null;
 if(c.faultB)return shortChoice(false,c.faultB);
 const driving=d.controllerOn&&d.kellyFwd!==d.kellyRev&&h.pedalPct>5&&!ev.motor.pedalLock;
 return c.phaseShort&&driving&&(c.phaseShort==='always'||d.mcMainClosed)?shortChoice(false,'Motor phase short'):null
}
function protection(ms){
 const w=wiring,c=ev.circuit,d=ev.derived,h=ev.hw;
 if(!c)return;
 // A short made while the panel is live strikes at its terminal. One that was wired beforehand meets a tight
 // screw: the breaker drops, or the fuse opens, the moment it is switched in, and nothing arcs at the terminal.
 const shorted=!!(c.faultA||c.faultB||c.phaseShort||w.fault!=='none'),live=!!w.wasOn&&!w.wasShort;
 w.wasOn=h.breakerA2;w.wasShort=shorted;
 const on=h.breakerA2,intact=!w.blown&&!w.fuseOut;
 // Downstream faults pass both devices. Upstream faults bypass F1.
 const upstream=on&&(!!c.faultA||c.post&&w.fault==='shortA');
 const driving=d.controllerOn&&d.kellyFwd!==d.kellyRev&&h.pedalPct>5&&!ev.motor.pedalLock;
 const phase=!!c.phaseShort&&driving&&(c.phaseShort==='always'||d.mcMainClosed);
 const downstream=on&&intact&&!upstream&&(!!c.faultB||phase||c.bus&&w.fault==='shortB');
 const brkR=w.breakerRating||63,m=ev.motor,dt=Math.max(0,ms)/1000;
 if(upstream||downstream){
  const reason=upstream?c.faultA||'Short at TB2':c.faultB||(phase?'Motor phase short':'Load short');
  const hit=shortChoice(upstream,reason);
  // Resolve sub-frame clearing immediately. The visual effect has its own, slower clock.
  w.clearMs=hit.ms;w.amp=hit.peak;
  if(live)strikeShort(c,upstream,phase&&!c.faultB);
  clearShort(hit.blow,reason,hit.peak);
  return
 }
 const main=on?m.packCurrentA:0,branch=intact&&c.bus?Math.abs(m.estCurrentA):0;
 w.amp=main;
 const rt=Math.abs(main)/brkR,rf=branch/w.fuseRating;
 const bt=clearingSeconds(rt,false),ft=clearingSeconds(rf,true);
 const bLeft=Number.isFinite(bt)?bt*Math.max(0,1-w.heat):Infinity;
 const fLeft=Number.isFinite(ft)?ft*Math.max(0,1-w.fuseHeat):Infinity;
 const elapsed=Math.min(dt,bLeft,fLeft);
 w.heat=Number.isFinite(bt)?w.heat+elapsed/bt:w.heat*Math.exp(-dt/14);
 w.fuseHeat=Number.isFinite(ft)?w.fuseHeat+elapsed/ft:w.fuseHeat*Math.exp(-dt/7);
 if(Math.min(bLeft,fLeft)<=dt){
  const blow=fLeft<bLeft,peak=blow?branch:Math.abs(main);
  w.clearMs=elapsed*1000;
  clearShort(blow,'Overload '+Math.round(peak)+' A',peak)
 }
 if(!w.trip&&!w.blown)w.reason=''
}
