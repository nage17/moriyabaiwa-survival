"use strict";
const mouths=[[55,99],[141,79],[147,170],[263,93],[273,178],[48,209]];
function tickVenom(p,dt){
  const source=run.enemies.find(e=>e.venomActive && e.hp>0 && e.enraged) || run.enemies.find(e=>e.venomActive && e.hp>0);
  p.venom=!!source;
  if(!source){p.venomTick=0;return}
  const period=source.enraged?(run.ex?1.5:1):2;
  p.venomTick=Math.min(period,p.venomTick||period)-dt;
  if(p.venomTick<=0){
    statusLoss(p,p.maxHp*.025,"toxin");
    p.flash=.15;p.toxicHit=true;p.venomTick=period;
  }
}
function frontMove(e,a,d){
  e.x=fieldBound(e.x+Math.cos(a)*d,arena.x-20);
  e.y=fieldBound(e.y+Math.sin(a)*d,arena.y-20);
}
function tankSalvo(e,p,dt){
  e.reload=(e.reload||0)-dt;
  if(e.reload>0)return;
  e.reload=run.ex?.1:e.enraged?.075:.25;
  const x=e.x+(e.right?1:-1)*78,y=e.y+43;
  addShot(x,y,Math.atan2(p.y-y,p.x-x)+.095*Math.sin(run.t*17),345,10,"basic",7);
  run.threats.at(-1).tint="#ff8029";
  if(run.ex)run.threats.at(-1).piercing=true;
}
function scatterBombs(e){
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5+run.t,r=155+(i%2)*45;
    e.bombs.push({x:e.x+r*Math.cos(a),y:e.y+r*Math.sin(a),sx:e.x,sy:e.y,t:-.55,tear:run.ex});
  }
}
// EX beams. The three chasing rays all start on one side of the hero, and the way out on the other side stays free
// of the fixed rays. A chasing ray sweeps past the hero at less than half of the walking speed, however far off it is.
const rayPace=85,rayTurn=.72,rayLock=2.7;
function hydraRays(e,p){
  const d=Math.max(80,distance(e,p)),a=Math.atan2(p.y-e.y,p.x-e.x);
  const room=s=>{
    const x=p.x-s*Math.sin(a)*240,y=p.y+s*Math.cos(a)*240;
    return Math.hypot(fieldBound(x,arena.x)-p.x,fieldBound(y,arena.y)-p.y);
  };
  const gap=room(1)-room(-1),side=Math.abs(gap)>20?Math.sign(gap):Math.random()<.5?-1:1;
  const lead=clamp(70/d,.24,.6),wide=Math.min(.8,90/d);
  const free=Math.min(rayTurn,rayPace/d)*(rayLock-.95)+.35+wide,rest=2*Math.PI-free-lead-.6-wide;
  return mouths.map(([u,v],i)=>{
    const x=e.x+(u-160)*.56,y=e.y+(v-160)*.56,track=i%2===0,n=i>>1;
    const aim=track?Math.atan2(p.y-y,p.x-x)-side*(lead+n*.3):a+side*(free+(n+Math.random())*rest/3);
    return {x,y,track,aim,length:1150};
  });
}
// The EX rush warns a little longer and shows its whole width.
const windUp=()=>run.ex?.85:.65;
function hydraMove(e){
  if(!e.venomActive)return "aura";
  const cycle=run.ex?["beam","breath","spin"]:["beam","spin"];
  return cycle[e.phase++%cycle.length];
}
function tickFront(e,p,dt){
  const tank=e.type.skill==="tank",rage=e.enraged||(tank&&run.ex);
  const laser=tank&&run.ex&&e.enraged;
  e.hit-=dt;e.slow=Math.max(0,(e.slow||0)-dt);
  const aim=Math.atan2(p.y-e.y,p.x-e.x),d=distance(e,p);
  if(e.action?.kind!=="naga")e.right=p.x>e.x;
  e.bombs??=[];
  e.bombs=e.bombs.filter(b=>{
    b.t+=dt;
    if(b.tear && b.t>=0 && b.t<1.9){
      for(const piece of paperShards(b)){
        areaHurt(9,h=>distance(h,piece)<10+Math.min(piece.width,piece.height)/2);
      }
    }else if(b.t>.09 && b.t<.94){
      for(const side of [-1,1]){
        const piece=paperFlight(b,side);
        areaHurt(6,h=>distance(h,piece)<19);
      }
    }
    if(b.t>=1){
      if(!b.burst){b.burst=true;run.spells.push({x:b.x,y:b.y,radius:55,life:.32})}
      areaHurt(b.t<1.25?18:5,h=>distance(b,h)<(b.t<1.25?61:47));
    }
    return b.t<3.4;
  });
  areaHurt(e.action?.kind==="spin" && e.action.t>windUp()?22:16,h=>distance(h,e)<e.type.size+8);
  if(!e.action){
    tickBossBasic(e,p,dt);
    if(d>(tank?245:155))frontMove(e,aim,dt*e.type.speed*(e.slow ? .5 : 1)*(d>450?3:1));
    e.fire-=dt*e.tuning.tempo;
    if(e.fire>0)return;
    // The EX beams never overlap a floor pattern.
    if(run.ex&&!tank&&e.venomActive&&e.phase%3===0&&bossArts.active())return;
    const cycle=laser?["naga","bomb","track","salvo"]:["salvo","bomb","track"];
    if(laser&&!e.laserStarted){e.phase=0;e.laserStarted=true}
    const kind=tank?cycle[e.phase++%cycle.length]:hydraMove(e);
    const c=e.action={kind,t:0,aim,length:Math.min(750,d+135)};
    if(kind==="naga"){
      c.x=e.x+(e.right?-32:32);
      c.y=e.y-16;
      c.start=c.aim=wyrmAim(c,p);
      c.length=Math.max(950,Math.hypot(width,height));
      announce("なが砲",1);
    }
    if(kind==="beam")c.rays=run.ex?hydraRays(e,p):mouths.map(([u,v],i)=>{
      const x=e.x+(u-160)*.56,y=e.y+(v-160)*.56;
      const aim=Math.atan2(p.y-y,p.x-x);
      return {x,y,aim:aim+[0,-.28,.28,.55,-.55,.13][i],length:1150};
    });
    if(kind==="bomb")scatterBombs(e);
    playTone(190,.22);return;
  }
  const c=e.action,t=c.t+=dt;
  let end=1;
  switch(c.kind){
    case "aura":
      if(t>=.65&&!e.venomActive){
        e.venomActive=true;
        announce("毒覇気　ヒュドラを倒して猛毒を解除せよ");
      }break;
    case "breath":
      end=1.8;
      if((c.volley||0)<3 && t>=.3+(c.volley||0)*.55){
        const start=Math.random()*Math.PI*2;
        for(let i=0;i<7;i++){
          const angle=start+(i+Math.random()*.58)*Math.PI*2/7;
          const [u,v]=mouths[(i+(c.volley||0))%6];
          addShot(e.x+(u-160)*.56,e.y+(v-160)*.56,angle,234,13,"poison",11);
        }
        c.volley=(c.volley||0)+1;
        playTone(145,.16,"sawtooth");
      }
      break;
    case "beam":
      end=run.ex?3.15:1.5;
      if(t>.95&&t<rayLock)for(const ray of c.rays){
        if(!ray.track)continue;
        const delta=wyrmAim(ray,p)-ray.aim;
        const turn=dt*Math.min(rayTurn,rayPace/Math.max(60,distance(ray,p)));
        ray.aim+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-turn,turn);
      }
      if(t>.95)areaHurt(19,h=>c.rays.some(r=>lineGap(h,r)<20));
      break;
    case "spin":
      end=windUp()+.6;
      if(t>windUp()){
        frontMove(e,c.aim,c.length*Math.min(dt,t-windUp(),end-t+dt)/.6);
        e.spin=(t-windUp())*Math.PI*10;
        areaHurt(22,h=>distance(h,e)<93);
      }break;
    case "naga":
      end=run.ex?6.2:5.2;
      c.aim=c.start+2*Math.PI*clamp((t-1)/(end-1),0,1);
      if(t>=1)areaHurt(19,h=>lineGap(h,c)<21);
      break;
    case "salvo":end=2.2;tankSalvo(e,p,dt);break;
    case "track":{
      end=rage?2.7:1.05;
      const segment=Math.floor(t/.9);
      if(c.segment!==segment){
        c.segment=segment;
        c.heading=aim+Math.PI+(segment%2?1.15:-1.15);
        if(rage&&!(run.ex&&segment%2))scatterBombs(e);
      }
      if(d<410)frontMove(e,c.heading,dt*(rage?545:280));
      else {
        const orbit=aim+(segment%2?1:-1)*Math.PI/2;
        frontMove(e,orbit,dt*(rage?425:180));
      }
      if(rage)tankSalvo(e,p,dt);
      break;
    }
  }
  if(t>=end){e.action=null;e.spin=0;e.fire=rage?(run.ex?1.05:.85):1.55}
}
function frontLine(c,active,color){
  const x=c.x+c.length*Math.cos(c.aim),y=c.y+c.length*Math.sin(c.aim);
  pixelLine(c.x,c.y,x,y,active?"#5e217f":"#3c1328",active?26:5);
  pixelLine(c.x,c.y,x,y,active?color:"#ff6653",active?17:3);
  if(active)pixelLine(c.x,c.y,x,y,"#efffc6",6);
}
function drawFront(e){
  const c=e.action,t=c?.t,tank=e.type.skill==="tank";
  for(const b of e.bombs||[]){
    if(b.tear && b.t>=0 && b.t<1.9){
      const sheet=paperSprites().whole;
      for(const piece of paperShards(b)){
        ctx.save();ctx.translate(piece.x,piece.y);ctx.rotate(piece.angle);
        const w=piece.width,h=piece.height;
        ctx.fillStyle="#a1223d";ctx.fillRect(-w/2-2,-h/2-2,w+4,h+4);
        ctx.drawImage(sheet,piece.u,piece.v,w*4,h*4,-w/2,-h/2,w,h);
        ctx.restore();
      }
    }
    if(b.t<1){
      pixelRing(b.x,b.y,55,"#ff5433",3);
      pixelRing(b.x,b.y,55*(1-Math.max(0,b.t)),"#ffcd58",3);
      const f=Math.max(0,-b.t/.55),x=b.x+(b.sx-b.x)*f,y=b.y+(b.sy-b.y)*f-98*Math.sin(Math.PI*f);
      const sheets=paperSprites();
      if(b.t<0){
        ctx.save();ctx.translate(x,y);ctx.rotate(-f*6.28+.22*Math.sin(f*12));
        ctx.drawImage(sheets.whole,-20,-24,40,48);ctx.restore();
      }else if(!b.tear){
        for(const side of [-1,1]){
          const piece=paperFlight(b,side);
          ctx.save();ctx.translate(piece.x,piece.y);ctx.rotate(side*b.t*8);
          ctx.globalAlpha=Math.min(1,(1-b.t)*8);
          ctx.drawImage(side<0?sheets.left:sheets.right,-20-side*10,-24,40,48);
          ctx.restore();
        }
      }
    }else{
      pixelRing(b.x,b.y,38,"#eb431e",4);
      for(let i=-3;i<=3;i++){
        const h=22+13*Math.sin(14*run.t+i*2),x=b.x+i*10;
        plot(x,b.y-h/2,10,h,"#ff491bbb");plot(x,b.y-h/4,6,h/2,"#ffcf40");
      }
    }
  }
  if(c?.kind==="spin"&&t<windUp()){
    if(run.ex){
      ctx.save();ctx.translate(e.x,e.y);ctx.rotate(c.aim);
      plot(c.length/2,0,c.length,186,"#9def4122");
      for(const side of [-1,1])plot(c.length/2,side*93,c.length,3,"#c9ff7a");
      ctx.restore();
    }
    frontLine({...c,x:e.x,y:e.y},false);
  }
  if(c?.kind==="aura")pixelRing(e.x,e.y,800*t,"#bcff75",8);
  ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.spin||0);
  if(tank&&e.right)ctx.scale(-1,1);
  if(e.hit>0)ctx.globalAlpha=.8;
  const size=tank?160:179.2;
  ctx.drawImage(enemyArt[e.type.sprite].image,-size/2,-size/2,size,size);
  ctx.restore();
  if(c?.kind==="naga"){
    frontLine(c,t>=1,"#ffd233");
    pixelRing(c.x,c.y,t<1?24-14*t:14,"#ffbd24",3);
    plot(c.x,c.y,13,13,"#fffbea");
  }
  if(c?.rays)for(const r of c.rays){
    frontLine(r,t>.95,r.track?"#df52ff":"#9def41");plot(r.x,r.y,10,10,"#edff85");
  }
}

