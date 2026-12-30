// Linear lighting, prefiltered studio reflection map, depth-based near-field occlusion.
let quality=true,rt,post,quadCam,lamp,grain,studio,qualityAllowed=false,shadowDirty=true;
// What a frame has to redraw. dirty: everything. viewDirty: the camera moved, no part did. spinDirty: only the motor
// shaft turned. footDirty: only the throttle pedal and its lever moved. edgeDirty: only the outline over the picture
// changed. sceneVersion counts changes of shape or place, footVersion those among them made by the pedal.
let viewDirty=false,spinDirty=false,footDirty=false,edgeDirty=false,sceneVersion=0,footVersion=0;
// The pedal has moved since the shadows were last cast.
let footShadow=false;
const catalog=[];
const graphicsTiers=['low','med','high','ultra'];
const graphicsCfg={qualityTier:'high',lighting:'studio',shaderTone:'standard',exposure:1,keyAngle:219,aoLevel:'normal',bloomLevel:'normal'};
try{
 const saved=localStorage.getItem('evQualityTier'),legacy=localStorage.getItem('evQuality');
 graphicsCfg.qualityTier=graphicsTiers.includes(saved)?saved:legacy==='0'?'low':'high';
 localStorage.setItem('evQualityTier',graphicsCfg.qualityTier)
}catch{}
quality=graphicsCfg.qualityTier!=='low';
let graphicsLastQuality=quality,postReady=false,postHDR=false,postMaxSamples=0;
function graphicsSpec(){
 const tier=quality?graphicsCfg.qualityTier:'low';
 return {
  low:{ao:0,samples:0,shadow:768,cap:1,floor:0,pixels:650000,accum:0,bloomPy:false,probe:false},
  med:{ao:4,samples:0,shadow:1536,cap:1.45,floor:1,pixels:1800000,accum:4,bloomPy:false,probe:false},
  high:{ao:12,samples:compact?0:Math.min(4,postMaxSamples),shadow:compact?2048:3584,cap:compact?2.4:2.2,floor:compact?1.65:1.45,pixels:4500000,accum:6,bloomPy:true,probe:false},
  ultra:{ao:12,samples:compact?0:Math.min(4,postMaxSamples),shadow:compact?2560:4096,cap:compact?3:2.4,floor:compact?2:1.65,pixels:5600000,accum:10,bloomPy:true,probe:!compact}
 }[tier]
}
function syncPostTarget(){
 const samples=graphicsSpec().samples,type=postHDR?T.HalfFloatType:T.UnsignedByteType;
 if(rt&&(!quality||rt.samples!==samples||rt.texture.type!==type)){
  const old=rt,d=old.depthTexture;rt=null;
  if(renderer.getRenderTarget()===old)renderer.setRenderTarget(null);
  old.dispose();if(d)d.dispose();
 }
 if(quality&&!rt){
  const d=new T.DepthTexture(1,1,T.UnsignedIntType);
  rt=new T.WebGLRenderTarget(1,1,{type,depthTexture:d,depthBuffer:true,samples});
 }
 const u=post?.children[0]?.material.uniforms;
 if(u){u.frame.value=rt?.texture||null;u.dep.value=rt?.depthTexture||null}
 restartSamples();if(!quality)dropSamples()
}
function preparePost(){
 if(postReady)return;
 if(typeof renderer==='undefined'||!renderer)return;
 postReady=true;
 qualityAllowed=renderer.capabilities.isWebGL2&&renderer.capabilities.precision==='highp';
 if(!qualityAllowed){quality=graphicsLastQuality=false;return}
 castWhole();
 const gl=renderer.getContext();
 // Avoid multisampled depth resolves on tile GPUs. Keep a single stable high-DPR image.
 postHDR=renderer.extensions.has('EXT_color_buffer_float');
 const depthSamples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,gl.SAMPLES);
 postMaxSamples=compact||!postHDR?0:Math.max(0,...gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES).filter(n=>n<=4&&depthSamples.includes(n)));
 quality=graphicsLastQuality=graphicsCfg.qualityTier!=='low';
 syncPostTarget();
 quadCam=new T.OrthographicCamera(-1,1,1,-1,0,1);post=new T.Scene();
 const mat=new T.ShaderMaterial({precision:'highp',uniforms:{frame:{value:rt?.texture||null},dep:{value:rt?.depthTexture||null},bloomTexQ:{value:null},bloomTexE:{value:null},useBloomPy:{value:0},inv:{value:new T.Vector2()},edgeMix:{value:1},turn:{value:0},weight:{value:1},sharp:{value:.16},aoGain:{value:1.45},aoTaps:{value:graphicsSpec().ao},bloomGain:{value:1},vigGain:{value:.082},exposure:{value:1},contrast:{value:1},temp:{value:0},pitch:{value:1},glow:{value:0},dim:{value:0}},depthTest:false,depthWrite:false,vertexShader:'precision highp float; varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
 precision highp float;
 varying vec2 v;
 uniform highp sampler2D frame,dep,bloomTexQ,bloomTexE;
 uniform vec2 inv;
 uniform float dim,pitch,glow,edgeMix,turn,weight,sharp,aoGain,aoTaps,bloomGain,useBloomPy,vigGain,exposure,contrast,temp;
 float depth(vec2 p){return texture2D(dep,p).x*7999.;}
 vec3 tap(vec2 p){return textureLod(frame,p,0.).rgb;}
 // Perceptual brightness: a dark wire on a light panel and a glint on a dark one weigh the same.
 float tone(vec3 c){float l=dot(c,vec3(.2126,.7152,.0722));return sqrt(l/(1.+.45*l));}
 void main(){
  bool useAO=aoGain>0.005&&aoTaps>0.5;
  bool useBloom=glow>0.5&&bloomGain>0.005;
  float ign=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float spin=fract(ign+turn);
  // Four balanced directions per scale. Limit angular jitter to avoid
  // turning broad flat contact shadows into moving screen-door noise.
  vec2 seed=normalize(vec2(1.,.33+.18*(spin-.5)));
  float occ=0.,edgeJump=0.;
  vec3 bloom=vec3(0.);
  if(useAO){
   float z=depth(v);
   float ax=z-depth(v+vec2(inv.x,0.)),bx=depth(v-vec2(inv.x,0.))-z;
   float ay=z-depth(v+vec2(0.,inv.y)),by=depth(v-vec2(0.,inv.y))-z;
   edgeJump=max(max(abs(ax),abs(bx)),max(abs(ay),abs(by)));
   vec2 slope=vec2(abs(ax)<abs(bx)?ax:bx,abs(ay)<abs(by)?ay:by);
   slope=clamp(slope,vec2(-5.5/pitch),vec2(5.5/pitch));
   float invPitch=1./pitch;
   vec2 dir=seed;
   for(int i=0;i<12;i++){
    if(float(i)>=aoTaps)break;
    if(i==4||i==8)dir=mat2(.7071,.7071,-.7071,.7071)*dir;
    float rad=i<4?max(1.45,2.75*pitch):i<8?clamp(9.*pitch,3.,18.):clamp(22.*pitch,6.,36.);
    vec2 shift=dir*rad;
    float delta=z-depth(v+inv*shift);
    float raised=delta-dot(shift,slope)-.22;
    float dist=rad*invPitch;
    float reach=min(42.,7.+dist*1.85);
    // Bilateral range weight suppresses unrelated silhouettes across a depth break.
    float w=1.-smoothstep(.36*reach,reach,abs(delta));
    occ+=smoothstep(0.,dist+.5,raised)*w;
    dir=vec2(-dir.y,dir.x);
   }
   occ*=smoothstep(12.,1050.,min(z,7999.-z))/aoTaps;
  }
  if(useBloomPy>.5){
   if(useBloom)bloom=texture2D(bloomTexQ,v).rgb*2.4+texture2D(bloomTexE,v).rgb*2.1;
  }else if(useBloom||aoTaps>=8.&&bloomGain>0.){
   vec2 dir=seed;
   for(int i=0;i<8;i++){
    if(i>=4&&!useBloom)break;
    if(i==4)dir=mat2(.7071,.7071,-.7071,.7071)*dir;
    float rad=(i<4?2.:7.)*clamp(1.3*pitch,.85,1.8);
    vec3 src=texture2D(frame,v+inv*dir*rad).rgb;
    float peak=max(src.r,max(src.g,src.b));
    float knee=smoothstep(1.08,2.1,peak);
    bloom+=min(max(src-1.,vec3(0.)),vec3(4.))*knee*(i<4?1.12:.42);
    dir=vec2(-dir.y,dir.x);
   }
  }
  // Edge smoothing after FXAA 3.11: find the contrast edge through this pixel, walk along it to both ends and
  // blend with the neighbour across it by the share the edge really covers. Flat areas leave after five reads.
  vec3 cM=tap(v),cN=tap(v+vec2(0.,inv.y)),cS=tap(v-vec2(0.,inv.y)),cE=tap(v+vec2(inv.x,0.)),cW=tap(v-vec2(inv.x,0.));
  float lM=tone(cM),lN=tone(cN),lS=tone(cS),lE=tone(cE),lW=tone(cW);
  float top=max(lM,max(max(lN,lS),max(lE,lW))),range=top-min(lM,min(min(lN,lS),min(lE,lW)));
  // Near: fine detail stays crisp. Far: duct teeth, wires and fins are about a pixel wide.
  float near=smoothstep(.95,1.85,pitch);
  vec3 color=cM;
  float blend=0.;
  if(range>max(mix(.028,.05,near),top*mix(.1,.16,near))){
   float lNE=tone(tap(v+inv)),lSW=tone(tap(v-inv)),lNW=tone(tap(v+vec2(-inv.x,inv.y))),lSE=tone(tap(v+vec2(inv.x,-inv.y)));
   float left=lNW+lSW,right=lNE+lSE;
   bool level=abs(left-2.*lW)+2.*abs(lN+lS-2.*lM)+abs(right-2.*lE)>=abs(lNW+lNE-2.*lN)+2.*abs(lW+lE-2.*lM)+abs(lSW+lSE-2.*lS);
   float l1=level?lS:lW,l2=level?lN:lE;
   bool first=abs(l1-lM)>=abs(l2-lM);
   float other=first?l1:l2,grad=.25*abs(other-lM),mid=.5*(other+lM);
   vec2 across=(level?vec2(0.,inv.y):vec2(inv.x,0.))*(first?-.5:.5),along=level?vec2(inv.x,0.):vec2(0.,inv.y);
   vec2 p1=v+across-along,p2=v+across+along;
   float e1=tone(tap(p1))-mid,e2=tone(tap(p2))-mid;
   bool d1=abs(e1)>=grad,d2=abs(e2)>=grad;
   for(int i=0;i<6;i++){
    if(d1&&d2)break;
    float hop=i<1?1.5:i<4?2.:i<5?4.:8.;
    if(!d1){p1-=along*hop;e1=tone(tap(p1))-mid;d1=abs(e1)>=grad;}
    if(!d2){p2+=along*hop;e2=tone(tap(p2))-mid;d2=abs(e2)>=grad;}
   }
   float a=level?v.x-p1.x:v.y-p1.y,b=level?p2.x-v.x:p2.y-v.y;
   float cover=((a<b?e1:e2)<0.)!=(lM<mid)?.5-min(a,b)/(a+b):0.;
   // What is thinner than a pixel has no edge to walk along: it is spread over its neighbours instead.
   float thin=smoothstep(0.,1.,abs((2.*(lN+lS+lE+lW)+left+right)/12.-lM)/range);
   blend=max(cover,thin*thin*mix(.75,.4,near)*edgeMix);
   // Weighted by brightness, so one hot glint cannot wash out the pixel next to it.
   vec3 cP=level?(first?cS:cN):(first?cW:cE);
   float wM=(1.-blend)/(1.+dot(cM,vec3(.33))),wP=blend/(1.+dot(cP,vec3(.33)));
   color=(cM*wM+cP*wP)/(wM+wP);
  }
  // Micro contrast belongs to close views. Far out it only lifts stair steps and moire.
  if(near>0.){
   vec3 mean=.25*(cN+cS+cE+cW);
   // Without AO, reuse the colour gradient to reject silhouette overshoot.
   float guard=useAO?1.-smoothstep(4.,24.,edgeJump):1.-smoothstep(.09,.35,length(cM-mean));
   color=max(color+near*(1.-blend)*clamp((cM-mean)*sharp*guard,vec3(-.023),vec3(.033)),vec3(0.));
  }
  color*=max(.38,1.-occ*aoGain);
  // Keep bright hardware out of the lamp halo and bound its energy.
  color+=.026*bloomGain*(bloom/(1.+.21*bloom))*(1.-.82*smoothstep(.4,1.2,min(color.r,min(color.g,color.b))));
  color*=1.-vigGain*dot(v-.5,v-.5);
  color*=1.-dim*(1.-smoothstep(.5,1.6,max(color.r,color.g)));
  color*=exposure*vec3(1.+temp,1.,1.-temp);
  color=max(color+(color-.18)*(contrast-1.)*smoothstep(0.,.09,color),vec3(0.));
  // gentle highlight rolloff without lifting blacks
  // Blend a fitted ACES film curve around middle gray. Keep headroom
  // for neutral dielectric glints and preserve low-end label contrast.
  vec3 x=color*.78;
  vec3 film=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);
  vec3 shoulder=max(vec3(0.),color-.6);
  color=mix(min(color,vec3(.6))+shoulder/(1.+2.5*shoulder),film,.32);
  color+=min(color,vec3(.15))*(ign-.5)*.009;
  #ifdef GATHER
  // Averaged as the eye sees it: small dark print on a white plate keeps its weight, as does white print on black.
  gl_FragColor=vec4(LinearTosRGB(vec4(color,1.)).rgb,weight);
  #else
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
  #endif
 }`});
 // One oversized triangle avoids duplicate fragment quads along a diagonal.
 const screen=new T.BufferGeometry();
 screen.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 screen.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2));
 post.add(new T.Mesh(screen,mat));
 prepareBloom(screen);
 prepareSamples(screen,mat);
 initGpuProfiler()
}
// ---- Multiscale 2-level HDR Bloom pyramid (1/4 + 1/8 separable Gaussian) ----
let bloomQ1=null,bloomQ2=null,bloomE1=null,bloomE2=null,bloomPre=null,bloomBlur=null,bloomReady=false;
window.EV_BLOOM_PYRAMID=true;
function prepareBloom(screen){
 const vs='precision highp float;varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const preMat=new T.ShaderMaterial({precision:'highp',depthTest:false,depthWrite:false,uniforms:{src:{value:null},inv:{value:new T.Vector2()}},vertexShader:vs,fragmentShader:`
  precision highp float;varying vec2 v;uniform sampler2D src;uniform vec2 inv;
  vec3 filt(vec2 p){
   vec3 c=texture2D(src,p).rgb;
   float pk=max(c.r,max(c.g,c.b));
   float k=smoothstep(1.04,1.95,pk);
   return min(max(c-1.0,vec3(0.)),vec3(5.))*k;
  }
  void main(){
   vec3 s=.25*(filt(v+vec2(-inv.x,-inv.y))+filt(v+vec2(inv.x,-inv.y))+filt(v+vec2(-inv.x,inv.y))+filt(v+vec2(inv.x,inv.y)));
   gl_FragColor=vec4(s,1.);
  }`});
 const blurMat=new T.ShaderMaterial({precision:'highp',depthTest:false,depthWrite:false,uniforms:{src:{value:null},step:{value:new T.Vector2()}},vertexShader:vs,fragmentShader:`
  precision highp float;varying vec2 v;uniform sampler2D src;uniform vec2 step;
  void main(){
   vec3 c=texture2D(src,v).rgb*.227027;
   c+=(texture2D(src,v+step*1.3846).rgb+texture2D(src,v-step*1.3846).rgb)*.316216;
   c+=(texture2D(src,v+step*3.2308).rgb+texture2D(src,v-step*3.2308).rgb)*.070270;
   gl_FragColor=vec4(c,1.);
  }`});
 bloomPre=new T.Scene();bloomPre.add(new T.Mesh(screen,preMat));
 bloomBlur=new T.Scene();bloomBlur.add(new T.Mesh(screen,blurMat));
 bloomReady=true;
}
function disposeBloom(){
 for(const t of [bloomQ1,bloomQ2,bloomE1,bloomE2])if(t){if(renderer.getRenderTarget()===t)renderer.setRenderTarget(null);t.dispose();}
 bloomQ1=bloomQ2=bloomE1=bloomE2=null;
}
function ensureBloomTargets(w,h){
 const qw=Math.max(4,w>>2),qh=Math.max(4,h>>2),ew=Math.max(4,w>>3),eh=Math.max(4,h>>3);
 const mk=(tw,th)=>new T.WebGLRenderTarget(tw,th,{type:postHDR?T.HalfFloatType:T.UnsignedByteType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,generateMipmaps:false});
 if(!bloomQ1||bloomQ1.width!==qw||bloomQ1.height!==qh){
  disposeBloom();
  bloomQ1=mk(qw,qh);bloomQ2=mk(qw,qh);bloomE1=mk(ew,eh);bloomE2=mk(ew,eh);
 }
}
function runBloomPyramid(){
 const u=post?.children[0]?.material.uniforms;
 if(!u)return;
 const spec=graphicsSpec();
 const want=bloomReady&&window.EV_BLOOM_PYRAMID!==false&&quality&&postHDR&&spec.bloomPy&&u.glow.value>.5&&u.bloomGain.value>.005&&rt;
 if(!want){u.useBloomPy.value=0;return}
 ensureBloomTargets(rt.width,rt.height);
 const pm=bloomPre.children[0].material.uniforms,bm=bloomBlur.children[0].material.uniforms;
 pm.src.value=rt.texture;pm.inv.value.set(1/rt.width,1/rt.height);
 if(!freshPass(bloomQ1,bloomPre,quadCam)){u.useBloomPy.value=0;return}
 bm.src.value=bloomQ1.texture;bm.step.value.set(1/bloomQ1.width,0);
 freshPass(bloomQ2,bloomBlur,quadCam);
 bm.src.value=bloomQ2.texture;bm.step.value.set(0,1/bloomQ1.height);
 freshPass(bloomQ1,bloomBlur,quadCam);
 // Eighth-res wide optical scatter
 bm.src.value=bloomQ1.texture;bm.step.value.set(1.5/bloomE1.width,0);
 freshPass(bloomE2,bloomBlur,quadCam);
 bm.src.value=bloomE2.texture;bm.step.value.set(0,1.5/bloomE1.height);
 freshPass(bloomE1,bloomBlur,quadCam);
 u.bloomTexQ.value=bloomQ1.texture;u.bloomTexE.value=bloomE1.texture;u.useBloomPy.value=1;
}
// ---- Local Reflection Probe (Ultra only, deferred 128px 1-bounce bake — never stalls first paint or camera orbit) ----
let probeCubeRT=null,probeCam=null,localProbeTex=null,probeDirty=true,probeBakedVer=-1,probeTimer=0,probeFirstDone=false;
window.EV_PROBE_ENABLED=true;
function disposeLocalProbe(){
 if(probeTimer){clearTimeout(probeTimer);probeTimer=0}
 if(scene&&scene.environment===localProbeTex)scene.environment=quality?studio:null;
 if(localProbeTex){localProbeTex.dispose();localProbeTex=null}
 if(probeCubeRT){probeCubeRT.dispose();probeCubeRT=null}
 probeCam=null;probeDirty=true;probeBakedVer=-1;
}
function invalidateLocalProbe(){probeDirty=true}
function scheduleLocalProbe(){
 const spec=graphicsSpec();
 const want=quality&&postHDR&&spec.probe&&window.EV_PROBE_ENABLED!==false&&studio&&typeof scene!=='undefined'&&scene;
 if(!want){
  if(localProbeTex)disposeLocalProbe();
  return;
 }
 const ver=sceneVersion-footVersion;
 if(!probeDirty&&localProbeTex&&probeBakedVer===ver)return;
 if(probeTimer)return;
 const delay=probeFirstDone?180:350;
 probeTimer=setTimeout(()=>{probeTimer=0;bakeLocalProbeNow()},delay);
}
function bakeLocalProbeNow(){
 const spec=graphicsSpec();
 const want=quality&&postHDR&&spec.probe&&window.EV_PROBE_ENABLED!==false&&studio&&typeof scene!=='undefined'&&scene;
 if(!want)return;
 probeDirty=false;probeBakedVer=sceneVersion-footVersion;probeFirstDone=true;
 if(!probeCubeRT){
  probeCubeRT=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  probeCam=new T.CubeCamera(12,3200,probeCubeRT);
  probeCam.position.set(380,-680,145);
 }
 const wasBg=scene.background,wasRT=renderer.getRenderTarget(),wasAuto=renderer.autoClear,wasSh=renderer.shadowMap.enabled;
 try{
  if(window._evStudioHdr)scene.background=window._evStudioHdr;
  scene.environment=studio;
  renderer.autoClear=true;
  renderer.shadowMap.enabled=false;
  probeCam.update(renderer,scene);
  const pm=new T.PMREMGenerator(renderer);
  const nextTex=pm.fromCubemap(probeCubeRT.texture).texture;
  pm.dispose();
  if(localProbeTex)localProbeTex.dispose();
  localProbeTex=nextTex;
  scene.environment=localProbeTex;
  dirty=true;
 }catch{
  scene.environment=studio;
 }finally{
  scene.background=wasBg;
  renderer.shadowMap.enabled=wasSh;
  renderer.autoClear=wasAuto;
  renderer.setRenderTarget(wasRT);
 }
}
function syncLocalProbe(){scheduleLocalProbe()}
// ---- Non-blocking WebGL2 GPU Timer Query & Frame Profiler ----
let gpuExt=null,gpuQPool=[],gpuMsHist=[],cpuMsHist=[],frameStartT=0;
function initGpuProfiler(){
 try{
  const gl=renderer?.getContext?.();
  if(gl&&renderer.capabilities.isWebGL2)gpuExt=gl.getExtension('EXT_disjoint_timer_query_webgl2');
 }catch{gpuExt=null}
}
function pollGpuQueries(){
 if(!gpuExt||!gpuQPool.length)return;
 const gl=renderer.getContext();
 if(gl.getParameter(gpuExt.GPU_DISJOINT_EXT)){
  while(gpuQPool.length)gl.deleteQuery(gpuQPool.pop());
  return;
 }
 while(gpuQPool.length){
  const q=gpuQPool[0];
  if(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))break;
  gpuQPool.shift();
  const ns=gl.getQueryParameter(q,gl.QUERY_RESULT);
  gl.deleteQuery(q);
  if(ns>0&&ns<5e8){gpuMsHist.push(ns/1e6);if(gpuMsHist.length>60)gpuMsHist.shift()}
 }
}
function beginGpuFrame(){
 frameStartT=performance.now();
 pollGpuQueries();
 if(!gpuExt||gpuQPool.length>=4)return null;
 const gl=renderer.getContext(),q=gl.createQuery();
 if(!q)return null;
 gl.beginQuery(gpuExt.TIME_ELAPSED_EXT,q);
 return q;
}
function endGpuFrame(q){
 const dt=performance.now()-frameStartT;
 if(dt>=0&&dt<500){cpuMsHist.push(dt);if(cpuMsHist.length>60)cpuMsHist.shift()}
 if(!q||!gpuExt)return;
 const gl=renderer.getContext();
 gl.endQuery(gpuExt.TIME_ELAPSED_EXT);
 gpuQPool.push(q);
}
window.EV_PERF_STATS=()=>{
 pollGpuQueries();
 const pct=(arr,p)=>{if(!arr.length)return null;const s=[...arr].sort((a,b)=>a-b);return +s[Math.min(s.length-1,Math.floor(s.length*p))].toFixed(2)};
 const spec=graphicsSpec(),info=renderer?.info||{};
 return {
  tier:quality?graphicsCfg.qualityTier:'low',
  effectiveSpec:spec,
  gpuTimerSupported:!!gpuExt,
  gpuMsP50:pct(gpuMsHist,.5),gpuMsP95:pct(gpuMsHist,.95),gpuSamples:gpuMsHist.length,
  cpuMsP50:pct(cpuMsHist,.5),cpuMsP95:pct(cpuMsHist,.95),
  bloomPyramidActive:!!(post?.children[0]?.material.uniforms.useBloomPy.value>.5),
  localProbeActive:!!(localProbeTex&&scene?.environment===localProbeTex),
  accumCount:sampleCount,accumMax:spec.accum,
  canvas:renderer?[renderer.domElement.width,renderer.domElement.height]:[],
  shadowMap:lamp?.shadow.mapSize.x||0,
  msaaSamples:rt?.samples||0,
  render:info.render||{},memory:info.memory||{}
 };
};
function fitPixels(){
 if(typeof renderer==='undefined'||!renderer||typeof cv==='undefined'||!cv)return;
 const area=Math.max(1,cv.clientWidth*cv.clientHeight);
 const spec=graphicsSpec(),dpr=window.devicePixelRatio||1;
 const ratio=Math.min(spec.cap,Math.max(dpr,spec.floor),Math.sqrt(spec.pixels/area));
 if(Math.abs(renderer.getPixelRatio()-ratio)>.001)renderer.setPixelRatio(ratio)
}
function qualityMode(fromConfig=false){
 // Preserve legacy callers which assign the boolean and then invoke qualityMode().
 if(!fromConfig&&quality!==graphicsLastQuality)graphicsCfg.qualityTier=quality?'high':'low';
 if(!postReady||typeof renderer==='undefined'||!renderer||typeof scene==='undefined'||!scene||!lamp)return;
 quality=graphicsLastQuality=graphicsCfg.qualityTier!=='low'&&qualityAllowed;
 syncPostTarget();
 lamp.shadow.normalBias=quality?.52:.95;
 lamp.shadow.bias=quality?-.000085:-.00016;
 const spec=graphicsSpec();
 if(lamp.shadow.mapSize.x!==spec.shadow||lamp.shadow.mapSize.y!==spec.shadow){
  lamp.shadow.map?.dispose();lamp.shadow.map=null;
  lamp.shadow.mapSize.set(spec.shadow,spec.shadow);
 }
 const button=typeof document!=='undefined'?document.getElementById('quality'):null;
 if(button)button.textContent='Graphics · '+({low:'Low',med:'Medium',high:'High',ultra:'Ultra'}[quality?graphicsCfg.qualityTier:'low']);
 // Without HDR reflections, use the existing specular materials on metals.
 // Their diffuse component keeps screws and brass readable in the LDR path.
 for(const [mesh,hi,lo] of catalog){
  mesh.material=quality&&(studio||!(hi.metalness>.5))?hi:lo;
  if(hi.userData?.anisoMetal&&'anisotropy' in hi)hi.anisotropy=quality?(graphicsCfg.qualityTier==='ultra'?.65:graphicsCfg.qualityTier==='high'?.48:0):0;
 }
 if(!spec.bloomPy)disposeBloom();
 if(!spec.probe)disposeLocalProbe();else invalidateLocalProbe();
 scene.environment=quality?(localProbeTex||studio):null;renderer.shadowMap.type=T.PCFShadowMap;
 if(typeof window._evSyncWorkbench==='function')window._evSyncWorkbench();
 window._evApplyGraphics(undefined,true);
 lamp.shadow.needsUpdate=renderer.shadowMap.needsUpdate=shadowDirty=dirty=true;
 spinKey='';
 if(typeof W!=='undefined'&&W&&typeof resize==='function')resize();
 try{localStorage.setItem('evQualityTier',graphicsCfg.qualityTier);localStorage.setItem('evQuality',graphicsCfg.qualityTier==='low'?'0':'1')}catch{}
}
const graphicsTones={
 standard:{aoMult:1,sharp:.16,contrast:1,vig:.082,temp:0,bloomMult:1},
 crisp:{aoMult:1.32,sharp:.28,contrast:1.05,vig:.02,temp:-.02,bloomMult:.9},
 cinematic:{aoMult:1.18,sharp:.14,contrast:1.13,vig:.16,temp:.03,bloomMult:1.45},
 soft:{aoMult:.78,sharp:.07,contrast:.93,vig:.04,temp:.04,bloomMult:.85}
};
const graphicsLights={
 studio:{key:0xfff8ef,fill:0xe4efff,sky:0xffffff,ground:0xe3e5ed,elev:Math.atan2(1970,Math.hypot(1100,880))*180/Math.PI,temp:0,bloom:1},
 workshop:{key:0xffdcb0,fill:0xffebd0,sky:0xfff4e2,ground:0xd4c4ae,elev:41,keyPower:2.03,fillPower:.36,hemiPower:.62,temp:.025,bloom:1},
 lab:{key:0xf2f8ff,fill:0xdceeff,sky:0xffffff,ground:0xe8eef5,elev:62,keyPower:2.08,fillPower:.52,hemiPower:.78,temp:-.012,bloom:1},
 night:{key:0xffe2bc,fill:0x6d8ec4,sky:0xc9dbff,ground:0x404b62,elev:54,keyPower:1.75,fillPower:.18,hemiPower:.24,temp:.012,bloom:2.1}
};
// Partial updates retain all other settings; pre-init calls only cache validated values.
window._evApplyGraphics=function(cfg,fromMode=false){
 const previousTier=graphicsCfg.qualityTier;
 if(cfg&&typeof cfg==='object'){
  const choices={qualityTier:graphicsTiers,lighting:Object.keys(graphicsLights),shaderTone:Object.keys(graphicsTones),aoLevel:['off','normal','deep'],bloomLevel:['off','normal','strong']};
  for(const [key,list] of Object.entries(choices))if(list.includes(cfg[key]))graphicsCfg[key]=cfg[key];
  if(typeof cfg.exposure==='number'&&Number.isFinite(cfg.exposure))graphicsCfg.exposure=Math.max(.75,Math.min(1.25,cfg.exposure));
  if(typeof cfg.keyAngle==='number'&&Number.isFinite(cfg.keyAngle))graphicsCfg.keyAngle=Math.max(0,Math.min(360,cfg.keyAngle));
 }
 if(!postReady||typeof renderer==='undefined'||!renderer||typeof scene==='undefined'||!scene||!lamp)return window._evGetGraphicsState();
 if(!fromMode&&(previousTier!==graphicsCfg.qualityTier||quality!==(graphicsCfg.qualityTier!=='low'&&qualityAllowed))){qualityMode(true);return window._evGetGraphicsState()}
 const cfgNow=graphicsCfg,tone=graphicsTones[cfgNow.shaderTone],look=graphicsLights[cfgNow.lighting];
 const lights=window._evLights||{},key=lights.key||lamp;
 const fill=lights.fill||scene.children.find(l=>l.isDirectionalLight&&l!==key);
 const hemi=lights.hemi||scene.children.find(l=>l.isHemisphereLight);
 const scale=quality?1:cfgNow.exposure;
 key.color.setHex(look.key);key.intensity=(look.keyPower??(quality?(studio?2.03:2.27):1.81))*scale;
 if(fill){fill.color.setHex(look.fill);fill.intensity=(look.fillPower??(quality?.39:.46))*scale}
 if(hemi){hemi.color.setHex(look.sky);hemi.groundColor.setHex(look.ground);hemi.intensity=(look.hemiPower??(quality?(studio?.65:1.14):.94))*scale}
 // The direct LDR path has no post pass. Reflect the look in the key/fill ratio.
 if(!quality){
  key.intensity*=tone.contrast;
  key.color.r*=1+tone.temp;key.color.b*=1-tone.temp;
  if(fill)fill.intensity/=tone.contrast;
  if(hemi)hemi.intensity/=tone.contrast;
 }
 const angle=cfgNow.keyAngle*Math.PI/180,radius=Math.hypot(1100,880);
 const x=480+radius*Math.cos(angle),y=-370+radius*Math.sin(angle),z=radius*Math.tan(look.elev*Math.PI/180);
 const moved=Math.abs(key.position.x-x)+Math.abs(key.position.y-y)+Math.abs(key.position.z-z)>.001;
 if(moved){
  key.position.set(x,y,z);key.target.position.set(480,-370,0);
  key.updateMatrixWorld(true);key.target.updateMatrixWorld(true);
  shadowDirty=true;key.shadow.needsUpdate=true;spinKey='';
  // Initial mode selection precedes camera sizing; the first full frame finds patches later.
  if(typeof findPatches==='function'&&typeof G!=='undefined'&&G?.shaft&&G?.pedal&&G?.link&&typeof W!=='undefined'&&W&&typeof H!=='undefined'&&H&&typeof px!=='undefined'&&px)findPatches();
 }
 if(typeof ledLights!=='undefined'&&ledLights){
  const scale={off:0,normal:1.55,strong:2.75}[cfgNow.bloomLevel];
  for(const halo of [ledLights.ctrlHalo,ledLights.ssrHalo,...Object.values(ledLights.lampHalos)]){
   halo.scale.setScalar(halo.userData.size*scale);
   halo.updateMatrixWorld();
   halo.material.opacity=scale===0?0:Math.min(1,(halo.userData.size===42?.38:.72)*scale);
  }
 }
 const u=post?.children[0]?.material.uniforms;
 if(u){
  u.aoTaps.value=graphicsSpec().ao;
  u.aoGain.value=({off:0,normal:1.45,deep:2.15}[cfgNow.aoLevel])*tone.aoMult;
  u.bloomGain.value=({off:0,normal:2.1,strong:5.6}[cfgNow.bloomLevel])*Math.min(1.65,tone.bloomMult*look.bloom);
  u.sharp.value=tone.sharp;u.vigGain.value=tone.vig;u.exposure.value=cfgNow.exposure;
  u.contrast.value=tone.contrast;u.temp.value=tone.temp+look.temp;
 }
 fuseFx?.optics(cfgNow.bloomLevel);
 // qualityMode already synced materials through _evSyncWorkbench on tier changes.
 if(!fromMode)syncBenchQuality(false);
 invalidateLocalProbe();
 dirty=true;
 return window._evGetGraphicsState()
};
window._evGetGraphicsState=()=>({
 ...graphicsCfg,quality,qualityAllowed,ready:postReady&&!!lamp,effectiveTier:quality?graphicsCfg.qualityTier:'low',
 hdr:quality&&postHDR,aoTaps:quality&&postReady?graphicsSpec().ao:0,samples:rt?.samples||0,
 shadowMapSize:lamp?.shadow.mapSize.x||0,
 pixelRatio:typeof renderer!=='undefined'&&renderer?renderer.getPixelRatio():null
});
if(typeof document!=='undefined'){
 const button=document.getElementById('quality');
 if(button)button.onclick=()=>{
  window._evApplyGraphics({qualityTier:quality?'low':'high'});
  if(postReady&&!qualityAllowed&&typeof warn==='function')warn('High graphics unavailable on this device')
 }
}
// The only display conversion is the post shader writing to the canvas.
const checkedTargets=new WeakSet();
function forgetTarget(event){checkedTargets.delete(event.target)}
function freshPass(target,world,camera){
 renderer.setRenderTarget(target);
 if(target&&!checkedTargets.has(target)){
  const gl=renderer.getContext();
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
   renderer.setRenderTarget(null);qualityAllowed=quality=false;qualityMode(true);
   renderer.clear();renderer.render(scene,cam);return false
  }
  target.addEventListener('dispose',forgetTarget);
  checkedTargets.add(target)
 }
 // A solid scene background forces a clear in Three even with autoClear off.
 // The opaque post triangle overwrites every pixel without reading depth.
 if(world===scene&&!world.background?.isColor)renderer.clear(true,true,false);
 const auto=renderer.autoClear;renderer.autoClear=false;
 const overview=world===scene&&px*cv.width/W<1.05;
 if(overview)selectWireView(true);
 try{renderer.render(world,camera)}finally{if(overview)selectWireView(false);renderer.autoClear=auto}
 return true
}
let shadowAt=-Infinity,glowGroups;
function lampsLit(){
 // physics.js updates the lamp, PLC output, SSR, supply and relay groups.
 glowGroups??=Object.keys(G).filter(k=>/^(L|P0|ssr$|ctrlLed$|pwr[01]$|relay[01][0-3]$)/.test(k)).map(k=>G[k]);
 for(let i=0;i<glowGroups.length;i++)if(glowGroups[i].userData.on)return true;
 return false
}
function syncShadows(){
 const map=renderer.shadowMap;
 if(!footShadow&&!shadowDirty&&!map.needsUpdate)return;
 const now=performance.now();
 if(footShadow){footShadow=false;map.needsUpdate=true}
 if(map.needsUpdate)sceneVersion++;
 shadowDirty ||= map.needsUpdate;
 // Only moving casters invalidate the directional map. A camera orbit alone
 // reuses it. Flush the last pending pose even if animation ends mid-interval.
 map.needsUpdate=shadowDirty&&(now-shadowAt>=55||!lamp.shadow.map||lamp.shadow.needsUpdate||!sceneInMotion());
 if(map.needsUpdate){shadowDirty=false;shadowAt=now}
}
function drawFrame(){
 const q=beginGpuFrame();
 try{
  fuseFx?.optics(graphicsCfg.bloomLevel);
  syncShadows();syncBatches();prepareScenery();syncLocalProbe();
  restartSamples();
  if(!quality){freshPass(null,scene,cam);return}
  // Same projection, depth grid, AO footprint and transfer function even on release.
  const w=Math.max(1,cv.width),h=Math.max(1,cv.height);
  if(rt.width!==w||rt.height!==h)rt.setSize(w,h);
  if(freshPass(rt,scene,cam))composite()
 }finally{endGpuFrame(q)}
}
function composite(){
 lookOfFrame();runBloomPyramid();freshPass(null,post,quadCam)
}
// The close-up windows share these uniforms and set their own, so every pass over the main picture sets them again.
function lookOfFrame(){
 const w=cv.width,h=cv.height,u=post.children[0].material.uniforms;
 u.inv.value.set(1/w,1/h);u.pitch.value=Math.max(.0001,px*w/W);
 u.dim.value=arcDim;u.glow.value=+(arcs.length>0||fuseFx?.heat()>.15||lampsLit());
 return u
}
// ---- Supersampling at rest ----
// Anything that moves is drawn once per frame, plain, straight to the canvas. When the picture has come to rest its
// finished frame is averaged with four more, each shifted by a part of a pixel (rotated grid), one per tick. A sixth
// pass puts the unshifted frame back into rt: depth look-ups, outlines and shaft patches need the exact grid. After
// that nothing is drawn. Every new frame starts over, so nothing old is ever mixed into it.
// 10-point subpixel grid: first 4 match the classic rotated grid (Med), 6 for High, 10 for Ultra.
const SAMPLE_GRID=[[-.375,-.125],[.125,-.375],[.375,.125],[-.125,.375],[-.25,.25],[.25,-.25],[-.42,.32],[.42,-.32],[.06,.44],[-.06,-.44]];
let accum=null,gather=null,present=null,sampleCount=0,sampleShifted=false,sampleOff=false;
let sampleAt=0,sampleView='',sampleChange=-1e9,sampleHold=120;
function prepareSamples(screen,mat){
 // The same look as on the canvas, laid over the mean so far with the weight of one sample.
 const over=new T.ShaderMaterial({precision:'highp',defines:{GATHER:''},vertexShader:mat.vertexShader,fragmentShader:mat.fragmentShader,depthTest:false,depthWrite:false,transparent:true});
 over.uniforms=mat.uniforms;
 gather=new T.Scene();gather.add(new T.Mesh(screen,over));
 present=new T.Scene();present.add(new T.Mesh(screen,new T.ShaderMaterial({uniforms:{mean:{value:null}},depthTest:false,depthWrite:false,vertexShader:mat.vertexShader,
  fragmentShader:`precision highp float;
  uniform sampler2D mean;
  void main(){gl_FragColor=vec4(texelFetch(mean,ivec2(gl_FragCoord.xy),0).rgb,1.);}`})))
}
function dropSamples(){
 if(accum){if(renderer.getRenderTarget()===accum)renderer.setRenderTarget(null);accum.dispose();accum=null}
 sampleCount=0;sampleShifted=false
}
// A frame was drawn anew. Camera moves are refined as soon as they end. Parts and lamps that change again and again
// under a still camera (a blinking turn signal) keep the plain frame, or the picture would swap looks at every blink.
function restartSamples(){
 sampleCount=0;sampleShifted=false;
 if(typeof W==='undefined'||!W)return;
 const now=performance.now(),view=viewSign()+','+W+','+H+','+cv.width+','+cv.height;
 if(view!==sampleView){sampleView=view;sampleAt=Math.max(now+60,sampleHold>500?sampleChange+sampleHold:0);return}
 const gap=now-sampleChange;sampleChange=now;
 if(gap>1700)sampleHold=120;else if(gap>130)sampleHold=950;
 sampleAt=now+sampleHold
}
function sampleTarget(){
 const w=cv.width,h=cv.height;
 if(accum){if(accum.width!==w||accum.height!==h)accum.setSize(w,h);return accum}
 // Holds finished display values, so eight bits per channel are enough.
 accum=new T.WebGLRenderTarget(w,h,{type:T.UnsignedByteType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false,generateMipmaps:false});
 renderer.setRenderTarget(accum);
 const gl=renderer.getContext();
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){sampleOff=true;dropSamples()}
 renderer.setRenderTarget(null);return accum
}
function gatherSample(){
 const u=lookOfFrame();runBloomPyramid();u.weight.value=1/++sampleCount;u.turn.value=(sampleCount-1)*.618;
 // The samples themselves resolve what is thinner than a pixel; only a trace of the spread is needed on top.
 u.edgeMix.value=.3;
 try{freshPass(accum,gather,quadCam)}finally{u.weight.value=u.edgeMix.value=1;u.turn.value=0}
}
// The camera is shifted for this one draw only. Picking never sees it.
function shiftedFrame(x,y){
 const m=cam.projectionMatrix.elements,a=m[12],b=m[13];
 m[12]=a+2*x/rt.width;m[13]=b+2*y/rt.height;sampleShifted=!!(x||y);
 try{return freshPass(rt,scene,cam)}finally{m[12]=a;m[13]=b}
}
function presentSamples(){
 present.children[0].material.uniforms.mean.value=accum.texture;freshPass(null,present,quadCam)
}
// Shaders are handed to the driver before the cable and terminal work, so both go on side by side.
function startCompile(){
 if(!quality||!rt)return;
 const was=renderer.getRenderTarget();
 renderer.setRenderTarget(rt);renderer.compile(scene,cam);renderer.setRenderTarget(null);renderer.compile(post,quadCam);renderer.compile(present,quadCam);if(sampleTarget()){renderer.setRenderTarget(accum);renderer.compile(gather,quadCam)}renderer.setRenderTarget(was)
}
// The outline shaders are used once, unseen, while the loading screen is still up.
function warmPasses(){
 if(!quality)return;
 const E=edgePass??=makeEdgePass(),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));
 const list=[E.paint,E.part,E.aim,E.near,E.seen].map(m=>{const q=new T.Mesh(g,m);q.frustumCulled=false;E.mask.add(q);return q});
 renderer.setRenderTarget(E.target);renderer.render(E.mask,cam);renderer.setRenderTarget(null);renderer.render(E.pass,quadCam);
 for(const q of list)E.mask.remove(q);g.dispose();sightDepth(1,1);
 // The spin-blur materials are first needed when the motor picks up speed.
 renderer.setRenderTarget(rt);renderer.compile(scene,cam);renderer.setRenderTarget(null)
}
// The picture is unchanged and only what lies over it is new: finish the kept image again.
function overlayFrame(){
 if(!quality||!rt||rt.width!==cv.width||rt.height!==cv.height)return false;
 if(sampleCount)presentSamples();else composite();
 drawEdge();return true
}
// A turning shaft or a moving pedal changes a small patch of the picture. Redraw that patch, with everything that
// reaches into it, on the same pixel grid; the rest of the kept image is still exact. Out of sight, it costs nothing.
let spinKey='',spinPatch=null,footPatch=null;
const ramp01=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
function shaftPatch(){
 const s=G.shaft,box=new T.Box3(),q=V(),inv=new T.Matrix4(),rel=new T.Matrix4();let r=0,y0=1e9,y1=-1e9;
 G.motor.updateMatrixWorld(true);s.updateMatrixWorld(true);inv.copy(s.matrixWorld).invert();
 s.traverse(m=>{
  if(!m.isMesh||!m.visible)return;m.geometry.boundingBox||m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;
  rel.multiplyMatrices(inv,m.matrixWorld);
  for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
   q.set(x,y,z).applyMatrix4(rel);
   r=Math.max(r,Math.hypot(q.x,q.z));y0=Math.min(y0,q.y);y1=Math.max(y1,q.y);
  }
 });
 if(r<=0)return null;
 for(const x of [-r,r])for(const y of [y0,y1])for(const z of [-r,r])box.expandByPoint(q.set(x,y,z).add(s.position).applyMatrix4(G.motor.matrixWorld).project(cam));
 return patchOf(box)
}
// Every place the pedal and its lever can take, and the shadow they throw as far down as the table, soft edge included.
function pedalPatch(){
 const box=new T.Box3(),q=V(),ray=lamp.target.position.clone().sub(lamp.position),TABLE=-12.25,PAD=12,list=[G.pedal,G.link,G.analogBrakePedal,G.analogBrakeLink].filter(Boolean),was=list.map(g=>g.rotation.x);
 for(let i=0;i<=4;i++){
  const press=.285*i/4;G.pedal.rotation.x=-press;G.link.rotation.x=linkAngle(press);
  if(G.analogBrakePedal&&G.analogBrakeLink){G.analogBrakePedal.rotation.x=-press;G.analogBrakeLink.rotation.x=linkAngle(press)}
  for(const g of list){
   g.updateMatrixWorld(true);
   g.traverse(m=>{
    if(!m.isMesh)return;m.geometry.boundingBox||m.geometry.computeBoundingBox();const {min,max}=m.geometry.boundingBox;
    for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){
     const c=V(x,y,z).applyMatrix4(m.matrixWorld),s=c.clone().addScaledVector(ray,Math.min(0,TABLE-c.z)/ray.z);
     for(const e of [c,s])for(const a of [-PAD,PAD])for(const b of [-PAD,PAD])box.expandByPoint(q.set(e.x+a,e.y+b,e.z).project(cam))
    }
   })
  }
 }
 list.forEach((g,i)=>{g.rotation.x=was[i];g.updateMatrixWorld(true)});
 return patchOf(box)
}
function patchOf(box){
 const k=cv.width/2,l=cv.height/2,x0=Math.max(0,Math.floor((box.min.x+1)*k)-2),x1=Math.min(cv.width,Math.ceil((box.max.x+1)*k)+2),b0=Math.max(0,Math.floor((box.min.y+1)*l)-2),b1=Math.min(cv.height,Math.ceil((box.max.y+1)*l)+2);
 return x1>x0&&b1>b0?[x0,b0,x1-x0,b1-b0]:null
}
function findPatches(){
 spinPatch=findPatch(shaftPatch(),[G.shaft],SPIN);footPatch=findPatch(pedalPatch(),[G.pedal,G.link,G.analogBrakePedal,G.analogBrakeLink].filter(Boolean),FOOT)
}
function findPatch(a,movers,layer){
 if(!a)return null;const pools=[];
 // The patch in css pixels, y down.
 const f=W/cv.width,x0=a[0]*f,x1=(a[0]+a[2])*f,y1=H-a[1]*f,y0=H-(a[1]+a[3])*f,M=new T.Matrix4(),S=new T.Sphere(),VP=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
 const turning=new Set();for(const g of movers)g.traverse(o=>turning.add(o));
 scene.traverse(o=>{
  if(o.isLight||o.isLine||o.isSprite){o.layers.enable(layer);return}
  if(!o.isMesh)return;
  let on=turning.has(o)||o.layers.test(cam.layers);
  if(on&&!turning.has(o)){
   const g=o.geometry,items=g.userData.items;
   if(items){
    let i0=Infinity,i1=-1;M.multiplyMatrices(VP,o.matrixWorld);
    for(const q of items)if(boxNear(wireBox(q.m),M.elements,x0,y0,x1,y1,2)){i0=Math.min(i0,q.first);i1=Math.max(i1,q.first+q.count)}
    on=i1>0;if(on)pools.push([g,i0,i1-i0])
   }else if(o.frustumCulled){
    if(!g.boundingSphere)g.computeBoundingSphere();
    S.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);const r=S.radius*px+2,c=S.center.applyMatrix4(VP),u=(c.x+1)*W/2,v=(1-c.y)*H/2;
    on=u+r>=x0&&u-r<=x1&&v+r>=y0&&v-r<=y1;
    // A ball round a whole panel reaches far past it: ask its box too, with room for screws that are out.
    if(on&&r>120){
     if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox,q=b.getCenter(V()),s=b.getSize(V());M.multiplyMatrices(VP,o.matrixWorld);
     on=boxNear({c:q.toArray(),h:s.multiplyScalar(.5).addScalar(40).toArray()},M.elements,x0,y0,x1,y1,2)
    }
   }
  }
  if(on)o.layers.enable(layer);else o.layers.disable(layer)
 });
 return {a,pools,layer}
}
// Shadows are cast by everything, also while only a patch of the picture is drawn.
let patchMask=0,patchPools=[];
function castWhole(){
 const map=renderer.shadowMap,cast=map.render;
 map.render=(lights,world,c)=>{
  if(!patchMask||!map.needsUpdate)return cast.call(map,lights,world,c);
  const part=c.layers.mask;c.layers.mask=patchMask;for(const [g] of patchPools)g.setDrawRange(0,Infinity);
  for(const q of wireViews)if(q.mesh.geometry===q.g)q.g.setDrawRange(0,Infinity);
  try{cast.call(map,lights,world,c)}finally{c.layers.mask=part;for(const [g,from,n] of patchPools)g.setDrawRange(from,n);if(wireViews.some(q=>q.mesh.geometry===q.g))selectWireView(true)}
 }
}
function drawPatch({a,pools,layer}){
 const mask=cam.layers.mask,target=rt;target.scissor.set(...a);target.scissorTest=true;cam.layers.set(layer);
 for(const [g,from,n] of pools)g.setDrawRange(from,n);patchMask=mask;patchPools=pools;
 try{return freshPass(target,scene,cam)}finally{cam.layers.mask=mask;patchMask=0;target.scissorTest=false;for(const [g] of pools)g.setDrawRange(0,Infinity)}
}
function spinFrame(edge,turned=true,foot=false){
 if(!quality||!rt||rt.width!==cv.width||rt.height!==cv.height||renderer.shadowMap.needsUpdate||foot&&(shadowDirty||!lamp.shadow.map)||sampleShifted)return false;
 const key=viewSign()+','+W+','+H+','+cv.width+','+(sceneVersion-footVersion);
 if(key!==spinKey){findPatches();spinKey=key}
 const spin=turned&&spinPatch,pedal=foot&&footPatch,limit=.45*cv.width*cv.height;
 if((spin&&spin.a[2]*spin.a[3]>limit)||(pedal&&pedal.a[2]*pedal.a[3]>limit))return false;
 if(turned)G.shaft.updateMatrixWorld(true);
 if(foot){
  G.pedal.updateMatrixWorld(true);G.link.updateMatrixWorld(true);sceneVersion++;footVersion++;
  const now=performance.now();
  if(footPatch&&footShadow&&(now-shadowAt>=55||!sceneInMotion())){footShadow=false;shadowAt=now;renderer.shadowMap.needsUpdate=true}
 }
 if(!spin&&!pedal)return !edge||overlayFrame();
 if((!spin||drawPatch(spin))&&(!pedal||drawPatch(pedal))){restartSamples();composite();drawEdge()}
 return true
}
// ui.js calls this on clean frames, one sample at a time. True when the canvas has been drawn again.
function refineFrame(){
 if(!quality||!rt||sampleOff||rt.width!==cv.width||rt.height!==cv.height)return false;
 const maxSamples=Math.min(SAMPLE_GRID.length,graphicsSpec().accum||0);
 if(maxSamples<=0)return false;
 const full=sampleCount>maxSamples;
 if(full&&!sampleShifted)return false;
 if(!full&&(performance.now()<sampleAt||document.hidden||shadowDirty||footShadow||renderer.shadowMap.needsUpdate||sceneInMotion())){
  // Interrupted halfway: the exact frame goes back before anyone reads its depth.
  if(sampleShifted)shiftedFrame(0,0);
  return false
 }
 if(full){shiftedFrame(0,0);return false}
 if(!sampleTarget())return false;
 if(!sampleCount)gatherSample();
 if(!shiftedFrame(...SAMPLE_GRID[sampleCount-1])){dropSamples();return true}
 gatherSample();presentSamples();return true
}
