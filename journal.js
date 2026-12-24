"use strict";
// Shared with combat. Ratings are display units, never a second source of buffs.
function heroCrit(p,s){return .05+.04*p.gear.dice.support+(s?.crit||0)+(s?.regiments?.[5]===4&&p.hp<=p.maxHp*.5?.25:0)}
function heroCritPower(p,s=run.op?.stats){
  const dice=p.gear.dice,base=2+.2*dice.attack;
  if(!s)return dice.evolved?base*2:base;
  return base+(dice.evolved?.5:0)+(s.strike||0);
}
function marchRP(o,units){return Math.round(units*o.front.rp*(1+o.stats.rp))}
function heroRecovery(s=run.op?.stats){return 3*(1-(s?.dash||0))*boons.recovery()}
function heroStride(p,s=run.op?.stats){return p.speed*(1+(s?.stride||0))*([1,.9,1.2,.92,1][p.orders?.policy]||1)*(p.frost>0&&s?.boots!==1?.61:1)*boons.stride()}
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
  return gearFactor(s,boss,p)+boons.power(o,p)+(boss?institute.stars(s,o.stars)-1:0);
}
function journalStats(p,o){
  const g=p.gear,s=o.stats,policy=p.orders?.policy,just=p.perfectUntil>run.t;
  const pct=x=>+(x*100).toFixed(2)+"%",num=x=>+x.toFixed(2),seconds=x=>num(x)+"秒";
  const add=x=>(x>=0?"+":"")+pct(x);
  const w=p.weapon,haste=heroHaste(p);
  const cd=attackInterval(p,haste),base=attackInterval(p,1,true);
  const damage=b=>marchPower(marchBaseScale(o,s,b,p),s.hex)*(1+.03*g.steel.support)*orderDamage(p,b);
  function damageNote(boss){
    const scale=marchBaseScale(o,s,boss,p);
    return "装備・研究・地下支援"+(boss?"・赤星":"")+" 合計"+add(scale-1)+"（＋75%を超えた分は伸びが緩やかに）"+(s.hex?" ＋ 呪力 "+pct(s.hex)+"（緩やかにならない）":"")+"。実効 "+pct(marchPower(scale,s.hex))+" × 圧延機 "+pct(1+.03*g.steel.support)+" × 国家方針 "+pct(orderDamage(p,boss))+"。技ごとの条件・敵の耐性を除く。";
  }
  const defense=1-(1-.08*g.field.support)*(1-s.guard)*(policy===3?.7:1);
  const crit=p.focusEnd>run.t||just&&s.armed==="spear"?1:Math.min(1,heroCrit(p,s));
  const factor=heroCritPower(p,s),speed=heroStride(p,s),rp=marchRP(o,1);
  // Percentage chance uses 10 points per percentage point. Multipliers use 100 as base.
  return [
    ["生命力",p.maxHp,"HP "+Math.ceil(p.hp)+"/"+p.maxHp,"基礎HP 100　装甲・強化 ＋"+(p.maxHp-100)+"。"+(o.final?"第17面に残機はなく、倒れた区間から再挑戦できます。":"現在の残機は "+o.lives+"。")],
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
// Reading order of the status page. Numbers index journalStats().
const statGroups=[["攻撃",[2,3,4,5,6,17,18]],["守り",[0,1,9,19,12,14,15,16]],["動き・育成",[7,8,10,11,13]]];
const statBase=[100,0,100,100,50,200,100,182,0,0,79,100,0,100,0,0,0,100,50,0];
const journalPages=[[0,"状態",0],[4,"作戦図",13],[5,"戦績",17],[6,"装備図鑑",19],[7,"共鳴",5],[8,"設定",8]];
const journalWorks=[[1,"装備を替える",1],[3,"鍛造する",3],[2,"武器を研究",11],[9,"部位を研究",12]];
function openJournal(direct=false){
  if(!run?.op||mode!=="pause"||journalOpen())return;
  const panel=ui.journal,o=run.op,p=run.player,b=o.bag,l=b.log;
  const fmt=n=>Math.round(n).toLocaleString("ja-JP");
  const make=(tag,className="",text="")=>{const el=document.createElement(tag);el.className=className;el.textContent=text;return el};
  const leafOf={},wide=matchMedia("(min-width:850px)");
  let tab=0,selected=4,scope=0,pageAt=0,pageCount=1,turn=()=>{},refit=()=>{},catalogId=b.owned.at(-1)??32;
  function render(){
    syncLedger();
    panel.dataset.page=tab;
    panel.innerHTML='<header><strong>★ 遠征手帳</strong><b>'+fmt(p.research.points)+' RP</b><button type="button" class="tool" aria-label="手帳を閉じる">閉じる</button></header><nav aria-label="手帳のページ"></nav><div class="j-spread"><aside></aside><section></section></div>';
    panel.querySelector("header button").onclick=()=>panel.close();
    const nav=panel.querySelector("nav"),left=panel.querySelector("aside");
    let right=panel.querySelector("section");
    const focusTab=i=>panel.querySelector('[data-tab="'+i+'"]').focus({preventScroll:true});
    for(const [i,label,icon] of journalPages){
      const el=button(label,"",()=>{tab=i;pageAt=0;render();panel.scrollTop=0;focusTab(i)});
      el.dataset.tab=i;el.prepend(diaryIcon(icon));el.setAttribute("aria-pressed",String(tab===i));nav.append(el)
    }
    // These leave the notebook for a workshop and come back to the same page.
    function visit(i,slot=null){
      const back=()=>{if(panel.open){run.refreshPauseInventory();render();focusTab(i)}};
      if(i===9){institute.open(undefined,back);return}
      const child=i===2?ui.research:ui.kit;
      if(i===2)ui.research.openTree();else openKit(i===3,slot);
      if(child.open)child.addEventListener("close",back,{once:true});
    }

    const who=make("div","j-id","赤衛隊");who.append(make("span","","Lv. "+p.level));
    const place=make("div","j-id","第"+(o.final?17:o.i+1)+"面 "+o.name);place.append(make("span","",o.final?"何度でも挑戦可":"残機 "+o.lives));
    const health=make("div","j-health"),fill=make("div");
    fill.style.width=Math.max(0,Math.min(100,p.hp/p.maxHp*100))+"%";
    health.append(fill,make("b","","HP　"+Math.ceil(p.hp)+" / "+p.maxHp));
    const worn=make("div","j-worn");
    [p.weapon,...b.slots].forEach((id,i)=>{
      const item=button("","j-gear"+(id==null?" empty":""),()=>visit(1,i-1)),name=make("span");
      name.append(make("small","",["武器",...gearSlots][i]),id==null?"未装着":marchName(id));
      item.append(id==null?make("i","","＋"):marchIcon(id),name);worn.append(item)
    });
    const works=make("div","j-works");
    for(const [i,label,icon] of journalWorks){
      const el=button(label,"tool",()=>visit(i));
      el.dataset.tab=i;el.prepend(diaryIcon(icon));
      if(i===2&&ui.rp.dataset.ready==="true"){el.append(make("b","","研究可"));}
      works.append(el)
    }
    left.append(diaryPortrait(),who,place,health,worn,works);

    const title=(text,extra="")=>{const h=make("h3","",text);if(extra)h.append(make("span","",extra));right.append(h);return h};
    const note=text=>{const el=make("p","",text);right.append(el);return el};
    const pips=(n,all,label)=>{
      const row=make("span","j-pips");row.setAttribute("role","img");row.setAttribute("aria-label",label+" "+n+"/"+all);
      for(let i=0;i<all;i++)row.append(make("i",i<n?"on":""));return row
    };
    const bar=(name,n,all)=>{
      const row=make("div","j-bar"),track=make("span","track"),inner=make("i");
      inner.style.width=Math.min(100,n/all*100)+"%";track.append(inner);
      row.append(make("span","",name),track,make("b","",n+"/"+all));return row
    };
    // On a wide screen each page is split into leaves that fit without scrolling.
    // Phones show the leaves one after another.
    const sheet=right,leaves=[];
    const leaf=name=>{right=make("div","j-leaf");right.dataset.leaf=name;leaves.push(right);sheet.append(right)};
    ({0:statusPage,4:mapPage,5:battlePage,6:()=>collectionPage(right,o,p,render,catalogId,id=>catalogId=id),7:skillPage,8:()=>journalSettings(right,panel)})[tab]();
    const tabs=make("div","j-leaves");tabs.setAttribute("role","group");tabs.setAttribute("aria-label","このページの中身");
    // Lists that outgrow a leaf continue on the next page instead of scrolling.
    const pager=make("span","j-pager");
    function paginate(el){
      const items=el.items||[];
      for(const item of items)item.hidden=false;
      if(!items.length||!panel.open||!wide.matches||el.scrollHeight<=el.clientHeight+1)return [items];
      const pages=[];
      for(let from=0;from<items.length;){
        items.forEach((item,k)=>item.hidden=k!==from);
        let to=from+1;
        for(;to<items.length;to++){
          items[to].hidden=false;
          if(el.scrollHeight>el.clientHeight+1){items[to].hidden=true;break}
        }
        pages.push(items.slice(from,to));from=to;
      }
      return pages;
    }
    function open(i,page=0){
      leafOf[tab]=i;
      leaves.forEach((el,j)=>{el.classList.toggle("open",i===j);tabs.children[j]?.setAttribute("aria-pressed",String(i===j))});
      const el=leaves[i],pages=paginate(el);
      pageAt=Math.max(0,Math.min(page,pages.length-1));pageCount=pages.length;
      for(const item of el.items||[])item.hidden=!pages[pageAt].includes(item);
      pager.hidden=pageCount<2;pager.querySelector("b").textContent=(pageAt+1)+" / "+pageCount;
    }
    pager.append(button("◀","",()=>turn(-1)),make("b"),button("▶","",()=>turn(1)));
    if(leaves.length){
      leaves.forEach((el,i)=>tabs.append(button(el.dataset.leaf,"",()=>open(i))));
      tabs.append(pager,make("small","","← → でめくる"));sheet.prepend(tabs);
    }
    refit=()=>{if(leaves.length)open(Math.min(leafOf[tab]||0,leaves.length-1),pageAt)};
    refit();
    // Arrow keys walk through every page of the notebook in order.
    turn=step=>{
      const last=step<0?Infinity:0;
      if(leaves.length){
        const at=leafOf[tab]||0;
        if(pageAt+step>=0&&pageAt+step<pageCount)return open(at,pageAt+step);
        if(leaves[at+step])return open(at+step,last);
      }
      const next=journalPages.findIndex(([i])=>i===tab)+step;
      if(!journalPages[next])return;
      tab=journalPages[next][0];leafOf[tab]=step>0?0:99;pageAt=last;render();focusTab(tab);
    };

    function statusPage(){
      const stats=journalStats(p,o),detail=make("div","j-detail");detail.setAttribute("aria-live","polite");
      const cells=[];leaf("能力値");
      const groups=make("div","j-groups");
      function select(i){
        selected=i;cells.forEach((el,j)=>el.setAttribute("aria-pressed",String(i===j)));
        const [name,value,result,text]=stats[i],head=make("strong","",name+"　"+result);
        head.append(make("small","","能力値 "+value+"（初期値 "+statBase[i]+"）"));
        detail.replaceChildren(head,make("span","",text));
      }
      for(const [name,list] of statGroups){
        title(name,name==="攻撃"?"▲ 初期値より高い　▼ 低い":"");
        const column=make("div","j-group"),grid=make("div","j-grid");column.append(right.lastChild,grid);groups.append(column);
        for(const i of list){
          const [label,value,result]=stats[i],change=Math.sign(value-statBase[i]);
          const el=button("","",()=>select(i)),body=make("span","j-stat");
          el.dataset.change=change;el.setAttribute("aria-label",label+" "+result+(change?change>0?"、初期値より高い":"、初期値より低い":""));
          body.append(make("small","",label),make("b","",result));
          el.append(diaryIcon(i),body);cells[i]=el;grid.append(el)
        }
      }
      select(selected);right.append(groups,detail);
      leaf("効いている効果");title("いま効いている効果");
      const list=make("ul","j-effects");
      const effect=(kind,text)=>{const row=make("li","",text);row.prepend(make("b","",kind));list.append(row)};
      effect("方針",doctrines[p.orders?.policy||0].join("　"));
      if(p.focusEnd>run.t)effect("一時","鏡面装甲　確定会心 残り"+(p.focusEnd-run.t).toFixed(1)+"秒");
      if(p.perfectUntil>run.t)effect("一時","ジャスト回避 ＋50% 残り"+(p.perfectUntil-run.t).toFixed(1)+"秒");
      if(p.buff>0)effect("一時","武器強化 ＋50% 残り"+p.buff.toFixed(1)+"秒");
      for(const k of [o.stats.armed,o.stats.armor,o.stats.head,o.stats.boots,o.stats.medal])if(k!=null)effect("覚醒",marchSpecial[k]);
      for(const text of activeRegalia(o,p))effect("装備",text);
      for(const id of o.boons||[])effect("恩恵",boons.list[id].name+"　"+boons.list[id].text);
      if(o.stats.patents)effect("研究",institute.summary(o.stats));
      right.append(list);right.items=[...list.children];
    }

    function mapPage(){
      leaf("今の面");
      const now=make("div","j-now"),body=make("div"),name=make("strong","","第"+(o.final?17:o.i+1)+"面　"+o.name);
      const rows=make("dl");
      const row=(key,value,extra)=>{const el=make("div"),dd=make("dd","",value);if(extra)dd.prepend(extra);el.append(make("dt","",key),dd);rows.append(el)};
      row("次にすること",marchOrder(o)[0]);
      row("区間",(o.leg+1)+"/3　"+marchGoal(o),pips(o.leg+1,3,"区間"));
      if(o.final)row("仕掛け",paddy.hint(o));else{
        row("赤星",starTasks[o.rank-1]+"　対ボス ＋"+starBonus(o)+"%",pips(o.stars,3,"赤星"));
        row("探索",fieldJobs[b.sites[o.i]]||"この面は完了",pips(b.sites[o.i],3,"探索"));
        const memo=b.tunnels?.[o.site?.target??o.i]?.mission;
        if(memo)row("地下任務",dispatch.name(o.site?.target??o.i,memo)+(memo.won?"　完了":""));
        row("探索の報酬",marchName(regalia.siteIds[o.i])+(b.sites[o.i]===3?"　回収済":""));
        row("仕掛け",districts[o.i][0]);
      }
      body.append(name,rows);now.append(o.final?onigiri.portrait(24):marchArt.badge(o.i),body);right.append(now);

      title("鍛造の素材");
      const stock=make("div","j-stock");right.append(stock);
      ores.forEach((text,i)=>{const cell=make("span","",text);cell.prepend(marchArt.ore(i));cell.append(make("b","","×"+b.stock[i]));stock.append(cell)});

      leaf("路線図");title("全16面の路線図","探索 "+fieldCount(b)+"/48");
      const map=make("div","j-map");right.append(map);let line;
      operations.forEach(([text],i)=>{
        if(i%3===0){line=make("ol");const chapter=make("div");chapter.append(make("b","j-chapter","第"+(i/3+1)+"章　"+chapterNames[i/3]),line);map.append(chapter)}
        const stop=make("li",i===o.i?"here":i<o.i?"past":""),label=make("span","j-stop",text);
        label.prepend(make("small","",i===o.i?"現在地":i<o.i?"通過":(i+1)+"面"));
        stop.append(marchArt.badge(i),label,pips(b.sites[i],3,"探索"));line.append(stop)
      });
      right.items=[...map.children];

      leaf("地下の記録");title("地下の黒陽計画");
      const vaults=b.sites.filter(v=>v===3).length;
      right.append(bar("宝物庫",vaults,16),bar("生首",Math.min(vaults,8),8));
      note(vault.story(b)).className="j-wire";
      if(!b.blackSun)note("青い矢印は"+(o.site?.k===4?"八首融合の祭壇":o.site?.k===5?"黒陽の奥殿":"地下への入口")+"を指します。取り逃した地下には第16面から入れます。");
      note("いまの地下施設　"+vault.title(o)+(o.boons?.length?"":"　この面で効いている恩恵はまだありません。"));
      for(const id of o.boons||[]){
        const gift=note("");gift.className="j-boon";
        const words=document.createElement("span");words.textContent=boons.list[id].name+"　"+boons.list[id].text;
        gift.append(boons.picture(id),words)
      }
      leaf("地下作戦");dispatch.archive(right,o);
      right.lastChild.open=wide.matches;right.items=[...right.lastChild.querySelectorAll("section")];
    }

    function battlePage(){
      leaf("攻撃の戦績");
      const figures=make("dl","j-figures");right.append(figures);
      for(const [key,value] of [["通算撃破",fmt(o.total)],["最大の一撃",fmt(l.peak)],["受けたダメージ",fmt(l.hurt)],["ジャスト回避",fmt(l.perfect)+"回"]]){
        const cell=make("div");cell.append(make("dt","",key),make("dd","",value));figures.append(cell)
      }
      title("攻撃ごとの戦績");
      const filter=make("div","j-filter");right.append(filter);
      [l,l.current,l.last].forEach((obj,i)=>{
        const el=button(["通算","今の区画","前の区画"][i],"tool",()=>{scope=i;render()});
        el.disabled=!obj;el.setAttribute("aria-pressed",String(scope===i));filter.append(el)
      });
      const group=[l,l.current,l.last][scope],rows=Object.entries(group.weapons).sort((x,y)=>y[1].damage-x[1].damage);
      const sum=rows.reduce((n,[,v])=>n+v.damage,0)||1,top=rows[0]?.[1].damage||1;
      note((group.name||"遠征全体")+"　"+clock(Math.floor(group.time)));
      const chart=make("ol","j-ranking");right.append(chart);
      for(const [key,v] of rows){
        const row=make("li"),index=workshop.findIndex(x=>x.id===key),track=make("span","track"),inner=make("i");
        const icon=starterLabels[key]?skillIcon(0,"attack",key):index>0?skillIcon(index,"attack"):make("i","j-mark");
        inner.style.width=v.damage/top*100+"%";track.append(inner);
        const head=make("div");head.append(make("strong","",starterLabels[key]||workshop[index]?.attack||key),make("b","",Math.round(v.damage/sum*100)+"%"));
        const sub=make("small","","ダメージ "+fmt(v.damage)+"　毎秒 "+fmt(v.damage/Math.max(.01,group.time))+"　撃破 "+fmt(v.kills));
        row.append(icon,head,track,sub);chart.append(row)
      }
      right.items=[...chart.children];
      if(!rows.length)note("敵に攻撃が当たると、ここに戦績が出ます。");
      else note("毎秒は区間全体の平均です。最大の一撃のほかは、敵の残りHPを超えた分を数えません。").className="j-small";
      leaf("研究ポイント");title("研究ポイントの収支");
      const book=make("table");right.append(book);
      book.innerHTML="<tr><th>章</th><th>獲得</th><th>支出</th><th>差引 RP</th></tr>";
      for(const [k,v] of Object.entries(l.chapters)){
        const row=book.insertRow();
        for(const text of ["第"+k+"章","＋"+fmt(v.earned),"−"+fmt(v.spent),fmt(v.earned-v.spent)])row.insertCell().textContent=text
      }
      right.items=[...book.rows].slice(1);
    }

    function skillPage(){
      const owned=make("div","pause-kit"),fusions=make("div","pause-kit");
      showResonances(fusions);showInventory(owned);
      leaf("特殊共鳴");right.append(fusions);
      leaf("持っているスキル");right.append(owned);right.items=[...owned.querySelectorAll("li")];
    }
  }
  render();panel.showModal();panel.scrollTop=0;refit();
  const resized=()=>refit();window.addEventListener("resize",resized);
  panel.onclose=()=>{window.removeEventListener("resize",resized);if(direct===true&&mode==="pause"&&run?.op===o)pauseGame()};
  panel.onkeydown=e=>{
    e.stopPropagation();
    const step={ArrowLeft:-1,ArrowRight:1}[e.code];
    if(step&&!e.target.matches("input,select")){e.preventDefault();turn(step);return}
    if((e.code==="KeyJ"||e.code==="KeyR")&&!e.repeat)panel.close()};
}
