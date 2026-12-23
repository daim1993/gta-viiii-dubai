'use strict';
// ---------- an endless city ----------
// Nothing is stored for places you have not reached. Every street, block and building is worked out
// from its coordinates, so the city never ends and is the same when you come back.
// 1. A street grid with uneven spacing, where groups of blocks merge in different ways.
// 2. The whole grid is bent by a smooth field that never repeats, so no two blocks share an outline.
// 3. Named districts decide heights, colours, plants and what gets built.
// 4. Each block deals building shapes from its own shuffled deck, so neighbours never match.
const SEED=20261222;
function hash(a,b,k=0){let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(k+SEED|0,1274126177);h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>16,2246822519);return((h^h>>>15)>>>0)/4294967296}
const GAP=122;
const memo=f=>{const m=new Map();return i=>{let v=m.get(i);if(!v)m.set(i,v=f(i));return v}};
// odd-numbered streets may stop at merged blocks, so only even ones can be boulevards
const VX=memo(i=>{const b=i%2===0&&(i===0||hash(i,7,1)<.42);return{p:i*GAP+(hash(i,3,2)-.5)*34,b,h:b?13.7:6.2}});
const HZ=memo(j=>{const b=j%2===0&&hash(j,11,3)<.42;return{p:j*GAP+(hash(j,5,4)-.5)*34,b,h:b?13.7:6.2}});
// ---------- the bend: grid space (u,v) to world space (x,z) and back ----------
function n1(u,v){return 24*Math.sin(.0013*v+.9)+5*Math.sin(.0049*v+.0008*u+2.1)+2*Math.sin(.0087*v+.0019*u)}
function n2(u,v){return 22*Math.sin(.0014*u+4.2)+5*Math.sin(.0052*u-.0007*v)+2*Math.sin(.0083*u+.0021*v+1)}
const _j=[1,0,0,1];
function jac(u,v){const a=5*Math.cos(.0049*v+.0008*u+2.1),b=2*Math.cos(.0087*v+.0019*u),c=5*Math.cos(.0052*u-.0007*v),d=2*Math.cos(.0083*u+.0021*v+1);_j[0]=1+a*.0008+b*.0019;_j[1]=24*.0013*Math.cos(.0013*v+.9)+a*.0049+b*.0087;_j[2]=22*.0014*Math.cos(.0014*u+4.2)+c*.0052+d*.0083;_j[3]=1-c*.0007+d*.0021;return _j}
let FR=null; // when set, a local straight-edged frame so buildings keep flat walls
function W(u,v){if(FR){const a=u-FR.u,b=v-FR.v;return[FR.x+FR.a*a+FR.b*b,FR.z+FR.c*a+FR.d*b]}return[u+n1(u,v),v+n2(u,v)]}
function TH(u,v,h){const J=FR?[FR.a,FR.b,FR.c,FR.d]:jac(u,v),c=Math.cos(h),s=Math.sin(h);return Math.atan2(J[2]*c+J[3]*s,J[0]*c+J[1]*s)}
// a plot gets a square frame: turned to match its street, never slanted, and shrunk to stay inside the plot
function framed(u,v,fn,w=20,d=20){if(FR)return fn();const p=W(u,v),J=jac(u,v),t=Math.atan2(J[2]-J[1],J[0]+J[3]),c=Math.cos(t),s=Math.sin(t),e=Math.abs(c*J[1]+s*J[3]),kx=clamp(c*J[0]+s*J[2]-e*d/w,.72,1),kz=clamp(c*J[3]-s*J[1]-e*w/d,.72,1);FR={u,v,x:p[0],z:p[1],a:c*kx,b:-s*kz,c:s*kx,d:c*kz};try{return fn()}finally{FR=null}}
function inv(x,z){let u=x-n1(x,z),v=z-n2(x,z);for(let k=0;k<3;k++){const ex=u+n1(u,v)-x,ez=v+n2(u,v)-z,[a,b,c,d]=jac(u,v),D=1/(a*d-b*c);u-=(d*ex-b*ez)*D;v-=(a*ez-c*ex)*D}return[u,v]}
// ---------- how blocks merge: one of eight patterns per group of four ----------
const _pt=new Map();
function pattern(i,j){const I=Math.floor(i/2),J=Math.floor(j/2),k=I*1e6+J;let p=_pt.get(k);if(p!==undefined)return p;const d=districtAt((I*2+1)*GAP,(J*2+1)*GAP).kind,r=hash(I,J,5);const big={green:.55,beach:.5,mix:.12,down:.06,ind:.2,res:.12,old:.08}[d];p=I===0&&J===-1?0:r<big?1:[0,0,0,2,3,4,5,6,7][Math.floor(hash(I,J,6)*9)];_pt.set(k,p);return p}
const odd=i=>(i&1)===1;
function hasV(i,j){if(!odd(i))return true;const p=pattern(i-1,j),low=odd(j);return!(p===1||p===6||(p===2&&!low)||(p===3&&low))}
function hasH(j,i){if(!odd(j))return true;const p=pattern(i,j-1),r=odd(i);return!(p===1||p===7||(p===4&&!r)||(p===5&&r))}
const nodeOK=(i,j)=>!(odd(i)&&odd(j)&&pattern(i-1,j-1)===1);
const DIRS=[[0,-1],[1,0],[0,1],[-1,0]];
const armOK=(i,j,d)=>nodeOK(i,j)&&(d===0?hasV(i,j-1):d===1?hasH(j,i):d===2?hasV(i,j):hasH(j,i-1));
let nodeW=n=>W(VX(n[0]).p,HZ(n[1]).p);
// block that contains grid cell (i,j): owner is its top-left cell
const _bk=new Map();
function owner(i,j){let a=i,b=j;while(odd(a)&&!hasV(a,b))a--;while(odd(b)&&!hasH(b,a))b--;return[a,b]}
function blockAt(i,j){const[a,b]=owner(i,j),k=a*1e6+b;let B=_bk.get(k);if(B)return B;let e=a+1,f=b+1;if(odd(e)&&!hasV(e,b))e++;if(odd(f)&&!hasH(f,a))f++;const x0=VX(a).p+VX(a).h,x1=VX(e).p-VX(e).h,z0=HZ(b).p+HZ(b).h,z1=HZ(f).p-HZ(f).h,cx=(x0+x1)/2,cz=(z0+z1)/2,D=districtAt(cx,cz),big=e-a===2&&f-b===2,r=hash(a,b,9);
  let kind=D.kind;if(big)kind=kind==='beach'?(r<.8?'lagoon':'park'):kind==='green'?(r<.3?'lagoon':'park'):kind==='ind'?(r<.7?'ind':'lagoon'):r<.6?'park':'lagoon';else if(kind==='green')kind=r<.5?'park':'res';else if(kind==='beach')kind=r<.12?'park':r<.45?'mix':'down';else if(r<.05)kind='park';
  B={i:a,j:b,x0,x1,z0,z1,cx,cz,kind,D,big};const c=W(cx,cz);B.wx=c[0];B.wz=c[1];_bk.set(k,B);return B}
// ---------- districts: scattered centres, nearest one wins ----------
const NAMES=[['Coral','Marlin','Solana','Flamingo','Palmera','Mango','Sunset','Tamarind','Pelican','Hibiscus','Cobalt','Lantana','Starfish','Ibis','Papaya','Orchid','Cabana','Mirador','Calypso','Banyan','Seagrape','Paloma','Neptune','Magnolia'],{down:['Center','Square','Heights','Towers'],mix:['Row','Quarter','Village','Park East'],res:['Gardens','Terrace','Estates','Hills'],ind:['Works','Yards','Docks','Junction'],old:['Old Town','Market','Corners','Barrio'],beach:['Beach','Shores','Cove','Bay'],green:['Park','Commons','Groves','Greens']}];
const KINDS=['down','mix','res','beach','old','ind','mix','green','down','old','res','beach'];
const _ds=new Map(),DS=560;
function dsite(a,b){const k=a*1e6+b;let s=_ds.get(k);if(!s){const kind=a===0&&b===0?'mix':KINDS[((a*5+b*3)%12+12+Math.floor(hash(a,b,21)*3))%12];s={u:(a+.5+(hash(a,b,22)-.5)*.8)*DS-200,v:(b+.5+(hash(a,b,23)-.5)*.8)*DS-200,kind,id:k,name:NAMES[0][Math.floor(hash(a,b,24)*24)]+' '+NAMES[1][kind][Math.floor(hash(a,b,25)*4)],hue:hash(a,b,26),tall:.7+hash(a,b,27)*.75,tree:hash(a,b,28)};_ds.set(k,s)}return s}
function districtAt(u,v){const a=Math.floor((u+200)/DS),b=Math.floor((v+200)/DS);let m=1e18,o=null;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const s=dsite(a+i,b+j),d=(s.u-u)**2+(s.v-v)**2;if(d<m){m=d;o=s}}return o}
// ---------- ground height and surface under any point ----------
const WATER=-1;
const idxOf=(L,p)=>{let i=Math.round(p/GAP);while(L(i).p>p)i--;while(L(i+1).p<=p)i++;return i};
function roadAt(u,v,i,j){for(let a=i;a<=i+1;a++){const V=VX(a);if(Math.abs(u-V.p)<V.h){if(hasV(a,j))return true;for(let b=j;b<=j+1;b++)if(Math.abs(v-HZ(b).p)<HZ(b).h&&nodeOK(a,b))return true}}
  for(let b=j;b<=j+1;b++){const H=HZ(b);if(Math.abs(v-H.p)<H.h&&hasH(b,i))return true}return false}
const _g={y:0,slip:0,ramp:null,road:false};
const lagoonY=(B,u,v)=>{const e=Math.min(u-B.x0,B.x1-u,v-B.z0,B.z1-v),d=e+smooth(6,26,e)*(9*Math.sin(u*.041+v*.017)+7*Math.sin(v*.047-u*.021+1)+2.5*Math.sin(v*.11+u*.09)),s=Math.max(0,d-14);return .15-Math.min(3.4,s*.055)};
function ground(x,z){_g.ramp=null;_g.slip=0;const[u,v]=inv(x,z),i=idxOf(VX,u),j=idxOf(HZ,v);_g.road=roadAt(u,v,i,j);_g.y=_g.road?0:.15;
  if(!_g.road){const B=blockAt(i,j);if(B.kind==='lagoon'&&u>B.x0&&u<B.x1&&v>B.z0&&v<B.z1){const p=pierOf(B);if(p&&u>p[0]&&u<p[2]&&v>p[1]&&v<p[3])_g.y=.17;else{_g.y=lagoonY(B,u,v);_g.slip=Math.min(u-B.x0,B.x1-u,v-B.z0,B.z1-v)>5?1:0}}
    const c=CELLS.get(B.i*1e6+B.j);if(c)for(const q of c.grass)if(u>q[0]&&u<q[2]&&v>q[1]&&v<q[3]){_g.slip=.6;break}}
  for(const r of RAMPS){const c=Math.cos(r.a),s=Math.sin(r.a),lx=(x-r.x)*c+(z-r.z)*s,lz=-(x-r.x)*s+(z-r.z)*c;if(Math.abs(lx)<r.l/2&&Math.abs(lz)<r.w/2){_g.y+=r.h*(lx/r.l+.5);_g.ramp=r}}
  return _g}
