'use strict';
// ---------- brains: how the police hunt, how people live, and how hard the game leans on you ----------
// ---- how well you are doing. Failing makes the next try a little kinder, winning makes the city sharper
const Adapt={k:1,load(){try{this.k=clamp(+localStorage.getItem('lowsun.adapt')||1,.65,1.35)}catch(e){}},bump(d){this.k=clamp(this.k+d,.65,1.35);try{localStorage.setItem('lowsun.adapt',this.k.toFixed(2))}catch(e){}},n(x){return Math.max(1,Math.round(x*this.k))}};Adapt.load();
// ---- the police: one radio, many cars. Each car has a job, and jobs change as the chase does
const Cops={t:0,plan:[],known:null,knownWho:null,wear:'',sect:[],
  // where the road takes you in the next s metres, following the straightest way on
  ahead(m){if(!DUBAI)return null;const A=edgeAt(pl.x,pl.z,pl.y);if(!A||A.d>18)return null;let e=A.e,h=Math.atan2(pl.vz,pl.vx),dir=Math.cos(onEdge(e,A.s)[3]-h)>=0?1:-1,s=A.s,left=m;for(let k=0;k<14;k++){const room=dir>0?e.L-s:s;if(room>=left){const q=onEdge(e,s+dir*left,0);return{x:q[0],z:q[1],y:q[2],h:q[3]+(dir<0?PI:0),e}}left-=room;const n=DN[dir>0?e.b:e.a],hh=(dir>0?e.b===n.i?e.hb+PI:e.ha:e.ha+PI);let b=null,bd=9;for(const o of n.e){if(o===e||o.one&&o.a!==n.i)continue;const d=Math.abs(wrapA((o.a===n.i?o.ha:o.hb)-hh));if(d<bd){bd=d;b=o}}if(!b)return null;dir=b.a===n.i?1:-1;s=dir>0?0:b.L;e=b}return null},
  // ways out of the place you were last seen: one car goes to each
  sectors(){const o=[],x=pl.lastX,z=pl.lastZ;for(let k=0;k<8;k++){const a=k/8*TAU+.3,r=70+k%3*45,A=DUBAI&&edgeAt(x+Math.cos(a)*r,z+Math.sin(a)*r,0);if(!A)continue;const q=onEdge(A.e,A.s,0);if(o.every(p=>hyp(p[0]-q[0],p[1]-q[1])>40))o.push([q[0],q[1],0])}this.sect=o},
  step(dt){if(state!=='play')return;const seen=pl.stars>0&&pl.seen>0;
    if(!pl.stars){this.known=null;this.sect.length=0;return}
    if(seen){this.known=pl.car;this.knownWho=pl.who;this.wear=JSON.stringify(LEADS[pl.who].wear||'');this.sect.length=0;this.lost=0}
    else{if(!this.lost){this.lost=time;this.sectors()}
      // they are looking for the car and the clothes they saw: change either out of sight and the trail goes cold faster
      const other=pl.car&&this.known!==pl.car||this.wear&&this.wear!==JSON.stringify(LEADS[pl.who].wear||'');if(other){pl.search+=dt*1.5;if(!this.told){this.told=1;toast(pl.car&&this.known!==pl.car?'They are still looking for the other car':'They are looking for other clothes')}}else this.told=0}
    if((this.t-=dt)>0)return;this.t=.5;const L=cars.filter(c=>c.role==='police'&&!c.dead&&!(c.block>time)).sort((a,b)=>hyp(a.x-pl.x,a.z-pl.z)-hyp(b.x-pl.x,b.z-pl.z)),v=hyp(pl.vx,pl.vz);const J=v>9&&pl.car?this.ahead(clamp(v*4.2,55,190)):null,J2=J&&this.ahead(clamp(v*7.5,110,300));
    L.forEach((c,i)=>{const D=hyp(c.x-pl.x,c.z-pl.z);let j='chase';if(seen&&pl.car&&v>7){if(i===1&&L.length>2)j='box';else if(i===2||i===1&&D>34)j='cut';else if(i===3)j='far';else if(i>3)j=i%2?'box':'cut'}if(!seen)j='search';if(c.job!==j){c.job=j;c.jt=time}
      c.goal=j==='cut'&&J?J:j==='far'&&J2?J2:null;if(j==='search'&&this.sect.length){const s=this.sect[i%this.sect.length];c.goal={x:s[0],z:s[1],search:s}}})},
  // where this car should drive now: x, z, their speed, and whether to ram
  aim(c,D,seen,tx,tz){const v=pl.car?pl.car.v:0,h=pl.car?pl.car.h:0;
    if(c.job==='search'&&c.goal){const g=c.goal,d=hyp(g.x-c.x,g.z-c.z);if(d<16){g.search[2]=1;const n=this.sect.findIndex(s=>!s[2]);if(n<0){for(const s of this.sect){const a=rr(0,TAU),A=DUBAI&&edgeAt(s[0]+Math.cos(a)*80,s[1]+Math.sin(a)*80,0);if(A){const q=onEdge(A.e,A.s,0);s[0]=q[0];s[1]=q[1]}s[2]=0}}else{const s=this.sect[n];c.goal={x:s[0],z:s[1],search:s}}}return[c.goal.x,c.goal.z,0,0,0,15]}
    if((c.job==='cut'||c.job==='far')&&c.goal&&seen){const g=c.goal,d=hyp(g.x-c.x,g.z-c.z),me=hyp(g.x-pl.x,g.z-pl.z);
      // got there first: turn across the road and wait
      if(d<13&&me>26&&pl.stars>=2){c.block=time+5;c.h+=0;return[g.x,g.z,0,0,0,4]}if(me>16&&(D>30||d<me))return[g.x,g.z,0,0,0,99]}
    if(pl.car&&seen&&D<34){const s=c.job==='box'?1:(c.id%2?1:-1),k=c.job==='box'?(c.id%2?2.9:-2.9):0;
      // push the back corner round when level with it, otherwise sit alongside
      if(c.job==='chase'&&pl.stars>=2&&v>12&&D<13)return[pl.x-Math.cos(h)*pl.car.hl*.8-Math.sin(h)*s*.5,pl.z-Math.sin(h)*pl.car.hl*.8+Math.cos(h)*s*.5,pl.vx,pl.vz,1,99];
      if(c.job==='box')return[pl.x+Math.cos(h)*(pl.car.hl+2.5)-Math.sin(h)*k,pl.z+Math.sin(h)*(pl.car.hl+2.5)+Math.cos(h)*k,pl.vx,pl.vz,1,99]}
    return null}};
