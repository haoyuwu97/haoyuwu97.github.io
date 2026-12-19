/* Original pixel illustrations. Build symmetric sprites on a small grid, then scale without interpolation. */
globalThis.Fleet=(()=>{
  'use strict';
  const C=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
  const T=Math.PI*2;
  const cache={};
  const craft={
    // Each polygon lists the centre-to-starboard half of one layer of the hull.
    player:[
      ['171333',[0,0,3,4,5,17,9,21,10,13,12,9,14,13,14,22,21,30,23,25,24,24,26,26,27,41,17,38,15,45,10,45,9,42,5,44,0,42]],
      ['423077',[0,4,3,8,4,19,13,24,21,32,25,29,26,39,12,35,9,41,6,40,0,37]],
      ['9a8bc6',[4,20,20,32,14,33,7,30,2,32]],
      ['ebdaec',[6,20,22,32,7,27]],
      ['fff4d6',[6,21,20,30,12,27,6,25]],
      ['ed4656',[13,28,23,32,25,36,18,33,13,31]],
      ['ff9571',[17,30,24,33,24,35,18,32]],
      ['4a3269',[0,19,8,26,10,40,7,42,0,40]],
      ['af2558',[5,30,8,28,9,39,5,41]],
      ['ff5040',[5,31,7,30,8,36,5,39]],
      ['354274',[10,17,12,10,14,15,15,34,13,41,10,41]],
      ['9379b7',[10,18,12,11,13,14,13,35,10,38]],
      ['f9d9da',[10,20,12,13,13,32,10,35]],
      ['ff5746',[10,17,12,12,13,19,13,26,10,22]],
      ['ffb551',[11,17,12,13,12,21,11,21]],
      ['fffcdf',[10,25,12,26,12,30,10,31]],
      ['251842',[10,37,15,35,15,42,10,42]],
      ['3e779d',[10,39,14,37,14,41,10,42]],
      ['a8faff',[11,40,14,39,14,42,11,42]],
      ['7064af',[0,1,3,7,5,20,5,34,3,39,0,41]],
      ['fffbea',[0,1,2,6,4,21,2,29,0,28]],
      ['ee4556',[0,2,2,8,2,14,0,12]],
      ['ffae65',[0,4,1,7,1,11,0,10]],
      ['ffefe7',[0,24,4,24,4,34,0,31]],
      ['201b50',[0,13,3,17,4,25,0,29]],
      ['1586aa',[0,14,2,18,3,24,0,26]],
      ['46eef9',[0,15,2,20,2,22,0,24]],
      ['ffffff',[0,16,1,18,1,21,0,21]],
      ['c9d4ff',[0,30,4,34,3,38,0,35]],
      ['3d1b50',[0,36,4,38,5,42,0,42]],
      ['10aacf',[0,38,3,39,3,42,0,42]],
      ['faffda',[0,40,2,40,2,42,0,42]],
      ['ff684d',[23,28,24,25,25,28,25,32,22,31]],
      ['ffefba',[23,27,24,26,24,30,23,30]]
    ],
    scout:[
      ['210e36',[0,3,5,6,12,0,11,12,5,16,0,19]],
      ['b32364',[0,5,5,8,11,2,9,11,0,17]],
      ['fc4858',[0,5,4,8,9,5,7,10,0,14]],
      ['ffb67e',[8,6,11,2,10,7,7,9]],
      ['5d1644',[0,4,4,8,0,13]],
      ['fff2b8',[0,6,2,8,0,10]]
    ],
    shard:[['5b173c',[0,0,8,3,0,11]],['ff8053',[0,1,5,4,0,9]],['fff9c9',[0,2,2,4,0,7]]],
    dart:[
      ['340b36',[0,0,3,8,9,5,6,17,0,27]],
      ['ff7629',[0,1,3,12,8,7,3,19,0,24]],
      ['ffe775',[0,0,1,14,6,12,0,19]],
      ['b92143',[0,18,4,14,0,24]]
    ],
    gunner:[
      ['2d113e',[0,2,8,4,12,0,15,12,11,23,0,21]],
      ['8e278d',[0,3,10,7,12,2,14,14,10,21,0,19]],
      ['fc4db7',[0,6,9,10,13,5,9,18,0,16]],
      ['ffd2c0',[11,8,11,5,13,5,13,8]],
      ['531443',[0,3,6,8,5,14,0,17]],
      ['ff72a8',[0,4,4,8,3,12,0,14]],
      ['fffab7',[0,6,3,9,0,12]]
    ],
    mine:[
      ['401235',[0,4,6,0,9,5,15,5,13,11,18,15,14,20,16,24,9,24,6,30,0,27]],
      ['c7363f',[0,5,6,2,8,8,14,6,11,12,16,15,12,18,14,22,8,22,6,28,0,25]],
      ['ff9239',[0,6,5,3,7,10,13,15,0,25]],
      ['762038',[0,8,8,14,0,21]],['ffe074',[0,10,4,14,0,18]]
    ],
    titan:[
      ['210e37',[0,5,9,9,15,6,25,10,34,1,43,0,39,17,48,27,44,49,38,57,24,46,7,54,0,51]],
      ['5a2064',[0,8,17,9,25,13,37,4,41,2,36,18,45,29,40,54,24,42,8,51,0,46]],
      ['b22470',[0,10,22,14,39,6,35,20,42,34,25,30,6,47,0,42]],
      ['fe4266',[0,12,18,13,33,19,29,33,14,39,0,35]],
      ['431c57',[12,13,24,13,36,25,30,34,25,47,14,40]],
      ['99398e',[18,20,32,25,24,42,19,40]],
      ['ed3c69',[32,11,39,5,35,24,43,32,40,49,33,44,29,22]],
      ['ff935a',[32,13,39,5,33,23,37,37,30,27]],
      ['fcdf8b',[36,10,39,5,34,19,31,17]],
      ['300e48',[0,0,7,5,9,15,18,21,17,37,0,45]],
      ['852962',[0,2,6,7,7,16,15,23,14,33,0,42]],
      ['ff4566',[0,3,5,12,5,17,0,20]],
      ['ff9663',[0,9,3,13,0,16]],
      ['401344',[0,14,12,24,9,33,0,37]],
      ['ff3f72',[0,16,9,25,0,35]],
      ['ffab4b',[0,18,7,25,0,32]],
      ['fffbd9',[0,20,4,25,0,29]],
      ['ff985f',[16,17,26,22,19,23,17,26]],
      ['ffedd3',[19,19,24,21,21,22]],
      ['ff5578',[19,30,24,36,21,41,19,38]]
    ]
  };
  // Distinct silhouettes and palettes for the rotating Titan encounters.
  const recolor=(palette,parts)=>[
    ...craft.titan.map(([k,pts])=>[palette[k]||k,pts]),...parts
  ];
  craft.eclipse=recolor({'fe4266':'ae70fa','b22470':'6545d2','ff5578':'4cbeff','ff3f72':'65eeff','ffab4b':'86f5ff','ff935a':'75bfff','ed3c69':'613dc0','99398e':'5c65cb'},[
    ['150e3e',[28,23,45,4,54,0,48,11,47,42,52,51,39,43]],
    ['734bde',[30,23,51,3,42,22,49,47,38,39]],
    ['73eeff',[34,22,48,8,40,21,44,37]]
  ]);
  craft.furnace=recolor({'fe4266':'ff9537','b22470':'b73721','ff5578':'fff8ac','ff3f72':'ff9633','ffab4b':'ffec61','ff935a':'ffed91','ed3c69':'e4591d','99398e':'6e193b'},[
    ['211336',[24,11,43,14,48,23,48,46,33,46,27,39]],
    ['c94d2b',[27,14,41,16,45,24,45,42,33,42,30,36]],
    ['ffbe47',[30,18,43,22,43,38,34,38]],
    ['621737',[33,23,43,26,43,30,33,28]],
    ['621737',[33,31,43,33,43,37,34,36]]
  ]);
  function sprite(name){
    if(cache[name])return cache[name];
    const shapes=craft[name];
    const w=1+Math.max(...shapes.flatMap(item=>item[1].filter((_,i)=>!(i%2))));
    const h=1+Math.max(...shapes.flatMap(item=>item[1].filter((_,i)=>i%2)));
    const canvas=C(2*w-1,h),ctx=canvas.getContext('2d');
    // Integer scanlines avoid translucent seams along the mirrored spine.
    for(const [color,pts] of shapes){
      ctx.fillStyle='#'+color;
      for(let y=0;y<h;y++){
        const cuts=[];
        for(let i=0;i<pts.length;i+=2){
          const j=(i+2)%pts.length;
          if((pts[i+1]>y)!==(pts[j+1]>y)){
            cuts.push(pts[i]+(pts[j]-pts[i])*(y-pts[i+1])/(pts[j+1]-pts[i+1]));
          }
        }
        cuts.sort((a,b)=>a-b);
        for(let i=0;i+1<cuts.length;i+=2){
          const x=Math.round(cuts[i]),n=Math.round(cuts[i+1])-x+1;
          ctx.fillRect(w-1+x,y,n,1);ctx.fillRect(w-x-n,y,n,1);
        }
      }
    }
    return cache[name]=canvas;
  }
  function glow(c,x,y,r,col,alpha=1){
    const key='bloom'+col;
    if(!cache[key]){
      const tile=C(96,96),q=tile.getContext('2d'),a=q.createRadialGradient(48,48,0,48,48,48);
      a.addColorStop(0,col);a.addColorStop(.27,col+'91');a.addColorStop(.6,col+'39');a.addColorStop(1,col+'00');
      q.fillStyle=a;q.fillRect(0,0,96,96);cache[key]=tile;
    }
    c.save();c.globalAlpha*=alpha;c.globalCompositeOperation='lighter';
    c.drawImage(cache[key],x-r,y-r,r*2,r*2);c.restore();
  }
  function ship(c,kind,x,y,a,size,t,boost=false,skin=0){
    const s=sprite(skin===1?'eclipse':skin===2?'furnace':kind),u=size/s.width,v=s.height*.5;
    c.save();c.imageSmoothingEnabled=false;c.translate(x,y);c.rotate(a+Math.PI*.5);c.scale(u,u);
    if(kind==='player'){
      for(const dx of [0,-12,12]){
        const len=(dx?15:21)*(boost?1.74:1)*(.89+Math.sin(t*41+dx)*.12+Math.sin(t*24)*.08);
        const cy=41-v;
        glow(c,dx,cy+len*.36,len*.98,boost?'#ff872b':'#09b9ff',.84);
        for(let i=0;i<len;i++){
          const f=i/len,z=Math.floor((1-f)*3.4);
          c.fillStyle=boost?(f<.4?'#fffbab':'#ff8543'):(f<.3?'#e6ffff':f<.66?'#3aefff':'#448cff');
          c.fillRect(dx-z+.5,Math.floor(cy+i),z*2+1,1);
        }
      }
    }
    c.drawImage(s,-s.width/2,-v);
    if(kind==='titan')glow(c,0,-v+25,13,'#ff415d',.8+.2*Math.sin(8*t));
    c.restore();
  }
  const glyphs={
    C:['0111111','1111111','1100000','1100000','1100000','1100000','1100000','1111111','0111111'],
    O:['0111110','1111111','1100011','1100011','1100011','1100011','1100011','1111111','0111110'],
    A:['0111110','1111111','1100011','1100011','1111111','1111111','1100011','1100011','1100011'],
    L:['110000','110000','110000','110000','110000','110000','110000','111111','111111'],
    E:['111111','111111','110000','111110','111110','110000','110000','111111','111111'],
    S:['0111111','1111111','1100000','1111110','0111111','0000011','0000011','1111111','1111110']
  };
  function logo(canvas){
    const cells=[];let x=0;
    for(const ch of 'COALESCE'){
      glyphs[ch].forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='1')cells.push([x+i*5+(8-j),j*5])}));
      x+=glyphs[ch][0].length*5+6;
    }
    canvas.width=x+16;canvas.height=66;
    const c=canvas.getContext('2d');
    function layer(d,pad,col){
      for(const [i,j] of cells){
        c.fillStyle=typeof col==='function'?col(j):col;
        c.fillRect(7+i-pad,4+j+d-pad,5+2*pad,5+2*pad);
      }
    }
    for(let n=10;n>=0;n--)layer(n,4,'#140f32');
    layer(8,1,'#642757');layer(5,1,'#e04a63');layer(2,1,'#fa7949');
    layer(0,0,j=>['#fffceb','#fffeed','#fff9d2','#fff5bf','#ffe396','#ffcf71','#ffb455','#ff9246','#ffcf72'][j/5]);
    for(const [i,j] of cells){
      c.fillStyle=j>15?'#ffc476':'#ffffff';c.fillRect(7+i,4+j,5,1);
    }
  }
  return {ship,glow,logo};
})();
