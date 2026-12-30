'use strict';
const $=s=>document.querySelector(s);
let renderer,camera,sun,hemi,scene3,post,job=null,state='load',quality=2;
// ---------- money, crime, life ----------
function anim(sel,cls='on'){const e=$(sel);e.classList.remove(cls);void e.offsetWidth;e.classList.add(cls);return e}
function toast(t,big,sub,tone){if(state==='pause')$('#setmsg').textContent=t;if(big){$('#big b').textContent=t;$('#big span').textContent=sub||'';$('#big').dataset.t=tone||'';anim('#big')}else{$('#toast').textContent=t;anim('#toast')}}
function card(sel,a,b){$(sel+' b').textContent=a;$(sel+' span').textContent=b||'';anim(sel)}
function pay(n){pl.cash=Math.max(0,pl.cash+n);if(n>0){const p=document.createElement('i');p.textContent='+$'+n.toLocaleString();$('#pops').append(p);setTimeout(()=>p.remove(),1400)}if(pl.cash>=pl.nextLife){pl.nextLife+=10000;if(pl.lives<5){pl.lives++;toast('Extra life');anim('#lives','pop');Snd.good()}}}
const HEAT=[0,1.5,4.2,8,13,20];
function crime(h,direct){if(state!=='play'||pl.dead)return;let seen=direct;if(!seen)for(const c of cars)if(c.role==='police'&&hyp(c.x-pl.x,c.z-pl.z)<60)seen=true;pl.heat=Math.min(25,pl.heat+h*(seen?1.15:.4));setStars()}
function setStars(){let s=0;while(s<5&&pl.heat>=HEAT[s+1])s++;if(s>pl.stars){const fresh=!pl.stars;pl.stars=s;pl.topStars=Math.max(pl.topStars,s);pl.lastX=pl.x;pl.lastZ=pl.z;pl.seen=2;pl.search=fresh?-9:0;toast(['','Police are looking for you','Police will ram you','Officers are shooting','Armoured units and a helicopter','Everything they have'][s])}}
function clearHeat(m){pl.heat=0;pl.stars=0;pl.seen=0;pl.bust=0;if(m)toast(m)}
function onWreck(c,role){if(role==='police'){crime(1.3,true);pay(300)}else if(role==='rival'){pay(500);pl.kills++}else{crime(.7);pay(50)}if(job&&job.targets){const i=job.targets.indexOf(c);if(i>=0)job.targets.splice(i,1)}}
function hurtPlayer(d,force){if(pl.dead||state!=='play'||!force&&pl.inv>0)return;if(pl.armor>0&&!force){const a=Math.min(pl.armor,d*.75);pl.armor-=a;d-=a}pl.hp-=d;pl.flash=1;if(pl.hp<=0)lose('Wrecked')}
function lose(why){if(pl.dead)return;pl.dead=time;pl.hp=0;pl.para=null;if(pl.plane){pl.plane.drop=pl.plane.air;pl.plane=null}if(pl.boat){pl.boat.thr=0;pl.boat=null}pl.swim=false;Phone.on&&Phone.open(false);Lock.on&&Lock.stop();pl.act=null;pl.busy=0;Stunt.reset();pl.lives--;pl.why=why;post.gray=1;slowmo(1.2);if(why==='Busted')pl.cash=Math.floor(pl.cash*.85);if(job)endJob(false);Snd.bad();toast(why,true,pl.lives>0?pl.lives+(pl.lives===1?' life left':' lives left'):'That was your last life','bad');pl.anim=null;hideDoor();if(pl.car){pl.car.role=null;pl.car.thr=0;pl.car.hb=true}}
function respawn(){if(pl.lives<=0){state='over';save();$('#final').textContent='$'+pl.cash.toLocaleString();$('#fbest').textContent='Best run $'+pl.best.toLocaleString();$('#over').hidden=false;return}
  clearHeat();heli.next=time+20;const t=roadSpot(60,190)||roadSpot(0,900)||roadSpot(0,5000),b=DUBAI?null:BLOCKS.filter(q=>q.kind!=='lagoon').reduce((a,q)=>!a||hyp(q.wx-t.x,q.wz-t.z)<hyp(a.wx-t.x,a.wz-t.z)?q:a,null),ws=DUBAI&&walkSpot(0,90,t.x,t.z),w=b?W(b.cx,b.z1-2.4):ws?[ws.x,ws.z]:[t.x,t.z],s={x:w[0],z:w[1]};
  pl.car=null;pl.boat=null;pl.swim=false;pl.y=.15;Object.assign(pl,{x:s.x,z:s.z,vx:0,vz:0,hp:100,armor:0,dead:0,inv:4,bust:0,nitro:100});for(const c of[...cars])if(c.role==='police'||c.hunt)c.remove();for(let i=peds.length-1;i>=0;i--)if(peds[i].k!=='civ')peds.splice(i,1);cam.x=pl.x;cam.z=pl.z;post.gray=0;loadAll(pl.x,pl.z,190);populate(true);skyDrop(MOBILE?150:190)}
function save(){Bank.store();pl.best=Math.max(pl.best,pl.cash);try{localStorage.setItem('lowsun.best',pl.best)}catch(e){}}
// ---------- player ----------
let doorMesh=null,doorOf=null;
function hideDoor(){if(doorMesh)doorMesh.removeFromParent();doorOf=null}
function setDoor(c,s,open){if(!doorMesh){doorMesh=new THREE.Group();const m=new THREE.Mesh(G.vdoor,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.3}));m.castShadow=true;doorMesh.add(m)}if(doorOf!==c){hideDoor();c.body.add(doorMesh);doorOf=c;doorMesh.children[0].material.color.setHex(c.hex)}doorMesh.position.set(c.hl*.2,.32,s*(c.hw+.02));doorMesh.rotation.y=s*open*1.2}
const carPt=(c,a,b)=>[c.x+Math.cos(c.h)*a-Math.sin(c.h)*b,c.z+Math.sin(c.h)*a+Math.cos(c.h)*b];
const CARN={sedan:'Marea',hatch:'Pico',suv:'Ridgeback',pickup:'Mule 250',sport:'Vento S',muscle:'Brawler',taxi:'City Cab',van:'Hauler',truck:'Boxer 8',bus:'Metro Line',police:'Patrol',swat:'Bulwark',ambulance:'Ambulance',rival:'Viper Crew'};
function enterCar(){if(pl.anim||Lock.on)return;if(pl.car){const c=pl.car;if(c.v>16){toast('Slow down to get out');return}let side=-1;for(const s of[-1,1]){const[x,z]=carPt(c,0,s*(c.hw+.8));let ok=true;near(x,z,.5,o=>{if(o.box&&polyDist(o.poly,x,z)<.35)ok=false});if(ok){side=s;break}}
    c.role=null;c.thr=c.st=0;c.boost=c.hb=c.siren=false;pl.car=null;pl.last=c;pl.h=c.h;pl.anim={k:'out',c,s:side,t:0,d:.95};[pl.x,pl.z]=carPt(c,0,side*.4);Snd.door(.8);return}
  let b=null,bd=4.6;for(const c of cars){if(c.dead)continue;const d=hyp(c.x-pl.x,c.z-pl.z)-c.hl*.5;if(d<bd&&c.y<1.5){bd=d;b=c}}if(!b||b.v>9)return;if(b.vip&&!b.open){Lock.start(b);return}
  // the driver's door is on the left: walk round the car to it, unless something blocks that side
  const dl=carPt(b,.1,-(b.hw+.7)),dr=carPt(b,.1,b.hw+.7),s=clearAt(dl[0],dl[1],.3)?-1:1,p=s<0?dl:dr,lz=-(pl.x-b.x)*Math.sin(b.h)+(pl.z-b.z)*Math.cos(b.h),lx=(pl.x-b.x)*Math.cos(b.h)+(pl.z-b.z)*Math.sin(b.h),path=[[pl.x,pl.z]];
  if(lz*s<b.hw*.6){const e=(lx>0?1:-1)*(b.hl+.7);if(Math.abs(lx)<b.hl+.5)path.push(carPt(b,e,Math.sign(lz||1)*(b.hw+.4)));path.push(carPt(b,e,s*(b.hw+.6)))}path.push(p);let len=0;for(let q=1;q<path.length;q++)len+=hyp(path[q][0]-path[q-1][0],path[q][1]-path[q-1][1]);const run=Math.min(1.25,len/7.6);pl.act=null;pl.anim={k:'in',c:b,s,t:0,run,len,path,d:run+1.05,was:b.role};
  if(b.role==='traffic'||b.role==='rival'||b.role==='police'){b.role=null;b.thr=0;b.hb=true}}
function finishEnter(a){const b=a.c;if(a.was==='police')crime(1.2,true);else if(!a.was&&b!==pl.last&&b.slot)crime(.12);
  if(b.slot){b.slot.car=null;b.slot.used=time+120;b.slot=null}b.role='player';b.route=null;b.hunt=false;b.hb=false;b.siren=b.type==='police'||b.type==='swat';b.thr=0;b.panic=0;pl.car=b;pl.inv=Math.max(pl.inv,.8);pl.mt=0;Snd.door(1);if(!a.was)Snd.play('ign',.4,1.15,.1);card('#ride',CARN[b.type]||b.type,pl.mount?'Roof gun mounted':MOBILE?'Tap the weapon for the roof gun':'V: roof gun');Stunt.reset()}
function stepAnim(dt){const a=pl.anim;if(!a)return false;const c=a.c;a.t+=dt;if(c.gone||c.dead||(a.k==='in'&&c.v>7)){pl.anim=null;hideDoor();return false}
  if(a.k==='in'){const p=carPt(c,.1,a.s*(c.hw+.7)),q=carPt(c,-.05,a.s*.36),t=a.t-a.run;if(t<0){let l=a.t/a.run*a.len,q=1;for(;q<a.path.length-1;q++){const d=hyp(a.path[q][0]-a.path[q-1][0],a.path[q][1]-a.path[q-1][1]);if(l<d)break;l-=d}const A=a.path[q-1],B=q===a.path.length-1?p:a.path[q],d=hyp(B[0]-A[0],B[1]-A[1])||1,k=Math.min(1,l/d);pl.x=lerp(A[0],B[0],k);pl.z=lerp(A[1],B[1],k);pl.h+=wrapA(Math.atan2(B[1]-A[1],B[0]-A[0])-pl.h)*.25;pl.vx=6;pl.vz=0}
    else{pl.vx=pl.vz=0;setDoor(c,a.s,t<.35?smooth(.02,.3,t):1-smooth(.8,1.02,t));if(t>.25&&!a.pull&&(a.was==='traffic'||a.was==='rival')){a.pull=1;const w=carPt(c,-1.2,a.s*(c.hw+1.5)),n=new Ped(w[0],w[1]);n.gang=a.was==='rival';if(n.gang)n.body='gang';n.down=time;n.vx=-Math.sin(c.h)*a.s*4;n.vz=Math.cos(c.h)*a.s*4;n.vy=2;n.fx=c.x;n.fz=c.z;crime(.55);Snd.burst(300,.15,.35,'lowpass')}const k=smooth(.3,.9,t);pl.x=lerp(p[0],q[0],k);pl.z=lerp(p[1],q[1],k);pl.h+=wrapA(c.h-pl.h)*.3;if(t>.85&&!a.rock){a.rock=1;c.rv+=a.s*.35}}
    if(a.t>=a.d){pl.anim=null;pl.sit=0;hideDoor();finishEnter(a)}}
  else{const k=smooth(.12,.72,a.t),p=carPt(c,0,a.s*lerp(.36,c.hw+.85,k));pl.x=p[0];pl.z=p[1];pl.vx=pl.vz=0;pl.h+=wrapA(c.h-pl.h)*.3;setDoor(c,a.s,a.t<.3?smooth(0,.22,a.t):1-smooth(.7,.93,a.t));if(a.t>=a.d){pl.anim=null;pl.sit=0;hideDoor();Snd.door(.9)}}
  return true}
const ray=new THREE.Vector3();
function aimPoint(){ray.set(mouse.x/innerWidth*2-1,1-mouse.y/innerHeight*2,.5).unproject(camera).sub(camera.position);let gy=camH,k=0;for(let i=0;i<4;i++){k=(1.2+gy-camera.position.y)/ray.y;gy=hAt(camera.position.x+ray.x*k,camera.position.z+ray.z*k)}return[camera.position.x+ray.x*k,camera.position.z+ray.z*k]}
function nearestFoe(r){let b=null,d=r;for(const c of cars)if(c.role==='police'&&pl.stars||c.role==='rival'){const q=hyp(c.x-pl.x,c.z-pl.z);if(q<d){d=q;b=c}}for(const p of peds)if(p.k!=='civ'&&(p.mad||p.k==='cop'||p.k==='swat')&&!p.down){const q=hyp(p.x-pl.x,p.z-pl.z);if(q<d){d=q;b=p}}return b}
// A continuous brake press stops the car. Re-engage below centre at rest to reverse.
function drivePedal(c){
  const v=c.vx*Math.cos(c.h)+c.vz*Math.sin(c.h);
  if(touch.pedal<0&&touch.braking&&v<=.35)return 0;
  return touch.nitro&&touch.pedal>=0?1:touch.pedal;
}
function controls(dt){if(cam.drop||Lift.on)return;if(pl.plane){flyControls(dt);return}if(pl.para){paraControls(dt);return}
  let mx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+pad.mx+touch.mx,my=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+pad.my+touch.my;const ml=hyp(mx,my);if(ml>1){mx/=ml;my/=ml}
  if(cam.drop)return;if(Lock.on){Lock.step(dt);pl.vx=pl.vz=0;return}if(pl.anim){stepAnim(dt);turretFor(pl.car,pl.aim,dt);return}if((pressed.KeyE||pressed.KeyF)&&!pl.boat&&!(!pl.car&&(boardPlane()||boardBoat()))&&!pl.swim)Life.use()||enterCar();
  if(pressed.KeyZ){switchLead();return}if(pressed.KeyG&&!pl.car){Taxi.go();return}
  if(pressed.KeyV&&pl.car){pl.mount=!pl.mount;pl.rl=0;toast(pl.mount?'Roof gun mounted':'Roof gun folded away');Snd.servo(pl.mount)}
  if(pl.car&&pl.mount){if(pressed.KeyQ)pl.carW=(pl.carW+1)%2;for(let i=0;i<2;i++)if(pressed['Digit'+(i+1)])pl.carW=i}else{for(let i=0;i<5;i++)if(pressed['Digit'+(i+1)]&&pl.ammo[WPN[i]]>0){pl.w=i;pl.rl=0}if(pressed.KeyQ){for(let k=1;k<=5;k++){const w=(pl.w+k)%5;if(pl.ammo[WPN[w]]>0){pl.w=w;pl.rl=0;break}}}}
  let ang,fireNow=mouse.down||touch.fire||pad.fire||keys.ControlLeft;if(touch.aim!==null&&touch.fire)ang=touch.aim+cam.ang;else if(pad.on&&hyp(pad.ax,pad.ay)>.3)ang=Math.atan2(pad.ay,pad.ax)+cam.ang;else if(touch.on||!mouse.used){const f=nearestFoe(50);ang=f?Math.atan2(f.z+(f.vz||0)*.1-pl.z,f.x+(f.vx||0)*.1-pl.x):(pl.car?pl.car.h:pl.h)}else{const[ax,az]=aimPoint();ang=Math.atan2(az-pl.z,ax-pl.x)}pl.aim=ang;pl.firing=fireNow;
  if(pl.car){const c=pl.car;let thr=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)+pad.thr-pad.brk,st=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+pad.mx;
    if(touch.on){
      thr+=drivePedal(c);
      const x=clamp((Math.abs(touch.mx)-.07)/.93);
      st+=Math.sign(touch.mx)*x*(.5+.5*x);
    }
    c.thr=clamp(thr,-1,1);c.st=clamp(st,-1,1);c.hb=!!(keys.Space||pad.hb||touch.hb||(touch.braking&&touch.pedal<0&&c.v<.35));c.boost=!!((keys.ShiftLeft||keys.ShiftRight||pad.nitro||touch.nitro)&&pl.nitro>0&&thr>0);if(c.boost){pl.nitro-=22*dt;const b=c.hl+.2;for(const s of[.45,-.45])FX.emit(c.x-Math.cos(c.h)*b-Math.sin(c.h)*s,.5,c.z-Math.sin(c.h)*b+Math.cos(c.h)*s,c.vx*.7-Math.cos(c.h)*8,0,c.vz*.7-Math.sin(c.h)*8,.13,1,.3,1.2,3,12,1,1);shake=Math.max(shake,.12)}else pl.nitro=Math.min(100,pl.nitro+(c.skid>.3?9:2.2)*dt);
    if(pressed.KeyX)dropMine();if(pressed.KeyG)Snd.horn(1);
    pl.x=c.x;pl.z=c.z;pl.y=c.y;pl.vx=c.vx;pl.vz=c.vz;if(c.sunk&&time-c.sunk>.9){c.role=null;c.thr=0;pl.car=null;pl.mount=false;hideDoor();pl.x=c.x-Math.sin(c.h)*(c.hw+.7);pl.z=c.z+Math.cos(c.h)*(c.hw+.7);startSwim();toast('The car is gone. Swim!')}}
  else if(pl.boat){boatControls(dt,mx,my);if(!pl.boat)return}
  else{const run=keys.ShiftLeft||keys.ShiftRight||ml>.95&&(pad.on||touch.on),sp=run?7.4:4.3,ca=Math.cos(cam.ang),sa=Math.sin(cam.ang);const wx=mx*ca-my*sa,wz=mx*sa+my*ca;if(Life.rest(dt,ml)){turretFor(null,0,dt);return}if(pl.swim){swimStep(dt,wx,wz,ml,run);pl.cool=Math.max(pl.cool,.3);turretFor(null,0,dt);return}if(pressed.Space&&ml>.1&&!(pl.roll>0)){pl.roll=.56;pl.rx=wx/hyp(wx,wz)*8.8;pl.rz=wz/hyp(wx,wz)*8.8}
    if(pl.roll>0){pl.roll-=dt;pl.vx=pl.rx;pl.vz=pl.rz}else{pl.vx=damp(pl.vx,wx*sp,12,dt);pl.vz=damp(pl.vz,wz*sp,12,dt)}if(pl.busy>0){pl.busy-=dt;pl.vx=pl.vz=0}pl.x+=pl.vx*dt;pl.z+=pl.vz*dt;const s=hyp(pl.vx,pl.vz);pl.walk+=s*dt*2.4;pl.h+=wrapA((fireNow||s<.5&&mouse.used&&!touch.on?ang:Math.atan2(pl.vz,pl.vx))-pl.h)*Math.min(1,14*dt);pushOut(pl,.32);pl.y=damp(pl.y,ground(pl.x,pl.z,pl.y).y,18,dt);if(pl.y<WATER-.35)startSwim();
    if(pl.roll>0);else carPush(pl,.36,(c,v,nx,nz)=>{hurtPlayer(v*3.4);pl.vx=c.vx*.9+nx*4;pl.vz=c.vz*.9+nz*4;pl.x+=nx*.5;pl.z+=nz*.5;pl.roll=.4;pl.rx=pl.vx;pl.rz=pl.vz;shake=.5;return true})}
  // guns: magazines and reloads on foot, a roof gun that overheats in the car
  pl.cool-=dt;const W=curGun(),D=WD[W],c=pl.car;pl.gunHeat=Math.max(0,pl.gunHeat-dt*(pl.hot?.42:.3));if(pl.hot&&pl.gunHeat<.12)pl.hot=false;
  if(W!=='cargun'){if(pl.rl>0){pl.rl-=dt;if(pl.rl<=0)pl.mag[W]=Math.min(D.mag,pl.ammo[W])}else if(pl.ammo[W]>0&&(pl.mag[W]<=0||pressed.KeyR&&pl.mag[W]<D.mag&&!c)){pl.rl=D.rl;Snd.reload()}}
  if(fireNow&&pl.cool<=0){if(W==='cargun'?!pl.hot&&pl.mt>.95:c&&pl.mount&&pl.mt<.95?false:pl.ammo[W]>0&&pl.mag[W]>0&&!(pl.rl>0)){pl.cool=D.rate;const o=c?(W==='cargun'?1.5:Math.min(c.hw+.2,1.4)):.85;let sx=pl.x,sz=pl.z;
      if(W==='cargun'){pl.gunHeat+=.021;if(pl.gunHeat>=1){pl.hot=true;toast('Roof gun overheated')}pl.brl=(pl.brl||0)+1;const k=pl.brl%2?.12:-.12;sx-=Math.sin(ang)*k;sz+=Math.cos(ang)*k}else{pl.ammo[W]--;pl.mag[W]--}
      shoot(W,sx+Math.cos(ang)*o,sz+Math.sin(ang)*o,ang,'player',c);shake=Math.max(shake,D.kick*2);pl.kick=1;if(MOBILE)buzz(8);if(c){const j=(W==='rocket'?260:9)/c.m*10;c.vx-=Math.cos(ang)*j*.1;c.vz-=Math.sin(ang)*j*.1}if(!(pl.ammo[W]>0)){if(c&&pl.mount)pl.carW=0;else pl.w=0}}else if(pl.cool<-.25&&!(pl.rl>0)&&!(c&&pl.mount&&pl.mt<.95)){pl.cool=.2;Snd.dry();if(!(pl.ammo[W]>0)){pl.carW=0;pl.w=0}}}
  pl.kick=Math.max(0,(pl.kick||0)-dt*9);turretFor(c,ang,dt)
}
const curGun=()=>pl.car&&pl.mount?['cargun','rocket'][pl.carW]:WPN[pl.w];
// the gun rises out of the roof, unfolds and spins up; folding runs it backwards
let turret;function turretFor(c,ang,dt){if(!turret){turret=new THREE.Mesh(G.turret,M.metal);turret.castShadow=turret.receiveShadow=true}if(!c){turret.removeFromParent();return}if(turret.parent!==c.body){c.body.add(turret);const d=c.d.cab,h=c.hl;turret.position.set((d[1]+d[2])/2*h-.15,0,0)}const m=pl.mt=clamp((pl.mt||0)+(pl.mount?dt:-dt)*1.7);turret.visible=m>.01;const up=smooth(0,.55,m),op=smooth(.35,1,m),bk=1+Math.sin(op*PI)*.14;turret.position.y=c.geo.H+.07-(1-up)*.62;turret.scale.set(lerp(.32,1,op)*bk,lerp(.6,1,up),lerp(.5,1,op)*bk);pl.ta=(pl.ta??ang)+wrapA(ang-(pl.ta??ang))*Math.min(1,16*dt);turret.rotation.y=-(pl.ta-c.h)+(1-op)*5;turret.rotation.z=-(pl.kick||0)*.05}
function police(dt){pl.inv-=dt;if(flying()&&pl.y>25&&pl.stars)pl.seen=Math.min(pl.seen,0);if(!pl.stars){pl.heat=Math.max(0,pl.heat-dt*.07);return}if(pl.stars<5&&pl.seen<=0)pl.heat=Math.max(HEAT[pl.stars],pl.heat-dt*.1);let see=false;for(const c of cars)if(c.role==='police'&&c.see&&!c.dead)see=true;for(const p of peds)if((p.k==='cop'||p.k==='swat'||p.k==='guard'&&p.mad)&&!p.down&&hyp(p.x-pl.x,p.z-pl.z)<40)see=true;if(heli.on&&!heli.down&&hyp(heli.x-pl.x,heli.z-pl.z)<40)see=true;
  if(see){pl.seen=1.6;pl.lastX=pl.x;pl.lastZ=pl.z;pl.search=0}else{pl.seen-=dt;if(pl.seen<=0){pl.search+=dt;if(pl.search>COP.hide[pl.stars]){const s=pl.stars;clearHeat('You lost them');pay(s*200);Snd.good()}}}
  pl.bust=Math.max(0,pl.bust-dt*.55);if(pl.bust>1.5){pl.bust=0;lose('Busted')}}
