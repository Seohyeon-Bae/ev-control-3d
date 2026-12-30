// Bench accessories and shaft attachments. Coordinates in mm, Z up.
;(() => {
'use strict';
const floor=-12.25, pi=Math.PI, tau=2*pi, rad=pi/180;
const benchPropGroups=Object.create(null);
let moving, fixed, extent, coil, lamp, current='none', high=true, exposure=1;
const black=0x20262b, rubber=0x323940, red=0xd82c25, yellow=0xffbd16,
 silver=0xc7cfd5, nickel=0x929fa9, gold=0xe0ac53, blue=0x237cca;
function group(parent,x=0,y=0,z=0,angle=0){
 const g=new T.Group(); g.position.set(x,y,z);g.rotation.z=angle*rad;parent.add(g);return g;
}
function release(root){
 if(!root)return;
 const resources=new Set();
 root.traverse(o=>{
  if(!o.isMesh)return;
  if(!o.userData.sharedGeo)resources.add(o.geometry);
  if(o.userData.sharedCAD||o.userData.sharedMat)return;
  const m=o.material;resources.add(m);
  for(const tex of [m.map,m.bumpMap,m.roughnessMap]){
   if(!tex||(typeof satin!=='undefined'&&tex===satin)||
      (typeof brushed!=='undefined'&&tex===brushed)||
      (typeof pebble!=='undefined'&&tex===pebble)||
      (typeof castGrain!=='undefined'&&tex===castGrain))continue;
   resources.add(tex);
  }
 });
 root.removeFromParent();
 resources.forEach(r=>r.dispose());
}
function lighting(root){
 shade(root);
 root?.traverse(o=>{
  const m=o.material;
  if(m?.userData.plastic)m.envMapIntensity=exposure*m.userData.plastic;
  if(!m?.userData.alloy)return;
  m.metalness=high?(typeof m.userData.alloy==="number"?m.userData.alloy:.78):.19;m.envMapIntensity=exposure*(high?1.12:.35);
 });
}
// Loads and bench tools get the surface shader of the motor and panel parts: grain shading on
// metal, and highlights widened with distance so small edges and wires do not sparkle.
function shade(root){
 root?.traverse(o=>{
  const m=o.material;
  if(!o.isMesh||!m?.isMeshStandardMaterial||m.userData.shaded||o.userData.sharedCAD||o.userData.sharedMat)return;
  if(m.transparent||m.blending!==T.NormalBlending||Object.hasOwn(m,'onBeforeCompile'))return;
  const metal=!!m.userData.alloy||m.metalness>.5;
  m.userData.shaded=true;
  // Moulded parts reflect the studio as weakly as the app's own plastics unless tuned already.
  if(!metal&&m.envMapIntensity===1)m.userData.plastic=.72;
  m.customProgramCacheKey=()=>metal?'propMetal':'propPolymer';
  m.onBeforeCompile=s=>{
   if(metal)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   #ifdef USE_ROUGHNESSMAP
   diffuseColor.rgb*=.92+.14*texture2D(roughnessMap,vRoughnessMapUv).g;
   #endif
   `);
   s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   float variance=max(dot(dFdx(vViewPosition),dFdx(vViewPosition)),dot(dFdy(vViewPosition),dFdy(vViewPosition)));
   roughnessFactor=mix(roughnessFactor,max(roughnessFactor,${metal?'.40':'.47'}),smoothstep(${metal?'.25,4.8':'.18,4.'},variance));
   `).replace('#include <lights_physical_fragment>',`
   #include <lights_physical_fragment>
   #ifdef USE_CLEARCOAT
   material.clearcoatRoughness=mix(material.clearcoatRoughness,max(material.clearcoatRoughness,.45),smoothstep(.18,4.,variance));
   #endif
   `);
  };
  m.needsUpdate=true;
 });
}
// Per-set caches keep eviction independent. No global texture is owned by a set.
function kit(){
 const cache=new Map();
 function shared(key,make){
  if(!cache.has(key))cache.set(key,make());
  return cache.get(key);
 }
 function paint(color){
  if(color.isMaterial)return color;
  return shared(color,()=>{
   const metal=[silver,nickel,gold,0xad6238,0x455360].includes(color);
   const m=new T.MeshStandardMaterial({color,roughness:metal?.33:.66});
   if(metal){
    m.userData.alloy=true;
    if(typeof brushed!=='undefined'&&brushed)m.roughnessMap=brushed;
   }else if(typeof pebble!=='undefined'&&pebble)m.roughnessMap=pebble;
   return m;
  });
 }
 function put(g,geo,c,x=0,y=0,z=0){
  const m=new T.Mesh(geo,paint(c));m.position.set(x,y,z);
  m.castShadow=m.receiveShadow=true;m.raycast=()=>{};g.add(m);return m;
 }
 function box(g,c,x,y,z,w,d,h){
  const m=put(g,shared('cube',()=>new T.BoxGeometry()),c,x,y,z);
  m.scale.set(w,d,h);return m;
 }
 function cyl(g,c,x,y,z,r,h,n=12){
  const m=put(g,shared('c'+n,()=>new T.CylinderGeometry(1,1,1,n).rotateX(pi/2)),c,x,y,z);
  m.scale.set(r,r,h);return m;
 }
 function turn(g,c,x,y,z,profile,n=10,up=false){
  const geo=shared('l'+n+':'+profile,()=>new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n));
  const m=put(g,geo,c,x,y,z);if(up)m.rotation.x=pi/2;return m;
 }
 function outline(w,d,r,n=2){
  const a=[];
  for(let j=0;j<4;j++)for(let i=0;i<=n;i++){
   const t=(j+i/n)*pi/2;
   a.push([(j===0||j===3?1:-1)*(w/2-r)+r*Math.cos(t),(j<2?1:-1)*(d/2-r)+r*Math.sin(t)]);
  }
  return a;
 }
 function poly(g,c,x,y,z,h,points,holes=[]){
  const geo=shared('p'+[h,points,holes].join('|'),()=>{
   const path=a=>new T.Shape(a.map(p=>new T.Vector2(...p)));
   const shape=path(points);shape.holes=holes.map(path);
   return new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});
  });
  return put(g,geo,c,x,y,z);
 }
 function pad(g,c,x,y,z,w,d,h,r){return poly(g,c,x,y,z,h,outline(w,d,r));}
 function tube(g,c,path,n,r,s=5){
  const line=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
  // Flexible insulation rests against the table even between control points.
  if(g.name==='bench-dark'||g.name==='esdTools'){
   const sample=line.getPoint.bind(line);
   line.getPoint=(t,out)=>{const v=sample(t,out);v.z=Math.max(r,v.z);return v;};
  }
  return put(g,new T.TubeGeometry(line,n,r,s),c);
 }
 function ink(g,x,y,z,w,d,W,H,draw){
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle';draw(ctx);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const m=put(g,shared('label',()=>new T.PlaneGeometry()),new T.MeshStandardMaterial({
   map,transparent:true,depthWrite:false,roughness:.6
  }),x,y,z+.04);m.scale.set(w,d,1);m.castShadow=false;return m;
 }
 return {box,cyl,turn,outline,poly,pad,tube,ink,put,paint};
}
// Share the rig's finished meshes without inheriting its pose or picking behaviour.
function cloneCadPart(sourceObj,targetParent,x,y,z,rx=0,ry=0,rz=0){
 if(!sourceObj)return;
 const clone=sourceObj.clone(true);
 clone.position.set(0,0,0);clone.quaternion.identity();clone.scale.setScalar(1);
 clone.visible=true;clone.updateMatrix();
 const bounds=new T.Box3().setFromObject(clone);
 if(bounds.isEmpty())return;
 const center=bounds.getCenter(new T.Vector3());
 clone.position.set(-center.x,-center.y,-bounds.min.z);clone.updateMatrix();
 const holder=group(targetParent,x,y,z);
 holder.rotation.set(rx,ry,rz);holder.add(clone);
 if(rx||ry){
  // A flipped connector or a screw on its side has a different support plane.
  holder.updateMatrix();holder.updateWorldMatrix(true,true);
  const inv=new T.Matrix4().copy(targetParent.matrixWorld).invert();
  let bottom=Infinity;
  const p=new T.Vector3(),m=new T.Matrix4();
  clone.traverse(o=>{
   if(!o.isMesh)return;
   m.multiplyMatrices(inv,o.matrixWorld);
   const a=o.geometry.attributes.position;
   for(let i=0;i<a.count;i++)bottom=Math.min(bottom,p.fromBufferAttribute(a,i).applyMatrix4(m).z);
  });
  holder.position.z+=z-bottom;
 }
 function bind(o,src){
  if(o.isMesh){
   o.raycast=()=>{};o.castShadow=o.receiveShadow=true;
   o.userData.sharedGeo=o.userData.sharedMat=true;
   Object.defineProperty(o,'material',{get:()=>src.material,configurable:true});
  }
  o.children.forEach((child,i)=>bind(child,src.children[i]));
 }
 bind(clone,sourceObj);return holder;
}
// Workbench startup can precede CAD assembly within the same synchronous boot.
function afterAssembly(parent,build){
 let root=parent;
 while(root.parent&&!root.name.startsWith('bench-'))root=root.parent;
 queueMicrotask(()=>{if(root.parent){build();root.updateMatrixWorld(true);}});
}
function spare(parent,key,x,y,z,angle,flip=0,retry=true){
 const source=key==='anl'?(typeof hardware!=='undefined'&&hardware?.cartridge):
  (typeof G!=='undefined'&&G?.[key]);
 if(!source&&retry)return afterAssembly(parent,()=>spare(parent,key,x,y,z,angle,flip,false));
 return cloneCadPart(source,parent,x,y,z,flip,0,angle*rad);
}
// The unbatched wire children retain the individual CAD crimp components.
// Spare unused lugs keep ONLY the bare metal lug (no crimped copper wire, no glued-on PVC cap);
// optional capOnly=true extracts just the separate loose insulating boot/cap.
const RING_LUG_KEYS=new Set(['wire10','wire12','wire23','wire25']);
function realRingLug(parent,x,y,z,angle){
 const k=kit(),g=group(parent,x,y,z,angle);
 const tin=machined(0xcad1d8,.24,.90);
 // Flat 6SQ R ring tongue + tapered stamped neck (one unified solid ExtrudeGeometry, smooth 48-seg arcs!)
 const rOut=5.6,rIn=2.65,th=1.05;
 const shape=new T.Shape();
 shape.absarc(0,0,rOut,-pi*.36,pi*1.36,false);
 shape.lineTo(-2.55,-rOut-2.8);
 shape.lineTo(2.55,-rOut-2.8);
 shape.closePath();
 shape.holes.push(new T.Path().absarc(0,0,rIn,0,tau,true));
 const tongueGeo=new T.ExtrudeGeometry(shape,{
  depth:th-.24,bevelEnabled:true,bevelThickness:.12,bevelSize:.10,bevelSegments:2,curveSegments:48
 });
 k.put(g,tongueGeo,tin,0,0,.12);
 // Seamless transition saddle bridging tongue into rolled open-seam crimp barrel
 const neck=k.put(g,new T.BoxGeometry(4.4,3.2,1.65),tin,0,-rOut-2.4,1.25);
 neck.rotation.x=-.26;
 // Rolled open-seam crimp barrel (smooth 36-seg partial cylinder with flared wire mouth, overlapping neck solidly)
 const barrel=k.put(g,new T.CylinderGeometry(2.35,2.55,6.8,36,1,true,0.14,tau-0.28),tin,0,-rOut-6.0,2.55);
 barrel.material.side=T.DoubleSide;
 const innerWall=k.put(g,new T.CylinderGeometry(1.75,1.92,6.8,32,1,true,0.14,tau-0.28),tin,0,-rOut-6.0,2.55);
 innerWall.material.side=T.DoubleSide;
 // Crimp barrel back rim collar
 const rim=k.put(g,new T.TorusGeometry(2.25,.32,14,32,tau-0.28),tin,0,-rOut-9.3,2.55);
 rim.rotation.x=pi/2;rim.rotation.z=0.14;
 return g;
}
function terminal(parent,key,x,y,z,angle,retry=true,capOnly=false){
 if(!capOnly&&RING_LUG_KEYS.has(key))return realRingLug(parent,x,y,z,angle);
 const src=typeof G!=='undefined'&&G?.[key];
 if(!src){
  if(retry){afterAssembly(parent,()=>terminal(parent,key,x,y,z,angle,false,capOnly));return true;}
  return;
 }
 const view=new T.Group();
 const pat=capOnly?/^vinyl\.(red|black)$/:(/^lug$/);
 for(const o of src.children){
  if(!o.isMesh||!pat.test(o.userData.mat))continue;
  const part=new T.Mesh(o.geometry,o.material);
  part.position.copy(o.position);part.quaternion.copy(o.quaternion);part.scale.copy(o.scale);
  Object.defineProperty(part,'material',{get:()=>o.material,configurable:true});
  view.add(part);
 }
 if(!view.children.length)return;
 return cloneCadPart(view,parent,x,y,z,0,0,angle*rad);
}
function dinStub(parent,x,y,z,len,ang){
 if(typeof window._evBenchProTools?.parts?.dinRail==='function'){
  return window._evBenchProTools.parts.dinRail(parent,x,y,z,len,ang,alloy);
 }
 const {box,outline,poly}=kit(),rail=group(parent,x,y,z,ang),slots=[];
 for(let i=0,n=Math.floor(len/25);i<n;i++){
  slots.push(outline(6.2,17,3,3).map(([u,v])=>[u,v+(i-(n-1)/2)*25]));
 }
 poly(rail,nickel,0,0,0,1,outline(25,len,.7),slots);
 for(const s of [-1,1]){
  box(rail,nickel,s*12,0,3.75,1,len,6.5);
  box(rail,silver,s*14.5,0,7,6,len,1);
 }
}
function ductStub(parent,x,y,z,len,ang){
 if(typeof window._evBenchProTools?.parts?.duct==='function'){
  return window._evBenchProTools.parts.duct(parent,x,y,z,len,ang,alloy);
 }
 const {box}=kit(),duct=group(parent,x,y,z,ang),pvc=0xdadbd7;
 box(duct,pvc,0,0,1,25,len,2);
 for(const s of [-1,1]){
  box(duct,pvc,s*11.7,0,4,1.6,len,6);
  for(let y=5;y<len;y+=10){
   box(duct,pvc,s*11.7,y-len/2,15,1.6,6,18);
   box(duct,pvc,s*11.3,y-len/2,24,2.4,6,2);
  }
 }
 const cover=group(duct,39,-4,0,-7);
 box(cover,0xe3e3dd,0,0,3.5,26,len*.78,1.5);
 for(const s of [-1,1])box(cover,pvc,s*12,0,1.5,1.5,len*.78,3);
}
function wireOffcuts(parent,x,y,z){
 if(typeof window._evBenchProTools?.parts?.offcuts==='function'){
  return window._evBenchProTools.parts.offcuts(parent,x,y,z,alloy);
 }
 const {turn,tube}=kit(),edges=group(parent,x,y,z,-8);
 for(let i=0;i<4;i++){
  const a=group(edges,(i-1.5)*28,(i%2)*14,1.25,[24,-15,32,-18][i]);
  const h=[12,17,13,15][i],c=[red,black,yellow,red][i];
  tube(a,c,[[0,-h,0],[3,0,0],[0,h,0]],6,1.2,6);
  turn(a,0xad6238,0,h,0,[[.7,-.3],[.7,5]],7).rotation.z=.29;
  if(i<2)turn(edges,c,16+14*i,28-i*6,1.25,[[1.25,-3],[1.25,3],[.7,3],[.7,-3]],8).rotation.z=i*.9;
 }
}
// Restrained stray hardware: authentic M4 terminal screws from this build.
function strayFasteners(parent,x,y,z){
 if(typeof window._evBenchProTools?.parts?.screws==='function'){
  return window._evBenchProTools.parts.screws(parent,[[x-16,y+10,z,28,false],[x+12,y-6,z,-18,false],[x-2,y-16,z,42,false]],alloy,'strayScrews');
 }
 const {turn,cyl}=kit(),grp=group(parent,x,y,z);
 const b1=group(grp,-18,12,5.2,28);
 turn(b1,silver,0,0,0,[[0,-11],[5.2,-11],[5.2,-6.5],[3,-6.5],[3,11],[2.4,12],[0,12]],6);
 turn(grp,gold,14,-6,0,[[4.6,0],[4.6,3.8],[2.4,3.8],[2.4,0]],6,true).rotation.set(pi/2,0,.4,'ZXY');
 turn(grp,nickel,-2,-16,0,[[6.2,0],[6.2,1.1],[3.1,1.1],[3.1,0]],14,true);
}
// Bench-only finishes. Shared rig materials and the motor attachments retain their own palette.
function finishTools(root){
 const tones=new Map([[red,[0x9e202c,.78]],[yellow,[0xc99a2e,.78]],[blue,[0x285680,.76]]]);
 root.traverse(o=>{
  if(!o.isMesh||o.userData.sharedMat)return;
  const m=o.material,t=tones.get(m.color.getHex());
  if(t){m.color.setHex(t[0]);m.roughness=t[1];}
 });
}
function toolKit(){
 const k=kit(),shapes=new Map();
 function bevelPoly(g,c,x,y,z,h,points,holes=[],bev=1.2){
  bev=Math.min(bev,(h-.5)/2);
  if(bev<=0)return k.poly(g,c,x,y,z,h,points,holes);
  const key=JSON.stringify([points,holes,h,bev]);
  if(!shapes.has(key)){
   const path=a=>new T.Shape(a.map(p=>new T.Vector2(...p)));
   const shape=path(points);shape.holes=holes.map(path);
   shapes.set(key,new T.ExtrudeGeometry(shape,{depth:Math.max(.5,h-2*bev),
    bevelEnabled:true,bevelThickness:bev,bevelSize:bev*.85,bevelSegments:2}));
  }
  return k.put(g,shapes.get(key),c,x,y,z+bev);
 }
 function bevelPad(g,c,x,y,z,w,d,h,r,bev=1.2){
  const inset=Math.max(0,Math.min(bev,(h-.5)/2))*.85;
  return bevelPoly(g,c,x,y,z,h,k.outline(w-2*inset,d-2*inset,Math.max(.2,r-inset),3),[],bev);
 }
 return {...k,bevelPoly,bevelPad};
}
function draftingPencil(parent,x,y,z,ang){
 if(typeof window._evBenchProTools?.parts?.pencil==='function'){
  return window._evBenchProTools.parts.pencil(parent,x,y,z,ang,alloy);
 }
 const {turn,box}=kit(),body=group(parent,x,y,z+4.85*Math.cos(pi/6),ang);
 body.name='draftingPencil';
 const enamel=new T.MeshStandardMaterial({color:0x1b1e23,roughness:.5,metalness:.38});
 const darkMetal=alloy(0x353940,.47,.52);
 const lathe=(c,p,n=16)=>turn(body,c,0,0,0,p,n);
 lathe(enamel,[[0,-24.5],[4.85,-24.5],[4.85,51.5],[0,51.5]],6).rotation.y=pi/6;
 const grip=[[3.9,-50.5]];
 for(let i=0;i<10;i++){
  const a=-50.5+i*2.6;
  grip.push([4.1,a+.3],[4.1,a+2.25],[3.92,a+2.6]);
 }
 lathe(enamel,grip);
 lathe(darkMetal,[[.425,-66.5],[1.3,-66.5],[2.6,-59],[2.6,-57.6],[4,-51],[4,-50.5]]);
 lathe(silver,[[.425,-70.5],[.425,-66.5]],10);
 lathe(black,[[0,-71],[.25,-71],[.25,-70.5]],8);
 lathe(darkMetal,[[4.1,51.5],[4.1,53],[3.8,53],[3.8,60],[4,60],[4,61]]);
 box(body,silver,0,56.5,3.76,2.2,3,.2);
 lathe(alloy(0xb02222,.34,.56),[[4,61],[4,62.5]]);
 const cap=[[4,62.5],[3.5,63]];
 for(let j=0;j<6;j++)cap.push([3.7,63.2+j],[3.5,63.8+j]);
 lathe(enamel,[...cap,[3.5,70.5],[3,71],[0,71]]);
 const clip=[[18,4.2],[19.6,5],[23,5.7],[48,6],[51,5.4],[52,3.6]];
 for(let i=1;i<clip.length;i++){
  const [a,b]=clip[i-1],[u,v]=clip[i];
  box(body,enamel,0,(a+u)/2,(b+v)/2,3.2,Math.hypot(u-a,v-b)+.1,.55).rotation.x=Math.atan2(v-b,u-a);
 }
}
function ballDriver(parent,x,y,angle,ph){
 const fn=window._evBenchProTools?.buildBallGripDriver||window._evBenchPersonalKit?.buildBallGripDriver;
 if(typeof fn==='function')return fn(parent,x,y,-.5,angle,ph,alloy);
 const {turn,box}=kit(),d=group(parent,x,y,20.5,angle);
 d.name=ph?'ballPH2':'ballFlat';
 const grip=new T.MeshStandardMaterial({color:0x181b1f,roughness:.78});
 const bulb=turn(d,grip,0,0,0,[[0,0],[8,1],[13,3],[17,7],[19.5,12],[20.5,19],
  [20.5,24],[19,31],[16,37],[12,42],[10,51],[10,69],[12,78],[13,84],[10,91],[7,96]],48);
 const p=bulb.geometry.attributes.position;
 for(let i=0;i<p.count;i++){
  const a=Math.atan2(p.getX(i),p.getZ(i)),r=1-.025*(1-Math.cos(12*a));
  p.setXYZ(i,p.getX(i)*r,p.getY(i),p.getZ(i)*r);
 }
 bulb.geometry.computeVertexNormals();
 turn(d,alloy(0x514438,.34,.76),0,0,0,[[10,90],[10,93],[7,99],[3.2,100]],24);
 turn(d,alloy(0x9e202c,.4,.58),0,0,0,[[10.3,91],[10.3,93]],24);
 turn(d,alloy(0x555d64,.36),0,0,0,[[3.2,100],[3.2,189]],18);
 driverTip(d,200,3.2,ph,turn,box);
}
function driverTip(d,end,r,ph,turn,box){
 const oxide=new T.MeshStandardMaterial({color:0x171a1d,roughness:.71,metalness:.39});
 turn(d,oxide,0,0,0,[[r,end-11],[r,end-6],[.5,end]],12);
 box(d,oxide,0,end-3,0,5.5,6,1);
 if(ph)box(d,oxide,0,end-3,0,1,6,5.5);
}
// Smooth-lathe helper: splits profile only at sharp corners so curved walls have zero radial banding
// while crisp rims and steps stay razor-sharp.
function smoothTurn(k,g,mat,x,y,z,pts,n=72,up=false){
 let run=[pts[0]];
 const flush=()=>{if(run.length>1)k.turn(g,mat,x,y,z,run,n,up);};
 for(let i=1;i<pts.length;i++){
  run.push(pts[i]);
  const a=pts[i-1],b=pts[i],c=pts[i+1];
  if(c&&Math.abs(Math.sin(Math.atan2(c[1]-b[1],c[0]-b[0])-Math.atan2(b[1]-a[1],b[0]-a[0])))>.34){
   flush();run=[b];
  }
 }
 flush();
}
// ISO 4032 hex nut, base at z=0: six wrench flats cut by 30° crown chamfers on both faces,
// 45° countersinks and a helical thread. Returns the bright body and the shaded thread groove apart.
function hexNutGeometry(outerR,h){
 const apothem=outerR*Math.sqrt(3)/2,face=apothem*.95,slope=Math.tan(pi/6),boreR=outerR*.52;
 const minor=boreR-.3,sink=boreR*1.1,pitch=outerR>4.5?.8:.7,across=12,around=72;
 const bin=()=>({P:[],N:[],I:[]}),body=bin(),thread=bin();
 const vert=(b,p,n)=>{b.P.push(...p);b.N.push(...n);return b.P.length/3-1;};
 // Winding follows the normals given.
 const tri=(b,i,j,k)=>{
  const [A,B,C]=[i,j,k].map(v=>new T.Vector3().fromArray(b.P,3*v));
  const n=B.sub(A).cross(C.sub(A));if(n.lengthSq()<1e-12)return;
  const m=new T.Vector3().fromArray(b.N,3*i).add(new T.Vector3().fromArray(b.N,3*j)).add(new T.Vector3().fromArray(b.N,3*k));
  b.I.push(...(n.dot(m)>0?[i,j,k]:[i,k,j]));
 };
 const quad=(b,i,j,k,l)=>{tri(b,i,j,k);tri(b,i,k,l);};
 // Radius of the hex outline, and the height the chamfer cone leaves it there.
 const hex=a=>apothem/Math.cos(((a%(pi/3))+pi/3)%(pi/3)-pi/6);
 const drop=rho=>(rho-face)*slope;
 for(let f=0;f<6;f++){
  const mid=f*pi/3+pi/6,flat=[Math.cos(mid),Math.sin(mid),0];
  let low,high;
  for(let i=0;i<=across;i++){
   const a=f*pi/3+pi/3*i/across,rho=apothem/Math.cos(a-mid),x=rho*Math.cos(a),y=rho*Math.sin(a),z=drop(rho);
   const l=vert(body,[x,y,z],flat),u=vert(body,[x,y,h-z],flat);
   if(i)quad(body,low,l,u,high);
   low=l;high=u;
  }
 }
 for(const up of [1,-1]){
  const z0=up>0?h:0,tilt=Math.sin(pi/6),lift=Math.cos(pi/6)*up,n=6*across;
  const rows=Array.from({length:n+1},(_,i)=>{
   const a=i*tau/n,c=Math.cos(a),s=Math.sin(a),rho=hex(i%across?a:0),cone=[tilt*c,tilt*s,lift];
   return [vert(body,[sink*c,sink*s,z0],[0,0,up]),vert(body,[face*c,face*s,z0],[0,0,up]),
    vert(body,[face*c,face*s,z0],cone),vert(body,[rho*c,rho*s,z0-up*drop(rho)],cone)];
  });
  for(let i=0;i<n;i++){
   const p=rows[i],q=rows[i+1];
   quad(body,p[0],p[1],q[1],q[0]);quad(body,p[2],p[3],q[3],q[2]);
  }
 }
 // Bore: the thread surface, opened by the countersink wherever that is wider.
 const rows=Math.ceil(h/(pitch/6)),grid=[];
 const ridge=(a,z)=>{
  const u=(z-pitch*a/tau)/pitch,t=1-Math.abs(2*(u-Math.floor(u))-1);
  return minor+(boreR-minor)*Math.max(0,Math.min(1,(t-.15)/.7));
 };
 const depth=sink-minor,zs=Array.from({length:rows+1},(_,i)=>h*i/rows).filter(z=>Math.abs(z-depth)>.06&&Math.abs(h-z-depth)>.06);
 zs.push(depth,h-depth);zs.sort((a,b)=>a-b);
 const radius=(a,z)=>Math.max(ridge(a,z),sink-Math.min(z,h-z));
 for(let i=0;i<=around;i++){
  const a=i*tau/around,c=Math.cos(a),s=Math.sin(a);
  grid.push(zs.map(z=>{
   const r=radius(a,z),da=(radius(a+.01,z)-radius(a-.01,z))/.02/r,dz=(radius(a,Math.min(h,z+.01))-radius(a,Math.max(0,z-.01)))/(Math.min(h,z+.01)-Math.max(0,z-.01));
   const n=new T.Vector3(-c-da*s,-s+da*c,dz).normalize();
   return {p:[r*c,r*s,z],n:[n.x,n.y,n.z],cone:sink-Math.min(z,h-z)>=ridge(a,z)-1e-6};
  }));
 }
 for(let i=0;i<around;i++)for(let j=0;j<zs.length-1;j++){
  const q=[grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]];
  const b=q.filter(v=>v.cone).length>2?body:thread;
  quad(b,...q.map(v=>vert(b,v.p,v.n)));
 }
 const [bodyGeo,threadGeo]=[body,thread].map(b=>{
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(b.P,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(b.N,3));
  g.setIndex(b.I);return g;
 });
 return {body:bodyGeo,thread:threadGeo};
}
window._evHexNut=hexNutGeometry;
function realHexNut(k,g,mat,x,y,z,outerR,h,yaw=0){
 const holder=group(g,x,y,z,yaw),geo=hexNutGeometry(outerR,h);
 const threadMat=new T.MeshStandardMaterial({color:0x3a4046,roughness:.5,metalness:.75});
 threadMat.userData.alloy=.75;
 k.put(holder,geo.body,mat);
 k.put(holder,geo.thread,threadMat);
 return holder;
}
// Real smooth chamfered flat washer (zero radial faceting, machined metal finish).
function realWasher(k,g,mat,x,y,z,outerR,innerR,h){
 const b=Math.min(.18,h*.22);
 smoothTurn(k,g,mat,x,y,z,[
  [innerR,0],[outerR-b,0],[outerR,b],[outerR,h-b],[outerR-b,h],[innerR+b,h],[innerR,h-b],[innerR,0]
 ],56,true);
}
// Complete pan-head M4 x 16 threaded screw (replaces headless limitScrewA/B everywhere).
function realScrews(parent,list,name='panScrews'){
 if(typeof window._evBenchProTools?.parts?.screws==='function'){
  return window._evBenchProTools.parts.screws(parent,list,alloy,name);
 }
 const k=kit(),grp=group(parent),zinc=machined(0xc6ccd0,.3,.85);
 grp.name=name;
 for(const [x,y,z,deg,up] of list){
  const s=group(grp,x,y,z+(up?2.5:4),deg);
  if(up)s.rotation.x=pi;else s.rotation.x=pi/2-Math.atan2(2,16);
  smoothTurn(k,s,zinc,0,0,0,[[0,-16],[1.2,-16],[1.9,-15.3],[1.9,-1.2],[2,0],[4,0],[4,1.6],[3.2,2.4],[0,2.5]],32,true);
 }
 return grp;
}
// Spun 304 stainless steel round magnetic parts dish (Ø108 x 24 mm, 96 segs, rolled rim, zero brush-ray banding).
function magneticDish(k,parent,x,y,z=0){
 const dish=group(parent,x,y,z);dish.name='magneticDish';
 // Concentric radial-lathe sheen texture: runs circumferentially along U so zero starburst streaks occur
 const sc=document.createElement('canvas');sc.width=64;sc.height=512;
 const sx=sc.getContext('2d');
 sx.fillStyle='#c8c8c8';sx.fillRect(0,0,64,512);
 for(let yy=0;yy<512;yy++){
  const v=182+Math.round(38*Math.sin(yy*.85)+18*Math.sin(yy*2.3));
  sx.fillStyle=`rgb(${v},${v},${v})`;sx.fillRect(0,yy,64,1);
 }
 const spunMap=new T.CanvasTexture(sc);spunMap.wrapS=T.RepeatWrapping;spunMap.wrapT=T.ClampToEdgeWrapping;
 const steel=new T.MeshStandardMaterial({color:0xc9d0d6,roughness:.30,metalness:.90,roughnessMap:spunMap});
 steel.userData.alloy=.90;
 const brightLip=machined(0xdce2e8,.17,.93);
 const rubberFoot=new T.MeshStandardMaterial({color:0x171a1f,roughness:.88,metalness:.0});
 // Non-marring rubber magnet base ring underneath (sits cleanly at z=0)
 smoothTurn(k,dish,rubberFoot,0,0,0,[[26,0],[36.5,0],[37.2,.8],[37.2,2.2],[35.8,2.6],[26,2.6]],72,true);
 // Outer pressed stainless bowl wall & bottom
 smoothTurn(k,dish,steel,0,0,0,[
  [0,1.8],[34.5,1.8],[37.0,2.4],[39.2,4.0],[48.8,17.2],[50.8,19.8],[52.5,21.5]
 ],96,true);
 // Smooth rolled circular rim lip (brighter polished stainless edge)
 const lip=[];
 for(let i=0;i<=12;i++){
  const a=-.4*pi+i/12*(1.55*pi);
  lip.push([51.6+2.2*Math.cos(a),22.0+2.2*Math.sin(a)]);
 }
 smoothTurn(k,dish,brightLip,0,0,0,lip,96,true);
 // Interior concave stainless floor with subtle concentric embossed magnet bead at r=26..29 mm
 smoothTurn(k,dish,steel,0,0,0,[
  [49.6,21.6],[47.6,18.2],[38.2,5.6],[35.6,4.2],[31.0,4.0],[28.8,4.05],
  [27.6,4.65],[26.4,4.65],[25.2,4.05],[0,4.0]
 ],96,true);
 return dish;
}
// Realistic Ø72 x 19 mm PVC electrical insulation tape roll: layered spiral top/bottom vinyl rings,
// textured kraft cardboard core, and a smoothly curving thin PVC tail peeling off the drum.
function tapeRoll(k,parent,x,y,z=0,ang=0){
 const tape=group(parent,x,y,z,ang);tape.name='electricalTape';
 // Concentric layered PVC edge texture for top/bottom faces
 const tc=document.createElement('canvas');tc.width=tc.height=512;
 const tx=tc.getContext('2d');
 tx.fillStyle='#191c22';tx.fillRect(0,0,512,512);
 for(let r=138;r<=254;r+=1.75){
  const shade=22+Math.round(11*Math.sin(r*3.1)+5*Math.cos(r*7.4));
  tx.strokeStyle=`rgb(${shade},${shade+2},${shade+5})`;
  tx.lineWidth=1.1;tx.beginPath();tx.arc(256,256,r,0,tau);tx.stroke();
 }
 const edgeTex=new T.CanvasTexture(tc);edgeTex.colorSpace=T.SRGBColorSpace;edgeTex.anisotropy=8;
 const pvcOuter=new T.MeshStandardMaterial({color:0x171a20,roughness:.30,metalness:.03});
 const pvcSide=new T.MeshStandardMaterial({map:edgeTex,roughness:.44,metalness:.02});
 // Outer glossy-satin PVC cylindrical wrap (72 smooth segments with chamfered 0.35 mm edges)
 smoothTurn(k,tape,pvcOuter,0,0,0,[[35.6,0],[36.0,.35],[36.0,18.65],[35.6,19.0]],72,true);
 // Layered concentric top & bottom faces
 const ringGeo=new T.RingGeometry(21.6,35.65,72,1);
 const topCap=k.put(tape,ringGeo,pvcSide,0,0,19.0);
 const botCap=k.put(tape,ringGeo.clone(),pvcSide,0,0,0.02);botCap.rotation.x=pi;
 // Fibrous kraft cardboard core with diagonal inner spiral seam
 const kc=document.createElement('canvas');kc.width=256;kc.height=128;
 const kx=kc.getContext('2d');
 kx.fillStyle='#bfa37c';kx.fillRect(0,0,256,128);
 for(let i=0;i<600;i++){
  kx.fillStyle=i%2?'rgba(95,72,44,0.12)':'rgba(232,212,180,0.14)';
  kx.fillRect((i*37)%256,(i*53)%128,4+(i%8),1);
 }
 kx.strokeStyle='rgba(88,66,40,0.38)';kx.lineWidth=1.6;
 for(let s=-128;s<384;s+=64){kx.beginPath();kx.moveTo(s,0);kx.lineTo(s+96,128);kx.stroke();}
 const kraftTex=new T.CanvasTexture(kc);kraftTex.colorSpace=T.SRGBColorSpace;kraftTex.wrapS=T.RepeatWrapping;
 const kraftMat=new T.MeshStandardMaterial({map:kraftTex,roughness:.88,metalness:0});
 smoothTurn(k,tape,kraftMat,0,0,0,[
  [18.8,0],[21.6,0],[21.6,19.0],[18.8,19.0],[18.8,0]
 ],72,true);
 // Thin curved peeling PVC tape tail (0.24 mm thick, gently peeling tangent off the drum with a natural S-curl)
 const tailPts=[];
 const a0=-.18;
 for(let i=0;i<=28;i++){
  const t=i/28;
  if(t<.22){
   const a=a0+(t/.22)*(-.14);
   tailPts.push([36.05*Math.cos(a),36.05*Math.sin(a)]);
  }else{
   const u=(t-.22)/.78;
   const a1=a0-.14;
   const sx=36.05*Math.cos(a1),sy=36.05*Math.sin(a1);
   const tx=Math.sin(a1),ty=-Math.cos(a1); // outward tangent in -angle direction
   const nx=Math.cos(a1),ny=Math.sin(a1);
   const dist=25.5*u;
   const flare=2.8*u*u+1.4*Math.sin(u*pi*1.35)*u;
   tailPts.push([sx+tx*dist+nx*flare,sy+ty*dist+ny*flare]);
  }
 }
 const tp=[],tn=[],tidx=[];
 const halfT=.13,h=18.85,z0=.08;
 // Build thin curved 3D ribbon with smooth normals on outer & inner faces
 for(let side=0;side<2;side++){
  const sign=side?1:-1,base=tp.length/3;
  for(let i=0;i<tailPts.length;i++){
   const p=tailPts[i],a=tailPts[Math.max(0,i-1)],b=tailPts[Math.min(tailPts.length-1,i+1)];
   const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;
   const ox=-dy/l*sign,oy=dx/l*sign;
   const x=p[0]+ox*halfT,y=p[1]+oy*halfT;
   // Slight scissor-cut slant at very tip
   const topZ=z0+h-(i===tailPts.length-1?.35:0);
   tp.push(x,y,z0,x,y,topZ);
   tn.push(ox,oy,0,ox,oy,0);
   if(i){
    const q=base+2*i;
    if(side)tidx.push(q-2,q,q+1,q-2,q+1,q-1);
    else tidx.push(q-2,q+1,q,q-2,q-1,q+1);
   }
  }
 }
 const tGeo=new T.BufferGeometry();
 tGeo.setAttribute('position',new T.Float32BufferAttribute(tp,3));
 tGeo.setAttribute('normal',new T.Float32BufferAttribute(tn,3));
 tGeo.setIndex(tidx);
 const tailMat=new T.MeshStandardMaterial({color:0x16191f,roughness:.28,metalness:.04,side:T.DoubleSide});
 k.put(tape,tGeo,tailMat);
 return tape;
}
// Realistic industrial 16 AWG hook-up wire spool: spoked ABS plastic flanges with inspection windows,
// circular technical spec sticker, real 3D helical wound wire turns, and multi-strand copper tail.
function wireSpool(k,parent,x,y,z,ang,jacketHex,codeText){
 const b=group(parent,x,y,z,ang);b.name='wireSpool_'+codeText;
 const abs=new T.MeshStandardMaterial({color:0x23272e,roughness:.58,metalness:.04});
 const absDark=new T.MeshStandardMaterial({color:0x171a1f,roughness:.66,metalness:.03});
 // Same jacket and copper as the loose ends on the benches.
 const wire=window._evWireKit,shade={RED:'red',BLK:'black',YEL:'yellow'}[codeText];
 const pvc=wire.jacketMat(shade?wire.jacket[shade]:jacketHex);
 const copper=wire.copperMat();
 // Two molded ABS bobbin flanges at y = ±21..±24 mm, each with 4 curved inspection window cutouts!
 const flangeShape=new T.Shape().absarc(0,0,37.8,0,tau,false);
 flangeShape.holes.push(new T.Path().absarc(0,0,9.2,0,tau,true));
 for(let w=0;w<4;w++){
  const a0=w*pi/2+.26,a1=(w+1)*pi/2-.26;
  const slot=new T.Path();
  slot.absarc(0,0,31.2,a0,a1,false);
  slot.absarc(0,0,17.2,a1,a0,true);
  slot.closePath();
  flangeShape.holes.push(slot);
 }
 const flangeGeo=new T.ExtrudeGeometry(flangeShape,{
  depth:2.4,bevelEnabled:true,bevelThickness:.38,bevelSize:.38,bevelSegments:2,curveSegments:48
 });
 flangeGeo.rotateX(pi/2);
 for(const s of [-1,1]){
  const fm=k.put(b,flangeGeo,abs,0,s>0?23.6:-21.2,0);
  // Rolled outer rim bead + center arbor boss ring (72 smooth segments; keep winding outward when s=-1!)
  const rimPts=[[36.6,s*20.8],[38.4,s*21.3],[38.5,s*22.5],[38.4,s*23.7],[36.6,s*24.2]];
  const bossPts=[[9.0,s*20.8],[12.8,s*20.8],[13.2,s*24.4],[9.0,s*24.4],[9.0,s*20.8]];
  if(s<0){rimPts.reverse();bossPts.reverse();}
  smoothTurn(k,b,abs,0,0,0,rimPts,72,false);
  smoothTurn(k,b,absDark,0,0,0,bossPts,56,false);
 }
 // Inner arbor barrel tube + core backing cylinder underneath the helical windings
 smoothTurn(k,b,absDark,0,0,0,[[9.0,-21.2],[9.0,21.2]],48,false);
 smoothTurn(k,b,pvc,0,0,0,[[29.1,-20.6],[29.1,20.6]],64,false);
 // Real 3D helical wound outer wire layer (14 tight continuous turns, rWire = 1.48 mm, rCenter = 30.2 mm)
 const turns=14,samples=turns*32,helixPts=[];
 for(let i=0;i<=samples;i++){
  const t=i/samples,a=t*turns*tau,yy=-19.4+t*38.8;
  const rr=30.15+.14*Math.sin(t*pi*6);
  helixPts.push(new T.Vector3(rr*Math.cos(a),yy,rr*Math.sin(a)));
 }
 const helixCurve=new T.CatmullRomCurve3(helixPts);
 k.put(b,new T.TubeGeometry(helixCurve,turns*28,1.46,16,false),pvc);
 // Circular technical spec label on the visible front flange (-Y face), text cleanly inside ring
 const lc=document.createElement('canvas');lc.width=lc.height=256;
 const lx=lc.getContext('2d');
 lx.fillStyle='#ecebe4';lx.beginPath();lx.arc(128,128,122,0,tau);lx.fill();
 lx.strokeStyle='#22262c';lx.lineWidth=3.5;lx.beginPath();lx.arc(128,128,114,0,tau);lx.stroke();
 lx.fillStyle='#1c2026';lx.textAlign='center';lx.textBaseline='middle';
 lx.font='bold 20px Arial';lx.fillText('16 AWG · 1.5 mm²',128,64);
 lx.font='bold 18px Arial';lx.fillText('600V · 105°C · ' + codeText,128,192);
 // Punch center arbor hole transparent
 lx.globalCompositeOperation='destination-out';
 lx.beginPath();lx.arc(128,128,46,0,tau);lx.fill();
 const lTex=new T.CanvasTexture(lc);lTex.colorSpace=T.SRGBColorSpace;lTex.anisotropy=8;
 const lMat=new T.MeshStandardMaterial({map:lTex,transparent:true,roughness:.74,polygonOffset:true,polygonOffsetFactor:-1});
 const lbl=k.put(b,new T.CircleGeometry(33.5,64),lMat,0,-24.28,0);
 lbl.rotation.x=pi/2;lbl.castShadow=false;
 // Natural draped wire tail leaving the outer coil and resting cleanly on the bench (z >= -37.04)
 const tailCurve=new T.CatmullRomCurve3([
  new T.Vector3(30.2,18.2,0),new T.Vector3(33.8,14.0,-11.0),new T.Vector3(40.2,3.5,-24.5),
  new T.Vector3(45.6,-12.5,-35.6),new T.Vector3(44.2,-27.5,-36.85),new T.Vector3(34.5,-43.5,-36.85)
 ]);
 const tail=new T.TubeGeometry(tailCurve,40,1.46,18,false);
 k.put(b,tail,pvc);
 // Square-cut jacket shoulder + 19-strand twisted copper at the stripped tip
 k.put(b,wire.shoulder(tail,tailCurve,true),pvc);
 k.put(b,wire.aim(wire.strandTip(1.46,7,codeText.length),tailCurve.getPointAt(1),tailCurve.getTangentAt(1)),copper);
 return b;
}
function esd(root,k){
 const {box,cyl,turn,poly,outline,tube,ink,bevelPad:pad}=k;
 const brass=machined(0xc59a4c,.28,.88);
 const esdStruct=group(root),esdTools=group(root);
 esdStruct.name='esdStruct';esdTools.name='esdTools';
 root.userData.toolsGroup=esdTools;
 let g=esdStruct;
 // The mat runs on without an edge; only its grounding hardware is fixed to it.
 smoothTurn(k,g,rubber,1612,442,0,[[14.5,0],[13.5,1.2],[5,1.2]],64,true);
 smoothTurn(k,g,brass,1612,442,1.2,[[10.5,0],[10,1.4],[9,2],[5,2],[5,3.2],[4.4,3.5],[0,3.5]],64,true);
 g=esdTools;
 draftingPencil(g,1390,-455,0,-16);
 // Common-point ground block beside the finite ESD mat on the concrete bench: rubber base, anodised cap, two banana jacks.
 poly(g,rubber,1775,-240,0,3,outline(72,50,9,6));
 poly(g,alloy(0x2b313a,.42,.7),1775,-240,3,10,outline(68,46,8,6));
 ink(g,1775,-228,13,46,10,256,56,c=>{c.fillStyle='#e8ebee';c.font='bold 40px Arial';c.fillText('ESD GND',128,30);});
 for(const x of [1761,1789]){
  smoothTurn(k,g,brass,x,-248,13,[[6.2,0],[6.2,1],[5,1.6],[2.2,1.6],[2.2,.2]],48,true);
  cyl(g,0x080909,x,-248,13.3,2.2,.3,32);
 }
 const path=[[1612,442,3.25],[1612,442,10],[1660,425,10.5],[1726,380,9.5],[1746,240,9.5],[1754,60,9.5]];
 for(let i=0;i<=54;i++){
  const t=i/54,a=t*tau*9,b=7.5*Math.sin(a);
  path.push([1756+18*t+b,20-218*t+.22*b,9.1+6.8*Math.cos(a)]);
 }
 path.push([1775,-204,9],[1775,-218,8]);
 tube(g,black,path,460,2.2,14);
 cyl(g,black,1612,442,6,6,5,40);
 // Realistic woven ESD wrist strap: ribbed elastic band, matte ABS buckle slide, chamfered snap housing, stainless stud & molded strain-relief boot
 const strap=group(g,1520,-240,0,-16);
 const bandMat=new T.MeshStandardMaterial({color:0x1b2028,roughness:.92,metalness:.02});
 const blueWeave=new T.MeshStandardMaterial({color:0x21588d,roughness:.88,metalness:.02});
 smoothTurn(k,strap,bandMat,0,0,0,[[30,0],[32.8,0],[32.8,19],[30,19],[30,0]],72,true);
 strap.children.forEach(c=>{c.scale.x=1.2;});
 const bandAccent=group(strap);
 smoothTurn(k,bandAccent,blueWeave,0,0,0,[[33.0,2.2],[33.2,2.5],[33.2,16.5],[33.0,16.8]],72,true);
 // Subtle circumferential elastic weave ribs around the blue band
 for(let i=0;i<6;i++){
  const zr=3.6+i*2.35;
  smoothTurn(k,bandAccent,bandMat,0,0,0,[[33.15,zr],[33.42,zr+.35],[33.15,zr+.7]],72,true);
 }
 bandAccent.scale.x=1.2;
 // Opposite-side matte ABS strap adjustment buckle + stainless contact plate inside
 const buckle=group(strap,-39.5,0,0);
 pad(buckle,0x1d2128,0,0,1.5,6.5,21,16.5,1.8);
 box(buckle,machined(0xb8c0c8,.28,.88),2.8,0,9.5,1.2,16,13);
 // Molded snap housing cap + brushed stainless snap stud + angled rubber strain-relief boot (zero flat white disc!)
 const snapBox=group(strap,39.2,0,0);
 pad(snapBox,0x1f232a,0,0,0,9.5,23,20.5,2.4);
 pad(snapBox,0x272c35,0,0,20.2,8.4,19,2.2,2.0);
 smoothTurn(k,snapBox,machined(0x9ca4ad,.28,.88),0,0,22.2,[[4.6,0],[4.6,.7],[3.8,1.3],[2.4,1.3],[2.1,2.2],[0,2.2]],40,true);
 const strainBoot=cyl(snapBox,0x181b20,5.2,0,22.0,2.7,7.5,24);
 strainBoot.rotation.z=pi/2;strainBoot.rotation.y=-.22;
 tube(g,black,[[1562,-252,21.6],[1574,-256,16.5],[1604,-279,2.4],[1644,-285,1.95],
  [1697,-253,2.6],[1736,-240,6],[1752,-246,24],[1761,-248,21]],72,1.85,16);
 cyl(g,black,1761,-248,18.6,4,8,40);
 // Spun brushed stainless steel magnetic parts dish with XT90 pair, smooth washers & round-bore hex nuts
 const dish=magneticDish(k,g,-388,-90,0);
 spare(dish,'xt1plug',-13,9,4.1,-4);
 spare(dish,'xt1socket',13,9,4.1,173,pi);
 const washerSteel=machined(0xc2c9d0,.26,.88),nutBrass=machined(0xd6a64c,.26,.88),nutZinc=machined(0xcad1d8,.24,.90);
 for(const i of [-1,1]){
  const x=10*i;
  realWasher(k,dish,washerSteel,x,-17,4.05,5.1,2.2,.9);
  realHexNut(k,dish,i<0?nutBrass:nutZinc,x,-17,4.95,4.2,3.4,i*36);
 }
 // Complete threaded M4 x 16 pan-head screws beside the dish (replaces headless limitScrewA/B)
 realScrews(g,[[-312,-102,0,63,false],[-312,-68,0,81,false]],'esdDishScrews');
 spare(g,'anl',-262,-105,0,-8);
 ballDriver(g,1415,-620,6,true);
 ballDriver(g,1485,-635,-4,false);
 dinStub(g,-258,-349,0,134,-6);
 strayFasteners(g,-275,-215,0);
 closedRoll(g);
 precisionDriver(g,1380,-860,0,-8,true);
 tapeRoll(k,g,1505,-830,0,0);
}
function lug(g,{turn,box},bore){
 const copper=0xad6238,r=bore+3;
 turn(g,copper,0,0,0,[[r,0],[r,2],[bore,2],[bore,0]],12,true);
 box(g,copper,0,-r-2,1,7,7,2);
 turn(g,copper,0,-r-4,3.5,[[2.6,-10],[3.5,-10],[3.5,0],[2,2]],8);
}
function dark(g,{box,cyl,bevelPad:pad,turn,ink,tube,bevelPoly:poly,outline}){
 draftingPencil(g,-520,-430,0,-24);
 const glass=new T.MeshStandardMaterial({color:0xdcebf1,roughness:.08,opacity:.14,
  transparent:true,depthWrite:false});
 function lens(host,y,z,w,h){
  const panel=box(host,glass,0,y,z,w,h,.2);panel.castShadow=false;panel.renderOrder=3;
 }
 box(g,0x455360,575,600,7,3850,24,14);
 const crimson=0x9e202c,holster=new T.MeshStandardMaterial({color:0x20242a,roughness:.82,
  roughnessMap:typeof pebble!=='undefined'?pebble:null});
 const d=group(g,-740,-110,0,-6);
 d.name='meter';d.scale.set(86/98,184/201,52/54.4);
 pad(d,holster,0,0,0,98,201,46,13);
 pad(d,0x2e343c,0,0,43,86,189,5,10);
 for(const s of [-1,1])for(const y of [-73,73])pad(d,holster,45*s,y,39,8,38,12,3);
 for(const s of [-1,1])for(const t of [-1,1])for(let i=0;i<3;i++)
  box(d,0x343940,s*45.8,t*(65+7*i),51,6,3,1.6);
 poly(d,nickel,0,63,48,2,outline(79,42,4),[outline(73,37,2)]);
 box(d,black,0,63,48,74,38,1);
 lens(d,63,48.8,72,36);
 ink(d,0,63,48.5,72,36,512,256,c=>{
  c.fillStyle='#b2c5b4';c.fillRect(0,0,512,256);c.fillStyle='#16241c';
  c.font='bold 31px monospace';c.fillText('AUTO   DC',129,31);
  c.font='bold 120px monospace';c.fillText('0.00 V',256,128);
  for(let i=0;i<41;i++)c.fillRect(35+11*i,225,6,i%5?-10:-18);
 });
 for(let i=0;i<4;i++)pad(d,[0x2bb89c,black,crimson,black][i],i*18-27,32,48,15,9,3,3);
 ink(d,0,-14,48,82,78,448,448,c=>{
  c.font='bold 26px Arial';c.fillStyle='white';
  ['OFF','V~','V=','mV','Ω','Hz','mA','A','µA'].forEach((v,i)=>{
   const a=(i-4)*.6;c.fillText(v,224+179*Math.sin(a),224-182*Math.cos(a));
  });
 });
 turn(d,crimson,0,-14,48,[[22.8,0],[24,0],[24,1],[22.8,1]],48,true);
 turn(d,black,0,-14,48,[[23,0],[23,1],[22,2],[0,2]],32,true);
 pad(d,0x474e54,0,-14,50,15,41,2,6).rotation.z=1.2;
 const handle=group(d,0,-14,52,1.2/rad);
 pad(handle,black,0,0,0,11,33,2,5);
 for(let j=-1;j<=1;j++)box(handle,rubber,0,5*j,2,9,2,.8);
 box(d,0xf2f3f5,-15,-8,52,6,2,.15).rotation.z=.37;
 ink(d,0,-62,48,80,9,512,64,c=>{
  c.fillStyle='white';c.font='bold 42px Arial';
  ['10A','mA','COM','VΩ'].forEach((v,i)=>c.fillText(v,64+128*i,32));
 });
 for(let i=0;i<4;i++){
  const x=-30+i*20;
  cyl(d,crimson,x,-78,48.4,8.4,.9,20);
  cyl(d,i===2?rubber:0x541c25,x,-78,48.8,7.3,.7,20);
  cyl(d,0x0d1013,x,-78,49,5,.3);
  if(i<2)continue;
  const j=i-2,c=j?crimson:0x1b1f24;
  cyl(d,c,x,-78,51.4,6,6);
  const path=j?
   [[-721.3,-183.8,51.8],[-707,-225,53],[-701,-262,23],[-728,-291,16],[-799,-311,4],
    [-839,-358,3],[-811,-387,3],[-781,-375,4],[-749,-361,7],[-734,-385,10]]:
   [[-738.75,-181.93,51.8],[-743,-229,47],[-744,-264,11],[-713,-296,3],[-635,-318,3],
    [-553,-355,3],[-555,-411,3],[-609,-417,3],[-650,-380,5],[-687,-377,9],[-694,-399,10]];
  tube(g,c,path,52,3,7);
  const p=group(g,...path[path.length-1],j?177:184);
  turn(p,c,0,0,0,[[3,0],[5,8],[7,15],[8,29],[6.8,63],[8,72],[10,74],[10,80],[6,82],[3,107]],10);
  turn(p,rubber,0,0,0,[[8.1,22],[8.1,28],[7.3,56]],10);
  turn(p,silver,0,0,0,[[1.8,107],[1.8,122],[0,131]],8);
 }
 const clamp=group(g,-585,-165,0,7);
 clamp.name='clampMeter';
 pad(clamp,0x1e2228,0,-45,0,65,152,27,13);
 pad(clamp,0x30363e,0,-45,26,58,145,4,11);
 poly(clamp,0x292e35,0,0,7,17,[[-24,37],[-31,24],[-31,0],[-23,3],[-21,22]]);
 for(const s of [-1,1]){
  const jaw=group(clamp);jaw.scale.x=s;
  poly(jaw,0x15181d,0,0,5,22,[[.95,120.21],[12,118],[25,106],[31,88],[30,64],[18,23],
   [1,23],[1,52],[13,61],[20,76],[20,90],[13,104],[.95,112.25]],[],.85);
  cyl(clamp,alloy(0x454b54,.36),s*14,31,28,5,3,16);
 }
 pad(clamp,crimson,0,19,29,61,4,4,1.8,.7);
 turn(clamp,black,0,-5,30,[[18,0],[18,1],[17,2],[0,2]],28,true);
 pad(clamp,0x505962,0,-5,32,10,30,3,4).rotation.z=-.58;
 pad(clamp,crimson,0,-33,30,22,9,2,3);
 ink(clamp,0,-33,32,19,7,128,48,c=>{c.fillStyle='white';c.font='bold 38px Arial';c.fillText('HOLD',64,24);});
 box(clamp,black,0,-67,30,55,39,2);
 lens(clamp,-67,31.3,51,33);
 ink(clamp,0,-67,31,51,33,320,200,c=>{
  c.fillStyle='#222d35';c.fillRect(0,0,320,200);c.fillStyle='#d9ebe2';
  c.font='bold 76px monospace';c.fillText('0.0 A',160,85);
  c.font='bold 35px monospace';c.fillText('DC',160,162);
 });
 const tray=group(g,-690,-621,0,-4),billet=alloy(0x23272e,.36,.72);
 pad(tray,billet,0,0,0,190,115,3,10);
 poly(tray,billet,0,0,3,11,outline(188,113,10),[outline(179,104,7)]);
 poly(tray,alloy(0x9aa4b0,.33),0,0,13.8,.7,outline(187,112,10),[outline(185,110,9)],.1);
 spare(tray,'anl',-66,0,3,6);
 spare(tray,'xt1plug',-20,9,3,-14);
 spare(tray,'xt1socket',16,5,3,167,pi);
 for(let i=0;i<3;i++)terminal(tray,['wire250','wire251','wire254'][i],42+i*16,16-i*5,3,16*i-12);
 realScrews(tray,[[43,-24,3,58,false],[63,-29,3,69,false]],'darkTrayScrews');
 dinStub(g,-536,-624,0,110,-11);
}
function waxedCanvas(pocket=false){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const c=canvas.getContext('2d');
 c.fillStyle='#8e1930';c.fillRect(0,0,256,256);
 for(let i=0;i<256;i+=2){
  c.fillStyle=i%4?'#480b1c32':'#ff9b9930';c.fillRect(i,0,1,256);
  c.fillStyle=i%4?'#32041135':'#f6817928';c.fillRect(0,i,256,1);
 }
 for(const x of [24,77,141,198,238]){
  const grad=c.createLinearGradient(x-9,0,x+11,0);
  grad.addColorStop(0,'#23000800');grad.addColorStop(.4,'#38020b45');
  grad.addColorStop(.53,'#ffd2a82c');grad.addColorStop(1,'#ffc58c00');
  c.fillStyle=grad;c.fillRect(x-9,0,20,256);
 }
 c.strokeStyle='#d18475';c.lineWidth=.9;c.setLineDash([3,2]);
 c.strokeRect(4,4,248,248);
 if(pocket){
  c.strokeRect(7,10,242,238);
  for(let i=1;i<6;i++){const x=9+i*238/6;c.beginPath();c.moveTo(x,12);c.lineTo(x,247);c.stroke();}
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return new T.MeshStandardMaterial({map,roughness:.90,metalness:0});
}
function tieTail(k,parent,leather,points){
 // Sweep a five millimetre strip with a thin, rounded cross-section.
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
 const p=[],idx=[];
 for(let i=0;i<=24;i++){
  const v=curve.getPoint(i/24),t=curve.getTangent(i/24);
  const across=new T.Vector3(-t.y,t.x,0).normalize(),up=t.clone().cross(across);
  for(let j=0;j<8;j++){
   const a=tau*j/8,pt=v.clone().addScaledVector(across,2.5*Math.cos(a)).addScaledVector(up,.79*Math.sin(a));
   p.push(pt.x,pt.y,pt.z);
   if(i){const u=i*8+j,w=i*8+(j+1)%8;idx.push(u-8,w-8,w,u-8,w,u);}
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geo.setIndex(idx);geo.computeVertexNormals();k.put(parent,geo,leather);
}
function precisionDriver(parent,x,y,z,angle,ph,full=false){
 const fn=!full&&(window._evBenchProTools?.buildMicroDriver||window._evBenchPersonalKit?.buildMicroDriver);
 if(typeof fn==='function')return fn(parent,x,y,z,angle,ph,alloy);
 const {turn,box}=kit(),tool=group(parent,x,y,z+(full?14.5:5.8),angle);
 tool.name=(full?'cushion':'precision')+(ph?'PH':'Flat');
 const d=group(tool),radius=full?2.5:1;
 d.scale.set(radius,(full?105:97)/78,radius);
 const grip=new T.MeshStandardMaterial({color:0x181b1f,roughness:.73});
 const mint=new T.MeshStandardMaterial({color:0x2bb89c,roughness:.74});
 const end=ph?157:147,r=ph?1.5:1.25;
 turn(d,black,0,0,0,[[0,0],[4.8,0],[5.8,1],[5.8,7],[5,8],[4.6,11]],20);
 turn(d,ph?0xb02222:0xd4a51e,0,0,0,[[5.3,8],[5.3,10]],20);
 const m=turn(d,grip,0,0,0,[[5,10],[5.8,16],[5.8,34],[4.3,56],[4.7,65],[5.6,70],[4,77],[2,78]],24);
 const a=m.geometry.attributes.position;
 for(let i=0;i<a.count;i++){
  const f=.94+.06*Math.cos(6*Math.atan2(a.getX(i),a.getZ(i)));
  a.setXYZ(i,a.getX(i)*f,a.getY(i),a.getZ(i)*f);
 }
 m.geometry.computeVertexNormals();
 turn(d,mint,0,0,0,[[5.6,12],[5.8,14],[5.8,17]],20);
 turn(d,mint,0,0,0,[[5,65],[5.8,69],[5.8,71],[4.6,75]],20);
 if(full){
  turn(tool,alloy(0xaeb8c2,.32),0,0,0,[[5,104],[3.2,105],[3.2,194]],20);
  driverTip(tool,205,3.2,ph,turn,box);return;
 }
 turn(tool,silver,0,0,0,[[2,96],[r,97],[r,end-7]],16);
 turn(tool,0x111417,0,0,0,[[r,end-7],[r,end-4],[.35,end]],10);
 box(tool,black,0,end-1.7,0,2.5,3.4,.55);
 if(ph)box(tool,black,0,end-1.7,0,.55,3.4,2.5);
}
function closedRoll(parent){
 const fn=window._evBenchProTools?.buildClosedRoll||window._evBenchPersonalKit?.buildClosedRoll;
 if(typeof fn==='function')return fn(parent,alloy);
 const k=toolKit(),roll=group(parent,-420,-640,0,-4);
 roll.name='rolledPouch';
 const leather=new T.MeshStandardMaterial({color:0x4d3122,roughness:.72});
 const cloth=waxedCanvas(),hem=0x641024;
 const body=k.turn(roll,cloth,0,0,28,[[0,-95],[23,-95],[26,-93],[27,-89],[27,-45],
  [26.6,18],[26,33],[27,54],[27,89],[25,94],[23,95],[0,95]],40);
 const {position,uv}=body.geometry.attributes;
 for(let i=0;i<position.count;i++)uv.setY(i,(position.getY(i)+95)/190);
 for(const s of [-1,1])for(const r of [8,14,20]){
  k.turn(roll,hem,0,0,28,[[r,-95.1],[r+.8,-95.1],[r+.8,-94]],28).rotation.z=s<0?pi:0;
 }
 k.turn(roll,leather,0,0,28,[[26,28],[28,28],[28,34],[26,34]],36);
 k.bevelPad(roll,leather,0,31,54,12,9,5,3,1.4).rotation.z=.46;
 tieTail(k,roll,leather,[[0,31,57],[-17,26,53],[-29,13,35],[-36,-5,7],[-45,-20,1.7],[-43,-48,1.3]]);
 tieTail(k,roll,leather,[[1,32,57],[19,41,52],[30,54,30],[35,62,7],[45,74,1.6],[46,91,1.4]]);
}
function openRoll(parent){
 const fn=window._evBenchProTools?.buildOpenRoll||window._evBenchPersonalKit?.buildOpenRoll;
 if(typeof fn==='function')return fn(parent,alloy);
 const k=toolKit(),roll=group(parent,1540,-540,0,2);
 roll.name='openPouch';
 const brass=alloy(0xc8a44e,.32),gun=alloy(0x44484e,.41);
 const leather=new T.MeshStandardMaterial({color:0x4d3122,roughness:.72});
 function panel(y,z,w,h,d,pocket){
  const m=k.bevelPad(roll,waxedCanvas(pocket),0,y,z,w,h,d,7,1.2);
  const {position,uv}=m.geometry.attributes;
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/w,.5+position.getY(i)/h);
 }
 panel(0,0,280,340,3,false);
 panel(-104,3,274,125,4,true);
 for(let i=-3;i<=3;i++)k.turn(roll,brass,42.5*i,-47,7,[[2.5,0],[2.5,.7],[2,1.35],[0,1.7]],14,true);
 for(const y of [-142,-108]){
  k.turn(roll,gun,-125,y,7,[[5,0],[5,1],[4,1.6],[2.8,1.6],[2.8,0]],20,true);
  k.cyl(roll,0x230e13,-125,y,7,2.75,.4);
 }
 tieTail(k,roll,leather,[[-125,-142,8],[-144,-138,8],[-158,-147,2],[-171,-172,1.5],[-158,-186,1.3],[-132,-190,1.2]]);
 tieTail(k,roll,leather,[[-125,-108,8],[-139,-106,9],[-155,-100,2],[-171,-92,1.4],[-180,-74,1.3],[-172,-57,1.2]]);
 const oxide=alloy(0x22262b,.44,.72),bronze=alloy(0x4b4238,.34,.76);
 const tpe=new T.MeshStandardMaterial({color:0x181b1f,roughness:.76});
 const bail=alloy(0xc49c46,.3);
 for(let i=0;i<3;i++){
  const tool=group(roll,[-106,-40,28][i],[-27,-20,-25][i],3,[2,-3,2][i]);
  const strip=i===0,needle=i===2,steel=strip?oxide:bronze;
  // Account for the jaw bevel and the small tail bail in the overall length.
  const length=(strip?155:needle?160:162)+(strip?.12:-.48),pivot=strip?101:needle?length-40.5:118;
  tool.name=['stripper','nipper','longNose'][i];
  for(const s of [-1,1]){
   const arm=group(tool);arm.scale.x=s;
   const tail=strip?19:21;
   k.bevelPoly(arm,steel,0,0,2,7,[[1,pivot+5],[9,pivot],[14,pivot-27],
    [tail+2,8],[tail-3,8],[6,pivot-29],[0,pivot-9]],[],.6);
   const radius=strip?5.5:7;
   k.tube(arm,tpe,[[tail,7,7],[tail+1,20,7],[17,pivot*.5,7],[12,pivot-24,7]],16,radius,12);
   k.bevelPad(arm,tpe,tail,7,7-radius,2*radius,13,2*radius,5,2.5);
   k.bevelPad(arm,tpe,12,pivot-24,7-radius,2*radius+3,7,2*radius,3,1.7);
   const outline=[[.65,length],[needle?2:strip?8:4,length],[strip?13:needle?8:14,pivot+15],
    [10,pivot-6],[.65,pivot-7]];
   if(strip){
    for(let j=0;j<7;j++){
     const y=pivot+10+j*6.6,r=2.65-j*.27;
     for(let n=0;n<=6;n++)outline.push([.65+r*Math.sin(pi*n/6),y-r*Math.cos(pi*n/6)]);
    }
   }
   k.bevelPoly(arm,steel,0,0,1,11,outline,[],.45);
   if(!strip)k.bevelPoly(arm,alloy(0x756958,.28),0,0,12,.8,
    [[.55,pivot+9],[needle?2.6:6,pivot+14],[1.1,length-1]],[],.13);
   if(needle)for(let j=0;j<8;j++)k.box(arm,oxide,2,141+j*1.7,12.9,2.2,.5,.28);
  }
  k.cyl(tool,steel,0,pivot,7,10,12,24);
  k.cyl(tool,gun,0,pivot,13,6,1.4,20);
  k.cyl(tool,black,0,pivot,13.8,2.2,.3,6);
  if(!needle){
   const spring=[];
   for(let j=0;j<=80;j++){
    const a=j*tau/8;spring.push([-11+j*22/80,pivot-32+2.7*Math.cos(a),7+2.7*Math.sin(a)]);
   }
   k.tube(tool,silver,spring,88,.56,5);
  }
  if(!strip)k.tube(tool,bail,[[17,12,8],[15,6,8],[19,1,8],[25,2,8],[27,6,8],[25,12,8]],16,.88,7);
 }
 precisionDriver(roll,76,-23,3,-3,true);
 precisionDriver(roll,113,-12,3,3,false);
 const ruler=group(roll,5,-106,7,4),anodized=alloy(0x1c2026,.38,.68);
 for(const s of [-1,1])k.bevelPad(ruler,anodized,0,s*7,0,165,14,3.8,2,.6);
 k.cyl(ruler,silver,-75,0,3.3,3.5,.95,20);
 k.cyl(ruler,gun,-75,0,3.65,1.3,.3,10);
 k.ink(ruler,0,0,3.8,163,27,512,96,c=>{
  c.fillStyle='#ecedf0';c.font='bold 11px Arial';
  for(let i=0;i<=150;i++){
   const x=13+i*3.24,h=i%10===0?17:i%5===0?12:6;
   c.fillRect(x,0,1,h);c.fillRect(x,96-h,1,h);
   if(i%10===0){c.fillText(String(i/10),x,71);if(i)c.fillText(String(15+i/10),x,24);}
  }
 });
}
function wood(g,k){
 const {box,bevelPad:pad,bevelPoly:poly,turn,cyl,tube,ink}=k;
 openRoll(g);
 // Realistic industrial hook-up wire spools on left stock zone, open hand-tool roll on right-hand work zone
 const spoolSpecs=[[0xb32624,'RED'],[0x171a20,'BLK'],[0xd1a226,'YEL']];
 for(let i=0;i<3;i++){
  wireSpool(k,g,-802+111*i,-340+9*(i%2),38.5,[-8,7,-4][i],spoolSpecs[i][0],spoolSpecs[i][1]);
 }
 const b=group(g,-702,-620,0,-3);
 const frost=new T.MeshStandardMaterial({color:0xcbdbe0,transparent:true,opacity:.34,depthWrite:false,roughness:.7});
 pad(b,0x8797a1,0,0,0,200,116,2,5);
 for(const x of [-99,-33,33,99])box(b,frost,x,0,13,2,116,24);
 for(const y of [-57,0,57])box(b,frost,0,y,13,200,2,24);
 // Authentic EV-build compartments: bare uncrimped fork lugs, bare ring lugs, SEPARATE loose PVC insulating caps,
 // complete threaded M4 screws, smooth washers & smooth heat-shrink sleeves!
 const forkLugs=['wire250','wire252','wire254'],ringLugs=['wire10','wire25','wire12'];
 const orgWasher=machined(0xc2c9d0,.26,.88);
 const orgShrink=new T.MeshStandardMaterial({color:0x191d23,roughness:.52,metalness:.02});
 const orgScrews=[];
 for(let i=0;i<6;i++)for(let j=0;j<3;j++){
  const ox=(i%3-1)*66+(j-1)*16,oy=(i<3?28:-26)+3*Math.cos(j*3);
  const a=group(b,ox,oy,2,12*Math.sin(i+j));
  if(i===0){
   terminal(a,forkLugs[j%forkLugs.length],0,0,0,170+j*12,true,false);
  }else if(i===1){
   terminal(a,ringLugs[j%ringLugs.length],0,0,0,165+j*18,true,false);
  }else if(i===2){
   terminal(a,forkLugs[j%forkLugs.length],0,0,0,145+j*25,true,true);
  }else if(i===3){
   if(j<2)orgScrews.push([ox,oy,2,65+j*25,false]);
   else realWasher(k,b,orgWasher,ox,oy,2,5.2,2.5,1.1);
  }else if(i===4){
   if(j<2)orgScrews.push([ox,oy,2,-40+70*j,false]);
   else realHexNut(k,b,orgWasher,ox,oy,2,4.2,3.4,18);
  }else{
   smoothTurn(k,a,orgShrink,0,0,3.4,[[3.4,-15],[3.4,15],[2.7,15],[2.7,-15],[3.4,-15]],40,false);
  }
 }
 realScrews(b,orgScrews,'woodOrgScrews');
 const lid=group(b,0,58,25);lid.rotation.x=-191.6*rad;
 spare(g,'anl',-858,-604,0,78);
 pad(lid,frost,0,-58,0,200,116,1.6,5);
 for(const x of [-58,58]){
  // 3D molded two-piece snap-buckle organizer latch outside the front wall (zero wall clipping)
  pad(b,0x22272e,x,-59.1,15.5,24.4,2.0,9.0,1.2);
  pad(b,0x2d333c,x,-60.8,14.8,21.6,2.4,13.6,1.6);
  pad(b,0x252a32,x,-61.6,10.2,21.8,3.2,3.4,1.2);
  for(const rz of [12.4,14.6,16.8])box(b,0x191d23,x,-62.1,rz,16.4,.6,.7);
  for(const sx of [-1,1])pad(b,0x1f242b,x+sx*11.6,-59.8,19.4,2.4,3.4,3.8,.8);
  cyl(b,machined(0xb8c0c8,.28,.86),x,58,24,2.5,25,32).rotation.y=pi/2;
 }
 ductStub(g,-540,-622,0,130,-4);
 wireOffcuts(g,-694,-730,0);
}
function steel(g,{box,pad,poly,turn,ink,outline,cyl,tube,bevelPoly,bevelPad}){
 const mat=group(g,-679,-340,0,1);
 const chrome=alloy(0x383f48,.24,.88),edge=alloy(0xaeb8c2,.28);
 const pocket=(x,y,w,h)=>outline(w,h,8).map(([u,v])=>[x+u,y+v]);
 const holes=[pocket(-126,127,40,199),pocket(-78,127,38,169),pocket(-22,127,50,224),
  pocket(33,160,38,115),pocket(-94,-116,110,235),pocket(8,-116,75,234),
  pocket(79,-113,43,246),pocket(130,-113,40,246)];
 pad(mat,0x10151b,0,0,0,332,518,3,14);
 poly(mat,new T.MeshStandardMaterial({color:0x7a1828,roughness:.88}),0,0,3,2.5,outline(332,518,14),holes);
 poly(mat,new T.MeshStandardMaterial({color:0x22262c,roughness:.88}),0,0,5.5,4,outline(332,518,14),holes.map(a=>a.map(([x,y],i)=>[x+(i<3||i>=9?1:-1),y+(i<6?1:-1)])));
 poly(mat,black,0,0,9.5,2,outline(332,518,14),[outline(323,509,11)]);
 for(const i of [0,1]){
  const w=group(mat,-126+48*i,127,3),size=i?10:13,len=i?125:160;
  w.name='wrench'+size;
  const head=group(w,0,len/2-size-(i?1.01:1.08),0,15);
  bevelPoly(head,chrome,0,0,0,6,[[-1,.48],[-.8,.76],[-.52,.92],[-.5,-.22],[0,-.49],[.5,-.22],[.52,.92],[.8,.76],[1,.48],[1,-.25],[.5,-1],[-.5,-1],[-1,-.25]].map(([x,y])=>[x*size,y*size]),[],.9);
  bevelPad(w,chrome,0,0,.4,12,len-30,5,3,.9);
  pad(w,0x242932,0,0,5.4,7,len-50,.2,3);
  for(const s of [-1,1])box(w,edge,s*4.7,0,5.7,2,len-45,.8);
  ink(w,0,0,5.6,20,7,128,48,c=>{c.fillStyle='#f5f7fa';c.font='bold 42px Arial';c.fillText(String(size),64,24);}).rotation.z=pi/2;
  const ring=(n,r,t)=>Array.from({length:n},(_,j)=>{
   const a=j*tau/n,R=j%2?r:t;return [R*Math.cos(a),R*Math.sin(a)];
  });
  bevelPoly(w,chrome,0,-len/2+size*.83+.77,0,8,ring(20,size*.83,size*.83),[ring(24,size*.51+.8,size*.59+.8)],.9);
 }
 const rat=group(mat,-22,137,3);rat.name='ratchet';
 bevelPoly(rat,chrome,0,0,0,14,[[-9,49],[-18,76],[-16,91],[-9,98],[0,100],[9,98],[16,91],[18,76],[9,49]],[],.9);
 cyl(rat,chrome,0,81,14,14,2,18);box(rat,chrome,0,81,21,9.5,9.5,12);
 cyl(rat,nickel,0,61,14,5,2);box(rat,black,0,61,16,12,6,4).rotation.z=.45;
 turn(rat,chrome,0,0,9,[[8,-25],[7,-13],[6,20],[7,44],[9,57]],14);
 const mint=new T.MeshStandardMaterial({color:0x2bb89c,roughness:.74});
 turn(rat,0x181b1f,0,0,10,[[0,-121.22],[8,-121.22],[10,-117],[9,-108],[10,-82],[8,-38],[10,-22]],24);
 turn(rat,mint,0,0,10,[[9.45,-111],[9.45,-108],[9.25,-106]],24);
 turn(rat,mint,0,0,10,[[10,-23],[10,-17],[6,-17]],10);
 for(let j=0;j<6;j++)turn(rat,rubber,0,0,10,[[9.9-.34*j,-79+7*j],[10-.34*j,-77+7*j]],12);
 for(const i of [0,1]){
  const y=185-i*50,r=i?8.5:9.5;
  turn(mat,chrome,33,y,3,[[r,0],[r,12],[r-.5,14],[r-.5,23],[r,25],[r,53.7],[r-.2,53.7],[r-1,54.9],[r-1,55],[r*.76,55]],24,true);
  turn(mat,edge,33,y,3,[[r,53.7],[r,54],[r-1,55]],24,true);
  ink(mat,33,y-r+.99,55.04,3.1,1.4,96,48,c=>{
   c.fillStyle='#f0f3f6';c.font='bold 43px Arial';c.fillText(i?'10':'13',48,24);
  });
  turn(mat,black,33,y,3,[[r*.92,55],[(i?5:6.5)/.866,54],[(i?5:6.5)/.866,44],[0,44]],6,true);
  turn(mat,chrome,33,y,3,[[r-.36,13],[r-.36,21]],18,true);
  for(let j=0;j<16;j++){
   const a=j*tau/16;
   box(mat,edge,33+(r-.4)*Math.cos(a),y+(r-.4)*Math.sin(a),20,.45,.55,7).rotation.set(.16,0,a,'ZXY');
  }
 }
 for(let i=0;i<2;i++){
  const r=3-i*.5,k=group(mat,35-i*20,-211+i*4,3+r),l=(i?154:172)-(i?1.25:1.71);
  k.name=i?'key5':'key6';
  tube(k,0x23272d,[[0,6,0],[0,l-15,0],[-1,l-7,0],[-6,l-2,0],[-40,l-2,0]],16,r,6);
  turn(k,i?0x30343b:0x9e202c,0,0,0,[[r,40],[r+1,42],[r+1,l-32],[r,l-30]],16);
  turn(k,0x23272d,0,0,0,[[r*.65,0],[r,2],[r*.72,5],[r,7]],6);
 }
 precisionDriver(mat,79,-218,3,-.6,true,true);
 precisionDriver(mat,130,-222,3,.6,false,true);
 spare(mat,'anl',-122,-76,3,-5);
 spare(mat,'xt1plug',-70,-78,3,11);
 for(let i=0;i<2;i++){
  const x=-122+50*i;
  turn(mat,nickel,x,-147,3,[[9,0],[9,1.5],[3,1.5],[3,0]],16,true);
  turn(mat,chrome,x,-147,4.5,[[7.6,0],[7.6,5],[7,6],[3,6],[3,0]],6,true).rotation.set(pi/2,0,i*.45,'ZXY');
  const end=group(mat,x,-185,3,i?14:-9);
  lug(end,{turn,box},4.2);
  turn(end,i?black:red,0,0,4,[[4,-25],[4,-13],[3.5,-10]],12);
 }
 terminal(mat,'wire254',-92,-114,3,-20);
 dinStub(g,-674,-651,0,140,86);
 strayFasteners(g,-530,-652,0);
}
const builders={
 esd,
 dark:(g,k)=>typeof window._evBenchProTools?.dark==='function'
  ?window._evBenchProTools.dark(g,{kit:toolKit,alloy,spare,terminal,dinStub,strayFasteners,draftingPencil,lug})
  :dark(g,k),
 wood,
 steel:(g,k)=>typeof window._evBenchProTools?.steel==='function'
  ?window._evBenchProTools.steel(g,{kit:toolKit,alloy,spare,terminal,dinStub,strayFasteners,draftingPencil,lug})
  :steel(g,k)
};
window._evDisposeBenchProps=kind=>{
 release(benchPropGroups[kind]);delete benchPropGroups[kind];
};
window._evSyncBenchProps=(kind,hi,envScale=1,showProps=true)=>{
 high=!!hi;exposure=envScale;
 lighting(moving);lighting(fixed);
 for(const g of Object.values(benchPropGroups))g.visible=false;
 if(!Object.hasOwn(builders,kind)||typeof scene==='undefined'||!scene)return;
 if(!showProps&&kind!=='esd')return;
 let g=benchPropGroups[kind];
 if(!g){
  g=benchPropGroups[kind]=group(scene,0,0,floor);g.name='bench-'+kind;
  builders[kind](g,toolKit());finishTools(g);
 }
 if(kind==='esd')g.userData.toolsGroup.visible=showProps!==false;
 g.visible=true;lighting(g);
};

// Axial coordinates relative to the load centre. The free end faces -Y.
function alloy(color,roughness=.28,metalness=.82){
 const m=new T.MeshStandardMaterial({color,roughness,metalness});
 m.userData.alloy=metalness;
 if(typeof brushed!=='undefined'&&brushed)m.roughnessMap=brushed;
 return m;
}
function ringPoints(r,n,x=0,z=0){
 return Array.from({length:n},(_,i)=>[x+r*Math.cos(i*tau/n),z+r*Math.sin(i*tau/n)]);
}
function sector(k,g,c,inner,outer,front,back,angle,sweep,n=10){
 const p=[[inner,front],[outer,front],[outer,back],[inner,back],[inner,front]];
 const geo=new T.LatheGeometry(p.map(a=>new T.Vector2(...a)),n,angle-sweep/2,sweep);
 const a=geo.attributes.position,idx=Array.from(geo.index.array);
 for(let i=0;i<2;i++){
  const j=i*(a.count-5);
  idx.push(...(i?[j,j+2,j+1,j,j+3,j+2]:[j,j+1,j+2,j,j+2,j+3]));
 }
 geo.setIndex(idx);geo.computeVertexNormals();return k.put(g,geo,c);
}
function axial(k,g,c,x,y,z,r,h,n=12){
 const m=k.cyl(g,c,x,y,z,r,h,n);m.rotation.x=pi/2;return m;
}
function disc(k,g,c,r,half,center,holes){
 return k.poly(g,c,0,center+half,0,2*half,ringPoints(r,64),holes).rotation.x=pi/2;
}
// Shaft mounting. The motor shaft is 19 mm with a 6 x 6 key along +Z and an M6 tapped end;
// a load group's shaft end lies at y=-20 (y=-14 on the brake), its bearing ring 42.3 mm behind that.
function plate(k,g,c,outer,holes,front,back){
 const m=k.poly(g,c,0,back,0,back-front,outer,holes);m.rotation.x=pi/2;return m;
}
// 19 mm bore with its keyway, 6 mm wide and 2.8 mm deep.
function keyed(r=9.55){
 const a=Math.asin(3.04/r);
 return [[-3.04,12.3],[3.04,12.3],...Array.from({length:49},(_,i)=>{const t=a+(tau-2*a)*i/48;return [r*Math.sin(t),r*Math.cos(t)];})];
}
function facets(k,g,c,p){
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(p.filter((_,i)=>i%3<2).map(v=>v/20),2));
 geo.computeVertexNormals();return k.put(g,geo,c);
}
// Bare turned metal: no brushed grain, which would smear into rays on a lathe face.
function machined(color,roughness,metalness){
 const m=alloy(color,roughness,metalness);m.roughnessMap=null;return m;
}
// Hexagon with a turned chamfer across its corners; flat is half the width across flats.
function hexHead(k,g,c,back,front,flat,face,n=96){
 const sides=[],cone=[],hex=a=>flat/Math.cos((a%(pi/3)+pi/3)%(pi/3)-pi/6);
 const spot=(r,a,y)=>[r*Math.sin(a),y,r*Math.cos(a)],crest=r=>front+(r-face)*.62;
 for(let i=0;i<n;i++){
  const a=i*tau/n,b=(i+1)*tau/n,p=hex(a+1e-9),q=hex(b-1e-9);
  sides.push(...spot(p,a,back),...spot(p,a,crest(p)),...spot(q,b,back),...spot(q,b,back),...spot(p,a,crest(p)),...spot(q,b,crest(q)));
  cone.push(...spot(p,a,crest(p)),...spot(face,a,front),...spot(q,b,crest(q)),...spot(q,b,crest(q)),...spot(face,a,front),...spot(face,b,front));
 }
 facets(k,g,c,sides);facets(k,g,c,cone);
}
// Hexagon-socket screw, face at y=0 and body running back.
function socketScrew(k,g,x,y,z,r,h,across){
 const s=group(g,x,y,z),finish=k.paint(0x1b1e22);
 plate(k,s,finish,ringPoints(r-.25,28),[ringPoints(across/Math.sqrt(3),6)],0,h);
 k.turn(s,finish,0,0,0,[[r-.25,0],[r,.25],[r,h]],28);
 k.turn(s,0x08090b,0,h*.6,0,[[.01,0],[r-.3,0]],12);
 return s;
}
// M5 grub screw driven in from the side of a hub.
function radialScrew(k,g,y,r,angle){
 socketScrew(k,g,(r+.03)*Math.sin(angle),y,(r+.03)*Math.cos(angle),2.5,3,2.5).rotation.set(-pi/2,angle,0,'YXZ');
}
// M6 screw into the shaft end, lock washer and thick end washer pressing the hub against its shoulder.
function endScrew(k,g,y,r){
 const zinc=machined(0xc3c8cc,.3,.86);
 k.turn(g,zinc,0,0,0,[[3.2,y-2.5],[r-.5,y-2.5],[r,y-2],[r,y]],56);
 sector(k,g,zinc,3.1,5.7,y-4.1,y-2.5,1.1,tau-.12,40);
 k.turn(g,zinc,0,0,0,[[.01,y-8.1],[4.7,y-8.1]],40);
 hexHead(k,g,zinc,y-4.1,y-8.1,5,4.7);
}
// 1108 taper bush: 38.4 mm across, 22.2 long. Two grub screws and one empty jacking hole sit half in the
// bush, half in the hub on a 36.9 mm circle; the wall is slit opposite the jacking hole. Angles run from the key.
const bushHoles=[-40*rad,50*rad,230*rad],bushSlit=140*rad;
function bushEdge(r,side,start=0,sweep=tau,n=360){
 const list=[];
 for(let i=0;i<=n;i++){
  const a=start+sweep*i/n;let v=r;
  for(const h of bushHoles){
   const s=18.45*Math.sin(a-h),c=18.45*Math.cos(a-h);
   if(c>0&&Math.abs(s)<3.2){const e=c+side*Math.sqrt(3.2**2-s*s);v=side<0?Math.min(v,e):Math.max(v,e);}
  }
  list.push([v*Math.sin(a),v*Math.cos(a)]);
 }
 return sweep===tau?list.slice(0,-1):list;
}
function taperBush(k,g,front){
 const iron=machined(0x666c72,.42,.74),half=.55,bore=[],a=Math.asin(3.04/9.55),edge=Math.asin(half/9.55);
 // Bore walked back from one lip of the slit to the other, stepping round the keyway.
 for(let i=0;i<=72;i++){
  const t=bushSlit-edge-(tau-2*edge)*i/72,u=Math.atan2(Math.sin(t),Math.cos(t));
  if(Math.abs(u)<a){if(!bore.key){bore.key=true;bore.push([3.04,Math.sqrt(9.55**2-3.04**2)],[3.04,12.3],[-3.04,12.3],[-3.04,Math.sqrt(9.55**2-3.04**2)]);}continue;}
  bore.push([9.55*Math.sin(t),9.55*Math.cos(t)]);
 }
 const lip=Math.asin(half/19.2);
 plate(k,g,iron,[...bushEdge(19.2,-1,bushSlit+lip,tau-2*lip),...bore],[],front,front+22.2);
 bushHoles.forEach((h,i)=>{
  const x=18.45*Math.sin(h),z=18.45*Math.cos(h);
  if(i)socketScrew(k,g,x,front+1.6,z,3.1,6,3.2);
  else k.turn(g,0x08090b,x,front+12,z,[[.01,0],[3.4,0]],24);
 });
 // DIN 6885-B 6x6 mm cold-drawn C45 steel parallel key: crisp 45 deg front chamfer + ground/saw-cut end face + top clearance shadow.
 const keyTex=(()=>{
  const mk=(draw,srgb)=>{
   const cv=document.createElement('canvas');cv.width=256;cv.height=256;draw(cv.getContext('2d'));
   const t=new T.CanvasTexture(cv);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;return t;
  };
  let s=6885;const rn=()=>((s=(s*1664525+1013904223)>>>0)/4294967296);
  const col=mk(c=>{
   const gr=c.createLinearGradient(0,0,256,256);
   gr.addColorStop(0,'#cfd5dc');gr.addColorStop(.5,'#bcc3cb');gr.addColorStop(1,'#aeb6bf');
   c.fillStyle=gr;c.fillRect(0,0,256,256);
   // Subtle cold-saw cut arcs across the sheared end face of 6x6 keystock.
   for(let i=0;i<54;i++){
    const r=140+i*4.6+(rn()-.5)*1.4;
    c.strokeStyle=rn()>.5?'rgba(255,255,255,.11)':'rgba(24,28,34,.13)';
    c.lineWidth=0.9+rn()*1.2;c.beginPath();c.arc(-70,295,r,-1.35,0.1);c.stroke();
   }
   // Fine horizontal surface-grind striations.
   for(let y=0;y<256;y+=2){
    const a=(rn()-.5)*22;
    c.fillStyle=a>0?`rgba(255,255,255,${(a/260).toFixed(3)})`:`rgba(18,22,28,${(-a/240).toFixed(3)})`;
    c.fillRect(0,y,256,1);
   }
   // Darkened chamfer/edge vignette for seated depth.
   c.strokeStyle='rgba(20,24,30,.28)';c.lineWidth=14;c.strokeRect(0,0,256,256);
  },true);
  const rgh=mk(c=>{
   c.fillStyle='#5c5c5c';c.fillRect(0,0,256,256);
   for(let i=0;i<54;i++){
    const r=140+i*4.6,v=74+Math.round(rn()*46);
    c.strokeStyle=`rgb(${v},${v},${v})`;c.lineWidth=1.1;c.beginPath();c.arc(-70,295,r,-1.35,0.1);c.stroke();
   }
   for(let y=0;y<256;y+=2){
    const v=82+Math.round(rn()*34);c.fillStyle=`rgba(${v},${v},${v},.45)`;c.fillRect(0,y,256,1);
   }
  },false);
  return {col,rgh};
 })();
 const keyBodyMat=new T.MeshStandardMaterial({color:0xdce1e7,map:keyTex.col,roughness:1,roughnessMap:keyTex.rgh,bumpMap:keyTex.rgh,bumpScale:.065,metalness:.91});
 keyBodyMat.userData.alloy=.91;
 const keyChamfMat=machined(0xe6ebf0,.18,.95);keyChamfMat.polygonOffset=true;keyChamfMat.polygonOffsetFactor=-1;
 // Sharp 45 deg chamfered key body (bevelSegments=1 for crisp machined facets, front safely behind -11.16 blur plane).
 const kShape=new T.Shape([[-2.94,6.03],[2.94,6.03],[2.94,12.03],[-2.94,12.03]].map(p=>new T.Vector2(...p)));
 const kLen=22.0,kBev=.42;
 const kGeo=new T.ExtrudeGeometry(kShape,{depth:kLen-2*kBev,bevelEnabled:true,bevelThickness:kBev,bevelSize:kBev,bevelOffset:-kBev,bevelSegments:1});
 kGeo.translate(0,0,kBev-kLen/2);
 kGeo.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(1,0,0),new T.Vector3(0,0,1),new T.Vector3(0,-1,0)));
 const kSharp=crease(kGeo),kp=kSharp.attributes.position,kn=kSharp.attributes.normal,kuv=[];
 for(let i=0;i<kp.count;i++){
  const nx=Math.abs(kn.getX(i)),ny=Math.abs(kn.getY(i)),nz=Math.abs(kn.getZ(i));
  kuv.push(...(ny>=nx&&ny>=nz?[(kp.getX(i)+2.94)/5.88,(kp.getZ(i)-6.03)/6.0]:[(kp.getY(i)+11)/22,(kp.getZ(i)-6.03)/6.0]));
 }
 kSharp.setAttribute('uv',new T.Float32BufferAttribute(kuv,2));
 k.put(g,kSharp,keyBodyMat,0,front+11.04,0);
 // Bright machined 45 deg catchlight lip inset along the 4 front bevel edges + recessed dark DIN top radial clearance slot.
 const rimPts=[[-2.94,6.03],[2.94,6.03],[2.94,12.03],[-2.94,12.03]];
 const innerPts=[[-2.52,6.45],[2.52,6.45],[2.52,11.61],[-2.52,11.61]];
 const bf=[];
 for(let i=0;i<4;i++){
  const j=(i+1)%4,[ax,az]=rimPts[i],[bx,bz]=rimPts[j],[cx,cz]=innerPts[j],[dx,dz]=innerPts[i];
  const y0=front+kBev+0.04,y1=front+0.03;
  bf.push(ax,y0,az, bx,y0,bz, cx,y1,cz, ax,y0,az, cx,y1,cz, dx,y1,dz);
 }
 facets(k,g,keyChamfMat,bf);
 // Subtle dark radial clearance shadow above the key (z=12.03..12.29) inside the 1108 bush keyway roof.
 plate(k,g,k.paint(0x111418),[[-3.0,12.03],[3.0,12.03],[3.0,12.29],[-3.0,12.29]],[],front+.45,front+21.8);
}
function wheel(g,k){
 // Account for LOAD_STANDOFF=7 so total offset remains 8 mm off the motor and the shaft end seats cleanly inside the centre lock.
 g=group(g,0,-1);
 const lip=alloy(0xe3e6e9,.17,.92),face=alloy(0xd3d6d9,.32,.9),barrel=alloy(0x2a2f36,.46,.7);
 // Machined and coated faces stay clean; only the turned dish and cap carry a grain.
 for(const m of [lip,face,barrel])m.roughnessMap=null;
 const cavity=new T.MeshStandardMaterial({color:0x0c1015,roughness:.72,side:T.DoubleSide});
 // One set of strokes drives two maps: colour, and a linear one with height in R, roughness in G.
 function maps(w,h,draw){
  return [false,true].map(packed=>{
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
   draw(canvas.getContext('2d'),(rgb,height,rough)=>packed?'rgb('+height+','+Math.round(255*rough)+',0)':rgb);
   const tex=new T.CanvasTexture(canvas);
   tex.colorSpace=packed?T.NoColorSpace:T.SRGBColorSpace;tex.anisotropy=8;return tex;
  });
 }
 const channels=[-7.7,-2.1,3.1,8.7];
 function rubber(crown){
  const [map,packed]=maps(512,crown?256:512,(c,tone)=>{
   c.fillStyle=tone('#1a1d23',154,crown?.90:.74);c.fillRect(0,0,512,512);
   if(crown){
    const groove=tone('#0d0f13',36,.96),edge=tone('#23262c',168,.88);
    const rows=channels.map(y=>(17.5-y)*256/33).reverse();
    // Unequal pitches close at exactly one tile. Draw neighbouring repeats
    // as well, so shoulders and sipe ends wrap through the UV seam.
    const pitch=[0,61,130,188,256,318,384,454,512];
    for(const shift of [-512,0,512])for(let i=0;i<8;i++){
     for(const s of [1,-1]){
      c.save();c.translate(shift+pitch[i]+(s<0?21:0),s<0?256:0);c.scale(1,s);
      const skew=s*19,w=pitch[i+1]-pitch[i],h=s>0?rows[0]-5:251-rows[3];
      c.beginPath();c.moveTo(-4,0);c.lineTo(5,0);c.lineTo(skew+3,h-7);
      c.lineTo(skew+10,h);c.lineTo(skew-6,h);c.lineTo(skew-2,h-8);c.closePath();
      c.fillStyle=groove;c.fill();c.strokeStyle=edge;c.lineWidth=1.3;c.stroke();
      c.beginPath();c.moveTo(w*.46,1);c.lineTo(w*.46+skew*.52,h*.51);
      c.lineTo(w*.46+skew*.47,h*.66);c.lineTo(w*.46+skew*.85,h-7);
      c.strokeStyle=tone('#111419',92,.94);c.lineWidth=2;c.stroke();c.restore();
     }
     for(let j=0;j<3;j++){
      const x=shift+pitch[i]+j*19,y=rows[j]+4,h=rows[j+1]-y-4,d=j===1?-26:20;
      for(const f of [0,.5]){
       const u=x+f*(pitch[i+1]-pitch[i]);
       c.beginPath();c.moveTo(u,y);c.lineTo(u+d*.57,y+h*.48);
       c.lineTo(u+d*.46,y+h*.62);c.lineTo(u+d,y+h*(f?.82:1));
       c.strokeStyle=tone('#101317',f?100:74,.94);c.lineWidth=f?1.5:2.6;c.stroke();
      }
     }
    }
    for(const y of rows){
     c.fillStyle=edge;c.fillRect(0,y-5,512,10);
     c.fillStyle=groove;c.fillRect(0,y-4,512,8);
    }
   }else{
    // Plain matte wall: a rim-protector step and two mould lines, nothing lettered.
    for(const [r,w,rgb,h,q] of [[211,5,'#15181d',138,.84],[215,1.6,'#22252b',170,.7],[243,1.4,'#22252b',164,.76],[247,1.4,'#15181d',142,.86]]){
     c.beginPath();c.arc(256,256,r,0,tau);c.lineWidth=w;c.strokeStyle=tone(rgb,h,q);c.stroke();
    }
   }
  });
  if(crown)for(const t of [map,packed]){t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;t.repeat.set(8,1);}
  return new T.MeshStandardMaterial({map,bumpMap:packed,bumpScale:crown?1.35:.62,roughness:1,roughnessMap:packed});
 }
 const profile=[[57.5,-15.5],[58.8,-13.8],[59.6,-11.7]];
 for(const y of channels)
  profile.push([59.99999,y-.8],[59.8,y-.54],[58.6,y-.33],[58.6,y+.33],[59.8,y+.54],[59.99999,y+.8]);
 profile.push([59.6,13.7],[58.8,15.8],[57.5,17.5]);
 const crown=k.turn(g,rubber(true),0,0,0,profile,96).geometry.attributes;
 for(let i=0;i<crown.position.count;i++)crown.uv.setY(i,(crown.position.getY(i)+15.5)/33);
 // Both sidewalls use one continuous section, joined inside the rim.
 const side=[[47,-15.6],[47.9,-16.9],[48.7,-17.65],[49.6,-17.95],[51,-18],[52.8,-17.85],[54.6,-17.4],[56.2,-16.6],[57.5,-15.5]];
 const walls=k.turn(g,rubber(false),0,0,0,[...side.map(([r,y])=>[r,2-y]).reverse(),...side],96).geometry.attributes;
 for(let i=0;i<walls.position.count;i++){
  const p=walls.position;
  walls.uv.setXY(i,.5+(p.getY(i)<0?1:-1)*p.getX(i)/116,.5+p.getZ(i)/116);
 }
 // Lathe-turned aluminium: closed tool rings, stretched highlights across them.
 const [grain,cut]=maps(256,512,(c,tone)=>{
  let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  c.fillStyle=tone('#e4e5e6',128,.8);c.fillRect(0,0,256,512);
  for(let y=0;y<512;y+=1+(rnd()*2|0)){
   const v=rnd();c.globalAlpha=.45;
   c.fillStyle=tone(v>.5?'#f1f2f3':'#d3d5d7',Math.round(104+48*v),.7+.22*(1-v));c.fillRect(0,y,256,1);
  }
 });
 const turned=new T.MeshPhysicalMaterial({color:0xd9dbdd,metalness:.92,roughness:.44,map:grain,bumpMap:cut,bumpScale:.1,roughnessMap:cut,anisotropy:.5});
 turned.userData.alloy=.92;
 // Exact ring tangents: tangents derived per triangle would show the facets.
 function spun(pts,n){
  const geo=k.turn(g,turned,0,0,0,pts,n).geometry,p=geo.attributes.position,v=[];
  for(let i=0;i<p.count;i++){const l=Math.hypot(p.getX(i),p.getZ(i));v.push(p.getZ(i)/l,0,-p.getX(i)/l,1);}
  geo.setAttribute('tangent',new T.Float32BufferAttribute(v,4));
 }
 // Crisp corners: every profile segment keeps its own normals unless the turn is gentle.
 function lathe(mat,pts,n=128){
  let run=[pts[0]];
  const flush=()=>{if(run.length>1)k.turn(g,mat,0,0,0,run,n);};
  for(let i=1;i<pts.length;i++){
   run.push(pts[i]);const a=pts[i-1],b=pts[i],c=pts[i+1];
   if(c&&Math.abs(Math.sin(Math.atan2(c[1]-b[1],c[0]-b[0])-Math.atan2(b[1]-a[1],b[0]-a[0])))>.34){flush();run=[b];}
  }
  flush();
 }
 const arc=(r0,y0,r1,y1,f,n=10)=>Array.from({length:n+1},(_,i)=>{const t=i/n;return [r0+(r1-r0)*t,y0+(y1-y0)*f(t)];});
 // Two-step barrel lip running down to the slot ring.
 const seat=r=>-12.1-3.3*(Math.max(39.7-r,0)/6.7)**1.35;
 lathe(lip,[...arc(39.7,seat(39.7),42.6,-15.7,t=>1-Math.sqrt(1-t*t*.985),14),[42.95,-16],[44.6,-16],[44.9,-16.25],[44.9,-17.25],[45.25,-17.6],[47.3,-17.6],[47.7,-17.25],[47.7,-15]]);
 // Slot ring: each 30 degree cell is one skin wrapped around its opening.
 const long=[],slot=k.outline(15,4.9,1.15,5);
 slot.forEach((p,j)=>{const q=slot[(j+1)%slot.length],n=Math.abs(q[0]-p[0])>4?8:1;for(let i=0;i<n;i++)long.push([p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n]);});
 const mid=36.3,half=mid*pi/12,rows=[],n=long.length,grow=(p,d)=>{
  const x=Math.max(Math.abs(p[0])-6.35,0)*Math.sign(p[0]),z=Math.max(Math.abs(p[1])-1.3,0)*Math.sign(p[1]),l=Math.hypot(x,z)||1;return [p[0]+x/l*d,p[1]+z/l*d];};
 const top=long.map(p=>grow(p,.32)),border=top.map(([x,z])=>{const t=Math.min(half/Math.abs(x||1e-6),(z>0?39.7-mid:mid-33)/Math.abs(z||1e-6));return [x*t,z*t];});
 // Snap the nearest samples onto the cell corners so neighbours meet without gaps.
 for(const cx of [-half,half])for(const cz of [33-mid,39.7-mid]){
  let at=0;border.forEach((p,j)=>{if(Math.hypot(p[0]-cx,p[1]-cz)<Math.hypot(border[at][0]-cx,border[at][1]-cz))at=j;});border[at]=[cx,cz];
 }
 const skin=(sets,mat)=>{
  const p=[],idx=[];
  for(let c=0;c<12;c++)for(const [A,B] of sets){
   const o=p.length/3;
   for(const row of [A,B])for(const [x,z,y] of row){const a=c*pi/6+x/mid,r=mid+z;p.push(r*Math.sin(a),y,r*Math.cos(a));}
   for(let j=0;j<n;j++){const q=(j+1)%n;idx.push(o+j,o+q,o+n+j,o+q,o+n+q,o+n+j);}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(Array.from({length:p.length/3},(_,i)=>[p[3*i]/20,p[3*i+2]/20]).flat(),2));
  geo.setIndex(idx);geo.computeVertexNormals();return k.put(g,geo,mat);
 };
 const lift=(row,y)=>row.map(p=>[p[0],p[1],y(mid+p[1])]);
 const ring=skin([[lift(border,seat),lift(top,seat)]],face),normal=ring.geometry.attributes.normal,at=ring.geometry.attributes.position;
 for(let i=0;i<at.count;i++){
  const x=at.getX(i),z=at.getZ(i),r=Math.hypot(x,z),s=(seat(r+.05)-seat(r-.05))/.1,l=Math.hypot(1,s);normal.setXYZ(i,s*x/r/l,-1/l,s*z/r/l);
 }
 const rim=long.map(p=>grow(p,0)),deep=long.map(p=>grow(p,-.3));
 skin([[lift(top,seat),lift(rim,r=>seat(r)+.34)]],lip);
 skin([[lift(rim,r=>seat(r)+.34),lift(deep,()=>-8.6)]],face);
 // Concave dish: a proud edge, then one shallow bowl down to the hairline groove.
 const bowl=r=>-16.5+4.6*(1-(r/32.3)**2)/(1-(14.2/32.3)**2);
 lathe(face,[[32.3,-16.5],[32.66,-16.44],[32.9,-16.25],[33,-15.95],[33,seat(33)+.3]]);
 spun(Array.from({length:37},(_,i)=>{const r=14.2+18.1*i/36;return [r,bowl(r)];}),160);
 lathe(barrel,[[13.65,-11.75],[13.78,-11.1],[14.02,-11.1],[14.2,-11.9]],96);
 spun(arc(9,-10.95,13.65,-11.75,t=>t*t,8),128);
 // Centre lock: flanged hex nut, turned chamfer over its corners, flush cap.
 lathe(face,[[8,-12.05],[10.75,-12.05],[11.2,-11.7],[11.2,-11]],96);
 const front=-15.6;
 hexHead(k,g,lip,-11.9,front,9,8.75);
 lathe(lip,[[7.65,front+.3],[7.95,front],[8.75,front]],96);
 lathe(cavity,[[7.3,front+.7],[7.65,front+.7],[7.65,front+.3]],96);
 lathe(lip,[[7.05,front+.02],[7.3,front+.27],[7.3,front+.7]],96);
 spun(arc(.02,front-.08,7.05,front+.02,t=>t*t,12),96);
 // Dark drum behind the slots, then the plain rear barrel and bored hub.
 lathe(cavity,[[31.5,-10],[31.5,-3],[43.6,-3],[43.6,-13.5]],72);
 lathe(barrel,[[47.4,-15],[47.4,18.4],[46.6,19],[44.6,19],[44.2,18.4],[43.8,-2.6],[15,-2.6]],80);
 k.turn(g,barrel,0,0,0,[[15,-2.6],[15,29.7],[14.5,30.2]],80);
 // Keyed sleeve, run back to the bearing ring, with a grub screw over the key.
 plate(k,g,barrel,ringPoints(14.5,64),[keyed()],-10.6,30.2);
 radialScrew(k,g,24,15,0);
}
// ---- Shared makers for the turned, moulded and cast load parts
// Concentric tool marks, 20 mm of tool travel per tile: colour, and height in R with roughness in G.
function latheMaps(){
 return [false,true].map(packed=>{
  const canvas=document.createElement('canvas');canvas.width=8;canvas.height=512;
  const c=canvas.getContext('2d');let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  c.fillStyle=packed?'rgb(128,204,0)':'#e6e7e8';c.fillRect(0,0,8,512);
  for(let y=0;y<512;y+=1+(rnd()*2|0)){
   const v=rnd();c.globalAlpha=.5;
   c.fillStyle=packed?'rgb('+Math.round(100+56*v)+','+Math.round(255*(.7+.24*(1-v)))+',0)':v>.5?'#f4f5f6':'#d2d4d6';
   c.fillRect(0,y,8,1);
  }
  const tex=new T.CanvasTexture(canvas);tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.colorSpace=packed?T.NoColorSpace:T.SRGBColorSpace;tex.anisotropy=8;return tex;
 });
}
// Lathe-turned metal, highlights stretched across the tool rings.
function spunMetal(color,roughness,[map,cut],metalness=.9,anisotropy=.5){
 const m=new T.MeshPhysicalMaterial({color,metalness,roughness,map,bumpMap:cut,bumpScale:.1,roughnessMap:cut,anisotropy});
 m.userData.alloy=metalness;return m;
}
// Moulded and painted parts use the app's own surface grain, 20 mm to a tile.
function moulded(color,roughness,grain,bumpScale){
 const m=new T.MeshStandardMaterial({color,roughness});
 if(grain){m.bumpMap=grain;m.bumpScale=bumpScale;}
 return m;
}
// Turned profile with crisp corners, even grain and exact ring tangents. Seen from outside the metal the
// profile runs front centre, outwards, back; bores run back to front.
function turned(k,g,mat,pts,n=160){
 let run=[pts[0]];
 const flush=()=>{
  if(run.length<2)return;
  const geo=k.turn(g,mat,0,0,0,run,n).geometry;if(geo.attributes.tangent)return;
  const p=geo.attributes.position,uv=geo.attributes.uv,t=[],m=run.length,far=[0];
  for(let i=1;i<m;i++)far.push(far[i-1]+Math.hypot(run[i][0]-run[i-1][0],run[i][1]-run[i-1][1]));
  const tiles=Math.max(1,Math.round(run[0][0]*tau/20)),shift=(run[0][0]+run[0][1]*.7)/20;
  for(let i=0;i<p.count;i++){
   const a=(i/m|0)*tau/n;uv.setXY(i,(i/m|0)/n*tiles,shift+far[i%m]/20);t.push(Math.cos(a),0,-Math.sin(a),1);
  }
  geo.setAttribute('tangent',new T.Float32BufferAttribute(t,4));
 };
 for(let i=1;i<pts.length;i++){
  run.push(pts[i]);const a=pts[i-1],b=pts[i],c=pts[i+1];
  if(c&&Math.abs(Math.sin(Math.atan2(c[1]-b[1],c[0]-b[0])-Math.atan2(b[1]-a[1],b[0]-a[0])))>.34){flush();run=[b];}
 }
 flush();
}
// Mirror a front profile to the back face, keeping its outward side.
const rearward=pts=>pts.map(([r,y])=>[r,-y]).reverse();
// Quarter-round between two profile points; bulge 1 keeps the first point's radius longest.
const round=(r0,y0,r1,y1,bulge,n=6)=>Array.from({length:n+1},(_,i)=>{
 const t=i/n*pi/2,a=Math.sin(t),b=1-Math.cos(t);
 return bulge?[r0+(r1-r0)*b,y0+(y1-y0)*a]:[r0+(r1-r0)*a,y0+(y1-y0)*b];
});
// Surface through rows of [angle, radius, y]. Rows run from the outside of a cell to its opening (points
// anticlockwise) or from the inside of a ring outwards (points clockwise). side -1 faces the free shaft end.
function sheet(k,g,mat,cells,side,flat,open=false){
 const p=[],uv=[],t=[],nor=[],idx=[];
 for(const rows of cells){
  const o=p.length/3,n=rows[0].length;
  rows.forEach((row,i)=>row.forEach(([a,r,y])=>{
   p.push(r*Math.sin(a),y,r*Math.cos(a));uv.push(0,flat?r/20:r/20+i*.13);t.push(Math.cos(a),0,-Math.sin(a),1);nor.push(0,side,0);
  }));
  for(let i=1;i<rows.length;i++)for(let j=0;j<(open?n-1:n);j++){
   const a=o+(i-1)*n+j,b=o+(i-1)*n+(j+1)%n,c=a+n,d=b+n;
   idx.push(...(side<0?[a,b,c,b,d,c]:[a,c,b,b,c,d]));
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('tangent',new T.Float32BufferAttribute(t,4));
 geo.setIndex(idx);
 if(flat)geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3));else geo.computeVertexNormals();
 return k.put(g,geo,mat);
}
// Annular face r0..r1 with one opening per cell, meshed in rings so the turned grain stays circular.
// edge(d) is the opening grown by d, as [across, outwards] about radius mid; walls are [growth, y] steps down it.
function piercedFace(k,g,mat,wallMat,{r0,r1,mid,half,angles,y,side,edge,walls,grown}){
 const polar=d=>edge(d).map(([u,w])=>[Math.atan2(u,mid+w),Math.hypot(u,mid+w)]);
 const rim=polar(grown),border=rim.map(([a,r])=>{
  const u=a*mid,v=r-mid,s=Math.min(half*mid/Math.abs(u||1e-6),(v>0?r1-mid:mid-r0)/Math.abs(v||1e-6));return [u*s/mid,mid+v*s];
 });
 for(const a of [-half,half])for(const r of [r0,r1]){
  let at=0;border.forEach((q,j)=>{if(Math.hypot((q[0]-a)*mid,q[1]-r)<Math.hypot((border[at][0]-a)*mid,border[at][1]-r))at=j;});border[at]=[a,r];
 }
 const face=[0,.2,.4,.6,.8,1].map(f=>border.map((q,j)=>[q[0]+(rim[j][0]-q[0])*f,q[1]+(rim[j][1]-q[1])*f,y]));
 const turnTo=(rows,a)=>rows.map(row=>row.map(q=>[q[0]+a,q[1],q[2]]));
 sheet(k,g,mat,angles.map(a=>turnTo(face,a)),side,true);
 for(let i=1;i<(walls?.length||0);i++){
  const pair=[walls[i-1],walls[i]].map(([d,h])=>polar(d).map(q=>[...q,h]));
  sheet(k,g,wallMat,angles.map(a=>turnTo(pair,a)),side,false);
 }
}
const circleEdge=(r,n=96)=>d=>ringPoints(r+d,n);
// Plain sweep of the same face between two angles.
function plainFace(k,g,mat,r0,r1,a0,a1,y,side){
 const n=Math.max(2,Math.ceil((a1-a0)/(1.5*rad))+1);
 sheet(k,g,mat,[[r0,(r0+r1)/2,r1].map(r=>Array.from({length:n},(_,i)=>[a0+(a1-a0)*i/(n-1),r,y]))],side,true,true);
}
// Paint or etching laid just proud of a turned surface.
function onSurface(k,g,mat,pts,angle,sweep){
 const m=k.put(g,new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),Math.max(4,Math.ceil(sweep/.02)),angle-sweep/2,sweep),mat);
 m.castShadow=false;return m;
}
// Smooth shading up to a crease angle, for castings and mouldings with rounded outlines.
function crease(geo,degrees=32){
 if(geo.index)geo=geo.toNonIndexed();
 const p=geo.attributes.position,limit=Math.cos(degrees*rad),near=new Map(),faces=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 const key=i=>Math.round(p.getX(i)*500)+','+Math.round(p.getY(i)*500)+','+Math.round(p.getZ(i)*500);
 for(let i=0;i<p.count;i+=3){
  a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);
  const n=b.clone().cross(c),unit=n.clone().normalize();
  for(let j=0;j<3;j++){const q=key(i+j);if(!near.has(q))near.set(q,[]);near.get(q).push([unit,n]);}
  faces.push(unit);
 }
 const out=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){
  const own=faces[i/3|0];a.set(0,0,0);
  for(const [unit,n] of near.get(key(i)))if(unit.dot(own)>limit)a.add(n);
  if(a.lengthSq()<1e-16)a.copy(own);
  a.normalize().toArray(out,i*3);
 }
 geo.setAttribute('normal',new T.BufferAttribute(out,3));return geo;
}
// Bevelled solid centred on its own axis. Outline axes: 'y' x-z, 'x' y-z, 'z' x-y, 't' radius-y at angle 0.
function solid(outline,holes,depth,bevel,axis){
 const path=a=>new T.Shape(a.map(p=>new T.Vector2(...p))),shape=path(outline);shape.holes=holes.map(path);
 const geo=new T.ExtrudeGeometry(shape,{depth:depth-2*bevel,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:2});
 geo.translate(0,0,bevel-depth/2);
 const v=(x,y,z)=>new T.Vector3(x,y,z),basis={y:[v(1,0,0),v(0,0,1),v(0,-1,0)],x:[v(0,1,0),v(0,0,1),v(1,0,0)],t:[v(0,0,1),v(0,1,0),v(-1,0,0)]}[axis];
 if(basis)geo.applyMatrix4(new T.Matrix4().makeBasis(...basis));
 const smooth=crease(geo),p=smooth.attributes.position,n=smooth.attributes.normal,uv=[];
 // Box-projected grain, 20 mm to a tile.
 for(let i=0;i<p.count;i++){
  const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));
  uv.push(...(z>=x&&z>=y?[p.getX(i),p.getY(i)]:y>=x?[p.getX(i),p.getZ(i)]:[p.getY(i),p.getZ(i)]).map(q=>q/20));
 }
 smooth.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return smooth;
}
// Polygon with its corners rounded to radius r (a third value overrides it at that corner).
function softened(pts,r,n=5){
 const out=[];
 pts.forEach((c,i)=>{
  const a=pts[(i+pts.length-1)%pts.length],b=pts[(i+1)%pts.length],q=c[2]??r;
  const la=Math.hypot(a[0]-c[0],a[1]-c[1]),lb=Math.hypot(b[0]-c[0],b[1]-c[1]),d=Math.min(q,la/2.02,lb/2.02);
  if(d<.05){out.push([c[0],c[1]]);return;}
  const u=[c[0]+(a[0]-c[0])*d/la,c[1]+(a[1]-c[1])*d/la],w=[c[0]+(b[0]-c[0])*d/lb,c[1]+(b[1]-c[1])*d/lb];
  for(let j=0;j<=n;j++){const t=j/n,s=1-t;out.push([s*s*u[0]+2*s*t*c[0]+t*t*w[0],s*s*u[1]+2*s*t*c[1]+t*t*w[1]]);}
 });
 return out;
}
const slab=(w,d,r)=>softened([[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]],r);

