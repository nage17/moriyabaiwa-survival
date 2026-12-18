"use strict";

const swordArts={
  blink:["秘剣・紅蓮十文字",.85,.58],
  flash:["瞬歩・一閃",.6,.5],
  crescent:["絶空・三連斬波",.5,1.85],
  spiral:["万剣・円舞陣",.8,2.35],
  rift:["次元断裂・八雲",1.2,1.04],
  finale:["奥義・無明神楽",1,3.38]
};
// Lock timing at wind-up so changes in movement never shift a visible warning.
function legendWarningScale(p){
  const speed=p.speed*(p.frost>0?.61:1);
  return clamp(120/Math.max(1,speed),.48,1.1);
}
function castLegend(e,choice){
  const p=leadHero(),d=distance(p,e);
  const order=e.enraged?["finale","flash","crescent","spiral","rift"]:["flash","crescent","spiral","rift"];
  // Prioritize the appropriate range without suppressing the other arts.
  const pool=e.artPool ||= [];
  if(!pool.length)pool.push(...order);
  const prefer=d<105?"spiral":d>235?"crescent":"flash";
  const slot=e.enraged && pool[0]==="finale"?0:Math.max(0,pool.indexOf(prefer));
  const kind=choice||pool.splice(slot,1)[0];
  const [name,baseWind,action]=swordArts[kind];
  const warningScale=legendWarningScale(p);
  const wind=baseWind*warningScale+Math.max(0,p.bound||0);
  if(kind==="blink"){
    const a=Math.atan2(e.y-p.y,e.x-p.x);
    const radius=Math.min(138,width*.34,height*.32);
    e.x=p.x-radius*Math.cos(a);e.y=p.y-radius*Math.sin(a);
    e.blinkReady=run.t+6;
    playTone(96,.26,"triangle");
  }
  if(kind==="rift"){
    e.x=p.x;e.y=p.y-Math.min(150,height*.22);
  }
  e.cast={kind,age:0,wind,warningScale,action,duration:wind+action+.8,x:e.x,y:e.y,
    aim:Math.atan2(p.y-e.y,p.x-e.x),length:distance(e,p)+248,ghosts:[],cuts:[],waves:[],count:0};
  if(kind==="blink"){
    const c=e.cast;
    c.center={x:p.x,y:p.y};
    c.reach=285;
    c.half=28;
    for(const offset of [0,Math.PI/2]){
      const aim=c.aim+offset;
      c.cuts.push({x:p.x-c.reach*Math.cos(aim),y:p.y-c.reach*Math.sin(aim),aim,length:c.reach*2});
    }
  }
  e.phase++;
  announce(name,wind+.35);
}
function stalkLegend(e,p,dt){
  e.hit-=dt;
  const d=distance(e,p),step=Math.min(Math.max(0,d-102),dt*(e.enraged?94:68)*(1+.2*(e.tuning.duel||0))*(e.slow>0 ? .55:1));
  e.slow=Math.max(0,(e.slow||0)-dt);
  e.x+=(p.x-e.x)*step/(d||1);e.y+=(p.y-e.y)*step/(d||1);
  e.fire-=dt;
  if(d>Math.min(325,Math.max(205,Math.min(width,height)*.48)) && run.t>=(e.blinkReady||0)){
    castLegend(e,"blink");return;
  }
  if(d<340 && e.fire<=0)castLegend(e);
  else if(d>340)tickBossBasic(e,p,dt);
}
function lineGap(p,c){
  const x=p.x-c.x,y=p.y-c.y,u=Math.cos(c.aim),v=Math.sin(c.aim);
  const along=clamp(x*u+y*v,0,c.length);
  return Math.hypot(x-u*along,y-v*along);
}
function orbitSword(c,i,t){
  const a=i*Math.PI/4+t*3.8,r=56+196*t;
  return {x:c.x+r*Math.cos(a),y:c.y+r*Math.sin(a),a};
}
function arcPoint(w,f){
  const a=w.aim+f*1.12;
  return {x:w.x+Math.cos(a)*99,y:w.y+Math.sin(a)*99};
}
function strikeTeam(power,e,test){
  let landed=false;
  for(const hero of [run.player,run.partner])if(hero?.hp>0 && test(hero))landed=hurt(power,duelPower(e),hero)||landed;
  return landed;
}
function tickLegend(e,p,dt){
  const c=e.cast;
  e.hit-=dt;
  // Advance the animation clock faster only during secondary warning windows.
  if(c.kind==="rift" || c.kind==="finale"){
    const scale=c.warningScale??.3;
    const windows=c.kind==="rift"?[[0,.7]]:[[0,.28],[.42,.7],[.84,1.12],[1.26,1.54],[1.68,2.62]];
    let time=c.age-c.wind;
    for(const [start,end] of windows){
      if(time>=end)continue;
      if(time+dt<=start)break;
      if(time<start){dt-=start-time;time=start}
      const used=Math.min(dt,(end-time)*scale);
      time=Math.min(end,time+used/scale);
      dt-=used;
      if(dt<=0)break;
    }
    c.age=c.wind+time+dt;
  }else c.age+=dt;
  if(c.age>=c.duration){e.cast=null;e.fire=(e.enraged ? .32:.52)*(1-.4*(e.tuning.duel||0));return}
  if(c.kind==="break")return;
  const t=c.age-c.wind;
  if(c.kind==="finale")suspense(-t);
  if(t<0||t>=c.action)return;
  if(!c.began){c.began=true;playTone(340,.16,"triangle")}
  if(c.kind==="blink"){
    const f=1-(1-Math.min(1,t/.22))**3;
    e.x=c.x+2*(c.center.x-c.x)*f;e.y=c.y+2*(c.center.y-c.y)*f;
    if(!c.done){
      c.done=true;playTone(72,.38,"sawtooth");playTone(530,.13,"triangle");
      strikeTeam(25,e,p=>c.cuts.some(q=>lineGap(p,q)<c.half+11));
    }
    return;
  }
  if(c.kind==="flash"){
    const f=1-(1-Math.min(1,t/.19))**3;
    while(c.ghosts.length<3 && f>=c.ghosts.length/3){
      const d=c.length*c.ghosts.length/3;
      c.ghosts.push({x:c.x+Math.cos(c.aim)*d,y:c.y+Math.sin(c.aim)*d});
    }
    e.x=c.x+Math.cos(c.aim)*c.length*f;e.y=c.y+Math.sin(c.aim)*c.length*f;
    if(t>=.26&&!c.done){
      c.done=true;
      strikeTeam(26,e,p=>lineGap(p,c)<44);
      playTone(124,.2,"sawtooth");
    }
  }else if(c.kind==="crescent"){
    const kick=Math.sin(Math.PI*Math.min(1,(t%.3)/.3))*(t<.6?19:0);
    e.x=c.x-kick*Math.cos(c.aim);e.y=c.y-kick*Math.sin(c.aim);
    if(c.count<2&&t>=c.count*.3){
      for(const i of c.count?[-1,1]:[-2,0,2]){
        const aim=c.aim+i*Math.PI/12;
        c.waves.push({aim,x:e.x,y:e.y});
      }
      c.count++;
    }
    for(const w of c.waves){
      const step=dt*335*(1+.15*(e.tuning.duel||0));
      w.x+=Math.cos(w.aim)*step;w.y+=Math.sin(w.aim)*step;
      if(!w.hit)w.hit=strikeTeam(16,e,p=>{
        const f=clamp(Math.atan2(Math.sin(Math.atan2(p.y-w.y,p.x-w.x)-w.aim),Math.cos(Math.atan2(p.y-w.y,p.x-w.x)-w.aim))/1.12,-1,1);
        return distance(p,arcPoint(w,f))<27;
      });
    }
  }else if(c.kind==="spiral"){
    for(let i=0;i<8;i++){
      // Sample the arc between frames so the outer tips cannot skip the player.
      const steps=Math.ceil(dt*150);
      for(let j=0;j<steps;j++){
        const q=orbitSword(c,i,Math.max(0,t-j*dt/steps));
        if(strikeTeam(17,e,p=>lineGap(p,{x:q.x-42*Math.cos(q.a),y:q.y-42*Math.sin(q.a),aim:q.a,length:84})<22)){
          break;
        }
      }
    }
  }else if(c.kind==="rift"){
    if(!c.cuts.length){
      const a=Math.random()*Math.PI;
      for(let i=0;i<6;i++){
        const aim=a+(i+Math.random()*.45)*Math.PI/6;
        const offset=i===0?0:(Math.random()-.5)*235;
        c.cuts.push({x:p.x-Math.sin(aim)*offset,y:p.y+Math.cos(aim)*offset,aim});
      }
    }
    if(t>=.7&&!c.done){
      c.done=true;playTone(78,.32,"sawtooth");
      strikeTeam(32,e,p=>c.cuts.some(q=>Math.abs((p.x-q.x)*Math.sin(q.aim)-(p.y-q.y)*Math.cos(q.aim))<32));
    }
  }else if(c.kind==="finale"){
    const index=Math.floor(t/.42);
    if(index<4){
      if(c.count===index){
        const a=[-Math.PI/2,0,Math.PI/2,Math.PI][index];
        e.x=p.x+143*Math.cos(a);e.y=p.y+143*Math.sin(a);
        c.strike={x:e.x,y:e.y,aim:a+Math.PI,length:310};
        c.count++;
      }
      const dash=clamp((t%.42-.25)/.16,0,1);
      const travel=c.strike.length*dash*dash*(3-2*dash);
      e.x=c.strike.x+travel*Math.cos(c.strike.aim);
      e.y=c.strike.y+travel*Math.sin(c.strike.aim);
      if(t% .42>=.28&&!c.strike.hit){
        c.strike.hit=true;playTone(270,.1);
        strikeTeam(13,e,p=>lineGap(p,c.strike)<45);
      }
    }else{
      if(!c.drop)c.drop={x:p.x,y:p.y,fromX:e.x,fromY:e.y};
      const f=clamp((t-2.32)/.3,0,1);
      const rise=1-(1-clamp((t-1.68)/.38,0,1))**3;
      e.x=c.drop.fromX+(c.drop.x-c.drop.fromX)*rise;
      e.y=c.drop.fromY+(c.drop.y-c.drop.fromY)*rise-Math.min(height*.38,245)*rise*(1-f*f*f);
      if(f===1&&!c.done){
        c.done=true;playTone(62,.42,"sawtooth");
        c.slamHit=strikeTeam(30,e,p=>distance(p,c.drop)<155);
      }
      if(c.done){
        c.radius=144+Math.min(1,(t-2.62)/.72)*255;
        if(!c.slamHit)c.slamHit=strikeTeam(19,e,p=>Math.abs(distance(p,c.drop)-c.radius)<17 && !safeArc(Math.atan2(p.y-c.drop.y,p.x-c.drop.x),0));
      }
    }
  }
}
function cutLine(q,active,r){
  ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.aim);
  plot(q.length/2,0,q.length,r*2,active?"#ff403ba8":"#fb253436");
  if(active){
    for(const side of [-1,1]){
      plot(q.length/2,side*r*.64,q.length,4,"#ff3321");
      for(let i=0;i<32;i++){
        const x=q.length*((i*.618+run.t*.8)%1);
        plot(x,side*(r+6+i%6*4),8+i%5*6,3,i%2?"#ffdf79":"#ff484b");
      }
    }
    plot(q.length/2,0,q.length,12,"#ffda23");
    plot(q.length/2,0,q.length,5,"#fff79a");
  }else{
    for(const side of [-1,1])plot(q.length/2,side*r,q.length,2,"#ff5757");
    plot(q.length/2,0,q.length,2,"#ffda44");
  }
  ctx.restore();
}
function drawDuel(e,c){
  const t=c.age-c.wind;
  if(t>=c.action)return;
  if(c.kind==="blink")return drawCross(c,t);
  if(c.kind==="flash"){
    cutLine(c,t>=.26,33);
    for(const [i,g] of c.ghosts.entries()){
      ctx.save();ctx.translate(g.x,g.y);ctx.globalAlpha=Math.max(0,.58-t)*(.55+i*.2);
      ctx.scale(.49,.49);drawMantleWings(e,legendDirection(e));drawLegendProfile(e,legendDirection(e));ctx.restore();
    }
  }
  if(c.kind==="crescent"){
    if(t<0)for(const offset of [-1,0,1]){
      const a=c.aim+offset*Math.PI/6;
      pixelLine(e.x,e.y,e.x+Math.cos(a)*420,e.y+Math.sin(a)*420,"#fe5056a6",3);
    }
    for(const w of c.waves)drawSolarCrescent(w,e.enraged,t);
    for(const delay of [0,.3]){
      const f=(t-delay)/.22;
      if(f<0||f>=1)continue;
      ctx.save();ctx.translate(e.x,e.y);ctx.rotate(c.aim);
      ctx.globalAlpha=1-f;
      for(let i=-5;i<=5;i++){
        const a=i*.15,r=42+f*(80+18*Math.cos(i*4));
        pixelLine(r*Math.cos(a),r*Math.sin(a),(r+26)*Math.cos(a),(r+26)*Math.sin(a),i%2?"#ff391b":"#ffe154",4);
      }
      ctx.restore();
    }
  }
  if(c.kind==="spiral"){
    if(t<0){
      pixelRing(e.x,e.y,100,"#ff3838",3);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,b=a+Math.PI*.75;
        pixelLine(e.x+100*Math.cos(a),e.y+100*Math.sin(a),e.x+100*Math.cos(b),e.y+100*Math.sin(b),"#ffcb3895",2);
      }
    }else for(let i=0;i<8;i++){
      for(let j=11;j>=1;j--){
        const q=orbitSword(c,i,Math.max(0,t-j*.02));
        const next=orbitSword(c,i,Math.max(0,t-(j-1)*.02));
        pixelLine(q.x,q.y,next.x,next.y,j<5?"#ff382b99":"#dc14254d",15-j);
        if(j<6)pixelLine(q.x,q.y,next.x,next.y,"#ffda47",6-j);
      }
      const q=orbitSword(c,i,t);
      ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a);ctx.scale(2.15,2.15);
      ctx.translate(-20,0);legendBlade(e.enraged);ctx.restore();
    }
  }
  if(c.kind==="rift"){
    const p=leadHero(),span=Math.hypot(width,height)*1.6;
    ctx.fillStyle="rgba(10,4,25,"+(.09*Math.min(1,c.age*3,(c.action-t)*4))+")";
    ctx.fillRect(p.x-width/2,p.y-height/2,width,height);
    if(t>=.7){
      const u=(t-.7)/.34;
      ctx.save();ctx.globalAlpha=1-u;
      for(const q of c.cuts){
        ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.aim);
        for(let i=-6;i<=6;i++){
          const x=i*52+u*65,y=(i%2?1:-1)*(19+u*(48+Math.abs(i)*9));
          plot(x,y,24,5,"#fc3825");plot(x,y,14,2,"#fff079");
        }
        ctx.restore();
      }
      ctx.restore();
    }
    for(const q of c.cuts)cutLine({x:q.x-span*Math.cos(q.aim),y:q.y-span*Math.sin(q.aim),aim:q.aim,length:2*span},t>=.7,21);
  }
  if(c.kind==="finale"){
    if(t<0){
      for(let i=0;i<22;i++){
        const a=i*2.4,d=66+Math.sin(i+run.t*7)*10;
        const x=e.x+d*Math.cos(a),y=e.y+d*Math.sin(a);
        plot(x,y,12,24,"#560816c9");plot(x,y,5,19,"#ff2525");plot(x,y,2,12,"#ffdc32");
      }
    }else if(!c.drop && c.strike)cutLine(c.strike,c.strike.hit,34);
    else if(c.drop){
      const q=c.drop;
      if(!c.done){
        pixelRing(q.x,q.y,144,"#ff3f50",5);
        pixelRing(q.x,q.y,Math.max(4,144*(2.62-t)/.94),"#ffd74a",3);
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6+t*2;
          pixelLine(q.x+144*Math.cos(a),q.y+144*Math.sin(a),q.x+158*Math.cos(a),q.y+158*Math.sin(a),"#ffe277",4);
        }
      }else{
        const u=clamp((t-2.62)/.52,0,1);
        ctx.save();ctx.globalAlpha=(1-u)**2;
        for(let i=-5;i<=5;i++){
          const x=q.x+i*13;
          plot(x,q.y-110,11,220,i===0?"#fffbd2":"#ff3818");
          plot(x,q.y-110,4,220,"#ffdc30");
        }
        for(let i=0;i<34;i++){
          const a=i*2.4,r=35+u*(90+i%6*18);
          pixelLine(q.x+r*Math.cos(a),q.y+r*Math.sin(a),q.x+(r+32)*Math.cos(a),q.y+(r+32)*Math.sin(a),i%2?"#ff3a16":"#ffe762",5);
        }
        ctx.restore();
      }
      if(c.done){
        for(let j=0;j<180;j++){
          const a=j*Math.PI/90;
          if(safeArc(a,0))continue;
          const x=q.x+c.radius*Math.cos(a),y=q.y+c.radius*Math.sin(a);
          plot(x,y,24,24,"#ff432466");
          plot(x-14*Math.cos(a),y-14*Math.sin(a),8,8,"#ffcb22");
          plot(x,y,14,14,"#f0393f");plot(x,y,7,7,"#ffe72b");
        }
      }
    }
  }
}

