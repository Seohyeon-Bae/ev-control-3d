'use strict';
const $=id=>document.getElementById(id), T=THREE, ev=new EVSimulatorEngine(),cv=$('webgl'),stage=$('stage'),scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,8000),G={},base={},V=(...a)=>new T.Vector3(...a);
const pts={breaker:[34,-246.5,62.2],dial:[158.4,-349.5,20.4],start:[470,-266,79],D:[572,-253,79],N:[572,-309,79],R:[572,-365,79],light:[674,-253,89],turn:[674,-309,89],hazard:[674,-365,79],brake:[1041,-1020,29],pedal:[934,-1041,6],link:[934.5,-957,36],shaft:[547,-1160,52],mc:[305,-1071,122],ssr:[134,-1100,27]};
const views={all:[570,-400,28,1720,1530,0,.3],io:[800,-255,28,485,858,0,.22],A:[186,-288,24,680,535,0,.28],B:[204,-887,33,690,605,0,.34],drive:[756,-946,42,700,845,0,.7],bat:[115,192,24,610,388,.18,.42],bridge:[194,-598,16,370,515,0,.27],kelly:[245,-948,21,290,338,.06,.34],fuse:[23,-835,20,245,235,.36,.54]};
let operatorSet=[],view='all',zoom=1,focus=V(),yaw,tilt,W,H,px,dirty=true,renderer,labels=true,notice='',until=0,pressed={},lastDraw='',lastUI='',lastLog=null;
const buttons=[...document.querySelectorAll('[data-view]')];
const viewHeight=k=>Math.max(views[k][3]+(k==='all'&&W<=540&&H>=340?165:k==='all'&&innerHeight>520&&innerWidth>740?140:0),views[k][4]*H/W);
// Changing the preset view flies there: focus, scale, yaw and tilt ease together from where
// the camera is now. The zoom is re-expressed in the new view's scale so the start is seamless.
function viewAt(k,instant=false){
 leaveDevice();homeShot=null;homeDue='';camOwn=false;
 let [x,y,z,h,w,a,b]=views[k],center=V(x,y+(k==='all'?overviewOffset():0),z),goal=1;
 if(k!=='all'&&H&&typeof stageBottomPx==='function'){
  const bot=stageBottomPx(false);
  if(bot>44){
   const visH=Math.max(220,H-bot),ratio=H/visH,baseH=viewHeight(k);
   goal=1/ratio;
   center=frameCenterShift(center,baseH/goal,b,false,a);
  }
 }
 flyTo(k,center,goal,a,b,instant)
}
function flyTo(k,center,goal,yawTo,tiltTo,instant=false,dur){
 zoomGo=glide=null;
 const was=H&&px?H/px:0,v=flight?camSpeed:null;flight=null;if(typeof clearCamSmooth==='function')clearCamSmooth();view=k;
 const glideMode=typeof EV_PREFS==='object'&&EV_PREFS?EV_PREFS.camGlide:'smooth';
 if(instant||glideMode==='instant'||!was||matchMedia('(prefers-reduced-motion:reduce)').matches){focus.copy(center);yaw=yawTo;tilt=tiltTo;zoom=goal;camSpeed=null;updateCam();return}
 zoom=viewHeight(k)/was;
 // How far it is, in pictures: across the panel, in scale and in angle. Time follows from that.
 const far=focus.distanceTo(center),seen=Math.max(was,viewHeight(k)/goal)*W/H,pans=far/seen,scale=Math.abs(Math.log(goal/zoom)),turn=Math.abs(wrapPi(yawTo-yaw))+Math.abs(tiltTo-tilt);
 const hop=clamp(Math.log(Math.max(1,pans/.9))*.8,0,1.6);
 dur??=Math.round(clamp(500+170*Math.min(2.4,pans)+130*scale+140*turn,560,1200));
 if(glideMode==='fast')dur=Math.max(180,Math.round(dur*.45));
 flight={start:performance.now(),from:focus.clone(),center,yaw,yawTo,tilt,angle:tiltTo,z:zoom,goal,dur,hop,v};dirty=true
}
function updateCam(){
 $('tip').style.display='none';
 if(!H)return;
 const height=viewHeight(view)/zoom;px=H/height;
 Object.assign(cam,{left:-W/2/px,right:W/2/px,top:height/2,bottom:-height/2});
 cam.position.copy(focus).addScaledVector(V(Math.sin(yaw)*Math.sin(tilt),-Math.cos(yaw)*Math.sin(tilt),Math.cos(tilt)),3300);cam.up.set(0,0,1);cam.lookAt(focus);cam.updateProjectionMatrix();cam.updateMatrixWorld();viewDirty=true;
 if(typeof checkDeviceDistance==='function')checkDeviceDistance();
}
function project(v){const p=v.clone().project(cam);return [(p.x+1)*W/2,(1-p.y)*H/2]}
function screen(k){
 let p=V(...pts[k]);if(k==='brake'||k==='pedal')p.add((k==='brake'?V(0,-38,9):V(0,81,71)).applyQuaternion(G[k].quaternion));else if(G[k])p.copy(G[k].position);
 for(let g=G[k].parent;g&&g!==scene;g=g.parent)p.add(g.position);return project(p)
}
function overviewOffset(){
 return cv.clientWidth<=540&&cv.clientHeight>=340?110:innerHeight>520&&innerWidth>740?-60:0
}
function resize(){
 const resetOverview=view==='all'&&zoom===1&&!flight&&focus.x===views.all[0];
 W=cv.clientWidth;H=cv.clientHeight;
 if(!W||!H)return;
 if(resetOverview)focus.y=views.all[1]+overviewOffset();
 fitPixels();
 const pr=renderer.getPixelRatio();
 if(cv.width!==Math.floor(W*pr)||cv.height!==Math.floor(H*pr))renderer.setSize(W,H,false);
 updateCam()}
