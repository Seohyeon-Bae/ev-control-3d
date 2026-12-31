// Lower operator panel: the same devices as the 3D control boxes, plus key assignment.
const KEYS0={breaker:'KeyB',start:'KeyF',D:'KeyD',N:'KeyN',R:'KeyR',brake:'Space',accelerator:'KeyW',pedalUp:'ArrowUp',pedalDown:'ArrowDown',zero:'KeyX',light:'KeyL',left:'KeyQ',center:'KeyC',right:'KeyE',hazard:'KeyH'};
const KEYNAME={breaker:'Breaker',start:'START',D:'D Drive',N:'N Neutral',R:'R Reverse',brake:'Brake',accelerator:'Hold throttle',pedalUp:'Throttle up',pedalDown:'Throttle down',zero:'Zero throttle',light:'Headlights',left:'Turn left',center:'Turn off',right:'Turn right',hazard:'Hazard'};
let keys={...KEYS0},keySet=null,brakeHold=true,pedalStep=5;
try{const t=JSON.parse(localStorage.getItem('ev-keys')||'{}');for(const k in KEYS0)if(typeof t.keys?.[k]==='string')keys[k]=t.keys[k];if(!Object.hasOwn(t.keys||{},'accelerator')){
 for(const [k,prior] of [['left','ArrowLeft'],['right','ArrowRight']])
  if(keys[k]===prior&&!Object.values(keys).includes(KEYS0[k])) keys[k]=KEYS0[k];
 if(Object.keys(keys).some(k=>k!=='accelerator'&&keys[k]===keys.accelerator))keys.accelerator='';
}if(keys.start==='KeyS'&&!Object.values(keys).includes('KeyF'))keys.start='KeyF';if(typeof t.hold==='boolean')brakeHold=t.hold}catch{}
function saveKeys(){try{localStorage.setItem('ev-keys',JSON.stringify({keys,hold:brakeHold}))}catch{}}
const keyText=c=>!c?'None':({Space:'Space',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Enter:'Enter',Backspace:'Back',ShiftLeft:'L Shift',ShiftRight:'R Shift',ControlLeft:'L Ctrl',ControlRight:'R Ctrl',Minus:'-',Equal:'=',Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Backslash:'\\',Backquote:'`'})[c]||c.replace(/^Key|^Digit/,'').replace('Numpad','Num ');
const cap=k=>'<kbd data-key="'+k+'"></kbd>';
const btn=(k,cls,name)=>'<div class="dev"><button id="'+k+'" class="push '+cls+'" aria-label="'+name+'"></button><span>'+(['D','N','R'].includes(k)?k:name)+'</span>'+cap(k)+'</div>';
const lampOf=(k,cls,name)=>'<div class="dev"><i class="lens '+cls+'" data-lamp="'+k+'"></i><span>'+name+'</span></div>';
const sigOf=(k,name)=>'<div class="dev sig" data-sig="'+k+'" data-state="off" role="status" aria-label="'+name+' OFF"><i class="sigDot" aria-hidden="true"></i><span class="sigName">'+name+'</span><b class="sigState">OFF</b></div>';
const boxOf=(title,body,w='')=>'<div class="cbox '+w+'"><h3>'+title+'</h3><div class="devs">'+body+'</div></div>';
const mcbBtn='<div class="dev"><button id="breaker" class="mcb" aria-label="Breaker" aria-pressed="false">'
 +'<svg class="mcb-svg" viewBox="0 0 60 56" aria-hidden="true">'
 +'<rect x="1.5" y="1.5" width="57" height="53" rx="4.5" fill="#dfe2e6" stroke="#8a9099" stroke-width="1.2"/>'
 +'<rect x="3" y="3" width="54" height="10" rx="2.5" fill="#cfd4da"/>'
 +'<rect x="3" y="43" width="54" height="10" rx="2.5" fill="#cfd4da"/>'
 +'<line x1="30" y1="2" x2="30" y2="54" stroke="#9ea4ae" stroke-width="1"/>'
 +'<circle cx="15.5" cy="8" r="3.4" fill="#636872" stroke="#474c54" stroke-width=".9"/><path d="M13.5 8h4M15.5 6v4" stroke="#cfd4da" stroke-width=".9"/>'
 +'<circle cx="44.5" cy="8" r="3.4" fill="#636872" stroke="#474c54" stroke-width=".9"/><path d="M42.5 8h4M44.5 6v4" stroke="#cfd4da" stroke-width=".9"/>'
 +'<circle cx="15.5" cy="48" r="3.4" fill="#636872" stroke="#474c54" stroke-width=".9"/><path d="M13.5 48h4M15.5 46v4" stroke="#cfd4da" stroke-width=".9"/>'
 +'<circle cx="44.5" cy="48" r="3.4" fill="#636872" stroke="#474c54" stroke-width=".9"/><path d="M42.5 48h4M44.5 46v4" stroke="#cfd4da" stroke-width=".9"/>'
 +'<rect x="7" y="20.5" width="21" height="20.5" rx="2" fill="#22252b" stroke="#9298a2" stroke-width=".9"/>'
 +'<rect x="32" y="20.5" width="21" height="20.5" rx="2" fill="#22252b" stroke="#9298a2" stroke-width=".9"/>'
 +'<rect x="8" y="29.3" width="19" height="3" rx="1" fill="#15171b"/>'
 +'<rect x="33" y="29.3" width="19" height="3" rx="1" fill="#15171b"/>'
 +'<text class="mcb-amp-txt" x="15.5" y="18.2" font-size="5" font-weight="700" font-family="Arial,sans-serif" text-anchor="middle" fill="#232830">63A</text>'
 +'<text x="44.5" y="18.2" font-size="4.4" font-weight="700" font-family="Arial,sans-serif" text-anchor="middle" fill="#525864">2P</text>'
 +'</svg>'
 +'<svg class="mcb-svg mcb-tall" viewBox="0 0 50 92" aria-hidden="true"><rect x="1" y="1" width="48" height="90" rx="3" fill="#d3d7dc" stroke="#8a9099"/><rect x="1.5" y="22" width="47" height="48" fill="#eceef0"/><path d="M1.5 22h47M1.5 70h47" stroke="#a9afb7" stroke-width=".9"/><path d="M25 1.5v89" stroke="#9ea4ae"/><text class="mcb-amp-txt" x="13" y="67" font-size="6.5" font-weight="700" font-family="Arial,sans-serif" text-anchor="middle" fill="#232830">63A</text><text x="37" y="67" font-size="6" font-weight="700" font-family="Arial,sans-serif" text-anchor="middle" fill="#525864">2P</text><rect x="5" y="4.0" width="16" height="15" rx="2" fill="#aeb4bc"/><circle cx="13" cy="11.5" r="5" fill="#737983" stroke="#4b5059" stroke-width=".9"/><path d="M10 11.5h6M13 8.5v6" stroke="#dfe3e8" stroke-width="1.1"/><rect x="29" y="4.0" width="16" height="15" rx="2" fill="#aeb4bc"/><circle cx="37" cy="11.5" r="5" fill="#737983" stroke="#4b5059" stroke-width=".9"/><path d="M34 11.5h6M37 8.5v6" stroke="#dfe3e8" stroke-width="1.1"/><rect x="5" y="73.0" width="16" height="15" rx="2" fill="#aeb4bc"/><circle cx="13" cy="80.5" r="5" fill="#737983" stroke="#4b5059" stroke-width=".9"/><path d="M10 80.5h6M13 77.5v6" stroke="#dfe3e8" stroke-width="1.1"/><rect x="29" y="73.0" width="16" height="15" rx="2" fill="#aeb4bc"/><circle cx="37" cy="80.5" r="5" fill="#737983" stroke="#4b5059" stroke-width=".9"/><path d="M34 80.5h6M37 77.5v6" stroke="#dfe3e8" stroke-width="1.1"/><rect x="5" y="37" width="17" height="21" rx="1.6" fill="#22252b" stroke="#9298a2" stroke-width=".8"/><rect x="28" y="37" width="17" height="21" rx="1.6" fill="#22252b" stroke="#9298a2" stroke-width=".8"/></svg>'
 +'<span class="mcb-flag off" aria-hidden="true">OFF</span>'
 +'<span class="mcb-flag on" aria-hidden="true">ON</span>'
 +'<span class="mcb-pivot" aria-hidden="true"><span class="mcb-lever"><i class="mcb-arm l"></i><i class="mcb-arm r"></i><b class="mcb-tie"></b></span></span>'
 +'</button><span class="mcb-cap">Breaker <em class="mcb-tag">OFF</em></span>'+cap('breaker')+'</div>';
