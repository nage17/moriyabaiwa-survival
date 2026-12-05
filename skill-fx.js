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
  const color=e.up?"#8aff87":"#33eacf";
  ctx.save();
  ctx.translate(e.x,e.y);ctx.rotate(Math.atan2(dy,dx));
  ctx.globalAlpha=Math.min(1,e.life*6);
  const span=Math.min(d,Math.hypot(width,height)*1.6);
  for(const side of [-1,1]){
    plot(span/2,side*4,span,2,color);
    for(let i=0;i<span;i+=5){
      const y=side*Math.sin(i*.13-t*14)*8;
      plot(i,y,5,3,e.up?"#fcda64":"#baffff");
    }
  }
  for(let i=0;i<3;i++)plot(((t*2+i/3)%1)*span,0,8,8,"#fffbbc");
  ctx.translate(d,0);ctx.rotate(t*3);
  for(let i=0;i<4;i++){
    ctx.rotate(Math.PI/2);
    plot(0,-13,16,4,color);plot(8,-10,3,8,"#fffacd");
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

function drawPressure(e){
  const t=1-e.life/.92;
  ctx.save();ctx.translate(e.x,e.y);
  ctx.globalAlpha=Math.min(1,e.life*6);
  const edge=e.up?"#c490ff":"#84d4df";
  for(let j=0;j<3;j++){
    const r=e.radius*(1-((t+j/3)%1)**2);
    for(let i=0;i<90;i++){
      const a=i*.069813+t*3+j*2;
      const x=Math.cos(a)*r,y=Math.sin(a)*r;
      if(i%30<21)plot(x,y,5,3,i%30<4?"#fff8de":edge);
      if(i%9===0)plot(x,y-20*(1-t),5,5,e.up?"#9c6de5":"#d1e8e6");
    }
  }
  if(e.up){
    ctx.scale(1,.38);
    pixelRing(0,0,34,"#261a41",14);pixelRing(0,0,41,"#ffbcff",4);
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
    return false;
  });
}
function drawSkillGround(){
  for(const e of run.effects){
    if(e.move==="cold")drawIce(e);
    if(e.move==="pressure")drawPressure(e);
  }
  for(const m of run.braziers||[]){
    const {x,y,life,up}=m;
    const hot=life<.55?"#fff4a2":up?"#ff542e":"#ffab36";
    plot(x,y,32,16,"#171424");plot(x,y-5,24,13,"#706074");
    for(const i of [-1,0,1])plot(x+7*i,y-5,4,9,hot);
    plot(x,y+5,26,4,"#47232c");plot(x-13+13*life/3,y+5,26*life/3,3,hot);
    if(up)for(const side of [-1,1])plot(x+side*12,y-10,4,9+Math.sin(run.t*14)*3,"#ff632a");
  }
}
