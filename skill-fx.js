"use strict";

function drawChop(e){
  const age=riftLife-e.life;
  if(age>.34)return;
  const t=Math.min(1,age/.10), fall=1-t*t;
  const x=e.x+Math.cos(e.aim)*e.radius*.69,y=e.y+Math.sin(e.aim)*e.radius*.69;
  ctx.save();
  ctx.globalAlpha=Math.min(1,(.34-age)*7);
  ctx.translate(x,y);
  for(let i=-3;i<=3;i++){
    const h=14+(3-Math.abs(i))*15;
    plot(i*5,-fall*78-h/2,4,h,i===0?"#fff7be":"#ff7a34");
  }
  if(!fall)impactRays(0,0,(age-.1)*95,age/.34,"#ff962a",9);
  ctx.translate(0,-fall*78-12);
  if(Math.cos(e.aim)<0)ctx.scale(-1,1);
  ctx.rotate(1.5-fall*1.7);
  drawWeapon("axe",true,60);
  ctx.restore();
}

function drawCircuit(e){
  const p=run.player,from=e.source||p,to=e.endpoint;
  if(!to||distance(p,to)>e.range+24||distance(p,from)>e.range+24)return;
  const age=.85-e.life,dead=to.hp<=0||from.hp<=0;
  if(dead)e.cutAt??=age;
  const fade=dead?1-(age-e.cutAt)/.15:1;
  if(fade<=0)return;
  const dx=to.x-from.x,dy=to.y-from.y,d=Math.max(1,Math.hypot(dx,dy));
  const u=dx/d,v=dy/d,steps=Math.max(3,Math.ceil(d/17));
  const tint=e.up?"#ffce29":"#ffb821",core=e.up?"#fffde1":"#fff3a3";
  const phase=age*21+e.order*5;
  ctx.save();
  ctx.globalAlpha=Math.min(1,e.life*5,fade)*(e.source ? .58:.92);
  let x=from.x,y=from.y;
  for(let i=1;i<=steps;i++){
    const f=i/steps;
    const offset=Math.sin(Math.PI*f)*(Math.sin(i*8.3+phase)*10+Math.sin(i*3.12-phase*.5)*6);
    const nx=from.x+dx*f-v*offset,ny=from.y+dy*f+u*offset;
    pixelLine(x,y,nx,ny,e.up?"#00796288":"#1262a388",7);
    pixelLine(x,y,nx,ny,tint,e.source?4:6);
    if(!e.source){
      pixelLine(x,y,nx,ny,core,3);
      if(i%4===2)forkFlash(x,y,Math.atan2(dy,dx)+(offset<0?-.8:.8),e.up?24:16,tint);
      if(Math.abs(f-(age*3%1))<.55/steps){
        plot(nx,ny,10,3,core);plot(nx,ny,3,10,core);
      }
    }
    x=nx;y=ny;
  }
  ctx.restore();
}

function iceRadius(e){return e.radius*(1-Math.max(0,(e.life-.16)/.49)**2)}
function drawIce(e){
  const r=iceRadius(e);
  ctx.save();
  ctx.globalAlpha=Math.min(1,e.life*5);
  pixelRing(e.x,e.y,r,"#3e86bd",8);
  pixelRing(e.x,e.y,r,"#d9ffff",4);
  pixelRing(e.x,e.y,r*.87,"#89ddff",3);
  for(let i=0;i<(e.up?36:20);i++){
    const a=i*Math.PI*2/(e.up?36:20),d=r*(.91+.09*(i%2));
    const x=e.x+Math.cos(a)*d,y=e.y+Math.sin(a)*d;
    const h=Math.min(r*.16,9+i%4*5);
    for(let j=0;j<h;j+=3){
      const w=Math.ceil((h-j)*.46);
      plot(x,y-j,w+2,4,"#67baff");plot(x-w*.25,y-j,w*.5+1,3,"#efffff");
    }
    if(e.up){plot(x,y-h-7,7,2,"#efffff");plot(x,y-h-7,2,7,"#efffff")}
  }
  ctx.restore();
}

function drawPressure(p){
  const up=p.gear.field.evolved,r=85*(up?1.25:1),time=run.t;
  const unit=3,snap=x=>Math.round(x/unit)*unit;
  ctx.save();ctx.translate(Math.round(p.x),Math.round(p.y));
  const mid=up?"#624783":"#466778",light=up?"#9974b6":"#729da7";
  ctx.fillStyle=up?"#23173352":"#15333d3a";
  for(let y=0;y<=r;y+=unit){
    const w=snap(Math.sqrt(r*r-y*y));
    ctx.fillRect(-w,y,2*w,unit);
    if(y)ctx.fillRect(-w,-y,2*w,unit);
  }
  // Opaque pixels inside a single translucent layer avoid bright overlaps.
  const tile=pressureLayer,brush=tile.getContext("2d");
  brush.clearRect(0,0,112,112);
  function cell(x,y,color,size=1){
    brush.fillStyle=color;
    brush.fillRect(56+Math.round(x/unit),56+Math.round(y/unit),size,size);
  }
  for(let i=0;i<300;i++){
    const a=i*Math.PI/150;
    cell(Math.cos(a)*r,Math.sin(a)*r,mid);
  }
  for(let j=0;j<3;j++){
    for(let i=0;i<200;i++){
      const f=i/200,a=time*.26+j*2.094+f*3.5,d=r*(.96-.79*f);
      const x=Math.cos(a)*d,y=Math.sin(a)*d;
      cell(x,y,mid,2);
      if(i>24)cell(x-3,y,light);
    }
  }
  for(let i=0;i<15;i++){
    const f=(time*.14+i*.618)%1,a=i*2.4+f*3.2;
    const d=r*(up ? .19+.74*f:.93-.74*f);
    cell(Math.cos(a)*d,Math.sin(a)*d,light,2);
  }
  if(up){
    const age=1-clamp(p.timers.field??0,0,1);
    const progress=Math.min(1,age/.48);
    const reach=18+136*(1-(1-progress)**2);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6+time*.24;
      const u=Math.cos(a),v=Math.sin(a);
      for(let k=-3;k<=3;k++){
        const d=r-3*Math.abs(k);
        cell(u*d-v*k*3,v*d+u*k*3,"#bb98d6");
      }
    }
    if(progress<1){
      for(let i=0;i<360;i++){
        if(i%30>24)continue;
        const a=i*Math.PI/180+time*.24;
        const u=Math.cos(a),v=Math.sin(a);
        const d=reach-2*Math.abs(i%30-12)*.45;
        cell(u*d,v*d,progress<.6?"#c99bea":"#825991",2);
        cell(u*(d-8),v*(d-8),"#765697");
        if(i%30===12)cell(u*(d+5),v*(d+5),"#ddb8ed",2);
      }
    }
  }
  ctx.imageSmoothingEnabled=false;ctx.globalAlpha=.62;
  ctx.drawImage(tile,-169,-169,336,336);
  ctx.restore();
}
const pressureLayer=document.createElement("canvas");
pressureLayer.width=pressureLayer.height=112;