// One mesh per finish: hundreds of screws, fins and faces drawn in a handful of calls.
function fuse(g){
 g.updateWorldMatrix(true,true);
 const home=g.matrixWorld.clone().invert(),sets=new Map(),v=new T.Vector3(),m=new T.Matrix4(),q=new T.Matrix3();
 g.traverse(o=>{
  if(!o.isMesh||o.name||o.material.transparent)return;
  const id=o.material.uuid+o.castShadow;if(!sets.has(id))sets.set(id,[]);sets.get(id).push(o);
 });
 const spent=new Set();
 for(const list of sets.values()){
  if(list.length<2)continue;
  const total=list.reduce((n,o)=>n+o.geometry.attributes.position.count,0),mat=list[0].material,idx=[];
  const p=new Float32Array(total*3),n=new Float32Array(total*3),uv=new Float32Array(total*2),t=mat.anisotropy>0?new Float32Array(total*4):null;let at=0;
  for(const o of list){
   const a=o.geometry.attributes,count=a.position.count,ix=o.geometry.index;
   m.multiplyMatrices(home,o.matrixWorld);q.getNormalMatrix(m);
   for(let i=0;i<count;i++){
    v.fromBufferAttribute(a.position,i).applyMatrix4(m).toArray(p,(at+i)*3);
    v.fromBufferAttribute(a.normal,i).applyMatrix3(q).normalize().toArray(n,(at+i)*3);
    if(a.uv){uv[(at+i)*2]=a.uv.getX(i);uv[(at+i)*2+1]=a.uv.getY(i);}
    if(t){v.fromBufferAttribute(a.tangent,i).transformDirection(m).toArray(t,(at+i)*4);t[(at+i)*4+3]=1;}
   }
   for(let i=0;i<(ix?ix.count:count);i++)idx.push(at+(ix?ix.getX(i):i));
   at+=count;spent.add(o.geometry);
  }
  const geo=new T.BufferGeometry(),set=(name,data,size)=>geo.setAttribute(name,new T.BufferAttribute(data,size));
  set('position',p,3);set('normal',n,3);set('uv',uv,2);if(t)set('tangent',t,4);
  geo.setIndex(new T.BufferAttribute(new Uint32Array(idx),1));
  const one=new T.Mesh(geo,mat);one.castShadow=list[0].castShadow;one.receiveShadow=true;one.raycast=()=>{};
  for(const o of list)o.removeFromParent();
  g.add(one);
 }
 // A shape still used by an unfused mesh stays; the rest never reach the GPU.
 g.traverse(o=>{if(o.isMesh)spent.delete(o.geometry);});for(const geo of spent)geo.dispose();
 const prune=o=>{for(const c of [...o.children])prune(c);if(!o.isMesh&&!o.children.length&&o!==g)o.removeFromParent();};prune(g);
}

