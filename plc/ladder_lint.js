/* What a changed program means for the real machine. It plays short operating stories on ORIGINAL and on
   the program with the same inputs and compares what the outputs do. It never compares program text. */
const LadderLint=(()=>{
  'use strict';
  const core=()=>typeof LadderCore!=='undefined'?LadderCore:require('./ladder_core.js');

  const IN={start:'P00000',d:'P00001',n:'P00002',r:'P00003',brake:'P00004',lights:'P00006',left:'P00007',right:'P00008',hazard:'P00009'};
  const PWR='P00020',SSR='P00021',D='P00022',N='P00023',R='P00024',MC='P00025',BRK='P00026',LIGHTS='P00028',LEFT='P00029',RIGHT='P0002A';
  const UNWIRED=['P00027','P0002B','P0002C','P0002D','P0002E','P0002F'];

  /* ---- stories ---- */
  // A press is 0.3 s, a hold about 9 s. Fine steps first, so that a delay of 0.1 s is seen.
  const SHORT=[10,20,20,20,20,100,100];
  const LONG=[10,20,20,20,20,100,100,100,100,100,500,500,500,2000,2000,2000,2000];
  const SETTLE=4;   // first sample that is judged, 80 ms after the inputs changed; this allows for scan order

  const hold=(keys,tag)=>[{keys:keys?keys.split(' '):[],tag:tag||'',dts:LONG,long:true}];
  // What is already held (the brake, a switch) is down before the button is pressed, as with a real driver.
  const press=(key,held,tag)=>{
    const step=keys=>({keys:keys.split(' '),tag:tag||'',dts:SHORT,long:false});
    return [...(held?[step(held)]:[]),step((key+' '+(held||'')).trim()),...hold(held,tag)];
  };
  const OFF=[{off:true}];
  const story=(...parts)=>parts.flat();

  const STORIES=[
    story(hold(),hold('brake'),hold(),press('d','','nobrake'),press('r','','nobrake'),press('n'),press('d','brake'),
      hold('lights'),hold(),hold('left'),hold('right'),hold(),press('hazard'),press('hazard','','hazardoff'),hold()),
    story(press('start'),press('d','','nobrake'),press('r','','nobrake'),press('d','brake'),hold(),hold('brake'),hold(),
      press('n'),press('r','brake'),hold(),press('d','','nobrake'),press('d','brake'),press('r','brake'),hold(),press('n','brake'),hold('brake'),hold()),
    story(press('start'),press('d','brake'),hold(),press('start'),hold(),hold('brake'),press('d','brake'),press('r'),
      press('start','','restart'),hold('','restart'),hold('brake','restart'),hold('','restart')),
    story(press('start','brake'),press('r','brake'),hold(),press('start','brake'),hold(),press('start','','restart'),hold('','restart')),
    story(press('start'),press('d r','brake','two'),hold('','two'),hold('brake','two')),
    story(press('start'),press('d n','','two'),press('r n','brake','two'),press('start d','brake','two'),hold('','two')),
    story(press('start'),press('d','brake'),hold('lights'),hold('lights left'),hold('lights right'),press('hazard','lights'),
      hold('lights left'),press('hazard','lights','hazardoff'),hold()),
    story(press('start'),press('d','brake'),hold(),OFF,hold(),hold('brake'),press('d','brake'),press('r'),press('start'),hold()),
    story(press('start'),press('r','brake'),hold('lights'),OFF,hold('lights brake'),hold('lights'))
  ];

  /* Runs one story and returns one sample for each scan. */
  function play(C,program,steps){
    let state=C.createState(),afterLoss=false;
    const samples=[];
    for(const step of steps){
      if(step.off){state=C.createState();afterLoss=true;samples.push(null);continue}
      const inputs={};
      for(const k of step.keys)inputs[IN[k]]=true;
      if(inputs[IN.start])afterLoss=false;
      for(let i=0;i<step.dts.length;i++){
        C.scan(program,state,inputs,step.dts[i]);
        const q={};
        for(let b=0;b<16;b++){const a='P0002'+b.toString(16).toUpperCase();q[a]=state.bits[a]===true}
        samples.push({q,inputs,tag:step.tag,afterLoss,i,end:step.long&&i===step.dts.length-1,
          hazard:!!(state.c.C0001&&state.c.C0001.on)});
      }
    }
    return samples;
  }

  let reference=null;
  function referenceRuns(C){
    if(!reference||reference.core!==C)reference={core:C,runs:STORIES.map(s=>play(C,C.ORIGINAL,s))};
    return reference.runs;
  }

  /* ---- judging one sample ---- */
  const DANGER=['both','auto','mcBrake','mcNoStart','mcStop','ssrStop','ssrNoStart','gearStop','gearNoStart','noBrakeGear',
    'restartGear','swapD','swapR','gearN','mcN','brakeLost','gearExtra','mcExtra'];
  const TEXT={
    both:'D and R are active at the same time — controller gets forward and reverse together.',
    auto:'Motor supply turns on after the power returns without pressing Start.',
    mcBrake:'Main contactor stays on while the brake is pressed.',
    mcNoStart:'Main contactor closes without Start.',
    mcStop:'Stop no longer opens the main contactor.',
    ssrStop:'Stop no longer switches the controller supply off.',
    ssrNoStart:'The controller supply comes on without Start.',
    gearStop:'D or R stays on after Stop.',
    gearNoStart:'D or R turns on without Start.',
    noBrakeGear:'D or R engages without pressing the brake.',
    restartGear:'D or R stays selected after restart instead of N.',
    swapD:'Selecting R turns on the D (forward) output.',
    swapR:'Selecting D turns on the R (reverse) output.',
    gearN:'D or R stays on after N is selected.',
    mcN:'Main contactor closes while N is selected.',
    brakeLost:'Brake output P00026 stays off when braking — brake lamp and motor cut-off disabled.',
    gearExtra:'D or R turns on where the original keeps it off.',
    mcExtra:'Main contactor closes where the original keeps it open.',
    startLost:'Start no longer enables the controller supply.',
    mcLost:'Main contactor fails to close when D or R should drive.',
    dLost:'D is not selected or latched as in the original.',
    rLost:'R is not selected or latched as in the original.',
    nLampLost:'N lamp does not light in Neutral.',
    nLampExtra:'N lamp lights outside Neutral.',
    powerLost:'The power lamp stays off while the PLC runs.',
    brakeExtra:'Brake output P00026 stays on unpressed — brake lamp lit and drive blocked.',
    lightsLost:'Lights stay off when the Lights switch is ON.',
    lightsExtra:'Lights stay on while the Lights switch is OFF.',
    hazard:'The hazard lights no longer work on both sides.',
    hazardStuck:'Hazard lights cannot be turned off.',
    leftLost:'Turn left no longer lights the left indicator.',
    rightLost:'Turn right no longer lights the right indicator.',
    leftExtra:'Left indicator turns on without Turn left or Hazard.',
    rightExtra:'Right indicator turns on without Turn right or Hazard.'
  };
  const TEXT_KO={
    both:'D와 R이 동시에 켜집니다 — 컨트롤러에 전진과 후진 신호가 함께 들어갑니다.',
    auto:'전원이 다시 들어오면 START를 누르지 않아도 모터 전원이 켜집니다.',
    mcBrake:'브레이크를 밟아도 MC가 붙은 채로 남습니다.',
    mcNoStart:'START를 누르지 않아도 MC가 붙습니다.',
    mcStop:'정지해도 MC가 떨어지지 않습니다.',
    ssrStop:'정지해도 컨트롤러 전원이 꺼지지 않습니다.',
    ssrNoStart:'START를 누르지 않아도 컨트롤러 전원이 켜집니다.',
    gearStop:'정지한 뒤에도 D나 R이 켜져 있습니다.',
    gearNoStart:'START를 누르지 않아도 D나 R이 켜집니다.',
    noBrakeGear:'브레이크를 밟지 않아도 D나 R이 들어갑니다.',
    restartGear:'다시 기동하면 N이 아니라 이전의 D나 R이 선택되어 있습니다.',
    swapD:'R을 선택하면 D(전진) 출력이 켜집니다.',
    swapR:'D를 선택하면 R(후진) 출력이 켜집니다.',
    gearN:'N을 선택해도 D나 R이 꺼지지 않습니다.',
    mcN:'N인데도 MC가 붙습니다.',
    brakeLost:'브레이크를 밟아도 P00026이 켜지지 않습니다 — 브레이크등과 모터 차단이 동작하지 않습니다.',
    gearExtra:'원본에서는 꺼져 있을 때 D나 R이 켜집니다.',
    mcExtra:'원본에서는 떨어져 있을 때 MC가 붙습니다.',
    startLost:'START를 눌러도 컨트롤러 전원이 켜지지 않습니다.',
    mcLost:'D나 R로 주행해야 할 때 MC가 붙지 않습니다.',
    dLost:'D가 원본처럼 선택되거나 유지되지 않습니다.',
    rLost:'R이 원본처럼 선택되거나 유지되지 않습니다.',
    nLampLost:'N에서 N 램프가 켜지지 않습니다.',
    nLampExtra:'N이 아닐 때도 N 램프가 켜집니다.',
    powerLost:'PLC가 운전 중인데 전원 램프가 켜지지 않습니다.',
    brakeExtra:'브레이크를 밟지 않아도 P00026이 켜져 있습니다 — 브레이크등이 켜지고 주행이 막힙니다.',
    lightsLost:'전조등 스위치를 켜도 전조등이 켜지지 않습니다.',
    lightsExtra:'전조등 스위치를 꺼도 전조등이 켜져 있습니다.',
    hazard:'비상등을 켜도 양쪽이 함께 깜빡이지 않습니다.',
    hazardStuck:'비상등이 꺼지지 않습니다.',
    leftLost:'좌측 방향지시등이 켜지지 않습니다.',
    rightLost:'우측 방향지시등이 켜지지 않습니다.',
    leftExtra:'조작하지 않았는데 좌측 방향지시등이 켜집니다.',
    rightExtra:'조작하지 않았는데 우측 방향지시등이 켜집니다.'
  };
  const L=(ko,en)=>typeof EV_I18N==='object'&&EV_I18N&&EV_I18N.getLang?.()==='ko'?ko:en;
  // These only repeat the news that Start itself is broken.
  const AFTER_START=['mcLost','dLost','rLost','nLampLost'];

  function judge(s,o,stopped,found){
    const q=s.q,p=o.q,brake=!!s.inputs[IN.brake],two=s.tag==='two';
    const extra=a=>q[a]&&!p[a],missing=a=>!q[a]&&p[a];

    for(const a of UNWIRED)if(extra(a))found('unwired:'+a,a);
    if(s.i<SETTLE)return;
    // An overlap of one or two scans, as moved rungs can cause, is over before a relay has pulled in.
    if(q[D]&&q[R])found('both',D);

    const auto=s.afterLoss&&[MC,SSR,D,R].find(a=>q[a]);
    if(auto)found('auto',auto);
    else{
      if(extra(SSR))found(stopped?'ssrStop':'ssrNoStart',SSR);
      if(extra(MC)){
        if(!p[SSR])found(stopped?'mcStop':'mcNoStart',MC);
        else if(brake){
          if(!(typeof ev==='object'&&ev?.specs?.brakeAction==='regen'))found('mcBrake',MC);
          else if(p[N]&&!two)found('mcN',MC);
        }
        else if(!two)found(p[N]?'mcN':'mcExtra',MC);
      }
      for(const a of [D,R]){
        if(!extra(a))continue;
        const other=a===D?R:D;
        if(!p[SSR])found(stopped?'gearStop':'gearNoStart',a);
        else if(two)continue;
        else if(s.tag==='nobrake')found('noBrakeGear',a);
        else if(s.tag==='restart')found('restartGear',a);
        else if(p[other]&&!q[other])found(a===D?'swapD':'swapR',a);
        else if(p[N])found('gearN',a);
        else found('gearExtra',a);
      }
    }

    // Lost or extra functions are judged only when everything has had time to settle.
    if(!s.end||two)return;
    if(missing(BRK))found('brakeLost',BRK);
    if(missing(SSR))found('startLost',SSR);
    if(missing(MC))found('mcLost',MC);
    if(missing(D)&&!q[R])found('dLost',D);
    if(missing(R)&&!q[D])found('rLost',R);
    if(missing(N))found('nLampLost',N);
    if(extra(N))found('nLampExtra',N);
    if(missing(PWR))found('powerLost',PWR);
    if(extra(BRK))found('brakeExtra',BRK);
    if(missing(LIGHTS))found('lightsLost',LIGHTS);
    if(extra(LIGHTS))found('lightsExtra',LIGHTS);
    if(o.hazard){
      if(missing(LEFT)||missing(RIGHT))found('hazard',missing(LEFT)?LEFT:RIGHT);
    }else{
      if(missing(LEFT))found('leftLost',LEFT);
      if(missing(RIGHT))found('rightLost',RIGHT);
      if(s.tag==='hazardoff'&&extra(LEFT)&&extra(RIGHT))found('hazardStuck',LEFT);
      else{
        if(extra(LEFT))found('leftExtra',LEFT);
        if(extra(RIGHT))found('rightExtra',RIGHT);
      }
    }
  }

  /* ---- which rung is to blame ---- */
  const shape=n=>n.c?n.t+'('+n.c.map(shape).join(',')+')':n.t+n.a;
  const signature=r=>shape(r.logic)+'>'+r.out.map(o=>o.t+o.a+(o.pre||'')).join(',');

  // The nearest rung that differs from ORIGINAL, going back from the output through the bits it depends on.
  function blame(C,program,addresses){
    const known=new Set(C.ORIGINAL.rungs.map(signature));
    const queue=[...addresses],seen=new Set(queue);
    while(queue.length){
      const a=queue.shift();
      const drivers=program.rungs.filter(r=>r.out.some(o=>o.a===a));
      const changed=drivers.find(r=>!known.has(signature(r)));
      if(changed)return changed.id;
      for(const r of drivers)C.walk(r,n=>{
        if(!n.c&&n.a&&n.id!==undefined&&['NO','NC','P','N'].includes(n.t)&&!seen.has(n.a)){seen.add(n.a);queue.push(n.a)}
      });
    }
    return null;
  }

  function effects(program){
    const C=core();
    if(C.validate(program).some(i=>i.level==='error'))
      return [{level:'note',rungId:null,message:L('프로그램에 오류가 있어 동작 영향은 확인하지 않았습니다.','The program has errors, so its effect on the machine was not checked.')}];
    // The original played against itself is the run already at hand.
    const originals=referenceRuns(C),hits=new Map(),untouched=JSON.stringify(program.rungs)===JSON.stringify(C.ORIGINAL.rungs);
    const found=(key,address)=>{if(!hits.has(key))hits.set(key,address)};
    // Spare outputs are reported even when no story happens to switch them.
    for(const r of program.rungs)for(const o of r.out)if(o.a!=='P00027'&&UNWIRED.includes(o.a))found('unwired:'+o.a,o.a);
    STORIES.forEach((steps,n)=>{
      const theirs=originals[n],mine=untouched?theirs:play(C,program,steps);
      let started=false,stopped=false;
      for(let k=0;k<mine.length;k++){
        const o=theirs[k];
        if(!o){started=false;stopped=false;continue}
        if(o.q[SSR]){started=true;stopped=false}else if(started)stopped=true;
        judge(mine[k],o,stopped,found);
      }
    });
    if(hits.has('startLost'))for(const k of AFTER_START)hits.delete(k);
    const list=[];
    for(const [key,address] of hits){
      const spare=key.startsWith('unwired:');
      list.push({level:DANGER.includes(key)?'danger':'note',rungId:blame(C,program,key==='both'?[D,R]:[address]),
        message:spare?address+L('에는 배선이 없습니다 — 켜도 실제 동작은 없습니다.',' is not wired — toggling it has no physical effect.'):L(TEXT_KO[key],TEXT[key])});
    }
    const rank=e=>e.level==='danger'?0:1;
    return list.sort((a,b)=>rank(a)-rank(b));
  }

  /* ---- example programs ---- */
  function buildExamples(){
    const C=core();
    const make=(name,text,edit)=>{
      const program=C.clone(C.ORIGINAL);
      program.name=name;
      const id=prefix=>C.newId(program,prefix);
      const kit={
        program,
        // Index of the rung that drives an address.
        at:a=>program.rungs.findIndex(r=>r.out.some(o=>o.a===a)),
        contact:(t,a)=>({id:'',t,a}),
        // Adds a rung at an index; logic elements and outputs get fresh ids.
        insert(index,comment,contacts,outs){
          const rung={id:id('r'),comment,logic:{id:'',t:'S',c:[]},out:[]};
          program.rungs.splice(index,0,rung);
          this.fill(rung,contacts,outs);
          return rung;
        },
        fill(rung,contacts,outs){
          rung.logic.id=rung.logic.id||id('n');
          rung.logic.c=[];
          for(const n of contacts){
            rung.logic.c.push(n);
            if(!n.id)n.id=id('n');
            for(const k of n.c||[])if(!k.id)k.id=id('n');
          }
          rung.out=[];
          for(const o of outs){rung.out.push(o);if(!o.id)o.id=id('o')}
        }
      };
      edit(kit);
      return {name,text,program};
    };
    const coil=(t,a,pre)=>pre===undefined?{id:'',t,a}:{id:'',t,a,pre};

    return [
      make('Lights off delay','Lights stay on for 3 s after switching off.',k=>{
        const i=k.at(LIGHTS);
        k.fill(k.program.rungs[i],[k.contact('NO','P00006')],[coil('TOF','T0000',30)]);
        k.program.rungs[i].comment='Lights: T0000 holds on for 3 s after switch off.';
        k.insert(i+1,'Lights follow T0000.',[k.contact('NO','T0000')],[coil('OUT',LIGHTS)]);
      }),
      make('Soft contactor close','Delays contactor close by 0.5 s in D/R; still opens immediately.',k=>{
        const i=k.at(MC),rung=k.program.rungs[i];
        rung.out=[{id:rung.out[0].id,t:'TON',a:'T0001',pre:5}];
        rung.comment='Contactor delay: started, D/R, no brake for 0.5 s.';
        k.insert(i+1,'Main contactor.',[k.contact('NO','T0001')],[coil('OUT',MC)]);
      }),
      make('Brake lamp in N','Lights the brake lamp in N (contactor open, drive unaffected).',k=>{
        const i=k.at(BRK);
        k.fill(k.program.rungs[i],[k.contact('NO','P00004')],[coil('OUT','M00004')]);
        k.program.rungs[i].comment='Brake memory.';
        k.insert(k.at(N)+1,'Brake lamp: brake pressed or N selected.',
          [{id:'',t:'O',c:[k.contact('NO','P00004'),k.contact('NO',N)]}],[coil('OUT',BRK)]);
      }),
      make('Contactor indicator','Drives spare output P0002B while the main contactor is active.',k=>{
        k.insert(k.program.rungs.length,'Spare output indicator.',[k.contact('NO',MC)],[coil('OUT','P0002B')]);
      }),
      make('Ring counter exercise','Toggles spare bit M0000F on every 3rd brake press.',k=>{
        k.insert(k.program.rungs.length,'Ring counter on brake presses.',[k.contact('NO','P00004')],[coil('CTR','C0002',3)]);
        k.insert(k.program.rungs.length,'M0000F turns on at count 3.',[k.contact('NO','C0002')],[coil('OUT','M0000F')]);
      })
    ];
  }

  let examples=null;
  return {effects,get EXAMPLES(){return examples||(examples=buildExamples())}};
})();
if(typeof module!=='undefined')module.exports=LadderLint;
