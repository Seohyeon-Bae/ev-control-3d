// Control boxes C1..C7 open the way the real PC502/PC503 enclosure does: the two diagonal lid
// screws come out, the metal retaining caps unscrew from the front, the lid lifts off, and the switch
// and lamp bodies follow with their wiring. Button, lever and lens stay on their body. Everything then hangs in order
// above the base like an exploded drawing, so the terminals can be reached. Closing runs backwards.
const BOX_TITLES=['Start box','Gear box','Switch box','Status box','Gear lamp box','Lighting box','Signal box'];
const BOX_LIFT={body:74,lid:138,cap:176,screw:214};
const BOX_STAGE={screw:[0,.5],cap:[.2,.68],lid:[.42,.86],body:[.55,1]};
const BOX_TIME=1.25,LIMIT_TIME=1.45;
const boxes=[];
BOXLIDS.forEach((d,i)=>{
 const [x0,y0,,x1,y1]=d.bounds;
 COVERS.push(coverById[d.bodyTag]={id:d.bodyTag,title:BOX_TITLES[i],parent:d.bodyTag,explode:true,box:[x0,x1,y0,y1,53,64],center:[(x0+x1)/2,(y0+y1)/2,64]});
 coverState.lift[d.bodyTag]=coverState.phase[d.bodyTag]=0
});
const boxStage=(u,k)=>{const [a,b]=BOX_STAGE[k];return clamp((u-a)/(b-a),0,1)};
const _glide=f=>f*f*f*(10-15*f+6*f*f);
// A threaded part: it winds up from rest and climbs with its own turning until the thread lets go, then it is carried
// on up while the spin dies away. Speed and spin are continuous throughout, and closing is the same path backwards.
function unscrew(f,thread,high,turns){
 const a=.5,T=turns*Math.PI*2;
 if(f<=a){const e=f*f/(a*a);return {z:thread*e,turn:T*e}}
 const d=1-a,s=(f-a)/d,v=2*thread/a*d,s2=s*s,s3=s2*s;
 return {z:thread*(1-3*s2+2*s3)+high*(3*s2-2*s3)+v*(s-2*s2+s3),turn:T+2*T/a*d*(1-(1-s)**3)/3}
}
function prepareBoxes(){
 prepareLimit();
 for(const d of BOXLIDS){
  const host=G[d.bodyTag],lid=G[d.lidTag],ops=operatorSet.filter(o=>o.anchor.bodyTag===d.bodyTag);
  if(!host||!lid)continue;
  host.add(lid);
  const b={id:d.bodyTag,host,lid,ops,screws:[],lift:{body:0,lid:0,cap:0,screw:0},cap:new T.Group(),body:new T.Group(),wires:[]};
  host.add(b.cap,b.body);
  for(const o of ops){b.body.add(o.fixed);b.body.add(o.moving);b.cap.add(o.front);boxNeck(b,o)}
  boxScrews(b,d);
  for(const m of lid.children)m.userData.coverId=d.bodyTag;
  for(const e of BOXENDS)if(e.lidTag===d.lidTag&&!b.wires.some(w=>w.tag===e.tag))b.wires.push({tag:e.tag,lid:d.lidTag,jumper:BOXENDS.filter(q=>q.tag===e.tag).length>1});
  for(const w of b.wires){boxOfWire.set(w.tag,b);for(const m of G[w.tag]?.children||[]){m.userData.rest??=m.geometry.attributes.position.array.slice();m.userData.flat=m.userData.rest.slice()}}
  boxGuides(b,d);boxTerminalScrews(b);
  coverById[d.bodyTag].mesh=lid;boxes.push(b)
 }
}
const boxOfWire=new Map();
const ctrlBox=id=>boxes.find(b=>b.id===id);
// The front ring screws onto this threaded neck; it only shows once the ring is off.
function boxNeck(b,o){
 const crp=o.model==='CRP-30',r=crp?14.9:14.55,ri=crp?14.3:12.8,h=crp?9:7,p=[new T.Vector2(ri,0),new T.Vector2(ri,h),new T.Vector2(r-.5,h)];
 for(let w=h-.6;w>.4;w-=1)p.push(new T.Vector2(r,w),new T.Vector2(r-.45,w-.5));
 p.push(new T.Vector2(r,0));
 const src=o.fixed.children.find(m=>m.userData.mat==='body');
 const m=new T.Mesh(new T.LatheGeometry(p.reverse(),64).rotateX(Math.PI/2),src.material);
 m.userData.mat='body';m.castShadow=m.receiveShadow=true;o.fixed.add(m);
 const e=catalog.find(q=>q[0]===src);catalog.push([m,e[1],e[2]])
}
function boxScrews(b,d){
 const [x0,y0,,x1,y1]=d.bounds,parts=_carve(b.lid,(mat,v)=>{
  if(!/steel/.test(mat))return null;
  const cx=(v[0][0]+v[1][0]+v[2][0])/3,cy=(v[0][1]+v[1][1]+v[2][1])/3;
  return cx<(x0+x1)/2?'a':'b'
 });
 for(const [k,c] of [['a',[x0+5.4,y0+5.4]],['b',[x1-5.4,y1-5.4]]]){
  if(!parts[k])continue;
  const g=new T.Group();g.position.set(c[0],-c[1],0);
  for(const m of parts[k]){m.position.set(-c[0],c[1],0);g.add(m)}
  // Shank and thread ridges, inside the corner boss while the lid is on.
  const p=[new T.Vector2(0,64.6)];for(let z=64.4;z>50.4;z-=.7)p.push(new T.Vector2(1.5,z),new T.Vector2(1.22,z-.35));p.push(new T.Vector2(.9,50),new T.Vector2(0,49.6));
  const src=parts[k][0],m=new T.Mesh(new T.LatheGeometry(p.reverse(),24).rotateX(Math.PI/2),src.material),e=catalog.find(q=>q[0]===src);
  m.userData.mat=src.userData.mat;m.castShadow=true;g.add(m);catalog.push([m,e[1],e[2]]);
  b.host.add(g);b.screws.push(g);
 }
}
function boxGuides(b,d){
 const mat=new T.LineDashedMaterial({color:0x31363b,dashSize:3.2,gapSize:2.2,transparent:true,opacity:0,depthWrite:false});
 b.guideMat=mat;b.guides=[];
 const line=(x,y,z0,z1)=>{
  const g=new T.BufferGeometry().setFromPoints([V(x,y,0),V(x,y,1)]),l=new T.LineSegments(g,mat);
  l.visible=false;b.host.add(l);b.guides.push({l,z0,z1})
 };
 for(const o of b.ops)line(o.anchor.hole[0],-o.anchor.hole[1],()=>71+b.lift.body,()=>64+b.lift.cap);
 for(const g of b.screws)line(g.position.x,g.position.y,()=>50,()=>50+b.lift.screw)
}
function paintBox(b,u){
 const L=b.lift,sc=unscrew(boxStage(u,'screw'),14.5,BOX_LIFT.screw,4),cp=unscrew(boxStage(u,'cap'),9,BOX_LIFT.cap,2);
 L.screw=sc.z;L.cap=cp.z;L.lid=BOX_LIFT.lid*_glide(boxStage(u,'lid'));L.body=BOX_LIFT.body*_glide(boxStage(u,'body'));
 b.lid.position.z=L.lid;b.cap.position.z=L.cap;b.body.position.z=L.body;
 for(const g of b.screws){g.position.z=L.screw;g.rotation.z=sc.turn}
 for(const o of b.ops)o.front.rotation.z=cp.turn;
 b.guideMat.opacity=.5*clamp((u-.05)/.25,0,1);
 for(const {l,z0,z1} of b.guides){
  l.visible=u>.02;const a=l.geometry.attributes.position;a.setZ(0,z0());a.setZ(1,Math.max(z0()+.01,z1()));a.needsUpdate=true;l.computeLineDistances();l.frustumCulled=false
 }
 if(b.wiresAt!==L.body){b.wiresAt=L.body;liftBoxWires(b)}
}
// Box wiring stays fixed at the gland and rises with the terminal it is clamped in. The free length is
// redrawn as one smooth curve that leaves both ends straight, with the round section carried along it.
function riseCurve(mesh,w){
 const attr=mesh.geometry.attributes.position,flat=mesh.userData.flat;
 const t=tubeInfo(mesh,mesh.userData.rest||flat);if(!t)return null;
 const {M,ringOf}=t,pts=Array.from({length:M},()=>V()),num=new Float32Array(M),rad=new Float32Array(attr.count*3);
 for(let i=0;i<attr.count;i++){const m=ringOf[i],o=3*i;pts[m].x+=flat[o];pts[m].y+=flat[o+1];pts[m].z+=flat[o+2];num[m]++}
 for(let m=0;m<M;m++)pts[m].multiplyScalar(1/Math.max(1,num[m]));
 for(let i=0;i<attr.count;i++){const c=pts[ringOf[i]],o=3*i;rad[o]=flat[o]-c.x;rad[o+1]=flat[o+1]-c.y;rad[o+2]=flat[o+2]-c.z}
 // Order the rings from the gland to the terminal.
 const d=BOXLIDS.find(q=>q.lidTag===w.lid).gland,g=V(d[0],-d[1],d[2]);
 const rev=pts[0].distanceToSquared(g)>pts[M-1].distanceToSquared(g),at=j=>pts[rev?M-1-j:j];
 const arc=new Float32Array(M);for(let j=1;j<M;j++)arc[j]=arc[j-1]+at(j).distanceTo(at(j-1));
 const len=arc[M-1],near=s=>{let j=0;while(j<M-1&&arc[j]<s)j++;return j};
 const j0=near(w.jumper?8.6:3),j1=Math.max(j0+4,near(len-8.6)),dir=(a,b)=>at(b).clone().sub(at(a)).normalize();
 const tan=pts.map((_,j)=>dir(Math.max(0,j-1),Math.min(M-1,j+1)));
 return {r:t.radius,M,ringOf,rad,rev,at,arc,j0,j1,T:tan[j0].clone(),S:tan[j1].clone(),tan}
}
// Solid outline of every switch and lamp in this box, in box coordinates, lids closed.
function boxSolids(b){
 if(b.solids)return b.solids;
 const inv=b.host.matrixWorld.clone(),q=new T.Box3(),lift=b.body.position.z;b.host.updateMatrixWorld(true);inv.copy(b.host.matrixWorld).invert();
 b.solids=b.ops.map(o=>{
  const all=new T.Box3();
  o.fixed.traverse(m=>{if(!m.isMesh||/steel|brass|lug/.test(m.userData.mat||'')||m.userData.part==='clamp')return;m.geometry.computeBoundingBox();q.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).applyMatrix4(inv);if(q.min.z-lift<138)all.union(q)});
  all.min.z-=lift;all.max.z-=lift;return all
 });
 return b.solids
}
// A conductor in an open box, as a band of points between two fixed ends: faired into the smoothest curve that stays
// outside all switch and lamp bodies and inside the case walls.
// Coarse to fine: the few wide steps settle the overall sweep, the many short ones the bends beside the sleeves.
function fairBand(b,way,r,up,jumper=false,others=[]){
 const N=way.length-1,t0=way[1].clone().sub(way[0]).normalize(),t1=way[N-1].clone().sub(way[N]).normalize();let pts=way;
 for(const [n,rounds] of [[14,260],[28,260],[WAY,320]]){
  pts=evenly(pts,n);const s=pts[1].distanceTo(pts[0]);
  pts[1].copy(pts[0]).addScaledVector(t0,Math.min(s,jumper?3:9));pts[n-1].copy(pts[n]).addScaledVector(t1,Math.min(s,3));
  fairLevel(b,pts,r,up,rounds,jumper,n===WAY?others:[])
 }
 return pts
}
// Push the points of one band clear of the conductors already placed in this box.
function clearOf(X,n,r,others,side){
 for(const o of others){
  const need=r+o.r+.25,O=o.flat,m=O.length;
  for(let i=6;i<3*(n-2);i+=3){
   const qx=X[i],qy=X[i+1],qz=X[i+2];let near=need*need,nx=0,ny=0,nz=0;
   for(let j=3;j<m;j+=3){
    const ax=O[j-3],ay=O[j-2],az=O[j-1];if(Math.abs(qz-az)>8||Math.abs(qx-ax)>8||Math.abs(qy-ay)>8)continue;
    const dx=O[j]-ax,dy=O[j+1]-ay,dz=O[j+2]-az,f=clamp(((qx-ax)*dx+(qy-ay)*dy+(qz-az)*dz)/(dx*dx+dy*dy+dz*dz||1),0,1),x=qx-ax-dx*f,y=qy-ay-dy*f,z=qz-az-dz*f,d=x*x+y*y+z*z;
    if(d<near){near=d;nx=x;ny=y;nz=z}
   }
   if(near<need*need){// Two leads leave one screw on top of each other: the way past is sideways, not up or down.
    const d=Math.sqrt(near);if(Math.abs(nx)<.6*need)nx+=side*.7*need;const k=Math.min(1.2,need-d)/Math.max(.05,Math.hypot(nx,ny,nz));X[i]+=nx*k;X[i+1]+=ny*k;X[i+2]+=nz*k}
  }
 }
}
const flatPts=pts=>{const X=new Float64Array(3*pts.length);pts.forEach((p,i)=>p.toArray(X,3*i));return X};
// Works on flat arrays: this runs hundreds of rounds for every conductor on every frame of an opening box.
function fairLevel(b,pts,r,up,rounds,jumper,others){
 const L0=BOXLIDS.find(q=>q.bodyTag===b.id).bounds,side=(Math.sign((L0[0]+L0[3])/2-pts.at(-1).x)||1)*(jumper?-1:1);
 const L=L0,N=pts.length-1,P=pts[0],Q=pts[N],X=flatPts(pts),D=new Float64Array(3*pts.length),solids=boxSolids(b),K=6*solids.length,B=new Float64Array(K);
 solids.forEach((c,i)=>B.set([c.min.x,c.max.x,c.min.y,c.max.y,c.min.z+up,c.max.z+up],6*i));
 const Px=P.x,Py=P.y,x0=Math.min(L[0]+9.5+r,Px,Q.x),x1=Math.max(L[3]-9.5-r,Px,Q.x),yTop=-(L[1]+13+r),yLow=-(L[4]-13-r);
 const pushBox=(X,i,gap)=>{
  for(let c=0;c<K;c+=6){
   const lx=X[i]-B[c]+gap;if(lx<=0)continue;const hx=B[c+1]+gap-X[i];if(hx<=0)continue;
   const ly=X[i+1]-B[c+2]+gap;if(ly<=0)continue;const hy=B[c+3]+gap-X[i+1];if(hy<=0)continue;
   const lz=X[i+2]-B[c+4]+gap;if(lz<=0||B[c+5]+gap-X[i+2]<=0)continue;
   const m=Math.min(lx,hx,ly,hy,lz);
   if(m===lz)X[i+2]-=lz;else if(m===ly)X[i+1]-=ly;else if(m===hy)X[i+1]+=hy;else if(m===lx)X[i]-=lx;else X[i]+=hx
  }
 };
 const M=new Float64Array(3),out=finalPass=>{
  for(let i=2;i<N;i++){
   const o=3*i;pushBox(X,o,r+(finalPass?0.55:Math.min(.9,.25+.13*(jumper?Math.min(i,N-i):N-i))));
   if(X[o+2]<66){X[o]=clamp(X[o],x0,x1);X[o+1]=clamp(X[o+1],yLow,Math.max(yTop,i<pts.length/8?Py:-1e9));if(X[o+2]<4)X[o+2]=4}
  }
  if(!finalPass)return;
  for(let pass=0;pass<3;pass++){
   for(let i=2;i<N-1;i++){
    const o=3*i,mx=M[0]=(X[o]+X[o+3])*.5,my=M[1]=(X[o+1]+X[o+4])*.5,mz=M[2]=(X[o+2]+X[o+5])*.5;
    pushBox(M,0,r+0.55);
    const dx=M[0]-mx,dy=M[1]-my,dz=M[2]-mz;
    if(dx||dy||dz){X[o]+=dx;X[o+1]+=dy;X[o+2]+=dz;X[o+3]+=dx;X[o+4]+=dy;X[o+5]+=dz}
   }
   for(let i=2;i<N;i++)pushBox(X,3*i,r+0.55)
  }
 };
 const end=3*(N-1),near=others.map(o=>({r:o.r,flat:flatPts(o.pts)}));
 for(let it=0;it<rounds;it++){
  for(let i=6;i<end;i++)D[i]=-.058*(X[i-6]-4*X[i-3]+6*X[i]-4*X[i+3]+X[i+6])+.012*(X[i-3]+X[i+3]-2*X[i]);
  for(let i=6;i<end;i++)X[i]+=D[i];
  if(near.length&&(it>rounds-150&&it%3===0||it>rounds-16))clearOf(X,pts.length,r,near,side);
  if(it%2||it>rounds-20)out(false)
 }
 out(true);
 pts.forEach((p,i)=>p.fromArray(X,3*i));
 return pts
}
const WAY=64;
function evenly(way,n){
 const acc=[0],pts=[];for(let i=1;i<way.length;i++)acc.push(acc[i-1]+way[i].distanceTo(way[i-1]));
 for(let i=0,k=1;i<=n;i++){const g=acc.at(-1)*i/n;while(k<way.length-1&&acc[k]<g)k++;pts.push(way[k-1].clone().lerp(way[k],(g-acc[k-1])/Math.max(1e-6,acc[k]-acc[k-1])))}
 return pts
}
// Gland to raised terminal: the last stretch keeps the shape it has at the terminal, the rest passes under the bodies.
function wayRound(b,c,up,others){
 const {at,arc,j0,j1,T:T0,r}=c,P=at(j0),end=[];
 for(let j=j1;j>j0+2;j--){const q=at(j);if(end.length>3&&(q.z<16||arc[j1]-arc[j]>64))break;end.unshift(V(q.x,q.y,q.z+up))}
 const pts=evenly([P.clone(),P.clone().addScaledVector(T0,18),...end],WAY);
 pts[1].copy(P).addScaledVector(T0,pts[1].distanceTo(P));
 return fairBand(b,pts,r,up,false,others)
}
// computeVertexNormals on the flat arrays, to the same bits.
function vertexNormals(g){
 const a=g.attributes.position.array,t=g.index?.array,nr=g.attributes.normal;if(!t||!nr){g.computeVertexNormals();return}
 const n=nr.array;n.fill(0);
 for(let i=0;i<t.length;i+=3){
  const A=3*t[i],B=3*t[i+1],C=3*t[i+2],bx=a[B],by=a[B+1],bz=a[B+2],ux=a[C]-bx,uy=a[C+1]-by,uz=a[C+2]-bz,vx=a[A]-bx,vy=a[A+1]-by,vz=a[A+2]-bz,x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
  n[A]+=x;n[A+1]+=y;n[A+2]+=z;n[B]+=x;n[B+1]+=y;n[B+2]+=z;n[C]+=x;n[C+1]+=y;n[C+2]+=z
 }
 for(let i=0;i<n.length;i+=3){const x=n[i],y=n[i+1],z=n[i+2],s=1/(Math.sqrt(x*x+y*y+z*z)||1);n[i]=x*s;n[i+1]=y*s;n[i+2]=z*s}
 nr.needsUpdate=true
}
const jumperBand=(b,{at,j0,j1,r},placed,up)=>fairBand(b,evenly(Array.from({length:j1-j0+1},(_,i)=>at(j0+i).clone()),WAY),r,0,true,placed.map(o=>({...o,pts:o.pts.map(c=>V(c.x,c.y,c.z-up))})));
// What the first opening of a box works out once and keeps, one conductor at a time for prepareFirstUse().
function boxWireJobs(b){
 const placed=[];
 return b.wires.filter(w=>w.jumper).concat(b.wires.filter(w=>!w.jumper)).flatMap(w=>(G[w.tag]?.children||[]).filter(m=>/^cable/.test(m.userData.mat||'')).map(m=>()=>{
  if(coverState.phase[b.id])return;
  const c=m.userData.rise??=riseCurve(m,w);if(c&&w.jumper)placed.push({pts:c.band??=jumperBand(b,c,placed,0),r:c.r})
 }))
}
// The free wires of a box, solved beforehand at LEVELS heights of its body while nothing else goes on. A box that is opening
// or closing runs through them; at rest, open, the shape is worked out in full as ever.
const LEVELS=16;
function levelJobs(b){
 const L=b.levels={at:Array.from({length:LEVELS+1},()=>new Map()),done:0,need:0},jobs=[];
 for(let k=0;k<=LEVELS;k++){
  const up=BOX_LIFT.body*k/LEVELS||.02,placed=[];
  for(const w of [...b.wires].sort((a,c)=>!!c.jumper-!!a.jumper))for(const mesh of G[w.tag]?.children||[]){
   if(!/^cable/.test(mesh.userData.mat||''))continue;
   L.need++;jobs.push(()=>{
    if(b.levels!==L)return;
    const c=mesh.userData.rise??=riseCurve(mesh,w);L.done++;if(!c)return;
    const q=w.jumper?(c.band??=jumperBand(b,c,placed,up)).map(p=>V(p.x,p.y,p.z+up)):wayRound(b,c,up,placed);
    placed.push({pts:q,r:c.r});if(!w.jumper)L.at[k].set(mesh,q)
   })
  }
 }
 return jobs
}
// A few pieces between two frames, the box somebody has chosen first. A wire moved in a box makes its levels due again.
let levelTimer=0;
function levelsAgain(b,wait=700){
 if(!BOXLIDS.some(q=>q.bodyTag===b.id))return; // the limit switch has no lid of this kind
 b.levels=null;b.levelTodo=null;b.levelsDue=performance.now()+wait;levelTimer||=setTimeout(levelTurn,wait+30)}
