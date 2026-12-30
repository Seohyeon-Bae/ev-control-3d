// The PLC runs a ladder program that can be opened, changed and written back while the panel works.
const PLC_KEY='evPlcProgram';
const PLC_NAMES={P00000:'Start',P00001:'D',P00002:'N',P00003:'R',P00004:'Brake',P00005:'Unused',P00006:'Headlights',P00007:'Turn left',P00008:'Turn right',P00009:'Hazard',
 P00020:'Power lamp',P00021:'Start lamp · SSR',P00022:'D lamp · FWD',P00023:'N lamp',P00024:'R lamp · REV',P00025:'Contactor',P00026:'Brake lamp · BRK',P00027:'Unused',P00028:'Headlights',P00029:'Turn left relay',P0002A:'Turn right relay',
 M00000:'Started',M00001:'D selected',M00002:'N selected',M00003:'R selected',M00004:'Brake',C0000:'Start toggle',C0001:'Hazard toggle'};
// Korean names and rung comments for the display. The program itself keeps its own text.
const PLC_KO={'Start':'START','Brake':'브레이크','Unused':'미사용','Headlights':'전조등','Turn left':'좌측 방향지시등','Turn right':'우측 방향지시등','Hazard':'비상등',
 'Power lamp':'전원 램프','Start lamp · SSR':'START 램프 · SSR','D lamp · FWD':'D 램프 · FWD','N lamp':'N 램프','R lamp · REV':'R 램프 · REV','Contactor':'MC 접촉기','Brake lamp · BRK':'브레이크등 · BRK',
 'Turn left relay':'좌측 방향 릴레이','Turn right relay':'우측 방향 릴레이','Started':'기동 상태','D selected':'D 선택됨','N selected':'N 선택됨','R selected':'R 선택됨','Start toggle':'START 토글','Hazard toggle':'비상등 토글'};
const PLC_NOTES_KO=['전원·기동: PLC 운전 중 전원 램프 점등','전원·기동: START를 누를 때마다 C0000 반전','전원·기동: C0000을 기동 상태로 사용','전원·기동: 기동 상태에 따라 컨트롤러 전원 투입',
 '추가 인터록: 기동 전에는 기어 메모리를 모두 해제','전원·기동: 기동하면 N 선택','제어: 브레이크를 밟고 있을 때만 D 선택','제어: 기동 중에는 언제든 N 선택','제어: 브레이크를 밟고 있을 때만 R 선택',
 '제어: D 램프와 전진 지령','제어: N 램프','제어: R 램프와 후진 지령','제어: 브레이크등과 브레이크 메모리','변경: 기동 상태에서 D 또는 R이고 브레이크를 뗐을 때만 MC 투입','경적 출력 (경적 입력은 없음)',
 '전조등','좌측 방향지시등 또는 비상등. C0001은 비상등 렁에서 바뀌기 전 값을 읽음','우측 방향지시등 또는 비상등','비상등 버튼을 누를 때마다 C0001 반전. 방향지시등 출력은 한 스캔 뒤에 반영'];
