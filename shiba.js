"use strict";
// Canvas normally samples only the first GIF frame. Cache all nine poses once,
// keying the flat matte at sprite resolution. No per-frame image reads in battle.
const shibaPack=(()=>{
  const frames=[],orders=new WeakMap();
  let loaded=false;
  function load(){
    if(loaded)return;
    loaded=true;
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
      for(let n=-3;n<=3;n++){
        const len=110-Math.abs(n)*16+Math.floor(run.t*40+n*7)%15;
        plot(-len/2,n*7,len,4,"#ad24207f");plot(-len/2,n*7,len-16,2,n%2?"#ffb23d":"#fff4bc")
      }
      for(let n=-11;n<=11;n++)plot(31-Math.round(n*n*.19),n*3,6,4,Math.abs(n)<6?"#fff7cd":"#ff9f28");
      ctx.restore()
    }
    ctx.scale(dx>0?-1:1,1);
    ctx.drawImage(pose,-Math.floor(w/2),-Math.floor(h/2),w,h);
    ctx.restore()
  }
  return {icon,tick,draw,launch,load}
})();
shibaPack.load();
