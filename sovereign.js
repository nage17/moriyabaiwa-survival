"use strict";

function castSovereign(e){
  const p=run.player,stage=e.phase++%3;
  e.cast={stage,age:0,count:0,aim:Math.atan2(p.y-e.y,p.x-e.x),
    fury:e.hp<=e.maxHp*.5,marks:[],duration:[2.15,3.45,2.1][stage]};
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
      if(distance(m,p)<m.r+8)hurt(21*e.tuning.damage);
      return false;
    });
  }else{
    const active=c.age>=1.05;
    const angle=c.aim+Math.max(0,c.age-1.05)*(c.fury?1.12:.68);
    c.rays=Array.from({length:c.fury?7:5},(_,i)=>angle+i*2*Math.PI/(c.fury?7:5));
    if(active)for(const a of c.rays){
      const dx=p.x-e.x,dy=p.y-e.y,u=Math.cos(a),v=Math.sin(a);
      if(dx*u+dy*v>0 && Math.abs(dx*v-dy*u)<23)hurt(19*e.tuning.damage);
    }
  }
  if(c.age>=c.duration){e.cast=null;e.fire=c.fury ? .88:1.35}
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
  ctx.restore();
}
