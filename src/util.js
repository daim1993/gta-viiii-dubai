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
const touch={on:false,mx:0,my:0,fire:false,hb:false,nitro:false,aim:null};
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
  const map={3:'KeyE',2:'KeyX',11:'KeyR',4:'KeyQ',8:'KeyM',9:'KeyP',10:'KeyH',12:'KeyT',13:'KeyV',0:'Enter'};
  for(const i in map){const p=b(+i);if(p&&!_pb[i])pressed[map[i]]=true;_pb[i]=p}
}

// ---------- sound: everything is synthesised, no files ----------
const Snd={ctx:null,vol:.55,muted:false,
  start(){if(this.ctx){this.ctx.resume();return}
    const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const c=this.ctx=new A();
    this.out=c.createGain();this.out.gain.value=this.vol;const cp=c.createDynamicsCompressor();this.out.connect(cp);cp.connect(c.destination);
    const n=c.sampleRate*2,b=this.noise=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
    const loop=(type,f,q)=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(this.out);s.start();return{g:g.gain,f:fl.frequency}};
    this.skid=loop('bandpass',1500,5);this.wind=loop('lowpass',420,.5);this.rotor=loop('lowpass',130,3);
    const osc=(type)=>{const o=c.createOscillator();o.type=type;return o};
    this.eo=osc('sawtooth');this.eo2=osc('square');this.ef=c.createBiquadFilter();this.ef.type='lowpass';this.ef.frequency.value=300;this.eg=c.createGain();this.eg.gain.value=0;
    const g2=c.createGain();g2.gain.value=.45;this.eo.connect(this.ef);this.eo2.connect(g2);g2.connect(this.ef);this.ef.connect(this.eg);this.eg.connect(this.out);this.eo.start();this.eo2.start();
    this.so=osc('triangle');this.sg=c.createGain();this.sg.gain.value=0;this.so.connect(this.sg);this.sg.connect(this.out);this.so.start();
  },
  set(p,v){if(this.ctx)p.setTargetAtTime(v,this.ctx.currentTime,.04)},
  mute(){this.muted=!this.muted;if(this.ctx)this.out.gain.value=this.muted?0:this.vol},
  burst(freq,dur,vol,type='lowpass',q=1,end){const c=this.ctx;if(!c||vol<.005)return;const s=c.createBufferSource();s.buffer=this.noise;const f=c.createBiquadFilter();f.type=type;f.Q.value=q;const t=c.currentTime;f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(end||freq*.3,t+dur);const g=c.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(f);f.connect(g);g.connect(this.out);s.start(t,Math.random());s.stop(t+dur)},
  tone(f0,f1,dur,vol,type='sine',delay=0){const c=this.ctx;if(!c||vol<.005)return;const o=c.createOscillator();o.type=type;const g=c.createGain(),t=c.currentTime+delay;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(this.out);o.start(t);o.stop(t+dur)},
  // each gun is a crack, a body thump and a tail that echoes off the buildings
  gun(k,v){if(v<.02)return;const P={pistol:[5200,.09,.75,190],smg:[4600,.07,.6,210],rifle:[6200,.1,.85,150],cargun:[3600,.1,.85,120],shotgun:[3200,.2,1.1,95]}[k];if(P){this.burst(P[0],P[1],P[2]*.55*v,'highpass',.7,900);this.burst(P[0]*.45,P[1]*2.2,P[2]*.75*v,'lowpass',1.2,160);this.tone(P[3],38,.11,P[2]*.7*v,'triangle');this.burst(900,.55,.13*v,'bandpass',.6,240);return}
if(k==='shotgun'){this.burst(2600,.28,.7*v,'lowpass',1,200)}else if(k==='rocket'){this.burst(900,.6,.6*v,'bandpass',1,3000)}else{this.burst(k==='pistol'?3200:4200,.11,.5*v,'lowpass',1,400);this.tone(220,60,.07,.3*v,'square')}},
  boom(v){if(v<.01)return;this.burst(5200,.09,.9*v,'highpass',.7,1200);this.burst(1500,.5,1*v,'lowpass',.8,90);this.burst(420,2.6,1.1*v,'lowpass',.7,34);this.tone(82,22,1.3,1.1*v);this.tone(48,18,1.8,.7*v,'triangle');for(let i=0;i<5;i++)setTimeout(()=>this.clink(v*.5),350+i*170+Math.random()*120)},
  clink(v){this.tone(1500+Math.random()*2600,900,.09,.09*v,'square');this.burst(4200,.07,.14*v,'bandpass',6,2600)},
  glass(v){for(let i=0;i<9;i++)this.tone(2600+Math.random()*4200,2200+Math.random()*2000,.05+Math.random()*.16,.05*v,'triangle',i*.028+Math.random()*.05);this.burst(7800,.35,.3*v,'highpass',.8,5200)},
  shift(v){this.burst(1400,.09,.35*v,'lowpass',1,300);this.burst(3000,.05,.2*v,'bandpass',3,900)},
  pop(v){for(let i=0;i<3;i++)setTimeout(()=>{this.burst(1900,.07,.55*v,'lowpass',1,180);this.tone(140,50,.06,.3*v,'square')},i*70+Math.random()*30)},
  pin(ok){ok?(this.burst(4200,.04,.3,'bandpass',8,3600),this.tone(1250,1500,.07,.15,'triangle')):this.burst(900,.12,.4,'bandpass',4,300)},
  alarm(v){this.tone(1500,900,.16,.13*v,'square');this.tone(900,1500,.16,.13*v,'square',.17)},
  servo(up){this.tone(up?180:420,up?420:180,.5,.12,'sawtooth');this.burst(2400,.5,.1,'bandpass',6,up?3600:1400);setTimeout(()=>this.burst(1500,.08,.4,'lowpass',1,300),480)},
  whoosh(){this.burst(500,.4,.25,'bandpass',.8,2600)},
  reload(){this.burst(2600,.05,.25,'bandpass',4,1800);setTimeout(()=>this.burst(3400,.05,.3,'bandpass',4,2100),240)},
  dry(){this.burst(3000,.03,.18,'bandpass',5,2500)},
  crash(v){this.burst(2200,.16,.7*v,'lowpass',1,260);this.burst(760,.42,.6*v,'bandpass',2.4,210);this.burst(1650,.3,.35*v,'bandpass',5,520);this.tone(118,34,.24,.7*v,'triangle');if(v>.45)this.glass(v*.8)},
  cash(){this.tone(880,880,.09,.2,'triangle');this.tone(1320,1320,.2,.2,'triangle',.08)},
  good(){[523,659,784,1046].forEach((f,i)=>this.tone(f,f,.22,.22,'triangle',i*.09))},
  bad(){[330,262,196].forEach((f,i)=>this.tone(f,f*.97,.4,.25,'sawtooth',i*.2))},
  horn(v){this.tone(410,410,.35,.16*v,'square');this.tone(515,515,.35,.13*v,'square')}
};
