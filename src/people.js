'use strict';
// ---------- people: skinned bodies, motion-captured clips, one draw call per character type ----------
const NB=22,MAXP=110,ROWT=NB*3+1;
const b64=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
const BI={};
// quaternion helpers on flat arrays
const _qa=[0,0,0,1],_qb=[0,0,0,1],_qc=[0,0,0,1];
function qmul(o,a,b){const x=a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],y=a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],z=a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],w=a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2];o[0]=x;o[1]=y;o[2]=z;o[3]=w;return o}
function qlerp(o,a,b,t){const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-t:t,u=1-t;for(let i=0;i<4;i++)o[i]=a[i]*u+b[i]*s;const l=1/Math.hypot(o[0],o[1],o[2],o[3]);for(let i=0;i<4;i++)o[i]*=l;return o}
class Mover{ // which clip a body is playing, what it is fading from, and what the arms are doing
  constructor(c='idle'){this.c=c;this.t=Math.random()*5;this.pc=null;this.pt=0;this.f=1;this.fd=.2;this.u=null;this.ut=0;this.uw=0;this.lk=0}
  play(c,fade=.18,restart){if(this.c===c&&!restart)return;this.pc=this.c;this.pt=this.t;this.f=0;this.fd=fade;const A=BODIES.clips[this.c],B=BODIES.clips[c];this.t=A.l&&B.l&&!restart?(this.t/A.d%1)*B.d:0;this.c=c}
  arms(c,on,dt){if(c&&c!==this.u){this.u=c;this.ut=0}this.uw=clamp(this.uw+(on?dt:-dt)*7);this.ut+=dt}
  step(dt,rate=1){this.t+=dt*rate;this.pt+=dt*rate;if(this.f<1)this.f=Math.min(1,this.f+dt/this.fd)}
  done(){const k=BODIES.clips[this.c];return!k.l&&this.t>=k.d}
}
const People={types:{},rows:0,init(sc){
    const B=BODIES;B.bones.forEach((b,i)=>BI[b]=i);this.q=b64(B.q,Int16Array);this.hipT=b64(B.t,Int16Array);this.data=new Float32Array(ROWT*4*MAXP);this.tex=new THREE.DataTexture(this.data,ROWT,MAXP,THREE.RGBAFormat,THREE.FloatType);this.tex.needsUpdate=true;this.root=new THREE.Group();sc.add(this.root);
    for(const id in B.chars){const c=B.chars[id],g=new THREE.InstancedBufferGeometry(),A=(n,a,k,norm)=>g.setAttribute(n,new THREE.BufferAttribute(a,k,norm));const p=b64(c.p,Int16Array),P=new Float32Array(p.length);for(let i=0;i<p.length;i++)P[i]=p[i]/15000;const cl=b64(c.c,Uint8Array),col=new Float32Array(c.nv*3),mk=new Float32Array(c.nv);for(let i=0;i<c.nv;i++){for(let k=0;k<3;k++)col[i*3+k]=(cl[i*4+k]/255)**2.2;mk[i]=cl[i*4+3]/255}
      A('position',P,3);const nn=b64(c.n,Int8Array),N3=new Float32Array(nn.length);for(let i=0;i<nn.length;i++)N3[i]=nn[i]/127;A('normal',N3,3);A('uv',b64(c.u,Uint16Array),2,true);A('color',col,3);A('mk',mk,1);A('bi',Float32Array.from(b64(c.b,Uint8Array)),4);A('bw',b64(c.w,Uint8Array),4,true);A('mr',b64(c.r,Uint8Array),2,true);g.setIndex(new THREE.BufferAttribute(b64(c.i,Uint16Array),1));g.instanceCount=0;
      const map=new THREE.Texture();map.flipY=false;map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;const im=new Image();im.onload=()=>{map.image=im;map.needsUpdate=true};im.src='data:image/webp;base64,'+c.tex;
      const base={value:0},patch=(m,lit)=>{m.onBeforeCompile=s=>{s.uniforms.uBones={value:this.tex};s.uniforms.uBase=base;s.uniforms.uCl=U.cl;s.vertexShader=`attribute vec4 bi,bw;attribute vec2 mr;attribute float mk;uniform sampler2D uBones;uniform float uBase;varying vec2 vMR;varying vec3 vTn;
        mat4 bm(float i,int r){int k=int(i+.5)*3;return transpose(mat4(texelFetch(uBones,ivec2(k,r),0),texelFetch(uBones,ivec2(k+1,r),0),texelFetch(uBones,ivec2(k+2,r),0),vec4(0,0,0,1)));}\n`+s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>\n int rw=int(uBase+.5)+gl_InstanceID;mat4 Sk=bm(bi.x,rw)*bw.x+bm(bi.y,rw)*bw.y+bm(bi.z,rw)*bw.z+bm(bi.w,rw)*bw.w;vMR=mr;vTn=mix(vec3(1.),texelFetch(uBones,ivec2(${NB*3},rw),0).rgb,mk);`).replace('#include <beginnormal_vertex>','vec3 objectNormal=mat3(Sk)*normal;').replace('#include <begin_vertex>','vec3 transformed=(Sk*vec4(position,1.)).xyz;');
        if(lit)s.fragmentShader='varying vec2 vMR;varying vec3 vTn;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=vTn;').replace('#include <roughnessmap_fragment>','float roughnessFactor=max(.28,vMR.x);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vMR.y;')};m.customProgramCacheKey=()=>'ppl'+lit;return m};
      const mat=patch(new THREE.MeshStandardMaterial({map,vertexColors:true,alphaTest:.42,side:THREE.DoubleSide}),1);mat.defines={...mat.defines,USE_CLOUD:''};const m=new THREE.Mesh(g,mat);m.customDepthMaterial=patch(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map,alphaTest:.42,side:THREE.DoubleSide}),0);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;this.root.add(m);
      // constants for moving clips from the reference body onto this one
      const R=[];for(let b=0;b<NB;b++){const r=B.ref.slice(b*4,b*4+4),i=[-r[0],-r[1],-r[2],r[3]];R.push(qmul([0,0,0,1],i,c.rest.slice(b*7+3,b*7+7)))}
      this.types[id]={c,m,base,g,R,L:[],hs:c.rest[1]/B.hip[1],sc:1}}
    this.W=new Float64Array(NB*12);this.initGuns(sc)},
  frame(clip,t,b,o){const k=BODIES.clips[clip],T=k.l?((t%k.d)+k.d)%k.d:clamp(t,0,k.d),f=T/k.d*(k.n-1),i=Math.min(k.n-2,f|0),a=(k.s+i)*NB*4+b*4,q=this.q;_qa[0]=q[a];_qa[1]=q[a+1];_qa[2]=q[a+2];_qa[3]=q[a+3];const c=a+NB*4;_qb[0]=q[c];_qb[1]=q[c+1];_qb[2]=q[c+2];_qb[3]=q[c+3];return qlerp(o,_qa,_qb,f-i)},
  hip(clip,t,o){const k=BODIES.clips[clip],T=k.l?((t%k.d)+k.d)%k.d:clamp(t,0,k.d),f=T/k.d*(k.n-1),i=Math.min(k.n-2,f|0),a=(k.s+i)*3,h=this.hipT,u=f-i;for(let j=0;j<3;j++)o[j]=(h[a+j]*(1-u)+h[a+3+j]*u)/8000;return o},
  // o: x y z h scale, mv (Mover), gun, tint, twist (torso yaw), lean, pin (keep hips over the spot)
  add(id,o){const T=this.types[id]||this.types.c1;T.L.push(o)},
  solve(T,o,row){const c=T.c,mv=o.mv,q=[0,0,0,1],p=_qc,W=this.W,D=this.data,base=row*ROWT*4,s=o.s||PSC,th=PI/2-o.h,ct=Math.cos(th)*s,st=Math.sin(th)*s;const H=[0,0,0],H2=[0,0,0];this.hip(mv.c,mv.t,H);if(mv.f<1&&mv.pc){this.hip(mv.pc,mv.pt,H2);const f=smooth(0,1,mv.f);for(let j=0;j<3;j++)H[j]=lerp(H2[j],H[j],f)}for(let j=0;j<3;j++)H[j]*=T.hs;if(o.pin){H[0]=0;H[2]=0}if(o.lift)H[1]+=o.lift;
    const tw=o.twist||0,ln=o.lean||0,lf=o.fwd||0;
    for(let b=0;b<NB;b++){this.frame(mv.c,mv.t,b,q);if(mv.f<1&&mv.pc){this.frame(mv.pc,mv.pt,b,p);qlerp(q,p.slice(),q.slice(),smooth(0,1,mv.f))}if(mv.uw>0&&mv.u&&b>0&&b<14){this.frame(mv.u,mv.ut,b,p);qlerp(q,q.slice(),p,mv.uw*(b<3?.6:1))}
      qmul(q,q,T.R[b]);if(b>=1&&b<=3&&(tw||ln||lf)){const a=tw/6;qmul(q,[Math.sin(lf/6),Math.sin(a),Math.sin(ln/6),1],q);const l=Math.hypot(...q);for(let j=0;j<4;j++)q[j]/=l}if(b===5&&mv.lk){qmul(q,[0,Math.sin(mv.lk/2),0,Math.cos(mv.lk/2)],q)}
      const x=q[0],y=q[1],z=q[2],w=q[3],r=c.rest,tx=b?r[b*7]:H[0],ty=b?r[b*7+1]:H[1],tz=b?r[b*7+2]:H[2];
      const m0=1-2*(y*y+z*z),m1=2*(x*y-z*w),m2=2*(x*z+y*w),m4=2*(x*y+z*w),m5=1-2*(x*x+z*z),m6=2*(y*z-x*w),m8=2*(x*z-y*w),m9=2*(y*z+x*w),m10=1-2*(x*x+y*y);
      let a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,a10,a11;const P=BODIES.par[b];if(P<0){a0=ct;a1=0;a2=st;a3=o.x-this.root.position.x;a4=0;a5=s;a6=0;a7=o.y;a8=-st;a9=0;a10=ct;a11=o.z-this.root.position.z}else{const k=P*12;a0=W[k];a1=W[k+1];a2=W[k+2];a3=W[k+3];a4=W[k+4];a5=W[k+5];a6=W[k+6];a7=W[k+7];a8=W[k+8];a9=W[k+9];a10=W[k+10];a11=W[k+11]}
      const k=b*12;if(o.swim){if(b===0){const s1=o.swim.p,e=Math.cos(s1),f=Math.sin(s1),n=[a0,a1,a2,a4,a5,a6,a8,a9,a10];a1=n[1]*e+n[2]*f;a2=-n[1]*f+n[2]*e;a5=n[4]*e+n[5]*f;a6=-n[4]*f+n[5]*e;a9=n[7]*e+n[8]*f;a10=-n[7]*f+n[8]*e;a3+=(n[1]-a1)*ty+(n[2]-a2)*tz;a7+=(n[4]-a5)*ty+(n[5]-a6)*tz;a11+=(n[7]-a9)*ty+(n[8]-a10)*tz}}W[k]=a0*m0+a1*m4+a2*m8;W[k+1]=a0*m1+a1*m5+a2*m9;W[k+2]=a0*m2+a1*m6+a2*m10;W[k+3]=a0*tx+a1*ty+a2*tz+a3;W[k+4]=a4*m0+a5*m4+a6*m8;W[k+5]=a4*m1+a5*m5+a6*m9;W[k+6]=a4*m2+a5*m6+a6*m10;W[k+7]=a4*tx+a5*ty+a6*tz+a7;W[k+8]=a8*m0+a9*m4+a10*m8;W[k+9]=a8*m1+a9*m5+a10*m9;W[k+10]=a8*m2+a9*m6+a10*m10;W[k+11]=a8*tx+a9*ty+a10*tz+a11;if(o.swim){const q=b===SWB[0]?o.swim.a:b===SWB[1]?o.swim.b:b===SWB[2]?o.swim.l:b===SWB[3]?-o.swim.l:0;if(q){const e=Math.cos(q),f=Math.sin(q),ux=ct/s,uz=-st/s;for(let j=0;j<3;j++){const x=W[k+j],y=W[k+4+j],z=W[k+8+j],d=(ux*x+uz*z)*(1-e);W[k+j]=x*e+(-uz*y)*f+ux*d;W[k+4+j]=y*e+(uz*x-ux*z)*f;W[k+8+j]=z*e+(ux*y)*f+uz*d}}}
      if(D){const I=c.inv,n=b*16,d=base+b*12;for(let i=0;i<3;i++){const u=W[k+i*4],v=W[k+i*4+1],e=W[k+i*4+2];D[d+i*4]=u*I[n]+v*I[n+1]+e*I[n+2];D[d+i*4+1]=u*I[n+4]+v*I[n+5]+e*I[n+6];D[d+i*4+2]=u*I[n+8]+v*I[n+9]+e*I[n+10];D[d+i*4+3]=u*I[n+12]+v*I[n+13]+e*I[n+14]+W[k+i*4+3]}}}
    const t=o.tint||WHITE3,d=base+NB*12;D[d]=t[0];D[d+1]=t[1];D[d+2]=t[2]},
  handMatrix(T,out){const W=this.W,k=BI.RightHand*12;out.set(W[k],W[k+1],W[k+2],W[k+3],W[k+4],W[k+5],W[k+6],W[k+7],W[k+8],W[k+9],W[k+10],W[k+11],0,0,0,1);return out},
  initGuns(sc){this.guns={};for(const k of['pistol','smg','shotgun','rifle','rocket','bag']){const m=new THREE.InstancedMesh(G['gun_'+k],M.gun,40);m.frustumCulled=false;m.castShadow=true;m.count=0;this.root.add(m);this.guns[k]=m}
    // find how a gun sits in the hand: solve the aiming pose once and undo the hand's rotation
    const T=this.types.hero,mk=(c)=>{const mv=new Mover(c);mv.t=.4;mv.f=1;this.solve(T,{x:0,y:0,z:0,h:0,s:1,mv,pin:1},0);const h=this.handMatrix(T,new THREE.Matrix4()),i=h.clone().invert();i.setPosition(0,0,0);return i};this.fix={p:mk('pistol_aim_one_hand'),r:mk('rifle_aim')}},
  flush(fx,fz){this.root.position.set(fx,0,fz);let row=0;const n={};for(const k in this.guns)n[k]=0;const H=_hm,O=_hm2;for(const id in this.types){const T=this.types[id];T.base.value=row;let c=0;for(const o of T.L){if(row>=MAXP)break;this.solve(T,o,row);row++;c++;if(o.gun==='bag'&&n.bag<40){this.handMatrix(T,H);const e=H.elements,a=-o.h,q=o.s||PSC;O.makeRotationY(a).scale(_v3.set(q,q,q));O.setPosition(e[12],e[13]-.02,e[14]);this.guns.bag.setMatrixAt(n.bag++,O)}else if(o.gun&&n[o.gun]<40){this.handMatrix(T,H);const lg=o.gun!=='pistol'&&o.gun!=='bag';O.copy(lg?this.fix.r:this.fix.p);O.setPosition(0,.085,.01);H.multiply(O);this.guns[o.gun].setMatrixAt(n[o.gun]++,H)}}T.g.instanceCount=c;T.m.visible=c>0;T.L.length=0}
    for(const k in this.guns){this.guns[k].count=n[k];this.guns[k].instanceMatrix.needsUpdate=true}this.rows=row;this.tex.needsUpdate=true}
};
const SWB=['LeftArm','RightArm','LeftUpLeg','RightUpLeg'].map(n=>BODIES.bones.indexOf(n));
const _v3=new THREE.Vector3(),PSC=1.16,WHITE3=[1,1,1],_hm=new THREE.Matrix4(),_hm2=new THREE.Matrix4();
// pick the leg movement that suits the speed and the direction of travel
const NAT={walk:1.4,walk_slouch:1.2,run:3.9,pistol_walk:1.4,pistol_run:3.9,pistol_sprint:7,rifle_walk:1.4,rifle_run:3.9,rifle_sprint:7,walk_back:1.4,pistol_strafe_left:1.6,pistol_strafe_right:1.6,carry_walk:1.3};
function gait(mv,sp,dt,set){const k=sp<.25?set.i:sp<2.3?set.w:sp<5.6?set.r:set.s;mv.play(k,.16);mv.step(dt,NAT[k]?clamp(sp/(NAT[k]*PSC),.55,2.1):1)}
const SETS={civ:{i:'idle',w:'walk',r:'run',s:'run'},slow:{i:'idle',w:'walk_slouch',r:'run',s:'run'},pistol:{i:'pistol_idle',w:'pistol_walk',r:'pistol_run',s:'pistol_sprint'},rifle:{i:'rifle_aim',w:'rifle_walk',r:'rifle_run',s:'rifle_sprint'},bare:{i:'idle',w:'walk',r:'run',s:'run'}};
