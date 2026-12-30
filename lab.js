const marker=document.createElement('button');
marker.className='pinpoint';marker.hidden=true;stage.append(marker);
const pinLayer=document.createElement('div');
pinLayer.className='pinLayer';stage.append(pinLayer);
let selected=null,selectedGroup=EXTERNAL,showPins=false;
const stateOf=t=>wiring.open.has(t.id)?'OPEN':target(t)===t?'OK':isSlotFree(t)?'MOVED':'SWAP';
function pinPos(t){
 const [x,y,z]=wiring.open.has(t.id)?t.at:target(t).at;
 const on=carrier(t);if(on)return [x+on.x,y-on.y,z+on.z];
 return [x,y,z]
}
let lastPins='';
function termActive(t){
 return !t.fixed&&(ev.specs?.brakeType==='analog'?t.section!=='Limit switch':!t.analogOnly)&&(ev.specs?.diodeInstalled!==false||!t.diodeOnly)
}
function placeMarker(){
 positionSockets();
 if(!selected||!termActive(selected)){marker.hidden=true}else{
  const [x,y,z]=pinPos(selected),[u,v]=project(V(x,-y,z));
  marker.hidden=u<4||v<4||u>W-4||v>H-4;
  marker.style.left=u+'px';marker.style.top=v+'px';marker.title=trName(selected.title);
  marker.style.pointerEvents=selected.group||selected.fixed||!coverForTerminal(selected)?'':'none'
 }
 if(!showPins){lastPins='';if(pinLayer.childElementCount)pinLayer.textContent='';return}
 const trLab=(s,ctx)=>ctx?trUi(s,ctx):trName(s);
 const langKey=typeof EV_I18N==='object'&&EV_I18N?EV_I18N.getLang():'en';
 const layout=[langKey,W,H,px,yaw,tilt,focus.x,focus.y,focus.z,ev.specs?.brakeType,ev.specs?.diodeInstalled,...[motion.motor,motion.limit,motion.foot].flatMap(m=>m?.pos.toArray()||[]),...coverState.removed,...wiring.open,...Array.from(dest,([a,b])=>a.id+'>'+b.id)].join('|');
 if(lastPins===layout)return;
 lastPins=layout;
 const frag=document.createDocumentFragment();
 if(typeof COVERS!=='undefined'){
  const isAn=typeof ev==='object'&&ev?.specs?.brakeType==='analog';
  for(const c of COVERS){
   if(c.fixed||(isAn&&c.id==='limit'))continue;
   const [u,v]=project(coverWorldCenter(c));
   if(u<8||v<8||u>W-8||v>H-8)continue;
   const off=coverState.removed.has(c.id);
   const chip=document.createElement('button');
   chip.className='coverChip'+(off?' removed':'');
   chip.style.left=u+'px';chip.style.top=v+'px';
   chip.textContent=trLab(c.title)+' · '+trLab(off?'OPEN':'COVER','cover');
   chip.title=trName(trUi(c.title+' cover · click to '+(off?'reinstall':'remove')));
   chip.onclick=e=>{e.stopPropagation();toggleCover(c.id)};
   frag.append(chip)
  }
 }
 for(const t of terminals){
  if(!termActive(t)||t.group)continue;
  const [x,y,z]=pinPos(t),[u,v]=project(V(x,-y,z));
  if(u<6||v<6||u>W-6||v>H-6)continue;
  const locked=typeof isCovered==='function'&&isCovered(t);
  const dot=document.createElement('button');
  dot.className='pinDot'+(locked?' locked':stateOf(t)!=='OK'?' bad':'');
  dot.style.left=u+'px';dot.style.top=v+'px';
  dot.title=trName(termName(t))+' · '+trUi(locked?'Remove '+coverById[coverForTerminal(t)].title+' cover first':stateOf(t));
  dot.onclick=e=>{
   e.stopPropagation();
   if(locked){
    const c=coverById[coverForTerminal(t)];
    guide('Remove the '+partName(c.title)+' cover first.');
    return;
   }
   selected=t;showPins=false;dirty=true;placeMarker();showTerminals(t)
  };
  frag.append(dot)
 }
 pinLayer.textContent='';pinLayer.append(frag)
}
// The located terminal is handled in 3D: the list only opens when asked for. The pointer passes
// through to the canvas, so one stroke loosens and drags; this handler serves keyboard activation.
marker.onclick=()=>{
 const t=selected;if(!t)return;
 if(t.group||t.fixed||!coverForTerminal(t)){toggleTerminal(t);return}
 chooseSocket(target(t))
};
function locate(t){
 selected=t;const [x,y,z]=pinPos(t);
 $('modal').close();leaveDevice();homeShot=null;
 flyShot(shotOf(cornersOf(x-38,x+38,y-26,y+26,z,z),{tilt:.26,fill:.8}),{always:true});warn(termName(t)+' · '+(typeof isCovered==='function'&&isCovered(t)?'COVERED':stateOf(t)))
}
const needsFuse=s=>coverForTerminal(s)==='fuse'&&(wiring.fuseOut||hardware.cartPhase!==0||!!hardware.refit); // the link is on its way
function toggleTerminal(t){
 if(t.fixed)return false;
 if(typeof isCovered==='function'&&isCovered(t)){
  const c=coverById[coverForTerminal(t)];
  guide('Remove the '+partName(c.title)+' cover first.');
  return false;
 }
 if(wiring.open.has(t.id)&&needsFuse(target(t))){guide('Wait for the fuse to settle.');return false}
 if(!wiring.open.has(t.id))wiring.open.add(t.id);
 else if(!connectSafely(t,target(t),()=>wiring.open.delete(t.id)))return false;
 changed(false,!wiring.open.has(t.id));warn('The '+termName(t)+' wire is '+(wiring.open.has(t.id)?'loose.':'tight.'));
 return true;
}
function changed(quiet,directSeat){ // quiet===true: the caller supplies its own sound (fuse cartridge, maintenance)
 syncNet();applyLeads();
 const seated=directSeat??(editing&&lead&&!isOpen(lead));
 if(quiet!==true){
  soundHardware(seated?'plug':'unplug')
 }
 dirty=true;update()
}
// Every crimped end moves as one rigid piece: plate, barrel, sleeve and the first part of the
// conductor. The rest of the conductor bends smoothly back to its route.
let bulletTags=null;
const BULLET_SPLIT=-873.5;
const HARDWARE=/^(lug|ice|vinyl|shrink|bullet)(\.|$)/;
const RIGID_MAT=/^(lug|copper|ice|vinyl|shrink|bullet|legend|ink)(\.|$)/;
const endFrames=new Map(),frameOf=new Map();
// Wiring ducts as x, y, width, height (y down). What lies inside one is held there by the lid.
const DUCTS=[[325,6,34,518],[122,6,203,34],[122,206,203,34],[128,674,218,34],[346,674,34,479],[128,818,218,34],[2,1153,378,34],[409,86,788,34]];
const inDuctAt=(p,e=1.5)=>DUCTS.some(([x,y,w,h])=>p.x>x+e&&p.x<x+w-e&&-p.y>y+e&&-p.y<y+h-e)&&p.z<62;
function boardFloor(x,y){return x>=-2&&x<=1199&&y>=-1190&&y<=2?0:-12.25}
// Highest face of any fitted part over each 2 mm cell, so a wire put down or dragged over a device rests on top of it.
// Rebuilt at the start of every drag, because covers and lids change what is on top.
const TOP={x0:-40,y0:-1230,c:2,nx:640,ny:640};let topGrid=null;
function buildTops(){
 const {x0,y0,c,nx,ny}=TOP,g=topGrid=new Float32Array(nx*ny).fill(-12.25),a=V(),b=V(),d=V();
 // Screw heads, plates and nuts move, so they are left out of the table and kept as a footprint each (see screwTop).
 const loose=new Map();
 for(const s of screws){
  if(s.slots[0].box)continue;const P=screwParts(s);if(!P)continue;
  let top=-1e9,r=0;
  for(const p of P.parts){
   let set=loose.get(p.m);if(!set)loose.set(p.m,set=new Set());for(const i of p.idx)set.add(i);
   p.m.updateWorldMatrix(true,false);
   for(let i=0;i<p.rest.length;i+=3){a.set(p.rest[i],p.rest[i+1],p.rest[i+2]).applyMatrix4(p.m.matrixWorld);top=Math.max(top,a.z);r=Math.max(r,Math.abs(a.x-P.cx),Math.abs(a.y-P.cy))}
  }
  s._top={z:top,r}
 }
 const put=(x,y,z)=>{const i=Math.floor((x-x0)/c),j=Math.floor((y-y0)/c);if(i>=0&&j>=0&&i<nx&&j<ny&&z>g[j*nx+i])g[j*nx+i]=z};
 for(const [tag,group] of Object.entries(G)){
  if(/^(wire|sheath|flex|hose)/.test(tag)||!group.visible)continue;
  group.updateWorldMatrix(true,true);
  group.traverse(o=>{
   if(!o.isMesh||!o.visible||/legend|ink/.test(o.userData.mat||''))return;
   const P=o.geometry.attributes.position,I=o.geometry.index?.array,n=I?I.length:P.count,moving=loose.get(o);
   for(let t=0;t<n;t+=3){
    if(moving?.has(I?I[t]:t))continue;
    a.fromBufferAttribute(P,I?I[t]:t).applyMatrix4(o.matrixWorld);b.fromBufferAttribute(P,I?I[t+1]:t+1).applyMatrix4(o.matrixWorld);d.fromBufferAttribute(P,I?I[t+2]:t+2).applyMatrix4(o.matrixWorld);
    put(a.x,a.y,a.z);put(b.x,b.y,b.z);put(d.x,d.y,d.z);
    const lx=Math.min(a.x,b.x,d.x),hx=Math.max(a.x,b.x,d.x),ly=Math.min(a.y,b.y,d.y),hy=Math.max(a.y,b.y,d.y);
    if(hx-lx<c&&hy-ly<c)continue;
    const den=(b.y-d.y)*(a.x-d.x)+(d.x-b.x)*(a.y-d.y);if(Math.abs(den)<1e-6)continue;
    for(let j=Math.max(0,Math.ceil((ly-y0)/c-.5));j<ny&&y0+(j+.5)*c<=hy;j++)for(let i=Math.max(0,Math.ceil((lx-x0)/c-.5));i<nx&&x0+(i+.5)*c<=hx;i++){
     const x=x0+(i+.5)*c,y=y0+(j+.5)*c,u=((b.y-d.y)*(x-d.x)+(d.x-b.x)*(y-d.y))/den,v=((d.y-a.y)*(x-d.x)+(a.x-d.x)*(y-d.y))/den,w=1-u-v;
     if(u<0||v<0||w<0)continue;
     const z=u*a.z+v*b.z+w*d.z;if(z>g[j*nx+i])g[j*nx+i]=z
    }
   }
  })
 }
}
let topsFor='';
function refreshTops(){
 const key=Object.values(G).map(g=>(g.visible?1:0)+':'+Math.round(g.position.x+g.position.y*3+g.position.z*7)).join();
 if(key!==topsFor||!topGrid){topsFor=key;buildTops()}
}
// A screw backed right out for a ring hangs high over its hole, and the lug passes underneath. Every other screw, and
// one about to be run back in, is solid where it sits.
const hangsClear=s=>s===aimScrew&&aimLift>=10||s.slots.some(x=>{const h=holderOf(x);return !h.blank&&isRing(h)&&!isCaptive(s)&&wiring.open.has(h.id)&&!isCovered(h)});
function screwTop(x,y){
 let z=-1e9;
 for(const s of screws){
  const P=s._parts,t=s._top;if(!t||!P||Math.abs(x-P.cx)>t.r||Math.abs(y-P.cy)>t.r||hangsClear(s))continue;
  z=Math.max(z,t.z+Math.min(P.to,FORK_LIFT))
 }
 return z
}
// A hanging screw is solid too. A lug carried high enough to meet one is eased round it, neither up through it nor in.
function dodgeScrews(w,p){
 const axis=leadOutAxis(w,w.refs[0]),reach=Math.min(endFrame(w,w.refs[0]).rigid,26);
 for(let pass=0;pass<4;pass++){
  let worst=0,px=0,py=0;
  for(const s of screws){
   const P=s._parts,t=s._top;if(!t||!P||P.to<10)continue;
   const tip=P.z0-P.L/2+P.to;if(p.z+8<tip||p.z-2>t.z+P.to)continue;
   // Nearest point of the lug and sleeve to the screw's axis. Across the run it is pushed sideways, past either end straight away.
   for(const swing of [-.65,-.35,0,.35,.65]){
    const c=Math.cos(swing),sn=Math.sin(swing),run={x:axis.x*c-axis.y*sn,y:axis.x*sn+axis.y*c};
   const along=(P.cx-p.x)*run.x+(P.cy-p.y)*run.y,a=clamp(along,-5,reach),dx=p.x+run.x*a-P.cx,dy=p.y+run.y*a-P.cy,d=Math.hypot(dx,dy),need=t.r+4.5-d;
   if(need>worst){
    worst=need;
    if(a===along){const side=(-run.y*dx+run.x*dy)<0?-1:1;px=-run.y*side;py=run.x*side}
    else{px=d>1e-3?dx/d:-axis.x;py=d>1e-3?dy/d:-run.y}
   }
  }
  }
  if(!worst)break;
  p.x+=px*(worst+.2);p.y+=py*(worst+.2)
 }
 return p
}
function surfaceTop(x,y){
 if(!topGrid)buildTops();
 const {x0,y0,c,nx,ny}=TOP,i=Math.floor((x-x0)/c),j=Math.floor((y-y0)/c);
 return Math.max(i>=0&&j>=0&&i<nx&&j<ny?topGrid[j*nx+i]:-12.25,boardFloor(x,y),screwTop(x,y))
}
// Lowest height (of the lead's end point) at which its lug and sleeve rest on whatever is underneath.
function supportZ(w,x,y){
 const ref=w.refs[0],axis=leadOutAxis(w,ref),reach=Math.min(endFrame(w,ref).rigid,26);let top=boardFloor(x,y);
 for(const swing of isRing(w)?[-.3,0,.3]:[0]){
  const ax=axis.x*Math.cos(swing)-axis.y*Math.sin(swing),ay=axis.x*Math.sin(swing)+axis.y*Math.cos(swing);
  for(let s=isRing(w)?-4:0;s<=reach;s+=2.5)for(const side of isRing(w)?[-4,0,4]:[-2,0,2])top=Math.max(top,surfaceTop(x+ax*s-ay*side,y+ay*s+ax*side))
 }
 return Math.max(top+Math.max(2.5,w.at[2]-leadBase(ref.p).z-sleeveSpan(w)[0]+.3),overWires(w,x,y,axis,reach))
}
// The held lug and sleeve cannot bend, so they are carried over the other wires rather than through them.
function overWires(w,x,y,axis,reach){
 const own=new Set(w.refs.map(r=>r.tag)),low=-sleeveSpan(w)[0];let top=-1e9;
 for(const c of conductors()){
  if(own.has(c.tag)||c.tag.startsWith('flex.'))continue;
  const Q=c.mesh.userData.path||c.tube.pts,pad=c.tube.radius+3.5,B=runBox(Q);
  if(B.x1<x-reach-pad||B.x0>x+reach+pad||B.y1<y-reach-pad||B.y0>y+reach+pad)continue;
  for(const [a,b] of c.tube.pieces)for(let i=a+1;i<=b;i++){
   const p=Q[i-1],q=Q[i],n=Math.max(1,Math.ceil(p.distanceTo(q)/2));
   for(let k=0;k<=n;k++){
    const px=p.x+(q.x-p.x)*k/n,py=p.y+(q.y-p.y)*k/n,s=clamp((px-x)*axis.x+(py-y)*axis.y,0,reach);
    if(Math.hypot(px-x-axis.x*s,py-y-axis.y*s)<pad&&!inDuctAt(q,-2))top=Math.max(top,p.z+(q.z-p.z)*k/n+c.tube.radius)
   }
  }
 }
 return top+low+.4
}const _qtTmp=V();
function quatBetween(a,b,out){
 const dot=a.dot(b);
 if(dot>0.999999)return out.identity();
 if(dot<-0.999999){
  _qtTmp.set(0,0,1).cross(a);
  if(_qtTmp.lengthSq()<1e-6)_qtTmp.set(1,0,0).cross(a);
  return out.setFromAxisAngle(_qtTmp.normalize(),Math.PI)
 }
 return out.setFromUnitVectors(a,b)
}
function leadOutAxis(t,ref){
 const m=metaOf({refs:[ref]});
 if(m?.dir){const v=V(m.dir[0],-m.dir[1],0);if(v.lengthSq()>1e-6)return v.normalize()}
 if(m?.stud&&m?.barrel){const v=leadVec(m.barrel).sub(leadVec(m.stud));v.z=0;if(v.lengthSq()>1e-6)return v.normalize()}
 const v=leadVec(ref.q).sub(leadBase(ref.p));v.z=0;
 return v.lengthSq()>1e-6?v.normalize():V(0,-1,0)
}
// Rigid length and roll axis of one wire end, from the export or measured from the mesh.
function endFrame(t,ref){
 let f=frameOf.get(ref);if(!f)frameOf.set(ref,f=measureEnd(t,ref));return f
}
function measureEnd(t,ref){
 const key=ref.tag+'@'+ref.p.join(',');
 if(endFrames.has(key))return endFrames.get(key);
 const m=metaOf({refs:[ref]}),P=leadBase(ref.p),v=V();
 let rigid=m?.rigid,far=0;
 if(!rigid){
  for(const mesh of G[ref.tag]?.children||[]){
   if(!HARDWARE.test(mesh.userData.mat))continue;
   const a=mesh.userData.rest||mesh.geometry.attributes.position.array;
   for(let i=0;i<a.length;i+=3){v.set(a[i],a[i+1],a[i+2]);const d=v.distanceTo(P);if(d<22&&d>far)far=d}
  }
  rigid=Math.max(4,far+1.5)
 }
 let roll=null;
 if(m&&m.barrel&&(m.kind==='ring'||m.kind==='fork')){
  // Axis of the sleeve itself (barrel mouth to the sleeve's rear end), so turning the head over
  // leaves the round sleeve in place instead of swinging it. Fallback: conductor past the zone.
  const B=leadVec(m.barrel),c=V();let n=0;
  for(const hw of [true,false]){
   for(const mesh of G[ref.tag]?.children||[]){
    if(HARDWARE.test(mesh.userData.mat)!==hw||hw&&!/^(vinyl|shrink|ice)/.test(mesh.userData.mat))continue;
    const a=mesh.userData.rest||mesh.geometry.attributes.position.array;
    for(let i=0;i<a.length;i+=3){v.set(a[i],a[i+1],a[i+2]);const d=v.distanceTo(P);if(hw?d>rigid-7&&d<rigid-3:Math.abs(d-rigid-2)<1.2){c.add(v);n++}}
   }
   if(n)break
  }
  const axis=n?c.multiplyScalar(1/n).sub(B):V(m.dir[0],-m.dir[1],0);
  if(axis.lengthSq()>1e-6)roll={B,axis:axis.normalize(),dz:2*m.seat+m.h-2*m.barrel[2]}
 }
 // Where the conductor leaves its sleeve, measured on the sleeve itself: up to there it moves as one rigid body.
 let exit=0;const Q=leadVec(ref.q);
 for(const mesh of G[ref.tag]?.children||[]){
  if(!/^(vinyl|shrink|ice|bullet)/.test(mesh.userData.mat))continue;
  const a=mesh.userData.rest||mesh.geometry.attributes.position.array;
  for(const g of hwGroups(mesh,a)){
   const d=g.center.distanceTo(P);if(d>rigid+4||d>g.center.distanceTo(Q)+1)continue;
   for(const i of g.idx){v.set(a[3*i],a[3*i+1],a[3*i+2]);exit=Math.max(exit,v.distanceTo(P))}
  }
 }
 const f={rigid,roll,exit,kind:m?.kind||kindOf(t)};endFrames.set(key,f);return f
}
// Analyze a conductor mesh once to extract its ordered cylindrical tube centerline, arc length,
// rest tangents, and per-vertex radial offsets so bending stays 100% round with no U-turn pull.
function tubeInfo(mesh,rest){
 if(mesh.userData.tube!==undefined)return mesh.userData.tube;
 const nv=rest.length/3;
 // Several ring sizes can divide the vertex count; only the true one gives round sections, the others a false spiral.
 let bestK=0,bestRound=0;
 for(const k of [8,10,12,16,20,24,32]){
  if(nv%k!==0)continue;
  const R=nv/k;if(R<3)continue;
  let ok=0,round=0;
  for(let r=0;r<R;r++){
   let cx=0,cy=0,cz=0;
   for(let j=0;j<k;j++){const o=(r*k+j)*3;cx+=rest[o];cy+=rest[o+1];cz+=rest[o+2]}
   cx/=k;cy/=k;cz/=k;
   let rmin=1e9,rmax=0;
   for(let j=0;j<k;j++){
    const o=(r*k+j)*3,d=Math.hypot(rest[o]-cx,rest[o+1]-cy,rest[o+2]-cz);
    if(d<rmin)rmin=d;if(d>rmax)rmax=d
   }
   if(rmax>0.15&&rmax<10&&rmin>rmax*0.62)ok++;
   round+=rmax?rmin/rmax:0
  }
  if(ok>=R-1&&round/R>bestRound+.025){bestK=k;bestRound=round/R}
 }
 if(!bestK)return mesh.userData.tube=null;
 const k=bestK,R=nv/k,rc=new Array(R);let radSum=0,radN=0;
 for(let r=0;r<R;r++){
  let cx=0,cy=0,cz=0;
  for(let j=0;j<k;j++){const o=(r*k+j)*3;cx+=rest[o];cy+=rest[o+1];cz+=rest[o+2]}
  cx/=k;cy/=k;cz/=k;rc[r]=V(cx,cy,cz);
  if(r>=2||R<4){
   let rr=0;for(let j=0;j<k;j++){const o=(r*k+j)*3;rr+=Math.hypot(rest[o]-cx,rest[o+1]-cy,rest[o+2]-cz)}
   radSum+=rr/k;radN++
  }
 }
 // Detect duplicate end-cap rings stored at indices 0 and 1 (common in exported wire tubes).
 let bodyStart=0;
 if(R>=4){
  const d0a=rc[0].distanceTo(rc[2]),d0b=rc[0].distanceTo(rc[R-1]);
  const d1a=rc[1].distanceTo(rc[2]),d1b=rc[1].distanceTo(rc[R-1]);
  if(Math.min(d0a,d0b)<0.25&&Math.min(d1a,d1b)<0.25)bodyStart=2;
  // The two caps can also be stored interleaved: such a ring spans the whole lead.
  else if([0,1].some(r=>{let w=0;for(let j=0;j<k;j++){const o=(r*k+j)*3;w=Math.max(w,Math.hypot(rest[o]-rc[r].x,rest[o+1]-rc[r].y,rest[o+2]-rc[r].z))}return w>4*radSum/radN}))bodyStart=2;
  // Unlinked leading cap rings (e.g. C6 side terminals rebuilt with ring 1 offset from ring 2).
  else if(mesh.geometry.index?.array){
   const ix0=mesh.geometry.index.array;let l01=false,l12=false;
   for(let t=0;t<ix0.length;t+=3){
    const a=Math.floor(ix0[t]/k),b=Math.floor(ix0[t+1]/k),c=Math.floor(ix0[t+2]/k);
    if(a>2&&b>2&&c>2)continue;
    for(const [u,v] of [[a,b],[b,c],[c,a]]){
     const lo=Math.min(u,v),hi=Math.max(u,v);
     if(lo===0&&hi===1)l01=true;
     else if(lo===1&&hi===2)l12=true;
    }
   }
   if(!l01&&!l12)bodyStart=2;
   else if(!l01)bodyStart=1;
  }
 }
 const M=R-bodyStart,pts=new Array(M),arc=new Float32Array(M),tan=new Array(M);
 for(let m=0;m<M;m++)pts[m]=rc[bodyStart+m];
 arc[0]=0;
 for(let m=1;m<M;m++)arc[m]=arc[m-1]+pts[m].distanceTo(pts[m-1]);
 for(let m=0;m<M;m++){
  let a=m>0?m-1:0,b=m<M-1?m+1:M-1;
  const t=pts[b].clone().sub(pts[a]);
  if(t.lengthSq()<1e-8&&m>1)t.copy(pts[m]).sub(pts[m-2]);
  if(t.lengthSq()<1e-8&&m<M-2)t.copy(pts[m+2]).sub(pts[m]);
  tan[m]=t.lengthSq()>1e-8?t.normalize():V(0,1,0)
 }
 const ringOf=new Int16Array(nv),rad=new Float32Array(nv*3);
 for(let r=0;r<R;r++){
  for(let j=0;j<k;j++){
   const i=r*k+j,o=3*i;_bO.set(rest[o],rest[o+1],rest[o+2]);
   const m=r>=bodyStart?r-bodyStart:_bO.distanceToSquared(pts[0])<=_bO.distanceToSquared(pts[M-1])?0:M-1,c=pts[m];ringOf[i]=m;
   rad[o]=rest[o]-c.x;rad[o+1]=rest[o+1]-c.y;rad[o+2]=rest[o+2]-c.z
  }
 }
 // One mesh can hold several separate lengths of the same core (bare ends either side of a sheath).
 // Rings that no triangle connects belong to different pieces.
 const linked=new Uint8Array(M),ix=mesh.geometry.index?.array,nt=ix?ix.length:nv;
 for(let t=0;t<nt;t+=3){
  const a=ringOf[ix?ix[t]:t],b=ringOf[ix?ix[t+1]:t+1],c=ringOf[ix?ix[t+2]:t+2],lo=Math.min(a,b,c),hi=Math.max(a,b,c);
  if(hi-lo===1)linked[hi]=1
 }
 const pieces=[];
 for(let m=1,a=0;m<=M;m++)if(m===M||!ix&&pts[m].distanceTo(pts[m-1])>60||ix&&!linked[m]){if(m-a>1)pieces.push([a,m-1]);a=m}
 for(const [a,b] of pieces){tan[a]=pts[a+1].clone().sub(pts[a]);if(tan[a].lengthSq()<1e-8&&a+2<=b)tan[a].copy(pts[a+2]).sub(pts[a]);tan[a].normalize();tan[b]=pts[b].clone().sub(pts[b-1]);if(tan[b].lengthSq()<1e-8&&b-2>=a)tan[b].copy(pts[b]).sub(pts[b-2]);tan[b].normalize()}
 return mesh.userData.tube={M,pts,arc,totalLen:arc[M-1],tan,ringOf,rad,radius:radN?radSum/radN:1,pieces}
}
// Connected components of a hardware mesh (lug, sleeve, boot, printed marker) so each end moves
// as one exact rigid body without ever stretching tips or affecting the opposite wire end.
function hwGroups(mesh,rest){
 if(mesh.userData.hwGroups!==undefined)return mesh.userData.hwGroups;
 const nv=rest.length/3,par=new Int32Array(nv);
 for(let i=0;i<nv;i++)par[i]=i;
 const find=i=>{let r=i;while(par[r]!==r)r=par[r];let j=i;while(par[j]!==r){const n=par[j];par[j]=r;j=n}return r};
 const join=(i,j)=>{const x=find(i),y=find(j);if(x!==y)par[x]=y};
 // Place on a 0.005 mm grid as one whole number.
 const key=new Map(),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
 for(let i=0;i<3*nv;i++){const c=i%3,v=Math.round(rest[i]*200);if(v<lo[c])lo[c]=v;if(v>hi[c])hi[c]=v}
 const ny=hi[1]-lo[1]+1,nz=hi[2]-lo[2]+1,safe=(hi[0]-lo[0]+1)*ny*nz<Number.MAX_SAFE_INTEGER;
 for(let i=0;i<nv;i++){
  const o=3*i,x=Math.round(rest[o]*200),y=Math.round(rest[o+1]*200),z=Math.round(rest[o+2]*200),k=safe?((x-lo[0])*ny+y-lo[1])*nz+z-lo[2]:x+','+y+','+z;
  const prev=key.get(k);if(prev!==undefined)join(i,prev);else key.set(k,i)
 }
 const ix=mesh.geometry.index?.array,n=ix?ix.length:nv;
 for(let t=0;t<n;t+=3){
  const i0=ix?ix[t]:t,i1=ix?ix[t+1]:t+1,i2=ix?ix[t+2]:t+2;
  join(i0,i1);join(i1,i2)
 }
 const buckets=new Map();
 for(let i=0;i<nv;i++){const r=find(i);let b=buckets.get(r);if(!b){b=[];buckets.set(r,b)}b.push(i)}
 const groups=[];
 for(const arr of buckets.values()){
  let cx=0,cy=0,cz=0;
  for(const i of arr){const o=3*i;cx+=rest[o];cy+=rest[o+1];cz+=rest[o+2]}
  const inv=1/arr.length;
  groups.push({idx:Int32Array.from(arr),center:V(cx*inv,cy*inv,cz*inv)})
 }
 return mesh.userData.hwGroups=groups
}
// Seat height on a shared screw follows the order of the conductors actually fitted there.
function stackOf(w,s){
 const g=s.screw;
 if(!g||g.kind!=='lug')return {dz:0,flip:false};
 const fitted=g.slots.filter(x=>{const h=holderOf(x);return !h.blank&&!wiring.open.has(h.id)});
 const i=fitted.indexOf(s);
 if(i<0)return {dz:0,flip:false};
 // The lower lug stays as crimped: the block ledge lies only 2 mm under its tongue, so it cannot be turned over.
 // The lug on top has its neck bent up (flip) until its sleeve rides on the sleeve below.
 return {dz:g.slots[i].at[2]-s.at[2],flip:!s.box&&fitted.length>1&&i>0,under:fitted[0]}
}
// Height span of one wire end's sleeves, measured from the seat it was exported on.
const sleeveSpans=new WeakMap();
function sleeveSpan(w){
 const ref=w.refs[0];let r=sleeveSpans.get(ref);if(r)return r;
 const P=leadBase(ref.p),reach=endFrame(w,ref).exit+.5,v=V();let lo=1e9,hi=-1e9;
 // The crimp barrel counts too: on a ring it reaches lower than the sleeve over it. The flat tongue does not.
 const m=metaOf(w),S=m?.stud&&leadVec(m.stud),B=m?.barrel&&leadVec(m.barrel),past=S&&B?Math.hypot(B.x-S.x,B.y-S.y)*1.04:1e9;
 for(const mesh of G[ref.tag]?.children||[]){
  const metal=/^lug(\.|$)/.test(mesh.userData.mat||'');
  if(!metal&&!/^(vinyl|shrink|ice)/.test(mesh.userData.mat||''))continue;
  const a=mesh.userData.rest||mesh.geometry.attributes.position.array;
  for(let i=0;i<a.length;i+=3){v.set(a[i],a[i+1],a[i+2]);if(v.distanceTo(P)>reach||metal&&Math.hypot(v.x-S?.x,v.y-S?.y)<past||metal&&!S)continue;lo=Math.min(lo,v.z);hi=Math.max(hi,v.z)}
 }
 r=hi>lo?[lo-w.at[2],hi-w.at[2]]:[0,0];sleeveSpans.set(ref,r);return r
}
// Bent neck of the lug on top: flat tongue on the screw, barrel and sleeve raised clear of the pair below.
function neckBend(w,s,st){
 const m=metaOf(w);if(!m?.stud||!m.barrel)return null;
 const under=holderOf(st.under);
 // Stacked PLC OUT upper lugs (P21/P24/P26) are already pre-bent in CAD to clear both the lower lug and the closed PLC cover (z=52.5).
 if(w===s&&under===st.under&&w.section==='PLC OUT')return null;
 const dz=st.under.at[2]+sleeveSpan(under)[1]-(st.under.screw.slots[1].at[2]+sleeveSpan(w)[0])+.3;
 if(dz<=.3)return null;
 const S=leadVec(m.stud),B=leadVec(m.barrel),d=Math.hypot(B.x-S.x,B.y-S.y);
 return {dz:Math.min(dz,w.section==='PLC OUT'?2.0:9),S,r0:d*(d<5.5?.34:.7),r1:d*(d<5.5?.68:1),B,axis:V(0,0,1)}
}
function neckWeight(roll,x,y){
 const f=clamp((Math.hypot(x-roll.S.x,y-roll.S.y)-roll.r0)/(roll.r1-roll.r0),0,1);return f*f*(3-2*f)
}
const _q=new T.Quaternion(),_qId=new T.Quaternion(),_r=V();
// Natural orientation of a crimped terminal: flat when seated or hovering a target slot; gently
// yawed & pitched toward the wire's pull/anchor direction when dragged or parked in free space.
function leadTargetOrient(t,ref,open,offset){
 const q=new T.Quaternion();
 if(!open||t.group)return q;
 const outRest=leadOutAxis(t,ref);
 if(t===handWire&&overSlot){
  const dstAxis=typeof slotOutAxis==='function'?slotOutAxis(overSlot):outRest;
  const dot=clamp(outRest.x*dstAxis.x+outRest.y*dstAxis.y,-1,1);
  const ang=Math.atan2(outRest.x*dstAxis.y-outRest.y*dstAxis.x,dot);
  if(Math.abs(ang)>1e-3&&Math.abs(ang)<Math.PI*0.95)q.setFromAxisAngle(V(0,0,1),clamp(ang,-Math.PI*0.75,Math.PI*0.75));
  return q
 }
 const dragging=t===handWire,isParked=parked.has(t);
 if(!dragging&&!isParked)return q;
 const tip=leadBase(ref.p).add(offset),anchor=leadVec(ref.q);
 const pull=offset.clone().sub(seatDelta(t,target(t)));
 const scale=clamp(pull.length()/10,0,1);
 if(scale<0.02)return q;
 const toAnc=anchor.clone().sub(tip);
 const xyLen=Math.hypot(toAnc.x,toAnc.y);
 if(xyLen>2){
  const ax=toAnc.x/xyLen,ay=toAnc.y/xyLen;
  const maxYaw=(dragging?35:26)*Math.PI/180;
  const yawAng=clamp(Math.atan2(outRest.x*ay-outRest.y*ax,outRest.x*ax+outRest.y*ay),-maxYaw,maxYaw)*scale;
  q.setFromAxisAngle(V(0,0,1),yawAng)
 }
 // Subtle downward barrel pitch when lifted above the anchor.
 const curOut=outRest.clone().applyQuaternion(q);
 const pitchAxis=V(-curOut.y,curOut.x,0);
 if(pitchAxis.lengthSq()>1e-6){
  const maxPitch=(dragging?12:8)*Math.PI/180;
  const pitchAng=clamp((anchor.z-tip.z)/45,isRing(t)?0:-1,1)*maxPitch*scale;
  q.premultiply(new T.Quaternion().setFromAxisAngle(pitchAxis.normalize(),pitchAng))
 }
 return q
}
// Current visual offset & orientation of wire w (for accurate endSpan hit-testing).
function leadDisplay(w){
 const ref=w?.refs?.[0];if(!ref)return null;
 const a=leadAnim.get(w.id+'|'+ref.tag);
 if(a){const c=shownLead(a,performance.now());return {offset:c.v,q:c.q}}
 const offset=isOpen(w)?looseOffset(w):leadVec(target(w).at).sub(leadBase(ref.p));
 return {offset,q:_qId.clone()}
}
// Seating, loosening and swapping are shown as mechanical 3-phase motion:
// rings lift straight +Z off the stud and drop straight -Z onto target studs; forks/pins/tabs/bullets
// slide straight back along their axis first, transfer smoothly, then slide straight in.
const leadAnim=new Map(),animTags=new Set();let leadsReady=false;
const ease=f=>f<.5?4*f*f*f:1-Math.pow(2-2*f,3)/2,smooth=f=>(f=clamp(f,0,1),f*f*(3-2*f));
const easeOut=f=>1-Math.pow(1-clamp(f,0,1),3);
function shownLead(a,now){
 const f=a.t0?clamp((now-a.t0)/a.dur,0,1):1;let v;
 const q=a.qf.clone().slerp(a.qt,a.mode==='settle'?easeOut(f):ease(f));
 if(a.via){
  // Re-seat: back/lift the lug off the screw, turn it over clear of the block, slide/drop back on.
  v=f<.36?a.from.clone().lerp(a.via,ease(f/.36)):f<.64?a.via.clone():a.via.clone().lerp(a.to,ease((f-.64)/.36));
  // A fork travels level both ways and only lifts a touch while it turns over out in the open.
  if(a.turnUp&&f>.36&&f<.64)v.z+=a.turnUp*Math.sin(Math.PI*(f-.36)/.28);
  return {v,r:a.rf+(a.rt-a.rf)*smooth((f-.38)/.24),q,f}
 }
 if(a.mode==='arc'){
  // One continuous sweep through the air; thrown back it leaves briskly and comes to rest slowly.
  const s=a.soft?1-Math.pow(1-Math.pow(f,1.35),2.6):ease(f),n=1-s;
  v=a.from.clone().multiplyScalar(n*n*n).addScaledVector(a.p1,3*n*n*s).addScaledVector(a.p2,3*n*s*s).addScaledVector(a.to,s*s*s);
  return {v,r:a.rf+(a.rt-a.rf)*s,q:a.qf.clone().slerp(a.qt,s),f}
 }
 if(a.mode==='settle'){
  const s=easeOut(f);
  v=a.from.clone().lerp(a.to,s);
  return {v,r:a.rf+(a.rt-a.rf)*s,q,f}
 }
 if(a.mode==='ring'||a.mode==='slide'){
  const r=a.rf+(a.rt-a.rf)*ease(f);
  if(a.fromSeat&&a.toSeat){
   if(f<.28)v=a.from.clone().lerp(a.p1,ease(f/.28));
   else if(f<.72){
    const s=ease((f-.28)/.44);v=a.p1.clone().lerp(a.p2,s);
    v.z+=a.lift*(a.over?Math.min(1,2.4*Math.sin(Math.PI*s)):Math.sin(Math.PI*s))
   }else v=a.p2.clone().lerp(a.to,ease((f-.72)/.28));
   return {v,r,q,f}
  }
  if(a.fromSeat&&!a.toSeat){
   const cut=a.mode==='ring'?.36:.44;
   v=f<cut?a.from.clone().lerp(a.p1,ease(f/cut)):a.p1.clone().lerp(a.to,ease((f-cut)/(1-cut)));
   return {v,r,q,f}
  }
  if(!a.fromSeat&&a.toSeat){
   const cut=a.mode==='ring'?.68:.66;
   if(f<cut){const s=ease(f/cut);v=a.from.clone().lerp(a.p2,s);v.z+=a.lift*(a.over?Math.min(1,2.4*Math.sin(Math.PI*s)):Math.sin(Math.PI*s))}
   else v=a.p2.clone().lerp(a.to,ease((f-cut)/(1-cut)));
   return {v,r,q,f}
  }
 }
 const s=ease(f);v=a.from.clone().lerp(a.to,s);v.z+=a.lift*Math.sin(Math.PI*s);
 return {v,r:a.rf+(a.rt-a.rf)*s,q,f}
}
function animateLead(key,tag,to,rk,roll,instant,o={}){
 const now=performance.now();let a=leadAnim.get(key);
 const qt=o.orient||_qId;
 if(!a){a={from:to.clone(),to:to.clone(),rf:rk,rt:rk,qf:qt.clone(),qt:qt.clone(),t0:0,dur:1,lift:0,roll,mode:'',p1:V(),p2:V(),fromSeat:false,toSeat:false};leadAnim.set(key,a)}
 if(roll)a.roll=roll;
 if(instant||!leadsReady){
  a.from.copy(to);a.to.copy(to);a.rf=a.rt=rk;a.t0=0;a.via=null;a.mode='';
  if(!leadsReady){a.qf.copy(qt);a.qt.copy(qt)}
  else{
   // Smoothly damp lug orientation during live dragging so it feels tactile and aligns cleanly.
   if(handTurn)a.qf.copy(handTurn);else a.qf.slerp(qt,0.32);
   a.qt.copy(a.qf);
   if(!handTurn&&a.qf.angleTo(qt)>0.004)animTags.add(tag)
  }
 }else if(a.to.distanceToSquared(to)>1e-4||a.rt!==rk||a.qt.angleTo(qt)>0.004){
  const c=shownLead(a,now),d=c.v.distanceTo(to),flip=a.rt!==rk&&o.back;
  a.from.copy(c.v);a.rf=c.r;a.qf.copy(c.q);a.to.copy(to);a.rt=rk;a.qt.copy(qt);a.t0=now+(o.delay||0);a.via=null;a.mode='';
  a.fromSeat=!!o.fromSeat;a.toSeat=!!o.toSeat;a.over=!!o.over;
  if(flip){
   a.via=c.v.clone().add(to).multiplyScalar(.5).add(o.back);a.via.z+=o.rise??3;a.dur=640;a.lift=0;a.turnUp=o.flat?1.8:0
  }else if(o.arc){
   const g=o.arc;a.mode='arc';a.lift=0;a.soft=!!g.soft;a.dur=clamp(g.base+d*6,g.base,g.base+500);
   if(a.fromSeat)a.p1.copy(c.v).addScaledVector(o.outFrom||V(0,-1,0),20).setZ(c.v.z+7);else a.p1.copy(c.v).add(g.leave);
   a.p2.copy(to).add(g.land)
  }else if(o.settle){
   a.mode='settle';a.dur=210;a.lift=0
  }else if(o.kind==='ring'&&(a.fromSeat||a.toSeat)&&d>=2){
   a.mode='ring';
   const up=o.up||6.5,topZ=Math.max(c.v.z,to.z)+up;
   a.p1.set(c.v.x,c.v.y,a.fromSeat?(a.toSeat?topZ:c.v.z+up):c.v.z);
   a.p2.set(to.x,to.y,a.toSeat?(a.fromSeat?topZ:to.z+up):to.z);
   a.lift=a.fromSeat&&a.toSeat?clamp(d*.08,1.5,4):clamp(d*.1,1,3.5);
   if(o.over){a.lift=o.over;a.dur=900}else a.dur=o.up?760:o.pass?900:clamp(320+d*6,360,580)
  }else if(['fork','pin','tab','bullet'].includes(o.kind)&&(a.fromSeat||a.toSeat)&&d>=2){
   a.mode='slide';
   const pullLen=o.kind==='pin'||o.kind==='bullet'?11:o.kind==='tab'?10:o.flat?9:7.5;
   const outFrom=o.outFrom||V(0,-1,0),outTo=o.outTo||outFrom;
   // Trading places: right out of the housing first, then across.
   const far=o.over||o.pass?Math.max(pullLen,o.flat?18:pullLen):pullLen;
   a.p1.copy(c.v).addScaledVector(outFrom,far);
   if(o.kind==='fork'&&!o.flat)a.p1.z+=1.2;
   a.p2.copy(to).addScaledVector(outTo,far);
   if(o.kind==='fork'&&!o.flat)a.p2.z+=1.2;
   a.lift=o.flat&&d<14?0:a.fromSeat&&a.toSeat?clamp(d*.12,1.5,5):clamp(d*.14,1,4);
   if(o.over){a.lift=o.over;a.dur=900}else a.dur=o.pass?900:clamp(280+d*6.5,310,560)
  }else{
   a.dur=clamp(230+d*7,260,560);a.lift=Math.min(5,d*.22)
  }
 }
 const c=shownLead(a,now);if(c.f<1)animTags.add(tag);
 return {offset:c.v,rk:c.r,roll:a.roll,q:c.q}
}
// When a pair forms or breaks on one screw, the lug that turns over goes first on arrival
// and last on departure, so the two never pass through each other.
function reseatPlan(){
 const plan=new Map();if(!leadsReady)return plan;
 for(const t of terminals){
  if(t.group||t.fixed||wiring.open.has(t.id)||t===handWire)continue;
  const s=target(t);if(!s?.screw||s.screw.kind!=='lug')continue;
  const a=leadAnim.get(t.id+'|'+t.refs[0]?.tag);if(!a)continue;
  const flip=stackOf(t,s).flip;if(flip===(a.rt>.5))continue;
  plan.set(s.screw,{turner:t,on:flip})
 }
 return plan
}
function stepLeads(){
 if(stepScrews(performance.now())){dirty=true;sceneVersion++}
 if(!animTags.size)return;
 const tags=new Set(animTags);animTags.clear();applyLeads(tags);dirty=true;unsettled=true;clearTimeout(settleTimer);settleTimer=setTimeout(settleLeads,250)
}
// Leads laid while their neighbours were still on the way are laid once more against where those neighbours ended up.
let settleTimer=0;
function settleLeads(){
 if(!unsettled||animTags.size||handWire){if(unsettled)settleTimer=setTimeout(settleLeads,250);return}
 unsettled=false;settling=true;laid.clear();applyLeads();settling=false;dirty=true
}
// SEMS terminal screw & captive clamping plate animation:
// - Ring lugs need the screw right out: screw, washer and clamping plate hang above the hole (RING_LIFT) on a dashed
//   guide line, as the control-box parts do, until the ring is back or the cover goes on.
// - Fork lugs only need the screw eased (FORK_LIFT): it never leaves its thread, and the fork slides out and in level.
// - The screw head rotates (spin: true) while the captive square clamping plate and washer translate vertically WITHOUT rotating (spin: false).
const RING_LIFT=22,FORK_LIFT=2.0,PIN_LIFT=1.4,SCREW_LIFT=RING_LIFT,SCREW_TURNS=2.0,liftWatch=new Set();let steelMeshes=null;
const isRing=t=>!t.group&&!t.fixed&&metaOf(t)?.kind==='ring';
const isFork=t=>!t.group&&!t.fixed&&metaOf(t)?.kind==='fork';
const isScrewLug=t=>isRing(t)||isFork(t);
// A ferrule in a screw terminal is clamped under the same plate: the screw backs off a little before it slides out.
const isScrewPin=t=>!t.group&&!t.fixed&&(metaOf(t)?.kind||kindOf(t))==='pin'&&!!screwParts(target(t)?.screw);
const isClamped=t=>isScrewLug(t)||isScrewPin(t);
// The fuse holder has posts, not screws: the nut comes right off and the ring has to clear the post top.
const NUT_LIFT=33,POST_RISE=20.5,isPost=g=>g?.cover==='fuse';
// SSR and breaker terminal screws are captive: they never leave their terminal. A fork needs them eased; a ring needs
// them backed out until the tip stands clear above it, and then it slides out level under the tip.
const CAPTIVE_LIFT=1.5,isCaptive=g=>g?.cover==='ssr'||g?.cover==='breakerPin';
const captiveRingLift=g=>{const P=screwParts(g);if(!P)return 8;const rings=g.slots.filter(x=>isRing(holderOf(x))).length;return P.seat-(P.z0-P.L/2)+.9*Math.max(1,rings)+.6};
const captiveLift=(g,ring)=>ring||g.slots.some(x=>isRing(holderOf(x)))?captiveRingLift(g):CAPTIVE_LIFT;
// Turns for a given back-out: 1.5 for the first 2 mm (all a fork ever needs), then two more until the thread is out of its hole at 8 mm.
const screwTurns=(g,lv)=>isPost(g)?lv/NUT_LIFT*1.8*SCREW_TURNS:isCaptive(g)?(lv<=CAPTIVE_LIFT?lv/CAPTIVE_LIFT*1.5:1.5+(lv-CAPTIVE_LIFT)/8*SCREW_TURNS):lv<=FORK_LIFT?lv/FORK_LIFT*1.5:1.5+(Math.min(lv,8)-FORK_LIFT)/(8-FORK_LIFT)*SCREW_TURNS;
const liftFor=(t,g=target(t)?.screw)=>isCaptive(g)?captiveLift(g,isRing(t)):isPost(g)?NUT_LIFT:isRing(t)?RING_LIFT:isFork(t)?FORK_LIFT:PIN_LIFT;
// Destination screw held open while a carried wire is aimed at it, however long the hand rests there.
let aimScrew=null,aimLift=0;
function holdScrew(g,level,until){
 if(!((g._hold||0)>performance.now()))g._holdLv=0;
 g._hold=Math.max(g._hold||0,until);g._holdLv=Math.max(g._holdLv,level);liftWatch.add(g)
}
// Screw hardware is exported by finish: zinc.steel head, saddle.steel square clamping plate, turned.steel
// captive washer. Plain steel is kept for operator-block screws and older exports.
// Nuts on a standing post carry their own names.
const SCREW_MAT=/^(?:(?:(?:zinc|saddle|turned)\.)?steel|(?:nut|washer)\.brass)$/;
// World positions of every screw-hardware mesh, bucketed in XY once, so opening a screw only visits its
// own neighbourhood (a full walk cost 50-200 ms on the first touch of each screw).
const STEEL_CELL=32,cellKey=(x,y)=>Math.floor(x/STEEL_CELL)*4096+Math.floor(y/STEEL_CELL);
function steelGrid(){
 return steelMeshes??=(()=>{const a=[],v=V();scene.updateMatrixWorld(true);
  scene.traverse(o=>{
   if(!o.isMesh||!SCREW_MAT.test(o.userData.mat)||o.userData.coverId||o.userData.pool)return;
   const geo=o.geometry,p=geo.attributes.position,pos=new Float32Array(p.count*3),cells=new Map();
   const cell=i=>{const k=cellKey(pos[3*i],pos[3*i+1]);let c=cells.get(k);if(!c){c={v:[],t:[]};cells.set(k,c)}return c};
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);pos[3*i]=v.x;pos[3*i+1]=v.y;pos[3*i+2]=v.z;cell(i).v.push(i)}
   const ix=geo.index?.array,n=ix?ix.length:p.count;
   for(let t=0;t<n;t+=3)cell(ix?ix[t]:t).t.push(t);
   a.push({m:o,pos,cells})
  });
  return a})()
}
// Stud centre and seat height of a screw position, from the wire ends modelled at that position. A wire
// that was moved here still carries its home stud, so the current holder must not be asked.
const studCache=new Map();
function screwStud(h){
 if(studCache.has(h))return studCache.get(h);
 let st=null;
 for(const x of h.slots){const m=metaOf(x);if(m?.stud){st=[leadVec(m.stud),m.seat];break}}
 if(!st&&h.slots[0]){
  const s0=h.slots[0];let seat=s0.at[2]-0.9;
  sib:for(const o of screws){
   if(o.cover!==h.cover||o===h)continue;
   for(const x of o.slots){const m=metaOf(x);if(m?.stud&&Math.abs(m.stud[2]-s0.at[2])<3){seat=m.seat;break sib}}
  }
  const c0=leadVec(s0.at);
  // On PLC strips the screw sits +/-4 mm behind s0.at; on vertical TB8 the screw sits at x=265 (10 mm left of s0.at=275).
  if(h.cover==='plcIn'||h.cover==='plcOut'){
   const ps=(plcSlots[h.cover]||[]).find(q=>Math.abs(q.x-s0.at[0])<1&&Math.abs(q.y-s0.at[1])<1);
   if(ps){c0.y=-ps.screw;seat=ps.z-0.5}
  }else if(h.cover==='tb8'){c0.x=265;seat=20.9}
  st=[c0,seat]
 }
 studCache.set(h,st);return st
}
const shankCache={};let _joined=new Int32Array(0); // vertex -> vertex it is joined to, -1 outside the screw at hand
function screwParts(g){
 if(!g)return null; // push-on tabs, bullets and flying leads have no screw
 if(g._parts!==undefined)return g._parts;
 if(g.slots[0].box)return g._parts=null; // moved by the box itself, see stepBoxScrews
 const st=screwStud(g);if(!st)return g._parts=null;
 const c=st[0].clone();c.z=Math.min(st[1],c.z); // the seat itself, under any bar or lug
 let R=8;
 for(const h of screws)if(h!==g&&h.kind==='lug'){const o=screwStud(h);if(o&&Math.abs(o[0].z-c.z)<6)R=Math.min(R,Math.hypot(o[0].x-c.x,o[0].y-c.y)*.5)}
 const parts=[],v=V();let zmin=1e9,zmax=-1e9;
 const rawComps=[];
 for(const {m,pos,cells} of steelGrid()){
  // Only whole connected pieces strictly above the busbar seat move: square SEMS clamping plate,
  // captive washer, and all pieces of the screw head (base cylinder + both +/- D-lobes).
  const geo=m.geometry,ids=[],local=[],reach=R+8;
  if(_joined.length<pos.length/3)_joined=new Int32Array(pos.length/3).fill(-1);const near=_joined;
  for(let cx=Math.floor((c.x-reach)/STEEL_CELL);cx<=Math.floor((c.x+reach)/STEEL_CELL);cx++)
   for(let cy=Math.floor((c.y-reach)/STEEL_CELL);cy<=Math.floor((c.y+reach)/STEEL_CELL);cy++){const b=cells.get(cx*4096+cy);if(b)local.push(b)}
  for(const b of local)for(const i of b.v){const x=pos[3*i],y=pos[3*i+1],z=pos[3*i+2];
   if(Math.hypot(x-c.x,y-c.y)<reach&&z>c.z-25&&z<c.z+12){near[i]=i;ids.push(i)}}
  if(!ids.length)continue;
  const find=i=>{let r=i;while(near[r]!==r)r=near[r];let j=i;while(near[j]!==r){const n=near[j];near[j]=r;j=n}return r};
  const join=(i,j)=>{const x=find(i),y=find(j);if(x!==y)near[x]=y};
  // Weld quantized coincident vertices (0.01 mm grid) without bridging the 0.05 mm plate/washer/head gaps.
  const key=new Map(),ox=Math.round(c.x*100)-4096,oy=Math.round(c.y*100)-4096,oz=Math.round(c.z*100)-4096;
  for(const i of ids){const k=((Math.round(pos[3*i]*100)-ox)*8192+Math.round(pos[3*i+1]*100)-oy)*8192+Math.round(pos[3*i+2]*100)-oz,o=key.get(k);if(o!==undefined)join(i,o);else key.set(k,i)}
  const ix=geo.index?.array;
  for(const b of local)for(const t of b.t){const i0=ix?ix[t]:t,i1=ix?ix[t+1]:t+1,i2=ix?ix[t+2]:t+2;if(near[i0]>=0&&near[i1]>=0&&near[i2]>=0){join(i0,i1);join(i1,i2)}}
  const stats=new Map();
  for(const i of ids){
   const k=find(i),q=[pos[3*i],pos[3*i+1],pos[3*i+2]],r=Math.hypot(q[0]-c.x,q[1]-c.y);
   let s=stats.get(k);
   if(!s){s={lo:1e9,hi:-1e9,x0:1e9,x1:-1e9,y0:1e9,y1:-1e9,rin:1e9,rout:0,bins:new Float32Array(8),arr:[]};stats.set(k,s)}
   s.arr.push(i);
   if(q[2]<s.lo)s.lo=q[2];if(q[2]>s.hi)s.hi=q[2];
   if(q[0]<s.x0)s.x0=q[0];if(q[0]>s.x1)s.x1=q[0];
   if(q[1]<s.y0)s.y0=q[1];if(q[1]>s.y1)s.y1=q[1];
   if(r<s.rin)s.rin=r;if(r>s.rout)s.rout=r;
   if(r>0.4){const ab=Math.floor((Math.atan2(q[1]-c.y,q[0]-c.x)+Math.PI)/(Math.PI/4))&7;if(r>s.bins[ab])s.bins[ab]=r}
  }
  for(const i of ids)near[i]=-1;
  const picked=[];
  for(const s of stats.values()){
   const dx=s.x1-s.x0,dy=s.y1-s.y0,cx=(s.x0+s.x1)*.5,cy=(s.y0+s.y1)*.5;
   const cdist=Math.hypot(cx-c.x,cy-c.y);
   if(s.lo<=c.z+.08||s.hi>c.z+10)continue;
   if(Math.max(dx,dy)>(/brass/.test(m.userData.mat)?16.5:m.userData.mat==='saddle.steel'?14.5:13.5))continue; // TB1 plates are 13.8 mm
   // Accept components centered on the stud (square clamping plate, captive washer, screw base)
   // as well as the two symmetric D-lobes of a +/- combo head (inner wall near axis, outer within head radius).
   const centered=cdist<Math.min(1.6,R*.38)&&s.rout<R+4.5;
   const lobe=s.rin<1.2&&s.rout<R*.75&&Math.max(dx,dy)<10.5;
   if(!centered&&!lobe)continue;
   picked.push(s);
   if(s.lo<zmin)zmin=s.lo;if(s.hi>zmax)zmax=s.hi
  }
  if(picked.length){
   const wp=m.getWorldPosition(V()),up=m.worldToLocal(V(0,0,1).add(wp)).sub(m.worldToLocal(wp.clone())).normalize();
   const center=m.worldToLocal(c.clone());
   for(const s of picked){
    let bmin=1e9,bmax=0,bused=0;
    for(let u=0;u<8;u++)if(s.bins[u]>0){bused++;if(s.bins[u]<bmin)bmin=s.bins[u];if(s.bins[u]>bmax)bmax=s.bins[u]}
    const circular=bused>=7&&bmax>0&&bmin>0&&(bmax/bmin)<1.15;
    rawComps.push({m,arr:s.arr,up,center,lo:s.lo,hi:s.hi,dz:s.hi-s.lo,rout:s.rout,dx:s.x1-s.x0,dy:s.y1-s.y0,circular})
   }
  }
 }
 if(!rawComps.length)return g._parts=null;
 // Identify the head radius from the topmost component(s) so all screw head pieces (base + both D-lobes) spin together,
 // while the lower square SEMS clamping plate and thin captive washer translate vertically WITHOUT rotating.
 const topComps=rawComps.filter(rc=>rc.hi>=zmax-0.35);
 const headR=Math.max(2.0,...topComps.map(rc=>rc.rout));
 let headLo=zmax;
 for(const rc of rawComps){
  const isPlate=!rc.circular&&rc.hi<zmax-0.8&&rc.dz<1.5;
  const isWasher=rc.dz<0.65&&rc.hi<zmax-0.8&&rc.rout>headR*1.03;
  // The finish names the part; only unnamed steel needs the shape test.
  const mat=rc.m.userData.mat;
  rc.spin=mat==='nut.brass'||mat==='zinc.steel'||mat==='steel'&&!isPlate&&!isWasher;
  if(rc.spin&&rc.lo<headLo)headLo=rc.lo
 }
 for(const rc of rawComps){
  const idx=Int32Array.from(rc.arr),a=rc.m.geometry.attributes.position,na=rc.m.geometry.attributes.normal;
  const rest=new Float32Array(idx.length*3),restN=na?new Float32Array(idx.length*3):null;
  for(let j=0;j<idx.length;j++){
   const i=idx[j],o=3*j;
   rest[o]=a.getX(i);rest[o+1]=a.getY(i);rest[o+2]=a.getZ(i);
   if(restN){restN[o]=na.getX(i);restN[o+1]=na.getY(i);restN[o+2]=na.getZ(i)}
  }
  // Once the screw is out, the washer and the plate slide down towards the end of its thread.
  const drop=rc.spin?0:1.3*(1+rawComps.filter(o=>!o.spin&&o.lo>rc.lo+.05).length);
  let lo=1e9,hi=0;for(const i of idx){if(i<lo)lo=i;if(i>hi)hi=i}
  parts.push({m:rc.m,idx,from:3*lo,count:3*(hi-lo+1),up:rc.up,center:rc.center,rest,restN,spin:rc.spin,drop})
 }
 // Machine-screw threaded shank extends downward from the screw head underside through the clamping plate into the busbar.
 // Nominal size of this very screw, from the same table that bored its hole.
 const spec=THREADS.find(q=>Math.abs(q[0]-c.x)<.6&&Math.abs(q[1]+c.y)<.6&&Math.abs(q[2]-c.z)<2.5);
 const rs=spec?spec[3]/2-.06:clamp(headR*.44,1.15,2.2),pitch=spec?spec[4]:headR>=3.8?0.85:headR>=2.9?0.65:0.50,L=spec?spec[5]+1.2:7.2;
 const size=rs+'/'+L+'/'+pitch,shank=new T.Mesh(shankCache[size]??=threadedShank(rs,L,pitch),(parts.find(p=>p.spin)||parts[0]).m.material);
 const zTop=Number.isFinite(headLo)?headLo:zmin;
 shank.position.set(c.x,c.y,zTop-L/2);shank.visible=false;shank.castShadow=true;scene.add(shank);
 return g._parts={parts,shank,cx:c.x,cy:c.y,z0:zTop-L/2,L,seat:c.z,pitch,lv:0,from:0,to:0,t0:0}
}
// Dashed axis from the hole to a hanging screw, like the one through an opened control box.
function paintGuide(g,P,mx,my){
 const u=smooth((P.lv-9)/8);
 if(!P.guide){
  if(!u)return;
  P.guide=new T.Line(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(6),3)),new T.LineDashedMaterial({color:0x31363b,dashSize:2.2,gapSize:1.6,transparent:true,opacity:0,depthWrite:false}));
  P.guide.frustumCulled=false;scene.add(P.guide)
 }
 P.guide.visible=u>0;if(!u)return;
 const a=P.guide.geometry.attributes.position,top=P.z0+P.lv+(isPost(g)?P.L/2:-P.L/2);
 a.setXYZ(0,P.cx+mx,P.cy+my,P.seat);a.setXYZ(1,P.cx+mx,P.cy+my,top);a.needsUpdate=true;
 P.guide.computeLineDistances();P.guide.material.opacity=.7*u
}
// Machine-screw shank seen under a backed-out head: single-start helical thread with outward normals & UVs.
function threadedShank(r,L,pitch=Math.max(.5,r*.38)){
 const seg=32,rows=Math.ceil(L/pitch*8),depth=pitch*.52,pos=[],uv=[],idx=[];
 for(let j=0;j<=rows;j++){
  const z=L/2-L*j/rows,tip=clamp((z+L/2)/(r*.55),0,1);
  for(let i=0;i<=seg;i++){
   const a=i/seg*Math.PI*2,f=((L/2-z)/pitch+a/(Math.PI*2))%1,tooth=1-Math.abs(f*2-1);
   const rr=(r-depth*(1-tooth))*(.70+.30*tip);
   pos.push(rr*Math.cos(a),rr*Math.sin(a),z);
   uv.push(i/seg,j/rows)
  }
 }
 // Outward winding: (a, a+1, b) and (a+1, b+1, b) yield +radial outward normals.
 for(let j=0;j<rows;j++)for(let i=0;i<seg;i++){const a=j*(seg+1)+i,b=a+seg+1;idx.push(a,a+1,b,a+1,b+1,b)}
 const c=pos.length/3;pos.push(0,0,-L/2);uv.push(.5,1);
 for(let i=0;i<seg;i++)idx.push(c,rows*(seg+1)+i+1,rows*(seg+1)+i);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeVertexNormals();return g
}
function screwRemainMs(g,needLv,now){
 if(!g)return 0;
 if(g.slots?.[0]?.box&&typeof boxScrewList!=='undefined'){
  const bs=boxScrewList.find(s=>boxScrewGroup(s)===g);
  return bs&&bs.u<0.96?Math.ceil((1-bs.u)*260):0
 }
 const P=screwParts(g);if(!P)return 0;
 if(P.lv>=needLv-0.15)return 0;
 if(P.to>=needLv-0.15&&P.t0)return Math.max(0,P.ms-(now-P.t0));
 return isPost(g)||Math.abs(P.lv-needLv)>8?620:280
}
// A screw only holds what sits in its own seats.
function leadMovingOn(g,now){
 if(!g)return false;
 for(const s of g.slots){
  const t=holderOf(s);if(t.blank||wiring.open.has(t.id)||!isClamped(t))continue;
  const a=leadAnim.get(t.id+'|'+t.refs[0].tag);
  if(a&&now<a.t0+a.dur+60)return true
 }
 return false
}
function screwWant(g,now){
 if((g._hold||0)>now)return isCaptive(g)?g._holdLv||captiveLift(g):g._holdLv||RING_LIFT;
 let want=0;
 for(const s of g.slots){
  const t=holderOf(s);if(t.blank||!isClamped(t))continue;
  if(wiring.open.has(t.id)){
   if(isRing(t)&&isCovered(t))continue; // a lid cannot close over a hanging screw, so it waits back in its hole
   want=Math.max(want,liftFor(t,g))
  }else{
   const a=leadAnim.get(t.id+'|'+t.refs[0].tag);
   if(a&&now<a.t0+a.dur+60)want=Math.max(want,liftFor(t,g))
  }
 }
 if(g===aimScrew)want=Math.max(want,aimLift);
 if(want>0)return want;
 // When two lugs are tightened stacked on a screw originally modelled for one lug, rest the clamping plate flush on top.
 const fitted=g.slots.filter(x=>{const h=holderOf(x);return !h.blank&&!wiring.open.has(h.id)});
 if(fitted.length>=2&&!g.slots[1]?.refs?.length)return 0.85;
 return 0
}
function stepScrews(now){
 let moved=false;
 for(const g of [...liftWatch]){
  const P=screwParts(g);if(!P){liftWatch.delete(g);continue}
  const want=screwWant(g,now);
  if(Math.abs(want-P.to)>1e-3){const f=P.t0?clamp((now-P.t0)/P.ms,0,1):1;P.from=P.from+(P.to-P.from)*ease(f);P.to=want;P.t0=now;P.ms=isPost(g)||Math.abs(P.from-want)>8?620:280}
  const f=P.t0?clamp((now-P.t0)/P.ms,0,1):1,lv=P.from+(P.to-P.from)*ease(f),d=lv-P.lv;
  if(Math.abs(d)>1e-4||f>=1&&d){
   // Turn in step with the lift, SCREW_TURNS for a full back-out. True thread lead (6+ turns in 280 ms)
   // passes a quarter turn per frame on a +/- head, which reads as strobing or reverse rotation.
   const ang=screwTurns(g,lv)*Math.PI*2,co=Math.cos(ang),si=Math.sin(ang);
   for(const p of P.parts){
    const {m,idx,up,center,rest,restN,spin}=p,a=m.geometry.attributes.position,na=m.geometry.attributes.normal;
    const h=lv-(p.drop||0)*smooth((lv-8)/14),ux=up.x*h,uy=up.y*h,uz=up.z*h;
    if(spin&&Math.abs(up.z)>0.999){
     const cx=center.x,cy=center.y;
     for(let j=0;j<idx.length;j++){
      const i=idx[j],o=3*j,rx=rest[o]-cx,ry=rest[o+1]-cy;
      a.setXYZ(i,cx+rx*co-ry*si+ux,cy+rx*si+ry*co+uy,rest[o+2]+uz);
      if(restN&&na)na.setXYZ(i,restN[o]*co-restN[o+1]*si,restN[o]*si+restN[o+1]*co,restN[o+2])
     }
    }else if(spin){
     _q.setFromAxisAngle(up,ang);
     for(let j=0;j<idx.length;j++){
      const i=idx[j],o=3*j;
      _r.set(rest[o]-center.x,rest[o+1]-center.y,rest[o+2]-center.z).applyQuaternion(_q);
      a.setXYZ(i,center.x+_r.x+ux,center.y+_r.y+uy,center.z+_r.z+uz);
      if(restN&&na){_r.set(restN[o],restN[o+1],restN[o+2]).applyQuaternion(_q);na.setXYZ(i,_r.x,_r.y,_r.z)}
     }
    }else{
     for(let j=0;j<idx.length;j++){const i=idx[j],o=3*j;a.setXYZ(i,rest[o]+ux,rest[o+1]+uy,rest[o+2]+uz)}
    }
    // One mesh holds the screws of a whole block: only this one's stretch goes to the graphics card.
    a.addUpdateRange(p.from,p.count);a.needsUpdate=true;if(spin&&na){na.addUpdateRange(p.from,p.count);na.needsUpdate=true}
   }
   P.lv=lv;
   const on=g.cover==='motor'||g.cover==='limit'?motion[g.cover].pos:null,mx=on?on.x:0,my=on?on.y:0;
   P.shank.position.set(P.cx+mx,P.cy+my,P.z0+lv);P.shank.rotation.z=ang;P.shank.visible=!isPost(g)&&lv>.15;paintGuide(g,P,mx,my);moved=true
  }
  if(f>=1&&!((g._hold||0)>now)&&!leadMovingOn(g,now))liftWatch.delete(g)
 }
 // Keep lifted shanks and dashed guides attached to movable bodies (motor, limit switch) when dragged in Move mode.
 for(const g of screws){
  const P=g._parts;if(!P||!(g.cover==='motor'||g.cover==='limit'))continue;
  const on=motion[g.cover]?.pos;if(!on)continue;
  if(P._mx!==on.x||P._my!==on.y){
   P._mx=on.x;P._my=on.y;
   P.shank.position.set(P.cx+on.x,P.cy+on.y,P.z0+P.lv);
   paintGuide(g,P,on.x,on.y);
  }
 }
 return moved
}
function screwUp(g){return !!g&&(g._parts?.to||0)>1.2}
function riderOf(ref){return terminals.find(u=>coverForTerminal(u)==='bullets'&&!wiring.open.has(u.id)&&Math.hypot(u.refs[0].p[0]-ref.q[0],u.refs[0].p[2]-ref.q[2])<1.5&&Math.abs(u.refs[0].p[1]-ref.q[1])<8)}
function flipNow(t,open){if(open||t.group)return false;const s=target(t);return stackOf(t,s).flip}
// Bend one conductor after its terminal has moved. The part inside the sleeve follows the terminal exactly,
// the rest eases back onto its route, and the free part keeps the length it was cut to: a slack wire bows
// up off the board, a taut one straightens.
const _cord=new Float64Array(3*46),_cord2=new Float64Array(3*46); // the free length as a cord of up to 45 points
const _bD=V(),_bO=V(),_bN=V(),_bT=V(),_bA=V(),_bB=V();
// Point between two nodes of a cord on a smooth curve through all of them: straight chords would show as ripples.
function leadThrough(X,k,t,out){
 const n=X.length-1,p=X[Math.max(0,k-2)],q=X[k-1],r=X[k],s=X[Math.min(n,k+1)],t2=t*t,t3=t2*t;
 return out.set(0,0,0).addScaledVector(p,(-t3+2*t2-t)/2).addScaledVector(q,(3*t3-5*t2+2)/2).addScaledVector(r,(-3*t3+4*t2+t)/2).addScaledVector(s,(t3-t2)/2)
}
function bendLead(tube,cur,moved,rigidQ,o){
 const {pts,arc,tan,radius,pieces}=tube,{point,delta,isPlc,rigid,roll,rk,qTilt,hasQ,kind,exit,flexible,ends}=o;
 let a=0,b=0,fromStart=true,near=1e9;
 for(const [x,y] of pieces){
  const d0=pts[x].distanceTo(point),d1=pts[y].distanceTo(point);
  if(d0<near){near=d0;a=x;b=y;fromStart=true}
  if(d1<near){near=d1;a=x;b=y;fromStart=false}
 }
 const n=b-a+1,L=arc[b]-arc[a];if(n<3||L<1)return;
 // A length that does not reach this end (the outer jacket of a multi-core cable) stays where it is.
 if(near>rigid+6)return;
 // The sleeve on the other end of a short lead is just as rigid: the bend has to finish before it.
 let keep=Math.min(12,L*.12);const farP=pts[fromStart?b:a];
 for(const e of ends||[])if(e.p.distanceTo(farP)<e.exit&&e.p.distanceTo(point)>8)keep=Math.max(keep,e.exit+radius*.8);
 const at=j=>fromStart?a+j:b-j,sOf=m=>fromStart?arc[m]-arc[a]:arc[b]-arc[m];
 let s0=0;
 if(exit>0){for(let j=0;j<n;j++){const m=at(j);if(pts[m].distanceTo(point)>exit){s0=sOf(m);break}}s0+=radius*2.2}
 else s0=kind==='pin'||kind==='bullet'?2:rigid-near-1.5;
 s0=clamp(s0,0,L*.5);
 let j0=0;while(j0<n-2&&sOf(at(j0+1))<=s0+1e-3)j0++;
 // A ring close behind the sleeve mouth keeps the bend from starting inside it on coarsely divided leads.
 if(exit>0&&j0<n-3&&pts[at(j0)].distanceTo(point)<exit-.3)j0++;
 s0=sOf(at(j0));
 let held=L;for(let j=j0+1;j<n;j++){const m=at(j);if(sOf(m)>s0+10&&!inDuctAt(point,-2.5)&&inDuctAt(pts[m],-2.5)){held=sOf(m);break}}
 const room=Math.max(4,Math.min(L-keep,held)-s0),side=Math.hypot(delta.x,delta.y),mag=delta.length();
 // Pushed back towards the wire, the slack needs length to go into: the shorter gap is spread over most of the run.
 _bA.copy(tan[at(j0)]);if(!fromStart)_bA.negate();const shorten=Math.max(0,delta.dot(_bA));
 const span=flexible?clamp(L*.6,Math.min(44,room),Math.min(190,room)):Math.min(room,Math.max(62,24*radius,side*4.6,mag*3.4,shorten*16));
 const s1=s0+span,m0=at(j0);
 _bD.copy(pts[m0]);if(roll)_bD.z+=roll.dz*rk;
 if(hasQ)_bD.sub(point).applyQuaternion(qTilt).add(point);
 _bD.add(delta).sub(pts[m0]);
 _bO.copy(tan[m0]);if(!fromStart)_bO.negate();
 _bN.copy(_bO);if(hasQ)_bN.applyQuaternion(qTilt);
 _bT.copy(_bN).sub(_bO);
 const bt=Math.min(span*.48,22),act=[m0];let len0=0;
 for(let j=0;j<n;j++){
  const m=at(j),s=sOf(m);
  if(j<=j0){
   moved[m]=1;_bA.copy(pts[m]);if(roll)_bA.z+=roll.dz*rk;
   if(hasQ){_bA.sub(point).applyQuaternion(qTilt).add(point);rigidQ[m]=qTilt}
   cur[m].copy(_bA.add(delta));continue
  }
  const last=act[act.length-1];len0+=pts[m].distanceTo(pts[last]);act.push(m);
  if(s>=s1)break;
  moved[m]=1;
  const u=(s-s0)/span,h=1-u*u*u*(10-15*u+6*u*u),ut=clamp((s-s0)/bt,0,1);
  cur[m].addScaledVector(_bD,h).addScaledVector(_bT,(ut*ut*ut-2*ut*ut+ut)*bt)
 }
 const K=act.length;if(K<4)return;
 const base=act.map(m=>cur[m].clone()),uOf=act.map(m=>clamp((sOf(m)-s0)/span,0,1));
 const length=f=>{let s=0;f(0,_bA);for(let i=1;i<K;i++){f(i,_bB);s+=_bA.distanceTo(_bB);_bA.copy(_bB)}return s};
 const lift=isPlc&&point.z+delta.z>45?4:0,sag=false,bow=k=>(i,out)=>{const w=Math.sin(Math.PI*uOf[i]);out.copy(base[i]);out.z+=(sag?-k:k+lift)*w*w;if(sag){const f=boardFloor(out.x,out.y)+1.5+radius;if(out.z<f)out.z=Math.min(base[i].z,f)}return out};
 const free=length(bow(0));let shape=bow(0);
 // Pushed towards a duct, the spare length slides in through the slot; there is no room in front of it to fold up.
 if(held<L)len0=Math.min(len0,free*1.012);
 if(free<len0*.994){
  let lo=0,hi=span*.62;for(let i=0;i<18;i++){const k=(lo+hi)/2;if(length(bow(k))<len0*.994)lo=k;else hi=k}
  shape=bow((lo+hi)/2)
 }else if(free>len0*1.01){
  const P=base[0],Q=base[K-1],T0=_bN.clone(),T1=tan[act[K-1]].clone();if(!fromStart)T1.negate();
  const d=P.distanceTo(Q)*.8,taut=uOf.map((u)=>{const u2=u*u,u3=u2*u;return V().addScaledVector(P,2*u3-3*u2+1).addScaledVector(T0,(u3-2*u2+u)*d).addScaledVector(Q,3*u2-2*u3).addScaledVector(T1,(u3-u2)*d)});
  const mix=f=>(i,out)=>out.lerpVectors(base[i],taut[i],f);
  let lo=0,hi=1;for(let i=0;i<14;i++){const f=(lo+hi)/2;if(length(mix(f))>len0*1.01)lo=f;else hi=f}
  shape=mix(hi)
 }
 for(let i=1;i<K-1;i++)shape(i,cur[act[i]]);
 // Copper resists a sharp bend: relax the free length as a stiff cord of fixed length, held at both
 // ends in position and direction. Stretches that are already gentle are left on their route.
 const at0=act.map(m=>cur[m].clone()),run=[0];for(let i=1;i<K;i++)run.push(run[i-1]+at0[i].distanceTo(at0[i-1]));
 const total=run[K-1],N=clamp(Math.round(total/Math.max(2.2,radius*1.3)),14,44),seg=total/N,X=[];
 for(let i=0,k=1;i<=N;i++){const g=total*i/N;while(k<K-1&&run[k]<g)k++;X.push(at0[k-1].clone().lerp(at0[k],clamp((g-run[k-1])/Math.max(1e-6,run[k]-run[k-1]),0,1)))}
 _bA.copy(tan[act[K-1]]);if(!fromStart)_bA.negate();
 X[1].copy(X[0]).addScaledVector(_bN,seg);X[N-1].copy(X[N]).addScaledVector(_bA,-seg);
 const soft=40*radius,hard=14*radius,want=free<len0*.994?len0*.994/N:seg,F=_cord,G=_cord2,end=3*(N-1);
 for(let i=0;i<=N;i++)X[i].toArray(F,3*i);
 for(let pass=0;pass<400;pass++){
  let worst=0;
  for(let o=6;o<end;o+=3){
   const px=F[o-3],py=F[o-2],pz=F[o-1],qx=F[o],qy=F[o+1],qz=F[o+2],rx=F[o+3],ry=F[o+4],rz=F[o+5];
   const ax=qx-px,ay=qy-py,az=qz-pz,bx=rx-qx,by=ry-qy,bz=rz-qz,dx=px-rx,dy=py-ry,dz=pz-rz,cx=ay*bz-az*by,cy=az*bx-ax*bz,cz=ax*by-ay*bx;
   const x=Math.sqrt(ax*ax+ay*ay+az*az),y=Math.sqrt(bx*bx+by*by+bz*bz),ch=Math.sqrt(dx*dx+dy*dy+dz*dz),cr=Math.sqrt(cx*cx+cy*cy+cz*cz),R=cr<1e-7?1e9:x*y*ch/(2*cr);
   const w=clamp((soft-R)/(soft-hard),0,1),h=.42*w,j=o-6,k=Math.min(3*N,o+6);if(w>worst)worst=w;
   G[o]=(((px+rx)*4-F[j]-F[k])*(1/6)-qx)*h+qx;G[o+1]=(((py+ry)*4-F[j+1]-F[k+1])*(1/6)-qy)*h+qy;G[o+2]=(((pz+rz)*4-F[j+2]-F[k+2])*(1/6)-qz)*h+qz
  }
  if(worst<.05)break;
  for(let o=6;o<end;o++)F[o]=G[o];
  for(let q=0;q<3;q++)for(let o=3;o<end;o+=3){
   const x=F[o+3]-F[o],y=F[o+4]-F[o+1],z=F[o+5]-F[o+2],l=Math.sqrt(x*x+y*y+z*z),e=(l-want)/Math.max(1e-6,l),a=o>3,b=o+3<end,s=a?b?.5*e:e:0,t=b?a?-.5*e:-e:0;
   if(a){F[o]+=x*s;F[o+1]+=y*s;F[o+2]+=z*s}if(b){F[o+3]+=x*t;F[o+4]+=y*t;F[o+5]+=z*t}
  }
 }
 for(let i=0;i<=N;i++)X[i].fromArray(F,3*i);
 const back=[0];for(let i=1;i<=N;i++)back.push(back[i-1]+X[i].distanceTo(X[i-1]));
 const mix=clamp(mag/5,0,1),wm=mix*mix*(3-2*mix);
 for(let i=1,k=1;i<K-1;i++){const g=run[i]/total*back[N];while(k<N&&back[k]<g)k++;leadThrough(X,k,clamp((g-back[k-1])/Math.max(1e-6,back[k]-back[k-1]),0,1),_bA);cur[act[i]].lerp(_bA,wm)}
}
// A loosened conductor gives way to every other one. It stays on the side it was laid on, over or under,
// and the detour is spread along its free length instead of being cut in at the crossing.
const conductorMat=/^(silicone|cable|boot|case|black)/;let conductorSet=null;
function conductors(){
 if(conductorSet)return conductorSet;const all=[];
 for(const tag in G)for(const mesh of G[tag].children||[]){
  if(!conductorMat.test(mesh.userData.mat||''))continue;
  const tube=tubeInfo(mesh,mesh.userData.rest||mesh.geometry.attributes.position.array);
  if(tube&&tube.M>3)all.push({tag,mesh,tube})
 }
 return conductorSet=all
}
// Which of two leads lies on top. The one carried across last does, and it stays there: a crossing may slide along
// the pair but never change sides, which would mean passing through.
const onTop=new Map();
const topKey=(a,b)=>a<b?a+'|'+b:b+'|'+a;
const isOnTop=(a,b)=>{const w=onTop.get(topKey(a,b));return w===undefined?0:w===a?1:-1};
const OVER=13; // lift that carries a lug and its sleeve over the next ones
// Called before lead t leaves slot a for slot b. Everything it passes, and the lead it trades with, ends up below it.
function carryOver(t,a,b,other){
 const tag=t.refs[0]?.tag;if(!tag||a===b)return;
 const A=leadVec(a.at),B=leadVec(b.at),d=B.clone().sub(A).setZ(0),l=d.length();if(l<2)return;d.divideScalar(l);
 t._over=true;
 for(const u of terminals){
  if(u===t||u.group||u.fixed||u.refs.length!==1||coverForTerminal(u)!==coverForTerminal(t))continue;
  const s=u===other?b:target(u),q=leadVec(s.at).sub(A).setZ(0),along=q.dot(d);
  if(along<-1||along>l+1||q.addScaledVector(d,-along).length()>16)continue;
  onTop.set(topKey(tag,u.refs[0].tag),tag);if(u===other)u._over=false
 }
}
const gwcP=V(),gwcQ=V(),gwdN=V(),gwdR=V();
function leadGap(p,q,r,s){ // closest points of two segments into gwcP, gwcQ
 const px=p.x,py=p.y,pz=p.z,rx=r.x,ry=r.y,rz=r.z,ax=q.x-px,ay=q.y-py,az=q.z-pz,bx=s.x-rx,by=s.y-ry,bz=s.z-rz,wx=px-rx,wy=py-ry,wz=pz-rz;
 const a=ax*ax+ay*ay+az*az||1e-9,e=bx*bx+by*by+bz*bz||1e-9,f=bx*wx+by*wy+bz*wz,c=ax*wx+ay*wy+az*wz,b=ax*bx+ay*by+az*bz,D=a*e-b*b;
 let x=D>1e-9?clamp((b*f-c*e)/D,0,1):0,y=(b*x+f)/e;
 if(y<0){y=0;x=clamp(-c/a,0,1)}else if(y>1){y=1;x=clamp((b-c)/a,0,1)}
 const ux=gwcP.x=px+ax*x,uy=gwcP.y=py+ay*x,uz=gwcP.z=pz+az*x,vx=gwcQ.x=rx+bx*y,vy=gwcQ.y=ry+by*y,vz=gwcQ.z=rz+bz*y,dx=ux-vx,dy=uy-vy,dz=uz-vz;
 return Math.sqrt(dx*dx+dy*dy+dz*dz)
}
// Room a conductor's line takes up, kept with the line: every new course is a new list of points.
const runBoxes=new WeakMap();
function runBox(Q){
 let b=runBoxes.get(Q);if(b)return b;b={x0:1e9,y0:1e9,z0:1e9,x1:-1e9,y1:-1e9,z1:-1e9};
 for(const {x,y,z} of Q){if(x<b.x0)b.x0=x;if(x>b.x1)b.x1=x;if(y<b.y0)b.y0=y;if(y>b.y1)b.y1=y;if(z<b.z0)b.z0=z;if(z>b.z1)b.z1=z}
 runBoxes.set(Q,b);return b
}
let settling=false,unsettled=false; // one unhurried lay once every lead has come to rest
let sweeps=null; // where giveWay has looked for others while the present lead was laid
function giveWay(tag,mesh,tube,cur,moved,rigidQ){
 mesh.userData.clash=0;
 const {pts,arc,radius,pieces}=tube,GAP=.35;
 for(const [a,b] of pieces){
  let i0=-1,i1=-1;for(let m=a;m<=b;m++)if(moved[m]&&!rigidQ[m]){if(i0<0)i0=m;i1=m}
  if(i0<0)continue;
  // Rings that travel stiffly with the sleeve have the same offset as the ring before them.
  const stiff=m=>{const n=m>a?m-1:m+1;return cur[m].distanceTo(cur[n])>0&&Math.abs(cur[m].distanceTo(pts[m])-cur[n].distanceTo(pts[n]))<1e-3&&cur[m].distanceTo(pts[m])>.05};
  while(i0<i1&&stiff(i0))i0++;while(i1>i0&&stiff(i1))i1--;
  const lo=V(1e9,1e9,1e9),hi=V(-1e9,-1e9,-1e9);for(let m=i0;m<=i1;m++){lo.min(cur[m]);hi.max(cur[m])}
  sweeps?.push({lo,hi,radius});
  const near=[];
  for(const c of conductors()){
   if(c.tag===tag)continue;const Q=c.mesh.userData.path||c.tube.pts,R=radius+c.tube.radius+GAP,pad=R+12,B=runBox(Q);
   if(B.x1<lo.x-pad||B.x0>hi.x+pad||B.y1<lo.y-pad||B.y0>hi.y+pad||B.z1<lo.z-pad||B.z0>hi.z+pad)continue;
   for(const [x,y] of c.tube.pieces)for(let j=x+1;j<=y;j++){
    const p=Q[j-1],q=Q[j];
    if(Math.max(p.x,q.x)<lo.x-pad||Math.min(p.x,q.x)>hi.x+pad||Math.max(p.y,q.y)<lo.y-pad||Math.min(p.y,q.y)>hi.y+pad||Math.max(p.z,q.z)<lo.z-pad||Math.min(p.z,q.z)>hi.z+pad)continue;
    near.push({c,p,q,j,R,i:near.length})
   }
  }
  if(!near.length)continue;
  const box=new Float64Array(6*near.length); // room each stretch takes up, its clearance and a hair included
  near.forEach(({p,q,R},i)=>{const r=R+1e-6;box.set([Math.min(p.x,q.x)-r,Math.min(p.y,q.y)-r,Math.min(p.z,q.z)-r,Math.max(p.x,q.x)+r,Math.max(p.y,q.y)+r,Math.max(p.z,q.z)+r],6*i)});
  const clear=(P,Q,i)=>{i*=6;return P.x<box[i]&&Q.x<box[i]||P.x>box[i+3]&&Q.x>box[i+3]||P.y<box[i+1]&&Q.y<box[i+1]||P.y>box[i+4]&&Q.y>box[i+4]||P.z<box[i+2]&&Q.z<box[i+2]||P.z>box[i+5]&&Q.z>box[i+5]};
  // Only the stretches within reach of each ring are looked at again; a detour moves a ring by a few millimetres.
  const reach=[];let any=false;
  for(let m=Math.max(a+1,i0);m<=i1;m++){
   const P=cur[m-1],Q=cur[m],pad=9,l=[];
   for(const s of near)if(Math.max(P.x,Q.x)+s.R+pad>Math.min(s.p.x,s.q.x)&&Math.min(P.x,Q.x)-s.R-pad<Math.max(s.p.x,s.q.x)&&Math.max(P.y,Q.y)+s.R+pad>Math.min(s.p.y,s.q.y)&&Math.min(P.y,Q.y)-s.R-pad<Math.max(s.p.y,s.q.y)){
    // Wires that already touch where they were laid keep that spacing, no more is asked of them.
    const was=leadGap(pts[m-1],pts[m],s.c.tube.pts[s.j-1],s.c.tube.pts[s.j]);
    if(was<s.R*.55)continue;
    // The lead underneath lies still; the one on top makes the way round.
    if(was>s.R+1.5&&isOnTop(tag,s.c.tag)<0)continue;
    l.push([s,Math.min(s.R,was)]);if(!any&&leadGap(P,Q,s.p,s.q)<Math.min(s.R,was)-.04)any=true
   }
   reach[m]=l
  }
  if(!any)continue;
  // The ways round are tried in turn: as laid, over the top, away from the contact, underneath. The clearest one is
  // kept, and a detour never carries the wire far from its own line.
  const start=[];for(let m=i0;m<=i1;m++)start.push(cur[m].clone());
  const tightest=()=>{let R=1e9;for(let m=Math.max(a+2,i0-1);m<=Math.min(b-2,i1+1);m++){_bA.subVectors(cur[m],cur[m-2]);_bB.subVectors(cur[m+2],cur[m]);const l=(_bA.length()+_bB.length())/2,g=_bA.angleTo(_bB);if(g>1e-3)R=Math.min(R,l/g)}return R/radius};
  const own=Math.min(4,tightest()),held=handTags?.has(tag),tries=held?12:settling?70:30,far0=settling?20:13;
  // The plain curve is a candidate as well: a slight touch is better than a crumpled lead.
  let least=0,keep=start;
  // Deepest contact of every ring and with what. A push only moves the rings around it, the others keep theirs.
  const m0=Math.max(a+1,i0),deep=new Float64Array(i1+2),at=new Int32Array(i1+2),sides=new Map();
  const probe=m=>{
   const P=cur[m-1],Q=cur[m],l=reach[m];let w=0,h=-1;
   for(let k=0;k<l.length;k++){const s=l[k][0];if(clear(P,Q,s.i))continue;const d=l[k][1]-leadGap(P,Q,s.p,s.q);if(d>w){w=d;h=k}}
   deep[m]=w;at[m]=h
  };
  for(let m=m0;m<=i1;m++){probe(m);if(deep[m]>least)least=deep[m]}
  const deep0=deep.slice(),at0=at.slice();
  // Close behind a sleeve there is no room for a wide sweep, so the same ways are tried once more with a tighter one.
  for(const [way,tight] of held?[[0,1],[2,1],[1,1],[3,1]]:[[0,1],[2,1],[1,1],[3,1],[0,.5],[2,.5],[1,.5],[3,.5]]){
  for(let m=i0;m<=i1;m++)cur[m].copy(start[m-i0]);deep.set(deep0);at.set(at0);
  let left=0;
  for(let pass=0;pass<tries;pass++){
   let worst=.04,m=-1;
   for(let k=m0;k<=i1;k++)if(deep[k]>worst){worst=deep[k];m=k}
   left=m<0?0:worst;if(m<0||pass===tries-1)break;
   const [s,need]=reach[m][at[m]];leadGap(cur[m-1],cur[m],s.p,s.q);const hit={P:gwcP.clone(),Q:gwcQ.clone()};
   _bT.subVectors(cur[m],cur[m-1]).normalize();_bN.subVectors(s.q,s.p).normalize();
   gwdN.crossVectors(_bT,_bN);const sin=gwdN.length();gwdR.subVectors(hit.P,hit.Q);
   if(sin>.3&&way!==2){
    gwdN.normalize();if(gwdN.z<0)gwdN.negate();
    // Which side it was laid on: the height difference where the two runs crossed.
    let known=sides.get(m*near.length+s.i);
    if(!known){
     let side=0,bd=1e9;const by=near.filter(q=>q.c===s.c&&Math.abs(q.j-s.j)<15);
     for(let k=Math.max(a+1,m-14);k<=Math.min(b,m+14);k++)for(const q of by){const d=leadGap(pts[k-1],pts[k],s.c.tube.pts[q.j-1],s.c.tube.pts[q.j]);if(d<bd){bd=d;side=gwcP.z-gwcQ.z}}
     sides.set(m*near.length+s.i,known=[side,bd])
    }
    let [side,bd]=known;
    const top=bd>s.R+1.5?isOnTop(tag,s.c.tag):0;
    if(top)side=top;else if(way===1)side=1;else if(way===3)side=-1;
    if(side<0&&hit.Q.z-need-radius<boardFloor(hit.Q.x,hit.Q.y)+.2)side=1;
    if(side<0)gwdN.negate()
   }else{gwdN.copy(gwdR);if(gwdN.lengthSq()<1e-6)gwdN.set(0,0,1);gwdN.addScaledVector(_bT,-gwdN.dot(_bT)).normalize()}
   const push=clamp(need-gwdR.dot(gwdN)+.03,0,6),w=Math.max(16,9*radius,push*7)*tight;
   const S=arc[m],e0=i0>a?arc[i0]:-1e9,e1=i1<b?arc[i1]:1e9;
   const wt=k=>{const u=Math.abs(arc[k]-S)/w;if(u>=1)return 0;const f=(1-u*u)**2,g=clamp(Math.min(arc[k]-e0,e1-arc[k])/Math.min(w*.5,14)*tight,0,1);return f*g*g*(3-2*g)};
   const top=Math.max(wt(m),wt(m-1),.35);
   let first=-1,last=-1;for(let k=i0;k<=i1;k++){const f=wt(k);if(f){cur[k].addScaledVector(gwdN,push*f/top);if(first<0)first=k;last=k}}
   if(first>=0)for(let k=Math.max(m0,first);k<=Math.min(i1,last+1);k++)probe(k)
  }
  let off=0;for(let m=i0;m<=i1;m++){gwdR.subVectors(cur[m],start[m-i0]);const l=gwdR.length();if(l>off)off=l;if(l>far0)cur[m].copy(start[m-i0]).addScaledVector(gwdR,far0/l)}
  left+=Math.max(0,off-8)*.25+Math.max(0,own-tightest())*1.2;
  if(left<least-.05){least=left;keep=[];for(let m=i0;m<=i1;m++)keep.push(cur[m].clone())}
  if(least<.12)break
  }
  // Still touching: let the whole free length yield at once, like a cord pressed between the others. Contacts push it
  // straight out of whatever it touches and the shift is spread along the lead, so it finds gaps the sweeps above miss.
  if(least>.12){
   const n=i1-i0+1,D=[],E=[];for(let k=0;k<n;k++){D.push(keep[k].clone().sub(start[k]));E.push(V())}
   const segs=[];for(let m=Math.max(a+1,i0);m<=i1;m++)for(const q of near){
    const P=start[m-1-i0]||cur[m-1],Q=start[m-i0],pad=q.R+16;
    if(Math.max(P.x,Q.x)+pad<Math.min(q.p.x,q.q.x)||Math.min(P.x,Q.x)-pad>Math.max(q.p.x,q.q.x)||Math.max(P.y,Q.y)+pad<Math.min(q.p.y,q.q.y)||Math.min(P.y,Q.y)-pad>Math.max(q.p.y,q.q.y))continue;
    const was=leadGap(pts[m-1],pts[m],q.c.tube.pts[q.j-1],q.c.tube.pts[q.j]);if(was<q.R*.55||was>q.R+1.5&&isOnTop(tag,q.c.tag)<0)continue;
    segs.push([m,q,Math.min(q.R,was)])
   }
   const put=()=>{for(let k=0;k<n;k++){const p=cur[i0+k].copy(start[k]).add(D[k]),f=boardFloor(p.x,p.y)+radius;if(p.z<f&&start[k].z>=f)p.z=f}};
   const rounds=held?25:settling?240:90;
   for(let r=0;r<=rounds;r++){
    put();let worst=0;for(const e of E)e.set(0,0,0);
    for(const [m,q,need] of segs){
     const P=cur[m-1],Q=cur[m];
     if(clear(P,Q,q.i))continue;
     const g=leadGap(P,Q,q.p,q.q),pen=need-g;if(pen<=0)continue;worst=Math.max(worst,pen);
     gwdR.subVectors(gwcP,gwcQ);if(g<1e-3)gwdR.set(0,0,1);else gwdR.divideScalar(g);
     for(const k of [m-1-i0,m-i0])if(k>=0&&pen>E[k].length())E[k].copy(gwdR).multiplyScalar(pen+.05)
    }
    if(r%6===0||worst<.05||r===rounds){
     let far=0;for(const d of D)far=Math.max(far,d.length());
     const cost=worst+Math.max(0,far-far0-1)*.2+Math.max(0,own-tightest())*.6;
     if(cost<least-.03){least=cost;keep=[];for(let k=0;k<n;k++)keep.push(cur[i0+k].clone())}
     if(worst<.05||r===rounds)break
    }
    for(let k=0;k<n;k++)D[k].add(E[k]);
    // Share the shift with the neighbours; both ends stay where their sleeves hold them.
    for(let q=0;q<4;q++){for(let k=0;k<n;k++){E[k].copy(D[Math.max(0,k-1)]).add(D[Math.min(n-1,k+1)]).multiplyScalar(.5);if(k===0&&i0>a||k===n-1&&i1<b)E[k].set(0,0,0)}for(let k=0;k<n;k++)D[k].lerp(E[k],.5)}
   }
  }
  for(let m=i0;m<=i1;m++)cur[m].copy(keep[m-i0]);
  mesh.userData.clash=Math.max(mesh.userData.clash,least);
 }
}
// Printing belongs to the insulation: every glyph vertex is tied to its spot on the conductor and follows the bend.
const isPrint=mesh=>/^legend/.test(mesh.userData.mat||'');
function printTies(mesh,rest,tag){
 if(mesh.userData.ties!==undefined)return mesh.userData.ties;
 const own=(G[tag].children||[]).filter(m=>conductorMat.test(m.userData.mat||'')).map(m=>({m,tube:tubeInfo(m,m.userData.rest||m.geometry.attributes.position.array)})).filter(q=>q.tube&&q.tube.M>3);
 if(!own.length)return mesh.userData.ties=null;
 const ties=[],segs=[];
 for(const c of own)for(const [a,b] of c.tube.pieces)for(let m=a+1;m<=b;m++){
  const {x,y,z}=c.tube.pts[m-1],B=c.tube.pts[m],dx=B.x-x,dy=B.y-y,dz=B.z-z;segs.push({c,m,x,y,z,dx,dy,dz,L:dx*dx+dy*dy+dz*dz||1e-9,r:c.tube.radius})
 }
 for(let i=0;i<rest.length;i+=3){
  const px=rest[i],py=rest[i+1],pz=rest[i+2];let near=1e9,s=null,t=0;
  for(const g of segs){
   const u=clamp(((px-g.x)*g.dx+(py-g.y)*g.dy+(pz-g.z)*g.dz)/g.L,0,1),ex=g.x+g.dx*u-px,ey=g.y+g.dy*u-py,ez=g.z+g.dz*u-pz,h=Math.sqrt(ex*ex+ey*ey+ez*ez)-g.r;
   if(h<near){near=h;s=g;t=u}
  }
  ties.push(s&&{c:s.c,m:s.m,t,off:V(px-(s.x+s.dx*t),py-(s.y+s.dy*t),pz-(s.z+s.dz*t))})
 }
 return mesh.userData.ties=ties
}
const _pA=V(),_pB=V(),_pQ=new T.Quaternion();
// v turned by quaternion q, the arithmetic of Vector3.applyQuaternion on plain numbers; the result is in _tx, _ty, _tz.
let _tx=0,_ty=0,_tz=0;
function turned(x,y,z,q){
 const a=q.x,b=q.y,c=q.z,w=q.w,l=2*(b*z-c*y),m=2*(c*x-a*z),n=2*(a*y-b*x);
 _tx=x+w*l+b*n-c*m;_ty=y+w*m+c*l-a*n;_tz=z+w*n+a*m-b*l
}
// Normals and bounds of a lead that has a new shape: the results of computeVertexNormals, computeBoundingSphere and
// computeBoundingBox, to the last bit, on the flat arrays.
function finishLead(geom){
 const a=geom.attributes.position.array,nr=geom.attributes.normal,t=geom.index?.array;
 if(!nr||!t)geom.computeVertexNormals();
 else{
  const n=nr.array;n.fill(0);
  for(let i=0;i<t.length;i+=3){
   const A=3*t[i],B=3*t[i+1],C=3*t[i+2],bx=a[B],by=a[B+1],bz=a[B+2],ux=a[C]-bx,uy=a[C+1]-by,uz=a[C+2]-bz,vx=a[A]-bx,vy=a[A+1]-by,vz=a[A+2]-bz,x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
   const ax=n[A]+x,ay=n[A+1]+y,az=n[A+2]+z,ex=n[B]+x,ey=n[B+1]+y,ez=n[B+2]+z,cx=n[C]+x,cy=n[C+1]+y,cz=n[C+2]+z;
   n[A]=ax;n[A+1]=ay;n[A+2]=az;n[B]=ex;n[B+1]=ey;n[B+2]=ez;n[C]=cx;n[C+1]=cy;n[C+2]=cz
  }
  for(let i=0;i<n.length;i+=3){const x=n[i],y=n[i+1],z=n[i+2],l=1/(Math.sqrt(x*x+y*y+z*z)||1);n[i]=x*l;n[i+1]=y*l;n[i+2]=z*l}
  nr.needsUpdate=true
 }
 let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity,r=0;
 for(let i=0;i<a.length;i+=3){const x=a[i],y=a[i+1],z=a[i+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z}
 const s=geom.boundingSphere??=new T.Sphere(),cx=(x0+x1)*.5,cy=(y0+y1)*.5,cz=(z0+z1)*.5;
 for(let i=0;i<a.length;i+=3){const x=cx-a[i],y=cy-a[i+1],z=cz-a[i+2],q=x*x+y*y+z*z;if(q>r)r=q}
 s.center.set(cx,cy,cz);s.radius=Math.sqrt(r);
 if(geom.boundingBox){geom.boundingBox.min.set(x0,y0,z0);geom.boundingBox.max.set(x1,y1,z1)}
}
// One line of print keeps its own length: its middle stays on its spot of the conductor, and every other glyph point lies
// as many millimetres from it along the new course as it was printed. A lead that has to reach further shows more bare
// insulation between two lines, not wider letters.
const PRINT_GAP=5;
function printLines(ties){
 const lines=[],by=new Map();
 ties.forEach((q,i)=>{if(!q)return;const A=q.c.tube.arc;q.s=A[q.m-1]+(A[q.m]-A[q.m-1])*q.t;const p=q.c.tube.pieces.findIndex(([a,b])=>q.m>a&&q.m<=b);const k=by.get(q.c)||by.set(q.c,new Map()).get(q.c);(k.get(p)||k.set(p,[]).get(p)).push(i)});
 for(const [c,k] of by)for(const [p,L] of k){
  L.sort((a,b)=>ties[a].s-ties[b].s);let from=0;
  for(let j=1;j<=L.length;j++)if(j===L.length||ties[L[j]].s-ties[L[j-1]].s>PRINT_GAP){
   const idx=L.slice(from,j),s=(ties[idx[0]].s+ties[idx.at(-1)].s)/2,[a,b]=c.tube.pieces[p],A=c.tube.arc;from=j;
   let m=a+1;while(m<b&&A[m]<s)m++;
   lines.push({c,a,b,idx,m,t:clamp((s-A[m-1])/((A[m]-A[m-1])||1e-9),0,1),s,s0:ties[idx[0]].s,s1:ties[idx.at(-1)].s})
  }
 }
 return lines
}
const _cA=V(),_cB=V();
function courseAt(P,m,t,n,out){
 _cA.subVectors(P[m],P[Math.max(0,m-2)]).normalize();_cB.subVectors(P[Math.min(n,m+1)],P[m-1]).normalize();return out.lerpVectors(_cA,_cB,t).normalize()
}
function layPrint(mesh,rest,tag){
 const ties=printTies(mesh,rest,tag),a=mesh.geometry.attributes.position.array;if(!ties)return false;
 for(const l of mesh.userData.lines??=printLines(ties)){
  const {c,idx}=l,P=c.m.userData.path;if(!P)continue;
  const R=c.tube.pts,n=c.tube.M-1,S=new Float64Array(l.b-l.a+1);
  for(let k=l.a+1;k<=l.b;k++)S[k-l.a]=S[k-l.a-1]+P[k].distanceTo(P[k-1]);
  // The whole line stays on the insulation, also when its lead has become shorter.
  const end=S[l.b-l.a];let mid=S[l.m-1-l.a]+(S[l.m-l.a]-S[l.m-1-l.a])*l.t;
  if(l.s1-l.s0<end)mid=clamp(mid,l.s-l.s0,end-(l.s1-l.s));
  let g=l.a+1;
  for(const i of idx){
   const {m,t:u,off,s}=ties[i],q=mid+s-l.s;
   while(g<l.b&&S[g-l.a]<q)g++;
   const A=P[g-1],B=P[g],h=S[g-1-l.a],t=(q-h)/((S[g-l.a]-h)||1e-9),o=3*i;
   // The direction turns evenly from ring to ring, before and after, so a letter across a ring is not broken there.
   courseAt(R,m,clamp(u,0,1),n,_pA);courseAt(P,g,clamp(t,0,1),n,_pB);quatBetween(_pA,_pB,_pQ);turned(off.x,off.y,off.z,_pQ);
   a[o]=A.x+(B.x-A.x)*t+_tx;a[o+1]=A.y+(B.y-A.y)*t+_ty;a[o+2]=A.z+(B.z-A.z)*t+_tz
  }
 }
 return true
}
// The leads below are laid first, so the ones on top find them where they are now.
function underFirst(tags){
 if(!onTop.size)return tags;
 const L=[...tags],n=new Map(L.map(t=>[t,0]));for(const [k,w] of onTop)if(n.has(w)&&k.split('|').every(t=>n.has(t)))n.set(w,n.get(w)+1);
 return L.sort((a,b)=>n.get(a)-n.get(b))
}
// A lead whose own ends have not moved, and that no other conductor has come near or gone from since it was laid, would
// come out exactly the same again. It is left as it lies.
const laid=new Map();
function layKey(tag,disps){
 if(tag.startsWith('flex.')||boxOfWire.has(tag)||hoses.some(h=>h.tag===tag))return null; // reshaped elsewhere as well
 let k=handTags?.has(tag)?'held':'';
 for(const [p,d,,,,roll,rk,q] of disps)k+=[';',p.x,p.y,p.z,d.x,d.y,d.z,roll?.dz||0,rk,q.x,q.y,q.z,q.w].join();
 for(const [pair,top] of onTop)if(pair.split('|').includes(tag))k+=pair+'>'+top;
 return k
}
const lineOf=c=>c.mesh.userData.path||c.tube.pts;
function lineMoved(tag,c,was){
 const now=lineOf(c);if(was===now||was.every((p,i)=>p.equals(now[i])))return;
 const A=runBox(was),B=runBox(now);
 for(const [t,l] of laid)if(t!==tag&&l.sweeps.some(({lo,hi,radius})=>{
  const pad=radius+c.tube.radius+13,by=b=>b.x1>=lo.x-pad&&b.x0<=hi.x+pad&&b.y1>=lo.y-pad&&b.y0<=hi.y+pad&&b.z1>=lo.z-pad&&b.z0<=hi.z+pad;return by(A)||by(B)
 }))laid.delete(t)
}
const leadEnds=new Map(); // both ends of each conductor, with the length of the sleeve there
function sleevesOf(tag){
 let l=leadEnds.get(tag);
 if(!l)leadEnds.set(tag,l=terminals.flatMap(t=>t.refs.filter(r=>r.tag===tag).map(r=>({p:leadBase(r.p),exit:endFrame(t,r).exit||0}))));
 return l
}
function applyLeads(only=null){
 if(typeof window._evSyncAnalogLeads==='function')window._evSyncAnalogLeads();
 for(const w of [...parked.keys()])if(!isOpen(w))parked.delete(w);
 bulletTags??=new Set(terminals.filter(t=>coverForTerminal(t)==='bullets').map(t=>t.refs[0].tag));
 const displacements=new Map(),plan=reseatPlan(),touched=new Set();
 if(!only)for(const g of screws)if(g._parts?.to>0)liftWatch.add(g);
 for(const c of cables)if(!only||[...only].some(k=>cableOf(k)===c))c.terminalShift=null;
 for(const t of terminals){
  if(only&&!t.refs.some(r=>only.has(r.tag)))continue;
  const open=wiring.open.has(t.id),plug=t.group&&/^(xt|socket)/.test(t.group),dir=1;
  let plugShift=null;
  if(t.group&&G[t.group]){
   let g=G[t.group];
   if(plug){plugShift=animateLead(t.id,t.refs[0]?.tag||t.group,V(0,open?plug&&dir>0&&/^xt/.test(t.group)?PLUG_OUT:13*dir:0,0),0,null,false).offset;plugShift.x=plugShift.z=0;g.userData.pull=plugShift.y;g.position.y=plugShift.y}
   else g.visible=!open
  }
  const sockPlug=plug&&t.group.startsWith('socket');
  for(const ref of t.refs){
   const {tag,p}=ref;
   // Every lead a plug carries, and each male bullet riding in its sleeves, is redrawn on every
   // frame of the pull, including the last one back at rest.
   touched.add(tag);if(sockPlug){const mt=riderOf(ref);if(mt)touched.add(mt.refs[0].tag)}
   let offset,roll=null,rk=0,qTilt=_qId;
   if(t.group){if(!plug||Math.abs(plugShift.y)<1e-3)continue;offset=plugShift.clone()}
   else{
    const fr=endFrame(t,ref),curSlot=target(t);
    let to;
    if(open)to=looseOffset(t);
    else{
     const st=stackOf(t,curSlot);
     to=leadVec(curSlot.at).sub(leadBase(p));to.z+=st.dz;
     if(st.flip)roll=neckBend(t,curSlot,st)
    }
    const o={
     kind:isCaptive(curSlot?.screw)?'fork':fr.kind,flat:fr.kind==='fork'||isCaptive(curSlot?.screw),up:isPost(curSlot?.screw)||isPost(t._wasSlot?.screw)?POST_RISE:0,
     fromSeat:t._wasOpen===false,
     toSeat:!open,
     outFrom:t._wasSlot&&typeof slotOutAxis==='function'?slotOutAxis(t._wasSlot):leadOutAxis(t,ref),
     outTo:!open&&typeof slotOutAxis==='function'?slotOutAxis(curSlot):leadOutAxis(t,ref),
     orient:leadTargetOrient(t,ref,open,to),
     settle:!!t._settle,arc:t._arc,over:t._over?OVER:0,pass:t._over===false
    };
    if(t.box&&fr.kind==='fork'){o.outFrom=squareTo((t._wasSlot||curSlot).screw,o.outFrom.clone());o.outTo=squareTo(curSlot.screw,o.outTo.clone())}
    if(ref===t.refs[0]){t._settle=false;t._arc=null}
    const pl=!open&&plan.get(curSlot.screw);
    let holdG=null,holdLv=0;
    if(isClamped(t)&&ref===t.refs[0]){
     // Screw & clamping plate fully back out before the lug leaves, and clamp back down only after the lug seats.
     const g=curSlot?.screw,prevG=t._wasSlot?.screw,now=performance.now();
     const needLv=liftFor(t,g);
     if(prevG&&prevG!==g)liftWatch.add(prevG);
     if(g&&(screwParts(g)||g.slots?.[0]?.box)&&leadsReady&&t._wasOpen!==undefined&&(t._wasOpen!==open||prevG!==g)){
      if(open){
       liftWatch.add(g);
       const rem=screwRemainMs(g,needLv,now);
       if(rem>0)o.delay=rem+50
      }else{
       const remPrev=prevG&&prevG!==g&&t._wasOpen===false?screwRemainMs(prevG,liftFor(t,prevG),now):0;
       const remDest=screwRemainMs(g,needLv,now);
       const rem=Math.max(remPrev,remDest);
       if(rem>0)o.delay=rem+50;
       holdG=g;holdLv=needLv;
       holdScrew(g,needLv,now+(o.delay||0)+350)
      }
      liftWatch.add(g)
     }
    }else if(isClamped(t))o.delay=t._ringDelay;
    if(pl&&terminals.some(u=>isScrewLug(u)&&target(u)?.screw===curSlot.screw)){
     const g=curSlot.screw,now=performance.now();
     const ringHere=terminals.some(u=>isRing(u)&&target(u)?.screw===g);
     const needLv=isCaptive(g)?captiveLift(g):isPost(g)?NUT_LIFT:ringHere?RING_LIFT:FORK_LIFT;
     const rem=screwRemainMs(g,needLv,now);
     if(rem>0)o.delay=(o.delay||0)+rem+50;
     holdG=g;holdLv=Math.max(holdLv,needLv);
     holdScrew(g,needLv,now+(o.delay||0)+950)
    }
    if(ref===t.refs[0]){
     if(isClamped(t))t._ringDelay=o.delay;
     t._wasOpen=open;t._wasSlot=curSlot;t._over=undefined
    }
    if(pl){
     if(pl.turner===t){
      // Straight back off the stud along the lug's own axis, away from the screw.
      const wire=leadVec(ref.q).sub(leadBase(p)),back=roll?roll.B.clone().sub(leadBase(p)):wire.clone();back.z=wire.z=0;
      if(back.lengthSq()<1e-6)back.copy(wire);else if(back.dot(wire)<0)back.negate();
      // A ring rises straight off its stud once the screw is out; a fork backs off just
      // clear of the screw head. Either way the head turns over in place.
      const ring=isRing(t);back.setLength(ring?0:10);o.back=back;o.rise=ring?4:0;if(!pl.on)o.delay=(o.delay||0)+380
     }else if(pl.on)o.delay=(o.delay||0)+620
    }
    const m=animateLead(t.id+'|'+tag,tag,to,flipNow(t,open)?1:0,roll,t===handWire,o);
    if(holdG&&leadsReady){const a=leadAnim.get(t.id+'|'+tag);if(a)holdScrew(holdG,holdLv,a.t0+a.dur+60)}
    offset=m.offset;rk=m.rk;roll=rk>1e-3?m.roll:null;qTilt=m.q
   }
   if(offset.lengthSq()<1e-6&&!roll&&Math.abs(qTilt.w)>0.999999)continue;
   const c=cableOf(tag);if(c)c.terminalShift=offset.clone();
   if(!displacements.has(tag))displacements.set(tag,[]);
   // A pulled plug carries its short leads and the female bullet sleeves on them as one body.
   // The male bullet still seated in each sleeve follows; its lead bends back toward the duct.
   const sock=plug&&t.group.startsWith('socket');
   const fr=sock?{rigid:1e6,kind:'plug'}:t.group?{rigid:19,kind:'plug'}:endFrame(t,ref);
   displacements.get(tag).push([leadBase(p),offset,leadVec(ref.q),!!t.section?.startsWith('PLC '),fr.rigid,roll,rk,qTilt,fr.kind,fr.exit||0]);
   if(sock){
    const m=riderOf(ref);
    if(m){
     const mr=m.refs[0];if(!displacements.has(mr.tag))displacements.set(mr.tag,[]);
     const mfr=endFrame(m,mr);
     displacements.get(mr.tag).push([leadBase(mr.p),offset.clone(),leadVec(mr.q),false,mfr.rigid,null,0,_qId,mfr.kind,mfr.exit||0])
    }
   }
  }
 }
 let boxed=null;
 const v=V(),v2=V(),tOut=V(),tNew=V(),pDisp=V(),dTan=V();
 for(const tag of underFirst(only?new Set([...only,...touched]):new Set([...priorLeads,...displacements.keys()]))){
  if(!tag||!G[tag])continue;
  const disps=displacements.get(tag)||[],key=layKey(tag,disps);if(key!==null&&laid.get(tag)?.key===key)continue;
  const lines=conductors().filter(c=>c.tag===tag).map(c=>[c,lineOf(c)]);sweeps=[];
  for(const mesh of [...G[tag].children].sort((a,b)=>isPrint(a)-isPrint(b))){
   const geom=mesh.geometry,attr=geom.attributes.position,mat=mesh.userData.mat||'';
   const flexible=tag.startsWith('flex.'),bullet=bulletTags.has(tag)&&!LUGENDS.length;
   const isRigidMat=RIGID_MAT.test(mat),metal=/^lug(\.|$)/.test(mat);
   const rest=mesh.userData.rest??=attr.array.slice();
   if(flexible){
    const cable=cables.find(c=>c.meshes.some(m=>m.mesh===mesh)),part=cable.meshes.find(m=>m.mesh===mesh);
    if(!part.neutral)part.neutral=part.raw.slice();
    rest.set(part.neutral)
   }
   attr.array.set(rest);mesh.userData.path=null;
   if(disps.length){
    if(!flexible&&isPrint(mesh)&&layPrint(mesh,rest,tag));
    else if(isRigidMat){
     // Hardware meshes move as ONE exact rigid body per terminal end (lug + barrel + sleeve + markers).
     const groups=hwGroups(mesh,rest);
     for(const [point,delta,anchor,isPlc,rigid,roll,rk,qTilt] of disps){
      const hasQ=Math.abs(qTilt.w)<0.999999,span=point.distanceTo(anchor);
      if(rigid>=1e5){
       for(let i=0;i<attr.count;i++){
        v.fromBufferAttribute(attr,i);
        if(bullet&&v.y<BULLET_SPLIT)continue;
        attr.setXYZ(i,v.x+delta.x,v.y+delta.y,v.z+delta.z)
       }
       continue
      }
      for(const g of groups){
       const dc=g.center.distanceTo(point);
       if(dc>rigid+4)continue;
       if(span>1&&dc>g.center.distanceTo(anchor)+1)continue;
       const A=attr.array;
       for(const i of g.idx){
        const o=3*i;let x=A[o],y=A[o+1],z=A[o+2];
        if(bullet&&y<BULLET_SPLIT)continue;
        if(roll)z+=roll.dz*rk*neckWeight(roll,x,y);
        if(hasQ){turned(x-point.x,y-point.y,z-point.z,qTilt);x=_tx+point.x;y=_ty+point.y;z=_tz+point.z}
        A[o]=x+delta.x;A[o+1]=y+delta.y;A[o+2]=z+delta.z
       }
      }
     }
    }else{
     const tube=!bullet?tubeInfo(mesh,rest):null;
     if(tube){
      // True arc-length C1 Hermite bending + minimal-rotation round cross-section skinning.
      const {M,pts,arc,tan,ringOf,rad,radius,pieces}=tube;
      const curPts=pts.map(p=>p.clone()),movedRing=new Uint8Array(M),rigidQ=new Array(M);
      const ends=sleevesOf(tag);
      const link=!flexible&&pieces.length===1&&ends.length===2&&arc[M-1]-arc[0]<140&&disps.every(d=>!d[5]&&d[4]<1e5);
      if(link){
       // A short link between two screws keeps the bow it was formed to and simply follows its ends.
       const total=arc[M-1]-arc[0];let A=null,B=null;let ea=0,eb=0;
       for(const e of ends){if(e.p.distanceTo(pts[0])<e.p.distanceTo(pts[M-1]))ea=e.exit;else eb=e.exit}
       for(const d of disps)if(d[0].distanceTo(pts[0])<d[0].distanceTo(pts[M-1]))A=d;else B=d;
       const carried=(d,p,out)=>{out.copy(p);if(d)out.sub(d[0]).applyQuaternion(d[7]).add(d[0]).add(d[1]);return out};
       for(let m=0;m<M;m++){
        const u=clamp((arc[m]-arc[0]-ea)/Math.max(1,total-ea-eb),0,1),f=u*u*u*(10-15*u+6*u*u);
        curPts[m].lerpVectors(carried(A,pts[m],v),carried(B,pts[m],v2),f);movedRing[m]=1;if(u<=0||u>=1)rigidQ[m]=(u<=0?A:B)?.[7]||_qId
       }
      }else for(const [point,delta,anchor,isPlc,rigid,roll,rk,qTilt,kind,exit] of disps){
       const hasQ=Math.abs(qTilt.w)<0.999999;
       if(rigid>=1e5){
        for(let m=0;m<M;m++){curPts[m].add(delta);movedRing[m]=1}
        continue
       }
       bendLead({pts,arc,tan,radius,pieces},curPts,movedRing,rigidQ,{point,delta,isPlc,rigid,roll,rk,qTilt,hasQ,kind,exit,flexible,ends})
      }
      giveWay(tag,mesh,tube,curPts,movedRing,rigidQ);
      // Board-floor clamping so moved conductors never sink through the plywood board.
      let clamped=false;
      // A lead that is off its screw also rests on the devices it has been carried over.
      const loose=terminals.some(u=>!u.group&&(wiring.open.has(u.id)||parked.has(u)||u===handWire)&&u.refs.some(r=>r.tag===tag));
      const rests=m=>{
       const p=curPts[m],q=pts[m];
       if(!loose||rigidQ[m]||Math.hypot(p.x-q.x,p.y-q.y)<6||inDuctAt(p,-2)||surfaceTop(q.x,q.y)>q.z+radius+1.5)return -1e9;
       return surfaceTop(p.x,p.y)+radius
      };
      for(let m=0;m<M;m++){
       if(!movedRing[m])continue;
       const fl=boardFloor(curPts[m].x,curPts[m].y);
       const minZ=Math.min(pts[m].z,fl+1.5+Math.max(0,radius-0.5));
       if(curPts[m].z<minZ){curPts[m].z=minZ;clamped=true}
       const on=rests(m);if(curPts[m].z<on){curPts[m].z=on;clamped=true}
      }
      if(clamped){
       for(let pass=0;pass<2;pass++){
        for(let m=1;m<M-1;m++){
         if(!movedRing[m]||rigidQ[m])continue;
         const avg=0.25*curPts[m-1].z+0.5*curPts[m].z+0.25*curPts[m+1].z;
         const fl=boardFloor(curPts[m].x,curPts[m].y);
         curPts[m].z=Math.max(avg,Math.min(pts[m].z,fl+1.5+Math.max(0,radius-0.5)),rests(m))
        }
       }
      }
      mesh.userData.path=curPts;
      // Compute deformed tangents & minimal-rotation quaternions per ring.
      const rQuats=new Array(M);
      for(let m=0;m<M;m++){
       if(!movedRing[m])continue;
       if(rigidQ[m]){rQuats[m]=rigidQ[m];continue}
       const [pa,pb]=pieces.find(q=>m>=q[0]&&m<=q[1])||[m,m],a=Math.max(pa,m-1),b=Math.min(pb,m+1);
       v2.copy(curPts[b]).sub(curPts[a]);
       if(v2.lengthSq()<1e-8)v2.copy(tan[m]);else v2.normalize();
       rQuats[m]=quatBetween(tan[m],v2,new T.Quaternion())
      }
      const A=attr.array;
      for(let i=0;i<attr.count;i++){
       const m=ringOf[i];
       if(!movedRing[m])continue;
       const o=3*i,c=curPts[m];turned(rad[o],rad[o+1],rad[o+2],rQuats[m]);
       A[o]=_tx+c.x;A[o+1]=_ty+c.y;A[o+2]=_tz+c.z
      }
     }else{
      // Fallback for legacy combined bullet meshes or non-tubular geometry.
      for(const [point,delta,anchor,isPlc,rigid,roll,rk,qTilt] of disps){
       const span=point.distanceTo(anchor),side=Math.hypot(delta.x,delta.y),room=Math.max(1,span-rigid-4);
       const bend=flexible?clamp(span*.4,46,160):Math.min(room,Math.max(Math.min(46,room),side*4.5));
       const hump=flexible||isPlc||side<2?0:clamp(side*.35,2.5,7);
       const hasQ=Math.abs(qTilt.w)<0.999999;
       for(let i=0;i<attr.count;i++){
        v.fromBufferAttribute(attr,i);
        if(bullet&&v.y<BULLET_SPLIT)continue;
        const d=v.distanceTo(point),f=clamp((d-rigid)/bend,0,1);
        if(f>=1)continue;
        const w=1-f*f*(3-2*f);
        if(roll)v.z+=roll.dz*rk*w;
        if(hasQ&&d<rigid)v.sub(point).applyQuaternion(qTilt).add(point);
        v.addScaledVector(delta,w);
        if(isPlc&&f>0&&point.z+delta.z>45)v.z+=4.2*16*f*f*(1-f)*(1-f);
        if(hump&&f>0)v.z+=hump*16*f*f*(1-f)*(1-f);
        const fl=boardFloor(v.x,v.y);if(v.z<Math.min(rest[3*i+2],fl+1.5))v.z=Math.min(rest[3*i+2],fl+1.5);
        attr.setXYZ(i,v.x,v.y,v.z)
       }
      }
     }
    }
   }
   attr.needsUpdate=true;finishLead(geom);
   const host=boxOfWire.get(tag);if(host){mesh.userData.flat=attr.array.slice();mesh.userData.rise=null;(boxed??=new Map()).set(tag,host);levelsAgain(host)}
   if(mesh.userData.pool)copyWire(mesh);
   if(flexible){
    const c=cables.find(c=>c.meshes.some(m=>m.mesh===mesh));c.meshes.find(m=>m.mesh===mesh).raw.set(attr.array)
   }
  }
  if(key!==null)laid.set(tag,{key,sweeps});sweeps=null;for(const [c,was] of lines)lineMoved(tag,c,was)
 }
 rebaseHoses(only?new Set([...only,...touched]):new Set([...priorLeads,...displacements.keys()]));
 if(boxed)for(const b of new Set(boxed.values()))liftBoxWires(b,new Set(boxed.keys()));
 for(const c of cables)if((!only||[...only].some(k=>k.startsWith("flex.")))&&c.meshes.some(m=>m.neutral))poseCable(c);if(!only){priorLeads=new Set(displacements.keys());if(!leadsReady)(window.requestIdleCallback||setTimeout)(()=>{steelGrid();warmLeads()});leadsReady=true}renderer.shadowMap.needsUpdate=true
 window._evFollowDiodeBypass?.();
}
let priorLeads=new Set();
// What the first touch of a lead needs from its shape and its screw is worked out beforehand, a little in every quiet moment.
function warmLeads(){
 const jobs=[refreshTops,...screws.filter(g=>!g.slots[0].box).map(g=>()=>screwParts(g)),
  ...terminals.filter(w=>!w.group&&!w.fixed&&w.refs.length===1&&coverForTerminal(w)).flatMap(w=>[()=>leadBody(w),...(G[w.refs[0].tag]?.children||[]).filter(m=>RIGID_MAT.test(m.userData.mat||'')).map(m=>()=>hwGroups(m,m.userData.rest||m.geometry.attributes.position.array))])];
 const idle=window.requestIdleCallback||(f=>setTimeout(f,60)),go=t=>{
  if(!dragFrom&&!animTags.size)do jobs.pop()?.();while(jobs.length&&t?.timeRemaining?.()>12);
  if(jobs.length)idle(go)
 };
 idle(go)
}
// Every wire goes back under its screw first; the covers follow once the last screw is tight. now===true: all at once.
function restore(now){
 closeSockets();dropDanger();
 wiring.open.clear();dest.clear();bySlot.clear();parked.clear();wiring.fuseOut=false;selected=null;clearBurns();
 if(now===true||!leadsReady||!coversAfterWires())restoreCovers();
 changed()
}
// Terminals modal state: custom grouped picker, inline per-row editor, sub-block filter, and persistent HiDPI 3D preview.
let termSel=null,termCamSide='motor',termPrevFolded=false,termPrevTall=false,termFocusCov=null,termSubFilter='all',termListMode='all',termModalBound=false;
const TERM_CATS=[
 {k:'drive',ko:'구동 · 모터',en:'Motor & Drive',items:[
  ['Motor · Hall','모터 · Hall 정류','Motor · Hall pairing','U·V·W ↔ TB6 · LED','U·V·W ↔ TB6 · LED'],
  ['Motor','모터 3상 · MC','Motor 3-phase & MC','컨트롤러 · 접촉기 · 모터','Controller · MC · Motor'],
  ['Drive panel','구동반 B','Drive panel (B)','TB7 · 주행 릴레이 · SSR','TB7 · Drive relay · SSR'],
  ['Connectors','커넥터 · 센서','Plugs & Sensors','플러그 · TB5 · TB6','Plugs · TB5 · TB6']
 ]},
 {k:'power',ko:'전원 · 보호',en:'Power & Protection',items:[
  ['Battery & breaker','배터리 · 차단기','Battery & Breaker','XT90 · TB1 · 다이오드 · TB2','XT90 · TB1 · Diode · TB2'],
  ['DC power','48 V / 24 V 전원','48 V / 24 V Supply','DC/DC · TB3 · 퓨즈 · TB4','DC/DC · TB3 · Fuse · TB4']
 ]},
 {k:'ctrl',ko:'제어반 A · PLC',en:'Control Panel A & PLC',items:[
  ['PLC IN','PLC 입력','PLC Inputs','P00–P09 · 24 V · COM','P00–P09 · 24 V · COM'],
  ['PLC OUT','PLC 출력','PLC Outputs','P20–P2A · COM0–COM2','P20–P2A · COM0–COM2'],
  ['TB8','TB8 분배','TB8 · 24 V / GND Bus','1–12 GND · 13–24 +24 V','1–12 GND · 13–24 +24 V'],
  ['TB12','TB12 패널 중계','TB12 · Inter-Panel Link','제어반 A ↔ 구동반 B','Panel A ↔ Panel B'],
  ['Turn signals','방향지시등 · 플래셔','Turn Signals & Flasher','FL1 · 방향 릴레이','FL1 · Turn relay']
 ]},
 {k:'field',ko:'페달 · 조작함',en:'Pedals & Operator Boxes',items:[
  ['Limit switch','브레이크 리미트 스위치','Brake Limit Switch','기계식 브레이크 스위치','Mechanical brake switch'],
  ['TB5B · Brake','TB5B · 아날로그 브레이크','TB5B · Analog Brake','0.8–4.2 V 홀 센서 단자대','0.8–4.2 V Hall terminal block'],
  ['Control boxes','조작함 · 표시등 내부','Control & Lamp Boxes','C1–C8 내부 스위치·램프','C1–C8 switch & lamp terminals']
 ]},
 {k:'covers',ko:'커버',en:'Covers',items:[
  ['Covers','커버 일괄 관리','All Covers','모든 단자 커버 열기 · 닫기','Open or close all terminal covers']
 ]}
];
function termGroupMeta(t,ko){
 const cid=typeof coverForTerminal==='function'?coverForTerminal(t):null;
 const covObj=cid&&typeof coverById!=='undefined'?coverById[cid]:null;
 if(covObj&&!covObj.bare){
  return {key:'cov:'+cid,label:trName(covObj.title).replace(/\s*(커버|cover)$/i,''),cov:cid,realCov:cid};
 }
 const head=(t.title||'').split(' · ')[0];
 if(/^Battery\s*\d/i.test(head))return {key:'dev:xt90',label:ko?'배터리 XT90':'Battery XT90',cov:covObj?cid:null,realCov:null};
 if(/^Pin\s/i.test(head))return {key:'dev:plug',label:ko?'신호 플러그':'Signal plugs',cov:covObj?cid:null,realCov:null};
 return {key:'dev:'+head,label:trName(head),cov:covObj?cid:null,realCov:null};
}
function termGroupItems(list,ko){
 const map=new Map(),groups=[];
 for(const t of list){
  const gm=termGroupMeta(t,ko);
  let g=map.get(gm.key);
  if(!g){g={...gm,items:[]};map.set(gm.key,g);groups.push(g)}
  g.items.push(t);
 }
 return groups;
}
function canTermMove(wire,slot){
 if(!wire||!slot||wire.fixed||slot.fixed||wire.group||slot.group||wire.blank)return false;
 if(!wiring.open.has(wire.id)&&target(wire)===slot)return false;
 if(!mateable(wire,slot)||!fitsLead(wire,slot))return false;
 if(typeof sameBlockAndSide==='function'&&!sameBlockAndSide(wire,slot))return false;
 return true;
}
function termSlotsFor(wire){
 if(!wire||wire.fixed||wire.group||wire.blank)return [];
 const pool=typeof sockets!=='undefined'&&Array.isArray(sockets)&&sockets.length?sockets:terminals;
 const raw=[],seen=new Set();
 for(const s of pool){
  if(!s||seen.has(s)||s.fixed||s.group)continue;
  if(!s.blank&&!termActive(s))continue;
  if(!mateable(wire,s)||!fitsLead(wire,s))continue;
  if(typeof sameBlockAndSide==='function'&&!sameBlockAndSide(wire,s))continue;
  seen.add(s);raw.push(s);
 }
 // Group by physical screw so one screw never renders duplicate "Empty" chips:
 // - Empty screw -> 1 clean "Empty/Spare" chip
 // - Wire's own screw -> 1 "Here" chip (never offer stacking a wire onto itself)
 // - Occupied screw with a free 2nd lug seat -> primary "Swap/Replace" chip + explicit "+Stack" chip
 const byScrew=new Map(),order=[];
 for(const s of raw){
  const key=s.screw||s;
  if(!byScrew.has(key)){byScrew.set(key,[]);order.push(key)}
  byScrew.get(key).push(s);
 }
 const srcOpen=wiring.open.has(wire.id),curSlot=srcOpen?null:target(wire);
 const out=[];
 for(const key of order){
  const grp=byScrew.get(key);
  if(grp.length===1){out.push({slot:grp[0],stack:false});continue}
  const own=curSlot&&grp.includes(curSlot);
  if(own){out.push({slot:curSlot,stack:false});continue}
  const occSlots=[],freeSlots=[];
  for(const s of grp){
   const occ=typeof holderOf==='function'?holderOf(s):null;
   const free=!occ||occ.blank||wiring.open.has(occ.id);
   if(free)freeSlots.push(s);else occSlots.push(s);
  }
  if(!occSlots.length){
   const primary=freeSlots.find(s=>!s.id?.startsWith('twin'))||freeSlots[0];
   out.push({slot:primary,stack:false});
  }else{
   for(const s of occSlots)out.push({slot:s,stack:false});
   if(freeSlots.length)out.push({slot:freeSlots[0],stack:true});
  }
 }
 return out;
}
function termMoveWire(wire,slot){
 if(!wire||!slot)return false;
 const occ=typeof holderOf==='function'?holderOf(slot):null;
 const occClosed=!!(occ&&!occ.blank&&!wiring.open.has(occ.id)&&occ!==wire);
 const srcClosed=!wiring.open.has(wire.id);
 // Connected wire -> occupied slot swaps both; connected/disconnected -> vacant slot moves cleanly;
 // disconnected wire -> occupied slot plugs wire in and disconnects the previous occupant.
 const swap=srcClosed&&occClosed;
 return replug(wire,slot,swap);
}
function defaultTermTarget(){
 const c=ev.circuit||{},m=ev.motor||{};
 // Priority 1: Active fault or warning takes precedence over the default Motor · Hall view.
 // Power/short/fuse faults outrank motor/hall faults (matching patchbay.js).
 if(c.bat&&(c.bat.short?.length||c.bat.reversed?.length||c.bat.series)){
  const t=c.diagAt||null;
  return {sec:'Battery & breaker',side:'motor',cov:t&&typeof coverForTerminal==='function'?coverForTerminal(t):'tb1',focus:t};
 }
 if(wiring.fuseOut||wiring.blown)return {sec:'DC power',side:'motor',cov:'fuse',focus:null};
 if(c.faultA||c.faultB){
  const t=c.diagAt&&termActive(c.diagAt)?c.diagAt:null;
  return {sec:t?t.section:(c.faultA?'Battery & breaker':'Drive panel'),side:'motor',cov:t&&typeof coverForTerminal==='function'?coverForTerminal(t):null,focus:t};
 }
 const hallErr=!!(c.hallFault||c.hallRevPol||c.hallPwrCross||c.hall===false);
 const phaseErr=!!(c.phaseHallMismatch||c.motorFault||c.phases===false||c.phaseShort||m.stallCutoff);
 if(hallErr||phaseErr)return {sec:'Motor · Hall',side:hallErr?'tb6':'motor',cov:null,focus:null};
 if(c.diagAt&&termActive(c.diagAt)){
  const t=c.diagAt;
  if(typeof phases!=='undefined'&&phases[3]?.includes(t))return {sec:'Motor · Hall',side:'motor',cov:null,focus:t};
  if(typeof halls!=='undefined'&&halls[4]?.includes(t))return {sec:'Motor · Hall',side:'tb6',cov:null,focus:t};
  return {sec:t.section,side:'motor',cov:typeof coverForTerminal==='function'?coverForTerminal(t):null,focus:t};
 }
 // Priority 2: Default to Motor · Hall when healthy.
 return {sec:'Motor · Hall',side:'motor',cov:null,focus:null};
}
function termSectionMeta(sec,ko){
 for(const g of TERM_CATS){
  for(const [id,kN,eN,kS,eS] of g.items){
   if(id===sec)return {cat:ko?g.ko:g.en,name:ko?kN:eN,sub:ko?kS:eS};
  }
 }
 return {cat:ko?'단자대':'Terminals',name:trName(sec),sub:''};
}
function termPreviewPts(sec,focusT,focusCov,subItems){
 // Use the exact same locked workShot / openShot camera framing used when opening a cover in 3D,
 // zoomed slightly tighter so screw slots and silkscreen marks fill the preview crisply.
 const fromCover=cid=>{
  const c=cid&&typeof coverById!=='undefined'?coverById[cid]:null;
  if(!c)return null;
  const sh=c.explode&&typeof openShot==='function'?openShot(cid):(typeof workShot==='function'?workShot(cid):null);
  if(sh?.points&&sh?.o){
   return [sh.points,{yaw:sh.o.yaw||0,tilt:sh.o.tilt||.015,fill:Math.min(.94,(sh.o.fill??.82)+.08),least:Math.max(42,Math.round((sh.o.least||60)*.86))}];
  }
  return null;
 };
 if(sec==='Motor · Hall'){
  const mCov=typeof phases!=='undefined'&&phases[3]?.[0]&&typeof coverForTerminal==='function'?coverForTerminal(phases[3][0]):'motor';
  const hCov=typeof halls!=='undefined'&&halls[4]?.[0]&&typeof coverForTerminal==='function'?coverForTerminal(halls[4][0]):'tb6';
  const hit=fromCover(termCamSide==='tb6'?hCov:mCov);
  if(hit)return hit;
 }
 const cid=focusCov||(focusT&&typeof coverForTerminal==='function'?coverForTerminal(focusT):null);
 const hitCov=fromCover(cid);
 if(hitCov)return hitCov;
 const list=(subItems&&subItems.length)?subItems:terminals.filter(t=>t.section===sec&&termActive(t));
 if(list.length){
  const firstCov=typeof coverForTerminal==='function'?list.map(t=>coverForTerminal(t)).find(Boolean):null;
  const hitFirst=fromCover(firstCov);
  if(hitFirst)return hitFirst;
  const sub=list.slice(0,8).map(t=>pinPos(t));
  const xs=sub.map(q=>q[0]),ys=sub.map(q=>q[1]),zs=sub.map(q=>q[2]);
  return [cornersOf(Math.min(...xs)-24,Math.max(...xs)+24,Math.min(...ys)-20,Math.max(...ys)+20,Math.min(...zs)-12,Math.max(...zs)+20),{yaw:0,tilt:.22,fill:.88,least:52}];
 }
 if(focusT){
  const [x,y,z]=pinPos(focusT);
  return [cornersOf(x-34,x+34,y-24,y+24,z-12,z+22),{yaw:0,tilt:.22,fill:.88,least:50}];
 }
 return fromCover('motor')||[cornersOf(495,600,900,1010,70,152),{yaw:0,tilt:.38,fill:.84,least:58}];
}
function cleanupTerminalsModal(){
 termSel=null;
 window._evTermPreview?.unmount?.();
 $('modal')?.querySelectorAll(':scope > .spread .tpHdrCtrl').forEach(n=>n.remove());
 $('modal')?.classList.remove('terminalModal');
 if(window._evCleanupModal===cleanupTerminalsModal)delete window._evCleanupModal;
}
function showTerminals(focusT,keepView){
 const modalEl=$('modal');
 if(!termModalBound&&modalEl){
  termModalBound=true;
  modalEl.addEventListener('close',()=>{if(window._evCleanupModal===cleanupTerminalsModal)cleanupTerminalsModal()});
  modalEl.addEventListener('cancel',e=>{
   const bd=$('tpPickerBd');
   if(modalEl.classList.contains('terminalModal')&&bd&&!bd.hidden){
    e.preventDefault();bd.hidden=true;$('secTrigger')?.setAttribute('aria-expanded','false');
   }
  });
  if(typeof EV_I18N==='object'&&EV_I18N?.onChange){
   EV_I18N.onChange(()=>{if(modalEl.open&&modalEl.classList.contains('terminalModal'))showTerminals(null,true)});
  }
 }
 const reuse=!!(modalEl?.open&&$('tpShell'));
 const scrollEl=$('tpScroll');
 const keepScroll=reuse&&scrollEl?scrollEl.scrollTop:null;
 const freshOpen=!modalEl?.open&&!keepView;
 closeSockets();
 const isAn=typeof ev==='object'&&ev?.specs?.brakeType==='analog';
 if(focusT&&!keepView){
  if(typeof phases!=='undefined'&&phases[3]?.includes(focusT)){selectedGroup='Motor · Hall';termCamSide='motor'}
  else if(typeof halls!=='undefined'&&halls[4]?.includes(focusT)){selectedGroup='Motor · Hall';termCamSide='tb6'}
  else selectedGroup=focusT.section;
  termSel=focusT;termSubFilter='all';termListMode='all';
  termFocusCov=typeof coverForTerminal==='function'?coverForTerminal(focusT):null;
 }else if(freshOpen){
  const def=defaultTermTarget();
  selectedGroup=def.sec;termCamSide=def.side;termFocusCov=def.cov;termSel=def.focus||null;termSubFilter='all';termListMode='all';
  if(def.focus)focusT=def.focus;
 }
 const activeSecs=new Set(['Covers','Motor · Hall',...terminals.filter(termActive).map(t=>t.section)]);
 if(!activeSecs.has(selectedGroup))selectedGroup=isAn?'TB5B · Brake':'Motor · Hall';
 const ko=window.EV_I18N?.getLang()==='ko',L=(k,e)=>ko?k:e;
 const meta=termSectionMeta(selectedGroup,ko);
 const label=t=>{const s=t.title.replace(/^(TB6 · )Hall \d /,'$1').replace(/^(TB5 · )Pedal \d /,'$1');return ko?s:s.replace(/^(TB7 · Hall [ABC]) Hall(?= \/)/,'$1')};
 const LOC_SVG='<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M9 2v2.4M9 13.6V16M2 9h2.4M13.6 9H16"/><circle cx="9" cy="9" r="4.8"/><circle cx="9" cy="9" r="1.4" fill="currentColor" stroke="none"/></svg>';
 const CHEV_SVG='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 7.5 6 4l3.5 3.5"/></svg>';
 const DROP_SVG='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>';
 const EXP_SVG='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 2.5h3.5V6M6 13.5H2.5V10M13.5 2.5 9.2 6.8M2.5 13.5l4.3-4.3"/></svg>';
 const SHR_SVG='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 2.5V6H3M9.5 13.5V10H13M6.5 6 2.5 2M9.5 10l4 4"/></svg>';

 // Determine primary cover, physical sub-groups, and filter state
 const uList=typeof phases!=='undefined'?phases[3]:[];
 const hBank=typeof halls!=='undefined'?halls[4]:[];
 const hSigs=hBank.length?[hBank[1],hBank[2],hBank[3]]:[];
 const mCov=uList.length&&typeof coverForTerminal==='function'?coverForTerminal(uList[0]):null;
 const hCov=hSigs.length&&typeof coverForTerminal==='function'?coverForTerminal(hSigs[0]):null;
 const listSec=selectedGroup!=='Motor · Hall'&&selectedGroup!=='Covers'?terminals.filter(t=>t.section===selectedGroup&&termActive(t)):[];
 const secGroups=listSec.length?termGroupItems(listSec,ko):[];
 if(termSubFilter!=='all'&&!secGroups.some(g=>g.key===termSubFilter))termSubFilter='all';
 const activeGrp=termSubFilter!=='all'?secGroups.find(g=>g.key===termSubFilter):null;
 const secCovers=typeof COVERS!=='undefined'?[...new Set(listSec.map(t=>coverForTerminal(t)).filter(id=>id&&!coverById[id]?.bare))]:[];
 // Clear stale selection if it does not belong to the active section
 if(termSel){
  const inSec=selectedGroup==='Motor · Hall'?(uList.includes(termSel)||hBank.includes(termSel)):listSec.includes(termSel);
  if(!inSec)termSel=null;
 }
 let activeCov=null,previewCov=null;
 if(selectedGroup==='Motor · Hall'){activeCov=previewCov=termCamSide==='tb6'?hCov:mCov}
 else if(selectedGroup==='Covers'){activeCov=previewCov=termFocusCov&&coverById[termFocusCov]?termFocusCov:mCov}
 else if(activeGrp){activeCov=activeGrp.realCov;previewCov=activeGrp.cov}
 else{
  activeCov=(termFocusCov&&secCovers.includes(termFocusCov))?termFocusCov:secCovers[0]||null;
  previewCov=termFocusCov||activeCov||secGroups[0]?.cov||null;
 }
 const activeCovOff=activeCov&&coverState.removed.has(activeCov);
 const activeCovTitle=activeCov&&coverById[activeCov]?trName(coverById[activeCov].title):'';
 const tpLeftHtml=selectedGroup==='Motor · Hall'
  ?`<div class="tpSeg"><button type="button" class="${termCamSide==='motor'?'on':''}${mCov&&coverState.removed.has(mCov)?' covOpen':''}" data-tpcam="motor"><i></i>${esc(L('모터 U·V·W','Motor U·V·W'))}</button><button type="button" class="${termCamSide==='tb6'?'on':''}${hCov&&coverState.removed.has(hCov)?' covOpen':''}" data-tpcam="tb6"><i></i>${esc(L('TB6 Hall','TB6 Hall'))}</button></div>`
  :secGroups.length>=2
   ?`<div class="tpSeg"><button type="button" class="${termSubFilter==='all'?'on':''}" data-tpgrp="all">${esc(L('전체','All'))}<em>${listSec.length}</em></button>${secGroups.map(g=>{
     const off=g.realCov&&coverState.removed.has(g.realCov);
     const mod=g.items.some(t=>wiring.open.has(t.id)||target(t)!==t);
     return `<button type="button" class="${termSubFilter===g.key?'on':''}${off?' covOpen':''}${mod?' hasMod':''}" data-tpgrp="${esc(g.key)}">${g.realCov?'<i></i>':''}${esc(g.label)}<em>${g.items.length}</em></button>`;
    }).join('')}</div>`
   :`<span class="tpName">${esc(activeCovTitle||meta.name)}</span>`;

 const modCount=listSec.filter(t=>wiring.open.has(t.id)||target(t)!==t).length;
 const openCovCount=listSec.filter(t=>{const c=coverForTerminal(t);return c&&!coverById[c]?.bare&&coverState.removed.has(c)}).length;
 if(termListMode==='changed'&&!modCount)termListMode='all';
 if(termListMode==='openCov'&&!openCovCount)termListMode='all';
 const showMini=modCount>0||openCovCount>0;
 const miniTotal=activeGrp?activeGrp.items.length:listSec.length;
 const miniBarHtml=showMini?`<div class="tpMiniBar" id="tpMiniBar">
  <button type="button" class="${termListMode==='all'?'on':''}" data-tpmode="all">${esc(L('모두 보기','All'))} <em>${miniTotal}</em></button>
  ${modCount?`<button type="button" class="${termListMode==='changed'?'on':''} has" data-tpmode="changed">${esc(L('변경됨','Changed'))} <em>${modCount}</em></button>`:''}
  ${openCovCount?`<button type="button" class="${termListMode==='openCov'?'on':''} ok" data-tpmode="openCov">${esc(L('커버 열림','Open covers'))} <em>${openCovCount}</em></button>`:''}
 </div>`:'';

 // Build shell once so <canvas id="tpCv"> stays mounted across every edit (zero flicker, smooth 60fps animation).
 if(!reuse){
  dialog('Terminals',`
   <div class="tpShell" id="tpShell">
    <input type="hidden" id="section" value="${esc(selectedGroup)}">
    <div class="tpStageCard${termPrevFolded?' isFolded':''}${termPrevTall?' isTall':''}" id="tpStageCard">
     <div class="tpStage" id="tpStage"><canvas id="tpCv"></canvas></div>
     <div class="tpBar" id="tpBar"></div>
    </div>
    <div id="tpMiniHost"></div>
    <div class="tpScroll" id="tpScroll">
     <div class="readout" id="readWire"></div>
     <div class="coverBar" id="coverBar"></div>
     <div class="termgrid" id="termgrid"></div>
    </div>
    <div class="tpPickerBd" id="tpPickerBd" hidden>
     <div class="tpPickerSheet" role="dialog" aria-label="${esc(L('단자대 선택','Select terminal section'))}">
      <div class="tpPickerHead"><b>${esc(L('단자대 선택','Select terminal group'))}</b><button type="button" id="tpPickerClose">${esc(L('닫기','Close'))}</button></div>
      <div class="tpPickerBody" id="tpPickerBody"></div>
     </div>
    </div>
   </div>`);
  window._evCleanupModal=cleanupTerminalsModal;
  // Mount unified header controls right inside #modal > .spread (matching Guide/Catalog modal header pattern).
  const spread=modalEl.querySelector(':scope > .spread'),closeBtn=spread?.querySelector(':scope > button');
  if(spread&&closeBtn){
   const hdr=document.createElement('div');hdr.className='tpHdrCtrl';
   hdr.innerHTML=`
    <button type="button" class="secTrigger" id="secTrigger" aria-haspopup="dialog" aria-expanded="false">
     <span class="stL"><span class="stCat" id="tpHdrCat"></span><span class="stSep">/</span><span class="stName" id="tpHdrName"></span></span>
     ${DROP_SVG}
    </button>
    <div class="tpActPod">
     <button type="button" id="restore"></button>
     <button type="button" id="pickPin"></button>
    </div>`;
   spread.insertBefore(hdr,closeBtn);
   $('restore').onclick=()=>{termSel=null;restore();showTerminals(null,true);window._evTermPreview?.nudge?.(65)};
   $('pickPin').onclick=()=>{showPins=true;$('modal').close();place();labStatus();warn('Open a cover and select a terminal · Done × to exit')};
   $('tpPickerClose').onclick=()=>{$('tpPickerBd').hidden=true;$('secTrigger')?.setAttribute('aria-expanded','false')};
   $('tpPickerBd').onclick=e=>{if(e.target.id==='tpPickerBd'){$('tpPickerBd').hidden=true;$('secTrigger')?.setAttribute('aria-expanded','false')}};
  }
 }

 // Update header labels & hidden section marker
 $('title').textContent=trUi('Terminals');
 const closeHdrBtn=modalEl.querySelector(':scope > .spread > button');
 if(closeHdrBtn)closeHdrBtn.textContent=L('닫기','Close');
 const secInp=$('section');if(secInp)secInp.value=selectedGroup;
 const hCat=$('tpHdrCat'),hName=$('tpHdrName'),hRes=$('restore'),hPick=$('pickPin');
 if(hCat)hCat.textContent=meta.cat;
 if(hName)hName.textContent=meta.name;
 if(hRes)hRes.textContent=L('배선 복원','Restore');
 if(hPick)hPick.textContent=L('3D 선택','Pick in 3D');

 // Bind section picker trigger with fresh active sections
 const openPicker=()=>{
  const bd=$('tpPickerBd'),pBody=$('tpPickerBody');if(!bd||!pBody)return;
  const secStats=id=>{
   if(id==='Motor · Hall'){
    const arr=[...uList,...hBank];
    const mod=arr.some(t=>wiring.open.has(t.id)||target(t)!==t);
    const covOpen=(mCov&&coverState.removed.has(mCov))||(hCov&&coverState.removed.has(hCov));
    return {mod,covOpen};
   }
   if(id==='Covers')return {mod:false,covOpen:coverState.removed.size>0};
   const ts=terminals.filter(t=>t.section===id&&termActive(t));
   const mod=ts.some(t=>wiring.open.has(t.id)||target(t)!==t);
   const covOpen=typeof coverForTerminal==='function'&&ts.some(t=>{const c=coverForTerminal(t);return c&&coverState.removed.has(c)});
   return {mod,covOpen};
  };
  pBody.innerHTML=TERM_CATS.map(g=>{
   const rows=g.items.filter(([id])=>activeSecs.has(id));
   if(!rows.length)return '';
   return `<div class="tpPGrp"><div class="tpPGrpLbl">${esc(ko?g.ko:g.en)}</div><div class="tpPGrid">${rows.map(([id,kN,eN,kS,eS])=>{
    const st=secStats(id);
    const tag=st.mod?`<span class="tpPTag">${esc(L('변경됨','Changed'))}</span>`:st.covOpen?`<span class="tpPTag ok">${esc(L('커버 열림','Open'))}</span>`:'';
    return `<button type="button" class="tpPItem${id===selectedGroup?' on':''}" data-picksec="${esc(id)}"><span class="tpPItemTxt"><strong>${esc(ko?kN:eN)}</strong><small>${esc(ko?kS:eS)}</small></span>${tag}</button>`;
   }).join('')}</div></div>`;
  }).join('');
  pBody.querySelectorAll('[data-picksec]').forEach(b=>b.onclick=()=>{
   selectedGroup=b.dataset.picksec;termSel=null;termFocusCov=null;termSubFilter='all';termListMode='all';
   if(selectedGroup==='Motor · Hall')termCamSide='motor';
   bd.hidden=true;$('secTrigger')?.setAttribute('aria-expanded','false');
   showTerminals(null,true);
  });
  bd.hidden=false;$('secTrigger')?.setAttribute('aria-expanded','true');
 };
 const trig=$('secTrigger');if(trig)trig.onclick=openPicker;

 // Update preview stage card & bar without destroying <canvas id="tpCv">
 const stageCard=$('tpStageCard'),tpBar=$('tpBar'),tpMiniHost=$('tpMiniHost');
 stageCard.classList.toggle('isFolded',termPrevFolded);
 stageCard.classList.toggle('isTall',termPrevTall);
 tpBar.innerHTML=`
  <div class="tpBarL">${tpLeftHtml}</div>
  <div class="tpBarR">
   ${activeCov?`<button type="button" class="tpCov${activeCovOff?' open':''}" id="tpCovBtn"><i></i><span>${esc(activeCovOff?L('커버 닫기','Close cover'):L('커버 열기','Open cover'))}</span></button>`:''}
   ${!termPrevFolded?`<button type="button" class="tpIcoBtn${termPrevTall?' on':''}" id="tpTallBtn" title="${esc(termPrevTall?L('기본 크기','Normal height'):L('크게 보기','Larger preview'))}" aria-label="${esc(termPrevTall?L('기본 크기','Normal height'):L('크게 보기','Larger preview'))}">${termPrevTall?SHR_SVG:EXP_SVG}</button>`:''}
   <button type="button" class="tpIcoBtn tpFold${termPrevFolded?' isFolded':''}" id="tpFoldBtn" title="${esc(termPrevFolded?L('미리보기 펼치기','Show 3D preview'):L('미리보기 접기','Hide 3D preview'))}" aria-label="${esc(L('미리보기 접기/펼치기','Toggle 3D preview'))}">${CHEV_SVG}</button>
  </div>`;
 tpMiniHost.innerHTML=miniBarHtml;

 const tpCv=$('tpCv');
 const buildHilite=(hoverSlot=null)=>{
  if(!termSel||!termActive(termSel))return null;
  const locked=typeof isCovered==='function'&&isCovered(termSel);
  const tSlots=locked?[]:termSlotsFor(termSel).map(e=>e.slot);
  return {wire:termSel,targets:tSlots,hover:hoverSlot};
 };
 const syncPreview=(snap=false)=>{
  if(termPrevFolded||!tpCv||!window._evTermPreview)return;
  const [pts,opts]=termPreviewPts(selectedGroup,termSel||focusT,previewCov,activeGrp?.items);
  if(snap)window._evTermPreview.mount(tpCv,pts,opts);
  else window._evTermPreview.aim(pts,opts,false);
  window._evTermPreview.hilite(buildHilite(null));
 };
 if(!termPrevFolded&&tpCv&&window._evTermPreview){
  if(!reuse)requestAnimationFrame(()=>syncPreview(true));
  else syncPreview(false);
 }else window._evTermPreview?.unmount?.();

 $('tpFoldBtn').onclick=()=>{
  termPrevFolded=!termPrevFolded;
  stageCard.classList.toggle('isFolded',termPrevFolded);
  if(termPrevFolded)window._evTermPreview?.unmount?.();
  showTerminals(null,true);
  if(!termPrevFolded)requestAnimationFrame(()=>syncPreview(true));
 };
 $('tpTallBtn')?.addEventListener('click',()=>{
  termPrevTall=!termPrevTall;
  stageCard.classList.toggle('isTall',termPrevTall);
  showTerminals(null,true);
  requestAnimationFrame(()=>syncPreview(false));
 });
 $('tpCovBtn')?.addEventListener('click',()=>{
  if(!activeCov)return;
  toggleCover(activeCov);
  showTerminals(null,true);
  window._evTermPreview?.nudge?.(60);
 });
 tpBar.querySelectorAll('[data-tpcam]').forEach(b=>b.onclick=()=>{
  termCamSide=b.dataset.tpcam;termSel=null;
  showTerminals(null,true);
 });
 tpBar.querySelectorAll('[data-tpgrp]').forEach(b=>b.onclick=()=>{
  const k=b.dataset.tpgrp;
  termSubFilter=k;termSel=null;
  const g=secGroups.find(x=>x.key===k);
  termFocusCov=g?.cov||null;
  showTerminals(null,true);
  if($('tpScroll'))$('tpScroll').scrollTop=0;
 });
 tpMiniHost.querySelectorAll('[data-tpmode]').forEach(b=>b.onclick=()=>{
  termListMode=b.dataset.tpmode;termSel=null;
  showTerminals(null,true);
 });

 // Shared Option-1 inline action drawer rendered immediately beneath the selected terminal row.
 const buildInlinePanel=t=>{
  const panel=document.createElement('div');panel.className='tpInline';
  const locked=typeof isCovered==='function'&&isCovered(t);
  const cid=typeof coverForTerminal==='function'?coverForTerminal(t):null;
  const nm=trName(slotName(t,t)||termName(t));
  if(locked&&cid&&coverById[cid]){
   const cTitle=trName(coverById[cid].title);
   panel.classList.add('isLocked');
   panel.innerHTML=`
    <div class="tpInRow">
     <span class="tpInNote">${esc(ko?cTitle+' 커버를 열어야 배선을 변경할 수 있습니다.':'Open '+cTitle+' cover to edit wiring.')}</span>
     <div class="tpInActs">
      <button type="button" class="tpBtn pri" data-act="openCov">${esc(L('커버 열기','Open cover'))}</button>
      <button type="button" class="tpBtn" data-act="loc">${LOC_SVG}<span>${esc(L('3D 위치','Locate'))}</span></button>
     </div>
    </div>`;
   panel.querySelector('[data-act="openCov"]').onclick=()=>{
    toggleCover(cid);
    showTerminals(null,true);
    window._evTermPreview?.nudge?.(60);
   };
   panel.querySelector('[data-act="loc"]').onclick=()=>locate(t);
   return panel;
  }
  const srcOpen=wiring.open.has(t.id),srcMoved=!srcOpen&&target(t)!==t;
  const slots=termSlotsFor(t);
  const chipLabel=s=>{
   const raw=trName(slotName(s,t)||s.title||'');
   return raw.replace(/^TB\d+[A-Z]?\s*·\s*/,'').replace(/^Motor\s*·\s*/,'').replace(/^모터\s*·\s*/,'');
  };
  const slotChips=slots.length>1?slots.map((entry,idx)=>{
   const s=entry.slot,isStack=entry.stack;
   const isCur=!srcOpen&&target(t)===s;
   const occ=typeof holderOf==='function'?holderOf(s):null;
   const isEmpty=!occ||occ.blank||wiring.open.has(occ.id);
   const modeTxt=isCur?L('현재','Here'):isStack?L('겹쳐 체결','+Stack'):isEmpty?(s.blank&&!s.id?.startsWith('twin')?L('예비','Spare'):L('빈 단자','Empty')):srcOpen?L('교체','Replace'):L('교환','Swap');
   const cls='tpSlotChip'+(isCur?' cur':isStack?' stack':isEmpty?' empty':'');
   return `<button type="button" class="${cls}" data-slot-idx="${idx}"${isCur?' disabled':''}><b>${esc(chipLabel(s))}</b><em>${esc(modeTxt)}</em></button>`;
  }).join(''):'';
  const curDesc=srcOpen?L('분리됨 · 아래 단자를 선택해 체결하세요','Disconnected · pick a terminal to connect')
   :srcMoved?(L('이동됨: ','Moved to ')+trName(slotName(target(t),t)))
   :L('정상 체결됨','Connected');
  const primaryAct=srcOpen
   ?`<button type="button" class="tpBtn pri" data-act="home">${esc(L('원위치 체결','Connect home'))}</button>`
   :`<button type="button" class="tpBtn warn" data-act="disc">${esc(L('분리','Disconnect'))}</button>`
    +(srcMoved?`<button type="button" class="tpBtn pri" data-act="home">${esc(L('원위치','Home'))}</button>`:'');
  panel.innerHTML=`
   <div class="tpInRow">
    <span class="tpInMeta"><b>${esc(nm)}</b><small>${esc(curDesc)}</small></span>
    <div class="tpInActs">
     ${primaryAct}
     <button type="button" class="tpBtn" data-act="loc" title="${esc(L('3D 보드에서 보기','Locate in 3D'))}">${LOC_SVG}<span>${esc(L('3D','3D'))}</span></button>
    </div>
   </div>
   ${slotChips?`<div class="tpInSlots"><span class="tpInSlotsLbl">${esc(L('연결 대상','Route to'))}</span><div class="tpSlotGrid">${slotChips}</div></div>`:''}`;
  panel.querySelector('[data-act="disc"]')?.addEventListener('click',()=>{
   if(toggleTerminal(t)){showTerminals(null,true);window._evTermPreview?.nudge?.(55)}
  });
  panel.querySelector('[data-act="home"]')?.addEventListener('click',()=>{
   if(termMoveWire(t,t)){showTerminals(null,true);window._evTermPreview?.nudge?.(65)}
  });
  panel.querySelector('[data-act="loc"]')?.addEventListener('click',()=>locate(t));
  panel.querySelectorAll('[data-slot-idx]').forEach(b=>{
   const dst=slots[+b.dataset.slotIdx]?.slot;
   b.onpointerenter=()=>{if(dst&&!b.disabled)window._evTermPreview?.hilite?.(buildHilite(dst))};
   b.onpointerleave=()=>{window._evTermPreview?.hilite?.(buildHilite(null))};
   b.onclick=()=>{
    if(dst&&termMoveWire(t,dst)){showTerminals(null,true);window._evTermPreview?.nudge?.(70)}
   };
  });
  return panel;
 };

 const grid=$('termgrid')||$('mhWrap'),bar=$('coverBar');
 if(selectedGroup==='Motor · Hall'&&typeof phases!=='undefined'&&typeof halls!=='undefined'){
  $('readWire').hidden=true;bar.hidden=true;grid.className='mhWrap';grid.id='mhWrap';
  const hPwr=[hBank[0],hBank[4]];
  const c=ev.circuit||{},d=ev.derived||{},m=ev.motor||{};
  const kLed=typeof kellyLedState==='function'?kellyLedState():{mode:d.controllerOn?'green':'off',code:null,sym:'',key:d.controllerOn?'ok':'off'};
  const uMap=uList.map(t=>wiring.open.has(t.id)?-1:uList.indexOf(target(t)));
  const hMap=hSigs.map(t=>wiring.open.has(t.id)?-1:hSigs.indexOf(target(t)));
  const uSeq=uMap.map((idx,i)=>idx<0?'–':idx===i?'UVW'[i]:'UVW'[idx]).join('·');
  const hSeq=c.hallOrder?String(c.hallOrder).split('').join('·'):hMap.map((idx,i)=>idx<0?'–':'ABC'[idx]).join('·');
  const openU=uMap.some(x=>x<0)||c.phases===false;
  const hFault=c.hallFault||(hMap.some(x=>x<0)||c.hall===false||kLed.key==='hall'?'sigOpen':'');
  const openH=!!hFault||kLed.key==='v5';
  const isCut=!!m.stallCutoff,isMis=!!(c.phaseHallMismatch||c.motorFault==='hold'||c.motorFault==='stall'),isOff=c.motorFault==='stutter'||c.motorFault==='judder',isRev=!!c.phaseReverse&&!openU&&!openH&&!isMis&&!isOff;
  const statusInfo=!d.controllerOn?[L('컨트롤러 꺼짐','Controller off'),L('차단기와 START를 켜면 정류 상태와 LED가 동작합니다.','Turn on the breaker and START to check commutation.'),'']
   :c.hallRevPol?[L('Hall 전원 역극성 (+5 V ↔ RTN) · 소손 위험','Hall power reversed (+5 V ↔ RTN) · Damage risk'),L('내부 5 V 레일 과전류 보호로 출력이 차단되었습니다. 즉시 +5 V와 RTN을 원복하세요.','5 V rail protection cut output. Restore +5 V and RTN immediately.'),'err']
   :c.hallPwrCross?[L('Hall 전원·신호 오결선','Hall power & signal crossed'),L('+5 V 또는 RTN이 신호 단자(HA·HB·HC)에 연결되어 무효 홀 코드가 감지되었습니다.','+5 V or RTN is swapped with a Hall signal pin, causing an invalid Hall state.'),'err']
   :hFault==='pwrOpen'?[L('Hall 전원 단선 (+5 V / RTN)','Hall power open (+5 V / RTN)'),L('홀 센서 전원이 끊겨 출력이 차단되었습니다(내부 풀업 111 고정).','Hall supply is open; controller blocks drive on invalid 111 state.'),'err']
   :openH?[L('Hall 신호 단선 (HA·HB·HC)','Hall signal open (HA·HB·HC)'),L('끊어진 홀 신호가 HIGH로 고정되어 출력이 차단되었습니다. TB6 배선을 확인하세요.','An open Hall signal floats HIGH, triggering Hall fault lockout.'),'err']
   :isCut?[L('기동 실패 보호 차단','Start-up fault · Output cut'),L('2.5초 내 회전을 감지하지 못해 출력을 차단했습니다. 스로틀을 0%로 내린 뒤 배선을 확인하세요.','Output cut after failing to start. Return throttle to 0% and check wiring.'),'err']
   :openU?[L('모터 상선 이상','Motor phase fault'),L('끊어지거나 단락된 상선(U·V·W)을 확인하세요.','Check for an open or shorted phase wire (U, V, W).'),'err']
   :isMis?[L('정류 불일치 · 과열 위험','Commutation mismatch · Overheat risk'),L('상선과 Hall이 어긋납니다. 원복하거나 대응 Hall 두 선을 함께 바꾸세요.','Phases and Hall disagree. Restore the wires or swap the matching Hall pair.'),'err']
   :isOff?[L('정류 위상 어긋남','Phase order offset'),L('상순이 120° 밀려 회전이 불규칙합니다. U·V·W와 Hall 순서를 맞추세요.','Phase order is shifted by 120°. Align U·V·W with the Hall order.'),'err']
   :isRev?[L('정상 · 배선 역회전','Normal · Wired reverse'),L('상선과 대응 Hall 두 선을 함께 바꿔 경고 없이 반대로 회전합니다.','Swapped phase and Hall pairs match cleanly in reverse.'),'rev']
   :[L('정상 · 정회전','Normal · Forward'),L('상선(U·V·W)과 Hall(A·B·C) 위상이 일치합니다.','Motor phases (U·V·W) and Hall sensors (A·B·C) match.'),'ok'];
  const ledCls=kLed.mode==='green'?'g':kLed.mode==='red'&&kLed.code?'r'+kLed.code[0]+kLed.code[1]:'';
  const seqMid=openU||openH||isMis||isOff?'✕':isRev?'⇄':'↔';
  const seqCls=openU||openH||isMis||isOff?'err':isRev?'rev':'ok';
  const ys=[26,78,130];
  let svgLines='';
  if(openU||openH){
   for(let i=0;i<3;i++){
    const brk=uMap[i]<0||hMap[i]<0;
    svgLines+=brk?`<path d="M0 ${ys[i]} H16 M36 ${ys[i]} H52" stroke="var(--mh-err)" stroke-opacity=".75" stroke-width="1.4" stroke-dasharray="3 3" fill="none"/><path d="M21 ${ys[i]-5} L25 ${ys[i]+5} M27 ${ys[i]-5} L31 ${ys[i]+5}" stroke="var(--mh-err)" stroke-width="1.4" stroke-linecap="round"/>`
     :`<path d="M0 ${ys[i]} H52" stroke="var(--mh-line2)" stroke-width="1.2" fill="none"/>`;
   }
  }else if(isMis||isOff){
   const crossed=[];
   for(let i=0;i<3;i++){
    const to=uMap[i]>=0&&uMap[i]<3?uMap[i]:i;
    const hTo=hMap[i]>=0&&hMap[i]<3?hMap[i]:i;
    const match=to===hTo;
    if(to!==i)crossed.push([i,to]);
    svgLines+=match?`<path d="M0 ${ys[i]} H52" stroke="var(--mh-line2)" stroke-width="1.2" fill="none"/>`
     :`<path d="M0 ${ys[i]} C20 ${ys[i]}, 32 ${ys[to===i?hTo:to]}, 52 ${ys[to===i?hTo:to]}" stroke="var(--mh-err)" stroke-opacity=".76" stroke-width="1.5" fill="none"/>`;
   }
   const cy=crossed.length>=2?(ys[crossed[0][0]]+ys[crossed[0][1]])/2:78;
   svgLines+=`<circle cx="26" cy="${cy}" r="7.5" fill="var(--mh-surf)" stroke="var(--mh-err)" stroke-width="1.3"/><path d="M23.2 ${cy-2.8} L28.8 ${cy+2.8} M28.8 ${cy-2.8} L23.2 ${cy+2.8}" stroke="var(--mh-err)" stroke-width="1.4" stroke-linecap="round"/>`;
  }else if(isRev){
   for(let i=0;i<3;i++){
    const sw=uMap[i]!==i||hMap[i]!==i;
    svgLines+=`<path d="M0 ${ys[i]} H52" stroke="${sw?'var(--mh-rev)':'var(--mh-ok)'}" stroke-opacity="${sw?.65:.45}" stroke-width="1.4" fill="none"/>`;
    if(!sw)svgLines+=`<circle cx="26" cy="${ys[i]}" r="2.2" fill="var(--mh-ok)"/>`;
   }
   const swIdx=[0,1,2].filter(i=>uMap[i]!==i||hMap[i]!==i);
   const cy=swIdx.length>=2?(ys[swIdx[0]]+ys[swIdx[1]])/2:52;
   svgLines+=`<path d="M22 ${cy-4} h8 m-2.5 -2.5 l2.5 2.5 -2.5 2.5 M30 ${cy+4} h-8 m2.5 -2.5 l-2.5 2.5 2.5 2.5" stroke="var(--mh-rev)" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  }else{
   for(let i=0;i<3;i++)svgLines+=`<path d="M0 ${ys[i]} H52" stroke="var(--mh-ok)" stroke-opacity=".5" stroke-width="1.4" fill="none"/><circle cx="26" cy="${ys[i]}" r="2.4" fill="var(--mh-ok)"/>`;
  }
  const rowEl=(t,side,wireCls,nameTxt,slotTxt)=>{
   const locked=typeof isCovered==='function'&&isCovered(t),st=stateOf(t),moved=target(t)!==t&&!wiring.open.has(t.id);
   const isOpenSelf=wiring.open.has(t.id),isSel=termSel===t;
   const destTxt=isOpenSelf?L('분리됨','Disconnected'):moved?'→ '+trName(slotName(target(t),t)):slotTxt;
   const stTxt=locked?L('커버','Cover'):st==='OK'?L('체결','OK'):st==='OPEN'?L('분리','Open'):isRev?L('역상','Rev'):L('교환','Swap');
   const stCls=locked?'':st==='OPEN'?'err':st==='OK'?(statusInfo[2]==='ok'?'ok':''):isRev?'rev':'err';
   const div=document.createElement('div');div.className='mhRow'+(locked?' locked':'')+(isSel?' isSel':'');
   div.innerHTML=`<button type="button" class="mhRowBtn" aria-expanded="${isSel}"><span class="mhLeft"><i class="mhDot ${wireCls}"></i><span class="mhTxt"><span class="mhName">${esc(nameTxt)}</span><span class="mhDest ${st==='OPEN'||(moved&&!isRev)?'err':moved?'chg':''}">${esc(destTxt)}</span></span></span><span class="mhRight"><span class="mhSt ${stCls}">${esc(stTxt)}</span><i class="tpChev">${DROP_SVG}</i></span></button>`;
   div.firstChild.onclick=()=>{
    termCamSide=side;
    termSel=(termSel===t)?null:t;
    showTerminals(null,true);
   };
   return div;
  };
  const selInPair=termSel&&(uList.includes(termSel)||hSigs.includes(termSel));
  const selInPwr=termSel&&hPwr.includes(termSel);
  grid.innerHTML=`
   <div class="mhStatus">
    <div class="mhStL">
     <div class="mhStLine">
      <i class="mhLed ${ledCls}" title="${esc(L('컨트롤러 상태 LED','Controller status LED'))}"></i>
      ${kLed.sym?`<span class="mhSym" title="${esc(L('컨트롤러 적색 LED 점멸 패턴','Controller red LED blink pattern'))}">${esc(kLed.sym)}</span>`:''}
      <span class="mhTitle">${esc(statusInfo[0])}</span>
     </div>
     <div class="mhSub">${esc(statusInfo[1])}</div>
    </div>
    <div class="mhSeq"><b>${esc(uSeq)}</b><i class="${seqCls}">${seqMid}</i><b>${esc(hSeq)}</b></div>
   </div>
   <div class="mhCard">
    <div class="mhHead"><span>${esc(L('모터 상선 · U·V·W','Motor phases · U·V·W'))}</span><span class="c">${esc(L('정류','Sync'))}</span><span class="r">${esc(L('Hall 센서 · TB6','Hall · TB6'))}</span></div>
    <div class="mhBody"><div class="mhCol" id="mhColU"></div><div class="mhBridge"><svg viewBox="0 0 52 156" width="52" height="156" aria-hidden="true">${svgLines}</svg></div><div class="mhCol" id="mhColH"></div></div>
    <div id="mhPairInline"></div>
    <div class="mhPwrSec">
     <div class="mhPwrHead"><span>${esc(L('Hall 전원 · TB6 (5선 전체 교환·분리 가능)','Hall power · TB6 (all 5 wires swappable)'))}</span><span class="mhHint">${esc(L('행을 눌러 배선 편집','Select any wire to edit'))}</span></div>
     <div class="mhPwrGrid" id="mhPwr"></div>
     <div id="mhPwrInline"></div>
    </div>
   </div>`;
  const colU=grid.querySelector('#mhColU'),colH=grid.querySelector('#mhColH'),pwr=grid.querySelector('#mhPwr');
  ['u','v','w'].forEach((wc,i)=>colU.append(rowEl(uList[i],'motor','w-'+wc,['U','V','W'][i],['U','V','W'][i]+' '+L('단자','slot'))));
  ['u','v','w'].forEach((wc,i)=>colH.append(rowEl(hSigs[i],'tb6','w-'+wc,['HA','HB','HC'][i],'TB6 · '+(i+2))));
  hPwr.forEach((pt,i)=>{
   const r=rowEl(pt,'tb6',i?'w-rtn':'w-5v',i?'Hall RTN':'Hall +5 V','TB6 · '+(i?5:1));
   if(c.hallRevPol&&target(pt)!==pt){
    const stEl=r.querySelector('.mhSt');if(stEl){stEl.textContent=L('역극성','Rev');stEl.className='mhSt err'}
   }
   pwr.append(r);
  });
  if(selInPair)grid.querySelector('#mhPairInline').append(buildInlinePanel(termSel));
  if(selInPwr)grid.querySelector('#mhPwrInline').append(buildInlinePanel(termSel));
  if(keepScroll!==null&&$('tpScroll'))$('tpScroll').scrollTop=keepScroll;
  labStatus();return;
 }
 if(selectedGroup==='Covers'&&typeof COVERS!=='undefined'){
  $('readWire').hidden=true;bar.hidden=false;grid.id='termgrid';grid.className='tpCardList';grid.innerHTML='';
  bar.innerHTML=`<button type="button" class="tpBtn" id="allOff">${esc(L('모두 열기','Open all'))}</button><button type="button" class="tpBtn" id="allOn">${esc(L('모두 닫기','Close all'))}</button>`;
  $('allOff').onclick=()=>{setAllCovers(true);showTerminals(null,true);window._evTermPreview?.nudge?.(60)};
  $('allOn').onclick=()=>{setAllCovers(false);showTerminals(null,true);window._evTermPreview?.nudge?.(60)};
  const card=document.createElement('section');card.className='tpCard';grid.append(card);
  const rowsWrap=document.createElement('div');rowsWrap.className='tpRows';card.append(rowsWrap);
  for(const c of COVERS){
   if(c.fixed||(isAn&&c.id==='limit'))continue;
   const off=coverState.removed.has(c.id);
   const row=document.createElement('div');row.className='tpRowWrap tpCovRowWrap';rowsWrap.append(row);
   row.innerHTML=`<button type="button" class="tpRowBtn"><span class="tpRowL"><i class="tpDot ${off?'ok':''}"></i><span class="tpRowTxt"><b>${esc(trName(c.title+' cover'))}</b></span></span><span class="tpRowR"><span class="tpSt ${off?'ok':''}">${esc(off?L('열림','Open'):L('닫힘','Closed'))}</span></span></button><button type="button" class="tpRowLoc" title="${esc(L('3D 위치로 이동','Locate in 3D'))}" aria-label="${esc(L('3D 위치로 이동','Locate in 3D'))}">${LOC_SVG}</button>`;
   row.firstChild.onclick=()=>{termFocusCov=c.id;toggleCover(c.id);showTerminals(null,true);window._evTermPreview?.nudge?.(60)};
   row.lastChild.onclick=()=>locateCover(c.id);
  }
  if(keepScroll!==null&&$('tpScroll'))$('tpScroll').scrollTop=keepScroll;
  labStatus();return;
 }
 // General terminal blocks: unified 1px surface cards matching Guide/Catalog/Settings theme + Option-1 inline drawers.
 $('readWire').hidden=selectedGroup!=='Connectors';bar.hidden=true;grid.id='termgrid';grid.innerHTML='';
 const filterMatch=t=>{
  if(termListMode==='changed')return wiring.open.has(t.id)||target(t)!==t;
  if(termListMode==='openCov'){const c=coverForTerminal(t);return !!(c&&!coverById[c]?.bare&&coverState.removed.has(c))}
  return true;
 };
 const visGroups=(activeGrp?[activeGrp]:secGroups).map(g=>({...g,items:g.items.filter(filterMatch)})).filter(g=>g.items.length);
 const useGrpLayout=secGroups.length>=2;
 grid.className='tpCardList';
 const rowFor=(t,parent,grpLabel)=>{
  const locked=typeof isCovered==='function'&&isCovered(t);
  const cid=typeof coverForTerminal==='function'?coverForTerminal(t):null;
  const st=stateOf(t),isOpenSelf=wiring.open.has(t.id),moved=!isOpenSelf&&target(t)!==t;
  const isSel=termSel===t;
  const shortLbl=raw=>{
   if(!raw)return raw;
   let s=raw;
   if(selectedGroup==='TB5B · Brake')s=s.replace(/^TB5B · Brake\s+/,'');
   else if(selectedGroup==='TB8'||selectedGroup==='TB12')s=s.replace(new RegExp('^'+selectedGroup+' · '),'');
   else if(selectedGroup==='PLC IN'||selectedGroup==='PLC OUT')s=s.replace(/^PLC · /,'');
   else if(selectedGroup==='Limit switch')s=s.replace(/^Limit switch · /,'');
   else if(useGrpLayout&&grpLabel){
    const escRe=grpLabel.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    const stripped=s.replace(new RegExp('^'+escRe+'\\s*·\\s*','i'),'');
    if(stripped&&stripped!==s)s=stripped;
   }
   return s;
  };
  const dispTxt=trName(shortLbl(label(t))).replace(useGrpLayout&&grpLabel?new RegExp('^'+grpLabel.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*·\\s*','i'):/(?!)/,'');
  const isPlug=/plug|xt90|pin \d/i.test(t.title||'');
  const subTxt=isOpenSelf?L('분리됨','Disconnected'):moved?'→ '+trName(shortLbl(label(target(t)))):locked?L('커버 닫힘','Cover closed'):'';
  const stTxt=locked?L('커버','Cover'):isOpenSelf?L('분리','Open'):moved?L('이동','Moved'):(isPlug?L('결합','Mated'):L('체결','OK'));
  const stCls=locked?'':isOpenSelf?'err':moved?'warn':'ok';
  const dotCls=isOpenSelf?'err':moved?'warn':locked?'':'ok';
  const wrap=document.createElement('div');
  wrap.className='tpRowWrap'+(locked?' isLocked':'')+(isSel?' isSel':'')+(t===focusT?' isFocus':'');
  wrap.innerHTML=`<button type="button" class="tpRowBtn" data-t="${t.id}" aria-expanded="${isSel}"><span class="tpRowL"><i class="tpDot ${dotCls}"></i><span class="tpRowTxt"><b>${esc(dispTxt)}</b>${subTxt?`<small class="${isOpenSelf?'err':moved?'warn':''}">${esc(subTxt)}</small>`:''}</span></span><span class="tpRowR"><span class="tpSt ${stCls}">${esc(stTxt)}</span><i class="tpChev">${DROP_SVG}</i></span></button>`;
  wrap.firstChild.onclick=()=>{
   if(cid)termFocusCov=cid;
   termSel=(termSel===t)?null:t;
   showTerminals(null,true);
  };
  if(isSel)wrap.append(buildInlinePanel(t));
  parent.append(wrap);
 };
 if(!visGroups.length){
  grid.innerHTML=`<div class="termEmpty">${esc(L('해당 조건의 단자가 없습니다.','No matching terminals.'))}</div>`;
 }else{
  for(const g of visGroups){
   const card=document.createElement('section');card.className='tpCard';grid.append(card);
   const showGrpCov=!!(g.realCov&&(!activeGrp||g.realCov!==activeCov));
   if(useGrpLayout||showGrpCov){
    const gOff=g.realCov&&coverState.removed.has(g.realCov);
    const head=document.createElement('div');head.className='tpCardHead';
    head.innerHTML=`<span class="termGrpL"><b>${esc(g.label)}</b><em>${g.items.length}</em></span>${showGrpCov?`<button type="button" class="termGrpCov${gOff?' open':''}" data-gcov="${esc(g.realCov)}"><i></i><span>${esc(gOff?L('커버 닫기','Close cover'):L('커버 열기','Open cover'))}</span></button>`:''}`;
    card.append(head);
    head.querySelector('[data-gcov]')?.addEventListener('click',()=>{
     termFocusCov=g.realCov;toggleCover(g.realCov);
     showTerminals(null,true);window._evTermPreview?.nudge?.(60);
    });
   }
   const rowsWrap=document.createElement('div');rowsWrap.className='tpRows';card.append(rowsWrap);
   for(const t of g.items)rowFor(t,rowsWrap,useGrpLayout?g.label:'');
  }
 }
 if(keepScroll!==null&&$('tpScroll'))$('tpScroll').scrollTop=keepScroll;
 else grid.querySelector('.isSel,.isFocus')?.scrollIntoView({block:'nearest'});
 labStatus()
}
function showFaults(){
 const fuseCovOff=typeof isCoverRemoved==='function'?isCoverRemoved('fuse'):true;
 const fA=wiring.fuseRating||50;
 const gm=typeof GUIDE_MEDIA==='object'&&GUIDE_MEDIA?GUIDE_MEDIA:{};
 const faultCards=[
  ['shortA','Short · TB2',gm.fault_tb2||''],
  ['shortB','Short · Fuse load',gm.fault_fuse||''],
  ['shortBat','Short · Battery',gm.fault_battery||'']
 ].map(([k,n,src])=>`<button class="choice fltCard ${wiring.fault===k?'bad':''}" id="${k}">${src?`<span class="fltImg"><img decoding="async" src="${src}" alt="${n}"></span>`:''}<span>${n}</span></button>`).join('');
 dialog('Fault Test',`<div class="readout" id="protection"></div><div class="fltVisGrid">${faultCards}</div><div class="choices"><button class="choice ${wiring.fault==='none'?'on':''}" id="none">Clear short</button></div><label>Load <b id="extra">+${wiring.load} A</b><input id="over" type="range" min="0" max="90" step="5" value="${wiring.load}"></label><div class="choices"><button class="choice coverBtn ${fuseCovOff?'off':''}" id="fuseCovBtn">Fuse cover <b>${fuseCovOff?'OPEN':'CLOSED'}</b></button><button class="choice" id="replaceFuse">Replace Fuse · ${fA} A (Breaker OFF)</button></div>`);
 for(const k of ['none','shortA','shortB','shortBat'])$(k).onclick=()=>{
  wiring.fault=k;if(k==='none')wiring.load=ev.specs?.shaftLoad==='dyno60'?45:ev.specs?.shaftLoad==='dyno45'?25:0;syncNet();protection(0);showFaults();dirty=true
 };
 $('over').oninput=e=>{wiring.load=+e.target.value;setText('extra','+'+wiring.load+' A')};
 $('fuseCovBtn').onclick=()=>{if(typeof toggleCover==='function'){toggleCover('fuse');showFaults()}};
 $('replaceFuse').onclick=()=>{
  if(typeof isCoverRemoved==='function'&&!isCoverRemoved('fuse')){guide('Remove the fuse cover first.');return}
  if(ev.hw.breakerA2)return;
  if(wiring.fuseOut){
   if(!toggleCartridge())return;
  }else if(wiring.blown){
   if(hardware.cartPhase||hardware.refit)return;
   paintCartridge(1);leaveSpentFuse();paintCartridge(0);
   wiring.blown=false;
  }
  wiring.fuseHeat=0;wiring.peak=0;changed();showFaults()
 };
 labStatus()
}
function setPeriod(n){ev.flasher.periodMs=clamp(Math.round(n/5)*5,300,1600);dirty=true;labStatus()}
function showRate(){
 dialog('Flasher',`<div class="readout" id="freq"></div><label>Period<input type="range" id="period" min="300" max="1600" value="${ev.flasher.periodMs}" step="5"></label><button class="choice" id="nominalRate">720 ms</button>`);
 $('period').oninput=e=>setPeriod(+e.target.value);
 $('nominalRate').onclick=()=>{setPeriod(720);$('period').value=720};labStatus()
}
function labStatus(){
 const w=wiring,c=ev.circuit;if(!c)return;
 const f=w.blown?'Fuse OPEN':w.trip?'Breaker TRIP':w.fault!=='none'?'SHORT':w.load?'+'+w.load+' A':'Fault Test';
 setText('faults',f);$('faults').classList.toggle('bad',f!=='Fault Test');
 const cov=typeof coverState!=='undefined'?coverState.removed.size:0;
 const movedIds=[...dest.keys()].filter(k=>!k.blank).map(k=>k.id),n=new Set([...w.open,...movedIds]).size+cov+(w.fuseOut?1:0);setText('terminals',showPins?'Done':'Terminals'+(n?' · '+n:''));$('terminals').classList.toggle('bad',n>0||showPins);
 if($('freq'))setText('freq',`${ev.flasher.periodMs} ms · ${(1000/ev.flasher.periodMs).toFixed(2)} Hz`);
 if($('readWire'))setText('readWire',`Hall ${c.hallOrder} ${sensorRead()} · Throttle ${ev.motor.throttleV.toFixed(2)} V\n${c.diag&&explain(c.diag,!!criticalKey())||(!c.source?'No battery':!c.ctrl?'24 V OFF':ev.derived.motorCanDrive?'Drive enabled':'Standby')} · ${w.open.size} open / ${[...dest.keys()].filter(k=>!k.blank).length} moved / ${cov} covers open${w.fuseOut?' / fuse open':''}`);
 if($('protection')){
  const fOff=typeof isCoverRemoved==='function'?isCoverRemoved('fuse'):true;
  setText('protection',`Breaker ${w.trip?'TRIP':ev.hw.breakerA2?'ON':'OFF'} · Fuse ${w.blown?'OPEN':'OK'} · Cover ${fOff?'OPEN':'CLOSED'}\n${w.amp.toFixed(1)} A · Peak ${w.peak.toFixed(1)} A`);
  $('replaceFuse').disabled=!w.blown||ev.hw.breakerA2||!fOff
 }
}
function nearestPin(x,y){
 let result=null,r=26;
 for(const t of terminals){
  if(t.fixed)continue;
  const [a,b,c]=pinPos(t),[u,v]=project(V(a,-b,c)),d=Math.hypot(x-u,y-v);
  if(d<r){result=t;r=d}
 }
 return result
}
$('terminals').onclick=()=>{wakeSound();if(showPins){showPins=false;selected=null;dirty=true;placeMarker();labStatus()}else showTerminals()};
$('faults').onclick=()=>{wakeSound();showFaults()};
