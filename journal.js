"use strict";
// Shared with combat. Ratings are display units, never a second source of buffs.
function heroCrit(p,s){return .05+.04*p.gear.dice.support+(s?.crit||0)+(s?.regiments?.[5]===4&&p.hp<=p.maxHp*.5?.25:0)}
function heroCritPower(p,s=run.op?.stats){
  const dice=p.gear.dice,base=2+.2*dice.attack;
  if(!s)return dice.evolved?base*2:base;
  return base+(dice.evolved?.5:0)+(s.strike||0);
}
function marchRP(o,units){return Math.round(units*o.front.rp*(1+o.stats.rp))}
function heroRecovery(s=run.op?.stats){return 3*(1-(s?.dash||0))}
function heroStride(p,s=run.op?.stats){return p.speed*(1+(s?.stride||0))*([1,.9,1.2,.92,1][p.orders?.policy]||1)*(p.frost>0&&s?.boots!==1?.61:1)}
function journalOpen(){return document.getElementById("journal").open}
function initLedger(o,p){
  const l=o.bag.log??={time:0,perfect:0,hurt:0,peak:0,weapons:{},chapters:{},balance:researchData(p).points};
  l.chapters[o.rank]??={earned:0,spent:0};
  if(l.area!==o.i+"-"+o.leg)journalSector(o);
}
function journalSector(o){
  const l=o.bag.log;
  if(l.area)l.last=l.current;
  l.area=o.i+"-"+o.leg;l.current={name:o.name+" ・ "+(o.leg+1)+"区",time:0,weapons:{}};
}
function syncLedger(){
  const o=run.op,l=o.bag.log,points=researchData(run.player).points;
  const d=points-l.balance;
  l.chapters[o.rank][d<0?"spent":"earned"]+=Math.abs(d);
  l.balance=points;
}
function journalHit(e,n,key){
  if(!(n>0&&e.hp>0))return;
  const l=run.op.bag.log,actual=Math.min(n,e.hp);
  l.peak=Math.max(l.peak,n);
  (l.weapons[key]??={damage:0,kills:0}).damage+=actual;
  (l.current.weapons[key]??={damage:0,kills:0}).damage+=actual;
  if(n>=e.hp)e.finisher=key;
}
function journalKill(e){
  const l=run.op.bag.log,k=e.finisher;
  if(!k)return;
  if(l.weapons[k])l.weapons[k].kills++;
  if(l.current.weapons[k])l.current.weapons[k].kills++;
}
function heroHaste(p){
  // Expedition attack speed grows linearly, unlike stacking interval reductions.
  return run.op?1/(1+.25*p.gear.ball.support):Math.max(.25,1-.15*p.gear.ball.support);
}
function attackInterval(p,haste,base=false){
  const a=base ? .71 : p.rate;
  switch(p.weapon){
    case "sword":return a*.8*haste;
    case "crystal":return a*haste;
    case "axe":return .9*haste;
    case "hammer":return 1.18*haste;
    case "scythe":return 1.04*haste;
    case "bow":return Math.max(.38,1.06*haste*a/.71);
    case "spear":return Math.max(.68,1.05*haste);
    case "fist":return Math.max(.075,(.56-.087*(base?1:p.skills[0].attack))*haste);
  }
}
function gearFactor(s,boss,p){return 1+s.power+(p?.furnaceEnd>run.t&&s.regiments[1]===4?.25:0)+(boss?s.boss:s.mob)}
// Keep the first +75% intact. Every further bonus still increases damage.
// Cursed gear adds its hex after the curve, so it never diminishes.
function marchPower(scale,hex=0){
  if(scale<=1.75)return Math.max(.1,scale)+hex;
  const extra=scale-1.75;
  return 1.75+extra/(1+extra/1.6)+hex;
}
function marchBaseScale(o,s,boss,p){
  return gearFactor(s,boss,p)+((o.sortiePower||1)-1)+(boss?institute.stars(s,o.stars)-1:0);
}
function journalStats(p,o){
  const g=p.gear,s=o.stats,policy=p.orders?.policy,just=p.perfectUntil>run.t;
  const pct=x=>+(x*100).toFixed(2)+"%",num=x=>+x.toFixed(2),seconds=x=>num(x)+"秒";
  const add=x=>(x>=0?"+":"")+pct(x);
  const w=p.weapon,haste=heroHaste(p);
  const cd=attackInterval(p,haste),base=attackInterval(p,1,true);
  const damage=b=>marchPower(marchBaseScale(o,s,b,p),s.hex)*(1+.02*g.steel.support)*orderDamage(p,b);
  function damageNote(boss){
    const scale=marchBaseScale(o,s,boss,p);
    return "装備・研究・地下支援"+(boss?"・赤星":"")+" 合計"+add(scale-1)+"（＋75%を超えた分は伸びが緩やかに）"+(s.hex?" ＋ 呪力 "+pct(s.hex)+"（緩やかにならない）":"")+"。実効 "+pct(marchPower(scale,s.hex))+" × 圧延機 "+pct(1+.02*g.steel.support)+" × 国家方針 "+pct(orderDamage(p,boss))+"。技ごとの条件・敵の耐性を除く。";
  }
  const defense=1-(1-.08*g.field.support)*(1-s.guard)*(policy===3?.7:1);
  const crit=p.focusEnd>run.t||just&&s.armed==="spear"?1:Math.min(1,heroCrit(p,s));
  const factor=heroCritPower(p,s),speed=heroStride(p,s),rp=marchRP(o,1);
  // Percentage chance uses 10 points per percentage point. Multipliers use 100 as base.
  return [
    ["生命力",p.maxHp,"HP "+Math.ceil(p.hp)+"/"+p.maxHp,"基礎HP 100　装甲・強化 ＋"+(p.maxHp-100)+"。現在の残機は "+o.lives+"。"],
    ["防御力",Math.round(defense*1000),"軽減"+pct(defense),"防御10点で1%。雑魚の通常被害を軽減。鋼板 "+pct(.08*g.field.support)+"、装備 "+pct(s.guard)+"、方針 "+(policy===3?"30":"0")+"% を残りの被害に順に適用。固定被害は対象外。★2以降は被弾後3秒間、自動回復が低下。ジャスト回避で解除。"],
    ["攻撃力",num(100*damage(false)),pct(damage(false)),damageNote(false)],
    ["対ボス",num(100*damage(true)),pct(damage(true)),damageNote(true)],
    ["会心値",Math.round(crit*1000),pct(crit),"10点で会心率1%。基礎 50 ＋ 幸運の硬貨 "+40*g.dice.support+" ＋ 装備・研究 "+Math.round(s.crit*1000)+"。"+(just&&s.armed==="spear"?"覚醒槍で確定会心。":"上限100%。")],
    ["会心威力",Math.round(factor*100),"×"+num(factor),"基礎 200 ＋ 真鍮のサイコロ "+20*g.dice.attack+"。"+(g.dice.evolved?"進化で＋50点。":"100点あたり通常の1倍。")+" 部位研究 ＋"+num(s.strike*100)+"pt。"],
    ["攻撃速度",Math.round(100*base/cd),seconds(cd),"主武器の"+(w==="spear"?"連突の再使用":"攻撃間隔")+"。基準 "+seconds(base)+" → "+seconds(cd)+"。速度指数は基準間隔 ÷ 現在間隔 × 100。"],
    ["機動力",num(speed),add(speed/182-1),"基準 182 px/秒。成長後 "+num(p.speed)+" × 装備 "+pct(1+s.stride)+" × 方針 "+pct([1,.9,1.2,.92,1][policy]||1)+(p.frost>0&&s.boots!==1?" × 凍結 61%":"")+"。"],
    ["回避短縮",Math.round(s.dash*1000),seconds(heroRecovery(s)),"10点で1%短縮。基礎3秒 × "+pct(1-s.dash)+"。再使用まで "+seconds(p.evadeCD||0)+"。"],
    ["身かわし",60*g.cloak.attack,pct(.06*g.cloak.attack),"雪中迷彩 1 Lv につき60点。10点で1%の確率で被弾を無効化。固定被害を除く。"],
    ["回収半径",p.magnet+s.magnet,add((p.magnet+s.magnet)/79-1),"結晶の吸引距離。基礎 79 px ＋ 結晶磁石 "+(p.magnet-79)+" px ＋ 部位研究 "+s.magnet+" px。"],
    ["研究効率",num(100*(1+s.rp)),rp+" RP/体","雑魚1体の基礎 "+o.front.rp+" RP × "+pct(1+s.rp)+"。端数は四捨五入。探索などの固定報酬を除く。"],
    ["耐寒値",s.boots===1?1000:120*g.cold.support,s.boots===1?"減速無効":seconds(1.9*(1-.12*g.cold.support)),"冷気弾による減速。基礎1.9秒、10点につき1%短縮。覚醒した雪原の脚甲で減速無効。"],
    ["経験効率",num(100+5*g.pen.support+100*s.xp),pct(1+.05*g.pen.support+s.xp),"結晶からの獲得経験値。基礎100 ＋ 工業教本 "+5*g.pen.support+" ＋ 部位研究 "+num(100*s.xp)+"。"],
    ["毒耐性",Math.round(1000*s.toxin),"軽減"+pct(s.toxin),"10点で1%軽減。毒・竜毒・胞子感染の継続被害に適用。毒1回 3 → "+num(3*(1-s.toxin))+"。着弾時の直接被害は対象外。"],
    ["止血力",Math.round(1000*s.bleedGuard),"軽減"+pct(s.bleedGuard),"10点で1%軽減。科学部の合挽肉による出血1回の被害は最大HPの "+pct(.012*(1-s.bleedGuard))+"。"],
    ["行動耐性",Math.round(1000*s.control),"短縮"+pct(s.control),"10点で1%短縮。拘束・麻痺・凍結で動けない時間を短縮。移動の減速には耐寒値を適用。"],
    ["対精鋭",Math.round(100+100*s.elite),pct(1+s.elite),"守衛と精鋭への攻撃補正。装備・研究の合計に加算し、＋75%を超えた分は伸びが緩やかに。"],
    ["遠隔会心",Math.round(Math.min(1,crit+s.aim)*1000),pct(Math.min(1,crit+s.aim)),"距離180以上の会心率。通常会心値に観測兵の帽子の "+Math.round(1000*s.aim)+" 点を加算。上限100%。"],
    ["復活値",100*g.bell.support,pct(.1*g.bell.support),"守りの聖像1段階につき復活率＋10%。残機を使う前に判定。"]
  ];
}