// ---------- pickups & spots ----------
const picks=[];const PK={health:[0xe83a3a,'Health'],armor:[0x3a8ae8,'Armour'],smg:[0xf0b030,'SMG ammo'],shotgun:[0xe07a2a,'Shotgun shells'],rifle:[0x9ac04a,'Rifle rounds'],rocket:[0xb04ae0,'Rockets'],mines:[0xe04a7a,'Mines'],nitro:[0x30d0e0,'Nitro'],fix:[0x40d060,'Car repair']};
const PKK=['health','armor','smg','rifle','rifle','shotgun','rocket','mines','nitro','fix','health','smg','fix'],_pm={};let _pb1,_pl1;
function addPick(c,x,z,k){if(!_pb1){_pb1=new THREE.BoxGeometry(.9,.9,.9);_pl1=new THREE.PlaneGeometry(1,1).rotateX(-PI/2)}const q=new THREE.Color(PK[k][0]);const M2=_pm[k]||(_pm[k]=[new THREE.MeshStandardMaterial({color:q,emissive:q,emissiveIntensity:1.6,roughness:.3}),new THREE.MeshBasicMaterial({map:T.glow,color:q.clone().multiplyScalar(1.3),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})]);const g=new THREE.Group(),m=new THREE.Mesh(_pb1,M2[0]),h=new THREE.Mesh(_pl1,M2[1]);m.castShadow=true;h.scale.setScalar(5);h.position.y=.1;h.renderOrder=3;g.add(m,h);g.position.set(x,ground(x,z).y,z);scene.add(g);const p={x,z,k,g,m,t:0};picks.push(p);c.onDrop.push(()=>{scene.remove(g);const i=picks.indexOf(p);if(i>=0)picks.splice(i,1)})}
onCell=c=>{c.onDrop=[];const r=RNG((hash(c.i,c.j,70)*4e9)>>>0);for(const[w]of c.picks)addPick(c,w[0],w[1],r.pick(PKK));if(!DUBAI&&hasV(c.i,c.j)&&r.chance(.45)){const V=VX(c.i),w=W(V.p+(V.b?r.pick([-1,1])*7.75:1.95),lerp(HZ(c.j).p,HZ(c.j+1).p,r.r(.3,.7)));addPick(c,w[0],w[1],r.pick(['nitro','fix','fix','rocket','mines','smg','armor']))}
  for(const p of c.spray){const h=ringMesh([.1,1.5,1.1],4.2);h.position.set(p[0],.3,p[1]);c.onDrop.push(()=>scene.remove(h))}};
const sprays=function*(){for(const c of CELLS.values())if(c.ready)yield*c.spray};
function stepPicks(dt){for(const p of picks){const on=p.t<=0;p.t-=dt;p.g.visible=on&&state!=='menu'&&hyp(p.x-cam.x,p.z-cam.z)<viewR+10;if(!on||!p.g.visible)continue;p.m.rotation.y=time*1.6+p.x;p.m.rotation.x=.6;p.m.position.y=1+Math.sin(time*2.4+p.z)*.15;if(pl.dead||hyp(p.x-pl.x,p.z-pl.z)>(pl.car?2.7:1.3))continue;const k=p.k;if(k==='health'){if(pl.hp>=100)continue;pl.hp=100}else if(k==='armor'){if(pl.armor>=100)continue;pl.armor=100}else if(k==='smg'){pl.ammo.smg+=90;if(pl.w===0)pl.w=1}else if(k==='shotgun')pl.ammo.shotgun+=16;else if(k==='rifle')pl.ammo.rifle+=60;else if(k==='rocket')pl.ammo.rocket+=3;else if(k==='mines')pl.mines+=3;else if(k==='nitro')pl.nitro=100;else if(k==='fix'){if(!pl.car||pl.car.hp>=pl.car.max&&!pl.car.burning)continue;fixCar(pl.car)}p.t=75;toast(PK[k][1]);Snd.cash()}
  if(pl.car&&pl.car.v<4)for(const s of sprays())if(hyp(s[0]-pl.x,s[1]-pl.z)<5&&!(pl.sprayT>time)&&(pl.stars||pl.car.hp<pl.car.max)){if(pl.stars&&pl.seen>0){toast('Lose the police before you respray');pl.sprayT=time+4;break}if(pl.cash<200){toast('A respray costs $200');pl.sprayT=time+4;break}pay(-200);respray(pl.car);clearHeat('Fresh paint. Nobody is looking for this car');pl.sprayT=time+6;Snd.burst(5000,1,.3,'highpass',1,3000);break}}
function fixCar(c){c.hp=c.max;c.burning=0;c.lost_={};c.flip=0;for(const e of c.extra)c.body.remove(e);c.extra=[];if(c.mesh.geometry!==c.geo.body){c.mesh.geometry.dispose();c.mesh.geometry=c.geo.body}}
function respray(c){fixCar(c);if(CARS[c.type].cols.length>1){c.hex=rnd.pick(CARS[c.type].cols.filter(h=>h!==c.hex));c.geo=carGeo(c.type,c.hex);c.mesh.geometry=c.geo.body}for(let i=0;i<30;i++){const k=C(c.hex);FX.emit(c.x+rr(-2,2),1,c.z+rr(-2,2),rr(-2,2),2,rr(-2,2),1,1,3,k[0],k[1],k[2],.5)}}
// ---------- jobs ----------
const JOBS=[{k:'boost',n:'Car theft',d:'Pick the lock, dodge the owners, deliver the car to the chop shop'},{k:'rob',n:'Gold heist',d:'Smash the cases, grab what you can, lose the police'},{k:'race',n:'Street race',d:'Hit every checkpoint before the clock runs out'},{k:'war',n:'Car fight',d:'Wreck the rival crew before they wreck you'},{k:'haul',n:'Fragile delivery',d:'Get the van there in one piece'},{k:'heat',n:'Getaway',d:'Shake off the police'}];
const offers=[];let mkMat;
function ringMesh(c,r){const g=new THREE.RingGeometry(r*.8,r,40).rotateX(-PI/2),m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:new THREE.Color(...c),transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));m.renderOrder=4;m.position.y=.3;const w=new THREE.Mesh(new THREE.CylinderGeometry(r,r,5,40,1,true),new THREE.MeshBasicMaterial({color:new THREE.Color(...c).multiplyScalar(.22),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));w.position.y=2.5;w.renderOrder=4;m.add(w);scene.add(m);return m}
function initJobs(){for(let i=0;i<10;i++){const n=i%6,o={j:JOBS[n],m:ringMesh([[2.6,.5,2.4],[2.8,1.7,.3],[.2,2.4,.5],[3,.5,.2],[.3,1.4,3],[3,1.2,.2]][n],4)};offers.push(o);placeOffer(o,i)}}
function placeOffer(o){let s;for(let k=0;k<40;k++){s=roadSpot(70,620,pl.x,pl.z);if(s&&offers.every(q=>q===o||!q.x||hyp(q.x-s.x,q.z-s.z)>150))break}s=s||roadSpot(0,3000)||roadSpot(0,3000,0,300);o.x=s.x;o.z=s.z;o.m.position.x=s.x;o.m.position.z=s.z;o.m.visible=true}
function startJob(o){const k=o.j.k;job={o,k,t:0,n:o.j.n};offers.forEach(q=>q.m.visible=false);if(sMark)sMark.visible=false;toast(o.j.n,true,o.j.d);Snd.good();const here=nearestNode(pl.x,pl.z);if(DUBAI&&(k==='race'||k==='haul'))dubaiRun(k);else
  if(k==='race'||k==='haul'){const pts=[];let[i,j]=here,d=rnd.i(0,3),len=0;const n=k==='race'?9:6;let px=pl.x,pz=pl.z;for(let q=0;q<n;q++){const op=[0,1,2,3].filter(e=>e!==(d+2)%4&&armOK(i,j,e)&&!pts.some(p=>p.i===i+DIRS[e][0]&&p.j===j+DIRS[e][1]));d=op.length?rnd.pick(op):[0,1,2,3].find(e=>armOK(i,j,e));i+=DIRS[d][0];j+=DIRS[d][1];const[x,z]=nodeW([i,j]);len+=hyp(x-px,z-pz);px=x;pz=z;pts.push({x,z,i,j})}job.pts=k==='race'?pts:[pts[pts.length-1]];if(k==='haul')len=Math.abs(pts[n-1].x-pl.x)+Math.abs(pts[n-1].z-pl.z);job.left=k==='race'?len/9.4+16:len/8.5+22;job.m=ringMesh([.3,2.6,.6],k==='race'?9:6);nextPt();
    if(k==='haul'&&pl.car){const c=pl.car,v=new Car('van',c.x,c.z,c.h,0x3b6e8f);v.vx=c.vx*.3;v.vz=c.vz*.3;c.role=null;c.remove();v.role='player';pl.car=v}if(k==='haul')job.hp0=pl.car.hp}
  if(k==='boost'||k==='rob')startTheft();
  if(k==='war'){job.targets=[];job.waves=4;for(let q=0;q<job.waves;q++){const s=roadSpot(50,130);if(!s)continue;const c=new Car('rival',s.x,s.z,s.h);c.role='rival';c.hunt=true;job.targets.push(c)}pl.ammo.smg+=120;pl.w=1;pl.car&&(pl.car.hp=Math.max(pl.car.hp,pl.car.max))}
  if(k==='heat'){pl.heat=HEAT[3]+.4;setStars();job.left=150}}
function nextPt(){if(!job.pts.length)return;job.m.position.x=job.pts[0].x;job.m.position.z=job.pts[0].z}
function endJob(ok){if(!job)return;if(job.as&&ok){const J=job;if(J.m){scene.remove(J.m);J.m=null}endTheft(J,ok);J.r2=J.as==='boost'?J.pay:J.loot;pay(J.r2);J.as=null;J.goal=null;J.done1=true;Snd.good();return}const J=job;job=null;if(J.apex)Apex.finish(J,ok);if(J.k==='story')cleanStory(J);if(J.m)scene.remove(J.m);endTheft(J,ok);for(const c of cars)if(c.hunt)c.hunt=false;offers.forEach(o=>{o.m.visible=true;placeOffer(o)});storyMark();Adapt.bump(ok?.05:-.09);if(ok){const r={race:1200+Math.round((J.left||0)*30),war:1500,haul:900+Math.round((J.left||0)*20),heat:1400,boost:J.pay||0,rob:J.loot||0,story:J.r||0}[J.k];pl.done=(pl.done||0)+1;toast('Job done',true,J.n+'   +$'+r.toLocaleString(),'good');pay(r);Snd.good();save()}else if(!pl.dead){toast('Failed',true,J.why||J.n,'bad');Snd.bad()}}
function stepJobs(dt){if(job&&job.k==='story'&&!job.as){if(job.m)job.m.rotation.y=time;return}for(const m of[job&&job.m,...offers.map(o=>o.m)])if(m){const k=clamp((hyp(m.position.x-pl.x,m.position.z-pl.z)-5)/16,.12,1)*clamp((cam.y-8)/60,.35,1);m.material.opacity=.9*k;m.children[0].material.opacity=k}if(!job){for(const o of offers){o.m.rotation.y=time;if(hyp(o.x-pl.x,o.z-pl.z)>800)placeOffer(o);if(!pl.dead&&!pl.anim&&!cam.drop&&!pl.plane&&!pl.para&&hyp(o.x-pl.x,o.z-pl.z)<4.6&&!pl.stars&&(pl.car||o.j.k==='boost'||o.j.k==='rob'||o.j.k==='heat')){startJob(o);break}}return}const J=job;if(J.m)J.m.rotation.y=time;if(J.left!==undefined){J.left-=dt;if(J.left<=0){J.why=J.k==='heat'?'They still have you':'Out of time';return endJob(false)}}
  if(J.apex)return Apex.step(dt);
  if(J.pts){if(J.k==='haul'){if(!pl.car){J.away=(J.away||0)+dt;if(J.away>12)return endJob(false)}else J.away=0;if(pl.car&&pl.car.hp<25){J.why='The cargo is ruined';return endJob(false)}}if(J.pts.length&&pl.car&&hyp(J.pts[0].x-pl.x,J.pts[0].z-pl.z)<(J.k==='race'?13:8)){J.pts.shift();Snd.cash();if(!J.pts.length)return endJob(true);nextPt()}}
  if(J.k==='war'){J.targets=J.targets.filter(c=>!c.dead&&!c.gone);if(!J.targets.length)return endJob(true)}if(J.k==='heat'&&!pl.stars)return endJob(true)}
