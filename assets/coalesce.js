(()=>{
  'use strict';
  const F=Flight, A=ArcadeAudio, Art=Fleet, $=id=>document.getElementById(id);
  const sky=$('sky'),canvas=$('field'),c=canvas.getContext('2d'),dialog=$('panel');
  const touch=matchMedia('(pointer:coarse)'),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const pi=Math.PI,tau=pi*2,random=Math.random,clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const text=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v};
  const store=(key,value)=>{try{localStorage.setItem('coalesce.flight.'+key,value)}catch{}};
  const load=key=>{try{return localStorage.getItem('coalesce.flight.'+key)}catch{return null}};
  const num=n=>String(n).padStart(6,'0');
  const icons={
    orbit:'M12 2a10 10 0 1 0 10 10 M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6 M19 2a3 3 0 1 1 0 6a3 3 0 1 1 0-6',
    fast:'M3 15 10 4m-4 16 10-16m-4 16 9-14',
    shock:'m12 2 2 6 7-3-3 6 4 4-7 1-3 6-3-6-7-1 4-4-3-6 7 3z',
    split:'m12 21-9-15 1 6m8 9v-19m0 19 9-15-1 6',
    ice:'M12 2v20M3 7l18 10M3 17l18-10M9 3l3 3 3-3M9 21l3-3 3 3M3 11l4-2-1-4m12 0-1 4 4 2m0 2-4 2 1 4M6 19l1-4-4-2',
    magnet:'M3 4h6v10a3 3 0 0 0 6 0V4h6v10a9 9 0 0 1-18 0zM3 8h6m6 0h6',
    phase:'M13 2 4 14h6l-1 8 11-13h-8z',
    chain:'M4 4h5v5H4zM15 15h5v5h-5zM8 16l6-6M12 4h8v8M4 12v8h8',
    armor:'m12 2 9 4v6l-3 6-6 4-6-4-3-6V6zM8 11h8M12 7v8',
    rail:'m3 17 14-14h4v4L7 21H3zM8 8l-5 5m8 8 5-5',
    nova:'m12 1 3 8 8 3-8 3-3 8-3-8-8-3 8-3z',
    guard:'m12 2 9 4v6l-3 6-6 4-6-4-3-6V6zM12 3v18',
    salvage:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
    boost:'M3 12h5l3-9 3 18 3-9h4',
    charge:'M2 6h17v12H2zM22 10v4M6 10v4m4-4v4m4-4v4',
    bounty:'m12 2 10 9-10 11L2 11zM2 11h20M12 2v20'
  };
  function icon(k){
    const col=['#81f8ff','#ff9e90','#ffd372','#b6a4ff'][Object.keys(icons).indexOf(k)%4];
    return '<svg aria-hidden="true" viewBox="0 0 24 24" style="color:'+col+'"><path d="'+icons[k]+'"/></svg>';
  }
  let W,H,S,Y,aw,ah,dpr,stars=[],last=0,time=0,game=null,fx=[],shake=0,flash=0,notice=0,lastHUD='';
  let mode='title',lock=0,menu='',pointer=null,stick=null,keys=new Set(),prev=0;
  let sound=load('sound')==='on',best=Number(load('best'))||0,oldBest=best;
  const lab=$('lab'),P=Polymer;
  let selected=0;
  const kits=[
    'Tethers pulse damage. When a target falls, the new connection sends out an extra pulse.',
    'Crystals and dashes charge a gate. Piercing fire continues as the charge fades.',
    'Each dash leaves a rod that grows six crystal blades and fires them at a target.',
    'A ghost retraces your dash, striking enemies and capturing bullets.',
    'Your trail conducts current to nearby enemies, even across wider gaps.'
  ];
  const paired=()=>$('pair').getAttribute('aria-pressed')==='true';
  $('pair').onclick=()=>{$('pair').setAttribute('aria-pressed',!paired());A.play('select')};
  function badge(i,titan=false){
    const box=document.createElement('canvas');
    box.width=box.height=titan?96:72;
    box.setAttribute('aria-hidden','true');
    const mid=box.width/2;
    (titan?TitanArt:ModuleIcons).draw(box.getContext('2d'),i,mid,mid,box.width,0);
    return box;
  }
  function scan(t){
    const ctx=$('portrait').getContext('2d'),col=P.systems[selected].color;
    ctx.clearRect(0,0,400,400);
    ctx.save();ctx.translate(200,200);
    for(let i=0;i<64;i++){
      const a=tau*i/64,r=i%4===0?160:168;
      ctx.fillStyle=i%4===0?col+'b0':col+'55';
      ctx.fillRect(169*Math.cos(a),169*Math.sin(a),i%4===0?5:2,3);
      if(i%4===0){
        ctx.beginPath();ctx.moveTo(r*Math.cos(a),r*Math.sin(a));ctx.lineTo(172*Math.cos(a),172*Math.sin(a));ctx.strokeStyle=col+'99';ctx.lineWidth=2;ctx.stroke();
      }
    }
    ctx.beginPath();ctx.arc(0,0,147,0,tau);ctx.strokeStyle=col+'44';ctx.stroke();
    for(let i=0;i<4;i++){
      const a=i*pi/2+t*.32;
      ctx.beginPath();ctx.arc(0,0,154,a,a+.44);ctx.lineWidth=4;ctx.strokeStyle=col+'9a';ctx.stroke();
    }
    Art.glow(ctx,0,0,171,col,.31);
    TitanArt.draw(ctx,selected,0,5*Math.sin(t*1.88),290,t,false,false);
    ctx.restore();
  }
  function select(i){
    if(i!==selected)$('pair').setAttribute('aria-pressed',false);
    selected=i;const def=P.systems[i];
    lab.style.setProperty('--tone',def.color);
    Array.from($('roster').children).forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
    text('specimen','Wave '+String(3*(i+1)).padStart(2,'0'));
    text('titan',def.name);text('topic',def.field);
    text('concept',def.concept);text('tactic',def.tactic);
    text('weapon',def.title);text('trait',kits[i]);
    text('pairTitle','Pair with '+P.mods[P.pairs[i][1]][0]);text('pairDetail',P.pairs[i][2]);
    text('train','Practice '+def.name);
    const ctx=$('module').getContext('2d');
    ctx.clearRect(0,0,72,72);ModuleIcons.draw(ctx,i,36,36,72,0);
    scan(0);
  }
  function openLab(){
    select(selected);lab.showModal();lab.scrollTop=0;
    $('roster').children[selected].focus({preventScroll:true});
  }
  P.systems.forEach((d,i)=>{
    const btn=document.createElement('button');btn.style.setProperty('--tint',d.color);
    btn.append(badge(i,true),d.name);
    btn.onclick=()=>{A.play('select');select(i)};
    $('roster').append(btn);
  });
  TitanArt.draw($('openLab').querySelector('canvas').getContext('2d'),0,30,30,60);
  $('openLab').onclick=openLab;
  $('exitLab').onclick=()=>lab.close();
  $('train').onclick=()=>{lab.close();launch(false,selected)};
  lab.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();select((selected+(e.key==='ArrowRight'?1:4))%5);
      $('roster').children[selected].focus();
    }
  });
  let resume=null;
  try{
    const v=JSON.parse(load('save'));
    if(v&&!v.practice&&v.v===1&&v.p.hp>0&&v.wave>=1&&Number.isFinite(v.score)&&v.w>0&&v.h>0&&
       ['fight','draft'].includes(v.state)&&['shots','bolts','foes','draft','drops'].every(k=>Array.isArray(v[k]))&&
       (v.state!=='draft'||v.draft.length===3&&v.draft.every(k=>Object.hasOwn(F.mods,k))))resume=v;
  }catch{}
  function save(){
    if(game&&!game.practice&&game.state!=='lost'){
      store('save',JSON.stringify({...game,v:1,events:[]}));prev=game.time;
    }
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(W===w&&H===h)return;
    W=w;H=h;dpr=clamp(window.devicePixelRatio||1,1,2);
    const ratio=Math.min(840/W,540/H,.68);
    sky.width=Math.round(W*ratio);sky.height=Math.round(H*ratio);
    SpaceSky.paint(sky);
    canvas.width=W*dpr;canvas.height=H*dpr;
    c.setTransform(dpr,0,0,dpr,0,0);
    Y=clamp(H*.095,54,96)+(W<681?20:0);
    const usable=H-Y-(touch.matches||W<=760?Math.min(95,H*.13):55);
    S=Math.min(W/435,Math.max(usable/705,W/1410));
    aw=W/S;ah=usable/S;
    if(game){F.resize(game,aw,ah);fx=[]}
    resetControls();
    stars=Array.from({length:Math.min(180,Math.floor(W*H/5100)+18)},()=>[random()*W,random()*H,.36+random()*1.9,random()*tau]);
  }
  function audioLabel(){
    $('audio').classList.toggle('on',sound);
    const label='Turn sound '+(sound?'off':'on');
    $('audio').title=label;$('audio').setAttribute('aria-label',label);
  }
  function resetControls(){pointer=stick=null;keys.clear()}
  function show(next){
    mode=next;document.body.dataset.state=mode;
    $('title').hidden=mode!=='title';$('hud').hidden=mode!=='fight';$('pause').hidden=mode!=='fight';
    $('pick').hidden=mode!=='draft';resetControls();
    A.pause(mode!=='fight');last=performance.now();
  }
  function title(){
    game=null;fx=[];show('title');text('best',num(best));text('start',resume?'Continue':'Launch');
    $('fresh').hidden=!resume;flash=shake=0;
  }
  function launch(continuing,training=-1){
    if(dialog.open)dialog.close();
    A.set(sound);A.unlock();
    oldBest=best;
    const seed=Math.floor(random()*4294967296);
    game=training>=0?F.practice(aw,ah,seed,training,paired()):continuing&&resume?resume:F.create(aw,ah,seed);
    F.resize(game,aw,ah);if(!game.practice)resume=null;
    prev=game.time;fx=[];shake=flash=0;lastHUD='';notice=0;text('message','');
    if(game.state==='draft'){A.play('launch');draft();return}
    show('fight');canvas.focus({preventScroll:true});
    if(!game.events.length){A.play('launch');announce('Wave '+String(game.wave).padStart(2,'0'))}
    events();update();save();
  }
  function announce(str,seconds=1.1){text('message',str);notice=seconds}
  function draft(){
    show('draft');save();lock=performance.now()+290;
    const g=game;
    text('waveDone',(g.boss?F.titanName(g)+' defeated':'Wave '+g.wave+' clear')+'  ·  '+g.score.toLocaleString('en-US')+' pts');
    const next=$('nextWave'),w=g.wave+1;
    next.replaceChildren();next.classList.toggle('incoming',w%3===0);
    if(w%3===0){
      const j=P.idx(w),d=P.systems[j],details=document.createElement('div');
      details.innerHTML='<b style="color:'+d.color+'">Wave '+w+' · '+d.name+'</b> '+d.tactic;
      next.append(badge(j,true),details);
    }else text('nextWave','Next up · Wave '+w);
    $('refresh').hidden=!g.refresh;
    const list=$('upgrades');list.replaceChildren();
    g.draft.forEach((k,i)=>{
      const m=F.mods[k],button=document.createElement('button'),level=(g.mods[k]||0)+1;
      const j=P.keys.indexOf(k),d=P.systems[j],rank=['I','II','III'][level-1];
      if(d){
        button.className='research';button.style.setProperty('--tone',d.color);
        button.append(badge(j));
      }else button.innerHTML=icon(k);
      const tag=d?d.field:'Ship systems',cap=Number.isFinite(m[3]);
      button.insertAdjacentHTML('beforeend','<kbd>'+(i+1)+'</kbd><small>'+tag+'</small><b>'+m[0]+
        (d?' <em>'+rank+'</em>':cap&&level>1?' '+level:'')+'</b><span>'+(d?d.tiers[level-1]:m[level>1?2:1])+'</span>');
      if(d){
        const meter=document.createElement('div');meter.className='tiers';meter.setAttribute('aria-hidden','true');
        if(level===1)for(const bonus of P.links(g.mods,k)){
          const row=document.createElement('div');row.className='combo';
          const label=document.createElement('strong');label.textContent='+ '+P.mods[bonus.key][0];
          label.style.color=P.systems[P.keys.indexOf(bonus.key)].color;
          row.append(label,bonus.detail);button.append(row);
        }
        meter.innerHTML='<i></i>'.repeat(level)+'<i class="off"></i>'.repeat(3-level);button.append(meter);
      }
      button.onclick=()=>choose(i);list.append(button);
    });
    $('pick').scrollTop=0;list.firstChild.focus({preventScroll:true});
  }
  function reroll(){
    if(mode!=='draft'||performance.now()<lock||!F.reroll(game))return;
    A.play('select');draft();
  }
  $('refresh').onclick=reroll;
  function choose(i){
    if(mode!=='draft'||performance.now()<lock||!F.pick(game,i))return;
    show('fight');A.unlock();A.play('upgrade');canvas.focus({preventScroll:true});
    fx=[];lastHUD='';events();update();save();
  }
  function popup(kind){
    if(dialog.open)return;
    menu=kind;resetControls();
    if(kind!=='help')save();
    A.pause(true);
    const help=kind==='help',dead=kind==='lost',reset=kind==='fresh';
    $('rules').hidden=!help;$('report').hidden=help;
    text('tag',help?'Coalesce':reset?'Current run':dead?'Flight report':'Coalesce  /  Wave '+game.wave);
    text('headline',help?'How to play':reset?'Start over?':dead?'Ship destroyed':'Paused');
    if(!help)text('report',reset?'Your saved run will be replaced. Your best score stays on this device.':
      (dead&&game.score>oldBest?'New best!  ':'')+game.score.toLocaleString('en-US')+' points  ·  '+game.kills+' kills'+(dead?'  ·  Wave '+game.wave:''));
    text('primary',help?'Got it':dead?'Fly again':reset?'Keep playing':'Resume');
    $('secondary').hidden=help;text('secondary',reset?'New run':dead?'Title screen':'Save and exit');
    if(game?.practice){
      const def=P.systems[selected];
      text('tag',kind==='won'&&game.counters&&game.p.hp===game.p.max?'Flawless counter':'Boss Lab · '+def.field);
      text('headline',kind==='won'?def.name+' defeated':dead?'Ship destroyed':'Practice paused');
      const stats=Math.max(0,game.clock-(kind==='won'?.82:0)).toFixed(1)+' s  ·  '+game.counters+' counter'+(game.counters===1?'':'s');
      text('report',kind==='won'?stats+'  ·  Hull '+game.p.hp+'/'+game.p.max:dead?stats+'\n'+def.tactic:def.tactic);
      text('primary',kind==='pause'?'Resume':'Retry');
      text('secondary','Boss Lab');
    }
    dialog.showModal();$('primary').focus({preventScroll:true});
  }
  function close(second=false){
    if(!dialog.open)return;
    dialog.close();last=performance.now();resetControls();
    if(game?.practice&&(second||menu!=='pause')){
      if(second){title();openLab()}else launch(false,selected);
      return;
    }
    if(menu==='lost'){if(second)title();else launch(false)}
    else if(menu==='pause'){
      if(second){save();resume=game;title()}
      else{A.pause(false);canvas.focus({preventScroll:true})}
    }else if(menu==='fresh'){launch(!second)}
  }
  function death(){
    if(!game.practice){store('save','null');resume=null}
    show('lost');A.play('death');
    lock=performance.now()+710;
  }
  function update(){
    const g=game,p=g.p;
    if(!g.practice&&g.score>best){best=g.score;store('best',String(best))}
    const boss=g.boss&&g.foes.find(b=>b.kind==='titan');
    text('score',g.practice?'PRACTICE':num(g.score));
    text('cue',LabArt.cue(boss));
    if(boss)$('hud').style.setProperty('--tone',P.systems[boss.form].color);
    text('level',g.boss?F.titanName(g):'Wave '+String(g.wave).padStart(2,'0'));
    text('status',g.boss?Math.max(0,Math.ceil(100*(boss?boss.hp/boss.full:0)))+'%':Math.min(g.needed,g.done)+' / '+g.needed);
    $('level').parentNode.classList.toggle('titan',g.boss);
    $('level').parentNode.classList.toggle('guarded',!!(boss&&boss.attack&&boss.hp<=boss.full*.5));
    $('progress').style.width=clamp(g.boss?(boss?boss.hp/boss.full:0):g.done/g.needed,0,1)*100+'%';
    text('streak',g.chain>=4?'×'+Math.min(5,1+Math.floor(g.chain/4))+' combo':'');
    $('dash').disabled=p.cd>0||g.pending>0;
    text('dashLabel',p.cd>0?(Math.ceil(p.cd*10)/10).toFixed(1)+'s':'Dash');
    $('dashFill').style.width=100*(1-p.cd/F.cooldown(g))+'%';
    const key=[p.hp,p.max,p.energy,g.wave,p.over.toFixed(1)].join('|');
    if(lastHUD!==key){
      lastHUD=key;
      const bar=(n,max)=>'<i></i>'.repeat(n)+'<i class="off"></i>'.repeat(max-n);
      $('health').innerHTML=bar(p.hp,p.max);
      $('health').setAttribute('aria-label',p.hp+' hull points left');
      $('energy').innerHTML=p.over>0?'<b>Overdrive '+p.over.toFixed(1)+'</b>':bar(p.energy,8);
      $('energy').setAttribute('aria-label',p.over>0?'Overdrive active':p.energy+' of 8 energy');
      if($('loadout').dataset.key!==JSON.stringify(g.mods)){
        $('loadout').dataset.key=JSON.stringify(g.mods);
        $('loadout').replaceChildren();
        for(const k of Object.keys(g.mods).filter(k=>k!=='charge'&&k!=='salvage').sort((a,b)=>+P.keys.includes(b)-+P.keys.includes(a))){
          const j=P.keys.indexOf(k),item=document.createElement('span');
          item.title=F.mods[k][0]+' × '+g.mods[k];
          if(j>=0){
            item.style.color=P.systems[j].color;
            item.append(badge(j),'I'.repeat(g.mods[k]));
          }else item.innerHTML=icon(k);
          $('loadout').append(item);
        }
      }
    }
  }
  function coords(e){return {x:e.clientX/S,y:(e.clientY-Y)/S}}
  function intent(){
    const p=game.p;
    let x=+(keys.has('d')||keys.has('arrowright'))-(keys.has('a')||keys.has('arrowleft'));
    let y=+(keys.has('s')||keys.has('arrowdown'))-(keys.has('w')||keys.has('arrowup'));
    if(x||y)return [x,y];
    if(stick)return [(stick.x-stick.ox)/42,(stick.y-stick.oy)/42];
    if(pointer){
      x=pointer.x-p.x;y=pointer.y-p.y;
      const d=Math.hypot(x,y);if(d>5)return [x/25,y/25];
    }
    return [0,0];
  }
  function dash(){
    if(mode==='fight'&&!dialog.open){
      A.unlock();F.dash(game,...intent());
    }
  }
  canvas.onpointerdown=e=>{
    if(mode!=='fight'||dialog.open||e.button!==0)return;
    e.preventDefault();A.unlock();canvas.focus({preventScroll:true});
    if(e.pointerType==='mouse'){pointer=coords(e);dash();return}
    if(stick){dash();return}
    canvas.setPointerCapture(e.pointerId);
    stick={ox:e.clientX,oy:e.clientY,x:e.clientX,y:e.clientY,id:e.pointerId};
  };
  canvas.onpointermove=e=>{
    if(mode!=='fight'||dialog.open)return;
    if(e.pointerType==='mouse')pointer=coords(e);
    else if(stick&&e.pointerId===stick.id){
      stick.x=e.clientX;stick.y=e.clientY;
      const x=stick.x-stick.ox,y=stick.y-stick.oy,d=Math.hypot(x,y);
      if(d>68){stick.ox=stick.x-x*68/d;stick.oy=stick.y-y*68/d}
    }
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(stick&&e.pointerId===stick.id)stick=null;
  };
  canvas.onpointerleave=e=>{if(e.pointerType==='mouse')pointer=null};
  canvas.oncontextmenu=e=>e.preventDefault();
  $('dash').onpointerdown=e=>{e.preventDefault();dash()};
  $('dash').onclick=e=>{if(!e.detail)dash()};
  $('start').onclick=()=>launch(true);
  $('fresh').onclick=()=>popup('fresh');
  $('audio').onclick=()=>{A.set(sound=!sound);store('sound',sound?'on':'off');A.play('select');audioLabel();if(mode==='fight')canvas.focus({preventScroll:true})};
  $('help').onclick=()=>popup('help');$('pause').onclick=()=>popup('pause');
  $('primary').onclick=()=>close();$('secondary').onclick=()=>close(true);
  dialog.oncancel=e=>{e.preventDefault();close(menu==='lost'||menu==='won')};
  document.addEventListener('keydown',e=>{
    if(lab.open||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
    const k=e.key.toLowerCase();
    if(dialog.open){
      if(k==='p'&&menu==='pause'){e.preventDefault();close()}
      return;
    }
    if(mode==='fight'){
      if(k==='p'||k==='escape'){e.preventDefault();popup('pause')}
      else if(k===' '||k==='shift'){e.preventDefault();dash()}
      else if(['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown'].includes(k)){
        e.preventDefault();keys.add(k);pointer=null;
      }
    }else if(mode==='draft'&&k==='r'){e.preventDefault();reroll()}
    else if(mode==='draft'&&['1','2','3'].includes(k)){e.preventDefault();choose(Number(k)-1)}
    else if(mode==='title'&&(k===' '||k==='enter')&&!e.target.closest('button,a')){e.preventDefault();launch(true)}
  });
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  function autoPause(){
    resetControls();if(mode==='fight'&&!dialog.open)popup('pause');
  }
  window.addEventListener('blur',autoPause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause();else last=performance.now()});
  window.addEventListener('pagehide',save);
  window.addEventListener('resize',resize);
  // Visual events have a separate lifetime from the fixed-step world.
  const gold='#ffcb55',blue='#43dcff',pink='#ff526c';
  function radial(x,y,r,col,width=1.6,fill=false){
    c.beginPath();c.arc(x,y,r,0,tau);
    if(fill){c.fillStyle=col;c.fill()}
    else{c.lineWidth=width;c.strokeStyle=col;c.stroke()}
  }
  function line(x,y,u,v,col,width){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=width;c.stroke();
  }
  function burst(b,col,n=12,r=45){
    fx.push({kind:'circle',x:b.x,y:b.y,r,col,t:0,life:.35});
    for(let i=0;i<(reduced?3:n);i++){
      const a=random()*tau,speed=r*(.7+random()*5);
      fx.push({kind:'particle',x:b.x,y:b.y,vx:speed*Math.cos(a),vy:speed*Math.sin(a),
        col:i%3?col:'#fff8ce',r:1.5+random()*4,t:0,life:.24+random()*.36});
    }
  }
  function events(){
    for(const b of game.events){
      const pan=clamp(2*b.x/aw-1,-1,1);
      A.play(b.type,pan);
      switch(b.type){
        case 'shot':break;
        case 'launch':announce('Wave '+String(game.wave).padStart(2,'0'));break;
        case 'boss':announce('Titan · '+F.titanName(game),1.1);break;
        case 'wire':fx.push({kind:'arc',x:b.x,y:b.y,tx:b.to.x,ty:b.to.y,col:P.systems[b.i].color,t:0,life:.19});break;
        case 'exposed':burst(b,'#ffdf7a',24,86);A.play('upgrade');break;
        case 'dash':burst(b,blue,9,32);break;
        case 'arc':fx.push({...b,kind:'arc',t:0,life:.15});break;
        case 'block':burst(b,blue,17,68);announce('Shield blocked',.62);break;
        case 'hurt':flash=.27;shake=7;burst(b,pink,17,50);break;
        case 'death':burst(b,gold,53,125);shake=10;break;
        case 'shock':burst(b,'#c0a5fc',26,b.r);shake=4;break;
        case 'spark':burst(b,'#ff976c',3,13);break;
        case 'pickup':burst(b,gold,3,18);break;
        case 'convert':burst(b,gold,6,23);break;
        case 'kill':
          burst(b,gold,b.big?58:16,b.big?124:36);
          shake=Math.max(shake,b.big?11:2);
          fx.push({kind:'score',t:0,x:clamp(b.x,31,aw-31),y:b.y-10,label:'+'+b.points,life:.74});
          break;
        case 'ready':burst(b,gold,28,106);announce('Overdrive!');break;
      }
    }
    game.events.length=0;
    if(fx.length>520)fx.splice(0,fx.length-520);
  }
  function effects(dt){
    fx=fx.filter(e=>(e.t+=dt)<e.life);
    for(const e of fx){
      const z=e.t/e.life,k=1-z;
      c.globalAlpha=Math.min(1,k*2);
      if(e.kind==='circle')radial(e.x,e.y,e.r*(1-k*k),e.col,2.5*k);
      else if(e.kind==='particle'){
        const x=e.x+e.vx*e.t,y=e.y+e.vy*e.t;
        c.fillStyle=e.col;c.fillRect(x,y,e.r*k,e.r*k);
      }else if(e.kind==='score'){
        c.fillStyle='#fff5c0';c.font='bold 16px monospace';c.textAlign='center';
        c.fillText(e.label,e.x,e.y-34*z);
      }else if(e.kind==='arc'){
        const mx=(e.x+e.tx)/2+random()*18-9,my=(e.y+e.ty)/2+random()*18-9;
        line(e.x,e.y,mx,my,e.col||'#b5faff',3*k);line(mx,my,e.tx,e.ty,e.col||'#b5faff',3*k);
      }
    }
    c.globalAlpha=1;
  }
  function sparkle(x,y,r,col){
    c.fillStyle=col;c.fillRect(x-r,y-1,2*r,2);c.fillRect(x-1,y-r,2,r*2);c.fillStyle='#ffffff';c.fillRect(x-1,y-1,2,2);
  }
  function starfield(t,play){
    for(const [px,py,r,p] of stars){
      const x=px,y=(py+(play?r*t*33:r*t*3))%H;
      const v=(Math.sin(p+t*1.64)+1)*.5;
      c.globalAlpha=play?.18+v*.35:.18+v*.69;
      if(p<.41&&v>.62)sparkle(x,y,2*r,'#c0deff');
      else{c.fillStyle='#e0f3ff';c.fillRect(x,y,r,play?r*2:r)}
    }
    c.globalAlpha=1;
  }
  function intro(){
    const t=reduced?0:time;
    starfield(t,false);
    // Shooting stars and two small escorts skim the dawn horizon.
    for(let i=0;i<3;i++){
      const p=(t*.22+i*.37)%1;
      if(p>.44)continue;
      const x=W*(.18+.347*i)-p*.235*W,y=H*(.095+i*.076)+p*.27*H;
      const dx=Math.min(W,H)*.092;
      const gradient=c.createLinearGradient(x,y,x+dx,y-dx*.54);
      gradient.addColorStop(0,'#fff9dd');gradient.addColorStop(.45,'#ff9e94a8');gradient.addColorStop(1,'#ffbead00');
      line(x,y,x+dx,y-dx*.54,gradient,2);
      sparkle(x,y,2.6,'#fff9eb');
    }
    const w=Math.min(W*.32,H*.174),x=W*.5,y=H*.517+Math.sin(t*1.94)*H*.006;
    for(const side of [-1,1]){
      const xx=x+side*w*(1.04+.029*Math.sin(t*1.4)),yy=y+.29*w+Math.cos(t*1.94+side)*4;
      Art.ship(c,'player',xx,yy,-pi/2-side*.16,w*.46,t+side);
    }
    Art.glow(c,x,y,w*.92,'#3f6aff',.35);
    Art.ship(c,'player',x,y,-pi/2+.026*Math.cos(t*1.3),w,t);
  }
  function paintFoe(b){
    const boss=b.kind==='titan',r=b.r;
    if(b.warm>0){
      c.globalAlpha=.6+.35*Math.sin(b.warm*21);
      radial(b.x,b.y,r+18*b.warm,'#ff9c8b',2);
      sparkle(b.x,b.y,7,pink);c.globalAlpha=1;return;
    }
    if(b.charging){
      const a=b.lock;
      c.setLineDash([9,6]);
      line(b.x,b.y,b.x+Math.cos(a)*285,b.y+Math.sin(a)*285,'#ff8c4f',2);
      c.setLineDash([]);
    }
    if(b.kind==='gunner'&&b.shot<.33)radial(b.x,b.y,r+3+b.shot*16,'#ff879c',2);
    const aim=b.kind==='mine'?game.time*1.23:boss?pi*.5+.09*Math.sin(game.time*3):b.angle;
    if(boss)LabArt.boss(c,game,b,time);
    else Art.ship(c,b.kind,b.x,b.y,aim,r*2.3,time);
    if(b.hit>0)Art.glow(c,b.x,b.y,r*1.7,'#ffcc9e',b.hit*10);
    if(b.hp<b.full&&!boss&&b.full>=3){
      c.fillStyle='#4e2656';c.fillRect(b.x-14,b.y-r-9,28,3);
      c.fillStyle='#ff968b';c.fillRect(b.x-14,b.y-r-9,28*b.hp/b.full,3);
    }
  }
  function player(p,g){
    if(g.state==='lost')return;
    const m=g.mods;
    if(m.ice)radial(p.x,p.y,75+m.ice*56,'#59eaff44',1.4);
    if(m.orbit){
      radial(p.x,p.y,65,'#6decff47',1);
      for(let i=0;i<m.orbit;i++){
        const d=F.orbit(g,i);
        Art.glow(c,d.x,d.y,22,blue,.75);
        c.save();c.translate(d.x,d.y);c.rotate(d.a);
        c.fillStyle='#b1ffff';c.fillRect(-4,-10,8,20);c.fillStyle='#2ba9ff';c.fillRect(-2,-6,4,12);c.restore();
      }
    }
    if(p.over>0)Art.glow(c,p.x,p.y,66,gold,.65);
    if(p.inv>0||m.guard&&p.shield<=0)radial(p.x,p.y,29+Math.sin(time*9)*1.5,p.inv>0?'#8ce7ffdd':'#927cff',2);
    if(p.dash>0){
      const x=p.x-Math.cos(p.dir)*113,y=p.y-Math.sin(p.dir)*113;
      line(x,y,p.x,p.y,'#46dfff44',30);line(x,y,p.x,p.y,'#84ecff99',12);line(x,y,p.x,p.y,'#c8fdff',4);
    }
    if(p.inv>.4&&p.inv<1.14&&p.hp<p.max&&!reduced)c.globalAlpha=.65+.35*Math.cos(time*41);
    Art.ship(c,'player',p.x,p.y,p.dash>0?p.dir:p.aim,42,time,p.over>0);
    c.globalAlpha=1;
    if(!p.cd&&!g.pending){
      const a=p.dir;
      c.lineWidth=2;c.strokeStyle='#6fecff';c.beginPath();c.arc(p.x,p.y,25,a-.39,a+.39);c.stroke();
    }
  }
  function drawPlay(dt){
    const g=game,p=g.p;
    starfield(reduced?0:time,true);
    c.save();c.translate(0,Y);c.scale(S,S);
    if(!reduced&&shake>.1)c.translate((random()-.5)*shake,(random()-.5)*shake);
    shake*=Math.exp(-12*dt);
    for(const b of g.drops){
      c.save();c.translate(b.x,b.y+Math.sin(time*4+b.x)*2);
      if(b.age>6.8)c.globalAlpha=.6+.32*Math.sin(time*18);
      Art.glow(c,0,0,18,gold,.88);c.rotate(pi/4);c.fillStyle='#ffac3c';c.fillRect(-5,-5,10,10);c.fillStyle='#fffcbe';c.fillRect(-3,-3,6,6);c.restore();
    }
    LabArt.weapons(c,g);
    const titan=g.boss&&g.foes.find(b=>b.kind==='titan');
    if(titan)LabArt.field(c,g,titan);
    for(const s of g.shots){
      const x=s.x-s.vx*.021,y=s.y-s.vy*.021;
      if(s.module){
        line(x,y,s.x,s.y,P.systems[s.module].color,8);
        line(x,y,s.x,s.y,'#fffeec',3);continue;
      }
      line(x,y,s.x,s.y,s.gold?'#ff9a2e99':'#1dd4ff99',6);
      line(x,y,s.x,s.y,s.gold?'#fff4aa':'#b6faff',2.8);
    }
    for(const b of g.foes)paintFoe(b);
    player(p,g);
    for(const b of g.bolts){
      Art.glow(c,b.x,b.y,b.r*3.6,pink,.85);
      radial(b.x,b.y,b.r+1.5,'#ff385d',0,true);
      radial(b.x,b.y,b.r*.65,'#fff1de',0,true);
    }
    effects(dt);c.restore();
    if(flash>0){flash-=dt;c.fillStyle='rgba(255,40,77,'+Math.max(0,flash*.56)+')';c.fillRect(0,0,W,H)}
    if(stick){
      radial(stick.ox,stick.oy,42,'#ffffff80');
      const dx=stick.x-stick.ox,dy=stick.y-stick.oy,q=Math.max(1,Math.hypot(dx,dy)/40);
      radial(stick.ox+dx/q,stick.oy+dy/q,16,'#bceeff77',0,true);
    }
  }
  function frame(now){
    requestAnimationFrame(frame);
    if(document.hidden)return;
    const dt=clamp((now-last)/1000,0,.16);
    last=now;
    if(lab.open){if(!reduced)scan(now/1000);return}
    if(dialog.open||mode==='draft')return;
    time+=dt;
    if(mode==='fight'){
      if(notice>0){notice-=dt;if(notice<=0)text('message','')}
      F.step(game,dt,...intent());
      events();update();
      if(!game.practice&&game.time-prev>=3)save();
    }
    c.clearRect(0,0,W,H);
    if(mode==='title'){intro();return}
    drawPlay(dt);
    if(mode==='lost'){if(now>=lock)popup('lost');return}
    if(game.state==='draft'&&game.practice){show('won');popup('won')}
    else if(game.state==='draft')draft();
    else if(game.state==='lost')death();
  }
  Art.logo($('logo'));resize();title();audioLabel();
  requestAnimationFrame(frame);
})();
