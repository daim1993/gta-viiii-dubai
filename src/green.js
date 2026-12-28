'use strict';
// ---------- trees: leafy crowns made of small sprays of leaves, date palms, shrubs and the mangroves ----------
// The leaf sheet has four pictures: 0 broadleaf spray, 1 mangrove spray, 2 shrub, 3 palm frond.
const LCELL=k=>[(k%2)*.5+.004,.5-(k>>1)*.5+.004,.492];
function greenMats(){const t=T.leaf=new THREE.Texture(PIC.leaf);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=MOBILE?2:8;t.needsUpdate=true;
  const m=M.fol=new THREE.MeshStandardMaterial({vertexColors:true,map:t,alphaTest:.42,roughness:.58,side:THREE.DoubleSide,envMapIntensity:.6});m.defines={...m.defines,USE_CLOUD:'',NO_SMART:''};
  m.onBeforeCompile=s=>{beamU(s);s.uniforms.uCl=U.cl;s.uniforms.uT=U.time;s.uniforms.uPl=U.pl;s.uniforms.uSunK=U.sunK;
    s.vertexShader='uniform float uT;varying vec3 vWq;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
    {float p=instanceMatrix[3].x*.13+instanceMatrix[3].z*.09,k=max(0.,position.y-1.)*.016;transformed.x+=(sin(uT*1.3+p)+.5*sin(uT*3.1+p*3.+position.z))*k;transformed.z+=cos(uT*1.1+p+position.x*.6)*k;}
    vWq=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    #else
    vWq=(modelMatrix*vec4(position,1.)).xyz;
    #endif`);
    s.fragmentShader='uniform float uSunK;uniform vec2 uPl;varying vec3 vWq;\n'+s.fragmentShader
    // small leaves must not vanish with distance; crowns open up above the player
    .replace('#include <alphatest_fragment>',`{vec2 a=dFdx(vMapUv*1024.),b=dFdy(vMapUv*1024.);diffuseColor.a*=1.+.2*max(0.,.5*log2(max(dot(a,a),dot(b,b))));
      float r=length(vWq.xz-uPl);if(vWq.y>1.6&&r<5.2){float n=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(n>smoothstep(2.2,5.2,r)*.9+.06)discard;}}
    #include <alphatest_fragment>`)
    // sun glowing through the leaves
    .replace('#include <opaque_fragment>',`
    #if NUM_DIR_LIGHTS > 0
      // Thin-leaf scattering approximation using the leaf alpha as optical thickness.
      vec3 sunDir=directionalLights[0].direction;
      float back=smoothstep(-.08,.88,-dot(normal,sunDir));
      float forward=pow(max(0.,dot(normalize(vViewPosition),-sunDir)),4.);
      float thickness=texture2D(map,vMapUv).a;
      outgoingLight+=diffuseColor.rgb*directionalLights[0].color*vec3(.21,.29,.08)
        *(.055+back*(.24+.76*forward))*(1.35-.65*thickness);
    #endif
    #include <opaque_fragment>`)};
  m.customProgramCacheKey=()=>'fol'}
