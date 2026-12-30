// Loose leftovers on the four benches: offcuts, hardware and spare parts lying where they were dropped.
// Coordinates in mm, Z up, seeded so every visit finds the same mess. Separate from bench_props.js.
;(() => {
'use strict';
const floor=-12.25,pi=Math.PI,tau=2*pi;
const sets=Object.create(null);
const KEEP=[-90,-1400,1270,520];
const baseSync=window._evSyncBenchProps,baseDispose=window._evDisposeBenchProps;

function seeded(n){return ()=>{n=(n+0x6D2B79F5)|0;let t=Math.imul(n^(n>>>15),1|n);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296}}
const PALETTE={
 red:[0xb92a24,.55,0],black:[0x1c2026,.6,0],yellow:[0xdfa712,.55,0],blue:[0x2467a8,.55,0],
 green:[0x2f7d4f,.6,0],amber:[0xd98a18,.42,0],white:[0xd9d8d2,.62,0],grey:[0x9a9fa4,.7,0],
 enclosure:[0xc6cbd1,.64,0],kraft:[0xa88a64,.85,0],
 copper:[0xc67c46,.30,.88],thread:[0x3a4046,.5,.75],tin:[0xb9bfc4,.32,.85],zinc:[0x8f979f,.4,.85],brass:[0xc59a4c,.34,.85],
 dark:[0x484e56,.42,.8],
 // Hook-up wire: red/black matte thick silicone power wire vs yellow satin thin-wall 1.0 SQ PVC wire.
 pvcRed:[0x8f1d22,.64,0],pvcBlack:[0x15171a,.64,0],pvcYellow:[0xc7a02c,.44,0]
};
const WIRE={red:['pvcRed',1.6],black:['pvcBlack',1.6],yellow:['pvcYellow',1.15]};
// Collects every piece by material and welds each material into one mesh.
function bag(){
 const lists=Object.create(null);
 const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),one=new T.Vector3(1,1,1);
 function add(name,geo,frame){
  if(frame)geo.applyMatrix4(frame);
  (lists[name]??=[]).push(geo);
 }
 function at(x,y,z,yaw=0,pitch=0,roll=0){
  e.set(roll,pitch,yaw,'ZYX');q.setFromEuler(e);
  return m.compose(new T.Vector3(x,y,z),q,one).clone();
 }
 function build(group,materials){
  for(const [name,list] of Object.entries(lists)){
   let n=0,t=0;for(const g of list){n+=g.attributes.position.count;t+=g.index?g.index.count:g.attributes.position.count}
   const pos=new Float32Array(3*n),nor=new Float32Array(3*n),idx=new Uint32Array(t);let v=0,i=0;
   for(const g of list){
    pos.set(g.attributes.position.array,3*v);nor.set(g.attributes.normal.array,3*v);
    if(g.index)for(const a of g.index.array)idx[i++]=a+v;else for(let a=0;a<g.attributes.position.count;a++)idx[i++]=a+v;
    v+=g.attributes.position.count;g.dispose();
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(nor,3));
   geo.setIndex(new T.BufferAttribute(idx,1));
   const mesh=new T.Mesh(geo,materials[name]);mesh.castShadow=mesh.receiveShadow=true;mesh.raycast=()=>{};group.add(mesh);
  }
 }
 return {add,at,build};
}
// Primitives lying along +X, resting on z=0.
const rod=(len,r,n=24,x=0,open=false)=>new T.CylinderGeometry(r,r,len,n,1,open).rotateZ(-pi/2).translate(x,0,r);
const slab=(w,d,h,x=0,y=0,z=0)=>new T.BoxGeometry(w,d,h).translate(x,y,z+h/2);
// Smooth-walled annular ring (keeps smooth radial cylindrical normals + crisp flat top/bottom caps, zero polygon stripes).
function ring(outer,inner,h,n=48){
 const parts=[
  new T.LatheGeometry([[outer,0],[outer,h]].map(p=>new T.Vector2(...p)),n),
  new T.LatheGeometry([[inner,h],[inner,0]].map(p=>new T.Vector2(...p)),n),
  new T.LatheGeometry([[inner,h],[outer,h]].map(p=>new T.Vector2(...p)),n),
  new T.LatheGeometry([[outer,0],[inner,0]].map(p=>new T.Vector2(...p)),n)
 ];
 let nv=0,ni=0;
 for(const g of parts){g.rotateX(pi/2);nv+=g.attributes.position.count;ni+=g.index.count;}
 const pos=new Float32Array(3*nv),nor=new Float32Array(3*nv),idx=new Uint32Array(ni);
 let v=0,k=0;
 for(const g of parts){
  pos.set(g.attributes.position.array,3*v);nor.set(g.attributes.normal.array,3*v);
  for(const a of g.index.array)idx[k++]=a+v;
  v+=g.attributes.position.count;g.dispose();
 }
 const out=new T.BufferGeometry();
 out.setAttribute('position',new T.BufferAttribute(pos,3));
 out.setAttribute('normal',new T.BufferAttribute(nor,3));
 out.setIndex(new T.BufferAttribute(idx,1));
 return out;
}
function path(points,r,n=36,s=14){
 return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(p[0],p[1],p[2]??r))),n,r,s);
}
// A short wire with stripped ends, bent the way a cut piece keeps its curl.
function wirePoints(R,len,n){
 const pts=[];let x=-len/2,y=0,a=(R()-.5)*.7,bend=(R()-.5)*1.5;const step=len/n;
 for(let i=0;i<=n;i++){pts.push([x,y]);a+=bend/n+(R()-.5)*.28;x+=step*Math.cos(a);y+=step*Math.sin(a)}
 const cx=pts.reduce((s,p)=>s+p[0],0)/pts.length,cy=pts.reduce((s,p)=>s+p[1],0)/pts.length;
 return pts.map(p=>[p[0]-cx,p[1]-cy]);
}
const extentOf=pts=>Math.max(...pts.map(p=>Math.hypot(p[0],p[1])))+6;
// Insulated wire with both ends stripped. `discs` follow its true outline, tips included.
function strippedWire(R,pts,colour,segments,strip){
 const [finish,r]=WIRE[colour],curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],p[1],r)));
 const ends=[0,1].map(t=>({p:curve.getPointAt(t),d:curve.getTangentAt(t).multiplyScalar(t?1:-1),len:strip+R()*1.5,seed:R()*97}));
 const discs=curve.getSpacedPoints(Math.ceil(curve.getLength()/3)).map(v=>[v.x,v.y,r+1.5]);
 for(const e of ends)for(let u=2;u<e.len+2;u+=2)discs.push([e.p.x+e.d.x*Math.min(u,e.len),e.p.y+e.d.y*Math.min(u,e.len),r+1.5]);
 return {r:extentOf(pts)+4,discs,draw(B,F){
  const W=window._evWireKit,tube=new T.TubeGeometry(curve,segments,r,14),caps=[W.shoulder(tube,curve,false),W.shoulder(tube,curve,true)];
  for(const g of [tube,...caps])B.add(finish,g,F);
  for(const e of ends)B.add('copper',W.aim(W.strandTip(r,e.len,e.seed,colour==='yellow'),e.p,e.d),F);
 }};
}
const ITEMS={
 offcut(R){
  const len=26+R()*75,pts=wirePoints(R,len,6),col=['red','red','black','black','yellow','yellow'][R()*6|0];
  return strippedWire(R,pts,col,28,5.5);
 },
 wire(R){
  const len=190+R()*260,pts=wirePoints(R,len,11),col=['red','black','yellow','black','red'][R()*5|0];
  return strippedWire(R,pts,col,84,6.5);
 },
 coil(R){
  const rad=42+R()*14,col=['red','black','yellow'][R()*3|0],pts=[];
  for(let i=0;i<=60;i++){const a=i/60*tau*3.15,k=rad+4*Math.sin(a*1.7)+i*.09;pts.push([k*Math.cos(a),k*Math.sin(a),1.6+2.6*(1+Math.sin(a*2.3+1))])}
  const e=pts.at(-1);pts.push([e[0]+30,e[1]+34,1.6],[e[0]+75,e[1]+38,1.6]);
  return {r:rad+88,draw(B,F){B.add(WIRE[col][0],path(pts,1.6,220,12),F)}};
 },
 slug(R){
  const len=6+R()*9,col=['red','black','yellow'][R()*3|0];
  const [finish,r]=WIRE[col],inner=col==='yellow'?.72:.60;
  return {r:len/2+2,draw(B,F){B.add(finish,rod(len,r,24,0,true),F);B.add(finish,rod(len,r*inner,18,0,true).translate(0,0,r*(1-inner)),F)}};
 },
 shrink(R){
  const len=18+R()*24,r=2.6+R();
  return {r:len/2+4,draw(B,F){B.add('black',rod(len,r,28,0,true),F);B.add('black',rod(len,r*.72,22,0,true).translate(0,0,r*.28),F)}};
 },
 screw(R){
  // Smooth pan-head M4 and M5 machine screws lying naturally on their sides (never balanced upside-down on heads).
  const big=R()<.3,r=big?2.5:2,len=big?14+R()*4:9+R()*7,h=big?3.2:2.6,head=big?4.5:3.7,up=false,pitch=big?.8:.7;
  const half=(len+h)/2,discs=[];
  for(let u=-half;u<half+2.5;u+=2.5)discs.push([Math.min(u,half),0,head+1.5]);
  return {r:len/2+head+2,discs,draw(B,F){
   const m=big?'zinc':(R()<.5?'tin':'brass'),core=r-.42,shankProf=[[0,0],[core-.25,0],[core,.35]];
   for(let y=.6;y<len-1.2;y+=pitch)shankProf.push([r,y],[core,y+pitch*.5]);
   shankProf.push([r*.98,len-.6],[r*.98,len]);
   const headProf=[[r*.98,len],[head,len],[head,len+h*.52],[head*.9,len+h*.78],[head*.72,len+h*.94],[head*.45,len+h],[0,len+h]];
   const shank=new T.LatheGeometry(shankProf.map(p=>new T.Vector2(...p)),28);
   const cap=new T.LatheGeometry(headProf.map(p=>new T.Vector2(...p)),36);
   const slots=[[head*1.05,.6],[.6,head*1.05]].map(([u,v])=>new T.BoxGeometry(u,.3,v).translate(0,len+h-.06,0));
   const all=[shank,cap,...slots];
   if(up){ // standing on its head
    for(const g of all)g.rotateX(-pi/2).translate(0,0,len+h+.1);
   }else{
    for(const g of all)g.rotateZ(-pi/2).translate(-(len+h)/2,0,0).rotateY(-Math.atan2(head-r,len));
    cap.computeBoundingBox();shank.computeBoundingBox();
    const z=-Math.min(cap.boundingBox.min.z,shank.boundingBox.min.z);
    for(const g of all)g.translate(0,0,z);
   }
   B.add(m,shank,F);B.add(m,cap,F);for(const g of slots)B.add('dark',g,F);
  }};
 },
 washer(R){
  const o=4.3+R()*1.7;return {r:o+2,discs:[[0,0,o+2]],draw(B,F){B.add(R()<.75?'zinc':'brass',ring(o,o*.52,1,48),F)}};
 },
 nut(R){
  // ISO 4032 M4 / M5 nut, the same solid as the ones in the parts trays.
  const o=4+R()*1.3;return {r:o+2,discs:[[0,0,o+2]],draw(B,F){
   const g=window._evHexNut(o,o*.8);B.add(R()<.7?'zinc':'brass',g.body,F);B.add('thread',g.thread,F);
  }};
 },
 ferrule(R){
  const col=['red','blue','black','yellow','white','grey'][R()*6|0];
  return {r:11,draw(B,F){
   B.add(col,new T.CylinderGeometry(2.9,1.9,7,24,1,true).rotateZ(-pi/2).translate(-4,0,2.9),F);
   B.add('tin',rod(9,1.55,20,4,true).translate(0,0,1.35),F);
  }};
 },
 lug(R){
  const fork=R()<.4,col=['red','red','blue','blue','black','yellow'][R()*6|0];
  return {r:19,draw(B,F){
   B.add(col,rod(12,2.9,24,-9),F);B.add(col,new T.CylinderGeometry(3.5,2.9,3,24,1,true).rotateZ(pi/2).translate(-16,0,3.2),F);
   B.add('tin',rod(5,2,20,-1).translate(0,0,.6),F);B.add('tin',slab(7,4,1,4,0,.3),F);
   if(fork){B.add('tin',slab(5,7.4,1,9,0,.3),F);for(const s of [-1,1])B.add('tin',slab(7,2.3,1,14,s*2.55,.3),F)}
   else B.add('tin',ring(5.4,2.6,1,40).translate(11.5,0,.3),F);
  }};
 },
 tie(R){
  const len=28+R()*95,col=R()<.7?'black':'white';
  return {r:len/2+5,draw(B,F){B.add(col,slab(len,3.6,1.1),F);if(R()<.35)B.add(col,slab(6,6.4,4.6,-len/2-2),F)}};
 },
 din(R){
  const len=95+R()*190;
  return {r:len/2+20,draw(B,F){
   // Top hat 35 x 7.5 mm resting on its crown, slots and both flanges showing.
   B.add('zinc',slab(len,27,1),F);for(const s of [-1,1]){B.add('zinc',slab(len,1,7.5,0,s*13.5),F);B.add('zinc',slab(len,5,1,0,s*15.5,6.5),F)}
   for(let x=-len/2+16;x<len/2-10;x+=25)B.add('black',slab(14,6,.12,x,0,1),F);
  }};
 },
 duct(R){
  const len=80+R()*170;
  return {r:len/2+24,draw(B,F){
   B.add('grey',slab(len,32,1.6),F);
   for(let x=-len/2+3;x<len/2-2;x+=8.6)for(const s of [-1,1]){B.add('grey',slab(4.6,1.6,33,x,s*16,0),F)}
   for(const s of [-1,1]){B.add('grey',slab(len,1.8,7,0,s*16,0),F);B.add('grey',slab(len,2.2,2.4,0,s*16,32),F)}
  }};
 },
 lid(R){
  const len=90+R()*200;
  return {r:len/2+22,draw(B,F){B.add('grey',slab(len,36,1.8),F);for(const s of [-1,1])B.add('grey',slab(len,1.6,5,0,s*17.2,0),F)}};
 },
 driver(R){
  const col=R()<.5?'red':'yellow',ph=R()<.5;
  return {r:118,draw(B,F){
   B.add(col,rod(76,12,8,-62),F);B.add('black',rod(34,12.4,8,-52).translate(0,0,-.4),F);
   B.add(col,new T.CylinderGeometry(6,12,14,8).rotateZ(-pi/2).translate(-17,0,12),F);
   B.add('black',rod(9,8,12,-6).translate(0,0,4),F);
   B.add('tin',rod(108,3,9,52).translate(0,0,9),F);
   B.add('dark',ph?new T.ConeGeometry(3,10,8).rotateZ(-pi/2).translate(111,0,12):slab(9,5.4,1,110,0,11.5),F);
  }};
 },
 cutter(R){
  const open=.16+R()*.12;
  return {r:92,draw(B,F){
   for(const s of [-1,1]){
    B.add(s>0?'blue':'black',path([[-82,s*(22+40*open),6],[-52,s*(17+22*open),6],[-24,s*9,6],[-6,s*3,6]],5.6,18,9),F);
    B.add('dark',path([[-10,s*3,4],[10,-s*3,4],[20,-s*6,3.6]],3.8,10,8),F);
    B.add('dark',new T.ConeGeometry(5.2,24,4).rotateZ(-pi/2).rotateZ(-s*.1).translate(31,-s*5,3.7),F);
   }
   B.add('tin',new T.CylinderGeometry(5,5,10,14).rotateX(pi/2).translate(2,0,5),F);
  }};
 },
 marker(R){
  const col=['black','blue','red'][R()*3|0];
  return {r:74,draw(B,F){
   B.add('white',rod(100,7,14),F);B.add(col,rod(30,7.6,14,63).translate(0,0,-.6),F);B.add(col,rod(9,7.2,14,-53).translate(0,0,-.2),F);
   B.add(col,slab(26,2.4,1.6,64,0,13.6),F);
  }};
 },
 pencil(R){
  return {r:92,draw(B,F){
   B.add('yellow',rod(140,3.7,6),F);B.add('kraft',new T.CylinderGeometry(.9,3.7,16,6).rotateZ(-pi/2).translate(78,0,3.7),F);
   B.add('black',new T.ConeGeometry(.95,4,6).rotateZ(-pi/2).translate(88,0,3.7),F);B.add('tin',rod(10,3.9,12,-75).translate(0,0,-.2),F);B.add('red',rod(8,3.6,12,-84).translate(0,0,.1),F);
  }};
 },
 tape(R){
  const col=['black','black','red','yellow','blue'][R()*5|0];
  return {r:36,draw(B,F){B.add(col,ring(31,19,19,64),F);B.add('kraft',ring(19,15.5,19.2,56),F);B.add(col,slab(26,18.6,.26,40,-21,0),F)}};
 },
 bit(R){
  return {r:17,draw(B,F){B.add('dark',rod(25,3.6,6,-2),F);B.add('tin',rod(5,2,8,13).translate(0,0,1.6),F)}};
 },
 bolt(R){
  return {r:24,draw(B,F){
   B.add('zinc',rod(8,7.5,6,-14),F);B.add('zinc',rod(26,4,12,3).translate(0,0,3.5),F);
   for(let x=0;x<15;x+=2)B.add('dark',new T.TorusGeometry(4,.3,4,12).rotateY(pi/2).translate(x,0,7.5),F);
  }};
 },
 shaving(R){
  const col=R()<.7?'white':'grey';
  return {r:6,draw(B,F){B.add(col,new T.TorusGeometry(2+R()*2.4,.55,4,9,2+R()*3.4).translate(0,0,.55),F)}};
 },
 // Authentic CAD spare parts (borrowed/extracted directly from this EV simulator, never crude box placeholders).
 dinBlock:null,dinEndStop:null,pushBtn:null,pilotLamp:null,selectorSw:null,ctrlBox:null
};
// 4-tier density mixes using ONLY authentic parts from this EV build (no hex bolts, blue wires, or generic lugs!)
const MIX={
 esd:{
  few:{screw:2,washer:1,dinBlock:1},
  normal:{offcut:2,slug:1,screw:2,washer:1,dinBlock:2,pilotLamp:1},
  many:{offcut:4,slug:2,screw:4,washer:2,nut:2,dinBlock:4,dinEndStop:1,pushBtn:2,pilotLamp:2,selectorSw:1,ctrlBox:1}
 },
 dark:{
  few:{screw:2,nut:1,dinBlock:1},
  normal:{offcut:2,slug:1,screw:2,washer:1,nut:1,dinBlock:2,pushBtn:1},
  many:{offcut:4,slug:2,screw:4,washer:2,nut:3,dinBlock:3,dinEndStop:1,pushBtn:2,pilotLamp:2,selectorSw:1,ctrlBox:1}
 },
 wood:{
  few:{offcut:2,screw:1,dinBlock:1},
  normal:{offcut:3,slug:2,screw:3,washer:1,dinBlock:3,pushBtn:1,pilotLamp:1},
  many:{offcut:5,slug:3,screw:4,washer:2,nut:2,dinBlock:4,dinEndStop:2,pushBtn:2,pilotLamp:3,selectorSw:1,ctrlBox:1}
 },
 steel:{
  few:{screw:2,washer:1,nut:1},
  normal:{offcut:2,screw:3,washer:2,nut:2,dinBlock:2,selectorSw:1},
  many:{offcut:4,screw:4,washer:3,nut:3,dinBlock:3,dinEndStop:1,pushBtn:2,pilotLamp:2,selectorSw:1,ctrlBox:1}
 }
};
const BIG=['ctrlBox','coil','din','duct','lid','driver','cutter','wire','marker','pencil','tape','pushBtn','pilotLamp','selectorSw','dinBlock','dinEndStop'];