function pierOf(B){if(B.pier!==undefined)return B.pier;const r=hash(B.i,B.j,31);if(r>.75)return B.pier=null;const m=lerp(B.z0,B.z1,.3+hash(B.i,B.j,32)*.4),w=5+hash(B.i,B.j,33)*4,L=(B.x1-B.x0)*(.45+.25*r);return B.pier=r<.37?[B.x0,m-w,B.x0+L,m+w]:[B.x1-L,m-w,B.x1,m+w]}

// ---------- solid shapes: convex outlines and circles, in a spatial hash ----------
const HC=16,HASH=new Map(),hk=(a,b)=>(a+1048576)*2097152+b+1048576;
let CUR=null; // the cell being built
function addCol(o){if(CUR.sink)return o;let x0,x1,z0,z1;if(o.box){x0=z0=1e18;x1=z1=-1e18;for(const p of o.poly){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}o.x=(x0+x1)/2;o.z=(z0+z1)/2}else{const r=o.r||0;x0=o.x-r;x1=o.x+r;z0=o.z-r;z1=o.z+r}
  o.k=[];for(let a=Math.floor(x0/HC);a<=Math.floor(x1/HC);a++)for(let b=Math.floor(z0/HC);b<=Math.floor(z1/HC);b++){const k=hk(a,b);let l=HASH.get(k);if(!l)HASH.set(k,l=[]);l.push(o);o.k.push(k)}CUR.cols.push(o);return o}
function dropCol(o){o.dead=true;for(const k of o.k){const l=HASH.get(k);if(!l)continue;const i=l.indexOf(o);if(i>=0){l[i]=l[l.length-1];l.pop()}if(!l.length)HASH.delete(k)}}
let _stamp=0;
function near(x,z,r,fn){const s=++_stamp;for(let a=Math.floor((x-r)/HC);a<=Math.floor((x+r)/HC);a++)for(let b=Math.floor((z-r)/HC);b<=Math.floor((z+r)/HC);b++){const l=HASH.get(hk(a,b));if(l)for(let q=l.length-1;q>=0;q--){const o=l[q];if(!o||o._s===s||o.dead)continue;o._s=s;if(fn(o)===true)return true}}return false}
// signed distance to a convex outline; fills _pd with the push direction
const _pd=[0,0];
function polyDist(P,x,z){let best=-1e18,ins=true,bd=1e18,nx=0,nz=0;for(let i=0,n=P.length;i<n;i++){const a=P[i],b=P[(i+1)%n],ex=b[0]-a[0],ez=b[1]-a[1],l=hyp(ex,ez)||1,ox=ez/l,oz=-ex/l,d=(x-a[0])*ox+(z-a[1])*oz;if(d>0)ins=false;if(d>best){best=d;if(ins||bd>1e17){nx=ox;nz=oz}}const t=clamp(((x-a[0])*ex+(z-a[1])*ez)/(l*l)),qx=x-a[0]-ex*t,qz=z-a[1]-ez*t,q=hyp(qx,qz);if(q<bd){bd=q;if(d>0&&q>1e-6){nx=qx/q;nz=qz/q}else if(d<=0){_pd[0]=ox;_pd[1]=oz}}}
  if(ins)return best;_pd[0]=nx;_pd[1]=nz;return bd}
function outline(pts){let A=0;const P=pts.map(p=>W(p[0],p[1]));for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];A+=a[0]*b[1]-b[0]*a[1]}if(A<0)P.reverse();return P}
const rectPts=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
const solid=(pts,h)=>addCol({box:1,poly:outline(pts),h});
const wall=(x0,z0,x1,z1,h)=>solid(rectPts(x0,z0,x1,z1),h);
const trunk=(x,z,r,h=6)=>{const p=W(x,z);return addCol({x:p[0],z:p[1],r,h,tree:1})};
function rayWalls(ox,oz,dx,dz,max,height=0){let best=max;const step=HC*.7,s=++_stamp;for(let t=0;t<=max+step;t+=step){const a=Math.floor((ox+dx*t)/HC),b=Math.floor((oz+dz*t)/HC);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=HASH.get(hk(a+i,b+j));if(l)for(const o of l){if(o._s===s||!o.box||o.h<=height)continue;o._s=s;
      let t0=0,t1=best;const P=o.poly;for(let k=0,n=P.length;k<n&&t0<=t1;k++){const p=P[k],q=P[(k+1)%n],nx=q[1]-p[1],nz=p[0]-q[0],den=dx*nx+dz*nz,num=(p[0]-ox)*nx+(p[1]-oz)*nz;if(Math.abs(den)<1e-9){if(num<0){t0=1;t1=0}}else{const h=num/den;if(den<0){if(h>t0)t0=h}else if(h<t1)t1=h}}if(t0<=t1&&t0<best)best=t0}}if(best<t-step)break}return best}

// ---------- cells: built a slice at a time, dropped when far away ----------
const CELLS=new Map();
const gb=(x,z,m)=>{let g=CUR.g[m];if(!g){g=CUR.g[m]=new GB();g.ws=CUR}return g};
function inst(name,x,y,z,rot=0,s=1,col=null,sy=0){const p=W(x,z);(CUR.inst[name]||(CUR.inst[name]=[])).push([p[0]-CUR.ox,y,p[1]-CUR.oz,TH(x,z,rot),s,col,sy||s]);return[CUR,name,CUR.inst[name].length-1]}
const live=k=>({push(p){const w=W(p.x??p[0],p.z??p[k==='fount'?2:1]);if(k==='slots')CUR.slots.push({...p,x:w[0],z:w[1],h:TH(p.x,p.z,p.h)});else if(k==='fount')FOUNTS.push({c:CUR,p:[w[0],p[1],w[1]]});else CUR[k].push(w)}});
const SLOTS=live('slots'),LAMPS=live('lamps'),FOUNT=live('fount'),FOUNTS=[],RAMPS=[];
const mapRects={push(q){CUR.bld.push(outline(rectPts(q[0],q[1],q[2],q[3])))}};
const markMap=(k,a,b,c,d)=>CUR.area.push([k,outline(rectPts(a,b,c,d))]);
const markGrass=(a,b,c,d)=>CUR.grass.push([a,b,c,d]);
const SPOTS={spray:{push(p){const w=W(p[0],p[1]);CUR.spray.push(w)}}};
function prop(type,x,z,rot=0,col=null,y){const d=PROPS[type],ref=inst('p:'+type,x,y===undefined?.15:y,z,rot,1,col);const w=W(x,z),o={prop:type,x:w[0],z:w[1],r:d.r,h:d.h,m:d.m,rot:TH(x,z,rot),col,ref,y:y===undefined?.15:y};if(d.wide){o.box=0;o.wide=d.wide}addCol(o);return o}
const decal=(x,z,w,l,rot,cell,y=.02)=>{const c=Math.cos(rot),s=Math.sin(rot),hx=l/2,hz=w/2,P=(a,b)=>[x+a*c-b*s,y,z+a*s+b*c],u0=(cell%4)/4+.004,u1=u0+.242,v1=1-(cell>>2)/4-.004,v0=v1-.242;gb(x,z,'decal').quad(P(-hx,-hz),P(-hx,hz),P(hx,hz),P(hx,-hz),[1,1,1],[u0,v0,u1,v0,u1,v1,u0,v1])};
function ao(x0,z0,x1,z1,y=.165,w=2){const mx=(x0+x1)/2,mz=(z0+z1)/2;decal(mx,z0-w/2,x1-x0,w,PI/2,10,y);decal(mx,z1+w/2,x1-x0,w,-PI/2,10,y);decal(x0-w/2,mz,z1-z0,w,0,10,y);decal(x1+w/2,mz,z1-z0,w,PI,10,y)}
function palm(x,z,r,y=.15){const s=r.r(.8,1.18),a=r.r(0,TAU);inst('palmTrunk',x,y,z,a,s);inst('palmTop',x,y,z,a,s);trunk(x,z,.28)}
function tree(x,z,r,kind){const s=r.r(.7,1.15),a=r.r(0,TAU),k=kind||(r.chance(.12)?'jaca':'tree');inst('treeTrunk',x,.15,z,a,s);inst(k,x,.15,z,a,s);trunk(x,z,.28)}
const roadKit=r=>{
  const A=C(0x524b4e),AP=C(0x716a69),W=C(0xe9dccf),Y=C(0xe0a03a),GN=C(0x2cb038),CON=C(0xb79a8c);
  const seg=(ver,line,a,b,b0,b1)=>{ // a,b: start and end along the road; line: road record
    const L=line,P=(u,v)=>ver?[L.p+u,v]:[v,L.p+u],hd=ver?-PI/2:0;// heading of +u side traffic
    const rect=(u0,u1,v0,v1,y,col,m,sc)=>{for(let v=v0;v<v1-.01;v+=56){const w=Math.min(v+56,v1);const p=P(u0,v),q=P(u1,w);gb((p[0]+q[0])/2,(p[1]+q[1])/2,m).flat(Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[0],q[0]),Math.max(p[1],q[1]),y,col,sc)}};
    const mark=(u0,u1,v0,v1,col=W,y=.012)=>rect(u0,u1,v0,v1,y,col,'paint',5);
    const H=L.h;rect(-H,H,a,b,0,A,'asphalt',13);
    rect(-H,-H+2.4,a+7,b-7,.004,AP,'paint',13);rect(H-2.4,H,a+7,b-7,.004,AP,'paint',13);
    for(const s of[-1,1]){ // stop line and crossing at the end each lane arrives at
      const e=s>0===ver?a:b,k=s>0===ver?1:-1; // +u traffic goes -z when vertical, +x when horizontal
      const lo=L.b?2.6:.2;const t=e+k*5.6;mark(s>0?lo:-H+2.4,s>0?H-2.4:-lo,Math.min(t,t+k*.45),Math.max(t,t+k*.45));}
    for(const[e,k]of[[a,1],[b,-1]])for(let u=-H+.7;u<H-.5;u+=1.25)mark(u,u+.62,Math.min(e+k*1.1,e+k*4.4),Math.max(e+k*1.1,e+k*4.4));
    if(L.b){
      const m0=a+9,m1=b-9;rect(-2.5,2.5,m0,m1,.16,CON,'slab',6);rect(-2.05,2.05,m0+3,m1-3,.2,C(0x6b2f22),'soil',5);
      for(const s of[-1,1]){rect(s>0?2.5:-2.62,s>0?2.62:-2.5,m0,m1,.17,C(0x9c7f74),'solid',4);const q=P(s*2.5,(m0+m1)/2);
        const bb=gb(q[0],q[1],'solid'),p0=P(s*2.56,m0),p1=P(s*2.56,m1);bb.box((p0[0]+p1[0])/2,0,(p0[1]+p1[1])/2,ver?.16:m1-m0,.17,ver?m1-m0:.16,C(0xa98c80))}
      for(let v=m0+5;v<m1-4;v+=r.r(9,12)){const p=P(r.r(-.4,.4),v);palm(p[0],p[1],r,.2)}
      for(let v=m0+3.6;v<m1-3.6;v+=r.r(.8,1.7)){const p=P(r.r(-1.5,1.5),v);inst(r.chance(CUR.D.hue*.7)?'flower':'bush',p[0],.2,p[1],r.r(0,TAU),r.r(.6,1.15))}
      for(const s of[-1,1]){for(let v=a+12;v<b-10;v+=7)mark(s*6-.06,s*6+.06,v,v+2.4);mark(s*2.85-.05,s*2.85+.05,a+9,b-9,Y);
        const g0=a+7,g1=b-7,cut=s>0===ver?[g0,g0+22]:[g1-22,g1];// opens before the junction for right turns
        const u0=s>0?9.65:-11.25,u1=u0+1.6;rect(u0,u1,s>0===ver?cut[1]:g0,s>0===ver?g1:cut[0],.014,GN,'paint',5);
        for(let v=cut[0];v<cut[1]-1;v+=2.4)rect(u0,u1,v,v+1.2,.014,GN,'paint',5);
        mark(s*9.55-.05,s*9.55+.05,g0,g1);mark(s*11.32-.05,s*11.32+.05,g0,g1);
        const dir=s>0?hd:hd+PI,e=s>0===ver?a:b,k=s>0===ver?1:-1;
        for(const[u,cell]of[[4.25,4],[7.75,3]]){const p=P(s*u,e+k*12);decal(p[0],p[1],2.4,4.4,dir,cell)}
        if(r.chance(.45)){for(const u of[4.25,7.75]){let p=P(s*u,e+k*20);decal(p[0],p[1],2.5,4.6,dir,12);p=P(s*u,e+k*26);decal(p[0],p[1],2.5,4.6,dir,13)}}else{const p=P(s*7.75,e+k*19);decal(p[0],p[1],2.4,4.4,dir,2)}
        for(let v=a+30;v<b-20;v+=38){const p=P(s*10.45,v);decal(p[0],p[1],1.4,2.2,dir,6)}}
    }else{for(let v=a+7;v<b-7;v+=5.5)mark(-.07,.07,v,v+3,Y);for(const s of[-1,1]){const e=s>0===ver?a:b,k=s>0===ver?1:-1,dir=s>0?hd:hd+PI;const p=P(s*1.95,e+k*(r.chance(.5)?11:16));decal(p[0],p[1],2.3,4.4,dir,r.chance(.5)?0:1)}}
    for(const s of[-1,1]){for(let v=a+9;v<b-9;v+=6.2){mark(Math.min(s*H,s*(H-2.2)),Math.max(s*H,s*(H-2.2)),v,v+.09);if(v+6.2<b-9){const p=P(s*(H-1.25),v+3.1);if(r.chance(.5))SLOTS.push({x:p[0],z:p[1],h:s>0?hd:hd+PI,s:r()*1e9|0})}}}
    for(let k=0;k<L.h*1.3;k++){const p=P(r.r(-H+1,H-1),r.r(a+4,b-4));if(L.b&&Math.abs(ver?p[0]-L.p:p[1]-L.p)<3)continue;const t=r();if(t<.2)decal(p[0],p[1],.8,.8,r.r(0,6),7);else if(t<.55)decal(p[0],p[1],r.r(1.5,4),r.r(2,6),r.r(0,6),8);else if(t<.72)decal(p[0],p[1],r.r(1.4,2.6),r.r(3,9),hd,9);else if(t<.9)decal(p[0],p[1],3,r.r(5,9),hd+r.r(-.3,.3),11);else decal(p[0],p[1],7,7,r.r(0,6),15)}
    for(const s of[-1,1])for(const u of(L.b?[4.25,7.75]:[1.95]))for(let v=a;v<b;v+=20)decal(...P(s*u,v+10),2.2,20,hd,14); // darkened wheel lanes
    for(const s of[-1,1])for(let v=a+15+(s>0?0:14);v<b-9;v+=29){if(r.chance(.06))continue;const p=P(s*(H+.9),v),rot=ver?(s>0?PI:0):(s>0?-PI/2:PI/2);prop('lamp',p[0],p[1],rot);LAMPS.push([p[0]+Math.cos(rot)*2.9,p[1]+Math.sin(rot)*2.9])}
    if(L.b)for(const s of[-1,1])for(let v=a+10;v<b-8;v+=r.r(11,15)){const p=P(s*(H+2),v+4);rect(s*(H+2)-1,s*(H+2)+1,v+2.6,v+5.4,.17,C(0x5a2a20),'soil',5);palm(p[0],p[1],r);inst('bush',p[0]+.5,.15,p[1]+.6,0,.6)}
    else for(const s of[-1,1])for(let v=a+12;v<b-10;v+=r.r(10,19)){const p=P(s*(H+1.6),v);rect(s*(H+1.6)-.8,s*(H+1.6)+.8,v-.8,v+.8,.17,C(0x4a2a22),'soil',5);r.chance(CUR.D.tree)?palm(p[0],p[1],r):tree(p[0],p[1],r,CUR.D.hue>.8&&r.chance(.6)?'jaca':0)}
  };
  return seg};
