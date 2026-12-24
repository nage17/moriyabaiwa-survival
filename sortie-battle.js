"use strict";
function sortieBattle(g){
 const {ctx:c,int,rand}=g,i=g.fallback?-1:g.i;
 const {rect:R,line:L,disk:D,icon:I,text:T,red,ice,gold,white,hero}=stationArt;
 const {p,move,hit,paint}=hero(g,240,i===4?132:179);
 // Stations missing here are played from sortie-field.js; -1 is the relief battle after three failures.
 const defs={
 1:["敵を線路に誘い、列車で14体倒す。赤い線から退避。","列車の予告中に線路上で待ち、直前に回避。"],
 4:["中央の機関銃で迎撃。指や矢印で狙う。離すと自動照準。","遠い敵は後回し。"],
 5:["敵に接近して衝撃波で溶岩に12体落とす。","両側の溶岩と敵を一直線に並べる。"],
 8:["卵をすべて破壊。孵化した虫も倒す。","残り秒数の少ない卵に接近。"],
 12:["亡霊を全滅させる。墓標の光の外で倒すと一度復活。","左右の灯火に誘い込む。"],
 13:["壁で反射する氷刃で敵を撃破。反射後は威力4倍。","反射する刃を追って動く。"],
 14:["分裂と加速を繰り返す実験体をすべて処理。","分裂した小型から倒す。"]
 };
 const [desc,hint]=defs[i]||["救援射撃で敵を8体撃破。","敵から離れ続けて迎撃。"];
 g.help=desc;g.hint=hint;
 const lure=i===1||i===5;
 const goal={1:14,4:32,5:12,8:12,12:18,13:22,14:24}[i]||8;
 let made=0,kills=0,shot=0,spawn=0,train=0;
 const mobs=[],bullets=[];
 const power=g.fallback?3:g.lab?1.2:1+Math.min(.65,run.player.level*.003+(run.player.skills[0].attack||0)*.045+(run.op.stats.power||0)*.3);
 const range=i<0?320:i===4||i===13?600:162;
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),aim=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
 function add(x,y,kind,hp,speed){
   const m={x,y,kind,hp,max:hp,speed,fire:1.3+rand(),age:0};
   mobs.push(m);return m
 }
 function fire(at,a,v,harm,color,damage=1){
   bullets.push({x:at.x,y:at.y,dx:Math.cos(a)*v,dy:Math.sin(a)*v,harm,color,damage,life:i===13?2.3:1.65})
 }
 function ring(m,num,offset){for(let j=0;j<num;j++)fire(m,offset+j*6.283/num,75,true,red)}
 function next(){
   const x=rand()<.5?20:460,y=24+int(214);
   if(i===8)add(44+int(390),35+int(185),"egg",6,0);
   else add(i===5?100+int(280):x,y,"beast",i===4?2:3,i<0?32:42+int(22));
   made++
 }
 function kill(m){
   if(m.dead)return;
   m.dead=true;g.burst(m.x,m.y,gold);sample("boom",.06);
   if(i===12&&!m.ghost&&![94,386].some(x=>Math.hypot(m.x-x,m.y-132)<68)){
     const z=add(m.x,m.y,"beast",2,65);z.ghost=true;return
   }
   kills++;
   if(i===14&&!m.child)for(let j=0;j<2;j++)add(m.x+12*j,m.y,"beast",2,86).child=true
 }
 function update(dt){
   if(i!==4)move(dt,125);
   const period=g.t%4.3;
   train=70*((Math.floor(g.t/4.3)+g.m.seed)%3)+62;
   if(i===1&&period>3.72&&Math.abs(p.y-train)<19)hit();
   if(i===5&&(p.x<50||p.x>430))hit();
   if((spawn-=dt)<=0&&(made<(i===14?8:goal)||lure)){
     if(mobs.length<16)next();
     spawn=i===4?.78:i===1?.6:i===8?1.65:i===14?2:1.18
   }
   let near,dd=Infinity;
   for(const m of mobs){
     m.age+=dt;
     const a=aim(m,p);
     if(m.kind==="egg"&&m.age>7){m.kind="beast";m.speed=99;m.hp=7;ring(m,6,0)}
     m.x+=Math.cos(a)*m.speed*dt;m.y+=Math.sin(a)*m.speed*dt;
     m.x=clamp(m.x,18,462);m.y=clamp(m.y,22,242);
     if(i===1&&period>3.72&&Math.abs(m.y-train)<24){kill(m);continue}
     if(i===5&&(m.x<50||m.x>430)){kill(m);continue}
     const d=dist(p,m);
     if(d<14&&p.dash<=0)hit();
     if(d<dd){near=m;dd=d}
   }
   if((shot-=dt)<=0&&near&&dd<range){
     const aimByHand=i===4&&(g.finger||g.stick||g.held.size);
     if(aimByHand)move(dt,0,true);
     const a=aimByHand?p.a:aim(p,near);p.a=a;
     if(lure){
       for(const m of mobs)if(dist(m,p)<72){
         if(i===1)m.y+=(train-m.y)*.69;
         else m.x+=m.x>p.x?167:-167
       }
       g.burst(p.x,p.y,ice);shot=.47
     }else{
       shot=(i===4?.083:i<0?.085:.23)/(g.easy?1.45:1);
       fire(p,a,330,false,i===13?ice:gold,power);sample("beam",.04,.19)
     }
   }
   for(let j=bullets.length-1;j>=0;j--){
     const b=bullets[j];b.x+=b.dx*dt;b.y+=b.dy*dt;b.life-=dt;
     if(b.x<10||b.x>470||b.y<12||b.y>252){
       if(i===13&&!b.harm){if(b.x<10||b.x>470)b.dx*=-1;if(b.y<12||b.y>252)b.dy*=-1;b.bounce=true}
       else b.life=0
     }
     if(b.harm){if(dist(b,p)<11){hit();b.life=0}}
     else for(const m of mobs)if(!m.dead&&dist(m,b)<13){
       m.hp-=b.damage*(b.bounce?4:1);
       if(m.hp<=0)kill(m);b.life=0;break
     }
     if(b.life<=0)bullets.splice(j,1)
   }
   for(let j=mobs.length-1;j>=0;j--)if(mobs[j].dead)mobs.splice(j,1);
   if(i===1)kills=Math.min(kills,goal);
   g.status="撃破 "+kills+" / "+goal;
   if(kills>=goal&&g.hp>0)g.finish(true)
 }
 function draw(){
   if(i===12)for(const x of [94,386]){D(c,x,132,68,"#89edff40");I(c,"tower",x,132,ice)}
   if(i===1){
     if(g.t%4.3>2.35)R(c,8,train-20,464,40,"#ff543b66");
     T(c,240,train-20,"▼  "+(4.3-g.t%4.3).toFixed(1),gold);
     if(g.t%4.3>3.72)for(let j=-1;j<11;j++)stationArt.engine(c,j*52+g.t*225%52,train)
   }
   if(i===5)for(let j=0;j<2;j++)for(let y=12;y<251;y+=4){R(c,j?430:10,y,40,4,red);R(c,(j?430:10)+5+12*Math.sin(y+g.t*2),y,22,3,gold)}
   for(const m of mobs){
     if(i===12)stationArt.actor(c,m.x,m.y,"ghost",g.t,0,m.ghost?"#ac85ff":ice);
     else I(c,m.kind,m.x,m.y,i===14?"#b576fc":red);
     R(c,m.x-10,m.y-16,20*m.hp/m.max,2,red);
     if(m.kind==="egg")T(c,m.x,m.y-20,Math.ceil(7-m.age))
   }
   // Black edge along the whole shot, tail included.
   for(const b of bullets)if(b.harm){L(c,b.x,b.y,b.x-b.dx*.042,b.y-b.dy*.042,"#0b0610",7);D(c,b.x,b.y,6,"#0b0610")}
   for(const b of bullets){L(c,b.x,b.y,b.x-b.dx*.042,b.y-b.dy*.042,b.color,3);D(c,b.x,b.y,b.harm?4:2,b.harm?red:white)}
   if(i===4)stationArt.actor(c,p.x,p.y,"armor",g.t,p.a,ice);else paint()
 }
 return {update,draw}
}
