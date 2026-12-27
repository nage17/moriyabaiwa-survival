"use strict";
// Yopippi, the warden of the poisoned floors. Stands between the two common wardens
// and the eight-faced god. Every art is a coloured fog, and every hit leaves poison.
const yopippi=(()=>{
  const {sin,cos,PI,round,floor,max,min,hypot,random,atan2}=Math,tau=PI*2;
  const names=["毒霧の息","毒溜まり","瘴気の輪"],extra=["猛毒突進","息の薙ぎ払い","胞子爆弾","大瘴気"];
  const ink="#0d1a10",edge="#dcff8c",main="#a9e645",safe="#4df5e2";
  const at=(s,b,r)=>({x:s.x+cos(b)*r,y:s.y+sin(b)*r});
  const inside=s=>({x:clamp(s.x,-890,890),y:clamp(s.y,-590,590)});
  const strength=(guardian,leg)=>round(min(465000,guardian*(1+.08*leg)));

  // The face is sealed like the others and opens only after entry.
  // Until then the warden wears a respirator of our own drawing.
  const face=new Image();
  async function unlock(secrets){
    if(face.src)return;
    try{
      const image=await openSealed(sealedYopippiFace,secrets);
      if(image)face.src=URL.createObjectURL(new Blob([image],{type:"image/webp"}))
    }catch{}
  }
  const mask=()=>{const c=pixelKit.tile("yopippi-mask",32,k=>{
    k.ball("hide",16,14,12,13);k.rod("iron",4,12,28,12,3);
    for(const x of [10.5,21.5]){k.ball("brass",x,12,5.4);k.ball("green",x,12,3.8,3.8,{seam:true})}
    k.ball("iron",16,23,6.4,6);k.ring("steel",16,23,4.6,2.6);for(let i=-1;i<2;i++)k.row(14,23+i*2,5,"iron",1)
  });c.naturalWidth=c.naturalHeight=c.width;return c};
  // One puff of fog: no outline, a dithered edge, so that many of them melt into one cloud.
  let cloud;
  function puff(){
    if(cloud)return cloud;
    cloud=document.createElement("canvas");cloud.width=cloud.height=22;const g=cloud.getContext("2d");
    for(let y=0;y<22;y++)for(let x=0;x<22;x++){
      const r=hypot(x-10.5,y-10.5),l=hypot(x-7.5,y-7);
      if(r>10.6||r>8.6&&(x+y)%2)continue;
      g.fillStyle=l<3||l<4.4&&(x+y)%2?"#e6ff9ee0":l<7?"#b4e84cc8":r<8?"#7fbf35b0":"#4f8f2a98";g.fillRect(x,y,1,1)
    }
    return cloud
  }
  // A walking boiler: brass collar, green tank, two stacks and a grille that glows.
  const frame=n=>pixelKit.tile("yopippi-body"+n,56,k=>{
    for(const s of [-1,1]){
      const x=28+s*17;
      k.rod("iron",x,30,x+s*2,7,8,6);k.ring("brass",x+s*2,8,5,2.4);k.box("brass",x-4.5,20,9,3,{base:.6});
      k.rod("steel",28+s*13,30,28+s*23,39+n*s,6,5);k.rod("green",28+s*23,39+n*s,28+s*20,47,6,4.4);k.ball("brass",28+s*23,39+n*s,3.6);
      k.ball("iron",28+s*20,48,4.4);k.rod("iron",28+s*7,44,28+s*(8+(s>0?n:-n)),53,8,9);k.box("iron",28+s*8-6,51,12,4,{base:.6})
    }
    k.ball("green",28,34,16,15);k.box("brass",13,37,30,3,{base:.6});
    k.box("iron",20,40,16,7,{base:.4});for(let i=0;i<5;i++)k.row(21+i*3,42,2,"green",5-(i+n)%2),k.row(21+i*3,44,2,"green",4);
    k.slab("brass",[14,20,42,20,38,27,18,27],{base:.62});for(let i=0;i<5;i++)k.px(18+i*5,23,"gold",5);
    k.star("red",16.5,32,3.4,{base:.7})
  });
  function body(q){
    const d=underground().depth,breath=d.fx.some(f=>f.kind==="mist"&&f.t<0&&f.t>-.5),t=run.t;
    const draw=()=>{
      const im=frame(floor(t*5)%2);
      ctx.drawImage(im,-84,-88,168,168);
      const swell=breath?1.05:1,w=104*swell,h=99*swell;
      ctx.save();ctx.translate(0,-54+round(2*sin(t*3)));ctx.scale(-(q.facing||-1),1);
      if(face.naturalWidth){ctx.imageSmoothingEnabled=true;ctx.drawImage(face,-w/2,-h/2,w,h)}
      else{ctx.imageSmoothingEnabled=false;ctx.drawImage(mask(),-48*swell,-48*swell,96*swell,96*swell)}
      ctx.restore()
    };
    ctx.save();ctx.translate(round(q.x),round(q.y));ctx.imageSmoothingEnabled=false;
    for(let j=-3;j<=3;j++)plot(0,72+j*3,112-j*j*9,3,"#08100a88");
    if(q.hp>0){
      cryptFx.trail(q,draw);
      // Smoke from both stacks.
      for(let j=0;j<8;j++){const s=j%2?1:-1,u=(t*.7+j*.137)%1,z=round(7+15*u);ctx.globalAlpha=.75*(1-u);plot(s*57+sin(j*3+u*5)*9+s*u*12,-66-u*52,z+4,z+4,ink);plot(s*57+sin(j*3+u*5)*9+s*u*12,-66-u*52,z,z,j%3?"#5c9a33":main)}
      ctx.globalAlpha=1
    }
    draw();ctx.restore()
  }

  function cast(k,d,q,p,a,hot,add){
    q.facing=cos(a)<0?-1:1;
    const mouth={x:q.x+q.facing*22,y:q.y-24},b=atan2(p.y-mouth.y,p.x-mouth.x);
    // Every art but the last comes with a thin aimed spray, twice on floor 15.
    if(k!==6)for(let v=0;v<(vault.level(underground())>=13?2:1);v++)for(let i=-2;i<=2;i++)add("spore",mouth,1.25+v*.55,2.6,11,9,{a:b+i*.24+v*.12,speed:310});
    if(k===0){
      add("cone",mouth,.85,.75,0,0,{a:b,half:.62,len:375});
      for(let v=0;v<(hot?4:3);v++)for(let i=-3;i<=3;i++)add("mist",mouth,.85+v*.17,1.5+.1*v,14,10,{a:b+i*.17+(v%2?.085:0),speed:640});
      d.cd=2.9
    }
    if(k===1){
      for(let i=0;i<(hot?9:7);i++)add("pool",i?inside(at(p,b+i*2.4,60+i*23)):p,.95+i*.1,2.7,46,10);
      d.cd=2.8
    }
    if(k===2){
      for(let v=0;v<(hot?3:2);v++){
        const gap=b+(v%2?.75:-.75);
        for(let i=2;i<19;i++)add("spore",mouth,.8+v*.7,3.2,12,11,{a:gap+i*tau/20,speed:215})
      }
      d.cd=2.9
    }
    if(k===3){
      add("dash",q,hot?.65:.8,.54,36,18,{speed:hot?1040:900,style:5});
      d.cd=2.4
    }
    if(k===4){
      // The beam starts to one side and passes over where the hero stood.
      const s=d.next%4<2?1:-1;
      for(const o of hot?[0,PI]:[0])add("sweep",mouth,1,1.9,23,14,{a:b+o-s*.95,spin:s,len:620});
      d.cd=3.6
    }
    if(k===5){
      for(let i=0;i<(hot?9:7);i++)add("pod",i?inside(at(p,random()*tau,80+random()*190)):p,1.35+i*.13,.34,60,15,{fx:mouth.x,fy:mouth.y});
      d.cd=3.2
    }
    if(k===6){
      const turn=random()*tau,rooms=[0,1].map(i=>({...inside(at(p,turn+i*PI*.8,150+i*60)),r:hot?72:84}));
      // Clean air means clean: nothing already lying there may hurt.
      for(const f of d.fx)if(["pool","pod","mist"].includes(f.kind)&&rooms.some(s=>hypot(f.x-s.x,f.y-s.y)<s.r+f.r))f.left=true,f.life=0,f.t=9;
      add("smog",p,2.3,.55,0,24,{rooms,shape:true});
      d.cd=4.2
    }
  }
  function tick(f,d,dt){
    if(f.t<0)return;
    if(f.kind==="mist"){f.speed*=1-min(.9,1.7*dt);f.r=min(38,14+26*f.t)}
    if(f.kind==="sweep")f.a+=f.spin*dt;
    if(f.kind==="dash"&&f.style===5&&!(f.leak>f.t)){f.leak=f.t+.08;d.fx.push({kind:"pool",x:f.x,y:f.y,t:0,life:2.3,r:28,power:9})}
    if(f.kind==="pod"&&f.t>=f.life&&!f.left){f.left=true;d.fx.push({kind:"pool",x:f.x,y:f.y,t:0,life:1.7,r:36,power:9})}
  }
  // Fog fills the hall. Only the two clean circles are spared.
  const touch=(f,p)=>f.rooms.every(s=>hypot(p.x-s.x,p.y-s.y)>s.r);
  function taint(p,o){
    const v=1.8*(1-(o.stats.control||0));
    if(!(p.poison>v)){if(!(p.poison>0))p.poisonTick=.5;p.poison=v}
  }

  // Pictures. The pale rim is always the true reach of the fog.
  function rim(x,y,r,c=edge){pixelRing(x,y,round(r),ink,6);pixelRing(x,y,round(r),c,3)}
  function fogClip(f){
    ctx.beginPath();ctx.rect(-1100,-800,2200,1600);
    for(const s of f.rooms){ctx.moveTo(s.x+s.r,s.y);ctx.arc(s.x,s.y,s.r,0,tau)}
  }
  function paint(f,d,q,front){
    const {kind:k,x,y,a,r,t}=f,warn=t<0,now=run.t;
    if(!["mist","cone","pool","spore","sweep","pod","smog"].includes(k))return false;
    const upper=k==="mist"||k==="spore";
    if(warn?front:upper!==front)return true;
    const u=warn?clamp(1+t/f.delay,0,1):clamp(t/f.life,0,1);
    ctx.save();ctx.imageSmoothingEnabled=false;
    if(k==="cone"&&warn){
      ctx.translate(round(x),round(y));ctx.rotate(a);
      for(const [len,c] of [[f.len,ink+"70"],[f.len*u,main+"48"]]){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,len,-f.half,f.half);ctx.fill()}
      for(const s of [-1,1]){pixelLine(0,0,cos(f.half)*f.len,s*sin(f.half)*f.len,ink,7);pixelLine(0,0,cos(f.half)*f.len,s*sin(f.half)*f.len,main,3)}
      for(let j=-8;j<=8;j++)plot(cos(j*f.half/8)*f.len,sin(j*f.half/8)*f.len,9,9,main);
      for(let j=0;j<16;j++){const v=1-(now*1.4+j*.0625)%1,b=(j*.618%1-.5)*1.1;plot(cos(b)*v*170,sin(b)*v*170,4+5*v,4+5*v,j%3?main:edge)}
    }else if(k==="mist"&&!warn){
      ctx.globalAlpha=u>.75?(1-u)*4:1;
      const z=round(r*2.1);ctx.drawImage(puff(),round(x-z/2),round(y-z/2),z,z);if(floor(x*7+f.power+a*40)%3===0)cryptFx.swirl("poison",x,y,r*.8,now+a*9,.02)
    }else if(k==="pool"){
      if(warn)cryptFx.circle(x,y,r,main,u,now,5);
      else{
        const z=min(1,t*9)*(u>.88?(1-u)*8.3:1);
        ctx.fillStyle="#1f4d1ccc";ctx.beginPath();ctx.arc(x,y,r*z,0,tau);ctx.fill();
        cryptFx.swirl("poison",x,y,r*.94*z,now*.45+x,.02);rim(x,y,max(3,r*z));
        for(let j=0;j<4;j++){const v=(now*.9+j*.27+x*.01)%1;plot(x+sin(j*2.7+y)*r*.6,y+cos(j*3.9)*r*.4-v*20,9*(1-v)+3,9*(1-v)+3,j%2?edge:"#ffffff")}
      }
    }else if(k==="spore"){
      if(warn){if(t>-.6)pixelLine(x+cos(a)*34,y+sin(a)*34,x+cos(a)*(50+70*u),y+sin(a)*(50+70*u),main,4)}
      else{for(let j=1;j<5;j++)plot(x-cos(a)*j*10,y-sin(a)*j*10,13-j*2,13-j*2,j%2?"#6fb52c":"#3a7424");plot(x,y,r*2+4,r*2+4,ink);plot(x,y,r*2,r*2,main);plot(x-3,y-3,9,9,"#fbffe0");pixelRing(x,y,r+3,edge,2)}
    }else if(k==="sweep"){
      if(warn){
        cryptFx.lane(x,y,a,f.len,r+5,main,u,now);
        // Arrow heads along the arc show which way the breath will turn.
        for(let j=1;j<9;j++){const b=a+f.spin*j*.2,on=(now*9|0)%8>=j-1;plot(x+cos(b)*190,y+sin(b)*190,14-j*.6,14-j*.6,ink);plot(x+cos(b)*190,y+sin(b)*190,9-j*.4,9-j*.4,on?"#ffffff":edge)}
      }else{ctx.translate(round(x),round(y));ctx.rotate(a);cryptFx.beam("poison",f.len,(r+5)*min(1,t*10,(1-u)*8),now)}
    }else if(k==="pod"){
      if(warn){
        cryptFx.circle(x,y,r,main,u,now,6);
        const v=clamp(1+t/1.1,0,1),X=f.fx+(x-f.fx)*v,Y=f.fy+(y-f.fy)*v-150*sin(v*PI);
        if(v>0){plot(X,Y,30,30,ink);plot(X,Y,24,24,"#6fb52c");plot(X-4,Y-4,11,11,edge);for(let j=0;j<4;j++)plot(X+cos(j*tau/4+now*8)*17,Y+sin(j*tau/4+now*8)*17,8,8,main)}
      }else{blastArt.draw("mint",x,y,r*1.1,u);cryptFx.swirl("poison",x,y,r*(.7+.4*u),now*2,.1);rim(x,y,r)}
    }else if(k==="smog"){
      fogClip(f);ctx.save();ctx.clip("evenodd");
      ctx.fillStyle=warn?"#254a18"+["40","58","70","88","a0"][min(4,floor(u*5))]:"#315f1fd8";ctx.fillRect(-1100,-800,2200,1600);
      const n=warn?9:20;ctx.globalAlpha=warn?.2+.35*u:.95;
      for(let j=0;j<n;j++){const b=j*2.4,g=90+j*(warn?46:27);cryptFx.swirl("poison",x+cos(b+now*.3)*g,y+sin(b+now*.3)*g,warn?64:96,now*.8+j,.02)}
      ctx.restore();ctx.globalAlpha=1;
      for(const s of f.rooms){
        pixelRing(s.x,s.y,s.r,ink,8);pixelRing(s.x,s.y,s.r,safe,4);
        if(warn){pixelRing(s.x,s.y,round(s.r+130*(1-u)),"#ffffff",2);for(let j=0;j<4;j++){const b=j*tau/4+PI/4,g=s.r+14+8*sin(now*8);plot(s.x+cos(b)*g,s.y+sin(b)*g,12,12,safe)}}
      }
      if(warn){const s=f.rooms[0];pixelLine(run.player.x,run.player.y,s.x,s.y,safe+"77",3)}
    }
    ctx.restore();return true
  }
  return {names,extra,strength,unlock,face,get portrait(){return face.naturalWidth?face:mask()},body,cast,tick,touch,taint,paint}
})();
