"use strict";
let difficulty="normal",finaleUrl;
const tiers={
  easy:{mob:.78,boss:.68,damage:.65,speed:.87,density:1.2,order:[5,9,6,7,10,11,13,15,16,12]},
  normal:{mob:1,boss:1,damage:1,speed:1,density:1.35,order:[9,6,10,15,16,13,12,11,7,5]},
  hard:{mob:1.14,boss:1.27,damage:1.18,speed:1.13,density:1.55,order:[6,11,10,16,15,12,13,7,9,5]}
};
function chooseTier(id){
  difficulty=id;
  ui.fifteen.querySelector("small").textContent=id==="hard"?"伝説の戦士 → たいT":"最終戦・伝説の戦士";
  for(const b of ui.difficulty.children)b.setAttribute("aria-pressed",String(b.value===id));
}
function balance(){return tiers[run?.difficulty||difficulty]}
function beginFinale(){
  if(run.difficulty!=="hard" || run.limit!==900 || !run.finalBattle || run.finale)return;
  run.finale=true;
  run.threats=[];run.waves=[];
  spawnEnemy(17,175,-Math.PI/2);
  const e=run.enemies.at(-1);
  e.fire=2.5;
  bossCue(e,"enter");
  syncMusic();
}
function tickNaito(e,p,dt){
  e.hit-=dt;
  checkBossPhase(e);
  const rage=e.enraged;
  const d=distance(e,p),a=Math.atan2(p.y-e.y,p.x-e.x);
  if(!e.action){
    e.right=p.x>e.x;
    if(d>145)frontMove(e,a,Math.min(d-145,dt*(d>380?450:120)));
    e.fire-=dt*balance().speed;
    if(e.fire>0)return;
    const kind=["stomp","hand","eyes"][e.phase++%3];
    const delay=(rage?.78:1)/balance().speed;
    const c=e.action={kind,t:0,delay,x:p.x,y:p.y,rage};
    if(kind==="eyes"){
      const sign=e.right?1:-1;
      c.rays=[0,1].map(i=>{
        const x=e.x+sign*(31+i*17),y=e.y+6+i*12;
        return {x,y,aim:Math.atan2(p.y-y,p.x-x),length:1350};
      });
    }
    playTone(110,.3,"triangle");
  }
  const c=e.action;
  c.t+=dt;
  const t=c.t-c.delay;
  if(t<0)return;
  if(!c.hit){c.hit=true;playTone(63,.32,"sawtooth")}
  if(c.kind==="stomp"){
    if(t<.22)areaHurt(32,h=>distance(h,c)<106);
    if(t>.37 && (c.count||0)<(c.rage?3:1)){
      c.count=(c.count||0)+1;c.x=p.x;c.y=p.y;c.t=0;c.hit=false;
      c.delay=.63/balance().speed;
      return;
    }
  }else if(c.kind==="hand"){
    if(t<.2)areaHurt(28,h=>distance(h,c)<85);
    for(let i=0;i<(c.rage?3:2);i++){
      const r=(t-i*.56)*295;
      if(r>0)areaHurt(21,h=>Math.abs(distance(h,c)-r)<19);
    }
  }else{
    for(const [i,r] of c.rays.entries()){
      r.offset=(i?1:-1)*Math.sin(t*3.2)*(c.rage?1.08:.68);
      areaHurt(23,h=>lineGap(h,{...r,aim:r.aim+r.offset})<22);
    }
  }
  if(t>({stomp:.55,hand:2.65,eyes:1.96})[c.kind]){
    e.action=null;e.fire=c.rage?.36:.75;
  }
}
function drawNaito(e){
  const c=e.action,t=c?c.t-c.delay:0;
  ctx.save();ctx.translate(e.x,e.y);ctx.scale(e.right?1:-1,1);
  const glow=e.enraged?"#ff3c89":"#ba6aff";
  for(let i=0;i<12;i++){
    ctx.rotate(Math.PI/6);
    plot(0,94+5*Math.sin(run.t*3+i),6,18,glow);
  }
  if(e.hit>0)ctx.globalAlpha=.84;
  ctx.drawImage(enemyArt.naito.image,-96,-140,192,256);
  ctx.restore();
  if(!c)return;
  if(c.rays){
    for(const r of c.rays){
      frontLine({...r,aim:r.aim+(r.offset||0)},t>=0,glow);
      pixelRing(r.x,r.y,10,"#fff5ff",3);
    }
    return;
  }
  const foot=c.kind==="stomp",radius=foot?96:75;
  ctx.save();ctx.translate(c.x,c.y);
  if(t<0){
    ctx.fillStyle="#b3298045";ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill();
    pixelRing(0,0,radius,"#ff487b",4);
    pixelRing(0,0,radius*(-t/c.delay),"#fff7a1",3);
  }else if(foot){
    impactRays(0,0,90+60*t,t,glow,20);
    pixelRing(0,0,94,"#ffb7ff",5);
  }else for(let i=0;i<(c.rage?3:2);i++){
    const r=(t-i*.56)*295;
    if(r<=0)continue;
    pixelRing(0,0,r,glow,10);pixelRing(0,0,r,"#fff4ff",4);
  }
  if(t<.52){
    const lift=clamp(-t/.36,0,1)**2+clamp((t-.16)/.36,0,1)**2;
    ctx.translate(0,-235*lift);ctx.globalAlpha=1-lift*.55;
    const armor=(x,y,w,h)=>{
      plot(x,y,w+6,h+6,"#180f32");plot(x,y,w,h,"#51367c");
      plot(x,y-h*.35,w,6,"#bea5db");plot(x,y+h*.32,w,7,"#281d50");
      plot(x,y,w*.68,3,glow);
    };
    if(foot){
      armor(-20,-85,76,118);armor(-20,-48,93,38);
      armor(4,-21,146,43);armor(51,-26,64,39);
      plot(4,3,154,9,"#130e25");
      for(let j=-3;j<=3;j++)plot(j*21,8,14,7,glow);
    }else{
      armor(0,-87,96,76);armor(0,-45,124,68);
      for(let i=0;i<4;i++)armor(i*32-48,-13,27,45);
      armor(-59,-44,47,30);
    }
  }
  ctx.restore();
}

function drawChain(){
  const left=run.chainUntil-run.t;
  if(!run.chain || run.chain<8 || left<=0 || run.finalBattle)return;
  ctx.save();
  ctx.translate(width-16,height*.34);
  ctx.globalAlpha=Math.min(1,left*3);
  ctx.textAlign="right";
  ctx.font="bold "+(18+Math.round(5*clamp((left-1.25)/.15,0,1)))+"px monospace";
  ctx.lineWidth=4;ctx.strokeStyle="#191528";
  const text=run.chain+" KO";
  ctx.strokeText(text,0,0);
  ctx.fillStyle=run.chain>=50?"#ff9b4c":"#ffde77";ctx.fillText(text,0,0);
  ctx.fillRect(-60,6,60*left/1.4,3);
  ctx.restore();
}