// Machined and moulded parts: faces meeting at less than the crease angle share a smoothed normal,
// so turned screw heads and cylinders read round while box edges and chamfers stay crisp.
function creaseNormals(geom,deg){
 const P=geom.attributes.position.array,I=geom.index.array,nt=I.length/3,nc=nt*3,nv=P.length/3,cos=Math.cos(deg*Math.PI/180);
 const fn=new Float32Array(nc),fu=new Float32Array(nc);
 for(let t=0;t<nt;t++){
  const a=I[t*3]*3,b=I[t*3+1]*3,c=I[t*3+2]*3;
  const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.hypot(x,y,z)||1;
  fn[t*3]=x;fn[t*3+1]=y;fn[t*3+2]=z;fu[t*3]=x/l;fu[t*3+1]=y/l;fu[t*3+2]=z/l
 }
 // Vertices grouped by position in an open hash table (coordinates are quantised, so equal points match exactly).
 let size=16;while(size<nv*2)size*=2;
 const slot=new Int32Array(size).fill(-1),at=new Int32Array(nv),bits=new Int32Array(P.buffer,P.byteOffset,P.length);let ng=0;
 for(let v=0;v<nv;v++){
  const o=3*v,x=bits[o],y=bits[o+1],z=bits[o+2];
  let h=Math.imul(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791),0x9E3779B1);h=(h^h>>>15)&size-1;
  for(;;){
   const w=slot[h];if(w<0){slot[h]=v;at[v]=ng++;break}
   if(bits[3*w]===x&&bits[3*w+1]===y&&bits[3*w+2]===z){at[v]=at[w];break}
   h=h+1&size-1
  }
 }
 const start=new Int32Array(ng+1);for(let k=0;k<nc;k++)start[at[I[k]]+1]++;for(let g=0;g<ng;g++)start[g+1]+=start[g];
 const fill=start.slice(0,ng),list=new Int32Array(nc);for(let k=0;k<nc;k++)list[fill[at[I[k]]]++]=3*((k/3)|0);
 // Corners of one point with the same rounded normal share a vertex: a short chain per point.
 const pos=new Float32Array(3*nc),nor=new Float32Array(3*nc),out=new Uint32Array(nc),head=new Int32Array(ng).fill(-1),next=new Int32Array(nc),key=new Int32Array(nc);let n=0;
 for(let k=0;k<nc;k++){
  const t=3*((k/3)|0),v=I[k],g=at[v],tx=fu[t],ty=fu[t+1],tz=fu[t+2];let x=0,y=0,z=0;
  for(let j=start[g],e=start[g+1];j<e;j++){const u=list[j];
   if(fu[u]*tx+fu[u+1]*ty+fu[u+2]*tz>=cos){x+=fn[u];y+=fn[u+1];z+=fn[u+2]}}
  const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;
  const s=((Math.round(x*64)+64)*129+Math.round(y*64)+64)*129+Math.round(z*64)+64;
  let m=head[g];while(m>=0&&key[m]!==s)m=next[m];
  if(m<0){
   m=n++;key[m]=s;next[m]=head[g];head[g]=m;
   const o=3*m,p=3*v;pos[o]=P[p];pos[o+1]=P[p+1];pos[o+2]=P[p+2];nor[o]=x;nor[o+1]=y;nor[o+2]=z
  }
  out[k]=m
 }
 geom.setAttribute('position',new T.BufferAttribute(pos.slice(0,3*n),3));
 geom.setAttribute('normal',new T.BufferAttribute(nor.slice(0,3*n),3));
 geom.setIndex(new T.BufferAttribute(out,1))
}
function _sheetUrls(){
 const out=[],seen=new Set(),sv=typeof SHEET_VER==='object'&&SHEET_VER?SHEET_VER:{};
 const add=(f,overview)=>{
  if(!f||seen.has(f))return;
  seen.add(f);
  const q=sv[f]?'?v='+encodeURIComponent(sv[f]):'';
  out.push({url:'./sheets/'+encodeURIComponent(f)+q,overview:!!overview});
 };
 if(typeof CATALOG_SHEETS==='object'&&CATALOG_SHEETS){
  for(const v of Object.values(CATALOG_SHEETS.overview||{}))add(v?.img,true);
  for(const s of CATALOG_SHEETS.sheets||[])add(s?.img,false);
 }
 return out;
}
function _preloadSheets(onProgress){
 const list=_sheetUrls();
 if(!list.length||location.protocol==='file:')return Promise.resolve({done:0,total:0});
 window._evSheetCache=window._evSheetCache||[];
 let done=0,idx=0;
 const total=list.length;
 const worker=async()=>{
  while(idx<total){
   const item=list[idx++];
   try{
    if(item.overview){
     await new Promise(res=>{
      const im=new Image();im.decoding='async';
      im.onload=()=>{if(im.decode)im.decode().then(res,res);else res()};
      im.onerror=()=>res();
      im.src=item.url;
      window._evSheetCache.push(im);
     });
    }else{
     await fetch(item.url,{credentials:'same-origin'});
    }
   }catch{}
   done++;
   onProgress?.(done,total);
  }
 };
 const run=Promise.all(Array.from({length:Math.min(4,total)},worker)).then(()=>({done,total}));
 return Promise.race([run,new Promise(r=>setTimeout(()=>r({done,total}),12000))]);
}
function _startBgPreload(){
 if(location.protocol==='file:')return;
 try{if(navigator.connection?.saveData)return}catch{}
 const ko=typeof EV_I18N==='object'&&EV_I18N&&EV_I18N.getLang()==='ko';
 const queue=[],seen=new Set();
 const addUrl=u=>{if(typeof u==='string'&&u&&!u.startsWith('data:')&&!seen.has(u)){seen.add(u);queue.push(u)}};
 // Wave 1: Current-language Guide/Settings static WebP previews
 if(typeof GUIDE_MEDIA==='object'&&GUIDE_MEDIA){
  const keys=Object.keys(GUIDE_MEDIA);
  const picked=new Set();
  for(const k of keys){
   if(k.endsWith('_ko'))continue;
   const u=(ko&&GUIDE_MEDIA[k+'_ko'])||GUIDE_MEDIA[k];
   if(typeof u==='string'&&!u.endsWith('.mp4')&&!/\.mp4(\?|$)/.test(u)){addUrl(u);picked.add(k)}
  }
  // Wave 2: Tool Roll 3D assets
  if(typeof POUCH_THUMB==='string')addUrl(POUCH_THUMB);
  if(Array.isArray(POUCH_DESK))for(const u of POUCH_DESK)addUrl(u);
  if(Array.isArray(POUCH_ROOM))for(const u of POUCH_ROOM)addUrl(u);
  // Wave 3 (desktop only): Current-language Guide MP4 clips
  if(!compact){
   for(const k of keys){
    if(k.endsWith('_ko')||picked.has(k))continue;
    const u=(ko&&GUIDE_MEDIA[k+'_ko'])||GUIDE_MEDIA[k];
    if(typeof u==='string'&&/\.mp4(\?|$)/.test(u))addUrl(u);
   }
  }
 }
 if(!queue.length)return;
 let i=0;
 const nextIdle=fn=>window.requestIdleCallback?requestIdleCallback(fn,{timeout:1500}):setTimeout(fn,80);
 const pump=async()=>{
  while(i<queue.length){
   const u=queue[i++];
   try{await fetch(u,{credentials:'same-origin',priority:'low'})}catch{}
   await new Promise(r=>nextIdle(r));
  }
 };
 setTimeout(()=>{for(let w=0;w<2;w++)pump()},800);
}
window._evShowLoadError=function(err){
 const ldEl=$('load'),ldCap=ldEl?.querySelector('.ldCap'),ldSub=ldEl?.querySelector('.ldSub'),ldRetry=$('ldRetry');
 if(!ldEl)return;
 const ko=(typeof EV_I18N==='object'&&EV_I18N?EV_I18N.getLang():document.documentElement.lang)==='ko';
 ldEl.hidden=false;ldEl.style.display='';
 ldEl.classList.remove('ldDet');ldEl.classList.add('ldErr');
 if(ldCap)ldCap.textContent=ko?'3D 제어반을 불러오지 못했습니다':'Failed to load 3D bench';
 if(ldSub)ldSub.textContent=ko?'네트워크 연결을 확인해 주세요':'Check your network connection';
 if(ldRetry){
  ldRetry.textContent=ko?'다시 시도':'Retry';
  ldRetry.hidden=false;
  ldRetry.onclick=()=>location.reload();
 }
 if(err)console.error('[EV load]',err);
};
async function init(){
 const yieldInit=()=>new Promise(r=>setTimeout(r,0));
 const ldEl=$('load'),ldCap=ldEl?.querySelector('.ldCap'),ldSub=ldEl?.querySelector('.ldSub'),ldBar=ldEl?.querySelector('.ldRail i');
 const isKo=()=>typeof EV_I18N==='object'&&EV_I18N&&EV_I18N.getLang()==='ko';
 let lastPct=0;
 const setLd=(pct,msg,sub)=>{
  if(!ldEl||ldEl.classList.contains('ldErr'))return;
  if(pct!=null){
   lastPct=Math.max(lastPct,Math.min(100,Math.round(pct)));
   ldEl.classList.add('ldDet');
   if(ldBar)ldBar.style.setProperty('--p',Math.max(2,lastPct)+'%');
  }
  if(ldCap&&msg)ldCap.textContent=pct!=null?`${msg} · ${lastPct}%`:msg;
  if(ldSub&&sub!==undefined)ldSub.textContent=sub;
 };
 let data,sheetRes={done:0,total:0};
 if(typeof DATA==='string'&&DATA.startsWith('url:')){
  setLd(3,isKo()?'3D 제어반 불러오는 중':'Loading 3D bench','');
  let shDone=0,shTotal=0,sceneGot=0,sceneTotal=0,lastTick=0;
  const paintDl=(force=false)=>{
   const now=performance.now();
   if(!force&&now-lastTick<65)return;
   lastTick=now;
   const sFrac=sceneTotal>0?Math.min(1,sceneGot/sceneTotal):0;
   const cFrac=shTotal>0?Math.min(1,shDone/shTotal):1;
   const pct=4+Math.round((sFrac*0.91+cFrac*0.09)*52);
   const mbTxt=sceneTotal>0?`${(sceneGot/1048576).toFixed(1)} / ${((sceneTotal+1803550)/1048576).toFixed(1)} MB`:'';
   setLd(pct,isKo()?'3D 제어반 불러오는 중':'Loading 3D bench',mbTxt);
  };
  const sheetsJob=_preloadSheets((d,t)=>{shDone=d;shTotal=t;paintDl(false)});
  const resp=await fetch(DATA.slice(4));
  if(!resp.ok)throw new Error('Scene load failed: '+resp.status);
  sceneTotal=+(resp.headers.get('content-length')||0);
  if(resp.body&&resp.body.getReader&&sceneTotal>0){
   const reader=resp.body.getReader(),chunks=[];
   for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    chunks.push(value);sceneGot+=value.byteLength;
    paintDl(sceneGot>=sceneTotal);
   }
   data=new Uint8Array(sceneGot);let off=0;for(const c of chunks){data.set(c,off);off+=c.byteLength}
  }else{
   data=new Uint8Array(await resp.arrayBuffer());
  }
  sheetRes=await sheetsJob;
  const shNote=sheetRes.total>0?(isKo()?`도면 ${sheetRes.done}장 준비 완료`:`${sheetRes.done} sheets ready`):'';
  setLd(60,isKo()?'모델 데이터 해제 중':'Unpacking model',shNote);
 }else{
  setLd(20,isKo()?'모델 데이터 해제 중':'Unpacking model','');
  const raw=Uint8Array.fromBase64?null:atob(DATA);
  data=raw?new Uint8Array(raw.length):Uint8Array.fromBase64(DATA);
  if(raw)for(let i=0;i<data.length;i++)data[i]=raw.charCodeAt(i);
 }
 const isGz=data.length>=2&&data[0]===0x1f&&data[1]===0x8b;
 const buf=isGz?await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);
 setLd(64,isKo()?'부품 · 배선 구성 중':'Building parts',`0 / ${META.length}`);
 await yieldInit();
 renderer=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 scene.background=new T.Color(0x7c7e81);
 const BENCH_BG={gray:0x7c7e81,dark:0x1b1e25,esd:0x1e404b,wood:0x593e25,steel:0x6d747e};
 window._evSyncWorkbench=()=>{
  const kind=(typeof EV_PREFS==='object'&&EV_PREFS&&EV_PREFS.workbench)||'gray';
  const k=BENCH_BG[kind]?kind:'gray';
  const hex=BENCH_BG[k];
  if(scene?.background)scene.background.setHex(hex);
  if(typeof tableFloor!=='undefined'&&tableFloor&&typeof makeBenchMat==='function'){
   tableMat=makeBenchMat(k);
   tableFloor.material=tableMat;
   if(typeof syncBenchQuality==='function')syncBenchQuality();
  }
  if(stage)stage.style.background='#'+hex.toString(16).padStart(6,'0');
  if(typeof invalidateLocalProbe==='function')invalidateLocalProbe();
  dirty=true;
 };
 window._evSyncWorkbench();
 softShadows();preparePost();studioLight();await yieldInit();
 let offset=0,tSlice=performance.now(),mi=0;
 const metaN=META.length;
 for(const [tag,mat,c,n,m] of META){
  mi++;
  const q=new Int16Array(buf.slice(offset,offset+=6*n)),pos=new Float32Array(q.length);for(let i=0;i<q.length;i++)pos[i]=q[i]/24;
  const idx=new Uint32Array(buf.slice(offset,offset+=4*m));
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.BufferAttribute(pos,3));geom.setIndex(new T.BufferAttribute(idx,1));
  if(/^(silicone|cable|shrink|vinyl|bullet)(\.|$)|^(jade|honey|ruby|boot)$/.test(mat))geom.computeVertexNormals();else creaseNormals(geom,40);
  const metal=/steel|(?:^|\.)al$|pewter|brass|copper|^lug|^bezel$/.test(mat),glass=mat==='glass';
  const matKey=(mat.startsWith('silicone.')&&/^(wire115|wire116|wire177|wire179|wire181)$/.test(tag))?mat+'.kelly':(tag==='wire176'&&mat==='ink')?'ink.kelly':(mat==='shrink.yellow'&&/^(wire178|wire180|wire182)$/.test(tag))?'shrink.black':mat;
  const [hi,lo]=finishMaterial(geom,matKey,c,metal,glass,['start','D','N','R','hazard'].includes(tag));
  const mesh=new T.Mesh(geom,hi);catalog.push([mesh,hi,lo]);mesh.userData.mat=matKey;mesh.castShadow=!glass;mesh.receiveShadow=!glass;
  let meshTag=tag;
  if(!meshTag&&mat==='ruby'){geom.computeBoundingBox();const bc=geom.boundingBox.getCenter(V());if(Math.abs(bc.x-235)<12&&Math.abs(bc.y+1122)<15)meshTag='ctrlLed'}
  if(!G[meshTag]){const g=G[meshTag]=new T.Group();scene.add(g);base[meshTag]=V(...(pts[meshTag]||[0,0,0]));g.position.copy(base[meshTag])}
  mesh.position.copy(base[meshTag]).negate();G[meshTag].add(mesh);
  if(performance.now()-tSlice>22){
   setLd(64+Math.round(mi/metaN*22),isKo()?'부품 · 배선 구성 중':'Building parts',`${mi} / ${metaN}`);
   await yieldInit();tSlice=performance.now();
  }
 }
 if(offset!==buf.byteLength)throw Error('Model length mismatch');
 setLd(88,isKo()?'부품 · 배선 구성 중':'Building parts',`${metaN} / ${metaN}`);
 await yieldInit();
 table();
 const key=new T.DirectionalLight(0xfff8ef,1.81);key.position.set(-620,-1250,1970);key.target.position.set(480,-370,0);key.castShadow=true;Object.assign(key.shadow.camera,{left:-1130,right:1130,top:1130,bottom:-1130,near:100,far:4300});key.shadow.camera.updateProjectionMatrix();key.shadow.mapSize.set(compact?1792:3584,compact?1792:3584);key.shadow.normalBias=.95;key.shadow.bias=-.00016;
 const fill=new T.DirectionalLight(0xe4efff,.46);fill.position.set(8,3,6);const hemi=new T.HemisphereLight(0xffffff,0xe3e5ed,.94);scene.add(key,key.target,fill,hemi);window._evLights={key,fill,hemi};
 prepareLedLights();
 operatorSet=createOperatorLibrary(T,{brushed,satin}).mount(OPERATORS,{G,base,scene,catalog});lamp=key;
 setLd(92,isKo()?'셰이더 · 조명 준비 중':'Preparing shaders','');
 await yieldInit();
 // Gently tuck the 3 stacked PLC OUT upper red leads (wire40/48/53) 0.55 mm under the closed plcOut cover lip (z=52.5)
 for(const tag of ['wire40','wire48','wire53']){
  for(const m of G[tag]?.children||[]){
   if(m.userData?.mat!=='cable.red')continue;
   const a=m.geometry.attributes.position;
   for(let i=0;i<a.count;i++){
    const y=a.getY(i),z=a.getZ(i);
    if(y>-176&&y<-158){const u=Math.sin((y+176)/18*Math.PI);a.setZ(i,z-0.55*u*u);}
   }
   a.needsUpdate=true;m.geometry.computeVertexNormals();m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();
  }
 }
 batchWires();qualityMode();startCompile();
 setLd(96,isKo()?'셰이더 · 조명 준비 중':'Preparing shaders',isKo()?'첫 화면 렌더링':'Warming first frame');
 await yieldInit();
 prepareBodies();prepareBoxes();initCovers();syncNet();prepareHoses();window._evPolishHardware?.();prepareRail();applyLeads();prepareBlur();prepareBurns();batchBoxes();prepareDuctLids();await yieldInit();
 scene.matrixWorldAutoUpdate=false;viewAt('all',true);resize();new ResizeObserver(resize).observe(stage);addEventListener('orientationchange',()=>{resize();setTimeout(resize,120)});window.visualViewport?.addEventListener('resize',resize);warmPasses();openSound();tick(performance.now());if(quality)startSight();initFuseFx();initCloseUp();initMobileUi();if(typeof EV_I18N==='object'&&EV_I18N&&EV_I18N.getLang()==='ko'){EV_I18N.applyDom();if(typeof update==='function')update()}
 setLd(100,isKo()?'셰이더 · 조명 준비 중':'Preparing shaders','');
 const _ld=$('load');_ld.hidden=true;if(matchMedia('(prefers-reduced-motion:reduce)').matches)_ld.style.display='none';else setTimeout(()=>{if(_ld.hidden)_ld.style.display='none'},340);prepareFirstUse();_startBgPreload()
}
const captions={dial:'Flasher',breaker:'Breaker',start:'Start',brake:'Brake',pedal:'Throttle',D:'Drive',N:'Neutral',R:'Reverse',light:'Headlights',turn:'Turn',hazard:'Hazard',mc:'Contactor',ssr:'SSR'};
/*LEGENDS*/
function mag(f){zoom=zoomLimit(zoom*f);updateCam()}
buttons.forEach(b=>b.onclick=()=>viewAt(b.dataset.view));
$('home').onclick=()=>viewAt('all');const step=f=>{camByHand();const g=(zoomGo?zoomGo.goal:flight?flight.goal:zoom)*f;flyTo(view,(flight?flight.center:focus).clone(),zoomLimit(g),flight?flight.yawTo??yaw:yaw,flight?flight.angle:tilt,false,320)};$('plus').onclick=()=>step(1.32);$('minus').onclick=()=>step(1/1.32);
const trApp=s=>typeof EV_I18N==='object'&&EV_I18N?EV_I18N.t(s):s;
$('tags').onclick=()=>{labels=!labels;$('tags').textContent=trApp(labels?'Labels ON':'Labels OFF');place()};
let ductOpen=false;
const ductLids=[];
const anyDuctOpen=()=>ductLids.some(l=>l.open);
const allDuctOpen=()=>ductLids.length>0&&ductLids.every(l=>l.open);
function syncLidButton(){
 const openN=ductLids.filter(l=>l.open).length;
 ductOpen=openN>0;
 const el=$('lid');
 if(el)el.textContent=trApp(openN===0?'Duct closed':openN===ductLids.length?'Duct open':'Duct · '+openN+'/'+ductLids.length);
}
function splitMeshIslands(mesh){
 const g=mesh.geometry,P=g.attributes.position?.array,N=g.attributes.normal?.array,I=g.index?.array;
 if(!P||!I)return [mesh];
 const nv=P.length/3,rep=new Int32Array(nv),posMap=new Map(),adj=Array.from({length:nv},()=>[]);
 for(let i=0;i<nv;i++){
  const k=Math.round(P[3*i]*24)+','+Math.round(P[3*i+1]*24)+','+Math.round(P[3*i+2]*24);
  let r=posMap.get(k);if(r===undefined){r=i;posMap.set(k,i)}rep[i]=r;
 }
 const nt=I.length/3;
 for(let t=0;t<nt;t++){
  const a=rep[I[3*t]],b=rep[I[3*t+1]],c=rep[I[3*t+2]];
  adj[a].push(b,c);adj[b].push(a,c);adj[c].push(a,b);
 }
 const comp=new Int32Array(nv).fill(-1),groups=[];
 for(let i=0;i<nv;i++){
  const r=rep[i];if(comp[r]>=0||!adj[r].length)continue;
  const id=groups.length;groups.push([]);
  const q=[r];comp[r]=id;
  for(let h=0;h<q.length;h++){const u=q[h];for(const nb of adj[u])if(comp[nb]<0){comp[nb]=id;q.push(nb)}}
 }
 if(groups.length<=1)return [mesh];
 for(let t=0;t<nt;t++)groups[comp[rep[I[3*t]]]].push(I[3*t],I[3*t+1],I[3*t+2]);
 const out=[];
 for(const tris of groups){
  if(!tris.length)continue;
  const remap=new Map(),np=[],nn=[],ni=[];
  for(const vi of tris){
   let m=remap.get(vi);
   if(m===undefined){
    m=np.length/3;remap.set(vi,m);
    np.push(P[3*vi],P[3*vi+1],P[3*vi+2]);
    if(N)nn.push(N[3*vi],N[3*vi+1],N[3*vi+2]);
   }
   ni.push(m);
  }
  const ng=new T.BufferGeometry();
  ng.setAttribute('position',new T.Float32BufferAttribute(np,3));
  if(nn.length)ng.setAttribute('normal',new T.Float32BufferAttribute(nn,3));
  ng.setIndex(ni);ng.computeBoundingBox();ng.computeBoundingSphere();
  const nm=new T.Mesh(ng,mesh.material.clone());
  nm.userData={...mesh.userData};nm.castShadow=mesh.castShadow;nm.receiveShadow=mesh.receiveShadow;
  out.push(nm);
 }
 return out;
}
function ductLidLabel(box){
 const cx=(box.min.x+box.max.x)/2,cy=(box.min.y+box.max.y)/2,dx=box.max.x-box.min.x,dy=box.max.y-box.min.y;
 if(cx>420)return 'Operator duct lid';
 const pan=cy>-560?'Panel A':'Panel B';
 if(dy>dx*1.4)return pan+' vertical duct lid';
 if(pan==='Panel A')return cy>-120?'Panel A top duct lid':'Panel A mid duct lid';
 return cy>-720?'Panel B top duct lid':cy>-960?'Panel B mid duct lid':'Panel B bottom duct lid';
}
function prepareDuctLids(){
 ductLids.length=0;
 const addLid=(mesh,parent,isRail)=>{
  const hi=mesh.material.clone(),lo=mesh.material.clone();
  mesh.material=hi;
  const ci=catalog.findIndex(c=>c[0]===mesh);
  if(ci>=0){catalog[ci][1]=hi;catalog[ci][2]=lo}else catalog.push([mesh,hi,lo]);
  mesh.geometry.computeBoundingBox();
  const box=mesh.geometry.boundingBox.clone();
  const baseZ=mesh.position.z;
  const lid={idx:ductLids.length,mesh,parent,mats:[hi,lo],box,baseZ,isRail,open:false,u:0,anim:null,name:isRail?'Operator duct lid':ductLidLabel(box)};
  mesh.userData.ductIdx=lid.idx;
  ductLids.push(lid);
 };
 if(G.cover){
  const orig=[...G.cover.children].filter(o=>o.isMesh);
  for(const m of orig){
   const parts=splitMeshIslands(m);
   if(parts.length>1){
    const ci=catalog.findIndex(c=>c[0]===m);if(ci>=0)catalog.splice(ci,1);
    G.cover.remove(m);
    for(const pm of parts){G.cover.add(pm);addLid(pm,G.cover,false)}
   }else addLid(m,G.cover,false);
  }
 }
 if(G.railCover){
  for(const m of G.railCover.children)if(m.isMesh)addLid(m,G.railCover,true);
 }
 ductLids.sort((a,b)=>(b.box.max.y-a.box.max.y)||(a.box.min.x-b.box.min.x));
 const seenNames=new Map();
 ductLids.forEach((l,i)=>{
  l.idx=i;l.mesh.userData.ductIdx=i;
  const c=(seenNames.get(l.name)||0)+1;seenNames.set(l.name,c);
  if(c>1)l.name=l.name.replace(/ duct lid$/,' '+c+' duct lid');
 });
 syncLidButton();
}
function applyOneDuct(l,u){
 l.u=u;
 const lift=26*u,op=1-u;
 l.mesh.position.z=l.baseZ+lift;
 l.mesh.visible=op>.02;
 for(const m of l.mats){m.transparent=op<.995;m.opacity=op;m.depthWrite=op>.85}
 dirty=true;
}
function animateDuctLid(l,wantOpen,delay=0,quiet=false){
 if(l.open===wantOpen&&!l.anim)return;
 l.open=wantOpen;
 if(!quiet&&typeof soundHardware==='function'){
  if(typeof wakeSound==='function')wakeSound();
  soundHardware(wantOpen?'ductOff':'ductOn',clamp(((l.box.min.x+l.box.max.x)/2-450)/600,-.45,.45));
 }
 const to=wantOpen?1:0;
 if(matchMedia('(prefers-reduced-motion:reduce)').matches){
  l.anim=null;applyOneDuct(l,to);renderer.shadowMap.needsUpdate=true;
 }else{
  l.anim={t0:performance.now()+delay,dur:270,from:l.u,to};
 }
}
function toggleDuctLid(idx){
 const l=ductLids[idx];if(!l)return;
 animateDuctLid(l,!l.open,0,false);
 syncLidButton();
 $('tip').style.display='none';
 if(l.open)warn(l.name+' opened');showDucts([l],l.open);
}
function setAllDuctLids(wantOpen){
 if(!ductLids.length)return;
 if(typeof wakeSound==='function')wakeSound();
 if(typeof soundHardware==='function')soundHardware(wantOpen?'ductOff':'ductOn',0);
 let step=0;
 for(const l of ductLids){
  if(l.open!==wantOpen){animateDuctLid(l,wantOpen,step*22,true);step++}
 }
 syncLidButton();
 $('tip').style.display='none';
 if(wantOpen)warn('All wiring ducts opened.');showDucts(ductLids,wantOpen);
}
function resetDuctLids(){
 for(const l of ductLids){l.open=false;l.anim=null;applyOneDuct(l,0)}
 syncLidButton();
}
function stepDuctAnim(now){
 let settled=false;
 for(const l of ductLids){
  if(!l.anim)continue;
  if(now<l.anim.t0){dirty=true;continue}
  const f=clamp((now-l.anim.t0)/l.anim.dur,0,1);
  const e=f*f*f*(f*(f*6-15)+10);
  applyOneDuct(l,l.anim.from+(l.anim.to-l.anim.from)*e);
  if(f>=1){l.anim=null;settled=true}
 }
 if(settled)renderer.shadowMap.needsUpdate=true;
}
function ductLidAt(x,y){
 if(!ductLids.length||arrange||showPins)return null;
 const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x/W*2-1,1-y/H*2),cam);
 const closedMeshes=ductLids.filter(l=>!l.open&&l.mesh.visible).map(l=>l.mesh);
 if(closedMeshes.length){
  const hit=ray.intersectObjects(closedMeshes,false)[0];
  if(hit&&hit.object.userData.ductIdx!=null)return 'duct:'+hit.object.userData.ductIdx;
 }
 // Also allow clicking an open duct's rim/trough to close just that individual lid
 const at=V();let best=null,bestD=1e9;
 for(const l of ductLids){
  if(!l.open)continue;
  const off=l.parent?.position;
  const b=off?l.box.clone().translate(off):l.box;
  if(ray.ray.intersectBox(b,at)){
   const d=at.distanceTo(ray.ray.origin);
   if(d<bestD){bestD=d;best='duct:'+l.idx}
  }
 }
 return best;
}
function ductLidTip(idx){
 const l=ductLids[idx];
 return l?(l.name+(l.open?' · Click to close':' · Click to open')):'Duct lid';
}
$('lid').onclick=()=>setAllDuctLids(!allDuctOpen());
function showSlot(x,y){
 if(!anyDuctOpen()||arrange)return;
 let hit,dist=clamp(px*5.6,7,24);
 for(const [a,b,z,n,count,wall] of GUIDES){
  const [u,v]=project(V(a,b,z)),d=Math.hypot(x-u,y-v);
  if(d<dist){hit=[n,count,wall];dist=d}
 }
 if(!hit)return;
 const [n,count,wall]=hit,tip=$('tip');
 tip.textContent=trApp(['A vertical','A top','A middle','B top','B vertical','B middle','B bottom','I/O'][wall>>1]+' · Slot '+n+' · '+count+(count===1?' wire':' wires'));
 Object.assign(tip.style,{display:'block',whiteSpace:'nowrap',pointerEvents:'none'});
 tip.style.left=clamp(x+12,4,W-tip.offsetWidth-6)+'px';
 tip.style.top=(y<64?y+24:y-41)+'px';
}