$('panel').innerHTML='<div class="driveStrip"><strong id="quickGear">–</strong><span id="quickRpm"></span><span id="quickState"></span></div><div class="phead" aria-label="Indicators"><div class="outs">'
 +[['Power',lampOf('power','green','POWER')+lampOf('start','green','START')],['Gear',lampOf('d','red','D')+lampOf('n','green','N')+lampOf('r','red','R')],['Lamps',lampOf('brake','red','Brake')+lampOf('lamp','green','Headlights')+lampOf('revLight','red','Rev')+lampOf('left','amber','←')+lampOf('right','amber','→')],['Drive',[['bus48PostA2','48 V'],['bus24','24 V'],['plcRun','PLC'],['ssrOn','SSR'],['mcMainClosed','Contactor'],['controllerOn','Motor ctrl']].map(([k,n])=>sigOf(k,n)).join('')]].map(([t,b])=>'<div class="obox'+(t==='Drive'?' obox-sig':'')+'"><h3>'+t+'</h3>'+b+'</div>').join('')
 +'</div><div class="pbtn"><button id="keysBtn" title="Keys" aria-label="Keys">Keys</button><button id="fold" title="Toggle Controls panel" aria-expanded="true">Hide Controls</button></div></div><div class="group" id="gIn" aria-label="Controls">'
 +boxOf('Power',mcbBtn+btn('start','red','START'))
 +boxOf('Gear <small id="shiftHint"></small>',btn('D','red','D Drive')+btn('N','green','N Neutral')+btn('R','red','R Reverse'))
 +boxOf('Lamps','<div class="dev"><button id="light" class="knob" aria-label="Headlights"><i></i></button><span>Headlights</span><em class="pos"><b data-pos="0">OFF</b>'+cap('light')+'<b data-pos="1">ON</b></em></div><div class="dev turnsel"><button id="turnKnob" class="knob" aria-label="Turn"><i></i></button><span>Turn</span><div class="seg"><button id="left">L'+cap('left')+'</button><button id="center">Off'+cap('center')+'</button><button id="right">R'+cap('right')+'</button></div></div>'+btn('hazard','red','Hazard'))
 +boxOf('Pedals','<div class="dev"><button id="brake" class="foot2" aria-label="Brake"><i></i></button><span>Brake<small class="pval bval" id="brkVal" hidden><i><b id="brkPct">0%</b></i><span class="sep"> · </span><i id="brkV">0.00 V</i></small></span>'+cap('brake')+'</div><div class="dev"><button id="pedalBtn" class="foot2 gas" aria-label="Throttle · drag down, release to return" title="Drag down · release to return"><i></i></button><span>Throttle<small class="pval"><i><b id="pct">0%</b></i><span class="sep"> · </span><i id="pctV">0.00 V</i></small></span><em class="gasKeys"><button id="trimBtn" aria-expanded="false" aria-controls="fine">Fine</button>'+cap('accelerator')+cap('pedalUp')+cap('pedalDown')+'</em></div>')
 +'</div>'
 +'<div id="fine" hidden role="dialog" aria-label="Throttle Fine Control"><div class="spread"><b>Fine Throttle · Resets on close</b><button id="fineClose" aria-label="Close">Close</button></div><input aria-label="Throttle" type="range" id="pedal" min="0" max="100" step="0.5" value="0"><div class="fineRow"><button data-step="-5">−5</button><button data-step="-1">−1</button><label><input id="pedalNum" type="number" min="0" max="100" step="0.5" value="0" aria-label="Throttle percent"> %</label><button data-step="1">+1</button><button data-step="5">+5</button><button id="zero">Release</button></div><div class="fineRow pre"><button data-set="0">0</button><button data-set="25">25</button><button data-set="50">50</button><button data-set="75">75</button><button data-set="100">100</button></div><p>Throttle <b id="fThr"></b> · Target <b id="fRpm"></b></p></div>';