function levelTurn(){
 levelTimer=0;const now=performance.now(),mine=b=>op&&DEVICES[op]?.covers.includes(b.id)?0:1;
 for(const b of boxes)if(b.levelsDue&&b.levelsDue<=now&&!lead){b.levelsDue=0;b.levelTodo=levelJobs(b)}
 const todo=boxes.filter(b=>b.levelTodo?.length).sort((a,b)=>mine(a)-mine(b));
 if(todo.length&&!flight&&!document.hidden){const t=performance.now();do todo[0].levelTodo.shift()();while(todo[0].levelTodo.length&&performance.now()-t<2.5)}
 if(todo.length||boxes.some(b=>b.levelsDue))levelTimer=setTimeout(levelTurn,todo.length?20:200)
}
function levelWay(b,mesh,up){
 const L=b.levels;if(!L||L.done<L.need||up<=.02||up>=BOX_LIFT.body-1e-6)return null;
 const f=up/BOX_LIFT.body*LEVELS,k=Math.floor(f);
 const A=L.at[k].get(mesh),B=L.at[k+1].get(mesh);if(!A||!B)return null;
 return A.map((p,i)=>p.clone().lerp(B[i],f-k))
}
function liftBoxWires(b,only){
 const p=b.host.position,up=b.lift.body,tmp=V(),placed=[];
 for(const w of [...b.wires].sort((a,c)=>!!c.jumper-!!a.jumper)){
  if(only&&!only.has(w.tag)){for(const m of G[w.tag]?.children||[])if(m.userData.rise?.now)placed.push(m.userData.rise.now);continue}
  for(const mesh of G[w.tag]?.children||[]){
   const attr=mesh.geometry.attributes.position,a=attr.array,flat=mesh.userData.flat??=a.slice();
   const curve=/^cable/.test(mesh.userData.mat||'')&&up>.01&&(mesh.userData.rise??=riseCurve(mesh,w));
   if(!curve)for(let i=0;i<a.length;i+=3){a[i]=flat[i]+p.x;a[i+1]=flat[i+1]+p.y;a[i+2]=flat[i+2]+up+p.z}
   else{
    const {M,ringOf,rad,rev,at,arc,j0,j1,tan}=curve;
    // Even spacing along the curve, blended in over the first part of the lift so nothing jumps.
    const n=WAY,s=[0],q=w.jumper?(curve.band??=jumperBand(b,curve,placed,up)).map(c=>V(c.x,c.y,c.z+up)):!only&&levelWay(b,mesh,up)||wayRound(b,curve,up,placed);
    placed.push(curve.now={pts:q,r:curve.r});for(let i=1;i<=n;i++)s.push(s[i-1]+q[i].distanceTo(q[i-1]));
    const mix=w.jumper?1:_hand(clamp(up/40,0,1)),pos=[],mid=arc[j1]-arc[j0];
    for(let j=0,k=1;j<M;j++){
     const c=at(j).clone();
     if(j>=j1||w.jumper&&j<=j0)c.z+=up;
     else if(j>j0){
      const f=(arc[j]-arc[j0])/mid,g=f*s[n];while(k<n&&s[k]<g)k++;
      tmp.lerpVectors(q[k-1],q[k],(g-s[k-1])/Math.max(1e-6,s[k]-s[k-1]));
      c.z+=up*f*f*(3-2*f);c.lerp(tmp,mix)
     }
     pos.push(c)
    }
    const Qs=pos.map((_,j)=>quatBetween(tan[j],tmp.subVectors(pos[Math.min(M-1,j+1)],pos[Math.max(0,j-1)]).normalize(),new T.Quaternion()));
    for(let i=0;i<attr.count;i++){
     const m=ringOf[i],j=rev?M-1-m:m,o=3*i;
     tmp.set(rad[o],rad[o+1],rad[o+2]).applyQuaternion(Qs[j]).add(pos[j]);a[o]=tmp.x+p.x;a[o+1]=tmp.y+p.y;a[o+2]=tmp.z+p.z
    }
   }
   attr.needsUpdate=true;
   // A box carried about takes its wires along as they are: only a new shape needs new normals.
   const u=mesh.userData;if(u.liftUp!==up||u.liftFlat!==flat){u.liftUp=up;u.liftFlat=flat;vertexNormals(mesh.geometry)}
   mesh.geometry.computeBoundingSphere();
   if(mesh.userData.pool)copyWire(mesh)
  }
 }
}
let boxView=null;
function openBoxView(id){
 if(!boxView)boxView={view,focus:focus.clone(),yaw,tilt,mm:H/px};camOwn=false;homeDue='';
 framedRow='';flyShot(openShot(id))
}
function closeBoxView(){
 if(!boxView||boxes.some(b=>coverState.removed.has(b.id)))return;
 const v=boxView;boxView=null;if(!camOwn&&!homeShot)flyTo(v.view,v.focus,zoomLimit(viewHeight(v.view)/v.mm,v.view),v.yaw,v.tilt)
}
// While a box is open only its own devices are named.
function openBoxHas(a){return boxes.some(b=>coverState.removed.has(b.id)&&(a.parent===b.id||b.ops.some(o=>o.tag===a.k)))}

