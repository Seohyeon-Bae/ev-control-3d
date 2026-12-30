// Sculpted tool sets for the dark-slate and brushed-steel benches. mm, Z up, bench surface at z=0.
// Every part of a tool is merged by finish, so one instrument costs a handful of draw calls.
;(() => {
'use strict';
const pi=Math.PI,tau=2*pi,rad=pi/180;
const clamp01=t=>t<0?0:t>1?1:t,mix=(a,b,t)=>a+(b-a)*t;
const ease=(a,b,v)=>{const t=clamp01((v-a)/(b-a));return t*t*(3-2*t);};
const val=(v,x,y)=>typeof v==='function'?v(x,y):v;
function pose(x=0,y=0,z=0,rx=0,ry=0,rz=0){
 return new T.Matrix4().compose(new T.Vector3(x,y,z),
  new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'ZYX')),new T.Vector3(1,1,1));
}
const alongY=(x,y,z,rz=0,tilt=0)=>pose(x,y,z,-pi/2+tilt,0,rz);

/* ---------- plan outlines ---------- */
function area(p){
 let a=0;for(let i=0,j=p.length-1;i<p.length;j=i++)a+=p[j][0]*p[i][1]-p[i][0]*p[j][1];
 return a/2;
}
function circle(r,n=48,x=0,y=0,turn=0){
 return Array.from({length:n},(_,i)=>[x+r*Math.cos(turn+i*tau/n),y+r*Math.sin(turn+i*tau/n)]);
}
function slab(w,h,r,x=0,y=0,n=6){
 const out=[];
 for(let q=0;q<4;q++)for(let i=0;i<=n;i++){
  const a=(q+i/n)*pi/2;
  out.push([x+(q===0||q===3?1:-1)*(w/2-r)+r*Math.cos(a),y+(q<2?1:-1)*(h/2-r)+r*Math.sin(a)]);
 }
 return out;
}
function spline(points,n,closed=false){
 return new T.CatmullRomCurve3(points.map(p=>new T.Vector3(p[0],p[1],p[2]||0)),closed,'centripetal')
  .getPoints(n).slice(0,closed?n:n+1).map(v=>[v.x,v.y,v.z]);
}
// Piecewise monotone interpolation for lathe-like radii.
function table(rows){
 return x=>{
  if(x<=rows[0][0])return rows[0][1];
  for(let i=1;i<rows.length;i++)if(x<=rows[i][0]){
   const s=j=>{
    if(j<=0||j>=rows.length-1)return 0;
    const a=(rows[j][1]-rows[j-1][1])/(rows[j][0]-rows[j-1][0]),
     b=(rows[j+1][1]-rows[j][1])/(rows[j+1][0]-rows[j][0]);
    return a*b<=0?0:2*a*b/(a+b);
   };
   const h=rows[i][0]-rows[i-1][0],t=(x-rows[i-1][0])/h,u=t*t,v=u*t;
   return (2*v-3*u+1)*rows[i-1][1]+(v-2*u+t)*h*s(i-1)+(3*u-2*v)*rows[i][1]+(v-u)*h*s(i);
  }
  return rows[rows.length-1][1];
 };
}
// Add vertices where an outline crosses the given y values: moulded grooves need exact edges.
function splitY(pts,ys){
 const out=[];
 pts.forEach((p,i)=>{
  const q=pts[(i+1)%pts.length];out.push(p);
  ys.filter(y=>(y-p[1])*(y-q[1])<-1e-6).sort((a,b)=>(a-b)*(q[1]>p[1]?1:-1))
   .forEach(y=>out.push([mix(p[0],q[0],(y-p[1])/(q[1]-p[1])),y]));
 });
 return out;
}
function inset(pts,d){
 const n=pts.length;
 return pts.map((p,i)=>{
  const a=pts[(i+n-1)%n],b=pts[(i+1)%n];
  let ux=p[0]-a[0],uy=p[1]-a[1],vx=b[0]-p[0],vy=b[1]-p[1];
  const l=Math.hypot(ux,uy)||1,m=Math.hypot(vx,vy)||1;ux/=l;uy/=l;vx/=m;vy/=m;
  const k=val(d,p[0],p[1])/Math.max(.35,1+ux*vx+uy*vy);
  return [p[0]-(uy+vy)*k,p[1]+(ux+vx)*k];
 });
}
/* Signed distance outlines: blends forged necks, cuts jaws, and shapes foam pockets. */
const bar=(ax,ay,bx,by,ra,rb=ra)=>(x,y)=>{
 const dx=bx-ax,dy=by-ay,t=clamp01(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1));
 return Math.hypot(x-ax-t*dx,y-ay-t*dy)-mix(ra,rb,t);
};
const dot=(x,y,r)=>bar(x,y,x,y,r);
const rect=(cx,cy,w,h,r=0)=>(x,y)=>{
 const a=Math.abs(x-cx)-w/2+r,b=Math.abs(y-cy)-h/2+r;
 return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)-r;
};
const join=(k,...f)=>(x,y)=>f.map(g=>g(x,y)).reduce((a,b)=>{
 const h=k?Math.max(k-Math.abs(a-b),0)/k:0;return Math.min(a,b)-h*h*k/4;
});
const cut=(a,b)=>(x,y)=>Math.max(a(x,y),-b(x,y));
const spin=(f,cx,cy,a)=>(x,y)=>{
 const c=Math.cos(a),s=Math.sin(a),u=x-cx,v=y-cy;return f(c*u+s*v,c*v-s*u);
};
const poly=(P,grow=0)=>(px,py)=>{
 let d=1e9,ins=false;
 for(let i=0,j=P.length-1;i<P.length;j=i++){
  const [ax,ay]=P[i],[bx,by]=P[j],u=bx-ax,v=by-ay,t=clamp01(((px-ax)*u+(py-ay)*v)/(u*u+v*v)),q=(px-ax-t*u)**2+(py-ay-t*v)**2;
  if(q<d)d=q;if((ay>py)!==(by>py)&&px<u*(py-ay)/v+ax)ins=!ins;
 }
 return (ins?-1:1)*Math.sqrt(d)-grow;
};
function trace(f,x0,y0,x1,y1,step,tol=.035){
 const nx=Math.ceil((x1-x0)/step),ny=Math.ceil((y1-y0)/step),w=nx+1,g=new Float32Array(w*(ny+1));
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)g[j*w+i]=f(x0+i*step,y0+j*step)||1e-6;
 const next=new Map(),pt=new Map();
 function edge(a,b){
  const lo=Math.min(a,b),hi=Math.max(a,b),key=lo*2+(hi-lo===1?0:1);
  if(!pt.has(key)){
   const t=g[lo]/(g[lo]-g[hi]),i=lo%w,j=(lo-i)/w;
   pt.set(key,hi-lo===1?[x0+(i+t)*step,y0+j*step]:[x0+i*step,y0+(j+t)*step]);
  }
  return key;
 }
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const c=[j*w+i,j*w+i+1,(j+1)*w+i+1,(j+1)*w+i],ins=c.map(k=>g[k]<0),enter=[],leave=[];
  for(let e=0;e<4;e++){
   const a=ins[e],b=ins[(e+1)%4];
   if(a&&!b)enter.push(edge(c[e],c[(e+1)%4]));
   if(!a&&b)leave.push(edge(c[e],c[(e+1)%4]));
  }
  enter.forEach((k,q)=>next.set(k,leave[q]));
 }
 const loops=[];
 while(next.size){
  const loop=[];let k=next.keys().next().value;
  while(next.has(k)){loop.push(pt.get(k));const n=next.get(k);next.delete(k);k=n;}
  loops.push(loop);
 }
 loops.sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)));
 let p=loops[0];if(area(p)<0)p.reverse();
 const keep=new Uint8Array(p.length),half=p.length>>1;
 function thin(a,b){
  const A=p[a],B=p[b%p.length],l=Math.hypot(B[0]-A[0],B[1]-A[1])||1;let far=tol,at=-1;
  for(let i=a+1;i<b;i++){
   const d=Math.abs((B[0]-A[0])*(p[i][1]-A[1])-(B[1]-A[1])*(p[i][0]-A[0]))/l;
   if(d>far){far=d;at=i;}
  }
  keep[a]=1;if(at>0){thin(a,at);thin(at,b);}
 }
 thin(0,half);thin(half,p.length);
 p=p.filter((_,i)=>keep[i]);
 // Drop slivers that would spike when the outline is offset for a chamfer.
 return p.filter((q,i)=>{const r=p[(i+1)%p.length];return Math.hypot(q[0]-r[0],q[1]-r[1])>.12;});
}

/* ---------- surface finishes ---------- */
function noise(seed){let s=seed;return()=>(s=(s*16807)%2147483647)/2147483647;}
function canvas(w,h,draw,color=true){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);if(color)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
// Height sheets are drawn once per page; every tool set wraps them in textures of its own.
const sheets=new Map();
function grain(size,seed,fill){
 if(!sheets.has(seed)){
  const rnd=noise(seed),c=document.createElement('canvas');c.width=c.height=size;
  const x=c.getContext('2d'),img=x.createImageData(size,size),h=new Float32Array(size*size);fill(h,size,rnd);
  for(let i=0;i<h.length;i++){const v=Math.max(0,Math.min(255,h[i]));img.data[4*i]=img.data[4*i+1]=img.data[4*i+2]=v;img.data[4*i+3]=255;}
  x.putImageData(img,0,0);sheets.set(seed,c);
 }
 const t=new T.CanvasTexture(sheets.get(seed));t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t;
}
// Tiling value noise, 0 to 1, with separate cell counts along U and V.
function cloud(n,rnd,cu,cv=cu,oct=3){
 const out=new Float32Array(n*n);let amp=1,sum=0;
 for(let o=0;o<oct;o++,cu*=2,cv*=2,amp*=.5){
  const g=Float32Array.from({length:cu*cv},()=>rnd());sum+=amp;
  const ax=Array.from({length:n},(_,x)=>{const u=x/n*cu,i=u|0,f=u-i;return [i,(i+1)%cu,f*f*(3-2*f)];});
  for(let y=0;y<n;y++){
   const v=y/n*cv,j=v|0,f=v-j,s=f*f*(3-2*f),a=j*cu,b=(j+1)%cv*cu;
   for(let x=0;x<n;x++){const [i,k,r]=ax[x],p=g[a+i]+(g[a+k]-g[a+i])*r,q=g[b+i]+(g[b+k]-g[b+i])*r;out[y*n+x]+=amp*(p+(q-p)*s);}
  }
 }
 for(let i=0;i<out.length;i++)out[i]/=sum;return out;
}
const SKIN={
 // Fine spark finish on the mould and slight differences in gloss over the soft inserts.
 microMould:[220,(h,n,rnd)=>{
  const a=cloud(n,rnd,176,196,2),b=cloud(n,rnd,9,16,3);
  for(let i=0;i<h.length;i++)h[i]=195+78*(a[i]-.5)+32*(b[i]-.5)+42*(rnd()-.5);
 }],
 microGrip:[221,(h,n,rnd)=>{
  const a=cloud(n,rnd,156,236,2),b=cloud(n,rnd,11,19,3);
  for(let i=0;i<h.length;i++){
   const x=Math.abs((((i%n+.5)/n*4+.5)%1-.5)*9.5),y=(1-((i/n|0)+.5)/n)*80.4,d=Math.min(Math.abs(y-41),Math.abs(y-60.8));
   const edge=Math.min(Math.hypot(x-1.95,Math.max(0,d-5))-1.25,Math.max(x-2,d-.91));
   h[i]=177+48*ease(.1,-.14,edge)-42*Math.max(0,1-Math.abs(edge-.13)*6)+72*(a[i]-.5)+34*(b[i]-.5)+38*(rnd()-.5);
  }
 }],
 // Lengthwise grind in the anodised tracks, interrupted by short handling marks.
 ruleGrain:[222,(h,n,rnd)=>{
  const a=cloud(n,rnd,5,250,2),b=cloud(n,rnd,6,16,3);
  for(let i=0;i<h.length;i++)h[i]=193+83*(a[i]-.5)+36*(b[i]-.5)+25*(rnd()-.5);
  for(let i=0;i<230;i++){
   let x=rnd()*n,y=rnd()*n;const slope=(rnd()-.5)*(i<210?.04:1),l=10+rnd()*96,v=(rnd()-.42)*85;
   for(let j=0;j<l;j++,x++,y+=slope)h[((y+n)|0)%n*n+(x|0)%n]+=v*Math.sin(j*pi/l);
  }
 }],
 // Surface-ground steel: fine broken lines a tenth of a millimetre apart
 grind:[201,(h,n,rnd)=>{
  const c=cloud(n,rnd,3,4,3),seg=cloud(n,rnd,5,128,1),l=Float32Array.from({length:n},()=>rnd()-.5);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x;h[i]=208+46*(.7*l[y]+.3*l[(y+1)%n])*(.35+seg[i])+34*(c[i]-.5)+8*(rnd()-.5);}}],
 // Polished steel that has been handled: soft smudges and hairline scratches
 worn:[202,(h,n,rnd)=>{
  const c=cloud(n,rnd,4,4,4);for(let i=0;i<h.length;i++)h[i]=196+84*(c[i]-.5)+5*(rnd()-.5);
  for(let k=0;k<150;k++){let x=rnd()*n,y=rnd()*n,d=rnd()*pi;const v=(rnd()<.7?1:-1)*(8+20*rnd()),L=12+rnd()*80,w=(rnd()-.5)*.01;
   for(let j=0;j<L;j++,d+=w){x+=Math.cos(d);y+=Math.sin(d);h[((y|0)+n)%n*n+((x|0)+n)%n]+=v*Math.sin(j/L*pi);}}}],
 // Chemical blacking and satin bead finish
 mottle:[203,(h,n,rnd)=>{const c=cloud(n,rnd,9,9,4),f=cloud(n,rnd,170,170,1);for(let i=0;i<h.length;i++)h[i]=200+70*(c[i]-.5)+48*(f[i]-.5)+10*(rnd()-.5);}],
 tarnish:[204,(h,n,rnd)=>{const c=cloud(n,rnd,5,5,4),d=cloud(n,rnd,26,26,2);for(let i=0;i<h.length;i++)h[i]=226+72*(c[i]-.5)-70*Math.max(0,d[i]-.62);}],
 // Old plated caps: pressed parts carry no brushed grain, only cloudy tarnish, specks and stray scratches every way round
 aged:[208,(h,n,rnd)=>{
  const c=cloud(n,rnd,9,9,4),d=cloud(n,rnd,34,34,2),f=cloud(n,rnd,150,150,1);
  for(let i=0;i<h.length;i++)h[i]=184+150*(c[i]-.5)-210*Math.max(0,d[i]-.58)+26*(f[i]-.5);
  for(let k=0;k<1700;k++){let x=rnd()*n,y=rnd()*n,a=rnd()*tau;const deep=rnd()<.42,v=deep?-(34+70*rnd()):26+64*rnd()*rnd(),L=5+rnd()*rnd()*105,w=(rnd()-.5)*.03;
   for(let j=0;j<L;j++,a+=w){x+=Math.cos(a);y+=Math.sin(a);const q=((y|0)+n)%n*n+((x|0)+n)%n,e=v*Math.sin((j+.5)/L*pi);h[q]+=e;if(deep)h[((y|0)+n+1)%n*n+((x|0)+n)%n]-=e*.45;}}
  for(let k=0;k<420;k++){const x=rnd()*n|0,y=rnd()*n|0,v=30+60*rnd(),r=rnd()<.8?1:2;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(i*i+j*j<=r*r)h[(y+j+n)%n*n+(x+i+n)%n]-=v;}}],
 // Sheen of the same caps, the other way round: rubbed metal is smooth, tarnish and scratch floors are dull
 agedSheen:[209,(h,n)=>{const d=sheets.get(208).getContext('2d').getImageData(0,0,n,n).data;for(let i=0;i<h.length;i++)h[i]=236-150*ease(.38,.86,d[4*i]/255);}],
 // Soft moulded elastomer: closed matt grain about 0.2 mm across
 matte:[205,(h,n,rnd)=>{const f=cloud(n,rnd,120,120,2),c=cloud(n,rnd,6,6,3);for(let i=0;i<h.length;i++)h[i]=208+92*(f[i]-.5)+22*(c[i]-.5);}],
 // Spark-eroded mould texture on hard plastics
 edm:[206,(h,n,rnd)=>{const f=cloud(n,rnd,210,210,1),c=cloud(n,rnd,5,5,3);for(let i=0;i<h.length;i++)h[i]=214+58*(f[i]-.5)+24*(c[i]-.5);}],
 // Black nickel over a belt-ground face: long uneven strokes along the tool, rubbed bright here and there, with a few cross scratches
 brushed:[210,(h,n,rnd)=>{
  const c=cloud(n,rnd,4,3,4),seg=cloud(n,rnd,190,7,2),hair=cloud(n,rnd,256,3,1),rub=cloud(n,rnd,11,5,3);
  for(let i=0;i<h.length;i++)h[i]=196+54*(seg[i]-.5)+30*(hair[i]-.5)+50*(c[i]-.5)+70*Math.max(0,rub[i]-.6)+7*(rnd()-.5);
  for(let k=0;k<420;k++){let x=rnd()*n,y=rnd()*n;const d=rnd()<.8?pi/2+(rnd()-.5)*.16:rnd()*pi,v=rnd()<.68?18+52*rnd():-(16+34*rnd()),L=14+rnd()*rnd()*190;
   for(let j=0;j<L;j++){x+=Math.cos(d);y+=Math.sin(d);h[((y|0)+n)%n*n+((x|0)+n)%n]+=v*Math.sin(j/L*pi);}}}],
 // Leather-grained elastomer: rounded grains near half a millimetre across, closed creases between
 leathery:[211,(h,n,rnd)=>{
  pebbles(2500,96,226)(h,n,rnd);const f=cloud(n,rnd,128,128,2),c=cloud(n,rnd,6,6,3);for(let i=0;i<h.length;i++)h[i]+=44*(f[i]-.5)+26*(c[i]-.5);}],
 // Bead-blasted and blacked plate: tight grit with paler points where handling has rubbed it
 blasted:[212,(h,n,rnd)=>{
  const f=cloud(n,rnd,200,200,1),g=cloud(n,rnd,96,96,2),c=cloud(n,rnd,5,5,4);
  for(let i=0;i<h.length;i++)h[i]=176+88*(f[i]-.5)+58*(g[i]-.5)+48*(c[i]-.5)+(rnd()<.012?44*rnd():0);
  for(let k=0;k<70;k++){let x=rnd()*n,y=rnd()*n;const d=rnd()*pi,v=14+30*rnd(),L=8+rnd()*70;for(let j=0;j<L;j++){x+=Math.cos(d);y+=Math.sin(d);h[((y|0)+n)%n*n+((x|0)+n)%n]+=v*Math.sin(j/L*pi);}}}],
 // Dipped vinyl: glossy, very slightly uneven
 peel:[207,(h,n,rnd)=>{const f=cloud(n,rnd,15,15,2),c=cloud(n,rnd,4,4,3);for(let i=0;i<h.length;i++)h[i]=206+46*(f[i]-.5)+48*(c[i]-.5);}]
};
// Rounded cells, tiled: moulded elastomer.
function pebbles(count,lo,hi){
 return (h,n,rnd)=>{
  const p=Array.from({length:count},()=>[rnd()*n,rnd()*n]),m=Math.ceil(Math.sqrt(count)),cell=n/m;
  const bins=Array.from({length:m*m},()=>[]);
  for(const q of p)bins[Math.min(m-1,q[1]/cell|0)*m+Math.min(m-1,q[0]/cell|0)].push(q);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   let a=1e9,b=1e9;const bx=x/cell|0,by=y/cell|0;
   for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)for(const q of bins[(by+j+m)%m*m+(bx+i+m)%m]){
    let dx=Math.abs(x-q[0]),dy=Math.abs(y-q[1]);dx=Math.min(dx,n-dx);dy=Math.min(dy,n-dy);
    const d=dx*dx+dy*dy;if(d<a){b=a;a=d;}else if(d<b)b=d;
   }
   h[y*n+x]=mix(lo,hi,ease(0,.55,(Math.sqrt(b)-Math.sqrt(a))/cell));
  }
 };
}
function speckle(lo,hi){return (h,n,rnd)=>{for(let i=0;i<h.length;i++)h[i]=mix(lo,hi,.5*rnd()+.5*rnd());};}
const STORE=new Map(),keep=(k,make)=>{if(!STORE.has(k))STORE.set(k,make());return STORE.get(k);};
function finishes(alloy){
 const skin=k=>keep('skin.'+k,()=>grain(512,...SKIN[k]));
 const make=(color,roughness,map,bump,extra)=>{
  const m=new T.MeshStandardMaterial({color,roughness,...extra});
  if(map){m.roughnessMap=map;if(bump){m.bumpMap=map;m.bumpScale=bump;}}
  return m;
 };
 const coat=(k,bump,gain)=>(c,r,m)=>{const q=alloy(c,Math.min(1,r*gain),m);q.roughnessMap=skin(k);if(bump){q.bumpMap=skin(k);q.bumpScale=bump;}return q;};
 return {
  skin,make,get fine(){return skin('edm');},
  rubber:(c,r=.92)=>make(c,Math.min(1,r*1.08),skin('matte'),.55),
  plastic:(c,r=.62)=>make(c,Math.min(1,r*1.12),skin('edm'),.2),
  gloss:(c,r=.24)=>make(c,r),
  dipped:(c,r=.28)=>make(c,r*1.2,skin('peel'),.16),
  metal:coat('grind',.1,1.2),polish:coat('worn',0,1.28),black:coat('mottle',.3,1.18)
 };
}

// Yarns that really stand up. Once the cloth is close enough for single yarns to show, each cloth triangle in view is cut
// into a fine triangular net and every point is pushed out along the normal by the height of the weave, so crowns overlap,
// hide the hollows behind them and break the outline of the hem. From further away the plain cloth is drawn as before.
const nets=new Map();
function net(n){
 if(!nets.has(n)){const p=[],ix=[],at=(i,j)=>i*(2*n+3-i)/2+j;
  for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++)p.push(1-(i+j)/n,i/n,j/n);
  for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){ix.push(at(i,j),at(i+1,j),at(i,j+1));if(j<n-i-1)ix.push(at(i+1,j),at(i+1,j+1),at(i,j+1));}
  nets.set(n,[p,ix]);}
 return nets.get(n);
}
function raise(base,q){
 const N=q.p.length/9,S=27,all=new Float32Array(N*S),mid=new Float32Array(N*6),mat=base.material.userData.relief();
 for(let i=0;i<N;i++){
  const o=i*S,a=q.p,e=i*9;
  for(let k=0;k<3;k++){for(let c=0;c<3;c++){all[o+4*k+c]=a[e+3*k+c];all[o+12+4*k+c]=q.n[e+3*k+c];mid[i*6+c]+=a[e+3*k+c]/3;mid[i*6+3+c]+=q.n[e+3*k+c]/3;}
   all[o+4*k+3]=q.t[i*6+2*k];all[o+15+4*k]=q.t[i*6+2*k+1];const t=q.c[i*3+k];all[o+24+k]=t===undefined?1:t.length?t[0]:t;}
 }
 const buf=new T.InstancedInterleavedBuffer(new Float32Array(N*S),S,1).setUsage(T.DynamicDrawUsage),lod=new T.Object3D(),M=new T.Matrix4(),levels=[8,13,20].map(n=>{
  const g=new T.InstancedBufferGeometry(),[p,ix]=net(n);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);
  ['a0','a1','a2','b0','b1','b2'].forEach((k,i)=>g.setAttribute(k,new T.InterleavedBufferAttribute(buf,4,4*i)));g.setAttribute('tone',new T.InterleavedBufferAttribute(buf,3,24));
  base.geometry.computeBoundingBox();base.geometry.computeBoundingSphere();g.boundingBox=base.geometry.boundingBox;g.boundingSphere=base.geometry.boundingSphere;g.instanceCount=0;
  const m=new T.Mesh(g,mat);m.receiveShadow=true;m.visible=false;m.raycast=()=>{};Object.defineProperty(m,'castShadow',{get:()=>false,set(){}});lod.add(m);return [n,m];});
 let key='';const rig=base.material.userData.rig,eye=new T.Vector3(),toObject=new T.Matrix4();lod.name='raisedWeave';lod.isLOD=lod.autoUpdate=true;
 if(rig)for(const [,m] of levels)m.frustumCulled=false;
 lod.update=cam=>{
  const tall=typeof renderer==='undefined'?0:renderer.domElement.height,flat=cam.isOrthographicCamera,fine=cam.userData.fine??(flat?tall*cam.zoom/(cam.top-cam.bottom):0),on=fine>5.5&&base.visible;
  if(on){
   M.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(base.matrixWorld);const e=M.elements,now=e.map(v=>v.toPrecision(7)).join()+(rig?rig.version:'');
   if(now!==key){key=now;
    // Keep faces turned to the eye whose middle lies in or just outside the picture
    const at=rig?rig.place(mid,lod):mid,zx=e[2],zy=e[6],zz=e[10],zl=Math.hypot(zx,zy,zz),mx=6*Math.hypot(e[0],e[4],e[8]),my=6*Math.hypot(e[1],e[5],e[9]),out=buf.array;let n=0;
    if(!flat)eye.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(toObject.copy(base.matrixWorld).invert());
    for(let i=0;i<N;i++){const j=i*6,x=at[j],y=at[j+1],z=at[j+2],w=e[3]*x+e[7]*y+e[11]*z+e[15];
     if(Math.abs(e[0]*x+e[4]*y+e[8]*z+e[12])>mx+w||Math.abs(e[1]*x+e[5]*y+e[9]*z+e[13])>my+w)continue;
     if(flat){if((at[j+3]*zx+at[j+4]*zy+at[j+5]*zz)/zl>.35)continue;}
     else{const a=eye.x-x,b=eye.y-y,c=eye.z-z;if((at[j+3]*a+at[j+4]*b+at[j+5]*c)/Math.hypot(a,b,c)<-.35)continue;}
     out.set(all.subarray(i*S,i*S+S),n++*S);}
    buf.clearUpdateRanges?.();buf.addUpdateRange?.(0,n*S);buf.needsUpdate=true;
    let pick=fine>11?2:fine>7.5?1:0;while(pick&&n*levels[pick][0]**2>1.1e6)pick--;
    levels.forEach(([,m],i)=>{m.visible=i===pick;m.geometry.instanceCount=n;});
    mat.userData.blur.value=[3,2.4,1.7][pick];mat.userData.rise.value=DUCK_RISE*ease(5.5,8,fine);}
  }else if(key){key='';for(const [,m] of levels)m.visible=false;}
  // The flat cloth stays as a lining a third of a millimetre behind, closing the seams where sharp folds part
  base.material.polygonOffset=on;base.material.polygonOffsetFactor=on?1.5:0;base.material.polygonOffsetUnits=on?(flat?1100:500):0;
 };
 base.parent.add(lod);
}