const breakerTag=document.querySelector('#panel .mcb-tag');
// Tachometer, 0 to 5000 or 6000 rpm over 240 degrees (tracks Max Speed spec), with live arc progress, redline ticks and center hub.
const DIAL_ARC_LEN=2*Math.PI*91*(240/360);
let dialMaxRpm=0;
function renderDialFace(maxK){
 if(dialMaxRpm===maxK)return;dialMaxRpm=maxK;
 const nTicks=maxK*5;
 $('dial').innerHTML='<path class="dialTrack" d="M 45.2 161.5 A 91 91 0 1 1 202.8 161.5"/>'
  // Redline: top 20% of dial scale
  +'<path class="redline" d="M220.5 84.6A101.5 101.5 0 0 1 211.4 167.7L205.1 164.0A94.2 94.2 0 0 0 213.6 86.9Z"/>'
  +'<path id="dialArc" class="dialArc" d="M 45.2 161.5 A 91 91 0 1 1 202.8 161.5" stroke-dasharray="'+DIAL_ARC_LEN.toFixed(1)+'" stroke-dashoffset="'+DIAL_ARC_LEN.toFixed(1)+'"/>'
  +Array.from({length:nTicks+1},(_,i)=>{const a=(-120+i*(240/nTicks))*Math.PI/180,q=i%5===0,r=q?86:91,s=Math.sin(a),c=-Math.cos(a),red=(i/nTicks)>=0.8?' red':'';return '<line class="'+(q?'big':'tick')+red+'" x1="'+(124+r*s).toFixed(1)+'" y1="'+(116+r*c).toFixed(1)+'" x2="'+(124+100*s).toFixed(1)+'" y2="'+(116+100*c).toFixed(1)+'"/>'+(q?'<text class="'+red+'" x="'+(124+71*s).toFixed(1)+'" y="'+(120+71*c).toFixed(1)+'">'+i/5+'</text>':'')}).join('')
  +'<text class="unit" x="124" y="84">×1000 rpm</text><line id="needle" x1="124" y1="34" x2="124" y2="13"/>';
}
renderDialFace(5);
function drawKeys(){$('shiftHint').textContent=keyText(keys.brake)+' + '+keyText(keys.pedalUp)+' / '+keyText(keys.pedalDown);for(const el of document.querySelectorAll('kbd[data-key]'))el.textContent=keyText(keys[el.dataset.key])+(el.dataset.key==='start'&&!isEnter(keys.start)&&!enterTaken()?' / Enter':'')}
const isEnter=c=>c==='Enter'||c==='NumpadEnter',enterTaken=()=>Object.values(keys).some(isEnter);
const keyOf=c=>Object.keys(keys).find(k=>keys[k]===c)||(isEnter(c)&&!enterTaken()?'start':undefined);
function setGas(v){returnAt=null;ev.setPedal(clamp(Math.round(v*2)/2,0,100));until=0;footDirty=true;update()}
function showFine(on){
 const f=$('fine');$('trimBtn').setAttribute('aria-expanded',on);
 if(on){
  if(typeof smoothShow==='function')smoothShow(f);else f.hidden=false;
  const r=$('pedalBtn').getBoundingClientRect(),q=$('panel').getBoundingClientRect(),fw=f.offsetWidth||344;
  f.style.left=clamp(r.left+r.width/2-q.left-fw/2,8,Math.max(8,q.width-fw-8))+'px';
  f.style.bottom=(q.bottom-r.top+10)+'px';
 }else{
  if(typeof smoothHide==='function')smoothHide(f,180);else f.hidden=true;
 }
}