function legendActive(){
  return run?.enemies.some(e=>(e.type.skill==="legend"||e.type.skill==="polar") && e.hp>0);
}
function beginDuel(e){
  const p=leadHero();
  run.enemies=[e];
  run.threats.length=run.waves.length=run.numbers.length=0;
  run.cue=null;
  run.noticeTime=0;
  ui.notice.hidden=true;
  run.duelIntro=2.4;
  e.x=p.x;
  e.y=p.y-Math.min(175,height*.24);
  e.fire=.65;
  playTone(74,.85,"sawtooth");
  playTone(148,1.3,"triangle");
}
function drawDuelIntro(camera){
  const t=2.4-run.duelIntro,k=Math.min(1,t*5,run.duelIntro*3);
  const x=width/2+run.enemies[0].x-camera.x,y=height/2+run.enemies[0].y-camera.y;
  ctx.save();
  ctx.globalAlpha=k;
  const shade=ctx.createRadialGradient(x,y,38,x,y,Math.max(width,height)*.65);
  shade.addColorStop(0,"#190b2000");shade.addColorStop(.45,"#21081936");shade.addColorStop(1,"#07041060");
  ctx.fillStyle=shade;ctx.fillRect(0,0,width,height);
  plot(width/2,0,width,height*.16,"#090712");plot(width/2,height,width,height*.16,"#090712");
  for(let i=0;i<60;i++){
    const a=i*Math.PI/30+t*.36,r=73+(i%5)*4+160*Math.max(0,1-t)**3;
    const d=r+(i%5===0?32:6);
    pixelLine(x+r*Math.cos(a),y+r*Math.sin(a),x+d*Math.cos(a),y+d*Math.sin(a),i%5?"#d44646":"#ffdd86",3);
  }
  const center=width/2,h=height*.68,w=Math.min(width-26,480)*Math.min(1,t*2);
  plot(center,h,w,80,"#140d19ee");
  for(const side of [-1,1])plot(center,h+side*40,w,3,"#ffc36c");
  ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.globalAlpha=k*Math.min(1,Math.max(0,t-.25)*4);
  ctx.font="bold 27px sans-serif";ctx.fillStyle="#ffe1a2";
  ctx.fillText(run.enemies[0].type.name,center,h-10,w);
  ctx.font="bold 14px sans-serif";ctx.fillStyle="#ff767b";
  ctx.fillText("一騎打ち　◆　再生阻害",center,h+19,w);
  ctx.restore();
}

