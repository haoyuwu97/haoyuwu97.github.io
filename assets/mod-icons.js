/* Coalesce. Five 24 px micro-instruments, cached as horizontal runs. */
globalThis.ModuleIcons=(()=>{
  const palette=[
    '411839 912448 ec444e ff8e57 ffde99 fffbe1',
    '14265a 285997 009ac0 20e8dd 9dfff7 f8ffff',
    '593146 b96e36 f3a739 ffda68 fff2af fffff2',
    '37205e 7734aa a258f9 ff6ed3 ffbbec fff5ff',
    '103242 18645e 15b781 52fbb9 c9ff9d ffffea'
  ].map(s=>(s+' 292650 776893 bab6da f6f8ff 146060 2ab793 aaffdc').split(' ').map(v=>'#'+v));
  function build(id){
    const data=new Uint8Array(24*24),runs=[];
    const rect=(x,y,w,h,v)=>{
      for(let j=y;j<y+h;j++)data.fill(v,24*j+x,24*j+x+w);
    };
    const line=(x,y,u,v,col,w=1)=>{
      const n=Math.max(Math.abs(u-x),Math.abs(v-y)),d=w>>1;
      for(let i=0;i<=n;i++)rect(Math.round(x+(u-x)*i/n)-d,Math.round(y+(v-y)*i/n)-d,w,w,col);
    };
    const node=(x,y)=>{
      rect(x-2,y-3,5,7,7);rect(x-3,y-2,7,5,7);
      rect(x-2,y-2,5,5,8);rect(x-3,y-1,6,3,9);rect(x-1,y-3,3,5,9);
      rect(x-2,y-2,4,4,2);rect(x-2,y-2,3,3,3);rect(x-1,y-1,2,2,4);
      rect(x-2,y-2,2,1,10);rect(x-2,y-1,1,1,10);rect(x,y,1,1,6);
    };
    if(id===0){
      // Exchange junction, two paired ligands and an entering bond.
      for(const [a,b] of [[5,5],[18,5],[5,18],[18,18]]){
        line(a,b,11,11,1,4);line(a,b,11,11,3,3);line(a,b-1,11,10,5);
      }
      for(const d of [8,11,14]){rect(d,4,2,2,3);rect(22-d,18,2,2,3)}
      [[5,5],[18,5],[5,18],[18,18]].forEach(([a,b])=>node(a,b));
      rect(9,9,6,6,1);rect(10,10,4,4,3);rect(11,8,2,8,4);rect(8,11,8,2,4);
      rect(10,10,4,4,5);rect(11,11,2,2,6);
    }
    if(id===1){
      for(const x of [2,17]){
        rect(x,4,5,16,1);rect(x,5,4,13,2);rect(x,5,2,13,3);
        rect(x+(x===2?3:0),6,2,12,4);rect(x+(x===2?4:0),7,1,10,5);
        for(const y of [3,18]){
          rect(x-1,y,7,3,7);rect(x-1,y,6,2,8);rect(x,y,4,1,10);
        }
      }
      for(const [x,y] of [[13,3],[10,11],[13,19]]){
        rect(x-2,y-3,5,7,2);rect(x-3,y-2,7,5,3);
        rect(x-2,y-2,5,5,3);rect(x-2,y,5,1,6);rect(x,y-2,1,5,6);rect(x-2,y-2,1,1,5);
      }
      rect(14,9,1,2,4);rect(9,16,1,2,4);
    }
    if(id===2){
      for(const s of [-1,1]){
        for(const [y,w] of [[18,5],[14,8],[10,10],[6,7]]){
          const x=s===1?13:10;
          for(let d=1;d<w;d++){
            const r=y+2-Math.floor(d*.55),j=x+s*d;
            rect(j,r,1,Math.min(4,w-d+1),11);
            rect(j,r,1,Math.min(3,w-d),12);
            rect(j,r,1,1,13);
          }
        }
      }
      rect(10,2,4,20,1);rect(10,2,3,19,3);rect(11,1,2,20,4);rect(11,2,1,17,5);
      for(const y of [2,7,11,15,20]){
        rect(9,y,6,3,2);rect(9,y,6,2,4);rect(10,y,4,1,6);
      }
    }
    if(id===3){
      for(let i=0;i<=9;i++){
        for(const x of [11-i,12+i]){
          const t=2+i;
          rect(x,t+7,1,4,1);rect(x,t+7,1,2,3);rect(x,t+11,1,2,2);
          rect(x,t,1,6,1);rect(x,t,1,4,3);rect(x,t,1,2,5);
          if(i<4){rect(x,t+1,1,7-i,4);rect(x,t,1,1,6)}
        }
      }
      rect(11,4,2,6,3);rect(11,5,2,3,6);
      for(const x of [6,16]){rect(x,8,2,5,4);rect(x,6,2,4,5);rect(x,5,1,3,6)}
      for(const y of [11,15,19]){rect(11,y,2,3,4);rect(11,y+1,2,1,6)}
    }
    if(id===4){
      for(const [x,y,u,v] of [[2,16,7,6],[7,6,15,17],[15,17,21,8],[11,12,16,5],[12,12,8,19]]){
        line(x,y,u,v,1,3);line(x,y,u,v,3,2);line(x,y,u,v,5);
      }
      for(const x of [1,20]){
        rect(x,5,3,14,7);rect(x,5,2,13,8);
        rect(x,5,1,11,9);rect(x,5,2,1,10);
      }
      for(const [x,y] of [[2,16],[7,6],[15,17],[21,8],[11,12],[16,5],[8,19]]){
        rect(x-1,y-2,3,5,2);rect(x-2,y-1,5,3,2);rect(x-1,y-1,3,3,4);rect(x-1,y-1,2,2,6);
      }
    }
    for(let j=0;j<24;j++)for(let i=0;i<24;){
      const color=data[j*24+i],x=i++;
      while(i<24&&data[j*24+i]===color)i++;
      if(color)runs.push([x,j,i,color-1]);
    }
    return runs;
  }
  const sprites=palette.map((_,i)=>build(i));
  function draw(ctx,index,x,y,size,tSeconds=0){
    const cols=palette[index],u=Math.ceil(x-size/2),v=Math.ceil(y-size/2);
    const sx=(Math.floor(x+size/2)-u)/24,sy=(Math.floor(y+size/2)-v)/24;
    const p=Math.floor((tSeconds*15)%51)-5;
    ctx.save();
    for(const [a,b,c,i] of sprites[index]){
      const ax=Math.round(a*sx),by=Math.round(b*sy);
      ctx.fillStyle=(i===3||i===4)&&Math.abs(a+b-p)<2?cols[5]:cols[i];
      ctx.fillRect(u+ax,v+by,Math.round(c*sx)-ax,Math.round((b+1)*sy)-by);
    }
    ctx.restore();
  }
  return {draw};
})();