// ---------- menu: the hero beside his car, close up ----------
let menuCar=null;
const homeSpot=()=>{if(DUBAI)return dubaiHome();const L=VX(0),gv=lerp(HZ(-1).p,HZ(0).p,.5);return{w:W(L.p+L.h+1.4,gv),c:W(L.p+L.h-1.35,gv-2),h:TH(L.p+L.h-1.35,gv-2,-PI/2)}};
function clearNear(x,z,r,keep){for(const q of[...cars])if(q!==keep&&hyp(q.x-x,q.z-z)<r&&q.role!=='traffic'){if(q.slot)q.slot.used=time+1e4;q.remove()}}
function menuScene(){const s=homeSpot();pl.x=s.w[0];pl.z=s.w[1];pl.y=.15;pl.car=null;clearNear(s.c[0],s.c[1],24);menuCar=new Car('sport',s.c[0],s.c[1],s.h,0xf0541e);menuCar.steer=.32;pl.last=menuCar;const p=carPt(menuCar,.9,-(menuCar.hw+.75));pl.x=p[0];pl.z=p[1];pl.y=0;pl.h=s.h-PI/2+.25}
function menuCam(dt){U.sq.value.set(1e6,2e6,150,260);skyLook(false);const c=menuCar,wide=innerWidth>innerHeight,a=pl.h+.3+Math.sin(time*.11)*.2,D=wide?6.6:9,ty=1.05,H=4.3+Math.sin(time*.17)*.35,sx=Math.sin(a),cx=Math.cos(a),off=wide?(innerHeight<480?3:2.35):0;cam.x=pl.x;cam.z=pl.z;cam.y=60;cam.ang=0;viewR=46;
  const ox=pl.x*.62+c.x*.38,oz=pl.z*.62+c.z*.38;camera.near=.6;camera.far=500;camera.fov=32;camera.updateProjectionMatrix();camera.up.set(0,1,0);camera.position.set(ox+cx*D+sx*off*-1,H,oz+sx*D+cx*off);camera.lookAt(ox-sx*off,ty+(wide?0:-1.1),oz+cx*off);camera.updateMatrixWorld();cam.zb=0;post.f.uniforms.zb.value=0;shadowBox(16)}
function playCam(){if(camera.near===8)return;camera.near=8;camera.far=900;camera.fov=38;camera.updateProjectionMatrix()}
// ---------- stunts: chain drifts, close passes, jumps and wreckage for money ----------
const Stunt={pts:0,mul:0,t:0,name:'',kinds:new Set(),d:0,air:0,
  add(n,p,k){if(state!=='play'||!pl.car||pl.dead)return;if(!this.kinds.has(k)){this.kinds.add(k);this.mul=Math.min(8,this.mul+1)}else if(k!=='d')this.mul=Math.min(8,this.mul+.25);this.pts+=p;this.t=2.4;this.name=n;this.pop=time},
  lose(){Apex.crash();if(this.pts>60){toast('Stunt lost')}this.reset()},
  reset(){this.pts=0;this.mul=0;this.t=0;this.kinds.clear();this.name=''},
  bank(){const v=Math.round(this.pts*Math.max(1,Math.floor(this.mul))/5)*5;if(v>=50){pay(v);pl.nitro=Math.min(100,pl.nitro+v*.05);if(v>pl.bestStunt)pl.bestStunt=v;if(v>=600)toast(v>2500?'Unreal driving':v>1300?'Wild driving':'Clean driving',true,'+$'+v.toLocaleString(),'good')}this.reset()},
  step(dt){const c=pl.car;if(!c||pl.dead){if(this.pts)this.bank();return}if(c.pop>0)for(const s of[.4,-.4]){const b=c.hl+.12;FX.emit(c.x-Math.cos(c.h)*b-Math.sin(c.h)*s,.4,c.z-Math.sin(c.h)*b+Math.cos(c.h)*s,c.vx*.8-Math.cos(c.h)*5,.4,c.vz*.8-Math.sin(c.h)*5,.09,.45,.15,9,3.4,.7,1,1)}
    const v=c.v,b=Math.abs(c.beta);if(!c.air&&!c.flip&&v>7&&b>.26&&b<1.9){this.d+=dt;if(this.d>.35)this.add('Drift',v*b*dt*9,'d')}else this.d=0;
    if(c.air){this.air+=dt}else{if(this.air>.45)this.add('Air',Math.round(this.air*220),'a');this.air=0}
    if(v>12)for(const o of cars){if(o===c||o.dead||o.slot&&v<20)continue;const dx=o.x-c.x,dz=o.z-c.z,d=hyp(dx,dz);if(d<c.hw+o.hw+1.5&&hyp(o.vx-c.vx,o.vz-c.vz)>11){o.nm=o.nm||{};if(!(o.nmT>time)&&!(time-(pl.hitT||-9)<.6)){o.nmT=time+3;this.add('Close pass',90,'n');Snd.burst(700,.25,.35,'bandpass',1,300)}}}
    if(v>44&&!(this.top>time)){this.top=time+6;this.add('Top speed',150,'v')}
    if(this.pts){this.t-=dt;if(this.t<=0)this.bank()}}};
// ---------- lock picking: stop the needle inside the lit arc, three times ----------
const Lock={on:false,start(c){Object.assign(this,{on:true,c,pin:0,bad:0,a:0,v:3.2,w:.95,wait:.25,mv:0});this.next();pl.h=Math.atan2(c.z-pl.z,c.x-pl.x);$('#lock').hidden=false;anim('#lock');this.draw()},
  next(){this.g=rr(.6,TAU-.6)},stop(){this.on=false;$('#lock').hidden=true},
  step(dt){const c=this.c;if(c.gone||c.dead||hyp(c.x-pl.x,c.z-pl.z)>7){this.stop();return}this.a=(this.a+this.v*dt)%TAU;this.wait-=dt;const go=pressed.KeyE||pressed.KeyF||pressed.Space||mouse.down&&!this.md||touch.fire&&!this.tf;this.md=mouse.down;this.tf=touch.fire;
    const mx=(keys.KeyD||keys.KeyA||keys.KeyW||keys.KeyS||hyp(touch.mx,touch.my)>.7||hyp(pad.mx,pad.my)>.7);this.mv=mx?this.mv+dt:0;if(this.mv>.45){this.stop();return}
    if(go&&this.wait<=0){this.wait=.18;const e=Math.abs(wrapA(this.a-this.g));if(e<this.w/2+.07){this.pin++;Snd.pin(true);buzz(12);anim('#lock','ok');if(this.pin>=3){this.stop();c.open=true;if(this.bad<2)toast('Lock open, nobody noticed');enterCar();return}this.w*=.78;this.v=-Math.sign(this.v)*(Math.abs(this.v)+.75);this.next()}else{this.bad++;Snd.pin(false);buzz(40);anim('#lock','no');if(this.bad===2)raiseAlarm(c)}}
    this.draw()},
  draw(){const p=(a,r)=>[100+Math.sin(a)*r,100-Math.cos(a)*r],a0=p(this.g-this.w/2,76),a1=p(this.g+this.w/2,76);$('#larc').setAttribute('d',`M${a0}A76 76 0 0 1 ${a1}`);$('#lneed').setAttribute('transform',`rotate(${this.a*180/PI} 100 100)`);for(let i=0;i<3;i++)$('#lp'+i).setAttribute('class',i<this.pin?'pin on':'pin');$('#lmsg').textContent=this.bad>=2?'Alarm is ringing':this.bad?'One more slip sets off the alarm':'Stop the needle in the light'}};
function raiseAlarm(c){if(c)c.alarm=time+14;crime(1,true);toast('Car alarm! Owners are coming');for(const p of peds)if(p.k==='gang'||p.k==='guard')p.mad=true}
// ---------- theft: steal a marked car, or empty the gold market ----------
const clearAt=(x,z,r)=>{let ok=true;near(x,z,r,q=>{if(q.box?polyDist(q.poly,x,z)<r:hyp(q.x-x,q.z-z)<r+q.r)ok=false});return ok};
function startTheft(){const J=job;J.st=0;const s=roadSpot(140,300)||roadSpot(60,500);J.pos=J.goal={x:s.x,z:s.z};J.loot=0;J.pay=0;if(J.k==='boost'){J.type=rnd.pick(['sport','muscle','sport','suv']);J.hex=rnd.pick([0xd8b04a,0x5a2ad0,0x101418,0xe8e4dc,0x0a6a5a]);J.obj='Find the '+CARN[J.type]}else J.obj='Go to the gold market';J.m=ringMesh([2.6,.5,2.4],5);J.m.position.x=s.x;J.m.position.z=s.z}
function setGoal(J,x,z,r=5){J.goal={x,z};if(!J.m)J.m=ringMesh([2.6,.5,2.4],r);J.m.visible=true;J.m.position.x=x;J.m.position.z=z;gpsT=0}
function placeBoost(J){let b=null,bd=80;for(const l of SLOTH.values())for(const s of l){if(s.big||s.car===pl.car&&s.car)continue;const d=hyp(s.x-J.pos.x,s.z-J.pos.z);if(d<bd&&hyp(s.x-pl.x,s.z-pl.z)>12){bd=d;b=s}}if(!b&&DUBAI&&(J.tries=(J.tries||0)+1)>3){let k=null,kd=120;for(const e of DE){if(thruway(e)||e.int||e.top>.2||e.L-e.ta-e.tb<26)continue;const q=onEdge(e,e.ta+(e.L-e.ta-e.tb)*.5,e.hw-1.3),d=hyp(q[0]-J.pos.x,q[1]-J.pos.z);if(d<kd&&hyp(q[0]-pl.x,q[1]-pl.z)>9){kd=d;k=q}}if(k)b={x:k[0],z:k[1],h:k[3],kerb:1}}if(!b)return;if(b.car)b.car.remove();if(b.kerb)clearNear(b.x,b.z,6);b.used=0;const c=new Car(J.type,b.x,b.z,b.h,J.hex);if(!b.kerb){c.slot=b;b.car=c}c.keepOn=1;c.vip=true;J.car=c;J.pos={x:b.x,z:b.z};setGoal(J,b.x,b.z);
  if(!J.men){J.men=[];for(let i=0;i<2;i++){const a=rr(0,TAU);let x=b.x+Math.cos(a)*7,z=b.z+Math.sin(a)*7;for(let k=0;k<20&&!(clearAt(x,z,.5)&&!ground(x,z).road);k++){const q=rr(0,TAU),r=rr(5,11);x=b.x+Math.cos(q)*r;z=b.z+Math.sin(q)*r}const p=new Ped(x,z,'gang');p.act=i?'phone_call':'talk_gestures';p.h=rr(0,TAU);J.men.push(p)}}}
let gold=null;
function goldCase(){const b=new GB(),W2=C(0x2a1712),g=C(0xffc04a);b.box(0,0,0,1.25,.78,.8,W2);b.box(0,.78,0,1.32,.05,.87,C(0xb98a3a));b.box(0,.83,0,1.16,.03,.7,C(0x6a0f24));return b}
function goldThings(k){const b=new GB(),g=C(0xffb834),r=RNG(k+3);b.m=[1,.22];for(let i=0;i<5;i++){const x=-.45+i*.225;if(r()<.5){for(let q=0;q<8;q++){const a=q/8*TAU;b.box(x+Math.cos(a)*.075,.87,Math.sin(a)*.09-.14,.035,.035,.035,g,a)}}else b.cyl(x,.86,-.14,.05,.02,.12,8,g);b.box(x,.86,.15,.15,.05,.2,g,r.r(-.4,.4))}return b}
function placeMarket(J){for(let k=0;k<260;k++){const B=rnd.pick(BLOCKS);let top,u,v,h,o;if(DUBAI){const s=walkSpot(38,170,J.pos.x,J.pos.z);if(!s)return;top=s.side<0;h=s.h;o=[s.x-Math.sin(h)*s.side*.8,s.z+Math.cos(h)*s.side*.8]}else{if(!B||B.kind==='lagoon'||hyp(B.wx-pl.x,B.wz-pl.z)>170)continue;const lo=B.x0+9,hi=B.x1-9;if(hi<lo)continue;top=rnd.chance(.5);u=rr(lo,hi);v=top?B.z0+3:B.z1-3;h=TH(u,v,0);o=W(u,v)}const c=Math.cos(h),s=Math.sin(h);if(hyp(o[0]-pl.x,o[1]-pl.z)<38)continue;let ok=true;for(let i=0;i<6&&ok;i++){const e=(i-2.5)*2.05;ok=clearAt(o[0]+c*e,o[1]+s*e,.95)&&!ground(o[0]+c*e,o[1]+s*e).road}if(!ok)continue;
    const g=new THREE.Group();g.position.set(o[0],.15,o[1]);g.rotation.y=-h;const MM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.35}),GM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.2,metalness:.85,emissive:0xff9a20,emissiveIntensity:.35}),GG=new THREE.MeshStandardMaterial({color:0xbfe6ff,transparent:true,opacity:.22,roughness:.05,metalness:.2});const fl=new GB();fl.box(0,0,0,13.4,.03,2.7,C(0x7a1024));for(const q of[-1,1])for(let i=0;i<7;i++){fl.cyl(-6.6+i*2.2,0,q*1.3,.07,.05,1,8,C(0xd0a040));fl.cyl(-6.6+i*2.2,1,q*1.3,.09,.05,.1,8,C(0xffd070))}const f=new THREE.Mesh(fl.build(),MM);f.receiveShadow=f.castShadow=true;g.add(f);
    const cs=[],cg=goldCase().build(),bg=new THREE.BoxGeometry(1.2,.34,.74);for(let i=0;i<6;i++){const e=(i-2.5)*2.05,q=new THREE.Group();q.position.set(e,0,0);const a=new THREE.Mesh(cg,MM),t=new THREE.Mesh(goldThings(i).build(),GM),n=new THREE.Mesh(bg,GG),w=new THREE.Mesh(new THREE.PlaneGeometry(3,2.4).rotateX(-PI/2),new THREE.MeshBasicMaterial({map:T.glow,color:new THREE.Color(1.5,.85,.25),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));n.position.y=1.03;w.position.y=1.25;w.renderOrder=4;a.castShadow=a.receiveShadow=true;q.add(a,t,n,w);g.add(q);cs.push({x:o[0]+c*e,z:o[1]+s*e,q,t,n,w,done:false})}
    scene.add(g);gold=J.mk={g,cs,x:o[0],z:o[1]};J.men=[];for(let i=0;i<3;i++){const a=(i-1)*4.6,m=top?-1.9:1.9,p=new Ped(o[0]+c*a-s*m*-1,o[1]+s*a+c*m*-1,'guard');p.act=['idle','look_around','phone_call'][i];p.h=h+(top?-1:1)*PI/2;J.men.push(p)}J.pos={x:o[0],z:o[1]};setGoal(J,o[0],o[1],8);return true}}
function stepTheft(dt){const J=job;if(pl.car&&pl.car.alarm>time&&Math.floor(time*2.2)!==Math.floor((time-dt)*2.2))Snd.alarm(1);if(pl.way&&!pl.way.u&&hyp(pl.way.x-pl.x,pl.way.z-pl.z)<14)pl.way=null;if(!J)return;const K=J.as||J.k;if(K!=='boost'&&K!=='rob')return;const D=hyp(J.pos.x-pl.x,J.pos.z-pl.z);
  if(K==='boost'){if(J.st===0){if(!J.car||J.car.gone){J.car=null;if(D<95&&!(J.tr>time)){J.tr=time+.4;placeBoost(J)}}else{if(J.car.dead){J.why='The car was destroyed';return endJob(false)}J.obj=J.car.open?'Get in':D<9?'Pick the lock':'Steal the '+CARN[J.type];if(J.car.alarm>time&&Math.floor(time*2.2)!==Math.floor((time-dt)*2.2))Snd.alarm(ears(J.car.x,J.car.z,90));
        if(pl.car===J.car){J.st=1;J.car.vip=false;for(const p of J.men)p.mad=true;const s=roadSpot(280,520)||roadSpot(120,700);setGoal(J,s.x,s.z);J.pos=J.goal;J.n0=J.car.hp;crime(1,true);toast('Car stolen',true,'Take it to the chop shop without wrecking it','good');for(let i=0;i<2;i++){const q=roadSpot(40,95);if(q){const c=new Car('rival',q.x,q.z,q.h);c.role='rival';c.hunt=true}}}}}
    else{const c=J.car;if(c.dead||c.gone){J.why='The car was destroyed';return endJob(false)}const k=clamp(c.hp/c.max);J.obj=pl.car===c?`Chop shop   car ${Math.round(k*100)}%`:'Get back in the car';if(pl.car!==c){J.away=(J.away||0)+dt;if(J.away>25){J.why='You left the car';return endJob(false)}}else J.away=0;if(pl.car===c&&D<8){if(pl.stars&&pl.seen>0){J.obj='Lose the police first'}else{J.pay=Math.round((1400+3200*k)/10)*10;c.vx*=.05;c.vz*=.05;enterCar();if(pl.last===c)pl.last=null;endJob(true)}}}}
  else{if(J.st===0){if(!J.mk){if(D<120&&!(J.tr>time)){J.tr=time+.5;placeMarket(J)}return}const left=J.mk.cs.filter(c=>!c.done).length;J.obj=pl.car&&D<16?'Get out and smash the cases':J.loot?`${left} cases left   gold $${J.loot.toLocaleString()}`:'Rob the gold market';if(J.m)J.m.visible=!J.alarm;
      if(!pl.car&&!pl.anim){for(const c of J.mk.cs){const dx=pl.x-c.x,dz=pl.z-c.z,d=hyp(dx,dz);if(d<.95){pl.x=c.x+dx/(d||1)*.95;pl.z=c.z+dz/(d||1)*.95}if(d<1.65&&!c.done&&!pl.act&&!(pl.roll>0)&&!pl.dead){if(!c.hit){c.hit=1;c.sm=time+.38;pl.h=Math.atan2(-dz,-dx);pl.act={k:'punch_combo',t:.62,d:1.15};pl.busy=.62}else if(c.broke){c.done=true;pl.h=Math.atan2(-dz,-dx);pl.act={k:'pick_up',t:.95,d:1.5};pl.busy=.8;c.tk=time+.5}}}}
      for(const c of J.mk.cs){if(c.sm&&time>c.sm){c.sm=0;c.broke=true;c.n.visible=false;Snd.burst(5200,.35,.6,'highpass',1,2600);Snd.burst(2600,.12,.5,'bandpass',4,1500);shake=Math.max(shake,.4);buzz(30);for(let i=0;i<22;i++)FX.emit(c.x+rr(-.5,.5),1.2,c.z+rr(-.3,.3),rr(-3,3),rr(1,5),rr(-3,3),rr(.4,.9),.07,.04,1.6,1.9,2.2,.9,1,12);if(!J.alarm){J.alarm=true;pl.heat=Math.max(pl.heat,HEAT[3]+.2);setStars();for(const p of J.men)p.mad=true;toast('Alarm!',true,'Grab the gold and go','bad')}}
        if(c.tk&&time>c.tk){c.tk=0;c.t.visible=c.w.visible=false;const v=rnd.i(9,17)*50;J.loot+=v;pl.bag=true;Snd.cash();const p=document.createElement('i');p.textContent='Gold +$'+v;$('#pops').append(p);setTimeout(()=>p.remove(),1400)}if(!c.done){c.w.material.opacity=.45+.3*Math.sin(time*3+c.x)}}
      if(J.alarm&&Math.floor(time*2)!==Math.floor((time-dt)*2))Snd.alarm(.8*ears(J.pos.x,J.pos.z,110));if(J.loot&&(D>20||!left)){J.st=1;J.obj='';toast('Lose the police, then hide the gold')}}
    else{if(!J.safe){const s=roadSpot(200,380)||roadSpot(80,600);J.safe=s;setGoal(J,s.x,s.z,6);J.pos=J.goal}J.obj=(pl.stars?'Lose the police   ':'Safehouse   ')+'gold $'+J.loot.toLocaleString();J.m.visible=!pl.stars;if(D<7&&!pl.stars)return endJob(true)}}}