function growTrees(){const r=RNG(515),few=MOBILE?.5:1,big=MOBILE?1.32:1;
  // a card with one spray on it. n: which way it faces, c0: colour; the normals lean out from the crown so that it shades as one round mass
  const card=(l,p,n,s,cell,c,o)=>{let ax=Math.abs(n[1])<.95?[-n[2],0,n[0]]:[1,0,0],m=hyp(...ax);ax=ax.map(v=>v/m);const bx=[n[1]*ax[2]-n[2]*ax[1],n[2]*ax[0]-n[0]*ax[2],n[0]*ax[1]-n[1]*ax[0]],t=r.r(0,TAU),ct=Math.cos(t)*s,st=Math.sin(t)*s,u=LCELL(cell),f=r.chance(.5)?1:-1;
    const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{const x=a*ct-b*st,y=a*st+b*ct,d=(a*a+b*b)*.5,P=p.map((v,i)=>v+ax[i]*x+bx[i]*y-n[i]*d*s*.16);const N=[P[0]-o[0],(P[1]-o[1])*1.1+.9,P[2]-o[2]],k=hyp(...N)||1;return l.v(P[0],P[1],P[2],N[0]/k,N[1]/k,N[2]/k,u[0]+(f*a*.5+.5)*u[2],u[1]+(b*.5+.5)*u[2],c)});l.i.push(q[0],q[1],q[2],q[0],q[2],q[3])};
  // lumps: [x,y,z,radius]; each is a round mass of sprays, dark inside and pale on top
  const crown=(L,n,s,cell,cols,o,flat=.75)=>{const l=new GB(),W=L.reduce((a,q)=>a+q[3]*q[3],0),top=Math.max(...L.map(q=>q[1]+q[3]*flat)),bot=Math.min(...L.map(q=>q[1]-q[3]*flat*.4));n*=few;s*=big;
    for(const q of L){const K=Math.max(3,Math.round(n*q[3]*q[3]/W)),tn=r.r(.86,1.14),base=C(r.pick(cols));for(let k=0;k<K;k++){const inner=k<K*.24,u=inner?r.r(-.1,.8):Math.pow(r(),.75)*1.15-.15,a=k*2.39996+r.r(-.4,.4),w=Math.sqrt(Math.max(0,1-u*u)),d=[w*Math.cos(a),u,w*Math.sin(a)],R=q[3]*(inner?r.r(.35,.66):r.r(.78,1.02)),p=[q[0]+d[0]*R,q[1]+d[1]*R*flat,q[2]+d[2]*R];
        let N=[d[0]*.62+r.r(-.3,.3),d[1]+.62,d[2]*.62+r.r(-.3,.3)];const m=hyp(...N);N=N.map(v=>v/m);const h=clamp((p[1]-bot)/(top-bot));card(l,p,N,s*r.r(.78,1.2),cell,tint(base,(inner?.36:lerp(.6,1.16,h))*tn*r.r(.86,1.14)),o)}}return l.build()};
  const ring=(n,R,y,q,j=.35)=>Array.from({length:n},(_,i)=>{const a=(i+r.r(-j,j))/n*TAU;return[Math.cos(a)*R*r.r(.85,1.12),y+r.r(-.4,.4),Math.sin(a)*R*r.r(.85,1.12),q*r.r(.8,1.2)]});
  const limbs=(H,R,n,w,col)=>{const b=new GB(),c=C(col);b.cyl(0,-.1,0,w*1.5,w,.6,9,c,false);b.cyl(0,.5,0,w,w*.72,H*.5,8,c,false,.12,.05);for(let i=0;i<n;i++){const a=(i+r.r(-.3,.3))/n*TAU,x=.12,z=.05,y=.5+H*.5;b.cyl(x,y-.1,z,w*.6,w*.22,H*.5,6,tint(c,r.r(.8,1.1)),false,Math.cos(a)*R,Math.sin(a)*R)}return b.build()};
  // three shade trees: a round street tree, a wide flat rain tree and a pale one
  G.tree=crown([[0,5.6,0,2.2],...ring(5,2,5,1.7),...ring(3,1,6.4,1.25)],150,.98,0,[0x829543,0x72893c,0x919e4d,0x697f37],[0,4,0]);G.treeTrunk=limbs(4.6,1.6,4,.21,0x6b5747);
  G.tree2=crown([[0,7,0,2.7],...ring(7,3.7,6.3,2.05),...ring(4,1.9,7.6,1.6)],290,1.16,0,[0x999e47,0x899541,0xa8a554,0x76893a],[0,4.4,0],.55);G.tree2Trunk=limbs(6,3.2,6,.3,0x705c4a);
  G.tree3=crown([[.2,5.2,0,1.9],...ring(4,1.6,4.7,1.5),[0,6.6,.2,1.2]],130,.86,2,[0x6f844d,0x5c7644,0x7f8c5a],[0,3.8,0],.9);
  G.jaca=crown([[0,5,0,2],...ring(5,1.8,4.5,1.5)],130,.9,2,[0xa070cc,0x8a5cb8,0xb48ad6],[0,3.6,0],.7);
  G.bush=crown([[0,.5,0,.62],[.6,.42,.3,.5],[-.5,.38,-.3,.5]],34,.4,2,[0x6f813f,0x7f8844,0x5c7338],[0,.1,0],.8);
  G.flower=crown([[0,.4,0,.5],[.45,.34,.28,.42]],26,.32,2,[0xc0443f,0xc7663d,0x768b44,0xb3395e,0x697c3d],[0,.05,0],.8);
  // mangroves: a low, wide, tightly closed crown of leathery leaves standing on arched roots
  const mg=[0x758e4a,0x668141,0x879754,0x5a783f];
  G.mang=crown([[0,2.3,0,1.8],...ring(6,2.05,1.95,1.45),...ring(3,.9,3,1.1)],120,1.02,1,mg,[0,1,0],.72);
  G.mang2=crown([[0,1.7,0,1.3],...ring(4,1.35,1.4,1.05)],62,.86,1,[0x819650,0x6f8846,0x929c5c],[0,.6,0],.72);
  G.mangRoot=(()=>{const b=new GB(),c=C(0x5e4c3e);for(let k=0;k<3;k++){const x=r.r(-.6,.6),z=r.r(-.6,.6);b.cyl(x,.2,z,.11,.07,1.9,6,tint(c,r.r(.8,1.2)),false,r.r(-.4,.4),r.r(-.4,.4))}const N=MOBILE?9:17;for(let k=0;k<N;k++){const a=k/N*TAU+r.r(-.15,.15),R=r.r(1.2,2.9),ca=Math.cos(a),sa=Math.sin(a);let x=ca*.2,z=sa*.2,y=r.r(.8,1.3);for(let i=1;i<=4;i++){const t=i/4,X=ca*(.2+R*t),Z=sa*(.2+R*t),Y=y*(1-t*t)-1.6*t*t*t;b.cyl(x,i===1?y:y*(1-((i-1)/4)**2)-1.6*((i-1)/4)**3,z,.05,.045,Y-(i===1?y:y*(1-((i-1)/4)**2)-1.6*((i-1)/4)**3),5,tint(c,r.r(.75,1.15)),false,X-x,Z-z);x=X;z=Z}}return b.build()})();
  // breathing roots standing in the mud
  G.mangMud=(()=>{const b=new GB(),c=C(0x4d4034);for(let k=0;k<(MOBILE?14:34);k++){const a=r.r(0,TAU),R=r.r(.4,3.6);b.cyl(Math.cos(a)*R,-.05,Math.sin(a)*R,.03,.012,r.r(.12,.34),4,tint(c,r.r(.8,1.3)),false)}return b.build()})();
  // date palm: the same trunk, with real fronds
  { const l=new GB(),X=.75,Z=.45,Y=9.3,u=LCELL(3),N=MOBILE?22:38;let bx=0,by=0,bz=0;for(let i=0;i<6;i++){bx+=.05*i;bz+=.03*i;by+=1.55}
    for(let k=0;k<N;k++){const a=k*2.39996+r.r(-.12,.12),tier=k/N,lift=lerp(-.5,1.12,tier),len=r.r(3.1,4)*lerp(1,.68,Math.max(0,tier-.55)*2),dead=tier<.09,c0=dead?C(0xb98f50):C(r.pick([0x82944a,0x949c50,0x6f8543,0xa3a455])),ca=Math.cos(a),sa=Math.sin(a),S=MOBILE?4:6,P=[];
      for(let i=0;i<=S;i++){const t=i/S,d=len*t;P.push([bx+ca*d*Math.cos(lift*.75),by+.1+Math.sin(lift)*d-t*t*len*(.5+Math.max(0,-lift)*.35),bz+sa*d*Math.cos(lift*.75)])}
      for(const s of[-1,1]){let A=null;for(let i=0;i<=S;i++){const t=i/S,p=P[i],w=.6*Math.min(1,.5+t*2)*big*(dead?.7:1),q=[p[0]-sa*s*w,p[1]-.3*w,p[2]+ca*s*w],n=[(p[0]-bx)*.22-sa*s*.25,.92,(p[2]-bz)*.22+ca*s*.25],c=tint(c0,lerp(.62,1.12,t)*lerp(.72,1.1,tier)),U=u[0]+t*u[2],i0=l.v(...p,...n,U,u[1]+u[2]*.5,c),i1=l.v(...q,...n,U,u[1]+u[2]*(.5-s*.5),tint(c,1.12));if(A)l.i.push(A[0],A[1],i1,A[0],i1,i0);A=[i0,i1]}}}
    // date bunches
    for(let k=0;k<5;k++){const a=k*1.3;l.i.length&&l.cyl(bx+Math.cos(a)*.55,by-.75,bz+Math.sin(a)*.55,.12,.05,.5,5,C(0xb0702c),false)}
    G.palmTop=l.build()}
  Object.assign(IGEO,{palmTop:[G.palmTop,M.fol],tree:[G.tree,M.fol],tree2:[G.tree2,M.fol],tree3:[G.tree3,M.fol],tree2Trunk:[G.tree2Trunk,M.solid],treeTrunk:[G.treeTrunk,M.solid],jaca:[G.jaca,M.fol],bush:[G.bush,M.fol],flower:[G.flower,M.fol],mang:[G.mang,M.fol],mang2:[G.mang2,M.fol],mangRoot:[G.mangRoot,M.solid],mangMud:[G.mangMud,M.solid]})}
