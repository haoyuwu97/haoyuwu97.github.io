/* Coalesce. Gameplay rules inspired by materials research. All timings and distances are arcade settings. */
((root)=>{
 'use strict';
 const systems=[
   {key:'exchange',name:'Vitria',color:'#ff856e',field:'Vitrimers',title:'Bond exchange',
    concept:'When an A site trades one B partner for another, how far does its chain move? I track these exchanges in vitrimer networks.',
    tactic:'Wait for the bonds to switch partners, then dash through either new link. Solid red links hurt.',
    tiers:['Tether two enemies and pulse damage through the bond. A lost target is replaced.','New bonds deal an extra burst on contact.','The tether converts enemy shots into crystals.']},
   {key:'ionic',name:'Flux',color:'#55ebff',field:'OMIEC transport',title:'Ionic gate',
    concept:'Why can an OECT carry different currents at the same gate voltage? I track how ions enter hydrated PEDOT:Tos films and linger near conducting chains.',
    tactic:'Catch two blue ions before they dock. If two reach Flux first, it fires a burst. Dodge the red shots.',
    tiers:['Crystals charge a gate that fires piercing bolts. It stays open as the charge fades.','Every dash also injects charge into the gate.','An open gate fires two parallel piercing bolts.']},
   {key:'lamella',name:'Shish',color:'#ffd469',field:'Nanorod crystallization',title:'Crystal growth',
    concept:'PVA chains can line up before they crystallize. I study where ordered regions first grow in a melt containing nanorods.',
    tactic:'Dash through the gold seed before the ridges grow. Otherwise slip between the solid crystal blades.',
    tiers:['Your dash seeds a rod. Four crystal blades grow on it, then fire at nearby targets.','Grow six blades along each rod.','A second volley grows from the same rod.']},
   {key:'memory',name:'Mneme',color:'#d8a1ff',field:'Shape-memory networks',title:'Echo drive',
    concept:'How can a network hold a temporary shape after unloading and recover it on cue? I study that cycle in model networks. Mneme remembers a path.',
    tactic:'Mneme records your route, then retraces it with a damaging echo. Dash through the violet starting mark to erase it.',
    tiers:['A ghost ship repeats your dash after a short delay, damaging enemies along its path.','The returning ghost also captures enemy shots.','A second ghost retraces the route in reverse.']},
   {key:'span',name:'Nexus',color:'#68ffb0',field:'Percolation',title:'Spanning path',
    concept:'My simulations ask how conductive nanorods form a path across a polymer. Break the one contact shared by every route and the current stops.',
    tactic:'Trace the glowing circuit between the two terminals. Dash through the bright center bridge before the network conducts.',
    tiers:['Leave contacts as you fly. A connected path from ship to enemy sends a current through it.','Bridge wider gaps between contacts.','Branch the current to a second reachable enemy.']}
 ];
 const keys=systems.map(d=>d.key),mods=Object.fromEntries(systems.map(s=>[s.key,[s.title,s.tiers[0],s.tiers[1],3]]));
 // Every pair works in either acquisition order. Boss Lab offers one pair per Titan.
 const pairs=[
   ['exchange','ionic','Bond pulses feed the gate. Switching targets gives it a larger charge.'],
   ['ionic','span','While the gate is open, each current launches a piercing bolt from the last contact.'],
   ['lamella','memory','Each echo fires two extra crystal blades at the end of its flight.'],
   ['memory','exchange','A tether between you and your echo catches enemy shots and turns them into crystals.'],
   ['span','lamella','Crystal blades act as extra contacts on both sides of your dash.']
 ];
 function links(modules,key){
   const out=[];
   for(const [a,b,detail] of pairs){
     const other=key===a?b:key===b?a:null;
     if(other&&modules[other])out.push({key:other,detail});
   }
   return out;
 }
 const idx=wave=>(Math.floor((wave-1)/3)%systems.length+systems.length)%systems.length;
 const tau=2*Math.PI,point=b=>({x:b.x,y:b.y}),lerp=(a,b,t)=>({x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y)});
 const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
 function near(q,a,b){
   const x=b.x-a.x,y=b.y-a.y,t=clamp(((q.x-a.x)*x+(q.y-a.y)*y)/(x*x+y*y||1),0,1);
   return Math.hypot(q.x-a.x-x*t,q.y-a.y-y*t);
 }
 // Reachability on an undirected contact graph, with a predecessor path for the display.
 function path(nodes,edges,start,end){
   const todo=[start],prev=Array(nodes.length).fill(-1);
   prev[start]=start;
   for(const i of todo){
     if(i===end)break;
     for(const [a,b] of edges){
       const j=a===i?b:b===i?a:-1;
       if(j>=0&&prev[j]<0){prev[j]=i;todo.push(j)}
     }
   }
   if(prev[end]<0)return [];
   const out=[end];while(out[0]!==start)out.unshift(prev[out[0]]);return out;
 }
 function init(g){
   g.lab={bonds:[],pulse:0,gate:0,ions:0,open:false,ionFire:0,prints:[],relays:[],spark:0};
   g.refresh=true;
 }
 function bossStart(g,b){
   b.form=idx(g.wave);b.special=1.07;b.open=0;b.attack=null;
   delete b.rays;
 }
 function restore(g){
   if(!g.lab)init(g);
   const b=g.foes.find(f=>f.kind==='titan');
   if(b&&!Number.isInteger(b.form))bossStart(g,b);
 }
 function onResize(g,x,y){
   restore(g);
   const r=g.lab,f=g.foes.find(b=>b.kind==='titan'),a=f?.attack;
   for(const p of [...r.relays,r.origin,...r.prints.flatMap(t=>[t.start,t.end]),...(a?.pts||[])]){
     if(p){p.x*=x;p.y*=y}
   }
   // Crystal fields use a perpendicular spacing in screen units, so reseed on rotation.
   if(f&&a&&f.form===2&&Math.abs(x-y)>.03){f.attack=null;f.special=.45}
 }
 function crystalRows(a){
   const [one,two]=a.pts,x=two.x-one.x,y=two.y-one.y,d=Math.hypot(x,y)||1;
   const rows=[];
   for(let i=0;i<7;i++){
     const len=a.width*clamp((a.t-1.45-Math.abs(i-3)*.1)*2.95,0,1);
     const p=lerp(one,two,i/6);
     rows.push([{x:p.x-len*y/d,y:p.y+len*x/d},{x:p.x+len*y/d,y:p.y-len*x/d},len]);
   }
   return rows;
 }
 function build({nearest,dist,angle,unit,dt,event,hit,hurt,drop,take,bolt,rand}){
   const damage=(g,n)=>n*(1+.055*(g.wave-1));
   function dash(g){g.lab.origin=point(g.p);if(g.mods.ionic>=2)charge(g)}
   function charge(g){
     const s=g.lab;
     if(g.mods.ionic)s.ions=Math.min(6,s.ions+2.4);
   }
   function shot(g,o,f,level,n,offset=0){
     const v=unit(angle(o,f)),speed=level===1?790:595;
     g.shots.push({x:o.x-offset*v.y,y:o.y+offset*v.x,vx:speed*v.x,vy:speed*v.y,
       hit:[],left:level===1?3:1,n:damage(g,n),module:level});
   }
   function convert(g,a,b,width){
     for(const v of g.bolts)if(!v.dead&&near(v,a,b)<width+v.r){v.dead=true;drop(g,v);event(g,'convert',v)}
   }
   function exchange(g,s){
     s.pulse-=dt;
     const old=s.bonds;
     let a=g.foes.find(f=>f.id===old[0]&&f.hp>0),b=g.foes.find(f=>f.id===old[1]&&f.hp>0);
     if(!a){a=b||nearest(g,g.p);b=null}
     if(!a){s.bonds=[];return}
     if(!b)b=nearest(g,a,[a.id]);
     s.bonds=[a.id,b?.id||0];
     const changed=old[0]!==a.id||old[1]!==s.bonds[1];
     if(g.mods.ionic&&(changed||s.pulse<=0))s.ions=Math.min(6,s.ions+(changed?1.65:.72));
     if(s.pulse<=0||changed&&g.mods.exchange>=2){
       s.pulse=.63;
       hit(g,a,damage(g,1.15));if(b)hit(g,b,damage(g,1.15));
       event(g,'wire',a,{to:point(b||g.p),i:0});
     }
     if(g.mods.exchange>=3)convert(g,a,b||g.p,6);
   }
   function contacts(track){
     const a=track.start,b=track.end,center=lerp(a,b,.5),d=dist(a,b)||1;
     const r=110*clamp((track.t-.08)*2,0,1);
     return [-1,1].map(k=>({x:center.x+k*r*(a.y-b.y)/d,y:center.y+k*r*(b.x-a.x)/d}));
   }
   function conduct(g,s){
     const k=g.mods.span,reach=k===1?168:235;
     s.relays=s.relays.filter(q=>(q.age+=dt)<3.4);
     if(!s.relays.length||dist(g.p,s.relays.at(-1))>81){
       s.relays.push({...point(g.p),age:0});
       if(s.relays.length>19)s.relays.shift();
     }
     if((s.spark-=dt)>0)return;
     const nodes=[g.p,...s.relays,...g.drops.slice(-11)],edges=[];
     if(g.mods.lamella)for(const q of s.prints)nodes.push(lerp(q.start,q.end,.5),...contacts(q));
     for(let a=0;a<nodes.length;a++)for(let b=a+1;b<nodes.length;b++){
       if(dist(nodes[a],nodes[b])<=reach)edges.push([a,b]);
     }
     const foes=g.foes.filter(f=>f.hp>0&&f.warm<=0).sort((a,b)=>dist(g.p,a)-dist(g.p,b));
     let n=0;
     for(const f of foes){
       const links=[];
       for(let i=0;i<nodes.length;i++)if(dist(nodes[i],f)<=reach)links.push([i,nodes.length]);
       if(!links.length)continue;
       const net=[...nodes,f],ids=path(net,edges.concat(links),0,nodes.length);
       if(!ids.length)continue;
       for(let i=1;i<ids.length;i++)event(g,'wire',net[ids[i-1]],{to:point(net[ids[i]]),i:4});
       if(g.mods.ionic&&s.open)shot(g,net[ids.at(-2)],f,1,1.3);
       hit(g,f,damage(g,1.7+.3*Math.min(4,ids.length-2)));
       if(++n===(k===3?2:1))break;
     }
     s.spark=n?.57:.12;
   }
   function gate(g,s){
     // Finite ion delivery and separate opening/closing thresholds give history dependence.
     const incoming=Math.min(s.ions,dt*5.6);
     s.ions-=incoming;s.gate=clamp(s.gate+incoming-dt*.64,0,6);
     if(s.gate>=3)s.open=true;
     if(s.gate<=.72)s.open=false;
     if((s.ionFire-=dt)>0||!s.open)return;
     const f=nearest(g,g.p);if(!f)return;
     const twin=g.mods.ionic===3;
     shot(g,g.p,f,1,1.55,twin?8:0);if(twin)shot(g,g.p,f,1,1.55,-8);
     s.ionFire=.31;
   }
   function imprints(g,s){
     if(s.origin&&g.p.dash<=0){
       if(g.mods.lamella||g.mods.memory)s.prints.push({start:s.origin,end:point(g.p),t:0,fired:0,tag:[[],[]]});
       s.origin=null;
     }
     for(const track of s.prints){
       track.t+=dt;
       const {start,end,t}=track,m=g.mods;
       if(m.lamella&&track.fired<(m.lamella===3?2:1)&&t>.83+track.fired*.64){
         const count=m.lamella===1?4:6;
         const f=nearest(g,lerp(start,end,.5));
         if(f){
           for(let i=0;i<count;i++){
             const pos=lerp(start,end,(i+.5)/count);
             shot(g,pos,f,2,1.3);event(g,'spark',pos);
           }
           track.fired++;
         }
       }
       if(m.memory){
         for(let i=0;i<(m.memory===3?2:1);i++){
           const u=(t-.75-i*.59)/.29;
           if(u<0||u>1)continue;
           const o=lerp(start,end,i?1-u:u);
           for(const f of g.foes)if(f.hp>0&&f.warm<=0&&!track.tag[i].includes(f.id)&&dist(o,f)<f.r+30){
             track.tag[i].push(f.id);hit(g,f,damage(g,6));
           }
           if(m.memory>=2)convert(g,o,o,43);
           if(m.exchange)convert(g,o,g.p,10);
           if(m.lamella&&u+dt/.29>1){
             const f=nearest(g,o);
             if(f)for(const offset of [-9,9])shot(g,o,f,2,1.15,offset);
           }
         }
       }
     }
     s.prints=s.prints.filter(q=>q.t<2.25);
   }
   function weapons(g){
     const s=g.lab,m=g.mods;
     if(m.exchange)exchange(g,s);
     if(m.ionic)gate(g,s);
     if(m.span)conduct(g,s);
     imprints(g,s);
   }
   function attack(g,b){
     const p=g.p,w=g.w,h=g.h,k=b.form,l=Math.min(w,h);
     const x=clamp(p.x,.21*w,.79*w),y=clamp(p.y,.22*h,.78*h);
     const a={t:0,pts:[],pairs:[],timer:0};b.attack=a;
     if(k===0){
       const dx=Math.min(.24*w,176),dy=Math.min(.22*h,115);
       const cx=clamp(x,dx+12,w-dx-12),cy=clamp(y,dy+12,h-dy-12);
       a.pts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>({x:cx+dx*u,y:cy+dy*v}));
       a.pairs=[[0,1],[2,3]];a.side=rand(g)<.5;
     }else if(k===1){
       const center=angle(b,p);
       for(let i=-1;i<=1;i++){
         const v=unit(center+i*.63);
         a.pts.push({x:clamp(b.x+v.x*l*.78,17,w-17),y:clamp(b.y+v.y*l*.78,17,h-17),spent:false});
       }
       a.caught=0;a.docked=0;
     }else if(k===2){
       const vertical=w<h,dx=vertical?0:Math.min(.32*w,278),dy=vertical?Math.min(.31*h,270):0;
       const cx=clamp(x,dx+16,w-dx-16),cy=clamp(y,dy+16,h-dy-16);
       a.pts=[{x:cx-dx,y:cy-dy},{x:cx+dx,y:cy+dy},{x:cx,y:cy}];a.width=Math.min(142,l*.26);
     }else if(k===3){
       a.pts=[point(p)];a.timer=.046;
     }else{
       // Parallel branches at both electrodes share one critical middle contact.
       const vertical=w<h;
       const h0=vertical?x:y,d=Math.min(86,l*.17);
       a.pts=[[.04,0],[.22,-1],[.22,1],[.39,0],[.61,0],[.78,-1],[.78,1],[.96,0]].map(([u,v])=>
         vertical?{x:h0+v*d,y:u*h}:{x:u*w,y:h0+v*d});
       a.pairs=[[0,1],[0,2],[1,3],[2,3],[3,4],[4,5],[4,6],[5,7],[6,7],[1,2],[5,6]];
     }
   }
   function disrupt(g,b){
     g.counters=(g.counters||0)+1;
     b.attack=null;b.open=2.35;b.shot=Math.max(b.shot,1.35);
     for(const v of g.bolts)if(dist(v,g.p)<147)v.dead=true;
     event(g,'exposed',b);hit(g,b,b.full*.047/(1+.25*(g.mods.boost||0)));
   }
   function radiusFan(g,b,n,v,offset=0){
     for(let i=0;i<n;i++)bolt(g,b,tau*i/n+offset,v);
   }
   function special(g,b,angry){
     const k=b.form,p=g.p;
     if(!b.attack){
       if((b.special-=dt)>0)return;
       attack(g,b);b.special=angry?.86:1.52;
     }
     const a=b.attack,q=a.pts;
     const t=a.t+=dt;
     const crossed=(u,v,w)=>near(p,q[u],q[v])<w;
     if(k===0){
       if(t>=.77&&!a.swapped){
         a.pairs=a.side?[[0,2],[1,3]]:[[0,3],[1,2]];a.swapped=true;
       }
       if(a.swapped&&a.pairs.some(([i,j])=>crossed(i,j,p.dash>0?30:13))){
         if(p.dash>0)return disrupt(g,b);
         if(t>=1.68&&t<2.65)hurt(g);
       }
       if(t>2.65)b.attack=null;
     }else if(k===1){
       for(const o of q)if(!o.spent){
         const d=dist(o,b),v=unit(angle(o,b));
         if(t>.65){o.x+=dt*139*v.x;o.y+=dt*139*v.y}
         if(dist(o,p)<(p.dash>0?96:61)){
           o.spent=true;a.caught++;take(g,o);if(a.caught>=2)return disrupt(g,b);
         }else if(d<35&&t>.65){
           o.spent=true;a.docked++;
           if(a.docked>=2){radiusFan(g,b,16,179,angle(b,p));b.attack=null;return}
         }
       }
       if(t>7)b.attack=null;
     }else if(k===2){
       if(p.dash>0&&t<1.7&&dist(q[2],p)<48)return disrupt(g,b);
       for(const [u,v,len] of crystalRows(a))if(len>6&&near(p,u,v)<15)hurt(g);
       if(t>3.05){
         for(const o of q.slice(0,2))for(let i=-1;i<=1;i++)bolt(g,o,angle(o,p)+i*.4,154);
         b.attack=null;
       }
     }else if(k===3){
       if(t<1.82&&(a.timer-=dt)<=0){a.timer=.046;q.push(point(p))}
       if(t>1.82&&dist(q[0],p)<48&&p.dash>0)return disrupt(g,b);
       if(t>=2.62){
         const u=clamp((t-2.62)/1.34,0,1)*(q.length-1);
         a.head=lerp(q[Math.floor(u)],q[Math.ceil(u)],u%1);
         if(dist(a.head,p)<32)hurt(g);
         if((a.timer-=dt)<=0){
           a.timer=.27;bolt(g,a.head,angle(a.head,p),188);
         }
       }
       if(t>4.06)b.attack=null;
     }else{
       if(p.dash>0&&crossed(3,4,35)){
         a.pairs=a.pairs.filter(([i,j])=>i!==3||j!==4);
         if(!path(q,a.pairs,0,7).length)return disrupt(g,b);
       }
       if(t>1.69&&a.pairs.some(([i,j])=>crossed(i,j,14)))hurt(g);
       if(t>2.67)b.attack=null;
     }
   }
   function titan(g,b){
     const p=g.p,angry=b.hp<=b.full*.5,k=b.form;
     b.open=Math.max(0,b.open-dt);
     if(!b.open)special(g,b,angry);
     if(b.hp<=0||g.state!=='fight')return;
     const a=angle(b,p),v=125+Math.min(75,g.wave*3);
     const x=g.w*(.5+.295*Math.sin(b.age*(.75+.056*k)));
     const y=g.h*(.27+.105*Math.sin(b.age*1.57));
     const freedom=b.open>0?.12:k===1&&b.attack?.14:1;
     const z=unit(Math.atan2(y-b.y,x-b.x)),speed=freedom*Math.min(121,Math.hypot(x-b.x,y-b.y)*2);
     b.x+=z.x*speed*dt;b.y+=z.y*speed*dt;
     b.x=clamp(b.x,b.r,g.w-b.r);b.y=clamp(b.y,b.r,g.h-b.r);
     if(b.shot>0)return;
     const n=(angry?11:8)+Math.min(6,Math.floor(g.wave/4));
     if(k===0){
       for(let i=-2;i<=2;i++)bolt(g,b,a+.21*i,v*1.54,true);
       if(b.phase%3===2)radiusFan(g,b,n,v,b.spin);
     }else if(k===1){
       for(let i=-1;i<=1;i++)bolt(g,b,a+.31*i,v*1.45);
       if(angry)bolt(g,b,a,v*1.97,true);
     }else if(k===2){
       for(let i=-3;i<=3;i++)bolt(g,b,a+i*.19,v*(i%2?1.36:1));
     }else if(k===3){
       const past=b.attack?.pts[0]||p;
       for(let i=-1;i<=1;i++)bolt(g,b,angle(b,past)+i*.32,v*1.5,true);
     }else{
       radiusFan(g,b,n,v,b.spin);bolt(g,b,a,v*1.65,true);
     }
     b.spin+=.31;b.shot=angry?.94:1.29;b.phase++;event(g,'volley',b);
   }
   return {weapons,dash,charge,titan,contacts};
 }
 const api={systems,keys,pairs,links,mods,idx,path,init,bossStart,restore,onResize,crystalRows,build,lerp};
 root.Polymer=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
