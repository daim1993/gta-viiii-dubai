'use strict';
// ---------- the land beyond the city ----------
// The coast is in front of the city and the mountains stand behind it. Between them, out past the last towers, lie four places
// joined by the Desert Road: the Rust Yards, the tent camp, the green valley and the Hollow Caves.
// Everything here is added to the map while the game loads, so tools/mkmap.py can still rebuild the city on its own.
const WZ={
  scrap:{x:4950,z:1960,r:430,name:'Rust Yards',sub:'Scrap, neon and bad company'},
  tent:{x:6230,z:3060,r:400,name:'Al Badiya Camp',sub:'Tents, coffee and camels'},
  forest:{x:7750,z:1080,r:700,name:'Green Valley',sub:'Old trees and a quiet lake'},
  cave:{x:8850,z:2660,r:250,name:'Hollow Caves',sub:'Nobody goes in after dark'}};
const WE0=DXB.E.length,WET={},WNODE={};
// signed distance into the mountains: below zero is plain, above zero the ground climbs
const upland=(x,z)=>.538*x+.843*z-5938;
const inland=(x,z)=>(x+2500)*.82+(z+2250)*.57;
// soft noise with no grid to it, -1 to 1
const wvn=(()=>{const h=(i,j)=>{let n=Math.imul(i,374761393)^Math.imul(j,668265263);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};return(x,z)=>{const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*f*(f*(f*6-15)+10),v=g*g*g*(g*(g*6-15)+10);return((h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v)*2-1}})();
const wfb=(x,z,o=4)=>{let s=0,a=.55,t=0;for(let k=0;k<o;k++){s+=a*wvn(x,z);t+=a;const y=x*.8-z*.6;z=x*.6+z*.8;x=y*2.03+7.1;z=z*2.03+3.7;a*=.5}return s/t};
const wridge=(x,z,o=4)=>{let s=0,a=.55,t=0;for(let k=0;k<o;k++){s+=a*(1-Math.abs(wvn(x,z)));t+=a;const y=x*.8-z*.6;z=x*.6+z*.8;x=y*2.05+1.7;z=z*2.05+9.2;a*=.5}return s/t};
// standing water out here: a middle, a size, and how wavy the edge is
const WPOOLS=[{x:7600,z:985,r:92,w:.22,k:3},{x:6172,z:3205,r:25,w:.2,k:5},{x:8840,z:2666,r:23,w:.16,k:9},{x:8786,z:2566,r:17,w:.2,k:2},{x:8916,z:2742,r:14,w:.18,k:4},{x:8742,z:2716,r:12,w:.2,k:7}];
const poolR=(p,a)=>p.r*(1+p.w*(.6*Math.sin(a*2+p.k)+.4*Math.sin(a*3+p.k*2.3)+.25*Math.sin(a*5+p.k*1.7)));
const poolD=(x,z)=>{let b=1e9;for(const p of WPOOLS){const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d-p.r*1.5<b)b=Math.min(b,d-poolR(p,Math.atan2(dz,dx)))}return b};
// ---- roads. Each line runs through its points as a smooth curve; a word in the list is a junction shared with other lines
if(TERR&&DXB.B.length>30000){
  const N=DXB.N,E=DXB.E,own={a:172,b:2153,c:2191,d:1638},J={a:N[172],b:N[2153],c:N[2191],d:N[1638],yard:[4640,1700,0],yard2:[5180,1590,0],mid:[5560,1520,0],wood:[7200,1730,0],wood2:[8180,1900,0],cave:[8960,2120,0],camp:[6230,2830,0],camp2:[6730,2650,0],hole:[8876,2372,0],y1:[4760,2060,0],y2:[5190,2100,0],pass:[8560,3420,0]};
  for(const k in J)if(own[k]===undefined){own[k]=N.length;N.push(J[k])}Object.assign(WNODE,own);
  const nm={};const line=(name,kind,pts)=>{if(nm[name]===undefined){nm[name]=DXB.names.length;DXB.names.push(name)}const P=pts.map(p=>typeof p==='string'?[...J[p].slice(0,2),p]:p);let seg=[],from=null;const out=[];
    for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[Math.min(P.length-1,i+1)],d=P[Math.min(P.length-1,i+2)];if(b[2]){if(from){seg.push([b[0],b[1]]);out.push([from,b[2],seg])}from=b[2];seg=[[b[0],b[1]]]}if(i===P.length-1)break;
      const L=Math.hypot(c[0]-b[0],c[1]-b[1]),n=Math.max(2,Math.round(L/11));for(let k=1;k<n;k++){const t=k/n,q=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);seg.push([q(0),q(1)])}if(!b[2]||1)if(!c[2])seg.push([c[0],c[1]])}
    for(const[a,b,s]of out){WET[E.length]=kind;const f=[];for(const p of s)f.push(p[0],p[1],0);E.push(kind==='tar'?[own[a],own[b],4,1,0,.15,4.7,0,nm[name],f,0]:[own[a],own[b],6,1,0,0,3.7,0,nm[name],f,0])}};
  line('Desert Road','tar',['a',[3700,1890],[4200,1800],'yard','yard2','mid',[6050,1500],[6650,1560],'wood',[7650,1830],'wood2',[8600,1960],'cave',[9400,1960],[9660,1500],[9640,700],[9380,-100],[9040,-900],'c']);
  line('Creek End Road','tar',['b',[5470,-250],[5380,300],[5560,900],'mid']);
  line('Camp Road','tar',['d',[3700,3090],[4400,3120],[5200,2960],'camp','camp2',[7050,2330],'wood']);
  line('Mountain Pass','tar',['cave',[9270,2420],[9420,2820],[9240,3230],[8900,3300],'pass',[8180,3390],[7800,3180],[7380,3230],[7050,2950],'camp2']);
  line('Yard Lane','dirt',['yard',[4690,1880],'y1',[4960,2230],'y2',[5250,1850],'yard2']);line('Neon Alley','dirt',['y1',[4860,1950],[5020,1960],'y2']);
  line('Forest Track','dirt',['wood',[7330,1430],[7280,1120],[7420,830],[7740,760],[8060,900],[8150,1200],[8020,1500],'wood2']);
  line('Camp Track','dirt',['camp',[6040,2990],[6020,3230],[6240,3370],[6480,3240],[6560,2960],'camp2']);
  line('Cave Track','dirt',['cave',[8930,2240],'hole']);
  // buildings that were in the way of the new roads go
  const hit=new Set();for(let i=WE0;i<E.length;i++){const f=E[i][9];for(let k=0;k<f.length;k+=3)hit.add(Math.floor(f[k]/20)+','+Math.floor(f[k+1]/20))}
  DXB.B=DXB.B.filter(b=>{let x=0,z=0;const n=b.p.length/2;for(let i=0;i<b.p.length;i+=2){x+=b.p[i]/n;z+=b.p[i+1]/n}const r=Math.hypot(b.p[0]-x,b.p[1]-z)+9,q=Math.ceil(r/20);if(x<3200||z<-1800)return true;for(let a=-q;a<=q;a++)for(let c=-q;c<=q;c++)if(hit.has(Math.floor(x/20+a)+','+Math.floor(z/20+c))&&Math.hypot(a,c)*20<r+20)return false;return true});
}
// ---- tiles: which ones are open country, and the roads and water on them
const WTILE=new Set(),WLINES=[];
(()=>{if(!TERR||DXB.E.length===WE0)return;const T=DXB.T,S=DXB.ts,busy=new Set();for(const b of DXB.B)busy.add(Math.floor(b.p[0]/S)*1e6+Math.floor(b.p[1]/S));
  for(const k in T){const[i,j]=k.split(',').map(Number),t=T[k];if((i+.5)*S<3360||(j+.5)*S<-700||t.r||t.p||t.w||t.a||t.g||t.q||t.t||t.s)continue;let ok=true;for(let a=-1;a<2&&ok;a++)for(let b=-1;b<2;b++)if(busy.has((i+a)*1e6+j+b))ok=false;if(!ok)continue;WTILE.add(i*1e6+j);t.l=1;t.wild=1;delete t.v}
  const put=(P,key)=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}for(let i=Math.floor(x0/S);i<=Math.floor(x1/S);i++)for(let j=Math.floor(z0/S);j<=Math.floor(z1/S);j++){const t=T[i+','+j];if(!t)continue;let Q=P;if(key==='a'){for(const[ax,lim,sg]of[[0,i*S,1],[0,i*S+S,-1],[1,j*S,1],[1,j*S+S,-1]]){const o=[];for(let n=0;n<Q.length;n++){const a=Q[n],b=Q[(n+1)%Q.length],da=(a[ax]-lim)*sg,db=(b[ax]-lim)*sg;if(da>=0)o.push(a);if(da>=0!==db>=0){const u=da/(da-db);o.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u])}}Q=o;if(!Q.length)break}if(Q.length<3)continue}const r=[];for(const p of Q)r.push(Math.round((p[0]-i*S)*10),Math.round((p[1]-j*S)*10));(t[key]||(t[key]=[])).push([r])}};
  for(let i=WE0;i<DXB.E.length;i++){const f=DXB.E[i][9],hw=DXB.E[i][6],n=f.length/3,L=[],sd=k=>{const a=Math.max(0,k-1),b=Math.min(n-1,k+1),dx=f[b*3]-f[a*3],dz=f[b*3+1]-f[a*3+1],l=Math.hypot(dx,dz)||1;return[-dz/l*hw,dx/l*hw]};for(let k=0;k<n;k++)L.push([f[k*3],f[k*3+1]]);WLINES.push({p:L,hw,k:WET[i]});
    for(let k=0;k<n-1;k++){const a=L[k],b=L[k+1],p=sd(k),q=sd(k+1);put([[a[0]-p[0],a[1]-p[1]],[b[0]-q[0],b[1]-q[1]],[b[0]+q[0],b[1]+q[1]],[a[0]+p[0],a[1]+p[1]]],'wr')}}
  for(const p of WPOOLS){const P=[];for(let k=0;k<48;k++){const a=k/48*Math.PI*2,r=poolR(p,a);P.push([p.x+Math.cos(a)*r,p.z+Math.sin(a)*r])}put(P,'a')}})();
