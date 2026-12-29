'use strict';
// ---------- hills ----------
// The whole game is worked out on level ground: every height in the code is a height above the ground under it.
// The land itself is one height map (HF). The graphics card lifts every point of every model by the land below it, and
// tilts its shading to match, so roads, cars, people, rain and shadows all follow the hills without knowing about them.
// Cars feel the slope through hillPull and leave the ground over a sharp crest through crestLift.
const TERR=(()=>{try{return(localStorage.getItem('lowsun.map')||'dubai')!=='endless'}catch(e){return true}})();
const HF={x0:-5600,z0:-10000,c:typeof MOBILE!=='undefined'&&MOBILE?16:10,w:0,h:0,a:null,t:null};
HF.w=Math.ceil(18400/HF.c);HF.h=Math.ceil(16800/HF.c);
let RIG=null; // while a building is made: the level its floors keep, whatever the slope outside
function hAt(x,z){const a=HF.a;if(!a)return 0;let u=(x-HF.x0)/HF.c,v=(z-HF.z0)/HF.c;u=u<0?0:u>HF.w-2?HF.w-2:u;v=v<0?0:v>HF.h-2?HF.h-2:v;const i=u|0,j=v|0,f=u-i,g=v-j,k=j*HF.w+i;return(a[k]*(1-f)+a[k+1]*f)*(1-g)+(a[k+HF.w]*(1-f)+a[k+HF.w+1]*f)*g}
const _sl=[0,0];
function slopeAt(x,z){if(!HF.a){_sl[0]=_sl[1]=0;return _sl}const e=4;_sl[0]=(hAt(x+e,z)-hAt(x-e,z))/(2*e);_sl[1]=(hAt(x,z+e)-hAt(x,z-e))/(2*e);return _sl}
const rigUp=(x,y,z)=>RIG!==null&&y>.25?y+(RIG-hAt(x,z))*Math.min(1,y-.25):y;
// ---- the shader side
const HGL=TERR?`uniform highp sampler2D uTH;
vec3 landAt(vec2 p){vec2 g=clamp((p-vec2(${HF.x0.toFixed(1)},${HF.z0.toFixed(1)}))/${HF.c.toFixed(1)},vec2(0.),vec2(${HF.w-2}.,${HF.h-2}.));ivec2 i=ivec2(g);vec2 f=g-vec2(i);
  float a=texelFetch(uTH,i,0).r,b=texelFetch(uTH,i+ivec2(1,0),0).r,c=texelFetch(uTH,i+ivec2(0,1),0).r,d=texelFetch(uTH,i+ivec2(1,1),0).r;
  return vec3(mix(mix(a,b,f.x),mix(c,d,f.x),f.y),mix(b-a,d-c,f.y)/${HF.c.toFixed(1)},mix(c-a,d-b,f.x)/${HF.c.toFixed(1)});}\n`:'vec3 landAt(vec2 p){return vec3(0.);}\n';
if(TERR){
  const t=HF.t=new THREE.DataTexture(new Float32Array(HF.w*HF.h),HF.w,HF.h,THREE.RedFormat,THREE.FloatType);t.minFilter=t.magFilter=THREE.NearestFilter;t.clone=()=>t;t.needsUpdate=true;
  for(const k in THREE.ShaderLib)THREE.ShaderLib[k].uniforms.uTH={value:t};
  const K=THREE.ShaderChunk;
  K.logdepthbuf_pars_vertex+='\n#define LAND_ON\nvarying float vTy;\n'+HGL;
  K.logdepthbuf_pars_fragment+='\nvarying float vTy;\n';
  K.project_vertex=K.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;','\n#ifdef LAND_ON\nvec4 lndW=modelMatrix*mvPosition;vec3 lndH=landAt(lndW.xz);vTy=lndH.x;lndW.y+=vTy;\nmvPosition = viewMatrix * lndW;\n#else\nmvPosition = modelViewMatrix * mvPosition;\n#endif\n');
  K.worldpos_vertex=K.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;','worldPosition = modelMatrix * worldPosition;\n#ifdef LAND_ON\nworldPosition.y+=vTy;\n#endif\n');
  // normals lean with the slope under them
  K.defaultnormal_vertex=K.defaultnormal_vertex.replace('transformedNormal = normalMatrix * transformedNormal;',`
  #ifdef LAND_ON
  {vec4 q=vec4(position,1.);
  #ifdef USE_INSTANCING
  q=instanceMatrix*q;
  #endif
  vec3 s=landAt((modelMatrix*q).xz),wn=normalize(mat3(modelMatrix)*transformedNormal);wn.xz-=s.yz*wn.y;transformedNormal=mat3(viewMatrix)*wn;}
  #else
  transformedNormal = normalMatrix * transformedNormal;
  #endif
`);
  // what is on screen: test each thing where it really is
  const F=THREE.Frustum.prototype,S=new THREE.Sphere();F.intersectsObject=function(o){let b;if(o.boundingSphere!==undefined){if(o.boundingSphere===null)o.computeBoundingSphere();b=o.boundingSphere}else{const g=o.geometry;if(g.boundingSphere===null)g.computeBoundingSphere();b=g.boundingSphere}S.copy(b).applyMatrix4(o.matrixWorld);const y=hAt(S.center.x,S.center.z);S.center.y+=y;if(S.radius>20)S.radius*=1.25;return this.intersectsSphere(S)};
}
// ---- feeling the hills
function hillPull(c,dt){const s=slopeAt(c.x,c.z);c.slx=s[0];c.slz=s[1];const g=9.8*dt;if(Math.abs(s[0])+Math.abs(s[1])<.004)return;
  // brakes and a parked gearbox hold the car; a rolling one is pulled downhill
  if(c.v<1&&!c.thr&&(Math.abs(s[0])+Math.abs(s[1])<.7||c.hb))return;const st=s[0]*s[0]+s[1]*s[1],k=g/(1+st);c.vx-=s[0]*k;c.vz-=s[1]*k}
// how fast the land falls away under something moving: over a crest the ground drops quicker than gravity can follow
function crestLift(c,dt){const h=hAt(c.x,c.z),r=(h-(c.lndy??h))/dt;if(Math.abs(r)>90){c.lndy=h;c.lndr=0;return 0}const a=(r-(c.lndr??r));c.lndy=h;c.lndr=r;return a}
let camH=0;
// ---- small pieces for a surface that has to follow the land: no edge longer than M metres
function fineTris(V,T,M){const pts=V.map(p=>[p[0],p[1]]),mid=new Map(),M2=M*M,out=[],st=T.map(t=>[t[0],t[1],t[2]]),d=(a,b)=>(pts[a][0]-pts[b][0])**2+(pts[a][1]-pts[b][1])**2;let guard=0;
  while(st.length&&guard++<60000){const[a,b,c]=st.pop(),ab=d(a,b),bc=d(b,c),ca=d(c,a),m=Math.max(ab,bc,ca);if(m<=M2){out.push([a,b,c]);continue}
    const cut=(p,q)=>{const k=p<q?p*1e6+q:q*1e6+p;let i=mid.get(k);if(i===undefined){i=pts.length;pts.push([(pts[p][0]+pts[q][0])/2,(pts[p][1]+pts[q][1])/2]);mid.set(k,i)}return i};
    if(m===ab){const i=cut(a,b);st.push([a,i,c],[i,b,c])}else if(m===bc){const i=cut(b,c);st.push([a,b,i],[a,i,c])}else{const i=cut(c,a);st.push([a,b,i],[i,b,c])}}
  return[pts,out]}
