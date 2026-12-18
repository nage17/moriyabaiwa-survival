"use strict";

function bossCue(e,stage){
  if(stage==="clear")bossImpact(e);
  run.cue={stage,start:run.t,name:e.type.skill==='naito'&&stage==='rage'?naitoPhase:e.type.name,ink:e.type.ink,x:e.x,y:e.y};
  if(!sample(stage==="clear"?"win":"boom",.2,.32,stage==="rage"?1.26:.87))playTone(stage==="clear"?440:128,.48,"sawtooth");
  playTone(stage==="clear"?660:192,.65);
  if(stage==="clear"){
    for(let i=0;i<42;i++){
      const a=i*2.4,s=60+i%8*28;
      run.particles.push({x:e.x,y:e.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.45+i%5*.095,color:i%2?e.type.ink:"#ffe099"});
    }
  }
}

function checkBossPhase(e){
  if(e.enraged || e.split || e.hp<=0 || e.hp>e.maxHp*(["trinity","sovereign"].includes(e.type.skill) ? .5 : .4))return;
  e.enraged=true;
  if(run.endless && !run.lab && e.type.skill!=="trinity")e.tuning.tempo*=1.16;
  bossCue(e,"rage");
}

function drawEncounter(camera){
  const boss=run.enemies.findLast(e=>e.type.boss);
  const cue=run.cue,age=cue?run.t-cue.start:10;
  if(!boss&&age>2)return;
  ctx.save();
  if(boss){
    const x=boss.x-camera.x,y=boss.y-camera.y;
    const scale=Math.max(Math.abs(x)/(width/2-24),Math.abs(y)/(height/2-24));
    if(scale>1){
      ctx.save();ctx.translate(width/2+x/scale,height/2+y/scale);ctx.rotate(Math.atan2(y,x));
      for(let i=0;i<6;i++)plot(9-i*3,0,3,3+i*4,"#371820");
      for(let i=0;i<4;i++)plot(6-i*3,0,3,3+i*4,"#ffca58");
      ctx.restore();
    }
    if(boss.enraged){
      ctx.fillStyle="#ed51335c";
      ctx.fillRect(0,0,4,height);ctx.fillRect(width-4,0,4,height);
    }
  }
  if(age<2){
    const clear=cue.stage==="clear",rage=cue.stage==="rage";
    const accent=clear?"#ffd379":rage?"#ff724e":cue.ink;
    const k=Math.max(0,Math.min(1,age/.18,(2-age)/.38));
    ctx.globalAlpha=k;
    const w=Math.min(430,width-32),y=height-Math.min(95,height*.16);
    ctx.translate(Math.round(width/2),Math.round(y+28*(1-k)));
    plot(0,0,w,60,"#170f1dec");
    plot(0,-29,w,3,accent);plot(0,29,w,3,accent);
    for(const side of [-1,1])for(let i=0;i<4;i++){
      plot(side*(w/2-7-i*6),-19+i*5,7,5,accent);
      plot(side*(w/2-7-i*6),19-i*5,7,5,accent);
    }
    ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.font="bold 12px monospace";ctx.fillStyle=accent;
    ctx.fillText(clear?(run.lab?"★ 撃破 ★":"★ 撃破　ギフト出現 ★"):rage?"▲ 激昂 ▲":"⚠  ボス出現  ⚠",0,-13);
    ctx.font="bold 20px sans-serif";ctx.fillStyle="#fff1cb";ctx.fillText(cue.name,0,9,w-54);
  }
  ctx.restore();
}
