// Individual terminal-block cover extraction (from existing scene.gz glass meshes),
// 3D lift/detach animation, raycast picking, and cover-gate helpers.
const COVERS=[
 {id:'plcIn',title:'PLC IN',parent:'plc',box:[157,271,78,100,60,65],center:[214,89,64]},
 {id:'plcOut',title:'PLC OUT',parent:'plc',box:[157,271,146,168,60,65],center:[214,157,64]},
 {id:'tb1',title:'TB1',parent:'',box:[6,119,6,48,25,31],center:[62.5,27,29.5]},
 {id:'tb2',title:'TB2',parent:'',box:[6,119,388,430,25,31],center:[62.5,409,29.5]},
 {id:'tb3',title:'TB3',parent:'',box:[6,119,675,717,25,31],center:[62.5,696,29.5]},
 {id:'tb4',title:'TB4',parent:'',box:[6,119,1037,1079,25,31],center:[62.5,1058,29.5]},
 {id:'tb8',title:'TB8',parent:'',box:[233.5,277.5,297,512,26,35],exclude:[250,261,299,510,30.5,31.5],center:[255.5,405,33]},
 {id:'tb12',title:'TB12',parent:'',box:[320,377,572.5,615.5,15,23],exclude:[321,376,589,599,18.5,19.5],center:[348.5,594,21]},
 {id:'tb7',title:'TB7',parent:'',box:[140,270,741.5,785.5,26,35],exclude:[141,269,758,769,30.5,31.5],center:[205,763.5,33]},
 {id:'tb5',title:'TB5',parent:'',box:[414,446,718.5,761.5,15,23],exclude:[416,444,735,745,18.5,19.5],center:[430,740,21]},
 {id:'tb6',title:'TB6',parent:'',box:[405,455,823.5,866.5,15,23],exclude:[407,453,840,850,18.5,19.5],center:[430,845,21]},
 {id:'turnRelay',title:'Turn relay',parent:'',box:[146,214,271,307,15,40],center:[180,289,38]},
 {id:'driveRelay',title:'Drive relay',parent:'',box:[284,320,729,798,15,40],center:[302,763.5,38]},
 {id:'fuse',title:'Fuse',parent:'',box:[3,37,772,899,4,36],exclude:[15,25,825,847,17.5,19.5],center:[20,835.5,35]},
 // Moulded onto the relay: it never comes off. Its screws are reached through the four driver holes, the lugs from the open ends.
 {id:'ssr',title:'SSR',parent:'',fixed:true,bare:true,box:[125,174,1062,1124,13,39],center:[149.5,1093,37]},
 {id:'motor',title:'Motor',parent:'motor',box:[504,590,922,956,141,146],center:[547,939,145]},
 {id:'limit',title:'Limit switch',parent:'limit',explode:true,box:[1019,1063,938,1012,14,32],center:[1041,976,27]}
];
const coverById=Object.fromEntries(COVERS.map(c=>[c.id,c]));
const exposed={
 tb5b:['TB5B · Brake',540,740,21],
 breakerPin:['Breaker',34,245,48],mcPin:['Contactor',305,1070,90],flasherPin:['Flasher',208,353,20],
 diodePin:['Diode',34,124,13],controllerPin:['Controller',216,1010,17],converterPin:['DC/DC',182,442,11],
 bullets:['Bullet connectors',289,873,13],fieldPin:['Field connections',680,210,15]
};
for(const [id,[title,x,y,z]] of Object.entries(exposed))coverById[id]={id,title,bare:true,center:[x,y,z],box:[x-45,x+45,y-28,y+28]};
const coverState={removed:new Set(),lift:{},phase:{},ready:false,started:false,stepping:false};
for(const c of COVERS)coverState.lift[c.id]=coverState.phase[c.id]=0;
// Hand motion: starts and ends gently. phase runs linearly in time, lift is what is drawn.
const _hand=f=>f*f*(3-2*f),_toward=(f,goal,step)=>goal>f?Math.min(goal,f+step):Math.max(goal,f-step);

