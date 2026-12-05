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
    const progress=clamp((c.age-c.count*1.45-.8)/.45,0,1);
    const t=progress*progress*(3-2*progress);
    c.length??=clamp(distance(p,e)+160,320,620);
    e.x=c.x+Math.cos(c.aim)*c.length*t;e.y=c.y+Math.sin(c.aim)*c.length*t;
    if(t>0&&t<1&&!c.hit&&distance(e,p)<50)c.hit=hurt(24*e.tuning.damage);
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
// Smooth joint targets in simulation time, including the recovery between casts.
function legendPose(e){
  const c=e.cast,time=run.t;
  const pose=e.pose ||= {time,stride:0,left:.16,right:.16,lean:0,lift:0,flare:0};
  const dt=Math.max(0,time-pose.time);
  pose.time=time;
  const target={stride:Math.sin(time*6)*.72,left:.15,right:.15,lean:0,lift:Math.sin(time*3)*.95,flare:0};
  if(c){
    const t=c.age;
    target.stride=0;
    if(c.kind==="cross"){
      const f=t%.86,side=Math.floor(t/.86)%2?"left":"right";
      const chop=clamp((f-.48)/.19,0,1);
      target[side]=2.55-2.68*chop*chop*(3-2*chop);
      target.lean=(side==="left"?1:-1)*(.14-.29*chop);
      target.lift=chop*3-1;
      target.flare=Math.sin(chop*Math.PI);
    }else if(c.kind==="stars"){
      target.left=1.6+.45*Math.sin(t*8);
      target.right=1.6-.45*Math.sin(t*8);
      target.lean=.11*Math.cos(t*8);
      target.lift=-3-Math.sin(t*4);
      target.flare=.55;
    }else if(c.kind==="rush"){
      const f=t-c.count*1.45,dir=Math.cos(c.aim)<0?-1:1;
      const dash=clamp((f-.72)/.15,0,1)*clamp((1.37-f)/.18,0,1);
      target.stride=dir*(.6+dash);
      target.lean=dir*(.11-.48*dash);
      target.lift=5-6*dash;
      target[dir>0?"right":"left"]=.5+dash*1.35;
      target[dir>0?"left":"right"]=.8+dash*.55;
      target.flare=dash;
    }else{
      const k=c.kind==="break"?Math.min(1,t*3):.5+.5*Math.cos(t*9.38);
      target.left=target.right=1.28+k*1.14;
      target.lift=-4*k;
      target.flare=k;
    }
  }
  const blend=1-Math.exp(-dt*17);
  for(const key in target)pose[key]+=(target[key]-pose[key])*blend;
  return pose;
}