// officers on foot: when they lose you they go to where you were and look round the corners before giving up
{const c0=copPed;copPed=function(p,dt,D){const own=p.k==='guard'||p.k==='gang';if(own||flying()||pl.dead){c0(p,dt,D);return}
  if(p.k==='cop'&&!pl.stars&&!own){ // a drawn gun in front of an officer gets a warning first
    c0(p,dt,D);return}
  const hid=pl.stars>0&&pl.seen<=0&&D<70;if(hid){if(p.look===undefined||p.lk0!==Cops.lost){p.lk0=Cops.lost;p.look=time+rr(9,15);const a=rr(0,TAU),r=rr(3,17);p.sx=pl.lastX+Math.cos(a)*r;p.sz=pl.lastZ+Math.sin(a)*r}if(time<p.look){p.aim=undefined;p.mx=p.sx-p.x;p.mz=p.sz-p.z;const d=hyp(p.mx,p.mz);p.ms=d>2.2?3.6:0;if(d<=2.2){p.act='look_around';if(Math.random()<dt*.5){const a=rr(0,TAU),r=rr(4,15);p.sx=pl.lastX+Math.cos(a)*r;p.sz=pl.lastZ+Math.sin(a)*r}}else p.act=null;
      // he sees you only if nothing stands between you, and better by day
      if(D<lerp(30,17,night)*(1-.3*rainK)&&Math.random()<dt*3&&rayWalls(p.x,p.z,(pl.x-p.x)/D,(pl.z-p.z)/D,D,1.2)>=D-1){pl.seen=1.6;pl.lastX=pl.x;pl.lastZ=pl.z;pl.search=0;speak(p,'cop',true)}return}}
  else p.look=undefined;c0(p,dt,D)}}
