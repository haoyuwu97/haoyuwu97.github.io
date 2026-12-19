/* Coalesce: pixel portraits. Every creature has its own articulated silhouette.
   The source grid and animation phases are independent of screen scale. */
globalThis.TitanArt=(()=>{
  'use strict';
  const N=109,O=54,TAU=Math.PI*2,{round,sin,cos,PI}=Math;
  const palettes=[
    '180e32 3e1038 751b46 ad2351 f03952 ff6746 ffa14d ffe49a',
    '0b1435 152457 193980 2458b1 1686c6 16c6df 65f6ef c3fff6',
    '201533 402044 73394b b66142 e79534 fcca56 ffe99a fffbdb',
    '180f35 37165f 66239b 9e35c7 ce4ce7 ff74d3 ffb3ea fff2e6',
    '0c1632 102b44 0c4755 006a67 0caa85 20dea0 96f481 e9ffad'
  ].map(p=>p.split(' ').map(v=>parseInt(v,16)));
  const white=0xfffdec, sky=0x85faff,gold=0xffda5b;
  const atlas=new Map();
  function paint(index,frame,angry,open){
    const tile=document.createElement('canvas');tile.width=tile.height=N;
    const ctx=tile.getContext('2d'),data=ctx.createImageData(N,N);
    const grid=new Uint32Array(N*N),pal=palettes[index],ink=pal[0];
    const col=v=>v<8?pal[v]:v;
    const t=frame/32*TAU,s=sin(t),q=cos(t),pulse=cos(t*3);
    const eye=open?0xfffbba:angry?0xff3869:[sky,0xffdd76,sky,0x7fffff,gold][index];
    let mirrored=true;
    function pixel(x,y,k){
      x=round(x);y=round(y);
      if(Math.abs(x)>O||Math.abs(y)>O)return;
      const row=(y+O)*N+O;
      grid[row+x]=k;if(mirrored)grid[row-x]=k;
    }
    function poly(v,...a){
      const k=col(v);let lo=60,hi=-60;
      for(let i=1;i<a.length;i+=2){lo=Math.min(lo,a[i]);hi=Math.max(hi,a[i])}
      for(let y=Math.ceil(lo);y<hi;y++){
        const cuts=[];
        for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
          if((a[i+1]>y)!==(a[j+1]>y))
            cuts.push(a[i]+(a[j]-a[i])*(y-a[i+1])/(a[j+1]-a[i+1]));
        }
        cuts.sort((a,b)=>a-b);
        for(let i=0;i<cuts.length;i+=2)
          for(let x=round(cuts[i]);x<=round(cuts[i+1]);x++)pixel(x,y,k);
      }
    }
    function dot(v,x,y,r=0){
      const k=col(v),rs=(r+.3)*(r+.3);
      x=round(x);y=round(y);
      for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(i*i+j*j<=rs)pixel(x+i,y+j,k);
    }
    function rod(v,r,x,y,u,w){
      const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(w-y))));
      for(let i=0;i<=n;i++)dot(v,x+(u-x)*i/n,y+(w-y)*i/n,r);
    }
    function stud(x,y,r,lamp){
      dot(0,x,y,r);dot(2,x,y,r-1);dot(5,x,y-1,r-2);
      dot(lamp||7,x,y-1,Math.max(0,r-3));dot(white,x-1,y-Math.max(1,r-2));
    }
    function diamond(v,x,y,w,h){poly(v,x-w,y,x,y-h,x+w,y,x,y+h+1)}
    function crown(y,r){
      const x=open?r+2:r;
      diamond(0,0,y,x+3,x+4);diamond(3,0,y,x+2,x+2);
      diamond(1,0,y,x+1,x+1);diamond(eye,0,y,x,x);
      if(open){
        diamond(0xff8b43,0,y,x-2,x-2);diamond(white,0,y,x-3,x-3);
        rod(white,0,0,y,x+5,y);rod(white,0,0,y-x-4,0,y+x+4);
      }else{
        diamond(0,0,y,x-2,x-1);diamond(pulse>.3?white:7,0,y,1,2);
      }
    }
    function crawler(){
      // The two braided side arms feed the same pair of pincers.
      const f=round(3*s),j=round(q*2),claw=round(2*sin(2*t));
      for(let i=0;i<3;i++){
        const l=round(sin(t*2+i*1.5)*3),x=29-i*6+l,y=5+i*7;
        poly(0,11,y-13,x+2,y-3,x+1,y+10,x-7,y+20,x-5,y+6,11,y);
        poly(3,12,y-10,x,y-2,x-1,y+9,x-5,y+15,x-3,y+4,12,y-3);
        poly(5,12,y-9,x,y-2,x-2,y+4,x-2,y,13,y-5);
        rod(6,0,x-1,y+4,x-3,y+10);
      }
      for(let i=0;i<2;i++){
        const z=i?1:-1;
        for(let n=0;n<=13;n++){
          const d=n/13,u=17+24*d+4*sin(d*PI);
          const a=-5-19*sin(d*PI)+d*(11+f)+z*3.7*sin(d*TAU+t);
          dot(0,u,a,4);dot(i?2:3,u,a,3);dot(i?5:6,u,a-1,2);dot(i?6:7,u-1,a-2);
        }
      }
      stud(32,-23,6,eye);stud(42,-13+f,5,eye);
      // Articulated pincer casing, thumb and moving claw.
      poly(0,34,-5+f,45,-5+f,50,4+f,48,18+f,43,24+f,31+claw,32+f,38,17+f,35,12+f,26,13+f,27,3+f);
      poly(3,33,-3+f,44,-3+f,48,5+f,46,18+f,34+claw,29+f,40,15+f,35,9+f,28,10+f);
      poly(4,34,-1+f,42,-2+f,47,5+f,44,15+f,38,11+f,30,8+f);
      poly(5,36,-2+f,43,-2+f,47,5+f,44,13+f,43,5+f);
      poly(6,43,15+f,46,9+f,45,17+f,34+claw,28+f);
      rod(7,0,40,-2+f,45,3+f);
      poly(0,26,4+f,38,6+f,36,13+f,28-claw,23+f,25-claw,14+f);
      poly(4,28,6+f,36,7+f,33,13+f,28-claw,20+f,27-claw,14+f);
      rod(6,1,29,8+f,28-claw,16+f);
      stud(36,4+f,5);
      // Antennae and carapace.
      rod(1,2,8,-11,15+j,-30);rod(5,1,8,-11,15+j,-30);
      stud(15+j,-30,4,eye);
      poly(0,0,-23,10,-19,20,-16,27,-8,20,8,10,15,0,21);
      poly(2,0,-21,18,-15,25,-8,18,7,0,18);
      poly(4,0,-19,16,-15,24,-8,20,-1,14,4,0,1);
      poly(5,0,-19,8,-15,13,-5,0,-9);
      poly(6,0,-19,9,-15,4,-15,0,-11);
      poly(7,13,-14,18,-13,23,-8,19,-8);
      poly(3,0,-3,10,-10,20,-7,17,-2,7,6,0,6);
      poly(0,0,3,18,-5,16,4,9,9,0,10);
      poly(eye,5,3,16,-2,13,4,8,5);
      rod(white,0,10,2,14,0);
      poly(4,10,9,17,5,13,14,7,18);
      rod(6,0,14,9,9,15);
      crown(-7,5);
      poly(5,0,10,6,10,0,18);rod(7,0,0,11,4,11);
    }
    function gate(){
      const f=round(s*5),z=round(s*2);
      // Tail, folded mantle and conducting rails.
      for(let i=0;i<17;i++){
        const y=-12-2*i,x=5*sin(i*.29+t);
        dot(1,x,y,3);dot(4,x,y-1,2);dot(6,x,y-1,1);
      }
      for(let i=0;i<3;i++){
        const y=-15-((frame+11*i)%32)*.82;
        dot(white,5*sin((-y-12)*.145+t),y,1);
      }
      poly(0,0,-17,9,-24,18,-14,35,-17+z,50,-25+f,48,-4+f,37,11+z,18,21,10,25,0,24);
      poly(2,0,-14,9,-22,17,-12,35,-15+z,49,-23+f,46,-4+f,35,9+z,17,19,0,21);
      poly(3,16,-9,36,-13+z,47,-20+f,41,2+f,29,11,16,14);
      poly(4,19,-10,36,-14+z,48,-22+f,42,-8+f,23,4);
      poly(5,17,-11,33,-15+z,48,-22+f,45,-16+f,33,-11+z,21,-6);
      rod(6,0,33,-14+z,48,-22+f);
      for(let i=0;i<3;i++){
        const x=27+i*6,y=-6-i*2+round(i*f/3);
        poly(1,x,y,x+3,y-2,x+1,y+7,x-4,y+11);
        rod(i===Math.floor((frame%24)/8)?white:5,0,x+1,y+1,x-2,y+7);
      }
      poly(5,27,11,39,3+z,28,15,20,17);
      poly(1,0,-22,7,-17,15,-7,11,7,12,21,0,29);
      poly(3,0,-20,5,-16,12,-6,6,4,0,5);
      poly(5,0,-20,3,-14,7,-7,0,-9);
      poly(2,0,17,10,12,8,21,0,27);
      poly(6,0,17,9,14,7,20,0,24);
      for(let i=0;i<4;i++){
        const u=(frame*2+i*16)%64,y=-6+round(u*.40),x=5+round(3*sin(i*2+t));
        dot(4,x,y,2);dot(white,x,y,1);
      }
      for(let i=0;i<2;i++){
        const x=i?21:13,k=i?-z:z;
        poly(0,x-4,-15+k,x,-21+k,x+4,-15+k,x+4,21-k,x,28-k,x-4,21-k);
        poly(3,x-3,-13+k,x,-19+k,x+3,-12+k,x+3,21-k,x,25-k,x-3,20-k);
        poly(6,x-2,-13+k,x,-19+k,x+1,-11+k,x+1,15-k,x-2,21-k);
        rod(white,0,x,-15+k,x,13-k);
        rod(2,1,x-2,-6,x+2,-6);
        rod(2,1,x-2,9,x+2,9);
      }
      stud(17,-6,4,eye);stud(17,9,4,eye);
      crown(0,6);
      poly(0,0,13,9,10,6,17,0,19);
      poly(eye,1,14,8,12,5,16,1,16);
    }
    function lamella(){
      const f=round(s*3),jade=0x1fc6a7;
      // Discrete terraces breathe along a single nanorod spine.
      for(let i=0;i<7;i++){
        const y=(i-3)*8,x=round(46-Math.abs(i-3)*8+2*sin(t+.86*i));
        const k=y+round(3*sin(t+i*.6));
        poly(0,3,y-6,x-8,k-7,x+3,k,x-7,k+9,4,y+9);
        poly(0x154356,5,y-5,x-7,k-5,x+1,k,x-8,k+7,4,y+7);
        poly(0x178b87,8,y-4,x-7,k-5,x-1,k-1,x-6,k+4,5,y+4);
        poly(jade,8,y-3,x-8,k-4,x-4,k-1,x-10,k+1,9,y);
        rod(0x92ffdf,0,15,y-2,x-7,k-4);
        poly(3,x-10,k-6,x-7,k-6,x+1,k,x-7,k+7,x-10,k+6,x-3,k);
        poly(6,x-10,k-6,x-7,k-6,x+1,k,x-4,k+1);
        poly(7,x-8,k-6,x-5,k-5,x,k,x-4,k-1);
        if(Math.abs(i-3)<=2)rod(6,0,12,y+3,x-12,k+4);
      }
      for(let i=0;i<3;i++){
        const x=6+i*8,h=42-6*i+round(2*cos(t+i*1.18)),w=4-i;
        poly(0,x-w,-h+7,x,-h,x+w,-h+7,x+w,h-7,x,h,x-w,h-7);
        poly(4,x-w+1,-h+7,x,-h+2,x+w-1,-h+7,x+w-1,h-7,x,h-2,x-w+1,h-7);
        poly(6,x-w+1,-h+7,x,-h+2,x,h-2,x-w+1,h-8);
        rod(7,0,x,-h+3,x,-11);
        rod(6,0,x,11,x,h-4);
        for(let j=-1;j<=1;j+=2){
          const y=j*(h-9);
          rod(2,1,x-w+1,y,x+w-1,y);
          stud(x,y,3,i===1?gold:sky);
        }
      }
      poly(0,0,-49,6,-39,8,-19,18,-8,20,0,12,17,6,23,4,41,0,48);
      poly(3,0,-47,5,-37,6,-18,17,-7,18,0,11,15,4,22,3,41,0,46);
      poly(6,0,-46,4,-35,3,-19,0,-13);
      poly(7,0,-46,2,-35,0,-18);
      poly(6,0,13,4,22,2,39,0,45);
      poly(7,0,15,2,23,0,40);
      poly(4,0,-18,17,-5,12,10,0,21);
      poly(7,0,-18,13,-7,7,-8,0,-15);
      poly(1,0,-14,14,-4,9,11,0,17);
      poly(0x178b87,0,-13,12,-4,7,10,0,15);
      poly(0x83ffce,0,-11,11,-4,8,4,0,10);
      crown(-1,7);
      poly(0,0,10,10,5,7,13,0,15);
      rod(7,0,2,11,8,8);
      for(let i=0;i<3;i++){
        const y=round(-35+((i*11+frame)%32)*2.2);
        const x=Math.abs(y)<14?23:6;
        dot(white,x,y,1);
      }
    }
    function recall(){
      // Bistable fold with dwell at either end of the return stroke.
      const k=.81+.19*Math.tanh(3*q),lift=round((1-k)*22);
      const wing=(color,...pts)=>poly(color,...pts.map((v,i)=>i%2===0?round(v*k):v+(v<0?-lift:lift*.5)));
      const jewel=0x64f2ff;
      wing(0,5,1,23,1,37,10,37,24,28,33,25,44,21,32,16,36,10,32,4,14);
      wing(2,5,4,22,3,35,11,35,23,26,31,25,39,21,28,16,34,10,27);
      wing(4,9,10,15,7,33,13,34,21,25,29,16,21);
      wing(5,12,9,18,9,34,15,29,17,18,16);
      wing(6,18,18,34,18,25,26,22,23);
      wing(1,15,16,28,18,23,25);
      wing(jewel,18,18,25,19,23,22);
      wing(0,4,1,9,-12,26,-28,48,-37,50,-12,45,0,32,8,16,8,5,13);
      wing(2,5,0,10,-11,26,-26,47,-35,48,-13,43,-1,31,6,16,5,6,11);
      wing(4,7,-3,20,-19,44,-31,36,-19,14,0);
      wing(6,9,-8,25,-26,46,-34,29,-23);
      wing(7,23,-23,39,-31,34,-27);
      wing(3,16,-3,46,-26,39,-7,25,1);
      wing(5,14,2,40,-9,46,-23,44,-5,29,3);
      wing(6,28,3,44,-6,41,-2,35,1);
      wing(0,13,-4,28,-20,40,-23,35,-8,23,-3);
      wing(0x353b9e,17,-5,28,-18,38,-21,33,-9);
      wing(jewel,22,-7,29,-16,36,-19,31,-10);
      wing(white,24,-8,31,-15,29,-11);
      wing(5,14,5,31,3,18,7);
      wing(7,41,-11,46,-24,45,-13);
      const tx=round(17+s*3),ty=-29+round(3*q);
      rod(0,1,2,-13,tx,ty);rod(5,0,2,-14,tx,ty);stud(tx,ty,4,jewel);
      poly(0,0,-25,6,-16,7,-8,12,0,9,11,5,16,0,33);
      poly(2,0,-22,5,-15,5,-8,10,0,6,11,0,30);
      poly(5,0,-20,4,-12,0,-6);
      poly(5,0,10,6,11,0,26);
      poly(7,0,15,2,17,0,24);
      for(let i=0;i<3;i++)rod(1,0,0,16+3*i,4-i,14+3*i);
      crown(0,6);
      poly(0,1,7,8,4,6,12,1,14);
      rod(eye,1,2,10,6,8);
    }
    function net(){
      // Six jointed conducting arms. The lit path advances contact by contact.
      mirrored=false;
      const nodes=[],point=(a,r)=>[round(r*cos(a)),round(r*sin(a))];
      for(let i=0;i<6;i++){
        const a=i*PI/3+PI/6+.13*s;
        const joint=point(a-.24+.11*sin(t*2+i),28);
        const tip=point(a+.15*cos(t+i),44+2*cos(t+i*2));
        nodes.push([point(a-.51,15),joint,tip]);
      }
      const beam=(a,b,r=2,on=false)=>{
        rod(0,r+1,...a,...b);rod(2,r,...a,...b);rod(on?6:4,r-1,...a,...b);
        rod(on?white:5,0,a[0],a[1]-1,b[0],b[1]-1);
      };
      for(let i=0;i<6;i++){
        const [,a,b]=nodes[i],[,c]=nodes[(i+1)%6];
        beam(a,c,2,i===Math.floor((frame%12)/2));
        beam(b,c,1,i===Math.floor((frame%18)/3));
      }
      for(let i=0;i<6;i++){
        const [a,b,d]=nodes[i],on=(i+Math.floor(frame/4))%3===0;
        beam(a,b,4,on);beam(b,d,3,on);
        stud(...b,7,on?white:6);stud(...d,5,on?gold:5);
        if(on){
          const f=(frame%4)/4;
          dot(white,b[0]*(1-f)+d[0]*f,b[1]*(1-f)+d[1]*f,2);
        }
      }
      for(let i=0;i<6;i++){
        const a=TAU*i/6+t/6;
        poly(0,...point(a-.5,21),...point(a+.5,21),...point(a+1,21),...point(a,0));
        poly(3,...point(a-.5,20),...point(a+.5,20),...point(a+.5,15),...point(a,2));
        poly(5,...point(a-.45,19),...point(a+.39,19),...point(a+.1,15));
        stud(...point(a,17),3,7);
      }
      mirrored=true;
      poly(0,0,-18,13,-9,15,5,8,15,0,21);
      poly(3,0,-16,12,-8,13,4,7,13,0,19);
      poly(5,0,-14,10,-7,8,0,0,5);
      poly(6,0,-14,9,-8,0,-9);
      poly(2,0,6,13,2,8,11,0,16);
      crown(-2,7);
      poly(0,0,8,12,3,9,10,0,14);
      poly(eye,1,9,10,5,8,9,1,12);
      dot(white,6,8,1);
      rod(6,0,0,16,6,13);
    }
    [crawler,gate,lamella,recall,net][index]();
    // Outline the complete silhouette after all joints have moved.
    for(let i=0;i<grid.length;i++){
      let v=grid[i];
      if(!v){
        if(!grid[i-1]&&!grid[i+1]&&!grid[i-N]&&!grid[i+N])continue;
        v=ink;
      }
      const o=4*i;
      data.data[o]=v>>>16;data.data[o+1]=v>>>8&255;data.data[o+2]=v&255;data.data[o+3]=255;
    }
    ctx.putImageData(data,0,0);
    return tile;
  }
  function draw(ctx,index,x,y,size,tSeconds=0,enraged=false,vulnerable=false){
    const phase=Math.floor(tSeconds*(enraged?24:16))&31;
    const key=((index*2+Number(!!enraged))*2+Number(!!vulnerable))*32+phase;
    if(!atlas.has(key)){
      if(atlas.size>=224)atlas.delete(atlas.keys().next().value);
      atlas.set(key,paint(index,phase,enraged,vulnerable));
    }
    ctx.save();ctx.imageSmoothingEnabled=false;
    ctx.drawImage(atlas.get(key),x-size/2,y-size/2,size,size);ctx.restore();
  }
  return Object.freeze({draw});
})();