const PAL={wall:[0xe6d8c4,0xd9c3a6,0xc2997a,0xece6db,0xbdb2a6,0x9c6450,0xd8cec4,0x9aa9aa,0xcab196,0xe4dbca,0x8a5446],roof:[0xb0a8a4,0xcdc4ba,0x85807f,0x9d928c,0xc0b6aa,0x6e6968]};
// walls with facade texture
function walls(x0,z0,x1,z1,y0,y1,col,k,shop){const m=gb((x0+x1)/2,(z0+z1)/2,'fac'+k),s=1/14,o=Math.abs((x0*7+z0*3)|0)%4*.25;const ys=shop?y0+4.2:y0;const f=(b,ax,az,bx,bz,a0,a1,su,sv,v0)=>{const l=hyp(bx-ax,bz-az);const n=su>0?l*su:Math.max(1,Math.round(l/14));b.quad([ax,a0,az],[bx,a0,bz],[bx,a1,bz],[ax,a1,az],col,[o,v0,o+n,v0,o+n,v0+(a1-a0)*sv,o,v0+(a1-a0)*sv])};
  const E=[[x0,z1,x1,z1],[x1,z1,x1,z0],[x1,z0,x0,z0],[x0,z0,x0,z1]];for(const e of E){if(shop)f(gb((x0+x1)/2,(z0+z1)/2,'shop'),...e,y0,ys,1/14,1/4.2,0);f(m,...e,ys,y1,s,s,0)}}
function parapet(x0,z0,x1,z1,y,col,h=.9,t=.35){const b=gb((x0+x1)/2,(z0+z1)/2,'solid'),c=tint(col,1.05);b.box((x0+x1)/2,y,z0+t/2,x1-x0,h,t,c);b.box((x0+x1)/2,y,z1-t/2,x1-x0,h,t,c);b.box(x0+t/2,y,(z0+z1)/2,t,h,z1-z0-2*t,c);b.box(x1-t/2,y,(z0+z1)/2,t,h,z1-z0-2*t,c)}
function roofStuff(x0,z0,x1,z1,y,r,kind){const w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,b=gb(cx,cz,'solid'),mt=gb(cx,cz,'metal');const px=()=>r.r(x0+1.8,x1-1.8),pz=()=>r.r(z0+1.8,z1-1.8);
  const ac=(x,z,s)=>{const g=C(0xc9c6c4);b.box(x,y,z,2.4*s,1.3*s,1.7*s,g);mt.cyl(x-.5*s,y+1.3*s,z,.5*s,.5*s,.1,12,C(0x3c3a42));mt.cyl(x+.6*s,y+1.3*s,z,.5*s,.5*s,.1,12,C(0x3c3a42));};
  if(kind==='none')return;if(w<6||d<6){ac(cx,cz,.8);return}
  if(kind==='lawn'){gb(cx,cz,'grass').flat(x0+1.2,z0+1.2,x1-1.2,z1-1.2,y+.06,C(0x5f7c36),8);b.box(cx,y+.06,cz,2,.4,.9,C(0xb0563a));for(let i=0;i<4;i++)inst('bush',px(),y,pz(),r.r(0,6),.8);return}
  if(kind==='terrace'){gb(cx,cz,'paver').flat(x0+.4,z0+.4,x1-.4,z1-.4,y+.05,C(0xad8a76),4);const cl=[0xf2ede4,0x36c0a0,0xf2ede4,0xe0643a];for(let i=0;i<w*d/22;i++){const x=px(),z=pz(),a=r.i(0,3)*PI/2,c=C(r.pick(cl));const t=r();if(t<.35){b.box(x,y,z,1.9,.4,.75,c,a);b.box(x-Math.cos(a)*.75,y+.4,z-Math.sin(a)*.75,.4,.3,.75,c,a)}else if(t<.6){b.box(x,y,z,2.2,.45,.9,c,a);b.box(x+Math.sin(a)*.4,y+.45,z-Math.cos(a)*.4,2.2,.4,.2,c,a);b.box(x-Math.sin(a)*1.3,y,z+Math.cos(a)*1.3,1.1,.35,.7,C(0x7a4a30),a)}else if(t<.75){b.cyl(x,y,z,.05,.05,2.3,5,C(0x444));b.cyl(x,y+2.1,z,1.5,.06,.55,8,c)}else inst(r.chance(.5)?'flower':'bush',x,y,z,0,.9)}return}
  if(kind==='pool'){gb(cx,cz,'paver').flat(x0+.4,z0+.4,x1-.4,z1-.4,y+.05,C(0xcbb9a4),4);const pw=w*.5,pd=Math.min(d*.42,7);b.box(cx,y,cz,pw+.8,.28,pd+.8,C(0xf2e8dc));gb(cx,cz,'pool').flat(cx-pw/2,cz-pd/2,cx+pw/2,cz+pd/2,y+.3,C(0x18b8c8),6);for(let i=0;i<w/2.2-1;i++){const x=x0+2+i*2.2;b.box(x,y,z1-2,.75,.35,1.9,C(0xf4efe6));b.box(x,y+.35,z1-1.3,.75,.3,.4,C(0xe0643a))}return}
  if(kind==='heli'){const q=Math.min(w,d)*.36;b.cyl(cx,y,cz,q,q,.35,28,C(0x5c5660));b.cyl(cx,y+.35,cz,q*.86,q*.86,.02,28,C(0xe8c23a));b.cyl(cx,y+.37,cz,q*.8,q*.8,.02,28,C(0x5c5660));for(const s of[-1,1])b.box(cx+s*q*.28,y+.4,cz,q*.14,.02,q*.9,C(0xf4efe6));b.box(cx,y+.4,cz,q*.5,.02,q*.14,C(0xf4efe6));if(q>4.5)inst('heli',cx,y+.42,cz,r.r(0,6),.9);return}
  if(kind==='solar'){for(let x=x0+2;x<x1-2.6;x+=2.6)for(let z=z0+2.4;z<z1-2;z+=4){mt.quad([x,y+.3,z+1.6],[x+2.2,y+.3,z+1.6],[x+2.2,y+1.1,z-1],[x,y+1.1,z-1],C(0x14234e));b.box(x+1.1,y,z-1,2,1,.08,C(0x8a8a90))}return}
  // general plant room, ducts, skylights, vents
  const n=clamp(w*d/70,2,12);for(let i=0;i<n;i++){const x=px(),z=pz(),t=r();if(t<.42)ac(x,z,r.r(.7,1.2));else if(t<.6){const l=r.r(3,Math.min(w,d)*.5);mt.box(x,y+.3,z,r.chance(.5)?l:.6,.5,.6,C(0xa9a6a8));}else if(t<.78)mt.cyl(x,y,z,.25,.25,r.r(.8,1.6),8,C(0x9a979a));else{b.box(x,y,z,2.6,.35,1.7,C(0xd8d2cc));gb(cx,cz,'pool').flat(x-1.1,z-.65,x+1.1,z+.65,y+.37,C(0x28405c),3)}}
  if(w>12&&d>12){const x=r.r(x0+4,x1-4),z=r.r(z0+4,z1-4);b.box(x,y,z,4.5,2.8,3.4,C(0xc7b2a2));b.box(x,y+2.8,z,4.9,.2,3.8,C(0x8c7d84))}
  if(r.chance(.18)){const x=px(),z=pz();for(const a of[-1,1])for(const c of[-1,1])b.box(x+a*.9,y,z+c*.9,.14,2,.14,C(0x4a3a34));b.cyl(x,y+2,z,1.4,1.4,2.2,12,C(0x8a5a3c));b.cyl(x,y+4.2,z,1.5,.1,.8,12,C(0x5a4038))}}
