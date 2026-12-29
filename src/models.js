'use strict';
// ---------- geometry builder ----------
class GB{
  constructor(mr){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[];this.mr=mr?[]:null;this.m=[0,.5]}
  v(x,y,z,nx,ny,nz,u,v,c){if(this.ws){const p=W(x,z),J=FR?[FR.a,FR.b,FR.c,FR.d]:jac(x,z),a=J[3]*nx-J[2]*nz,b=-J[1]*nx+J[0]*nz,l=hyp(a,ny,b)||1;x=p[0]-this.ws.ox;z=p[1]-this.ws.oz;nx=a/l;ny/=l;nz=b/l;if(RIG!==null&&y>.25)y+=(RIG-hAt(p[0],p[1]))*Math.min(1,y-.25)}this.p.push(x,y,z);this.n.push(nx,ny,nz);this.u.push(u,v);this.c.push(c[0],c[1],c[2]);if(this.mr)this.mr.push(this.m[0],this.m[1]);return this.p.length/3-1}
  // corners counter-clockwise seen from outside
  quad(a,b,c,d,col,uv){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;let l=hyp(nx,ny,nz);if(l<1e-7){ny=1;l=1}nx/=l;ny/=l;nz/=l;
    const w=uv||[0,0,1,0,1,1,0,1];const s=[a,b,c,d].map((q,k)=>this.v(q[0],q[1],q[2],nx,ny,nz,w[k*2],w[k*2+1],col));this.i.push(s[0],s[1],s[2],s[0],s[2],s[3])}
  flat(x0,z0,x1,z1,y,col,sc=8){const k=1/sc;if(this.ws&&!FR){const a=Math.ceil((x1-x0)/9),b=Math.ceil((z1-z0)/9);if(a>1||b>1){for(let i=0;i<a;i++)for(let j=0;j<b;j++){const X0=lerp(x0,x1,i/a),X1=lerp(x0,x1,(i+1)/a),Z0=lerp(z0,z1,j/b),Z1=lerp(z0,z1,(j+1)/b);this.quad([X0,y,Z1],[X1,y,Z1],[X1,y,Z0],[X0,y,Z0],col,[X0*k,-Z1*k,X1*k,-Z1*k,X1*k,-Z0*k,X0*k,-Z0*k])}return}}this.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],col,[x0*k,-z1*k,x1*k,-z1*k,x1*k,-z0*k,x0*k,-z0*k])}
  // box: centre x,z, bottom y; rotated about y by r (heading, clockwise from above)
  box(x,y,z,sx,sy,sz,col,r=0,sc=0,bottom){if(this.ws&&!FR&&!r&&Math.max(sx,sz)>13){const a=Math.ceil(sx/10),b=Math.ceil(sz/10);for(let i=0;i<a;i++)for(let j=0;j<b;j++)this.box(x-sx/2+sx*(i+.5)/a,y,z-sz/2+sz*(j+.5)/b,sx/a,sy,sz/b,col,1e-9,sc,bottom);return}const c=Math.cos(r),s=Math.sin(r),hx=sx/2,hz=sz/2,P=(a,b,h)=>[x+a*c-b*s,y+h,z+a*s+b*c];const k=sc?1/sc:0,U=(w,h)=>k?[0,0,w*k,0,w*k,h*k,0,h*k]:null;
    this.quad(P(-hx,hz,sy),P(hx,hz,sy),P(hx,-hz,sy),P(-hx,-hz,sy),col,U(sx,sz));
    this.quad(P(-hx,hz,0),P(hx,hz,0),P(hx,hz,sy),P(-hx,hz,sy),col,U(sx,sy));this.quad(P(hx,-hz,0),P(-hx,-hz,0),P(-hx,-hz,sy),P(hx,-hz,sy),col,U(sx,sy));
    this.quad(P(hx,hz,0),P(hx,-hz,0),P(hx,-hz,sy),P(hx,hz,sy),col,U(sz,sy));this.quad(P(-hx,-hz,0),P(-hx,hz,0),P(-hx,hz,sy),P(-hx,-hz,sy),col,U(sz,sy));
    if(bottom)this.quad(P(-hx,-hz,0),P(hx,-hz,0),P(hx,hz,0),P(-hx,hz,0),col)}
  cyl(x,y,z,r0,r1,h,seg,col,cap=true,dx=0,dz=0){const b=this.p.length/3;for(let i=0;i<=seg;i++){const a=i/seg*TAU,c=Math.cos(a),s=Math.sin(a);this.v(x+c*r0,y,z+s*r0,c,0,s,i/seg*4,0,col);this.v(x+dx+c*r1,y+h,z+dz+s*r1,c,0,s,i/seg*4,h/3,col)}
    for(let i=0;i<seg;i++){const q=b+i*2;this.i.push(q,q+1,q+3,q,q+3,q+2)}
    if(cap){const k=this.v(x+dx,y+h,z+dz,0,1,0,.5,.5,col),f=this.p.length/3;for(let i=0;i<=seg;i++){const a=i/seg*TAU;this.v(x+dx+Math.cos(a)*r1,y+h,z+dz+Math.sin(a)*r1,0,1,0,.5+Math.cos(a)*.5,.5+Math.sin(a)*.5,col)}for(let i=0;i<seg;i++)this.i.push(k,f+i+1,f+i)}}
  hcyl(x,y,z,r,len,seg,col,ax='z'){ // lying cylinder
    const P=(a,t)=>ax==='z'?[x+Math.cos(a)*r,y+Math.sin(a)*r,z+t]:[x+t,y+Math.sin(a)*r,z+Math.cos(a)*r];const h=len/2;
    for(let i=0;i<seg;i++){const a=i/seg*TAU,b=(i+1)/seg*TAU;ax==='z'?this.quad(P(a,h),P(a,-h),P(b,-h),P(b,h),col):this.quad(P(a,-h),P(a,h),P(b,h),P(b,-h),col);
      for(const s of[h,-h]){const c=ax==='z'?[x,y,z+s]:[x+s,y,z];const flip=(s>0);const A=P(a,s),B=P(b,s);const tri=(ax==='z')===flip?[c,A,B]:[c,B,A];this.quad(tri[0],tri[1],tri[2],tri[2],tint(col,.8))}}}
  loft(rings,col){const R=rings.length,N=rings[0].length,b=this.p.length/3;let fl=1;
    { const i=R>>1,j=N>>1,a=rings[i][j],u=rings[i+1<R?i+1:i-1][j],v=rings[i][j+1<N?j+1:j-1];const sgn=(i+1<R?1:-1)*(j+1<N?1:-1);const ny=((u[2]-a[2])*(v[0]-a[0])-(u[0]-a[0])*(v[2]-a[2]))*sgn;fl=ny>=0?1:-1}
    for(let i=0;i<R;i++)for(let j=0;j<N;j++){const p=rings[i][j],a=rings[Math.max(i-1,0)][j],c=rings[Math.min(i+1,R-1)][j],d=rings[i][Math.max(j-1,0)],e=rings[i][Math.min(j+1,N-1)];const ux=c[0]-a[0],uy=c[1]-a[1],uz=c[2]-a[2],vx=e[0]-d[0],vy=e[1]-d[1],vz=e[2]-d[2];let nx=(uy*vz-uz*vy)*fl,ny=(uz*vx-ux*vz)*fl,nz=(ux*vy-uy*vx)*fl;let l=hyp(nx,ny,nz);if(l<1e-7){ny=1;l=1}this.v(p[0],p[1],p[2],nx/l,ny/l,nz/l,0,0,col)}
    for(let i=0;i<R-1;i++)for(let j=0;j<N-1;j++){const q=b+i*N+j,r=q+N;fl>0?this.i.push(q,r,r+1,q,r+1,q+1):this.i.push(q,r+1,r,q,q+1,r+1)}}
  // texture coordinates in metres, taken from the side each point faces
  metres(){for(let i=0,j=0;i<this.p.length;i+=3,j+=2){const nx=Math.abs(this.n[i]),ny=Math.abs(this.n[i+1]),nz=Math.abs(this.n[i+2]);if(ny>=nx&&ny>=nz){this.u[j]=this.p[i];this.u[j+1]=this.p[i+2]}else if(nz>=nx){this.u[j]=this.p[i];this.u[j+1]=this.p[i+1]}else{this.u[j]=this.p[i+2];this.u[j+1]=this.p[i+1]}}return this}
  build(){const g=new THREE.BufferGeometry(),f=(a,k)=>new THREE.BufferAttribute(new Float32Array(a),k);g.setAttribute('position',f(this.p,3));g.setAttribute('normal',f(this.n,3));g.setAttribute('uv',f(this.u,2));g.setAttribute('color',f(this.c,3));if(this.mr)g.setAttribute('mr',f(this.mr,2));g.setIndex(this.p.length/3>65535?new THREE.BufferAttribute(new Uint32Array(this.i),1):new THREE.BufferAttribute(new Uint16Array(this.i),1));return g}
}
// ---------- cars ----------
// top: [position -1 rear .. 1 front, height]; cab: rear base, rear roof, front roof, front base (fractions of half length), roof height
const CARS={
  sedan:{L:4.8,W:1.95,m:1450,P:125e3,F:9500,mu:1.35,hp:100,top:[[-1,.62],[-.93,.92],[-.6,.98],[.4,.94],[.86,.78],[1,.55]],cab:[-.72,-.36,.12,.5,1.45],cols:[0xe9e6e0,0x9a9da6,0x14151b,0x23345c,0x4d5058,0x8d2420,0x2f6a6a]},
  hatch:{L:4.1,W:1.85,m:1200,P:95e3,F:8200,mu:1.35,hp:85,top:[[-1,.7],[-.94,.98],[.36,.96],[.84,.8],[1,.55]],cab:[-.93,-.72,.1,.52,1.5],cols:[0xd8402a,0xe9e6e0,0x2f7fb8,0xe0a52a,0x3a3d45,0x7fb7a8]},
  suv:{L:5,W:2.08,m:2100,P:175e3,F:12500,mu:1.25,hp:140,top:[[-1,.8],[-.95,1.08],[.45,1.1],[.88,.98],[1,.6]],cab:[-.95,-.82,.16,.48,1.85],rack:1,cols:[0x16171d,0xe9e6e0,0x3b3f49,0x2a3b2c,0x4a1d20,0xa9a49a]},
  pickup:{L:5.6,W:2.08,m:2200,P:185e3,F:13000,mu:1.2,hp:150,top:[[-1,1],[-.97,1.12],[.5,1.12],[.9,1],[1,.62]],cab:[-.16,-.06,.3,.56,1.88],bed:1,cols:[0xe9e6e0,0x992418,0x2b4d74,0x202228,0xc58a35]},
  sport:{L:4.55,W:2,m:1350,P:340e3,F:15500,mu:1.75,hp:95,top:[[-1,.6],[-.95,.9],[-.55,.93],[.3,.82],[.8,.68],[1,.42]],cab:[-.62,-.2,.08,.46,1.2],stripe:1,wing:1,cols:[0xf0541e,0xf2c018,0xd01e24,0x1668c4,0xf3f0ea,0x101116,0x26b35c]},
  muscle:{L:4.95,W:2.02,m:1600,P:300e3,F:15000,mu:1.55,hp:125,top:[[-1,.68],[-.95,.96],[-.5,1],[.3,.98],[.9,.88],[1,.6]],cab:[-.62,-.3,.02,.3,1.36],stripe:1,cols:[0x16171d,0xb3211d,0x2a5fa8,0xe58a1f,0x4b5a2c]},
  taxi:{L:4.8,W:1.95,m:1500,P:135e3,F:10000,mu:1.35,hp:110,top:[[-1,.62],[-.93,.92],[-.6,.98],[.4,.94],[.86,.78],[1,.55]],cab:[-.72,-.36,.12,.5,1.45],taxi:1,cols:[0xf0ae14]},
  van:{L:5.5,W:2.1,m:2300,P:130e3,F:11500,mu:1.15,hp:150,top:[[-1,1.1],[-.98,1.3],[.6,1.28],[.9,1.1],[1,.65]],cab:[-.98,-.94,.52,.78,2.25],cols:[0xeae7e1,0xeae7e1,0x3b6e8f,0x8e9096]},
  truck:{L:8,W:2.45,m:5200,P:220e3,F:22000,mu:1.05,hp:260,top:[[-1,.9],[.45,.95],[.96,1.3],[1,.8]],cab:[.48,.52,.86,.96,2.5],boxy:1,cols:[0xe8e4dc,0xc23a22,0x2e5e8a,0xd8a23a]},
  bus:{L:11,W:2.6,m:9000,P:240e3,F:30000,mu:1.05,hp:380,top:[[-1,1.2],[-.99,1.4],[.98,1.4],[1,1]],cab:[-.985,-.97,.95,.985,3],busroof:1,cols:[0xe2572b,0xe8e4dc]},
  police:{L:4.95,W:2,m:1750,P:270e3,F:15500,mu:1.7,hp:150,top:[[-1,.65],[-.93,.95],[-.6,1],[.4,.97],[.88,.84],[1,.58]],cab:[-.72,-.36,.12,.48,1.5],cop:1,cols:[0x0d0e13]},
  ambulance:{L:6.1,W:2.2,m:2900,P:210e3,F:16000,mu:1.35,hp:220,top:[[-1,1.1],[-.98,1.35],[.55,1.32],[.9,1.12],[1,.65]],cab:[-.98,-.95,.5,.78,2.55],cop:1,amb:1,cols:[0xf4f5f2]},
  swat:{L:6,W:2.35,m:4200,P:420e3,F:30000,mu:1.45,hp:420,top:[[-1,1.2],[-.98,1.4],[.45,1.4],[.92,1.25],[1,.7]],cab:[-.97,-.93,.3,.5,2.5],cop:1,cols:[0x15171c]},
  rival:{L:4.95,W:2.02,m:1650,P:300e3,F:15500,mu:1.6,hp:130,top:[[-1,.68],[-.95,.96],[-.5,1],[.3,.98],[.9,.88],[1,.6]],cab:[-.62,-.3,.02,.3,1.36],stripe:2,armed:1,cols:[0x5d1a86]},
};
const _cg={};
function carGeo(type,hex){const key=type+hex;if(_cg[key])return _cg[key];
  const d=CARS[type],b=new GB(true),h=d.L/2,w=d.W/2,P=C(hex),GL=C(0x11141d),BK=C(0x0c0c10),TR=C(0x1c1c22);
  const top=s=>{const a=d.top;for(let i=0;i<a.length-1;i++)if(s<=a[i+1][0])return lerp(a[i][1],a[i+1][1],clamp((s-a[i][0])/(a[i+1][0]-a[i][0])));return a[a.length-1][1]};
  const plan=(s,p=5)=>Math.pow(Math.max(0,1-Math.pow(Math.abs(s),p*1.6)),1/p);
  const boxy=d.boxy||d.busroof||d.amb||type==='van'||type==='swat';
  b.m=[.35,.24];
  const S=[-1,-.985,-.95,-.89,-.8,-.68,-.55,-.4,-.25,-.1,.05,.2,.35,.5,.62,.73,.82,.9,.955,.985,1];
  const ring=s=>{const k=lerp(boxy?.9:.74,1,plan(s)),W=w*k,t=top(s),x=s*h,c=.035;return[[x,.24,-W*.93],[x,.4,-W],[x,t*.68,-W],[x,t*.92,-W*.965],[x,t,-W*.86],[x,t+c,-W*.45],[x,t+c*1.4,0],[x,t+c,W*.45],[x,t,W*.86],[x,t*.92,W*.965],[x,t*.68,W],[x,.4,W],[x,.24,W*.93]]};
  if(d.boxy){b.loft(S.filter(s=>s>=.35||s===-1).map(s=>ring(Math.max(s,.42))),P);b.box(-h*.3,.5,0,d.L*.7,.35,d.W*.8,TR)}
  else b.loft(S.map(ring),P);
  for(const s of[-1,1]){const r=ring(d.boxy&&s<0?.42:s),m=[r[0][0],.5,0];for(let j=0;j<r.length-1;j++){const q=s>0?[m,r[j+1],r[j]]:[m,r[j],r[j+1]];b.quad(q[0],q[1],q[2],q[2],P)}}
  // cabin
  const[c0,c1,c2,c3,H]=d.cab,by=s=>top(s)-.03,wb=w*.87,wr=w*(boxy?.84:.7),x0=c0*h,x1=c1*h,x2=c2*h,x3=c3*h;
  b.m=[.1,.06];const A=(x,y,z)=>[x,y,z];
  { const g=boxy?.04:.17,row=(x,y,w,k)=>[-1,-.8,-.5,-.2,.2,.5,.8,1].map(t=>[x+k*(1-t*t),y,t*w]);const mid=(p,q,t)=>p.map((a,i)=>[lerp(a[0],q[i][0],t),lerp(a[1],q[i][1],t)+.035*Math.sin(t*PI),lerp(a[2],q[i][2],t)]);
    const f0=row(x3,by(c3),wb*.96,g),f1=row(x2,H,wr,g*.4),r0=row(x0,by(c0),wb*.96,-g),r1=row(x1,H,wr,-g*.4);b.loft([f0,mid(f0,f1,.35),mid(f0,f1,.7),f1],GL);b.loft([r0,mid(r0,r1,.35),mid(r0,r1,.7),r1],GL)}
  b.quad(A(x0,by(c0),wb),A(x3,by(c3),wb),A(x2,H,wr),A(x1,H,wr),GL);b.quad(A(x3,by(c3),-wb),A(x0,by(c0),-wb),A(x1,H,-wr),A(x2,H,-wr),GL);
  // sky glint band on windscreens
  b.m=[.35,.24];
  { const rc=d.cop&&type==='police'?C(0xeceae6):P,cx=(x1+x2)/2,hl=(x2-x1)/2+.06,q=[-1,-.96,-.85,-.5,0,.5,.85,.96,1];
    b.loft(q.map(s=>{const W=(wr+.05)*lerp(.8,1,plan(s,4)),x=cx+s*hl,e=(1-s*s)*.03;return[[x,H-.05,-W],[x,H+.01,-W*.97],[x,H+.045+e,-W*.7],[x,H+.06+e,0],[x,H+.045+e,W*.7],[x,H+.01,W*.97],[x,H-.05,W]]}),rc);
    if(boxy&&!d.boxy){b.m=[.3,.35];for(let i=1;i<6;i++)b.box(lerp(x1,x2,i/6),H+.06,0,.05,.03,wr*1.7,tint(P,.75))}}
  const pil=(a,e,t)=>{const dx=e[0]-a[0],k=t/2;b.quad([a[0]-k,a[1],a[2]*1.01],[a[0]+k,a[1],a[2]*1.01],[e[0]+k,e[1],e[2]*1.02],[e[0]-k,e[1],e[2]*1.02],P)};
  for(const s of[1,-1]){const o=(x,y,z)=>[x,y+.012,z*s];const Q=(a,e)=>{const t=.09;const f=[[a[0]-t,a[1],a[2]],[a[0]+t,a[1],a[2]],[e[0]+t,e[1],e[2]],[e[0]-t,e[1],e[2]]];if(s<0)f.reverse();b.quad(f[0],f[1],f[2],f[3],tint(P,.92))};
    Q(o(x3,by(c3),wb+.012),o(x2,H,wr+.012));Q(o(x0,by(c0),wb+.012),o(x1,H,wr+.012));const mx=(x1+x2)/2;Q(o(mx,by(0),wb+.012),o(mx,H,wr+.012));
    // edges seen from above on both windscreens
    b.m=[.3,.3];b.box(x3-.12,by(c3)+.03,s*w*1.03,.16,.14,.24,P); // mirror
    b.m=[0,.5];if(!d.boxy)for(const q of[mx-.02,x3-.18]) b.box(q,.4,s*w*.985,.025,top(0)*.52,.03,BK);
    // wheels
    b.m=[0,.85];for(const q of[-1,1]){b.box(q*h*.62,.3,s*(w-.2),.95,.42,.3,C(0x060608))}
    b.m=[.35,.24]}
  // hood seams, vents, grille, bumpers
  b.m=[0,.6];const seam=(xa,za,xb,zb)=>{const y=Math.max(top(xa/h),top(xb/h))+.045,l=hyp(xb-xa,zb-za);b.box((xa+xb)/2,y-.012,(za+zb)/2,l,.014,.022,tint(P,.32),Math.atan2(zb-za,xb-xa))};
  if(!boxy){for(const s of[1,-1]){seam(x3+.1,s*w*.7,h*.88,s*w*.52);if(!d.bed)seam(x0-.06,s*w*.72,-h*.92,s*w*.66)}seam(h*.885,-w*.52,h*.885,w*.52)}
  b.box(h*.985,.34,0,.1,.24,w*1.2,BK);b.box(-h*.985,.32,0,.08,.2,w*1.4,BK);b.box(x3+.02,by(c3)+.015,0,.12,.03,wb*1.7,BK);
  b.m=[.1,.08];for(const s of[1,-1])b.box(h*.93,top(.93)-.17,s*w*.68,.26,.13,.42,C(0xf6f2e6));
  // bright trim round the screens, wipers, bumpers, door handles, and a roof seam: small, but they are what makes a car read from above
  if(!d.boxy){const CH=C(0xb9bcc0),RB=C(0x141416),old=type==='muscle'||type==='sedan'||type==='taxi',bar=(xa,ya,za,xb,yb,zb,w,c)=>{const dx=xb-xa,dz=zb-za,l=hyp(dx,dz)||1,nx=-dz/l*w,nz=dx/l*w;b.quad([xa-nx,ya,za-nz],[xb-nx,yb,zb-nz],[xb+nx,yb,zb+nz],[xa+nx,ya,za+nz],c);b.quad([xa+nx,ya,za+nz],[xb+nx,yb,zb+nz],[xb-nx,yb,zb-nz],[xa-nx,ya,za-nz],c)};
    b.m=old?[1,.12]:[.1,.5];const tc=old?CH:RB;for(const[xb,yb,xt,k]of[[x3,by(c3)+.05,x2,1],[x0,by(c0)+.05,x1,-1]]){const g=boxy?.04:.17;for(let i=0;i<6;i++){const t=-1+i/3,u=t+1/3,X=v=>xb+k*g*(1-v*v)+k*.03;bar(X(t),yb,t*wb*.95,X(u),yb,u*wb*.95,.022,tc)}for(const q of[-1,1])bar(xb+k*.01,yb,q*wb*.94,xt+k*.02,H+.02,q*wr*.95,.02,tc)}
    b.m=[0,.55];for(const q of[-.55,.12])bar(x3+.16,by(c3)+.075,q*wb,x3-.18,by(c3)+.27,(q+.42)*wb,.014,RB);
    if(old){b.m=[1,.1];b.box(h*1.0,.42,0,.09,.13,w*1.86,CH);b.box(-h*1.0,.42,0,.09,.13,w*1.86,CH)}
    b.m=[.6,.3];for(const s of[1,-1])for(const q of boxy?[.5,-.6]:[(x1+x2)/2-.28])b.box(q,top(0)*.84,s*w*.985,.2,.035,.04,old?CH:tint(P,.8));
    if(!boxy&&!d.cop){b.m=[0,.6];for(const s of[1,-1])b.box((x1+x2)/2,H+.052,s*wr*.8,(x2-x1)*.92,.012,.018,tint(P,.35))}}
  if(d.stripe===1){b.m=[.2,.3];const sc=(hex===0xf3f0ea||hex===0xf2c018||hex===0xe58a1f)?BK:C(0xf0ece4);for(const s of[1,-1]){b.box((x3+h*.9)/2,top(.7)+.05,s*.24,h*.9-x3,.012,.26,sc);b.box((x1+x2)/2,H+.092,s*.24,x2-x1,.012,.26,sc)}}
  if(d.stripe===2){b.m=[.2,.3];b.box((x3+h*.9)/2,top(.65)+.05,0,h*.9-x3,.012,.7,C(0x39e06a));b.box((x1+x2)/2,H+.092,0,x2-x1,.012,.7,C(0x39e06a))}
  if(d.armed){b.m=[.7,.4];b.box(.1,H+.08,0,.5,.18,.4,TR);b.box(.65,H+.15,0,.9,.09,.09,BK)}
  if(d.wing){b.m=[.2,.4];b.box(-h*.9,1.1,0,.32,.05,w*1.8,TR);for(const s of[1,-1])b.box(-h*.88,.88,s*w*.6,.12,.24,.06,TR);b.box(-h*.5,top(-.5)+.05,0,.4,.03,w*.8,BK)}
  if(d.rack){b.m=[.4,.5];for(const s of[1,-1])b.box((x1+x2)/2,H+.08,s*wr*.88,(x2-x1)*.92,.05,.05,BK);for(let i=0;i<3;i++)b.box(lerp(x1,x2,.2+i*.3),H+.09,0,.05,.04,wr*1.74,BK);b.m=[.1,.06];b.box(lerp(x1,x2,.8),H+.075,0,.6,.02,wr*1.1,GL)}
  if(d.bed){b.m=[0,.8];const xa=-h*.95,xb=x0-.08;b.box((xa+xb)/2,top(-.5)+.045,0,xb-xa,.02,w*1.66,C(0x1b1a1f));for(let i=0;i<7;i++)b.box((xa+xb)/2,top(-.5)+.06,(i-3)*.24,(xb-xa)*.97,.02,.05,C(0x2c2a30));b.m=[.35,.24];for(const s of[1,-1])b.box((xa+xb)/2,top(-.5)-.1,s*w*.9,xb-xa,.3,.1,P);b.box(xa,top(-.9)-.1,0,.09,.3,w*1.8,P)}
  if(d.taxi){b.m=[0,.4];b.box((x1+x2)/2,H+.07,0,.28,.2,.9,C(0xfff3d0));b.box((x3+h*.85)/2,top(.7)+.05,0,.5,.012,w*1.5,BK)}
  if(d.boxy){b.m=[.05,.55];b.box(-h*.32,.85,0,d.L*.66,2.35,d.W,C(0xe6e1d8));b.m=[.2,.5];for(let i=0;i<8;i++)b.box(-h*.32-d.L*.3+i*d.L*.086,3.2,0,.05,.03,d.W*.96,C(0xbdb8b0));b.box(-h*.32,1.6,0,d.L*.5,.7,d.W+.03,P)}
  if(d.busroof){b.m=[.2,.5];b.box(-h*.35,H+.05,0,2.4,.3,1.7,C(0xd8d4cc));b.box(h*.35,H+.05,0,1.8,.25,1.5,C(0xd8d4cc));for(let i=0;i<6;i++)b.box(-h*.35-.9+i*.36,H+.36,0,.08,.02,1.4,TR);b.m=[.35,.24];b.box(0,.5,0,d.L*.96,.8,d.W+.02,C(0xece6da))}
  if(d.amb){const R=C(0xd8432b),mx=(x1+x2)/2;b.m=[.1,.4];b.box(mx-.1,.86,0,(x2-x1)*1.18,.3,d.W+.014,R);b.box(mx-.1,1.22,0,(x2-x1)*1.18,.07,d.W+.014,C(0x2458a6));b.box(mx-1,H+.075,0,1.25,.02,.36,R);b.box(mx-1,H+.076,0,.36,.02,1.25,R);b.box(h*1.01,.35,0,.1,.4,w*1.3,BK)}
  if(d.cop){b.m=[.3,.3];const mx=(x1+x2)/2;if(type==='police')b.box(mx-.05,.42,0,(x2-x1)*1.25,top(0)*.52,d.W+.012,C(0xeceae6));b.m=[.2,.5];b.box(mx+.1,H+.07,0,.34,.05,wr*1.7,BK);if(d.amb);else if(type==='swat'){b.box(mx-.9,H+.08,0,1,.12,1,TR);b.box(h*1.02,.35,0,.25,.75,d.W*.9,BK)}else{b.box(h*1.01,.35,0,.12,.45,w*1.1,BK);b.box(-h*.75,top(-.7)+.06,.3,.03,.02,.03,BK)}}
  // the underside: floor pan with pressed ribs, sump, gearbox, shaft, axles, tank and exhaust, seen when the car rolls over
  { const T=(q,k)=>C(q),F=boxy?C(0x232226):C(0x2a282b),ST=C(0x5e5a57),RU=C(0x6a4a38),EX=C(0x8d867c),IR=C(0x3c3a3c),y0=.24;
    // a block hanging down from the floor: lower face and four sides
    const ub=(xa,xb,za,zb,yt,yb,c)=>{const A=[xa,yb,za],B=[xb,yb,za],D=[xb,yb,zb],E=[xa,yb,zb],a=[xa,yt,za],e=[xb,yt,za],d=[xb,yt,zb],f=[xa,yt,zb];b.quad(A,B,D,E,c);b.quad(e,B,A,a,tint(c,.8));b.quad(f,E,D,d,tint(c,.8));b.quad(d,D,B,e,tint(c,.8));b.quad(a,A,E,f,tint(c,.8))};
    b.m=[.1,.8];const lo=boxy&&(d.boxy)?[[-h,w*.93],[h,w*.93]]:S.map(s=>{const r=ring(s);return[s*h,r[12][2]]});
    for(let i=0;i<lo.length-1;i++){const[p,q]=[lo[i],lo[i+1]];b.quad([p[0],y0,-p[1]],[q[0],y0,-q[1]],[q[0],y0,q[1]],[p[0],y0,p[1]],F)}
    if(d.boxy){b.quad([-h*.32-d.L*.33,.84,-w],[-h*.32+d.L*.33,.84,-w],[-h*.32+d.L*.33,.84,w],[-h*.32-d.L*.33,.84,w],F)}
    const ax=h*.62,tr=w-.2;b.m=[.2,.7];
    for(const s of[1,-1]){ub(-ax+.55,ax-.55,s*w*.8-.05,s*w*.8+.05,y0,y0-.05,tint(P,.55));ub(-ax+.6,ax-.6,s*w*.32-.045,s*w*.32+.045,y0,y0-.05,IR);for(let i=0;i<5;i++){const x=lerp(-ax+.8,ax-.8,i/4);ub(x-.04,x+.04,Math.min(s*w*.38,s*w*.74),Math.max(s*w*.38,s*w*.74),y0,y0-.02,tint(F,1.35))}}
    b.m=[.6,.5];ub(ax-.55,ax+.42,-.34,.34,y0,y0-.09,ST);ub(ax-.42,ax+.2,-.24,.24,y0-.09,y0-.13,tint(ST,.8));ub(ax-1.15,ax-.55,-.17,.17,y0,y0-.09,tint(ST,1.15));
    ub(-ax+.2,ax-1.15,-.045,.045,y0-.01,y0-.07,IR);b.m=[.5,.7];
    for(const s of[-1,1]){ub(s*ax-.055,s*ax+.055,-tr,tr,y0+.02,y0-.08,IR);for(const z of[-1,1]){ub(s*ax-.32,s*ax+.32,z*tr*.62-.04,z*tr*.62+.04,y0,y0-.06,RU);ub(s*ax-.09,s*ax+.09,z*tr*.78-.09,z*tr*.78+.09,y0,y0-.1,C(0x9b8a2f))}}
    ub(-ax-.16,-ax+.16,-.17,.17,y0,y0-.13,IR);b.m=[.3,.6];if(h-ax>.9)ub(-h+.28,-ax-.3,-w*.5,w*.12,y0,y0-.08,C(0x161518));
    b.m=[.85,.45];const ez=w*.24;ub(-ax+.3,ax-.6,ez-.035,ez+.035,y0,y0-.075,EX);ub(-.5,.25,ez-.12,ez+.12,y0,y0-.1,tint(EX,.85));ub(-h+.16,-ax-.25,w*.36,w*.62,y0,y0-.11,EX);ub(-ax-.25,-ax+.34,ez-.035,w*.42,y0,y0-.06,EX);for(const z of d.L>4.4?[w*.42,w*.56]:[w*.5])ub(-h-.03,-h+.18,z-.035,z+.035,y0-.02,y0-.08,C(0xc9c4ba));
    b.m=[.35,.24]}
  const body=b.build();const t=new GB();for(const s of[1,-1])t.box(-h*.965,(d.boxy?.9:top(-.93)-.2),s*w*.66,.16,.16,.44,[1,1,1]);
  const hd=new GB();for(const s of[1,-1]){hd.box(h*.945,top(.93)-.155,s*w*.68,.25,.10,.34,[1,1,1])}const L={body,tail:t.build(),head:hd.build(),H:H,hw:w,hl:h};
  if(d.cop){const mx=(x1+x2)/2+.1;const k=s=>{const q=new GB();q.box(mx,H+.1,s*wr*.45,.3,.17,wr*.78,[1,1,1]);return q.build()};L.lr=k(-1);L.lb=k(1)}
  return _cg[key]=L}