// ---- the height of the land
function makeLand(){if(!TERR)return;const t0=performance.now(),C=40,w=Math.ceil(HF.w*HF.c/C)+3,h=Math.ceil(HF.h*HF.c/C)+3,X=i=>HF.x0+(i-1)*C,Z=j=>HF.z0+(j-1)*C,S=DXB.ts;
  // how far each point is from the sea, the creek and the canal
  const c=canv(w,h),g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.fillRect(0,0,w,h);g.fillStyle='#fff';for(const k in DXB.T){const q=DXB.T[k].a;if(!q||DXB.T[k].wild)continue;const[i,j]=k.split(',');g.setTransform(.1/C,0,0,.1/C,(i*S-HF.x0)/C+1.5,(j*S-HF.z0)/C+1.5);for(const p of q){g.beginPath();for(const r of p){g.moveTo(r[0],r[1]);for(let n=2;n<r.length;n+=2)g.lineTo(r[n],r[n+1]);g.closePath()}g.fill('evenodd')}}
  const px=g.getImageData(0,0,w,h).data,D=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=X(i),z=Z(j),k=j*w+i;D[k]=px[k*4]>40||x<DXB.box[0]&&inland(x,z)<400||z<DXB.box[1]&&x<6900?0:1e5}
  const q2=C*1.414;for(let j=1;j<h;j++)for(let i=1;i<w-1;i++){const k=j*w+i;D[k]=Math.min(D[k],D[k-1]+C,D[k-w]+C,D[k-w-1]+q2,D[k-w+1]+q2)}for(let j=h-2;j>=0;j--)for(let i=w-2;i>0;i--){const k=j*w+i;D[k]=Math.min(D[k],D[k+1]+C,D[k+w]+C,D[k+w+1]+q2,D[k+w-1]+q2)}
  const AR=DXB.air,flat=(x,z)=>{let m=1;if(AR){const dx=x-AR.o[0],dz=z-AR.o[1],a=dx*AR.u[0]+dz*AR.u[1],b=-dx*AR.u[1]+dz*AR.u[0],o=Math.hypot(Math.max(AR.a0-a,0,a-AR.a1),Math.max(AR.b0-b,0,b-AR.b1));m*=smooth(120,900,o)}if(DXB.run){const r=DXB.run,o=Math.hypot(Math.max(0,Math.abs(x-r.x)-110),Math.max(r.z0-60-z,0,z-r.z1-60));m*=smooth(60,520,o)}return m*smooth(620,1500,Math.hypot(x-60,z-150)+380)};
  const raw=(x,z,d)=>{const s=inland(x,z),t=upland(x,z),out=smooth(-3300,-2300,t)*smooth(3300,4100,x)*smooth(-900,-100,z);
    let y=(smooth(300,5200,s)*15+(wfb(x/1500+3,z/1500,3)*.5+.5)*34*smooth(300,2000,s)+wfb(x/620,z/620+9,2)*5*smooth(300,1600,s))*smooth(110,780,d)*flat(x,z);
    if(out>0){const o=17+t*.004+wfb(x/900,z/900,3)*13+(1-Math.abs(wvn(x/170+wvn(x/400,z/400),z/310)))*4.2*(1-smooth(-300,500,t));y=lerp(y,Math.max(0,o),out)}
    const m=smooth(-60,2300,t);if(m>0)y+=m*m*(120+190*Math.pow(wridge(x/1150+5,z/1150+2,5),2.2))+smooth(0,900,t)*46*Math.pow(wridge(x/420,z/420,4),2);
    const far=Math.max(0,t-2600);return y+far*.12*(.5+wridge(x/1400,z/1400,3))};
  const A=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)A[j*w+i]=raw(X(i),Z(j),D[j*w+i]);
  // level places
  const lev=(x,z,r,e,y)=>{const q=y??raw(x,z,1e4);for(let j=0;j<h;j++){const dz=Z(j)-z;if(Math.abs(dz)>r+e)continue;for(let i=0;i<w;i++){const o=Math.hypot(X(i)-x,dz);if(o<r+e)A[j*w+i]=lerp(q,A[j*w+i],smooth(r,r+e,o))}}};
  lev(WZ.scrap.x,WZ.scrap.z,340,260);lev(WZ.tent.x,WZ.tent.z,230,260);lev(7600,985,170,240);lev(WZ.cave.x,WZ.cave.z,235,190,raw(8900,2150,1e4)+5);
  // smooth surface through the coarse points
  const a=HF.a=HF.t.image.data,W=HF.w,H=HF.h,b=t=>[(1-t)**3/6,(3*t**3-6*t*t+4)/6,(-3*t**3+3*t*t+3*t+1)/6,t**3/6],U=[];for(let i=0;i<W;i++){const u=i*HF.c/C+1,k=Math.floor(u);U.push([k-1,...b(u-k)])}
  const row=new Float32Array(W*h);for(let j=0;j<h;j++)for(let i=0;i<W;i++){const[k,p,q,r,s]=U[i],o=j*w+k;row[j*W+i]=(k<0?A[j*w]:A[o])*p+A[o+1]*q+A[o+2]*r+A[Math.min(o+3,j*w+w-1)]*s}
  for(let j=0;j<H;j++){const v=j*HF.c/C+1,k=Math.floor(v),[p,q,r,s]=b(v-k),o=Math.max(0,k-1)*W,o1=k*W,o2=Math.min(h-1,k+1)*W,o3=Math.min(h-1,k+2)*W;for(let i=0;i<W;i++)a[j*W+i]=row[o+i]*p+row[o1+i]*q+row[o2+i]*r+row[o3+i]*s}
  // roads out here are cut and filled: they keep a gentle gradient and the hillside meets them
  const BD=new Float32Array(W*H).fill(1e9),BH=new Float32Array(W*H),R=70,nd={};
  const prof=WLINES.map(l=>{const n=l.p.length;let y=l.p.map(p=>hAt(p[0],p[1]));for(let q=0;q<60;q++){const o=y.slice();for(let i=1;i<n-1;i++)y[i]=(o[i-1]+o[i]*2+o[i+1])/4}return y});
  WLINES.forEach((l,n)=>{const y=prof[n];for(let i=0;i<l.p.length-1;i++){const p=l.p[i],q=l.p[i+1],ex=q[0]-p[0],ez=q[1]-p[1],L=ex*ex+ez*ez||1,i0=Math.floor((Math.min(p[0],q[0])-R-HF.x0)/HF.c),i1=Math.ceil((Math.max(p[0],q[0])+R-HF.x0)/HF.c),j0=Math.floor((Math.min(p[1],q[1])-R-HF.z0)/HF.c),j1=Math.ceil((Math.max(p[1],q[1])+R-HF.z0)/HF.c);
    for(let j=Math.max(0,j0);j<=Math.min(H-1,j1);j++)for(let k=Math.max(0,i0);k<=Math.min(W-1,i1);k++){const x=HF.x0+k*HF.c-p[0],z=HF.z0+j*HF.c-p[1],t=clamp((x*ex+z*ez)/L),d=Math.hypot(x-ex*t,z-ez*t),o=j*W+k;if(d<BD[o]){BD[o]=d;BH[o]=lerp(y[i],y[i+1],t)}}}});
  for(let o=0;o<BD.length;o++)if(BD[o]<R)a[o]=lerp(BH[o],a[o],smooth(16,R,BD[o]));
  HF.t.needsUpdate=true;HF.ms=performance.now()-t0}
makeLand();
function wildInit(){}