function house(x0,z0,x1,z1,r,face){ // lot with lawn, hip roof, drive, maybe a pool
  gb((x0+x1)/2,(z0+z1)/2,'grass').flat(x0,z0,x1,z1,.17,C(r.pick([0x64803a,0x587638,0x77803e])),8);markGrass(x0,z0,x1,z1);
  const w=x1-x0,d=z1-z0,hw=Math.min(w*r.r(.56,.7),18),hd=Math.min(d*r.r(.42,.52),14),cx=(x0+x1)/2+r.r(-1,1),cz=face>0?z1-5-hd/2:z0+5+hd/2,a=cx-hw/2,e=cx+hw/2,b=cz-hd/2,f=cz+hd/2,H=3.6+(r.chance(.35)?3.2:0),col=C(r.pick([0xf2e6d6,0xe7c9a4,0xd8a47c,0xbfd0cc,0xf0d8c8,0xc9887a]));
  walls(a,b,e,f,.15,H,col,3,false);wall(a,b,e,f,H+2);ao(a,b,e,f,.185);mapRects.push([a,b,e,f,H]);
  const o=.7,A=a-o,B=b-o,E=e+o,F=f+o,R=(F-B)/2,rh=H+R*.62,t=gb(cx,cz,'tile'),rc=C(r.pick([0xa3604a,0x94523f,0x725a50,0xa9765c,0x655c60])),k=1/4;const m=(B+F)/2,i0=A+R,i1=Math.max(i0+.1,E-R);
  const q=(p1,p2,p3,p4)=>{const l=hyp(p2[0]-p1[0],p2[2]-p1[2]),s=hyp(p4[0]-p1[0],p4[1]-p1[1],p4[2]-p1[2]);t.quad(p1,p2,p3,p4,rc,[0,0,l*k,0,l*k,s*k,0,s*k])};
  q([A,H,F],[E,H,F],[i1,rh,m],[i0,rh,m]);q([E,H,B],[A,H,B],[i0,rh,m],[i1,rh,m]);q([E,H,F],[E,H,B],[i1,rh,m],[i1,rh,m]);q([A,H,B],[A,H,F],[i0,rh,m],[i0,rh,m]);
  const s=gb(cx,cz,'solid');s.box(cx+hw*.25,H,m+R*.4,.9,R*.62+.8,.9,C(0x8a4a38));if(r.chance(.35))gb(cx,cz,'metal').quad([cx-3,H+R*.62*.3+.12,F-R*.3],[cx+1,H+R*.62*.3+.12,F-R*.3],[cx+1,H+R*.62*.8+.12,F-R*.8],[cx-3,H+R*.62*.8+.12,F-R*.8],C(0x16244c));
  const dz0=face>0?f:z0,dz1=face>0?z1:b,dx=r.chance(.5)?a+2.2:e-2.2;gb(dx,cz,'slab').flat(dx-1.8,dz0,dx+1.8,dz1,.18,C(0xc9ac98),6);if(r.chance(.6))SLOTS.push({x:dx,z:(dz0+dz1)/2,h:face>0?PI/2:-PI/2,s:r()*1e9|0});
  const bz=face>0?(z0+b)/2:(f+z1)/2,bd=Math.abs(face>0?b-z0:z1-f);if(bd>9&&r.chance(.6)){const pw=r.r(6,9),pd=r.r(3.4,4.6);s.box(cx,.1,bz,pw+2.4,.12,pd+2.4,C(0xe6cbb0));gb(cx,cz,'pool').flat(cx-pw/2,bz-pd/2,cx+pw/2,bz+pd/2,.24,C(0x14b4c6),6);for(let i=0;i<3;i++)s.box(cx-3+i*1.4,.22,bz+pd/2+2.1,.7,.3,1.7,C(0xf4efe6))}
  for(let i=0;i<4;i++){const tx=r.r(x0+2,x1-2),tz=r.r(z0+2,z1-2);if(tx>a-3&&tx<e+3&&tz>b-3&&tz<f+3||Math.abs(tx-dx)<3||Math.abs(tz-bz)<5)continue;r.chance(.4)?palm(tx,tz,r):tree(tx,tz,r)}
  for(let i=0;i<9;i++)inst(r.chance(.4)?'flower':'bush',r.r(a,e),.15,r.chance(.5)?f+.9:b-.9,0,r.r(.6,1));
  for(let z=z0+1.6;z<z1-1.5;z+=3.05)if(Math.abs(z-(face>0?z1:z0))>6)prop('fence',x0+.1,z,PI/2);
}
function parking(x0,z0,x1,z1,r){const cx=(x0+x1)/2,cz=(z0+z1)/2;gb(cx,cz,'asphalt').flat(x0,z0,x1,z1,.165,C(0x54465a),13);const p=gb(cx,cz,'paint'),W=C(0xe9dccf);const alongX=x1-x0>=z1-z0;const L=alongX?[x0,x1]:[z0,z1],Q=alongX?[z0,z1]:[x0,x1];
  for(const[q,s]of[[Q[0],1],[Q[1],-1]])for(let v=L[0]+1.2;v<L[1]-1;v+=2.9){const a=[v-.05,v+.05],b=[Math.min(q+s*.3,q+s*5.2),Math.max(q+s*.3,q+s*5.2)];alongX?p.flat(a[0],b[0],a[1],b[1],.175,W,5):p.flat(b[0],a[0],b[1],a[1],.175,W,5);if(v+2.9<L[1]-1&&r.chance(.6)){const u=v+1.45,t=q+s*2.7;SLOTS.push(alongX?{x:u,z:t,h:s*PI/2+(r.chance(.3)?PI:0),s:r()*1e9|0}:{x:t,z:u,h:r.chance(.3)?0:PI,s:r()*1e9|0})}}
  for(let i=0;i<5;i++)decal(r.r(x0+2,x1-2),r.r(z0+2,z1-2),r.r(2,4),r.r(2,4),r.r(0,6),8,.18);markMap('lot',x0,z0,x1,z1)}
function plaza(x0,z0,x1,z1,r){const cx=(x0+x1)/2,cz=(z0+z1)/2;gb(cx,cz,'paver').flat(x0,z0,x1,z1,.17,C(0xc49a82),4);const s=gb(cx,cz,'solid');const bed=(x,z,w,d)=>{s.box(x,.1,z,w,.45,d,C(0xc9a48e));gb(cx,cz,'soil').flat(x-w/2+.25,z-d/2+.25,x+w/2-.25,z+d/2-.25,.56,C(0x5a2a20),5);wall(x-w/2,z-d/2,x+w/2,z+d/2,.5);palm(x,z,r,.5);for(let i=0;i<w*d/2.5;i++)inst(r.chance(.45)?'flower':'bush',x+r.r(-w/2+.6,w/2-.6),.5,z+r.r(-d/2+.6,d/2-.6),0,r.r(.6,.9))};
  if(x1-x0>18&&z1-z0>18){s.cyl(cx,.1,cz,4.4,4.4,.6,28,C(0xe2c4ac));gb(cx,cz,'pool').cyl(cx,.5,cz,3.9,3.9,.25,28,C(0x1c98b0));s.cyl(cx,.5,cz,.9,.6,1.5,14,C(0xe2c4ac));trunk(cx,cz,4.4,.8);FOUNT.push([cx,2,cz])}
  for(const[a,b]of[[.2,.2],[.8,.2],[.2,.8],[.8,.8]])bed(lerp(x0,x1,a),lerp(z0,z1,b),4,2.6);
  for(let i=0;i<(x1-x0)*(z1-z0)/90;i++){const x=r.r(x0+2,x1-2),z=r.r(z0+2,z1-2);if(hyp(x-cx,z-cz)<7)continue;r.chance(.5)?prop('table',x,z,r.r(0,6),r.pick([0xe8482c,0x22a884,0xf2ede4,0xf0b030])):prop('bench',x,z,r.i(0,3)*PI/2)}}
function park(x0,z0,x1,z1,r,big){if(!big&&x1-x0>130)big=false;const cx=(x0+x1)/2,cz=(z0+z1)/2;markMap('park',x0,z0,x1,z1);markGrass(x0,z0,x1,z1);
  gb(cx,cz,'grass').flat(x0,z0,x1,z1,.17,hueCol(.24+CUR.D.hue*.05,.34,.24+CUR.D.tree*.05),8);
  const path=(a,b,c,d)=>{const l=hyp(c-a,d-b),n=Math.ceil(l/20),h=Math.atan2(d-b,c-a),q=Math.cos(h),s=Math.sin(h);for(let i=0;i<n;i++){const t0=i/n*l,t1=(i+1)/n*l+.2,P=(t,o)=>[a+q*t-s*o,.19,b+s*t+q*o];const m=P((t0+t1)/2,0);gb(m[0],m[2],'paver').quad(P(t0,-1.7),P(t0,1.7),P(t1,1.7),P(t1,-1.7),C(0xd9a07c),[0,0,.85,0,.85,(t1-t0)/4,0,(t1-t0)/4])}};
  path(x0,z0,x1,z1);path(x1,z0,x0,z1);if(big){path(cx,z0,cx,z1);path(x0,cz,x1,cz)}
  const lake=big?[cx+42,cz-38,24]:null;if(lake){gb(lake[0],lake[1],'soil').cyl(lake[0],.1,lake[1],26,25.6,.12,40,C(0xb08a62));gb(lake[0],lake[1],'pool').cyl(lake[0],.12,lake[1],24,24,.14,40,C(0x1a6f86));trunk(lake[0],lake[1],24,.4)}
  const s=gb(cx,cz,'solid');if(big){s.cyl(cx,.1,cz,7,6.6,.5,24,C(0xe2c4ac));gb(cx,cz,'pool').cyl(cx,.5,cz,6,6,.18,28,C(0x1c98b0));s.cyl(cx,.5,cz,1.1,.7,2.4,14,C(0xe2c4ac));trunk(cx,cz,7,.8);FOUNT.push([cx,3,cz]);
    const c=[cx-46,cz+44];gb(c[0],c[1],'paint').flat(c[0]-15,c[1]-9,c[0]+15,c[1]+9,.2,C(0xb8482c),6);const L=C(0xf4efe6),p=gb(c[0],c[1],'paint');for(const o of[-14,0,14])p.flat(c[0]+o-.06,c[1]-7.5,c[0]+o+.06,c[1]+7.5,.215,L,5);for(const o of[-7.5,7.5])p.flat(c[0]-14,c[1]+o-.06,c[0]+14,c[1]+o+.06,.215,L,5)}
  const n=(x1-x0)*(z1-z0)/(big?100:85);for(let i=0;i<n;i++){const x=r.r(x0+3,x1-3),z=r.r(z0+3,z1-3);if(big&&(hyp(x-cx,z-cz)<11||hyp(x-lake[0],z-lake[1])<28||Math.abs(x-cx)<4||Math.abs(z-cz)<4||(Math.abs(x-cx+46)<18&&Math.abs(z-cz-44)<12)))continue;const u=(x-x0)/(x1-x0),v=(z-z0)/(z1-z0);if(Math.abs(u-v)<.04||Math.abs(u+v-1)<.04)continue;r.chance(.2)?palm(x,z,r):tree(x,z,r);if(r.chance(.4))inst('flower',x+1.6,.15,z+r.r(-1,1),0,1)}
  for(let i=0;i<(big?26:7);i++){const t=r(),k=r.chance(.5);prop('bench',lerp(x0,x1,t)+3,lerp(k?z0:z1,k?z1:z0,t)-1,r.r(0,6))}}
