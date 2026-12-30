// Rigid motion of mounted actuators. Fixed screws and rails are constrained to their support.
const bodies={box0:[470,295,80,150],box1:[572,311,80,200],box2:[674,311,80,200],box3:[828,295,80,150],box4:[930,311,80,200],box5:[1032,311,80,200],box6:[1134,295,80,150],motor:[547,1010,132,210],foot:[934,965,57,175],limit:[1041,982,44,106],rail:[803,103,788,38],bat1:[48,-312,90,366],bat2:[153,-312,90,366]};
const children={box0:['start'],box1:['D','N','R'],box2:['turn','light','hazard'],box3:['Lpower','Lstart'],box4:['Ld','Ln','Lr'],box5:['Lbrake','Llamp','LrevLight'],box6:['Lleft','Lright'],motor:['shaft'],foot:['pedal','link'],limit:['brake'],rail:['railCover'],bat1:[],bat2:[]};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),motion={},cables=[],springs={};
let springMoved=false,footMoved=false,lastDialPeriod=805;
function spring(k,goal,dt,speed,zeta=.89){
 let u=springs[k]??={x:0,v:0};
 // Exact underdamped step. Identical response for long frames and subframes.
 const w=speed*Math.sqrt(1-zeta*zeta),a=speed*zeta,e=Math.exp(-a*dt);
 const c=Math.cos(w*dt),b=Math.sin(w*dt)/w,x=u.x-goal;
 u.x=goal+e*(x*c+(u.v+a*x)*b);
 u.v=e*(u.v*c-(a*u.v+speed*speed*x)*b);
 if(Math.abs(u.x-goal)<.0003&&Math.abs(u.v)<.03){u.x=goal;u.v=0}else if(k==='pedal')footDirty=footShadow=footMoved=true;else{dirty=true;springMoved=true}
 return u.x
}
// The lever always points at the bolt under the footplate: bolt (y,z) from the heel axis at rest, lever axis (869,36).
function linkAngle(press){
 const dy=91.1,dz=53.5,c=Math.cos(press),s=Math.sin(press),y=dy*c+dz*s,z=dz*c-dy*s;
 return Math.atan2(91.1-84,53.5-30)-Math.atan2(y-84,z-30)
}
function prepareBodies(){
 for(const k in bodies){
  if(!G[k]){delete bodies[k];continue}
  motion[k]={pos:V(),vel:V(),target:V(),held:false,lift:0,rise:0};
  for(const child of children[k])if(G[child])G[k].add(G[child]);
  const bb=new T.Box3().setFromObject(G[k]);solidOf[k]=[bb.min.x,bb.max.x,bb.min.y,bb.max.y,bb.max.z];
 }
 for(const [name,arr] of Object.entries(FLEX)){
  const rest=arr.map(q=>V(...q)),lens=rest.slice(1).map((p,i)=>p.distanceTo(rest[i])),length=lens.reduce((a,b)=>a+b);
  const restTan=rest.map((_,j)=>{
   const a=rest[Math.max(0,j-1)],b=rest[Math.min(32,j+1)],t=b.clone().sub(a);
   return t.lengthSq()>1e-10?t.normalize():V(0,1,0)
  });
  const meshes=G[name].children.map(mesh=>{
   let attr=mesh.geometry.attributes.position,raw=attr.array.slice(),weights=[];
   for(let i=0;i<attr.count;i++){
    let p=V().fromBufferAttribute(attr,i),min=Infinity,b=0,u=0;
    for(let j=0;j<32;j++){
     let v=rest[j+1].clone().sub(rest[j]),f=clamp(p.clone().sub(rest[j]).dot(v)/v.lengthSq(),0,1);
     let dist=v.multiplyScalar(f).add(rest[j]).distanceToSquared(p);
     if(dist<min){min=dist;b=j;u=f}
    }
    weights.push([b,u])
   }
   mesh.frustumCulled=false;
   const hw=/^(lug|copper|ice|vinyl|shrink|bullet|legend|ink)(\.|$)/.test(mesh.userData.mat||'');
   return {attr,raw,weights,mesh,hw}
  });
  const fixed=LOCKS[name],reach=lens.slice(fixed).reduce((a,b)=>a+b,0);
  cables.push({r:cableR(name),fixed,reach,span:rest[32].clone().sub(rest[fixed]),key:name.split('.')[1],rest,restTan,lens,length,meshes})
 }
 const core=cables.filter(c=>c.key==='motor'&&c.r>7);if(core.length===3)for(const c of core)c.bundle=core[1];
 for(const c of cables)ropeSetup(c);
 for(const c of core.length===3?[core[1]]:[])c.tails=core.filter(o=>o!==c).map(o=>{
  let len=0;for(let j=c.mouth;j<32;j++)len+=o.lens[j];
  o.rad.fill(2.6);return {end:o.rest[32],max:Math.max(o.rest[c.mouth].distanceTo(o.rest[32]),.92*len)}
 });
}
const _cR0=V(),_cP0=V(),_cRad=V(),_cTmp=V(),_cQ=new T.Quaternion();
function _cableQuat(a,b,out){
 const dot=a.dot(b);
 if(dot>0.999999)return out.identity();
 if(dot<-0.999999){
  _cTmp.set(0,0,1).cross(a);
  if(_cTmp.lengthSq()<1e-6)_cTmp.set(1,0,0).cross(a);
  return out.setFromAxisAngle(_cTmp.normalize(),Math.PI)
 }
 return out.setFromUnitVectors(a,b)
}
// Catmull-Rom through the knots.
function through(P,j,u,lo,out){
 const a=P[Math.max(lo,j-1)],b=P[j],c=P[j+1],d=P[Math.min(P.length-1,j+2)],u2=u*u,u3=u2*u;
 const ka=(-u3+2*u2-u)/2,kb=(3*u3-5*u2+2)/2,kc=(-3*u3+4*u2+u)/2,kd=(u3-u2)/2;
 return out.set(a.x*ka+b.x*kb+c.x*kc+d.x*kd,a.y*ka+b.y*kb+c.y*kc+d.y*kd,a.z*ka+b.z*kb+c.z*kc+d.z*kd)
}
// Shape of a flexible cable whose free end has moved by delta: an elastic strand of fixed length, clamped in
// direction at both ends. Heading and pitch along the strand are the laid-out ones plus a few long waves with
// the least bending that reaches the new end, so a shortened gap makes wide bows and never a row of folds.
const MODES=5;
function cableCurve(c,delta){
 const {rest,lens,fixed,reach}=c,N=32,n=N-fixed;
 if(delta.lengthSq()<=.001)c.now=null;
 if(!c.ph){
  c.ph=[];c.pt=[];c.sn=[];let s=0;
  for(let j=0;j<n;j++){
   const v=rest[fixed+j+1].clone().sub(rest[fixed+j]),h=Math.hypot(v.x,v.y);let a=Math.atan2(v.y,v.x);
   if(j){const q=c.ph[j-1];if(h<.08*v.length())a=q;a+=2*Math.PI*Math.round((q-a)/(2*Math.PI))}
   c.ph.push(a);c.pt.push(Math.atan2(v.z,h));
   const u=(s+lens[fixed+j]/2)/reach;c.sn.push([...Array(MODES)].map((_,k)=>Math.sin((k+1)*Math.PI*u)));c.sn[j].u=u;s+=lens[fixed+j]
  }
  c.low=Math.min(...rest.map(p=>p.z))
 }
 const K=MODES,w=c.now?.w||new Float64Array(2*K),J=[0,1,2].map(()=>new Float64Array(2*K)),ang=[],A=rest[fixed],full=rest[N].clone().sub(A);
 const cost=Float64Array.from({length:2*K},(_,k)=>(k%K+1)**2*(k<K?1:40));
 // Go on from the shape of the last frame, so a cable never flips from one bow to another.
 const from=c.now?.d||V(),way=delta.clone().sub(from),far=way.length(),pace=Math.max(6,far/40),steps=Math.max(1,Math.ceil(far/pace)),M=new T.Matrix3(),r=V(),goal=V();
 const here=V(),pose=()=>{const keep=1/(1+(here.length()/reach/.3)**2);for(let j=0;j<n;j++){
  const u=c.sn[j].u,q=c.sn[j];let a=c.ph[j]*keep+(c.ph[0]+(c.ph[n-1]-c.ph[0])*u)*(1-keep),b=c.pt[j]*keep+(c.pt[0]+(c.pt[n-1]-c.pt[0])*u)*(1-keep);
  for(let k=0;k<K;k++){a+=w[k]*q[k];b+=w[K+k]*q[k]}ang[j]=[a,b]}};
 for(let st=1;st<=steps;st++){
  const f=st===steps?1:st*pace/far;here.copy(from).addScaledVector(way,f);goal.copy(full).add(here);
  for(let it=0;it<(st===steps?9:3);it++){
   pose();r.copy(goal);for(const row of J)row.fill(0);
   for(let j=0;j<n;j++){
    const [a,b]=ang[j],L=lens[fixed+j],ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),q=c.sn[j];
    r.x-=L*cb*ca;r.y-=L*cb*sa;r.z-=L*sb;
    for(let k=0;k<K;k++){const g=L*q[k];J[0][k]-=g*cb*sa;J[1][k]+=g*cb*ca;J[0][K+k]-=g*sb*ca;J[1][K+k]-=g*sb*sa;J[2][K+k]+=g*cb}
   }
   if(st===steps&&it>3&&r.lengthSq()<1e-4)break;
   // Least bending: wave k costs k squared. Spare length lies down sideways, it does not stand up on edge.
   const m=[],pull=[0,0,0];
   for(let i=0;i<3;i++){for(let k=0;k<2*K;k++)pull[i]+=J[i][k]*w[k];for(let l=0;l<3;l++){let v=i===l?reach*reach*2e-5:0;for(let k=0;k<2*K;k++)v+=J[i][k]*J[l][k]/cost[k];m.push(v)}}
   M.set(...m).invert();const reachTo=r.clone().applyMatrix3(M),keepAt=V(...pull).applyMatrix3(M);
   // Two parts: what brings the end to its place, and easing toward the least bent shape. The easing is slow,
   // a set amount per millimetre travelled, so the strand settles instead of snapping over.
   let big=0,loose=0;const fix=new Float64Array(2*K),ease=new Float64Array(2*K);
   for(let k=0;k<2*K;k++){const g=v=>(J[0][k]*v.x+J[1][k]*v.y+J[2][k]*v.z)/cost[k];fix[k]=g(reachTo);ease[k]=g(keepAt)-w[k];big=Math.max(big,Math.abs(fix[k]));loose=Math.max(loose,Math.abs(ease[k]))}
   const lim=Math.min(1,.45/Math.max(1e-9,big)),soft=it<2?Math.min(1,.006*Math.min(pace,far)/Math.max(1e-9,loose)):0;
   for(let k=0;k<2*K;k++)w[k]+=fix[k]*lim+ease[k]*soft;
   // Close to taut a full step overshoots: halve it until the end really comes nearer.
   const was=r.length();let part=lim;
   for(let h=0;h<5;h++){
    pose();let X=goal.x,Y=goal.y,Z=goal.z;for(let j=0;j<n;j++){const [a,b]=ang[j],L=lens[fixed+j],q=L*Math.cos(b);X-=q*Math.cos(a);Y-=q*Math.sin(a);Z-=L*Math.sin(b)}
    if(Math.hypot(X,Y,Z)<=was+.02)break;
    part/=2;for(let k=0;k<2*K;k++)w[k]-=fix[k]*part
   }
  }
 }
 pose();c.now={d:delta.clone(),w};
 const pts=rest.map(p=>p.clone()),p=A.clone();
 for(let j=0;j<n;j++){const [a,b]=ang[j],L=lens[fixed+j];p.x+=L*Math.cos(b)*Math.cos(a);p.y+=L*Math.cos(b)*Math.sin(a);p.z+=L*Math.sin(b);pts[fixed+j+1].copy(p)}
 // What is left when the strand is drawn taut against its clamped ends is spread over its whole length.
 const end=rest[N].clone().add(delta),err=end.clone().sub(p);c.miss=err.length();for(let j=1;j<=n;j++)pts[fixed+j].addScaledVector(err,j/n);
 const low=Math.min(c.low,end.z);for(let j=1;j<n;j++){const q=pts[fixed+j],u=q.z-low;if(u<3)q.z=low+(u>-3?(u+3)*(u+3)/12:0)}
 return pts
}
// ---- Nothing passes through anything else while a part is moved ----
// Parts are rigid: they stop at a face and slide along it (slide). Cables give way: a cable that meets a part goes round it or
// over it, one that meets another cable is laid over it. The push spreads along the strand by its bending stiffness, so
// the cable moves aside in one bow. If a cable has nowhere left to go, the part it hangs on stops (moveBodies).
const solidOf={}; // real outline of each part as built [x0,x1,y0,y1,top], world axes; bodies[] is only the footprint that walls stop
const STANDING=[[180,262.5,360,525,-12,0],[191,928,382,520,-12,0],[430,740,27,40,-12,19],[430,845,45,40,-12,19]]; // plywood boards, TB5, TB6
const cableR=n=>/^flex\.motor\.(27|28|29)$/.test(n)?7.05:/^flex\.motor/.test(n)?3.25:/^flex\.foot/.test(n)?2.75:/^flex\.limit/.test(n)?1.35:1;
function obstacles(own){
 const out=STANDING.map(([x,y,w,h,z0,z1])=>({x0:x-w/2,x1:x+w/2,y0:-y-h/2,y1:-y+h/2,z0,z1}));
 for(const k in bodies){const p=motion[k].pos,[x0,x1,y0,y1,top]=solidOf[k];out.push({k,x0:x0+p.x,x1:x1+p.x,y0:y0+p.y,y1:y1+p.y,z0:-12,z1:top+p.z})}
 return out
}
const _inBox=(p,b,r)=>p.x>b.x0-r&&p.x<b.x1+r&&p.y>b.y0-r&&p.y<b.y1+r&&p.z<b.z1+r&&p.z>b.z0-r;
// Where two cables cross as laid out, the one on top stays on top.
function laidOver(c,o){
 c.over??=new Map();if(c.over.has(o))return c.over.get(o);
 let best=1e9,s=1;for(let i=0;i<=32;i+=1)for(let j=0;j<=32;j++){const d=Math.hypot(c.rest[i].x-o.rest[j].x,c.rest[i].y-o.rest[j].y);if(d<best){best=d;s=c.rest[i].z>=o.rest[j].z?1:-1}}
 if(best>14)s=1;c.over.set(o,s);return s
}
const _sA=V(),_sB=V(),_sC=V(),_sD=V(),_sE=V(),_sU=V(),_sW=V();
// Closest points of two segments: fractions along each.
function segNear(a,b,p,q){
 _sU.subVectors(b,a);_sW.subVectors(q,p);_sD.subVectors(a,p);
 const A=_sU.dot(_sU)+1e-9,E=_sW.dot(_sW)+1e-9,F=_sW.dot(_sD),C=_sU.dot(_sD),B=_sU.dot(_sW),den=A*E-B*B;
 let s=den>1e-6?clamp((B*F-C*E)/den,0,1):0,t=clamp((B*s+F)/E,0,1);s=clamp((B*t-C)/A,0,1);
 return [s,t,den/(A*E)]
}
// ---- Cables as ropes ----
// Every flexible cable keeps its shape from frame to frame. Its ends move a few millimetres at a time and the strand
// is relaxed between them: no segment grows, no bend gets tighter than it may, nothing enters a solid, and two
// cables that meet share the correction by their stiffness. Because it moves from where it was, it slides round
// things or rides over them and never jumps through. The part stops only when no way is left: the length is used up.
const EI_TABLE=[[1.15,220],[1.6,745],[2.65,376],[3.6,1100],[99,5900]]; // N mm2, as in clearance.py
const stiff=r=>EI_TABLE.find(e=>r<=e[0])[1];
const NK=33,STEP=3.5;
let simStats={ms:0,steps:0};
const _segPoint=(a,b,p)=>{const u=b.clone().sub(a),t=clamp(p.clone().sub(a).dot(u)/(u.lengthSq()||1),0,1);return u.multiplyScalar(t).add(a).distanceTo(p)};
function ropeSetup(c){
 const R=c.rad=new Float64Array(NK),P=c.P=new Float64Array(3*NK),L=c.len=new Float64Array(NK-1);
 c.rest.forEach((p,j)=>P.set([p.x,p.y,p.z],3*j));
 for(let j=0;j<32;j++)L[j]=c.lens[j];
 R.fill(c.r);
 // the centre cable of the motor is the sheath as far as its mouth, one core beyond it
 if(c.bundle===c){const m=c.rest.findIndex((p,j)=>cables.some(o=>o!==c&&o.bundle===c&&o.rest.slice(1).every((q,n)=>_segPoint(o.rest[n],q,p)>7))&&j>8);c.mouth=m<0?24:m;for(let j=c.mouth+1;j<NK;j++)R[j]=2.6}
 c.EI=stiff(c.r);c.total=0;for(let j=c.fixed;j<32;j++)c.total+=L[j];
 // closest the two neighbours of a knot may come: a radius of four cable radii, or the bend it was built with
 c.chord=new Float64Array(NK);
 for(let j=1;j<32;j++){const s=L[j-1]+L[j],Rm=4*R[j],arc=2*Rm*Math.sin(Math.min(s/(2*Rm),Math.PI/2));c.chord[j]=Math.min(arc,c.rest[j-1].distanceTo(c.rest[j+1]))}
 c.pinA=Math.max(c.fixed,1); // knots 0 and 1: the lead keeps the direction it leaves its terminal in
 c.pinB=c.bundle&&c.bundle!==c?NK:31;
 c.nrm=new Float32Array(3*NK);c.x=null;c.prevGoal=null;c.s0=V();c.s1=V();c.home=new Map();c.touch=new Map();
}
// Offsets of the two ends from where they were built.
function endsOf(c){
 const p=motion[c.key].pos,R=onRail(c)&&motion.rail?motion.rail.pos:null;
 return [R?R:_zero,p]
}
const _zero=V();
function goalOf(c,s0,s1){
 const d=_cTmp.subVectors(s1,s0).clone(),g=new Float64Array(3*NK);
 const pts=d.lengthSq()<=.001?c.rest:cableCurve(c,d);
 for(let j=0;j<NK;j++){g[3*j]=pts[j].x+s0.x;g[3*j+1]=pts[j].y+s0.y;g[3*j+2]=pts[j].z+s0.z}
 return g
}
function wake(c){
 if(c.x)return;
 const [s0,s1]=endsOf(c);
 c.x=goalOf(c,s0,s1);c.prevGoal=c.x.slice();c.s0.copy(s0);c.s1.copy(s1)
}
// Which knots of a cable belong inside an outline: plugged in there as it was built.
function exemptOf(c,b){
 const key=b.k??b.x0+'/'+b.y0;let m=c.home.get(key);
 if(!m){
  const q=b.k?motion[b.k].pos:_zero,w={x0:b.x0-q.x,x1:b.x1-q.x,y0:b.y0-q.y,y1:b.y1-q.y,z0:b.z0,z1:b.z1-q.z};
  const inside=c.rest.map(p=>_inBox(p,w,c.r));
  m=inside.map((v,j)=>v||b.k===c.key&&(!!inside[j-1]||!!inside[j+1]));c.home.set(key,m)
 }
 return m
}
// The face of its own part that a lead leaves through, as built.
function exitOf(c,b){
 if(c.exit!==undefined)return c.exit;
 const q=motion[b.k].pos,m=exemptOf(c,b);let j=31;while(j>0&&m[j])j--;
 const p=c.rest[j],d=[b.x0-q.x-p.x,p.x-(b.x1-q.x),b.y0-q.y-p.y,p.y-(b.y1-q.y),p.z-(b.z1-q.z)];
 return c.exit=d.indexOf(Math.max(...d))
}
// Segments that already touch as built (a gland, a slot, a sheath) are left to that part.
function shares(c,o,i,j){
 let m=c.touch.get(o);if(!m)c.touch.set(o,m=new Map());const key=i*64+j;let v=m.get(key);
 if(v===undefined){
  const [s,t]=segNear(c.rest[i],c.rest[i+1],o.rest[j],o.rest[j+1]);
  m.set(key,v=_sC.lerpVectors(c.rest[i],c.rest[i+1],s).distanceTo(_sE.lerpVectors(o.rest[j],o.rest[j+1],t))<.85*(c.r+o.r))
 }
 return v
}
// Closest points of two segments given as flat arrays. Result in _near: fractions and the vector from b to a.
const _near=new Float64Array(5);
function near3(X,i,Y,j){
 const ax=X[i],ay=X[i+1],az=X[i+2],ux=X[i+3]-ax,uy=X[i+4]-ay,uz=X[i+5]-az,bx=Y[j],by=Y[j+1],bz=Y[j+2],wx=Y[j+3]-bx,wy=Y[j+4]-by,wz=Y[j+5]-bz,dx=ax-bx,dy=ay-by,dz=az-bz;
 const A=ux*ux+uy*uy+uz*uz+1e-9,E=wx*wx+wy*wy+wz*wz+1e-9,F=wx*dx+wy*dy+wz*dz,C=ux*dx+uy*dy+uz*dz,B=ux*wx+uy*wy+uz*wz,D=A*E-B*B;
 let s=D>1e-6?(B*F-C*E)/D:0;s=s<0?0:s>1?1:s;let t=(B*s+F)/E;t=t<0?0:t>1?1:t;s=(B*t-C)/A;s=s<0?0:s>1?1:s;
 _near[0]=s;_near[1]=t;_near[2]=dx+ux*s-wx*t;_near[3]=dy+uy*s-wy*t;_near[4]=dz+uz*s-wz*t;
 return Math.sqrt(_near[2]*_near[2]+_near[3]*_near[3]+_near[4]*_near[4])
}
const moveKnot=(c,j,x,y,z)=>{if(j>c.pinA&&j<c.pinB){c.x[3*j]+=x;c.x[3*j+1]+=y;c.x[3*j+2]+=z}};
// No segment may stretch. The strand is one chain, so all its segments are solved together (a tridiagonal system):
// correcting them one at a time never settles while a face is pushing on the strand.
const _nx=new Float64Array(96),_dg=new Float64Array(32),_up=new Float64Array(32),_rhs=new Float64Array(32),_sn=new Float64Array(96);
// a knot resting on a face moves along it, not into it
function weighKnot(N,k,o,a,end){if(k<=a||k>=end)return 0;const n=3*k,f=N[n]*_nx[o]+N[n+1]*_nx[o+1]+N[n+2]*_nx[o+2];return 1-f*f}
function lengths(c){
 const X=c.x,a=c.pinA,N=c.nrm,end=c.pinB,free=j=>j>a&&j<end;
 for(let pass=0;pass<2;pass++){
  let off=false;
  for(let j=a;j<32;j++){
   const o=3*j,dx=X[o+3]-X[o],dy=X[o+4]-X[o+1],dz=X[o+5]-X[o+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-9,max=c.len[j]*1.001,min=c.len[j]*.97;
   _nx[o]=dx/d;_nx[o+1]=dy/d;_nx[o+2]=dz/d;
   const on=(d>max||d<min)&&(free(j)||free(j+1));
   _dg[j]=on?weighKnot(N,j,o,a,end)+weighKnot(N,j+1,o,a,end)+.12:1;_rhs[j]=on?d-(d>max?c.len[j]:min):0;_up[j]=on?1:0;if(on)off=true
  }
  if(!off)return;
  // couplings between neighbouring segments through the knot they share
  for(let j=a;j<31;j++){
   const o=3*j,n=o+3;let u=0;
   if(_up[j]&&_up[j+1]&&free(j+1)){
    u=_nx[o]*_nx[o+3]+_nx[o+1]*_nx[o+4]+_nx[o+2]*_nx[o+5];
    u=-(u-(N[n]*_nx[o]+N[n+1]*_nx[o+1]+N[n+2]*_nx[o+2])*(N[n]*_nx[o+3]+N[n+1]*_nx[o+4]+N[n+2]*_nx[o+5]))
   }
   _up[j]=u
  }
  _up[31]=0;
  for(let j=a+1;j<32;j++){const m=_up[j-1]/_dg[j-1];_dg[j]-=m*_up[j-1];_rhs[j]-=m*_rhs[j-1]}
  _rhs[31]/=_dg[31];for(let j=30;j>=a;j--)_rhs[j]=(_rhs[j]-_up[j]*_rhs[j+1])/_dg[j];
  for(let j=a+1;j<c.pinB&&j<NK;j++){
   const o=3*j,p=o-3,l=j<32?_rhs[j]:0,m=_rhs[j-1];
   let x=(j<32?l*_nx[o]:0)-m*_nx[p],y=(j<32?l*_nx[o+1]:0)-m*_nx[p+1],z=(j<32?l*_nx[o+2]:0)-m*_nx[p+2];
   const into=x*N[o]+y*N[o+1]+z*N[o+2];if(into<0){x-=into*N[o];y-=into*N[o+1];z-=into*N[o+2]}
   const h=Math.sqrt(x*x+y*y+z*z);if(h>3){x*=3/h;y*=3/h;z*=3/h}
   X[o]+=x;X[o+1]+=y;X[o+2]+=z
  }
 }
}
function leash(c){
 if(!c.tails)return;
 const m=3*c.mouth,X=c.x;
 for(const {end,max} of c.tails){
  const dx=end.x+c.s1.x-X[m],dy=end.y+c.s1.y-X[m+1],dz=end.z+c.s1.z-X[m+2],d=Math.hypot(dx,dy,dz);
  if(d>max){const f=(d-max)/d;X[m]+=dx*f;X[m+1]+=dy*f;X[m+2]+=dz*f}
 }
}
// The sheath leaves its mouth toward the terminal studs: as built, turned by as much as the studs have swung round it.
function aimMouth(c){
 const m=c.mouth,X=c.x,o=3*m,E=c.tails.reduce((v,t)=>v.add(t.end),V()).multiplyScalar(1/c.tails.length);
 const was=E.clone().sub(c.rest[m]).normalize(),now=E.add(c.s1).sub(_sA.set(X[o],X[o+1],X[o+2])).normalize();
 const dir=c.rest[m].clone().sub(c.rest[m-2]).normalize().applyQuaternion(_cableQuat(was,now,new T.Quaternion()));
 let back=0;
 for(let j=m-1;j>=m-2;j--){
  back+=c.len[j];
  moveKnot(c,j,(X[o]-dir.x*back-X[3*j])*.12,(X[o+1]-dir.y*back-X[3*j+1])*.12,(X[o+2]-dir.z*back-X[3*j+2])*.12)
 }
}
const stretch=c=>{const X=c.x;let long=0;for(let j=c.pinA;j<32;j++){const o=3*j;long+=Math.max(0,Math.hypot(X[o+3]-X[o],X[o+4]-X[o+1],X[o+5]-X[o+2])-c.len[j]*1.002)}return long};
const longMax=c=>Math.max(3,.015*c.total);
function bends(c){
 const X=c.x;
 for(let j=Math.max(1,c.pinA);j<32;j++){
  const a=3*j-3,m=3*j,b=3*j+3,dx=X[b]-X[a],dy=X[b+1]-X[a+1],dz=X[b+2]-X[a+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz),min=c.chord[j];
  if(d>=min*.995)continue;
  // open the angle: the neighbours apart and the knot back toward the middle
  let mx=(X[a]+X[b])/2-X[m],my=(X[a+1]+X[b+1])/2-X[m+1],mz=(X[a+2]+X[b+2])/2-X[m+2];
  const k=.5*(1-d/min);
  moveKnot(c,j,mx*k,my*k,mz*k);
  if(d>1e-6){const e=.25*(min-d)/d;moveKnot(c,j-1,-dx*e,-dy*e,-dz*e);moveKnot(c,j+1,dx*e,dy*e,dz*e)}
 }
}
// Solids are boxes. A point is put back out through the face it came from, so it cannot come out the far side.
function solids(c,boxes,prev){
 const X=c.x,floor=-12,N=c.nrm;
 for(const [b,skip,exit] of boxes)for(let j=c.pinA;j<32;j++){
  const o=3*j,seg=c.len[j],n=seg>18?4:seg>6?2:1,r=Math.max(c.rad[j],c.rad[j+1]);
  if(Math.min(X[o],X[o+3])>b.x1+r||Math.max(X[o],X[o+3])<b.x0-r||Math.min(X[o+1],X[o+4])>b.y1+r||Math.max(X[o+1],X[o+4])<b.y0-r||Math.min(X[o+2],X[o+5])>b.z1+r)continue;
  for(let i=0;i<n;i++){
   const f=i/n;if(skip[j]||f&&skip[j+1])continue;
   const px=X[o]+(X[o+3]-X[o])*f,py=X[o+1]+(X[o+4]-X[o+1])*f,pz=X[o+2]+(X[o+5]-X[o+2])*f,R=r+.15;
   const d0=px-(b.x0-R),d1=b.x1+R-px,d2=py-(b.y0-R),d3=b.y1+R-py,d4=b.z1+R-pz;
   if(d0<=0||d1<=0||d2<=0||d3<=0||d4<=0||pz<b.z0-R)continue;
   const qx=prev[o]+(prev[o+3]-prev[o])*f,qy=prev[o+1]+(prev[o+4]-prev[o+1])*f,qz=prev[o+2]+(prev[o+5]-prev[o+2])*f;
   let face=-1,best=1e9;
   const test=(k,depth,was)=>{const cost=depth+(was?0:14)-(k===exit&&j>c.pinB-10?40:0);if(cost<best){best=cost;face=k}};
   test(0,d0,qx<=b.x0-R+.6);test(1,d1,qx>=b.x1+R-.6);test(2,d2,qy<=b.y0-R+.6);test(3,d3,qy>=b.y1+R-.6);test(4,d4,qz>=b.z1+R-.6);
   const m=[d0,d1,d2,d3,d4][face],g=Math.min(m,6),x=face===0?-g:face===1?g:0,y=face===2?-g:face===3?g:0,z=face===4?g:0;
   const u=j>c.pinA&&j<c.pinB?1-f:0,v=f&&j+1<c.pinB&&j+1>c.pinA?f:0,w=u*(1-f)+v*f;if(w<.05)continue;
   moveKnot(c,j,x*u/w,y*u/w,z*u/w);if(f)moveKnot(c,j+1,x*v/w,y*v/w,z*v/w);
   for(const k of f?[j,j+1]:[j]){N[3*k]=Math.sign(x);N[3*k+1]=Math.sign(y);N[3*k+2]=Math.sign(z)}
  }
 }
 for(let j=c.pinA+1;j<c.pinB&&j<NK;j++){const low=Math.min(floor+c.rad[j],c.rest[j].z);if(X[3*j+2]<low){X[3*j+2]=low;N[3*j]=N[3*j+1]=0;N[3*j+2]=1}}
}
function ropeContacts(list,pairs){
 for(let n=0;n<pairs.length;n+=4){
  const a=pairs[n],i=pairs[n+1],b=pairs[n+2],j=pairs[n+3],X=a.x,Y=b.x||b.P;
  const R=Math.max(a.rad[i],a.rad[i+1])+Math.max(b.rad[j],b.rad[j+1])+.1,d=near3(X,3*i,Y,3*j);
  if(d>=R)continue;
  const s=_near[0],t=_near[1];let dx=_near[2],dy=_near[3],dz=_near[4];
  // the side it was on before this step, so that two strands never go through each other
  const pa=a.prev,pb=b.prev||b.P,o=3*i,q=3*j;
  const ex=pa[o]+(pa[o+3]-pa[o])*s-pb[q]-(pb[q+3]-pb[q])*t,ey=pa[o+1]+(pa[o+4]-pa[o+1])*s-pb[q+1]-(pb[q+4]-pb[q+1])*t,ez=pa[o+2]+(pa[o+5]-pa[o+2])*s-pb[q+2]-(pb[q+5]-pb[q+2])*t;
  const e=Math.hypot(ex,ey,ez);
  let nx,ny,nz,depth;
  if(d<.3||dx*ex+dy*ey+dz*ez<0){
   if(e>.3){nx=ex/e;ny=ey/e;nz=ez/e}else{nx=0;ny=0;nz=laidOver(a,b)}
   depth=R-(dx*nx+dy*ny+dz*nz)
  }else{nx=dx/d;ny=dy/d;nz=dz/d;depth=R-d}
  depth=Math.min(depth,3);
  const ua=i>a.pinA&&i<a.pinB?1-s:0,va=i+1>a.pinA&&i+1<a.pinB?s:0,wa=ua*(1-s)+va*s;
  const ub=b.x&&j>b.pinA&&j<b.pinB?1-t:0,vb=b.x&&j+1>b.pinA&&j+1<b.pinB?t:0,wb=ub*(1-t)+vb*t;
  if(wa<.05&&wb<.05)continue;
  // the stiffer one gives way less
  let ka=wa<.05?0:wb<.05?1:b.EI/(a.EI+b.EI),kb=1-ka;
  if(ka){const g=depth*ka/wa;moveKnot(a,i,nx*g*ua,ny*g*ua,nz*g*ua);moveKnot(a,i+1,nx*g*va,ny*g*va,nz*g*va)}
  if(kb&&wb>=.05){const g=depth*kb/wb;moveKnot(b,j,-nx*g*ub,-ny*g*ub,-nz*g*ub);moveKnot(b,j+1,-nx*g*vb,-ny*g*vb,-nz*g*vb)}
 }
}
const boundsOf=(X,pad)=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let j=0;j<NK;j++){const x=X[3*j],y=X[3*j+1];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}return [x0-pad,x1+pad,y0-pad,y1+pad]};
// Segment pairs that may meet. A resting cable that is met starts to move too.
function findPairs(active,reach){
 const pairs=[],seen=new Set();
 for(let i=0;i<active.length;i++){
  const a=active[i],A=boundsOf(a.x,a.r+reach);
  for(const b of cables){
   if(b===a||seen.has(b)||a.bundle&&a.bundle===b.bundle)continue;
   if(b.bundle&&b.bundle!==b&&motion.motor.pos.lengthSq()>.01)continue; // an outer core has left its as-built place
   const Y=b.x||b.P,B=boundsOf(Y,b.r);
   if(A[0]>B[1]||A[1]<B[0]||A[2]>B[3]||A[3]<B[2])continue;
   const R=a.r+b.r+reach;let met=false;
   for(let p=a.pinA;p<32;p++){
    const o=3*p,x0=Math.min(a.x[o],a.x[o+3])-R,x1=Math.max(a.x[o],a.x[o+3])+R,y0=Math.min(a.x[o+1],a.x[o+4])-R,y1=Math.max(a.x[o+1],a.x[o+4])+R;
    for(let q=0;q<32;q++){
     const u=3*q;
     if(Math.min(Y[u],Y[u+3])>x1||Math.max(Y[u],Y[u+3])<x0||Math.min(Y[u+1],Y[u+4])>y1||Math.max(Y[u+1],Y[u+4])<y0)continue;
     if(near3(a.x,o,Y,u)>=R||shares(a,b,p,q))continue;
     pairs.push(a,p,b,q);met=true
    }
   }
   if(met&&!b.x&&!(b.bundle&&b.bundle!==b)){wake(b);b.prev=b.x.slice();active.push(b)}
  }
  seen.add(a)
 }
 return pairs
}
// The last word on surfaces. The strand as it will be drawn is sampled closely, the same curve the mesh follows, and
// every sample found inside a solid is put out through the nearest face. Returns the deepest one found.
function surface(c,boxes,apply){
 const X=c.x,N=c.nrm,Q=c.prev||c.x;let deep=0;
 for(const [b,skip,exit] of boxes)for(let j=c.fixed+1;j<31;j++){
  if(skip[j]||skip[j+1])continue;
  const r=Math.max(c.rad[j],c.rad[j+1]),o=3*j,reach=r+c.len[j]*.35;
  if(Math.min(X[o],X[o+3])>b.x1+reach||Math.max(X[o],X[o+3])<b.x0-reach||Math.min(X[o+1],X[o+4])>b.y1+reach||Math.max(X[o+1],X[o+4])<b.y0-reach||Math.min(X[o+2],X[o+5])>b.z1+reach)continue;
  const n=r>3||c.len[j]>18?8:4,p0=3*Math.max(0,j-1),p3=3*Math.min(32,j+2);
  for(let i=0;i<n;i++){
   const u=i/n,u2=u*u,u3=u2*u,ka=(-u3+2*u2-u)/2,kb=(3*u3-5*u2+2)/2,kc=(-3*u3+4*u2+u)/2,kd=(u3-u2)/2;
   const px=X[p0]*ka+X[o]*kb+X[o+3]*kc+X[p3]*kd,py=X[p0+1]*ka+X[o+1]*kb+X[o+4]*kc+X[p3+1]*kd,pz=X[p0+2]*ka+X[o+2]*kb+X[o+5]*kc+X[p3+2]*kd;
   const d0=px-(b.x0-r),d1=b.x1+r-px,d2=py-(b.y0-r),d3=b.y1+r-py,d4=b.z1+r-pz,d=Math.min(d0,d1,d2,d3,d4,pz-(b.z0-r));
   if(d<=0)continue;
   if(d>deep)deep=d;
   if(!apply||d<.3)continue;
   const depth=[d0,d1,d2,d3,d4];let face=0,best=1e9;
   // the side this sample was on a moment ago is the side it goes back to
   const qx=Q[p0]*ka+Q[o]*kb+Q[o+3]*kc+Q[p3]*kd,qy=Q[p0+1]*ka+Q[o+1]*kb+Q[o+4]*kc+Q[p3+1]*kd,qz=Q[p0+2]*ka+Q[o+2]*kb+Q[o+5]*kc+Q[p3+2]*kd;
   const was=[qx<=b.x0-r+1,qx>=b.x1+r-1,qy<=b.y0-r+1,qy>=b.y1+r-1,qz>=b.z1+r-1];
   for(let f=0;f<5;f++){const cost=depth[f]+(was[f]?0:14)-(f===exit&&j>c.pinB-10?40:0);if(cost<best){best=cost;face=f}}
   const g=Math.min(depth[face]-.1,6),x=face===0?-g:face===1?g:0,y=face===2?-g:face===3?g:0,z=face===4?g:0;
   const wa=j>c.pinA&&j<c.pinB?1-u:0,wb=u&&j+1<c.pinB?u:0,w=wa*(1-u)+wb*u;if(w<.05)continue;
   moveKnot(c,j,x*wa/w,y*wa/w,z*wa/w);if(wb)moveKnot(c,j+1,x*wb/w,y*wb/w,z*wb/w);
   for(const k of wb?[j,j+1]:[j]){N[3*k]=Math.sign(x);N[3*k+1]=Math.sign(y);N[3*k+2]=Math.sign(z)}
  }
 }
 return deep
}
// Two strands still in one place: the upper one is lifted over the other. Upwards there is always room.
function separate(active){
 for(const a of active){
  if(a.bundle)continue;const A=boundsOf(a.x,a.r);
  for(const b of cables){
   if(b===a||b.bundle)continue;const Y=b.x||b.P,B=boundsOf(Y,b.r);
   if(A[0]>B[1]||A[1]<B[0]||A[2]>B[3]||A[3]<B[2])continue;
   const R=a.r+b.r;
   for(let i=a.pinA;i<31;i++){
    const o=3*i,x0=Math.min(a.x[o],a.x[o+3])-R,x1=Math.max(a.x[o],a.x[o+3])+R,y0=Math.min(a.x[o+1],a.x[o+4])-R,y1=Math.max(a.x[o+1],a.x[o+4])+R;
    for(let j=0;j<32;j++){
     const u=3*j;
     if(Math.min(Y[u],Y[u+3])>x1||Math.max(Y[u],Y[u+3])<x0||Math.min(Y[u+1],Y[u+4])>y1||Math.max(Y[u+1],Y[u+4])<y0)continue;
     const d=near3(a.x,o,Y,u);if(d>R*.8||shares(a,b,i,j))continue;
     const s=_near[0],t=_near[1],dz=_near[4],h2=_near[2]*_near[2]+_near[3]*_near[3];
     const free=(c,k,w)=>w>.05&&k>c.pinA&&k<c.pinB;
     const up=b.x&&(dz<0||!dz&&laidOver(a,b)<0)?[b,j,t]:[a,i,s],[c,k,f]=up;
     const wa=free(c,k,1-f)?1-f:0,wb=free(c,k+1,f)?f:0,w=wa*(1-f)+wb*f;if(w<.05)continue;
     const lift=Math.min(Math.sqrt(Math.max(0,R*R-h2))-Math.abs(dz),2.5)/w;
     if(lift>0){moveKnot(c,k,0,0,lift*wa);moveKnot(c,k+1,0,0,lift*wb)}
    }
   }
  }
 }
}
function ropeFaults(c,boxes){
 const X=c.x;let long=0,deep=0;
 for(let j=c.pinA;j<32;j++){const o=3*j;long+=Math.max(0,Math.hypot(X[o+3]-X[o],X[o+4]-X[o+1],X[o+5]-X[o+2])-c.len[j]*1.002)}
 deep=surface(c,boxes,false);
 let fold=0;for(let j=c.pinA+1;j<31;j++){const a=3*j-3,b=3*j+3,d=Math.hypot(X[b]-X[a],X[b+1]-X[a+1],X[b+2]-X[a+2]);if(c.chord[j]>1)fold=Math.max(fold,1-d/c.chord[j])}
 for(const {end,max} of c.tails||[]){const m=3*c.mouth;long=Math.max(long,Math.hypot(end.x+c.s1.x-X[m],end.y+c.s1.y-X[m+1],end.z+c.s1.z-X[m+2])-max)}
 return {long,deep,fold,bad:Math.max(long/longMax(c),deep/1,fold/.22)}
}
function pin(c,s0,s1,s1z){
 const X=c.x,P=c.P;
 for(let j=0;j<=c.pinA;j++){X[3*j]=P[3*j]+s0.x;X[3*j+1]=P[3*j+1]+s0.y;X[3*j+2]=P[3*j+2]+s0.z}
 for(let j=c.pinB;j<NK;j++){X[3*j]=P[3*j]+s1.x;X[3*j+1]=P[3*j+1]+s1.y;X[3*j+2]=P[3*j+2]+s1.z}
}
function relax(active,pairs,boxes,prev,rounds){
 for(let it=0;it<rounds;it++){
  for(const c of active)bends(c);
  ropeContacts(active,pairs);
  for(const c of active){leash(c);lengths(c);solids(c,boxes.get(c),c.prev)}
 }
}
// When a strand has caught on the wrong side of something it cannot slide off, lay it again another way round.
function reroute(c,goal,boxes,worst){
 const t1=performance.now(),keep=c.x.slice(),a=c.pinA,b=31;let best=keep,score=worst;
 const dx=goal[3*b]-goal[3*a],dy=goal[3*b+1]-goal[3*a+1],h=Math.hypot(dx,dy)||1,nx=-dy/h,ny=dx/h;
 const spare=Math.sqrt(Math.max(0,c.total*c.total-h*h));
 for(const [sx,sy,sz] of [[0,0,1],[0,0,0],[nx,ny,0],[-nx,-ny,0],[nx,ny,.6],[-nx,-ny,.6]])for(const amp of sx||sy||sz?[.12,.3,.65]:[0]){
  c.x=goal.slice();
  for(let j=a+1;j<b;j++){const u=(j-a)/(b-a),g=Math.sin(Math.PI*u)*amp*spare;c.x[3*j]+=sx*g;c.x[3*j+1]+=sy*g;c.x[3*j+2]+=Math.min(sz*g,150)}
  c.prev=c.x.slice();
  c.nrm.fill(0);
  for(let it=0;it<60;it++){bends(c);lengths(c);solids(c,boxes,c.prev);if(it>40){surface(c,boxes,true);lengths(c)}if(it%8===7)c.prev=c.x.slice()}
  surface(c,boxes,true);
  const f=ropeFaults(c,boxes).bad;
  if(f<score){score=f;best=c.x.slice();if(f<.7){c.x=best;c.prev=best.slice();return score}}
  if(performance.now()-t1>25)break;
 }
 c.x=best;c.prev=best.slice();return score
}
// One frame of all cables after part k has moved. Returns false if some cable has no way left.
function simulate(k){
 const t0=performance.now();
 const moving=cables.filter(c=>c.key===k||k==='rail'&&onRail(c));
 const all=obstacles(k),mine=all.find(b=>b.k===k);
 // cables of the moved part, cables already pushed about, and resting cables the part runs into
 const active=[];
 for(const c of moving){wake(c);active.push(c)}
 for(const c of cables){
  if(active.includes(c))continue;
  if(c.x){active.push(c);continue}
  if(mine&&c.rest.some((p,j)=>{const m=exemptOf(c,mine);if(m[j])return false;if(_inBox(p,mine,c.r+4))return true;
   const q=c.rest[j+1];return !!q&&!m[j+1]&&[.25,.5,.75].some(u=>_inBox(_sA.lerpVectors(p,q,u),mine,c.r+2))})){wake(c);active.push(c)}
 }
 if(!active.length)return true;
 const goals=new Map();let travel=0;
 for(const c of active){
  const [s0,s1]=endsOf(c),g=goalOf(c,s0,s1);goals.set(c,g);c.from0=c.s0.clone();c.from1=c.s1.clone();
  travel=Math.max(travel,s0.distanceTo(c.s0),s1.distanceTo(c.s1))
 }
 const steps=Math.max(1,Math.min(12,Math.ceil(travel/STEP)));
 for(const c of active)c.prev=c.x.slice();
 const pairs=findPairs(active,Math.min(10,travel+3));
 const boxes=new Map();
 for(const c of active){
  if(!goals.has(c)){const [s0,s1]=endsOf(c);goals.set(c,goalOf(c,s0,s1));c.from0=c.s0.clone();c.from1=c.s1.clone()}
  const B=boundsOf(c.x,c.r+travel+40);
  boxes.set(c,all.filter(b=>!(b.x0>B[1]||b.x1<B[0]||b.y0>B[3]||b.y1<B[2])).map(b=>[b,exemptOf(c,b),b.k===c.key?exitOf(c,b):-1]))
 }
 const rounds=travel<.05?6:Math.max(3,Math.round(12/steps));
 for(let st=1;st<=steps;st++){
  if(performance.now()-t0>14)st=steps; // out of time: take the rest of the way at once
  const f=st/steps;
  for(const c of active){
   const [s0,s1]=endsOf(c),g=goals.get(c),X=c.x,h=c.prevGoal;
   c.prev.set(X);
   const pull=c.pull??=c.EI>1000?.1:.06;
   c.nrm.fill(0);
   for(let j=c.pinA+1;j<Math.min(NK,c.pinB);j++)for(let a=3*j;a<3*j+3;a++){X[a]+=clamp((g[a]-h[a])/steps,-6,6);X[a]+=clamp((g[a]-X[a])*pull,-2,2)}
   pin(c,_sA.lerpVectors(c.from0,s0,f),_sB.lerpVectors(c.from1,s1,f))
  }
  for(const c of active)if(c.tails)aimMouth(c);
  relax(active,pairs,boxes,null,rounds);
 }
 for(const c of active)c.prev.set(c.x);
 relax(active,pairs,boxes,null,3);
 for(let n=0;n<40&&(n<8||performance.now()-t0<20);n++){
  ropeContacts(active,pairs);if(n%3===1)separate(active);let done=n>5;
  for(const c of active){
   const B=boxes.get(c);leash(c);lengths(c);solids(c,B,c.prev);
   if(surface(c,B,true)>.7||stretch(c)>=.6*longMax(c))done=false
  }
  if(done)break
 }
 for(const c of active){const B=boxes.get(c);surface(c,B,true);surface(c,B,true)}
 let ok=true;
 for(const c of active){
  const [s0,s1]=endsOf(c);c.s0.copy(s0);c.s1.copy(s1);c.prevGoal=goals.get(c);
  let f=ropeFaults(c,boxes.get(c));
  if(f.bad>1){
   for(let n=0;n<4&&f.bad>1&&performance.now()-t0<22;n++){c.prev.set(c.x);relax([c],pairs.length?pairsOf(pairs,c):pairs,boxes,null,6);f=ropeFaults(c,boxes.get(c))}
   if(f.bad>1&&performance.now()-t0<60&&c.retry!==k+Math.round(motion[k].pos.x/6)+','+Math.round(motion[k].pos.y/6)){
    c.retry=k+Math.round(motion[k].pos.x/6)+','+Math.round(motion[k].pos.y/6);
    reroute(c,goals.get(c),boxes.get(c),f.bad);f=ropeFaults(c,boxes.get(c))
   }
  }
  c.fault=f
 }
 // a retry for one cable also shoves its neighbours, so every one is checked again at the very end
 const squeeze=crowding(active,all.find(b=>b.k==='rail'));
 for(const c of active){
  const f=ropeFaults(c,boxes.get(c)),crowd=squeeze.get(c)||0;f.crowd=crowd;if(crowd>.6)f.bad=Math.max(f.bad,crowd/.6);
  c.fault=f;
  if(f.bad>1){ok=false;simStats.blocked={i:cables.indexOf(c),r:c.r,at:Math.hypot(motion[k].pos.x,motion[k].pos.y),...f}}
 }
 simStats={ms:performance.now()-t0,steps,active:active.length,pairs:pairs.length/4,blocked:simStats.blocked};
 return ok
}
// How far two strands still lie inside each other, as a share of their radii. Inside the duct nobody sees them.
function crowding(active,duct){
 const out=new Map();
 for(const a of active){
  if(a.bundle)continue;const A=boundsOf(a.x,a.r);
  for(const b of cables){
   if(b===a||b.bundle)continue;const Y=b.x||b.P,B=boundsOf(Y,b.r);
   if(A[0]>B[1]||A[1]<B[0]||A[2]>B[3]||A[3]<B[2])continue;
   const R=a.r+b.r;
   for(let i=a.pinA;i<31;i++){
    const o=3*i,x0=Math.min(a.x[o],a.x[o+3])-R,x1=Math.max(a.x[o],a.x[o+3])+R,y0=Math.min(a.x[o+1],a.x[o+4])-R,y1=Math.max(a.x[o+1],a.x[o+4])+R;
    for(let j=0;j<32;j++){
     const u=3*j;
     if(Math.min(Y[u],Y[u+3])>x1||Math.max(Y[u],Y[u+3])<x0||Math.min(Y[u+1],Y[u+4])>y1||Math.max(Y[u+1],Y[u+4])<y0)continue;
     const e=(R-near3(a.x,o,Y,u))/R;if(e<=(out.get(a)||0)||shares(a,b,i,j))continue;
     // where they meet, not where the segment starts, decides whether it can be seen
     const f=_near[0];if(duct&&_inBox(_sA.set(a.x[o]+(a.x[o+3]-a.x[o])*f,a.x[o+1]+(a.x[o+4]-a.x[o+1])*f,a.x[o+2]+(a.x[o+5]-a.x[o+2])*f),duct,0))continue;
     out.set(a,e)
    }
   }
  }
 }
 return out
}
const pairsOf=(pairs,c)=>{const out=[];for(let n=0;n<pairs.length;n+=4)if(pairs[n]===c||pairs[n+2]===c)out.push(pairs[n],pairs[n+1],pairs[n+2],pairs[n+3]);return out};
// The motor's three cores: inside the sheath they follow it; beyond the mouth each runs as one smooth curve from the
// mouth to its stud. The curve is the laid-out one, bent by the difference of two cubic curves (now, as built).
function hermite3(P,T,Q,S,u,out){
 const u2=u*u,u3=u2*u,a=2*u3-3*u2+1,b=u3-2*u2+u,c=3*u2-2*u3,d=u3-u2;
 return out.set(a*P.x+b*T.x+c*Q.x+d*S.x,a*P.y+b*T.y+c*Q.y+d*S.y,a*P.z+b*T.z+c*Q.z+d*S.z)
}
const along=(P,j)=>V().subVectors(P[Math.min(32,j+1)],P[Math.max(0,j-1)]).normalize();
function coreShape(c,lead,leadPts,end){
 if(!c.map){
  // the knot of the sheath axis beside each knot of the core, as far as the mouth
  let from=0;c.map=c.rest.map(p=>{let best=1e18,at=[0,0];for(let s=from;s<=32;s+=.05){const k=Math.min(31,Math.floor(s)),q=through(lead.rest,k,s-k,0,_cR0),d=q.distanceToSquared(p);if(d<best){best=d;at=[k,s-k]}else if(d>best+900)break}from=at[0]+at[1];return at});
  let m=1;while(m<28&&c.map[m][0]+c.map[m][1]<lead.mouth)m++;c.m=c===lead?lead.mouth:m;
  c.arc=[0];for(let j=c.m+1;j<NK;j++)c.arc.push(c.arc.at(-1)+c.rest[j].distanceTo(c.rest[j-1]))
 }
 const m=c.m,pts=[];
 for(let j=0;j<=m;j++){
  if(c===lead){pts.push(leadPts[j].clone());continue}
  const [k,u]=c.map[j],off=V().subVectors(c.rest[j],through(lead.rest,k,u,0,_cR0));
  const a=through(lead.rest,k,Math.max(0,u-.2),0,V()),b=through(lead.rest,k,Math.min(1,u+.2),0,V()),a1=through(leadPts,k,Math.max(0,u-.2),0,V()),b1=through(leadPts,k,Math.min(1,u+.2),0,V());
  off.applyQuaternion(_cableQuat(b.sub(a).normalize(),b1.sub(a1).normalize(),new T.Quaternion()));
  pts.push(off.add(through(leadPts,k,u,0,_cP0)))
 }
 const M0=c.rest[m],E0=c.rest[32],M1=pts[m],E1=E0.clone().add(end),span=c.arc.at(-1);
 const out=along(leadPts,lead.mouth-1),into=along(c.rest,32),A=M1.clone().addScaledVector(out,Math.min(10,.3*span));
 const want=Math.max(span,M1.distanceTo(E1));
 // the handle length that gives the curve its built length
 const curve=k=>{const a=out.clone().multiplyScalar(k),b=into.clone().multiplyScalar(k),line=[M1.clone(),A.clone()];for(let i=1;i<=40;i++)line.push(hermite3(A,a,E1,b,i/40,V()));return line};
 const size=line=>line.reduce((s,p,i)=>i?s+p.distanceTo(line[i-1]):0,0);
 let lo=.3*A.distanceTo(E1),hi=1.8*A.distanceTo(E1);
 for(let i=0;i<9;i++){const mid=(lo+hi)/2;size(curve(mid))>want?hi=mid:lo=mid}
 const line=curve(lo),at=[0];for(let i=1;i<line.length;i++)at.push(at[i-1]+line[i].distanceTo(line[i-1]));
 // a little moved, a little changed: the built route is left gradually
 let moved=Math.max(M1.distanceTo(M0),E1.distanceTo(E0));const w=Math.min(1,moved/20);
 for(let j=m+1,i=1;j<NK;j++){
  const l=at.at(-1)*c.arc[j-m]/span;while(i<at.length-1&&at[i]<l)i++;
  const p=V().lerpVectors(line[i-1],line[i],clamp((l-at[i-1])/(at[i]-at[i-1]||1),0,1));
  pts.push(c.rest[j].clone().add(V().copy(E1).sub(E0).multiplyScalar(c.arc[j-m]/span)).lerp(p,w))
 }
 return pts
}
// What is drawn past the mouth is kept out of the motor and everything else too.
function clearCore(c,pts,base){
 const boxes=obstacles('motor');
 for(const b of boxes){
  const skip=exemptOf(c,b);
  for(let it=0;it<4;it++)for(let j=Math.max(1,c.m-1);j<31;j++){
   if(skip[j]||skip[j+1])continue;
   const r=Math.max(c.rad[j],c.rad[j+1]);
   for(const u of [0,.25,.5,.75]){
    const p=through(pts,j,u,0,_cP0),x=p.x+(base?base.x:0),y=p.y+(base?base.y:0);
    const d=[x-(b.x0-r),b.x1+r-x,y-(b.y0-r),b.y1+r-y,b.z1+r-p.z,p.z-(b.z0-r)],depth=Math.min(...d);
    if(depth<.4)continue;
    const f=d.indexOf(Math.min(...d.slice(0,5))),g=Math.min(d[f],6),v=V(f===0?-g:f===1?g:0,f===2?-g:f===3?g:0,f===4?g:0);
    pts[j].addScaledVector(v,1-u*.5);if(u)pts[j+1].addScaledVector(v,.5+u*.5)
   }
  }
 }
}
// Draw every cable that has moved, and hand back the mesh of those that are at rest again.
function showCables(){
 const lead=cables.find(c=>c.bundle===c),home=allHome();
 for(const c of cables){
  if(c.bundle&&c.bundle!==c)continue;
  const [s0,s1]=endsOf(c),base=s0.lengthSq()?s0:null,delta=V().subVectors(s1,s0);
  if(c.x&&delta.lengthSq()<=.001){
   let far=0;for(let j=0;j<NK;j++)far=Math.max(far,Math.abs(c.x[3*j]-c.P[3*j]-s0.x),Math.abs(c.x[3*j+1]-c.P[3*j+1]-s0.y),Math.abs(c.x[3*j+2]-c.P[3*j+2]-s0.z));
   if(far<(home?1e9:.6))c.x=null
  }
  const pts=c.x?c.rest.map((_,j)=>V(c.x[3*j],c.x[3*j+1],c.x[3*j+2]).sub(s0)):null;
  if(c.bundle===c){
   let first=null;
   for(const o of [c,...cables.filter(o=>o.bundle===c&&o!==c)]){
    const shape=pts?coreShape(o,c,first?first.lead:pts,delta):null;
    if(o===c&&shape)first={lead:pts};
    if(shape)clearCore(o,shape,base);
    drawCable(o,shape,base,s0,delta)
   }
  }else drawCable(c,pts,base,s0,delta)
 }
}
// lab.js calls this when a lead has been moved at its terminal and the mesh behind the cable has changed.
function poseCable(c){c.drawn=null;c.bent=true;showCables()}
function drawCable(c,pts,base,s0,delta){
 if(!pts){
  c.pts=base?c.rest.map(p=>p.clone().add(base)):null;
  const key=base?base.x+','+base.y+','+base.z:'';
  if(c.drawn===key&&!c.bent&&!c.meshes.some(m=>m.mesh.userData.fresh))return;
  c.drawn=key;
  for(const {attr,raw,mesh} of c.meshes){attr.array.set(raw);if(base)shiftBy(attr.array,base);finishMesh(mesh,c.bent!==false)}
  c.bent=false;return
 }
 c.pts=base?pts.map(p=>p.clone().add(base)):pts;c.drawn=null;
 skinCable(c,pts,base)
}
const ropeSnapshot=()=>cables.map(c=>[c,c.x&&c.x.slice(),c.prevGoal&&c.prevGoal.slice(),c.s0.clone(),c.s1.clone(),c.now&&{d:c.now.d.clone(),w:c.now.w.slice()}]);
function ropeRestore(snap){for(const [c,x,g,s0,s1,now] of snap){c.x=x&&x.slice();c.prevGoal=g&&g.slice();c.s0.copy(s0);c.s1.copy(s1);c.now=now&&{d:now.d.clone(),w:now.w.slice()}}}
function solveCable(c,delta,base=null){
 const {rest,restTan,lens,fixed}=c;
 if(delta.lengthSq()<=.001&&!c.wake){
  c.now=null;c.off=null;c.pts=base&&base.lengthSq()?rest.map(p=>p.clone().add(base)):null;c.jam=false;
  for(const {attr,raw,mesh} of c.meshes){
   attr.array.set(raw);if(base)shiftBy(attr.array,base);
   finishMesh(mesh,c.bent!==false)
  }
  c.bent=false;
  return
 }
 const pts=cableCurve(c,delta);
 c.pts=base?pts.map(p=>p.clone().add(base)):pts;
 skinCable(c,pts,base)
}
const _turn=new Float64Array(33*9),_bend=new Float64Array(33*3),_m4=new T.Matrix4(),_tq=new T.Quaternion();
// What a vertex needs from the layout alone: its place on the rest spline and the spline weights.
function skinCache(c,part){
 const {rest}=c,n=part.weights.length,R0=new Float32Array(3*n),B=new Float32Array(4*n),J=new Uint8Array(n),p=V();
 for(let i=0;i<n;i++){
  const [j,u]=part.weights[i],u2=u*u,u3=u2*u;J[i]=j;
  B.set([(-u3+2*u2-u)/2,(3*u3-5*u2+2)/2,(-3*u3+4*u2+u)/2,(u3-u2)/2],4*i);
  through(rest,j,u,c.fixed,p);R0[3*i]=p.x;R0[3*i+1]=p.y;R0[3*i+2]=p.z
 }
 return part.skin={R0,B,J}
}
function skinCable(c,pts,base){
 const {rest,restTan,fixed}=c,N=32;c.bent=true;
 // Tangents of the solved spine and the smallest turn from the laid-out ones, so cross-sections stay round.
 for(let j=0;j<=N;j++){
  _tq.identity();
  if(j>fixed){
   const st=_cTmp.subVectors(pts[Math.min(N,j+1)],pts[Math.max(fixed,j-1)]);
   if(st.lengthSq()>1e-10)_cableQuat(restTan[j],_cRad.copy(st).normalize(),_tq)
  }
  const e=_m4.makeRotationFromQuaternion(_tq).elements;
  _turn.set([e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]],9*j);_bend.set([pts[j].x,pts[j].y,pts[j].z],3*j)
 }
 for(const part of c.meshes){
  const {attr,raw,mesh,hw}=part,{R0,B,J}=part.skin||skinCache(c,part),a=attr.array,n=J.length,P=_bend,M=_turn;
  for(let i=0;i<n;i++){
   const j=J[i],o=3*i;
   if(j<fixed){a[o]=raw[o];a[o+1]=raw[o+1];a[o+2]=raw[o+2];continue}
   const ka=B[4*i],kb=B[4*i+1],kc=B[4*i+2],kd=B[4*i+3],p=3*Math.max(fixed,j-1),q=3*j,r=3*j+3,s=3*Math.min(N,j+2);
   const x=P[p]*ka+P[q]*kb+P[r]*kc+P[s]*kd,y=P[p+1]*ka+P[q+1]*kb+P[r+1]*kc+P[s+1]*kd,z=P[p+2]*ka+P[q+2]*kb+P[r+2]*kc+P[s+2]*kd;
   if(hw){a[o]=raw[o]+x-R0[o];a[o+1]=raw[o+1]+y-R0[o+1];a[o+2]=raw[o+2]+z-R0[o+2];continue}
   const dx=raw[o]-R0[o],dy=raw[o+1]-R0[o+1],dz=raw[o+2]-R0[o+2],u=part.weights[i][1],v=1-u,g=9*j,h=g+9;
   a[o]=x+(M[g]*v+M[h]*u)*dx+(M[g+1]*v+M[h+1]*u)*dy+(M[g+2]*v+M[h+2]*u)*dz;
   a[o+1]=y+(M[g+3]*v+M[h+3]*u)*dx+(M[g+4]*v+M[h+4]*u)*dy+(M[g+5]*v+M[h+5]*u)*dz;
   a[o+2]=z+(M[g+6]*v+M[h+6]*u)*dx+(M[g+7]*v+M[h+7]*u)*dy+(M[g+8]*v+M[h+8]*u)*dz
  }
  if(base)shiftBy(a,base);
  finishMesh(mesh,true)
 }
}
// Same result as computeVertexNormals, on the flat arrays.
function finishMesh(mesh,normals){
 const g=mesh.geometry;g.attributes.position.needsUpdate=true;
 if(normals){
  const a=g.attributes.position.array,t=g.index?.array,nr=g.attributes.normal;
  if(!t||!nr)g.computeVertexNormals();else{
   const n=nr.array;n.fill(0);
   for(let i=0;i<t.length;i+=3){
    const A=3*t[i],B=3*t[i+1],C=3*t[i+2],ux=a[C]-a[B],uy=a[C+1]-a[B+1],uz=a[C+2]-a[B+2],vx=a[A]-a[B],vy=a[A+1]-a[B+1],vz=a[A+2]-a[B+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
    n[A]+=x;n[A+1]+=y;n[A+2]+=z;n[B]+=x;n[B+1]+=y;n[B+2]+=z;n[C]+=x;n[C+1]+=y;n[C+2]+=z
   }
   for(let i=0;i<n.length;i+=3){const l=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=l;n[i+1]/=l;n[i+2]/=l}
   nr.needsUpdate=true
  }
 }
 if(g.boundingBox)g.computeBoundingBox();
 if(mesh.userData.pool)copyWire(mesh)
}
function shiftBy(a,d){for(let i=0;i<a.length;i+=3){a[i]+=d.x;a[i+1]+=d.y;a[i+2]+=d.z}}
// ---- Moving the parts that stand free of the plywood ----
// Coordinates are in mm. A part follows the hand; what stops it only takes away the blocked direction,
// so it slides along a wall, along another part, or around on the end of its taut cable.
const BLOCKS=[[185,585,377,1220]]; // backboard
const railPos=()=>motion.rail?.pos||_cR0.set(0,0,0);
const onRail=c=>/^box/.test(c.key);
// Every cable keeps its body inside a circle around its fixed end. Circles are convex: project in turn.
function tethers(k){
 const out=[];
 const R=motion.rail?.pos;
 for(const c of cables){
  const far=k==='rail'&&onRail(c);if(c.key!==k&&!far)continue;
  const s=c.span.clone().add(c.terminalShift||_cTmp.set(0,0,0)),r=Math.sqrt(Math.max(1,(c.reach*.975)**2-s.z*s.z))-.5;
  // The box cables start in the control duct, which can itself have been moved.
  if(far)out.push([s.x+motion[c.key].pos.x,s.y+motion[c.key].pos.y,r]);
  else out.push([-s.x+(R&&onRail(c)?R.x:0),-s.y+(R&&onRail(c)?R.y:0),r])
 }
 for(const h of hoses)if(h.key===k&&h.mated())out.push([h.span.x*h.dir,h.span.y*h.dir,h.flat]);
 return out
}
function onLeash(p,ties){
 let tight=false;
 for(let i=0;i<14;i++){
  let moved=0;
  for(const [x,y,r] of ties){
   const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy);
   if(d>r){p.x=x+dx*r/d;p.y=y+dy*r/d;moved=Math.max(moved,d-r);if(d-r>.02)tight=true}
  }
  if(moved<.001)break
 }
 return tight
}
// First wall met on the way from a to b: fraction travelled and the axis it blocks.
function firstWall(k,a,b){
 const [x,y,w,h]=bodies[k],dx=b.x-a.x,dy=b.y-a.y;let t=1,axis=null;
 const block=(cx,cy,bw,bh)=>{
  let enter=-Infinity,exit=Infinity,side=null;
  for(const [n,offset,d,half] of [['x',x+a.x-cx,dx,(w+bw)/2+2],['y',-y+a.y+cy,dy,(h+bh)/2+2]]){
   if(Math.abs(d)<1e-9){if(Math.abs(offset)>=half-1e-6)return;continue}
   const u=(-half-offset)/d,v=(half-offset)/d,lo=Math.min(u,v);
   if(lo>enter){enter=lo;side=n}exit=Math.min(exit,Math.max(u,v))
  }
  if(enter>=exit||enter<-1e-4||enter>=t)return;
  t=Math.max(0,enter);axis=side
 };
 const pack=/^bat/.test(k);
 for(const [cx,cy,bw,bh] of BLOCKS)pack&&bh>1000?block(cx,cy-12.5,bw,bh+25):block(cx,cy,bw,bh);
 for(const [o,[cx,cy,bw,bh]] of Object.entries(bodies))if(o!==k)block(cx+motion[o].pos.x,cy-motion[o].pos.y,bw,bh);
 return [t,axis]
}
const _sa=V(),_sb=V();
function slide(k,from,to){
 const ties=tethers(k),pos=_sa.copy(from).setZ(0),goal=_sb.copy(to).setZ(0);let why='';
 for(let i=0;i<5;i++){
  if(onLeash(goal,ties))why||='cable';
  const [t,axis]=firstWall(k,pos,goal);
  if(!axis){pos.copy(goal);break}
  why='wall';
  const dx=goal.x-pos.x,dy=goal.y-pos.y,len=Math.hypot(dx,dy)||1,f=Math.max(0,t-1e-3/len);
  pos.x+=dx*f;pos.y+=dy*f;
  if(axis==='x')goal.x=pos.x;else goal.y=pos.y
 }
 return {pos:V(pos.x,pos.y,0),why}
}
function aimBody(k,p){
 const d=motion[k],r=slide(k,d.pos,p);d.target.copy(r.pos);d.why=r.why;
 return Math.hypot(p.x-r.pos.x,p.y-r.pos.y)<.5
}
function canMove(k,p){return Math.hypot(...['x','y'].map(a=>slide(k,motion[k].pos,p).pos[a]-p[a]))<.5}
function liftBody(k,on){const d=motion[k];if(!d||d.held===on)return;d.held=on;dirty=true;if(!on){d.target.x=clamp(d.target.x,d.pos.x-30,d.pos.x+30);d.target.y=clamp(d.target.y,d.pos.y-30,d.pos.y+30)}}
const allHome=()=>Object.values(motion).every(d=>d.pos.x*d.pos.x+d.pos.y*d.pos.y<.001);
function drawBody(k){
 const d=motion[k];G[k].position.copy(d.pos);
 showCables();
 poseHoses(k);
 const bx=ctrlBox(k);if(bx)liftBoxWires(bx);
 renderer.shadowMap.needsUpdate=dirty=true
}
function moveBodies(dt){
 for(const [k,d] of Object.entries(motion)){
  const up=d.held?(k==='motor'?5:8):0,still=Math.hypot(d.target.x-d.pos.x,d.target.y-d.pos.y)<.03&&Math.hypot(d.vel.x,d.vel.y)<.5;
  if(still&&Math.abs(up-d.lift)<.02&&Math.abs(d.rise)<.5){
   if(d.lift!==up||d.vel.x||d.vel.y){d.lift=up;d.rise=0;d.vel.set(0,0,0);if(!d.held)d.pos.set(d.target.x,d.target.y,0);d.pos.z=up;fitBody(k,d)}
   else if(d.rest>0){d.rest--;const was=ropeSnapshot();if(!simulate(k))ropeRestore(was);drawBody(k)}
   continue
  }
  // Heavier parts trail the hand a little more. Critically damped, so nothing overshoots or bounces.
  const r=k==='motor'?26:/^bat|rail/.test(k)?32:44,n=Math.max(1,Math.ceil(dt/.004)),t=dt/n;
  for(let j=0;j<n;j++){
   const e=Math.exp(-2*r*t);
   for(const a of ['x','y'])d.vel[a]=(d.vel[a]+(d.target[a]-d.pos[a])*r*r*t)*e;
   d.rise=(d.rise+(up-d.lift)*900*t)*Math.exp(-60*t);d.lift=Math.max(0,d.lift+d.rise*t);
   const to=slide(k,d.pos,V(d.pos.x+d.vel.x*t,d.pos.y+d.vel.y*t,0)).pos;
   d.vel.x=(to.x-d.pos.x)/t;d.vel.y=(to.y-d.pos.y)/t;d.pos.x=to.x;d.pos.y=to.y
  }
  d.pos.z=d.lift;
  // held still against something: nothing has changed, so nothing is solved again
  if(!d.at||Math.abs(d.pos.x-d.at.x)+Math.abs(d.pos.y-d.at.y)+Math.abs(d.pos.z-d.at.z)>.01)fitBody(k,d)
  else if(d.rest>0){d.rest--;if(simulate(k))d.free.now=ropeSnapshot();else ropeRestore(d.free.now);drawBody(k)}
 }
}
// Draw a part where it now is, unless one of its cables has no way left there.
function fitBody(k,d){
 const was=ropeSnapshot();
 // until a free place has been found, the free place is where the part was built
 d.free??={x:0,y:0,cables:cables.map(c=>[c,null,null,V(),V(),null])};
 if(simulate(k)){d.free={x:d.pos.x,y:d.pos.y,cables:was.map(e=>e),now:ropeSnapshot()};d.stuck=0}
 else{
  ropeRestore(d.free.now||d.free.cables);
  d.pos.x=d.free.x;d.pos.y=d.free.y;d.target.x=d.pos.x;d.target.y=d.pos.y;d.vel.x=d.vel.y=0;d.why='cable';d.stuck++
 }
 drawBody(k);
 d.at={x:d.pos.x,y:d.pos.y,z:d.pos.z};d.rest=10
}
function homeBodies(){
 for(const d of Object.values(motion)){d.vel.set(0,0,0);d.pos.set(0,0,0);d.target.set(0,0,0);d.held=false;d.unplugged=false;d.lift=d.rise=0;d.free=d.at=null;d.rest=0}
 for(const c of cables){c.x=c.prevGoal=c.now=c.retry=null;c.pts=null;c.drawn=null;c.bent=true;c.s0.set(0,0,0);c.s1.set(0,0,0)}
 for(const k in motion)drawBody(k)
}
// ---- Battery leads: from the pack to its half of the XT90 ----
// Mated, that half stays with the panel side and the two leads flex. Pulled apart, it goes with the pack.
const hoses=[],PLUG_OUT=20;
function prepareHoses(){
 for(let i=0;i<2;i++){
  const key='bat'+(i+1),plug='xt'+(i+1)+'plug',x=48+105*i;if(!motion[key]||!G[plug])continue;
  const unit=terminals.find(t=>t.group===plug),mated=()=>!wiring.open.has(unit.id);
  for(const [tag,g] of Object.entries(G)){
   if(!/^wire\d+$/.test(tag))continue;
   for(const mesh of g.children){
    if(!/^(silicone|cable)/.test(mesh.userData.mat||''))continue;
    const tube=tubeInfo(mesh,mesh.userData.rest||mesh.geometry.attributes.position.array);if(!tube)continue;
    const at=p=>Math.abs(p.y-192)<5&&Math.abs(p.z-37.5)<6&&p.x>x-26&&p.x<x+20;
    const a=tube.pts[0],b=tube.pts[tube.M-1],rev=at(b);if(!rev&&!at(a))continue;
    const line=rev?[...tube.pts].reverse():tube.pts,far=line[line.length-1],lead=far.y<115&&far.y>85&&tube.arc[tube.M-1]<160;
    const h=hoseOf(key,plug,tag,g,line,lead);h.mated=()=>lead&&mated();hoses.push(h);
    break
   }
  }
 }
 for(const h of hoses)for(const m of h.meshes)m.mesh.userData.rest??=m.attr.array.slice();
}
// Strands of the control duct: those running inside it go with it, those bridging to the backboard flex.
function prepareRail(){
 if(!motion.rail)return;
 for(const [tag,g] of Object.entries(G)){
  if(!/^wire\d+$/.test(tag))continue;
  for(const mesh of g.children){
   if(!/^cable/.test(mesh.userData.mat||''))continue;
   const tube=tubeInfo(mesh,mesh.userData.rest||mesh.geometry.attributes.position.array);if(!tube)continue;
   const a=tube.pts[0],b=tube.pts[tube.M-1],in_=p=>p.x>412&&p.x<1199&&p.y<-82&&p.y>-126,bridge=in_(a)!==in_(b)&&Math.min(a.x,b.x)>330&&Math.min(a.x,b.x)<374;
   if(!bridge&&!(in_(a)&&in_(b)))continue;
   hoses.push(hoseOf('rail','',tag,g,bridge&&a.x>b.x?[...tube.pts].reverse():tube.pts,bridge,p=>p.x>371));break
  }
 }
 for(const h of hoses)for(const m of h.meshes)m.mesh.userData.rest??=m.attr.array.slice();
}
function hoseOf(key,plug,tag,g,line,lead,from){
 const rest=resample(line,32),lens=rest.slice(1).map((p,j)=>p.distanceTo(rest[j])),fixed=lead&&from?Math.max(0,rest.findIndex(from)-1):0;
 const restTan=rest.map((_,j)=>rest[Math.min(32,j+1)].clone().sub(rest[Math.max(0,j-1)]).normalize());
 const reach=lens.slice(fixed).reduce((p,q)=>p+q,0),span=rest[32].clone().sub(rest[fixed]);
 const meshes=g.children.map(m=>{
  const attr=m.geometry.attributes.position,raw=attr.array.slice(),weights=[],p=V(),v=V();
  if(lead)for(let n=0;n<attr.count;n++){
   p.fromBufferAttribute(attr,n);let min=1e9,seg=0,u=0;
   for(let j=0;j<32;j++){const f=clamp(v.subVectors(rest[j+1],rest[j]).dot(_cR0.subVectors(p,rest[j]))/v.lengthSq(),0,1),q=v.multiplyScalar(f).add(rest[j]).distanceToSquared(p);if(q<min){min=q;seg=j;u=f}}
   weights.push([seg,u])
  }
  return {attr,raw,weights,mesh:m,hw:/^(lug|shrink|vinyl|ink)/.test(m.userData.mat||'')}
 });
 return {key,plug,tag,lead,dir:plug?1:-1,mated:()=>lead,fixed,reach,rest,restTan,lens,meshes,span,flat:Math.sqrt(Math.max(1,reach*reach-span.z*span.z))-.3}
}
function resample(line,n){
 const s=[0];for(let i=1;i<line.length;i++)s.push(s[i-1]+line[i].distanceTo(line[i-1]));
 const out=[];for(let i=0,k=1;i<=n;i++){const g=s.at(-1)*i/n;while(k<line.length-1&&s[k]<g)k++;out.push(V().lerpVectors(line[k-1],line[k],clamp((g-s[k-1])/Math.max(1e-6,s[k]-s[k-1]),0,1)))}
 return out
}
// The plug crosses over from the panel to the pack while it is being pulled out.
function poseHoses(k){
 const p=motion[k]?.pos;if(!p)return;
 if(/^bat/.test(k))shoveLeads(k);
 for(const h of hoses){
  if(h.key!==k)continue;
  if(k==='rail'){if(h.lead)solveCable(h,p);else solveCable(h,V(),p);continue}
  const g=G[h.plug],pull=clamp(Math.abs(g.userData.pull||0)/PLUG_OUT,0,1),go=pull*pull*(3-2*pull);
  g.position.set(p.x*go,p.y*go+(g.userData.pull||0),p.z*go);
  if(h.lead)solveCable(h,V(p.x*(go-1),p.y*(go-1),p.z*(go-1)),p);else solveCable(h,V(),p)
 }
}
// One pack moved into the other's mated leads pushes them aside, toward their own pack; their ends stay put.
function shoveLeads(moved){
 const sb=solidOf[moved],q=motion[moved]?.pos;if(!sb||!q)return;
 const side=moved==='bat1'?1:-1,edge=(side>0?sb[1]:sb[0])+q.x;
 for(const h of hoses){
  if(!h.plug||!h.lead||h.key===moved||motion[h.key].pos.lengthSq()>.001||G[h.plug].userData.pull)continue;
  let hit=false;
  const pts=h.rest.map((p,j)=>{
   const o=p.clone(),R=3,was=p.x>sb[0]-R&&p.x<sb[1]+R&&p.y>sb[2]-R&&p.y<sb[3]+R;
   if(!was&&j>1&&j<31&&p.x>sb[0]+q.x-R&&p.x<sb[1]+q.x+R&&p.y>sb[2]+q.y-R&&p.y<sb[3]+q.y+R&&p.z<sb[4]+q.z){o.x=edge+side*R;hit=true}
   return o
  });
  if(hit)for(let n=0;n<12;n++)for(let j=1;j<32;j++){const m=(pts[j-1].x+pts[j+1].x)/2;if((m-pts[j].x)*side>0)pts[j].x=m}
  if(hit){h.pts=pts;h.shoved=true;skinCable(h,pts,null)}else if(h.shoved){h.shoved=false;solveCable(h,V())}
 }
}
// Called after the terminal animation has redrawn the leads: that shape is the new starting point.
function rebaseHoses(tags){
 const keys=new Set();
 for(const h of hoses){if(!tags.has(h.tag))continue;for(const m of h.meshes)m.raw.set(m.attr.array);keys.add(h.key)}
 for(const k of ['bat1','bat2','rail'])if(keys.has(k)||motion[k]?.pos.lengthSq()>0)poseHoses(k)
}
// ---- Radial spin blur ----
// A turning part is shown as what a shutter sees. Anything that looks the same at every angle stays as modelled.
// Discrete features (blades, screws, vanes, marks, the key) fade out and surfaces of revolution carrying their
// angular average fade in, lit by the same lamps and reflections. The mix depends on the speed alone, so it is the
// same at every frame rate and follows the motor without lag.
let spinB=0,spinDrift=0,bareBlur=null,loadBlur=null,blurLoad=null;
const spinU={spinArc:{value:0},spinDir:{value:1},spinPhase:{value:0},spinShim:{value:0}};
const SPIN_VERTEX=`#include <begin_vertex>
 vSpinAt=position.xz;vSpinFeature=spinFeature;`;