$('pedalNum').onchange=e=>{setGas(+e.target.value||0);e.target.value=ev.hw.pedalPct};
for(const b of document.querySelectorAll('#fine [data-step]'))b.onclick=()=>setGas(ev.hw.pedalPct+ +b.dataset.step);
for(const b of document.querySelectorAll('#fine [data-set]'))b.onclick=()=>setGas(+b.dataset.set);
// Full-height 3D stage with pure-GPU desktop control drawer synchronization (zero layout reflow / zero WebGL resize).
const desktopDeckMQ=matchMedia('(min-width:961px) and (min-height:421px)');
let deckOpenH=0;
const BASE_ALL_Y=views.all[1],BASE_ALL_H=views.all[3];
const trP=s=>typeof EV_I18N==='object'&&EV_I18N?EV_I18N.t(s):s;
function syncDeckButtons(hidden){
 const f=$('fold');
 if(f){
  f.textContent=trP(hidden?'Show Controls':'Hide Controls');
  f.setAttribute('aria-expanded',String(!hidden));
 }
 const db=$('deckBtn');
 if(db){
  db.setAttribute('aria-expanded',String(!hidden));
  db.title=trP(hidden?'Show Controls':'Hide Controls');
  db.classList.toggle('is-hidden',!!hidden);
 }
}
function syncDeckMetrics(immediate=false){
 const de=document.documentElement;
 if(de.classList.contains('mPort')||de.classList.contains('mLand'))return;
 const m=document.querySelector('main'),p=$('panel');
 if(!m||!p)return;
 if(!desktopDeckMQ.matches){
  const wasHidden=m.classList.contains('deck-off');
  m.classList.remove('deck-off');
  if(wasHidden)p.classList.add('folded');
  m.style.removeProperty('--deck-h');
  views.all[1]=BASE_ALL_Y;views.all[3]=BASE_ALL_H;
  syncDeckButtons(p.classList.contains('folded'));
  return;
 }
 if(immediate)m.classList.add('deck-init');
 if(p.classList.contains('folded')){
  p.classList.remove('folded');
  m.classList.add('deck-off');
 }
 const h=p.offsetHeight||0;
 if(h>60)deckOpenH=h;
 m.style.setProperty('--deck-h',deckOpenH+'px');
 const hidden=m.classList.contains('deck-off'),bottom=hidden?0:deckOpenH;
 syncDeckButtons(hidden);
 const stageH=stage.clientHeight||m.clientHeight;
 if(stageH>260&&deckOpenH>60){
  const visH=Math.max(240,stageH-bottom);
  const ratio=stageH/visH;
  const pxRef=visH/(BASE_ALL_H+140);
  views.all[3]=Math.round((BASE_ALL_H+140)*ratio-140);
  views.all[1]=Math.round((BASE_ALL_Y-(bottom*0.5)/pxRef)*10)/10;
  if(view==='all'&&zoom===1&&!flight&&typeof updateCam==='function'){
   focus.y=views.all[1]+overviewOffset();updateCam();
  }
 }
 if(immediate)requestAnimationFrame(()=>m.classList.remove('deck-init'));
}
syncDeckMetrics(true);
addEventListener('resize',()=>syncDeckMetrics(true));
// Re-sync overview center right after async init() finishes first layout.
{
 const ld=$('load');
 if(ld){
  const obs=new MutationObserver(()=>{if(ld.hidden){obs.disconnect();syncDeckMetrics(true)}});
  obs.observe(ld,{attributes:true,attributeFilter:['hidden','style']});
 }
}

