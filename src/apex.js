'use strict';
// Optional street trial. All rewards at risk belong to this run alone.
const Apex=(()=>{
  const $a=id=>document.getElementById(id);
  const panel=$a('apexPanel'),hudEl=$a('apexHud'),bank=$a('apexBank'),cut=$a('apexCut');
  const key='lowsun.apex.v1';
  let dry=0,record=null,run=null,course=null;
  try{
    dry=Number(localStorage.getItem(key+'.dry'))||0;
    const r=JSON.parse(localStorage.getItem(key));
    if(r?.points?.length===9&&r.start&&Array.isArray(r.trace)&&Array.isArray(r.splits))record=r;
  }catch{}
  const kits=[
    ['Flywheel','Drift to fill nitro. Boost gates pay double.'],
    ['Roll cage','Protect your stash from one hard crash. Double brake bonuses.'],
    ['Flow','Coast gates add 3 seconds. Wider perfect window.']
  ];
  const types=[
    ['BOOST','Hold nitro','#ff9958',[2.5,.65,.18]],
    ['BRAKE','Slow below 55 km/h','#66ddff',[.12,1.7,2.4]],
    ['COAST','Release gas & brake','#8bffc5',[.2,2.3,1.1]]
  ];
  const sequence=[2,0,1,-1,2,1,0,2,0];
  const copyStart=c=>({x:c.x,y:c.y,z:c.z,h:c.h});
  function plot(c){
    // Sample a connected path from the city's own lane graph. Reject short loops.
    for(let attempt=0;attempt<18;attempt++){
      const s=roadSpotD(0,attempt<10?55:110,c.x,c.z,q=>q.e.c>1&&Math.abs(q.y-c.y)<5);
      if(!s)continue;
      const route=new DRoute(s.i,s.j,0,s.lane,s.t),points=[];
      let length=0,last=0;
      for(let i=1;i<850&&points.length<9;i++){
        if(i>=route.p.length-1){if(route.end)break;route.more()}
        const p=route.p[i],prev=route.p[i-1];
        if(!p||!prev)break;
        length+=hyp(p.x-prev.x,p.z-prev.z);
        if(length-last<140||hyp(p.x-c.x,p.z-c.z)<65||points.some(q=>hyp(p.x-q.x,p.z-q.z)<48))continue;
        points.push({x:p.x,z:p.z,y:p.y||0});last=length;
      }
      if(points.length===9)return {points,start:copyStart(c),limit:Math.ceil(length/12)+24,trace:[],splits:[],progress:0};
    }
    return null;
  }
  function show(title,sub,options,progress){
    panel.replaceChildren();
    const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;panel.append(el);return el};
    add('small','DUBAI   /   APEX RUN');add('h2',title);add('p',sub);
    if(progress!==undefined){
      const bar=add('div','');bar.className='apexProgress';
      bar.style.setProperty('--done',progress/9*100+'%');
      bar.style.setProperty('--best',course.progress/9*100+'%');
    }
    const grid=add('div','');grid.className='apexChoices';
    for(const [name,hint,fn] of options){
      const b=document.createElement('button'),line=document.createElement('span');
      b.textContent=name;line.textContent=hint;b.append(line);grid.append(b);
      b.onclick=()=>{panel.hidden=true;fn()};
    }
    panel.hidden=false;grid.firstChild.focus({preventScroll:true});
    for(const k in pressed)delete pressed[k];
    mouse.down=false;
    if(touch.on)syncDriveTouch();
  }
  function available(){
    const c=pl.car;
    return DUBAI&&!job&&c&&!pl.dead&&!pl.anim&&!pl.stars&&!c.air&&!c.flip&&!c.burning&&!c.dead&&!c.sunk&&!cam.drop;
  }
  function open(){
    if(Phone.on)Phone.open(false);
    if(state==='pause'){state='play';$a('pause').hidden=true}
    if(mapOpen){mapOpen=false;$a('mapwrap').hidden=true}
    if(!available()){toast('Apex Run',true,'Drive a car on a Dubai road with no job or wanted stars');return}
    const c=pl.car;
    if(record&&hyp(c.x-record.start.x,c.z-record.start.z)<18&&Math.abs(c.y-record.start.y)<5)course=record;
    else course=plot(c);
    if(!course){toast('Move closer to a main road');return}
    choose();
  }
  function choose(){
    show('Choose your setup','9 gates. Cross wide for $40 or match the cue inside the coloured core for $120. Bank before a crash. Bank on the bright mark for +50%. Three cores unlock 10s of overdrive.',
      [...kits.map(([name,hint],i)=>[name,hint,()=>begin(i)]),['Cancel','Return to the street',()=>{}]]);
  }
  function ghostCar(){
    const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:0x66edff,transparent:true,opacity:.32,depthWrite:false});
    for(const [w,h,d,x,y] of [[4.4,.68,1.9,0,.52],[2.25,.56,1.62,-.2,1.14],[.17,.2,1.75,2.16,.79]]){
      const block=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);block.position.set(x,y,0);g.add(block);
    }
    g.visible=false;scene.add(g);return g;
  }
  function begin(kit){
    if(!available())return;
    const c=pl.car,p=course.start;
    if(hyp(c.x-p.x,c.z-p.z)>12)loadAll(p.x,p.z,130);
    Object.assign(c,p,{vx:0,vz:0,vy:0,w:0,steer:0,thr:0,st:0,boost:false,roll:0,pitch:0,rv:0,pv:0});
    Object.assign(pl,{x:p.x,y:p.y,z:p.z,vx:0,vz:0,way:null});
    cam.x=p.x;cam.z=p.z;cam.fx=undefined;gpsT=0;
    pl.inv=Math.max(pl.inv,1.5);
    offers.forEach(q=>q.m.visible=false);if(sMark)sMark.visible=false;
    const J=job={k:'race',apex:true,n:'Apex Run',pts:course.points.slice(),left:course.limit,t:0,m:ringMesh([.6,.85,1],13)};
    run={kit,c,trace:[],splits:[],elapsed:0,stash:0,banked:0,chain:0,guard:kit===1,over:0,miss:0,lastCrash:-10,
      core:ringMesh([1,1,1],1),ghost:ghostCar(),msg:'',until:0,previous:Infinity};
    hudEl.hidden=false;document.body.classList.add('apexLive');
    next();message('Wide $40  /  Core $120',2.5);
  }
  function message(s,t=1.65){run.msg=s;run.until=run.elapsed+t}
  function next(){
    const a=run,i=9-job.pts.length,p=job.pts[0];
    nextPt();gpsT=0;
    a.type=sequence[i];a.radius=[7,7,6,13,6,5,5,4,4][i];
    a.previous=Infinity;a.warn=false;
    job.m.position.y=p.y+.32;
    a.core.position.set(p.x,p.y+.39,p.z);
    a.core.scale.set(a.radius,1,a.radius);
    const rgb=types[a.type]?.[3]||[1,1,1];
    a.core.material.color.setRGB(...rgb);a.core.children[0].material.color.setRGB(...rgb).multiplyScalar(.22);
    a.core.visible=a.type!==-1;
    a.core.children[0].scale.y=.38;a.core.children[0].position.y=.95;
    cut.hidden=![2,5,7].includes(i);
    cut.disabled=true;
  }
  function crash(){
    const a=run;
    if(!a||a.elapsed-a.lastCrash<1||!a.stash)return;
    a.lastCrash=a.elapsed;
    if(a.over>0){message('Overdrive protected your stash');return}
    if(a.guard){a.guard=false;message('Roll cage used');return}
    message('Crash  /  Lost $'+a.stash);a.stash=a.chain=0;
  }
  function collect(final=false){
    const a=run;
    if(!a||!a.stash)return;
    const perfect=!final&&Math.abs(a.elapsed%1.6-1.2)<(a.kit===2?.10:.055);
    const amount=Math.round(a.stash*(perfect?1.5:1));
    pay(amount);a.banked+=amount;a.stash=a.chain=0;bank.disabled=true;
    message((perfect?'Perfect!  +$':'Banked  $')+amount);
    Snd.tone(540,perfect?1600:890,.16,.12,'triangle');buzz(perfect?42:14);
  }
  function advance(skipped=false){
    const a=run,J=job,c=a.c,i=9-J.pts.length;
    const matched=a.type===0?c.boost:a.type===1?c.v<55/3.6:!c.hb&&!c.boost&&Math.abs(c.thr)<.1;
    const rest=a.type<0,hit=!skipped&&!rest&&a.bestD<=a.radius&&matched;
    let text='';
    if(rest){
      pl.nitro=Math.min(100,pl.nitro+30);J.left+=6;text='Pit gate  /  +6s  +30 nitro';
    }else if(skipped){text='Bypass  /  Gate skipped';a.chain=0}
    else{
      a.chain=hit?a.chain+1:0;
      let prize=hit?120:40;
      if(hit&&a.kit===a.type&&a.type!==2)prize*=2;
      if(hit&&a.kit===2&&a.type===2)J.left+=3;
      prize+=Math.min(5,Math.max(0,a.chain-1))*40;
      if(hit&&a.chain===3){a.over=10;pl.nitro=100}
      if(hit){
        if(++dry>=30||Math.random()<.05){prize+=300;text='Lucky gate  /  ';dry=0}
        try{localStorage.setItem(key+'.dry',dry)}catch{}
      }
      a.stash+=prize;
      text+=(hit?'Core x'+a.chain:'Wide')+'  +$'+prize;
      if(!hit)pl.nitro=Math.min(100,pl.nitro+Math.min(24,++a.miss*8));
      else a.miss=0;
    }
    a.splits.push(+a.elapsed.toFixed(2));
    const old=course.splits[i];
    a.delta=old==null?'':((a.elapsed-old)>0?'+':'')+(a.elapsed-old).toFixed(1)+'s';
    message(text);Snd.tone(425+75*a.chain,810+100*a.chain,.14,.1,'triangle');
    J.pts.shift();
    if(!J.pts.length){collect(true);endJob(true);return}
    next();
  }
  function bypass(){
    if(state!=='play'||Phone.on||mapOpen||!run||cut.hidden||cut.disabled||pl.nitro<40||pl.car!==run.c)return;
    pl.nitro-=40;advance(true);
  }
  function ghost(a,c){
    const f=a.elapsed*20,i=Math.floor(f),p=course.trace[i],q=course.trace[i+1];
    a.ghost.visible=!!(p&&q);
    if(p&&q){
      a.ghost.position.set(...[0,1,2].map(j=>lerp(p[j],q[j],f-i)));
      a.ghost.rotation.y=-p[3]-wrapA(q[3]-p[3])*(f-i);
    }
    if(a.trace.length<=i)a.trace.push([c.x,c.y,c.z,c.h].map(v=>Math.round(v*1000)/1000));
  }
  function step(dt){
    const a=run,c=a.c,J=job;
    if(c!==pl.car||c.dead||c.sunk||pl.dead){J.why='Car lost';return endJob(false)}
    a.elapsed+=dt;ghost(a,c);
    if(a.over>0){pl.nitro=100;a.over=Math.max(0,a.over-dt)}
    if(a.kit===0&&c.skid>.3&&c.v>7&&!c.boost)pl.nitro=Math.min(100,pl.nitro+dt*14);
    const i=9-J.pts.length,p=J.pts[0],d=hyp(c.x-p.x,c.z-p.z),dy=Math.abs(c.y-p.y);
    if(d<46&&!a.warn){a.warn=true;Snd.tone(390,570,.1,.09,'triangle')}
    // Let the driver reach the inner gate before judging a wide pass.
    if(d<=13&&dy<5){
      a.bestD=Math.min(a.previous,d);
      if(d<=a.radius||d>a.previous+.001||c.v<.3&&d>=a.previous)return advance();
    }else if(a.previous<=13&&dy<5){a.bestD=a.previous;return advance()}
    a.previous=dy<5?d:Infinity;
    cut.disabled=pl.nitro<40||d<20||d>115;
    if(pressed.KeyK&&!Phone.on&&!mapOpen)collect();
    if(pressed.KeyU&&!cut.hidden&&!cut.disabled)return bypass();
    const type=types[a.type];
    J.obj=(i+1)+'/9  '+(type?type[1]+' / '+a.radius+'m':'Pit gate')+'  '+Math.ceil(d)+'m';
    const phase=a.elapsed%1.6/1.6;
    bank.disabled=!a.stash;
    bank.classList.toggle('perfect',!!a.stash&&Math.abs(phase-.75)<(a.kit===2?.10:.055)/1.6);
    cut.textContent=touch.on?'Bypass 40':'Bypass 40 [U]';
    $a('apexCash').textContent='Bank $'+a.stash+(touch.on?'':'  [K]');
    $a('apexBeat').style.transform='scaleX('+phase+')';
    hudEl.style.setProperty('--cue',type?.[2]||'#fff');
    $a('apexNote').textContent=(a.over>0?'Overdrive '+Math.ceil(a.over)+'s':a.until>a.elapsed?a.msg:'Saved $'+a.banked)+(a.delta?'  '+a.delta:'');
    hudEl.classList.toggle('ending',a.over>0&&a.over<=3);
  }
  function finish(J,ok){
    const a=run;if(!a)return;
    for(const obj of [a.core,a.ghost,J.m]){
      scene.remove(obj);obj.traverse(q=>{q.geometry?.dispose();q.material?.dispose()});
    }
    hudEl.hidden=true;document.body.classList.remove('apexLive');run=null;
    const n=a.splits.length;
    course.progress=Math.max(course.progress,n);
    const pb=ok&&(!course.best||a.elapsed<course.best);
    if(pb)Object.assign(course,{trace:a.trace,splits:a.splits,best:a.elapsed});
    record=course;
    try{localStorage.setItem(key,JSON.stringify(record))}catch{}
    if(pl.dead||Phone.on||!available())return;
    const info=n+'/9 gates   /   Best '+course.progress+'/9   /   $'+a.banked+' banked';
    show(ok?(pb?'Personal best':'Finish'):(J.why||'Run ended'),info+'\n'+a.elapsed.toFixed(2)+'s'+(course.best?'   /   Record '+course.best.toFixed(2)+'s':''),
      [['Retry',course.best?'Race your ghost':'Same route',()=>begin(a.kit)],['Change setup','Pick a new build',choose],['Free drive','Keep your cash',()=>{}]],n);
  }
  bank.onclick=()=>{if(state==='play'&&!Phone.on&&!mapOpen)collect()};cut.onclick=bypass;
  $a('apexStart').onclick=open;
  function input(){
    if(panel.hidden)return false;
    const items=panel.querySelectorAll('button');
    if(pressed.Escape)items[items.length-1].click();
    else for(let i=0;i<items.length;i++)if(pressed['Digit'+(i+1)]){items[i].click();break}
    for(const k in pressed)delete pressed[k];
    return true;
  }
  function map(dot,big){
    if(!run)return;
    if(big)for(const p of job.pts.slice(1))dot(p.x,p.z,3,'#92e3d4',false);
    if(!cut.hidden&&job.pts[1]){
      const p=job.pts[1];dot(p.x,p.z,5,'#66ddff',true);
    }
    if(run.ghost.visible){const p=run.ghost.position;dot(p.x,p.z,3,'#a7f7ff',false)}
  }
  return {open,step,finish,crash,input,map,blocked:()=>!panel.hidden,
    route:()=>record?.start};
})();
