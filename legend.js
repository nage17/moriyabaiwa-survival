"use strict";

function unmaskLegend(e){
  if(e.enraged||e.hp>e.maxHp/2)return;
  e.enraged=true;
  e.phase=0;
  e.cast={kind:"break",age:0,duration:1.55};
  e.hp=Math.max(1,e.hp);
  bossCue(e,"rage");
  playTone(64,.8,"sawtooth");
}
function castLegend(e){
  const p=run.player,up=e.enraged;
  const kind=(up?["eclipse","cross","rush","stars"]:["cross","stars","rush"])[e.phase++%(up?4:3)];
  e.cast={kind,age:0,count:0,up,x:e.x,y:e.y,tx:p.x,ty:p.y,
    aim:Math.atan2(p.y-e.y,p.x-e.x),duration:{cross:2.6,stars:2.15,rush:up?2.9:1.5,eclipse:3.45}[kind]};
}
function legendFan(e,a,n,speed){
  for(let i=0;i<n;i++){
    addShot(e.x,e.y,a+i*2*Math.PI/n,speed,13*e.tuning.damage,"basic",6);
    run.threats.at(-1).tint=i%2?"#ffd969":"#ff3753";
  }
}
function tickLegend(e,p,dt){
  const c=e.cast;
  c.age+=dt;e.hit-=dt;
  if(c.kind==="stars" && c.count<(c.up?7:5) && c.age>.27+c.count*(c.up ? .25 :.37)){
    legendFan(e,c.aim+c.count*.23,c.up?16:12,172+c.count*9);
    c.count++;
  }
  if(c.kind==="cross"){
    const step=Math.floor(c.age/.86);
    if(step<3 && c.age% .86>.61 && c.count===step){
      const a=c.aim+step*.63,dx=p.x-c.tx,dy=p.y-c.ty;
      if(Math.min(Math.abs(dx*Math.cos(a)+dy*Math.sin(a)),Math.abs(dx*Math.sin(a)-dy*Math.cos(a)))<(c.up?34:26))
        hurt(23*e.tuning.damage);
      if(c.up)legendFan(e,a,7,150);
      c.count++;
      playTone(98,.18);
    }
  }
  if(c.kind==="rush"){
    if(c.up && c.age>=1.45 && !c.count){
      c.count=1;c.x=e.x;c.y=e.y;c.aim=Math.atan2(p.y-e.y,p.x-e.x);c.hit=false;c.length=null;
    }
    const t=clamp((c.age-c.count*1.45-.8)/.45,0,1);
    c.length??=clamp(distance(p,e)+160,320,620);
    e.x=c.x+Math.cos(c.aim)*c.length*t;e.y=c.y+Math.sin(c.aim)*c.length*t;
    if(t>0&&t<1&&!c.hit&&distance(e,p)<88)c.hit=hurt(24*e.tuning.damage);
  }
  if(c.kind==="eclipse"){
    for(let i=0;i<3;i++){
      const age=c.age-.72-i*.67,r=age*255;
      if(age<0||r>500)continue;
      const a=Math.atan2(p.y-e.y,p.x-e.x);
      if(Math.abs(distance(e,p)-r)<16 && !safeArc(a,c.aim+.52*(i%2?1:-1)))hurt(19*e.tuning.damage);
      if(c.count===i){legendFan(e,c.aim+i*.22,9,135);c.count++}
    }
  }
  if(c.age>=c.duration){e.cast=null;e.fire=e.enraged ? .65 :1.12}
}

