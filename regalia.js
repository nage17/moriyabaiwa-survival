"use strict";
// Stable item ids 0–11 stay in expedition.js. Each new collection follows the slot order.
const regalia=(()=>{
  const labels={guard:"雑魚軽減",shield:"ボス被害軽減",crit:"会心率",aim:"遠隔会心",strike:"会心威力",dash:"回避短縮",stride:"移動速度",control:"行動耐性",rp:"研究収入",xp:"結晶経験値",heal:"回復効果",mob:"対雑魚",boss:"対ボス",elite:"対守衛・精鋭",near:"近接威力",far:"遠距離威力",power:"共通攻撃力",riposte:"ジャスト回避中の威力",finish:"敵HP25%以下で威力",opener:"敵HP75%以上で威力",toxin:"毒耐性",bleedGuard:"出血耐性",crisis:"HP半分以下で軽減"};
  const sets=[
    ["極夜","回避待ち −5%・取得技は減速中の敵＋35pt","反撃威力 ＋15%","ジャスト回避時、周囲の敵を2秒減速"],
    ["鋼鉄工廠","対精鋭 ＋12%・取得技はボス＋30pt","雑魚軽減 ＋8%","精鋭・守衛撃破で6秒間、共通攻撃力＋25pt"],
    ["毒竜","毒耐性 ＋20pt・取得技は毒の敵＋35pt","出血耐性 ＋20pt","会心で敵を2秒間毒にする"],
    ["白翼","回復効果 ＋15%・取得技は自HP80%以上＋25pt","行動耐性 ＋15pt","各面で一度、致死の直撃をHP1で耐える"],
    ["赤旗親衛隊","対雑魚 ＋10pt・取得技は雑魚＋30pt","対ボス ＋12pt","赤星を得るたびHPを20%回復・回避を再充填"],
    ["血盟","近接威力 ＋12%","会心威力 ＋30pt","HP半分以下で会心率＋25pt"],
    ["深淵","遠距離威力 ＋15%","対ボス ＋15pt","残りHP25%以下の敵にさらに威力＋35%"]
  ];
  // base, research gain and awakening in percentage points
  const pieces=[
    ["冬宮の礼装","control",18,4,"dash",5],
    ["白夜の毛皮帽","aim",12,3,"far",12],
    ["極夜の足袋","dash",13,3,"riposte",18],
    ["吹雪の懐中時計","riposte",23,5,"crit",5],
    ["溶鉱炉の鎧","guard",15,4,"near",15],
    ["熔接面・火花","elite",22,5,"mob",10],
    ["機関士の鉄靴","stride",10,3,"guard",8],
    ["蒸気圧力計","opener",21,4,"strike",25],
    ["竜鱗の戦衣","toxin",32,6,"shield",8],
    ["胞子の仮面","bleedGuard",31,7,"toxin",20],
    ["沼渡りの爪靴","control",20,4,"stride",7],
    ["竜毒の小瓶","finish",26,6,"elite",15],
    ["白翼の聖骸衣","heal",22,5,"crisis",12],
    ["黎明の光冠","crit",7,2,"shield",6],
    ["天使の羽靴","stride",13,3,"dash",6],
    ["軍医の銀章","crisis",18,3,"heal",18],
    ["親衛隊の軍服","shield",8,2,"boss",10],
    ["勝利の制帽","strike",30,6,"crit",6],
    ["行進の長靴","near",17,3,"stride",8],
    ["赤旗の勲章","rp",22,4,"xp",14],
    ["血染めの軍服","power",30,5,"crisis",12,"exposed",30],
    ["狂信者の眼帯","crit",18,4,"strike",30,"slow",16],
    ["暴走機関の脚甲","stride",31,6,"near",20,"lag",35],
    ["血の契約印","strike",55,10,"crit",9,"frail",50],
    ["奈落の法衣","boss",40,7,"finish",25,"weak",30],
    ["盲目の星冠","far",38,6,"aim",15,"close",35],
    ["影縫いの足枷","dash",24,5,"control",18,"slow",20],
    ["禁忌の研究核","power",24,4,"rp",20,"exposed",25]
  ];
  const costs={exposed:"被ダメージ増加",slow:"移動速度低下",lag:"回避待ち増加",frail:"回復効果低下",weak:"対雑魚低下",close:"距離100以内で威力低下"};
  const hex=25; // attack points per cursed piece, outside the soft cap
  const siteIds=[20,21,22,23,24,25,26,27,32,33,34,35,36,37,38,39];
  const group=id=>typeof id==="number"&&id>=12?Math.floor((id-12)/4):-1;
  const amount=(k,v)=>labels[k]+" ＋"+v+(['crit','aim','strike'].includes(k)?"pt":"%");
  pieces.forEach(([name,key,base,gain,awake,extra],i)=>{
    relics.push([name,gearSlots[i%4],amount(key,base),key,base/100,gain/100]);
    marchSpecial[i+12]=amount(awake,extra);
  });
  function curse(id){
    const item=pieces[id-12];
    return item?.[6]?"呪い　"+costs[item[6]]+" "+item[7]+"%・呪力 攻撃力 ＋"+hex+"%（頭打ちなし）":"";
  }
  function source(id){const i=siteIds.indexOf(id);return i<0?"星鉄補給庫":(i+1)+"面「"+operations[i][0]+"」探索3/3"}
  function size(slots,g){return slots.filter(id=>group(id)===g).length}
  function preview(id,b){
    const g=group(id),s=gearSlot(id);
    if(s<0)return "";
    const next=b.slots.slice();next[s]=id;
    const out=curse(id)?[curse(id)]:[];
    if(b.slots[s]!==id&&curse(b.slots[s]))out.push("解除 "+curse(b.slots[s]));
    for(let i=0;i<sets.length;i++){
      const a=size(b.slots,i),n=size(next,i);
      if(i===g)out.push(sets[i][0]+" "+n+"/4");
      for(let k=2;k<=4;k++){
        if(n>=k&&i===g)out.push((a<k?"発動 ":"有効 ")+sets[i][k-1]);
        if(a>=k&&n<k)out.push("解除 "+sets[i][0]+"・"+sets[i][k-1]);
      }
    }
    return out.join(" ／ ");
  }
  function apply(b,s){
    s.regiments=sets.map((_,i)=>size(b.slots,i));
    s.exposed=s.close=s.hex=0;
    for(const id of b.slots){
      if(id==null||id<12)continue;
      const [,,,,awake,v,c,penalty]=pieces[id-12];
      if(b.mods[id]?.every(n=>n===3))s[awake]=(s[awake]||0)+v/100;
      if(c)s.hex+=hex/100;
      if(c==="slow")s.stride-=penalty/100;
      if(c==="lag")s.dash-=penalty/100;
      if(c==="frail")s.heal=(s.heal||0)-penalty/100;
      if(c==="weak")s.mob-=penalty/100;
      if(c==="exposed"||c==="close")s[c]+=penalty/100;
    }
    const boosts=[["dash",.05,"riposte",.15],["elite",.12,"guard",.08],["toxin",.2,"bleedGuard",.2],["heal",.15,"control",.15],["mob",.1,"boss",.12],["near",.12,"strike",.3],["far",.15,"boss",.15]];
    boosts.forEach(([k,a,m,d],i)=>{if(s.regiments[i]>=2)s[k]=(s[k]||0)+a;if(s.regiments[i]>=3)s[m]=(s[m]||0)+d});
  }
  function hit(e,p,s,critical){
    if(critical&&s.regiments[2]===4)e.poisonUntil=Math.max(e.poisonUntil||0,run.t+2);
    return -(s.close&&squaredGap(e,p)<=10000?s.close:0)+(s.regiments[6]===4&&e.hp<=e.maxHp*.25?1.35:1);
  }
  function rescue(p,o){
    if(p.hp<=0&&!o.wingSpent&&o.stats.regiments[3]===4){
      p.hp=1;o.wingSpent=true;announce("白翼の加護　致命傷を阻止",1.6)
    }
  }
  function grant(o){
    const id=siteIds[o.i],b=o.bag;
    if(id==null||b.owned.includes(id))return "";
    b.owned.push(id);
    if(!curse(id)&&b.slots[gearSlot(id)]==null)equipMarch(id);
    return "★ "+marchName(id)+" 入手　";
  }
  return {pieces,sets,group,curse,source,size,preview,apply,hit,rescue,grant,siteIds};
})();

