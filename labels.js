// label coordinates in panel mm. Names stay the same pixel size at every zoom.
const tags={},nameTags=[];
function legend(k,text,point,minPx=0,side=1,parent=''){
 const input=!!captions[k],el=document.createElement('button');
 if(input)tags[k]=el;
 el.type='button';el.title='Focus - '+text;el.onclick=()=>{const d=deviceOfTag(k);if(d)openDevice(d,k);else focusPart(k)};
 el.className='nameTag';el.textContent=text;el.hidden=true;$('labels').append(el);
 nameTags.push({k,el,point,minPx,side,parent});
}
for(const [k,name,minPx,side] of [
 ['breaker','Breaker',0,-1],['start','Start',0,-1],['pedal','Throttle',0,-1],['brake','Brake',0,1],
 ['mc','Contactor',.48,1],['ssr','SSR',.48,-1],['dial','Flasher',.58,-1],
 ['D','Drive',.55,-1],['N','Neutral',.55,-1],['R','Reverse',.55,-1],['light','Headlight',.55,1],['turn','Turn',.55,1],['hazard','Hazard',.55,1]
])legend(k,name,null,minPx,side);
for(const [k,text,x,y,z,min,side,body] of [
 ['motor','Motor',547,1033,127,.56,-1,'motor'],['plc','PLC',211,120,69,.4,1],
 ['ctrl','Motor controller',221,1066,43,.5,1],['bat1','Battery 1',48,-345,51,.32,-1,'bat1'],['bat2','Battery 2',153,-345,51,.32,1,'bat2'],
 ['v1','Diode',36,126,17,.62,-1],['bus','DC/DC',184,480,32,.56,1],['f1','Fuse',20,842,36,.4,-1],
 ['a6','Turn relay',179,289,37,.48,1],['b8','Drive relay',302,763,38,.5,1],
 ['a8','TB8 · DC Bus',255,394,34,.62,1],['a12','TB12 · Link',349,594,22,.46,1],['b7','TB7 · Control',203,764,34,.55,-1],
 ['tb1','TB1',62,26,27,.68,1],['tb2','TB2',62,409,27,.62,-1],['tb3','TB3',62,696,27,.68,-1],['tb4','TB4',61,1058,27,.76,-1],
 ['tb5','TB5 · Pedal',430,728,22,.52,1],['tb5b','TB5B · Brake',540,728,22,.52,1],['tb6','TB6 · Hall',430,833,22,.52,1],
 ['xt1plug','XT90 · 1',52,-98,12,.68,-1,'xt1plug'],['xt2plug','XT90 · 2',81,-98,12,.68,1,'xt2plug'],
 ['pre','Precharge',149,1059,39,1.05,-1],['shaftTip','Shaft',547,1160,52,.62,1,'motor'],
 ['linkage','Linkage',934,964,32,1.8,1,'foot'],['roller','Limit switch',1041,971,16,1.25,1,'limit'],
 ...['Hall','Drive','Pedal'].map((n,i)=>['socket'+i,n+' plug',258+i*31,899,26,1.15,i===0?-1:1,'socket'+i]),
 ...['Power','Start','D','N','R','Brake','Headlight','Reverse','Left','Right'].map((n,i)=>{
  const j=i<2?0:i<5?1:i<8?2:3;
  return ['lamp'+i,n,828+102*j,(j===0||j===3?266:253)+56*(i-[0,2,5,8][j]),66,.54,j<2?-1:1,'box'+(3+j)]
 }),
 ...['Start box','Gear box','Switch box','Status','Gear lamps','Lighting','Signals'].map((n,i)=>['case'+i,n,[470,572,674,828,930,1032,1134][i],i===0||i===3||i===6?230:221,46,1.22,1,'box'+i]),
 ...['Left','Right'].map((n,i)=>['chA'+i,n,179,300.58-7.62*i,37,3.1,i%2?1:-1]),
 ...['FWD','REV','Brake'].map((n,i)=>['chB'+i,n,290.72+7.62*i,763,37,3.1,i<2?-1:1]),
 ['bridge13','13–14',210,297,22,2.5,1],['coilBridge','GND · 1–4',150,289,22,2.5,-1],['b8coil','GND · 1–4',302,734,22,2.5,-1],['b8out','13–15',298,793,22,2.5,1],
 ['posBar','+24 V',239,458,21,1.5,-1],['negBar','GND',239,356,21,1.5,-1]
])legend(k,text,V(x,-y,z),min,side,body);
// Plan dimensions in scene mm. The same anchors drive label, pick and framing.
const sizes={plc:[196,110],ctrl:[130,165],bat1:[95,322],bat2:[95,322],v1:[52,74],bus:[105,82],f1:[38,155],
 a6:[68,50],b8:[48,70],a8:[45,214],a12:[64,42],b7:[126,44],tb5:[38,44],tb5b:[38,44],tb6:[54,43],
 mc:[83,112],ssr:[50,66],breaker:[44,89],motor:[147,260],pedal:[65,190],brake:[48,113],dial:[41,42]};
