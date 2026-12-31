const uiKo=()=>typeof EV_I18N==='object'&&!!EV_I18N&&EV_I18N.getLang?.()==='ko';
// Korean for messages and part names that are put together here, on top of the shared table in i18n.js.
const UI_KO={
 'Upper row':'위쪽 줄','Lower row':'아래쪽 줄','Open cover':'커버 열기','Open cover · IN':'커버 열기 · IN','Open cover · OUT':'커버 열기 · OUT','Terminals · IN':'단자대 · IN','Terminals · OUT':'단자대 · OUT',
 'Status':'상태 표시함','Gear lamps':'기어 표시함','Lighting':'등화 표시함','Signals':'방향지시등 표시함','Bullet connectors':'불릿 커넥터','TB8 · DC Bus':'TB8 · 24 V 분배','TB12 · Link':'TB12 · 패널 연결','TB7 · Control':'TB7 · 제어','TB5 · Pedal':'TB5 · 페달',
 'Coasting':'관성 주행',
 'Battery reversed with no blocking diode — the packs short into each other':'다이오드 없이 배터리 역접속 — 두 팩이 서로 단락됨',
 '48 V bus reversed with no blocking diode — controller and DC/DC fed backwards':'다이오드 없이 48 V 역접속 — 컨트롤러·DC/DC에 역전압',
 'Battery polarity reversed without blocking diode (pack-to-pack short)':'다이오드 없이 배터리 역접속',
 'Reversed 48 V bus without blocking diode (controller/DC-DC polarity fault)':'다이오드 없이 48 V 역접속',
 'PLC 24 V and GND reversed':'PLC 전원 역접속','DC/DC + and − reversed':'DC/DC 역접속','Controller + and − reversed':'컨트롤러 역접속','SSR input + and − reversed':'SSR 입력 역접속',
 'Battery 1 + and − reversed':'배터리 1 역접속','Battery 2 + and − reversed':'배터리 2 역접속','Battery 1 and 2 + and − reversed':'배터리 역접속'
};
// Part names inside a longer text, longest first. Printed marks (HEAD/REAR, L1, 5 LEFT) stay as they are on the hardware.
const KO_NOUN=[
 ['the battery is reversed with no blocking diode','다이오드 없이 배터리 역접속'],['the 48 V bus is reversed with no blocking diode','다이오드 없이 48 V 역접속'],
 ['Pedal & brake plug','페달·브레이크 커넥터'],['Drive panel TB12','구동반 TB12'],['Brake / headlights / reverse','브레이크등 · 전조등 · 후진등'],['Headlight switches','전조등 스위치'],['Gear switches','기어 스위치'],['Brake switch','브레이크 스위치'],['Limit switch','리미트 스위치'],
 ['Status lamps','상태 램프'],['Gear lamps','기어 램프'],['Motor controller','모터 컨트롤러'],['Turn lamps','방향지시등'],['Reverse lamp','후진등'],['Gear lamp box','기어 표시함'],['Start box','시동 조작함'],['Gear box','기어 조작함'],['Switch box','스위치 조작함'],['Status box','상태 표시함'],['Lighting box','등화 표시함'],['Signal box','방향지시등 표시함'],
 ['48 V bus','48 V 주전원'],['Hall plug','Hall 커넥터'],['Drive plug','구동 커넥터'],['Turn relay','방향지시등 릴레이'],['Drive relay','주행 릴레이'],['Turn left','좌측 방향지시등'],['Turn right','우측 방향지시등'],
 ['Drive D','D (주행)'],['Neutral N','N (중립)'],['Reverse R','R (후진)'],['Input COM','입력 COM'],['input COM','입력 COM'],['DC input','DC 입력'],['24 V supply','24 V 전원'],
 ['Controller','컨트롤러'],['Contactor','MC 접촉기'],['Flasher','플래셔'],['Headlights','전조등'],['Hazard','비상등'],['Breaker','차단기'],['Battery','배터리'],['Diode','다이오드'],['Motor','모터'],['Pedal','페달'],['Signal','신호'],['Brake','브레이크'],['Fuse','퓨즈'],
 ['anode','애노드'],['cathode','캐소드'],['jumper','점퍼'],['Link','연결선'],['link','연결선'],['supply','전원측'],['load','부하측'],['upper','위쪽 줄'],['lower','아래쪽 줄'],['pedal','페달'],['bar','바']
].map(([en,ko])=>[new RegExp('(?<![A-Za-z])'+en.replace(/ /g,'\\s')+'(?![A-Za-z])','g'),ko]);
const koNouns=s=>KO_NOUN.reduce((t,[re,ko])=>t.replace(re,ko),s).replace(/\bPin\s(\d+)/g,'$1번 핀');
// Terminal and part names: every known word is put into Korean.
const trName=s=>uiKo()?(Object.hasOwn(UI_KO,s)?UI_KO[s]:koNouns(EV_I18N.t(s))):s;
const trUi=(s,ctx)=>{
 if(!uiKo()||s==null)return s;
 const own=String(s).replace(/\u00a0/g,' ');
 if(!ctx&&Object.hasOwn(UI_KO,own))return UI_KO[own];
 const t=EV_I18N.t(s,ctx);
 return t!==s&&/[가-힣]/.test(t)?koNouns(t):t
};
// Shared pass over a freshly built piece of the page. What was English is kept, so the switch back is exact.
const koWas=new Map();
function koDom(root){
 if(!root||!uiKo())return;
 const list=[],w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
 for(let n=root;n;n=w.nextNode())for(const a of n.nodeType===3?['']:['title','aria-label']){
  const en=a?n.getAttribute(a):n.parentNode.childNodes.length===1&&n.parentNode.dataset?.i18nEn||n.nodeValue;
  if(en&&/[A-Za-z]{2}/.test(en)&&!n.parentNode?.closest('[data-i18n-skip]'))list.push([n,a,en])
 }
 EV_I18N.applyDom(root);
 for(const [n,a,en] of list){
  const now=a?n.getAttribute(a):n.nodeValue,s=now.trim(),own=Object.hasOwn(UI_KO,en.trim())?UI_KO[en.trim()]:koNouns(s);
  if(own===s)continue;
  const ko=now.replace(s,()=>own);let m=koWas.get(n);if(!m)koWas.set(n,m={});
  m[a]={en,ko};a?n.setAttribute(a,ko):n.nodeValue=ko
 }
 for(const n of koWas.keys())if(!n.isConnected)koWas.delete(n)
}
function koUndo(){
 for(const [n,m] of koWas)for(const k in m){
  if(!k){if(n.nodeValue===m[k].ko)n.nodeValue=m[k].en}else if(n.getAttribute(k)===m[k].ko)n.setAttribute(k,m[k].en)
 }
 koWas.clear()
}
const IO_EN={P00000:'Start',P00001:'D',P00002:'N',P00003:'R',P00004:'Brake',P00006:'Headlights',P00007:'Turn left',P00008:'Turn right',P00009:'Hazard',P00020:'Power lamp',P00021:'Start lamp · SSR',P00022:'D lamp · Drive relay FWD',P00023:'N lamp',P00024:'R lamp · Reverse relay',P00025:'Contactor coil',P00026:'Brake lamp · Brake relay',P00028:'Headlights',P00029:'Turn left',P0002A:'Turn right'};
const cleanTerm=s=>String(s).replace(/\b(?:Hall [1-5]|Pedal [1-3]) (?=(?:\+5\sV|Hall [ABC]|Signal|RTN)\b)/g,'');
const bindUnits=s=>String(s).replace(/ {2,}· {2,}/g,' · ').replace(/\b(Breaker|Fuse|Cover)\s+(ON|OFF|OK|OPEN|TRIP)\b/g,'$1\u00a0$2').replace(/(\d(?:\.\d+)?)\s+(V\b|A\b|rpm\b|ms\b|Hz\b|%)/g,'$1\u00a0$2').replace(/(\d+)\s+(open|moved)\b/g,'$1\u00a0$2').replace(/(\d+)\s+covers\s+off\b/g,'$1\u00a0covers\u00a0off');
const fmtUi=s=>bindUnits(cleanTerm(s));
// ---- Alerts in plain sentences: what happened and why, then the one thing to do ----
// Part names inside a sentence: Fuse -> fuse, but TB2, PLC IN and DC/DC as they are.
const partName=s=>/^[A-Z][a-z]/.test(s)&&!/^Battery|^Hall/.test(s)?s[0].toLowerCase()+s.slice(1):s;
const upper=s=>s[0].toUpperCase()+s.slice(1),mark=s=>s.replace(/^The /,'the ');
const pairOf=s=>/^PLC/.test(s)?'the PLC 24 V and GND wires':/^Battery 1 and 2/.test(s)?'the + and − wires of both batteries':/^SSR/.test(s)?'the SSR input + and − wires':'the '+partName(s.replace(/ \+ and − reversed$/,''))+' + and − wires';
// Cause of a trip or a blown fuse, to follow "because".
function because(r){
 let m;
 if(!r)return 'the load drew too much current';
 if(m=/^Overload (.*)/.exec(r))return 'the load drew '+m[1];
 if(m=/^(48 V|24 V) short: (.+) connected to (.+)/.exec(r))return m[2]+' is miswired to '+m[3];
 if(m=/^(48 V|24 V) short/.exec(r))return 'the '+m[1]+' supply is shorted';
 if(m=/^Short at (.+)/.exec(r))return 'of a short at '+m[1];
 if(/^Load short/.test(r))return 'of a load short';
 if(/^Motor phase short/.test(r))return 'two motor phases are shorted';
 if(/^Battery polarity reversed without/.test(r))return 'the battery is reversed with no blocking diode';
 if(/^Reversed 48 V bus without/.test(r))return 'the 48 V bus is reversed with no blocking diode';
 if(/^PLC .*reversed$/.test(r))return 'the PLC 24 V and GND wires are reversed';
 if(/reversed$/.test(r))return pairOf(r)+' are reversed';
 return mark(r)
}
const isOverload=r=>!r||/^Overload/.test(r);
function tripHint(){
 const r=wiring.reason,still=ev.circuit?.faultA||ev.circuit?.phaseShort,until=wiring.fault!=='none'?'you clear the short':isOverload(r)?'you reduce the load':still?'you fix the wiring':'the loose wire is back on its terminal';
 return 'The '+(wiring.breakerRating||63)+' A breaker tripped because '+because(r)+'. Do not reset the breaker until '+until+'.'
}
function fuseHint(){return 'The '+(wiring.fuseRating||50)+' A fuse blew because '+because(wiring.reason)+'. '+fuseStep()}
function fuseStep(){
 const l=[];
 if(ev.hw.breakerA2)l.push('turn the breaker off');
 if(wiring.fault!=='none')l.push('clear the short');else if(!isOverload(wiring.reason))l.push('fix the wiring');
 if(typeof isCoverRemoved==='function'&&!isCoverRemoved('fuse')&&!ev.hw.breakerA2)l.push('open the fuse cover');
 l.push(wiring.fuseOut?'install a new fuse':'replace the fuse');
 return upper(l.length<3?l.join(' and '):l.slice(0,-1).join(', ')+', and '+l.at(-1))+'.'
}
// A wiring message as a sentence, followed by its remedy.
function explain(s,crit){
 const off=t=>crit?'Turn the breaker off and '+t+'.':upper(t)+'.';let m;
 if(/^Battery short/.test(s)){
  const b=ev.circuit.bat;
  return (b.short.length>1?'Batteries 1 and 2 are shorted together at TB1':'The + and − of Battery '+(b.short[0]+1)+' are shorted together')+', and the breaker cannot clear it. '+(wiring.fault==='shortBat'?'Press Reset to clear the fault.':'Unplug a battery, then correct the wiring.')
 }
 if(s==='Brake switch on N.C')return 'The brake switch is wired to N.C (1–2), so the brake stays on until you press it. Move both wires to N.O (3–4).';
 if(s==='Brake switch bridged')return 'Both brake wires are on the same screw, so the brake stays on and the motor will not drive. Move one wire to 3–4.';
 if(s==='Brake switch split')return 'The brake wires are on different contacts (1–2 and 3–4), so the brake never turns on. Put both wires on N.O (3–4).';
 if(s==='Batteries in series')return 'Batteries 1 and 2 are in series: 96 V on the 48 V supply. '+(ev.hw.breakerA2?'Turn the breaker off and move the wire back.':'Move the wire back before you turn the breaker on.');
 if(m=/^Miswired: (.+) connected to (.+)/.exec(s))return m[1]+' is miswired to '+m[2]+'. '+off(crit?'correct the wiring':'move the wire back');
 if(m=/^(48 V|24 V) short: (.+) connected to (.+)/.exec(s))return m[2]+' is miswired to '+m[3]+', which shorts the '+m[1]+' supply. '+off('move the wire back');
 if(m=/^(48 V|24 V) short/.exec(s))return 'The '+m[1]+' supply is shorted. '+off('correct the wiring');
 if(/^Battery polarity reversed without/.test(s))return 'The battery is reversed and there is no blocking diode, so the packs short into each other. '+off('swap them back');
 if(/^Reversed 48 V bus without/.test(s))return 'The 48 V bus is reversed without a blocking diode, so the controller and DC/DC are powered backwards. '+off('swap them back');
 if(/reversed$/.test(s))return upper(pairOf(s))+' are reversed. '+off('swap them back');
 if(m=/^Hall sensor has no power: (.+) is open/.exec(s))return 'The Hall sensor has no power because the wire at '+m[1]+' is loose. Tighten that wire.';
 if(m=/^Open wire: (.+) and (\d+) more$/.exec(s))return 'The wire at '+m[1]+' and '+m[2]+' more '+(m[2]==='1'?'wire':'wires')+' are loose. Tighten them again.';
 if(m=/^Open wire: (.+)/.exec(s))return /plug|XT90/i.test(m[1])?'The '+m[1].replace(/^The /,'')+' is disconnected. Plug it back in.':'The wire at '+m[1]+' is loose. Tighten it again.';
 if(m=/^(.+) plug is open$/.exec(s))return 'The '+partName(m[1])+' plug is disconnected. Plug it back in.';
 if(m=/^Hall power and signal miswired: (.+) connected to (.+)/.exec(s))return m[1]+' is miswired to '+m[2]+'. '+off('move the wire back');
 if(m=/^Hall wires out of order: (.+), should be ABC/.exec(s))return 'The Hall wires are in the order '+m[1]+' instead of ABC. '+off('swap them back');
 const say={
  'Hall sensor +5V and RTN reversed':['Hall +5V and RTN are reversed — 5V rail fault and sensor damage risk.','swap +5V and RTN back immediately'],
  'Hall sensor 5V and RTN miswired':['The Hall sensor 5V and RTN wires are on the wrong terminals.','move them back'],
  'Throttle signal stuck high, motor locked':['The throttle signal is stuck high, so the motor is locked.','correct the pedal wires'],
  'Pedal wires swapped':['The pedal wires are swapped.','swap them back'],
  'Drive relay wires swapped: BRK':['The BRK wire on the drive relay is swapped with another wire.','swap them back'],
  'Short between motor phases':['Two motor phases are shorted together.','correct the wiring'],
  'Motor phase is open':['One motor phase is disconnected.','reconnect it'],
  'Phase and Hall mismatch':['Phase and Hall mismatch — risk of overheating.','fix the wiring or match the Hall pair'],
  'Motor phases swapped: motor will not turn':['Two motor phases are swapped, so the motor will not turn.','swap them back'],
  'Motor phases out of order':['The motor phases are in the wrong order.','correct the wiring'],
  'Fuse is out':['The fuse is not installed.','put the fuse back in']
 }[s];
 return say?say[0]+' '+(s==='Fuse is out'?upper(say[1])+'.':off(say[1])):s+'.'
}
// ---- Alert motion: the strip (#why) and the passing remark (#notice) come down from the top edge and go back up ----
// Called at the end of every update; it does nothing until what should be seen has changed. Only transform moves, nothing fades.
const alertCalm=matchMedia('(prefers-reduced-motion:reduce)'),alertNarrow=matchMedia('(max-width:740px),(max-height:420px)');
const ALERT_DOWN={duration:380,easing:'cubic-bezier(.2,.75,.2,1)',fill:'backwards'},ALERT_UP={duration:260,easing:'cubic-bezier(.45,0,.75,.55)',fill:'forwards'};
let alertNow=null; // what stands there: {id,key,look,x,y,w,h,run}
const alertAway=s=>-(s.y+s.h+20);
// What stood there goes on as a picture of itself, so the real element can already say the new thing. Without a successor it
// goes back up; under a strip that comes down over it, it stays until it is covered.
function alertLeave(s,covered){
 $('alerts').querySelector('[data-ghost]')?.remove();
 const at=s.run?.playState==='running'?new DOMMatrix(getComputedStyle($(s.id)).transform).m42:0;s.run?.cancel();
 if(alertCalm.matches)return;
 const g=s.look;g.dataset.ghost=s.id;g.setAttribute('aria-hidden','true');g.removeAttribute('aria-live');g.removeAttribute('role');g.tabIndex=-1;
 g.style.cssText='position:absolute;left:'+s.x+'px;top:'+s.y+'px;width:'+s.w+'px;max-width:none;box-sizing:border-box;margin:0;pointer-events:none;z-index:0';
 $('alerts').append(g);
 const a=g.animate([{transform:'translate3d(0,'+at+'px,0)'},{transform:'translate3d(0,'+(covered?0:alertAway(s))+'px,0)'}],covered?ALERT_DOWN:ALERT_UP);
 a.onfinish=a.oncancel=()=>g.remove()
}
function alertSync(remark){
 const why=$('why'),note=$('notice'),crit=why.classList.contains('critical'),fault=why.classList.contains('fault');
 const id=crit?'why':remark?'notice':fault?'why':'',el=id&&$(id),key=id&&id+(crit?'!':'')+el.textContent,was=alertNow;
 if(key===(was?.key||''))return;
 const cover=!alertNarrow.matches,stage=$('stage');
 if(was)alertLeave(was,!!id&&cover);
 why.classList.toggle('shown',id==='why');note.classList.toggle('shown',id==='notice');
 for(const [c,on] of [['alertFault',fault],['alertCrit',crit],['alertNote',id==='notice']])if(stage.classList.contains(c)!==on)stage.classList.toggle(c,on);
 // What floats at the top of the 3D view (#hud) keeps clear of the strip and moves with it.
 const push=px=>stage.style.setProperty('--alert',px+'px');
 if(!id){alertNow=null;push(0);stage.style.setProperty('--strip','0px');return}
 const s=alertNow={id,key,look:el.cloneNode(true),x:el.offsetLeft,y:el.offsetTop,w:el.offsetWidth,h:el.offsetHeight,run:null};
 const stripPx=Math.round(($('alerts').offsetTop||0)+el.offsetTop+el.offsetHeight);
 push(cover?s.y+s.h:0);stage.style.setProperty('--strip',stripPx+'px');
 if(!alertCalm.matches)s.run=el.animate([{transform:'translate3d(0,'+alertAway(s)+'px,0)'},{transform:'translate3d(0,0,0)'}],{...ALERT_DOWN,delay:was&&!cover?200:0})
}
if(typeof ResizeObserver==='function'&&$('why')&&$('alerts')&&$('stage')){
 const syncAlertMetrics=()=>{
  const el=$('alerts').querySelector('.shown:not([data-ghost])'),st=$('stage');
  if(!el||!st)return;
  const b=Math.round(($('alerts').offsetTop||0)+el.offsetTop+el.offsetHeight);
  st.style.setProperty('--strip',b+'px');
  if(!alertNarrow.matches)st.style.setProperty('--alert',(el.offsetTop+el.offsetHeight)+'px');
 };
 const ro=new ResizeObserver(syncAlertMetrics);
 ro.observe($('why'));if($('notice'))ro.observe($('notice'));
}
function warn(text){notice=fmtUi(text);until=performance.now()+2400}
// Guidance: the wanted action did not happen. Same toast, with a soft cue.
function guide(text){warn(text);if(typeof soundAlert==='function')soundAlert('guide')}
// A short that just struck leaves nothing wrong behind, so its warning is held here: the red banner, not the toast.
let danger=null;
function raiseDanger(text){
 clearTimeout(danger?.timer);until=0;
 const d=danger={text,key:'strike'+performance.now()};d.timer=setTimeout(()=>{if(danger===d)dropDanger()},12000);update()
}
function dropDanger(){if(!danger)return;clearTimeout(danger.timer);danger=null;update()}
let lastCriticalKey='';
function criticalKey(){
 if(danger)return danger.key;
 if(ev.motor?.stallCutoff)return 'stallCutoff';
 const diag=ev.circuit?.diag||'';
 return ev.circuit?.bat?.short.length?'battery':ev.circuit?.bat?.series?'series':wiring.trip?'trip':wiring.blown?'fuse':wiring.fault!=='none'?'short':ev.hw.breakerA2&&/short|reversed|miswired|swapped: BRK|stuck high|mismatch|out of order/i.test(diag)?diag:''
}
function act(k){
 if(k.startsWith('dev:')){openDevice(k.slice(4));return}
 if(k==='cartridge'){toggleCartridge();return}
 if(k.startsWith('slot:')){wakeSound();chooseSocket(sockets.find(t=>t.id===k.slice(5)));return}
 if(k.startsWith('cover:')){const id=k.slice(6);if(toggleCover(id)&&!coverById[id].explode)editCover(id,true);return}
 if(k==='dial'){showRate();return}
 if(k.startsWith('plug:')){wakeSound();toggleTerminal(sockets.find(t=>t.id===k.slice(5)));return}
 if(k.startsWith('duct:')){toggleDuctLid(+k.slice(5));return}
 if(!G[k]&&!['left','center','right'].includes(k))return;
 if(k==='left'&&ev.hw.turnPos==='L'||k==='right'&&ev.hw.turnPos==='R')k='center';
 if(['mc','ssr'].includes(k)){focusPart(k);warn(k==='mc'?'The contactor closes in D or R after START, once the brake is released.':'The SSR turns on when you press START.');return}
 wakeSound();if(!heldSound.delete(k))soundOf(k);until=0;
 const h=ev.hw,p=ev.plc;
 if(k==='breaker'){wiring.trip=false;ev.setBreaker(!h.breakerA2);syncNet();protection(0)}
 if(k==='brake'){if(!h.brakeSw&&typeof EV_PREFS==='object'&&EV_PREFS?.fineHold&&h.pedalPct>0&&!down.has('accelerator')&&!footInput)stopGas();ev.setSwitch('brakeSw',!h.brakeSw,'Brake')}
 if(k==='light')ev.setSwitch('lampSw',!h.lampSw,'Headlights');
 if(k==='turn')k=h.turnPos==='OFF'?'left':h.turnPos==='L'?'right':'center';
 if(['left','right','center'].includes(k))ev.setSwitch('turnPos',{left:'L',right:'R',center:'OFF'}[k],'Turn');
 if(k==='pedal')return
 const key={start:'startBtn',D:'dBtn',N:'nBtn',R:'rBtn',hazard:'emergBtn'}[k];
 if(key){
  if(!$(k).classList.contains('hit'))flash(k);pressed[k]=performance.now()+110;
  if(!h.breakerA2)guide('Turn the breaker on first.');
  else if(['D','R','N'].includes(k)&&!p.M00000)guide('Press START first.');
  else if(['D','R'].includes(k)&&!h.brakeSw&&!p.P00004)guide(brakeHow(k)+'.');
  ev.pulseButton(key,captions[k])
 }
 dirty=true;update()
}
// Touch: in Limit Switch mode, the brake works while held. In Analog Pedal mode, dragging modulates 0..100%.
const isAnBrkMode=()=>ev.specs?.brakeType==='analog';
const brakeTouch=new Set();
let anBrkPanelLatch=false;
window._evClearBrakeLatch=()=>{anBrkPanelLatch=false};
window._evSetBrakeLatch=v=>{anBrkPanelLatch=!!v};
function releaseDevices(){
 freeDevices('key');
 for(const set of [...holds.values()])for(const src of [...set])freeDevices(src);
 holds.clear();heldSound.clear();mouseBrakeEnd();
 for(const k of [...PUSH,'brake'])if(down.has(k))release(k);
 [...brakeTouch].forEach(brakeHoldEnd);
 anBrkPanelLatch=false;if(typeof stopBrake==='function')stopBrake()
}
function brakeHoldStart(id){if(!brakeTouch.size&&!ev.hw.brakeSw)act('brake');brakeTouch.add(id)}
function brakeHoldEnd(id){if(brakeTouch.delete(id)&&!brakeTouch.size&&ev.hw.brakeSw)act('brake')}
const capture=(el,id)=>{try{el.setPointerCapture(id)}catch{}};
for(const k of ['breaker','start','D','N','R','brake','light','hazard','left','center','right']){
 const el=$(k);let skip=0,mDown=null,anDown=null;
 el.onclick=()=>{if(skip){skip=0;return}if(k==='brake'&&isAnBrkMode())return;act(k)};
 el.addEventListener('pointerdown',e=>{
  if(k==='brake'&&isAnBrkMode()){
   if(e.pointerType==='mouse'&&e.button!==0)return;
   e.preventDefault();skip=1;wakeSound();
   const wasLatched=anBrkPanelLatch;
   if(typeof brakeStart==='function'&&!brakeStart(e))return;
   anDown={id:e.pointerId,wasLatched,t:performance.now(),mouse:e.pointerType==='mouse'};
   anBrkPanelLatch=false;
   if(typeof brakeStart!=='function'){capture(el,e.pointerId);ev.setBrakePedal(100)}
   return;
  }
  if(e.pointerType==='mouse'){
   if(PUSH.includes(k)&&e.button===0){skip=1;addEventListener('pointerup',()=>setTimeout(()=>skip=0,120),{once:true});wakeSound();holdDevice(k,'p'+e.pointerId);act(k);pressed[k]=Infinity}
   if(k==='brake'&&e.button===0){
    skip=1;mDown={id:e.pointerId,wasOn:ev.hw.brakeSw,t:performance.now()};
    capture(el,e.pointerId);wakeSound();
    if(!mDown.wasOn)act('brake');
   }
   return;
  }
  skip=1;wakeSound();
  if(k==='brake'){e.preventDefault();capture(el,e.pointerId);brakeHoldStart(e.pointerId)}
  else el.dataset.tp=e.pointerId;
 });
 if(k==='brake'){
  el.addEventListener('pointermove',e=>{
   if(anDown&&anDown.id===e.pointerId&&typeof brakeMove==='function'){brakeMove(e);update()}
  });
 }
 const anUp=(e,allowLatch=true)=>{
  if(!anDown||anDown.id!==e.pointerId)return;
  const s=anDown;anDown=null;
  setTimeout(()=>skip=0,160);
  const quick=allowLatch&&brakeInput?.id===e.pointerId&&performance.now()-s.t<185&&Math.abs(ev.motor?.rpm||0)<15&&s.mouse&&!down.has('accelerator')&&!footInput&&ev.hw.pedalPct<=.5;
  const wantLatch=quick&&!s.wasLatched;
  const dragged=typeof brakeEnd==='function'?!!brakeEnd(e,wantLatch):false;
  if(wantLatch&&!dragged){anBrkPanelLatch=true;ev.setBrakePedal(100)}
  else{anBrkPanelLatch=false;if(typeof brakeEnd!=='function')ev.setBrakePedal(0)}
  footDirty=true;update();
 };
 const mUp=e=>{
  if(anDown&&anDown.id===e.pointerId)return anUp(e);
  if(!mDown||mDown.id!==e.pointerId)return;
  const s=mDown;mDown=null;
  setTimeout(()=>skip=0,120);
  if(ev.hw.brakeSw&&(s.wasOn||down.has('accelerator')||footInput||ev.hw.pedalPct>.5||performance.now()-s.t>=180))act('brake');
 };
 el.addEventListener('pointerup',e=>{
  if(anDown&&anDown.id===e.pointerId){anUp(e);return}
  if(e.pointerType==='mouse'){mUp(e);return}
  setTimeout(()=>skip=0,450);
  if(k==='brake')return brakeHoldEnd(e.pointerId);
  // Fire on release so a second finger works while another finger holds the brake.
  if(el.dataset.tp===String(e.pointerId)){delete el.dataset.tp;const r=el.getBoundingClientRect();if(e.clientX>=r.left-8&&e.clientX<=r.right+8&&e.clientY>=r.top-8&&e.clientY<=r.bottom+8)act(k)}
 });
 el.addEventListener('pointercancel',e=>{delete el.dataset.tp;if(anDown&&anDown.id===e.pointerId)anUp(e,false);else if(e.pointerType==='mouse')mUp(e);else if(k==='brake')brakeHoldEnd(e.pointerId)});
 if(k==='brake'){el.style.touchAction='none';el.addEventListener('lostpointercapture',e=>{if(anDown&&anDown.id===e.pointerId)anUp(e,false);else if(e.pointerType==='mouse')mUp(e);else brakeHoldEnd(e.pointerId)});el.oncontextmenu=e=>e.preventDefault()}
}
addEventListener('blur',()=>{anBrkPanelLatch=false;if(typeof stopBrake==='function')stopBrake();[...brakeTouch].forEach(brakeHoldEnd)});
$('pedal').oninput=e=>{wakeSound();ev.setPedal(+e.target.value);until=0;update()};
$('zero').onclick=()=>{ev.setPedal(0);update()};
$('reset').onclick=()=>{stopGas();releaseDevices();down.clear();heldMods.clear();brakeTouch.clear();showFine(false);dropCarried();if(typeof clearArcs==='function')clearArcs();if(arrange){arrange=false;$('move').classList.remove('active');$('move').textContent=trUi('Move parts')}window._evSyncDrag?.();if(typeof resetDuctLids==='function')resetDuctLids();if(typeof writePlc==='function'&&typeof LadderCore!=='undefined'&&typeof plcChanged==='function'&&plcChanged()&&confirm(plcL('PLC 프로그램도 기본 프로그램으로 되돌릴까요?\n취소하면 수정한 프로그램은 그대로 두고 나머지만 초기화합니다.','Also restore the default PLC program?\nCancel keeps your program and resets everything else.'))){if(typeof LadderEdit!=='undefined')LadderEdit.clearDraft?.();writePlc(LadderCore.ORIGINAL)}leaveDevice();ev.reset();if(typeof clearSpentFuses==='function')clearSpentFuses();Object.assign(wiring,{fault:'none',reason:'',heat:0,fuseHeat:0,load:0,peak:0,amp:0,blown:false,fuseOut:false,trip:false});if(typeof EV_PREFS==='object'&&EV_PREFS?.applySpecs)EV_PREFS.applySpecs();if(typeof hardware!=='undefined')hardware.cartAt=0;lastCriticalKey='';showPins=false;restore();notice='';until=0;const _nc=$('notice');if(_nc){_nc.textContent='';_nc.classList.remove('on','shown')}pressed={};homeBodies();renderer.shadowMap.needsUpdate=dirty=true;update()};
let soundSuspT=0;
const syncSoundPower=()=>{
 clearTimeout(soundSuspT);
 if(!ctx)return;
 if(sound&&!document.hidden){if(ctx.state==='suspended')ctx.resume().catch(()=>{})}
 else soundSuspT=setTimeout(()=>{if(ctx&&(!sound||document.hidden)&&ctx.state==='running')ctx.suspend().catch(()=>{})},120);
};
$('sound').onclick=()=>{sound=!sound;try{localStorage.setItem('evSound',sound?'1':'0')}catch{}wakeSound();const mv=typeof EV_AUDIO==='object'&&EV_AUDIO?EV_AUDIO.get().master:1;if(master)master.gain.setTargetAtTime(sound?nominal*mv:0,ctx.currentTime,.02);syncSoundPower();$('sound').setAttribute('aria-pressed',String(sound));$('sound').title=trUi(sound?'Mute':'Unmute')};
try{if(localStorage.getItem('evSound')==='0'){sound=false;$('sound').setAttribute('aria-pressed','false');$('sound').title=trUi('Unmute')}}catch{}
function setText(k,v){const el=$(k);if(!el)return;const raw=fmtUi(v);if(k==='quickState')el.dataset.raw=raw;const s=trUi(raw);if(el.textContent!==s)el.textContent=s}
function setMarkup(k,v){if($(k)._v!==v){$(k)._v=v;$(k).innerHTML=v}}
// Spoken names of the lamps. panel.js writes them in English whenever a lamp changes.
function koLamps(){
 for(const el of document.querySelectorAll('[data-lamp],[data-sig]')){
  const s=el.getAttribute('aria-label');if(!s||s===el._koAria)continue;
  el._koAria=trName(s);if(el._koAria!==s)el.setAttribute('aria-label',el._koAria)
 }
}
// Tooltips of the 3D name tags follow the language. The tag text stays in English, as on the drawings.
let tagKo=false;
function syncTagTips(){
 if(tagKo===uiKo())return;
 tagKo=uiKo();
 for(const t of nameTags)t.el.title=(tagKo?'부품으로 이동 - ':'Focus - ')+trName(t.el.textContent)
}
function update(){
 const p=ev.plc,h=ev.hw,d=ev.derived,l=d.lamps,m=ev.motor;
 const a={breaker:h.breakerA2,start:p.M00000,D:l.d,N:l.n,R:l.r,brake:h.brakeSw,light:h.lampSw,hazard:p.C0001,left:h.turnPos==='L',center:h.turnPos==='OFF',right:h.turnPos==='R'};
 for(let [k,v] of Object.entries(a)){$(k).classList.toggle('active',!!v);const pv=String(!!v);if($(k).getAttribute('aria-pressed')!==pv)$(k).setAttribute('aria-pressed',pv);if(tags[k])tags[k].classList.toggle('active',!!v)}
 for(const [k,v] of [['ssr',d.ssrOn],['mc',d.mcMainClosed]])tags[k].classList.toggle('active',!!v);
 setText('run',p.run?'RUN':'STOP');setText('rpm',Math.abs(Math.round(m.rpm)).toLocaleString('en-US'));
 setText('direction',Math.abs(m.rpm)<1?'Stop':(m.rpm<0?'REV':'FWD')+(!d.motorCanDrive?' · Coast':''));
 updatePanel();syncTagTips();if(uiKo())koLamps();setText('pct',Math.round(h.pedalPct)+'%');if(+$('pedal').value!==h.pedalPct)$('pedal').value=h.pedalPct;
 const crit=criticalKey();
 const rawWhy=danger?danger.text:ev.circuit?.bat?.short.length?explain(ev.circuit.diag,crit):wiring.trip?tripHint():wiring.blown?fuseHint():wiring.fault!=='none'?'A short circuit is set. Clear it before you turn the breaker on.':ev.motor?.stallCutoff?'Start-up protection cut output. Release throttle to 0% and check wiring.':ev.circuit?.diag?explain(ev.circuit.diag,crit):!d.bus48A?'There is no 48 V because no battery is connected. Plug in a battery.':h.breakerA2&&!d.bus24?'There is no 24 V supply. Check the DC/DC wiring.':!h.breakerA2?'Turn the breaker on, then press START':!a.start?'Power ON · Press START (Headlights ready)':h.brakeSw&&h.pedalPct>4&&!l.n?'Release the brake to drive':!d.controllerOn?'Motor controller · OFF':l.n?(h.brakeSw?'Brake ON · select D / R':'Neutral · '+brakeHow('D / R')):h.brakeSw?brakeOff():d.motorCanDrive&&m.pedalLock?'Release throttle to clear lockout':d.motorCanDrive?(Math.abs(m.rpm)>15?'Driving · '+Math.abs(Math.round(m.rpm))+' rpm':'Ready to drive · apply throttle'):ev.plc.P00025&&!d.mcMainClosed?'Contactor coil · OPEN':'Drive circuit · OPEN';
 $('why').dataset.rawWhy=fmtUi(rawWhy);
 setText('why',rawWhy);
 brakeState(h);
 $('why').classList.toggle('critical',!!crit);if(crit)$('why').classList.add('fault');$('quickState').classList.toggle('critical',!!crit);
 if(crit&&crit!==lastCriticalKey&&typeof soundAlert==='function')soundAlert('critical');lastCriticalKey=crit;
 const dupNotice=$('why').classList.contains('fault')&&$('why').dataset.rawWhy===fmtUi(notice);
 const alert=until>performance.now()&&!dupNotice;$('notice').classList.toggle('on',alert);if(alert)setText('notice',notice);alertSync(alert);
 $('quickState').classList.toggle('brief',alert);
 if(alert&&!$('quickState').classList.contains('trip')){setText('quickState',notice)}
 const IO_FOCUS={P00000:'start',P00001:'D',P00002:'N',P00003:'R',P00004:'brake',P00006:'light',P00007:'turn',P00008:'turn',P00009:'hazard',P00020:'lamp0',P00021:'ssr',P00022:'b8',P00023:'lamp3',P00024:'b8',P00025:'mc',P00026:'b8',P00028:'lamp6',P00029:'a6',P0002A:'a6','Relay FWD':'b8','Relay REV':'b8','Relay Brake':'b8','Relay Spare':'b8','Relay Left':'a6','Relay Right':'a6'};
 const ioRow=(code,name,v,fk)=>'<div class="io '+(v?'live':'')+'"'+(fk?' data-fk="'+fk+'"':'')+' title="'+esc(code+' '+name)+'"><i></i><span>'+esc(code)+'</span><span>'+esc(name)+'</span></div>';
 if($('signals').open){
  const ins=EV_META.inputs.filter(x=>x.addr!=='P00005').map(x=>ioRow(x.addr,trUi(IO_EN[x.addr]||x.name),p[x.addr],IO_FOCUS[x.addr])).join('');
  const outs=EV_META.outputs.filter(x=>x.addr!=='P00027').map(x=>ioRow(x.addr,trUi(IO_EN[x.addr]||x.name),p[x.addr],IO_FOCUS[x.addr])).join('');
  const rels=[['FWD',d.b8Ch1,'b8'],['REV',d.b8Ch2,'b8'],['Brake',d.b8Ch3,'b8'],['Left',d.a6Ch1,'a6'],['Right',d.a6Ch2,'a6']].map(([n,v,fk])=>ioRow('RY',uiKo()?trUi('Relay '+n):n,v,fk)).join('');
  setMarkup('ioList','<div class="ioSec">'+esc(trUi('Inputs'))+'</div>'+ins+'<div class="ioSec">'+esc(trUi('Outputs'))+'</div>'+outs+'<div class="ioSec">'+esc(trUi('Relays'))+'</div>'+rels);
 }
 labStatus()
}
let t0=0,elapsed=0,uiTime=0;
// The next frame is booked first and every stage stands on its own: a fault in one of them is reported,
// whatever was in motion is let go, and the picture carries on.
const faults=[];
function stage3d(name,fn){
 try{fn()}catch(err){
  const last=faults.at(-1);if(!last||last.text!==name+': '+err.message){faults.push({text:name+': '+err.message,n:1});if(faults.length>20)faults.shift();console.error('['+name+']',err)}else last.n++;
  flight=zoomGo=glide=pinch=null;drag=null;dirty=true;
  try{if(dragFrom)cancelWireDrag(true)}catch{}
 }
}
function tick(t){
 requestAnimationFrame(tick);
 if(glLost)return;
 let dt=clamp(t-t0,0,100);t0=Math.max(t0,t);elapsed=Math.min(elapsed+dt,250);
 stage3d('logic',()=>{while(elapsed>=25){elapsed-=25;if(ev.hw.breakerA2)ev.stepScan(25)}});
 stage3d('camera',()=>{
  cameraStep(t);if(pinch?.pending){pinch.pending=false;pairMove()}
  if(flight){zoomGo=glide=null;clearCamSmooth()}else{if(camEase)camSmoothStep(t);if(zoomGo)zoomStep(t);if(glide)glideStep(t)}
  if(![focus.x,focus.y,focus.z,zoom,yaw,tilt].every(Number.isFinite)){focus.set(600,-500,0);zoom=1;yaw=0;tilt=.3;updateCam()}
 });
 stage3d('parts',()=>{hideStaleRing();stepLeads();holdKeys();ev.tickPhysics(dt);protection(dt);adaptFrame(t);moveParts(dt/1000,t);if(typeof stepDuctAnim==='function')stepDuctAnim(t);arcFrame(t)});
 stage3d('panel',()=>{if(t-uiTime>70){uiTime=t;update()}});
 stage3d('picture',()=>{
  if(dirty||viewDirty){
   if(dirty)scene.updateMatrixWorld(true);
   dirty=viewDirty=spinDirty=footDirty=edgeDirty=false;place();drawFrame();drawEdge();lastDrawTime=t
  }else if(spinDirty||footDirty||edgeDirty){
   const turned=spinDirty,foot=footDirty,edge=edgeDirty;spinDirty=footDirty=edgeDirty=false;if(foot)place();
   if(turned||foot?!spinFrame(edge,turned,foot):!overlayFrame()){scene.updateMatrixWorld(true);drawFrame();drawEdge()}
   lastDrawTime=t
  }
  if(sightJob)pollSight()
  else if(refineFrame())drawEdge();else restSight(t)
 })
}
// The graphics device can be taken away for a moment (sleep, driver reset, too many 3D pages). Wait and draw again.
let glLost=false;
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();glLost=true;warn('The graphics are paused.')});
cv.addEventListener('webglcontextrestored',()=>{glLost=false;renderer.shadowMap.needsUpdate=dirty=true;warn('The graphics are back.')});
const pointers=new Map();let drag=null,arrange=false,orbitMode=false;
function pick(x,y,touch=false){
 if(showPins)return null;
 if(arrange)return bodyAt(x,y)||null;
 const live=controlAt(x,y,touch);if(live)return live;
 const seen=deviceAt(x,y);
 if(op){
  const k=detailAt(x,y,touch,seen);if(k&&ownerOf(k)===op)return k;
  if(seen===op)return null
 }
 if(seen)return 'dev:'+seen;
 const lead=wireAt(x,y);if(lead&&!wireKey(lead))return lead;
 const lid=typeof ductLidAt==='function'?ductLidAt(x,y):null;
 return lead&&openDuctHit(lid)?lead:lid
}
// Single parts of the device in work: fuse link, terminals, plug, lever or knob, then the cover over them.
function detailAt(x,y,touch,seen){
 const mid=hardwareHit(x,y);if(mid)return mid;
 const t=socketHit(x,y);if(t)return 'slot:'+t.id;
 for(const k of DEVICES[op].keys){
  if(LIVE.includes(k)||!captions[k]||!G[k])continue;
  const [u,v]=screen(k);if(Math.hypot(x-u,y-v)<Math.max(touch?16:10,px*(k==='breaker'?15:9)))return k
 }
 for(const t of terminals){
  if(!t.group||!G[t.group]||deviceOfTag(t.group)!==op)continue;
  const [a,b,c]=t.at,[u,v]=project(V(a,-b,c).add(G[t.group].position));
  if(seen===op&&/^(xt|socket)/.test(t.group)||Math.hypot(x-u,y-v)<Math.max(10,px*14))return 'plug:'+t.id
 }
 const id=pickCover(x,y);return id&&'cover:'+id
}
function bodyOf(obj){while(obj&&obj.parent!==scene)obj=obj.parent;return Object.keys(bodies).find(k=>G[k]===obj)}
function bodyAt(x,y){
 const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x/W*2-1,1-y/H*2),cam);
 const hit=ray.intersectObjects(Object.keys(bodies).map(k=>G[k]),true)[0];return hit?bodyOf(hit.object):null
}
// Free-standing parts are picked up in Move mode only.
let grabTimer=0;
function grab(a,k){
 a.k=k;a.carry=true;a.moved=false;a.grabbed=true;a.quiet=true;a.orig=motion[k].target.clone().setZ(0);liftBody(k,true);setEdge(k);
 cv.style.cursor='grabbing';$('tip').style.display='none'
}
function carryTo(a,dx,dy){
 const k=a.k,p=a.orig.clone().add(deltaWorld(dx,dy)),free=aimBody(k,p),d=motion[k];
 const over=Math.hypot(p.x-d.target.x,p.y-d.target.y);
 if(/^bat/.test(k)&&d.why==='cable'&&over>42&&hoses.some(h=>h.key===k&&h.mated())){
  const t=terminals.find(t=>t.group==='xt'+k.slice(3)+'plug');
  d.unplugged=true;toggleTerminal(t);aimBody(k,p);warn('The XT90 plug is disconnected.');return
 }
 if(!free&&over>22&&a.told!==d.why){a.told=d.why;guide(d.why==='cable'?'The cable is taut.':'There is no room there.')}
 if(free)a.told=''
}
function putDown(a){
 const k=a.k,d=motion[k];
 // Close to where it came from, a part settles back into place and a pack takes its plug again.
 if(d.target.length()<(d.unplugged?32:7))aimBody(k,V());
 liftBody(k,false);setEdge(null);
 if(d.unplugged&&d.target.length()<.5){
  const t=terminals.find(t=>t.group==='xt'+k.slice(3)+'plug');d.unplugged=false;
  setTimeout(()=>{if(wiring.open.has(t.id)&&motion[k].target.length()<.5)toggleTerminal(t)},260)
 }
}
function deltaWorld(dx,dy){return V(dx/px,-dy/px/Math.cos(tilt),0).applyAxisAngle(V(0,0,1),yaw)}
// Use the initial gesture, not the interval between interleaved pointer events.
let pinch=null;
function wrapPi(a){while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a}
function beginPair(){
 const [[x,y],[a,b]]=pointers.values();
 const mid=middle();
 pinch={x,y,a,b,mid,dist:Math.max(distance(),8),ang:Math.atan2(b-y,a-x),yaw,tilt,zoom,px,
 anchor:focus.clone().add(deltaWorld(mid[0]-W/2,mid[1]-H/2)),mode:''}
}
function pairMove(){
 const g=pinch;if(!g)return;camByHand();
 const [[x,y],[a,b]]=pointers.values(),[mx,my]=middle(),dx=mx-g.mid[0],dy=my-g.mid[1];
 const curDist=Math.max(distance(),8),dDist=Math.abs(curDist-g.dist),dMid=Math.hypot(dx,dy);
 const dAng=wrapPi(Math.atan2(b-y,a-x)-g.ang);
 // Two parallel fingers or a two-finger twist orbit; deliberate radial pinch zooms while still allowing twist.
 if(!g.mode){
  if(dMid>=8&&dMid>dDist*1.35)g.mode='orbit';
  else if(Math.abs(dAng)>.14&&dDist<Math.max(18,g.dist*.14))g.mode='orbit';
  else if(dDist>=10)g.mode='zoom';
  else return
 }
 if(g.mode==='orbit'&&dDist>Math.max(28,g.dist*.26)){
  beginPair();pinch.mode='zoom';return
 }
 if(g.mode==='orbit'){
  orbit(dx,dy,g.yaw+dAng,g.tilt)
 }else{
  zoom=zoomLimit(g.zoom*curDist/g.dist);
  px=g.px*zoom/g.zoom;
  if(Math.abs(dAng)>.10)yaw=g.yaw+(dAng-Math.sign(dAng)*.10);
  focus.copy(g.anchor).sub(deltaWorld(mx-W/2,my-H/2));clampFocus()
 }
 updateCam()
}
function finishPointer(id){
 if(pinch?.pending&&pointers.size>=2)pairMove();
 if(!pointers.delete(id))return;
 if(pointers.size>1){beginPair();return}
 pinch=null;
 if(pointers.size===1){
  const [[x,y]]=pointers.values();
  drag={k:null,x,y,a:yaw,b:tilt,focus:focus.clone(),moved:false,turn:orbitMode&&!arrange&&!showPins,slop:12,rebase:true,quiet:true,trail:[]}
 }
}
function middle(){let [p,q]=pointers.values();return [(p[0]+q[0])/2,(p[1]+q[1])/2]}
function orbit(dx,dy,a=yaw,b=tilt){yaw=a+dx*.005;tilt=clamp(b-dy*.005,.015,1.37)}
function distance(){let [p,q]=pointers.values();return Math.max(1,Math.hypot(p[0]-q[0],p[1]-q[1]))}
// A wire right under the pointer is outlined before the device behind it; a click still means the device.
const wireKey=k=>/^(wire|sheath):/.test(k);
const openDuctHit=k=>k?.startsWith('duct:')&&ductLids[+k.slice(5)]?.open;
const edgeAt=(k,x,y)=>!k||k.startsWith('dev:')||openDuctHit(k)?wireAt(x,y)||k:k;
const cvXY=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
let pendingHover=null,hoverFrame=0,lastHover=-Infinity;
function flushHover(t){
 hoverFrame=0;
 if(!pendingHover||drag||pointers.size||glLost){pendingHover=null;return}
 if(t-lastHover<32||flight||glide||zoomGo){
  hoverFrame=requestAnimationFrame(flushHover);return
 }
 if(!G.cover){pendingHover=null;return}
 // The depth under the pointer arrives without stopping the graphics queue; try again next frame until it has.
 if(!arrange&&!showPins&&!sightReady(t)){hoverFrame=requestAnimationFrame(flushHover);return}
 const {x,y}=pendingHover;pendingHover=null;lastHover=t;hovering=true;
 try{hoverAt(x,y)}finally{hovering=false}
}
// ---- Personal tool roll on the bench: same hover outline, click framing, and work bar as devices ----
if(typeof DOCK_ICONS==='object'&&DOCK_ICONS){
 Object.assign(DOCK_ICONS,{
  'Pull out':'<path d="M4 13.5v4.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4.5M3 13.5h18"/><path d="M12 15.5V4M8.2 7.8 12 4l3.8 3.8"/>',
  'Push in':'<path d="M4 13.5v4.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4.5M3 13.5h18"/><path d="M12 3v11.5M8.2 10.7 12 14.5l3.8-3.8"/>',
  'Roll':'<circle cx="12" cy="14" r="4.8"/><circle cx="12" cy="14" r="1.4"/><path d="M3 19h18M7 6.5a7.2 7.2 0 0 1 10 0M14.8 3.6l2.5 3-3.5.7"/>',
  'Turn':'<path d="M20 12a8 8 0 1 1-2.35-5.65"/><path d="M20 4v4.6h-4.6"/><circle cx="12" cy="12" r="3.3"/><path d="M9.6 12h4.8"/>',
  'Open':'<path d="M6.5 3.8c.5 3.3 2.8 5.8 5.5 7.2 2.7-1.4 5-3.9 5.5-7.2M6 20.5c1.1-3.8 3.2-6.8 6-9.5 2.8 2.7 4.9 5.7 6 9.5"/><circle cx="12" cy="11" r="1.4"/><path d="M4.8 8.2 3 10l1.8 1.8M19.2 8.2 21 10l-1.8 1.8"/>',
  'Close':'<path d="M10 3.8c.1 3 .9 5.4 2 7.2 1.1-1.8 1.9-4.2 2-7.2M9.2 20.5c.6-3.8 1.5-6.8 2.8-9.5 1.3 2.7 2.2 5.7 2.8 9.5"/><circle cx="12" cy="11" r="1.4"/><path d="M3.5 8.2 5.5 10l-2 1.8M20.5 8.2 18.5 10l2 1.8"/>',
  'Unfold':'<path d="M3 14h7.3M13.7 14H21M3 14v4.5h18V14M7 14v2.2M17 14v2.2"/><circle cx="12" cy="14" r="1.6"/><path d="M8.5 7.5H4.8m0 0 2.2-2.2M4.8 7.5 7 9.7M15.5 7.5h3.7m0 0L17 5.3m2.2 2.2L17 9.7"/>',
  'Fold':'<rect x="4" y="5" width="13" height="4.8" rx="1.2"/><rect x="4" y="14.2" width="13" height="4.8" rx="1.2"/><path d="M17 7.4a4.6 4.6 0 0 1 0 9.2M8 5v2.2M12 5v2.2M8 14.2v2.2M12 14.2v2.2"/>',
  'Lock':'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11M12 15v2.4"/>',
  'Unlock':'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 7.7-1.5M12 15v2.4"/>',
  'Open tool roll':'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 13.5h18M9 13.5V20M15 13.5V20M6 13.5V9.5M12 13.5V8.5M18 13.5V10.5"/><circle cx="9" cy="13.5" r=".8" fill="currentColor" stroke="none"/><circle cx="15" cy="13.5" r=".8" fill="currentColor" stroke="none"/>',
  'Hands-on view':'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 13.5h18M9 13.5V20M15 13.5V20M6 13.5V9.5M12 13.5V8.5M18 13.5V10.5"/><circle cx="9" cy="13.5" r=".8" fill="currentColor" stroke="none"/><circle cx="15" cy="13.5" r=".8" fill="currentColor" stroke="none"/>'
 });
}
let pouchOp='',pouchShot=null,pouchNode=null,pouchTimer=0;
const pouchPart=(x,y)=>!arrange&&!showPins&&!lead&&!editing&&!window._evPouch?.shown&&!deviceAt(x,y)&&!partAt(x,y)?window._evPouch?.part?.(x,y)||'':'';
function focusPouch(key){
 const v=window._evPouch?.view?.(key);if(!v)return;
 const c=v.center,s=v.size,hx=Math.max(s.x*.5,6),hy=Math.max(s.y*.5,6),hz=Math.max(s.z*.5,4);
 const pts8=[c.x-hx,c.x+hx].flatMap(x=>[c.y-hy,c.y+hy].flatMap(y=>[c.z-hz,c.z+hz].map(z=>V(x,y,z))));
 const isTool=key.startsWith('pouch:');
 flyShot(shotOf(pts8,{yaw:0,tilt:isTool?.28:.22,fill:isTool?.58:.68,least:isTool?110:210,work:true}))
}
function pouchDock(){
 if(!pouchOp||editing)return;
 const api=window._evPouch,list=api?.actions?.(pouchOp,true)||[];
 if(!list.length){hideDock();return}
 dockAside(false);
 const head=document.createElement('div'),title=document.createElement('strong'),actions=document.createElement('div');
 head.className='dockHead';actions.className='dockActions';actions.dataset.i18nCtx='pouch';
 title.textContent=title.title=api.name(pouchOp);title.dataset.i18nSkip='1';
 head.append(title);fillDock(head,actions);
 for(const a of list){
  const lbl=a.id==='window'?'Hands-on view':a.label;
  dockButton(actions,lbl,()=>{
   if(!pouchOp)return;
   api.act(pouchOp,a.id);
   if(a.id!=='window'){pouchDock();clearTimeout(pouchTimer);pouchTimer=setTimeout(pouchDock,1300)}
  },a.id==='window'?'primary':undefined,lbl);
 }
 dockButton(actions,'Done',finishPouch);
 if(uiKo())koDom(socketDock);
}
function leavePouch(){
 if(!pouchOp)return;
 clearTimeout(pouchTimer);pouchOp='';pouchShot=null;pouchNode=null;
 homeShot=homeDue=lastShot=null;homeArea='';hideDock();dirty=true
}
function finishPouch(){const h=homeShot,area=homeArea;leavePouch();goHome(h,area)}
function openPouch(key){
 if(!key||arrange||showPins||editing||lead||window._evPouch?.shown)return;
 const api=window._evPouch,node=api?.roots?.(key)?.[0];if(!node)return;
 openingDevice=true;
 try{
  const hadHome=!!homeShot;
  if(op){const saved=homeShot,savedArea=homeArea;_origLeaveDevice();if(hadHome){homeShot=saved;homeArea=savedArea}}
  if(!homeShot){keepHome();homeArea=''}
  const again=pouchOp===key&&pouchNode===node;
  if(again){api.act(key,'window');return}
  pouchOp=key;pouchNode=node;setEdge('');hoverMark(null);
  focusPouch(key);pouchShot=lastShot&&{key,shot:lastShot,W,H};
  pouchDock();dirty=true
 }finally{openingDevice=false}
}
const _origLeaveDevice=leaveDevice;
leaveDevice=function(){clearTimeout(pouchTimer);pouchOp='';pouchShot=null;pouchNode=null;return _origLeaveDevice()};
const _origOpenDevice=openDevice;
openDevice=function(id,tag){
 if(pouchOp){clearTimeout(pouchTimer);pouchOp='';pouchShot=null;pouchNode=null}
 return _origOpenDevice(id,tag)
};
const _origCheckDeviceDistance=checkDeviceDistance;
checkDeviceDistance=function(){
 _origCheckDeviceDistance();
 if(!pouchOp||openingDevice||(typeof flight!=='undefined'&&flight)||(typeof lead!=='undefined'&&lead)||(typeof dragFrom!=='undefined'&&dragFrom)||window._evPouch?.shown||!H||!px)return;
 const cur=window._evPouch?.roots?.(pouchOp)?.[0];
 if(!cur||cur!==pouchNode||!cur.visible){leavePouch();return}
 const viewH=H/px,refH=pouchShot?.key===pouchOp&&pouchShot.shot?.mm?pouchShot.shot.mm:260;
 if(viewH>Math.max(refH*2.35,760)){leavePouch();return}
 const v=window._evPouch?.view?.(pouchOp);
 if(v){
  const [u,y]=project(v.center);
  if(u<-W*.2||u>W*1.2||y<-H*.2||y>H*1.2)leavePouch();
 }
};
if(typeof window._evSyncBenchProps==='function'){
 const _origSyncBP=window._evSyncBenchProps;
 window._evSyncBenchProps=function(){const r=_origSyncBP.apply(this,arguments);if(pouchOp){const cur=window._evPouch?.roots?.(pouchOp)?.[0];if(!cur||cur!==pouchNode||!cur.visible)leavePouch()}return r};
}
// Human-readable wire/cable hover label (never exposes raw internal mesh tags like wire323).
const WIRE_SPECIAL={
 'sheath:flex.motor.28':'Motor 3-phase cable','sheath:flex.motor.30':'Hall sensor cable','sheath:flex.foot.31':'Accelerator pedal cable',
 bat1:'Battery 1 lead',bat2:'Battery 2 lead',
 wire9:'Battery 1 (+) ↔ XT90 · 1',wire10:'XT90 · 1 (+) ↔ TB1',wire11:'Battery 1 (−) ↔ XT90 · 1',wire12:'XT90 · 1 (−) ↔ TB1',
 wire22:'Battery 2 (+) ↔ XT90 · 2',wire23:'XT90 · 2 (+) ↔ TB1',wire24:'Battery 2 (−) ↔ XT90 · 2',wire25:'XT90 · 2 (−) ↔ TB1',
 wire155:'Controller ↔ Hall plug (+5 V)',wire156:'Controller ↔ Hall plug (Hall A)',wire157:'Controller ↔ Hall plug (Hall B)',wire158:'Controller ↔ Hall plug (Hall C)',wire159:'Controller ↔ Hall plug (RTN)',
 wire164:'Controller ↔ Drive plug (FWD)',wire165:'Controller ↔ Drive plug (REV)',wire166:'Controller ↔ Drive plug (BRK)',wire167:'Controller ↔ Drive plug (RTN)',
 wire172:'Controller ↔ Pedal plug (+5 V)',wire173:'Controller ↔ Pedal plug (Throttle)',wire174:'Controller ↔ Pedal plug (Brake)',wire175:'Controller ↔ Pedal plug (RTN)',
 wire241:'TB6 · Hall +5 V ↔ Motor',wire243:'TB6 · Hall A ↔ Motor',wire245:'TB6 · Hall B ↔ Motor',wire247:'TB6 · Hall C ↔ Motor',wire249:'TB6 · Hall RTN ↔ Motor',
 wire251:'TB5 · +5 V ↔ Accelerator',wire253:'TB5 · Signal ↔ Accelerator',wire255:'TB5 · RTN ↔ Accelerator',
 wire356:'TB7 · Hall +5 V ↔ Hall plug',wire357:'TB7 · Hall A ↔ Hall plug',wire358:'TB7 · Hall B ↔ Hall plug',wire359:'TB7 · Hall C ↔ Hall plug',wire360:'TB7 · Hall RTN ↔ Hall plug',
 wire361:'Drive relay · FWD ↔ Drive plug',wire362:'Drive relay · REV ↔ Drive plug',wire363:'Drive relay · BRK ↔ Drive plug',wire364:'Drive relay · RTN ↔ Drive plug',
 wire365:'TB7 · Pedal +5 V ↔ Pedal plug',wire366:'TB7 · Signal ↔ Pedal plug',wire367:'TB7 · Brake ↔ Pedal plug',wire368:'TB7 · Pedal RTN ↔ Pedal plug',
 'flex.motor.28':'Motor 3-phase cable','flex.motor.30':'Hall sensor cable','flex.foot.31':'Accelerator pedal cable'
};
function shortWireEnd(raw){
 let s=String(raw||'').replace(/\s*·\s*#\d+$/,'').replace(/\s*\/\s*(?:A|B|supply|load|TB12)$/,'').trim();
 s=s.replace(/^TB1 · Battery (\d) ([+−]) (?:IN|OUT)$/,'TB1 · Bat$1 $2')
    .replace(/^TB2 · Battery (\d) ([+−])$/,'TB2 · Bat$1 $2')
    .replace(/^TB2 · Link ([+−]) \d$/,'TB2 · $1')
    .replace(/^TB6 · Hall \d (\+5 V|Hall [ABC]|RTN)$/,'TB6 · $1')
    .replace(/^TB5 · Pedal \d (\+5 V|Signal|RTN)$/,'TB5 · $1')
    .replace(/^TB7 · (\d+) (\w+) (?:IN|OUT)$/,'TB7 · $2')
    .replace(/^TB12 · \d+ (\w+)$/,'TB12 · $1')
    .replace(/^TB8 · (GND|24V) · (.+)$/,'TB8 · $1 ($2)')
    .replace(/^C(\d) · (.+?)(?: (?:13|14|21|22|X1|X2)\b.*)?$/,'C$1 · $2');
 return s;
}
function wireLabel(k){
 if(WIRE_SPECIAL[k])return WIRE_SPECIAL[k];
 const tag=k.slice(k.indexOf(':')+1);
 if(k.startsWith('sheath:'))return WIRE_SPECIAL[k]||'Multi-core cable';
 if(WIRE_SPECIAL[tag])return WIRE_SPECIAL[tag];
 if(typeof wireTags==='function'&&typeof terminals!=='undefined'){
  const tags=new Set(wireTags(tag));
  const raw=terminals.filter(t=>!t.blank&&t.refs?.some(r=>tags.has(r.tag)));
  // Prefer physical device/TB/PLC/C1..C7 terminals over virtual Controls/Indicators duplicates.
  const phys=raw.filter(t=>t.section!=='Controls'&&t.section!=='Indicators');
  const pool=phys.length>=2?phys:raw;
  const ends=[];
  for(const t of pool){
   const cur=(typeof target==='function'&&!t.group)?(target(t)?.title||t.title):t.title;
   const lbl=shortWireEnd(cur);
   if(lbl&&!ends.includes(lbl))ends.push(lbl);
  }
  if(ends.length>=2){
   const d0=ends[0].split(' · ')[0],d1=ends[1].split(' · ')[0];
   if(d0===d1&&/^TB2$/.test(d0))return ends[0]+' jumper';
   return ends[0]+' ↔ '+ends[1];
  }
  if(ends.length===1)return raw.length>=2&&/^TB2\b/.test(ends[0])?ends[0]+' jumper':ends[0]+' wire';
 }
 return 'Wire';
}
function hoverAt(x,y){
 const k=pick(x,y),edge=edgeAt(k,x,y),pKey=!k&&!edge?pouchPart(x,y):'';
 cv.style.cursor=k?(arrange?'move':'pointer'):pKey?'pointer':'grab';
 Object.assign($('tip').style,{display:k||pKey?'block':'none',top:Math.max(1,y-41)+'px'});
 if(k)$('tip').textContent=trUi(fmtUi(arrange?'Drag to move':wireKey(k)?wireLabel(k):k.startsWith('dev:')?DEVICES[k.slice(4)].name:k.startsWith('duct:')?ductLidTip(+k.slice(5)):k==='cartridge'?(wiring.fuseOut?'Install fuse':'Remove fuse'):k.startsWith('slot:')?slotTip(sockets.find(t=>t.id===k.slice(5))):k.startsWith('cover:')?coverById[k.slice(6)].title+' - Cover':k.startsWith('plug:')?sockets.find(t=>t.id===k.slice(5)).title:captions[k]+(k==='pedal'?' · Drag ↓/↑':k==='brake'?(isAnBrkMode()?' · Drag ↓/↑':' · Hold'):k==='turn'?' · Click side / drag':'')));
 else if(pKey)$('tip').textContent=window._evPouch.name(pKey)+(pouchOp===pKey?' · '+trUi('Hands-on view','pouch'):'');
 else showSlot(x,y);
 if(k||pKey)$('tip').style.left=Math.max(0,Math.min(W-$('tip').offsetWidth-4,x+12))+'px';
 setEdge(edge||pKey);hoverMark(k?.startsWith('slot:')?k:null);
}
cv.onpointerdown=e=>{
 pendingHover=null;
 const [ex,ey]=cvXY(e);
 const caught=!!glide;flight=null;homeDue='';zoomGo=glide=null;clearCamSmooth();ring.hidden=true;
 touchAim=e.pointerType!=='mouse';setEdge(null);
 wakeSound();capture(cv,e.pointerId);
 if(e.pointerType!=='mouse'&&!arrange&&!showPins&&pick(ex,ey,true)==='brake'){
  if(isAnBrkMode()&&typeof brakeStart==='function'){
   if(brakeStart(e))anBrkPanelLatch=false;
   return
  }
  brakeHoldStart(e.pointerId);return;
 }
 pointers.set(e.pointerId,[ex,ey]);$('tip').style.display='none';
 if(pointers.size>1){dropCarried();cancelWireDrag(true);if(footInput?.owner===cv){footInput=null;releaseGas()}if(typeof stopBrake==='function'&&drag?.analogBrake)stopBrake();freeDevices('cv');mouseBrakeEnd();drag=null;beginPair();return}
 let rawTurn=e.button!==0||e.shiftKey,k=rawTurn?null:pick(ex,ey,touchAim);
 let turn=rawTurn||(orbitMode&&!arrange&&!showPins&&(!k||!['pedal','brake','dial','turn','light'].includes(k)&&!k.startsWith('slot:')));
 cv.style.cursor=turn?'move':k?'pointer':'grabbing';
 if(touchAim&&!turn){const ek=edgeAt(k,ex,ey);setEdge(ek||(!k?pouchPart(ex,ey):''),true)}
 if(k==='pedal'&&!arrange&&!showPins)gasStart(e);
 if(k==='brake'&&!arrange&&!showPins&&isAnBrkMode()&&typeof brakeStart==='function'){if(!brakeStart(e)){finishPointer(e.pointerId);return}anBrkPanelLatch=false}
 drag={k,x:ex,y:ey,a:yaw,b:tilt,turn,focus:focus.clone(),period:ev.flasher.periodMs,pct:ev.hw.pedalPct,orig:motion[k]?.pos.clone(),moved:false,slop:touchAim?10:4,rebase:touchAim,quiet:caught&&!k,trail:[],analogBrake:k==='brake'&&!arrange&&!showPins&&isAnBrkMode()&&typeof brakeStart==='function'};
 clearTimeout(grabTimer);
 if(!turn&&!showPins){
  if(arrange&&k&&motion[k])grab(drag,k);
 }
 if(!arrange&&!showPins){
  holdDevice(k,'cv');
  // A pushbutton makes contact on the way down, exactly like its key. Letting go only releases it.
  if(e.pointerType==='mouse'&&PUSH.includes(k)){act(k);pressed[k]=Infinity;drag.fired=true}
  // The 3D limit switch is spring-return momentary; in Analog mode brakeStart/Move/End handles 0..100%.
  if(k==='brake'&&e.pointerType==='mouse'&&!isAnBrkMode()){mouseBrake={id:e.pointerId};if(!ev.hw.brakeSw)act('brake')}
 }
};
const canvasBrake=e=>brakeInput?.owner===cv&&brakeInput.id===e.pointerId;
cv.onpointermove=e=>{
 if(canvasBrake(e)){brakeMove(e);update();return}
 if(brakeTouch.has(e.pointerId))return;
 const [x,y]=cvXY(e);
 if(pointers.has(e.pointerId))pointers.set(e.pointerId,[x,y]);
 if(pointers.size>=2){if(pinch)pinch.pending=true;return}
 if(!drag){
  pendingHover={x,y};
  if(!hoverFrame)hoverFrame=requestAnimationFrame(flushHover);
  return
 }
 const a=drag;let dx=x-a.x,dy=y-a.y;
 if(a.analogBrake)return;
 if(mouseBrake?.id===e.pointerId)return;
 if(a.grabbed){if(Math.hypot(dx,dy)>2)a.moved=true;if(a.moved)carryTo(a,dx,dy);return}
 if(!a.moved){
  if(Math.hypot(dx,dy)<a.slop)return;clearTimeout(grabTimer);a.moved=true;setEdge(null);freeDevices('cv');
  // Fingers wobble: start the motion from where it was recognised so the view does not jump.
  if(a.rebase&&!a.k){a.x=x;a.y=y;dx=dy=0}
 }
 if(a.k==='dial'){setPeriod(a.period+(dx-dy)*6);return}if(a.k?.startsWith('slot:')){slotDragOver(a.k.slice(5),x,y);return}
 if(!arrange&&(a.k==='turn'||a.k==='light')){a.twist??=0;const n=Math.trunc(dx/TWIST);if(n!==a.twist){knobStep(a.k,Math.sign(n-a.twist));a.twist=n}return}
 if(a.turn){
  if(!touchAim&&!calm.matches){
   aimCamSmooth({yaw:a.a+dx*.005,tilt:clamp(a.b-dy*.005,.015,1.37)});
  }else{orbit(dx,dy,a.a,a.b);updateCam()}
 }else if(a.k==='pedal'){gasMove(e);return}
 else{
  const goalF=a.focus.clone().sub(deltaWorld(dx,dy));
  goalF.x=clamp(goalF.x,-1180,1920);goalF.y=clamp(goalF.y,-1450,560);
  if(!touchAim&&!calm.matches){
   aimCamSmooth({focus:goalF});
  }else{focus.copy(goalF);updateCam()}
 }
 camByHand();a.kind=a.turn?'orbit':'pan';
 const now=performance.now();a.trail.push([now,x,y]);while(a.trail.length>2&&now-a.trail[0][0]>110)a.trail.shift();
};
cv.onpointerup=e=>{
 if(canvasBrake(e)){
  brakeEnd(e,false);
  if(pointers.has(e.pointerId)){drag=null;cv.style.cursor='grab';finishPointer(e.pointerId)}
  update();return
 }
 if(e.pointerType!=='mouse'&&!pointers.has(e.pointerId)&&!brakeTouch.has(e.pointerId))return;
 const [ex,ey]=cvXY(e);
 clearTimeout(grabTimer);
 if(drag?.grabbed){putDown(drag);drag=null;cv.style.cursor='grab';finishPointer(e.pointerId);return}

 if(brakeTouch.has(e.pointerId))return brakeHoldEnd(e.pointerId);
 freeDevices('cv');
 if(mouseBrake?.id===e.pointerId){mouseBrakeEnd();drag=null;cv.style.cursor='grab';finishPointer(e.pointerId);return}
 if(drag?.k?.startsWith('slot:')&&drag.moved){slotDrop(drag.k.slice(5),ex,ey);drag=null;cv.style.cursor='grab';finishPointer(e.pointerId);return}
 if(drag&&!drag.moved&&!drag.k&&!drag.turn&&!drag.quiet&&!arrange&&!showPins&&e.pointerType!=='mouse'&&pointers.size<=1&&emptyAt(ex,ey)){const t=performance.now(),q=lastTap;lastTap={t,x:ex,y:ey};if(q&&t-q.t<340&&Math.hypot(q.x-ex,q.y-ey)<32){lastTap=null;overview();drag=null;finishPointer(e.pointerId);return}}
 if(footInput?.id===e.pointerId){gasEnd(e);drag=null}
 if(drag&&drag.moved&&drag.kind&&pointers.size<=1)startGlide(drag);
 if(drag&&!arrange&&!drag.moved&&!drag.quiet){
  if(showPins){let t=nearestPin(ex,ey);if(t){selected=t;showPins=false;dirty=true;placeMarker();showTerminals(t)}else guide('Zoom in to pick a terminal.')}
  else if(drag.k==='turn')knobClick('turn',ex-screen('turn')[0]);
  else{
   // With a wire in hand, a click on another wire's conductor loosens that one too; a screw or bay still connects.
   const other=!drag.turn&&!drag.fired&&lead&&isOpen(lead)&&(!drag.k||wireKey(drag.k)||drag.k.startsWith('slot:'))?wireBodyAt(ex,ey):null;
   if(other&&other!==lead){wakeSound();lead=null;pickUp(target(other));frameRow(lead)}
   else if(drag.k&&!wireKey(drag.k)){if(!drag.fired)act(drag.k)}
   else if(!drag.turn&&(e.pointerType!=='mouse'||e.button===0)&&!e.shiftKey&&!wireAt(ex,ey)&&pouchPart(ex,ey))openPouch(pouchPart(ex,ey));
   else if(!drag.turn){
    if(pouchOp&&!other&&!wireBodyAt(ex,ey))finishPouch();
    else if(op&&!other&&!wireBodyAt(ex,ey)&&deviceAt(ex,ey)!==op)finishDevice();
    else if(op&&editing&&!lead&&!other&&deviceAt(ex,ey)===op)wiringView(editing,ex,ey);
    else showSlot(ex,ey)
   }
  }
 }
 drag=null;cv.style.cursor='grab';finishPointer(e.pointerId)
};
const dropCarried=()=>{clearTimeout(grabTimer);if(drag?.grabbed){putDown(drag);drag=null}};
cv.onlostpointercapture=cv.onpointercancel=e=>{
 if(canvasBrake(e))brakeEnd(e,false);
 if(brakeTouch.has(e.pointerId))return brakeHoldEnd(e.pointerId);
 // Normal pointerup also emits lostpointercapture. Leave any other finger's drag alone.
 if(!pointers.has(e.pointerId)&&mouseBrake?.id!==e.pointerId&&footInput?.id!==e.pointerId)return;
 dropCarried();cancelWireDrag(true);freeDevices('cv');mouseBrakeEnd();gasEnd(e);drag=null;finishPointer(e.pointerId)
};
cv.onpointerleave=()=>{pendingHover=null;$('tip').style.display='none';hoverMark(null);if(!touchAim)setEdge(null)};
cv.oncontextmenu=e=>e.preventDefault();cv.addEventListener('mousedown',e=>{if(e.button===1)e.preventDefault()});cv.addEventListener('auxclick',e=>e.preventDefault());cv.addEventListener('wheel',e=>{e.preventDefault();
 // Line / page deltas and trackpad pinch (ctrlKey) are scaled to the same feel as a wheel notch.
 const inv=typeof EV_PREFS==='object'&&EV_PREFS&&EV_PREFS.invertZoom?-1:1;
 const d=inv*e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?400:1)*(e.ctrlKey?6:1);
 zoomBy(Math.exp(-clamp(d,-220,220)*.0015),e.offsetX,e.offsetY)},{passive:false});