// The bench's own tools were laid out in ranks. Knock them about, the way they are left after a job.
// [where it was built, where it lies now, heading in degrees, height]; a piece that is no longer there is skipped.
const SHUFFLE={
 esd:[[[-770,-400],[-772,-396],11],[[-690,-435],[-668,-452],-8],[[-740,-670],[-752,-662],0],
  [[-675,-675],[-678,-672],7],[[-667,-672],[-668,-678],3],[[-659,-669],[-657,-668],-2],
  [[-651,-675],[-646,-676],-6],[[-643,-672],[-633,-666],-13],[[-635,-669],[-612,-680],-31]],
 wood:[[[-785,-135],[-790,-128],6],[[-635,-170],[-628,-182],-11],[[-785,-395],[-788,-398],5],
  [[-700,-395],[-697,-388],-9],[[-615,-395],[-600,-414],24],[[-700,-595],[-704,-600],-4]],
 steel:[[[99,-211],[104,-214],6,3],[[59,-203],[48,-214],-9,2]]
};
function shuffle(kind){
 const root=scene.getObjectByName('bench-'+kind);
 if(!root||root.userData.shuffled||!SHUFFLE[kind])return;
 root.userData.shuffled=true;
 // The steel tools sit inside their foam mat; the others stand on the bench itself.
 const parent=kind==='steel'?root.children.find(o=>o.isGroup):root;
 if(!parent)return;
 const groups=parent.children.filter(o=>o.isGroup),used=new Set();
 for(const [from,to,heading,z] of SHUFFLE[kind]){
  const g=groups.find(o=>!used.has(o)&&Math.abs(o.position.x-from[0])<3&&Math.abs(o.position.y-from[1])<3);
  if(!g)continue;
  used.add(g);g.position.set(to[0],to[1],z??g.position.z);g.rotation.z=heading*pi/180;
 }
 root.updateMatrixWorld(true);
}
// Loose pieces keep clear of them.
function occupied(){
 const list=[],box=new T.Box3();
 scene.traverse(o=>{
  if(!o.name?.startsWith('bench-')||o.name.startsWith('litter'))return;
  if(!o.visible)return;
  o.updateMatrixWorld(true);
  o.traverse(m=>{
   if(!m.isMesh)return;m.geometry.boundingBox||m.geometry.computeBoundingBox();box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
   if(box.max.x-box.min.x<420&&box.max.y-box.min.y<520)list.push([box.min.x,box.min.y,box.max.x,box.max.y]);
  });
 });
 return list;
}
function placer(R,kind){
 const blocks=occupied(),taken=[];
 blocks.push(KEEP);
 // Explicit keep-out footprints for large bench assemblies (>420mm cloth/foam/spools) so no loose part ever pierces them!
 if(kind==='wood')blocks.push([-905,-630,-812,-580],[1345,-840,2035,-285],[-870,-400,-510,-270],[-830,-700,-480,-540],[-772,-772,-616,-686]);
 if(kind==='esd')blocks.push([1735,-285,1815,-195],[1700,-230,1800,470],[-550,-810,-350,-495],[1330,-960,1575,-410]);
 if(kind==='steel')blocks.push([1345,-690,1695,-230],[-972.7,-745.9,-246.3,-308.7]);
 if(kind==='dark')blocks.push([-850,-710,-520,-530],[1335,-1065,1940,-600],[1345,-590,1575,-105]);
 // Work spots: beside the tools on the left, and one on the right of the rig.
 const spots=[[-430,-600],[-330,-640],[1520,-880]];
 // Wires and small hardware are tested by their true outlines; everything else by a circle.
 const hit=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2<(a[2]+b[2])**2;
 const boxed=(x,y,r)=>blocks.some(b=>{const dx=Math.max(b[0]-x,0,x-b[2]),dy=Math.max(b[1]-y,0,y-b[3]);return dx*dx+dy*dy<r*r});
 const free=(x,y,r,full,discs)=>{
  if(discs){if(discs.some(d=>boxed(d[0],d[1],d[2]+2)))return false}
  else if(boxed(x,y,r+4))return false;
  for(const t of taken){
   if(!discs&&!t.discs){if((t.x-x)**2+(t.y-y)**2<(t.r+r)**2)return false;continue}
   if(!hit([x,y,full+2],[t.x,t.y,t.full+2]))continue;
   const mine=discs||[[x,y,full*.9]],theirs=t.discs||[[t.x,t.y,t.full*.9]];
   if(mine.some(a=>theirs.some(b=>hit(a,b))))return false;
  }
  return true;
 };
 return (r,small,shape,yaw=0)=>{
  const c=Math.cos(yaw),s=Math.sin(yaw);
  for(let n=0;n<(shape?600:160);n++){
   let x,y;
   if(small){
    const s=spots[R()*spots.length|0],d=Math.abs(R()+R()+R()-1.5)*170,a=R()*tau;x=s[0]+d*Math.cos(a);y=s[1]+d*Math.sin(a);
   }else{
    const right=R()<.47,far=kind!=='esd'&&R()<.16;
    x=kind==='esd'?(right?1290+R()*350:-510+R()*390):(right?1300+R()*(far?1700:920):-120-R()*(far?1700:980));
    y=kind==='esd'?-1240+R()*1620:(far?-2100+R()*3000:-1370+R()*(right?1520:1760));
   }
   // Small parts may lie against each other's box; their real outlines are far smaller than the circle.
   const k=small?r*.62:r,discs=shape?.map(d=>[x+d[0]*c-d[1]*s,y+d[0]*s+d[1]*c,d[2]]);
   const inMat=(u,v,q)=>u-q>=-525&&u+q<=1635&&v-q>=-1315&&v+q<=435;
   if(kind==='esd'&&!(discs?discs.every(d=>inMat(...d)):inMat(x,y,k)))continue;
   if(free(x,y,k,r,discs)){taken.push({x,y,r:k,full:r,discs});return [x,y]}
  }
  return null;
 };
}
// The very parts the trainer is built from, borrowed from the model: they share its geometry and finishes.
function borrow(source,match){
 if(!source)return null;
 const out=new T.Group(),box=new T.Box3(),part=new T.Box3();
 source.updateMatrixWorld(true);
 source.traverse(o=>{
  if(!o.isMesh||o.geometry.userData.items||o.userData.pool||(match&&!match(o)))return;
  o.geometry.boundingBox||o.geometry.computeBoundingBox();
  box.union(part.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
 });
 if(box.isEmpty())return null;
 const cx=(box.min.x+box.max.x)/2,cy=(box.min.y+box.max.y)/2;
 source.traverse(o=>{
  if(!o.isMesh||o.geometry.userData.items||o.userData.pool)return;
  const mesh=new T.Mesh(o.geometry,o.material);
  mesh.matrixAutoUpdate=false;mesh.matrix.makeTranslation(-cx,-cy,-box.min.z).multiply(o.matrixWorld);
  Object.defineProperty(mesh,'material',{get:()=>o.material,configurable:true});
  mesh.castShadow=mesh.receiveShadow=true;mesh.raycast=()=>{};out.add(mesh);
 });
 out.userData.radius=Math.hypot(box.max.x-box.min.x,box.max.y-box.min.y)/2+6;
 return out;
}
function shadowMaterial(){
 const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
 x.fillStyle='#fff';x.fillRect(0,0,64,64);
 const g=x.createRadialGradient(32,32,3,32,32,31);g.addColorStop(0,'rgba(0,0,0,.42)');g.addColorStop(.55,'rgba(0,0,0,.2)');g.addColorStop(1,'rgba(0,0,0,0)');
 x.fillStyle=g;x.fillRect(0,0,64,64);
 return new T.MeshBasicMaterial({map:new T.CanvasTexture(c),blending:T.MultiplyBlending,premultipliedAlpha:true,transparent:true,depthWrite:false});
}
// Reusable extracted CAD templates (built once, shared across benches, never leaked)
const cadTpl=Object.create(null);
function extractCadTpl(key,x0,x1,y0,y1,z0,z1,allowMat){
 if(cadTpl[key])return cadTpl[key];
 if(typeof scene==='undefined'||!scene)return null;
 const bounds=new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1));
 const bad=new Set(['lug','copper','ply','decal','glass']);
 const pt=new T.Vector3(),nm=new T.Vector3(),bx=new T.Box3();
 const parts=[],total=new T.Box3();
 scene.updateMatrixWorld(true);
 scene.traverseVisible(o=>{
  const geo=o.geometry,pos=geo?.attributes?.position;
  if(!o.isMesh||!geo?.index||!pos||o.userData.pool)return;
  for(let r=o;r;r=r.parent)if((typeof tableFloor!=='undefined'&&r===tableFloor)||/^(bench-|litter-|analogBrakeWiring|shaftLoad)/.test(r.name))return;
  const mat=geo.userData.items?.[0]?.m?.userData.mat||o.userData.mat||'';
  if(bad.has(mat)||/^(silicone|cable|vinyl|shrink|bullet)\./.test(mat))return;
  if(allowMat&&!allowMat(mat))return;
  if(!geo.boundingBox)geo.computeBoundingBox();
  if(!bx.copy(geo.boundingBox).applyMatrix4(o.matrixWorld).intersectsBox(bounds))return;
  const {uv,normal:n}=geo.attributes,nMat=new T.Matrix3().getNormalMatrix(o.matrixWorld);
  const pts=[],nms=[],uvs=[],idx=[],map=new Map(),inside=new Uint8Array(pos.count);
  for(let i=0;i<pos.count;i++){pt.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);if(bounds.containsPoint(pt))inside[i]=1}
  const addV=i=>{
   if(map.has(i))return map.get(i);
   const id=pts.length/3;pt.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
   pts.push(pt.x,pt.y,pt.z);total.expandByPoint(pt);
   if(n){nm.fromBufferAttribute(n,i).applyMatrix3(nMat).normalize();nms.push(nm.x,nm.y,nm.z)}
   if(uv)uvs.push(uv.getX(i),uv.getY(i));
   map.set(i,id);return id;
  };
  const arr=geo.index.array;
  for(let i=0;i<arr.length;i+=3){const a=arr[i],b=arr[i+1],c=arr[i+2];if(inside[a]&&inside[b]&&inside[c])idx.push(addV(a),addV(b),addV(c))}
  if(!idx.length)return;
  const ng=new T.BufferGeometry();
  ng.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  if(nms.length)ng.setAttribute('normal',new T.Float32BufferAttribute(nms,3));
  if(uvs.length)ng.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  ng.setIndex(idx);if(!nms.length)ng.computeVertexNormals();
  parts.push({geo:ng,src:o});
 });
 if(!parts.length||total.isEmpty())return null;
 const cx=(total.min.x+total.max.x)/2,cy=(total.min.y+total.max.y)/2,zmin=total.min.z;
 for(const p of parts)p.geo.translate(-cx,-cy,-zmin);
 const r=Math.hypot(total.max.x-total.min.x,total.max.y-total.min.y)/2+4;
 return cadTpl[key]={parts,r};
}
function instanceCadTpl(tpl){
 if(!tpl)return null;
 const g=new T.Group();
 for(const p of tpl.parts){
  const m=new T.Mesh(p.geo,p.src.material);
  Object.defineProperty(m,'material',{get:()=>p.src.material,configurable:true});
  m.castShadow=m.receiveShadow=true;m.raycast=()=>{};m.userData.shared=true;
  g.add(m);
 }
 g.userData.radius=tpl.r;
 return g;
}
function borrowOperator(kind,R){
 if(typeof operatorSet==='undefined'||!operatorSet?.length)return null;
 const pool=operatorSet.filter(o=>o.anchor?.kind===kind);
 if(!pool.length)return null;
 const op=pool[Math.floor(R()*pool.length)];
 const sources=[op.fixed,op.moving,op.front].filter(Boolean);
 const inner=new T.Group(),raw=new T.Group();
 const box=new T.Box3(),part=new T.Box3(),m4=new T.Matrix4(),rot=new T.Matrix4().makeRotationX(pi/2);
 for(const src of sources){
  src.updateMatrixWorld(true);
  src.traverse(o=>{
   if(!o.isMesh||o.geometry.userData.items||o.userData.pool)return;
   o.geometry.boundingBox||o.geometry.computeBoundingBox();
   m4.copy(rot).multiply(o.matrixWorld);
   box.union(part.copy(o.geometry.boundingBox).applyMatrix4(m4));
  });
 }
 if(box.isEmpty())return null;
 const cx=(box.min.x+box.max.x)/2,cy=(box.min.y+box.max.y)/2,zmin=box.min.z;
 const shift=new T.Matrix4().makeTranslation(-cx,-cy,-zmin);
 for(const src of sources){
  src.traverse(o=>{
   if(!o.isMesh||o.geometry.userData.items||o.userData.pool)return;
   const mesh=new T.Mesh(o.geometry,o.material);
   mesh.matrixAutoUpdate=false;
   mesh.matrix.copy(shift).multiply(rot).multiply(o.matrixWorld);
   Object.defineProperty(mesh,'material',{get:()=>o.material,configurable:true});
   mesh.castShadow=mesh.receiveShadow=true;mesh.raycast=()=>{};mesh.userData.shared=true;
   raw.add(mesh);
  });
 }
 inner.add(raw);
 inner.userData.radius=Math.hypot(box.max.x-box.min.x,box.max.y-box.min.y)/2+4;
 return inner;
}
const lidWay=v=>v<.33?'up':v<.66?'over':v<.85?'lean':'back';
// Spare enclosure taken apart: bare body, lid lying beside it and the two lid screws, with no name plates or lettering.
function borrowEmptyBox(R){
 if(typeof boxes==='undefined'||!boxes?.length)return null;
 const pick=R(),b=boxes.find(q=>q.id===(pick<.55?'box0':'box1'))||boxes.find(q=>q.id==='box0');
 if(!b||!b.host||!b.lid)return null;
 const skipMats=new Set(['floor.batch','decal','glass','boot','carbon','ink','duct']);
 const usable=o=>o.isMesh&&!o.geometry.userData.items&&!o.userData.pool&&!skipMats.has(o.userData.mat)&&(o.geometry.index||o.geometry.attributes.position)?.count>0;
 const boundsOf=list=>{
  const box=new T.Box3(),part=new T.Box3();
  for(const o of list){o.geometry.boundingBox||o.geometry.computeBoundingBox();box.union(part.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld))}
  return box;
 };
 b.host.updateMatrixWorld(true);
 const g=new T.Group(),shadows=[];
 // Each piece is centred on its own footprint, stood on the bench, then laid where it was put down.
 const lay=(list,frame,upright=true)=>{
  const box=boundsOf(list),c=box.getCenter(new T.Vector3());
  const shift=new T.Matrix4().makeTranslation(-c.x,-c.y,upright?-box.min.z:-c.z);
  for(const o of list){
   const mesh=new T.Mesh(o.geometry,o.material);
   mesh.matrixAutoUpdate=false;mesh.matrix.copy(frame).multiply(shift).multiply(o.matrixWorld);
   Object.defineProperty(mesh,'material',{get:()=>o.material,configurable:true});
   mesh.castShadow=mesh.receiveShadow=true;mesh.raycast=()=>{};mesh.userData.shared=true;
   g.add(mesh);
  }
  return box.getSize(new T.Vector3());
 };
 const at=(x,y,z,yaw,tip=0)=>new T.Matrix4().makeTranslation(x,y,z).multiply(new T.Matrix4().makeRotationZ(yaw)).multiply(new T.Matrix4().makeRotationX(tip));
 const made=window._evBenchProTools?.parts?.enclosure?.(g);
 const body=made?[]:b.host.children.filter(usable),lid=made?[]:b.lid.children.filter(usable);
 if(!made&&(!body.length||!lid.length))return null;
 const size=made?new T.Vector3(...made.size,65):boundsOf(body).getSize(new T.Vector3()),w=size.x/2,h=size.y/2,turn=-.21;
 const reach=w*Math.cos(turn)+h*Math.abs(Math.sin(turn)),gap=13,mid=(gap+2*reach)/2;
 if(made){
  // The lid lies face up, on its face, or leans on the box with its face or its inside showing
  const way=lidWay(pick);
  made.body.position.x=-mid;
  if(way==='lean'||way==='back'){const out=made.lean(way==='back'?pi+.9:.86);made.lid.position.x-=mid;made.lid.position.y=5;shadows.push([-mid,0,size.x*1.35,size.y*1.25,0],[-mid+w+(out-w)/2,5,(out-w)*1.25,size.y*1.14,0]);}
  else{
   const over=way==='over',spin=over?.15:turn;
   made.lid.position.set(w+gap+reach-mid,over?5:-9,over?made.thick:0);made.lid.rotation.set(over?pi:0,0,spin);
   shadows.push([-mid,0,size.x*1.35,size.y*1.25,0],[w+gap+reach-mid,over?5:-9,size.x*1.2,size.y*1.14,spin]);
  }
  g.userData.materials=made.materials;g.userData.release=made.release;
 }else{lay(body,at(-mid,0,0,0));lay(lid,at(w+gap+reach-mid,-9,0,turn));shadows.push([-mid,0,size.x*1.35,size.y*1.25,0],[w+gap+reach-mid,-9,size.x*1.2,size.y*1.14,turn])}
 // Screws rest on the rim of the head and the end of the thread
 const tip=pi/2-Math.atan2(1.5,15);
 b.screws.slice(0,2).forEach((s,i)=>{
  const parts=(s.isMesh?[s]:s.children).filter(usable);
  if(parts.length)lay(parts,at(w+gap*.5-mid+[-14,13][i],[-h-12,-h-19][i],2.35,[1.1,2.5][i],tip),false);
 });
 g.userData.shadows=shadows;
 g.userData.radius=Math.hypot(mid+w,h+16)+4;
 return g;
}
function makeAuthenticCad(name,R){
 if(name==='dinBlock')return instanceCadTpl(extractCadTpl('dinBlock',322,341.8,-614.2,-573.8,-7.4,22));
 if(name==='dinEndStop')return instanceCadTpl(extractCadTpl('dinEndStop',261.5,270.5,-1091.5,-1049.5,3,28,m=>/steel/.test(m)));
 if(name==='pushBtn')return borrowOperator('pushbutton',R);
 if(name==='pilotLamp')return borrowOperator('lamp',R);
 if(name==='selectorSw')return borrowOperator('selector',R);
 if(name==='ctrlBox')return borrowEmptyBox(R);
 return null;
}
const FOOT={offcut:[.8,9],wire:null,coil:null,slug:[1,7],shrink:[1,11],screw:[1,12],washer:[1,1],nut:[1,1],ferrule:[1,9],lug:[1,13],tie:[1,8],din:[1,52],duct:[1,52],lid:[1,48],driver:[1,34],cutter:[.95,62],marker:[1,20],pencil:[1,12],tape:[1,1],bit:[1,10],bolt:[1,18],dinBlock:[1,38],dinEndStop:[1,30],pushBtn:[1,34],pilotLamp:[1,30],selectorSw:[1,34],ctrlBox:[1,76]};
function make(kind,level){
 const root=new T.Group();root.name='litter-'+kind+'-'+level;root.position.z=floor;scene.add(root);
 const seed={esd:11,dark:23,wood:37,steel:53}[kind]+({few:100,normal:0,many:200}[level]||0);
 const R=seeded(seed),B=bag(),place=placer(seeded(seed+1),kind),materials={},shadows=[];
 for(const [name,[color,roughness,metalness]] of Object.entries(PALETTE)){
  const m=new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});
  if(metalness)m.userData.alloy=metalness;
  materials[name]=m;
 }
 const drop=(x,y,w,d,yaw)=>shadows.push(new T.PlaneGeometry(w,d).rotateZ(yaw).translate(x,y,.07+shadows.length*2e-5));
 // Real spare CAD parts from scene (skip in 'few' mode so Minimal stays ultra-tidy).
 if(level!=='few'){
  const spares=[
   [borrow(G.xt1plug),[[0,.2]]],[borrow(G.xt1socket),[[0,.2]]],
   [borrow(hardware.cartridge),[[0,0]]]
  ];
  spares.forEach(([g],i)=>{
   if(!g)return;
   const r=g.userData.radius,p=place(r+14,false)||[-300-i*90,-1250];
   const holder=new T.Group();holder.position.set(p[0],p[1],.1);holder.rotation.z=R()*tau;holder.add(g);root.add(holder);
   drop(p[0],p[1],r*2.3,r*1.7,holder.rotation.z);
  });
 }
 const mix=(MIX[kind]&&MIX[kind][level])||{};
 const queue=[];
 for(const name of BIG)for(let i=0;i<(mix[name]||0);i++)queue.push(name);
 for(const [name,n] of Object.entries(mix))if(!BIG.includes(name))for(let i=0;i<n;i++)queue.push(name);
 for(const name of queue){
  const cad=makeAuthenticCad(name,R);
  if(cad){
   const r=cad.userData.radius||24,p=place(r+4,false);
   if(!p)continue;
   const yaw=R()*tau,holder=new T.Group();
   holder.position.set(p[0],p[1],.08);holder.rotation.z=yaw;holder.add(cad);root.add(holder);
   if(cad.userData.release)(root.userData.owned||=[]).push(cad.userData);
   if(cad.userData.shadows)for(const [x,y,w,d,t] of cad.userData.shadows)drop(p[0]+x*Math.cos(yaw)-y*Math.sin(yaw),p[1]+x*Math.sin(yaw)+y*Math.cos(yaw),w,d,yaw+t);
   else drop(p[0],p[1],r*2.1,r*1.6,yaw);
   continue;
  }
  if(!ITEMS[name])continue;
  const item=ITEMS[name](R),small=!BIG.includes(name),yaw=R()*tau,p=place(item.r,small,item.discs,yaw);
  if(!p)continue;
  const F=B.at(p[0],p[1],.08,yaw);
  item.draw(B,F);
  const f=FOOT[name];
  if(f){const w=name==='washer'||name==='nut'||name==='tape'?item.r*2.2:(item.r*2-8)*f[0]*1.12;drop(p[0],p[1],w,f[1]===1?w:f[1]*1.5,yaw)}
 }
 B.build(root,materials);
 if(shadows.length){
  const n=shadows.length,pos=new Float32Array(n*12),uv=new Float32Array(n*8),idx=[];
  shadows.forEach((g,i)=>{pos.set(g.attributes.position.array,i*12);uv.set(g.attributes.uv.array,i*8);for(const a of g.index.array)idx.push(a+4*i);g.dispose()});
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setIndex(idx);
  const mesh=new T.Mesh(geo,shadowMaterial());mesh.raycast=()=>{};mesh.renderOrder=1;root.add(mesh);
  root.userData.shadow=mesh;
 }
 // Pieces with finishes of their own follow the detail level and are freed with the set
 (root.userData.owned||[]).forEach((o,i)=>{for(const [k,m] of Object.entries(o.materials))materials[k+i]=m});
 root.userData.materials=materials;
 window._evShadeProps?.(root);
 root.updateMatrixWorld(true);
 return root;
}
function tune(root,hi,env){
 for(const m of Object.values(root.userData.materials)){
  if(m.userData.alloy){m.metalness=hi?m.userData.alloy:.18;m.envMapIntensity=env*(hi?1.1:.35)}
  else m.envMapIntensity=env*(hi?.85:.25);
 }
}
function disposeKey(key){
 const root=sets[key];if(!root)return;delete sets[key];
 root.removeFromParent();
 for(const o of root.children){
  if(!o.isMesh)continue; // borrowed CAD sits in holder groups and stays
  o.geometry.dispose();
  if(o===root.userData.shadow){o.material.map.dispose();o.material.dispose()}
 }
 for(const o of root.userData.owned||[])o.release();
 for(const m of Object.values(root.userData.materials))m.dispose();
}
function dispose(kind){
 for(const k of Object.keys(sets))if(k===kind||k.startsWith(kind+':'))disposeKey(k);
}
let shown='',retry=0;
window._evSyncBenchProps=(kind,hi,envScale=1,propsMode='normal')=>{
 const level=propsMode===false||propsMode==='none'?'none':propsMode===true?'normal':(['few','normal','many'].includes(propsMode)?propsMode:'normal');
 const showTools=level!=='none';
 baseSync?.(kind,hi,envScale,showTools);
 if(typeof scene==='undefined'||!scene)return;
 for(const g of Object.values(sets))g.visible=false;
 if(!showTools){shown='';if(typeof renderer!=='undefined'&&renderer?.shadowMap)renderer.shadowMap.needsUpdate=true;return}
 const ready=typeof G!=='undefined'&&G?.xt1plug&&typeof hardware!=='undefined'&&hardware.cartridge;
 const key=kind+':'+level;
 let root=sets[key];
 if(MIX[kind])shuffle(kind);
 if(!root&&MIX[kind]&&ready)root=sets[key]=make(kind,level);
 if(!ready&&MIX[kind]&&!retry)retry=setTimeout(()=>{retry=0;window._evSyncWorkbench?.()},250);
 if(root){root.visible=true;tune(root,!!hi,envScale)}
 const now=root?key:'';
 if(now!==shown){shown=now;if(typeof renderer!=='undefined'&&renderer?.shadowMap)renderer.shadowMap.needsUpdate=true}
};
window._evDisposeBenchProps=kind=>{baseDispose?.(kind);dispose(kind)};
})();