// Machined steel flywheel, 108 mm across and 24 mm wide, on an 1108 taper bush.
function flywheel(g,k){
 // The shaft end lies at y=-13 of the load group. The bush face stands 1.5 mm behind it, so the whole bush grips.
 g=group(g,0,-.4);
 const cut=latheMaps(),rim=spunMetal(0xa7aeb5,.4,cut,.95),web=spunMetal(0x8f969d,.5,cut,.86),
  edge=machined(0xe3e7ea,.22,.9),bore=machined(0x9aa1a8,.36,.84),shadow=machined(0x4d5359,.5,.72);
 // Rim: bright 45 degree chamfers and a shallow balance groove round the middle.
 turned(k,g,edge,[[52.2,-12],[54,-10.2]],192);turned(k,g,edge,[[54,10.2],[52.2,12]],192);
 turned(k,g,rim,[[54,-10.2],[54,-1.7]],192);turned(k,g,rim,[[54,1.7],[54,10.2]],192);
 turned(k,g,shadow,[[54,-1.7],[53.1,-.8],[53.1,.8],[54,1.7]],192);
 const mid=32.75,drilled=[196,206,216,38].map(a=>a*rad),half=5*rad;
 for(const s of [-1,1]){
  const run=(mat,pts,n)=>turned(k,g,mat,s<0?pts:rearward(pts),n);
  // Hub boss, web fillets and the two steps up to the rim face.
  run(edge,[[24.9,-11.1],[25.5,-10.5]],160);
  run(bore,[[25.5,-10.5],...round(25.5,-7,26.5,-6,true)],160);
  run(bore,[...round(39,-6,40,-7,false),[40,-9.1]],160);
  run(web,[[40,-9.1],[41.4,-9.1]],160);
  run(bore,[[41.4,-9.1],[41.4,-11.2]],160);
  run(edge,[[41.4,-11.2],[42.2,-12]],192);
  piercedFace(k,g,web,null,{r0:26.5,r1:39,mid,half:pi/6,angles:[0,1,2,3,4,5].map(i=>i*pi/3),y:6*s,side:s,edge:circleEdge(5.5),grown:.5});
  // Hub face up to the bush, whose two screws and jacking hole sit half in the hub.
  const lip=bushEdge(19.3,1,0,tau,1440).map(([x,z])=>[Math.atan2(x,z),Math.hypot(x,z)]);
  const at=(f,y)=>lip.map(([a,r])=>[a,r+(24.9-r)*f,y*s]);
  sheet(k,g,rim,[[at(0,11.1),at(.5,11.1),at(1,11.1)]],s,true);
  sheet(k,g,bore,[[at(0,3),at(0,11.1)]],s,false);
 }
 // Lightening holes: chamfer, counterbore, second chamfer, bore; the same from both faces.
 const side=[[4.4,-4.25],[4.75,-4.6],[5.5,-4.6],[5.5,-5.5],[6,-6]];
 for(let i=0;i<6;i++){
  const h=group(g,mid*Math.sin(i*pi/3),0,mid*Math.cos(i*pi/3));
  turned(k,h,edge,rearward(side),96);turned(k,h,bore,[[4.4,4.25],[4.4,-4.25]],96);turned(k,h,edge,side,96);
 }
 // Front rim face with the drillings left by balancing: three together and one trimming cut.
 piercedFace(k,g,rim,null,{r0:42.2,r1:52.2,mid:45,half,angles:drilled,y:-12,side:-1,edge:circleEdge(1.55,64),grown:.25});
 const stops=[...drilled].sort((a,b)=>a-b);
 stops.forEach((a,i)=>{const b=i+1<stops.length?stops[i+1]:stops[0]+tau;if(b-a>2*half+1e-6)plainFace(k,g,rim,42.2,52.2,a+half,b-half,-12,-1);});
 for(const a of drilled)turned(k,group(g,45*Math.sin(a),0,45*Math.cos(a)),shadow,[[.01,-9.1],[1.55,-10],[1.55,-11.75],[1.8,-12]],64);
 plainFace(k,g,rim,42.2,52.2,0,tau,12,1);
 // Laser-annealed degree scale on the front rim face.
 const canvas=document.createElement('canvas');canvas.width=4096;canvas.height=160;
 const c=canvas.getContext('2d');c.fillStyle='#24272c';c.textAlign='center';c.textBaseline='middle';
 for(let d=0;d<360;d+=2){
  const x=(d/360*4096+2048)%4096,long=d%90===0?66:d%10===0?46:24,w=d%90===0?5:d%10===0?3.6:2.4;
  c.fillRect(x-w/2,0,w,long);if(!x)c.fillRect(4096-w/2,0,w/2,long);
 }
 for(const d of [0,90,180,270])for(const shift of [0,4096]){
  c.save();c.translate((d/360*4096+2048)%4096+shift,112);c.scale(.44,1);c.font='bold 78px Arial';c.fillText(d+'\u00b0',d?8:10,0);c.restore();
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const scale=new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.62,polygonOffset:true,polygonOffsetFactor:-2});
 // The seam sits at 180 degrees; canvas top is the outer edge.
 onSurface(k,g,scale,[[47.2,-12.03],[52.1,-12.03]],0,tau);
 // One white timing stripe, over the chamfer and both halves of the rim.
 const paint=new T.MeshStandardMaterial({color:0xf3f1ea,roughness:.55});
 for(const pts of [[[52.25,-12.0],[54.05,-10.2]],[[54.05,-10.2],[54.05,-1.8]],[[54.05,1.8],[54.05,10.1]]])onSurface(k,g,paint,pts,0,.062);
 // Dark-oxide bush in the bright hub.
 const from=g.children.length;taperBush(k,g,-11.1);
 const iron=g.children[from].material;iron.color.setHex(0x454b52);iron.roughness=.46;
 fuse(g);
}
// Shrouded seven-blade cooling fan, 114 mm across: glass-filled nylon moulded round a keyed steel insert.
function fan(g,k){
 // The insert overhangs the shaft end by 0.6 mm so the end washer clamps the hub, not the shaft.
 g=group(g,0,-.6);
 const nylon=moulded(0x252a31,.58,typeof pebble!=='undefined'?pebble:null,.07);
 const metal=machined(0xb9c0c6,.32,.84),clip=machined(0xc9ced3,.3,.88);
 // Hub shell with a recessed centre pocket in front and an open, ribbed back.
 turned(k,g,nylon,[[14,-5.5],...round(19.6,-5.5,20.4,-6.3,false),[20.5,-10.5],[21,-11.1],...round(21.6,-11.1,23,-9.6,false),
  [23,8.4],[22.5,9],[20.8,9],[20.3,8.5],[20.2,-2.6],[19.6,-3.2],[14,-3.2]],128);
 const rib=(a,geo)=>{const r=group(g);r.rotation.y=a;k.put(r,geo,nylon);};
 const front=solid(softened([[13.8,-5.2],[13.8,-7.6],[20.7,-8.8],[20.7,-5.2]],.4,2),[],1.3,.25,'t');
 const back=solid(softened([[13.8,-3.4],[20.5,-3.4],[20.5,7.4],[13.8,5.6]],.4,2),[],1.3,.25,'t');
 for(let i=0;i<7;i++)rib((i+.5)*tau/7,front);
 for(let i=0;i<14;i++)rib(i*tau/14,back);
 // Keyed insert, spacer back to the bearing ring, two set screws and the end screw.
 plate(k,g,metal,ringPoints(13.5,96),[keyed()],-13,18);
 turned(k,g,metal,[[13.5,-13],[14,-12.5],[14,17.5],[13.5,18]],96);
 plate(k,g,metal,ringPoints(13,96),[keyed()],18.15,29.8);
 turned(k,g,metal,[[13,18.15],[13.3,18.45],[13.3,29.5],[13,29.8]],96);
 for(const a of [0,pi/2])radialScrew(k,g,14,14,a);
 endScrew(k,g,-13,13);
 // Shroud: rounded inlet lip, two stiffening beads, and a bore that carries the blade tips.
 const lip=round(54,-9.4,55.5,-10.9,true),nose=round(55.5,-10.9,57,-9.4,false);
 turned(k,g,nylon,[[54,9],[54,-9.4],...lip.slice(1),...nose.slice(1),[57,-6.6],[56.5,-6.2],[56.5,4.9],[57,5.3],[57,8.6],[56.6,9],[54,9]],192);
 // Aerofoil blade: thickness, camber, twist and sickle sweep all change from root to tip.
 const R0=22.5,R1=54.5,rows=22,cols=16;
 const section=t=>{
  const chord=17+13.5*t,twist=(42-20*t)*rad,sweep=.66*t*t-.2*t;
  // Moulded fillets thicken both ends.
  const swell=1+.9*Math.exp(-t/.045)+.7*Math.exp(-(1-t)/.03);
  return {chord,twist,sweep,thick:(2.7-1*t)*swell,camber:chord*(.075-.025*t),r:R0+(R1-R0)*t};
 };
 const surface=(q,x,face)=>{
  const half=5*q.thick*(.2969*Math.sqrt(x)-.126*x-.3516*x*x+.2843*x**3-.1036*x**4)+.2*x;
  const s=(x-.5)*q.chord,h=q.camber*4*x*(1-x)+face*half;
  const across=s*Math.cos(q.twist)-h*Math.sin(q.twist),y=s*Math.sin(q.twist)+h*Math.cos(q.twist);
  return [q.sweep+across/q.r,y-.8];
 };
 const p=[],uv=[],idx=[],line=[];
 for(let i=0;i<=cols;i++)line.push([(1+Math.cos(i/cols*pi))/2,1]);
 for(let i=1;i<=cols;i++)line.push([(1-Math.cos(i/cols*pi))/2,-1]);
 // Trailing edge closed by its own narrow strip, so it stays crisp.
 line.push([1,-1],[1,1]);
 const m=line.length;
 for(let j=0;j<=rows;j++){
  const u=j/rows,t=u<.5?.5*(2*u)**1.5:1-.5*(2-2*u)**1.5,q=section(t);
  line.forEach(([x,face],i)=>{
   const [a,y]=surface(q,x,face);p.push(q.r*Math.sin(a),y,q.r*Math.cos(a));uv.push(q.r/20,(face*x*q.chord)/20);
   if(j&&i&&i!==m-2){const b=j*m+i;idx.push(b-m-1,b-m,b,b-m-1,b,b-1);}
  });
 }
 const blade=new T.BufferGeometry();blade.setAttribute('position',new T.Float32BufferAttribute(p,3));
 blade.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 // Outward winding, whichever way the section was walked.
 let volume=0;const P=i=>new T.Vector3(p[3*i],p[3*i+1],p[3*i+2]);
 for(let i=0;i<idx.length;i+=3)volume+=P(idx[i]).cross(P(idx[i+1])).dot(P(idx[i+2]));
 if(volume<0)for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];
 blade.setIndex(idx);blade.computeVertexNormals();
 // Gusset behind each root, its top edge buried in the blade's mid-plane.
 const seat=[];
 for(let i=0;i<=6;i++){
  const r=22.7+i*1.35,q=section((r-R0)/(R1-R0));let x=.5;
  for(let n=0;n<12;n++)x+=(.04-surface(q,x,0)[0])*r/(q.chord*Math.cos(q.twist));
  seat.push([r,surface(q,clamp01(x),0)[1]]);
 }
 const tail=seat[6],gusset=solid([...seat,[tail[0]-2.4,tail[1]+2.4],[25.2,5.6],[23.6,7.6],[22.7,8.2]],[],1.3,.2,'t');
 for(let i=0;i<7;i++){
  const root=group(g);root.rotation.y=i*tau/7;k.put(root,blade,nylon);
  rib(i*tau/7+.04,gusset);
 }
 // Spring-steel balancing clip pushed over the inlet lip between two blades.
 const u=[[57.1,-6.8],[57.1,-11],[53.9,-11],[53.9,-7.2],[53.5,-7],[53.5,-11.4],[57.5,-11.4],[57.5,-6.8]];
 const c=group(g);c.rotation.y=.9;k.put(c,solid(softened(u,.45,4),[],5.5,.1,'t'),clip);
 fuse(g);
}
const clamp01=v=>Math.max(0,Math.min(1,v));
function rotor(kind,g,k){
 if(kind==='wheel')return wheel(g,k);
 if(kind==='fan')return fan(g,k);
 if(kind==='flywheel')return flywheel(g,k);
 const heavy=kind==='dyno60',cut=latheMaps();
 const face=spunMetal(heavy?0x9aa1a8:0xb4bac0,.42,cut),alloyRing=spunMetal(0xb97a50,.42,cut),
  iron=machined(0x6a7179,.46,.76),edge=machined(0xdde1e5,.24,.88),metal=machined(0xc0c7ce,.28,.86);
 const paint=new T.MeshStandardMaterial({color:0xf4f2ec,roughness:.55});
 const obround=d=>{
  const w=3+d,out=[];
  for(const s of [1,-1])for(let i=0;i<=24;i++){const t=i/24*pi+(s<0?pi:0);out.push([w*Math.cos(t),s*3.5+w*Math.sin(t)]);}
  // Straight flanks need points too, or the grain would skew along them.
  return out.flatMap((q,j)=>{const n=out[(j+1)%out.length],m=Math.abs(n[1]-q[1])>5?9:1;return Array.from({length:m},(_,i)=>[q[0]+(n[0]-q[0])*i/m,q[1]+(n[1]-q[1])*i/m]);});
 };
 const twelve=Array.from({length:12},(_,i)=>i*pi/6),vane=solid(softened([[-1,-2.2],[1,-2.2],[.8,1.85],[-.8,1.85]],.35,2),[],4.6,.3,'y');
 // One ventilated induction disc: slotted steel face, rim vanes, copper-alloy ring towards the poles.
 const disc=d=>{
  const open={r0:21,r1:39.2,mid:30.6,half:pi/12,angles:twelve,edge:obround,grown:.5};
  piercedFace(k,d,face,iron,{...open,y:-9.2,side:-1,walls:[[.5,-9.2],[0,-8.7]]});
  piercedFace(k,d,alloyRing,iron,{...open,y:-2.7,side:1,walls:[[.5,-2.7],[0,-3.2],[0,-8.7]]});
  turned(k,d,edge,[[39.2,-9.2],[39.8,-8.6]]);turned(k,d,iron,[[39.8,-8.6],[39.8,-4.6]]);
  turned(k,d,alloyRing,[[39.8,-4.6],[43.1,-4.6]]);turned(k,d,edge,[[43.1,-4.6],[43.5,-4.2]]);
  turned(k,d,alloyRing,[[43.5,-4.2],[43.5,-3.1]]);turned(k,d,alloyRing,[[43.5,-3.1],[43.1,-2.7],[39.2,-2.7]]);
  turned(k,d,alloyRing,[[21,-2.7],[13.8,-2.7]]);
  for(let j=0;j<16;j++){const v=group(d);v.rotation.y=(j+.5)*tau/16;k.put(v,vane,iron,0,-6.8,41.5);}
  // Hub flange and its six black M4 screws.
  turned(k,d,metal,[[13.8,-11.6],[20.7,-11.6],[21.2,-11.1],[21.2,-9.2]],128);
  for(let j=0;j<6;j++){const a=(j+.5)*pi/3;socketScrew(k,d,17.4*Math.sin(a),-14.3,17.4*Math.cos(a),3.1,2.7,3);}
 };
 disc(g);
 if(heavy){const d=group(g,0,7);d.rotation.z=pi;disc(d);}
 // Keyed hub running back to the bearing ring, a grub screw over the key. The shaft end stops at y=-7 inside
 // the bore; the M6 screw reaches it through the hub nose.
 plate(k,g,metal,ringPoints(13.2,96),[keyed()],-14.8,35.1);
 turned(k,g,metal,[[13.2,-14.8],[13.8,-14.2],[13.8,34.5],[13.2,35.1]],128);
 radialScrew(k,g,24.6,13.8,0);
 endScrew(k,g,-14.8,13.2);
 // White tachometer mark between two slots, carried over the edge onto the rim.
 for(const pts of [[[35.4,-9.24],[39.2,-9.24]],[[39.22,-9.23],[39.84,-8.6]],[[39.84,-8.6],[39.84,-4.7]],[[43.54,-4.1],[43.54,-3.1]]])onSurface(k,g,paint,pts,15*rad,.062);
 fuse(g);
}
let coilHeat=0,coilAt=0;
// Bench eddy-current absorber: finned stator between two pillow blocks, torque arm onto an S-beam load cell.
function brake(g,strong,k){
 const base=-64.25,h=strong?17.5:13.5,cut=latheMaps();
 // The twin-rotor unit grows towards the motor; everything here is centred on the stator.
 g=group(g,0,strong?3.5:0);
 const grain=typeof castGrain!=='undefined'?castGrain:null;
 const shell=machined(strong?0x2b3037:0x8b9299,strong?.46:.42,strong?.62:.86);
 if(grain){shell.bumpMap=grain;shell.bumpScale=.05;}
 const finish=spunMetal(strong?0x3a4048:0xa4abb1,.44,cut,strong?.7:.86),fin=machined(strong?0x23272d:0x99a0a7,strong?.42:.38,strong?.62:.88);
 const iron=moulded(strong?0x4a525b:0x3d4751,.52,grain,.09),steel=machined(0xc5cbd1,.28,.88),pole=machined(0x8b929a,.4,.82),
  arm=alloy(0xc3c9cf,.34,.86),cell=alloy(0xd2d6da,.3,.9),brass=machined(0xc9a04e,.28,.88),dark=moulded(0x15181c,.62),jacket=moulded(0x1b1e22,.52);
 const deg=a=>a*rad,put=(geo,mat,x=0,y=0,z=0,to=g)=>k.put(to,geo,mat,x,y,z);
 // ---- Stator: two turned end bands joined by a pillar under every fin, open in between.
 const band=[[46,-h+3.6],[46,-h+.5],[46.5,-h],[50,-h],[51,-h+1],[51,-h+3.6],[46,-h+3.6]];
 turned(k,g,finish,band);turned(k,g,finish,rearward(band));
 const block=(a,sweep)=>{
  const n=Math.max(4,Math.ceil(sweep/deg(1.5))),arc=(r,s)=>Array.from({length:n+1},(_,i)=>{const t=(s*(i/n-.5))*sweep;return [r*Math.sin(t),r*Math.cos(t)];});
  const m=put(solid([...arc(46.1,1),...arc(50.85,-1)],[],2*h-7,0,'y'),shell);m.rotation.y=a;return m;
 };
 const count=strong?28:24,pitch=tau/count,tip=strong?57.5:55.5,gap=strong?5:4;
 const wall=solid(softened([[50.4,-h+1.4],[tip-2.6,-h+1.4,.3],[tip,-h+4,1.4],[tip,h-4,1.4],[tip-2.6,h-1.4,.3],[50.4,h-1.4]],.05,4),[],1.8,.35,'t');
 const pillar=block(pitch/2+pitch,deg(5.4)).geometry;
 for(let j=0;j<count;j++){
  // No fins under the junction box or on the two trunnion bosses.
  if(j===0||j===count-1||[count/4-1,count/4,count*3/4-1,count*3/4].includes(j))continue;
  const a=(j+.5)*pitch;put(wall,fin).rotation.y=a;if(j!==1)put(pillar,shell).rotation.y=a;
 }
 block(0,deg(31));for(const s of [-1,1])block(s*pi/2,deg(strong?29:31));
 block(-gap*pitch,pitch-deg(5));
 for(let j=0;j<8;j++){const a=(j+.5)*pi/4;socketScrew(k,g,48.25*Math.sin(a),-h-1.6,48.25*Math.cos(a),1.6,1.8,1.5);}
 // ---- Field coils: enamelled copper windings on steel cores, pole shoes 1 mm off the rotor.
 coil=machined(0x8e4c24,.36,.8);coil.emissive.setHex(0x5a1c08);coil.emissiveIntensity=0;coilHeat=0;
 const carrier=(y,thick)=>{
  const holes=[ringPoints(17,96)];
  for(let j=0;j<8;j++)holes.push(ringPoints(2.4,24,42*Math.sin((j+.5)*pi/4),42*Math.cos((j+.5)*pi/4)));
  put(solid(ringPoints(46.2,160),holes,thick,.3,'y'),shell,0,y);
 };
 const spool=(to,y,len)=>{
  // Rounded winding section with a ripple for every turn of wire.
  const path=softened([[8.7,y+1.7],[10.9,y+1.7],[10.9,y+len],[8.7,y+len]],1.1,5).slice(3,-3),wire=[];
  for(let i=1;i<path.length;i++){
   const [a,b]=[path[i-1],path[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/.14));
   for(let j=0;j<n;j++)wire.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n,(b[1]-a[1])/l,-(b[0]-a[0])/l]);
  }
  const bead=wire.map(([r,q,nr,ny],i)=>{const w=.13*(Math.abs(Math.sin(i*.14/.85*pi))-.6);return [r+nr*w,q+ny*w];});
  for(let j=0;j<8;j++){
   const s=group(to,31*Math.sin(j*pi/4),0,31*Math.cos(j*pi/4));
   turned(k,s,pole,[[.01,y],[7.9,y],[8.4,y+.5],[8.4,y+1.5]],72);
   turned(k,s,dark,[[8.4,y+1.2],[9.1,y+1.2],[9.1,y+1.9]],72);
   k.turn(s,coil,0,0,0,bead,64);
  }
 };
 if(strong){
  carrier(0,1.8);spool(g,-5.2,4.3);
  const r=group(g);r.rotation.z=pi;spool(r,-5.2,4.3);
 }else{carrier(11,2.8);spool(g,-1.7,11.3);}
 // ---- Trunnions, pillow blocks and feet
 const hexUp=(to,x,y,z,flat,high)=>{
  // Laid over so the head points up, away from the washer.
  const b=group(to,x,y,z);b.rotation.x=-pi/2;
  b.name=flat>4?'dynoFootBolt':'dynoCapBolt';hexHead(k,b,steel,0,-high,flat,flat*.93,72);turned(k,b,steel,[[.01,-high],[flat*.93,-high]],48);
 };
 const lower=softened([[-16.5,-57.6,0],[16.5,-57.6,0],[12.2,-40,14],[11.6,-20,9],[21,-9,3],[21,-.25,.6],[-21,-.25,.6],[-21,-9,3],[-11.6,-20,9],[-12.2,-40,14]],2,8);
 const arch=[];for(let i=0;i<=40;i++){const a=deg(30)+deg(120)*i/40;arch.push([13*Math.cos(a),13*Math.sin(a)]);}
 const cap=[[-21,.25],[21,.25],[21,5.9],[20.4,6.5],...arch,[-20.4,6.5],[-21,5.9]];
 const column=solid(lower,[],12,1,'x'),keep=solid(cap,[],12,.8,'x');
 for(const s of [-1,1]){
  const x=s*63.5,out=group(g,x,0,0,s*90),boltX=s*78;
  // Local -Y of this group points away from the stator.
  turned(k,out,shell,[[8.8,9],[11.6,9],[11.6,16.5]],96);
  turned(k,out,steel,[[7.4,5.5],[7.4,9.4]],72);
  put(column,iron,x).name='dynoPillar';put(keep,iron,x);
  for(const v of [-16.8,16.8]){realWasher(k,g,steel,x,v,6.5,3.5,1.7,.7);hexUp(g,x,v,7.2,2.75,2.2);}
  // Grease nipple on the cap.
  k.turn(g,brass,x,0,12.6,[[2,0],[2,1.6],[1.1,1.9],[1.1,3],[1.5,3.4],[1.1,4.1],[.01,4.2]],24,true);
  // Bearing ring and lip seal in the outer face.
  turned(k,out,steel,[[8.9,-6.7],[10,-6.7],[10.4,-6.3],[10.4,-5.9]],96);
  turned(k,out,dark,[[6.6,-6.4],[8.9,-6.4]],96);
  if(s<0){
   turned(k,out,steel,[[.01,-8.4],[5.9,-8.4],[6.6,-7.7],[6.6,-6]],96);
   socketScrew(k,out,0,-9.1,0,2.2,.9,2);
  }
  // Foot: 7 mm plate, slotted, one stiffening rib between the two M6 bolts.
  put(solid(slab(31,40,5).map(([u,v])=>[u+s*71,v]),[-12.5,12.5].map(v=>k.outline(11.4,6.6,3.29,8).map(([u,w])=>[u+boltX,w+v])),7,.8,'z'),iron,0,0,base+3.5);
  put(solid(softened([[s*69,-57.6],[s*84,-57.6],[s*84,-55.4,.4],[s*73.4,-47,9],[s*69,-28]],0,8),[],4.6,.7,'y'),iron);
  for(const v of [-12.5,12.5]){realWasher(k,g,steel,boltX,v,base+7,6,3.2,1.4);hexUp(g,boltX,v,base+8.4,5,4);}
 }
 // ---- Torque arm on the +X trunnion
 const flange=group(g,63.5,0,0,90);
 turned(k,flange,steel,[[6.6,-9.4],[6.6,-6]],72);
 turned(k,flange,cell,[[.01,-11.9],[11.2,-11.9],[11.8,-11.3],[11.8,-8.4],[11.4,-8],[6.6,-8]],96);
 for(const a of [45,135,225,315])socketScrew(k,flange,8.9*Math.sin(deg(a)),-13.2,8.9*Math.cos(deg(a)),1.8,1.4,1.7);
 const X=98,eye=[];for(let i=0;i<=24;i++){const a=deg(75-150*i/24);eye.push([X+6.2*Math.cos(a),6.2*Math.sin(a)]);}
 put(solid([[75,7.4],...eye,[75,-7.4]],[k.outline(9.5,5,2.45,8).map(([u,w])=>[u+83.5,w])],7.6,.7,'y'),arm);
 // ---- S-beam load cell hung between two clevises
 const yoke=(z,s)=>{
  // Two cheeks round the eye, joined by a bridge; s is the side the bridge is on.
  const cheek=[];for(let i=0;i<=20;i++){const a=deg(180*i/20);cheek.push([4.9*Math.cos(a),-s*4.9*Math.sin(a)]);}
  const geo=solid([...cheek,[-4.9,s*11.4],[4.9,s*11.4]],[],2.3,.4,'y');
  for(const y of [-5.25,5.25])put(geo,cell,X,y,z);
  put(solid(slab(9.8,12.8,.8),[],3.4,.4,'z'),cell,X,0,z+s*9.7);
  const pin=group(g,X,0,z);
  turned(k,pin,steel,[[.01,-8.3],[3.6,-8.3],[4,-7.9],[4,-6.5],[2.4,-6.5],[2.4,7.6],[2,8],[.01,8]],48);
  turned(k,pin,dark,[[2.4,6.6],[3.7,6.6],[3.7,7.2],[2.4,7.2]],48);
 };
 yoke(0,-1);
 const top=-17.4,low=-42.4;
 // S-shaped steel body: one slot from each side leaves the gauged web in the middle.
 const slot=(x0,x1,z,s)=>{
  // s 1 enters from +X and closes at x0; s -1 enters from -X and closes at x1.
  const a=[];for(let i=0;i<=12;i++){const t=deg(90+180*i/12);a.push(s>0?[x0+1.3+1.3*Math.cos(t),z+1.3*Math.sin(t)]:[x1-1.3-1.3*Math.cos(t),z-1.3*Math.sin(t)]);}
  return a.reverse();
 };
 const up=slot(X-4.6,0,top-6.6,1),dn=slot(0,X+4.6,low+6.6,-1);
 put(solid([[X-9.5,low+.8],[X-8.7,low],[X+8.7,low],[X+9.5,low+.8],[X+9.5,top-7.9],...up,[X+9.5,top-5.3],[X+9.5,top-.8],[X+8.7,top],[X-8.7,top],[X-9.5,top-.8],[X-9.5,low+7.9],...dn,[X-9.5,low+5.3]],[],11,.4,'y'),cell);
 for(const s of [-1,1]){const w=group(g,X,s*5.5,(top+low)/2);if(s>0)w.rotation.z=pi;turned(k,w,steel,[[3.1,.1],[3.1,-.25],[3.5,-.25],[3.7,.1]],48);turned(k,w,dark,[[.01,-.12],[3.1,-.12]],48);}
 // Studs with their lock nuts.
 for(const [z0,z1,nut] of [[top-.2,-11.2,top],[-46.6,low+.2,-45.2]]){
  k.turn(g,steel,X,0,0,[[2.4,z0],[2.4,z1]],32,true);
  const n=group(g,X,0,nut);n.rotation.x=-pi/2;hexHead(k,n,steel,0,-2.6,4,3.7,72);turned(k,n,steel,[[2.4,-2.6],[3.7,-2.6]],48);
 }
 // Eye on the lower stud, held by a two-eared floor anchor.
 const ring=[];for(let i=0;i<=28;i++){const a=deg(118+304*i/28);ring.push([4.4*Math.cos(a),4.4*Math.sin(a)]);}
 put(solid(ring,[],5.4,.5,'y'),cell,X,0,-51);
 const ear=[];for(let i=0;i<=20;i++){const a=deg(180*i/20);ear.push([4.7*Math.cos(a),4.7*Math.sin(a)]);}
 const lug=solid([...ear,[-7.4,-8.6],[7.4,-8.6]],[],2.6,.4,'y');
 for(const y of [-4.6,4.6])put(lug,iron,X,y,-51);
 put(solid(slab(18.5,36,3),[],5,.6,'z'),iron,X,0,base+2.5);
 const pin=group(g,X,0,-51);turned(k,pin,steel,[[.01,-7.8],[3,-7.8],[3.4,-7.4],[3.4,-5.9],[2.2,-5.9],[2.2,6.9],[1.8,7.3],[.01,7.3]],48);
 for(const v of [-12.8,12.8]){const b=group(g,X,v,base+5);b.rotation.x=-pi/2;socketScrew(k,b,0,-3.2,0,3.2,3.2,2.9);}
 // ---- Junction box on its saddle
 const depth=strong?29:25.6;
 put(solid(slab(27,2*h-6,1.5),[],7.2,.4,'z'),shell,0,0,52.4);
 put(solid(slab(36,depth,3),[],10.4,.7,'z'),shell,0,0,61);
 put(solid(slab(35,depth-1,2.6),[],.8,0,'z'),dark,0,0,66.4);
 put(solid(slab(37,depth+1,3.4),[],2.8,.7,'z'),shell,0,0,68);
 const lid=69.4;
 for(const x of [-15.3,15.3])for(const y of [-1,1]){const b=group(g,x,y*(depth/2-2.7),lid);b.rotation.x=-pi/2;socketScrew(k,b,0,-.9,0,1.7,1,1.6);}
 // Nameplate: a 24 x 12.6 mm engraved plate; the lettering is measured and kept inside a wide margin.
 put(solid(slab(24,12.6,1),[],.6,.12,'z'),steel,3.6,0,lid+.2);
 k.ink(g,3.6,0,lid+.5,23.2,11.8,1024,520,c=>{
  c.fillStyle='#14171b';c.beginPath();c.roundRect(0,0,1024,520,34);c.fill();
  c.strokeStyle='#b9c0c8';c.lineWidth=7;c.beginPath();c.roundRect(30,30,964,460,22);c.stroke();
  const line=(text,y,size,weight,limit)=>{
   do c.font=weight+' '+size+'px Arial';while(c.measureText(text).width>limit&&(size-=2)>10);
   c.fillText(text,512,y);
  };
  c.fillStyle='#e9ecf0';line('EDDY-CURRENT DYNO',178,100,'bold',760);
  c.fillRect(132,258,760,4);
  line(strong?'+45 A':'+25 A',368,150,'bold',560);
 });
 // Status lamp on bare lid, 2.4 mm clear of the plate.
 lamp=k.paint(strong?0xe88a28:0x48c97a);lamp.emissive.setHex(strong?0xd96e14:0x2ea85d);lamp.emissiveIntensity=strong?.5:.4;
 k.turn(g,steel,-13.6,0,lid-.1,[[2.6,0],[2.6,.7],[2.3,1],[1.7,1],[1.7,.4]],40,true);
 k.turn(g,lamp,-13.6,0,lid+.2,[[1.7,0],[1.7,.6],[1.35,1.15],[.7,1.5],[.01,1.6]],32,true);
 // ---- Glands and cables: excitation on the left, load-cell signal on the right
 const gland=(x,y,z,dir,mat,size,cable)=>{
  const s=group(g,x,y,z);s.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),new T.Vector3(...dir).normalize());
  hexHead(k,s,mat,.4,-2.6*size,3.9*size,3.6*size,72);
  turned(k,s,mat,[[3.1*size,-2.6*size],[3.1*size,-3.6*size]],48);
  hexHead(k,s,mat,-3.6*size,-6.6*size,3.7*size,3.4*size,72);
  turned(k,s,mat,[[cable+.5,-7.9*size],[2.6*size,-7.9*size],...round(2.6*size,-7.9*size,3.4*size,-6.6*size,false).slice(1)],48);
  turned(k,s,dark,[[cable,-8.3*size],[cable+.5,-8.3*size],[cable+.55,-7.8*size]],36);
 };
 const a=gap*pitch,sx=-Math.sin(a),cz=Math.cos(a),at=r=>[sx*r,0,cz*r];
 gland(-18,0,61,[-1,0,0],brass,1,2.1);
 // The excitation cable enters the stator wall itself, on a solid pad between two fins.
 gland(sx*51,0,cz*51,[sx,0,cz],brass,strong?.94:1,2.1);
 // One even bend, tangent to both glands.
 const loopX=-50,loopR=(loopX*cz+61*-sx)/(1-sx),route=[[-22,0,61],[-28,0,61],[-36,0,61],[-43,0,61]];
 for(let i=0;i<=8;i++){const t=pi/2+(pi-a)*i/8;route.push([loopX+loopR*Math.cos(t),0,61-loopR+loopR*Math.sin(t)]);}
 k.tube(g,jacket,[...route,at(61),at(56)],96,2.1,20).name='dynoSupplyLead';
 // Signal lead leaves the load cell's own side face, passes outside the arm end and comes in from above.
 gland(18,0,61,[1,0,0],brass,.62,1.3);
 const exit=group(g,X+9.5,0,-35.4,90);turned(k,exit,dark,[[1.3,-3.4],[1.9,-3.4],[2.5,-.9],[2.8,-.9],[2.8,.1]],36);
 k.tube(g,jacket,[[X+8,0,-35.4],[X+13,0,-35.4],[X+17.3,0,-33.2],[X+19.2,0,-28.4],[X+19,0,-16],[X+16.5,0,6],[X+2,0,34],[74,0,52],[46,0,60],[31,0,61.1],[27,0,61],[20,0,61]],120,1.3,16).name='dynoSignalLead';
 fuse(g);
}
function refreshHardware(){
 if(typeof findPatches==='function'&&typeof G!=='undefined'&&G&&typeof scene!=='undefined'&&scene)findPatches();
 if(typeof dirty!=='undefined')dirty=true;
 if(typeof sceneVersion==='number')sceneVersion++;
 if(typeof renderer!=='undefined'&&renderer?.shadowMap)renderer.shadowMap.needsUpdate=true;
}
window._evShadeProps=shade;
// Rotating loads sit ahead of the 8 mm motor bracket plate on the shaft.
const LOAD_STANDOFF=7;
window._evSetShaftLoad=kind=>{
 window._evSyncRatings?.();
 if(!['wheel','flywheel','fan','dyno45','dyno60'].includes(kind))kind='none';
 if(kind!=='none'&&(typeof G==='undefined'||!G?.shaft||!G.motor))return;
 if(current===kind&&(!moving||moving.parent===G.shaft))return;
 release(moving);release(fixed);release(extent);
 moving=fixed=extent=coil=lamp=null;current=kind;
  window._evShowMotorBracket?.(kind!=='none');
 if(kind!=='none'){
  const k=kit(),dyno=kind.startsWith('dyno'),center=dyno?14:20;
  moving=group(G.shaft,0,center);moving.name='shaftLoadRot';
  moving.position.y-=LOAD_STANDOFF;
  rotor(kind,moving,k);lighting(moving);
  const proxy=new T.BufferGeometry();
  proxy.setAttribute('position',new T.Float32BufferAttribute([-61,-22,0,61,22,0],3));
  proxy.setDrawRange(0,0);
  proxy.boundingBox=new T.Box3(new T.Vector3(-61,-22,0),new T.Vector3(61,22,0));
  extent=k.put(G.shaft,proxy,0x101010,0,19);extent.visible=false;extent.name='shaftLoadBounds';
  if(dyno){
   fixed=group(G.motor,547,-1160+center-LOAD_STANDOFF,52);fixed.name='shaftLoadStat';
   brake(fixed,kind==='dyno60',kit());lighting(fixed);
  }
  G.motor.updateWorldMatrix(true,true);
 }
 refreshHardware();
};
window._evUpdateShaftLoadVisual=(loadA,rpm)=>{
 if(!coil)return;
 const strong=current==='dyno60',now=performance.now(),dt=Math.max(0,Math.min(.25,(now-coilAt)/1000));coilAt=now;
 const power=Math.min(1,Math.abs(loadA)/(strong?45:25))*Math.min(1,Math.abs(rpm)/500);
 // Copper only warms after a sustained heavy pull, and never glows; the lamp reports excitation.
 coilHeat+=(power-coilHeat)*(1-Math.exp(-dt/15));
 coil.emissiveIntensity=(strong?.1:.05)*Math.max(0,coilHeat-.5)*2;
 lamp.emissiveIntensity=(strong?.5:.4)+.35*power;
};

