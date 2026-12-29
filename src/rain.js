'use strict';
// ---------- rain: real drops falling through the scene, rings where they land, lightning, spray and slippery roads ----------
// Every drop has a place in the world and falls past the camera in true perspective, so it leans with the wind and streaks
// outwards from the middle of the view the way it does under a drone.
const Rain={flash:0,next:9,gust:0,init(){const quad=()=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0]),3));g.setIndex([0,1,2,0,2,3]);return g},seed=(g,n)=>{const a=new Float32Array(n*4);for(let i=0;i<a.length;i++)a[i]=Math.random();g.setAttribute('sd',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n};
    const u=this.u={uTH:{value:HF.t},T:{value:0},C:{value:new THREE.Vector3()},R:{value:80},H:{value:60},W:{value:new THREE.Vector2(3,2)},K:{value:0},L:{value:new THREE.Vector3(1,1,1)},px:{value:.001}};
    const land=TERR?HGL:'vec3 landAt(vec2 p){return vec3(0.);}\n';
    const g=quad();this.n=MOBILE?1100:5200;seed(g,this.n);
    // the drop: a thin sliver pointing along its own fall, never thinner than the screen can show
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:land+`attribute vec4 sd;uniform float T,R,H,K,px;uniform vec3 C;uniform vec2 W;varying float a;varying vec2 q;
      void main(){float sp=mix(21.,31.,sd.w),L=2.*R,f=fract(sd.y+T*sp/H),y=(1.-f)*H;vec2 b=sd.xz*L+W*(y/-sp)+W*T*0.;vec2 p=b+L*floor((C.xz-b)/L+.5);vec3 w=vec3(p.x,y+landAt(p).x,p.y);
        vec3 d=normalize(vec3(W.x,-sp,W.y));vec4 A=viewMatrix*vec4(w,1.),B=viewMatrix*vec4(w-d*mix(.9,1.9,sd.w),1.);float z=-mix(A.z,B.z,position.y);vec2 s=B.xy/max(.5,-B.z)-A.xy/max(.5,-A.z);float l=length(s);s=l>1e-5?s/l:vec2(0.,1.);vec4 P=mix(A,B,position.y);float wd=max(.014,px*z*1.35);P.xy+=vec2(-s.y,s.x)*position.x*wd;
        gl_Position=projectionMatrix*P;a=step(sd.y*.0+fract(sd.x*7.13+sd.z*3.7),K)*(.014/wd*.4+.6)*smoothstep(2.,9.,z)*(1.-smoothstep(150.,240.,z));q=vec2(position.x*2.,position.y);}`,
      fragmentShader:`uniform vec3 L;varying float a;varying vec2 q;void main(){float s=(1.-q.x*q.x)*smoothstep(0.,.25,q.y)*smoothstep(1.,.45,q.y);gl_FragColor=vec4(L,a*s*.62);}`});
    this.a=new THREE.Mesh(g,m);
    // where drops land: a ring that opens and a bead that jumps, somewhere new every time
    const h=quad();this.s=MOBILE?420:2200;seed(h,this.s);const r=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:land+`attribute vec4 sd;uniform float T,R,K;uniform vec3 C;varying vec2 q;varying float k,o;
      float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){float per=mix(.32,.55,sd.y),t=T/per+sd.x*17.,n=floor(t);k=fract(t);float L=2.*R;vec2 b=vec2(h1(vec2(n,sd.x*91.)),h1(vec2(sd.z*77.,n+3.)))*L;vec2 p=b+L*floor((C.xz-b)/L+.5);float s=mix(.10,.62,sd.w);vec3 w=vec3(p.x+(position.x*2.)*s,.21+landAt(p).x,p.y+(1.-position.y*2.)*s);q=vec2(position.x*2.,position.y*2.-1.);o=step(sd.z,K);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader:`uniform vec3 L;varying vec2 q;varying float k,o;void main(){float d=length(q),r=smoothstep(.16,.0,abs(d-k*.88))*(1.-k)*(1.-k),b=smoothstep(.16,.02,d)*smoothstep(.35,.0,k);gl_FragColor=vec4(L,o*(r*.55+b*.6));}`});
    this.b=new THREE.Mesh(h,r);for(const q of[this.a,this.b]){q.frustumCulled=false;q.visible=false;scene.add(q)}this.a.renderOrder=11;this.b.renderOrder=3},
  step(dt){const K=rainK*(1-(DUBAI?Wild.k.cave:0)),u=this.u,on=K>.02&&state!=='menu'&&!flying();this.a.visible=this.b.visible=on;this.gust=damp(this.gust,Math.sin(time*.31)*Math.sin(time*.17+2)*.5+.5,.6,dt);
    if(on){u.T.value=time%4096;u.R.value=Math.min(170,viewR*.92);u.H.value=Math.min(cam.y*.86,95);u.C.value.set(cam.x,0,cam.z);const w=lerp(1.5,8.5,this.gust);u.W.value.set(w*.8,w*.55);u.K.value=K;const l=lerp(.86,.2,night)+this.flash*2;u.L.value.set(l*.92,l*.97,l*1.06);u.px.value=2*Math.tan(camera.fov*PI/360)/Math.max(1,post.main.height)}
    // the storm overhead
    this.flash=Math.max(0,this.flash-dt*5.5);if(K>.6&&(this.next-=dt)<0){this.next=rr(7,24);this.flash=1;this.again=time+rr(.09,.22);this.thunder=time+rr(.5,2.6);this.far=Math.random()}if(this.again&&time>this.again){this.again=0;this.flash=rr(.6,1.2)}if(this.thunder&&time>this.thunder){this.thunder=0;if(state==='play'){Snd.play('thunder',lerp(.75,.3,this.far),rr(.7,.95),.6,lerp(3000,700,this.far));if(this.far<.25){shake=Math.max(shake,.18)}}}
    if(this.flash>.01){hemi.intensity+=this.flash*4.2;sun.intensity+=this.flash*2.4}
    // water thrown up behind the wheels, and dancing on the roofs
    if(wetK>.25&&!flying())for(const c of cars){if(c.dead||c.air)continue;const d=hyp(c.x-cam.x,c.z-cam.z);if(d>viewR)continue;const v=c.v,cs=Math.cos(c.h),sn=Math.sin(c.h);if(v>6&&Math.random()<dt*Math.min(34,v*1.5)*wetK*(MOBILE?.4:1))for(const s of[-1,1]){const x=c.x-cs*c.hl*.72-sn*s*(c.hw-.1),z=c.z-sn*c.hl*.72+cs*s*(c.hw-.1);FX.emit(x,.25,z,c.vx*.45+rr(-1,1)-sn*s,rr(.6,1.5+v*.04),c.vz*.45+rr(-1,1)+cs*s,rr(.35,.75),.4,1.3+v*.05,.8,.86,.94,.15,0,3,1.5)}
      if(K>.3&&Math.random()<dt*26*K){const a=rr(-.8,.8)*c.hl,b=rr(-.8,.8)*c.hw;FX.emit(c.x+cs*a-sn*b,c.y+(c.geo.H||1.4)*rr(.72,1),c.z+sn*a+cs*b,rr(-.7,.7),rr(.5,1.5),rr(-.7,.7),.2,.09,.05,.9,.95,1.05,.5,0,7,0)}}}};
// rings on standing water, for the ground shaders: two layers of drops, each in its own cell and its own time
const RIPPLE=`vec2 rplH(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
vec2 rpl(vec2 p,float t){vec2 s=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(k==0?1.15:1.9)+float(k)*3.7,c=floor(q),f=fract(q)-.5;vec2 r=rplH(c);float a=t*(1.1+r.x*.5)+r.y*9.,n=floor(a),u=fract(a);vec2 o=(rplH(c+n*1.7)-.5)*.5;vec2 d=f-o;float l=length(d),w=l-u*.55;s+=d/(l+.01)*sin(w*46.)*smoothstep(.11,.0,abs(w))*(1.-u)*step(l,.5);}return s;}\n`;
