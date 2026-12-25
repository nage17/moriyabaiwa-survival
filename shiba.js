"use strict";
// Canvas normally samples only the first GIF frame. Cache all nine poses once,
// keying the flat matte at sprite resolution. No per-frame image reads in battle.
const shibaPack=(()=>{
  const frames=[],orders=new WeakMap();
  let loaded=false;
  function load(){
    if(loaded)return;
    loaded=true;
    if(typeof shibaGif==="undefined"){loadLocal("shiba-frames.js").then(()=>{loaded=false;load()},()=>{loaded=false});return}
    const header=shibaGif[0].slice(0,-4),tail=atob(shibaGif[0].slice(-4));
    shibaGif.slice(1).forEach((block,i)=>{
      const img=new Image();
      img.onload=()=>{
        const canvas=document.createElement("canvas");
        canvas.width=76;canvas.height=84;
        const brush=canvas.getContext("2d");
        brush.imageSmoothingEnabled=false;
        brush.drawImage(img,102,0,304,337,0,0,76,84);
        const pixels=brush.getImageData(0,0,76,84),rgba=pixels.data;
        for(let j=0;j<rgba.length;j+=4){
          if(Math.abs(rgba[j]-218)+Math.abs(rgba[j+1]-198)+Math.abs(rgba[j+2]-183)<28)rgba[j+3]=0;
        }
        brush.putImageData(pixels,0,0);frames[i]=canvas
      };
      img.src="data:image/gif;base64,"+header+btoa(tail+atob(block)+";");
    })
  }
  function icon(canvas){
    load();
    const g=canvas.getContext("2d");
    g.imageSmoothingEnabled=false;
    g.drawImage(frames[0]||skillTile("dog",false,true),0,0,24,24)
  }
  function launch(p,targets,dmg){
    load();
    const pack=patrol(p);
    const boss=targets.find(e=>e.type.boss&&squaredGap(p,e)<460**2);
    for(const [i,dog] of pack.entries()){
      const target=boss||targets[i%targets.length];
      const angle=Math.atan2(target.y-p.y,target.x-p.x);
      orders.set(dog,{target,delay:.14+i*.16,angle,damage:dmg*1.85,hits:new WeakSet(),left:640});
    }
  }
  function tick(p,dog,i,enemies,dt){
    const order=orders.get(dog);
    const angle=order?.angle??0,dx=Math.cos(angle),dy=Math.sin(angle);
    let charging=false;
    if(order&&order.delay<=0){
      charging=true;
      const step=Math.min(order.left,1440*dt);
      let struck=false;
      for(const e of enemies){
        if(e.hp<=0||e.air||e.reveal>0||order.hits.has(e))continue;
        const x=e.x-dog.x,y=e.y-dog.y,side=y*dx-x*dy,along=x*dx+y*dy;
        const gap=along-clamp(along,0,step);
        if(side*side+gap*gap>(37+e.type.size)**2)continue;
        order.hits.add(e);
        if(showEffects&&!struck&&run.effects.length<120)run.effects.push({shibaBurst:true,x:e.x,y:e.y,life:.22});
        hitEnemy(e,order.damage,"",resonances[5].name);
        if(!e.type.boss&&!e.dummy&&e.hp>0){
          const shove=(side<0?-1:1)*85;
          e.x=fieldBound(e.x+dx*54-dy*shove,arena.x);
          e.y=fieldBound(e.y+dy*54+dx*shove,arena.y);
          e.slow=Math.max(e.slow||0,.65)
        }
        struck=true
      }
      dog.x+=dx*step;dog.y+=dy*step;order.left-=step;
      if(struck&&!order.impact){sample("shock",.12,.15);order.impact=true}
      if(order.left<=0)orders.delete(dog)
    }else{
      const offset=[0,-49,49][i];
      const x=order?p.x-dx*65-dy*offset:p.x+offset*1.35;
      const y=order?p.y-dy*65+dx*offset:p.y+46-Math.abs(offset)*.4;
      const ratio=Math.min(1,dt*(order?1800:950)/Math.max(1,Math.hypot(x-dog.x,y-dog.y)));
      dog.x+=(x-dog.x)*ratio;dog.y+=(y-dog.y)*ratio;
      if(order){
        order.delay-=dt;
        if(order.delay<=0){
          const aim=order.target.type.boss&&order.target.hp>0?order.target:null;
          if(aim)order.angle=Math.atan2(aim.y-dog.y,aim.x-dog.x);
          sample("rail",.12,.1,1.45)
        }
      }
    }
    run.decals.push({id:"dog",shiba:true,x:dog.x,y:dog.y,dx,dy,i,charging,ready:!!order&&!charging})
  }
  function draw(item){
    load();
    const {dx,dy,i,charging,ready}=item;
    const pose=frames[(Math.floor(run.t/.12)+i*3)%9]||frames[0]||skillTile("dog",false,true);
    const h=charging?72:ready?44:52,w=Math.round(h*.9);
    ctx.save();ctx.translate(Math.round(item.x),Math.round(item.y));ctx.imageSmoothingEnabled=false;
    plot(0,h*.45,32,6,"#140f2377");
    if(charging&&showEffects){
      ctx.save();ctx.rotate(Math.atan2(dy,dx));
      ctx.drawImage(shibaWake((Math.floor(run.t*24)+i*3)%8),-166,-52,224,104);
      ctx.restore()
    }
    if(ready&&showEffects)for(let j=0;j<12;j++){
      const t=(run.t*4+j/12)%1,a=j*2.4;
      plot(Math.cos(a)*(45-29*t),Math.sin(a)*(35-24*t),4,4,j%2?"#ffbd43":"#fffbd1")
    }
    ctx.scale(dx>0?-1:1,1);
    ctx.drawImage(pose,-Math.floor(w/2),-Math.floor(h/2),w,h);
    ctx.restore()
  }
  return {icon,tick,draw,launch,load}
})();