const SPIN_COLOR=`#include <color_fragment>
 float spinR=length(vSpinAt),spinTh=atan(vSpinAt.x,vSpinAt.y);
 // Two-harmonic shutter exposure: crisp trailing blade streaks at mid RPM that merge seamlessly into a uniform disc.
 float spinX=3.14159265*spinArc,spinSinc=spinArc<.001?1.:max(0.,sin(spinX)/spinX);
 float spinX2=2.*spinX,spinSinc2=spinArc<.001?1.:max(0.,sin(spinX2)/spinX2);
 float spinAng=spinN*(spinTh-vSpinFeature.x)+spinDir*spinX;
 float spinLobe=(cos(spinAng)*spinSinc+.42*cos(2.*spinAng)*spinSinc2)*vSpinFeature.y;
 // Tool rings, faded where they would be finer than a pixel.
 float spinPx=fwidth(spinR);
 float spinRing=(sin(spinR*4.3)+.6*sin(spinR*9.1+1.3))*(1.-smoothstep(.25,.7,spinPx));
 // Short arcs smeared along each ring, and two soft glints that drift round slowly.
 #ifdef FAN_SHEET
  // Retain a soft moving impression of the swept blades without strobing at rotor speed.
  diffuseColor.a*=1.+.135*smoothstep(.55,1.,spinArc)*cos(spinN*(spinTh-spinPhase-vSpinFeature.x));
 #endif
 float spinRow=floor(spinR*.9),spinSeed=fract(sin(spinRow*12.9898+4.1)*43758.5453);
 float spinDash=sin((spinSeed<.5?2.:3.)*(spinTh-spinPhase*(.7+.6*spinSeed))+spinSeed*40.)*(1.-smoothstep(.4,1.1,spinPx));
 float spinGlint=pow(.5+.5*cos(2.*(spinTh-spinPhase)+spinR*.035),7.)+.55*pow(.5+.5*cos(3.*(spinTh-spinPhase)+2.3-spinR*.05),12.);
 diffuseColor.a*=clamp(1.+spinLobeA*spinLobe,0.,1.85);
 diffuseColor.rgb*=max(0.,1.-spinLobeC*spinLobe+spinGrain*spinRing+spinShim*(1.5*spinDash*spinSpeck+1.75*spinGlint-.32));`;
