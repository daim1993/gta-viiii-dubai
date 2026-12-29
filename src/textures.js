'use strict';
// ---------- procedural textures ----------
function tileNoise(n,cells,rng){ // tileable value noise, n*n floats 0..1
  const g=new Float32Array(cells*cells);for(let i=0;i<g.length;i++)g[i]=rng();
  const o=new Float32Array(n*n);
  for(let y=0;y<n;y++){const fy=y/n*cells,y0=fy|0,ty=fy-y0,sy=ty*ty*(3-2*ty),y1=(y0+1)%cells;
    for(let x=0;x<n;x++){const fx=x/n*cells,x0=fx|0,tx=fx-x0,sx=tx*tx*(3-2*tx),x1=(x0+1)%cells;
      const a=g[y0*cells+x0],b=g[y0*cells+x1],c=g[y1*cells+x0],d=g[y1*cells+x1];o[y*n+x]=a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy}}
  return o}
function fbm(n,base,oct,rng){const o=new Float32Array(n*n);let a=.5,s=0;for(let k=0;k<oct;k++){const c=base<<k;if(c>n)break;const t=tileNoise(n,c,rng);for(let i=0;i<o.length;i++)o[i]+=t[i]*a;s+=a;a*=.55}for(let i=0;i<o.length;i++)o[i]/=s;return o}
function canv(w,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function tex(c,srgb=true){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=MOBILE?6:16;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t}
function fromHeight(n,h,k){const c=canv(n),x=c.getContext('2d'),im=x.createImageData(n,n),d=im.data;
  for(let y=0;y<n;y++)for(let i=0;i<n;i++){const l=h[y*n+(i+n-1)%n],r=h[y*n+(i+1)%n],u=h[((y+n-1)%n)*n+i],b=h[((y+1)%n)*n+i];let nx=(l-r)*k,ny=(b-u)*k,m=1/Math.sqrt(nx*nx+ny*ny+1),p=(y*n+i)*4;d[p]=(nx*m*.5+.5)*255;d[p+1]=(ny*m*.5+.5)*255;d[p+2]=(m*.5+.5)*255;d[p+3]=255}
  x.putImageData(im,0,0);return tex(c,false)}
// colour is mostly near-white; the real hue comes from vertex colours
function grey(n,h,lo,hi,over){const c=canv(n),x=c.getContext('2d'),im=x.createImageData(n,n),d=im.data;for(let i=0;i<n*n;i++){const v=clamp(lerp(lo,hi,h[i]))*255;d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255}x.putImageData(im,0,0);if(over)over(x,n);return tex(c)}

// surfaces from pictures: the colour is used as it is, the height map becomes the bumps
function picTex(k,n){const c=canv(n);c.getContext('2d').drawImage(PIC[k],0,0,n,n);return tex(c)}
function picHeight(k,n){const c=canv(n),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(PIC[k],0,0,n,n);const d=x.getImageData(0,0,n,n).data,h=new Float32Array(n*n);for(let i=0;i<h.length;i++)h[i]=d[i*4]/255;return h}
// how much lighter or darker than its average each point of a photograph is, tiled over n pixels r times
const _gr={};function grain(k,n,r){const key=k+n+'_'+r;if(_gr[key])return _gr[key];const c=canv(n),x=c.getContext('2d',{willReadFrequently:true}),s=n/r;for(let i=0;i<r;i++)for(let j=0;j<r;j++)x.drawImage(PIC[k],i*s,j*s,s,s);const d=x.getImageData(0,0,n,n).data,o=new Float32Array(n*n);let m=0;for(let i=0;i<o.length;i++){o[i]=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255;m+=o[i]}m/=o.length;for(let i=0;i<o.length;i++)o[i]/=m;return _gr[key]=o}
function rub(x,n,k,r,amt){if(!PIC[k])return;const G=grain(k,n,r),im=x.getImageData(0,0,n,n),d=im.data;for(let i=0;i<G.length;i++){const f=1+(G[i]-1)*amt;d[i*4]*=f;d[i*4+1]*=f;d[i*4+2]*=f}x.putImageData(im,0,0)}

const T={};
function buildTextures(){
  const g=RNG(77),big=MOBILE?512:1024;
  T.asphalt=picTex('asphalt',1024);T.asphaltN=fromHeight(big,picHeight('asphaltH',big),MOBILE?1.6:1.9);
  const slab=(n,div,gap,lo,hi,brick)=>{const a=fbm(n,8,4,g),h=new Float32Array(n*n),s=n/div,ids=new Float32Array(div*div*4);for(let i=0;i<ids.length;i++)ids[i]=g();
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=y/s|0,ox=brick&&r%2?s/2:0,u=(x+ox)%s,v=y%s,q=((x+ox)%n)/s|0;const e=u<gap||v<gap?-.45:0;h[y*n+x]=a[y*n+x]*.22+ids[(r*div+q)%ids.length]*.42+.3+e+(a[(y*3%n)*n+(x*3%n)]-.5)*.14}
    return[grey(n,h,lo,hi,x=>rub(x,n,brick?'terr':'conc',2,.8)),fromHeight(n,h,1.6)]};
  [T.slab,T.slabN]=slab(512,4,3,.6,1.12);[T.paver,T.paverN]=slab(512,16,2,.55,1.15,true);[T.brick]=slab(256,16,2,.5,1.15,true);
  { const n=512,a=fbm(n,6,6,g);T.soft=grey(n,a,.55,1.3);T.softN=fromHeight(n,a,3.5);T.sand=picTex('sand',big);T.sandN=fromHeight(big,picHeight('sandH',big),2.2);
T.grass=picTex('grass',big);T.grassN=fromHeight(big,picHeight('grassH',big),1.5)}
  T.roof=picTex('roof',1024);T.roofN=fromHeight(big,picHeight('roofH',big),1.3);
  { const n=256,h=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++)h[y*n+x]=.5+.5*Math.sin(x/n*TAU*16);T.rib=grey(n,h,.75,1.05);T.ribN=fromHeight(n,h,1.4);
    const t=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++)t[y*n+x]=((y%16)/16)*.7+.3*Math.abs(Math.sin(x/n*TAU*8));T.tile=grey(n,t,.55,1.15)}
  T.noise=(()=>{const n=256,a=fbm(n,4,6,g);const t=grey(n,a,-.25,1.25);t.colorSpace=THREE.NoColorSpace;return t})();
  // facades: 4 bays by 4 floors = 14 m square. colour, window-gloss, night glow
  T.fac=[0,1,2,3,4].map(k=>{const n=512,c=canv(n),x=c.getContext('2d'),r=canv(n),rx=r.getContext('2d'),e=canv(n),ex=e.getContext('2d'),s=n/4;
    const hc=canv(n),hx=hc.getContext('2d',{willReadFrequently:true});hx.fillStyle='#ddd';hx.fillRect(0,0,n,n);x.fillStyle='#f2ece6';x.fillRect(0,0,n,n);rub2(x,n,['stone','conc','plaster','brick','conc'][k],[2,2,2,6,2][k],k===3?.95:.9);rx.fillStyle='rgb(0,215,0)';rx.fillRect(0,0,n,n);ex.fillStyle='#000';ex.fillRect(0,0,n,n);
    for(let i=0;i<900;i++){x.fillStyle=`rgba(40,24,40,${g.r(.01,.05)})`;x.fillRect(g.r(0,n),g.r(0,n),g.r(2,9),g.r(6,60))}
    for(let f=0;f<4;f++)for(let b=0;b<4;b++){const X=b*s,Y=f*s;let w=[X+s*.2,Y+s*.2,s*.6,s*.58];
      if(k===1)w=[X,Y+s*.26,s,s*.46];if(k===2)w=[X+3,Y+4,s-6,s-14];if(k===3)w=[X+s*.3,Y+s*.18,s*.4,s*.6];if(k===4){if(f!==1)continue;w=[X+s*.1,Y+s*.3,s*.8,s*.3]}
      const q=x.createLinearGradient(0,w[1],0,w[1]+w[3]);const d=g.r(0,1);q.addColorStop(0,d>.6?'#5d6a86':'#39435c');q.addColorStop(1,'#1c2134');
      if(k===0||k===3){x.fillStyle='rgba(60,40,50,.5)';x.fillRect(w[0]-5,w[1]-5,w[2]+10,w[3]+12)}
      hx.fillStyle='#fff';hx.fillRect(w[0]-7,w[1]-7,w[2]+14,w[3]+14);hx.fillStyle='#555';hx.fillRect(...w);hx.fillStyle='#999';hx.fillRect(w[0]+w[2]/2-3,w[1],6,w[3]);x.fillStyle=q;x.fillRect(...w);{const sk=x.createLinearGradient(w[0],w[1],w[0]+w[2],w[1]+w[3]);sk.addColorStop(0,'rgba(170,196,220,.0)');sk.addColorStop(.45,'rgba(170,196,220,.28)');sk.addColorStop(.55,'rgba(170,196,220,.05)');x.fillStyle=sk;x.fillRect(...w);x.fillStyle='rgba(10,10,20,.4)';x.fillRect(w[0],w[1],w[2],7);x.fillRect(w[0],w[1],5,w[3])}rx.fillStyle='rgb(0,30,40)';rx.fillRect(...w);
      if(g.chance(.35)&&k<2){x.fillStyle='rgba(235,225,210,.55)';x.fillRect(w[0],w[1],w[2],w[3]*g.r(.2,.6))}
      x.strokeStyle=k===2?'#8d93a4':'#d9d2cc';x.lineWidth=k===2?3:5;x.strokeRect(...w);x.beginPath();x.moveTo(w[0]+w[2]/2,w[1]);x.lineTo(w[0]+w[2]/2,w[1]+w[3]);x.stroke();
      if(k===0){x.fillStyle='#cfc6c0';x.fillRect(X+s*.1,Y+s*.8,s*.8,8);x.fillStyle='rgba(20,10,30,.35)';x.fillRect(X+s*.1,Y+s*.8+8,s*.8,9)}
      if(g.chance(.38)){ex.fillStyle=g.pick(['#ffc27a','#ffd9a0','#ffb060','#bfd8ff']);ex.globalAlpha=g.r(.45,1);ex.fillRect(...w);ex.globalAlpha=1}}
    if(k===4){x.globalAlpha=.25;x.fillStyle='#302838';for(let i=0;i<n;i+=8)x.fillRect(i,0,3,n);x.globalAlpha=1}
    const hd=hx.getImageData(0,0,n,n).data,H=new Float32Array(n*n),G=grain(['stone','conc','plaster','brick','conc'][k],n,[2,2,2,6,2][k]);for(let i=0;i<H.length;i++)H[i]=hd[i*4]/255+(hd[i*4]>200?(G[i]-1)*.35:0);return{map:tex(c),rough:tex(r,false),glow:tex(e),norm:fromHeight(n,H,2.2)}});
  { const c=canv(1024,256),x=c.getContext('2d'),e=canv(1024,256),ex=e.getContext('2d');x.fillStyle='#cabfb8';x.fillRect(0,0,1024,256);ex.fillStyle='#000';ex.fillRect(0,0,1024,256);
    for(let i=0;i<4;i++){const X=i*256;x.fillStyle='#262b3d';x.fillRect(X+14,70,228,170);x.fillStyle=g.pick(['#3c4a66','#5a4250','#34505a']);x.fillRect(X+22,78,100,155);x.fillRect(X+130,78,104,155);x.fillStyle=g.pick(['#d8452f','#1f8a6a','#e6a02c','#3258a8','#b23a6e']);x.fillRect(X+8,20,240,40);x.fillStyle='rgba(255,255,255,.85)';for(let k=0;k<6;k++)x.fillRect(X+50+k*26,32,g.r(8,18),16);
      ex.fillStyle='#ffc98a';ex.globalAlpha=.8;ex.fillRect(X+22,78,212,155);ex.fillStyle='#ff9a70';ex.fillRect(X+50,32,150,16);ex.globalAlpha=1}
    T.shop=tex(c);T.shopE=tex(e)}
  T.wood=picTex('wood',512);
  // slab track: concrete with sleeper blocks, rail pads and clips, a drain down the middle and rust washed off the rails. 3.6 m square
  {const n=512,k=n/3.6,c=canv(n),x=c.getContext('2d',{willReadFrequently:true}),h=canv(n),y=h.getContext('2d',{willReadFrequently:true});x.fillStyle='#a39b92';x.fillRect(0,0,n,n);rub(x,n,'conc',2,1);y.fillStyle='#666';y.fillRect(0,0,n,n);const mid=n/2,R=.7175*k;for(const s of[-1,1]){const q=x.createLinearGradient(0,mid+s*R-.42*k,0,mid+s*R+.42*k);q.addColorStop(0,'rgba(92,52,28,0)');q.addColorStop(.5,'rgba(92,52,28,.62)');q.addColorStop(1,'rgba(92,52,28,0)');x.fillStyle=q;x.fillRect(0,mid+s*R-.42*k,n,.84*k)}
   for(let i=0;i<6;i++){const X=(i+.5)*.6*k;for(const s of[-1,1]){const Y=mid+s*R;x.fillStyle='rgba(30,26,24,.35)';x.fillRect(X-.15*k,Y-.36*k,.32*k,.74*k);{const t=g.r(-16,8);x.fillStyle=`rgb(${[168,163,154].map(v=>v+t|0)})`};x.fillRect(X-.15*k,Y-.36*k,.3*k,.72*k);x.fillStyle='rgba(96,54,30,.45)';x.fillRect(X-.15*k,Y-.14*k,.3*k,.28*k);x.fillStyle='#2b2826';x.fillRect(X-.09*k,Y-.13*k,.18*k,.26*k);for(const e of[-1,1]){x.fillStyle='#5b4334';x.fillRect(X-.05*k,Y+e*.17*k-.04*k,.1*k,.08*k);x.fillStyle='#1c1816';x.beginPath();x.arc(X,Y+e*.17*k,.022*k,0,TAU);x.fill();y.fillStyle='#fff';y.fillRect(X-.05*k,Y+e*.17*k-.04*k,.1*k,.08*k)}y.fillStyle='#aaa';y.fillRect(X-.15*k,Y-.36*k,.3*k,.72*k);y.fillStyle='#ddd';y.fillRect(X-.09*k,Y-.13*k,.18*k,.26*k)}}
   x.fillStyle='rgba(40,36,34,.6)';x.fillRect(0,mid-.14*k,n,.28*k);y.fillStyle='#222';y.fillRect(0,mid-.14*k,n,.28*k);x.fillStyle='rgba(20,18,16,.5)';x.fillRect(0,0,2,n);
   const hd=y.getImageData(0,0,n,n).data,H=new Float32Array(n*n),G=grain('conc',n,2);for(let i=0;i<H.length;i++)H[i]=hd[i*4]/255+(G[i]-1)*.4;T.track=tex(c);T.trackN=fromHeight(n,H,2)}
  T.decal=(()=>{const n=1024,s=256,c=canv(n),x=c.getContext('2d');const cell=(i,f)=>{x.save();x.beginPath();x.rect((i%4)*s,(i>>2)*s,s,s);x.clip();x.translate((i%4)*s+s/2,(i>>2)*s+s/2);f();x.restore()};
    const paint='rgba(238,226,214,.86)';const word=t=>()=>{x.fillStyle=paint;x.font='700 100px "Arial Narrow",Arial';x.textAlign='center';x.textBaseline='middle';x.scale(200/x.measureText(t).width,2.35);x.fillText(t,0,4)};
    const arrow=f=>()=>{x.fillStyle=paint;x.scale(f||1,1);if(f){x.fillRect(-10,-20,20,130);x.fillRect(-50,-38,60,22);x.beginPath();x.moveTo(-45,-80);x.lineTo(-45,20);x.lineTo(-105,-28);x.fill()}else{x.fillRect(-10,-40,20,150);x.beginPath();x.moveTo(-44,-30);x.lineTo(44,-30);x.lineTo(0,-118);x.fill()}};
    cell(0,word('STOP'));cell(1,word('SLOW'));cell(2,word('ONLY'));cell(3,arrow(0));cell(4,arrow(1));cell(5,arrow(-1));
    cell(6,()=>{x.strokeStyle=paint;x.lineWidth=11;x.beginPath();x.arc(-48,30,34,0,TAU);x.moveTo(82,30);x.arc(48,30,34,0,TAU);x.moveTo(-48,30);x.lineTo(-14,-24);x.lineTo(34,-24);x.lineTo(48,30);x.moveTo(-14,-24);x.lineTo(6,30);x.lineTo(34,-24);x.stroke()});
    cell(7,()=>{x.fillStyle='rgba(40,34,42,.95)';x.beginPath();x.arc(0,0,100,0,TAU);x.fill();x.strokeStyle='rgba(120,108,112,.8)';x.lineWidth=7;for(const r of[96,66,34]){x.beginPath();x.arc(0,0,r,0,TAU);x.stroke()}for(let i=0;i<12;i++){x.rotate(TAU/12);x.fillRect(40,-4,50,8)}});
    const blob=(k,a)=>()=>{for(let i=0;i<k;i++){const px=g.r(-50,50),py=g.r(-50,50),r=g.r(20,62),q=x.createRadialGradient(px,py,1,px,py,r);q.addColorStop(0,`rgba(10,7,14,${a})`);q.addColorStop(1,'rgba(10,7,14,0)');x.fillStyle=q;x.fillRect(-128,-128,256,256)}};
    cell(8,blob(9,.32));cell(9,()=>{x.fillStyle='rgba(18,18,20,.24)';x.fillRect(-105,-105,210,210);x.strokeStyle='rgba(12,12,14,.4)';x.lineWidth=5;x.strokeRect(-105,-105,210,210);for(let i=0;i<260;i++){x.fillStyle=`rgba(${g.chance(.5)?'10,10,12':'150,146,140'},.16)`;x.fillRect(g.r(-104,100),g.r(-104,100),4,4)}});
    cell(10,()=>{const q=x.createLinearGradient(0,-122,0,122);q.addColorStop(0,'rgba(8,5,22,.72)');q.addColorStop(.35,'rgba(8,5,22,.3)');q.addColorStop(1,'rgba(8,5,22,0)');x.fillStyle=q;x.fillRect(-128,-128,256,256)});
    cell(11,()=>{x.strokeStyle='rgba(10,8,14,.7)';x.lineWidth=3;for(let k=0;k<5;k++){let px=g.r(-90,90),py=-115;x.beginPath();x.moveTo(px,py);while(py<110){px=clamp(px+g.r(-22,22),-115,115);py+=g.r(8,24);x.lineTo(px,py)}x.stroke()}});
    cell(12,word('WAIT'));cell(13,word('HERE'));cell(14,blob(22,.12));
    cell(15,()=>{x.strokeStyle='rgba(8,6,12,.45)';x.lineWidth=9;for(const r of[84,106]){x.beginPath();x.arc(-60,60,r,-1.5,.2);x.stroke()}});
    const t=tex(c);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return t})();
  T.puff=(()=>{const n=128,c=canv(n),x=c.getContext('2d');const f=fbm(n,5,4,g),im=x.createImageData(n,n);for(let y=0;y<n;y++)for(let i=0;i<n;i++){const d=hyp(i-64,y-64)/64,a=clamp((1-d)*1.7-(1-f[y*n+i])*.9);const p=(y*n+i)*4;im.data[p]=im.data[p+1]=im.data[p+2]=200+f[y*n+i]*55;im.data[p+3]=smooth(0,1,a)*255}x.putImageData(im,0,0);return tex(c,false)})();
  T.glow=(()=>{const c=canv(128),x=c.getContext('2d'),q=x.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.3,'rgba(255,255,255,.42)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,128,128);return tex(c,false)})();
  T.lamp=(()=>{const c=canv(128),x=c.getContext('2d'),im=x.createImageData(128,128);for(let y=0;y<128;y++)for(let i=0;i<128;i++){const d=Math.min(1,hyp(i-63.5,y-63.5)/63),p=(y*128+i)*4;im.data[p]=im.data[p+1]=im.data[p+2]=255;im.data[p+3]=255*Math.pow(1-d*d,2.6)*(.35+.65*(1-d))}x.putImageData(im,0,0);return tex(c,false)})();
  T.cone=(()=>{const c=canv(128,64),x=c.getContext('2d');const im=x.createImageData(128,64);for(let y=0;y<64;y++)for(let i=0;i<128;i++){const u=i/127,w=.12+u*.8,d=Math.abs(y-31.5)/31.5/w;const p=(y*128+i)*4;im.data[p]=im.data[p+1]=im.data[p+2]=255;im.data[p+3]=255*smooth(1,.1,d)*Math.pow(1-u,1.6)*smooth(0,.04,u)}x.putImageData(im,0,0);return tex(c,false)})();
}
// photograph onto a pale wall, colour included but pulled towards white so that each building keeps its own tint
function rub2(x,n,k,r,amt){if(!PIC[k])return;const s=n/r,c=canv(n),q=c.getContext('2d',{willReadFrequently:true});for(let i=0;i<r;i++)for(let j=0;j<r;j++)q.drawImage(PIC[k],i*s,j*s,s,s);const d=q.getImageData(0,0,n,n).data,im=x.getImageData(0,0,n,n),e=im.data,m=[0,0,0];for(let i=0;i<n*n;i++)for(let t=0;t<3;t++)m[t]+=d[i*4+t];for(let t=0;t<3;t++)m[t]/=n*n;for(let i=0;i<n*n;i++)for(let t=0;t<3;t++)e[i*4+t]*=1+(d[i*4+t]/m[t]-1)*amt;x.putImageData(im,0,0)}
// ---------- materials ----------
const M={},U={hdr:{value:null},time:{value:0},night:{value:0},cl:{value:new THREE.Vector4(0,0,.55,0)},wet:{value:0},rain:{value:0},pl:{value:new THREE.Vector2(1e6,1e6)},noise:{value:null}};
let macroFn=null;
// Tileable microrelief with roughness correlated to the same height field.
function surfaceDetail(seed,strength){
  const n=256,r=RNG(seed),h=fbm(n,9,5,r),fine=tileNoise(n,128,r);
  for(let i=0;i<h.length;i++)h[i]=h[i]*.72+fine[i]*.28;
  const rough=grey(n,h,.56,1.18);rough.colorSpace=THREE.NoColorSpace;
  return {normalMap:fromHeight(n,h,strength),roughnessMap:rough};
}
function buildMaterials(){
  T.pore=surfaceDetail(927,1.15);
  T.grit=surfaceDetail(823,1.7);
  T.panel=surfaceDetail(743,.19);
  U.noise.value=T.noise;const S=o=>new THREE.MeshStandardMaterial({vertexColors:true,...o});const v2=k=>new THREE.Vector2(k,k);
  // large-scale dirt/fade so nothing tiles visibly from the drone
  const macro=(m,amt,q=0)=>{const nt=noTile(q),NM=THREE.ShaderChunk.normal_fragment_maps.replace(/texture2D\( normalMap, vNormalMapUv \)/g,'ntex(normalMap,vNormalMapUv)')+(MOBILE?'':'\nif(uRn>.02&&gPd>.03){vec2 r=rpl(vWp.xz,uTm);normal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,gPd*.8)+(viewMatrix*vec4(r.x,0.,r.y,0.)).xyz*gPd*uRn*.55);}\n');m.onBeforeCompile=s=>{s.uniforms.uN=U.noise;s.uniforms.uWet=U.wet;s.uniforms.uRn=U.rain;s.uniforms.uTm=U.time;s.vertexShader='varying vec3 vWp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader='varying vec3 vWp;uniform sampler2D uN;uniform float uWet,uRn,uTm;float gPd;\n'+(MOBILE?'':RIPPLE)+nt.pars+s.fragmentShader.replace('#include <normal_fragment_maps>',NM).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    {
    #ifdef USE_ROUGHNESSMAP
    roughnessFactor=roughness*ntex(roughnessMap,vMapUv).g;
    #endif
    float pud=smoothstep(.5,.66,texture2D(uN,vWp.xz*.021+.13).r*.6+texture2D(uN,vWp.zx*.083).r*.4);gPd=pud*uWet;roughnessFactor=mix(roughnessFactor,mix(.36,.06,pud),uWet);diffuseColor.rgb*=1.-uWet*mix(.36,.6,pud);}`).replace('#include <map_fragment>',nt.map+`
    {vec4 t=ntex(map,vMapUv);t.rgb*=ntS;diffuseColor*=t;}
    {float a=texture2D(uN,vWp.xz*.0061).r,b=texture2D(uN,vWp.zx*.031+.3).r;diffuseColor.rgb*=1.+${amt.toFixed(2)}*(a*.9+b*.7-.8);}`)};m.customProgramCacheKey=()=>'macro'+amt+'_'+q;return m};macroFn=macro;
  M.asphalt=macro(S({map:T.asphalt,roughnessMap:T.grit.roughnessMap,normalMap:T.asphaltN,normalScale:v2(.55),roughness:.84}),.6);
  M.slab=macro(S({map:T.slab,roughnessMap:T.pore.roughnessMap,normalMap:T.slabN,normalScale:v2(.5),roughness:.82}),.5,4);
  M.paver=macro(S({map:T.paver,roughnessMap:T.grit.roughnessMap,normalMap:T.paverN,normalScale:v2(.5),roughness:.75}),.5,-8);
  M.grass=macro(S({map:T.grass,normalMap:T.grassN,normalScale:v2(1.),roughness:.95}),.7);
  M.soil=macro(S({map:T.soft,normalMap:T.softN,normalScale:v2(1.2),roughness:.95}),.7);
  M.roof=macro(S({map:T.roof,roughnessMap:T.pore.roughnessMap,normalMap:T.roofN,normalScale:v2(.6),roughness:.86}),.45);M.deckw=S({map:T.wood,...T.panel,roughness:.62});
  M.rib=S({map:T.rib,normalMap:T.ribN,roughness:.5,metalness:.35});
  M.tile=S({map:T.tile,...T.pore,roughness:.75});
  M.paint=macro(S({map:T.asphalt,roughness:.7,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),.6);
  // boats, planes and trains: painted panels with seams, rivets and streaks, glass where it is dark, planks where it is brown
  {const cr='craft';M[cr]=S({map:T.wood,roughness:.46,metalness:0,envMapIntensity:.75});M[cr].onBeforeCompile=s=>{s.uniforms.uN=U.noise;s.fragmentShader='uniform sampler2D uN;float cW,cG;float seam(float x,float w){float f=abs(fract(x)-.5);float a=fwidth(x)*1.2;return smoothstep(.5-w-a,.5-w*.3,f);}\n'+s.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',`#include <color_fragment>
    {vec3 c=vColor.rgb;float l=dot(c,vec3(.3,.59,.11));cW=smoothstep(.035,.09,c.r-c.b)*smoothstep(.5,.4,c.r-c.g)*step(c.r,.62)*step(c.g,c.r)*step(.02,l);cG=smoothstep(.05,.02,l)*step(c.r,c.b*1.15);
    vec3 w=texture2D(map,vMapUv*vec2(.42,.85)).rgb;float pl=max(seam(vMapUv.y*5.,.045),0.);vec3 wood=c*(w/vec3(.42,.26,.15))*(1.-.5*pl);
    vec2 q=vMapUv;float fw=max(fwidth(q.x),fwidth(q.y)),near=1.-smoothstep(.012,.05,fw);float sm=max(seam(q.x*.55,.006),seam(q.y*.9+.23,.009))*.22;float rv=(1.-smoothstep(.006,.014,length(vec2(fract(q.x*8.)-.5,abs(fract(q.y*.9+.23)-.5)*8.89-4.1)/8.)))*near*.25;
    float d=texture2D(uN,q*.11).r,e=texture2D(uN,vec2(q.x*.9,q.y*.06)).r;vec3 pt=c*(1.-sm-rv)*(1.-.14*smoothstep(.45,.85,d)-.10*smoothstep(.55,.9,e));diffuseColor.rgb=mix(mix(pt,wood,cW),c,cG);}`).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(roughness+.12*texture2D(uN,vMapUv*.2).r,.66,cW),.05,cG);').replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(metalness,.0,cW);')};M[cr].customProgramCacheKey=()=>cr}
  // roads: traffic wears two paths into every lane, drips oil between them and drags dust along; one picture per lane, 16 m long
  {const n=512,h=256,g=RNG(808),c=canv(n,h),x=c.getContext('2d'),im=x.createImageData(n,h),d=im.data,A=fbm(n,4,6,g),B=fbm(n,3,5,g),F=fbm(n,32,3,g);
   for(let j=0;j<h;j++)for(let i=0;i<n;i++){const v=(j+.5)/h,sx=(j*2%n)*n+((i>>3)%n),st=A[sx]*.7+A[(j*2%n)*n+((i>>1)%n)]*.3,bl=B[(j*2%n)*n+i],e=(q,w)=>Math.exp(-((v-q)**2)/(2*w*w));let t=e(.24,.062)+e(.76,.062),o=e(.5,.075),k=e(0,.05)+e(1,.05);
     // l: above zero pales the road, below zero darkens it
     let l=t*(.30+.5*(st-.5))-o*(.52+.9*(bl-.5))+k*.12*(.4+bl)+(st-.5)*.8+(bl-.5)*.6+(F[(j*2%n)*n+i]-.5)*.5;const p=(j*n+i)*4,a=clamp(Math.abs(l)*.5,0,.36)*smooth(0,.09,Math.min(v,1-v));const u=l>0?[176,172,164]:[20,20,24];d[p]=u[0];d[p+1]=u[1];d[p+2]=u[2];d[p+3]=a*255}
   x.putImageData(im,0,0);
   // sealed cracks: glossy black lines wandering along the joints
   const seal=(X,Y,a,L,w)=>{x.strokeStyle='rgba(12,12,14,.62)';x.lineWidth=w;x.beginPath();x.moveTo(X,Y);for(let i=0;i<L;i++){a+=g.r(-.35,.35);a*=.93;X+=Math.cos(a)*9;Y+=Math.sin(a)*9;x.lineTo(X,Y);if(g.chance(.06)){x.stroke();const b=a+g.pick([-1,1])*1.2;x.beginPath();x.moveTo(X,Y);x.lineTo(X+Math.cos(b)*22,Y+Math.sin(b)*22);x.stroke();x.beginPath();x.moveTo(X,Y)}}x.stroke()};seal(30,14,0,34,2.2);seal(260,236,0,20,1.8);
   T.wear=tex(c);M.wear=new THREE.MeshStandardMaterial({map:T.wear,transparent:true,depthWrite:false,roughness:.62,polygonOffset:true,polygonOffsetFactor:-.6,polygonOffsetUnits:-1,vertexColors:true});M.wear.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','diffuseColor.a*=vColor.r;')}}
  // kerbstones painted black and white, scuffed by tyres; one pair is 2 m
  {const n=256,g=RNG(33),c=canv(n,64),x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#e9e5dc';x.fillRect(0,0,n,64);x.fillStyle='#232326';x.fillRect(0,0,n/2,64);for(let i=0;i<420;i++){x.fillStyle=g.pick(['rgba(120,114,106,.5)','rgba(150,142,130,.4)','rgba(40,38,38,.35)']);x.fillRect(g.r(0,n),g.r(0,64),g.r(1,9),g.r(1,4))}x.fillStyle='rgba(20,18,18,.8)';for(const q of[0,n/2])x.fillRect(q,0,3,64);T.kerb=tex(c);M.kerb=S({map:T.kerb,roughness:.8})}
  M.track=S({map:T.track,normalMap:T.trackN,normalScale:v2(1.1),roughness:.88});
  M.solid=S({roughness:.72});M.metal=S({roughness:.34,metalness:.7});M.gun=S({roughness:.42,metalness:.55});
  M.pool=S({roughness:.08,metalness:0,normalMap:T.softN,normalScale:v2(.25)});
  M.fac=T.fac.map(f=>S({map:f.map,roughnessMap:f.rough,normalMap:f.norm,roughness:1,metalness:0,emissive:0xffffff,emissiveMap:f.glow,emissiveIntensity:0}));
  M.shop=S({map:T.shop,roughness:.5,emissive:0xffffff,emissiveMap:T.shopE,emissiveIntensity:0});
  M.decal=new THREE.MeshStandardMaterial({map:T.decal,transparent:true,depthWrite:false,roughness:.8,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
  M.leaf=S({roughness:.62,side:THREE.DoubleSide});
  M.leaf.onBeforeCompile=s=>{s.uniforms.uT=U.time;s.uniforms.uPl=U.pl;s.vertexShader='uniform float uT;varying vec2 vIx;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vIx=vec2(1e5);
    #ifdef USE_INSTANCING
    vIx=instanceMatrix[3].xz;
    {float p=instanceMatrix[3].x*.13+instanceMatrix[3].z*.09,k=max(0.,position.y-1.)*.02;transformed.x+=(sin(uT*1.3+p)+.5*sin(uT*3.1+p*3.+position.z))*k;transformed.z+=cos(uT*1.1+p+position.x*.6)*k;}
    #endif`);
    // sun glowing through leaves
    s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.55,.3,.06)*uSunK;').replace('void main() {','uniform float uSunK;uniform vec2 uPl;varying vec2 vIx;\nvoid main() {\nif(length(vIx-uPl)<4.2&&mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)+step(.5,fract(gl_FragCoord.y*.25))>.5)discard;');s.uniforms.uSunK=U.sunK};
  U.sunK={value:.6};
  // shallow water that drains onto the sand; depth arrives in the first texture coordinate
  M.water=new THREE.MeshStandardMaterial({color:0x0f5d73,roughness:.14,metalness:.05,normalMap:T.softN,transparent:true});
  M.water.onBeforeCompile=s=>{s.uniforms.uT=U.time;s.uniforms.uN=U.noise;s.uniforms.uRk=U.rk;s.vertexShader='varying vec3 vWp;varying float vDp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;vDp=uv.x;');
    s.fragmentShader='varying vec3 vWp;varying float vDp;uniform float uRk;uniform float uT;uniform sampler2D uN;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    float n1=texture2D(uN,vWp.xz*.02+uT*.008).r,n2=texture2D(uN,vWp.zx*.055-uT*.012).r;float dep=vDp+.12*sin(uT*.7+n1*6.);float sh=clamp(dep*.6,0.,1.);
    diffuseColor.rgb=mix(vec3(.06,.4,.38),vec3(.008,.085,.15),smoothstep(0.,.95,sh));
    {float k=uRk*smoothstep(-3400.,-2200.,vWp.z)*smoothstep(5500.,6300.,vWp.x)*(1.-smoothstep(300.,800.,vWp.z)),m=texture2D(uN,vWp.xz*.0045+.2).r*.6+texture2D(uN,vWp.zx*.017).r*.4;diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.030,.085,.075),vec3(.13,.125,.075),smoothstep(.38,.70,m)),k*.88);}
    float f=smoothstep(.2,.0,abs(dep-.05-n2*.12))+.7*smoothstep(.1,0.,abs(fract(dep*.8-uT*.05)-.5+n1*.35-.17))*smoothstep(1.5,.2,dep)*step(0.,dep)*smoothstep(.35,.7,n2);
    f*=smoothstep(.25,.6,n2+.12);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.9,.86),clamp(f,0.,1.));diffuseColor.a=clamp(smoothstep(-.02,.5,dep)*.9+smoothstep(.6,1.8,dep)*.12+f,0.,1.);`).replace('#include <normal_fragment_maps>',`
    vec3 w1=texture2D(normalMap,vWp.xz*.035+uT*vec2(.012,.007)).xyz*2.-1.,w2=texture2D(normalMap,vWp.zx*.09-uT*vec2(.015,.02)).xyz*2.-1.;vec3 wn=normalize(vec3((w1.xy+w2.xy)*.5,1.));normal=normalize((viewMatrix*vec4(wn.x,wn.z,-wn.y,0.)).xyz);`)};
  // one material for every car: metalness and roughness come per vertex
  const Phys=MOBILE?S:o=>new THREE.MeshPhysicalMaterial({vertexColors:true,clearcoat:.9,clearcoatRoughness:.06,...o});
  const car=m=>{m.onBeforeCompile=s=>{s.uniforms.uN=U.noise;s.uniforms.uSunC=U.sunC;s.vertexShader='attribute vec2 mr;varying vec2 vMR;varying vec3 vWk,vWn,vOp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMR=mr;vOp=position;vWk=(modelMatrix*vec4(position,1.)).xyz;vWn=mat3(modelMatrix)*normal;');
    // glass shows sky, cloud and leaves gliding past; paint carries a softer copy, a film of dust and metal flake
    s.fragmentShader='varying vec2 vMR;varying vec3 vWk,vWn,vOp;uniform sampler2D uN;uniform float uSunC;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    {vec3 n=normalize(vWn),e=normalize(vWk-cameraPosition),r=reflect(e,n);float up=smoothstep(.05,.7,r.y),gl=step(vMR.y,.09)*step(vMR.x,.2);
    vec2 q=vWk.xz*.016+r.xz*.16;float a=texture2D(uN,q).r,b=texture2D(uN,q*3.7+.3).r,c=texture2D(uN,q*11.+.7).r;float cl=smoothstep(.40,.72,a*.6+b*.4),lf=smoothstep(.50,.60,a*.45+c*.35+b*.2);
    vec3 sky=mix(vec3(.30,.42,.58),vec3(.86,.88,.90),cl)*(1.-.72*lf);float fr=pow(1.-clamp(-dot(e,n),0.,1.),4.);
    totalEmissiveRadiance+=sky*up*uSunC*mix((.045+.3*fr)*step(vMR.y,.3)*step(.05,vMR.y),.17+.4*fr,gl);}`).replace('#include <color_fragment>',`#include <color_fragment>
    {float pn=step(.2,vMR.x)*step(vMR.y,.3),d=texture2D(uN,vOp.xz*.23+.1).r,d2=texture2D(uN,vOp.xz*1.3).r,s1=texture2D(uN,vec2(vOp.x*.12,vOp.z*2.1)).r;
    diffuseColor.rgb*=1.-pn*(.16*smoothstep(.45,.8,d)+.07*(s1-.4));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.38,.32),pn*.10*smoothstep(.5,.85,d2));}`).replace('#include <roughnessmap_fragment>','float roughnessFactor=vMR.y;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vMR.x;')};m.customProgramCacheKey=()=>'car';return m};U.sunC={value:1};U.rk={value:0};
  M.car=car(Phys({envMapIntensity:1.7}));M.burnt=new THREE.MeshStandardMaterial({color:0x2a2322,roughness:.9,metalness:.25,map:T.soft,side:THREE.DoubleSide});
  M.tailOff=new THREE.MeshStandardMaterial({color:0x7a0a08,roughness:.3});M.tailOn=new THREE.MeshBasicMaterial({color:new THREE.Color(6,.22,.1)});M.tailDay=new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,.07,.05)});M.headOn=new THREE.MeshBasicMaterial({color:new THREE.Color(9,8.4,7.4)});M.tailDim=new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,.08,.05)});
  M.red=new THREE.MeshBasicMaterial({color:new THREE.Color(14,.4,.4)});M.blue=new THREE.MeshBasicMaterial({color:new THREE.Color(.5,1.6,16)});M.offR=new THREE.MeshStandardMaterial({color:0x5a0d12,roughness:.2});M.offB=new THREE.MeshStandardMaterial({color:0x10204f,roughness:.2});
  const add=o=>new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,...o});
  // street lamps brighten what is already there instead of laying a glow over it
  M.lamp=add({map:T.lamp,color:new THREE.Color(1.5,.85,.36),premultipliedAlpha:true,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.DstColorFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor});
  // drifting cloud shadows on everything the sun touches
  const LF=THREE.ShaderChunk.lights_fragment_begin,key='getDirectionalLightInfo( directionalLight, directLight );';if(LF.includes(key)&&!LF.includes('USE_CLOUD')){THREE.ShaderChunk.lights_fragment_begin=LF.replace(key,key+`
    #ifdef USE_CLOUD
    {vec3 wp=transpose(mat3(viewMatrix))*(-vViewPosition)+cameraPosition;vec2 q=(wp.xz+wp.y*vec2(1.2,1.))*.0052+uCl.xy;float c=cln(q)*.62+cln(q*2.3+7.)*.28+cln(q*5.1)*.1;directLight.color*=1.-uCl.z*smoothstep(.5-uCl.w*.35,.66-uCl.w*.35,c);}
    #endif`);THREE.ShaderChunk.lights_pars_begin=`#ifdef USE_CLOUD
    uniform vec4 uCl;float clh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*43.);}float cln(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(clh(i),clh(i+vec2(1,0)),f.x),mix(clh(i+vec2(0,1)),clh(i+vec2(1,1)),f.x),f.y);}
    #endif\n`+THREE.ShaderChunk.lights_pars_begin}
  // real sunlight throws a sharp shadow at the foot of a pole and a soft one at its tip: look for what blocks the light,
  // measure how far above the ground it is, and blur the edge by that much. shadowRadius carries the size of the sun.
  if(!MOBILE){const K='shadowmap_pars_fragment',c=THREE.ShaderChunk[K],h='float getShadow( sampler2D shadowMap,',a=c.lastIndexOf(h),b=c.indexOf('#endif\n\t#if NUM_SUN_LIGHT_SHADOWS',a);if(a>0&&b>a)THREE.ShaderChunk[K]=c.slice(0,a)+`float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
      vec3 sc=shadowCoord.xyz/shadowCoord.w;vec3 dx=dFdx(sc),dy=dFdy(sc);if(sc.x<0.||sc.x>1.||sc.y<0.||sc.y>1.||sc.z>1.)return 1.;
      float det=dx.x*dy.y-dx.y*dy.x;vec2 gr=abs(det)>1e-14?vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/det:vec2(0.);
      vec2 tx=1./shadowMapSize;float z=sc.z+shadowBias,ph=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),se=max(shadowRadius*.2,tx.x*2.),sum=0.,n=0.;
      for(int i=0;i<18;i++){float r=pow((float(i)+.2)/18.,1.7)*se,a=float(i)*2.39996+ph;vec2 o=vec2(cos(a),sin(a))*r;float zr=z+clamp(dot(gr,o),-.015,.015),d=textureLod(shadowMap,sc.xy+o,0.).r;if(d<zr){sum+=d;n+=1.;}}
      if(n<.5)return 1.;float w=clamp((z-sum/n)*shadowRadius,tx.x*1.15,se*1.15),s=0.;
      for(int i=0;i<22;i++){float r=sqrt((float(i)+.5)/22.)*w,a=float(i)*2.39996+ph;vec2 o=vec2(cos(a),sin(a))*r;s+=step(z+clamp(dot(gr,o),-.015,.015),textureLod(shadowMap,sc.xy+o,0.).r);}
      return mix(1.,s/22.,shadowIntensity);}
    `+c.slice(b);else console.error('soft shadows: chunk not found')}
  for(const k in M){for(const m of[].concat(M[k])){if(!m||!m.isMeshStandardMaterial)continue;m.defines={...m.defines,USE_CLOUD:''};if(/^(car|craft|water|leaf|pool|gun|burnt)$/.test(k)||m.transparent)m.defines.NO_SMART='';const o=m.onBeforeCompile;m.onBeforeCompile=(s,g)=>{surfU(s);s.uniforms.uCl=U.cl;o.call(m,s,g)};if(!Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey'))m.customProgramCacheKey=()=>'c_'+k}}
  M.blob=new THREE.MeshBasicMaterial({map:T.glow,color:0,transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
}
