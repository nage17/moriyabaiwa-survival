"use strict";

function indicaBounds(){
  const w=width/2-42,h=height/2-36;
  const top=Math.min(height*.32,width<650?156:112);
  return {w,h,top:top-height/2};
}

function indicaAttack(e){
  const p=run.player;
  e.phase++;
  const phase=(e.phase-1)%3;
  const base={age:0,x:e.x,y:e.y,tx:p.x,ty:p.y};
  if(phase===0){
    e.cast={...base,kind:"return",duration:1.72};
  }else if(phase===1){
    const corner=e.phase%6===5;
    const {w,h,top}=indicaBounds();
    const a=Math.atan2(-top,w), b=Math.atan2(h,w);
    e.cast={...base,kind:"laser",duration:1.63,angles:corner?[a,-a,b,-b]:[0,Math.PI/2],
      radius:Math.min(34,Math.max(19,Math.min(width,height)*.049))};
  }else{
    e.cast={...base,kind:"spit",duration:1.08,fired:0};
  }
}

function tickIndica(e,p,dt){
  const c=e.cast;
  c.age=Math.min(c.duration,c.age+dt);
  e.hit-=dt;
  if(c.kind==="return"){
    const t=clamp((c.age-.48)/1.24,0,1);
    const f=Math.sin(t*Math.PI);
    const dx=c.tx-c.x,dy=c.ty-c.y;
    const curve=.22*Math.sin(t*2*Math.PI);
    e.x=c.x+dx*f-dy*curve;
    e.y=c.y+dy*f+dx*curve;
    if(t>0 && distance(e,p)<48)hurt(19*e.tuning.damage);
    if(t===1){e.x=c.x;e.y=c.y}
  }else if(c.kind==="laser"){
    if(c.age>=1.08 && !c.hit){
      for(const a of c.angles){
        const gap=Math.abs((p.x-c.tx)*Math.sin(a)-(p.y-c.ty)*Math.cos(a));
        if(gap<c.radius+8 && hurt(23*e.tuning.damage)){c.hit=true;break}
      }
    }
  }else if(c.fired<3 && c.age>=.34+c.fired*.27){
    const aim=Math.atan2(p.y-e.y-22,p.x-e.x);
    addShot(e.x,e.y+22,aim,285,12*e.tuning.damage,"spit",10);
    c.fired++;
  }
  if(c.age>=c.duration){
    e.cast=null;
    e.fire=1.35;
  }
}

function drawIndica(e){
  const c=e.cast;
  ctx.save();
  ctx.translate(Math.round(e.x),Math.round(e.y));
  if(c?.kind==="return"){
    if(c.age<.48){
      ctx.setLineDash([6,7]);ctx.strokeStyle="#ffbe61";ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(c.tx-e.x,c.ty-e.y);ctx.stroke();
      pixelRing(c.tx-e.x,c.ty-e.y,15,"#ffae54",3);
    }else{
      ctx.rotate((c.age-.48)/1.24*Math.PI*8);
      for(const side of [-1,1])for(let j=0;j<6;j++)
        plot(side*42*Math.sin(j*.22),side*42*Math.cos(j*.22),6-j,6-j,"#ffba51");
    }
  }
  ctx.globalAlpha=e.hit>0?.69:1;
  ctx.drawImage(enemyArt.indica.image,-29,-69,58,138);
  if(c?.kind==="spit")plot(0,22,14,8,"#b6ffd6");
  ctx.restore();
}

// The beams stay in world space while their emitters follow the viewport border.
function drawIndicaBeams(c,p){
  const active=c.age>=1.08;
  const {w,h,top}=indicaBounds();
  const span=Math.hypot(width,height)+distance({x:c.tx,y:c.ty},p);
  ctx.save();
  ctx.translate(c.tx,c.ty);
  for(const [index,a] of c.angles.entries()){
    const u=Math.cos(a),v=Math.sin(a);
    ctx.save();ctx.rotate(a);
    const r=c.radius;
    if(active){
      for(const [size,color] of [[r+5,"#6134fd8c"],[r,"#338afa"],[r*.76,"#58edff"],[r*.48,"#f5ffff"]]){
        ctx.fillStyle=color;ctx.fillRect(-span,-size,span*2,2*size);
      }
      for(let x=-span+(c.age*580)%46;x<span;x+=46)
        for(const side of [-1,1])plot(x,side*r*.8,23,3,"#c1ffff");
    }else{
      ctx.fillStyle="#ff524526";ctx.fillRect(-span,-r,2*span,2*r);
      for(const side of [-1,1])plot(0,side*r,span*2,2,"#ff8278");
      for(let x=-span+(c.age*90)%24;x<span;x+=24)plot(x,0,13,3,"#ffce60");
    }
    ctx.restore();
    let lo=-Infinity,hi=Infinity;
    for(const [d,q,min,max] of [[u,p.x-c.tx,-w,w],[v,p.y-c.ty,top,h]]){
      if(Math.abs(d)<.0001){if(-q<min||-q>max)hi=-Infinity;continue}
      const m=(q+min)/d,n=(q+max)/d;
      lo=Math.max(lo,Math.min(m,n));hi=Math.min(hi,Math.max(m,n));
    }
    if(lo>hi)continue;
    const ends=c.angles.length===4 ? [[lo],[hi],[hi],[lo]][index] : [lo,hi];
    for(const t of ends){
      ctx.save();ctx.translate(t*u,t*v);
      ctx.rotate(a+(t===lo?-1:1)*Math.PI/2);
      const size=active?86:66+14*c.age;
      ctx.drawImage(enemyArt.indicaWide.image,-size/2,-size*.295,size,size*.59);
      plot(0,size*.16,active?18:8+c.age*6,6,active?"#eaffff":"#ff9950");
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawSpit(s){
  ctx.save();ctx.translate(s.x,s.y);ctx.rotate(Math.atan2(s.vy,s.vx));
  for(let i=1;i<=4;i++)plot(-i*7,Math.sin(i*4+s.life*14)*4,9-i*2,9-i*2,"#96eed9");
  plot(0,0,22,14,"#166c83");plot(1,0,16,20,"#166c83");
  plot(0,0,18,12,"#71ebdc");plot(1,0,12,16,"#71ebdc");plot(4,-4,7,5,"#fff");
  ctx.restore();
}
