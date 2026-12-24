"use strict";
function sortieBattle(g){
 const {ctx:c,int,rand}=g,i=g.fallback?-1:g.i;
 const {panel,rect:R,line:L,disk:D,icon:I,text:T,red,ice,gold,white,ink,hero}=stationArt;
 const {p,move,hit,paint}=hero(g,240,i===4?132:179);
 const defs=[
 ["通信塔へ迫る部隊を迎撃。塔に6体通すと失敗。","塔の手前に立って迎撃。"],
 ["敵を線路に誘い、列車で8体倒す。赤い線から退避。","列車の予告中に線路上で待ち、直前に回避。"],
 ["石像を壊して中から現れる衛兵を全滅させる。","射程内の一番近い敵を狙う。"],
 ["暖炉を守る。離れたら熱量が減るので戻って補給。","炉の近くを維持。"],
 ["中央の機関銃で迎撃。指や矢印で狙う。離すと自動照準。","遠い敵は後回し。"],
 ["敵に接近して衝撃波で溶岩に12体落とす。","両側の溶岩と敵を一直線に並べる。"],
 ["左右の隔壁を狙う海獣を倒す。攻撃側を交互に迎撃。","点滅する側の隔壁へ移動。"],
 ["戦車で敵装甲車を撃破。回避で体当たりも可能。","敵の砲弾を横にかわす。"],
 ["卵をすべて破壊。孵化した虫も倒す。","残り秒数の少ない卵に接近。"],
 ["妨害圏を抜け、3基の送信機を破壊。圏内では連射低下。","装置の端から射撃。"],
 ["盾を持つ近衛を撃破。回避で接触すると盾を壊せる。","盾は連射でも壊れる。"],
 ["竜を3体討伐。属性ごとに異なる弾幕を避ける。","竜の正面から離れ続ける。"],
 ["亡霊を全滅させる。墓標の光の外で倒すと一度復活。","左右の灯火に誘い込む。"],
 ["壁で反射する氷刃で敵を撃破。反射後は威力4倍。","反射する刃を追って動く。"],
 ["分裂と加速を繰り返す実験体をすべて処理。","分裂した小型から倒す。"],
 ["海洋獣・巨人・封印の影を続けて撃破。予告線から退避。","突進と放射弾の合間に接近。"]
 ];
 const [desc,hint]=defs[i]||["救援射撃で敵を8体撃破。","敵から離れ続けて迎撃。"];
 g.help=desc+(i===4?"":" 自動攻撃／移動＋空白で回避");g.hint=hint;
 const def=[0,3,6].includes(i),lure=i===1||i===5,heavy=i===11||i===15;
 let goal=[20,8,15,20,32,12,22,17,12,3,16,3,18,22,24,3][i]||8;
 let made=0,kills=0,shot=0,spawn=0,temp=100,train=0,side=0;
 const mobs=[],bullets=[],posts=i===6?[{x:72,y:132},{x:408,y:132}]:[{x:240,y:132}];
 const power=g.fallback?3:g.lab?1.2:1+Math.min(.65,run.player.level*.003+(run.player.skills[0].attack||0)*.045+(run.op.stats.power||0)*.3);
 const range=i<0?320:i===4||i===13?600:i===9?105:i===7?245:162;
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),aim=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
 function add(x,y,kind,hp,speed){
   const m={x,y,kind,hp,max:hp,speed,fire:1.3+rand(),shield:i===10?5:0,age:0,post:side};
   mobs.push(m);return m
 }
 function fire(at,a,v,harm,color,damage=1){
   bullets.push({x:at.x,y:at.y,dx:Math.cos(a)*v,dy:Math.sin(a)*v,harm,color,damage,life:i===13?2.3:1.65})
 }
 function ring(m,num,offset){for(let j=0;j<num;j++)fire(m,offset+j*6.283/num,75,true,red)}
 function next(){
   side=i===6?Math.floor(made/4)%2:0;
   const x=rand()<.5?20:460,y=24+int(214);
   if(i===2)add(78+made*81+int(23)-11,made%2?192+int(28):40+int(28),"tower",7,0);
   else if(i===9)add([54,240,422][made],[64,158,68][made]+int(49)-24,"tower",15,0);
   else if(i===8)add(44+int(390),35+int(185),"egg",6,0);
   else if(heavy){
     const m=add(240,48,"beast",26+made*6,26);m.phase=made
   }else add(i===6?140+int(202):i===5?100+int(280):x,i===6?(made%2?24:235):y,i===7?"tank":"beast",i===7?6:i===4?2:3,i<0?32:i===7?32:42+int(22));
   made++
 }
 function kill(m){
   if(m.dead)return;
   m.dead=true;g.burst(m.x,m.y,gold);sample("boom",.06);
   if(i===12&&!m.ghost&&![94,386].some(x=>Math.hypot(m.x-x,m.y-132)<68)){
     const z=add(m.x,m.y,"beast",2,65);z.ghost=true;return
   }
   kills++;
   if(i===2&&m.kind==="tower")for(let j=0;j<2;j++)add(m.x+18*j,m.y,"beast",4,69);
   if(i===14&&!m.child)for(let j=0;j<2;j++)add(m.x+12*j,m.y,"beast",2,86).child=true
 }
 function update(dt){
   if(i!==4)move(dt,i===7?86:125);
   const period=g.t%4.3;
   train=70*((Math.floor(g.t/4.3)+g.m.seed)%3)+62;
   if(i===1&&period>3.72&&Math.abs(p.y-train)<19)hit();
   if(i===5&&(p.x<50||p.x>430))hit();
   if(i===3){temp=Math.min(100,temp+dt*(dist(p,posts[0])<80?18:-11));if(temp<=0)return g.finish(false,"凍結")}
   if((spawn-=dt)<=0&&(made<(i===2?5:i===14?8:goal)||def||lure||i===9)&&(!heavy||!mobs.length)){
     if(i===9&&made>=3){if(mobs.length<9)add(rand()<.5?20:460,50+int(160),"beast",3,44).guard=true}
     else if(mobs.length<16)next();
     spawn=i===9&&made<3?.3:heavy?.65:i===4?.78:i===1?.6:i===8?1.65:i===2?3:i===14?2:1.18
   }
   let near,dd=Infinity;
   let towers=0;
   for(const m of mobs){
     m.age+=dt;
     const target=def?posts[m.post]:p,a=aim(m,target);
     if(m.kind==="egg"&&m.age>7){m.kind="beast";m.speed=99;m.hp=7;ring(m,6,0)}
     if(i===9&&m.kind==="tower")towers++;
     if(m.dash>0){
       m.dash-=dt;m.x+=Math.cos(m.dir)*320*dt;m.y+=Math.sin(m.dir)*320*dt
     }else if(m.warn>0){m.warn-=dt;if(m.warn<=0)m.dash=.76}
     else if(i!==7||dist(m,p)>100){
       m.x+=Math.cos(a)*m.speed*dt;m.y+=Math.sin(a)*m.speed*dt
     }
     m.x=clamp(m.x,18,462);m.y=clamp(m.y,22,242);
     if(def&&dist(m,target)<17){m.dead=true;g.hp--;g.miss();g.burst(m.x,m.y,red);continue}
     if(i===1&&period>3.72&&Math.abs(m.y-train)<24){kill(m);continue}
     if(i===5&&(m.x<50||m.x>430)){kill(m);continue}
     const d=dist(p,m);
     if(p.dash>0&&d<31){if(i===10)m.shield=0;if(i===7)kill(m)}
     else if(d<(heavy?22:14))hit();
     if(d<dd){near=m;dd=d}
     if((m.fire-=dt)<=0){
       m.fire=2.25;
       if(i===7||i===9||m.kind==="tower")fire(m,a,87,true,red);
       if(heavy){
         if(i===15&&m.phase!==2){m.warn=.64;m.dir=a}
         if(m.phase===0)for(let j=-2;j<=2;j++)fire(m,a+j*.26,110,true,ice);
         else if(m.phase===1)ring(m,10,g.t);
         else{ring(m,14,g.t);fire(m,a,161,true,gold)}
       }
     }
   }
   if((shot-=dt)<=0&&near&&dd<range){
     const aimByHand=i===4&&(g.finger||g.held.size);
     if(aimByHand)move(dt,0,true);
     const a=aimByHand?p.a:aim(p,near);p.a=a;
     if(lure){
       for(const m of mobs)if(dist(m,p)<72){
         if(i===1)m.y+=(train-m.y)*.69;
         else m.x+=m.x>p.x?167:-167
       }
       g.burst(p.x,p.y,ice);shot=.47
     }else{
       const jam=i===9&&mobs.some(m=>m.kind==="tower"&&dist(p,m)<66);
       shot=(i===4?.083:i<0?.085:jam?.56:.23)/(g.easy?1.45:1);
       fire(p,a,330,false,i===13?ice:gold,power*(i===7?2:1));sample("beam",.04,.19)
     }
   }
   for(let j=bullets.length-1;j>=0;j--){
     const b=bullets[j];b.x+=b.dx*dt;b.y+=b.dy*dt;b.life-=dt;
     if(b.x<10||b.x>470||b.y<12||b.y>252){
       if(i===13&&!b.harm){if(b.x<10||b.x>470)b.dx*=-1;if(b.y<12||b.y>252)b.dy*=-1;b.bounce=true}
       else b.life=0
     }
     if(b.harm){if(dist(b,p)<11){hit();b.life=0}}
     else for(const m of mobs)if(!m.dead&&dist(m,b)<(heavy?25:13)){
       if(m.shield>0)m.shield--;else m.hp-=b.damage*(b.bounce?4:1);
       if(m.hp<=0)kill(m);b.life=0;break
     }
     if(b.life<=0)bullets.splice(j,1)
   }
   for(let j=mobs.length-1;j>=0;j--)if(mobs[j].dead)mobs.splice(j,1);
   if(i===1)kills=Math.min(kills,goal);
   if(i===9)kills=Math.min(3,made)-towers;
   g.status=(i===3?"熱 "+Math.round(temp)+"%　":"")+(i===9?"妨害局":"撃破")+" "+kills+" / "+goal;
   if(kills>=goal&&g.hp>0)g.finish(true)
 }
 function draw(){
   if(def)for(const q of posts){D(c,q.x,q.y,i===3?78:26,"#ffba462c");I(c,"tower",q.x,q.y,gold,3)}
   if(i===12)for(const x of [94,386]){D(c,x,132,68,"#89edff40");I(c,"tower",x,132,ice)}
   if(i===1){
     if(g.t%4.3>2.35)R(c,8,train-20,464,40,"#ff543b66");
     T(c,240,train-20,"▼  "+(4.3-g.t%4.3).toFixed(1),gold);
     if(g.t%4.3>3.72)for(let j=-1;j<11;j++)stationArt.engine(c,j*52+g.t*225%52,train)
   }
   if(i===5)for(let j=0;j<2;j++)for(let y=12;y<251;y+=4){R(c,j?430:10,y,40,4,red);R(c,(j?430:10)+5+12*Math.sin(y+g.t*2),y,22,3,gold)}
   for(const m of mobs){
     if(i===9&&m.kind==="tower")D(c,m.x,m.y,66,"#9955dd55");
     if(m.warn>0)L(c,m.x,m.y,m.x+240*Math.cos(m.dir),m.y+240*Math.sin(m.dir),red,3);
     if(m.kind==="tank")stationArt.actor(c,m.x,m.y,"armor",g.t,aim(m,p),red);
     else if(i===12)stationArt.actor(c,m.x,m.y,"ghost",g.t,0,m.ghost?"#ac85ff":ice);
     else if(heavy||i===10||i===6)stationArt.actor(c,m.x,m.y,i===6||i===11||i===15&&m.phase!==1?"dragon":"knight",g.t,0,heavy?[ice,red,gold][m.phase]:i===6?ice:gold);
     else if(m.kind==="tower")stationArt.emblem(c,i,m.x,m.y,red);
     else I(c,m.kind,m.x,m.y,i===14?"#b576fc":red);
     R(c,m.x-10,m.y-16,20*m.hp/m.max,2,m.shield?gold:red);
     if(m.shield>0){panel(c,m.x-7,m.y-5,14,14,"#aa5a2c",gold);T(c,m.x,m.y+6,m.shield,white,10)}
     if(m.kind==="egg")T(c,m.x,m.y-20,Math.ceil(7-m.age))
   }
   // Black edge along the whole shot, tail included.
   for(const b of bullets)if(b.harm){L(c,b.x,b.y,b.x-b.dx*.042,b.y-b.dy*.042,"#0b0610",7);D(c,b.x,b.y,6,"#0b0610")}
   for(const b of bullets){L(c,b.x,b.y,b.x-b.dx*.042,b.y-b.dy*.042,b.color,3);D(c,b.x,b.y,b.harm?4:2,b.harm?red:white)}
   if(i===4||i===7)stationArt.actor(c,p.x,p.y,"armor",g.t,p.a,ice);else paint()
 }
 return {update,draw}
}