function endTheft(J,ok){if(J.mk){const g=J.mk.g;setTimeout(()=>scene.remove(g),ok?0:12e3)}if(J.men)for(const p of J.men){if(p.mad)p.flee=time+8;p.k='civ';p.act=null;p.sp=1.4;p.fx=p.x+1;p.fz=p.z}if(J.car&&!ok)J.car.vip=false;pl.bag=false;if(Lock.on)Lock.stop()}
// ---------- phone ----------
const JCOL={race:'#5cf07a',war:'#ff6a3a',haul:'#5ab4ff',heat:'#ffd23e',boost:'#ff6af0',rob:'#ffc23e'};
const SHOP=[['hatch',0],['sport',900],['muscle',700],['suv',500],['pickup',400],['swat',4000]];
const Phone={on:false,app:'',open(on=!this.on){if(state!=='play'||cam.drop||pl.dead&&on)return;this.on=on;$('#phone').classList.toggle('on',on);Snd.tone(on?520:420,on?760:300,.08,.12,'triangle');if(on)this.go('')},
  go(a){this.app=a;const b=$('#pbody'),el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!==undefined)e.innerHTML=h;return e};b.replaceChildren();$('#pt').textContent={story:'Story',jobs:'Jobs',cars:'Car service',me:'Record',home:'Home',set:'Settings',wear:'Clothes'}[a]||'';$('#pback').hidden=!a;b.className=a?'list':'home';const row=(ic,t,s,fn,off)=>{const r=el('button','r'+(off?' off':''),`<i style="background:${ic}"></i><span><b>${t}</b><small>${s}</small></span>`);if(fn)r.onclick=fn;b.append(r);return r};
    if(!a){if(DUBAI&&chapter<STORY.length){const e=el('button','app','<i style="background:#1a1030"><svg viewBox="0 0 24 24"><path d="M4 5h6q2 0 2 2v12q0-2-2-2H4zM20 5h-6q-2 0-2 2v12q0-2 2-2h6z"/></svg></i>Story');e.onclick=()=>this.go('story');b.append(e)}for(const[k,n,c,d]of[['jobs','Jobs','#ff7a45','M4 9h16v11H4zM9 9V5h6v4M4 14h16'],['cars','Cars','#ff8a3a','M3 15l2-6h14l2 6v5h-3v-2H6v2H3zM7 14h2m6 0h2'],...(HOME?[['home','Home','#25a07a','M4 11l8-7 8 7v9H4zM10 20v-6h4v6']]:[]),['switch','Switch','#0','M4 8h13l-3-3M20 16H7l3 3'],['wear','Clothes','#0','M8 4l-5 3 2 4 2-1v10h10V10l2 1 2-4-5-3q-4 3-8 0z'],['taxi','Taxi','#0','M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2M17 16v2M10 4h4v3h-4z'],['map','Map','#20b8a8','M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14m6-12v14'],['me','Record','#6a5af0','M5 20V11m5 9V5m5 15v-7m5 7V8'],['set','Settings','#5a6478','M4 7h9m4 0h3M4 17h3m4 0h9M15 4.500v5M9 14.500v5']]){const e=el('button','app',`<i style="background:${c}"><svg viewBox="0 0 24 24"><path d="${d}"/></svg></i>${n}`);e.onclick=()=>{if(k==='map'){this.open(false);pressed.KeyM=true}else if(k==='switch'){this.open(false);switchLead()}else if(k==='taxi'){this.open(false);Taxi.go()}else this.go(k)};b.append(e)}return}
    if(a==='story'){STORY.forEach((M,i)=>row(i<chapter?'#25e0b0':i===chapter?'#ffc23e':'#5a6478',(i+1)+'. '+(i<=chapter?M.t:'Locked'),i<chapter?'Finished. Tap to play again':i===chapter?(job&&job.k==='story'?'In progress':'Tap to set the route'):'',i<chapter&&!job?()=>{chapter=i;storyMark();pl.way={...sPos};gpsT=0;toast('Route set: '+M.t);this.open(false)}:i===chapter&&!job?()=>{pl.way={...sPos};gpsT=0;toast('Route set: '+M.t);this.open(false)}:null,i>chapter))}
    if(a==='jobs'){
      if(DUBAI&&!job){
        row('#86fac9','Apex Run','Nine gates / Bank your winnings / Race your ghost',Apex.open);
        const p=Apex.route();
        if(p)row('#66ddff','Last start line','Set a waypoint to replay the course',()=>{pl.way={x:p.x,z:p.z,u:true};gpsT=0;this.open(false)});
      }
      if(!job&&DUBAI)sideRows(row,this);if(job){row(JCOL[job.k]||'#ffc23e',job.n,'In progress');row('#ff2a4a','Walk away','Drop this job',()=>{endJob(false);this.open(false)})}else for(const j of JOBS){const o=offers.filter(q=>q.j===j).sort((p,q)=>hyp(p.x-pl.x,p.z-pl.z)-hyp(q.x-pl.x,q.z-pl.z))[0];if(o)row(JCOL[j.k],j.n,j.d+'<br>'+Math.round(hyp(o.x-pl.x,o.z-pl.z)/10)*10+' m away',()=>{pl.way={x:o.x,z:o.z};gpsT=0;toast('Route set: '+j.n);this.open(false)})}}
    if(a==='cars'){for(const[t,p]of SHOP)row('#'+(CARS[t].cols[0]||0x888888).toString(16).padStart(6,'0'),CARN[t],p?'$'+p.toLocaleString():'Free',()=>{if(pl.car){toast('Get out of your car first');return}if(pl.cash<p){toast('Not enough cash');return}let s=null;for(let k=0;k<30&&!s;k++)s=roadSpot(9,k<15?45:100);if(!s){toast('No room to deliver here');return}if(p)pay(-p);clearNear(s.x,s.z,5);const c=new Car(t,s.x,s.z,s.h);c.y=s.y||0;pl.last=c;pl.way={x:s.x,z:s.z};gpsT=0;toast(CARN[t]+' is waiting nearby');Snd.horn(.6);this.open(false)},pl.cash<p)}
    if(a==='home')homePage(this,row);if(a==='wear')wearPage(b);
    if(a==='me'){for(const[k,v]of[['Cash','$'+pl.cash.toLocaleString()],['Best run','$'+pl.best.toLocaleString()],['Jobs done',pl.done||0],['Rivals beaten',pl.kills],['Best stunt','$'+(pl.bestStunt||0).toLocaleString()],['Driven',((pl.dist||0)/1000).toFixed(1)+' km'],['Most stars',pl.topStars]])b.append(el('div','kv',`<span>${k}</span><b>${v}</b>`))}
    if(a==='set')for(const[k,t,s]of[['KeyC','Camera',()=>['Drone','Turns with you','Tilted'][cam.mode||0]],['KeyT','Time of day',()=>LOOKS[look].n],['KeyY','Rain',()=>rain?'On':'Off'],['KeyO','Graphics',()=>['Fast','Balanced','Full'][quality]],['KeyL','Depth of field',()=>LMODE[LENS.mode]],['KeyN','Sound',()=>'Tap to switch'],['map','City',()=>DUBAI?'The city. Tap for the endless city':'Endless city. Tap for the city']]){const r=row('#5a6478',t,s(),()=>{if(k==='map'){swapCity();return}pressed[k]=true;setTimeout(()=>r.querySelector('small').textContent=s(),120)})}},
  tick(){const m=(look===2?22*60:look===1?19*60+20:18*60)+(time/2|0)%90,h=Math.floor(m/60);$('#ptime').textContent=h+':'+String(m%60).padStart(2,'0')}};
// ---------- pictures for the interface, taken from the real models ----------
function snapTo(sel,w,h,cm,setup){const rt=new THREE.WebGLRenderTarget(w,h,{samples:4}),bg=scene.background,vis=[];setup();scene.background=null;const ca=new THREE.Color();renderer.getClearColor(ca);const al=renderer.getClearAlpha();renderer.setClearColor(0,0);renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,cm);const px=new Uint8Array(w*h*4);renderer.readRenderTargetPixels(rt,0,0,w,h,px);renderer.setRenderTarget(null);renderer.setClearColor(ca,al);scene.background=bg;const c=typeof sel==='string'?$(sel):sel;c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=(j*w+i)*4,b=((h-1-j)*w+i)*4,al2=px[b+3]/255||1;for(let k=0;k<3;k++){const v=px[b+k]/255/al2;im.data[a+k]=255*Math.pow(Math.min(1,v),1/2.2)}im.data[a+3]=px[b+3]}x.putImageData(im,0,0);rt.dispose()}
const GPIC={};
function gunPics(){const s2=new THREE.Scene(),old=scene,cm=new THREE.PerspectiveCamera(20,2.1,.1,50);s2.environment=old.environment;s2.environmentIntensity=1.1;const l=new THREE.DirectionalLight(0xffe2c4,5);l.position.set(-2,5,4);s2.add(l,new THREE.HemisphereLight(0xc8d0ff,0x604050,2.6));scene=s2;for(const k of['pistol','smg','shotgun','rifle','rocket','cargun']){const g=k==='cargun'?G.turret:G['gun_'+k];g.computeBoundingBox();const m=new THREE.Mesh(g,M.gun);s2.add(m);const b=g.boundingBox,c=b.getCenter(new THREE.Vector3()),z=Math.max((b.max.x-b.min.x)/2.1,b.max.y-b.min.y)*.56,D=z/Math.tan(10*PI/180);cm.position.set(c.x+D*.12,c.y+D*.22,c.z+D);cm.lookAt(c);cm.updateMatrixWorld();const cv=document.createElement('canvas');snapTo(cv,252,120,cm,()=>{});GPIC[k]=cv;s2.remove(m)}scene=old}
function heroPic(to='#face',id='hero',full){const vis=[];scene.traverse(o=>{if(o.isMesh&&o!==People.types[id].m&&!o.isAcc&&o.visible){o.visible=false;vis.push(o)}});const mv=new Mover('idle');mv.t=.3;const ld=Object.values(LEADS).find(l=>l.id===id);People.add(id,{x:0,y:0,z:0,h:0,s:1,mv,pin:true,wear:ld&&ld.wear});const rp=People.root.position.clone();People.flush(0,0);const y=1.63*(BODIES.chars[id].h||1.8)/1.8,cm=new THREE.PerspectiveCamera(20,full?.75:1,.05,20);if(full){const q=(BODIES.chars[id].h||1.8)*.5;cm.position.set(5.4,q+.75,-1.9);cm.lookAt(0,q+.0,0)}else{cm.position.set(1.25,y+.1,-.42);cm.lookAt(0,y,0)}cm.updateMatrixWorld();People.root.updateMatrixWorld(true);full?snapTo(to,360,480,cm,()=>{}):snapTo(to,168,168,cm,()=>{});for(const o of vis)o.visible=true;People.root.position.copy(rp)}

// ---------- rendering people ----------
const _A=new THREE.Matrix4(),_B=new THREE.Matrix4(),_E=new THREE.Euler(),_Q=new THREE.Quaternion(),_P=new THREE.Vector3(),_S=new THREE.Vector3(),_c=new THREE.Color();
const LONG={smg:1,shotgun:1,rifle:1,rocket:1},HEROT=[1,1,1];
// the hero: every state of the game picks a captured movement
const hero=new Mover('idle');let heroGun=0;
function drawHero(dt){const m=hero,a=pl.anim,sp=hyp(pl.vx,pl.vz),W=WPN[pl.w],o={x:pl.x,y:pl.y,z:pl.z,h:pl.h,mv:m,pin:true,tint:HEROT,wear:LEADS[pl.who].wear,twist:0};
  if(state==='menu'){m.play('idle',.4);m.arms(null,false,dt);m.step(dt);m.lk=Math.sin(time*.45)*.45;People.add(LEADS[pl.who].id,o);return}
  m.lk=damp(m.lk,0,8,dt);
  if(pl.dead){if(!pl.fell){pl.fell=true;m.play(rnd.chance(.6)?'death_backward':'death_forward',.12,true)}o.pin=false;m.arms(null,false,dt);m.step(dt);People.add(LEADS[pl.who].id,o);return}
  if(pl.fell){pl.fell=false;m.play('idle',.01)}
  if(pl.para){m.arms(null,false,dt);m.play('drive_sports_car',.2);m.step(dt);o.lift=.7;People.add(LEADS[pl.who].id,o);return}
  if(a){m.arms(null,false,dt);const c=a.c,seat=()=>{if(a.s<0){const p=carPt(c,-.05,-.36);o.x=p[0];o.z=p[1];o.y=c.y;o.h=c.h;o.pin=false}};
    if(a.k==='in'&&a.t<a.run){m.play('run',.1);m.step(dt,1.7)}else if(a.k==='in'){m.play('board_sports_car',.12);m.t=clamp((a.t-a.run)/(a.d-a.run))*2;m.f=Math.min(1,m.f+dt/.12);seat()}else{m.play('alight_sports_car',.01);m.t=clamp(a.t/a.d)*2;m.f=1;seat()}
    People.add(LEADS[pl.who].id,o);return}
  if(pl.car)return;
  if(pl.boat){const b=pl.boat,s=b.d.s;m.arms(null,false,dt);m.play(b.d.sit?'drive_sports_car':'idle',.2);m.step(dt);o.y=(b.y||WL)+s[1]-(b.d.sit?0:0);if(b.d.sit)o.lift=b.k==='jetski'?.42:.3;const ag=pl.firing&&!b.d.sit;if(ag){m.arms('pistol_aim_one_hand',true,dt);o.gun=W}People.add(LEADS[pl.who].id,o);return}
  if(pl.swim){const k=pl.sk||0;m.arms(null,false,dt);m.play('idle',.25);m.step(dt,.6);const w=pl.sw||0;o.swim={p:lerp(.42,1.5,k),a:-(lerp(.9+.35*Math.sin(w),((w%TAU)+TAU)%TAU,k)),b:-(lerp(.9+.35*Math.sin(w+1),((w+PI)%TAU+TAU)%TAU,k)),l:lerp(.35,.3,k)*Math.sin(w*(1+2.2*k))};o.y=WL-lerp(1.5,1.06,k)+Math.sin(time*1.7)*.05;People.add(LEADS[pl.who].id,o);return}
  if(pl.roll>0){m.arms(null,false,dt);m.play('roll_forward',.08);m.t=(1-pl.roll/.56)*1.3;m.f=1;o.h=Math.atan2(pl.rz,pl.rx);People.add(LEADS[pl.who].id,o);return}
  if(Lock.on){m.arms(null,false,dt);if(m.c!=='use_press'||m.done())m.play('use_press',.2,true);m.step(dt,.8);People.add(LEADS[pl.who].id,o);return}
  if(pl.rest){o.sit=1;m.arms(null,false,dt);m.play('look_around',.3);m.step(dt,.7);People.add(LEADS[pl.who].id,o);return}
  if(pl.act){m.arms(null,false,dt);const k=BODIES.clips[pl.act.k];if(!pl.act.on){pl.act.on=1;m.play(pl.act.k,.12,true)}m.step(dt,k.d/pl.act.d*.8);pl.act.t-=dt;if(pl.act.t<=0)pl.act=null;People.add(LEADS[pl.who].id,o);return}
  heroGun=pl.firing||pl.rl>0?2.6:heroGun-dt;const armed=heroGun>0,lg=LONG[W],f=Math.cos(Math.atan2(pl.vz,pl.vx)-pl.h),q=Math.sin(Math.atan2(pl.vz,pl.vx)-pl.h);
  let S=armed?(lg?SETS.rifle:SETS.pistol):SETS.civ;if(armed&&sp>.6&&f<-.5)S={...S,w:'walk_back',r:'walk_back',s:'walk_back'};else if(armed&&sp>.6&&Math.abs(q)>.72){const k=q>0?'pistol_strafe_right':'pistol_strafe_left';S={...S,w:k,r:k,s:k}}
  gait(m,sp,dt,S);const aim=armed&&(pl.firing||heroGun>1.4)&&!(pl.rl>0);m.arms(pl.rl>0?'rifle_reload':lg?'rifle_aim':'pistol_aim_one_hand',aim||pl.rl>0,dt);
  if(!armed&&mouse.used&&!touch.on)m.lk=clamp(wrapA(pl.h-pl.aim),-.8,.8)*.9;
  o.pin=true;o.lean=clamp(wrapA(pl.h-(pl.ph0??pl.h))/Math.max(dt,.001)*-.03,-.25,.25)*clamp(sp/6);pl.ph0=pl.h;o.fwd=pl.kick>0&&armed?-pl.kick*.07:0;o.gun=armed?W:pl.bag?'bag':null;People.add(LEADS[pl.who].id,o)}
function drawPeople(dt){drawOtherLead(dt);if(!pl.car&&!pl.plane&&!(cam.drop&&cam.y>150)||pl.anim)drawHero(dt);
  for(const p of peds){const m=p.an;if(hyp(p.x-cam.x,p.z-cam.z)>viewR+10)continue;const o={x:p.x,y:p.y,z:p.z,h:p.h,s:p.sc,mv:m,tint:p.tn,pin:true},cop=p.k==='cop'||p.k==='guard',lg=p.k==='swat'||p.k==='gang'&&p.mad;
    if(p.down){o.pin=false;const el=time-p.down;if(p.fallen!==p.down){p.fallen=p.down;m.arms(null,false,1);m.play(p.dead?(p.back!==false?'death_backward':'death_forward'):'knockdown',.08,true)}if(!p.dead&&el>1.55)m.play('get_up_face_up',.15);m.step(dt,m.c==='get_up_face_up'?1.4:1.25);if(p.big&&p.y>.3)o.lift=.2}
    else if(cop||lg){const see=p.aim!==undefined;gait(m,p.mv||0,dt,lg?SETS.rifle:see||time-(p.shot||-9)<3?SETS.pistol:SETS.civ);m.arms(lg?'rifle_aim':'pistol_aim_one_hand',see,dt);if(lg||see||time-(p.shot||-9)<3)o.gun=p.k==='swat'?'smg':p.k==='gang'?'rifle':'pistol'}
    else if(p.sit){o.sit=1;m.arms(null,false,dt);m.play(p.up||(p.up=rnd.pick(['texting','phone_call','talk_gestures','idle','look_around','idle'])),.3);m.step(dt)}
    else if((p.mv||0)<.2){m.arms(null,false,dt);m.play(p.act||'idle',.3);m.step(dt)}
    else{m.arms(null,false,dt);gait(m,p.mv,dt,p.slow??=rnd.chance(.25)?SETS.slow:SETS.civ)}
    People.add(p.body,o)}
  People.flush(cam.x,cam.z)}