// One half of the stepped iron visor, mirrored at the central ridge.
function ironVisor(side,t){
  ctx.save();ctx.scale(side,1);ctx.translate(t*146,100*t*t-46*t);ctx.rotate(t*1.4);
  ctx.globalAlpha=1-t;
  const row=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
  for(let i=0;i<42;i++){
    const y=i*4-84;
    const w=i<7?36+i*6:i<25?78-Math.floor((i-7)/6)*4:70-Math.floor((i-25)*3.5);
    row(0,y,w,4,"#161627");row(4,y,w-9,4,i<14?"#494861":"#303047");
    row(w-9,y,6,4,i%6===0?"#fff0a1":"#c78635");
    if(i<15)row(8,y,Math.max(1,w-28),4,"#62647a");
    if(i>22)row(9,y,Math.max(2,w*.37),4,"#121326");
  }
  for(let i=0;i<13;i++){
    const x=10+4*i,y=-12-Math.floor(i*.48)*4;
    row(x,y-7,4,22,"#111222");row(x,y-10,4,4,"#ffd46a");
    row(x,y+2,4,8,"#f43632");row(x,y+3,4,3,"#fff4ad");
  }
  for(let i=0;i<5;i++)row(14+i*8,22-i*3,4,35-i*5,"#b17c44");
  row(0,-83,5,153,"#ffcd5c");row(5,-72,4,114,"#9e5b2d");
  for(let i=0;i<10;i++)row(32+i*4,-73-i*5,8,25-i*2,"#f2b350");
  ctx.restore();
}
function drawLegend(e){
  const c=e.cast,up=e.enraged;
  if(c?.kind==="cross"&&c.age<2.58){
    ctx.save();ctx.translate(c.tx,c.ty);ctx.rotate(c.aim+Math.floor(c.age/.86)*.63);
    const active=c.age%.86>.61,span=2*Math.hypot(width,height)+1200;
    for(let i=0;i<2;i++){
      ctx.rotate(Math.PI/2);
      plot(0,0,span,up?52:36,active?"#ff3349":"#e3384145");
      plot(0,0,span,active?12:2,active?"#fff3b2":"#ff9860");
    }
    ctx.restore();
  }
  ctx.save();ctx.translate(Math.round(e.x),Math.round(e.y));
  if(c?.kind==="rush"){
    ctx.save();ctx.rotate(c.aim);
    const lead=c.age-c.count*1.45<.8;
    if(lead){
      plot(230,0,460,150,"#f73b4738");
      for(let i=110;i<460;i+=48)for(const side of [-1,1])pixelLine(i,side*17,i+21,0,"#ffca49",5);
    }else for(let i=-3;i<=3;i++)plot(-115,i*18,105,7,"#ffba45");
    ctx.restore();
  }
  if(c?.kind==="eclipse")for(let j=0;j<3;j++){
    const r=(c.age-.72-j*.67)*255;
    if(r<0||r>500)continue;
    for(let i=0;i<300;i++){
      const a=i*Math.PI/150;
      if(safeArc(a,c.aim+.52*(j%2?1:-1)))continue;
      const x=r*Math.cos(a),y=r*Math.sin(a);
      plot(x,y,13,13,"#c3224d");plot(x,y,7,7,"#ffdf72");
    }
  }
  const t=c?.kind==="break"?Math.min(1,c.age/.88):up?1:0;
  for(let i=0;i<12;i++){
    const a=run.t*(up ? .65 :.28)+i*Math.PI/6;
    ctx.save();ctx.rotate(a);
    plot(0,105,20,31,"#42142b");plot(0,105,12,28,up?"#ff3946":"#cd8633");
    plot(0,118,6,up?32:14,"#ffe88e");ctx.restore();
  }
  pixelRing(0,0,94,up?"#ff3948":"#9d632c",8);
  pixelRing(0,0,90,"#ffdd78",3);
  if(!up){ctx.fillStyle="#171322";ctx.beginPath();ctx.arc(0,0,88,0,Math.PI*2);ctx.fill()}
  if(up){
    ctx.save();ctx.beginPath();ctx.arc(0,0,87,0,Math.PI*2);ctx.clip();
    ctx.fillStyle="#130f20";ctx.fillRect(-90,-90,180,180);
    ctx.drawImage(enemyArt.legend.image,123,123,254,254,-87,-87,174,174);
    ctx.restore();
  }
  if(t<1){
    ironVisor(-1,t);ironVisor(1,t);
    if(!up){
      for(let i=0;i<5;i++){
        const a=-Math.PI/2+i*2.51327;
        pixelLine(0,-51,Math.cos(a)*18,-51+Math.sin(a)*18,"#fa243b",8);
      }
    }else impactRays(0,0,165*t,t,"#ffd659",26);
  }
  ctx.restore();
}