// pts: [radius, y, colour, alpha, feature angle, feature weight], front centre outwards to the back.
function spinBand(parent,pts,o={}){
 const seg=o.seg||144,pos=[],nor=[],col=[],tan=[],uv=[],feat=[],idx=[],c=new T.Color(),n=pts.length;
 for(let i=0;i<n;i++){
  const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)],dr=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dr,dy)||1,[r,y,hex,alpha=1,phase=0,weight=1]=pts[i];
  hex.isColor?c.copy(hex):c.set(hex);
  for(let j=0;j<=seg;j++){
   const t=j*2*Math.PI/seg,s=Math.sin(t),k=Math.cos(t);
   pos.push(r*s,y,r*k);nor.push(dy/l*s,-dr/l,dy/l*k);col.push(c.r,c.g,c.b,alpha);tan.push(k,0,-s,1);uv.push(j/seg,i/(n-1));feat.push(phase,weight);
   if(i&&j){const q=i*(seg+1)+j,p=q-seg-1;idx.push(p-1,p,q-1,p,q,q-1)}
  }
 }
 const geo=new T.BufferGeometry();
 for(const [name,data,size] of [['position',pos,3],['normal',nor,3],['color',col,4],['tangent',tan,4],['uv',uv,2],['spinFeature',feat,2]])geo.setAttribute(name,new T.Float32BufferAttribute(data,size));
 geo.setIndex(idx);
 const metal=o.metal??.9,mat=new T.MeshPhysicalMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,metalness:metal,roughness:o.rough??.4,anisotropy:o.aniso??.5,side:o.side??T.FrontSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
 if(o.fanSheet)mat.defines.FAN_SHEET=1;
 if(o.fadeRate)mat.userData.fadeRate=o.fadeRate;
 if(metal>.5)mat.userData.alloy=metal;else mat.userData.plastic=o.env??.72;
 if(o.lowTone)mat.userData.lowTone=o.lowTone;
 const u={spinN:{value:o.N||1},spinLobeA:{value:o.lobeA||0},spinLobeC:{value:o.lobeC||0},spinGrain:{value:o.grain??.06},spinSpeck:{value:o.speck??1},spinGlow:{value:o.glow??.05}};
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,spinU,u);
  s.vertexShader='attribute vec2 spinFeature;varying vec2 vSpinAt,vSpinFeature;\n'+s.vertexShader.replace('#include <begin_vertex>',SPIN_VERTEX);
  s.fragmentShader='varying vec2 vSpinAt,vSpinFeature;uniform float spinArc,spinDir,spinPhase,spinShim,spinN,spinLobeA,spinLobeC,spinGrain,spinSpeck,spinGlow;\n'+
   s.fragmentShader.replace('#include <color_fragment>',SPIN_COLOR).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   totalEmissiveRadiance+=vec3(spinShim*spinGlow*spinGlint*(1.+.5*spinDash));`);
 };
 mat.customProgramCacheKey=()=>'spinBand';
 const mesh=new T.Mesh(geo,mat);mesh.castShadow=false;mesh.receiveShadow=true;mesh.raycast=()=>{};mesh.visible=false;mesh.renderOrder=2;mesh.name='spinBlur';
 parent.add(mesh);return mesh
}
const mixHex=(a,b,f)=>new T.Color(a).lerp(new T.Color(b),Math.max(0,Math.min(1,f)));
// A see-through copy of a finish, for features on their way out.
function fadeFinish(m,cache){
 let f=cache.get(m);
 if(!f){
  f=m.clone();f.transparent=true;
  for(const k of ['onBeforeCompile','customProgramCacheKey'])if(Object.hasOwn(m,k))f[k]=m[k];
  cache.set(m,f)
 }
 return f
}
// Parts of the load that do not go all the way round the shaft, found from the mesh itself: connected pieces with a
// wide angular gap. In a merged mesh they are moved to a mesh of their own.
function splitFeatures(load){
 load.updateWorldMatrix(true,true);
 const home=load.matrixWorld.clone().invert(),rel=new T.Matrix4(),v=new T.Vector3(),meshes=[],out=[],cache=new Map();
 const size={r:0,rear:false};
 load.traverse(o=>{if(o.isMesh&&o.name!=='spinBlur')meshes.push(o)});
 for(const o of meshes){
  const g=o.geometry,p=g.attributes.position,ix=g.index,count=ix?ix.count:p.count,root=[],ids=new Map(),of=new Int32Array(p.count),ang=[];
  rel.multiplyMatrices(home,o.matrixWorld);
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(rel);
   const key=Math.round(v.x*50)+','+Math.round(v.y*50)+','+Math.round(v.z*50);let id=ids.get(key);
   if(id===undefined){id=root.length;ids.set(key,id);root.push(id);const r=Math.hypot(v.x,v.z);ang.push(r>.3?Math.atan2(v.x,v.z):null);size.r=Math.max(size.r,r);if(r>35&&v.y>11)size.rear=true}
   of[i]=id
  }
  const find=i=>{while(root[i]!==i)i=root[i]=root[root[i]];return i},at=i=>of[ix?ix.getX(i):i];
  for(let i=0;i<count;i+=3){const a=find(at(i));root[find(at(i+1))]=a;root[find(at(i+2))]=a}
  const parts=new Map();
  for(let i=0;i<root.length;i++){const k=find(i);let list=parts.get(k);if(!list)parts.set(k,list=[]);if(ang[i]!==null)list.push(ang[i])}
  const loose=new Set();
  for(const [k,list] of parts){
   if(!list.length)continue;list.sort((a,b)=>a-b);
   let gap=list[0]+2*Math.PI-list[list.length-1];for(let i=1;i<list.length;i++)gap=Math.max(gap,list[i]-list[i-1]);
   if(gap>.7)loose.add(k)
  }
  // The etched degree scale is a full ring, but its figures are not: it goes as one.
  const whole=o.material.transparent&&o.material.map;
  if(!loose.size&&!whole)continue;
  const keep=[],move=[];
  for(let i=0;i<count;i+=3){const to=whole||loose.has(find(at(i)))?move:keep;for(let j=0;j<3;j++)to.push(ix?ix.getX(i+j):i+j)}
  let mesh=o;
  if(keep.length){
   const geo=new T.BufferGeometry();for(const k in g.attributes)geo.setAttribute(k,g.attributes[k]);geo.setIndex(move);
   g.dispose();g.setIndex(keep);
   mesh=new T.Mesh(geo,o.material);mesh.position.copy(o.position);mesh.quaternion.copy(o.quaternion);mesh.scale.copy(o.scale);
   mesh.castShadow=o.castShadow;mesh.receiveShadow=o.receiveShadow;mesh.raycast=()=>{};o.parent.add(mesh)
  }
  out.push({mesh,solid:mesh.material,soft:fadeFinish(mesh.material,cache),cast:mesh.castShadow,whole})
 }
 return {features:out,size}
}
// The averaged surfaces of each load. Heights and radii follow the models in bench_props.js.
function loadBands(g,kind){
 const bands=[],add=(pts,o)=>bands.push(spinBand(g,pts,o));
 // The hexagon on a screw head turns into a round nut.
 const nut=(flat,face,back,colour)=>add([[face-.6,face===8.75?-15.64:back-4.04,colour],[face,face===8.75?-15.66:back-4.06,colour],[flat*1.165,face===8.75?-14.6:back-3.1,colour],[flat*1.165,back,colour]],{rough:.3,grain:0,speck:.3});
 if(kind==='fan'){
  const nylon=0x343b45,o={metal:.06,rough:.42,aniso:.7,N:7,lobeA:.82,grain:.12,speck:1.3,glow:.045,side:T.DoubleSide};
  const sheet=(y,share)=>Array.from({length:22},(_,i)=>{
   const r=22.6+31.6*i/21,t=(r-22.5)/32,edge=i===0?.75:i===21?.55:1,tip=Math.exp(-(1-t)*(1-t)/.012);
   // Project the seven twisted chords onto the disc. Split optical depth across both faces.
   const coverage=7*(17+13.5*t)*Math.cos((42-20*t)*Math.PI/180)/(2*Math.PI*r);
   const alpha=1-Math.pow(1-coverage,share);
   return [r,y,mixHex(nylon,0x505a67,.12+.22*t+.28*tip),alpha*edge+.06*tip,.66*t*t-.2*t,1]
  });
  add(sheet(2.6,1.02),{...o,fanSheet:true});add(sheet(-4.2,1.18),{...o,fanSheet:true});
  add([[14,-8.1,nylon,0],[14.6,-8.2,nylon,.32],[20,-8.6,nylon,.32],[20.6,-8.7,nylon,0]],{...o,lobeA:.5});
  add([[53.9,-11.5,0x9aa0a6,0],[54.6,-11.5,0x9aa0a6,.16],[56.8,-11.5,0x9aa0a6,.16],[57.5,-11.5,0x9aa0a6,0]],{speck:.5});
  nut(5,4.7,-17.1,0xc3c8cc)
 }else if(kind==='wheel'){
  const face=0xd3d6d9,dark=0x0c1015;
  // Slot ring: how much of each circle is opening, against the bright web between.
  const seat=r=>-12.1-3.3*Math.pow(Math.max(39.7-r,0)/6.7,1.35);
  add([33.2,33.85,34.3,35,36.3,37.6,38.3,38.75,39.3].map(r=>{
   const d=Math.abs(r-36.3),len=d>2.45?0:7.5-(d>1.3?1.15-Math.sqrt(Math.max(0,1.3225-(d-1.3)**2)):0),open=2*len/(r*Math.PI/6);
   return [r,seat(r)-.14,mixHex(face,dark,open*1.04),r<33.5||r>39?0:1,0,Math.min(1,open*1.4)]
  }),{metal:.5,rough:.52,env:.22,lowTone:.4,N:12,lobeC:.8,grain:.16,speck:1.05,glow:.04});
  // A faint sheen over the turned dish.
  add(Array.from({length:12},(_,i)=>{const r=14.4+17.8*i/11;return [r,-16.62+4.6*(1-(r/32.3)**2)/(1-(14.2/32.3)**2),face,i===0||i===11?0:.3,0,0]}),{rough:.42,grain:.07,speck:.8,glow:.03});
  // Tread: the same crown with its blocks averaged into rings.
  const crown=[[57.5,-15.5],[58.8,-13.8],[59.6,-11.7]];
  const tread=[];for(const [r,y] of crown)tread.push([r+.09,y,0x1a1d23]);
  for(const y of [-7.7,-2.1,3.1,8.7])tread.push([60.09,y-1.3,0x1a1d23],[60.02,y-.8,0x0f1115],[59.9,y-.5,0x0e1014],[58.72,y-.3,0x0e1014],[58.72,y+.3,0x0e1014],[59.9,y+.5,0x0e1014],[60.02,y+.8,0x0f1115],[60.09,y+1.3,0x1a1d23]);
  tread.push([59.69,13.7,0x1a1d23],[58.9,15.8,0x1a1d23],[57.6,17.5,0x1a1d23]);
  add(tread,{fadeRate:1.65,metal:0,rough:.86,aniso:0,grain:.04,speck:.35,glow:.004});
  nut(9,8.75,-11.9,0xe3e6e9)
 }else if(kind==='flywheel'){
  const web=0x8f969d,dark=0x171a1e;
  // Six lightening holes: two bright chamfer circles with the average of hole and web between.
  add([26.4,26.75,27.3,28,29.5,31,32.75,34.5,36,37.5,38.2,38.75,39.1].map(r=>{
   const d=r-32.75,w=Math.abs(d)<6?2*Math.sqrt(36-d*d):0,open=6*w/(2*Math.PI*r),lip=Math.exp(-((Math.abs(d)-5.6)**2)/.35);
   return [r,-6.09,mixHex(mixHex(web,dark,open*1.75),0xd5dade,lip*.45),r<26.5||r>39?0:1,0,Math.min(1,open*2.5)]
  }),{rough:.42,N:6,lobeC:.75,grain:.085,speck:.72,glow:.045});
  // Balancing drillings and the degree scale.
  add([[42.4,-12.05,0xa7aeb5,0],[42.9,-12.05,0x9aa1a9],[44,-12.05,0x8a9198],[46,-12.05,0x8a9198],[47.15,-12.05,0xa7aeb5]],{rough:.4,speck:.8,grain:.08});
  add([[47.15,-12.07,0xa7aeb5],[48,-12.07,0xa1a8ae],[48.7,-12.07,0x8b9298],[49.5,-12.07,0xa4abb2],[50.8,-12.07,0xa7aeb5],[51.3,-12.07,0x959ca3],[52.15,-12.07,0x989fa6]],{fadeRate:2.15,rough:.4,grain:.08,glow:.06});
  // Taper bush: screw and jacking holes, and the keyway.
  add([[9.6,-11.16,0x2c3035],[12.3,-11.16,0x363c42],[13,-11.16,0x454b52],[15.2,-11.16,0x454b52],[15.8,-11.16,0x2a2e33],[18.4,-11.16,0x1f2327],[21,-11.16,0x30353a],[21.7,-11.16,0x454b52]],{rough:.46,metal:.74,N:3,lobeC:0,grain:.1,glow:.02});
  add([[54.08,-1.9,0xf3f1ea,.07],[54.08,-10.2,0xf3f1ea,.07]].reverse(),{metal:0,rough:.55})
 }else{
  const heavy=kind==='dyno60',face=heavy?0x9aa1a8:0xb4bac0,iron=0x6a7179,dark=0x23272c;
  // Twelve obround slots.
  add([23.4,24.1,25.2,27,30.6,34,36,37.1,37.9].map(r=>{
   const d=Math.abs(r-30.6),w=d<3.5?6:d<6.5?2*Math.sqrt(9-(d-3.5)**2):0,open=12*w/(2*Math.PI*r);
   return [r,-9.29,mixHex(face,dark,open*1.45),r<24||r>37.2?0:1,0,Math.min(1,open*2)]
  }),{rough:.4,N:12,lobeC:.7,grain:.12,glow:.07});
  bands[bands.length-1].material.userData.solidDisc=true;
  add([[37.8,-9.27,face,0],[38.6,-9.27,face,.6],[39.2,-9.27,face,0]],{grain:.1});
  // Sixteen rim vanes, seen from the face and from the side, on each rotor.
  add([[39.75,-9.16,iron,.4],[43.3,-9.16,iron,.55],[43.4,-4.7,iron,.55]],{metal:.76,rough:.46,N:16,lobeA:.6,grain:.1});
  if(heavy)add([[43.4,11.7,iron,.55],[43.3,16.16,iron,.55],[39.75,16.16,iron,.4]],{metal:.76,rough:.46,N:16,lobeA:.6,grain:.1});
  // Six black hub screws blend into a dark ring on the flange.
  add([[13.9,-11.66,0xc0c7ce,.2],[14.4,-14.34,0x4a5057,.62],[17.4,-14.36,0x3a4046,.62],[20.4,-14.34,0x4a5057,.62],[20.9,-11.66,0xc0c7ce,.2]],{rough:.34,N:6,lobeA:.4,grain:.05});
  add([[21.3,-9.26,face,0],[22.5,-9.26,face,.55],[23.6,-9.26,face,0]],{speck:1.2,grain:.12});
  nut(5,4.7,-18.9,0xc3c8cc)
 }
 return bands
}
function prepareLoadBlur(load){
 const {features,size}=splitFeatures(load),kind=size.r>58.5?'wheel':size.r>55.5?'fan':size.r>50?'flywheel':size.rear?'dyno60':'dyno45';
 // The moving parts of each load sit on an inner group, a little off the load centre.
 const g=new T.Group();g.position.y={wheel:-1,fan:-.6,flywheel:-.4}[kind]||0;load.add(g);
 const bands=loadBands(g,kind);
 // Match the reflections the loader gave this load for the current graphics tier.
 let ref=null;load.traverse(o=>{if(!ref&&o.isMesh&&o.name!=='spinBlur'&&o.material.userData.alloy)ref=o.material});
 for(const q of bands){
  const m=q.material;
  if(m.userData.alloy){if(ref)m.envMapIntensity=ref.envMapIntensity}
  else m.envMapIntensity=(ref?ref.envMapIntensity/1.12:1)*m.userData.plastic
 }
 return {features,bands,kind}
}
const spinEase5=x=>{x=Math.max(0,Math.min(1,x));return x*x*x*(x*(x*6-15)+10)};
const SPIN_RPM_FULL={dyno60:950,dyno45:950,wheel:1070,fan:1300,flywheel:1330,bare:1320};
// During the crossfade fill recessed depth gradually, independently of surface colour.
// Orthographic projection keeps the silhouette fixed. Only a partly faded shaft or
// slotted disc needs this colourless draw, sharing the existing geometry.
function blendSpinDepth(surface,alpha,travel){
 const depth=surface.material;
 const t=spinEase5((alpha-.035)/.94);
 depth.depthWrite=t===1;
 let mask=surface.children[0];
 if(t<=0||t>=1){if(mask)mask.visible=false;return}
 if(!mask){
  const mat=new T.ShaderMaterial({
   transparent:true,colorWrite:false,depthWrite:true,uniforms:{recess:{value:0}},
   vertexShader:`uniform float recess;
    void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     p.z-=recess;
     gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:'void main(){gl_FragColor=vec4(0.);}'
  });
  mask=new T.Mesh(surface.geometry,mat);mask.name='spinBlur';mask.raycast=()=>{};
  mask.renderOrder=3;surface.add(mask)
 }
 mask.layers.mask=surface.layers.mask;mask.visible=true;
 mask.material.uniforms.recess.value=travel*(1-t)
}
function showBlur(set,bIn,bOut){
 // Translucent blur bands normally leave depth alone (renderOrder=2),
 // and fading features use depthWrite=false on translucent fades so blades never punch a solid SSAO silhouette
 // through the blur disc and then vanish abruptly when depthWrite toggles.
 // Complete the keyseat fade before its narrow edges can strobe.
 const bandAlpha=spinEase5(set.slot?.length ? bIn*1.54 : bIn),baseFade=spinEase5(bOut);
 for(const q of set.features){
  const m=q.mesh;
  // The 2-degree scale is the flywheel's transparent mapped ring.
  const bladeFade=set.kind==='flywheel'&&q.whole?spinEase5(bOut*2.15):baseFade;
  const bladeAlpha=Math.pow(1-bladeFade,1.08),fading=bladeFade>0.002;
  m.material=fading?q.soft:q.solid;
  m.renderOrder=fading?1:0;
  m.visible=bladeAlpha>.005;
  if(fading){
   q.soft.opacity=bladeAlpha;
   q.soft.depthWrite=false;
   q.soft.metalness=q.solid.metalness;
   q.soft.envMapIntensity=q.solid.envMapIntensity;
  }
  const cast=q.cast&&bladeFade<.55;
  if(m.castShadow!==cast){m.castShadow=cast;renderer.shadowMap.needsUpdate=true}
 }
 for(const q of set.bands){
  const m=q.material;
  const alpha=m.userData.fadeRate?spinEase5(bIn*m.userData.fadeRate):bandAlpha;
  q.visible=alpha>.003;
  m.opacity=alpha;
  if(set.slot?.length){
   blendSpinDepth(q,bandAlpha,5);
  }
  else if(m.userData.solidDisc)blendSpinDepth(q,bandAlpha,11);
  // As on the parts themselves: without the studio reflections, metals keep a diffuse share.
  if(m.userData.alloy)m.metalness=quality&&studio?m.userData.alloy:.19;
  m.color.setScalar(quality?1:m.userData.lowTone??1)
 }
 for(const m of set.slot||[])m.visible=bandAlpha<.985;
 set.bIn=bIn;set.bOut=bOut;set.b=bandAlpha;set.quality=quality
}
// Preserve the actual bore and light the turned envelope like the underlying shaft.
// Close profile points bound the bevel normals so highlights do not spill across the face.
function shaftStreaks(parent,y0,barrel){
 const profile=[[1.6,-.045],[1.7,-.045],[8.78,-.045],[8.92,-.04],[9.01,-.002],[9.09,.07],[9.44,.42],[9.52,.51],[9.56,.62],[9.56,.78],
  [9.56,38.68],[9.56,38.8],[9.25,39],[9.25,39.5],[9.56,39.7],[9.56,39.83],[9.56,42],[9.56,42.1],
  [10.58,42.45],[10.98,42.8],[10.98,43],[10.98,49.6]];
 const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),128);
 // Run the anisotropic finish radially across the face and lengthwise along the barrel.
 const {position,normal}=geo.attributes,tangents=[];
 for(let i=0;i<position.count;i++){
  const k=-normal.getY(i)/profile[i%profile.length][0];
  tangents.push(k*position.getX(i),Math.hypot(normal.getX(i),normal.getZ(i)),k*position.getZ(i),1);
 }
 geo.setAttribute('tangent',new T.Float32BufferAttribute(tangents,4));
 const mat=new T.MeshPhysicalMaterial({transparent:true,opacity:0,depthWrite:false,roughness:.235,
  // The profile clears the steel. Slope bias at grazing angles corrupts AO along the rim.
  anisotropy:.38,polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-2});
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec4 vTurn;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec3 axis=mat3(modelViewMatrix)*vec3(0.,1.,0.);
   vec3 radial=mat3(modelViewMatrix)*vec3(position.x,0.,position.z);
   vec3 across=cross(axis,radial-mvPosition.xyz);
   float u=dot(normalize(radial),across)/max(.001,length(across));
   vTurn=vec4(u,position.y,position.xz);`);
  s.fragmentShader='varying vec4 vTurn;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float u=vTurn.x,y=vTurn.y;
   float py=max(fwidth(y),.001),pu=max(fwidth(u),.001);
   float lines=.19*(1.-smoothstep(.008,.024+pu,abs(u+.18)))
              +.27*(1.-smoothstep(.004,.014+pu,abs(u-.43)))
              +.13*(1.-smoothstep(.003,.012+pu,abs(u-.56)));
   float rings=.08*(1.-smoothstep(.04,.11+py,abs(y-6.2)))
              -.09*(1.-smoothstep(.03,.1+py,abs(y-6.65)))
              -.07*(1.-smoothstep(.03,.12+py,abs(y-34.6)));
   float wall=smoothstep(.02,.62,y);
   // Cover the sharp lip first. The remaining keyseat narrows softly during spin-up.
   float slotEdge=max(length(vec2(vTurn.z,max(0.,y-34.)))-3.,6.-vTurn.w);
   float lip=1.-smoothstep(.35,2.9,abs(slotEdge));
   float veil=smoothstep(.015,.70,opacity);
   diffuseColor.a=mix(opacity,1.,veil*mix(1.-smoothstep(1.,9.,y),1.,lip));
   diffuseColor.a=mix(diffuseColor.a,1.,smoothstep(.26,.96,opacity));
   float grain=mix(length(vTurn.zw),y,wall);
   rings+=.035*sin(grain*7.3)*sin(grain*2.)*(1.-smoothstep(.08,.32,fwidth(grain)));
   outgoingLight*=.88+rings*(1.-smoothstep(.12,.5,py));
   outgoingLight/=1.+.28*outgoingLight;
   outgoingLight+=wall*lines*(1.-smoothstep(.025,.12,pu))*(.12+min(outgoingLight,vec3(.65)));
   #include <opaque_fragment>`);
 };
 mat.customProgramCacheKey=()=>'shaftStreaks';
 const mesh=new T.Mesh(geo,mat);mesh.position.y=y0;mesh.receiveShadow=true;
 mesh.raycast=()=>{};mesh.visible=false;mesh.renderOrder=2;mesh.name='spinBlur';
 mesh.onBeforeRender=()=>{
  const src=barrel.material;
  mat.color.copy(src.color).multiplyScalar(.87);
  mat.metalness=src.metalness;mat.envMapIntensity=src.envMapIntensity;
 };
 parent.add(mesh);return mesh
}

