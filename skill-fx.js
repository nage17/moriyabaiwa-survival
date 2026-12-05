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
  const t=1-e.life/.5,dx=e.tx-e.x,dy=e.ty-e.y,d=Math.hypot(dx,dy);
  const tint=e.up?"#ffb33f":"#41dfdc",core=e.up?"#fff5b0":"#d0ffff";
  ctx.save();
  ctx.translate(e.x,e.y);ctx.rotate(Math.atan2(dy,dx));
  ctx.globalAlpha=Math.min(1,e.life*6);
  const span=Math.min(d,Math.hypot(width,height)*1.6);
  // Copper windings with a pulse travelling down the conduit.
  plot(span/2,0,span,9,"#232238");
  plot(span/2,0,span,5,tint);plot(span/2,0,span,2,core);
  for(let x=8;x<span-5;x+=18){
    const wave=Math.max(0,1-Math.abs(x/span-t*1.45)*5);
    const h=4+wave*10;
    pixelLine(x-3,-h,x+3,h,"#72394b",5);
    pixelLine(x-3,-h,x+3,h,wave>.4?core:"#d58146",3);
    plot(x-3,-h,4,3,core);
  }
  const q=span*Math.min(1,t*1.45);
  for(const side of [-1,1]){
    pixelLine(q-11,side*9,q,0,core,4);
    if(e.up)pixelLine(q-19,side*12,q-7,0,tint,3);
  }
  ctx.translate(d,0);
  for(let i=0;i<(e.up?6:4);i++){
    ctx.rotate(Math.PI*2/(e.up?6:4));
    const r=12+Math.sin(t*Math.PI)*8;
    plot(0,r,13,6,"#312234");plot(0,r,10,4,tint);plot(0,r-2,6,2,core);
    if(e.up)plot(0,r+7,4,6,"#fc723c");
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
  ctx.save();ctx.translate(Math.round(p.x),Math.round(p.y));
  const tint=up?"#9470c5":"#789fae";
  ctx.fillStyle=up?"#23173352":"#15333d3a";
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=.45;
  pixelRing(0,0,r,tint,2);
  for(let j=0;j<3;j++){
    ctx.save();ctx.rotate(time*.33+j*2.094);
    ctx.beginPath();
    for(let i=0;i<=40;i++){
      const a=i*.054,d=r*(.95-i*.017);
      ctx.lineTo(Math.cos(a)*d,Math.sin(a)*d);
    }
    ctx.lineWidth=up?5:3;ctx.strokeStyle=tint;ctx.stroke();ctx.restore();
  }
  for(let i=0;i<18;i++){
    const u=(time*.32+i*.618)%1,a=i*2.4+u*2.5;
    const d=r*(1-.79*u);
    ctx.globalAlpha=.64*Math.sin(u*Math.PI);
    plot(Math.cos(a)*d,Math.sin(a)*d,5,4,up?"#c39eda":"#9abbc0");
  }
  if(up){
    ctx.globalAlpha=.7;ctx.rotate(-.28);ctx.scale(1,.36);
    pixelRing(0,0,44,"#231832",13);pixelRing(0,0,50,"#ae85cd",3);
  }
  ctx.restore();
}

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
    blast(m,m.up?115:70,10*g.attack,m.up?10:5);
    if(m.up)run.effects.push({move:"eruption",x:m.x,y:m.y,life:.62});
    return false;
  });
}
function drawSkillGround(){
  if(run.player.gear.field.attack)drawPressure(run.player);
  for(const e of run.effects){
    if(e.move==="cold")drawIce(e);
    if(e.move==="eruption")drawEruption(e);
  }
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
