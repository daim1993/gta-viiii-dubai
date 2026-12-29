'use strict';
// ---------- what people think and say ----------
const LINES={near:['Watch it!','Hey!','Careful!'],scare:['Run!','Gun!','Get down!'],call:['Police? Come quickly.'],film:['Filming this'],rage:['My car!','Come back!'],cop:['Stop!','Hands up!'],cover:['Cover me!','Left side!'],medic:['Over here!'],cab:['Where to?']};
// only what matters is said out loud, and never more than two people at once
const TALK={near:.5,scare:.35,call:1,film:.4,rage:1,cop:.6,cover:.3,medic:1,cab:1};
const talkers=[];let tkEl=null;
function speak(p,kind,force){if(state!=='play'||!LINES[kind]&&!force||LINES[kind]&&Math.random()>TALK[kind]||p.sayT>time&&!force||talkers.length>1&&!force||hyp(p.x-pl.x,p.z-pl.z)>viewR*.8)return;p.sayT=time+rr(9,16);const i=talkers.findIndex(t=>t.p===p);if(i>=0){talkers[i].e.remove();talkers.splice(i,1)}const e=document.createElement('div');e.className='say';e.textContent=LINES[kind]?rnd.pick(LINES[kind]):kind;(tkEl||(tkEl=document.querySelector('#talk'))).append(e);talkers.push({p,e,t:time+1.5+e.textContent.length*.035})}
const _tv=new THREE.Vector3();
function drawTalk(){for(let i=talkers.length-1;i>=0;i--){const t=talkers[i];if(time>t.t||t.p.dead||flying()){t.e.remove();talkers.splice(i,1);continue}_tv.set(t.p.x,(t.p.y||0)+2.4+hAt(t.p.x,t.p.z),t.p.z).project(camera);const x=(_tv.x*.5+.5)*innerWidth,y=(.5-_tv.y*.5)*innerHeight;t.e.style.transform=`translate(${x|0}px,${y|0}px) translate(-50%,-120%)`}}
// after a crime some people run, some film, some call the police. Stop the call and nobody comes.
let witT=0;function witness(x,z){if(time<witT||pl.stars>=3)return;witT=time+1.2;let n=0;for(const p of peds){if(p.k!=='civ'||p.down||p.calls||p.film>time)continue;const d=hyp(p.x-x,p.z-z);if(d>42||d<3)continue;const r=Math.random();if(r<.26&&n<2&&d>8){n++;p.calls=time+rr(2,3.4);p.callN=0}else if(r<.4&&d>13){p.film=time+rr(4,7);p.flee=0;speak(p,'film')}}}
function thinkCiv(p,dt,D){ // true when the thought takes over from walking
  if(p.calls){if(p.down){p.calls=0;return false}if(time>p.calls){p.flee=0;p.wait=0;if(!p.callN){p.callN=time;speak(p,'call',true)}p.act='phone_call';p.h+=wrapA(Math.atan2(pl.z-p.z,pl.x-p.x)+PI-p.h)*3*dt;if(D<4.2&&!pl.car){p.calls=0;p.flee=time+6;p.fx=pl.x;p.fz=pl.z;p.act=null;speak(p,'scare',true);toast('The call was cut off');return false}if(time-p.callN>5){p.calls=0;p.act=null;p.flee=time+4;p.fx=pl.x;p.fz=pl.z;if(pl.stars<3){crime(1,true);toast('Someone called the police')}}return true}return false}
  if(p.film>time){p.act='texting';p.h+=wrapA(Math.atan2(pl.z-p.z,pl.x-p.x)-p.h)*4*dt;return true}
  if(p.gate){if(!p.going){if(gateOpen(p))p.going=1;else{p.act='idle';p.h+=wrapA(Math.atan2(p.tz-p.z,p.tx-p.x)-p.h)*4*dt;if(Math.random()<dt*.02)speak(p,'wait');return true}}p.act=null;p.hurry=1}else p.hurry=0;
  if(!pl.car&&!pl.dead&&!pl.plane&&D<2.6&&Math.random()<dt*.5)speak(p,'hello');return false}
// keep a little distance from each other and step round people coming the other way
function spread(p,out){let ax=0,az=0;for(const q of peds){if(q===p||q.down)continue;const dx=p.x-q.x,dz=p.z-q.z,d=dx*dx+dz*dz;if(d<1.7&&d>1e-4){const l=Math.sqrt(d),k=(1.3-l)*1.4;ax+=dx/l*k-dz/l*k*.5;az+=dz/l*k+dx/l*k*.5}}out[0]=ax;out[1]=az}
const _sp=[0,0];
// officers work as a team: some use the car as cover, the others circle to a flank
function squad(p,dt,D){if(!(p.plan>time)){p.plan=time+rr(3,5.5);const i=peds.filter(q=>q.k===p.k||q.k==='swat').indexOf(p),base=Math.atan2(p.z-pl.z,p.x-pl.x),c=p.car;if(c&&!c.gone&&hyp(c.x-pl.x,c.z-pl.z)<34&&(i%2===0||p.hp<28)){const a=Math.atan2(c.z-pl.z,c.x-pl.x);p.sx=c.x+Math.cos(a)*(c.hw+1.5);p.sz=c.z+Math.sin(a)*(c.hw+1.5);p.cov=1}else{const a=base+(i%2?1:-1)*rr(.5,1.1),r=p.hp<28?22:rr(9,15);p.sx=pl.x+Math.cos(a)*r;p.sz=pl.z+Math.sin(a)*r;p.cov=0}if(Math.random()<.3)speak(p,'cover')}
  const dx=p.sx-p.x,dz=p.sz-p.z,d=hyp(dx,dz);if(d>1){p.mx=dx;p.mz=dz;p.ms=p.k==='swat'?4.4:5}else{p.mx=p.mz=p.ms=0}if(D>30){p.mx=pl.x-p.x;p.mz=pl.z-p.z;p.ms=5}}
