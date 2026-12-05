"use strict";

const swordArts={
  flash:["瞬歩・一閃",.6,.5],
  crescent:["絶空・三連斬波",.5,1.85],
  spiral:["万剣・円舞陣",.8,2.35],
  rift:["次元断裂・八雲",1.2,1.04],
  finale:["奥義・無明神楽",1,3.04]
};
function castLegend(e,choice){
  const p=run.player,d=distance(p,e);
  const order=e.enraged?["finale","flash","crescent","spiral","rift"]:["flash","crescent","spiral","rift"];
  // Prioritize the appropriate range without suppressing the other arts.
  const pool=e.artPool ||= [];
  if(!pool.length)pool.push(...order);
  const prefer=d<105?"spiral":d>235?"crescent":"flash";
  const slot=e.enraged && pool[0]==="finale"?0:Math.max(0,pool.indexOf(prefer));
  const kind=choice||pool.splice(slot,1)[0];
  const [name,wind,action]=swordArts[kind];
  if(kind==="rift"){
    e.x=p.x;e.y=p.y-Math.min(150,height*.22);
  }
  e.cast={kind,age:0,wind,action,duration:wind+action+.8,x:e.x,y:e.y,
    aim:Math.atan2(p.y-e.y,p.x-e.x),length:distance(e,p)+116,ghosts:[],cuts:[],waves:[],count:0};
  e.phase++;
  announce(name,wind+.35);
}
function stalkLegend(e,p,dt){
  e.hit-=dt;
  const d=distance(e,p),step=Math.min(Math.max(0,d-102),dt*(e.enraged?94:68)*(e.slow>0 ? .55:1));
  e.slow=Math.max(0,(e.slow||0)-dt);
  e.x+=(p.x-e.x)*step/(d||1);e.y+=(p.y-e.y)*step/(d||1);
  e.fire-=dt;
  if(d<340 && e.fire<=0)castLegend(e);
  else if(d>340)tickBossBasic(e,p,dt);
}
function lineGap(p,c){
  const x=p.x-c.x,y=p.y-c.y,u=Math.cos(c.aim),v=Math.sin(c.aim);
  const along=clamp(x*u+y*v,0,c.length);
  return Math.hypot(x-u*along,y-v*along);
}
function orbitSword(c,i,t){
  const a=i*Math.PI/4+t*3.8,r=48+112*t;
  return {x:c.x+r*Math.cos(a),y:c.y+r*Math.sin(a),a};
}
function arcPoint(w,f){
  const a=w.aim+f*1.12;
  return {x:w.x+Math.cos(a)*57,y:w.y+Math.sin(a)*57};
}
function tickLegend(e,p,dt){
  const c=e.cast;
  c.age+=dt;e.hit-=dt;
  if(c.age>=c.duration){e.cast=null;e.fire=e.enraged ? .32:.52;return}
  if(c.kind==="break")return;
  const t=c.age-c.wind;
  if(t<0||t>=c.action)return;
  if(!c.began){c.began=true;playTone(340,.16,"triangle")}
  if(c.kind==="flash"){
    const f=Math.min(1,t/.15);
    while(c.ghosts.length<3 && f>=c.ghosts.length/3){
      const d=c.length*c.ghosts.length/3;
      c.ghosts.push({x:c.x+Math.cos(c.aim)*d,y:c.y+Math.sin(c.aim)*d});
    }
    e.x=c.x+Math.cos(c.aim)*c.length*f;e.y=c.y+Math.sin(c.aim)*c.length*f;
    if(t>=.26&&!c.done){
      c.done=true;
      if(lineGap(p,c)<27)hurt(26*e.tuning.damage);
      playTone(124,.2,"sawtooth");
    }
  }else if(c.kind==="crescent"){
    if(c.count<2&&t>=c.count*.3){
      for(const i of c.count?[-1,1]:[-2,0,2]){
        const aim=c.aim+i*Math.PI/12;
        c.waves.push({aim,x:e.x,y:e.y});
      }
      c.count++;
    }
    for(const w of c.waves){
      w.x+=Math.cos(w.aim)*dt*335;w.y+=Math.sin(w.aim)*dt*335;
      const f=clamp(Math.atan2(Math.sin(Math.atan2(p.y-w.y,p.x-w.x)-w.aim),Math.cos(Math.atan2(p.y-w.y,p.x-w.x)-w.aim))/1.12,-1,1);
      if(!w.hit && distance(p,arcPoint(w,f))<17)w.hit=hurt(16*e.tuning.damage);
    }
  }else if(c.kind==="spiral"){
    for(let i=0;i<8;i++){
      const q=orbitSword(c,i,t);
      if(lineGap(p,{x:q.x-23*Math.cos(q.a),y:q.y-23*Math.sin(q.a),aim:q.a,length:46})<17)hurt(17*e.tuning.damage);
    }
  }else if(c.kind==="rift"){
    if(!c.cuts.length){
      const a=Math.random()*Math.PI;
      for(let i=0;i<6;i++){
        const aim=a+(i+Math.random()*.45)*Math.PI/6;
        const offset=i===0?0:(Math.random()-.5)*180;
        c.cuts.push({x:p.x-Math.sin(aim)*offset,y:p.y+Math.cos(aim)*offset,aim});
      }
    }
    if(t>=.7&&!c.done){
      c.done=true;playTone(78,.32,"sawtooth");
      if(c.cuts.some(q=>Math.abs((p.x-q.x)*Math.sin(q.aim)-(p.y-q.y)*Math.cos(q.aim))<21))hurt(32*e.tuning.damage);
    }
  }else if(c.kind==="finale"){
    const index=Math.floor(t/.42);
    if(index<4){
      if(c.count===index){
        const a=[-Math.PI/2,0,Math.PI/2,Math.PI][index];
        e.x=p.x+108*Math.cos(a);e.y=p.y+108*Math.sin(a);
        c.strike={x:e.x,y:e.y,aim:a+Math.PI,length:176};
        c.count++;
      }
      if(t% .42>=.28&&!c.strike.hit){
        c.strike.hit=true;playTone(270,.1);
        if(lineGap(p,c.strike)<31)hurt(13*e.tuning.damage);
      }
    }else{
      if(!c.drop)c.drop={x:p.x,y:p.y};
      const f=clamp((t-2.10)/.26,0,1);
      e.x=c.drop.x;e.y=c.drop.y-166*(1-f*f);
      if(f===1&&!c.done){
        c.done=true;playTone(62,.42,"sawtooth");
        if(distance(p,c.drop)<99)c.slamHit=hurt(30*e.tuning.damage);
      }
      if(c.done){
        c.radius=88+Math.min(1,(t-2.36)/.65)*142;
        const a=Math.atan2(p.y-c.drop.y,p.x-c.drop.x);
        if(!c.slamHit && Math.abs(distance(p,c.drop)-c.radius)<17 && !safeArc(a,0))
          c.slamHit=hurt(19*e.tuning.damage);
      }
    }
  }
}
function cutLine(q,active,r){
  ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.aim);
  plot(q.length/2,0,q.length,r*2,active?"#ff403ba8":"#fb253436");
  if(active){
    plot(q.length/2,0,q.length,12,"#ffbe41");
    plot(q.length/2,0,q.length,5,"#fffde7");
  }else{
    for(const side of [-1,1])plot(q.length/2,side*r,q.length,2,"#ff5757");
    plot(q.length/2,0,q.length,2,"#ffa366");
  }
  ctx.restore();
}
function drawDuel(e,c){
  const t=c.age-c.wind;
  if(t>=c.action)return;
  if(c.kind==="flash"){
    cutLine(c,t>=.26,16);
    for(const [i,g] of c.ghosts.entries()){
      ctx.save();ctx.translate(g.x,g.y);ctx.globalAlpha=Math.max(0,.58-t)*(.55+i*.2);
      ctx.scale(.49,.49);drawMantleWings(e,legendDirection(e));drawLegendProfile(e,legendDirection(e));ctx.restore();
    }
  }
  if(c.kind==="crescent"){
    if(t<0)for(const offset of [-1,0,1]){
      const a=c.aim+offset*Math.PI/6;
      pixelLine(e.x,e.y,e.x+Math.cos(a)*280,e.y+Math.sin(a)*280,"#fe5056a6",3);
    }
    for(const w of c.waves){
      for(let i=-24;i<=24;i++){
        const f=i/24,q=arcPoint(w,f),size=2+14*(1-Math.abs(f));
        plot(q.x,q.y,size,size,e.enraged?"#fa3355":"#429bed");
        plot(q.x,q.y,size*.48,size*.48,"#fff5c6");
      }
    }
  }
  if(c.kind==="spiral"){
    if(t<0){
      pixelRing(e.x,e.y,100,"#ff3838",3);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,b=a+Math.PI*.75;
        pixelLine(e.x+100*Math.cos(a),e.y+100*Math.sin(a),e.x+100*Math.cos(b),e.y+100*Math.sin(b),"#ff604e95",2);
      }
    }else for(let i=0;i<8;i++){
      for(let j=5;j>=1;j--){
        const q=orbitSword(c,i,Math.max(0,t-j*.02));
        plot(q.x,q.y,8,8,"#90ccff77");
      }
      const q=orbitSword(c,i,t);
      ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a);ctx.scale(1.25,1.25);
      ctx.translate(-18,0);legendBlade(e.enraged);ctx.restore();
    }
  }
  if(c.kind==="rift"){
    const p=run.player,span=Math.hypot(width,height)*1.6;
    ctx.fillStyle="rgba(10,4,25,"+(.32*Math.min(1,c.age*3,(c.action-t)*4))+")";
    ctx.fillRect(p.x-width/2,p.y-height/2,width,height);
    for(const q of c.cuts)cutLine({x:q.x-span*Math.cos(q.aim),y:q.y-span*Math.sin(q.aim),aim:q.aim,length:2*span},t>=.7,10);
  }
  if(c.kind==="finale"){
    if(t<0){
      for(let i=0;i<22;i++){
        const a=i*2.4,d=66+Math.sin(i+run.t*7)*10;
        const x=e.x+d*Math.cos(a),y=e.y+d*Math.sin(a);
        plot(x,y,12,24,"#280c22c9");plot(x,y,5,19,"#e42042");
      }
    }else if(!c.drop && c.strike)cutLine(c.strike,c.strike.hit,20);
    else if(c.drop){
      const q=c.drop;
      if(!c.done)pixelRing(q.x,q.y,88,"#ff3f50",4);
      if(c.done){
        for(let j=0;j<180;j++){
          const a=j*Math.PI/90;
          if(safeArc(a,0))continue;
          const x=q.x+c.radius*Math.cos(a),y=q.y+c.radius*Math.sin(a);
          plot(x,y,14,14,"#f0393f");plot(x,y,7,7,"#ffe697");
        }
      }
    }
  }
}