/* ---------- mesh builder ---------- */
function sculpt(parent,name,x,y,z,deg=0){
 const root=new T.Group();root.name=name;root.position.set(x,y,z);root.rotation.z=deg*rad;parent.add(root);
 const bins=new Map(),marks=[];
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),e=new T.Vector3();
 // Faces sharing a position are smoothed only within the crease angle.
 function emit(mat,P,F,o={}){
  if(!F.length)return;
  if(!bins.has(mat))bins.set(mat,{p:[],n:[],t:[],c:[]});
  const out=bins.get(mat),limit=Math.cos((o.crease??34)*rad),M=o.at,fn=[],ids=[],near=new Map(),key=[];
  const V=M?P.map(p=>{a.set(p[0],p[1],p[2]).applyMatrix4(M);return [a.x,a.y,a.z];}):P;
  V.forEach((p,i)=>{key[i]=Math.round(p[0]*500)+','+Math.round(p[1]*500)+','+Math.round(p[2]*500);});
  for(const f of F){
   a.fromArray(V[f[0]]);b.fromArray(V[f[1]]).sub(a);c.fromArray(V[f[2]]).sub(a);e.crossVectors(b,c);
   const l=e.length();if(l<1e-7)continue;
   const q=fn.length;fn.push([e.x,e.y,e.z,l]);ids.push(f);
   for(const v of f){const k=key[v];if(!near.has(k))near.set(k,[]);near.get(k).push(q);}
  }
  ids.forEach((f,q)=>{
   const n=fn[q],ax=Math.abs(n[0]),ay=Math.abs(n[1]),az=Math.abs(n[2]);
   for(const v of f){
    let X=0,Y=0,Z=0;
    for(const r of near.get(key[v])){
     const m=fn[r];
     if((m[0]*n[0]+m[1]*n[1]+m[2]*n[2])>=limit*m[3]*n[3]){X+=m[0];Y+=m[1];Z+=m[2];}
    }
    const l=Math.hypot(X,Y,Z)||1,p=V[v];
    out.p.push(p[0],p[1],p[2]);out.n.push(X/l,Y/l,Z/l);if(mat.vertexColors)out.c.push(o.tint?o.tint(P[v],v):1);
    if(o.uv){const t=o.uv(P[v],v);out.t.push(t[0],t[1]);}
    else if(az>=ax&&az>=ay)out.t.push(p[0]/24,p[1]/24);
    else if(ax>=ay)out.t.push(p[1]/24,p[2]/24);
    else out.t.push(p[0]/24,p[2]/24);
   }
  });
 }
 // Rings of equal length become a skin; per-row finishes, automatic outward winding.
 function loft(mat,rings,o={}){
  const n=rings[0].length,P=rings.flat(),rows=[];let vol=0;
  const tri=(i,j,k)=>{const A=P[i],B=P[j],C=P[k];
   vol+=A[0]*(B[1]*C[2]-B[2]*C[1])+A[1]*(B[2]*C[0]-B[0]*C[2])+A[2]*(B[0]*C[1]-B[1]*C[0]);return [i,j,k];};
  for(let r=1;r<rings.length;r++){
   const row=[];rows.push(row);
   for(let i=0;i<n;i++){
    const j=(i+1)%n,p=(r-1)*n,q=r*n;
    if(o.zig&&(i+r)%2)row.push(tri(p+i,p+j,q+i),tri(p+j,q+j,q+i));
    else row.push(tri(p+i,p+j,q+j),tri(p+i,q+j,q+i));
   }
  }
  const caps=[rings[0],rings[rings.length-1]].map((ring,s)=>{
   const m=P.length,row=[],off=s*(rings.length-1)*n;
   P.push([0,1,2].map(k=>ring.reduce((v,p)=>v+p[k],0)/n));
   for(let i=0;i<n;i++)row.push(s?tri(m,off+i,off+(i+1)%n):tri(m,off+(i+1)%n,off+i));
   return row;
  });
  const flip=(vol<0)!==!!o.invert,groups=new Map();
  const add=(m,fs)=>{if(!m)return;if(!groups.has(m))groups.set(m,[]);groups.get(m).push(...fs);};
  rows.forEach((r,i)=>add(o.mats?.[i]||mat,r));
  if(o.start)add(o.start===true?mat:o.start,caps[0]);
  if(o.end)add(o.end===true?mat:o.end,caps[1]);
  for(const [m,f] of groups)emit(m,P,flip?f.map(t=>[t[0],t[2],t[1]]):f,o);
 }
 function face(mat,outer,holes,z,up=true,o={}){
  const v=l=>l.map(p=>new T.Vector2(p[0],p[1])),P=[outer,...holes].flat().map(p=>[p[0],p[1],p[2]??z]);
  const F=T.ShapeUtils.triangulateShape(v(outer),holes.map(v));
  emit(mat,P,F.map(f=>{
   const [A,B,C]=f.map(i=>P[i]),s=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);
   return s>0===up?f:[f[0],f[2],f[1]];
  }),o);
 }
 // A plan outline raised through [inset, z, finish] steps, with chamfered bores and floored pockets.
 function skin(mat,pts,steps,o={}){
  const ring=(p,s,k)=>inset(p,typeof s[0]==='function'?(x,y)=>k*s[0](x,y):k*s[0]).map((q,i)=>[q[0],q[1],val(s[1],p[i][0],p[i][1])]);
  const R=steps.map(s=>ring(pts,s,1));
  loft(mat,R,{...o,mats:steps.slice(1).map(s=>s[2])});
  const tops=[],bottoms=[];
  for(const h of [...(o.holes||[]),...(o.pits||[])]){
   const H=h.steps.map(s=>ring(h.pts,s,-1));
   loft(h.mat||mat,H,{...o,mats:h.steps.slice(1).map(s=>s[2]),invert:true});
   tops.push(H[0]);
   if((o.holes||[]).includes(h))bottoms.push(H[H.length-1]);
   else if(h.floor!==null)face(h.floor||h.mat||mat,H[H.length-1],[],0,true,o);
  }
  if(o.top!==null)face(o.top||mat,R[R.length-1],tops,0,true,{...o,uv:o.topUV});
  if(o.base!==null)face(mat,R[0],bottoms,0,false,o);
 }
 // Radius profile [r, z] around Z.
 function turn(mat,prof,at,n=32,o={}){
  loft(mat,prof.map(([r,z])=>circle(Math.max(r,.001),n).map(p=>[p[0],p[1],z])),{at,...o,mats:prof.slice(1).map(p=>p[2])});
 }
 function box(mat,x,y,z,w,d,h,at,bev=.2){
  const m=pose(x,y,z);if(at)m.premultiply(at);
  const p=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]],q=Math.min(bev,h/3,w/3,d/3);
  skin(mat,p,[[0,-h/2],[0,h/2-q],[q,h/2]],{at:m});
 }
 function cable(mat,path,r,n=140,sides=12){
  let q=spline(path,90);
  // Relax the lay so silicone never kinks; both ends stay in line with their boots.
  for(let k=0;k<14;k++)q=q.map((p,i)=>i<5||i>q.length-6?p:p.map((v,j)=>(q[i-1][j]+2*v+q[i+1][j])/4));
  const curve=new T.CatmullRomCurve3(q.map(p=>new T.Vector3(...p)),false,'centripetal'),get=curve.getPoint.bind(curve);
  curve.getPoint=(t,o)=>{const v=get(t,o);v.z=Math.max(r,v.z);return v;};
  const g=new T.TubeGeometry(curve,n,r,sides),i=g.index.array,out=bins.get(mat)||{p:[],n:[],t:[]};bins.set(mat,out);
  for(const k of i){
   for(const [to,at] of [[out.p,g.attributes.position],[out.n,g.attributes.normal]])to.push(at.getX(k),at.getY(k),at.getZ(k));
   out.t.push(g.attributes.uv.getX(k)*20,g.attributes.uv.getY(k));
  }
  g.dispose();
 }
 // Printed or etched marks share one atlas. `bend` wraps the print around a barrel along local Y.
 function mark(text,w,h,at,o={}){marks.push({text,w,h,at,...o});}
 function done(){
  for(const [mat,q] of bins){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(q.p,3));
   g.setAttribute('normal',new T.Float32BufferAttribute(q.n,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(q.t,2));
   if(mat.vertexColors)g.setAttribute('color',new T.Float32BufferAttribute(q.c.flatMap(v=>v.length?v:[v,v,v]),3));
   const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=!mat.userData.flush;m.raycast=()=>{};
   if(mat.transparent)m.renderOrder=3;
   root.add(m);if(mat.userData.relief)raise(m,q);
  }
  bins.clear();
  if(marks.length){
   const W=1024,k=18;let x=4,y=4,row=0;
   for(const m of marks){
    m.pw=Math.ceil(m.w*k);m.ph=Math.ceil(m.h*k);
    if(x+m.pw+4>W){x=4;y+=row+6;row=0;}
    m.px=x;m.py=y;x+=m.pw+6;row=Math.max(row,m.ph);
   }
   const H=Math.ceil((y+row+4)/64)*64;
   const map=canvas(W,H,c=>{
    c.textAlign='center';c.textBaseline='middle';
    for(const m of marks){
     c.save();c.translate(m.px+m.pw/2,m.py+m.ph/2);c.fillStyle=c.strokeStyle=m.color||'#e9edf0';
     if(m.draw)m.draw(c,k);
     else{c.font=(m.weight||'bold')+' '+m.h*k*.92+'px Arial, sans-serif';c.fillText(m.text,0,m.h*k*.05,m.pw);}
     c.restore();
    }
   });
   const mat=new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.55,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
   mat.userData.flush=true;
   for(const m of marks){
    const n=m.bend?8:1,P=[],F=[],uv=[];
    for(let i=0;i<=n;i++)for(let j=0;j<2;j++){
     const u=(i/n-.5)*m.w,v=(j-.5)*m.h,s=m.bend?u/m.bend:0;
     P.push(m.bend?[m.bend*Math.sin(s),v,m.bend*(Math.cos(s)-1)]:[u,v,0]);
     uv.push([(m.px+m.pw*i/n)/W,1-(m.py+m.ph*(1-j))/H]);
     if(i<n&&!j){const q=2*i;F.push([q,q+2,q+3],[q,q+3,q+1]);}
    }
    emit(mat,P,F,{at:m.at,uv:(_,i)=>uv[i]});
   }
   marks.length=0;done();
  }
  return root;
 }
 // Cuts a round opening through whatever this finish already covers; the eyelet rim hides the cut edge.
 function pierce(mat,x,y,r,zmin=-1e9,zmax=1e9){
  const q=bins.get(mat),P=[],N=[],U=[],C=[],tinted=mat.vertexColors;if(!q)return;
  const near=v=>{let ins=false,d=1e9;for(let i=0;i<3;i++){const a=v[i],b=v[(i+1)%3],ex=b[0]-a[0],ey=b[1]-a[1],k=clamp01(((x-a[0])*ex+(y-a[1])*ey)/(ex*ex+ey*ey||1));d=Math.min(d,Math.hypot(a[0]+ex*k-x,a[1]+ey*k-y));if((a[1]>y)!==(b[1]>y)&&x<ex*(y-a[1])/ey+a[0])ins=!ins;}return ins?0:d;};
  const put=v=>v.forEach(p=>{P.push(p[0],p[1],p[2]);N.push(p[3],p[4],p[5]);U.push(p[6],p[7]);if(tinted)C.push(p[8]);});
  const split=(v,n)=>{
   if(near(v)>r)return put(v);
   if(!n){if(Math.hypot((v[0][0]+v[1][0]+v[2][0])/3-x,(v[0][1]+v[1][1]+v[2][1])/3-y)>r)put(v);return;}
   const h=(a,b)=>a.map((c,i)=>(c+b[i])/2),a=h(v[0],v[1]),b=h(v[1],v[2]),c=h(v[2],v[0]);
   split([v[0],a,c],n-1);split([a,v[1],b],n-1);split([c,b,v[2]],n-1);split([a,b,c],n-1);};
  for(let i=0;i<q.p.length;i+=9){
   const p=q.p,x0=p[i]-x,x1=p[i+3]-x,x2=p[i+6]-x,y0=p[i+1]-y,y1=p[i+4]-y,y2=p[i+7]-y;
   if(x0>r&&x1>r&&x2>r||x0<-r&&x1<-r&&x2<-r||y0>r&&y1>r&&y2>r||y0<-r&&y1<-r&&y2<-r){
    for(let k=0;k<9;k++){P.push(p[i+k]);N.push(q.n[i+k]);}for(let k=0;k<6;k++)U.push(q.t[i/3*2+k]);if(tinted)for(let k=0;k<3;k++)C.push(q.c[i/3+k]);continue;}
   const v=[0,1,2].map(k=>[...q.p.slice(i+3*k,i+3*k+3),...q.n.slice(i+3*k,i+3*k+3),...q.t.slice(i/3*2+2*k,i/3*2+2*k+2),tinted?q.c[i/3+k]:1]);
   if(Math.min(v[0][2],v[1][2],v[2][2])<zmin||Math.max(v[0][2],v[1][2],v[2][2])>zmax||near(v)>r)put(v);else split(v,4);
  }
  q.p=P;q.n=N;q.t=U;q.c=C;
 }
 return {root,emit,loft,face,skin,turn,box,cable,mark,pierce,done};
}
// Planar print area: a canvas drawn in millimetres, Y up.
function print(x0,y0,w,h,px,draw,opts={}){
 const k=px/w,map=canvas(px,Math.round(h*k),c=>{
  c.textAlign='center';c.textBaseline='middle';c.lineCap='round';
  const pen={
   c,k,X:x=>(x-x0)*k,Y:y=>(y0+h-y)*k,
   text(s,x,y,size,color='#e8ecef',weight='bold',max){
    c.fillStyle=color;c.font=weight+' '+size*k*1.38+'px Arial, sans-serif';
    c.fillText(s,pen.X(x),pen.Y(y)+size*k*.06,max?max*k:undefined);
   },
   rect(x,y,a,b,color,r=0){c.fillStyle=color;c.beginPath();c.roundRect(pen.X(x-a/2),pen.Y(y+b/2),a*k,b*k,r*k);c.fill();},
   frame(x,y,a,b,color,lw,r=0){c.strokeStyle=color;c.lineWidth=lw*k;c.beginPath();c.roundRect(pen.X(x-a/2),pen.Y(y+b/2),a*k,b*k,r*k);c.stroke();},
   arc(x,y,r,a0,a1,color,lw){c.strokeStyle=color;c.lineWidth=lw*k;c.beginPath();c.arc(pen.X(x),pen.Y(y),r*k,a0,a1);c.stroke();},
   line(pts,color,lw){c.strokeStyle=color;c.lineWidth=lw*k;c.beginPath();pts.forEach((p,i)=>c[i?'lineTo':'moveTo'](pen.X(p[0]),pen.Y(p[1])));c.stroke();}
  };
  draw(pen);
 });
 const mat=new T.MeshStandardMaterial({map,roughness:.58,...opts});
 return {mat,uv:p=>[(p[0]-x0)/w,(p[1]-y0)/h]};
}
const SEG={'0':'abcdef','1':'bc','2':'abged','3':'abgcd','4':'fgbc','5':'afgcd','6':'afgedc','7':'abc','8':'abcdefg','9':'abcdfg'};
function digits(pen,text,x,y,w,h,color,ghost){
 const {c,k}=pen,t=h*.115;
 const quad=(ax,ay,bx,by)=>{
  const l=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/l,uy=(by-ay)/l,g=t*.12,q=t/2;
  const p=[[g,0],[g+q,q],[l-g-q,q],[l-g,0],[l-g-q,-q],[g+q,-q]];
  c.beginPath();p.forEach(([s,n],i)=>{
   const X=ax+ux*s-uy*n,Y=ay+uy*s+ux*n;c[i?'lineTo':'moveTo'](pen.X(X+(Y-y)*.09),pen.Y(Y));});
  c.fill();
 };
 for(const ch of text){
  if(ch==='.'){c.fillStyle=color;c.beginPath();c.arc(pen.X(x-w*.2-h*.045),pen.Y(y-h/2+t*.42),t*.78*k,0,tau);c.fill();continue;}
  const L=x,R=x+w,U=y+h/2,D=y-h/2;
  const s={a:[L,U,R,U],b:[R,U,R,y],c:[R,y,R,D],d:[L,D,R,D],e:[L,y,L,D],f:[L,U,L,y],g:[L,y,R,y]};
  for(const q in s){const on=(SEG[ch]||'').includes(q);if(!on&&!ghost)continue;c.fillStyle=on?color:ghost;quad(...s[q]);}
  x+=w*1.42;
 }
}
const wave='wave',flat='flat';
function supply(pen,x,y,s,kind,color){
 if(kind===wave){
  const p=[];for(let i=0;i<=14;i++)p.push([x+(i/14-.5)*s,y+Math.sin(i/14*tau)*s*.17]);pen.line(p,color,s*.12);
 }else{
  pen.line([[x-s/2,y+s*.16],[x+s/2,y+s*.16]],color,s*.12);
  for(let i=-1;i<=1;i++)pen.line([[x+i*s*.38-s*.09,y-s*.16],[x+i*s*.38+s*.09,y-s*.16]],color,s*.12);
 }
}
function glazing(s,x,y,z,w,h,r){
 const m=new T.MeshStandardMaterial({color:0xdfeaf0,roughness:.05,transparent:true,opacity:.1,depthWrite:false});
 m.userData.flush=true;s.skin(m,slab(w,h,r,x,y),[[0,z-.3],[0,z],[.5,z+.2]],{base:null});
}
// Fingertip grooves: outline vertices and the matching inset function.
function grooves(y0,y1,pitch,depth,minX,half=.75){
 const at=[];for(let y=y0;y<=y1+.01;y+=pitch)at.push(y);
 return {ys:at.flatMap(y=>[y-half-.55,y-half,y+half,y+half+.55]),
  cut:(x,y)=>Math.abs(x)>minX&&at.some(v=>Math.abs(y-v)<half+.05)?depth:0};
}
/* ================= dark slate bench ================= */
// Industrial multimeter in its holster, 201 x 98 x 52 mm; positions scaled from one catalogue view.
function multimeter(g,F){
 const s=sculpt(g,'meter',-740,-110,0,-6);
 const boot=F.rubber(0x1d2227),shell=F.plastic(0x2a2f34,.6),black=F.gloss(0x07090b,.5),white=F.gloss(0xf4f6f7,.5);
 const half=spline([[0,100.4],[12,99.9],[24,98.6],[36,96.4],[43.5,94],[47.4,89.6],[48.8,82],[49.3,66],[48.9,36],[48,8],[47,-20],[46.8,-35],[47.2,-56],[47.5,-71],[46.4,-83],[42.6,-91],[36,-95.8],[27,-98.6],[18,-100],[0,-100.7]],90),plan=[...half,...half.slice(1,-1).reverse().map(p=>[-p[0],p[1]])];if(area(plan)<0)plan.reverse();
 const W=81.3,panel=slab(W,172.8,7.4,0,5.6,8);
 s.skin(boot,plan,[[4.5,0],[1.6,1],[.3,4],[0,9],[0,36],[.5,42],[2,45.6],[4,47.1],[6,47.4]],{top:null,crease:46});
 // Rim of the holster falls to the instrument face
 {const C=panel,n=plan.length,near=p=>{const u=Math.max(-W/2+7.4,Math.min(W/2-7.4,p[0])),v=Math.max(-73.4,Math.min(84.6,p[1])),dx=p[0]-u,dy=p[1]-v,l=Math.hypot(dx,dy)||1;return [u+dx/l*7.4,v+dy/l*7.4];};
  const a=inset(plan,6);s.loft(boot,[a.map(p=>[p[0],p[1],47.4]),a.map(p=>{const q=near(p);return [mix(p[0],q[0],.6),mix(p[1],q[1],.6),47.2];}),a.map(p=>{const q=near(p);return [mix(p[0],q[0],.92),mix(p[1],q[1],.92),46.6];}),a.map(p=>[...near(p),45]),a.map(p=>[...near(p),40])],{crease:50});}
 const dial=[.5,-10];
 const print1=print(-41,-82,82,176,1024,p=>{
  const w='#eef1f3',y='#d8a53a';p.rect(0,6,90,180,'#30353a');p.rect(0,67.5,77,40.4,'#14171a',2.6);p.frame(0,67.5,77,40.4,'#4b5157',.3,2.6);
  p.text('TRUE RMS',-22.5,83.4,2.3,w);p.text('MULTIMETER',14,83.4,2.1,'#c5ccd2','italic');
  p.text('mV',-12.7,14.2,2.9,w);supply(p,-12.7,17.2,2.8,flat,w);p.text('Ω',1,16.4,3,w);for(let q=1;q<5;q++)p.arc(-4.4,16.4,.62*q,-.75,.75,w,.26);
  p.line([[4,16.4],[5.6,16.4]],y,.32);p.line([[5.6,17.7],[5.6,15.1]],y,.32);p.arc(8,16.4,1.5,pi-.8,pi+.8,y,.32);p.line([[6.5,16.4],[8.6,16.4]],y,.32);
  for(const a of [205,168,140,112,84,56,28,2]){const q=a*rad;p.line([[.5+24.1*Math.cos(q),-10+24.1*Math.sin(q)],[.5+25*Math.cos(q),-10+25*Math.sin(q)]],'#8b949b',.34);}
  const di=(x,Y,k=1)=>{p.line([[x-2.6*k,Y],[x+2.6*k,Y]],w,.32);p.c.fillStyle=w;p.c.beginPath();p.c.moveTo(p.X(x-1.1*k),p.Y(Y+1.2*k));p.c.lineTo(p.X(x-1.1*k),p.Y(Y-1.2*k));p.c.lineTo(p.X(x+1*k),p.Y(Y));p.c.fill();p.line([[x+1*k,Y+1.2*k],[x+1*k,Y-1.2*k]],w,.36);};
  di(14.6,12.7);p.text('mA',24,5.7,2.8,w);supply(p,24,8.4,2.6,wave,w);p.text('A',24.6,2.3,2.8,w);supply(p,30.2,4.2,3,flat,y);p.text('µA',28.8,-8.9,2.9,w);supply(p,28.8,-6.1,2.6,wave,w);supply(p,34.6,-8.9,3,flat,y);
  p.text('V',-22.4,3,3,w);supply(p,-22.4,6.2,2.8,flat,w);p.text('V',-26.2,-9.8,3,w);supply(p,-26.2,-6.8,2.8,wave,w);p.text('OFF',-26.8,-25.6,3,w);
  ['A','mA µA','COM','VΩ'].forEach((t,i)=>p.text(t,[-29,-8.9,10.9,28.6][i],-48.6,2.9,w));di(34,-48.6,.8);
  const l='#9aa2a9';p.line([[-29.4,-65.4],[-29.4,-71.4],[10,-71.4],[10,-65.4]],l,.24);p.line([[-9.4,-65.4],[-9.4,-66.9],[9,-66.9],[9,-65.4]],l,.24);p.rect(.4,-66.9,10.6,4.6,'#30353a');p.text('400mA',.4,-66.2,1.7,l,'normal');p.text('FUSED',.4,-68.4,1.7,l,'normal');
  p.rect(-19.6,-71.8,11.6,4.6,'#30353a');p.text('10A MAX',-19.6,-70.9,1.7,l,'normal');p.text('FUSED',-19.6,-73.1,1.7,l,'normal');p.line([[12,-65.4],[12,-71.4],[13.6,-71.4]],l,.24);p.line([[30.9,-65.4],[30.9,-71.4],[29.4,-71.4]],l,.24);
  p.text('CAT III 1000V',21.5,-71.3,1.75,'#d5dade');p.text('CAT IV 600V',21.5,-74.1,1.65,'#d5dade','normal');
  p.line([[1.2,-73],[3,-76],[-.6,-76],[1.2,-73]],l,.28);p.text('!',1.2,-75.2,1.6,l);
 },{roughnessMap:F.fine});
 const jacks=[-29.4,-9.4,10.9,30.9],bay=circle(5.6,40);
 s.skin(shell,panel,[[0,39],[0,44.8],[.35,45.4],[.9,45.6]],{base:null,top:print1.mat,topUV:print1.uv,pits:[
  {pts:slab(67.4,29,1.6,0,65.4),steps:[[0,45.6],[-1.2,44.4],[-1.3,43.1]],floor:black},
  {pts:circle(23.5,72,...dial),steps:[[.4,45.6],[0,45.2],[0,43]],floor:black},
  ...jacks.map(x=>({pts:bay.map(p=>[p[0]+x,p[1]-58]),steps:[[0,45.6],[-.15,33]],floor:black,mat:black}))]});
 // Moulded step across both sides of the lower face
 for(const m of [-1,1])s.skin(shell,m>0?[[24.6,-19.4],[40,-17.6],[40,-15.4],[24.6,-16.6]]:[[-40,-17.6],[-24.6,-19.4],[-24.6,-16.6],[-40,-15.4]],[[0,45.5],[.6,46.3]],{base:null});
 const lcd=print(-33.7,50.9,67.4,29,1024,p=>{
  const c=p.c,w=c.canvas.width,h=c.canvas.height,ink='#0a0f10';p.rect(0,65.4,70,31,'#a9b3af');
  let q=c.createLinearGradient(0,0,0,h*.13);q.addColorStop(0,'#00000066');q.addColorStop(1,'#00000000');c.fillStyle=q;c.fillRect(0,0,w,h*.13);
  digits(p,'0.00',-14,66.8,9,15.6,ink,'#0a0f1010');p.text('V',26,74.6,3.6,ink);p.text('DC',28.4,70.6,2.6,ink);
  p.text('Auto',3,56.4,2.1,ink);p.text('0',-22.4,56.4,2.1,ink);p.text('6 00',19,56.4,2.1,ink);
  p.rect(-22.4,53,.9,2.4,ink);for(let i=1;i<5;i++)p.rect(-22.4+i*10.3,52.5,.9,.9,ink);
 },{roughness:.34});
 s.face(lcd.mat,slab(67.2,28.8,1.4,0,65.4),[],43.4,true,{uv:lcd.uv});glazing(s,0,65.4,44.6,68.6,30.2,1.6);
 const names=['','MIN MAX','RANGE','HOLD','','','REL \u0394','Hz %'];
 names.forEach((t,i)=>{const x=[-27.8,-9,9.5,28.1][i%4],y=i<4?37.2:27.1,mat=i?F.keyGrey:F.keyRed;
  s.skin(mat,i===4?circle(3.3,40,x,y):slab(13.8,5.8,2.85,x,y,8),[[0,45.4],[0,46.6],[.3,47.1],[.9,47.4]],{base:null,crease:50});
  if(t)s.mark(t,11,2.1,pose(x,y,47.45));
  else if(i)s.mark('',5,5,pose(x,y,47.45),{draw(c,k){c.lineWidth=.3*k;c.beginPath();if(i===4){c.arc(0,0,.8*k,0,tau);for(let q=0;q<8;q++){const a=q*pi/4;c.moveTo(1.3*k*Math.cos(a),1.3*k*Math.sin(a));c.lineTo(2*k*Math.cos(a),2*k*Math.sin(a));}}else for(let q=1;q<5;q++){c.moveTo((-2+q*.62*Math.cos(.8))*k,-q*.62*Math.sin(.8)*k);c.arc(-2*k,0,q*.62*k,-.8,.8);}c.stroke();}});});
 // Ribbed disc with one straight finger bar, turned to DC volts
 {const at=pose(dial[0],dial[1],0,0,0,-32*rad),knob=F.plastic(0x202428,.6);
  s.turn(knob,[[23,43.2],[23,47],[22.6,47.4],[0,47.4]],at,96);
  for(let i=-10;i<=10;i++){const y=i*2.12;if(Math.abs(y)<3.6)continue;s.box(knob,0,y,47.55,2*Math.sqrt(22.4**2-y*y),1.2,.9,at,.35);}
  s.skin(knob,trace(join(1.5,bar(-22,0,19,0,3.3,3.5),rect(-20,0,8,6)),-27,-6,25,6,.3),[[-.6,47.2],[0,48.4],[.3,51.4],[1,52]],{at,base:null,crease:42});
  s.box(white,-22.6,0,52,4,1,.12,at,.04);}
 const brass=F.metal(0xb98a3c,.3,.86),red=F.plastic(0x9e202c,.5),dark=F.plastic(0x15181b,.55);
 jacks.forEach((x,i)=>{
  s.turn(i===3?red:dark,[[5.6,44],[5.6,46.1],[5.9,46.5],[6.4,46.5],[6.8,46.1],[6.8,45]],pose(x,-58),40);
  s.turn(i===2?dark:red,[[2.4,33.1],[2.4,43.4],[2.7,43.8],[3.5,43.8],[3.7,43.4],[3.7,33.1]],pose(x,-58),28);
  s.turn(brass,[[1.95,33.1],[1.95,41],[2.3,41],[2.4,33.1]],pose(x,-58),24);
 });
 // Right-angle shrouded plugs and their leads
 const leads=[[10.9,F.rubber(0x16191d,.8),F.rubber(0x0c0e10,.95)],[30.9,F.rubber(0x9e222a,.8),F.rubber(0x5f1219,.9)]];
 for(const [x,mat,soft] of leads){
  s.turn(mat,[[5.4,38],[5.4,46.5],[6.6,46.9],[6.9,48],[6.9,55.6],[6.3,57.5],[4.6,58.6],[0,58.8]],pose(x,-58),36,{crease:40});
  const out=[[4.8,0],[5.3,7],[5.2,13],[4.7,17],[4,18.2]];
  for(let i=0;i<5;i++)out.push([4-.24*i,19+i*2.7],[4-.24*i,20.4+i*2.7],[3-.16*i,20.7+i*2.7],[3-.16*i,21.4+i*2.7]);
  out.push([2.2,33],[1.95,33.4]);
  s.turn(mat,out,pose(x,-58,53.2,pi/2,0,0),24,{end:true,crease:30});
  for(let i=0;i<3;i++)s.box(soft,x,-61-i*2.4,58.4-i*.16,7,1.1,1,null,.3);
 }
 s.done();
 // Cable routes in bench coordinates; the two leads never cross.
 const a=-6*rad,world=(x,y,z)=>[-740+x*Math.cos(a)-y*Math.sin(a),-110+x*Math.sin(a)+y*Math.cos(a),z];
 const lead=sculpt(g,'testLeads',0,0,0);
 const runs=[
  [[10.9,-89],[[-752,-246,43],[-760,-268,17],[-776,-291,3],[-808,-314,2],[-834,-350,2],[-826,-388,2],[-800,-380,2],[-780,-356,2]],[-766,-392,176],0],
  [[30.9,-89],[[-722,-247,43],[-712,-270,17],[-692,-291,3],[-655,-310,2],[-634,-345,2],[-645,-381,2],[-674,-372,2],[-695,-352,2]],[-706,-390,186],1]
 ];
 for(const [from,mid,[px,py,deg],i] of runs){
  const mat=leads[i][1],soft=leads[i][2],tilt=3.1*rad,ang=deg*rad,z0=4.75;
  const fwd=[-Math.sin(ang),Math.cos(ang)];
  lead.cable(mat,[world(from[0],from[1]+2,53.2),world(from[0],from[1]-7,52.8),...mid,
   [px-fwd[0]*10,py-fwd[1]*10,z0-.5],[px+fwd[0]*3,py+fwd[1]*3,z0+.15]],1.95,170,12);
  const M=alongY(px,py,z0,ang,tilt),b=[[1.95,0],[2.5,.5]];
  for(let j=0;j<6;j++)b.push([2.7+j*.33,1+j*3],[2.7+j*.33,2.7+j*3],[2.2+j*.32,3+j*3],[2.2+j*.32,3.8+j*3]);
  b.push([5,20],[5.5,22],[5.6,27]);
  lead.turn(mat,[...b,[5.6,30]],M,28);
  const grip=[[5.6,30]];
  for(let j=0;j<11;j++){const y=31+j*3.7,r=5.75-.75*Math.sin(j/10*pi);grip.push([r,y],[r+.25,y+.5],[r+.25,y+2.1],[r,y+2.6],[r-.55,y+2.8],[r-.55,y+3.5]);}
  lead.turn(soft,[...grip,[5.7,73]],M,28);
  lead.turn(mat,[[5.7,73],[6.1,76],[7.6,79],[8.8,80.2],[9,81.2],[8.8,82.2],[7.4,82.8],[5,83.6],[4.6,86],[4.3,96],[3.5,106],[2.7,111],[2.2,112],[1.02,112]],M,36,{crease:36});
  lead.turn(F.steel,[[1,110],[1,127],[.72,129.4],[.1,131.4],[0,131.5]],M,16);
 }
 lead.done();
}
// Clamp meter with tapered 42 mm jaws, 225 x 82 x 28 mm; every outline is scaled from one catalogue view.
function clampMeter(g,F){
 const s=sculpt(g,'clampMeter',1430,-250,0,-9),red=F.plastic(0xb81f22,.5),shell=F.plastic(0x272d38,.62),face0=F.plastic(0x3b3f43,.62),black=F.gloss(0x06080a,.45),inner=F.plastic(0xb9a88e,.7);
 // Jaws: two halves meeting in a stepped joint at the crown
 const outer=[[35,42],[35,48],[34.7,63],[33.4,73],[28,88],[19,104],[13.3,110.6],[9.6,112.3]],bore=[[4,99.5],[8.4,96.3],[15.8,84.2],[21.9,72],[22.9,63.3],[22.9,49],[22.9,42]];
 for(const m of [-1,1]){
  const o=spline(outer,30),i=spline(bore,30),k=m<0?[[.9,112.4],[.9,107.5],[-1.4,104.5],[-1.4,99.6]]:[[1.05,112.4],[1.05,107.5],[3.35,104.5],[3.35,99.6]];
  const P=[...o,...(m<0?k.map(([a,b])=>[-a,b]):k),...i].map(p=>[m*p[0],p[1]]);if(area(P)<0)P.reverse();
  s.skin(red,P,[[1.6,6],[.4,6.8],[0,8],[0,20],[.4,21.2],[1.6,22]],{crease:42});
  // Pale liner along the inside of the window
  s.loft(inner,i.map((p,q)=>{const a=i[Math.max(0,q-1)],b=i[Math.min(30,q+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/l,ny=-(b[0]-a[0])/l;
   return [[.3,9],[-.5,9],[-.5,19],[.3,19]].map(([d,z])=>[m*(p[0]-nx*d),p[1]-ny*d,z]);}),{start:true,end:true});
  s.box(red,m*28.6,66,22.05,9,.8,.5,null,.12);
  s.mark('',5,5,pose(m*28.6,56,22.05),{color:'#6d1113',draw(c,k){c.lineWidth=.4*k;c.beginPath();if(m>0){c.arc(0,0,2.1*k,0,tau);c.moveTo(-1.2*k,0);c.lineTo(1.2*k,0);c.moveTo(0,-1.2*k);c.lineTo(0,1.2*k);}else{c.rect(-2.1*k,-2.1*k,4.2*k,4.2*k);c.moveTo(.5*k,-1.4*k);c.lineTo(-.6*k,.1*k);c.lineTo(.5*k,-.1*k);c.lineTo(-.4*k,1.4*k);}c.stroke();}});
 }
 // Trigger beneath the left side
 const lever=[[-28,22],[-32,20.5],...[0,1,2,3,4,5].flatMap(i=>{const t=i/6;return [[mix(-34.6,-47.6,t),mix(17,-5.6,t)],[mix(-34.6,-47.6,t+.08),mix(17,-5.6,t+.08)],[mix(-33.9,-46.9,t+.1),mix(16.6,-6,t+.1)],[mix(-33.9,-46.9,t+.15),mix(16.6,-6,t+.15)]];}),[-49,-9.4],[-48.4,-12.6],[-46.2,-14.8],[-38,-18.7],[-30.3,-20],[-26,-20]];
 if(area(lever)<0)lever.reverse();s.skin(red,lever,[[.9,8.5],[0,9.4],[0,18.6],[.9,19.6]],{crease:44});
 const right=spline([[31.2,24],[30,6],[29.3,-13],[30.6,-36],[31.8,-60],[31.6,-74],[30.3,-84.5],[27.6,-98],[24.4,-105],[19.6,-110],[13,-112.2]],60),plan=[...right.slice().reverse(),...right.map(p=>[-p[0],p[1]])];if(area(plan)<0)plan.reverse();
 const art=print(-31,-113,62,138,1024,p=>{
  const w='#eef1f3';p.rect(0,-44,70,150,'#272d38');p.rect(1,-31,54,113,'#3d4145',2);
  p.c.fillStyle='#14171a';p.c.beginPath();p.c.arc(p.X(12.6),p.Y(-8.9),22.2*p.k,0,tau);p.c.fill();p.rect(33,-8.9,10,60,'#272d38');
  for(let i=0;i<8;i++){const a=(82+i*24)*rad;p.line([[12.6+18.6*Math.cos(a),-8.9+18.6*Math.sin(a)],[12.6+20.8*Math.cos(a),-8.9+20.8*Math.sin(a)]],'#4a4f54',.7);}
  p.text('AUTO POWER OFF',14.5,20.4,1.35,w,'italic');p.text('OFF',15.8,16.9,2.4,w);
  p.text('A',1.2,14.6,2.7,w);supply(p,4.6,14.6,2.6,wave,w);p.text('A',-8.4,8.1,2.7,w);supply(p,-5,8.1,2.6,flat,w);p.text('V',-13,.2,2.7,w);supply(p,-9.6,.2,2.6,flat,w);p.text('V',-14.7,-8.1,2.7,w);supply(p,-11.3,-8.1,2.6,wave,w);
  p.text('Ω',-11,-15.8,2.6,w);for(let q=1;q<4;q++)p.arc(-16.6,-15.8,.7*q,-.75,.75,w,.26);
  p.line([[-13.6,-19.4],[-8.4,-19.4]],w,.3);p.c.fillStyle=w;p.c.beginPath();p.c.moveTo(p.X(-12),p.Y(-18.2));p.c.lineTo(p.X(-12),p.Y(-20.6));p.c.lineTo(p.X(-10),p.Y(-19.4));p.c.fill();p.line([[-10,-18.2],[-10,-20.6]],w,.35);
  p.text('Hz',-6.9,-25.6,2.7,w);p.arc(-1.4,-29.6,1.3,-1.1+pi/2,4.2+pi/2-.9,w,.45);p.text('Hz',2.2,-32,1.8,w);
  p.rect(0,-66.6,50,32.4,'#a9adab',2.4);p.text('AC/DC CLAMP METER',-6.8,-53.1,1.75,'#8d1b22');p.text('True RMS',16,-53.1,1.75,'#8d1b22');
  p.line([[-24,-84.6],[24,-84.6]],'#171b22',.4);
  p.text('COM',-9.9,-88.4,3,w);p.text('VΩHz',7.6,-88.4,3,w);['1000V','CAT.II','600V','CAT.III'].forEach((q,i)=>p.text(q,-19.8,-87-2.3*i,1.35,w,'normal'));
  p.c.fillStyle='#d9a21b';p.c.beginPath();p.c.moveTo(p.X(0),p.Y(-95.2));p.c.lineTo(p.X(2.7),p.Y(-100));p.c.lineTo(p.X(-2.7),p.Y(-100));p.c.fill();p.text('!',0,-98.4,2.4,'#17191b');
  p.text('MAX',0,-103,1.35,w,'normal');p.text('1000V',0,-105.2,1.35,w,'normal');p.line([[-9.9,-104],[-9,-105.2],[-5,-105.2]],w,.25);p.line([[9.6,-104],[8.7,-105.2],[5,-105.2]],w,.25);
 },{roughnessMap:F.fine});
 const jacks=[[-9.9,-97],[9.6,-97]];
 s.skin(shell,plan,[[4,0],[1.4,1],[.1,4],[0,8],[0,20],[.6,24],[2,26.6],[3.4,27.5]],{top:art.mat,topUV:art.uv,crease:40,pits:[
  {pts:slab(44.3,24.6,1.4,.2,-67.7),steps:[[0,27.5],[0,26.4]],floor:black},...jacks.map(([x,y])=>({pts:circle(4.7,36,x,y),steps:[[0,27.5],[-.1,14]],floor:black,mat:black}))]});
 // Barrier collar: swept shoulders with a hollow front
 const collar=[[-33,23.6],[33,23.6],[35.2,33],[36,44.4],[35,45.6],[21.5,49.2],[14,46.8],[7,45.3],[0,44.8],[-7,45.3],[-14,46.8],[-21.5,49.2],[-35,45.6],[-36,44.4],[-35.2,33]];
 s.skin(shell,collar,[[1.6,1.6],[0,3.4],[0,25],[.5,27.4],[1.6,28.6]],{crease:36});
 for(const m of [-1,1])s.mark('',6,6,pose(m*27.5,36.4,28.66),{draw(c,k){c.lineWidth=.35*k;c.beginPath();c.moveTo(0,-2.4*k);c.lineTo(2.6*k,2*k);c.lineTo(-2.6*k,2*k);c.closePath();c.stroke();c.font='bold '+3*k+'px Arial, sans-serif';c.fillText('!',0,.5*k);}});
 s.mark('600V CAT.III',11.6,1.7,pose(-24.6,30.6,28.66),{weight:'normal'});s.mark('1000V CAT.II',12,1.7,pose(-24.2,27.8,28.66),{weight:'normal'});s.mark('MAX 1000A',12.6,2,pose(23.6,28.6,28.66),{weight:'normal'});
 const lcd=print(-21.9,-80,44.2,24.6,768,p=>{
  const c=p.c,w=p.c.canvas.width,h=p.c.canvas.height,ink='#0a0d0c';p.rect(.2,-67.7,46,26,'#b3b8ae');
  const q=c.createLinearGradient(0,0,0,h*.14);q.addColorStop(0,'#00000060');q.addColorStop(1,'#00000000');c.fillStyle=q;c.fillRect(0,0,w,h*.14);
  p.rect(-10.6,-58.4,5.4,2.4,ink,.3);p.text('T-RMS',-10.6,-58.4,1.5,'#b3b8ae');p.text('DC',-17.8,-63.6,2.2,ink);p.rect(-18.4,-68.8,4.6,2.2,ink,.3);p.text('AUTO',-18.4,-68.8,1.4,'#b3b8ae');
  digits(p,'0.0',1.2,-66.2,6,12.4,ink,'#0a0d0c0e');p.text('A',16.8,-64.6,3.2,ink);
  for(let i=0;i<41;i++)p.rect(-18+i*.94,-76,.2,i%10?.8:1.6,ink);for(let i=0;i<5;i++)p.text(String(i*10),-18+i*9.4,-78.2,1.15,ink,'normal');
 },{roughness:.34});
 s.face(lcd.mat,slab(44.1,24.5,1.3,.2,-67.7),[],26.6,true,{uv:lcd.uv});glazing(s,.2,-67.7,27,44.4,24.8,1.4);
 // Scalloped knob
 {const at=pose(12.6,-8.9,27.4),p=Array.from({length:120},(_,i)=>{const a=i*tau/120,r=17.1-.55*(1-Math.abs(Math.sin(a*12))**.5);return [r*Math.cos(a),r*Math.sin(a)];});
  s.skin(red,p,[[0,0],[0,5.2],[.5,5.9],[1.3,6.2]],{at,base:null,crease:36});s.turn(red,[[15.2,6.1],[14.6,6.7],[13.6,7],[0,7.1]],at,64);
  s.skin(F.plastic(0x8d1518,.5),trace(bar(-3.6,8.4,-5,12.6,1.1,1.5),-9,5,0,16,.3),[[0,7],[.2,7.35],[.7,7.45]],{at,base:null});}
 s.turn(F.gloss(0xd2461c,.4),[[4,27.3],[3.9,28.2],[3.3,28.7],[0,28.9]],pose(-19.5,-30),32);
 s.mark('',4.6,4.6,pose(-19.5,-30,28.96),{draw(c,k){c.lineWidth=.35*k;c.beginPath();c.arc(0,0,.8*k,0,tau);for(let i=0;i<8;i++){const a=i*pi/4;c.moveTo(1.25*k*Math.cos(a),1.25*k*Math.sin(a));c.lineTo(1.9*k*Math.cos(a),1.9*k*Math.sin(a));}c.stroke();}});
 ['FUNC.','ZERO','MAX/MIN','HOLD'].forEach((t,i)=>{const x=[-19.5,-6.7,6.4,19.2][i];s.skin(F.keyGrey,slab(10.6,7.6,1.1,x,-42.4,5),[[0,27.3],[0,28.6],[.3,29],[.8,29.15]],{base:null,crease:46});s.mark(t,8.6,2,pose(x,-42.4,29.2));});
 jacks.forEach(([x,y],i)=>{s.turn(i?red:F.gloss(0x0b0d0f,.5),[[4.6,27],[4.6,28],[4.9,28.3],[5.4,28.3],[5.6,28],[5.6,27.2]],pose(x,y),40);s.turn(F.plastic(i?0x7c1518:0x101214,.5),[[2,14.2],[2,24.6],[2.3,25],[3,25],[3.2,24.6],[3.2,14.2]],pose(x,y),24);});
 s.done();
}
// Pressed stainless magnetic tray, 241 x 140 x 38 mm: broad rolled flange, sloping walls, two embossed magnet rings.
function partsTray(g,F,ctx){
 const s=sculpt(g,'magneticTray',-700,-622,0,-4),plan=slab(241,140,36,0,0,14),hard=F.metal(0xb4bbc0,.3,.86),edge=F.polish(0xd3d9de,.2,.9),foot=F.rubber(0x15181b,.9),fl=8.6;
 for(const m of [-1,1])s.turn(foot,[[36.5,0],[37.5,.8],[37.5,fl-.9]],pose(m*44,0),56);
 s.skin(hard,plan,[[29,fl-.9],[25,fl-.5],[20.6,fl+3],[17.4,16],[11.6,31],[9,36],[7.6,37.1],[1.6,37.1],[1,36.2],[1,33],[.4,32.6],[0,33.2],[0,36.6],[.5,37.6,edge],[1.6,38],[7.8,38],[9.8,37,edge],[12.3,31.4],[18.1,16.4],[21.4,fl+3.4],[25.4,fl+.4],[29,fl]],{crease:50});
 for(const m of [-1,1])s.turn(hard,[[37.2,fl-.02],[38.1,fl+.35],[39,fl+.5],[39.9,fl+.35],[40.8,fl-.02]],pose(m*44,0),72,{crease:70});
 s.done();
 const t=s.root,z=fl+.55;
 ctx.spare(t,'anl',-42,-21,z,93);ctx.spare(t,'xt1plug',-52,19,z,-14);ctx.spare(t,'xt1socket',-6,17,z,167,pi);
 ['wire119','wire127','wire36'].forEach((k,i)=>ctx.terminal(t,k,44+i*13,18-i*4,z,21*i-14));
 ctx.terminal(t,'wire10',70,-10,z,38);
 screws(t,[[32,-24,z,58],[52,-26,z,-20]],ctx.alloy,'trayScrews');
}
function dark(g,ctx){
 const F=finishes(ctx.alloy);
 F.steel=F.polish(0xd2d8dd,.2,.9);F.keyRed=F.rubber(0x24506f,.8);F.keyGrey=F.rubber(0x343b43,.8);
 multimeter(g,F);clampMeter(g,F);partsTray(g,F,ctx);
 pencil(g,1375,-460,0,18,ctx.alloy);placeFerrule(g,1465,-505,-.38,-14,ctx.alloy);dinRail(g,-536,-624,0,110,-11,ctx.alloy);
 buildHalfRoll(g,ctx.alloy);
}

/* ================= brushed steel bench ================= */
const FLOOR=3,TOP=14;
function wrench(mat,F,M,size,len,x,y){
 const s=sculpt(mat,'wrench'+size,x,y,FLOOR),h=len/2,R=14.4,ring=9.95,hy=h-13.2,ry=-h+ring,ang=15*rad,top=5.4;
 const jaw=spin(join(0,rect(0,size*.62,size*1.01,size*1.6),bar(-size*.17,-size*.12,size*.17,-size*.12,size*.335)),0,hy,ang);
 const mouth=join(0,jaw,rect(0,hy+size*1.3,size*4,size*.9)),web=trace(bar(0,-52+3.75,0,46-3.75,3.05,3.25),-6,-56,6,50,.3,.02);
 const neck=join(12,bar(0,ry,0,hy,5.5,6),dot(0,hy,R*.8),dot(0,ry+3,ring*.72)),beam=(x,y)=>Math.max(neck(x,y),y-hy+7.2,ry+7.7-y);
 s.skin(M.satin,trace(beam,-R-3,-h-2,R+3,h+3,.5),[[1.2,.7],[0,1.9,M.edge],[0,top-1.7],[.35,top-.8],[1.3,top-.25,M.edge],[1.5,top-.25]],{crease:40,pits:[
  {pts:web,steps:[[.4,top-.25],[0,top-.6,M.edge],[-.6,top-1.5],[-1.3,top-1.75]],floor:M.satin}]});
 // Flat-ground jaw head, 5.6 mm thick
 const head=trace(cut(join(4,dot(0,hy-.6,R),spin(join(0,bar(-9.8,4,-9.6,9.6,4.6,1.5),bar(9.8,4,9.6,9.6,4.6,1.5)),0,hy,ang)),mouth),-R*1.5,hy-R*1.6,R*1.5,hy+R*1.6,.35,.02);
 s.skin(M.chrome,head,[[.6,.05],[0,.6,M.edge],[0,5.1],[.5,5.65,M.edge]],{crease:30});
 // Bi-hex ring, tilted so its far side stands clear of the work
 const star=[];for(let i=0;i<24;i++){const a=i*tau/24+pi/12,r=i%2?size*.522:size*.565;star.push([r*Math.cos(a),r*Math.sin(a)]);}
 s.skin(M.chrome,circle(ring,64),[[1.3,-4],[.25,-3.2,M.edge],[0,-1.6],[0,1.6],[.25,3.2],[1.3,4,M.edge]],{at:pose(0,ry,6.75,-ang,0,0),crease:30,
  holes:[{pts:star,steps:[[.75,4],[0,3.2,M.edge],[0,-3.2],[.75,-4,M.edge]],mat:M.chrome}]});
 s.mark(String(size),4.4,3.4,pose(0,36.5,top-1.7));
 s.done();
}
// Waisted, six-lobed handle; soft zones are painted flush in cylindrical coordinates.
function gripTexture(o){
 const W=1024,H=1024,L=o.len;
 return canvas(W,H,c=>{
  c.fillStyle='#17191c';c.fillRect(0,0,W,H);
  const X=u=>u*W,Y=y=>(1-y/L)*H,pw=W/o.girth,ph=H/L;
  // The two long ribs run parallel to the driver axis. Round ends in physical units.
  for(const [grow,color] of [[.19,'#090b0c'],[0,o.accent]]){
   c.fillStyle=color;
   for(let q=-1;q<=o.lobes;q++)for(const [y,h] of o.zones){
    const u=(q+.5)/o.lobes+(o.shift||0),w=o.barW;
    c.save();c.translate(X(u),Y(y));c.scale(pw,ph);
    c.fillRect(-2,-.91-grow,4,1.82+2*grow);
    for(const m of [-1,1]){
     c.beginPath();c.roundRect(m*(w/2-1.25)-1.25-grow,-h/2-grow,2.5+2*grow,h+2*grow,1.25+grow);c.fill();
    }
    c.restore();
   }
  }
  if(o.band){c.fillStyle=o.band;c.fillRect(0,Y(o.bandY+1.2),W,2.4*ph);}
 });
}
function handle(s,F,at,o){
 const n=72,rows=o.rows,r=table(o.profile),rings=[];
 for(let j=0;j<=rows;j++){
  // Denser sampling at both ends where the radius turns quickly
  const y=o.len*(.5-.5*Math.cos(pi*j/rows)),R=r(y);
  const lobe=o.lobe*ease(o.len*.05,o.len*.2,y)*ease(o.len*.94,o.len*.76,y),hex=ease(o.hex[0]-1.5,o.hex[0],y)*ease(o.hex[1]+1.5,o.hex[1],y);
  rings.push(Array.from({length:n},(_,i)=>{
   const a=i*tau/n,q=((a+pi/6)%(pi/3))-pi/6,k=mix(1-lobe*(.5+.5*Math.cos(6*a)),.9/Math.max(.866,Math.cos(q))*1.04,hex);
   return [R*k*Math.sin(a),R*k*Math.cos(a),y];
  }));
 }
 if(!o.zones.length){
  // Two-shot moulding: soft body, harder collar. Planar grain leaves the rounded butt free of rays.
  const cut=rings.findIndex(r=>r[0][2]>o.collar);
  s.loft(o.soft,rings.slice(0,cut+1),{at,crease:38,start:true});s.loft(o.hard,rings.slice(cut),{at,crease:32,end:true});return;
 }
 const map=gripTexture(o),mat=F.make(0xffffff,.79,F.skin('microGrip'),.85);mat.map=map;
 // u runs around the barrel; the seam is hidden underneath by duplicating the first column.
 const P=[],FA=[],uv=[];
 rings.forEach((ring,j)=>{for(let i=0;i<=n;i++){P.push(ring[i%n]);uv.push([1-i/n+.5,ring[0][2]/o.len]);
  if(j&&i<n){const p=(j-1)*(n+1)+i,q=j*(n+1)+i;FA.push([p,q+1,p+1],[p,q,q+1]);}}});
 map.wrapS=T.RepeatWrapping;
 s.emit(mat,P,FA,{at,uv:(_,i)=>uv[i],crease:32});
}
// Black electrician's drivers. PH2 x 100: 186 mm overall, 40 mm grip; PH1 x 75: 156 mm overall, 32 mm grip; both 5.5 mm shanks.
function driver(mat,F,M,x,y,ph){
 const big=ph===2,end=big?186:156,hl=big?86:81,s=sculpt(mat,'driverPH'+ph,x,y,FLOOR),at=alongY(0,0,big?21:17,0,(big?-5.6:-5.2)*rad),cover=F.plastic(0x131517,.5),soft=F.rubber(0x0b0c0e,.95);
 const held=at.clone().multiply(new T.Matrix4().makeScale(big?1:.8,big?1:.8,hl/86));
 const profile=[[0,.01],[.02,3.4],[.06,6.8],[.14,10.0],[.3,12.6],[.9,14.6],[1.6,15.2],[2.2,17],[3.4,18.6],[6.5,19.7],[12,20],[21,19.5],[33,18],[44,15.8],[50.4,14.3],[51.4,12.7],[61.6,11.9],[62.6,13],[65,13.3],[77,11.7],[82.6,10.9],[84.4,9],[86,8.2]];
 handle(s,F,held,{len:86,girth:104,rows:120,lobe:.06,hex:[65,81],profile,lobes:6,barW:7,zones:[],collar:61.8,soft:F.rubber(0x191c1f,.86),hard:F.plastic(0x2b3035,.58)});
 for(let i=0;i<30;i++)s.box(soft,0,0,0,1.25,9.4,1.5,held.clone().multiply(new T.Matrix4().makeRotationZ((i+.5)*tau/30)).multiply(pose(0,-12.5,56.5,pi/2+.075,0,0)),.35);
 s.turn(cover,big?[[8.6,85.4],[8.4,86.4],[7.3,89],[6.4,101],[5.1,118],[4.8,120.4],[4.4,121],[3.55,121.2],[3.5,122],[3.5,173.2],[3.2,173.7],[2.7,173.8]]
  :[[6.9,80.4],[6.7,81.3],[6.1,83.4],[5.6,92],[4.8,104.4],[4.6,106.2],[4.2,106.8],[3.55,107],[3.5,107.6],[3.5,143.2],[3.2,143.7],[2.7,143.8]],at,32,{crease:30});
 const rings=[],q=2.75/3;
 for(let j=0;j<=22;j++){
  const t=j/22,yy=190.4+t*14.6,r0=Math.min(3,(big?.75:.5)+(205-yy)*Math.tan(28*rad)),w=mix(3.1,big?.62:.46,ease(.12,.62,t));
  rings.push(Array.from({length:64},(_,i)=>{
   const a=(i+.5)*tau/64,lo=Math.min(Math.abs(Math.sin(a)),Math.abs(Math.cos(a))),r=Math.min(r0,Math.max(w/Math.max(lo,.02),r0*.34));
   return [q*r*Math.cos(a+pi/4),q*r*Math.sin(a+pi/4),end-(205-yy)*q];
  }));
 }
 s.loft(M.oxide,rings,{at,end:true,crease:26});
 const on=(text,yy,w,h,o)=>{
  const r=table(profile)(yy)+.12;
  s.mark(text,w,h,held.clone().multiply(new T.Matrix4().makeBasis(new T.Vector3(1,0,0),new T.Vector3(0,0,1),new T.Vector3(0,-1,0)).setPosition(0,-r,yy)),{bend:r,color:'#c9ced2',...o});
 };
 on('PH'+ph,27,9.4,4.1);
 on('',38,6,6,{draw(c,k){
  c.lineWidth=.42*k;c.beginPath();c.arc(0,0,2.6*k,0,tau);c.stroke();c.lineWidth=.8*k;c.beginPath();
  c.moveTo(-1.5*k,0);c.lineTo(1.5*k,0);c.moveTo(0,-1.5*k);c.lineTo(0,1.5*k);c.stroke();}});
 s.done();
}
// Compact 172 x 54 mm toggle crimper for bare 1.25 / 2 / 5.5 lugs; outlines scaled from a catalogue plate.
const tool172=l=>l.map(([px,py])=>{const u=px-265,v=py-40;return [(.983*u-.181*v)*.1113+7,60-(.181*u+.983*v)*.1113];});
const CRIMP={
 head:tool172([[80,95],[110,72],[262,36],[300,44],[325,72],[412,180],[470,385],[380,420],[335,425],[238,425],[232,470],[92,470],[62,335]]),
 left:tool172([[108,482],[158,460],[245,474],[290,560],[298,700],[312,832],[240,770],[120,645],[132,608],[98,530]]),
 right:tool172([[285,478],[425,393],[476,415],[488,520],[522,555],[500,660],[440,790],[440,862],[375,800],[342,702],[205,706],[190,668],[246,500]]),
 gripL:tool172([[108,634],[62,658],[50,690],[84,716],[128,738],[172,845],[212,1000],[248,1120],[282,1350],[298,1490],[312,1568],[350,1606],[394,1592],[402,1500],[386,1240],[350,900],[326,826],[232,742]]),
 gripR:tool172([[528,538],[572,546],[548,620],[542,700],[576,830],[618,980],[655,1095],[694,1250],[750,1370],[792,1440],[784,1502],[740,1528],[698,1510],[664,1430],[570,1200],[474,960],[436,872],[432,802],[480,700],[516,600]])
};
const crimpPlan=(x,y,grow)=>{const f=Object.values(CRIMP).map(p=>poly(p,grow));return (px,py)=>Math.min(...f.map(g=>g(px-x,py-y)));};
// Moulded grip: a rounded pillow over an exact plan outline.
function pillow(s,mat,plan,z0,z1,at,r=4.2){
 const n=7,st=[];for(let i=0;i<=n;i++){const a=i/n*pi/2;st.push([r*(1-Math.sin(a)),z0+r*(1-Math.cos(a))]);}
 for(let i=0;i<=n;i++){const a=i/n*pi/2;st.push([r*(1-Math.cos(a)),z1-r*(1-Math.sin(a))]);}
 s.skin(mat,plan,st,{at,crease:48});
}
const boxOf=(p,m=3)=>[Math.min(...p.map(q=>q[0]))-m,Math.min(...p.map(q=>q[1]))-m,Math.max(...p.map(q=>q[0]))+m,Math.max(...p.map(q=>q[1]))+m];
// Corner cutting turns traced points into moulded curves.
const flow=(p,k=2)=>{for(;k--;)p=p.flatMap((a,i)=>{const b=p[(i+1)%p.length];return [[mix(a[0],b[0],.22),mix(a[1],b[1],.22)],[mix(a[0],b[0],.78),mix(a[1],b[1],.78)]];});return p;};
const softPlan=(p,round,step=.55)=>trace(poly(inset(area(p)>0?p:p.slice().reverse(),round),round),...boxOf(p),step,.03);
function crimper(mat,F,M,x,y){
 F.ground=F.metal(0xb9c0c5,.22,.92);
 const s=sculpt(mat,'terminalCrimper',x,y,FLOOR),cast=F.black(0x2b2e31,.56,.55),link=F.black(0x22262a,.32,.74),pin=F.polish(0x646b72,.38,.82),grip=F.rubber(0x1b1e21,.82),tag=F.plastic(0xd2a01c,.6);
 const pt=(px,py)=>tool172([[px,py]])[0];
 // Two forged jaws: female nests on the left, stepped indenters on the right, meeting on a slanted line
 const a=pt(168,72),b=pt(236,262),n=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[1]-a[1])/n,uy=-(b[0]-a[0])/n,side=(px,py)=>(px-a[0])*ux+(py-a[1])*uy;
 const nest=[[182,102,1.55],[193,151,2.15],[206,206,2.95]].map(([u,v,r])=>[...pt(u,v),r]),shell=poly(inset(CRIMP.head,1.4),1.4);
 const sign=side(...pt(100,180))<0?1:-1,L=(px,py)=>sign*side(px,py);
 let female=(px,py)=>Math.max(shell(px,py),L(px,py)+.12);for(const q of nest)female=cut(female,dot(...q));
 let male=(px,py)=>Math.max(shell(px,py),-L(px,py)+.12);
 const bump=nest.map(([u,v,r])=>dot(u+ux*sign*(r*.55),v+uy*sign*(r*.55),r*.62));male=join(0,male,...bump.map(g=>(px,py)=>Math.max(g(px,py),-L(px,py)-r0(py))));
 function r0(){return 1.5;}
 for(const jaw of [female,male])s.skin(cast,trace(jaw,...boxOf(CRIMP.head),.32,.03),[[.8,2.6],[0,3.4],[0,10.8],[.3,11.5],[1,11.9]],{crease:30});
 // Hardened die lands: a ground crescent round each nest and a crown on each indenter
 for(const [u,v,r] of nest)land(s,F,(px,py)=>Math.max(dot(u,v,r+.55)(px,py),-dot(u,v,r+.02)(px,py),L(px,py)+.14),[u-r-1.5,v-r-1.5,u+r+1.5,v+r+1.5],11.9,.13);
 for(const [u,v,r] of nest){const cx=u+ux*sign*(r*.55),cy=v+uy*sign*(r*.55);land(s,F,(px,py)=>Math.max(dot(cx,cy,r*.6)(px,py),-dot(cx+ux*sign*.4,cy+uy*sign*.4,r*.6)(px,py),-L(px,py)-1.4),[cx-r-1,cy-r-1,cx+r+1,cy+r+1],11.9,.1);}
 // Recessed die panel edges, printed die sizes
 [[122,114,'1.25',5.9],[122,166,'2',5],[118,217,'5.5',5]].forEach(([u,v,t,w])=>{
  const [X,Y]=pt(u,v);s.skin(tag,slab(w,3.5,.9),[[0,11.7],[0,12.15],[.25,12.35]],{at:pose(X,Y,0,0,0,.02),base:null});s.mark(t,w*.8,2.7,pose(X,Y,12.4),{color:'#1c1a14'});});
 const [p1,p2,k1,k2,k3,k4]=[[130,315],[350,262],[160,525],[425,455],[297,522],[400,712]].map(q=>pt(...q));
 const bridge=trace(join(6,dot(...p1,6),dot(...p2,6),bar(p1[0]+5,p1[1]-5,p2[0]-5,p2[1]-5.2,5.8,5.8)),-26,14,26,46,.4);
 for(const z of [11.8])s.skin(link,bridge,[[.4,z],[0,z+.5],[0,z+2],[.5,z+2.8],[1.5,z+3.2]],{crease:36});
 s.skin(link,bridge,[[.5,.2],[0,.7],[0,2.4],[.3,2.7]],{crease:36});
 for(const q of [p1,p2])s.turn(pin,[[3.3,14.8],[3.3,16],[2.8,16.6],[0,16.75]],pose(...q),32);
 // Toggle plates: the left handle runs inside, the right one straddles it
 s.skin(link,softPlan(CRIMP.left,1.6,.45),[[.5,3.6],[0,4.1],[0,10],[.5,10.7]],{crease:30});
 const right=softPlan(CRIMP.right,1.8,.45);s.skin(link,right,[[.5,.9],[0,1.4],[0,3],[.4,3.5]],{crease:30});s.skin(link,right,[[.4,10.8],[0,11.2],[0,12.9],[.7,13.6]],{crease:30});
 for(const [q,z,r] of [[k1,10.6,2.9],[k2,13.4,2.9],[k3,13.4,2.7],[k4,13.4,2.5]]){s.turn(link,[[r+1.5,z],[r+1.5,z+.35],[r+1,z+.7],[r,z+.75]],pose(...q),32);s.turn(q===k2?pin:link,[[r,z],[r,z+1.3],[r-.5,z+1.8],[0,z+1.95]],pose(...q),28);}
 for(const p of [CRIMP.gripL,CRIMP.gripR])pillow(s,grip,softPlan(flow(p),1.2),.4,14.6,null,3.4);
 // Lanyard eyes near the tails
 for(const [u,v] of [[407,1524],[682,1478]])s.skin(grip,slab(8.4,8,2.2,...pt(u,v)),[[1,4],[0,5],[0,10],[1,11]],{holes:[{pts:circle(1.3,20,...pt(u<500?u+20:u-22,v+4)),steps:[[.2,11],[0,10.7],[0,4.3],[.2,4]]}]});
 s.done();
}
/* ---------- small parts taken from this build ---------- */
// M4 x 16 zinc pan-head with a combined cross/slot recess, the panel's mounting screw.
function screwInto(s,zinc,dark,at){
 const cross=trace(join(0,rect(0,0,5.4,1.05,.2),rect(0,0,1.15,4.6,.3)),-4,-4,4,4,.22,.02);
 s.skin(zinc,circle(4,40),[[.5,0],[.1,.25],[0,.6],[.12,1.5],[.5,2.1],[1.15,2.5]],{at,crease:50,
  pits:[{pts:cross,steps:[[0,2.5],[-.12,1.1]],floor:dark}]});
 const th=[[2,.1],[2,-1.2]];
 for(let z=-1.5;z>-15;z-=.7)th.push([1.62,z],[2,z-.35]);
 th.push([1.5,-15.6],[1.2,-16],[0,-16]);
 s.turn(zinc,th,at,20,{crease:18});
}
function screws(parent,list,alloy,name='panScrews'){
 const F=finishes(alloy),s=sculpt(parent,name,0,0,0),zinc=F.polish(0xc6ccd0,.32,.84),dark=F.polish(0x5b6268,.5,.7);
 for(const [x,y,z,deg,up] of list){
  // Lying screws rest on the rim of the head and the thread crest.
  const at=up?pose(x,y,z+2.5,pi,0,deg*rad):pose(x,y,z+4,0,0,deg*rad).multiply(pose(0,0,0,pi/2-Math.atan2(2,16),0,0));
  screwInto(s,zinc,dark,at);
 }
 return s.done();
}
// 35 x 7.5 mm top-hat rail, 1 mm steel, rolled corners and punched slots.
function dinRail(parent,x,y,z,len,ang,alloy){
 const F=finishes(alloy),s=sculpt(parent,'dinRailCut',x,y,z,ang),zinc=F.metal(0xb7bec4,.36,.84),n=Math.floor(len/25);
 const slots=Array.from({length:n},(_,i)=>slab(6.2,15,3.05,0,(i-(n-1)/2)*25));
 s.skin(zinc,slab(20.4,len,.05,0,0,1),[[0,0],[0,1]],{holes:slots.map(pts=>({pts,steps:[[.15,1],[0,.85],[0,.15],[.15,0]]}))});
 const mid=[[10.1,.5],[11.4,.5]];
 for(let i=0;i<=5;i++){const a=i/5*pi/2;mid.push([11.4+1.1*Math.sin(a),1.6-1.1*Math.cos(a)]);}
 for(let i=0;i<=5;i++){const a=i/5*pi/2;mid.push([13.6-1.1*Math.cos(a),5.9+1.1*Math.sin(a)]);}
 mid.push([17.5,7]);
 const side=o=>mid.map((p,i)=>{const a=mid[Math.max(0,i-1)],b=mid[Math.min(mid.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
  return [p[0]+(b[1]-a[1])/l*o,p[1]-(b[0]-a[0])/l*o];});
 for(const m of [-1,1]){
  const pts=[...side(.5),...side(-.5).reverse()].map(p=>[m*p[0],p[1]]);if(area(pts)<0)pts.reverse();
  s.skin(zinc,pts,[[.08,0],[0,.1],[0,len-.1],[.08,len]],{at:pose(0,len/2,0,pi/2,0,0),crease:30});
 }
 return s.done();
}
// All-metal drafting pencil: matte black hexagonal barrel, knurled grip in the same finish,
// stepped nose, grade window and the thin red ring under the push button.
function pencil(parent,x,y,z,ang,alloy){
 const F=finishes(alloy),s=sculpt(parent,'draftingPencil',x,y,z,ang),Z=4.42,at=alongY(0,-70,Z);
 const coat=F.polish(0x202326,.5,.5),knurl=F.polish(0x1b1d20,.46,.5),bright=F.polish(0xcfd5d9,.2,.9),red=F.gloss(0xb5161f,.4),lead=F.gloss(0x17191b,.6);
 s.turn(lead,[[.25,0],[.25,1.8]],at,10);s.turn(bright,[[.28,1.6],[.42,1.7],[.42,6]],at,20);
 // Plain guide tube, small fillet, collar
 s.turn(coat,[[.42,5.8],[1.2,5.8],[1.34,6],[1.34,10.6],[1.5,11],[2.1,11.4],[2.75,11.7],[3.35,12.2],[3.5,12.5],[3.5,13.6],[3.35,13.8]],at,44,{crease:28});
 const mesh=(y0,y1,r,n,step,bump)=>{const q=[],m=Math.round((y1-y0)/step);for(let j=0;j<=m;j++)q.push(circle(1,n).map((p,i)=>{const k=r+(j&&j<m&&(i+j)%2===0?bump:0);return [p[0]*k,p[1]*k,mix(y0,y1,j/m)];}));s.loft(knurl,q,{at,zig:true,crease:8});};
 mesh(13.8,42.6,3.4,72,.44,.2);
 const hex=[];for(const [yy,lim] of [[42.5,3.5],[42.6,4.2],[43,4.5],[43.4,9],[108.6,9],[109,4.5],[109.4,4.2],[109.5,3.9]])hex.push(Array.from({length:72},(_,i)=>{
  const a=i*tau/72,w=((a+pi/6)%(pi/3))-pi/6,q=Math.min(3.95/Math.cos(w),lim,4.42);return [q*Math.sin(a),q*Math.cos(a),yy];}));
 s.loft(coat,hex,{at,crease:20});
 // Clip band, plain neck, knurled sleeve with the grade window, red ring, thin cap, smooth push button
 s.turn(coat,[[3.9,109.7],[4.3,109.9],[4.36,110.2],[4.36,114.4],[4.2,114.7],[3.95,114.8],[3.95,119.4],[3.8,119.6]],at,48,{crease:28});
 mesh(119.6,129,3.8,60,.5,.2);
 s.turn(red,[[3.75,128.9],[3.95,129.1],[3.95,130.2]],at,48);
 s.turn(coat,[[3.95,130.2],[4,130.4],[4,130.9],[3.7,131.2],[2.5,131.2],[2.5,139.6],[2.2,140],[0,140]],at,40,{crease:28});
 s.skin(F.gloss(0x0a0b0c,.35),slab(2.9,5.4,1.45,0,54.2,8),[[0,Z+3.2],[0,Z+4.02],[.12,Z+4.08]],{base:null});
 s.mark('HB',3.4,2,pose(0,54.2,Z+4.12,0,0,pi/2),{color:'#f2f4f5'});
 // One-piece clip: rounded strip rising off the band, pinched to a rib where it touches the barrel
 const run=[[43.6,4.1,2.6],[46.4,4.5,3],[48.4,5.5,3],[48.4,6.7,3],[46.8,7.2,3],[42,7,3],[32,6.5,2.9],[22,6.1,2.8],[18,5.9,2.7],[16,5.4,2.5],[15.2,4.9,2]],L=spline(run.map(p=>[p[0],p[1],p[2]]),44);
 s.loft(coat,L.map((p,i)=>{const a=L[Math.max(0,i-1)],b=L[Math.min(44,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),ny=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;
  return Array.from({length:16},(_,j)=>{const c=j*tau/16,u=superPow(Math.cos(c),.6)*p[2]/2,v=superPow(Math.sin(c),.6)*.5;return [u,p[0]+ny*v,Z+p[1]+nz*v];});}),{start:true,end:true,crease:40});
 s.mark('0,5 mm',9,2.1,pose(0,22-12.5,Z+3.99,0,0,pi/2),{color:'#e0685a',weight:'normal'});
 return s.done();
}
// Offcut of the slotted wiring duct with its lid leaning alongside.
function duct(parent,x,y,z,len,ang,alloy){
 const F=finishes(alloy),s=sculpt(parent,'ductCut',x,y,z,ang),pvc=F.plastic(0xd3d4d0,.6),W=25,H=25;
 s.skin(pvc,slab(W,len,.1,0,0,1),[[0,0],[0,1.4]]);
 const comb=[[0,0]],n=Math.floor(len/10);comb.push([n*10,0]);
 for(let i=n-1;i>=0;i--){const o=i*10;comb.push([o+8.6,7.6],[o+8.6,H-4.2],[o+9.1,H-3.6],[o+9.1,H-.8],[o+8.4,H],[o+1.6,H],[o+.9,H-.8],[o+.9,H-3.6],[o+1.4,H-4.2],[o+1.4,7.6],[o+1,6.9],[o-1,6.9]);}
 comb.splice(-1,1,[0,6.9]);
 const clean=comb.filter((p,i)=>!i||Math.hypot(p[0]-comb[i-1][0],p[1]-comb[i-1][1])>.05);
 for(const m of [-1,1])s.skin(pvc,clean,[[.15,0],[0,.15],[0,1.35],[.15,1.5]],{at:pose(m*(W/2-.75)-.75,-n*5,0,0,0,0).multiply(new T.Matrix4().makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0)))});
 const lid=[[-13.4,0],[-12.1,0],[-12.1,.9],[-12.4,1.3],[-12.4,4.6],[12.4,4.6],[12.4,1.3],[12.1,.9],[12.1,0],[13.4,0],[13.7,.5],[13.7,5.4],[13.2,6],[-13.2,6],[-13.7,5.4],[-13.7,.5]];
 s.skin(pvc,lid,[[.1,0],[0,.1],[0,len*.8-.1],[.1,len*.8]],{at:pose(39,len*.4-4,0,0,0,-7*rad).multiply(pose(0,0,0,pi/2,0,0))});
 return s.done();
}
/* ---------- hook-up wire shared by every loose end on the benches ---------- */
const WIRE_JACKET={red:0x8f1d22,black:0x15171a,yellow:0xc7a02c};
const jacketMat=(color,roughness=.48)=>new T.MeshStandardMaterial({color,roughness,metalness:0,side:T.DoubleSide});
function copperMat(){
 const m=new T.MeshStandardMaterial({color:0xc67c46,roughness:.30,metalness:.88});m.userData.alloy=.88;return m;
}
// Welds position/normal geometries into one indexed geometry.
function weld(list){
 const P=[],N=[],I=[];
 for(const g of list){
  const p=g.attributes.position,n=g.attributes.normal,base=P.length/3;
  for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));}
  if(g.index)for(const i of g.index.array)I.push(base+i);else for(let i=0;i<p.count;i++)I.push(base+i);
  g.dispose();
 }
 const out=new T.BufferGeometry();
 out.setAttribute('position',new T.Float32BufferAttribute(P,3));
 out.setAttribute('normal',new T.Float32BufferAttribute(N,3));
 out.setIndex(I);return out;
}
// Stripped 19-strand conductor (1 + 6 + 12, laid as one twist) along +Z, for a jacket of radius r.
// Thin-walled PVC hook-up wire (e.g. 1.0 SQ yellow) fills more of the outer diameter than thick-walled silicone power wire.
function strandTip(r,len,seed=0,thinWall=false){
 const s=r*(thinWall?.136:.112),lay=5.2,w=tau/lay,sides=7,flush=len<1,steps=flush?1:10,bury=.6;
 const P=[],N=[],I=[];let count=0;
 for(const [rho,n,phase] of [[0,1,0],[2*s,6,0],[4*s,12,pi/12]])for(let i=0;i<n;i++){
  const jit=Math.abs(Math.sin(++count*12.9898+seed*78.233)*43758.5453)%1;
  const L=flush?len:len-rho/(4*s||1)*.3-jit*.28,base=P.length/3;
  let end,T0;
  for(let k=0;k<=steps;k++){
   const z=-bury+(L+bury)*k/steps,phi=phase+i*tau/n+w*z;
   // The lay opens very slightly where the cutter let go of it.
   const q=rho*(1+.08*Math.max(0,z/len)**3),c=Math.cos(phi),sn=Math.sin(phi);
   const C=new T.Vector3(q*c,q*sn,z),Tn=new T.Vector3(-q*sn*w,q*c*w,1).normalize();
   const U=new T.Vector3(c,sn,0),V=new T.Vector3().crossVectors(Tn,U),rad2=s*(k===steps&&!flush?.78:1.04);
   for(let j=0;j<sides;j++){
    const a=j*tau/sides,nx=U.x*Math.cos(a)+V.x*Math.sin(a),ny=U.y*Math.cos(a)+V.y*Math.sin(a),nz=U.z*Math.cos(a)+V.z*Math.sin(a);
    P.push(C.x+nx*rad2,C.y+ny*rad2,C.z+nz*rad2);N.push(nx,ny,nz);
   }
   end=C;T0=Tn;
  }
  for(let k=0;k<steps;k++)for(let j=0;j<sides;j++){
   const a=base+k*sides+j,b=base+k*sides+(j+1)%sides,c=a+sides,d=b+sides;
   I.push(a,b,d,a,d,c);
  }
  // Cut face of the strand, with its own normals.
  const last=base+steps*sides,cap=P.length/3;
  for(let j=0;j<sides;j++){P.push(P[3*(last+j)],P[3*(last+j)+1],P[3*(last+j)+2]);N.push(T0.x,T0.y,T0.z);}
  const tip=flush?0:s*.4;
  P.push(end.x+T0.x*tip,end.y+T0.y*tip,end.z+T0.z*tip);N.push(T0.x,T0.y,T0.z);
  for(let j=0;j<sides;j++)I.push(cap+j,cap+(j+1)%sides,cap+sides);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
 g.setIndex(I);return g;
}
// Lays a tip built along +Z onto a cut end.
function aim(g,point,dir){
 return g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),dir.clone().normalize()))
  .translate(point.x,point.y,point.z);
}
// Square-cut shoulder closing a TubeGeometry: it reuses the end ring, so there is no sliver gap.
function shoulder(tube,curve,atEnd){
 const {radialSegments:n,tubularSegments:m}=tube.parameters,p=tube.attributes.position,first=atEnd?m*(n+1):0;
 const c=curve.getPointAt(atEnd?1:0),d=curve.getTangentAt(atEnd?1:0).multiplyScalar(atEnd?1:-1);
 const P=[],N=[],I=[];
 for(let j=0;j<=n;j++){P.push(p.getX(first+j),p.getY(first+j),p.getZ(first+j));N.push(d.x,d.y,d.z);}
 P.push(c.x,c.y,c.z);N.push(d.x,d.y,d.z);
 for(let j=0;j<n;j++)I.push(...(atEnd?[n+1,j,j+1]:[n+1,j+1,j]));
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
 g.setIndex(I);return g;
}
window._evWireKit={jacket:WIRE_JACKET,jacketMat,copperMat,strandTip,aim,shoulder,weld};
// Trimmed ends of the build's own red, black and yellow hook-up wire.
function offcuts(parent,x,y,z){
 const root=new T.Group();root.name='wireOffcuts';root.position.set(x,y,z);root.rotation.z=-8*rad;parent.add(root);
 const bins=new Map(),copper=[];
 [[-42,0,24,26,'red',1.6],[-14,14,-15,36,'black',1.6],[14,0,32,30,'yellow',1.15],[42,14,-18,33,'red',1.6]].forEach(([px,py,deg,L,c,q],k)=>{
  const a=deg*rad,p=(u,v)=>new T.Vector3(px+v*Math.cos(a)-u*Math.sin(a),py+v*Math.sin(a)+u*Math.cos(a),q);
  const curve=new T.CatmullRomCurve3([p(-L/2,0),p(-L/6,2+k%2*2),p(L/6,1),p(L/2,0)],false,'centripetal');
  const tube=new T.TubeGeometry(curve,36,q,18);
  if(!bins.has(c))bins.set(c,[]);
  bins.get(c).push(shoulder(tube,curve,false),shoulder(tube,curve,true),tube);
  // One end stripped, the other left as the cutter made it. Yellow 1.0 SQ PVC has thinner insulation than red/black silicone.
  const thin=c==='yellow';
  copper.push(aim(strandTip(q,6,k,thin),curve.getPointAt(1),curve.getTangentAt(1)),
   aim(strandTip(q,.2,k,thin),curve.getPointAt(0),curve.getTangentAt(0).negate()));
 });
 const add=(list,mat)=>{const m=new T.Mesh(weld(list),mat);m.castShadow=m.receiveShadow=true;m.raycast=()=>{};root.add(m);};
 for(const [c,list] of bins)add(list,jacketMat(WIRE_JACKET[c],c==='yellow'?.44:.64));
 add(copper,copperMat());
 return root;
}
function foam(g,F){
 const s=sculpt(g,'foamTray',1520,-460,0,-1),W=316,H=424;
 const cell=grain(256,29,(h,n,rnd)=>{
  pebbles(3000,165,222)(h,n,rnd);for(let i=0;i<h.length;i++)h[i]+=22*(rnd()-.5);
 });
 const eva=F.make(0x24282c,.97,cell,.32),low=F.make(0x525a62,.95,cell,.3);
 const P=(f,x0,y0,x1,y1)=>trace(f,x0,y0,x1,y1,1.1,.05);
 // Shadow outlines follow each tool, with a thumb relief at its balance point.
 const relief=(x,y,r=12)=>join(0,bar(x-r*.75,y,x+r*.75,y,r));
 const wrenchCut=(x,y,z,len)=>join(4,bar(x,y-len/2+z*.83,x,y+len/2-z*1.05,z*.66),dot(x,y-len/2+z*.83,z*1.0),dot(x,y+len/2-z*1.05,z*1.32),relief(x,y,11));
 const drive=(x,y,L,r=1,h=1)=>join(3,bar(x,y+21.8*r-2.8,x,y+36*h,21.8*r,21.6*r),bar(x,y+36*h,x,y+62*h,21*r,15.6*r),bar(x,y+62*h,x,y+84*h,15.4*r,13.4*r),bar(x,y+84*h,x,y+L+1,9.6*r,6),relief(x,y+42*h,18*r));
 const pliers=(x,y)=>join(4,crimpPlan(x,y,2.4),relief(x+2,y-30,17));
 const cuts=[P(wrenchCut(-122,82,13,160),-156,-10,-88,180),P(drive(-66,-10,186),-104,-34,-28,206),P(drive(-4,-10,156,.83,.942),-42,-34,34,192),P(pliers(92,130),36,-34,150,206)];
 const bins=[[-111,-116,66],[-37,-116,66],[37,-116,66],[111,-116,66]].map(([x,y,w])=>slab(w,140,8,x,y,8));
 s.skin(low,slab(W,H,15,0,0,10),[[1,0],[0,.8],[0,FLOOR-.4],[.4,FLOOR]]);
 s.skin(eva,slab(W,H,15,0,0,10),[[.5,FLOOR],[0,FLOOR+.4],[0,TOP-1.8],[.6,TOP-.6],[1.9,TOP]],{base:null,crease:40,
  holes:[...cuts,...bins].map(pts=>({pts,steps:[[1,TOP],[.25,TOP-.55],[0,TOP-1.4],[0,FLOOR+.02]]}))});
 const tag=(t,x,y,w,h=4.4)=>s.mark(t,w,h,pose(x,y,TOP+.05),{color:'#cdd3d7'});
 tag('13',-122,-15,6.4);tag('PH2',-47,150,9.6);tag('PH1',14,150,9.6);tag('1.25 / 2 / 5.5',92,197,27);
 tag('1.0SQ Y',-111,-196,14);tag('6SQ R',-37,-196,12);tag('ANL',37,-196,8);tag('M4 × 16',111,-196,17);
 s.done();return s.root;
}
function steel(g,ctx){
 // Every tool already sits in its own cutout, so the bench must not nudge them.
 g.userData.shuffled=true;
 const F=finishes(ctx.alloy),mat=foam(g,F);
 const M=metals(F);
 wrench(mat,F,M,13,160,-122,82);
 driver(mat,F,M,-66,-10,2);driver(mat,F,M,-4,-10,1);crimper(mat,F,M,92,130);
 // Spares are the panel's own parts: bare forks and rings, fuse, connector, mounting screws.
 [['wire119',-128,-78,12],['wire127',-108,-88,-24],['wire36',-94,-72,47],['wire120',-126,-116,81],['wire128',-102,-122,8],['wire37',-118,-148,-33]].forEach(([k,x,y,a])=>ctx.terminal(mat,k,x,y,FLOOR,a));
 [['wire10',-52,-76,18],['wire25',-26,-90,-41],['wire12',-48,-116,97],['wire23',-24,-136,8]].forEach(([k,x,y,a])=>ctx.terminal(mat,k,x,y,FLOOR,a));
 ctx.spare(mat,'anl',26,-108,FLOOR,4);ctx.spare(mat,'xt1plug',54,-136,FLOOR,14);
 screws(mat,[[96,-72,FLOOR,20],[122,-80,FLOOR,-62],[104,-104,FLOOR,115],[128,-116,FLOOR,8],[98,-138,FLOOR,-28],[122,-150,FLOOR,71],[112,-126,FLOOR,-110]],ctx.alloy);
 dinRail(g,-674,-760,0,140,86,ctx.alloy);
 screws(g,[[-548,-754,0,34],[-524,-768,0,-71]],ctx.alloy,'looseScrews');
 buildFoldedPouch(g,ctx.alloy);
}
/* ================= personal roll: waxed canvas and precision tools ================= */
const superPow=(v,e)=>Math.sign(v)*Math.abs(v)**e;
function kitFinishes(alloy){
 const F=finishes(alloy);
 const blacking=F.black;
 F.brass=F.polish(0xb5914a,.32,.86);F.brass.map=F.skin('tarnish');F.gold=F.polish(0xc8a350,.26,.90);F.nickel=F.polish(0xc4c9cd,.24,.88);const old=(c,r,m,e)=>{const q=F.polish(c,r,m);q.map=q.bumpMap=F.skin('aged');q.roughnessMap=F.skin('agedSheen');q.bumpScale=.12;q.envMapIntensity=e;q.vertexColors=true;return q;};F.eyelet=old(0x7d7770,.42,.96,1.22);F.antique=old(0xa8925c,.50,.95,1.18);
 const ground=(k,c,r,m,b)=>{const q=F.polish(c,r,m);q.map=q.bumpMap=F.skin(k);q.roughnessMap=F.skin(k);q.bumpScale=b;return q;};
 F.bronze=ground('brushed',0x62584f,.38,.92,.14);F.blade=F.polish(0x57504b,.2,.9);F.oxide=ground('blasted',0x43474c,.52,.66,.34);F.dip=F.dipped(0x0b0c0e,.27);
 F.tpr=F.make(0x17191c,.66,F.skin('leathery'),1.0);F.dimple=F.rubber(0x0e1012,.74);F.spring=F.polish(0x36363a,.34,.8);F.black=F.gloss(0x08090a,.6);F.bright=F.polish(0x9ba3aa,.27,.88);F.ground=F.metal(0xb9c0c5,.24,.9);
 F.honed=F.metal(0x6a645f,.2,.92);
 // Cloth and leather maps are costly, so they are drawn only when a part asks for them.
 const once=(k,make)=>Object.defineProperty(F,k,{configurable:true,get(){const v=make();Object.defineProperty(F,k,{value:v});return v;}});
 const sheetOnce=(k,make)=>once(k,()=>keep('kit.'+k,make));
 // Grain side: pores under a net of fine, short wrinkles that run slantwise over the strap
 sheetOnce('grainy',()=>grain(512,17,(h,n,rnd)=>{
  const c=cloud(n,rnd,5,5,3);for(let i=0;i<h.length;i++)h[i]=188+22*(rnd()-.5)+34*(c[i]-.5);
  for(let i=0;i<5200;i++){let x=rnd()*n,y=rnd()*n,d=pi/2+(rnd()<.72?.55:-.75)+(rnd()-.5)*.8;const l=7+rnd()*rnd()*46,v=16+46*rnd()*(.35+c[(y|0)*n+(x|0)]);
   for(let j=0;j<l;j++){const e=v*Math.sin((j+.5)/l*pi),X=((x|0)+n)%n,Y=((y|0)+n)%n,k=Y*n+X;h[k]-=e;h[Y*n+(X+1)%n]-=e*.45;h[Y*n+(X+n-2)%n]+=e*.32;x+=Math.cos(d);y+=Math.sin(d);d+=(rnd()-.5)*.34;}}
 }));
 sheetOnce('fibre',()=>grain(256,31,(h,n,rnd)=>{const a=new Float32Array(n*n);for(let i=0;i<n*34;i++){let x=rnd()*n,y=rnd()*n,d=rnd()*tau;const v=.25+.75*rnd();for(let j=0;j<7;j++){a[(y|0)%n*n+(x|0)%n]=v;d+=(rnd()-.5)*.9;x=(x+Math.cos(d)+n)%n;y=(y+Math.sin(d)+n)%n;}}for(let i=0;i<h.length;i++)h[i]=138+92*a[i]+16*(rnd()-.5);}));
 // Oil-tanned strap: tight pores, faint stretch lines along the length, darker and paler pull-up patches.
 sheetOnce('tone',()=>{const t=grain(256,83,(h,n,rnd)=>{
  const c=Array.from({length:26},()=>[rnd()*n,rnd()*n,9+rnd()*34,(rnd()-.42)*128]),line=Array.from({length:n},()=>rnd()),w=Array.from({length:8},()=>rnd()*tau);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   let v=164;for(const [a,b,r,q] of c){let dx=Math.abs(x-a),dy=Math.abs(y-b);dx=Math.min(dx,n-dx);dy=Math.min(dy,n-dy);const d=(dx*dx/2.6+dy*dy)/(r*r);if(d<4)v+=q*Math.exp(-d*1.6);}
   const k=y+3*Math.sin(x/n*tau*2+w[y&7]);v+=9*(line[(k|0)&(n-1)]-.5)+(rnd()<.035?-34*rnd():0)+7*(rnd()-.5);h[y*n+x]=v-7*Math.max(0,Math.sin(x/n*tau*22+2.4*Math.sin(y/n*tau*3+x/n*tau*2)))**6;
  }
  for(let i=0;i<620;i++){const f=i>70;let x=rnd()*n,y=rnd()*n,d=f?pi/2+(rnd()<.7?.5:-.7)+(rnd()-.5)*.8:(rnd()<.7?0:pi/2)+(rnd()-.5)*1.1;const l=f?4+rnd()*14:12+rnd()*70,b=f?(rnd()<.6?1:-1)*(8+26*rnd()):(rnd()<.75?1:-1)*(16+42*rnd());for(let j=0;j<l;j++){const k=((y|0)+n)%n*n+((x|0)+n)%n;h[k]+=b*Math.sin(j/l*pi);x+=Math.cos(d);y+=Math.sin(d);d+=(rnd()-.5)*.06;}}
 
  // Years of use: dry scuffs that go through to the pale fibre, nicks, and dark drops of oil
  for(let i=0;i<150;i++){let x=rnd()*n,y=rnd()*n;const d=rnd()*tau,l=5+rnd()*rnd()*44,v=30+66*rnd(),b=(rnd()-.5)*.05;for(let j=0;j<l;j++){const e=v*Math.sin((j+.5)/l*pi),a=d+b*j;for(let w=0;w<2;w++)h[((y|0)+w+n)%n*n+((x|0)+n)%n]+=e*(w?.4:1)*(.6+.7*rnd());x+=Math.cos(a);y+=Math.sin(a);}}
  for(let i=0;i<46;i++){const x=rnd()*n,y=rnd()*n,r=2+rnd()*6,v=(rnd()<.6?-1:.7)*(26+34*rnd()),R=Math.ceil(r);for(let q=-R;q<=R;q++)for(let p=-R;p<=R;p++){const g=(p*p+q*q)/(r*r);if(g<1)h[((y+q|0)+n)%n*n+((x+p|0)+n)%n]+=v*(1-g);}}
 });return t;});
 once('hide',()=>{const m=F.make(0x382219,.72,F.grainy,2.1);m.map=m.roughnessMap=F.tone;m.envMapIntensity=.82;m.vertexColors=true;return m;});
 // The cut side of a strap, after the photographs: close and smooth below the grain face, opening into short crumbs towards the flesh side.
 // 12 mm of length along U, the whole thickness along V
 sheetOnce('sheetCut',()=>grain(256,37,(h,n,rnd)=>{
  const body=cloud(n,rnd,9,2,3),crumb=cloud(n,rnd,46,9,2),fine=cloud(n,rnd,110,30,2),layer=cloud(n,rnd,7,26,2);
  for(let y=0;y<n;y++){const v=y/n,open=ease(.16,.8,v),skin=1-ease(.02,.13,v);for(let x=0;x<n;x++){const k=y*n+x,c=crumb[k]-.5;
   h[k]=178-20*open+26*(body[k]-.5)+(14+26*(1-open))*(layer[k]-.5)+open*(118*c-54*Math.max(0,-c-.10)*2)+(16+26*open)*(fine[k]-.5)-30*skin;}}
 }));
 once('cut',()=>{const m=F.make(0x7c5a47,.9,F.sheetCut,1.25);m.map=F.sheetCut;m.envMapIntensity=.6;m.vertexColors=true;return m;});
 once('suede',()=>{const m=F.make(0x745948,1,F.fibre,1.0);m.map=F.fibre;m.envMapIntensity=.5;m.vertexColors=true;return m;});
 // Plain-weave cotton duck, measured on the photographs of the real pouch (lattice found in 108 of 121 patches of the
 // flattened overview): warp ribs run along V, the pocket direction, 1.29 mm apart; each warp end surfaces every 1.19 mm
 // and its neighbours half a repeat later, so the plump crowns lie like bricks. The weft only shows as low saddles between.
 const duck=(I,J)=>(h,n,rnd)=>{
  const wrap=(v,m)=>((v%m)+m)%m,K=I*J,mk=()=>Float32Array.from({length:K},()=>rnd()-.5),tall=mk(),fat=mk(),su=mk(),sv=mk(),turn=mk(),phase=mk();
  const drift=cloud(n,rnd,7,7,2),slub=cloud(n,rnd,I,5,2),thick=cloud(n,rnd,5,J*2,2),lint=cloud(n,rnd,150,210,2),fluff=cloud(n,rnd,64,64,2);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const k=y*n+x,U=x/n*I+.62*(drift[k]-.5)+.16*(fluff[k]-.5),W=y/n*J+.62*(drift[(n-1-y)*n+x]-.5),c=Math.floor(U);
   // Weft between two crowns of one end: a low saddle lying across the rib
   const pick=W*2-Math.round(W*2);let top=.40*(1-2.6*pick*pick)*(.84+.5*(thick[k]-.5)),own=0;
   for(let e=c-1;e<=c+1;e++){
    const i=wrap(e,I),w=W-(i&1)*.5,r=Math.round(w),q=wrap(r,J)*I+i,b=w-r-.12*sv[q],a=U-e-.5-.13*su[q],rise=.5+.5*Math.cos(tau*b);
    // The end swells where it surfaces and is squeezed where it dives under the weft
    const half=(.44+.19*rise)*(1+.30*fat[q]+.50*(slub[k]-.5)),t=a/half;if(t<=-1||t>=1)continue;
    const z=(.30+.60*rise**.85)*(1+.40*tall[q])*(1-t*t)**.72;
    if(z>top){top=z;own=1;
     // Singles twisted together: fine slanting strands, never quite parallel
     const s=(a*(2.5+.5*turn[q])+b*(1.5+.8*turn[q]))*tau+6*phase[q];top+=(.105*Math.sin(s+3*fluff[k])+.06*Math.sin(2.7*s+5*fluff[k]))*(.35+.65*rise);}
   }
   h[k]=24+196*Math.max(0,top)+(lint[k]-.5)*(own?92:44)+(fluff[k]-.5)*44+8*(rnd()-.5);
  }
  // Loose cotton: short curled fibres standing over ribs and hollows alike
  for(let i=0;i<K*16;i++){let x=rnd()*n,y=rnd()*n,d=rnd()*tau;const l=6+rnd()*rnd()*26,v=16+52*rnd()*rnd(),b=(rnd()-.5)*.34;
   for(let j=0;j<l;j++){h[wrap(y|0,n)*n+wrap(x|0,n)]+=v*Math.sin((j+.5)/l*pi);x+=Math.cos(d);y+=Math.sin(d);d+=b;}}
 };
 // 32 ends by 36 crowns: 41.3 x 42.8 mm of cloth before it repeats
 sheetOnce('weave',()=>{const t=grain(1024,57,duck(32,36));t.repeat.set(24/(32*1.29),24/(36*1.19));return t;});
 return F;
}
// Wax cracks where cloth is folded, so creases and rubs read paler than the ground colour.
function waxCloth(F,w,h,seed,draw,cy=0,res=1,age=1){
 const k=res*Math.min(2.2,1024/Math.max(w,h)),map=keep('cloth.'+[seed,w,h].map(v=>Math.round(v)),()=>canvas(Math.round(w*k),Math.round(h*k),(c,W,H)=>{
  const rnd=noise(seed);c.fillStyle='#670921';c.fillRect(0,0,W,H);
  // Wear lives on its own layer: soft rubbing only, then broken up by a stretched cloud so nothing reads as a drawn line.
  const wear=document.createElement('canvas');wear.width=W;wear.height=H;const o=wear.getContext('2d');
  const haze=(x,y,rx,ry,a)=>{if(a<=.002)return;o.save();o.translate(p.X(x),p.Y(y));o.scale(rx*k,ry*k);const g=o.createRadialGradient(0,0,0,0,0,1);for(const [t,v] of [[0,1],[.3,.72],[.6,.27],[.82,.07],[1,0]])g.addColorStop(t,'rgba(186,104,111,'+(1.3*a*v).toFixed(4)+')');o.fillStyle=g;o.fillRect(-1,-1,2,2);o.restore();};
  const p={c,k,rnd,X:x=>(x+w/2)*k,Y:y=>(h/2-y+cy)*k,
   // Cloth rubbed over something standing proud: a wandering, swelling and fading streak
   rub(q,r,a){
    const v=new T.CatmullRomCurve3(q.map(e=>new T.Vector3(e[0],e[1],0)),false,'centripetal'),L=v.getLength(),n=Math.max(2,Math.ceil(L/(r*.42))),s=[rnd()*9,rnd()*9,rnd()*9];
    v.getSpacedPoints(n).forEach((e,i)=>{const t=i/n*L,f=clamp01(.5+.34*Math.sin(t/31+s[0])+.3*Math.sin(t/12.7+s[1])),d=r*(.45*Math.sin(t/23+s[2])+.5*(rnd()-.5)),z=r*(.75+.7*rnd());haze(e.x+d,e.y+.5*r*(rnd()-.5),z,z*(1+.5*rnd()),a*.17*(.25+f));});
   },
   fold(x0,y0,x1,y1,a,wide=1.8){const q=[];for(let i=0;i<=6;i++)q.push([mix(x0,x1,i/6)+(i%6?(rnd()-.5)*2.4:0),mix(y0,y1,i/6)+(i%6?(rnd()-.5)*2.4:0)]);p.rub(q,wide*3.1,a*.62);p.rub(q,wide*1.15,a*.36);},
   crease(x0,y0,x1,y1,a,wide=1.6){p.rub([[x0,y0],[mix(x0,x1,.5)+(rnd()-.5)*3,mix(y0,y1,.5)+(rnd()-.5)*3],[x1,y1]],wide*2.4,a*.42);},
   scuff(x,y,rx,ry,a){for(let i=0;i<7;i++)haze(x+(rnd()-.5)*rx*1.3,y+(rnd()-.5)*ry*1.3,rx*(.35+.6*rnd()),ry*(.35+.6*rnd()),a*.13);},
   // A few rubbed-through smears, never dots: short uneven clusters lying any way round
   spots(x,y,rx,ry,n,a){for(let i=0;i<n/9;i++){const u=x+(rnd()-.5)*2*rx,v=y+(rnd()-.5)*2*ry,d=rnd()*tau,l=1.5+rnd()*5,m=3+(rnd()*4|0),b=a*(.25+.75*rnd());for(let j=0;j<m;j++){const t=(j/m-.5)*l,r=.9+rnd()*2.1;haze(u+Math.cos(d)*t+(rnd()-.5)*1.6,v+Math.sin(d)*t+(rnd()-.5)*1.6,r,r*(.7+.8*rnd()),b*.55);}}},
   shade(x0,y0,x1,y1,color){c.fillStyle=color;c.fillRect(p.X(x0),p.Y(y1),(x1-x0)*k,(y1-y0)*k);}
  };
  draw(p);
  // Quiet ageing: broad faded areas, short cracks in the wax that run with the folds, a few rubs, and soft handling grime
  const area=w*h,px=()=>(rnd()-.5)*w,py=()=>cy+(rnd()-.5)*h;
  for(let i=0;i<age*area/15000;i++)haze(px(),py(),34+rnd()*52,30+rnd()*60,.13+.13*rnd());
  for(let i=0;i<age*area/5200;i++){const x=px(),y=py(),d=(rnd()<.55?0:pi/2)+(rnd()-.5)*.9,m=2+(rnd()*3|0);
   for(let j=0;j<m;j++){const l=5+rnd()*15,u=x+(rnd()-.5)*13,v=y+(rnd()-.5)*13,e=d+(rnd()-.5)*.7,q=(rnd()-.5)*3;p.rub([[u-Math.cos(e)*l,v-Math.sin(e)*l],[u-Math.sin(e)*q,v+Math.cos(e)*q],[u+Math.cos(e)*l,v+Math.sin(e)*l]],.75+.5*rnd(),.55+.45*rnd());}}
  for(let i=0;i<age*area/21000;i++)p.scuff(px(),py(),4+rnd()*9,3+rnd()*7,.55+.4*rnd());
  for(let i=0;i<age*area/11000;i++){const x=p.X(px()),y=p.Y(py()),r=(9+rnd()*26)*k,g=c.createRadialGradient(x,y,0,x,y,r),v=.07+.11*rnd();g.addColorStop(0,'rgba(34,2,11,'+v.toFixed(3)+')');g.addColorStop(.6,'rgba(34,2,11,'+(v*.5).toFixed(3)+')');g.addColorStop(1,'rgba(34,2,11,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);}
  for(let i=0;i<age*W*H/k/k/1500;i++)haze((rnd()-.5)*w,cy+(rnd()-.5)*h,14+rnd()*34,16+rnd()*46,.05+.07*rnd());
  // Break-up: long clouds along the pockets, finer ones on top
  for(const [u,v,s0,s1] of [[1,1,.2,.78],[2.3,1.6,.12,.62]]){
   const n=256,q=document.createElement('canvas');q.width=q.height=n;const g=q.getContext('2d'),I=g.createImageData(n,n),f=cloud(n,rnd,9,5,4);for(let i=0;i<n*n;i++)I.data[4*i+3]=255*(.16+.84*ease(s0,s1,f[i]));g.putImageData(I,0,0);
   const t=document.createElement('canvas');t.width=W;t.height=H;const e=t.getContext('2d');e.imageSmoothingQuality='high';for(let y=0;y<v;y++)for(let x=0;x<u;x++)e.drawImage(q,x*W/u,y*H/v,W/u+1,H/v+1);
   o.globalCompositeOperation='destination-in';o.drawImage(t,0,0);}
  c.drawImage(wear,0,0);
  // Hairline scratches in the wax
  c.lineCap='round';for(let i=0;i<age*W*H/k/k/2600;i++){const x=rnd()*W,y=rnd()*H,d=rnd()*tau,l=(4+rnd()*rnd()*34)*k,b=(rnd()-.5)*.5;c.strokeStyle='rgba(196,112,118,'+(.05+.13*rnd()).toFixed(3)+')';c.lineWidth=(.18+.24*rnd())*k;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(d+b)*l*.5,y+Math.sin(d+b)*l*.5,x+Math.cos(d)*l,y+Math.sin(d)*l);c.stroke();}
 }));
 const m=new T.MeshPhysicalMaterial({map,roughness:.86,envMapIntensity:.50,bumpMap:F.weave,bumpScale:DUCK_RELIEF,clearcoat:.32,clearcoatRoughness:.52});
 // Dye sits deep and saturated between the crowns, never black; rubbing and wax bloom only reach the crowns.
 const weaveShade=q=>{q.fragmentShader=`float waxHash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float waxCloud(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(waxHash(i),waxHash(i+vec2(1.,0.)),f.x),mix(waxHash(i+vec2(0.,1.)),waxHash(i+1.),f.x),f.y);}
`+q.fragmentShader.replace('#include <color_fragment>',`
  float yarn=texture2D(bumpMap,vBumpMapUv).g,crown=smoothstep(.17,.97,yarn),bolt=texture2D(bumpMap,vBumpMapUv*vec2(.13,.017)+.37).g+texture2D(bumpMap,vBumpMapUv.yx*vec2(.11,.013)+.71).g;
  vec3 dye=vec3(.1356,.0027,.0152);
  diffuseColor.rgb=dye+(diffuseColor.rgb-dye)*mix(.66,1.10,crown);
  diffuseColor.rgb=diffuseColor.rgb*mix(vec3(.90,.62,.84),vec3(1.20,1.12,1.24),crown)*(.83+.09*(bolt-.5))+vec3(.022,.005,.009)*smoothstep(.62,.98,yarn);
  // Every strand catches the bench light on its upper left and shades its own far side
  float strand=yarn-texture2D(bumpMap,vBumpMapUv+vec2(-.0024,.0030)).g,knot=yarn-texture2D(bumpMap,vBumpMapUv+vec2(-.0070,.0085)).g;
  diffuseColor.rgb*=clamp(1.+.80*strand+.45*knot,.70,1.42);
  #include <color_fragment>
  `).replace('#include <clearcoat_normal_fragment_maps>','#include <clearcoat_normal_fragment_maps>\nclearcoatNormal=normalize(mix(clearcoatNormal,normal,.38));').replace('#include <lights_physical_fragment>',`
  #include <lights_physical_fragment>
  material.specularColor*=mix(.10,.72,crown);
  // The wax: a thin film lying over the yarns and filling between them. It follows the cloth more than the weave, pools unevenly, and is gone where it was rubbed or cracked pale
  float rubbed=smoothstep(.10,.30,diffuseColor.g/max(.02,diffuseColor.r)),pool=mix(.35,1.2,smoothstep(.25,.78,.6*waxCloud(vBumpMapUv*.62)+.4*waxCloud(vBumpMapUv*1.9+7.3)));
  material.clearcoat*=pool*(1.-.75*rubbed);material.clearcoatRoughness=clamp(material.clearcoatRoughness+.16*(1.-pool)+.25*rubbed,.3,1.);
  `).replace('#include <roughnessmap_fragment>',`
  #include <roughnessmap_fragment>
  float spread=max(dot(dFdx(vViewPosition),dFdx(vViewPosition)),dot(dFdy(vViewPosition),dFdy(vViewPosition)));
  roughnessFactor=mix(mix(1.,roughnessFactor,crown),1.,smoothstep(.18,4.,spread));
  `);};
 m.customProgramCacheKey=()=>'duckCanvasWax';m.onBeforeCompile=weaveShade;
 // Close up the yarns are real geometry: see raise()
 m.userData.relief=()=>{const R=m.userData.rig,d=m.clone();d.userData={};d.customProgramCacheKey=()=>(R?'duckWaxRaisedRig':'duckWaxRaised')+(m.userData.back?'Two':'');d.userData.rise={value:DUCK_RISE};d.userData.blur={value:2};
  d.onBeforeCompile=q=>{weaveShade(q);if(R)Object.assign(q.uniforms,R.uniforms);const back=m.userData.back;if(back){q.uniforms.backMap={value:back};q.fragmentShader='varying float vBack;uniform sampler2D backMap;\n'+q.fragmentShader.replace('#include <map_fragment>','vec4 sampledDiffuseColor=vBack>.5?texture2D(backMap,vMapUv):texture2D(map,vMapUv);diffuseColor*=sampledDiffuseColor;');}q.uniforms.rise=d.userData.rise;q.uniforms.blur=d.userData.blur;
   q.vertexShader=`attribute vec4 a0,a1,a2,b0,b1,b2;attribute vec3 tone;uniform sampler2D bumpMap;uniform float rise,blur;vec3 clothN,clothC,clothP;vec2 clothUv;
${R?R.head:''}${m.userData.back?'varying float vBack;':''}
#define uv clothUv
#define normal clothN
#define color clothC
`+q.vertexShader.replace('void main() {',`void main() {
 clothN=normalize(b0.xyz*position.x+b1.xyz*position.y+b2.xyz*position.z);clothC=vec3(dot(tone,position));clothUv=vec2(a0.w,b0.w)*position.x+vec2(a1.w,b1.w)*position.y+vec2(a2.w,b2.w)*position.z;
 clothP=a0.xyz*position.x+a1.xyz*position.y+a2.xyz*position.z;${m.userData.back?'vBack=step(clothP.z,-.95);':''}${R?'vec3 rp,rn;rig(clothP,clothN,rp,rn);clothP=rp;clothN=rn;':''}
`).replace('#include <begin_vertex>','vec3 transformed=clothP+clothN*rise*(textureLod(bumpMap,(bumpMapTransform*vec3(clothUv,1.)).xy,blur).g-.30);');};
  return d;};
 map.repeat.set(24/w,24/h);map.offset.set(.5,.5-cy/h);return m;
}
// Strap cut from firm, thick hide: flat grain face with sharp arrises, square cut sides, dense under the grain and crumbly towards the flesh, flesh side below.
// It buckles into short cross wrinkles where it is bent, as stiff leather does, instead of flowing round like rubber.
function ribbon(s,F,path,w,t,up=()=>[0,0,1],n0=60,wear){
 const direct=path[0].length>5,raw=direct?path:spline(path,120);let L=0;for(let i=1;i<raw.length;i++)L+=Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1],raw[i][2]-raw[i-1][2]);
 const n=direct?path.length-1:Math.max(24,Math.min(230,Math.round(L/1.9))),q=direct?path:spline(path,n),rnd=noise(1+Math.round(Math.abs(path[0][0]*37+path[1][1]*91+L*13))),ph=rnd()*tau,run=[0];
 for(let i=1;i<=n;i++)run.push(run[i-1]+Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1],q[i][2]-q[i-1][2]));
 const N=q.map((_,i)=>{
  const a=q[Math.max(0,i-1)],b=q[Math.min(n,i+1)],d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),v=new T.Vector3(...(direct?q[i].slice(3,6):up(q[i],i/n)));
  v.addScaledVector(d,-v.dot(d)).normalize();return [v,new T.Vector3().crossVectors(d,v)];
 });
 // Hand-cut: the width wanders slightly and the raw sides are never quite straight
 const wide=run.map((r,i)=>w*(q[i][6]||1)*(1+.009*Math.sin(r/17+ph)+.006*Math.sin(r/5.3+2*ph))),fray=run.map(()=>[(rnd()-.5)*.13,(rnd()-.5)*.13]),buckle=run.map((_,i)=>(i%2?1:-1)*(.35+.65*rnd()));
 const at=(i,a,b,j=0)=>{const A=a*wide[i]/2+Math.sign(a)*j,B=b*t/2;return q[i].slice(0,3).map((v,k)=>Math.max(k===2?.03+.4*(b+1):-1e9,v+N[i][1].getComponent(k)*A+N[i][0].getComponent(k)*B));};
 // Pull-up: oils leave the grain where the strap is bent, so bends turn caramel; hands darken and polish the rest
 const ang=wear||q.map((_,i)=>{const a=Math.max(0,i-3),b=Math.min(n,i+3),d=(j,l)=>new T.Vector3(q[l][0]-q[j][0],q[l][1]-q[j][1],q[l][2]-q[j][2]).normalize();return a===i||b===i?0:d(a,i).angleTo(d(i,b))/Math.max(1,run[b]-run[a])*2;});
 const pull=ang.map((_,i)=>{let v=0,m=0;for(let j=-6;j<=6;j++){const e=ang[i+j];if(e!==undefined){const g=Math.exp(-j*j/14);v+=e*g;m+=g;}}return ease(.012,.085,v/m);}),worn=run.map(r=>.5+.3*Math.sin(r/23+ph)+.2*Math.sin(r/7.7+3*ph));
 const wrinkle=(i,a,b)=>b>.9?b+.085*pull[i]*buckle[i]*(1-.35*a*a):b;
 const age=(i,a)=>{const tail=Math.exp(-Math.min(run[i],run[n]-run[i])/9),p=clamp01(.95*pull[i]*(.55+.6*worn[i])+.42*worn[i]*worn[i]*(1-.7*a*a)+.45*tail+.12*Math.sin(run[i]/4.1+2*a+ph)),k=(.74+.40*worn[i])*(1+.13*pull[i]*buckle[i])*(1+(.55+.6*worn[i])*ease(.975,1,Math.abs(a)));return [k*mix(1,1.95,p),k*mix(1,1.76,p),k*mix(1,1.52,p)];};
 const strip=(mat,edge,rough)=>{
  const P=[],f=[],uv=[],m=edge.length;let c=0;const cross=edge.map((p,j)=>j?c+=Math.hypot((p[0]-edge[j-1][0])*w/2,(p[1]-edge[j-1][1])*t/2):0),off=rnd();
  for(let i=0;i<=n;i++)edge.forEach(([a,b],j)=>{P.push(at(i,a,mat===F.hide?wrinkle(i,a,b):b,rough&&b<.2?fray[i][a>0?0:1]*(b<-.9?1:.5):0));uv.push(rough?[run[i]/12+(a>0?0:.37),.5-.485*b]:[run[i]/24,off+cross[j]/24]);});
  for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const p=i*m+j,r=p+m;f.push([p,p+1,r+1],[p,r+1,r]);}
  s.emit(mat,P,f,{crease:36,uv:(_,i)=>uv[i],tint:(_,v)=>{const i=v/m|0;if(mat===F.hide)return age(i,edge[v%m][0]);const g=(.62+.4*worn[i]+.12*Math.sin(run[i]/3.1+ph))*.92,r=rough?.86+.26*worn[i]+.22*pull[i]:g;return [r,r*.985,r*.965];}});
 };
 const e=1-.36/w,c=1-.36/t,face=[[-1,c],[-e,1],[-.62,1.01],[-.2,1.015],[.2,1.015],[.62,1.01],[e,1],[1,c]];
 strip(F.hide,face);strip(F.cut,[[1,c],[1.006,.3],[1.004,-.4],[1,-.96]],true);strip(F.suede,[[1,-.96],[0,-1],[-1,-.96]]);strip(F.cut,[[-1,-.96],[-1.004,-.4],[-1.006,.3],[-1,c]],true);
 const rim=[...face,[1,-.96],[-1,-.96]];
 for(const [i,k] of [[0,1],[n,0]]){const P=rim.map(([a,b])=>at(i,a,b)),f=[];for(let j=1;j<rim.length-1;j++)f.push(k?[0,j+1,j]:[0,j,j+1]);s.emit(F.cut,P,f,{uv:(_,j)=>[rim[j][0]*w/24,.5-.485*rim[j][1]]});}
}
// Control points [x, y, z, nx, ny, nz] resampled evenly; `nip` narrows the ends that squeeze through an eyelet.
function strand(ctrl,step=1.1,nip=[1,1]){
 const curve=new T.CatmullRomCurve3(ctrl.map(p=>new T.Vector3(p[0],p[1],p[2])),false,'centripetal'),m=ctrl.length-1,N=m*24,raw=[];
 for(let i=0;i<=N;i++){const t=i/N,v=curve.getPoint(t),u=t*m,j=Math.min(m-1,u|0),f=u-j;raw.push([v.x,v.y,v.z,...[3,4,5].map(k=>mix(ctrl[j][k],ctrl[j+1][k],f))]);}
 const run=[0];for(let i=1;i<=N;i++)run.push(run[i-1]+Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1],raw[i][2]-raw[i-1][2]));
 const L=run[N],n=Math.round(L/step),out=[];
 for(let i=0,j=0;i<=n;i++){const d=i/n*L;while(j<N-1&&run[j+1]<d)j++;const f=(d-run[j])/((run[j+1]-run[j])||1);out.push([...raw[j].map((v,k)=>mix(v,raw[j+1][k],f)),Math.min(mix(nip[0],1,ease(1,9,d)),mix(nip[1],1,ease(1,9,L-d)))]);}
 return out;
}
// Lays straps one after another: each rests on the cloth and on whatever was laid before it, never through it.
function lacing(floor,x0,y0,x1,y1,w,t){
 const c=.4,W=Math.ceil((x1-x0)/c),H=Math.ceil((y1-y0)/c),g=new Float32Array(W*H).fill(-99);
 const memo=new Map(),ground=f=>{const m=memo.get(f)||new Map();memo.set(f,m);return (x,y)=>{const i=Math.round(x*2.5),j=Math.round(y*2.5),k=i*4096+j;let v=m.get(k);if(v===undefined)m.set(k,v=f(i/2.5,j/2.5));return v;};};
 const cell=(x,y)=>{const i=Math.floor((x-x0)/c),j=Math.floor((y-y0)/c);return i<0||j<0||i>=W-1||j>=H-1?-1:j*W+i;};
 const peak=(x,y)=>{const k=cell(x-c/2,y-c/2);return k<0?-99:Math.max(g[k],g[k+1],g[k+W],g[k+W+1]);};
 const d=new T.Vector3(),frame=(q,i)=>{
  const a=q[Math.max(0,i-1)],b=q[Math.min(q.length-1,i+1)],u=new T.Vector3(q[i][3],q[i][4],q[i][5]);
  d.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();u.addScaledVector(d,-u.dot(d)).normalize();return [u,new T.Vector3().crossVectors(d,u)];};
 return {
  rest(q,i0,i1,slope=1,soil=floor,{dive=[0,0],bend=9,settle=70}={}){
   const under=ground(soil);
   for(let pass=0;pass<4;pass++){
    const need=[];
    for(let i=i0;i<=i1;i++){
     const [u,v]=frame(q,i);let z=-99;
     for(let e=-1;e<=1.01;e+=.25){
      const A=e*w*(q[i][6]||1)*.515,x=v.x*A-u.x*t/2,y=v.y*A-u.y*t/2,o=v.z*A-u.z*t/2;
      z=Math.max(z,Math.max(under(q[i][0]+x,q[i][1]+y)+.14,peak(q[i][0]+x,q[i][1]+y)+.3)-o);
     }
     need.push(z);
    }
    const n=need.length,step=i=>{const a=q[i0+i],b=q[i0+i-1];return slope*Math.hypot(a[0]-b[0],a[1]-b[1]);};
    // Leather will not fold sharply: every crest is rounded to a wide bend before the strap is drawn taut over it
    const run=[0];for(let i=1;i<n;i++)run.push(run[i-1]+step(i)/slope);
    let z=need.map((v,i)=>{for(let j=0;j<n;j++){const e=Math.abs(run[i]-run[j]),r=dive[0]&&run[i]<7||dive[1]&&run[n-1]-run[i]<7?Math.min(bend,2.5):bend;if(e<r*.93)v=Math.max(v,need[j]-r+Math.sqrt(r*r-e*e));}return v;});if(dive[0])z[0]=need[0];if(dive[1])z[n-1]=need[n-1];const crest=z.slice(),a=dive[0]?need[0]:i0>0?q[i0-1][2]:null,b=dive[1]?need[n-1]:i1<q.length-1?q[i1+1][2]:null;
    for(let i=1;i<n;i++)z[i]=Math.max(z[i],z[i-1]-step(i));for(let i=n-2;i>=0;i--)z[i]=Math.max(z[i],z[i+1]-step(i+1));
    for(let k=0;k<settle;k++)z=z.map((v,i)=>Math.max(k<settle*.7?crest[i]:need[i],((i?z[i-1]:a??v)+2*v+(i<n-1?z[i+1]:b??v))/4));
    z.forEach((v,i)=>{q[i0+i][2]=v;});
   }
  },
  wear(q,i0,i1){
   for(let i=i0;i<i1;i++){
    const [u,v]=frame(q,i),[u2,v2]=frame(q,i+1),A=w*(q[i][6]||1)*.515;
    for(let f=0;f<1;f+=.25)for(let e=-1;e<=1.01;e+=.0625)for(const h of [-.5,.54]){
     const P=k=>mix(q[i][k]+v.getComponent(k)*A*e+u.getComponent(k)*t*h,q[i+1][k]+v2.getComponent(k)*A*e+u2.getComponent(k)*t*h,f),k=cell(P(0),P(1));
     if(k>=0)g[k]=Math.max(g[k],P(2));
    }
   }
  }
 };
}
// Raised lockstitches that follow any cloth surface.
function stitches(s,mat,surf,x0,y0,x1,y1){seam(s,mat,(x,y,h)=>{const p=surf(x,y);return [p[0],p[1],p[2]+h+.06];},x0,y0,x1,y1);}
// Thin bright land left by grinding around a nest or along an edge.
function land(s,F,f,box,z,step=.14){s.skin(F.ground,trace(f,...box,step,.012),[[0,z-.12],[0,z+.02]],{base:null,crease:20});}
const seated=(x,y,z,surf,d=4)=>{
 if(!surf)return pose(x,y,z);
 const h=(a,b)=>surf(x+a,y+b)[2],n=new T.Vector3((h(-d,0)-h(d,0))/d/2,(h(0,-d)-h(0,d))/d/2,1).normalize();
 return pose(x,y,z).multiply(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),n)));
};
function rivet(s,F,x,y,z,r=4.8,surf,at){
 // Low pressed cap: short upright skirt, tight shoulder, then a shallow dome
 const d=[[r*.995,.34],[r*.965,.62]];for(let i=1;i<=10;i++){const u=.965*(1-i/10);d.push([r*u,.62+.95*(1-(u/.965)**2.05)]);}
 const q=x*1.7+y*.9+(at?at.elements[12]*1.3+at.elements[13]:0);
 // Olive-brown patina gathers round the foot and creeps over the shoulder; handling keeps the crown a soft old gold
 s.turn(F.antique,[[r*.9,-.6],[r,0],...d],at||seated(x,y,z,surf),36,{crease:50,tint:p=>{const e=Math.hypot(p[0],p[1])/r,a=Math.atan2(p[1],p[0]),k=ease(.70,1.02,e+.05*Math.sin(a*2+q)+.035*Math.sin(a*5+2*q)),w=mix(1.12,.30,k)*(1+.06*Math.sin(a*3+q));return [w,w*mix(.97,.86,k),w*mix(.90,.66,k)];}});
}
// Pressed eyelet with an open bore. Smoked nickel: a broad rolled flange, a dark groove and the thin curled lip of the barrel.
function grommet(s,F,x,y,z,surf,washer,bore=1.8,at){
 const d=[[4.55,-bore],[4.55,.05],[4.68,.55],[4.92,.88],[5.22,.82],[5.40,.42],[5.58,.18],[5.78,.18],[5.98,.62],[6.30,1.08],[6.72,1.14],[7.12,.94],[7.44,.52],[7.62,.08],[7.66,-.35],[7.6,-1.2]];
 if(!washer){d.length=1;for(let i=0;i<=14;i++){const a=pi-i/14*pi;d.push([6.10+1.52*Math.cos(a),1.40*Math.sin(a)]);}d.push([7.6,-1.2]);}
 const q=x+y*1.3+(at?at.elements[12]+at.elements[13]:0);
 s.turn(F.eyelet,d,at||seated(x,y,z,surf,8),64,{crease:38,tint:p=>{const r=Math.hypot(p[0],p[1]),a=Math.atan2(p[1],p[0]),groove=washer?1-.6*Math.exp(-(((r-5.68)/.26)**2)):1,k=ease(.05,1.05,p[2]),w=mix(.30,1.28,k)*groove*(1+.12*Math.sin(a*2+q)+.08*Math.sin(a*5+3*q)+.04*Math.sin(a*11+q));const lip=ease(5.75,5.35,r);return [w*(1.03+.10*lip),w*(1-.03*lip),w*mix(.90,.97,k)*(1-.14*lip)];}});
}
// Turns the end of a strap over the rim and straight down through the opening.
function plunge(q,atStart,r,deep){
 const n=q.length,p=atStart?q[0]:q[n-1],b=atStart?q[2]:q[n-3],l=Math.hypot(p[0]-b[0],p[1]-b[1]),e=[(p[0]-b[0])/l,(p[1]-b[1])/l],out=[];
 for(let i=1;i<=6;i++){const a=i/6*pi/2;out.push([p[0]+e[0]*r*Math.sin(a),p[1]+e[1]*r*Math.sin(a),p[2]-r*(1-Math.cos(a)),e[0]*Math.sin(a),e[1]*Math.sin(a),Math.cos(a),p[6]]);}
 const c=out[5];for(let i=1;i<=4;i++)out.push([c[0],c[1],c[2]-deep*i/4,e[0],e[1],0,p[6]]);
 return atStart?[...out.reverse(),...q]:[...q,...out];
}
function coil(s,mat,ax,ay,bx,by,z,r,wire,turns,shape=t=>1-.12*Math.abs(2*t-1)**3,track=false){
 const L=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/L,uy=(by-ay)/L,N=turns*(track&&turns<10?32:18),sides=track?(turns<10?12:8):7,rings=[];
 const c=i=>{const t=i/N,a=t*turns*tau,k=r*shape(t);return [ax+ux*L*t-uy*k*Math.cos(a),ay+uy*L*t+ux*k*Math.cos(a),z+k*Math.sin(a)];};
 for(let i=0;i<=N;i++){
  const a=i/N*turns*tau,p=c(i),n=[-uy*Math.cos(a),ux*Math.cos(a),Math.sin(a)];
  rings.push(Array.from({length:sides},(_,j)=>{const b=j*tau/sides,e=wire*Math.cos(b),f=wire*Math.sin(b);return [p[0]+n[0]*e+ux*f,p[1]+n[1]*e+uy*f,p[2]+n[2]*e];}));
 }
 // Keep each shared ring index while sculpt expands the triangles.
 const uv=track?(_,i)=>{
  track.push(i);
  const end=(N+1)*sides;
  return [i<end?2*Math.floor(i/sides)/N-1:i===end?-1:1,0];
 }:undefined;
 s.loft(mat,rings,{start:true,end:true,crease:70,uv});
}
// Moulded plier sleeve along a centre line of [x, y, half width, half height].
function sleeve(s,mat,run,z,at,o={}){
 const line=new T.CatmullRomCurve3(run.map(p=>new T.Vector3(p[0],p[1],0)),false,'centripetal'),N=o.n||60,m=run.length-1;
 const col=k=>table(run.map((p,i)=>[i/m,p[k]])),wa=col(2),ha=col(3),e=o.square||.72,S=32,rings=[];
 const pt=(t,a,grow=0,end=0)=>{
  const v=line.getPoint(t),d=line.getTangent(t),k=(o.tip?Math.sqrt(Math.max(0,1-end*end)):Math.cos(end*pi/2))||.02,h=o.tip?k**.45:k,u=superPow(Math.cos(a),e)*(wa(t)+grow)*k,q=superPow(Math.sin(a),e)*(ha(t)+grow)*h,far=o.tip?end:Math.sin(end*pi/2)*.8;
  return [v.x+d.y*u+d.x*far*wa(1),v.y-d.x*u+d.y*far*wa(1)+(o.skew||0)*Math.cos(a)*(1-ease(0,.16,t)),z+q];
 };
 for(const [t,g] of [[0,-1.1],[.004,-.35],[.012,0]])rings.push(Array.from({length:S},(_,j)=>pt(t,j*tau/S,g)));
 const cap=o.tip||6;for(let i=1;i<=N+cap;i++)rings.push(Array.from({length:S},(_,j)=>pt(Math.min(1,.012+i/N*.988),j*tau/S,0,i>N?(o.tip?Math.sin((i-N)/cap*pi/2):(i-N)/cap):0)));
 s.loft(mat,rings,{start:true,end:true,crease:46,at});
 return pt;
}
// Rows of tiny pyramids moulded along the outer flank.
function dimples(s,mat,pt,side,t0,t1,n,at){
 const P=[],f=[];
 for(let i=0;i<n;i++)[14,30,46].forEach((deg,r)=>{
  const a=side>0?pi-deg*rad:deg*rad,t=mix(t0,t1,(i+(r%2)*.5)/n),dt=.36*(t1-t0)/n,da=6*rad,o=P.length;
  P.push(pt(t-dt,a),pt(t,a-da),pt(t+dt,a),pt(t,a+da),pt(t,a,.24));
  for(let j=0;j<4;j++){
   const A=P[o+j],B=P[o+(j+1)%4],C=P[o+4],mid=pt(t,a,-2),nx=(B[1]-A[1])*(C[2]-A[2])-(B[2]-A[2])*(C[1]-A[1]),ny=(B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2]),nz=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);
   f.push(nx*(C[0]-mid[0])+ny*(C[1]-mid[1])+nz*(C[2]-mid[2])>0?[o+j,o+(j+1)%4,o+4]:[o+(j+1)%4,o+j,o+4]);
  }
 });
 s.emit(mat,P,f,{at,crease:12});
}
// One finish batch per moving member, with the original tool origin retained.
function toolPair(parent,name,x,y,z,deg){
 const root=new T.Group();root.name=name;root.position.set(x,y,z);root.rotation.z=deg*rad;parent.add(root);
 return {root,1:sculpt(root,'front',0,0,0),[-1]:sculpt(root,'rear',0,0,0)};
}
function pivotJoint(pair,kind,max,rest,free,move){
 pair[1].done();pair[-1].done();
 const j=pair.root.userData.joint={kind,min:0,max,rest,free,value:rest,set(a){
  if(!Number.isFinite(a))return;
  this.value=Math.min(max,Math.max(0,a));
  if(this.lock?.value)this.value=0;
  move(this.value*rad);
 }};
 j.set(rest);return pair.root;
}
function sprung(pair,open,rest,free,max,stretch){
 const root=pivotJoint(pair,'pliers',max,rest,free,a=>{
  pair[1].root.rotation.z=a;pair[-1].root.rotation.z=-a;stretch(a);
 });
 root.userData.joint.set(open);return root;
}
// Both ends follow the straight inside faces of the tangs, including their
// change of slope. Work from the same undeformed coordinates on every frame.
function returnSpring(pair,mat,seat,y,z,r,wire,turns){
 const s=sculpt(pair.root,'spring',0,0,0);
 const barrel=turns>10,ringIds=[];
 coil(s,mat,-seat+wire,y,seat-wire,y,z,r,wire,turns,t=>
  barrel?1-.26*ease(.1,.34,Math.abs(t-.5)):1-.21*ease(.19,.5,Math.abs(t-.5)),ringIds);
 const d=barrel?1.05:.78;
 for(const m of [-1,1])pair[m].turn(mat,[[d,0],[d,1.1],[d*.8,1.28],[0,1.28]],pose(m*seat,y,z,0,-m*pi/2),24);
 const g=s.done().children[0].geometry,p=g.attributes.position,base=p.array.slice();
 // The close-wound ends of the stripper stay seated. Most of the visible
 // change in pitch occurs over the seven active turns at the centre.
 const extension=new Float32Array(p.count),bow=new Float32Array(p.count);
 for(let i=0;i<p.count;i++){
  const u=g.attributes.uv.getX(i);
  extension[i]=barrel ? .12*u+.88*Math.max(-1,Math.min(1,3*u)):u*(1+.22*(1-u*u));
  bow[i]=barrel?seat*(.15+.85*u*u):seat;
 }
 const shade=springShading(g,new Uint16Array(ringIds));
 p.setUsage(T.DynamicDrawUsage);
 let previous=-1;
 return a=>{
  if(a===previous)return;
  previous=a;
  const c=Math.cos(a),sn=Math.sin(a);
  for(let k=0,i=0;k<p.count;k++,i+=3){
   p.array[i]=base[i]*c-extension[k]*base[i+1]*sn;
   p.array[i+1]=bow[k]*sn+base[i+1]*c;
  }
  p.needsUpdate=true;shade();g.computeBoundingSphere();g.computeBoundingBox();
 };
}
// Refit the highlights to the moving helix. Keep the triangle order used by
// the cloth height sampler, sharing just the normal sums at ring seams.
function springShading(g,ids){
 const p=g.attributes.position.array,n=g.attributes.normal;
 let count=0;
 for(const id of ids)count=Math.max(count,id+1);
 const sums=new Float32Array(3*count);
 n.setUsage(T.DynamicDrawUsage);
 return ()=>{
  sums.fill(0);
  for(let i=0,k=0;i<p.length;i+=9,k+=3){
   const ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2];
   const bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2];
   const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
   for(let j=k;j<k+3;j++){
    const h=3*ids[j];sums[h]+=x;sums[h+1]+=y;sums[h+2]+=z;
   }
  }
  for(let i=0;i<sums.length;i+=3){
   const a=sums[i],b=sums[i+1],c=sums[i+2],r=1/(Math.sqrt(a*a+b*b+c*c)||1);
   sums[i]=a*r;sums[i+1]=b*r;sums[i+2]=c*r;
  }
  for(let i=0;i<ids.length;i++){
   const h=3*ids[i];n.setXYZ(i,sums[h],sums[h+1],sums[h+2]);
  }
  n.needsUpdate=true;
 };
}
// Cut the curved seat in narrow strips before bending. This also keeps
// the end cap outside the pivot, even on the broad facet of a cutting edge.
function jawLoft(s,mat,rings,R,crease,flat){
 const n=rings[0].length,start=rings[0][0][1],P=[],F=[];
 const project=([x,y,z])=>{
  const seat=Math.max(start,Math.sqrt(Math.max(0,(R+.05)**2-x*x)));
  return [x,y+(seat-start)*Math.max(0,(14-y)/(14-start)),z];
 };
 function face(q){
  const base=P.length;
  for(const p of q)P.push(project(p));
  for(let i=2;i<q.length;i++)F.push([base,base+i-1,base+i]);
 }
 function strip(q){
  if(q.every(p=>p[1]>=14))return face(q);
  const xs=q.map(p=>p[0]),end=Math.max(...xs);
  for(let x=(Math.floor(Math.min(...xs)*2)+1)/2;x<end;x+=.5){
   const left=[],right=[];
   q.forEach((a,i)=>{
    const b=q[(i+1)%q.length];
    if(a[0]<=x)left.push(a);
    if(a[0]>=x)right.push(a);
    if((a[0]-x)*(b[0]-x)<0){
     const t=(x-a[0])/(b[0]-a[0]),p=[x,mix(a[1],b[1],t),mix(a[2],b[2],t)];
     left.push(p);right.push(p);
    }
   });
   face(left);q=right;
  }
  face(q);
 }
 for(let k=1;k<rings.length;k++)for(let i=0;i<n;i++){
  const j=(i+1)%n,a=rings[k-1],b=rings[k];
  strip([a[i],a[j],b[j]]);strip([a[i],b[j],b[i]]);
 }
 for(const ring of [rings[0],rings[rings.length-1]]){
  const c=[0,1,2].map(k=>ring.reduce((v,p)=>v+p[k],0)/n);
  for(let i=0;i<n;i++){
   const a=ring[i],b=ring[(i+1)%n];
   strip(ring===rings[0]?[c,b,a]:[c,a,b]);
  }
 }
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 if(F.reduce((v,[i,j,k])=>v+a.fromArray(P[i]).dot(b.fromArray(P[j]).cross(c.fromArray(P[k]))),0)<0)F.forEach(f=>f.reverse());
 if(!flat)return s.emit(mat,P,F,{crease});
 // The cheeks are ground flat with the joint; the cone in front of them is polished
 const cheek=f=>f.every(i=>P[i][1]<25.2&&Math.abs(Math.abs(P[i][2]-flat.Z)-flat.half)<.012),sort=[[],[]];
 for(const f of F)sort[cheek(f)?1:0].push(f);
 for(const [m,list] of [[mat,sort[0]],[flat.mat,sort[1]]]){const id=new Map(),Q=[],T3=list.map(f=>f.map(i=>{if(!id.has(i)){id.set(i,Q.length);Q.push(P[i]);}return id.get(i);}));s.emit(m,Q,T3,{crease});}
}
// Restore the machined bearing face after contour simplification.
function springSeat(plan,x){
 for(const p of plan)if(Math.abs(p[0]-x)<.06)p[0]=x;
 return plan;
}
function plierBody(pair,F,o){
 const Z=7,top=Z+o.half;
 // A lap joint. The circular boss has two cheeks with a running clearance.
 for(const m of [-1,1]){
  const s=pair[m],tang=poly(o.tang);
  // Each arm is one forging: in its own half of the thickness the boss runs
  // into the tang and the jaw root, in the other half it clears the mating boss.
  const boss=join(.3,dot(0,0,o.R),(x,y)=>tang(m*x,y),(x,y)=>Math.max(rect(-m*o.R*.55,5,o.R*.8,8,.4)(x,y),Math.hypot(x,y)-o.R-.5));
  const own=springSeat(trace(boss,-14,-26,14,14,.16,.008),m*o.seat),far=springSeat(trace(cut((x,y)=>tang(m*x,y),dot(0,0,o.R+.04)),-14,-26,14,1,.16,.008),m*o.seat);
  if(m>0){s.skin(F.bronze,own,[[0,Z+.015],[0,top-.28],[.24,top]],{crease:26});s.skin(F.bronze,far,[[.5,Z-o.half],[0,Z-o.half+.5],[0,Z+.015]],{crease:26});}
  else{s.skin(F.bronze,own,[[.24,Z-o.half],[0,Z-o.half+.28],[0,Z-.015]],{crease:26});s.skin(F.bronze,far,[[0,Z-.015],[0,top-.28],[.24,top]],{crease:26});}
  const at=pose(),out=o.run.map(p=>[m*p[0],p[1],p[2],p[3]]),pt=sleeve(s,F.tpr,out,Z,at,{skew:-m*o.skew,n:72});
  dimples(s,F.dimple,pt,m,o.grip[0]+.02,o.grip[1]-.02,46,at);
  // Raised border round the textured flank
  const rim=[];for(let i=0;i<=60;i++){const u=i/60,t=mix(o.grip[0],o.grip[1],u),deg=60*Math.sqrt(ease(0,.12,u)*ease(1,.9,u))+2;
   rim.push(Array.from({length:6},(_,j)=>{const b=j*tau/6,a=(deg+3.2*Math.cos(b))*rad;return pt(t,m>0?pi-a:a,.3*Math.sin(b));}));}
  s.loft(F.tpr,rim,{at,start:true,end:true,crease:80});
  const e=o.run[o.run.length-1],ex=m*e[0],ey=e[1]+1.6;
  if(m===1){
   // Brass bow shackle straddling the sleeve on a slotted pin
   const zt=e[3]+1.05,eye=at.clone().multiply(pose(ex,ey,Z));
   // Eyes of the bow: a plain sunk pin head on the face, its slotted end behind
   for(const f of [0,pi])s.turn(F.gold,[[3.05,zt-1],[3.15,zt-.2],[3,zt+.55],[2.6,zt+.85],[2.25,zt+.7],[2.05,zt+.1],[1.2,zt],[0,zt-.04]],eye.clone().multiply(pose(0,0,0,f)),36,{crease:40});
   s.box(F.black,ex,ey,Z-zt-.06,3.4,.5,.12,at,.02);s.turn(F.gold,[[1.8,-zt],[1.8,zt]],eye,20);
   const L=spline([[2.4,zt],[7,zt],[10.6,zt-.9],[12.2,zt*.5],[12.7,0],[12.2,-zt*.5],[10.6,-zt+.9],[7,-zt],[2.4,-zt]],40),q=[-m*o.hang[0],o.hang[1]];
   s.loft(F.gold,L.map((p,i)=>{const a=L[Math.max(0,i-1)],b=L[Math.min(40,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l;
    return Array.from({length:12},(_,j)=>{const c=Math.cos(j*tau/12)*.95,z=Math.sin(j*tau/12)*.95,d=p[0]+nx*z;return [ex+q[0]*d-q[1]*c,ey+q[1]*d+q[0]*c,Z+p[1]+nz*z];});}),{at,start:true,end:true,crease:60});
  }else s.turn(F.black,[[1.5,Z],[1.5,Z+e[3]+.06],[0,Z+e[3]+.06]],at.clone().multiply(pose(ex,ey+1.5)),20);
 }
 return {Z,top};
}
function nipper(parent,x,y,z,deg,alloy,open=4,F=kitFinishes(alloy)){
 const pair=toolPair(parent,'nipper',x,y,z,deg),s=pair[1];
 // Pivot to handle ends in the open photo spans 54 degrees, including the grip sweep.
 const {Z,top}=plierBody(pair,F,{R:10.3,seat:2.45,half:4.3,skew:7,hang:[.34,-.94],grip:[.2,.86],tang:[[11.3,-4.8],[11.6,-10.6],[10,-19.5],[7,-24],[3.4,-23],[2.45,-21],[2.45,-13],[1.1,-11],[1.1,-9]],
  run:[[7.8,-15.6,5.6,5.2],[9.2,-23.2,7,5.9],[9.5,-31,7.2,6],[11.6,-37.8,6.7,5.9],[14.6,-45,6.4,5.8],[17.8,-53.8,5.9,5.7],[20.6,-64.5,5.3,5.6],[21.9,-74.2,5.2,5.5],[22.2,-88.7,5.6,5.4],[21.8,-104,5.4,5.3],[20,-118,5.1,5.1],[17.4,-130.1,4.7,4.9]]});
 s.turn(F.black,[[6.35,top-.3],[6.35,top+.02],[6.05,top+.02],[6.05,top-.3]],null,64);
 s.turn(F.black,[[1.1,top-.2],[1.1,top+.03],[0,top+.03]],null,24);
 pair[-1].turn(F.black,[[5.3,2.7+.3],[5.3,2.7-.02],[5.12,2.7-.02],[5.12,2.7+.3]],null,64);
 const wide=table([[4,10.4],[8,10.4],[11,10],[15.6,9],[20.5,6.7],[24.5,3.7],[27,1.4],[28.2,.12]]);
 for(const m of [-1,1]){
  const rings=[],N=34;
  for(let i=0;i<=N;i++){
   const yy=mix(4.2,28.2,i/N),w=wide(yy),h=mix(4.25,1,ease(12,28.2,yy)),c=.45+.55*h/4.25;
   // Broad ground flat along the back, then the hollow cross-ground bevel down to the cutting edge
   rings.push([[0,Z-1.4*c],[0,Z+.35*c],[w*.32,Z+h*.52],[w*.62,Z+h*.9],[w*.95,Z+h],[w,Z+h*.8],[w,Z-h*.5],[w*.85,Z-h],[w*.4,Z-h*.8]].map(([a,b])=>[-m*a,yy,b]));
  }
  jawLoft(pair[m],F.honed,rings,10.3,16);
 }
 return sprung(pair,open,1.3,19.25,21,returnSpring(pair,F.oxide,2.45,-16.9,Z-.3,2.22,.33,6));
}
function longNose(parent,x,y,z,deg,alloy,F=kitFinishes(alloy)){
 const pair=toolPair(parent,'longNose',x,y,z,deg),open=.7,half=4.4,wide=table([[4,8.5],[6,8.5],[11,8.2],[23,6.7],[35,4.6],[46,2.9],[56.2,1.6]]),high=table([[4,7],[27,4.45],[42,2.75],[56.2,1.4]]);
 // Face: a square cable slot. Back: a round one and the peened pivot.
 const {Z}=plierBody(pair,F,{R:7.8,seat:1.2,half,skew:3,hang:[.16,-.987],grip:[.17,.84],tang:[[8.4,-4],[8.2,-12.2],[7.6,-17.5],[3,-21],[1.2,-18.8],[1.2,-7]],
  run:[[6.3,-15.2,4.7,4.9],[8,-21,5.3,5.5],[8.5,-27.4,5.3,5.6],[10.9,-35.4,4.9,5.5],[15.8,-45,4.6,5.4],[19.8,-56.2,4.7,5.3],[21.8,-67.4,5.1,5.3],[21.4,-76.2,5.2,5.2],[19.1,-87.4,5.1,5.1],[15.9,-95.4,4.9,5],[14.2,-100.3,4.4,4.8]]});
 const ys=[];for(let i=0;i<=8;i++)ys.push(mix(4.6,8.19,i/8));for(let i=0;i<=22;i++)ys.push(mix(8.2,17.8,i/22));for(let i=0;i<=10;i++)ys.push(mix(17.81,25,i/10));for(let i=1;i<=7;i++)ys.push(mix(25,32.8,i/7));for(let i=1;i<=52;i++)ys.push(mix(32.8,55.4,i/52));ys.push(56.2);
 for(const m of [-1,1]){
  const rings=ys.map((yy,i)=>{
   const W=wide(yy),H=high(yy),slot=i>8&&i<32,teeth=yy>32.8&&yy<55.6&&i%2?.3:0,front=slot?1.65:teeth,rear=slot?Math.max(yy<12.1?1.65:0,Math.sqrt(Math.max(0,13.7-(yy-12.1)**2))):teeth,lim=Math.min(half-.008,H);
   // The ground cheek ends in a pointed arch, where the turned cone begins
   const arch=yy<11.5?W-.45:yy<25?(W-.45)*(1-((yy-11.5)/13.5)**1.75):0;
   return Array.from({length:27},(_,j)=>{
    const side=j<13?-1:1,near=side<0?rear:front,edge=Math.max(near+.02,arch);
    if(j===0||j===26)return [-m*near,yy,Z+side*lim*(slot||yy<25?1:.985)];
    const a=(j-1)/24*pi-pi/2;return [-m*(edge+Math.max(0,W-edge)*Math.cos(a)),yy,Z+lim*Math.sin(a)];});});
  jawLoft(pair[m],F.blade,rings,7.8,26,{mat:F.bronze,Z,half:half-.008});
 }
 pair[-1].turn(F.black,[[4.85,Z-half+.3],[4.85,Z-half-.02],[4.65,Z-half-.02],[4.65,Z-half+.3]],null,64);
 // Friction pivot. The owner's pliers have no return spring.
 return pivotJoint(pair,'pliers',14,open,null,a=>{
  pair[1].root.rotation.z=a;pair[-1].root.rotation.z=-a;
 });
}
// 155 x 48 mm stripper traced from the maker's product photograph (9.07 px per mm).
function stripper(parent,x,y,z,deg,alloy,F=kitFinishes(alloy)){
 const pair=toolPair(parent,'wireStripper',x,y,z-1.6,deg),s=pair[1],backArm=pair[-1],lo=4.2,mid=6.8,hi=9.4,arm=5.5,up=8.1;
 const front=[[.4,50.9],[-1.9,50.9],[-4.3,49.6],[-6.7,46.1],[-8.3,42.2],[-9.1,38.3],[-10.9,27.9],[-13.1,16.3],[-15.3,3.4],[-16.2,-1.6],[-15.9,-6.2],[-13.7,-7.5],[-9,-9.6],[-3.7,-10.9],[.1,-12.2],[5.4,-13.4],[8.9,-14.2],[10.6,-15.2],[11.4,-17],[12,-17.7],[19.3,-18.6],[18.9,-16.7],[16.8,-7],[15.1,.9],[14.4,4.2],[11.1,6.7],[7.8,8.3],[3.4,9.2],[1.2,9.4],[-1.85,9.4],[-1.85,41.4],[.4,46.4]];
 const back=[[.4,50.9],[2.9,50.9],[5.3,49.6],[7.3,46.6],[8.9,42.5],[9.7,38.4],[11.1,29.5],[13.9,14.7],[15.4,4.5],[14,-6],[4,-11.6],[-4,-12.9],[-10.4,-14.5],[-11.7,-16.7],[-12,-17.7],[-19.9,-18.6],[-18.6,-11],[-15.6,-3],[-10,6],[0,9],[0,45.6],[.4,46.4]];
 const nests=[[21.1,.55],[24.3,.46],[27.5,.4],[30.1,.35],[32.9,.31],[35.4,.28],[37.9,.26]],eye=(px,py)=>(Math.hypot((px-.5)/1.2,(py-42.3)/2.2)-1)*1.2;
 const soft=(p,r=.45)=>poly(inset(area(p)>0?p:p.slice().reverse(),r),r),bite=py=>py>46.4?.13*Math.cos((py-46.4)*tau/.7):0;
 // The lock dog enters a side notch across the thickness of the front plate.
 // Its crown follows an arc about the rivet on the left handle.
 const notch=rect(-16.5,-3.29,8,3.12,1.46);
 let A=cut(cut(soft(front),eye),notch);for(const [ny,r] of nests)A=cut(A,dot(-1.85,ny,r*1.25));
 const lid=(px,py)=>Math.max(A(px,py),px-.4+Math.abs(bite(py))*(py<49)-(py<46?90:0)),fold=(px,py)=>py<-18.2?1.25:0,through=(px,py,r,a,b)=>({pts:circle(r,24,px,py),steps:[[0,b],[0,a]]});
 s.skin(F.oxide,trace(lid,-24,-22,24,53,.12,.012),[[.25,mid],[0,mid+.3],[0,up],[fold,hi-.25],[(px,py)=>fold(px,py)+.25,hi]],{crease:26,holes:[through(-8.8,14.1,1.65,mid,hi)]});
 let plate=soft(back);
 for(const [ny,r] of nests)plate=cut(plate,dot(0,ny,r*1.35));
 const B=cut(plate,eye);
 backArm.skin(F.oxide,trace((px,py)=>Math.max(B(px,py),py-40.9),-24,-22,24,53,.3,.03),[[.25,lo],[0,lo+.3],[0,mid-.2],[.2,mid]],{crease:26,
  holes:[through(9.5,13.7,1.65,lo,mid)]});
 // The right jaw keeps the real teardrop eye cutout (B) and cranks smoothly upward from y=40.6..45.2 at uniform 2.6 mm thickness — zero underside step!
 {const nose=(px,py)=>Math.max(B(px,py),.4+Math.abs(bite(py))*(py<49)-px);
  const crank=py=>ease(40.6,45.2,py),zTop=py=>mix(mid,hi,crank(py)),zBot=py=>mix(lo,mid,crank(py));
  const Pt=[],Pb=[],ft=[],fb=[],V=8,ys=[];
  for(let v=40.5;v<50.86;v+=.12)ys.push(v);
  const left=[],right=[];
  for(const v of ys){
   let b=10.5;while(b>.6&&nose(b,v)>0)b-=.05;
   let a=b;while(a>-.2&&nose(a,v)<0)a-=.03;
   left.push([v>=49?.4:Math.max(v<41.2?0:.4,a+.03),v]);right.push([b,v]);
  }
  ys.forEach((v,r)=>{
   for(let c=0;c<=V;c++){
    const x=mix(left[r][0],right[r][0],c/V);
    Pt.push([x,v,zTop(v)]);Pb.push([x,v,zBot(v)]);
   }
   if(r)for(let c=0;c<V;c++){
    const a=(r-1)*(V+1)+c,b=a+V+1;
    ft.push([a,a+1,b+1],[a,b+1,b]);
    fb.push([a,b+1,a+1],[a,b,b+1]);
   }
  });
  backArm.emit(F.oxide,Pt,ft,{crease:22});
  backArm.emit(F.oxide,Pb,fb,{crease:22});
  const wall=[...right,...left.slice().reverse()];
  backArm.skin(F.oxide,wall,[[0,(px,py)=>zBot(py)],[0,(px,py)=>zTop(py)]],{base:null,top:null,crease:30});}
 // Both arms are set to the middle of the grips
 s.skin(F.oxide,springSeat(softPlan([[12,-15.8],[12,-29],[12.6,-41],[20.6,-41],[21.8,-34],[21.6,-28.8],[20.2,-21.6],[18.6,-15.8]],.4,.3),12),[[.25,arm],[0,arm+.3],[0,up-.3],[.25,up]],{crease:26,holes:[through(15.8,-22.1,1.45,arm,up)]});
 backArm.skin(F.oxide,springSeat(softPlan([[-12,-15.8],[-12,-29],[-12.9,-41],[-21,-41],[-22.3,-34],[-21.9,-27.7],[-19.4,-15.8]],.4,.3),-12),[[.25,arm],[0,arm+.3],[0,up-.3],[.25,up]],{crease:26});
 // Bright ground bevel along the left jaw, with round nests and the real teardrop relief eye cutout before the nose
 {const P=[],f=[],n=330,V=6;
  for(let i=0;i<=n;i++){
   const yy=mix(9.42,46.2,i/n);let g=0,r=0;for(const [ny,q] of nests){const d=(yy-ny)/(q*1.25);if(Math.abs(d)<1){g=Math.sqrt(1-d*d);r=q*1.25;}}
   const e=(yy-42.3)/2.2,xt=mix(-1.85,.2,clamp01((yy-41.4)/5))-.06-g*r,xb=Math.min(1.05,Math.abs(e)<1?.5-1.2*Math.sqrt(1-e*e):yy>42.3?mix(.35,.26,clamp01((yy-44.5)/2)):1.05)-g*.3;
   for(let j=0;j<=V;j++){const v=j/V;P.push([mix(xt,Math.max(xt+.05,xb),v),yy,mix(hi-.02,mid+.04,v)-g*r*1.1*Math.sin(pi*v)]);}
   if(i)for(let j=0;j<V;j++){const a=(i-1)*(V+1)+j,b=a+V+1;f.push([a,a+1,b+1],[a,b+1,b]);}
  }
  const honedBevel=F.metal?F.metal(0x70777f,.36,.84):F.ground;
  s.emit(honedBevel,P,f,{crease:24});}
 // Turned pivot head
 s.turn(F.oxide,[[5.05,hi-.2],[5.05,hi+.9],[4.75,hi+1.15],...[4,3.2,2.4,1.6,.8].flatMap(r=>[[r+.1,hi+1.15],[r,hi+1.1],[r-.1,hi+1.15]]),[0,hi+1.15]],null,56);
 // The thumb lever rides above the plate, with its dog turned down into the notch.
 const lever=sculpt(backArm.root,'latch',-16,-22.2,0);
 lever.skin(F.oxide,softPlan(flow([[-14.5,-1.4],[-13,-2.1],[-12.7,-3.6],[-13.9,-6.4],[-13.9,-12.8],[-13.5,-15],[-12.8,-21.1],[-13.2,-24.7],[-15,-26],[-20.6,-25.6],[-22.5,-24.1],[-23.2,-21.7],[-21.7,-18.9],[-19.7,-18.2],[-19.2,-14.8],[-18.9,-12.8],[-16.6,-3.4],[-16,-2]],1),.4,.25),[[.3,hi+.06],[0,hi+.36],[0,hi+1.5],[.35,hi+1.85]],{at:pose(16,22.2),crease:30,holes:[through(-16,-22.2,2.4,hi+.06,hi+1.85)]});
 backArm.turn(F.oxide,[[2.3,up],[2.3,hi+.06],[2.3,hi+1.85],[3,hi+1.85],[3,hi+2.5],[2.6,hi+2.9],[0,hi+2.95]],pose(-16,-22.2),36);
 lever.turn(F.oxide,[[0,mid+.13],[1.14,mid+.13],[1.3,mid+.29],[1.3,hi+.06]],pose(1.45,19.05),36);
 lever.done();
 for(const m of [-1,1])sleeve(pair[m],F.dip,[[m*17.3,-35.4,5.55,2.35],[m*17.3,-40,5.85,2.7],[m*16.9,-60,5.95,2.8],[m*15.9,-84,5.95,2.8],[m*15.2,-98.3,5.8,2.65]],mid,null,{square:.5,n:44,skew:-m*4.4,tip:12});backArm.turn(F.oxide,[[0,lo-2.55],[1.5,lo-2.5],[2.7,lo-2],[3.5,lo-1.1],[3.7,lo-.55],[4.6,lo-.5],[4.6,lo+.1]],null,40);
 const L=[['18','1.0','0.8'],['20','0.8','0.5'],['22','0.65','0.3'],['24','0.5','0.2'],['26','0.4','0.13'],['28','0.3','0.08'],['30','0.25','0.05']];
 s.mark('',50,8.6,pose(16.45,-69,mid+2.88,0,0,-pi/2-.04),{draw(c,k){
  const W=50,H=8.6,cw=W/8;c.lineWidth=.2*k;c.strokeRect((-W/2+.2)*k,(-H/2+.2)*k,(W-.4)*k,(H-.4)*k);
  c.beginPath();for(let i=1;i<8;i++){c.moveTo((-W/2+i*cw)*k,(-H/2)*k);c.lineTo((-W/2+i*cw)*k,H/2*k);}for(let j=1;j<3;j++){c.moveTo(-W/2*k,(-H/2+j*H/3)*k);c.lineTo(W/2*k,(-H/2+j*H/3)*k);}c.stroke();
  c.font=2.1*k+'px Arial, sans-serif';[['AWG','mm','mm²'],...L].forEach((r,i)=>r.forEach((t,j)=>c.fillText(t,(-W/2+(i+.5)*cw)*k,(-H/2+(j+.5)*H/3+.1)*k,(cw-.8)*k)));}});
 // Laser marks
 const ink={weight:'normal',color:'#b4aea4'},rows=[[21,21],[24,24],[27,27],[29.7,29.8],[32.4,32.5],[35.2,35.1],[38.3,37.9]];
 L.forEach((r,i)=>{s.mark(r[0],2.9,2.3,pose(-5.4,rows[i][0],hi+.03),ink);const w=1.25+r[1].length*1.05;backArm.mark(r[1],w,2.3,pose(3+w/2,rows[i][1],(i===6?mid:mid)+.03),ink);});
 s.mark('AWG',5.6,2.4,pose(-6.1,17.4,hi+.03),ink);backArm.mark('mm',3.9,2.3,pose(4.9,16.9,mid+.03),ink);
 s.mark('',23,9,pose(0,3.2,hi+.03),{...ink,draw(c,k){c.font=1.75*k+'px Arial, sans-serif';[...'CUT COPPER ONLY'].forEach((ch,i)=>{const a=(i-7)*.096;c.save();c.translate(15.4*Math.sin(a)*k,(12.4-15.4*Math.cos(a))*k);c.rotate(a);c.fillText(ch,0,0);c.restore();});}});
 const root=sprung(pair,0,0,8,9,returnSpring(pair,F.spring,12,-23.1,mid,4.4,.48,21));
 const j=root.userData.joint;
 j.lock={value:1,set(v){
  if(!Number.isFinite(v)||j.value>j.min)return;
  this.value=clamp01(v);lever.root.rotation.z=(1-this.value)*30*rad;
 }};
 return root;
}
// Precision driver: swivel cap, colour ring, waisted barrel with soft zones, hexagonal anti-roll collar.
function buildMicroDriver(parent,x,y,z,deg,ph,alloy,F=kitFinishes(alloy)){
 const pair=toolPair(parent,'micro'+(ph?'PH1':'Flat'),x,y,z,deg),s=pair[1],head=pair[-1],r=ph?2:1.25,end=ph?157:147,tilt=-.88*rad,at=alongY(0,0,8.1,0,tilt);
 const mould=F.skin('microMould'),cap=F.make(0x161718,.59,mould,.42),body=[[16.6,5.2],[21,5.35],[34,5.35],[46,5.6],[53,6.4],[58,6.9],[63,6.5],[68,5.95],[73,6.35],[78,6.75],[83,6.2],[87,5.6],[89.5,5.7],[90.6,6.3],[95.6,6.3],[97,5.2]];
 head.turn(cap,[[0,0],[5.6,.05],[7,.6],[7.75,1.9],[7.9,4],[7.7,6.6],[6.9,9.4],[5.9,11.8],[5.45,13.6],[5.4,14.3],[5.1,14.5]],at,44,{crease:40});
 {const n=168,cr=table([[2,7.76],[4,7.92],[6.6,7.72],[9.4,6.92]]),q=[];
  for(const [y,k] of [[3,-.05],[3.35,.17],[8,.17],[8.35,-.05]])q.push(Array.from({length:n},(_,i)=>{const a=i*tau/n,r=cr(y)+(k<0?k:k*(i%4<2?1:-.35));return [r*Math.cos(a),r*Math.sin(a),y];}));
  head.loft(cap,q,{at,crease:24});}
 head.turn(F.make(ph?0xce1b2a:0xf8c314,.56,mould,.28),[[5.1,14.5],[5.5,14.7],[5.5,16.35],[5.1,16.55],[0,16.55]],at,40);
 const M=at.clone().multiply(pose(0,0,16.6)),len=80.4,prof=body.map(p=>[p[0]-16.6,p[1]]);
 handle(s,F,M,{len,girth:38,rows:64,lobe:.05,hex:[74.2,79],profile:prof,lobes:4,barW:6.4,zones:[[41,12.4],[60.8,12.4]],accent:'#39a69b',shift:1/8});
 s.turn(cap,[[5.2,96.8],[4.2,97.3],[r+.05,97.4]],at,24);
 const hair=F.skin('brushed'),shaft=F.make(0xe1e1e0,.43,hair,.13,{metalness:.84,map:hair,envMapIntensity:1.28});
 const axial=([x,y,z])=>[(x+.36*y)/10,z/22];
 s.turn(shaft,[[r,96.5],[r,end-(ph?16.5:18.5)]],at,24,{uv:axial});
 const rings=[],N=40,tip=ph?16.5:18.5;
 for(let j=0;j<=N;j++){
  const t=j/N,yy=end-tip+t*tip;
  rings.push(Array.from({length:40},(_,i)=>{
   const a=(i+.5)*tau/40,c=Math.cos(a),q=Math.sin(a);
   if(ph){const R=Math.min(r,.45+(end-yy)*.53),w=mix(r+.1,.36,ease(6.2,1.8,end-yy)),lo=Math.min(Math.abs(Math.sin(a+pi/4)),Math.abs(Math.cos(a+pi/4))),k=Math.min(R,Math.max(w/Math.max(lo,.02),R*.36));return [k*c,k*q,yy];}
   const f=ease(10.5,1.2,end-yy),h=mix(r,.2,f);return [r*c*(1+.02*f),Math.max(-h,Math.min(h,r*q)),yy];
  }));
 }
 const bit=F.make(0x515153,.62,hair,.17,{metalness:.69,map:F.skin('blasted'),vertexColors:true});
 s.loft(bit,rings,{at,end:true,crease:26,uv:axial,tint:([x,y,z])=>1+.65*ease(end-7,end,z)+1.2*ease(end-.65,end,z)});
 const radius=table(prof),on=(t,yy,w,h,o={})=>{const q=radius(yy-16.6)+.1;s.mark(t,w,h,at.clone().multiply(new T.Matrix4().makeBasis(new T.Vector3(1,0,0),new T.Vector3(0,0,1),new T.Vector3(0,-1,0)).setPosition(0,-q,yy)),{bend:q,...o});};
 if(ph)on('PH1',22.5,5.4,2.3);else{on('0.4',24.5,3.6,2);on('2.5',21.6,3.6,2);}
 on('',87.2,3.6,3.6,{draw(c,k){c.beginPath();c.arc(0,0,1.55*k,0,tau);c.fill();c.strokeStyle='#121416';c.lineWidth=.55*k;c.beginPath();c.moveTo(-.95*k,0);c.lineTo(.95*k,0);if(ph){c.moveTo(0,-.95*k);c.lineTo(0,.95*k);}c.stroke();}});
 const axis=new T.Vector3(0,0,1).transformDirection(at),centre=new T.Vector3(0,0,8.1);
 return pivotJoint(pair,'swivel',360,0,null,a=>{
  s.root.quaternion.setFromAxisAngle(axis,a);
  s.root.position.copy(centre).applyQuaternion(s.root.quaternion).negate().add(centre);
 });
}
function foldingRuler(parent,x,y,z,deg,alloy,F=kitFinishes(alloy)){
 // The two measuring edges lie side by side when closed. Only the inner
 // tracks overlap. The 0–15 cm leaf sweeps clockwise over the inner track.
 const pair=toolPair(parent,'foldingRuler',x,y,z,deg),arm=pair[1],base=pair[-1];
 const pivot=-75.4,L=154.9,H=14.5,ink='#ebe9e3';
 const grain=F.skin('ruleGrain');grain.repeat.set(4,1);
 const blank=F.make(0x1e1d1c,.6,grain,.17,{metalness:.54,map:grain});
 for(const m of [-1,1]){
  const moving=m<0,s=moving?arm:base;
  const art=print(pivot,-H,L,H*2,2048,p=>{
   p.rect(2,0,160,31,'#1c1b1b');
   p.rect(2,m*11.25,160,6.5,'#141413');
   const rnd=noise(m+243);
   for(let j=0;j<540;j++){
    const x=pivot+rnd()*L,y=(rnd()-.5)*29;
    p.line([[x,y],[x+2+rnd()*62,y+(rnd()-.5)*.06]],rnd()<.5?'rgba(175,161,145,.065)':'rgba(0,0,0,.33)',.055);
   }
   for(const y of [m*14.46,m*8.17,moving?3.92:4.32]){
    p.line([[pivot,y],[pivot+L,y]],'rgba(197,184,165,.27)',.09);
    for(let j=0;j<74;j++){
     const x=pivot+rnd()*L;
     p.line([[x,y],[x+rnd()**3*1.65,y+(rnd()-.5)*.2]],'rgba(214,208,198,.36)',.08);
    }
   }
   for(let i=0;i<=150;i++){
    const X=pivot+i,d=i%10?i%5?1.9:2.7:3.5;
    p.line([[X,m*H],[X,m*(H-d)]],ink,.15);
    if(moving&&i>=100&&i<150)p.line([[X+.5,-H],[X+.5,-H+1.12]],ink,.1);
    if(i%10===0&&(moving||i)){
     const n=15+m*i/10;
     p.c.save();p.c.translate(p.X(X+(i===0?2.4:0)),p.Y(m*(H-5)));
     if(moving)p.c.rotate(pi);
     p.c.fillStyle=ink;p.c.font=(n%5?2.15:2.55)*p.k+'px Arial, sans-serif';
     p.c.fillText(String(n),0,0);p.c.restore();
    }
   }
   if(moving){
    p.c.fillStyle=ink;p.c.beginPath();p.c.moveTo(p.X(pivot+4.5),p.Y(0));
    p.c.lineTo(p.X(pivot+6),p.Y(.58));p.c.lineTo(p.X(pivot+6),p.Y(-.58));p.c.fill();
   }else{
    // Auxiliary end scale on the inside edge, exposed only when open.
    for(let i=0;i<=150;i++){
     const X=pivot+L-i;
     p.line([[X,-4],[X,-4+(i%10?i%5?.95:1.45:2)]],ink,.12);
     if(i&&i%50===0){
      p.c.save();p.c.translate(p.X(X+1.35),p.Y(.15));p.c.rotate(-pi/2);
      p.c.font=1.6*p.k+'px Arial, sans-serif';p.c.fillStyle=ink;p.c.fillText(String(i/10),0,0);p.c.restore();
     }
    }
   }
  },{roughness:.55,metalness:.55,roughnessMap:grain,bumpMap:grain,bumpScale:.19});
  // Two complementary stepped extrusions. Triangulate concave end faces
  // explicitly so no fan triangle bridges the recess in either profile.
  const profile=moving?
   [[-14.5,.12],[-14.5,1.55],[-8.4,3.53],[-8,3.6],[3.85,3.6],[4,3.45],[4,1.88],[-4.2,1.88],[-4.2,0],[-14.36,0]]:
   [[-4,0],[-4,1.76],[4.2,1.76],[4.2,3.45],[4.35,3.6],[8,3.6],[8.4,3.53],[14.5,1.55],[14.5,.12],[14.36,0]];
  const rings=[pivot,pivot+L].map(X=>profile.map(([y,z])=>[X,y,Math.max(.1,z)]));
  // The bottom surfaces carry no scale.

  const n=profile.length;
  for(let i=0;i<n;i++){
   const j=(i+1)%n;
   const upper=profile[j][0]>profile[i][0];
   s.emit(upper?art.mat:blank,[rings[0][i],rings[1][i],rings[1][j],rings[0][j]],[[0,1,2],[0,2,3]],{uv:art.uv});
  }
  const triangles=T.ShapeUtils.triangulateShape(profile.map(([y,z])=>new T.Vector2(y,z)),[]);
  rings.forEach((ring,i)=>s.emit(blank,ring,triangles.map(t=>i?t:t.slice().reverse()),{uv:art.uv}));
 }
 // Both leaves wrap around the same round bearing. The angle markings
 // stay fixed while the index on the 0–15 cm blade follows the rotation.
 // Only the reverse rivet is bright. Each black track terminates in a
 // semicircle behind the pivot. The underside of the ruler is unprinted.
 const heel=Array.from({length:33},(_,i)=>[pivot-3.98*Math.sin(i*pi/32),3.98*Math.cos(i*pi/32)]);
 const dark=blank,patina=F.skin('aged');
 const hub=F.make(0xcbbda9,.52,F.skin('agedSheen'),.12,{map:patina,bumpMap:patina,metalness:.88,envMapIntensity:1.28});
 base.skin(dark,heel,[[0,.1],[0,1.76]]);
 arm.skin(dark,heel,[[0,1.88],[0,3.59]]);
 base.turn(hub,[[0,0],[1.68,0],[1.92,.1]],pose(pivot,0),48);
 base.turn(hub,[[0,3.65],[4,3.65],[4.1,3.8],[4.1,4.2],[4.04,4.36],[3.88,4.47],[3.71,4.5],[3.62,4.46],[3.53,4.5],[0,4.5]],pose(pivot,0),64);
 base.mark('',8,8,pose(pivot,0,4.515),{color:'#17181a',draw(c,k){
  c.fillStyle=c.strokeStyle='#191b1d';c.lineWidth=.09*k;
  for(let i=0;i<=12;i++){
   c.save();c.rotate(i*pi/12);c.beginPath();c.moveTo(3.8*k,0);c.lineTo((i%3?3.15:2.95)*k,0);c.stroke();
   if(i%3===0){c.font=.85*k+'px Arial, sans-serif';c.fillText(String(15*i),2.02*k,0);}
   c.restore();
  }
 }});
 return pivotJoint(pair,'fold',180,0,null,a=>{
  arm.root.rotation.z=-a;
  arm.root.position.set(pivot*(1-Math.cos(a)),pivot*Math.sin(a),0);
 });
}

/* ---------- one duck-canvas pouch, four ways of lying ---------- */
// Measured against the ruler lying beside the opened pouch: 443 x 440 mm, six 71 mm pockets 141 mm deep,
// seven rivets, three eyelets, 10 mm hems. Tools are kept jaws down with only their ends showing.
const PX=221.5,PY=220,MOUTH=-79,PITCH=71,PLY=1.9,LIE=2.1,THREAD=0xb23a4c,DUCK_RELIEF=1.5,DUCK_RISE=.72,FOLDS=[-142,-35,68,150];
// Highest point of finished parts over a plan grid, in the frame of their host.
function heightOf(host,roots,x0,y0,step,nx,ny){
 host.updateMatrixWorld(true);const inv=host.matrixWorld.clone().invert(),g=new Float32Array(nx*ny).fill(-99),M=new T.Matrix4(),v=[0,1,2].map(()=>new T.Vector3());
 const top=(i,j,z)=>{if(i>=0&&j>=0&&i<nx&&j<ny&&z>g[j*nx+i])g[j*nx+i]=z;};
 for(const r of roots)r.traverse(o=>{
  if(!o.isMesh||o.material.userData.flush)return;
  M.multiplyMatrices(inv,o.matrixWorld);const p=o.geometry.attributes.position;
  for(let i=0;i<p.count;i+=3){
   v.forEach((q,k)=>{q.fromBufferAttribute(p,i+k).applyMatrix4(M);q.x=(q.x-x0)/step;q.y=(q.y-y0)/step;
    const a=Math.floor(q.x),b=Math.floor(q.y);top(a,b,q.z);top(a+1,b,q.z);top(a,b+1,q.z);top(a+1,b+1,q.z);});
   const [A,B,C]=v,i0=Math.ceil(Math.min(A.x,B.x,C.x)),i1=Math.floor(Math.max(A.x,B.x,C.x)),j0=Math.ceil(Math.min(A.y,B.y,C.y)),j1=Math.floor(Math.max(A.y,B.y,C.y)),d=(B.x-A.x)*(C.y-A.y)-(B.y-A.y)*(C.x-A.x);
   if(i1<i0||j1<j0||Math.abs(d)<1e-6)continue;
   for(let y=j0;y<=j1;y++)for(let x=i0;x<=i1;x++){
    const b=((x-A.x)*(C.y-A.y)-(y-A.y)*(C.x-A.x))/d,c=((B.x-A.x)*(y-A.y)-(B.y-A.y)*(x-A.x))/d;
    if(b>=0&&c>=0&&b+c<=1)top(x,y,A.z+b*(B.z-A.z)+c*(C.z-A.z));}
  }
 });
 return (x,y)=>{const a=Math.round((x-x0)/step),b=Math.round((y-y0)/step);let z=-99;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(a+i>=0&&b+j>=0&&a+i<nx&&b+j<ny)z=Math.max(z,g[(b+j)*nx+a+i]);return z;};
}
// Cloth pulled over whatever lies beneath it: pinned where sewn, free at open edges, sagging by `load`.
function membrane(nx,ny,under,pin,load=0,turns=260){
 const z=new Float32Array(nx*ny),low=new Float32Array(nx*ny),fix=new Float32Array(nx*ny);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*nx+i;low[k]=under(i,j);fix[k]=pin(i,j)??NaN;z[k]=isNaN(fix[k])?low[k]:fix[k];}
 const pass=w=>{for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*nx+i;if(!isNaN(fix[k]))continue;
  const a=(z[i?k-1:k+1]+z[i<nx-1?k+1:k-1]+z[j?k-nx:k+nx]+z[j<ny-1?k+nx:k-nx])/4-load;z[k]=Math.max(low[k],z[k]+w*(a-z[k]));}};
 for(let n=0;n<turns;n++)pass(1.75);for(let n=0;n<8;n++)pass(1);
 return (a,b)=>{a=Math.max(0,Math.min(nx-1.001,a));b=Math.max(0,Math.min(ny-1.001,b));const i=a|0,j=b|0,f=a-i,h=b-j,k=j*nx+i;return mix(mix(z[k],z[k+1],f),mix(z[k+nx],z[k+nx+1],f),h);};
}
// Heavy waxed duck behaves as a thin plate rather than a film: it bridges from one handle to the next, turns over an edge in a
// wide shoulder and carries the ridge of a tool on past its tip. Node energy: tension along both threads, bending along both
// threads and on the bias, and weight; `low` is whatever the cloth rests on, `fix` where it is sewn or riveted.
function plate(nx,ny,{tu=1,tv=.16,bu=.9,bv=4.5,bias=1.2,load=.30}={}){
 const n=nx*ny,z=new Float32Array(n),low=new Float32Array(n),fix=new Float32Array(n).fill(NaN),diag=new Float32Array(n);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const c=(k,m)=>(k>0&&k<m-1?4:0)+(k>1?1:0)+(k<m-2?1:0);
  diag[j*nx+i]=tu*((i>0)+(i<nx-1))+tv*((j>0)+(j<ny-1))+bu*c(i,nx)+bv*c(j,ny)+bias*((i>0)+(i<nx-1))*((j>0)+(j<ny-1));}
 const relax=(turns,w=1.55)=>{for(let q=0;q<turns;q++){const back=q&1;for(let a=0;a<n;a++){
  const k=back?n-1-a:a;if(fix[k]===fix[k]){z[k]=fix[k];continue;}
  const i=k%nx,j=(k-i)/nx,L=i>0,R=i<nx-1,D=j>0,U=j<ny-1;let s=-load;
  if(L)s+=tu*z[k-1];if(R)s+=tu*z[k+1];if(D)s+=tv*z[k-nx];if(U)s+=tv*z[k+nx];
  if(L&&R)s+=2*bu*(z[k-1]+z[k+1]);if(i>1)s+=bu*(2*z[k-1]-z[k-2]);if(i<nx-2)s+=bu*(2*z[k+1]-z[k+2]);
  if(D&&U)s+=2*bv*(z[k-nx]+z[k+nx]);if(j>1)s+=bv*(2*z[k-nx]-z[k-2*nx]);if(j<ny-2)s+=bv*(2*z[k+nx]-z[k+2*nx]);
  if(L&&D)s+=bias*(z[k-1]+z[k-nx]-z[k-nx-1]);if(R&&D)s+=bias*(z[k+1]+z[k-nx]-z[k-nx+1]);if(L&&U)s+=bias*(z[k-1]+z[k+nx]-z[k+nx-1]);if(R&&U)s+=bias*(z[k+1]+z[k+nx]-z[k+nx+1]);
  const v=z[k]+w*(s/diag[k]-z[k]);z[k]=v>low[k]?v:low[k];}}};
 const at=(a,b)=>{a=Math.max(0,Math.min(nx-1.001,a));b=Math.max(0,Math.min(ny-1.001,b));const i=a|0,j=b|0,f=a-i,h=b-j,k=j*nx+i;return mix(mix(z[k],z[k+1],f),mix(z[k+nx],z[k+nx+1],f),h);};
 return {nx,ny,z,low,fix,relax,at};
}
// A ply with real thickness: face, back and a rounded raw edge. P(u,v,e) runs from the face (e=0) to the back (e=1).
function ply(s,mat,P,U,V,tint){
 const w=U.length,h=V.length,p=[],uv=[],c=[],f=[],put=(u,v,e)=>{p.push(P(u,v,e));uv.push([u/24,v/24]);c.push(tint?tint(u,v,e):1);return p.length-1;};
 for(const e of [0,1])for(const v of V)for(const u of U)put(u,v,e);
 const n=w*h;for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){const a=j*w+i,b=a+n;f.push([a,a+1,a+w+1],[a,a+w+1,a+w],[b,b+w+1,b+1],[b,b+w,b+w+1]);}
 const rim=[];for(let i=0;i<w;i++)rim.push([i,0]);for(let j=1;j<h;j++)rim.push([w-1,j]);for(let i=w-2;i>=0;i--)rim.push([i,h-1]);for(let j=h-2;j>0;j--)rim.push([0,j]);
 const out=([i,j],e)=>put(U[i]+(i?i===w-1?.35:0:-.35),V[j]+(j?j===h-1?.35:0:-.35),e),R=[rim.map(([i,j])=>j*w+i),rim.map(q=>out(q,.26)),rim.map(q=>out(q,.74)),rim.map(([i,j])=>n+j*w+i)];
 for(let r=0;r<3;r++)rim.forEach((_,i)=>{const k=(i+1)%rim.length,a=R[r][i],b=R[r][k],q=R[r+1][i],t=R[r+1][k];f.push([q,t,b],[q,b,a]);});
 s.emit(mat,p,f,{crease:110,uv:(_,i)=>uv[i],tint:(_,i)=>c[i]});
}
const steps=(a,b,n)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n));
// Lockstitch measured on the photographs: 2.7 mm pitch, only 1.6 mm of 0.36 mm thread in sight, lying a little askew
// and diving at both ends into a needle hole that puckers the cloth to a deep crimson dimple.
function seam(s,mat,Q,u0,v0,u1,v1,{pitch=2.7,len=1.62,half=.18,cant=.24,flip=false}={}){
 const L=Math.hypot(u1-u0,v1-v0),n=Math.max(1,Math.floor(L/pitch)),x=(u1-u0)/L,y=(v1-v0)/L,P=[],f=[],C=[];mat.vertexColors=true;mat.roughness=.86;mat.envMapIntensity=.4;
 const rnd=noise(1+Math.round(Math.abs(u0*31+v0*17+u1*7+v1*3+L)));
 for(let i=0;i<n;i++){
  const c=(i+.5)*L/n+(rnd()-.5)*.22,l=len*(.9+.2*rnd()),k=cant*(.6+.8*rnd()),t=.90+.22*rnd(),o=P.length;
  const at=(d,m,h,tone)=>{P.push(Q(u0+x*(c+d)-y*(half*m+k*d/l),v0+y*(c+d)+x*(half*m+k*d/l),h));C.push(tone);};
  at(-l/2,0,.02,.5*t);at(l/2,0,.02,.5*t);
  for(const [d,h] of [[-l*.33,.40],[0,.50],[l*.33,.40]]){const e=d?.86*t:1.1*t;at(d,1,.12,.55*e);at(d,.5,h,e);at(d,-.5,h,e);at(d,-1,.12,.55*e);}
  for(let j=2;j<5;j++){f.push([o,o+j+1,o+j],[o+1,o+j+8,o+j+9]);for(const r of [0,4])f.push([o+j+r,o+j+r+1,o+j+r+5],[o+j+r,o+j+r+5,o+j+r+4]);}
  // Needle hole ahead of the stitch
  const g=P.length,z=L/n/2,a=(L/n-l)*.5+.10,hole=[.17,.015,.085];
  for(const [d,m,h] of [[z,0,.20],[z-a,0,.24],[z-a*.4,-1.25,.24],[z+a*.4,-1.25,.24],[z+a,0,.24],[z+a*.4,1.25,.24],[z-a*.4,1.25,.24]])at(d,m,h,hole);
  for(let j=0;j<6;j++)f.push([g,g+1+j,g+1+(j+1)%6]);
 }
 s.emit(mat,P,flip?f.map(t=>[t[0],t[2],t[1]]):f,{crease:72,tint:(_,i)=>C[i]});
}
// Backtack below a pocket mouth: the machine runs back over its own last stitches, so they lie doubled beside the rivet.
function barTack(s,mat,Q,u,v0,v1){seam(s,mat,Q,u+.52,v0,u+.34,v1,{pitch:2.35,len:1.6});seam(s,mat,Q,u-.36,v0+2.2,u-.44,v1,{pitch:2.5,len:1.6});}
function frameAt(Q,u,v,lift=0){
 const p=new T.Vector3(...Q(u,v,lift)),a=new T.Vector3(...Q(u+2.5,v,lift)).sub(new T.Vector3(...Q(u-2.5,v,lift))).normalize(),b=new T.Vector3(...Q(u,v+2.5,lift)).sub(new T.Vector3(...Q(u,v-2.5,lift))),n=new T.Vector3().crossVectors(a,b).normalize();
 return new T.Matrix4().makeBasis(a,new T.Vector3().crossVectors(n,a),n).setPosition(p);
}
function pouchCloths(F,folds=FOLDS){
 // What each pocket has carried shows through the front and through the back alike: grips spread at the mouth, jaws at the bottom
 const carried=(p,k)=>{
  const rub=(i,q,r,a)=>p.rub(q.map(([x,y])=>[(i+.5)*PITCH+x,y]),r,a*k);
  for(const [i,w,y] of [[-3,16,-142],[-2,20,-164],[-1,18,-147]]){
   for(const m of [-1,1])rub(i,[[m*w,MOUTH+1],[m*(w+2),MOUTH-24],[m*(w*.82),mix(MOUTH,y,.66)],[m*4,y]],5.2,1.15);
   rub(i,[[1,y+8],[-1,y-16],[1,-205]],7.5,.8);}
  for(const x of [-10,11])rub(0,[[x,MOUTH],[x+1,-118],[x-.5,-150],[x,-203]],4.2,.95);
  for(const x of [-14,14])rub(1,[[x,MOUTH],[x+.6,-140],[x,-206]],4,.85);p.scuff(1.5*PITCH,-146,13,50,.5);rub(2,[[-16,MOUTH-4],[-7,-126],[6,-170]],8,.4);
 };
 const sheetCloth=waxCloth(F,2*PX+8,2*PY+8,411,p=>{
  // Folded at the flap, across the middle and once per pocket when rolled: the wax has cracked along all of these
  p.fold(-PX,15,PX,13,1,2.4);p.fold(-PX,80,PX,78,.85,2.2);p.fold(-PX,91,PX,87,.4,1.8);for(const f of folds)p.fold(f,-PY,f+3,PY,.72,2);for(let i=-2;i<=2;i++)p.crease(i*PITCH+2,MOUTH+4,i*PITCH+5,PY,.4,2.6);
  // Tool ends rub the cloth above the pockets and, with the flap down, the inside of the flap
  for(const [x,r] of [[-196,6],[-164,6],[-126,8],[-88,8],[-54,7],[-17,7],[25,9],[46,7]]){p.scuff(x+2,MOUTH+22,r*.9,r*1.3,.8);p.scuff(x,204,r*1.3,9,.6);}
  carried(p,1.15);for(let i=-3;i<3;i++){p.spots((i+.5)*PITCH,-204,25,8,i<2?30:8,.7);p.scuff((i+.45)*PITCH,-150+16*((i+3)%2),16,30,.5);}
  p.spots(0,150,PX,60,120,.42);p.spots(0,14,PX,7,80,.6);p.spots(0,79,PX,6,70,.55);p.spots(0,MOUTH+22,PX,18,60,.45);
  for(const q of [[150,152,36,9,.42],[-110,160,42,10,.36],[40,186,48,7,.4],[-188,96,14,22,.34],[188,20,12,28,.36],[10,8,84,5,.4],[60,88,60,8,.36],[-60,-40,54,8,.24]])p.scuff(...q);
  for(const m of [-1,1]){p.fold(m*(PX-1.2),-PY,m*(PX-1.2),PY,.9,1.6);p.crease(m*(PX-10),-PY,m*(PX-10),PY,.9,1.2);p.shade(m*(PX-10.8)-.7,-PY,m*(PX-10.8)+.7,PY,'rgba(44,0,13,.34)');p.shade(m*(PX-9)-.38,-PY,m*(PX-9)+.38,PY,'rgba(52,0,14,.34)');}
  p.fold(-PX,PY-1.2,PX,PY-1.2,.9,1.6);p.crease(-PX,PY-10,PX,PY-10,.9,1.2);p.shade(-PX,PY-11.5,PX,PY-10.1,'rgba(44,0,13,.34)');p.shade(-PX,PY-9.38,PX,PY-8.62,'rgba(52,0,14,.34)');
 });
 const strip=waxCloth(F,2*PX+8,150,733,p=>{
  carried(p,1);
  for(let i=-3;i<3;i++){p.spots((i+.5)*PITCH,-204,25,8,i<2?34:10,.75);p.spots((i+.5)*PITCH,-140,28,52,30,.4);p.fold((i+.1)*PITCH,-212+3*((i+3)%2),(i+.9)*PITCH,-211,.55,1.5);}
  p.fold(-PX,MOUTH-1,PX,MOUTH-1,1,1.7);p.crease(-PX,MOUTH-10.8,PX,MOUTH-10.8,.9,1.2);for(const f of folds)p.fold(f,-PY,f+2,MOUTH,.5,1.7);p.shade(-PX,MOUTH-11.5,PX,MOUTH-10.3,'rgba(44,0,13,.34)');for(const d of [2.6,9.4])p.shade(-PX,MOUTH-d-.38,PX,MOUTH-d+.38,'rgba(52,0,14,.3)');p.fold(-PX,-PY+1.5,PX,-PY+1.5,1,1.9);
  for(let i=-2;i<=2;i++){p.shade(i*PITCH-1.1,-PY,i*PITCH+1.1,MOUTH,'rgba(44,0,13,.24)');for(const m of [-3,3])p.fold(i*PITCH+m,-PY,i*PITCH+m,MOUTH,.5,1.4);}
  for(let i=-3;i<3;i++){p.scuff((i+.5)*PITCH,-150-14*((i+4)%3),20,24,.3);p.crease((i+.22)*PITCH,-196+10*((i+3)%2),(i+.8)*PITCH,-176,.4,1.5);p.crease((i+.2)*PITCH,-112-6*((i+5)%2),(i+.7)*PITCH,-101,.3,1.6);}
 },-149.5);
 sheetCloth.vertexColors=strip.vertexColors=true;
 return [sheetCloth,strip];
}
/* cfg: tools(g,F) places what is kept in or on the pouch; calm: per pocket, up to which height the cloth lies flat under tools;
   fold {at,skew,r}: flap turned forward over the tools; roll {from,r}: left end still turned over;
   slack: fullness of each empty pocket; lace: the two free runs of the strap. */
