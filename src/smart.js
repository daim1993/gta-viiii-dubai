'use strict';
// ---------- surfaces that know where they are ----------
// DM is a map of the ground round the player, one pixel a metre, that says how close a spot is to: a wall (red), bare sand (green),
// something growing or standing (blue) and the kerb (alpha). Every material reads it: grime gathers at the foot of a wall, sand
// drifts over the edge of the paving, leaves and damp stain the ground under a tree, tyres blacken the kerb.
const DMN=8,DMS=960;
U.dm={value:null};
const _dm=new Uint8Array(DMS*DMS*4),DMT=U.dm.value=new THREE.DataTexture(_dm,DMS,DMS,THREE.RGBAFormat);DMT.wrapS=DMT.wrapT=THREE.RepeatWrapping;DMT.minFilter=DMT.magFilter=THREE.LinearFilter;DMT.needsUpdate=true;
(()=>{const K=THREE.ShaderChunk,mark='// smart surface';if(K.lights_fragment_begin.includes(mark))return;
K.lights_pars_begin=`#if defined( USE_CLOUD ) && !defined( NO_SMART )
  uniform sampler2D uDm,uNs;
#endif\n`+K.lights_pars_begin;
K.lights_fragment_begin=`
#if defined( USE_CLOUD ) && !defined( NO_SMART )
{ ${mark}
  vec3 wp=transpose(mat3(viewMatrix))*(-vViewPosition)+cameraPosition,wn=transpose(mat3(viewMatrix))*normalize(nonPerturbedNormal);${TERR?'wp.y-=vTy;':''}
  vec4 D=texture2D(uDm,wp.xz/${DMS}.);float n1=texture2D(uNs,wp.xz*.043).r,n2=texture2D(uNs,mat2(.8,.6,-.6,.8)*wp.xz*.113+.4).r,n3=texture2D(uNs,mat2(.36,.93,-.93,.36)*wp.xz*.171).r,n=clamp((n1*.45+n2*.35+n3*.2-.22)*1.8,0.,1.);
  float gr=1.-smoothstep(.32,.7,wp.y),up=smoothstep(.55,.8,wn.y),wl=1.-smoothstep(.25,.6,abs(wn.y)),q;vec3 c=material.diffuseContribution;
  // the ground: soot and damp by the wall, a tide line of dirt, sand blown over the edge, leaf stains, rubber at the kerb
  q=up*gr*smoothstep(n*.75+.12,n*.75+.62,D.r);c*=mix(vec3(1.),vec3(.42,.38,.34),q*.9);
  q=up*gr*(smoothstep(.05,.12,abs(D.r-.30-n*.35))-1.)*-step(.05,D.r);c*=1.-.16*q*n2*2.;
  q=up*gr*smoothstep(n*.80+.10,n*.80+.42,D.g);c=mix(c,vec3(.60,.45,.29)*(.86+.3*n2),q*.8);
  q=up*gr*smoothstep(n*.8+.1,n*.8+.6,D.b);c*=mix(vec3(1.),vec3(.60,.58,.42),q*.75);
  q=up*gr*smoothstep(n*.7+.2,n*.7+.7,D.a);c*=1.-.30*q;
  // anything lying flat above the ground collects a film of dust
  c=mix(c,vec3(.42,.33,.24),up*(1.-gr)*.13*smoothstep(.35,.8,n));
  // walls: splashes and rising damp at the foot, long streaks below ledges
  float h=wp.y,s=texture2D(uNs,vec2((wp.x*wn.z-wp.z*wn.x)*.23,h*.012)).r,s2=texture2D(uNs,vec2((wp.x*wn.z-wp.z*wn.x)*.9,h*.03)).r;
  q=wl*smoothstep(1.7,.0,h-n*1.1);c*=mix(vec3(1.),vec3(.56,.50,.43),q*.8);
  c*=1.-wl*.20*smoothstep(.46,.72,s*.65+s2*.35)*smoothstep(-.2,1.,h);
  material.diffuseContribution=c;
}
#endif
`+K.lights_fragment_begin})();
const smartU=s=>{s.uniforms.uDm=U.dm;s.uniforms.uNs=U.noise};
{const b=beamU;window.surfU=s=>{b(s);smartU(s)}}
// ---- filling the map, a tile at a time
function dirtEdges(c,cols,out){const ox=c.i*TS,oz=c.j*TS,R=5.5;
  for(const o of cols){if(o.box){if(!(o.h>1.2)||o.lo>1)continue;const P=o.poly,n=P.length;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}
      x0=Math.max(0,Math.floor(x0-R-ox));x1=Math.min(TS-1,Math.ceil(x1+R-ox));z0=Math.max(0,Math.floor(z0-R-oz));z1=Math.min(TS-1,Math.ceil(z1+R-oz));
      for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){const X=ox+i+.5,Z=oz+j+.5;let d=1e9,ins=true;for(let k=0;k<n;k++){const a=P[k],b=P[(k+1)%n],ex=b[0]-a[0],ez=b[1]-a[1],px=X-a[0],pz=Z-a[1],L=ex*ex+ez*ez||1,t=clamp((px*ex+pz*ez)/L),q=(px-ex*t)**2+(pz-ez*t)**2;if(q<d)d=q;if(ex*pz-ez*px<0)ins=false}
        const v=ins?255:Math.max(0,255*(1-Math.sqrt(d)/R)),q=(j*TS+i)*4;if(v>out[q])out[q]=v}}
    else{const r=(o.tree||o.r<.6&&o.h>2)?2.6:1.7;const cx=o.x-ox,cz=o.z-oz;if(cx<-4||cz<-4||cx>TS+4||cz>TS+4)continue;for(let j=Math.max(0,Math.floor(cz-r));j<=Math.min(TS-1,Math.ceil(cz+r));j++)for(let i=Math.max(0,Math.floor(cx-r));i<=Math.min(TS-1,Math.ceil(cx+r));i++){const v=255*(1-hyp(i+.5-cx,j+.5-cz)/r),q=(j*TS+i)*4+2;if(v>out[q])out[q]=v}}}}