$('fold').onclick=()=>{
 if(!pcFineHold())stopGas();showFine(false);
 const m=document.querySelector('main'),p=$('panel');
 if(!desktopDeckMQ.matches){
  const willFold=!p.classList.contains('folded');
  p.classList.toggle('folded',willFold);
  syncDeckButtons(willFold);
  return;
 }
 const h=p.offsetHeight||0;
 if(h>60&&h!==deckOpenH){deckOpenH=h;m.style.setProperty('--deck-h',deckOpenH+'px')}
 const willHide=!m.classList.contains('deck-off');
 m.classList.toggle('deck-off',willHide);
 if(typeof EV_PREFS==='object'&&EV_PREFS){EV_PREFS.deckPref=willHide?'collapsed':'open';try{localStorage.setItem('evDeckPref',EV_PREFS.deckPref)}catch{}}
 syncDeckMetrics();refitShot();
};
const LAMP_ARIA={power:'Power',start:'Start',d:'Drive D',n:'Neutral N',r:'Reverse R',brake:'Brake',lamp:'Headlights',revLight:'Reverse lamp',left:'Turn left',right:'Turn right'};
function updatePanel(){
 const h=ev.hw,d=ev.derived,l=shownLamps(),m=ev.motor;
 for(const el of document.querySelectorAll('[data-lamp]')){
  const lit=!!l[el.dataset.lamp];el.classList.toggle('lit',lit);
  if(el.dataset.lit!==String(lit)){
   el.setAttribute('role','img');el.setAttribute('aria-label',(LAMP_ARIA[el.dataset.lamp]||el.dataset.lamp)+(lit?' ON':' OFF'));el.dataset.lit=String(lit);
  }
 }
 for(const el of document.querySelectorAll('[data-sig]')){
  const on=!!(el.dataset.sig==='plcRun'?ev.plc.run:d[el.dataset.sig]),st=on?'on':'off';
  if(el.dataset.state!==st||el.classList.contains('lit')!==on){
   el.classList.toggle('lit',on);
   el.dataset.state=st;
   const badge=el.querySelector('.sigState');if(badge)badge.textContent=on?'ON':'OFF';
   const name=el.querySelector('.sigName')?.textContent||'';if(name)el.setAttribute('aria-label',name+(on?' ON':' OFF'));
  }
 }
 const brkOn=!!h.breakerA2;
 if($('breaker').getAttribute('aria-pressed')!==String(brkOn))$('breaker').setAttribute('aria-pressed',String(brkOn));
 if(breakerTag){const t=brkOn?'ON':'OFF';if(breakerTag.textContent!==t)breakerTag.textContent=t;breakerTag.classList.toggle('on',brkOn)}
 const ampLbl=(wiring.breakerRating||63)+'A';
 for(const el of document.querySelectorAll('#panel .mcb-amp-txt'))if(el.textContent!==ampLbl)el.textContent=ampLbl;
 const isAnBrk=ev.specs?.brakeType==='analog';
 const brkPctVal=isAnBrk?(h.brakePct??0):(h.brakeSw?100:0);
 $('turnKnob').style.setProperty('--turn',{L:'-42deg',OFF:'0deg',R:'42deg'}[h.turnPos]);$('light').style.setProperty('--turn',h.lampSw?'42deg':'-42deg');
 $('pedalBtn').style.setProperty('--press',h.pedalPct/100);$('brake').style.setProperty('--press',brkPctVal/100);
 const brkBtn=$('brake');
 if(brkBtn){
  const wantTip=trP(isAnBrk?'Brake · drag down, release to return':'Brake');
  if(brkBtn.title!==wantTip)brkBtn.title=wantTip;
 }
 const bvEl=$('brkVal');if(bvEl&&bvEl.hidden===isAnBrk)bvEl.hidden=!isAnBrk;
 if(isAnBrk){setText('brkPct',Math.round(brkPctVal)+'%');setText('brkV',(m.brakeV||0).toFixed(2)+' V')}
 $('pedalBtn').classList.toggle('active',h.pedalPct>0);
 setText('quickGear',l.d?'D':l.r?'R':l.n?'N':'–');
 setText('quickRpm',Math.abs(Math.round(m.rpm)).toLocaleString('en-US')+' rpm');
 $('quickState').classList.toggle('trip',!!(wiring.trip||wiring.blown||ev.circuit?.diag||!d.bus48A||(h.breakerA2&&!d.bus24)||(ev.plc.P00025&&!d.mcMainClosed)));
 const say=until>performance.now()?notice:'';$('quickState').classList.toggle('warn',!!say);
 $('why').classList.toggle('fault',!!(danger||wiring.trip||wiring.blown||ev.circuit?.diag||!d.bus48A||(h.breakerA2&&!d.bus24)));
 setText('quickState',danger?danger.text.split('. ')[0]:say||(ev.circuit?.bat?.short.length?'Battery short':wiring.trip?'Breaker tripped':wiring.blown?'Fuse blown':wiring.fault!=='none'?'Short circuit':ev.circuit?.diag?ev.circuit.diag.split(/: | — /)[0]:(!d.bus48A?'No 48 V':!h.breakerA2?'Turn the breaker on, then press START':!d.bus24?'No 24 V':!ev.plc.M00000?'Power ON · Press START':(isAnBrk&&h.brakePct>10||h.brakeSw)?(l.n?'Brake ON · select D / R':brakeOff()):l.n?brakeHow('D / R'):d.motorCanDrive&&m.pedalLock?'Release throttle to clear lockout':d.mcMainClosed?(Math.abs(m.rpm)>15?(h.pedalPct>0?'Driving · '+Math.round(h.pedalPct)+'%':'Coasting · '+Math.abs(Math.round(m.rpm))+' rpm'):'Ready · apply throttle'):ev.plc.P00025?'Contactor coil · OPEN':'Contactor · OPEN')));
 if(document.activeElement!==$('pedalNum')&&+$('pedalNum').value!==h.pedalPct)$('pedalNum').value=h.pedalPct;
 for(const b of document.querySelectorAll('[data-pos]'))b.classList.toggle('on',+b.dataset.pos===+!!h.lampSw);
 setText('pctV',m.throttleV.toFixed(2)+' V');
 setText('fThr',m.throttleV.toFixed(2)+' V');setText('fRpm',Math.abs(Math.round(m.targetRpm)).toLocaleString('en-US')+' rpm');
 setText('thr',m.throttleV.toFixed(2)+' V');setText('goal',Math.abs(Math.round(m.targetRpm)).toLocaleString('en-US')+' rpm');
 updateHud(h,d,l,m);
 const scaleK=gaugeK();
 renderDialFace(scaleK);
 const rpmFrac=Math.min(1,Math.abs(m.rpm)/(scaleK*1000));
 $('needle').style.transform='rotate('+(-120+240*rpmFrac)+'deg)';
 const arcEl=$('dialArc');
 if(arcEl){arcEl.style.strokeDashoffset=(DIAL_ARC_LEN*(1-rpmFrac)).toFixed(1);arcEl.classList.toggle('red',rpmFrac>=.8)}
}
// Keyboard. Physical key codes, so the Korean IME state does not matter.
const down=new Set(),pressureKeys=new Set(),heldMods=new Set();
// Shift deepens and Ctrl eases the held throttle only while the modifier is down, in either key order.
// Releasing it returns to the unmodified depth. The arrows still set the remembered depth.
const MOD=/^(Shift|Control)(Left|Right)$/;
function arrowDir(){return Number(down.has('pedalUp'))-Number(down.has('pedalDown'))}
function modDir(){
 let up=false,dn=false;
 for(const code of pressureKeys){if(code.startsWith('Shift'))up=true;else dn=true}
 return Number(up)-Number(dn)
}
function syncMods(now=performance.now()){
 const want=down.has('accelerator')&&!ev.hw.brakeSw?[...heldMods]:[];
 if(want.length===pressureKeys.size&&want.every(c=>pressureKeys.has(c)))return;
 const before=modDir();pressureKeys.clear();want.forEach(c=>pressureKeys.add(c));
 const after=modDir();
 if(!pressureKeys.size){modOffset=0;return}
 if(after!==before){modStart=modTime=now+145;if(after)modOffset=clamp(modOffset+after,-footDepth,100-footDepth)}
}
// The event's own modifier flags correct a keyup that was missed while the page had no focus.
function trackMods(e){
 if(!e.shiftKey)for(const c of heldMods)if(c.startsWith('Shift'))heldMods.delete(c);
 if(!e.ctrlKey)for(const c of heldMods)if(c.startsWith('Control'))heldMods.delete(c);
}
function pressureKey(e){
 if(!MOD.test(e.code))return false;
 if(!heldMods.has(e.code)){holdKeys();heldMods.add(e.code);syncMods()}
 if(!down.has('accelerator')||ev.hw.brakeSw||e.altKey||e.metaKey)return false;
 e.preventDefault();return true
}
let tabFocus=false;
document.addEventListener('pointerdown',()=>tabFocus=false,true);
document.addEventListener('keydown',e=>{if(e.code==='Tab')tabFocus=true},true);
const modalBusy=()=>typeof modalBlocksKeys==='function'?modalBlocksKeys():$('modal').open;
const typing=e=>e.target.matches?.('input[type=number],input[type=range],textarea,select')||modalBusy();
function flash(k){const el=$(k==='pedalUp'||k==='pedalDown'?'pedalBtn':k);if(el){el.classList.add('hit');setTimeout(()=>el.classList.remove('hit'),130)}}
addEventListener('keydown',e=>{
 if(keySet){
  e.preventDefault();e.stopPropagation();
  if(e.code==='Escape'){keySet=null;return keyDialog()}
  if(e.code==='Delete')keys[keySet]='';
  else if(e.code==='Tab'||/^(Meta|Alt|F\d)/.test(e.code)||!e.code)return;
  else{for(const k in keys)if(k!==keySet&&keys[k]===e.code)keys[k]='';keys[keySet]=e.code}
  keySet=null;saveKeys();drawKeys();return keyDialog()
 }
 if(e.code==='Escape'&&!$('fine').hidden&&!modalBusy()){e.preventDefault();e.stopImmediatePropagation();if(!pcFineHold())stopGas();return showFine(false)}
 if((e.code==='Space'||isEnter(e.code))&&tabFocus&&e.target?.matches?.('button,[role=button]'))return;
 if(e.repeat&&e.code===keys.accelerator&&down.has('accelerator')){e.preventDefault();return}
 if(MOD.test(e.code)||!e.repeat)trackMods(e);
 if(!typing(e)&&pressureKey(e))return;
 if(e.metaKey||e.altKey||typing(e))return;
 const k=keyOf(e.code);if(!k)return;
 if(e.ctrlKey&&!e.code.startsWith('Control')&&
   !(k==='brake'||(down.has('accelerator')&&(pressureKeys.size||heldMods.has('ControlLeft')||heldMods.has('ControlRight'))&&['zero','D','N','R'].includes(k))))return;
 e.preventDefault();if(document.activeElement?.matches('button,input'))document.activeElement.blur();
 if(k==='accelerator'){
  if(down.has(k)||e.repeat)return;
  wakeSound();showFine(false);clearTrim();footPress();down.add(k);
  if(e.shiftKey&&![...heldMods].some(c=>c.startsWith('Shift')))heldMods.add('ShiftLeft');
  syncMods();flash('pedalUp');return
 }
 if(k==='pedalUp'||k==='pedalDown'){
  if(e.repeat||down.has(k))return;
  const dir=k==='pedalUp'?1:-1;
  if(ev.hw.brakeSw){
   clearTrim();
   if(!ev.hw.breakerA2)return guide('Turn the breaker on first.');
   if(!ev.plc.M00000)return guide('The system is off. Press START first.');
   const p=ev.plc,idx=p.M00001?2:p.M00003?0:1,gear=['R','N','D'][idx+dir];
   if(gear){flash(gear);act(gear)}
  }else if(down.has('accelerator')){
   holdKeys();down.add(k);trimStart=trimTime=performance.now()+145;
   footDepthStep(dir)
  }
  return
 }
 if(e.repeat)return;down.add(k);flash(k);
 if(k==='zero')return stopGas();
 if(k==='brake'){
  if(ev.specs?.brakeType==='analog'&&typeof brakeKeyStart==='function'){
   if(brakeHold){brakeKeyStart();return}
   if(ev.hw.brakePct>10||ev.hw.brakeSw){stopBrake?.();return}
   window._evSetBrakeLatch?.(true);ev.setBrakePedal(100);footDirty=true;update();return;
  }
  if(brakeHold){if(!ev.hw.brakeSw)act('brake');return}
 }
 if(typeof holdDevice==='function'&&typeof PUSH!=='undefined'&&PUSH.includes(k))holdDevice(k,e.code);
 act(k)
},true);
function clearTrim(){pressureKeys.clear();modOffset=0;down.delete('pedalUp');down.delete('pedalDown')}
function release(k){
 if(k==='accelerator'){holdKeys();down.delete('accelerator');clearTrim();releaseGas();return}
 if(k==='pedalUp'||k==='pedalDown'){holdKeys();down.delete(k);return}
 if(down.delete(k)&&k==='brake'&&brakeHold){
  if(ev.specs?.brakeType==='analog'&&typeof brakeKeyEnd==='function'){brakeKeyEnd(false);return}
  if(ev.hw.brakeSw)act('brake');
 }
}
addEventListener('keyup',e=>{
 if(MOD.test(e.code)){
  const was=pressureKeys.has(e.code);holdKeys();heldMods.delete(e.code);trackMods(e);syncMods();
  if(was){e.preventDefault();return}
 }
 const k=keyOf(e.code);if(k&&down.has(k)){e.preventDefault();release(k)}},true);