function syncOrbitBtn(){
 const b=$('orbitBtn');if(!b)return;
 b.classList.toggle('active',orbitMode);b.classList.toggle('chosen',orbitMode);
 b.setAttribute('aria-pressed',String(orbitMode));
 const label=trUi(orbitMode?'Rotate':'Pan');
 const txt=[...b.childNodes].find(n=>n.nodeType===3);
 if(txt)txt.nodeValue=label;else b.append(document.createTextNode(label));
 b.title=trUi(orbitMode?'Drag mode: Rotate · click for Pan':'Drag mode: Pan · click for Rotate');
 const hint=document.querySelector('.foot .mHint');
 if(hint){hint.title=trUi(orbitMode?'Left drag to rotate':'Left drag to pan');const em=hint.querySelector('em');if(em)em.textContent=label}
}
window._evSyncDrag=()=>{
 if(typeof EV_PREFS!=='object'||!EV_PREFS)return;
 const want=EV_PREFS.defaultDrag==='orbit';
 if(orbitMode!==want){orbitMode=want;syncOrbitBtn()}
};
if($('orbitBtn'))$('orbitBtn').onclick=()=>{
 dropCarried();orbitMode=!orbitMode;
 if(typeof EV_PREFS==='object'&&EV_PREFS){EV_PREFS.defaultDrag=orbitMode?'orbit':'pan';try{localStorage.setItem('evDefaultDrag',EV_PREFS.defaultDrag)}catch{}}
 if(orbitMode&&arrange){arrange=false;$('move').classList.remove('active');$('move').textContent=trUi('Move parts')}
 syncOrbitBtn();setEdge(null);warn(orbitMode?'Drag to turn the view.':'Drag to slide the view.')
};
$('move').onclick=()=>{dropCarried();arrange=!arrange;if(arrange&&orbitMode){orbitMode=false;syncOrbitBtn()}$('move').classList.toggle('active',arrange);$('move').textContent=trUi(arrange?'Done':'Move parts');setEdge(null);warn(arrange?'Drag a part to move it off the panel.':'You can operate the controls again.')};
function dialog(title,html){
 const m=$('modal');
 window._evCleanupModal?.();
 m.classList.remove('catalogModal','guideModal','settingsModal','terminalModal');
 m.querySelectorAll(':scope > .spread :is(.catNav,.catHdrPdf,.gdTabs,.tpHdrCtrl)').forEach(n=>n.remove());
 releaseDevices();
 if(down.has('accelerator')||footInput||(ev.hw.pedalPct>0&&!(typeof pcFineHold==='function'&&pcFineHold())))stopGas();
 showFine(false);
 $('title').textContent=trUi(title);
 const body=$('body');body.innerHTML=html;
 if(body.querySelector(':scope > .gdPane'))m.classList.add('guideModal');
 else if(body.querySelector(':scope > .stTabsWrap'))m.classList.add('settingsModal');
 else if(body.querySelector(':scope > .catShell'))m.classList.add('catalogModal');
 else if(body.querySelector(':scope > .tpShell'))m.classList.add('terminalModal');
 else if(typeof EV_I18N==='object'&&EV_I18N?.getLang()==='ko')EV_I18N.applyDom(m);
 m.showModal();m.scrollTop=0
}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
$('help').onclick=()=>dialog('Guide',`
<table class="guideTable">
<tr><th>Step</th><th>Device</th><th class="kcol">Key</th></tr>
<tr><td>1 · Power ON</td><td>Breaker</td><td class="kcol"><kbd>${esc(keyText(keys.breaker))}</kbd></td></tr>
<tr><td>2 · Start (N)</td><td>START</td><td class="kcol"><kbd>${esc(keyText(keys.start))}</kbd></td></tr>
<tr><td>3 · Shift D / R</td><td>Mouse: click Brake, then D / R<br>Touch: hold Brake and tap D / R</td><td class="kcol">Hold <kbd>${esc(keyText(keys.brake))}</kbd> + <kbd>${esc(keyText(keys.D))}</kbd>/<kbd>${esc(keyText(keys.R))}</kbd></td></tr>
<tr><td>4 · Drive</td><td>Release Brake (mouse: click it again)<br>then Throttle</td><td class="kcol"><kbd>${esc(keyText(keys.accelerator))}</kbd> + <kbd>${esc(keyText(keys.pedalUp))}</kbd>/<kbd>${esc(keyText(keys.pedalDown))}</kbd> or <kbd>Shift</kbd>/<kbd>Ctrl</kbd> (hold throttle first)</td></tr>
<tr><td>Neutral</td><td>N, any time after START</td><td class="kcol"><kbd>${esc(keyText(keys.N))}</kbd></td></tr>
<tr><td>Lights / Turn</td><td>Lights · Turn · Hazard</td><td class="kcol"><kbd>${esc(keyText(keys.light))}</kbd> · <kbd>${esc(keyText(keys.left))}</kbd>/<kbd>${esc(keyText(keys.center))}</kbd>/<kbd>${esc(keyText(keys.right))}</kbd> · <kbd>${esc(keyText(keys.hazard))}</kbd></td></tr>
</table>
<table class="guideTable">
<tr><th>Control</th><th>Action</th></tr>
<tr><td>View</td><td>Left drag: Pan · Right/Middle drag or Orbit toggle: Rotate · Wheel: Zoom · 2-finger: Drag/twist to rotate, pinch to zoom</td></tr>
<tr class="kcol"><td>View keys</td><td><kbd>←</kbd>/<kbd>→</kbd> Rotate · <kbd>-</kbd>/<kbd>=</kbd> Zoom · <kbd>0</kbd> Overview · <kbd>1</kbd>–<kbd>5</kbd> I/O, A, B, Drive, Battery</td></tr>
<tr><td>Move parts</td><td>Press Move parts, then drag a box, motor, pedal base or battery · Double-click: back in place</td></tr>
<tr><td>Selectors</td><td>Click the side to turn toward, or drag left / right</td></tr>
<tr><td>Terminals</td><td>Remove cover, tap to loosen, then drag to swap or drop in free space. Tap the center strip to close.</td></tr>
<tr><td>Fault test</td><td>48 V / Fuse short · Extra load (+A) · Replace fuse (Breaker OFF)</td></tr>
<tr><td>Flasher</td><td>Drag knob or open Flasher (300–1600 ms, default 805 ms)</td></tr>
</table>
<p class="guideNote">Right turn: P0002A → Turn relay 6 · Current / protection / RPM curves are educational approximations.</p>`);
init().catch(e=>{if(typeof window._evShowLoadError==='function')window._evShowLoadError(e);else{console.error(e);$('load').textContent='WebGL error: '+e.message}});