// The analog pedal borrows the throttle's exact OEM geometry and finishes (zero red stripes),
// adds a matching understated white 'BRAKE' plate, hides the 2-wire yellow limit-switch leads,
// and mounts the five-position TB5B block and shielded pedal cable.
let analogBrakeGroup,analogPlate,analogLink,analogWiringGroup,analogWiringLeads=[],origLimitChildren=null,origLimitFlex=null;
window._evSyncAnalogLeads=()=>{
 if(!analogWiringLeads.length||typeof terminals==='undefined'||typeof wiring==='undefined')return;
 const tb5b=terminals.filter(t=>t.analogOnly);
 for(let i=0;i<analogWiringLeads.length;i++){
  const m=analogWiringLeads[i],t=tb5b[i];
  if(!m||!t)continue;
  const open=wiring.open.has(t.id);
  m.position.set(0,open?6:0,open?11:0);
 }
};
const muted=new Map();
function muteHits(root){
 root.traverse(o=>{
  if(!o.isMesh||muted.has(o))return;
  muted.set(o,Object.getOwnPropertyDescriptor(o,'raycast'));o.raycast=()=>{};
 });
}
function restoreHits(){
 for(const [o,descriptor] of muted){
  if(descriptor)Object.defineProperty(o,'raycast',descriptor);else delete o.raycast;
 }
 muted.clear();
}
function cloneRegionFromScene(x0,x1,y0,y1,z0,z1,dx,dy,dz){
 const out=new T.Group();out.name='TB5B';
 if(typeof scene==='undefined'||!scene)return out;
 // Keep 'ink' for the full-height black terminal end walls (x=414.8..417.3 & 442.7..445.2);
 // exclude only the old top lettering ('5V SIG RTN' at z>18.2 inside x=417..443) and 'TB5 PEDAL' floor tag (x>443.5).
 const excluded=new Set(['d4a51e','ae2118','cable.yellow','cable.black','silicone.red','silicone.black']);
 const bounds=new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1));
 const point=new T.Vector3(),normal=new T.Vector3(),box=new T.Box3();
 scene.updateMatrixWorld(true);
 scene.traverseVisible(o=>{
  const geo=o.geometry,pos=geo?.attributes?.position;
  if(!o.isMesh||!geo?.index||!pos||o.userData.pool)return;
  for(let root=o;root;root=root.parent){
   if((typeof tableFloor!=='undefined'&&root===tableFloor)||/^(bench-|analogBrakeWiring|shaftLoad)/.test(root.name))return;
  }
  const mat=geo.userData.items?.[0]?.m?.userData.mat||o.userData.mat;
  const color=o.material?.color?.getHex?.();
  if(excluded.has(mat)||/^(cable|silicone)\./.test(mat)||color===0xd4a51e||color===0xae2118)return;
  if(!geo.boundingBox)geo.computeBoundingBox();
  if(!box.copy(geo.boundingBox).applyMatrix4(o.matrixWorld).intersectsBox(bounds))return;
  const {uv,normal:n}=geo.attributes,transform=new T.Matrix3().getNormalMatrix(o.matrixWorld);
  const points=[],normals=[],coords=[],idx=[],mapped=new Map(),inside=new Uint8Array(pos.count);
  const isText=mat==='ink'||mat==='legend.ink'||mat==='legend.black',isDecal=mat==='decal';
  for(let i=0;i<pos.count;i++){
   point.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
   if(!bounds.containsPoint(point))continue;
   if(isText&&point.x>418.0&&point.x<442.0&&point.y>-743.0&&point.y<-737.0&&point.z>18.3)continue;
   if(isDecal&&point.x>443.5)continue;
   inside[i]=1;
  }
  function vertex(i){
   if(mapped.has(i))return mapped.get(i);
   const index=points.length/3;
   point.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
   points.push(point.x+dx,point.y+dy,point.z+dz);
   if(n){normal.fromBufferAttribute(n,i).applyNormalMatrix(transform);normals.push(normal.x,normal.y,normal.z);}
   if(uv)coords.push(uv.getX(i),uv.getY(i));
   mapped.set(i,index);return index;
  }
  const list=geo.index.array,flipped=o.matrixWorld.determinant()<0;
  for(let i=0;i<list.length;i+=3){
   const a=list[i],b=list[i+1],c=list[i+2];
   if(inside[a]&&inside[b]&&inside[c])idx.push(vertex(a),vertex(flipped?c:b),vertex(flipped?b:c));
  }
  if(!idx.length)return;
  const part=new T.BufferGeometry();
  part.setAttribute('position',new T.Float32BufferAttribute(points,3));part.setIndex(idx);
  if(n)part.setAttribute('normal',new T.Float32BufferAttribute(normals,3));else part.computeVertexNormals();
  if(uv)part.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
  const mesh=new T.Mesh(part,o.material);mesh.userData.sharedCAD=true;mesh.userData.mat=mat;
  // The quality selector replaces the original material, including the clear cover.
  Object.defineProperty(mesh,'material',{get:()=>o.material,configurable:true});
  mesh.raycast=()=>{};mesh.castShadow=o.castShadow;mesh.receiveShadow=o.receiveShadow;
  mesh.renderOrder=o.renderOrder;out.add(mesh);
 });
 return out;
}
function makeAnalogWiring(){
 if(analogWiringGroup||typeof scene==='undefined'||!scene)return analogWiringGroup;
 // Clone the exact 3-pin CAD TB5 · Pedal block + DIN rail & stoppers (x=400..460, y=-765..-715 covers full steel clamp y=-763.5..-716.5)
 // shifted +110 mm RIGHT to (540, -740) so TB5 (Throttle) and TB5B (Brake) sit side-by-side cleanly!
 const tb=cloneRegionFromScene(400,460,-765,-715,-12.5,25,110,0,0);
 const g=group(scene);g.name='analogBrakeWiring';g.add(tb);
 const {pad,cyl,tube,ink,put}=kit();
 if(!tb.children.length){
  pad(tb,black,540,-740,floor,34,44,30,2);
  for(const x of [531.5,540,548.5])for(const y of [-759.5,-720.5])cyl(tb,silver,x,y,17.9,3.2,2);
 }
 function card(x,y,z,w,h,label,size,opaque=false){
  const tall=Math.round(512*h/w);
  const m=ink(g,x,y,z-.04,w,h,512,tall,c=>{
   c.fillStyle='#eeede6';c.fillRect(0,0,512,tall);
   c.fillStyle='#0c1017';c.font='bold '+size+'px Arial';c.fillText(label,256,tall*.53,484);
  });
  // Opaque printed strip so Three.js always renders it in the opaque pass BEFORE the transparent glass cover!
  if(opaque){m.material.transparent=false;m.material.depthWrite=true;m.material.needsUpdate=true;}
  return m;
 }
 // Exact 3-pin label strip matching TB5 · Pedal width (25.2 x 6.0 mm) & pure-black typography (sits above 18.70 decal, below 18.88 glass)
 card(540,-740,18.78,25.2,6.0,'5V     BRK     RTN',46,true);
 card(590,-728,-11.9,43,6.4,'TB5B BRAKE',56);
 // Share the real CAD cable.yellow material so TB5B leads match TB5 leads seamlessly
 let cadYel=null;
 scene.traverse(o=>{if(!cadYel&&o.isMesh&&(o.userData?.mat==='cable.yellow'||o.geometry?.userData?.items?.[0]?.m?.userData?.mat==='cable.yellow'))cadYel=o.material;});
 const yelMat=cadYel||0xd4a51e;
 // 3 continuous yellow conductors: concentric non-crossing parallel arcs hugging the deck (z=9.5..11.2),
 // passing straight & dead-center through Wall 9 open slots (-701, -691, -681 at x=380, slot sill z=8.0),
 // then resting naturally under gravity on the duct bundle (z=13..16.5, never floating near the duct ceiling!).
 analogWiringLeads=[];
 const routes=[
  // Pin 1 (+5V, inner-left 532.1 -> straight through Wall 9 slot y=-701 at x=380 -> settles on duct bundle -> Wall 7 slot x=195 -> TB7 Pin 6)
  [[532.1,-720.5,9.5],[532.1,-712.5,9.6],[525,-703.5,9.8],[510,-701,9.9],
   [455,-701,10.2],[410,-701,11.0],[380,-701,12.2],[364,-701,13.6],[350,-695,14.8],[336,-691,15.5],
   [285,-691,15.8],[230,-691,15.8],[204,-692,16.5],[196,-698,17.8],
   [195,-706,19.5],[194.2,-718,21.5],
   [193.2,-731,22.8],[192.8,-736.0,22.4],[192.8,-738.5,21.4]],
  // Pin 2 (BRK_AN, middle 540.6 -> straight through Wall 9 slot y=-691 at x=380 -> turns cleanly inside duct at x=362 -> vertical duct -> socket2)
  [[540.6,-720.5,9.5],[540.6,-708,9.6],[533,-695,9.8],[518,-691,9.9],
   [455,-691,10.2],[410,-691,11.0],[380,-691,12.2],[366,-691,13.4],[361,-700,13.8],[361,-720,14.0],
   [362,-770,14.2],[362,-822,14.8],[358,-833,15.8],[346,-836,16.5],
   [334,-836.5,17.4],[327,-839,18.2],[324,-845,18.8],
   [322,-853,19.3],[320.6,-859,19.6],
   [320.0,-863.0,19.7],[320.0,-868.5,19.7]],
  // Pin 3 (RTN, outer-right 549.1 -> straight through Wall 9 slot y=-681 at x=380 -> rests low along north duct lane -> Wall 7 slot x=215 -> TB7 Pin 8)
  [[549.1,-720.5,9.5],[549.1,-703,9.6],[541,-686,9.8],[524,-681,9.9],
   [455,-681,10.2],[410,-681,11.0],[380,-681,12.2],[364,-681,13.8],[338,-681,15.5],
   [280,-681,16.0],[230,-681,16.2],[219,-683.5,17.0],[215.5,-691,18.2],
   [215,-702,19.8],[214,-714,21.5],
   [212.2,-725,22.6],[210.5,-733,22.8],[209.8,-736.2,22.4],[209.8,-738.5,21.4]]
 ];
 for(const pts of routes){
  analogWiringLeads.push(tube(g,yelMat,pts,128,1.12,14));
 }
 // Graceful black shielded brake pedal cable: matches CAD flex.foot.31 exactly
 // (chamfered black outer jacket + recessed light-grey inner filler core + 3 colored conductors emerging coaxially, zero z-fighting).
 let cadBlack=null,cadCore=null,cadRed=null,cadGreen=null,cadBlkCore=null;
 scene.traverse(o=>{
  if(!o.isMesh||!o.material)return;
  const tag=o.userData?.mat;
  if(tag==='black'&&!cadBlack)cadBlack=o.material;
  else if(tag==='duct'&&!cadCore)cadCore=o.material;
  else if(tag==='cable.red'&&!cadRed)cadRed=o.material;
  else if(tag==='cable.green'&&!cadGreen)cadGreen=o.material;
  else if(tag==='cable.black'&&!cadBlkCore)cadBlkCore=o.material;
 });
 const jacket=cadBlack||new T.MeshStandardMaterial({color:0x16181c,roughness:.68,metalness:0});
 const coreMat=cadCore||new T.MeshStandardMaterial({color:0xc6cacd,roughness:.66,metalness:0});
 const jCurve=new T.CatmullRomCurve3([
  [538.4,-778.8,5.0],[540.6,-782.0,1.8],[543.4,-785.6,-1.8],[547.0,-789.0,-5.6],[553.5,-792.0,-8.2],[566.0,-793.8,-9.1],[598,-794.0,-9.1],
  [685,-794,-9.1],[780,-794.5,-9.1],[845,-796,-8.6],[876,-796,-2.4],
  [910,-798,-8.4],[968,-810,-9.1],[1018,-832,-9.1],[1044,-856,-5.5],
  [1052,-880,4.0],[1052,-898.9,13.0],[1052,-913.1,17.85],[1052,-922.7,21.15],[1052,-935.0,25.0]
 ].map(p=>new T.Vector3(...p)));
 const jSample=jCurve.getPoint.bind(jCurve);
 jCurve.getPoint=(t,out)=>{const v=jSample(t,out);v.z=Math.max(-9.35,v.z);return v;};
 put(g,new T.TubeGeometry(jCurve,128,2.75,24),jacket);
 // Exact 1:1 CAD mouth profile measured from flex.foot.31:
 // outer r=2.75, thick 0.72 mm black jacket wall (inner bore r=2.03), 0.20 mm chamfered front rim (r=2.26..2.55 at s=0),
 // and light-grey inner filler core (r=2.02, CAD 'duct') recessed 0.20 mm strictly inside the black jacket wall.
 const bEnd=jCurve.getPoint(0),bDir=jCurve.getTangent(0).normalize();
 const bOrigin=bEnd.clone().addScaledVector(bDir,-0.25);
 const bSide=new T.Vector3(0,0,1).cross(bDir).normalize();
 const bUp=bDir.clone().cross(bSide).normalize();
 const rimProf=[[2.03,0.45],[2.03,0.18],[2.26,0.00],[2.55,0.00],[2.75,0.20],[2.75,0.42]].map(p=>new T.Vector2(...p));
 const rimGeo=new T.LatheGeometry(rimProf,24);
 if(typeof creaseNormals==='function')creaseNormals(rimGeo,35);
 const rimMat=jacket.clone();rimMat.side=T.DoubleSide;
 const rim=put(g,rimGeo,rimMat,bOrigin.x,bOrigin.y,bOrigin.z);
 rim.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),bDir);
 const coreGeo=new T.CylinderGeometry(2.02,2.02,1.2,24);
 if(typeof creaseNormals==='function')creaseNormals(coreGeo,35);
 const corePos=bOrigin.clone().addScaledVector(bDir,0.80); // front face at s = +0.20 mm (exact match to flex.foot.31)
 const core=put(g,coreGeo,coreMat,corePos.x,corePos.y,corePos.z);
 core.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),bDir);
 // 3 real colored inner conductors (Red +5V, Green BRK, Black RTN) emerge coaxially from the recessed light-grey filler face
 // strictly inside r=2.02 mm and fan cleanly into TB5B terminals.
 const innerMats=[
  cadRed||new T.MeshStandardMaterial({color:0xae2118,roughness:.46}),
  cadGreen||new T.MeshStandardMaterial({color:0x067b47,roughness:.46}),
  cadBlkCore||new T.MeshStandardMaterial({color:0x101114,roughness:.46})
 ];
 const coreOffs=[[-0.80,-0.40],[0.02,0.78],[0.80,-0.36]];
 for(let i=0;i<3;i++){
  const sx=530.2+i*8.5,[os,ou]=coreOffs[i];
  const offVec=bSide.clone().multiplyScalar(os).addScaledVector(bUp,ou);
  const pIn=bOrigin.clone().addScaledVector(bDir,1.8).add(offVec);
  const pFace=bOrigin.clone().addScaledVector(bDir,0.15).add(offVec);
  const pOut=bOrigin.clone().addScaledVector(bDir,-2.4).add(offVec);
  const pFan=new T.Vector3(sx,-767.2,8.8);
  tube(g,innerMats[i],[
   [sx,-759.5,9.5],[pFan.x,pFan.y,pFan.z],[pOut.x,pOut.y,pOut.z],[pFace.x,pFace.y,pFace.z],[pIn.x,pIn.y,pIn.z]
  ],28,0.78,16);
 }
 g.updateMatrixWorld(true);
 analogWiringGroup=g;return g;
}
function hideLimitWires(){
 const saved=[];
 const hidePoolRange=(attr,start,end)=>{
  saved.push([attr,attr.array.slice(start,end),start]);
  for(let i=start;i<end;i+=3){attr.array[i]=0;attr.array[i+1]=0;attr.array[i+2]=-9999;}
  attr.addUpdateRange?.(start,end-start);attr.needsUpdate=true;
 };
 const limitTags=new Set(['flex.limit.25','flex.limit.26']);
 if(typeof ENDS!=='undefined'&&Array.isArray(ENDS)){
  for(const row of ENDS){
   const tag=row?.[0],s=row?.[1],e=row?.[2];
   if(!tag||!s||!e)continue;
   if((s[0]>1005&&s[0]<1075&&s[1]>915&&s[1]<1030)||(e[0]>1005&&e[0]<1075&&e[1]>915&&e[1]<1030))limitTags.add(tag);
  }
 }
 for(const name of limitTags){
  const host=G[name];if(!host)continue;
  saved.push([host,host.visible]);host.visible=false;
  for(const m of host.children){
   const pool=m.userData?.pool,attr=pool?.pooled?.attributes.position;
   if(!attr){saved.push([m,m.visible]);m.visible=false;continue;}
   // Mark hidden on the mesh itself so copyWire() / poseCable() keeps flex.limit.25/26 collapsed across re-lays!
   const n=m.geometry.attributes.position.count,all=Array.from({length:n},(_,i)=>i);
   m.userData.hidden=all;
   saved.push([m,'hidden',null]);
   hidePoolRange(attr,pool.offset*3,(pool.offset+n)*3);
  }
 }
 // Also hide the 2 limit-switch fork lugs, copper strands, red PVC boots & stub wires
 // (x=1015..1068, y=-1030..-915, z=-10..28) so zero floating lugs remain beside the Analog Brake pedal!
 if(typeof scene!=='undefined'&&scene){
  scene.updateMatrixWorld(true);
  const pt=new T.Vector3(),box=new T.Box3();
  const limBox=new T.Box3(new T.Vector3(1015,-1030,-10),new T.Vector3(1068,-915,28));
  const lugMats=new Set(['lug','copper','vinyl.red','vinyl.black','pvc','cable.yellow']);
  scene.traverse(o=>{
   if(!o.isMesh||!o.geometry?.attributes?.position)return;
   let skip=false;
   for(let p=o;p;p=p.parent){if(p===analogBrakeGroup||p===analogWiringGroup){skip=true;break;}}
   if(skip)return;
   const mat=o.geometry.userData.items?.[0]?.m?.userData?.mat||o.userData.mat||'';
   if(!lugMats.has(mat))return;
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
   if(!box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).intersectsBox(limBox))return;
   const attr=o.geometry.attributes.position,arr=attr.array,touched=[];
   for(let i=0;i<attr.count;i++){
    pt.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld);
    if(limBox.containsPoint(pt))touched.push(i);
   }
   if(!touched.length)return;
   const backup=new Float32Array(touched.length*3);
   for(let j=0;j<touched.length;j++){
    const idx=touched[j]*3;
    backup[j*3]=arr[idx];backup[j*3+1]=arr[idx+1];backup[j*3+2]=arr[idx+2];
    arr[idx]=0;arr[idx+1]=0;arr[idx+2]=-9999;
   }
   attr.needsUpdate=true;
   saved.push([attr,backup,touched]);
  });
 }
 return saved;
}
function restoreLimitWires(){
 for(const [obj,value,start] of origLimitFlex||[]){
  if(value==='hidden'&&start===null){delete obj.userData.hidden;if(typeof copyWire==='function'&&obj.userData.pool)copyWire(obj);}
  else if(start===undefined)obj.visible=value;
  else if(Array.isArray(start)){
   const arr=obj.array;
   for(let j=0;j<start.length;j++){
    const idx=start[j]*3;
    arr[idx]=value[j*3];arr[idx+1]=value[j*3+1];arr[idx+2]=value[j*3+2];
   }
   obj.needsUpdate=true;
  }else{
   obj.array.set(value,start);obj.addUpdateRange?.(start,value.length);obj.needsUpdate=true;
  }
 }
 origLimitFlex=null;
}
function makeAnalog(){
 const clone=G.foot.clone(true);
 clone.name='analogBrakeGroup';clone.position.set(118,12,0);
 function pivot(source,x,y,z){
  const path=[];
  let node=source;
  while(node&&node!==G.foot&&node.parent){
   path.push(node.parent.children.indexOf(node));node=node.parent;
  }
  if(node===G.foot&&path.length)return path.reverse().reduce((p,i)=>p.children[i],clone);
  let match;
  clone.traverse(o=>{
   if(Math.abs(o.position.x-x)<.1&&Math.abs(o.position.y-y)<.1&&Math.abs(o.position.z-z)<.1)match=o;
  });
  return match;
 }
 const plate=pivot(G.pedal,934,-1041,6),link=pivot(G.link,934.5,-957,36);
 if(!plate||!link)return false;
 plate.rotation.x=0;link.rotation.x=0;
 // Keep the cloned OEM recessed decal plate (33 x 9 x 0.24 mm at x=-1, y=103.5, z=10.81..11.05);
 // hide ONLY the cloned ACCEL ink mesh and reuse its exact Three.js 'ink' material for 3D arialbd.ttf BRAKE glyphs!
 let accelInkMat=null;
 plate.traverse(o=>{
  if(!o.isMesh)return;
  const mat=o.geometry?.userData?.items?.[0]?.m?.userData?.mat||o.userData?.mat||'';
  if(mat==='ink'){o.visible=false;accelInkMat=o.material;}
 });
 // Exact 3D arialbd.ttf glyph contours for 'BRAKE' matched to ACCEL's 3.008 mm cap height & identical CAD ink material!
 const BRAKE_GLYPHS=[[[-6.975,1.454,-5.812,1.454,-5.511,1.447,-5.297,1.426,-5.137,1.382,-4.994,1.306,-4.871,1.199,-4.771,1.063,-4.704,0.902,-4.682,0.722,-4.709,0.526,-4.792,0.347,-4.921,0.198,-5.09,0.091,-4.855,-0.013,-4.682,-0.172,-4.574,-0.375,-4.539,-0.611,-4.562,-0.807,-4.631,-0.997,-4.74,-1.166,-4.883,-1.297,-5.061,-1.387,-5.277,-1.435,-5.527,-1.448,-5.985,-1.454,-6.975,-1.454],[[-6.388,0.971,-6.388,0.297,-6.003,0.297,-5.725,0.3,-5.576,0.308,-5.442,0.343,-5.339,0.412,-5.275,0.512,-5.253,0.639,-5.272,0.761,-5.327,0.858,-5.42,0.926,-5.548,0.96,-5.718,0.968,-6.051,0.971],[-6.388,-0.186,-6.388,-0.964,-5.844,-0.964,-5.585,-0.96,-5.442,-0.946,-5.323,-0.905,-5.228,-0.83,-5.166,-0.722,-5.146,-0.583,-5.162,-0.462,-5.209,-0.361,-5.287,-0.282,-5.393,-0.228,-5.583,-0.197,-5.913,-0.186]]],[[-4.04,-1.454,-4.04,1.454,-2.804,1.454,-2.401,1.435,-2.126,1.376,-1.936,1.267,-1.788,1.097,-1.693,0.882,-1.661,0.639,-1.709,0.34,-1.854,0.098,-2.094,-0.076,-2.429,-0.17,-2.255,-0.287,-2.115,-0.415,-1.969,-0.599,-1.78,-0.887,-1.425,-1.454,-2.128,-1.454,-2.552,-0.821,-2.743,-0.545,-2.862,-0.394,-2.947,-0.32,-3.038,-0.273,-3.159,-0.248,-3.334,-0.24,-3.453,-0.24,-3.453,-1.454],[[-3.453,0.224,-3.018,0.224,-2.675,0.233,-2.491,0.26,-2.397,0.308,-2.326,0.383,-2.281,0.481,-2.266,0.602,-2.286,0.734,-2.345,0.839,-2.439,0.912,-2.566,0.953,-2.709,0.96,-2.994,0.962,-3.453,0.962]]],[[1.516,-1.454,0.877,-1.454,0.623,-0.793,-0.54,-0.793,-0.78,-1.454,-1.403,-1.454,-0.27,1.454,0.351,1.454],[[0.435,-0.303,0.034,0.776,-0.359,-0.303]]],[[1.835,-1.454,1.835,1.454,2.423,1.454,2.423,0.163,3.61,1.454,4.4,1.454,3.304,0.322,4.459,-1.454,3.699,-1.454,2.899,-0.089,2.423,-0.576,2.423,-1.454],[]],[[4.763,-1.454,4.763,1.454,6.92,1.454,6.92,0.962,5.35,0.962,5.35,0.318,6.811,0.318,6.811,-0.172,5.35,-0.172,5.35,-0.964,6.975,-0.964,6.975,-1.454],[]]];
 const face=group(plate);face.rotation.x=.64;
 const toPath=arr=>{const p=new T.Path();for(let i=0;i<arr.length;i+=2)if(i===0)p.moveTo(arr[i],arr[i+1]);else p.lineTo(arr[i],arr[i+1]);p.closePath();return p;};
 const shapes=BRAKE_GLYPHS.map(([outer,holes])=>{
  const s=new T.Shape();for(let i=0;i<outer.length;i+=2)if(i===0)s.moveTo(outer[i],outer[i+1]);else s.lineTo(outer[i],outer[i+1]);s.closePath();
  for(const h of holes)s.holes.push(toPath(h));return s;
 });
 const bGeo=new T.ShapeGeometry(shapes);
 const bMat=accelInkMat||new T.MeshStandardMaterial({color:0x0c0e13,roughness:.79,envMapIntensity:.39});
 const bMesh=new T.Mesh(bGeo,bMat);bMesh.position.set(-1.0,103.5,11.11);bMesh.castShadow=false;bMesh.receiveShadow=true;
 if(accelInkMat)bMesh.userData.sharedCAD=true;
 face.add(bMesh);
 shade(face);
 face.traverse(o=>{if(o.isMesh)o.raycast=T.Mesh.prototype.raycast;});
 analogBrakeGroup=clone;analogPlate=plate;analogLink=link;
 G.limit.add(clone);return true;
}
window._evSetBrakeType=kind=>{
 if(typeof G==='undefined'||!G?.limit)return;
 const isAn=kind==='analog';
 if(isAn){
  if(!G.foot||origLimitChildren)return;
  if(!analogBrakeGroup&&!makeAnalog())return;
  makeAnalogWiring();shade(analogWiringGroup);
  restoreHits();
  origLimitChildren=G.limit.children.filter(o=>o!==analogBrakeGroup).map(o=>[o,o.visible]);
  for(const [o] of origLimitChildren){o.visible=false;muteHits(o);}
  origLimitFlex=hideLimitWires();
  analogBrakeGroup.visible=true;
  if(analogWiringGroup)analogWiringGroup.visible=true;
  G.analogBrakePedal=analogPlate;G.analogBrakeLink=analogLink;
 }else{
  delete G.analogBrakePedal;delete G.analogBrakeLink;
  if(!origLimitChildren)return;
  restoreHits();
  for(const [o,visible] of origLimitChildren)o.visible=visible;
  origLimitChildren=null;
  restoreLimitWires();
  analogBrakeGroup.visible=false;muteHits(analogBrakeGroup);
  if(analogWiringGroup)analogWiringGroup.visible=false;
 }
 if(typeof window._evSyncBrakeLabels==='function')window._evSyncBrakeLabels(isAn);
 G.limit.updateWorldMatrix(true,true);
 refreshHardware();
};
// ---- Blocking Diode (D1 / v1) Installed vs Removed (10 AWG Red Direct Bypass Jumpers) ----
let diodeBypassGroup=null,origDiodeHidden=null,diodeRuns=null;
function makeDiodeBypass(){
 if(diodeBypassGroup||typeof scene==='undefined'||!scene)return diodeBypassGroup;
 const g=group(scene);g.name='diodeBypassJumpers';
 const {tube}=kit();
 // Match the live 10 AWG silicone.red CAD material (radius 2.50 mm) so the bypass jumpers
 // blend seamlessly with the preserved real CAD ring lugs, copper crimps, and black heat-shrink tubes.
 const cadRed=G?.wire26?.children?.find(m=>m.userData?.mat==='silicone.red')?.material;
 const redSil=cadRed||new T.MeshStandardMaterial({color:0xae2118,roughness:.66,roughnessMap:typeof satin!=='undefined'?satin:null});
 // Two 10 AWG (r=2.50 mm) red silicone jumpers emerging coaxially from the preserved TB1 (+)
 // heat-shrink mouths (20,-59.5,19.49) & (48.5,-59.5,19.49) and entering coaxially into the
 // preserved CB1 (1, 3) heat-shrink mouths (25,-192.28,41.44) & (43,-192.28,41.44).
 const runs=[
  [[20.0,-54.0,19.49],[20.0,-61.0,19.49],[20.5,-82.0,17.6],[22.2,-125.0,16.5],[24.4,-168.0,31.5],[25.0,-190.5,41.44],[25.0,-197.0,41.44]],
  [[48.5,-54.0,19.49],[48.5,-61.0,19.49],[48.0,-82.0,17.6],[46.0,-125.0,16.5],[43.6,-168.0,31.5],[43.0,-190.5,41.44],[43.0,-197.0,41.44]]
 ];
 diodeRuns=runs.map((pts,j)=>({mesh:tube(g,redSil,pts,64,2.50,20),tags:j?['wire31','wire32']:['wire26','wire27']}));
 shade(g);g.updateMatrixWorld(true);
 diodeBypassGroup=g;return g;
}
// Each jumper takes the place of the two leads of one pole, so its ends go wherever their TB1 and breaker lugs go.
function followDiodeBypass(){
 if(!diodeBypassGroup?.visible||!diodeRuns)return;
 let moved=false;
 for(const run of diodeRuns){
  const ends=run.tags.map((tag,k)=>{
   const t=terminals.find(u=>!u.diodeOnly&&!u.group&&u.refs.length===1&&u.refs[0].tag===tag&&(k?u.refs[0].p[1]>=185:u.refs[0].p[1]<=65));
   if(!t)return null;
   const d=leadDisplay(t),off=d.offset.clone(),m=metaOf(t);
   // The upper of two stacked lugs has its neck bent up, sleeve and lead with it.
   if(!isOpen(t)){const st=stackOf(t,target(t));if(st.flip)off.z+=neckBend(t,target(t),st)?.dz||0}
   return {off,q:d.q,pivot:leadBase(t.refs[0].p)}
  });
  const geo=run.mesh.geometry,attr=geo.attributes.position,rest=geo.userData.rest??=attr.array.slice(),a=attr.array;
  const sig=ends.map(e=>e?[e.off.x,e.off.y,e.off.z,e.q.x,e.q.y,e.q.z].map(n=>n.toFixed(2)).join():'').join('|');
  if(sig===(run.sig??='0.00,0.00,0.00,0.00,0.00,0.00|0.00,0.00,0.00,0.00,0.00,0.00'))continue;
  run.sig=sig;moved=true;
  const around=geo.parameters.radialSegments+1,rings=geo.parameters.tubularSegments,len=geo.parameters.path.getLength(),v=V(),u=V(),out=V();
  for(let i=0;i<attr.count;i++){
   v.fromArray(rest,3*i);out.copy(v);
   const along=Math.floor(i/around)/rings*len;
   ends.forEach((e,k)=>{
    if(!e)return;
    const w=1-smooth(((k?len-along:along)-10)/(len-20));
    u.copy(v).sub(e.pivot).applyQuaternion(e.q).add(e.pivot).add(e.off);
    out.addScaledVector(u.sub(v),w)
   });
   out.toArray(a,3*i)
  }
  attr.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere()
 }
 if(moved){dirty=true;renderer.shadowMap.needsUpdate=true}
}
window._evFollowDiodeBypass=followDiodeBypass;
function hideDiodeWiresAndLugs(){
 const saved=[],v=new T.Vector3();
 for(const name of ['wire26','wire27','wire31','wire32']){
  const host=G[name];if(!host)continue;
  for(const m of host.children){
   const keepEnds=/^(lug|copper|shrink\.black)$/.test(m.userData?.mat||''),srcPos=m.geometry?.attributes?.position;
   if(!m.userData?.pool||!srcPos){
    if(!keepEnds){saved.push([m,m.visible]);m.visible=false;}
    continue;
   }
   // Which vertices belong to the diode side is read from where they were built, not from where a lug is now.
   const built=m.userData.rest||srcPos.array,hidden=[];
   m.updateWorldMatrix(true,false);
   for(let i=0;i<srcPos.count;i++){
    if(keepEnds){
     // Preserve real CAD TB1(+) terminals (y >= -65) and CB1(1,3) terminals (y <= -185);
     // hide only the D1-side lugs, copper crimp barrels, and heat-shrink tubes in between.
     v.fromArray(built,3*i).applyMatrix4(m.matrixWorld);
     if(v.y>=-65||v.y<=-185)continue;
    }
    hidden.push(i);
   }
   if(!hidden.length)continue;
   m.userData.hidden=hidden;copyWire(m);saved.push([m]);
  }
 }
 // Safety cleanup for any stray non-pooled D1-footprint lug/sleeve vertices (x=15..53, y=-146..-104)
 if(typeof scene!=='undefined'&&scene){
  const done=new Set();
  scene.traverse(o=>{
   if(!o.isMesh||done.has(o)||o.userData.pool||o.geometry?.userData.items)return;
   let p=o;while(p){if(p===diodeBypassGroup||p===G.v1)return;p=p.parent;}
   const mat=o.userData?.mat||'';
   if(!/^(lug|vinyl\.|shrink\.|silicone\.red|copper)/.test(mat))return;
   const attr=o.geometry?.attributes?.position;if(!attr)return;
   o.updateWorldMatrix(true,false);const mw=o.matrixWorld;
   const touched=[];
   for(let i=0;i<attr.count;i++){
    v.fromBufferAttribute(attr,i).applyMatrix4(mw);
    if(v.x>15&&v.x<53&&v.y>-146&&v.y<-104&&v.z>7&&v.z<22)touched.push(i);
   }
   if(!touched.length)return;
   done.add(o);
   const arr=attr.array,backup=new Float32Array(touched.length*3);
   touched.forEach((i,j)=>{backup.set(arr.subarray(3*i,3*i+3),3*j);arr.set([0,0,-9999],3*i)});
   attr.needsUpdate=true;saved.push([attr,backup,touched]);
  });
 }
 return saved;
}
function restoreDiodeWiresAndLugs(){
 for(const [obj,value,indices] of origDiodeHidden||[]){
  if(indices!==undefined){
   indices.forEach((i,j)=>obj.array.set(value.subarray(3*j,3*j+3),3*i));obj.needsUpdate=true;
  }else if(value!==undefined)obj.visible=value;
  else{delete obj.userData.hidden;copyWire(obj)}
 }
 origDiodeHidden=null;
}
window._evSetDiodeInstalled=installed=>{
 const on=installed!==false;
 if(typeof G==='undefined'||!G)return;
 if(!on){
  if(origDiodeHidden)return;
  makeDiodeBypass();
  if(G.v1)G.v1.visible=false;
  origDiodeHidden=hideDiodeWiresAndLugs();
  if(diodeBypassGroup)diodeBypassGroup.visible=true;
  followDiodeBypass();
 }else{
  if(!origDiodeHidden)return;
  if(G.v1)G.v1.visible=true;
  restoreDiodeWiresAndLugs();
  if(diodeBypassGroup)diodeBypassGroup.visible=false;
 }
 if(typeof place==='function')place();
 refreshHardware();
};
window._evSyncDiodeState=()=>{
 const on=typeof ev==='object'&&ev?.specs?ev.specs.diodeInstalled!==false:true;
 window._evSetDiodeInstalled(on);
 if(typeof update==='function')update();
};
function tightenBoxGlands(){
 if(typeof G==='undefined'||!G)return;
 for(const key of Object.keys(G)){
  if(!/^box\d$/.test(key))continue;
  const grp=G[key];
  const ng=grp.children.find(o=>o.isMesh&&o.userData?.mat==='nylon.grey'&&o.geometry?.index);
  if(!ng)continue;
  const pos=ng.geometry.attributes.position,idx=ng.geometry.index.array;
  const vMap=new Map(),qid=new Int32Array(pos.count);let uniq=0;
  for(let i=0;i<pos.count;i++){
   const k=Math.round(pos.getX(i)*100)+','+Math.round(pos.getY(i)*100)+','+Math.round(pos.getZ(i)*100);
   let id=vMap.get(k);if(id===undefined){id=uniq++;vMap.set(k,id);}qid[i]=id;
  }
  const adj=Array.from({length:uniq},()=>[]);
  for(let i=0;i<idx.length;i+=3){
   const a=qid[idx[i]],b=qid[idx[i+1]],c=qid[idx[i+2]];
   adj[a].push(b,c);adj[b].push(a,c);adj[c].push(a,b);
  }
  const compOf=new Int32Array(uniq).fill(-1);let cid=0;
  for(let i=0;i<uniq;i++){
   if(compOf[i]!==-1)continue;
   const st=[i];compOf[i]=cid;
   while(st.length){const u=st.pop();for(const w of adj[u])if(compOf[w]===-1){compOf[w]=cid;st.push(w);}}
   cid++;
  }
  const ranges=Array.from({length:cid},(_,id)=>({id,lo:1e9,hi:-1e9,n:0}));
  for(let i=0;i<pos.count;i++){const r=ranges[compOf[qid[i]]],y=pos.getY(i);if(y<r.lo)r.lo=y;if(y>r.hi)r.hi=y;r.n++;}
  // Ribbed dome nut has the highest +Y and ~4300 verts; hex flange sits just below it (~630 verts)
  const nut=ranges.reduce((a,b)=>b.hi>a.hi?b:a);
  const flange=ranges.filter(r=>r.id!==nut.id&&r.hi<nut.lo-0.5&&r.hi>nut.lo-8&&r.n>=300&&r.n<=1400).sort((a,b)=>b.hi-a.hi)[0];
  if(!nut||!flange)continue;
  const dy=(flange.hi+0.28)-nut.lo;
  if(dy>=-0.2)continue;
  for(let i=0;i<pos.count;i++)if(compOf[qid[i]]===nut.id)pos.setY(i,pos.getY(i)+dy);
  pos.needsUpdate=true;ng.geometry.computeBoundingBox();ng.geometry.computeBoundingSphere();
  // Shift the inner compression rubber sleeve inside the dome nut along with it (keep box-wall O-ring seated)
  for(const bt of grp.children){
   if(!bt.isMesh||bt.userData?.mat!=='boot')continue;
   bt.geometry.computeBoundingBox();
   const bb=bt.geometry.boundingBox;
   if(!bb||bb.max.y<flange.hi+5||bb.min.y>flange.hi)continue;
   const bp=bt.geometry.attributes.position;
   for(let i=0;i<bp.count;i++)if(bp.getY(i)>flange.hi+2)bp.setY(i,bp.getY(i)+dy);
   bp.needsUpdate=true;bt.geometry.computeBoundingBox();bt.geometry.computeBoundingSphere();
  }
 }
}
function recessShaftKeyway(){
 // Real DIN 6885-B/C open-front milled keyway on Ø19 mm BLDC motor shaft (b=6 mm, t1=3.5 mm, open front face + rear end-mill radius)
 if(typeof G==='undefined'||!G?.shaft)return;
 const shaft=G.shaft;
 const origSteel=shaft.children.find(m=>m.isMesh&&m.userData?.mat==='turned.steel');
 if(!origSteel||shaft.getObjectByName('shaftKeywayGroove'))return;
 for(const m of shaft.children)if(m.isMesh&&m.userData?.mat==='brushed.al'){m.visible=false;m.castShadow=false;}
 const ox=-origSteel.position.x,oy=-origSteel.position.y,oz=-origSteel.position.z;
 const R=9.50,Rf=8.90,yCh=0.60,L=45.0,hw=3.0,yC2=34.0,yB=yC2+hw,zFloor=R-3.50,N=64,nArc=56,NS=64;
 const thE=Math.asin(hw/R),thF=Math.asin(hw/Rf),zCyl=x=>Math.sqrt(Math.max(0,R*R-x*x)),zFrontEdge=Math.sqrt(Math.max(0,Rf*Rf-hw*hw));
 const makeBuf=(P,I,U)=>{
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  if(U)g.setAttribute('uv',new T.Float32BufferAttribute(U,2));
  g.setIndex(I);
  if(typeof creaseNormals!=='function'){g.computeVertexNormals();return g;}
  // creaseNormals() reorders vertices without their uv: take only its normals, one vertex per corner.
  const c=g.clone();creaseNormals(c,38);
  const out=g.toNonIndexed(),ci=c.index.array,cn=c.attributes.normal,n=new Float32Array(ci.length*3);
  for(let k=0;k<ci.length;k++){n[k*3]=cn.getX(ci[k]);n[k*3+1]=cn.getY(ci[k]);n[k*3+2]=cn.getZ(ci[k]);}
  out.setAttribute('normal',new T.BufferAttribute(n,3));
  g.dispose();c.dispose();return out;
 };
 const P=[],I=[],U=[];
 const pt=(x,y,z,u,v)=>{
  const k=P.length/3;P.push(ox+x,oy+y,oz+z);
  if(u===undefined){u=Math.atan2(x,z)/(Math.PI*2)+0.5;v=y/16;}
  U.push(v*16/72,u);return k;
 };
 const quad=(a,b,c,d)=>{I.push(a,b,c,a,c,d);};
 const ring=(r,y,n=N)=>{const out=[];for(let i=0;i<=n;i++){const f=i/n,a=f*Math.PI*2;out.push(pt(r*Math.sin(a),y,r*Math.cos(a),f,y/16));}return out;};
 const strip=(r0,r1)=>{for(let i=0;i<r0.length-1;i++)quad(r0[i],r0[i+1],r1[i+1],r1[i]);};
 // 1) Small centre hole with chamfer (r=1.60 -> 1.10), sized after the dot seen in the bench video
 const bEnd=ring(0.01,3.0),bIn=ring(1.10,3.0),bCh=ring(1.10,0.5),bOut=ring(1.60,0.0);strip(bEnd,bIn);
 strip(bIn,bCh);strip(bCh,bOut);
 // 2) Notched front shaft face at y=0 (exact circle r=Rf with open 6x3.5 mm keyway notch at +Z and center bore hole r=3.10)
 // Cut into thin radial sectors so the turning marks stay circular. The keyway takes the top of each sector
 // inside its corner angle; between the chamfer circle and that corner a small sliver remains outside the wall.
 const aC=Math.atan2(hw,zFloor),stops=[];
 for(let i=0;i<=144;i++)stops.push(-Math.PI+i/144*Math.PI*2);
 stops.push(-aC,-thF,thF,aC);stops.sort((a,b)=>a-b);
 const fpt=(a,r)=>pt(r*Math.sin(a),0,r*Math.cos(a),a/(Math.PI*2),r/16);
 const sector=(a0,a1,r00,r01,r10,r11)=>quad(fpt(a0,r00),fpt(a1,r01),fpt(a1,r11),fpt(a0,r10));
 for(let i=0;i<stops.length-1;i++){
  const a0=stops[i],a1=stops[i+1],m=Math.abs(a0+a1)/2;
  if(a1-a0<1e-6)continue;
  const floor=a=>m<aC?zFloor/Math.cos(a):Rf;
  sector(a0,a1,1.60,1.60,floor(a0),floor(a1));
  if(m>thF&&m<aC)sector(a0,a1,hw/Math.abs(Math.sin(a0)),hw/Math.abs(Math.sin(a1)),Rf,Rf);
 }
 // 3) Front outer chamfer (y=0..yCh) and slotted outer barrel (y=yCh..yB), both open across the top keyway
 const arcPts=(r,th,y)=>{const out=[];for(let i=0;i<=nArc;i++){const f=i/nArc,a=th+f*(Math.PI*2-2*th);out.push(pt(r*Math.sin(a),y,r*Math.cos(a),a/(Math.PI*2),y/16));}return out;};
 const rF0=arcPts(Rf,thF,0),rF1=arcPts(R,thE,yCh),rB1=arcPts(R,thE,yB);
 strip(rF0,rF1);strip(rF1,rB1);
 // 4) Rear cylindrical shoulder bridging rear semicircular end-mill rim (yC2..yB) to full ring at y=yB
 for(let i=0;i<NS;i++){
  const a0=Math.PI-i/NS*Math.PI,a1=Math.PI-(i+1)/NS*Math.PI;
  const x0=hw*Math.cos(a0),x1=hw*Math.cos(a1),z0=zCyl(x0),z1=zCyl(x1);
  const yr0=yC2+hw*Math.sin(a0),yr1=yC2+hw*Math.sin(a1);
  quad(pt(x0,yr0,z0),pt(x1,yr1,z1),pt(x1,yB,z1),pt(x0,yB,z0));
 }
 // 5) Rear unslotted shaft collar into motor housing (y=yB..L) with real machined relief groove near root (y=38.8..39.7)
 const rB=ring(R,yB),rG0=ring(R,38.8),rG1=ring(R-0.32,39.0),rG2=ring(R-0.32,39.5),rG3=ring(R,39.7),rEnd=ring(R,L);
 strip(rB,rG0);strip(rG0,rG1);strip(rG1,rG2);strip(rG2,rG3);strip(rG3,rEnd);
 const outerGeo=makeBuf(P,I,U);
 origSteel.geometry.dispose();origSteel.geometry=outerGeo;

 // --- Procedural real-metal texture suite matched to actual BLDC motor hardware ---
 const _h2=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453123;return n-Math.floor(n);};
 const _makeTex=(cv,srgb=false)=>{
  const tx=new T.CanvasTexture(cv);
  tx.wrapS=tx.wrapT=T.RepeatWrapping;
  tx.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;
  tx.anisotropy=8;tx.needsUpdate=true;return tx;
 };

 // (a) The shaft keeps the app's hairline stainless; this grain map serves the keyseat and fins
 // Shaft barrel and end: very fine, faint ground hairline (V goes round, so it reads as turning marks).
 {
  const W=2048,H=512,col=document.createElement('canvas'),pk=document.createElement('canvas');
  col.width=pk.width=W;col.height=pk.height=H;
  const cx=col.getContext('2d'),px=pk.getContext('2d'),ci=cx.createImageData(W,H),pi=px.createImageData(W,H);
  const smooth=(x,y,step,seed)=>{const f=y/step,i=Math.floor(f),t=f-i,n=H/step;return _h2(x,(i%n)+seed)*(1-t)+_h2(x,((i+1)%n)+seed)*t-0.5;};
  for(let x=0;x<W;x++)for(let y=0;y<H;y++){
   const v=smooth(x,y,64,3)*0.9+smooth(x>>1,y,128,17)*0.6+smooth(x>>3,y,256,41)*0.35+(_h2(x,y)-0.5)*0.18,k=(y*W+x)*4;
   const c=Math.round(238+v*7.5);ci.data[k]=ci.data[k+1]=ci.data[k+2]=c;ci.data[k+3]=255;
   pi.data[k]=128+v*40;pi.data[k+1]=Math.round(60+v*15);pi.data[k+3]=255;
  }
  cx.putImageData(ci,0,0);px.putImageData(pi,0,0);
  const colTex=_makeTex(col,true),pkTex=_makeTex(pk,false);colTex.anisotropy=pkTex.anisotropy=16;colTex.repeat.set(1.9,1);pkTex.repeat.set(1.9,1);
  const shaftMat=new T.MeshPhysicalMaterial({color:0xabaaa7,metalness:0.98,roughness:1,map:colTex,roughnessMap:pkTex,
   bumpMap:pkTex,bumpScale:0.012,anisotropy:0.38,envMapIntensity:1.55});
  shaftMat.userData.alloy=0.96;
  origSteel.material=shaftMat;
  if(typeof catalog!=='undefined'&&Array.isArray(catalog)){
   const ce=catalog.find(c=>c[0]===origSteel);
   if(ce){ce[1]=shaftMat;if(ce[2]){ce[2]=ce[2].clone();ce[2].color.setHex(0xabaaa7);ce[2].roughness=0.24;}}
  }
  // The collar where the shaft leaves the flange is the same stainless: split it off the motor's steel mesh.
  const v=new T.Vector3();
  for(const m of [...(G.motor?.children||[])]){
   if(!m.isMesh||m.userData?.mat!=='turned.steel')continue;
   m.updateWorldMatrix(true,false);
   const src=m.geometry,pos=src.attributes.position,nor=src.attributes.normal,ix=src.index?src.index.array:null;
   const n=ix?ix.length:pos.count,keep=[],cp=[],cn=[],cu=[];
   for(let t=0;t<n;t+=3){
    const tri=[0,1,2].map(k=>ix?ix[t+k]:t+k),w=tri.map(i=>v.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld).clone());
    if(!w.every(q=>q.y<-1095&&Math.hypot(q.x-547.3,q.z-52)<11.6)){keep.push(...tri);continue;}
    const turn=w.map(q=>Math.atan2(q.x-547.3,q.z-52)/(Math.PI*2)),top=Math.max(...turn);
    tri.forEach((i,k)=>{cp.push(pos.getX(i),pos.getY(i),pos.getZ(i));cn.push(nor.getX(i),nor.getY(i),nor.getZ(i));
     cu.push(w[k].y/72,top-turn[k]>0.5?turn[k]+1:turn[k]);});
   }
   if(!cp.length)continue;
   const rest=src.clone();rest.setIndex(keep);m.geometry=rest;
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(cp,3));g.setAttribute('normal',new T.Float32BufferAttribute(cn,3));g.setAttribute('uv',new T.Float32BufferAttribute(cu,2));
   const collar=new T.Mesh(g,shaftMat);collar.name='shaftCollar';
   collar.position.copy(m.position);collar.quaternion.copy(m.quaternion);collar.scale.copy(m.scale);
   collar.receiveShadow=true;collar.userData.mat='turned.steel';G.motor.add(collar);
   if(typeof catalog!=='undefined'&&Array.isArray(catalog)){
    const ce=catalog.find(c=>c[0]===m);
    if(ce){const lo=ce[2]?ce[2].clone():ce[2];if(lo){lo.color.setHex(0xabaaa7);lo.roughness=0.24;}catalog.push([collar,shaftMat,lo]);}
   }
  }
 }
 const stPckC=document.createElement('canvas');
 stPckC.width=stPckC.height=512;
 const stPC=stPckC.getContext('2d');
 const stPI=stPC.createImageData(512,512);
 const stRow=new Float32Array(512),stBand=new Float32Array(512);
 for(let y=0;y<512;y++){
  // Multi-pitch circumferential centerless-grinding rings + subtle machining chatter bands
  stRow[y]=(_h2(y,13)-0.5)*0.52+(_h2(y>>1,47)-0.5)*0.36+Math.sin(y*0.85)*0.16+Math.sin(y*2.3+1.1)*0.12;
  stBand[y]=Math.sin(y*0.075+0.4)*0.45+Math.sin(y*0.19+2.1)*0.25;
 }
 for(let y=0;y<512;y++){
  const rLine=stRow[y],rBand=stBand[y];
  for(let x=0;x<512;x++){
   const k=(y*512+x)*4;
   // Subtle circumferential variation (grinding stone grit runout around circumference)
   const arc=(_h2((x>>3),y*7+3)-0.5)*0.22+(_h2(x,y)-0.5)*0.08;
   const h=rLine*0.85+arc*0.45;
   // R = bump height, G = roughness (0.15..0.30 range -> 38..78 normalized via roughness=1.0)
   stPI.data[k]=Math.max(0,Math.min(255,Math.round(128+h*96)));
   stPI.data[k+1]=Math.max(58,Math.min(125,Math.round(58-h*22+rBand*10)));
   stPI.data[k+2]=0;stPI.data[k+3]=255;
  }
 }
 stPC.putImageData(stPI,0,0);
 const stPckTex=_makeTex(stPckC,false);

 // (b) Motor front aluminum faceplate = CNC lathe-faced bright aluminum with concentric circular tool marks & true radial anisotropic sheen
 if(G.motor){
  const faces=G.motor.children.filter(m=>m.isMesh&&m.userData?.mat==='brushed.al');
  if(faces.length){
   const S=1024;
   const alColC=document.createElement('canvas'),alPckC=document.createElement('canvas'),alAniC=document.createElement('canvas');
   alColC.width=alPckC.width=alAniC.width=S;alColC.height=alPckC.height=alAniC.height=S;
   const aCC=alColC.getContext('2d'),aPC=alPckC.getContext('2d'),aAC=alAniC.getContext('2d');
   const aCI=aCC.createImageData(S,S),aPI=aPC.createImageData(S,S),aAI=aAC.createImageData(S,S);
   // Precompute radial lathe toolpath ring profile (fine concentric CNC facing grooves ~0.25-0.55 mm pitch)
   const radProf=new Float32Array(768);
   for(let r=0;r<768;r++){
    radProf[r]=(_h2(r,19)-0.5)*0.58+(_h2(r>>1,73)-0.5)*0.34+Math.sin(r*1.55)*0.26+Math.sin(r*0.48+0.7)*0.18;
   }
   for(let y=0;y<S;y++){
    const dy=y-S*0.5;
    for(let x=0;x<S;x++){
     const dx=x-S*0.5,rad=Math.hypot(dx,dy),ri=Math.min(767,rad|0),rf=rad-ri;
     const ring=radProf[ri]*(1-rf)+radProf[Math.min(767,ri+1)]*rf;
     const ang=Math.atan2(dy,dx);
     // Subtle CNC facing radial sheen modulation + fine aluminum grain
     const radialSheen=Math.cos(ang*2-0.75)*0.12+Math.cos(ang*4+0.4)*0.05;
     const fineGrain=(_h2(x*3,y*3)-0.5)*0.12+(_h2(Math.round(ang*96),ri>>1)-0.5)*0.16;
     const h=ring*0.88+fineGrain*0.45;
     const k=(y*S+x)*4;
     const val=Math.max(214,Math.min(255,Math.round(239+h*9+radialSheen*9)));
     aCI.data[k]=val-1;aCI.data[k+1]=val;aCI.data[k+2]=Math.min(255,val+2);aCI.data[k+3]=255;
     // R = concentric tool groove bump, G = roughness (~0.25..0.39 -> 64..100)
     aPI.data[k]=Math.max(0,Math.min(255,Math.round(128+h*102)));
     aPI.data[k+1]=Math.max(104,Math.min(160,Math.round(130-h*16-radialSheen*12)));
     aPI.data[k+2]=0;aPI.data[k+3]=255;
     // Anisotropy tangent map: circular tangent (-sin a, cos a) encoded in R,G [0..255], B = strength
     const tx=rad>0.5?-dy/rad:1,ty=rad>0.5?dx/rad:0;
     aAI.data[k]=Math.round((tx*0.5+0.5)*255);
     aAI.data[k+1]=Math.round((ty*0.5+0.5)*255);
     aAI.data[k+2]=228;aAI.data[k+3]=255;
    }
   }
   aCC.putImageData(aCI,0,0);aPC.putImageData(aPI,0,0);aAC.putImageData(aAI,0,0);
   const alColTex=_makeTex(alColC,true),alPckTex=_makeTex(alPckC,false),alAniTex=_makeTex(alAniC,false);
   alColTex.wrapS=alColTex.wrapT=alPckTex.wrapS=alPckTex.wrapT=alAniTex.wrapS=alAniTex.wrapT=T.ClampToEdgeWrapping;
   const faceMat=new T.MeshPhysicalMaterial({
    color:0xd6dbdf,metalness:0.76,roughness:0.92,
    roughnessMap:alPckTex,bumpMap:alPckTex,bumpScale:0.018,
    anisotropy:0.14,anisotropyMap:alAniTex,envMapIntensity:0.95
   });
   faceMat.userData.alloy=0.88;
   for(const face of faces){
    const fg=face.geometry;if(!fg)continue;
    fg.computeBoundingBox();
    const fbb=fg.boundingBox,cx=(fbb.min.x+fbb.max.x)*0.5,cz=(fbb.min.z+fbb.max.z)*0.5;
    const span=Math.max(fbb.max.x-fbb.min.x,fbb.max.z-fbb.min.z,128);
    const fp=fg.attributes.position,fuv=new Float32Array(fp.count*2);
    for(let i=0;i<fp.count;i++){
     fuv[i*2]=(fp.getX(i)-cx)/span+0.5;
     fuv[i*2+1]=(fp.getZ(i)-cz)/span+0.5;
    }
    fg.setAttribute('uv',new T.BufferAttribute(fuv,2));
    face.material=faceMat;
    if(typeof catalog!=='undefined'&&Array.isArray(catalog)){
     const fe=catalog.find(c=>c[0]===face);
     if(fe){fe[1]=faceMat;if(fe[2]){fe[2]=fe[2].clone();fe[2].color.setHex(0xdbe0e5);fe[2].roughness=0.34;}}
    }
   }
  }

  // (c) Motor black powder-coated crinkle cast flange collar & rear casting (matches textured cast black rim in real photo)
  const castMeshes=G.motor.children.filter(m=>m.isMesh&&m.userData?.mat==='paintFe');
  if(castMeshes.length){
   const crColC=document.createElement('canvas'),crPckC=document.createElement('canvas');
   crColC.width=crPckC.width=512;crColC.height=crPckC.height=512;
   const cCC=crColC.getContext('2d'),cPC=crPckC.getContext('2d');
   const cCI=cCC.createImageData(512,512),cPI=cPC.createImageData(512,512);
   for(let y=0;y<512;y++){
    for(let x=0;x<512;x++){
     const k=(y*512+x)*4;
     // Multi-scale sandblasted crinkle powder-coat grain + subtle metallic micro-flake sparkle
     const g1=_h2(x>>1,y>>1)-0.5,g2=_h2(x>>2,y>>2)-0.5,g3=_h2(x,y)-0.5;
     const crinkle=g2*0.48+g1*0.36+g3*0.24;
     const flake=_h2(x+17,y+43)>0.93?0.36:0;
     const v=Math.max(16,Math.min(92,Math.round(36+crinkle*20+flake*42)));
     cCI.data[k]=v;cCI.data[k+1]=v+1;cCI.data[k+2]=v+3;cCI.data[k+3]=255;
     cPI.data[k]=Math.max(0,Math.min(255,Math.round(128+crinkle*155+flake*44)));
     cPI.data[k+1]=Math.max(82,Math.min(205,Math.round(148-crinkle*38-flake*72)));
     cPI.data[k+2]=0;cPI.data[k+3]=255;
    }
   }
   cCC.putImageData(cCI,0,0);cPC.putImageData(cPI,0,0);
   const crColTex=_makeTex(crColC,true),crPckTex=_makeTex(crPckC,false);
   const castMat=new T.MeshStandardMaterial({
    color:0xffffff,metalness:0.34,roughness:0.86,
    map:crColTex,roughnessMap:crPckTex,bumpMap:crPckTex,bumpScale:0.75,envMapIntensity:1.05
   });
   for(const castMesh of castMeshes){
    const cg=castMesh.geometry,cp=cg?.attributes?.position,cn=cg?.attributes?.normal;
    if(cp&&cn){
     const cuv=new Float32Array(cp.count*2);
     for(let i=0;i<cp.count;i++){
      const ax=Math.abs(cn.getX(i)),ay=Math.abs(cn.getY(i)),az=Math.abs(cn.getZ(i));
      const x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i);
      if(ay>=ax&&ay>=az){cuv[i*2]=x/14;cuv[i*2+1]=z/14;}
      else if(ax>=az){cuv[i*2]=y/14;cuv[i*2+1]=z/14;}
      else{cuv[i*2]=x/14;cuv[i*2+1]=y/14;}
     }
     cg.setAttribute('uv',new T.BufferAttribute(cuv,2));
    }
    castMesh.material=castMat;
    if(typeof catalog!=='undefined'&&Array.isArray(catalog)){
     const ce=catalog.find(c=>c[0]===castMesh);
     if(ce){ce[1]=castMat;if(ce[2]){ce[2]=ce[2].clone();ce[2].color.setHex(0x202328);ce[2].roughness=0.62;}}
    }
   }
  }

  // (d) Motor extruded black anodized finned stator body (crisp axial brushed satin-black metal)
  const finMeshes=G.motor.children.filter(m=>m.isMesh&&m.userData?.mat==='anodized.al');
  if(finMeshes.length){
   const finMat=new T.MeshPhysicalMaterial({
    color:0x383e46,metalness:0.91,roughness:0.84,
    roughnessMap:stPckTex,bumpMap:stPckTex,bumpScale:0.08,
    anisotropy:0.45,anisotropyRotation:Math.PI*0.5,envMapIntensity:1.28
   });
   finMat.userData.alloy=0.91;
   for(const finMesh of finMeshes){
    const eg=finMesh.geometry,ep=eg?.attributes?.position,en=eg?.attributes?.normal;
    if(ep&&en){
     const euv=new Float32Array(ep.count*2);
     for(let i=0;i<ep.count;i++){
      const ax=Math.abs(en.getX(i)),az=Math.abs(en.getZ(i));
      euv[i*2]=ep.getY(i)/44;
      euv[i*2+1]=(ax>=az?ep.getZ(i):ep.getX(i))/22;
     }
     eg.setAttribute('uv',new T.BufferAttribute(euv,2));
    }
    finMesh.material=finMat;
    if(typeof catalog!=='undefined'&&Array.isArray(catalog)){
     const ae=catalog.find(c=>c[0]===finMesh);
     if(ae){ae[1]=finMat;if(ae[2]){ae[2]=ae[2].clone();ae[2].color.setHex(0x363b42);ae[2].roughness=0.38;}}
    }
   }
  }
 }

 // 6) Open-front CNC-milled keyway interior (vertical side walls + rear semicircular end-mill pocket + flat floor)
 // An end-milled keyseat: cutter arcs on the floor, a darker matte wall, a bright broken edge.
 const path=[[hw,0,zFrontEdge],[hw,yCh,zCyl(hw)]];
 for(let i=0;i<=NS;i++){const a=i/NS*Math.PI;const x=hw*Math.cos(a),y=yC2+hw*Math.sin(a);path.push([x,y,zCyl(x)]);}
 path.push([-hw,yCh,zCyl(-hw)],[-hw,0,zFrontEdge]);
 const LEN=yC2+hw;
 const part=()=>{const P=[],I=[],U=[];return{P,I,U,v(x,y,z,u,w){const k=P.length/3;P.push(ox+x,oy+y,oz+z);U.push(u,w);return k;}};};
 const wall=part(),floor=part(),lip=part();
 const wf=[],wr=[];
 for(const [x,y,zr] of path){wf.push(wall.v(x,y,zFloor,y/LEN,0));wr.push(wall.v(x,y,zr,y/LEN,(zr-zFloor)/6));}
 for(let i=0;i<path.length-1;i++)wall.I.push(wf[i],wr[i],wr[i+1],wf[i],wr[i+1],wf[i+1]);
 const fu=(x,y)=>floor.v(x,y,zFloor,y/LEN,(x+hw)/(2*hw));
 const rim=path.map(([x,y])=>fu(x,y)),mid=fu(0,yC2*0.5);
 for(let i=0;i<rim.length;i++)floor.I.push(mid,rim[i],rim[(i+1)%rim.length]);
 // 0.22 mm deburred edge lying on the barrel around the mouth of the slot
 const edge=path.map(([x,y,zr],i)=>{
  const c=y>yC2?[x/hw,(y-yC2)/hw]:[Math.sign(x),0];
  const X=x+c[0]*0.14,Y=y+c[1]*0.14,r=Math.hypot(x,zr)+0.012;
  return[lip.v(x,y,zr+0.012,0,0),lip.v(X,Y,Math.sqrt(Math.max(0,r*r-X*X)),1,0)];
 });
 for(let i=1;i<edge.length-2;i++){const [a,b]=edge[i],[c,d]=edge[i+1];lip.I.push(a,b,d,a,d,c);}
 const W=2048,H=320,cv=document.createElement('canvas'),rv=document.createElement('canvas');
 cv.width=rv.width=W;cv.height=rv.height=H;
 const g=cv.getContext('2d'),q=rv.getContext('2d');
 const band=g.createLinearGradient(0,0,0,H);
 for(const [at,c] of [[0,'#96989a'],[0.14,'#c6c7c7'],[0.46,'#cfd0cf'],[0.63,'#e9eae9'],[0.7,'#e9eae9'],[0.82,'#c9cacb'],[1,'#96989a']])band.addColorStop(at,c);
 g.fillStyle=band;g.fillRect(0,0,W,H);q.fillStyle='rgb(128,44,0)';q.fillRect(0,0,W,H);
 // fine lengthwise grain, the same scale as the ground barrel
 for(let y=0;y<H;y++){const v=Math.sin(y*91.7)*43758.5;const h=v-Math.floor(v)-0.5;g.fillStyle=h>0?`rgba(255,255,255,${h*0.3})`:`rgba(30,32,36,${-h*0.22})`;g.fillRect(0,y,W,1);}
 const sx=W/LEN,sy=H/(2*hw),rnd=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v);};
 // only a few soft cutter arcs, unevenly spaced and in the colour alone: evenly lit ridges read as a thread
 g.save();g.filter='blur(5px)';
 for(let y=-hw,n=0;y<LEN+hw;y+=1.6+rnd(n+37)*2.6,n++){
  g.strokeStyle=`rgba(60,63,68,${0.025+rnd(n)*0.03})`;g.lineWidth=(0.2+rnd(n+91)*0.3)*sx;g.beginPath();
  g.ellipse(y*sx,H/2,hw*0.98*sx,hw*sy,0,-Math.PI/2,Math.PI/2);g.stroke();
 }
 g.restore();
 const tx=(c,srgb)=>{const t=new T.CanvasTexture(c);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=16;return t;};
 const colT=tx(cv,true),rghT=tx(rv,false);
 const add=(buf,name,mat,low)=>{
  const mesh=new T.Mesh(makeBuf(buf.P,buf.I,buf.U),mat);mesh.name=name;mesh.position.copy(origSteel.position);
  mesh.castShadow=false;mesh.receiveShadow=true;mesh.userData.mat='turned.steel';mat.userData.alloy=mat.metalness;shaft.add(mesh);
  if(typeof catalog!=='undefined'&&Array.isArray(catalog))catalog.push([mesh,mat,new T.MeshStandardMaterial({color:low,metalness:0.19,roughness:0.45,envMapIntensity:0.35})]);
 };
 // ground side walls: highlight band, lengthwise grind streaks and faint cutter ticks
 const wv=document.createElement('canvas'),wr2=document.createElement('canvas');wv.width=wr2.width=W;wv.height=wr2.height=256;
 const wg=wv.getContext('2d'),wq=wr2.getContext('2d'),wb=wg.createLinearGradient(0,256,0,0);
 for(const [at,c] of [[0,'#6f7276'],[0.16,'#a9abad'],[0.29,'#ffffff'],[0.4,'#b4b6b8'],[0.58,'#8a8d91'],[1,'#8a8d91']])wb.addColorStop(at,c);
 wg.fillStyle=wb;wg.fillRect(0,0,W,256);wq.fillStyle='rgb(128,60,0)';wq.fillRect(0,0,W,256);
 for(let y=0;y<256;y++)for(let x=0,n=0;x<W;n++){
  const len=60+rnd(y*13+n)*300,h=rnd(y*7+n*31+5)-0.5;
  wg.fillStyle=h>0?`rgba(255,255,255,${h*0.3})`:`rgba(28,30,34,${-h*0.25})`;wg.fillRect(x,y,len,1);
  wq.fillStyle=`rgb(${128+h*36},${60-h*20},0)`;wq.fillRect(x,y,len,1);x+=len;
 }
 for(let x=0,n=0;x<W*0.9;n++){wg.fillStyle=`rgba(40,42,46,${0.05+rnd(n+3)*0.08})`;wg.fillRect(x,0,3,256);x+=14+rnd(n+71)*30;}
 // the rounded end keeps the side walls' grain, only calmer, so the marks run on round the curve without banding
 const patch=(ctx,fill)=>{
  const t=document.createElement('canvas');t.width=W;t.height=256;const c=t.getContext('2d');c.fillStyle=fill(c);c.fillRect(0,0,W,256);
  const a=c.createLinearGradient(0,0,W,0);for(const [at,o] of [[0,0],[0.84,0],[0.915,0.5],[1,0.5]])a.addColorStop(at,`rgba(0,0,0,${o})`);
  c.globalCompositeOperation='destination-in';c.fillStyle=a;c.fillRect(0,0,W,256);ctx.drawImage(t,0,0);
 };
 patch(wg,c=>{const v=c.createLinearGradient(0,256,0,0);for(const [at,col] of [[0,'#8b8e91'],[0.45,'#c3c5c6'],[1,'#a4a6a9']])v.addColorStop(at,col);return v;});
 patch(wq,()=>'rgb(128,66,0)');
 const we=document.createElement('canvas');we.width=W;we.height=256;
 const eg=we.getContext('2d');eg.drawImage(wv,0,0);
 const run=eg.createLinearGradient(0,0,W,0);
 for(const [at,c] of [[0,'#000000'],[0.87,'#000000'],[0.94,'#9a9a9a'],[1,'#ffffff']])run.addColorStop(at,c);
 eg.globalCompositeOperation='multiply';eg.fillStyle=run;eg.fillRect(0,0,W,256);
 const wallT=tx(wv,true),wallR=tx(wr2,false),wallE=tx(we,true);
 add(floor,'shaftKeywayGroove',new T.MeshStandardMaterial({color:0xdcddda,map:colT,roughness:1,roughnessMap:rghT,
  metalness:0.9,bumpMap:rghT,bumpScale:0.006,envMapIntensity:2.05}),0xaeada9);
 add(wall,'shaftKeywayWall',new T.MeshStandardMaterial({color:0xbdbebc,map:wallT,emissive:0x6c6e72,emissiveMap:wallE,metalness:0.96,roughness:1,roughnessMap:wallR,bumpMap:wallR,bumpScale:0.03,envMapIntensity:1.75,side:T.DoubleSide}),0x65686c);
 add(lip,'shaftKeywayEdge',new T.MeshStandardMaterial({color:0xd0d1d0,metalness:0.98,roughness:0.22,envMapIntensity:1.45,side:T.DoubleSide,
  polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),0xc4c7ca);
}
// Motor U/V/W terminals after the real block: one small round screw with a washer under its head, little bare metal.
function slimMotorTerminals(){
 if(typeof G==='undefined'||!G?.motor||G.motor.userData.slimTerminals||typeof terminals==='undefined')return;
 const ts=terminals.filter(t=>/^Motor · [UVW]$/.test(t.title));
 if(ts.length!==3)return;
 G.motor.userData.slimTerminals=true;
 const v=new T.Vector3(),inv=new T.Matrix4();
 for(const m of G.motor.children){
  const mat=m.isMesh&&m.userData?.mat;
  if(!['saddle.steel','steel','zinc.steel','turned.steel','thread.steel'].includes(mat))continue;
  m.updateWorldMatrix(true,false);inv.copy(m.matrixWorld).invert();
  const P=m.geometry.attributes.position;let hit=false;
  for(let i=0;i<P.count;i++){
   v.fromBufferAttribute(P,i).applyMatrix4(m.matrixWorld);
   const t=ts.find(q=>Math.abs(v.x-q.at[0])<10&&Math.abs(v.y+q.at[1])<15&&Math.abs(v.z-q.at[2])<14);
   if(!t)continue;
   const cx=t.at[0],cy=-t.at[1],dx=v.x-cx,dy=v.y-cy;
   if(mat==='steel'){v.x=cx+dx*.56;v.y=cy+dy*.6;}
   else{const d=Math.hypot(dx,dy),k=mat==='saddle.steel'?Math.min(1,4.6/(d||1)):1.18;v.x=cx+dx*k;v.y=cy+dy*k;}
   v.applyMatrix4(inv);P.setXYZ(i,v.x,v.y,v.z);hit=true;
  }
  if(!hit)continue;
  P.needsUpdate=true;m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();
 }
}
window._evPolishHardware=()=>{tightenBoxGlands();recessShaftKeyway();slimMotorTerminals();};
})();
