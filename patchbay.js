// Contact rows are ordered by the conductor's function, independently of physical pin ordering.
const rows=[],dest=new Map();
function bank(title,indices){
 const list=indices.map(n=>terminals.find(t=>!t.group&&t.refs[0].n===Math.abs(n)&&t.refs[0].end===(n<0?2:1)));
 if(list.some(t=>!t))throw Error('Terminal map: '+title);
 list.forEach((t,i)=>{t.row=list;t.index=i;t.bank=title});rows.push(list);return list
}
const names=['5V','HA','HB','HC','RTN','5V','SIG','RTN'];
const plugWires=[154,150,152,153,151,168,170,169];
for(let [i,n] of plugWires.entries())add(EXTERNAL,'Pin '+[5,18,17,16,21,4,3,20][i]+' · '+names[i],i<5?'hall':'gas',[-n]);
for(let [n,key,title] of [[160,'revSw','14 REV'],[161,'pwr','7 PWR'],[162,'rtn','6 RTN'],[163,'fwdSw','12 FWD'],[171,'brkSw','13 BRK']])add(EXTERNAL,'Pin '+title,key,[-n]);
const range=(n,i,d=2)=>Array.from({length:n},(_,j)=>i+j*d);
const routes=(k,n,i)=>[
 bank(k+' plug',plugWires.slice(i,i+n).map(z=>-z)),
 bank(k+' TB7 / controller',range(n,120+i*2)),
 bank(k+' TB7 / field',range(n,119+i*2)),
 bank(k+' TB / supply',range(n,240+i*2)),
 bank(k+' TB / load',range(n,241+i*2))
];
const halls=routes('Hall',5,0),pedals=routes('Throttle',3,5);
const phases=[bank('Controller phases',[177,179,181]),bank('Contactor line',[-177,-179,-181]),bank('Contactor load',[178,180,182]),bank('Motor U/V/W',[-237,-238,-239])];
const turns=[bank('Turn inputs',[67,68]),bank('Turn outputs',[71,70])];
const gears=bank('Gear switches',[38,41,44]);
const ctrl3=[bank('TB12 panel',[-90,-92,-94]),bank('TB12 drive',[91,93,95]),bank('TB7 commands',[-91,-93,-95]),bank('TB7 coils',[135,136,137]),bank('Drive relay coils',[142,144,146]),bank('Drive relay output',[143,145,147])];
const dirPins=[bank('Direction pins',[-163,-160])];
const bat1Pol=[bank('TB1 Battery 1 IN',[-10,-12]),bank('TB1 Battery 1 OUT',[26,29]),bank('TB2 Battery 1',[-28,-29])];
const bat2Pol=[bank('TB1 Battery 2 IN',[-23,-25]),bank('TB1 Battery 2 OUT',[31,34]),bank('TB2 Battery 2',[-33,-34])];
const dcPol=[bank('TB2 DC/DC',[102,104]),bank('TB8 DC IN',[-105,-103])];
const busPol=[bank('TB2 48 V',[106,107]),bank('TB3 IN',[-106,-107]),bank('TB3 OUT',[109,111]),bank('TB4 IN',[-110,-111]),bank('TB4 OUT',[114,116])];
const ssrPol=[bank('SSR input',[118,117])];
// Reposition branch leads along the same common bar without changing polarity.
bank('TB8 GND',range(9,72,1));
bank('TB8 +24 V',range(9,81,1));
const target=t=>dest.get(t)||t;
// ---- Names people read: block, printed mark, and the row only where a mark appears on two rows ----
const STRIP_MARK={'+5 V':'5V','Hall A':'HA','Hall B':'HB','Hall C':'HC','Signal':'SIG','RTN':'RTN'};
function nameParts(t){
 const [block,...rest]=t.title.replace(/ · (2nd|right)$/,'').replace(/ · #\d+$/,'').split(' · ');
 let mark=rest.join(' '),row='';
 if(/^TB(5|6|7|12)$/.test(block)){
  const side=/(?: \/ (A|B|supply|load)| (IN|OUT))$/.exec(mark);
  if(side){row=/^(A|supply|IN)$/.test(side[1]||side[2])?'upper':'lower';mark=mark.slice(0,side.index)}
  mark=mark.replace(/^(Hall|Pedal) \d /,'').replace(/^\d+ (?=\D)/,'');
  const pedal=/ Pedal$/.test(mark);mark=mark.replace(/ (Hall|Pedal)$/,'');mark=STRIP_MARK[mark]||mark;
  if(block==='TB7'&&pedal&&mark!=='SIG')mark='pedal '+mark
 }else if(/^PLC/.test(block))mark=mark.split(' ')[0];
 else if(block==='TB2'||block==='TB1')mark=mark.replace(/^Battery (\d) (.)/,'BT$1 $2').replace(/^Link/,'link');
 return {block:block==='PLC IN'||block==='PLC OUT'?'PLC':block,mark,row}
}
const termName=t=>{const n=nameParts(t);return [n.block,n.mark].filter(Boolean).join(' ')+(n.row?' ('+n.row+')':'')};
// A slot beside the wire's own terminal: the shared block name is not said twice.
const slotName=(s,t)=>{const n=nameParts(s),o=t&&nameParts(t);return (o&&o.block===n.block?n.mark||n.block:[n.block,n.mark].filter(Boolean).join(' '))+(n.row&&!(o&&o.block===n.block&&o.row===n.row)?' ('+n.row+')':'')};
const landed=w=>{const n=nameParts(w);return [n.block,n.mark].filter(Boolean).join(' ')+' connected to '+slotName(target(w),w)};
// Wires dropped in free space keep their hand position until seated again.
const parked=new Map();
// Empty screws have an identity but never represent a conductor or an open circuit.
const blanks=[];
function spare(id,at,name){
 blanks.push({id:'empty'+blanks.length,at,coverId:id,title:({plcIn:'PLC IN',plcOut:'PLC OUT'}[id]||id.toUpperCase())+' \u00b7 '+name,blank:true,refs:[]})
}
for(const [id,x,y] of [['tb3',20,686],['tb4',20,1048]]){
 for(let j=0;j<4;j++)for(let side=0;side<2;side++){
  if(j%2||id==='tb4'&&j===2&&side)spare(id,[x+j*28.5,y+side*20,17],(j+1)+(side?' OUT':' IN'))
 }
}
for(const j of [9,10,11,21,22,23])spare('tb8',[275,308.85+8.5*j-(j<12?2.5:0),21.5],(j<12?'GND ':'24V ')+(j+1));
for(const [x,n] of [[1033.6,'1 N.C'],[1048.4,'2 N.C']]){spare('limit',[x,992.8,11.39],n);blanks.at(-1).title='Limit switch \u00b7 '+n}
// Screw centres and lug seats of the rebuilt PLC strips. Outer row low, inner row high.
const PLC_STRIP={x0:165,pitch:8.4,stagger:4.2,rows:[[83.5,94.5],[162.5,151.5]],tops:[40.5,46.5]};
function plcSeat(input,i){
 const r=i%2,k=Math.floor(i/2),y=PLC_STRIP.rows[input?0:1][r];
 return {x:PLC_STRIP.x0+PLC_STRIP.pitch*k+PLC_STRIP.stagger*r,screw:y,y:y+(input?-4:4),z:r?47:41}
}
// DC PLC, tables 7.2.4 and 7.3.4. Two staggered rows, 24 M3 screws per strip.
// Lugs that share a screw are stacked. Lid and screw meshes are built from the same seats in covers.js.
const plcSlots={};
for(const input of [true,false]){
 const id=input?'plcIn':'plcOut',pins=input?
 ['RX','485+','TX','485-','SG',...Array.from({length:16},(_,n)=>'P0'+n.toString(16).toUpperCase()),'COM','24G','24V']:
 ['PWR1','PE','PWR2','NC',...Array.from({length:4},(_,j)=>[...Array.from({length:4},(_,i)=>'P2'+(4*j+i).toString(16).toUpperCase()),'COM'+j]).flat()];
 plcSlots[id]=pins.map((pin,i)=>{
  const s=plcSeat(input,i),at=[s.x,s.y,s.z];
  const wires=terminals.filter(w=>w.section===(input?'PLC IN':'PLC OUT')&&w.title.split(' \u00b7 ')[1].split(' ')[0]===pin);
  if(!wires.length){spare(id,at,pin+' · #'+(i+1));blanks.at(-1).pin=pin}
  wires.forEach((w,j)=>{w.at=[s.x,s.y,s.z+j*0.65];w.stack=j;w.pin=pin;w.title+=' · #'+(i+1)});
  return {pin,...s}
 })
}
// Leads that leave through a gland, a potted case or a sealed box belong to that device.
for(const t of terminals)if(!t.group&&(/^(Controller|DC\/DC) \u00b7/.test(t.title)||t.section==='Controls'||t.section==='Indicators'))t.fixed=true;
// Crimp hardware per wire end, exported by the mesh run. Kinds: ring, fork, pin, tab, bullet.
const lugMeta=new Map();
for(const m of LUGENDS)lugMeta.set(m.tag+'@'+m.end.map(v=>Math.round(v)).join(','),m);
const metaCache=new Map(); // by wire end: neither the ends nor the export change
function metaOf(w){
 const r=w&&w.refs&&w.refs[0];if(!r)return null;
 let m=metaCache.get(r);if(m===undefined)metaCache.set(r,m=findMeta(r));return m
}
function findMeta(r){
 const exact=lugMeta.get(r.tag+'@'+r.p.map(v=>Math.round(v)).join(','));
 if(exact)return exact;
 let best=null,d0=1.5;
 for(const m of LUGENDS)if(m.tag===r.tag){const d=Math.hypot(m.end[0]-r.p[0],m.end[1]-r.p[1],m.end[2]-r.p[2]);if(d<d0){d0=d;best=m}}
 return best
}
const loadPins=new Set([...halls[4],...pedals[4]]);
function kindOf(t){
 if(!t)return '';
 if(t.blank)return t.kind||'lug';
 const k=metaOf(t)?.kind,c=coverForTerminal(t);
 if(k==='ring'||k==='fork')return 'lug';
 if(k)return k;
 return loadPins.has(t)?'pin':c==='bullets'?'bullet':c==='flasherPin'?'tab':'lug'
}
// One screw takes two conductors at most: two lugs stacked face to face, or two ferrules
// either side of the screw in a rising clamp. Each screw gets a second seat.
const STACKED=new Set(['tb1','tb2','tb3','tb4','tb5','tb6','tb7','tb8','tb12','plcIn','plcOut','driveRelay','turnRelay','mcPin','ssr','fuse','diodePin','motor','breakerPin','limit',...BOXLIDS.map(d=>d.bodyTag)]);
const screws=[];
{
 const byKey=new Map();
 for(const s of [...terminals.filter(t=>!t.fixed&&!t.group&&t.refs.length<=1),...blanks]){
  const c=coverForTerminal(s);if(!STACKED.has(c))continue;
  const kind=kindOf(s);if(kind!=='lug'&&kind!=='pin')continue;
  const key=s.box?c+':'+s.node:kind==='lug'?c+':'+Math.round(s.at[0]*2)+','+Math.round(s.at[1]*2):s.id;
  if(!byKey.has(key))byKey.set(key,{kind,cover:c,slots:[]});
  byKey.get(key).slots.push(s)
 }
 for(const g of byKey.values()){
  const base=g.slots[0];
  if(g.slots.length===1){
   const m=metaOf(base);let at;
   if(g.kind==='pin'){
    const sx=m?.stud?m.stud[0]:base.at[0];
    at=[Math.abs(base.at[0]-sx)>.3?2*sx-base.at[0]:base.at[0]+3.4,base.at[1],base.at[2]]
   }else at=[base.at[0],base.at[1],base.at[2]+(base.box?-.65:m?.h||.9)];
   blanks.push({id:'twin'+blanks.length,at,coverId:g.cover,kind:g.kind,blank:true,refs:[],box:base.box,node:base.node,pin:base.pin,
    title:(base.blank?base.title:base.title.split(' \u00b7 ').slice(0,2).join(' \u00b7 '))+(g.kind==='pin'?' \u00b7 right':' \u00b7 2nd')});
   g.slots.push(blanks.at(-1))
  }
  // Inside a control box the screws face the back, so the seat nearest the switch is the higher one.
  g.slots.sort((a,b)=>g.kind==='pin'?a.at[0]-b.at[0]:base.box?b.at[2]-a.at[2]:a.at[2]-b.at[2]);
  g.slots.forEach((s,i)=>{s.screw=g;s.level=i});
  screws.push(g)
 }
}
const sockets=[...terminals.filter(t=>!t.fixed),...blanks],bySlot=new Map();
function holderOf(slot){return bySlot.get(slot)||slot}
function isSlotFree(slot){const w=holderOf(slot);return !!w&&(w.blank||wiring.open.has(w.id))}
function setSeat(w,s){
 if(w===s){dest.delete(w);bySlot.delete(s)}
 else{dest.set(w,s);bySlot.set(s,w)}
}
function physicalPin(t){return t&&!t.group&&(t.blank||t.refs.length===1)&&coverForTerminal(t)}
function mounting(t){
 const c=physicalPin(t);
 if(!c)return '';
 if(['bullets','fieldPin'].includes(c))return c;
 if(['breakerPin','diodePin','controllerPin'].includes(c)||c==='mcPin'&&t.net!=='mc')return 'power';
 if(/^tb(1|2|3|4)$/.test(c)||c==='motor'||c==='fuse'||c==='ssr'&&t.net==='bus')return 'power';
 return 'signal'
}
function mateable(w,s){
 if(hiddenDiode(w)||hiddenDiode(s))return false;
 if(!w||w.blank||!s||w.fixed||s.fixed)return false;
 if(w===s)return true;
 if(kindOf(w)!==kindOf(s))return false;
 const m=mounting(w);
 return m?m===mounting(s):!!w.row&&w.row===s.row
}
function busSide(t){
 if(physicalPin(t)!=='tb8')return '';
 const side=t.at[1]<406?'GND':'24V';
 const bar=terminals.find(x=>x.group===(side==='GND'?'negBar':'posBar'));
 return bar&&wiring.open.has(bar.id)?'':side
}
const sameScrew=(a,b)=>a===b||!!a.screw&&a.screw===b.screw;
const plcInIdx=w=>w&&/^P0[0-9]$/.test(w.pin||'')&&(w.section==='PLC IN'||w.coverId==='plcIn')?+w.pin[2]:-1;
function crossed(w){
 if(hiddenDiode(w)||hiddenBrake(w)||wiring.open.has(w.id))return false;
 const s=target(w);
 if(plcInIdx(w)>=0&&plcInIdx(s)>=0)return false;
 return !w.inner&&coverForTerminal(w)!=='limit'&&!sameScrew(w,s)&&!(w.row&&w.row===s.row)&&!(busSide(w)&&busSide(w)===busSide(s)&&Math.abs(s.at[0]-w.at[0])<4.5)
}
function pathMap(banks){
 let order=banks[0].map((_,j)=>j);
 for(const row of banks)order=order.map(j=>{if(j<0)return -1;const t=target(row[j]);return row.findIndex(r=>sameScrew(r,t))});
 return order
}
function _swapDest(t,u){
 const a=target(t),b=target(u);
 carryOver(t,a,b,u);
 setSeat(t,b);setSeat(u,a);
}
function _blockCover(t,u){
 for(const x of [t,u]){
  if(x&&typeof isCovered==='function'&&isCovered(x)){
   const cid=coverForTerminal(x),c=coverById[cid];
   if(typeof warn==='function')warn('Remove the '+(c?partName(c.title):cid)+' cover first.');
   return true;
  }
 }
 return false;
}
// Plug wire t into target slot u in the same bank (requires covers removed).
// If slot u is open/empty, t seats cleanly into u while u's original wire stays open.
// If slot u is occupied by another closed wire w, w is popped open so t takes slot u cleanly.
function replug(t,u,swap=false){
 if(!mateable(t,u)||!fitsLead(t,u)||(typeof sameBlockAndSide==='function'&&!sameBlockAndSide(t,u)))return false;
 if(_blockCover(t,u))return false;
 const occ=holderOf(u);
 // A loose wire that is in the way keeps hanging where it is.
 if(occ!==t&&!occ.blank&&isOpen(occ)&&!parked.has(occ))parked.set(occ,looseOffset(occ));
 if(occ===t){
  if(!connectSafely(t,u,()=>wiring.open.delete(t.id)))return false;
  changed();
  if(typeof warn==='function')warn('The '+termName(t)+' wire is connected.');
  return true;
 }
 const occWasClosed=!occ.blank&&!isOpen(occ);
 const both=swap&&occWasClosed&&mateable(occ,target(t))&&fitsLead(occ,target(t))&&(typeof sameBlockAndSide!=='function'||sameBlockAndSide(occ,target(t)));
 if(!connectSafely(t,u,()=>{
  if(occWasClosed&&!both)parked.set(occ,seatDelta(occ,u).add(unseatOffset(occ,occ.refs[0].p,occ.refs[0].q)));
  _swapDest(t,occ);
  wiring.open.delete(t.id);
  if(occWasClosed&&!both)wiring.open.add(occ.id)
 }))return false;
 changed();
 if(typeof warn==='function')warn('The '+termName(t)+' wire is now on '+slotName(u,t)+(both?', and the two wires are swapped.':occWasClosed?', and the '+termName(occ)+' wire is disconnected.':'.'));
 return true;
}
// What each switch and lamp is really wired to inside its box. Null while everything sits where it was built.
const BOX_IN={'START':0,'D':1,'N':2,'R':3,'HEAD/REAR':6,'HAZARD':9},BOX_FEED={start:0,D:1,N:2,R:3,light:6,leftSel:7,rightSel:8,hazard:9};
const LAMP_FEED={powerLamp:'power',startLamp:'start',dLamp:'d',nLamp:'n',gearR:'r',brakeLamp:'brake',lightLamp:'lamp',reverseLamp:'revLight',left:'left',right:'right'};
const LAMP_OF={'PL1':'power','PL2':'start','PL3':'d','PL4':'n','PL5':'r','PL6':'brake','PL7':'lamp','PL8':'revLight','PL9':'left','PL10':'right'};
function patchBoxes(c){
 c.lampFrom=null;
 const inner=terminals.filter(t=>t.inner);
 if(!inner.some(t=>isOpen(t)||target(t)!==t))return;
 const up={},find=k=>{while((up[k]??=k)!==k)k=up[k];return k},join=(a,b)=>{up[find(a)]=find(b)},spots={},byTag={};
 for(const t of inner)(byTag[t.refs[0].tag]??=[]).push(t);
 for(const l of Object.values(byTag)){
  const on=l.map(t=>isOpen(t)?null:target(t).box+'|'+target(t).node);
  if(l.length>1){if(on[0]&&on[1])join(on[0],on[1])}
  else if(on[0])join('net:'+l[0].feed,on[0])
 }
 for(const t of inner){const s=spots[t.box+'|'+t.node]={box:t.box,node:t.node};s.dev=t.node.split('|')[0];s.pin=t.node.split('|')[1]}
 const map=Array.from({length:10},(_,i)=>i===4||i===5?i:-1),from={},fed=new Set();
 const devs={};for(const [k,s] of Object.entries(spots))(devs[s.box+'|'+s.dev]??=[]).push([s.pin,find(k)]);
 const live=['supply0','supply1','supply2'].map(n=>find('net:'+n)),ret=['return0','return1','return2','return3'].map(n=>find('net:'+n));
 for(const [k,pins] of Object.entries(devs)){
  const dev=k.split('|')[1],tag=dev.split(' ')[0],lamp=LAMP_OF[tag],pin=Object.fromEntries(pins);
  if(lamp){
   const [a,b]=[pin.X1,pin.X2],feed=ret.includes(b)?a:ret.includes(a)?b:null;
   from[lamp]=null;
   if(feed)for(const [n,src] of Object.entries(LAMP_FEED))if(find('net:'+n)===feed){from[lamp]=src;fed.add(src)}
   continue
  }
  for(const [p,q,idx] of dev.endsWith('TURN')?[['13','14',7],['23','24',8]]:[['13','14',BOX_IN[dev.slice(tag.length+1)]]]){
   const out=live.includes(pin[p])?pin[q]:live.includes(pin[q])?pin[p]:null;
   if(out)for(const [n,i] of Object.entries(BOX_FEED))if(find('net:'+n)===out)map[i]=idx
  }
 }
 const base=c.plcInRemap||Array.from({length:10},(_,i)=>i),ok=c.inSrcOk||c.inMask;
 c.plcInRemap=base.map(s=>s>=0&&ok[s]?map[s]:-1);c.inSrcOk=Array(10).fill(true);
 for(const k of Object.values(LAMP_FEED))if(!fed.has(k))c.lamps[k]=false;
 c.lampFrom=from;
 const loose=inner.find(isOpen);
 if(!c.diag&&loose){c.diag='Open wire: '+termName(loose);c.diagAt=loose}
}
// Lamp lit by whatever conductor now ends on it.
function shownLamps(){const l=ev.derived.lamps,f=ev.circuit?.lampFrom;return f?Object.fromEntries(Object.keys(l).map(k=>[k,k in f?!!f[k]&&!!l[f[k]]:l[k]])):l}
// What the two leads of the limit switch now end on: the make contact 3-4, the break contact 1-2, one screw, or one of each.
const brakeLeads=terminals.filter(t=>t.section==='Limit switch');
function brakeContact(){
 if(ev.specs?.brakeType==='analog')return 'no';
 if(brakeLeads.length<2||brakeLeads.some(isOpen))return 'no';
 const [a,b]=brakeLeads.map(t=>target(t).at),nc=p=>p[1]>985;
 return nc(a)!==nc(b)?'off':Math.abs(a[0]-b[0])<3?'on':nc(a)?'nc':'no'
}
function patchState(c){
 const h=pathMap(halls),a=pathMap(pedals),p=pathMap(phases),d3=pathMap(ctrl3),d2=pathMap(dirPins);
 const bat1Rev=pathMap(bat1Pol)[0]===1,bat2Rev=pathMap(bat2Pol)[0]===1;
 const dcRev=pathMap([dcPol[0]])[0]===1||pathMap([dcPol[1]])[0]===1,busRev=pathMap(busPol)[0]===1,ssrRev=pathMap(ssrPol)[0]===1;
 const dead=new Set([...(c.bat=batteryScan()).short,...c.bat.reversed]);if(bat1Rev)dead.add(0);if(bat2Rev)dead.add(1);
 if(dead.has(0))c.one=false;
 if(dead.has(1))c.two=false;
 if(c.bat.series){dead.add(0);dead.add(1);c.one=c.two=false}
 if(dead.size){
  const q=ev.hw.breakerA2;
  c.source=c.one||c.two;
  c.post=q&&c.source;
  c.ctrl=c.ctrl&&c.post&&(c.two||c.joined);
  c.feed=c.feed&&c.post&&(c.one||c.joined);
  c.bus=c.bus&&c.feed;
 }
 if(dcRev)c.ctrl=false;
 if(busRev)c.bus=false;
 if(ssrRev)c.ssr=false;
 const polarity=bat1Rev&&bat2Rev?'Battery 1 and 2 + and − reversed':bat1Rev?'Battery 1 + and − reversed':bat2Rev?'Battery 2 + and − reversed':dcRev?'DC/DC + and − reversed':busRev?'48 V bus + and − reversed':'';
 faultScan(c,polarity);
 const brkCross=d3[2]!==2;
 if(brkCross){c.fwd=false;c.rev=false;c.brk=false}
 const same=arr=>arr.every((v,i)=>v===i);
 const missing=(...ks)=>terminals.find(t=>!hiddenDiode(t)&&!hiddenBrake(t)&&wiring.open.has(t.id)&&ks.includes(t.net));
 const hOK=c.hall&&h[0]===0&&h[4]===4,code=h.slice(1,4).map(i=>i<0?'–':['+','A','B','C','−'][i]).join('');
 const hallRevPol=!!(c.hall&&h[0]===4&&h[4]===0);
 const hallPwrCross=!!(c.hall&&!hOK&&!hallRevPol);
 const openDrive=wiring.open.size&&(
  (!c.ssr&&missing('ssr','startBus','ret','com1'))||
  (!c.pwr&&missing('pwr','plug1','startBus','com1'))||
  (!c.mc&&missing('mc','ret','com2'))||
  (!c.b1&&missing('fwd','relayReturn','ret','com1'))||
  (!c.b2&&missing('rev','b8coil','relayReturn','ret','com2'))||
  (!c.b3&&missing('brk','b8coil','relayReturn','ret','com2'))||
  (!c.fwd&&missing('fwdSw','rtn','b8out','plug1'))||
  (!c.rev&&missing('revSw','rtn','b8out','plug1'))||
  (!c.brk&&missing('brkSw','plug2'))||
  (ev.specs?.brakeType==='analog'&&!c.brkAn&&missing('brkAn','plug2'))||
  (ev.specs?.brakeType==='analog'&&!c.inMask[4]&&missing('brake','inCom'))||
  (!c.fl&&missing('flL','flE','flB'))||
  (!c.bar&&missing('bar'))
 );
 const order=h.slice(1,4),hallPerm=c.hall&&hOK&&[1,2,3].every(i=>order.includes(i));
 const hallIdx=hallPerm?order.map(v=>v-1):null,hallSwapped=hallPerm&&!same(h);
 const hallOdd=hallPerm&&Boolean((hallIdx[0]>hallIdx[1])^(hallIdx[0]>hallIdx[2])^(hallIdx[1]>hallIdx[2]));
 const gasHigh=c.gas&&a[0]===1&&a[1]===0&&a[2]===2;
 // Motor leads & Hall sensors: 3-phase 120° commutation matches when phase and Hall share the same permutation
 // (3 even -> forward, 3 odd -> reverse). Any odd-relative mismatch averages zero torque and vibrates in place;
 // even-relative 120° shift stutters/judders with wrong commutation.
 const m=c.phaseMap,lost=m.filter(j=>j<0).length,whole=!lost&&new Set(m).size===3;
 const rotated=whole&&m.some((j,i)=>j!==i),odd=whole&&Boolean((m[0]>m[1])^(m[0]>m[2])^(m[1]>m[2]));
 const phaseHallMatched=whole&&hallPerm&&m[0]===hallIdx[0]&&m[1]===hallIdx[1]&&m[2]===hallIdx[2];
 const phaseHallMismatch=whole&&hallPerm&&!phaseHallMatched&&(odd||(rotated&&hallSwapped));
 const hallPower=terminals.find(t=>wiring.open.has(t.id)&&t.net==='hall'&&/5 ?V|RTN/.test(t.title));
 const hallMoved=halls.flat().find(t=>!isOpen(t)&&!sameScrew(t,target(t))&&[t,target(t)].some(x=>/5V|RTN/.test(nameParts(x).mark)));
 const more=wiring.open.size-1,openMsg=t=>'Open wire: '+termName(t)+(more>0?' and '+more+' more':'');
 const openAt=(...ks)=>{const t=missing(...ks);if(t)c.diagAt??=t;return t&&openMsg(t)};
 const other=openDrive?((c.diagAt??=openDrive),openMsg(openDrive)):'';
 if(c.bat.short.length&&!c.bat.test)c.diagAt=terminals.find(t=>/^bat/.test(t.net)&&!t.group&&!isOpen(t)&&!sameScrew(t,target(t)))||c.diagAt;
 c.diag=polarity||(ssrRev?'SSR input + and − reversed':brkCross?'Drive relay wires swapped: BRK':!c.hall?(hallPower?((c.diagAt=hallPower),'Hall sensor has no power: '+termName(hallPower)+' is open'):openAt('hall','plug0')||'Hall plug is open'):hallRevPol?((c.diagAt=hallMoved||halls[4][0]),'Hall sensor +5V and RTN reversed'):hallPwrCross?(hallMoved?((c.diagAt=hallMoved),'Hall power and signal miswired: '+landed(hallMoved)):'Hall sensor 5V and RTN miswired'):(!same(h)&&!phaseHallMatched&&!phaseHallMismatch)?'Hall wires out of order: '+code+', should be ABC':!c.gas?openAt('gas','plug2')||'Pedal plug is open':gasHigh?'Throttle signal stuck high, motor locked':!same(a)?'Pedal wires swapped':c.phaseShort?'Short between motor phases':lost?openAt('phaseU','phaseV','phaseW')||'Motor phase is open':phaseHallMismatch?'Phase and Hall mismatch':(rotated&&!phaseHallMatched)?'Motor phases out of order':other);
 if((phaseHallMismatch||(!phaseHallMatched&&(rotated||hallSwapped)))&&!c.diagAt){
  c.diagAt=phases.flat().find(t=>!isOpen(t)&&!sameScrew(t,target(t)))||halls.flat().find(t=>!isOpen(t)&&!sameScrew(t,target(t)))||null;
 }
 c.hallOrder=code;c.hallSupply=hOK;c.hallRevPol=hallRevPol;c.hallPwrCross=hallPwrCross;
 c.hallFault=hallRevPol?'revPol':hallPwrCross?'pwrCross':!c.hall?(hallPower?'pwrOpen':'sigOpen'):'';
 c.hall&&=same(h)||hallSwapped;c.gas&&=same(a)||gasHigh;
 // A missing leg trips phase-loss inhibit. A short is resolved by protection.
 c.phases=(!lost&&c.phases)||!!c.phaseShort;
 c.gasFault=gasHigh?'high':'';
 c.phaseReverse=!!(phaseHallMatched&&odd);
 c.motorFault=c.phaseShort?'stall':phaseHallMatched?'':(whole&&hallPerm&&(odd!==hallOdd))?'hold':phaseHallMismatch?'hold':rotated&&!odd?'stutter':hallSwapped?'judder':odd?'hold':'';
 c.gearMap=pathMap([gears]);c.reverseCmd=!brkCross&&((d3[0]===1)!==(d2[0]===1));
 c.flipTurn=pathMap([turns[0]])[0]===1;c.flipLamps=pathMap([turns[1]])[0]===1;
 const plcInWires=terminals.filter(w=>w.section==='PLC IN'&&plcInIdx(w)>=0);
 if(plcInWires.some(w=>target(w)!==w)){
  const remap=Array(10).fill(-1);
  for(const w of plcInWires){
   if(isOpen(w))continue;
   const dst=plcInIdx(target(w));
   if(dst>=0)remap[dst]=plcInIdx(w);
  }
  c.plcInRemap=remap;
 }else c.plcInRemap=null;
 const cross=terminals.find(w=>!isOpen(w)&&crossed(w));
 if(cross&&!c.faultA&&!c.faultB){c.diag='Miswired: '+landed(cross);c.diagAt=cross}
 patchBoxes(c);
 c.brakeContact=brakeContact();
 if(!c.diag&&c.brakeContact!=='no')c.diag={nc:'Brake switch on N.C',on:'Brake switch bridged',off:'Brake switch split'}[c.brakeContact];
 if(wiring.fuseOut)c.diag='Fuse is out';
 // A power fault outranks every other message.
 c.diag=c.bat.short.length?batteryText(c.bat):c.bat.series?'Batteries in series':c.faultA||!wiring.fuseOut&&c.faultB||c.diag;
 return c
}
function sensorRead(){
 const c=ev.circuit,power=c.bus&&ev.derived.kellyPwr;
 if(!power||!c.hallSupply)return '— — —';
 const code=[ev.motor.hallA,ev.motor.hallB,ev.motor.hallC].map(Number).join('');
 return [...c.hallOrder].map(x=>code['ABC'.indexOf(x)]).join(' ')
}
