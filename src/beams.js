'use strict';
// ---------- headlights, tail lights and the police searchlight: real light on whatever it falls on, after dark only ----------
// Every lit surface asks the nearest cars how much of their beam reaches it. What stands in a beam is found on the ground plan
// (distance and height of the first thing in each direction), so cars, people, trees, poles and walls throw shadows away from the lamps.
const HN=MOBILE?6:16,HB=128,HA=1.12;
U.hn={value:0};U.ha={value:Array.from({length:HN},()=>new THREE.Vector4())};U.hb={value:Array.from({length:HN},()=>new THREE.Vector4())};U.hc={value:Array.from({length:HN},()=>new THREE.Vector4())};
U.hs={value:null};U.sp={value:new THREE.Vector4(0,-99,0,0)};U.st={value:new THREE.Vector4(0,1,0,0)};
const _hs=new Float32Array(HB*HN*4),_ht=U.hs.value=new THREE.DataTexture(_hs,HB,HN,THREE.RGBAFormat,THREE.FloatType);_ht.minFilter=_ht.magFilter=THREE.NearestFilter;_ht.needsUpdate=true;
const beamU=s=>{s.uniforms.uHn=U.hn;s.uniforms.uHa=U.ha;s.uniforms.uHb=U.hb;s.uniforms.uHc=U.hc;s.uniforms.uHs=U.hs;s.uniforms.uSp=U.sp;s.uniforms.uSt=U.st};
function beamChunks(){const K=THREE.ShaderChunk;if(K.lights_pars_begin.includes('uHn'))return;
  K.lights_pars_begin=`#ifdef USE_CLOUD
  uniform int uHn;uniform vec4 uHa[${HN}],uHb[${HN}],uHc[${HN}];uniform sampler2D uHs;uniform vec4 uSp,uSt;
  // how much of lamp i gets past the first thing in that direction; two neighbouring rays are blended for a soft edge
  float beamSee(int i,float a,float d,float y,float ly){float u=(a/${(2*HA).toFixed(3)}+.5)*${HB}.-.5,f=fract(u);int b=int(floor(u));float s=0.;for(int k=0;k<2;k++){vec4 q=texelFetch(uHs,ivec2(clamp(b+k,0,${HB-1}),i),0);
    float past=smoothstep(q.x+.12,q.x+.5,d),over=smoothstep(q.y-.12,q.y+.12,ly+(y-ly)*q.x/max(d,.1));s+=(1.-past*(1.-over))*(k==0?1.-f:f);}return s;}
  #endif\n`+K.lights_pars_begin;
  K.lights_fragment_begin+=`
  #if defined( USE_CLOUD ) && defined( RE_Direct )
  if(uHn>0||uSp.w>0.){vec3 wq=transpose(mat3(viewMatrix))*(-vViewPosition)+cameraPosition,wn=transpose(mat3(viewMatrix))*geometryNormal,wg=transpose(mat3(viewMatrix))*normalize(nonPerturbedNormal);${TERR?'wq.y-=vTy;':''}IncidentLight hl;hl.visible=true;
    for(int i=0;i<${HN};i++){if(i>=uHn)break;vec4 A=uHa[i],B=uHb[i],C=uHc[i];vec3 v=wq-A.xyz;float d2=dot(v.xz,v.xz);if(d2>2300.)continue;
      float fx=dot(v.xz,B.xy),sx=v.z*B.x-v.x*B.y;
      if(fx>-.2){
        // two lamps, one each side. low beam: brightest just under the horizon, cut off above it, wide and weak at the edges
        float see=-1.,E=0.;for(int k=0;k<2;k++){float lx=sx+(k==0?B.z:-B.z),r2=fx*fx+lx*lx,r=sqrt(r2)+.05,an=atan(lx,fx),el=v.y/r;
          float h=.80*exp(-an*an*11.)+.20*exp(-an*an*2.2),vt=el>.006?.035+.965*exp(-(el-.006)*(el-.006)*5200.):.10+.90*exp(-el*el*150.);
          E+=h*vt/(pow(r,1.35)+2.2);}
        E*=smoothstep(46.,24.,fx)*smoothstep(-.1,.7,fx);
        if(E>.0004){float d=sqrt(d2);see=beamSee(i,atan(sx,fx),d,wq.y,A.y);vec3 L=normalize(-v);float face=smoothstep(-.03,.05,dot(L,wg));
          hl.color=C.rgb*E*see*face*A.w;hl.direction=normalize((viewMatrix*vec4(L+wn*.55,0.)).xyz);if(see*face>.004)RE_Direct(hl,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}
      }else{ // red behind the car, stronger while it brakes
        vec3 t=wq-(A.xyz-vec3(B.x,0.,B.y)*C.w);float tx=dot(t.xz,B.xy);if(tx<.15){float r2=dot(t,t);float E=A.w*B.w*smoothstep(.15,-.5,tx)*exp(-r2*.05)/(r2+1.4);vec3 L=normalize(-t);
          hl.color=vec3(1.,.045,.02)*E*smoothstep(-.1,.2,dot(L,wg)+.1);hl.direction=normalize((viewMatrix*vec4(L+wn*.35,0.)).xyz);if(E>.002)RE_Direct(hl,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}}
    }
    if(uSp.w>0.){vec3 v=uSp.xyz-wq;float l=length(v);vec3 L=v/l;float c=dot(-L,uSt.xyz),a=acos(clamp(c,-1.,1.))/uSt.w;if(a<1.35&&c>0.){
      // hot middle, even field, crisp rim with a faint halo outside it
      float E=(.55+.75*exp(-a*a*5.))*smoothstep(1.03,.90,a)+.05*smoothstep(1.35,.95,a);hl.color=vec3(.86,.93,1.)*uSp.w*E*1600./(l*l);hl.direction=normalize((viewMatrix*vec4(L,0.)).xyz);RE_Direct(hl,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}}
    // a lamp mirrored in glass or a wet road is bright, not infinite
    reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(24.));
    #ifdef USE_CLEARCOAT
    clearcoatSpecularDirect=min(clearcoatSpecularDirect,vec3(24.));
    #endif
  }
  #endif`}