function tickBraziers(p,enemies,nearest,ready,dt){
  const g=p.gear.coal;
  if(!g.attack)return;
  const mines=run.braziers ||= [];
  if(ready("coal",2.3)){
    const a=nearest?Math.atan2(nearest.y-p.y,nearest.x-p.x):run.t*2;
    for(const side of g.evolved?[-1,1]:[0]){
      const angle=a+side*.39;
      mines.push({x:p.x+Math.cos(angle)*64,y:p.y+Math.sin(angle)*64,life:3,up:g.evolved});
    }
  }
  run.braziers=mines.filter(m=>{
    m.life-=dt;
    if(m.life>0 && (m.life>2.8 || !enemies.some(e=>e.hp>0&&distance(e,m)<=e.type.size+19)))return true;
    blast(m,m.up?115:70,10*g.attack*rewardPower(p),m.up?10:5);
    if(m.up)run.effects.push({move:"eruption",x:m.x,y:m.y,life:.62});
    return false;
  });
}
function drawSkillGround(){
  if(run.player.gear.field.attack&&!resonating(run.player,2))drawPressure(run.player);
  for(const e of run.effects){
    if(e.move==="cold")drawIce(e);
    if(e.move==="eruption")drawEruption(e);
  }
  paintBlasts(true);
  for(const m of run.braziers||[]){
    const {x,y,life,up}=m;
    const hot=life<.55?"#fff4a2":up?"#ff5727":"#ffb638";
    ctx.save();ctx.translate(Math.round(x),Math.round(y));
    if(up)ctx.scale(1.24,1.24);
    plot(0,6,42,13,"#171322");plot(0,1,34,23,"#171322");
    for(const side of [-1,1]){
      plot(side*18,5,5,9,"#685969");plot(side*14,-3,5,14,"#9d694a");
      plot(side*14,-9,5,3,"#ffd48a");
    }
    plot(0,0,25,18,"#773524");plot(0,-5,21,12,"#301e29");
    for(let j=-1;j<=1;j++){
      plot(j*6,-5,4,9,hot);plot(j*6,-3,2,4,"#fff1a5");
    }
    plot(0,3,28,4,"#b69365");plot(0,8,28,5,"#302634");
    plot(-12+12*life/3,8,24*life/3,3,hot);
    if(up)for(let i=-1;i<=1;i++){
      const h=9+4*Math.sin(run.t*7+i*3);
      plot(i*6,-11-h/2,6,h,"#ee4022");plot(i*6,-12-h/4,3,h/2,"#ffd348");
    }
    ctx.restore();
  }
}

function drawEruption(e){
  const t=1-e.life/.62;
  ctx.save();ctx.translate(e.x,e.y);
  ctx.globalAlpha=Math.min(1,e.life*4);
  const core=Math.round(68*Math.sin(Math.PI*Math.min(1,t*1.55))**.65);
  for(const [scale,color] of [[1,"#b42e20"],[.82,"#ff6d1e"],[.59,"#ffc735"],[.35,"#fff1a9"]]){
    const s=Math.round(core*scale);
    plot(0,-35*t,s*2,s*1.3,color);plot(0,-35*t,s*1.3,s*2,color);
  }
  for(let i=0;i<13;i++){
    const a=i*2.4,d=(1-(1-t)**4)*(35+i%4*15);
    const x=Math.cos(a)*d,y=Math.sin(a)*d-t*49;
    const r=Math.round((12+i%4*5)*Math.sin(Math.PI*Math.sqrt(t)));
    for(const [scale,color] of [[1.22,"#34202b"],[1,"#853326"],[.8,t>.56?"#55404a":"#ff5420"],[.5,t>.48?"#815052":"#ffca39"]]){
      const b=Math.ceil(r*scale);
      plot(x,y,2*b,b*1.3,color);plot(x,y,b*1.3,2*b,color);
    }
    const reach=142*Math.sqrt(t);
    plot(Math.cos(a)*reach,Math.sin(a)*reach-56*t+52*t*t,5,5,"#ffb337");
  }
  if(t<.45)impactRays(0,0,120*Math.sqrt(t/.45),t/.45,"#fff2a8",18);
  ctx.restore();
}
