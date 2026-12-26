"use strict";

function castSovereign(e){
  const p=leadHero(),stage=e.over?overlord.order(e):[0,3,1,4,2][e.phase++%5];
  if(stage>4)return overlord.begin(e,stage);
  e.cast={stage,age:0,count:0,aim:Math.atan2(p.y-e.y,p.x-e.x),
    fury:e.hp<=e.maxHp*.5,marks:[],duration:[2.15,3.45,2.1,1.55,3.6][stage]};
  if(stage===3)prepareRush(e,p);
  if(stage===4){
    const c=e.cast;
    c.pulses=Array.from({length:c.fury?3:2},(_,i)=>({
      delay:.64+i*.76,gap:c.aim+(i%2?-.52:.52),r:0,hit:false
    }));
    c.duration=c.pulses.at(-1).delay+1.65;
  }
}

function tickSovereign(e,p,dt){
  const c=e.cast;
  c.age+=dt;e.hit-=dt;
  if(c.stage===0){
    const waves=c.fury?6:4;
    if(c.count<waves && c.age>=.42+c.count*(c.fury ? .28:.4)){
      for(let i=0;i<14;i++){
        const a=c.aim+i*Math.PI/7+c.count*.16;
        addShot(e.x,e.y,a,c.fury?195:160,12*e.tuning.damage,"basic",6);
        run.threats.at(-1).tint=i%2?"#ff3f4c":"#ffce48";
      }
      c.count++;
    }
  }else if(c.stage===1){
    if(c.count<(c.fury?7:5) && c.age>=c.count*(c.fury ? .41:.56)){
      c.marks.push({x:p.x,y:p.y,time:c.age,r:c.fury?76:62});
      c.count++;
    }
    c.marks=c.marks.filter(m=>{
      if(c.age-m.time<.82)return true;
      run.spells.push({x:m.x,y:m.y,radius:m.r,life:.32});
      areaHurt(21*e.tuning.damage,h=>distance(m,h)<m.r+8);
      return false;
    });
  }else if(c.stage===3){
    const t=clamp((c.age-.82)/.48,0,1);
    e.x=c.x+Math.cos(c.aim)*c.length*t;
    e.y=c.y+Math.sin(c.aim)*c.length*t;
    if(t>0 && t<1 && !c.hit)c.hit=areaHurt(24*e.tuning.damage,h=>distance(e,h)<83);
    if(t===1&&!c.landed){
      c.landed=true;playTone(91,.24,"sawtooth");
      run.spells.push({x:e.x,y:e.y,radius:94,life:.32});
      if(c.fury && !c.count){c.count++;c.age=0;prepareRush(e,p)}
    }
  }else if(c.stage===4){
    for(const wave of c.pulses){
      if(c.age<wave.delay)continue;
      if(!wave.r)playTone(114,.24);
      wave.r=90+(c.age-wave.delay)*250;
      if(!wave.hit)wave.hit=areaHurt(17*e.tuning.damage,h=>Math.abs(distance(e,h)-wave.r)<17 && !safeArc(Math.atan2(h.y-e.y,h.x-e.x),wave.gap));
    }
  }else{
    const active=c.age>=1.05;
    const angle=c.aim+Math.max(0,c.age-1.05)*(c.fury?1.12:.68);
    c.rays=Array.from({length:c.fury?7:5},(_,i)=>angle+i*2*Math.PI/(c.fury?7:5));
    if(active)for(const a of c.rays){
      areaHurt(19*e.tuning.damage,h=>{
        const dx=h.x-e.x,dy=h.y-e.y,u=Math.cos(a),v=Math.sin(a);
        return dx*u+dy*v>0 && Math.abs(dx*v-dy*u)<23;
      });
    }
  }
  if(c.age>=c.duration){e.cast=null;e.fire=c.fury ? .88:1.35}
}

function prepareRush(e,p){
  const c=e.cast;
  c.x=e.x;c.y=e.y;c.hit=false;c.landed=false;
  c.aim=Math.atan2(p.y-e.y,p.x-e.x);
  c.length=clamp(distance(e,p)+145,310,650);
}

