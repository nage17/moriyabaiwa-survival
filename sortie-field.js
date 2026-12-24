"use strict";
// Underground assignments played on foot. Key = station * 3 + kind (0 assault, 2 special).
const sortieField=(()=>{
 const {rect:R,line:L,disk:D,panel,icon:I,text:T,actor,emblem,hero,ice,ink,gold,red,white}=stationArt;
 const steel="#728796",night="#0b0610",TAU=Math.PI*2;
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),aim=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
 const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
 const works={};

 function ring(c,x,y,r,col,w=2,from=0,to=TAU){
   const n=Math.max(8,Math.ceil(r*(to-from)/w));
   for(let j=0;j<=n;j++){const a=from+(to-from)*j/n;R(c,x+r*Math.cos(a)-w/2,y+r*Math.sin(a)-w/2,w,w,col)}
 }
 function big(c,x,y,kind,t,a,col,z=2){c.save();c.translate(Math.round(x),Math.round(y));c.scale(z,z);actor(c,0,0,kind,t,a,col);c.restore()}
 function gauge(c,x,y,w,v,col){R(c,x-1,y-1,w+2,6,ink);R(c,x,y,w*clamp(v,0,1),4,col)}
 // Foes and shots shared by every assault.
 function squad(g){
   const c=g.ctx,foes=[],shots=[];
   const power=g.lab?1.2:1+Math.min(.65,run.player.level*.003+(run.player.skills[0].attack||0)*.045+(run.op.stats.power||0)*.3);
   return {foes,shots,power:power*(g.easy?1.45:1),
     add(o){const m={age:0,fire:1.2+g.rand(),max:o.hp,...o};foes.push(m);return m},
     fire(at,a,v,harm,color,damage=1,life=3){shots.push({x:at.x,y:at.y,dx:Math.cos(a)*v,dy:Math.sin(a)*v,harm,color,damage,life})},
     nearest(p,range,ok=()=>true){let best,d=range;for(const m of foes){const u=dist(p,m);if(!m.dead&&u<d&&ok(m)){best=m;d=u}}return best},
     chase(m,q,dt,speed=m.speed){const a=aim(m,q);m.x+=Math.cos(a)*speed*dt;m.y+=Math.sin(a)*speed*dt},
     kill(m){m.dead=true;g.burst(m.x,m.y,gold);sample("boom",.06)},
     step(dt,p,hit,strike){
       for(let j=shots.length-1;j>=0;j--){
         const b=shots[j];b.x+=b.dx*dt;b.y+=b.dy*dt;b.life-=dt;
         if(b.x<8||b.x>472||b.y<10||b.y>254)b.life=0;
         if(b.life>0&&b.harm){if(dist(b,p)<10){hit();b.life=0}}
         else if(b.life>0)for(const m of foes)if(!m.dead&&dist(m,b)<(m.r||13)){strike(m,b);b.life=0;break}
         if(b.life<=0)shots.splice(j,1)
       }
       for(let j=foes.length-1;j>=0;j--)if(foes[j].dead)foes.splice(j,1)
     },
     bar(m,col=red){R(c,m.x-11,m.y-(m.r||13)-5,22,3,ink);R(c,m.x-11,m.y-(m.r||13)-5,22*Math.max(0,m.hp)/m.max,2,col)},
     paint(){
       for(const b of shots){L(c,b.x,b.y,b.x-b.dx*.042,b.y-b.dy*.042,night,7);D(c,b.x,b.y,b.harm?6:4,night)}
       for(const b of shots){L(c,b.x,b.y,b.x-b.dx*.042,b.y-b.dy*.042,b.color,3);D(c,b.x,b.y,b.harm?4:2,b.harm?b.color:white)}
     }}
 }
 const edge=g=>{const s=g.int(4);return s<2?{x:s?462:18,y:30+g.int(205)}:{x:30+g.int(420),y:s===2?22:242}};

 // 1 Last transmission: hold the wandering radio circle and the telegram types itself.
 works[0]=g=>{
   g.help="青い電波の輪の中に立つと、電文が1字ずつ届く。輪の中に敵がいると止まる。10字で成功。";
   g.hint="輪に入った敵から倒す。輪は2字ごとに動く。";g.limit=85;
   const {ctx:c}=g,{p,move,hit,paint}=hero(g,240,190),s=squad(g),words=[..."灯ハマダ消エテイナイ"];
   const spots=g.shuffle([[92,74],[388,74],[240,132],[92,196],[388,196]]);
   let n=0,part=0,spawn=.6,shot=0,jam=false,at={x:240,y:132},goal=at;
   return {
     update(dt){
       move(dt,122);
       goal=n<2?goal:{x:spots[(n>>1)%5][0],y:spots[(n>>1)%5][1]};
       if(dist(at,goal)>2){const a=aim(at,goal);at={x:at.x+Math.cos(a)*88*dt,y:at.y+Math.sin(a)*88*dt}}
       jam=s.foes.some(m=>dist(m,at)<52);
       if(dist(p,at)<50&&!jam){part+=dt/(g.easy?1.6:2.3);if(part>=1){part=0;n++;sample("gem",.15,.05,1+n*.05);g.burst(at.x,at.y-20,ice);if(n===10)return g.finish(true)}}
       if((spawn-=dt)<=0&&s.foes.length<11){
         spawn=Math.max(.62,1.2-n*.055);
         s.add({...edge(g),hp:n>4?3:2,speed:46+g.int(20)+n*2,gunner:n>2&&g.int(4)===0})
       }
       for(const m of s.foes){
         s.chase(m,m.gunner?(dist(m,p)>125?p:m):g.t%6<3?at:p,dt);
         if(m.gunner&&(m.fire-=dt)<=0){m.fire=2.3;s.fire(m,aim(m,p),95,true,red)}
         if(dist(m,p)<15)hit()
       }
       if((shot-=dt)<=0){const m=s.nearest(p,150);if(m){shot=.24;s.fire(p,aim(p,m),330,false,gold,s.power);sample("beam",.04,.19)}}
       s.step(dt,p,hit,(m,b)=>{m.hp-=b.damage;if(m.hp<=0)s.kill(m)});
       g.status=jam?"妨害中　輪の中の敵を倒せ":dist(p,at)<50?"受信中　"+n+"/10":"輪の中へ　"+n+"/10"
     },
     draw(){
       const col=jam?red:ice;
       D(c,at.x,at.y,50,jam?"#ff634022":"#60e3e622");ring(c,at.x,at.y,50,col,2);
       for(let j=0;j<2;j++)ring(c,at.x,at.y,(g.t*26+j*25)%50,col+"77",2);
       I(c,"tower",at.x,at.y,col,2);
       for(const m of s.foes){I(c,"beast",m.x,m.y,m.gunner?"#b576fc":red);s.bar(m)}
       s.paint();paint();
       panel(c,116,16,248,28,"#d9c79a","#fff0c4");
       for(let j=0;j<10;j++){
         if(j<n)T(c,130+j*24.4,36,words[j],"#6e1a1c",15);
         else R(c,122+j*24.4,34,17*(j===n?part:1),2,j===n?"#1c7f86":"#a08c62")
       }
     }}
 };

 // 3 Stone guards: they only move while nobody shines a lamp on them.
 works[6]=g=>{
   g.help="石像は、灯りが当たっていない間だけ近づいてくる。体の向きを変えて照らすと止まり、自動で撃てる。10体を壊す。";
   g.hint="後ろの足音に注意。背中側に2体ためない。";g.limit=95;
   const {ctx:c}=g,{p,move,hit,paint}=hero(g,240,140),s=squad(g),goal=10,wide=g.easy?.85:.62,far=205;
   let made=0,down=0,spawn=.2,shot=0;
   const lit=m=>dist(m,p)<far&&Math.abs(turn(p.a,aim(p,m)))<wide;
   return {
     update(dt){
       move(dt,104);
       if(made<goal&&(spawn-=dt)<=0&&s.foes.length<(down<3?3:4)){
         let q;do q=edge(g);while(dist(q,p)<150);
         s.add({...q,hp:7,speed:60+made*3,r:15});made++;spawn=1.2
       }
       for(const m of s.foes){
         m.lit=lit(m);if(!m.lit){s.chase(m,p,dt);m.step=(m.step||0)+dt;if(m.step>.42){m.step=0;sample("chop",.05,.2,.7)}}
         if(dist(m,p)<18){hit();const a=aim(p,m);m.x=clamp(p.x+Math.cos(a)*105,20,460);m.y=clamp(p.y+Math.sin(a)*105,24,240)}
       }
       if((shot-=dt)<=0){const m=s.nearest(p,far,m=>m.lit);if(m){shot=.24;s.fire(p,aim(p,m),340,false,gold,s.power);sample("beam",.04,.19)}}
       s.step(dt,p,hit,(m,b)=>{m.hp-=b.damage;if(m.hp<=0){down++;s.kill(m)}});
       const back=s.foes.filter(m=>!m.lit&&dist(m,p)<95).length;
       g.status=(back?"背後に "+back+"体　":"")+"破壊 "+down+"/10";
       if(down>=goal)g.finish(true)
     },
     draw(){
       R(c,9,11,462,242,"#06050caa");
       c.save();c.globalAlpha=.2;c.fillStyle="#ffe7a0";
       for(let r=far;r>30;r-=35){c.beginPath();c.moveTo(p.x,p.y);c.arc(p.x,p.y,r,p.a-wide,p.a+wide);c.fill();c.globalAlpha=.1}
       c.restore();
       for(const m of s.foes){
         const col=m.lit?"#d8c9ac":"#585366";
         panel(c,m.x-11,m.y+6,22,9,m.lit?"#8a7d69":"#332f3c",col);
         panel(c,m.x-9,m.y-15,18,23,m.lit?"#a79a83":"#423d4d",col);
         R(c,m.x-6,m.y-9,12,5,ink);for(const u of [-4,2])R(c,m.x+u,m.y-8,3,3,m.lit?white:red);
         R(c,m.x-3,m.y-1,6,2,ink);
         if(m.hp<m.max*.6)L(c,m.x-5,m.y-14,m.x+4,m.y+4,ink,1);
         if(m.lit)s.bar(m,gold)
       }
       s.paint();paint()
     }}
 };

 // 4 Last hearth: knock coal out of the frost, carry it home before the fire dies.
 works[9]=g=>{
   g.help="敵が落とす石炭を拾い（4個まで）、中央の暖炉へ運ぶ。灯りの外では体が凍える。18個くべれば成功。";
   g.hint="2～3個ためてから戻る。火が小さい時は1個でも運ぶ。";g.limit=85;
   const {ctx:c}=g,{p,move,hit,paint}=hero(g,240,170),s=squad(g),o={x:240,y:130},coal=[];
   let heat=100,cold=0,bag=0,fed=0,spawn=.4,shot=0;
   const R0=()=>36+heat*.62;
   return {
     update(dt){
       move(dt,118-bag*7);heat-=dt*(g.easy?2.3:3.5);
       if(heat<=0)return g.finish(false,"暖炉の火が消えた");
       cold=clamp(cold+(dist(p,o)<R0()?-46:g.easy?11:17)*dt,0,100);
       if(cold>=100){cold=45;g.ifr=0;hit()}
       if((spawn-=dt)<=0&&s.foes.length<9){spawn=1.15;s.add({...edge(g),hp:3,speed:36+g.int(26)})}
       for(const m of s.foes){
         s.chase(m,p,dt);if(dist(m,o)<27)s.chase(m,o,-dt*2);
         if(dist(m,p)<15)hit()
       }
       if((shot-=dt)<=0){const m=s.nearest(p,150);if(m){shot=.23;s.fire(p,aim(p,m),330,false,gold,s.power);sample("beam",.04,.19)}}
       s.step(dt,p,hit,(m,b)=>{m.hp-=b.damage;if(m.hp<=0){s.kill(m);coal.push({x:clamp(m.x,26,454),y:clamp(m.y,30,234),t:14})}});
       for(let j=coal.length-1;j>=0;j--){
         const q=coal[j];q.t-=dt;
         if(dist(q,p)<21&&bag<4){bag++;coal.splice(j,1);sample("gem",.12,.05,.8+bag*.1)}else if(q.t<=0)coal.splice(j,1)
       }
       if(bag&&dist(p,o)<33){fed+=bag;heat=Math.min(100,heat+bag*15);bag=0;g.burst(o.x,o.y-12,gold);sample("raid",.16);if(fed>=18)return g.finish(true)}
       g.status="火 "+Math.ceil(heat)+"%　石炭 "+Math.min(18,fed)+"/18"+(bag?"　運搬 "+bag:"")
     },
     draw(){
       R(c,9,11,462,242,"#0a1c3a66");
       D(c,o.x,o.y,Math.round(R0()),"#ffb04626");D(c,o.x,o.y,Math.round(R0()*.7),"#ffb04622");ring(c,o.x,o.y,R0(),"#ffb046aa",2);
       panel(c,o.x-20,o.y-20,40,36,"#59413c","#b98a5e");R(c,o.x-12,o.y-10,24,21,ink);
       for(let j=0;j<5;j++){const h=4+heat*.11+3*Math.sin(g.t*11+j*2);R(c,o.x-11+j*5,o.y+10-h,4,h,j%2?red:gold)}
       for(let j=0;j<38;j++)R(c,(j*83+g.t*(30+j%5*9))%464+8,(j*47+g.t*(50+j%7*8))%240+12,2,2,"#d9f4ff77");
       for(const q of coal)if(q.t>3||q.t%.4>.2){D(c,q.x,q.y,7,ink);D(c,q.x,q.y,5,"#4a4452");R(c,q.x-3,q.y-3,3,2,gold);R(c,q.x+1,q.y+1,2,2,red)}
       for(const m of s.foes){I(c,"beast",m.x,m.y,ice);s.bar(m,ice)}
       s.paint();paint();
       for(let j=0;j<bag;j++)D(c,p.x-9+j*6,p.y-19,3,gold);
       if(cold>8){gauge(c,p.x-13,p.y+20,26,cold/100,cold>65?red:ice);if(cold>65)T(c,p.x,p.y-25,"凍える！",ice,11)}
     }}
 };

 // 7 Bulkhead: weld the cracks before the dock floods.
 works[18]=g=>{
   g.help="壁の穴に近づいて立ち続けると溶接できる。開いた穴が多いほど水位が上がる。12か所ふさげば成功。";
   g.hint="ひびが光った壁へ先回り。穴から出る敵は自動で撃つ。";g.limit=85;
   const {ctx:c}=g,{p,move,hit,paint}=hero(g,240,132),s=squad(g);
   const holes=[[92,34],[240,34],[388,34],[92,230],[240,230],[388,230],[30,132],[450,132]].map(([x,y])=>({x,y,state:0,t:0,weld:0}));
   let level=12,fixed=0,next=.3,shot=0;
   return {
     update(dt){
       move(dt,level>60?98:120);
       const open=holes.filter(h=>h.state===2);
       level=clamp(level+dt*(open.length?open.length*(g.easy?1.1:1.75):-4),0,100);
       if(level>=100)return g.finish(false,"浸水");
       if((next-=dt)<=0){const q=holes.filter(h=>!h.state&&h.t<=0);if(q.length&&open.length<5){const h=q[g.int(q.length)];h.state=1;h.t=1.1;h.weld=0;sample("shock",.08)}next=Math.max(2.1,3.5-fixed*.12)}
       for(const h of holes){
         h.t-=dt;
         if(h.state===1&&h.t<=0){h.state=2;h.t=1.5;sample("boom",.1);g.burst(h.x,h.y,ice)}
         if(h.state===2){
           if(h.t<=0&&s.foes.length<7){h.t=4;s.add({x:h.x,y:h.y,hp:2,speed:52+g.int(16)})}
           if(dist(h,p)<34){h.weld+=dt/(g.easy?.75:1.05);if(g.rand()<.2)g.burst(h.x,h.y,gold);sample("chop",.05,.22);
             if(h.weld>=1){h.state=0;h.t=5;fixed++;sample("gem",.15,.05,1+fixed*.03);if(fixed>=12)return g.finish(true)}}
           else h.weld=Math.max(0,h.weld-dt*.4)
         }
       }
       for(const m of s.foes){s.chase(m,p,dt);if(dist(m,p)<16)hit()}
       if((shot-=dt)<=0){const m=s.nearest(p,140);if(m){shot=.27;s.fire(p,aim(p,m),330,false,gold,s.power);sample("beam",.04,.19)}}
       s.step(dt,p,hit,(m,b)=>{m.hp-=b.damage;if(m.hp<=0)s.kill(m)});
       g.status="水位 "+Math.round(level)+"%　溶接 "+fixed+"/12"
     },
     draw(){
       const h=242*level/100,y=252-h;
       R(c,9,y,462,h,"#1c8fb055");for(let x=9;x<470;x+=8)R(c,x,y+Math.sin(x*.05+g.t*3)*2,8,3,level>70?red:"#8df0ff");
       for(const q of holes){
         panel(c,q.x-19,q.y-15,38,30,"#454c58",steel);
         for(const [u,v] of [[-15,-11],[13,-11],[-15,10],[13,10]])R(c,q.x+u,q.y+v,2,2,gold);
         if(q.state===1&&g.t%.2>.1){L(c,q.x-9,q.y-8,q.x+2,q.y,gold,2);L(c,q.x+2,q.y,q.x-3,q.y+9,gold,2);T(c,q.x,q.y+(q.y<60?31:-20),"！",gold,15)}
         if(q.state===2){
           D(c,q.x,q.y,11,ink);D(c,q.x,q.y,8,"#1c8fb0");const a=aim(q,{x:240,y:132});
           for(let j=1;j<9;j++){const u=(j*6+g.t*70)%48;D(c,q.x+Math.cos(a)*u+Math.sin(j*9)*u*.2,q.y+Math.sin(a)*u+Math.cos(j*7)*u*.2,3,j%2?white:ice)}
           ring(c,q.x,q.y,25,"#ffffff66",2);if(q.weld>0)ring(c,q.x,q.y,25,gold,4,-1.57,-1.57+TAU*q.weld)
         }
       }
       for(const m of s.foes){actor(c,m.x,m.y,"dragon",g.t,0,ice);s.bar(m)}
       s.paint();paint();gauge(c,190,17,100,level/100,level>70?red:ice)
     }}
 };

 // 8 Breakthrough: the yard scrolls by; steer through gaps and shoot a path open.
 works[21]=g=>{
   g.help="走る戦車を上下左右に動かす。砲は前へ自動で撃つ。木箱は撃って壊し、鉄の壁は切れ目を抜ける。整備廠の出口まで走りきる。";
   g.hint="右から来る壁の黄色い矢印が通り道。";g.limit=80;
   const {ctx:c}=g,{p,move,hit}=hero(g,86,132),s=squad(g),lanes=[45,103,161,219],walls=[];
   let way=0,next=.5,raid=4,shot=0,scroll=0,last=1;
   return {
     update(dt){
       const v=150+way*.55;
       move(dt,136);p.x=clamp(p.x,30,300);way+=dt*(g.easy?2.3:1.95);scroll+=v*dt;
       if((next-=dt)<=0&&way<96){
         next=Math.max(1.35,1.95-way*.006);let open=clamp(last+g.int(3)-1,0,3);last=open;
         lanes.forEach((y,j)=>{if(j!==open)walls.push({x:500,y,crate:g.rand()<.3,hp:3});else walls.push({x:500,y,gate:true})})
       }
       if((raid-=dt)<=0&&way<90){raid=3.4;s.add({x:470,y:lanes[g.int(4)],hp:5,speed:0,fire:.7,r:15})}
       for(const w of walls){
         w.x-=v*dt;
         if(!w.gate&&!w.gone&&Math.abs(w.x-p.x)<25&&Math.abs(w.y-p.y)<32){w.gone=true;hit();sample("boom",.12);g.burst(w.x,w.y,red)}
         if(w.crate&&!w.gone)for(const b of s.shots)if(!b.harm&&b.life>0&&Math.abs(b.x-w.x)<15&&Math.abs(b.y-w.y)<27){b.life=0;w.hp-=b.damage;if(w.hp<=0){w.gone=true;g.burst(w.x,w.y,gold);sample("boom",.06)}}
       }
       while(walls[0]?.x<-30)walls.shift();
       for(const m of s.foes){
         m.x-=dt*(m.x>400?60:0);m.y+=clamp(p.y-m.y,-34*dt,34*dt);
         if((m.fire-=dt)<=0){m.fire=1.9;s.fire(m,aim(m,p),150,true,red)}
         if(m.age+dt>9)m.x+=160*dt;m.age+=dt;if(m.x>490)m.dead=true;if(dist(m,p)<24)hit()
       }
       p.a=0;
       if((shot-=dt)<=0){shot=.15;s.fire({x:p.x+20,y:p.y},0,420,false,ice,s.power);sample("beam",.03,.19)}
       s.step(dt,p,hit,(m,b)=>{m.hp-=b.damage;if(m.hp<=0)s.kill(m)});
       g.status="出口まで "+Math.max(0,Math.ceil(100-way))+"%";g.score=[way/10,10];
       if(way>=100)g.finish(true)
     },
     draw(){
       R(c,9,12,462,240,"#20242e");
       for(let j=0;j<4;j++){
         const y=lanes[j];R(c,9,y-22,462,44,"#2b303c");
         for(let x=-(scroll%24);x<480;x+=24)R(c,Math.max(9,x),y-20,7,40,"#4b3a37");
         for(const u of [-13,12])R(c,9,y+u,462,3,"#8b929b")
       }
       for(const w of walls)if(!w.gone&&w.x>-20&&w.x<495){
         if(w.gate){if(w.x>120)T(c,w.x,w.y+6,"◀◀",gold,14)}
         else if(w.crate){panel(c,w.x-13,w.y-26,26,52,"#8a5533",gold);L(c,w.x-9,w.y-21,w.x+9,w.y+21,"#573119",3);L(c,w.x+9,w.y-21,w.x-9,w.y+21,"#573119",3)}
         else{panel(c,w.x-13,w.y-29,26,58,"#59606b","#aab2b8");for(let u=-21;u<24;u+=14)L(c,w.x-9,w.y+u+5,w.x+8,w.y+u-5,red,4)}
       }
       for(const m of s.foes){actor(c,m.x,m.y,"armor",g.t,Math.PI,red);s.bar(m)}
       s.paint();if(g.ifr<=0||g.t%.14>.06)actor(c,p.x,p.y,"armor",g.t,0,ice);
       if(p.dash>0)L(c,p.x-20,p.y,p.x-46,p.y,ice,6);
       panel(c,120,14,240,11,ink,steel);R(c,123,17,234*Math.min(1,way/100),5,gold)
     }}
 };

 // 10 Jamming station: guns are dead, so bat every shell back at the transmitters.
 works[27]=g=>{
   g.help="妨害電波で銃が使えない。敵の弾が近づいたらボタンで打ち返し、送信機3基を壊す。近づく敵も同じ動きで倒せる。";
   g.hint="弾が輪に入ってから振る。早すぎると空振り。";g.action="打ち返す";g.limit=85;
   const {ctx:c}=g,{p,move,hit,paint}=hero(g,240,200),s=squad(g),reach=g.easy?56:46;
   const posts=[[80,62],[240,48],[400,62]].map(([x,y],j)=>({x,y,hp:8,fire:1+j*.6}));
   let swing=0,spawn=5,combo=0;
   return {
     update(dt){
       if(g.tap&&g.cd<=0){swing=.2;g.cd=.42;sample("cut",.13,.05)}
       g.tap=false;swing-=dt;move(dt,118);
       const live=posts.filter(q=>q.hp>0);
       for(const q of live){
         q.flash=(q.flash||0)-dt;
         if((q.fire-=dt)<=0){
           q.fire=[1.05,1.45,2][live.length-1]*(g.easy?1.3:1);const a=aim(q,p);
           if(live.length===1&&g.int(3)===0)for(const u of [-.3,0,.3])s.fire(q,a+u,125,true,red);else s.fire(q,a,128+(3-live.length)*18,true,red)
         }
       }
       if((spawn-=dt)<=0&&s.foes.length<4){spawn=3.4;s.add({x:g.rand()<.5?20:460,y:150+g.int(80),hp:1,speed:58})}
       if(swing>0){
         for(const b of s.shots)if(b.harm&&dist(b,p)<reach){
           const q=live.filter(q=>q.hp>0).sort((a,d)=>dist(a,p)-dist(d,p))[0];if(!q)break;
           const a=aim(b,q);b.dx=Math.cos(a)*340;b.dy=Math.sin(a)*340;b.harm=false;b.color=ice;b.life=3;combo++;g.burst(b.x,b.y,ice);sample("evade",.18,.04,1+combo*.03)
         }
         for(const m of s.foes)if(!m.dead&&dist(m,p)<reach)s.kill(m)
       }
       for(const m of s.foes){s.chase(m,p,dt);if(dist(m,p)<15&&swing<=0){hit();s.kill(m)}}
       for(const b of s.shots)if(!b.harm)for(const q of live)if(q.hp>0&&b.life>0&&dist(b,q)<21){
         b.life=0;q.hp--;q.flash=.15;g.burst(q.x,q.y,gold);sample("chop",.12);if(!q.hp){sample("boom",.2);g.burst(q.x,q.y,red);g.burst(q.x,q.y,ice)}
       }
       s.step(dt,p,hit,()=>{});
       const n=posts.filter(q=>q.hp>0).length;g.status="送信機 "+(3-n)+"/3　打ち返し "+combo;
       if(!n)g.finish(true)
     },
     draw(){
       for(let j=0;j<4;j++)ring(c,240,-40,(g.t*50+j*75)%300,"#a765e144",3);
       for(const q of posts){
         if(q.hp<=0){R(c,q.x-15,q.y+4,30,8,ink);D(c,q.x,q.y+4,6,"#4d3a3a");continue}
         panel(c,q.x-24,q.y-15,48,34,q.flash>0?white:"#453b56","#a765e1");
         for(const u of [-14,0,14]){L(c,q.x+u,q.y-15,q.x+u*1.3,q.y-30,steel,2);R(c,q.x+u*1.3-2,q.y-32,4,4,q.fire<.35?white:red)}
         R(c,q.x-17,q.y-8,34,11,ink);for(let u=-14;u<15;u+=4)R(c,q.x+u,q.y+2-7*Math.abs(Math.sin(g.t*5+u)),2,7*Math.abs(Math.sin(g.t*5+u))+1,"#c58bff");
         for(let j=0;j<8;j++)R(c,q.x-16+j*4,q.y+8,3,5,j<q.hp?red:"#292433")
       }
       for(const m of s.foes)I(c,"beast",m.x,m.y,"#b576fc");
       s.paint();
       ring(c,p.x,p.y,reach,swing>0?white:g.cd>0?"#60e3e633":"#60e3e688",swing>0?5:2);
       paint()
     }}
 };

 // 11 Golden guards: bait the charge, then strike the exposed back.
 works[30]=g=>{
   g.help="金の盾は正面の弾を通さない。赤い線が出たら突進の合図。かわして壁にぶつけると盾が下がる。6体を倒す。";
   g.hint="壁ぎわで待って横へよける。背中にも弾が通る。";g.limit=95;
   const {ctx:c}=g,{p,move,hit,paint}=hero(g,240,200),s=squad(g);
   let made=0,down=0,spawn=.2,shot=0;
   return {
     update(dt){
       move(dt,124);
       if(made<6&&(spawn-=dt)<=0&&s.foes.length<(down<2?1:2)){
         const x=made%2?420:60;s.add({x,y:60,hp:15,speed:44,r:16,a:1.57,mode:0,t:1.2});made++;spawn=1.4
       }
       for(const m of s.foes){
         m.t-=dt;m.block=(m.block||0)-dt;
         if(m.mode===0){m.a+=clamp(turn(m.a,aim(m,p)),-2.3*dt,2.3*dt);if(dist(m,p)>66){m.x+=Math.cos(m.a)*m.speed*dt;m.y+=Math.sin(m.a)*m.speed*dt}if(m.t<=0){m.mode=1;m.t=g.easy?.95:.7;sample("shock",.1)}}
         else if(m.mode===1){if(m.t>.22)m.a=aim(m,p);if(m.t<=0){m.mode=2;m.t=1.6;sample("rush",.15)}}
         else if(m.mode===2){
           m.x+=Math.cos(m.a)*345*dt;m.y+=Math.sin(m.a)*345*dt;
           if(p.dash>0&&dist(m,p)<30){m.mode=3;m.t=2.4;g.say("いなした！",.8);sample("evade",.2)}
           if(m.x<24||m.x>456||m.y<28||m.y>236||m.t<=0){m.mode=3;m.t=g.easy?3:2.3;sample("boom",.14);g.burst(m.x,m.y,gold)}
         }else if(m.t<=0){m.mode=0;m.t=1.1+g.rand()*.8}
         m.x=clamp(m.x,24,456);m.y=clamp(m.y,28,236);
         if(m.mode!==3&&p.dash<=0&&dist(m,p)<21)hit()
       }
       if((shot-=dt)<=0){const m=s.nearest(p,175,m=>m.mode===3)||s.nearest(p,175);if(m){shot=.2;s.fire(p,aim(p,m),340,false,gold,s.power);sample("beam",.04,.19)}}
       s.step(dt,p,hit,(m,b)=>{
         const front=m.mode!==3&&Math.cos(turn(m.a,Math.atan2(-b.dy,-b.dx)))>-.25;
         if(front){m.block=.12;sample("chop",.05,.12)}else{m.hp-=b.damage*(m.mode===3?1.25:1);if(m.hp<=0){down++;s.kill(m)}}
       });
       g.status=(s.foes.some(m=>m.mode===3)?"今だ、撃て！　":"")+"近衛 "+down+"/6";if(down>=6)g.finish(true)
     },
     draw(){
       for(const m of s.foes){
         if(m.mode===1){const f=g.t%.16>.08;for(let j=24;j<460;j+=16){const x=m.x+Math.cos(m.a)*j,y=m.y+Math.sin(m.a)*j;if(x>12&&x<468&&y>14&&y<250)D(c,x,y,f?4:3,f?white:red)}}
         if(m.mode===2)for(let j=1;j<4;j++)D(c,m.x-Math.cos(m.a)*j*15,m.y-Math.sin(m.a)*j*15,10-j*2,"#ffc86455");
         actor(c,m.x,m.y,"knight",g.t,0,m.mode===3?"#8f8674":gold);
         if(m.mode===3){for(let j=0;j<3;j++)T(c,m.x+13*Math.cos(g.t*5+j*2.1),m.y-20+4*Math.sin(g.t*5+j*2.1),"★",gold,10)}
         else{const x=m.x+Math.cos(m.a)*17,y=m.y+Math.sin(m.a)*17,u=-Math.sin(m.a)*12,v=Math.cos(m.a)*12;L(c,x-u,y-v,x+u,y+v,ink,8);L(c,x-u,y-v,x+u,y+v,m.block>0?white:gold,5)}
         s.bar(m,m.mode===3?red:gold)
       }
       s.paint();paint()
     }}
 };

 // 12 Three dragons: ammunition is taken from the altars, one element beats one dragon.
 const elements=[["火",red],["木","#9af773"],["水",ice]];
 works[33]=g=>{
   g.help="祭壇に触れると弾の属性が変わる。火は木に、木は水に、水は火に強い。同じ属性の弾は効かない。竜3体を倒す。";
   g.hint="竜の頭上の字を見て、弱点の祭壇へ。2体目からは途中で属性が変わる。";g.limit=95;
   const {ctx:c}=g,{p,move,hit,paint}=hero(g,240,168),s=squad(g),order=g.shuffle([0,1,2]);
   const altars=[[70,218],[240,222],[410,218]].map(([x,y],e)=>({x,y,e}));
   let made=0,down=0,shot=0,ammo=order[0],wait=.4;
   return {
     update(dt){
       move(dt,122);
       if(made<3&&!s.foes.length&&(wait-=dt)<=0){s.add({x:240,y:70,hp:30+made*5,r:24,e:order[made],go:0,shift:made===2?6:99,half:made===1,volley:0});made++;wait=.8}
       for(const q of altars)if(dist(p,q)<26&&ammo!==q.e){ammo=q.e;sample("nova",.15);g.burst(q.x,q.y,elements[q.e][1])}
       for(const m of s.foes){
         m.age+=dt;m.x=240+Math.sin(m.age*.75)*150;m.y=78+Math.sin(m.age*1.3)*26;m.weak=(m.weak||0)-dt;
         if(m.half&&m.hp<m.max/2||(m.shift-=dt)<=0){m.half=false;m.shift=made===3?6.5:99;m.e=(m.e+1+g.int(2))%3;m.flash=.7;g.say("竜の属性が "+elements[m.e][0]+" に変化",1.2);sample("shock",.14)}
         m.flash=(m.flash||0)-dt;
         if((m.fire-=dt)<=0){
           const a=aim(m,p),col=elements[m.e][1];
           if(m.e===0){m.fire=1.75;for(let j=-2;j<=2;j++)s.fire(m,a+j*.24,125,true,col)}
           else if(m.e===1){m.fire=2.1;const n=11,o=g.rand();for(let j=0;j<n;j++)s.fire(m,o+j*TAU/n,82,true,col,1,5)}
           else{m.volley=(m.volley+1)%4;m.fire=m.volley?.17:1.45;s.fire(m,a,185,true,col)}
         }
         if(dist(m,p)<30)hit()
       }
       if((shot-=dt)<=0&&s.foes.length){shot=.2;s.fire(p,aim(p,s.foes[0]),330,false,elements[ammo][1],s.power);s.shots.at(-1).e=ammo;sample("beam",.04,.19)}
       s.step(dt,p,hit,(m,b)=>{
         const rate=(b.e+1)%3===m.e?1.35:b.e===m.e?0:.22;m.hp-=b.damage*rate;if(rate>1)m.weak=.12;else sample("chop",.03,.2);
         if(m.hp<=0){down++;s.kill(m);for(const q of s.shots)if(q.harm)q.life=0}
       });
       const m=s.foes[0],good=m&&(ammo+1)%3===m.e;
       g.status=(m?good?"弱点！　":"弱点は "+elements[(m.e+2)%3][0]+"　":"")+"竜 "+down+"/3";if(down>=3)g.finish(true)
     },
     draw(){
       for(const q of altars){
         const col=elements[q.e][1];D(c,q.x,q.y,24,col+"22");if(ammo===q.e)ring(c,q.x,q.y,24,col,3);
         panel(c,q.x-15,q.y-9,30,20,"#453b4b",col);T(c,q.x,q.y+7,elements[q.e][0],col,16)
       }
       for(const m of s.foes){
         const col=elements[m.e][1];big(c,m.x,m.y,"dragon",g.t,0,m.weak>0||m.flash>0&&g.t%.2>.1?white:col,2);
         panel(c,m.x-10,m.y-56,20,20,ink,col);T(c,m.x,m.y-41,elements[m.e][0],col,14);s.bar(m,col)
       }
       s.paint();paint();T(c,p.x,p.y-17,elements[ammo][0],elements[ammo][1],11)
     }}
 };

 // 16 The seal's echo: walk with the turning light and snuff eight seals, then the core.
 works[45]=g=>{
   g.help="黒い太陽から伸びる光は時計の針のように回る。光に触れずに回り込み、8つの封印を壊すと核が開く。核を壊せば成功。";
   g.hint="封印を壊すと光が逆に回る。壊した直後は一歩待つ。";g.limit=100;
   const {ctx:c}=g,{p,move,hit,paint}=hero(g,240,226),s=squad(g),o={x:240,y:132,hp:g.easy?34:54,max:g.easy?34:54,r:30,core:true};
   const seals=Array.from({length:8},(_,j)=>s.add({x:240+128*Math.cos(j*TAU/8+.39),y:132+88*Math.sin(j*TAU/8+.39),hp:9,r:14}));
   let a=.3,w=g.easy?.4:.58,dir=1,speed=0,shot=0,nova=4,down=0;const rings=[];
   return {
     update(dt){
       move(dt,126);speed+=clamp(dir*w-speed,-1.5*dt,1.5*dt);a+=speed*dt;
       const n=down===8?3:2,q=aim(o,p),d=dist(o,p);
       for(let j=0;j<n;j++)if(d>26&&Math.abs(Math.sin(turn(a+j*TAU/n,q)))*d<8&&Math.cos(turn(a+j*TAU/n,q))>0)hit();
       if(d<36){hit();p.x=clamp(o.x+Math.cos(q)*52,19,461);p.y=clamp(o.y+Math.sin(q)*52,22,241)}
       if((nova-=dt)<=0){nova=down===8?3.4:4.6;rings.push({r:30,gap:q+(g.rand()-.5)*1.6});sample("nova",.14)}
       for(let j=rings.length-1;j>=0;j--){const v=rings[j];v.r+=72*dt;if(Math.abs(d-v.r)<6&&Math.abs(turn(v.gap,q))>.5)hit();if(v.r>280)rings.splice(j,1)}
       if((shot-=dt)<=0){const m=s.nearest(p,down===8?300:112);if(m){shot=.2;s.fire(p,aim(p,m),340,false,gold,s.power);sample("beam",.04,.19)}}
       s.step(dt,p,hit,(m,b)=>{
         m.hp-=b.damage;if(m.hp>0)return;
         if(m.core){s.kill(m);g.burst(o.x,o.y,red);return g.finish(true)}
         down++;s.kill(m);dir*=-1;w+=g.easy?.025:.04;
         if(down===8){s.foes.push(o);g.say("核が開いた　撃て！",1.6);sample("boom",.2)}
       });
       g.score=[down,8];g.status=down<8?"封印 "+down+"/8":"核 "+Math.max(0,Math.ceil(o.hp/o.max*100))+"%"
     },
     draw(){
       const n=down===8?3:2;
       for(let j=0;j<8;j++)L(c,o.x,o.y,240+128*Math.cos(j*TAU/8+.39),132+88*Math.sin(j*TAU/8+.39),"#ff64503a",2);
       for(let j=0;j<n;j++){const u=a+j*TAU/n;for(let r=30;r<285;r+=5){const x=o.x+Math.cos(u)*r,y=o.y+Math.sin(u)*r;if(x<10||x>470||y<12||y>252)break;D(c,x,y,7,"#ff63405a");R(c,x-3,y-3,6,6,r%10?gold:white)}
         const z=u+Math.sign(speed)*.16;for(let r=60;r<230;r+=26){const x=o.x+Math.cos(z)*r,y=o.y+Math.sin(z)*r;if(x>12&&x<468&&y>14&&y<250)R(c,x-1,y-1,3,3,"#ffc86488")}}
       for(const v of rings){ring(c,o.x,o.y,v.r,night,7,v.gap+.5,v.gap+TAU-.5);ring(c,o.x,o.y,v.r,"#d07bff",4,v.gap+.5,v.gap+TAU-.5)}
       D(c,o.x,o.y,33,down===8&&g.t%.3>.15?white:red);D(c,o.x,o.y,29,ink);for(let j=0;j<12;j++){const u=j*TAU/12+g.t*.4;L(c,o.x+Math.cos(u)*34,o.y+Math.sin(u)*34,o.x+Math.cos(u)*(41+j%2*4),o.y+Math.sin(u)*(41+j%2*4),red,3)}
       if(down===8){D(c,o.x,o.y,14,red);D(c,o.x,o.y,8,white);s.bar(o)}else{R(c,o.x-13,o.y-3,26,6,"#6d1c24");R(c,o.x-5,o.y-2,10,4,gold)}
       for(const m of seals)if(m.hp>0&&!m.dead){emblem(c,15,m.x,m.y,red);s.bar(m,gold)}
       s.paint();paint()
     }}
 };

 // 4 Rescue: researchers follow in a line, and a longer line is a larger target.
 works[11]=g=>{
   g.help="触れた研究員は、あなたの後ろに一列で付いてくる。氷柱が列に当たると、そこから後ろがはぐれる。左の炉まで12人を連れ帰る。";
   g.hint="影が出た場所を列ごと避ける。3人ほどで一度戻る。";g.limit=90;
   const {ctx:c}=g,{p,move,hit,paint}=hero(g,46,132),home={x:42,y:132},lost=[],line=[],trail=[],drops=[];
   let safe=0,heat=100,fall=1.4;
   const add=()=>lost.push({x:150+g.int(300),y:36+g.int(196)});
   for(let j=0;j<5;j++)add();
   return {
     update(dt){
       move(dt,118);
       if(!trail.length||dist(trail[0],p)>4)trail.unshift({x:p.x,y:p.y});if(trail.length>90)trail.pop();
       line.forEach((m,j)=>{const q=trail[Math.min(trail.length-1,(j+1)*5)];m.x+=(q.x-m.x)*Math.min(1,dt*12);m.y+=(q.y-m.y)*Math.min(1,dt*12)});
       for(let j=lost.length-1;j>=0;j--){const m=lost[j];m.wait=(m.wait||0)-dt;if(m.wait<=0&&dist(m,p)<20){line.push(m);lost.splice(j,1);sample("gem",.14,.05,1+line.length*.08)}}
       heat=dist(p,home)<44?Math.min(100,heat+dt*120):heat-dt*(g.easy?3.6:5.2);
       if(heat<=0)return g.finish(false,"凍結");
       if(line.length&&dist(p,home)<36){safe+=line.length;g.say(line.length+"人を救出",1.1);line.length=0;sample("level",.14);if(safe>=12)return g.finish(true);while(lost.length<Math.min(5,12-safe))add()}
       if((fall-=dt)<=0){
         fall=Math.max(.55,1.15-safe*.06);const m=line.length&&g.rand()<.45?line[g.int(line.length)]:p;
         drops.push({x:clamp(m.x+(g.rand()-.5)*110,80,455),y:clamp(m.y+(g.rand()-.5)*110,28,236),t:g.easy?1.25:1})
       }
       for(let j=drops.length-1;j>=0;j--){
         const q=drops[j];q.t-=dt;
         if(q.t<=0&&!q.done){q.done=true;sample("chop",.09);g.burst(q.x,q.y,ice);if(dist(q,p)<21)hit();const k=line.findIndex(m=>dist(m,q)<20);
           if(k>=0){for(const m of line.splice(k))lost.push(Object.assign(m,{wait:1.2,x:clamp(m.x+(g.rand()-.5)*40,80,455),y:clamp(m.y+(g.rand()-.5)*40,30,234)}));g.say("列がはぐれた！",1)}}
         if(q.t<-.35)drops.splice(j,1)
       }
       g.status="体温 "+Math.ceil(heat)+"%　救出 "+safe+"/12"+(line.length?"　列 "+line.length:"")
     },
     draw(){
       D(c,home.x,home.y,44,"#ffb04633");ring(c,home.x,home.y,44,gold,2);emblem(c,3,home.x-6,home.y,gold);
       for(const q of drops){
         if(q.t>0){ring(c,q.x,q.y,20,red,2);D(c,q.x,q.y,Math.round(18*(1-q.t)),"#0008");const y=q.y-q.t*160;if(y>10){L(c,q.x-4,y-20,q.x,y,white,4);L(c,q.x+4,y-20,q.x,y,ice,4)}}
         else for(let u=0;u<6;u++)L(c,q.x,q.y,q.x+18*Math.cos(u*1.05),q.y+18*Math.sin(u*1.05),ice,3)
       }
       for(const m of lost){I(c,"man",m.x,m.y,ice);T(c,m.x,m.y-16+Math.sin(g.t*5)*2,"▼",gold,11)}
       for(let j=line.length-1;j>=0;j--)I(c,"man",line[j].x,line[j].y+Math.sin(g.t*16+j)*1.4,ice);
       paint();gauge(c,p.x-13,p.y+20,26,heat/100,heat<30?red:gold)
     }}
 };

 // 5 Minefield: the classic counting rule, walked on foot.
 works[14]=g=>{
   g.help="床を踏むと、周り8マスにある地雷の数が出る。数字から地雷を見抜き、書類を4つ集める。ボタンの探知で周りの地雷が見える。";
   g.hint="数字のない床の周りは安全。迷ったら探知。";g.action="探知";g.limit=110;
   const {ctx:c}=g,{p,move,hit,paint}=hero(g,24,132),W=11,H=6,S=38,x0=43,y0=18;
   const X=j=>x0+(j%W+.5)*S,Y=j=>y0+(Math.floor(j/W)+.5)*S;
   const near=j=>{const r=[];for(let y=-1;y<2;y++)for(let x=-1;x<2;x++){const a=j%W+x,b=Math.floor(j/W)+y;if((x||y)&&a>=0&&a<W&&b>=0&&b<H)r.push(a+b*W)}return r};
   let mine,docs,ok;
   do{
     mine=new Set();while(mine.size<15){const j=g.int(W*H);if(j%W>0)mine.add(j)}
     const seen=new Set(Array.from({length:H},(_,j)=>j*W));for(const j of seen)for(const k of near(j))if(!mine.has(k)&&(k%W===j%W||Math.floor(k/W)===Math.floor(j/W)))seen.add(k);
     docs=[4,6,8,10].map(x=>x+W*g.int(H));ok=docs.every(j=>seen.has(j)&&near(j).some(k=>mine.has(k)))
   }while(!ok);
   const shown=new Set(),known=new Set(),count=j=>near(j).filter(k=>mine.has(k)).length;
   let got=0,scan=0;
   function open(j){const list=[j];for(const k of list){if(shown.has(k)||mine.has(k))continue;shown.add(k);if(!count(k))list.push(...near(k))}}
   for(let j=0;j<H;j++)open(j*W);
   const cell=()=>p.x<x0||p.x>=x0+W*S||p.y<y0||p.y>=y0+H*S?-1:Math.floor((p.x-x0)/S)+W*Math.floor((p.y-y0)/S);
   return {
     update(dt){
       if(g.tap&&g.cd<=0){const j=cell();if(j>=0){g.cd=g.easy?2.5:5;scan=.5;for(const k of near(j))if(mine.has(k))known.add(k);else open(k);sample("nova",.14)}}
       g.tap=false;scan-=dt;move(dt,96);p.x=Math.min(p.x,459);
       const j=cell();
       if(j>=0){
         if(mine.has(j)){mine.delete(j);known.delete(j);g.ifr=0;hit();sample("boom",.22);g.burst(X(j),Y(j),gold);shown.clear();for(let k=0;k<H;k++)open(k*W);open(j)}
         else if(!shown.has(j)){open(j);sample("gem",.05,.05,.8)}
         if(docs.includes(j)){docs.splice(docs.indexOf(j),1);got++;g.burst(X(j),Y(j),ice);sample("loot",.16);if(got===4)return g.finish(g.hp>0,"耐久限界")}
       }
       g.status="書類 "+got+"/4"+(g.cd>0?"　探知まで "+Math.ceil(g.cd)+"秒":"　探知できます")
     },
     draw(){
       for(let j=0;j<W*H;j++){
         const x=X(j)-S/2,y=Y(j)-S/2,s=shown.has(j),n=s?count(j):0;
         if(s){R(c,x,y,S-1,S-1,"#1a2128");R(c,x+1,y+1,S-3,S-3,"#29343b");if(n)T(c,X(j),Y(j)+7,n,["",ice,"#9af773",gold,red,"#e396fa"][Math.min(n,5)],19)}
         else{panel(c,x,y,S-1,S-1,"#7f95a4","#e4f4fa");R(c,x+8+j*7%14,y+12+j*5%12,5,2,"#a9bcc7")}
         if(known.has(j)){D(c,X(j),Y(j),11,ink);D(c,X(j),Y(j),8,red);R(c,X(j)-3,Y(j)-5,3,3,white)}
         if(docs.includes(j)){panel(c,X(j)-9,Y(j)-11,18,22,"#efe0b0",white);for(let u=-6;u<7;u+=4)R(c,X(j)-6,Y(j)+u,12,1,"#7a5b3b");T(c,X(j),Y(j)-13+Math.sin(g.t*4)*2,"▼",gold,11)}
       }
       if(scan>0)ring(c,p.x,p.y,(1-scan*2)*60,ice,3);
       paint()
     }}
 };

 // 7 Salvage dive: one button, buoyancy, and a cave that keeps coming.
 works[20]=g=>{
   g.help="潜水艇は自動で進む。押している間は浮き、離すと沈む。岩と機雷を避けて試料を14個回収する。泡で酸素を補給。";
   g.hint="短く何度も押すと高さを保てる。";g.action="";g.hold="押している間、浮上（Spaceキー・画面・パッド）";g.limit=95;
   const {ctx:c}=g,p={x:104,y:132,v:0},things=[];
   const seed=g.rand()*99;let way=0,air=100,got=0,next=150,n=0;
   const mid=x=>132+44*Math.sin(x*.0062+seed)+22*Math.sin(x*.0139+seed*2),gap=x=>Math.max(g.easy?74:58,92-x*.006);
   const crash=v=>{if(g.ifr<=0){g.hp--;g.ifr=1.2;g.miss();g.burst(p.x,p.y,red)}p.v=v};
   return {
     update(dt){
       const up=g.held.has("Space")||g.held.has("ArrowUp")||g.held.has("KeyW")||g.held.has("Enter")||g.finger||g.stick;
       const speed=(g.easy?92:112)+got*4;way+=speed*dt;p.v=clamp(p.v+(up?-330:265)*dt,-135,135);p.y+=p.v*dt;
       const m=mid(way+p.x),h=gap(way);if(p.y<m-h+9){p.y=m-h+9;crash(90)}if(p.y>m+h-9){p.y=m+h-9;crash(-90)}
       if(way+500>next){
         const x=next,kind=[0,2,0,1,2][n++%5];things.push({x,y:mid(x)+(g.rand()-.5)*gap(x-p.x)*(kind===2?1.1:.95),kind});next+=88
       }
       air-=dt*(g.easy?5:7.5);if(air<=0)return g.finish(false,"酸素切れ");
       for(let j=things.length-1;j>=0;j--){
         const q=things[j],d=Math.hypot(q.x-way-p.x,q.y-p.y);
         if(d<(q.kind===2?17:23)){
           if(q.kind===2)crash(p.y<q.y?-80:80);else if(q.kind===1){air=Math.min(100,air+42);sample("level",.14)}else{got++;sample("gem",.16,.05,1+got*.06)}
           g.burst(p.x+14,p.y,q.kind===2?red:ice);things.splice(j,1);if(got>=14)return g.finish(g.hp>0,"耐久限界")
         }else if(q.x-way<-20)things.splice(j,1)
       }
       g.status="酸素 "+Math.ceil(air)+"%　試料 "+got+"/14"
     },
     draw(){
       R(c,9,12,462,240,"#0d3247");for(let j=0;j<30;j++)R(c,(j*97-way*.3%480+960)%462+9,(j*53)%238+12,3,1,"#3d7f95");
       for(let x=9;x<471;x+=6){
         const m=mid(way+x),h=gap(way),a=Math.round((m-h)/4)*4,b=Math.round((m+h)/4)*4;
         R(c,x,12,6,a-12,"#233038");R(c,x,a-5,6,5,"#5f7f86");R(c,x,b,6,252-b,"#233038");R(c,x,b,6,5,"#7a9a8c");
         const k=Math.floor((way+x)/6);if(k%5===0){R(c,x,a-16,4,3,"#3a4c55");R(c,x,b+12,4,3,"#3a4c55")}
       }
       for(const q of things){
         const x=q.x-way,y=q.y;if(x>478)continue;
         if(q.kind===0){D(c,x,y,13,"#ffc86433");I(c,"gem",x,y,gold,2)}
         else if(q.kind===1){D(c,x,y,14,"#a8ecff");D(c,x,y,12,"#1d5a75");D(c,x-4,y-5,3,white);T(c,x,y+5,"O₂",ice,11)}
         else{for(let u=0;u<8;u++)L(c,x,y,x+15*Math.cos(u*.785),y+15*Math.sin(u*.785),ink,4);D(c,x,y,11,ink);D(c,x,y,9,"#6b4650");D(c,x,y,3,g.t%.6>.3?red:gold)}
       }
       if(g.ifr<=0||g.t%.16>.07){
         c.save();c.translate(Math.round(p.x),Math.round(p.y));c.rotate(p.v*.0022);
         D(c,-13,0,9,ink);D(c,14,0,9,ink);R(c,-14,-9,28,19,ink);D(c,-13,0,7,"#b98a3a");D(c,14,0,7,gold);R(c,-14,-7,28,15,gold);R(c,-14,3,28,5,"#9b6a2c");
         R(c,-6,-15,11,7,ink);R(c,-5,-14,9,6,red);D(c,11,-1,5,ink);D(c,11,-1,3,ice);D(c,-3,-1,3,ink);D(c,-3,-1,2,ice);
         R(c,-26,-7+(g.t*20%2|0)*2,4,12,steel);c.restore()
       }
       gauge(c,190,17,100,air/100,air<30?red:ice)
     }}
 };

 // 11 Heist: every extra bar pays more and slows you down.
 works[32]=g=>{
   g.help="右の山に立つと金塊が増える（5本まで）。多く持つほど遅くなる。見張りの赤い視界に入り続けると被弾し、半分落とす。左の金庫へ10本運ぶ。";
   g.hint="柱の陰は見つからない。3本ずつなら走って逃げ切れる。";g.limit=100;
   const {ctx:c}=g,{p,move,hit,paint}=hero(g,40,132),poles=[[150,78],[150,186],[240,132],[330,78],[330,186]].map(([x,y])=>({x,y}));
   const reach=g.easy?72:86,cone=.42,guards=[[105,40,105,224],[196,224,196,40],[285,40,285,224],[384,214,384,50]].map(([x,y,X,Y],j)=>({x,y,path:[{x,y},{x:X,y:Y}],to:1,a:1.57,speed:52+j*4+g.int(8),wait:0}));
   let bag=0,done=0,load=0,alarm=0;
   const sees=m=>dist(m,p)<reach&&Math.abs(turn(m.a,aim(m,p)))<cone&&!poles.some(q=>{const d=dist(m,p),u=((q.x-m.x)*(p.x-m.x)+(q.y-m.y)*(p.y-m.y))/d;return u>0&&u<d&&Math.abs((q.x-m.x)*(p.y-m.y)-(q.y-m.y)*(p.x-m.x))/d<15});
   return {
     update(dt){
       move(dt,126-bag*13);alarm-=dt;
       for(const q of poles){const d=dist(p,q);if(d<22){const a=aim(q,p);p.x=q.x+Math.cos(a)*22;p.y=q.y+Math.sin(a)*22}}
       if(p.x>424&&Math.abs(p.y-132)<44&&bag<5){load+=dt;if(load>.42){load=0;bag++;sample("chop",.1,.05,1+bag*.08)}}else load=0;
       if(bag&&p.x<56&&Math.abs(p.y-132)<44){done+=bag;g.say("金塊 "+bag+"本を搬出",1);bag=0;sample("loot",.16);if(done>=10)return g.finish(true)}
       for(const m of guards){
         const q=m.path[m.to],a=aim(m,q);
         if((m.wait-=dt)<=0){m.a+=clamp(turn(m.a,a),-3.2*dt,3.2*dt);if(Math.abs(turn(m.a,a))<.3){m.x+=Math.cos(a)*m.speed*dt;m.y+=Math.sin(a)*m.speed*dt}if(dist(m,q)<4){m.to^=1;m.wait=.35}}
         m.see=sees(m);m.alert=m.see?(m.alert||0)+dt:0;if(m.alert>(g.easy?.4:.24)&&g.ifr<=0&&p.dash<=0){hit();alarm=.8;const lost=Math.ceil(bag/2);bag-=lost;g.say(lost?"発見！　"+lost+"本を落とした":"発見！",1);sample("shock",.2)}
       }
       g.status="搬出 "+Math.min(10,done)+"/10"+(bag?"　所持 "+bag+"本":"")
     },
     draw(){
       panel(c,12,86,44,92,"#3f4a58",gold);D(c,34,132,16,ink);D(c,34,132,13,steel);for(let j=0;j<4;j++)L(c,34,132,34+11*Math.cos(j*1.57+g.t),132+11*Math.sin(j*1.57+g.t),gold,3);
       D(c,446,132,34,"#ffc86422");
       for(let r=0;r<4;r++)for(let j=0;j<=3-r;j++){const x=428+j*11+r*5,y=146-r*8;R(c,x,y,10,7,ink);R(c,x+1,y+1,8,5,gold);R(c,x+1,y+1,8,1,white)}
       c.save();for(const m of guards){c.globalAlpha=m.see?.6:.3;c.fillStyle=red;c.beginPath();c.moveTo(m.x,m.y);c.arc(m.x,m.y,reach,m.a-cone,m.a+cone);c.fill()}c.restore();
       for(const q of poles){D(c,q.x,q.y+3,16,ink);D(c,q.x,q.y,15,"#8a6a45");D(c,q.x,q.y,11,"#c79b5b");emblem(c,10,q.x,q.y,gold)}
       for(const m of guards){actor(c,m.x,m.y,"knight",g.t,0,gold);if(m.see)T(c,m.x,m.y-22,"！",red,18)}
       paint();for(let j=0;j<bag;j++){R(c,p.x-7,p.y-17-j*5,14,5,ink);R(c,p.x-6,p.y-16-j*5,12,3,gold)}
       if(alarm>0&&g.t%.2>.1)for(const x of [9,465])R(c,x,12,6,240,red)
     }}
 };

 // 12 Last egg: the whole hall burns, except behind a pillar.
 works[35]=g=>{
   g.help="竜の炎は広間じゅうに広がる。青い影、つまり柱の裏だけが安全。炎の合間に右の竜卵を左の巣へ4つ運ぶ。柱は何度か焼かれると崩れる。";
   g.hint="竜のいる側と反対の、柱の裏に隠れる。";g.limit=100;
   const {ctx:c}=g,{p,move,hit,paint}=hero(g,46,132);
   const rows=()=>40+g.int(184),poles=[108,186,264,342].flatMap((x,j)=>[{x,y:j%2?72:52,hp:2+j%3},{x,y:j%2?196:176,hp:2+(j+1)%3}]);
   let side=1,phase=0,t=2.4,egg=false,got=0,spot=80;
   const safe=q=>poles.some(k=>{const u=(q.x-k.x)*-side;return k.hp>0&&u>5&&u<56&&Math.abs(q.y-k.y)<19});
   return {
     update(dt){
       move(dt,egg?108:124);t-=dt;
       if(t<=0){
         if(phase===0){phase=1;t=g.easy?1.9:1.5;side=g.rand()<.5?1:-1;sample("shock",.14)}
         else if(phase===1){phase=2;t=.7;sample("raid",.22);sample("nova",.14)}
         else{phase=0;t=Math.max(1.4,2.3-got*.2);for(const k of poles)if(k.hp>1||k.hp===1&&poles.filter(q=>q.hp>0).length>4){if(--k.hp<=0){g.burst(k.x,k.y,steel);k.back=2.6}}}
       }
       for(const k of poles)if(k.hp<=0&&phase===0&&(k.back-=dt)<=0){k.hp=3;k.y=(k.y>132?152:36)+g.int(72);g.burst(k.x,k.y,gold)}
       if(phase===2&&!safe(p)&&p.dash<=0)hit();
       if(!egg&&dist(p,{x:440,y:spot})<24){egg=true;sample("gem",.16)}
       if(egg&&p.x<62&&Math.abs(p.y-132)<44){egg=false;got++;spot=rows();sample("loot",.16);g.burst(46,132,gold);if(got>=4)return g.finish(g.hp>0,"耐久限界")}
       g.status=(phase===1?"炎まで "+t.toFixed(1)+"　":phase===2?"炎　":"")+"竜卵 "+got+"/4"
     },
     draw(){
       D(c,44,134,24,ink);D(c,44,134,21,"#6b4a30");D(c,44,134,14,"#3a2719");for(let j=0;j<9;j++)L(c,44+20*Math.cos(j*.7),134+20*Math.sin(j*.7),44+25*Math.cos(j*.7+.3),134+25*Math.sin(j*.7+.3),"#b98a5e",2);
       for(let j=0;j<got;j++)I(c,"egg",34+j%2*18,128+(j>>1)*14,gold,1);
       if(phase){
         R(c,9,12,462,240,phase===2?"#ff552ab8":t%.3>.15?"#ff552a44":"#ff552a2c");
         if(phase===2)for(let j=0;j<90;j++){const x=(j*61+g.t*-side*420+9600)%462+9,y=(j*37)%238+13;R(c,x,y,13,4,j%3?gold:white)}
         for(const k of poles)if(k.hp>0){const x=side>0?k.x-56:k.x;R(c,x,k.y-19,56,38,"#123c5c");R(c,x,k.y-19,56,2,ice);R(c,x,k.y+17,56,2,ice);if(phase===1)T(c,x+28,k.y+5,"安全",ice,11)}
         big(c,side>0?446:34,46,"dragon",g.t,0,red,2)
       }
       for(const k of poles){
         if(k.hp<=0){R(c,k.x-9,k.y+8,18,5,"#5a5162");continue}
         panel(c,k.x-10,k.y-19,20,38,"#6d6478","#b8acc4");for(const u of [-5,0,5])R(c,k.x+u-1,k.y-14,2,28,"#4a4354");
         if(k.hp<3){L(c,k.x-7,k.y-15,k.x+3,k.y-1,ink,2);if(k.hp<2)L(c,k.x+6,k.y-6,k.x-4,k.y+15,ink,3)}
       }
       if(!egg){D(c,440,spot,16,"#ffc86433");I(c,"egg",440,spot,gold);T(c,440,spot-18+Math.sin(g.t*4)*2,"▼",gold,13)}else T(c,46,96,"▼",gold,13);
       paint();if(egg)I(c,"egg",p.x,p.y-17,gold,1)
     }}
 };

 // 14 Closing corridor: no grip at all, and frost creeping in from the walls.
 works[41]=g=>{
   g.help="床は氷。動き出すと滑り続ける。壁の氷が迫る前に結晶を12個取る。取るたびに壁は下がる。ボタンで急停止。";
   g.hint="結晶の手前で逆向きに入れて減速。危ない時は急停止。";g.action="急停止";g.limit=85;
   const {ctx:c}=g,h=hero(g,240,132),{p,move,hit,paint}=h,v={x:0,y:0};
   let wall=0,got=0,spikes=[],gem;
   function place(){
     do gem={x:85+g.int(310),y:75+g.int(114)};while(dist(gem,p)<100);
     spikes=[];for(let k=0;k<400&&spikes.length<Math.min(5,2+(got>>2));k++){const q={x:60+g.int(360),y:55+g.int(154)};if(dist(q,p)>58&&dist(q,gem)>40&&spikes.every(u=>dist(u,q)>52))spikes.push(q)}
   }
   place();
   return {
     update(dt){
       if(g.tap&&g.cd<=0){v.x=v.y=0;g.cd=1.25;sample("chop",.12);g.burst(p.x,p.y+8,ice)}
       g.tap=false;const x=p.x,y=p.y;move(dt,0);p.x=x;p.y=y;
       if(p.moving){v.x+=Math.cos(p.a)*265*dt;v.y+=Math.sin(p.a)*265*dt}
       const f=Math.exp(-dt*.75),n=Math.hypot(v.x,v.y),m=Math.min(1,168/(n||1));v.x*=f*m;v.y*=f*m;p.x+=v.x*dt;p.y+=v.y*dt;
       wall+=dt*(g.easy?3.2:5);
       const a=16+wall,b=18+wall*.62;
       if(p.x<a||p.x>480-a){v.x=(p.x<a?1:-1)*Math.max(70,Math.abs(v.x)*.7);p.x=clamp(p.x,a,480-a);hit()}
       if(p.y<b||p.y>264-b){v.y=(p.y<b?1:-1)*Math.max(70,Math.abs(v.y)*.7);p.y=clamp(p.y,b,264-b);hit()}
       for(const q of spikes)if(dist(q,p)<19){const u=aim(q,p);v.x=Math.cos(u)*95;v.y=Math.sin(u)*95;p.x=q.x+Math.cos(u)*20;p.y=q.y+Math.sin(u)*20;hit()}
       if(dist(gem,p)<21){got++;sample("gem",.16,.05,1+got*.06);g.burst(gem.x,gem.y,ice);wall=Math.max(0,wall-34);if(got>=12)return g.finish(g.hp>0,"耐久限界");place()}
       g.status="結晶 "+got+"/12"+(g.cd>0?"":"　急停止できます")
     },
     draw(){
       const a=16+wall,b=18+wall*.62;
       for(let j=0;j<22;j++){const x=(j*89)%440+20,y=(j*61)%220+20;L(c,x,y,x+16,y-9,"#d3f4ff33",1)}
       R(c,9,12,a-9,240,"#9bdcf4d0");R(c,480-a,12,a-9,240,"#9bdcf4d0");R(c,a,12,480-2*a,b-12,"#9bdcf4d0");R(c,a,264-b,480-2*a,b-12,"#9bdcf4d0");
       for(let y=b;y<262-b;y+=12)for(const s of [0,1])L(c,s?480-a:a,y+2,s?474-a:a+6,y+6,white,3);
       for(let x=a;x<476-a;x+=12)for(const s of [0,1])L(c,x+2,s?264-b:b,x+6,s?258-b:b+6,white,3);
       for(const q of spikes)for(let u=0;u<8;u++){const r=u%2?13:9;L(c,q.x,q.y,q.x+r*Math.cos(u*.785),q.y+r*Math.sin(u*.785),ink,6);L(c,q.x,q.y,q.x+r*Math.cos(u*.785),q.y+r*Math.sin(u*.785),u%2?white:ice,3)}
       D(c,gem.x,gem.y,17,"#ffc86433");I(c,"gem",gem.x,gem.y,gold);T(c,gem.x,gem.y-18+Math.sin(g.t*4)*2,"▼",gold,13);
       for(let j=1;j<5;j++)D(c,p.x-v.x*j*.035,p.y+9-v.y*j*.035,3,"#d3f4ff55");
       paint()
     }}
 };

 // 16 Collapse: everything falls toward the black sun, including you.
 works[47]=g=>{
   g.help="黒い太陽が、あなたを引き寄せ続ける。周りを巡る転移石のうち、光っている石を順に8個取って脱出する。紫の波は切れ目を抜けるか、回避でくぐる。";
   g.hint="石の先回りをして外側から入る。近づきすぎたら回避で外へ。";g.limit=85;
   const {ctx:c}=g,{p,move,hit,paint}=hero(g,60,132),o={x:240,y:132},stones=[],rings=[],junk=[];
   let got=0,wave=3.5,fall=1,want=0;
   for(let j=0;j<8;j++)stones.push({r:66+j*21%60,a:j*TAU/8+g.rand()*.5,s:j%2?.55:-.45});
   for(const q of stones){q.x=o.x+Math.cos(q.a)*q.r*1.55;q.y=o.y+Math.sin(q.a)*q.r*.86}
   return {
     update(dt){
       move(dt,120);let d=dist(p,o),a=aim(p,o);const pull=(g.easy?24:36)+got*4+Math.max(0,110-d)*.35;
       p.x=clamp(p.x+Math.cos(a)*pull*dt,19,461);p.y=clamp(p.y+Math.sin(a)*pull*dt,22,241);d=dist(p,o);a=aim(o,p);
       if(d<34){g.ifr=0;hit();p.x=clamp(o.x+Math.cos(a)*130,19,461);p.y=clamp(o.y+Math.sin(a)*100,22,241);sample("boom",.2)}
       for(let j=stones.length-1;j>=0;j--){const q=stones[j];q.a+=q.s*dt;q.x=o.x+Math.cos(q.a)*q.r*1.55;q.y=o.y+Math.sin(q.a)*q.r*.86;
         if(j===want&&dist(q,p)<20){stones.splice(j,1);got++;want=stones.reduce((a,v,k)=>dist(v,p)>dist(stones[a],p)?k:a,0);sample("gem",.16,.05,1+got*.07);g.burst(q.x,q.y,ice);if(got>=8)return g.finish(g.hp>0,"耐久限界")}}
       if((wave-=dt)<=0){wave=Math.max(2.7,4-got*.17);rings.push({r:36,gap:g.rand()*TAU});sample("nova",.12)}
       for(let j=rings.length-1;j>=0;j--){const w=rings[j];w.r+=dt*82;if(Math.abs(d-w.r)<6&&Math.abs(turn(w.gap,a))>.62)hit();if(w.r>290)rings.splice(j,1)}
       if((fall-=dt)<=0){fall=1.3;const u=g.rand()*TAU;junk.push({x:clamp(o.x+Math.cos(u)*300,14,466),y:clamp(o.y+Math.sin(u)*200,16,248),v:20})}
       for(let j=junk.length-1;j>=0;j--){const q=junk[j],u=aim(q,o);q.v+=34*dt;q.x+=Math.cos(u+.35)*q.v*dt;q.y+=Math.sin(u+.35)*q.v*dt;if(dist(q,p)<17){hit();junk.splice(j,1)}else if(dist(q,o)<30)junk.splice(j,1)}
       g.status="転移石 "+got+"/8"
     },
     draw(){
       for(let j=0;j<60;j++){const u=j*2.4+g.t*.25,r=((j*37-g.t*(26+j%4*8))%230+230)%230+30,x=o.x+Math.cos(u)*r*1.3,y=o.y+Math.sin(u)*r*.8;if(x>12&&x<466&&y>14&&y<248)R(c,x,y,r>120?2:3,2,j%3?"#d07bff66":"#ff645088")}
       for(const w of rings){ring(c,o.x,o.y,w.r,night,8,w.gap+.62,w.gap+TAU-.62);ring(c,o.x,o.y,w.r,"#d07bff",4,w.gap+.62,w.gap+TAU-.62)}
       const k=33+Math.sin(g.t*3)*2|0;D(c,o.x,o.y,k+5,"#ff645044");D(c,o.x,o.y,k,red);D(c,o.x,o.y,k-3,ink);ring(c,o.x,o.y,20,"#8d3f2b",2);
       for(const q of junk){panel(c,q.x-8,q.y-7,16,14,"#4c4350","#8d8296");R(c,q.x-3,q.y-2,5,2,red)}
       stones.forEach((q,j)=>{if(j===want){D(c,q.x,q.y,18,"#ffc86444");ring(c,q.x,q.y,18,gold,2);I(c,"gem",q.x,q.y,gold);T(c,q.x,q.y-20+Math.sin(g.t*4)*2,"▼",gold,13)}else I(c,"gem",q.x,q.y,"#46606e",1)})
       paint()
     }}
 };
 return works
})();
