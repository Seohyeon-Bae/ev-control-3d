const compact=matchMedia('(pointer:coarse)').matches||navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4;
let lastDrawTime=0,priorQuality,indexBytesSaved=0;
function compactSceneIndices(){
 // Run once after covers and wire pools have been built, before the first upload.
 // WebGL2 reserves 65535 for primitive restart.
 scene.traverse(o=>{
  const g=o.geometry,i=g?.index;
  if(!o.isMesh||o.userData.pool||!i||!(i.array instanceof Uint32Array)||g.attributes.position.count>65535||i.isInstancedBufferAttribute)return;
  const small=new T.BufferAttribute(new Uint16Array(i.array),1);
  small.setUsage(i.usage);g.setIndex(small);indexBytesSaved+=2*i.count
 })
}
function sceneInMotion(){
 if(springMoved||footMoved||hardware.cartPhase!==+!!wiring.fuseOut||flight||zoomGo||glide||(typeof camEase!=='undefined'&&camEase)||(typeof ductLids!=='undefined'&&ductLids.some(l=>l.anim))||pointers.size||dragFrom||animTags.size||Math.abs(ev.motor.rpm)>5)return true;
 for(const k in motion)if(motion[k].vel.lengthSq()>.0004)return true;
 for(const c of COVERS)if(coverState.phase[c.id]!==+coverState.removed.has(c.id))return true;
 return false
}
function adaptFrame(t){
 if(priorQuality===undefined)compactSceneIndices();
 if(priorQuality!==quality){
  priorQuality=quality;
  dirty=true
 }
 // resize() already invalidates the picture. Only inspect body and cover
 // motion if there is an outstanding caster change inside the throttle window.
 if(!shadowDirty&&!(footShadow&&footPatch))return;
 if(performance.now()-shadowAt<55&&sceneInMotion())return;
 if(shadowDirty)dirty=true;
 if(footShadow&&footPatch)footDirty=true;
}
const wireAttrs=['position','normal'];
function copyWire(mesh){
 const {pooled,offset,live}=mesh.userData.pool;
 for(const a of wireAttrs){
  const b=pooled.attributes[a];const src=mesh.geometry.attributes[a].array;
  b.array.set(src,offset*3);
  // Parts taken off by a setting (blocking diode removed) are collapsed out of the drawn copy only; a re-lay must keep them off.
  if(a==='position'&&mesh.userData.hidden)for(const i of mesh.userData.hidden)b.array.set([0,0,-9999],(offset+i)*3);
  if(!live)continue;
  if(b.addUpdateRange)b.addUpdateRange(offset*3,src.length);
  b.needsUpdate=true
 }
}
// ---- Closed control boxes are drawn from merged meshes ----
// Seven boxes hold over nine hundred small meshes. While a box is shut nothing in it moves against anything else, so the
// camera sees one mesh per material instead. The real parts stay in place on a layer of their own, where picking and
// outlines still find them, and take over again as soon as the box opens or one of its terminal screws turns.
const BATCHED=30,SPIN=29,FOOT=27;
{const aim=T.Raycaster.prototype.setFromCamera;T.Raycaster.prototype.setFromCamera=function(p,c){this.layers.enable(BATCHED);return aim.call(this,p,c)}}
// The same corners once, with an index: repeated shapes are welded a single time.
function weldShape(g){
 const at=g.attributes,names=['position','normal','uv'].filter(k=>at[k]),ix=g.index?.array,n=ix?ix.length:at.position.count;
 // Hash float bits, then compare all attributes on collision. Preserve hard
 // normal and UV seams, and remap each source vertex at most once.
 const attrs=names.map(k=>at[k]),count=at.position.count;
 const bits=attrs.map(q=>q.array instanceof Float32Array?new Uint32Array(q.array.buffer,q.array.byteOffset,q.array.length):q.array);
 let size=2;while(size<count*2)size*=2;
 const slots=new Uint32Array(size),pick=new Uint32Array(count),remap=new Uint32Array(count),idx=new Uint32Array(n);
 let used=0;
 function equal(a,b){
  for(let j=0;j<attrs.length;j++){
   const {array,itemSize:d}=attrs[j];
   for(let c=0;c<d;c++)if(array[a*d+c]!==array[b*d+c])return false;
  }
  return true;
 }
 for(let k=0;k<n;k++){
  const v=ix?ix[k]:k;
  if(!remap[v]){
   let hash=2166136261;
   for(let j=0;j<attrs.length;j++){
    const d=attrs[j].itemSize,data=bits[j];
    for(let c=0;c<d;c++){
     const word=data[v*d+c];
     hash=Math.imul(hash^(word===0x80000000?0:word),16777619);
    }
   }
   let slot=(hash^(hash>>>16))&(size-1);
   while(slots[slot]&&!equal(v,pick[slots[slot]-1]))slot=(slot+1)&(size-1);
   if(!slots[slot]){pick[used]=v;slots[slot]=++used}
   remap[v]=slots[slot];
  }
  idx[k]=remap[v]-1;
 }
 const out={idx,n:used};
 for(const a of names){
  const q=at[a],d=q.itemSize,w=out[a]=new Float32Array(d*used);
  for(let i=0;i<used;i++)for(let c=0;c<d;c++)w[d*i+c]=q.array[pick[i]*d+c];
 }
 return out
}
const batches=[];
function batchBoxes(){
 scene.updateMatrixWorld(true);
 const looks=new Map(),shapes=new Map(),p=V(),nm=new T.Matrix3(),M=new T.Matrix4();
 for(const entry of catalog)looks.set(entry[0],entry);
 for(const b of boxes){
  if(!b.body)continue; // the limit switch keeps its own few parts
  const home=b.host.matrixWorld.clone().invert(),sets=new Map(),moving=new Set(b.ops.map(o=>o.moving));
  (function walk(o){
   if(!o.visible||moving.has(o))return;
   const e=o.isMesh&&looks.get(o);
   if(e&&(!e[1].transparent||o.userData.mat==='cover')&&!/^bezel(Knurl|Far)$/.test(o.userData.mat)&&!o.geometry.attributes.color){
    const k=[e[1].id,e[2].id,o.castShadow,o.receiveShadow,!!o.geometry.attributes.uv].join();
    if(!sets.has(k))sets.set(k,[]);sets.get(k).push(o)
   }
   for(const c of o.children)walk(c)
  })(b.host);
  const batch={b,parts:[],meshes:[],on:true,screws:boxScrewList.filter(s=>s.box===b.id)};
  for(const set of sets.values()){
   if(set.length<2)continue;
   const list=set.map(o=>{let s=shapes.get(o.geometry);if(!s)shapes.set(o.geometry,s=weldShape(o.geometry));return s});
   const n=list.reduce((a,s)=>a+s.n,0),pos=new Float32Array(3*n),nor=new Float32Array(3*n),uv=list[0].uv&&new Float32Array(2*n),idx=new (n<65536?Uint16Array:Uint32Array)(list.reduce((a,s)=>a+s.idx.length,0));
   let v=0,i=0;
   set.forEach((o,q)=>{
    const s=list[q];M.multiplyMatrices(home,o.matrixWorld);nm.getNormalMatrix(M);
    for(let j=0;j<s.n;j++){p.fromArray(s.position,3*j).applyMatrix4(M).toArray(pos,3*(v+j));p.fromArray(s.normal,3*j).applyMatrix3(nm).normalize().toArray(nor,3*(v+j))}
    if(uv)uv.set(s.uv,2*v);for(const k of s.idx)idx[i++]=k+v;v+=s.n
   });
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));if(uv)g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(idx,1));
   const [,hi,lo]=looks.get(set[0]),m=new T.Mesh(g,set[0].material);
   m.castShadow=set[0].castShadow;m.receiveShadow=set[0].receiveShadow;m.raycast=()=>{};
   m.userData.mat='floor.batch'; // outlines skip it: they follow the real parts
   b.host.add(m);catalog.push([m,hi,lo]);m.updateMatrix();m.matrixAutoUpdate=false;batch.meshes.push(m);batch.parts.push(...set)
  }
  for(const o of batch.parts)o.layers.set(BATCHED);
  batches.push(batch)
 }
 // Large surfaces behind everything are drawn last, so what is hidden on them is never shaded.
 scene.traverse(o=>{
  if(!o.isMesh||o.material.transparent)return;const k=o.userData.mat;
  if(/^(ply|veneer)$/.test(k||''))o.renderOrder=2;else if(!k&&o.geometry.type==='PlaneGeometry')o.renderOrder=3
 })
}
function syncBatches(){
 for(const q of batches){
  let on=!coverState.phase[q.b.id];if(on)for(const s of q.screws)if(s.u){on=false;break}
  if(on===q.on)continue;
  q.on=on;for(const m of q.meshes)m.visible=on;for(const o of q.parts)o.layers.set(on?BATCHED:0);spinKey=''
 }
}
// World box of a conductor as it lies now, measured again only when its mesh has changed.
const wireBoxes=new WeakMap();
function wireBox(m){
 const p=m.geometry.attributes.position;let q=wireBoxes.get(m);
 if(q&&q.version===p.version&&q.p===p)return q;
 const a=p.array;let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;
 for(let i=0;i<a.length;i+=3){const x=a[i],y=a[i+1],z=a[i+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z}
 q={p,version:p.version,c:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],h:[(x1-x0)/2,(y1-y0)/2,(z1-z0)/2]};wireBoxes.set(m,q);return q
}
// Can the conductor come within lim of a screen rectangle? e: its model-view-projection matrix (orthographic).
function boxNear(q,e,x0,y0,x1,y1,lim){
 const [a,b,c]=q.c,[i,j,k]=q.h;
 const u=(e[0]*a+e[4]*b+e[8]*c+e[12]+1)*W/2,v=(1-(e[1]*a+e[5]*b+e[9]*c+e[13]))*H/2;
 const w=(Math.abs(e[0])*i+Math.abs(e[4])*j+Math.abs(e[8])*k)*W/2+lim,h=(Math.abs(e[1])*i+Math.abs(e[5])*j+Math.abs(e[9])*k)*H/2+lim;
 return u+w>=x0&&u-w<=x1&&v+h>=y0&&v-h<=y1
}
const nearWire=(m,e,x,y,lim)=>boxNear(wireBox(m),e,x,y,x,y,lim+1);
function batchWires(){
 const byMat=new Map();
 for(const [key,g] of Object.entries(G)){
  if(!/^(wire\d+|flex\..+)$/.test(key))continue;
  for(const mesh of g.children){
   const mat=mesh.userData.mat;
   if(!byMat.has(mat))byMat.set(mat,[]);
   byMat.get(mat).push(mesh)
  }
 }
 const sources=new Map();
 for(const items of byMat.values())if(items.length>1)sources.set(items[0],null);
 for(const entry of catalog)if(sources.has(entry[0]))sources.set(entry[0],entry);
 let merged=0;
 for(const items of byMat.values()){
  if(items.length<2)continue;
  const [_,hi,lo]=sources.get(items[0]);
  const count=items.reduce((a,m)=>a+m.geometry.attributes.position.count,0);
  const pooled=new T.BufferGeometry(),index=new (count<=65535?Uint16Array:Uint32Array)(items.reduce((a,m)=>a+m.geometry.index.count,0));
  for(const attr of ['position','normal','uv']){
   const k=attr==='uv'?2:3;
   if(items[0].geometry.attributes[attr])pooled.setAttribute(attr,new T.BufferAttribute(new Float32Array(k*count),k))
  }
  let offset=0,idx=0;
  for(const m of items){
   const geom=m.geometry,first=idx;m.userData.pool={pooled,offset};copyWire(m);
   if(pooled.attributes.uv&&geom.attributes.uv)pooled.attributes.uv.array.set(geom.attributes.uv.array,offset*2);
   const indices=geom.index.array;
   for(let i=0;i<indices.length;i++)index[idx++]=indices[i]+offset;
   offset+=geom.attributes.position.count;m.visible=false;(pooled.userData.items??=[]).push({m,first,count:idx-first})
  }
  pooled.setIndex(new T.BufferAttribute(index,1));
  for(const m of items)m.userData.pool.live=true;
  pooled.attributes.position.setUsage(T.DynamicDrawUsage);
  pooled.attributes.normal.setUsage(T.DynamicDrawUsage);
  const mesh=new T.Mesh(pooled,hi);mesh.receiveShadow=mesh.castShadow=true;mesh.frustumCulled=false;
  scene.add(mesh);wireOverview(mesh);catalog.push([mesh,hi,lo]);merged+=items.length-1
 }
 cv.dataset.saved=merged
}
// ---- Things first needed some time after loading ----
// Shaders, buffers, the sound system and the first PLC sheet used to be got ready at the moment they were first shown,
// which held the picture up. They are now got ready in small pieces while the page is idle. Whatever is used before its
// turn is simply made then, as before. Long pieces wait until nobody has touched anything for a while.
const WARM=28,firstUse=[],TOUCH_EVS=['pointerdown','pointermove','wheel','keydown'];let touchedAt=0;
const bumpTouch=()=>{touchedAt=performance.now()};
for(const k of TOUCH_EVS)addEventListener(k,bumpTouch,{capture:true,passive:true});
function firstUseSlot(d){
 const calm=performance.now()-touchedAt>700,room=()=>d?.timeRemaining?.()??9;let wait=0;
 do{
  const job=firstUse[0];if(!job){for(const k of TOUCH_EVS)removeEventListener(k,bumpTouch,{capture:true});return}
  if(document.hidden||glLost||(job.long?!calm||sceneInMotion():room()<5)){wait=job.long||document.hidden?150:50;break}
  firstUse.shift();
  try{if(job()===false){firstUse.unshift(job);wait=40;break}}catch(e){console.warn(e)}
  if(job.long)break
 }while(room()>=5);
 setTimeout(()=>(window.requestIdleCallback||setTimeout)(firstUseSlot),wait)
}
// Draw a few hidden parts once into a single pixel: their buffers go to the graphics card, the picture is not touched.
let warmTarget=null;
function drawUnseen(list){
 const map=renderer.shadowMap,due=map.needsUpdate,was=renderer.getRenderTarget(),mask=cam.layers.mask,shown=[],culled=list.map(o=>o.frustumCulled);
 warmTarget??=new T.WebGLRenderTarget(1,1,{type:rt.texture.type});
 for(const o of list){o.layers.enable(WARM);o.frustumCulled=false;for(let q=o;q;q=q.parent)if(!q.visible){q.visible=true;shown.push(q)}}
 map.needsUpdate=false;cam.layers.set(WARM);renderer.setRenderTarget(warmTarget);
 try{renderer.render(scene,cam)}finally{
  renderer.setRenderTarget(was);cam.layers.mask=mask;map.needsUpdate=due;for(const q of shown)q.visible=false;
  list.forEach((o,i)=>{o.layers.disable(WARM);o.frustumCulled=culled[i]})
 }
}
function prepareFirstUse(){
 const long=f=>Object.assign(f,{long:true}),jobs=firstUse;
 if(quality&&rt){
  const arc=arcSample(),hidden=[];
  scene.traverse(o=>{if(o.isLight)o.layers.enable(WARM)});
  jobs.push(()=>{const was=renderer.getRenderTarget();renderer.setRenderTarget(rt);renderer.compile(arc,cam,scene);if(fuseFx)renderer.compile(fuseFx.parts,cam,scene);renderer.setRenderTarget(was);
   // A shader is asked for its inputs only once the driver has finished it, so nothing waits.
   jobs.unshift(...renderer.info.programs.map(p=>{let tries=0;return()=>{if(!p.isReady()&&++tries<25)return false;p.getUniforms();p.getAttributes()}}))});
  scene.traverse(o=>{
   if(!(o.isMesh||o.isLine||o.isSprite)||o.userData.pool)return;
   let seen=o.layers.test(cam.layers);for(let q=o;q&&seen;q=q.parent)seen=q.visible;
   if(!seen)hidden.push(o)
  });
  for(let i=0;i<hidden.length;i+=6)jobs.push(()=>{if(quality)drawUnseen(hidden.slice(i,i+6))});
  jobs.push(()=>{if(!quality)return;scene.add(arc);try{drawUnseen(arc.children)}finally{scene.remove(arc)}})
 }
 // The first look for the patches a turning shaft and the pedal redraw measures the large parts once.
 jobs.push(long(()=>{if(quality)findPatches()}),long(()=>soundReady()));
 for(const b of boxes)if(b.body)jobs.push(...boxWireJobs(b).map(long));
 jobs.push(()=>{for(const b of boxes)if(b.body)levelsAgain(b,300)});
 jobs.push(long(()=>{LadderLint.effects(ladder.program)}),long(()=>{const v=LadderView.create(document.createElement('div'),{symbols:PLC_NAMES});v.setProgram(ladder.program);v.destroy()}));
 (window.requestIdleCallback||setTimeout)(firstUseSlot)
}
const leaders={};
function leader(k,x,y,w,l,t){
 let line=leaders[k];
 if(!line){line=leaders[k]=document.createElement('div');line.className='leader';$('labels').prepend(line)}
 let endX=clamp(x,l+1,l+w-1),endY=clamp(y,t+1,t+11);
 const dx=endX-x,dy=endY-y;
 Object.assign(line.style,{display:'block',left:x+'px',top:y+'px',width:Math.hypot(dx,dy)+'px',transform:`rotate(${Math.atan2(dy,dx)}rad)`})
}