function drawLegendArmor(e){
  const up=e.enraged,ink="#11101e",steel="#38394e",shine="#777893",gold="#f6bf51",brass="#ae6231";
  const cape=up?"#f02d44":"#bb2037";
  const pose=legendPose(e),{stride,lift,lean,flare}=pose;
  ctx.save();ctx.scale(3,3);
  function box(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  for(const side of [-1,1]){
    ctx.save();ctx.scale(side,1);
    for(let y=-17;y<34;y++){
      const n=y+17,w=17+n*(.36+.19*flare)+Math.sin(n*.145-run.t*4+side)*n*.088+side*lean*n*.53;
      box(0,y,w,1,ink);
      box(0,y,w-1,1,"#531429");
      box(w-7,y,5,1,cape);
      box(w-3,y,1,1,"#ff6251");
      box(w-11,y,3,1,"#861832");
      if(y>28)box(w-13,y,11,1,y===30?gold:brass);
    }
    const foot=2+stride*side*3;
    ctx.save();ctx.translate(foot,Math.min(0,foot-2));
    box(3,7,12,28,ink);box(5,9,8,22,steel);
    box(5,18,11,7,ink);box(6,18,9,5,brass);box(7,18,6,3,gold);
    box(6,25,8,7,steel);box(7,25,2,7,shine);
    box(3,32,15,5,ink);box(5,31,10,4,steel);box(6,32,10,1,brass);
    ctx.restore();
    ctx.restore();
  }
  ctx.translate(0,lift);ctx.rotate(lean);
  // Twin silk streamers and gilt wing plates.
  for(const side of [-1,1]){
    ctx.save();ctx.scale(side,1);
    for(let i=0;i<42;i++){
      const y=-17-i*(.16+flare*.32)+Math.sin(i*.17-run.t*4+side)*i*.11;
      box(9+i,y,1,7-i*.115,"#721329");
      box(9+i,y,1,4-i*.06,cape);
      box(9+i,y,1,1,"#ff8357");
    }
    for(let j=0;j<3;j++){
      for(let i=0;i<16-j*3;i++){
        const y=-16+j*4-Math.floor(i*(.55+flare*.2));
        box(19+i,y,1,7-i*.31,ink);
        box(19+i,y+1,1,4-i*.19,j===0?gold:brass);
        box(19+i,y+1,1,1,"#fff0a2");
      }
    }
    ctx.restore();
  }
  for(const side of [-1,1]){
    ctx.save();ctx.scale(side,1);
    if(e.cast?.kind==="cross" && (Math.floor(e.cast.age/.86)%2?-1:1)===side){
      const f=clamp((e.cast.age%.86-.49)/.34,0,1);
      ctx.save();ctx.globalAlpha=Math.sin(f*Math.PI)*.88;
      for(let i=0;i<33;i++){
        const a=2.4-f*2.65+i*.035;
        const x=19+Math.sin(a)*31,y=-12+Math.cos(a)*31;
        box(x,y,3,3,up?"#fb433a":"#ffb531");
        if(i<20)box(x,y,2,2,"#fff6bb");
      }
      ctx.restore();
    }
    const swing=-side*stride*2;
    ctx.save();ctx.translate(19,-12+swing);
    ctx.rotate(-(side>0?pose.right:pose.left));
    ctx.translate(-19,12);
    box(14,-11,11,23,ink);box(16,-8,7,17,steel);
    ctx.translate(20,1);ctx.rotate(.32+.22*flare);ctx.translate(-20,-1);
    box(16,1,11,12,ink);box(17,2,9,9,steel);box(17,2,9,2,gold);
    box(23,5,2,6,shine);box(17,11,9,2,brass);
    box(18,4,4,6,"#545878");box(18,5,4,1,gold);
    if(flare>.1){
      ctx.save();ctx.globalAlpha=flare;
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4+run.t*3;
        box(20+Math.cos(a)*7,17+Math.sin(a)*7,2,2,up?"#ff663d":"#ffd65d");
      }
      ctx.restore();
    }
    if(side===1){
      ctx.save();ctx.translate(21,17);ctx.rotate(.43);legendBlade(up);ctx.restore();
    }
    box(17,13,9,8,ink);box(18,14,7,5,steel);box(16,14,3,4,shine);
    for(let x=19;x<26;x+=2)box(x,16,1,3,brass);
    ctx.restore();
    for(let i=0;i<15;i++){
      const x=10+Math.floor(i/5),w=12+Math.min(5,i)-Math.floor(i/5);
      box(x,-20+i,w,1,ink);box(x+1,-20+i,w-3,1,i<3?gold:i<5?brass:i<11?steel:ink);
      if(i>3)box(x+w-4,-20+i,2,1,gold);
    }
    box(18,-15,6,2,shine);box(19,-11,4,4,brass);box(20,-10,2,2,gold);
    for(let y=-15;y<9;y++){
      const w=16-Math.floor((y+15)/5);
      box(0,y,w,1,ink);box(0,y,w-2,1,steel);
      if(y<0)box(w-5,y,2,1,shine);
    }
    for(let i=0;i<13;i++){
      const y=-4-Math.floor(i*.55);
      box(i,y,1,3,brass);box(i,y,1,1,gold);
      box(i,y+6,1,2,ink);
    }
    box(0,7,13,4,ink);box(0,8,13,1,gold);
    for(let i=0;i<9;i++){
      box(2,11+i,12+Math.floor(i/3),1,ink);
      box(3,11+i,10+Math.floor(i/3),1,i%4===0?brass:steel);
    }
    ctx.restore();
  }
  box(-4,6,8,6,brass);box(-3,7,6,4,gold);box(-2,8,4,2,cape);
  box(-12,-18,24,5,cape);box(-8,-14,16,2,"#801629");
  box(-5,-10,10,9,ink);
  const star=["......x......",".....xxx.....",".....xxx.....","xxxxxxxxxxxxx",".xxxxxxxxxxx.","...xxxxxxx...","...xxxxxxx...","...xxx.xxx...","..xx.....xx.."];
  star.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==="x")box(x-6,y-10,1,1,y<4?"#ff6851":"#fa2136")}));
  ctx.restore();
  ctx.translate(0,lift*3);ctx.rotate(lean);ctx.translate(0,-76);ctx.rotate(-lean*.4);
  ctx.scale(.36,.36);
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
  ctx.save();ctx.translate(e.x,e.y);
  if(c?.kind==="rush"){
    ctx.save();ctx.rotate(c.aim);
    const lead=c.age-c.count*1.45<.8;
    if(lead){
      plot(230,0,460,80,"#f73b4738");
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
  const face=legendDirection(e);
  ctx.scale(.49,.49);
  drawMantleWings(e,face);
  if(face!=="front"){
    drawLegendProfile(e,face);
    ctx.restore();
    return;
  }
  drawLegendArmor(e);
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

function legendDirection(e){
  if(e.cast?.kind==="break")return "front";
  const rush=e.cast?.kind==="rush";
  const x=rush?Math.cos(e.cast.aim):run.player.x-e.x;
  const y=rush?Math.sin(e.cast.aim):run.player.y-e.y;
  const horizontal=Math.abs(x)>Math.abs(y);
  if(!rush && e.direction && Math.abs(Math.abs(x)-Math.abs(y))<9)return e.direction;
  return e.direction=horizontal?(x<0?"left":"right"):(y<0?"back":"front");
}

function legendBlade(up){
  plot(0,0,20,5,"#191529");plot(7,0,3,13,"#ffce64");
  for(let i=0;i<36;i++){
    const y=-Math.floor(i*i/225);
    plot(9+i,y,2,i>31?3:5,"#26213e");
    plot(9+i,y,2,i>31?1:3,up?"#ff9252":"#acbcf0");
    plot(9+i,y-1,2,1,"#fff9d9");
  }
}

function drawMantleWings(e,face){
  const side=face==="right"||face==="left";
  const pose=legendPose(e);
  for(const sign of side?[face==="right"?-1:1]:[-1,1]){
    ctx.save();ctx.scale(sign*3,3);ctx.translate(side?4:15,-14);
    ctx.rotate(-.09*Math.sin(run.t*3)-pose.flare*.32);
    for(let j=0;j<5;j++){
      const length=32-j*3;
      for(let i=0;i<length;i++){
        const h=1-i/length,y=3+j*3-Math.floor(i*(.27+.63*(1-j/4))*(.5+i/length*.65));
        plot(i,y,2,Math.ceil(8*h)+2,"#271834");
        plot(i,y,2,Math.ceil(7*h),e.enraged?"#ff7058":"#b9acd6");
        plot(i,y-Math.ceil(h*2),2,Math.ceil(3*h),e.enraged?"#ffe192":"#fff5dc");
      }
    }
    ctx.restore();
  }
}

function drawLegendProfile(e,face){
  const back=face==="back",up=e.enraged;
  const {stride,lift,lean,left,right,flare}=legendPose(e);
  const ink="#11101f",gold="#ffcb61",iron="#47465e",red=up?"#ff3c32":"#b41d38";
  ctx.save();ctx.scale(face==="left"?-3:3,3);
  for(const side of [-1,1]){
    ctx.save();ctx.translate(side*(back?10:7+stride*7),9);
    ctx.rotate(side*(back?-.08:-.24-stride*.28));
    plot(0,13,11,26,ink);plot(0,13,8,24,iron);
    plot(0,13,10,3,gold);plot(back?0:2,26,14,5,ink);
    ctx.restore();
  }
  ctx.translate(0,lift);ctx.rotate(lean);
  if(!back){
    for(let i=0;i<46;i++){
      const x=-5-i*(.63+.55*flare)+Math.sin(i*.15-run.t*4)*i*.11;
      plot(x,i-15,17,2,ink);plot(x,i-15,14,2,red);plot(x+4,i-15,4,2,"#641630");
      if(i>41)plot(x,i-15,14,2,gold);
    }
    plot(1,-2,27,38,ink);plot(3,-3,20,31,iron);
    plot(4,6,25,4,gold);plot(10,-6,6,13,red);
    for(let j=0;j<4;j++)plot(0,10+j*3,29+j,2,"#aa6237");
  }
  for(const side of back?[-1,1]:[1]){
    ctx.save();ctx.translate(back?side*19:-2,-12);
    ctx.rotate(-side*(back ? .14+.29*(side===1?right:left):(.32+.58*(face==="left"?left:right))));
    plot(0,12,12,28,ink);plot(0,12,9,24,iron);plot(0,18,11,4,gold);
    if(side===1){ctx.save();ctx.translate(0,27);ctx.rotate(back ? .38:.49);legendBlade(up);ctx.restore()}
    plot(0,27,10,9,ink);plot(0,26,7,5,iron);
    plot(0,0,19,15,ink);plot(0,-1,16,12,iron);plot(0,-6,16,3,gold);plot(0,1,6,5,gold);
    ctx.restore();
  }
  if(back){
    for(let i=0;i<50;i++){
      const w=15+i*.24,dx=Math.sin(run.t*3-i*.12)*i*.11;
      plot(dx,i-18,w*2+3,2,ink);plot(dx,i-18,w*2,2,red);
      for(const side of [-1,1])plot(dx+side*w*.65,i-18,5,2,"#771931");
      if(i===46)plot(dx,i-18,w*2,2,gold);
    }
    const emblem=["......x......",".....xxx.....",".....xxx.....","xxxxxxxxxxxxx",".xxxxxxxxxxx.","...xxxxxxx...","...xxxxxxx...","...xxx.xxx...","..xx.....xx.."];
    emblem.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==="x")plot((x-6)*1.6,y*2-10,2,2,gold)}));
  }
  plot(0,-16,30,6,"#801730");plot(0,-18,26,3,"#ff4b39");
  ctx.translate(back?0:4,-27);
  pixelRing(0,0,13,up?"#ff6040":gold,2);
  if(back||!up){
    plot(0,0,21,24,ink);plot(0,-3,23,14,iron);
    plot(0,-12,15,3,ink);plot(0,-10,19,3,gold);plot(-2,4,18,3,"#8d633e");
    if(back){plot(0,0,3,21,gold);plot(0,6,22,2,gold);for(const side of [-1,1])for(let i=0;i<7;i++)plot(side*(7+i),-8-i,3,3,gold)}
    else{
      plot(6,-2,14,5,ink);plot(8,-2,9,2,"#ff4744");plot(12,2,3,11,gold);
      for(let i=0;i<9;i++)plot(7+i,-9-i,3,4,gold);
    }
  }else{
    ctx.save();ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.clip();
    ctx.drawImage(enemyArt.legend.image,123,123,254,254,-11,-12,24,24);ctx.restore();
    plot(-9,-1,5,16,ink);plot(-7,-2,2,15,gold);
  }
  ctx.restore();
}
