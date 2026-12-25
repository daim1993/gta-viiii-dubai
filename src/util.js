'use strict';
// ---------- small helpers shared by every file ----------
const MOBILE=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||matchMedia('(pointer:coarse)').matches;
const buzz=ms=>{try{if(MOBILE&&navigator.vibrate)navigator.vibrate(ms)}catch(e){}};
const PI=Math.PI,TAU=PI*2;
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const wrapA=a=>{a=(a+PI)%TAU;if(a<0)a+=TAU;return a-PI};
const hyp=Math.hypot;
function RNG(seed){let s=seed>>>0;const f=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  f.r=(a,b)=>a+(b-a)*f();f.i=(a,b)=>Math.floor(f.r(a,b+1));f.pick=a=>a[Math.floor(f()*a.length)];f.chance=p=>f()<p;return f}
const rnd=RNG(Date.now()&0xffffff);
const _cc={};
function C(hex){return _cc[hex]||(_cc[hex]=(()=>{const c=new THREE.Color(hex);return[c.r,c.g,c.b]})())}
const tint=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];

// ---------- input ----------
const keys={},pressed={};
const mouse={x:0,y:0,down:false,wheel:0,used:false};
const pad={on:false,mx:0,my:0,ax:0,ay:0,thr:0,brk:0,fire:false,hb:false,nitro:false};
const touch={on:false,mx:0,my:0,st:false,ht:0,tap:0,sb:false,fire:false,hb:false,nitro:false,aim:null};
addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code))e.preventDefault();if(!e.repeat)pressed[e.code]=true;keys[e.code]=true});
addEventListener('keyup',e=>{keys[e.code]=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;mouse.down=false});
addEventListener('mousemove',e=>{if(MOBILE)return;mouse.x=e.clientX;mouse.y=e.clientY;mouse.used=true});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{mouse.wheel+=Math.sign(e.deltaY)},{passive:true});
let _pb=[];
function pollPad(){
  const g=navigator.getGamepads&&[...navigator.getGamepads()].find(Boolean);if(!g){pad.on=false;return}
  const dz=v=>Math.abs(v)<.16?0:v,b=i=>!!(g.buttons[i]&&g.buttons[i].pressed);
  pad.mx=dz(g.axes[0]||0);pad.my=dz(g.axes[1]||0);pad.ax=dz(g.axes[2]||0);pad.ay=dz(g.axes[3]||0);
  pad.thr=g.buttons[7]?g.buttons[7].value:0;pad.brk=g.buttons[6]?g.buttons[6].value:0;
  pad.fire=b(5)||hyp(pad.ax,pad.ay)>.75;pad.hb=b(0);pad.nitro=b(1);
  if(pad.mx||pad.my||pad.thr||pad.fire)pad.on=true;
  const map={3:'KeyE',2:'KeyX',11:'KeyR',4:'KeyQ',8:'KeyM',9:'KeyP',10:'KeyH',12:'KeyT',13:'KeyV',14:'KeyZ',0:'Enter'};
  for(const i in map){const p=b(+i);if(p&&!_pb[i])pressed[map[i]]=true;_pb[i]=p}
}