function framing(a){
 const {k,point,parent}=a;
 let center=point?point.clone():V(...pts[k]),body=parent||Object.keys(children).find(b=>children[b].includes(k));
 if(body&&G[body])center.add(G[body].position);
 if(body&&(k.startsWith('case')||['motor','brake','pedal'].includes(k))){
  const [x,y,w,h]=bodies[body];
  center.set(x,-y,k==='motor'?70:k==='brake'?16:35).add(G[body].position);
  return {center,size:sizes[k]||[w,h]}
 }
 return {center,size:sizes[k]||(/^tb[1-4]$/.test(k)?[115,45]:[42,44])}
}
// The four engraved section plates on the floor only name an area: they are neither a part nor a zoom target.
const PLATES=[[572,438],[981,438],[547,1211],[988,1211]];
function plateAt(ray){
 const p=ray.intersectPlane(new T.Plane(V(0,0,1),10.625),V());
 return !!p&&PLATES.some(([x,y])=>Math.abs(p.x-x)<=78&&Math.abs(p.y+y)<=19)
}
function partAt(x,y){
 const ray=new T.Raycaster();
 ray.setFromCamera(new T.Vector2(2*x/W-1,1-2*y/H),cam);
 if(plateAt(ray.ray))return;
 let best=Infinity,hit;
 for(const a of nameTags){
  if(!deviceFitted(a.k))continue;
  if(!sizes[a.k]&&!/^(case|tb|lamp|socket|xt)/.test(a.k))continue;
  const {center,size:[w,h]}=framing(a);
  const p=ray.ray.intersectPlane(new T.Plane(V(0,0,1),-center.z),V());
  if(!p)continue;
  const d=Math.max(Math.abs(p.x-center.x)/w,Math.abs(p.y-center.y)/h);
  if(d<=.52&&d<best){best=d;hit=a.k}
 }
 return hit
}
// ---- Views: one rule for every close-up ----
// A shot names what must be seen (points in the scene) and from where (yaw, tilt). It is fitted into the part of the stage
// that nothing covers, never closer than NEAR_MM of visible height, and flown to from wherever the camera is now.
// How to fly and how to fit is common to all; the angle and the share of the picture are each part's own (PART_SHOT, WORK_SHOT,
// OPEN_SHOT):  a device, its opened terminals, the row of the wire in hand, an opened box, a wiring duct.
const NEAR_MM=46;
let flight=null,camSpeed=null,camOwn=false,homeShot=null,homeDue='',lastShot=null;
// The zoom limits are the same scale on the panel whatever preset the view started from.
const zoomLimit=(z,k=view)=>clamp(z,viewHeight(k)*.46/viewHeight('all'),viewHeight(k)/NEAR_MM);
// The visitor has taken the camera: automatic framing holds back until the next thing is opened.
function camByHand(){camOwn=true;homeDue='';lastShot=null}
// The control deck slides away or comes back: the subject slides along to the new middle.
function refitShot(){if(lastShot&&!camOwn)flyShot(shotOf(lastShot.points,lastShot.o),{always:true,dur:460})}
function stageBottomPx(withDock=false){
 const m=document.querySelector('main'),p=$('panel'),bar=$('stage')?.querySelector('.tools');
 const barH=bar?bar.offsetHeight:41;
 const deckH=(typeof desktopDeckMQ!=='undefined'&&desktopDeckMQ?.matches&&m&&!m.classList.contains('deck-off')&&p)?(p.offsetHeight||deckOpenH||0):0;
 return deckH+barH+(withDock?48:0);
}
function frameCenterShift(center,span,angle,withDock=false,yawTo=0){
 if(!H)return center;
 const bot=stageBottomPx(withDock);
 if(bot<=0)return center;
 const d=bot*.5*span/H/Math.max(.45,Math.cos(angle)),out=center.clone();
 out.x+=Math.sin(yawTo)*d;out.y-=Math.cos(yawTo)*d;
 return out
}
// Free part of the stage in pixels: messages above, tool bar and dock below, zoom buttons on the right. While something is
// being rewired the red banner and a message under it can both be up, so their full height is kept free from the start.
function stageRoom(work=false){
 const wide=W>700,l=wide?26:12,r=W-(wide?84:12),t=work?(wide?122:104):wide?64:44,b=Math.max(t+150,H-stageBottomPx(true)-14);
 return {l,r,t,b,w:r-l,h:b-t}
}
// points: scene positions. fill: share of the free stage they take. least: visible height in mm it never goes below.
function shotOf(points,o={}){
 const {yaw:a=0,tilt:q=.2,fill=.7,least=NEAR_MM,work=false}=o,room=stageRoom(work),R=V(Math.cos(a),Math.sin(a),0),U=V(-Math.cos(q)*Math.sin(a),Math.cos(q)*Math.cos(a),Math.sin(q));
 let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z=0;
 for(const p of points){const x=p.dot(R),y=p.dot(U);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);z+=p.z/points.length}
 const scale=Math.min(fill*room.w/Math.max(1,x1-x0),fill*room.h/Math.max(1,y1-y0),room.h/least,H/NEAR_MM);
 // The middle of the points lands in the middle of the free stage; the focus itself stays at their height.
 const x=(x0+x1)/2-((room.l+room.r)/2-W/2)/scale,y=(y0+y1)/2-(H/2-(room.t+room.b)/2)/scale,f=(y-z*Math.sin(q))/Math.cos(q);
 return {center:V(x*Math.cos(a)-f*Math.sin(a),x*Math.sin(a)+f*Math.cos(a),z),mm:H/scale,yaw:a,tilt:q,points,o}
}
// Is it on show already, near enough in size and angle? Then the picture stays still.
function onShow(shot){
 if(flight)return false;
 const room=stageRoom(shot.o.work),k=H/px/shot.mm;
 return k>.72&&k<1.18&&Math.abs(wrapPi(yaw-shot.yaw))<.2&&Math.abs(tilt-shot.tilt)<.16&&shot.points.every(p=>{const [x,y]=project(p);return x>room.l-20&&x<room.r+20&&y>room.t-20&&y<room.b+20})
}
function flyShot(shot,{always=false,dur}={}){
 if(!H||!always&&onShow(shot))return;
 zoomGo=glide=null;camOwn=false;homeDue='';lastShot=shot;
 flyTo(view,shot.center,zoomLimit(viewHeight(view)/shot.mm),shot.yaw,shot.tilt,false,dur)
}
const cornersOf=(x0,x1,y0,y1,z0,z1)=>[x0,x1].flatMap(x=>[y0,y1].flatMap(y=>[z0,z1].map(z=>V(x,-y,z))));
// Where the visitor was before the work on a device began. Done, Esc or a closed cover lead back there, unless the
// camera has been moved by hand meanwhile.
// Which section of the installation a place belongs to; the part last worked on names the one to come back to.
let homeArea='';
const areaAt=(x,y)=>x>470&&y<620?'io':y<0?'bat':x>470?'drive':y<640?'A':'B';
function areaOf(id){
 if(/^(bat|xt)/.test(id))return 'bat';if(/^box/.test(id))return 'io';if(/^(motor|foot|limit)$/.test(id))return 'drive';if(/^socket/.test(id))return 'B';
 const b=DEVICES[id]?.box;return b?areaAt((b[0]+b[3])/2,(b[1]+b[4])/2):''
}
function keepHome(){homeShot??={focus:focus.clone(),mm:H/px,yaw,tilt,view}}
function goHome(h=homeShot,area=homeArea){
 homeShot=null;homeDue='';lastShot=null;if(!h||camOwn||arrange||showPins)return;
 // Whoever came from the overview is left in the section of the part, not sent all the way out again.
 if(area&&h.mm>.7*viewHeight('all')){viewAt(area);return}
 zoomGo=glide=null;flyTo(h.view,h.focus,zoomLimit(viewHeight(h.view)/h.mm,h.view),h.yaw,h.tilt)
}
// Terminals with their cover off. tilt: how far the view leans back towards the side the wires come from.
//  .015 straight down: bolts between high partitions (TB1-4), relays, breaker, contactor. Any lean and the walls hide the screws.
//  .3   clamps that take the wire in from the side (TB5-8, TB12): screw head and wire entry are both seen.
//  .42  PLC: the lid stays on its hinge behind the strip, both screw rows stand in steps in front of it.
//  .38  fuse and motor: the link lifts out between its posts, the lugs lie down in the motor box.
// yaw: where the wires leave to when the cover comes off; the row of a wire in hand turns by itself. still: no closer view.
const WORK_SHOT={
 tb1:{fill:.86},tb2:{fill:.86},tb3:{fill:.86},tb4:{fill:.86},tb5:{fill:.8,tilt:.3},tb5b:{fill:.8,tilt:.3},tb6:{fill:.8,tilt:.3},tb7:{fill:.88,tilt:.3},tb12:{fill:.8,tilt:.3},tb8:{fill:.94,side:1,yaw:Math.PI/2,tilt:.3},
 plcIn:{fill:.9,ends:16,yaw:Math.PI,tilt:.42},plcOut:{fill:.9,ends:16,tilt:.42},turnRelay:{fill:.8,side:1},driveRelay:{fill:.84},
 fuse:{fill:.9,yaw:Math.PI/2,tilt:.38,still:1},motor:{fill:.76,ends:24,yaw:0,tilt:.38},
 breakerPin:{fill:.8},mcPin:{fill:.8},flasherPin:{fill:.7,side:1},diodePin:{fill:.74},controllerPin:{fill:.8},converterPin:{fill:.76},bullets:{fill:.8},fieldPin:{fill:.8}
};
function workShot(id){
 const c=coverById[id],q=WORK_SHOT[id]||{},p=coverWorldCenter(c),w=(c.box[1]-c.box[0])/2,h=(c.box[3]-c.box[2])/2,e=q.ends??20,ex=q.side?e:3,ey=q.side?3:e;
 return shotOf(cornersOf(p.x-w-ex,p.x+w+ex,-p.y-h-ey,-p.y+h+ey,p.z-10,p.z),{tilt:q.tilt||.015,yaw:q.yaw||0,fill:q.fill??.8,least:70,work:true})
}
// Opened boxes are seen from the side, so that every lifted layer stands clear of the next. top: how high they rise.
// One corner view for everything: from the right, half from above.
const DIAGONAL={yaw:.8,tilt:.95};
const OPEN_SHOT={
 box0:{...DIAGONAL,fill:.94,top:262},box1:{...DIAGONAL,fill:.94,top:262},box2:{...DIAGONAL,fill:.94,top:262},box3:{...DIAGONAL,fill:.94,top:262},
 box4:{...DIAGONAL,fill:.94,top:262},box5:{...DIAGONAL,fill:.94,top:262},box6:{...DIAGONAL,fill:.94,top:262},limit:{...DIAGONAL,fill:.86,top:104,right:56}
};
function openShot(id){
 const c=coverById[id],q=OPEN_SHOT[id]||OPEN_SHOT.box1,p=coverWorldCenter(c),w=(c.box[1]-c.box[0])/2,h=(c.box[3]-c.box[2])/2;
 return shotOf(cornersOf(p.x-w,p.x+w+(q.right||0),-p.y-h,-p.y+h,8,q.top),{yaw:q.yaw,tilt:q.tilt,fill:q.fill,least:120,work:true})
}
// A duct lies along the picture, whichever way it runs on the panel.
function ductShot(list){
 const b=new T.Box3();for(const l of list){const q=l.box.clone();if(l.parent)q.translate(l.parent.position);b.union(q)}
 const s=b.getSize(V()),tall=list.length===1&&s.y>1.6*s.x;
 return shotOf(cornersOf(b.min.x,b.max.x,-b.max.y,-b.min.y,Math.max(0,b.min.z),b.max.z),{yaw:tall?-Math.PI/2:0,tilt:.3,fill:.9,least:130})
}
function showDucts(list,open){
 if(open){keepHome();const c=list[0].box.getCenter(V());if(list[0].parent)c.add(list[0].parent.position);homeArea=list.length>1?'':areaAt(c.x,-c.y);flyShot(ductShot(list))}else if(!op&&!ductLids.some(l=>l.open))goHome()
}
// Three-quarter views of the closed parts, by part:
// - Tall / 3D mechanical parts get a sculpted 3/4 studio angle (~28-36 deg)
// - Panel electronics & DIN relays get a balanced 3/4 view (~24-26 deg)
// - Terminal blocks & busbars get a clean near-top-down wiring angle (~12 deg)
// yaw, tilt: flat parts with a printed face stand square to the picture, strips lie the way their wiring view will lie,
// parts whose shape is in their side are seen from the corner. dz: height. fill: share of the free picture; small parts take
// more of it, parts whose cables matter less. least: never closer than this many mm of picture height.
const PART_SHOT={
 breaker:{tilt:.42,yaw:0,dz:84,fill:.8,least:110},plc:{tilt:.36,yaw:0,dz:72,fill:.86,least:120},
 ssr:{tilt:.36,yaw:0,dz:48,fill:.8,least:90},v1:{tilt:.36,yaw:0,dz:48,fill:.7,least:80},dial:{tilt:.42,yaw:0,dz:58,fill:.8,least:80},
 ctrl:{tilt:.4,yaw:0,dz:56,fill:.78,least:150},bus:{tilt:.4,yaw:0,dz:40,fill:.74,least:110},mc:{tilt:.46,yaw:0,dz:132,fill:.86,least:130},
 pre:{tilt:.4,yaw:0,dz:44,fill:.7,least:70},f1:{tilt:.38,yaw:Math.PI/2,dz:46,fill:.86,least:90},
 a6:{tilt:.3,yaw:0,dz:48,fill:.78,least:80},b8:{tilt:.3,yaw:0,dz:48,fill:.78,least:80},
 a8:{tilt:.3,yaw:Math.PI/2,dz:46,fill:.94,least:110},b7:{tilt:.3,yaw:0,dz:46,fill:.9,least:90},a12:{tilt:.3,yaw:0,dz:46,fill:.76,least:80},
 tb1:{tilt:.24,yaw:0,dz:36,fill:.8,least:90},tb2:{tilt:.24,yaw:0,dz:36,fill:.8,least:90},tb3:{tilt:.24,yaw:0,dz:36,fill:.8,least:90},tb4:{tilt:.24,yaw:0,dz:36,fill:.8,least:90},
 tb5:{tilt:.3,yaw:0,dz:40,fill:.74,least:80},tb5b:{tilt:.3,yaw:0,dz:40,fill:.74,least:80},tb6:{tilt:.3,yaw:0,dz:40,fill:.74,least:80},
 motor:{...DIAGONAL,dz:135,fill:.84,least:220},shaftTip:{...DIAGONAL,dz:95,fill:.7,least:90},
 pedal:{...DIAGONAL,dz:110,fill:.82,least:180},linkage:{...DIAGONAL,dz:62,fill:.74,least:90},
 brake:{...DIAGONAL,dz:44,fill:.76,least:110},roller:{...DIAGONAL,dz:36,fill:.6,least:70},
 bat1:{tilt:.46,yaw:0,dz:90,fill:.82,least:260},bat2:{tilt:.46,yaw:0,dz:90,fill:.82,least:260},
 xt1plug:{tilt:.4,yaw:0,dz:24,fill:.6,least:90},xt2plug:{tilt:.4,yaw:0,dz:24,fill:.6,least:90},
 socket0:{tilt:.34,yaw:0,dz:34,fill:.62,least:90},socket1:{tilt:.34,yaw:0,dz:34,fill:.62,least:90},socket2:{tilt:.34,yaw:0,dz:34,fill:.62,least:90}
};
function partShotOf(k){
 if(PART_SHOT[k])return PART_SHOT[k];
 if(/^case/.test(k))return {tilt:.5,yaw:0,dz:84,fill:.86,least:150};
 if(/^lamp|^(start|D|N|R|light|turn|hazard)$/.test(k))return {tilt:.5,yaw:0,dz:84,fill:.6,least:90};
 if(/^(ch[AB]|bridge13|coilBridge|b8coil|b8out|posBar|negBar)/.test(k))return {tilt:.24,yaw:0,dz:38,fill:.7,least:80};
 return {tilt:.38,yaw:0,dz:44,fill:.66,least:100}
}
function focusPart(k){
 const a=nameTags.find(t=>t.k===k);if(!a||arrange||showPins)return;
 const {center,size:[w,h]}=framing(a);
 const shot=partShotOf(k);
 const d=DEVICES[deviceOfTag(k)],own=d&&(d.tag===k||d.id===k),b=own&&d.box;
 // On the panel the measured body counts, elsewhere the frame of the name plate.
 const pts=b?cornersOf(b[0],b[3],b[1],b[4],0,b[5]):cornersOf(center.x-w/2,center.x+w/2,-center.y-h/2,-center.y+h/2,0,shot.dz);
 flyShot(shotOf(pts,{yaw:shot.yaw,tilt:shot.tilt,fill:shot.fill,least:shot.least}))
}
// One flight: scale and position are coupled so that the target grows into place, a long way between two close-ups
// draws back a little on the road, and the speed the camera already had is carried over instead of being cut off.
function cameraStep(t){
 if(homeDue&&!flight&&!coverState.phase[homeDue])goHome();
 if(!flight){camSpeed=null;return}
 const a=flight,T=a.dur||580,f=clamp((t-a.start)/T,0,1),was=[focus.x,focus.y,focus.z,Math.log(zoom),yaw,tilt];
 const u0=Math.pow(f,.86),s=u0*u0*u0*(u0*(u0*6-15)+10),carry=T*f*(1-f)**3*(1+3*f),v=a.v||[0,0,0,0,0,0];
 const r=a.goal/Math.max(1e-4,a.z);
 zoom=a.z*Math.pow(r,s)*Math.exp(-(a.hop||0)*16*s*s*(1-s)*(1-s)+v[3]*carry);
 const u=Math.abs(r-1)<1e-3?s:(1-Math.pow(r,-s))/(1-1/r);
 focus.lerpVectors(a.from,a.center,.32*s+.68*u);focus.x+=v[0]*carry;focus.y+=v[1]*carry;focus.z+=v[2]*carry;
 const dy=wrapPi((a.yawTo??0)-a.yaw);
 yaw=a.yaw+dy*s+v[4]*carry;tilt=clamp(a.tilt+(a.angle-a.tilt)*s+v[5]*carry,.015,1.37);
 const dt=t-(a.last??a.start);a.last=t;
 if(dt>2){const now=[focus.x,focus.y,focus.z,Math.log(zoom),yaw,tilt];camSpeed=now.map((q,i)=>(q-was[i])/dt)}
 if(f===1){flight=null;camSpeed=null}
 updateCam()
}
const ruler=document.createElement('canvas').getContext('2d');ruler.font='600 9px Arial';
for(const a of nameTags)a.w=Math.ceil(ruler.measureText(a.el.textContent).width)+7;
let analogBrakeLabels=false;
window._evSyncBrakeLabels=isAn=>{
 analogBrakeLabels=!!isAn;
 const trL=s=>typeof EV_I18N==='object'&&EV_I18N?EV_I18N.t(s):s;
 const rTag=nameTags.find(a=>a.k==='roller');
 if(rTag){
  const lbl=isAn?'Brake pedal':'Limit switch';
  rTag.el.textContent=trL(lbl);
  rTag.el.title=trL('Focus - '+lbl);
  rTag.w=Math.ceil(ruler.measureText(rTag.el.textContent).width)+7;
  rTag.point.set(isAn?1052:1041,isAn?-978:-971,isAn?30:16);
 }
 const bTag=nameTags.find(a=>a.k==='tb5b');
 if(bTag){
  bTag.el.textContent=trL('TB5B · Brake');
  bTag.w=Math.ceil(ruler.measureText(bTag.el.textContent).width)+7;
 }
 oldLayout='';
 if(typeof place==='function')place();
};
if(typeof EV_I18N==='object'&&EV_I18N?.onChange)EV_I18N.onChange(()=>window._evSyncBrakeLabels(analogBrakeLabels));
let oldLayout='';
function place(){
 placeMarker();
 const show=labels&&!arrange&&!showPins&&!editing;
 const density=typeof EV_PREFS==='object'&&EV_PREFS?EV_PREFS.labelDensity:'auto';
 const diodeOn=typeof ev!=='object'||ev?.specs?.diodeInstalled!==false;
 const bottom=stageBottomPx(false);
 const cache=[!!boxView,bottom,density,analogBrakeLabels,diodeOn,W,H,px,yaw,tilt,focus.x,focus.y,focus.z,show,...boxes.map(b=>b.lift.cap|0),...Object.values(motion).map(m=>m.pos.toArray().map(Math.round)),...['pedal','brake'].map(k=>(k==='brake'?G[k]?.rotation.z:G[k]?.rotation.x)?.toFixed(2)),...wiring.open].join();
 if(cache===oldLayout)return;oldLayout=cache;
 const used=[];
 const visible=[];
 for(const a of nameTags){
  const {k,point,minPx,parent}=a;
  if(k==='tb5b'&&!analogBrakeLabels)continue;
  if(k==='roller'&&analogBrakeLabels)continue;
  if(k==='v1'&&!diodeOn)continue;
  const effMin=density==='minimal'?(minPx===0?0:99):density==='all'?(minPx<=.85?0:minPx*.5):minPx;
  if(!show||px<effMin||(G[k]?.visible===false&&!(k==='brake'&&analogBrakeLabels)))continue;if(boxView&&!openBoxHas(a))continue;
  if(!point&&!G[k])continue;
  const [x,y]=point?project(parent?G[parent]?point.clone().add(G[parent].position):point:point):screen(k);
  if(x<2||y<3||x>W-2||y>H-3)continue;
  visible.push({...a,x,y});
 }
 const placed=new Set();
 for(const {k,el,x,y,w,side} of visible){
  const d=clamp(px*31,15,46);
  for(const [dx,dy] of [...(k.startsWith('socket')?[[0,-1],[0,1]]:[]),[side,0],[-side,0],[side,-1],[side,1],[-side,-1],[-side,1],[0,-1],[0,1]]){
   const l=Math.round(x+dx*(w/2+d*(dy?.73:1))-w/2),t=Math.round(y-6+dy*(15+d*.5));
   if((t<51&&l<215)||l<3||l+w>W-3||t<32||t+14>H-bottom-2)continue;
   if(used.some(([a,b,c,e])=>l<c+4&&l+w>a-4&&t<e+3&&t+14>b-3))continue;
   if(visible.some(p=>p.x>l-8&&p.x<l+w+8&&p.y>t-7&&p.y<t+21))continue;
   el.hidden=false;el.style.transform='translate('+l+'px,'+t+'px)';
   leader(k,x,y,w,l,t);used.push([l,t,l+w,t+14]);placed.add(k);break
  }
 }
 for(const {k,el} of nameTags)if(!placed.has(k)){el.hidden=true;if(leaders[k])leaders[k].style.display='none'}
}
