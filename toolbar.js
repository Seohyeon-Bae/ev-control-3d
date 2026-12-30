// Vector controls with a stable hit area, keyboard name and state.
const trTb=(s,ctx)=>trUi(s,ctx);
const iconPaths={
 info:'M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3Z',
 settingsBtn:'<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="m15.6 8.4-1.9 5.3-5.3 1.9 1.9-5.3 5.3-1.9Z"/>',
 reset:'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
 move:'M5 3v16h16M5 19l6-6M2 6l3-3 3 3M18 16l3 3-3 3',
 orbitBtn:'M12 2.5v19M2.5 12h19M9 5.5 12 2.5 15 5.5M9 18.5 12 21.5 15 18.5M5.5 9 2.5 12 5.5 15M18.5 9 21.5 12 18.5 15',
 orbitRot:'<path d="M16.466 7.5C15.643 4.237 13.952 2 12 2 9.239 2 7 6.477 7 12s2.239 10 5 10c.342 0 .677-.069 1-.2"/><path d="m15.194 13.707 3.814 1.86-1.86 3.814"/><path d="M19 15.57c-1.804.885-4.274 1.43-7 1.43-5.523 0-10-2.239-10-5s4.477-5 10-5c4.838 0 8.873 1.718 9.8 4"/>',
 lid:'M3 6.5h18v3.5H3ZM4.5 10v10h15V10M8 10v6M12 10v6M16 10v6',
 lidOpen:'M3.5 7.5 20.5 4M4.5 11.5V20h15v-8.5M8 11.5v5M12 11.5v5M16 11.5v5M4.5 17.5h15',
 tags:'M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42ZM7.5 7.5h.01',
 quality:'<circle cx="12" cy="12" r="8.2" fill="currentColor" fill-opacity=".22"/><path d="M17.8 6.2A8.2 8.2 0 0 1 6.2 17.8 9.2 9.2 0 0 0 17.8 6.2Z" fill="currentColor" fill-opacity=".68" stroke="none"/><circle cx="12" cy="12" r="8.2"/><circle cx="9.1" cy="8.9" r="1.9" fill="currentColor" stroke="none"/>',
 qualityFast:'<circle cx="12" cy="12" r="8.2" stroke-width="1.55"/><ellipse cx="12" cy="12" rx="3.9" ry="8.2" stroke-width="1.35"/><path d="M3.8 12h16.4" stroke-width="1.35"/><path d="M5.4 7.7h13.2M5.4 16.3h13.2" stroke-width="1.15" opacity=".7"/>',
 minus:'M5 12h14',plus:'M5 12h14M12 5v14',
 home:'M3 8V4.5A1.5 1.5 0 0 1 4.5 3H8M16 3h3.5A1.5 1.5 0 0 1 21 4.5V8M21 16v3.5a1.5 1.5 0 0 1-1.5 1.5H16M8 21H4.5A1.5 1.5 0 0 1 3 19.5V16M7 7h4v10H7ZM13 7h4v4.5h-4ZM13 13.5h4V17h-4Z',
 viewBtn:'M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3ZM12 10a3 3 0 1 0 0 6 3 3 0 1 0 0-6Z',
 keysBtn:'M10 8h.01M12 12h.01M14 8h.01M16 12h.01M18 8h.01M6 8h.01M7 16h10M8 12h.01M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
 fold:'M4 8l8 8 8-8',
 terminals:'M3 6.5h18v11H3ZM9 6.5v11M15 6.5v11M6 3v3.5M12 3v3.5M18 3v3.5M6 17.5V21M12 17.5V21M18 17.5V21M6 10.6a1.4 1.4 0 1 0 0 2.8a1.4 1.4 0 1 0 0-2.8ZM12 10.6a1.4 1.4 0 1 0 0 2.8a1.4 1.4 0 1 0 0-2.8ZM18 10.6a1.4 1.4 0 1 0 0 2.8a1.4 1.4 0 1 0 0-2.8Z',
 plcProgram:'M2.5 12H8.5M8.5 5.5v13M15.5 5.5v13M15.5 12H21.5',
 faults:'M12 3 2.5 19.5h19ZM12.7 8.5 9.8 13.2h2.7l-1 4 3.2-4.8h-2.6Z'
};
for(const [k,d] of Object.entries(iconPaths)){
 const b=$(k);if(!b)continue;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
 const setSvg=(el,spec)=>{const h=spec.startsWith('<')?spec:'<path d="'+spec+'"/>';if(el._h!==h){el._h=h;el.innerHTML=h}};
 setSvg(svg,d);b.classList.add('iconButton');
 const iconOnly=k==='minus'||k==='plus';
 if(iconOnly){b.textContent='';b.classList.add('iconOnly')}
 function paint(){
  const raw=b.textContent.trim()||b.getAttribute('aria-label')||k;
  const title=k==='faults'&&raw!=='Fault test'&&raw!==trTb('Fault test')?trTb('Fault test')+' · '+raw:raw;
  b.setAttribute('aria-label',title);b.title=title;
  if(k==='plcProgram'&&typeof showPlcState==='function')showPlcState();
  const on=k==='tags'?labels:k==='lid'?(typeof ductOpen==='boolean'?ductOpen:G.cover&&!G.cover.visible):k==='move'?arrange:k==='orbitBtn'?orbitMode:k==='quality'?quality:k==='fold'?(document.querySelector('main')?.classList.contains('deck-off')||$('panel').classList.contains('folded')):false;
  if(k==='quality')b.title=trTb(on?'Graphics · High (HDR · AO · bloom) · click for Fast':'Graphics · Fast (lightweight) · click for High');
  if(k==='orbitBtn'||k==='lid'||k==='quality'){
   const want=k==='orbitBtn'?(on?iconPaths.orbitRot:iconPaths.orbitBtn):k==='lid'?(on?iconPaths.lidOpen:iconPaths.lid):(on?iconPaths.quality:iconPaths.qualityFast);
   setSvg(svg,want);
  }
  if(['move','orbitBtn','tags','lid','quality'].includes(k))b.setAttribute('aria-pressed',String(!!on));
  b.classList.toggle('chosen',!!on);if(svg.parentNode!==b)b.prepend(svg)
 }
 paint();new MutationObserver(paint).observe(b,{childList:true,characterData:true,subtree:true})
}
$('info').onclick=()=>{
 const seen=new Set();let html='',last='',count=0;
 for(const [group,name,img] of GALLERY){
  if(seen.has(name))continue;seen.add(name);count++;
  if(last!==group){if(last)html+='</div>';html+='<h3 class="partHead">'+esc(group)+'</h3><div class="partGrid">';last=group}
  html+='<figure><img decoding="async" alt="'+esc(name)+'" src="data:image/webp;base64,'+img+'"><figcaption>'+esc(name)+'</figcaption></figure>'
 }
 dialog('Parts · '+count,html+'</div>');
};

