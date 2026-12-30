// LadderCore: the PLC program as data, its scan, checks, text form and diff. Contract: SPEC.md.
const LadderCore=(()=>{
  'use strict';
  const LIM={rungs:64,series:12,branches:8,nodes:200,outs:8,comment:500,name:80,text:2000000,issues:200,pre:65535};
  const CONTACTS=['NO','NC','P','N'],COILS=['OUT','SET','RST'],TIMERS=['TON','TOF'],COUNTERS=['CTU','CTR'];
  const INPUTS=Array.from({length:16},(_,i)=>'P0000'+i.toString(16).toUpperCase());

  // ---- addresses ----
  function parseAddress(s){
    const bad=message=>({ok:false,a:'',kind:'',message});
    if(typeof s!=='string')return bad('An address must be text.');
    const t=s.length>16?'':s.trim().toUpperCase();
    const m=/^([PMF])([0-9A-F]{1,5})$/.exec(t)||/^([TC])([0-9]{1,4})$/.exec(t);
    if(!m)return bad('This is not an address. Use a form such as P00000, P00020, M00000, T0000, C0000 or F00000.');
    const L=m[1],timer=L==='T'||L==='C',v=parseInt(m[2],timer?10:16);
    const a=L+v.toString(timer?10:16).toUpperCase().padStart(timer?4:5,'0');
    const good=kind=>({ok:true,a,kind,message:''});
    if(L==='P'){
      if(v<16)return good('input');
      if(v>=32&&v<48)return good('output');
      return bad(a+' does not exist. Inputs are P00000 to P0000F and outputs are P00020 to P0002F.');
    }
    if(L==='M')return v<16?good('memory'):bad(a+' does not exist. Memory bits are M00000 to M0000F.');
    if(L==='F')return v===0?good('flag'):bad(a+' does not exist. The only flag is F00000.');
    if(v>15)return bad(a+' does not exist. '+(L==='T'?'Timers are T0000 to T0015.':'Counters are C0000 to C0015.'));
    return good(L==='T'?'timer':'counter');
  }

  // ---- tree helpers ----
  const clone=p=>JSON.parse(JSON.stringify(p));

  // Visits the logic nodes (parents first) and then the outputs. fn(element,parent,index).
  function walk(rung,fn){
    const visit=(n,parent,index)=>{fn(n,parent,index);if(n.c)for(let i=0;i<n.c.length;i++)visit(n.c[i],n,i)};
    visit(rung.logic,null,0);
    for(let i=0;i<rung.out.length;i++)fn(rung.out[i],rung,i);
  }

  function find(p,id){
    for(let ri=0;ri<p.rungs.length;ri++){
      const rung=p.rungs[ri];
      if(rung.id===id)return {rung,rungIndex:ri,node:rung,parent:null,index:ri};
      let hit=null;
      walk(rung,(node,parent,index)=>{if(node.id===id)hit={rung,rungIndex:ri,node,parent,index}});
      if(hit)return hit;
    }
    return null;
  }

  function newId(p,prefix){
    let max=0;
    const see=id=>{
      if(typeof id==='string'&&id.startsWith(prefix)){
        const tail=id.slice(prefix.length);
        if(/^\d{1,12}$/.test(tail))max=Math.max(max,+tail);
      }
    };
    for(const r of p.rungs){see(r.id);walk(r,n=>see(n.id))}
    return prefix+(max+1);
  }

  // Normal form. An emptied parallel branch is removed (it is not turned into a short circuit).
  function normalize(p){
    const q=clone(p);
    const tidy=n=>{
      if(n.t!=='S'&&n.t!=='O')return n;
      const c=[];
      for(const child of n.c){
        const k=tidy(child);
        if((k.t==='S'||k.t==='O')&&!k.c.length)continue;
        if(k.t===n.t)c.push(...k.c);else c.push(k);
      }
      n.c=c;
      if(n.t==='O'&&c.length===1)return c[0];
      if(n.t==='S'&&c.length===1&&c[0].t==='S')return c[0];
      return n;
    };
    for(const r of q.rungs){
      let top=tidy(r.logic);
      // A single child parallel can collapse into a series inside a series.
      if(top.t==='S')top.c=top.c.flatMap(k=>k.t==='S'?k.c:[k]);
      else{
        const taken=top.t==='O'&&!top.c.length;
        const id=taken?top.id:newId(q,'n');
        top={id,t:'S',c:taken?[]:[top]};
      }
      r.logic=top;
    }
    return q;
  }

  // ---- checks ----
  const isObj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  // Ids become object keys in the trace and state, so names found on every object are refused.
  const idOk=s=>typeof s==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(s)&&!(s in Object.prototype);
  const short=s=>String(s).slice(0,24);

  function inspect(p){
    const issues=[],ids=new Set(),contacts=[],coils=[];
    let rungId=null,where='Program';
    const add=(level,id,message,rid=rungId)=>{if(issues.length<LIM.issues)issues.push({level,rungId:rid,id,message})};
    const err=(id,text)=>add('error',id,where+': '+text);
    const keys=(o,allowed,id)=>{
      for(const k of Object.keys(o))if(!allowed.includes(k)){err(id,'the key "'+short(k)+'" is not allowed here.');break}
      for(const k of allowed)if(!Object.prototype.hasOwnProperty.call(o,k)){
        if(k!=='pre')err(id,'the key "'+k+'" is missing.');
      }
    };
    const takeId=(o,what)=>{
      if(!idOk(o.id)){err(null,what+' needs an id made of letters, digits, "_" or "-", starting with a letter.');return null}
      if(ids.has(o.id))err(o.id,'the id "'+o.id+'" is used more than once.');
      ids.add(o.id);
      return o.id;
    };
    const address=(o,id)=>{
      const r=parseAddress(o.a);
      if(!r.ok){err(id,r.message);return null}
      if(r.a!==o.a){err(id,'write the address "'+short(o.a)+'" in its full form '+r.a+'.');return null}
      return r;
    };
    let count=0;
    // Returns the number of contact columns the node occupies.
    function node(n,parentType){
      if(++count>LIM.nodes){if(count===LIM.nodes+1)err(null,'a rung may hold at most '+LIM.nodes+' logic elements.');return 0}
      if(!isObj(n)){err(null,'a logic element must be an object.');return 0}
      const id=takeId(n,'every logic element');
      if(n.t==='S'||n.t==='O'){
        keys(n,['id','t','c'],id);
        if(!Array.isArray(n.c)){err(id,'"c" must be a list.');return 0}
        if(n.t===parentType)err(id,n.t==='S'?'a series may not sit directly inside a series.':'a parallel block may not sit directly inside a parallel block.');
        if(n.t==='O'){
          if(n.c.length<2)err(id,'a parallel block needs at least 2 branches.');
          if(n.c.length>LIM.branches){err(id,'a parallel block may have at most '+LIM.branches+' branches.');return 0}
        }else if(!n.c.length&&parentType!==null)err(id,'an empty series is only allowed as the whole rung logic.');
        if(n.c.length>LIM.nodes){err(id,'a rung may hold at most '+LIM.nodes+' logic elements.');return 0}
        let width=0;
        for(const k of n.c){
          const w=node(k,n.t);
          width=n.t==='S'?width+w:Math.max(width,w);
          if(count>LIM.nodes)break;
        }
        return width;
      }
      if(!CONTACTS.includes(n.t)){err(id,'unknown element type "'+short(n.t)+'".');return 0}
      keys(n,['id','t','a'],id);
      const r=address(n,id);
      if(r)contacts.push({id,a:r.a,kind:r.kind,rungId,where});
      return 1;
    }
    function output(o){
      if(!isObj(o)){err(null,'an output must be an object.');return}
      const id=takeId(o,'every output');
      const coil=COILS.includes(o.t),timer=TIMERS.includes(o.t),counter=COUNTERS.includes(o.t);
      if(!coil&&!timer&&!counter){err(id,'unknown output type "'+short(o.t)+'".');return}
      keys(o,coil?['id','t','a']:['id','t','a','pre'],id);
      if(!coil&&!(Number.isInteger(o.pre)&&o.pre>=1&&o.pre<=LIM.pre))
        err(id,o.t+' needs a preset, a whole number from 1 to '+LIM.pre+'.');
      const r=address(o,id);
      if(!r)return;
      const tc=r.kind==='timer'||r.kind==='counter';
      if(r.kind==='input'||r.kind==='flag')err(id,r.a+' is read only and cannot be written.');
      else if(timer&&r.kind!=='timer')err(id,o.t+' needs a timer address such as T0000.');
      else if(counter&&r.kind!=='counter')err(id,o.t+' needs a counter address such as C0000.');
      else if(tc&&(o.t==='OUT'||o.t==='SET'))err(id,o.t+' cannot drive '+r.a+'. Use a timer or counter output, or RST.');
      else coils.push({id,t:o.t,a:r.a,rungId,where});
    }

    if(!isObj(p)){err(null,'the program must be an object.');return issues}
    keys(p,['version','name','rungs'],null);
    if(p.version!==1)err(null,'the version must be the number 1.');
    if(typeof p.name!=='string'||p.name.length>LIM.name)err(null,'the name must be text of at most '+LIM.name+' characters.');
    if(!Array.isArray(p.rungs)){err(null,'"rungs" must be a list.');return issues}
    if(p.rungs.length>LIM.rungs){err(null,'the program may have at most '+LIM.rungs+' rungs.');return issues}
    p.rungs.forEach((r,i)=>{
      rungId=null;where='Rung '+(i+1);
      if(!isObj(r)){err(null,'a rung must be an object.');return}
      if(idOk(r.id))rungId=r.id;
      takeId(r,'every rung');
      keys(r,['id','comment','logic','out'],rungId);
      if(typeof r.comment!=='string'||r.comment.length>LIM.comment)err(rungId,'the comment must be text of at most '+LIM.comment+' characters.');
      count=0;
      if(!isObj(r.logic)||r.logic.t!=='S')err(rungId,'the rung logic must be a series element.');
      else if(node(r.logic,null)>LIM.series)err(r.logic.id,'at most '+LIM.series+' contacts may be in series.');
      if(!Array.isArray(r.out)||r.out.length<1||r.out.length>LIM.outs)err(rungId,'a rung needs 1 to '+LIM.outs+' outputs.');
      else r.out.forEach(output);
    });

    const written=new Set(),outSeen=new Set(),tcSeen=new Set();
    for(const c of coils){
      if(c.t!=='RST')written.add(c.a);
      if(c.t==='OUT'){
        if(outSeen.has(c.a))add('warning',c.id,c.where+': '+c.a+' has a second OUT coil, so the later one overrides the earlier one.',c.rungId);
        outSeen.add(c.a);
      }else if(c.t!=='SET'&&c.t!=='RST'){
        // Two timer outputs on one timer would each add the scan time, so it would run too fast.
        const timer=TIMERS.includes(c.t);
        if(tcSeen.has(c.a))add(timer?'error':'warning',c.id,c.where+': '+c.a+(timer?' is already used by another timer output. Choose a free timer.':' is driven by more than one counter output.'),c.rungId);
        tcSeen.add(c.a);
      }
    }
    for(const c of contacts)
      if(c.kind!=='input'&&c.kind!=='flag'&&!written.has(c.a))
        add('warning',c.id,c.where+': nothing ever writes '+c.a+', so this contact never changes.',c.rungId);
    return issues;
  }

  function validate(p){
    try{return inspect(p)}
    catch(e){return [{level:'error',rungId:null,id:null,message:'The program could not be checked because its structure is broken.'}]}
  }

  // ---- text form ----
  const serialize=p=>JSON.stringify(p);

  function parse(text){
    const fail=message=>({ok:false,program:null,message});
    if(typeof text!=='string')return fail('The program must be given as text.');
    if(text.length>LIM.text)return fail('The program text is too large.');
    let data;
    try{data=JSON.parse(text)}catch(e){return fail('The text is not valid JSON.')}
    const bad=validate(data).find(i=>i.level==='error');
    if(bad)return fail(bad.message);
    return {ok:true,program:clone(data),message:'The program was read.'};
  }

  // ---- scan ----
  const createState=()=>({bits:{},t:{},c:{},edge:{}});
  const traces=new WeakMap(); // state -> {p,trace}; the trace is reused to avoid garbage at 40 scans a second

  function read(state,a){
    const k=a.charCodeAt(0);
    if(k===84)return state.t[a]!==undefined&&state.t[a].on;   // T
    if(k===67)return state.c[a]!==undefined&&state.c[a].on;   // C
    return state.bits[a]===true;
  }

  // Returns whether the element itself conducts. No short cut: every contact must see every scan.
  function solve(n,power,state,tn){
    let on;
    const t=n.t;
    if(t==='S'){
      on=true;
      const c=n.c;
      for(let i=0;i<c.length;i++){const r=solve(c[i],power&&on,state,tn);on=on&&r}
    }else if(t==='O'){
      on=false;
      const c=n.c;
      for(let i=0;i<c.length;i++){const r=solve(c[i],power,state,tn);on=on||r}
    }else{
      const v=read(state,n.a);
      if(t==='NO')on=v;
      else if(t==='NC')on=!v;
      else{
        const was=state.edge[n.id]===true;
        on=t==='P'?v&&!was:!v&&was;
        state.edge[n.id]=v;
      }
    }
    const e=tn[n.id];
    if(e===undefined)tn[n.id]={in:power,on,out:power&&on};
    else{e.in=power;e.on=on;e.out=power&&on}
    return on;
  }

  // v is the current value in preset units (100 ms), ms is the exact elapsed time. ms is not clipped to the
  // preset, so that two outputs with different presets on one timer (warned by validate) do not stall each other.
  function timer(o,power,state,dt){
    const s=state.t[o.a]||(state.t[o.a]={v:0,on:false,ms:0,run:false});
    const end=o.pre*100;
    // Timing starts at the first scan that sees the change, so that scan adds no time.
    const count=()=>{s.ms=s.run?Math.min(LIM.pre*100,s.ms+dt):0;s.run=true;return s.ms>=end-1e-6};
    if(o.t==='TON'){
      if(power)s.on=count();
      else{s.on=false;s.run=false;s.ms=0}
    }else if(power){s.on=true;s.run=false;s.ms=0}
    else if(s.on){if(count()){s.on=false;s.run=false}}
    s.v=Math.min(o.pre,Math.floor((s.ms+1e-6)/100));
  }

  function counter(o,power,state){
    const s=state.c[o.a]||(state.c[o.a]={v:0,on:false});
    const rise=power&&state.edge[o.id]!==true;
    state.edge[o.id]=power;
    if(!rise)return;
    if(o.t==='CTU'){
      if(s.v<LIM.pre)s.v++;
      if(s.v>=o.pre)s.on=true;
    }else if(s.v>=o.pre){s.v=0;s.on=false}
    else{s.v++;s.on=s.v===o.pre}
  }

  function reset(state,a){
    const k=a.charCodeAt(0);
    if(k===84){const s=state.t[a];if(s){s.v=0;s.on=false;s.ms=0;s.run=false}}
    else if(k===67){const s=state.c[a];if(s){s.v=0;s.on=false}}
    else state.bits[a]=false;
  }

  // The program must be free of errors (see validate). The returned trace is overwritten by the next scan.
  function scan(p,state,inputs,dtMs){
    let held=traces.get(state);
    if(held===undefined||held.p!==p){held={p,trace:{rung:{},node:{},out:{}}};traces.set(state,held)}
    const trace=held.trace,bits=state.bits,dt=dtMs>0&&dtMs<Infinity?+dtMs:0;
    for(let i=0;i<16;i++){const a=INPUTS[i];bits[a]=!!(inputs&&inputs[a])}
    bits.F00000=true;
    const rungs=p.rungs;
    for(let i=0;i<rungs.length;i++){
      const r=rungs[i],power=solve(r.logic,true,state,trace.node),out=r.out;
      trace.rung[r.id]=power;
      for(let j=0;j<out.length;j++){
        const o=out[j];
        trace.out[o.id]=power;
        switch(o.t){
          case 'OUT':bits[o.a]=power;break;
          case 'SET':if(power)bits[o.a]=true;break;
          case 'RST':if(power)reset(state,o.a);break;
          case 'TON':case 'TOF':timer(o,power,state,dt);break;
          default:counter(o,power,state);
        }
      }
    }
    return trace;
  }

  // ---- diff ----
  const WORD={NO:'',NC:'NOT ',P:'RISE ',N:'FALL '};
  function logicText(n){
    if(n.t==='S')return n.c.length?n.c.map(k=>k.t==='O'?'('+logicText(k)+')':logicText(k)).join(' AND '):'always';
    if(n.t==='O')return n.c.map(k=>k.t==='S'?'('+logicText(k)+')':logicText(k)).join(' OR ');
    return WORD[n.t]+n.a;
  }
  const outText=o=>o.t+' '+o.a+(o.pre===undefined?'':o.t[0]==='T'?' for '+(o.pre/10)+' s':' with preset '+o.pre);
  const rungText=r=>logicText(r.logic)+' drives '+r.out.map(outText).join(', ');

  // Ids of the rungs outside the longest run that kept its relative order.
  function movedIds(order){
    const len=order.map(()=>1),prev=order.map(()=>-1);
    let best=-1;
    for(let i=0;i<order.length;i++){
      for(let j=0;j<i;j++)if(order[j].at<order[i].at&&len[j]+1>len[i]){len[i]=len[j]+1;prev[i]=j}
      if(best<0||len[i]>len[best])best=i;
    }
    const kept=new Set();
    for(let i=best;i>=0;i=prev[i])kept.add(order[i].id);
    return new Set(order.filter(o=>!kept.has(o.id)).map(o=>o.id));
  }

  // Added, changed and moved rungs are numbered as in b, removed rungs as in a.
  function diff(a,b){
    const res=[],push=(type,rungId,text)=>res.push({type,rungId,text});
    const was=new Map(a.rungs.map((r,i)=>[r.id,{r,i}])),now=new Set(b.rungs.map(r=>r.id));
    a.rungs.forEach((r,i)=>{if(!now.has(r.id))push('removed',r.id,'Rung '+(i+1)+' was removed: '+rungText(r)+'.')});
    const moved=movedIds(b.rungs.filter(r=>was.has(r.id)).map(r=>({id:r.id,at:was.get(r.id).i})));
    b.rungs.forEach((r,i)=>{
      const old=was.get(r.id),n='Rung '+(i+1);
      if(!old){push('added',r.id,n+' was added: '+rungText(r)+'.');return}
      if(moved.has(r.id))push('moved',r.id,n+' was moved from position '+(old.i+1)+'.');
      const before=rungText(old.r),after=rungText(r);
      if(before!==after)push('changed',r.id,n+' changed from "'+before+'" to "'+after+'".');
      else if(old.r.comment!==r.comment)push('changed',r.id,n+' has a new comment.');
    });
    return res;
  }

  // ---- the program of engine_reference.js ----
  function original(){
    let nn=0,no=0,nr=0;
    const contact=t=>a=>({id:'n'+(++nn),t,a}),NO=contact('NO'),NC=contact('NC'),P=contact('P');
    const OR=(...c)=>({id:'n'+(++nn),t:'O',c});
    const out=t=>(a,pre)=>pre===undefined?{id:'o'+(++no),t,a}:{id:'o'+(++no),t,a,pre};
    const OUT=out('OUT'),SET=out('SET'),RST=out('RST'),CTR=out('CTR');
    const rung=(comment,c,outs)=>({id:'r'+(++nr),comment,logic:{id:'n'+(++nn),t:'S',c},out:outs});
    return {version:1,name:'Original',rungs:[
      rung('Power and start: the power lamp is on while the PLC runs.',[NO('F00000')],[OUT('P00020')]),
      rung('Power and start: each press of Start toggles C0000.',[P('P00000')],[CTR('C0000',1)]),
      rung('Power and start: C0000 is the started state.',[NO('C0000')],[OUT('M00000')]),
      rung('Power and start: the controller supply follows the started state.',[NO('M00000')],[OUT('P00021')]),
      rung('Added interlock: while not started, all gear memories are cleared.',[NC('M00000')],[RST('M00001'),RST('M00002'),RST('M00003')]),
      rung('Power and start: starting selects N.',[P('M00000')],[SET('M00002')]),
      rung('Control: D is accepted only while the brake is pressed.',[NO('M00000'),NO('P00004'),P('P00001')],[SET('M00001'),RST('M00002'),RST('M00003')]),
      rung('Control: N is accepted at any time while started.',[NO('M00000'),P('P00002')],[RST('M00001'),SET('M00002'),RST('M00003')]),
      rung('Control: R is accepted only while the brake is pressed.',[NO('M00000'),NO('P00004'),P('P00003')],[RST('M00001'),RST('M00002'),SET('M00003')]),
      rung('Control: D lamp and forward command.',[NO('M00000'),NO('M00001')],[OUT('P00022')]),
      rung('Control: N lamp.',[NO('M00000'),NO('M00002')],[OUT('P00023')]),
      rung('Control: R lamp and reverse command.',[NO('M00000'),NO('M00003')],[OUT('P00024')]),
      rung('Control: brake lamp and brake memory.',[NO('P00004')],[OUT('P00026'),OUT('M00004')]),
      rung('Changed: the main contactor needs started, D or R, and no brake.',[NO('M00000'),OR(NO('M00001'),NO('M00003')),NC('M00004')],[OUT('P00025')]),
      rung('Horn output. The horn input is not fitted.',[NO('P00005')],[OUT('P00027')]),
      rung('Lights.',[NO('P00006')],[OUT('P00028')]),
      rung('Turn left or hazard. C0001 is read before the hazard rung updates it.',[OR(NO('P00007'),NO('C0001'))],[OUT('P00029')]),
      rung('Turn right or hazard.',[OR(NO('P00008'),NO('C0001'))],[OUT('P0002A')]),
      rung('Each press of Hazard toggles C0001. The turn outputs follow one scan later.',[NO('P00009')],[CTR('C0001',1)])
    ]};
  }
  const freeze=o=>{if(o!==null&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o)}return o};
  const ORIGINAL=freeze(original());

  return Object.freeze({ORIGINAL,clone,normalize,newId,walk,find,parseAddress,validate,createState,scan,serialize,parse,diff});
})();
if(typeof module!=='undefined')module.exports=LadderCore;