beamChunks();
// ---- shadow plan of one lamp: x distance to the first thing, y how high it is
function beamPlan(i,x,z,y,h,own){const o=i*HB*4;for(let k=0;k<HB;k++){_hs[o+k*4]=99;_hs[o+k*4+1]=-9}const st=2*HA/HB;
  const put=(k,d,H)=>{if(k>=0&&k<HB&&d<_hs[o+k*4]){_hs[o+k*4]=Math.max(.3,d);_hs[o+k*4+1]=H}};
  const disc=(cx,cz,r,H)=>{const dx=cx-x,dz=cz-z,d=hyp(dx,dz);if(d>40||d<r)return;const a=wrapA(Math.atan2(dz,dx)-h),w=Math.asin(Math.min(1,r/d));if(Math.abs(a)>HA+w)return;for(let k=Math.floor((a-w)/st+HB/2);k<=Math.floor((a+w)/st+HB/2);k++)put(k,d-r*.7,H)};
  const seg=(p,q,H)=>{let a=wrapA(Math.atan2(p[1]-z,p[0]-x)-h),b=wrapA(Math.atan2(q[1]-z,q[0]-x)-h);if(Math.abs(a-b)>PI)return;if(a>b){const t=a;a=b;b=t}if(b<-HA||a>HA)return;const ex=q[0]-p[0],ez=q[1]-p[1],k1=Math.min(HB-1,Math.ceil(b/st+HB/2-.5));for(let k=Math.max(0,Math.floor(a/st+HB/2-.5));k<=k1;k++){const g=clamp((k+.5-HB/2)*st,a,b)+h,c=Math.cos(g),s=Math.sin(g),D=c*ez-s*ex;if(Math.abs(D)<1e-6)continue;const t=((p[0]-x)*ez-(p[1]-z)*ex)/D;if(t>0&&t<42)put(k,t,H)}};
  const poly=(P,H)=>{for(let k=0;k<P.length;k++)seg(P[k],P[(k+1)%P.length],H)};
  near(x+Math.cos(h)*17,z+Math.sin(h)*17,20,q=>{if(!(q.h>y-.25)||q.lo>y+.4)return;if(q.box)poly(q.poly,q.h);else disc(q.x,q.z,Math.max(.09,q.r*(q.prop?.6:1)),q.h)});
  for(const c of cars){if(c===own||Math.abs(c.y-own.y)>2)continue;const dx=c.x-x,dz=c.z-z;if(dx*dx+dz*dz>1500||dx*Math.cos(h)+dz*Math.sin(h)<-3)continue;const a=Math.cos(c.h),b=Math.sin(c.h),L=c.hl*.96,W=c.hw*.94;poly([[L,W],[-L,W],[-L,-W],[L,-W]].map(([u,v])=>[c.x+u*a-v*b,c.z+u*b+v*a]),c.y+(c.geo?c.geo.H*.86:1.2))}
  for(const p of peds)if(!p.down&&Math.abs(p.x-x)+Math.abs(p.z-z)<40)disc(p.x,p.z,.26,p.y+1.72);if(!pl.car&&!pl.boat&&!pl.plane&&!pl.swim)disc(pl.x,pl.z,.26,pl.y+1.72)}
