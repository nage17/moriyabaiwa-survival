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
// Lock each shot before the warning. Both eyes fire parallel to leave a dodge lane.
function lockEyes(e,c,p){
  const sign=e.right?1:-1;
  const aim=Math.atan2(p.y-e.y-12,p.x-e.x-sign*39.5);
  c.rays=[0,1].map(i=>({x:e.x+sign*(31+i*17),y:e.y+6+i*12,aim,length:1350}));
}
function laneOpen(angle,c){
  return Math.abs(Math.sin(2*(angle-c.gap)))<(c.rage?.46:.61);
}
function drawBrokenWave(c,r,glow){
  if(r<=0)return;
  const n=Math.ceil(r*1.4);
  for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n;
    if(laneOpen(a,c))continue;
    const x=r*Math.cos(a),y=r*Math.sin(a);
    plot(x,y,12,12,glow);plot(x,y,5,5,"#fff4ff");
  }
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
    const order=["stomp","hand","eyes","stomp","eyes","hand"];
    const kind=order[e.phase++%order.length];
    const delay=kind==="eyes"?(rage?.55:.7):kind==="hand"?1.08:(rage?.92:1.02);
    const c=e.action={kind,t:0,delay,x:p.x,y:p.y,rage:!!rage};
    if(kind==="hand")c.gap=e.phase%2?Math.PI/4:0;
    if(kind==="eyes")lockEyes(e,c,p);
    playTone(110,.3,"triangle");
  }
  const c=e.action;
  c.t+=dt;
  const t=c.t-c.delay;
  if(t<0)return;
  if(!c.hit){c.hit=true;playTone(63,.32,"sawtooth")}
  if(c.kind==="stomp"){
    if(t<.22)areaHurt(32,h=>distance(h,c)<106);
    if(t>.24 && (c.count||0)<(c.rage?3:1)){
      c.count=(c.count||0)+1;c.x=p.x;c.y=p.y;c.t=0;c.hit=false;
      c.delay=c.rage?.89:.96;
      return;
    }
  }else if(c.kind==="hand"){
    if(t<.2)areaHurt(28,h=>distance(h,c)<85);
    for(let i=0;i<(c.rage?3:2);i++){
      const r=(t-i*.56)*295;
      if(r>0)areaHurt(25,h=>Math.abs(distance(h,c)-r)<19 && !laneOpen(Math.atan2(h.y-c.y,h.x-c.x),c));
    }
  }else{
    if(t<.18)areaHurt(26,h=>c.rays.some(r=>lineGap(h,r)<22));
    if(t>.21 && (c.count||0)<(c.rage?4:2)){
      c.count=(c.count||0)+1;c.t=0;c.hit=false;
      c.delay=c.rage?.5:.62;
      e.right=p.x>e.x;
      lockEyes(e,c,p);
      playTone(220,.12,"triangle");
      return;
    }
  }
  if(t>({stomp:.55,hand:2.65,eyes:.25})[c.kind]){
    e.action=null;e.fire=c.rage?.26:.48;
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
    if(t>=.18)return;
    for(const r of c.rays){
      frontLine(r,t>=0,glow);
      pixelRing(r.x,r.y,10,"#fff5ff",3);
    }
    return;
  }
  const foot=c.kind==="stomp",radius=foot?106:85;
  ctx.save();ctx.translate(c.x,c.y);
  if(!foot){
    for(let i=0;i<4;i++){
      const a=c.gap+i*Math.PI/2;
      ctx.save();ctx.rotate(a);
      for(let j=0;j<3;j++){
        const x=104+24*j;
        for(const side of [-1,1])pixelLine(x-8,side*7,x,0,"#6affdc",4);
      }
      ctx.restore();
    }
  }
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
    drawBrokenWave(c,r,glow);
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