function _inCoverBox(x,yb,z,b){
 return x>=b[0]&&x<=b[1]&&yb>=b[2]&&yb<=b[3]&&z>=b[4]&&z<=b[5];
}
function _buildSubGeom(posArr,triList){
 const map=new Map(),pos=[],idx=[];
 for(let i=0;i<triList.length;i++){
  const old=triList[i];
  let nv=map.get(old);
  if(nv===undefined){
   nv=pos.length/3;map.set(old,nv);
   pos.push(posArr[old*3],posArr[old*3+1],posArr[old*3+2]);
  }
  idx.push(nv);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));
 g.setIndex(idx);
 g.computeVertexNormals();
 g.computeBoundingBox();
 g.computeBoundingSphere();
 return g;
}
function _cloneGlassPair(srcEntry){
 const [_,hiSrc,loSrc]=srcEntry;
 const hi=hiSrc.clone(),lo=loSrc.clone();
 if(hiSrc.onBeforeCompile)hi.onBeforeCompile=hiSrc.onBeforeCompile;
 return [hi,lo];
}
function initCovers(){
 if(coverState.ready)return;
 const root=G[''];
 if(!root)return;
 const glassMesh=root.children.find(m=>m.userData?.mat==='glass'&&!m.userData.coverId);
 if(glassMesh){
  const srcEntry=catalog.find(e=>e[0]===glassMesh);
  const geom=glassMesh.geometry,posArr=geom.attributes.position.array,idxArr=geom.index.array;
  const buckets={static:[]};
  for(const c of COVERS)if(c.parent==='')buckets[c.id]=[];
  for(let t=0;t<idxArr.length;t+=3){
   const a=idxArr[t],b=idxArr[t+1],c=idxArr[t+2];
   const cx=(posArr[a*3]+posArr[b*3]+posArr[c*3])/3;
   const cyb=-(posArr[a*3+1]+posArr[b*3+1]+posArr[c*3+1])/3;
   const cz=(posArr[a*3+2]+posArr[b*3+2]+posArr[c*3+2])/3;
   let destKey='static';
   for(const cv of COVERS){
    if(cv.parent!=='')continue;
    if(_inCoverBox(cx,cyb,cz,cv.box)){
     destKey=cv.exclude&&_inCoverBox(cx,cyb,cz,cv.exclude)?'static':cv.id;
     break;
    }
   }
   buckets[destKey].push(a,b,c);
  }
  const staticGeom=_buildSubGeom(posArr,buckets.static);
  glassMesh.geometry.dispose();
  glassMesh.geometry=staticGeom;
  for(const cv of COVERS){
   if(cv.parent!=='')continue;
   const tris=buckets[cv.id];
   if(!tris.length)continue;
   const sub=_buildSubGeom(posArr,tris);
   const [hi,lo]=srcEntry?_cloneGlassPair(srcEntry):[glassMesh.material.clone(),glassMesh.material.clone()];
   const mesh=new T.Mesh(sub,quality?hi:lo);
   mesh.userData.mat='glass';mesh.userData.coverId=cv.id;
   mesh.castShadow=false;mesh.receiveShadow=false;
   root.add(mesh);
   catalog.push([mesh,hi,lo]);
   cv.mesh=mesh;cv.hi=hi;cv.lo=lo;
   {                                         // moulded edges of the clear cover, legible over dark plastic and white paper alike
    cv.rimA=cv.id==='fuse'?.56:/^tb/.test(cv.id)?.72:.48;
    const rim=new T.LineSegments(new T.EdgesGeometry(sub,38),new T.LineBasicMaterial({color:cv.id==='fuse'?0xF1F6FA:0xA9BBC8,transparent:true,opacity:cv.rimA,depthWrite:false}));
    rim.raycast=()=>{};mesh.add(rim);cv.rim=rim;
   }
  }
 }
 if(G.motor){
  const mGlass=G.motor.children.find(m=>m.userData?.mat==='glass');
  if(mGlass){
   const srcEntry=catalog.find(e=>e[0]===mGlass);
   const cv=coverById.motor;
   mGlass.userData.coverId='motor';
   cv.mesh=mGlass;
   if(srcEntry){cv.hi=srcEntry[1];cv.lo=srcEntry[2]}
  }
 }
 prepareHardware(root);
 coverState.ready=true;
 applyCoversImmediate();
}
function coverWorldCenter(c){
 const p=V(c.center[0],-c.center[1],c.center[2]);
 if(c.parent&&G[c.parent])p.add(G[c.parent].position);
 return p;
}
function coverForTerminal(t){
 if(!t)return null;
 if(t.coverId!==undefined)return t.coverId;
 const s=t.title||'';
 let id=null;
 if(t.section==='PLC IN')id='plcIn';
 else if(t.section==='PLC OUT')id='plcOut';
 else if(t.section==='Connectors'&&t.refs.length===1&&t.refs[0].p[1]===873)id='bullets';
 else if(!t.group&&t.refs.length===1){
  const prefix=s.split(' \u00b7 ')[0];
  id=({Breaker:'breakerPin',Contactor:'mcPin',Flasher:'flasherPin',Diode:'diodePin',Controller:'controllerPin','DC/DC':'converterPin'})[prefix]||null;
  if(t.section==='Controls'||t.section==='Indicators')id='fieldPin'
 }
 if(s.startsWith('TB1 ·'))id='tb1';
 else if(s.startsWith('TB2 ·'))id='tb2';
 else if(s.startsWith('TB3 ·'))id='tb3';
 else if(s.startsWith('TB4 ·'))id='tb4';
 else if(s.startsWith('TB5B ·'))id='tb5b';
 else if(s.startsWith('TB5 ·'))id='tb5';
 else if(s.startsWith('TB6 ·'))id='tb6';
 else if(s.startsWith('TB7 ·'))id='tb7';
 else if(s.startsWith('TB8 ·'))id='tb8';
 if(s.startsWith('TB12 ·'))id='tb12';
 else if(s.startsWith('Turn relay ·'))id='turnRelay';
 else if(s.startsWith('Drive relay ·'))id='driveRelay';
 else if(s.startsWith('Fuse ·'))id='fuse';
 else if(s.startsWith('SSR ·'))id='ssr';
 else if(s.startsWith('Motor ·'))id='motor';
 else if(s.startsWith('Limit switch ·'))id='limit';
 t.coverId=id;
 return id;
}
function isCoverRemoved(cid){return !cid||!!coverById[cid]?.bare||coverState.removed.has(cid)}
function isCovered(t){const cid=coverForTerminal(t);return !!cid&&!isCoverRemoved(cid)}
function _paintCover(c,u){
 if(!c.mesh)return;
 if(c.id==='limit'){paintLimit(u);return}
 if(c.explode){paintBox(ctrlBox(c.id),u);return}
 if(c.parent==='plc'){c.mesh.rotation.x=(c.id==='plcIn'?1.75:-1.75)*u;return}
 // Extracted vertices use panel coordinates. Rotate about the part, never the panel origin.
 const mesh=c.mesh;
 mesh.rotation.set(0,0,0);mesh.position.set(0,0,28*u);
 if(u>0&&u<1&&!calm.matches){
  const pivot=c.pivot??=V(c.center[0],-c.center[1],c.center[2]);
  const alongY=c.box[3]-c.box[2]>c.box[1]-c.box[0];
  // Roll about the long axis only once the low edge clears the mounting lip.
  const roll=.078*Math.sin(Math.PI*u)**2;
  mesh.rotation.set(alongY?0:roll,alongY?-roll:0,0);
  mesh.position.add(pivot).sub(pivot.clone().applyQuaternion(mesh.quaternion))
 }
 const vis=u<.98;
 c.mesh.visible=vis;
 if(c.hi)c.hi.opacity=.22*(1-u);
 if(c.lo)c.lo.opacity=.20*(1-u);
 if(c.rim)c.rim.material.opacity=c.rimA*(1-u);
}
function applyCoversImmediate(){
 coverState.stepping=false;
 for(const c of COVERS){
  const u=coverState.removed.has(c.id)?1:0;
  coverState.lift[c.id]=coverState.phase[c.id]=u;
  _paintCover(c,u);
 }
}
function stepCovers(dt){
 coverState.started=true;coverState.stepping=false;
 if(!coverState.ready)return;
 stepCoversDue();
 const still=calm.matches;
 let moving=false;
 for(const c of COVERS){
  const goal=coverState.removed.has(c.id)?1:0,f=coverState.phase[c.id]??0;
  if(f===goal)continue;
  // Hinged PLC lids travel farther than snap-on covers.
  const hinge=c.parent==='plc';
  // A box stroke reversed half-way slows down and turns round instead of jerking back.
  const h=dt||0,T=c.id==='limit'?LIMIT_TIME:BOX_TIME;
  if(c.explode)c.rate=still?0:(c.rate||0)+((goal?1:-1)/T-(c.rate||0))*(1-Math.exp(-h/.045));
  const next=still?goal:c.explode?((c.rate>0)===!!goal&&Math.abs(goal-f)<=Math.abs(c.rate*h)?goal:clamp(f+c.rate*h,0,1)):_toward(f,goal,h/(hinge?.38:.255));
  // Seat the latch during the last few millimetres, including a reversed stroke.
  if(!goal&&!c.explode&&f>.18&&next<=.18&&c.seating)soundHardware(hinge?'hinge':'snap');
  if(next===goal){c.seating=false;c.rate=0}
  coverState.phase[c.id]=next;
  // A short first stroke frees the clip. Reverse the same curve for a positive final seat.
  const lift=next===0||next===1||c.explode?next:
   .12*_hand(Math.min(1,next/.19))+.88*_hand(Math.max(0,(next-.15)/.85));
  _paintCover(c,coverState.lift[c.id]=lift);
  if(next!==goal)coverState.stepping=true;
  moving=true;
 }
 stepCartridge(dt,still);
 if(moving)dirty=renderer.shadowMap.needsUpdate=true;
}
// Hanging ring screws settle back or rise again with their cover.
function wakeScrews(cid){if(typeof screws!=='undefined')for(const g of screws)if(g._parts&&(!cid||g.cover===cid))liftWatch.add(g)}
function toggleCover(cid,force){
 if(!coverState.ready)initCovers();
 const c=coverById[cid];if(!c||c.fixed)return false;
 const next=force===undefined?!coverState.removed.has(cid):!!force;
 coversDue?.ids.delete(cid);
 if(next===coverState.removed.has(cid))return next;
 if(next)coverState.removed.add(cid);else coverState.removed.delete(cid);
 if(!coverState.started){
  const u=next?1:0;coverState.lift[cid]=coverState.phase[cid]=u;_paintCover(c,u);
 }
 coverState.stepping||=coverState.phase[cid]!==Number(next);
 wakeScrews(cid);
 c.seating=!next&&coverState.phase[cid]>.18;
 if(next&&!c.explode)soundHardware('unlatch');
 dirty=true;
 if(typeof place==='function')place();
 if(typeof labStatus==='function')labStatus();
 if(typeof warn==='function')warn(c.explode?c.title+(next?' cover opened.':' cover closed.'):'The '+partName(c.title)+' cover is '+(next?'open.':'closed.'));
 if(!next&&op&&coverDevice[cid]===op)partAgain();
 else if(c.explode){if(next){openBoxView(cid);editCover(cid)}else{const near=framedRow.startsWith(cid+':');if(editing===cid)closeSockets();if(near&&!camOwn)openBoxView(cid);closeBoxView();if(op&&coverDevice[cid]===op&&typeof deviceDock==='function')deviceDock()}}
 return next;
}
function setAllCovers(removed){
 coversDue=null;
 if(!coverState.ready)initCovers();
 for(const c of COVERS){
  c.seating=false;
  if(c.fixed||removed&&c.explode)continue; // a box is opened on its own
  if(removed)coverState.removed.add(c.id);else coverState.removed.delete(c.id);
  if(!coverState.started){const u=removed?1:0;coverState.lift[c.id]=coverState.phase[c.id]=u;_paintCover(c,u)}
 }
 wakeScrews();
 if(!removed)closeBoxView();
 if(!removed&&typeof leaveDevice==='function'&&op)leaveDevice();
 dirty=true;
 if(typeof place==='function')place();
 if(typeof labStatus==='function')labStatus();
 if(typeof warn==='function')warn('All covers '+(removed?'opened.':'closed.'));
}
// Covers waiting for the wiring under them: {ids, since}.
let coversDue=null;
function coversAfterWires(){
 coversDue=null;
 if(!coverState.ready||!coverState.started||!coverState.removed.size)return false;
 coversDue={ids:new Set(coverState.removed),since:performance.now()};
 // A withdrawn fuse goes in before its two nuts.
 hardware.refit=null;hardware.seating=false;
 if(hardware.cartPhase>.01){
  hardware.refit=fuseLeads();hardware.seating=true;
  for(const t of hardware.refit)wiring.open.add(t.id)
 }
 return true
}
function wiresSettled(now){
 if(hardware.refit||hardware.cartPhase>0)return false;
 for(const a of leadAnim.values())if(a.t0+a.dur>now)return false;
 for(const g of liftWatch){const P=g._parts;if((g._hold||0)>now||P&&(Math.abs(P.lv-P.to)>.02||Math.abs(screwWant(g,now)-P.to)>.02))return false}
 return true
}
function stepCoversDue(){
 const q=coversDue;if(!q)return;
 const now=performance.now();dirty=true;
 // A wire taken out again meanwhile: the covers stay off for that work.
 if(!hardware.refit&&(wiring.open.size||wiring.fuseOut||typeof lead!=='undefined'&&lead)){coversDue=null;return}
 if(now-q.since<120||now-q.since<8000&&!wiresSettled(now))return;
 coversDue=null;let box=false;
 for(const id of q.ids){
  const c=coverById[id];if(!c||!coverState.removed.has(id))continue;
  coverState.removed.delete(id);c.seating=coverState.phase[id]>.18;box||=!!c.explode;
 }
 wakeScrews();if(box&&typeof closeBoxView==='function')closeBoxView();
 if(typeof place==='function')place();
 if(typeof labStatus==='function')labStatus();
 if($('modal')?.open&&$('termgrid'))showTerminals()
}
function restoreCovers(){
 coversDue=null;hardware.refit=null;
 coverState.removed.clear();hardware.seating=false;
 for(const c of COVERS){c.rate=0;c.seating=false}
 if(typeof boxView!=='undefined')boxView=null;
 if(hardware.cartridge)paintCartridge(hardware.cartPhase=wiring.fuseOut?1:0);
 if(coverState.ready)applyCoversImmediate();
 dirty=true;
}
// 3D raycast / screen hit helper for Codex/Claude hook in ui.js pick() & act().
function pickCover(x,y){
 if(!coverState.ready)initCovers();
 const meshes=COVERS.filter(c=>!isCoverRemoved(c.id)&&(!c.explode||px>1.4||inWork(c.id))).map(c=>c.mesh).filter(m=>m&&m.visible);
 if(meshes.length&&typeof cam!=='undefined'){
  const ray=new T.Raycaster();
  ray.setFromCamera(new T.Vector2(x/W*2-1,1-y/H*2),cam);
  const hit=ray.intersectObjects(meshes,true)[0];
  if(hit?.object?.userData?.coverId)return hit.object.userData.coverId;
 }
 // Reinstall with the dedicated Cover action. Do not steal pin clicks.
 return null;
}
function locateCover(cid){
 const c=coverById[cid];if(!c)return;
 const p=coverWorldCenter(c);
 if($('modal')?.open)$('modal').close();
 leaveDevice();homeShot=null;const b=c.box;
 flyShot(shotOf(cornersOf(p.x-(b[1]-b[0])/2,p.x+(b[1]-b[0])/2,-p.y-(b[3]-b[2])/2,-p.y+(b[3]-b[2])/2,0,p.z),{tilt:.3,fill:.62,least:110}),{always:true});
 warn('The '+partName(c.title)+' cover is '+(coverState.removed.has(cid)?'off.':'back on.'));
}
// Hardware the scene bakes into static meshes. The PLC terminal strips are rebuilt to the
// the catalogue form of the PLC (two 24-position M3 blocks, hinged lids), and the ANL
// cartridge is split from its holder so it can be withdrawn on its own.
const hardware={cartridge:null,cartLift:0,cartPhase:0};
function _carve(root,classify){
 const out={};
 for(const mesh of [...root.children]){
  const mat=mesh.userData.mat;
  if(!mat||mesh.userData.coverId||!mesh.geometry?.index)continue;
  const pos=mesh.geometry.attributes.position.array,idx=mesh.geometry.index.array;
  const stay=[],moved={};let touched=false;
  for(let t=0;t<idx.length;t+=3){
   const a=idx[t],b=idx[t+1],c=idx[t+2];
   const k=classify(mat,[a,b,c].map(i=>[pos[i*3],-pos[i*3+1],pos[i*3+2]]));
   if(k===null){stay.push(a,b,c);continue}
   touched=true;if(k)(moved[k]??=[]).push(a,b,c)
  }
  if(!touched)continue;
  const entry=catalog.find(e=>e[0]===mesh),old=mesh.geometry;
  mesh.geometry=_buildSubGeom(pos,stay);old.dispose();
  for(const [k,tris] of Object.entries(moved)){
   const m=new T.Mesh(_buildSubGeom(pos,tris),mesh.material);
   m.userData.mat=mat;m.castShadow=mesh.castShadow;m.receiveShadow=mesh.receiveShadow;
   catalog.push([m,entry?entry[1]:mesh.material,entry?entry[2]:mesh.material]);
   (out[k]??=[]).push(m)
  }
 }
 return out
}
// Boxes and screw heads in model millimetres (y down), merged into one mesh per material.
function _solidMesh(root,mat,parts){
 const pos=[],nrm=[];
 for(const g of parts){
  if(!g.attributes.normal)g.computeVertexNormals();
  const q=g.index?g.toNonIndexed():g;
  pos.push(...q.attributes.position.array);
  if(q.attributes.normal)nrm.push(...q.attributes.normal.array);
 }
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));
 if(nrm.length===pos.length)geom.setAttribute('normal',new T.BufferAttribute(new Float32Array(nrm),3));
 else geom.computeVertexNormals();
 geom.computeBoundingBox();geom.computeBoundingSphere();
 const src=root.children.find(m=>m.userData.mat===mat&&!m.userData.coverId)||root.children.find(m=>m.userData.mat===mat);
 const entry=catalog.find(e=>e[0]===src);
 const mesh=new T.Mesh(geom,src.material);mesh.userData.mat=mat;mesh.castShadow=mesh.receiveShadow=true;
 catalog.push([mesh,entry?entry[1]:src.material,entry?entry[2]:src.material]);
 return mesh
}
function _box(x0,x1,y0,y1,z0,z1){
 return new T.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,-(y0+y1)/2,(z0+z1)/2)
}
function _screwHead(x,y,z,r){
 return [
  new T.CylinderGeometry(r*1.15,r*1.15,.5,20).rotateX(Math.PI/2).translate(x,-y,z+.25),
  new T.CylinderGeometry(r*.8,r,1.7,20).rotateX(Math.PI/2).translate(x,-y,z+1.35)
 ]
}
function _buildPlc(root){
 for(const id of ['plcIn','plcOut']){
  const g=G[id+'Cover'];if(!g)continue;
  const hingeY=id==='plcIn'?100:146,pivot=new T.Group();
  pivot.position.set(0,-hingeY,64);
  for(const m of [...g.children]){
   m.position.set(0,hingeY,-64);m.userData.coverId=id;pivot.add(m)
  }
  root.add(pivot);coverById[id].mesh=pivot
 }
}
function _buildCartridge(root){
 const parts=_carve(root,(mat,v)=>{
  const cx=(v[0][0]+v[1][0]+v[2][0])/3,cy=(v[0][1]+v[1][1]+v[2][1])/3,cz=(v[0][2]+v[1][2]+v[2][2])/3;
  if(['white','ink','decal'].includes(mat)&&cx>11&&cx<39&&cy>830&&cy<840&&cz>34.5)return 'fuseCap';
  if(cx<8.5||cx>31.5||cy<791||cy>880)return null;
  if(['black','ink','brass'].includes(mat)&&cy>816&&cy<855&&cz>11.9&&cz<18.9)return 'cart';
  if(mat==='ink'&&cy>=854&&cy<=862&&cz>=14.5&&cz<=15.2)return 'cart';
  if(mat==='glass'&&cx>15&&cx<25&&cy>824&&cy<848&&cz>17.2&&cz<19.2)return 'cart';
  const zs=v.map(p=>p[2]);
  if(mat==='brass'&&Math.min(...zs)>=13.65&&Math.max(...zs)<=15.05&&(Math.max(...zs)>13.73||Math.hypot(cx-20,Math.min(Math.abs(cy-801.5),Math.abs(cy-869.5)))>8.55))return 'cart';
  return null
 });
 for(const m of parts.fuseCap||[]){m.userData.coverId='fuse';coverById.fuse.mesh?.add(m)}
 const g=new T.Group();
 for(const m of parts.cart||[])g.add(m);
 root.add(g);hardware.cartridge=g
}
// The motor is foot-mounted: two aluminium angles screwed to its sides and bolted to the bench.
// They stay behind the flange face, clear of everything that turns on the shaft, and narrow enough
// (14.5 mm) to sit between the motor and the phase cable that runs along its left side.
function _motorFeet(){
 const root=G.motor;if(!root)return;
 // Welded, painted 130-frame foot-and-face bracket: bolted through the four flange
 // holes (145 mm bolt circle), registered on the pilot, slotted feet on the bench.
 const bracket=[],steel=[],dark=[],flat=g=>g.index?g.toNonIndexed():g;
 const CX=547,CZ=52.2,HOLE=51.3,FACE=1115,FRONT=1123,BASE=-12.25,TOP=BASE+6,HALF=80.5;
 // Extrusion from 0 to h along +Z; b > 0 chamfers both faces without growing the outline.
 const slab=(shape,h,b=0,seg=48)=>new T.ExtrudeGeometry(shape,{depth:h-2*b,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:1,curveSegments:seg}).translate(0,0,b);
 const disc=(r,x=0,y=0)=>new T.Shape().absarc(x,y,r,0,Math.PI*2);
 const hole=(x,y,r)=>new T.Path().absarc(x,y,r,0,Math.PI*2,true);
 // Closed outline with softened corners.
 const soft=(pts,r)=>{
  const sh=new T.Shape(),v=pts.map(p=>new T.Vector2(...p)),n=v.length;
  for(let i=0;i<n;i++){
   const c=v[i],p=v[(i+n-1)%n],q=v[(i+1)%n],d=Math.min(r,c.distanceTo(p)/2,c.distanceTo(q)/2);
   const u=p.clone().sub(c).setLength(d).add(c),w=q.clone().sub(c).setLength(d).add(c);
   sh[i?'lineTo':'moveTo'](u.x,u.y);sh.quadraticCurveTo(c.x,c.y,w.x,w.y)
  }
  sh.closePath();return sh
 };
 // Washer, split spring washer and chamfered socket-head screw stacked along one axis.
 const screw=(x,y,z,axis,wr,hr,h)=>{
  let at=0;
  const add=(list,g)=>{if(axis==='y')g.rotateX(Math.PI/2);list.push(flat(g.translate(x,y,z)))};
  const flatWasher=disc(wr);flatWasher.holes.push(hole(0,0,hr*.66));
  add(steel,slab(flatWasher,1,.2));at=1;
  const split=new T.Shape().absarc(0,0,hr*1.06,.14,Math.PI*2-.14);split.absarc(0,0,hr*.64,Math.PI*2-.14,.14,true);
  add(steel,slab(split,1.2,.3).translate(0,0,at));at+=1.2;
  add(dark,new T.CircleGeometry(hr*.62,24).translate(0,0,at+h*.42+.02));
  add(steel,new T.CylinderGeometry(hr,hr,h*.42,32).rotateX(Math.PI/2).translate(0,0,at+h*.21));
  const rim=disc(hr),hex=new T.Path();
  for(let i=0;i<6;i++){const k=-i*Math.PI/3;hex[i?'lineTo':'moveTo'](hr*.55*Math.cos(k),hr*.55*Math.sin(k))}
  rim.holes.push(hex);add(steel,slab(rim,h*.58,.45,32).translate(0,0,at+h*.42))
 };
 // Face plate: layers give the flange screws real counterbores.
 const plate=(from,to,boltR,relief,b)=>{
  const sh=soft([[CX-HALF,BASE],[CX+HALF,BASE],[CX+HALF,104],[CX+HALF-17,121],[CX-HALF+17,121],[CX-HALF,104]],b?5:5);
  sh.holes.push(hole(CX,CZ,55.5));
  for(const sx of [-1,1])for(const sz of [-1,1]){
   sh.holes.push(hole(CX+sx*HOLE,CZ+sz*HOLE,boltR));
   // Blind pockets on the motor side clear its own face screws.
   if(relief)sh.holes.push(hole(CX+sx*51.4,CZ+sz*37,5.8))
  }
  bracket.push(flat(slab(sh,to-from,b,96).rotateX(Math.PI/2).translate(0,-from,0)))
 };
 plate(FACE,FACE+3.5,4.4,true,0);plate(FACE+3.5,FACE+6,7.4,true,0);plate(FACE+5.2,FRONT,7.4,false,.8);
 for(const sx of [-1,1])for(const sz of [-1,1])screw(CX+sx*HOLE,-(FACE+3.5),CZ+sz*HOLE,'y',6.9,6.2,6.4);
 // Weld bead with the slight ripple of a hand-laid fillet.
 const weld=(from,to)=>{
  const p=new T.Vector3(...from),q=new T.Vector3(...to),n=Math.max(8,Math.round(p.distanceTo(q)/1.1));
  const g=new T.TubeGeometry(new T.LineCurve3(p,q),n,1.15,10),pos=g.attributes.position,c=new T.Vector3(),v=new T.Vector3();
  for(let i=0;i<=n;i++){
   c.lerpVectors(p,q,i/n);const k=i===0||i===n?.45:1+.17*Math.sin(i*2.4);
   for(let j=0;j<=10;j++){const m=i*11+j;v.fromBufferAttribute(pos,m).sub(c).multiplyScalar(k).add(c);pos.setXYZ(m,v.x,v.y,v.z)}
  }
  bracket.push(flat(g))
 };
 const basis=new T.Matrix4().makeBasis(new T.Vector3(0,-1,0),new T.Vector3(0,0,1),new T.Vector3(-1,0,0));
 for(const s of [-1,1]){
  const X=u=>CX+s*u;
  // Foot with a rounded tail and two adjustment slots.
  const foot=new T.Shape();
  foot.moveTo(X(67.5),-FACE);foot.lineTo(X(80.5),-FACE);foot.lineTo(X(80.5),-1030);
  foot.absarc(X(74),-1030,6.5,s>0?0:Math.PI,s>0?Math.PI:0,s<0);foot.lineTo(X(67.5),-FACE);
  for(const y of [1036,1094]){
   const slot=new T.Path(),x=X(76.4);
   slot.absarc(x,-y+4.2,2.3,0,Math.PI,false);slot.absarc(x,-y-4.2,2.3,Math.PI,Math.PI*2,false);slot.closePath();
   foot.holes.push(slot)
  }
  bracket.push(flat(slab(foot,TOP-BASE,.8).translate(0,0,BASE)));
  for(const y of [1036,1094])screw(X(76.4),-y,TOP,'z',4,3.4,4);
  // Curved gusset.
  const rib=new T.Shape();
  rib.moveTo(FACE,TOP-.5);rib.lineTo(FACE,80);rib.lineTo(FACE-7,80);
  rib.quadraticCurveTo(FACE-17,22,1056,TOP+4);rib.lineTo(1052,TOP-.5);
  bracket.push(flat(slab(rib,3.5,.6).applyMatrix4(basis).translate(Math.max(X(67.5),X(71)),0,0)));
  weld([X(71),-1054,TOP],[X(71),-FACE,TOP]);
  weld([X(71),-FACE,TOP],[X(71),-FACE,78]);
  weld([X(71),-FACE,TOP],[X(79.5),-FACE,TOP]);
 }
 for(const [mat,parts] of [['paintFe',bracket],['turned.steel',steel],['black',dark]]){const mesh=_solidMesh(root,mat,parts);mesh.name='motorBracket';root.add(mesh)}
 // Only a fitted shaft load needs the motor held down.
 window._evShowMotorBracket(!!G.shaft?.getObjectByName('shaftLoadRot'));
}
window._evShowMotorBracket=on=>{
 for(const o of G.motor?.children||[])if(o.name==='motorBracket')o.visible=on
};
// ---- Ratings printed on the parts follow the fitted fuse and breaker
const ratingPrints=[];
function _print(host,x,y,z,w,h,color,text,bg){
 const canvas=document.createElement('canvas');canvas.width=Math.round(w*20);canvas.height=Math.round(h*20);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,transparent:!bg,depthWrite:!!bg,roughness:.58,polygonOffset:true,polygonOffsetFactor:-2}));
 mesh.position.set(x,y,z);mesh.raycast=()=>{};mesh.receiveShadow=true;mesh.name='ratingPrint';host.add(mesh);
 ratingPrints.push({canvas,map,color,text,bg:bg||'',shown:''});
}
// Drop the lettering baked into the model inside a box (world mm), so it can be printed live.
function _eraseInk(root,x0,x1,y0,y1,z0,z1){
 for(const mesh of root.children){
  if(!mesh.isMesh||mesh.userData.mat!=='ink'||!mesh.geometry.index)continue;
  const p=mesh.geometry.attributes.position,i=mesh.geometry.index.array,keep=[];
  for(let t=0;t<i.length;t+=3){
   let x=0,y=0,z=0;for(let k=0;k<3;k++){const v=i[t+k];x+=p.getX(v)/3;y+=p.getY(v)/3;z+=p.getZ(v)/3}
   if(!(x>x0&&x<x1&&y>y0&&y<y1&&z>z0&&z<z1))keep.push(i[t],i[t+1],i[t+2]);
  }
  if(keep.length<i.length)mesh.geometry.setIndex(keep);
 }
}
function _ratingPrints(){
 if(ratingPrints.length||!G['']||!hardware.cartridge)return;
 _eraseInk(G[''],44,70,-838,-832,-.5,1);
 _eraseInk(hardware.cartridge,12,28,-862,-853.8,14,16);
 _print(G[''],58,-835,.22,28,6,'#1f242b',()=>'F1  '+(wiring.fuseRating||50)+' A','#edece6');
 _print(hardware.cartridge,20,-858,15.02,12,4.6,'#665c48',()=>(wiring.fuseRating||50)+'A');
 _print(G[''],25,-260,67.1,13,5.2,'#2a2f36',()=>'C'+(wiring.breakerRating||63));
 _print(G[''],43,-260,67.1,13,5.2,'#2a2f36',()=>'DC');
}
window._evSyncRatings=()=>{
 let painted=false;
 for(const p of ratingPrints){
  const text=p.text();if(text===p.shown)continue;p.shown=text;
  const c=p.canvas.getContext('2d'),w=p.canvas.width,h=p.canvas.height;
  c.clearRect(0,0,w,h);
  if(p.bg){c.fillStyle=p.bg;c.fillRect(0,0,w,h);c.strokeStyle='rgba(0,0,0,.14)';c.lineWidth=3;c.strokeRect(1.5,1.5,w-3,h-3);}
  c.fillStyle=p.color;c.font='bold '+Math.round(h*(p.bg?.64:.82))+'px Arial';c.textAlign='center';c.textBaseline='middle';
  c.fillText(text,w/2,h*.54,w*.92);p.map.needsUpdate=true;painted=true;
 }
 if(painted&&typeof dirty!=='undefined')dirty=true;
};
function prepareHardware(root){
 _buildPlc(root);_buildCartridge(root);paintCartridge(hardware.cartPhase=wiring.fuseOut?1:0);
 _motorFeet();_ratingPrints();window._evSyncRatings();scene.updateMatrixWorld(true)
}
// The blade clears the top of its posts and stays there, between the posts and the lifted ring lugs.
const CART_LIFT=15.4;
const fuseLeads=()=>terminals.filter(t=>!t.fixed&&!t.group&&coverForTerminal(target(t))==='fuse');
// A pulled fuse is lifted off its studs and tossed onto the bench beside the panel, where it stays.
// [x, y, turn] of each landing spot: deliberately uneven, so it reads as something left lying about.
const FUSE_C=new T.Vector3(20,-835.5,15.25),FUSE_REST_Z=-9.05;
const FUSE_LIES=[[-62,-818,0.62],[-171,-814,-0.59],[-91,-747,1.08],[-97,-932,0.93],[-147,-866,-0.93],[-84,-900,1.08],[-85,-845,0.61]],FUSE_KEPT=6;
// How a tossed fuse lands depends on the bench under it: arc height, bounces, slide along the throw, tumbles.
// The plain grey backdrop has nothing to leave things on, so there it just drifts aside and fades out.
const FUSE_BENCH={wood:{arc:16,bounce:2.4,hops:1,slide:0,roll:1},steel:{arc:18,bounce:3.6,hops:2,slide:11,roll:1},
 dark:{arc:13,bounce:1.3,hops:1,slide:4,roll:1},esd:{arc:9,bounce:0,hops:0,slide:0,roll:0},gray:{fade:true}};