const plcKo=()=>typeof EV_I18N==='object'&&!!EV_I18N&&EV_I18N.getLang?.()==='ko',plcL=(ko,en)=>plcKo()?ko:en;
const plcName=s=>plcKo()&&PLC_KO[s]||s;
const PLC_NOTES_EN={0:'Power and start: power lamp on while PLC runs.',3:'Power and start: controller supply on start.',4:'Interlock: clear gear memory until started.',6:'Control: D needs the brake pressed.',8:'Control: R needs the brake pressed.',13:'Changed: MC needs start, D or R, brake off.',16:'Left or hazard. Reads C0001 before update.',18:'Hazard toggles C0001. Lamps lag one scan.'};
const plcNote=s=>{const i=LadderCore.ORIGINAL.rungs.findIndex(r=>r.comment===s);return i>=0&&(plcKo()?PLC_NOTES_KO:PLC_NOTES_EN)[i]||s};
const ladder={program:LadderCore.ORIGINAL,state:LadderCore.createState(),image:null,trace:null};
try{const saved=localStorage.getItem(PLC_KEY);if(saved){const r=LadderCore.parse(saved);if(r.ok)ladder.program=r.program}}catch{}
const PLC_BITS=[...Array.from({length:11},(_,i)=>'P0002'+i.toString(16).toUpperCase()),'M00001','M00002','M00003','M00004'];
// One scan. Inputs come through the wiring as it is now; outputs go to the fields the rest of the model reads.
ev.stepScan=function(dtMs=0){
 const h=this.hw,c=this.circuit;h.hornBtn=false;
 if(!h.breakerA2||c?.ctrl===false){
  for(const k of Object.keys(this.pendingPulses))h[k]=false;
  this.pendingPulses={};this.plc=this._createClearedPLC();ladder.trace=null;this._evaluateCircuitAndDerivatives();return
 }
 // Losing the supply replaces the memory image, and the ladder starts from nothing with it.
 if(this.plc!==ladder.image){ladder.image=this.plc;ladder.state=LadderCore.createState()}
 const p=this.plc;this.scanCount++;p.run=p.F00000=true;
 const raw=[h.startBtn,h.dBtn,h.nBtn,h.rBtn,{nc:!h.brakeSw,on:true,off:false}[ev.circuit?.brakeContact]??h.brakeSw,false,h.lampSw,h.turnPos==='L',h.turnPos==='R',h.emergBtn].map(Boolean);
 const g=raw.slice();
 if(!c?.plcInRemap&&c?.gearMap)c.gearMap.forEach((j,i)=>{if(j>=0)g[j+1]=raw[i+1]});
 const ok=c?.inSrcOk||c?.inMask;
 const x=c?.plcInRemap?c.plcInRemap.map(src=>src>=0&&ok[src]&&g[src]):g.map((v,i)=>v&&(!c||!!c.inMask[i]));
 const inputs={};x.forEach((v,i)=>{inputs['P0000'+i]=p['P0000'+i]=v});
 const hazard=p.C0001;
 ladder.trace=LadderCore.scan(ladder.program,ladder.state,inputs,dtMs);
 const {bits,c:cnt}=ladder.state;
 for(const a of PLC_BITS)p[a]=!!bits[a];
 // The machine counts as started while the controller supply is commanded, whichever memory bit a program uses for it.
 p.M00000=p.P00021;
 // In Controller Brake mode with the stock PLC program, keep P00025 (MC) closed in D/R regardless of brake press
 // so braking and standstill inhibit are handled by the controller without clunking MC open/closed.
 if(this.specs?.brakeAction==='regen'&&plcLogicSame()&&p.M00000&&(p.M00001||p.M00003)){
  p.P00025=true;bits.P00025=true;
  const mc=ladder.program.rungs[13];
  ladder.trace.rung[mc.id]=ladder.trace.out[mc.out[0].id]=true;
 }
 for(const a of ['C0000','C0001']){p[a]=!!cnt[a]?.on;p[a+'_cv']=cnt[a]?.v||0}
 p.c1ChangedThisScan=hazard!==p.C0001;
 for(const k of Object.keys(this.pendingPulses))if(--this.pendingPulses[k]<=0){delete this.pendingPulses[k];h[k]=false}
 this._evaluateCircuitAndDerivatives()
};
const plcLogicKey=p=>JSON.stringify(p.rungs,(k,v)=>k==='comment'||k==='id'?undefined:v);
const stockLogic=plcLogicKey(LadderCore.ORIGINAL);
function plcLogicSame(){return ladder.program===LadderCore.ORIGINAL||plcLogicKey(ladder.program)===stockLogic}
const plcChanged=()=>JSON.stringify(ladder.program.rungs)!==JSON.stringify(LadderCore.ORIGINAL.rungs);
function writePlc(q){
 const bad=LadderCore.validate(q).find(i=>i.level==='error');if(bad)return {ok:false,message:bad.message};
 ladder.program=LadderCore.clone(q);ladder.state=LadderCore.createState();ladder.trace=null;
 let kept=true;try{plcChanged()?localStorage.setItem(PLC_KEY,LadderCore.serialize(ladder.program)):localStorage.removeItem(PLC_KEY)}catch{kept=false}
 // The PLC stops for the download and starts again from cleared memory.
 ev.plc=ev._createClearedPLC();ev.stepScan();showPlcState();dirty=true;
 return {ok:true,message:(ev.plc.run?plcL('PLC에 썼습니다 — 실행 중','Program written — PLC running.'):ev.hw.breakerA2?plcL('PLC에 썼습니다 — 24 V 전원 없음','Program written — no 24 V supply.'):plcL('PLC에 썼습니다 — 차단기를 올리면 실행','Program written — runs when breaker is ON.'))+(kept?'':plcL(' (새로고침하면 사라집니다)',' (Not saved across reloads.)'))}
}
const plcButton=$('plcProgram');
function showPlcState(){const on=plcChanged();plcButton.classList.toggle('changed',on);plcButton.title=on?plcL('PLC 프로그램 (수정됨)','PLC Program (modified)'):plcL('PLC 프로그램','PLC Program');plcButton.setAttribute('aria-label',plcButton.title)}
plcButton.onclick=()=>{
 if(typeof stopGas==='function')stopGas();
 if(typeof showFine==='function')showFine(false);
 for(const k of [...down])try{ev.releaseButton?.(k)}catch{}
 LadderEdit.open({program:ladder.program,original:LadderCore.ORIGINAL,symbols:PLC_NAMES,name:plcName,note:plcNote,live:()=>({trace:ladder.trace,state:ladder.state,running:!!ev.plc.run}),onWrite:q=>{
  if((ev.plc.P00021||Math.abs(ev.motor.rpm)>10)&&!confirm(plcL('시스템이 동작 중입니다. PLC에 쓰면 PLC가 재시작되며 START와 기어가 초기화됩니다. 계속할까요?','System is active. Writing will restart the PLC and clear Start and gear. Continue?')))return {ok:false,cancelled:true,message:plcL('PLC 쓰기를 취소했습니다.','Write cancelled.')};
  return writePlc(q);
 },onClose:()=>{dirty=true;plcButton.focus({preventScroll:true})}})
};
showPlcState();
if(typeof EV_I18N==='object'&&EV_I18N)EV_I18N.onChange?.(showPlcState);