function industrial(x0,z0,x1,z1,r){const cx=(x0+x1)/2,cz=(z0+z1)/2;gb(cx,cz,'asphalt').flat(x0,z0,x1,z1,.165,C(0x6e5c60),13);markMap('lot',x0,z0,x1,z1);const Wd=x1-x0,D=z1-z0,s=gb(cx,cz,'solid'),rb=gb(cx,cz,'rib');
  const wh=(a,b,e,f)=>framed((a+e)/2,(b+f)/2,()=>{const H=r.r(7,10),col=C(r.pick([0xc9c2bc,0xb06a4a,0x8fa3a8,0xd8c4a8]));walls(a,b,e,f,.15,H,col,4,false);wall(a,b,e,f,H);ao(a,b,e,f,.18);mapRects.push([a,b,e,f,H]);const m=(b+f)/2,h=2.2,l=(e-a)/6,w=(f-b)/12;rb.quad([a-.4,H,f+.4],[e+.4,H,f+.4],[e+.4,H+h,m],[a-.4,H+h,m],col,[0,0,l,0,l,w,0,w]);rb.quad([e+.4,H,b-.4],[a-.4,H,b-.4],[a-.4,H+h,m],[e+.4,H+h,m],col,[0,0,l,0,l,w,0,w]);s.quad([a,H,b],[a,H,f],[a,H+h,m],[a,H+h,m],col);s.quad([e,H,f],[e,H,b],[e,H+h,m],[e,H+h,m],col);for(let x=a+4;x<e-3;x+=7)gb(cx,cz,'metal').cyl(x,H+h-.2,m,.6,.6,.8,10,C(0xa9a6a8))},e-a,f-b);
  wh(x0+3,z0+3,x0+Wd*.55,z0+D*.42);if(r.chance(.7))wh(x1-Wd*.36,z1-D*.46,x1-3,z1-3);
  const cc=[0xc2402a,0x2c6a94,0x2f7a4c,0xd89a2c,0x8a8d94,0x7a2f4a];for(let i=0;i<4;i++)for(let j=0;j<3;j++){if(r.chance(.25))continue;const x=x0+8+i*7,z=z1-7-j*3.1,n=r.i(1,3);for(let k=0;k<n;k++){const c=C(r.pick(cc));rb.box(x,.15+k*2.6,z,6.1,2.6,2.45,c,0,5)}wall(x-3.05,z-1.23,x+3.05,z+1.23,n*2.6);mapRects.push([x-3,z-1.2,x+3,z+1.2,3])}
  if(r.chance(.6)){for(let i=0;i<2;i++){const x=x1-9,z=z0+9+i*13;gb(cx,cz,'metal').cyl(x,.15,z,5,5,7,24,C(0xd6d0c8));s.cyl(x,7.15,z,5,1,1,24,C(0xc4bcb4));trunk(x,z,5,8);ao(x-4.5,z-4.5,x+4.5,z+4.5)}}
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){if(r.chance(.2))continue;const x=x1-24-i*7,z=z0+6+j*3.1;for(let k=0;k<r.i(1,3);k++)rb.box(x,.15+k*2.6,z,6.1,2.6,2.45,C(r.pick(cc)),0,5);wall(x-3.05,z-1.23,x+3.05,z+1.23,5);mapRects.push([x-3,z-1.2,x+3,z+1.2,3])}
  const yp=gb(cx,cz,'paint');for(let i=0;i<9;i++){const x=x0+Wd*.58+i*3.6;yp.flat(x-.07,cz-10,x+.07,cz-3,.18,C(0xe9dccf),5);if(r.chance(.6))SLOTS.push({x:x+1.8,z:cz-6.5,h:PI/2,s:r()*1e9|0,big:1})}for(let i=0;i<9;i++)decal(r.r(x0+4,x1-4),r.r(z0+4,z1-4),r.r(3,9),r.r(3,9),r.r(0,6),r.pick([8,14,15,14]),.18);
  for(let i=0;i<16;i++)prop(r.chance(.5)?'barrel':'crate',r.r(cx-8,cx+14),r.r(cz-7,cz+7),r.r(0,6));
  {const q={x:cx+Wd*.2,z:cz+2,a:r.pick([0,PI]),l:9,w:5,h:2.1};framed(q.x,q.z,()=>{ramp(q);const p=W(q.x,q.z);RAMPS.push({...q,x:p[0],z:p[1],a:TH(q.x,q.z,q.a),c:CUR})})}}
function ramp(q){const b=gb(q.x,q.z,'solid'),c=Math.cos(q.a),s=Math.sin(q.a),P=(a,z,y)=>[q.x+a*c-z*s,y,q.z+a*s+z*c],h=q.l/2,w=q.w/2,col=C(0xe58a2a),t=q.h+.17;b.quad(P(-h,w,.17),P(h,w,t),P(h,-w,t),P(-h,-w,.17),col);b.quad(P(h,w,.1),P(h,-w,.1),P(h,-w,t),P(h,w,t),tint(col,.5));b.quad(P(-h,w,.1),P(h,w,.1),P(h,w,t),P(h,w,t),tint(col,.6));b.quad(P(h,-w,.1),P(-h,-w,.1),P(h,-w,t),P(h,-w,t),tint(col,.6));for(let i=0;i<4;i++){const a=-h+1+i*2.1,y=.2+q.h*(a/q.l+.5)+.02;const y2=.2+q.h*((a+.8)/q.l+.5)+.02;b.quad(P(a,w*.7,y),P(a+.8,0,y2),P(a+.8,0,y2+.001),P(a,-w*.7,y),C(0x1b1a20))}}

function garage(x0,z0,x1,z1,r){ // respray garage: drive onto the pad
  const cx=(x0+x1)/2;const H=5.5;building(x0,z0,x1,z0+(z1-z0)*.45,r,{h:H,k:4,shop:false,tier:false,col:0x2aa88c,kind:'solar'});const zz=z0+(z1-z0)*.45;gb(cx,z0,'asphalt').flat(x0,zz,x1,z1,.166,C(0x5b4a55),13);const p=gb(cx,z1,'paint');for(let i=0;i<8;i++)p.flat(x0+1+i*(x1-x0-2)/8,z1-1.4,x0+1+(i+.5)*(x1-x0-2)/8,z1-.6,.18,C(0xf2c018),5);SPOTS.spray.push([cx,(zz+z1)/2])}


// ---------- building shapes ----------
// footprints are lists of parts: rectangles or convex outlines, each with its own height
const SHAPES=['box','podium','L','U','T','court','round','oct','cut','steps','twist','H','plus','wedge','twins','oval','pinwheel','hex','comb','stack'];
function polyWalls(P,y0,y1,col,k){const s=1/14;let u=0;for(let i=0;i<P.length;i++){const a=P[(i+1)%P.length],b=P[i],l=hyp(b[0]-a[0],b[1]-a[1]),g=gb(0,0,'fac'+k);g.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],col,[u,0,u+l*s,0,u+l*s,(y1-y0)*s,u,(y1-y0)*s]);u+=l*s}}
function polyRoof(P,y,col,edge,r,kind){let cx=0,cz=0;for(const p of P){cx+=p[0]/P.length;cz+=p[1]/P.length}const g=gb(0,0,'roof'),s=gb(0,0,'solid'),U=p=>[p[0]/11,-p[1]/11],e=tint(edge,1.05);let m=1e9;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],k=.4,sh=p=>{const l=hyp(p[0]-cx,p[1]-cz)||1;return[p[0]-(p[0]-cx)/l*k,p[1]-(p[1]-cz)/l*k]},A=sh(a),B=sh(b);g.quad([cx,y,cz],[b[0],y,b[1]],[a[0],y,a[1]],[a[0],y,a[1]],col,[...U([cx,cz]),...U(b),...U(a),...U(a)]);
    s.quad([a[0],y+.9,a[1]],[A[0],y+.9,A[1]],[B[0],y+.9,B[1]],[b[0],y+.9,b[1]],e);s.quad([b[0],y,b[1]],[a[0],y,a[1]],[a[0],y+.9,a[1]],[b[0],y+.9,b[1]],e);s.quad([A[0],y,A[1]],[B[0],y,B[1]],[B[0],y+.9,B[1]],[A[0],y+.9,A[1]],e);m=Math.min(m,hyp((a[0]+b[0])/2-cx,(a[1]+b[1])/2-cz))}
  if(m>3.5)roofStuff(cx-m*.66,cz-m*.66,cx+m*.66,cz+m*.66,y,r,kind)}