const beamOf=c=>c.lampC||(c.lampC=/muscle|taxi|van|truck|pickup|bus/.test(c.type)?[1,.80,.55]:/suv|sedan|medic|ambulance/.test(c.type)?[1,.91,.78]:[.92,.96,1]);
let _bmK=0;
function stepBeams(dt){const lv=smooth(.18,.5,night);U.hn.value=0;let n=0;
  if(lv>.01){const L=[],R=viewR+34;for(const c of cars){if(!c.role||c.dead||c.gone){c.beamL=0;continue}const d=hyp(c.x+Math.cos(c.h)*9-cam.x,c.z+Math.sin(c.h)*9-cam.z);if(d>R){c.beamL=0;continue}L.push([c===pl.car?-1:d,c])}
    L.sort((a,b)=>a[0]-b[0]);const max=quality?HN:Math.min(HN,6);L.forEach(([d,c],i)=>{c.beamL=damp(c.beamL||0,i<max?1:0,7,dt)});
    for(let i=0;i<L.length&&n<max;i++){const c=L[i][1];if(c.beamL<.02)continue;const ch=Math.cos(c.h),sh=Math.sin(c.h),x=c.x+ch*c.hl*.96,z=c.z+sh*c.hl*.96,y=c.y+.66,C=beamOf(c),brake=c.tail&&c.tail.material===M.tailOn;
      U.ha.value[n].set(x,y,z,lv*c.beamL*lerp(.45,1,night));U.hb.value[n].set(ch,sh,c.hw*.66,brake?22:6);U.hc.value[n].set(C[0]*330,C[1]*330,C[2]*330,c.hl*1.96);beamPlan(n,x,z,y,c.h,c);n++}
    U.hn.value=n;if(n)_ht.needsUpdate=true}else for(const c of cars)c.beamL=0;
  // the searchlight hangs under the nose and follows what the crew is looking at
  const h=heli,on=h.on&&!h.down&&pl.stars>0&&lv>.01;h.sl=damp(h.sl||0,on?1:0,on?4:9,dt);const S=U.sp.value,T=U.st.value;
  if(h.beam){const vis=h.on&&!h.down&&h.sl>.02&&lv>.01;h.beam.visible=vis;if(vis){const gy=ground(h.lx,h.lz).y,bx=h.x+Math.cos(h.h)*1.9,bz=h.z+Math.sin(h.h)*1.9,by=airY(h.y)+.1,dx=h.lx-bx,dy=gy-by,dz=h.lz-bz,l=hyp(dx,dy,dz)||1,ang=clamp(Math.atan(6.2/l),.06,.5),fl=.97+.03*Math.sin(time*31);
      S.set(bx,by,bz,lv*h.sl*fl*10);T.set(dx/l,dy/l,dz/l,ang);const b=h.beam;b.position.set(bx,by,bz);b.quaternion.setFromUnitVectors(_bd.set(0,-1,0),_be.set(dx/l,dy/l,dz/l));const r=Math.tan(ang)*l;b.scale.set(r,l,r);b.material.uniforms.k.value=lv*h.sl*.17}else S.w=0;
    // position lights: red left, green right, a white strobe on the tail
    const nl=h.on&&!h.smash&&lv>.01;for(const q of h.nav)q.visible=nl;if(nl){h.nav[2].visible=time%1.1<.07||time%1.1>.16&&time%1.1<.23}}
}
const _bd=new THREE.Vector3(),_be=new THREE.Vector3();
// the beam itself, seen in the dust of the air: brightest at the lamp, softer at its rim
function beamMesh(){const N=40,p=[0,0,0],ix=[];for(let i=0;i<=N;i++){const a=i/N*TAU;p.push(Math.cos(a),-1,Math.sin(a));if(i<N)ix.push(0,i+1,i+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);
  const ns=[0,1,0];for(let i=0;i<=N;i++){const a=i/N*TAU;ns.push(Math.cos(a),0,Math.sin(a))}g.setAttribute('normal',new THREE.Float32BufferAttribute(ns,3));
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{k:{value:0},uTH:{value:HF.t}},vertexShader:HGL+'varying float t;varying vec3 w,o,c;void main(){t=-position.y;vec4 q=modelMatrix*vec4(position,1.);float gy=landAt(q.xz).x;q.y+=gy;w=q.xyz;o=modelMatrix[3].xyz;o.y+=gy;c=(modelMatrix*vec4(0.,position.y,0.,1.)).xyz;c.y+=gy;gl_Position=projectionMatrix*viewMatrix*q;}',
    // the depth of lit air on the line of sight, from where that line leaves the middle of the cone
    fragmentShader:'uniform float k;varying float t;varying vec3 w,o,c;void main(){vec3 e=normalize(w-cameraPosition),n=normalize(w-c+1e-5);float r=abs(dot(e,n));float a=k*pow(r,1.6)*pow(1.-t*.82,1.5)*smoothstep(0.,.03,t);gl_FragColor=vec4(vec3(.72,.84,1.)*a,1.);}'}));m.frustumCulled=false;m.renderOrder=9;m.visible=false;return m}
function initBeams(){heli.beam=beamMesh();scene.add(heli.beam);const g=new THREE.SphereGeometry(.075,8,6);heli.nav=[[.2,.7,-1.15,5,.12,.1],[.2,.7,1.15,.1,4.2,.7],[-5.1,1.6,0,12,12,13]].map(([x,y,z,r,b,c])=>{const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:new THREE.Color(r,b,c)}));m.position.set(x,y,z);m.visible=false;heli.o.add(m);return m});if(heli.spot){scene.remove(heli.spot)}}