// ---------- wheels: every tyre rolls, steers and drops on its own ----------
let whMesh;function initWheels(){const g=G.tyre;whMesh=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.25}),320);whMesh.frustumCulled=false;whMesh.castShadow=whMesh.receiveShadow=true;whMesh.count=0;scene.add(whMesh)}
function drawWheels(){let n=0;for(const c of cars){if(n>=316)break;if(hyp(c.x-cam.x,c.z-cam.z)>viewR+6)continue;const big=c.d.boxy,r=big?1.27:1,R=.36*r,tilt=Math.abs(wrapA(c.roll))+Math.abs(wrapA(c.pitch))>.3||c.air,by=c.body.position.y;
    _E.set(tilt?c.roll:0,-c.h,tilt?c.pitch:0,'YZX');_Q.setFromEuler(_E);_A.compose(_P.set(c.x,c.y+(tilt?by:0),c.z),_Q,_S.set(1,1,1));
    for(const f of[1,-1])for(const s of[1,-1]){const st=f>0?-(c.steer||0):0;_E.set(0,st+(s<0?PI:0),0);_Q.setFromEuler(_E);_B.compose(_P.set(f*c.hl*.62,R-(c.air?.13:0),s*(c.hw-.1)),_Q,_S.set(r,r,r));_B.premultiply(_A);_E.set(0,0,-(c.wa||0)*s);_Q.setFromEuler(_E);_L4.makeRotationFromQuaternion(_Q);_B.multiply(_L4);whMesh.setMatrixAt(n++,_B)}}
  whMesh.count=n;whMesh.instanceMatrix.needsUpdate=true}
const _L4=new THREE.Matrix4();
// tracer streaks
let trMesh;function initTracers(){trMesh=new THREE.InstancedMesh(_cone,new THREE.MeshBasicMaterial({color:new THREE.Color(9,5.5,2),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}),80);trMesh.frustumCulled=false;trMesh.renderOrder=11;trMesh.count=0;scene.add(trMesh)}
function initMarker(){youRing=new THREE.Mesh(new THREE.RingGeometry(.8,.86,48).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,1.5,1.35),transparent:true,opacity:.75,depthTest:false,depthWrite:false}));youRing.renderOrder=12;scene.add(youRing)}
let youRing;
function drawTracers(){youRing.visible=state!=='menu'&&!flying()&&!pl.plane&&!pl.car&&!pl.dead;youRing.position.set(pl.x,pl.y+.25,pl.z);let n=0;for(const t of tracers){if(n>=80)break;const l=hyp(t.x1-t.x0,t.z1-t.z0),k=1-t.t/.07,a=l*k*.6,len=Math.min(l-a,l*.4+2);_E.set(0,-Math.atan2(t.z1-t.z0,t.x1-t.x0),0);_A.compose(_P.set(lerp(t.x0,t.x1,a/(l||1)),1.3,lerp(t.z0,t.z1,a/(l||1))),_Q.setFromEuler(_E),_S.set(Math.max(.1,len),1,.09));trMesh.setMatrixAt(n++,_A)}trMesh.count=n;trMesh.instanceMatrix.needsUpdate=true}
// ---------- light: low sun from the upper left ----------
const SUN=new THREE.Vector3(-.66,.54,-.55).normalize();
const LOOKS=[{n:'Golden hour',sun:[1,.77,.54],si:7.6,sky:[.42,.52,.66],gr:[.4,.38,.33],hi:1.7,env:.85,night:0,ex:1.08},{n:'Dusk',sun:[1,.46,.28],si:2.3,sky:[.34,.40,.62],gr:[.30,.24,.24],hi:1.85,env:.3,night:.55,ex:1.15},{n:'Night',sun:[.35,.5,1],si:.75,sky:[.12,.2,.55],gr:[.1,.1,.2],hi:1.5,env:.2,night:1,ex:1.3}];
let look=0,lk={};
function setLook(i,now){look=i;if(now)for(const k in LOOKS[i])lk[k]=Array.isArray(LOOKS[i][k])?[...LOOKS[i][k]]:LOOKS[i][k]}
function stepLook(dt){stepBeams(dt);const L=LOOKS[look];for(const k in L){if(k==='n')continue;if(Array.isArray(L[k]))for(let q=0;q<3;q++)lk[k][q]=damp(lk[k][q],L[k][q],1.6,dt);else lk[k]=damp(lk[k],L[k],1.6,dt)}const lk0=lk;if(DUBAI)lk=moodLook(lk);night=lk.night;sun.color.setRGB(...lk.sun);sun.intensity=lk.si*(1-rainK*.72);hemi.color.setRGB(...lk.sky);hemi.groundColor.setRGB(...lk.gr);hemi.intensity=lk.hi*(1-rainK*.1);scene.environmentIntensity=lk.env*(1+rainK*.9);const g=smooth(.15,.8,night)*.8;for(const m of M.fac)m.emissiveIntensity=g;if(M.glow)for(const m of M.glow)m.emissiveIntensity=g*.8;U.night.value=night;M.shop.emissiveIntensity=g*1.5;for(const c of CELLS.values())if(c.glow)c.glow.visible=night>.12;stepWeather(dt);M.lamp.color.setRGB(7.4*night,4.5*night,1.6*night);U.sunK.value=.5*lk.si/7;U.sunC.value=lerp(1,.07,clamp(night*1.4))*(1-rainK*.45);post.f.uniforms.ex.value=lk.ex;post.f.uniforms.warm.value=1-night;FX.scol.value.set(lk.sun[0],lk.sun[1],lk.sun[2]).multiplyScalar(lk.si*.27);FX.sd.value.set(-.74*Math.cos(cam.ang)-.67*Math.sin(cam.ang)*-1,.67*Math.cos(cam.ang)-.74*Math.sin(cam.ang)*-1);lk=lk0}
let rain=false,rainK=0,rainT=150,wetK=0;
function setRain(on){rain=on;rainT=on?rr(50,110):rr(150,320)}
function stepWeather(dt){if(state==='play'){rainT-=dt;if(rainT<0){setRain(!rain);toast(rain?'Rain is coming in':'The sky is clearing')}}rainK=damp(rainK,rain?1:0,.5,dt);wetK=damp(wetK,rain?1:0,rain?.35:.08,dt);U.wet.value=wetK;const c=U.cl.value;c.x-=dt*.011;c.y-=dt*.006;c.z=.62*(1-night)*(1-rainK*.5);c.w=rainK;post.f.uniforms.rain.value=rainK;post.f.uniforms.strk.value=flying()?1:0;U.rain.value=rainK;Rain.step(dt)}
function skyEnv(){
  // Linear radiance panorama shared by sky dome and prefiltered reflections.
  const w=512,h=w/2,data=new Uint16Array(w*h*4),cloud=fbm(w,6,6,RNG(451));
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const a=((i+.5)/w-.5)*TAU,b=((j+.5)/h-.5)*PI,y=Math.sin(b);
    const mu=clamp(Math.cos(b)*(SUN.x*Math.cos(a)+SUN.z*Math.sin(a))+SUN.y*y);
    const veil=smooth(.48,.73,cloud[j*w+i])*smooth(0,.2,y)*(1-smooth(.7,1,y));
    const glow=mu**12,disc=mu**1800,k=(j*w+i)*4;
    const t=smooth(0,.65,y),g=smooth(-.32,0,y);
    const rgb=[lerp(.14,1.18,g)-1.07*t,lerp(.1,.76,g)-.5*t,lerp(.08,.47,g)+.1*t];
    for(let c=0;c<3;c++)data[k+c]=THREE.DataUtils.toHalfFloat(
      lerp(rgb[c],1.05-.17*c,veil*.64)+(glow*1.6+disc*32)*(1-.32*c)*(1-veil*.8));
    data[k+3]=15360;
  }
  const t=U.hdr.value=new THREE.DataTexture(data,w,h,THREE.RGBAFormat,THREE.HalfFloatType);
  t.wrapS=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;
  t.mapping=THREE.EquirectangularReflectionMapping;
  const p=new THREE.PMREMGenerator(renderer),r=p.fromEquirectangular(t).texture;p.dispose();return r
}
// ---------- post: bloom + film grade ----------
function initPost(){const H=THREE.HalfFloatType,cam2=new THREE.OrthographicCamera(-1,1,1,-1,0,1),geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));const q=new THREE.Mesh(geo);q.frustumCulled=false;const vs='varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';const mk=(fs,u)=>new THREE.ShaderMaterial({vertexShader:vs,fragmentShader:'varying vec2 v;'+fs,uniforms:u,depthTest:false,depthWrite:false});
  const down=mk('uniform sampler2D t;uniform vec2 p;uniform float th;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);c+=min(texture2D(t,v+o*p).rgb,vec3(24.));}c*=.25;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th*.6,th*2.2,l);}gl_FragColor=vec4(c,1.);}',{t:{value:null},p:{value:new THREE.Vector2()},th:{value:0}});
  const up=mk('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=(texture2D(t,v+vec2(p.x,0.)).rgb+texture2D(t,v-vec2(p.x,0.)).rgb+texture2D(t,v+vec2(0.,p.y)).rgb+texture2D(t,v-vec2(0.,p.y)).rgb)*2.;c+=texture2D(t,v+p).rgb+texture2D(t,v-p).rgb+texture2D(t,v+vec2(p.x,-p.y)).rgb+texture2D(t,v+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(c/16.,1.);}',{t:{value:null},p:{value:new THREE.Vector2()}});up.blending=THREE.AdditiveBlending;up.transparent=true;
  const ao=mk(`uniform sampler2D d;uniform vec3 lightRay;uniform float traceK;uniform vec2 px;uniform vec4 pj;
    float vz(vec2 u){float z=texture2D(d,u).r*2.-1.;return 2.*pj.x*pj.y/(pj.y+pj.x-z*(pj.y-pj.x));}
    vec3 P(vec2 u){float z=vz(u);return vec3((u*2.-1.)*pj.zw*z,-z);}
    // Trace toward the sun in view space. Reject offscreen and thick depth discontinuities.
    float contact(vec3 p,vec3 n){
      float weight=traceK*smoothstep(.04,.38,dot(n,lightRay))*(1.-smoothstep(75.,180.,-p.z));
      if(weight<.01)return 0.;
      float bias=max(.026,-p.z*px.y*pj.w);
      for(int i=1;i<=10;i++){
        float t=float(i)*.1;
        vec3 q=p+n*bias+lightRay*(.09+3.8*t*t);
        if(q.z>=-pj.x)break;
        vec2 uv=.5-.5*q.xy/(q.z*pj.zw);
        if(any(greaterThan(abs(uv-.5),vec2(.499))))break;
        float delta=-q.z-vz(uv);
        if(delta>bias&&delta<bias+.15+.48*t)return weight*(1.-t*t);
      }
      return 0.;
    }
    void main(){vec3 p=P(v);
      if(-p.z>=pj.y*.999){gl_FragColor=vec4(1.);return;}vec3 a=P(v+vec2(px.x,0.))-p,a2=p-P(v-vec2(px.x,0.)),b=P(v+vec2(0.,px.y))-p,b2=p-P(v-vec2(0.,px.y));if(abs(a2.z)<abs(a.z))a=a2;if(abs(b2.z)<abs(b.z))b=b2;vec3 n=normalize(cross(a,b));
      float r=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,o=0.;for(int i=0;i<14;i++){float k=(float(i)+.5)/14.,g=r+float(i)*2.39996,R=mix(.25,3.6,k*k);vec2 s=vec2(cos(g),sin(g))*R/(pj.zw*-p.z)*.5;vec3 q=P(v+s)-p;float m=dot(q,q);o+=max(0.,dot(q,n)-.04)/(m+.12)*(1.-smoothstep(6.,26.,m))*R;}
      gl_FragColor=vec4(vec3(clamp(1.-o*.13-.32*contact(p,n),.24,1.)),min(1.,-p.z/256.));}`,{lightRay:{value:new THREE.Vector3()},traceK:{value:0},d:{value:null},px:{value:new THREE.Vector2()},pj:{value:new THREE.Vector4()}});
  const bl=mk(`uniform sampler2D t;uniform vec2 p;
    void main(){
      vec4 center=texture2D(t,v);float sum=0.,weights=0.;
      for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
        vec4 q=texture2D(t,v+vec2(float(x),float(y))*p);
        float w=(1.-smoothstep(.002,.012,abs(center.a-q.a)))/(1.+float(x*x+y*y));
        sum+=w*q.r;weights+=w;
      }
      gl_FragColor=vec4(vec3(sum/weights),1.);
    }`,{t:{value:null},p:{value:new THREE.Vector2()}});
  // depth of field from the depth buffer. Every pixel's distance is compared with a focus plane in the 3D scene:
  // blur = aperture * (1/focus - 1/distance), the thin lens equation. Below zero is in front of the plane, above is behind it.
  // The plane can be tilted like the lens of a view camera, so what is sharp follows the scene and not the screen.
  const COC=`uniform sampler2D dz;uniform vec4 pj;uniform vec3 fp;uniform float ap;
    float vz(vec2 u){float z=texture2D(dz,u).r*2.-1.;return 2.*pj.x*pj.y/(pj.y+pj.x-z*(pj.y-pj.x));}
    float coc(vec2 u){return clamp(ap*(dot(fp,vec3((u*2.-1.)*pj.zw,-1.))-1./vz(u)),-1.,1.);}`;
  const cu={dz:{value:null},pj:{value:new THREE.Vector4()},fp:{value:new THREE.Vector3()},ap:{value:0}},NF=MOBILE?18:40,NN=MOBILE?16:44;
  const pre=mk(`uniform sampler2D t;uniform vec2 px;${COC}void main(){vec4 s=vec4(0.);float w=0.,m=9.;for(int i=0;i<4;i++){vec2 u=v+(vec2(float(i%2),float(i/2))-.5)*px;float c=coc(u);vec3 h=min(texture2D(t,u).rgb,vec3(14.));float k=.05+abs(c);s+=vec4(h,c)*k;w+=k;}gl_FragColor=s/w;}`,{t:{value:null},px:{value:new THREE.Vector2()},...cu});
  // behind the focus plane: each point spreads over its own disc, and nothing sharp or nearer leaks in
  const farP=mk(`uniform sampler2D t;uniform vec2 px;uniform float R;void main(){vec4 c=texture2D(t,v);float cf=max(c.a,0.);vec3 a=c.rgb*.6;float w=.6;if(cf>.02)for(int i=0;i<${NF};i++){float r=sqrt((float(i)+.5)/${NF}.),g=float(i)*2.39996;vec4 q=texture2D(t,v+vec2(cos(g),sin(g))*r*cf*R*px);float e=smoothstep(r*cf-.05,r*cf+.02,q.a)*step(.0,q.a);a+=q.rgb*e;w+=e;}gl_FragColor=vec4(a/w,cf);}`,{t:{value:null},px:{value:new THREE.Vector2()},R:{value:10}});
  // in front of the plane: discs fall over whatever is behind them, with soft see-through edges
  const nearP=mk(`uniform sampler2D t;uniform vec2 px;uniform float R;void main(){vec4 c=texture2D(t,v);float own=max(-c.a,0.);vec3 a=c.rgb*own*.02;float w=own*.02+1e-4,al=0.;for(int i=0;i<${NN};i++){float r=sqrt((float(i)+.5)/${NN}.),g=float(i)*2.39996+1.;vec4 q=texture2D(t,v+vec2(cos(g),sin(g))*r*R*px);float s=max(-q.a,0.);if(s<.03)continue;float e=smoothstep(r-.07,r+.03,s)/max(s*s,.045);a+=q.rgb*e;w+=e;al+=e;}gl_FragColor=vec4(a/w,clamp(max(al/${NN}.,smoothstep(.05,.2,own)),0.,1.));}`,{t:{value:null},px:{value:new THREE.Vector2()},R:{value:10}});
  const f=mk(`uniform sampler2D lt,ln;uniform float lk;uniform vec2 lp;${COC}
  vec4 tent(sampler2D s,vec2 u){return (texture2D(s,u+lp*vec2(.7,.3))+texture2D(s,u+lp*vec2(-.3,.7))+texture2D(s,u+lp*vec2(-.7,-.3))+texture2D(s,u+lp*vec2(.3,-.7)))*.25;}uniform sampler2D ao;uniform float aoK;uniform sampler2D t,b;uniform float ex,time,hurt,warm,asp,fade,zb,rain,gray,strk;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  // drops that settle on the lens, bend the picture and run off
  vec2 lens(vec2 u){vec2 o=vec2(0.);for(int k=0;k<2;k++){vec2 q=u*vec2(asp,1.)*(k==0?6.5:13.),c=floor(q);float a=h(c+float(k)*17.),b=h(c+4.3),t=fract(time*.1*(.6+b)+a);vec2 d=fract(q)-.5-vec2((a-.5)*.5,(b-.5)*.4+.12*t*t);float r=(k==0?.16:.12)*(.5+b)*smoothstep(0.,.05,t)*(1.-smoothstep(.55,1.,t));float l=length(d*vec2(1.,.86));if(a>.82&&l<r)o-=d/r*(.055/(k==0?1.:1.7))*smoothstep(r,r*.55,l);}return o;}
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){vec2 V=v;if(rain>.05&&strk<.5)V+=lens(v)*rain;vec3 c=texture2D(t,V).rgb;if(zb>.002){vec2 d=(v-.5)*zb;float j=h(v*733.+time);c=vec3(0.);for(int i=0;i<8;i++){vec2 p=v-d*(float(i)+j)/8.;c+=vec3(texture2D(t,p+d*.03).r,texture2D(t,p).g,texture2D(t,p-d*.03).b);}c/=8.;}float lb=0.;if(lk>0.){float cc=coc(v);lb=smoothstep(.03,.17,cc);c=mix(c,tent(lt,v).rgb,lb);vec4 nr=tent(ln,v);c=mix(c,nr.rgb,nr.a);lb=max(lb,nr.a);}if(aoK>0.){float o=mix(1.,texture2D(ao,v).r,aoK*(1.-lb*.6));c*=mix(vec3(o*o,o*o,o),vec3(o),.4);}c+=texture2D(b,v).rgb*.06;vec2 q=v-.5;
    c+=vec3(1.,.5,.2)*.026*warm*pow(max(0.,1.-length((v-vec2(-.05,1.08))*vec2(asp,1.))/1.35),2.);
    c*=ex;float r2=dot(q*vec2(1.,.9),q*vec2(1.,.9));c*=1.-r2*.42;c=aces(c*.82);
    float l=dot(c,vec3(.25,.65,.1));
    float shade=1.-smoothstep(.04,.48,l),sunlit=smoothstep(.32,.9,l);
    c=mix(vec3(l),c,1.06-.19*rain);
    c+=vec3(-.008,.012,.026)*shade*smoothstep(0.,.09,l);
    c+=mix(vec3(.004,.003,.018),vec3(.033,.009,-.037),warm*(1.-rain))*sunlit;
    c=clamp(c,0.,1.);
    c=mix(c,c*c*(3.-2.*c),.24);c=pow(max(c,0.),vec3(1./2.2));c+=(h(v*917.+fract(time))-.5)*.028;
    if(rain*strk>.01){vec2 q2=q*vec2(asp,1.);float an=atan(q2.y,q2.x)/6.28318+.5,rd=length(q2);float s=0.;for(int k=0;k<3;k++){float n=170.+float(k)*130.,id=floor(an*n),hh=h(vec2(id,float(k)*7.1));float d=fract(rd*(1.3+hh)+time*(1.9+hh*1.3)+hh*9.);s+=step(.62,hh)*smoothstep(.0,.05,d)*smoothstep(.2,.06,d)*smoothstep(.5,.1,abs(fract(an*n)-.5))*smoothstep(.05,.5,rd);}c+=vec3(.62,.66,.75)*s*.13*rain;}
    c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*vec3(1.02,.94,1.),gray*.85);c=mix(c,vec3(.62,.02,.03),hurt*smoothstep(.05,.5,r2*1.6));c*=fade;gl_FragColor=vec4(c,1.);}`,{t:{value:null},b:{value:null},ex:{value:1},time:{value:0},hurt:{value:0},warm:{value:1},asp:{value:1},fade:{value:1},ao:{value:null},aoK:{value:0},zb:{value:0},rain:{value:0},strk:{value:0},gray:{value:0},lt:{value:null},ln:{value:null},lk:{value:0},lp:{value:new THREE.Vector2()},...cu});
  post={f,gray:0,main:null,m:[],size(w,h){for(const k of['l0','l1','l2']){if(this[k])this[k].dispose();this[k]=new THREE.WebGLRenderTarget(Math.max(2,w>>1),Math.max(2,h>>1),{type:H,depthBuffer:false})}if(this.main){this.main.dispose();this.m.forEach(r=>r.dispose());if(this.a1){this.a1.dispose();this.a2.dispose();this.a1=null}}this.main=new THREE.WebGLRenderTarget(w,h,{type:H,samples:quality>0?4:MOBILE?2:0});this.main.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);if(quality>0){const o={depthBuffer:false};this.a1=new THREE.WebGLRenderTarget(w>>1,h>>1,o);this.a2=new THREE.WebGLRenderTarget(w>>1,h>>1,o)}this.m=[];for(let i=1;i<=5;i++)this.m.push(new THREE.WebGLRenderTarget(Math.max(2,w>>i),Math.max(2,h>>i),{type:H,depthBuffer:false}));f.uniforms.asp.value=w/h},
    pass(mat,out,clear=true){q.material=mat;renderer.autoClear=clear;renderer.setRenderTarget(out);renderer.render(q,cam2);renderer.autoClear=true},
    draw(){renderer.setRenderTarget(this.main);renderer.render(scene,camera);const sh=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;f.uniforms.aoK.value=this.a1?.85:0;if(this.a1){const th=Math.tan(camera.fov*PI/360);ao.uniforms.lightRay.value.copy(SUN).transformDirection(camera.matrixWorldInverse);
      ao.uniforms.traceK.value=quality===2?(1-night)*(1-rainK*.8):0;
      ao.uniforms.d.value=this.main.depthTexture;ao.uniforms.px.value.set(1/this.main.width,1/this.main.height);ao.uniforms.pj.value.set(camera.near,camera.far,th*camera.aspect,th);this.pass(ao,this.a1);bl.uniforms.t.value=this.a1.texture;bl.uniforms.p.value.set(1/this.a1.width,1/this.a1.height);this.pass(bl,this.a2);f.uniforms.ao.value=this.a2.texture}let src=this.main;this.m.forEach((r,i)=>{down.uniforms.t.value=src.texture;down.uniforms.p.value.set(.5/src.width,.5/src.height).multiplyScalar(1.6);down.uniforms.th.value=i?0:1.5;this.pass(down,r);src=r});for(let i=4;i>0;i--){up.uniforms.t.value=this.m[i].texture;up.uniforms.p.value.set(1/this.m[i].width,1/this.m[i].height);this.pass(up,this.m[i-1],false)}f.uniforms.lk.value=LENS.k>.01?1:0;if(LENS.k>.01){const th=Math.tan(camera.fov*PI/360),m=this.main,R=m.height*.021;cu.dz.value=m.depthTexture;cu.pj.value.set(camera.near,camera.far,th*camera.aspect,th);cu.fp.value.copy(LENS.fp);cu.ap.value=LENS.k*LENS.ap*LENS.z;pre.uniforms.t.value=m.texture;pre.uniforms.px.value.set(1/m.width,1/m.height);this.pass(pre,this.l0);for(const[mat,out]of[[farP,this.l1],[nearP,this.l2]]){mat.uniforms.t.value=this.l0.texture;mat.uniforms.px.value.set(1/m.width,1/m.height);mat.uniforms.R.value=R;this.pass(mat,out)}f.uniforms.lt.value=this.l1.texture;f.uniforms.ln.value=this.l2.texture;f.uniforms.lp.value.set(2/m.width,2/m.height)}f.uniforms.t.value=this.main.texture;f.uniforms.b.value=this.m[0].texture;f.uniforms.time.value=time%10;this.pass(f,null);renderer.shadowMap.autoUpdate=sh}}}
