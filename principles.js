(() => {
 'use strict';
 // Electrical & Electronics Principles: list, lab shell, shared ctx.ui kit, labs 1-10.
 // The later labs register themselves on the same window.EV_PRINCIPLES_LABS from principles_labs_b.js.
 const REG=window.EV_PRINCIPLES_LABS=window.EV_PRINCIPLES_LABS||{};
 // One namespace per drawing, including repeat mounts of the same lab.
 let svgSerial=0;
 const SvgKit=window.EV_SVG_KIT=Object.freeze({
  uid(prefix='diagram'){return 'ev-'+prefix.replace(/[^a-zA-Z0-9_-]/g,'')+'-'+(++svgSerial)+'-'},
  defs(p){
   const arrow=c=>'<marker id="'+p+c+'" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path fill="var(--'+c+')" stroke="none" d="M0 0L8 4L0 8Z"/></marker>';
   const contact=(kind,d)=>'<symbol id="'+p+kind+'" viewBox="0 0 32 20"><path d="M0 15H6M26 15H32'+d+'" stroke="currentColor" stroke-width="1.5" fill="none"/><circle cx="6" cy="15" r="2" fill="currentColor"/><circle cx="26" cy="15" r="2" fill="currentColor"/></symbol>';
   return '<defs>'+['good','warn','danger','info'].map(arrow).join('')+contact('NO','M6 15L25 5')+contact('NC','M6 15H26V9')+'</defs>';
  },
  contact(p,kind,x,y){return '<use href="#'+p+kind+'" x="'+x+'" y="'+y+'" width="32" height="20"/>'},
  junction(x,y){return '<circle cx="'+x+'" cy="'+y+'" r="3" fill="currentColor"/>'},
  wire(d,kind='power',extra=''){return '<path class="evWire '+kind+'" d="'+d+'" '+extra+'/>'},
  arrow(p,c='good'){return 'url(#'+p+c+')'}
 });
 const LIVE=()=>window.EV_PRINCIPLES_LIVE;
 const T={
  ko:{title:'전기·전자 원리',sub:'보드에 쓰인 부품을 직접 움직여 원리를 확인해 보세요.',all:'전체',
   groups:['전원','구동','제동·제어','보호·배선'],filter:'분야 선택',back:'목록',prev:'이전 실험',next:'다음 실험',
   go:'3D 보드에서 직접 해보기',ask:'현재 보드 상태로 실험을 시작할까요?',yes:'그대로 시작',no:'취소',
   err:'이 실험을 불러오지 못했습니다. 목록에서 다시 열어 주세요.'},
  en:{title:'Electrical & Electronics Principles',sub:'Work each principle by hand, using the parts on this board.',all:'All',
   groups:['Power','Drive','Braking & Control','Protection & Wiring'],filter:'Category',back:'List',prev:'Previous lab',next:'Next lab',
   go:'Try it on the 3D board',ask:'Run the experiment on the board as it is?',yes:'Start anyway',no:'Cancel',
   err:'This lab could not be loaded. Please open it again from the list.'}
 };

 // ---------- Small helpers ----------
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 // A hyphen inside a word (back-EMF) stays a hyphen.
 const minus=s=>String(s).replace(/(^|[^A-Za-z])-/g,'$1\u2212');
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 // Keep a number and its unit on one line.
 const nb=s=>String(s??'').replace(/(\d) (?=(?:V|A|W|s|ms|mA|mF|kΩ|mΩ|Ω|°C|µs|kHz|RPM|AWG)(?![A-Za-z]))/g,'$1\u00a0');
 const still=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const put=(n,v)=>{if(n&&n.textContent!==v)n.textContent=v};
 const attr=(n,o)=>{for(const k in o){const v=String(o[k]);if(n.getAttribute(k)!==v)n.setAttribute(k,v)}};
 const make=(parent,tag,cls,text)=>{
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(text!=null)n.textContent=text;
  parent?.append(n);
  return n;
 };
 const chev=back=>'<svg class="plChev'+(back?' back':'')+'" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg>';
 const labs=()=>Object.values(REG).filter(l=>l&&typeof l.mount==='function').sort((a,b)=>a.order-b.order);
 const media=key=>{
  const m=typeof GUIDE_MEDIA==='object'&&GUIDE_MEDIA?GUIDE_MEDIA:{};
  return (S&&S.lang==='ko'&&m[key+'_ko'])||m[key]||'';
 };
 function thumb(name=''){
  let src='';
  if(name.startsWith('media:'))src=media(name.slice(6));
  else{
   const hit=typeof GALLERY!=='undefined'&&Array.isArray(GALLERY)&&GALLERY.find(x=>x[1]===name);
   if(hit&&hit[2])src='data:image/webp;base64,'+hit[2];
  }
  return '<span class="plThumb">'+(src?'<img alt="" decoding="async" src="'+src+'">':'')+'</span>';
 }

 // ---------- Mounted view ----------
 let S=null,filter=-1; // S: {pane,root,lang,opts,lab,loops,cleanup}

 function mount(pane,lang,opts={}){
  dispose();
  if(!pane)return;
  S={pane,lang:lang==='ko'?'ko':'en',opts:opts||{},lab:null,loops:[],cleanup:null};
  S.root=make(null,'div','plRoot');
  S.root.lang=S.lang;
  pane.replaceChildren(S.root);
  document.addEventListener('visibilitychange',onVisible);
  const id=S.opts.initialLab;
  if(id&&typeof REG[id]?.mount==='function')openLab(id);else openList();
 }
 function halt(){
  if(!S)return;
  const {loops,cleanup}=S;
  S.loops=[];
  S.cleanup=null;
  for(const l of loops)l.stop();
  for(const v of S.root.querySelectorAll('video'))window.EV_DISPOSE_VIDEO?window.EV_DISPOSE_VIDEO(v):v.remove();
  try{cleanup?.()}catch(e){console.error(e)}
 }
 function dispose(){
  if(!S)return;
  halt();
  document.removeEventListener('visibilitychange',onVisible);
  S.root.remove();
  S=null;
 }
 function onVisible(){if(!document.hidden&&S)for(const l of S.loops)l.wake()}
 const toTop=()=>{const b=S.pane.closest('#body');if(b)b.scrollTop=0};

 // ---------- List ----------
 function openList(focus){
  halt();
  S.lab=null;
  const t=T[S.lang],all=labs();
  S.root.innerHTML='<div class="plHead"><h3>'+t.title+'</h3><p>'+t.sub+'</p></div><div class="plFilter" role="group" aria-label="'+t.filter+'"></div><div class="plGroups"></div>';
  const bar=S.root.querySelector('.plFilter'),body=S.root.querySelector('.plGroups');
  const tabs=[-1,0,1,2,3].map(g=>{
   const b=make(bar,'button');
   b.type='button';
   b.innerHTML=esc(g<0?t.all:t.groups[g])+'<i>'+all.filter(l=>g<0||l.group===g).length+'</i>';
   b.onclick=()=>{filter=g;draw()};
   return b;
  });
  function draw(){
   tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i-1===filter)));
   body.innerHTML=t.groups.map((g,i)=>{
    const own=all.filter(l=>l.group===i);
    return filter>=0&&filter!==i||!own.length?'':'<section class="plGroup" data-g="'+i+'"><h4>'+g+'</h4><div class="plCards">'+own.map(l=>
     '<button type="button" class="plCard" data-lab="'+esc(l.id)+'">'+thumb(l.thumb)+'<span class="plTxt"><b>'+esc(nb(l.title[S.lang]))+'</b><small>'+esc(nb(l.sub[S.lang]))+'</small><em>'+esc(l.tag?.[S.lang]||'')+'</em></span></button>').join('')+'</div></section>';
   }).join('');
   for(const b of body.querySelectorAll('[data-lab]'))b.onclick=()=>openLab(b.dataset.lab);
  }
  draw();
  toTop();
  const from=focus&&[...body.querySelectorAll('[data-lab]')].find(b=>b.dataset.lab===focus);
  if(from){from.focus({preventScroll:true});from.scrollIntoView({block:'nearest'})}
 }

 // ---------- Lab shell ----------
 function openLab(id){
  halt();
  const lab=REG[id],t=T[S.lang],all=labs(),at=all.indexOf(lab);
  S.lab=id;
  S.root.innerHTML='<div class="plLab" data-lab-id="'+esc(id)+'" data-g="'+lab.group+'"><div class="plBar"><button type="button" class="plBack">'+chev(true)+t.back+'</button><div class="plTitle"><h3>'+esc(nb(lab.title[S.lang]))+'</h3><p>'+esc(nb(lab.sub[S.lang]))+'</p></div>'+
   '<div class="plNav"><button type="button">'+chev(true)+'</button><span><b>'+(at+1)+'</b> / '+all.length+'</span><button type="button">'+chev()+'</button></div></div>'+
   '<p class="plHook"></p><div class="plStage"><div class="plStageBar"><span><b>'+String(at+1).padStart(2,'0')+'</b>'+t.groups[lab.group]+'</span><span>'+esc(lab.tag?.[S.lang]||'')+'<i></i></span></div><div class="plCanvas"></div><p class="plReadout" role="status"></p></div><div class="plSide"></div><div class="plUnder"></div></div>';
  const q=s=>S.root.querySelector(s),nav=S.root.querySelectorAll('.plNav button');
  q('.plBack').onclick=()=>openList(id);
  [at-1,at+1].forEach((n,i)=>{
   const b=nav[i],to=all[n];
   b.disabled=!to;
   b.setAttribute('aria-label',t[i?'next':'prev']+(to?': '+to.title[S.lang]:''));
   if(to)b.onclick=()=>{openLab(to.id);S?.root.querySelectorAll('.plNav button')[i]?.focus({preventScroll:true})};
  });
  toTop();
  const ctx={stage:q('.plCanvas'),side:q('.plSide'),lang:S.lang,ko:S.lang==='ko',live:LIVE(),still,minus,esc};
  ctx.ui=kit(ctx,{lab,hook:q('.plHook'),under:q('.plUnder'),read:q('.plReadout'),dot:q('.plStageBar i')});
  try{
   const done=lab.mount(ctx);
   S.cleanup=typeof done==='function'?done:null;
   const th=window.EV_PRINCIPLES_THEORY?.[id]?.[S.lang];
   if(th){
    const box=document.createElement('section');
    box.className='plTheory';
    box.innerHTML=(th.body?'<p class="plDeep">'+nb(minus(th.body))+'</p>':'')+
     '<div class="plEqCard"><div class="plEqCol">'+
     (th.eqs||[]).map(e=>'<div class="plEqRow"><span class="plEqLbl">'+esc(e.label)+'</span><div class="plMath">'+e.html+'</div></div>').join('')+
     '</div>'+(th.vars?.length?'<dl class="plVars">'+th.vars.map(([sym,desc])=>'<div><dt>'+sym+'</dt><dd>'+nb(minus(desc))+'</dd></div>').join('')+'</dl>':'')+
     '</div>';
    q('.plLab').append(box);
   }
  }catch(e){
   console.error('[principles] '+id,e);
   halt();
   ctx.side.replaceChildren();
   ctx.stage.replaceChildren();
   make(ctx.stage,'p','plErr',t.err);
  }
 }

 // ---------- Shared ctx.ui kit ----------
 function kit(ctx,shell){
  const t=T[ctx.lang];
  let uid=0;
  const ui={
   svgDefs(p){
    // Glow filters are kept for principles_labs_b.js.
    const glow=(n,c)=>'<filter id="'+p+'Glow'+n+'" x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="0" dy="0" stdDeviation="2.6" flood-opacity=".6" style="flood-color:var(--'+c+')"/></filter>';
    return SvgKit.defs(p)+'<defs><pattern id="'+p+'Grid" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0H0V12" style="fill:none;stroke:var(--grid);stroke-width:1"/></pattern>'+
     glow('Warn','warn')+glow('Danger','danger')+'</defs>';
   },
   hook(text){put(shell.hook,nb(text))},
   // One line under the drawing: what the last change did and why. The dot in the stage bar takes the same tone.
   readout(text,tone=''){
    put(shell.read,nb(minus(text??'')));
    for(const n of [shell.read,shell.dot])if((n.dataset.tone||'')!==(tone||''))n.dataset.tone=tone||'';
   },
   kpis(parent,items){
    const el=make(parent,'dl','plTele'),cells=items.map(x=>{
     const o=typeof x==='string'?{label:x}:x,d=make(el,'div');
     make(d,'dt','',o.label);
     return {o,d,v:make(d,'dd'),was:null};
    });
    el.style.setProperty('--n',items.length);
    const api={el,set(i,value,tone){
     const c=cells[i];
     if(!c)return;
     let s=minus(value??'');
     if(c.o.unit&&/\d/.test(s)&&!s.endsWith(c.o.unit))s+=' '+c.o.unit;
     if(c.was!==s){
      c.was=s;
      // The unit is set smaller so four readouts fit a phone.
      const m=/^([\u2212+]?[\d.,]+)\s*([^\d\s].*)$/.exec(s);
      c.v.textContent=m?m[1]:s;
      c.v.classList.toggle('word',!m&&!/^[\u2212+]?[\d.,]+$/.test(s));
      if(m)make(c.v,'i','',m[2]);
     }
     if(tone!==undefined&&(c.d.dataset.tone||'')!==(tone||''))c.d.dataset.tone=tone||'';
    }};
    cells.forEach((c,i)=>api.set(i,c.o.value??'',c.o.tone));
    return api;
   },
   slider(parent,cfg){
    const el=make(parent,'div','plMain'+(cfg.actionBtn?' act':'')),id=cfg.id||'plS'+(++uid),label=make(el,'label','',cfg.label);
    const out=make(label,'output'),input=make(el,'input','auRange'),fmt=cfg.fmt||String;
    label.htmlFor=id;
    Object.assign(input,{type:'range',id,min:cfg.min,max:cfg.max,step:cfg.step??1,value:cfg.value});
    const paint=()=>{
     put(out,minus(fmt(+input.value)));
     input.style.setProperty('--pct',clamp((input.value-input.min)/(input.max-input.min||1)*100,0,100)+'%');
     input.setAttribute('aria-valuetext',out.textContent);
    };
    input.oninput=()=>{paint();cfg.onInput?.(+input.value)};
    paint();
    const btn=cfg.actionBtn?ui.btn(el,cfg.actionBtn):null;
    return {el,input,out,btn,set(v){input.value=v;paint()}};
   },
   seg(parent,cfg){
    const el=make(parent,'div','plField'),id='plG'+(++uid),cap=make(el,'span','',cfg.label),box=make(el,'div','plSeg');
    cap.id=id;
    box.setAttribute('role','group');
    box.setAttribute('aria-labelledby',id);
    if(cfg.cols)Object.assign(box.style,{display:'grid',gridTemplateColumns:'repeat('+cfg.cols+',minmax(0,1fr))'});
    const list=cfg.options.map(o=>typeof o==='object'?o:{v:o,text:String(o)}).map(o=>{
     const b=make(box,'button','',o.text);
     b.type='button';
     b.dataset.v=o.v;
     b.onclick=()=>{
      if(b.getAttribute('aria-pressed')==='true')return;
      api.set(o.v);
      cfg.onChange?.(o.v);
     };
     return {b,v:o.v};
    });
    const api={el,set(v){for(const x of list)x.b.setAttribute('aria-pressed',String(x.v===v))}};
    api.set(cfg.value);
    return api;
   },
   row(parent,cls){return make(parent,'div','plRow'+(cls?' '+cls:''))},
   btn(parent,cfg){
    const b=make(parent,'button','plBtn'+(cfg.hot?' hot':''),cfg.text);
    b.type='button';
    b.onclick=e=>cfg.onClick?.(e);
    return b;
   },
   compare(parent,caption,rows){
    const el=make(parent,'div','plCmp'),cap=caption?make(el,'p','',caption):null;
    let cells=[];
    const api={el,caption(s){if(cap)put(cap,s)},update(next){
     while(cells.length>next.length)cells.pop().d.remove();
     next.forEach((r,i)=>{
      const c=cells[i]??=(()=>{const d=make(el,'div');return {d,l:make(d,'b'),s:make(d,'span'),v:make(d,'strong')}})();
      put(c.l,minus(r.label??''));
      put(c.s,nb(minus(r.desc??'')));
      put(c.v,minus(r.val??''));
      c.d.classList.toggle('on',!!r.active);
      if((c.d.dataset.tone||'')!==(r.tone||''))c.d.dataset.tone=r.tone||'';
     });
    }};
    api.update(rows||[]);
    return api;
   },
   insight(parent,title,body){
    const el=make(parent,'div','plNote'),h=make(el,'b'),p=make(el,'p');
    const api={el,set(a,b){
     // One argument replaces the body and keeps the heading.
     if(b===undefined)put(p,nb(a));else{put(h,nb(a));put(p,nb(b))}
    }};
    api.set(title,body??'');
    return api;
   },
   clips(parent,items){
    // Clips sit under the stage on a PC, so both columns end at a similar height.
    const el=make(parent===ctx.side||!parent?shell.under:parent,'div','plClips');
    const api={el,set(next){
     for(const oldV of el.querySelectorAll('video'))window.EV_DISPOSE_VIDEO?window.EV_DISPOSE_VIDEO(oldV):oldV.remove();
     el.replaceChildren(...next.map(x=>typeof x==='string'?{key:x}:x).flatMap(x=>{
      const src=!still()&&media(x.key+'_anim')||media(x.key);
      if(!src)return [];
      const f=make(null,'figure');
      f.dataset.key=x.key;
      const box=make(f,'div','plClipBox');
      const isV = window.EV_IS_VIDEO ? window.EV_IS_VIDEO(src) : /^data:video\/|^(?!data:)[^?#]*\.mp4(?:[?#]|$)/i.test(String(src));
      if(isV&&window.EV_CLIP_VIDEO){
       const v=window.EV_CLIP_VIDEO(src);v.poster=media(x.key);v.setAttribute('aria-label',x.cap||'');box.append(v);
       if(typeof window.EV_FIT_COVER==='function')window.EV_FIT_COVER(v,box);
       queueMicrotask(()=>v.play().catch(()=>{}));
      }else Object.assign(make(box,'img'),{decoding:'async',alt:x.cap||'',src:isV?media(x.key):src});
      if(x.cap)make(f,'figcaption','',x.cap);
      return [f];
     }));
    }};
    api.set(items||[]);
    return api;
   },
   cta(parent,getCfg){
    const el=make(parent,'div','plCta');
    function idle(focus){
     el.replaceChildren();
     const b=ui.btn(el,{text:t.go,hot:true,onClick:ask});
     b.classList.add('plGo');
     b.insertAdjacentHTML('beforeend',chev());
     if(focus)b.focus();
    }
    function ask(){
     const live=LIVE(),c=live?.check3DReady?.();
     if(!live?.startLiveLab)return;
     if(!c?.dirtyWiring)return go();
     el.replaceChildren();
     make(el,'p','',c[ctx.ko?'reasonKo':'reasonEn']+' '+t.ask).setAttribute('role','alert');
     ui.btn(el,{text:t.no,onClick:()=>idle(true)});
     ui.btn(el,{text:t.yes,hot:true,onClick:go}).focus();
     el.scrollIntoView({block:'nearest'});
    }
    function go(){
     const {opts}=S,l=shell.lab,cfg={id:l.id,view:l.view||'drive',titleKo:l.title.ko,titleEn:l.title.en,...(typeof getCfg==='function'?getCfg():getCfg)};
     const back=id=>opts.onReopenLab?opts.onReopenLab(id):window.openGuide?.('prin',id);
     opts.onCloseModal?.();
     dispose();
     LIVE().startLiveLab(cfg,back);
    }
    idle();
    return {el};
   },
   // One managed rAF per call. fn returns false to pause; wake() resumes. Stops itself with the view.
   loop(fn){
    let raf=0,last=0,dead=false,visible=true;
    const observer=window.IntersectionObserver&&new IntersectionObserver(([entry])=>{
     visible=entry.isIntersecting;
     if(visible)api.wake();
    });
    const own=S;
    function frame(now){
     raf=0;
     if(dead||S!==own||!visible)return;
     if(!own.root.isConnected||own.pane.closest('dialog:not([open])'))return dispose();
     if(document.hidden)return;
     const dt=last?Math.min(.1,Math.max(0,(now-last)/1000)):.016;
     last=now;
     if(fn(dt,now)!==false&&!dead&&!raf)raf=requestAnimationFrame(frame);
    }
    const api={
     wake(){if(!dead&&!raf&&!document.hidden){last=0;raf=requestAnimationFrame(frame)}},
     stop(){dead=true;observer?.disconnect();cancelAnimationFrame(raf);raf=0}
    };
    observer?.observe(ctx.stage);
    own.loops.push(api);
    api.wake();
    return api;
   }
  };
  return ui;
 }

 // ==================== Labs 1-10 ====================
 const scene=(ctx,p,label,body)=>{
  ctx.stage.innerHTML='<svg class="plSvg" viewBox="0 0 360 288" role="img" aria-label="'+esc(label)+'">'+ctx.ui.svgDefs(p)+body+'</svg>';
  const E={};
  for(const n of ctx.stage.querySelectorAll('[data-e]'))E[n.dataset.e]=n;
  return E;
 };
 const tx=(x,y,s,cls,e)=>'<text x="'+x+'" y="'+y+'"'+(cls?' class="'+cls+'"':'')+(e?' data-e="'+e+'"':'')+'>'+s+'</text>';
 const ln=(d,cls,e,more)=>'<path d="'+d+'"'+(cls?' class="'+cls+'"':'')+(e?' data-e="'+e+'"':'')+(more?' '+more:'')+'/>';
 const show=(n,on)=>n.toggleAttribute('hidden',!on);
 const tone=(n,c)=>{const k=(n.getAttribute('class')||'').replace(/\b(good|info|warn|danger)\b/g,'').trim()+(c?' '+c:'');if(n.getAttribute('class')!==k)n.setAttribute('class',k)};
 const ease=(v,goal,dt,tau)=>{const n=v+(goal-v)*(1-Math.exp(-dt/tau));return Math.abs(goal-n)<1e-3*Math.max(1,Math.abs(goal))?goal:n};
 // Flat parts shared by the drawings. Styles live in principles.css (.hs housing, .pt part, .fe iron, .cu conductor, .mk marks).
 const box=(x,y,w,h,r,cls,more)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" class="'+cls+'"'+(more?' '+more:'')+'/>';
 const dot=(x,y,r,cls,more)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" class="'+cls+'"'+(more?' '+more:'')+'/>';
 const plus=(x,y)=>ln('M'+(x-4)+' '+y+'H'+(x+4)+'M'+x+' '+(y-4)+'V'+(y+4),'mk'),less=(x,y)=>ln('M'+(x-4)+' '+y+'H'+(x+4),'mk');
 const posts=(x,y,h)=>box(x-6,y-6,12,6,1,'cu')+box(x-8,y+h,16,4,1,'cu');
 // Plain battery with its two posts.
 const batt=(x,y,w,h)=>posts(x+w/2,y,h)+box(x,y,w,h,4,'hs')+plus(x+w/2,y+11)+less(x+w/2,y+h-10);
 // Cutaway battery: internal resistance on top, a clear band for the numbers, cells below.
 const cutBatt=(x,y,w,h,z)=>{
  const m=x+w/2,k=(z-6)/20,q=y+h-z,c=z/2;
  return posts(m,y,h)+box(x,y,w,h,4,'hs')+ln('M'+x+' '+(y+z)+'H'+(x+w)+'M'+x+' '+q+'H'+(x+w),'hair')+
   ln('M'+m+' '+y+'v3l5 '+2*k+'-10 '+4*k+' 10 '+4*k+'-10 '+4*k+' 10 '+4*k+'-5 '+2*k+'v3','mk')+
   ln('M'+m+' '+q+'V'+(q+c-8)+'M'+(m-10)+' '+(q+c-8)+'h20M'+(m-5)+' '+(q+c-3)+'h10M'+(m-10)+' '+(q+c+3)+'h20M'+(m-5)+' '+(q+c+8)+'h10M'+m+' '+(q+c+8)+'V'+(y+h),'mk')+
   plus(x+8,y+9)+less(x+8,y+h-9);
 };
 // Motor seen from the shaft end: housing, stator slots, rotor. hub is an optional letter.
 const motor=(x,y,r,hub)=>{
  const a=r*.8,b=r*.66,h=hub?10:r*.16;let slots='',arms='';
  for(let i=0;i<12;i++){const t=i*Math.PI/6,c=Math.cos(t),s=Math.sin(t);slots+='M'+(x+a*c).toFixed(1)+' '+(y+a*s).toFixed(1)+'L'+(x+(r-1)*c).toFixed(1)+' '+(y+(r-1)*s).toFixed(1);if(i%2)arms+='M'+(x+h*c).toFixed(1)+' '+(y+h*s).toFixed(1)+'L'+(x+b*c).toFixed(1)+' '+(y+b*s).toFixed(1)}
  return dot(x,y,r,'hs')+ln(slots,'hair')+dot(x,y,a.toFixed(1),'pt')+'<g data-e="rot">'+ln(arms)+dot(x,(y-b).toFixed(1),2.6,'fInk')+'</g>'+dot(x,y,h.toFixed(1),hub?'pt':'fInk')+(hub?tx(x,y+4.3,hub,'num'):'');
 };
 // Dots run at a logarithmic rate, so milliamps still move and tens of amps stay readable.
 const pace=a=>Math.abs(a)<.004?0:Math.sign(a)*Math.min(120,9+24*Math.log1p(1.2*Math.abs(a)));
 function flow(...els){
  let off=0,v=0;
  const gap=els[0].classList.contains('fine')?10:14;
  return (dt,amps)=>{
   v=still()?pace(amps):ease(v,pace(amps),dt,.09);
   if(Math.abs(v)<.6&&!amps)v=0;
   for(const n of els)show(n,Math.abs(v)>.5);
   if(!still()&&v){off=(off-v*dt)%(gap*20);for(const n of els)n.setAttribute('stroke-dashoffset',off.toFixed(2))}
   return !still()&&v!==0;
  };
 }
 const reg=l=>{REG[l.id]=l};
 const nf=(v,d=1)=>(Object.is(v,-0)?0:v).toFixed(d);
 const kilo=v=>Math.round(v).toLocaleString('en-US');

 // ---------- 1. Battery pack ----------
 reg({id:'battery-pack',group:0,order:1,thumb:'Battery pack',view:'bat',
  tag:{ko:'회로 실험',en:'Circuit Lab'},
  title:{ko:'배터리를 두 개 묶었는데 왜 전압이 두 배가 아닐까?',en:'Two batteries, so why isn’t the voltage doubled?'},
  sub:{ko:'배터리 병렬 연결 · 내부저항과 전원 유지',en:'Parallel packs · Internal resistance and supply continuity'},
  mount(ctx){
   const L=(k,e)=>ctx.ko?k:e,P=ctx.live.physics,p=SvgKit.uid('pl1_'),{ui}=ctx;
   const pack=(x,n)=>'<g data-e="pk'+n+'" class="fade"><g data-e="spin'+n+'">'+cutBatt(x-23,96,46,108,36)+'</g>'+tx(x+15,118,'R','sub','r'+n)+tx(x,147,'48 V','mid')+tx(x,163,'','sub','amp'+n)+'</g>';
   const diode=(x,e)=>'<g data-e="'+e+'"><rect x="'+(x-9)+'" y="58" width="18" height="20" fill="var(--stage)"/><path d="M'+x+' 78V58" /><path class="fInk" d="M'+(x-7)+' 74H'+(x+7)+'L'+x+' 62Z" stroke="none"/><path d="M'+(x-7)+' 61H'+(x+7)+'" stroke="var(--ink)" stroke-width="1.6"/></g>';
   const ang=v=>Math.PI*(1-v/120),pt=(v,r)=>[(212+r*Math.cos(ang(v))).toFixed(1),(134-r*Math.sin(ang(v))).toFixed(1)];
   const arc=(a,b,r)=>'M'+pt(a,r)+'A'+r+' '+r+' 0 0 1 '+pt(b,r);
   const E=scene(ctx,p,L('배터리 두 개의 연결 방식과 출력 전압','Two batteries, how they are wired, and the output voltage'),
    // conductors, one group per wiring
    '<g data-e="wPar">'+ln('M52 89V42H306V110M306 190V252H52V209')+'</g>'+
    '<g data-e="wP2">'+ln('M128 89V42M128 209V252')+'</g>'+
    '<g data-e="wSer">'+ln('M52 89V42H306V110M306 190V252H128V209')+ln('M52 209V228H90V80H128V89','sDanger lead')+'</g>'+
    '<g data-e="cut" >'+ln('M128 89V72M128 54V42M128 209V226M128 244V252')+ln('M122 66 134 60M122 238 134 232','sub')+'</g>'+
    ln('M52 84V42H306V108','dots','dA')+ln('M306 192V252H52V214','dots','dB')+ln('M128 84V42','dots','dC')+ln('M128 252V214','dots','dD')+
    diode(52,'di1')+diode(128,'di2')+pack(52,1)+pack(128,2)+
    tx(52,272,L('배터리 1','Battery 1'),'sub')+tx(128,272,L('배터리 2','Battery 2'),'sub')+
    // voltmeter
    ln('M212 42V70M212 222V252')+'<rect class="box" x="162" y="70" width="100" height="152" rx="10"/>'+
    ln(arc(0,120,38),'',null,'stroke="var(--ln2)" stroke-width="6" stroke-linecap="butt"')+ln(arc(40,58,38),'sGood',null,'style="stroke-width:6;stroke-linecap:butt"')+ln(arc(70,120,38),'sZone','zHi','style="stroke-width:6;stroke-linecap:butt"')+
    '<g data-e="needle"><path d="M212 134V103" stroke="var(--ink)" stroke-width="1.6"/></g><circle cx="212" cy="134" r="4.5" class="fInk"/>'+
    tx(212,159,L('출력 전압','Output'),'sub')+'<rect x="172" y="174" width="80" height="9" rx="2" class="fWell"/><rect data-e="bOut" x="172" y="174" height="9" rx="2" class="fGood" width="70"/><rect data-e="bDrop" y="174" height="9" class="fWire" width="6" x="240"/>'+
    tx(212,199,L('내부저항 강하','Internal drop'),'sub')+
    // load
    '<rect class="box" x="274" y="110" width="66" height="80" rx="9"/>'+tx(307,132,L('컨트롤러','Controller'),'sub')+tx(307,158,'','mid','aOut')+tx(307,178,'','','ldState'));
   let mode='parallel',load=25,diodeOn=true,r,needle=0,turn=0;
   const f1=flow(E.dA,E.dB),f2=flow(E.dC,E.dD);
   const k=ui.kpis(ctx.side,[{label:L('출력 전압','Output'),unit:'V'},{label:L('전압 강하','Voltage sag'),unit:'V'},{label:L('내부 발열','Heat loss'),unit:'W'}]);
   const sl=ui.slider(ctx.side,{label:L('부하 전류','Load current'),min:0,max:55,step:1,value:load,fmt:v=>v+' A',onInput:v=>{load=v;sync()}});
   ui.seg(ctx.side,{label:L('배터리 연결','Battery wiring'),value:mode,cols:4,options:[{v:'parallel',text:L('병렬','Parallel')},{v:'single',text:L('1개만','Single')},{v:'series',text:L('직렬','Series')},{v:'reverse',text:L('역접속','Reversed')}],onChange:v=>{mode=v;sync()}});
   ui.seg(ctx.side,{label:L('역전류 방지 다이오드','Blocking diodes'),value:true,options:[{v:true,text:L('장착','Installed')},{v:false,text:L('직결','Direct')}],onChange:v=>{diodeOn=v;sync()}});
   const cmp=ui.compare(ctx.side,' ',[]);
   const note=ui.insight(ctx.side,'','');
   const text={
    parallel:[L('왜 96 V가 되지 않을까?','Why doesn’t it become 96 V?'),L('+는 +끼리 −는 −끼리 묶으면 두 배터리의 전압이 같아진다. 부하 전류를 절반씩 맡으므로 전압 강하와 발열이 줄어든다.','Joining + to + and − to − puts both packs at the same voltage, so the output stays at 48 V. Each pack carries half the load current, which reduces both sag and heating.')],
    single:[L('한 개만 쓰면 왜 전압이 더 처질까?','Why does a single pack sag more?'),L('무부하에서는 똑같이 48 V다. 전류가 커질수록 내부저항에서 잃는 전압이 늘어 병렬일 때보다 출력이 낮아진다.','With no load it reads the same 48 V. As the current rises, more voltage is lost across the internal resistance, and the output falls below the parallel case.')],
    series:[L('직렬로 이으면 왜 안 될까?','Why not wire them in series?'),L('배터리 1의 −를 배터리 2의 +에 이으면 48 V 두 개가 쌓여 96 V가 된다. 48 V용 컨트롤러와 DC-DC 컨버터는 이 전압을 견디지 못한다.','Connecting the − of battery 1 to the + of battery 2 stacks the two packs to 96 V. The 48 V controller and DC/DC converter are not rated for it, so the breaker must stay off.')],
    reverse:[L('거꾸로 꽂았는데 왜 전원이 살아 있을까?','One pack is reversed. Why is the power still on?'),L('배터리 2의 극성이 바뀌면 다이오드에 역전압이 걸려 전류가 흐르지 않는다. 나머지 한 개가 48 V를 계속 공급한다.','Reversing battery 2 reverse-biases its diode, so no current flows from that pack. The other one continues to supply 48 V.')],
    fault:[L('다이오드가 없으면 어떻게 될까?','What if there were no diode?'),L('두 배터리의 +와 −가 맞물려 닫힌 회로가 된다. 전류를 줄여 줄 부하가 없어 순식간에 큰 전류가 흐른다.','The two packs then form a closed loop. With no load to limit the current, a very large current flows immediately.')]
   };
   function sync(){
    r=P.batteryPack({mode,batteryV:48,diodeInstalled:diodeOn,loadA:load});
    const bad=r.lockout,series=mode==='series';
    show(E.wPar,!series);show(E.wP2,mode==='parallel'||mode==='reverse');show(E.wSer,series);show(E.cut,mode==='single');
    show(E.di1,diodeOn);show(E.di2,diodeOn&&!series&&mode!=='single');
    E.pk2.style.opacity=mode==='single'?.35:1;
    attr(E.r2,mode==='reverse'?{x:113,y:190}:{x:143,y:118});
    for(const n of E.wP2.children)attr(n,{class:r.fault?'sDanger lead':''});
    put(E.amp1,r.fault?'!':nf(r.pack1A)+' A');
    put(E.amp2,mode==='single'?L('분리','Off'):r.blocked?L('차단','Held'):r.fault?'!':nf(r.pack2A)+' A');
    const w=80*(bad?1:r.busV/48);
    attr(E.bOut,{width:w.toFixed(1)});E.bOut.setAttribute('class',bad?'fDanger':'fGood');
    attr(E.bDrop,{x:(172+w).toFixed(1),width:Math.max(0,80-w).toFixed(1)});
    put(E.aOut,bad?'0 A':nf(r.loadA)+' A');
    put(E.ldState,bad?L('정지','Off'):L('공급 중','Powered'));
    tone(E.ldState,bad?'danger':'good');
    k.set(0,r.fault?'0.0':nf(r.busV),bad?'danger':r.dropV>4?'warn':'good');
    k.set(1,nf(r.dropV));k.set(2,nf(r.lossW,0));
    E.zHi.setAttribute('class',series?'sDanger':'sZone');
    sl.input.disabled=bad;
    const a=P.batteryPack({mode:'parallel',loadA:load}),b=P.batteryPack({mode:'single',loadA:load});
    cmp.caption(L('부하 '+load+' A에서 비교','Compared at '+load+' A'));
    cmp.update([
     {label:L('병렬 2개','Parallel'),desc:L('한 개당 '+nf(a.packA)+' A','Each pack '+nf(a.packA)+' A'),val:nf(a.busV)+' V',active:mode==='parallel',tone:'good'},
     {label:L('1개만','Single'),desc:L('혼자 '+nf(b.packA)+' A','Alone '+nf(b.packA)+' A'),val:nf(b.busV)+' V',active:mode==='single'||r.blocked,tone:'info'},
     {label:L('직렬 2개','Series'),desc:L('48 V 장치에 과전압','Overvoltage for 48 V parts'),val:'96 V',active:series,tone:'danger'}]);
    note.set(...text[r.fault?'fault':mode]);
    ui.readout(...r.fault?[L('배터리끼리 단락 · 차단기를 올리면 안 된다','Packs shorted together · Keep the breaker off'),'danger']:
     series?[L('직렬 96 V · 차단기를 올리면 안 된다','96 V in series · Keep the breaker off'),'danger']:
     r.blocked?[L('거꾸로 꽂은 배터리를 다이오드가 막았다','The diode is holding back the reversed pack'),'warn']:
     !load?[L('부하가 없어 48 V 그대로다','No load, so the output stays at 48 V'),'good']:
     mode==='single'?[L('한 개가 '+load+' A를 떠맡아 '+nf(r.busV)+' V로 처진다','One pack carries '+load+' A and sags to '+nf(r.busV)+' V'),r.dropV>4?'warn':'']:
     [L('한 개당 '+nf(r.packA)+' A씩 나눠 '+nf(r.busV)+' V를 지킨다','Each pack gives '+nf(r.packA)+' A and holds '+nf(r.busV)+' V'),'good']);
    ani.wake();
   }
   const ani=ui.loop(dt=>{
    const v=r.fault?0:Math.min(118,r.busV),t2=mode==='reverse'?180:0;
    needle=ctx.still()?v:ease(needle,v,dt,.12);
    turn=ctx.still()?t2:ease(turn,t2,dt,.1);
    attr(E.needle,{transform:'rotate('+(needle*1.5-90).toFixed(1)+' 212 134)'});
    attr(E.spin2,{transform:'rotate('+turn.toFixed(1)+' 128 150)'});
    const m1=f1(dt,r.lockout?0:r.loadA),m2=f2(dt,mode==='parallel'?r.pack2A:0);
    return needle!==v||turn!==t2||m1||m2;
   });
   sync();
   ui.clips(ctx.side,[{key:'fault_battery',cap:L('3D 보드의 배터리 2개와 연결 커넥터','The two packs and connectors on the 3D board')}]);
   ui.cta(ctx.side,()=>({recommendedSpecs:{batteryV:48,diodeInstalled:diodeOn}}));
  }});

 // ---------- 2. Precharge ----------
 reg({id:'precharge-rc',group:0,order:2,thumb:'Precharge resistor',view:'B',
  tag:{ko:'파형 실험',en:'Waveform Lab'},
  title:{ko:'배터리를 인버터에 바로 안 꽂고 왜 저항을 거칠까?',en:'Why charge the inverter through a resistor first?'},
  sub:{ko:'프리차지 저항 · 커패시터 돌입 전류 방지',en:'Precharge resistor · Limiting capacitor inrush'},
  mount(ctx){
   const L=(k,e)=>ctx.ko?k:e,P=ctx.live.physics,p=SvgKit.uid('pl2_'),{ui}=ctx;
   const X0=40,X1=348,Y0=264,Y1=188,yv=v=>Y0-(Y0-Y1)*v/50;
   const E=scene(ctx,p,L('프리차지 저항을 거친 커패시터 충전 회로와 파형','Capacitor charging through the precharge resistor, with waveforms'),
    // battery
    batt(12,66,30,58)+tx(27,99,'48 V','num')+
    ln('M27 60V52H84M84 30V74M84 30H112M142 30H198V74M84 74H104M178 74H198M198 52H236M27 124V158H302V128M262 142V158M262 52H302V84M236 52H262V60')+
    // main switch (SSR)
    '<rect class="box" x="104" y="16" width="46" height="28" rx="6"/><g data-e="sw"><path class="sw" d="M112 30H142"/></g><circle cx="112" cy="30" r="2.6" class="fInk"/><circle cx="142" cy="30" r="2.6" class="fInk"/>'+tx(162,20,L('시동 스위치(SSR)','Start switch (SSR)'),'sub start')+
    // resistor
    box(104,64,74,20,2,'hs')+'<rect data-e="heat" x="104" y="64" width="74" height="20" rx="2" class="sWarn" stroke-width="1.6" opacity="0"/>'+tx(141,78.5,'1 kΩ','num')+
    // capacitor as a tank
    '<rect x="236" y="60" width="52" height="82" rx="5" class="fWell"/><rect data-e="lvl" x="238" width="48" y="140" height="0" class="fInk" opacity=".2"/><rect x="236" y="60" width="52" height="82" rx="5" fill="none" stroke="var(--wire)" stroke-width="1.6"/>'+
    tx(262,105,'1 mF')+plus(246,70)+less(246,133)+
    // bleeder
    ln('M302 84V88l6 3-12 5 12 5-12 5 12 5-12 5 6 3V128')+tx(312,108,'47 kΩ','sub start')+tx(230,140,L('컨트롤러 커패시터','Controller capacitor'),'sub end')+
    ln('M27 60V52H84V74H104M178 74H198V52H262','dots sWarn fine','fR')+ln('M27 60V52H84V30H198V52H262','dots sDanger','fS')+ln('M262 52H302V128','dots sInfo fine','fB')+
    '<g data-e="spark" hidden>'+ln('M127 12V3M140 15 147 7M114 15 107 7M127 48V56','sDanger')+'</g>'+
    // oscilloscope
    '<rect class="scope" x="'+X0+'" y="'+Y1+'" width="'+(X1-X0)+'" height="'+(Y0-Y1)+'" rx="4"/><rect x="'+X0+'" y="'+Y1+'" width="'+(X1-X0)+'" height="'+(Y0-Y1)+'" fill="url(#'+p+'Grid)"/>'+
    ln('M'+X0+' '+yv(48)+'H'+X1,'dash axis')+tx(36,yv(48)+4,'48 V','end sub')+tx(36,Y0,'0','end sub')+
    '<clipPath id="'+p+'clip"><rect data-e="clip" x="'+X0+'" y="'+(Y1-4)+'" height="'+(Y0-Y1+8)+'" width="0"/></clipPath>'+
    ln('','','gV','opacity=".5"')+ln('','','gI','opacity=".5"')+'<g clip-path="url(#'+p+'clip)">'+ln('','sInfo','tV','style="stroke-width:1.8"')+ln('','sWarn','tI','style="stroke-width:1.6"')+'</g>'+
    ln('','sDanger','press','stroke-width="2"')+tx(0,0,'','num danger','pressT')+
    '<circle data-e="dV" r="4" class="fInfo"/><circle data-e="dI" r="3.4" class="fWarn"/>'+
    tx(X0,280,'0','sub')+tx(194,280,'','sub','xm')+tx(X1,280,'','sub end','xe')+tx(212,204,L('전압','Voltage'),'info start','lgV')+tx(212,257,L('충전 전류','Charge current'),'warn start','lgI'));
   let view='charge',press=3,t=0,run=true,flash=0,sw=1,span=6;
   const fR=flow(E.fR),fS=flow(E.fS),fB=flow(E.fB);
   const gap=s=>48-P.prechargeRC({batteryV:48,tSec:s}).vcV,inrush=s=>P.prechargeRC({batteryV:48}).inrushNoPreA*gap(s)/48;
   const state=s=>{
    if(view==='bleed'){const q=P.prechargeRC({batteryV:48,tSec:s,bleed:true});return {v:q.vcV,i:0,on:false,bleed:q.vcV/47}}
    if(s>=press)return {v:48,i:0,on:true,bleed:48/47};
    const q=P.prechargeRC({batteryV:48,tSec:s});
    return {v:q.vcV,i:q.iPreMa,on:false,bleed:q.vcV/47};
   };
   const k=ui.kpis(ctx.side,[{label:L('커패시터 전압','Capacitor'),unit:'V'},{label:L('충전 전류','Charging'),unit:'mA'},{label:L('시동 순간 전류','Start inrush'),unit:'A'}]);
   ui.seg(ctx.side,{label:L('보기','View'),value:view,options:[{v:'charge',text:L('시동 전 충전','Charge & start')},{v:'bleed',text:L('전원 끈 뒤 방전','Power-off discharge')}],onChange:v=>{view=v;sync();replay()}});
   const sl=ui.slider(ctx.side,{label:L('시동을 누르는 시점','When Start is pressed'),min:0,max:5,step:.1,value:press,fmt:v=>L(nf(v)+'초 뒤','after '+nf(v)+' s'),onInput:v=>{press=v;sync();replay()},actionBtn:{text:L('다시 실행','Replay'),onClick:()=>replay()}});
   const cmp=ui.compare(ctx.side,L('시동 순간 흐르는 전류','Current at the moment of starting'),[]);
   const note=ui.insight(ctx.side,'','');
   function replay(){t=0;flash=0;run=true;ani.wake()}
   const xAt=s=>X0+(X1-X0)*Math.min(1,s/span);
   function sync(){
    const charge=view==='charge';
    span=charge?6:180;
    let v='',i='';
    for(let n=0;n<=120;n++){
     const s=span*n/120,q=state(s),x=xAt(s).toFixed(1);
     v+=(n?'L':'M')+x+' '+yv(q.v).toFixed(1);
     i+=(n?'L':'M')+x+' '+yv(q.i).toFixed(1);
    }
    for(const n of [E.gV,E.tV])attr(n,{d:v});
    for(const n of [E.gI,E.tI])attr(n,{d:charge?i:''});
    const a=inrush(press),px=xAt(press);
    attr(E.press,{d:charge?'M'+px.toFixed(1)+' '+Y0+'V'+Y1:''});
    attr(E.pressT,{x:clamp(px,X0+34,X1-34).toFixed(1),y:Y1-4});
    put(E.pressT,charge?L('시동 ','Start ')+nf(a,a<10?1:0)+' A':'');
    tone(E.pressT,a>100?'danger':a>15?'warn':'good');
    E.press.setAttribute('class',a>100?'sDanger':a>15?'sWarn':'sGood');
    show(E.lgI,charge);show(E.dI,charge);
    attr(E.lgV,{y:charge?204:228});
    put(E.xm,charge?L('3초','3 s'):L('90초','90 s'));put(E.xe,charge?L('6초','6 s'):L('180초','180 s'));
    sl.el.style.display=charge?'':'none';
    const full=inrush(0);
    cmp.update(charge?[
     {label:L('저항 없이 바로','No precharge'),desc:L('빈 커패시터에 전류가 몰림','Rushes into an empty capacitor'),val:nf(full,0)+' A',active:press<.05,tone:'danger'},
     {label:L(nf(press||3)+'초 충전 후','After '+nf(press||3)+' s'),desc:L('남은 전압 차 '+nf(gap(press||3))+' V','Gap left '+nf(gap(press||3))+' V'),val:nf(inrush(press||3),1)+' A',active:press>=.05,tone:inrush(press)>100?'danger':inrush(press)>15?'warn':'good'}]:[
     {label:L('1분 뒤','After 1 min'),desc:L('아직 전기가 남아 있음','Still holding charge'),val:nf(P.prechargeRC({bleed:true,tSec:60}).vcV)+' V',tone:'warn',active:true},
     {label:L('3분 뒤','After 3 min'),desc:L('거의 방전됨','Nearly empty'),val:nf(P.prechargeRC({bleed:true,tSec:180}).vcV)+' V',tone:'good',active:true}]);
    cmp.caption(charge?L('시동 순간 흐르는 전류','Current at the moment of starting'):L('차단기를 내린 뒤 남은 전압','Voltage left after switching off'));
    if(charge)note.set(L('왜 시동 전에 미리 채울까?','Why charge it before pressing Start?'),L('처음에는 커패시터 전압이 0 V라 전류를 막을 것이 거의 없다. 1 kΩ 저항이 전류를 48 mA로 묶고 약 47 V까지 채운 다음 시동을 걸면 스위치와 커패시터가 상하지 않는다.','An empty capacitor behaves almost like a short circuit. With the breaker on, the 1 kΩ resistor holds the current to 48 mA while the capacitor charges to about 47 V. Starting after that spares both the switch and the capacitor.'));
    else note.set(L('전원을 껐는데 왜 바로 만지면 안 될까?','The power is off. Why not touch it yet?'),L('커패시터는 47 kΩ 저항으로만 비워진다. 47초가 지나도 처음 전압의 37%가 남으므로 단자를 만지기 전에 전압부터 재야 한다.','The capacitor can discharge only through the 47 kΩ resistor. After 47 s it still holds 37% of its starting voltage, so measure before touching the terminals.'));
   }
   const ani=ui.loop(dt=>{
    const was=t;
    if(run)t=Math.min(span,t+dt*(view==='charge'?1:20));
    const q=state(t),hit=view==='charge'&&was<press&&t>=press||view==='charge'&&press===0&&was===0&&run;
    if(hit&&inrush(press)>15)flash=.5;
    flash=Math.max(0,flash-dt);
    sw=ctx.still()?+q.on:ease(sw,+q.on,dt,.03);
    attr(E.sw,{transform:'rotate('+(-24*(1-sw)).toFixed(1)+' 112 30)'});
    show(E.spark,flash>0);
    attr(E.lvl,{y:(140-78*q.v/48).toFixed(1),height:(78*q.v/48).toFixed(1)});
    E.heat.style.opacity=q.i>4?1:0;
    attr(E.clip,{width:(xAt(t)-X0).toFixed(1)});
    attr(E.dV,{cx:xAt(t).toFixed(1),cy:yv(q.v).toFixed(1)});
    attr(E.dI,{cx:xAt(t).toFixed(1),cy:yv(q.i).toFixed(1)});
    const m1=fR(dt,q.i/8),m2=fS(dt,flash>0?60:0),m3=fB(dt,view==='bleed'&&run?q.bleed*2:0);
    k.set(0,nf(q.v));
    k.set(1,view==='bleed'?minus('-'+nf(q.bleed,2)):nf(q.i));
    const a=inrush(press);
    ui.readout(...view==='bleed'?q.v>30?[L('아직 30 V가 넘는다 · 단자에 손대면 안 된다','Still above 30 V · Keep off the terminals'),'danger']:
      q.v>5?[L('천천히 빠지는 중이다 · 아직 만지면 안 된다','Draining slowly · Not safe to touch yet'),'warn']:[L('거의 비었다 · 전압을 재고 나서 만진다','Nearly empty · Measure before touching'),'good']:
     t<press?[L('저항이 전류를 48 mA 아래로 묶어 채운다','The resistor keeps charging below 48 mA'),'']:
     a>100?[L('덜 찬 커패시터로 '+nf(a,0)+' A가 몰렸다',nf(a,0)+' A rushed into the empty capacitor'),'danger']:
     a>15?[L('전압 차가 남아 '+nf(a,0)+' A가 흘렀다','A leftover gap let '+nf(a,0)+' A through'),'warn']:
     [L('거의 다 차서 '+nf(a,1)+' A만 흘렀다','Almost full, so only '+nf(a,1)+' A flowed'),'good']);
    k.set(2,view==='bleed'?'\u2013':t>=press?nf(a,a<10?1:0):L('대기','Ready'),view==='charge'&&t>=press?a>100?'danger':a>15?'warn':'good':'');
    if(t>=span)run=false;
    return run||flash>0||sw!==+q.on||m1||m2||m3;
   });
   sync();
   ui.clips(ctx.side,[{key:'part_pre',cap:L('SSR 출력 단자에 걸린 1 kΩ 프리차지 저항','The 1 kΩ precharge resistor across the SSR output')}]);
   ui.cta(ctx.side,()=>({recommendedSpecs:{batteryV:48}}));
  }});

 // ---------- 3. DC-DC converter ----------
 reg({id:'dcdc-supply',group:0,order:3,thumb:'DC-DC converter',view:'A',
  tag:{ko:'회로 실험',en:'Circuit Lab'},
  title:{ko:'모터 퓨즈가 끊어졌는데 왜 전조등과 PLC는 살아 있을까?',en:'The motor fuse blew. Why are the lights and PLC still on?'},
  sub:{ko:'DC-DC 컨버터 · 구동·제어 전원 분리',en:'DC/DC converter · Separate drive and control supplies'},
  mount(ctx){
   const L=(k,e)=>ctx.ko?k:e,P=ctx.live.physics,p=SvgKit.uid('pl3_'),{ui}=ctx;
   const rows=[['plc','PLC'],['lamp',L('전조등','Lights')],['mc',L('접촉기','MC coil')],['ssr','SSR'],['fl',L('비상등','Hazard')]];
   const icon={plc:'<rect x="-8" y="-6" width="16" height="12" rx="2" class="ic"/><path d="M-4 0H4" class="ic"/>',lamp:'<path d="M-6-6V6C2 6 6 3 6 0S2-6-6-6Z" class="ic"/><path d="M9-4H12M9 0H13M9 4H12" class="ic ray"/>',
    mc:'<rect x="-7" y="-3" width="14" height="9" rx="1.5" class="ic"/><path d="M-6-6H6" class="ic"/>',ssr:'<rect x="-7" y="-7" width="14" height="14" rx="2" class="ic"/><path d="M-3 3V-3L3 0Z" class="ic"/>',fl:'<path d="M0-7 8 6H-8Z" class="ic"/><path d="M0-2V2" class="ic"/>'};
   const E=scene(ctx,p,L('48 V 구동 전원과 24 V 제어 전원의 분기','The 48 V drive branch and the 24 V control branch'),
    batt(12,104,34,74)+tx(29,146,'','num','vb')+tx(29,194,L('배터리','Battery'),'sub')+
    ln('M29 97V52H88M62 52V148H86','lead')+'<circle cx="62" cy="52" r="3.4" class="fWire"/>'+
    ln('M134 52H172M240 52H272','lead','wT')+
    // traction fuse
    '<rect class="box" x="86" y="38" width="50" height="28" rx="6"/>'+box(82,47,10,10,1,'cu')+box(130,47,10,10,1,'cu')+'<g data-e="fOk"><path d="M92 52H102L106 49H116L120 52H130" class="mk"/></g><g data-e="fBad"><path d="M92 52H101M121 52H130" class="mk"/>'+ln('M106 47 116 57M116 47 106 57','sDanger','','style="stroke-width:1.6"')+'</g>'+tx(111,30,L('구동 퓨즈','Drive fuse'),'sub')+
    // controller and motor
    '<rect class="box" x="172" y="34" width="68" height="36" rx="7"/>'+tx(206,56,L('컨트롤러','Controller'),'')+motor(298,52,26)+
    ln('M29 97V52H88M134 52H172M240 52H272','dots sGood','dT')+
    // converter with its own switching waveform
    ln('M86 90H352','dash axis')+tx(86,84,L('구동','Drive'),'sub start')+tx(86,105,L('제어','Control'),'sub start')+
    '<rect class="box" x="86" y="112" width="108" height="144" rx="9" data-e="conv"/>'+tx(140,133,L('DC-DC 컨버터','DC/DC converter'),'num')+
    '<rect class="scope" x="94" y="146" width="92" height="74" rx="3"/>'+'<clipPath id="'+p+'clip"><rect x="94" y="146" width="92" height="74"/></clipPath>'+ln('','','sq','style="stroke-width:1.6" clip-path="url(#'+p+'clip)"')+ln('','sInfo','av','style="stroke-width:1.6;stroke-dasharray:4 3"')+tx(140,241,'','sub','duty')+
    ln('M194 148H216M216 112V256M216 112H230M216 148H230M216 184H230M216 220H230M216 256H230','lead','w24')+
    ln('M62 52V148H86','dots sGood fine','dI')+ln('M194 148H216','dots sInfo','dO')+
    tx(212,104,'','num info','v24')+
    rows.map(([n,s],i)=>{const y=112+36*i;return '<g data-e="r_'+n+'" class="ldRow"><rect class="box" x="230" y="'+(y-15)+'" width="122" height="30" rx="7"/><g transform="translate(247 '+y+')">'+icon[n]+'</g><text x="263" y="'+(y+4.5)+'" class="start">'+s+'</text><text x="347" y="'+(y+4.5)+'" class="end num" data-e="w_'+n+'"></text></g>'}).join(''));
   const st={v:48,fuse:false,lamp:true,mc:true,ssr:true,fl:false};
   let r,ph=0,ang=0,w=0,sq=0;
   const calc=o=>P.dcdcSupply({batteryV:st.v,fuseBlown:st.fuse,lampsOn:(o.lamp?2:0)+(o.fl?2:0),mcOn:o.mc,ssrOn:o.ssr,flasherOn:o.fl});
   const fT=flow(E.dT),fI=flow(E.dI),fO=flow(E.dO);
   const k=ui.kpis(ctx.side,[{label:L('제어 전압','Control'),unit:'V'},{label:L('제어 전력','Load'),unit:'W'},{label:L('48 V측 전류','48 V draw'),unit:'A'},{label:L('모터','Drive')}]);
   ui.seg(ctx.side,{label:L('구동 퓨즈','Drive fuse'),value:false,options:[{v:false,text:L('정상','Intact')},{v:true,text:L('끊어짐','Blown')}],onChange:v=>{st.fuse=v;sync()}});
   const f=make(ctx.side,'div','plField'),cap=make(f,'span','',L('24 V 부하 켜고 끄기','Switch the 24 V loads')),bs=ui.row(f,'plBtns');
   for(const [n,s] of rows.slice(1)){
    const b=ui.btn(bs,{text:s,onClick:()=>{st[n]=!st[n];b.setAttribute('aria-pressed',String(st[n]));sync()}});
    b.setAttribute('aria-pressed',String(st[n]));
   }
   ui.slider(ctx.side,{label:L('배터리 전압','Battery voltage'),min:30,max:54,step:1,value:48,fmt:v=>v+' V',onInput:v=>{st.v=v;sync()}});
   const cmp=ui.compare(ctx.side,L('구동 퓨즈와 두 갈래 전원','The drive fuse and the two branches'),[]);
   const note=ui.insight(ctx.side,'','');
   function sync(){
    r=calc(st);
    const on=r.alive24V,run=r.driveAlive;
    show(E.fOk,!st.fuse);show(E.fBad,st.fuse);
    put(E.vb,st.v+' V');put(E.v24,on?'24 V':'0 V');tone(E.v24,on?'info':'danger');
    for(const [n] of rows){
     const lit=on&&(n==='plc'||st[n]),one=!lit?0:n==='plc'?r.load24W-rows.slice(1).reduce((a,[m])=>a+(st[m]?r.load24W-calc({...st,[m]:false}).load24W:0),0):r.load24W-calc({...st,[n]:false}).load24W;
     E['r_'+n].dataset.lit=+lit;
     put(E['w_'+n],lit?nf(one)+' W':'');
    }
    put(E.duty,on?L('ON 비율 ','ON ratio ')+nf(2400/st.v,0)+'%':L('전압 부족','Undervoltage'));
    k.set(0,r.out24V);k.set(1,nf(r.load24W));k.set(2,nf(r.in48A,2));k.set(3,run?L('구동 가능','Ready'):L('정지','Stopped'),run?'good':'danger');
    cmp.update([
     {label:L('퓨즈 정상','Fuse intact'),desc:L('주행과 제어 모두 동작','Drive and control both work'),val:'48 V · 24 V',active:!st.fuse&&on,tone:'good'},
     {label:L('퓨즈 끊어짐','Fuse blown'),desc:L('모터만 멈추고 제어는 유지','Only the motor stops'),val:L('24 V만','24 V only'),active:st.fuse&&on,tone:'warn'},
     {label:L('35 V 미만','Below 35 V'),desc:L('제어 전원까지 꺼짐','Control power is lost too'),val:'0 V',active:!on,tone:'danger'}]);
    if(!on)note.set(L('전압이 낮으면 왜 제어까지 꺼질까?','Why does low voltage take out the controls too?'),L('입력이 모자라면 DC-DC 컨버터가 24 V를 만들지 못한다. PLC와 접촉기 코일이 함께 꺼져 모터도 분리된다.','Below 35 V the converter can no longer hold 24 V. The PLC and contactor coil drop out together, which also disconnects the motor.'));
    else if(st.fuse)note.set(L('퓨즈가 끊어져도 왜 24 V는 남을까?','Why does 24 V survive a blown fuse?'),L('DC-DC 컨버터는 구동 퓨즈를 지나기 전에 48 V를 받는다. 퓨즈가 끊어져 모터가 멈춰도 전조등과 PLC에는 전기가 계속 들어온다.','The converter takes its 48 V feed from ahead of the drive fuse. A blown fuse stops the motor, but the headlights, hazard lamps and PLC stay powered.'));
    else note.set(L('48 V에서 어떻게 24 V를 만들까?','How does 48 V become 24 V?'),L('스위치가 48 V를 빠르게 잇고 끊으면 평균이 24 V가 된다. 배터리 전압이 내려가면 켜진 시간을 늘려 출력을 맞춘다.','A switch connects and disconnects the 48 V input rapidly, and the output takes the average. When the battery voltage drops, the on time lengthens to hold 24 V.'));
    ui.readout(...!on?[L(st.v+' V는 35 V 아래라 24 V까지 꺼졌다',st.v+' V is under 35 V, so the 24 V rail is off too'),'danger']:
     st.fuse?[L('모터만 멈추고 24 V는 살아 있다','Only the motor stopped; 24 V is still up'),'warn']:
     !run?[L((st.mc?'SSR이':'접촉기가')+' 꺼져 모터 전원이 끊겼다',(st.mc?'The SSR':'The contactor')+' is off, so the motor has no power'),'warn']:
     [L('24 V 부하 '+nf(r.load24W)+' W에 배터리 전류 '+nf(r.in48A,2)+' A가 든다','The battery feeds '+nf(r.load24W)+' W of 24 V loads with '+nf(r.in48A,2)+' A'),'good']);
    draw();
    ani.wake();
   }
   function draw(){
    // 48 V chopped at the ON ratio that averages 24 V
    const D=24/st.v,base=212,top=base-58*st.v/54,avg=base-58*24/54,T0=23;
    let d='',x=94-(sq%T0);
    if(!r.alive24V)d='M94 '+base+'H186';
    else for(let a=x;a<186;a+=T0){
     const seg=[[a,top],[a+T0*D,top],[a+T0*D,base],[a+T0,base]];
     for(const [px,py] of seg)d+=(d?'L':'M')+px.toFixed(1)+' '+py.toFixed(1);
    }
    attr(E.sq,{d});
    attr(E.av,{d:'M94 '+(r.alive24V?avg:base).toFixed(1)+'H186'});
   }
   const ani=ui.loop(dt=>{
    ph=(ph+dt)%.72;
    w=ease(w,r.driveAlive?300:0,dt,.5);
    if(!ctx.still()){ang=(ang+w*dt)%360;sq+=dt*16;draw()}
    attr(E.rot,{transform:'rotate('+ang.toFixed(1)+' 298 52)'});
    E.r_fl.style.setProperty('--blink',st.fl&&r.alive24V&&ph>=.36&&!ctx.still()?.35:1);
    const m1=fT(dt,r.driveAlive?18:0),m2=fI(dt,r.in48A*4),m3=fO(dt,r.alive24V?r.load24W/6:0);
    return r.alive24V||w>1||m1||m2||m3;
   });
   sync();
   ui.clips(ctx.side,[{key:'lights_clip',cap:L('24 V로 켜지는 조작반 표시등','Panel lamps running on 24 V')}]);
   ui.cta(ctx.side,()=>({recommendedSpecs:{batteryV:48}}));
  }});

 // ---------- 4. Contactor ----------
 reg({id:'contactor-hold',group:0,order:4,thumb:'Contactor',view:'B',
  tag:{ko:'내부 구조',en:'Cutaway'},
  title:{ko:'작은 PLC 신호로 어떻게 전자접촉기 주전원을 켤까?',en:'How can a small PLC signal switch main power?'},
  sub:{ko:'전자접촉기(MC) · 코일 전자석과 주접점',en:'Contactor (MC) · Coil magnet and main contacts'},
  mount(ctx){
   const L=(k,e)=>ctx.ko?k:e,P=ctx.live.physics,p=SvgKit.uid('pl4_'),{ui}=ctx;
   // Winding cut through: dots carry current toward the reader, crosses away.
   const coil=(x,out)=>{let s='';for(let i=0;i<5;i++)for(let j=0;j<2;j++){const a=x+4.5+j*9,b=192+i*9;s+=dot(a,b,3.6,'pt')+(out?dot(a,b,1.1,'fInk'):ln('M'+(a-1.6)+' '+(b-1.6)+'l3.2 3.2M'+(a+1.6)+' '+(b-1.6)+'l-3.2 3.2','','','stroke-width="1"'))}return box(x-1,186,20,48,1,'fWell')+s};
   const lam=(a,b,y0,y1)=>{let d='';for(let x=a;x<=b;x+=4)d+='M'+x+' '+y0+'V'+y1;return ln(d,'hair')};
   const E=scene(ctx,p,L('전자접촉기 내부: 코일, 가동 철심, 주접점','Inside the contactor: coil, moving core and main contacts'),
    '<rect class="box" x="84" y="18" width="192" height="250" rx="10"/>'+tx(180,36,L('주접점','Main contacts'),'sub')+
    // fixed contacts and busbars
    box(14,92,122,13,1,'cu')+box(224,92,122,13,1,'cu')+box(116,87,16,5,1,'fInk')+box(228,87,16,5,1,'fInk')+
    tx(46,82,L('컨트롤러','Controller'),'sub')+tx(314,82,L('모터','Motor'),'sub')+
    // E-shaped fixed core with windings
    '<path d="M112 256V192H128V236H168V188H192V236H232V192H248V256Z" class="fe"/>'+lam(116,124,193,255)+lam(172,188,189,255)+lam(236,244,193,255)+coil(130,true)+coil(212,false)+
    '<g data-e="flux" opacity="0">'+ln('M180 180V244Q180 248 176 248H124Q120 248 120 244V166Q120 162 124 162H176Q180 162 180 166V180','sInfo','fx1','stroke-dasharray="6 6"')+ln('M180 180V244Q180 248 184 248H236Q240 248 240 244V166Q240 162 236 162H184Q180 162 180 166V180','sInfo','fx2','stroke-dasharray="6 6"')+'</g>'+
    // return springs
    ln('','mk','sp1')+ln('','mk','sp2')+
    '<g data-e="mov">'+box(174,70,12,78,1,'pt')+'<path d="M112 146H248V166H112Z" class="fe"/>'+lam(116,244,147,165)+box(112,60,136,11,1,'cu')+box(116,71,16,5,1,'fInk')+box(228,71,16,5,1,'fInk')+'</g>'+
    '<g data-e="arc" hidden>'+ln('','sInk','a1')+ln('','sInk','a2')+'</g>'+
    ln('M14 98.5H124V76H236V98.5H346','dots sGood','dM')+
    // coil circuit
    ln('M14 210H129M14 232H129','lead','cw')+'<g data-e="cut"><rect x="52" y="202" width="18" height="16" fill="var(--stage)"/>'+ln('M55 205 67 215M67 205 55 215','sDanger')+'</g>'+ln('M14 210H129','dots sInfo fine','dC')+ln('M129 232H14','dots sInfo fine','dC2')+
    tx(42,200,L('코일 24 V','Coil 24 V'),'info')+
    ln('M250 157H280M231 210H280','hair')+tx(284,161,L('철심','Core'),'sub start')+tx(284,214,L('코일 권선','Winding'),'sub start'));
   const st={gear:'D',brake:false,act:'mc',open:false,a:32};
   let r,pos=0,arc=0,fx=0,flux=0;
   const fM=flow(E.dM),fC=flow(E.dC,E.dC2);
   const k=ui.kpis(ctx.side,[{label:L('코일 전류','Coil current'),unit:'A'},{label:L('코일 전력','Coil power'),unit:'W'},{label:L('주접점 전류','Main current'),unit:'A'},{label:L('모터 전원','Motor power')}]);
   ui.slider(ctx.side,{label:L('모터로 보내는 전류','Current to the motor'),min:5,max:55,step:1,value:st.a,fmt:v=>v+' A',onInput:v=>{st.a=v;sync()}});
   const row1=ui.row(ctx.side,'plSegs'),row2=ui.row(ctx.side,'plSegs');
   ui.seg(row1,{label:L('기어','Gear'),value:'D',options:['N','D','R'],onChange:v=>{st.gear=v;sync()}});
   ui.seg(row1,{label:L('브레이크','Brake'),value:false,options:[{v:false,text:L('해제','Released')},{v:true,text:L('밟음','Pressed')}],onChange:v=>{st.brake=v;sync()}});
   ui.seg(row2,{label:L('제동 방식','Brake action'),value:'mc',options:[{v:'mc',text:L('접촉기 개방','Open contactor')},{v:'regen',text:L('회생 제동','Regen')}],onChange:v=>{st.act=v;sync()}});
   ui.seg(row2,{label:L('코일 배선','Coil wire'),value:false,options:[{v:false,text:L('정상','Intact')},{v:true,text:L('단선','Open')}],onChange:v=>{st.open=v;sync()}});
   const note=ui.insight(ctx.side,'','');
   function sync(){
    r=P.contactorHold({startOn:true,gear:st.gear,brakeOn:st.brake,brakeAction:st.act,coilOpen:st.open,driveA:st.a});
    const on=r.mainClosed;
    show(E.cut,st.open);
    ui.readout(...on?st.brake?[L('회생 제동이라 접점을 닫아 둔다','Regen is selected, so the contacts stay closed'),'info']:
      [L('코일 '+nf(r.coilA,3)+' A로 '+st.a+' A를 잇는다 · '+nf(r.gainRatio,0)+'배',nf(r.coilA,3)+' A in the coil switches '+st.a+' A · '+nf(r.gainRatio,0)+'×'),'good']:
     r.reason==='open'?[L('코일 선이 빠져 접점이 열렸다','The coil wire is open, so the contacts dropped out'),'danger']:
     r.reason==='brake'?[L('브레이크를 밟자 접점이 열렸다','Pressing the brake opened the contacts'),'warn']:
     [L('N에서는 코일이 꺼져 접점이 열린다','In N the coil is off and the contacts are open'),'warn']);
    k.set(0,nf(r.coilA,on?3:0));k.set(1,nf(r.coilW,0));k.set(2,on?st.a:0);k.set(3,on?L('연결','On'):L('차단','Cut'),on?'good':r.reason==='open'?'danger':'warn');
    const s={held:st.brake?[L('회생 제동에서는 왜 접점을 닫아 둘까?','Why do the contacts stay closed during regen?'),L('모터가 만든 전기를 컨트롤러로 돌려보내려면 접점이 닫혀 있어야 한다. 회생 제동에서는 브레이크를 밟아도 PLC가 코일을 끄지 않는다.','Energy from the motor can reach the controller only while the contacts are closed. With regen selected, the PLC keeps the coil energized when you brake.')]:
      [L('작은 코일이 어떻게 큰 전류를 이을까?','How can a small coil switch a large current?'),L('코일에 0.375 A가 흐르면 철심이 당겨지면서 구리 접점이 붙는다. PLC는 코일만 켜고 모터 전류는 접점이 맡는다.','A coil current of only 0.375 A pulls the core down, and the copper bridge riding on it closes the high-current path. The PLC drives the coil; the contacts carry the motor current.')],
     neutral:[L('중립에서는 왜 페달이 듣지 않을까?','Why does the pedal do nothing in neutral?'),L('N에서는 PLC가 코일을 켜지 않는다. 스프링이 접점을 벌려 두므로 페달을 밟아도 모터에 전류가 가지 않는다.','In N the PLC leaves the coil off. The spring holds the contacts open, so no current reaches the motor however far the pedal is pressed.')],
     brake:[L('브레이크를 밟으면 왜 접점부터 열까?','Why does braking open the contacts first?'),L('브레이크를 밟으면 PLC가 코일을 끄고 스프링이 접점을 벌린다. 컨트롤러가 오작동해도 모터 전류는 이 자리에서 끊긴다.','When you brake, the PLC de-energizes the coil and the spring opens the contacts. Motor current is interrupted here even if the controller misbehaves.')],
     open:[L('코일 선이 빠지면 모터는 계속 돌까?','Does the motor keep running if the coil wire breaks?'),L('아니다. 자력이 사라지면 스프링이 접점을 벌려 모터 전류를 끊는다.','No. The magnetic pull disappears and the spring opens the contacts, cutting the motor current. The contactor fails to the stopped state.')]};
    note.set(...s[r.reason]);
    ani.wake();
   }
   const zig=(x,y)=>{const n=8,h=(236-y)/n;let d='M'+x+' '+y.toFixed(1);for(let i=0;i<n;i++)d+='L'+(x+(i%2?-6:6))+' '+(y+h*(i+.5)).toFixed(1);return d+'L'+x+' 236'};
   const ani=ui.loop(dt=>{
    const goal=+r.mainClosed,was=pos;
    pos=ctx.still()?goal:clamp(pos+(goal?1:-1)*dt*5.5,0,1);
    const y=11*pos*pos*(3-2*pos),touch=y>10.6;
    if(was===1&&pos<1&&st.a>4)arc=.4;
    arc=Math.max(0,arc-dt);
    flux=ease(flux,r.coilActive?1:0,dt,.07);
    if(!ctx.still())fx=(fx-dt*34)%12;
    attr(E.mov,{transform:'translate(0 '+y.toFixed(2)+')'});
    attr(E.sp1,{d:zig(158,166+y)});attr(E.sp2,{d:zig(202,166+y)});
    E.flux.style.opacity=flux.toFixed(2);
    for(const n of [E.fx1,E.fx2])attr(n,{'stroke-dashoffset':fx.toFixed(1)});
    show(E.arc,arc>0&&!touch);
    if(arc>0&&!ctx.still()){
     const z=x=>{const top=76+y,j=()=>(Math.random()*7-3.5).toFixed(1);return 'M'+x+' '+top.toFixed(1)+'l'+j()+' '+((87-top)/2).toFixed(1)+'L'+x+' 87'};
     attr(E.a1,{d:z(124)});attr(E.a2,{d:z(236)});
    }
    const m1=fM(dt,touch&&goal?st.a:0),m2=fC(dt,r.coilA);
    return pos!==goal||arc>0||r.coilActive||flux>0||m1||m2;
   });
   sync();
   ui.clips(ctx.side,[{key:'drive_clip',cap:L('페달을 밟아 모터를 돌리는 모습','Driving the motor with the pedal')}]);
   ui.cta(ctx.side,()=>({recommendedSpecs:{brakeAction:st.act,brakeType:'switch'}}));
  }});

 // ---------- 5. Blocking diode ----------
 reg({id:'diode-protection',group:0,order:5,thumb:'Blocking diode module',view:'bat',
  tag:{ko:'보호 실험',en:'Protection'},
  title:{ko:'회생 충전이 막히는데도 왜 역전류 방지 다이오드를 달았을까?',en:'If a blocking diode stops regen charging, why fit one?'},
  sub:{ko:'역전류·역극성 보호 · 병렬 배터리 순환 전류 차단',en:'Reverse-current & polarity protection · Preventing pack circulation'},
  mount(ctx){
   const L=(k,e)=>ctx.ko?k:e,P=ctx.live.physics,p=SvgKit.uid('pl5_'),{ui}=ctx,PX=[76,186],BUS=46,RET=262;
   const pack=(x,n)=>'<g data-e="spin'+n+'">'+cutBatt(x-27,150,54,92,29)+'</g>'+tx(x+17,169,'R','sub','r'+n)+tx(x,194,'','mid','v'+n)+tx(x,209,'','sub','a'+n)+tx(x,280,L('배터리 ','Battery ')+n,'sub');
   // Diode symbol: arrow and bar point the one way current may leave the pack.
   const valve=(x,n)=>'<g data-e="gate'+n+'"><rect class="box" x="'+(x-19)+'" y="78" width="38" height="36" rx="6"/>'+ln('M'+x+' 114V78')+'<path data-e="tri'+n+'" d="M'+(x-9)+' 104H'+(x+9)+'L'+x+' 90Z"/>'+ln('M'+(x-9)+' 89H'+(x+9),'','leaf'+n,'style="stroke-width:2.4;stroke-linecap:butt"')+'</g>'+
     box(x-4,78,8,36,1,'cu','data-e="bar'+n+'"')+tx(x+25,100,'','start','vt'+n);
   const E=scene(ctx,p,L('배터리 두 개와 역전류 방지 다이오드, 모터측 전원선','Two batteries, their blocking diodes and the motor-side supply'),
    tx(28,25,L('배터리','Pack'),'num')+tx(103,25,'','num','diodeMode')+tx(182,25,'CTRL','num')+tx(255,25,L('모터','Motor'),'num')+tx(332,25,L('축 부하','Load'),'num')+
    [52,127,206,279].map((x,i)=>SvgKit.wire('M'+x+' 21h27','power','data-e="energy'+i+'"')).join('')+
    ln('M'+PX[0]+' 143V'+BUS+'H308V128M308 192V'+RET+'H'+PX[0]+'V247M'+PX[1]+' 143V'+BUS+'M'+PX[1]+' 247V'+RET)+
    '<circle cx="'+PX[1]+'" cy="'+BUS+'" r="3" class="fWire"/><circle cx="'+PX[1]+'" cy="'+RET+'" r="3" class="fWire"/>'+
    ln('M'+PX[0]+' 143V'+BUS+'H'+PX[1],'','up1')+ln('M'+PX[1]+' '+RET+'H'+PX[0]+'V247','','dn1')+ln('M'+PX[1]+' 143V'+BUS,'','up2')+ln('M'+PX[1]+' '+RET+'V247','','dn2')+ln('M'+PX[1]+' '+BUS+'H308V128','','upL')+ln('M308 192V'+RET+'H'+PX[1],'','dnL')+
    valve(PX[0],1)+valve(PX[1],2)+pack(PX[0],1)+pack(PX[1],2)+
    '<rect class="box" x="272" y="128" width="72" height="64" rx="8"/>'+tx(308,146,'','sub','ldN')+tx(308,166,'','mid','ldA')+tx(308,183,'','','ldS'));
   let sc='normal',on=true,r,f=[1,1],turn=0;
   const flows=[flow(E.up1,E.dn1),flow(E.up2,E.dn2),flow(E.upL,E.dnL)];
   const k=ui.kpis(ctx.side,[{label:L('컨트롤러 전압','At the controller'),unit:'V'},{label:L('배터리 간 전류','Between packs'),unit:'A'},{label:L('상태','State')}]);
   ui.seg(ctx.side,{label:L('상황','Situation'),value:sc,cols:2,options:[{v:'normal',text:L('정상 병렬','Matched packs')},{v:'mismatch',text:L('전압 불균형 48 V·44 V','Mismatch 48 V / 44 V')},{v:'reverse',text:L('역극성 접속','Reversed polarity')},{v:'regen',text:L('회생 제동','Regen braking')}],onChange:v=>{sc=v;sync()}});
   ui.seg(ctx.side,{label:L('역전류 방지 다이오드','Blocking diodes'),value:true,options:[{v:true,text:L('장착 (보호)','Installed')},{v:false,text:L('직결 (미장착)','Direct wire')}],onChange:v=>{on=v;sync();clip.set(shot())}});
   const cmp=ui.compare(ctx.side,L('같은 상황을 두 방식으로','The same situation, both ways'),[]);
   const note=ui.insight(ctx.side,'','');
   const shot=()=>[on?{key:'diode_on',cap:L('다이오드 모듈을 단 배선','Wired through the diode module')}:{key:'diode_off',cap:L('다이오드 없이 바로 이은 배선','Wired straight through, no diode')}];
   const words={
    normal:[[L('평소에 다이오드는 무슨 일을 할까?','What does the diode do in normal use?'),L('배터리로 들어오는 방향은 다이오드가 막는다. 평소에는 다이오드에서 약 0.4 V를 잃고 그만큼 열이 난다. 이 화면의 전압에는 배터리 내부저항의 강하를 넣지 않았다(1번 랩 참고).','It lets current leave its pack and blocks current coming back. In normal use it drops about 0.4 V, which is dissipated as heat. The voltage here leaves out the drop across the packs’ internal resistance (see lab 1).')],
     [L('다이오드를 빼면 더 좋을까?','Is it better without the diode?'),L('아니다. 0.4 V 손실은 사라지지만 두 배터리의 전압이 어긋나거나 극성이 바뀌어도 전류를 막지 못한다.','No. A direct wire saves the 0.4 V, but nothing blocks the current when the pack voltages drift apart or one pack is reversed.')]],
    mismatch:[[L('44 V 배터리는 왜 쉬고 있을까?','Why is the 44 V pack idle?'),L('44 V 쪽 다이오드에는 역전압이 걸려 전류가 흐르지 않는다. 48 V 배터리가 줄어 두 전압이 비슷해지면 다시 나눠 맡는다.','Its diode is reverse-biased, so it delivers no current. The 48 V pack supplies the load alone until the two voltages meet, and then they share it again.')],
     [L('48 V와 44 V 배터리를 바로 묶으면 어떻게 될까?','What if 48 V and 44 V are tied directly?'),L('48 V 쪽이 44 V 쪽으로 큰 전류를 밀어 넣는다. 내부저항이 작아 4 V 차이로도 16 A가 돌고 배터리가 뜨거워진다.','The 48 V pack pushes a large current into the 44 V pack. Internal resistance is so low that a 4 V difference is enough, and with no charger regulating it the batteries heat up.')]],
    reverse:[[L('배터리를 거꾸로 꽂으면 단락될까?','Will a reversed battery cause a short?'),L('아니다. 다이오드에 역전압이 걸려 배터리 2의 전류가 멈추고 배터리 1이 혼자 25 A를 낸다.','No. The diode on battery 2 is reverse-biased and blocks, so battery 1 carries the full 25 A.')],
     [L('552 A는 어디서 나올까?','Where does the current come from?'),L('두 배터리의 전압이 더해져 96 V가 배선과 내부저항 0.174 Ω에만 걸린다. 퓨즈나 배선이 버티지 못할 전류다.','The two pack voltages add, putting 96 V across only 0.174 Ω of wiring and internal resistance. That current is far beyond what the fuses and wires can carry.')]],
    regen:[[L('모터가 만든 전기는 왜 충전에 못 쓸까?','Why can’t regen energy charge the packs?'),L('회생 전류도 배터리로 들어가는 방향이라 다이오드가 막는다. 충전은 못 하지만 불균형과 역극성에서 배터리를 지킨다.','Regen current flows into the pack, the direction the diode blocks. Recharging is given up in exchange for protection against mismatched packs and reversed polarity.')],
     [L('직결하면 충전되는데 왜 다이오드를 달까?','If a direct wire allows charging, why use a diode?'),L('회생 전류가 들어가는 길로 역전류도 들어온다. 전압 불균형이나 역극성이 생겨도 막을 부품이 없다.','The path that admits regen current also admits reverse current. A mismatched or reversed pack then has nothing to stop it.')]]
   };
   const get=d=>P.diodeProtection({scenario:sc,diodeInstalled:d,loadA:25});
   function sync(){
    r=get(on);
    const short=r.diag==='short',regen=sc==='regen',back=r.diag==='backfeed';
    attr(E.r2,sc==='reverse'?{x:169,y:232}:{x:203,y:169});
    put(E.diodeMode,on?'−D1':L('직결','Link'));
    const blocked=regen&&on;
    tone(E.diodeMode,blocked?'warn':'');
    for(let i=0;i<4;i++){
     const idle=short||(blocked&&i===0),color=blocked?'warn':'good';
     attr(E['energy'+i],{stroke:idle?'var(--wire)':'var(--'+color+')',
      'marker-end':!idle&&!regen?SvgKit.arrow(p,color):'none',
      'marker-start':!idle&&regen?SvgKit.arrow(p,color):'none',
      'stroke-dasharray':idle?'3 4':blocked?'5 2':'none'});
    }
    f=regen?[0,0]:sc==='normal'?[1,1]:[1,0];
    [1,2].forEach((n,i)=>{
     show(E['gate'+n],on);show(E['bar'+n],!on);
     attr(E['leaf'+n],{class:f[i]?'sGood':'sWarn'});attr(E['tri'+n],{class:f[i]?'fGood':'fOff'});
     put(E['vt'+n],on?f[i]?L('통과','Flows'):L('막힘','Blocked'):L('직결','Direct'));tone(E['vt'+n],on?f[i]?'good':'warn':'');
     put(E['v'+n],(n===2&&sc==='mismatch'?44:48)+' V');
    });
    const a=[short?r.reverseA:r.pack1A,short?-r.reverseA:r.pack2A],amp=v=>minus(nf(v,Math.abs(v)>=100?0:1))+' A';
    put(E.a1,amp(a[0]));put(E.a2,amp(a[1]));
    const cls='dots '+(short||back?'sDanger':r.diag==='charging'?'sGood':'');
    for(const n of ['up1','dn1','up2','dn2'])E[n].setAttribute('class',cls);
    for(const n of ['upL','dnL'])E[n].setAttribute('class',back?'dots ':cls);
    put(E.ldN,regen?L('모터','Motor'):L('컨트롤러','Controller'));
    put(E.ldA,amp(short?0:Math.abs(r.packA)));
    put(E.ldS,regen?L('제동 중','Braking'):short?L('정지','Off'):L('공급 중','Powered'));tone(E.ldS,short?'danger':regen?'warn':'good');
    const loop=short?r.reverseA:r.circulatingA;
    k.set(0,nf(r.busV));
    k.set(1,nf(loop,loop>=100?0:1));k.set(2,!r.safe?L('위험','Unsafe'):r.tradeoff?L('충전 불가','No charge'):r.diag==='charging'?L('충전 중','Charging'):on?L('보호됨','Protected'):L('무방비','Exposed'),!r.safe?'danger':r.tradeoff||!on&&sc==='normal'?'warn':'good');
    const w=get(false),row={normal:[L('다이오드에서 잃는 전압','Voltage lost in the diode'),'0.4 V','good',L('손실도 보호도 없음','No loss, no protection'),'0 V','warn'],
     mismatch:[L('44 V 쪽으로 새지 않음','Nothing leaks to the 44 V pack'),'0 A','good',L('배터리 사이를 도는 전류','Circulating between packs'),nf(w.circulatingA)+' A','danger'],
     reverse:[L('배터리 1만 공급','Battery 1 supplies alone'),'0 A','good',L('배터리끼리 단락','Packs shorted together'),w.reverseA+' A','danger'],
     regen:[L('회생 전류 차단','Regen current blocked'),'0 A','warn',L('배터리로 충전','Charging the packs'),nf(-w.packA)+' A','good']}[sc];
    cmp.update([{label:L('장착','Installed'),desc:row[0],val:row[1],tone:row[2],active:on},{label:L('직결','Direct'),desc:row[3],val:row[4],tone:row[5],active:!on}]);
    note.set(...words[sc][on?0:1]);
    ui.readout(...{normal:[L('두 배터리가 '+nf(r.pack1A)+' A씩 나눠 보낸다','Each pack sends out '+nf(r.pack1A)+' A'),'good'],backfeedBlocked:[L('44 V 쪽 다이오드가 역류를 막았다','The 44 V side is shut, so nothing flows back'),'good'],
     backfeed:[L('배터리 사이를 '+nf(r.circulatingA)+' A가 헛돈다',nf(r.circulatingA)+' A circulates between the packs'),'danger'],reverseBlocked:[L('거꾸로 꽂은 배터리 2를 다이오드가 막았다','The diode is blocking the reversed battery 2'),'good'],
     short:[L('배터리끼리 단락되어 '+r.reverseA+' A가 흐른다','The packs are shorted and '+r.reverseA+' A flows'),'danger'],regenBlocked:[L('모터가 만든 전기도 막혀 충전되지 않는다','The motor’s energy is blocked too, so no charging'),'warn'],
     charging:[L('모터가 만든 '+nf(-r.packA)+' A가 배터리로 돌아온다',nf(-r.packA)+' A from the motor returns to the packs'),'good']}[r.diag]);
    ani.wake();
   }
   const ani=ui.loop(dt=>{
    const t2=sc==='reverse'?180:0,short=r.diag==='short';
    turn=ctx.still()?t2:ease(turn,t2,dt,.1);
    attr(E.spin2,{transform:'rotate('+turn.toFixed(1)+' '+PX[1]+' 196)'});
    const m=[short?60:r.pack1A,short?-60:r.pack2A,short?0:r.packA].map((v,i)=>flows[i](dt,v));
    return turn!==t2||m.some(Boolean);
   });
   const clip=ui.clips(ctx.side,shot());
   sync();
   ui.cta(ctx.side,()=>({recommendedSpecs:{batteryV:48,diodeInstalled:on}}));
  }});

 // ---------- 6. BLDC motor and Hall sensors ----------
 reg({id:'bldc-hall',group:1,order:6,thumb:'Brushless DC motor',view:'drive',
  tag:{ko:'내부 구조',en:'Cutaway'},
  title:{ko:'배터리는 + − 뿐인데 모터는 왜 U·V·W일까?',en:'A battery has + and −. Why does the motor have U, V, W?'},
  sub:{ko:'3상 BLDC 모터 · 홀 센서 위치 감지와 정류',en:'3-phase BLDC motor · Hall sensing and commutation'},
  mount(ctx){
   const L=(k,e)=>ctx.ko?k:e,P=ctx.live.physics,p=SvgKit.uid('pl6_'),{ui}=ctx,cx=104,cy=122,SLOW=250;
   const pol=(r,deg)=>[(cx+r*Math.cos((deg-90)*Math.PI/180)).toFixed(1),(cy+r*Math.sin((deg-90)*Math.PI/180)).toFixed(1)];
   const ring=(r1,r2,a,b)=>'M'+pol(r2,a)+'A'+r2+' '+r2+' 0 0 1 '+pol(r2,b)+'L'+pol(r1,b)+'A'+r1+' '+r1+' 0 0 0 '+pol(r1,a)+'Z';
   let teeth='',mags='',halls='';
   for(let i=0;i<6;i++){
    const a=i*60,n='UVW'[i%3];
    teeth+='<g transform="rotate('+a+' '+cx+' '+cy+')"><path d="M'+(cx-7)+' '+(cy-77)+'V'+(cy-55)+'Q'+(cx-14)+' '+(cy-55)+' '+(cx-17)+' '+(cy-53)+'L'+(cx-14)+' '+(cy-48.5)+'Q'+cx+' '+(cy-52.5)+' '+(cx+14)+' '+(cy-48.5)+'L'+(cx+17)+' '+(cy-53)+'Q'+(cx+14)+' '+(cy-55)+' '+(cx+7)+' '+(cy-55)+'V'+(cy-77)+'Z" class="fe"/>'+
     '<g data-e="c'+i+'" class="coil"><rect x="'+(cx-15)+'" y="'+(cy-74)+'" width="30" height="17" rx="1"/><path d="M'+[-12,-9,9,12].map(o=>(cx+o)+' '+(cy-74)+'v17').join('M')+'"/></g></g>'+
     '<text x="'+pol(65,a)[0]+'" y="'+(+pol(65,a)[1]+4.3)+'" class="num coilT" data-e="cl'+i+'">'+n+'</text>';
   }
   for(let i=0;i<4;i++)mags+='<path d="'+ring(26,44,i*90-43,i*90+43)+'" class="'+(i%2?'mS':'mN')+'"/>'+tx(pol(35,i*90)[0],(+pol(35,i*90)[1]+4.3).toFixed(1),i%2?'S':'N','num'+(i%2?'':' onN')).replace('<text','<text transform="rotate('+i*90+' '+pol(35,i*90)+')"');
   ['A','B','C'].forEach((n,i)=>{const [x,y]=pol(62,-30+60*i);halls+='<rect data-e="h'+i+'" class="hall" x="'+(x-6)+'" y="'+(y-5)+'" width="12" height="10" rx="2" transform="rotate('+(-30+60*i)+' '+x+' '+y+')"/>'});
   const X0=228,X1=332,rowsY=[34,60,86,124,150,176],xe=d=>X0+(X1-X0)*d/720;
   const E=scene(ctx,p,L('BLDC 모터 단면과 홀 센서, 3상 통전 파형','BLDC motor cross-section with Hall sensors and phase waveforms'),
    ln('M65 27Q104 8 143 27','evWire power sGood','torque')+
    tx(104,13,'','num','torqueLabel')+
    dot(cx,cy,90,'hs')+dot(cx,cy,85,'fe')+dot(cx,cy,76,'fWell')+dot(cx,cy,80.5,'hair','fill="none"')+teeth+
    '<g data-e="rot">'+mags+dot(cx,cy,25,'fe')+dot(cx,cy,9,'pt')+box(cx-2.5,cy-11,5,5,0,'fInk')+'</g>'+halls+
    '<g data-e="vec">'+ln('M'+cx+' '+cy+'V'+(cy-41),'sGood',null,'style="stroke-width:1.8"')+'<path d="M'+(cx-7)+' '+(cy-37)+'L'+cx+' '+(cy-49)+'L'+(cx+7)+' '+(cy-37)+'Z" class="fGood"/></g>'+
    ['A','B','C'].map((n,i)=>{const [x,y]=pol(80,-30+60*i);return tx(x,+y+4,n,'num')}).join('')+
    tx(104,277,'','num','mechanical')+
    tx(104,238,L('화살표: 코일이 당기는 방향','Arrow: pull of the coils'),'sub')+tx(104,256,'','sub','slow')+
    '<rect class="scope" x="206" y="14" width="142" height="180" rx="6"/>'+
    rowsY.map((y,i)=>tx(218,y+3,'ABCUVW'[i],'num'+(i<3?'':' sub'))+ln('M'+X0+' '+(i<3?y+8:y)+'H'+X1,'tick')+ln('',i<3?'sInfo':'sGood','w'+i,'style="stroke-width:1.6"')+tx(341,y+4,'','num','b'+i)).join('')+
    ln('M'+X0+' 105H'+X1,'axis','','stroke-dasharray="2 4"')+ln('','sInk','cur','stroke-width="1.4"')+
    tx(206,216,L('홀 코드','Hall code'),'sub start')+tx(348,218,'','big end info','code')+tx(206,240,L('흐르는 상','Active pair'),'sub start')+tx(348,242,'','mid end good','pair')+tx(206,264,L('전기각','Electrical'),'sub start')+tx(348,265,'','mid end','deg'));
   attr(E.cur,{d:'M0 20V188'});
   let rpm=1500,mode=ctx.still()?'step':'auto',fault='none',mech=15,goal=15,jit=0,vec=null,sec=-1;
   const k=ui.kpis(ctx.side,[{label:L('회전수','Speed'),unit:'RPM'},{label:L('전기 주파수','Elec. freq.'),unit:'Hz'},{label:L('홀 신호 전환','Hall edges'),unit:L('회/초','/s')}]);
   ui.slider(ctx.side,{label:L('목표 회전수','Target speed'),min:300,max:5000,step:100,value:rpm,fmt:v=>kilo(v)+' RPM',onInput:v=>{rpm=v;sync()},actionBtn:{text:L('한 칸 돌리기','Step 30°'),onClick:()=>{if(mode==='auto')setMode('step');goal+=30*(dir()||1);say();ani.wake()}}});
   const ms=ui.seg(ctx.side,{label:L('회전 방식','Rotation'),value:mode,options:[{v:'auto',text:L('연속 회전','Continuous')},{v:'step',text:L('일시정지 · 단계별','Pause / step')}],onChange:v=>setMode(v)});
   let segOk,segErr;
   const setFault=v=>{
    fault=v;
    segOk.set(v);segErr.set(v);
    if(mode==='step')goal=Math.round((mech-15)/30)*30+15;
    sync();
   };
   segOk=ui.seg(ctx.side,{label:L('정상 구동','Normal drive'),value:fault,cols:2,options:[{v:'none',text:L('정회전 (정상)','Forward (normal)')},{v:'reverse',text:L('역회전 (2상+홀)','Reverse (phase+Hall)')}],onChange:setFault});
   segErr=ui.seg(ctx.side,{label:L('배선 오류','Wiring faults'),value:fault,cols:3,options:[{v:'open',text:L('1상 단선','Open phase')},{v:'swap',text:L('상선 2상 바뀜','2 phases swapped')},{v:'hall',text:L('홀 순서 오류','Hall order')}],onChange:setFault});
   const note=ui.insight(ctx.side,'','');
   const q=(deg,f=fault)=>P.bldcHall({mechDeg:deg,rpm,fault:f});
   const dir=()=>q(mech).speedMult;
   function setMode(v){mode=v;ms.set(v);if(v==='step')goal=Math.round((mech-15)/30)*30+15;sync()}
   const text={
    none:[L('직류로 어떻게 축을 돌릴까?','How can DC turn a shaft?'),L('컨트롤러는 배터리의 직류를 U·V·W 중 두 선에 차례로 흘린다. 홀 센서 3개가 자석 위치를 알려 주므로 코일의 자력이 늘 회전자보다 한발 앞서 끌어당긴다.','The controller feeds the battery’s DC to two of U, V and W at a time, in sequence. Three Hall sensors report where the magnet poles are, so the pull of the coils stays just ahead of the rotor.')],
    open:[L('한 선만 빠져도 돌 수 있을까?','Can it run with one wire missing?'),L('없다. 한 선이 끊어지면 여섯 단계 중 네 단계에서 전류가 끊기므로 시뮬레이터가 구동을 막는다.','No. With U, V or W open, four of the six steps have no current path. The simulator detects this and holds the drive off.')],
    swap:[L('상선 두 가닥만 바꾸면 거꾸로 돌까?','Does swapping only two phase wires reverse it?'),L('아니다. 홀 센서(A·B·C)는 정상인데 상선 U·V만 바뀌면 코일 자력 방향이 홀 신호와 어긋난다. 결과는 홀 순서 오류와 같이 제자리 진동·과열이지만 원인이 상선 쪽에 있다. 역회전하려면 대응 홀 두 선도 함께 바꿔야 한다.','No. Even though the Hall sensors (A, B, C) are normal, swapping only U and V misaligns the stator field with the Hall readings. It vibrates and overheats just like a Hall-order fault, but the fault is on the phase side. Swap the matching Hall pair as well to reverse cleanly.')],
    hall:[L('상선은 정상인데 홀 순서만 섞이면 어떻게 될까?','What happens when phases are fine but Hall order is mixed?'),L('모터 상선(U·V·W)은 정상이라도 홀 센서(A·B) 순서가 바뀌면 컨트롤러가 회전자 위치를 잘못 읽어 엉뚱한 코일을 켠다. 역시 정류가 깨져 제자리에서 떨며 과열 위험이 생긴다.','Even with U, V, W wired correctly, mixed Hall wires (A and B) make the controller misread rotor position and fire the wrong coils — breaking commutation into rapid vibration and overheating.')],
    reverse:[L('배선만으로 회전 방향을 바꿀 수 있을까?','Can wiring alone reverse the motor?'),L('가능하다. 상선 두 가닥(U·V)을 바꿀 때 대응하는 홀 센서 두 선도 함께 바꾸면 정류 위상이 다시 맞아 경고 없이 반대 방향으로 매끄럽게 회전한다. 실제 주행에서는 컨트롤러의 후진(R) 입력으로 방향을 바꾼다.','Yes. Swapping two phase wires (U and V) together with the matching Hall sensor pair restores commutation in the opposite direction for smooth reverse rotation. In normal driving, the controller’s R input handles reverse.')]
   };
   function sync(){
    const r=q(mech);
    // traces over one mechanical turn, 720 electrical degrees
    for(let i=0;i<6;i++){
     let d='',y=null;
     for(let s=0;s<12;s++){
      const w=q(s*30+15),v=i<3?w.hall[i]*16-8:w.phases[i-3]*8,ny=rowsY[i]-v;
      d+=(d?(ny!==y?'V'+ny:''):'M'+X0+' '+ny)+'H'+xe((s+1)*60).toFixed(1);
      y=ny;
     }
     attr(E['w'+i],{d});
     E['w'+i].setAttribute('class',i<3?fault==='hall'?'sWarn':'sInfo':fault==='open'?'sDanger':fault==='swap'||fault==='hall'?'sWarn':'sGood');
    }
    put(E.slow,mode==='auto'?L('화면 속도는 실제의 1/'+SLOW,'Shown at 1/'+SLOW+' speed'):L('한 칸 = 30° · 한 바퀴 12칸','One step = 30° · 12 per turn'));
    const real=rpm*r.speedMult,ok=fault==='none'||fault==='reverse';
    show(E.torque,ok);
    attr(E.torque,{'marker-start':real<0?SvgKit.arrow(p):'none','marker-end':real>0?SvgKit.arrow(p):'none'});
    put(E.torqueLabel,ok?(real>0?'τ  ↻':'τ  ↺'):fault==='open'?'τ = 0':'τ  ±');
    k.set(0,kilo(real),ok?'good':'danger');
    k.set(1,nf(real?Math.abs(r.elecHz):0));k.set(2,kilo(real?r.elecHz*6:0));
    note.set(...text[fault]);
    say();
    sec=-1;
    ani.wake();
   }
   function say(){
    const w=q(mode==='step'?goal:mech),pair='UVW'[w.phases.indexOf(1)]+' → '+'UVW'[w.phases.indexOf(-1)];
    ui.readout(...{open:[L('한 상이 끊겨 모터가 돌지 않는다','One phase is open, so the motor will not turn'),'danger'],
     swap:[L('상선 U·V만 바뀌어 정류가 어긋나 제자리에서 떨며 과열 위험이 있다','Only U and V are swapped — commutation breaks, causing vibration and overheating'),'danger'],
     hall:[L('홀 센서 순서가 섞여 정류가 어긋나 제자리에서 떨며 과열 위험이 있다','Hall wire order is mixed — commutation breaks, causing vibration and overheating'),'danger']}[fault]||(mode==='step'?
     [L((fault==='reverse'?'역회전 · ':'')+'홀 코드 '+w.bits+' · 전류는 '+pair,(fault==='reverse'?'Reverse · ':'')+'Hall code '+w.bits+' · Current '+pair),'info']:
     fault==='reverse'?[L('\u2212'+kilo(rpm)+' RPM · 상선과 대응 홀 선을 함께 바꿔 반대로 정상 회전한다','\u2212'+kilo(rpm)+' RPM · Phase and matching Hall pair swapped — smooth reverse'),'good']:
     [L(kilo(rpm)+' RPM · 1초에 홀 신호를 '+kilo(w.elecHz*6)+'번 읽는다',kilo(rpm)+' RPM · '+kilo(w.elecHz*6)+' Hall edges read each second'),'good']));
   }
   const ani=ui.loop(dt=>{
    const mult=dir(),was=mech;
    if(mode==='auto')mech+=ctx.still()?0:mult*rpm*6/SLOW*dt;
    else{const g=goal;mech=ctx.still()?g:ease(mech,g,dt,.09)}
    const w=q(mech);
    jit=w.jitter&&mode==='auto'&&!ctx.still()?(jit+dt*1)%60:0;
    const shake=w.jitter&&mode==='auto'&&!ctx.still()?5*Math.sin(jit*38)+3*Math.sin(jit*61):0;
    // The rotor's N pole trails the coil field by 60 to 120 electrical degrees.
    const north=(mech*2-150)/2;
    attr(E.rot,{transform:'rotate('+((north+shake)%360).toFixed(2)+' '+cx+' '+cy+')'});
    const live=w.phases.some(Boolean),target=live?Math.atan2(w.phases[1]*Math.sin(2*Math.PI/3)+w.phases[2]*Math.sin(4*Math.PI/3),w.phases[0]+w.phases[1]*Math.cos(2*Math.PI/3)+w.phases[2]*Math.cos(4*Math.PI/3))*90/Math.PI:null;
    show(E.vec,live);
    if(live){
     // Two pole pairs pull at once: draw the one nearest the last arrow.
     let a=target;
     if(vec!==null)a=target+180*Math.round((vec-target)/180);
     vec=mode==='step'||ctx.still()||vec===null?a:ease(vec,a,dt,.045);
     attr(E.vec,{transform:'rotate('+vec.toFixed(1)+' '+cx+' '+cy+')'});
    }
    const e=((mech*2)%720+720)%720;
    attr(E.cur,{transform:'translate('+xe(e).toFixed(1)+' 0)'});
    put(E.mechanical,L('기계각 ','Mechanical ')+Math.floor((mech%360+360)%360)+'°');
    put(E.deg,Math.floor(w.elecDeg)+'°');
    const key=w.sector+fault;
    if(sec!==key){
     sec=key;
     w.hall.forEach((h,i)=>{E['h'+i].dataset.on=h;put(E['b'+i],String(h))});
     w.phases.forEach((v,i)=>{put(E['b'+(i+3)],v>0?'+':v<0?'\u2212':'0');for(const j of [i,i+3]){E['c'+j].dataset.v=E['cl'+j].dataset.v=v;put(E['cl'+j],'UVW'[i]+(v>0?'+':v<0?'−':''))}});
     put(E.code,w.bits);
     const from='UVW'[w.phases.indexOf(1)],to='UVW'[w.phases.indexOf(-1)];
     put(E.pair,live?from+' → '+to:L('없음','None'));
    }
    return mode==='auto'?!ctx.still()&&(mult!==0||w.jitter):mech!==goal||mech!==was;
   });
   sync();
   ui.clips(ctx.side,[{key:'load_none',cap:L('축만 있는 상태의 회전','Bare shaft turning')},{key:'hall_wiring_clip',cap:L('상선·홀 배선과 역회전','Phase · Hall wiring & reverse')}]);
   ui.cta(ctx.side,()=>({recommendedSpecs:{shaftLoad:'none'}}));
  }});

 // ---------- 7. PWM and the 3-phase inverter ----------
 reg({id:'pwm-inverter',group:1,order:7,thumb:'Motor controller',view:'drive',
  tag:{ko:'파형 실험',en:'Waveform Lab'},
  title:{ko:'배터리 전압은 그대로인데 인버터는 속도를 어떻게 바꿀까?',en:'The voltage is fixed. How does the inverter change speed?'},
  sub:{ko:'PWM 듀티비 · 3상 인버터 스위칭',en:'PWM duty cycle · 3-phase inverter switching'},
  mount(ctx){
   const L=(k,e)=>ctx.ko?k:e,P=ctx.live.physics,p=SvgKit.uid('pl7_'),{ui}=ctx;
   const lx=[82,134,186],oy=[68,84,100],X0=44,X1=348,W=250; // scope window in microseconds
   const tr=(i,up)=>{const x=lx[i],y=up?38:104;return '<g data-e="q'+(up?'u':'d')+i+'" class="fet"><rect x="'+(x-15)+'" y="'+y+'" width="30" height="26" rx="5"/><path d="M'+(x-8)+' '+(y+7)+'V'+(y+19)+'M'+(x-3)+' '+(y+6)+'V'+(y+20)+'M'+(x-3)+' '+(y+8)+'H'+(x+7)+'M'+(x-3)+' '+(y+18)+'H'+(x+7)+'"/></g>'};
   const legs=[0,1,2].map(i=>ln('M'+lx[i]+' 22V38M'+lx[i]+' 64V104M'+lx[i]+' 130V146')).join('');
   const outs=[0,1,2].map(i=>ln('M'+lx[i]+' '+oy[i]+'H'+(i===1?262:266),'',null,'stroke="var(--stage)" stroke-width="6"')+ln('M'+lx[i]+' '+oy[i]+'H'+(i===1?262:266),'lead','o'+i)+'<circle cx="'+lx[i]+'" cy="'+oy[i]+'" r="3" class="fInk"/>').join('');
   const E=scene(ctx,p,L('3상 인버터 회로와 PWM 전압·전류 파형','3-phase inverter bridge with PWM voltage and current waveforms'),
    SvgKit.wire('M30 60V22H186M30 108V146H186')+lx.slice(0,2).map(x=>SvgKit.junction(x,22)+SvgKit.junction(x,146)).join('')+batt(15,60,30,48)+tx(30,88.5,'48 V','num')+legs+outs+[0,1,2].map(i=>tr(i,1)+tr(i,0)).join('')+
    motor(304,84,42)+tx(180,15,'','num','switchState')+
    ln('','evWire power sGood','arrows','marker-end="'+SvgKit.arrow(p)+'"')+
    ['U','V','W'].map((n,i)=>tx(232,oy[i]-3.5,n,'num sub')).join('')+
    ln('','dots sGood fine','path')+
    '<rect class="scope" x="'+X0+'" y="166" width="'+(X1-X0)+'" height="50" rx="4"/><rect x="'+X0+'" y="166" width="'+(X1-X0)+'" height="50" fill="url(#'+p+'Grid)"/><path data-e="fill" fill="var(--good-bg)" stroke="none"/>'+ln('','sGood','volt','style="stroke-width:1.6"')+ln('','sInfo','avg','style="stroke-width:1.6;stroke-dasharray:5 4"')+
    '<rect class="scope" x="'+X0+'" y="222" width="'+(X1-X0)+'" height="42" rx="4"/><rect x="'+X0+'" y="222" width="'+(X1-X0)+'" height="42" fill="url(#'+p+'Grid)"/>'+ln('','sWarn','amp','style="stroke-width:1.6"')+
    '<circle data-e="sample" r="4" class="fWarn"/>'+
    ln('M0 166V264','sInk','cur','stroke-width="1.2" opacity=".7"')+
    tx(40,176,'48 V','end sub')+tx(40,215,'0','end sub')+tx(40,247,L('전류','Amps'),'end warn')+tx(X0,161,L('평균 전압','Average voltage'),'info start')+tx(X0,280,'0','sub start')+tx(X1,280,W+' µs','sub end')+tx(196,280,'','sub','per'));
   const combos=[[0,1],[0,2],[1,2],[1,0],[2,0],[2,1]];
   let duty=50,freq=16,r,cur=0,step=0,acc=0,ang=0,w=0,was='';
   const fl=flow(E.path);
   const k=ui.kpis(ctx.side,[{label:L('평균 전압','Average'),unit:'V'},{label:L('예상 회전수','Speed est.'),unit:'RPM'},{label:L('ON 시간','ON time'),unit:'µs'},{label:L('전류 출렁임','Ripple'),unit:'A'}]);
   ui.slider(ctx.side,{label:L('듀티비 (켜진 시간의 비율)','Duty cycle (share of time ON)'),min:0,max:100,step:1,value:duty,fmt:v=>v+'%',onInput:v=>{duty=v;sync()}});
   ui.slider(ctx.side,{label:L('스위칭 주파수','Switching frequency'),min:4,max:20,step:1,value:freq,fmt:v=>v+' kHz',onInput:v=>{freq=v;sync()}});
   let paused=ctx.still();
   const pauseText=()=>paused?L('재생','Play'):L('멈춤','Pause');
   const cursor=ui.slider(ctx.side,{label:L('파형 커서','Cursor'),min:0,max:W,step:.1,value:0,fmt:v=>nf(v,1)+' µs',
    onInput:v=>{cur=v;paused=true;put(cursor.btn,pauseText());ani.wake()},
    actionBtn:{text:pauseText(),onClick:()=>{paused=!paused;put(cursor.btn,pauseText());ani.wake()}}});
   cursor.out.setAttribute('aria-live','off');
   const probe=make(ctx.side,'div','evProbe');
   make(ctx.side,'div','evCaption',L('교육용 모델 · 전류 리플은 삼각파로 근사합니다.','Teaching model · triangular current ripple.'));
   const cmp=ui.compare(ctx.side,L('주파수에 따른 차이','What the frequency changes'),[]);
   const note=ui.insight(ctx.side,'','');
   const sx=u=>X0+(X1-X0)*u/W,vy=v=>210-38*v/48,ay=a=>259-32*a/30;
   function sync(){
    const load=duty?6+24*duty/100:0;
    r=P.pwmInverter({batteryV:48,dutyPct:duty,freqKhz:freq,loadA:load});
    let v='',a='',f='';
    const lo=load-r.rippleA/2,hi=load+r.rippleA/2;
    if(duty===0||duty===100){v='M'+X0+' '+vy(duty?48:0)+'H'+X1;a='M'+X0+' '+ay(load).toFixed(1)+'H'+X1;f=duty?'M'+X0+' 172H'+X1+'V210H'+X0+'Z':''}
    else for(let u=0;u<W;u+=r.periodUs){
     const x=sx(u),m=Math.min(X1,sx(u+r.onUs)),e=Math.min(X1,sx(u+r.periodUs));
     v+=(v?'L':'M')+x.toFixed(1)+' '+vy(0)+'V'+vy(48)+'H'+m.toFixed(1)+(sx(u+r.onUs)<=X1?'V'+vy(0)+'H'+e.toFixed(1):'');
     f+='M'+x.toFixed(1)+' '+vy(0)+'V'+vy(48)+'H'+m.toFixed(1)+'V'+vy(0)+'Z';
     const mid=lo+(hi-lo)*Math.min(1,(W-u)/r.onUs),end=hi-(hi-lo)*Math.min(1,Math.max(0,(W-u-r.onUs)/(r.periodUs-r.onUs)));
     a+=(a?'L':'M')+x.toFixed(1)+' '+ay(lo).toFixed(1)+'L'+m.toFixed(1)+' '+ay(mid).toFixed(1)+(sx(u+r.onUs)<X1?'L'+e.toFixed(1)+' '+ay(end).toFixed(1):'');
    }
    attr(E.volt,{d:v});attr(E.fill,{d:f});attr(E.amp,{d:a});
    const y=vy(r.avgV);
    attr(E.avg,{d:'M'+X0+' '+y.toFixed(1)+'H'+X1});
    put(E.per,L('한 주기 ','Period ')+nf(r.periodUs,r.periodUs<100?1:0)+' µs');
    k.set(0,nf(r.avgV),duty?'good':'');k.set(1,kilo(r.estRpm));k.set(2,nf(r.onUs));k.set(3,nf(r.rippleA));
    const row=(kHz,active)=>{const q=P.pwmInverter({batteryV:48,dutyPct:duty,freqKhz:kHz,loadA:load});return {label:kHz+' kHz',desc:L('전류 출렁임 '+nf(q.rippleA)+' A','Ripple '+nf(q.rippleA)+' A'),val:L('손실 '+nf(q.swLossW,2)+' W',nf(q.swLossW,2)+' W lost'),active,tone:'info'}};
    cmp.update([...new Set([4,freq,20])].map(x=>row(x,x===freq)));
    if(duty===0)note.set(L('듀티비가 0%면 왜 돌지 않을까?','Why does it stop at 0% duty?'),L('듀티비 0%에서는 모터에 걸리는 평균 전압이 0 V다. 페달을 놓았을 때와 같다.','At 0% duty the average voltage on the motor is 0 V, the same as with the pedal released.'));
    else if(duty===100)note.set(L('100%보다 더 빨리 돌릴 수 있을까?','Can it go faster than 100%?'),L('없다. 끄는 시간이 없으니 평균 전압은 48 V가 끝이고 더 빨리 돌리려면 배터리 전압이 높아야 한다.','No. With no off time, the average voltage tops out at 48 V. Going faster would take a higher battery voltage.'));
    else note.set(L('켜고 끄기만 하는데 어떻게 속도가 바뀔까?','How can on/off switching change the speed?'),L('스위치는 48 V를 완전히 켜거나 끄기만 한다. 1초에 수천 번 반복하면 모터 코일이 전류를 고르게 이어 주고 속도는 평균 전압을 따라간다.','The switches are only ever fully on or fully off. When this repeats thousands of times a second, the windings smooth the current and the motor follows the average voltage.'));
    ui.readout(...duty===0?[L('스위치가 모두 꺼져 모터가 멈춘다','All switches are off, so the motor stops'),'']:
     duty===100?[L('계속 켜 두어 48 V가 그대로 걸린다','Always on, so the full 48 V reaches the motor'),'good']:
     r.rippleA>6?[L(freq+' kHz에서는 전류가 '+nf(r.rippleA)+' A나 출렁인다','At '+freq+' kHz the current ripples by '+nf(r.rippleA)+' A'),'warn']:
     [L('주기의 '+duty+'%만 켜서 평균 '+nf(r.avgV)+' V를 만든다','On for '+duty+'% of each period, averaging '+nf(r.avgV)+' V'),'good']);
    was='';
    ani.wake();
   }
   const ani=ui.loop(dt=>{
    const calm=paused;
    if(!calm&&duty){
     cur=(cur+dt*62.5)%W;
     acc+=dt*(.25+duty/100*1.4);
     if(acc>1){acc=0;step=(step+1)%6}
    }
    w=ease(w,r.estRpm/5000*260,dt,.35);
    ang=(ang+(calm||ctx.still()?0:w*dt))%360;
    attr(E.rot,{transform:'rotate('+ang.toFixed(1)+' 304 84)'});
    attr(E.cur,{transform:'translate('+sx(cur).toFixed(1)+' 0)'});
    const on=duty>0&&(duty===100||cur%r.periodUs<r.onUs),[a,b]=combos[step],key=step+'/'+on+duty;
    if(!paused&&Math.abs(+cursor.input.value-cur)>=.1)cursor.set(cur.toFixed(1));
    const t=cur%r.periodUs;
    const fraction=(duty===0||duty===100) ? .5 : on ? t/r.onUs : 1-(t-r.onUs)/(r.periodUs-r.onUs);
    const amps=duty?6+24*duty/100+r.rippleA*(fraction-.5):0;
    attr(E.sample,{cx:sx(cur).toFixed(1),cy:ay(amps).toFixed(1)});
    put(probe,(on?'48':'0')+' V  ·  '+nf(amps,2)+' A  ·  ΔI '+nf(r.rippleA,2)+' A');
    if(was!==key){
     was=key;
     put(E.switchState,duty?('UVW'[a]+' → '+'UVW'[b]+'   /   '+(on?'PWM ON':L('OFF · 환류','OFF · freewheel'))):'OFF · 0 A');
     attr(E.arrows,{d:duty?'M201 '+oy[a]+'h17M218 '+oy[b]+'h-17':''});
     for(let i=0;i<3;i++){
      E['qu'+i].dataset.on=+(duty>0&&i===a&&on);
      E['qd'+i].dataset.on=duty>0&&i===b?1:duty>0&&i===a&&!on?2:0;
      E['o'+i].setAttribute('class','lead'+(duty>0&&(i===a||i===b)?' sGood':''));
     }
     // ON: battery to upper switch, winding, lower switch. OFF: the current circles through the lower side.
     const end=i=>i===1?262:266;
     attr(E.path,{d:(on?'M30 60V22H'+lx[a]+'V'+oy[a]:'M'+lx[b]+' 146H'+lx[a]+'V'+oy[a])+'H'+end(a)+'M'+end(b)+' '+oy[b]+'H'+lx[b]+'V146'+(on?'H30V108':'')});
    }
    const m1=fl(paused?0:dt,duty?4+duty/5:0);
    if(paused||!duty)show(E.path,!!duty);
    return !calm&&(duty>0||(!ctx.still()&&(w>1||m1)));
   });
   sync();
   ui.clips(ctx.side,[{key:'drive_clip',cap:L('페달을 밟았다 놓을 때의 모터 회전','The motor as the pedal is pressed and released')}]);
   ui.cta(ctx.side,()=>({recommendedSpecs:{throttleCurve:'linear'}}));
  }});

 // ---------- 8. Throttle pedal ----------
 reg({id:'throttle-lock',group:1,order:8,thumb:'Accelerator pedal',view:'drive',
  tag:{ko:'곡선 실험',en:'Curve Lab'},
  title:{ko:'가속 페달을 안 밟았는데 왜 전압이 0 V가 아닐까?',en:"Why isn't the throttle pedal at 0 V when released?"},
  sub:{ko:'스로틀 홀 센서 원리 · 단선·합선 구분과 응답 곡선',en:'Hall pedal sensing · 0.8–4.2 V fault bands & response curves'},
  mount(ctx){
   const L=(k,e)=>ctx.ko?k:e,P=ctx.live.physics,p=SvgKit.uid('pl8_'),{ui}=ctx;
   const X0=44,X1=346,Y0=252,Y1=152,vx=v=>X0+(X1-X0)*v/5,ry=n=>Y0-(Y0-Y1-6)*n/5000,sv=x=>.8+.034*x;
   const names={eco:L('에코','Eco'),linear:L('선형','Linear'),sport:L('스포츠','Sport')};
   let ribs='';
   for(let i=0;i<9;i++)ribs+='M'+(48+i*11)+' 208v-4';
   const zone=(a,b,c,o,e)=>'<rect'+(e?' data-e="'+e+'"':'')+' x="'+vx(a).toFixed(1)+'" y="'+Y1+'" width="'+(vx(b)-vx(a)).toFixed(1)+'" height="'+(Y0-Y1)+'" fill="var(--'+c+')" opacity="'+o+'"/>';
   const E=scene(ctx,p,L('페달 축의 자석과 홀 센서, 센서 전압에 따른 목표 회전수','Pedal magnet and Hall sensor, with target speed against sensor voltage'),
    // pedal, drawn facing left so its pivot sits next to the sensor
    '<g transform="translate(150 98) scale(-1 1) translate(-34 -221)">'+box(46,234,108,6,1,'fe')+'<g data-e="spr"></g><g data-e="ped"><path d="M32 226V212L40 208H143L147 211V216L143 219H56L40 230Z" class="pt"/>'+ln(ribs)+'</g></g>'+
    dot(150,98,18,'hs')+
    // two-pole magnet on the shaft; its field turns with it
    '<g data-e="mag">'+ln('M150 85C163 76 178 84 178 98S163 120 150 111M150 85C137 76 122 84 122 98S137 120 150 111M150 85C168 68 186 80 186 98S168 128 150 111','dash hair')+box(144,82,12,16,0,'mN')+box(144,98,12,16,0,'mS')+tx(150,94,'N','num onN')+tx(150,111,'S','num')+'</g>'+
    // Hall IC and its three leads
    box(176,76,16,44,1,'hs')+dot(181,82,1.4,'fInk')+box(192,79.5,6,5,0,'cu')+box(192,95.5,6,5,0,'cu')+box(192,111.5,6,5,0,'cu')+tx(202,60,L('홀 센서','Hall IC'),'sub')+
    ln('M198 82H240M198 114H240')+ln('M198 98H240','lead','sig')+'<g data-e="cut"><rect x="212" y="92" width="14" height="12" fill="var(--stage)"/>'+ln('M214 93 224 103M224 93 214 103','sDanger')+'</g>'+ln('M219 82V98','sDanger lead','sh')+
    '<rect class="box" x="240" y="42" width="76" height="86" rx="6"/>'+tx(278,60,L('컨트롤러','Controller'),'sub')+tx(247,86,'5 V','sub start')+tx(247,102,'OUT','start')+tx(247,118,'GND','sub start')+
    // voltage bands and response curves on one fixed axis
    '<rect class="scope" x="'+X0+'" y="'+Y1+'" width="'+(X1-X0)+'" height="'+(Y0-Y1)+'"/>'+zone(0,.5,'ink',.07,'zO')+zone(.8,4.2,'good',.07)+zone(.8,.936,'ink',.14)+zone(4.5,5,'ink',.07,'zS')+
    ['eco','linear','sport'].map(c=>ln('','','c_'+c)).join('')+ln('','dash sInk','cross','stroke-width="1"')+'<circle data-e="dot" r="5" class="fGood"/>'+
    tx(vx(.25),146,L('단선','Open'),'sub','lO')+tx(vx(2.5),146,L('정상 신호','Valid signal'),'info')+tx(vx(4.75),146,L('합선','Short'),'sub','lS')+tx(vx(.936)+5,167,L('4% 무시','4% ignored'),'sub start')+
    tx(X0-5,Y1+10,'5,000','sub end')+tx(X0-5,Y1+25,'RPM','sub end')+tx(X0-5,Y0,'0','sub end')+tx(X0,270,'0','sub')+tx(vx(.8),270,'0.8','sub')+tx(vx(2.5),270,'2.5','sub')+tx(vx(4.2),270,'4.2','sub')+tx(X1,270,'5 V','sub end'));
   const st={pct:0,curve:'linear',wire:'ok'};
   let r,ang=0;
   const get=o=>P.throttleCurve({pct:st.pct,curve:st.curve,batteryV:48,maxRpm:5000,...o});
   const k=ui.kpis(ctx.side,[{label:L('신호 전압','Signal'),unit:'V'},{label:L('목표 회전수','Target'),unit:'RPM'},{label:L('판정','Verdict')}]);
   ui.slider(ctx.side,{label:L('가속 페달','Accelerator pedal'),min:0,max:100,step:1,value:st.pct,fmt:v=>v+'%',onInput:v=>{st.pct=v;sync()}});
   ui.seg(ctx.side,{label:L('신호선 상태','Signal wire'),value:st.wire,options:[{v:'ok',text:L('정상','Intact')},{v:'open',text:L('단선 0 V','Open 0 V')},{v:'short',text:L('5 V 합선','Short to 5 V')}],onChange:v=>{st.wire=v;sync()}});
   ui.seg(ctx.side,{label:L('응답 곡선','Response curve'),value:st.curve,options:Object.entries(names).map(([v,text])=>({v,text})),onChange:v=>{st.curve=v;sync()}});
   const cmp=ui.compare(ctx.side,L('전압만 보고 가려내는 상태','What the voltage alone reveals'),[]);
   const note=ui.insight(ctx.side,'','');
   function sync(){
    r=get();
    const bad=st.wire!=='ok',v=st.wire==='open'?0:bad?5:r.sensorV,rpm=bad?0:r.targetRpm,idle=!bad&&r.deadzone,c=bad?'danger':idle?'':'good';
    show(E.cut,st.wire==='open');show(E.sh,st.wire==='short');
    for(const [z,l,hit] of [[E.zO,E.lO,st.wire==='open'],[E.zS,E.lS,st.wire==='short']]){attr(z,{fill:hit?'var(--danger)':'var(--ink)',opacity:hit?.1:.07});attr(l,{class:hit?'danger':'sub'})}
    E.sig.setAttribute('class','lead '+(bad?'sDanger':'sInfo'));
    for(const n in names){
     let d='';
     for(let x=0;x<=100;x+=2)d+=(d?'L':'M')+vx(sv(x)).toFixed(1)+' '+ry(get({pct:x,curve:n}).targetRpm).toFixed(1);
     attr(E['c_'+n],{d,class:n===st.curve&&!bad?'sGood':'',style:n===st.curve?'stroke-width:1.8':'stroke-width:1.1;opacity:.6'});
    }
    const x=vx(v),y=ry(rpm);
    attr(E.cross,{d:bad?'M'+x.toFixed(1)+' '+Y0+'V'+Y1:'M'+x.toFixed(1)+' '+Y0+'V'+y.toFixed(1)+'H'+X0});
    attr(E.dot,{cx:x.toFixed(1),cy:y.toFixed(1),class:bad?'fDanger':idle?'fInk':'fGood'});
    k.set(0,nf(v,2));k.set(1,kilo(rpm));
    k.set(2,st.wire==='open'?L('단선','Open wire'):bad?L('합선','Shorted'):idle?L('대기','Idle'):L('정상','Valid'),c);
    cmp.update([
     {label:L('0~0.5 V','0–0.5 V'),desc:L('단선 또는 접지','Open or grounded'),val:L('정지','Stop'),active:st.wire==='open',tone:'danger'},
     {label:L('0.8~4.2 V','0.8–4.2 V'),desc:L('페달이 보낸 신호','A real pedal signal'),val:idle?L('대기','Idle'):L('주행','Drive'),active:!bad,tone:idle?'info':'good'},
     {label:L('4.5~5 V','4.5–5 V'),desc:L('5 V 전원과 합선','Shorted to the 5 V supply'),val:L('정지','Stop'),active:st.wire==='short',tone:'danger'}]);
    ui.readout(...st.wire==='open'?[L('페달이 못 내는 0 V라 단선으로 보고 멈춘다','The pedal never sends 0 V, so this reads as a break'),'danger']:
     bad?[L('4.2 V를 넘는 5 V라 합선으로 보고 멈춘다','5 V is above the 4.2 V limit, so it reads as a short'),'danger']:
     idle?[L(nf(v,2)+' V · 4%까지는 밟지 않은 것으로 본다',nf(v,2)+' V · Up to 4% counts as released'),'']:
     [L(nf(v,2)+' V는 정상 신호라 '+kilo(rpm)+' RPM을 낸다',nf(v,2)+' V is valid and asks for '+kilo(rpm)+' RPM'),'good']);
    if(st.wire==='open')note.set(L('0 V를 왜 단선으로 볼까?','Why does 0 V mean an open wire?'),L('신호선이 빠지면 전압이 0 V로 떨어진다. 멀쩡한 페달은 놓아도 0.8 V를 보내므로 컨트롤러가 단선을 바로 알아챈다.','A disconnected signal wire reads 0 V. A healthy pedal sends 0.8 V even when released, so the controller recognizes the break immediately.'));
    else if(bad)note.set(L('5 V가 들어오면 전속력으로 돌까?','Does 5 V mean full speed?'),L('아니다. 정상 신호는 4.2 V에서 끝나므로 컨트롤러는 5 V를 합선으로 보고 모터를 세운다.','No. A valid signal ends at 4.2 V, so the controller reads 5 V as a short to the supply and stops the motor. This happens when the signal wire touches 5 V, even with the pedal up.'));
    else if(idle)note.set(L('왜 0 V가 아니라 0.8 V에서 시작할까?','Why does it start at 0.8 V instead of 0 V?'),L('0.8 V는 센서와 배선이 살아 있다는 표시다. 진동으로 전압이 조금 흔들려도 4%까지는 모터를 돌리지 않는다.','The 0.8 V shows that the sensor and its wiring are working. Fluctuations of up to 4% from vibration do not turn the motor.'));
    else note.set(L('페달 각도가 어떻게 전압이 될까?','How does pedal angle become a voltage?'),L('페달 축의 자석이 돌면 홀 센서가 각도를 0.8~4.2 V로 바꾼다. 전압이 같아도 스포츠는 에코보다 높은 회전수를 낸다.','A magnet on the pedal shaft rotates past a Hall sensor, which converts the angle to 0.8–4.2 V. At the same voltage, Sport commands more speed than Eco.'));
    ani.wake();
   }
   const ani=ui.loop(dt=>{
    const goal=-32+27*st.pct/100;
    ang=ang===0||ctx.still()?goal:ease(ang,goal,dt,.06);
    attr(E.ped,{transform:'rotate('+ang.toFixed(2)+' 34 221)'});
    attr(E.mag,{transform:'rotate('+(-(ang+32)*3.2).toFixed(1)+' 150 98)'});
    // return spring between the base and the underside of the plate
    const y=221-60*Math.tan(-ang*Math.PI/180)+2,n=6,h=(234-y)/n;
    let d='M94 234';
    for(let i=0;i<n;i++)d+='L'+(94+(i%2?-7:7))+' '+(234-h*(i+.5)).toFixed(1);
    E.spr.innerHTML=ln(d+'L94 '+y.toFixed(1),'mk');
    return ang!==goal;
   });
   sync();
   ui.clips(ctx.side,[{key:'drive_clip',cap:L('가속 페달 조작과 모터 회전','Accelerator pedal and motor rotation')}]);
   ui.cta(ctx.side,()=>({recommendedSpecs:{throttleCurve:st.curve},steps:[null,{ko:'페달을 천천히 밟으며 신호 전압을 본다',en:'Press slowly and watch the signal voltage'},null]}));
  }});

 // ---------- 9. Shaft loads ----------
 reg({id:'shaft-loads',group:1,order:9,thumb:'media:load_flywheel',view:'drive',
  tag:{ko:'엔진 연동',en:'Live Engine'},
  title:{ko:'같은 속도인데 축에 단 부하마다 왜 전류가 다를까?',en:'Same speed, so why does each load draw a different current?'},
  sub:{ko:'모터 부하 6종 · 관성과 토크 차이',en:'Six motor loads · Inertia and torque'},
  mount(ctx){
   const L=(k,e)=>ctx.ko?k:e,P=ctx.live.physics,p=SvgKit.uid('pl9_'),{ui}=ctx,cx=82,cy=80;
   const LD=[['none',L('무부하','No load')],['fan',L('냉각 팬','Cooling fan')],['flywheel',L('플라이휠','Flywheel')],['wheel',L('EV 휠','EV wheel')],['dyno45',L('다이노 25 A','Dyno 25 A')],['dyno60',L('다이노 45 A','Dyno 45 A')]],name=Object.fromEntries(LD);
   const spin=(n,f)=>Array.from({length:n},(_,i)=>'<g transform="rotate('+(360/n*i).toFixed(2)+' '+cx+' '+cy+')">'+f(i)+'</g>').join('');
   const hub=dot(cx,cy,8,'pt')+box(cx-2,cy-9,4,4,0,'fInk');
   const dyno=n=>dot(cx,cy,50,'fe')+spin(n,()=>box(cx-5,cy-46,10,17,1,'pt')+ln('M'+(cx-5)+' '+(cy-40.5)+'h10M'+(cx-5)+' '+(cy-35)+'h10','hair'))+dot(cx,cy,20,'pt');
   const art={
    none:dot(cx,cy,16,'fe')+ln('M'+(cx-2.5)+' '+(cy-15.5)+'v7h5v-7'),
    wheel:dot(cx,cy,54,'hs')+spin(30,()=>ln('M'+cx+' '+(cy-54)+'v4.5','hair'))+dot(cx,cy,43.5,'fe')+dot(cx,cy,39.5,'hair','fill="none"')+spin(12,()=>'<rect x="'+(cx-4.5)+'" y="'+(cy-38)+'" width="9" height="6.2" rx="1.6" class="fWell" style="stroke:var(--wire);stroke-width:1"/>')+dot(cx,cy,29.5,'fe')+dot(cx,cy,27,'hair','fill="none"')+dot(cx,cy,13.5,'pt')+'<polygon points="'+Array.from({length:6},(_,i)=>{const a=i*Math.PI/3-Math.PI/6;return (cx+10.2*Math.cos(a)).toFixed(1)+','+(cy+10.2*Math.sin(a)).toFixed(1)}).join(' ')+'" class="fe"/>',
    flywheel:dot(cx,cy,54,'fe')+dot(cx,cy,42,'hair','fill="none"')+spin(6,()=>dot(cx,cy-28,7.5,'fWell','style="stroke:var(--wire);stroke-width:1"'))+dot(cx,cy,15,'pt'),
    fan:dot(cx,cy,53,'hair','fill="none"')+spin(7,()=>'<path d="M'+(cx-4)+' '+(cy-10)+'Q'+(cx-14)+' '+(cy-34)+' '+(cx-2)+' '+(cy-49)+'Q'+(cx+18)+' '+(cy-44)+' '+(cx+8)+' '+(cy-10)+'Z" class="fe"/>')+dot(cx,cy,13,'pt'),
    dyno45:dyno(8),dyno60:dyno(12)};
   const A={x0:182,x1:346,y0:124,y1:26},B={x0:44,x1:346,y0:256,y1:170};
   const E=scene(ctx,p,L('부하에 따른 회전수 변화와 토크 곡선','Speed trace and torque curve for each shaft load'),
    box(18,16,128,128,6,'hs')+[[28,26],[136,26],[28,134],[136,134]].map(([x,y])=>dot(x,y,3.4,'pt')).join('')+
    '<g data-e="rot"><g data-e="art"></g>'+hub+'<circle cx="'+cx+'" cy="'+(cy-12)+'" r="2.6" class="fGood"/></g>'+
    '<g data-e="cal"><path d="M121 62Q133 80 121 98L113 93Q121 80 113 67Z" fill="var(--danger)" stroke="none"/><rect data-e="hot" x="112" y="60" width="22" height="40" rx="6" fill="none" stroke="var(--danger)" stroke-width="1.4"/></g>'+
    // speed trace
    tx(A.x0,18,'','sub start','capA')+'<rect class="scope" x="'+A.x0+'" y="'+A.y1+'" width="'+(A.x1-A.x0)+'" height="'+(A.y0-A.y1)+'"/><rect x="'+A.x0+'" y="'+A.y1+'" width="'+(A.x1-A.x0)+'" height="'+(A.y0-A.y1)+'" fill="url(#'+p+'Grid)"/>'+
    ln('','axis dash','rel')+ln('','','gh','style="stroke-width:1.6;stroke-dasharray:4 3"')+ln('','sGood','live','style="stroke-width:1.8"')+'<circle data-e="dot" r="4" class="fGood"/>'+
    tx(A.x0,140,'0','sub start')+tx(A.x1,140,'','sub end','tEnd')+
    // torque curve
    tx(B.x0,163,L('회전수별 필요 토크','Torque needed at each speed'),'sub start')+'<rect class="scope" x="'+B.x0+'" y="'+B.y1+'" width="'+(B.x1-B.x0)+'" height="'+(B.y0-B.y1)+'"/><rect x="'+B.x0+'" y="'+B.y1+'" width="'+(B.x1-B.x0)+'" height="'+(B.y0-B.y1)+'" fill="url(#'+p+'Grid)"/>'+
    '<clipPath id="'+p+'clip"><rect x="'+B.x0+'" y="'+B.y1+'" width="'+(B.x1-B.x0)+'" height="'+(B.y0-B.y1)+'"/></clipPath><g clip-path="url(#'+p+'clip)">'+LD.map(([n])=>ln('','','k_'+n)).join('')+'</g>'+
    '<g data-e="cross">'+ln('','sWarn dash','cxL','stroke-width="1.2"')+'<circle data-e="cxD" r="4" fill="none" stroke="var(--warn)" stroke-width="2"/>'+tx(0,B.y1+13,L('팬 = 플라이휠 5,381','Fan = flywheel 5,381'),'warn end','cxT')+'</g><circle data-e="op" r="4.6" class="fGood"/>'+
    tx(B.x0-4,B.y1+9,'','sub end','ym')+tx(B.x0-4,B.y0,'0','sub end')+tx(B.x0,272,'0','sub start')+tx(196,272,'3,000','sub')+tx(B.x1,272,'6,000 RPM','sub end')+tx(B.x0-4,B.y1+24,'N·m','sub end'));
   attr(E.cxT,{x:0});
   const HOLD=3,RATE=3; // seconds at speed before the pedal is released, playback rate
   let load='flywheel',rpm=3500,sim=null,s=null,t=0,trace=[],span=20,ymax=.6,ang=0,done=false,ghost=[];
   const spec=n=>({shaftLoad:n,regenMode:'coast',brakeAction:'mc',brakeType:'switch',diodeInstalled:true,batteryV:48,throttleCurve:'linear'});
   const ped=()=>4+96*rpm/5000;
   const ax=v=>A.x0+(A.x1-A.x0)*Math.min(1,v/span),ay=v=>A.y0-(A.y0-A.y1)*v/5600,bx=v=>B.x0+(B.x1-B.x0)*v/6000,by=v=>B.y0-(B.y0-B.y1)*v/ymax;
   const line=a=>a.map(([u,v],i)=>(i?'L':'M')+ax(u).toFixed(1)+' '+ay(v).toFixed(1)).join('');
   const cost=(n,r=rpm)=>P.shaftLoadCompare({rpm:r,load:n});
   const k=ui.kpis(ctx.side,[{label:L('회전수','Speed'),unit:'RPM'},{label:L('배터리 전류','Battery'),unit:'A'},{label:L('필요 토크','Torque'),unit:'N·m'},{label:L('멈출 때까지','Coast stop'),unit:L('초','s')}]);
   ui.seg(ctx.side,{label:L('모터 부하','Motor load'),value:load,cols:3,options:LD.map(([v,text])=>({v,text})),onChange:v=>{load=v;sync(true)}});
   ui.slider(ctx.side,{label:L('유지할 회전수','Speed to hold'),min:1000,max:5000,step:100,value:rpm,fmt:v=>kilo(v)+' RPM',onInput:v=>{rpm=v;sync(false)},actionBtn:{text:L('다시 실행','Replay'),onClick:()=>sync(false)}});
   const cmp=ui.compare(ctx.side,' ',[]);
   const note=ui.insight(ctx.side,'','');
   const clip=ui.clips(ctx.side,[]);
   // Fast-forward an identical private run on the real engine for the no-load reference line.
   function record(n){
    const m=ctx.live.createMiniSim(spec(n)),out=[];
    let q=m.spinUp(0,spec(n)),u=0;
    for(;u<60;u+=.1){out.push([u,q.rpm]);if(u>HOLD&&q.rpm<1)break;q=m.step(.1,{throttlePct:u<HOLD?ped():0})}
    m.dispose();
    return out;
   }
   // Near top speed the back-EMF leaves too little voltage to hold a dyno. Read the real limit from the engine.
   const caps={};
   function reach(n){
    const q=cost(n),need=q.totalTorqueNm*rpm*Math.PI/30/48;
    if(q.estCurrentA>.9*need)return null;
    return caps[n+rpm]??=(()=>{
     const m=ctx.live.createMiniSim(spec(n));
     m.spinUp(0,spec(n));
     const h=m.step(4,{throttlePct:ped()});
     m.dispose();
     return h;
    })();
   }
   const words={
    none:[L('아무것도 안 달았는데 왜 전류가 흐를까?','Nothing is attached. Why is there current?'),L('축과 회전자만 돌아도 베어링 마찰과 공기 저항을 이겨야 한다. 다른 부하의 전류는 이 값과 비교한다.','Only the shaft and rotor turn, so bearing friction and air drag are all there is to overcome. Use this current as the baseline for the other loads.')],
    wheel:[L('바퀴를 달면 왜 전류가 늘까?','Why does a wheel draw more current?'),L('바퀴는 속도와 거의 상관없이 일정한 토크를 요구한다. 무부하보다 전류가 크고 관성이 있어 바로 멈추지도 않는다.','Rolling resistance demands a nearly constant torque at any speed, so the current exceeds the no-load value. The wheel’s inertia also keeps it turning for a while.')],
    flywheel:[L('무거운 원판은 왜 오래 돌까?','Why does a heavy disc keep spinning?'),L('관성이 무부하의 26배라 가속할 때 모아 둔 에너지로 계속 돈다. 회생 제동으로 되찾을 에너지도 가장 많다.','It has 26 times the inertia of the bare shaft. The energy stored during acceleration keeps it turning, and it leaves the most for regen to recover.')],
    fan:[L('팬은 왜 빨리 돌수록 무거울까?','Why does the fan load grow with speed?'),L('공기 저항이 속도의 제곱으로 늘기 때문이다. 저속에서는 거의 무부하처럼 돌다가 5,381 RPM부터는 플라이휠보다 큰 토크가 든다.','Air drag rises with the square of speed. At low speed the fan turns almost like no load, but above 5,381 RPM it needs more torque than the flywheel.')],
    dyno45:[L('다이노를 달면 왜 금세 멈출까?','Why does the dyno stop so quickly?'),L('관성은 작고 축에 거는 저항은 크기 때문이다. 정격 속도에서는 배터리 전류가 약 25 A 늘어난다.','It has little inertia and applies a strong braking torque to the shaft. At rated speed that torque adds about 25 A to the battery current.')],
    dyno60:[L('45 A 부하에서는 무엇을 살펴야 할까?','What should you watch at 45 A?'),L('배터리 전류다. 정격 속도에서 약 45 A가 늘어 50 A 퓨즈에 바짝 다가간다.','Watch the battery current. This load adds about 45 A at rated speed, close to the limit of the 50 A fuse.')]
   };
   function sync(swap){
    if(swap||!E.art.firstChild){
     E.art.innerHTML=art[load];
     clip.set([{key:'load_'+load,cap:L('3D 보드 · ','3D board · ')+name[load]}]);
     note.set(...words[load]);
     show(E.cal,load.startsWith('dyno'));
     E.hot.style.opacity=load==='dyno60'?1:.35;
    }
    const me=cost(load);
    cmp.caption(L(kilo(rpm)+' RPM에서 비교','Compared at '+kilo(rpm)+' RPM'));
    cmp.update(LD.map(([n,l])=>{const q=cost(n),lim=reach(n);return {label:l,desc:lim?L('최고 '+kilo(lim.rpm)+' RPM · '+nf(lim.packA)+' A','Tops out at '+kilo(lim.rpm)+' RPM · '+nf(lim.packA)+' A'):nf(q.totalTorqueNm,2)+' N·m · '+nf(q.estCurrentA)+' A',val:L(nf(q.coastStopS)+'초',nf(q.coastStopS)+' s'),active:n===load,tone:'good'}}));
    const cap=reach(load);
    ui.readout(...cap?[L('48 V로는 '+kilo(cap.rpm)+' RPM이 한계 · '+nf(cap.packA)+' A','48 V tops out at '+kilo(cap.rpm)+' RPM · '+nf(cap.packA)+' A'),'warn']:
     [L(kilo(rpm)+' RPM에 '+nf(me.estCurrentA)+' A · 놓으면 '+nf(me.coastStopS)+'초 뒤 멈춤',nf(me.estCurrentA)+' A at '+kilo(rpm)+' RPM · Coasts for '+nf(me.coastStopS)+' s'),me.estCurrentA>20?'warn':'good']);
    span=HOLD+Math.max(me.coastStopS,cost('none').coastStopS)*1.06;
    ghost=load==='none'?[]:record('none');
    attr(E.gh,{d:line(ghost)});
    attr(E.rel,{d:'M'+ax(HOLD).toFixed(1)+' '+A.y0+'V'+A.y1});
    put(E.capA,L('회전수 · 3초 뒤 페달 놓기','Speed · Pedal released at 3 s'));
    put(E.tEnd,L(nf(span,0)+'초 (3배속)',nf(span,0)+' s (3× speed)'));
    k.set(2,nf(me.totalTorqueNm,2));k.set(3,nf(me.coastStopS));
    sim?.dispose();
    sim=ctx.live.createMiniSim(spec(load));
    s=sim.spinUp(0,spec(load));
    t=0;done=false;trace=[[0,s.rpm]];
    draw();
    ani.wake();
   }
   function draw(){
    for(const [n] of LD){
     let d='';
     for(let r=0;r<=6000;r+=100)d+=(d?'L':'M')+bx(r).toFixed(1)+' '+by(cost(n,r).totalTorqueNm).toFixed(1);
     const on=n===load,duo=(load==='fan'&&n==='flywheel')||(load==='flywheel'&&n==='fan');
     attr(E['k_'+n],{d,class:on?'sGood':duo?'sWarn':'',style:'stroke-width:'+(on?2.8:duo?1.8:1.1)+(on||duo?'':';opacity:.55')});
    }
    const x=bx(5381),y=by(cost('fan',5381).totalTorqueNm);
    show(E.cross,ymax<.8);
    attr(E.cxL,{d:'M'+x.toFixed(1)+' '+B.y0+'V'+y.toFixed(1)});
    attr(E.cxD,{cx:x.toFixed(1),cy:y.toFixed(1)});
    attr(E.cxT,{x:(x+22).toFixed(1)});
    put(E.ym,nf(ymax,ymax<1?1:0));
   }
   const ani=ui.loop(dt=>{
    const top=load.startsWith('dyno')?5:.6,wasY=ymax;
    ymax=ctx.still()?top:ease(ymax,top,dt,.12);
    if(Math.abs(ymax-top)<.01)ymax=top;
    if(ymax!==wasY)draw();
    if(!done){
     for(let left=dt*RATE;left>1e-4;left-=.05){const h=Math.min(.05,left);s=sim.step(h,{throttlePct:t<HOLD?ped():0});t+=h}
     const last=trace[trace.length-1];
     if(t-last[0]>span/160||s.rpm<1){trace.push([t,s.rpm]);attr(E.live,{d:line(trace)})}
     if(t>HOLD&&s.rpm<1||t>=span)done=true;
    }
    if(!ctx.still())ang=(ang+s.rpm*.16*dt)%360;
    attr(E.rot,{transform:'rotate('+ang.toFixed(1)+' '+cx+' '+cy+')'});
    attr(E.dot,{cx:ax(t).toFixed(1),cy:ay(s.rpm).toFixed(1)});
    attr(E.op,{cx:bx(s.rpm).toFixed(1),cy:by(cost(load,s.rpm).totalTorqueNm).toFixed(1)});
    k.set(0,kilo(s.rpm));
    k.set(1,nf(s.packA),s.packA>20?'warn':s.rpm>1?'good':'');
    return !done||ymax!==top;
   });
   sync(true);
   ui.cta(ctx.side,()=>({recommendedSpecs:{shaftLoad:load,regenMode:'coast'}}));
   return ()=>sim?.dispose();
  }});

 // ---------- 10. Back-EMF ----------
 reg({id:'backemf-current',group:1,order:10,thumb:'Brushless DC motor',view:'drive',
  tag:{ko:'엔진 연동',en:'Live Engine'},
  title:{ko:'모터가 최고속도로 도는데 왜 오히려 전류가 적을까?',en:'Why does the motor draw less current at top speed?'},
  sub:{ko:'역기전력과 출발 전류 · 속도별 전류 변화',en:'Back-EMF & startup inrush · Current vs. RPM'},
  mount(ctx){
   const L=(k,e)=>ctx.ko?k:e,P=ctx.live.physics,p=SvgKit.uid('pl10_'),{ui}=ctx,KT=.089;
   const B0=16,BW=328,X0=44,X1=312,Y0=254,Y1=134,gx=n=>X0+(X1-X0)*n/5000,gy=v=>Y0-(Y0-Y1)*v/66;
   const LD=[['none',L('무부하','No load')],['flywheel',L('플라이휠','Flywheel')],['dyno45',L('다이노 25 A','Dyno 25 A')]];
   const E=scene(ctx,p,L('배터리 전압과 역기전력의 차이, 회전수에 따른 모터 전류','Battery voltage against back-EMF, and motor current by speed'),
    // 48 V split into back-EMF and what is left
    tx(B0,20,L('역기전력','Back-EMF'),'info start')+tx(B0+BW,20,L('남는 전압','Voltage left'),'info end')+'<rect data-e="eB" x="'+B0+'" y="28" height="12" class="cu"/><rect data-e="nB" y="28" height="12" class="fInk"/><rect x="'+B0+'" y="28" width="'+BW+'" height="12" fill="none" stroke="var(--wire)" stroke-width="1"/>'+
    // motor equivalent circuit: 48 V, winding resistance, back-EMF source
    ln('M36 74V64H130l4-6 7 12 7-12 7 12 7-12 7 12 4-6H318M318 114H36V110')+ln('M36 74V64H130M173 64H196M318 114H36V110','dots fine','loop')+
    batt(16,74,40,36)+tx(168,88,L('코일 저항 R','Winding R'),'sub')+tx(168,107,'I = (48 − E) / R','num')+
    ln('M200 64H272','sGood','flow','style="stroke-linecap:butt"')+'<path data-e="head" class="fGood"/>'+motor(318,89,25,'E')+
    // fixed axes: amps on the left, volts on the right, same scale
    '<rect class="scope" x="'+X0+'" y="'+Y1+'" width="'+(X1-X0)+'" height="'+(Y0-Y1)+'"/><rect x="'+X0+'" y="'+Y1+'" width="'+(X1-X0)+'" height="'+(Y0-Y1)+'" fill="url(#'+p+'Grid)"/>'+
    ln('M'+X0+' '+gy(48).toFixed(1)+'H'+X1,'dash axis')+ln('M'+X0+' '+Y0+'L'+X1+' '+gy(46.6).toFixed(1),'sInfo','','style="stroke-width:1.6"')+ln('','sGood','cv','style="stroke-width:1.8"')+
    ln('','sInfo','gap','style="stroke-width:1.8"')+'<circle data-e="dE" r="3.6" class="fInfo"/><circle data-e="dI" r="4.8" class="fGood"/>'+
    tx(X0+8,gy(55)-5,L('모터 전류','Motor current'),'good start','cvL')+tx(gx(2650),gy(23)+15,L('역기전력','Back-EMF'),'info start')+
    tx(X0-5,gy(55)+4,'55 A','sub end')+tx(X0-5,Y0,'0','sub end')+tx(X1+5,gy(48)+4,'48 V','sub start')+tx(X0,271,'0','sub')+tx(gx(2500),271,'2,500','sub')+tx(gx(5000)+30,271,'5,000 RPM','sub end'));
   let load='flywheel',rpm=5000,ang=0,play=false,t=0,run,amps=0;
   const fl=flow(E.loop);
   const spec=n=>({shaftLoad:n,regenMode:'coast',brakeAction:'mc',brakeType:'switch',diodeInstalled:true,batteryV:48,throttleCurve:'linear'}),memo={};
   // A full-throttle launch recorded once per load on the simulator engine. Phase current is torque over Kt.
   function launch(n){
    return memo[n]??=(()=>{
     const m=ctx.live.createMiniSim(spec(n)),pts=[];
     m.spinUp(0,spec(n));
     for(let u=0,flat=0,was=-9;u<12&&flat<8;u+=.02){
      const q=m.step(.02,{throttlePct:100});
      pts.push({t:u+.02,rpm:q.rpm,a:Math.max(0,q.torqueNm/KT)});
      flat=Math.abs(q.rpm-was)<.4?flat+1:0;
      was=q.rpm;
     }
     m.dispose();
     pts.unshift({t:0,rpm:0,a:pts[0].a});
     const z=pts[pts.length-1];
     return {pts,top:z.rpm,end:z.a,peak:Math.max(...pts.map(q=>q.a)),time:(pts.find(q=>q.rpm>=z.rpm*.99)||z).t};
    })();
   }
   const at=(key,v)=>{
    const a=run.pts,i=a.findIndex(q=>q[key]>=v);
    if(i<0)return a[a.length-1];
    if(!i)return a[0];
    const l=a[i-1],h=a[i],f=(v-l[key])/(h[key]-l[key]||1);
    return {rpm:l.rpm+(h.rpm-l.rpm)*f,a:l.a+(h.a-l.a)*f};
   };
   const k=ui.kpis(ctx.side,[{label:L('회전수','Speed'),unit:'RPM'},{label:L('역기전력','Back-EMF'),unit:'V'},{label:L('남는 전압','Voltage left'),unit:'V'},{label:L('모터 전류','Motor current'),unit:'A'}]);
   const sl=ui.slider(ctx.side,{label:L('회전수','Speed'),min:0,max:5000,step:50,value:rpm,fmt:v=>kilo(v)+' RPM',onInput:v=>{rpm=v;play=false;draw()}});
   ui.btn(ui.row(ctx.side,'plBtns'),{text:L('출발부터 5,000 RPM 실행','Run the launch to 5,000 RPM'),onClick:()=>{play=true;t=0;ani.wake()}});
   ui.seg(ctx.side,{label:L('모터 부하','Motor load'),value:load,options:LD.map(([v,text])=>({v,text})),onChange:v=>{load=v;sync()}});
   const cmp=ui.compare(ctx.side,L('끝까지 밟고 최고 속도에 닿았을 때','At top speed, pedal to the floor'),[]);
   const note=ui.insight(ctx.side,'','');
   function sync(){
    run=launch(load);
    attr(E.cv,{d:run.pts.map((q,i)=>(i?'L':'M')+gx(q.rpm).toFixed(1)+' '+gy(q.a).toFixed(1)).join('')});
    cmp.update(LD.map(([n,l])=>{const q=launch(n);return {label:l,desc:L('출발 '+nf(q.peak,0)+' A · 최고 '+kilo(q.top)+' RPM','Start '+nf(q.peak,0)+' A · Top '+kilo(q.top)+' RPM'),val:nf(q.end)+' A',active:n===load,tone:n==='dyno45'?'warn':'good'}}));
    draw();
   }
   function draw(){
    const b=P.backemfCurrent({rpm,batteryV:48,load}),over=rpm>run.top+25,a=over?b.maxCurrentA:rpm>=run.top-1?run.end:at('rpm',rpm).a;
    const end=!over&&rpm>=run.top-60,w=BW*b.backEmfV/48,hot=a>40;
    attr(E.eB,{width:w.toFixed(1)});attr(E.nB,{x:(B0+w).toFixed(1),width:(BW-w).toFixed(1)});
    const th=1.6+a/55*9,hd=th/2+4;amps=a;
    E.flow.style.strokeWidth=th.toFixed(1);
    attr(E.head,{d:'M271 '+(64-hd).toFixed(1)+'L288 64L271 '+(64+hd).toFixed(1)+'Z',class:hot||over?'fWarn':'fGood'});
    for(const n of [E.flow,E.cv])n.setAttribute('class',hot||over?'sWarn':'sGood');
    E.cvL.setAttribute('class',(hot||over?'warn':'good')+' start');
    const x=gx(rpm).toFixed(1);
    attr(E.gap,{d:'M'+x+' '+gy(b.backEmfV).toFixed(1)+'V'+gy(48).toFixed(1)});
    attr(E.dE,{cx:x,cy:gy(b.backEmfV).toFixed(1)});attr(E.dI,{cx:x,cy:gy(a).toFixed(1),class:hot||over?'fWarn':'fGood'});
    k.set(0,kilo(rpm));k.set(1,nf(b.backEmfV));k.set(2,nf(b.netV));k.set(3,nf(a),hot||over?'warn':'good');
    ui.readout(...over?[L('남는 '+nf(b.netV)+' V로는 이 속도를 유지하지 못한다',nf(b.netV)+' V left is not enough to hold this speed'),'warn']:
     rpm<100?[L('역기전력이 없어 출발 전류가 '+nf(a,0)+' A까지 뛴다','With no back-EMF, the start pulls '+nf(a,0)+' A'),'warn']:
     end?[L('역기전력 '+nf(b.backEmfV)+' V에 밀려 '+nf(a)+' A만 흐른다',nf(b.backEmfV)+' V of back-EMF leaves room for '+nf(a)+' A'),a>20?'warn':'good']:
     a>54?[L('아직 '+nf(b.netV)+' V가 남아 제한값 55 A가 흐른다',nf(b.netV)+' V still left, so it runs at the 55 A limit'),'warn']:
     [L('남는 전압이 '+nf(b.netV)+' V로 줄어 '+nf(a,0)+' A로 내려왔다',nf(b.netV)+' V left, so current is down to '+nf(a,0)+' A'),'good']);
    if(load==='dyno45'&&(over||end))note.set(L('다이노를 달면 왜 전류가 줄지 않을까?','Why doesn’t the current fall with the dyno?'),L('다이노가 축에 계속 저항을 걸어 최고 속도에서도 '+nf(run.end,0)+' A가 흐른다. 이 전류를 흘릴 전압이 남아야 하므로 48 V로는 '+kilo(run.top)+' RPM까지만 오른다.','The dyno keeps loading the shaft, so even at top speed the motor draws '+nf(run.end,0)+' A. Some voltage has to remain to drive that current, which limits 48 V to '+kilo(run.top)+' RPM.'));
    else if(end)note.set(L('빨리 돌수록 전류가 줄어드는 까닭은?','Why does the current fall as speed rises?'),L('모터가 돌면 발전기처럼 전압이 생긴다. 5,000 RPM에서는 46.6 V까지 올라 1.4 V만 남고 마찰을 이길 만큼의 전류만 흐른다.','A turning motor generates a voltage that opposes the battery. At 5,000 RPM this back-EMF reaches 46.6 V, leaving 1.4 V to drive just enough current to overcome friction.'));
    else if(rpm<100)note.set(L('출발할 때는 왜 전류가 클까?','Why is the starting current so high?'),L('출발하는 순간에는 48 V가 그대로 코일에 걸린다. 코일 저항이 작아 300 A 넘게 흐를 수 있어 컨트롤러가 상한을 55 A로 둔다. 이 부하로 페달을 끝까지 밟으면 실제로는 최대 '+nf(run.peak,0)+' A가 흐른다.','A stationary motor has no back-EMF, so the full 48 V appears across the windings. Their low resistance would allow more than 300 A, so the controller caps it at 55 A. With this load and the pedal floored, the current actually peaks at '+nf(run.peak,0)+' A.'));
    else note.set(L('속도가 오르면 전류는 왜 줄까?','Why does the current fall as speed rises?'),L('남는 전압(48 V − 역기전력)이 줄기 때문이다. 55 A는 컨트롤러의 상한일 뿐이고, 실제 전류는 부하와 가속에 필요한 만큼 흐른다. 이 부하의 출발 최댓값은 '+nf(run.peak,0)+' A다.','The voltage left over, 48 V minus back-EMF, shrinks. 55 A is only the controller’s ceiling; the actual current is what the load and the acceleration need. With this load it peaks at '+nf(run.peak,0)+' A at launch.'));
    ani.wake();
   }
   const ani=ui.loop(dt=>{
    if(play){
     // Every launch plays in about four seconds, whatever its real length.
     t=ctx.still()?run.pts[run.pts.length-1].t:t+dt*run.time/4;
     const q=at('t',t);
     rpm=q.rpm;
     if(t>=run.pts[run.pts.length-1].t||rpm>=run.top-1){play=false;rpm=run.top}
     sl.set(rpm);
     draw();
    }
    if(!ctx.still())ang=(ang+rpm*.12*dt)%360;
    attr(E.rot,{transform:'rotate('+ang.toFixed(1)+' 318 89)'});
    return fl(dt,amps)||play||!ctx.still()&&rpm>1;
   });
   sync();
   ui.clips(ctx.side,[{key:'drive_clip',cap:L('가속한 뒤 관성으로 도는 모터','Spin-up, then coasting')}]);
   ui.cta(ctx.side,()=>({recommendedSpecs:{shaftLoad:load,throttleCurve:'linear',batteryV:48}}));
  }});

 window.EV_PRINCIPLES={mount,dispose,currentLab:()=>S?.lab??null};
})();
