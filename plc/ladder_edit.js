const LadderEdit=(()=>{
'use strict';

/* ---------------- language ----------------
   Data tables, ops reasons and core messages stay in English; T() puts them into Korean when they are shown.
   L(ko,en) is for text that is put together on the spot. */
const isKo=()=>typeof EV_I18N==='object'&&!!EV_I18N&&EV_I18N.getLang?.()==='ko',L=(ko,en)=>isKo()?ko:en;
const KO={
 'Normally open':'a접점','Normally closed':'b접점','Rising edge':'상승 엣지','Falling edge':'하강 엣지','Coil':'코일','Set':'셋','Reset':'리셋','Rising':'상승','Falling':'하강',
 'On-delay timer':'온 딜레이 타이머','Off-delay timer':'오프 딜레이 타이머','Up counter':'업 카운터','Ring counter':'링 카운터',
 'Normally open contact':'a접점 (NO)','Normally closed contact':'b접점 (NC)','Rising edge contact':'상승 엣지 접점','Falling edge contact':'하강 엣지 접점',
 'Normally open contact in parallel':'병렬 a접점 (OR NO)','Normally closed contact in parallel':'병렬 b접점 (OR NC)','Rising edge contact in parallel':'병렬 상승 엣지 접점','Falling edge contact in parallel':'병렬 하강 엣지 접점',
 'OR Rise':'OR 상승','OR Fall':'OR 하강','Output coil':'출력 코일','Set coil':'셋 코일','Set coil: latches on':'셋 코일 (켜진 상태 유지)','Reset coil':'리셋 코일',
 'Function':'명령어','Timer or counter instruction':'타이머·카운터 명령어','New rung':'렁 추가','New rung below the selected one':'선택한 렁 아래에 추가','Delete':'삭제','Delete the selection':'선택 항목 삭제',
 'Inputs':'입력','Outputs':'출력','Memory':'메모리','Timers':'타이머','Counters':'카운터','Flags':'플래그',
 'Choose a place in the logic of a rung.':'접점을 넣을 위치를 선택해 주세요.','Select the element that the branch should bypass.':'병렬로 묶을 접점을 선택해 주세요.',
 'A branch can only go around neighbouring elements of one line.':'한 줄에 나란히 있는 접점만 병렬로 묶을 수 있습니다.','Add a contact first, then put a branch around it.':'먼저 접점을 넣은 뒤 병렬 분기를 추가해 주세요.',
 'A rung needs at least one output. Delete the rung instead.':'렁에는 출력이 하나 이상 있어야 합니다. 필요 없으면 렁을 삭제해 주세요.','Nothing is selected.':'선택한 항목이 없습니다.',
 'Select a contact.':'접점을 선택해 주세요.','Select an output.':'출력을 선택해 주세요.','Nothing was changed.':'바뀐 내용이 없습니다.','That is not a contact type.':'접점 종류가 아닙니다.','That is not an output type.':'출력 종류가 아닙니다.',
 'Choose a rung.':'렁을 선택해 주세요.','Choose a direction.':'옮길 방향을 선택해 주세요.','This is already the first rung.':'이미 첫 번째 렁입니다.','This is already the last rung.':'이미 마지막 렁입니다.','There is no rung to paste.':'붙여넣을 렁이 없습니다.',
 'An address must be text.':'주소가 올바르지 않습니다.','This is not an address. Use a form such as P00000, P00020, M00000, T0000, C0000 or F00000.':'주소 형식이 아닙니다. P00000, P00020, M00000, T0000, C0000, F00000처럼 입력해 주세요.',
 'The program could not be checked because its structure is broken.':'프로그램 구조가 손상되어 검사할 수 없습니다.','The program could not be checked.':'프로그램을 검사하지 못했습니다.'
};
const KO_FORM=[
 [/^A rung can hold at most (\d+) contacts in series\.$/,m=>`직렬 접점은 한 렁에 ${m[1]}개까지 넣을 수 있습니다.`],
 [/^A parallel group can have at most (\d+) branches\.$/,m=>`병렬 분기는 ${m[1]}개까지 만들 수 있습니다.`],
 [/^A rung can hold at most (\d+) elements\.$/,m=>`한 렁에는 요소를 ${m[1]}개까지 넣을 수 있습니다.`],
 [/^A rung can drive at most (\d+) outputs\.$/,m=>`한 렁에는 출력을 ${m[1]}개까지 넣을 수 있습니다.`],
 [/^A program can hold at most (\d+) rungs\.$/,m=>`프로그램에는 렁을 ${m[1]}개까지 넣을 수 있습니다.`],
 [/^(\S+) does not exist\. Inputs are (\S+) to (\S+) and outputs are (\S+) to (\S+)\.$/,m=>`없는 주소입니다(${m[1]}). 입력은 ${m[2]}–${m[3]}, 출력은 ${m[4]}–${m[5]}입니다.`],
 [/^(\S+) does not exist\. (Memory bits|Timers|Counters) are (\S+) to (\S+)\.$/,m=>`없는 주소입니다(${m[1]}). ${{'Memory bits':'메모리는',Timers:'타이머는',Counters:'카운터는'}[m[2]]} ${m[3]}–${m[4]}입니다.`],
 [/^(\S+) does not exist\. The only flag is (\S+)\.$/,m=>`없는 주소입니다(${m[1]}). 플래그는 ${m[2]} 하나뿐입니다.`],
 [/^(\S+) has a second OUT coil, so the later one overrides the earlier one\.$/,m=>`${m[1]} 출력 코일이 두 번 쓰여 아래쪽 렁의 결과만 남습니다.`],
 [/^(\S+) is already used by another timer output\. Choose a free timer\.$/,m=>`${m[1]} 타이머는 다른 렁에서 쓰고 있습니다. 비어 있는 타이머를 골라 주세요.`],
 [/^(\S+) is driven by more than one counter output\.$/,m=>`${m[1]} 카운터를 둘 이상의 출력이 함께 셉니다.`],
 [/^nothing ever writes (\S+), so this contact never changes\.$/,m=>`${m[1]}에 쓰는 출력이 없어 이 접점은 바뀌지 않습니다.`],
 [/^(\S+) needs a preset, a whole number from 1 to (\d+)\.$/,m=>`${m[1]} 설정값은 1–${m[2]} 사이의 정수여야 합니다.`],
 [/^(\S+) is read only and cannot be written\.$/,m=>`${m[1]}: 읽기 전용 주소라 출력에 쓸 수 없습니다.`],
 [/^(\S+) needs a (timer|counter) address such as (\S+)\.$/,m=>`${m[1]}에는 ${m[3]} 같은 ${m[2]==='timer'?'타이머':'카운터'} 주소가 필요합니다.`],
 [/^(\S+) cannot drive (\S+)\. Use a timer or counter output, or RST\.$/,m=>`${m[1]} 코일로는 ${m[2]} 주소를 켤 수 없습니다. 타이머·카운터 출력이나 RST를 써 주세요.`],
 [/^at most (\d+) contacts may be in series\.$/,m=>`직렬 접점은 ${m[1]}개까지 넣을 수 있습니다.`],
 [/^a parallel block may have at most (\d+) branches\.$/,m=>`병렬 분기는 ${m[1]}개까지 만들 수 있습니다.`],
 [/^a rung may hold at most (\d+) logic elements\.$/,m=>`한 렁에는 요소를 ${m[1]}개까지 넣을 수 있습니다.`],
 [/^a rung needs 1 to (\d+) outputs\.$/,m=>`렁마다 출력이 1–${m[1]}개 있어야 합니다.`],
 [/^the program may have at most (\d+) rungs\.$/,m=>`렁은 ${m[1]}개까지 넣을 수 있습니다.`],
 [/^the comment must be text of at most (\d+) characters\.$/,m=>`주석은 ${m[1]}자까지 쓸 수 있습니다.`]
];
function T(s){
  if(!s||!isKo())return s;
  if(Object.hasOwn(KO,s))return KO[s];
  const at=/^(?:Rung (\d+)|Program): (.+)$/s.exec(s);
  if(at)return(at[1]?'렁 '+at[1]:'프로그램')+': '+T(at[2]);
  for(const [re,f] of KO_FORM){const m=re.exec(s);if(m)return f(m)}
  return s;
}

/* ---------------- operations on the program tree (pure) ---------------- */
const LIMIT={rungs:64,series:12,branches:8,nodes:200,outs:8};
const CONTACT=['NO','NC','P','N'],COILS=['OUT','SET','RST'],TIMERS=['TON','TOF'],COUNTERS=['CTU','CTR'];
const isGroup=n=>n.t==='S'||n.t==='O';
const copy=v=>JSON.parse(JSON.stringify(v));
function walk(node,fn,parent=null,index=0){fn(node,parent,index);if(node.c)node.c.forEach((c,i)=>walk(c,fn,node,i))}
/* {rung,rungIndex,node,parent,index,out} for a rung id, node id or output id */
function locate(p,id){
  for(let i=0;i<p.rungs.length;i++){
    const rung=p.rungs[i];
    if(rung.id===id)return{rung,rungIndex:i,node:null,parent:null,index:i,out:null};
    let hit=null;
    walk(rung.logic,(node,parent,index)=>{if(!hit&&node.id===id)hit={rung,rungIndex:i,node,parent,index,out:null}});
    if(hit)return hit;
    const k=rung.out.findIndex(o=>o.id===id);
    if(k>=0)return{rung,rungIndex:i,node:null,parent:null,index:k,out:rung.out[k]};
  }
  return null;
}
function idMaker(p){
  const top={r:0,n:0,o:0},used=new Set();
  const see=id=>{used.add(id);const m=/^([rno])(\d+)$/.exec(id);if(m)top[m[1]]=Math.max(top[m[1]],+m[2])};
  for(const r of p.rungs){see(r.id);walk(r.logic,n=>see(n.id));r.out.forEach(o=>see(o.id))}
  return prefix=>{let id;do id=prefix+(++top[prefix]);while(used.has(id));used.add(id);return id};
}
function tidy(node){
  if(!node.c)return node;
  const kids=[];
  for(let child of node.c){
    child=tidy(child);
    if(!child)continue;
    /* a branch that is a series of one element is just that element */
    if(node.t==='O'&&child.t==='S'&&child.c.length===1)child=child.c[0];
    if(child.t===node.t)kids.push(...child.c);else kids.push(child);
  }
  node.c=kids;
  if(node.t==='O'&&kids.length<2)return kids[0]||null;
  if(node.t==='S'&&!kids.length)return null;
  return node;
}
function normalizeRung(rung){
  const top=rung.logic,kids=[];
  for(const child of top.c){
    let k=tidy(child);
    if(!k)continue;
    if(k.t==='S')kids.push(...k.c);else kids.push(k);
  }
  top.c=kids;
}
const seriesLength=n=>n.t==='S'?n.c.reduce((s,c)=>s+seriesLength(c),0):n.t==='O'?Math.max(...n.c.map(seriesLength)):1;
function limitReason(rung){
  if(seriesLength(rung.logic)>LIMIT.series)return `A rung can hold at most ${LIMIT.series} contacts in series.`;
  let count=0,wide=false;
  walk(rung.logic,n=>{count++;if(n.t==='O'&&n.c.length>LIMIT.branches)wide=true});
  if(wide)return `A parallel group can have at most ${LIMIT.branches} branches.`;
  if(count>LIMIT.nodes)return `A rung can hold at most ${LIMIT.nodes} elements.`;
  if(rung.out.length>LIMIT.outs)return `A rung can drive at most ${LIMIT.outs} outputs.`;
  return '';
}

const last={ok:true,reason:'',id:null};
/* Runs a change on a copy. A refused change returns the argument itself and leaves the reason in ops.last. */
function change(p,fn){
  const q=copy(p),ids=idMaker(q);
  last.ok=true;last.reason='';last.id=null;
  const reason=fn(q,ids);
  if(reason){last.ok=false;last.reason=reason;last.id=null;return p}
  return q;
}
function finish(rung){normalizeRung(rung);return limitReason(rung)}
const contact=(spec,ids)=>{
  const t=CONTACT.includes(spec&&spec.t)?spec.t:'NO';
  return{id:ids('n'),t,a:String(spec&&spec.a!=null?spec.a:'?')};
};
function output(spec,ids){
  const t=[...COILS,...TIMERS,...COUNTERS].includes(spec&&spec.t)?spec.t:'OUT';
  const o={id:ids('o'),t,a:String(spec&&spec.a!=null?spec.a:'?')};
  if(TIMERS.includes(t)||COUNTERS.includes(t))o.pre=clampPre(spec.pre,TIMERS.includes(t)?10:1);
  return o;
}
const PRE_MAX=65535,clampPre=(v,d)=>Number.isFinite(+v)&&v!==''&&v!=null?Math.min(PRE_MAX,Math.max(1,Math.round(+v))):d;

/* at = {id,side:'before'|'after'} next to an element, or {id,index} inside a series, or {id:rungId} at the end */
function insertSeries(p,at,spec){
  return change(p,(q,ids)=>{
    const f=at&&locate(q,at.id);
    if(!f||f.out)return 'Choose a place in the logic of a rung.';
    const node=f.node||f.rung.logic,fresh=contact(spec,ids),before=at.side==='before';
    if(node.t==='S'){
      const i=Number.isInteger(at.index)?Math.max(0,Math.min(node.c.length,at.index)):before?0:node.c.length;
      node.c.splice(i,0,fresh);
    }else if(f.parent.t==='S')f.parent.c.splice(f.index+(before?0:1),0,fresh);
    else f.parent.c[f.index]={id:ids('n'),t:'S',c:before?[fresh,node]:[node,fresh]};
    last.id=fresh.id;
    return finish(f.rung);
  });
}
/* targets = one element id, or ids of neighbouring elements of one series */
function insertParallel(p,targets,spec){
  return change(p,(q,ids)=>{
    const list=[].concat(targets),found=list.map(id=>locate(q,id));
    if(!list.length||found.some(f=>!f||!f.node))return 'Select the element that the branch should bypass.';
    const rung=found[0].rung,top=rung.logic;
    let node=found[0].node,parent=found[0].parent;
    const fresh=contact(spec,ids);
    if(found.length>1){
      found.sort((a,b)=>a.index-b.index);
      if(!parent||parent.t!=='S'||found.some((f,i)=>f.parent!==parent||f.index!==found[0].index+i))
        return 'A branch can only go around neighbouring elements of one line.';
      if(found.length===parent.c.length){node=parent;parent=locate(q,node.id).parent}
      else{
        const run=parent.c.splice(found[0].index,found.length);
        parent.c.splice(found[0].index,0,{id:ids('n'),t:'O',c:[{id:ids('n'),t:'S',c:run},fresh]});
        last.id=fresh.id;return finish(rung);
      }
    }
    if(node===top){
      if(!top.c.length)return 'Add a contact first, then put a branch around it.';
      if(top.c.length===1&&top.c[0].t==='O')top.c[0].c.push(fresh);
      else top.c=[{id:ids('n'),t:'O',c:[{id:ids('n'),t:'S',c:top.c},fresh]}];
    }else if(node.t==='O')node.c.push(fresh);
    else if(parent.t==='O')parent.c.splice(parent.c.indexOf(node)+1,0,fresh);
    else parent.c[parent.c.indexOf(node)]={id:ids('n'),t:'O',c:[node,fresh]};
    last.id=fresh.id;
    return finish(rung);
  });
}
/* removes contacts, groups or outputs */
function remove(p,targets){
  return change(p,q=>{
    const touched=new Set();let any=false;
    for(const id of [].concat(targets)){
      const f=locate(q,id);
      if(!f)continue;
      if(f.out){
        if(f.rung.out.length<2)return 'A rung needs at least one output. Delete the rung instead.';
        f.rung.out.splice(f.index,1);
      }else if(f.node){
        if(f.parent)f.parent.c.splice(f.index,1);else f.node.c=[];
      }else continue;
      any=true;touched.add(f.rung);
    }
    if(!any)return 'Nothing is selected.';
    for(const rung of touched){const r=finish(rung);if(r)return r}
  });
}
function setNode(p,id,patch){
  return change(p,q=>{
    const f=locate(q,id);
    if(!f||!f.node||isGroup(f.node))return 'Select a contact.';
    if(!patch)return 'Nothing was changed.';
    if(patch.t!=null){if(!CONTACT.includes(patch.t))return 'That is not a contact type.';f.node.t=patch.t}
    if(patch.a!=null)f.node.a=String(patch.a);
    last.id=id;
  });
}
function setOut(p,id,patch){
  return change(p,q=>{
    const f=locate(q,id);
    if(!f||!f.out)return 'Select an output.';
    if(!patch)return 'Nothing was changed.';
    const o=f.out,t=patch.t!=null?patch.t:o.t;
    if(![...COILS,...TIMERS,...COUNTERS].includes(t))return 'That is not an output type.';
    const next={id:o.id,t,a:patch.a!=null?String(patch.a):o.a};
    if(TIMERS.includes(t))next.pre=clampPre(patch.pre!=null?patch.pre:TIMERS.includes(o.t)?o.pre:10,10);
    if(COUNTERS.includes(t))next.pre=clampPre(patch.pre!=null?patch.pre:COUNTERS.includes(o.t)?o.pre:1,1);
    f.rung.out[f.index]=next;last.id=id;
  });
}
/* after = id of the output to follow, or omitted for the last place */
function addOut(p,rungId,spec,after){
  return change(p,(q,ids)=>{
    const f=locate(q,rungId);
    if(!f||f.node||f.out)return 'Choose a rung.';
    if(f.rung.out.length>=LIMIT.outs)return `A rung can drive at most ${LIMIT.outs} outputs.`;
    const o=output(spec,ids),i=f.rung.out.findIndex(x=>x.id===after);
    f.rung.out.splice(i<0?f.rung.out.length:i+1,0,o);last.id=o.id;
  });
}
function addRung(p,afterId,spec){
  return change(p,(q,ids)=>{
    if(q.rungs.length>=LIMIT.rungs)return `A program can hold at most ${LIMIT.rungs} rungs.`;
    const rung={id:ids('r'),comment:'',logic:{id:ids('n'),t:'S',c:[]},out:[output(spec||{t:'OUT'},ids)]};
    const i=q.rungs.findIndex(r=>r.id===afterId);
    q.rungs.splice(i<0?q.rungs.length:i+1,0,rung);last.id=rung.id;
  });
}
/* a copy of the given rung (from any program) with new ids, placed after afterId */
function insertRung(p,afterId,source){
  return change(p,(q,ids)=>{
    if(!source)return 'There is no rung to paste.';
    if(q.rungs.length>=LIMIT.rungs)return `A program can hold at most ${LIMIT.rungs} rungs.`;
    const rung=copy(source);
    rung.id=ids('r');walk(rung.logic,n=>{n.id=ids('n')});rung.out.forEach(o=>{o.id=ids('o')});
    const i=q.rungs.findIndex(r=>r.id===afterId);
    q.rungs.splice(i<0?q.rungs.length:i+1,0,rung);last.id=rung.id;
  });
}
function duplicateRung(p,rungId){
  const f=locate(p,rungId);
  if(!f||f.node||f.out){last.ok=false;last.reason='Choose a rung.';last.id=null;return p}
  return insertRung(p,rungId,f.rung);
}
function removeRung(p,rungId){
  return change(p,q=>{
    const i=q.rungs.findIndex(r=>r.id===rungId);
    if(i<0)return 'Choose a rung.';
    q.rungs.splice(i,1);
  });
}
function moveRung(p,rungId,step){
  return change(p,q=>{
    const i=q.rungs.findIndex(r=>r.id===rungId),j=i+step;
    if(i<0)return 'Choose a rung.';
    if(!Number.isInteger(step)||!step)return 'Choose a direction.';
    if(j<0||j>=q.rungs.length)return step<0?'This is already the first rung.':'This is already the last rung.';
    const [r]=q.rungs.splice(i,1);q.rungs.splice(j,0,r);last.id=rungId;
  });
}
function setComment(p,rungId,text){
  return change(p,q=>{
    const r=q.rungs.find(r=>r.id===rungId);
    if(!r)return 'Choose a rung.';
    r.comment=String(text).slice(0,500);
  });
}
const ops={insertSeries,insertParallel,remove,setNode,setOut,addOut,addRung,insertRung,removeRung,moveRung,duplicateRung,setComment,locate,seriesLength,LIMIT,last};

/* ---------------- editor dialog ---------------- */
const DRAFT_KEY='evPlcDraft';
const NAMES={NO:'Normally open',NC:'Normally closed',P:'Rising edge',N:'Falling edge',OUT:'Coil',SET:'Set',RST:'Reset',TON:'On-delay timer',TOF:'Off-delay timer',CTU:'Up counter',CTR:'Ring counter'};
const IN_KINDS=[['NO','NO','Normally open contact'],['NC','NC','Normally closed contact'],['P','Rising','Rising edge contact'],['N','Falling','Falling edge contact']];
const OUT_KINDS=[['OUT','Coil','Output coil'],['SET','Set','Set coil'],['RST','Reset','Reset coil'],['TON','TON','On-delay timer'],['TOF','TOF','Off-delay timer'],['CTU','CTU','Up counter'],['CTR','CTR','Ring counter']];
/* Order and keys follow the maker's programming software: name, shortcut, short label, title. */
const TOOLS=[
  [['NO','F3','NO','Normally open contact'],['NC','F4','NC','Normally closed contact'],['P','sF1','Rising','Rising edge contact'],['N','sF2','Falling','Falling edge contact']],
  [['orNO','c3','OR NO','Normally open contact in parallel'],['orNC','c4','OR NC','Normally closed contact in parallel'],['orP','c5','OR Rise','Rising edge contact in parallel'],['orN','c6','OR Fall','Falling edge contact in parallel']],
  [['OUT','F9','Coil','Output coil'],['SET','sF3','Set','Set coil: latches on'],['RST','sF4','Reset','Reset coil'],['fun','F10','Function','Timer or counter instruction']],
  [['rung','n','New rung','New rung below the selected one'],['del','Del','Delete','Delete the selection']]
];
const LETTERS={n:'rung'};
const keyText=k=>k.replace(/^s(?=F)/,'Shift+').replace(/^c(?=\d)/,'Ctrl+').toUpperCase().replace('SHIFT','Shift').replace('CTRL','Ctrl').replace('DEL','Del');
const keyBadge=k=>k==='n'?'N':k.replace(/^s(?=F)/,'⇧').replace(/^c(?=\d)/,'^');
const ICON={
  NO:'<path d="M2 9h8.5M21.5 9H30"/><path class="le-b" d="M10.5 3v12M21.5 3v12"/><circle class="le-d" cx="3" cy="9" r="1.3"/><circle class="le-d" cx="29" cy="9" r="1.3"/>',
  NC:'<path d="M2 9h8.5M21.5 9H30"/><path class="le-b" d="M10.5 3v12M21.5 3v12"/><path d="M8.8 14.8 23.2 3.2"/><circle class="le-d" cx="3" cy="9" r="1.3"/><circle class="le-d" cx="29" cy="9" r="1.3"/>',
  P:'<path d="M2 9h6.5M23.5 9H30"/><path class="le-b" d="M8.5 3v12M23.5 3v12"/><path d="M16 13.4V4.8M13.2 7.8 16 4.8l2.8 3M13.8 13.4h4.4"/><circle class="le-d" cx="3" cy="9" r="1.3"/><circle class="le-d" cx="29" cy="9" r="1.3"/>',
  N:'<path d="M2 9h6.5M23.5 9H30"/><path class="le-b" d="M8.5 3v12M23.5 3v12"/><path d="M16 4.6v8.6M13.2 10.2 16 13.2l2.8-3M13.8 4.6h4.4"/><circle class="le-d" cx="3" cy="9" r="1.3"/><circle class="le-d" cx="29" cy="9" r="1.3"/>',
  par:'<path d="M2 4.5h28M5.5 4.5v8.5h5.5M26.5 4.5v8.5H21"/><path class="le-b" d="M11 9.5v7M21 9.5v7"/><circle class="le-d" cx="5.5" cy="4.5" r="1.5"/><circle class="le-d" cx="26.5" cy="4.5" r="1.5"/>',
  orNO:'<path class="le-dim" d="M2 4h28"/><path d="M5.5 4v9h6M26.5 4v9h-6"/><path class="le-b" d="M11.5 9v8M20.5 9v8"/><circle class="le-d" cx="5.5" cy="4" r="1.5"/><circle class="le-d" cx="26.5" cy="4" r="1.5"/>',
  orNC:'<path class="le-dim" d="M2 4h28"/><path d="M5.5 4v9h6M26.5 4v9h-6"/><path class="le-b" d="M11.5 9v8M20.5 9v8"/><path d="M10 16.5 22 9.5"/><circle class="le-d" cx="5.5" cy="4" r="1.5"/><circle class="le-d" cx="26.5" cy="4" r="1.5"/>',
  orP:'<path class="le-dim" d="M2 4h28"/><path d="M5.5 4v9h4.5M26.5 4v9H22"/><path class="le-b" d="M10 9v8M22 9v8"/><path d="M16 16v-6M14 12l2-2 2 2"/><circle class="le-d" cx="5.5" cy="4" r="1.5"/><circle class="le-d" cx="26.5" cy="4" r="1.5"/>',
  orN:'<path class="le-dim" d="M2 4h28"/><path d="M5.5 4v9h4.5M26.5 4v9H22"/><path class="le-b" d="M10 9v8M22 9v8"/><path d="M16 10v6M14 14l2 2 2-2"/><circle class="le-d" cx="5.5" cy="4" r="1.5"/><circle class="le-d" cx="26.5" cy="4" r="1.5"/>',
  OUT:'<path d="M2 9h7.5M22.5 9H30"/><ellipse class="le-f" cx="16" cy="9" rx="5.5" ry="5.5"/><path class="le-b" d="M12.2 3a6.8 6.8 0 0 0 0 12M19.8 3a6.8 6.8 0 0 1 0 12"/><circle class="le-d" cx="3" cy="9" r="1.3"/><circle class="le-d" cx="29" cy="9" r="1.3"/>',
  SET:'<path d="M2 9h6.5M23.5 9H30"/><ellipse class="le-f" cx="16" cy="9" rx="6.2" ry="5.6"/><path class="le-b" d="M11 3a6.8 6.8 0 0 0 0 12M21 3a6.8 6.8 0 0 1 0 12"/><text x="16" y="12.2">S</text><circle class="le-d" cx="3" cy="9" r="1.3"/><circle class="le-d" cx="29" cy="9" r="1.3"/>',
  RST:'<path d="M2 9h6.5M23.5 9H30"/><ellipse class="le-f" cx="16" cy="9" rx="6.2" ry="5.6"/><path class="le-b" d="M11 3a6.8 6.8 0 0 0 0 12M21 3a6.8 6.8 0 0 1 0 12"/><text x="16" y="12.2">R</text><circle class="le-d" cx="3" cy="9" r="1.3"/><circle class="le-d" cx="29" cy="9" r="1.3"/>',
  TON:'<path d="M1 6.5h4M1 12h4M27 6.5h4M27 12h4"/><rect class="le-f" x="5" y="2" width="22" height="14" rx="2"/><path d="M5 6h22"/><text x="16" y="13">TON</text>',
  CTU:'<path d="M1 6.5h4M1 12h4M27 6.5h4M27 12h4"/><rect class="le-f" x="5" y="2" width="22" height="14" rx="2"/><path d="M5 6h22"/><text x="16" y="13">CNT</text>',
  fun:'<path d="M1.5 6.5h4M1.5 12h4M26.5 6.5h4M26.5 12h4"/><rect class="le-f" x="5.5" y="2" width="21" height="14" rx="2"/><path d="M5.5 6h21"/><text x="16" y="13.2">FB</text>',
  rung:'<path class="le-b" d="M3.5 2v14M28.5 2v14"/><path class="le-dim" d="M3.5 5h25"/><path d="M3.5 12h7.5M21 12h7.5"/><circle class="le-f" cx="16" cy="12" r="4.5"/><path d="M16 9.6v4.8M13.6 12h4.8"/>',
  undo:'<path d="M9.5 6.2h9.2a4.6 4.6 0 0 1 0 9.2H13.5M9.5 6.2l3.6-3.4M9.5 6.2l3.6 3.4"/>',
  redo:'<path d="M22.5 6.2h-9.2a4.6 4.6 0 0 0 0 9.2h5.2M22.5 6.2l-3.6-3.4M22.5 6.2l-3.6 3.4"/>',
  del:'<path d="M9.5 5h13M13 5V3.2A1.2 1.2 0 0 1 14.2 2h3.6A1.2 1.2 0 0 1 19 3.2V5M11.2 5l.8 10.2a1.3 1.3 0 0 0 1.3 1.2h5.4a1.3 1.3 0 0 0 1.3-1.2L20.8 5M14.2 8v5.2M17.8 8v5.2"/>'
};
function icon(k){
  const i=ICON[k];if(!i)return'';
  return `<svg viewBox="0 0 32 18" width="32" height="18" aria-hidden="true">${i}</svg>`;
}
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const hex=i=>i.toString(16).toUpperCase();
const pad=(i,n)=>String(i).padStart(n,'0');
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const BANKS={
  input:['Inputs',range(16,i=>'P0000'+hex(i))],
  output:['Outputs',range(16,i=>'P0002'+hex(i))],
  memory:['Memory',range(16,i=>'M0000'+hex(i))],
  timer:['Timers',range(16,i=>'T'+pad(i,4))],
  counter:['Counters',range(16,i=>'C'+pad(i,4))],
  flag:['Flags',['F00000']]
};
function banksFor(t){
  if(CONTACT.includes(t))return['input','output','memory','timer','counter','flag'];
  if(TIMERS.includes(t))return['timer'];
  if(COUNTERS.includes(t))return['counter'];
  return t==='RST'?['output','memory','timer','counter']:['output','memory'];
}

let S=null,memoryDraft=null,clip=null,swallow=new Set();
const isOpen=()=>!!S;

/* The simulator page listens on window in the capture phase, so this gate has to be registered when the
   script loads, before those listeners. It does nothing unless the editor is open. */
if(typeof window!=='undefined'&&window.addEventListener){
  window.addEventListener('keydown',e=>{if(!S){swallow.delete(e.code);return}if(!(e.repeat&&!swallow.has(e.code)))swallow.add(e.code);e.stopImmediatePropagation();onKey(e)},true);
  /* only the releases of keys taken above: a key held since before the editor opened is released on the page */
  window.addEventListener('keyup',e=>{if(swallow.delete(e.code))e.stopImmediatePropagation()},true);
  window.addEventListener('keypress',e=>{if(S)e.stopImmediatePropagation()},true);
}

const core=()=>typeof LadderCore!=='undefined'?LadderCore:null;
const lint=()=>typeof LadderLint!=='undefined'?LadderLint:null;
const same=(a,b)=>!!a&&!!b&&JSON.stringify(a.rungs)===JSON.stringify(b.rungs);
const rungKey=r=>JSON.stringify([r.logic,r.out]);

function draftValidStructure(d){
  if(!d||d.version!==1||!Array.isArray(d.rungs))return false;
  const node=n=>!!n&&typeof n.id==='string'&&(isGroup(n)?Array.isArray(n.c)&&n.c.every(node):CONTACT.includes(n.t)&&typeof n.a==='string');
  const out=o=>!!o&&typeof o.id==='string'&&typeof o.a==='string'&&[...COILS,...TIMERS,...COUNTERS].includes(o.t);
  return d.rungs.every(r=>r&&typeof r.id==='string'&&node(r.logic)&&r.logic.t==='S'&&Array.isArray(r.out)&&r.out.every(out));
}
function readDraft(){
  if(memoryDraft){
    if(draftValidStructure(memoryDraft))return memoryDraft;
    memoryDraft=null;
  }
  try{
    const d=JSON.parse(localStorage.getItem(DRAFT_KEY));
    if(draftValidStructure(d))return d;
    localStorage.removeItem(DRAFT_KEY);
  }catch(e){}
  return null;
}
function keepDraft(p){
  const clean=p&&draftValidStructure(p)?copy(p):null;
  memoryDraft=clean;
  try{clean?localStorage.setItem(DRAFT_KEY,JSON.stringify(clean)):localStorage.removeItem(DRAFT_KEY)}catch(e){}
}

function buildDialog(dlg){
  dlg.setAttribute('aria-label',L('PLC 프로그램 편집기','PLC program editor'));
  /* the code font has no Hangul, so Korean labels name their font instead of falling back to the system's */
  if(isKo())dlg.style.setProperty('--le-mono','ui-monospace,"Cascadia Mono",SFMono-Regular,Consolas,Menlo,"Malgun Gothic",monospace');
  else dlg.style.removeProperty('--le-mono');
  dlg.innerHTML=`
  <div class="le-head">
    <h2>${L('PLC 프로그램','PLC Program')}</h2>
    <span class="le-state" role="status"></span>
    <button type="button" data-tool="undo" class="le-ic" title="${L('실행 취소','Undo')} (Ctrl+Z)" aria-label="${L('실행 취소','Undo')}">${icon('undo')}</button>
    <button type="button" data-tool="redo" class="le-ic" title="${L('다시 실행','Redo')} (Ctrl+Y)" aria-label="${L('다시 실행','Redo')}">${icon('redo')}</button>
    <button type="button" data-act="close" class="le-close">${L('닫기','Close')}</button>
  </div>
  <div class="le-tools" role="toolbar" aria-label="${L('래더 도구','Ladder tools')}">
    ${TOOLS.map(g=>`<div class="le-group">${g.map(([k,key,label,title])=>
      `<button type="button" data-tool="${k}" title="${T(title)} (${keyText(key)})" aria-label="${T(title)}">${icon(k)}<span>${T(label)}</span><kbd>${keyBadge(key)}</kbd></button>`).join('')}</div>`).join('')}
  </div>
  <div class="le-body">
    <div class="le-diagram" tabindex="-1" aria-label="${L('래더 도면. 방향키로 선택을 옮깁니다.','Ladder diagram. Arrow keys move the selection.')}"></div>
    <div class="le-panel"></div>
  </div>
  <div class="le-foot">
    <button type="button" data-act="original" title="${L('원본 프로그램으로 복원','Restore the original program')}"><svg class="le-bico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.2 8a5.8 5.8 0 1 0 1.9-4.3L2.2 5.4"/><path d="M2.2 2.2v3.2h3.2"/></svg>${L('원본 복원','Restore')}</button>
    <span class="le-msg" role="status" aria-live="polite"></span>
    <button type="button" data-act="write" class="le-write" title="${L('PLC에 쓰기','Write to the PLC')} (Ctrl+Enter)"><svg class="le-bico" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="7.5" width="12" height="6.5" rx="1.6"/><path d="M8 1.8v5.5M5.6 5.1 8 7.5l2.4-2.4M4.8 10.8h.01M7.3 10.8h.01M10.2 10.8h1.5"/></svg>${L('PLC에 쓰기','Write to PLC')}</button>
  </div>
  <div class="le-ask" hidden></div>`;
}
function relabel(){
  if(!S)return;
  commitFields();S.leaving?.();
  const d=document.createElement('dialog');
  buildDialog(d);
  S.dlg.setAttribute('aria-label',d.getAttribute('aria-label'));
  S.dlg.style.setProperty('--le-mono',d.style.getPropertyValue('--le-mono'));
  S.el.diagram.setAttribute('aria-label',d.querySelector('.le-diagram').getAttribute('aria-label'));
  for(const selector of ['.le-head','.le-tools','.le-foot'])S.dlg.querySelector(selector).replaceWith(d.querySelector(selector));
  if(S.answers)for(const part of S.dlg.children)if(part!==S.el.ask)part.inert=true;
  S.el.state=S.dlg.querySelector('.le-state');S.el.msg=S.dlg.querySelector('.le-msg');
  refresh(true);
}
function open(opt){
  if(S)return;
  document.querySelectorAll('#plcEditor.is-closing').forEach(old=>{try{if(old.open)old.close()}catch{}old.remove()});
  const running=copy(opt.program),original=copy(opt.original||opt.program),draft=readDraft();
  const dlg=document.createElement('dialog');
  dlg.id='plcEditor';buildDialog(dlg);
  document.body.appendChild(dlg);
  S={opt,dlg,running,original,p:draft||copy(running),sel:null,anchor:null,side:'after',history:[],redo:[],
     issues:[],effects:[],sheet:false,touch:false,fresh:null,cancelAsk:null,timer:0,liveKeys:'',returnFocus:document.activeElement};
  const q=s=>dlg.querySelector(s);
  S.el={diagram:q('.le-diagram'),panel:q('.le-panel'),msg:q('.le-msg'),state:q('.le-state'),ask:q('.le-ask')};
  if(typeof EV_I18N==='object')S.unsubscribe=EV_I18N?.onChange?.(relabel);
  S.view=LadderView.create(S.el.diagram,{symbols:opt.symbols||{},name:opt.name,note:opt.note,onPick,onOpen:e=>{onPick(e);focusAddress()}});
  dlg.addEventListener('click',()=>S?.leaving?.(),true);           /* an edited comment is stored before the click it was left with acts */
  dlg.addEventListener('click',onClick);
  dlg.addEventListener('change',onChange);
  dlg.addEventListener('pointerdown',e=>{if(!S)return;S.touch=e.pointerType==='touch';S.shift=e.shiftKey;S.held=true},true);
  for(const up of ['pointerup','pointercancel'])dlg.addEventListener(up,()=>{if(S){S.held=false;const f=S.leaving;if(f)setTimeout(f,40)}},true);
  dlg.addEventListener('cancel',e=>{e.preventDefault();escape()});
  dlg.addEventListener('close',()=>close());
  dlg.showModal();
  const first=S.p.rungs[0];
  S.sel=first?firstElement(first):null;S.anchor=S.sel;S.gap=null;
  refresh(true);
  focusDiagram();
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){
    dlg.classList.add('is-visible');
  }else{
    requestAnimationFrame(()=>requestAnimationFrame(()=>{if(S&&S.dlg===dlg)dlg.classList.add('is-visible')}));
  }
  if(draft&&!same(draft,running))say(L('쓰지 않은 편집본을 불러왔습니다.','Restored unwritten draft.'));
  S.timer=setInterval(tick,66);
}

function close(){
  if(!S)return;
  const s=S;
  commitFields();
  S=null;
  s.unsubscribe?.();clearInterval(s.timer);
  keepDraft(same(s.p,s.running)?null:s.p);
  const finish=()=>{
    s.view.destroy();
    if(s.dlg.open)s.dlg.close();
    s.dlg.remove();
    if(s.returnFocus&&s.returnFocus.focus&&document.contains(s.returnFocus))s.returnFocus.focus({preventScroll:true});
    if(s.opt.onClose)s.opt.onClose();
  };
  if(matchMedia('(prefers-reduced-motion:reduce)').matches||!s.dlg.open){finish();return}
  s.dlg.classList.add('is-closing');
  s.dlg.classList.remove('is-visible');
  setTimeout(finish,180);
}

/* ---- selection ---- */
const firstElement=r=>{let id=null;walk(r.logic,n=>{if(!id&&!isGroup(n))id=n.id});return id||r.out[0].id};
const info=id=>id?locate(S.p,id):null;
const curRung=()=>{const f=info(S.sel);return f?f.rung:S.p.rungs[S.p.rungs.length-1]||null};
/* ids covered by the selection: one element, or a run of neighbours from anchor to sel */
function selection(){
  const a=info(S.anchor),b=info(S.sel);
  if(!b)return[];
  if(a&&a.node&&b.node&&a.parent&&a.parent===b.parent&&a.parent.t==='S'&&a.index!==b.index){
    const [i,j]=[a.index,b.index].sort((x,y)=>x-y);
    return a.parent.c.slice(i,j+1).map(n=>n.id);
  }
  return[S.sel];
}
function select(id,extend){
  const before=S.sel;
  if(extend&&before&&id){
    /* extend along one line, climbing out of branches when needed */
    const a=info(S.anchor||before);let t=info(id);
    while(t&&t.node&&a&&a.parent&&t.parent!==a.parent)t=t.parent?info(t.parent.id):null;
    if(a&&a.node&&a.parent&&a.parent.t==='S'&&t&&t.parent===a.parent){S.anchor=a.node.id;S.sel=t.node.id}
    else S.sel=S.anchor=id;
  }else S.sel=S.anchor=id;
  S.fresh=null;S.gap=null;
  paintSelection();drawPanel();updateTools();
}
/* grid positions of every contact and output, used by the arrow keys */
function grid(){
  const cells=[];let y=0;
  for(const rung of S.p.rungs){
    const size=n=>n.t==='S'?n.c.reduce((s,c)=>{const z=size(c);return[s[0]+z[0],Math.max(s[1],z[1])]},[0,1])
      :n.t==='O'?n.c.reduce((s,c)=>{const z=size(c);return[Math.max(s[0],z[0]),s[1]+z[1]]},[0,0]):[1,1];
    const place=(n,x,row)=>{
      if(n.t==='S')for(const c of n.c){place(c,x,row);x+=size(c)[0]}
      else if(n.t==='O')for(const c of n.c){place(c,x,row);row+=size(c)[1]}
      else cells.push({id:n.id,x,y:row,rung:rung.id});
    };
    place(rung.logic,0,y);
    rung.out.forEach((o,i)=>cells.push({id:o.id,x:100,y:y+i,rung:rung.id}));
    y+=Math.max(size(rung.logic)[1],rung.out.length);
  }
  return cells;
}
function moveCursor(dx,dy,extend){
  const cells=grid();if(!cells.length)return;
  const f=info(S.sel);
  let at=cells.find(c=>c.id===S.sel);
  if(!at){
    /* a group or a rung is selected: start from its first contact */
    let id=null;
    if(f&&f.node)walk(f.node,n=>{if(!id&&!isGroup(n))id=n.id});
    at=cells.find(c=>c.id===id)||cells.find(c=>f&&c.rung===f.rung.id)||cells[0];
    return select(at.id);
  }
  let best=null,score=1e9;
  for(const c of cells){
    if(c===at)continue;
    let s;
    if(dx){if(c.y!==at.y&&c.rung!==at.rung)continue;if((c.x-at.x)*dx<=0)continue;s=Math.abs(c.x-at.x)*10+Math.abs(c.y-at.y)}
    /* up and down stay among the contacts or among the outputs */
    else{if((c.y-at.y)*dy<=0||(c.x>=100)!==(at.x>=100))continue;s=Math.abs(c.y-at.y)*1000+Math.abs(c.x-at.x)}
    if(s<score){best=c;score=s}
  }
  if(best){select(best.id,extend);focusDiagram();reveal()}
}

function onPick(e){
  if(!S||!e)return;
  const shift=S.shift||e.event&&e.event.shiftKey;
  commitFields();
  if(e.kind==='comment')return editComment(e);
  if(e.kind==='gap'){
    const f=info(e.id);
    if(!f||!f.node)return;
    const side=e.side==='before'?'before':'after';
    /* the rung stays current while a place between two elements is marked */
    let near=null;walk(f.node,n=>{if(!near&&!isGroup(n))near=n.id});
    S.sel=S.anchor=near||f.rung.id;S.fresh=null;
    S.gap={id:e.id,index:e.index,side};
    paintSelection();drawPanel();updateTools();
    say(L('삽입 위치를 선택했습니다. 넣을 접점을 골라 주세요.','Insert point selected. Choose a tool.'));
  }else if(e.kind==='rung')select(e.rungId||e.id);
  else select(e.id,shift);
  if(narrow())openSheet(true);
  const a=document.activeElement;
  if(!S.dlg.contains(a)||a.closest('.le-panel'))focusDiagram();
}

/* ---- a rung's comment, written straight on the diagram ---- */
function editComment(e){
  const r=S.p.rungs.find(r=>r.id===e.rungId);if(!r)return;
  if(S.sel!==r.id&&curRung()!==r)select(r.id);
  const box=S.el.diagram.querySelector('.lv'),line=document.createElement('input');
  line.className='lv-comedit';line.dataset.field='comment';line.dataset.rung=r.id;line.maxLength=500;line.autocomplete='off';
  const displayed=r.comment&&S.opt.note?S.opt.note(r.comment):r.comment||'';
  line.value=line.defaultValue=displayed;line.placeholder=L('주석','Comment');line.setAttribute('aria-label',L(`렁 ${S.p.rungs.indexOf(r)+1} 주석`,'Comment of rung '+(S.p.rungs.indexOf(r)+1)));
  line.style.left=box.scrollLeft+4+'px';line.style.top=e.y-1+'px';line.style.width=box.clientWidth-8+'px';
  const done=()=>{if(S?.leaving===done)S.leaving=null;if(!line.isConnected)return;const v=line.value,changed=v.trim()!==displayed.trim();line.onblur=null;line.remove();if(S&&changed&&!line.dropped)commit(ops.setComment(S.p,r.id,v.trim()));if(S)write.disabled=!S.dirty};
  const write=S.dlg.querySelector('.le-write');line.oninput=()=>{write.disabled=false};
  /* storing redraws the diagram, so it waits until the press that took the focus away has become a click */
  line.onblur=()=>{if(!S)return;S.leaving=done;if(!S.held)setTimeout(done,40)};line.finish=done;box.appendChild(line);line.focus({preventScroll:true});line.setSelectionRange(line.value.length,line.value.length);
}

/* ---- history ---- */
const snapshot=()=>({p:S.p,sel:S.sel,anchor:S.anchor});
/* every change of the program goes through here or travel() */
function commit(next,sel){
  if(next===S.p){if(!ops.last.ok)say(ops.last.reason,true);return false}
  if(same(next,S.p))return false;
  S.history.push(snapshot());
  if(S.history.length>300)S.history.shift();
  S.redo=[];S.p=next;S.gap=null;
  if(sel!==undefined)S.sel=S.anchor=sel;
  say('');
  refresh();
  return true;
}
function travel(from,to){
  if(!from.length)return say(from===S.history?L('취소할 작업이 없습니다.','Nothing to undo.'):L('다시 실행할 작업이 없습니다.','Nothing to redo.'));
  const s=from.pop();
  to.push(snapshot());
  S.p=s.p;S.sel=s.sel;S.anchor=s.anchor;S.fresh=null;S.gap=null;
  say('');refresh();
}

/* ---- editing ---- */
function freeAddress(kind,p){
  const used=usedAddresses(p),list=BANKS[kind][1];
  return list.find(a=>!used.has(a)&&!(S.opt.symbols||{})[a])||list.find(a=>!used.has(a))||list[0];
}
function usedAddresses(p){
  const used=new Set();
  for(const r of p.rungs){walk(r.logic,n=>{if(n.a)used.add(n.a)});r.out.forEach(o=>used.add(o.a))}
  return used;
}
function tool(k,side){
  if(!S)return;
  commitFields();
  side=side||S.side;
  if(k==='undo')return travel(S.history,S.redo);
  if(k==='redo')return travel(S.redo,S.history);
  if(k==='del')return del();
  if(k==='fun')return instruction();
  let or=null;if(/^or(NO|NC|P|N)$/.test(k)){or=k.slice(2);k='par'}
  const f=info(S.sel),rung=curRung();
  if(k==='rung'){
    const next=ops.addRung(S.p,rung&&rung.id),id=locate(next,ops.last.id)?.rung?.out[0]?.id;
    if(commit(next,id)){
      S.fresh=id;inserted(L('렁을 추가했습니다 — 출력 주소를 고른 뒤 접점을 넣어 주세요.','Rung added — pick an output, then add contacts.'));
    }
    return;
  }
  if(!rung){say(L('먼저 렁을 추가해 주세요.','Add a rung first.'),true);return}
  let next;
  if(CONTACT.includes(k)){
    if(S.gap)next=ops.insertSeries(S.p,S.gap,{t:k});
    else if(f&&f.out)next=ops.insertSeries(S.p,{id:rung.logic.id,side:'after'},{t:k});
    else if(f&&f.node){
      const ids=selection(),edge=side==='before'?ids[0]===S.sel?S.sel:ids[0]:ids[ids.length-1];
      next=ops.insertSeries(S.p,{id:edge,side},{t:k});
    }else next=ops.insertSeries(S.p,{id:rung.id,side},{t:k});
  }else if(k==='par'){
    if(!f||!f.node||S.gap)return say(L('OR 분기를 추가할 접점을 먼저 선택해 주세요.','Select a contact first to add an OR branch.'),true);
    next=ops.insertParallel(S.p,selection(),{t:or||'NO'});
  }else{
    const spec={t:k};
    if(TIMERS.includes(k))spec.a=freeAddress('timer',S.p);
    if(COUNTERS.includes(k))spec.a=freeAddress('counter',S.p);
    /* a rung that only has an unaddressed coil takes the new type instead of a second output */
    const only=rung.out.length===1&&rung.out[0].a==='?'?rung.out[0]:null;
    if(only){next=ops.setOut(S.p,only.id,spec);ops.last.id=only.id}
    else next=ops.addOut(S.p,rung.id,spec,f&&f.out?f.out.id:undefined);
  }
  const id=ops.last.id;
  if(next===S.p||JSON.stringify(next)===JSON.stringify(S.p)){if(!ops.last.ok)say(ops.last.reason,true);return}
  S.history.push(snapshot());S.redo=[];S.p=next;S.sel=S.anchor=id;S.fresh=id;S.side='after';S.gap=null;
  say('');refresh();inserted();
}
/* Function instruction typed the way it is written on a ladder: TON T0000 10, CTR C0000 2. */
const FUNCS=[['TON','On-delay timer'],['TOF','Off-delay timer'],['CTU','Up counter'],['CTR','Ring counter']];
function readInstruction(text){
  const m=/^(TON|TOF|CTU|CTR)(?:\s+([TC]?\d{1,4}))?(?:\s+(\d+))?$/.exec(String(text).trim().toUpperCase().replace(/[,\s]+/g,' '));
  if(!m)return {error:L('TON T0000 10 또는 CTR C0000 2처럼 입력해 주세요.','Write it as TON T0000 10 or CTR C0000 2.')};
  const timer=TIMERS.includes(m[1]),letter=timer?'T':'C';
  if(m[2]&&/^[TC]/.test(m[2])&&m[2][0]!==letter)return {error:L(`${m[1]}에는 ${letter}로 시작하는 주소가 필요합니다.`,`${m[1]} needs a ${letter} address.`)};
  const a=m[2]?letter+m[2].replace(/^[TC]/,'').padStart(4,'0'):freeAddress(timer?'timer':'counter',S.p);
  if(!BANKS[timer?'timer':'counter'][1].includes(a))return {error:L(`${a} 주소는 쓸 수 없습니다.`,`${a} is not available here.`)};
  if(m[3]!==undefined&&(+m[3]<1||+m[3]>PRE_MAX))return {error:L(`설정값은 1–${PRE_MAX} 사이로 입력해 주세요.`,`Enter a preset from 1 to ${PRE_MAX}.`)};
  return {t:m[1],a,pre:m[3]===undefined?(timer?10:2):+m[3]};
}
function instruction(){
  const f=info(S.sel),o=f&&f.out,old=o&&o.pre!=null?`${o.t} ${o.a} ${o.pre}`:'';
  ask(L('타이머·카운터 명령어','Function instruction'),`<p>${L('형식: <b>TON T0000 10</b> 또는 <b>CTR C0000 2</b> · 타이머 단위 0.1초','Format: <b>TON T0000 10</b> or <b>CTR C0000 2</b> · Timer unit: 0.1 s')}</p>
    <input class="le-ins" data-first value="${esc(old)}" placeholder="TON T0000 10" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${L('명령어','Instruction')}">
    <div class="le-row">${FUNCS.map(([t,n])=>`<button type="button" data-ins="${t}" title="${T(n)}">${t}</button>`).join('')}</div><p class="le-ins-msg" role="alert"></p>`,
    [{label:L('취소','Cancel')},{label:L('확인','OK'),main:true,keep:true,run:applyInstruction}]);
}
function applyInstruction(){
  const box=S.el.ask.querySelector('.le-ins'),r=readInstruction(box.value);
  if(r.error){S.el.ask.querySelector('.le-ins-msg').textContent=r.error;box.focus();return}
  const f=info(S.sel),rung=curRung();closeAsk();
  if(!rung)return say(L('먼저 렁을 추가해 주세요.','Add a rung first.'),true);
  const spec={t:r.t,a:r.a,pre:r.pre},into=f&&f.out&&(f.out.pre!=null||f.out.a==='?')?f.out:rung.out.length===1&&rung.out[0].a==='?'?rung.out[0]:null;
  const next=into?ops.setOut(S.p,into.id,spec):ops.addOut(S.p,rung.id,spec,f&&f.out?f.out.id:undefined),id=into?into.id:ops.last.id;
  if(next===S.p)return say(ops.last.ok?'':ops.last.reason,!ops.last.ok);
  commit(next,id);say(L(`${r.t} ${r.a} ${r.pre} 입력 완료`,`${r.t} ${r.a} ${r.pre} set.`));focusDiagram()
}
function inserted(text){
  say(text||L('목록에서 신호를 선택해 주세요.','Select a signal from the list.'));
  if(narrow())openSheet(true);
  if(!S.touch)focusAddress();else focusDiagram();
  reveal();
  setTimeout(()=>{if(S)reveal()},60);
}
function focusAddress(){
  if(!S)return;
  if(narrow())openSheet(true);
  const el=S.el.panel.querySelector('[data-field=a]');
  if(el){el.focus({preventScroll:true});el.select()}
}
function del(){
  const ids=selection();
  if(!ids.length)return say(L('선택한 항목이 없습니다.','Nothing selected.'),true);
  const f=info(ids[0]);
  if(!f)return say(L('선택한 항목이 없습니다.','Nothing selected.'),true);
  if(!f.node&&!f.out)return delRung();
  if(f.out&&f.rung.out.length<2)return say(L('렁에는 출력이 하나 이상 있어야 합니다. 통째로 지우려면 렁 삭제를 눌러 주세요.','A rung needs at least one output. Use Delete rung to remove the whole line.'),true);
  /* keep the cursor near the removed element */
  const cells=grid().filter(c=>c.rung===f.rung.id);
  const i=Math.max(0,cells.findIndex(c=>c.id===S.sel));
  const next=ops.remove(S.p,ids);
  if(next===S.p)return say(ops.last.reason,true);
  const rest=cells.filter(c=>locate(next,c.id));
  commit(next,rest.length?rest[Math.min(i,rest.length-1)].id:f.rung.id);
  focusDiagram();reveal();
}
function delRung(){
  const r=curRung();if(!r)return;
  const i=S.p.rungs.findIndex(x=>x.id===r.id);
  const next=ops.removeRung(S.p,r.id),n=next.rungs[Math.min(i,next.rungs.length-1)];
  if(commit(next,n?firstElement(n):null))say(L('렁을 삭제했습니다. 실행 취소로 되돌릴 수 있습니다.','Rung deleted. Press Undo to restore.'));
}
function rungAction(k){
  const r=curRung();if(k==='paste'){
    if(!clip)return say(L('먼저 렁을 복사해 주세요.','Copy a rung first.'),true);
    const next=ops.insertRung(S.p,r&&r.id,clip),id=ops.last.id;
    if(commit(next,next===S.p?undefined:firstElement(locate(next,id).rung))){focusDiagram();reveal();say(L('렁을 붙여넣었습니다.','Rung pasted.'))}
    return;
  }
  if(!r)return;
  if(k==='copy'){clip=copy(r);drawPanel();return say(L('렁을 복사했습니다. 붙여넣으면 선택한 렁 아래에 들어갑니다.','Rung copied. Paste puts it below the selected rung.'))}
  if(k==='up'||k==='down'){if(commit(ops.moveRung(S.p,r.id,k==='up'?-1:1))){focusDiagram();reveal()}return}
  if(k==='delete')return delRung();
}
/* the signal name of an address, as shown on the page */
const nameOf=a=>{const s=(S.opt.symbols||{})[a]||'';return s&&S.opt.name?S.opt.name(s):s};
function setAddress(text){
  const f=info(S.sel),el=f&&(f.out||f.node);
  if(!el||isGroup(el))return false;
  const got=parseAddress(text);
  if(!got.ok){say(got.message||L('주소 형식이 아닙니다.','That is not an address.'),true);return false}
  const banks=banksFor(el.t);
  if(!banks.includes(got.kind)){
    say(L(`${T(NAMES[el.t])}에는 ${got.a} 주소를 쓸 수 없습니다. 쓸 수 있는 종류: ${banks.map(b=>T(BANKS[b][0])).join(', ')}`,`${NAMES[el.t]} cannot use ${got.a}. Choose from ${banks.map(b=>BANKS[b][0].toLowerCase()).join(', ')}.`),true);return false;
  }
  S.fresh=null;
  if(got.a!==el.a)commit((f.out?ops.setOut:ops.setNode)(S.p,el.id,{a:got.a}),el.id);
  const name=nameOf(got.a);say(L(`주소 지정: ${got.a}${name?' '+name:''}`,`${got.a}${name?' '+name:''} set.`));
  return true;
}
function parseAddress(text){
  const c=core();
  if(c&&c.parseAddress)return c.parseAddress(text);
  return{ok:false,message:L('주소를 검사할 수 없습니다.','Addresses cannot be checked: the ladder core is not loaded.')};
}
/* a half typed field is applied before anything else happens */
function commitFields(){
  if(!S)return;
  const el=document.activeElement;
  if(el&&el.finish)return el.finish();
  if(el&&S.el.panel&&S.el.panel.contains(el)&&el.dataset.field&&el.value!==el.defaultValue)applyField(el);
}
function applyField(el){
  const field=el.dataset.field;
  const before=el.defaultValue;
  if(field==='a'){
    const text=el.value.trim();
    if(!text||!setAddress(text)){el.value=before;return false}
    el.defaultValue=el.value;return true;
  }
  el.defaultValue=el.value;
  if(field==='comment'){const r=curRung();if(r)commit(ops.setComment(S.p,r.id,el.value.trim()))}
  else if(field==='pre'){
    const f=info(S.sel);if(!f||!f.out)return;
    const timer=TIMERS.includes(f.out.t),v=Number(el.value);
    const raw=Math.round(timer?v*10:v);
    if(el.value.trim()===''||!(raw>=1&&raw<=PRE_MAX)){
      el.value=el.defaultValue=before;
      const span=timer?`0.1–${PRE_MAX/10}`:`1–${PRE_MAX}`;
      return say(L(`설정값은 ${span}${timer?'초':''} 사이로 입력해 주세요.`,`Enter a preset of ${span}${timer?' s':''}.`),true);
    }
    /* what is kept can be rounder than what was typed */
    if(!commit(ops.setOut(S.p,f.out.id,{pre:raw}),f.out.id))el.value=el.defaultValue=String(timer?raw/10:raw);
  }
}

/* ---- checks, state, drawing ---- */
function check(){
  const c=core(),l=lint();
  try{S.issues=c&&c.validate?c.validate(S.p):[]}catch(e){S.issues=[{level:'error',rungId:null,id:null,message:'The program could not be checked.'}]}
  /* an element that has no address yet gets a plainer sentence */
  S.issues=S.issues.map(i=>{
    const f=i.id&&locate(S.p,i.id),el=f&&(f.out||f.node);
    return{...i,message:el&&el.a==='?'?L(`렁 ${f.rungIndex+1}: ${f.out?'출력':'접점'} 주소를 골라 주세요.`,`Rung ${f.rungIndex+1}: choose an address for this ${f.out?'output':'contact'}.`):T(i.message)};
  });
  try{S.effects=l&&l.effects&&!S.issues.some(i=>i.level==='error')?l.effects(S.p):[]}catch(e){S.effects=[]}
}
function refresh(first){
  if(S.sel&&!info(S.sel)){const r=S.p.rungs[0];S.sel=S.anchor=r?firstElement(r):null}
  if(S.anchor&&!info(S.anchor))S.anchor=S.sel;
  check();
  S.view.setProgram(S.p);
  S.view.setIssues(S.issues);
  paintSelection();drawPanel();updateTools();
  S.dirty=!same(S.p,S.running);
  const state=S.dirty?['dirty',L('쓰지 않은 변경 있음','Unsaved changes')]:same(S.running,S.original)?['original',L('기본 프로그램','Default program')]:['own',L('수정된 프로그램','Custom · Active')];
  S.el.state.dataset.state=state[0];S.el.state.textContent=state[1];
  S.dlg.querySelector('.le-write').disabled=!S.dirty;
  if(!first)keepDraft(same(S.p,S.running)?null:S.p);
  S.liveKeys='';tick();
}
function paintSelection(){
  const ids=selection();
  S.view.select(S.sel);
  /* extra marks for a run of several elements, if the view exposes element ids */
  S.el.diagram.querySelectorAll('.le-run,.le-gap-on').forEach(n=>n.classList.remove('le-run','le-gap-on'));
  if(S.gap){
    S.view.select(null);
    for(const n of S.el.diagram.querySelectorAll('.lv-gap'))if(n.__lv&&n.__lv.id===S.gap.id&&n.__lv.index===S.gap.index)n.classList.add('le-gap-on');
    return;
  }
  if(ids.length>1)for(const id of ids){
    /* a parallel group in the run is marked through its contacts */
    const f=info(id),inner=new Set();
    if(f&&f.node)walk(f.node,n=>inner.add(n.id));
    for(const n of items())if(inner.has(n.__lv.id))n.classList.add('le-run');
  }
}
const items=()=>[...S.el.diagram.querySelectorAll('.lv-item')].filter(n=>n.__lv);
const itemOf=id=>items().find(n=>n.__lv.id===id);
function focusDiagram(){
  if(!S)return;
  const n=!S.gap&&S.sel&&itemOf(S.sel);
  (n||S.el.diagram).focus({preventScroll:true});
}
/* brings the selection into view, moving no further than needed */
function reveal(){
  const n=S.sel&&itemOf(S.sel);
  if(!n)return;
  const box=S.el.diagram.querySelector('.lv'),mark=n.querySelector('.lv-box')||n.querySelector('.lv-selbar');
  if(!box||!mark)return n.scrollIntoView&&n.scrollIntoView({block:'nearest',inline:'nearest'});
  const b=mark.getBoundingClientRect(),r=box.getBoundingClientRect(),rail=box.querySelector('.lv-mbg');
  if(n.__lv.kind!=='rung'){
    const left=r.left+(rail?rail.getBoundingClientRect().width:0);
    if(b.left<left)box.scrollLeft-=left-b.left+8;
    else if(b.right>r.left+box.clientWidth)box.scrollLeft+=b.right-r.left-box.clientWidth+8;
  }
  if(b.top<r.top)box.scrollTop-=r.top-b.top+24;
  else if(b.bottom>r.top+box.clientHeight)box.scrollTop+=b.bottom-r.top-box.clientHeight+24;
}
function updateTools(){
  const f=info(S.sel),set=(k,off)=>{const b=S.dlg.querySelector(`[data-tool="${k}"]`);if(b)b.disabled=off};
  set('undo',!S.history.length);set('redo',!S.redo.length);
  set('del',!f);for(const k of ['orNO','orNC','orP','orN'])set(k,!(f&&f.node)||!!S.gap);
  S.dlg.querySelectorAll('[data-side]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.side===S.side)));
}
function messagesHtml(){
  /* an element just added is asked for its signal in the footer, not reported as a fault */
  const asked=i=>{const f=i.id&&i.id===S.sel&&info(i.id),e=f&&(f.out||f.node);return !!e&&e.a==='?'};
  const rows=[...S.issues.filter(i=>!asked(i)).map(i=>({kind:i.level,text:i.message,rung:i.rungId,id:i.id})),
              ...S.effects.map(e=>({kind:e.level,text:e.message,rung:e.rungId}))];
  if(!rows.length)return'';
  const label={error:L('오류','Error'),warning:L('경고','Warning'),danger:L('위험','Danger'),note:L('참고','Note')};
  const order={error:0,danger:1,warning:2,note:3};
  rows.sort((a,b)=>order[a.kind]-order[b.kind]);
  return rows.map(r=>`<button type="button" class="le-issue ${r.kind}" data-goto="${esc(r.id||r.rung||'')}"><b>${label[r.kind]||label.note}</b><span>${esc(r.text)}</span></button>`).join('');
}
function chooserHtml(el){
  const used=usedAddresses(S.p),symbols=S.opt.symbols||{};
  return banksFor(el.t).map(bank=>{
    const [title,list]=BANKS[bank];
    const rows=list.map(a=>{
      const name=symbols[a]||'',free=!used.has(a)&&bank!=='flag'&&!(bank==='input'&&!name);
      const spare=!used.has(a)&&!name&&bank!=='flag';
      return{a,name,free:bank==='input'?false:free,note:used.has(a)?'in use':bank==='input'&&!name?'not wired':spare?'free':name&&bank!=='flag'?'not used':'',show:!!name||used.has(a)};
    });
    /* named and used addresses first, then the first few free ones */
    let spare=0;
    const all=S.allBanks&&S.allBanks.has(bank);
    const shown=rows.filter(r=>all||r.show&&!(r.name==='Unused'&&!used.has(r.a))||r.a===el.a||(!r.name&&bank!=='input'&&!rows.some(q=>q.show)&&spare++<3));
    return`<div class="le-bank"><h4>${T(title)}</h4>${shown.map(r=>
      `<button type="button" data-addr="${r.a}" class="${r.a===el.a?'on':''}${r.note==='free'?' free':''}" aria-pressed="${r.a===el.a}"><span>${esc(nameOf(r.a)||r.a)}</span><code>${r.name?r.a:''}</code></button>`).join('')}${
      shown.length<rows.length?`<button type="button" class="le-more" data-bank="${bank}">${L('더 보기','More')}</button>`:''}</div>`;
  }).join('');
}
function drawPanel(){
  const panel=S.el.panel,f=info(S.sel),rung=curRung(),symbols=S.opt.symbols||{};
  const keep=panel.querySelector('.le-scroll'),top=keep&&panel.dataset.for===S.sel?keep.scrollTop:0;
  panel.dataset.for=S.sel||'';
  const el=f&&(f.out||f.node),run=selection().length;
  let title=L('선택 없음','Nothing selected'),body='',add='';
  const pi={
    before:'<svg class="le-bico" viewBox="0 0 16 16" aria-hidden="true"><path d="M12.5 3.5v9M2 8h7.5M5 5 2 8l3 3"/></svg>',
    after:'<svg class="le-bico" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5v9M6.5 8H14M11 5l3 3-3 3"/></svg>',
    par:'<svg class="le-bico" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 5h13M4.2 5v6h7.6V5M6.8 8.8v4.4M9.2 8.8v4.4"/></svg>',
    del:'<svg class="le-bico" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.7 8.5h5.6l.7-8.5M6.8 7v3.8M9.2 7v3.8"/></svg>',
    series:'<svg class="le-bico" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 8h4M10.5 8h4M5.5 4.5v7M10.5 4.5v7"/></svg>',
    out:'<svg class="le-bico" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 8h3.5M11 8h3.5M6.5 4.5a4 4 0 0 0 0 7M9.5 4.5a4 4 0 0 1 0 7"/></svg>',
    rung:'<svg class="le-bico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3v10M14 3v10M2 8h12M8 5v6"/></svg>',
    up:'<svg class="le-bico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7"/></svg>',
    down:'<svg class="le-bico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.5v9M4.5 9 8 12.5 11.5 9"/></svg>'
  };
  const gap=!!S.gap,b=(k,label,tip,off)=>`<button type="button" data-add="${k}" title="${tip}"${off?' disabled':''}>${pi[k]||''}<span>${label}</span></button>`;
  const addTo=b('series',L('접점 추가','Add contact'),L('이 렁 끝에 접점 추가','Add a contact at the end of this rung'))+b('out',L('출력 추가','Add output'),L('이 렁에 출력 추가','Add another output to this rung'));
  const around=b('before',L('왼쪽 삽입','Insert left'),L('왼쪽에 접점 삽입','Insert a contact to the left'))+b('after',L('오른쪽 삽입','Insert right'),L('오른쪽에 접점 삽입','Insert a contact to the right'))+b('par',L('OR 분기','OR branch'),L('병렬 OR 분기 추가','Add a parallel OR branch'));
  if(el&&!isGroup(el)&&run<2){
    const out=!!f.out,kinds=out?OUT_KINDS:IN_KINDS;
    title=el.a==='?'?(out?L('새 출력','New output'):L('새 접점','New contact')):esc(el.a);
    const secHead=out?L('출력','Output'):L('접점','Contact');
    body+=`<div class="le-kinds" role="group">${kinds.map(([t,name,tip])=>`<button type="button" data-kind="${t}" aria-pressed="${t===el.t}" title="${T(tip)}">${T(name)}</button>`).join('')}</div>`;
    if(el.pre!=null){
      const timer=TIMERS.includes(el.t);
      body+=`<label class="le-field"><span>${timer?L('설정값 (초)','Preset (s)'):L('설정값','Preset')}</span><input data-field="pre" type="number" inputmode="decimal" min="${timer?'0.1':'1'}" max="${timer?PRE_MAX/10:PRE_MAX}" step="${timer?'0.1':'1'}" value="${timer?el.pre/10:el.pre}"></label>`;
    }
    body+=`<label class="le-field"><span>${L('주소','Address')}</span><input data-field="a" class="le-addr" value="${el.a==='?'?'':esc(el.a)}" placeholder="${L('아래에서 선택','Choose below')}" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="8" enterkeyhint="done"></label>`;
    add=out?addTo:around;
    panel._secHead=secHead;
  }else{panel._secHead=null;if(run>1){title=L(`접점 ${run}개`,run+' contacts');add=b('par',L('OR 분기','OR branch'),L('선택한 접점 전체에 병렬 분기 추가','Add a parallel OR branch with the selection'))}
  else if(el){title=el.t==='O'?L('병렬 묶음','Parallel group'):L('직렬 묶음','Series group');add=around}
  else if(gap){title=L('삽입 위치','Insert position');add=b('after',L('접점 추가','Add contact'),L('이 자리에 접점 추가','Insert a contact here'))}
  else if(rung){title=L('렁 ','Rung ')+(S.p.rungs.indexOf(rung)+1);add=addTo}}
  if(el||run>1)add+=`<button type="button" class="le-del" data-tool="del" title="${L('삭제','Remove')} (Del)">${pi.del}<span>${L('삭제','Remove')}</span></button>`;
  const i=rung?S.p.rungs.findIndex(r=>r.id===rung.id):-1,trouble=messagesHtml();
  panel.innerHTML=`
    <button type="button" class="le-grip" data-act="sheet" aria-expanded="${S.sheet}"><span>${title}</span><em>${sheetWord()}</em></button>
    <div class="le-scroll">
      ${trouble?`<section class="le-messages">${trouble}</section>`:''}
      <section><h3>${panel._secHead||title}</h3>${body}${add?`<div class="le-row le-row-grid">${add}</div>`:''}</section>
      ${el&&!isGroup(el)&&run<2?`<section class="le-chooser">${chooserHtml(el)}</section>`:''}
      <section><h3>${rung?L(`렁 ${i+1} / ${S.p.rungs.length}`,`Rung ${i+1} of ${S.p.rungs.length}`):L('렁','Rungs')}</h3>
        <div class="le-row le-row-grid"><button type="button" data-tool="rung" title="${L('아래에 렁 추가','Add a rung below')} (N)">${pi.rung}<span>${T('New rung')}</span></button>${rung?`<button type="button" data-rung="up" title="Alt+Up"${i<1?' disabled':''}>${pi.up}<span>${L('위로 이동','Move up')}</span></button><button type="button" data-rung="down" title="Alt+Down"${i>=S.p.rungs.length-1?' disabled':''}>${pi.down}<span>${L('아래로 이동','Move down')}</span></button><button type="button" class="le-del" data-rung="delete" title="Shift+Del">${pi.del}<span>${L('렁 삭제','Delete rung')}</span></button>`:''}</div>
      </section>
    </div>`;
  panel.querySelector('.le-scroll').scrollTop=top;
  const on=panel.querySelector('.le-chooser button.on'),list=on&&on.closest('.le-chooser');
  if(list&&list.scrollHeight>list.clientHeight)list.scrollTop=Math.max(0,on.offsetTop-list.offsetTop-list.clientHeight/2);
  panel.classList.toggle('open',S.sheet);
}
const sheetWord=()=>S.sheet?L('접기','Hide'):L('편집','Edit');
const narrow=()=>matchMedia('(max-width:740px),(max-height:520px) and (pointer:coarse)').matches;
function openSheet(on){
  if(S.sheet===on)return;
  S.sheet=on;S.el.panel.classList.toggle('open',on);
  const g=S.el.panel.querySelector('.le-grip');
  if(g){g.setAttribute('aria-expanded',String(on));g.querySelector('em').textContent=sheetWord()}
  const r=curRung();if(on&&r)setTimeout(()=>{if(S)S.view.scrollTo(r.id)},0);
}
function say(text,bad){S.el.msg.textContent=T(text);S.el.msg.classList.toggle('bad',!!bad)}

function goTo(id){
  const f=info(id);if(!f)return;
  select(f.node||f.out?id:firstElement(f.rung));
  S.view.scrollTo(f.rung.id);
  focusDiagram();reveal();
}

/* ---- live power flow ---- */
function tick(){
  if(!S||!S.opt.live)return;
  let got;try{got=S.opt.live()}catch(e){return}
  if(!got)return;
  const running=got.running&&got.running.rungs?got.running:S.running,powered=got.running!==false&&!!got.trace;
  const theirs=new Map(running.rungs.map(r=>[r.id,rungKey(r)]));
  const trace={rung:{},node:{},out:{}};
  if(powered)for(const r of S.p.rungs){
    if(theirs.get(r.id)!==rungKey(r))continue;
    const t=got.trace;
    if(t.rung&&r.id in t.rung)trace.rung[r.id]=t.rung[r.id];
    walk(r.logic,n=>{if(t.node&&t.node[n.id])trace.node[n.id]=t.node[n.id]});
    for(const o of r.out)if(t.out&&o.id in t.out)trace.out[o.id]=t.out[o.id];
  }
  S.view.setTrace(trace,powered&&got.state?got.state:{bits:{},t:{},c:{},edge:{}});
}

/* ---- questions shown inside the dialog ---- */
function ask(title,body,buttons){
  const box=S.el.ask;
  box.innerHTML=`<div class="le-box" role="alertdialog" aria-label="${esc(title)}"><h3>${esc(title)}</h3><div class="le-box-body">${body}</div><div class="le-box-foot">${
    buttons.map((b,i)=>`<button type="button" data-answer="${i}" class="${b.main?'main':''}">${esc(b.label)}</button>`).join('')}</div></div>`;
  if(typeof smoothShow==='function')smoothShow(box);else box.hidden=false;
  S.answers=buttons;
  for(const part of S.dlg.children)if(part!==box)part.inert=true;
  (box.querySelector('[data-first]')||box.querySelector('.le-box-foot button')).focus();
}
function closeAsk(){
  const box=S.el.ask;
  S.answers=null;
  for(const part of S.dlg.children)if(part!==box)part.inert=false;
  if(typeof smoothHide==='function')smoothHide(box,180,()=>{if(box.hidden)box.innerHTML=''});
  else{box.hidden=true;box.innerHTML=''}
  focusDiagram();
}

/* ---- write, original, examples ---- */
function write(){
  commitFields();check();
  const errors=S.issues.filter(i=>i.level==='error');
  if(errors.length){
    const e=errors[0];
    goTo(e.id&&info(e.id)?e.id:e.rungId);
    if(narrow())openSheet(true);else drawPanel();
    say(L(`쓸 수 없습니다 — ${e.message}${errors.length>1?` (오류 ${errors.length}개)`:''}`,`Write blocked: ${e.message}${errors.length>1?` (${errors.length} errors)`:''}`),true);
    return;
  }
  const warn=[...S.effects.filter(e=>e.level==='danger').map(e=>['danger',L('위험','Danger'),e.message]),
              ...S.issues.filter(i=>i.level==='warning').map(i=>['warning',L('경고','Warning'),i.message])];
  if(!warn.length)return send();
  ask(L('이대로 PLC에 쓸까요?','Write with these warnings?'),`<ul>${warn.map(([k,l,m])=>`<li class="${k}"><b>${l}</b><span>${esc(m)}</span></li>`).join('')}</ul>`,
    [{label:L('취소','Cancel')},{label:L('그대로 쓰기','Write anyway'),main:true,run:send}]);
}
function send(){
  const program=copy(S.p);let res;
  try{res=S.opt.onWrite(copy(program))}catch(e){res={ok:false,message:L('PLC에 쓰지 못했습니다.','The PLC did not accept the program.')}}
  const done=r=>{
    if(!S)return;
    if(r&&r.ok){S.running=program;keepDraft(same(S.p,program)?null:S.p);refresh();say(r.message||L('PLC에 썼습니다.','Program written.'))}
    else say(r&&r.message||L('PLC에 쓰지 못했습니다.','Write failed.'),!(r&&r.cancelled));
  };
  res&&res.then?res.then(done,()=>done(null)):done(res);
}
function load(program,text){
  const p=copy(program),r=p.rungs[0];
  if(commit(p,r?firstElement(r):null)){if(r)S.view.scrollTo(r.id)}
  say(text);
}
function toOriginal(){
  if(same(S.p,S.original))return say(L('이미 원본 프로그램입니다.','Already using the original program.'));
  const go=()=>load(S.original,same(S.original,S.running)?L('원본을 불러왔습니다.','Original loaded.'):L('원본을 불러왔습니다 — PLC에 쓰기를 눌러야 적용됩니다.','Original loaded — click Write to PLC to apply.'));
  if(same(S.p,S.running))return go();
  ask(L('원본으로 되돌릴까요?','Restore original?'),`<p>${L('쓰지 않은 편집 내용이 원본 프로그램으로 바뀝니다.','Unwritten edits will be replaced by the original program.')}</p>`,
    [{label:L('취소','Keep edits')},{label:L('원본 복원','Restore original'),main:true,run:go}]);
}
function examples(){
  const list=lint()&&lint().EXAMPLES||[];
  if(!list.length)return say('No examples available.');
  ask('Examples',`<p>Replaces the editor draft. Click Write to PLC to apply.</p>${
    list.map((x,i)=>`<button type="button" class="le-example" data-example="${i}"${i?'':' data-first'}><b>${esc(x.name)}</b><span>${esc(x.text)}</span></button>`).join('')}`,[{label:'Cancel'}]);
}

/* ---- events ---- */
function onClick(e){
  if(!S)return;
  const b=e.target.closest('button');
  if(!b||!S.dlg.contains(b)||b.disabled)return;
  const d=b.dataset;
  if(d.ins){const x=S.el.ask.querySelector('.le-ins'),r=readInstruction(d.ins);x.value=`${r.t} ${r.a} ${r.pre}`;x.focus();return}
  if(d.answer!=null){const a=S.answers?.[+d.answer];if(!a)return;if(a.keep)return a.run();closeAsk();if(a.run)a.run();return}
  if(d.example!=null){
    const x=lint().EXAMPLES[+d.example];closeAsk();
    load(x.program,`Loaded "${x.name}" — Undo restores previous draft.`);return;
  }
  if(d.tool){const byKey=e.detail===0;if(byKey)S.touch=false;return tool(d.tool)}
  if(d.kind){commitFields();return setKind(d.kind)}
  if(d.add){
    if(e.detail===0)S.touch=false;
    if(d.add==='out')return tool('OUT');
    if(d.add==='par')return tool('par');
    if(d.add==='series'){const at=curRung();if(at){S.gap=null;S.sel=S.anchor=at.out[0].id}return tool('NO','after')}
    return tool('NO',d.add)
  }
  if(d.act==='close')return close();
  if(d.act==='write')return write();
  if(d.act==='original'){commitFields();return toOriginal()}
  if(d.act==='examples'){commitFields();return examples()}
  if(d.act==='sheet')return openSheet(!S.sheet);
  if(d.addr){commitFields();setAddress(d.addr);focusDiagram();return}
  if(d.bank){(S.allBanks||(S.allBanks=new Set())).add(d.bank);return drawPanel()}
  if(d.rung){commitFields();return rungAction(d.rung)}
  if(d.goto!=null&&d.goto!=='')return goTo(d.goto);
}
function onChange(e){
  if(!S)return;
  const el=e.target,field=el.dataset.field;
  if(!field||el.finish)return;            /* an inline comment stores itself */
  if(el.value!==el.defaultValue)applyField(el);
}
function setKind(t){
  const f=info(S.sel);if(!f)return;
  const id=(f.out||f.node).id;
  if(f.node)return void commit(ops.setNode(S.p,id,{t}),id);
  const patch={t},bank=banksFor(t);
  if(!bank.includes(BANKS_OF(f.out.a)))patch.a=bank.length===1?freeAddress(bank[0],S.p):'?';
  commit(ops.setOut(S.p,id,patch),id)
}
const BANKS_OF=a=>Object.keys(BANKS).find(k=>BANKS[k][1].includes(a));
function escape(){
  if(!S)return;
  if(S.answers)return closeAsk();
  const a=document.activeElement;
  if(a&&a.finish){a.dropped=true;a.finish();return focusDiagram()}
  if(a&&S.el.panel.contains(a)&&a.matches('input,select')){
    if(a.dataset.field!=='t')a.value=a.defaultValue;
    /* Escape straight after inserting takes the new element away again */
    if(S.fresh&&S.fresh===S.sel&&S.history.length){travel(S.history,S.redo);S.redo.pop();updateTools()}
    focusDiagram();return;
  }
  if(narrow()&&S.sheet)return openSheet(false);
  if(selection().length>1)return select(S.sel);
  close();
}
function onKey(e){
  const k=e.key,ctrl=e.ctrlKey||e.metaKey,el=document.activeElement;
  S.touch=false;S.shift=false;
  if(k==='Escape'){e.preventDefault();if(!e.repeat)escape();return}
  if(k==='Tab')return;
  if(S.answers){
    if(k==='Enter'&&el&&el.matches('.le-ins')){e.preventDefault();return applyInstruction()}
    if(el&&el.matches('.le-ins'))return;
    if(k==='ArrowDown'||k==='ArrowUp'){
      const all=[...S.el.ask.querySelectorAll('button')],i=all.indexOf(el);
      e.preventDefault();all[(i+(k==='ArrowDown'?1:-1)+all.length)%all.length].focus();
    }
    return;
  }
  const inside=el&&S.dlg.contains(el),field=inside&&el.matches('input,textarea,select');
  if(ctrl&&k==='Enter'){e.preventDefault();return write()}
  if(field){
    if(/^F\d+$/.test(k)&&!ctrl&&!e.altKey)commitFields();else{
    if(k==='Enter'&&el.matches('input')){
      if(e.isComposing||e.keyCode===229)return;
      e.preventDefault();
      if(el.finish){el.finish();return focusDiagram()}
      if(el.dataset.field==='a'){if(applyField(el))focusDiagram();else el.select();return}
      applyField(el);focusDiagram();
    }
    return;}
  }
  if(/^F\d+$/.test(k)&&!ctrl&&!e.altKey){
    const code=(e.shiftKey?'s':'')+k,hit=TOOLS.flat().find(t=>t[1]===code);
    if(hit){e.preventDefault();if(!e.repeat)tool(hit[0]);return}
    if(k==='F3'||k==='F4'||k==='F10')e.preventDefault();
    return;
  }
  if(ctrl&&/^Digit[3-6]$/.test(e.code)){e.preventDefault();if(!e.repeat)tool({3:'orNO',4:'orNC',5:'orP',6:'orN'}[e.code[5]]);return}
  /* e.code keeps the shortcuts working with a Korean input method switched on */
  const low=/^Key[A-Z]$/.test(e.code)?e.code[3].toLowerCase():k;
  if(ctrl){
    if(low==='z'){e.preventDefault();return tool(e.shiftKey?'redo':'undo')}
    if(low==='y'){e.preventDefault();return tool('redo')}
    if(low==='c'){e.preventDefault();return rungAction('copy')}
    if(low==='v'){e.preventDefault();return rungAction('paste')}
    return;
  }
  if(e.altKey){
    if(k==='ArrowUp'||k==='ArrowDown'){e.preventDefault();rungAction(k==='ArrowUp'?'up':'down')}
    return;
  }
  if(k.startsWith('Arrow')){
    e.preventDefault();
    if(inside&&el!==S.el.diagram&&!S.el.diagram.contains(el))focusDiagram();
    return moveCursor(k==='ArrowLeft'?-1:k==='ArrowRight'?1:0,k==='ArrowUp'?-1:k==='ArrowDown'?1:0,e.shiftKey);
  }
  const onButton=inside&&el.matches('button');
  /* Tab can put the focus on another diagram element than the selected one */
  if((k==='Enter'||k===' ')&&el&&el.__lv&&(el.__lv.id!==S.sel||S.gap))select(el.__lv.id);
  if(k==='Enter'){
    if(onButton&&!S.el.diagram.contains(el))return;
    e.preventDefault();return focusAddress();
  }
  if(k===' '){if(!onButton)e.preventDefault();return}
  if(k==='Delete'||k==='Backspace'){e.preventDefault();return e.shiftKey?delRung():del()}
  if(e.repeat)return;
  if(LETTERS[low]){e.preventDefault();return tool(LETTERS[low],e.shiftKey?'before':undefined)}
}
return{ops,open,close,isOpen,clearDraft:()=>keepDraft(null)};
})();
if(typeof module!=='undefined')module.exports=LadderEdit;