function resize(){const dpr=Math.min(devicePixelRatio||1,(MOBILE?[1,1.35,1.8]:[.7,1,1.5])[quality])*autoQ;renderer.setPixelRatio(dpr);renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();post.size(Math.max(2,innerWidth*dpr|0),Math.max(2,innerHeight*dpr|0))}
let autoQ=1;
// ---------- the lens: focus follows whoever you are ----------
const LENS={mode:2,k:1,z:80,ap:.6,tilt:.6,fp:new THREE.Vector3(0,0,-1/80)},LMODE=['Off','Soft','Strong'],_lv=new THREE.Vector3(),_ln=new THREE.Vector3();
try{const q=localStorage.getItem('lowsun.lens');if(q!==null)LENS.mode=+q}catch(e){}
function setLens(m){LENS.mode=m;toast('Depth of field: '+LMODE[m].toLowerCase());try{localStorage.setItem('lowsun.lens',m)}catch(e){}}
function stepLens(dt){const L=LENS,p=pl.plane||pl,menu=state==='menu',air=!menu&&flying(),q=menu?1:1-Math.exp(-7*dt);L.k=lerp(L.k,[0,.5,1][L.mode],q);
  // focus on the player: z is the distance along the lens, the plane passes through that point
  _lv.set(p.x,(p.y||0)+(menu?1.1:.9)+hAt(p.x,p.z),p.z).lerp(_ln.set(heli.x,airY(heli.y)+hAt(heli.x||0,heli.z||0),heli.z),smooth(.2,.8,menu||air?0:cam.cv||0)).applyMatrix4(camera.matrixWorldInverse);const z=Math.max(2,-_lv.z);L.z=Math.abs(z-L.z)>L.z*.5?z:lerp(L.z,z,Math.min(1,q*2));
  // aperture and tilt. at speed the plane lies flatter on the street, so the road ahead stays in focus
  const v=(pl.car||pl.boat)&&!air?clamp((pl.car||pl.boat).v/38):0,t=menu?[1.5,0]:air?[.06,.4]:pl.car||pl.boat?[.62,lerp(.75,.35,v)]:[.95,.8];L.ap=lerp(L.ap,t[0],q);L.tilt=lerp(L.tilt,t[1],q);
  _ln.set(0,L.tilt,1).normalize();const d=_ln.x*_lv.x+_ln.y*_lv.y+_ln.z*-L.z;L.fp.copy(_ln).divideScalar(Math.abs(d)<.5?-.5:d)}
function setQuality(q,quiet){quality=q;const s=(MOBILE?[1024,2048,2048]:[1536,2048,4096])[q];if(sun.shadow.mapSize.x!==s){sun.shadow.mapSize.set(s,s);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}Q=[{traffic:14,peds:26,parked:34},{traffic:20,peds:38,parked:50},{traffic:24,peds:46,parked:64}][q];autoQ=1;resize();if(!quiet)toast('Graphics: '+['fast','balanced','full'][q]);try{localStorage.setItem('lowsun.q',q)}catch(e){}}
// ---------- camera: straight down like the drone shot ----------
function skyDrop(h){cam.drop={t:0,d:.62,n:3,h,k:-1};cam.y=h;document.body.classList.add('drop')}
function loadAll(x,z,R){let g=0;while(stream(x,z,R,1e9)&&g++<50);}
let hood=null,hoodT=0;
function district(){if((hoodT-=1)>0)return;hoodT=20;const[u,v]=inv(pl.x,pl.z),D=districtAt(u,v);if(D!==hood){hood=D;card('#hood',D.name,D.sub||{down:'Downtown',mix:'City blocks',res:'Residential',ind:'Industrial',old:'Old quarter',beach:'Waterfront',green:'Parkland'}[D.kind])}}
function stepCamera(dt){if(state!=='menu'){if(flying()){airCam(dt);return}if(camera.near!==8){playCam();cam.fx=undefined}skyLook(false)}const v=hyp(pl.vx,pl.vz);if(mouse.wheel){cam.zoom=clamp(cam.zoom*(1+mouse.wheel*.09),pl.car||pl.boat?.45:.4,1.75);mouse.wheel=0}
  if(state==='menu'){menuCam(dt);return}
  else{const veh=pl.car||pl.boat,L=veh?.62:.2,tx=pl.x+clamp(pl.vx*L,-24,24),tz=pl.z+clamp(pl.vz*L,-16,16);cam.cv=damp(cam.cv||0,crashView(),3.5,dt);const cv=cam.cv>.01&&heli.x!==undefined?cam.cv*.62:0;cam.x=damp(cam.x,lerp(tx,heli.x,cv),4.5,dt);cam.z=damp(cam.z,lerp(tz,heli.z,cv),4.5,dt);const Y=(1+(cam.cv||0)*.45)*(veh?(pl.boat?70:84)+Math.min(v,46)*1.1:30+(heli.on?24:0))*cam.zoom*(innerWidth<innerHeight?1.35:MOBILE?.86:1);if(cam.drop){const D=cam.drop;D.t+=dt;const st=D.t/D.d,k=Math.min(D.n-1,Math.floor(st)),f=smooth(.5,.94,st-k),y0=lerp(D.h,Y,k/D.n),y1=lerp(D.h,Y,(k+1)/D.n);cam.y=lerp(y0,y1,f);cam.x=pl.x;cam.z=pl.z;const e=Math.sin(f*PI);cam.zb=e*.32;if(k!==D.k&&f>.02){D.k=k;Snd.burst(900,.32,.35,'bandpass',.8,3600);buzz(14)}if(st>=D.n){cam.drop=null;document.body.classList.remove('drop')}}else cam.y=damp(cam.y,Y,cam.cv>.05?3.2:1.5,dt);cam.sw=damp(cam.sw||0,pl.car?clamp(pl.car.w*.045+pl.car.beta*.05,-.1,.1):0,3,dt);const want=cam.mode===1&&pl.car?pl.car.h+PI/2:cam.sw;cam.ang+=wrapA(want-cam.ang)*Math.min(1,2.4*dt)}
  riseCam(dt);cam.zb=cam.drop||Lift.on?cam.zb:damp(cam.zb||0,pl.car&&pl.car.boost?.055:slowT>0?.035:0,6,dt);post.f.uniforms.zb.value=cam.zb;post.f.uniforms.gray.value=damp(post.f.uniforms.gray.value,post.gray,3,dt);shake=Math.max(0,shake-dt*1.9);const s=shake*shake*1.6,X=cam.x+Math.sin(time*61)*s,Z=cam.z+Math.sin(time*53+2)*s,tilt=cam.mode===2?cam.y*.42:cam.mode===1?cam.y*.2:0;const ca=Math.cos(cam.ang),sa=Math.sin(cam.ang);camera.position.set(X-sa*tilt,cam.y,Z+ca*tilt);camera.up.set(sa,0,-ca);camera.lookAt(X,0,Z);camera.updateMatrixWorld();
  {const T=.62*cam.y,K=.3*cam.y;U.sq.value.set(K,T,Math.min(K,26),Math.min(T,58));if(DUBAI){const d=pl.y<3&&deckAt(pl.x,pl.z,99);U.und.value=damp(U.und.value,d&&d.y>3.6?1:0,7,dt)}}
  const hh=Math.tan(camera.fov*PI/360)*cam.y;viewR=hyp(hh,hh*camera.aspect)*(cam.mode===2?1.35:1)+4;shadowBox(viewR+8)}
function shadowBox(q){

  // shadow box follows, snapped to texels so edges never crawl
  const R=Math.ceil(q/12)*12,sc=sun.shadow.camera;if(sc.right!==R){sc.left=sc.bottom=-R;sc.right=sc.top=R;sc.near=1;sc.far=520;sc.updateProjectionMatrix()}if(!MOBILE)sun.shadow.radius=519*.02/(2*R);const tx=R*2/sun.shadow.mapSize.x,rx=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),SUN).normalize(),ry=new THREE.Vector3().crossVectors(SUN,rx);const p=new THREE.Vector3(cam.x,hAt(cam.x,cam.z),cam.z),a=Math.round(p.dot(rx)/tx)*tx,b=Math.round(p.dot(ry)/tx)*tx,c=p.dot(SUN);p.set(0,0,0).addScaledVector(rx,a).addScaledVector(ry,b).addScaledVector(SUN,c);sun.target.position.copy(p);sun.position.copy(p).addScaledVector(SUN,260);sun.target.updateMatrixWorld()}
