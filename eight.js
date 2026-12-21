"use strict";
const eight=(()=>{
 const names=["生首飛ばし","回転突撃","神の後光","硬化","超速回復","光線","切り刻む","虹色の滑走","最期の足搔き"];
 const colors=["#ff5059","#ff9451","#ffe968","#81fb8f","#61e0ec","#669dff","#c28cff","#ff98dc"];
 const images=[],tau=Math.PI*2;
 let eightArt;
 async function unlock(key){
   const bytes=fromBase64(encryptedEightArt);
   const raw=await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.subarray(0,12)},key,bytes.subarray(12));
   const {faces,trident,track}=JSON.parse(new TextDecoder().decode(raw));
   eightArt=faces;
   return {trident,track}
 }
 function load(){if(eightArt&&!images.length)for(const src of eightArt){const im=new Image();im.src=src;images.push(im)}}
 function init(q,d){
   load();q.hp=q.maxHp=480000;q.type.size=55;q.fuse=2;q.basic=2.5;q.guard=0;q.heal=0;q.glide=0;q.spin=0;q.last=false;q.linked=[];
   d.cd=2.4;announce("八つの声が、ひとつになる。　布施神（ぬのほどこしん）",2.5)
 }
 function damage(q,n){
   if(q.fuse>0)return 0;
   const floor=!q.last?q.maxHp*.16:q.linked.some(e=>e.hp>0)?1:0;
   return Math.min(n/(q.guard>0?(q.hp<=q.maxHp/2?1.5:1.3):1),Math.max(0,q.hp-floor))
 }
 function act(d,q,p,dt){
   const hot=q.hp<=q.maxHp/2,a=Math.atan2(p.y-q.y,p.x-q.x);
   for(const key of ["guard","heal","glide","spin","basic","fuse"])q[key]-=dt;
   if(q.fuse>0)return;
   if(q.heal>0)q.hp=Math.min(q.maxHp,q.hp+q.maxHp*dt*(hot?.014:.008));
   if(q.glide>0){
     const u=run.t*2.4,dx=p.x+310*Math.cos(u)-q.x,dy=p.y+250*Math.sin(u)-q.y;
     const step=Math.min(1,760*dt/Math.max(1,Math.hypot(dx,dy)));
     q.x+=dx*step;q.y+=dy*step
   }else if(q.spin<=0&&distance(q,p)>130){q.x+=Math.cos(a)*dt*110;q.y+=Math.sin(a)*dt*110}
   q.x=clamp(q.x,-905,905);q.y=clamp(q.y,-609,609);
   const add=(kind,x,y,delay,life,r,power,extra={})=>d.fx.push({kind,x,y,t:-delay,delay,life,r,power,a,...extra});
   const head=(angle,delay)=>add("head",q.x,q.y,delay,3,17,19,{a:angle,speed:380,face:Math.floor(Math.random()*8)});
   const cut=(delay,angle)=>add("slice",p.x-120*Math.cos(angle),p.y-120*Math.sin(angle),delay,.19,18,24,{len:240,a:angle});
   if(q.basic<=0){q.basic=q.glide>0?.54:1.58;if(distance(q,p)<147)cut(.36,a);else head(a,.24)}
   if(!q.last&&q.hp<=q.maxHp*.16){
     q.last=true;d.skill=8;d.cd=3;q.heal=0;
     [2,8,9,6,15].forEach((id,j)=>{
       spawnEnemy(id,245,j*tau/5);const e=run.enemies.at(-1);
       e.hp=e.maxHp=Math.max([18000,24000,41000,48000,68000][j],e.maxHp*1.25);
       e.type={...e.type,speed:e.type.speed*1.3};e.tuning.damage*=1.35;q.linked.push(e)
     });
     announce("最期の足搔き　五体を倒して不死の契約を断て",3);return
   }
   if(d.cd>0)return;
   const k=d.skill=d.next++%8;
   d.cd=hot?1.83:2.25;d.age=0;
   if(k===0)for(let i=0;i<(hot?10:5);i++)head(a+(i%5-2)*.18,.35+.11*i);
   if(k===1){q.spin=1.32;add("dash",q.x,q.y,.68,.54,47,32,{speed:hot?1530:940,style:4})}
   if(k===2)add("halo",q.x,q.y,1.36,.2,0,0,{duration:hot?3.2:1.6});
   if(k===3)q.guard=4;
   if(k===4)q.heal=2.8;
   if(k===5)for(let j=0;j<8;j++)add("laser",q.x,q.y,.94,.56,13,hot?43:27,{a:a+j*tau/8,len:1480});
   if(k===6)for(let j=0;j<7;j++)cut(.54+j*(hot?.135:.22),a+j*1.2);
   if(k===7){q.glide=hot?7:4.5;d.cd=1}
 }
 function halo(f,p){
   if(!hurt(24,undefined,p,true))return;
   if(Math.random()<.5){p.frost=f.duration;announce("後光　凍結",1)}else{p.poison=f.duration;p.poisonTick=.25;announce("後光　毒",1)}
 }
 function draw(i,x,y,w,h=w){
   const im=images[i];if(im?.naturalWidth)ctx.drawImage(im,Math.round(x-w/2),Math.round(y-h/2),w,h)
 }
 function body(q){
   const t=run.t;
   ctx.save();ctx.translate(q.x,q.y);
   if(q.glide>0)for(let j=0;j<8;j++)pixelRing(0,0,78+j*4,colors[j]+"ac",3);
   if(q.guard>0)pixelRing(0,0,97,"#8beaff",6);
   if(q.heal>0)for(let j=0;j<8;j++){const x=Math.sin(j*5)*77,y=75-(t*90+j*31)%150;plot(x,y,12,4,"#70ffa1");plot(x,y,4,12,"#70ffa1")}
   if(q.spin>0)ctx.rotate(q.spin*15);
   if(q.fuse>0){
     for(let j=0;j<8;j++){
       const u=j*tau/8+t*3,r=28+q.fuse*120;
       draw(j+1,r*Math.cos(u),r*Math.sin(u),46,54)
     }
     ctx.globalAlpha=Math.max(0,1-q.fuse)
   }
   draw(0,0,Math.sin(t*4)*5,220,166);ctx.restore()
 }
 function fx(f,p){
   if(f.kind==="head"){
     const c=colors[f.face];
     if(f.t<0)pixelLine(f.x,f.y,f.x+150*Math.cos(f.a),f.y+150*Math.sin(f.a),c,2);
     else{pixelRing(f.x,f.y,21,c,3);draw(f.face+1,f.x,f.y,36,41)}
     return true
   }
   if(f.kind==="halo"){
     const r=32+Math.max(0,-f.t)*103;
     for(let j=0;j<8;j++){const a=j*tau/8+run.t;pixelLine(p.x+r*Math.cos(a),p.y+r*Math.sin(a),p.x+(r+25)*Math.cos(a),p.y+(r+25)*Math.sin(a),colors[j],5)}
     pixelRing(p.x,p.y,r,"#ffe27e",3);ctx.fillStyle="#fff8cb";ctx.textAlign="center";ctx.font="bold 15px sans-serif";ctx.fillText(f.t<0?"全域・輪が閉じる瞬間に回避":"神の後光",p.x,p.y-62);return true
   }
   return false
 }
 return {unlock,icons:images,init,names,act,body,fx,damage,halo,load}
})();