const fuseBench=()=>FUSE_BENCH[typeof EV_PREFS!=='undefined'&&EV_PREFS.workbench]||FUSE_BENCH.wood;
function fusePose(u){
 const b=fuseBench(),q=new T.Quaternion(),at=FUSE_C.clone();let alpha=1;
 if(hardware.fuseFresh){ // slid in under the lifted nuts, then lowered onto the studs
  const down=clamp(u/.45,0,1),out=clamp((u-.45)/.55,0,1);
  at.x-=64*out;at.z+=CART_LIFT*down+14*out*out;alpha=1-clamp((u-.85)/.15,0,1)
 }
 else if(b.fade){
  const lift=clamp(u/.4,0,1),f=clamp((u-.4)/.6,0,1);
  at.z+=CART_LIFT*lift*(2-lift)+8*f;at.x-=22*f*f;alpha=1-f*f*(3-2*f)
 }else{
  const [x,y,turn]=FUSE_LIES[(hardware.tossed||0)%FUSE_LIES.length];
  const lift=clamp(u/.3,0,1),f=clamp((u-.3)/.48,0,1),r=clamp((u-.78)/.22,0,1);
  const dx=x-FUSE_C.x,dy=y-FUSE_C.y,len=Math.hypot(dx,dy),slid=b.slide*r*(2-r)/len,go=f-b.slide/len*f+slid;
  at.x+=dx*go;at.y+=dy*go;
  if(!f)at.z+=CART_LIFT*lift*(2-lift);
  else at.z=(FUSE_C.z+CART_LIFT)+(FUSE_REST_Z-FUSE_C.z-CART_LIFT)*f*f+b.arc*Math.sin(Math.PI*f);
  const hop=b.hops?Math.abs(Math.sin(Math.PI*b.hops*r))*(1-r*.6):0;at.z+=b.bounce*hop;
  q.setFromAxisAngle(new T.Vector3(0,0,1),turn*f+(b.slide?.22*r*(2-r):0)+.05*b.bounce*hop);
  if(b.roll)q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI*2*f*(2-f)))
 }
 return {q,p:at.sub(FUSE_C.clone().applyQuaternion(q)),alpha}
}
// Fading needs its own material copies; the originals are shared with the rest of the scene.
function fadeFuse(o,alpha){
 o?.traverse(m=>{
  if(!m.isMesh)return;
  const own=m.userData.solidMat;
  if(alpha>=1){if(own){m.material.dispose();m.material=own;m.userData.solidMat=null}return}
  if(!own){const c=m.material.clone();c.onBeforeCompile=m.material.onBeforeCompile;c.customProgramCacheKey=m.material.customProgramCacheKey;c.transparent=true;c.userData.full=m.material.opacity;m.userData.solidMat=m.material;m.material=c}
  m.material.opacity=m.material.userData.full*alpha;m.material.visible=alpha>.01
 })
}
function placeFuse(o,pose){
 const home=o.userData.home??=o.position.clone();
 o.quaternion.copy(pose.q);o.position.copy(home).applyQuaternion(pose.q).add(pose.p);o.updateMatrixWorld()
}
function paintCartridge(u){
 hardware.cartLift=u;const g=hardware.cartridge;if(!g)return;
 const pose=hardware.fusePose=fusePose(u);
 placeFuse(g,pose);fadeFuse(g,pose.alpha);if(G.fuseLink){placeFuse(G.fuseLink,pose);fadeFuse(G.fuseLink,pose.alpha)}
}
// The blown one stays on the bench when its replacement goes in.
function leaveSpentFuse(){
 const g=hardware.cartridge;if(!g||fuseBench().fade)return; // on grey it has already faded away
 const old=new T.Group(),list=hardware.spent??=[];
 old.add(g.clone(true));const link=typeof fuseFx!=='undefined'?fuseFx?.spentLink?.():null;
 if(link){old.userData.spentLink=link;const h=new T.Group();h.add(link);placeFuse(h,fusePose(1));old.add(h)}
 g.parent.add(old);list.push(old);hardware.tossed=(hardware.tossed||0)+1;
 // Past a handful the oldest melts away while the eye is on the one now flying.
 if(list.length>FUSE_KEPT){const o=list.shift();(hardware.fading??=[]).push({o,t0:performance.now()})}
}
function disposeSpentFuse(o){
 // The cartridge clone shares its meshes' resources with the live fuse.
 // Only the link, soot texture and temporary fade materials belong to this copy.
 o.removeFromParent();
 const materials=new Set();
 o.traverse(m=>{if(m.userData.solidMat)materials.add(m.material)});
 o.userData.spentLink?.traverse(m=>{
  if(!m.isMesh)return;
  m.geometry.dispose();
  const mat=m.userData.solidMat||m.material;
  mat.map?.dispose();materials.add(mat)
 });
 for(const mat of materials)mat.dispose()
}
function clearSpentFuses(){
 for(const o of hardware.spent||[])disposeSpentFuse(o);
 for(const f of hardware.fading||[])disposeSpentFuse(f.o);
 hardware.fading=[];
 hardware.spent=[];hardware.tossed=0;hardware.fuseFresh=false;
 hardware.refit=null;hardware.seating=false;hardware.cartAt=0;
 if(hardware.cartridge)paintCartridge(hardware.cartPhase=wiring.fuseOut?1:0);
 dirty=true;if(renderer?.shadowMap)renderer.shadowMap.needsUpdate=true
}
window.clearSpentFuses=clearSpentFuses;
function stepCartridge(dt,still){
 for(const f of [...(hardware.fading||[])]){
  const a=still?0:1-clamp((performance.now()-f.t0)/1400,0,1);fadeFuse(f.o,a);dirty=true;
  if(!a){disposeSpentFuse(f.o);hardware.fading.splice(hardware.fading.indexOf(f),1)}
 }
 // Changing the backdrop re-lays whatever is lying about.
 const bench=typeof EV_PREFS!=='undefined'?EV_PREFS.workbench:'';
 if(bench!==hardware.bench){
  hardware.bench=bench;for(const o of hardware.spent||[])o.visible=!fuseBench().fade;
  if(hardware.cartridge)paintCartridge(hardware.fuseFresh?_hand(hardware.cartPhase):hardware.cartPhase);dirty=true
 }
 const goal=wiring.fuseOut?1:0,f=hardware.cartPhase;
 // Nuts and lugs first on the way out, the cartridge first on the way in.
 if(!goal&&!f&&hardware.refit){
  const back=hardware.refit;hardware.refit=null;
  for(const t of back)if(!parked.has(t)&&coverForTerminal(target(t))==='fuse')wiring.open.delete(t.id);
  changed(true);refreshSockets()
 }
 if(f===goal)return;
 if(!still&&performance.now()<(hardware.cartAt||0)){dirty=true;return}
 hardware.cartPhase=still?goal:_toward(f,goal,(dt||0)/(hardware.fuseFresh?.7:fuseBench().fade?.9:1.1)); // slow enough to watch it go
 if(goal&&!still&&!hardware.fuseFresh&&!fuseBench().fade&&f<.78&&hardware.cartPhase>=.78){
  soundHardware('fuseLand',-.32)
 }
 if(!goal&&f>.15&&hardware.cartPhase<=.15&&hardware.seating){
  soundHardware('insert',-.28);hardware.seating=false
 }
 paintCartridge(hardware.fuseFresh?_hand(hardware.cartPhase):hardware.cartPhase);dirty=renderer.shadowMap.needsUpdate=true;
 if(!hardware.cartPhase)hardware.fuseFresh=false
}
// The stage hides the toast, so a refused pull lifts it for as long as the message lasts.
function showNotice(){
 const n=document.getElementById('notice');if(!n)return;
 n.style.setProperty('display','block','important');
 clearTimeout(n._t);n._t=setTimeout(()=>n.style.removeProperty('display'),2400)
}
function toggleCartridge(){
 if(!isCoverRemoved('fuse')){warn('Remove the fuse cover first.');return false}
 if(ev.hw.breakerA2){guide('Turn the breaker off first.');showNotice();return false}
 if(hardware.cartPhase>0&&hardware.cartPhase<1)return false; // still in motion: let it settle first
 if(wiring.fuseOut&&wiring.blown){leaveSpentFuse();hardware.fuseFresh=true;paintCartridge(hardware.cartPhase=1)}
 wiring.fuseOut=!wiring.fuseOut;
 const replaced=!wiring.fuseOut&&wiring.blown;
 if(replaced){wiring.blown=false;wiring.fuseHeat=0}
 hardware.seating=!wiring.fuseOut;
 if(wiring.fuseOut)soundHardware('extract',-.28);
 const on=fuseLeads().filter(t=>!wiring.open.has(t.id));
 hardware.refit=[...new Set([...(hardware.refit||[]),...on])];
 hardware.cartAt=hardware.refit.length?performance.now()+1250:0;
 for(const t of on)wiring.open.add(t.id);
 // A cartridge is not a wire edit. Avoid the extra lug sound in changed().
 syncNet();applyLeads();dirty=true;update();labStatus();
 if(typeof refreshSockets==='function')refreshSockets(); // the dock button follows a pull made on the 3D part
 warn(wiring.fuseOut?'Fuse removed.':replaced?'New '+(wiring.fuseRating||50)+' A fuse installed.':'Fuse installed.');
 return true
}
// A removed cover goes back on with a tap on its centre strip. The fuse centre is the cartridge,
// and an open PLC lid is tapped directly. A nearer terminal always wins.
function hardwareHit(x,y){
 if(px<.45||!coverState.ready)return null;
 const near=socketHit(x,y),nd=near?socketDist:Infinity;
 if(isCoverRemoved('fuse')){
  const at=FUSE_C.clone().setZ(17);if(hardware.fusePose?.alpha>.01)at.applyQuaternion(hardware.fusePose.q).add(hardware.fusePose.p);
  const [u,v]=project(V(at.x,at.y,at.z)),d=Math.hypot(x-u,y-v);
  if(d<clamp(px*8,10,34)&&d<nd)return 'cartridge';
  if(!near&&hardware.cartridge){
   const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x/W*2-1,1-y/H*2),cam);
   if(ray.intersectObjects([hardware.cartridge,G.fuseLink].filter(Boolean),true).length)return 'cartridge'
  }
 }
 const lids=COVERS.filter(c=>(c.parent==='plc'||c.explode)&&coverState.removed.has(c.id)&&c.mesh).map(c=>c.mesh);
 if(lids.length&&!near){
  const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x/W*2-1,1-y/H*2),cam);
  const hit=ray.intersectObjects(lids,true)[0];
  if(hit?.object?.userData?.coverId)return 'cover:'+hit.object.userData.coverId
 }
 let best=null,dist=clamp(px*6,10,30);
 for(const c of COVERS){
  if(c.parent==='plc'||c.explode||c.id==='fuse'||!coverState.removed.has(c.id))continue;
  const p=coverWorldCenter(c);p.z=c.exclude?(c.exclude[4]+c.exclude[5])/2:c.center[2]-4;
  const [u,v]=project(p),d=Math.hypot(x-u,y-v);
  if(d<dist&&d<nd){best=c.id;dist=d}
 }
 return best?'cover:'+best:null
}