const ngon=(cx,cz,rx,rz,n,rot=0)=>Array.from({length:n},(_,i)=>{const a=rot+i/n*TAU;return[cx+Math.cos(a)*rx,cz+Math.sin(a)*rz]});
const hueCol=(h,s,l)=>{const c=new THREE.Color().setHSL(((h%1)+1)%1,s,l);return[c.r,c.g,c.b]};
const SIGS=[]; // what was built, for the uniqueness test
function building(x0,z0,x1,z1,r,o={}){return framed((x0+x1)/2,(z0+z1)/2,()=>tower(x0,z0,x1,z1,r,o),x1-x0,z1-z0)}
function tower(x0,z0,x1,z1,r,o){
  const w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,D=CUR.D,fl=n=>4.2+3.5*n;
  // colour: the district sets the family, each building drifts away from it
  const warm=(D.hue*.16+r.r(-.05,.05)),pas=D.kind==='beach'||D.kind==='old';const col=pas&&r.chance(.62)?hueCol(r.pick([.02,.08,.45,.52,.93,.12])+r.r(-.03,.03),r.r(.25,.5),r.r(.55,.72)):r.chance(.16)?hueCol(r.r(.98,1.06),r.r(.35,.5),r.r(.28,.42)):hueCol(warm+.03,r.r(.08,.3),r.r(.5,.8));
  const k=o.k??r.pick(D.kind==='down'?[0,1,2,2,1]:D.kind==='old'?[3,3,0]:[0,1,2,3,3]),wc=k===2?hueCol(.55+r.r(-.08,.1),r.r(.08,.25),r.r(.45,.7)):col,rc=()=>tint(C(r.pick(PAL.roof)),r.r(.85,1.12));
  const lo=o.lo??1,hi=o.hi??3,H=o.h||fl(r.r(lo,hi)|0)+r.r(-.4,.9);let S=o.shape||'box';if(Math.min(w,d)<11&&!['box','cut','wedge','twins'].includes(S))S=r.pick(['box','cut','wedge']);if(Math.min(w,d)<17&&['court','pinwheel','comb','H'].includes(S))S='L';
  const kinds=['','','','terrace','lawn','solar','pool','terrace',D.kind==='down'?'heli':''],kd=()=>o.kind??r.pick(kinds);const shop=o.shop??r.chance(.75);
  const R=(a,b,e,f,h,q)=>{if(e-a<2||f-b<2)return;solid(rectPts(a,b,e,f),h);CUR.bld.push(outline(rectPts(a,b,e,f)));ao(a,b,e,f);walls(a,b,e,f,.15,h,wc,k,shop);roofR(a,b,e,f,h,q??kd())};
  const roofR=(a,b,e,f,h,q)=>{gb(0,0,'roof').flat(a,b,e,f,h,rc(),11);const t=1.4,m=(a+e)/2,n=(b+f)/2;decal(m,b+t/2+.35,e-a,t,-PI/2,10,h+.02);decal(a+t/2+.35,n,f-b,t,PI,10,h+.02);decal(m,f-t/2-.35,e-a,t,PI/2,10,h+.02);decal(e-t/2-.35,n,f-b,t,0,10,h+.02);parapet(a,b,e,f,h,col);roofStuff(a+.4,b+.4,e-.4,f-.4,h,r,q)};
  const Up=(a,b,e,f,y0,y1,q)=>{walls(a,b,e,f,y0,y1,wc,k,false);roofR(a,b,e,f,y1,q??kd())};
  const P=(pts,y0,y1,q)=>{if(y0<1){solid(pts,y1);CUR.bld.push(outline(pts))}polyWalls(pts,y0,y1,wc,k);polyRoof(pts,y1,rc(),col,r,q??kd())};
  const v=()=>Math.max(4.2,H+3.5*r.i(-1,1)),g=r.r(.32,.52),fx=r.chance(.5),fz=r.chance(.5);
  switch(S){
    case'podium':{R(x0,z0,x1,z1,H,'none');const f=r.r(.42,.68),q=r.i(0,3);let a=x0,b=z0,e=x1,c=z1;if(q===0)e=x0+w*f;if(q===1)a=x1-w*f;if(q===2)c=z0+d*f;if(q===3)b=z1-d*f;Up(a,b,e,c,H,H+3.5*r.i(1,o.tall||3));const s=q===0?[e,z0,x1,z1]:q===1?[x0,z0,a,z1]:q===2?[x0,c,x1,z1]:[x0,z0,x1,b];roofStuff(s[0]+.6,s[1]+.6,s[2]-.6,s[3]-.6,H+.05,r,r.pick(['terrace','lawn','pool']));break}
    case'L':{const a=w*g,b=d*r.r(.32,.5);R(fx?x0:x1-a,z0,fx?x0+a:x1,z1,H);R(fx?x0+a:x0,fz?z0:z1-b,fx?x1:x1-a,fz?z0+b:z1,v());yard(fx?x0+a:x0,fz?z0+b:z0,fx?x1:x1-a,fz?z1:z1-b,r);break}
    case'U':{const a=w*r.r(.24,.33),b=d*r.r(.3,.42);R(x0,z0,x0+a,z1,H);R(x1-a,z0,x1,z1,v());R(x0+a,fz?z0:z1-b,x1-a,fz?z0+b:z1,v());yard(x0+a,fz?z0+b:z0,x1-a,fz?z1:z1-b,r);break}
    case'T':{const a=w*r.r(.32,.46),b=d*r.r(.34,.5),q=x0+(w-a)*r.r(.2,.8);R(x0,fz?z0:z1-b,x1,fz?z0+b:z1,H);R(q,fz?z0+b:z0,q+a,fz?z1:z1-b,v());break}
    case'court':{const a=w*r.r(.2,.3),b=d*r.r(.2,.3);R(x0,z0,x1,z0+b,H);R(x0,z1-b,x1,z1,v());R(x0,z0+b,x0+a,z1-b,v());R(x1-a,z0+b,x1,z1-b,H);yard(x0+a,z0+b,x1-a,z1-b,r);break}
    case'H':{const a=w*r.r(.26,.36),b=d*r.r(.25,.4),q=z0+(d-b)*r.r(.25,.75);R(x0,z0,x0+a,z1,H);R(x1-a,z0,x1,z1,v());R(x0+a,q,x1-a,q+b,v());break}
    case'plus':{const a=w*r.r(.34,.48),b=d*r.r(.34,.48);R(cx-a/2,z0,cx+a/2,z1,H);R(x0,cz-b/2,cx-a/2,cz+b/2,v());R(cx+a/2,cz-b/2,x1,cz+b/2,v());break}
    case'comb':{const n=3,b=d*r.r(.28,.4),t=w/(n*2-1);R(x0,fz?z0:z1-b,x1,fz?z0+b:z1,H);for(let i=0;i<n;i++)R(x0+i*2*t,fz?z0+b:z0,x0+(i*2+1)*t,fz?z1-r.r(0,d*.2):z1-b,v());break}
    case'pinwheel':{const a=w*r.r(.42,.55),b=d*r.r(.42,.55);R(x0,z0,x0+a,z1-b,H);R(x0+a,z0,x1,z0+b,v());R(x1-(w-a),z0+b,x1,z1,v());R(x0,z1-b,x1-(w-a),z1,H);break}
    case'twins':{const x=w>d,m=r.r(.42,.56),q=1.6;if(x){R(x0,z0,x0+w*m-q,z1,H);R(x0+w*m+q,z0+d*r.r(0,.2),x1,z1,v())}else{R(x0,z0,x1,z0+d*m-q,H);R(x0+w*r.r(0,.2),z0+d*m+q,x1,z1,v())}break}
    case'steps':{let a=x0,b=z0,e=x1,f=z1,y=H,n=r.i(2,4);R(a,b,e,f,y,'none');for(let i=0;i<n;i++){const s=r.r(1.6,3.4);if(e-a<9||f-b<9)break;a+=s*(fx?.4:1.4);e-=s*(fx?1.4:.4);b+=s*(fz?.4:1.4);f-=s*(fz?1.4:.4);const y2=y+3.5*r.i(1,2);Up(a,b,e,f,y,y2,i===n-1?undefined:'none');y=y2}break}
    case'stack':{let y=.15,h=H*.55;R(x0,z0,x1,z1,h,'none');y=h;for(let i=0;i<r.i(2,3);i++){const a=x0+w*r.r(0,.28),b=z0+d*r.r(0,.28),y2=y+3.5*r.i(1,2);Up(a,b,a+w*r.r(.55,.7),b+d*r.r(.55,.7),y,y2,'');y=y2}break}
    case'round':P(ngon(cx,cz,Math.min(w,d)/2,Math.min(w,d)/2,20),.15,H+3.5);break;
    case'oval':P(ngon(cx,cz,w/2,d/2,22),.15,H);break;
    case'oct':P(ngon(cx,cz,w*.53,d*.53,8,PI/8),.15,H);break;
    case'hex':P(ngon(cx,cz,w/2,d/2,6,fx?0:PI/6),.15,H);if(r.chance(.6))P(ngon(cx,cz,w*.3,d*.3,6,PI/6),H,H+7);break;
    case'cut':{const c=Math.min(w,d)*r.r(.22,.45),q=[[x0+c,z0],[x1,z0],[x1,z1],[x0,z1],[x0,z0+c]];P(q.map(p=>[fx?p[0]:x0+x1-p[0],fz?p[1]:z0+z1-p[1]])[fx===fz?'slice':'reverse'](),.15,H);break}
    case'wedge':{const c=r.r(.25,.6)*w,q=[[x0,z0],[x1,z0],[x1-c*r.r(.1,.4),z1],[x0+c,z1]];P(fz?q:q.map(p=>[p[0],z0+z1-p[1]]).reverse(),.15,H);break}
    case'twist':{let y=.15,a=r.r(0,1),n=r.i(3,5),R0=Math.min(w,d)*.52,m=r.pick([4,5,6,8]),da=r.r(.14,.4);solid(ngon(cx,cz,R0,R0,m,a),H);CUR.bld.push(outline(ngon(cx,cz,R0,R0,m,a)));for(let i=0;i<n;i++){const y2=y+(i?3.5*r.i(1,2):H*.6),q=ngon(cx,cz,R0,R0,m,a);polyWalls(q,y,y2,wc,k);polyRoof(q,y2,rc(),col,r,i===n-1?kd():'none');y=y2;a+=da;R0*=r.r(.82,.94)}break}
    default:R(x0,z0,x1,z1,H)}
  if(typeof KEEP!=='undefined')SIGS.push([S,w.toFixed(1),d.toFixed(1),H.toFixed(1),k,col.map(c=>c.toFixed(2)).join()].join('|'));
  if(r.chance(.45)&&(S==='box'||S==='podium')){const b=gb(cx,cz,'solid'),ac=hueCol(r(),r.r(.4,.7),r.r(.35,.6));for(let x=x0+2;x<x1-3;x+=5.2)b.quad([x,3.1,z1+1.5],[x+3.6,3.1,z1+1.5],[x+3.6,3.9,z1],[x,3.9,z1],ac)}}