// Double-click (mouse) or double-tap (touch) on empty space returns to the overview.
let lastTap=null;
function emptyAt(x,y){return !pick(x,y)&&!partAt(x,y)&&!pouchPart(x,y)}
function overview(){if(editing)closeSockets();if(pouchOp)leavePouch();viewAt('all');warn('Overview')}
cv.addEventListener('dblclick',e=>{if(arrange){const k=bodyAt(e.offsetX,e.offsetY);if(k){aimBody(k,V());warn('The part is back in place.')}return}if(arrange||showPins||!emptyAt(e.offsetX,e.offsetY))return;e.preventDefault();overview()});
// Esc releases the wire in hand, then closes the terminal editor.
function modalBlocksKeys(){const m=$('modal');return (m.open&&m.dataset.closing!=='1')||!!window._evPouch?.shown}
addEventListener('keydown',e=>{
 if(e.code!=='Escape'||modalBlocksKeys()||(!editing&&!op&&!pouchOp&&!arrange&&!showPins))return;
 e.preventDefault();
 if(showPins){showPins=false;selected=null;dirty=true;placeMarker();labStatus()}
 else if(arrange)$('move').click();
 else if(dragFrom){cancelWireDrag(true);drag=null}else if(lead)releaseLead();else if(pouchOp)finishPouch();else finishDevice()
});