// Draw in the wave's local frame. The gold edge follows the radius used by arcPoint.
const solarFrames=new Map();
function solarFrame(rage,frame){
  const key=frame+(rage?8:0);
  if(solarFrames.has(key))return solarFrames.get(key);
  const sheet=document.createElement("canvas");
  sheet.width=72;sheet.height=60;
  const g=sheet.getContext("2d");
  function band(x,y,w,color){
    g.fillStyle=color;g.fillRect(Math.round(x)+36,y+30,Math.max(1,Math.round(w)),1);
  }
  for(let y=-23;y<=23;y++){
    const f=1-Math.abs(y)/24,x=Math.sqrt(26*26-y*y);
    const flame=(Math.sin(y*2.3+frame*Math.PI/4)+1)*3;
    const tail=(8+flame+(y%4===0?10:0))*f;
    band(x-tail-9*f,y,tail+8*f,"#af09275c");
    band(x-tail*.65-6*f,y,tail*.65+6*f,rage?"#ff002eb0":"#ff381185");
    band(x-8*f,y,10*f+1,"#58091f");
    band(x-7*f,y,9*f,rage?"#ff0731":"#ec2611");
    band(x-4*f,y,5*f+1,"#ff8510");
    band(x-2*f,y,3*f+1,"#ffe42c");
    band(x,y,1+f,"#fffede");
    if(Math.abs(y)<20)band(x-10*f-3,y,1,"#ffbd24");
  }
  solarFrames.set(key,sheet);
  return sheet;
}
function drawSolarCrescent(w,rage,t){
  ctx.save();ctx.translate(w.x,w.y);ctx.rotate(w.aim);
  ctx.scale(99/78,99/78);ctx.imageSmoothingEnabled=false;
  const frame=Math.floor(t*16)%8;
  const sprite=solarFrame(rage,frame);
  for(const d of [48,24,0]){
    ctx.globalAlpha=d===0?1:d===24?.23:.1;
    ctx.drawImage(sprite,-108-d,-90,216,180);
  }
  ctx.globalAlpha=1;
  for(let i=0;i<20;i++){
    const f=(t*1.65+i*.618)%1,y=(i%2?1:-1)*(10+(i*19)%57+f*15);
    const x=54-98*f-Math.abs(y)*.36;
    plot(x,y,4+15*(1-f),i%3?2:3,i%3?"#ff5828":"#ffe45e");
  }
  const y=48*Math.sin(t*8),x=Math.sqrt(78*78-y*y);
  plot(x,y,27,3,"#fff680");plot(x,y,3,24,"#fff680");plot(x,y,8,8,"#fff");
  ctx.restore();
}