// Each terminal screw, washer and saddle clamp on the back of a switch or lamp backs off on its own.
const boxScrewList=[];
function boxTerminalScrews(b){
 const at=V(),box=new T.Box3();
 for(const o of b.ops){
  const list=operatorTerminals(o.anchor).map(q=>({q,parts:[],c:V(...q.local),ax:V(...q.axis).normalize(),u:0}));
  for(const m of o.fixed.children){
   if(m.userData.mat!=='steel')continue;
   m.geometry.computeBoundingBox();m.geometry.boundingBox.getCenter(at);
   const s=list.reduce((x,y)=>x.c.distanceTo(at)<y.c.distanceTo(at)?x:y);if(s.c.distanceTo(at)>6)continue;
   s.parts.push({m,spin:m.userData.part!=='clamp'})
  }
  for(const s of list){s.dev=o.tag;s.box=b.id;boxScrewList.push(s)}
 }
}
const BOX_SCREW_OUT=2,_bq=new T.Quaternion(),_bv=V();
function boxScrewGroup(s){
 if(s.g!==undefined)return s.g;
 // The fork's clamp face is the one shared point between the wiring data and the switch model.
 const w=s.q.anchorCoords;let best=null,d=7;
 for(const g of screws){const t=g.slots[0];if(t.box!==s.box)continue;const e=Math.hypot(t.at[0]-w[0],t.at[1]-w[1]);if(e<d){d=e;best=g}}
 return s.g=best
}
function stepBoxScrews(dt){
 // Which screws have a lead on the move or taken off: one pass over the leads for all of them.
 const now=performance.now(),busy=new Set();
 for(const t of terminals){
  const g=target(t)?.screw;if(!g)continue;
  if(g._parts===undefined)isClamped(t); // looks up the parts of the screw the first time a lead is seen on it
  if(wiring.open.has(t.id)){if(t.inner)busy.add(g);continue}
  const a=leadAnim.get(t.id+'|'+t.refs[0]?.tag);if(a&&now<a.t0+a.dur+60&&isClamped(t))busy.add(g)
 }
 for(const s of boxScrewList){
  const g=boxScrewGroup(s);if(!g)continue;
  const want=g===aimScrew||(g._hold||0)>now||busy.has(g)?1:0;
  if(s.u===want)continue;
  s.u=_toward(s.u,want,dt/.26);const u=_hand(s.u);
  for(const {m,spin} of s.parts){
   _bq.setFromAxisAngle(s.ax,spin?-u*Math.PI*4:0);
   m.quaternion.copy(_bq);_bv.copy(s.c).applyQuaternion(_bq);m.position.copy(s.c).sub(_bv).addScaledVector(s.ax,u*BOX_SCREW_OUT)
  }
  dirty=renderer.shadowMap.needsUpdate=true
 }
}