addEventListener('blur',()=>{if(dragFrom){cancelWireDrag(true);drag=null;pointers.clear();pinch=null}});

// ---- Camera feel: damped mouse drag, silky wheel zoom, weighted flick glide, view keys ----
// The first step is applied inside the input event, so neither adds latency.
let zoomGo=null,glide=null,camEase=null;
const calm=matchMedia('(prefers-reduced-motion:reduce)');
function clearCamSmooth(){camEase=null}
function aimCamSmooth(patch){
 const now=performance.now();
 if(!camEase)camEase={focus:focus.clone(),yaw,tilt,t:now-10};
 if(patch.focus)camEase.focus.copy(patch.focus);
 if(patch.yaw!==undefined)camEase.yaw=patch.yaw;
 if(patch.tilt!==undefined)camEase.tilt=patch.tilt;
 camSmoothStep(now)
}
function camSmoothStep(t){
 const g=camEase;if(!g)return;
 const dt=clamp(t-g.t,0,48);g.t=Math.max(g.t,t);
 // Crisp critically-damped tracking (tau=28ms): zero perceived lag, eliminates mouse DPI micro-steps
 const k=1-Math.exp(-Math.max(dt,6)/28);
 focus.lerp(g.focus,k);
 yaw+=(g.yaw-yaw)*k;
 tilt+=(g.tilt-tilt)*k;
 clampFocus();
 if(!drag&&focus.distanceToSquared(g.focus)<.01&&Math.abs(g.yaw-yaw)<1e-4&&Math.abs(g.tilt-tilt)<1e-4){
  focus.copy(g.focus);yaw=g.yaw;tilt=g.tilt;camEase=null
 }
 updateCam()
}
function clampFocus(){focus.x=clamp(focus.x,-1180,1920);focus.y=clamp(focus.y,-1450,560)}
// Zoom keeping the model point under (x,y) fixed on screen.
function zoomAt(z,x,y){const d=deltaWorld(x-W/2,y-H/2);zoom=z;updateCam();focus.add(d.sub(deltaWorld(x-W/2,y-H/2)));clampFocus();updateCam()}
function zoomBy(f,x,y){
 const goal=zoomLimit((zoomGo?zoomGo.goal:flight?flight.goal:zoom)*f),now=performance.now();
 flight=null;glide=null;clearCamSmooth();camByHand();
 const gm=typeof EV_PREFS==='object'&&EV_PREFS?EV_PREFS.camGlide:'smooth';
 if(calm.matches||gm==='instant'){zoomGo=null;return zoomAt(goal,x,y)}
 if(zoomGo){Object.assign(zoomGo,{goal,x,y});return}
 zoomGo={goal,x,y,t:now-14};zoomStep(now)
}
function zoomStep(t){
 const g=zoomGo,dt=clamp(t-g.t,0,50);g.t=Math.max(g.t,t);
 const tau=typeof EV_PREFS==='object'&&EV_PREFS?.camGlide==='fast'?42:84;
 let z=zoom*Math.pow(g.goal/zoom,1-Math.exp(-dt/tau));
 if(Math.abs(Math.log(g.goal/z))<.0006){z=g.goal;zoomGo=null}
 zoomAt(z,g.x,g.y)
}
function startGlide(a){
 const q=a.trail,now=performance.now();
 // A pointer that rested before release was placed, not flicked.
 const gm=typeof EV_PREFS==='object'&&EV_PREFS?EV_PREFS.camGlide:'smooth';
 if(calm.matches||gm==='instant'||q.length<2||now-q.at(-1)[0]>75)return;
 const dt=Math.max(16,q.at(-1)[0]-q[0][0]),vx=(q.at(-1)[1]-q[0][1])/dt,vy=(q.at(-1)[2]-q[0][2])/dt,v=Math.hypot(vx,vy);
 if(v<.08)return;
 clearCamSmooth();
 const k=Math.min(1,2.6/v)*(gm==='fast'?.55:1);glide={kind:a.kind,vx:vx*k,vy:vy*k,t:now}
}
function glideStep(t){
 const g=glide,dt=clamp(t-g.t,0,50);if(!dt)return;g.t=t;
 const tau=g.kind==='orbit'?172:154,f=Math.exp(-dt/tau),dx=g.vx*tau*(1-f),dy=g.vy*tau*(1-f);
 if(g.kind==='orbit')orbit(dx,dy);else{focus.sub(deltaWorld(dx,dy));clampFocus()}
 g.vx*=f;g.vy*=f;if(Math.hypot(g.vx,g.vy)<.006)glide=null;
 updateCam()
}
const VIEW_KEYS={Digit1:'io',Digit2:'A',Digit3:'B',Digit4:'drive',Digit5:'bat'};
addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||keySet||modalBlocksKeys()||keyOf(e.code)||e.target.matches?.('input,textarea,select'))return;
 const c=e.code;
 if(c==='ArrowLeft'||c==='ArrowRight'){
  const to=(flight?flight.yawTo??yaw:yaw)+(c==='ArrowLeft'?-.26:.26);zoomGo=glide=null;clearCamSmooth();camByHand();
  flyTo(view,(flight?flight.center:focus).clone(),flight?flight.goal:zoom,to,flight?flight.angle:tilt,false,320)
 }else if(c==='Equal'||c==='NumpadAdd')zoomBy(1.3,W/2,H/2);
 else if(c==='Minus'||c==='NumpadSubtract')zoomBy(1/1.3,W/2,H/2);
 else if(c==='Digit0'||c==='Home')overview();
 else if(VIEW_KEYS[c])viewAt(VIEW_KEYS[c]);
 else return;
 e.preventDefault()
},true);

