"use strict";
const mouths=[[55,99],[141,79],[147,170],[263,93],[273,178],[48,209]];
function tickVenom(p,dt){
  const source=run.enemies.find(e=>e.venomActive && e.hp>0 && e.enraged) || run.enemies.find(e=>e.venomActive && e.hp>0);
  p.venom=!!source;
  if(!source){p.venomTick=0;return}
  const period=source.enraged?1:2;
  p.venomTick=Math.min(period,p.venomTick||period)-dt;
  if(p.venomTick<=0){
    p.hp=Math.max(0,p.hp-p.maxHp*.025);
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
  e.reload=e.enraged?.075:.25;
  const x=e.x+(e.right?1:-1)*78,y=e.y+43;
  addShot(x,y,Math.atan2(p.y-y,p.x-x)+.095*Math.sin(run.t*17),345,10,"basic",7);
  run.threats.at(-1).tint="#ff8029";
}
function scatterBombs(e){
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5+run.t,r=155+(i%2)*45;
    e.bombs.push({x:e.x+r*Math.cos(a),y:e.y+r*Math.sin(a),sx:e.x,sy:e.y,t:-.55});
  }
}
function tickFront(e,p,dt){
  const tank=e.type.skill==="tank",rage=e.enraged;
  e.hit-=dt;e.slow=Math.max(0,(e.slow||0)-dt);
  const aim=Math.atan2(p.y-e.y,p.x-e.x),d=distance(e,p);
  e.right=p.x>e.x;
  e.bombs??=[];
  e.bombs=e.bombs.filter(b=>{
    b.t+=dt;
    if(b.t>.09 && b.t<.94){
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
  areaHurt(e.action?.kind==="spin" && e.action.t>.65?22:16,h=>distance(h,e)<e.type.size+8);
  if(!e.action){
    tickBossBasic(e,p,dt);
    if(d>(tank?245:155))frontMove(e,aim,dt*e.type.speed*(e.slow ? .5 : 1)*(d>450?3:1));
    e.fire-=dt*e.tuning.tempo;
    if(e.fire>0)return;
    const kind=tank?["salvo","bomb","track"][e.phase++%3]:!e.venomActive?"aura":e.phase++%2?"spin":"beam";
    const c=e.action={kind,t:0,aim,length:Math.min(750,d+135)};
    if(kind==="beam")c.rays=mouths.map(([u,v],i)=>{
      const x=e.x+(u-160)*.56,y=e.y+(v-160)*.56;
      return {x,y,aim:Math.atan2(p.y-y,p.x-x)+[0,-.28,.28,.55,-.55,.13][i],length:1150};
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
    case "beam":
      end=1.5;
      if(t>.95)areaHurt(19,h=>c.rays.some(r=>lineGap(h,r)<20));
      break;
    case "spin":
      end=1.25;
      if(t>.65){
        frontMove(e,c.aim,c.length*Math.min(dt,t-.65,end-t+dt)/.6);
        e.spin=(t-.65)*Math.PI*10;
        areaHurt(22,h=>distance(h,e)<93);
      }break;
    case "salvo":end=2.2;tankSalvo(e,p,dt);break;
    case "track":{
      end=rage?2.7:1.05;
      const segment=Math.floor(t/.9);
      if(c.segment!==segment){
        c.segment=segment;
        c.heading=aim+Math.PI+(segment%2?1.15:-1.15);
        if(rage)scatterBombs(e);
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
  if(t>=end){e.action=null;e.spin=0;e.fire=rage?.85:1.55}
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
    if(b.t<1){
      pixelRing(b.x,b.y,55,"#ff5433",3);
      pixelRing(b.x,b.y,55*(1-Math.max(0,b.t)),"#ffcd58",3);
      const f=Math.max(0,-b.t/.55),x=b.x+(b.sx-b.x)*f,y=b.y+(b.sy-b.y)*f-98*Math.sin(Math.PI*f);
      const sheets=paperSprites();
      if(b.t<0){
        ctx.save();ctx.translate(x,y);ctx.rotate(-f*6.28+.22*Math.sin(f*12));
        ctx.drawImage(sheets.whole,-20,-24,40,48);ctx.restore();
      }else{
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
  if(c?.kind==="spin"&&t<.65)frontLine({...c,x:e.x,y:e.y},false);
  if(c?.kind==="aura")pixelRing(e.x,e.y,800*t,"#bcff75",8);
  ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.spin||0);
  if(tank&&e.right)ctx.scale(-1,1);
  if(e.hit>0)ctx.globalAlpha=.8;
  const size=tank?160:179.2;
  ctx.drawImage(enemyArt[e.type.sprite].image,-size/2,-size/2,size,size);
  ctx.restore();
  if(c?.rays)for(const r of c.rays){
    frontLine(r,t>.95,"#9def41");plot(r.x,r.y,10,10,"#edff85");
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
      if(run.ex){
        for(let i=0;i<3;i++)run.waves.push({x:e.x,y:e.y,r:0,limit:250+i*75,delay:i*.54});
      }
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
