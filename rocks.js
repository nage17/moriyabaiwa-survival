"use strict";

const oreColors=["#84eaff","#42ee96","#ff526a","#ce89ff","#ffc54c"];
function spawnTwins(first,angle,radius){
  const p=leadHero();
  const group={max:first.maxHp*2,ores:[],falls:[],warning:0,serial:0};
  const second={...first,tuning:{...first.tuning},x:p.x-Math.cos(angle)*radius,y:p.y-Math.sin(angle)*radius};
  run.enemies.push(second);
  for(const [i,e] of [first,second].entries()){
    Object.assign(e,{group,brother:i,roll:0,trail:0,turn:0,phase:i,fire:1+i*1.15,basicTimer:1.6+i});
  }
}
function leaveOre(g,x,y){
  g.ores.push({x,y,color:oreColors[g.serial++%oreColors.length]});
}
function tickRock(e,p,dt){
  const g=e.group;
  e.hit-=dt;
  e.slow=Math.max(0,(e.slow||0)-dt);
  if(e.special)return stoneMove(e,dt);
  e.turn-=dt;
  if(e.turn<=0){
    const a=Math.atan2(p.y-e.y,p.x-e.x)+(Math.random()-.5)*.52;
    e.dx=Math.cos(a);e.dy=Math.sin(a);
    e.turn=1.1+Math.random()*.65;
  }
  const step=dt*(e.enraged?286:228)*(e.slow ? .62:1);
  const w=Math.max(95,width/2-45),h=Math.max(95,height/2-45);
  e.x+=e.dx*step;e.y+=e.dy*step;
  if(Math.abs(e.x-p.x)>w){e.dx=-Math.sign(e.x-p.x)*Math.abs(e.dx);e.x=clamp(e.x,p.x-w,p.x+w)}
  if(Math.abs(e.y-p.y)>h){e.dy=-Math.sign(e.y-p.y)*Math.abs(e.dy);e.y=clamp(e.y,p.y-h,p.y+h)}
  e.roll+=step/47*(e.dx<0?-1:1);
  e.trail+=step;
  if(e.trail>=94){leaveOre(g,e.x,e.y);e.trail=0}
  areaHurt(14*e.tuning.damage,h=>distance(h,e)<e.type.size+10);
  tickBossBasic(e,p,dt);
  e.fire-=dt*e.tuning.tempo;
  if(e.fire>0)return;
  const phase=e.phase++%4;
  e.fire=e.enraged?2.65:3.35;
  if(phase===0){
    if(run.ex){
      for(let i=0;i<25;i++){
        g.falls.push({x:p.x+(Math.random()-.5)*width*.92,y:p.y+(Math.random()-.5)*height*.92,
          time:.85+Math.random()*1.1,color:oreColors[i%oreColors.length]});
      }
      return;
    }
    for(let i=0;i<5;i++){
      const a=i*Math.PI/2+e.roll,d=i?85:0;
      g.falls.push({x:p.x+d*Math.cos(a),y:p.y+d*Math.sin(a),time:.85+i*.1,color:oreColors[i]});
    }
  }else if(phase===1){
    const a=Math.atan2(p.y-e.y,p.x-e.x);
    for(const offset of run.ex?[-.38,0,.38]:[0]){
      addShot(e.x,e.y,a+offset,275,16*e.tuning.damage,"ore",15);
      const flight=Math.max(.18,distance(p,e)/275);
      Object.assign(run.threats.at(-1),{group:g,life:run.ex?clamp(flight,.45,1.42):flight});
    }
  }else if(phase===3){
    announce(e.brother?"鉱石泉　上空落下":"鉱石吉永　突進",.85);
    startStoneMove(e,p);
  }else if(!g.warning){
    if(run.ex){
      for(const ore of g.ores)ore.fuse=.85+Math.random()*1.8;
    }else g.warning=1.25;
    announce("鉱石爆発　赤い範囲から離れろ",1.1);
  }
}
function burstOre(shot,p){
  run.spells.push({x:shot.x,y:shot.y,radius:67,life:.32});
  areaHurt(shot.damage,h=>distance(h,shot)<75);
  for(let i=0;i<7;i++){
    const a=i*Math.PI*2/7,d=55+i%3*22;
    leaveOre(shot.group,shot.x+Math.cos(a)*d,shot.y+Math.sin(a)*d);
  }
}
function rockGroups(){
  return new Set(run.enemies.filter(e=>e.group&&e.hp>0).map(e=>e.group));
}
function tickOre(p,dt){
  for(const g of rockGroups()){
    g.falls=g.falls.filter(m=>{
      m.time-=dt;
      if(m.time>0)return true;
      leaveOre(g,m.x,m.y);
      areaHurt(16,h=>distance(h,m)<37);
      return false;
    });
    if(run.ex){
      g.ores=g.ores.filter(ore=>{
        if(ore.fuse==null || (ore.fuse-=dt)>0)return true;
        areaHurt(20,h=>distance(h,ore)<52);
        run.spells.push({x:ore.x,y:ore.y,radius:52,life:.32});
        return false;
      });
    }
    if(g.warning>0){
      g.warning=Math.max(0,g.warning-dt);
      if(!g.warning){
        for(const m of g.ores){
          areaHurt(20,h=>distance(h,m)<52);
          if(Math.abs(m.x-p.x)<width/2+50&&Math.abs(m.y-p.y)<height/2+50)
            run.spells.push({x:m.x,y:m.y,radius:44,life:.32});
        }
        g.ores=[];
        playTone(85,.36,"sawtooth");
      }
    }
  }
}
function drawOre(x,y,color,k){
  for(let j=-3;j<=3;j++){
    const w=(j<0?4+j*.55:4-j)*k;
    plot(x,y+j*k,w*2+2,k+2,"#191729");
    plot(x,y+j*k,w*2,k,color);
    plot(x+w*.5,y+j*k,w*.65,k,"#271e505e");
  }
  plot(x-k,y-k,3*k,k,"#fffde0");plot(x-k,y-k,k,3*k,"#fffde0");
}
function drawOreField(){
  for(const g of rockGroups()){
    for(const m of g.ores){
      if(!run.partner && (Math.abs(m.x-run.player.x)>width/2+50||Math.abs(m.y-run.player.y)>height/2+50))continue;
      if(m.fuse>0){
        pixelRing(m.x,m.y,52,"#fa4242",2);
        pixelRing(m.x,m.y,52*Math.min(1,m.fuse),"#ffcb51",2);
      }
      if(g.warning){
        pixelRing(m.x,m.y,44,"#ff483d",3);
        pixelRing(m.x,m.y,34*g.warning,"#ffba51",2);
      }
      drawOre(m.x,m.y,m.color,2);
    }
    for(const m of g.falls){
      pixelRing(m.x,m.y,29,m.color,3);
      plot(m.x,m.y,16,3,"#fff1bf");plot(m.x,m.y,3,16,"#fff1bf");
      drawOre(m.x,m.y-230*m.time*m.time,m.color,5);
    }
  }
}
function drawRock(e){
  if(e.special)drawStoneMove(e);
  ctx.save();
  if(e.special&&e.brother)ctx.translate(e.special.x,e.special.y-480*(1-e.special.t**3));
  else ctx.translate(e.x,e.y);
  ctx.rotate(e.roll);
  const img=enemyArt["rock"+e.brother+(run.ex?"Ex":"")].image;
  ctx.globalAlpha=e.hit>0?.68:1;
  ctx.drawImage(img,-53,-58,106,116);
  ctx.restore();
}