// ---- Pressed state while held: the 3D and panel pushbuttons stay down until let go ----
// Separate press (soundDown) and release (soundUp) clicks match real spring-return pushbuttons.
const PUSH=['start','D','N','R','hazard'],holds=new Map(),heldSound=new Set();
function holdDevice(k,src){
 if(!PUSH.includes(k))return;
 const fresh=!holds.has(k)||!holds.get(k).size;
 if(!holds.has(k))holds.set(k,new Set());holds.get(k).add(src);
 if(fresh){wakeSound();soundDown(k);heldSound.add(k)}
 pressed[k]=Infinity;$(k).classList.add('held');dirty=true
}
function freeDevices(src){
 for(const [k,set] of holds){
  if(!set.delete(src)||set.size)continue;
  holds.delete(k);soundUp(k);pressed[k]=performance.now()+70;$(k).classList.remove('held');dirty=true
 }
}
for(const k of PUSH){
 $(k).addEventListener('pointerdown',e=>{if(e.button===0||e.pointerType!=='mouse')holdDevice(k,'p'+e.pointerId)});
}
for(const type of ['pointerup','pointercancel'])addEventListener(type,e=>freeDevices('p'+e.pointerId),true);
addEventListener('keydown',e=>{if(!e.repeat&&e.defaultPrevented&&!keySet){const k=keyOf(e.code);if(k&&down.has(k))holdDevice(k,e.code)}},true);
addEventListener('keyup',e=>freeDevices(e.code),true);
addEventListener('blur',()=>{for(const set of [...holds.values()])for(const src of [...set])freeDevices(src);mouseBrakeEnd()});
let mouseBrake=null;
function mouseBrakeEnd(){
 const s=mouseBrake;if(!s)return;mouseBrake=null;
 if(ev.hw.brakeSw)act('brake')
}

