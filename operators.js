// Procedural KOINO operators: KPB30M/KPB25M pushbutton, KSL30S2/KSL25S2 selector, KPL30/KPL25 lamp,
// 30 mm dome lamp (C6).
// Local frame of one operator: origin on the panel front face at the hole centre,
// x (u) right, y (v) up, z (w) out of the panel. Units mm.
(function(root){
'use strict';
const OPERATOR_SERIES=30;

// Front-of-panel dimensions differ by series; the parts behind the panel are shared (29.5 x 37 body).
const DIMS={
 30:{ring:17.5,cone0:16.75,cone1:15.55,front:15.2,bore:12.7,bezel:10,knurl:[.8,4.2],teeth:128,flange:18.5,
  cap:12.15,capFace:11.5,
  disk:12.55,leverL:23.7,leverW:8.8,waist:7.6,leverTop:23.6,mark:[4.6,10.4,1.1],
  lens:12.5,lensCyl:.6,hole:30},
 25:{ring:15,cone0:14.25,cone1:13.2,front:12.85,bore:10.7,bezel:8.6,knurl:[.7,3.6],teeth:112,flange:16,
  cap:10.15,capFace:9.6,
  disk:10.65,leverL:20.7,leverW:9.2,waist:8.2,leverTop:20.9,mark:[3.6,7.9,.95],
  lens:10.5,lensCyl:1.5,hole:25}
};
const DIMS_SELECTOR25={bezel:8.5};
const BACK={stack:6,body:13.5,selectorBody:17.5,block:21.6,lampBlock:18.3,width:29.5,height:37};
const SCREW={u:8.7,v:14.6,tilt:20*Math.PI/180,fromEnd:11,head:7,k:2.7};
// z of the moving group origin, measured from the panel front face (physics.js writes start.position.z=60-stroke).
const PIVOT={pushbutton:15,selector:25,lamp:15};
const LIGHT_REST=Math.PI/4; // HEAD/REAR lever, 45-45: OFF up-left, ON (physics -pi/2) up-right

const dimsFor=(series,kind)=>series===25&&kind==='selector'?Object.assign({},DIMS[25],DIMS_SELECTOR25):DIMS[series];

// The three C6 lamps are 30 mm dome lamps. No outline drawing was available:
// envelope from the CR-3010 catalogue table (similar product), castellated nut from the user's photo (estimate).
const CRP30_TAGS=['Lbrake','Llamp','LrevLight'];
const CRP={lug:18.5,core:17.45,lugs:18,lugWidth:13.5,lugTop:5.6,front:15.75,bore:14.25,bezel:12.5,lensBase:12.5,dome:11.6,tip:27,
 flange:18.25,stack:7.5,body:22.5,width:36,height:34,hole:30.5,screwU:10,screwV:9,screwTop:-28};
const modelOf=a=>a.model||(a.kind!=='lamp'?(a.kind==='selector'?'KSL':'KPB'):CRP30_TAGS.includes(a.tag)?'CRP-30':'KPL');

// Scene coordinates of an anchor. Anchor coordinates are x right, y DOWN, z out.
function anchorWorld(a){return [a.hole[0],-a.hole[1],a.hole[2]]}

// [id, contact, side u (-1 left), side v (+1 upper block)]. Numbering follows the existing box wiring.
function contactsOf(a){
 if(a.kind==='lamp')return [['X2','LAMP (-)',-1,1],['X1','LAMP (+)',1,1]];
 const lower=a.tag==='turn'?['23','24','NO']:['21','22','NC'];
 return [['13','NO',-1,1],['14','NO',1,1],[lower[0],lower[2],-1,-1],[lower[1],lower[2],1,-1]]
}
const POSITIONS={light:{13:'ON (physics rotation.z=-1.571)',21:'OFF (rotation.z=0)'},turn:{13:'LEFT (rotation.z=+0.785)',23:'RIGHT (rotation.z=-0.785)'}};

// Terminal screw positions (no THREE needed). local = [u,v,w] from the hole on the panel face.
function operatorTerminals(anchor){
 const kind=anchor.kind,bodyLen=kind==='selector'?BACK.selectorBody:BACK.body,blockLen=kind==='lamp'?BACK.lampBlock:BACK.block;
 const w=-(BACK.stack+bodyLen+blockLen)+SCREW.fromEnd;
 const list=contactsOf(anchor);
 const world=anchorWorld(anchor),round=a=>a.map(x=>+x.toFixed(2));
 return list.map(([id,contact,su,sv])=>{
  const closed=POSITIONS[anchor.tag]?.[contact==='NO'||contact==='NC'?(+id%2?id:String(+id-1)):id];
  const crp=modelOf(anchor)==='CRP-30';
  const local=crp?[su*CRP.screwU,CRP.screwV,CRP.screwTop]:[su*SCREW.u,sv*SCREW.v,w],p=[world[0]+local[0],world[1]+local[1],world[2]+local[2]];
  // Screw head faces the back of the box, tilted outwards: the screwdriver comes along this vector.
  const n=crp?[0,0,-1]:[0,sv*Math.sin(SCREW.tilt),-Math.cos(SCREW.tilt)];
  // centre = top of the pan head; seat = underside of the head; clampFace = where a fork lug is pinched.
  const along=d=>round([p[0],p[1]-n[1]*d,p[2]-n[2]*d]);
  return Object.assign({id,contact},closed&&{closedAt:closed},{local:round(local),centre:round(p),seat:along(SCREW.k),clampFace:along(SCREW.k+.65),axis:round(n),
   anchorCoords:round([p[0],-p[1],p[2]]),screw:'M3.5 ISO 7045 PH2'})
 })
}

function createOperatorLibrary(T,opts={}){
 const series=opts.series||OPERATOR_SERIES;

 // ---------- geometry helpers ----------
 function crease(g,deg=38){
  g=g.index?g.toNonIndexed():g;
  const p=g.attributes.position,cos=Math.cos(deg*Math.PI/180),face=[],at=new Map(),nor=new Float32Array(p.count*3);
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),key=i=>Math.round(p.getX(i)*500)+','+Math.round(p.getY(i)*500)+','+Math.round(p.getZ(i)*500);
  for(let t=0;t<p.count/3;t++){
   a.fromBufferAttribute(p,3*t);b.fromBufferAttribute(p,3*t+1);c.fromBufferAttribute(p,3*t+2);
   const n=c.sub(b).cross(a.sub(b)),area=n.length();face.push([n.clone().normalize(),n.clone(),area]);
   for(let k=0;k<3;k++){const s=key(3*t+k);(at.get(s)||at.set(s,[]).get(s)).push(t)}
  }
  for(let i=0;i<p.count;i++){
   const own=face[i/3|0][0],sum=new T.Vector3();
   for(const t of at.get(key(i)))if(face[t][0].dot(own)>=cos)sum.add(face[t][1]);
   sum.normalize();nor.set([sum.x,sum.y,sum.z],3*i)
  }
  g.setAttribute('normal',new T.BufferAttribute(nor,3));return g
 }
 // Surface of revolution about w. Each path is [[r,w],...]; normals are smooth inside a path, hard between paths.
 // Paths run from the outer back edge towards the axis at the front.
 function lathe(paths,seg=96){
  const pos=[],nor=[],idx=[],uv=[];
  for(const path of paths){
   const n=path.map((q,i)=>{
    const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],dr=b[0]-a[0],dw=b[1]-a[1],l=Math.hypot(dr,dw)||1;
    return [dw/l,-dr/l]
   });
   const base=pos.length/3,m=path.length;
   for(let i=0;i<=seg;i++){
    const t=i/seg*Math.PI*2,cs=Math.cos(t),sn=Math.sin(t);
    path.forEach(([r,w],j)=>{pos.push(r*cs,r*sn,w);nor.push(n[j][0]*cs,n[j][0]*sn,n[j][1]);uv.push((r+w)/9,i/seg*3)})
   }
   for(let i=0;i<seg;i++)for(let j=0;j<m-1;j++){
    const a=base+i*m+j,b=a+m;idx.push(a,b,b+1,a,b+1,a+1)
   }
  }
  const g=new T.BufferGeometry();g.setIndex(idx);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return g.toNonIndexed()
 }
 // Straight knurl: real V grooves, flat flanks.
 function knurl(r,depth,w0,w1,teeth){
  const pts=[],uv=[];
  const ring=[];
  for(let i=0;i<teeth;i++){
   const t=i/teeth*Math.PI*2,s=Math.PI*2/teeth;
   for(const [f,d] of [[0,depth],[.36,0],[.64,0]])ring.push([(r-d)*Math.cos(t+f*s),(r-d)*Math.sin(t+f*s),i/teeth*8+f*8/teeth])
  }
  ring.push([ring[0][0],ring[0][1],8]);
  for(let i=0;i<ring.length-1;i++){
   const [ax,ay,au]=ring[i],[bx,by,bu]=ring[i+1];
   pts.push(ax,ay,w0,bx,by,w0,bx,by,w1,ax,ay,w0,bx,by,w1,ax,ay,w1);
   uv.push(au,0,bu,0,bu,1,au,0,bu,1,au,1);
   // end faces closing the grooves up to the crest radius
   const ex=ax*r/Math.hypot(ax,ay),ey=ay*r/Math.hypot(ax,ay),fx=bx*r/Math.hypot(bx,by),fy=by*r/Math.hypot(bx,by);
   for(const [w,flip] of [[w1,false],[w0,true]]){
    const q=[[ax,ay],[ex,ey],[fx,fy],[ax,ay],[fx,fy],[bx,by]];
    if(flip){[q[1],q[2]]=[q[2],q[1]];[q[4],q[5]]=[q[5],q[4]]}
    for(const [x,y] of q){pts.push(x,y,w);uv.push(au,0)}
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return crease(g,20)
 }
 function extrude(points,depth,bevel=0,creaseDeg=38,hole=0){
  const s=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  if(hole)s.holes.push(new T.Path(Array.from({length:64},(_,i)=>new T.Vector2(hole*Math.cos(-i*Math.PI/32),hole*Math.sin(-i*Math.PI/32)))));
  const g=new T.ExtrudeGeometry(s,{depth:depth-2*bevel,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:3,curveSegments:8});
  g.translate(0,0,bevel);return crease(g,creaseDeg)
 }
 function roundRect(w,h,r,n=8){
  const out=[];
  for(const [cx,cy,a] of [[w/2-r,h/2-r,0],[-w/2+r,h/2-r,90],[-w/2+r,-h/2+r,180],[w/2-r,-h/2+r,270]])
   for(let i=0;i<=n;i++){const t=(a+90*i/n)*Math.PI/180;out.push([cx+r*Math.cos(t),cy+r*Math.sin(t)])}
  return out
 }
 // Box spanning [u0,u1] x [v0,v1] x [w0,w1] with a small edge break.
 function slab(u0,u1,v0,v1,w0,w1,r=.35,bevel=.3){
  const du=u1-u0,dv=v1-v0;
  const g=extrude(roundRect(du,dv,Math.min(r,du/2-.01,dv/2-.01),3),w1-w0,Math.min(bevel,du/3,dv/3,(w1-w0)/3));
  g.translate((u0+u1)/2,(v0+v1)/2,w0);return g
 }
 // Side profile [[w,v],...] extruded across u from u0 to u1.
 function profileU(points,u0,u1,bevel=.3){
  const g=extrude(points,u1-u0,bevel);g.rotateY(-Math.PI/2);g.translate(u1,0,0);return g
 }

 // ISO 7045 M3.5 pan head with real Plus-Minus (+/-) combo drive (full-width flathead slot + PH2 cross).
 // Local axis +z = out of the head, seat at z=0.
 function screwGeometry(){
  const R=SCREW.head/2,k=SCREW.k,zSk=k*.52,rSh=R*.78,zSh=k*.935,zSlot=k*.44,ws=.62,wy=.54,wyt=.46,ciy=.78,Ly=1.98,C=.09,deep=k*.26,out=[];
  const domeZ=rho=>{const u=Math.min(1,Math.max(0,rho));if(u<=.78)return k-(k-zSh)*(u/.78)**2;const t=(u-.78)/.22;return zSk+(zSh-zSk)*Math.sqrt(Math.max(0,1-t*t))};
  // Lower cylindrical base (0..zSlot) + central recessed PH2 cross pit
  out.push(lathe([[[R,0],[R,zSlot]]],48));
  const pit=[[1.45,.42],[.62,.42],[.42,.62],[.42,1.45],[-.42,1.45],[-.42,.62],[-.62,.42],[-1.45,.42],[-1.45,-.42],[-.62,-.42],[-.42,-.62],[-.42,-1.45],[.42,-1.45],[.42,-.62],[.62,-.42],[1.45,-.42]].map(([x,y])=>new T.Vector2(x,y));
  const bFace=new T.Shape();bFace.absarc(0,0,R,0,Math.PI*2,false);bFace.holes.push(new T.Path(pit.slice().reverse()));
  const bf=new T.ShapeGeometry(bFace,48);bf.translate(0,0,zSlot);out.push(bf.toNonIndexed());
  const pw=[],low=pit.map(v=>v.clone().multiplyScalar(.38));
  for(let i=0;i<pit.length;i++){
   const j=(i+1)%pit.length,a=pit[i],b=pit[j],c=low[j],d=low[i];
   pw.push(a.x,a.y,zSlot,c.x,c.y,deep,b.x,b.y,zSlot,a.x,a.y,zSlot,d.x,d.y,deep,c.x,c.y,deep);
   pw.push(0,0,deep,low[i].x,low[i].y,deep,low[j].x,low[j].y,deep)
  }
  const pitG=new T.BufferGeometry();pitG.setAttribute('position',new T.Float32BufferAttribute(pw,3));pitG.computeVertexNormals();out.push(pitG);
  // Two symmetric pan-head lobes separated by the straight X-slot |y|<=ws, each notched with the PH2 Y-wing
  const xEnd=Math.sqrt(Math.max(0,R*R-ws*ws)),aMin=Math.asin(ws/R),aMax=Math.PI-aMin;
  const segs=[[[xEnd,ws],[ciy,ws]],[[ciy,ws],[wy,ciy]],[[wy,ciy],[wyt,Ly]],[[wyt,Ly],[-wyt,Ly]],[[-wyt,Ly],[-wy,ciy]],[[-wy,ciy],[-ciy,ws]],[[-ciy,ws],[-xEnd,ws]]];
  const innerR=a=>{const ca=Math.cos(a),sa=Math.sin(a);let best=R;for(const [[x1,y1],[x2,y2]] of segs){const dx=x2-x1,dy=y2-y1,den=ca*dy-sa*dx;if(Math.abs(den)<1e-9)continue;const t=(x1*dy-y1*dx)/den,u=(x1*sa-y1*ca)/den;if(t>0&&u>=-1e-5&&u<=1+1e-5&&t<best)best=t}return best};
  const angs=[[ciy,ws],[wy,ciy],[wyt,Ly],[-wyt,Ly],[-wy,ciy],[-ciy,ws]].map(([x,y])=>Math.atan2(y,x));
  for(let i=0;i<=20;i++){const a=aMin+(aMax-aMin)*i/20;if(angs.every(u=>Math.abs(a-u)>.018))angs.push(a)}
  angs.sort((a,b)=>a-b);
  const tan26=Math.tan(26*Math.PI/180);
  for(const sgn of [1,-1]){
   const lp=[],grid=angs.map(a=>{
    const ca=Math.cos(a),sa=Math.sin(a),rIn=Math.min(R-.03,innerR(a)),inW=rIn*sa>ws+1e-3;
    const zM=Math.max(zSlot+.06,domeZ(rIn/R)-C);
    const rFl=inW?Math.max(.08,rIn-(zM-zSlot)*tan26):rIn,pFl=inW?[rFl*ca,sgn*rFl*sa,zSlot]:[rIn*ca,sgn*ws,zSlot];
    const rc=Math.min(R*.975,rIn+C),xC=rc*ca,yC=sgn*rc*sa;
    const zC=Math.max(zSlot+.08,domeZ(rc/R));
    const lerpP=f=>{const px=xC+(R*ca-xC)*f,py=yC+(sgn*R*sa-yC)*f;return [px,py,Math.max(zSlot+.04,domeZ(Math.min(1,Math.hypot(px,py)/R)))]};
    return [pFl,[rIn*ca,sgn*rIn*sa,zM],[xC,yC,zC],lerpP(.38),lerpP(.72),lerpP(.91),[R*ca,sgn*R*sa,Math.max(zSlot+.02,zSk)],[R*ca,sgn*R*sa,zSlot]]
   });
   const tri=(a,b,c)=>lp.push(...a,...b,...c);
   for(let i=0;i<grid.length-1;i++)for(let j=0;j<7;j++){
    const a=grid[i][j],b=grid[i][j+1],c=grid[i+1][j+1],d=grid[i+1][j];
    if(sgn>0){tri(a,d,c);tri(a,c,b)}else{tri(a,b,c);tri(a,c,d)}
   }
   for(const [ek,fl] of [[0,sgn>0],[grid.length-1,sgn<0]]){
    const r0=grid[ek];for(let j=1;j<r0.length-1;j++)fl?tri(r0[0],r0[j],r0[j+1]):tri(r0[0],r0[j+1],r0[j])
   }
   const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(lp,3));
   out.push(crease(lg,38))
  }
  return merge(out)
 }
 function merge(list){
  const pos=[],nor=[],uv=[];
  for(let g of list){
   if(g.index)g=g.toNonIndexed();
   pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);
   uv.push(...(g.attributes.uv?g.attributes.uv.array:new Array(g.attributes.position.count*2).fill(0)))
  }
  const m=new T.BufferGeometry();
  m.setAttribute('position',new T.Float32BufferAttribute(pos,3));m.setAttribute('normal',new T.Float32BufferAttribute(nor,3));m.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return m
 }

 // ---------- materials ----------
 function halfContrast(tex){
  if(!tex?.image?.data)return tex;
  const src=tex.image.data,d=new Uint8Array(src.length);let mean=0;
  for(let i=0;i<src.length;i+=4)mean+=src[i];
  mean/=src.length/4;
  for(let i=0;i<src.length;i+=4){const v=Math.round(mean+(src[i]-mean)*.5);d.set([v,v,v,255],i)}
  const out=new T.DataTexture(d,tex.image.width,tex.image.height,T.RGBAFormat);
  for(const k of ['wrapS','wrapT','magFilter','minFilter','anisotropy','generateMipmaps'])out[k]=tex[k];
  out.needsUpdate=true;return out
 }
 const std=o=>new T.MeshStandardMaterial(o);
 const antiShimmer=m=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  #ifdef USE_ROUGHNESSMAP
  diffuseColor.rgb*=.92+.14*texture2D(roughnessMap,vRoughnessMapUv).g;
  #endif
  `).replace('#include <roughnessmap_fragment>',`
  #include <roughnessmap_fragment>
  float variance=max(dot(dFdx(vViewPosition),dFdx(vViewPosition)),dot(dFdy(vViewPosition),dFdy(vViewPosition)));
  roughnessFactor=mix(roughnessFactor,max(roughnessFactor,.40),smoothstep(.25,4.8,variance));
  `)};return m};
 const brushed=opts.brushed||null,satin=opts.satin||null,knurlTex=halfContrast(brushed);
 const MAT={
  bezel:()=>antiShimmer(std({color:0xc9cdcf,metalness:.91,roughness:.44,roughnessMap:brushed,bumpMap:brushed,bumpScale:.065,envMapIntensity:1.38,side:T.DoubleSide})),
  // knurled band: same aluminium with half the brush contrast, and a map-free average for the far cylinder
  bezelKnurl:()=>antiShimmer(std({color:0xc9cdcf,metalness:.90,roughness:.46,roughnessMap:knurlTex,bumpMap:knurlTex,bumpScale:.03,envMapIntensity:1.34,side:T.DoubleSide})),
  bezelFar:()=>antiShimmer(std({color:0xc9cdcf,metalness:.90,roughness:.40,envMapIntensity:1.34,side:T.DoubleSide})),
  steel:()=>antiShimmer(std({color:0xbac2c8,metalness:.94,roughness:.30,roughnessMap:brushed,bumpMap:brushed,bumpScale:.04,envMapIntensity:1.46,side:T.DoubleSide})),
  brass:()=>antiShimmer(std({color:0xdcb45c,metalness:.93,roughness:.28,roughnessMap:brushed,bumpMap:brushed,bumpScale:.04,envMapIntensity:1.42,side:T.DoubleSide})),
  red:()=>std({color:0xb42a27,roughness:.79,roughnessMap:satin,envMapIntensity:.34}),
  green:()=>std({color:0x187a47,roughness:.79,roughnessMap:satin,envMapIntensity:.34}),
  black:()=>std({color:0x1c1d20,roughness:.73,roughnessMap:satin,envMapIntensity:.38,side:T.DoubleSide}),
  body:()=>std({color:0x242528,roughness:.55,roughnessMap:satin,envMapIntensity:.62}),
  dark:()=>std({color:0x08090a,roughness:.85,envMapIntensity:.25,side:T.DoubleSide}),
  white:()=>std({color:0xe4e6e2,roughness:.6,envMapIntensity:.45}),
  blockNO:()=>std({color:0x1d55a6,roughness:.5,roughnessMap:satin,envMapIntensity:.65}),
  blockNC:()=>std({color:0xb0231c,roughness:.5,roughnessMap:satin,envMapIntensity:.65}),
  cover:()=>std({color:0xdfe6ea,roughness:.22,transparent:true,opacity:.3,depthWrite:false}),
 };
 const shared={};
 const mat=name=>shared[name]||(shared[name]=opts.material?.(name)||MAT[name]());
 const LENS={jade:[0x07583d,0x26ff6f],ruby:[0x82131b,0xff2416],honey:[0xa99025,0xffb200]};
 // Radial hot spot with Fresnel banding for the lit lens (planar UV).
 const glowMaps={};
 function glow(){
  if(glowMaps.map)return glowMaps.map;
  const n=128,d=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const r=Math.hypot(i+.5-n/2,j+.5-n/2)/(n/2),v=255*Math.min(1,(.2+.8*Math.exp(-3*r*r))*(.82+.18*Math.cos(r*30)));
   d.set([v,v,v,255],4*(i+j*n))
  }
  const map=glowMaps.map=new T.DataTexture(d,n,n,T.RGBAFormat);map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;return map
 }
 // One material per lamp: physics.js switches emissive on it.
 function lensMaterial(color){
  const [base]=LENS[color];
  return new T.MeshPhysicalMaterial({color:base,roughness:.24,metalness:0,clearcoat:.47,clearcoatRoughness:.18,envMapIntensity:.45,vertexColors:true,emissive:0x000000,emissiveMap:glow(),emissiveIntensity:1.35})
 }

 function tealGlow(material){
  material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
   '#include <emissivemap_fragment>\n totalEmissiveRadiance=totalEmissiveRadiance.g*vec3(.015,.72,.56);')};
  material.customProgramCacheKey=()=>'crpTealGlow';material.userData.teal=true
 }

 // ---------- cached geometry ----------
 const cache={},geo=(key,make)=>cache[key]||(cache[key]=make());

 function bezelParts(D){
  const [k0,k1]=D.knurl,f=D.bezel;
  return geo('bezel'+f+'/'+D.ring,()=>merge([
   lathe([[[D.bore+1,0],[D.ring,0]],[[D.ring,0],[D.ring,k0]],
    [[D.ring,k1],[D.cone0+.25,k1]],[[D.cone0+.25,k1],[D.cone0,k1+.2]],
    [[D.cone0,k1+.2],[D.cone1,f-.45]],
    [[D.cone1,f-.45],[D.cone1-.06,f-.18],[D.cone1-.18,f-.05],[D.front,f]],
    [[D.front,f],[D.bore+.35,f]],[[D.bore+.35,f],[D.bore,f-.35]],
    [[D.bore,f-.35],[D.bore,1]]])]))
 }
 const knurlGeometry=D=>geo('knurl'+D.ring,()=>knurl(D.ring,.28,D.knurl[0],D.knurl[1],D.teeth));
 const farGeometry=D=>geo('far'+D.ring,()=>lathe([[[D.ring-.08,D.knurl[0]],[D.ring-.08,D.knurl[1]]]]));
 const knurls=[];let fine=false;
 function selectKnurl(pxPerMm){
  if(!knurls.length)return;
  const pitch=2*Math.PI*knurls[0].ring/knurls[0].teeth*pxPerMm;
  if(pitch>=2.5)fine=true;else if(pitch<1.5)fine=false;
  for(const k of knurls){k.near.visible=fine;k.far.visible=!fine}
 }
 // Runs before three.js collects the draw list, so the switch applies to the same frame.
 function watch(scene){
  const before=scene.onBeforeRender;
  scene.onBeforeRender=function(renderer,s,camera,target){
   before.call(this,renderer,s,camera,target);
   if(camera.isOrthographicCamera)selectKnurl(((typeof H==='number'&&H)||renderer.domElement.clientHeight||renderer.domElement.height)*camera.zoom/(camera.top-camera.bottom))
  }
 }

 function contactBlock(add,anchor,start){
  const kind=anchor.kind;
  // start = back face of the switch body (w), block runs further back.
  const len=kind==='lamp'?BACK.lampBlock:BACK.block,end=start-len,half=BACK.width/2;
  const t=SCREW.tilt,sc=Math.cos(t),sn=Math.sin(t),headTop=end+SCREW.fromEnd;
  // seat of the screw head, found by stepping back along the screw axis
  const stack=SCREW.k+1.55,seatW=headTop+stack*sc,seatV=SCREW.v-stack*sn;
  const ledge=v=>seatW+(v-seatV)*sn/sc;
  const upper=[[start,.35],[start,18.2],[ledge(18.2),18.2],[ledge(8.9),8.9],[ledge(8.9)-1,8.4],[end,8.4],[end,.35]];
  const sides=kind==='lamp'?[[1,'body'],[-1,'body']]:[[1,'blockNO'],[-1,anchor.tag==='turn'?'blockNO':'blockNC']];
  for(const [sv,name] of sides){
   const active=sv>0||kind!=='lamp';
   const profile=active?upper:[[start,.35],[start,18.2],[end+4,18.2],[end,15],[end,.35]];
   const mirror=g=>{ // reflect across the u-w plane for the lower block
    if(sv>0)return g;
    g=g.clone();g.scale(1,-1,1);
    for(const a of Object.values(g.attributes))for(let i=0;i<a.count;i+=3)for(let k=0;k<a.itemSize;k++){
     const x=a.array[(i+1)*a.itemSize+k];a.array[(i+1)*a.itemSize+k]=a.array[(i+2)*a.itemSize+k];a.array[(i+2)*a.itemSize+k]=x
    }
    return g
   };
   add(mirror(geo(kind+'block'+active,()=>profileU(profile,-half,half,.4))),name);
   // latch windows on both flanks
   for(const su of [-1,1])for(const [a,b] of [[-6.5,-3],[-13,-9.5]])
    add(mirror(geo('win'+kind+su+a,()=>slab(su>0?half-.15:-half-.12,su>0?half+.12:-half+.15,3,6.6,start+a-1,start+a+1.6,.3,.08))),'dark');
   if(!active)continue;
   // barriers between and beside the two terminals
   const fin=[[ledge(8.9)+.4,8.9],[ledge(17.6)+.4,17.6],[end+6,17.6],[end+1.5,8.9]];
   for(const [u0,u1] of [[-half,-half+1],[-.8,.8],[half-1,half]])
    add(mirror(geo(kind+'fin'+u0,()=>profileU(fin,u0,u1,.2))),name);
   for(const su of [-1,1]){
    const u=su*SCREW.u;
    // saddle clamp + washer + screw on the tilted seat
    const tiltAt=(g,up)=>{g.translate(0,0,up);g.rotateX(Math.PI-t);g.translate(u,seatV,seatW);return g};
    add(mirror(geo(kind+'clamp'+su,()=>tiltAt(slab(-3.9,3.9,-3.9,3.9,0,.9,.5,.18),0))),'steel').userData.part='clamp';
    add(mirror(geo(kind+'washer'+su,()=>tiltAt(lathe([[[3.75,0],[3.75,.65]],[[3.75,.65],[0,.65]]],32),.9))),'steel');
    add(mirror(geo(kind+'screw'+su,()=>tiltAt(screwGeometry(),1.55))),'steel');
    add(mirror(geo(kind+'strip'+su,()=>slab(u-2.6,u+2.6,8.9,9.5,end+4.5,ledge(9)-1.2,.2,.1))),'brass');
   }
  }
  return end
 }

 function behindPanel(add,anchor,D){
  const kind=anchor.kind;
  const half=BACK.width/2,bodyLen=kind==='selector'?BACK.selectorBody:BACK.body,w1=-BACK.stack,w0=w1-bodyLen;
  // neck through the hole, then washer and seal ring behind a 3 mm panel
  add(geo('neck'+D.hole,()=>lathe([[[D.hole/2-.4,-BACK.stack],[D.hole/2-.4,0]]])),'body');
  add(geo('washer'+D.flange,()=>lathe([[[D.flange-3,-4.4],[D.flange,-4.4]],[[D.flange,-4.4],[D.flange,-3]],[[D.flange,-3],[D.hole/2-.5,-3]]])),'body');
  add(geo('seal'+D.flange,()=>lathe([[[D.flange-4,-6],[D.flange-1.2,-6]],[[D.flange-1.2,-6],[D.flange-1.2,-4.4]]])),'dark');
  add(geo('body'+kind,()=>{const g=extrude(roundRect(BACK.width,BACK.height,2.2,6),bodyLen,.6);g.translate(0,0,w0);return g}),'body');
  for(const su of [-1,1])for(const [v0,v1] of [[-16,-7],[7,16]])
   add(geo('slot'+kind+su+v0,()=>slab(su>0?half-.2:-half-.1,su>0?half+.1:-half+.2,v0,v1,w0+1.6,w1-3.2,.5,.08)),'dark');
  add(geo('seam'+kind,()=>merge([-1,1].map(su=>slab(su>0?half-.2:-half-.08,su>0?half+.08:-half+.2,-.45,.45,w0+.4,w1-.4,.1,.02)))),'dark');
  return contactBlock(add,anchor,w0)
 }

 function capGeometry(D){
  return geo('cap'+D.cap,()=>{
   const r=D.cap,f=D.capFace;
   return lathe([[[r,2],[r,f-.45]],[[r,f-.45],[r-.45,f]],[[r-.45,f],[0,f]]])
  })
 }

 function leverGeometry(D){
  const L=D.leverL/2,A=D.leverW/2,B=D.waist/2,side=[];
  // right flank from bottom to top: waisted, with seven straight ribs
  const half=v=>B+(A-B)*Math.pow(Math.abs(v)/L,2),ribs=7,span=D.leverL*.62,pitch=span/ribs;
  side.push([half(L)-.7,-L],[half(L),-L+.7]);
  for(let i=0;i<ribs;i++){
   const v=-span/2+i*pitch;
   for(const [f,d] of [[.08,0],[.24,.42],[.76,.42],[.92,0]])side.push([half(v+f*pitch)+d,v+f*pitch])
  }
  side.push([half(L),L-.7],[half(L)-.7,L]);
  const outline=side.concat(side.slice().reverse().map(([u,v])=>[-u,v]));
  const base=D.bezel+.1,step=D.leverTop-1;
  const main=geo('lever'+D.disk,()=>{const g=extrude(outline,step-base,.45,32);g.translate(0,0,base);return g});
  // raised grip on the pointer half
  const inset=A-.55,cap=geo('grip'+D.disk,()=>{const g=extrude([[-inset+.3,-L*.38],[inset-.3,-L*.38],[half(0)-.55,0],[inset,L-.55],[inset-.5,L-.1],[-inset+.5,L-.1],[-inset,L-.55],[-half(0)+.55,0]],1.5,.45,32);g.translate(0,0,D.leverTop-1.5);return g});
  const [m0,m1,mw]=D.mark;
  const mark=geo('mark'+D.disk,()=>slab(-mw/2,mw/2,m0,m1,D.leverTop-.3,D.leverTop+.06,mw/2,.05));
  return [main,cap,mark]
 }

 function lensGeometry(D){
  return geo('lens'+D.lens,()=>{
   const R=D.lens,w0=D.bezel,wc=w0+1.35,Rd=R-1.15,H=w0+D.lensCyl+R-(wc+.25);
   const paths=[[[R-.35,1.5],[R-.35,wc]],[[R,wc],[R-.2,wc+.25],[Rd,wc+.25]]];
   // dome from the step to the tip, height matching the drawing
   const at=(deg,dr=0)=>{const t=deg*Math.PI/180;return [(Rd+dr)*Math.cos(t),wc+.25+(H-.55)*Math.sin(t)+dr*Math.sin(t)]};
   let from=0;
   for(const g of [13,25,37,49,61,72]){
    const arc=[];for(let i=0;i<=4;i++)arc.push(at(from+(g-1-from)*i/4));
    paths.push(arc,[at(g-1),at(g,-.42)],[at(g,-.42),at(g+1)]);from=g+1
   }
   const top=[];for(let i=0;i<=5;i++)top.push(at(from+(81-from)*i/5));
   const [pr,pw]=top[top.length-1],crest=wc+.25+H-.55;
   paths.push(top,[[pr,pw],[1.5,crest]],[[1.5,crest],[1.3,crest+.42],[.8,crest+.55],[0,crest+.55]]);
   const g=merge([lathe(paths),knurl(R,.35,w0-.4,wc,84)]),p=g.attributes.position,uv=g.attributes.uv,col=new Float32Array(p.count*3);
   for(let i=0;i<p.count;i++){
    const r=Math.hypot(p.getX(i),p.getY(i)),z=p.getZ(i);
    uv.setXY(i,.5+p.getX(i)/R/2,.5+p.getY(i)/R/2);
    let c=1-.55*Math.pow(Math.min(1,r/Rd),2.5);
    if(z<=w0+.01)c=.16; // shadowed foot: the dark ring inside the bezel
    else if(z<=wc+.26&&r>=Rd-.01)c=r>R-.1?.62:.34; // flute crests and grooves
    col.set([c,c,c],3*i)
   }
   g.setAttribute('color',new T.BufferAttribute(col,3));return g
  })
 }

 // ---------- 30 mm dome lamp ----------
 function crpBezel(){
  return geo('crpBezel',()=>{
   const C=CRP,f=C.bezel,outline=[],step=360/C.lugs,half=C.lugWidth/2;
   for(let i=0;i<C.lugs;i++){
    const at=(deg,r)=>{const t=(i*step+deg)*Math.PI/180;outline.push([r*Math.cos(t),r*Math.sin(t)])};
    for(let j=0;j<=4;j++)at(-half+C.lugWidth*j/4,C.lug);
    at(half+.5,C.core);at(step/2,C.core);at(step-half-.5,C.core);
   }
   const nut=extrude(outline,C.lugTop-.2,.35,32,C.bore+.2);nut.translate(0,0,.2);
   const ring=merge([nut,
    lathe([[[C.bore,0],[C.core,0]],[[C.core,0],[C.core,.2]]]),
    lathe([[[C.core,C.lugTop-.4],[C.core,C.lugTop+.3]],[[C.core,C.lugTop+.3],[C.core-.35,C.lugTop+.65]],
     [[C.core-.35,C.lugTop+.65],[C.front+.45,f-1.5]],[[C.front+.45,f-1.5],[C.front,f-1.2]]])]);
   const rim=lathe([[[C.front,f-1.2],[C.front,f-.35],[C.front-.12,f-.1],[C.front-.4,f]],
     [[C.front-.4,f],[C.bore+.3,f]],[[C.bore+.3,f],[C.bore,f-.3]],[[C.bore,f-.3],[C.bore,0]]]);
   return {ring,rim}
  })
 }
 function crpBehind(add, stacked){
  const C=CRP,hw=C.width/2,hh=C.height/2,w1=-C.stack,w0=w1-C.body,mid=w0+8.6;
  add(geo('crpNeck',()=>lathe([[[C.hole/2-.4,w1],[C.hole/2-.4,0]]])),'body');
  add(geo('crpFlange',()=>lathe([[[C.flange-3,w1],[C.flange-.3,w1]],[[C.flange-.3,w1],[C.flange,w1+.3],[C.flange,-3.3],[C.flange-.3,-3]],[[C.flange-.3,-3],[C.hole/2-.5,-3]]])),'body');
  add(geo('crpGroove',()=>lathe([[[C.flange+.02,-5.6],[C.flange+.02,-5.2]]])),'dark');
  add(geo('crpBody',()=>{const g=extrude(roundRect(C.width,C.height,3,6),w1-mid,.5);g.translate(0,0,mid);return g}),'body');
  // Two 10.2 mm pockets, open toward the duct (+v) and the rear (-w).
  add(geo('crpRear',()=>merge([
   slab(-hw,-C.screwU-5.1,-hh,hh,w0,mid+.3,1.2,.4),
   slab(C.screwU+5.1,hw,-hh,hh,w0,mid+.3,1.2,.4),
   slab(5.1-C.screwU,C.screwU-5.1,-hh,hh,w0,mid+.3,1.2,.4),
   slab(-C.screwU-5.2,C.screwU+5.2,-hh,C.screwV-5.6,w0,mid+.3,.4,.3)])),'body');
  for(const su of [-1,1]){
   const seat=C.screwTop+SCREW.k, double=stacked&&su<0, thickness=double?1.3:.65;
   const put=(g,w)=>{g.translate(su*C.screwU,C.screwV,w);return g};
   add(geo('crpScrew'+su,()=>{const g=screwGeometry();g.rotateX(Math.PI);return put(g,seat)}),'steel');
   add(geo('crpWasher'+su,()=>put(lathe([[[3.75,0],[3.75,.65]],[[3.75,.65],[0,.65]]],32),seat)),'steel');
   add(geo('crpWasherBack'+su,()=>put(lathe([[[0,0],[3.75,0]]],32),seat)),'steel');
   add(geo('crpClamp'+su+thickness,()=>put(slab(-3.9,3.9,-3.9,3.9,0,.9,.5,.18),seat+.65+thickness)),'steel').userData.part='clamp';
   add(geo('crpStrip'+su+thickness,()=>put(slab(-4.2,4.2,-3.4,3.4,0,.6,.3,.15),seat+1.55+thickness)),'brass');
  }
 }
 function crpLens(){
  return geo('crpLens',()=>{
   const C=CRP,R=C.lensBase,Rd=C.dome,w0=C.bezel,wc=w0+4,H=C.tip-wc;
   const paths=[[[R,2],[R,w0+.8]],[[R,w0+.8],[R-.25,w0+1.1],[Rd+.25,w0+1.4]],[[Rd+.25,w0+1.4],[Rd,wc]]];
   const at=(deg,dr=0)=>{const t=deg*Math.PI/180;return [(Rd+dr)*Math.cos(t),wc+H*Math.sin(t)+dr*Math.sin(t)]};
   let from=0;
   for(const g of [9,18,27,36,45,54,63,72]){
    const arc=[];for(let i=0;i<=3;i++)arc.push(at(from+(g-.9-from)*i/3));
    paths.push(arc,[at(g-.9),at(g,-.3)],[at(g,-.3),at(g+.9)]);from=g+.9
   }
   const top=[];for(let i=0;i<=6;i++)top.push(at(from+(90-from)*i/6));
   top[top.length-1]=[0,C.tip];paths.push(top);
   const g=lathe(paths),p=g.attributes.position,uv=g.attributes.uv,col=new Float32Array(p.count*3);
   for(let i=0;i<p.count;i++){
    const r=Math.hypot(p.getX(i),p.getY(i)),z=p.getZ(i);
    uv.setXY(i,.5+p.getX(i)/R/2,.5+p.getY(i)/R/2);
    let c=1-.5*Math.pow(Math.min(1,r/Rd),2.5);
    if(z<=w0+1.45)c=.2;
    else if(z>wc&&Math.hypot(r/Rd,(z-wc)/H)<.988)c*=.55; // groove floors read as dark rings
    col.set([c,c,c],3*i)
   }
   g.setAttribute('color',new T.BufferAttribute(col,3));return g
  })
 }

 // ---------- assembly ----------
 function create(anchor){
  const kind=anchor.kind,D=dimsFor(series,kind),fixed=new T.Group(),front=new T.Group(),moving=new T.Group();
  fixed.name='operator_'+anchor.tag;moving.name=anchor.tag;
  const world=anchorWorld(anchor),pivot=PIVOT[kind];
  const mesh=(parent,g,name,material)=>{
   const m=new T.Mesh(g,material||mat(name));m.userData.mat=name;m.userData.operator=anchor.tag;
   m.castShadow=m.receiveShadow=name!=='cover';parent.add(m);return m
  };
  const add=(g,name,material)=>mesh(fixed,g,name,material);
  const ring=(g,name,material)=>mesh(front,g,name,material); // unscrews from the front with the cap
  const move=(g,name,material)=>{const m=mesh(moving,g,name,material);m.position.z=-pivot;return m};
  fixed.position.set(...world);front.position.set(...world);moving.position.set(world[0],world[1],world[2]+pivot);

  const model=modelOf(anchor),crp=model==='CRP-30';
  if(!crp){
   ring(bezelParts(D),'bezel');
   const near=ring(knurlGeometry(D),'bezelKnurl'),far=ring(farGeometry(D),'bezelFar');near.visible=false;
   knurls.push({near,far,ring:D.ring,teeth:D.teeth});
   behindPanel(add,anchor,D);
   add(geo('floor'+D.bore,()=>lathe([[[D.bore,1],[0,1]]])),'dark');
  }
  if(crp){
   const nut=crpBezel();ring(nut.ring,'bezel');ring(nut.rim,'bezel');crpBehind(add,anchor.tag!=='LrevLight');
   add(geo('crpFloor',()=>lathe([[[CRP.bore,2],[0,2]]])),'dark');
   // dark tinted skirt of the lens seen between the dome and the front ring
   const name='collar_'+anchor.color;
   const tint=shared[name]||(shared[name]=std({color:new T.Color(LENS[anchor.color][0]).multiplyScalar(.12),roughness:.3,envMapIntensity:.35,side:T.DoubleSide}));
   ring(geo('crpCollar',()=>lathe([[[CRP.bore,CRP.bezel-1],[CRP.lensBase+.04,CRP.bezel-.4]]])),name,tint);
   const m=move(crpLens(),anchor.color,lensMaterial(anchor.color));
   m.userData.glow=LENS[anchor.color][1];
   // CRP green is a deep blue-green with no yellow (user photo), unlike the KPL30 green.
   // physics.js lights it with a yellowish 0x26ff6f, so the lit colour is remapped in the shader.
   if(anchor.color==='jade'){m.material.color.set(0x005a57);tealGlow(m.material)}
  }else if(kind==='pushbutton'){
   move(capGeometry(D),anchor.color==='green'?'green':'red');
  }else if(kind==='selector'){
   const rest=anchor.tag==='light'?LIGHT_REST:0,w=D.bezel+.1;
   const disk=geo('disk'+D.disk,()=>lathe([[[D.disk,1],[D.disk,w-.4]],[[D.disk,w-.4],[D.disk-.1,w-.12],[D.disk-.4,w]],[[D.disk-.4,w],[0,w]]]));
   const [main,grip,mark]=leverGeometry(D);
   for(const [g,name] of [[disk,'black'],[main,'black'],[grip,'black'],[mark,'white']])move(g,name).rotation.z=rest;
  }else{
   // dark collar between the lens and the aluminium
   ring(geo('collar'+D.lens,()=>lathe([[[D.bore,D.bezel-.2],[D.lens+.04,D.bezel-.2]]])),'dark');
   const m=move(lensGeometry(D),anchor.color,lensMaterial(anchor.color));m.userData.glow=LENS[anchor.color][1];
  }
  return {tag:anchor.tag,model,anchor,fixed,front,moving,terminals:operatorTerminals(anchor)}
 }

 // Builds every operator and registers it the way init() registers scene meshes.
 // G[tag]      = moving group (cap / lever / lens), direct Mesh children only.
 // G[bodyTag]  receives the static parts, so they follow the enclosure when it is dragged.
 function mount(anchors,{G,base,scene,catalog}){
  watch(scene);
  return anchors.map(a=>{
   const op=create(a);
   G[a.tag]=op.moving;if(base)base[a.tag]=op.moving.position.clone();scene.add(op.moving);
   const host=G[a.bodyTag];
   if(host){op.fixed.position.sub(host.position);op.front.position.sub(host.position);host.add(op.fixed,op.front)}else scene.add(op.fixed,op.front);
   if(catalog)for(const g of [op.moving,op.front,op.fixed])for(const m of g.children){
    const hi=m.material;
    let lo=hi.userData.lo;
    if(!lo){
     lo=hi.userData.lo=new T.MeshPhongMaterial({color:hi.color,specular:hi.metalness>.5?0x989898:0x1a1b1d,shininess:hi.metalness>.5?50:12,side:hi.side,transparent:hi.transparent,opacity:hi.opacity,depthWrite:hi.depthWrite});
     lo.emissive=hi.emissive;lo.emissiveMap=hi.emissiveMap;lo.vertexColors=hi.vertexColors;
     if(hi.userData.teal)tealGlow(lo)
    }
    catalog.push([m,hi,lo])
   }
   return op
  })
 }
 return {series,create,mount,selectKnurl,dims:DIMS[series]}
}

const api={OPERATOR_SERIES,createOperatorLibrary,operatorTerminals,anchorWorld,modelOf};
if(typeof module==='object'&&module.exports)module.exports=api;else Object.assign(root,api);
})(typeof window==='object'?window:globalThis);