function yard(x0,z0,x1,z1,r){const w=x1-x0,d=z1-z0;if(w<4||d<4)return;const cx=(x0+x1)/2,cz=(z0+z1)/2,t=r();if(t<.4){gb(cx,cz,'grass').flat(x0+.6,z0+.6,x1-.6,z1-.6,.18,C(0x5f7c36),8);for(let i=0;i<w*d/40;i++){const x=r.r(x0+2,x1-2),z=r.r(z0+2,z1-2);r.chance(.4)?palm(x,z,r):r.chance(.5)?tree(x,z,r):inst('flower',x,.15,z,0,1)}}else if(t<.7){gb(cx,cz,'paver').flat(x0,z0,x1,z1,.18,C(0xb99a86),4);for(let i=0;i<w*d/45;i++)prop('table',r.r(x0+1.5,x1-1.5),r.r(z0+1.5,z1-1.5),r.r(0,6),r.pick([0xe8482c,0x22a884,0xf2ede4,0xe07ab0]))}else{const pw=w*.55,pd=d*.45;gb(cx,cz,'solid').box(cx,.1,cz,pw+2,.12,pd+2,C(0xe0cdb8));gb(cx,cz,'pool').flat(cx-pw/2,cz-pd/2,cx+pw/2,cz+pd/2,.24,C(0x18b0c0),6);palm(x0+1.5,z0+1.5,r)}}
// ---------- lots: cut a block into uneven plots ----------
function lots(x0,z0,x1,z1,r,out,mx){const w=x1-x0,d=z1-z0;if(w>mx&&(w>=d||d<=mx)){const c=lerp(x0,x1,r.r(.36,.64)),g=r.chance(.45)?r.r(1,3):.05;lots(x0,z0,c-g,z1,r,out,mx);lots(c+g,z0,x1,z1,r,out,mx)}else if(d>mx){const c=lerp(z0,z1,r.r(.36,.64)),g=r.chance(.45)?r.r(1,3):.05;lots(x0,z0,x1,c-g,r,out,mx);lots(x0,c+g,x1,z1,r,out,mx)}else out.push([x0,z0,x1,z1]);return out}
function deck(i,j){const r=RNG((hash(i,j,41)*4e9)>>>0),a=[...SHAPES];for(let k=a.length-1;k>0;k--){const q=Math.floor(r()*(k+1));[a[k],a[q]]=[a[q],a[k]]}return a}
function lagoon(B,r){const{x0,x1,z0,z1,cx,cz}=B,st=6,s=gb(cx,cz,'soil'),w=gb(cx,cz,'water'),sand=C(0xd9a87c);const nx=Math.ceil((x1-x0)/st),nz=Math.ceil((z1-z0)/st),sx=(x1-x0)/nx,sz=(z1-z0)/nz,I=[],K=[];
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const u=x0+i*sx,v=z0+j*sz,y=lagoonY(B,u,v)+.03,e=2,a=lagoonY(B,u-e,v)-lagoonY(B,u+e,v),b=lagoonY(B,u,v-e)-lagoonY(B,u,v+e),l=hyp(a,2*e,b);I.push(s.v(u,y,v,a/l,2*e/l,b/l,u/7,-v/7,tint(sand,lerp(1,.5,smooth(-.4,-.95,y)))));K.push(w.v(u,WATER,v,0,1,0,WATER-y,0,[1,1,1]))}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;s.i.push(I[c],I[d],I[b],I[c],I[b],I[a]);w.i.push(K[c],K[d],K[b],K[c],K[b],K[a])}
  markMap('water',x0+34,z0+34,x1-34,z1-34);CUR.area.unshift(['sand',outline(rectPts(x0,z0,x1,z1))]);
  const p=pierOf(B);if(p){const wd=C(0x9c7458),q=gb(cx,cz,'solid');for(let x=p[0];x<p[2];x+=1.2)q.box(x+.6,-.08,(p[1]+p[3])/2,1.12,.25,p[3]-p[1],tint(wd,r.r(.75,1.15)));for(let x=p[0]+4;x<p[2];x+=9)for(const z of[p[1]+.5,p[3]-.5])q.cyl(x,-4,z,.3,.3,4,8,C(0x5a4032),false);CUR.area.push(['lot',outline(rectPts(...p))]);const far=Math.abs(p[0]-x0)<1?p[2]-8:p[0]+8;if(p[3]-p[1]>12)building(far-5,p[1]+2,far+5,p[3]-2,r,{h:4.6,shape:r.pick(['round','oct','box','hex']),kind:'terrace'});for(let i=0;i<7;i++)prop('table',lerp(p[0],p[2],.15+i*.09),r.pick([p[1]+2,p[3]-2]),0,r.pick([0xe8482c,0x22a884,0xf0b030,0xe07ab0]),.17)}
  const per=2*(x1-x0+z1-z0);for(let i=0;i<per/7;i++){const k=r.i(0,3),t=r.r(.06,.94),o=r.r(8,22),x=k===0?x0+o:k===1?x1-o:lerp(x0,x1,t),z=k===2?z0+o:k===3?z1-o:lerp(z0,z1,t);if(p&&x>p[0]-2&&x<p[2]+2&&z>p[1]-2&&z<p[3]+2)continue;const y=lagoonY(B,x,z);if(y<-.5)continue;if(r.chance(.3))palm(x,z,r,y);else{const c=C(r.pick([0xe8482c,0x22b4a0,0xf4efe6,0xf0b030,0x3a78c8,0xe07ab0])),q=gb(x,z,'solid');q.cyl(x,y,z,.04,.04,2.1,5,C(0xeeeeee));q.cyl(x,y+1.9,z,1.35,.05,.5,8,c);for(const e of[-1,1])q.box(x+e*.7,y+.05,z+1.2,.8,.06,1.9,C(r.pick([0xf4efe6,0xe8622c,0x2aa8b8,0xe07ab0])))}}
  for(let i=0;i<(B.big?5:1);i++){const x=r.r(x0+45,x1-45),z=r.r(z0+45,z1-45);if(lagoonY(B,x,z)<-2&&!(p&&x>p[0]-8&&x<p[2]+8&&z>p[1]-8&&z<p[3]+8))boat(x,z,r)}}
const BOATS=[];
function boat(u,v,r){const L=r.r(7,14),b=new GB(),R=[];for(const q of[-1,-.7,-.2,.3,.7,1]){const w=L*.16*(q>0?Math.sqrt(1-q*q*.97):1);R.push([[q*L/2,-.4,-w*.7],[q*L/2,.9+q*.25,-w],[q*L/2,.8+q*.25,-w*.85],[q*L/2,.8+q*.25,w*.85],[q*L/2,.9+q*.25,w],[q*L/2,-.4,w*.7]])}b.loft(R,C(0xf4efe8));b.box(-L*.08,.8,0,L*.32,1.1,L*.2,C(0xf4efe8));b.box(-L*.06,1.9,0,L*.24,.05,L*.19,C(0x1a2233));b.box(-L*.36,.85,0,L*.2,.1,L*.22,C(0xb07a4a));const o=new THREE.Mesh(b.build(),M.solid),p=W(u,v);o.position.set(p[0]-CUR.ox,WATER,p[1]-CUR.oz);o.rotation.y=r.r(0,6);o.castShadow=true;CUR.o.add(o);BOATS.push({o,t:r()*9,c:CUR})}

function*buildCell(c){const{i,j}=c,r=RNG((hash(i,j,50)*4294967295)>>>0),on=()=>{CUR=c};const V=VX(i),H=HZ(j),V1=VX(i+1),H1=HZ(j+1);on();const seg=roadKit(r);
  // roads owned by this cell: its left street, its top street and their junction
  if(hasV(i,j)){seg(true,V,H.p+H.h,H1.p-H1.h);yield;on()}if(hasH(j,i)){seg(false,H,V.p+V.h,V1.p-V1.h);yield;on()}
  if(nodeOK(i,j)){const x=V.p,z=H.p,a=V.h,b=H.h;gb(x,z,'asphalt').flat(x-a,z-b,x+a,z+b,0,C(0x524b4e),13);decal(x+r.r(-3,3),z+r.r(-3,3),.9,.9,0,7);if(r.chance(.7))decal(x,z,10,10,r.r(0,6),15);decal(x,z,12,12,r.r(0,6),14);
    if(sigAt(i,j)){c.sig={i,j,t:hash(i,j,60)*18,lamps:[]};for(const[dx,dz,rot,ax]of[[a+1,-b-1,PI,'v'],[a+1,b+1,-PI/2,'h'],[-a-1,b+1,0,'v'],[-a-1,-b-1,PI/2,'h']]){prop('signal',x+dx,z+dz,rot);const p=W(x+dx,z+dz),h=TH(x+dx,z+dz,rot);c.sig.lamps.push([p[0]+Math.cos(h)*4.7,p[1]+Math.sin(h)*4.7,ax])}}}
  yield;const B=blockAt(i,j);if(B.i===i&&B.j===j){c.B=B;const{x0,x1,z0,z1,cx,cz}=B,D=B.D;on();const cc=hueCol(.05+D.hue*.05,.16+.1*D.tree,.56+.1*r());
    if(B.kind!=='lagoon')gb(cx,cz,'slab').flat(x0,z0,x1,z1,.15,cc,6);else for(const q of[[x0,z0,x1,z0+5],[x0,z1-5,x1,z1],[x0,z0+5,x0+5,z1-5],[x1-5,z0+5,x1,z1-5]])gb(cx,cz,'paver').flat(...q,.2,cc,4);
    const s=gb(cx,cz,'solid'),kc=C(0xa8948a);for(const[a,b,w,d]of[[cx,z0+.12,x1-x0,.24],[cx,z1-.12,x1-x0,.24],[x0+.12,cz,.24,z1-z0],[x1-.12,cz,.24,z1-z0]]){s.box(a,0,b,w,.17,d,kc);if(r.chance(.5)){const f=r.r(.15,.4),o=r.r(-.25,.25);s.box(a+(w>1?o*w:0),.0,b+(d>1?o*d:0),w>1?w*f:.26,.18,d>1?d*f:.26,C(0xb03024))}}
    const n=Math.round((x1-x0+z1-z0)/16);for(let k=0;k<n;k++){const side=r.i(0,3),t=r.r(.1,.9),off=r.r(.6,1.2);const x=side<2?lerp(x0,x1,t):side===2?x0+off:x1-off,z=side<2?(side?z1-off:z0+off):lerp(z0,z1,t);prop(r.pick(['hydrant','bin','bench','meter','meter','news','bin']),x,z,[-PI/2,PI/2,PI,0][side],r.pick([0xd8452f,0x2c6ab0,0xe6b02c,0xd86a9a]))}
    for(let k=0;k<9;k++)decal(r.r(x0+2,x1-2),r.chance(.5)?z0+r.r(1,4):z1-r.r(1,4),2.5,2.5,r.r(0,6),r.chance(.5)?8:14,.165);
    // pickups on the pavement
    if(r.chance(.75)){const s=r.i(0,3),u=r.r(.15,.85);c.picks.push([W(s<2?lerp(x0,x1,u):s===2?x0+3.2:x1-3.2,s<2?(s?z1-3.2:z0+3.2):lerp(z0,z1,u)),r()])}
    yield;on();const sw=r.r(4.2,5.4),a=x0+sw,b=z0+sw,e=x1-sw,f=z1-sw;
    if(B.kind==='lagoon')lagoon(B,r);
    else if(B.kind==='park')park(a-1,b-1,e+1,f+1,r,B.big);
    else if(B.kind==='ind'){const cut=Math.max(1,Math.round((e-a)/110)),cz2=Math.max(1,Math.round((f-b)/110));for(let p=0;p<cut;p++)for(let q=0;q<cz2;q++){on();industrial(lerp(a,e,p/cut),lerp(b,f,q/cz2),lerp(a,e,(p+1)/cut),lerp(b,f,(q+1)/cz2),r);yield}}
    else if(B.kind==='res'){gb(cx,cz,'grass').flat(a,b,e,f,.158,C(0x5f7f3c),8);const rows=Math.max(1,Math.round((f-b)/66));for(let q=0;q<rows;q++){const p0=lerp(b,f,q/rows),p1=lerp(b,f,(q+1)/rows),m=lerp(p0,p1,r.r(.44,.56));for(const[y0,y1,face]of[[p0,m-.2,-1],[m+.2,p1,1]]){let x=a;while(x<e-1){let w=r.r(19,32);if(e-x-w<18)w=e-x;on();framed(x+w/2,(y0+y1)/2,()=>r.chance(.1)&&w>20?parkLot(x,y0,x+w,y1,r):house(x,y0,x+w,y1,r,face),w,y1-y0);x+=w;yield}}}}
    else{const down=B.kind==='down',old=D.kind==='old',L=lots(a,b,e,f,r,[],old?r.r(20,28):r.r(30,48)),dk=deck(i,j);let n=0,sp=false,tall=D.tall;
      for(const[p,q,u,v]of L){on();const t=r(),Wd=u-p,Dp=v-q;if(!sp&&r.chance(.12)&&Wd>17&&Dp>17){sp=true;framed((p+u)/2,(q+v)/2,()=>garage(p,q,u,v,r),Wd,Dp);yield;continue}
        if(t<(down?.04:.11)&&Wd>13&&Dp>13)framed((p+u)/2,(q+v)/2,()=>parking(p,q,u,v,r),Wd,Dp);else if(t<(down?.12:.2)&&Wd>10&&Dp>10)framed((p+u)/2,(q+v)/2,()=>plaza(p,q,u,v,r),Wd,Dp);
        else{const m=()=>r.chance(.35)?r.r(.8,3.4):0;building(p+m(),q+m(),u-m(),v-m(),r,{shape:dk[n++%dk.length],lo:down?Math.round(1.5*tall):old?0:0,hi:down?Math.round(6*tall):old?2.9:3.6*tall,tall:down?4:2})}yield}}}
  yield*finishCell(c)}