// ---- Selectors: turn toward the side clicked, or drag; one detent at a time ----
const TWIST=22;
function knobStep(k,dir){
 if(k==='light'){if(ev.hw.lampSw!==dir>0)act('light');return true}
 const order=['L','OFF','R'],i=order.indexOf(ev.hw.turnPos),n=clamp(i+dir,0,2);
 if(n===i)return false;
 act(['left','center','right'][n]);return true
}
function knobClick(k,dx){const dir=dx<0?-1:1;if(!knobStep(k,dir))knobStep(k,-dir)}
{
 const el=$('turnKnob');let grab=null,skip=false;
 el.style.touchAction='none';
 el.onpointerdown=e=>{if(e.button!==0)return;skip=false;grab={id:e.pointerId,x:e.clientX,n:0};capture(el,e.pointerId);wakeSound()};
 el.onpointermove=e=>{if(grab?.id!==e.pointerId)return;const n=Math.trunc((e.clientX-grab.x)/TWIST);if(n!==grab.n){knobStep('turn',Math.sign(n-grab.n));grab.n=n;skip=true}};
 el.onpointerup=el.onpointercancel=()=>grab=null;
 el.onclick=e=>{
  if(skip){skip=false;return}
  if(!e.detail)return act('turn'); // keyboard activation keeps the old cycle
  const r=el.getBoundingClientRect();knobClick('turn',e.clientX-r.left-r.width/2)
 };
}