function*dirtTile(c){if(c.det)return;const ox=c.i*TS,oz=c.j*TS,out=c.dirt=new Uint8Array(TS*TS*4),M=3,W=TS/2+M*2,bare=new Float32Array(W*W),road=new Float32Array(W*W);
  // bare sand and roadway at 2 m, spread outwards a few metres
  for(let j=0;j<W;j++)for(let i=0;i<W;i++){const x=ox+(i-M)*2+1,z=oz+(j-M)*2+1,r=cover(x,z,0),s=cover(x,z,4),o=Math.max(cover(x,z,1),cover(x,z,2),cover(x,z,3));road[j*W+i]=r/255;bare[j*W+i]=Math.max(s,255-Math.max(r,s,o))/255}
  const blur=a=>{const b=new Float32Array(a.length);for(let p=0;p<2;p++){for(let j=0;j<W;j++)for(let i=0;i<W;i++){let s=0;for(let k=-1;k<=1;k++)s+=a[j*W+clamp(i+k,0,W-1)];b[j*W+i]=s/3}for(let j=0;j<W;j++)for(let i=0;i<W;i++){let s=0;for(let k=-1;k<=1;k++)s+=b[clamp(j+k,0,W-1)*W+i];a[j*W+i]=s/3}}return a};blur(bare);blur(road);yield;
  const at=(a,x,z)=>{const u=x/2-.5+M,v=z/2-.5+M,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j;return(a[j*W+i]*(1-f)+a[j*W+i+1]*f)*(1-g)+(a[(j+1)*W+i]*(1-f)+a[(j+1)*W+i+1]*f)*g};
  for(let j=0;j<TS;j++)for(let i=0;i<TS;i++){const b=at(bare,i+.5,j+.5),r=at(road,i+.5,j+.5),q=(j*TS+i)*4;out[q+1]=Math.min(255,b*400)*(1-smooth(.55,.9,b))*(1-.72*r);out[q+3]=255*4*r*(1-r)}
  yield;const nb=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const n=CELLS.get((c.i+a)*1e6+c.j+b);if(n&&(a||b)&&n.dirt)nb.push(n)}
  dirtEdges(c,c.cols,out);for(const n of nb){dirtEdges(c,n.cols,out);const l=c.cols.filter(o=>o.box?o.poly.some(p=>p[0]>n.i*TS-6&&p[0]<n.i*TS+TS+6&&p[1]>n.j*TS-6&&p[1]<n.j*TS+TS+6):0);if(l.length){dirtEdges(n,l,n.dirt);dirtPut(n)}}dirtPut(c)}