function drawCross(c,t){
  const {x,y}=c.center;
  ctx.save();
  const progress=clamp(1+t/c.wind,0,1);
  if(t<0){
    for(const q of c.cuts)cutLine(q,false,c.half);
    const r=32+(1-progress)*104;
    for(let i=0;i<16;i++){
      const a=c.aim+i*Math.PI/8+progress*Math.PI/2;
      const u=Math.cos(a),v=Math.sin(a);
      pixelLine(x+u*r,y+v*r,x+u*(r+12),y+v*(r+12),i%4?"#ef3934":"#ffde47",4);
    }
    for(const side of [-1,1]){
      const h=110*(1-progress)**2;
      plot(c.x+side*h,c.y,5,125,"#ff3a22");
      plot(c.x+side*h,c.y,2,92,"#fff398");
    }
  }else{
    const k=t/c.action;
    ctx.globalAlpha=1-k*k;
    for(const q of c.cuts)cutLine(q,true,c.half);
    ctx.translate(x,y);ctx.rotate(c.aim);
    for(let i=0;i<4;i++){
      ctx.rotate(Math.PI/2);
      const d=c.reach*(1-(1-k)**4);
      for(let j=0;j<9;j++){
        const size=(9-j)*3;
        plot(d-j*8,0,8,size*2,"#ff3016");
        plot(d-j*8,0,8,size,"#ffdf39");
      }
      for(let j=0;j<15;j++){
        const side=j%2?1:-1;
        const r=(j+1)*c.reach/16;
        plot(r,side*(c.half+k*(22+j%5*13)),14,4,j%3?"#ff431c":"#ffdb4c");
      }
      plot(0,0,112*(1-k),7,"#fff9b5");
    }
  }
  ctx.restore();
}