function startStoneMove(e,p){
  const aim=Math.atan2(p.y-e.y,p.x-e.x);
  e.trail=0;
  e.special={t:0,x:p.x,y:p.y,aim,length:Math.min(580,distance(e,p)+115)};
}
function stoneMove(e,dt){
  const c=e.special,t=c.t+=dt;
  e.roll+=dt*14;
  if(e.brother){
    if(t>=1){
      e.x=c.x;e.y=c.y;
      areaHurt(24,h=>distance(h,e)<121);
      run.spells.push({x:e.x,y:e.y,radius:112,life:.32});
      if(run.ex)scatterBossShots(e);
      for(let i=0;i<8;i++)leaveOre(e.group,e.x+85*Math.cos(i*Math.PI/4),e.y+85*Math.sin(i*Math.PI/4));
    }
  }else if(t>.6){
    frontMove(e,c.aim,c.length*Math.min(dt,t-.6,1-t+dt)/.4);
    areaHurt(21,h=>distance(h,e)<58);
    if((e.trail+=dt)>.09){leaveOre(e.group,e.x,e.y);e.trail=0}
  }
  if(t>=1){e.special=null;e.turn=0;e.trail=0}
}
function drawStoneMove(e){
  const c=e.special;
  if(!e.brother){
    if(c.t<.6)frontLine({...c,x:e.x,y:e.y},false);
    return;
  }
  pixelRing(c.x,c.y,112,"#ff513f",4);
  pixelRing(c.x,c.y,112*(1-c.t),"#ffe978",3);
}