const _dq=[];
function dirtPut(c){const I=((c.i%DMN)+DMN)%DMN*TS,J=((c.j%DMN)+DMN)%DMN*TS;for(let j=0;j<TS;j++)_dm.set(c.dirt.subarray(j*TS*4,(j+1)*TS*4),((J+j)*DMS+I)*4);if(!_dq.some(q=>q[0]===I&&q[1]===J))_dq.push([I,J])}
// send only the tiles that changed to the graphics card
function dirtFlush(){if(!_dq.length)return;const p=renderer.properties.get(DMT);if(!p.__webglTexture||_dq.length>20){DMT.needsUpdate=true;_dq.length=0;return}const g=renderer.getContext();renderer.state.activeTexture(g.TEXTURE0);renderer.state.bindTexture(g.TEXTURE_2D,p.__webglTexture);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.pixelStorei(g.UNPACK_ALIGNMENT,4);g.pixelStorei(g.UNPACK_ROW_LENGTH,DMS);for(const[I,J]of _dq){g.pixelStorei(g.UNPACK_SKIP_PIXELS,I);g.pixelStorei(g.UNPACK_SKIP_ROWS,J);g.texSubImage2D(g.TEXTURE_2D,0,I,J,TS,TS,g.RGBA,g.UNSIGNED_BYTE,_dm)}g.pixelStorei(g.UNPACK_ROW_LENGTH,0);g.pixelStorei(g.UNPACK_SKIP_PIXELS,0);g.pixelStorei(g.UNPACK_SKIP_ROWS,0);_dq.length=0}
// ---- pictures that never repeat
// q>0: slabs. each slab on the ground takes a random slab from the picture (q across), with its own shade.
// q<0: bricks. patches of the picture shifted by whole bricks. q=0: sand, grass, asphalt: patches blended where they look most alike.
function noTile(q){const N=Math.abs(q).toFixed(1);return{
  pars:'vec2 ntA,ntB,ntX,ntY;float ntW,ntS;vec4 ntex(sampler2D t,vec2 u){vec4 a=textureGrad(t,u+ntA,ntX,ntY);if(ntW<.004)return a;vec4 b=textureGrad(t,u+ntB,ntX,ntY);return ntW>.996?b:mix(a,b,ntW);}\nvec2 nth(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}\n',
  map:q>0?`ntX=dFdx(vMapUv);ntY=dFdy(vMapUv);{vec2 ce=floor(vMapUv*${N}),r=nth(ce);ntA=floor(r*${N})/${N};ntW=0.;vec2 r2=nth(ce+37.);ntS=.93+.10*r2.x-.09*step(.95,r2.y);float lz=float(textureSize(map,0).x);vec3 m0=textureLod(map,vec2(.5),20.).rgb,m1=textureLod(map,(ce+.5)/${N}+ntA,log2(lz/${N})).rgb;ntS*=pow(dot(m0,vec3(1.))/max(.01,dot(m1,vec3(1.))),.7);}`
    :`ntX=dFdx(vMapUv);ntY=dFdy(vMapUv);{float k=texture2D(uN,vWp.xz*.0067).r*11.+texture2D(uN,vWp.zx*.019).r*6.,i=floor(k),f=k-i;ntA=nth(vec2(i,3.));ntB=nth(vec2(i+1.,3.));${q?`ntA=floor(ntA*${N})/${N};ntB=floor(ntB*${N})/${N};`:''}vec3 a=textureGrad(map,vMapUv+ntA,ntX,ntY).rgb,b=textureGrad(map,vMapUv+ntB,ntX,ntY).rgb;ntW=smoothstep(.25,.75,f-.5*dot(a-b,vec3(.6)));ntS=1.;${q?`vec2 br=floor(vMapUv*vec2(${N}*2.,${N}*4.));ntS=.92+.14*nth(br).x;`:''}}`}}
