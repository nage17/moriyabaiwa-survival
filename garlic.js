"use strict";
// A single hand-pixelled bulb for flight, split cloves and the launch tell.
const garlicSprite=(()=>{
  const tile=document.createElement("canvas"),b=tile.getContext("2d");
  tile.width=32;tile.height=32;
  const colors=["#261f39","#735676","#ae809e","#dcadbf","#ecd5c7","#fff0d1","#fffef0","#9a643c","#d09d55"];
  function line(x,y,w,k){b.fillStyle=colors[k];b.fillRect(x,y,w,1)}
  for(let i=0;i<9;i++){
    const x=17-(i>>1);
    line(x,1+i,5,0);line(x+1,1+i,3,4);line(x+1,1+i,1,6);
  }
  for(let y=0;y<4;y++)for(let j=-3;j<=3;j++)line(15+2*j+Math.sign(j)*(y>>1),27+y,1+(y%2),y===3?7:8);
  for(const [cx,cy,rx,ry] of [[8,18,7,9],[23,18,7,9],[11,18,7,10],[20,18,7,10],[15,19,6,10]]){
    for(let j=-ry;j<=ry;j++){
      const r=Math.round(rx*Math.sqrt(1-(j/ry)**2)),x=cx-Math.round((cx-15)*Math.min(1,j/ry)**2*(j<0?.85:.24));
      for(let i=-r;i<=r;i++){
        const v=(i+.5)/(r+1);
        const shade=Math.round(5.9-2.9*(v+.24)**2-2.6*Math.max(0,j/ry)**2);
        line(x+i,cy+j,1,Math.abs(i)===r||j===ry?(cx===15&&j<ry?2:0):Math.max(1,shade));
      }
    }
  }
  for(let y=7;y<=12;y++)line(16-(y>>2),y,4,5);
  for(let y=10;y<24;y++)line(12+Math.round((y-17)**2/16),y,1,6);
  for(let y=11;y<22;y++)line(19-Math.round((y-16)**2/15),y,1,3);
  return tile;
})();
function garlicVolley(e,p,g){
  const base=Math.random()*Math.PI*2;
  const count=e.enraged?24:16;
  for(let j=0;j<count;j++){
    const angle=base+j*2.4,r=j%6===0?0:90+Math.random()*235;
    const delay=Math.floor(j/4)*.29;
    g.bulbs.push({x:e.x,y:e.y,tx:fieldBound(p.x+r*Math.cos(angle),arena.x-32),
      ty:fieldBound(p.y+r*Math.sin(angle),arena.y-32),t:-delay,angle,flight:.95+j%4*.053});
  }
  announce("革命の種火・毒蒜乱舞",.85);
}
function tickGarlic(e,p,dt){
  const g=e.garlic??={state:"approach",left:1.25,spin:0,bulbs:[],trail:[],dashes:0};
  const rage=e.enraged;
  g.left-=dt;
  const a=Math.atan2(p.y-e.y,p.x-e.x);
  if(g.state==="approach"){
    if(distance(e,p)>185){
      e.x+=Math.cos(a)*e.type.speed*dt;e.y+=Math.sin(a)*e.type.speed*dt;
    }
    if(g.left<=0){
      const length=Math.min(760,distance(e,p)+180);
      g.x=fieldBound(e.x+Math.cos(a)*length,arena.x-50);
      g.y=fieldBound(e.y+Math.sin(a)*length,arena.y-50);
      g.state="aim";g.left=rage?.66:.87;
      if(!g.dashes)announce("大回転・白い暴風",.65);
    }
  }else if(g.state==="aim"){
    g.spin+=dt*(19-14*g.left);
    if(g.left<=0){g.state="rush";sample("cut",.28)}
  }else if(g.state==="rush"){
    g.spin+=dt*21;
    g.trail.unshift({x:e.x,y:e.y,a:g.spin});g.trail.length=Math.min(7,g.trail.length);
    const d=Math.hypot(g.x-e.x,g.y-e.y),step=Math.min(1,(rage?1430:1200)*dt/Math.max(.01,d));
    e.x+=(g.x-e.x)*step;e.y+=(g.y-e.y)*step;
    for(const hero of [run.player,run.partner])if(hero&&distance(hero,e)<66)hurt(19,undefined,hero,true);
    if(step===1){
      if(++g.dashes<(rage?3:2)){g.state="approach";g.left=.16}
      else{g.state="recover";g.left=.52;g.dashes=0}
    }
  }else if(g.left<=0){
    garlicVolley(e,p,g);g.state="approach";g.left=rage?3.35:3.7;
  }
  if(g.state!=="rush"){
    g.trail.pop();
    if(g.state!=="aim")g.spin=Math.atan2(Math.sin(g.spin),Math.cos(g.spin))*Math.max(0,1-10*dt);
  }
  let kept=0;
  for(const b of g.bulbs){
    b.t+=dt;
    const age=b.t-b.flight;
    if(age>4.5)continue;
    if(b.t>=0&&!b.launched){
      b.launched=true;b.x=e.x;b.y=e.y;
      sample("cut",.09,.15);
    }
    if(age>=0){
      if(age<dt)sample("boom",.19,.14);
      for(const hero of [run.player,run.partner]){
        if(!hero||hero.hp<=0)continue;
        const d=Math.hypot(hero.x-b.tx,hero.y-b.ty);
        if(age<.18&&d<64)hurt(13,undefined,hero,true);
        if(d<47&&!(hero.evadeSafe>0)&&hero.hurt<=0){
          if(!(hero.poison>0))hero.poisonTick=.45;
          hero.poison=Math.max(hero.poison,2.25);
        }
      }
    }
    g.bulbs[kept++]=b;
  }
  g.bulbs.length=kept;
}
function garlicStamp(x,y,a,size){
  ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.drawImage(garlicSprite,-size/2,-size/2,size,size);ctx.restore();
}
function garlicPool(b,age){
  ctx.save();ctx.translate(Math.round(b.tx),Math.round(b.ty));
  ctx.globalAlpha=.58+.42*Math.min(1,4.5-age);
  for(let j=-12;j<=12;j++){
    const w=Math.round(Math.sqrt(144-j*j))*4;
    const off=2*Math.round(Math.sin(j*8+b.angle));
    plot(off,j*4,2*w+6,5,"#1c1432");plot(off,j*4,2*w,5,"#6dd646");
    if(w>12)plot(off,j*4,2*w-8,5,"#255332");
    if(w>20)plot(off,j*4,2*w-20,5,"#452058");
  }
  for(let j=0;j<9;j++){
    const u=(age*.85+j*.38)%1,a=b.angle+2.4*j;
    const x=Math.cos(a)*33,y=Math.sin(a)*32-u*14;
    plot(x,y,6,6,"#77ac2a");plot(x-1,y-1,3,3,"#ddff8d");
  }
  pixelRing(0,0,47,"#b5ff69",2);
  if(age<.4){
    ctx.globalAlpha=1-age/.4;
    pixelRing(0,0,64,"#fff595",5);
    for(let j=0;j<12;j++){
      const a=b.angle+j*2.4,d=(1-Math.exp(-age*11))*(32+j%3*14);
      garlicStamp(Math.cos(a)*d,Math.sin(a)*d,a+age*9,12+j%4*3);
    }
  }
  ctx.restore();
}
function drawGarlic(e){
  const g=e.garlic;
  ctx.save();ctx.imageSmoothingEnabled=false;
  if(g){
    for(const b of g.bulbs)if(b.t>=b.flight)garlicPool(b,b.t-b.flight);
    for(const b of g.bulbs)if(b.t>=0&&b.t<b.flight){
      const u=b.t/b.flight;
      pixelRing(b.tx,b.ty,64,"#ff7b44",3);
      pixelRing(b.tx,b.ty,64*(1-u),"#fff4a1",2);
      garlicStamp(b.x+(b.tx-b.x)*u,b.y+(b.ty-b.y)*u-510*u*(1-u),b.angle+u*10,42+16*Math.sin(u*Math.PI));
    }
    if(g.state==="aim"){
      ctx.save();ctx.translate(e.x,e.y);ctx.rotate(Math.atan2(g.y-e.y,g.x-e.x));
      const len=Math.hypot(g.x-e.x,g.y-e.y);
      plot(len/2,0,len,132,"#f237293a");
      for(const side of [-1,1])plot(len/2,side*66,len,3,"#ff824e");
      for(let j=30;j<len;j+=44)for(let k=-3;k<=3;k++)plot(j-4*Math.abs(k),4*k,6,5,"#ffeeb3");
      ctx.restore();pixelRing(g.x,g.y,66,"#ff9366",3);
    }
  }
  const img=enemyArt.garlic.image;
  for(const [i,ghost] of (g?.trail||[]).entries()){
    if(i%2)continue;
    ctx.save();ctx.globalAlpha=.32-i*.04;ctx.translate(ghost.x,ghost.y);ctx.rotate(ghost.a);
    ctx.drawImage(img,-55,-84,110,168);ctx.restore();
  }
  ctx.translate(e.x,e.y);ctx.rotate((g?.spin||0)+Math.sin(run.t*5)*.05);
  if(g?.state==="rush"||g?.state==="aim"){
    for(let j=0;j<60;j++){
      const r=70+j%20*.45,a=j*Math.PI/30;
      plot(r*Math.cos(a),r*Math.sin(a),3+j%20*.32,3+j%20*.32,j%20<12?"#a7eb47":"#fffec4");
    }
  }
  ctx.drawImage(img,-55,-84,110,168);ctx.restore();
}
