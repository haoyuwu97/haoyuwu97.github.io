// Coalesce / simulation. Units are arena lengths and seconds. Drawing never changes the simulation.
(() => {
  'use strict';
  const tau = Math.PI*2, dt = 1/120, clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
  const P=typeof module==='object'&&module.exports?require('./polymer.js'):globalThis.Polymer;
  const mods={
    ...P.mods,
    split:['Wing guns','Fire two extra shots in a fan.','+1 extra shot in the fan.',3],
    fast:['Rapid fire','Shorten the firing interval by 21%.','Shorten the interval by another 21%.',5],
    shock:['Aftershock','End each dash with a damaging blast.','Widen the blast and deal more damage.',3],
    ice:['Cryo field','Slow nearby enemy shots by 40%.','Expand the slowing field.',3],
    orbit:['Orbit blade','Gain a satellite that shreds anything it touches.','Add a blade to the orbit.',4],
    magnet:['Gravity well','Pull in energy from much farther away.','Increase attraction range again.',3],
    phase:['Phase drive','Recharge dash 25% faster.','Cut dash cooldown by another 25%.',4],
    chain:['Arc relay','Hits jump to a second enemy.','Add one more jump per strike.',3],
    armor:['Rebuild','Add one hull slot and repair two hits.','Add one hull slot and repair two hits.',4],
    rail:['Rail shot','Shots pierce and deal 35% more damage.','Pierce one more target and hit harder.',5],
    nova:['Star engine','Extend overdrive by 2 seconds.','Extend overdrive by 2 more seconds.',3],
    guard:['Deflector','Block a hit every 14 seconds.','Reduce the recharge by 3 seconds.',4],
    salvage:['Field repair','Restore your hull to full strength.','Restore your hull to full strength.',Infinity],
    boost:['Amplifier','Increase all weapon damage by 25%.','Increase all weapon damage by 25%.',Infinity],
    bounty:['Bounty','Gain 12% more points from every kill.','Earn another 12% on kills.',Infinity],
    charge:['Hot start','Bank overdrive for launch, up to two charges.','Bank overdrive for launch, up to two charges.',Infinity]
  };
  const stats={
    scout:[14,2,84,100], gunner:[18,4,67,180], dart:[14,3,114,160],
    mine:[21,6,54,240], shard:[9,1,143,50], titan:[47,84,48,1800]
  };
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  const unit=a=>({x:Math.cos(a),y:Math.sin(a)});
  const lab=P.build({nearest,dist,angle,unit,dt,event,hit,hurt,drop,take,bolt,rand});
  function rand(g){
    g.seed=(Math.imul(1664525,g.seed)+1013904223)>>>0;
    return g.seed/4294967296;
  }
  function event(g,type,b=g.p,more={}){
    g.events.push({type,x:b.x,y:b.y,...more});
  }
  function create(w,h,seed){
    const p={x:w/2,y:h*.56,vx:0,vy:0,aim:-Math.PI/2,dir:-Math.PI/2,hp:5,max:5,
      shield:0,inv:1.3,dash:0,cd:0,fire:0,energy:0,over:0};
    const g={w,h,p,seed:seed>>>0,time:0,clock:0,wave:0,next:1,score:0,chain:0,
      combo:0,kills:0,events:[],mods:{},state:'fight',drops:[],foes:[],bolts:[],shots:[],draft:[],carry:0};
    wave(g);
    return g;
  }
  function practice(w,h,seed,index,paired=false){
    const g=create(w,h,seed);
    g.practice=true;g.wave=(index+1)*3-1;g.foes=[];g.events=[];
    g.mods[P.keys[index]]=2;g.mods.split=1;
    if(paired)g.mods[P.pairs[index][1]]=1;
    wave(g);
    // Standardize hull strength in practice to let players try any encounter immediately.
    g.foes[0].hp=g.foes[0].full=150;g.p.hp=g.p.max=7;
    return g;
  }
  function resize(g,w,h){
    P.onResize(g,w/g.w,h/g.h);
    for(const b of [g.p,...g.foes,...g.drops,...g.bolts,...g.shots]){
      b.x=b.x/g.w*w;b.y=b.y/g.h*h;
    }
    g.w=w;g.h=h;
    bounds(g,g.p,17);
  }
  function bounds(g,b,r){
    b.x=clamp(b.x,r,g.w-r);b.y=clamp(b.y,r,g.h-r);
  }
  function add(g,kind,x,y,warm=.64){
    const [r,hp,speed]=stats[kind],tier=g.wave-1;
    const base=kind==='titan'?1+Math.max(0,tier-2)*.28:1+Math.max(0,tier-1)*.127;
    const full=hp*base;
    const b={id:g.next++,kind,x,y,r,full,hp:full,speed:speed*Math.min(2.3,1+.05*tier),age:0,
      angle:Math.atan2(g.p.y-y,g.p.x-x),turn:rand(g)*tau,warm,hit:0,shot:kind==='titan'?.9:.47+.56*rand(g),
      slash:0,lock:0,spin:0,contact:0,orbit:0,phase:0};
    g.foes.push(b);return b;
  }
  const titanName=g=>P.systems[P.idx(g.wave)].name;
  function wave(g){
    P.init(g);g.wave++;g.clock=0;g.counters=0;g.boss=g.wave%3===0;g.state='fight';g.pending=0;g.spawn=1.6;
    g.done=0;g.needed=g.boss?1:Math.min(32,10+g.wave*2);g.sent=0;
    const p=g.p;p.inv=Math.max(p.inv,1.2);p.cd=0;p.dash=0;p.vx=p.vy=0;
    p.x=g.w*.5;p.y=g.h*(g.boss?.73:.56);p.aim=p.dir=-Math.PI/2;
    if(g.boss){
      const titan=add(g,'titan',g.w*.5,g.h*.22,.56);P.bossStart(g,titan);g.spawn=g.practice?Infinity:4;
    }else{
      const a=rand(g)*tau;
      for(let i=0;i<3;i++){
        const v=unit(a+i*tau/3);
        add(g,i===1?'gunner':'scout',p.x+v.x*Math.min(g.w*.365,290),p.y+v.y*Math.min(g.h*.335,265),.09+i*.19);
      }
      g.sent=3;
    }
    event(g,g.boss?'boss':'launch');
  }
  function spawn(g){
    const p=g.p;
    let x,y;
    for(let tries=0;tries<12;tries++){
      const edge=Math.floor(rand(g)*4);
      x=edge<2?(edge===0?25:g.w-25):rand(g)*(g.w-54)+27;
      y=edge>=2?(edge===2?25:g.h-25):rand(g)*(g.h-54)+27;
      if(Math.hypot(x-p.x,y-p.y)>Math.min(g.w,g.h)*.43&&g.foes.every(b=>Math.hypot(x-b.x,y-b.y)>58))break;
    }
    const n=rand(g);
    const type=n<.28?'gunner':n<.48&&g.wave>=2?'dart':(n<.63&&g.wave>=4?'mine':'scout');
    add(g,type,x,y);g.sent++;
  }
  function choices(g,exclude=[]){
    const eligible=Object.keys(mods).filter(k=>(g.mods[k]||0)<mods[k][3]&&
       (k!=='salvage'||g.p.hp<g.p.max));
    const all=eligible.filter(k=>!exclude.includes(k)),picks=[];
    function take(k){if(k&&all.includes(k)&&picks.length<3){picks.push(k);all.splice(all.indexOf(k),1)}}
    function one(list){return list[Math.floor(rand(g)*list.length)]}
    const special=()=>all.filter(k=>P.keys.includes(k));
    if(g.boss)take(P.keys[P.idx(g.wave)]);
    if(g.wave===1){
      while(picks.length<3&&special().length)take(one(special()));
    }else{
      if(g.p.hp<=2)take(all.includes('armor')?'armor':'salvage');
      if(!picks.some(k=>P.keys.includes(k))){
        const higher=special().filter(k=>g.mods[k]);
        const pairs=special().filter(k=>!g.mods[k]&&P.links(g.mods,k).length);
        take(one(pairs.length&&rand(g)<.58?pairs:higher.length&&rand(g)<.55?higher:special()));
      }
      take(one(all.filter(k=>!P.keys.includes(k))));
    }
    while(picks.length<3&&all.length)take(one(all));
    for(const k of eligible)if(picks.length<3&&!picks.includes(k))picks.push(k);
    return picks;
  }
  function reroll(g){
    if(g.state!=='draft'||!g.refresh||g.practice)return false;
    const next=choices(g,g.draft);
    if(!next.some(k=>!g.draft.includes(k)))return false;
    g.draft=next;g.refresh=false;return true;
  }
  function pick(g,index){
    if(g.practice||g.state!=='draft'||!Number.isInteger(index)||!g.draft[index])return false;
    const k=g.draft[index],p=g.p;
    g.mods[k]=(g.mods[k]||0)+1;
    if(k==='armor'){p.max++;p.hp=Math.min(p.max,p.hp+2)}
    if(k==='salvage')p.hp=p.max;
    if(k==='guard')p.shield=0;
    if(k==='charge')p.over=Math.min(p.over+overTime(g),overTime(g)*2);
    g.draft=[];wave(g);return true;
  }
  function overTime(g){return 4+2*(g.mods.nova||0)}
  function cooldown(g){return 2.25*.75**(g.mods.phase||0)}
  function orbit(g,i){
    const a=g.time*3.55+i*tau/g.mods.orbit,r=65;
    return {x:g.p.x+Math.cos(a)*r,y:g.p.y+Math.sin(a)*r,a};
  }
  function dash(g,dx=0,dy=0){
    const p=g.p;
    if(g.state!=='fight'||p.cd>0||g.pending)return false;
    if(Math.hypot(dx,dy)>.015)p.dir=Math.atan2(dy,dx);
    else if(Math.hypot(p.vx,p.vy)<18)p.dir=p.aim;
    p.cd=cooldown(g);p.inv=Math.max(p.inv,.39);p.dash=.17;
    lab.dash(g);event(g,'dash',p,{a:p.dir});return true;
  }
  function earn(g,n){g.score+=Math.round(n*(1+.12*(g.mods.bounty||0))*(1+Math.min(4,Math.floor(g.chain/4))))}
  function hurt(g){
    const p=g.p;if(g.pending||p.inv>0||p.dash>0||p.hp<=0)return;
    if(g.mods.guard&&p.shield<=0){p.shield=17-g.mods.guard*3;event(g,'block')}
    else{p.hp--;event(g,'hurt')}
    p.inv=1.16;
    for(const b of g.bolts)if(dist(p,b)<83)b.dead=true;
    if(p.hp<=0){g.state='lost';event(g,'death')}
  }
  function drop(g,b){
    if(g.drops.length>=90)g.drops.shift();
    g.drops.push({x:b.x,y:b.y,age:0});
  }
  function hit(g,b,n){
    if(g.pending||b.hp<=0||b.warm>0||g.state!=='fight')return;
    const guard=b.kind==='titan'&&b.attack&&b.hp<=b.full*.5;
    b.hp-=n*(1+.25*(g.mods.boost||0))*(b.open>0?1.7:guard?.45:1);
    b.hit=.08;
    if(b.hp>0){event(g,'spark',b);return}
    const big=b.kind==='titan';
    g.kills++;g.chain++;g.combo=2.6;
    const before=g.score;
    earn(g,stats[b.kind][3]);
    event(g,'kill',b,{kind:b.kind,points:g.score-before,big});
    if(b.kind!=='shard'||rand(g)<.6)drop(g,b);
    if(b.kind==='mine'){
      for(let i=0;i<3;i++){
        const v=unit(i*tau/3+b.turn);
        const f=add(g,'shard',b.x+v.x*25,b.y+v.y*25,.25);bounds(g,f,11);
      }
    }
    if(!g.boss||big)g.done++;
    if(g.done>=g.needed&&!g.pending){
      g.pending=.82;
      for(const o of g.bolts)o.dead=true;
      if(big&&!g.practice)g.p.hp=Math.min(g.p.hp+1,g.p.max);
    }
  }
  function take(g,d){
    const p=g.p;
    lab.charge(g);d.dead=true;g.score+=25;event(g,'pickup',d);
    if(++p.energy===8){
      p.energy=0;p.over=Math.max(p.over,overTime(g));p.cd=0;event(g,'ready');
    }
  }
  function nearest(g,b,ban=[],limit=Infinity){
    let best=null;
    for(const f of g.foes){
      if(f.hp<=0||f.warm>0||ban.includes(f.id))continue;
      const d=dist(f,b);
      if(d<limit){best=f;limit=d}
    }
    return best;
  }
  function fire(g,a,extra){
    const p=g.p,v=unit(a);
    g.shots.push({x:p.x+v.x*12,y:p.y+v.y*12,vx:705*v.x,vy:705*v.y,
      hit:[],left:1+(g.mods.rail||0),n:(1+.35*(g.mods.rail||0))*(extra?.85:1),gold:p.over>0});
  }
  function player(g,dx,dy){
    const p=g.p,m=g.mods;
    for(const k of ['cd','inv','fire','over','shield'])p[k]=Math.max(0,p[k]-dt);
    if(g.combo>0){g.combo-=dt;if(g.combo<=0)g.chain=0}
    if(p.dash>0){
      p.x+=Math.cos(p.dir)*dt*1080;p.y+=Math.sin(p.dir)*dt*1080;
      bounds(g,p,16);
      p.dash=Math.max(0,p.dash-dt);
      for(const b of g.bolts){
        if(!b.dead&&dist(b,p)<64){b.dead=true;drop(g,b);event(g,'convert',b)}
      }
      for(const b of g.foes){
        if(b.contact<=0&&dist(b,p)<b.r+24){b.contact=.28;hit(g,b,6+.68*g.wave)}
      }
      if(!p.dash&&m.shock){
        const r=88+m.shock*24;
        event(g,'shock',p,{r});
        for(const b of g.foes)if(dist(b,p)<r+b.r)hit(g,b,2+2*m.shock);
      }
    }else{
      const len=Math.max(1,Math.hypot(dx,dy));
      const speed=(p.over>0?338:300)/len;
      p.vx+=(speed*dx-p.vx)*.15;p.vy+=(speed*dy-p.vy)*.15;
      if(Math.hypot(dx,dy)>.04)p.dir=Math.atan2(dy,dx);
      p.x+=p.vx*dt;p.y+=p.vy*dt;bounds(g,p,16);
    }
    for(let i=0;i<(m.orbit||0);i++){
      const d=orbit(g,i);
      for(const b of g.foes)if(b.orbit<=0&&dist(d,b)<b.r+13){b.orbit=.25;hit(g,b,3.5+g.wave*.32)}
    }
    const target=nearest(g,p);
    if(target){
      p.aim=angle(p,target);
      if(p.fire<=0&&!g.pending){
        const split=m.split||0;
        fire(g,p.aim,false);
        if(split||p.over>0){
          const extra=(split?split+1:0)+(p.over>0?4:0);
          for(let i=1;i<=extra;i++)fire(g,p.aim+Math.ceil(i/2)*(i%2?-1:1)*.147,true);
        }
        p.fire=.185*.79**(m.fast||0)*(p.over>0?.56:1);
        event(g,'shot',p,{a:p.aim});
      }
    }
  }
  function advanceShots(g){
    for(const s of g.shots){
      s.x+=s.vx*dt;s.y+=s.vy*dt;
      if(s.x<0||s.x>g.w||s.y<0||s.y>g.h){s.left=0;continue}
      for(const f of g.foes){
        if(f.hp<=0||f.warm>0||s.hit.includes(f.id)||dist(f,s)>f.r+4)continue;
        s.hit.push(f.id);hit(g,f,s.n);
        if(g.mods.chain){
          let a=f;
          const skip=[f.id];
          for(let i=0;i<g.mods.chain;i++){
            const b=nearest(g,a,skip,205);if(!b)break;
            skip.push(b.id);hit(g,b,s.n*.78);event(g,'arc',a,{tx:b.x,ty:b.y});a=b;
          }
        }
        if(--s.left<=0)break;
      }
    }
    g.shots=g.shots.filter(s=>s.left>0);
  }
  function bolt(g,b,a,v,heavy=false){
    if(g.bolts.length>=230||g.pending)return;
    const d=unit(a);
    g.bolts.push({x:b.x+d.x*(b.r||0),y:b.y+d.y*(b.r||0),vx:v*d.x,vy:v*d.y,r:heavy?7:5});
  }
  function foe(g,b){
    if(b.hp<=0)return;
    b.age+=dt;b.hit=Math.max(0,b.hit-dt);b.contact-=dt;b.orbit-=dt;
    if(b.warm>0){b.warm-=dt;return}
    const p=g.p,a=angle(b,p),d=dist(b,p),boss=b.kind==='titan';
    let speed=b.speed,heading=a;
    b.angle=a;b.shot-=dt;
    if(boss){
      lab.titan(g,b);
      if(b.hp<=0)return;
      speed=0;
    }else if(b.kind==='gunner'){
      const comfort=Math.min(Math.min(g.w,g.h)*.39,233);
      heading=a+Math.sin(b.turn)*1.25;
      if(d<comfort*.77)heading=a+Math.PI;
      else if(d>comfort*1.2)heading=a;
      else speed*=.64;
      if(b.shot<=0){
        const v=Math.min(308,185+g.wave*6);
        for(let j=-(g.wave>=5?1:0);j<=(g.wave>=5?1:0);j++)bolt(g,b,a+j*.189,v);
        b.shot=Math.max(.76,1.66-g.wave*.085);event(g,'volley',b);
      }
    }else if(b.kind==='dart'){
      if(b.slash>0){b.slash-=dt;speed=525;heading=b.angle=b.lock}
      else if(b.shot<=.59){
        if(!b.charging){b.charging=true;b.lock=a}
        b.angle=b.lock;speed=0;
        if(b.shot<=0){b.shot=2.18;b.slash=.46;b.charging=false}
      }
    }else if(b.kind==='scout'||b.kind==='shard'){
      heading=a+.29*Math.sin(b.turn+4*b.age);
    }
    b.x+=dt*speed*Math.cos(heading);b.y+=dt*speed*Math.sin(heading);
    bounds(g,b,b.r);
    if(dist(p,b)<b.r+9&&b.contact<=0){
      hurt(g);
      if(!boss){b.x-=Math.cos(a)*32;b.y-=Math.sin(a)*32;bounds(g,b,b.r)}
      b.contact=.24;
    }
  }
  function enemies(g){
    for(const b of g.foes)foe(g,b);
    g.foes=g.foes.filter(b=>b.hp>0);
    for(let i=0;i<g.foes.length;i++){
      const a=g.foes[i];
      for(let j=i+1;j<g.foes.length;j++){
        const b=g.foes[j],d=dist(a,b);
        if(d<1e-6||d>a.r+b.r+3)continue;
        const v=unit(angle(a,b)),push=(a.r+b.r+3-d)*.25;
        a.x-=push*v.x;a.y-=push*v.y;b.x+=push*v.x;b.y+=push*v.y;
      }
      bounds(g,a,a.r);
    }
    for(const b of g.bolts){
      if(b.dead)continue;
      const slow=(g.mods.ice&&dist(g.p,b)<75+56*g.mods.ice) ? .6 : 1;
      b.x+=dt*b.vx*slow;b.y+=dt*b.vy*slow;
      if(dist(g.p,b)<b.r+8){hurt(g);b.dead=true}
      if(b.x<-9||b.x>g.w+9||b.y<-9||b.y>g.h+9)b.dead=true;
    }
    g.bolts=g.bolts.filter(b=>!b.dead);
  }
  function drops(g){
    const p=g.p;
    for(const d of g.drops){
      d.age+=dt;
      const r=dist(p,d);
      if(r<19){take(g,d);continue}
      const reach=103+74*(g.mods.magnet||0)+(p.dash>0?72:0);
      if(r<reach){
        const pull=Math.min(1,(g.pending?1060:382)*dt/r);
        d.x+=(p.x-d.x)*pull;d.y+=(p.y-d.y)*pull;
      }else if(d.age>8)d.dead=true;
    }
    g.drops=g.drops.filter(d=>!d.dead);
  }
  function tick(g,dx,dy){
    g.time+=dt;g.clock+=dt;
    if(g.pending){
      g.pending-=dt;drops(g);
      if(g.pending<=0){
        g.pending=0;g.foes=[];g.bolts=[];g.shots=[];g.drops=[];
        g.p.dash=0;g.state='draft';g.draft=choices(g);event(g,'clear');
      }
      return;
    }
    g.spawn-=dt;
    if(g.spawn<=0&&(g.boss||g.sent<g.needed)){
      if(g.boss){
        if(g.foes.length<4+Math.floor(g.wave/6))spawn(g);
        g.spawn=Math.max(1.65,3.65-g.wave*.091);
      }else{
        const count=g.wave>=5&&rand(g)<.48?3:2;
        for(let i=0;i<count&&g.sent<g.needed;i++)spawn(g);
        g.spawn=Math.max(.85,2.35-g.wave*.139);
      }
    }
    player(g,dx,dy);lab.weapons(g);advanceShots(g);
    if(!g.pending)enemies(g);
    if(g.state==='fight')drops(g);
  }
  function step(g,elapsed,dx=0,dy=0){
    if(!Number.isFinite(elapsed)||elapsed<=0||g.state!=='fight')return;
    g.carry+=Math.min(elapsed,.25);
    while(g.carry+1e-10>=dt&&g.state==='fight'){
      tick(g,dx,dy);g.carry-=dt;
    }
  }
  const api={contacts:lab.contacts,create,practice,reroll,step,resize,dash,pick,cooldown,orbit,overTime,mods,titanName};
  globalThis.Flight=api;
  if(typeof module==='object'&&module.exports)module.exports=api;
})();
