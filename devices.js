// ---- Devices: what the pointer selects as a whole, and the one that is being worked on ----
// Looking around: a device is outlined as a whole and a click opens it for work. Only push buttons, selectors,
// the accelerator plate and the limit switch lever answer directly. In work: its cover, terminals, fuse and
// levers are outlined and used one by one; everything else still selects as a whole.
let op='';
const DEVICES={};
{
 // Part on the plywood: board box [x0,y0,z0,x1,y1,z1], round the whole part with its feet (review: box.cjs). tag = label that frames it.
 const at=(id,name,box,covers=[],keys=[],tag=id)=>DEVICES[id]={id,name,box,covers,keys,tag};
 at('breaker','Breaker',[15.6,200,3,52.4,290,84],['breakerPin'],['breaker']);
 at('plc','PLC',[156.6,74,7.4,271.4,172,72],['plcIn','plcOut']);
 at('ctrl','Motor controller',[172,1001.2,0,262,1126,44],['controllerPin']);
 at('bus','DC/DC',[145,439,0,223,519,34],['converterPin']);
 at('mc','Contactor',[270.2,1026,4.9,342,1117,134],['mcPin']);
 at('ssr','SSR',[124,1054.8,0,175,1125,45.6],['ssr']);
 at('v1','Diode',[6,84,0,66,166,46],['diodePin']);
 at('f1','Fuse',[1,756.8,0,39,914.2,46],['fuse'],['cartridge']);
 at('a6','Turn relay',[140.1,270.4,6.9,219.9,307.9,48],['turnRelay']);
 at('b8','Drive relay',[283.4,723.6,6.9,320.9,803.4,48],['driveRelay']);
 at('a8','TB8 · DC Bus',[232,298.8,2.8,279,510.6,46],['tb8']);
 at('a12','TB12 · Link',[319.6,571.4,-9.2,377.4,616,46],['tb12']);
 at('b7','TB7 · Control',[140.4,740.9,2.8,269.6,786,46],['tb7']);
 at('tb1','TB1',[4,4,0,121,49,36],['tb1']);at('tb2','TB2',[4,386,0,121,432,36],['tb2']);
 at('tb3','TB3',[4,674,0,121,718,36],['tb3']);at('tb4','TB4',[5,1036,0,120.6,1080,36],['tb4']);
 at('tb5','TB5 · Pedal',[413.8,717.4,-9.2,446.2,762,40],['tb5']);
 at('tb5b','TB5B · Brake',[523.8,717.4,-9.2,556.2,762,40],['tb5b']);at('tb6','TB6 · Hall',[405.2,822.4,-9.2,454.8,867,40],['tb6']);
 at('dial','Flasher',[149,337.5,5,216,368.5,56],['flasherPin'],['dial']);
 // Part that stands or hangs on its own.
 const own=(id,name,tags,covers=[],keys=[],tag=id)=>DEVICES[id]={id,name,tags,covers,keys,tag};
 own('motor','Motor',['motor'],['motor']);
 own('foot','Accelerator',['foot'],[],['pedal'],'pedal');
 own('limit','Limit switch',['limit'],['limit'],['brake'],'brake');
 own('bat1','Battery 1',['bat1']);own('bat2','Battery 2',['bat2']);
 ['Start box','Gear box','Switch box','Status','Gear lamps','Lighting','Signals'].forEach((n,i)=>own('box'+i,n,['box'+i],['box'+i],children['box'+i].filter(k=>captions[k]),'case'+i));
 for(const i of [1,2])own('xt'+i,'XT90 · '+i,['xt'+i+'plug','xt'+i+'socket'],[],[],'xt'+i+'plug');
 ['Hall','Drive','Pedal'].forEach((n,i)=>own('socket'+i,n+' plug',['socket'+i],['bullets']));
}
// The blocking diode can be taken out in Settings; nothing is there to select or open then.
const deviceFitted=id=>id==='tb5b'?ev.specs?.brakeType==='analog':id!=='v1'||typeof ev!=='object'||ev?.specs?.diodeInstalled!==false;
const coverDevice={};for(const d of Object.values(DEVICES))for(const c of d.covers)coverDevice[c]??=d.id;
function deviceOfTag(k){
 if(DEVICES[k])return k;
 const d=Object.values(DEVICES).find(d=>d.tag===k||d.keys.includes(k)||d.tags?.includes(k));if(d)return d.id;
 const a=nameTags.find(t=>t.k===k);
 return {chA:'a6',chB:'b8',bridge13:'a6',coilBridge:'a6',b8coil:'b8',b8out:'b8',posBar:'a8',negBar:'a8',shaftTip:'motor',linkage:'foot',roller:'limit'}[/^ch[AB]/.test(k)?k.slice(0,3):k]||(DEVICES[a?.parent]?a.parent:'')
}
// Which device a picked detail belongs to.
function ownerOf(k){
 if(k.startsWith('slot:')||k.startsWith('plug:')){
  const t=sockets.find(s=>s.id===k.slice(5));if(!t)return '';
  if(t.group)return deviceOfTag(t.group);
  const c=coverForTerminal(t);return c==='bullets'&&op.startsWith('socket')?op:coverDevice[c]||''
 }
 if(k.startsWith('cover:'))return coverDevice[k.slice(6)]||'';
 return deviceOfTag(k)
}
const inWork=cid=>!!op&&(coverDevice[cid]===op||cid==='bullets'&&op.startsWith('socket'));
// The device under the pointer: the one whose space holds the surface that is actually seen there.
function deviceAt(x,y){
 const nx=x/W*2-1,ny=1-y/H*2,all=Object.values(DEVICES).filter(d=>deviceFitted(d.id));
 const box=d=>{
  if(d.box)return d.box;const g=G[d.tags[0]],b=bodies[d.id];if(!g)return null;
  if(!b){d.span??=new T.Box3().setFromObject(g).union(G[d.tags[1]]?new T.Box3().setFromObject(G[d.tags[1]]):new T.Box3());const s=d.span;return [s.min.x-1,-s.max.y-1,s.min.z-1,s.max.x+1,-s.min.y+1,s.max.z+1]}
  const p=g.position;return [b[0]-b[2]/2-6+p.x,b[1]-b[3]/2-6-p.y,-10.6,b[0]+b[2]/2+6+p.x,b[1]+b[3]/2+6-p.y,coverState.removed.has(d.id)?420:190]
 };
 const vol=q=>(q[3]-q[0])*(q[4]-q[1]);
 if(quality&&rt){
  const z=sightDepth(x,y);if(z>=.99999)return '';
  const p=V(nx,ny,2*z-1).unproject(cam);let hit='',size=1e9;
  for(const d of all){const q=box(d);if(q&&p.x>=q[0]&&-p.y>=q[1]&&p.z>=q[2]&&p.x<=q[3]&&-p.y<=q[4]&&p.z<=q[5]&&vol(q)<size){hit=d.id;size=vol(q)}}
  return hit
 }
 const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(nx,ny),cam);let hit='',near=1e9;const at=V();
 for(const d of all){const q=box(d);if(q&&ray.ray.intersectBox(new T.Box3(V(q[0],-q[4],q[2]),V(q[3],-q[1],q[5])),at)){const l=at.distanceTo(ray.ray.origin);if(l<near){near=l;hit=d.id}}}
 return hit
}
// Controls that answer without opening their device first.
const LIVE=['start','D','N','R','hazard','light','turn'];
function controlAt(x,y,touch){
 let best=Infinity,key=null;
 for(const k of LIVE){
  if(!G[k])continue;const [u,v]=screen(k),d=Math.hypot(x-u,y-v);
  if(d<Math.max(touch?14:7,px*16)&&d<best){best=d;key=k}
 }
 if(key)return key;
 const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x/W*2-1,1-y/H*2),cam);
 const hit=ray.intersectObjects([G.foot,G.limit].filter(Boolean),true)[0];
 for(let o=hit?.object;o;o=o.parent){if(o===G.pedal)return 'pedal';if(o===G.brake||o===G.analogBrakePedal)return 'brake'}
 if(touch)for(const k of ['pedal','brake']){const [u,v]=screen(k);if(Math.hypot(x-u,y-v)<26&&px<.8)return k}
 return null
}
function deviceMeshes(id){
 const d=DEVICES[id],out=[],skip=/^(silicone|cable|vinyl|shrink|ply|duct|pvcRail|floor)/;if(!d)return out;
 if(d.tags){for(const t of d.tags)G[t]?.traverseVisible(o=>{if(o.isMesh&&!/^floor/.test(o.userData.mat||''))out.push([o,false])});for(const t of d.tags)for(const w of plugLeads(t))for(const o of G[w]?.children||[])if(o.isMesh)out.push([o,false]);return out}
 const lids=new Set(d.covers.map(c=>coverById[c]?.mesh).filter(Boolean));
 for(const [tag,g] of Object.entries(G)){
  if(!g||g.parent!==scene||bodies[tag]||/^(wire|flex)/.test(tag)||tag==='cover'||tag==='stopper')continue;
  (function walk(o){if(!o.visible)return;if(lids.has(o)){o.traverseVisible(m=>{if(m.isMesh)out.push([m,false])});return}
   if(o.isMesh&&!skip.test(o.userData.mat||'')&&!o.userData.coverId)out.push([o,o.userData.mat==='al'?'railed':'part']);for(const c of o.children)walk(c)})(g)
 }
 return out
}
// ---- Working on one device ----
let openingDevice=false;
function openDevice(id,tag){
 const d=DEVICES[id];if(!d||!deviceFitted(id)||arrange||showPins)return;
 openingDevice=true;
 try{
  if(editing&&coverDevice[editing]!==id)closeSockets();
  const again=op===id;if(!op)keepHome();op=id;homeArea=areaOf(id);setEdge('');hoverMark(null);
  const open=d.covers.find(c=>coverById[c]?.explode&&coverState.removed.has(c));
  // With the cover off already, go straight to the terminals.
  const ready=d.covers.find(c=>isCoverRemoved(c)),bench=ready&&!open&&!coverById[ready].explode&&!coverById[ready].bare&&slotsOf(ready).length;
  if(open)openBoxView(open);else if(!bench&&(!again||tag)){focusPart(opTag=tag&&nameTags.some(t=>t.k===tag)?tag:d.tag);opShot=lastShot&&{op:id,shot:lastShot,W,H}}
  if(ready&&!editing)editCover(ready,!!bench);else if(!editing)deviceDock();
  dirty=true
 }finally{openingDevice=false}
}
// Auto-dismiss the floating device/wiring dock when the camera zooms far out or pans away from the part.
function checkDeviceDistance(){
 if(openingDevice||(!op&&!editing)||(typeof flight!=='undefined'&&flight)||(typeof lead!=='undefined'&&lead)||(typeof dragFrom!=='undefined'&&dragFrom))return;
 const id=op||(typeof coverDevice==='object'&&coverDevice[editing])||'';
 const d=DEVICES[id];if(!d||!H||!px)return;
 const viewH=H/px,refH=opShot?.op===id&&opShot.shot?.mm?opShot.shot.mm:260;
 if(viewH>Math.max(refH*2.35,760)){leaveDevice();return}
 const b=d.box,c=b?V((b[0]+b[3])/2,-(b[1]+b[4])/2,(b[5]||20)/2):pts[d.tag]?V(...pts[d.tag]):null;
 if(c){
  const m=typeof motion==='object'&&motion[id]?.pos;if(m)c.add(m);
  const [u,v]=project(c);
  if(u<-W*.2||u>W*1.2||v<-H*.2||v>H*1.2)leaveDevice();
 }
}
// Back to the close-up the part had before its cover came off.
let opTag='',opShot=null;
function partAgain(){
 closeSockets();boxView=null;
 if(opShot?.op===op&&opShot.W===W&&opShot.H===H)flyShot(opShot.shot);else focusPart(opTag&&deviceOfTag(opTag)===op?opTag:DEVICES[op].tag);
 deviceDock()
}
function leaveDevice(){homeShot=homeDue=lastShot=null;homeArea='';op='';opTag='';closeSockets();hideDock();dirty=true}
function finishDevice(){const h=homeShot,area=homeArea;leaveDevice();goHome(h,area)}
// Something can be rewired here: terminals under a cover, the fuse link, or a plug.
const rewirable=d=>d.covers.some(c=>c==='fuse'||coverById[c]&&slotsOf(c).length)||terminals.some(t=>t.group&&t.group!==''&&(d.tags||[]).includes(t.group));
function deviceDock(){
 const d=DEVICES[op];if(editing)return;
 if(!d||!rewirable(d)){hideDock();return}
 dockAside(false);
 const head=document.createElement('div'),title=document.createElement('strong'),actions=document.createElement('div');
 head.className='dockHead';actions.className='dockActions';title.textContent=title.title=d.name;head.append(title);fillDock(head,actions);
 for(const c of d.covers){
  const q=coverById[c];if(!q||q.fixed)continue;
  const off=isCoverRemoved(c),side=d.covers.length>1?(c==='plcIn'?' · IN':' · OUT'):'';
  if(off)dockButton(actions,'List',()=>editCover(c,!q.explode),'primary','Terminals'+side);
  else dockButton(actions,'Cover off',()=>act('cover:'+c),'primary','Open cover'+side)
 }
 if(typeof openCatalogForDevice==='function'&&catalogItemForDevice(op))dockButton(actions,'Specs',()=>openCatalogForDevice(op),'','Catalog');
 dockButton(actions,'Done',finishDevice)
}
// Redraw an open wiring bar in the new language.
if(typeof EV_I18N==='object'&&EV_I18N?.onChange)EV_I18N.onChange(()=>{if(editing)refreshSockets();else if(op)deviceDock()});