// Only fixed decoration is eligible. The tool layout is finalized by the
// workbench hook before its first draw. Keep movable hosts and CAD clones live.
const preparedScenery=new WeakSet();
function prepareScenery(){
 for(const root of scene.children){
  if(!root.visible||!/^(bench|litter)-/.test(root.name)||preparedScenery.has(root))continue;
  preparedScenery.add(root);
  root.updateMatrixWorld(true);
  if(root.name.startsWith('litter-'))batchLooseParts(root);
  root.traverse(o=>{
   if(o.isMesh&&!o.children.length&&!o.isSkinnedMesh&&!o.userData.sharedCAD&&o.matrixAutoUpdate){
    o.updateMatrix();o.matrixAutoUpdate=false
   }
  });
 }
}
// The CAD wire exporter duplicates the cap rings, then emits strips of
// N quads. Collapse alternate circumferential edges only on interior rings.
// Keep the same position, normal and UV buffers so live pool edits still
// upload once. No CPU-side wire, picking or outline geometry is replaced.
const wireViews=[];
function wireOverview(mesh){
 const src=mesh.geometry,items=src.userData.items,ix=src.index.array;
 const out=new ix.constructor(ix.length),ranges=new Map();
 let used=0;
 for(const {first,count,m} of items){
  ranges.set(first,used);
  const n=m.geometry.attributes.position.count,r=(6*n-count-12)/12;
  const start=first+6*(r-2),end=first+count;
  let tube=/^(silicone|cable)(\.|$)/.test(m.userData.mat)&&Number.isInteger(r)&&r>=10&&r<=24&&!(r%2)&&n%r===0&&n>=6*r;
  const base=ix[start];
  // Reject compound or differently ordered exports, including terminal lugs.
  if(tube)for(let j=start;j<end;j+=6){
   const a=base+(j-start)/6,b=a-((a-base)%r?1:1-r);
   if(ix[j]!==a||ix[j+1]!==a+r||ix[j+2]!==b+r||ix[j+3]!==a||ix[j+4]!==b+r||ix[j+5]!==b){tube=false;break}
  }
  if(!tube){out.set(ix.subarray(first,end),used);used+=count;continue}
  out.set(ix.subarray(first,start),used);used+=start-first;
  const reduce=i=>i>=base+r&&i<base+n-3*r?i-((i-base)&1):i;
  for(let j=start;j<end;j+=3){
   const a=reduce(ix[j]),b=reduce(ix[j+1]),c=reduce(ix[j+2]);
   if(a!==b&&b!==c&&c!==a){out[used++]=a;out[used++]=b;out[used++]=c}
  }
 }
 if(used===ix.length)return;
 ranges.set(ix.length,used);
 const g=new T.BufferGeometry();
 for(const a in src.attributes)g.setAttribute(a,src.attributes[a]);
 g.setIndex(new T.BufferAttribute(out.slice(0,used),1));
 wireViews.push({mesh,src,g,ranges});
}
function selectWireView(overview){
 for(const {mesh,src,g,ranges} of wireViews){
  if(overview){
   const {start,count}=src.drawRange;
   if(count===Infinity)g.setDrawRange(0,Infinity);
   else{
    const a=ranges.get(start),b=ranges.get(start+count);
    if(a===undefined||b===undefined)continue;
    g.setDrawRange(a,b-a);
   }
   mesh.geometry=g
  }else mesh.geometry=src
 }
}

