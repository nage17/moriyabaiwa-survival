"use strict";
const crypt=(()=>{
 const names=["二浪受験海洋獣 モズクイズミ","右腕に羽生えてるし右翼かもしれない共産色の巨人","暗黒魔術師「金正恩」","破壊神アドルフ・ヒトラー"];
 const skills=[["モリ投げ","深海潜行","モリ突き"],["通常突進","火炎突進","岩石突進"],["魔導ミサイル","四連一斉発射","暗黒重力場","ミサイル豪雨","六芒封殺陣","分裂魔導弾","終末奥義・天罰"],["電撃戦","焦土の咆哮","冥界報復弾","暗黒再生","千年帝国の崩壊"]];
 names.push("布施神（ぬのほどこしん）");skills.push(eight.names);
 const tau=2*Math.PI,aim=(q,p)=>Math.atan2(p.y-q.y,p.x-q.x),pos=(q,a,r)=>({x:q.x+r*Math.cos(a),y:q.y+r*Math.sin(a)});
 // Use the current stage for revisited vaults as well as local guardians.
 const guardianHp=[3300,6000,11000,20000,32000,45000,72000,105000,145000,190000,240000,275000,310000,350000,400000,460000];
 const frames=new Map(),trident=new Image();
 // Pre-render the luminous rim once at double gameplay resolution.
 let thrown;
 trident.onload=()=>{
   thrown=document.createElement("canvas");
   thrown.width=64;thrown.height=274;
   const pen=thrown.getContext("2d");
   pen.imageSmoothingQuality="high";
   for(const [x,y] of [[2,4],[6,4],[4,2],[4,6]])pen.drawImage(trident,x,y,56,266);
   pen.globalCompositeOperation="source-in";
   pen.fillStyle="#77edffbb";pen.fillRect(0,0,64,274);
   pen.globalCompositeOperation="source-over";
   pen.drawImage(trident,4,4,56,266);
 };
 function load(){
   if(frames.size)return;eight.load();
   for(const [key,src] of Object.entries(cryptArt)){const im=new Image();im.src=src;frames.set(Number(key),im)}
 }
 // A short burst gets through in full. Sustained attacks meet the seal
 // until the rite ends. Damage never stops and the pool is per boss.
 const opening=30000;
 function sealedHit(q,amount){
   if(q.exposed)return amount*1.25;
   const direct=Math.min(q.opening,amount);
   q.opening-=direct;
   return direct+(amount-direct)*.08;
 }
 function start(o,d,id){
   load();
   if(id>=2)spawnEnemy(0,190,0);
   const q=d.boss=run.enemies.at(-1);
   const hp=id>=2?[1800000,1750000,480000][id-2]:
     Math.round(guardianHp[o.i]*(1+.08*o.leg)*[.82,.92][id]);
   Object.assign(q,{x:0,y:-92,warden:true,idCrypt:id,hp,maxHp:hp,air:false,hit:0,type:{...q.type,size:[30,34,24,36][id],speed:0,name:names[id]}});
   if(id===2||id===3)Object.assign(q,{opening,exposed:false,recovered:0});
   syncMusic();
   if(id===4)eight.init(q,d);
   if(o.trial?.hot&&o.trial.id===id)q.hp=Math.ceil(q.maxHp*.5)-1;
   Object.assign(d,{fx:[],next:0,cd:1,age:0,transition:0,skill:-1});
   if(id!==4)announce(names[id]+(id===2||id===3?"　奥義の直後に結界が崩れる！":""),2);sample("nova")
 }
 // Each cycle ends in the ultimate, leaving a predictable counter window.
 const rotations={
   2:[[0,1,2,3,4,5,6],[5,3,0,4,2,1,6],[1,4,3,5,2,0,6]],
   3:[[0,1,2,3,4],[2,1,3,0,4],[1,0,3,2,4]]
 };
 function cast(d,q,p){
   const id=q.idCrypt,n=d.next++,count=skills[id].length;
   const order=rotations[id]?.[Math.floor(n/count)%3];
   const k=d.skill=order?order[n%count]:n%count,a=aim(q,p),hot=q.hp<=q.maxHp*.5;
   d.age=0;d.cd=[2.15,hot?1.38:1.7,hot?1.64:1.98,hot?1.92:2.36][id];
   const add=(kind,at,delay,life,r,power,extra={})=>d.fx.push({kind,x:at.x,y:at.y,t:-delay,delay,life,r,power:id>=2?Math.round(power*(hot?1.95:1.6)):power,a,...extra});
   const drop=(at,delay,r)=>add("rain",at,delay,.3,r,r>100?38:15);
   const dash=(kind,delay,speed)=>add("dash",q,delay,.54,33,19,{speed,style:kind,turn:id===1&&hot&&kind===0});
   if(id===0){
     if(!k)for(let i=-1;i<=1;i++)add("fork",q,.6,1.9,14,14,{a:a+i*.32,speed:310});
     if(k===1){q.air=true;add("dive",p,1.55,.33,89,23);d.cd=2.04}
     if(k===2)add("stab",q,.43,.25,18,13,{len:158})
   }else if(id===1)dash(k,hot?.5:.65,hot&&k?940:718);
   else if(id===2){
     if(k===0)for(let i=-1;i<=1;i++)add("rocket",{x:p.x+(p.x>0?-500:500),y:p.y+i*68},.75,2.3,15,17,{a:p.x>0?0:Math.PI,speed:495});
     if(k===1||k===3){
       const count=k===1?4:15;
       for(let i=0;i<count;i++){
         const v=i?pos(p,i*2.4,70+(i*47)%220):p;
         drop({x:clamp(v.x,-925,925),y:clamp(v.y,-625,625)},k===1?1.22:.83+i*.105,k===1?60:43);
         if(k===1)add("rise",q,0,.58,0,0,{a:-Math.PI/2+(i-1.5)*.35,speed:420})
       }
     }
     if(k===2)add("well",p,.65,2.6,40,14);
     if(k===4)for(let i=0;i<6;i++){const v=pos(p,a+i*tau/6,294);add("laser",v,1.08,.55,10,21,{len:590,a:aim(v,p)})}
     if(k===5)add("split",q,.45,.68,17,15,{speed:Math.min(760,distance(p,q)/.68)});
     if(k===6){drop(p,1.95,177);d.cd=3.5}
   }else{
     q.facing=Math.cos(a)<0?-1:1;
     if(k===0)dash(3,.68,1320);
     if(k===1){for(let j=-3;j<=3;j++)add("flame",q,.94,1.15,25,16,{a:a+j*.146,len:540,lane:j})}
     if(k===2)for(let i=-3;i<=3;i++){
       const launch=.48+Math.abs(i)*.105;
       add("rain",{x:clamp(p.x+i*104,-920,920),y:clamp(p.y+Math.sin(i*4)*95,-620,620)},launch+1.32,.33,83,21,
         {origin:{x:q.x+i*38,y:q.y-57+Math.abs(i)*8},launch})
     }
     if(k===3)announce("亡霊に触れて魂の吸収を阻止",1.8);
     if(k===3)for(let i=0;i<5;i++)add("soul",pos(q,i*tau/5,228),.46,1.95,12,0);
     if(k===4){add("sun",p,2.15,.42,324,42);d.cd=3.8}
   }
 }
 function tick(o,d,p,dt){
   const q=d.boss,id=q.idCrypt;
   if(q.hp<=0){
     if(id===4)playFuseCry();
     if(id===4||(o.trial?!o.trial.chain:!d.hiddenBoss))return true;
     if(!d.transition){d.fx=[];run.threats=[];d.transition=id===2?2.25:1.1;sample("boom");announce(["封印解除","封印解除","生贄の儀式　破壊神召喚","破壊神消滅"][id],d.transition)}
     d.transition-=dt;
     if(d.transition<=0){if(id===3)return true;start(o,d,id<2?2:3)}
     return false
   }
   d.age+=dt;q.hit-=dt;q.armored=false;
   d.cd-=dt;if(id===4)eight.act(d,q,p,dt);else if(d.cd<=0)cast(d,q,p);
   if(id===2||id===3){
     q.exposed=id===2?d.skill===6&&d.age>=2.25:d.skill===4&&d.age>=2.57;
     q.opening=Math.min(opening,q.opening+dt*20000);
   }
   if(id===0&&!q.air&&d.skill!==2&&distance(q,p)>90){const v=pos(q,aim(q,p),dt*83);Object.assign(q,v)}
   if(id===3&&d.fx.some(f=>f.kind==="flame"||f.kind==="dash"||f.kind==="crush")){ /* planted attack */ }else if(id!==4&&id>=2&&distance(p,q)>270&&!d.fx.some(f=>f.kind==="dash"||f.kind==="flame")&&d.skill!==(id===2?6:4)){Object.assign(q,pos(q,aim(q,p),dt*(id===2?154:201)))}else if(id!==4&&id>=2&&d.cd<.52&&d.skill!==(id===2?6:4)){q.x+=Math.sign(p.x-q.x)*dt*52;q.y+=Math.sign(p.y-q.y)*dt*35}
   for(const f of d.fx){
     const {kind:k,r,a}=f;
     f.t+=dt;
     if(f.t<0){
       if(k==="dive"&&f.t<-.64){f.x=p.x;f.y=p.y}
       continue
     }
     if(!f.began){
       f.began=true;if(k==="halo")eight.halo(f,p);
       if(f.origin)sample("boom",.2,.12);
       if(k==="dive"){q.air=false;q.x=f.x;q.y=f.y}
       if(!f.origin&&["rain","sun","dive"].includes(k))sample("boom",.18,.12)
     }
     if(f.speed){
       if(f.turn)f.a+=clamp(Math.sin(aim(f,p)-a)*3,-2,2)*dt;
       Object.assign(f,pos(f,f.a,f.speed*dt))
     }
     if(k==="dash"){
       q.x=clamp(f.x,-910,910);q.y=clamp(f.y,-610,610);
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
       if(f.t>=f.life){
         const heal=Math.min(q.maxHp-q.hp,q.maxHp*.005,Math.max(0,q.maxHp*.12-q.recovered));
         q.hp+=heal;q.recovered+=heal;
       }
     }
     if(k==="split"&&f.t>=f.life)for(let j=0;j<20;j++)d.fx.push({kind:"shard",x:f.x,y:f.y,t:0,life:2.6,a:j*tau/20,speed:305,r:8,power:24});
     const len=f.len?clamp((p.x-f.x)*Math.cos(a)+(p.y-f.y)*Math.sin(a),0,f.len):0;
     if(f.power&&distance(len?pos(f,a,len):f,p)<=r+6&&hurt(f.power,undefined,p,true)&&k==="stab")p.frost=1.6*(1-(o.stats.control||0))
   }
   d.fx=d.fx.filter(f=>f.t<f.life);
   return false
 }

 function body(q){
   const d=run.op.depth,id=q.idCrypt,k=d.skill,t=d.age;
   if(id===3)return abyss.body(q,d,frames);
   if(id===4)return eight.body(q);if(q.air)return;
   let sheet=id,row=0,col=0;
   if(id>=2){
     sheet=id===2?2:4;col=Math.floor(run.t*6)%5;
     if(id===2&&k>=4&&t<1.85){sheet=3;row=k-4;col=Math.min(4,Math.floor(t*3))}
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
   const gold="#ffc566",white="#fff8cd",dark="#190f27";
   for(let i=0;i<9;i++)plot(-12-i*2,0,3,Math.max(2,10-i+2*Math.sin(i+run.t*37)),i<4?white:c);
   for(let i=0;i<6;i++){
     plot(-10+i,0,2,23-i*2,dark);plot(-10+i,0,1,19-i*2,c);
     plot(10+i*2,0,2,13-i*2,dark);plot(10+i*2,0,2,10-i*2,c)
   }
   plot(0,0,22,14,dark);
   ["#e7dafa","#988fae","#564966","#382743","#685578"].forEach((col,i)=>plot(0,i*2-4,20,2,col));
   for(const j of [-8,7]){plot(j,0,3,12,dark);plot(j,0,1,11,gold)}
   plot(0,0,9,7,dark);plot(0,0,5,5,c);plot(-1,-1,2,2,white);ctx.restore()
 }
 function plume(x,y,s,c){
   for(let j=0;j<7;j++){
     const w=Math.ceil(s*Math.sqrt(1-(j-3)**2/12));
     plot(x,y+(j-3)*s*.28,w*2,Math.ceil(s*.32),j===6?"#631f44":j===0?"#fff2b0":c);
     plot(x-s*.15,y+(j-3)*s*.28,w*1.24,Math.ceil(s*.32),j<4?"#fff6c4":"#ffad45")
   }
 }
 function battery(f,c){
   const u=clamp((f.t+1.32)/1.32,0,1),o=f.origin;
   const point=v=>({x:o.x+(f.x-o.x)*v,y:o.y+(f.y-o.y)*v-1040*v*(1-v)});
   if(!u){sigil(o.x,o.y+24,20,c);missile(o.x,o.y,-Math.PI/2,1.35,c);return}
   const v=point(u),a=aim(v,point(u+.001));
   for(let j=10;j>0;j--){
     const b=point(Math.max(0,u-j*.012));
     plot(b.x,b.y,5+j,5+j,j>4?"#a898ae80":"#ffa64e")
   }
   plot(v.x,o.y+(f.y-o.y)*u,16,6,"#090518aa");
   missile(v.x,v.y,a,1.4,c)
 }
 function paint(d){
   const q=d.boss,id=q.idCrypt;
   if(d.transition){body(q);sigil(q.x,q.y,67+9*Math.sin(run.t*6),"#ff315e");return}
   for(const f of d.fx){
     const {x,y,a,r,t,kind:k}=f,warn=t<0;
     if(id===3){abyss.paint(f,q);if(f.origin&&warn)battery(f,"#ff6737");continue}
     if(id===4&&eight.fx(f,run.player))continue;
     const c=k==="dive"||k==="fork"||k==="stab"?"#46f4ff":id===2?"#df75ff":"#ff6436";
     if(k==="dash"&&!warn){for(let i=1;i<=6;i++){const v=pos(f,a+Math.PI,i*12);plot(v.x,v.y,31-i*3,31-i*3,f.style===2?"#c2a58099":"#ff632799")}}
     if(k==="dash"||f.len||warn&&(k==="rocket"||k==="fork")){
       const end=pos(f,a,f.len||f.speed*(k==="dash"?.54:1.8));
       if(warn||f.len){
         pixelLine(x,y,end.x,end.y,c+"42",f.len?r*2:20);
         pixelLine(x,y,end.x,end.y,c,warn?2:9);
         if(!warn){
           pixelLine(x,y,end.x,end.y,"#fff4af",4);
           if(k==="laser")for(let j=0;j<32;j++){
             const v=pos(f,a,(j*19+run.t*330)%f.len);
             const b=pos(v,a+Math.PI/2,Math.sin(j*.7+run.t*16)*9);
             plot(b.x,b.y,4,4,"#ffe6ff")
           }
         }
         if(k==="laser"||k==="rocket")sigil(x,y,19,c);
         if(k==="flame"&&!warn)for(let j=1;j<=19;j++){const v=pos(f,a,j*f.len/19);plume(v.x,v.y+Math.sin(j+run.t*30)*8,6+j*.64,j%3?c:"#ffac29")}
       }
       if(k!=="stab"||warn)continue
     }
     if(k==="fork"||k==="stab"){
       const tip=pos(f,a,k==="stab"?f.len:0);
       ctx.save();ctx.translate(tip.x,tip.y);
       if(k==="fork"&&thrown){
         // The collision centre follows the prongs, not the middle of the shaft.
         ctx.rotate(a+Math.PI/2);ctx.imageSmoothingEnabled=true;
         ctx.drawImage(thrown,-16,-26,32,137);
         ctx.restore();continue
       }
       ctx.rotate(a);plot(-23,0,52,4,"#ce964b");
       for(let i=-1;i<=1;i++){plot(-7,i*7,17,3,c);plot(-14,i*4,3,8,"#ffe3ae")}ctx.restore()
     }else if(k==="rocket"||k==="rise"||k==="split")missile(x,y,a,1.2,c);
     else if(k==="soul"){pixelRing(x,y,13,"#d599ff",6);plot(x,y,15,14,"#e7c1ff");for(const s of [-1,1])plot(x+s*4,y-1,4,5,"#441155");for(let j=0;j<6;j++)plot(x+Math.sin(run.t*12+j)*4,y+7+j*3,12-j*2,3,"#b271ee")}
     else if(k==="rock"||k==="shard"){plot(x,y,r*2,r*2,k==="rock"?"#9b6b50":c);plot(x-2,y-3,r,5,"#fff8ca")}
     else if(k==="fire"){for(let j=-2;j<=2;j++){const h=18+10*Math.sin(j+run.t*19);plot(x+j*9,y-h/2,10,h,c);plot(x+j*9,y,7,12,"#ffdf53")}}
     else{
       pixelRing(x,y,r,c,3);
       if(warn)pixelRing(x,y,Math.max(2,r*(1+t/f.delay)),c+"a0",2);
       if(k==="rain"&&warn){
         if(f.origin)battery(f,c);
         else if(t>-.78)missile(x,y+t*452,Math.PI/2,r>100?4:1.35,c)
       }
       if(!warn&&["rain","sun","crush","dive"].includes(k)){
         const u=t/f.life;
         for(let j=0;j<14;j++){
           const b=pos(f,j*2.4,r*(.22+.55*u)*(1-j/22));
           plume(b.x,b.y,Math.max(2,r*.23*(1-u*.8)),c)
         }
       }
       if(k==="crush"&&!warn)for(let i=0;i<10;i++){let v=f;for(let j=1;j<=5;j++){const u=pos(f,i*.628+.09*Math.sin(j*4+i),r*j/5);pixelLine(v.x,v.y,u.x,u.y,"#351425",9);pixelLine(v.x,v.y,u.x,u.y,"#ffac48",3);v=u}}
       if(k==="well"||k==="sun"){
         const radius=k==="sun"?49:34;
         ctx.beginPath();ctx.arc(x,y,radius,0,tau);ctx.fillStyle="#080514";ctx.fill();
         sigil(x,y,radius+4,c);
         for(let j=0;j<48;j++){const v=pos(f,run.t*3+j*.34,radius+j*1.5);plot(v.x,v.y,6,4,c);const u=pos(f,run.t*3+j*.34-.17,radius+j*1.5);pixelLine(v.x,v.y,u.x,u.y,j%3?c:"#ffe2a6",3)}
       }
       if(!warn&&k!=="well")for(let j=0;j<32;j++){
         const v=pos(f,j*.196,r*t/f.life),u=pos(f,j*.196,r*t/f.life*.55);
         pixelLine(u.x,u.y,v.x,v.y,j%2?c:"#fff3b7",5)
       }
     }
   }
 }
 function hud(d){
   const q=d.boss,id=q.idCrypt,seal=id===2||id===3;
   const rage=(id===1||id===4)&&q.hp<=q.maxHp*.5;
   hudValue(ui["boss-name"],"textContent",q.type.name+(rage?"【激昂】":""));
   hudValue(ui["boss-hp"],"max",q.maxHp);
   hudValue(ui["boss-hp"],"value",q.hp);
   const left=id===4&&q.last?q.linked.filter(e=>e.hp>0).length+"体残存　":"";
   hudValue(ui["crypt-action"],"textContent",left+(q.exposed?"結界崩壊　攻撃好機！":skills[id][d.skill]||"出現"));
   const bar=ui["crypt-seal"];
   hudValue(bar,"hidden",!seal);
   if(seal){
     hudValue(bar,"className",q.exposed?"open":"");
     hudValue(bar,"value",q.exposed?clamp(d.cd/1.25,0,1):q.opening/opening)
   }
 }
 const portrait=id=>{load();return id===4?eight.icons[0]:frames.get([0,100,200,400][id])};
 return {start,tick,paint,body,hud,load,portrait,names,skills,trident,sealedHit}
})();

 // Destruction arts. Poses follow the live attack clock, including early wall impacts.
const abyss=(()=>{
 const {sin,cos,PI,round}=Math, tau=PI*2;
 const cache=new Map();
 function tile(name,rows,palette){
   if(!cache.has(name)){
     const c=document.createElement("canvas");c.width=rows[0].length;c.height=rows.length;
     const g=c.getContext("2d");
     rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(v!=="."){g.fillStyle=palette[+v];g.fillRect(x,y,1,1)}}));
     cache.set(name,c)
   }
   return cache.get(name)
 }
 const heat=["#461730","#882039","#e4381a","#ff7321","#ffbc35","#fff69c","#fffef2"];
 const fire=()=>tile("fire",[
 "....2.....2...........",".....22....2222.......","..2....2332.23332.....",
 "....22223333344332....","2233333344444555432...","...33444445555555432..",
 ".....2334455566665432.","..2333445556666665432.","334445555556666655432.",
 "...23333445555554432..","......2333344444332...","...23332..2333322.....",
 "..22.....222.........."],heat);
 const ghost=()=>tile("ghost",[
 ".....33333.....","...33555543....","..3455555543...","..35545545543..",
 ".345433334543..",".344011110443..",".343000300033..","..33001310032..",
 "..23333233332..","...232101232...","..3223101322...","..32.21212.23..",
 ".32..21.12..2..","..2..1...2..1.."],["#130d23","#54258b","#a33bec","#e08cff","#ffd5fc","#ffffff"]);
 function stamp(im,x,y,w,h){
   ctx.drawImage(im,round(x-w/2),round(y-h/2),round(w),round(h))
 }
 function body(q,d,frames){
   const t=d.age,k=d.skill,crush=d.fx.find(f=>f.kind==="crush");
   let key=400+Math.floor(run.t*6)%5,y=sin(run.t*5)*3,s=172,tilt=0;
   if(q.hp<=0)key=620+clamp(4-Math.floor(d.transition*4.5),0,4);
   else if(k===0){
     key=crush?(crush.t<0?503:504):t<.42?500:t<.68?501:t<1.23?502:504;
     if(key===502){s=194;tilt=clamp(Math.sin(d.fx.find(f=>f.kind==="dash")?.a||0)*q.facing,-.55,.55)}
     if(crush)y=crush.t<0?-32*sin(-crush.t*PI/.33):10*(1-crush.t/.36)
   }else if(k===1){
     key=t<.31?510:t<.65?511:t<.94?512:t<2.09?513:514;
     if(key===513){tilt=.035*sin(t*38);s+=4*sin(t*32)}
   }else if(k===2){
     key=t<.22?600:t<.48?601:t<.94?503:410+Math.floor(t*7)%5;
     y+=t<.48?0:Math.max(0,1-(t-.48)*2)*6
   }else if(k===3){
     key=t<.46?600:t<.8?601:t<1.35?602:t<1.94?603:604;
     y-=12*sin(Math.min(PI,t*1.4))
   }else if(k===4){
     key=t<.42?610:t<1.18?611:t<2.15?612:t<2.57?613:614;
     y-=t<2.15?Math.min(1,t*2)*42:0;
     if(q.exposed)s=159
   }
   const im=frames.get(key);
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(round(q.x),round(q.y));
   for(let j=-3;j<=3;j++)plot(0,56+j*3,96-j*j*8,3,"#10081788");
   ctx.scale(q.facing||1,1);ctx.translate(0,round(y-8));ctx.rotate(tilt);
   if(im?.naturalWidth)stamp(im,0,0,s,s);else pixelRing(0,0,35,"#ffbb54",4);
   ctx.restore()
 }
 // Pixel clusters with a hot rim, then a broken crust as the plume cools.
 function cloud(frame){
   const name="ash"+frame;
   if(cache.has(name))return cache.get(name);
   const c=document.createElement("canvas");c.width=c.height=49;
   const g=c.getContext("2d");
   for(let y=-24;y<=24;y++)for(let x=-24;x<=24;x++){
     const a=Math.atan2(y,x),r=Math.hypot(x,y);
     const lobe=sin(a*7+frame*.34)+.68*cos(a*11-frame*.52)+.34*sin(x*2+y*3);
     const v=20-r+lobe*2.5;
     if(v<0||frame>4&&v>26-frame*3+lobe)continue;
     const n=v*.35+1+sin(x*.55+frame)*cos(y*.5)*1.7-frame*.37;
     g.fillStyle=heat[clamp(Math.floor(n),0,6)];g.fillRect(x+24,y+24,1,1)
   }
   cache.set(name,c);return c
 }
 function blast(r,u,stone){
   const edge=r*Math.sqrt(u),frame=Math.floor(u*8);
   ctx.globalAlpha=1-u*u;
   for(let j=0;j<14;j++){
     const a=j*tau/14,b=edge*(.69+.3*sin(j*72)**2),x=cos(a),y=sin(a);
     if(stone){
       pixelLine(0,0,x*b*.58,y*b*.58,"#321324",10);
       pixelLine(x*b*.58,y*b*.58,x*b-y*8,y*b+x*8,"#ff8f35",4);
       plot(x*b,y*b-29*sin(PI*u),10,11,"#382137");plot(x*b-2,y*b-3-29*sin(PI*u),7,4,"#ffbc68")
     }else{
       pixelLine(x*b*.68,y*b*.68,x*b,y*b,j%2?"#ff8a25":"#ffde79",4);
       if(j%2)stamp(cloud(frame),x*b*.56,y*b*.56,edge*.86,edge*.86)
     }
   }
   pixelRing(0,0,round(edge),u<.5?"#ffeb93":"#e54929",5);
   const s=10+edge*(stone?.82:1.25);stamp(cloud(frame),0,0,s,s)
 }


 function paint(f,q){
   const {x,y,a,r,t,kind:k}=f,u=t<0?1+t/f.delay:clamp(t/f.life,0,1);
   ctx.save();ctx.translate(round(x),round(y));ctx.imageSmoothingEnabled=false;
   if(k==="dash"||k==="flame"){
     ctx.rotate(a);
     const len=f.len||f.speed*f.life;
     if(t<0){
       ctx.fillStyle="#ff441c28";ctx.fillRect(0,-r,len,r*2);
       if(!f.lane||Math.abs(f.lane)===3){
         for(let i=0;i<6;i++){
           const p=len*(i+u)/6;
           for(const side of [-1,1])pixelLine(p-10,side*7,p,0,"#ffbf75",3)
         }
       }
       for(const side of [-1,1])if(!f.len||f.lane===3*side)pixelLine(0,side*r,len,side*r,"#ff765a",3)
     }else if(k==="dash"){
       for(let j=-3;j<=3;j++){
         const tail=60+65*(1+sin(39*t+j*6.8));
         pixelLine(-tail,j*10,-38,j*8,"#a61632",7);
         pixelLine(-tail*.85,j*10,-41,j*8,"#ffbf42",3)
       }
     }else{
       const flame=fire();
       for(let j=0;j<10;j++){
         const v=(j+(t*8+Math.abs(f.lane)*.4)%1)/10,p=30+v*485;
         const w=83+25*sin(j*75-t*20);
         stamp(flame,p,sin(j*13+t*19)*5,w,32+v*25);
         plot(p,cos(j*61+t*19)*27,7,3,"#ffb236")
       }
     }
   }else if(k==="soul"){
     const im=ghost();ctx.rotate(Math.atan2(q.y-y,q.x-x));
     for(let j=14;j>0;j--){
       const b=sin(j*.48+run.t*9)*j*.75;
       plot(-j*4,b,7,18-j,"#6a229b");plot(-j*4,b-2,5,Math.max(1,10-j*.65),"#dc7bff")
     }
     ctx.rotate(-Math.atan2(q.y-y,q.x-x));stamp(im,0,0,32,30);
     if(t<0)pixelRing(0,0,round(35-14*u),"#dd87ff",3)
   }else if(t<0){
     const sun=k==="sun";
     plot(0,0,3,32,"#ffba61");plot(0,0,32,3,"#ffba61");
     pixelRing(0,0,r,"#ff6748",4);
     pixelRing(0,0,round(r*(1-u)),"#ffca75",3);
     for(let j=0;j<(sun?24:8);j++){
       const b=t*.65+j*tau/(sun?24:8),dx=cos(b),dy=sin(b);
       pixelLine(dx*r,dy*r,dx*(r-14),dy*(r-14),"#fff3ac",4);
       if(sun)for(let i=0;i<10;i++){
         const g=b-i*.017,h=r-24-i*2;
         plot(cos(g)*h,sin(g)*h,5,5,i<3?"#ffd283":"#c22c47")
       }
     }
     if(sun){
       const size=22+u*68;
       stamp(cloud(Math.floor(run.t*10)%4),0,0,size*3,size*3);
       for(let j=-round(size);j<=size;j+=2)plot(0,j,round(2*Math.sqrt(Math.max(0,size*size-j*j))),2,"#110919");
       pixelRing(0,0,round(size),"#ff4434",4);
       for(let j=0;j<5;j++){
         const b=t*2+j*tau/5;
         for(let i=0;i<30;i++){
           const g=b-i*.035,h=size+8+i*3;
           plot(cos(g)*h,sin(g)*h,6,6,i%5?"#ff5649":"#ffde82")
         }
       }
     }
   }else blast(r,u,k==="crush");
   ctx.restore()
 }
 return {body,paint}
})();
