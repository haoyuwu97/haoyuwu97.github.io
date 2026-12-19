/* Coalesce • the Ardent Reach. Render once at the game's backing resolution.
   All shading, terrain, clouds, and ring intersections use the same pixel grid. */
globalThis.SpaceSky = (() => {
  'use strict';
  const {floor, abs, sin, cos, exp, min, max, sqrt, PI} = Math;
  const sat = n => n <= 0 ? 0 : n >= 1 ? 1 : n;
  const smooth = t => t*t*(3-2*t);
  const tween = (a,b,t) => a+(b-a)*t;
  const blend = (a,b,t) => {
    if(t<=0)return a;
    if(t>=1)return b;
    const r=a>>16,g=a>>8&255,k=a&255;
    return ((r+((b>>16)-r)*t)<<16)|((g+((b>>8&255)-g)*t)<<8)|(k+((b&255)-k)*t);
  };
  const ramp = (a,t) => {
    const p=sat(t)*(a.length-1),i=floor(p);
    return blend(a[i],a[i+1],p-i);
  };
  function rng(seed) {
    return () => ((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  }
  const r=rng(71),data=Float32Array.from({length:65536},()=>r()*2-1);
  function noise(x,y) {
    const a=floor(x),b=floor(y),p=(a+Math.imul(b,317))&65535;
    const s=smooth(x-a),t=smooth(y-b);
    return tween(tween(data[p],data[(p+1)&65535],s),tween(data[(p+317)&65535],data[(p+318)&65535],s),t);
  }
  const clouds=(x,y)=>noise(x,y)*.54+noise(x*2.1,y*2.1)*.27+
                noise(x*4.3,y*4.3)*.14+noise(x*9.1,y*9.1)*.08;
  const band=(x,c,scale)=> max(0,1-abs(x-c)/scale);
  function paint(canvas) {
    const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
    if(!ctx||W<1||H<1)return;
    const buffer=ctx.createImageData(W,H),pixels=new Uint32Array(W*H);
    const random=rng(756293),portrait=W/H<.95,scale=min(W,H),horizon=floor(.868*H);
    const at=(x,y,c,t=1)=>{
      if(x>=0&&x<W&&y>=0&&y<H){
        const i=floor(y)*W+floor(x);
        pixels[i]=blend(pixels[i],c,t);
      }
    };
    const night=[0x060c29,0x11163c,0x21194c,0x2c205f,0x402675,0x62328d,0xa14798,0xe9548c,0xff826f,0xfbaa7e];
    const column=new Uint32Array(horizon);
    for(let y=0;y<horizon;y++) column[y]=ramp(night,y/horizon);
    // Two wisps of ionized gas with a darker central rift.
    for(let x=0;x<W;x++){
      const u=x/W,edge=abs(u-.5)*2;
      const mist=.38-.32*u + .048*sin(u*9+1);
      for(let y=0;y<horizon;y++){
        const v=y/H,ix=x/scale,iy=y/scale;
        let c=column[y];
        const sun=1-((u-.48)**2*2.9+(v-.869)**2*10);
        if(sun>0)c=blend(c,0xffdc8d,sun*sun*sun*.96);
        if(v<.65) {
          const depth=band(v,mist,.265);
          if(depth>0){
            const dx=ix*6.4,dy=iy*9;
            const w=clouds(dx,dy),b=clouds(dx*2+w,dy*2-w);
            const t=(v-mist+.056*w+.03*b);
            const density=band(t,0,.137)*(.43+w*.52+b*.47);
            const intensity=sat((edge-.06)*1.32)*depth;
            const f=sat(density*intensity);
            c=blend(c,0x7353d9,f);
            c=blend(c,0x72c4ff,sat(f*2-.69));
            c=blend(c,0xe09ae1,intensity*band(t,-.071,.039)*(.38+.28*b));
            c=blend(c,0x0b0a37,intensity*band(t,.027,.017)*.47);
          }
          c=blend(c,0x070928,band(u,.5,.35)*band(v,.29,.36)*.54);
        }
        pixels[y*W+x]=blend(c,random()<.5?0xffffff:0x140f3d,random()*.016);
      }
    }
    function glow(cx,cy,size,color,strength){
      const x0=max(0,floor(cx-size)),x1=min(W,cx+size),y1=min(H,cy+size);
      for(let y=max(0,floor(cy-size));y<y1;y++)for(let x=x0;x<x1;x++){
        const d=((x-cx)**2+(y-cy)**2)/(size*size);
        if(d<1)at(x,y,color,strength*(1-sqrt(d))**2);
      }
    }
    for(let i=0;i<W*H*.0041;i++){
      const x=floor(random()*W),y=floor(random()*H*.62),s=random(),warm=random()<.25;
      const a=(.2+s**3*.77)*sat(1.5-y/H*2.5);
      const col=warm?0xffd9a4:0xd4ebff;
      at(x,y,col,a);
      if(s>.948){
        glow(x,y,s>.99?9:4,warm?0xff8e93:0x778bff,.48);
        const size=s>.99?3:1;
        for(let j=-size;j<=size;j++){
          const t=a*(1-abs(j)/(size+1));
          at(x,y+j,col,t);at(x+j,y,col,t*(size>1?.9:.46));
        }
        at(x,y,0xfff4df,a);
      }
    }
    // The ring plane is tilted toward the viewer on the lower arc.
    function sphere(cx,cy,radius,rings) {
      const angle=rings?-.35:.52,ca=cos(angle),sa=sin(angle),incline=.242;
      const shade=[0x17113e,0x282061,0x593082,0x9f4789,0xed687e,0xff986b,0xffcb89,0xffefce];
      const ringColors=[0x7e4b9f,0xce72ab,0xf98b94,0xffbd94,0xffdbac,0xffebcd];
      const reach=radius*(rings?2.15:1.8);
      glow(cx,cy,reach,rings?0x8e55de:0x5e83ff,.55);
      for(let y=max(0,floor(cy-reach));y<min(H,cy+reach);y++){
        for(let x=max(0,floor(cx-reach));x<min(W,cx+reach);x++){
          const px=(x-cx)/radius,py=(y-cy)/radius;
          const u=px*ca+py*sa,v=py*ca-px*sa;
          const d=sqrt(u*u+v*v),z=sqrt(max(0,1-d*d));
          const lit=rings?(.87*px+.36*py-.32*z):(-.79*px+.36*py-.84*z);
          const ringDist=sqrt(u*u+(v/incline)**2);
          if(d<=1){
            const lat=v*sqrt(1-incline**2)-z*incline;
            const w=clouds(u*6,lat*27);
            const streak=lat+.014*w+.009*sin(u*15+lat*12);
            const stripe=.065*sin(streak*26)+.023*sin(streak*68)+.026*sin(streak*142)+
              .056*noise(11,streak*80)+.048*w;
            const day=smooth(sat((lit+.22)*1.21));
            let t=rings?.105+.82*day+stripe*(.36+day):.16+.05*w;
            if(rings&&lat>0&&lat<.047)t-=.127;
            if(rings&&lat>-.326&&lat<-.255)t+=.056;
            let c=rings?ramp(shade,t):blend(0x352868,0x94a7f8,t);
            if(!rings)c=blend(c,0xffc4a0,sat((lit+.05)*4));
            if(rings&&v>0&&v<.27&&u<.5)c=blend(c,0x1c1747,.19);
            const rim=sat(1-(1-d)*20);
            c=blend(c,lit>-.1?0xffedb2:0xb689ec,rim**2*(.5+.48*sat(lit+.4)));
            if(d>1-.75/radius)c=blend(c,0xffd4a2,.38+.6*day);
            at(x,y,c);
          }else if(d<1.21){
            const edge=exp(-21*(d-1));
            at(x,y,lit>0?0xff9b81:0xb36bed,edge*(.3+.46*sat(lit)));
          }
          if(rings&&(d>1||v>0)&&ringDist>1.14&&ringDist<1.985) {
            const a=ringDist;
            let alpha=a<1.18?.32:a<1.3?.1:a<1.39?.46:a<1.63?.97:a<1.67?.12:a<1.81?.84:a<1.88?.07:a<1.907?.74:.04;
            const dust=.15*sin(a*173)+.08*noise(120*a,3)+.035*noise(x,y);
            const ident=(a<1.4?.19:a<1.55?.32:a<1.65?.8:a<1.77?.59:.33);
            let color=ramp(ringColors,ident+dust+u*.098+v*.38);
            if(v<0&&u>-.98) color=blend(color,0x23174e,.71);
            if(v>0&&a>1.42&&a<1.565)color=blend(color,0xffdfad,.47);
            at(x,y,color,alpha);
          }
        }
      }
    }
    const size=min(.12*W,.168*H);
    sphere(min(.822*W,W-1.87*size),H*(portrait?.14:.218),size,true);
    sphere(W*(portrait?.127:.119),H*(portrait?.3:.39),min(W*.033,H*.044),false);

    // Wind-sheared sheets with dark tops and a thin solar fringe.
    for(let layer=0;layer<3;layer++) {
      const base=[.55,.67,.77][layer],rough=[.16,.118,.085][layer];
      const dark=[0x361c68,0x772d78,0xd95978][layer];
      const mid=[0x68327b,0xa63875,0xe86570][layer];
      const light=[0xe45698,0xff746e,0xffbb78][layer];
      const step=layer===0?.024:.03;
      for(let x=0;x<W;x++){
        const u=x/W,edge=abs(u-.5)*2;
        const y0=base+.122*(1-edge)**2+noise(u*5,layer+19)*step;
        const dx=x/scale*5+layer*16;
        const shape=clouds(dx*.65,layer*3.07+13);
        const mass=edge*(.63+shape*.31)+.2;
        for(let y=max(0,floor((y0-rough)*H));y<min(horizon,(y0+rough)*H);y++){
          const v=(y/H-y0)/rough;
          const t=clouds(dx*1.32,v*3+layer*21)+.12*noise(dx*12,v*45);
          const cover=mass-abs(v)*.78+t*.87-.53;
          if(cover<-.083)continue;
          const alpha=sat(cover*16+1.24)*(.64+edge*.31);
          const c=cover<.032||(v>.33&&cover<.14)?light:cover<.15?mid:dark;
          at(x,y,c,alpha);
        }
      }
    }
    for(let i=0;i<125;i++) {
      const u=random(),v=.57+random()*.286,a=random()*.63;
      const w=2+random()**2*.1*W;
      for(let j=0;j<w;j++)at(floor(u*W)+j,floor(v*H),v>.72?0xffde99:0xff779d,a*band(j/w,.5,.5));
    }
    // Staggered reflections on a strip of sea.
    for(let y=horizon;y<H;y++){
      const v=(y-horizon)/(H-horizon),shimmer=random()*.2;
      for(let x=0;x<W;x++) {
        const glint=noise(x*.09,y*2.6)*.25+noise(x*.032,y*1.41)*.22;
        const light=1-abs(x/W-.492)*4.8-v*1.37+glint+shimmer;
        const c=ramp([0x27225c,0x58357e,0xb4548e,0xee727a,0xffb473,0xffdfa0],light);
        at(x,y,blend(c,0xffffff,glint*.15));
      }
    }
    // Backlit, staggered ridges. Views toward the valley receive warm light.
    const palettes=[
      [0xc45a80,0xe76b75,0xfa8872,0xffac78],
      [0x853879,0xad487a,0xd45a80,0xf38174],
      [0x4d276d,0x70357d,0xa44880,0xdd637d],
      [0x2c1957,0x41256b,0x6a317d,0xad4981],
      [0x140e35,0x231544,0x3d215e,0x623479],
      [0x090b24,0x101032,0x201642,0x3c2760]
    ];
    for(let layer=0;layer<6;layer++){
      const colors=palettes[layer],seed=12.27*layer+9,fac=layer/5;
      const ridge=new Int32Array(W),bank=new Int32Array(W);
      const offset=.865+[0,-.003,.006,.024,.058,.115][layer];
      for(let x=0;x<W;x++) {
        const u=x/W,edge=abs(u-.5)*2;
        const a=Math.abs(noise(u*15,seed))*.22+Math.abs(noise(u*53,seed+8))*.13;
        const f=clouds(u*7.4,seed)+a+.05*noise(u*210,seed+6);
        const factor=.018+.21*fac+edge*(.14+.22*fac)+f*.18;
        const center=layer*.015+fac*.16;
        const peak=max(0,factor-center-.067*layer);
        const cliff=peak*(.53+.67*fac)*sat((edge+.32-center)*1.7);
        const cut=min(.055*abs(noise(u*10+f,seed)),fac*.045);
        const ledge=sat((edge-.36)*1.8)*(.08+.1*fac)*fac*(.91+.33*noise(u*9.3,seed*2));
        ridge[x]=floor(H*(offset-cliff+cut-.01*fac-ledge+.057*fac*fac*(1-edge)));
        bank[x]=floor(H*(offset+.02*fac*noise(u*5,seed+.8)+.005*noise(u*29,seed)));
      }
      for(let x=0;x<W;x++) {
        const top=ridge[x],end=layer>=5?H:bank[x];
        const sign=x<W/2?1:-1;
        for(let y=max(0,top);y<end;y++) {
          const drop=y-top;
          const dx=floor(x-sign*drop*(.17+.032*layer)),u=max(0,min(W-1,dx));
          const stray=.26*noise(x*.24+sign*y*.05,y*.2);
          const facet=(ridge[min(W-1,u+2)]-ridge[max(0,u-2)])*.12*sign;
          const cracks=noise((x-sign*drop*.31)*.16,y*.028);
          const value=facet+cracks*.39+stray-drop*3/H-.21;
          let c=colors[value>.65?2:value>.19?1:0];
          if((drop<1&&value>-.09)||(value>.81&&drop<H*.02))c=colors[3];
          if(layer<5)c=blend(c,colors[2],.35*sat(1-(end-y)/(H*.07)));
          at(x,y,c);
        }
      }
    }
    const rgba=buffer.data;
    for(let i=0;i<pixels.length;i++){
      const p=pixels[i];rgba[i*4]=p>>16;rgba[i*4+1]=p>>8&255;rgba[i*4+2]=p&255;rgba[i*4+3]=255;
    }
    ctx.putImageData(buffer,0,0);
  }
  return {paint};
})();