// ---- people. What they do depends on what they see, what they remember and what the weather is like
const armed=()=>!pl.car&&!pl.dead&&!pl.swim&&(heroGun>.4||pl.firing);
const facing=(x,z)=>{const d=hyp(x-pl.x,z-pl.z)||1;return((x-pl.x)*Math.cos(pl.aim)+(z-pl.z)*Math.sin(pl.aim))/d};
Object.assign(LINES,{plead:['Please, no!','Take it, take it!','Do not shoot!'],help:['Are you hurt?','Somebody call a doctor!'],wet:['Oh, the rain!','My hair!'],know:['It is him again!','Not you!'],gawk:['Look at that!','Is anyone in there?'],drop:['Put the gun down!','Drop it, now!'],thank:['Thank you!','You are a good man.']});Object.assign(TALK,{plead:.8,help:.7,wet:.25,know:1,gawk:.4,drop:1,thank:1});
{const t0=thinkCiv;thinkCiv=function(p,dt,D){
  const gun=armed();
  // a gun pointed straight at someone: hands up, back away, then run when you look elsewhere
  if(gun&&D<11&&facing(p.x,p.z)>.93&&p.gang!==true){if(!p.up2){p.up2=time;speak(p,'plead',Math.random()<.6);if(!(Cops.gunT>time)){Cops.gunT=time+5;crime(.22)}}p.held=time+.5;p.act='cheer';p.h+=wrapA(Math.atan2(pl.z-p.z,pl.x-p.x)-p.h)*7*dt;p.x-=(pl.x-p.x)/(D||1)*.5*dt;p.z-=(pl.z-p.z)/(D||1)*.5*dt;p.knows=time+90;return true}
  if(p.up2&&!(p.held>time)){p.up2=0;p.act=null;p.flee=time+rr(4,7);p.fx=pl.x;p.fz=pl.z;return false}
  // they remember you
  if(p.knows>time&&D<13&&!(p.flee>time)){p.flee=time+rr(3,6);p.fx=pl.x;p.fz=pl.z;speak(p,'know');return false}
  if(p.wf&&p.wait>1e6)return t0(p,dt,D);
  // someone on the ground: the nearest two go to help, the rest look and stay back
  if((p.ck=(p.ck||rr(0,1))-dt)<0){p.ck=rr(.6,1.1);p.see=null;if(!p.gate&&!p.sit)for(const q of peds)if(q!==p&&q.down&&time-q.down>1.4&&time-q.down<26&&hyp(q.x-p.x,q.z-p.z)<20&&!gun){const n=peds.filter(o=>o.aid===q).length;if(p.aid===q||n<2){p.aid=q;p.see=null}else p.see={x:q.x,z:q.z,r:6.5};break}
    if(!p.see&&!p.aid)for(const b of burns)if(hyp(b.x-p.x,b.z-p.z)<26&&b.t>2){p.see={x:b.x,z:b.z,r:12,fire:1};break}}
  const go=(x,z,r)=>{const dx=x-p.x,dz=z-p.z,d=hyp(dx,dz);if(d>r+.6){p.act=null;p.tx=p.x+dx/d*2;p.tz=p.z+dz/d*2;p.wait=0;p.hurry=1;return false}if(d<r-1.5&&r>4){p.tx=p.x-dx/d*2;p.tz=p.z-dz/d*2;p.wait=0;p.hurry=1;return false}p.h+=wrapA(Math.atan2(dz,dx)-p.h)*5*dt;return true};
  if(p.aid){const q=p.aid;if(!q.down||q.gone||q.ride||time-q.down>26||!peds.includes(q)){p.aid=null;p.act=null;p.we=null;p.tx=undefined}else if(go(q.x,q.z,1.1)){p.act=p.act==='phone_call'||Math.random()<dt*.3?'phone_call':'pick_up';if(!p.hs){p.hs=1;speak(p,'help')}return true}else return false}
  if(p.see){if(go(p.see.x,p.see.z,p.see.r)){if(!p.gk){p.gk=1;speak(p,'gawk');p.gz=Math.random()<.5?'texting':'look_around'}p.act=p.gz;return true}return false}else p.gk=0;
  // rain: those without an umbrella hurry to a wall and wait there
  if(rainK>.45&&!p.um&&p.um!==undefined&&!p.home){if(!p.dry){p.dry=1;speak(p,'wet')}if(p.lee===undefined&&(p.lt=(p.lt||rr(0,2))-dt)<0){p.lt=3;let b=null,bd=15;near(p.x,p.z,15,o=>{if(!o.box||o.h<3.5||o.lo)return;const d=polyDist(o.poly,p.x,p.z);if(d>.3&&d<bd){bd=d;b=[p.x-_pd[0]*(d-.7),p.z-_pd[1]*(d-.7),Math.atan2(_pd[1],_pd[0])]}});if(b&&cover(b[0],b[1],0)<20)p.lee=b}if(p.lee){const d=hyp(p.lee[0]-p.x,p.lee[1]-p.z);if(d>.8){p.act=null;p.wait=0;p.tx=p.lee[0];p.tz=p.lee[1];p.hurry=1;p.lts=(p.lts||0)+dt;if(p.lts>9){p.lee=null}return false}p.h+=wrapA(p.lee[2]-p.h)*5*dt;p.act='look_around';return true}p.hurry=1}else if(p.dry){p.dry=0;p.lee=undefined;p.lts=0;p.act=null;p.we=null;p.tx=undefined}
  return t0(p,dt,D)}}
