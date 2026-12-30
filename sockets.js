// Slot = fixed hardware location. Lead = conductor currently assigned to it.
// Direct handling: click a terminal to loosen and hold its wire, click any teal terminal the wire
// fits and reaches to move it there (an occupant that also fits the freed screw is swapped in the same
// gesture, otherwise it comes loose and is held next), click the held wire's own terminal to tighten it.
// Dragging does the same in one stroke. A wire dropped in free space stays where it was let go.
const socketDock=document.createElement('div'),contacts=document.createElementNS('http://www.w3.org/2000/svg','svg');
socketDock.id='socketDock';socketDock.hidden=true;
contacts.id='slotOutlines';contacts.setAttribute('aria-hidden','true');stage.append(contacts,socketDock);
let editing='',lead=null,overSlot=null,hoverSlot=null,dragFrom=null;
const slotPoints=new Map();
// The work bar is shown, refilled and put away in one piece: a change of contents only stretches it.
let dockWanted=false;
function hideDock(){dockWanted=false;queueMicrotask(()=>{if(!dockWanted&&!socketDock.hidden)smoothHide(socketDock,190)})}
function fillDock(...parts){
 const from=socketDock.hidden?0:socketDock.offsetWidth;dockWanted=true;smoothShow(socketDock);
 const was=socketDock.textContent;socketDock.replaceChildren(...parts);
 queueMicrotask(()=>{
  if(!from||calm.matches||was===socketDock.textContent)return;const to=socketDock.offsetWidth;
  if(Math.abs(to-from)>2)socketDock.animate([{width:from+'px'},{width:to+'px'}],{duration:200,easing:'cubic-bezier(.25,.8,.25,1)'});
  for(const e of socketDock.children)e.animate([{opacity:.72},{opacity:1}],{duration:160,easing:'ease-out'})
 })
}
function closeSockets(){
 editing='';cancelWireDrag(true);lead=null;overSlot=null;hideDock();setTerminalEdges(new Map());
 contacts.replaceChildren();slotPoints.clear();placeChevrons(false);positionSockets();deviceDock();dirty=true;
}
function setHoverSlot(t){
 const s=t?seatIn(t):null;
 if(s===hoverSlot)return;
 hoverSlot=s;positionSockets();
}
// While a wire is in the fingers the dock steps back so it does not hide the screws under it.
function dockAside(on){socketDock.style.opacity=on?'.22':'';socketDock.style.pointerEvents=on?'none':''}
// Blocks that move as a whole: the motor when dragged, the switch bodies when their box is open.
function carrier(t){
 const id=coverForTerminal(t);if(id==='motor'||id==='limit')return motion[id].pos;
 const b=t.box&&ctrlBox(t.box);return b?V(b.host.position.x,b.host.position.y,b.lift.body+b.host.position.z):null
}
function slotPoint(t,head=true){
 let [x,y,z]=t.at;
 const id=coverForTerminal(t),c=coverById[id];
 const on=carrier(t);if(on){x+=on.x;y-=on.y;z+=on.z}
 if(head&&['tb5','tb5b','tb6','tb7','tb8','tb12'].includes(id)){
  if(id==='tb8')x+=Math.sign(c.center[0]-x)*8;
  else y+=Math.sign(c.center[1]-y)*8;
  z=c.center[2]-4
 }
 return project(V(x,-y,z))
}
function slotsOf(id){return sockets.filter(t=>coverForTerminal(t)===id)}
const _pitchCache=new Map();
function slotBaySpec(s){
 const id=coverForTerminal(s),c=coverById[id];
 const out=slotOutAxis(s);
 const tan=V(-out.y,out.x,0);
 let m=metaOf(s)||metaOf(holderOf(s));
 if(!m?.stud&&s.screw){for(const x of s.screw.slots){const xm=metaOf(x)||metaOf(holderOf(x));if(xm?.stud){m=xm;break}}}
 let cx,cy,cz;
 if(m?.stud){
  cx=m.stud[0];cy=m.stud[1];cz=(m.seat??m.stud[2])+(['tb1','tb2','tb3','tb4'].includes(id)?5.8:2.0);
 }else{
  let [x,y,z]=s.at;
  if(['tb5','tb5b','tb6','tb7','tb8','tb12'].includes(id)){
   if(id==='tb8')x+=Math.sign(c.center[0]-x)*8;
   else y+=Math.sign(c.center[1]-y)*8;
   z=c.center[2]-4;
  }
  cx=x;cy=y;cz=z+.8;
 }
 const on=carrier(s);if(on){cx+=on.x;cy-=on.y;cz+=on.z}
 let pitch=_pitchCache.get(id);
 if(pitch===undefined){
  const list=slotsOf(id);let minP=Infinity;
  for(let i=0;i<list.length;i++){
   const mi=metaOf(list[i])||metaOf(holderOf(list[i])),pi=mi?.stud||list[i].at;
   for(let j=i+1;j<list.length;j++){
    const mj=metaOf(list[j])||metaOf(holderOf(list[j])),pj=mj?.stud||list[j].at;
    const dx=pj[0]-pi[0],dy=-(pj[1]-pi[1]);
    const alongOut=Math.abs(dx*out.x+dy*out.y),alongTan=Math.abs(dx*tan.x+dy*tan.y);
    if(alongOut<3.2&&alongTan>2.5&&alongTan<minP)minP=alongTan;
   }
  }
  pitch=isFinite(minP)?minP:(['tb1','tb2','tb3','tb4'].includes(id)?28.5:id==='motor'?18:8.5);
  _pitchCache.set(id,pitch);
 }
 let hw,dIn,dOut;
 if(['tb5','tb5b','tb6','tb7','tb8','tb12'].includes(id)){hw=3.7;dIn=3.4;dOut=4.4}
 else if(['tb1','tb2','tb3','tb4'].includes(id)){hw=8.8;dIn=3.8;dOut=6.2}
 else if(['turnRelay','driveRelay'].includes(id)){hw=3.3;dIn=3.2;dOut=3.8}
 else if(['plcIn','plcOut'].includes(id)){hw=3.95;dIn=3.6;dOut=4.2}
 else if(id==='motor'){hw=7.4;dIn=6.8;dOut=7.8}
 else if(id==='flasherPin'||id==='bullets'){hw=2.4;dIn=3.2;dOut=4.6}
 else{hw=clamp(pitch*.41,3.3,8.2);dIn=clamp(hw*.82,3.0,6.2);dOut=clamp(hw*.98,3.6,7.4)}
 return {c:V(cx,-cy,cz),out,tan,hw,dIn,dOut}
}
function bayPointsStr(s){
 const {c,out,tan,hw,dIn,dOut}=slotBaySpec(s);
 const ch=Math.min(hw,dIn)*.16;
 const local=[
  [-hw+ch,-dIn],[hw-ch,-dIn],[hw,-dIn+ch],[hw,dOut-ch],
  [hw-ch,dOut],[-hw+ch,dOut],[-hw,dOut-ch],[-hw,-dIn+ch]
 ];
 let str='',anyIn=false;
 for(let i=0;i<local.length;i++){
  const [u,v]=local[i];
  const p=c.clone().addScaledVector(tan,u).addScaledVector(out,v);
  const [sx,sy]=project(p);
  if(sx>=0&&sx<=W&&sy>=0&&sy<=H)anyIn=true;
  str+=(i?' ':'')+sx.toFixed(1)+','+sy.toFixed(1);
 }
 return anyIn?str:''
}
function _makeBayPoly(cls){
 const el=document.createElementNS('http://www.w3.org/2000/svg','polygon');
 el.setAttribute('class',cls);return el
}
// Minimal wire-entry chevron + native 3D hardware silhouette (matches the simulator's achromatic UI).
const chevrons=new Map();
function terminalGuide(s){
 const b=slotBaySpec(s),st=s.screw&&!s.screw.slots[0].box&&!carrier(s)&&screwStud(s.screw);
 if(st)b.c.set(st[0].x,st[0].y,b.c.z);
 const [x,y]=project(b.c),[u,v]=project(b.c.clone().addScaledVector(b.out,10));
 const angle=Math.atan2(v-y,u-x);
 const radius=Math.max(4,b.hw*px*.70);
 return {x,y,angle,radius}
}
function placeChevrons(on){
 for(const [s,g] of chevrons)if(!on||!slotPoints.has(s)||slotPoints.get(s).dataset.base!=='target'){g.remove();chevrons.delete(s)}
 if(!on)return;
 for(const [s,poly] of slotPoints){
  if(poly.dataset.base!=='target')continue;
  const {x,y,angle,radius}=poly.guide||terminalGuide(s);
  const aim=(overSlot||hoverSlot)===s,k=clamp(radius*.26,3.4,5.2)*(aim?1.14:1);
  let g=chevrons.get(s);
  if(!g){
   g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('class','chev');
   g.innerHTML='<g style="animation:none"><path class="rim" d="M-1 -.42 0 .52 1 -.42"/><path d="M-1 -.42 0 .52 1 -.42"/></g>';
   chevrons.set(s,g);contacts.append(g)
  }
  const gap=radius+k*.42+(aim?3.0:5.0),cx=x+gap*Math.cos(angle),cy=y+gap*Math.sin(angle);
  const [rim,arrow]=g.firstChild.children;
  rim.style.cssText='fill:none;vector-effect:non-scaling-stroke;stroke:#0b0d11;stroke-linecap:round;stroke-linejoin:round;stroke-width:'+(aim?3.6:2.8)+'px;opacity:'+(aim?.82:.58);
  arrow.style.cssText='fill:none;vector-effect:non-scaling-stroke;stroke:'+(aim?'#ffffff':'rgba(248,250,252,.82)')+';stroke-linecap:round;stroke-linejoin:round;stroke-width:'+(aim?1.95:1.35)+'px;opacity:1';
  g.classList.toggle('aim',aim);g.style.display=x<0||y<0||x>W||y>H?'none':'';
  g.setAttribute('transform','translate('+cx.toFixed(1)+' '+cy.toFixed(1)+') rotate('+(angle*180/Math.PI+90)+') scale('+k.toFixed(2)+')')
 }
}
function positionSockets(){
 if(editing&&(arrange||showPins||!isCoverRemoved(editing))){closeSockets();return}
 // Destinations are shown only while a wire is in the hand; a wire set down shows none.
 const carried=!!handWire&&lead===handWire&&isOpen(lead);
 const showAny=(carried?px>=.3:px>=.64&&!!lead&&isOpen(lead)&&!parked.has(lead))&&!arrange&&!showPins,edges=new Map();
 // Keep all outlines on the real 3D screw/washer hardware via setTerminalEdges; draw 2D bay only for screwless contacts.
 const mark=(s,level)=>{const g=screwParts(s.screw)?s.screw:plainEdge(s);if(!g)return false;edges.set(g,Math.max(edges.get(g)||0,level));return true};
 for(const [s,poly] of slotPoints){
  const cls=poly.dataset.base==='loose'||!carried&&hoverSlot!==s?'':poly.dataset.base||'';
  const isOver=overSlot===s,isHover=hoverSlot===s&&(carried||!!cls);
  const aim=isOver||isHover;
  const want=showAny&&(cls||aim);
  const outline=poly.rim;
  poly.guide=showAny&&poly.dataset.base==='target'?terminalGuide(s):null;
  if(!want){poly.style.display=outline.style.display='none';continue}
  poly.setAttribute('class',[cls,isOver?'over':'',isHover?'hover':''].filter(Boolean).join(' '));
  if(screwParts(s.screw)||plainEdge(s)){
   poly.style.display=outline.style.display='none';
   if(isOver||isHover&&(cls==='target'||cls==='held'||holderOf(s).blank))mark(s,1);
   else if(cls==='held')mark(s,.48);
   else if(cls==='target')mark(s,.32);
   continue
  }
  const pts=bayPointsStr(s);
  if(!pts){poly.style.display=outline.style.display='none';continue}
  for(const el of [outline,poly]){
   el.style.display='';
   if(el.getAttribute('points')!==pts)el.setAttribute('points',pts)
  }
  const w=aim?1.8:1.25;
  Object.assign(outline.style,{stroke:'#0b0d11',strokeOpacity:aim?'.72':'.5',strokeWidth:(w+1.5)+'px',strokeDasharray:'none',fill:'none',filter:'none',transition:'none'});
  Object.assign(poly.style,{stroke:aim?'#ffffff':'rgba(248,250,252,.78)',strokeWidth:w+'px',strokeDasharray:'none',fill:'none',filter:'none',transition:'none'})
 }
 // In the hand: being dragged, or picked up with a tap and not laid down anywhere yet.
 placeChevrons(!!lead&&isOpen(lead)&&(carried||!parked.has(lead))&&px>=.3&&!arrange&&!showPins);
 setTerminalEdges(edges);
}
// Exposed groups have no lid, so their pins only take clicks when zoomed in or already being edited.
function reachable(id){
 if(!id||!isCoverRemoved(id))return false;
 return !coverById[id].bare||editing===id||inWork(id)
}
// The crimped end of a wire is one rigid piece: lug or pin, barrel and the insulating sleeve or
// shrink over it. A tap anywhere along that piece takes the wire, not only its metal tip.
function endSpan(w){
 const m=metaOf(w);if(!m?.end)return null;
 const p0=restVec(w),e=leadVec(m.end),ax=m.barrel?leadVec(m.barrel).sub(e):V();
 if(ax.lengthSq()<1e-6){const {p,q}=w.refs[0];ax.copy(leadVec(q).sub(leadVec(p)))}
 if(ax.lengthSq()<1e-6)return null;
 const disp=typeof leadDisplay==='function'?leadDisplay(w):null;
 const off=disp?disp.offset:(isOpen(w)?looseOffset(w):leadVec(target(w).at).sub(p0));
 const q=disp?.q;
 const a=e.clone();
 if(q&&Math.abs(q.w)<0.999999){a.sub(p0).applyQuaternion(q).add(p0);ax.applyQuaternion(q)}
 a.add(off);
 const b=a.clone().addScaledVector(ax.normalize(),m.rigid||12);
 const on=carrier(w);if(on){a.add(on);b.add(on)}
 return [project(a),project(b)]
}
function spanDist(x,y,[[ax,ay],[bx,by]]){
 const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,f=l?clamp(((x-ax)*dx+(y-ay)*dy)/l,0,1):0;
 return Math.hypot(ax+dx*f-x,ay+dy*f-y)
}
let socketDist=Infinity,touchAim=false; // touchAim: the last pointer on the canvas was a finger
function socketHit(x,y,loose=true){
 socketDist=Infinity;
 if(px<.45)return null;
 let slot=null,dist=Infinity;
 for(const t of sockets){
  const id=coverForTerminal(t);
  if(!reachable(id))continue;
  const bare=coverById[id].bare;
  if(loose){
   const w=holderOf(t);
   if(w&&!w.blank&&!w.fixed&&!w.group){
    const open=isOpen(w),sp=endSpan(w),reach=clamp(px*2.6,touchAim?14:6,18);
    if(open){
     const [a,b]=freePoint(w),d=Math.hypot(a-x,b-y);
     if(d<Math.min(18,Math.max(7,px*3.5))&&d<dist){slot=target(w);dist=d}
    }
    // Seated or loose, the sleeve counts as the wire; the tip and screw still win when closer.
    if(sp){const d=spanDist(x,y,sp)+1;if(d<reach&&d<dist){slot=open?target(w):t;dist=d}}
   }
  }
  for(const head of bare?[false]:[true,false]){
   const [u,v]=slotPoint(t,head),d=Math.hypot(x-u,y-v);
   if(d<=(bare?clamp(px*4,touchAim?16:8,22):clamp(px*8,touchAim?20:12,36))&&d<dist){slot=t;dist=d}
  }
 }
 socketDist=dist;return seatIn(slot)
}
// Two lugs on one screw share a point. Pick the seat a click means: the free seat for a held
// wire, otherwise the top conductor, which comes off first.
function seatIn(s){
 const g=s?.screw;
 if(!g||g.kind!=='lug')return s;
 if(lead&&isOpen(lead)){
  if(g.slots.includes(target(lead)))return target(lead);
  return g.slots.find(x=>canMoveTo(x)&&isSlotFree(x))||g.slots.find(x=>canMoveTo(x))||s
 }
 return [...g.slots].reverse().find(x=>!holderOf(x).blank)||s
}
function slotTitle(t){const n=nameParts(t);return (n.mark||n.block)+(n.row?' ('+n.row+')':'')}
const isOpen=w=>!!w&&!w.blank&&wiring.open.has(w.id);
// Rewiring is strictly limited to the same terminal block/device and the same entry row/side.
function sameBlockAndSide(w,s){
 if(!w||!s||w.blank)return false;
 if(coverForTerminal(w)!==coverForTerminal(s))return false;
 if(w.refs?.[0]&&typeof leadOutAxis==='function'){
  const outW=leadOutAxis(w,w.refs[0]),outS=slotOutAxis(s);
  if(outW.x*outS.x+outW.y*outS.y<0.5)return false;
  // A flexible cable's q is its far fixed clamp, not a duct exit beside this screw.
  // Inside a control box the lead bends round its operator to the gland, or runs on to the next operator.
  if(w.refs[0].q&&!cableOf(w.refs[0].tag)&&!/^box\d$/.test(coverForTerminal(w))){
   const toAnc=leadVec(w.refs[0].q).sub(leadVec(s.at));
   if(Math.hypot(toAnc.x,toAnc.y)>8&&(toAnc.x*outS.x+toAnc.y*outS.y)<-6)return false
  }
 }
 return true
}
// The second lug goes on top of the first. A lone lug always sits on the bottom seat.
const underFree=s=>!!s.screw&&s.screw.kind==='lug'&&s.screw.slots.slice(0,s.level).some(x=>isSlotFree(x)||holderOf(x)===lead);
// Some screws take one conductor only, and a lead dropped on them trades places instead:
// a breaker entry is a recessed clamp; a lower terminal row has another row's sleeves right above it, with no room
// for a second neck to rise; a ring cut for a heavy conductor does not fit beside a fork on a small coil screw.
const rowAbove=g=>g.covered??=screws.some(o=>{const a=g.slots[0].at,b=o.slots[0].at;return o!==g&&o.cover===g.cover&&Math.abs(a[0]-b[0])<3&&Math.abs(a[1]-b[1])<14&&b[2]-a[2]>2&&b[2]-a[2]<9});
function noSeat(s){
 if(!s.blank||!s.screw||s.screw.kind!=='lug')return false;
 const c=coverForTerminal(s);
 if(c==='breakerPin'||rowAbove(s.screw))return true;
 return c==='mcPin'&&metaOf(lead)?.kind==='ring'&&metaOf(holderOf(s.screw.slots[0]))?.kind==='fork'
}
const canMoveTo=s=>!!lead&&isOpen(lead)&&s!==target(lead)&&!noSeat(s)&&!isCovered(s)&&!underFree(s)&&sameBlockAndSide(lead,s)&&mateable(lead,s)&&fitsLead(lead,s);
// The occupant of s also fits the screw lead leaves, so one gesture swaps the pair.
const swapsWith=s=>{const o=holderOf(s);return !o.blank&&o!==lead&&!isOpen(o)&&!sameScrew(s,target(lead))&&sameBlockAndSide(o,target(lead))&&mateable(o,target(lead))&&fitsLead(o,target(lead))};
function slotTip(s){
 const w=holderOf(s),own=lead&&target(lead)===s;
 if(own)return slotTitle(s)+' · held · click to connect';
 if(canMoveTo(s))return slotTitle(s)+' · move here'+(w.blank||isOpen(w)?'':swapsWith(s)?' · swap':' · '+slotTitle(w)+' disconnects');
 if(w.blank)return slotTitle(s);
 return slotTitle(s)+(isOpen(w)?' · disconnected · click to hold':' · click to disconnect')
}
function editCover(id,frame=false){
 if(!isCoverRemoved(id))return;
 selected=null;marker.hidden=true;editing=id;if(!inWork(id))op=coverDevice[id]||'';
 if(lead&&!isOpen(lead))lead=null;
 if(frame){
  framedRow='';flyShot(workShot(id))
 }
 refreshSockets()
}
// A wire in hand can only go along its own row: bring that row close, once, straight from above and turned
// so that its wires run out at the bottom of the picture and the arrows stand over the screws. Whoever moves the camera then keeps the view until another row is taken.
let framedRow='';
// Which side of its switch or lamp a contact is on: 1 right, -1 left, 2 front (+Y lamp terminals on box3-box6).
function boxFace(s){
 if(/^box[3-6]$/.test(s.box||''))return 2;
 let d=1e9;for(const o of ctrlBox(s.box).ops){const x=s.at[0]-anchorWorld(o.anchor)[0];if(Math.abs(x)<Math.abs(d))d=x}return d<0?-1:1
}
const rowOf=s=>{const f=s.box&&ctrlBox(s.box)?.ops.length?boxFace(s):0,a=s.box?V(0,1,0):slotOutAxis(s);return {axis:a,face:f,key:coverForTerminal(s)+':'+(f||Math.round(a.x)+','+Math.round(a.y))}};
// The view of one row: slots = the screws that must be seen. Its lean and nearest size are those of the part.
function rowShot(id,slots,{axis,face}){
 const at=[],across=V(-axis.y,axis.x,0),q=WORK_SHOT[id]||{};
 for(const s of slots){const p=leadVec(s.at).add(carrier(s)||V());at.push(p.clone().addScaledVector(axis,22),p.clone().addScaledVector(axis,-16),p.clone().addScaledVector(across,8),p.clone().addScaledVector(across,-8));if(face)at.push(p.clone().add(V(0,0,26)),p.clone().add(V(0,0,-20)))}
 if(face===2){
  const ys=slots.map(s=>s.at[1]),spanY=ys.length?Math.max(...ys)-Math.min(...ys):0;
  return shotOf(at,{yaw:spanY>25?2.78:Math.PI,tilt:1.12,fill:.9,least:80,work:true})
 }
 return shotOf(at,face?{yaw:face*Math.PI/2,tilt:1.16,fill:.9,least:80,work:true}:{yaw:Math.atan2(axis.x,-axis.y),tilt:q.tilt||.015,fill:.88,least:q.near||60,work:true})
}
function frameRow(w){
 const id=w&&coverForTerminal(w),c=coverById[id];
 if(!c||WORK_SHOT[id]?.still||editing!==id||!isOpen(w)||dragFrom||!H)return;
 const own=target(w),row=rowOf(own);
 if(row.key===framedRow)return;
 const shot=rowShot(id,sockets.filter(s=>s===own||coverForTerminal(s)===id&&sameBlockAndSide(w,s)&&mateable(w,s)&&fitsLead(w,s)),row);
 if(camOwn&&framedRow&&shot.points.every(p=>{const [x,y]=project(p);return x>0&&x<W&&y>0&&y<H-stageBottomPx(true)}))return;
 framedRow=row.key;flyShot(shot)
}
// Rows of a part that carry wires, each with all its screws.
function rowsOf(id){
 const m=new Map();for(const s of slotsOf(id)){const r=rowOf(s);if(!m.has(r.key))m.set(r.key,{...r,slots:[]});m.get(r.key).slots.push(s)}
 return [...m.values()].filter(r=>r.slots.some(s=>!holderOf(s).blank))
}
function wiringView(id,x,y){
 const rows=rowsOf(id),c=coverById[id],here=rows.findIndex(r=>r.key===framedRow),seen=!!lastShot&&!camOwn;let r;
 if(WORK_SHOT[id]?.still||!rows.length){framedRow='';flyShot(workShot(id),{always:true});return}
 if(x!==undefined){let d=1e9;for(const q of rows)for(const s of q.slots){const [u,v]=project(leadVec(s.at).add(carrier(s)||V())),e=Math.hypot(x-u,y-v);if(e<d){d=e;r=q}}}
 // Button: this row, the next one, then the whole part again. After the camera was moved by hand: the same row once more.
 else r=here<0?rows[0]:!seen?rows[here]:rows[here+1];
 if(!r&&rows.length===1&&!c.explode)r=rows[0];
 if(r){framedRow=r.key;flyShot(rowShot(id,r.slots,r),{always:true})}
 else{framedRow='';flyShot(c.explode?openShot(id):workShot(id),{always:true})}
 if(editing===id)refreshSockets()
}
function wiringViewLabel(id){
 const rows=rowsOf(id),c=coverById[id];
 if(WORK_SHOT[id]?.still||!rows.length)return 'Focus part';
 const here=rows.findIndex(r=>r.key===framedRow),seen=!!lastShot&&!camOwn;
 if(here>=0&&!seen)return 'Refocus row';
 const next=here<0?rows[0]:rows[here+1];
 if(!next)return rows.length===1&&!c.explode?'Focus row':'Whole part';
 if(c.explode)return rows.length>1?'Side '+(rows.indexOf(next)+1):'Wiring view';
 if(rows.length===2){
  const ax=next.axis;
  if(Math.abs(ax.x)>Math.abs(ax.y))return ax.x<0?'Left row':'Right row';
  return ax.y>0?'Upper row':'Lower row';
 }
 return rows.length>1?'Row '+(rows.indexOf(next)+1)+'/'+rows.length:'Focus row';
}
// Wires of one part that are loose or not where they were built, with every wire that holds the place of one of them.
function partWires(id){
 const all=terminals.filter(w=>!w.fixed),out=new Set(all.filter(w=>(isOpen(w)||target(w)!==w)&&(coverForTerminal(w)===id||coverForTerminal(target(w))===id)));
 for(const w of out)for(const x of [holderOf(w),target(w)])if(!x.fixed)out.add(x);
 return [...out].filter(w=>!w.blank)
}
function resetPart(id){
 const list=partWires(id),fuse=id==='fuse'&&(wiring.fuseOut||wiring.blown);
 if(fuse&&wiring.fuseOut&&hardware.cartPhase<1){warn('Wait for the fuse to settle.');return}
 if(fuse&&ev.hw.breakerA2){warn('Turn the breaker off first.');return}
 if(fuse&&!isCoverRemoved('fuse')){warn('Remove the fuse cover first.');return}
 if(fuse&&!wiring.fuseOut){toggleCartridge();return}
 dropDanger();lead=null;
 // Seats form closed chains, so all of a chain goes home together; a spare screw in it is let go as well.
 const seats=new Set(list);for(const s of seats)seats.add(holderOf(s)).add(target(s));
 for(const s of seats){dest.delete(s);bySlot.delete(s)}
 if(wiring.fuseOut&&id==='fuse'){
  for(const w of list)parked.delete(w);hardware.refit=list;toggleCartridge();return
 }else{
  for(const w of list){wiring.open.delete(w.id);parked.delete(w)}
  changed()
 }
 warn(coverById[id].title+' wiring restored.');refreshSockets();update()
}
function why(s){
 if(!mateable(lead,s))return 'This wire does not fit that terminal.';
 if(coverForTerminal(lead)!==coverForTerminal(s))return 'This wire can only move within its own terminal block.';
 if(!sameBlockAndSide(lead,s))return 'This wire can only move within its own row.';
 return 'The cable is too short to reach that terminal.'
}
// Put the held wire into slot s, or pick up the wire in s.
let swappingLugs=false;
function chooseSocket(s){
 if(!s||isCovered(s))return;
 const id=coverForTerminal(s);
 if(lead&&target(lead)===s){                     // held wire back onto its own terminal
  if(isOpen(lead))toggleTerminal(lead);
  lead=null;refreshSockets();return
 }
 if(needsFuse(s)&&lead){guide('Wait for the fuse to settle.');return}
 if(canMoveTo(s)){
  const occ=holderOf(s),swap=swapsWith(s),src=lead,wasOpen=isOpen(occ);
  let connected;
  swappingLugs=swap;
  try{connected=replug(src,s,true)}finally{swappingLugs=false}
  if(connected){
   lead=!occ.blank&&occ!==src&&!swap&&!wasOpen?occ:null;
   if(editing!==id)editing=id
  }
  refreshSockets();return
 }
 // A held wire that fits the hardware but not the distance, or an empty screw it cannot take, stays held.
 if(lead&&isOpen(lead)&&holderOf(s)!==lead&&(holderOf(s).blank||mateable(lead,s))){guide(why(s));return}
 if(editing!==id)editCover(id);
 const w=holderOf(s);
 if(!w||w.blank){refreshSockets();return}
 if(!isOpen(w)&&!toggleTerminal(w)){refreshSockets();return}
 lead=w;refreshSockets();frameRow(w)
}
// The conductor (not the screw) of a wire on the device in work, under the pointer.
function wireBodyAt(x,y){
 if(!op)return null;
 const k=wireAt(x,y);if(!k?.startsWith('wire:'))return null;
 const tag=k.slice(5),s=socketHit(x,y);
 if(s){const [u,v]=slotPoint(s,false);if(Math.hypot(x-u,y-v)<Math.max(touchAim?14:7,px*3.5))return null}
 let best=null,near=1e9;
 for(const t of terminals){
  if(t.blank||t.group||!t.refs.some(r=>r.tag===tag)||!inWork(coverForTerminal(t))||isCovered(t))continue;
  const [u,v]=slotPoint(target(t),false),d=Math.hypot(x-u,y-v);if(d<near){best=t;near=d}
 }
 return best
}
// Tighten the held wire where it is now.
function releaseLead(){
 if(lead&&isOpen(lead))toggleTerminal(lead);
 lead=null;refreshSockets()
}
function leaveLoose(){lead=null;refreshSockets()}
function pickUp(s){
 const w=holderOf(s);
 if(w&&!w.blank&&(isOpen(w)||toggleTerminal(w)))lead=w;
 refreshSockets()
}
// All offsets are in model millimetres from the conductor's modelled end, independent of zoom.
let handWire=null, handGood=null, handTurn=null, goodTurn=null, goodTouch=0, handOffset=null, handTags=null, handFrame=0, handStart=null, handClamped=false;
const leadVec=p=>V(p[0],-p[1],p[2]);
const leadBase=p=>V(p[0],-p[1],(p[1]===155.5&&p[2]>48||p[1]===166.5&&p[2]>42)?p[2]-1.6:p[2]);
const restVec=w=>leadBase(w.refs[0].p);
const seatDelta=(w,s)=>leadVec(s.at).sub(restVec(w));
const pinLeadTags=new Set(terminals.filter(t=>!t.group&&kindOf(t)==='pin').map(w=>w.refs[0].tag));
// Outward withdrawal / entry axis of any hardware slot in Three.js world space.
function slotOutAxis(s){
 if(!s)return V(0,-1,0);
 const m=metaOf(s);
 if(m?.dir){const v=V(m.dir[0],-m.dir[1],0);if(v.lengthSq()>1e-6)return v.normalize()}
 if(s.screw){
  for(const x of s.screw.slots){
   const xm=metaOf(x)||metaOf(holderOf(x));
   if(xm?.dir){const v=V(xm.dir[0],-xm.dir[1],0);if(v.lengthSq()>1e-6)return v.normalize()}
  }
 }
 const id=coverForTerminal(s),c=coverById[id];
 // Both rows of a PLC strip lead out to the same side.
 if(id==='plcIn'||id==='plcOut')return V(0,id==='plcIn'?1:-1,0);
 // All four contacts of the limit switch are wired from the cable entry.
 if(id==='limit')return V(0,1,0);
 if(c){
  const side=id==='tb8'||id==='driveRelay'||id==='turnRelay'||id==='flasherPin';
  const dir=Math.sign(side?s.at[0]-c.center[0]:s.at[1]-c.center[1])||1;
  return side?V(dir,0,0):V(0,-dir,0)
 }
 return V(0,-1,0)
}
// Operator blocks carry their screws at a slant, so level there means square to that screw.
function squareTo(g,v){
 const s=g&&boxScrewList.find(s=>boxScrewGroup(s)===g);
 return s?v.addScaledVector(s.ax,-v.dot(s.ax)).normalize():v
}
// Far enough for the prongs to clear the shank, no further.
const forkBack=w=>((G[w.refs[0].tag]?.children||[]).some(m=>/^silicone/.test(m.userData.mat||''))?9.4:7.4);
// [aside, further out] in millimetres per terminal, found by trying every pose against all other leads (ease.cjs).
const LOOSE_EASE={"p158":[-4.5,0],"p160":[-4.5,-3.5],"p163":[4.5,0],"p166":[4.5,0],"p73":[3,0],"p125":[4.5,-3.5],"p126":[3,0],"p128":[-4.5,0],"p129":[1.5,0],"p131":[1.5,0],"p132":[-3,0],"p133":[4.5,0],"p139":[-4.5,0],"p157":[3,0],"p159":[3,2],"p162":[3,0],"p165":[3,0],"p170":[0,2]};
function unseatOffset(w,p,q){
 const m=metaOf(w),out=m?.dir?V(m.dir[0],-m.dir[1],0):null;
 // A ferrule, bullet or spade tab slides straight back out along its outward withdrawal axis.
 if(pinLeadTags.has(w.refs[0].tag)||m?.kind==='bullet'||m?.kind==='tab'){
  const a=out&&out.lengthSq()>1e-6?out.clone():leadVec(q).sub(leadVec(p)).setZ(0);
  if(a.lengthSq()<1e-6)a.set(0,-1,0);
  a.normalize().multiplyScalar(m?.kind==='bullet'?13:m?.kind==='tab'?12:10.5);a.z=m?.kind==='bullet'?0.8:1.5;return a
 }
 // A lug backs off along its own tongue/outward axis, not toward wherever the wire runs after the sleeve.
 const v=out&&out.lengthSq()>1e-6?out.clone():m?.stud&&m?.barrel?leadVec(m.barrel).sub(leadVec(m.stud)):leadVec(q).sub(leadVec(p));
 v.z=0;if(v.lengthSq()<1e-6)v.copy(leadVec(q).sub(leadVec(p))).setZ(0);
 if(w.box&&m?.kind==='fork'){
  // The next switch body is close: the fork only backs off until its prongs are clear of the screw.
  return squareTo(target(w)?.screw,v.normalize()).multiplyScalar(6)
 }
 if(w.box){v.normalize().multiplyScalar(9);v.z=-4;return v}
 if(m?.kind==='fork'||isCaptive(target(w)?.screw)){
  // Level, and eased to whichever side leaves the lead clear of its neighbours.
  const [side,more]=LOOSE_EASE[w.id]||[0,0],x=v.normalize().x,y=v.y,go=forkBack(w)+more;return v.set(x*go-y*side,y*go+x*side,0)
 }
 // The screw is out, so a ring simply comes up off its seat. Pushed back along the wire it would only crumple it.
 // Under another ring there is no way up: it draws out level from beneath.
 const g=target(w)?.screw;if(m?.kind==='ring'&&!isPost(g)&&g?.slots?.some(x=>{const h=holderOf(x);return h&&h!==w&&!h.blank&&x.at[2]>target(w).at[2]+1}))return v.normalize().multiplyScalar(8.5).setZ(0);
 const post=isPost(target(w)?.screw);v.normalize().multiplyScalar(post?3:m?.kind==='ring'?1.6:6);v.z=post?POST_RISE:m?.kind==='ring'?8.5:4.5;return v
}
// Where a loose wire hangs: in the hand, where it was dropped, or just off its seat.
function looseOffset(w){
 if(w===handWire&&handOffset)return handOffset.clone();
 if(parked.has(w))return parked.get(w).clone();
 const {p,q}=w.refs[0];
 return clearBend(w,seatDelta(w,target(w)).add(unseatOffset(w,p,q)))
}
function freePoint(w){
 const v=looseOffset(w).add(restVec(w));
 const on=carrier(w);if(on)v.add(on);
 return project(v)
}
// Flexible cables reach as far as their modelled arc length from the fixed clamp.
// Other leads have no measured free length, so they get a small service bend beyond the chord.
let flexCables=null;
function cableOf(tag){
 if(!flexCables)flexCables=new Map(Object.keys(FLEX).map((n,i)=>[n,cables[i]]));
 return flexCables.get(tag)
}
function limitLead(w,delta,loose=true){
 if(!hangs(w))for(const r of w.refs){
  const c=cableOf(r.tag);
  let a=leadVec(r.p),b=leadVec(r.q),radius;
  if(c){
   b=c.rest[c.fixed].clone();radius=c.reach-3;
   if(motion[c.key])a.add(motion[c.key].pos)
  }else{const d=Math.max(a.distanceTo(b),leadVec(w.at).distanceTo(b));radius=d+(w.box||a.x>380&&a.y>-430?clamp(d*.2,12,30):w.refs.length===1&&!w.inner&&leadBody(w)?.duct?DUCT_SLACK+8:clamp(d*.35,26,60))}
  const span=a.clone().add(delta).sub(b);
  if(span.length()>radius)delta.copy(span.setLength(radius).add(b).sub(a))
 }
 if(loose&&w.refs.length===1){
  const q=leadBody(w);
  if(q){
   const from=clearBend(w,seatDelta(w,target(w)).add(unseatOffset(w,w.refs[0].p,w.refs[0].q))),free=q.len-q.exit;
   // A short stiff lead hardly gives: the shorter it is, the less its loose end can be led away.
   if(!q.duct&&!w.inner&&free<100){const far=delta.clone().sub(from),most=Math.max(4,free*.17);if(far.length()>most)delta.copy(from).add(far.setLength(most))}
   if(!bendsTo(w,q,delta)){
    const to=delta.clone();
    let lo=0,hi=1;for(let i=0;i<9;i++){const f=(lo+hi)/2;if(bendsTo(w,q,delta.lerpVectors(from,to,f)))lo=f;else hi=f}
    delta.lerpVectors(from,to,lo)
   }
  }
 }
 if(loose&&w.inner&&w.box&&typeof boxSolids==='function'){
  const b=ctrlBox(w.box);
  if(b&&b.lift.body>10){
   const up=b.lift.body,solids=boxSolids(b),p0=restVec(w),hostP=b.host.position;
   const outAx=leadOutAxis(w,w.refs[0]);
   const orient=typeof leadTargetOrient==='function'?leadTargetOrient(w,w.refs[0],true,delta):null;
   if(orient)outAx.applyQuaternion(orient);
   const exit=Math.min(12,leadBody(w)?.exit||8),pad=2.8;
   const pushPt=pt=>{
    let moved=false;
    for(const c of solids){
     const lx=pt.x-c.min.x+pad,hx=c.max.x+pad-pt.x;
     const ly=pt.y-c.min.y+pad,hy=c.max.y+pad-pt.y;
     const lz=pt.z-(c.min.z+up)+pad,hz=c.max.z+up+pad-pt.z;
     if(lx<=0||hx<=0||ly<=0||hy<=0||lz<=0||hz<=0)continue;
     const m=Math.min(lx,hx,ly,hy,lz);
     if(m===lz)pt.z-=lz;else if(m===ly)pt.y-=ly;else if(m===hy)pt.y+=hy;else if(m===lx)pt.x-=lx;else pt.x+=hx;
     moved=true
    }
    return moved
   };
   const tip=V(p0.x+delta.x-hostP.x,p0.y+delta.y-hostP.y,p0.z+delta.z+up-hostP.z),t0=tip.clone();
   for(let pass=0;pass<4;pass++){
    pushPt(tip);
    const mid=tip.clone().addScaledVector(outAx,exit*0.5),m0=mid.clone();
    if(pushPt(mid))tip.add(mid.sub(m0));
    const s0=tip.clone().addScaledVector(outAx,exit),s1=s0.clone();
    if(pushPt(s1))tip.add(s1.sub(s0))
   }
   delta.x+=tip.x-t0.x;delta.y+=tip.y-t0.y;delta.z+=tip.z-t0.z
  }
 }
 return delta
}
// The bare facts of one loose end: free length, far anchor, thickness and where its sleeve ends.
const bodies3=new Map();
function leadBody(w){
 if(bodies3.has(w))return bodies3.get(w);
 const ref=w.refs[0],P=leadBase(ref.p);let best=null,near=1e9;
 for(const m of G[ref.tag]?.children||[]){
  if(RIGID_MAT.test(m.userData.mat||''))continue;
  const t=tubeInfo(m,m.userData.rest||m.geometry.attributes.position.array);if(!t)continue;
  for(const [a,b] of t.pieces)for(const [e,f] of [[a,b],[b,a]]){
   const d=t.pts[e].distanceTo(P);
   if(d<near){
    // The free stretch ends where the lead goes into a duct, or at the sleeve on its other terminal.
    const s=f>e?1:-1;let g=f,duct=false,tail=0;
    if(!inDuctAt(P,-2.5))for(let i=e;i!==f+s;i+=s)if(Math.abs(t.arc[i]-t.arc[e])>14&&inDuctAt(t.pts[i],-2.5)){g=i;duct=true;break}
    if(!duct)for(const u of terminals)for(const r of u.refs)if(r.tag===ref.tag&&u!==w){const p=leadBase(r.p);if(p.distanceTo(t.pts[f])<16&&p.distanceTo(P)>8)tail=Math.max(tail,endFrame(u,r).exit||0)}
    if(tail)while(g!==e&&Math.abs(t.arc[g]-t.arc[f])<tail)g-=s;
    near=d;best={far:t.pts[g].clone(),back:t.tan[g].clone().multiplyScalar(-s),len:Math.abs(t.arc[g]-t.arc[e])+d,r:t.radius,duct}
   }
  }
 }
 if(best){best.exit=endFrame(w,ref).exit||4;best.out=leadOutAxis(w,ref)}
 bodies3.set(w,best);return best
}
// Copper only bends so far and does not stretch: how short or long the gap from the sleeve to the far
// anchor may be. A loose end that rests too close rides up instead of folding its lead.
// In an open control box the terminals hang above the box floor, where the conductor is still held.
const hangs=w=>{const b=w.inner&&ctrlBox(w.box);return b&&!b.wires.find(q=>q.tag===w.refs[0].tag)?.jumper&&b.lift.body||0};
function bendGap(w,q,delta){const E=leadBase(w.refs[0].p).add(delta).addScaledVector(q.out,q.exit).sub(q.far);E.z+=hangs(w);return E}
function bendNeed(q){
 if(q.duct)return Math.min(12+4*q.r,(q.len-q.exit)*.93); // spare length slides into the duct, but not the sleeve
 const free=q.len-q.exit,R=7*q.r,th=free/(4*R);
 return Math.max(q.out.dot(q.back)>.5?2*R*.7:0,th<Math.PI/2?4*R*Math.sin(th)*.96:th<2.4?4*R*Math.sin(th)*.8:0)
}
const FORK_SLACK=4;
function clearBend(w,delta){
 const q=w.refs.length===1&&!w.group&&leadBody(w);if(!q)return delta;
 const E=bendGap(w,q,delta),need=Math.min(bendNeed(q),(q.len-q.exit)*.97),flat=Math.hypot(E.x,E.y);
 if(E.length()<need&&metaOf(w)?.kind==='fork'&&!w.box){
  // A fork stays level: it stops as soon as its prongs are clear of the screw, then eases aside, before it would ever rise.
  const seat=seatDelta(w,target(w)),pull=delta.clone().sub(seat),n=pull.length()||1,ux=pull.x/n,uy=pull.y/n;
  let best=null,most=-1;
  for(const side of [0,3,-3,6,-6,9,-9])for(const go of [n,n-1,n-2].filter(g=>g>5.5)){
   const d=seat.clone();d.x+=ux*go-uy*side;d.y+=uy*go+ux*side;
   const gap=bendGap(w,q,d).length();if(gap>=need)return delta.copy(d);
   if(gap>most){most=gap;best=d}
  }
  // A short lead gives a little at the bend instead of lifting the fork off its own level.
  return delta.copy(best)
 }
 if(E.length()<need)delta.z+=Math.min(18,Math.sqrt(Math.max(0,need*need-flat*flat))-E.z);
 return delta
}
// A lead that comes out of a duct can be drawn out by the spare length lying in there.
const DUCT_SLACK=62;
function bendsTo(w,q,delta){
 const E=bendGap(w,q,delta),d=E.length();
 // Neither the sleeve nor the lug may be pushed into a duct.
 if(!w.inner){const tip=leadBase(w.refs[0].p).add(delta);if(inDuctAt(tip,-2)||inDuctAt(E.clone().add(q.far),-q.r-2)||inDuctAt(tip.addScaledVector(q.out,q.exit/2),-2))return false}
 // The sleeve may not be carried past the far anchor, or the lead would have to double back.
 q.face??=(H=>-q.out.dot(H)/Math.max(1,H.length()))(bendGap(w,q,V()));
 return -q.out.dot(E)/Math.max(1,d)>=Math.min(q.face,.3)-.35&&d>=Math.min(bendNeed(q),(q.len-q.exit)*.97)-.5&&d<=(q.len-q.exit)*(q.duct?1:.985)+(q.duct?DUCT_SLACK:0)
}
function fitsLead(w,s){
 if(!w||w.blank)return true;
 const d=seatDelta(w,s);
 if(w.inner&&w.refs.length===1){const q=leadBody(w);if(q)return bendGap(w,q,d).length()<=q.len-q.exit+.5}
 return limitLead(w,d.clone(),false).distanceTo(d)<.01
}
function cancelWireDrag(rollback=false,skipApply=false){
 clearTimeout(waitScrew);waitScrew=0;
 cancelAnimationFrame(handFrame);handFrame=0;
 aimAt(null);
 const tags=handTags,prev=handStart;
 handStart=handTags=handOffset=handGood=handTurn=goodTurn=handWire=dragFrom=overSlot=null;handClamped=false;dockAside(false);positionSockets();
 if(rollback&&prev&&isOpen(prev.w)&&!prev.open){
  wiring.open.delete(prev.w.id);lead=prev.lead;changed();refreshSockets()
 }else if(tags&&!skipApply){applyLeads(tags);dirty=true}
}
// Open the destination screw while the wire is over it; let it run back down when the wire moves on.
function aimAt(s){
 const g=s&&lead&&isClamped(lead)&&screwParts(s.screw)?s.screw:null;
 if(g===aimScrew)return;
 if(aimScrew)liftWatch.add(aimScrew);
 aimScrew=g;
 if(g){aimLift=liftFor(lead,g);liftWatch.add(g)}
 dirty=true
}
let waitScrew=0;
// A free ring lug is both on top of what lies under it and beside any hanging screw it is level with.
function ringClear(w,offset){
 const p0=restVec(w),p=offset.clone().add(p0);
 for(let i=0;i<3;i++){p.z=Math.max(p.z,supportZ(w,p.x,p.y));dodgeScrews(w,p)}
 p.z=Math.max(p.z,supportZ(w,p.x,p.y));dodgeScrews(w,p);
 return p.sub(p0)
}
function slotDragOver(id,x,y){
 clearTimeout(waitScrew);waitScrew=0;
 if(!dragFrom){
  const from=sockets.find(t=>t.id===id),w=from&&holderOf(from);
  if(!from||!w||w.blank||isCovered(from)||arrange||showPins)return;
  if(editing!==coverForTerminal(from))editCover(coverForTerminal(from));
  handStart={w,open:isOpen(w),lead};
  if(lead!==w)pickUp(from);
  if(lead!==w||!isOpen(w)){handStart=null;return}
  dragFrom=id;handWire=w;refreshTops();handTags=new Set(w.refs.map(r=>r.tag));handClamped=false;
  parked.delete(w);flight=null;cv.style.cursor='grabbing';dockAside(true);
  positionSockets();
  // Start backing out a ring or fork screw immediately when grabbed in a single drag stroke.
  if(isClamped(w)){
   const g=target(w)?.screw;
   if(g){liftWatch.add(g);stepScrews(performance.now())}
  }
 }
 if(!lead||lead!==handWire||isCovered(lead))return cancelWireDrag(true);
 // Wait until the origin screw finishes backing out before pulling a newly unseated lug into the hand.
 if(handStart&&!handStart.open&&isClamped(lead)){
  const g0=target(lead)?.screw;
  const remain=g0?screwRemainMs(g0,liftFor(lead,g0),performance.now()):0;
  if(remain>0){
   waitScrew=setTimeout(()=>{if(dragFrom===id&&lead===handWire)slotDragOver(id,x,y)},remain+30);
   handOffset=seatDelta(lead,target(lead));
   if(!handFrame)handFrame=requestAnimationFrame(()=>{handFrame=0;if(handTags){moveHand();dirty=true}});
   return
  }
 }
 const s=socketHit(x,y,false),next=s&&(canMoveTo(s)||s===target(lead))?s:null;
 if(next!==overSlot){
  overSlot=next;positionSockets();
 }
 aimAt(next);
 // Follow the pointer in the plane of the wire's seat, or magnet-align above/in front of target slot.
 const seat=leadVec(target(lead).at);seat.z+=6;
 const on=carrier(lead);if(on)seat.add(on);
 const [u,v]=project(seat),d=deltaWorld(x-u,y-v).add(seatDelta(lead,target(lead)));d.z+=6;
 if(next){
  d.copy(seatDelta(lead,next));
  if(isRing(lead)&&!isCaptive(next.screw)){
   d.z+=isPost(next.screw)?POST_RISE:5.5;
   // Until the screw has backed out, the ring waits beside the hole, clear of the head on its way up.
   const rest=screwRemainMs(next.screw,liftFor(lead,next.screw),performance.now());
   if(rest>0){
    d.addScaledVector(slotOutAxis(next),16);clearTimeout(waitScrew);
    waitScrew=setTimeout(()=>{if(dragFrom===id&&overSlot===next)slotDragOver(id,x,y)},rest+30)
   }
  }
  else{d.addScaledVector(slotOutAxis(next),isFork(lead)||isCaptive(next.screw)?8:4.5);if(!isFork(lead)&&!isCaptive(next.screw))d.z+=1.0}
  // Held in front of the terminal, it stays above whatever is already fitted there.
  // A ring goes in under its backed-out screw: it keeps that height and rises only over a wire already on the seat,
  // never as far as the screw. A fork or ferrule comes in over whatever is there.
  const p0=restVec(lead),x1=p0.x+d.x,y1=p0.y+d.y;
  if(isRing(lead)&&!isCaptive(next.screw)&&!isPost(next.screw)){
   if(next!==target(lead)&&!holderOf(next).blank){const up=Math.min(overWires(lead,x1,y1,leadOutAxis(lead,lead.refs[0]),Math.min(endFrame(lead,lead.refs[0]).rigid,26))-p0.z,d.z+3);if(d.z<up)d.z=up}
  }else{const low=supportZ(lead,x1,y1)-p0.z;if(d.z<low)d.z=low}
 }else{
  const p0=restVec(lead),low=supportZ(lead,p0.x+d.x,p0.y+d.y);
  if(p0.z+d.z<low)d.z=low-p0.z;
  if(isRing(lead)){d.copy(dodgeScrews(lead,d.clone().add(p0)).sub(p0));const up=supportZ(lead,p0.x+d.x,p0.y+d.y);if(p0.z+d.z<up)d.z=up-p0.z}
  // A fork leaves its own screw level and along its axis; only once clear does it come up to the hand.
  if(isFork(lead)&&!lead.box){
   const s0=seatDelta(lead,target(lead)),ax=slotOutAxis(target(lead)).clone().setZ(0).normalize(),h=d.clone().sub(s0).setZ(0),go=Math.max(h.dot(ax),h.length()-6,0);
   const k=clamp((go-9)/7,0,1),e=k*k*(3-2*k),smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
   // Carried sideways, past the sleeves standing next to it, it first draws out, then lifts over them, then crosses.
   const side=Math.abs(h.x*ax.y-h.y*ax.x),up=Math.max(e,smooth((side-.3)/.8)),across=Math.max(e,smooth((side-1.1)/1.6));
   const base=s0.clone().addScaledVector(ax,Math.max(Math.min(go,9),9*smooth(side/.3))),want=d.clone();
   d.set(base.x+(want.x-base.x)*across,base.y+(want.y-base.y)*across,base.z+(want.z-base.z)*up);
   if(up>0){const low=supportZ(lead,p0.x+d.x,p0.y+d.y)-p0.z;if(d.z<low)d.z+=(low-d.z)*up}
  }
 }
 const rawD=d.clone();
 handOffset=limitLead(lead,d,!next);
 if(!next&&isRing(lead))handOffset=ringClear(lead,handOffset);
 const excessSq=rawD.distanceToSquared(handOffset);
 if(excessSq>0.25){
  if(!handClamped){handClamped=true;guide('The wire is at full length.')}
 }else if(excessSq<0.04){
  handClamped=false
 }
 if(!handFrame)handFrame=requestAnimationFrame(()=>{
  handFrame=0;if(handTags){moveHand();dirty=true}
 })
}
// Leads are solid: where the held one would have to pass through another, the hand stops at the last clear spot.
const touching=tags=>{let c=0;for(const k of tags)for(const m of G[k]?.children||[])c=Math.max(c,(m.userData.clash||0)-.35);return c};
const handPose=()=>leadAnim.get(handWire.id+'|'+handWire.refs[0].tag)?.qf.clone()||null;
function moveHand(){
 handTurn=null;applyLeads(handTags);
 if(overSlot||!handOffset)return void(handGood=null);
 const now=touching(handTags);
 if(now<Math.max(.25,goodTouch)||!handGood){goodTouch=now;handGood=handOffset.clone();goodTurn=handPose();return}
 // The lug keeps its angle too: turning on the spot would work it into the neighbour just the same.
 const want=handOffset.clone(),from=handGood.clone();handTurn=goodTurn;
 for(const f of [.5,.25,0]){handOffset=from.clone().lerp(want,f);applyLeads(handTags);if(!f||touching(handTags)<Math.max(.25,goodTouch))break}
 handGood=handOffset.clone()
}
function slotDrop(id,x,y){
 if(!dragFrom)return;
 const s=socketHit(x,y,false),w=handWire,keep=handOffset?.clone();
 const isSlot=!!(s&&lead&&(canMoveTo(s)||target(lead)===s));
 cancelWireDrag(false,isSlot||!!(w&&keep&&isOpen(w)));
 if(!lead){refreshSockets();return}
 if(isSlot){if(isOpen(lead))lead._settle=true;chooseSocket(s);return} // dropped by hand: seat from where it is
 if(s&&s!==target(lead))guide(why(s));
 if(lead)setTimeout(()=>{if(lead&&!pointers.size)frameRow(lead)},180);
 // Free space: gently settle the loose wire (~2 mm relax above board, never clipping floor).
 if(w&&keep&&isOpen(w)){
  const p0=restVec(w),settled=keep.clone();
  // Let go, the end drops onto whatever is under it: the board or the top of a device.
  const lay=()=>{settled.z=supportZ(w,p0.x+settled.x,p0.y+settled.y)-p0.z};
  lay();limitLead(w,settled);lay();
  if(isRing(w))settled.copy(ringClear(w,settled));
  w._settle=true;
  parked.set(w,settled);
  applyLeads(new Set(w.refs.map(r=>r.tag)));dirty=true
 }
 refreshSockets()
}
const DOCK_ICONS={
 'Connect':'M9 12h6M7 7h2a5 5 0 0 1 0 10H7a5 5 0 0 1 0-10Zm8 0h2a5 5 0 0 1 0 10h-2',
 'Disconnect':'M15 7h2a5 5 0 0 1 0 10h-2m-6 0H7A5 5 0 0 1 7 7h2M9.5 14.5l5-5',
 'Cover on':'M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2ZM7 11V7a5 5 0 0 1 10 0v4',
 'Done':'M18 6 6 18M6 6l12 12',
 'List':'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
 'ViewWire':'<rect x="3" y="6.5" width="18" height="10" rx="2"/><path d="M9 6.5v10M15 6.5v10M6 16.5V21M12 16.5V21M18 16.5V21"/><circle cx="6" cy="11.5" r="1.4"/><circle cx="12" cy="11.5" r="1.4"/><circle cx="18" cy="11.5" r="1.4"/><path d="M5 3.5h3M16 3.5h3"/>',
 'ViewPart':'<path d="M3 7.5V4.5A1.5 1.5 0 0 1 4.5 3h3M16.5 3h3A1.5 1.5 0 0 1 21 4.5v3M21 16.5v3a1.5 1.5 0 0 1-1.5 1.5h-3M7.5 21h-3A1.5 1.5 0 0 1 3 19.5v-3"/><path d="M12 7.2 16.5 9.8v4.8L12 17.2l-4.5-2.6V9.8Z"/><path d="M7.5 9.8 12 12.3l4.5-2.5M12 12.3v4.9"/>',
 'Reset':'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
 'Fuse':'M1.5 12h21M5 7.5h14v9H5ZM8.5 7.5v9M15.5 7.5v9',
 'Cover off':'M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2ZM7 11V7a5 5 0 0 1 9.9-1',
 'Specs':'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2ZM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7Z'
};
function dockButton(actions,name,fn,kind='',label=name){
 const b=document.createElement('button');b.type='button';b.title=label;b.setAttribute('aria-label',label);b.className=kind;
 const ic=DOCK_ICONS[name]||'',body=ic.startsWith('<')?ic:'<path d="'+ic+'"/>';
 b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg><span>'+label+'</span>';b.onclick=()=>{wakeSound();fn()};actions.append(b);return b
}
function refreshSockets(){
 if(!editing)return;
 if(!isCoverRemoved(editing)||showPins||arrange){closeSockets();return}
 const id=editing,c=coverById[id],own=slotsOf(id);
 if(lead&&!isOpen(lead))lead=null;
 // Targets on other open blocks the held wire also reaches.
 const slots=[...new Set((lead?[...own,...sockets.filter(s=>s!==target(lead)&&coverForTerminal(s)!==id&&reachable(coverForTerminal(s))&&canMoveTo(s)),target(lead)]:own).map(seatIn))];
 placeChevrons(false);contacts.replaceChildren();slotPoints.clear();
 const head=document.createElement('div'),title=document.createElement('strong'),hint=document.createElement('small'),actions=document.createElement('div');
 head.className='dockHead';actions.className='dockActions';
 const loose=own.filter(s=>isOpen(holderOf(s))).length;
 title.textContent=lead?slotTitle(lead):c.title;
 hint.textContent=lead?'Drag to terminal \u00b7 click to connect'
  :loose?loose+' open \u00b7 click a terminal':'Click to disconnect \u00b7 drag to rewire';
 title.title=title.textContent;head.append(title,hint);fillDock(head,actions);
 const add=(name,fn,kind,label)=>dockButton(actions,name,fn,kind,label);
 if(lead){add('Connect',releaseLead,'primary');add('Disconnect',leaveLoose)}
 else add('List',()=>{const t=own.find(s=>!s.blank)||own[0];closeSockets();showTerminals(t&&!t.blank?t:null)},'','Terminals');
 if(!lead){const vl=wiringViewLabel(id);add(/^Whole\b|^Focus part/i.test(vl)?'ViewPart':'ViewWire',()=>wiringView(id),'',vl);}
 if(id==='fuse')add('Fuse',()=>{toggleCartridge();refreshSockets()},'',wiring.fuseOut?(wiring.blown?'Replace fuse':'Install fuse'):'Remove fuse');
 if(!c.bare)add('Cover on',()=>{closeSockets();toggleCover(id,false)},'','Close cover');
 if(!lead&&typeof openCatalogForDevice==='function'){const devId=coverDevice[id]||op;if(catalogItemForDevice(devId))add('Specs',()=>openCatalogForDevice(devId),'','Catalog')}
 if(partWires(id).length||id==='fuse'&&(wiring.fuseOut||wiring.blown))add('Reset',()=>resetPart(id),'','Reset wiring');
 add('Done',finishDevice);
 for(const s of slots){
  const w=holderOf(s);
  const baseCls=lead&&target(lead)===s?'held':canMoveTo(s)?'target':isOpen(w)?'loose':'';
  const poly=_makeBayPoly(baseCls);
  poly.dataset.base=baseCls;
  poly.dataset.state=baseCls==='target'?(w.blank||isOpen(w)?'empty':swapsWith(s)?'swap':'occupied'):baseCls;
  const rim=poly.rim=_makeBayPoly('keyline');
  rim.style.cssText='stroke:#081523;stroke-opacity:.66;fill:none;transition:none;stroke-linejoin:round';
  for(const el of [rim,poly])el.setAttribute('pathLength','100');
  contacts.append(rim,poly);slotPoints.set(s,poly)
 }
 positionSockets();dirty=true
}