// Borrowed spare parts are inert copies. Group by actual material identity
// and coarse spatial tile so a close-up still culls the far side of the bench.
// Direct children are owned and disposed by the litter set on eviction.
function batchLooseParts(root){
 const sets=new Map(),home=root.matrixWorld.clone().invert(),m=new T.Matrix4();
 root.traverseVisible(o=>{
  if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.parent===root||o.children.length||
     !o.material?.isMaterial||o.material.transparent||o.layers.mask!==1||o.renderOrder)return;
  const g=o.geometry,a=g.attributes;
  if(!a.position||!a.normal||g.drawRange.start||g.drawRange.count!==Infinity||
     Object.keys(a).some(k=>!wireAttrs.includes(k)&&k!=='uv')||o.matrixWorld.determinant()<=0)return;
  const e=o.matrixWorld.elements;
  const key=[o.material.id,o.castShadow,o.receiveShadow,!!a.uv,Math.floor(e[12]/500),Math.floor(e[13]/500)].join();
  if(!sets.has(key))sets.set(key,[]);
  sets.get(key).push(o)
 });
 for(const list of sets.values()){
  if(list.length<2)continue;
  let n=0,t=0;
  for(const o of list){const g=o.geometry;n+=g.attributes.position.count;t+=(g.index||g.attributes.position).count}
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=list[0].geometry.attributes.uv&&new Float32Array(n*2);
  const ix=new (n<65536?Uint16Array:Uint32Array)(t),p=V(),nm=new T.Matrix3();
  let v=0,j=0;
  for(const o of list){
   const g=o.geometry,a=g.attributes;
   m.multiplyMatrices(home,o.matrixWorld);nm.getNormalMatrix(m);
   for(let i=0;i<a.position.count;i++){
    p.fromBufferAttribute(a.position,i).applyMatrix4(m).toArray(pos,3*(v+i));
    p.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm).toArray(nor,3*(v+i));
    if(uv){uv[2*(v+i)]=a.uv.getX(i);uv[2*(v+i)+1]=a.uv.getY(i)}
   }
   for(let i=0;i<(g.index||a.position).count;i++)ix[j++]=v+(g.index?g.index.getX(i):i);
   v+=a.position.count;o.layers.set(BATCHED)
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));
  if(uv)g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setIndex(new T.BufferAttribute(ix,1));
  const o=new T.Mesh(g,list[0].material);
  o.castShadow=list[0].castShadow;o.receiveShadow=list[0].receiveShadow;o.raycast=()=>{};
  root.add(o);o.updateMatrixWorld(true)
 }
}