// ---------- plants & street props (each a merged geometry) ----------
const G={},PROPS={};
function buildProps(){const r=RNG(5);
  const S=f=>{const b=new GB();f(b);return b.build()};
  { const b=new GB(),br=C(0x6b4a35);let x=0,z=0,y=0;for(let i=0;i<6;i++){const nx=x+.05*i,h=1.55;b.cyl(x,y,z,.24-.022*i,.22-.022*i,h,7,i%2?br:tint(br,.8),false,nx-x,.03*i);x=nx;z+=.03*i;y+=h}G.palmTrunk=b.build();
    const l=new GB();const N=MOBILE?20:30;for(let k=0;k<N;k++){const a=k/N*TAU*2.618+r.r(-.1,.1),lift=k<10?-.35:k<20?.35:.95,len=r.r(2.3,3)*(k>24?.75:1),dead=k<5;const ca=Math.cos(a),sa=Math.sin(a);const g0=dead?C(0x8a5a24):[C(0x5f7a1e),C(0x7d8f22),C(0x4f6b22),C(0x93962a)][k%4];
      const pt=t=>{const d=len*t,yy=y+.15+Math.sin(lift)*d*1.1-t*t*len*(.55+(lift<0?.35:0));return[x+ca*d*Math.cos(lift*.7),yy,z+sa*d*Math.cos(lift*.7)]};
      const M=MOBILE?9:17;for(let i=1;i<=M;i++){const t=i/M,p=pt(t*.94),q=pt(Math.min(1,t*.94+.05)),L=(MOBILE?1:.75)*Math.sin(Math.PI*Math.min(1,.18+t*.78))+.12;for(const s of[1,-1]){const ex=p[0]+(ca*.75-sa*s*.8)*L,ez=p[2]+(sa*.75+ca*s*.8)*L,ey=p[1]-.18*L;const col=tint(g0,r.r(.7,1.25));const nrm=[(p[0]-x)*.25,.9,(p[2]-z)*.25];const i0=l.v(...p,...nrm,0,0,col),i1=l.v(...q,...nrm,0,0,col),i2=l.v(ex,ey,ez,...nrm,0,0,tint(col,1.3));l.i.push(i0,i1,i2)}}}
    G.palmTop=l.build()}
  const foliage=(lumps,n,sz,cols)=>{const l=new GB();if(MOBILE){n=Math.round(n*.36);sz*=1.6}for(let k=0;k<n;k++){const L=lumps[k%lumps.length],u=r.r(-.35,1),a=r.r(0,TAU),q=Math.sqrt(1-u*u),rr=L[3]*Math.pow(r(),.28);const nx=q*Math.cos(a),ny=u,nz=q*Math.sin(a),p=[L[0]+nx*rr,L[1]+ny*rr*.85,L[2]+nz*rr];
      const c=tint(C(r.pick(cols)),lerp(.45,1.2,rr/L[3])*r.r(.75,1.2)*lerp(.6,1.1,(u+.35)/1.35)),t=r.r(0,TAU),s=sz*r.r(.6,1.3);const ax=[Math.cos(t)*s,r.r(-.5,.5)*s,Math.sin(t)*s],bx=[-Math.sin(t)*s*.6,r.r(-.4,.4)*s,Math.cos(t)*s*.6];const i0=l.v(p[0]-ax[0],p[1]-ax[1],p[2]-ax[2],nx,ny+.35,nz,0,0,c),i1=l.v(p[0]+bx[0],p[1]+bx[1],p[2]+bx[2],nx,ny+.35,nz,0,0,c),i2=l.v(p[0]+ax[0],p[1]+ax[1],p[2]+ax[2],nx,ny+.35,nz,0,0,tint(c,1.25)),i3=l.v(p[0]-bx[0],p[1]-bx[1],p[2]-bx[2],nx,ny+.35,nz,0,0,c);l.i.push(i0,i1,i2,i0,i2,i3)}return l};
  const greens=[0x3f5f22,0x55752a,0x2f4d20,0x6b7d2c];
  G.tree=foliage([[0,5,0,2.1],[1.4,4.5,.5,1.6],[-1.2,4.6,.9,1.7],[.2,4.4,-1.5,1.6],[-.6,5.8,-.4,1.5]],760,.3,greens).build();
  G.treeTrunk=S(b=>b.cyl(0,0,0,.2,.13,3.8,7,C(0x4b352c),false));
  G.jaca=foliage([[0,4.6,0,1.9],[1.3,4.2,-.6,1.4],[-1.3,4.3,.4,1.5],[.2,4.2,1.3,1.4]],620,.27,[0x7c4aa8,0x9159b8,0x6a3b98,0xa873c4]).build();
  G.bush=foliage([[0,.45,0,.75],[.6,.4,.3,.55],[-.5,.35,-.3,.55]],190,.17,[0x4c6a24,0x6f7d28,0x8a6a24,0x38551f]).build();
  G.flower=foliage([[0,.35,0,.6],[.5,.3,.3,.45]],150,.14,[0xd8362a,0xe8622c,0x5a7226,0xc22a48,0x47611f]).build();
  const DK=C(0x2a2a30),GR=C(0x8d8d94);
  // breakable street furniture: r = collision radius, m = mass
  PROPS.lamp={g:S(b=>{b.cyl(0,0,0,.17,.14,.7,8,GR);b.cyl(0,0,0,.09,.06,8,7,GR);b.box(1.5,7.9,0,3,.09,.09,GR);b.box(2.9,7.84,0,.95,.12,.34,C(0xd9d5cf))}),r:.2,m:160,h:8,tall:1};
  PROPS.signal={g:S(b=>{b.cyl(0,0,0,.2,.16,1,8,DK);b.cyl(0,0,0,.11,.08,6.2,7,DK);b.box(2.6,6.1,0,5.2,.12,.12,DK);b.box(4.7,5.75,0,.34,.9,.5,C(0xcf9a1a));b.box(2.8,5.75,0,.34,.9,.5,C(0xcf9a1a))}),r:.22,m:220,h:6,tall:1};
  PROPS.hydrant={g:S(b=>{const c=C(0xd8281c);b.cyl(0,0,0,.2,.17,.6,8,c);b.cyl(0,.6,0,.19,.06,.2,8,c);b.box(0,.38,0,.6,.16,.16,c)}),r:.25,m:80,h:.8,water:1};
  PROPS.bin={g:S(b=>{b.cyl(0,0,0,.32,.36,1,10,C(0x2f5a46));b.cyl(0,1,0,.37,.25,.14,10,DK)}),r:.36,m:25,h:1.1};
  PROPS.bench={g:S(b=>{for(let i=0;i<4;i++)b.box(-.24+i*.15,.45,0,.12,.05,1.8,C(0x9a6336));b.box(-.36,.6,0,.05,.35,1.8,C(0x9a6336));for(const s of[1,-1])b.box(0,0,s*.7,.5,.45,.07,DK)}),r:.55,m:45,h:.9};
  PROPS.meter={g:S(b=>{b.cyl(0,0,0,.05,.05,1.1,6,GR);b.box(0,1.1,0,.18,.35,.22,C(0x3a4a5c))}),r:.13,m:20,h:1.4};
  PROPS.cone={g:S(b=>{b.box(0,0,0,.42,.05,.42,DK);b.cyl(0,.05,0,.17,.04,.65,9,C(0xff5a14));b.cyl(0,.3,0,.125,.09,.15,9,C(0xf4f0ea),false)}),r:.22,m:4,h:.7};
  PROPS.table={g:S(b=>{b.cyl(0,.72,0,.5,.5,.05,12,C(0xece4d8));b.cyl(0,0,0,.05,.05,2.3,6,DK);for(let i=0;i<4;i++){const a=i*PI/2+.6;b.box(Math.cos(a)*.95,.42,Math.sin(a)*.95,.42,.06,.42,C(0x5a4232),a);b.box(Math.cos(a)*1.14,.45,Math.sin(a)*1.14,.05,.45,.42,C(0x5a4232),a)}b.cyl(0,2.2,0,1.45,.06,.5,8,[1,1,1])}),r:.7,m:30,h:2.6,tinted:1};
  PROPS.barrel={g:S(b=>{const c=C(0xc42c1a);b.cyl(0,0,0,.36,.36,1.05,12,c);b.cyl(0,.4,0,.375,.375,.2,12,C(0xf0c22a),false);b.cyl(0,1.05,0,.33,.3,.03,12,tint(c,.6))}),r:.4,m:60,h:1.1,boom:1};
  PROPS.crate={g:S(b=>{const c=C(0xb07a42);b.box(0,0,0,1.1,1.1,1.1,c);for(const s of[1,-1]){b.box(s*.48,1.1,0,.14,.04,1.1,tint(c,.7));b.box(0,1.1,s*.48,1.1,.04,.14,tint(c,.7))}b.box(0,1.1,0,1.3,.03,.12,tint(c,.7),PI/4)}),r:.62,m:40,h:1.1};
  PROPS.news={g:S(b=>{b.box(0,0,0,.5,1.05,.55,[1,1,1]);b.box(.26,.5,0,.02,.4,.42,GL2())}),r:.36,m:35,h:1,tinted:1};
  PROPS.fence={g:S(b=>{for(let i=0;i<8;i++)b.box(-1.31+i*.375,0,0,.3,1.25,.05,C(0xd9c9b2));b.box(0,.3,.05,3,.09,.05,C(0xb8a78e));b.box(0,.95,.05,3,.09,.05,C(0xb8a78e))}),r:.3,m:18,h:1.2,wide:1.5};
  function GL2(){return C(0x1a2030)}
  // tyre with rounded shoulders, a dished rim, five spokes and a brake disc; axle along z, outside towards +z
  G.tyre=S(b=>{const k=C(0x101013),m=C(0xb4b6bd),n=MOBILE?14:24;const R=[];for(let i=0;i<=n;i++){const a=i/n*TAU,c=Math.cos(a),q=Math.sin(a);R.push([[.25,-.11],[.33,-.125],[.355,-.09],[.36,0],[.355,.09],[.33,.125],[.25,.11],[.235,.07]].map(p=>[c*p[0],q*p[0],p[1]]))}b.loft(R,k);const L2=[];for(let i=0;i<=n;i++){const a=i/n*TAU,c=Math.cos(a),q=Math.sin(a);L2.push([[.262,.117],[.25,.126],[.232,.112],[.225,.05]].map(p=>[c*p[0],q*p[0],p[1]]))}b.loft(L2,m);b.hcyl(0,0,-.02,.15,.03,18,C(0x55565c));b.hcyl(0,0,.05,.055,.05,10,m);for(let i=0;i<5;i++){const a=i/5*TAU,c=Math.cos(a),q=Math.sin(a);for(const o of[-.028,.028]){const p=(t,w)=>[c*t-q*(w+o),q*t+c*(w+o),.085-.02*(1-t/.25)];b.quad(p(.03,-.02),p(.25,-.016),p(.25,.016),p(.03,.02),m)}}});
  G.wheel=S(b=>{b.hcyl(0,0,0,.36,.26,12,C(0x0c0c10));b.hcyl(0,0,0,.2,.28,8,C(0x9a9aa2))});
  G.hood=S(b=>{b.box(0,0,0,1.25,.05,1.5,[1,1,1],0,0,true);b.box(.1,.05,.42,.9,.02,.05,[.5,.5,.5]);b.box(.1,.05,-.42,.9,.02,.05,[.5,.5,.5])});
  G.bumper=S(b=>{b.box(0,0,0,.2,.3,1.7,[1,1,1],0,0,true);b.box(.11,.05,0,.02,.14,1.1,[.08,.08,.09])});
  G.door=S(b=>{b.box(0,0,0,1.15,.07,.62,[1,1,1],0,0,true);b.box(0,.07,.05,.8,.015,.3,[.2,.2,.22])});
  G.vdoor=S(b=>{b.box(-.58,0,0,1.16,.62,.07,[1,1,1]);b.box(-.6,.62,0,.9,.4,.03,[.1,.12,.18]);b.box(-.95,.42,.045,.16,.04,.03,[.3,.3,.32]);b.box(-.58,.1,-.05,1,.45,.05,[.16,.14,.15])});
  G.bay=S(b=>{const k=C(0x121114);b.box(0,0,0,1.15,.04,1.4,k);b.box(-.05,.04,0,.6,.12,.62,C(0x55555c));b.box(.38,.04,0,.12,.1,1.2,C(0x2c2c32));b.box(-.2,.04,.52,.3,.13,.22,C(0x1c1c20));b.cyl(-.15,.04,-.5,.13,.13,.12,8,C(0x77777e))});
  // roof gun for the player's car: turntable, shield, twin barrels
  G.turret=S(b=>{const k=C(0x24262b),s=C(0x4a4e55),q=C(0x111215);b.cyl(0,0,0,.46,.42,.1,18,k);b.box(-.12,.1,0,.62,.26,.46,s);b.box(-.42,.14,.38,.34,.24,.24,C(0x4c5632));b.box(.2,.08,0,.07,.42,.98,k);for(const z of[-.12,.12]){b.hcyl(.78,.26,z,.055,1.15,8,q,'x');b.hcyl(1.3,.26,z,.075,.2,8,s,'x')}});
  // hand guns, pointing along +x with the grip at the origin
  { const k=C(0x17181c),m=C(0x3a3d44),w=C(0x6a4228),t=C(0x4a5236);const Gn=(n,f)=>G['gun_'+n]=S(f);
    Gn('pistol',b=>{b.box(.09,.035,0,.24,.045,.034,m);b.box(.09,.012,0,.2,.025,.03,k);b.box(-.005,-.09,0,.055,.115,.032,k,0);b.box(.06,-.02,0,.05,.012,.012,k);b.hcyl(.215,.055,0,.011,.02,8,k,'x');b.box(-.015,.08,0,.014,.012,.022,k);b.box(.19,.08,0,.012,.012,.008,k)});
    Gn('smg',b=>{b.box(.1,.0,0,.36,.085,.05,k);b.hcyl(.36,.05,0,.017,.18,8,m,'x');b.box(.08,-.2,0,.04,.21,.03,m);b.box(-.03,-.1,0,.05,.12,.036,k);b.box(-.2,.02,0,.24,.03,.025,m);b.box(-.32,-.04,0,.025,.12,.035,k);b.box(.12,.085,0,.1,.03,.03,m)});
    Gn('shotgun',b=>{b.hcyl(.42,.06,0,.018,.72,10,m,'x');b.hcyl(.38,.022,0,.017,.6,10,k,'x');b.box(.04,.0,0,.24,.085,.05,k);b.hcyl(.36,.022,0,.03,.2,10,w,'x');b.box(-.2,-.045,0,.3,.085,.042,w);b.box(-.05,-.09,0,.05,.1,.036,w)});
    Gn('rifle',b=>{b.box(.06,.0,0,.38,.08,.05,k);b.hcyl(.42,.045,0,.03,.34,10,t,'x');b.hcyl(.7,.045,0,.013,.26,8,m,'x');b.hcyl(.84,.045,0,.02,.06,8,k,'x');b.box(.1,-.17,0,.06,.18,.03,m,0);b.box(-.03,-.1,0,.045,.11,.034,k);b.box(-.24,-.03,0,.24,.09,.04,t);b.hcyl(.06,.12,0,.02,.16,8,k,'x');b.box(.06,.08,0,.08,.03,.02,m)});
    Gn('rocket',b=>{b.hcyl(.12,.1,0,.06,1.25,12,t,'x');b.hcyl(.78,.1,0,.075,.16,12,k,'x');b.hcyl(-.52,.1,0,.08,.12,12,k,'x');b.box(-.02,-.09,0,.05,.13,.036,k);b.box(.16,-.06,0,.05,.1,.036,k);b.box(.08,.16,.05,.12,.07,.03,m)});
    Gn('bag',b=>{const c=C(0x23262c);b.hcyl(.04,-.32,0,.17,.62,14,c,'x');b.hcyl(.04,-.32,0,.174,.05,14,m,'x');b.box(.04,-.15,.03,.3,.02,.03,k);b.box(.04,-.17,-.03,.3,.02,.03,k)})}
  G.shard=S(b=>b.box(-.0,-.02,0,.7,.04,.4,[1,1,1],0,0,true));
  G.heli=S(b=>{const c=C(0x20222c),w=C(0xe6e3dc);const R=[];for(const[x,y,q,h]of[[2.6,1,.05,.1],[2.4,1,.5,.5],[1.7,1.1,.85,.85],[.6,1.25,1,1],[-.6,1.25,.95,.95],[-1.5,1.4,.5,.6],[-2,1.5,.28,.3],[-5.6,1.75,.13,.15]]){const g=[];for(let i=0;i<=12;i++){const a=PI*(-.15)+i/12*PI*1.3;g.push([x,y+Math.sin(a)*h,-Math.cos(a)*q])}R.push(g)}b.loft(R,c);b.box(-5.5,1.7,0,.7,1.2,.1,w);b.box(-5.1,1.75,0,.5,.08,1.8,w);b.box(1.55,1.86,0,.9,.05,1.1,C(0x0b0e16));for(const s of[1,-1]){b.box(.2,0,s*1.05,3.4,.09,.12,C(0x888890));b.box(1,.1,s*.95,.08,.5,.08,C(0x888890));b.box(-.6,.1,s*.95,.08,.5,.08,C(0x888890))}b.cyl(-.1,2.2,0,.12,.1,.4,8,C(0x888890));b.box(-2.8,2.02,0,1.6,.02,.24,w)});
  G.rotor=S(b=>{for(let i=0;i<4;i++)b.box(Math.cos(i*PI/2)*2.4,0,Math.sin(i*PI/2)*2.4,4.8,.04,.26,C(0x18181e),i*PI/2,0,true)});
}