// drivers: a gun at the windscreen empties the car; sensible ones reverse away from trouble if they still can
{const d0=driveTraffic;driveTraffic=function(c,dt){if(c.role==='traffic'&&!c.vip&&armed()&&!c.d.busroof){const D=hyp(c.x-pl.x,c.z-pl.z);if(D<12&&facing(c.x,c.z)>.9){if(!(c.gunT>0))c.gunT=time;const brave=(c.id*7)%10<3;
      if(brave&&time-c.gunT<3.5){c.thr=c.v<1&&time-c.gunT<.4?0:-1;c.st=Math.sin(c.id)*.5;c.hb=false;return}
      c.thr=0;c.hb=true;if(c.v<2&&time-c.gunT>.7){const s=clearAt(...carPt(c,0,-(c.hw+.9)),.4)?-1:1,q=carPt(c,0,s*(c.hw+.9)),p=new Ped(q[0],q[1]);p.flee=time+9;p.fx=pl.x;p.fz=pl.z;p.knows=time+90;speak(p,'plead',true);c.role=null;c.route=null;c.thr=0;c.free=0;Snd.door(.6);crime(.4)}return}}c.gunT=0;d0(c,dt)}}
// ---- a patrol that sees you waving a gun about tells you once
function patrolWarn(dt){if(pl.stars||!armed()||flying())return Cops.warn=0;for(const c of cars){const D=hyp(c.x-pl.x,c.z-pl.z);if(c.role!=='police'||c.dead||D>26||rayWalls(c.x,c.z,(pl.x-c.x)/D,(pl.z-c.z)/D,D,1.5)<D-2.5)continue;Cops.warn=(Cops.warn||0)+dt;if(Cops.warn<dt*1.5)toast('Police: put the gun away');if(Cops.warn>2.6){Cops.warn=0;crime(1.6,true)}return}Cops.warn=Math.max(0,(Cops.warn||0)-dt)}
// ---------- things that happen in the street without being asked for ----------
const Street={cur:null,next:35,done:0,
  step(dt){const E=this.cur;if(state!=='play')return;if(E){E.t+=dt;const r=E.run(dt);if(r||E.t>E.max||pl.dead){E.end&&E.end(r===true);this.cur=null;this.next=rr(45,85)}return}
    if(job||pl.stars||flying()||pl.boat||pl.swim||cam.drop||(this.next-=dt)>0)return;this.next=12;const k=DUBAI&&wildAt(pl.x,pl.z)?'lift':rnd.pick(['snatch','lift','lift','pursuit']);const e=this[k]();if(e){e.t=0;this.cur=e}},
  mark(x,z,c){return[x,z,c||'#ffd23e']},
  // a bag is snatched: run the thief down
  snatch(){const s=DUBAI&&walkSpot(16,viewR*.9);if(!s)return null;const v=new Ped(s.x,s.z),t=new Ped(s.x+1.4,s.z,'civ');t.body='robber';v.keep=t.keep=true;t.fast=5.7;t.flee=time+1e9;t.fx=s.x;t.fz=s.z;v.act='cheer';v.wait=1e9;v.home=[s.x,s.z];speak(v,'Thief! My bag!',true);toast('A thief is running off with a bag');return{max:48,run(){this.marks=[Street.mark(t.x,t.z,'#ff4040')];if(!peds.includes(t))return true;const D=hyp(t.x-pl.x,t.z-pl.z);if(D<26){t.fx=pl.x;t.fz=pl.z}if(t.down||!pl.car&&D<1.7){if(!t.down){t.down=time;t.vx=Math.cos(pl.h)*3;t.vz=Math.sin(pl.h)*3;t.vy=2}pay(350);Snd.good();toast('Bag recovered');if(peds.includes(v))speak(v,'thank',true);pl.heat=Math.max(0,pl.heat-.8);return true}return D>140},end(){t.keep=v.keep=false;v.wait=0;v.home=null;if(!t.down){t.fast=0;t.flee=time+5}}}},
  // someone beside a dead car needs to be somewhere: drive well and they pay well
  lift(){const s=roadSpot(26,viewR+20,pl.x,pl.z);if(!s||s.y>.3||s.e&&(thruway(s.e)))return null;const e=s.e,o=e?onEdge(e,clamp(e.ta+(e.L-e.ta-e.tb)*s.t,e.ta+3,e.L-e.tb-3),(e.one?1:s.j)*(e.hw+1.2)):[s.x,s.z,0,s.h];if(cover(o[0],o[1],0)>40||!clearAt(o[0],o[1],.5))return null;const p=new Ped(o[0],o[1]);p.keep=true;p.home=[o[0],o[1]];p.hr=.4;p.wait=1e9;p.act='cheer';toast('Someone needs a lift');let st=0,G=null,hp=0,bad=0,T=0;
    return{max:240,run(dt){if(!st){this.marks=[Street.mark(p.x,p.z,'#5cf07a')];if(p.down||!peds.includes(p)||hyp(p.x-pl.x,p.z-pl.z)>260)return'gone';if(this.t>70)return'gone';if(pl.car&&pl.car.v<2.5&&hyp(p.x-pl.x,p.z-pl.z)<6.5&&!pl.stars){const g=streetSpot(380,900)||roadSpot(300,1200);if(!g)return'gone';G=g;st=1;peds.splice(peds.indexOf(p),1);p.gone=true;pl.way={x:g.x,z:g.z,u:1};gpsT=0;hp=pl.car.hp;T=0;this.c=pl.car;Snd.door(.8);toast('Take it easy and there is a tip in it')}return}
        T+=dt;this.marks=[Street.mark(G.x,G.z,'#5cf07a')];if(pl.car!==this.c||pl.car.dead)return'gone';if(pl.car.hp<hp-3){bad+=1;hp=pl.car.hp;if(bad<4)toast(['Careful!','Slow down, please!','I want to get out!'][bad-1])}if(pl.stars||bad>3){toast('Your passenger jumped out');const q=carPt(pl.car,0,2.2);const n=new Ped(q[0],q[1]);n.flee=time+8;n.fx=pl.x;n.fz=pl.z;return'gone'}if(hyp(G.x-pl.x,G.z-pl.z)<11&&pl.car.v<4){const f=Math.round((260+Math.max(0,240-T*2.2)-bad*110)/10)*10;pay(f);toast(bad?'Paid, without a tip':'Smooth ride. They left a tip');Snd.cash();const q=carPt(pl.car,0,2.4),n=new Ped(q[0],q[1]);speak(n,'thank',true);return true}},end(){if(!st){p.keep=false;p.wait=0;p.home=null}if(pl.way&&G&&pl.way.x===G.x)clearWay()}}},
  // the police are after someone else for once
  pursuit(){const s=roadSpot(viewR+6,viewR+50);if(!s||s.y>.3)return null;const c=new Car('sport',s.x,s.z,s.h,0x1c1c22);c.role='runner';c.hunt=true;c.vx=Math.cos(s.h)*16;c.vz=Math.sin(s.h)*16;let tx=pl.x,tz=pl.z,rt=0;c.ai=(c,dt)=>{if((rt-=dt)<0||hyp(tx-c.x,tz-c.z)<20){rt=9;const g=roadSpot(160,420,c.x,c.z);if(g){tx=g.x;tz=g.z;c.path=null}}chase(c,dt,tx,tz,0,0,1);if(c.v>27)c.thr=Math.min(c.thr,.1)};toast('A runaway car is coming through. Stop it for a reward');Snd.good();return{max:70,run(){this.marks=[Street.mark(c.x,c.z,'#ff4040')];c.siren=false;if(c.dead||c.gone){if(!c.gone||c.dead){pay(900);toast('Runaway stopped',true,'The city thanks you','good');return true}return'gone'}if(c.hp<c.max*.35&&c.v<3){c.role=null;c.thr=0;c.ai=null;pay(1100);toast('Runaway stopped',true,'And the car is in one piece','good');return true}return hyp(c.x-pl.x,c.z-pl.z)>330},end(){c.hunt=false;if(!c.dead&&!c.gone&&c.role){c.role=null;c.ai=null;c.lost=9}}}}};
function stepBrains(dt){if(job)for(const q of SIDES)if(q.m)q.m.visible=false;Cops.step(dt);patrolWarn(dt);Street.step(dt)}
