"use strict";

function castMyth(e){
  const p=leadHero();
  const kind=["needles","bind","veil"][e.phase++%3];
  e.cast={kind,age:0,x:p.x,y:p.y,duration:kind==="veil"?3.6:kind==="bind"?1.8:.78};
}
function tickMyth(e,p,dt){
  const c=e.cast;
  c.age+=dt;e.hit-=dt;
  if(c.kind==="needles" && c.age>=.55 && !c.fired){
    c.fired=true;
    const aim=Math.atan2(c.y-e.y,c.x-e.x);
    for(const a of [-.21,0,.21])addShot(e.x,e.y,aim+a,325,14*e.tuning.damage,"hair",7);
  }
  if(c.kind==="bind" && c.age>=.88 && !c.fired){
    c.fired=true;
    for(const p of [run.player,run.partner])if(p?.hp>0 && distance(p,c)<63){
      p.bound=1.05;
      announce("拘束の毛　移動封じ",1.05);
    }
  }
  if(c.age>=c.duration){e.cast=null;e.fire=1.45}
}
function drawNeedle(s){
  ctx.save();ctx.translate(s.x,s.y);ctx.rotate(Math.atan2(s.vy,s.vx));
  for(let i=0;i<3;i++){
    const y=(i-1)*4;
    pixelLine(-30,y+Math.sin(s.life*15+i)*4,9,0,"#d88cff",4);
    pixelLine(-29,y+Math.sin(s.life*15+i)*4,10,0,"#191326",2);
  }
  plot(10,0,6,3,"#ffedff");ctx.restore();
}
function drawVeil(c,p){
  ctx.save();ctx.translate(p.x,p.y);
  const t=Math.min(1,c.age/.7,(c.duration-c.age)/.7);
  ctx.globalAlpha=.56*t;
  for(let i=0;i<64;i++){
    const a=i*2.39996,x=Math.cos(a)*width*.78,y=Math.sin(a)*height*.78;
    const r=36+i%8*12,dx=Math.cos(a)*r,dy=Math.sin(a)*r;
    const curl=Math.sin(i*17+c.age*2)*100;
    ctx.beginPath();ctx.moveTo(x,y);
    ctx.bezierCurveTo(x*.76+curl,y*.64,x*.23,y*.38+curl,dx,dy);
    ctx.strokeStyle="#110d1c";ctx.lineWidth=7+i%11;ctx.stroke();
    ctx.strokeStyle=i%3?"#302037":"#5b356b";ctx.lineWidth=2;ctx.stroke();
  }
  ctx.restore();
}
function drawMyth(e){
  const c=e.cast;
  if(c?.kind==="needles" && !c.fired){
    for(const d of [-.21,0,.21]){
      const a=Math.atan2(c.y-e.y,c.x-e.x)+d;
      pixelLine(e.x,e.y,e.x+Math.cos(a)*230,e.y+Math.sin(a)*230,"#ea8bff99",2);
    }
  }
  if(c?.kind==="bind"){
    pixelRing(c.x,c.y,63,"#c578e7",3);
    for(let i=0;i<10;i++){
      const a=i*.628+c.age*3,r=Math.max(9,64*(1-c.age/.88));
      pixelLine(c.x+Math.cos(a)*r,c.y+Math.sin(a)*r,c.x+Math.cos(a+.65)*(r+12),c.y+Math.sin(a+.65)*(r+12),"#271733",6);
    }
  }
  ctx.save();ctx.globalAlpha=e.hit>0?.66:1;
  ctx.drawImage(enemyArt.myth.image,e.x-85,e.y-99,170,188);ctx.restore();
}
function splitMaster(e){
  const p=leadHero();
  const split={x:e.x,y:e.y,tx:p.x,ty:p.y,start:run.t,max:e.maxHp};
  const hp=e.hp/4;
  for(let i=0;i<4;i++){
    const part=i?{...e}:e;
    Object.assign(part,{split,slot:i,hp,maxHp:split.max/4,type:{...e.type,size:29},cast:{kind:"split"}});
    if(i)run.enemies.push(part);
  }
}
function tickPart(e,p,dt){
  const c=e.cast,s=e.split,t=run.t-s.start,a=e.slot*Math.PI/2+.6;
  e.hit-=dt;
  const x=s.tx+Math.cos(a)*150,y=s.ty+Math.sin(a)*150;
  const u=Math.min(1,t/.58), age=t-1.28-e.slot*.38;
  e.x=s.x+(x-s.x)*u;e.y=s.y+(y-s.y)*u;
  if(age>=-.48 && !c.target)c.target={x:p.x,y:p.y};
  if(age>=0){
    const q=Math.min(1,age/.42);
    e.x=x+(c.target.x-x)*q;e.y=y+(c.target.y-y)*q;
    if(q===1&&!c.burst){
      c.burst=true;
      masterBurst(e,70,15);
    }
  }
}
function tickMasterLeap(e,p,dt){
  const c=e.cast;
  if(!c.landing){
    c.landing={x:p.x,y:p.y};
    c.start={x:e.x,y:e.y};
  }
  c.age+=dt;
  const progress=clamp(c.age/1.18,0,1);
  e.x=c.start.x+(c.landing.x-c.start.x)*progress;
  e.y=c.start.y+(c.landing.y-c.start.y)*progress;
  c.lift=210*Math.sin(progress*Math.PI);
  if(c.age<1.55)return;
  masterBurst(e,194,26);
  e.leaps=(e.leaps||0)+1;
  if(e.leaps<3)e.cast={kind:"doom",age:0};
  else {e.detonated=true;e.hp=0}
}
function masterBurst(e,r,damage){
  if(run.ex){
    if(e.split)scatterBossShots(e);
    else run.waves.push({x:e.x,y:e.y,r,limit:r+240,delay:.18});
  }
  areaHurt(damage*e.tuning.damage,h=>distance(e,h)<r+10);
  run.spells.push({x:e.x,y:e.y,radius:r,life:.32});
  playTone(74,.24,"sawtooth");
}
function settleMasters(){
  const groups=new Map();
  for(const e of run.enemies){
    if(e.split){
      if(!groups.has(e.split))groups.set(e.split,[]);
      groups.get(e.split).push(e);
    }
  }
  for(const [s,parts] of groups){
    const hp=parts.reduce((n,e)=>n+Math.max(0,e.hp),0);
    if(hp>s.max*.2 && run.t-s.start<3.12)continue;
    const main=parts[0];
    Object.assign(main,{hp,maxHp:s.max,x:s.x,y:s.y,type:run.ex?{...main.type,size:87}:enemyTypes[11],cast:null,split:null,fire:2.1});
    run.enemies=run.enemies.filter(e=>e.split!==s);
  }
  for(const e of run.enemies){
    if(e.type.skill!=="master"||e.split||e.detonated)continue;
    if(e.hp<=e.maxHp*.2 || e.cast?.kind==="doom"){
      if(!e.cast)e.cast={kind:"doom",age:0};
      e.hp=Math.max(1,e.hp);
    }
  }
}
function drawDanger(e){
  if(run.ex){
    const point=e.cast.landing||e;
    ctx.save();ctx.translate(point.x,point.y);
    ctx.fillStyle="#ff332331";
    ctx.beginPath();ctx.arc(0,0,194,0,Math.PI*2);ctx.fill();
    pixelRing(0,0,194,"#ff453a",5);
    pixelRing(0,0,194*Math.max(0,1-e.cast.age/1.55),"#ffe374",3);
    ctx.restore();return;
  }
  const t=e.cast.age/2.8;
  ctx.save();ctx.translate(e.x,e.y);
  ctx.fillStyle="rgba(225,33,28,"+(.10+.08*t)+")";
  ctx.beginPath();ctx.arc(0,0,275,0,Math.PI*2);ctx.fill();
  pixelRing(0,0,275,"#ff453a",6);
  pixelRing(0,0,275*Math.max(0,1-t),"#ffce68",3);
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24;
    plot(Math.cos(a)*264,Math.sin(a)*264,7,7,"#ffdc73");
  }
  ctx.restore();
}
function drawMaster(e){
  const c=e.cast;
  if(c?.burst){
    plot(e.x,e.y,14,14,"#78263b");plot(e.x,e.y,8,8,"#ffb43e");return;
  }
  if(c?.target){
    pixelLine(e.x,e.y,c.target.x,c.target.y,"#ffba69",3);
    pixelRing(c.target.x,c.target.y,70,"#ff6046",2);
  }
  const w=run.ex?(e.split?99:256):(e.split?141:Math.min(565,width*1.41)),h=run.ex?w:w*375/666;
  ctx.save();ctx.globalAlpha=e.hit>0?.7:1;
  ctx.drawImage(enemyArt[e.type.sprite].image,e.x-w/2,e.y-h/2-(c?.lift||0),w,h);
  if(c?.kind==="doom"){
    ctx.translate(0,-h*.36);
    ctx.fillStyle="#331b28";ctx.fillRect(e.x-65,e.y-23,130,30);
    ctx.fillStyle="#fff6ba";ctx.font="bold 16px sans-serif";ctx.textAlign="center";
    ctx.fillText("自爆 "+((run.ex?1.55:2.8)-c.age).toFixed(1)+"秒",e.x,e.y-2);
  }
  ctx.restore();
}