// Pixel stamps in medal enamel. Each stroke is rasterized on the integer grid.
function diaryRaster(w,h){
  const c=document.createElement("canvas");c.width=w;c.height=h;
  const g=c.getContext("2d");g.imageSmoothingEnabled=false;
  function box(x,y,a,b,color){g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b))}
  function line(x,y,X,Y,col,size=1){
    const steps=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))));
    for(let j=0;j<=steps;j++)box(x+(X-x)*j/steps,y+(Y-y)*j/steps,size,size,col)
  }
  function disc(x,y,r,col){for(let i=-r;i<=r;i++){const n=Math.floor(Math.sqrt(r*r-i*i));box(x-n,y+i,2*n+1,1,col)}}
  function star(x,y,k=1){
    ["    a    ","    a    ","   aaa   ","aaaaaaaaa"," bbaaaab ","  bbaab  ","  babab  "," ab   ba "].forEach((s,j)=>[...s].forEach((v,i)=>{if(v!==" ")box(x+(i-4)*k,y+(j-3)*k,k,k,v==="a"?"#ffe39a":"#d57836")}))
  }
  return {c,g,box,line,disc,star};
}
const diaryIcons=[];
function diaryIcon(i){
  if(!diaryIcons[i]){
    const {c,box:b,line:l,disc:d,star}=diaryRaster(22,22);
    const gold="#efae49",white="#fff3c2",red="#f04838",blue="#65c4cf",steel="#a3c5d7",ink="#251b27",shade="#994432";
    d(11,11,10,ink);d(11,10,10,"#896133");d(11,10,9,white);d(11,10,8,"#304052");d(11,11,8,"#162130");
    const cross=(x,y,col)=>{b(x-1,y-3,3,7,col);b(x-3,y-1,7,3,col)};
    switch(i){
      case 0:d(8,9,4,red);d(14,9,4,red);for(let j=0;j<7;j++)b(5+j,11+j,13-j*2,1,j<4?red:shade);cross(11,10,white);break;
      case 1:for(let j=0;j<12;j++){let a=Math.min(6,12-j);b(11-a,5+j,2*a+1,1,gold);b(12-a,5+j,Math.max(0,2*a-1),1,j?blue:white);b(11,6+j,a,1,"#436383")}star(11,9);break;
      case 2:l(6,15,15,6,steel,3);l(7,14,16,5,white);l(5,17,9,13,shade,2);l(5,11,10,16,gold,2);b(4,16,3,2,white);break;
      case 3:b(5,6,13,7,red);b(6,13,11,2,shade);for(let x of [5,10,15])b(x,4,3,3,gold);b(10,10,3,5,ink);l(4,16,17,16,gold);break;
      case 4:for(let r of [6,4,2])d(11,10,r,r===4?ink:red);for(let j of [4,15]){b(j,10,4,1,white);b(11,j-1,1,4,white)}b(11,10,1,1,white);break;
      case 5:for(let j=0;j<8;j++){let a=j*Math.PI/4;l(11,10,11+Math.cos(a)*7,10+Math.sin(a)*7,red,2)}star(11,10);break;
      case 6:for(let x of [4,9,14]){l(x,6,x+3,10,gold,2);l(x+3,10,x,14,white,2)}break;
      case 7:b(7,5,6,10,shade);b(7,5,6,3,gold);b(11,12,6,4,gold);b(7,15,11,2,white);for(let j=0;j<3;j++)b(4+j,8+j*2,6-j,1,blue);break;
      case 8:d(11,11,6,gold);d(11,11,5,ink);b(9,3,5,2,white);l(11,11,11,7,red,2);l(11,11,14,12,white);break;
      case 9:for(let j=-5;j<=5;j++){let a=5-Math.abs(j);b(11-a,10+j,2*a+1,1,blue)}l(6,15,16,5,white,2);l(4,12,9,7,gold);break;
      case 10:d(11,11,6,red);d(11,11,3,ink);b(5,4,13,7,ink);for(let x of [5,14]){b(x,6,3,6,red);b(x,5,3,3,white)}b(10,4,2,2,blue);break;
      case 11:b(9,4,5,7,steel);b(8,4,7,2,white);for(let j=0;j<7;j++){const a=Math.min(j,4);b(9-a,9+j,5+2*a,1,j<2?white:blue)}b(9,12,2,2,white);b(13,10,1,1,white);break;
      case 12:for(let j=0;j<6;j++){let a=j*Math.PI/3;l(11,10,11+Math.cos(a)*7,10+Math.sin(a)*7,blue,2)}d(11,10,2,white);break;
      case 13:b(5,6,13,10,gold);b(5,5,6,9,white);b(12,5,6,9,white);b(11,6,1,10,shade);for(let j of [7,9,11]){b(6,j,4,1,shade);b(13,j,4,1,shade)}b(14,4,2,6,red);break;
      case 14:d(11,10,6,"#62bf65");d(8,9,2,ink);d(14,9,2,ink);b(8,14,7,3,white);for(let j of [9,11,13])b(j,15,1,2,ink);break;
      case 15:for(let j=0;j<8;j++)b(11-j*.7,4+j,1+j*1.4,1,red);d(11,12,5,red);cross(11,12,white);break;
      case 16:for(const x of [7,15]){d(x,x===7?13:7,4,steel);d(x,x===7?13:7,2,ink)}l(8,9,14,12,gold,2);break;
      case 17:for(let j=0;j<3;j++){l(5,10+j*3,11,6+j*3,gold,2);l(11,6+j*3,16,10+j*3,white,2)}break;
      case 18:l(5,15,16,4,white,2);b(11,4,7,2,red);b(16,4,2,7,red);l(4,11,9,16,gold);break;
      case 19:d(11,10,6,gold);d(11,10,5,shade);cross(11,10,white);b(9,3,5,2,gold);
    }
    diaryIcons[i]=c;
  }
  const icon=diaryIcons[i].cloneNode();icon.getContext("2d").drawImage(diaryIcons[i],0,0);return icon;
}
function diaryPortrait(){
  const {c,g,box:b,line:l,disc:d,star}=diaryRaster(134,113);
  let seed=1922;
  const rnd=n=>(seed=seed*16807%2147483647)%n;
  const sky=["#342439","#613144","#993e43","#c65041","#e67449","#f79a59","#ffbe68","#ffda85"];
  for(let y=0;y<79;y++)b(0,y,134,1,sky[Math.floor(y/10)]);
  for(let j=0;j<95;j++)b(rnd(134),rnd(63),rnd(23)+2,1+rnd(2),"#ffa46129");
  d(67,41,30,"#ffd477");d(67,41,27,"#fff1b3");
  for(let x=0;x<134;x+=5)b(x,55-rnd(11),6,28,"#ad5045");
  function tower(x,y,w,col){
    b(x-w,y,w*2+1,85-y,col);b(x-w-2,y,2*w+5,2,"#271f33");
    l(x,y,x,y-26,col);for(let j=0;j<18;j++){const a=Math.floor(j*w/18);b(x-a,y-18+j,2*a+1,1,col)}
    l(x,y-18,x-w,y-1,"#efa04a");star(x,y-26);
    for(let j=0;j<4;j++)b(x-w+1,y+3+j*6,2*w-1,1,"#803a35");
    d(x,y+8,w-1,goldColor);d(x,y+8,w-2,"#2e2632");l(x,y+8,x,y+5,goldColor);l(x,y+8,x+2,y+8,goldColor)
  }
  const goldColor="#ffc676";
  for(let x of [4,15,104,114,127]){
    let y=26+rnd(21);b(x,y,5,47,"#503042");b(x-1,y,7,2,"#291c31");
    for(let j=1;j<5;j++)b(x,y+j*5,5,2,"#c05d46");
    for(let j=0;j<17;j++)d(x+2+j,y-4-j*2,2+rnd(4),"#43253a70");
  }
  tower(31,42,6,"#492335");tower(98,51,5,"#492335");
  for(let x=0;x<134;x+=10){
    const y=64-rnd(6);b(x,y,10,23,"#281f31");b(x,y-2,7,2,"#592839");
    for(let j=0;j<3;j++)for(let i=0;i<2;i++)b(x+2+i*4,y+3+j*5,2,3,rnd(3)?"#de7540":"#59333b")
  }
  for(let side of [-1,1]){
    const x=67+side*55;b(x,9,2,83,"#211c2b");b(x,9,1,83,"#f0b85e");d(x,8,2,goldColor);
    for(let j=1;j<30;j++){
      const y=12+Math.round(3*Math.sin(j*.2)),u=x-side*j;
      b(u,y,1,22-j*.23,j<9?"#a51b28":j<19?"#e53427":"#b61928");b(u,y,1,1,"#ff7b3c");b(u,y+20-j*.23,1,1,"#ec932f");
    }star(x-side*11,24)
  }
  b(0,81,134,32,"#253047");for(let j=0;j<170;j++)b(rnd(134),82+rnd(31),rnd(9),1,rnd(2)?"#445269":"#172033");
  for(let x of [14,118]){b(x,71,2,26,"#111724");d(x,72,9,"#ffa74b28");b(x-2,69,6,7,"#251b2a");b(x-1,70,4,5,goldColor);b(x,70,2,4,"#fff7d4")}
  for(let j=0;j<4;j++){b(22+j*5,106-j*4,90-j*10,5,"#161725");b(22+j*5,106-j*4,90-j*10,1,"#888592")}
  b(37,92,60,2,"#ffcb70");star(67,102);
  // Stepped rays and a dark keyline keep the pale sprite legible against the sun.
  for(let side of [-1,1]){
    for(let j=0;j<5;j++){
      const x=67+side*(29-j*2),y=88-j*3;
      l(x,y,x+side*2,y-5,"#ffc35c",2);l(x,y,x-side*4,y-2,"#ffdf87");
    }
  }
  const im=enemyArt.player.image,[sx,width]=playerFrames.front,h=67,w=Math.round(h*width/im.height);
  const stamp=diaryRaster(w,h);
  stamp.g.drawImage(im,sx,0,width,im.height,0,0,w,h);
  stamp.g.globalCompositeOperation="source-in";stamp.box(0,0,w,h,"#37172a");
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,2]])g.drawImage(stamp.c,Math.round(67-w/2)+dx,25+dy);
  g.drawImage(im,sx,0,width,im.height,Math.round(67-w/2),25,w,h);
  for(let j=0;j<72;j++)b(rnd(134),rnd(107),1,1,"#ffe6a8ac");
  return c;
}

