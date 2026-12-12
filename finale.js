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
// All times below are measured from the impact, including the warning (negative).
const quarterTurn=Math.PI/2;
function lockEyes(e,c,p){
  const sign=e.right?1:-1;
  const aim=Math.atan2(p.y-e.y-12,p.x-e.x-sign*39.5);
  c.rays=[0,1].map(i=>({x:e.x+sign*(31+i*17),y:e.y+6+i*12,aim,length:1600}));
  // Leave two narrow corridors between the main beam and its parallel guards.
  if(c.rage)for(const side of [-1,1]){
    const r=c.rays[0],gap=c.last?113:132;
    c.rays.push({x:r.x-side*gap*Math.sin(aim),y:r.y+side*gap*Math.cos(aim),aim,length:1600,guard:true});
  }
}
function brokenLane(x,y,a,rage){
  return Math.abs(Math.sin(2*(Math.atan2(y,x)-a)))<(rage?.53:.67);
}
function ruptureBeat(c,t){
  const period=c.last?.82:c.rage?.94:1.14;
  const first=c.rage?.68:.88;
  const i=Math.min(c.beats-1,Math.max(0,Math.floor((t-first+.43)/period)));
  const gap=c.gap+i*Math.PI/4;
  return {age:t-first-period*i,gap,period,i};
}
function tickNaito(e,p,dt){
  e.hit-=dt;
  const was=e.enraged;
  checkBossPhase(e);
  if(!was&&e.enraged){
    e.action=null;e.phase=0;e.fire=1.45;e.awake=run.t;
    playTone(52,.9,"sawtooth");
    announce("領域崩壊　第二形態",1.4);
  }
  const rage=!!e.enraged,last=e.hp<=e.maxHp*.15;
  const d=distance(e,p),a=Math.atan2(p.y-e.y,p.x-e.x);
  if(!e.action){
    e.right=p.x>e.x;
    if(d>150)frontMove(e,a,Math.min(d-150,dt*(d>380?540:165)));
    e.fire-=dt;
    if(e.fire>0)return;
    const order=rage?["hand","stomp","eyes","hand","eyes","stomp"]:["stomp","hand","eyes"];
    const kind=order[e.phase++%order.length];
    const delay=kind==="eyes"?(rage?.48:.57):kind==="hand"?(rage?.76:.88):(rage?.65:.76);
    const c=e.action={kind,t:0,delay,x:p.x,y:p.y,rage,last,count:0};
    if(kind==="hand"){
      c.gap=e.phase%2?Math.PI/4:0;
      c.beats=last?5:rage?4:2;
    }
    if(kind==="eyes")lockEyes(e,c,p);
    playTone(110,.3,"triangle");
  }
  const c=e.action;
  c.t+=dt;
  const t=c.t-c.delay;
  if(t<0)return;
  if(!c.hit){c.hit=true;playTone(63,.32,"sawtooth")}
  if(c.kind==="stomp"){
    if(t<.16)areaHurt(35,h=>distance(h,c)<128);
    const reverse=c.rage&&c.count%2===1;
    if(reverse && t>=.52&&t<.67)areaHurt(32,h=>distance(h,c)>107&&distance(h,c)<520);
    if(t<(reverse?.73:.2))return;
    if(c.count<(c.last?5:c.rage?3:2)){
      c.count++;c.x=p.x;c.y=p.y;c.t=0;c.hit=false;
      c.delay=c.last?.55:c.rage?.6:.7;
      return;
    }
  }else if(c.kind==="hand"){
    if(t<.17)areaHurt(34,h=>distance(h,c)<120);
    const b=ruptureBeat(c,t);
    if(b.i<c.beats){
      if(b.age>=0&&b.age<.17){
        if(c.burst!==b.i){c.burst=b.i;playTone(94,.17,"square")}
        areaHurt(32,h=>{
          const r=distance(h,c);
          return r<88 || (r>255&&r<630) || (r<630&&!brokenLane(h.x-c.x,h.y-c.y,b.gap,c.rage));
        });
      }
      for(let j=0;j<=Math.min(b.i,1);j++){
        const r=(b.age+j*b.period)*570;
        if(r>0&&r<630)areaHurt(29,h=>Math.abs(distance(h,c)-r)<20&&!brokenLane(h.x-c.x,h.y-c.y,b.gap-j*Math.PI/4,c.rage));
      }
      if(b.i<c.beats-1||b.age<.52)return;
    }
  }else{
    if(t<.15)areaHurt(29,h=>c.rays.some(r=>lineGap(h,r)<24));
    if(t<.18)return;
    if(c.count<(c.last?7:c.rage?5:3)){
      c.count++;c.t=0;c.hit=false;
      c.delay=c.last?.29:c.rage?.33:.43;
      e.right=p.x>e.x;
      lockEyes(e,c,p);
      playTone(220,.12,"triangle");
      return;
    }
  }
  e.action=null;e.fire=c.last?.13:c.rage?.2:.38;
}
function voidGate(x,y,r,hue,spin){
  ctx.save();ctx.translate(x,y);ctx.scale(1,.28);
  ctx.fillStyle="#0c061a";ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
  for(let j=0;j<3;j++){
    ctx.strokeStyle=[hue,"#ffeaff",hue][j];ctx.lineWidth=j===1?4:9;
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4+spin*(j===1?1:-1);
      ctx.beginPath();ctx.arc(0,0,r+j*9,a,a+.68);ctx.stroke();
    }
  }
  ctx.restore();
}
function giantLimb(c,t,hue){
  const foot=c.kind==="stomp",open=clamp((c.t/.18),0,1)*clamp((.43-t)/.18,0,1);
  if(open<=0)return;
  const y=-Math.min(205,height*.29);
  ctx.save();
  voidGate(0,y,106*open,hue,run.t*2);
  ctx.beginPath();ctx.rect(-164,y,328,320);ctx.clip();
  const lift=clamp(-t/.36,0,1),exit=clamp((t-.09)/.29,0,1);
  ctx.translate(0,y*(1-(1-lift)**3+exit*exit));
  ctx.scale(1.25,1.25);
  function plate(x,y,w,h){
    plot(x,y,w+6,h+6,"#0c0718");
    plot(x,y,w,h,"#41355b");plot(x-w*.12,y,w*.64,h,"#685883");
    plot(x-w*.29,y,w*.16,h,"#9d8bb8");plot(x,y-h*.5+2,w,4,"#ebdefe");
    plot(x,y+h*.35,w,h*.22,"#201934");
    plot(x,y+h*.3,w,3,hue);
  }
  const off=foot?-25:0;
  for(let i=0;i<6;i++)plate(off,-195+i*25,84+i*3,32);
  if(foot){
    plate(-26,-55,109,36);plate(-6,-26,147,46);
    for(let i=0;i<3;i++)plate(7+24*i,-42+8*i,34,30);
    plate(71,-18,38,24);plot(4,1,178,14,"#100923");
    for(let j=-4;j<=4;j++)plot(j*19,9,14,6,hue);
  }else{
    plate(0,-86,133,51);plate(1,-58,142,57);
    for(let i=0;i<4;i++){
      const x=i*36-54,y=Math.abs(1.5-i)*6;
      plate(x,y-44,32,37);plate(x,y-16,32,28);
      plot(x,y-17,9,9,hue);plot(x,y-17,4,4,"#fffbdc");
    }
    ctx.save();ctx.translate(-51,-54);ctx.rotate(-.46);
    plate(0,0,68,33);plate(24,0,26,34);ctx.restore();
  }
  ctx.translate(off,-115);ctx.rotate(Math.PI/4);
  plot(0,0,38,38,"#19112b");plot(0,0,28,28,hue);plot(0,0,13,13,"#fff3cf");
  ctx.restore();
}
function shatteredFloor(t,r,hue){
  if(t<0)return;
  for(let i=0;i<12;i++){
    ctx.save();ctx.rotate(i*Math.PI/6+.13*Math.sin(i*7));
    let x=10,y=0;
    for(let j=1;j<=6;j++){
      const u=j*r/6,v=Math.sin(i*41+j*7)*11;
      if(u>t*1450)break;
      pixelLine(x,y,u,v,"#100b20",9-j);
      if(t<.38)pixelLine(x,y,u,v,hue,3);
      if(j===4)pixelLine(x,y,x+32,y+23,"#100b20",4);
      x=u;y=v;
    }
    if(t<.42){
      const s=1-t/.42;
      plot(55+210*t,7*i%15,13*s,17*s,"#251932");
      plot(48+210*t,7*i%15,5*s,12*s,hue);
    }
    ctx.restore();
  }
}
function dangerBand(inner,outer,color){
  ctx.fillStyle=color;
  ctx.beginPath();ctx.arc(0,0,outer,0,Math.PI*2);
  if(inner)ctx.arc(0,0,inner,Math.PI*2,0,true);
  ctx.fill("evenodd");
}
function drawRupture(c,t,hue){
  const b=ruptureBeat(c,t);
  if(b.i>=c.beats)return;
  ctx.save();
  const hot=b.age>=0&&b.age<.17;
  const half=Math.asin(c.rage?.53:.67)/2;
  if(b.age>.17)ctx.globalAlpha=.32;
  const fill=hot?"#fc3364a0":"#db143943";
  dangerBand(255,630,fill);dangerBand(0,88,fill);
  pixelRing(0,0,255,hue,4);pixelRing(0,0,88,"#ff7450",4);
  for(let i=0;i<4;i++){
    ctx.save();ctx.rotate(b.gap+i*quarterTurn);
    ctx.fillStyle=fill;
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,255,half,quarterTurn-half);ctx.fill();
    for(const side of [-1,1]){
      const u=Math.cos(half),v=side*Math.sin(half);
      pixelLine(88*u,88*v,255*u,255*v,"#64ffd6",3);
      for(let j=0;j<3;j++)pixelLine(135+j*22,side*9,144+j*22,0,"#7cffe1",5);
    }
    ctx.rotate(Math.PI/4);
    let x=0,y=0;
    for(let j=1;j<=13;j++){
      const u=j*36,v=Math.sin(j*37+i*11)*13;
      if(t>=0 && b.i===0 && u>t*1600)break;
      if(t>=0){
        pixelLine(x,y,u,v,"#170923",14);
        pixelLine(x,y,u,v,hot?"#fff3cd":hue,hot?10:5);
        if(j%2===0)pixelLine(x,y,x+27,y+31,hue,4);
      }
      x=u;y=v;
    }
    ctx.restore();
  }
  ctx.restore();
  if(hot){
    for(let i=0;i<4;i++){
      const a=b.gap+i*quarterTurn+Math.PI/4;
      for(let j=2;j<=8;j++){
        const x=j*39*Math.cos(a),y=j*39*Math.sin(a),h=(70+10*(j%3))*Math.sin(b.age/.17*Math.PI);
        plot(x,y-h/2,22,h,hue);plot(x,y-h/2,8,h,"#fff5d4");
      }
    }
  }
  if(b.age<0)pixelRing(0,0,88+167*clamp(-b.age/.43,0,1),"#ffe689",3);
  // The trailing arc can still be visible when the next lane is telegraphed.
  for(const age of [b.age,b.age+b.period]){
    if(age<=0||age*570>630||age>b.age&&!b.i)continue;
    const gap=b.gap-(age>b.age?Math.PI/4:0);
    ctx.strokeStyle=hue;ctx.lineWidth=14;
    for(let i=0;i<4;i++){
      const a=gap+i*quarterTurn;
      ctx.beginPath();ctx.arc(0,0,age*570,a+half,a+quarterTurn-half);ctx.stroke();
    }
  }
}
function drawNaito(e){
  const c=e.action,t=c?c.t-c.delay:0;
  const hue=e.enraged?"#ff3666":"#bc73ff";
  ctx.save();ctx.translate(e.x,e.y);ctx.scale(e.right?1:-1,1);
  if(e.enraged){
    const age=run.t-(e.awake??0);
    if(age<1.4)pixelRing(0,0,age*410,hue,8);
    for(let i=0;i<16;i++){
      ctx.rotate(Math.PI/8);
      plot(0,115,8,36+12*Math.sin(run.t*4+i),hue);
      plot(0,132,4,18,"#ffe977");
    }
  }
  if(e.hit>0)ctx.globalAlpha=.84;
  ctx.drawImage(enemyArt.naito.image,-96,-140,192,256);ctx.restore();
  if(c==null)return;
  if(c.rays){
    if(t>=.15)return;
    for(const r of c.rays){
      const x=r.x+Math.cos(r.aim)*r.length,y=r.y+Math.sin(r.aim)*r.length;
      pixelLine(r.x,r.y,x,y,t<0?"#fc344451":"#821a6d",48);
      frontLine(r,t>=0,hue);
      pixelRing(r.x,r.y,t<0?10-22*t:10,"#fff5ff",3);
    }
    return;
  }
  const foot=c.kind==="stomp",radius=foot?128:120;
  ctx.save();ctx.translate(c.x,c.y);
  shatteredFloor(t,foot?177:240,hue);
  if(!foot)drawRupture(c,t,hue);
  if(t<0){
    dangerBand(0,radius,"#f1204d5c");
    pixelRing(0,0,radius,"#ff5247",5);
    pixelRing(0,0,radius*(-t/c.delay),"#ffdc82",4);
  }else if(t<.17)impactRays(0,0,116+170*t,t,hue,22);
  giantLimb(c,t,hue);
  if(foot&&c.rage&&c.count%2===1&&t>=0){
    dangerBand(107,520,t<.52?"#ef27474f":"#ff3e6699");
    pixelRing(0,0,107,"#54ffde",6);
    pixelRing(0,0,107+Math.max(0,.52-t)*300,"#ffdb6f",4);
    for(let i=0;i<8;i++){
      ctx.rotate(Math.PI/4);
      for(const s of [-1,1])pixelLine(102,11*s,87,0,"#61ffdf",5);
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