// HY-M904 limit switch. The lever tail hangs in front of the cover, so the M5 clamp screw is slackened and the lever
// is swung a quarter turn first. Then the two cover screws, the die-cast cover and the transparent protection cover
// come off in that order and hang beside the body, which leaves terminals 1 to 4 open to the front.
const LIMIT_STAGE={turn:[0,.32],screw:[.22,.6],cover:[.46,.84],guard:[.62,1]};
const LIMIT_AWAY={screw:[52,92],cover:[52,58],guard:[52,30]};
let limitSwitch=null;
function prepareLimit(){
 const host=G.limit;if(!host||!G.limitCover)return;
 const at=t=>{const g=new T.Group();host.add(g);const q=G[t];q.position.set(0,0,0);g.add(q);return g};
 const b={id:'limit',host,ops:[],screws:[],lift:{body:0},wires:[],turn:0};
 b.cover=at('limitCover');b.guard=at('limitGuard');
 // Each screw turns about its own axis, so it hangs from a pivot there, with its thread below the head.
 for(const [t,y] of [['limitScrewA',946.9],['limitScrewB',1005.5]]){
  const g=new T.Group();g.position.set(1041,-y,0);host.add(g);G[t].position.set(-1041,y,0);g.add(G[t]);
  const src=G[t].children[0],m=new T.Mesh(threadedShank(1.95,12.5,.7).translate(0,0,24.9-6.25),src.material),e=catalog.find(q=>q[0]===src);
  m.userData.mat=src.userData.mat;m.castShadow=true;g.add(m);if(e)catalog.push([m,e[1],e[2]]);b.screws.push(g)
 }
 if(G.limitPinch){const p=new T.Group();G.brake.add(p);p.position.set(0,0,0);G[ 'limitPinch'].position.sub(G.brake.position);p.add(G.limitPinch);b.pinch=p}
 for(const m of [...b.cover.children[0].children,...b.guard.children[0].children,...b.screws.flatMap(g=>g.children.flatMap(q=>q.isMesh?[q]:q.children))])m.userData.coverId='limit';
 for(const t of terminals)if(t.section==='Limit switch')for(const r of t.refs){
  b.wires.push({tag:r.tag,jumper:true});boxOfWire.set(r.tag,b);
  for(const m of G[r.tag]?.children||[]){m.userData.rest??=m.geometry.attributes.position.array.slice();m.userData.flat=m.userData.rest.slice()}
 }
 b.pick=new T.Group();coverById.limit.mesh=b.cover;boxes.push(b);limitSwitch=b;
 const mat=new T.LineDashedMaterial({color:0x31363b,dashSize:2.4,gapSize:1.8,transparent:true,opacity:0,depthWrite:false});b.guideMat=mat;
 b.guides=b.screws.map(()=>{const l=new T.LineSegments(new T.BufferGeometry().setFromPoints([V(),V(0,0,1)]),mat);l.visible=false;l.frustumCulled=false;host.add(l);return l})
}
function paintLimit(u){
 const b=limitSwitch;if(!b)return;
 const s=k=>{const [a,c]=LIMIT_STAGE[k];return clamp((u-a)/(c-a),0,1)};
 // The clamp screw backs out two turns, then the lever swings; on closing the order reverses by itself.
 const t=s('turn'),slack=_hand(clamp(t/.35,0,1)),swing=_hand(clamp((t-.3)/.7,0,1));
 const was=b.turn;b.turn=-swing*Math.PI/2;G.brake.rotation.z+=b.turn-was;
 if(b.pinch)b.pinch.position.x=slack*2.6;
 // Straight up off the body first, then sideways.
 const place=(g,k)=>{const f=s(k),[dx,dz]=LIMIT_AWAY[k],up=k==='screw'?unscrew(clamp(f/.8,0,1),12.5,dz,4).z/dz:_glide(clamp(f/.7,0,1)),side=_glide(clamp((f-.4)/.6,0,1));g.position.x=(g.userData.x0??=g.position.x)+dx*side;g.position.z=dz*up;return up};
 for(const g of b.screws){place(g,'screw');g.rotation.z=unscrew(clamp(s('screw')/.8,0,1),12.5,LIMIT_AWAY.screw[1],4).turn}
 place(b.cover,'cover');place(b.guard,'guard');
 const o=.5*clamp((u-.8)/.2,0,1);b.guideMat.opacity=o;
 b.guides.forEach((l,i)=>{l.visible=o>.01;const g=b.screws[i],a=l.geometry.attributes.position;a.setXYZ(0,g.position.x,g.position.y,b.guard.position.z+21);a.setXYZ(1,g.position.x,g.position.y,g.position.z+12);a.needsUpdate=true;l.computeLineDistances()})
}
