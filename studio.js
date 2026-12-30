// Key light shadow footprint grows with the distance to the occluder in mm.
function softShadows(){
 const k='#if defined( SHADOWMAP_TYPE_PCF )';
 T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace(k,`
 #if defined( SHADOWMAP_TYPE_PCF )
   vec2 pixel=1./shadowMapSize;
   vec3 c=shadowCoord.xyz;
   // Map size is a per-light uniform. Keep tier changes out of material program keys.
   if(shadowMapSize.x<=1536.){
    vec2 d=pixel*.55;
    shadow=.25*(texture2DCompare(shadowMap,c.xy+d,c.z)+texture2DCompare(shadowMap,c.xy-d,c.z)
               +texture2DCompare(shadowMap,c.xy+vec2(d.x,-d.y),c.z)+texture2DCompare(shadowMap,c.xy+vec2(-d.x,d.y),c.z));
   }else{
   float phase=6.28318*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.0058388))));
   vec2 spin=vec2(cos(phase),sin(phase));
   mat2 rot=mat2(-.73737,.67549,-.67549,-.73737);
   float dist=0.,n=0.;
   bool ultra=shadowMapSize.x>3000.;
   int blockers=ultra?6:4,taps=ultra?16:10;
   for(int i=0;i<blockers;i++){
    float r=float(i)*shadowMapSize.x*.0046/float(blockers);
    float gap=(c.z-unpackRGBAToDepth(texture2D(shadowMap,c.xy+spin*r*pixel)))*4200.;
    if(gap>r*2450./shadowMapSize.x){dist+=gap;n+=1.;}
    spin=rot*spin;
   }
   float size=clamp(.9+.000067*shadowMapSize.x*dist/max(1.,n),.9,27.);
   // Empty blocker searches only need the centre and nearest contact taps.
   int count=n==0.?4:taps;
   shadow=0.;
   for(int j=0;j<taps;j++){
    if(j>=count)break;
    float r=size*sqrt((float(j)+.25)/float(count));
    shadow+=texture2DCompare(shadowMap,c.xy+spin*r*pixel,c.z-r*.36/shadowMapSize.x);
    spin=rot*spin;
   }
   shadow/=float(count);
   }
 #elif defined( EV_UNUSED_LEGACY_FILTER )`)
}
// Curved metal smaller than a pixel holds many normals at once. Widen its highlight by their spread instead of letting
// one of them flash (Tokuyoshi, Kaplanyan). In the shared chunk, so every lit surface has it, props included.
T.ShaderChunk.roughnessmap_fragment+=`
#if defined( STANDARD ) && ! defined( FLAT_SHADED )
{
 vec3 bendX=dFdx(vNormal),bendY=dFdy(vNormal);
 float spread=clamp(.22*(dot(bendX,bendX)+dot(bendY,bendY)),0.,.18);
 roughnessFactor=sqrt(clamp(roughnessFactor*roughnessFactor+spread,0.,1.));
}
#endif`;
let satin,brushed,hairline,pebble,boxGrain,zinc,grainBump,castGrain,stamp,ribs,kellyBraid;
function studioLight(){
 const width=512,height=256,texels=new Float32Array(width*height*4);
 const strip=(u,v)=>Math.max(0,Math.min(1,(1-Math.max(Math.abs(u),Math.abs(v)))*12));
 const sin=new Float64Array(width),cos=new Float64Array(width),fill=new Float64Array(width);
 for(let x=0;x<width;x++){
  const lon=((x+.5)/width-.5)*Math.PI*2;
  sin[x]=Math.sin(lon);cos[x]=Math.cos(lon);fill[x]=.032*Math.cos(lon*4);
 }
 for(let y=0,k=0;y<height;y++){
  const lat=((y+.5)/height-.5)*Math.PI,b=Math.sin(lat),scale=Math.cos(lat);
  for(let x=0;x<width;x++){
   const z=sin[x]*scale,a=cos[x]*scale;
   const base=.075+.104*Math.max(z,0)+fill[x]+.025*b;
   const top=z>0?strip((a+.38)/.265,(b+.44)/.48)*5.85:0;
   const edge=a>0?strip((z-.26)/.55,(b-.25)/.105)*7.5:0;
   const side=b>0?strip((a+.24)/.59,(z-.5)/.19)*2.9:0;
   // Long overhead diffuser and a narrow kicker separated by dark studio flags.
   const rim=a<0?strip((b-.11)/.64,(z-.25)/.082)*6.6:0;
   const ceiling=z>0?strip((a-.22)/.47,(b-.32)/.13)*3.25:0;
   // Negative fill between the main diffuser and the narrow softbox.
   const flag=z>0?strip((a-.13)/.14,(b+.48)/.56):0;
   const kicker=b<0?strip((a-.44)/.066,(z-.06)/.37)*4.8:0;
   // Feathered diffuser with a bright strip along the inside edge, two
   // opposing strip lights and a warm return below the horizon.
   const rail=z>0?strip((a+.552)/.044,(b+.44)/.403)*7.6:0;
   const lip=a<0?strip((b-.11)/.54,(z-.395)/.029)*9.4:0;
   const bounce=Math.max(0,-z)*(.048+.058*Math.max(0,-a));
   const neutral=base*(1-.94*flag)+ceiling*.64+kicker*1.13;
   const warm=top*.84+rail, cool=rim*.91+lip;
   texels[k++]=neutral+warm+cool*.80+edge*.81+side*.89+bounce;
   texels[k++]=neutral+warm*.96+cool*.93+edge*.92+side*.94+bounce*.72;
   texels[k++]=neutral*1.04+warm*.883+cool*1.12+edge*1.09+side+bounce*.48;texels[k++]=1;
  }
 }
 const hdr=new T.DataTexture(texels,width,height,T.RGBAFormat,T.FloatType);hdr.mapping=T.EquirectangularReflectionMapping;hdr.needsUpdate=true;
 // PMREM itself requires half-float color attachments even in the RGBA8 path.
 if(qualityAllowed&&renderer.extensions.has('EXT_color_buffer_float')){
  const pm=new T.PMREMGenerator(renderer);studio=pm.fromEquirectangular(hdr).texture;pm.dispose();
  window._evStudioHdr=hdr;
 }else{studio=null;hdr.dispose()}
 let seed=363;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function texture(w,h,srgb,paint){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(w,h);
  const dst=pixels.data;
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4)paint(i,j,dst,k);
  ctx.putImageData(pixels,0,0);
  const tex=new T.CanvasTexture(canvas);tex.flipY=false;
  if(srgb)tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return tex
 }
 // All linear maps pack relief in red and the roughness multiplier in green.
 const field=new Float32Array(65536);for(let i=0;i<65536;i++)field[i]=rnd()-.5;
 function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);
  const k=i&255,l=(i+1)&255,t=(j&255)<<8,h=((j+1)&255)<<8;
  return (field[t+k]*(1-u)+field[t+l]*u)*(1-v)+(field[h+k]*(1-u)+field[h+l]*u)*v
 }
 // A single sheet spanning the board. Bent growth rings flatten into long fibres.
 const pores=new Float32Array(512*512);
 grain=texture(512,512,true,(i,j,dst,offset)=>{
  const x=i/512,y=j/512;
  const wave=noise(x*6,y*9),curl=noise(x*12,y*31);
  const v=j+4.8*wave+.9*curl+1.7*Math.sin(8*x+12*y);
  const arch=Math.sqrt(((x-.47)*.52)**2+((y-.49)*1.6)**2);
  const ring=Math.cos(.27*v+42*arch+3*wave);
  const fiber=noise(i/21,v),ray=Math.max(0,noise(i/2.6,v*1.7)-.29);
  const pore=Math.max(0,-fiber-.18)*3.1;
  pores[i+j*512]=pore-.7*ray+.2*(rnd()-.5);
  const l=9*wave+4*curl+8*fiber-14*pore+24*ray+2.4*ring-3*ring*ring+3*(rnd()-.5);
  dst[offset]=210+.78*l;dst[offset+1]=185+l;dst[offset+2]=148+1.18*l;dst[offset+3]=255
 });
 grainBump=texture(512,512,false,(i,j,dst,offset)=>{
  const p=pores[i+j*512];dst[offset]=164-102*p;dst[offset+1]=205+48*p;dst[offset+3]=255
 });
 satin=texture(128,128,false,(x,y,dst,offset)=>{dst[offset]=80+110*rnd();dst[offset+1]=178+48*rnd();dst[offset+3]=255});
 const line=new Float32Array(512);for(let i=0;i<512;i++)line[i]=rnd()-.5;
 brushed=texture(512,128,false,(x,y,dst,offset)=>{
  const f=line[x]+.33*line[(x+1)&511]+.3*noise(x,y/16);
  dst[offset]=128+122*f;dst[offset+1]=198+74*f;dst[offset+3]=255
 });
 // Hairline finish: thousands of overlapping scratches of mixed width and length along V. The wide ones survive
 // minification, so the brushing still reads when a part is only a few hundred pixels across.
 const seedWas=seed,hair=new Float32Array(1024*256);
 for(const [count,width,force,long] of [[5200,1,.34,.30],[1500,2,.30,.45],[420,5,.20,.8],[90,14,.13,1.4]])for(let n=0;n<count;n++){
  const x0=(rnd()*1024)|0,y0=(rnd()*256)|0,len=Math.min(256,24+256*long*rnd())|0,amp=force*(rnd()<.5?-1:1)*(.35+.65*rnd()),w=Math.max(1,Math.round(width*(.6+.8*rnd())));
  for(let j=0;j<len;j++){const fade=amp*Math.min(1,Math.min(j,len-j)/14),row=((y0+j)&255)<<10;for(let i=0;i<w;i++)hair[row+((x0+i)&1023)]+=fade}
 }
 seed=seedWas;   // the textures below keep their pattern
 hairline=texture(1024,256,false,(x,y,dst,offset)=>{
  const f=Math.max(-1,Math.min(1,hair[x+(y<<10)]));
  dst[offset]=128+92*f;dst[offset+1]=196+58*f;dst[offset+3]=255
 });
 ribs=texture(128,128,false,(x,y,dst,offset)=>{
  const r=Math.sin(y*Math.PI/2);dst[offset]=110+26*r+48*rnd();dst[offset+1]=223+9*r+18*rnd();dst[offset+3]=255
 });
 // Glossy varnished fiberglass braid for Kelly controller leads & I/O sleeve (16 diagonal cycles per tile).
 kellyBraid=texture(256,256,false,(x,y,dst,offset)=>{
  const u=x/256*16,v=y/256*16,a=u+v,b=u-v+32;
  const ia=Math.floor(a),ib=Math.floor(b),fa=a-ia,fb=b-ib;
  const ca=Math.sin(fa*Math.PI),cb=Math.sin(fb*Math.PI);
  // 2x2 diagonal basket-braid weave: alternating over/under glossy glass-fibre ribbons
  const overA=((ia>>1)+(ib>>1))&1;
  const ridgeA=Math.pow(Math.max(0,ca),0.65)*(0.55+0.45*Math.sin(((ib&1)+fb)*Math.PI*0.5));
  const ridgeB=Math.pow(Math.max(0,cb),0.65)*(0.55+0.45*Math.sin(((ia&1)+fa)*Math.PI*0.5));
  const h=overA?Math.max(ridgeA,ridgeB*0.62):Math.max(ridgeB,ridgeA*0.62);
  const micro=(noise(x/3,y/3)-0.5)*0.08;
  const elev=Math.max(0,Math.min(1,0.16+0.84*h+micro));
  dst[offset]=Math.round(78+168*elev);
  dst[offset+1]=Math.round(234-68*elev);
  dst[offset+3]=255;
 });
 stamp=texture(128,128,false,(x,y,dst,offset)=>{
  const f=noise(x/2,y/2)+.58*line[x]+.57*(rnd()-.5);
  dst[offset]=128+95*f;dst[offset+1]=207+52*f;dst[offset+3]=255
 });
 pebble=texture(256,256,false,(x,y,dst,offset)=>{
  const n=noise(x/4,y/4)+.53*noise(x/2,y/2)+.39*(rnd()-.5);
  dst[offset]=126+129*n;dst[offset+1]=224-45*n;dst[offset+3]=255
 });
 // Control boxes: low round grains about 0.9 mm apart on a 26 mm tile that repeats without a seam. Red is the relief, green the
 // roughness, blue the soft light and shade of each grain, so the grain still reads on a face seen square on.
 const grains=new Float32Array(512*512);
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  const u=x/512*30,v=y/512*30;let h=0;
  for(let j=(v|0)-1;j<=(v|0)+1;j++)for(let i=(u|0)-1;i<=(u|0)+1;i++){
   const k=((j+30)%30)*30+(i+30)%30,dx=i+.5+.8*field[k]-u,dy=j+.5+.8*field[k+900]-v,q=1-(dx*dx+dy*dy)/(.5+.36*field[k+1800]);
   if(q>0)h=Math.max(h,q*q*(3-2*q)*(.8+.5*field[k+2700]))
  }
  grains[x+y*512]=h
 }
 boxGrain=texture(512,512,false,(x,y,dst,offset)=>{
  const g=(a,b)=>grains[(a&511)+((b&511)<<9)],h=g(x,y),s=(g(x+2,y)-g(x-2,y))-(g(x,y+2)-g(x,y-2));
  dst[offset]=48+190*h;dst[offset+1]=246-40*h;dst[offset+2]=128+Math.max(-120,Math.min(120,150*s));dst[offset+3]=255
 });
 castGrain=texture(128,128,false,(x,y,dst,offset)=>{
  const n=noise(x/2,y/2)+.68*(rnd()-.5);
  dst[offset]=128+145*n;dst[offset+1]=210-64*n;dst[offset+3]=255
 });
 // Periodic Voronoi facets over a fine rolled substrate.
 zinc=texture(128,128,false,(x,y,dst,offset)=>{
  const u=x/8,v=y/8;let best=4,facet=0;
  for(let j=(v|0)-1;j<=(v|0)+1;j++)for(let i=(u|0)-1;i<=(u|0)+1;i++){
   const k=((j&15)<<4)+(i&15),dx=i+.5+field[k]-u,dy=j+.5+field[k+256]-v;
   const d=dx*dx+dy*dy;if(d<best){best=d;facet=field[k+512]}
  }
  const f=facet+.33*line[x]+.48*(rnd()-.5);
  dst[offset]=132+81*f;dst[offset+1]=204+72*f;dst[offset+3]=255
 });
}
// Brushing runs along the board's Y; faces that look along Y are brushed across, so no face shows streaks end on.
function hairUV(g,u,v){
 const p=g.attributes.position,q=g.attributes.normal,uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),end=q&&Math.abs(q.getY(i))>.9;
  uv[i*2]=(end?z:x+.62*z)/u;uv[i*2+1]=(end?x:y)/v
 }
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
}
function surfaceUV(g,u,v){
 const p=g.attributes.position,uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){uv[i*2]=(p.getX(i)+.31*p.getZ(i))/u;uv[i*2+1]=(p.getY(i)+.57*p.getZ(i))/v}
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
}
// Exact circumferential + arc-length UVs for 16-segment CAD tube cables so braided patterns wrap cleanly around bends.
function tubeUV(g,pitch){
 const p=g.attributes.position,n=p.count,S=16;
 if(n%S!==0||n<S*3){surfaceUV(g,pitch,pitch);return}
 const rings=n/S,uv=new Float32Array(n*2);
 const cx=new Float32Array(rings),cy=new Float32Array(rings),cz=new Float32Array(rings);
 for(let r=0;r<rings;r++){
  let sx=0,sy=0,sz=0,base=r*S;
  for(let j=0;j<S;j++){sx+=p.getX(base+j);sy+=p.getY(base+j);sz+=p.getZ(base+j)}
  cx[r]=sx/S;cy[r]=sy/S;cz[r]=sz/S;
 }
 const arc=new Float32Array(rings);
 for(let r=2;r<rings;r++)arc[r]=arc[r-1]+Math.hypot(cx[r]-cx[r-1],cy[r]-cy[r-1],cz[r]-cz[r-1]);
 arc[0]=arc[rings-1];
 // Estimate median tube circumference
 const mr=Math.min(rings-1,Math.max(2,rings>>1));
 const rad=Math.hypot(p.getX(mr*S)-cx[mr],p.getY(mr*S)-cy[mr],p.getZ(mr*S)-cz[mr])||1.7;
 const circ=2*Math.PI*rad;
 for(let r=0;r<rings;r++){
  const v=arc[r]/pitch,base=r*S;
  for(let j=0;j<S;j++){uv[(base+j)*2]=(j/S)*(circ/pitch);uv[(base+j)*2+1]=v}
 }
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
}
let tableMat=null,tableFloor=null,tableMats=null,esdDeco=null,benchOrder=[],benchLut=null;
function getBenchLut(){
 if(benchLut)return benchLut;
 const lut=new Float32Array(65536);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  let n=(Math.imul(x,374761393)+Math.imul(y,668265263))|0;
  n=Math.imul(n^(n>>>13),1274126177);
  lut[(y<<8)|x]=((n^(n>>>16))>>>0)/4294967296;
 }
 benchLut=lut;return lut;
}
function buildEsdDeco(){
 if(esdDeco)return esdDeco;
 const grp=new T.Group();grp.position.set(570,-400,-12.25);grp.name='esdDeco';
 // Silkscreen sits inside the bottom margin of the 2240 × 1840 mm mat.
 const cw=compact?1024:2048,ch=cw/8;
 const c=document.createElement('canvas');c.width=cw;c.height=ch;
 const ctx=c.getContext('2d');
 ctx.scale(cw/800,ch/100);
 ctx.strokeStyle='rgba(188,232,221,.58)';ctx.lineWidth=1.1;
 ctx.beginPath();
 for(let x=50;x<=750;x+=20){
  const major=(x-50)%100===0;
  ctx.moveTo(x,20);ctx.lineTo(x,major?32:25);
  if(major){ctx.moveTo(x-5,20);ctx.lineTo(x+5,20)}
 }
 ctx.stroke();
 ctx.fillStyle='rgba(200,240,230,.71)';
 ctx.font='600 13px ui-monospace,Consolas,monospace';
 ctx.fillText('ESD   /   STATIC DISSIPATIVE     10⁶ – 10⁹ Ω',48,55);
 ctx.fillStyle='rgba(190,230,223,.57)';
 ctx.font='500 11px ui-monospace,Consolas,monospace';
 ctx.fillText('GRID   100 / 20 mm',48,75);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
 tex.anisotropy=Math.min(compact?4:8,renderer.capabilities.getMaxAnisotropy());
 const ovMat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 const ovMesh=new T.Mesh(new T.PlaneGeometry(800,100),ovMat);
 ovMesh.position.set(780,-860,.18);ovMesh.renderOrder=4;ovMesh.raycast=()=>{};
 grp.add(ovMesh);
 grp.visible=false;
 scene.add(grp);
 esdDeco=grp;return grp;
}
function disposeEsdDeco(){
 if(!esdDeco)return;
 esdDeco.traverse(o=>{
  if(o.geometry)o.geometry.dispose();
  if(o.material){
   if(o.material.map)o.material.map.dispose();
   o.material.dispose();
  }
 });
 scene.remove(esdDeco);
 esdDeco=null;
}
function disposeBenchMat(k){
 if(!tableMats||!tableMats[k]||k==='gray')return;
 const m=tableMats[k];
 for(const tex of new Set([m.map,m.bumpMap,m.roughnessMap])){
  if(tex&&tex!==satin&&tex!==pebble&&tex!==boxGrain&&tex!==brushed&&tex!==hairline&&tex!==grain&&tex!==grainBump)tex.dispose();
 }
 m.dispose();
 delete tableMats[k];
 if(k==='esd')disposeEsdDeco();
 if(typeof window._evDisposeBenchProps==='function')window._evDisposeBenchProps(k);
}
// Keep original values on the materials themselves so discarded benches are collectible.
window._evSyncPropShaders=function(){
 if(typeof scene==='undefined'||!scene)return;
 const hi=!!(quality&&studio),preset=graphicsCfg.lighting;
 const env=preset==='night'?.36:preset==='lab'?1.12:preset==='workshop'?.94:1;
 const seen=new Set();
 function tune(m,isLitter=false){
  if(!m?.isMeshStandardMaterial||m.userData.flush||m.userData.shared||seen.has(m))return;
  seen.add(m);
  const data=m.userData;
  // Legacy alloys may already be in their low-tier state on first mount.
  data._origMetal??=typeof data.alloy==='number'?data.alloy:(data.alloy ? .78 : m.metalness);
  data._origEnv??=data.alloy ? (isLitter?1.1:1.12) : m.envMapIntensity;
  m.metalness=!hi&&data._origMetal>.45 ? .22 : data._origMetal;
  m.envMapIntensity=data._origEnv*(hi?env:0);
 }
 let litter=false;
 function visit(o){
  if(!o.isMesh||(!o.matrixAutoUpdate&&Object.getOwnPropertyDescriptor(o,'material')?.get)||o.userData.shared||o.userData.sharedCAD||o.userData.sharedMat||o.userData.flush)return;
  const m=o.material;
  if(Array.isArray(m)){for(const v of m)tune(v,litter)}else tune(m,litter);
  if((Array.isArray(m)?m.some(v=>seen.has(v)):seen.has(m))&&!(m.transparent&&m.depthWrite===false))
   o.castShadow=o.receiveShadow=true;
 }
 for(const root of scene.children)if(/^(bench-|litter-|shaftLoad|esdDeco)/.test(root.name)){
  litter=root.name.startsWith('litter-');
  root.traverse(visit);
 }
 litter=false;
 if(typeof G!=='undefined'&&G){
  for(const host of [G.motor,G.shaft])if(host)for(const root of host.children)if(root.name.startsWith('shaftLoad'))root.traverse(visit);
 }
};
function syncBenchQuality(mount=true){
 if(!tableMats)return;
 // Match direct-only diffuse irradiance to the studio reference without a PMREM.
 const hi=!!(quality&&studio);
 const gs=typeof window._evGetGraphicsState==='function'?window._evGetGraphicsState():null;
 const isNight=gs?.lighting==='night';
 const tier=gs?.qualityTier||(hi?'high':'low');
 const envScale=isNight?.36:gs?.lighting==='lab'?1.12:1.0;
 if(tableMats.steel){
  tableMats.steel.metalness=hi?.9:.06;
  tableMats.steel.roughness=hi?1.0:.68;
  tableMats.steel.envMapIntensity=(hi?1.0:.28)*envScale;
  if(hi)tableMats.steel.color.setHex(0xaaa9a7);
  else tableMats.steel.color.setRGB(.69,.68,.67);
  if('anisotropy' in tableMats.steel)tableMats.steel.anisotropy=(hi&&(tier==='high'||tier==='ultra'))?.55:0;
 }
 if(tableMats.wood){
  tableMats.wood.roughness=hi?1.0:1.05;
  tableMats.wood.envMapIntensity=(hi?.48:.24)*envScale;
  if(hi)tableMats.wood.color.setHex(0xffffff);
  else tableMats.wood.color.setRGB(2.45,2.45,2.42);
  if('clearcoat' in tableMats.wood)tableMats.wood.clearcoat=(hi&&(tier==='high'||tier==='ultra'))?.10:0;
 }
 if(tableMats.dark){
  tableMats.dark.roughness=1.0;
  tableMats.dark.envMapIntensity=(hi?.7:.24)*envScale;
  if(hi)tableMats.dark.color.setHex(0xffffff);
  else tableMats.dark.color.setRGB(3.04,3.08,3.17);
 }
 if(tableMats.esd){
  tableMats.esd.roughness=1.0;
  tableMats.esd.envMapIntensity=(hi?.44:.22)*envScale;
  if(hi)tableMats.esd.color.setHex(0xffffff);
  else tableMats.esd.color.setRGB(2.96,2.23,2.15);
 }
 if(tableMats.gray){
  tableMats.gray.color.setHex(0x93989e).multiplyScalar(hi?1:1.79);
  tableMats.gray.envMapIntensity=(hi?.42:.22)*envScale;
 }
 if(tableMat===tableMats.esd&&!esdDeco)buildEsdDeco();

 if(esdDeco){
  esdDeco.visible=(tableMat===tableMats.esd);
 }
 const curKind=(typeof EV_PREFS==='object'&&EV_PREFS&&EV_PREFS.workbench)||'gray';
 const rawProps=typeof EV_PREFS==='object'&&EV_PREFS?EV_PREFS.benchProps:'normal';
 const propsMode=rawProps===false?'none':rawProps===true?'normal':rawProps;
 if(mount&&typeof window._evSyncBenchProps==='function')window._evSyncBenchProps(curKind,hi,envScale,propsMode);
 window._evSyncPropShaders?.();
}
// Four fixed-size colour/relief pairs, at most 26 MiB of source pixels (6.5 MiB compact).
// Eviction still releases every GPU texture, material and associated prop group.
const benchSources=new Map();
function makeBenchMat(kind){
 if(!tableMats)tableMats={};
 if(tableMats[kind]){
  if(kind!=='gray'){benchOrder=benchOrder.filter(x=>x!==kind);benchOrder.push(kind)}
  return tableMats[kind];
 }
 // Keep VRAM bounded: cache default 'gray' + at most 2 custom workbench materials (LRU disposal).
 if(kind!=='gray'){
  benchOrder=benchOrder.filter(x=>x!==kind);
  while(benchOrder.length>=2){const old=benchOrder.shift();if(tableMat!==tableMats[old])disposeBenchMat(old)}
  benchOrder.push(kind);
 }
 const sc=compact?.5:1;
 const canvasFor=(w,h,buf)=>{
  const c=document.createElement('canvas');c.width=w;c.height=h;
  c.getContext('2d').putImageData(new ImageData(buf,w,h),0,0);
  return c;
 };
 const mkTex=(c,srgb,rx,ry)=>{
  const t=new T.CanvasTexture(c);t.flipY=false;
  if(srgb)t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
  t.anisotropy=Math.min(compact?4:8,renderer.capabilities.getMaxAnisotropy());
  t.needsUpdate=true;return t;
 };
 const maps=(rx,ry,paint)=>{
  let pair=benchSources.get(kind);
  if(!pair){pair=paint();benchSources.set(kind,pair)}
  return [mkTex(pair[0],true,rx,ry),mkTex(pair[1],false,rx,ry)];
 };
 // Precomputed 256x256 tileable noise LUT (zero modulo, zero imul per octave -> 4-5x faster Canvas PBR generation!)
 const lut=getBenchLut();
 const ih=(x,y)=>lut[((y&255)<<8)|(x&255)];
 const vn=(x,y,px,py)=>{
  const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi;
  const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  const x0=xi>=0&&xi<px?xi:((xi%px)+px)%px,x1=(x0+1===px?0:x0+1),y0=yi>=0&&yi<py?yi:((yi%py)+py)%py,y1=(y0+1===py?0:y0+1);
  const r0=(y0&255)<<8,r1=(y1&255)<<8,c0=x0&255,c1=x1&255;
  const a=lut[r0|c0],b=lut[r0|c1],c=lut[r1|c0],d=lut[r1|c1];
  return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
 };
 const fbm=(x,y,px,py)=>.54*vn(x,y,px,py)+.30*vn(x*2,y*2,px*2,py*2)+.16*vn(x*4,y*4,px*4,py*4);
 const cl=v=>v<0?0:v>255?255:v|0;
 const patchBench=(mat,key,fragBody,roughExtra='')=>{
  mat.customProgramCacheKey=()=>'bench_'+key;
  mat.onBeforeCompile=s=>{
   s.vertexShader='varying vec2 vBenchPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBenchPos=position.xy;');
   // The orthographic camera can cut through the plane at grazing angles.
   // Preserve true depth near the rig and compress only distant tiles into the clip volume.
   s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    gl_Position.z=clamp(gl_Position.z,-.999*gl_Position.w,.999*gl_Position.w);`);
   s.fragmentShader='varying vec2 vBenchPos;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+fragBody);
   if(roughExtra)s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+roughExtra);
  };
  return mat;
 };
 let mat;
 if(kind==='dark'){
  // Dark slate-grey laboratory top (solid phenolic): smooth matte sheet, fine pigment grain, light wear.
  const W=1024*sc|0,H=1024*sc|0,TILE=1200,rx=170/TILE,ry=170/TILE;
  const [cTex,bTex]=maps(rx,ry,()=>{
   const colBuf=new Uint8ClampedArray(W*H*4),mapBuf=new Uint8ClampedArray(W*H*4);
   for(let j=0;j<H;j++){
    const v=j/H;
    for(let i=0;i<W;i++){
     const u=i/W,cloud=fbm(u*4,v*4,4,4)-.5,grain=ih(i*17+3,j*31+7)-.5,fleck=ih(i*5+11,j*3+2);
     const val=cloud*5+grain*5+(fleck>.996?11:fleck<.004?-8:0),k=4*(i+j*W);
     colBuf[k]=cl(55+val);colBuf[k+1]=cl(59+val);colBuf[k+2]=cl(65+val);colBuf[k+3]=255;
     mapBuf[k]=cl(128+grain*30);mapBuf[k+1]=cl(166+cloud*30+grain*12);mapBuf[k+2]=0;mapBuf[k+3]=255;
    }
   }
   const cTex=canvasFor(W,H,colBuf),bTex=canvasFor(W,H,mapBuf);
   // Subtle micro-wear scuffs on matte slate (short, low contrast — never stray hairs).
   const c=cTex.getContext('2d');let n=0;const r=()=>ih(++n*29+3,n*17+101);
   c.strokeStyle='#7a8088';c.lineCap='round';
   for(let q=0;q<28;q++){
    const x=r()*W,y=r()*H,long=(6+r()*r()*28)*sc,ang=r()*6.3;c.lineWidth=.45*sc+.25;c.globalAlpha=.025+r()*.04;
    for(const ox of [-W,0,W])for(const oy of [-H,0,H]){c.beginPath();c.moveTo(x+ox,y+oy);c.lineTo(x+ox+Math.cos(ang)*long,y+oy+Math.sin(ang)*long);c.stroke()}
   }
   c.globalAlpha=1;
   return [cTex,bTex];
  });
  mat=patchBench(new T.MeshStandardMaterial({color:0xffffff,map:cTex,bumpMap:bTex,bumpScale:.22,roughness:1.0,roughnessMap:bTex,metalness:0,envMapIntensity:.62}),'dark',`
   vec2 offs=(vBenchPos-vec2(220.,-170.))/1750.;
   float grad=exp(-dot(offs,offs)*.95);
   diffuseColor.rgb*=.80+.28*grad;
  `);
 }else if(kind==='esd'){
  // Anti-static ESD elastomer mat (pure dielectric, metalness=0): exact effective roughness in G (0.78-0.92), rounded rubber perimeter over seamless concrete.
  const W=512*sc|0,H=512*sc|0,rx=170/190,ry=170/190;
  const [cTex,bTex]=maps(rx,ry,()=>{
   const colBuf=new Uint8ClampedArray(W*H*4),mapBuf=new Uint8ClampedArray(W*H*4);
   for(let j=0;j<H;j++){
    const v=j/H;
    for(let i=0;i<W;i++){
     const u=i/W;
     const p1=vn(u*68,v*68,68,68),p2=vn(u*136,v*136,136,136),m=fbm(u*6,v*6,6,6);
     const peb=.58*p1+.42*p2;
     const micro=(ih(i*13+5,j*29+11)-.5)*5;
     const tone=(m-.5)*13+(peb-.5)*14+micro;
     const k=4*(i+j*W);
     colBuf[k]=cl(38+tone*.68);colBuf[k+1]=cl(83+tone*.83);colBuf[k+2]=cl(92+tone*.87);colBuf[k+3]=255;
     const bump=128+(peb-.5)*184+micro*6;
     const rough=218-(peb-.5)*34;
     mapBuf[k]=cl(bump);mapBuf[k+1]=cl(rough);mapBuf[k+2]=0;mapBuf[k+3]=255;
    }
   }
   const cTex=canvasFor(W,H,colBuf),bTex=canvasFor(W,H,mapBuf);
   return [cTex,bTex];
  });
  mat=patchBench(new T.MeshStandardMaterial({color:0xffffff,map:cTex,bumpMap:bTex,bumpScale:.36,roughness:1.0,roughnessMap:bTex,metalness:0,envMapIntensity:.44}),'esd',`
   // Coverage is proportional to the ink width in screen pixels. Fade each axis
   // independently as it approaches the sampling limit at a grazing camera angle.
   vec2 pos=vBenchPos-vec2(570.,-400.);
   vec2 fw=max(fwidth(pos),vec2(.035));
   vec2 d100=abs(fract(pos/100.+.5)-.5)*100.;
   vec2 d20=abs(fract(pos/20.+.5)-.5)*20.;
   vec2 major=clamp((vec2(.49)+.5*fw-d100)/fw,0.,1.)*min(vec2(1.),1.1/fw);
   vec2 minor=clamp((vec2(.23)+.5*fw-d20)/fw,0.,1.)*min(vec2(1.),.58/fw);
   major*=1.-smoothstep(vec2(5.),vec2(16.),fw);
   minor*=1.-smoothstep(vec2(1.4),vec2(4.5),fw);
   float radius=length(pos*vec2(.00062,.00076));
   // Rounded rectangle, 22 mm corner radius. Keep ink clear of the bevel.
   vec2 edgeQ=abs(pos)-vec2(1098.,898.);
   float edgeD=length(max(edgeQ,vec2(0.)))+min(max(edgeQ.x,edgeQ.y),0.)-22.;
   float aa=max(.04,.55*fwidth(edgeD));
   float matMask=1.-smoothstep(-aa,aa,edgeD);
   float rim=1.-smoothstep(-2.5-aa,-2.5+aa,edgeD);
   float fade=(1.-smoothstep(-18.,-12.,edgeD))*(1.-.32*smoothstep(.66,1.4,radius));
   float grid=max(max(major.x,major.y)*.26,max(minor.x,minor.y)*.115);
   vec2 p=vBenchPos*.001;
   float tint=.96+.054*exp(-radius*radius)+.012*sin(3.3*p.x+1.7*p.y)*cos(2.5*p.y-.7*p.x);
   float directOnly=step(1.01,diffuse.g);
   vec3 ink=vec3(.56,.78,.70)*mix(1.,1.86,directOnly);
   vec3 rubber=mix(diffuseColor.rgb*tint,ink,grid*fade);
   float glint=1.-smoothstep(.0,.74+aa,abs(edgeD+2.35));
   rubber*=.46+.54*rim+.23*glint;

   // Read a tileable noise field at unrelated orientations and scales. A low
   // frequency domain warp gives the cement fines their soft trowelled streaks.
   vec2 cp=mat2(.84,.54,-.54,.84)*p;
   float cloud=texture2D(bumpMap,cp*.074).r-.5;
   vec2 sweep=vec2(cp.x,cp.y+.018*cloud+.048*sin(cp.x*2.3+cp.y));
   float fines=texture2D(bumpMap,sweep*vec2(.17,.76)).r-.5;
   float chips=texture2D(bumpMap,mat2(.43,-1.16,1.16,.43)*p).r-.5;
   float grit=texture2D(bumpMap,mat2(6.1,2.7,-2.7,6.1)*p).r-.5;
   float tone=1.+.36*cloud+.19*fines+.25*chips+.36*grit;
   float gap=max(0.,edgeD);
   float contact=1.-.40*exp(-gap/2.8)-.21*exp(-gap/10.);
   vec3 concrete=vec3(.172,.174,.173)*mix(1.,2.13,directOnly)*tone*contact;
   diffuseColor.rgb=mix(concrete,rubber,matMask);
  `,`
   float cementRough=clamp(.855+.12*chips+.16*grit-.075*fines,.78,.92);
   roughnessFactor=mix(cementRough,clamp(roughnessFactor-.07*grid*fade-.11*glint,.69,.94),matMask);
  `);
  buildEsdDeco();
 }else if(kind==='wood'){
  // Matte tung-oiled beech/birch industrial butcher-block workbench top (52 mm narrow edge-glued staves,
  // straight fine-grain fiber & crisp micro-pores — authentic shop workbench, never repeating floor knots).
  const W=2048*sc|0,H=512*sc|0,rx=170/1400,ry=170/180;
  const [cTex,bTex]=maps(rx,ry,()=>{
   const colBuf=new Uint8ClampedArray(W*H*4),mapBuf=new Uint8ClampedArray(W*H*4);
   const TWO_PI=Math.PI*2,pith=new Float32Array(W),sway=new Float32Array(W);
   for(let i=0;i<W;i++){
    const u=(i+.5)/W;
    // Gentle straight-to-rift grain drift (no bullseye knots or loud floorboard cathedrals).
    pith[i]=72+14*Math.sin(u*TWO_PI+.6)+6*Math.sin(u*2*TWO_PI+1.9)+3.5*(vn(u*7,2.5,7,8)-.5);
    sway[i]=3.2*Math.sin(u*TWO_PI+2.1)+4.2*(vn(u*5,1.5,5,8)-.5);
   }
   for(let j=0;j<H;j++){
    const v=(j+.5)/H,y0=(v-.5)*180;
    for(let i=0;i<W;i++){
     const u=(i+.5)/W;
     const edge=Math.min(1,(90-Math.abs(y0))/16);
     const y=y0+edge*sway[i];
     const warp=(vn(u*12,v*6,12,6)-.5)*3.0+(vn(u*36,v*18,36,18)-.5)*1.1;
     const rings=(Math.sqrt(y*y+pith[i]*pith[i])+warp)/3.8;
     const n=Math.floor(rings),f=rings-n,year=ih(n*7+3,11);
     const late=Math.min(1,Math.max(0,(f-.34)/.56)),end=Math.min(1,(1-f)/.08);
     const ring=late*late*(3-2*late)*end*(.38+.58*year);
     const early=Math.max(0,1-Math.abs(f-.15)/.25);
     // Crisp fine beech/birch pores and tight wood fibers.
     const dash=vn(u*220,v*310,220,310),dash2=vn(u*130+17,v*210,130,210);
     const pore=Math.min(1,Math.max(0,dash-.70)*4.8)*(.25+.75*early)+Math.min(1,Math.max(0,dash2-.82)*5.2)*.28;
     const fiber=vn(u*96,v*320,96,320)-.5,cloud=fbm(u*6,v*3,6,3)-.5;
     // Subtle beech fleck rays.
     const ray=Math.max(0,vn(u*120+5,v*88,120,88)-.84)*4.2*(1-early*.5);
     const lum=6-ring*21-pore*15+fiber*11+cloud*13-ray*7;
     const k=4*(i+j*W);
     colBuf[k]=cl(162+lum);colBuf[k+1]=cl(128+lum*.89);colBuf[k+2]=cl(94+lum*.76);colBuf[k+3]=255;
     mapBuf[k]=cl(142+ring*14+fiber*24-pore*64);
     mapBuf[k+1]=cl(182-ring*12+pore*42-fiber*10+cloud*12);
     mapBuf[k+2]=0;mapBuf[k+3]=255;
    }
   }
   return [canvasFor(W,H,colBuf),canvasFor(W,H,mapBuf)];
  });
  mat=patchBench(new T.MeshPhysicalMaterial({color:0xffffff,map:cTex,bumpMap:bTex,bumpScale:.13,roughness:1.0,roughnessMap:bTex,metalness:0,clearcoat:.10,clearcoatRoughness:.58,envMapIntensity:.48}),'wood',`
   vec2 pos=vBenchPos,px=dFdx(pos),py=dFdy(pos),fw=max(abs(px)+abs(py),vec2(.02));
   // 52 mm narrow industrial butcher-block staves, finger-jointed at staggered 920 mm lengths.
   float row=floor(pos.y/52.);
   float along=pos.x+920.*woodHash(vec2(row,3.));
   float stave=floor(along/920.);
   vec2 id=vec2(row,stave);
   vec2 cell=vec2(along-stave*920.,pos.y-row*52.);
   vec3 rnd=vec3(woodHash(id+7.1),woodHash(id+19.7),woodHash(id+31.3));
   vec2 turn=vec2(rnd.x<.5?-1.:1.,rnd.y<.5?-1.:1.);
   vec2 k=turn/vec2(1400.,180.);
   woodUv=cell*k+vec2(rnd.z,fract(rnd.x*7.3+rnd.y*3.1));
   woodDx=px*k;woodDy=py*k;
   vec3 oak=textureGrad(map,woodUv,woodDx,woodDy).rgb;
   float fine=textureGrad(bumpMap,woodUv*WOOD_FINE+.37,woodDx*WOOD_FINE,woodDy*WOOD_FINE).r-.56;
   oak*=1.+.62*fine;
   // Subtle natural stave-to-stave warmth variation of real laminated butcher-block.
   oak*=(.93+.14*rnd.z)*mix(vec3(1.025,1.005,.97),vec3(.975,.995,1.03),rnd.y);
   // Crisp hairline laminated glue seams (never heavy dark floorboard bevels).
   vec2 gap=min(cell,vec2(920.,52.)-cell);
   vec2 line=clamp((vec2(.16)+.5*fw-gap)/fw,0.,1.)*min(vec2(1.),vec2(.34)/fw+.10);
   float joint=max(line.x,line.y);
   float eased=exp(-min(gap.x,gap.y)*2.4)*(1.-smoothstep(.5,2.,max(fw.x,fw.y)));
   oak*=(1.-.34*joint)*(1.-.05*eased);
   // Very subtle shop wear micro-scuff, sparse & matte.
   vec2 sc0=floor(pos/360.),sp=pos-(sc0+.5)*360.;
   float sa=6.283*woodHash(sc0+3.3),sl=10.+34.*woodHash(sc0+8.9);
   vec2 sd=vec2(cos(sa),sin(sa));
   sp-=(vec2(woodHash(sc0+1.7),woodHash(sc0+5.1))-.5)*170.;
   float st=clamp(dot(sp,sd),-sl,sl),sw=max(fw.x,fw.y);
   float scratch=clamp((.06+.5*sw-length(sp-sd*st))/sw,0.,1.)*min(1.,.14/sw)*(1.-abs(st)/sl)*step(.68,woodHash(sc0+12.4));
   oak=mix(oak,oak*1.12+.008,scratch*.42);
   vec2 offs=(pos-vec2(220.,-170.))/1780.;
   float grad=exp(-dot(offs,offs)*.92);
   diffuseColor.rgb=diffuse*oak*(.84+.20*grad);
  `,`
   float satin=texture2D(bumpMap,mat2(.8,.6,-.6,.8)*pos*vec2(.0011,.0013)).g-.55;
   roughnessFactor=clamp(roughness*textureGrad(roughnessMap,woodUv,woodDx,woodDy).g+(rnd.x-.5)*.04+.16*satin-.08*fine+.14*joint+.10*scratch,.58,.96);
  `);
  const compile=mat.onBeforeCompile;
  mat.onBeforeCompile=s=>{
   compile(s);
   s.fragmentShader=`
    #define WOOD_FINE vec2(5.3,6.1)
    vec2 woodUv,woodDx,woodDy;
    float woodHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   `+s.fragmentShader.replace('#include <bumpmap_pars_fragment>',T.ShaderChunk.bumpmap_pars_fragment.replace(/vec2 dHdxy_fwd\(\) \{[\s\S]*?\n\t\}/,`
    float woodHeight(vec2 uv){return textureGrad(bumpMap,uv,woodDx,woodDy).x+.45*textureGrad(bumpMap,uv*WOOD_FINE+.37,woodDx*WOOD_FINE,woodDy*WOOD_FINE).x;}
    vec2 dHdxy_fwd(){
     float h=woodHeight(woodUv);
     return bumpScale*vec2(woodHeight(woodUv+woodDx)-h,woodHeight(woodUv+woodDy)-h);
    }`));
  };
 }else if(kind==='steel'){
  // Stainless benchtop, one seamless sheet: hairline #4 brushing, years of fine scratches and wipe marks, soft room reflections.
  const W=1024*sc|0,H=1024*sc|0,TILE=1200,rx=170/TILE,ry=170/TILE;
  const [cTex,bTex]=maps(rx,ry,()=>{
   const colBuf=new Uint8ClampedArray(W*H*4),mapBuf=new Uint8ClampedArray(W*H*4);
   for(let j=0;j<H;j++){
    const line=(ih(j,7)-.5)*.6+(ih(j>>1,31)-.5)*.4,v=j/H,rowOff=j*W;
    for(let i=0;i<W;i++){
     const u=i/W;
     const run=vn(u*10,j,10,256)-.5,cloud=fbm(u*4,v*4,4,4)-.5,dust=ih(i*11,j*23)-.5;
     const hair=line*.55+run*.75;
     const val=hair*9+cloud*7+dust*3,k=4*(i+rowOff);
     colBuf[k]=cl(166+val);colBuf[k+1]=cl(165+val);colBuf[k+2]=cl(163+val);colBuf[k+3]=255;
     mapBuf[k]=cl(128+hair*52+dust*10);mapBuf[k+1]=cl(92-hair*20+cloud*34);mapBuf[k+2]=0;mapBuf[k+3]=255;
    }
   }
   const cTex=canvasFor(W,H,colBuf),bTex=canvasFor(W,H,mapBuf);
   // Fine directional #4 stainless brushing micro-marks (restrained opacity so they never look like stray hairs).
   const scuff=(tex,pale,dark)=>{
    const c=tex.getContext('2d');c.lineCap='round';
    let n=0;const r=()=>ih(++n*29+3,n*17+101);
    for(let s=0;s<140;s++){
     const x=r()*W,y=r()*H,arc=s%16===0,long=(arc?14+r()*28:8+r()*r()*75)*sc;
     const ang=arc?r()*6.3:(r()-.5)*.16;
     c.strokeStyle=r()<.62?pale:dark;c.lineWidth=(.35+r()*r()*.65)*sc+.22;c.globalAlpha=.045+r()*r()*.11;
     for(const ox of [-W,0,W])for(const oy of [-H,0,H]){
      c.beginPath();
      if(arc)c.arc(x+ox,y+oy,long,ang,ang+.35+long*.003);
      else{c.moveTo(x+ox,y+oy);c.lineTo(x+ox+Math.cos(ang)*long,y+oy+Math.sin(ang)*long)}
      c.stroke();
     }
    }
    c.globalAlpha=1;
   };
   scuff(cTex,'#d6d5d2','#77777a');scuff(bTex,'rgb(150,150,0)','rgb(100,55,0)');
   return [cTex,bTex];
  });
  mat=patchBench(new T.MeshPhysicalMaterial({color:0xaaa9a7,map:cTex,bumpMap:bTex,bumpScale:.16,roughness:1.0,roughnessMap:bTex,metalness:.9,anisotropy:.55,anisotropyRotation:0,envMapIntensity:1.0}),'steel',`
   // Long soft reflections of the overhead strip lights lie across the sheet.
   vec2 p=vBenchPos;
   float bend=sin(p.x*.0021+1.3)*55.+sin(p.x*.0057)*18.;
   float t=p.y+p.x*.22+bend;
   float glow=exp(-(((t-330.)/230.)*((t-330.)/230.)))*.22+exp(-(((t+900.)/330.)*((t+900.)/330.)))*.20+exp(-(((t+1900.)/240.)*((t+1900.)/240.)))*.14;
   float shade=exp(-(((t+330.)/380.)*((t+330.)/380.)))*.05+exp(-(((t+1450.)/300.)*((t+1450.)/300.)))*.04;
   vec2 offs=(p-vec2(220.,-170.))/2100.;
   diffuseColor.rgb*=.80+.14*exp(-dot(offs,offs))+glow-shade;
  `);
 }else{
  // Studio Gray (Default): matte pigmented studio dielectric with subtle Fresnel & restrained radial falloff so real Lighting/Key Angle changes shine.
  mat=patchBench(new T.MeshStandardMaterial({color:0x93989e,roughness:.92,metalness:0,roughnessMap:satin,envMapIntensity:.42}),'gray',`
   vec2 offs=(vBenchPos-vec2(220.,-170.))/1700.;
   float grad=exp(-dot(offs,offs)*.98);
   diffuseColor.rgb*=.78+.28*grad+.028*(texture2D(roughnessMap,vRoughnessMapUv).g-.75);
  `);
 }
 tableMats[kind]=mat;
 return mat;
}
function table(){
 const g=new T.PlaneGeometry(64000,64000,64,64);surfaceUV(g,170,170);
 tableMats={};
 const initKind=(typeof EV_PREFS==='object'&&EV_PREFS&&EV_PREFS.workbench)||'gray';
 tableMat=makeBenchMat(initKind);
 tableFloor=new T.Mesh(g,tableMat);tableFloor.position.z=-12.25;tableFloor.receiveShadow=true;
 // Draw the opaque floor after equipment so early depth tests reject covered pixels.
 tableFloor.renderOrder=1;scene.add(tableFloor);
 if(typeof window._evSyncWorkbench==='function')window._evSyncWorkbench();
}
const TUNE={
 'box.case':{r:.96,e:.4},'thread.steel':{r:.47,m:.88,e:1.18},
 grommet:{r:.96,e:.38},carbon:{r:.78,e:.47},nylon:{r:.71,e:.52},
 ink:{r:.79,e:.39},white:{r:.77,e:.47},
 decal:{c:0xEEEDE6,r:.74,e:.43},pvcRail:{c:0xD2D6DA,r:.58,e:.54},
 'diecast.al':{c:0xA7ADB0,r:.63,m:.72,e:1.08},
 'brushed.al':{c:0xBEC5CA,r:.47,m:.83,e:1.21},'anodized.al':{c:0x4D5056,r:.34,m:.93,e:1.3},
 'extruded.al':{c:0xBEC5CA,r:.47,m:.83,e:1.21},
 'turned.steel':{c:0xBBC3C9,r:.33,m:.91,e:1.23},
 'saddle.steel':{c:0x929CA4,r:.49,m:.79,e:1.06},
 'zinc.steel':{c:0xC2CBD4,r:.32,m:.92,e:1.36},
 'nut.brass':{c:0xE6BA70,m:.91,r:.39,e:1.31},'washer.brass':{c:0xDCAB5F,m:.92,r:.44,e:1.28},
 paintFe:{r:.59,m:.12,e:.63},tread:{r:.96,e:.36},phenolic:{r:.57,e:.56},mouldMC:{r:.72,e:.53},
 'cable.red':{c:0xAE2118},'silicone.red':{c:0xAE2118},'cable.yellow':{c:0xD4A51E},'silicone.yellow':{c:0xD4A51E},
 cable:{e:.68},silicone:{e:.68},vinyl:{e:.68},'vinyl.red':{c:0xAF1B24},
 case:{c:0x9BA0A4,r:.82,e:.44},duct:{c:0xC6CACD,r:.66,e:.52},
 glass:{c:0xE6EFF6,r:.09,e:1.65},black:{c:0x16181C,r:.68,e:.48},
 ruby:{c:0x82131B,r:.24,e:.45},jade:{c:0x07583D,r:.24,e:.45},honey:{c:0xA99025,r:.24,e:.45},
 lug:{c:0xC8D0D8,r:.31,m:.92,e:1.32},steel:{c:0xC5CDD4,r:.32,m:.93,e:1.54},
 boot:{r:.94,e:.44},'shrink.black':{c:0x131518,r:.88,e:.42},'shrink.yellow':{c:0xE0B618,r:.84,e:.46},
 'bullet.red':{c:0xB8201E,r:.80,e:.44},ice:{c:0x4FA4D4,r:.48,e:.52},
 slate:{c:0x42474E,r:.74,e:.5},al:{c:0xCCD1D6,m:.92,r:.40,e:1.48},
 copper:{c:0xDA8958,m:.95,r:.37,e:1.28},brass:{c:0xE6B662,m:.96,r:.31,e:1.38},gold:{c:0xEAB035,m:0,r:.735,e:.32}
};
function finishMaterial(geometry,name,col,metal,glass,button){
 const isKelly=name.endsWith('.kelly'),rawName=isKelly?name.slice(0,-6):name;
 const isKellyLead=isKelly&&rawName.startsWith('silicone.'),isKellyIo=isKelly&&rawName==='ink';
 name=rawName;
 const isGold=name==='gold';
 if(isGold||name==='decal')metal=false;
 const isBoxCase=name==='case'||name==='box.case';
 const isZinc=metal&&(name==='zinc.steel'||name==='saddle.steel'||name==='lug');
 const lens=['jade','honey','ruby'].includes(name),gloss=['tape','film','pvc','blue','yellow','green','red','orange'].includes(name);
 const wood=name==='ply'||name==='veneer',baseColor=wood?new T.Color(name==='ply'?0xffffff:0xd3b698):new T.Color(...col);
 const baseKey=name.split('.')[0];
 const skin={silicone:[.66,0,0],cable:[.46,0,0],shrink:[.88,0,0],vinyl:[.35,.46,.21],bullet:[.80,0,0]}[baseKey];
 const molded=['decal','pvcRail','paintFe','phenolic','tread','mouldMC','case','box.case','duct','carbon','slate','black','nylon','boot','grommet','gold','white','ink','hy_cast','ice'].includes(name);
 const jacket=!!skin,polymer=molded||jacket||name==='ceramic';
 const turned=name==='turned.steel',plated=name.endsWith('brass')||name==='lug'||name==='steel'||name==='copper';
 const relief=wood?grainBump:name==='brushed.al'||turned?hairline:isZinc?zinc:name==='diecast.al'?castGrain:plated?stamp:metal?brushed:
  (isKellyLead||isKellyIo)?kellyBraid:name==='box.case'?boxGrain:baseKey==='shrink'?ribs:baseKey==='cable'||baseKey==='vinyl'||name==='decal'?satin:polymer?pebble:null;
 if(wood){
  // Run the veneer along the long axis and reserve all 512 rows for the width.
  const p=geometry.attributes.position,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
   uv[i*2]=(.5*p.getZ(i)-p.getY(i)+12)/1240;
   uv[i*2+1]=(p.getX(i)+.63*p.getZ(i)+10)/405
  }
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
 }
 else if(turned){
  // Axial pitch on the shaft (Y) and upright hardware (Z).
  const p=geometry.attributes.position,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   uv[i*2]=(x>515&&x<579&&y<-995?y:z)/72;
   uv[i*2+1]=(x+.37*y+.6*z)/46
  }
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
 }else if(isKellyLead)tubeUV(geometry,10.8);else if(isKellyIo)surfaceUV(geometry,13,13);
 else if(relief===hairline)hairUV(geometry,72,150);else if(relief===brushed)surfaceUV(geometry,36,86);
 else if(relief){
  const scale=name==='box.case'?26:isBoxCase?25:baseKey==='bullet'?11:isZinc?13:plated?10:jacket?16:name==='paintFe'?33:21;
  surfaceUV(geometry,scale,scale)
 }
 const opts={color:baseColor,flatShading:false,metalness:metal?(name==="al"?.9:name==='bezel'?.91:.93):0,roughness:skin?skin[0]:glass?.07:metal?(name==='al'?.44:name==='bezel'?.4:.30):lens?.18:gloss?.35:name==='boot'?.67:wood?.82:.61,
  roughnessMap:relief,bumpMap:relief,
  bumpScale:wood?.32:isZinc?.026:plated?.019:turned?.045:name==='brushed.al'?.065:name==='diecast.al'?.058:metal?.029:
   isKellyLead?.24:isKellyIo?.42:name==='box.case'?.17:isBoxCase?.19:name==='paintFe'?.15:name==='tread'||name==='grommet'?.13:baseKey==='bullet'?.11:
   jacket?(baseKey==='vinyl'?.006:baseKey==='cable'?.012:.046):name==='decal'?.012:.08,
  transparent:glass,opacity:glass?.22:1,depthWrite:!glass,side:glass?T.DoubleSide:T.FrontSide,map:wood?grain:null,envMapIntensity:name==='bezel'?1.4:metal?1.48:glass?1.58:wood?.38:jacket?.83:.64};
 // Look tuning against the build photos (review_astra/quality_plan_1222.md): sRGB colour, roughness, metalness, env, clearcoat.
 for(const tune of [TUNE[baseKey],baseKey!==name?TUNE[name]:null]){
  if(!tune)continue;
  if(tune.c!=null)opts.color=new T.Color(tune.c);
  for(const [k,v] of [['r','roughness'],['m','metalness'],['e','envMapIntensity']])if(tune[k]!=null)opts[v]=tune[k]
 }
 if(isKellyLead){opts.roughness=.50;opts.envMapIntensity=.88}
 else if(isKellyIo){opts.color=new T.Color(0x14161a);opts.roughness=.40;opts.envMapIntensity=.94}
 const coat=isKellyLead?.40:isKellyIo?.50:skin?skin[1]:lens?.47:0;
 const coatR=isKellyLead?.30:isKellyIo?.24:skin?skin[2]:lens?.18:.04;
 const anisoAl=metal&&(name==='al'||name==='brushed.al');
 const hi=(coat>0||anisoAl)?new T.MeshPhysicalMaterial({...opts,...(coat>0?{clearcoat:coat,clearcoatRoughness:coatR}:{}),...(anisoAl?{anisotropy:.48,anisotropyRotation:0}:{})}):new T.MeshStandardMaterial(opts);
 if(anisoAl)hi.userData.anisoMetal=true;
 if(glass)hi.forceSinglePass=true;
 if(metal||polymer){
  // Three caches by callback source, which cannot distinguish closure values.
  hi.customProgramCacheKey=()=>isZinc?'plate':relief===hairline?'hairline':metal?'brushed':isKellyLead?'kelly.braid':isKellyIo?'kelly.io':name==='box.case'?'abs.grain':isBoxCase?'abs':'polymer';
  hi.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',metal?`
  #include <color_fragment>
  #ifdef USE_ROUGHNESSMAP
  float hl=texture2D(roughnessMap,vRoughnessMapUv).g;
  diffuseColor.rgb*=${isZinc?'.88+.22*hl':relief===hairline?'.52+.62*hl':'.92+.14*hl'};
  #endif
  `:(isKellyLead||isKellyIo)?`
  #include <color_fragment>
  #ifdef USE_BUMPMAP
  float br=texture2D(bumpMap,vBumpMapUv).r;
  diffuseColor.rgb*=${isKellyIo?'.84+.28*br':'.93+.12*br'};
  #endif
  `:name==='box.case'?`
  #include <color_fragment>
  #ifdef USE_ROUGHNESSMAP
  vec3 grain=texture2D(roughnessMap,vRoughnessMapUv).rgb;
  diffuseColor.rgb*=.945+.03*grain.r+.08*grain.b;
  #endif
  `:isBoxCase?`
  #include <color_fragment>
  #ifdef USE_ROUGHNESSMAP
  float pg=texture2D(roughnessMap,vRoughnessMapUv).g;
  diffuseColor.rgb*=.88+.16*pg;
  #endif
  `:'#include <color_fragment>').replace('#include <roughnessmap_fragment>',`
  #include <roughnessmap_fragment>
  // Integrate subpixel highlights on curved wire insulation and fasteners.
  float variance=max(dot(dFdx(vViewPosition),dFdx(vViewPosition)),dot(dFdy(vViewPosition),dFdy(vViewPosition)));
  roughnessFactor=mix(roughnessFactor,max(roughnessFactor,${metal?'.40':'.47'}),smoothstep(${metal?'.25,4.8':'.18,4.'},variance));
  `).replace('#include <lights_physical_fragment>',`
  #include <lights_physical_fragment>
  #ifdef USE_CLEARCOAT
  material.clearcoatRoughness=mix(material.clearcoatRoughness,max(material.clearcoatRoughness,.45),smoothstep(.18,4.,variance));
  #endif
  `)}
 }
 if(glass)hi.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
 // Crystal-clear injection-molded polycarbonate (IOR ~1.585): near-transparent straight through flat tops
 // so dark bases/brass/fuses stay rich & sharp, with crisp refractive Fresnel edges & specular studio glints.
 float ndv=clamp(abs(normal.z),0.,1.);
 float fres=pow(1.-ndv,3.05);
 float edge=smoothstep(.26,.78,1.-ndv);
 vec3 spec=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
 float glint=smoothstep(.04,.38,max(spec.r,max(spec.g,spec.b)));
 outgoingLight=vec3(.20,.24,.28)+min(spec,vec3(1.30))*.94+vec3(.62,.68,.74)*fres+vec3(.22,.26,.30)*edge;
 diffuseColor.a=clamp(opacity/.22,0.,1.)*min(.56,.050+.31*fres+.14*edge+.24*glint);
 #include <opaque_fragment>` )};
 // Pushbutton faces are moulded matte plastic (fine spark-eroded texture), not glossy.
 if(button){hi.roughness=.74;hi.roughnessMap=hi.bumpMap=pebble;hi.bumpScale=.055;hi.envMapIntensity=.42}
 if(lens||button){
  geometry.computeBoundingBox();let b=geometry.boundingBox,ctr=b.getCenter(V()),rad=b.getSize(V()).x*.5;
  const p=geometry.attributes.position,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){uv[2*i]=(p.getX(i)-ctr.x)/rad;uv[2*i+1]=(p.getY(i)-ctr.y)/rad}
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
  hi.defines.USE_UV='';
  hi.onBeforeCompile=s=>{
   if(button){
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     vec2 xy=vUv;
     float edge=smoothstep(.84,1.,length(xy));
     vec3 slope=mat3(viewMatrix)*vec3(xy,0.);
     normal=normalize(normal+slope*(.05+.45*edge)*max(0.,dot(normal,mat3(viewMatrix)*vec3(0.,0.,1.))));
    `).replace('#include <emissivemap_fragment>',`
     diffuseColor.rgb*=.91-.39*edge;
    `)
   }else{
    s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
     float dist=length(vUv);
     float rings=.94+.06*sin(85.*dist)*(1.-smoothstep(.02,.095,fwidth(dist)));
     diffuseColor.rgb*=rings*(1.-.28*smoothstep(.65,1.,dist));
     totalEmissiveRadiance*=rings*(.31+2.15*exp(-3.1*dist*dist));
    `)
   }
  }
 }
 const lo=new T.MeshPhongMaterial({color:opts.color,flatShading:false,specular:metal?0x989898:glass?0xffffff:skin?0x303034:0x1a1b1d,shininess:metal?50:glass?72:button?9:29,map:wood?grain:null,transparent:glass,opacity:glass?.20:1,depthWrite:!glass,side:glass?T.DoubleSide:T.FrontSide});
 lo.emissive=hi.emissive;return [hi,lo]
}