function prepareBlur(){
 const kw=G.shaft.getObjectByName('shaftKeywayGroove');
 const keys=kw?[kw]:G.shaft.children.filter(q=>q.isMesh&&q.visible&&q.userData.mat==='brushed.al');
 const features=[],bands=[],cache=new Map();
 for(const q of keys){
  if(!kw)features.push({mesh:q,solid:q.material,soft:fadeFinish(q.material,cache),cast:q.castShadow});
  const p=q.geometry.attributes.position,o=q.position;let y0=1e9,y1=-1e9;
  for(let i=0;i<p.count;i++){const y=p.getY(i)+o.y;y0=Math.min(y0,y);y1=Math.max(y1,y)}
  // the keyseat is blurred into the barrel, so the band takes the barrel's colour, not the bright milled floor's
  const barrel=kw?G.shaft.children.find(m=>m.isMesh&&m!==kw&&m.userData.mat==='turned.steel'&&m.material.map):null,src=barrel||q;
  const c=src.material.color,shade=k=>c.clone().multiplyScalar(k);
  const rBand=kw?9.54:9.6;
  if(kw){bands.push(shaftStreaks(G.shaft,y0,src))}else{
  const band=spinBand(G.shaft,[[rBand,y0,shade(.46)],[rBand,y0+1.2,shade(.26)],[rBand,(y0+y1)/2,shade(.34)],[rBand,y1-1.2,shade(.26)],[rBand,y1,shade(.46)]],{metal:.9,rough:.24,grain:.4,speck:1.6,glow:.03,seg:96});
  band.material.envMapIntensity=src.material.envMapIntensity*.82;band.material.userData.lowTone=2.3;bands.push(band);
  }

 }
 const slot=kw?G.shaft.children.filter(m=>m.name.startsWith('shaftKeyway')):[];
 bareBlur={features,bands,slot,kind:'bare',b:0,bIn:0,bOut:0}
}
function blurShaft(rpm,dt){
 // Feature-count-aware overlapping quintic crossfade:
 // trailing blur streaks emerge whisper-soft right above idle (4%..95% of rpmFull) while discrete blades
 // dissolve gradually across 20%..115% of rpmFull with zero abrupt boundary or depth/shadow pop.
 const v=Math.abs(rpm),load=G.shaft.getObjectByName('shaftLoadRot')||null;
 let changed=false;
 if(load!==blurLoad){
  // The old load took its blur surfaces with it when it was released.
  blurLoad=load;loadBlur=load?prepareLoadBlur(load):null;changed=true;sceneVersion++;spinKey='';dirty=true
 }
 const activeKind=loadBlur?.kind||'bare',rpmFull=SPIN_RPM_FULL[activeKind]||1300;
 const bIn=Math.max(0,Math.min(1,(v-rpmFull*.035)/(rpmFull*.86)));
 const bOut=Math.max(0,Math.min(1,(v-rpmFull*.10)/(rpmFull*.95)));
 spinU.spinArc.value=Math.min(1.15,v/rpmFull);spinU.spinDir.value=rpm<0?-1:1;
 const shimRamp=spinEase5((v-rpmFull*.35)/(rpmFull*2.2));
 spinU.spinShim.value=spinEase5(bIn)*(.03+.13*shimRamp);
 // The glints go round far slower than the shaft, faster the faster it turns, so they never stand or run backwards.
 spinDrift=(spinDrift+(rpm<0?-1:1)*Math.min(dt,.05)*2*Math.PI*(bIn>.01?.25+1.95*Math.min(1,v/5000):0))%(2*Math.PI);
 spinU.spinPhase.value=spinDrift-G.shaft.rotation.y;
 for(const set of [bareBlur,loadBlur])if(set&&(set.bIn!==bIn||set.bOut!==bOut||set.quality!==quality||changed&&set===loadBlur)){showBlur(set,bIn,bOut);changed=true}
 // Once the keyway is covered the envelope is axially symmetric. Keep its
 // tessellation stationary to avoid subpixel crawl at the edge of the chamfer.
 if(bareBlur?.slot?.length)bareBlur.bands[0].rotation.y=bareBlur.b===1?-G.shaft.rotation.y:0;
 spinB=spinEase5(bIn)*.5+spinEase5(bOut)*.5;
 if(changed)spinDirty=true
}
// ---- Motor faults ----
// The engine only knows a healthy motor, so what a wrong lead does to the shaft is laid over its step.
const jitter={t:0,off:0,stallMs:0,cutoff:false};
{
 const step=ev.tickPhysics.bind(ev),status=ev._updateMotorStatusText.bind(ev);
 // Signal landed on +5 V: the controller reads full scale and refuses to start (high-pedal disable).
 ev._updateMotorStatusText=()=>{status();if(ev.circuit?.gasFault==='high'&&ev.derived.controllerOn){ev.motor.throttleV=5;ev.motor.pedalLock=true}};
 ev.tickPhysics=ms=>{
  const c=ev.circuit,m=ev.motor,a0=m.angleDeg,pedal=ev.hw.pedalPct;
  if(c?.gasFault==='high')ev.hw.pedalPct=0;
  // The fault-test slider is a separate electrical load. The dyno preset already loads the shaft.
  const preset=ev.specs.shaftLoad==='dyno60'?45:ev.specs.shaftLoad==='dyno45'?25:0;
  m.testLoadA=Math.max(0,wiring.load-preset);
  step(ms);
  ev.hw.pedalPct=pedal;
  if(c?.gasFault==='high')ev._updateMotorStatusText();
  const kind=c?.motorFault,d=ev.derived,eff=pedal<=4||m.pedalLock?0:(pedal-4)/96;
  const dtRaw=Math.max(0,Math.min(100,ms))/1000;
  if(!kind||!d.controllerOn||pedal<=4){
   const wasCut=jitter.cutoff||m.stallCutoff;
   jitter.t=jitter.off=jitter.stallMs=0;jitter.cutoff=false;m.stallCutoff=false;m.shake=0;m.shakeVec=null;
   jitter.rt=0;m.runShakeVec=null;
   if(wasCut&&typeof update==='function')update();
   return;
  }
  jitter.rt=0;m.runShakeVec=null;
  if(!d.motorCanDrive||!eff){jitter.t=jitter.off=jitter.stallMs=0;jitter.cutoff=false;m.stallCutoff=false;m.shake=0;m.shakeVec=null;return}
  const locked=kind!=='stutter'&&kind!=='judder';
  // Real Kelly KBS-X start-up protection (LED 2,1): cut output if motor fails to reach 25 eRPM within ~2.5 s.
  if(locked){
   if(jitter.cutoff){
    m.stallCutoff=true;m.shake=0;m.shakeVec=null;m.rpm=0;m.targetRpm=0;m.estCurrentA=0;m.driveW=0;m.mechanicalW=m.regenA=m.shaftW=m.lossW=0;
    return;
   }
   jitter.stallMs+=Math.max(0,Math.min(100,ms));
   if(jitter.stallMs>=2500){
    jitter.cutoff=true;m.stallCutoff=true;jitter.off=0;m.shake=0;m.shakeVec=null;m.rpm=0;m.targetRpm=0;m.estCurrentA=0;m.driveW=0;m.mechanicalW=m.regenA=m.shaftW=m.lossW=0;
    dirty=true;if(typeof update==='function')update();
    return;
   }
  }else{jitter.stallMs=0;jitter.cutoff=false;m.stallCutoff=false}
  const dt=dtRaw,t=jitter.t+=dt;
  // Power-curve scaling so low throttle produces a gentle low-rate tremble while higher throttle/RPM
  // ramps markedly into harsh, high-frequency high-current cogging shudder.
  const p=Math.pow(eff,1.2);
  const snap=x=>Math.tanh(2.45*x)/.985;
  // Integrate phase cleanly so frequency sweeps with throttle/RPM never glitch or phase-jump.
  const dir=d.kellyRev?-1:1;
  const kick=Math.exp(-t*13.5)*Math.sin(2*Math.PI*22*t)*(.30+.70*p);
  let off=0,sx=0,sz=0,ry=0;
  if(kind==='hold'){
   const f1=18+38*eff,f2=31+42*eff;
   jitter.p1=(jitter.p1||0)+2*Math.PI*f1*dt;
   jitter.p2=(jitter.p2||0)+2*Math.PI*f2*dt;
   const cog=snap(Math.sin(jitter.p1)+.48*Math.sin(jitter.p1*2+.72)+.25*Math.sin(jitter.p2+1.35));
   const buzz=Math.sin(jitter.p2*1.45+.9)+.48*Math.sin(jitter.p1*2.6+2.1);
   off=(1.2+9.2*p)*cog+(.38+2.8*p)*Math.sin(jitter.p2+1.15)+10.5*kick*dir;
   ry=-((.0018+.0165*p)*snap(Math.sin(jitter.p1+.18)+.44*Math.sin(jitter.p2+1.05))+.014*kick*dir);
   sx=(.08+.62*p)*(cog+.52*buzz);
   sz=Math.max(-.09,(.035+.32*p)*(Math.sin(jitter.p1*2+.85)+.48*Math.sin(jitter.p2*1.8+.4)));
  }else if(kind==='stall'){
   const f1=22+36*eff,f2=42+44*eff;
   jitter.p1=(jitter.p1||0)+2*Math.PI*f1*dt;
   jitter.p2=(jitter.p2||0)+2*Math.PI*f2*dt;
   const cog=snap(Math.sin(jitter.p1)+.42*Math.sin(jitter.p2+.6));
   off=(.85+5.8*p)*cog+8.4*kick*dir;
   ry=-((.0014+.0115*p)*cog+.011*kick*dir);
   sx=(.06+.44*p)*(cog+.52*Math.sin(jitter.p2+1.3));
   sz=Math.max(-.075,(.025+.24*p)*Math.sin(jitter.p2+.5));
  }else{
   const rpmC=Math.abs(m.rpm)||0;
   const f1=8.5+22*eff+rpmC*.10,f2=f1*2.05;
   jitter.p1=(jitter.p1||0)+2*Math.PI*f1*dt;
   jitter.p2=(jitter.p2||0)+2*Math.PI*f2*dt;
   const lurch=snap(Math.sin(jitter.p1)+.54*Math.sin(jitter.p2+1.15)-.30*Math.sin(jitter.p1*3+.4));
   off=(1.8+13.5*p)*lurch+(.7+4.8*p)*Math.sin(jitter.p2*1.6+1.6);
   ry=-((.0018+.0155*p)*lurch);
   sx=(.07+.58*p)*(lurch+.40*Math.sin(jitter.p2*1.7+.8));
   sz=Math.max(-.085,(.03+.28*p)*Math.sin(jitter.p2+.7));
  }
  const creep=locked?0:dir*90*eff,move=off-jitter.off+creep*dt;jitter.off=off;
  // rpm carries only the net speed: the engine reads a negative value as turning against the gear and locks the pedal.
  if(dt){m.angleDeg=((a0+move)%360+360)%360;m.rpm=creep/6}
  m.targetRpm=0;
  // Current limiting under a failed commutation is independent of the healthy speed loop.
  const nomV=ev.specs.batteryV||48,rInt=nomV<=44?.122:nomV>=52?.088:.098;
  m.estCurrentA=.06+(locked?24:14)*eff;
  m.busV=d.busV=Math.max(0,nomV-rInt*(m.estCurrentA+(1.44+m.controlW/.9)/(nomV*.9)));
  m.packCurrentA=m.estCurrentA+(1.44+m.controlW/.9)/Math.max(12,m.busV);
  m.driveW=m.estCurrentA*m.busV;m.mechanicalW=m.regenA=m.shaftW=0;m.lossW=m.driveW;
  m.shake=sx;
  m.shakeVec={x:sx,z:sz,ry};
  dirty=true
 };
}
let motorShaking=false,plcLeds;
function shakeMotor(){
 const sv=ev.motor.shakeVec,s=ev.motor.shake||0,active=!!(s||(sv&&(sv.x||sv.z||sv.ry)));
 if(!motion.motor||!active&&!motorShaking)return;
 sceneVersion++;motorShaking=active;
 const base=motion.motor.pos;
 if(!active){
  G.motor.rotation.y=0;
  G.motor.position.set(base.x,base.y,base.z);
  dirty=true;return;
 }
 const ry=sv?.ry||0,sx=sv?sv.x:s,sz=sv?.z||0;
 // Pivot torsional reaction roll around the motor shaft centerline (in G.motor local space) so the housing
 // twists tightly against its bench mounts instead of swinging around the world origin.
 const cx=G.shaft?G.shaft.position.x:547,cz=G.shaft?G.shaft.position.z:66;
 const c=Math.cos(ry),sn=Math.sin(ry);
 G.motor.rotation.y=ry;
 G.motor.position.set(
  base.x+(cx-(cx*c+cz*sn))+sx,
  base.y,
  base.z+(cz-(-cx*sn+cz*c))+sz
 );
 dirty=true
}
function moveParts(dt,time){
 const h=ev.hw,d=ev.derived,m=ev.motor,p=ev.plc;
 springMoved=footMoved=false;
 moveBodies(dt);stepCovers(dt);stepBoxScrews(dt);soundFrame(d,m);
 G.breaker.rotation.x=.50-1.00*spring('breaker',+h.breakerA2,dt,68,.72);
 if(lastDialPeriod!==ev.flasher.periodMs){lastDialPeriod=ev.flasher.periodMs;springMoved=true}
 G.dial.rotation.x=(805-ev.flasher.periodMs)*.0035;
 G.fuseLink.visible=!wiring.blown;
 for(const m of G.mcbFlag.children)m.material.color.set(h.breakerA2?0xe53722:0x23804b);
 for(const k of ['start','D','N','R','hazard']){
  // A held plunger returns immediately on release. Keep a short stroke for taps.
  const u=springs[k]??={x:0,v:0},end=pressed[k];
  if(end===Infinity&&!u.held){u.held=true;u.minEnd=time+58}
  if(u.held&&end!==Infinity){u.release=end;u.held=false}
  // UI click pulses last 110 ms. A tap entirely between frames still gets a stroke.
  const dn=+(end===Infinity||(end>time&&(end===u.release?time<u.minEnd:end-time>52)));
  G[k].position.z=79-3.1*spring(k,dn,dt,dn?86:68,dn?.92:.84);
 }
 G.light.rotation.z=-Math.PI/2*spring('light',+h.lampSw,dt,58,.76);
 G.turn.rotation.z=Math.PI/4*spring('turn',h.turnPos==='L'?1:h.turnPos==='R'?-1:0,dt,56,.76);
 const brkAmt=ev.specs?.brakeType==='analog'?(h.brakePct||(h.brakeSw?100:0))/100:+h.brakeSw;
 const brkTr=spring('brake',brkAmt,dt,56,.88);
 G.brake.rotation.z=.23*brkTr+(limitSwitch?.turn||0);
 if(G.analogBrakePedal&&G.analogBrakeLink){
  G.analogBrakePedal.rotation.x=-.285*brkTr;
  G.analogBrakeLink.rotation.x=linkAngle(.285*brkTr);
 }
 const travel=spring('pedal',h.pedalPct/100,dt,60,.95);G.pedal.rotation.x=-.285*travel;G.link.rotation.x=linkAngle(.285*travel);
 G.mc.position.z=122-3.8*spring('mc',+d.mcMainClosed,dt,d.mcMainClosed?90:58,d.mcMainClosed?.88:.78);
 if(springMoved)renderer.shadowMap.needsUpdate=true;
 G.shaft.rotation.y=m.angleDeg*Math.PI/180;blurShaft(m.rpm,dt);shakeMotor();
 if(typeof window._evUpdateShaftLoadVisual==='function')window._evUpdateShaftLoadVisual(wiring.load||0,m.rpm);
 if(Math.abs(m.rpm)>1)spinDirty=true;
 const glow=(k,on,color)=>{const tag=on?color:0;if(!G[k]||G[k].userData.on===tag)return;G[k].userData.on=tag;dirty=true;for(let mesh of G[k].children)if(mesh.material?.emissive)mesh.material.emissive.set(tag)};
 const lampsNow=shownLamps();
 for(const [key,on] of Object.entries(lampsNow))glow('L'+key,on,['left','right'].includes(key)?0xffb200:['power','start','n','lamp'].includes(key)?0x26ff6f:0xff2416);
 for(const key of plcLeds??=Object.keys(G).filter(k=>k.startsWith('P0')))glow(key,p[key],0xffb900);
 glow('ssr',d.ssrOn,0xff2100);
 const kLed=kellyLedState(time);
 glow('ctrlLed',kLed.lit,kLed.mode==='green'?0x26ff6f:0xff2412);
 for(let i=0;i<2;i++){glow('pwr'+i,d.bus24,0x37ff79);for(let j=0;j<4;j++)glow('relay'+i+j,!!d[(i?'b8Ch':'a6Ch')+(j+1)],0xff1005)}
 updateLedLights(d,lampsNow,kLed)
}
// Real Kelly KBS-X single bi-color status LED state & blink pattern (Manual V4.3 Table 1).
function kellyLedState(timeMs=performance.now()){
 const d=ev.derived,c=ev.circuit,m=ev.motor;
 if(!d?.controllerOn)return {mode:'off',lit:false,code:null,sym:'',key:'off'};
 let code=null,key='ok';
 if(c?.bat?.series){code=[1,2];key='ov'}
 else if(c?.hallRevPol){code=[2,2];key='v5'}
 else if(c?.hall===false||c?.hallPowerFault||c?.hallBad||c?.hallPwrCross||/Hall sensor 5V|Hall power|Hall wires/i.test(c?.diag||'')){code=[4,2];key='hall'}
 else if(m?.stallCutoff||c?.phaseHallMismatch||c?.motorFault==='hold'||c?.motorFault==='stall'||c?.phases===false){code=[2,1];key='stall'}
 else if(m?.pedalLock){code=[2,4];key='throttle'}
 else if(d.busV>0&&d.busV<18){code=[1,3];key='uv'}
 if(!code)return {mode:'green',lit:true,code:null,sym:'',key:'ok'};
 const [a,b]=code,pulse=170,gap=520,pause=1180;
 const g1=a*pulse*2-pulse,g2=b*pulse*2-pulse,cycle=g1+gap+g2+pause;
 const t=((timeMs%cycle)+cycle)%cycle;
 let lit=false;
 if(t<g1)lit=(t%(pulse*2))<pulse;
 else if(t>=g1+gap&&t<g1+gap+g2)lit=((t-g1-gap)%(pulse*2))<pulse;
 const sym='•'.repeat(a)+'  '+'•'.repeat(b);
 return {mode:'red',lit,code,sym,key};
}
window.kellyLedState=kellyLedState;
let ledLights=null;
function prepareLedLights(){
 if(ledLights)return;
 const mk=(col,dist)=>{const l=new T.PointLight(col,0,dist,2);l.castShadow=false;scene.add(l);return l};
 const mkHalo=(color,size,pos)=>{
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,'rgba(255,255,255,.95)');r.addColorStop(.22,'rgba(255,140,110,.55)');r.addColorStop(.55,'rgba(255,40,20,.16)');r.addColorStop(1,'rgba(255,20,0,0)');
  g.fillStyle=r;g.fillRect(0,0,64,64);
  const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),color,transparent:true,opacity:.72,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
  s.userData.size=size;s.scale.setScalar(size);s.position.copy(pos);s.visible=false;s.raycast=()=>{};scene.add(s);return s
 };
 const ctrl=new T.SpotLight(0xff2814,0,58,Math.PI*.44,.88,2);
 ctrl.castShadow=false;ctrl.position.set(235,-1123.2,9.2);ctrl.target.position.set(235,-1144,0);
 scene.add(ctrl,ctrl.target);ctrl.updateMatrixWorld();ctrl.target.updateMatrixWorld();
 const ssr=mk(0xff2410,38);ssr.position.set(134,-1100,30.2);
 const relA=mk(0xff2010,36);relA.position.set(164.9,-289,36.5);
 const relB=mk(0xff2010,36);relB.position.set(302,-748.4,36.5);
 const boxes4=[mk(0x26ff6f,135),mk(0x26ff6f,135),mk(0xff2818,135),mk(0xffb200,135)];
 const ctrlHalo=mkHalo(0xff3b22,12.5,V(235,-1124.8,9.1));
 const ssrHalo=mkHalo(0xff3018,7.5,V(134,-1100,27.6));
 const lampHalos={};
 for(const [k,col] of [['power',0x2cff78],['start',0x2cff78],['d',0xff3422],['n',0x2cff78],['r',0xff3422],['brake',0xff3422],['lamp',0x2cff78],['revLight',0xff3422],['left',0xffbe18],['right',0xffbe18]]){
  const s=mkHalo(col,42,V());s.material.opacity=.36;lampHalos[k]=s
 }
 ledLights={ctrl,ssr,relA,relB,boxes4,ctrlHalo,ssrHalo,lampHalos,state:{}};
}
function updateLedLights(d,lamps,kLed){
 if(!ledLights)return;
 const setL=(key,light,on,intensity,col,pos)=>{
  const k=on?`${intensity}|${col}|${pos?pos.x.toFixed(1)+','+pos.y.toFixed(1)+','+pos.z.toFixed(1):''}`:'0';
  if(ledLights.state[key]===k)return;
  ledLights.state[key]=k;
  light.intensity=on?intensity:0;
  if(on){if(col!=null)light.color.setHex(col);if(pos)light.position.copy(pos)}
  light.updateMatrixWorld();dirty=true
 };
 const kl=kLed||kellyLedState(),cOn=kl.lit,cHex=kl.mode==='green'?0x26ff6f:0xff2814,hHex=kl.mode==='green'?0x34ff88:0xff3b22,sOn=!!d.ssrOn;
 setL('ctrl',ledLights.ctrl,cOn,kl.mode==='green'?340:460,cHex);
 if(ledLights.ctrlHalo.visible!==cOn||ledLights.ctrlHalo.material.color.getHex()!==hHex){
  ledLights.ctrlHalo.visible=cOn;ledLights.ctrlHalo.material.color.setHex(hHex);dirty=true
 }
 setL('ssr',ledLights.ssr,sOn,110,0xff2410);
 if(ledLights.ssrHalo.visible!==sOn){ledLights.ssrHalo.visible=sOn;dirty=true}
 // Relay modules A6 & B8: illuminate translucent housing when channel LEDs are active.
 const relPos=(prefix,chKeys)=>{
  let x=0,y=0,z=0,n=0;
  for(let j=0;j<4;j++)if(d[chKeys+''+(j+1)]&&G[prefix+j]){
   const c=new T.Box3().setFromObject(G[prefix+j]).getCenter(V());x+=c.x;y+=c.y;z+=c.z;n++
  }
  if(n)return {on:true,col:0xff1c0c,inten:110,pos:V(x/n,y/n,z/n+4.5)};
  return {on:false,col:0,inten:0,pos:null}
 };
 const rA=relPos('relay0','a6Ch');
 setL('relA',ledLights.relA,rA.on,rA.inten,rA.col,rA.pos);
 const rB=relPos('relay1','b8Ch');
 setL('relB',ledLights.relB,rB.on,rB.inten,rB.col,rB.pos);
 // Four indicator control boxes: cast real green/red/amber glow onto bezels & box lids.
 const lampSpecs=[
  [['power',0x26ff6f],['start',0x26ff6f]],
  [['d',0xff2416],['n',0x26ff6f],['r',0xff2416]],
  [['brake',0xff2416],['lamp',0x26ff6f],['revLight',0xff2416]],
  [['left',0xffb200],['right',0xffb200]]
 ];
 lampSpecs.forEach((grp,idx)=>{
  let x=0,y=0,z=0,r=0,g=0,b=0,n=0;
  for(const [k,hex] of grp){
   const halo=ledLights.lampHalos[k],lit=!!(lamps[k]&&G['L'+k]);
   if(lit){
    const box=new T.Box3().setFromObject(G['L'+k]),c=box.getCenter(V());
    x+=c.x;y+=c.y;z+=box.max.z+4;
    r+=(hex>>16)&255;g+=(hex>>8)&255;b+=hex&255;n++;
    if(halo){halo.position.set(c.x,c.y,box.max.z+1.5);halo.updateMatrixWorld();if(!halo.visible){halo.visible=true;dirty=true}}
   }else if(halo&&halo.visible){halo.visible=false;dirty=true}
  }
  const col=n?((Math.round(r/n)<<16)|(Math.round(g/n)<<8)|Math.round(b/n)):0;
  setL('b'+idx,ledLights.boxes4[idx],n>0,n>0?Math.min(4200,2900+650*(n-1)):0,col,n?V(x/n,y/n,z/n):null)
 })
}
