/* LadderView: draws a Program as a ladder diagram in SVG (contract: SPEC.md).
   create(host,{symbols,onPick,onOpen}) -> {setProgram,setTrace,select,scrollTo,setIssues,destroy}

   onPick payload: {kind,rungId,id,index,side,event}
     node  id = contact id, index = position in its series (or branch number), side = 'left'|'right' half that was hit
     out   id = output id, index = position in rung.out
     rung  id = rungId, index = rung position
     gap   id = id of the series node and index = insert position 0..n; where a parallel branch is a single
           contact (no series node of its own) id = that contact and index 0 (before) or 1 (after).
           side = 'before'|'after' the neighbouring element. */
const LadderView=(()=>{
  const NS='http://www.w3.org/2000/svg';
  const MONO='"Cascadia Mono",Consolas,"Liberation Mono",Menlo,monospace';
  const SANS='"Segoe UI",system-ui,Roboto,"Malgun Gothic",sans-serif';
  const CONTACT_NAME={NO:'Normally open contact',NC:'Normally closed contact',P:'Rising edge contact',N:'Falling edge contact'};
  const OUT_NAME={OUT:'Coil',SET:'Set coil',RST:'Reset coil',TON:'On delay timer',TOF:'Off delay timer',CTU:'Up counter',CTR:'Ring counter'};
  /* accessible names and the few words drawn on the diagram, in the language of the page */
  const isKo=()=>typeof EV_I18N==='object'&&!!EV_I18N&&EV_I18N.getLang?.()==='ko',word=(ko,en)=>isKo()?ko:en;
  const KO_NAME={NO:'a접점',NC:'b접점',P:'상승 엣지 접점',N:'하강 엣지 접점',OUT:'출력 코일',SET:'셋 코일',RST:'리셋 코일',TON:'온 딜레이 타이머',TOF:'오프 딜레이 타이머',CTU:'업 카운터',CTR:'링 카운터'};
  const isBox=o=>o.t==='TON'||o.t==='TOF'||o.t==='CTU'||o.t==='CTR';

  function el(tag,attrs,parent){
    const e=document.createElementNS(NS,tag);
    if(attrs)for(const k in attrs)e.setAttribute(k,attrs[k]);
    if(parent)parent.appendChild(e);
    return e;
  }

  /* text measuring, so that nothing is ever wider than the room reserved for it */
  let ctx=null;const widths=new Map();
  function measure(s,font){
    const key=font+'\n'+s;let w=widths.get(key);
    if(w===undefined){
      if(!ctx)ctx=document.createElement('canvas').getContext('2d');
      ctx.font=font;w=ctx.measureText(s).width;
      if(widths.size>4000)widths.clear();
      widths.set(key,w);
    }
    return w;
  }
  function fit(s,max,font){
    if(measure(s,font)<=max)return s;
    const c=Array.from(s);let lo=0,hi=c.length;
    while(lo<hi){const m=(lo+hi+1)>>1;if(measure(c.slice(0,m).join('').trimEnd()+'\u2026',font)<=max)lo=m;else hi=m-1;}
    return c.slice(0,lo).join('').trimEnd()+'\u2026';
  }
  function wrap(s,max,font,lines){
    const words=s.split(/\s+/).filter(Boolean),out=[];let line='';
    while(words.length&&out.length<lines){
      const next=line?line+' '+words[0]:words[0];
      if(measure(next,font)<=max){line=next;words.shift();continue;}
      if(!line){line=words.shift();}           /* one very long word: it is cut below */
      if(out.length===lines-1&&words.length){line=line+' '+words.join(' ');words.length=0;}
      out.push(fit(line,max,font));line='';
    }
    if(line&&out.length<lines)out.push(fit(line,max,font));
    return out;
  }
  function label(parent,x,y,s,cls,max,font,full){
    const shown=max?fit(s,max,font):s;
    const t=el('text',{x,y,class:cls},parent);
    t.textContent=shown;
    if(shown!==s||full){el('title',null,t).textContent=full||s;}
    return t;
  }

  function create(host,options){
    const opt=options||{};
    const symOf=a=>{const s=(opt.symbols||{})[a]||'';return s&&opt.name?opt.name(s):s},noteOf=r=>r.comment&&opt.note?opt.note(r.comment):r.comment||'';
    const root=document.createElement('div');root.className='lv';
    const svg=el('svg',{class:'lv-svg',role:'group','aria-label':word('래더 도면','Ladder diagram')},root);
    host.appendChild(root);

    let program=null,trace=null,state=null,selected=null,issues=[];
    let geo=null,lastWidth=0;
    let ops=[],sig=new Uint8Array(1),binds=[],values=[],rungSigs=[];
    let items=[],byId=new Map(),rungParts=new Map(),marginLayer=null,markLayer=null;

    /* ---------- geometry for the current width ---------- */
    function geometry(width){
      const coarse=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches;
      let g;
      if(width<520)g={W:72,G:36,M:24,OW:80,side:false,pad:2};
      else if(width<760)g={W:88,G:36,M:34,OW:100,side:false,pad:8};
      else g={W:96,G:coarse?36:28,M:44,OW:116,side:false,pad:12};
      g.width=width;g.symFont='11px '+SANS;g.comFont='12px ui-monospace,Consolas,monospace';
      return g;
    }
    const ROW=64,WIRE=30,BOXROW=96;

    /* ---------- sizes from the tree ---------- */
    function size(n,sizes){
      let s;
      if(n.t==='S'){
        let w=0,h=ROW;for(const c of n.c){const k=size(c,sizes);w+=k.w;h=Math.max(h,k.h);}
        s={w,h};
      }else if(n.t==='O'){
        let w=0,h=0;for(const c of n.c){const k=size(c,sizes);w=Math.max(w,k.w);h+=k.h;}
        s={w:w+2*geo.G,h};
      }else s={w:geo.W,h:ROW};
      sizes.set(n,s);return s;
    }

    /* ---------- power signals ---------- */
    let sigCount=2;   /* 0 = never, 1 = rail of the rung being built */
    const newSig=()=>sigCount++;
    function orSig(list){const s=newSig();ops.push({or:list,to:s});return s;}
    function bind(e,s,kind){binds.push({e,s,kind});}

    /* ---------- drawing ---------- */
    let L=null;   /* layers of the diagram being built */
    function wire(x1,y1,x2,y2,s){
      if(x1===x2&&y1===y2)return;
      const p=el('path',{class:'lv-wire',d:`M${x1} ${y1}L${x2} ${y2}`},L.wires);
      bind(p,s,'wire');
    }
    function dot(x,y,s){bind(el('circle',{class:'lv-dot',cx:x,cy:y,r:2.6},L.dots),s,'wire');}

    function addItem(kind,id,rung,index,cx,cy,aria){
      const g=el('g',{class:'lv-item lv-'+kind,tabindex:'-1',role:'button','aria-label':aria},L.items);
      const it={el:g,kind,id,rungId:rung.id,index,cx,cy};
      g.__lv=it;items.push(it);byId.set(id,it);
      return g;
    }
    function hit(parent,x,y,w,h){el('rect',{class:'lv-hit',x,y,width:w,height:h},parent);}
    function box(parent,x,y,w,h){
      it_box=el('rect',{class:'lv-box',x,y,width:w,height:h,rx:3},parent);
      const m=Math.round(Math.min(10,w*.22,h*.22)),x2=x+w,y2=y+h;
      el('path',{class:'lv-reticle',d:`M${x} ${y+m}V${y}H${x+m}M${x2-m} ${y}H${x2}V${y+m}M${x2} ${y2-m}V${y2}H${x2-m}M${x+m} ${y2}H${x}V${y2-m}`},parent);
      return it_box;
    }
    let it_box=null;

    function gap(rung,id,index,side,bx,y,x1,x2){
      const g=el('g',{class:'lv-gap'},L.gaps);
      g.__lv={el:g,kind:'gap',id,rungId:rung.id,index,side};
      hit(g,x1,y-28,x2-x1,60);
      el('path',{class:'lv-ins',d:`M${bx} ${y-15}V${y+15}M${bx-5} ${y-20}L${bx} ${y-15}L${bx+5} ${y-20}M${bx-5} ${y+20}L${bx} ${y+15}L${bx+5} ${y+20}`},g);
    }
    /* gaps of one series; `end` is how far the last zone may reach along the free wire */
    function seriesGaps(rung,node,x,y,sizes,end,start){
      const h=geo.G/2,n=node.c.length;let px=x;
      if(!n){gap(rung,node.id,0,'before',(x+end)/2,y,start===undefined?x-h:start,end);return;}
      for(let i=0;i<=n;i++){
        const x1=(i===0&&start!==undefined)?start:px-h;
        const x2=i===n?Math.max(px+h,end):px+h;
        gap(rung,node.id,i,i<n?'before':'after',px,y,x1,x2);
        if(i<n)px+=sizes.get(node.c[i]).w;
      }
    }

    function contact(rung,n,index,x,y,sIn){
      const W=geo.W,cx=x+W/2,sOut=newSig();
      ops.push({id:n.id,from:sIn,to:sOut});
      wire(x,y,cx-9,y,sIn);wire(cx+9,y,x+W,y,sOut);
      const sym=symOf(n.a);
      const g=addItem('node',n.id,rung,index,cx,y,`${word(KO_NAME[n.t],CONTACT_NAME[n.t])||n.t} ${n.a} ${sym}`);
      hit(g,x+geo.G/2,y-28,W-geo.G,60);
      box(g,x+2,y-30,W-4,63);
      const c=el('g',{class:'lv-contact'},g);
      el('rect',{class:'lv-fill',x:cx-7,y:y-9,width:14,height:18},c);
      el('path',{class:'lv-bar',d:`M${cx-9} ${y-12}V${y+12}M${cx+9} ${y-12}V${y+12}`},c);
      if(n.t==='NC')el('path',{class:'lv-slash',d:`M${cx-7} ${y+10}L${cx+7} ${y-10}`},c);
      if(n.t==='P'||n.t==='N')label(c,cx,y+4,n.t,'lv-mark');
      label(g,cx,y-17,n.a,'lv-addr');
      if(sym)label(g,cx,y+27,sym,'lv-sym',W-8,geo.symFont);
      const b={e:c,s:sIn,s2:sOut,id:n.id,kind:'contact'};binds.push(b);
      return sOut;
    }

    function series(rung,n,x,y,sIn,sizes){
      let cur=sIn,px=x;
      n.c.forEach((c,i)=>{
        cur=c.t==='O'?parallel(rung,c,px,y,cur,sizes):c.t==='S'?series(rung,c,px,y,cur,sizes):contact(rung,c,i,px,y,cur);
        px+=sizes.get(c).w;
      });
      return cur;
    }

    function parallel(rung,n,x,y,sIn,sizes){
      const G=geo.G,w=sizes.get(n).w,lx=x+G/2,rx=x+w-G/2,inner=x+G;
      const ys=[],outs=[];let cy=y;
      wire(x,y,lx,y,sIn);
      n.c.forEach((c,k)=>{
        ys.push(cy);
        wire(lx,cy,inner,cy,sIn);
        let out,cw=sizes.get(c).w;
        if(c.t==='S'){out=series(rung,c,inner,cy,sIn,sizes);seriesGaps(rung,c,inner,cy,sizes,rx);}
        else{
          out=c.t==='O'?parallel(rung,c,inner,cy,sIn,sizes):contact(rung,c,k,inner,cy,sIn);
          gap(rung,c.id,0,'before',inner,cy,inner-G/2,inner+G/2);
          gap(rung,c.id,1,'after',inner+cw,cy,inner+cw-G/2,Math.max(inner+cw+G/2,rx));
        }
        outs.push(out);
        wire(inner+cw,cy,rx,cy,out);
        cy+=sizes.get(c).h;
      });
      const all=orSig(outs);
      for(let k=0;k<ys.length-1;k++){
        wire(lx,ys[k],lx,ys[k+1],sIn);
        /* the right bus is fed from below: a piece is live when a branch under it delivers power */
        wire(rx,ys[k],rx,ys[k+1],orSig(outs.slice(k+1)));
        dot(lx,ys[k],sIn);
        dot(rx,ys[k],k===0?all:orSig(outs.slice(k)));
      }
      wire(rx,y,x+w,y,all);
      return all;
    }

    function output(rung,o,index,bx,y,s){
      const cx=bx+geo.OW/2,xr=bx+geo.OW,sym=symOf(o.a);
      const g=addItem('out',o.id,rung,index,cx,y,`${word(KO_NAME[o.t],OUT_NAME[o.t])||o.t} ${o.a} ${sym}`);
      if(isBox(o)){
        const bw=Math.min(96,geo.OW-10),x1=cx-bw/2;
        wire(bx,y,x1,y,s);
        el('path',{class:'lv-wire',d:`M${x1+bw} ${y}H${xr}`},L.wires);
        hit(g,bx+3,y-28,geo.OW-6,88);
        box(g,bx+2,y-30,geo.OW-4,92);
        const f=el('g',{class:'lv-fb'},g);
        el('rect',{class:'lv-fbbody',x:x1,y:y-11,width:bw,height:53},f);
        el('rect',{class:'lv-fbhead',x:x1,y:y-11,width:bw,height:19},f);
        label(f,cx,y+3,o.t,'lv-fbname');
        const timer=o.t==='TON'||o.t==='TOF';
        const set=label(f,cx,y+22,'','lv-val'),now=label(f,cx,y+36,'','lv-val lv-now');
        const show=(word,v)=>{
          const num=timer?(v/10).toFixed(1)+'s':String(v),long=word+' '+num;
          return measure(long,'10px '+MONO)<=bw-4?long:fit(num,bw-4,'10px '+MONO);
        };
        set.textContent=show(word('설정','SET'),o.pre===undefined?0:o.pre);
        now.textContent=show(word('현재','NOW'),0);
        label(g,cx,y-17,o.a,'lv-addr');
        if(sym)label(g,cx,y+56,sym,'lv-sym',geo.OW-8,geo.symFont);
        binds.push({e:f,s,id:o.id,a:o.a,timer,now,show,kind:'fb'});
      }else{
        wire(bx,y,cx-12,y,s);
        el('path',{class:'lv-wire',d:`M${cx+12} ${y}H${xr}`},L.wires);
        hit(g,bx+3,y-28,geo.OW-6,60);
        box(g,bx+2,y-30,geo.OW-4,63);
        const c=el('g',{class:'lv-coil'},g);
        el('ellipse',{class:'lv-fill',cx,cy:y,rx:9,ry:10},c);
        el('path',{class:'lv-bar',d:`M${cx-7} ${y-13}Q${cx-17} ${y} ${cx-7} ${y+13}M${cx+7} ${y-13}Q${cx+17} ${y} ${cx+7} ${y+13}`},c);
        if(o.t!=='OUT')label(c,cx,y+4,o.t==='SET'?'S':'R','lv-mark');
        label(g,cx,y-17,o.a,'lv-addr');
        if(sym)label(g,cx,y+27,sym,'lv-sym',geo.OW-8,geo.symFont);
        binds.push({e:c,s,id:o.id,held:o.t==='SET'?o.a:null,kind:'coil'});
      }
    }

    /* ---------- build the whole diagram ---------- */
    function render(){
      const active=document.activeElement,hadFocus=active&&root.contains(active)&&active.__lv?active.__lv.id:null;
      const sl=root.scrollLeft,st=root.scrollTop;
      const width=Math.round(root.clientWidth)||800;lastWidth=width;
      geo=geometry(width);
      ops=[];binds=[];items=[];byId=new Map();rungParts=new Map();rungSigs=[];sigCount=2;
      const rungs=program?program.rungs:[];
      const sizes=new Map();let logicW=0;
      for(const r of rungs)logicW=Math.max(logicW,size(r.logic,sizes).w);
      const {M,G,OW,pad}=geo;
      const busX=Math.max(M+G+logicW,width-pad-OW),xr=busX+OW,total=xr+pad;

      const frag=document.createDocumentFragment(),layer=c=>el('g',{class:c},frag);
      L={bands:layer('lv-bands'),wires:layer('lv-wires'),dots:layer('lv-dots'),gaps:layer('lv-gaps'),items:layer('lv-items')};
      marginLayer=layer('lv-margins');markLayer=layer('lv-marks');

      let y=6;
      rungs.forEach((r,ri)=>{
        const head=24;
        const lh=sizes.get(r.logic).h;
        let oh=0;const outY=[];
        for(const o of r.out){outY.push(oh);oh+=isBox(o)?BOXROW:ROW;}
        let lines=[];
        const inner=Math.max(lh,oh,lines.length?26+lines.length*15:0);
        const h=head+inner+12,wy=y+head+6+WIRE;

        const band=el('rect',{class:'lv-band',x:0,y,width:total,height:h},L.bands);
        band.__lv={el:band,kind:'rung',id:r.id,rungId:r.id,index:ri};
        el('path',{class:'lv-sep',d:`M0 ${y+h+.5}H${total}`},L.bands);

        const rail=newSig(),mine=binds.length;rungSigs.push({id:r.id,s:rail});
        const x0=M+G/2;
        wire(M,wy,x0,wy,rail);
        const res=series(r,r.logic,x0,wy,rail,sizes);
        const end=x0+sizes.get(r.logic).w;
        wire(end,wy,busX,wy,res);
        seriesGaps(r,r.logic,x0,wy,sizes,busX,M);
        r.out.forEach((o,i)=>output(r,o,i,busX,wy+outY[i],res));
        for(let i=0;i<r.out.length-1;i++){
          wire(busX,wy+outY[i],busX,wy+outY[i+1],res);
          dot(busX,wy+outY[i],res);
        }

        for(let i=mine;i<binds.length;i++)binds[i].live=rail;   /* a rung without a trace shows nothing live */

        /* margin: stays in place when the diagram is scrolled sideways */
        const m=el('g',{class:'lv-margin lv-item',tabindex:'-1',role:'button','aria-label':word('렁 ','Rung ')+(ri+1)+' '+noteOf(r)},marginLayer);
        const it={el:m,kind:'rung',id:r.id,rungId:r.id,index:ri,cx:M/2,cy:wy};
        m.__lv=it;items.push(it);byId.set(r.id,it);
        el('rect',{class:'lv-mbg',x:0,y:y+(head?head+2:0),width:M-1,height:h-(head?head+2:0)},m);
        if(head)el('rect',{class:'lv-mbg',x:0,y,width:M-1,height:head+2},m);
        el('rect',{class:'lv-selbar',x:0,y:y+1,width:3,height:h-1},m);
        if(geo.side){
          label(m,12,wy-17,String(ri+1).padStart(2,'0'),'lv-num');
          lines.forEach((t,i)=>{
            const cut=i===lines.length-1&&t.endsWith('\u2026');
            label(m,12,wy+4+i*15,t,'lv-comment',0,null,cut?r.comment:null);
          });
        }else{
          label(m,M/2-1,wy+4,String(ri+1),'lv-num lv-mid');
        }
        /* the comment line above its rung: a click edits it in place */
        const com=el('g',{class:'lv-item lv-com'+(r.comment?'':' empty'),tabindex:'-1',role:'button','aria-label':r.comment?word('주석: ','Comment: ')+noteOf(r):word(`렁 ${ri+1}에 주석 추가`,'Add a comment to rung '+(ri+1))},marginLayer);
        com.__lv={el:com,kind:'comment',id:'c:'+r.id,rungId:r.id,index:ri,y,h:head};
        el('rect',{class:'lv-combox',x:0,y:y+1,width:width,height:head},com);
        label(com,10,y+17,'// '+(noteOf(r)||word('주석 추가','Add a comment')),'lv-comment',width-24,geo.comFont);
        el('path',{class:'lv-rail',d:`M${M} ${y+(head?head+2:0)}V${y+h+1}`},m);
        if(head)el('path',{class:'lv-rail',d:`M${M} ${y}V${y+head+2}`,opacity:0},m);
        rungParts.set(r.id,{band,margin:m,y,h,wy,head});
        y+=h+1;
      });
      /* rails are continuous from the first rung to the last */
      if(rungs.length){
        const first=rungParts.get(rungs[0].id);
        el('path',{class:'lv-rail',d:`M${xr} ${first.y+first.head}V${y}`},L.wires);
      }
      const height=y+8;
      svg.textContent='';
      svg.appendChild(frag);
      svg.setAttribute('width',total);svg.setAttribute('height',height);
      svg.setAttribute('viewBox',`0 0 ${total} ${height}`);
      root.scrollLeft=sl;root.scrollTop=st;
      onScroll();

      sig=new Uint8Array(sigCount);
      for(const b of binds)b.last=-1;
      applyTrace();
      applySelection();
      drawIssues();
      const first=(selected&&byId.get(selected))||items[0];
      if(first)first.el.setAttribute('tabindex','0');
      if(hadFocus&&byId.has(hadFocus))byId.get(hadFocus).el.focus({preventScroll:true});
    }

    /* ---------- live state ---------- */
    function applyTrace(){
      const t=trace,nodes=(t&&t.node)||{},rung=(t&&t.rung)||{},outs=(t&&t.out)||{};
      sig.fill(0);
      for(const r of rungSigs)sig[r.s]=rung[r.id]!==undefined?1:0;
      /* ops are stored in drawing order, so every input is computed before it is read */
      for(const o of ops){
        if(o.or){let v=0;for(const s of o.or)v|=sig[s];sig[o.to]=v;}
        else{const n=nodes[o.id];sig[o.to]=sig[o.from]&&n&&n.on?1:0;}
      }
      for(const b of binds){
        let v;
        if(b.kind==='wire')v=sig[b.s];
        else if(b.kind==='contact'){
          const n=nodes[b.id];
          v=sig[b.s2]?2:(sig[b.live]&&n&&n.on?1:0);
        }else if(b.kind==='coil')v=(outs[b.id]??sig[b.s])?2:(b.held&&sig[b.live]&&state&&state.bits&&state.bits[b.held]?1:0);   /* dashed: a SET bit that stays on */
        else{
          const bank=sig[b.live]&&state&&(b.timer?state.t:state.c),rec=bank&&bank[b.a];
          v=(sig[b.s]?1:0)|(rec&&rec.on?2:0);
          const val=rec?Math.floor(b.timer?rec.v+1e-6:rec.v):0;
          if(val!==b.val){b.val=val;const txt=b.show(word('현재','NOW'),val);if(b.now.textContent!==txt)b.now.textContent=txt;}
        }
        if(v===b.last)continue;
        b.last=v;
        const c=b.e.classList;
        if(b.kind==='wire')c.toggle('on',v===1);
        else if(b.kind==='fb'){c.toggle('on',!!(v&1));c.toggle('done',!!(v&2));}
        else{c.toggle('on',v===2);c.toggle('cond',v===1);}
      }
    }

    /* ---------- selection, issues ---------- */
    let selEls=[];
    function applySelection(){
      for(const e of selEls)e.classList.remove('sel');
      selEls=[];
      const it=selected&&byId.get(selected);
      if(!it)return;
      const list=[it.el];
      if(it.kind==='rung')list.push(rungParts.get(it.id).band);
      for(const e of list){e.classList.add('sel');selEls.push(e);}
    }
    function roving(it){
      for(const e of svg.querySelectorAll('.lv-item[tabindex="0"]'))e.setAttribute('tabindex','-1');
      it.el.setAttribute('tabindex','0');
    }
    function drawIssues(){
      if(!markLayer)return;
      markLayer.textContent='';
      for(const e of svg.querySelectorAll('.lv-err,.lv-warn'))e.classList.remove('lv-err','lv-warn');
      for(const m of marginLayer.querySelectorAll('.lv-flag'))m.remove();
      const grouped=new Map();
      for(const s of issues){
        const it=(s.id&&byId.get(s.id))||byId.get(s.rungId);
        if(!it)continue;
        const g=grouped.get(it)||{error:false,text:[]};
        g.error=g.error||s.level==='error';g.text.push(s.message);
        grouped.set(it,g);
      }
      for(const [it,g] of grouped){
        const cls=g.error?'lv-err':'lv-warn';
        it.el.classList.add(cls);
        let x,y,parent;
        if(it.kind==='rung'){
          const p=rungParts.get(it.id);parent=it.el;
          x=geo.side?44:geo.M/2-1;y=geo.side?p.wy-22:p.wy+17;
        }else{
          parent=markLayer;
          const b=it.el.querySelector('.lv-box');
          x=+b.getAttribute('x')+8;y=+b.getAttribute('y')+7;
        }
        const f=el('g',{class:'lv-flag '+cls,transform:`translate(${x} ${y})`},parent);
        el('title',null,f).textContent=g.text.join('\n');
        el('path',{d:'M0 -5.5L6 4.5H-6Z'},f);
        el('path',{class:'lv-bang',d:'M0 -2V1M0 2.4V3.2'},f);
        f.__lv={el:it.el,kind:it.kind,id:it.id,rungId:it.rungId,index:it.index};
      }
    }

    /* ---------- events ---------- */
    function owner(t){
      while(t&&t!==root){if(t.__lv)return t.__lv;t=t.parentNode;}
      return null;
    }
    function payload(it,event){
      let side=it.side;
      if(it.kind==='node'||it.kind==='out'){
        const r=it.el.querySelector('.lv-box').getBoundingClientRect();
        side=event.clientX!==undefined&&event.type!=='keydown'?(event.clientX<r.left+r.width/2?'left':'right'):undefined;
      }
      return {kind:it.kind,rungId:it.rungId,id:it.id,index:it.index,side,event};
    }
    function choose(it,event){
      if(it.kind==='comment'){if(opt.onPick)opt.onPick({...payload(it,event),y:it.y,h:it.h,root});return}
      if(it.kind!=='gap'){
        selected=it.id;applySelection();
        const rec=byId.get(it.id);
        if(rec){roving(rec);rec.el.focus({preventScroll:true});}
      }
      if(opt.onPick)opt.onPick(payload(it,event));
    }
    function onClick(e){const it=owner(e.target);if(it)choose(it,e);}
    function onDbl(e){const it=owner(e.target);if(it&&it.kind!=='gap'&&it.kind!=='comment'&&opt.onOpen){e.preventDefault();opt.onOpen(payload(it,e));}}

    function neighbour(cur,key){
      let best=null,score=Infinity;
      for(const o of items){
        if(o===cur)continue;
        const dx=o.cx-cur.cx,dy=o.cy-cur.cy;let s;
        if(key==='ArrowLeft'||key==='ArrowRight'){
          const d=key==='ArrowRight'?dx:-dx;
          if(o.rungId!==cur.rungId||d<=4)continue;
          s=d+Math.abs(dy)*6;
        }else{
          const d=key==='ArrowDown'?dy:-dy;
          if(d<=4)continue;
          s=d*8+Math.abs(dx);
        }
        if(s<score){score=s;best=o;}
      }
      return best;
    }
    function reveal(it){
      const b=(it.kind==='rung'?it.el.querySelector('.lv-selbar'):it.el.querySelector('.lv-box')).getBoundingClientRect();
      const r=root.getBoundingClientRect();
      if(it.kind!=='rung'){
        const left=r.left+geo.M+2;
        if(b.left<left)root.scrollLeft-=left-b.left+8;
        else if(b.right>r.left+root.clientWidth)root.scrollLeft+=b.right-r.left-root.clientWidth+8;
      }
      if(b.top<r.top)root.scrollTop-=r.top-b.top+8;
      else if(b.bottom>r.top+root.clientHeight)root.scrollTop+=b.bottom-r.top-root.clientHeight+8;
    }
    function onKey(e){
      const it=owner(e.target);
      if(it&&it.kind==='comment'){if(e.key==='Enter'){e.preventDefault();choose(it,e)}return}
      if(!it||e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.key.startsWith('Arrow')){
        e.preventDefault();
        const n=neighbour(byId.get(it.id),e.key);
        if(n){choose(n,e);reveal(n);}
      }else if(e.key==='Enter'){
        e.preventDefault();selected=it.id;applySelection();
        if(opt.onOpen)opt.onOpen(payload(it,e));
      }else if(e.key===' '){e.preventDefault();choose(it,e);}
    }
    function onScroll(){if(marginLayer)marginLayer.setAttribute('transform',`translate(${root.scrollLeft} 0)`);
      if(markLayer)for(const f of markLayer.children)f.classList.toggle('lv-hidden',f.transform.baseVal[0].matrix.e<root.scrollLeft+geo.M+6);}
    root.addEventListener('click',onClick);
    root.addEventListener('dblclick',onDbl);
    root.addEventListener('keydown',onKey);
    root.addEventListener('scroll',onScroll,{passive:true});

    let frame=0;
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>{
      if(frame)return;
      frame=requestAnimationFrame(()=>{
        frame=0;
        const w=Math.round(root.clientWidth);
        if(program&&w&&w!==lastWidth)render();
      });
    }):null;
    if(observer)observer.observe(root);
    /* measured widths change once web-safe fallbacks give way to the real fonts */
    const unsubscribe=typeof EV_I18N==='object'&&EV_I18N?.onChange?.(()=>{
      svg.setAttribute('aria-label',word('래더 도면','Ladder diagram'));
      widths.clear();if(program)render();
    });
    if(document.fonts&&document.fonts.status!=='loaded')document.fonts.ready.then(()=>{widths.clear();if(program&&root.isConnected)render();});

    return {
      setProgram(p){program=p;render();},
      setTrace(t,s){trace=t||null;state=s||null;applyTrace();},
      select(id){
        selected=id||null;applySelection();
        const it=selected&&byId.get(selected);
        if(it){roving(it);if(root.contains(document.activeElement))it.el.focus({preventScroll:true});}
      },
      scrollTo(rungId){
        const p=rungParts.get(rungId);
        if(!p)return;
        if(root.scrollHeight>root.clientHeight+1)root.scrollTop=Math.max(0,p.y-4);
        else p.band.scrollIntoView({block:'nearest',inline:'nearest'});
        root.scrollLeft=0;
      },
      setIssues(list){issues=Array.isArray(list)?list.slice():[];drawIssues();onScroll();},
      destroy(){
        if(unsubscribe)unsubscribe();
        if(observer)observer.disconnect();
        if(frame)cancelAnimationFrame(frame);
        root.remove();program=null;
      }
    };
  }
  return {create};
})();
if(typeof module!=='undefined')module.exports=LadderView;