// Display-only tidying of dialogs and dock built elsewhere. No state or logic is touched; each step is a no-op if the markup changes.
{
 const body=$('body');
 const make=(tag,cls,text)=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el};
 const recoverText=()=>{
  const say=steps=>uiKo()?'복구: '+steps.map(s=>trTb(s)).join(' → '):'Recover · '+steps.join(' → ');
  if(wiring.blown){
   const steps=[];
   if(wiring.fault!=='none')steps.push('Clear short');
   if(ev.hw.breakerA2)steps.push('Breaker OFF');
   if(typeof isCoverRemoved==='function'&&!isCoverRemoved('fuse'))steps.push('Fuse cover OFF');
   steps.push('Replace Fuse');
   return say(steps);
  }
  if(wiring.trip)return say(wiring.fault!=='none'?['Clear short','Breaker ON']:['Breaker ON']);
  return '';
 };
 const tidyProtection=()=>{
  const out=$('protection');if(!out)return;
  const clear=$('none');if(clear&&(clear.textContent==='Clear'||clear.textContent===trTb('Clear')))clear.textContent=trTb('Clear short');
  const need=recoverText();
  let note=body.querySelector('.recover');
  if(!need){note?.remove();return}
  const shown=need;
  if(!note)out.after(note=make('p','recover',shown));else if(note.textContent!==shown)note.textContent=shown
 };
 const uiIcons={
  locate:'<svg class="uiIco" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 1.6v2.7M9 13.7v2.7M1.6 9h2.7M13.7 9h2.7M5.5 3.4A6.4 6.4 0 0 1 12.5 3.4M14.6 5.5A6.4 6.4 0 0 1 14.6 12.5M12.5 14.6A6.4 6.4 0 0 1 5.5 14.6M3.4 12.5A6.4 6.4 0 0 1 3.4 5.5"/><circle cx="9" cy="9" r="1.75" fill="currentColor" stroke="none"/></svg>',
  swap:'<svg class="uiIco" viewBox="0 0 18 18" aria-hidden="true"><path d="M3.5 6.2h11M11.7 3.5l2.8 2.7-2.8 2.7M14.5 11.8h-11M6.3 9.1l-2.8 2.7 2.8 2.7"/></svg>',
  plug:'<svg class="uiIco" viewBox="0 0 18 18" aria-hidden="true"><path d="M4.5 4.5v5a2 2 0 0 0 2 2h7.5M11.2 8.7 14 11.5l-2.8 2.8"/></svg>',
  tight:'<svg class="badgIco" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.2"/><path d="M4.8 7.1 6.4 8.7 9.4 5.5"/></svg>',
  mated:'<svg class="badgIco" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 7h3.2M8.8 7H12M5.2 4.5h3.6v5H5.2Z"/></svg>',
  open:'<svg class="badgIco" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="4.8" stroke-dasharray="3 2.5"/></svg>',
  moved:'<svg class="badgIco" viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 5h8.5M8.8 2.8 11 5 8.8 7.2M11.5 9H3M5.2 6.8 3 9l2.2 2.2"/></svg>',
  cover:'<svg class="badgIco" viewBox="0 0 14 14" aria-hidden="true"><rect x="2.5" y="6" width="9" height="5.5" rx="1.2"/><path d="M4.5 6V4.5a2.5 2.5 0 0 1 5 0V6"/></svg>'
 };
 const tidyLegend=()=>{
  const read=$('readWire');if(!read)return;
  const secVal=$('section')?.value||'';
  const mode=secVal==='Covers'?'cov':secVal==='Motor · Hall'?'mh':'pin';
  const langKey=typeof EV_I18N==='object'&&EV_I18N?EV_I18N.getLang():'en';
  let leg=body.querySelector('.pinLegend');
  if(leg)leg.hidden=true;
  // Upgrade Unicode glyphs and generic OK badges in Terminals modal to crisp hardware-specific labels + icons.
  for(const btn of body.querySelectorAll('.striprow button.zoomPin')){
   if(!btn.querySelector('svg'))btn.innerHTML=uiIcons.locate;
  }
  for(const b of body.querySelectorAll('.striprow>button:first-child b')){
   if(b.dataset.badg)continue;
   const raw=b.textContent.trim().toUpperCase();
   const rowTxt=(b.parentElement?.textContent||'').toLowerCase();
   const isPlug=/plug|xt90|pin \d/.test(rowTxt);
   let label=raw,ico='';
   if(raw==='OK'){label=isPlug?'MATED':'CONNECTED';ico=isPlug?uiIcons.mated:uiIcons.tight}
   else if(raw==='CLOSED'){ico=uiIcons.cover}
   else if(raw==='OPEN'||raw==='LOOSE'){ico=uiIcons.open}
   else if(raw==='MOVED'||raw==='SWAPPED'){ico=uiIcons.moved}
   else if(raw==='COVER'||raw==='LOCKED'){ico=uiIcons.cover}
   if(ico){
    const ctx=(mode==='cov'&&(raw==='OPEN'||raw==='CLOSED'))?'cover':undefined;
    b.dataset.badg='1';b.setAttribute('data-i18n-skip','1');
    b.innerHTML=ico+'<span>'+esc(trTb(label,ctx))+'</span>';
   }
  }
 };
 window._evTidyTerminals=tidyLegend;
 // Hide obsolete artificial Fault test button while keeping DOM node intact for lab.js references.
 {const fb=$('faults');if(fb){fb.hidden=true;fb.tabIndex=-1;fb.setAttribute('aria-hidden','true')}}
 new MutationObserver(()=>{tidyProtection();tidyLegend()}).observe(body,{childList:true,subtree:true,characterData:true});
 // Crisp, scannable Guide modal (replaces dense legacy table & removes obsolete Fault test entry).
 if($('help')){
  $('help').onclick=()=>dialog('Guide',`
<div class="gSec">
 <h3 class="gHead">Quick Start</h3>
 <ol class="gSteps">
  <li><span class="gNum">1</span><div class="gTxt"><strong>Power ON</strong><span>Turn the <b>Breaker</b> switch on</span></div><span class="gKey kcol"><kbd>${esc(keyText(keys.breaker))}</kbd></span></li>
  <li><span class="gNum">2</span><div class="gTxt"><strong>Start system</strong><span>Press <b>START</b> (enters Neutral)</span></div><span class="gKey kcol"><kbd>${esc(keyText(keys.start))}</kbd></span></li>
  <li><span class="gNum">3</span><div class="gTxt"><strong>Shift to D or R</strong><span>Hold <b>Brake</b> and tap <b>D</b> / <b>R</b> <em>(mouse: click Brake, then D / R)</em></span></div><span class="gKey kcol"><kbd>${esc(keyText(keys.brake))}</kbd> + <kbd>${esc(keyText(keys.D))}</kbd>/<kbd>${esc(keyText(keys.R))}</kbd></span></li>
  <li><span class="gNum">4</span><div class="gTxt"><strong>Drive</strong><span>Release <b>Brake</b>, then drag or hold <b>Throttle</b></span></div><span class="gKey kcol"><kbd>${esc(keyText(keys.accelerator))}</kbd> · <kbd>${esc(keyText(keys.pedalUp))}</kbd>/<kbd>${esc(keyText(keys.pedalDown))}</kbd></span></li>
 </ol>
 <div class="gSub">
  <div><b>Neutral</b> Tap <b>N</b> anytime after START <span class="kcol"><kbd>${esc(keyText(keys.N))}</kbd></span></div>
  <div><b>Lights</b> Lights · Turn · Hazard <span class="kcol"><kbd>${esc(keyText(keys.light))}</kbd> · <kbd>${esc(keyText(keys.left))}</kbd>/<kbd>${esc(keyText(keys.center))}</kbd>/<kbd>${esc(keyText(keys.right))}</kbd> · <kbd>${esc(keyText(keys.hazard))}</kbd></span></div>
 </div>
</div>
<div class="gSec">
 <h3 class="gHead">3D View</h3>
 <div class="gList">
  <div class="gRow"><b>Pan &amp; Rotate</b><span>Left-drag follows <b>Pan / Rotate</b> · Right/Middle-drag always rotates</span></div>
  <div class="gRow"><b>Zoom &amp; Reset</b><span>Scroll zooms · Double-click empty space for Overview</span></div>
  <div class="gRow"><b>Touch</b><span>2-finger drag or twist rotates · Pinch zooms · Double-tap resets</span></div>
  <div class="gRow kcol"><b>Shortcuts</b><span><kbd>←</kbd>/<kbd>→</kbd> Rotate · <kbd>-</kbd>/<kbd>=</kbd> Zoom · <kbd>0</kbd> Overview · <kbd>1</kbd>–<kbd>5</kbd> Panel zones</span></div>
 </div>
</div>
<div class="gSec">
 <h3 class="gHead">Wiring &amp; Hardware</h3>
 <div class="gList">
  <div class="gRow"><b>Terminals</b><span>Open cover, click screw to release wire, drag to move or swap.</span></div>
  <div class="gRow"><b>Wiring ducts</b><span>Click any duct lid to open or close, or toggle <b>Duct closed / open</b>.</span></div>
  <div class="gRow"><b>Protection</b><span>Shorts trip the 63 A breaker or blow the 50 A fuse. Replace fuse with Breaker OFF.</span></div>
  <div class="gRow"><b>Move parts</b><span>Toggle <b>Move parts</b>, then drag devices. Double-click or double-tap to reset.</span></div>
  <div class="gRow"><b>Dials &amp; Fine</b><span>Click or drag selectors · Use <b>Fine</b> for exact throttle · Drag flasher dial (300–1600 ms).</span></div>
 </div>
</div>
<div class="gSec">
 <h3 class="gHead">Panels &amp; Monitor</h3>
 <div class="gList">
  <div class="gRow"><b>Close-up monitor</b><span>Follows active parts automatically. Click to locate in 3D, switch target, or fold.</span></div>
  <div class="gRow"><b>Views &amp; Tools</b><span>Use <b>Views</b> for panel presets, <b>PLC</b> for ladder logic, and <b>Catalog</b> for schematics.</span></div>
 </div>
</div>
<p class="guideNote">Ratings and curves are approximate for simulation.</p>`);
 }
 // Concise, two-tier readable alert banners (#why) & crisp toasts (#notice).
 {
  const _origSetText=typeof setText==='function'?setText:null;
  // Warnings are shown as the plain sentences ui.js writes: the cause first, then what to do.
  const polishAction=a=>String(a||'').trim();
  const polishHead=h=>String(h||'').trim().replace(/\.$/,'')+'.';
  const polishToast=t=>String(t||'').trim();
  const whyTagFor=h=>{
   if(/arced/i.test(h))return 'ARC';
   if(/tripped/i.test(h))return 'TRIP';
   if(/short/i.test(h))return 'SHORT';
   if(/fuse/i.test(h))return 'FUSE';
   if(/series|overvoltage/i.test(h))return 'OV';
   if(/reversed|swapped|sequence|miswired/i.test(h))return 'MISWIRE';
   if(/open|disconnected|loose|no battery|no 24|no 48/i.test(h))return 'OPEN_TAG';
   return 'FAULT';
  };
  let lastRawWhy=null,lastWhyIn=null,lastNoteIn=null;
  const renderWhy=raw=>{
   if(raw===lastWhyIn)return;lastWhyIn=raw;
   const clean=fmtUi(raw);
   if(clean===lastRawWhy)return;
   lastRawWhy=clean;
   const el=$('why');if(!el)return;
  const paint=(head,act,noLoc=false)=>{
    const rawTag=whyTagFor(head);
    const tag=trTb(rawTag)==='OPEN_TAG'?'OPEN':trTb(rawTag);
    const stop=x=>x&&!/[.!?]$/.test(x)&&/\.$/.test(head)?x+'.':x;
    // Serious faults read like a safety notice: signal word, formal statement, formal instruction.
    const danger=/arced|cannot clear|in series|blocking diode/i.test(head);
    const serious=danger||/tripped|blew|short|reversed|miswired|BRK wire|stuck high/i.test(head);
    const formal=x=>serious?x.replace(/옮겨 주세요/g,'옮기십시오').replace(/바로잡아 주세요/g,'바로잡으십시오').replace(/바꿔 꽂아 주세요/g,'바꿔 꽂으십시오').replace(/바꿔 주세요/g,'바꾸십시오').replace(/꽂아 주세요/g,'꽂으십시오').replace(/올려 주세요/g,'올리십시오').replace(/열어 주세요/g,'여십시오').replace(/눌러 주세요/g,'누르십시오').replace(/내려 주세요/g,'내리십시오').replace(/끼워 주세요/g,'끼우십시오').replace(/확인해 주세요/g,'확인하십시오').replace(/해 주세요/g,'하십시오').replace(/세요(?=[.\s]|$)/g,'십시오').replace(/됐습니다/g,'되었습니다'):x;
    const fh=(serious?trTb(danger?'DANGER':'WARNING')+'! ':'')+formal(stop(trTb(fmtUi(head)))),fa=act?formal(stop(trTb(fmtUi(act)))):'';
    el.title=fa?fh+' '+fa:fh;
    el.innerHTML='<span class="whyTag">'+esc(tag)+'</span><span class="whyStack"><span class="whyHead">'+esc(fh)+'</span>'+(fa?' <span class="whyAct">'+esc(fa)+'</span>':'')+'</span>'+(noLoc?'':'<span class="whyLoc" aria-hidden="true">'+esc(trTb('Locate'))+'</span>');
   };
   // Handle 3-sentence live arc-strike danger alerts cleanly (cause + result / recovery).
   let m;
   if(m=/^(.+?)\.\s*The terminal arced and the wire was thrown off\.\s*(.+)$/.exec(clean)){
    const c1=m[1],c2=m[2];
    const head=c1+'. The terminal arced and the wire was thrown off.';
    let act;
    if(/Unplug a battery/i.test(c2))act='The breaker cannot clear this short. Unplug a battery or choose another terminal.';
    else if(/fuse blew/i.test(c2))act=c2.replace(/\.$/,'')+'. Turn the breaker off and replace the fuse.';
    else act=c2.replace(/\.$/,'')+'. Reconnect the wire, then reset the breaker.';
    paint(head,act,true);return;
   }
   const idx=clean.indexOf('. ');
   if(idx>0&&idx<clean.length-2){
    paint(polishHead(clean.slice(0,idx)),polishAction(clean.slice(idx+2)));
   }else{
    paint(polishHead(clean),'');
   }
  };
  if(_origSetText){
   setText=function(k,v){
    if(k==='why')return renderWhy(v);
    if(k==='notice'){if(v===lastNoteIn)return;lastNoteIn=v;return _origSetText(k,polishToast(v))}
    return _origSetText(k,v);
   };
  }
  const _origWarn=typeof warn==='function'?warn:null;
  if(_origWarn)warn=function(text){return _origWarn(polishToast(text))};
  if(typeof EV_I18N==='object'&&EV_I18N?.onChange)EV_I18N.onChange(()=>{lastRawWhy=lastWhyIn=lastNoteIn=null});
 }
 const dock=$('socketDock');
 if(dock){
  const tidyDock=()=>{
   if(!dock.hidden)koDom(dock);
   const st=dock.querySelector('strong');
   if(st){const c=fmtUi(st.textContent);if(st.textContent!==c){st.textContent=c;st.title=c}}
   const sm=dock.querySelector('small');
   if(sm){const c=fmtUi(sm.textContent);if(sm.textContent!==c)sm.textContent=c}
  };
  new MutationObserver(tidyDock).observe(dock,{childList:true,subtree:true,characterData:true});
 }
}
// Quick camera view picker: press Views, then choose a destination zone.
{
 const btn=$('viewBtn'),menu=$('viewMenu');
 if(btn&&menu){
  const VIEW_LIST=[
   ['all','Overview','Full panel & controls'],
   ['A','Panel A · Control','Breaker, PLC, relays, TB1/2/8'],
   ['B','Panel B · Drive','Fuse, SSR, contactor, TB3/4/7'],
   ['io','Control Boxes','Switches, selectors & lamps'],
   ['drive','Motor & Pedals','BLDC motor, throttle, brake'],
   ['bat','Batteries & XT90','Battery packs & connectors'],
   ['fuse','Fuse','ANL holder & fuse'],
   ['bridge','Inter-Panel Link','TB12 & harness bridge'],
   ['kelly','Controller & Plugs','Motor controller & sockets']
  ];
  const syncActive=()=>{
   for(const b of menu.querySelectorAll('button[data-v]')){
    const cur=b.dataset.v===view;
    b.classList.toggle('cur',cur);b.setAttribute('aria-checked',String(cur));
   }
  };
  menu.innerHTML='<div class="vmHead">Jump to view</div><div class="vmGrid">'+VIEW_LIST.map(([k,n,sub])=>'<button type="button" role="menuitemradio" data-v="'+k+'"><strong>'+n+'</strong><small>'+sub+'</small></button>').join('')+'</div>';
  const close=()=>{
   if(menu.hidden)return;
   btn.setAttribute('aria-expanded','false');btn.classList.remove('chosen');
   if(typeof smoothHide==='function')smoothHide(menu,180);else menu.hidden=true;
  };
  $('reset')?.addEventListener('click',close);
  const open=()=>{
   syncActive();
   if(typeof smoothShow==='function')smoothShow(menu);else menu.hidden=false;
   btn.setAttribute('aria-expanded','true');btn.classList.add('chosen');
   const br=btn.getBoundingClientRect(),sr=stage.getBoundingClientRect();
   const mw=menu.offsetWidth||300,mh=menu.offsetHeight||300;
   // Opens beside the camera column and never past the stage.
   menu.style.left=Math.max(8,br.left-sr.left-mw-8)+'px';menu.style.bottom='auto';
   menu.style.top=Math.max(8,Math.min(br.bottom-sr.top-mh,sr.height-mh-8))+'px'
  };
  btn.onclick=e=>{e.stopPropagation();if(menu.hidden)open();else close()};
  menu.onclick=e=>{
   const item=e.target.closest('button[data-v]');if(!item)return;
   e.stopPropagation();const k=item.dataset.v;close();viewAt(k);
  };
  document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!btn.contains(e.target))close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){close();btn.focus()}});
  addEventListener('resize',()=>{if(!menu.hidden)close()});

  // Read-only CAD Viewport Telemetry strip in the center of the desktop bottom toolbar (#stage .tools)
  const toolsBar=document.querySelector('#stage .tools'),footEl=toolsBar?.querySelector('.foot');
  if(toolsBar&&footEl&&!$('vpHud')){
   const hud=document.createElement('div');
   hud.id='vpHud';hud.className='vpHud';hud.setAttribute('role','status');hud.setAttribute('aria-label','Viewport telemetry');
   hud.innerHTML=
    '<span class="vpItem" title="Active camera preset"><small>VIEW</small><b id="vpView">Overview</b></span>'
    +'<i class="vpSep" aria-hidden="true"></i>'
    +'<span class="vpItem" title="Orthographic viewport zoom"><small>ZOOM</small><b id="vpZoom">100%</b></span>'
    +'<i class="vpSep" aria-hidden="true"></i>'
    +'<span class="vpItem" title="Camera yaw / tilt angle"><small>ANGLE</small><b id="vpAng">0° / 17°</b></span>';
   toolsBar.insertBefore(hud,footEl);
   const elV=$('vpView'),elZ=$('vpZoom'),elA=$('vpAng');
   const vNames={all:'Overview',A:'Panel A',B:'Panel B',io:'Boxes',drive:'Drive',bat:'Battery',bridge:'Bridge',kelly:'Controller',fuse:'Fuse'};
   let lastVp='';
   const syncVp=()=>{
    let zPct=100;
    try{
     if(typeof viewHeight==='function'&&typeof view==='string'&&typeof zoom==='number'&&zoom>0){
      const baseH=viewHeight('all'),curH=viewHeight(view)/zoom;
      if(baseH>0&&curH>0)zPct=Math.max(10,Math.round((baseH/curH)*100));
     }
    }catch{}
    const curZone=(typeof op==='string'&&op&&typeof areaOf==='function'&&areaOf(op))
     ||(view==='all'&&zPct<145?'all':(typeof areaAt==='function'&&typeof focus!=='undefined'?areaAt(focus.x,-focus.y):view));
    const vName=(curZone&&vNames[curZone])||(typeof view==='string'&&vNames[view])||'Custom';
    let yDeg=typeof yaw==='number'&&isFinite(yaw)?Math.round((yaw*180/Math.PI)%360):0;
    if(yDeg>180)yDeg-=360;if(yDeg<-180)yDeg+=360;
    if(Object.is(yDeg,-0))yDeg=0;
    let tDeg=typeof tilt==='number'&&isFinite(tilt)?Math.round(tilt*180/Math.PI):0;
    if(Object.is(tDeg,-0))tDeg=0;
    const langKey=typeof EV_I18N==='object'&&EV_I18N?EV_I18N.getLang():'en';
    const sig=langKey+'|'+vName+'|'+zPct+'|'+yDeg+'|'+tDeg;
    if(sig===lastVp)return;lastVp=sig;
    elV.textContent=trTb(vName);
    elZ.textContent=zPct+'%';
    elA.textContent=yDeg+'° / '+tDeg+'°';
   };
   syncVp();
   setInterval(syncVp,120);
   if(typeof EV_I18N==='object'&&EV_I18N?.onChange)EV_I18N.onChange(()=>{lastVp='';syncVp()});
  }
  // Desktop pure-GPU bottom Controls drawer toggle button on #stage .tools
  if(toolsBar&&!$('deckBtn')){
   const db=document.createElement('button');
   db.type='button';db.id='deckBtn';db.className='deckBtn';
   db.setAttribute('aria-expanded','true');db.title='Hide Controls';
   db.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg><span>Controls</span>';
   db.onclick=()=>$('fold')?.click();
   toolsBar.append(db);
  }
 }
}
// Live electrical telemetry & circuit status bar in the center of the top header.
{
 const hdr=document.querySelector('header');
 if(hdr&&!$('topTelemetry')){
  const bar=document.createElement('div');
  bar.id='topTelemetry';
  bar.setAttribute('role','status');
  bar.setAttribute('aria-label','Electrical telemetry');
  bar.innerHTML=
   '<button type="button" class="ttChip" id="tt48" title="48 V main power bus · click to locate"><i></i><span>48 V</span></button>'
   +'<button type="button" class="ttChip" id="tt24" title="24 V control bus · click to locate"><i></i><span>24 V</span></button>'
   +'<span class="ttSep" aria-hidden="true"></span>'
   +'<button type="button" class="ttAmp" id="ttAmp" title="48 V bus current · click to locate Fuse">0.00 A</button>'
   +'<button type="button" class="ttWatt" id="ttWatt" title="Total power consumption · click to locate Fuse">0.0 W</button>'
   +'<span class="ttSep" aria-hidden="true"></span>'
   +'<button type="button" class="ttState" id="ttState" title="System status · click to inspect"><i></i><span>Breaker OFF</span></button>';
  hdr.insertBefore(bar,hdr.querySelector('nav'));
  const el48=$('tt48'),el24=$('tt24'),elAmp=$('ttAmp'),elWatt=$('ttWatt'),elSt=$('ttState'),elStTxt=elSt.querySelector('span');
  el48.onclick=()=>{if(typeof focusPart==='function')focusPart('breaker')};
  el24.onclick=()=>{if(typeof focusPart==='function')focusPart('bus')};
  elAmp.onclick=elWatt.onclick=()=>{if(typeof focusPart==='function')focusPart('f1')};
  elSt.onclick=()=>{
   const crit=!!(ev.circuit?.bat?.short?.length||wiring.trip||wiring.blown||ev.circuit?.diag);
   if(crit&&$('why'))return $('why').click();
   const openN=wiring.open?.size||0;
   const movedN=typeof terminals!=='undefined'&&typeof target==='function'?terminals.filter(t=>!t.fixed&&target(t)!==t&&!wiring.open.has(t.id)).length:0;
   if((openN||movedN)&&typeof showTerminals==='function')return showTerminals();
   if(!ev.hw.breakerA2&&typeof focusPart==='function')return focusPart('breaker');
   if(!ev.plc?.M00000&&typeof focusPart==='function')return focusPart('start');
   if(typeof focusPart==='function')focusPart('motor');
  };
  // Datasheet-backed real-component power & 48 V main-bus current calculator:
  // - A5 DC-DC (48->24 V 10 A 240 W): eta 0.90, no-load 1.44 W (30 mA @ 48 V)
  // - A1 PLC: 4.8 W base (5 V 660 mA + internal PS) + 0.144 W/active input (6 mA) + 0.20 W/active relay output
  // - B3 Contactor (24 V DC coil): 9.0 W holding
  // - A6/B8 Relay blocks (24 V DC): 0.226 W/active ch (9.4 mA incl. LED) + 0.12 W/board power LED
  // - B2 SSR input (3-32 V DC): 0.36 W (15 mA @ 24 V)
  // - B1 Motor controller PWR (Pin 7): 0.72 W (30 mA @ 24 V) + 0.15 W 5 V Hall/throttle sensors; B+ active standby 0.06 A @ 48 V
  // - A7 Flasher (24 V): 0.36 W idle + 0.60 W coil when outL ON
  // - C4-C7 Pilot lamps (Ø30 24 V LED): 0.43 W/lit lamp (18 mA @ 24 V)
  // - B2-R Precharge resistor (10 W 1 kΩ): 0.048 A @ 48 V when active
  // - M Motor (48 V 2 kW 5000 rpm, unloaded bench): 1.1..3.8 A no-load + inertial accel surge (eta_inv 0.94)
  // Peak-hold transient short-circuit / arc-strike fault current surge tracker (visible spike + smooth clearing decay)
  const faultSurge={peak:0,at:0,bus:48};
  let prevTripS=false,prevBlownS=false,prevBatS=false;
  window._evTriggerSurge=(peakA,bus=48)=>{
   const now=performance.now();
   faultSurge.peak=Math.max(peakA,faultSurge.peak*(now-faultSurge.at<300?0.9:0));
   faultSurge.at=now;faultSurge.bus=bus;
  };
  $('reset')?.addEventListener('click',()=>{faultSurge.peak=0;faultSurge.at=0;prevTripS=prevBlownS=prevBatS=false});
  const fmtWatt=w=>{const s=w<-0.05?'−':'',v=Math.abs(w);return s+(v>=1000?(v/1000).toFixed(1)+' kW':(v>=100?Math.round(v):v.toFixed(1))+' W')};
  const fmtAmp=a=>{const s=a<-0.045?'−':'',v=Math.abs(a);return s+(v>=100?v.toFixed(0):v>=10?v.toFixed(1):v.toFixed(2))+' A'};
  const estimateBusPower=()=>{
   const h=ev.hw,d=ev.derived,m=ev.motor,p=ev.plc||{},c=ev.circuit;
   const l=typeof shownLamps==='function'?shownLamps():{};
   const now=performance.now();
   const nomV=(typeof ev==='object'&&ev?.specs?.batteryV)||48;
   const hasBatShort=!!(c?.bat?.short?.length);
   if(wiring?.trip&&!prevTripS)window._evTriggerSurge(Math.max(320,wiring.peak||wiring.amp||0),nomV);
   if(wiring?.blown&&!prevBlownS)window._evTriggerSurge(Math.max(210,wiring.peak||wiring.amp||0),nomV);
   if(hasBatShort&&!prevBatS)window._evTriggerSurge(520,nomV);
   prevTripS=!!wiring?.trip;prevBlownS=!!wiring?.blown;prevBatS=hasBatShort;
   if(hasBatShort){
    const a=515+10*Math.sin(now*.02);
    return {amp:a,w48:a*nomV,w24:0,i24:0,v24:0,wDrive:a*nomV,iDrive:a,surge:true,busV:nomV,nomV};
   }
   let w24=0;
   const v24=(Number.isFinite(m?.controlV)&&m.controlV>0)?m.controlV:(h.breakerA2&&d.bus48PostA2&&d.bus24?24:0);
   if(Number.isFinite(m?.controlW)&&m.controlW>=0&&h.breakerA2&&d.bus48PostA2&&d.bus24){
    w24=m.controlW;
   }else if(h.breakerA2&&d.bus48PostA2&&d.bus24){
    w24+=4.8;
    const inKeys=['P00000','P00001','P00002','P00003','P00004','P00006','P00007','P00008','P00009'];
    for(const k of inKeys)if(p[k])w24+=0.144;
    const outKeys=['P00020','P00021','P00022','P00023','P00024','P00025','P00026','P00028','P00029','P0002A'];
    for(const k of outKeys)if(p[k])w24+=0.20;
    w24+=0.24;
    for(const ch of [d.a6Ch1,d.a6Ch2,d.b8Ch1,d.b8Ch2,d.b8Ch3])if(ch)w24+=0.226;
    if(d.mcCoil)w24+=9.0;
    if(d.ssrIn)w24+=0.36;
    if(d.kellyPwr)w24+=0.72+(c?.hall||c?.gas?0.15:0);
    if(c?.fl!==false)w24+=0.36+((d.a6Ch1||d.a6Ch2)&&ev.flasher?.outL?0.60:0);
    for(const k of ['power','start','d','n','r','brake','lamp','revLight','left','right'])if(l[k])w24+=0.43;
   }
   const i24=v24>0?w24/v24:0;
   const wDcIn=w24>0?(1.44+w24/0.90):0;
   const busV=(Number.isFinite(m?.busV)&&m.busV>0&&h.breakerA2&&d.bus48PostA2)?m.busV:nomV;
   if(wiring?.amp>=60){
    window._evTriggerSurge(wiring.amp,nomV);
    return {amp:wiring.amp,w48:wiring.amp*busV,w24,i24,v24,wDrive:wiring.amp*busV,iDrive:wiring.amp,surge:true,busV,nomV};
   }
   // Clear stale transient surge once breaker is off with no active short, or restored cleanly
   if(!wiring?.trip&&!wiring?.blown&&!hasBatShort&&h.breakerA2&&d.bus48PostA2&&faultSurge.peak>0){faultSurge.peak=0;faultSurge.at=0}
   const surgeAge=now-faultSurge.at;
   if(faultSurge.peak>20&&surgeAge<1050&&(wiring?.trip||wiring?.blown||!h.breakerA2)){
    const k=surgeAge<180?1:Math.exp(-(surgeAge-180)/200);
    const a=faultSurge.peak*k;
    if(a>=1.5){
     const is24=faultSurge.bus===24;
     return is24
      ? {amp:a*24/(nomV*0.9),w48:a*24/0.9,w24:a*24,i24:a,v24:24,wDrive:0,iDrive:0,surge:true,busV:nomV,nomV}
      : {amp:a,w48:a*nomV,w24,i24,v24,wDrive:a*nomV,iDrive:a,surge:true,busV:nomV,nomV};
    }
   }
   if(!h.breakerA2||!d.bus48PostA2)return {amp:0,w48:0,w24:0,i24:0,v24:0,wDrive:0,iDrive:0,surge:false,busV:nomV,nomV};
   // Single source of truth from plc_engine: signed estCurrentA (includes shaft load & negative regen) + real busV sag/rise
   const iDrive=Number.isFinite(m?.estCurrentA)?m.estCurrentA:0;
   const wDrive=iDrive*busV;
   const w48=wDcIn+wDrive;
   return {amp:busV>0?w48/busV:0,w48,w24,i24,v24,wDrive,iDrive,surge:false,busV,nomV};
  };
  window._evEstimateBusPower=estimateBusPower;
  window._evFmtWatt=fmtWatt;
  window._evFmtAmp=fmtAmp;
  let lastSig='';
  const syncTelemetry=()=>{
   if(typeof ev==='undefined'||!ev.derived)return;
   const h=ev.hw,d=ev.derived,m=ev.motor,l=typeof shownLamps==='function'?shownLamps():{};
   const on48=!!d.bus48PostA2,on24=!!d.bus24;
   const pwr=estimateBusPower();
   const amp=pwr.amp,w=pwr.w48;
   const ampStr=fmtAmp(amp);
   const wattStr=fmtWatt(w);
   const openN=wiring.open?.size||0;
   const movedN=typeof terminals!=='undefined'&&typeof target==='function'?terminals.filter(t=>!t.fixed&&target(t)!==t&&!wiring.open.has(t.id)).length:0;
   let kind='idle',text='Breaker OFF';
   if(ev.circuit?.bat?.short?.length){kind='crit';text='Battery short'}
   else if(wiring.trip){kind='crit';text='Breaker tripped'}
   else if(wiring.blown){kind='crit';text='Fuse blown'}
   else if(ev.circuit?.diag){kind='crit';text='Circuit fault'}
   else if(!d.bus48A){kind='warn';text='No 48 V supply'}
   else if(openN||movedN){
    kind='warn';
    const parts=[];if(openN)parts.push(openN+' open');if(movedN)parts.push(movedN+' moved');
    text='Wiring · '+parts.join(', ');
   }else if(!h.breakerA2){kind='idle';text='Breaker OFF'}
   else if(!d.bus24){kind='warn';text='No 24 V bus'}
   else if(!ev.plc?.M00000){kind='idle';text='Press START'}
   else if(d.mcMainClosed&&Math.abs(m.rpm)>15&&m.regenA>0.3){kind='run';text='Regen · '+(l.r?'R':'D')}
   else if(d.mcMainClosed&&Math.abs(m.rpm)>15&&m.brakingMode==='dynamic'&&m.regenBlockedByDiode&&(ev.plc?.P00004||m.torqueNm*m.rpm<-0.5)){kind='run';text='Dyn Brake · '+(l.r?'R':'D')}
   else if(ev.plc?.P00004){kind='ready';text='Brake ON'+(l.d?' · D':l.r?' · R':' · N')}
   else if(d.mcMainClosed&&Math.abs(m.rpm)>15){kind='run';text='Drive · '+(l.r?'R':'D')}
   else if(d.mcMainClosed){kind='ready';text='Ready · '+(l.r?'R':'D')}
   else{kind='ready';text='Ready · N'}
   const langKey=typeof EV_I18N==='object'&&EV_I18N?EV_I18N.getLang():'en';
   const busVDisp=on48?pwr.busV.toFixed(1):String(pwr.nomV||48);
   const sig=langKey+'|'+busVDisp+'|'+on48+'|'+on24+'|'+ampStr+'|'+wattStr+'|'+kind+'|'+text;
   if(sig===lastSig)return;lastSig=sig;
   const el48Span=el48.querySelector('span');
   if(el48Span&&el48Span.textContent!==busVDisp+' V')el48Span.textContent=busVDisp+' V';
   el48.classList.toggle('on',on48);
   el24.classList.toggle('on',on24);
   const tip=trTb(busVDisp+' V bus '+ampStr+' · '+pwr.w48.toFixed(1)+' W (24 V ctrl '+pwr.w24.toFixed(1)+' W + '+busVDisp+' V drive '+pwr.wDrive.toFixed(1)+' W) · click to locate Fuse');
   elAmp.textContent=ampStr;elAmp.title=tip;
   elAmp.classList.toggle('live',Math.abs(amp)>=0.05);elAmp.classList.toggle('high',amp>=40||!!pwr.surge);
   elWatt.textContent=wattStr;elWatt.title=tip;
   elWatt.classList.toggle('live',Math.abs(w)>=1);elWatt.classList.toggle('high',amp>=40||!!pwr.surge);
   elSt.dataset.kind=kind;
   elStTxt.textContent=trTb(text);
  };
  syncTelemetry();
  setInterval(syncTelemetry,60);
  if(typeof EV_I18N==='object'&&EV_I18N?.onChange)EV_I18N.onChange(()=>{lastSig='';syncTelemetry()});
 }
}
// Unified fluid open/close motion for popovers, dialogs (#modal, #plcEditor), and PLC I/O accordion
{
 const reduceMotion=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 window.smoothShow=el=>{
  if(!el)return;
  clearTimeout(el._hideT);el._hideT=0;
  el.classList.remove('is-closing');
  const wasHidden=el.hidden;
  el.hidden=false;
  if(wasHidden&&!reduceMotion()){
   el.classList.remove('is-opening');void el.offsetWidth;el.classList.add('is-opening');
   clearTimeout(el._openT);el._openT=setTimeout(()=>el.classList.remove('is-opening'),300);
  }
 };
 window.smoothHide=(el,ms=185,after)=>{
  if(!el)return after?.();
  clearTimeout(el._openT);el.classList.remove('is-opening');
  if(el.hidden&&!el.classList.contains('is-closing'))return after?.();
  el.hidden=true;
  if(reduceMotion()){el.classList.remove('is-closing');return after?.()}
  clearTimeout(el._hideT);
  el.classList.remove('is-closing');void el.offsetWidth;el.classList.add('is-closing');
  el._hideT=setTimeout(()=>{el.classList.remove('is-closing');el._hideT=0;after?.()},ms);
 };

 // Smooth post-layout rAF open AND close transition on #modal (locked 60fps over WebGL)
 const modal=$('modal');
 if(modal&&!modal._smoothBound){
  modal._smoothBound=true;
  const origClose=modal.close.bind(modal);
  const origShow=modal.showModal.bind(modal);
  modal.showModal=()=>{
   delete modal.dataset.closing;clearTimeout(modal._closeT);modal._closeT=0;
   cancelAnimationFrame(modal._openRaf1);cancelAnimationFrame(modal._openRaf2);
   modal.classList.remove('is-closing');
   if(reduceMotion()){
    if(!modal.open)origShow();
    modal.classList.add('is-visible');
    return;
   }
   modal.classList.remove('is-visible');
   if(!modal.open)origShow();
   modal._openRaf1=requestAnimationFrame(()=>{
    modal._openRaf2=requestAnimationFrame(()=>{
     if(modal.open&&!modal.classList.contains('is-closing'))modal.classList.add('is-visible');
    });
   });
  };
  modal.close=val=>{
   if(!modal.open)return;
   cancelAnimationFrame(modal._openRaf1);cancelAnimationFrame(modal._openRaf2);
   if(reduceMotion()){modal.classList.remove('is-closing','is-visible');return origClose(val)}
   if(modal._closeT)return;
   modal.dataset.closing='1';modal.classList.add('is-closing');
   modal.classList.remove('is-visible');
   modal._closeT=setTimeout(()=>{
    modal._closeT=0;modal.classList.remove('is-closing');
    if(modal.open)origClose(val);
    delete modal.dataset.closing;
   },180);
  };
  modal.addEventListener('cancel',e=>{
   if(typeof keySet!=='undefined'&&keySet)return;
   if(modal.classList.contains('catalogModal')&&(!$('catSheetZoom')?.hidden||!$('catDetail')?.hidden))return;
   e.preventDefault();modal.close();
  });
 }

 // Right Sidebar Tabbed Instrument Card: Circuit (default) | PLC I/O
 const sig=$('signals'),sigSum=sig?.querySelector('summary'),ioList=$('ioList');
 if(sig&&sigSum&&ioList&&!sig.dataset.tabbed){
  sig.dataset.tabbed='1';
  sig.open=true;
  sigSum.innerHTML=
   '<div class="sideTabs" role="tablist" aria-label="Instrument panel">'
    +'<button type="button" role="tab" class="sideTab active" data-stab="circuit" aria-selected="true">'
     +'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8.5h2.5l1.6-4.2 2.4 7.4 1.8-4.4 1.2 1.2H14"/></svg>'
     +'<span>Circuit</span><i id="cirTabDot"></i>'
    +'</button>'
    +'<button type="button" role="tab" class="sideTab" data-stab="io" aria-selected="false">'
     +'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3v10M13.5 3v10M2.5 8h3M10.5 8h3M5.5 5.5v5M10.5 5.5v5"/></svg>'
     +'<span>PLC I/O</span><em id="ioLiveCnt">0</em>'
    +'</button>'
   +'</div>';
  const cir=document.createElement('div');
  cir.id='circuitPane';cir.hidden=false;
  ioList.hidden=true;
  cir.innerHTML=
   '<div class="cirBlock">'
    +'<div class="cirHead"><span>Power distribution</span><b id="cirTot">0.0 W</b></div>'
    +'<div class="cirMeter"><div class="cirMRow"><span id="cir48Lbl">Drive</span><b id="cir48Val">0.00 A · 0.0 W</b></div><div class="cirBar"><i id="cir48Bar"></i></div></div>'
    +'<div class="cirMeter"><div class="cirMRow"><span id="cir24Lbl">Control</span><b id="cir24Val">0.00 A · 0.0 W</b></div><div class="cirBar"><i id="cir24Bar"></i></div></div>'
   +'</div>'
   +'<div class="cirBlock">'
    +'<div class="cirHead"><span>Hardware &amp; protection</span></div>'
    +'<div class="cirGrid">'
     +'<button type="button" class="cirChip" data-cfk="breaker"><span class="cirTop"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="10" height="12" rx="1.6"/><path d="M8 2v12M5 6.8h6v2.6H5Z"/></svg><small id="csBrkLbl">Breaker 63 A</small></span><b id="csBrk">OFF</b></button>'
     +'<button type="button" class="cirChip" data-cfk="f1"><span class="cirTop"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.8 8h2.6M11.6 8h2.6M4.4 5h7.2v6H4.4zM6.5 8h3"/></svg><small id="csFuseLbl">Fuse 50 A</small></span><b id="csFuse">INTACT</b></button>'
     +'<button type="button" class="cirChip" data-cfk="mc"><span class="cirTop"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 5.8h4.2M9.8 5.8H14M6.2 3.2v5.2M9.8 3.2v5.2M4.8 12.2h6.4M8 8.8v3.4"/></svg><small>Contactor</small></span><b id="csMc">OPEN</b></button>'
     +'<button type="button" class="cirChip" data-cfk="ssr"><span class="cirTop"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.8" y="2.8" width="10.4" height="10.4" rx="1.8"/><path d="M8.6 5.1 6.1 8.4h2.2l-.7 2.5 2.5-3.3H7.9Z"/></svg><small>SSR</small></span><b id="csSsr">OFF</b></button>'
     +'<button type="button" class="cirChip" data-cfk="pedal"><span class="cirTop"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 11.8a5.5 5.5 0 0 1 11 0M8 11.8l2.8-3.6"/></svg><small>Throttle</small></span><b id="csThr">0.00 V</b></button>'
     +'<button type="button" class="cirChip" data-cfk="terms"><span class="cirTop"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="4.8" width="11" height="6.4" rx="1.2"/><path d="M6.2 4.8v6.4M9.8 4.8v6.4M4.3 2.2v2.6M8 2.2v2.6M11.7 2.2v2.6M4.3 11.2v2.6M8 11.2v2.6M11.7 11.2v2.6"/></svg><small>Wiring</small></span><b id="csWire">NORMAL</b></button>'
    +'</div>'
   +'</div>'
   +'<div class="cirBlock cirLogBlock">'
    +'<div class="cirHead"><span>Activity log</span></div>'
    +'<div id="cirLog" class="cirLog"><div class="cirEmpty">Ready — turn Breaker ON</div></div>'
   +'</div>';
  sig.appendChild(cir);

  let activeTab='circuit';
  const switchTab=tab=>{
   if(tab===activeTab)return;
   activeTab=tab;
   for(const b of sigSum.querySelectorAll('.sideTab')){
    const on=b.dataset.stab===tab;
    b.classList.toggle('active',on);
    b.setAttribute('aria-selected',String(on));
   }
   ioList.hidden=tab!=='io';
   cir.hidden=tab!=='circuit';
   sig.scrollTop=0;
   const pane=tab==='io'?ioList:cir;
   if(!reduceMotion()){
    pane.classList.remove('tabFade');void pane.offsetWidth;pane.classList.add('tabFade');
   }
   if(tab==='circuit')syncCircuitPane();
  };
  sigSum.addEventListener('click',e=>{
   e.preventDefault();
   const tab=e.target.closest('.sideTab')?.dataset.stab;
   if(tab)switchTab(tab);
  });
  cir.addEventListener('click',e=>{
   const fk=e.target.closest('[data-cfk]')?.dataset.cfk;
   if(!fk)return;
   if(fk==='terms'){if(typeof showTerminals==='function')showTerminals()}
   else if(typeof focusPart==='function')focusPart(fk);
  });

  const events=[];
  let prevEv=null,lastCirSig='';
  const nowStr=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')+':'+String(d.getSeconds()).padStart(2,'0')};
  const pushEv=(text,tone='info')=>{
   if(events[0]&&events[0].text===text&&performance.now()-events[0].at<600)return;
   events.unshift({t:nowStr(),text,tone,at:performance.now()});
   if(events.length>50)events.length=50;
  };
  $('reset')?.addEventListener('click',()=>{events.length=0;prevEv=null;lastCirSig='';renderEvents()});
  const renderEvents=()=>{
   const host=$('cirLog');if(!host)return;
   if(!events.length){host.innerHTML='<div class="cirEmpty">'+esc(trTb('Ready — turn Breaker ON'))+'</div>';return}
   host.innerHTML=events.map(e=>'<div class="cirLogRow '+e.tone+'"><i></i><time>'+e.t+'</time><span>'+esc(trTb(e.text))+'</span></div>').join('');
  };
  const syncCircuitPane=()=>{
   if(typeof ev==='undefined'||!ev.derived)return;
   const h=ev.hw,d=ev.derived,p=ev.plc||{},l=typeof shownLamps==='function'?shownLamps():{};
   const pwr=typeof window._evEstimateBusPower==='function'?window._evEstimateBusPower():{amp:0,w48:0,w24:0,i24:0,wDrive:0,iDrive:0};
   // Update active PLC I/O counter badge on tab
   const ioLive=ioList.querySelectorAll('.io.live').length;
   const ioCnt=$('ioLiveCnt');if(ioCnt&&ioCnt.textContent!==String(ioLive))ioCnt.textContent=String(ioLive);
   // Track discrete hardware transitions for activity log
   const gear=l.d?'D':l.r?'R':l.n?'N':'—';
   const cur={brk:!!h.breakerA2,trip:!!wiring.trip,blown:!!wiring.blown,fuseOut:!!wiring.fuseOut,start:!!p.M00000,gear,mc:!!d.mcMainClosed,brkSw:!!h.brakeSw,lamp:!!h.lampSw,haz:!!p.C0001,openN:wiring.open?.size||0};
   if(prevEv){
    if(cur.trip&&!prevEv.trip)pushEv('Breaker trip · '+Math.round(wiring.peak||0)+' A','crit');
    else if(cur.brk!==prevEv.brk)pushEv(cur.brk?'Breaker ON · '+(ev.specs?.batteryV||48)+' V live':'Breaker OFF',cur.brk?'ok':'info');
    if(cur.blown&&!prevEv.blown)pushEv('Fuse blown · '+Math.round(wiring.peak||0)+' A','crit');
    else if(cur.fuseOut!==prevEv.fuseOut)pushEv(cur.fuseOut?'Fuse removed':'Fuse installed',cur.fuseOut?'warn':'ok');
    if(cur.start!==prevEv.start)pushEv(cur.start?'System START':'System STOP',cur.start?'ok':'info');
    if(cur.gear!==prevEv.gear&&cur.gear!=='—')pushEv('Gear → '+cur.gear,'ok');
    if(cur.mc!==prevEv.mc)pushEv(cur.mc?'Contactor closed':'Contactor open',cur.mc?'ok':'info');
    if(cur.brkSw!==prevEv.brkSw)pushEv(cur.brkSw?'Brake engaged':'Brake released','info');
    if(cur.lamp!==prevEv.lamp)pushEv(cur.lamp?'Headlights ON':'Headlights OFF','info');
    if(cur.haz!==prevEv.haz)pushEv(cur.haz?'Hazard ON':'Hazard OFF','warn');
    if(cur.openN!==prevEv.openN)pushEv(cur.openN===0?'All terminals connected':cur.openN+(cur.openN===1?' terminal open':' terminals open'),cur.openN?'warn':'ok');
   }
   prevEv=cur;
   const crit=!!(cur.trip||cur.blown||ev.circuit?.bat?.short?.length||ev.circuit?.diag);
   const dot=$('cirTabDot');
   if(dot){dot.dataset.st=crit?'crit':cur.brk?'ok':'off'}
   if(activeTab!=='circuit')return;
   const movedN=typeof terminals!=='undefined'&&typeof target==='function'?terminals.filter(t=>!t.fixed&&target(t)!==t&&!wiring.open.has(t.id)).length:0;
   // Motor and Hall leads sit on fixed terminals, so the moved count above does not see them.
   const motorMis=!!ev.circuit?.motorFault&&ev.circuit.motorFault!=='stall';
   const thrNum=Number(ev.motor?.throttleV||0);
   const thrV=thrNum.toFixed(2)+' V';
   const thrFault=!!(ev.circuit?.gasFault==='high'&&d.controllerOn);
   const fmtW=window._evFmtWatt||(w=>w>=1000?(w/1000).toFixed(1)+' kW':(w>=100?Math.round(w):w.toFixed(1))+' W');
   const fmtA=window._evFmtAmp||(a=>(a>=100?a.toFixed(0):a>=10?a.toFixed(1):a.toFixed(2))+' A');
   const langKey=typeof EV_I18N==='object'&&EV_I18N?EV_I18N.getLang():'en';
   const busV=(pwr.busV||48).toFixed(1),nomV=pwr.nomV||48,brkR=wiring.breakerRating||63,fuseR=wiring.fuseRating||50;
   const sigKey=[langKey,busV,nomV,brkR,fuseR,pwr.w48.toFixed(1),pwr.wDrive.toFixed(1),pwr.w24.toFixed(1),!!pwr.surge,cur.brk,cur.trip,cur.blown,cur.fuseOut,cur.mc,!!d.ssrOn,thrV,thrFault,cur.openN,movedN,motorMis,events.length,events[0]?.at||0].join('|');
   if(sigKey===lastCirSig)return;lastCirSig=sigKey;
   const c48Lbl=$('cir48Lbl');if(c48Lbl)c48Lbl.textContent=trTb('Drive');
   const c24Lbl=$('cir24Lbl');if(c24Lbl)c24Lbl.textContent=trTb('Control');
   const cBrkLbl=$('csBrkLbl');if(cBrkLbl)cBrkLbl.textContent=trTb('Breaker '+brkR+' A');
   const cFuseLbl=$('csFuseLbl');if(cFuseLbl)cFuseLbl.textContent=trTb('Fuse '+fuseR+' A');
   const surge=!!pwr.surge;
   $('cirTot').textContent=fmtW(pwr.w48);
   $('cirTot').classList.toggle('surge',surge);
   $('cir48Val').textContent=fmtA(pwr.iDrive)+' · '+fmtW(pwr.wDrive);
   $('cir48Val').classList.toggle('surge',surge&&pwr.iDrive>=20);
   $('cir24Val').textContent=fmtA(pwr.i24)+' · '+fmtW(pwr.w24);
   $('cir24Val').classList.toggle('surge',surge&&pwr.i24>=15);
   $('cir48Bar').style.transform='scaleX('+Math.min(1,Math.abs(pwr.iDrive)/55).toFixed(3)+')';
   $('cir48Bar').classList.toggle('surge',surge&&pwr.iDrive>=20);
   $('cir24Bar').style.transform='scaleX('+Math.min(1,pwr.w24/35).toFixed(3)+')';
   $('cir24Bar').classList.toggle('surge',surge&&pwr.i24>=15);
   const setChip=(id,txt,st)=>{const el=$(id);if(!el)return;el.textContent=trTb(txt);el.parentElement.dataset.st=st};
   setChip('csBrk',cur.trip?'TRIP':cur.brk?'ON':'OFF',cur.trip?'crit':cur.brk?'ok':'off');
   setChip('csFuse',cur.blown?'BLOWN':cur.fuseOut?'OUT':'INTACT',cur.blown?'crit':cur.fuseOut?'warn':'ok');
   setChip('csMc',cur.mc?'CLOSED':'OPEN',cur.mc?'ok':'off');
   setChip('csSsr',d.ssrOn?'ON':'OFF',d.ssrOn?'ok':'off');
   setChip('csThr',thrV,thrFault?'warn':thrNum>0.05?'live':'off');
   setChip('csWire',cur.openN?cur.openN+' open':movedN?movedN+' moved':motorMis?'MISWIRE':'NORMAL',cur.openN||movedN||motorMis?'warn':'ok');
   renderEvents();
  };
  syncCircuitPane();
  setInterval(syncCircuitPane,65);
  if(typeof EV_I18N==='object'&&EV_I18N?.onChange)EV_I18N.onChange(()=>{lastCirSig='';syncCircuitPane();renderEvents()});
 }

 // Unified backdrop-click close for all standard dialogs (#modal and #plcEditor)
 const bindBackdropClose=dlg=>{
  if(!dlg||dlg._bdClose)return;
  dlg._bdClose=true;
  dlg.addEventListener('click',e=>{
   if(e.target!==dlg)return;
   if(dlg.id==='modal'&&typeof keySet!=='undefined'&&keySet)return;
   if(dlg.id==='plcEditor'&&dlg.querySelector('.le-ask:not([hidden])'))return;
   const r=dlg.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){
    if(dlg.id==='plcEditor'){dlg.querySelector('.le-close')?.click()}
    else dlg.close();
   }
  });
 };
 bindBackdropClose(modal);
 const plcObs=new MutationObserver(()=>{const pe=$('plcEditor');if(pe)bindBackdropClose(pe)});
 plcObs.observe(document.body,{childList:true});
}
