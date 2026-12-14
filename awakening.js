"use strict";
const awakeningLength=5;
const stillCamera=matchMedia("(prefers-reduced-motion: reduce)");
function awakeningSound(before,after){
  for(const [at,hz,len,wave] of [[.08,440,.25,"square"],[.62,440,.25,"square"],[1.16,440,.25,"square"],
    [1.28,78,.65,"sawtooth"],[1.8,49,1.1,"triangle"],[2.48,175,.13,"sawtooth"],
    [3.34,290,.29,"sawtooth"],[3.8,990,.28,"triangle"],[3.96,55,.82,"sawtooth"],[4.03,81,.64,"triangle"]]){
    if(before<at&&after>=at)playTone(hz,len,wave);
  }
}
// Sample by particle and time, not frame rate, so both clients see the same collapse.
function debrisSeed(n){
  const v=Math.sin(n*67.117+42)*48191.318;
  return v-Math.floor(v);
}
function awakenEase(t){
  const u=clamp(t,0,1);
  return u*u*(3-2*u);
}
let facade,cutFacade;
function buildingSprite(){
  if(run?.severed){
    if(!cutFacade){
      cutFacade=document.createElement("canvas");
      cutFacade.width=180;cutFacade.height=132;
      const main=ctx;
      ctx=cutFacade.getContext("2d");ctx.translate(90,110);ctx.scale(1/3,1/3);
      try{severedLab(0)}finally{ctx=main}
    }
    return cutFacade;
  }
  if(facade)return facade;
  facade=document.createElement("canvas");
  facade.width=180;facade.height=132;
  const main=ctx;
  ctx=facade.getContext("2d");
  ctx.translate(90,110);ctx.scale(1/3,1/3);
  try{drawLaboratory(0)}finally{ctx=main}
  return facade;
}
function drawLabRuins(t=5){
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  const wall=buildingSprite();
  // Top and side sections fail at different times. Surviving foundations stay in the arena.
  for(let j=0;j<11;j++)for(let i=0;i<15;i++){
    const id=i+j*15,n=debrisSeed(id),u=debrisSeed(id+410);
    const x=i*36-252,y=j*36-312;
    const start=.38+.55*n+j*.044;
    const age=Math.max(0,t-start);
    const floor=32-u*44-(Math.abs(x)>180?54*n:0);
    const fall=Math.max(0,floor-y);
    const f=clamp(age*age*1080/Math.max(1,fall),0,1);
    const drift=(n-.5)*94*f;
    ctx.save();ctx.translate(x+drift,y+fall*f);
    if(f)ctx.rotate(f*(u-.5)*2.8);
    ctx.drawImage(wall,12*i,12*j,12,12,-18,-18,36,36);
    if(f>0){ctx.fillStyle="rgba(33,24,47,"+.52*f+")";ctx.fillRect(-16,-16,32,32)}
    ctx.restore();
  }
  ctx.save();ctx.globalAlpha=1-awakenEase((t-.83)/.38);
  if(t<1.21)for(let i=0;i<13;i++){
    let x=(i-6)*39,y=-135-Math.abs(x)*.13;
    const count=clamp((t-.08-i%3*.11)*24,0,10);
    for(let j=0;j<count;j++){
      const a=x+debrisSeed(17*i+j)*46-23,b=y+(i%2?17:-17);
      pixelLine(x,y,a,b,"#100f1d",6);
      pixelLine(x,y,a,b,"#c493ff",2);
      x=a;y=b;
    }
  }
  ctx.restore();
  for(let i=0;i<195;i++){
    const n=debrisSeed(i+90),v=debrisSeed(i+235);
    const age=t-.19-1.22*v;
    if(age<=0)continue;
    const x=(n-.5)*504+(debrisSeed(i+11)-.5)*Math.min(age,.85)*174;
    const y=Math.min(-45+116*debrisSeed(i+842),-145-135*v-150*age*n+530*age*age);
    const s=3+Math.floor(debrisSeed(i+350)*10);
    plot(x,y,s+2,s,"#261c2a");plot(x-1,y-2,s,s*.6,i%3?"#744037":"#675974");
  }
  ctx.restore();
}
function purpleStorm(t,x,y,k){
  const tick=Math.floor(t*10);
  for(let i=0;i<7;i++){
    const seed=100*i+tick;
    const angle=i*2.4+debrisSeed(seed)*.8;
    let px=x+Math.cos(angle)*k*74,py=y+Math.sin(angle)*k*93;
    for(let j=1;j<=9;j++){
      const a=angle+(debrisSeed(seed+j*77)-.5)*.42;
      const r=k*(84+j*(13+debrisSeed(seed)*14));
      const nx=x+Math.cos(a)*r,ny=y+Math.sin(a)*r;
      pixelLine(px,py,nx,ny,"#7924caad",10);
      pixelLine(px,py,nx,ny,"#d38bff",5);
      pixelLine(px,py,nx,ny,"#fff5ff",2);
      if(j===4)pixelLine(nx,ny,nx+45*Math.sin(a),ny-39,"#e2b8ff",3);
      px=nx;py=ny;
    }
  }
}
function drawAwakening(camera,w,h){
  const t=run.morph?8-run.morph:awakeningLength-run.labIntro;
  const back=awakenEase((t-(run.morph?7.32:4.32))/.68);
  const rise=awakenEase((t-1.8)/2);
  const burst=Math.max(0,t-3.94);
  const shake=stillCamera.matches?0:t<1.8?4+8*t/1.8:t<3.94?3:23*Math.exp(-burst*4.9);
  const cx=camera.x*back+shake*Math.sin(t*113);
  const cy=(-143+39*rise)*(1-back)+camera.y*back+shake*Math.cos(t*97);
  const zoom=Math.min(1,w/565,h/470)*(1-back)+back;
  const ww=w/zoom,hh=h/zoom;
  ctx.save();ctx.translate(w/2,h/2);ctx.scale(zoom,zoom);ctx.translate(-cx,-cy);
  ctx.imageSmoothingEnabled=false;
  drawGround(cx,cy,false,t,ww,hh);
  const fog=awakenEase((t-.96)/.95)*(1-back);
  ctx.fillStyle="rgba(24,5,57,"+fog*.86+")";ctx.fillRect(cx-ww/2,cy-hh/2,ww,hh);
  for(let i=0;i<110;i++){
    const x=(debrisSeed(i)-.5)*ww,y=(debrisSeed(i+573)-.5)*hh-100;
    plot(x,y,3,3,"rgba(232,202,255,"+fog*.72+")");
  }
  drawLabRuins(t);
  for(let i=0;i<50;i++){
    const u=debrisSeed(i+131),age=t-.38-u*1.17;
    if(age<=0)continue;
    const x=(debrisSeed(i)-.5)*560+38*Math.sin(age+i);
    const y=20-60*u-age*(46+u*49);
    const r=24+Math.min(1,age)*66;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,"rgba(147,87,181,"+Math.min(.48,age)*(1-back)+")");
    g.addColorStop(1,"#67238300");ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  if(t>=1.8){
    const art=enemyArt.naito;
    art.shadow??=flashSprite(art.image,"#100921");
    const k=1+(.48+.46*rise)*(1-back);
    const y=-104+310*(1-rise);
    const reveal=awakenEase((t-3.83)/.27);
    ctx.save();
    ctx.globalAlpha=awakenEase((t-1.8)/.35)*(1-back);
    purpleStorm(t,0,y,k);
    ctx.restore();
    ctx.save();ctx.translate(0,y);ctx.scale(k,k);
    ctx.globalAlpha=awakenEase((t-1.8)/.6)*(run.morph?1-awakenEase((t-5)/1.65):1);
    ctx.drawImage(art.shadow,-96,-140,192,256);
    ctx.globalAlpha=reveal*(run.morph?1-awakenEase((t-5)/1.65):1);
    ctx.drawImage(art.image,-96,-140,192,256);
    if(t>=3.8){
      ctx.globalAlpha=(1-awakenEase((t-4.12)/.35))*clamp((t-3.8)*16,0,1);
      for(const [x,y] of [[31,6],[48,18]]){
        plot(x,y,44,3,"#bd67ff");plot(x,y,4,19,"#e3a4ff");
        plot(x,y,18,5,"white");plot(x,y,3,13,"white");
      }
    }
    ctx.restore();
    if(run.morph&&t>=4.25)drawFusionReveal(t,back);
    if(burst>0&&burst<1){
      const r=Math.hypot(ww,hh)*.75*(1-(1-burst)**3);
      for(const [offset,size,color] of [[0,25,"#7024bd99"],[0,12,"#bc63ff"],[0,5,"#fff7ff"],[35,4,"#d995ff"]])
        if(r>offset)pixelRing(0,y,r-offset,color,size);
    }
  }
  if(back>0){
    ctx.globalAlpha=back;
    for(const p of [run.player,run.partner])if(p?.hp>0)drawPlayer(p);
  }
  ctx.restore();
  const flash=Math.max(0,1-Math.abs(t-1.84)/.14)*.42+Math.max(0,1-Math.abs(t-3.98)/.16)*.92;
  ctx.fillStyle="rgba(241,215,255,"+flash*(stillCamera.matches?.18:1)+")";
  ctx.fillRect(0,0,w,h);
  if(t<1.8){
    ctx.save();ctx.translate(w/2,run.morph?h*.78:h/2);
    const span=Math.min(w-26,426);
    ctx.globalAlpha=clamp((1.8-t)*7,0,1);
    plot(0,0,span,74,"#150e1bea");
    for(const s of [-1,1]){
      plot(0,s*35,span,4,"#ff533a");
      for(let j=0;j<7;j++)plot(s*(span/2-9-j*11),s*27,6,6,"#ffc555");
    }
    ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillStyle=stillCamera.matches||Math.sin(t*13)>0?"#ff533a":"#ffbf82";
    ctx.font="900 36px monospace";ctx.fillText("WARNING!!",0,1,span-18);
    ctx.restore();
  }
}