addEventListener('blur',()=>{heldMods.clear();[...down].forEach(release)});
/*FOOT*/
function keyDialog(){
 dialog('Keys','<p class="guideNote">'+esc(trP('Click an action, then press a key'))+' · <kbd>Delete</kbd> '+esc(trP('clears'))+' · <kbd>Esc</kbd> '+esc(trP('cancels'))+'</p><div class="keygrid">'+Object.keys(KEYS0).map(k=>'<button data-assign="'+k+'" class="'+(keySet===k?'active':'')+'"><span>'+esc(trP(KEYNAME[k]))+'</span><kbd>'+(keySet===k?esc(trP('Press key…')):esc(trP(keyText(keys[k]))))+'</kbd></button>').join('')+'</div><label class="hold"><input type="checkbox" id="hold" '+(brakeHold?'checked':'')+'> '+esc(trP('Hold Brake key'))+'</label><button id="keysReset">'+esc(trP('Reset defaults'))+'</button>');
 for(const b of document.querySelectorAll('[data-assign]'))b.onclick=()=>{keySet=b.dataset.assign;keyDialog();document.querySelector('[data-assign="'+keySet+'"]').focus()};
 $('hold').onchange=e=>{brakeHold=e.target.checked;saveKeys()};
 $('keysReset').onclick=()=>{keys={...KEYS0};brakeHold=true;keySet=null;saveKeys();drawKeys();keyDialog()}
}
$('keysBtn').onclick=()=>{[...down].forEach(release);keyDialog()};$('modal').addEventListener('close',()=>keySet=null);$('modal').addEventListener('cancel',e=>{if(keySet)e.preventDefault()});
drawKeys();