// Two opposite gaps remain clear throughout each pulse.
function safeArc(a,gap){return Math.abs(Math.sin(a-gap))<.36}

function drawRoyalMoves(c){
  if(c?.stage===3){
    ctx.save();ctx.rotate(c.aim);
    if(c.age<.82){
      plot(c.length/2,0,c.length,144,"#e833302a");
      for(const side of [-1,1]){
        plot(c.length/2,side*72,c.length,3,"#ff7050");
        for(let x=80+(c.age*130)%54;x<c.length;x+=54)
          pixelLine(x-20,side*17,x,0,"#ffcf64",5);
      }
    }else if(!c.landed){
      for(let i=-3;i<=3;i++)plot(-116,i*19,125-15*Math.abs(i),6,i%2?"#ff6232":"#ffda71");
    }
    ctx.restore();
  }
  if(c?.stage===4)for(const w of c.pulses){
    if(c.age<w.delay-.5 || w.r>500)continue;
    const r=w.r||106,warning=!w.r;
    const steps=Math.ceil(r*1.2);
    for(let i=0;i<steps;i++){
      const a=i*Math.PI*2/steps;
      if(safeArc(a,w.gap))continue;
      const x=Math.cos(a)*r,y=Math.sin(a)*r;
      plot(x,y,warning?6:12,warning?6:12,warning?"#ff9450":"#d82c32");
      if(!warning)plot(x,y,6,6,"#ffdf72");
    }
  }
}

function drawSovereign(e){
  const c=e.cast,red=e.enraged?"#ff364b":"#de4540";
  if(c?.stage===1)for(const m of c.marks){
    const t=(c.age-m.time)/.82;
    pixelRing(m.x,m.y,m.r,red,4);
    pixelRing(m.x,m.y,m.r*(1-t),"#ffcd5a",3);
    plot(m.x,m.y,18,4,red);plot(m.x,m.y,4,18,red);
  }
  ctx.save();ctx.translate(Math.round(e.x),Math.round(e.y));
  drawRoyalMoves(c);
  if(c?.stage===2)for(const a of c.rays||[]){
    ctx.save();ctx.rotate(a);
    const span=Math.hypot(width,height)+500;
    if(c.age<1.05){
      plot(span/2,0,span,29,"#ff303635");
      for(let x=0;x<span;x+=24)plot(x,0,14,3,"#ffc063");
    }else{
      plot(span/2,0,span,34,"#eb243d99");
      plot(span/2,0,span,25,"#ff7638");
      plot(span/2,0,span,12,"#fff5ac");
    }
    ctx.restore();
  }
  if(e.over){ctx.save();overlord.emperor(e);ctx.restore();ctx.restore();return overlord.dizzy(e,150)}
  drawEmperor(e);
  ctx.restore();
}

// The emperor himself, with the origin on his body. EX mode draws this same look.
function drawEmperor(e){
  const red=e.enraged?"#ff364b":"#de4540";
  for(let j=0;j<10;j++){
    const a=j*Math.PI/5+run.t*.26;
    const b=a+Math.PI*.8;
    pixelLine(Math.cos(a)*108,Math.sin(a)*108,Math.cos(b)*108,Math.sin(b)*108,"#cc393a",5);
    const x=Math.cos(a)*114,y=Math.sin(a)*114;
    plot(x,y,13,13,"#7e1e32");plot(x,y,7,7,"#ffc952");
  }
  ctx.translate(0,4*Math.sin(run.t*2));
  if(run.player.x>e.x)ctx.scale(-1,1);
  ctx.globalAlpha=e.hit>0 ? .76:1;
  ctx.drawImage(enemyArt.sovereign.image,-85,-104,170,201);
  ctx.globalAlpha=1;
  // Stepped crown and ruby crest.
  plot(0,-100,154,15,"#571830");plot(0,-104,152,7,"#ffca4c");
  for(let i=-2;i<=2;i++){
    const h=i===0?30:20;
    for(let j=0;j<h;j+=4)plot(i*32,-107-j,28-j*.8,4,j<8?"#c67c31":"#ffdd79");
  }
  plot(0,-112,17,17,"#722632");plot(0,-112,11,11,red);plot(-2,-114,4,4,"#fff8b0");
}
