"use strict";
const crypt=(()=>{
 const names=["二浪受験海洋獣 モズクイズミ","右腕に羽生えてるし右翼かもしれない共産色の巨人","暗黒魔術師「金正恩」","破壊神アドルフ・ヒトラー"];
 const skills=[["モリ投げ","深海潜行","モリ突き"],["通常突進","火炎突進","岩石突進"],["魔導ミサイル","四連一斉発射","暗黒重力場","ミサイル豪雨","六芒封殺陣","分裂魔導弾","終末奥義・天罰"],["電撃戦","焦土の咆哮","冥界報復弾","暗黒再生","千年帝国の崩壊"]];
 const tau=2*Math.PI,aim=(q,p)=>Math.atan2(p.y-q.y,p.x-q.x),pos=(q,a,r)=>({x:q.x+r*Math.cos(a),y:q.y+r*Math.sin(a)});
 const frames=new Map();
 function load(){
   if(frames.size)return;
   for(const [key,src] of Object.entries(cryptArt)){const im=new Image();im.src=src;frames.set(Number(key),im)}
 }
 function start(o,d,id){
   load();
   if(id>=2)spawnEnemy(0,190,0);
   const q=d.boss=run.enemies.at(-1);
   const hp=Math.round([3300,4800,7300,12000,20000,33000,52000,67000,82000,99000,117000,135000,155000,176000,198000,225000][o.i]*(1+.08*o.leg)*[.82,.92,1.15,1.45][id]);
   Object.assign(q,{x:0,y:-92,warden:true,idCrypt:id,hp,maxHp:hp,air:false,hit:0,type:{...q.type,size:[30,34,24,36][id],speed:0,name:names[id]}});
   if(o.trial?.hot&&o.trial.id===id)q.hp=Math.ceil(q.maxHp*.5)-1;
   Object.assign(d,{fx:[],next:0,cd:1,age:0,transition:0,skill:-1});
   announce(names[id],2);sample("nova")
 }
 function cast(d,q,p){
   const id=q.idCrypt,k=d.skill=d.next++%skills[id].length,a=aim(q,p),hot=q.hp<=q.maxHp*.5;
   d.age=0;d.cd=[2.15,hot?1.38:1.7,2.55,2.95][id];
   const add=(kind,at,delay,life,r,power,extra={})=>d.fx.push({kind,x:at.x,y:at.y,t:-delay,delay,life,r,power,a,...extra});
   const drop=(at,delay,r)=>add("rain",at,delay,.3,r,r>100?38:15);
   const dash=(kind,delay,speed)=>add("dash",q,delay,.54,33,19,{speed,style:kind,turn:id===1&&hot&&kind===0});
   if(id===0){
     if(!k)for(let i=-1;i<=1;i++)add("fork",q,.6,1.9,14,14,{a:a+i*.32,speed:310});
     if(k===1){q.air=true;add("dive",p,1.55,.33,89,23);d.cd=2.04}
     if(k===2)add("stab",q,.43,.25,18,13,{len:158})
   }else if(id===1)dash(k,hot?.5:.65,hot&&k?940:718);
   else if(id===2){
     if(k===0)for(let i=-1;i<=1;i++)add("rocket",{x:p.x>0?-306:306,y:p.y+i*68},.75,2.1,15,17,{a:p.x>0?0:Math.PI,speed:350});
     if(k===1||k===3){
       const count=k===1?4:15;
       for(let i=0;i<count;i++){
         const v=i?pos(p,i*2.4,70+(i*47)%220):p;
         drop({x:clamp(v.x,-290,290),y:clamp(v.y,-185,185)},k===1?1.22:.83+i*.105,k===1?60:43);
         if(k===1)add("rise",q,0,.58,0,0,{a:-Math.PI/2+(i-1.5)*.35,speed:420})
       }
     }
     if(k===2)add("well",p,.65,2.6,40,14);
     if(k===4)for(let i=0;i<6;i++){const v=pos({x:0,y:0},a+i*tau/6,190);add("laser",v,1.08,.55,10,21,{len:590,a:aim(v,p)})}
     if(k===5)add("split",q,.45,.68,17,15,{speed:Math.min(285,distance(p,q)/.68)});
     if(k===6){drop(p,1.95,177);d.cd=3.5}
   }else{
     if(k===0)dash(3,.78,850);
     if(k===1){for(let j=-3;j<=3;j++)add("flame",q,.94,1.15,25,16,{a:a+j*.146,len:346})}
     if(k===2)for(let i=-3;i<=3;i++){add("rise",q,0,.6,0,0,{speed:390,a:-Math.PI/2+i*.29});drop({x:clamp(p.x+82*i,-300,300),y:clamp(p.y+Math.sin(i*4)*104,-187,187)},1.25+Math.abs(i)*.14,64)}
     if(k===3)announce("亡霊に触れて魂の吸収を阻止",1.8);
     if(k===3)for(let i=0;i<5;i++)add("soul",pos({x:0,y:0},i*tau/5,187),.46,1.95,12,0);
     if(k===4){add("sun",{x:0,y:0},2.15,.42,216,42);d.cd=4.6}
   }
 }
 function tick(o,d,p,dt){
   const q=d.boss,id=q.idCrypt;
   if(q.hp<=0){
     if(o.trial&&!o.trial.chain)return true;
     if(!d.transition){d.fx=[];run.threats=[];d.transition=id===2?2.25:1.1;sample("boom");announce(["封印解除","封印解除","生贄の儀式　破壊神召喚","破壊神消滅"][id],d.transition)}
     d.transition-=dt;
     if(d.transition<=0){if(id===3)return true;start(o,d,id<2?2:3)}
     return false
   }
   d.age+=dt;q.hit-=dt;q.armored=false;
   if((d.cd-=dt)<=0)cast(d,q,p);
   if(id===0&&!q.air&&d.skill!==2&&distance(q,p)>90){const v=pos(q,aim(q,p),dt*83);Object.assign(q,v)}
   if(id>=2&&d.cd<.52&&d.skill!==(id===2?6:4)){q.x+=Math.sign(p.x-q.x)*dt*52;q.y+=Math.sign(p.y-q.y)*dt*35}
   for(const f of d.fx){
     const {kind:k,r,a}=f;
     f.t+=dt;
     if(f.t<0){
       if(k==="dive"&&f.t<-.64){f.x=p.x;f.y=p.y}
       continue
     }
     if(!f.began){
       f.began=true;
       if(k==="dive"){q.air=false;q.x=f.x;q.y=f.y}
       if(["rain","sun","dive"].includes(k))sample("boom",.18,.12)
     }
     if(f.speed){
       if(f.turn)f.a+=clamp(Math.sin(aim(f,p)-a)*3,-2,2)*dt;
       Object.assign(f,pos(f,f.a,f.speed*dt))
     }
     if(k==="dash"){
       q.x=clamp(f.x,-293,293);q.y=clamp(f.y,-187,187);
       if(q.x!==f.x||q.y!==f.y){f.x=q.x;f.y=q.y;f.t=f.life}
       q.armored=f.style===2;
       if(!(f.pulse>f.t)){
         f.pulse=f.t+.065;
         if(f.style===1)d.fx.push({kind:"fire",x:f.x,y:f.y,t:0,life:1.9,r:28,power:11});
         if(f.style===2)for(const s of [-1,1])d.fx.push({kind:"rock",x:f.x,y:f.y,t:0,life:2,r:10,a:a+s*1.55,speed:163,power:12})
       }
       if(f.t>=f.life&&f.style===3)d.fx.push({kind:"crush",x:q.x,y:q.y,t:-.33,delay:.33,life:.36,r:108,power:22})
     }
     const gap=distance(f,p);
     if(k==="well"&&gap>2&&gap<260&&!p.evadeSafe)Object.assign(p,pos(p,aim(p,f),Math.min(gap,102*dt)));
     if(k==="soul"){
       if(gap<26){f.t=f.life;continue}
       Object.assign(f,pos(f,aim(f,q),distance(f,q)*dt/Math.max(dt,f.life-f.t)));
       if(f.t>=f.life)q.hp=Math.min(q.maxHp,q.hp+q.maxHp*.025)
     }
     if(k==="split"&&f.t>=f.life)for(let j=0;j<20;j++)d.fx.push({kind:"shard",x:f.x,y:f.y,t:0,life:2.6,a:j*tau/20,speed:185,r:8,power:13});
     const len=f.len?clamp((p.x-f.x)*Math.cos(a)+(p.y-f.y)*Math.sin(a),0,f.len):0;
     if(f.power&&distance(len?pos(f,a,len):f,p)<=r+6&&hurt(f.power,undefined,p,true)&&k==="stab")p.frost=1.6*(1-(o.stats.control||0))
   }
   d.fx=d.fx.filter(f=>f.t<f.life);
   return false
 }

 function body(q){
   const d=run.op.depth,id=q.idCrypt,k=d.skill,t=d.age;
   if(q.air)return;
   let sheet=id,row=0,col=0;
   if(id>=2){
     sheet=id===2?2:4;col=Math.floor(run.t*6)%5;
     if(id===2&&k>=4&&t<1.85){sheet=3;row=k-4;col=Math.min(4,Math.floor(t*3))}
     if(id===3&&k>=0){
       sheet=k<3?5:6;row=k%3;col=Math.min(4,Math.floor(t*(k===4?1.75:3.5)));
       if(t>2.2&&k!==4){sheet=4;row=0;col=0}
     }
     if(q.hp<=0){sheet=id===2?3:6;row=id===2?3:2;col=clamp(4-Math.floor(d.transition*(id===2?2:4)),0,4)}
   }
   const image=frames.get(sheet*100+row*10+col),w=[92,114,117,155][id];
   ctx.save();ctx.translate(Math.round(q.x),Math.round(q.y+3*Math.sin(run.t*5)-(id===3&&k===4&&t<2.1?24:0)));
   ctx.imageSmoothingEnabled=false;
   if(id===1&&d.fx.some(f=>f.kind==="dash"&&f.t>=0))ctx.rotate(.18*Math.sin(t*50));
   if(image?.naturalWidth)ctx.drawImage(image,-w/2,-w*.55,w,id===0?w*1.25:w);
   else pixelRing(0,0,31,"#ffd679",5);
   if(q.armored)pixelRing(0,0,52,"#ffc358",4);
   ctx.restore()
 }
 function sigil(x,y,r,c){
   pixelRing(x,y,r,c,2);
   for(let i=0;i<6;i++){
     const a=pos({x,y},run.t+i*tau/6,r),b=pos({x,y},run.t+(i+2)*tau/6,r);
     pixelLine(a.x,a.y,b.x,b.y,c,2)
   }
 }
 function missile(x,y,a,z,c){
   ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(z,z);
   plot(-15,0,13,5,c);plot(-11,0,9,3,"#fffbb0");plot(0,0,19,11,"#201329");plot(0,-2,16,4,"#857093");
   for(let i=0;i<5;i++){plot(10+i*2,0,2,10-i*2,c);plot(-5-i,0,2,10+i*2,"#783f91")}
   plot(5,0,2,10,"#ffd17a");plot(0,0,4,4,c);ctx.restore()
 }
 function paint(d){
   const q=d.boss,id=q.idCrypt;
   if(d.transition){body(q);sigil(q.x,q.y,67+9*Math.sin(run.t*6),"#ff315e");return}
   for(const f of d.fx){
     const {x,y,a,r,t,kind:k}=f,warn=t<0;
     const c=k==="dive"||k==="fork"||k==="stab"?"#46f4ff":id===2?"#df75ff":"#ff6436";
     if(k==="dash"&&!warn){for(let i=1;i<=6;i++){const v=pos(f,a+Math.PI,i*12);plot(v.x,v.y,31-i*3,31-i*3,f.style===2?"#c2a58099":"#ff632799")}}
     if(k==="dash"||f.len||warn&&(k==="rocket"||k==="fork")){
       const end=pos(f,a,f.len||f.speed*(k==="dash"?.54:1.8));
       if(warn||f.len){
         pixelLine(x,y,end.x,end.y,c+"42",f.len?r*2:20);
         pixelLine(x,y,end.x,end.y,c,warn?2:9);
         if(!warn)pixelLine(x,y,end.x,end.y,"#fff4af",4);
         if(k==="laser"||k==="rocket")sigil(x,y,19,c);
         if(k==="flame"&&!warn)for(let j=1;j<=19;j++){const v=pos(f,a,j*18);plot(v.x,v.y+Math.sin(j+run.t*30)*8,12,14,"#ffbb43")}
       }
       if(k!=="stab"||warn)continue
     }
     if(k==="fork"||k==="stab"){
       const tip=pos(f,a,k==="stab"?f.len:0);
       ctx.save();ctx.translate(tip.x,tip.y);ctx.rotate(a);plot(-23,0,52,4,"#ce964b");
       for(let i=-1;i<=1;i++){plot(-7,i*7,17,3,c);plot(-14,i*4,3,8,"#ffe3ae")}ctx.restore()
     }else if(k==="rocket"||k==="rise"||k==="split")missile(x,y,a,1.2,c);
     else if(k==="soul"){pixelRing(x,y,13,"#d599ff",6);plot(x,y,15,14,"#e7c1ff");plot(x,y,10,4,"#441155")}
     else if(k==="rock"||k==="shard"){plot(x,y,r*2,r*2,k==="rock"?"#9b6b50":c);plot(x-2,y-3,r,5,"#fff8ca")}
     else if(k==="fire"){for(let j=-2;j<=2;j++){const h=18+10*Math.sin(j+run.t*19);plot(x+j*9,y-h/2,10,h,c);plot(x+j*9,y,7,12,"#ffdf53")}}
     else{
       pixelRing(x,y,r,c,3);
       if(warn)pixelRing(x,y,Math.max(2,r*(1+t/f.delay)),c+"a0",2);
       if(k==="rain"&&warn)missile(x,y+Math.max(-185,t*235),Math.PI/2,r>100?4:1.35,c);
       if(k==="crush"&&!warn)for(let i=0;i<10;i++){let v=f;for(let j=1;j<=5;j++){const u=pos(f,i*.628+.09*Math.sin(j*4+i),r*j/5);pixelLine(v.x,v.y,u.x,u.y,"#351425",9);pixelLine(v.x,v.y,u.x,u.y,"#ffac48",3);v=u}}
       if(k==="well"||k==="sun"){
         const radius=k==="sun"?49:34;
         ctx.beginPath();ctx.arc(x,y,radius,0,tau);ctx.fillStyle="#080514";ctx.fill();
         sigil(x,y,radius+4,c);
         for(let j=0;j<48;j++){const v=pos(f,run.t*3+j*.34,radius+j*1.5);plot(v.x,v.y,6,4,c)}
       }
       if(!warn&&k!=="well")for(let j=0;j<32;j++){
         const v=pos(f,j*.196,r*t/f.life),u=pos(f,j*.196,r*t/f.life*.55);
         pixelLine(u.x,u.y,v.x,v.y,j%2?c:"#fff3b7",5)
       }
     }
   }
   ctx.fillStyle="#120c21";ctx.fillRect(q.x-93,q.y-91,186,25);
   ctx.fillStyle="#ffcc74";ctx.fillRect(q.x-90,q.y-72,180*Math.max(0,q.hp/q.maxHp),4);
   ctx.textAlign="center";ctx.font="bold 13px sans-serif";ctx.fillStyle="#fff3cb";
   ctx.fillText((id===1&&q.hp<=q.maxHp*.5?"激昂　":"")+(id===3&&d.skill===4&&d.age>2.56?"反動・攻撃好機":skills[id][d.skill]||"出現"),q.x,q.y-76)
 }
 return {start,tick,paint,body,load,names,skills}
})();
