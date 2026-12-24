"use strict";
function sortieEscape(g){
 const {ctx:c,i,int,rand}=g,{rect:R,line:L,disk:D,panel,icon:I,text:T,ice,ink,gold,red,white,hero}=stationArt;
 const {p,move,hit,paint}=hero(g,36,132);
 // Stations missing here are played from sortie-field.js.
 const [help,hint]={
  0:["照明を避けて文書を回収。","暗い隙間を通る。"],
  1:["屋根から屋根へ、回避で飛び移り運転席へ。","端で横向きに回避。"],
  2:["三つの祭壇を順に2周する。目が開いたら静止。","黄色が点灯したら止まる。"],
  5:["崩れる床を渡り工具を回収。落ちた床はしばらくすると戻る。","赤い床に戻らない。"],
  7:["ベルトの流れに逆らいプレス機の下を突破。","赤いプレスは回避で通過。"],
  8:["巨獣の近くで動き続けると発覚。","静止して物音ゲージを下げる。"],
  9:["動くレーザーの隙間を通り端末へ。","回避で光線を横切れる。"],
  12:["過去の動きを追う亡霊から逃げて灯を集める。","同じ道に戻らず大きく回る。"],
  14:["実験体から逃げて電源を復旧。青いロッカーで隠れる。","暗闇の赤い目から離れる。"]
 }[i];
 g.help=help;g.hint=hint;
 const goal={0:5,1:6,2:6,5:5,7:5,8:5,9:5,12:6,14:5}[i];
 const stop=2.7+rand()*.6,drift=rand()*6;
 let count=0,t=0,noise=0,phase=0,trail=[],shade=[],floor=new Map(),hot=false;
 const holes=[91,197,303,409],bubbles=[{x:165,y:72},{x:307,y:200}],beast={x:230,y:120};
 const target={x:440,y:132};
 const dist=a=>Math.hypot(a.x-p.x,a.y-p.y);
 function place(){
   phase=rand()*6;t=0;
   target.x=count%2?34:445;target.y=i===1?132:48+int(165);
   if(i===8){target.x=[150,330,330,150,440][count];target.y=[66,204,60,200,132][count]}
   if(i===2){target.x=[151,389,240][count%3]+int(23)-11;target.y=[55,140,216][count%3]+int(21)-10}
 }
 place();
 function burn(){hit();if(i===1){p.x=target.x<200?448:34;p.y=132}}
 function hazards(draw){
   const a=t+phase;
   if(i===0){
     for(let j=0;j<4;j++){
       const x=94+j*94,y=132+88*Math.sin(a*1.8+j*2),r=52;
       if(draw){
         for(let h=0;h<r;h+=4)L(c,x,17,x-r+2*h,y,gold+"33",3);
         D(c,x,y,r,gold+"4d");D(c,x,y,r-8,gold+"2b");I(c,"tower",x,23,red,1)
       }else if(Math.hypot(x-p.x,y-p.y)<r)hit()
     }
   }
   if(i===1){
     if(draw)for(let j=0;j<5;j++){
       const x=j*106+3;
       panel(c,x,84,71,96,"#445066","#9baaaa");
       for(let b=7;b<68;b+=8)R(c,x+b,90,3,82,"#2a3448");
       for(let b=0;b<2;b++)R(c,x+6,89+b*80,60,3,gold);
       if(j===0||j===4)I(c,"train",x+33,132,red,3)
     }
     else if(p.dash<=0&&(Math.abs(p.y-132)>48||holes.some(x=>Math.abs(p.x-x)<17)))burn()
   }
   if(i===2){
     const u=t%(stop+1.75);hot=u>stop;
     if(draw){
       D(c,242,127,33,ink);D(c,242,127,28,hot?red:u>stop-.72?gold:"#455566");
       R(c,220,124,44,5,white);if(hot){D(c,242,126,14,white);D(c,242,126,9,ink);D(c,244,123,3,white)}
       T(c,242,176,hot?"静止":u>stop-.72?"停止準備":"進め")
     }else if(hot&&p.moving&&g.ifr<=0){hit();p.x=36;p.y=132}
   }
   if(i===5){
     const id=Math.floor(p.x/32)+Math.floor(p.y/32)*16;
     if(draw){
       for(let j=0;j<128;j++){
         const x=j%16*32,y=Math.floor(j/16)*32;if(x<55||x>405)continue;
         const age=g.t-(floor.get(j)??Infinity);if(age>8.5)floor.delete(j);
         if(age>1.1)R(c,x,y,32,32,ink);
         else{panel(c,x,y,32,32,age>=0?"#974538":"#3d4553",age>=0?gold:"#728796");if(age>=0)L(c,x+2,y+9,x+24,y+21,ink,3)}
       }
     }else if(p.x>=64&&p.x<416){
       if(!floor.has(id))floor.set(id,g.t);if(g.t-floor.get(id)>1.1)hit()
     }
   }
   if(i===7||i===9){
     for(let j=0;j<4;j++){
       const x=101+j*94,cy=132+76*Math.sin(a*1.53+j),gap=40;
       if(i===7){
         const u=(a+j)%2.7;
         if(draw){
           R(c,x-20,16,40,232,"#636a7588");
           for(let n=0;n<10;n++)R(c,x-18,18+(n*23+g.t*55*(j%2?1:-1)+4600)%226,36,3,"#97a0ad");
           if(u>1.36)panel(c,x-20,24,40,216,u>2?red:"#972d3988",gold)
         }else if(Math.abs(x-p.x)<21&&u>2)hit()
       }else if(draw){
         for(const [y,h] of [[12,cy-gap-12],[cy+gap,252-cy-gap]])if(h>0){
           R(c,x-5,y,11,h,"#ff33397f");R(c,x-1,y,3,h,white);R(c,x-10,y,21,4,gold);R(c,x-10,y+h-4,21,4,gold)
         }
       }else if(Math.abs(p.x-x)<6&&Math.abs(p.y-cy)>gap)hit()
     }
   }
 }
 function update(dt){
   t+=dt;move(dt,116);
   if(i===1&&g.cd>.5)g.cd=.5;
   if(i===7&&Math.abs(p.x-101-Math.round((p.x-101)/94)*94)<20)p.y=clamp(p.y+dt*(Math.round((p.x-101)/94)%2?68:-68),22,241);
   hazards(false);
   if(i===8){beast.y=132+Math.sin(g.t*.85+drift)*37;noise=clamp(noise+(p.moving&&dist(beast)<125?dt*65:-dt*84),0,100);
     if(noise>=100){hit();noise=0;beast.y=p.y}
   }
   if(i===12){
     if(!trail.length||g.t-trail.at(-1).t>.05)trail.push({x:p.x,y:p.y,t:g.t});
     if(trail.length>88)trail.shift();
     shade=[trail.at(-32),trail.at(-73)].filter(Boolean);if(shade.some(v=>dist(v)<17))hit()
   }
   if(i===14){
     const hidden=bubbles.some(v=>dist(v)<23);
     const a=Math.atan2(p.y-beast.y,p.x-beast.x);
     if(!hidden){
       beast.x+=dt*Math.cos(a)*(61+count*6);beast.y+=dt*Math.sin(a)*(61+count*6);
       if(dist(beast)<24)hit()
     }else{beast.x+=dt*(240-beast.x);beast.y+=dt*(140-beast.y)}
   }
   if(dist(target)<22){
     sample("gem");g.burst(target.x,target.y,ice);
     count++;
     if(count>=goal)return g.finish(g.hp>0,"耐久限界");
     place()
   }
   g.status=(i===8?"物音 "+Math.round(noise)+"　":"")+count+" / "+goal
 }
 function draw(){
   hazards(true);
   if(i===14)for(const v of bubbles){
     panel(c,v.x-11,v.y-18,22,36,"#29616a",ice);for(let j=-11;j<=-5;j+=3)R(c,v.x-6,v.y+j,12,1,ink);R(c,v.x+4,v.y,3,6,gold)
   }
   if(i===8||i===14){
     if(i===14){
       R(c,9,10,462,242,"#05030bad");
       D(c,p.x,p.y,52,"#e3d1a11a");
       for(const x of [40,440]){D(c,x,20,28,"#ff49322f");D(c,x,20,6,red)}
       if(dist(beast)<68)sample("boom",.13,.45)
     }
     const z=i===8?3:1;c.save();c.translate(Math.round(beast.x),Math.round(beast.y));c.scale(z,z*(i===8?1+Math.sin(g.t*1.6)*.04:1));
     stationArt.actor(c,0,0,"dragon",i===8&&noise<68?0:g.t,0,i===14||noise>68?red:"#914457");c.restore();
     if(i===8){R(c,beast.x-40,beast.y-62,80,7,ink);R(c,beast.x-39,beast.y-61,78*noise/100,5,noise>68?red:gold);if(noise<40)T(c,beast.x+34+Math.sin(g.t)*5,beast.y-34,"Z",ice,14)}
   }
   for(const q of shade)stationArt.actor(c,q.x,q.y,"ghost",g.t,0,"#b784ff");
   D(c,target.x,target.y,20,ink);D(c,target.x,target.y,18,"#b7892c");D(c,target.x,target.y,16,ink);
   if(i===0){R(c,target.x-7,target.y-9,14,18,white);for(let j=0;j<4;j++)R(c,target.x-4,target.y-5+j*4,8,1,"#6b5a4a")}
   else I(c,{2:"tower",5:"crate",9:"tower",12:"tower",14:"tower"}[i]||"gem",target.x,target.y,gold);
   T(c,target.x,target.y-18+Math.sin(g.t*4)*2,"▼",gold,13);
   paint()
 }
 return {update,draw}
}