// ---- Hover: minimalist hairline ring with state-aware tint ----
const ring=document.createElement('div');ring.id='hoverRing';ring.hidden=true;stage.append(ring);
document.head.insertAdjacentHTML('beforeend','<style>#hoverRing{position:absolute;left:0;top:0;pointer-events:none;box-sizing:border-box;border:1px solid rgba(236,240,245,.72);border-radius:50%;box-shadow:0 0 0 1px rgba(10,12,15,.26),0 0 8px rgba(255,255,255,.12);transition:border-color .12s ease,box-shadow .12s ease;z-index:3}#hoverRing.target{border-color:rgba(255,255,255,.96);box-shadow:0 0 0 1px rgba(10,12,15,.30),0 0 11px rgba(255,255,255,.28)}#hoverRing.held{border-color:rgba(220,225,232,.85);box-shadow:0 0 0 1px rgba(10,12,15,.30),0 0 8px rgba(255,255,255,.16)}#hoverRing[hidden]{display:none}#termgrid .striprow.focused>button:first-child{outline:1.5px solid #d4d8e0;outline-offset:-1.5px}.guideTable td:first-child{white-space:nowrap}@media (pointer:coarse) and (max-width:700px){.guideTable .kcol{display:none}}#panel #gIn #brake.latched{outline:0}#panel #gIn .push.held{transform:scale(.97)}#panel #gIn .devs button.push.held::after{transform:translateY(1px) scale(.96);box-shadow:inset 0 3px 5px #0009}</style>');
let ringView='';
const viewSign=()=>[px,yaw,tilt,focus.x,focus.y].join();
function hoverMark(k){
 let at=null,r=0;
 if(k?.startsWith('slot:')){
  const t=sockets.find(s=>s.id===k.slice(5));
  if(typeof setHoverSlot==='function')setHoverSlot(t);
  ring.hidden=true;return;
 }
 if(typeof setHoverSlot==='function')setHoverSlot(null);
 if(k?.startsWith('plug:')){
  const [a,b,c]=sockets.find(s=>s.id===k.slice(5)).at;at=project(V(a,-b,c));r=clamp(px*5.2,7,18)
 }else if(k&&['breaker','start','D','N','R','light','turn','hazard','dial'].includes(k)){at=screen(k);r=clamp(px*18,9,86)}
 ring.hidden=!at;if(!at)return;
 ringView=viewSign();
 Object.assign(ring.style,{width:2*r+'px',height:2*r+'px',transform:'translate('+(at[0]-r)+'px,'+(at[1]-r)+'px)'})
}
function hideStaleRing(){if(!ring.hidden&&ringView!==viewSign())ring.hidden=true}
// Clickable PLC I/O rows and actionable #why status guide
$('ioList')?.addEventListener('click',e=>{const row=e.target.closest('.io[data-fk]');if(row)focusPart(row.dataset.fk)});
$('why')?.addEventListener('click',()=>{
 if(danger){dropDanger();return}
 const t=($('why').dataset.rawWhy||$('why').textContent||'').toLowerCase().replace(/\u00a0/g,' '),at=!wiring.trip&&!wiring.blown&&ev.circuit?.diag&&ev.circuit.diagAt,dv=at&&DEVICES[ownerOf('slot:'+target(at).id)];
 if(dv)return focusPart(dv.tag);
 if(ev.circuit?.bat?.short.length)focusPart('tb1');
 else if(wiring.trip)focusPart('breaker');
 else if(t.includes('fuse'))focusPart('f1');
 else if(t.includes('breaker'))focusPart('breaker');
 else if(t.includes('battery'))focusPart('bat1');
 else if(t.includes('24 v'))focusPart('bus');
 else if(t.includes('contactor'))focusPart('mc');
 else if(t.includes('controller'))focusPart('ctrl');
 else if(t.includes('brake'))focusPart('brake');
 else if(t.includes('start'))focusPart('start');
 else if(t.includes('pedal'))focusPart('pedal');
});