// ---------- HUD ----------
let mapOpen=false,mapSpan=1900,mapC=null,wayRing=null;const mapMid=()=>mapC||(DUBAI&&mapSpan>16000?{x:(DXB.box[0]+DXB.box[2])/2,z:(DXB.box[1]+DXB.box[3])/2}:pl);
const dist=(x,z)=>{const d=hyp(x-pl.x,z-pl.z);return d<950?Math.round(d/10)*10+' m':(d/1000).toFixed(1)+' km'};
// a tap on the map puts the waypoint on the nearest road; a tap on the waypoint takes it away
function setWay(x,z){if(pl.way&&pl.way.u&&hyp(pl.way.x-x,pl.way.z-z)<mapSpan*.022){clearWay();return}if(DUBAI){const e=edgeAt(x,z);if(e){const q=onEdge(e.e,e.s,0);if(hyp(q[0]-x,q[1]-z)<260){x=q[0];z=q[1]}}}pl.way={x,z,u:1};gpsT=0;Snd.cash&&Snd.cash()}
let _rn=null;const roadNames=()=>_rn||(_rn=DE.filter(e=>e.n&&e.L>45&&!/Lane$/.test(e.n)).map(e=>{const q=onEdge(e,e.L/2);let a=wrapA(q[3]);if(a>PI/2)a-=PI;else if(a<-PI/2)a+=PI;return{n:e.n,x:q[0],z:q[1],a,c:e.c,L:e.L}}).sort((a,b)=>a.c-b.c||b.L-a.L));
function clearWay(){pl.way=null;gps=[];gpsT=0}
function stepWay(){const w=pl.way&&pl.way.u?pl.way:null;if(!wayRing){if(!w)return;wayRing=ringMesh([2.6,.3,1.2],5);wayRing.beam=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,26,20,1,true).translate(0,13,0),new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,.22,.8),transparent:true,opacity:.3,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));scene.add(wayRing.beam)}wayRing.visible=wayRing.beam.visible=!!w&&hyp(w.x-pl.x,w.z-pl.z)<260;if(w){const y=(ground(w.x,w.z,9).y||0)+.2;wayRing.position.set(w.x,y,w.z);wayRing.beam.position.set(w.x,y,w.z);if(hyp(w.x-pl.x,w.z-pl.z)<13){clearWay();toast('You have arrived')}}}
const hud={};
function drawHud(){const S=(k,v)=>{if(hud[k]!==v){hud[k]=v;return true}return false};
  if(S('l',pl.lives))$('#lives').innerHTML=Array.from({length:Math.max(3,pl.lives)},(_,i)=>`<svg viewBox="0 0 24 22" class="${i<pl.lives?'':'off'}"><path d="M12 21C5 15 1 11.5 1 7a5.500 5.500 0 0 1 11-1.500A5.500 5.500 0 0 1 23 7c0 4.500-4 8-11 14z"/></svg>`).join('');
  if(S('s',pl.stars+(pl.stars&&pl.seen<=0?'s':''))){$('#stars').innerHTML=!pl.stars?'':Array.from({length:5},(_,i)=>`<svg viewBox="0 0 24 24" style="--i:${i}" class="${i<pl.stars?(pl.seen>0?'on':'on lost'):''}"><path d="M12 1.500l3.200 7 7.600.8-5.700 5.100 1.600 7.500L12 18.100 5.300 21.900l1.600-7.500L1.200 9.300l7.600-.8z"/></svg>`).join('');document.body.classList.toggle('chased',pl.stars>0&&pl.seen>0)}
  // money counts up instead of jumping
  pl.shown=pl.shown??0;const df=pl.cash-pl.shown;pl.shown=Math.abs(df)<3?pl.cash:pl.shown+df*.12;if(S('c',Math.round(pl.shown)))$('#cash').textContent='$'+hud.c.toLocaleString();
  if(S('h',Math.ceil(pl.hp))){$('#hp').style.transform=$('#hpl').style.transform=`scaleX(${clamp(pl.hp/100)})`;$('#hud').classList.toggle('low',pl.hp<30)}if(S('a',Math.ceil(pl.armor))){$('#ar').style.transform=`scaleX(${clamp(pl.armor/100)})`;$('#arb').hidden=pl.armor<1}
  const w=curGun(),am=pl.ammo[w];if(S('wn',w)){{const g=$('#wi').getContext('2d');g.clearRect(0,0,252,120);g.drawImage(GPIC[w],0,0)}$('#wn').textContent=WD[w].n;anim('#wcard','sw')}
  if(S('w',am+pl.mines+(pl.mag[w]||0)+(pl.rl>0)+w)){$('#wa').textContent=w==='cargun'?'':pl.rl>0?'Reloading':pl.mag[w]+(am===Infinity?'':' / '+Math.max(0,am-pl.mag[w]))}
  const ht=Math.round((w==='cargun'?pl.gunHeat:0)*25);if(S('ht',ht+(pl.hot?'!':''))){$('#heat').hidden=!ht;$('#heat i').style.width=ht*4+'%';$('#heat i').className=pl.hot?'low':''}
  const c=pl.car;if(S('car',!!c)){document.body.classList.toggle('incar',!!c)}if(S('mt',pl.mount)){document.body.classList.toggle('mounted',!!pl.mount)}
  const nv=(c||pl.boat)&&pl.nitro<99?Math.round(pl.nitro):-1;if(S('n',nv)){$('#nit').hidden=nv<0;$('#nit i').style.width=Math.max(0,nv)+'%'}
  let o='';if(job){const J=job;o=J.obj!==undefined?J.obj:J.k==='race'?`${J.pts.length} checkpoint${J.pts.length===1?'':'s'} left`:J.k==='war'?`${J.targets.length} rival${J.targets.length===1?'':'s'} left`:J.k==='haul'?'Deliver the van':'Lose the police';if(J.left!==undefined)o+='   '+Math.floor(J.left/60)+':'+String(Math.floor(J.left%60)).padStart(2,'0')}else if(pl.stars&&pl.seen<=0)o='Stay out of sight   '+Math.ceil(COP.hide[pl.stars]-pl.search);else if(pl.way&&pl.way.u&&!pl.stars)o='Waypoint   '+dist(pl.way.x,pl.way.z);if(S('o',o)){$('#obj').textContent=o;$('#obj').classList.toggle('show',!!o)}
  const bv=job&&job.bar?job.bar:pl.bust/1.5;if(S('b',Math.round(bv*30))){$('#bust').hidden=bv<.05;$('#bust i').style.width=clamp(bv)*100+'%';$('#bust i').style.background=job&&job.bar?'#ffb04a':''}
  let tip='',nb=null;if(!pl.car&&!pl.plane&&!pl.para&&!pl.boat&&!pl.dead&&DUBAI&&(nb=nearBoat(pl.swim?3.4:4.2)))tip='B';else if(HOME&&!pl.car&&!pl.dead&&hyp(pl.x-HOME.door[0],pl.z-HOME.door[1])<1.7)tip='H';else if(Life.near)tip='U'+Life.label;else if(pl.rest)tip='UStand up';else if(pl.boat||pl.swim);else if(!pl.car&&!pl.plane&&!pl.para&&planes.some(p=>hyp(p.x-pl.x,p.z-pl.z)<8))tip='P';else if(!pl.car&&!pl.plane&&!pl.para&&!Lock.on&&!pl.dead&&!pl.anim)for(const k of cars)if(!k.dead&&hyp(k.x-pl.x,k.z-pl.z)<4.6&&k.v<9){tip='E';break}if(tip&&job&&job.car&&!job.car.open&&hyp(job.car.x-pl.x,job.car.z-pl.z)<5)tip='L';if(S('t',tip)&&tip)$('#tip span').textContent=tip[0]==='U'?tip.slice(1):tip==='P'?'Fly the plane':tip==='B'?'Drive the boat':tip==='H'?'Sleep and save':tip==='L'?'Pick the lock':'Take the car';if(S('t2',tip)){$('#tip').classList.toggle('show',!!tip);document.body.classList.toggle('near',!!tip)}
  const st=Stunt.pts>25?Stunt.name+'|'+Math.round(Stunt.pts/5)*5+'|'+Math.max(1,Math.floor(Stunt.mul)):'';if(S('st',st)){const e=$('#combo');e.classList.toggle('on',!!st);if(st){const[a,b,k]=st.split('|');$('#cn').textContent=a;$('#cp').textContent=b;if(S('sk',k)){$('#cm').textContent='×'+k;anim('#cm','sh')}}}if(st)$('#ct').style.transform=`scaleX(${clamp(Stunt.t/2.4)})`;
  if(!mapOpen||(hud.f=(hud.f||0)+1)%3===0)drawMaps()}
const AREA={park:'#4f7f3a',green:'#4f7f3a',lagoon:'#e0b48a',ind:'#5c4a6b',res:'#a06b83',lot:'#594468',sand:'#e0b48a',water:'#2a8f9e'};
let gps=[],gpsT=0;
function drawMaps(){const big=mapOpen,cv=big?$('#bigmap'):$('#mini'),x=cv.getContext('2d'),Wd=cv.width,R=Wd/2,z=big?Wd/mapSpan:1.35,rot=big?0:-cam.ang;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,Wd,Wd);x.save();x.fillStyle='#262b36';x.fillRect(0,0,Wd,Wd);x.translate(R,R);x.rotate(rot);x.scale(z,z);const all=big&&DUBAI&&mapSpan>16000,_mc=big?mapMid():pl,mcx=_mc.x,mcz=_mc.z;x.translate(-mcx,-mcz);
  const[u,v]=inv(pl.x,pl.z),ext=(big?1000:R/z*1.05)+40,[i0,i1,j0,j1]=DUBAI?[0,0,0,0]:[idxOf(VX,u-ext),idxOf(VX,u+ext),idxOf(HZ,v-ext),idxOf(HZ,v+ext)],done=new Set();
  if(DUBAI)DMAP(x,big);else for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const B=blockAt(i,j);if(done.has(B))continue;done.add(B);x.fillStyle=AREA[B.kind]||'#8d5a86';x.fill(blockPath(B));if(B.kind==='lagoon'){x.save();x.translate(B.wx,B.wz);x.scale(.62,.62);x.translate(-B.wx,-B.wz);x.fillStyle=AREA.water;x.fill(blockPath(B));x.restore()}}
  if(!DUBAI)for(const c of CELLS.values())if(c.path){for(const k in c.path)if(k!=='bld'&&k!=='sand'&&k!=='water'){x.fillStyle=AREA[k];x.fill(c.path[k])}x.fillStyle='#e6a8b0';x.fill(c.path.bld)}
  // route to the job
  const T=pl.way&&pl.way.u?pl.way:job&&(job.pts&&job.pts[0]||job.goal||job.targets&&job.targets[0])||!job&&pl.way;if(T){if(time>gpsT){gpsT=time+1;gps=roadPoints(pl.x,pl.z,T.x,T.z)}x.strokeStyle='#ff7a45';x.lineWidth=big?16:11;x.lineJoin=x.lineCap='round';x.beginPath();x.moveTo(pl.x,pl.z);for(const p of gps)x.lineTo(p[0],p[1]);x.stroke()}else gpsT=0;
  if(pl.stars&&pl.seen<=0){x.fillStyle='rgba(90,150,255,.25)';x.beginPath();x.arc(pl.lastX,pl.lastZ,75,0,TAU);x.fill()}
  x.restore();const ca=Math.cos(rot),sa=Math.sin(rot),lim=big?1e9:R-16,q=big?1.7:1.5;const dot=(a,b,r,col,edge)=>{let dx=(a-mcx)*z,dy=(b-mcz)*z,X=dx*ca-dy*sa,Y=dx*sa+dy*ca;const d=big?0:Math.max(Math.abs(X),Math.abs(Y));if(d>lim){if(!edge)return;X*=lim/d;Y*=lim/d}x.fillStyle=col;x.beginPath();x.arc(R+X,R+Y,r*q,0,TAU);x.fill();x.strokeStyle='#14171f';x.lineWidth=1.8;x.stroke()};
  Apex.map(dot,big);
  if(big){x.textAlign='center';x.font='600 22px Archivo,sans-serif';if(DUBAI){const put=[];x.font='600 '+(all?14:mapSpan>4000?17:22)+'px Archivo,sans-serif';for(const s of ZONES){const X=R+(s.x-mcx)*z,Y=R+(s.z-mcz)*z;if(X<90||X>Wd-90||Y<20||Y>Wd-10||put.some(q=>Math.abs(q[0]-X)<190&&Math.abs(q[1]-Y)<(all?22:30)||q[2]===s.name&&hyp(q[0]-X,q[1]-Y)<340))continue;put.push([X,Y,s.name]);x.lineWidth=6;x.strokeStyle='#14171fcc';x.strokeText(s.name,X,Y);x.fillStyle='#fff';x.fillText(s.name,X,Y)}}else for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const s=dsite(Math.floor((u+200)/DS)+a,Math.floor((v+200)/DS)+b);if(!s)continue;const p=W(s.u,s.v),X=R+(p[0]-pl.x)*z,Y=R+(p[1]-pl.z)*z;if(X<90||X>Wd-90||Y<20||Y>Wd-10)continue;x.lineWidth=6;x.strokeStyle='#14171fcc';x.strokeText(s.name,X,Y);x.fillStyle='#fff';x.fillText(s.name,X,Y)}}
  if(big&&DUBAI&&mapSpan<=4200){const L=roadNames(),h=mapSpan/2,put=[];x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';for(const r of L){if(Math.abs(r.x-mcx)>h||Math.abs(r.z-mcz)>h||r.c>4&&mapSpan>1900)continue;const X=R+(r.x-mcx)*z,Y=R+(r.z-mcz)*z,f=r.c<4?17:14;if(put.some(q=>hyp(q[0]-X,q[1]-Y)<(q[2]===r.n?380:74)))continue;put.push([X,Y,r.n]);x.save();x.translate(X,Y);x.rotate(r.a);x.font='600 '+f+'px Archivo,sans-serif';x.lineWidth=4;x.strokeStyle='#14171fd0';x.strokeText(r.n,0,0);x.fillStyle=r.c<4?'#ffffff':'#c9d0dc';x.fillText(r.n,0,0);x.restore()}x.textBaseline='alphabetic'}
  if(DUBAI){for(const g of GATE)if(g.i%2===0||big)dot(g.x,g.z,big?6:4.5,'#f2c230');for(const p of DOCKS)dot(p.x,p.z,5.5,'#4ad0ff');if(HOME)dot(HOME.x,HOME.z,8,'#fff27a',true)}for(const s of all?[]:DUBAI?DXB.garage:sprays())dot(s[0],s[1],5,'#25e0b0');if(!job)for(const o of offers)dot(o.x,o.z,5.5,JCOL[o.j.k],hyp(o.x-pl.x,o.z-pl.z)<330);
  for(const c of cars)if(c.role==='police'&&pl.stars)dot(c.x,c.z,4.5,Math.floor(time*4+c.id)%2?'#ff4040':'#4a7dff',true);else if(c.role==='rival'&&(c.hunt||time-(c.angry||-99)<25))dot(c.x,c.z,4.5,'#c05af8',true);if(heli.on)dot(heli.x,heli.z,5,'#fff',true);if(DUBAI&&!job&&sPos)dot(sPos.x,sPos.z,8,'#ffffff',true);if(DUBAI&&!job)for(const q of SIDES)if(q.pos)dot(q.pos.x,q.pos.z,big?8:6.5,q.done?'#8fa0b8':'#c99bff',hyp(q.pos.x-pl.x,q.pos.z-pl.z)<900);if(DUBAI)for(const p of planes)if(p!==pl.plane)dot(p.x,p.z,5,'#9fe8ff',big);if(job&&job.marks)for(const m of job.marks)dot(m[0],m[1],6,m[2],true);if(Street.cur&&Street.cur.marks)for(const m of Street.cur.marks)dot(m[0],m[1],6.5,m[2],true);if(job&&job.goal)dot(job.goal.x,job.goal.z,7,'#ff7a45',true);if(pl.way&&(!job||pl.way.u)){dot(pl.way.x,pl.way.z,big?9:7,'#ff7a45',true);if(big&&pl.way.u){const X=R+(pl.way.x-mcx)*z,Y=R+(pl.way.z-mcz)*z;x.fillStyle='#fff';x.beginPath();x.arc(X,Y,5,0,TAU);x.fill();x.font='600 24px Archivo,sans-serif';x.textAlign='center';x.lineWidth=6;x.strokeStyle='#14171f';const t=dist(pl.way.x,pl.way.z);x.strokeText(t,X,Y-24);x.fillStyle='#ffb38f';x.fillText(t,X,Y-24)}}if(big){const w=pl.way&&pl.way.u;$('#mwc').hidden=$('#mwt2').hidden=!w;if(w)$('#mwt2').textContent='Taxi there, $'+Math.min(Taxi.fare(),pl.cash);const t=w?'Waypoint '+dist(pl.way.x,pl.way.z)+' away':(MOBILE?'Tap':'Click')+' the map to set a waypoint. Drag to look around.';if($('#mwt').textContent!==t)$('#mwt').textContent=t}for(const p of peds)if((p.k==='gang'||p.k==='guard')&&!p.down&&hyp(p.x-pl.x,p.z-pl.z)<70)dot(p.x,p.z,3.5,p.mad?'#ff4040':'#c9a24a');if(job&&job.pts)job.pts.forEach((p,i)=>{if(i<1||big)dot(p.x,p.z,i?4:7,'#ff7a45',i<1)});
  x.save();x.translate(R+(pl.x-mcx)*z,R+(pl.z-mcz)*z);x.rotate((pl.car?pl.car.h:pl.h)+rot);x.fillStyle='#fff';x.strokeStyle='#14171f';x.lineWidth=2;x.beginPath();x.moveTo(10*q,0);x.lineTo(-7*q,7*q);x.lineTo(-3*q,0);x.lineTo(-7*q,-7*q);x.closePath();x.fill();x.stroke();x.restore()}
// ---------- per-car effects ----------
function carFx(dt){for(const c of cars){if(c.burning){c.burning-=dt;fire(c.x+Math.cos(c.h)*c.hl*.6+rr(-.5,.5),c.y+1,c.z+Math.sin(c.h)*c.hl*.6+rr(-.5,.5),1);if(Math.random()<.5)smoke(c.x+Math.cos(c.h)*c.hl*.6,c.y+1.300,c.z+Math.sin(c.h)*c.hl*.6,.12,1.300,c.vx*.3,c.vz*.3);if(c.burning<=0){c.burning=0;c.blow()}}
    const near=hyp(c.x-cam.x,c.z-cam.z)<viewR+10;if(!near)continue;if(c.dead){if(time-c.deadT<14&&Math.random()<dt*16){smoke(c.x+rr(-1,1),c.y+1,c.z+rr(-1,1),.13,1.500);if(time-c.deadT<8)fire(c.x+rr(-1.500,1.500),c.y+.7,c.z+rr(-.7,.7),1.100)}continue}
    const hf=c.hp/c.max;if(hf<.5&&c.role&&Math.random()<dt*(hf<.25?22:9)){smoke(c.x+Math.cos(c.h)*c.hl*.7,c.y+1,c.z+Math.sin(c.h)*c.hl*.7,hf<.25?.16:.55,.7,c.vx*.4,c.vz*.4)}
    const s=Math.sin(c.h),k=Math.cos(c.h);if(c.skid>.18&&!c.air){const g=ground(c.x,c.z),grass=g.slip>0;for(const f of[-1,1])for(const e of[-1,1]){if(f>0&&c.skid<.6)continue;const lx=f*c.hl*.62,lz=e*(c.hw-.14),x=c.x+lx*k-lz*s,z=c.z+lx*s+lz*k,i=(f>0?2:0)+(e>0?1:0);const T=c.tr||(c.tr=[]);if(T[i])Skid.add(T[i][0],T[i][1],x,z,.24,Math.min(.6,c.skid*.65)*(grass?.6:1),g.y+.03);T[i]=[x,z];if(Math.random()<c.skid*dt*26){if(grass)dust(x,z,1,.8,[.5,.33,.2]);else FX.emit(x,.3,z,c.vx*.2+rr(-.6,.6),rr(.4,1),c.vz*.2+rr(-.6,.6),rr(.6,1.300),.7,3,.86,.68,.62,.2*c.skid+.06,0,0,1)}}}else c.tr=null}
  for(let i=water.length-1;i>=0;i--){const w=water[i];w.t-=dt;if(w.t<0){water.splice(i,1);continue}for(let k=0;k<2;k++)FX.emit(w.x,.5,w.z,rr(-1.500,1.500),rr(8,11),rr(-1.500,1.500),rr(.8,1.300),.5,1.900,.8,.86,.95,.4,0,14,.3)}
  for(const{p:f}of FOUNTS)if(hyp(f[0]-cam.x,f[2]-cam.z)<viewR+10&&Math.random()<dt*40){const a=rr(0,TAU);FX.emit(f[0],f[1],f[2],Math.cos(a)*1.900,rr(3,4.500),Math.sin(a)*1.900,.8,.3,.8,1,.9,.85,.35,0,11,.2)}}
// ---------- main loop ----------
let acc=0,popT=0;
function update(dt){time+=dt;stream(cam.x,cam.z,viewR+(MOBILE?48:64),MOBILE?3.5:4,state==='play'?pl.vx:0,state==='play'?pl.vz:-5);U.time.value=time;U.see.value=state!=='play'||flying()||cam.drop||Lift.on?0:pl.car||pl.boat?4.6:2.7;U.pl.value.set(state==='menu'?1e6:pl.x,pl.z);
  if(state==='play'){if(!pl.dead)controls(dt);else if(time-pl.dead>2.6)respawn();police(dt);stepJobs(dt);stepBrains(dt);Stunt.step(dt);stepTheft(dt);if(!cam.drop)district()}
  for(const c of[...cars]){if(c.dead||c.burning&&c.role!=='player')c.thr=0;else if(c.role==='traffic')driveTraffic(c,dt);else if(c.role==='police'){if(pl.stars){if(c.route)c.route=null;drivePolice(c,dt)}else if(c.route)driveTraffic(c,dt);else drivePolice(c,dt)}else if(c.role==='rival')driveRival(c,dt);else if(c.ai)c.ai(c,dt)}
  const n=2,h=dt/n;for(let i=0;i<n;i++){for(const c of cars)c.step(h);collide()}
  for(const b of boats)if(state==='menu')b.sync(dt);stepSea(dt);stepService(dt);stepHome(dt);stepWay();if(pl.car){pl.dist=(pl.dist||0)+pl.car.v*dt;pl.x=pl.car.x;pl.z=pl.car.z}
  stepPeds(dt);stepPlanes(dt);if(typeof stepStory==='function')stepStory(dt);stepShots(dt);stepHeli(dt);stepDebris(dt);stepPicks(dt);carFx(dt);stepLife(dt);if(DUBAI)Wild.step(dt);FX.step(dt);Flash.step(dt);for(let i=burns.length-1;i>=0;i--){const b=burns[i];b.t-=dt;if(b.t<0){burns.splice(i,1);continue}if(Math.random()<dt*22){const a=rr(0,TAU),q=b.r*Math.sqrt(Math.random());fire(b.x+Math.cos(a)*q,.4,b.z+Math.sin(a)*q,1.1)}if(Math.random()<dt*7)smoke(b.x+rr(-1,1),1.6,b.z+rr(-1,1),.15,1.5,.8,.5)}updateSignals(time);pl.flash=Math.max(0,(pl.flash||0)-dt*2.4);
  popT-=dt;if(popT<0){popT=.2;populate();restoreProps()}
  for(const k in pressed)delete pressed[k]}