function*finishCell(c){
  // turn the lists into meshes, one at a time
  const mats={decal:M.decal,shop:M.shop,water:M.water};for(let k=0;k<5;k++)mats['fac'+k]=M.fac[k];const o=_o3;
  for(const k in c.g){if(!c.g[k].i.length)continue;const m=new THREE.Mesh(c.g[k].build(),mats[k]||M[k]);m.castShadow=!NOCAST.has(k);m.receiveShadow=true;if(k==='decal')m.renderOrder=1;if(k==='water')m.renderOrder=-1;if(m.material.dm)m.customDepthMaterial=m.material.dm;c.o.add(m);yield}c.g={};
  for(const k in c.inst){const l=c.inst[k],[g,m]=IGEO[k],q=new THREE.InstancedMesh(g,m,l.length);l.forEach((e,n)=>{o.position.set(e[0],e[1],e[2]);o.rotation.set(0,-e[3],0);o.scale.set(e[4],e[6],e[4]);o.updateMatrix();q.setMatrixAt(n,o.matrix);if(e[5]!==null)q.setColorAt(n,_sc.setHex(e[5]))});q.castShadow=!(MOBILE&&/bush|flower|meter|cone|tuft|bollard/.test(k));q.receiveShadow=true;q.computeBoundingSphere();c.o.add(q);c.inst[k]=q;yield}
  if(c.lamps.length){const q=c.glow=new THREE.InstancedMesh(_pg,M.lamp,c.lamps.length);c.lamps.forEach((l,n)=>{o.position.set(l[0]-c.ox,.24,l[1]-c.oz);o.rotation.set(0,0,0);o.scale.set(24,1,24);o.updateMatrix();q.setMatrixAt(n,o.matrix)});q.computeBoundingSphere();q.renderOrder=2;q.visible=night>.12;c.o.add(q)}
  if(c.sig){const L=c.sig.lamps,q=c.sig.m=new THREE.InstancedMesh(_sg,_sm,L.length);L.forEach((l,n)=>{o.position.set(l[0]-c.ox,6.8,l[1]-c.oz);o.rotation.set(0,0,0);o.scale.set(1,1,1);o.updateMatrix();q.setMatrixAt(n,o.matrix);q.setColorAt(n,_sc.setRGB(1,0,0))});q.computeBoundingSphere();c.o.add(q)}
  for(const s of c.slots){s.c=c;const k=hk(Math.floor(s.x/HC),Math.floor(s.z/HC));(SLOTH.get(k)||SLOTH.set(k,[]).get(k)).push(s)}
  if(c.dsig&&c.dsig.length){const q=c.dsm=new THREE.InstancedMesh(_sg,_sm,c.dsig.length);c.dsig.forEach((l,n)=>{l.k=n;o.position.set(l.x-c.ox,6.8,l.z-c.oz);o.rotation.set(0,0,0);o.scale.set(1,1,1);o.updateMatrix();q.setMatrixAt(n,o.matrix);q.setColorAt(n,_sc.setRGB(9,.35,.2))});q.computeBoundingSphere();c.o.add(q)}
  if(c.B)BLOCKS.push(c.B);c.path=DUBAI?null:mapPaths(c);scene.add(c.o);c.o.updateMatrixWorld(true);c.o.traverse(m=>{m.matrixAutoUpdate=false});for(const b of BOATS)if(b.c===c)b.o.matrixAutoUpdate=true;c.ready=true;if(onCell)onCell(c)}
function parkLot(x0,z0,x1,z1,r){gb(0,0,'grass').flat(x0,z0,x1,z1,.17,C(0x5a7c38),8);markGrass(x0,z0,x1,z1);for(let i=0;i<9;i++)r.chance(.4)?palm(r.r(x0+2,x1-2),r.r(z0+2,z1-2),r):tree(r.r(x0+2,x1-2),r.r(z0+2,z1-2),r);for(let i=0;i<14;i++)inst('flower',r.r(x0+1,x1-1),.15,r.r(z0+1,z1-1),0,r.r(.8,1.3))}
const NOCAST=new Set(['asphalt','slab','paver','grass','soil','paint','decal','roof','pool','water']);
const IGEO={},SLOTH=new Map(),BLOCKS=[];let scene,onCell=null;const _o3=new THREE.Object3D(),_sc=new THREE.Color();let _pg,_sg,_sm;
const JOBSQ=[];
function want(i,j){const k=i*1e6+j;if(CELLS.has(k))return;const p=[Math.round(i*GAP),Math.round(j*GAP)],c={i,j,k,ox:p[0],oz:p[1],g:{},inst:{},cols:[],slots:[],lamps:[],bld:[],area:[],grass:[],spray:[],picks:[],o:new THREE.Group(),D:districtAt((i+.5)*GAP,(j+.5)*GAP)};c.o.position.set(c.ox,0,c.oz);CELLS.set(k,c);c.it=buildCell(c);JOBSQ.push(c)}
function dropCell(c){CELLS.delete(c.k);const q=JOBSQ.indexOf(c);if(q>=0)JOBSQ.splice(q,1);c.gone=true;for(const o of c.cols)dropCol(o);for(const s of c.slots){const k=hk(Math.floor(s.x/HC),Math.floor(s.z/HC)),l=SLOTH.get(k);if(l){const n=l.indexOf(s);if(n>=0)l.splice(n,1);if(!l.length)SLOTH.delete(k)}}
  if(c.B){const n=BLOCKS.indexOf(c.B);if(n>=0)BLOCKS.splice(n,1)}for(const L of[RAMPS,FOUNTS,BOATS])for(let n=L.length-1;n>=0;n--)if(L[n].c===c)L.splice(n,1);
  scene.remove(c.o);const keep=new Set(Object.values(IGEO).map(e=>e[0]));keep.add(_pg);keep.add(_sg);c.o.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.geometry&&!keep.has(m.geometry))m.geometry.dispose()});if(c.onDrop)c.onDrop.forEach(f=>f())}
// call every frame: queue what is coming into view, build for a few ms, drop what is far behind
function stream(x,z,R,budget,vx=0,vz=0){const[u,v]=inv(x+vx*1.2,z+vz*1.2),i0=idxOf(VX,u-R),i1=idxOf(VX,u+R),j0=idxOf(HZ,v-R),j1=idxOf(HZ,v+R);const need=new Set();for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){want(i,j);const B=blockAt(i,j);want(B.i,B.j)}
  JOBSQ.sort((a,b)=>hyp((a.i+.5)*GAP-u,(a.j+.5)*GAP-v)-hyp((b.i+.5)*GAP-u,(b.j+.5)*GAP-v));const t=performance.now();while(JOBSQ.length&&performance.now()-t<budget){const c=JOBSQ[0];if(c.it.next().done){JOBSQ.shift();c.it=null}}FR=null;
  for(const c of[...CELLS.values()])if(c.i<i0-2||c.i>i1+1||c.j<j0-2||c.j>j1+1)if(hyp((c.i+.5)*GAP-u,(c.j+.5)*GAP-v)>R+GAP*2)dropCell(c);return JOBSQ.length}
function initCity(sc){scene=sc;_pg=new THREE.PlaneGeometry(1,1).rotateX(-PI/2);_sg=new THREE.BoxGeometry(.5,.5,.6);_sm=new THREE.MeshBasicMaterial();Object.assign(IGEO,{palmTrunk:[G.palmTrunk,M.solid],palmTop:[G.palmTop,M.leaf],tree:[G.tree,M.leaf],jaca:[G.jaca,M.leaf],treeTrunk:[G.treeTrunk,M.solid],bush:[G.bush,M.leaf],flower:[G.flower,M.leaf],heli:[G.heli,M.metal]});for(const k in PROPS)IGEO['p:'+k]=[PROPS[k].g,M.solid]}
// ---------- traffic lights ----------
const _sig=new Map();
function sigAt(i,j){const k=i*1e6+j;let s=_sig.get(k);if(s===undefined){let n=0;for(let d=0;d<4;d++)if(armOK(i,j,d))n++;s=n>=3?{t:hash(i,j,60)*18}:null;_sig.set(k,s)}return s}
function sigState(s,ax,t){const p=(t+s.t)%18;const q=ax==='v'?p:(p+9)%18;return q<7?0:q<8.6?1:2}
function updateSignals(t){for(const c of CELLS.values()){const s=c.sig;if(!s||!s.m)continue;for(const ax of['v','h']){const st=sigState(s,ax,t);if(s[ax]===st)continue;s[ax]=st;s.lamps.forEach((l,n)=>{if(l[2]===ax){if(st===0)_sc.setRGB(.3,7,1.4);else if(st===1)_sc.setRGB(8,4,.3);else _sc.setRGB(9,.35,.2);s.m.setColorAt(n,_sc)}});s.m.instanceColor.needsUpdate=true}}}
// ---------- lane graph (grid space; W() turns it into the bent streets) ----------
function laneEnds(i,j,d,lane){const[dx,dz]=DIRS[d],a=i+dx,b=j+dz,L=dx?HZ(j):VX(i),off=L.b?4.25+3.5*lane:1.95,rx=-dz,rz=dx;const ha=dx?VX(i).h:HZ(j).h,hb=dx?VX(a).h:HZ(b).h;
  return[[VX(i).p+dx*(ha+6)+rx*off,HZ(j).p+dz*(ha+6)+rz*off],[VX(a).p-dx*(hb+7)+rx*off,HZ(b).p-dz*(hb+7)+rz*off]]}
// ---------- map drawing ----------
function pathOf(l){const p=new Path2D();for(const q of l){q.forEach((a,i)=>i?p.lineTo(a[0],a[1]):p.moveTo(a[0],a[1]));p.closePath()}return p}
const _bo=new Map();
function edgePts(B){const n=6,o=[];for(let i=0;i<n;i++)o.push(W(lerp(B.x0,B.x1,i/n),B.z0));for(let i=0;i<n;i++)o.push(W(B.x1,lerp(B.z0,B.z1,i/n)));for(let i=0;i<n;i++)o.push(W(lerp(B.x1,B.x0,i/n),B.z1));for(let i=0;i<n;i++)o.push(W(B.x0,lerp(B.z1,B.z0,i/n)));return o}
function blockPath(B){const k=B.i*1e6+B.j;let p=_bo.get(k);if(!p)_bo.set(k,p=pathOf([edgePts(B)]));return p}
function mapPaths(c){const by={};for(const[k,q]of c.area)(by[k]||(by[k]=[])).push(q);const o={bld:pathOf(c.bld)};for(const k in by)o[k]=pathOf(by[k]);return o}