// ---- Brake wording follows the input in use: a mouse latches by clicking, fingers hold ----
let inputKind=matchMedia('(pointer:coarse)').matches?'touch':'mouse';
addEventListener('pointerdown',e=>inputKind=e.pointerType==='mouse'?'mouse':'touch',true);
addEventListener('keydown',()=>inputKind='key',true);
function brakeHow(k){return inputKind==='touch'?'Hold the brake and tap '+k:inputKind==='key'?'Hold '+keyText(keys.brake)+' and press '+k:'Click the brake, then '+k}
function brakeOff(){return 'Brake ON · '+(inputKind==='touch'?'lift finger to release':inputKind==='key'?(brakeHold?'release ':'press ')+keyText(keys.brake):'click Brake to release')}
function brakeState(h){
 // A brake left on by a click stays marked on the pedal and its label (preserving #brkVal child in analog mode).
 const isAn=isAnBrkMode();
 const on=isAn?(h.brakePct>10||anBrkPanelLatch):h.brakeSw,el=$('brake');
 el.classList.toggle('latched',isAn?anBrkPanelLatch:on);
 el.classList.toggle('active',on);
 const sp=el.nextElementSibling;
 if(sp){
  const txt=trUi(isAn?(anBrkPanelLatch?'Brake ON':'Brake'):(on?'Brake ON':'Brake'));
  if(sp.firstChild&&sp.firstChild.nodeType===3){if(sp.firstChild.nodeValue!==txt)sp.firstChild.nodeValue=txt}
  else setText2(sp,txt);
 }
}
function setText2(el,v){const s=trUi(v);if(el.textContent!==s)el.textContent=s}
if(typeof EV_I18N==='object'&&EV_I18N?.onChange)EV_I18N.onChange(()=>{
 koUndo();
 for(const el of document.querySelectorAll('[data-lamp],[data-sig]')){el._koAria='';if(el.dataset.lamp)delete el.dataset.lit;else el.dataset.state=''}
 if(pouchOp)pouchDock();
 else if($('socketDock')&&!$('socketDock').hidden)koDom($('socketDock'));
 syncOrbitBtn();
 if(typeof syncLidButton==='function')syncLidButton();
 if($('move'))$('move').textContent=trUi(arrange?'Done':'Move parts');
 if($('tags'))$('tags').textContent=trUi(labels?'Labels ON':'Labels OFF');
 if($('sound'))$('sound').title=trUi(sound?'Mute':'Unmute');
 if(typeof update==='function')update();
});
