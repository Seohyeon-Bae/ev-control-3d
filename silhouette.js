// Render a single combined silhouette for the current part. No geometry copies.
let edgePart='',edgeTimer,edgePass;
function setEdge(k,touch=false){
 clearTimeout(edgeTimer);
 if(k!==edgePart){edgePart=k||'';edgeDirty=true}
 if(touch&&k)edgeTimer=setTimeout(()=>setEdge(''),1200)
}
function edgeRoots(k){
 if(k==='pouch'||k.startsWith('pouch:'))return window._evPouch?.roots?.(k)||[];
 if(k.startsWith('duct:'))return [typeof ductLids!=='undefined'&&ductLids[+k.slice(5)]?.mesh].filter(Boolean);
 if(k.startsWith('cover:'))return [coverById[k.slice(6)]?.mesh];
 if(k.startsWith('plug:'))return [G[sockets.find(t=>t.id===k.slice(5))?.group]];
 if(k.startsWith('slot:'))return [];
 if(k==='cartridge')return [hardware.cartridge,G.fuseLink].filter(o=>o?.visible);
 const map={pedal:'pedal',brake:'brake',shaftTip:'shaft',roller:'brake',linkage:'link'};
 const a=nameTags.find(q=>q.k===k);
 return [G[map[k]||k]||G[a?.parent]]
}
// ---- Whole-wire picking and outline ----
// One physical wire is several exported strands: lead, run inside the duct, lead. Strands that meet
// end to end belong to the same wire, also where a common run branches at one joint.
let wireNet=null;
function wireNets(){
 if(wireNet)return wireNet;
 const joint=new Map(),up=new Map(),find=k=>{while(up.get(k)!==k)k=up.get(k);return k};
 const key=p=>p.map(v=>Math.round(v*20)).join();
 for(const [tag,a,b] of ENDS){
  if(!tag||!G[tag])continue;if(!up.has(tag))up.set(tag,tag);
  for(const p of [a,b]){const k=key(p);if(!joint.has(k))joint.set(k,[]);joint.get(k).push(tag)}
 }
 const joined=new Map(),chainAdj=new Map(),branchJoints=[];
 const linkChain=(a,b)=>{if(a===b)return;if(!chainAdj.has(a))chainAdj.set(a,new Set());if(!chainAdj.has(b))chainAdj.set(b,new Set());chainAdj.get(a).add(b);chainAdj.get(b).add(a)};
 for(const l of joint.values()){
  const uniq=[...new Set(l)];
  if(uniq.length>1){
   for(const t of uniq)up.set(find(t),find(uniq[0]));
   for(const t of uniq)joined.set(t,(joined.get(t)||0)+1);
   if(uniq.length===2)linkChain(uniq[0],uniq[1]);
   else branchJoints.push(uniq);
  }
 }
 // A cable and the conductor it becomes behind the gland of its control box are one wire.
 for(const b of boxes){
  const pairs=[];
  for(const c of cables)if(c.key===b.id){
   const tag=c.meshes[0].mesh.parent.userData.tag||Object.keys(FLEX)[cables.indexOf(c)],e=c.rest[32];
   for(const w of b.wires)for(const m of G[w.tag]?.children||[]){
    if(!/^cable/.test(m.userData.mat||''))continue;const t=tubeInfo(m,m.userData.rest);if(!t)continue;
    for(const i of [0,t.M-1])pairs.push([t.pts[i].distanceTo(e),tag,w.tag])
   }
  }
  const used=new Set();
  for(const [d,p,q] of pairs.sort((x,y)=>x[0]-y[0])){if(d>11)break;if(used.has(p)||used.has(q))continue;used.add(p).add(q);for(const t of [p,q])if(!up.has(t))up.set(t,t);up.set(find(p),find(q));linkChain(p,q)}
 }
 // For multi-way common splices (e.g. TB7 GND feeding Drive relay / Contactor / SSR, or PLC P24 splitting to C5/C6),
 // picking a leaf branch traces cleanly from that terminal back to the feed trunk; picking the trunk shows all branches.
 const branchMap=new Map();
 const traceArm=start=>{
  const seen=new Set([start]),q=[start];
  while(q.length){const cur=q.pop();for(const nxt of chainAdj.get(cur)||[])if(!seen.has(nxt)){seen.add(nxt);q.push(nxt)}}
  return [...seen];
 };
 for(const uniq of branchJoints){
  const arms=uniq.map(traceArm);
  const minLen=Math.min(...arms.map(a=>a.length));
  const trunks=arms.filter(a=>a.length===minLen);
  if(trunks.length===1){
   const trunk=trunks[0];
   for(const arm of arms){
    if(arm===trunk)continue;
    const run=[...arm,...trunk];
    for(const t of arm)branchMap.set(t,run);
   }
  }
 }
 const members=new Map();
 for(const t of up.keys()){const r=find(t);if(!members.has(r))members.set(r,[]);members.get(r).push(t)}
 const lines=[];
 for(const tag of up.keys())for(const mesh of G[tag].children){
  if(!/^(silicone|cable|boot|case|black)/.test(mesh.userData.mat||''))continue;
  const tube=tubeInfo(mesh,mesh.userData.rest||mesh.geometry.attributes.position.array);
  if(!tube||tube.M<4)continue;
  // Two opposite vertices per ring give the live centre line, wherever the wire has been moved to.
  const first=new Int32Array(tube.M).fill(-1),far=new Int32Array(tube.M),best=new Float32Array(tube.M).fill(2);
  for(let i=0;i<tube.ringOf.length;i++){
   const m=tube.ringOf[i],o=3*i;if(first[m]<0){first[m]=far[m]=i;continue}
   const f=3*first[m],d=tube.rad[o]*tube.rad[f]+tube.rad[o+1]*tube.rad[f+1]+tube.rad[o+2]*tube.rad[f+2];
   if(d<best[m]){best[m]=d;far[m]=i}
  }
  const maybeDuct=joined.get(tag)===2&&!tag.startsWith('flex.');
  let ringInDuct=null,allInDuct=false;
  if(maybeDuct&&typeof inDuctAt==='function'){
   const a=mesh.geometry.attributes.position.array,pt=V();
   ringInDuct=new Uint8Array(tube.M);allInDuct=true;
   for(let m=0;m<tube.M;m++){
    const i=3*first[m],j=3*far[m];
    pt.set((a[i]+a[j])/2,(a[i+1]+a[j+1])/2,(a[i+2]+a[j+2])/2).applyMatrix4(mesh.matrixWorld);
    if(inDuctAt(pt,.5))ringInDuct[m]=1;else allInDuct=false
   }
  }
  lines.push({tag,mesh,first,far,r:tube.radius,inDuct:allInDuct,ringInDuct})
 }
 // Jackets exported in one mesh with a gland or a bore are no plain tubes: read their rings off the cable's own centre line.
 for(const tag of up.keys()){
  if(!SHEATHED.test(tag)||!FLEX[tag]||lines.some(l=>l.tag===tag&&ofSheath(tag,l.mesh)))continue;
  const mesh=G[tag].children.find(m=>/^(boot|case|black)/.test(m.userData.mat||''));if(!mesh)continue;
  const a=mesh.userData.rest||mesh.geometry.attributes.position.array,C=FLEX[tag].map(p=>V(...p)),first=[],far=[],pts=[];let r=0;
  C.forEach((c,i)=>{
   const t=C[Math.min(C.length-1,i+1)].clone().sub(C[Math.max(0,i-1)]).normalize(),near=[];
   for(let k=0;k<a.length;k+=3){const v=V(a[k]-c.x,a[k+1]-c.y,a[k+2]-c.z);if(v.lengthSq()>60)continue;const h=Math.abs(v.dot(t));near.push([h,k/3,v.addScaledVector(t,-v.dot(t))])}
   if(near.length<8)return;
   const h0=Math.min(...near.map(q=>q[0])),ring=near.filter(q=>q[0]<h0+.6),f=ring.reduce((x,y)=>y[2].length()>x[2].length()?y:x),o=ring.reduce((x,y)=>y[2].dot(f[2])<x[2].dot(f[2])?y:x);
   if(o[2].dot(f[2])>=0)return;first.push(f[1]);far.push(o[1]);pts.push(c);r+=f[2].length()
  });
  if(pts.length>4)lines.push({tag,mesh,first:Int32Array.from(first),far:Int32Array.from(far),r:r/pts.length,pts,inDuct:false})
 }
 // Cores that run into the jacket of a multi-core cable: each belongs to the cable, and to its own colour at the far end.
 const jackets=[],lineOf=l=>l.pts?l:l.mesh.userData.tube||tubeInfo(l.mesh,l.mesh.userData.rest||l.mesh.geometry.attributes.position.array);
 for(const s of lines){
  if(s.r<2||!/^(boot|case|black)/.test(s.mesh.userData.mat))continue;
  const S=lineOf(s).pts,near=S.filter((p,i)=>p.distanceTo(S[0])<30||p.distanceTo(S.at(-1))<30),cores=[];
  for(const c of lines){if(c.r>s.r*.8||c.tag===s.tag)continue;const C=lineOf(c).pts;if([C[0],C.at(-1)].some(q=>near.some(p=>p.distanceTo(q)<s.r+1.5)))cores.push({root:find(c.tag),col:c.mesh.userData.mat})}
  if(cores.length>1)jackets.push({root:find(s.tag),cores,tag:SHEATHED.test(s.tag)&&s.tag})
 }
 // Loose cables (motor, pedal): every core that ends inside the jacket belongs to it.
 for(const [tag,a,b] of ENDS){
  if(!/^flex\.(motor|foot)/.test(tag)||!G[tag])continue;
  const cores=[],E=[a,b].map(p=>V(p[0],-p[1],p[2]));
  for(const l of lines){if(l.tag===tag||l.r>2)continue;const P=lineOf(l).pts;if([P[0],P.at(-1)].some(q=>E.some(e=>e.distanceTo(q)<9)))cores.push({root:find(l.tag),col:l.mesh.userData.mat})}
  if(cores.length>1)jackets.push({root:find(tag),cores,tag})
 }
 return wireNet={find,members,branchMap,lines,jackets,known:new Set(up.keys())}
}
// Jacket, filler and shield are exported with one of the cores; for the outline they are a thing of their own.
const SHEATHED=/^flex\.(motor\.(28|30)|foot\.31)$/,ofSheath=(tag,m)=>SHEATHED.test(tag)&&/^(boot|case|black|ink|slate|steel)/.test(m.userData.mat||'');
function wireTags(tag){
 const n=wireNets();if(!n.known.has(tag)||!G[tag])return [tag];
 if(n.branchMap?.has(tag))return n.branchMap.get(tag);
 const me=n.find(tag),roots=new Set([me]);
 for(const j of n.jackets){
  // A sheathed cable is outlined one conductor at a time: the core picked and its own colour at the far end. The jacket stands for all of them.
  const c=j.cores.find(c=>c.root===me);if(!c)continue;
  const same=[...new Set(j.cores.filter(q=>q.col===c.col).map(q=>q.root))];if(same.length===2)same.forEach(r=>roots.add(r))
 }
 return [...roots].flatMap(r=>n.members.get(r)||[])
}
// Conductors inside a closed control box cannot be seen, picked or outlined.
const shutIn=tag=>{const b=boxOfWire.get(tag);return !!b&&!coverState.removed.has(b.id)};
// Depth of what is drawn at a screen point, read from the last frame (0 near .. 1 far).
let sight=null;
// While the mouse hovers, one whole depth image is fetched through a pixel buffer and a fence once the picture has
// settled, and every later look-up is a memory read. Clicks never wait for it: without a current image they read the
// one pixel directly, as before.
let sightJob=null,sightMap=null,sightCopy=null,hovering=false;
const lastSight={key:'',x:-1,y:-1,d:undefined},SIGHT_LAG=140;
const sightKey=()=>viewSign()+','+W+','+H+','+rt.width+','+rt.height+','+sceneVersion;
function knownDepth(x,y){
 const key=sightKey(),m=sightMap;
 if(m&&(m.key===key||hovering&&performance.now()-m.at<SIGHT_LAG)){
  const i=4*(clamp(Math.floor(x/W*m.w),0,m.w-1)+m.w*clamp(Math.floor((1-y/H)*m.h),0,m.h-1)),a=m.px;
  return a[i]/255+a[i+1]/255/255+a[i+2]/255/65025
 }
 if(lastSight.key===key&&lastSight.x===x&&lastSight.y===y&&lastSight.d!==undefined)return lastSight.d;
 lastSight.key=key;lastSight.x=x;lastSight.y=y;lastSight.d=undefined
}
function sightReady(){
 if(!quality||!rt)return true;
 const m=sightMap;if(m&&(m.key===sightKey()||performance.now()-m.at<SIGHT_LAG))return true;
 if(!sightJob)startSight();
 return !sightJob
}
function startSight(){
 const gl=renderer.getContext(),w=rt.width,h=rt.height;
 if(!sightCopy){
  const mat=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{dep:{value:null}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'precision highp float;precision highp sampler2D;uniform sampler2D dep;void main(){float d=min(texelFetch(dep,ivec2(gl_FragCoord.xy),0).x,.999999);vec3 e=fract(d*vec3(1.,255.,65025.));e.xy-=e.yz/255.;gl_FragColor=vec4(e,1.);}'});
  const s=new T.Scene();s.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
  sightCopy={mat,scene:s,out:new T.WebGLRenderTarget(1,1,{depthBuffer:false}),buf:null,size:0}
 }
 const c=sightCopy,was=renderer.getRenderTarget();if(c.out.width!==w||c.out.height!==h)c.out.setSize(w,h);
 c.mat.uniforms.dep.value=rt.depthTexture;renderer.setRenderTarget(c.out);renderer.render(c.scene,quadCam);
 if(!c.buf||c.gl!==gl){c.buf=gl.createBuffer();c.gl=gl;c.size=0}
 gl.bindBuffer(gl.PIXEL_PACK_BUFFER,c.buf);if(c.size!==4*w*h)gl.bufferData(gl.PIXEL_PACK_BUFFER,c.size=4*w*h,gl.STREAM_READ);
 gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);renderer.setRenderTarget(was);
 sightJob={gl,sync:gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0),key:sightKey(),w,h};gl.flush()
}
function pollSight(){
 const {gl,sync,key,w,h}=sightJob,s=gl.clientWaitSync(sync,0,0);
 if(s===gl.TIMEOUT_EXPIRED)return;
 gl.deleteSync(sync);sightJob=null;if(s===gl.WAIT_FAILED)return;
 const px=sightMap?.px.length===4*w*h?sightMap.px:new Uint8Array(4*w*h);
 gl.bindBuffer(gl.PIXEL_PACK_BUFFER,sightCopy.buf);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,px);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
 sightMap={key,w,h,px,at:performance.now()}
}
// Once the picture has rested for a moment its depth image is fetched the same way, pointer or not: a press then
// finds it in memory instead of stopping for the graphics queue.
let restKey='',restAt=0;
function restSight(t){
 if(!quality||!rt||rt.width!==cv.width||rt.height!==cv.height)return;
 const key=sightKey();if(key!==restKey){restKey=key;restAt=t;return}
 if(t-restAt>=100&&sightMap?.key!==key)startSight()
}
cv.addEventListener('webglcontextlost',()=>{sightJob=sightMap=sightCopy=null;spinKey=''});
function sightDepth(x,y){
 if(!quality||!rt)return 1;
 const known=knownDepth(x,y);if(known!==undefined)return known;
 if(!sight){
  const mat=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{dep:{value:null},at:{value:new T.Vector2()}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'precision highp float;precision highp sampler2D;uniform sampler2D dep;uniform vec2 at;void main(){float d=min(texture2D(dep,at).x,.999999);vec3 e=fract(d*vec3(1.,255.,65025.));e.xy-=e.yz/255.;gl_FragColor=vec4(e,1.);}'});
  const scene=new T.Scene();scene.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
  sight={mat,scene,out:new T.WebGLRenderTarget(1,1,{depthBuffer:false}),px:new Uint8Array(4)}
 }
 const q=sight,was=renderer.getRenderTarget();q.mat.uniforms.dep.value=rt.depthTexture;q.mat.uniforms.at.value.set(x/W,1-y/H);
 renderer.setRenderTarget(q.out);renderer.render(q.scene,quadCam);renderer.readRenderTargetPixels(q.out,0,0,1,1,q.px);renderer.setRenderTarget(was);
 return lastSight.d=q.px[0]/255+q.px[1]/255/255+q.px[2]/255/65025
}
// The stretch of a core inside its jacket. The model carries the core only where it can be seen, so the hidden run is laid
// along the live centre line of the jacket, from the place the core has in one mouth to its place in the other.
const coreRuns=new Map();
function ringMids(l,keep){
 const a=l.mesh.geometry.attributes.position.array,out=[],R=[];
 for(let m=0;m<l.first.length;m++){const i=3*l.first[m],j=3*l.far[m];out.push(V((a[i]+a[j])/2,(a[i+1]+a[j+1])/2,(a[i+2]+a[j+2])/2).applyMatrix4(l.mesh.matrixWorld));R.push(Math.hypot(a[i]-a[j],a[i+1]-a[j+1],a[i+2]-a[j+2])/2)}
 if(!keep)return out;
 const top=Math.max(...R);return out.filter((p,i)=>R[i]>top*.93)
}
function coreInJacket(tags){
 const n=wireNets(),out=[],done=new Set();
 for(const j of n.jackets){
  if(!j.tag||done.has(j.tag))continue;
  const own=n.lines.filter(l=>tags.includes(l.tag)&&!ofSheath(l.tag,l.mesh)&&j.cores.some(c=>c.root===n.find(l.tag)&&c.col===l.mesh.userData.mat)),skin=n.lines.find(l=>l.tag===j.tag&&ofSheath(l.tag,l.mesh));
  if(!own.length||!skin)continue;
  const C=ringMids(skin,!skin.pts).filter((p,i,q)=>!i||p.distanceTo(q[i-1])>.3),N=C.length;if(N<4)continue;
  const mids=own.flatMap(l=>ringMids(l)),S=[],U=[],r=Math.min(...own.map(l=>l.r));
  let s=V(.3,.5,.81);
  for(let i=0;i<N;i++){const t=C[Math.min(N-1,i+1)].clone().sub(C[Math.max(0,i-1)]).normalize();s=s.clone().addScaledVector(t,-s.dot(t)).normalize();S.push(s);U.push(t.clone().cross(s))}
  // Where the core sits in a mouth: its polar place around the jacket's centre.
  const place=i=>{let q=null,d=skin.r;for(const p of mids){const e=p.distanceTo(C[i]);if(e<d){d=e;q=p}}if(!q)return null;const v=q.clone().sub(C[i]);return [Math.atan2(v.dot(U[i]),v.dot(S[i])),Math.min(skin.r-r,Math.hypot(v.dot(S[i]),v.dot(U[i])))]};
  let A=place(0),B=place(N-1);if(!A&&!B)continue;A=A||B;B=B||A;
  const turn=Math.atan2(Math.sin(B[0]-A[0]),Math.cos(B[0]-A[0])),K=10,pos=new Float32Array(N*K*3),ix=[];
  for(let i=0;i<N;i++){
   const f=i/(N-1),w=A[0]+turn*f,d=A[1]+(B[1]-A[1])*f,c=C[i].clone().addScaledVector(S[i],d*Math.cos(w)).addScaledVector(U[i],d*Math.sin(w));
   for(let k=0;k<K;k++){const q=k*2*Math.PI/K,p=c.clone().addScaledVector(S[i],r*Math.cos(q)).addScaledVector(U[i],r*Math.sin(q));p.toArray(pos,3*(i*K+k));
    if(i){const a=(i-1)*K+k,b=(i-1)*K+(k+1)%K;ix.push(a,b,a+K,b,b+K,a+K)}}
  }
  const key=j.tag+own[0].tag;let g=coreRuns.get(key);
  if(!g||g.attributes.position.array.length!==pos.length){g?.dispose();g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(ix);coreRuns.set(key,g)}
  else{g.attributes.position.array.set(pos);g.attributes.position.needsUpdate=true}
  out.push(g);done.add(j.tag)
 }
 return out
}
const coreFrame=new T.Matrix4();
function ductCoveredAt(x,y){
 if(typeof ductLids==='undefined'||!ductLids.length)return !!G.cover?.visible;
 const ray=new T.Raycaster();
 ray.setFromCamera(new T.Vector2(2*x/W-1,1-2*y/H),cam);
 const local=ray.ray.clone(),inv=new T.Matrix4();
 return ductLids.some(({mesh,box})=>mesh.visible&&mesh.parent?.visible!==false&&
  local.copy(ray.ray).applyMatrix4(inv.copy(mesh.matrixWorld).invert()).intersectsBox(box))
}
function wireAt(x,y){
 if(px<.6||arrange||showPins)return null;
 const M=new T.Matrix4(),shut=ductCoveredAt(x,y);let hit=null,top=-1e9,spot=null,sheath=false;
 for(const l of wireNets().lines){
  if(shut&&l.inDuct||shutIn(l.tag)||G[l.tag]?.visible===false)continue;
  M.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(l.mesh.matrixWorld);
  const e=M.elements,a=l.mesh.geometry.attributes.position.array,lim=Math.max(3.5,l.r*px+1.5);if(!nearWire(l.mesh,e,x,y,lim))continue;let u0,v0;
  for(let m=0;m<l.first.length;m++){
   const i=3*l.first[m],j=3*l.far[m],X=(a[i]+a[j])/2,Y=(a[i+1]+a[j+1])/2,Z=(a[i+2]+a[j+2])/2;
   const u=(e[0]*X+e[4]*Y+e[8]*Z+e[12]+1)*W/2,v=(1-(e[1]*X+e[5]*Y+e[9]*Z+e[13]))*H/2,near=-(e[2]*X+e[6]*Y+e[10]*Z+e[14]);
   if(m&&!(shut&&l.ringInDuct&&l.ringInDuct[m]&&l.ringInDuct[m-1])&&near>top&&spanDist(x,y,[[u0,v0],[u,v]])<lim){const dx=u-u0,dy=v-v0,f=clamp(((x-u0)*dx+(y-v0)*dy)/Math.max(1e-6,dx*dx+dy*dy),0,1);top=near;hit=l.tag;sheath=ofSheath(l.tag,l.mesh);spot=[u0+dx*f,v0+dy*f,l.r*Math.hypot(e[2],e[6],e[10])]}
   u0=u;v0=v
  }
 }
 // Something solid in front of it, a box or a device: the pointer is on that, not on the wire.
 if(hit){const lim=(1-top)/2-1.6*spot[2]-1.5e-4;if(sightDepth(spot[0],spot[1])<lim||sightDepth(x,y)<lim)hit=null}
 // The two battery leads end in their connector: together they are one thing to take hold of.
 const own=hit&&hoses.find(h=>h.lead&&h.plug&&h.tag===hit);
 if(own){const id=deviceOfTag(own.plug);return op===id?'plug:'+terminals.find(t=>t.group===own.plug).id:'dev:'+id}
 return hit&&(sheath?'sheath:':'wire:')+hit
}
const plugLeads=group=>[...new Set(hoses.filter(h=>h.lead&&h.plug===group).map(h=>h.tag))];
// ---- Terminal outline: the screw, washer and clamping plate of one terminal, lifting with them ----
// A contact without a screw of its own is outlined by the part the wire goes onto: the female bullet sleeve,
// the flat blade of the flasher, or the screw inside a control box.
const plainEdges=new Map();
function plainEdge(s){
 if(plainEdges.has(s))return plainEdges.get(s);
 let edge=[];
 if(s.screw?.slots[0].box){
  for(const b of boxScrewList)if(boxScrewGroup(b)===s.screw)for(const {m} of b.parts)edge.push({geo:m.geometry,m})
 }else if(coverForTerminal(s)==='bullets'){
  const own=new Set(sockets.filter(t=>coverForTerminal(t)==='bullets'&&t.refs[0]).map(t=>t.refs[0].tag));let best=null,d0=3;
  for(const e of LUGENDS)if(e.kind==='bullet'&&!own.has(e.tag)){const d=Math.hypot(e.end[0]-s.at[0],e.end[2]-s.at[2]);if(d<d0){d0=d;best=e}}
  for(const m of best&&G[best.tag]?.children||[])if(m.isMesh&&/^bullet/.test(m.userData.mat||''))edge.push({geo:m.geometry,m})
 }else if(coverForTerminal(s)==='flasherPin'){
  // The blade is the one piece of metal that lies around the contact point; it is outlined whole.
  const [x,y,z]=s.at;let best=null,d0=6;
  for(const {m,pos} of steelGrid()){
   const ix=m.geometry.index?.array,n=ix?ix.length:pos.length/3,up=new Map(),at=new Map(),box=new Map();
   const near=i=>Math.abs(pos[3*i]-x)<40&&Math.abs(pos[3*i+1]+y)<16&&Math.abs(pos[3*i+2]-z)<16;
   const find=i=>{while(up.get(i)!==i)i=up.get(i);return i},id=i=>{const k=Math.round(pos[3*i]*50)+','+Math.round(pos[3*i+1]*50)+','+Math.round(pos[3*i+2]*50);if(!at.has(k)){at.set(k,i);up.set(i,i)}return at.get(k)};
   const tri=[];for(let t=0;t<n;t+=3){const q=[0,1,2].map(k=>ix?ix[t+k]:t+k);if(!q.every(near))continue;tri.push(q);const r=q.map(id);up.set(find(r[1]),find(r[0]));up.set(find(r[2]),find(r[0]))}
   for(const q of tri){const k=find(id(q[0]));let b=box.get(k);if(!b)box.set(k,b={lo:V(1e9,1e9,1e9),hi:V(-1e9,-1e9,-1e9),ix:[]});b.ix.push(...q);for(const i of q){const p=V(pos[3*i],pos[3*i+1],pos[3*i+2]);b.lo.min(p);b.hi.max(p)}}
   for(const b of box.values()){const w=b.hi.clone().sub(b.lo);if(w.x<5||w.y>12)continue;const c=V(clamp(x,b.lo.x,b.hi.x),clamp(-y,b.lo.y,b.hi.y),clamp(z,b.lo.z,b.hi.z)),d=c.distanceTo(V(x,-y,z));if(d<d0){d0=d;best={m,b}}}
  }
  if(best){const geo=new T.BufferGeometry();geo.setAttribute('position',best.m.geometry.attributes.position);geo.setIndex(best.b.ix);geo.boundingSphere=new T.Sphere(V(),1e6);edge.push({geo,m:best.m});plainEdge.size=best.b.hi.clone().sub(best.b.lo).toArray().map(v=>+v.toFixed(1))}
 }
 const r=edge.length?{id:s.screw?'box'+screws.indexOf(s.screw):s.id,plain:edge}:null;
 plainEdges.set(s,r);return r
}
// A part a setting has taken off (the blocking diode) is left out of the outline as it is out of the drawn copy.
function shownGeometry(o){
 const hidden=o.userData.hidden;if(!hidden)return o.geometry;
 if(o.userData.cut?.hidden===hidden)return o.userData.cut.geo;
 const off=new Set(hidden),ix=o.geometry.index?.array,n=ix?ix.length:o.geometry.attributes.position.count,out=[];
 for(let t=0;t<n;t+=3){const a=ix?ix[t]:t,b=ix?ix[t+1]:t+1,c=ix?ix[t+2]:t+2;if(!off.has(a)&&!off.has(b)&&!off.has(c))out.push(a,b,c)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',o.geometry.attributes.position);geo.setIndex(out);
 geo.boundingSphere=new T.Sphere(V(),1e6);o.userData.cut={hidden,geo};return geo
}
function terminalEdge(g){
 if(g?.plain)return g.plain;
 const P=g&&screwParts(g);if(!P)return null;
 if(P.edge)return P.edge;
 const by=new Map();
 for(const p of P.parts){if(!by.has(p.m))by.set(p.m,new Set());for(const i of p.idx)by.get(p.m).add(i)}
 P.edge=[];
 for(const {m,cells} of steelGrid()){
  const own=by.get(m);if(!own)continue;
  const ix=m.geometry.index?.array,out=[];
  for(let cx=Math.floor((P.cx-24)/STEEL_CELL);cx<=Math.floor((P.cx+24)/STEEL_CELL);cx++)
   for(let cy=Math.floor((P.cy-24)/STEEL_CELL);cy<=Math.floor((P.cy+24)/STEEL_CELL);cy++)
    for(const t of cells.get(cx*4096+cy)?.t||[]){const a=ix?ix[t]:t,b=ix?ix[t+1]:t+1,c=ix?ix[t+2]:t+2;if(own.has(a)&&own.has(b)&&own.has(c))out.push(a,b,c)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',m.geometry.attributes.position);geo.setIndex(out);
  geo.boundingSphere=new T.Sphere(V(),1e6);
  P.edge.push({geo,m})
 }
 return P.edge
}
// screw -> 1 destination under the hand (lightly filled), .5 every other terminal the held wire fits
let edgeTerms=new Map(),edgeTermKey='';
function setTerminalEdges(map){
 const key=[...map].map(([g,v])=>(g.id||screws.indexOf(g))+':'+v).join();
 if(key!==edgeTermKey){edgeTermKey=key;edgeTerms=map;edgeDirty=true}
}
function makeEdgePass(){
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false}),mask=new T.Scene(),pass=new T.Scene(),pool=[];
 const shader=(level,layered,fill=0)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
  uniforms:{lo:{value:V()},hi:{value:V()},level:{value:level},dep:{value:null},size:{value:new T.Vector2(1,1)},layered:{value:0}},
  vertexShader:'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:'precision highp float;precision highp sampler2D;varying vec3 p;uniform vec3 lo,hi;uniform float level,layered;uniform sampler2D dep;uniform vec2 size;void main(){if(any(lessThan(p,lo))||any(greaterThan(p,hi)))discard;'
   +(layered?'if(layered>.5&&gl_FragCoord.z>texture2D(dep,gl_FragCoord.xy/size).x+1.2e-4)discard;':'')+'gl_FragColor=vec4(level,'+(fill?'1.':'0.')+','+(layered?'1.':'0.')+',level);}'});
 const paint=shader(1,false),part=shader(1,false),railed=shader(1,false),aim=shader(1,true,1),near=shader(.86,true),seen=shader(1,true);
 // Depth-aware wire silhouette: crisp dark-rimmed white outline on visible runs, soft translucent x-ray under closed ducts/boxes.
 const wireVis=new T.ShaderMaterial({depthTest:false,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
  uniforms:{lo:{value:V(-1e5,-1e5,-1e5)},hi:{value:V(1e5,1e5,1e5)},level:{value:1},dep:{value:null},size:{value:new T.Vector2(1,1)},layered:{value:0}},
  vertexShader:'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:'precision highp float;precision highp sampler2D;varying vec3 p;uniform vec3 lo,hi;uniform float level,layered;uniform sampler2D dep;uniform vec2 size;void main(){if(any(lessThan(p,lo))||any(greaterThan(p,hi)))discard;bool hid=layered>.5&&gl_FragCoord.z>texture2D(dep,gl_FragCoord.xy/size).x+1.8e-4;gl_FragColor=hid?vec4(.44,0.,.46,.44):vec4(level,0.,.85,level);}'});
 const line=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{tex:{value:target.texture},stepSize:{value:new T.Vector2()}},
  vertexShader:'precision highp float;varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'precision highp float;precision highp sampler2D;varying vec2 v;uniform sampler2D tex;uniform vec2 stepSize;void main(){vec3 a=texture2D(tex,v).rgb;float outer=0.,halo=0.;for(int i=0;i<16;i++){float t=float(i)*.392699;vec2 d=stepSize*vec2(cos(t),sin(t));outer=max(outer,max(texture2D(tex,v+d).r,texture2D(tex,v+d*.5).r));halo=max(halo,max(texture2D(tex,v+d*2.1).b,texture2D(tex,v+d*1.4).b));}'
   // Terminals also get a thin dark rim: white alone is lost on zinc and on white marker strips.
   +'float e=.97*max(0.,outer-a.r),h=.55*max(0.,halo-a.b);float al=max(max(e,h),.2*a.g);gl_FragColor=vec4(vec3(e>=h||a.g>0.?1.:e/max(h,1e-4)),al);}'});
 pass.add(new T.Mesh(new T.PlaneGeometry(2,2),line));mask.background=new T.Color(0);
 return {target,mask,pass,pool,paint,part,railed,aim,near,seen,wireVis,line}
}
function drawEdge(){
 const items=[];let limit=null;
 if(edgePart.startsWith('dev:')){
  const id=edgePart.slice(4),q=DEVICES[id]?.box;if(q)limit=[q[0],q[1],q[2],q[3],q[4],q[5]];
  for(const [o,cut] of deviceMeshes(id))items.push([o.geometry,o.matrixWorld,cut||'paint'])
 }else if(edgePart){
  let wire=edgePart.startsWith('wire:')?edgePart.slice(5):'';
  if(edgePart.startsWith('slot:')){const s=sockets.find(t=>t.id===edgePart.slice(5)),w=s&&holderOf(s);if(w&&!w.blank)wire=w.refs[0].tag}
  if(edgePart.startsWith('sheath:')){
   // The jacket stands for the whole cable: itself and every core, from terminal to terminal.
   const n=wireNets(),tag=edgePart.slice(7),all=new Set([tag]);for(const j of n.jackets)if(j.tag===tag)for(const c of j.cores)for(const t of n.members.get(c.root)||[])all.add(t);
   for(const t of all)for(const o of G[t]?.children||[])if(o.isMesh)items.push([o.geometry,o.matrixWorld,'wireVis'])
  }else if(wire){
   // Batched wire meshes are flagged invisible; their own geometry stays current, so take it directly.
   // Visible runs get a crisp dark-rimmed white outline; runs hidden under closed duct lids/boxes render as a soft x-ray trace.
   const wtags=wireTags(wire);
   for(const tag of wtags)for(const o of G[tag]?.children||[])if(o.isMesh&&!ofSheath(tag,o))items.push([shownGeometry(o),o.matrixWorld,'wireVis']);
   for(const g of coreInJacket(wtags))items.push([g,coreFrame,'wireVis'])
  }else{
   const roots=edgeRoots(edgePart).filter(Boolean);
   if(edgePart.startsWith('plug:'))for(const tag of plugLeads(sockets.find(t=>t.id===edgePart.slice(5))?.group))for(const o of G[tag]?.children||[])if(o.isMesh)items.push([o.geometry,o.matrixWorld,'wireVis']);
   for(const root of roots)root?.traverseVisible(o=>{
    if(o.isMesh&&!o.isInstancedMesh&&!/^(silicone|cable|vinyl|shrink|ply|duct|pvcRail|floor)/.test(o.userData.mat||''))items.push([o.geometry,o.matrixWorld,'paint'])
   })
  }
 }
 for(const [g,level] of edgeTerms)for(const {geo,m} of terminalEdge(g)||[])items.push([geo,m.matrixWorld,level===1?'aim':'near']);
 if(!items.length)return;
 const E=edgePass??=makeEdgePass(),{target,mask,pass,pool,paint,line}=E;
 // Mask at the screen's own density (up to 2x), so a thin wire stays one unbroken line.
 const ratio=clamp(devicePixelRatio||1,1.25,2),w=Math.ceil(W*ratio),h=Math.ceil(H*ratio);
 if(target.width!==w||target.height!==h)target.setSize(w,h);
 line.uniforms.stepSize.value.set(1.8/W,1.8/H);
 for(const m of [paint,E.aim,E.near,E.seen,E.wireVis]){m.uniforms.lo.value.setScalar(-1e5);m.uniforms.hi.value.setScalar(1e5)}
 const depthTex=quality&&rt?rt.depthTexture:null;
 for(const m of [E.aim,E.near,E.seen]){m.uniforms.layered.value=0;m.uniforms.dep.value=depthTex;m.uniforms.size.value.set(w,h)}
 E.wireVis.uniforms.layered.value=depthTex?1:0;E.wireVis.uniforms.dep.value=depthTex;E.wireVis.uniforms.size.value.set(w,h);
 if(limit){E.part.uniforms.lo.value.set(limit[0],-limit[4],limit[2]);E.part.uniforms.hi.value.set(limit[3],-limit[1],limit[5]);
  // The DIN rail a part sits on runs on past it and is not outlined with it.
  E.railed.uniforms.lo.value.set(limit[0],-limit[4],limit[2]<0?-4.4:7.6);E.railed.uniforms.hi.value.copy(E.part.uniforms.hi.value)}
 items.forEach(([geo,mw,kind],i)=>{
  if(!pool[i]){const q=new T.Mesh(geo,paint);q.matrixAutoUpdate=false;q.frustumCulled=false;pool.push(q);mask.add(q)}
  const q=pool[i];q.geometry=geo;q.material=E[kind];q.visible=true;q.matrix.copy(mw);q.matrixWorldNeedsUpdate=true
 });
 for(let i=items.length;i<pool.length;i++)pool[i].visible=false;
 const auto=renderer.autoClear;
 renderer.setRenderTarget(target);renderer.render(mask,cam);renderer.setRenderTarget(null);
 renderer.autoClear=false;renderer.render(pass,quadCam||cam);renderer.autoClear=auto;
}
// Same native 3D hardware silhouette pass rendered onto the Terminals modal preview camera.
let tpEdgeRt=null;
function drawTermEdge(eyeCam,w,h,cssW,cssH,k,hilite){
 if(!hilite)return;
 const {wire,targets,hover}=hilite,items=[];
 const addSlot=(s,kind)=>{
  if(!s)return;
  const g=screwParts(s.screw)?s.screw:plainEdge(s);
  if(!g)return;
  for(const {geo,m} of terminalEdge(g)||[])items.push([geo,m.matrixWorld,kind]);
 };
 if(wire){
  if(wire.group){
   for(const tag of plugLeads(wire.group))for(const o of G[tag]?.children||[])if(o.isMesh)items.push([o.geometry,o.matrixWorld,'wireVis']);
  }else if(wire.refs?.[0]?.tag){
   for(const tag of wireTags(wire.refs[0].tag))for(const o of G[tag]?.children||[])if(o.isMesh&&!ofSheath(tag,o))items.push([shownGeometry(o),o.matrixWorld,'wireVis']);
  }
  const curSlot=wiring.open.has(wire.id)?wire:target(wire);
  addSlot(curSlot,hover?'near':'aim');
 }
 if(targets&&targets.length){
  const curSlot=wire?(wiring.open.has(wire.id)?wire:target(wire)):null;
  for(const s of targets){
   if(!s||s===curSlot)continue;
   addSlot(s,s===hover?'aim':'near');
  }
 }
 if(!items.length)return;
 const E=edgePass??=makeEdgePass(),{mask,pass,pool,paint,line}=E;
 tpEdgeRt??=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
 if(tpEdgeRt.width!==w||tpEdgeRt.height!==h)tpEdgeRt.setSize(w,h);
 const prevTex=line.uniforms.tex.value,prevStep=line.uniforms.stepSize.value.clone();
 const prevMask=eyeCam.layers.mask;
 line.uniforms.tex.value=tpEdgeRt.texture;
 line.uniforms.stepSize.value.set(1.85/Math.max(64,cssW),1.85/Math.max(48,cssH));
 for(const m of [paint,E.aim,E.near,E.seen,E.wireVis]){m.uniforms.lo.value.setScalar(-1e5);m.uniforms.hi.value.setScalar(1e5)}
 for(const m of [E.aim,E.near,E.seen,E.wireVis]){m.uniforms.layered.value=0;m.uniforms.dep.value=null;m.uniforms.size.value.set(w,h)}
 items.forEach(([geo,mw,kind],i)=>{
  if(!pool[i]){const q=new T.Mesh(geo,paint);q.matrixAutoUpdate=false;q.frustumCulled=false;pool.push(q);mask.add(q)}
  const q=pool[i];q.geometry=geo;q.material=E[kind];q.visible=true;q.matrix.copy(mw);q.matrixWorldNeedsUpdate=true
 });
 for(let i=items.length;i<pool.length;i++)pool[i].visible=false;
 const auto=renderer.autoClear;
 try{
  eyeCam.layers.set(0);
  renderer.setRenderTarget(tpEdgeRt);renderer.render(mask,eyeCam);
  renderer.setRenderTarget(null);
  renderer.setViewport(0,0,(w+.001)/k,(h+.001)/k);
  renderer.setScissor(0,0,(w+.001)/k,(h+.001)/k);
  renderer.setScissorTest(true);
  renderer.autoClear=false;
  renderer.render(pass,quadCam||eyeCam);
 }finally{
  eyeCam.layers.mask=prevMask;
  renderer.autoClear=auto;
  renderer.setScissorTest(false);
  renderer.setViewport(0,0,cv.width/k,cv.height/k);
  line.uniforms.tex.value=prevTex;
  line.uniforms.stepSize.value.copy(prevStep);
 }
}
function disposeTermEdge(){tpEdgeRt?.dispose();tpEdgeRt=null}
// Centre lines are measured once, while the page is idle after loading.
(window.requestIdleCallback||setTimeout)(function warm(){if(leadsReady)wireNets();else setTimeout(warm,600)});