let paint=0;
function menuKeys(){if((pressed.Tab||pressed.KeyB)&&state==='play')Phone.open();delete pressed.Tab;delete pressed.KeyB;if(pressed.Escape&&Phone.on){Phone.open(false);delete pressed.Escape}if(pressed.KeyC||pressed.KeyT||pressed.KeyO||pressed.KeyY)paint=90;if(pressed.KeyM&&state==='play'){mapOpen=!mapOpen;mapC=null;$('#mapwrap').hidden=!mapOpen}if(pressed.KeyT){setLook((look+1)%3);toast(LOOKS[look].n)}if(pressed.KeyC){cam.mode=(cam.mode+1)%3;toast(['Drone view','Drone turns with you','Tilted view'][cam.mode])}if(pressed.KeyN)Snd.mute();if(pressed.KeyY){setRain(!rain);toast(rain?'Rain':'Clear sky')}if(pressed.KeyO)setQuality((quality+1)%3);if(pressed.KeyL){setLens((LENS.mode+1)%3);paint=90}if((pressed.KeyP||pressed.Escape)&&(state==='play'||state==='pause')){state=state==='play'?'pause':'play';$('#pause').hidden=state==='play';$('#apexStart').hidden=!DUBAI||!!job||!pl.car}if(pressed.Enter&&state==='menu')begin();for(const k of['KeyL','KeyM','KeyT','KeyC','KeyN','KeyY','KeyO','KeyH','KeyP','Escape','Enter'])delete pressed[k]}
function liftCam(){const p=pl.plane||pl;camH=flying()?hAt(p.x,p.z):hAt(cam.x,cam.z);U.ch&&(U.ch.value=camH);if(!camH)return;camera.position.y+=camH;camera.updateMatrixWorld()}
function render(dt){dirtFlush();for(const c of cars)c.sync(dt);for(const b of boats)if(hyp(b.x-cam.x,b.z-cam.z)<viewR+40||flying())b.sync(dt);for(const b of BOATS){b.o.position.y=WATER+.1*Math.sin(time+b.t);b.o.rotation.z=.03*Math.sin(time*.8+b.t);b.o.updateMatrix()}stepLook(dt);stepCamera(dt);liftCam();stepLens(dt);drawPeople(dt);drawPlanes(dt);drawTalk();drawWheels();drawLife();drawTracers();Skid.flush();FX.flush();post.f.uniforms.hurt.value=Math.max(pl.flash*.5,pl.dead?.8:pl.hp<30?.25+.1*Math.sin(time*5):0)*(state==='play'?1:0);post.draw();if(state!=='menu'){drawHud();Fly.draw();if(Phone.on)Phone.tick()}}
function swapCity(){try{localStorage.setItem('lowsun.map',DUBAI?'endless':'dubai')}catch(e){}save();location.reload()}
let last=0,slow=0,frames=0;
let syncDriveTouch;
function frame(t){requestAnimationFrame(frame);const raw=(t-last)/1000;last=t;const dt=Math.min(raw,.05);pollPad();if(Apex.input())return;menuKeys();if(touch.on)syncDriveTouch();if(state==='pause'){if(paint-->0)render(1/30);return}
  // step the simulation at 60 Hz whatever the display does
  slowT=Math.max(0,slowT-dt);acc+=dt*(slowT>0?.32:1);let k=0;while(!Apex.blocked()&&acc>=1/60&&k<4){update(1/60);acc-=1/60;k++}if(k===4)acc=0;render(dt);audio(dt);
  if(raw<.5){slow=lerp(slow,raw,.03);if(++frames>240){if(slow>1/38&&autoQ>(MOBILE?.5:.6)){autoQ-=.13;resize();frames=100}else if(slow>1/30&&quality>0&&autoQ<=.61){setQuality(quality-1,true);frames=0}else frames=200}}}
function begin(){Snd.start();if(!window.HOLD){$('#wipe').classList.remove('go');void $('#wipe').offsetWidth;$('#wipe').classList.add('go')}setTimeout(start,window.HOLD?0:420)}
function start(){$('#menu').hidden=true;$('#over').hidden=true;$('#hud').hidden=false;state='play';pl.t0=time;pl.rest=null;pl.owe=0;post.gray=0;pl.anim=null;pl.sit=0;hideDoor();hood=null;pl.mount=false;pl.mt=0;pl.shown=0;setRain(false);Object.assign(pl,{lives:3,cash:0,hp:100,armor:0,heat:0,stars:0,dead:0,inv:3,nextLife:10000,mines:2,nitro:100,w:0,kills:0,car:null,bust:0,seen:0,search:0,vx:0,vz:0});pl.ammo={pistol:Infinity,smg:160,shotgun:18,rifle:90,rocket:4,cargun:Infinity};pl.mag={pistol:12,smg:32,shotgun:6,rifle:30,rocket:1};pl.rl=0;pl.gunHeat=0;pl.carW=0;if(job)endJob(false);for(const c of[...cars])c.remove();peds.length=0;const H=homeSpot();pl.x=H.w[0];pl.z=H.w[1];pl.way=null;pl.plane=null;pl.para=null;for(const p of[...planes])p.remove();for(const b of[...boats])if(b.own||b.ai)b.remove();pl.boat=null;pl.swim=false;Bank.apply();resetLeads();homeSeen=1;pl.shown=pl.cash;pl.bag=false;pl.y=.15;pl.act=null;pl.busy=0;pl.fell=false;pl.done=pl.bestStunt=pl.dist=0;Stunt.reset();Lock.stop();playCam();cam.x=pl.x;cam.z=pl.z;cam.zoom=1;const H0=MOBILE?210:300;loadAll(pl.x,pl.z,MOBILE?190:260);
  const g0=myCars[0],c=new Car(g0&&HOME?g0.t:'sport',H.c[0],H.c[1],H.h,g0&&HOME?g0.hex:0xf0541e);if(g0&&HOME){g0.car=c;c.keep=g0}pl.last=c;skyDrop(H0);populate(true);for(const q of[...cars])if(q!==c&&q.slot&&hyp(q.x-c.x,q.z-c.z)<21){q.slot.used=time+60;q.remove()}offers.forEach(o=>placeOffer(o));storyMark();if(DUBAI&&chapter<STORY.length)pl.way={x:sPos.x,z:sPos.z};toast(DUBAI?(chapter>=STORY.length?'The city is yours. Your phone lists the jobs':MOBILE?'Take your car and follow the line on the map':'Take your car and follow the line on the map. This is your home'):'Take the orange car. Your phone lists the jobs')}
async function boot(){const step=async(p,t)=>{$('#bar i').style.width=p+'%';$('#ltext').textContent=t;await new Promise(r=>setTimeout(r,30))};
  try{renderer=new THREE.WebGLRenderer({canvas:$('#c'),antialias:false,powerPreference:'high-performance'})}catch(e){$('#ltext').textContent='This browser could not start 3D graphics (WebGL). Turn on hardware acceleration and reload.';return}
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=MOBILE?THREE.PCFShadowMap:THREE.BasicShadowMap;renderer.toneMapping=THREE.NoToneMapping;renderer.info.autoReset=true;
  scene3=new THREE.Scene();scene3.background=new THREE.Color(0x0a1626);camera=new THREE.PerspectiveCamera(38,innerWidth/innerHeight,8,900);
  await step(12,'Mixing asphalt and paint');await loadPhotos();buildTextures();buildMaterials();if(DUBAI){dubaiMats();streetMats();outbackMats()}await step(38,'Growing palm trees');buildProps();if(DUBAI){buildStreet();lifeProps()}await step(50,'Laying out the streets');initCity(scene3);greenMats();growTrees();if(DUBAI)outbackProps();U.rk.value=DUBAI?1:0;if(DUBAI)initDubai();if(DUBAI){initSea();initHome();Wild.init()}initLife();await step(80,'Letting the sun drop');
  sun=new THREE.DirectionalLight(0xffffff,6);sun.castShadow=true;sun.shadow.bias=-.0002;sun.shadow.normalBias=.05;sun.shadow.radius=1.500;scene=scene3;scene.fog=new THREE.FogExp2(0xffb080,0);scene.add(sun,sun.target);hemi=new THREE.HemisphereLight(0xffffff,0xffffff,1);scene.add(hemi);scene.environment=skyEnv();
  FX.init(scene);Flash.init(scene);Skid.init(scene);initHeli();initBeams();People.init(scene);initWheels();initTracers();Rain.init();initMarker();initPost();setLook(0,true);try{pl.best=+localStorage.getItem('lowsun.best')||0;const q=localStorage.getItem('lowsun.q');if(q!==null)quality=+q;else if(MOBILE)quality=0}catch(e){}setQuality(quality,true);
  await step(86,'Building the first blocks');{const w=homeSpot().w;cam.x=pl.x=w[0];cam.z=pl.z=w[1]}pl.inv=1e9;state='menu';loadAll(cam.x,cam.z,150);initJobs();initSides();populate(true);menuScene();gunPics();for(let i=0;i<40&&!People.types.hero.m.material.map.image;i++)await new Promise(q=>setTimeout(q,50));loadLeads();leadPics();if(DUBAI)castPics();for(let i=0;i<30;i++)update(1/60);render(1/60);if(pl.best)$('#best').textContent='Best run $'+pl.best.toLocaleString();Menu.show('leads');$('#load').hidden=true;$('#menu').hidden=false;window.READY=true;if(!window.HOLD)requestAnimationFrame(t=>{last=t;frame(t)})}
addEventListener('resize',()=>post&&resize());$('#c').addEventListener('mousedown',e=>{if(e.button===0)mouse.down=true;if(e.button===2)pressed.KeyX=true;if(!MOBILE)touch.on=false});addEventListener('mouseup',()=>mouse.down=false);
$('#go').onclick=begin;$('#dlg').onclick=()=>Dlg.skip();$('#cback').onclick=()=>{$('#credits').hidden=true;state='play'};$('#again').onclick=begin;$('#resume').onclick=()=>{state='play';$('#pause').hidden=true};document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play'){state='pause';$('#pause').hidden=false;if(Snd.ctx)Snd.ctx.suspend()}else if(Snd.ctx)Snd.ctx.resume()});
// touch: left thumb steers, right side buttons
{
  const z=$('#sz'),st=$('#stick'),n=$('#nub'),rail=$('#pedal'),knob=$('#pedalKnob');
  let id=null,ox=0,oy=0,pid=null,mid=0,span=1,car=null;
  const steer=t=>{
    const dx=t.clientX-ox,dy=car?0:t.clientY-oy;
    const k=1/Math.max(46,hyp(dx,dy));
    touch.mx=dx*k;touch.my=dy*k;
    n.style.transform='translate('+touch.mx*46+'px,'+touch.my*46+'px)';
  };
  const center=()=>{
    id=null;touch.mx=touch.my=0;n.style.transform='';
    st.style.left=st.style.bottom='';st.classList.remove('d');
  };
  const release=()=>{
    pid=null;touch.pedal=0;touch.braking=false;
    knob.style.transform='';rail.removeAttribute('data-mode');
  };
  const reset=()=>{
    center();release();touch.hb=touch.nitro=false;
    for(const b of document.querySelectorAll('#tb .car.d'))b.classList.remove('d');
  };
  const active=()=>!Apex.blocked()&&state==='play'&&!Phone.on&&!mapOpen&&!cam.drop;
  syncDriveTouch=()=>{
    const next=active()?pl.car:null;
    if(car!==next||(!active()&&(id!==null||pid!==null))){reset();car=next}
  };
  addEventListener('blur',reset);
  addEventListener('resize',reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
  addEventListener('touchstart',()=>{if(!touch.on){touch.on=true;document.body.classList.add('touch')}},{passive:true});
  // Each surface owns one finger until release, even when the thumbs cross.
  function bindAxis(el,owner,start,move,end){
    el.addEventListener('touchstart',e=>{
      e.preventDefault();syncDriveTouch();
      if(active()&&owner()===null)start(e.changedTouches[0]);
    },{passive:false});
    el.addEventListener('touchmove',e=>{
      e.preventDefault();for(const t of e.changedTouches)if(t.identifier===owner())move(t);
    },{passive:false});
    for(const type of ['touchend','touchcancel'])el.addEventListener(type,e=>{
      for(const t of e.changedTouches)if(t.identifier===owner())end();
    });
  }
  bindAxis(z,()=>id,t=>{
    id=t.identifier;ox=t.clientX;oy=t.clientY;
    st.style.left=ox-58+'px';st.style.bottom=innerHeight-oy-58+'px';st.classList.add('d');steer(t);
  },steer,center);
  function pedal(t){
    if(!car||car!==pl.car){release();return}
    const y=clamp((mid-t.clientY)/span,-1,1),a=clamp((Math.abs(y)-.09)/.91);
    if(y<-.09&&touch.pedal>=0)touch.braking=car.vx*Math.cos(car.h)+car.vz*Math.sin(car.h)>.35;
    if(y>=-.09)touch.braking=false;
    touch.pedal=Math.sign(y)*a*(.48+.52*a);
    knob.style.transform='translateY('+(-y*span)+'px)';
    rail.dataset.mode=a===0?'coast':y>0?'gas':touch.braking?'brake':'reverse';
  }
  bindAxis(rail,()=>pid,t=>{
    if(!car)return;
    const box=rail.getBoundingClientRect();
    pid=t.identifier;mid=box.top+box.height/2;span=Math.max(1,box.height/2-17);pedal(t);
  },pedal,release);
  let fid=null,fx=0,fy=0;for(const b of document.querySelectorAll('#tb button,#top [data-k]')){const k=b.dataset.k;b.addEventListener('touchstart',e=>{e.preventDefault();b.classList.add('d');if(k==='fire'){const t=e.changedTouches[0];fid=t.identifier;fx=t.clientX;fy=t.clientY;touch.aim=null;touch.fire=true}else if(k==='hb'||k==='nitro')touch[k]=true;else if(k==='roll')pressed.Space=true;else pressed[k]=true},{passive:false});
    if(k==='fire')b.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches)if(t.identifier===fid){const dx=t.clientX-fx,dy=t.clientY-fy;if(hyp(dx,dy)>16)touch.aim=Math.atan2(dy,dx)}},{passive:false});
    const up=()=>{b.classList.remove('d');if(k==='fire'){touch.fire=false;touch.aim=null}else if(k in touch)touch[k]=false};b.addEventListener('touchend',up);b.addEventListener('touchcancel',up)}
  const mz=q=>{const L=[1000,1900,4200,9000,16500];mapSpan=L[clamp(L.indexOf(mapSpan)+q,0,4)];$('#mz0').disabled=mapSpan===1000;$('#mz1').disabled=mapSpan===16500};for(const[i,q]of[['#mz0',-1],['#mz1',1]])$(i).addEventListener('click',e=>{e.stopPropagation();mz(q)});$('#mapwrap').addEventListener('wheel',e=>{e.stopPropagation();mz(Math.sign(e.deltaY))},{passive:true});{const M=$('#bigmap'),at=e=>{const b=M.getBoundingClientRect(),k=mapSpan/b.width,c=mapMid();return[c.x+(e.clientX-b.left-b.width/2)*k,c.z+(e.clientY-b.top-b.height/2)*k]},P=new Map();let mv=0,pd=0;
    M.addEventListener('pointerdown',e=>{M.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===1)mv=0;else mv=99;pd=0});
    M.addEventListener('pointermove',e=>{const o=P.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size>1){const[a,b]=[...P.values()],d=hyp(a[0]-b[0],a[1]-b[1]);if(!pd)pd=d;else if(d>pd*1.35){mz(-1);pd=d}else if(d<pd*.74){mz(1);pd=d}return}mv+=Math.abs(dx)+Math.abs(dy);if(mv<9)return;const k=mapSpan/M.getBoundingClientRect().width,c=mapMid();mapC={x:c.x-dx*k,z:c.z-dy*k}});
    const up=e=>{if(!P.delete(e.pointerId))return;if(e.type==='pointerup'&&!P.size&&mv<9){const q=at(e);setWay(q[0],q[1])}};M.addEventListener('pointerup',up);M.addEventListener('pointercancel',up);
    for(const[i,f]of[['#mwc',clearWay],['#mwm',()=>{mapC={x:pl.x,z:pl.z};if(mapSpan>9000)mz(-1)}],['#mwx',()=>{pressed.KeyM=true}]])$(i).addEventListener('click',e=>{e.stopPropagation();f()});$('#mapwrap').addEventListener('click',e=>{if(e.target.id==='mapwrap')pressed.KeyM=true})}
  $('#pback').onclick=()=>Phone.go('');$('#phonex').onclick=()=>Phone.open(false);for(const b of document.querySelectorAll('[data-ph]'))b.onclick=()=>Phone.open();$('#sw').onclick=()=>switchLead();$('#mini').onclick=()=>{if(touch.on)pressed.KeyM=true};$('#wcard').onclick=()=>{pressed[pl.car?'KeyV':'KeyQ']=true};$('#mwt2').onclick=e=>{e.stopPropagation();pressed.KeyM=true;setTimeout(()=>Taxi.go(),60)};Menu.init();if(MOBILE){touch.on=true;document.body.classList.add('touch')}
  for(const b of document.querySelectorAll('.set button'))b.onclick=()=>{pressed[b.dataset.k]=true}
  window.appBack=()=>{if(mapOpen){pressed.KeyM=true;return'ok'}if(Phone.on){Phone.open(false);return'ok'}if(state==='play'){pressed.KeyP=true;return'ok'}return'exit'};window.appHide=()=>{if(state==='play'){state='pause';$('#pause').hidden=false}save()}}
boot();