const enamel=[
 ["#183452","#376f9e","#81ceef","#e2ffff"],
 ["#392330","#945032","#ef8839","#ffda81"],
 ["#13343b","#25725f","#72ce66","#e1ff80"],
 ["#414965","#8398be","#d3e5f0","#ffffff"],
 ["#511726","#9c2030","#ef4537","#ffd988"],
 ["#3b1128","#871736","#ff264b","#ffba80"],
 ["#211d43","#503985","#a168ec","#f1bfff"]
];
function seal(n){
  const {c,disc:D,line:L,box:R,star:S}=diaryRaster(23,23),[a,b,h,f]=enamel[n];
  D(11,11,11,"#291722");D(11,11,10,"#d69849");D(11,10,9,f);D(11,11,9,a);D(11,11,7,b);
  if(!n){for(const [x,y] of [[0,8],[6,4],[6,-4]])L(11-x,11-y,11+x,11+y,f);D(11,11,3,h);D(11,11,1,f)}
  if(n===1){for(let i=0;i<8;i++)R(10+6*Math.sin(i*.785),10+6*Math.cos(i*.785),3,3,f);D(11,11,6,h);D(11,11,3,a);D(11,11,1,f)}
  if(n===2){for(let t=0;t<12;t++)D(Math.round(11+4*Math.sin(t*.6)),5+t,1,f);R(9,5,6,3,h);R(10,5,1,1,a)}
  if(n===3){for(let j of [-1,1])for(let i=0;i<4;i++)L(11,12+i,11+j*(8-i),7+i*2,f,2);L(11,6,11,17,"#fcb936",2)}
  if(n===4)S(11,11);
  if(n===5){D(11,13,5,h);for(let i=0;i<8;i++)R(11-(i>>1),4+i,1+2*(i>>1),1,h);R(8,12,2,3,f)}
  if(n===6){for(let i=-4;i<=4;i++)R(3+Math.abs(i)*2,11+i,17-Math.abs(i)*4,1,f);D(11,11,4,h);R(10,8,2,7,a);R(12,9,2,2,f)}
  return c
}
function paintRegalia(id,{g,R,D,P,L,S,E,glow}){
  const n=regalia.group(id),[a,b,h,f]=enamel[n],k="#100f1c",gold="#e6a448",iv="#fff0b2";
  const both=fn=>{g.save();fn();g.translate(40,0);g.scale(-1,1);fn();g.restore()};
  glow(20,20,20,h+"48");
  function jewel(x,y,r){D(x,y,r+1,k);D(x,y,r,gold);D(x,y,r-1,b);D(x,y-1,r-2,h);R(x-1,y-2,2,2,f)}
  function plume(x,y,d){for(let i=0;i<5;i++){L(x+i,y+i*2,x-d+i*2,y-9+i*3,a,4);L(x+i,y+i*2-1,x-d+i*2,y-10+i*3,f,2)}}
  switch(id%4){
    case 0:
      both(()=>{
        P(k,20,4,14,4,13,7,6,9,1,25,7,29,11,21,8,36,20,35);
        P(a,20,8,7,10,3,24,7,26,11,17,10,34,20,33);
        P(b,20,12,12,10,13,24,11,32,20,31);L(9,11,4,23,h,2);
        L(13,14,17,22,h);L(14,26,13,31,h);L(11,32,19,32,gold);
        E(5,9,8,4,b,f,a);L(3,23,7,25,gold,2);
        P(h,13,6,18,8,20,19,13,13,16,12);L(13,6,19,17,f);
        for(let i=16;i<=21;i+=3)R(16,i,2,2,gold);
      });
      E(11,23,18,4,k,gold,a);E(17,22,6,6,gold,iv,a);R(19,24,2,2,k);
      if(n===0)both(()=>{for(let i=0;i<7;i++)D(9+i*1.5,7+i,2,i%2?h:f);for(let i=10;i<20;i+=2)D(i,34,2,f)});
      if(n===1){both(()=>{for(let i=0;i<3;i++)E(7+i,6+i*4,9,5,a,h,k)});jewel(20,16,6);for(let i=17;i<=23;i+=3)R(i,13,1,7,k)}
      if(n===2)both(()=>{for(let j=0;j<3;j++)for(let x=9+j;x<20;x+=5){P(a,x,9+j*4,x+5,9+j*4,x+2,15+j*4);L(x,9+j*4,x+2,12+j*4,h)}P(h,4,14,3,3,11,10)});
      if(n===3){both(()=>plume(11,12,9));L(20,10,20,32,gold,3);R(15,15,11,3,gold)}
      if(n===4){L(9,10,29,27,gold,3);L(9,9,29,26,iv);S(25,15,4,iv,gold)}
      if(n===5){both(()=>{for(let x=8;x<19;x+=4)P(b,x,30,x+3,29,x+2,38);P(h,9,13,7,2,16,11)});for(let i=0;i<3;i++)L(14+i*4,20,19+i*4,13,k,2)}
      if(n===6){both(()=>{P(a,20,21,6,4,12,18,4,37,16,31);L(6,4,19,22,h,2);L(13,19,6,35,gold)});g.drawImage(seal(n),14,12,12,12)}
      break;
    case 1:
      if(n===0){both(()=>{E(5,13,9,21,a,h,k);for(let i=0;i<8;i++)D(7+i*2,12-i*.7,4,i%2?h:f)});E(9,12,22,13,b,f,a);S(20,18,6,iv,"#dc3621")}
      if(n===1||n===2){
        P(k,7,7,31,4,35,22,25,36,13,34,5,21);P(b,9,9,30,6,33,21,24,34,14,32,7,20);
        L(9,9,29,6,f,2);E(9,12,22,9,k,h,a);R(12,14,16,4,a);L(15,17,19,14,f);L(19,17,23,14,h);
        if(n===1){for(let x=14;x<=26;x+=3)L(x,24,x-1,29,k,2);E(3,10,4,10,a,gold,k)}
        else{both(()=>{jewel(9,25,6);P(h,7,14,2,2,14,10)});jewel(20,26,4)}
      }
      if(n===3||n===6){
        both(()=>{if(n===3)plume(11,21,9);
          for(let x=5;x<=20;x+=7){P(a,x,28,x-4,7,x+7,21);L(x-4,7,x+1,23,h,2);D(x-4,7,2,gold)}
          L(5,23,19,27,gold,5);L(5,21,19,25,iv);
        });P(h,14,20,20,2,26,20,20,32);g.drawImage(seal(n),12,14,16,16)
      }
      if(n===4){P(k,2,13,17,5,36,8,38,14,31,23,10,24);P(b,4,13,17,6,35,9,36,14,29,21,11,21);L(5,13,18,7,h,2);E(9,19,23,6,a,gold,k);D(19,26,13,k,4);L(9,26,22,28,"#777380");S(20,16,6,iv,gold)}
      if(n===5){L(3,10,36,28,k,6);L(4,9,36,27,h);L(8,32,32,5,a,4);D(16,19,11,k);D(16,18,9,b);D(16,18,7,a);L(11,21,23,14,h,3);R(15,15,2,7,f);L(30,11,36,6,gold,2)}
      break;
    case 2:
      for(const [x,y] of [[16,0],[0,5]]){
        g.save();g.translate(x,y);
        P(k,8,6,21,6,18,31,1,31,2,25,9,21);
        P(b,9,7,19,7,17,28,3,28,4,25,11,22);P(a,16,7,20,7,17,29,11,29);L(10,11,10,21,h,2);
        E(7,6,14,5,a,h,k);E(2,28,16,3,k,gold,k);L(4,25,9,23,f);
        if(n===0){for(let i=8;i<21;i+=3)D(i,7,2,f);L(9,15,16,20,h,2);L(9,20,16,15,h,2)}
        if(n===1){for(let j=0;j<3;j++)E(8,10+j*4,11,4,b,f,a);E(2,24,9,5,a,h,k);R(5,25,2,2,iv)}
        if(n===2){for(let i=0;i<3;i++)P(h,4+i*4,25,8+i*4,26,i*4,33);P(f,16,15,23,3,20,18)}
        if(n===3)plume(11,14,9);
        if(n===4){E(9,17,10,4,k,gold,a);S(14,10,4,iv,h)}
        if(n===5){jewel(15,18,5);P(h,10,12,3,2,16,7);L(12,22,5,27,h,2)}
        if(n===6){E(6,14,15,8,k,h,a);for(let i=0;i<4;i++){D(10-i*2,17+i*2,2,gold);D(10-i*2,17+i*2,1,k)}}
        g.restore()
      }break;
    case 3:
      if(n===2){E(15,5,10,14,a,h,k);E(13,4,14,5,b,gold,a);D(20,25,12,k);D(20,25,10,b);D(20,28,7,h);L(10,25,29,22,f);D(16,19,2,"#fff");D(22,29,2,f);D(27,12,2,h)}
      else if(n===5){P(a,20,1,34,24,25,36,14,36,6,24);D(20,24,11,b);D(20,25,8,h);L(12,21,19,8,f,2);g.drawImage(seal(n),13,18,14,14)}
      else if(n===6){for(let i=0;i<3;i++){const a=i*Math.PI/3;for(let j=0;j<128;j++){const x=18*Math.cos(j*Math.PI/64),y=7*Math.sin(j*Math.PI/64);R(19+x*Math.cos(a)-y*Math.sin(a),19+y*Math.cos(a)+x*Math.sin(a),2,2,h)}D(20+17*Math.cos(a),20+17*Math.sin(a),2,f)}g.drawImage(seal(n),10,10,20,20)}
      else{
        if(n===0){D(20,6,6,gold);D(20,6,4,k);E(16,9,8,4,gold,iv,b)}
        if(n===1)both(()=>{E(2,15,8,9,b,gold,k);E(5,11,4,17,a,h,k)});
        if(n>=3)both(()=>{P(b,7,4,17,4,22,20,17,24);L(8,5,18,23,gold,2);if(n===3)plume(12,22,10)});
        D(20,23,14,k);D(20,22,13,gold);D(20,21,11,a);
        if(n<2){for(let i=0;i<12;i++)D(Math.round(20+9*Math.sin(i*.524)),Math.round(21+9*Math.cos(i*.524)),1,iv);L(20,21,15,17,h,2);L(20,21,n?26:22,14,f,2);D(20,21,2,gold)}
        if(n===3){R(17,13,6,17,f);R(12,18,16,6,f);R(18,15,4,13,"#d63830");R(14,19,12,4,"#d63830")}
        if(n===4)S(20,22,11,iv,h)
      }
  }
  if(n>=5){D(33,32,6,k);D(33,31,4,"#ffb6aa");R(31,34,5,3,"#ffb6aa");for(let x of [30,34])R(x,30,2,3,k);R(33,34,1,3,k)}
}

