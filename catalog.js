// Native Scrollable In-Simulator Catalog Book (Zero PDF Viewer / Zero iframe):
// One continuous, smooth-scrolling editorial catalog inside the simulator with sticky section jump pills:
//   Overview (Perspective Hero + Interactive EV-001/EV-002 Hotspot Maps)
//   -> Parts (48 Studio Components + Search/Filter + Detail Lightbox + Bidirectional 3D Sync)
//   -> Power Circuits (EV-101, EV-102)
//   -> Control Circuits (EV-201 ~ EV-205)
//   -> PLC Program (EV-301 ~ EV-305)
// Clicking any schematic opens a clean on-demand zoom/pan lightbox; A3 PDF download stays 1 click away.
{
 // English spelling shown on screen; the stored strings stay as they are because they are used as keys.
const enShow=s=>typeof EV_I18N==='object'&&EV_I18N?.getLang()==='ko'?s:String(s).replace('DC-DC','DC/DC').replace('DIN rail stopper','DIN rail end stop').replace('1 kOhm','1 kΩ').replace(/(\d) x (\d)/g,'$1 × $2').replace(/^1\.5SQ · /,'1.5 mm² · ');
const trCat=s=>typeof EV_I18N==='object'&&EV_I18N?EV_I18N.t(enShow(s),'catalog'):s;
 // Part and sheet names carry their English drawing name as a tooltip in Korean
 const enTip=s=>EV_I18N?.getLang()!=='ko'||trCat(s)===s?'':' title="'+esc(s)+'"';
 const qtyText=it=>it.qty===''?'':typeof EV_I18N==='object'&&EV_I18N?.getLang()==='ko'?it.qty+trCat(it.unit):it.qty+(it.unit?' '+it.unit:'');
 const CATALOG_LOCATE={
  'Battery pack':['view:bat','dev:bat1','EV-101'],
  'XT90 connector pair':['xt1plug','dev:xt1','EV-101'],
  'Blocking diode module':['v1','dev:v1','EV-101'],
  'Circuit breaker':['breaker','dev:breaker','EV-101'],
  'Fixed terminal block':['tb1','dev:tb1','EV-101'],
  'Terminal jumper':['tb2','dev:tb2','EV-101'],
  'DC-DC converter':['bus','dev:bus','EV-101'],
  'PLC':['plc','dev:plc','EV-201'],
  'Relay terminal':['a6','dev:a6','EV-203'],
  'Flasher relay':['dial','dev:dial','EV-203'],
  'Solid-state relay':['ssr','dev:ssr','EV-102'],
  'Precharge resistor':['pre','dev:ssr','EV-102'],
  'Contactor':['mc','dev:mc','EV-102'],
  'ANL fuse holder':['f1','dev:f1','EV-102'],
  'ANL fuse':['f1','dev:f1','EV-102'],
  'Motor controller':['ctrl','dev:ctrl','EV-205'],
  'Harness clamp':['view:kelly','',''],
  'Brushless DC motor':['motor','dev:motor','EV-102'],
  'Motor phase cable':['view:drive','','EV-102'],
  'Accelerator pedal':['pedal','dev:foot','EV-205'],
  'Brake limit switch':['brake','dev:limit','EV-201'],
  'Two-station enclosure':['case0','dev:box0','EV-201'],
  'Three-station enclosure':['case1','dev:box1','EV-201'],
  'Pushbutton switch':['start','start','EV-201'],
  'Blanking plug':['case0','dev:box0',''],
  '2-position selector':['light','light','EV-201'],
  '3-position selector':['turn','turn','EV-203'],
  'Pilot light':['view:io','dev:box3','EV-202'],
  'Modular terminal block 15 A':['a12','dev:a12','EV-201'],
  'Terminal separator':['b7','dev:b7','EV-204'],
  'Terminal cover':['b7','dev:b7',''],
  'Marker strip':['a8','dev:a8',''],
  'Shorting bar 12P 15 A':['a8','dev:a8','EV-101'],
  'Relay terminal jumper':['a6','dev:a6','EV-203'],
  'DIN rail':['view:B','',''],
  'DIN rail stopper':['b8','dev:b8',''],
  'Slotted wiring duct':['view:A','',''],
  'Mounting board':['view:all','',''],
  'Silicone power wire 10 AWG':['tb1','dev:tb1','EV-101'],
  'Control power wire 16 AWG':['b7','dev:b7','EV-201'],
  'Signal wire':['view:A','','EV-201'],
  'Fork terminal (bare)':['b7','dev:b7',''],
  'Ring terminal (bare)':['tb3','dev:tb3',''],
  'Quick-disconnect tab (bare)':['dial','dev:dial','EV-203'],
  'Bullet terminal pair':['socket0','dev:socket0','EV-205'],
  'Insulating caps & heat-shrink':['view:kelly','',''],
  'Ferrule terminal':['tb5','dev:tb5','EV-205'],
  'Mounting screw (pan-head)':['view:kelly','','']
 };
 const DEVICE_TO_PART={
  breaker:'Circuit breaker',plc:'PLC',ctrl:'Motor controller',bus:'DC-DC converter',
  mc:'Contactor',ssr:'Solid-state relay',v1:'Blocking diode module',f1:'ANL fuse',
  a6:'Relay terminal',b8:'Relay terminal',
  a8:'Modular terminal block 15 A',a12:'Modular terminal block 15 A',b7:'Modular terminal block 15 A',
  tb1:'Fixed terminal block',tb2:'Fixed terminal block',tb3:'Fixed terminal block',tb4:'Fixed terminal block',
  tb5:'Modular terminal block 15 A',tb5b:'Modular terminal block 15 A',tb6:'Modular terminal block 15 A',
  dial:'Flasher relay',motor:'Brushless DC motor',foot:'Accelerator pedal',limit:'Brake limit switch',
  bat1:'Battery pack',bat2:'Battery pack',
  box0:'Two-station enclosure',box3:'Two-station enclosure',box6:'Two-station enclosure',
  box1:'Three-station enclosure',box2:'Three-station enclosure',box4:'Three-station enclosure',box5:'Three-station enclosure',
  xt1:'XT90 connector pair',xt2:'XT90 connector pair',
  socket0:'Bullet terminal pair',socket1:'Bullet terminal pair',socket2:'Bullet terminal pair'
 };

 const _sv=(typeof SHEET_VER==='object'&&SHEET_VER)?SHEET_VER:{};
 const _qs=f=>_sv[f]?'?v='+_sv[f]:'';
 const PDF_URL='./EV_Circuit.pdf'+_qs('EV_Circuit.pdf');
 const SHEET_BASE='./sheets/';
 const SHEET_FALLBACK='https://ev-control-3d.vercel.app/sheets/';
 const sheetImgAttrs=f=>'src="'+SHEET_BASE+esc(f)+_qs(f)+'" data-sh="'+esc(f)+'" data-sv="'+esc(_sv[f]||'')+'" onerror="var d=this.dataset;if(!d.fb){d.fb=\'1\';var q=d.sv?\'?v=\'+d.sv:\'?r=1\';this.src=(location.hostname===\'ev-control-3d.vercel.app\'?\'./sheets/\'+d.sh+q:\''+SHEET_FALLBACK+'\'+d.sh+q)}else{d.fb=\'2\'}"';
 function bindCatalogLoaders(root){
  if(!root)return;
  const ko=typeof EV_I18N==='object'&&EV_I18N&&EV_I18N.getLang()==='ko';
  const waitTxt=ko?'도면 불러오는 중…':'Loading sheet…';
  const errTxt=ko?'이미지를 불러오지 못했습니다':'Failed to load image';
  for(const img of root.querySelectorAll('img[data-sh]')){
   const box=img.closest('.catMapFrame,.catHeroImg,.catSheetBtn,.catZoomVp');
   if(!box)continue;
   if(img.complete&&img.naturalWidth>0){
    box.classList.remove('catImgWait','catImgErr');
    box.querySelector(':scope > .catWaitBadge')?.remove();
    continue;
   }
   box.classList.remove('catImgErr');
   box.classList.add('catImgWait');
   let badge=box.querySelector(':scope > .catWaitBadge');
   if(!badge){
    badge=document.createElement('div');
    badge.className='catWaitBadge';
    badge.setAttribute('aria-live','polite');
    badge.innerHTML='<span class="catSpin" aria-hidden="true"></span><span>'+esc(waitTxt)+'</span>';
    box.appendChild(badge);
   }
   const ok=()=>{box.classList.remove('catImgWait','catImgErr');badge.remove()};
   const fail=()=>{
    if(img.dataset.fb==='1')return;
    box.classList.remove('catImgWait');
    box.classList.add('catImgErr');
    badge.innerHTML='<span>'+esc(errTxt)+'</span>';
   };
   img.addEventListener('load',ok,{once:true});
   img.addEventListener('error',fail);
   if(img.complete&&img.naturalWidth===0&&img.dataset.fb==='2')fail();
  }
 }
 const SHEETS_DATA=(typeof CATALOG_SHEETS!=='undefined'&&CATALOG_SHEETS)?CATALOG_SHEETS:{overview:{},sheets:[]};
 const CAT_ICO={
  locate:'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M9 1.6v2.7M9 13.7v2.7M1.6 9h2.7M13.7 9h2.7M5.5 3.4A6.4 6.4 0 0 1 12.5 3.4M14.6 5.5A6.4 6.4 0 0 1 14.6 12.5M12.5 14.6A6.4 6.4 0 0 1 5.5 14.6M3.4 12.5A6.4 6.4 0 0 1 3.4 5.5"/><circle cx="9" cy="9" r="1.75" fill="currentColor" stroke="none"/></svg>',
  arrow:'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M5.5 12.5 12.5 5.5M7 5.5h5.5V11"/></svg>',
  back:'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M11 4.5 6.5 9 11 13.5"/></svg>',
  search:'<svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="8" cy="8" r="5.2"/><path d="m12 12 3.8 3.8"/></svg>',
  clear:'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="m4.5 4.5 9 9m0-9-9 9"/></svg>',
  dl:'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M9 2.8v8.4m0 0-3.2-3.2M9 11.2l3.2-3.2M3.2 14.5h11.6"/></svg>',
  prev:'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M11.2 4 6.2 9l5 5"/></svg>',
  next:'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M6.8 4 11.8 9l-5 5"/></svg>',
  zoom:'<svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="8" cy="8" r="5"/><path d="m12 12 3.6 3.6M8 5.8v4.4M5.8 8h4.4"/></svg>',
  plus:'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M9 4v10M4 9h10"/></svg>',
  minus:'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 9h10"/></svg>',
  fit:'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 6.5V3h3.5M15 6.5V3h-3.5M3 11.5V15h3.5M15 11.5V15h-3.5"/></svg>',
  schem:'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 4.5h12v9H3ZM3 9h3.5m5 0H15M6.5 7v4m5-4v4"/></svg>',
  pouch:'<svg viewBox="0 0 18 18" aria-hidden="true"><rect x="2.2" y="3" width="13.6" height="12" rx="1.6"/><path d="M2.2 10.2h13.6M6.8 10.2V15M11.2 10.2V15M4.5 10.2V7.2M9 10.2V6.4M13.5 10.2V7.8"/><circle cx="6.8" cy="10.2" r=".7" fill="currentColor" stroke="none"/><circle cx="11.2" cy="10.2" r=".7" fill="currentColor" stroke="none"/></svg>'
 };

 const items=[],catNames=[];
 {
  const seen=new Set();
  for(const row of (typeof GALLERY!=='undefined'?GALLERY:[])){
   const [group,name,img,ref='',spec='',qty='',unit='']=row;
   if(seen.has(name))continue;seen.add(name);
   if(!catNames.includes(group))catNames.push(group);
   const loc=CATALOG_LOCATE[name]||['','',''];
   items.push({
    no:items.length+1,group,name,img,ref,spec:String(spec).trim().replace(/\s{2,}/g,' · '),qty,unit,
    locate:loc[0],edge:loc[1],sheet:loc[2]||'',
    hay:(String(items.length+1)+' '+group+' '+name+' '+ref+' '+spec).toLowerCase(),
    hayKo:''
   });
  }
 }

 const modal=$('modal');
 const st={cat:'All',q:'',detailNo:null,sheetZoom:null};
 const zState={scale:1,x:0,y:0,drag:null};
 let returnSnap=null,pillItem=null,edgeTimer=0,secObserver=null,navLockUntil=0;

 const padNo=n=>String(n).padStart(2,'0');

 // Floating return pill in #stage after jumping from Catalog -> 3D
 const retPill=document.createElement('div');
 retPill.id='catReturnPill';retPill.hidden=true;
 retPill.setAttribute('role','region');
 if(typeof stage!=='undefined'&&stage)stage.append(retPill);

 function hideReturnPill(){pillItem=null;retPill.hidden=true;clearTimeout(edgeTimer);edgeTimer=0}
 function showReturnPill(it){
  pillItem=it;retPill.setAttribute('aria-label',trCat('Return to catalog'));
  retPill.innerHTML=
   '<span class="crpMeta"><b>'+padNo(it.no)+'</b><em>'+esc(trCat(it.name))+(it.ref?' · '+esc(it.ref):'')+'</em></span>'
   +'<button type="button" class="crpBack" id="crpBack">'+CAT_ICO.back+'<span>'+esc(trCat('Catalog'))+'</span></button>'
   +'<button type="button" class="crpClose" id="crpClose" aria-label="'+esc(trCat('Dismiss'))+'">'+CAT_ICO.clear+'</button>';
  retPill.hidden=false;
  $('crpBack')?.addEventListener('click',()=>{
   hideReturnPill();
   if(typeof setEdge==='function')setEdge(null);
   if(returnSnap){
    Object.assign(st,{cat:returnSnap.cat,q:returnSnap.q,detailNo:returnSnap.detailNo});
    openCatalog({keepState:true,scrollTop:returnSnap.scrollTop,detailNo:returnSnap.detailNo});
   }else openCatalog();
  });
  $('crpClose')?.addEventListener('click',()=>{hideReturnPill();if(typeof setEdge==='function')setEdge(null)});
 }
 if(typeof cv!=='undefined'&&cv){
  cv.addEventListener('pointerdown',()=>{if(edgeTimer){clearTimeout(edgeTimer);edgeTimer=0}},true);
 }
 $('reset')?.addEventListener('click',hideReturnPill);

 function locateItem(it){
  if(!it||!it.locate)return;
  const sc=$('catDoc');
  returnSnap={cat:st.cat,q:st.q,scrollTop:sc?sc.scrollTop:0,detailNo:st.detailNo};
  modal.close();
  if(typeof leaveDevice==='function')leaveDevice();
  if(it.locate.startsWith('view:')){
   if(typeof viewAt==='function')viewAt(it.locate.slice(5));
  }else if(typeof focusPart==='function'){
   focusPart(it.locate);
  }
  clearTimeout(edgeTimer);
  const fitted=typeof deviceFitted!=='function'||deviceFitted(it.edge.replace('dev:',''));
  if(it.edge&&fitted&&typeof setEdge==='function'){
   setEdge(it.edge,true);
   edgeTimer=setTimeout(()=>{edgeTimer=0;if(typeof setEdge==='function')setEdge(null)},2800);
  }
  showReturnPill(it);
 }

 function filteredItems(){
  const q=st.q.trim().toLowerCase();
  const terms=q?q.split(/\s+/).filter(Boolean):[];
  // Korean names are searchable in either language, with or without spaces
  const ko=it=>it.hayKo||(it.hayKo=typeof EV_I18N==='object'&&EV_I18N?.koOf?(n=>(n+' '+n.replace(/\s+/g,'')).toLowerCase())([it.group,it.name,it.ref,it.spec].flatMap(v=>[v,EV_I18N.koOf(v,'catalog')]).join(' ')):' ');
  return items.filter(it=>{
   if(st.cat!=='All'&&it.group!==st.cat)return false;
   if(terms.length&&!terms.every(t=>it.hay.includes(t)||ko(it).includes(t)))return false;
   return true;
  });
 }

 // ---- Part Detail Lightbox ----
 function focusOverlay(ov,label){
  ov.setAttribute('aria-label',label);
  if(!ov._returnFocus)ov._returnFocus=document.activeElement;
  ov.querySelector('[data-dclose],[data-zclose]').focus({preventScroll:true});
 }
 function restoreOverlay(ov){
  if(!ov._returnFocus)return;
  const el=ov._returnFocus;ov._returnFocus=null;
  (el.isConnected&&modal.contains(el)?el:modal.querySelector('.spread button'))?.focus({preventScroll:true});
 }
 function renderDetail(){
  const ov=$('catDetail');if(!ov)return;
  if(st.detailNo==null){
   restoreOverlay(ov);
   if(typeof smoothHide==='function')smoothHide(ov,180,()=>{if(ov.hidden)ov.innerHTML=''});
   else{ov.hidden=true;ov.innerHTML=''}
   return;
  }
  const list=filteredItems();
  const useList=list.some(x=>x.no===st.detailNo)?list:items;
  const idx=useList.findIndex(x=>x.no===st.detailNo);
  const it=idx>=0?useList[idx]:items.find(x=>x.no===st.detailNo);
  if(!it){ov.hidden=true;return}
  const hasPrev=idx>0,hasNext=idx>=0&&idx<useList.length-1;
  const validSheet=it.sheet&&(SHEETS_DATA.sheets||[]).some(s=>s.code===it.sheet);
  if(typeof smoothShow==='function')smoothShow(ov);else ov.hidden=false;
  ov.innerHTML=
   '<div class="catDetailCard" role="region" aria-label="'+esc(trCat(it.name))+'">'
    +'<div class="catDetailBody">'
     +'<div class="catDetailImg">'
      +'<img alt="'+esc(trCat(it.name))+'" src="data:image/webp;base64,'+it.img+'">'
      +'<span class="catDetailIdx">'+padNo(it.no)+' / '+padNo(items.length)+'</span>'
     +'</div>'
     +'<div class="catDetailInfo">'
      +'<div class="catDetailBar">'
       +'<span class="catDetailCat">'+esc(trCat(it.group))+'</span>'
       +'<div class="catDetailNav">'
        +'<button type="button" class="catIconBtn" data-dnav="-1"'+(hasPrev?'':' disabled')+' aria-label="'+esc(trCat('Previous part'))+'" title="'+esc(trCat('Previous'))+' (←)">'+CAT_ICO.prev+'</button>'
        +'<button type="button" class="catIconBtn" data-dnav="1"'+(hasNext?'':' disabled')+' aria-label="'+esc(trCat('Next part'))+'" title="'+esc(trCat('Next'))+' (→)">'+CAT_ICO.next+'</button>'
        +'<button type="button" class="catIconBtn" data-dclose aria-label="'+esc(trCat('Close preview'))+'" title="'+esc(trCat('Close'))+' (Esc)">'+CAT_ICO.clear+'</button>'
       +'</div>'
      +'</div>'
      +'<h3'+enTip(it.name)+'>'+esc(trCat(it.name))+'</h3>'
      +'<dl class="catMeta">'
       +(it.ref?'<div><dt>'+esc(trCat('Reference'))+'</dt><dd class="mono">'+esc(it.ref)+'</dd></div>':'')
       +(it.qty!==''?'<div><dt>'+esc(trCat('Installed Qty'))+'</dt><dd>'+esc(qtyText(it))+'</dd></div>':'')
       +(it.spec?'<div class="wide"><dt>'+esc(trCat('Specification'))+'</dt><dd>'+esc(enShow(it.spec))+'</dd></div>':'')
      +'</dl>'
      +'<div class="catDetailFoot">'
       +(it.locate?'<button type="button" class="catLocateBtn" data-dloc="'+it.no+'">'+CAT_ICO.locate+'<span>'+esc(trCat('Locate in 3D'))+'</span></button>':'')
       +(validSheet?'<button type="button" class="catSchemBtn" data-dschem="'+esc(it.sheet)+'">'+CAT_ICO.schem+'<span>'+esc(it.sheet)+'</span></button>':'')
      +'</div>'
     +'</div>'
    +'</div>'
   +'</div>';
  focusOverlay(ov,trCat(it.name));
 }

 // ---- On-demand Schematic Zoom Lightbox (when clicking any schematic card in the scroll feed) ----
 function applySheetZoom(){
  const img=$('catZoomImg'),vp=$('catZoomVp');if(!img||!vp)return;
  const s=zState.scale;
  if(s<=1.001){zState.scale=1;zState.x=0;zState.y=0}
  else{
   const mx=vp.clientWidth*(s-1)*0.55,my=vp.clientHeight*(s-1)*0.55;
   zState.x=clamp(zState.x,-mx,mx);zState.y=clamp(zState.y,-my,my);
  }
  img.style.transform='translate('+zState.x.toFixed(1)+'px,'+zState.y.toFixed(1)+'px) scale('+zState.scale.toFixed(3)+')';
  vp.classList.toggle('zoomed',zState.scale>1.01);
  const p=$('catZoomPct');if(p)p.textContent=Math.round(zState.scale*100)+'%';
 }
 function renderSheetLightbox(){
  const ov=$('catSheetZoom');if(!ov)return;
  if(!st.sheetZoom){
   restoreOverlay(ov);
   if(typeof smoothHide==='function')smoothHide(ov,180,()=>{if(ov.hidden)ov.innerHTML=''});
   else{ov.hidden=true;ov.innerHTML=''}
   return;
  }
  const sheets=SHEETS_DATA.sheets||[];
  const idx=sheets.findIndex(s=>s.code===st.sheetZoom);
  const sh=sheets[idx];
  if(!sh){ov.hidden=true;return}
  zState.scale=1;zState.x=0;zState.y=0;zState.drag=null;
  if(typeof smoothShow==='function')smoothShow(ov);else ov.hidden=false;
  ov.innerHTML=
   '<div class="catZoomBox">'
    +'<div class="catZoomBar">'
     +'<div class="catZoomTitle"><b>'+esc(sh.code)+'</b><span>'+esc(sh.title)+'</span></div>'
     +'<div class="catZoomActs">'
      +'<button type="button" class="catIconBtn" data-znav="-1"'+(idx<=0?' disabled':'')+' aria-label="'+esc(trCat('Previous sheet'))+'">'+CAT_ICO.prev+'</button>'
      +'<button type="button" class="catIconBtn" data-znav="1"'+(idx>=sheets.length-1?' disabled':'')+' aria-label="'+esc(trCat('Next sheet'))+'">'+CAT_ICO.next+'</button>'
      +'<button type="button" class="catIconBtn" id="catZOut" aria-label="'+esc(trCat('Zoom out'))+'">'+CAT_ICO.minus+'</button>'
      +'<span id="catZoomPct" class="catZoomPct">100%</span>'
      +'<button type="button" class="catIconBtn" id="catZIn" aria-label="'+esc(trCat('Zoom in'))+'">'+CAT_ICO.plus+'</button>'
      +'<button type="button" class="catIconBtn" id="catZFit" aria-label="'+esc(trCat('Reset zoom'))+'">'+CAT_ICO.fit+'</button>'
      +'<button type="button" class="catIconBtn" data-zclose aria-label="'+esc(trCat('Close zoom'))+'">'+CAT_ICO.clear+'</button>'
     +'</div>'
    +'</div>'
    +'<div id="catZoomVp" class="catZoomVp" title="'+esc(trCat('Scroll to zoom · drag to pan · double-click to toggle zoom'))+'">'
     +'<img id="catZoomImg" class="catZoomImg" draggable="false" '+sheetImgAttrs(sh.img)+' alt="'+esc(sh.code+' '+sh.title)+'">'
    +'</div>'
   +'</div>';

  focusOverlay(ov,sh.code+' '+sh.title);
  bindCatalogLoaders(ov);
  $('catZIn').onclick=()=>{zState.scale=clamp(zState.scale*1.35,1,4);applySheetZoom()};
  $('catZOut').onclick=()=>{zState.scale=clamp(zState.scale/1.35,1,4);applySheetZoom()};
  $('catZFit').onclick=()=>{zState.scale=1;zState.x=0;zState.y=0;applySheetZoom()};

  const vp=$('catZoomVp');
  vp.addEventListener('wheel',e=>{
   e.preventDefault();
   const prev=zState.scale,next=clamp(prev*(e.deltaY<0?1.2:1/1.2),1,4);
   if(next===prev)return;
   const r=vp.getBoundingClientRect(),cx=e.clientX-(r.left+r.width/2),cy=e.clientY-(r.top+r.height/2);
   zState.x=cx-(cx-zState.x)*(next/prev);zState.y=cy-(cy-zState.y)*(next/prev);zState.scale=next;
   applySheetZoom();
  },{passive:false});
  vp.addEventListener('dblclick',()=>{zState.scale=zState.scale>1.15?1:2.2;if(zState.scale===1){zState.x=0;zState.y=0}applySheetZoom()});
  const pts=new Map();let pinch0=null;
  vp.onpointerdown=e=>{
   vp.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);
   if(pts.size===2){
    const [a,b]=[...pts.values()];
    pinch0={d:Math.max(10,Math.hypot(b[0]-a[0],b[1]-a[1])),s:zState.scale,mx:(a[0]+b[0])/2,my:(a[1]+b[1])/2,x:zState.x,y:zState.y};
    zState.drag=null;
   }else if(pts.size===1&&zState.scale>1.01){
    zState.drag={id:e.pointerId,x0:e.clientX,y0:e.clientY,sx:zState.x,sy:zState.y};
    vp.classList.add('grabbing');
   }
  };
  vp.onpointermove=e=>{
   if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);
   if(pts.size===2&&pinch0){
    const [a,b]=[...pts.values()],d=Math.max(10,Math.hypot(b[0]-a[0],b[1]-a[1])),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
    zState.scale=clamp(pinch0.s*(d/pinch0.d),1,4);zState.x=pinch0.x+(mx-pinch0.mx);zState.y=pinch0.y+(my-pinch0.my);
    applySheetZoom();
   }else if(zState.drag?.id===e.pointerId){
    zState.x=zState.drag.sx+(e.clientX-zState.drag.x0);zState.y=zState.drag.sy+(e.clientY-zState.drag.y0);
    applySheetZoom();
   }
  };
  vp.onpointerup=vp.onpointercancel=e=>{
   pts.delete(e.pointerId);if(pts.size<2)pinch0=null;
   if(zState.drag?.id===e.pointerId){zState.drag=null;vp.classList.remove('grabbing')}
   // A finger left over from a pinch keeps panning
   if(pts.size===1&&zState.scale>1.01){const [[id,p]]=pts;zState.drag={id,x0:p[0],y0:p[1],sx:zState.x,sy:zState.y};vp.classList.add('grabbing')}
  };
 }

 // ---- Build Interactive Hotspot Map Block (for General Arrangement & Panels A / B) ----
 function mapCardHtml(key,badge,title,sub,compact=false){
  const v=(SHEETS_DATA.overview||{})[key];
  if(!v)return '';
  const spots=v.spots||[];
  const uniq=[],seen=new Set();
  for(const s of spots){const k=s.kind+':'+s.label;if(!seen.has(k)){seen.add(k);uniq.push(s)}}
  const vh=Math.round(1000*v.h/v.w);
  const leaders=spots.filter(s=>s.tx!=null&&s.ty!=null).map(s=>{
   const bx=(s.kind==='panel'?Math.max(3.6,s.x):s.x)*10,by=s.y*vh/100;
   const tx=s.tx*10,ty=s.ty*vh/100;
   return '<g class="catLeader'+(s.kind==='panel'?' panel':'')+'" data-hkey="'+key+'" data-hlab="'+esc(s.label)+'">'
    +'<line class="clHalo" x1="'+bx.toFixed(1)+'" y1="'+by.toFixed(1)+'" x2="'+tx.toFixed(1)+'" y2="'+ty.toFixed(1)+'"/>'
    +'<line class="clCore" x1="'+bx.toFixed(1)+'" y1="'+by.toFixed(1)+'" x2="'+tx.toFixed(1)+'" y2="'+ty.toFixed(1)+'"/>'
    +'<circle class="clDotHalo" cx="'+tx.toFixed(1)+'" cy="'+ty.toFixed(1)+'" r="11.5"/>'
    +'<circle class="clDot" cx="'+tx.toFixed(1)+'" cy="'+ty.toFixed(1)+'" r="6.8"/>'
    +'</g>';
  }).join('');
  const leaderSvg=leaders?'<svg class="catLeaders" viewBox="0 0 1000 '+vh+'" aria-hidden="true">'+leaders+'</svg>':'';
  const pins=spots.map(s=>
   '<button type="button" class="catPin'+(s.kind==='panel'?' panel':'')+'"'
   +(s.kind==='panel'?' data-jump="'+(s.label==='A'?'secPanelA':'secPanelB')+'"':' data-open="'+s.no+'"')
   +' data-hkey="'+key+'" data-hlab="'+esc(s.label)+'"'
   +' style="left:'+(s.kind==='panel'?Math.max(3.6,s.x):s.x)+'%;top:'+s.y+'%" title="'+esc(s.label+' · '+trCat(s.name)+(s.ref?' ('+s.ref+')':''))+'">'
   +esc(s.label)+'</button>'
  ).join('');
  const rows=uniq.map(s=>
   '<button type="button" class="catMapRow" data-hkey="'+key+'" data-hlab="'+esc(s.label)+'"'
   +(s.kind==='panel'?' data-jump="'+(s.label==='A'?'secPanelA':'secPanelB')+'"':' data-open="'+s.no+'"')
   +'>'
    +'<b class="'+(s.kind==='panel'?'panel':'')+'">'+esc(s.label)+'</b>'
    +'<span class="catMapRName"'+enTip(s.name)+'>'+esc(trCat(s.name))+'</span>'
    +'<em class="catMapRRef">'+esc(s.ref||'')+'</em>'
   +'</button>'
  ).join('');
  return (
   '<div class="catMapBlock'+(compact?' compact':'')+'" id="'+(key==='panelA'?'secPanelA':key==='panelB'?'secPanelB':'secFront')+'">'
    +'<div class="catBlockHead"><span class="catCodePill">'+esc(badge)+'</span><div><h3>'+esc(title)+'</h3><p>'+esc(sub)+'</p></div></div>'
    +'<div class="catMapGrid">'
     +'<div class="catMapPhoto">'
      +'<div class="catMapFrame" style="aspect-ratio:'+v.w+'/'+v.h+'">'
       +'<img decoding="async" '+sheetImgAttrs(v.img)+' alt="'+esc(title)+'">'
       +leaderSvg
       +pins
      +'</div>'
     +'</div>'
     +'<div class="catMapKey">'+rows+'</div>'
    +'</div>'
   +'</div>'
  );
 }

 // ---- Build Inline Scrollable CAD Sheet Cards for a Section ----
 function sheetSectionHtml(id,eyebrow,title,desc,matchPrefix){
  const list=(SHEETS_DATA.sheets||[]).filter(s=>s.code.startsWith(matchPrefix));
  if(!list.length)return '';
  return (
   '<section id="'+id+'" class="catDocSec" data-sec="'+id+'">'
    +'<div class="catDocSecHead">'
     +'<span class="catSecEyebrow">'+esc(eyebrow)+'</span>'
     +'<h2>'+esc(trCat(title))+'</h2>'
     +'<p>'+esc(trCat(desc))+'</p>'
    +'</div>'
    +'<div class="catSheetFeed">'
     +list.map(s=>
      '<figure class="catSheetCard" id="sheet-'+esc(s.code)+'">'
       +'<div class="catSheetTop">'
        +'<div class="catSheetMeta"><b>'+esc(s.code)+'</b><span>'+esc(s.title)+'</span></div>'
        +'<button type="button" class="catZoomTrig" data-zsheet="'+esc(s.code)+'" title="'+esc(trCat('Zoom in'))+'">'+CAT_ICO.zoom+'<span>'+esc(trCat('Zoom in'))+'</span></button>'
       +'</div>'
       +'<button type="button" class="catSheetBtn" data-zsheet="'+esc(s.code)+'" aria-label="'+esc(trCat('Zoom in')+' '+s.code+' '+s.title)+'">'
        +'<img decoding="async" '+sheetImgAttrs(s.img)+' width="'+s.w+'" height="'+s.h+'" alt="'+esc(s.code+' '+s.title)+'">'
       +'</button>'
      +'</figure>'
     ).join('')
    +'</div>'
   +'</section>'
  );
 }

 // ---- Render Filterable 48-Part Grid inside Parts Section ----
 function renderPartsGrid(){
  const host=$('catGridWrap');if(!host)return;
  const list=filteredItems();
  const cnt=$('catCount');
  if(cnt)cnt.textContent=list.length===items.length?trCat(items.length+' parts'):(list.length+' / '+items.length);
  if(!list.length){
   host.innerHTML='<div class="catEmpty">'+esc(trCat('No matching components for “'+st.q.trim()+'”.'))+'</div>';
   return;
  }
  let html='',last='';
  const showHeads=st.cat==='All'&&!st.q.trim();
  for(const it of list){
   if(showHeads&&last!==it.group){
    if(last)html+='</div>';
    html+='<h3 class="catSecHead">'+esc(trCat(it.group))+'</h3><div class="catGrid">';
    last=it.group;
   }else if(!showHeads&&!html){
    html+='<div class="catGrid">';
   }
   const qtyStr=qtyText(it),name=esc(trCat(it.name));
   html+=
    '<article class="catCard" data-no="'+it.no+'">'
     +'<button type="button" class="catThumb" data-open="'+it.no+'" aria-label="'+esc(trCat('Inspect'))+' '+name+'">'
      +'<img decoding="async" alt="'+name+'" src="data:image/webp;base64,'+it.img+'">'
      +'<span class="catNo">'+padNo(it.no)+'</span>'
     +'</button>'
     +'<div class="catCardBody">'
      +'<div class="catEyebrow">'
       +'<span class="catRefTxt" title="'+esc(it.ref)+'">'+esc(it.ref||'—')+'</span>'
       +(qtyStr?'<span class="catQty">'+esc(qtyStr)+'</span>':'')
      +'</div>'
      +'<button type="button" class="catName" data-open="'+it.no+'"'+enTip(it.name)+'>'+name+'</button>'
      +(it.spec?'<p class="catSpec">'+esc(enShow(it.spec))+'</p>':'')
     +'</div>'
     +(it.locate?'<button type="button" class="catLocMini" data-loc="'+it.no+'" title="'+esc(trCat('Locate in 3D'))+'">'+CAT_ICO.locate+'<span>'+esc(trCat('Locate'))+'</span>'+CAT_ICO.arrow+'</button>':'')
    +'</article>';
  }
  host.innerHTML=html+'</div>';
 }

 // The maker's own tool roll: one card after the sheets, outside items, so no count, search, total or numbering sees it.
 // data-sec="secPlc" keeps the last nav pill lit while this section is in view.
 function pouchSectionHtml(){
  const title="Maker's Tool Roll",name=esc(trCat(title)),src=typeof POUCH_THUMB==='string'?POUCH_THUMB:'';
  return (
   '<section id="secPouch" class="catDocSec" data-sec="secPlc">'
    +'<div class="catDocSecHead">'
     +'<span class="catSecEyebrow">KIT</span>'
     +'<h2>'+esc(trCat('Personal tools'))+'</h2>'
     +'<p>'+esc(trCat("The maker's favorite personal tool roll. Open to handle the tools in 3D."))+'</p>'
    +'</div>'
    +'<div class="catGrid">'
     +'<article class="catCard" data-pouch style="cursor:pointer">'
      +'<button type="button" class="catThumb" aria-label="'+name+'">'+(src?'<img decoding="async" alt="'+name+'" src="'+src+'">':'')+'</button>'
      +'<div class="catCardBody">'
       +'<div class="catEyebrow"><span class="catRefTxt">KIT</span></div>'
       +'<button type="button" class="catName"'+enTip(title)+'>'+name+'</button>'
       +'<p class="catSpec">'+esc(trCat('Waxed duck canvas · 6 pockets · 6 hand tools'))+'</p>'
      +'</div>'
      +'<button type="button" class="catLocMini" data-pouch title="'+esc(trCat('Hands-on view'))+'">'+CAT_ICO.pouch+'<span>'+esc(trCat('Hands-on view'))+'</span>'+CAT_ICO.arrow+'</button>'
     +'</article>'
    +'</div>'
   +'</section>'
  );
 }

 function scrollToTarget(id){
  const sc=$('catDoc'),el=$(id);
  if(!sc||!el)return;
  navLockUntil=performance.now()+600;
  const top=el.getBoundingClientRect().top-sc.getBoundingClientRect().top+sc.scrollTop-16;
  sc.scrollTo({top:Math.max(0,top),behavior:'smooth'});
 }

 function setActiveNav(secId){
  for(const b of modal.querySelectorAll('.catNavBtn')){
   b.classList.toggle('active',b.dataset.sec===secId);
  }
 }

 function mountHeaderNav(){
  const spread=modal.querySelector(':scope > .spread');
  if(!spread)return;
  spread.querySelector('.gdTabs')?.remove();
  spread.querySelector('.catNav')?.remove();
  spread.querySelector('.catHdrPdf')?.remove();
  const nav=document.createElement('nav');
  nav.className='catNav';nav.setAttribute('aria-label',trCat('Catalog sections'));
  nav.innerHTML=
   '<button type="button" class="catNavBtn active" data-sec="secOverview">'+esc(trCat('Catalog overview')==='Catalog overview'?'Overview':trCat('Catalog overview'))+'</button>'
   +'<button type="button" class="catNavBtn" data-sec="secParts">'+esc(trCat('Parts'))+' <em>'+items.length+'</em></button>'
   +'<button type="button" class="catNavBtn" data-sec="secPower">'+esc(trCat('Power'))+'</button>'
   +'<button type="button" class="catNavBtn" data-sec="secControl">'+esc(trCat('Control'))+'</button>'
   +'<button type="button" class="catNavBtn" data-sec="secPlc">PLC</button>';
  nav.onclick=e=>{
   const b=e.target.closest('.catNavBtn');if(!b)return;
   st.detailNo=null;renderDetail();st.sheetZoom=null;renderSheetLightbox();
   setActiveNav(b.dataset.sec);
   scrollToTarget(b.dataset.sec);
  };
  const pdfA=document.createElement('a');
  pdfA.className='catHdrPdf';pdfA.href=PDF_URL;pdfA.download='EV_Circuit.pdf';
  pdfA.title=trCat('Download printable A3 PDF catalog');
  pdfA.innerHTML=CAT_ICO.dl+'<span>A3 PDF</span>';
  const closeBtn=spread.querySelector(':scope>button');
  spread.insertBefore(nav,closeBtn);
  spread.insertBefore(pdfA,closeBtn);
 }

 function openCatalog(opts={}){
  if(typeof opts==='string')opts={};
  hideReturnPill();
  window._evCleanupModal?.();
  if(!opts.keepState){
   st.cat='All';st.q='';st.detailNo=opts.detailNo??null;st.sheetZoom=null;
  }else{
   st.detailNo=opts.detailNo??null;st.sheetZoom=null;
  }

  const chips=['All',...catNames].map(c=>{
   const short=c==='All'?'All':c
    .replace('Power distribution','Power')
    .replace('Control and protection','Control')
    .replace('Traction and feedback','Traction')
    .replace('Operator controls and indicators','Controls & I/O')
    .replace('Terminal blocks and hardware','Terminals & HW')
    .replace('Wires, terminals and insulation','Wires & Lugs');
   return '<button type="button" class="catChip'+(st.cat===c?' active':'')+'" data-cat="'+esc(c)+'">'+esc(trCat(short))+'</button>';
  }).join('');

  const persp=(SHEETS_DATA.overview||{}).persp;
  const sysSheet=(SHEETS_DATA.sheets||[]).find(s=>s.code==='EV-000');

  dialog('Catalog',
   '<div class="catShell">'
    +'<div id="catDoc" class="catDoc">'
     // 1. Overview & Interactive Arrangement Maps
     +'<section id="secOverview" class="catDocSec" data-sec="secOverview">'
      +'<div class="catHero">'
       +'<div class="catHeroCopy">'
        +'<span class="catSecEyebrow">EV CONTROL PANEL</span>'
        +'<h2>'+esc(trCat('Hardware Catalog'))+'</h2>'
        +'<p>'+esc(trCat('48 V / 24 V · Arrangement, parts list, and schematics.'))+'</p>'
        +'<div class="catHeroStats">'
         +'<div><strong>'+items.length+'</strong><span>'+esc(trCat('Parts'))+'</span></div>'
         +'<div><strong>'+(SHEETS_DATA.sheets?.length||13)+'</strong><span>'+esc(trCat('Zoomable sheets'))+'</span></div>'
         +'<div><strong>48 / 24 V</strong><span>'+esc(trCat('Dual Bus'))+'</span></div>'
         +'<div><strong>2 kW</strong><span>BLDC</span></div>'
        +'</div>'
       +'</div>'
       +(persp?'<div class="catHeroImg"><img '+sheetImgAttrs(persp.img)+' alt="'+esc(trCat('EV Control Panel perspective'))+'"></div>':'')
      +'</div>'
      +mapCardHtml('front','EV-001',trCat('General Arrangement'),trCat('Click a pin or row to inspect.'))
      +'<div class="catPanelPair">'
       +mapCardHtml('panelA','EV-002 · A',trCat('Panel A · Control'),'TB1–2 · D1 · CB1 · PS1 · A1 · RY6 · FL1 · TB8',true)
       +mapCardHtml('panelB','EV-002 · B',trCat('Panel B · Drive'),'TB3–4 · F1 · SSR1 · R1 · U1 · MC1 · RY8 · TB7',true)
      +'</div>'
      +(sysSheet?
       '<figure class="catSheetCard" id="sheet-EV-000">'
        +'<div class="catSheetTop"><div class="catSheetMeta"><b>EV-000</b><span>'+esc(trCat('System overview'))+'</span></div><button type="button" class="catZoomTrig" data-zsheet="EV-000">'+CAT_ICO.zoom+'<span>'+esc(trCat('Zoom in'))+'</span></button></div>'
        +'<button type="button" class="catSheetBtn" data-zsheet="EV-000" aria-label="'+esc(trCat('Zoom in')+' EV-000 '+trCat('System overview'))+'"><img decoding="async" '+sheetImgAttrs(sysSheet.img)+' width="'+sysSheet.w+'" height="'+sysSheet.h+'" alt="EV-000 '+esc(trCat('System overview'))+'"></button>'
       +'</figure>':'')
     +'</section>'

     // 2. Parts Catalog (48 Studio Components)
     +'<section id="secParts" class="catDocSec" data-sec="secParts">'
      +'<div class="catDocSecHead">'
       +'<span class="catSecEyebrow">PARTS · '+items.length+' ITEMS</span>'
       +'<h2>'+esc(trCat('Parts'))+'</h2>'
      +'</div>'
      +'<div class="catPartsFilter">'
       +'<div class="catControls">'
        +'<label class="catSearch">'
         +CAT_ICO.search
         +'<input id="catQuery" type="search" placeholder="'+esc(trCat('Search part, ref, or spec'))+'" value="'+esc(st.q)+'" autocomplete="off" spellcheck="false">'
         +'<button type="button" id="catClear" class="catClear"'+(st.q?'':' hidden')+' aria-label="'+esc(trCat('Clear search'))+'">'+CAT_ICO.clear+'</button>'
        +'</label>'
        +'<span id="catCount" class="catCount"></span>'
       +'</div>'
       +'<div class="catChips" role="group" aria-label="'+esc(trCat('Categories'))+'">'+chips+'</div>'
      +'</div>'
      +'<div id="catGridWrap"></div>'
     +'</section>'

     // 3. Power Circuits
     +sheetSectionHtml('secPower','EV-101 – EV-102','Power Circuits','48 V supply and drive bus.','EV-1')
     // 4. Control Circuits
     +sheetSectionHtml('secControl','EV-201 – EV-205','Control Circuits',(typeof ev==='object'&&ev?.specs?.brakeType==='analog')?'24 V PLC I/O, relays, and signals · Active Analog Brake: 3-pin TB5B (1:+5V · 2:BRK_AN → Controller Pin 2 · 3:RTN).':'24 V PLC I/O, relays, and signals.','EV-2')
     // 5. PLC Program
     +sheetSectionHtml('secPlc','EV-301 – EV-305','PLC Program','I/O map, ladder logic, and IL.','EV-3')
     // 6. Personal tools
     +pouchSectionHtml()
    +'</div>'
    +'<div id="catDetail" class="catDetail" role="dialog" aria-modal="true" hidden></div>'
    +'<div id="catSheetZoom" class="catDetail catZoomOverlay" role="dialog" aria-modal="true" hidden></div>'
   +'</div>'
  );

  window._evCleanupModal=cleanupCatalog;
  mountHeaderNav();
  renderPartsGrid();
  bindCatalogLoaders(modal);

  const sc=$('catDoc');
  if(opts.scrollTop&&sc)sc.scrollTop=opts.scrollTop;
  if(opts.section)scrollToTarget(opts.section);
  if(st.detailNo!=null)renderDetail();

  // Track active section while scrolling smoothly
  secObserver?.disconnect();
  if(sc&&typeof IntersectionObserver!=='undefined'){
   secObserver=new IntersectionObserver(entries=>{
    if(!sc.isConnected||performance.now()<navLockUntil)return;
    const vis=entries.filter(e=>e.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top);
    if(vis.length)setActiveNav(vis[0].target.dataset.sec);
   },{root:sc,rootMargin:'-12% 0px -70% 0px',threshold:0});
   for(const s of sc.querySelectorAll('.catDocSec'))secObserver.observe(s);
  }

  // Hover sync between hotspot pins and key rows inside each map card
  const setHi=(key,lab)=>{
   for(const svg of sc.querySelectorAll('.catLeaders')){
    const matchMap=!!lab&&!!svg.querySelector('.catLeader[data-hkey="'+key+'"]');
    svg.classList.toggle('has-hi',matchMap);
   }
   for(const el of sc.querySelectorAll('.catPin[data-hkey],.catMapRow[data-hkey],.catLeader[data-hkey]')){
    const on=!!lab&&el.dataset.hkey===key&&el.dataset.hlab===lab;
    el.classList.toggle('hi',on);
    if(on&&el.classList.contains('catLeader')&&el.parentNode)el.parentNode.appendChild(el);
   }
  };
  sc.onpointerover=e=>{
   const el=e.target.closest('.catPin[data-hkey],.catMapRow[data-hkey]');
   setHi(el?.dataset.hkey||'',el?.dataset.hlab||'');
  };
  sc.onpointerleave=()=>setHi('','');

  const qIn=$('catQuery'),qClr=$('catClear');
  if(qIn){qIn.oninput=()=>{st.q=qIn.value;if(qClr)qClr.hidden=!st.q;renderPartsGrid();if(st.q.trim())setActiveNav('secParts')}}
  if(qClr){qClr.onclick=()=>{st.q='';if(qIn){qIn.value='';qIn.focus()}qClr.hidden=true;renderPartsGrid();setActiveNav('secParts')}}

  const shell=modal.querySelector('.catShell');
  if(shell){
   shell.onclick=e=>{
    const chip=e.target.closest('.catChip');
    if(chip){
     st.cat=chip.dataset.cat;
     for(const b of shell.querySelectorAll('.catChip'))b.classList.toggle('active',b===chip);
     renderPartsGrid();return;
    }
    if(e.target.closest('[data-pouch]')){window._evPouch?.open?.();return}
    const jump=e.target.closest('[data-jump]');
    if(jump){scrollToTarget(jump.dataset.jump);return}
    const locBtn=e.target.closest('[data-loc],[data-dloc]');
    if(locBtn){locateItem(items.find(x=>x.no===+(locBtn.dataset.loc||locBtn.dataset.dloc)));return}
    const schBtn=e.target.closest('[data-dschem]');
    if(schBtn){
     const code=schBtn.dataset.dschem;
     st.detailNo=null;renderDetail();
     scrollToTarget('sheet-'+code);
     return;
    }
    const zBtn=e.target.closest('[data-zsheet]');
    if(zBtn){st.sheetZoom=zBtn.dataset.zsheet;renderSheetLightbox();return}
    const zNav=e.target.closest('[data-znav]');
    if(zNav&&!zNav.disabled){
     const sh=SHEETS_DATA.sheets||[],i=sh.findIndex(x=>x.code===st.sheetZoom),nxt=sh[i+ +zNav.dataset.znav];
     if(nxt){st.sheetZoom=nxt.code;renderSheetLightbox()}
     return;
    }
    if(e.target.closest('[data-zclose]')||e.target.id==='catSheetZoom'){
     st.sheetZoom=null;renderSheetLightbox();return;
    }
    const openBtn=e.target.closest('[data-open]');
    if(openBtn){st.detailNo=+openBtn.dataset.open;renderDetail();return}
    const navBtn=e.target.closest('[data-dnav]');
    if(navBtn&&!navBtn.disabled){
     const list=filteredItems(),useList=list.some(x=>x.no===st.detailNo)?list:items;
     const idx=useList.findIndex(x=>x.no===st.detailNo),nxt=useList[idx+ +navBtn.dataset.dnav];
     if(nxt){st.detailNo=nxt.no;renderDetail()}
     return;
    }
    if(e.target.closest('[data-dclose]')||e.target.id==='catDetail'){
     st.detailNo=null;renderDetail();return;
    }
   };
  }
 }

 function catalogItemForDevice(devId){
  const name=DEVICE_TO_PART[devId];
  return name?items.find(x=>x.name===name)||null:null;
 }
 function openCatalogForDevice(devId){
  const it=catalogItemForDevice(devId);
  if(!it)return openCatalog();
  openCatalog({detailNo:it.no});
 }

 function cleanupCatalog(){
  secObserver?.disconnect();secObserver=null;navLockUntil=0;
  modal.querySelectorAll(':scope > .spread :is(.catNav,.catHdrPdf)').forEach(el=>el.remove());
  modal.classList.remove('catalogModal');
  st.detailNo=null;st.sheetZoom=null;zState.drag=null;
  delete window._evCleanupModal;
 }
 modal.addEventListener('close',()=>{if(!modal.open&&window._evCleanupModal===cleanupCatalog)cleanupCatalog()});
 modal.addEventListener('cancel',e=>{
  if(!modal.classList.contains('catalogModal'))return;
  if(st.sheetZoom){e.preventDefault();st.sheetZoom=null;renderSheetLightbox()}
  else if(st.detailNo!=null){e.preventDefault();st.detailNo=null;renderDetail()}
 });
 modal.addEventListener('keydown',e=>{
  if(!modal.classList.contains('catalogModal'))return;
  if(e.key==='Tab'&&(st.sheetZoom||st.detailNo!=null)){
   const ov=$(st.sheetZoom?'catSheetZoom':'catDetail');
   const buttons=[...ov.querySelectorAll('button:enabled')].filter(b=>b.getClientRects().length);
   const first=buttons[0],last=buttons.at(-1);
   if(first&&(!ov.contains(e.target)||e.target===(e.shiftKey?first:last))){
    e.preventDefault();(e.shiftKey?last:first).focus()
   }
   return
  }
  if(st.sheetZoom){
   const sh=SHEETS_DATA.sheets||[],i=sh.findIndex(x=>x.code===st.sheetZoom);
   if(e.code==='ArrowLeft'&&i>0){st.sheetZoom=sh[i-1].code;renderSheetLightbox();e.preventDefault()}
   else if(e.code==='ArrowRight'&&i<sh.length-1){st.sheetZoom=sh[i+1].code;renderSheetLightbox();e.preventDefault()}
   else if(e.code==='Equal'||e.code==='NumpadAdd'){zState.scale=clamp(zState.scale*1.3,1,4);applySheetZoom();e.preventDefault()}
   else if(e.code==='Minus'||e.code==='NumpadSubtract'){zState.scale=clamp(zState.scale/1.3,1,4);applySheetZoom();e.preventDefault()}
   else if(e.code==='Digit0'){zState.scale=1;zState.x=0;zState.y=0;applySheetZoom();e.preventDefault()}
   return;
  }
  if(st.detailNo!=null){
   if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
    e.preventDefault();
    const list=filteredItems(),useList=list.some(x=>x.no===st.detailNo)?list:items;
    const idx=useList.findIndex(x=>x.no===st.detailNo),nxt=useList[idx+(e.code==='ArrowRight'?1:-1)];
    if(nxt){st.detailNo=nxt.no;renderDetail()}
   }
  }
 });

 if(typeof socketDock!=='undefined'&&socketDock){
  new MutationObserver(()=>{if(!socketDock.hidden&&!retPill.hidden)hideReturnPill()}).observe(socketDock,{attributes:true,attributeFilter:['hidden']});
 }

 if(typeof EV_I18N==='object'&&EV_I18N?.onChange)EV_I18N.onChange(()=>{if(pillItem)showReturnPill(pillItem)});
 if($('info'))$('info').onclick=()=>openCatalog();
 window.openCatalog=openCatalog;
 window.catalogItemForDevice=catalogItemForDevice;
 window.openCatalogForDevice=openCatalogForDevice;
}