// The same path drives the paper fragments and their hit tests on both clients.
function* paperShards(b){
  const count=2**Math.min(4,1+Math.floor(b.t/.38));
  const cols=count<=4?2:4, rows=count/cols;
  const width=40/cols,height=48/rows;
  const base=Math.atan2(b.y-b.sy,b.x-b.sx);
  for(let i=0;i<count;i++){
    let x=b.x,y=b.y,angle=base;
    for(let level=0;level<Math.log2(count);level++){
      const side=(i>>level)&1?1:-1;
      angle+=side*(.73+level*.22);
      const travel=Math.min(level===3?.76:.38,b.t-level*.38)*255;
      x+=Math.cos(angle)*travel;
      y+=Math.sin(angle)*travel;
    }
    const col=(i&1)+((i&4)>>1),row=((i&2)>>1)+((i&8)>>2);
    yield {x,y:y-54*Math.sin(Math.PI*b.t/1.9),angle:angle+b.t*5,
      u:col*width*4,v:row*height*4,width,height};
  }
}
function paperFlight(b,side){
  const angle=Math.atan2(b.y-b.sy,b.x-b.sx)+side*.73;
  const reach=172*b.t;
  return {x:b.x+side*10+Math.cos(angle)*reach,
          y:b.y+Math.sin(angle)*reach-54*Math.sin(Math.PI*b.t)};
}
function paperSprites(){
  const art=enemyArt.paper;
  if(art.sheets)return art.sheets;
  const sheets={};
  for(const key of ["whole","left","right"]){
    const tile=document.createElement("canvas");
    tile.width=160;tile.height=192;
    const pen=tile.getContext("2d");
    if(key!=="whole"){
      const edge=key==="left"?0:160;
      pen.beginPath();pen.moveTo(edge,0);
      [80,72,86,78,87,70,84,74,80].forEach((x,i)=>pen.lineTo(x,i*24));
      pen.lineTo(edge,192);pen.closePath();pen.clip();
    }
    pen.imageSmoothingQuality="high";
    pen.drawImage(art.image,...art.crop,0,0,160,192);
    sheets[key]=tile;
  }
  return art.sheets=sheets;
}