function layPouch(parent,alloy,name,x,y,deg,cfg){
 const F=kitFinishes(alloy),s=sculpt(parent,name,x,y,0,deg),g=s.root,thread=F.make(THREAD,.56),fold=cfg.fold,roll=cfg.roll;
 const folds=FOLDS;
 const flatTo=u=>{const a=Math.max(0,Math.min(5,(u+3*PITCH)/PITCH-.5)),i=Math.min(4,a|0),c=cfg.calm||[];return mix(c[i]??-46,c[i+1]??-46,ease(.15,.85,a-i));},quiet=(u,v)=>{const c=flatTo(u);return mix(1,.1,ease(c+34,c,v));};
 const wave=(u,v)=>{
  let z=1.1+.75*Math.sin(u/31+v/46)+.6*Math.sin(v/33-u/64);
  for(const [c,k] of [[14,2.4],[84,1.2]]){const r=v-(c+3*Math.sin(u/58+c));z+=k*(Math.exp(-((r/6)**2))-.25*Math.exp(-(((r-13)/8)**2)));}
  for(const f of folds){const d=u-f-3*Math.sin(v/43+f);z+=1.6*Math.exp(-((d/5.5)**2));}
  return Math.max(0,z);
 };
 const curl=fold?0:1,plain=(u,v)=>LIE+(wave(u,v)*(fold?.45:1)+curl*2.6*Math.max(0,Math.sin(u/38+.7))*ease(PY-46,PY-4,v))*quiet(u,v)+3.3*Math.exp(-(((u-216)/21)**2)-(((v-62)/16)**2));
 const k=fold?.45:1,warp=(u,v)=>[u+k*(2.4*Math.sin(v/52+.6)*(u/PX)+1.1*Math.sin(v/21)*(u/PX)**3),v+k*(2.8*Math.sin(u/61+1.1)*Math.abs(v/PY)**2*Math.sign(v)+1.2*Math.sin(u/27)*Math.max(0,v/PY)**4)];
 const hem=d=>1.3*ease(11.4,9.8,d),hemAt=(u,w)=>hem(Math.min(PX-Math.abs(u),PY-w));
 // Turning the flap about a slightly skewed line
 const fa=(fold?.skew||0)*rad,fn=[-Math.sin(fa),Math.cos(fa)],fr=fold?.r||1,far=(u,w)=>fold?(w-fold.at)*fn[1]+u*fn[0]:-1,zt=LIE+.35;
 const height=(u,w)=>fold?mix(plain(u,w),zt+3.3*Math.exp(-(((u-216)/21)**2)-(((w-62)/16)**2)),ease(-26,-1,far(u,w))):plain(u,w);
 // The end that is still turned over: round the fold, then flat on top. Arc length to position and inward direction.
 const rollFrom=v=>roll.from+.004*v+.5*Math.sin(v/57),over1=d=>{
  const R=roll.r,t=d/R;if(t<pi)return [-R*Math.sin(t),R-R*Math.cos(t),Math.sin(t),Math.cos(t)];
  const e=d-pi*R;return [e,2*R-1.5*ease(8,54,e),0,-1];};
 const world=(u,v,z)=>{
  const p=warp(u,v);if(roll){const d=rollFrom(v)-u;if(d>0){
   const c=over1(d),q=ease(0,22,d),k=1+q*(.045*Math.sin(v/43+.8)+.27*ease(-70,-50,v)-.17*Math.exp(-(((v-13-d*.06)/6.5)**2)));
   return [rollFrom(v)+c[0]+c[2]*z+p[0]-u,p[1],Math.max(.04,c[1]*k+c[3]*z+q*.5*Math.sin(d/9+v/40))];}}
  return [p[0],p[1],Math.max(.04,z)];
 };
 let drape=null;
 const turned=(u,w,h)=>{
  const d=far(u,w);if(d<=0)return world(u,w,height(u,w)+h);
  const q=[u-d*fn[0],w-d*fn[1]],arc=pi*fr;
  if(d<arc){const t=d/fr,r=fr-h;return world(q[0]+fn[0]*r*Math.sin(t),q[1]+fn[1]*r*Math.sin(t),height(q[0],q[1])+fr-r*Math.cos(t));}
  const e=d-arc,a=q[0]-fn[0]*e,b=q[1]-fn[1]*e;return world(a,b,drape(a,b)-h);
 };
 // Cloth front (e=0) and back (e=1); hems add their second ply on the front
 const sheet=(u,w,e=0)=>turned(u,w,mix(hemAt(u,w),-PLY,e)),front=(u,w,h)=>turned(u,w,hemAt(u,w)+h),back=(u,w,h)=>turned(u,w,-PLY-h);
 /* Tools first: the pocket fronts are then drawn over their real outlines */
 const tools=[];cfg.tools?.((make,...a)=>{const t=make(g,...a);tools.push(t);return t;},F,LIE+.6);
 const solid=heightOf(g,tools,-PX-20,-PY-20,1.2,408,408);
 const cu=30,nu=6*cu+1,nv=61,du=PITCH/cu,dv=(MOUTH+PY)/(nv-1),flatFront=(u,v)=>height(u,v)+1.6;
 // Each rivet clamps the pocket mouth down on the sheet: the cloth is pressed flat under and around its head
 // The outermost caps sit a little further in, clear of the raw edge
 const cap=i=>Math.max(2.2-3*PITCH,Math.min(3*PITCH-2.2,i*PITCH)),press=(u,v)=>Math.hypot(u-cap(Math.max(-3,Math.min(3,Math.round(u/PITCH)))),v-MOUTH+6);
 const pull=(()=>{
  const P=plate(nu,nv),shape=[];
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=j*nu+i,u=-3*PITCH+i*du,v=-PY+j*dv,q=warp(u,v),flat=flatFront(u,v),top=solid(q[0],q[1])+1.6;
   shape[k]=flat;P.low[k]=Math.max(flat,top);P.z[k]=P.low[k];if(i%cu===0||!j||press(u,v)<7.4&&top<2)P.fix[k]=flat;}
  P.relax(150);return P.at;})();
 const pocketZ=(u,v)=>{
  const c=Math.max(-3*PITCH,Math.min(3*PITCH,u)),t=(v+PY)/(MOUTH+PY),a=(c+3*PITCH)/PITCH,i=Math.min(5,Math.floor(a)),f=a-i,b=Math.max(0,Math.sin(pi*f))**.8,full=(cfg.slack?.[i]??1)*ease(6.5,19,press(u,v));
  const loose=full*((3+.9*Math.sin(i*2.1))*b*mix(.32,1,ease(0,.85,t))-1.1*Math.exp(-(((f-.36-.1*Math.sin(i*1.7+v/50))*PITCH/6)**2))*ease(.1,.9,t));
  const pucker=.45*Math.sin(v*.95+u*.2)*Math.exp(-Math.min(f,1-f)*PITCH/3.6)*ease(0,.12,t)*ease(5,9,press(u,v));
  // The caps clamp the hem: the cloth starts to rise only outside their rim
  const flat=flatFront(u,v),rise=Math.max(pull((c+3*PITCH)/du,(v+PY)/dv),flat+Math.max(0,loose))-flat;
  return flat+rise*ease(4.8,12,press(u,v))+Math.max(0,pucker)+.75*ease(11,9.6,MOUTH-v)+1.3*ease(11.8,10,PX-Math.abs(u));
 };
 const pocket=(u,v,e=0)=>world(u,v,pocketZ(u,v)-1.5*e),pouchFront=(u,v,h)=>world(u,v,pocketZ(u,v)+h);
 /* Strap */
 const ring=front(196,62,0),w=7.2,th=2.8;
 if(cfg.lace){
  const l=sculpt(g,'pouchLace',0,0,0),bed=(a,b)=>{
   if(Math.abs(a)>PX+2.6||b>PY+3||b<-PY-3||fold&&far(a,b)>fr+2)return 0;
   const u=Math.max(-PX,Math.min(PX,a)),v=Math.max(-PY,Math.min(PY,b)),z=height(u,v)+hemAt(u,v),d=Math.hypot(a-ring[0],b-ring[1]);
   return (v<MOUTH+1?Math.max(pocketZ(u,Math.min(v,MOUTH)),z):z)+.25+(d<8?1.05:0);};
  const all=cfg.lace.flat(),lay=lacing(bed,190,Math.min(...all.map(p=>p[1]))-25,Math.max(...all.map(p=>p[0]))+25,Math.max(100,...all.map(p=>p[1]))+25,w,th),legs=[];
  cfg.lace.forEach((path,i)=>{
   let q=strand([[ring[0]+5.6,ring[1]],[211,62.2],[224,62.4],[238,i?62.8:62.4],...path].map(([a,b])=>[a,b,bed(a,b)+th/2+.2,0,0,1]),1.5);lay.rest(q,0,q.length-1,1.5,bed,{bend:14,settle:120});
   // Stiff leather keeps its own arc and stands a little clear of the bench between its ends
   const f=q.findIndex(p=>p[0]>PX+40),o=q.length-1-f;for(let j=f;j<q.length;j++){
    const s=(j-f)/o,a=q[Math.max(0,j-6)],b=q[Math.min(q.length-1,j+6)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,side=ease(.02,.34,s)*ease(1,.70,s)*(i?56:50)*rad;
    q[j][3]=-(b[1]-a[1])/l*Math.sin(side);q[j][4]=(b[0]-a[0])/l*Math.sin(side);q[j][5]=Math.cos(side);
    q[j][2]+=(i?4:2.5)*Math.sin(pi*s)**2+w/2*Math.sin(side)-th/2*(1-Math.cos(side));}
   lay.wear(q,0,q.length-1);legs.push(q);
   q=plunge(q,true,i?5.7:2.8,1);const low=q[0][2];for(let j=0;j<4;j++)q[j][2]=mix(.35,q[4][2],j/4);if(low<0)q[0][2]=.35;ribbon(l,F,q,w,th);});
  const c=Math.max(...legs[1].filter(p=>Math.abs(p[0]-240)<4).map(p=>p[2]))+5.6;
  l.root.userData.top=c+1;
  ribbon(l,F,strand([[215,-5.6,1.55,0,0,-1],[226,-7,1.6,0,-.35,-.94],[232.5,-7.8,3.4,0,-.95,-.3],[237.4,-6.6,c-2.3,.5,-.85,.2],[240,-3.4,c-.25,.72,-.4,.57],[240.6,0,c,.75,0,.66],[240,3.4,c-.25,.72,.4,.57],[237.4,6.6,c-2.3,.5,.85,.2],[232.5,7.8,3.4,0,.95,-.3],[226,7,1.6,0,.35,-.94],[215,5.6,1.55,0,0,-1]].map(p=>[p[0],p[1]+62.5,...p.slice(2)]),.7),w*.9,th);
  tools.push(l.done());
 }
 /* Flap laid over the front: it hangs from the turn and settles on hems, eyelets and the strap */
 let hang=PY;
 if(fold){
  const over=heightOf(g,tools,-PX-20,-PY-20,1.2,408,408),reach=PY-fold.at-pi*fr;hang=fold.at-reach;
  const st=2.5,m0=-PX-15,n0=hang-16,mx=Math.ceil((2*PX+30)/st)+1,my=Math.ceil((fold.at+14-n0)/st)+1;
  const P=plate(mx,my,{tu:.05,tv:.05,bu:4,bv:4,bias:4,load:.4});
  for(let j=0;j<my;j++)for(let i=0;i<mx;i++){
   const k=j*mx+i,a=m0+i*st,b=n0+j*st,u=Math.max(-PX,Math.min(PX,a)),v=Math.min(fold.at,b),e=Math.min(Math.hypot(a+193,b-56),Math.hypot(a-196,b-62),Math.hypot(a-196,b+39)),d=(b-fold.at)*fn[1]+a*fn[0],own=hemAt(u,2*fold.at+pi*fr-b);
   P.low[k]=Math.max(height(u,v)+hemAt(u,v),over(...warp(a,b)),e<9?height(u,v)+1.5:0)+.2+own+.3*Math.max(0,Math.sin(a/37+b/50+1))+.35*Math.max(0,Math.sin(a/71+2.1))*ease(hang+50,hang,b);
   P.z[k]=P.low[k];if(d>-1)P.fix[k]=height(Math.max(-PX,Math.min(PX,a)),fold.at)+2*fr;}
  P.relax(130);const f=P.at;
  drape=(a,b)=>f((a-m0)/st,(b-n0)/st);
 }
 /* Soft shade where little light reaches: inside pockets, under the flap, within the coil */
 const depth=(u,v)=>roll?rollFrom(v)-u:-1,shadeFront=(u,w,e)=>{
  const d=far(u,w),r=depth(u,w);let t=1;
  if(d>0)return e<.5?.5:r>0?mix(1,.45,ease(6,40,r)):1;
  if(e<.5&&w<MOUTH+7)t*=mix(.34,1,ease(MOUTH-3,MOUTH+7,w));
  if(fold&&e<.5)t*=mix(1,.42,ease(hang-2,hang+16,w));
  if(r>0)t*=e<.5?mix(1,.45,ease(6,40,r)):1;
  return t;},shadePocket=(u,v,e)=>{const r=depth(u,v);return e>.5?.5:r>0?mix(1,.45,ease(6,40,r)):1;};
 const [sheetCloth,strip]=pouchCloths(F,folds);
 // Rows are denser where the flap turns, columns where the cloth still curls
 const V=[...new Set([...steps(-PY+.35,(fold?fold.at-12:PY-12),fold?64:88),...(fold?[...steps(fold.at-12,fold.at+pi*fr+9,34),...steps(fold.at+pi*fr+9,PY-12,34)]:[]),...steps(PY-12,PY-.35,5)])].sort((a,b)=>a-b);
 const U=[...new Set([...steps(-PX+.35,-PX+12,4),...steps(-PX+12,PX-12,roll?156:92),...steps(PX-12,PX-.35,5)])].sort((a,b)=>a-b);
 ply(s,sheetCloth,sheet,U,V,shadeFront);
 ply(s,strip,pocket,[-PX+.75,-PX+4,...steps(-3*PITCH,3*PITCH,6*22),PX-4,PX-.75],[...steps(-PY+.75,MOUTH-12,38),...steps(MOUTH-10.5,MOUTH-.35,5)],shadePocket);
 for(const m of [-1,1]){if(!roll||m>0){seam(s,thread,front,m*(PX-9),MOUTH+3,m*(PX-9),fold?fold.at-3:PY-4);seam(s,thread,pouchFront,m*(PX-9),-PY+4,m*(PX-9),MOUTH-12);}}
 if(!fold)seam(s,thread,front,-PX+4,PY-9,PX-4,PY-9);
 else{
  // Once folded, the flap shows its back
  const Q=back,o={flip:true};
  seam(s,thread,Q,-PX+4,PY-9,PX-4,PY-9,o);for(const m of [-1,1])seam(s,thread,Q,m*(PX-9),fold.at+pi*fr+2,m*(PX-9),PY-4,o);
 }
 // Seen from behind: hem stitched twice beside the pockets and once above, pocket seams, and the same brass caps as in front
 const behind=(u,v)=>frameAt((a,b,h)=>back(2*u-a,b,h),u,v,.15);
 if(roll){seam(s,thread,back,9-PX,4-PY,9-PX,fold.at-3,{flip:true});seam(s,thread,back,5.6-PX,4-PY,5.6-PX,MOUTH-10,{flip:true});
  for(const i of [-3,-2])if(depth(i*PITCH,MOUTH)>24){if(i>-3)seam(s,thread,back,i*PITCH,3-PY,i*PITCH,MOUTH-11,{flip:true});rivet(s,F,0,0,0,4.25,null,behind(cap(i),MOUTH-6));}}
 for(const d of [2.6,9.4])seam(s,thread,pouchFront,-PX+4,MOUTH-d,PX-4,MOUTH-d);
 for(let i=-2;i<=2;i++){seam(s,thread,pouchFront,i*PITCH,-PY+4,i*PITCH,MOUTH-11.4);barTack(s,thread,pouchFront,i*PITCH,MOUTH-19.2,MOUTH-11.4);}
 for(let i=-3;i<=3;i++)rivet(s,F,0,0,0,4.25,null,frameAt(pouchFront,cap(i),MOUTH-6,.35));
 for(const [u,v] of [[-193,56],[196,-39],[196,62]]){
  const b=depth(u,v)>0,p=b?back(u,v,0):front(u,v,0);s.pierce(sheetCloth,p[0],p[1],6.1,p[2]-2.6,p[2]+1.2);grommet(s,F,0,0,0,null,true,Math.min(1.9,p[2]),b?behind(u,v):frameAt(front,u,v,.2));}
 cfg.more?.(g,F);
 return s.done();
}
// Tools as the owner keeps them, jaws down: `up` millimetres drawn out and leaning by `lean` degrees.
const KEPT={
 stripper:(F,al,i,z,up=0,lean=0)=>g=>stripper(g,(i+.5)*PITCH,-163+up,z,180+lean,al,F),
 nipper:(F,al,i,z,up=0,lean=0,dx=0)=>g=>nipper(g,(i+.5)*PITCH+dx,-184+up,z,180+lean,al,1.3,F),
 longNose:(F,al,i,z,up=0,lean=0,dx=0)=>g=>longNose(g,(i+.5)*PITCH+1+dx,-156+up,z,180+lean,al,F),
 driver:(F,al,i,z,ph,off,up=0,lean=0)=>g=>buildMicroDriver(g,(i+.5)*PITCH+off,(ph?-57:-67)+up,z,180+lean,ph,al,F),
 ruler:(F,al,i,z,up=0,lean=0)=>g=>foldingRuler(g,(i+.5)*PITCH,-134+up,z,-90+lean,al,F)
};
// State 1, wood: spread flat on the right-hand work zone, flap up. Some tools are pushed home, some half out, one driver has rolled off.
function buildOpenRoll(parent,alloy){
 return layPouch(parent,alloy,'openPouch',1610,-540,3,{
  slack:[0,0,0,.4,0,1],calm:[36,40,10,16,16,-46],
  tools:(put,F,z)=>{const k=(n,...a)=>put(KEPT[n](F,alloy,...a));k('stripper',-3,z,7,-3);k('nipper',-2,z,58,6,5);k('longNose',-1,z,26,2,2);k('driver',0,z,true,-3,37,-7);k('ruler',1,z,34,5);},
  lace:[[[256,61],[282,56],[312,45],[341,25],[356,0],[357,-26],[345,-54],[318,-85],[284,-108],[262,-120]],
   [[258,62.6],[286,58],[322,47],[358,24],[382,-8],[389,-44],[380,-82],[358,-118],[334,-146],[318,-160]]],
  more:(g,F)=>buildMicroDriver(g,376,-214,0,66,false,alloy,F)
 });
}
// State 3, slate: flap down over the tools on the right-hand work zone, two tools taken out.
function buildHalfRoll(parent,alloy){
 return layPouch(parent,alloy,'halfOpenPouch',1480,-780,4,{
  fold:{at:79,skew:-.5,r:1.9},roll:{from:-109,r:6.7},slack:[.2,.2,.25,.3,0,0],calm:[-46,-46,-46,-34,-24,2],
  tools:(put,F,z)=>{const k=(n,...a)=>put(KEPT[n](F,alloy,...a));k('driver',0,z,false,6,12,6);k('ruler',1,z,16,-5);k('longNose',2,z,34,7);},
  lace:[[[256,60],[286,59],[318,66],[347,86],[368,115],[378,149],[380,182]],[[258,62.6],[292,56],[330,55],[369,69],[400,97],[419,134],[428,172]]],
  more:(g,F)=>{nipper(g,296,-112,0,17,alloy,9,F);buildMicroDriver(g,440,-62,0,171,true,alloy,F);}
 });
}
// State 4, steel: flap folded loosely down on the left, first two pockets empty, their tools out on the bench.
function buildFoldedPouch(parent,alloy){
 return layPouch(parent,alloy,'foldedPouch',-600,-420,3,{
  fold:{at:88,skew:1.3,r:5.5},slack:[.35,.45,0,.4,0,.5],calm:[-46,-46,-8,-10,-36,-46],
  tools:(put,F,z)=>{const k=(n,...a)=>put(KEPT[n](F,alloy,...a));k('longNose',-1,z,27,-5,-4.5);k('driver',0,z,true,3,24,8);k('ruler',1,z,5,-3);},
  lace:[[[256,60],[280,52],[299,31],[309,2],[311,-32],[306,-68],[295,-101]],[[258,62.6],[293,57],[322,38],[338,6],[344,-34],[341,-76],[330,-115]]],
  more:(g,F)=>{stripper(g,-276,-32,0,14,alloy,F);nipper(g,-292,-168,0,-24,alloy,11,F);buildMicroDriver(g,-112,-286,0,-74,false,alloy,F);}
 });
}
const TIED=[
  [[-2,41.8,41.12,.06,.64,.76,2.18,41.81,40.81,-.07,.56,.83,6.34,42.76,41.77,-.34,.6,.72,10.53,43.58,42.41,-.2,.68,.7,14.74,44.35,42.82,-.15,.74,.65,18.99,44.79,42.83,.03,.65,.76,23.14,45.02,42.02,.13,.68,.72,27.17,45.3,40.87,.23,.61,.76,30.99,45.52,39.19,.37,.53,.77,34.54,45.69,37.04,.5,.45,.74,37.72,45.81,34.44,.63,.36,.68,40.48,45.88,31.43,.76,.29,.59,42.63,45.89,28.04,.87,.23,.44,44.15,45.86,24.37,.94,.19,.29,44.87,45.76,20.54,.99,.14,.04,44.59,45.6,16.71,.98,.14,-.15,43.62,45.41,13,.89,.08,-.44,41.3,45.13,9.93,.73,.06,-.68,38.48,44.85,7.23,.6,.03,-.8,35.04,44.57,5.17,.44,.01,-.9,31.27,44.3,3.62,.32,0,-.95,27.27,44.06,2.55,.2,-.01,-.98,23.12,43.85,1.9,.12,-.01,-.99,18.91,43.68,1.54,.06,-.01,-1,14.65,43.55,1.42,.01,0,-1,10.38,43.48,1.42,0,0,-1,6.1,43.46,1.42,0,0,-1,1.82,43.5,1.42,0,0,-1,-2.46,43.6,1.42,0,0,-1,-6.74,43.78,1.42,0,0,-1,-11.01,44.04,1.42,0,0,-1,-15.26,44.39,1.42,0,0,-1,-19.49,44.84,1.42,0,0,-1,-23.69,45.4,1.44,-.03,-.01,-1,-27.83,46.08,1.66,-.1,-.05,-.99,-31.86,46.89,2.18,-.19,-.07,-.98,-35.74,47.83,3.08,-.3,-.07,-.95,-39.34,48.89,4.47,-.46,-.07,-.88,-42.5,50.07,6.45,-.62,-.04,-.78,-45.14,51.32,8.96,-.78,.01,-.62,-46.86,52.58,12.09,-.94,-.01,-.34,-47.7,53.78,15.59,-.99,.02,-.11,-47.57,54.86,19.25,-.99,-.01,.16,-46.62,55.75,22.9,-.92,-.13,.38,-44.81,56.45,26.34,-.8,-.21,.57,-42.36,56.92,29.48,-.67,-.39,.64,-39.46,57.12,32.34,-.54,-.57,.63,-36.24,57.05,34.9,-.43,-.73,.53,-32.81,56.66,37.21,-.37,-.85,.38,-29.26,55.97,39.28,-.34,-.92,.21,-25.71,54.88,41.15,-.38,-.92,.09,-22.19,53.47,42.9,-.41,-.91,-.02,-18.79,51.6,44.4,-.54,-.84,-.04,-15.75,49.28,45.85,-.66,-.75,.07,-12.82,46.74,47.27,-.74,-.67,.07,-10.77,43.57,48.71,-.88,-.24,.41,-9.21,40.16,50.31,-.8,-.03,.6,-8.1,36.59,52.04,-.65,.23,.72,-7.48,32.95,53.97,-.56,.32,.77,-7.15,29.2,55.76,-.45,.34,.82,-7.09,25.35,57.39,-.31,.37,.88,-7.3,21.45,58.93,-.33,.29,.9,-7.53,17.35,59.78,-.27,.2,.94,-7.96,13.25,60.55,-.23,.17,.96,-8.48,9.09,61.01,-.22,.11,.97,-9.09,4.92,61.28,-.19,.08,.98,-9.8,.75,61.39,-.19,.04,.98,-10.56,-3.41,61.37,-.18,.02,.98,-11.39,-7.57,61.25,-.18,0,.98,-12.27,-11.71,61.07,-.18,-.01,.98,-13.19,-15.84,60.83,-.19,-.02,.98,-14.13,-19.96,60.56,-.2,-.02,.98,-15.1,-24.08,60.27,-.22,-.02,.98,-16.08,-28.19,59.98,-.24,-.01,.97,-17.07,-32.29,59.68,-.26,-.01,.97,-18.06,-36.4,59.38,-.29,0,.96,-19.05,-40.5,59.08,-.32,.01,.95,-20.02,-44.6,58.78,-.35,.01,.94,-20.96,-48.71,58.46,-.39,.01,.92,-21.88,-52.81,58.11,-.43,.01,.9,-22.76,-56.92,57.72,-.48,.01,.88,-23.59,-61.03,57.29,-.51,.01,.86,-24.39,-65.14,56.83,-.53,.01,.85,-25.17,-69.26,56.37,-.54,0,.84,-25.92,-73.37,55.9,-.53,0,.85,-26.66,-77.49,55.44,-.52,0,.85,-27.4,-81.61,54.99,-.51,-.01,.86,-28.12,-85.72,54.56,-.48,0,.88,-28.85,-89.84,54.14,-.46,-.01,.89,-29.57,-93.96,53.7,-.44,-.02,.9,-30.3,-98.07,53.31,-.42,0,.91,-30.67,-100.13,53.14,-.41,0,.91]],
  [[-2,50.2,35.6,.01,.22,.97,2.21,50.21,35.52,-.14,.21,.97,5.92,50.25,37.48,-.53,-.13,.84,9.7,50.24,39.2,-.3,-.45,.84,13.71,50.59,40.46,-.17,-.48,.86,17.71,51.11,41.42,-.06,-.37,.93,21.83,51.67,41.23,.14,-.37,.92,25.89,52.16,40.69,.23,-.27,.94,29.79,52.61,39.44,.39,-.2,.9,33.45,53.01,37.62,.52,-.14,.85,36.76,53.36,35.26,.65,-.08,.76,39.63,53.67,32.4,.76,-.05,.65,41.95,53.93,29.14,.87,-.02,.49,43.55,54.14,25.51,.95,0,.32,44.49,54.3,21.69,.99,0,.12,44.39,54.43,17.84,.99,.01,-.15,43.54,54.51,14.08,.95,-.01,-.3,41.71,54.57,10.69,.77,.01,-.64,38.92,54.59,7.94,.66,0,-.75,35.68,54.6,5.64,.48,0,-.88,31.97,54.59,3.98,.35,0,-.94,28.02,54.58,2.77,.23,0,-.97,23.9,54.56,2.02,.13,0,-.99,19.69,54.55,1.6,.07,0,-1,15.45,54.56,1.42,.01,0,-1,11.18,54.58,1.42,0,0,-1,6.9,54.63,1.42,0,0,-1,2.63,54.71,1.42,0,0,-1,-1.64,54.83,1.42,0,0,-1,-5.91,55,1.42,0,0,-1,-10.17,55.22,1.42,0,0,-1,-14.43,55.49,1.42,0,0,-1,-18.66,55.82,1.42,0,0,-1,-22.87,56.21,1.43,-.01,0,-1,-27.04,56.67,1.59,-.08,-.05,-1,-31.13,57.21,2.05,-.17,-.08,-.98,-35.1,57.81,2.87,-.27,-.1,-.96,-38.84,58.49,4.17,-.43,-.13,-.89,-42.21,59.23,6.07,-.57,-.12,-.81,-45.15,60,8.48,-.75,-.12,-.65,-47.26,60.79,11.58,-.89,-.09,-.45,-48.59,61.55,15.06,-.97,.01,-.24,-49.03,62.19,18.81,-1,.05,0,-48.59,62.69,22.62,-.97,.14,.2,-47.37,63,26.32,-.9,.17,.4,-45.37,63.1,29.75,-.78,.3,.55,-42.8,62.98,32.85,-.63,.45,.64,-39.8,62.62,35.59,-.46,.57,.68,-36.5,62.02,37.99,-.28,.7,.65,-33,61.18,40.07,-.1,.8,.59,-29.38,60.07,41.86,.07,.87,.48,-25.73,58.72,43.41,.23,.91,.35,-22.09,57.08,44.75,.37,.9,.21,-18.52,55.19,45.93,.47,.88,.1,-15.1,52.99,47.01,.58,.82,-.01,-11.83,50.51,47.97,.64,.77,-.02,-8.78,47.77,48.92,.7,.71,.03,-6.11,44.71,49.9,.75,.64,.16,-3.75,41.42,51,.71,.59,.38,-1.79,37.87,52.14,.53,.49,.7,-.07,34.31,53.63,.45,.56,.69,1.49,30.74,55.19,.29,.42,.86,2.76,26.97,56.56,.13,.41,.9,3.86,23.18,58.03,.08,.25,.96,4.7,19.1,58.59,.04,.15,.99,5.35,15,59.2,0,.11,.99,5.83,10.83,59.48,-.03,.04,1,6.13,6.61,59.59,-.06,.01,1,6.29,2.38,59.57,-.07,-.02,1,6.32,-1.86,59.42,-.09,-.04,.99,6.22,-6.09,59.2,-.1,-.05,.99,6.03,-10.32,58.94,-.1,-.06,.99,5.74,-14.55,58.65,-.1,-.06,.99,5.38,-18.76,58.36,-.1,-.06,.99,4.94,-22.98,58.08,-.09,-.05,.99,4.45,-27.18,57.84,-.08,-.04,1,3.91,-31.38,57.63,-.07,-.03,1,3.33,-35.57,57.48,-.05,-.02,1,2.71,-39.76,57.38,-.03,-.01,1,2.06,-43.94,57.34,-.01,0,1,1.39,-48.12,57.35,0,.01,1,.71,-52.29,57.42,.02,.02,1,0,-56.46,57.52,.04,.02,1,-.71,-60.62,57.67,.06,.03,1,-1.43,-64.77,57.82,.07,.02,1,-2.16,-68.93,57.97,.08,.03,1,-2.9,-73.08,58.15,.1,.03,.99,-3.63,-77.22,58.33,.11,.02,.99,-4.37,-81.37,58.53,.13,.03,.99,-5.1,-85.51,58.75,.15,.01,.99,-5.85,-89.64,58.87,.16,0,.99]],
  [[-16.08,43.9,31.07,0,-1,-.01,-16.04,43.88,33.18,0,-1,-.03,-16.06,43.78,35.29,.01,-1,-.07,-16.15,43.59,37.19,.16,-.98,-.14,-16.15,43.25,38.88,.44,-.88,-.17,-16.08,42.96,40.65,.62,-.77,-.14,-15.98,42.72,42.45,.72,-.68,-.13,-15.88,42.51,44.26,.8,-.58,-.17,-15.62,42.21,45.93,.91,-.31,-.27,-15.12,41.91,47.56,.92,-.16,-.36,-14.48,41.63,49.11,.9,-.08,-.44,-13.69,41.38,50.58,.85,-.01,-.52,-12.74,41.15,51.95,.79,.04,-.62,-11.65,40.94,53.17,.7,.05,-.71,-10.39,40.74,54.21,.58,-.02,-.82,-9,40.55,55.05,.43,-.13,-.89,-7.51,40.35,55.68,.3,-.18,-.94,-5.93,40.14,56.11,.19,-.12,-.97,-4.31,39.92,56.36,.04,-.15,-.99,-2.65,39.72,56.31,-.13,-.21,-.97,-1,39.48,56.01,-.24,-.14,-.96,.62,39.23,55.55,-.32,-.01,-.95,2.21,39,54.95,-.39,.11,-.92,3.75,38.81,54.18,-.46,.23,-.86,5.2,38.61,53.25,-.49,.39,-.78,6.61,38.48,52.23,-.49,.53,-.69,7.96,38.39,51.12,-.48,.65,-.59,9.25,38.37,49.95,-.46,.76,-.46,10.46,38.45,48.72,-.43,.85,-.3,11.59,38.67,47.45,-.39,.91,-.14,12.63,38.97,46.13,-.33,.94,-.02,13.62,39.32,44.81,-.27,.96,.09,14.52,39.75,43.48,-.21,.93,.3,15.29,40.54,42.26,-.12,.83,.55,15.97,41.52,41.14,-.1,.76,.64,16.56,42.56,40.08,-.07,.71,.7,17.02,43.65,39.08,-.09,.61,.78,17.31,44.92,38.32,-.1,.43,.9,17.47,46.34,37.83,-.19,.35,.92,17.52,47.75,37.28,-.28,.25,.93,17.36,49.25,37.01,-.28,-.06,.96,16.97,50.66,37.3,-.24,-.34,.91,16.41,51.94,37.79,-.16,-.44,.88,15.7,53.14,38.3,-.11,-.47,.88,14.82,54.26,38.84,-.1,-.54,.83,13.75,55.25,39.45,-.04,-.65,.76,12.6,56.01,40.24,.2,-.71,.68,11.48,56.42,41.34,.53,-.48,.7,10.24,56.55,42.39,.43,-.14,.89,8.62,56.79,42.78,.14,-.19,.97,6.99,56.92,42.94,.2,-.27,.94,5.41,56.82,43.46,.3,-.14,.94,3.8,56.61,43.92,.19,-.03,.98,2.13,56.33,44.09,.06,-.07,1,.45,55.98,44.07,.03,-.16,.99,-1.22,55.53,44.06,.06,-.19,.98,-2.87,54.97,44.08,.03,-.17,.99,-4.49,54.36,43.97,-.09,-.19,.98,-6.04,53.81,43.56,-.2,-.33,.92,-7.52,53.34,42.96,-.12,-.51,.85,-9,52.72,42.49,.08,-.56,.82,-10.46,51.86,42.24,.04,-.5,.86,-11.82,51.04,41.65,-.36,-.52,.77,-12.78,50.7,40.37,-.47,-.76,.45,-13.6,50.66,39.11,-.06,-.95,.31,-14.58,50.13,38.24,.61,-.79,-.07,-15.53,49.31,37.58,.72,-.29,-.64,-16.31,48.53,37.03,.32,.83,-.45,-16.19,48.31,35.28,.04,.99,-.09,-16.05,48.15,33.18,0,1,-.05,-16.08,48.1,31.07,0,1,-.03],[.8,.8]]
];
function rollForm(){
 const e=.78,A=52.5,B=30.5,C=31.1,H=130;
 // Tools stand jaws-down in the pockets, so the bundle is full from the base to the pocket mouth (y about 40)
 // and collapses to bare cloth above it, where the lace draws it in.
 const full=y=>1-ease(30,74,y),pinch=y=>1-.055*Math.exp(-(((y-70)/15)**2))-.035*ease(40,H,y)-.02*ease(-100,-H,y),slim=y=>mix(.7,1,full(y))*(1-.12*Math.exp(-(((y-68)/13)**2)));
 const ridge=(x,y,x0,y0,x1,y1,w,h)=>{const t=(y-y0)/(y1-y0),u=clamp01(t),d=(x-mix(x0,x1,u)-3*Math.sin(u*pi))/w;return h*Math.exp(-d*d)*ease(-.09,.07,t)*(1-ease(.95,1.1,t));};
 const load=(x,y)=>ridge(x,y,-22,-84,-41,40,6.2,4.2)+ridge(x,y,-17,-84,-5,36,6.4,3.8)+3.4*Math.exp(-(((x+19)/12)**2)-(((y+97)/15)**2))
  +ridge(x,y,33,-112,35,44,5.4,3.6)+ridge(x,y,45,-104,46,33,5,2.4)-1.5*Math.exp(-(((x+22)/7)**2)-(((y-6)/30)**2))+.9*Math.sin(x/8+y/15)*Math.exp(-(((y-52)/11)**2));
 const lay=y=>.8*Math.sin(y/27)+.5*Math.sin(y/12+1);
 const flapAt=y=>10+.024*y+.5*Math.sin(y/19),hemAt=y=>flapAt(y)+Math.max(.9,16.6*clamp01((H-y)/(2*H))**.55);
 const shell=(a,y,g=0)=>{const k=pinch(y),c=superPow(Math.cos(a),e),q=superPow(Math.sin(a),e);const m=slim(y),x=(A+g)*k*c+(1.1*Math.sin(y/41)+1.6*Math.sin(y/23+(c>0?0:2))*full(y))*c;return [x,C*m+(B*m+g)*k*q*(q>0?1+.02*Math.sin(3*a+y/33):1)+(q>0?load(x,y)*q**.6:-3.7*q*Math.exp(-(((y-70)/15)**4)))];};
 // The free edge of the flap is lifted where the lace comes out from under it
 const puff=(x,y)=>6.7*ease(flapAt(y)-18,flapAt(y)-3,x)*Math.exp(-(((y-70)/12.5)**4));
 const solve=(x,y,g)=>{let lo=.02,hi=pi-.02;for(let i=0;i<20;i++){const m=(lo+hi)/2;shell(m,y,g)[0]>x?lo=m:hi=m;}return lo;};
 // Real size: the drawing above is 260 tall. The lace and the waist it pulls sit a little lower on the finished roll.
 const k=219/260,Y=y=>(y+7*(1-ease(70,102,Math.abs(y))))/k,rivetY=25.5;
 return {A:A*k,B:B*k,C:C*k,H:H*k,k,rivetY,eyeY:46,shell:(a,y,g=0)=>{const p=shell(a,Y(y),g/k);return [p[0]*k,p[1]*k];},flapAt:y=>flapAt(Y(y))*k,hemAt:y=>hemAt(Y(y))*k,
  puff:(x,y)=>puff(x/k,Y(y))*k+1.9*Math.exp(-(((y-rivetY)/8)**2))*ease(flapAt(Y(y))*k-15,flapAt(Y(y))*k-1,x),solve:(x,y,g=0)=>solve(x/k,Y(y),g/k),slim:y=>slim(Y(y)),pinch:y=>pinch(Y(y)),lay:y=>lay(Y(y))*k};
}
// The same pouch rolled: 96 x 219 mm. The flap edge lies right of centre; the pocket hem comes out from under it, its brass rivet half covered.
function buildClosedRoll(parent,alloy){
 const F=kitFinishes(alloy),s=sculpt(parent,'rolledPouch',-462,-652,0,-5),thread=F.make(THREAD,.9),{A,C,H,shell,flapAt,hemAt,puff,solve,slim,lay,rivetY,eyeY}=rollForm();
 const section=(y,step=1)=>{
  const out=[],cuts=[[hemAt(y),0],[flapAt(y),2*step]].map(([x],i)=>solve(x,y,i?4+puff(x-.02,y):0));
  const arc=(a0,a1,n,g)=>{for(let i=0;i<n;i++){const t=mix(a0,a1,i/(n-1)),q=Math.sin(t),p=shell(t,y,typeof g==='function'?g(t):g);out.push([p[0],p[1]+Math.max(0,q)*lay(y)*.55]);}};
  arc(-pi/2,cuts[0]-.01,40,0);arc(cuts[0]+.004,cuts[1]-.012,9,2*step);arc(cuts[1]+.004,pi*1.5-.003,60,t=>4*step*ease(pi*1.5,pi*1.12,t)+(t<pi?step*puff(shell(t,y,4)[0],y):0));
  return out;
 };
 const top=(x,y)=>{const g=x<flapAt(y)-.02?4+puff(x,y):x<hemAt(y)-.02?2:0,a=solve(x,y,g),p=shell(a,y,g);return [x,y,p[1]+Math.sin(a)*lay(y)*.55];};
 const ringAt=(y,k,d=0)=>section(y,k<.96?0:1).map(([x,z])=>[x*k,y+d*mix(1.8,-4.4,ease(-6,34,x-flapAt(y)))*ease(C*slim(y)-12,C*slim(y)+10,z),C*slim(y)+(z-C*slim(y))*k]);
 const end=m=>{
  const E=m*H,r=[ringAt(E-m*18,.18),ringAt(E-m*15,.26)];
  for(const [q,d] of [[.36,-9],[.5,-3.4],[.64,-7.5],[.78,-3.6],[.9,-6]])for(const [o,u] of [[-.05,-7],[-.04,-.5],[-.016,0],[.008,-.5],[.02,-7]])r.push(ringAt(E+m*(d+u),q+o,m));
  r.push(ringAt(E-m*10,.955,m),ringAt(E-m*.8,.965,m),ringAt(E,.979,m),ringAt(E-m*.3,.993,m),ringAt(E-m*1.4,1,m));return r;
 };
 const rows=end(-1);for(let i=1;i<58;i++){const y=mix(-H+1.4,H-1.4,i/58);rows.push(ringAt(y,1,ease(90,H-2,Math.abs(y))*Math.sign(y)));}rows.push(...end(1).reverse());for(let i=1;i<=16;i++)rows.push(ringAt(mix(H-18,-H+18,i/16),.18));
 const n=rows[0].length;rows.forEach(r=>r.forEach(p=>{p[2]=Math.max(.05,p[2]);}));
 const len=[0],mid=section(0);for(let i=1;i<n;i++)len.push(len[i-1]+Math.hypot(mid[i][0]-mid[i-1][0],mid[i][1]-mid[i-1][1]));
 const half=len[n-1]/2;
 const cloth=waxCloth(F,2*half+2,274,977,p=>{
  for(const y of [-84,-30,20,104])p.crease(-half,y,half,y+7,.34,2);
  p.fold(-half,64,half,68,.7,2);p.fold(-half,H-3,half,H-3,.9,2);p.fold(24,-H,20,H,.55,2.2);p.fold(-46,-H,-44,H,.6,2.2);p.fold(52,-H,56,H,.7,2.4);
  p.rub([[-30,-96],[-24,-60],[-14,-10],[-2,36]],5,.8);p.rub([[-24,-96],[-30,-50],[-38,0],[-44,36]],5,.8);p.rub([[38,-110],[34,-40],[36,36]],5,.7);p.spots(0,-70,half*.9,50,70,.4);p.spots(0,-H+6,half,7,60,.55);
  for(const q of [[76,-40,22,40,.44],[112,-86,18,24,.4],[30,-66,14,44,.34],[70,100,30,12,.4],[96,10,12,40,.3]])p.scuff(...q);
  p.crease(-half,-H+1,half,-H+1,.9,1.6);p.crease(-half,H-1,half,H-1,.9,1.8);
  // Rubbed tops of the ridges, wrinkles pulled towards the lace, soft shade where the roll meets the bench
  p.crease(20,-96,2,36,.34,5);p.crease(44,-90,50,34,.3,5);for(let i=0;i<9;i++)p.crease(-10+i*13,44+4*(i%2),-6+i*12.4,66,.4,1.5);
  for(const m of [-1,1]){const g=p.c.createLinearGradient(p.X(m*(half-62)),0,p.X(m*(half-16)),0);g.addColorStop(0,'rgba(16,0,4,0)');g.addColorStop(1,'rgba(16,0,4,.34)');p.c.fillStyle=g;p.c.fillRect(Math.min(p.X(m*(half-62)),p.X(m*(half+1))),0,63*p.k,p.c.canvas.height);}
 });
 s.loft(cloth,rows,{start:false,end:false,crease:52,uv:(p,v)=>[(len[v%n]-len[n-1]/2)/24,p[1]/24]});
 const line=(f,y0,y1)=>{for(let y=y0;y<y1-1;y+=26){const q=Math.min(y1,y+26);stitches(s,thread,top,f(y),y,f(q),q);}};
 line(y=>flapAt(y)-10,-H+6,H-4);line(y=>hemAt(y)-2.6,-H+5,rivetY+4);line(y=>hemAt(y)-5.6,-H+5,rivetY-6);
 stitches(s,thread,top,-37,-H+9.5,flapAt(-H+9)-3,-H+9.5);
 const hem=(x,y)=>{const a=solve(x,y,2),p=shell(a,y,2);return [x,y,p[1]+Math.sin(a)*lay(y)*.55];},rv=hem(hemAt(rivetY)-9.6,rivetY);rivet(s,F,rv[0],rv[1],rv[2]-.1,4.25,hem);
 const eye=top(flapAt(eyeY)-25.5,eyeY);
 // The eyelet is open: next turn of cloth lies some way below it
 {const P=[],f=[],n=40;for(let j=0;j<=6;j++)for(let i=0;i<n;i++){const a=i*tau/n,r=24*j/6,x=eye[0]+r*Math.cos(a)+(j?0:.001*i),y=eye[1]+r*Math.sin(a);P.push([x,y,top(x,y)[2]-7.4]);if(j){const k=(i+1)%n,p=(j-1)*n,q=j*n;f.push([p+i,q+i,q+k],[p+i,q+k,p+k]);}}
  s.emit(cloth,P,f,{uv:p=>[p[0]/24,p[1]/24]});}
 s.pierce(cloth,eye[0],eye[1],6.1,eye[2]-4.5);grommet(s,F,eye[0],eye[1],eye[2]+.5,top,false,2.6);
 // One doubled lace, tied as on the real pouch: the bight comes up through the eyelet and makes a small eye round the
 // flap edge; both strands leave under the flap, go once round, cross one end of the eye and pass out below its lower arc.
 // The lie was solved offline as stiff, inextensible strips in contact with the canvas and each other, so the leather
 // rolls and twists where it turns. Rows are x, y, z and the direction the grain faces.
 const w=7,th=2.7,rows6=a=>{const o=[];for(let i=0;i<a.length;i+=6)o.push(a.slice(i,i+6));return o;};
 for(const [a,nip] of TIED)ribbon(s,F,strand(rows6(a),1.1,nip),w,th);
 return s.done();
}
/* ---------- panel-assembly tools as free-standing parts ---------- */
function metals(F){
 return {chrome:F.polish(0x8a929b,.3,.88),edge:F.polish(0xa4acb3,.26,.88),satin:F.metal(0x7a828a,.42,.84),bright:F.polish(0x969ea6,.28,.88),oxide:F.black(0x2a2e33,.5,.6)};
}
const loose=make=>(parent,x,y,z,deg,...rest)=>{
 const alloy=rest.pop(),F=finishes(alloy),g=new T.Group();g.position.set(x,y,z-FLOOR);g.rotation.z=deg*rad;parent.add(g);make(g,F,metals(F),...rest);return g;
};
const placeDriver=loose((g,F,M,ph)=>driver(g,F,M,0,0,ph)),placeCrimper=loose((g,F,M)=>crimper(g,F,M,0,0)),placeWrench=loose((g,F,M)=>wrench(g,F,M,13,160,0,0));
const placeFerrule=loose((g,F,M)=>ferruleCrimper(g,F,M,0,0));
const buildBallGripDriver=(parent,x,y,z,deg,ph,alloy)=>placeDriver(parent,x,y,z,deg,ph===true||ph===2?2:1,alloy);
// Self-adjusting square crimper for wire-end ferrules (0.25 - 10 mm2), 178 mm, drawn over a data-sheet photograph.
function ferruleCrimper(mat,F,M,x,y){
 const s=sculpt(mat,'ferruleCrimper',x,y,FLOOR),raw=F.metal(0x6e757b,.42,.8),Q=l=>l.map(([u,v])=>[(u-270)*.166,(470-v)*.166]),pt=(u,v)=>Q([[u,v]])[0],k=.166;
 const plate=F.black(0x222528,.42,.62),pin=F.polish(0x3a3f44,.34,.7),jaw=F.metal(0x525860,.36,.84),jawPin=F.black(0x282c31,.48,.65),main=F.rubber(0x343a40,.72),inlay=F.rubber(0x0f1113,.94);
 const [hx,hy]=pt(315,165),body=trace(join(5,dot(hx,hy,20.2),bar(...pt(404,240),...pt(406,440),5.6,5.4),bar(...pt(372,452),...pt(395,500),9,7)),-22,-26,32,74,.45);
 const [dx,dy]=pt(322,168),star=[];for(let i=0;i<8;i++){const r=i%2?5.7:9.4,b=i*pi/4+.49;star.push([dx+r*Math.cos(b),dy+r*Math.sin(b)]);}
 // Laminated plates with ground edges between them
 for(const [z,h] of [[2.2,2.6],[5.1,2.2],[8.2,2.2],[11,2.8]])s.skin(plate,body,[[.35,z],[0,z+.35,raw],[0,z+h-.45],[.45,z+h,z>10?plate:raw]],{crease:26,holes:[{pts:star,steps:[[.5,z+h],[0,z+h-.5],[0,z+.3],[.2,z]],mat:plate}]});
 // Four sliding jaws close round a square in pinwheel order
 for(let i=0;i<4;i++){const a=pose(dx,dy,0,0,0,i*pi/2+.3);s.skin(jaw,[[-.86,.92],[6.6,.92],[6.6,6.4],[-.86,6.4]],[[.1,3.6],[0,3.8],[0,12.1],[.1,12.35]],{at:a});s.turn(jawPin,[[.36,12.2],[.36,12.38],[0,12.38]],a.clone().multiply(pose(3.1,2.6)),16);}
 for(const q of [[332,112],[372,178],[312,222],[273,155],[415,412]])s.turn(pin,[[2,13.7],[2,14],[1.6,14.25],[0,14.3]],pose(...pt(...q)),24);
 const lever=softPlan(Q([[152,330],[165,280],[215,262],[246,290],[296,392],[290,432],[236,535],[128,472]]),1.8,.4);
 for(const [z,h] of [[4,2.4],[9.6,2.6]])s.skin(plate,lever,[[.35,z],[0,z+.35,raw],[0,z+h-.45],[.45,z+h]],{crease:26});
 s.skin(plate,softPlan(Q([[236,500],[288,540],[288,556],[238,558]]),.6,.3),[[.3,6],[0,6.3],[0,9.2],[.3,9.5]]);
 s.turn(pin,[[3.9,12],[3.9,12.8],[3.3,13.3],[0,13.4]],pose(...pt(210,310)),32);
 // Force-adjusting star wheel held by a small bright screw
 const w=[];for(let i=0;i<96;i++){const a=i*tau/96,r=5.5+.75*Math.min(1,Math.max(-1,2.6*Math.cos(12*a)));w.push([r*Math.cos(a),r*Math.sin(a)]);}
 const wa=pose(...pt(248,385));s.skin(pin,w,[[.2,12],[0,12.2],[0,13.4],[.4,13.8]],{at:wa});s.turn(plate,[[3.2,13.7],[3.2,14.6],[2.7,15],[0,15]],wa,28);
 const sa=pose(...pt(200,392));s.turn(M.bright,[[2.1,12],[2.1,13.2],[1.6,13.8],[0,14]],sa,20);s.box(inlay,0,0,13.95,2.8,.5,.2,sa,.04);s.box(inlay,0,0,13.95,.5,2.8,.2,sa,.04);
 coil(s,F.polish(0x2c3034,.34,.75),...pt(284,328),...pt(362,382),8,2.4,.5,8);
 const gl=[[75,490],[110,462],[170,465],[243,545],[240,600],[200,800],[150,1000],[115,1100],[80,1105],[40,1075],[38,1040],[60,850],[80,690],[75,640],[95,560],[80,520]],gr=[[345,520],[420,460],[465,465],[482,495],[448,560],[444,700],[457,850],[461,1020],[435,1050],[400,1058],[358,1020],[340,800],[330,600]];
 const il=[[101,552],[148,566],[158,610],[132,700],[126,800],[138,900],[112,1000],[88,1088],[45,1068],[41,1036],[63,850],[83,690],[79,642]],ir=[[446,562],[430,578],[425,620],[437,720],[406,870],[409,1050],[440,1044],[457,1016],[453,850],[440,700]];
 for(const g of [gl,gr])pillow(s,main,softPlan(flow(Q(g)),1),.4,15.4,null,4.4);
 for(const g of [il,ir]){const p=softPlan(flow(Q(g)),.6,.5);s.skin(inlay,p,[[-.35,3],[-.35,12.2],[.2,14.4],[1.2,15.6],[2,15.9]],{base:null,crease:50});}
 for(let i=0;i<7;i++){s.box(inlay,...pt(84-i*3.4,884+i*27),15.6,7.6-i*.35,1.6,1.3,null,.5);s.box(inlay,...pt(434,850+i*25),15.6,6.6,1.6,1.3,null,.5);}
 s.mark('0.25-10mm²',12.6,2.1,pose(...pt(384,440),13.86,0,0,-pi/2),{color:'#aeb4b9',weight:'normal'});s.mark('AWG 23-7',11,2.1,pose(...pt(366,440),13.86,0,0,-pi/2),{color:'#aeb4b9',weight:'normal'});
 s.done();
}
// Two-hole pendant enclosure taken apart, 80 x 150 mm, both pieces on their own footprints: { body, lid, own }.
function enclosure(parent){
 const alloy=(color,roughness,metalness)=>{const m=new T.MeshStandardMaterial({color,roughness,metalness});m.userData.alloy=metalness;return m;};
 const F=finishes(alloy),tex=[],sheet=(seed,fill)=>{const t=grain(512,seed,fill);tex.push(t);return t;};
 const shell=0x83888b,grit=sheet(231,pebbles(2600,120,232)),fine=sheet(232,(h,n,rnd)=>{const c=cloud(n,rnd,150,150,1),d=cloud(n,rnd,5,5,3);for(let i=0;i<h.length;i++)h[i]=206+44*(c[i]-.5)+26*(d[i]-.5);});
 const smooth=F.make(shell,.8,fine,.12),pebbled=F.make(shell,.86,grit,1.15),seal=F.make(0x1d2022,.9,fine,.1),hollow=F.make(shell,.84,fine,.12,{vertexColors:true}),nylon=F.make(0x191b1d,.62,fine,.1),brass=alloy(0xd9ab5c,.36,.92);
 const HX=40,HY=75,TOP=65,SX=35,SY=70,FLOOR3=3;
 // Rounded polygon: [x, y, corner radius], counter-clockwise, tangent points kept exact
 const plan=(P,n=7)=>P.flatMap(([x,y,r],i)=>{
  const a=P[(i+P.length-1)%P.length],b=P[(i+1)%P.length],u=Math.hypot(a[0]-x,a[1]-y),v=Math.hypot(b[0]-x,b[1]-y);
  const p=[x+(a[0]-x)/u*r,y+(a[1]-y)/u*r],q=[x+(b[0]-x)/v*r,y+(b[1]-y)/v*r],c=[p[0]+q[0]-x,p[1]+q[1]-y];
  let s=Math.atan2(p[1]-c[1],p[0]-c[0]),d=Math.atan2(q[1]-c[1],q[0]-c[0])-s;d-=tau*Math.round(d/tau);
  return Array.from({length:n+1},(_,k)=>[c[0]+r*Math.cos(s+d*k/n),c[1]+r*Math.sin(s+d*k/n)]);
 });
 const block=(hx,hy,r)=>plan([[hx,-hy,r],[hx,hy,r],[-hx,hy,r],[-hx,-hy,r]],9);
 // The four corners of the cavity step round the screw columns
 const nx=28.7,ny=63.7,cx=36.5,cy=71.5,o=3.3,q=3.8;
 const cavity=plan([[cx,-ny,o],[cx,ny,o],[nx,ny,q],[nx,cy,o],[-nx,cy,o],[-nx,ny,q],[-cx,ny,o],[-cx,-ny,o],[-nx,-ny,q],[-nx,-cy,o],[nx,-cy,o],[nx,-ny,q]]);
 const at=(p,d,z)=>inset(p,d).map(v=>[v[0],v[1],z]);
 // Drafted wall between levels; `row` is left open at both ends of the box for the cable entries.
 const shade=p=>mix(.5,1,ease(2,70,p[2])**.8); // little light reaches the bottom of the box
 function wall(s,mat,pts,steps,row,holes,inward){
  const rings=steps.map(([d,z])=>at(pts,d,z)),n=pts.length,P=rings.flat(),T3=[],loops=[];
  const put=(i,j,k)=>T3.push([i,j,k]); // the cavity runs downwards, which turns its faces inwards
  for(let r=1;r<rings.length;r++)for(let i=0;i<n;i++){
   const j=(i+1)%n,a=(r-1)*n,b=r*n,A=P[a+i],B=P[a+j];
   const hole=r===row&&Math.abs(A[1]-B[1])<1e-6&&Math.abs(A[1])>cy-3&&Math.abs(A[0]-B[0])>30&&holes.find(h=>h.y*A[1]>0);
   if(!hole){put(a+i,a+j,b+j);put(a+i,b+j,b+i);continue;}
   const C=P[b+j],D=P[b+i],y=z=>mix(A[1],D[1],(z-A[2])/(D[2]-A[2])),m=P.length;
   const ring=circle(hole.r+hole.lip,48,0,hole.z).map(([u,z])=>[u,y(z),z]);P.push(...ring);loops.push({hole,ring});
   const v=[A,B,C,D].map(p=>new T.Vector2(p[0],p[2])),w=ring.map(p=>new T.Vector2(p[0],p[2])),id=[a+i,a+j,b+j,b+i,...ring.map((_,k)=>m+k)];
   for(const f of T.ShapeUtils.triangulateShape(v,[w])){
    const [p1,p2,p3]=f.map(k=>P[id[k]]),e=(p2[0]-p1[0])*(p3[2]-p1[2])-(p2[2]-p1[2])*(p3[0]-p1[0]);
    // Outward is +Y on the far end: a loop counter-clockwise in XZ faces -Y
    const g=(e>0)===((A[1]<0)!==!!inward)?f:[f[0],f[2],f[1]];T3.push(g.map(k=>id[k]));
   }
  }
  s.emit(mat,P,T3,{crease:40,tint:shade});return {rings,loops};
 }
 const holes=[{y:1,r:10,z:26,lip:.35},{y:-1,r:6,z:26,lip:.35}];

 /* Body */
 const body=sculpt(parent,'boxBody',0,0,0),b=body.root;
 const out=wall(body,smooth,block(HX,HY,3.6),[[2.5,0],[1.5,.25],[1,1.1],[.92,6],[.1,61.5],[.05,TOP-.55],[.2,TOP-.15],[.6,TOP]],4,holes,false);
 const inn=wall(body,hollow,cavity,[[-.35,TOP],[-.1,TOP-.1],[0,TOP-.35],[.1,TOP-3],[.85,6],[1.05,4.3],[1.6,3.35],[2.5,FLOOR3]],4,holes,true);
 body.face(smooth,out.rings[0],[],0,false);
 // Cable entries through both ends
 for(const {hole,ring} of out.loops){
  const mate=inn.loops.find(l=>l.hole===hole).ring,g=hole.y,shift=(R,k,d)=>R.map(p=>[p[0]*k,p[1]+d*g,hole.z+(p[2]-hole.z)*k]),k=hole.r/(hole.r+hole.lip);
  body.loft(smooth,[ring,shift(ring,k,-hole.lip),shift(mate,k,hole.lip),mate],{invert:true,crease:30});
 }
 // Rim: seal groove inside the screw line, blind bores at the corners, brass inserts on the screwed diagonal
 const g0=-2.15,g1=-.75,bores=[[-1,1,1],[1,-1,1],[1,1,0],[-1,-1,0]].map(([i,j,k])=>({x:i*SX,y:j*SY,brass:k}));
 const groove=[[g0-.12,TOP],[g0,TOP-.12],[g0,TOP-1.7]],inner=[[g1+.12,TOP],[g1,TOP-.12],[g1,TOP-1.7]];
 body.face(smooth,out.rings[out.rings.length-1],[at(cavity,g0-.12,TOP),...bores.map(p=>circle(p.brass?2.75:2,28,p.x,p.y))],TOP);
 body.face(smooth,at(cavity,g1+.12,TOP),[inn.rings[0]],TOP);
 body.loft(smooth,groove.map(([d,z])=>at(cavity,d,z)),{invert:true});body.loft(smooth,inner.map(([d,z])=>at(cavity,d,z)));
 body.face(smooth,at(cavity,g0,TOP-1.7),[at(cavity,g1,TOP-1.7)],TOP-1.7);
 // Foam-rubber cord: domed, sitting just proud of the rim
 {const m=(g0+g1)/2,w=.62,R=[[m-w,-1.65],[m-w,.12],[m-w*.8,.36],[m-w*.35,.5],[m+w*.35,.5],[m+w*.8,.36],[m+w,.12],[m+w,-1.65]].map(([d,z])=>at(cavity,d,TOP+z));
  // Tiny swell along the run so the cord does not read as machined
  let run=0;const lift=cavity.map((p,i)=>{const a=cavity[(i+cavity.length-1)%cavity.length];run+=Math.hypot(p[0]-a[0],p[1]-a[1]);return .05*Math.sin(run*.21)+.04*Math.sin(run*.083+1);});
  for(let r=1;r<7;r++)R[r].forEach((p,i)=>{p[2]+=lift[i];});
  const P=R.flat(),n=cavity.length,f=[];for(let r=1;r<R.length;r++)for(let i=0;i<n;i++){const j=(i+1)%n,a=(r-1)*n,c=r*n;f.push([a+i,a+j,c+j],[a+i,c+j,c+i]);}
  body.emit(seal,P,f,{crease:60});}
 for(const p of bores){
  const M=pose(p.x,p.y,TOP),n=28;
  if(p.brass){
   body.loft(smooth,[circle(2.75,n),circle(2.6,n)].map((c,i)=>c.map(v=>[v[0],v[1],-.15*i])),{at:M,invert:true});
   body.loft(brass,[[2.6,-.15],[2.05,-.15],[1.62,-.5]].map(([r,z])=>circle(r,n).map(v=>[v[0],v[1],z])),{at:M,invert:true,crease:20});
   const th=[[1.62,-.5]];for(let z=-.5;z>-9;z-=.6)th.push([1.4,z-.3],[1.62,z-.6]);
   body.loft(brass,th.map(([r,z])=>circle(r,n).map(v=>[v[0],v[1],z])),{at:M,invert:true,end:seal,crease:20});
  }else body.loft(smooth,[[2,0],[1.65,-.35],[1.55,-13]].map(([r,z])=>circle(r,n).map(v=>[v[0],v[1],z])),{at:M,invert:true,end:true,crease:30});
 }
 // Floor: ejector-pin marks and the sprue mark, all barely sunk
 {const pins=[[0,-46,3.2],[0,46,3.2],[-24,0,2.2],[24,0,2.2]],ring=(p,r,z)=>circle(r,30,p[0],p[1]).map(v=>[v[0],v[1],z]),base=inn.rings[inn.rings.length-1];
  body.face(hollow,base,[...pins.map(p=>ring(p,p[2],FLOOR3)),ring([0,0],2.6,FLOOR3)],FLOOR3,true,{tint:shade});
  for(const p of pins){body.loft(hollow,[ring(p,p[2],FLOOR3),ring(p,p[2]-.12,FLOOR3-.22)],{invert:true,tint:shade});body.face(hollow,ring(p,p[2]-.12,FLOOR3-.22),[],0,true,{tint:shade});}
  body.loft(hollow,[ring([0,0],2.6,FLOOR3),ring([0,0],2.3,FLOOR3-.3),ring([0,0],1.1,FLOOR3-.3),ring([0,0],.9,FLOOR3+.12)],{invert:true,tint:shade});body.face(hollow,ring([0,0],.9,FLOOR3+.12),[],0,true,{tint:shade});}
 // Snap-in blanking plug in the large entry
 {const M=pose(0,out.loops.find(l=>l.hole.y>0).ring[0][1],26,-pi/2),L=4.9;
  body.turn(nylon,[[13,.1],[13,1.1],[12.6,1.75],[11.8,2],[9.4,2],[9,1.6],[0,1.6]],M,56,{crease:28});
  body.turn(nylon,[[13,.1],[9.7,.1],[9.7,-L],[8.2,-L]],M,56,{crease:28});
  body.turn(nylon,[[8.2,-L],[8.2,-.6],[0,-.6]],M,56,{crease:28,invert:true});
  for(let i=0;i<4;i++){const a=i*pi/2+pi/4,p=[[-2.4,-L-1.9],[2.4,-L-1.9],[2.4,-L+.1],[-2.4,-L+.1]];body.box(nylon,0,8.9,-L-.95,4.8,1.4,2,M.clone().multiply(pose(0,0,0,0,0,a)),.25);}
 }
 body.done();

 /* Lid, face up */
 const lid=sculpt(parent,'boxLid',0,0,0),W=40.4,H=75.4,Z=11,PAD=9.75,edge=block(W,H,3.9);
 const pads=[[-1,1],[1,-1],[1,1],[-1,-1]].map(([i,j])=>[i*SX,j*SY]);
 const ops=[[0,27,15],[0,-29,15]];
 lid.loft(smooth,[[.75,0],[.35,.2],[.2,.7],[0,PAD-1.1],[.1,PAD-.45],[.4,PAD-.1],[.8,PAD]].map(([d,z])=>at(edge,d,z)),{crease:40});
 // Raised panel, scooped round each screw pad
 const keep=rect(0,0,2*W-1.9,2*H-1.9,3.2),scoop=join(1.8,(x,y)=>-keep(x,y),...pads.map(p=>dot(p[0],p[1],5.9)));
 const panel=trace((x,y)=>-scoop(x,y),-42,-77,42,77,.5,.012);
 const C=(r,p,n=56)=>circle(r,n,p[0],p[1]),plate=(w,h,x,y)=>slab(w,h,2.2,x,y,6);
 lid.skin(smooth,panel,[[0,PAD],[.06,Z-.75],[.25,Z-.3],[.6,Z-.06],[1,Z]],{top:pebbled,base:null,crease:46,
  holes:ops.map(p=>({pts:C(p[2],p),steps:[[.35,Z],[.1,Z-.1],[0,Z-.35],[0,7.6]]})),
  pits:[{pts:plate(45,12,0,58.5),steps:[[.3,Z],[.1,Z-.08],[0,Z-.38]],floor:pebbled},{pts:plate(49,16,0,-58),steps:[[.35,Z],[.1,Z-.1],[0,Z-.55]],floor:smooth}]});
 const seat=[[3.35,PAD],[3.15,PAD-.2],[3.1,PAD-1.5],[1.95,PAD-1.6],[1.75,PAD-1.8],[1.75,0]];
 lid.face(smooth,at(edge,.8,PAD),[panel,...pads.map(p=>C(seat[0][0],p,32))],PAD);
 for(const p of pads)lid.loft(smooth,seat.map(([r,z])=>C(r,p,32).map(v=>[v[0],v[1],z])),{invert:true,crease:30});
 // Underside: skirt, ceiling and the walls round the screw holes
 // with the land and pressing rib that meet the seal
 const under=cavity,land=1.2,ribs=[-27.5,27.5].map(x=>slab(1.5,104,.7,x,0,4)),dots=[[-20,54],[20,54],[-20,-56],[20,-56]].map(p=>C(2.4,p,26));
 lid.face(smooth,at(edge,.75,0),[at(under,-2.6,0),...pads.map(p=>C(1.75,p,32))],0,false);
 lid.loft(smooth,[at(under,-2.6,0),at(under,-2.5,.1),at(under,-2.45,land)],{invert:true,crease:40});
 lid.face(smooth,at(under,-2.45,land),[at(under,-1.95,land)],land,false);
 lid.loft(smooth,[[-1.95,land],[-1.8,.4],[-1.6,.28],[-1.3,.28],[-1.1,.4],[-.95,land]].map(([d,z])=>at(under,d,z)),{crease:40});
 lid.face(smooth,at(under,-.95,land),[at(under,-.12,land)],land,false);
 lid.loft(smooth,[at(under,-.12,land),at(under,0,land+.12),at(under,.3,6.6),at(under,.45,7.2),at(under,.9,7.6)],{invert:true,crease:40});
 lid.face(smooth,at(under,.9,7.6),[...ops.map(p=>C(p[2],p)),...ribs,...dots],7.6,false);
 for(const p of ribs){lid.loft(smooth,[at(p,0,7.6),at(p,.12,5.2),at(p,.3,5)],{crease:40});lid.face(smooth,at(p,.3,5),[],5,false);}
 for(const p of dots){lid.loft(smooth,[at(p,0,7.6),at(p,.1,7.8)],{invert:true});lid.face(smooth,at(p,.1,7.8),[],7.8,false);}
 lid.done();
 const own=new Set([smooth,hollow,pebbled,seal,nylon,brass]);
 // Leaning: long edge on the bench, upper edge against the drafted side wall at +X of a body standing at x = 0
 function lean(angle){
  const c=Math.cos(angle),q=Math.sin(angle),V=[];let low=1e9,near=1e9,far=-1e9;
  for(const m of lid.root.children){const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);V.push([x*c+z*q,z*c-x*q]);}}
  for(const v of V)low=Math.min(low,v[1]);
  for(const [x,z] of V){const h=z-low;if(h<TOP)near=Math.min(near,x-(HX-mix(1,.05,h/TOP)));far=Math.max(far,x);}
  lid.root.rotation.set(0,angle,0);lid.root.position.set(.04-near,0,-low);return far-near; // outer reach from the body's centre
 }
 return {body:b,lid:lid.root,lean,thick:Z,size:[2*HX,2*HY],materials:{boxSmooth:smooth,boxHollow:hollow,boxPebbled:pebbled,boxSeal:seal,boxNylon:nylon,boxBrass:brass},
  release(){for(const r of [b,lid.root])r.traverse(o=>o.isMesh&&o.geometry.dispose());own.forEach(m=>m.dispose());tex.forEach(t=>t.dispose());}};
}
window._evBenchProTools={kit:{sculpt,kitFinishes,pouchCloths,waxCloth,ply,steps,seam,barTack,rivet,grommet,ribbon,strand,plate,heightOf,rollForm,TIED,pose,mix,ease,clamp01,noise,stripper,nipper,longNose,buildMicroDriver,foldingRuler,PX,PY,MOUTH,PITCH,PLY,LIE,FOLDS},dark,steel,buildOpenRoll,buildClosedRoll,buildMicroDriver,buildBallGripDriver,
 parts:{pencil,dinRail,screws,duct,offcuts,driver:placeDriver,crimper:placeCrimper,ferruleCrimper:placeFerrule,wrench:placeWrench,enclosure}};
})();