function activeRegalia(o,p){
  const items=[];
  o.stats.regiments.forEach((count,i)=>{
    if(count<2)return;
    const set=regalia.sets[i];
    items.push(set[0]+" "+count+"/4　"+set.slice(1,count).join(" ／ ")+(count===4&&i===3&&o.wingSpent?"（使用済）":""))
  });
  if(p.furnaceEnd>run.t&&o.stats.regiments[1]===4)items.push("炉心稼働　残り"+(p.furnaceEnd-run.t).toFixed(1)+"秒");
  for(const id of o.bag.slots)if(regalia.curse(id))items.push(marchName(id)+"　"+regalia.curse(id));
  return items
}
function collectionPage(right,o,p,render,selected,remember){
  const b=o.bag;
  right.innerHTML='<h3>赤軍装備図鑑<span>入手 '+b.owned.length+' / 40</span></h3><div class="seals" role="group" aria-label="装備の系統"></div><div class="j-catalog"><div class="inventory"></div><div class="dossier" aria-live="polite"></div></div>';
  const badges=right.querySelector(".seals"),grid=right.querySelector(".inventory"),info=right.querySelector(".dossier");
  regalia.sets.forEach(([name],i)=>{
    const el=button("","",()=>inspect(12+4*i));el.append(seal(i),name);badges.append(el)
  });
  gearSlots.forEach((slotName,slot)=>{
    const heading=document.createElement("h4");heading.textContent=slotName;grid.append(heading);
    relics.forEach((item,id)=>{
      if(gearSlot(id)!==slot)return;
      const state=b.slots.includes(id)?"worn":b.owned.includes(id)?"found":"missing";
      const el=button("",state,()=>inspect(id));el.title=item[0];
      el.setAttribute("aria-label",item[0]+"　"+{worn:"装備中",found:"所持",missing:"未入手"}[state]);el.dataset.id=id;
      el.append(marchIcon(id));grid.append(el)
    })
  });
  function inspect(id){
    remember(id);
    const g=regalia.group(id),active=b.slots.includes(id),owned=b.owned.includes(id);
    for(const el of grid.querySelectorAll("button")){
      const kin=+el.dataset.id;
      el.setAttribute("aria-pressed",String(kin===id));el.classList.toggle("kin",g>=0&&regalia.group(kin)===g)
    }
    Array.from(badges.children).forEach((el,i)=>el.setAttribute("aria-pressed",String(g===i)));
    info.replaceChildren(marchIcon(id));
    const text=(s,cls="",tag="div")=>{const row=document.createElement(tag);row.className=cls;row.textContent=s;info.append(row);return row};
    const title=text(marchName(id),"item-title"),state=document.createElement("small");
    state.textContent=relics[id][1]+"　"+(active?"装備中":owned?"所持":"未入手");state.dataset.state=active?"worn":owned?"found":"missing";title.append(state);
    text(relics[id][2],"item-effect");
    text("覚醒　"+marchSpecial[id]);
    if(regalia.curse(id))text(regalia.curse(id),"penalty");
    if(!owned)text("入手先　"+regalia.source(id),"item-source");
    if(owned)info.append(button(active?"装備を外す":"装備する","primary issue",()=>{if(active)removeGear(id);else equipMarch(id);render()}))
    if(g>=0){
      const count=regalia.size(b.slots,g),list=document.createElement("ul");
      text(regalia.sets[g][0]+"の系統　"+count+"/4 装備中","set-list");
      regalia.sets[g].slice(1).forEach((effect,i)=>{
        const row=document.createElement("li");row.className=i+2<=count?"on":"";row.textContent=(i+2)+"個　"+effect;list.append(row)
      });
      info.append(list)
    }
    if(!active&&owned){
      const changes=regalia.preview(id,b).split(" ／ ").filter(t=>/^(発動|解除)/.test(t));
      const diff=equipmentDelta(id,p,o);
      if(changes.length||diff)text("装備すると","set-list");
      for(const line of [...changes,...(diff?diff.split("　"):[])])text(line,"item-change")
    }
  }
  inspect(selected)
}
function journalSettings(right,panel){
  right.innerHTML="<h3>音と演出</h3>";
  const controls=document.createElement("div");controls.className="j-controls";right.append(controls);
  for(const [i,el] of [ui.bgm,ui.sound,ui.actions.querySelector('[aria-pressed]')].entries()){
    if(!el)continue;
    const btn=button("","tool switch",()=>el.click());
    function sync(){btn.textContent=el.textContent;btn.setAttribute("aria-pressed",String(/ON/.test(el.textContent)))}
    sync();controls.append(btn);
    const observer=new MutationObserver(sync);observer.observe(el,{childList:true});
    btn.dispose=()=>{observer.disconnect();panel.removeEventListener("close",btn.dispose)};
    panel.addEventListener("close",btn.dispose,{once:true})
  }
  const original=document.getElementById("branch-opacity"),copy=original.cloneNode(),label=document.createElement("label"),value=document.createElement("output");
  copy.removeAttribute("id");copy.value=original.value;value.value=copy.value+"%";
  copy.oninput=()=>{original.value=copy.value;original.oninput();value.value=copy.value+"%"};
  label.append("追加攻撃の濃さ",copy,value);right.append(label);
  right.append(button("戦闘に戻る","primary issue",()=>{panel.close();if(mode==="pause")pauseGame()}))
}
