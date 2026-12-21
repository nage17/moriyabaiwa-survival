"use strict";
function sortieEscape(g){
 const {ctx:c,i,int,rand}=g,{rect:R,line:L,disk:D,panel,icon:I,text:T,ice,ink,gold,red,white,hero}=stationArt;
 const {p,move,hit,paint}=hero(g,36,132);
 const [help,hint]=[
  ["照明を避けて文書を回収。","暗い隙間を通る。"],
  ["屋根から屋根へ空白で飛び移り運転席へ。","端で横向きに回避。"],
  ["三つの祭壇に触れる。目が開いたら静止。","黄色が点灯したら止まる。"],
  ["凍結前に研究員を拾い、左の炉まで連れ帰る。","一人ずつ運び、熱を補給。"],
  ["地雷の位置を覚えて向こう岸へ。","上下の端には地雷がない。"],
  ["崩れる床を渡り工具を回収。","赤い床に戻らない。"],
  ["潜水して試料を回収。気泡で酸素を補給。","酸素が減ったら水色の気泡へ。"],
  ["ベルトの流れに逆らいプレス機の下を突破。","赤いプレスは回避で通過。"],
  ["巨獣の近くで動き続けると発覚。","静止して物音ゲージを下げる。"],
  ["動くレーザーの隙間を通り端末へ。","空白で光線を横切れる。"],
  ["金塊を拾って左の金庫へ運ぶ。","運搬中は移動が遅くなる。"],
  ["竜卵を取り、炎をかわして左の巣へ。","金色の予告の後に炎が走る。"],
  ["過去の動きを追う亡霊から逃げて灯を集める。","同じ道に戻らず大きく回る。"],
  ["氷壁が閉じる前に左右の出口を往復。","開口部を見て移動。"],
  ["実験体から逃げて電源を復旧。青いロッカーで隠れる。","暗闇の赤い目から離れる。"],
  ["異空間が崩れる前に転移石をつないで脱出。","赤い亀裂と足元の崩落に注意。"]
 ][i];
 g.help=help+" 移動＋空白で回避";g.hint=hint;
 const cargo=[3,10,11].includes(i),goal=[5,3,3,3,4,5,6,5,5,5,3,3,6,5,5,7][i];
 const stop=2.7+rand()*.6,drift=rand()*6;
 let count=0,t=0,carry=false,air=100,noise=0,phase=0,trail=[],shade=[],floor=new Map(),hot=false;
 const holes=[91,197,303,409],bubbles=[{x:165,y:72},{x:307,y:200}],beast={x:230,y:120};
 const mines=Array.from({length:7},(_,j)=>[0,1,2,3].map(v=>({x:76+53*j,y:49+v*50+int(22)}))).flat();
 const target={x:440,y:132};
 const dist=a=>Math.hypot(a.x-p.x,a.y-p.y);
 function place(){
   phase=rand()*6;t=0;
   target.x=carry||(!cargo&&count%2)?34:445;target.y=i===1?132:48+int(165);
   if(i===2){target.x=[151,389,240][count]+int(23)-11;target.y=[55,140,216][count]+int(21)-10}
 }
 place();
 function burn(){hit();if(i===1){p.x=target.x<200?448:34;p.y=132}}
 function hazards(draw){
   const a=t+phase;
   if(i===0||i===10){
     for(let j=0;j<4;j++){
       const x=94+j*94,y=132+88*Math.sin(a*1.8+j*2),r=i===0?52:34;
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
   if(i===4)for(const m of mines){
     if(draw){
       if(t<2.25||g.easy||dist(m)<39){D(c,m.x,m.y,12,ink);D(c,m.x,m.y,9,"#754052");D(c,m.x,m.y,4,red);R(c,m.x-4,m.y-5,3,2,white)}
       else R(c,m.x-2,m.y,4,2,"#546469")
     }else if(dist(m)<12)hit()
   }
   if(i===5||i===15){
     const id=Math.floor(p.x/32)+Math.floor(p.y/32)*16;
     if(draw){
       for(let j=0;j<128;j++){
         const x=j%16*32,y=Math.floor(j/16)*32;if(x<55||x>405)continue;
         const age=g.t-(floor.get(j)??Infinity);
         if(age>1.1)R(c,x,y,32,32,ink);
         else{panel(c,x,y,32,32,age>=0?"#974538":"#3d4553",age>=0?gold:"#728796");if(age>=0)L(c,x+2,y+9,x+24,y+21,ink,3)}
       }
     }else if(p.x>=64&&p.x<416){
       if(!floor.has(id))floor.set(id,g.t);if(g.t-floor.get(id)>1.1)hit()
     }
   }
   if([7,9,13,15].includes(i)){
     for(let j=0;j<4;j++){
       const x=101+j*94,cy=132+76*Math.sin(a*1.53+j),gap=i===13?Math.max(20,100-t*9):i===15?55:40;
       if(i===7){
         const u=(a+j)%2.7;
         if(draw){
           R(c,x-20,16,40,232,"#636a7588");
           for(let n=0;n<10;n++)R(c,x-18,18+(n*23+g.t*55*(j%2?1:-1)+4600)%226,36,3,"#97a0ad");
           if(u>1.36)panel(c,x-20,24,40,216,u>2?red:"#972d3988",gold)
         }else if(Math.abs(x-p.x)<21&&u>2)hit()
       }else if(draw){
         for(const [y,h] of [[12,cy-gap-12],[cy+gap,252-cy-gap]])if(h>0){
           R(c,x-5,y,11,h,i===13?ice:"#ff33397f");R(c,x-1,y,3,h,white);R(c,x-10,y,21,4,gold);R(c,x-10,y+h-4,21,4,gold)
         }
       }else if(Math.abs(p.x-x)<6&&Math.abs(p.y-cy)>gap)hit()
     }
   }
   if(i===11||i===3){
     for(let j=0;j<4;j++){
       const y=43+j*57,u=(a+j*.7)%2.9;
       if(draw&&u>1.3){
         R(c,16,y-11,448,22,u>2.05?(i===3?"#5fdfff97":"#ff552a97"):"#ffcf553b");
         if(u>2.05)for(let x=20;x<460;x+=9)D(c,x,y+Math.sin(x+g.t*28)*5,4,i===3?white:gold)
       }else if(!draw&&u>2.05&&Math.abs(p.y-y)<11)hit()
     }
   }
 }
 function update(dt){
   t+=dt;move(dt,carry?84:116);
   if(i===1&&g.cd>.5)g.cd=.5;
   if(i===7&&Math.abs(p.x-101-Math.round((p.x-101)/94)*94)<20)p.y=clamp(p.y+dt*(Math.round((p.x-101)/94)%2?68:-68),22,241);
   hazards(false);
   if(i===3||i===6){
     air-=dt*(i===3?8:11);
     if(i===6&&bubbles.some(x=>dist(x)<23))air=Math.min(100,air+dt*125);
     if(air<=0)return g.finish(false,i===3?"凍結":"酸素切れ")
   }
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
     if(cargo)carry=!carry;
     if(!carry){count++;if(i===3)air=100}
     if(count>=goal)return g.finish(g.hp>0,"耐久限界");
     place()
   }
   g.status=(i===8?"物音 "+Math.round(noise)+"　":i===3||i===6?"残量 "+Math.ceil(air)+"%　":carry?"運搬中　":"")+count+" / "+goal
 }
 function draw(){
   hazards(true);
   if(i===6||i===14)for(const v of bubbles){
     if(i===14){panel(c,v.x-11,v.y-18,22,36,"#29616a",ice);for(let j=-11;j<=-5;j+=3)R(c,v.x-6,v.y+j,12,1,ink);R(c,v.x+4,v.y,3,6,gold)}
     else{D(c,v.x,v.y,17,"#5282a4");D(c,v.x,v.y,14,"#244964");D(c,v.x-5,v.y-6,4,white);T(c,v.x,v.y+7,"O₂",ice)}
   }
   if(i===8||i===14){
     if(i===14){
       R(c,9,10,462,242,"#05030bad");
       D(c,p.x,p.y,52,"#e3d1a11a");
       for(const x of [40,440]){D(c,x,20,28,"#ff49322f");D(c,x,20,6,red)}
       if(dist(beast)<68)sample("boom",.13,.45)
     }
     stationArt.actor(c,beast.x,beast.y,"dragon",g.t,0,i===14||noise>68?red:"#914457")
   }
   for(const q of shade)stationArt.actor(c,q.x,q.y,"ghost",g.t,0,"#b784ff");
   D(c,target.x,target.y,20,ink);D(c,target.x,target.y,18,"#b7892c");D(c,target.x,target.y,16,ink);
   I(c,carry?"crate":i===3?"man":i===11?"egg":i===2||i===14?"tower":"gem",target.x,target.y,gold);
   T(c,target.x,target.y-18+Math.sin(g.t*4)*2,"▼",gold,13);
   paint();if(carry)I(c,i===11?"egg":i===3?"man":"crate",p.x,p.y-15,ice,1)
 }
 return {update,draw}
}