function tree(x,z,r,kind){const s=r.r(.82,1.2),a=r.r(0,TAU),t=r(),k=kind||(t<.015?'jaca':t<.30?'tree3':t<.62?'tree2':'tree'),w=k==='tree2';inst(w?'tree2Trunk':'treeTrunk',x,.15,z,a,s);inst(k,x,.15,z,a,s,null,s*r.r(.92,1.1));trunk(x,z,w?.36:.28)}
// ---- mangroves
// how thick they grow: Ras Al Khor at the end of the Creek is a forest, the Creek and the canal have stands of them, the open sea none
const mgN=(x,z,k)=>{const i=Math.floor(x/k),j=Math.floor(z/k),a=x/k-i,b=z/k-j,u=a*a*(3-2*a),v=b*b*(3-2*b),h=(p,q)=>hash(p,q,77);return lerp(lerp(h(i,j),h(i+1,j),u),lerp(h(i,j+1),h(i+1,j+1),u),v)};
const rasAlKhor=(x,z)=>smooth(-3300,-2300,z)*smooth(5600,6200,x)*smooth(800,300,z);
// where they stand, so that moored boats and trees keep clear of each other whichever loads first
const MGC=new Map(),mgKey=(x,z)=>Math.floor(x/16)*1e5+Math.floor(z/16);
const mgNear=(x,z,r)=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=MGC.get(mgKey(x+i*16,z+j*16));if(l)for(const q of l)if(hyp(q[0]-x,q[1]-z)<r)return true}return false};
function mangroves(c,T,ox,oz,R){const st=MOBILE?6.6:5,n=Math.floor(TS/st),wide=rasAlKhor(ox+TS/2,oz+TS/2);let any=!!T.a;if(!any&&wide>0)for(let i=0;i<16&&!any;i++){const a=i/16*TAU;for(const q of[70,130])any=any||cover(ox+TS/2+Math.cos(a)*q,oz+TS/2+Math.sin(a)*q,1)>120}if(!any)return 0;
  // not along the sea front, nor round the lakes at the Burj and in the parks
  if((ox+2500)*.82+(oz+2250)*.57<330||hyp(ox-FTN.x,oz-FTN.z)<420)return 0;let put=0;const mine=[],berths=PIERS.filter(q=>hyp(q.x-ox-TS/2,q.z-oz-TS/2)<260).flatMap(q=>dockBoats(q));
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x=ox+(i+.5+R.r(-.38,.38))*st,z=oz+(j+.5+R.r(-.38,.38))*st,w=cover(x,z,1)>127,ra=rasAlKhor(x,z);if(!w&&(ra<.3||cover(x,z,0)>4||cover(x,z,2)>120||cover(x,z,3)>4||cover(x,z,4)>4))continue;
    let near=99;for(const q of w?[3.5,7,11]:[5,14,30,55]){for(let k=0;k<8;k++){const a=k*PI/4+.3;if((cover(x+Math.cos(a)*q,z+Math.sin(a)*q,1)>127)!==w){near=q;break}}if(near<99)break}
    const clump=mgN(x,z,34)*.6+mgN(x+900,z,13)*.4,grove=mgN(x-500,z+300,130);
    // banks, and islets out in the shallows of the reserve
    const p=w?near<4?.62+ra*.5+(grove-.42)*2.2:near<8?.12+ra*.75+(grove-.5)*2:near<12?ra*.55+(clump-.66)*3:ra>.4?(clump-.60)*9*ra:0:ra*(near<15?.85:near<31?.5:near<56?.22:0)*(clump>.45?1.2:.45);
    if(R()>p||lowDeck(x,z)||PIERS.some(q=>hyp(q.x-x,q.z-z)<34)||berths.some(q=>hyp(q[1]-x,q[2]-z)<19)||(w?deckAt(x,z,9):!clearAt(x,z,2.4)||onRunway(x,z)))continue;
    // keep streets and pavements beside the water open
    if(w&&(cover(x+2.6,z,0)>127||cover(x-2.6,z,0)>127||cover(x,z+2.6,0)>127||cover(x,z-2.6,0)>127))continue;
    if(w&&boats.some(b=>hyp(b.x-x,b.z-z)<b.hl+4.5))continue;const mk=mgKey(x,z),me=[x,z];(MGC.get(mk)||MGC.set(mk,[]).get(mk)).push(me);mine.push([mk,me]);
    const small=near<4&&w||R.chance(.25),s=R.r(.85,1.3)*(MOBILE?1.18:1)*(small?.95:1),a=R.r(0,TAU),y=w?-.72:.1;inst(small?'mang2':'mang',x,y,z,a,s,null,s*R.r(.85,1.2));if(!small||R.chance(.5))inst('mangRoot',x,y,z,a,s);if(!w)inst('mangMud',x,.1,z,a,s);if(R.chance(.55))trunk(x,z,.55*s);put++}
  if(mine.length)c.mgDrop=(()=>{for(const[k,q]of mine){const l=MGC.get(k);if(l){const i=l.indexOf(q);if(i>=0)l.splice(i,1);if(!l.length)MGC.delete(k)}}});return put}