// Phone HUD: gear, rpm, throttle and power chain at a glance. Replaces the dial on small screens.
const hudEl=$('hud'),hudGears=[...hudEl.querySelectorAll('[data-g]')],hudSigs=[...hudEl.querySelectorAll('[data-hs]')],hudLamps=[...hudEl.querySelectorAll('[data-hl]')],hudMarks=hudEl.querySelector('.hudScale');
// Scale end in thousands of rpm. The target rises with battery voltage, so 5000 rpm at 52 V needs the 6 scale.
function gaugeK(){return (ev.specs?.maxRpm||5000)*(ev.specs?.batteryV||48)/48>5000?6:5}
function updateHud(h,d,l,m){
 if(!hudEl.offsetParent)return;
 for(const b of hudGears)b.classList.toggle('on',!!l[b.dataset.g]);
 setText('hudRpm',Math.abs(Math.round(m.rpm)).toLocaleString('en-US'));
 $('hudThr').style.transform='scaleX('+(h.pedalPct/100).toFixed(3)+')';
 const k=gaugeK(),hudScale=k*1000;
 if(hudEl.dataset.k!==String(k)){hudEl.dataset.k=String(k);hudEl.style.setProperty('--hud-k',String(k))}
 if(hudMarks&&hudMarks.childElementCount!==k+1)hudMarks.innerHTML=Array.from({length:k+1},(_,i)=>'<span>'+i+'</span>').join('');
 $('hudRev').style.transform='scaleX('+Math.min(1,Math.abs(m.rpm)/hudScale).toFixed(3)+')';
 setText('hudPct',Math.round(h.pedalPct)+'%');
 for(const s of hudSigs)s.classList.toggle('on',!!(s.dataset.hs==='start'?ev.plc.M00000:d[s.dataset.hs]));
 for(const s of hudLamps)s.classList.toggle('on',!!(s.dataset.hl==='brakeSw'?h.brakeSw:l[s.dataset.hl]));
 hudEl.classList.toggle('fault',!!(danger||wiring.trip||wiring.blown||ev.circuit?.diag));
}
// Tap the HUD to fold it to gear + rpm, so it does not cover a zoomed view. The choice is remembered.
{
 const fold=mini=>{hudEl.classList.toggle('mini',mini);hudEl.setAttribute('aria-expanded',String(!mini));hudEl.setAttribute('aria-label',trP(mini?'HUD · tap to open':'HUD · tap to fold'));try{localStorage.setItem('ev-hud-mini',mini?'1':'0')}catch{}};
 try{if(localStorage.getItem('ev-hud-mini')==='1')fold(true)}catch{}
 hudEl.onclick=()=>{
  const nextMini=!hudEl.classList.contains('mini');
  fold(nextMini);
  if(typeof EV_PREFS==='object'&&EV_PREFS&&EV_PREFS.hudMode!=='hidden'){
   EV_PREFS.hudMode=nextMini?'compact':'expanded';
   try{localStorage.setItem('evHudMode',EV_PREFS.hudMode)}catch{}
  }
  update();
 };
 hudEl.onkeydown=e=>{if(e.code==='Enter'||e.code==='Space'){e.preventDefault();hudEl.click()}};
 window._evSyncHudMode=mode=>{
  const m=mode||'expanded';
  document.documentElement.classList.toggle('hudOff',m==='hidden');
  if(m==='compact')fold(true);
  else if(m==='expanded')fold(false);
  if(typeof update==='function')update();
 };
 window._evSyncDeckPref=mode=>{
  const m=document.querySelector('main'),p=$('panel');
  if(!m||!p||!desktopDeckMQ.matches)return;
  const wantHide=mode==='collapsed';
  if(m.classList.contains('deck-off')!==wantHide){
   m.classList.toggle('deck-off',wantHide);
   syncDeckMetrics();
   if(typeof refitShot==='function')refitShot();
  }
 };
 window._evSetBrakeHold=v=>{brakeHold=!!v;saveKeys()};
 if(typeof EV_I18N==='object'&&EV_I18N?.onChange)EV_I18N.onChange(()=>{
  const m=document.querySelector('main'),p=$('panel');
  syncDeckButtons(desktopDeckMQ.matches?!!m?.classList.contains('deck-off'):!!p?.classList.contains('folded'));
  hudEl.setAttribute('aria-label',trP(hudEl.classList.contains('mini')?'HUD · tap to open':'HUD · tap to fold'));
  if(typeof window._evSyncPcFine==='function')window._evSyncPcFine();
 });
}