function equipmentDelta(id,p,o){
  const weapon=typeof id==="string"?id:p.weapon,slots=o.bag.slots.slice();
  if(typeof id==="number")slots[gearSlot(id)]=id;
  const stats=relicStats({...o.bag,slots},weapon);
  const next={...p,weapon,rate:.71*(["bow","crystal","sword"].includes(weapon)?.85**p.skills[0].support:1)};
  const before=journalStats(p,o),after=journalStats(next,{...o,stats});
  return after.flatMap(([name,,result],i)=>before[i][2]===result?[]:[name+" "+before[i][2]+" → "+result]).join("　");
}
function openJournal(direct=false){
  if(!run?.op||mode!=="pause"||journalOpen())return;
  const panel=ui.journal,o=run.op,p=run.player,b=o.bag,l=b.log;
  const fmt=n=>Math.round(n).toLocaleString("ja-JP");
  let tab=0,selected=4,scope=0,catalogId=b.owned.at(-1)??32;
  function render(){
    syncLedger();
    for(const el of panel.querySelectorAll(".j-controls button"))el.dispose();
    panel.innerHTML='<header><strong>★ 遠征手帳</strong><span>СССР　 /　1922</span><b>'+fmt(p.research.points)+' RP</b><button type="button" aria-label="手帳を閉じる">戻る ×</button></header><nav></nav><div class="j-spread"><aside></aside><section></section></div>';
    panel.querySelector("header button").onclick=()=>panel.close();
    let requestedSlot=null;
    const nav=panel.querySelector("nav"),left=panel.querySelector("aside"),right=panel.querySelector("section");
    ["状態","装備","武器研究","鍛造","作戦図","戦績","装備図鑑","共鳴","設定","部位研究"].forEach((label,i)=>{
      const el=button(label,"",()=>{
        if(i===9){institute.open(undefined,()=>{render();navFocus(i)});return}
        if(i===2||i===3||i===1){
          const child=i===2?ui.research:ui.kit;
          if(i===2)ui.research.openTree();else openKit(i===3,requestedSlot);
          if(child.open)child.addEventListener("close",()=>{if(panel.open){run.refreshPauseInventory();render();navFocus(i)}},{once:true});
        }else{tab=i;render();panel.scrollTop=0;navFocus(i)}
      });
      el.prepend(diaryIcon([0,1,11,3,13,17,19,5,8,12][i]));el.setAttribute("aria-pressed",String(tab===i));nav.append(el)
    });
    function navFocus(i){panel.querySelectorAll("nav button")[i].focus({preventScroll:true})}
    left.innerHTML='<div class="j-id">赤衛隊　<span>Lv. '+p.level+'</span></div>';
    left.append(diaryPortrait());
    const summary=document.createElement("div");
    summary.innerHTML='<div class="j-id">★'+o.rank+' '+o.name+'<span>残機 '+o.lives+'</span></div><div class="j-health"><div style="width:'+Math.max(0,Math.min(100,p.hp/p.maxHp*100))+'%"></div><b>HP　'+Math.ceil(p.hp)+' / '+p.maxHp+'</b></div>';
    left.append(summary);
    [p.weapon,...b.slots].forEach((id,i)=>{
      const item=button("","j-gear",()=>{requestedSlot=i-1;nav.children[1].click()});
      if(id!=null)item.append(marchIcon(id));else item.append(document.createElement("i"));
      const tag=document.createElement("small");tag.textContent=["武器",...gearSlots][i];
      item.append(tag,id==null?"未装着":marchName(id));left.append(item)
    });
    const title=t=>{const h=document.createElement("h3");h.textContent=t;right.append(h)};
    const note=t=>{const a=document.createElement("p");a.textContent=t;right.append(a);return a};
    if(tab===0){
      title("能力記録　／　数値 → 実効値");
      const stats=journalStats(p,o),grid=document.createElement("div");grid.className="j-grid";right.append(grid);
      const detail=note("");detail.className="j-detail";detail.setAttribute("aria-live","polite");
      function select(i){
        selected=i;Array.from(grid.children).forEach((e,j)=>e.setAttribute("aria-pressed",String(i===j)));
        detail.textContent=stats[i][0]+"　"+stats[i][3];
      }
      stats.forEach(([name,value,result],i)=>{
        const a=button("","",()=>select(i));a.setAttribute("aria-label",name+" "+value+"、効果 "+result);
        a.innerHTML="<span>"+name+"</span><b>"+value+"</b><em>"+result+"</em>";
        a.prepend(diaryIcon(i));grid.append(a)
      });select(selected);
      const effects=[doctrines[p.orders?.policy||0].join("　")];
      if(p.focusEnd>run.t)effects.push("鏡面装甲　確定会心 残り"+(p.focusEnd-run.t).toFixed(1)+"秒");
      if(p.perfectUntil>run.t)effects.push("ジャスト回避 ＋50% 残り"+(p.perfectUntil-run.t).toFixed(1)+"秒");
      if(p.buff>0)effects.push("武器強化 ＋50% 残り"+p.buff.toFixed(1)+"秒");
      for(const k of [o.stats.armed,o.stats.armor,o.stats.head,o.stats.boots,o.stats.medal])if(k!=null)effects.push(marchSpecial[k]);
      note("◆ "+effects.join("　／　"));
      for(const text of activeRegalia(o,p))note(text);
      if(o.stats.patents)note("★ 部位研究　"+institute.summary(o.stats));
    }else if(tab===6){
      collectionPage(right,o,p,render,catalogId,id=>catalogId=id);
    }else if(tab===7){
      title("特殊共鳴　／　発動条件");
      note(resonanceGuide(p)).style.whiteSpace="pre-line";
      title("現在の武器・補助スキル");note(pauseInventory()).style.whiteSpace="pre-line";
    }else if(tab===8){
      journalSettings(right,panel);
    }else if(tab===4){
      note("探索報酬　"+marchName(regalia.siteIds[o.i])+(b.sites[o.i]===3?"　回収済":"　"+b.sites[o.i]+"/3"));
      title("第 "+o.rank+" 章　"+chapterNames[o.rank-1]);
      note("第"+(o.leg+1)+"区　"+marchGoal(o)+"　｜　"+districts[o.i][0]);
      note("赤星 "+o.stars+"/3　"+starTasks[o.rank-1]+"　／　対ボス ＋"+starBonus(o)+"%");
      note("探索 "+fieldCount(b)+"/48　"+(fieldJobs[b.sites[o.i]]||"本面の探索完了"));
      const memo=o.bag.tunnels?.[o.site?.target??o.i]?.mission;
      if(memo)note("地下任務　"+dispatch.name(o.site?.target??o.i,memo)+(memo.won?"　完了":""));
      dispatch.archive(right,o);
      note(vault.report(o));note(vault.story(b));
      if(!b.blackSun)note("青矢印　"+(o.site?.k===4?"八首融合の祭壇へ":o.site?.k===5?"黒陽の奥殿へ":"第16面で未回収の地下に再接続")+"　／　未回収 "+(b.sites.flatMap((v,i)=>v===3?[]:[i+1]).join("・")||"なし"));
      note(vault.title(o)+"　下の階段で途中帰還。探索は次の星灯で保存。"+(o.sortiePower>1?" 工廠・攻撃＋15%":"")+(o.sortieGuard<1?" 変電所・直撃−20%":""));
      const map=document.createElement("div");map.className="j-map";right.append(map);
      operations.forEach(([name],i)=>{
        const a=document.createElement("div");a.className=i===o.i?"here":i<o.i?"past":"";
        a.textContent=(i===o.i?"▶ ":String(i+1).padStart(2,"0")+" ")+name+"　"+b.sites[i]+"/3";map.append(a)
      });
      note(ores.map((name,i)=>name+" ×"+b.stock[i]).join("　"));
    }else{
      title("戦闘報告　／　通算 "+fmt(o.total)+" 撃破");
      note("最大単発 "+fmt(l.peak)+"　 被ダメージ "+fmt(l.hurt)+"　 ジャスト回避 "+fmt(l.perfect)+" 回");
      const filter=document.createElement("div");filter.className="j-filter";right.append(filter);
      [l,l.current,l.last].forEach((obj,i)=>{
        const a=button(["通算","現在の区画","直前の区画"][i],"",()=>{scope=i;render()});
        a.disabled=!obj;a.setAttribute("aria-pressed",String(scope===i));filter.append(a)
      });
      const group=[l,l.current,l.last][scope];
      note((group.name||"遠征記録")+"　"+clock(Math.floor(group.time))+"　／　DPSは区間全体の平均。最大単発以外は超過分を除外");
      const table=document.createElement("table");right.append(table);
      table.innerHTML="<tr><th>攻撃元</th><th>ダメージ</th><th>DPS</th><th>撃破</th></tr>";
      for(const [key,v] of Object.entries(group.weapons).sort((a,b)=>b[1].damage-a[1].damage)){
        const name=starterLabels[key]||workshop.find(a=>a.id===key)?.attack||key;
        const row=table.insertRow();for(const n of [name,fmt(v.damage),fmt(v.damage/Math.max(.01,group.time)),v.kills])row.insertCell().textContent=n;
      }
      if(!Object.keys(group.weapons).length)note("命中するとここに戦績が記録されます。");
      title("研究費台帳");
      for(const [k,v] of Object.entries(l.chapters))note("★"+k+"　獲得 "+fmt(v.earned)+"　支出 "+fmt(v.spent)+"　差引 "+fmt(v.earned-v.spent)+" RP");
    }
  }
  render();panel.showModal();panel.scrollTop=0;
  panel.onclose=()=>{if(direct===true&&mode==="pause"&&run?.op===o)pauseGame()};
  panel.onkeydown=e=>{e.stopPropagation();if((e.code==="KeyJ"||e.code==="KeyR")&&!e.repeat)panel.close()};
}