// Eight frames of a stepped flame wake and a compressed bow shock.
const shibaWake=(()=>{
  const cache=[];
  return frame=>{
    if(cache[frame])return cache[frame];
    const c=document.createElement("canvas");c.width=112;c.height=52;
    const g=c.getContext("2d");
    const dot=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h)};
    const colors=["#86172b99","#d42722cc","#ff6228","#ffbe38","#fff6bb"];
    for(let j=-13;j<=13;j++){
      const wave=Math.sin(frame*Math.PI/4+j*1.8);
      const length=Math.round(62-2*Math.abs(j)+12*wave+5*Math.sin(j*7));
      for(let i=0;i<5;i++){
        const n=length-i*8-Math.abs(j)*i;
        if(n>0)dot(86-n,26+j,n,1,colors[i])
      }
    }
    for(const s of [-1,1]){
      for(let j=0;j<22;j++){
        const x=103-Math.round(.083*j*j),y=26+s*j;
        dot(x-5,y,9,1,colors[1]);dot(x-3,y,6,1,colors[3]);dot(x,y,2,1,"#fffce4");
        if(j>7)dot(x+4,y-s*2,2,1,colors[2])
      }
      for(let i=0;i<18;i++){
        const x=87-(i*31+frame*11)%88,y=26+s*(6+(i*13+frame)%17);
        dot(x,y,2+i%6,1,colors[2+i%3]);
        if(i%5===0)dot(x+1,y-1,1,3,"#fff7b1")
      }
    }
    return cache[frame]=c
  }
})();
function shibaImpact(x,y,life){
  const t=1-life/.22;
  for(let i=0;i<14;i++){
    const a=i*2.4,r=(24+i%4*11)*Math.sqrt(t);
    for(let j=0;j<4;j++){
      const d=r*(1-j*.09),size=2+Math.floor((1-t)*(5-j));
      plot(x+Math.cos(a)*d,y+Math.sin(a)*d,size,size,["#fffcea","#ffe65b","#ff8a29","#cf2934"][j])
    }
  }
}
