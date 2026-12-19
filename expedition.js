"use strict";
// Only the travelling build is persistent. World objects, active spells and clocks stay local.
const marchKey="soviet-expedition-v1";
const chapterNames=["朱の空に灯す火","永久凍土の兵站線","海底に沈む星","王宮の封印","冬宮への帰還","零号計画"];
const marchLore=[
 "広場の灯を取り戻せ。北へ向かう最後の列車が待っている。",
 "夜行列車を奪還せよ。車輪の響きが眠れる像を起こす。",
 "三つの顔が守るのは、凍った国境を越える鍵だ。",
 "氷の下から竜の声がする。裂け目を横切って運河を渡れ。",
 "弾薬に宿る火の精を解き放て。敵を爆風に巻き込め。",
 "星鉄を掘り出せ。地下坑道は海の底まで続いている。",
 "観測鐘を鳴らせ。渦の向こうから古い神が応える。",
 "海峡を越える装甲列車を止めろ。二本の線路に気を配れ。",
 "毒の霧を抜けた先に、王宮の暗号を呑んだ竜がいる。",
 "消された実験記録を探せ。格子の隙間だけが安全だ。",
 "王座の星を奪い返せ。赤星は短い無敵を与える。",
 "三竜を束ねる封印が解ける。監獄の主を逃がすな。",
 "英雄の眠る雪原を渡れ。剣雨が弔鐘の代わりに降る。",
 "宮殿の門を開け。吹雪に紛れて剣士が待ち受ける。",
 "研究所の炉心を止めろ。古代兵器の脈動が近い。",
 "星鉄を炉へ返せ。最後の実験を終わらせ、広場に朝を。"
];
const relics=[
 ["赤衛軍の外套","防具","雑魚の被害 −18%","guard",.18,.06],
 ["雪原の脚甲","防具","移動速度 ＋12%","stride",.12,.04],
 ["極夜の翼衣","防具","回避の待ち時間 −15%","dash",.15,.06],
 ["双頭鷲の勲章","勲章","対ボス威力 ＋20%","boss",.2,.08],
 ["星鉄の歯車","勲章","研究収入 ＋30%","rp",.3,.1],
 ["火竜の印章","勲章","対雑魚威力 ＋25%","mob",.25,.1]
];
function readMarch(){
  try{
    const s=JSON.parse(localStorage.getItem(marchKey));
    if(s&&operations[s.i]&&s.hero?.skills?.length===extraStart&&s.bag?.arms?.includes(s.hero.weapon)&&[0,1,2].includes(s.leg))return s;
  }catch{}
  return null;
}
function writeMarch(o,state){
  if(o.practice)return;
  try{
    if(state)localStorage.setItem(marchKey,JSON.stringify(state));
    else localStorage.removeItem(marchKey);
    o.saveError=false;
  }catch{o.saveError=true}
}
function marchSnapshot(i,leg){
  const p=run.player,hero={};
  for(const key of ["weapon","skills","orders","research","maxHp","hp","level","goal","xp","power","rate","speed","magnet","aura","lastPair"])hero[key]=p[key];
  hero.skills=p.skills.map(({attack,support,evolved})=>({attack,support,evolved}));
  return structuredClone({i,leg,hero,stars:leg?run.op.stars:0,bag:run.op.bag,lives:run.op.lives,total:run.op.total});
}
function checkpoint(){
  const o=run.op;
  o.saved=marchSnapshot(o.i,o.leg);
  writeMarch(o,o.saved);
}
function setupMarch(state){
  const o=run.op,p=run.player;
  o.stars=state?.stars??0;o.leg=state?.leg??0;o.count=0;o.total=state?.total??0;o.lives=state?.lives??2;
  o.bag=state?structuredClone(state.bag):{arms:[p.weapon],owned:[],slots:[null,null],mods:{}};
  if(state){
    Object.assign(p,structuredClone(state.hero));
    p.sword=p.weapon==="sword";
    initWorkshop(p);
  }
  if(o.practice&&!state&&o.i){
    // A stand-in build lets late-stage rehearsals reach their intended power.
    for(let j=0;j<o.i*7;j++){
      const options=skillOptions(p);
      const pick=options.find(a=>a.evolves)||options.find(a=>a.index===0)||options[Math.floor(Math.random()*options.length)];
      if(!pick)break;
      applySkill(p,pick);p.level++;
    }
    p.goal=xpGoal(p.level);researchData(p).points=o.i*6200;
  }
  applyRelics();p.hurt=2;
  run.chests=[];
  chooseBeacon();
  checkpoint();
}
function applyRelics(){
  const o=run.op,b=o.bag;
  const stats=o.stats={guard:0,stride:0,dash:0,boss:0,rp:0,mob:0,power:0,crit:0};
  const forged=id=>b.mods[id]?.every(x=>x===3)?id:null;
  stats.armed=forged(run.player.weapon);stats.armor=forged(b.slots[0]);stats.medal=forged(b.slots[1]);
  for(const id of b.slots)if(id!=null){
    const [,slot,,key,base,gain]=relics[id],mod=b.mods[id]||[0,0];
    stats[key]+=base+gain*mod[0];
    if(slot==="防具")stats.stride+=.035*mod[1];
    else stats.crit+=.04*mod[1];
  }
  const mod=b.mods[run.player.weapon]||[0,0];
  stats.power=mod[0]*.1;stats.crit+=mod[1]*.05;
}
function equipMarch(id){
  const p=run.player,b=run.op.bag;
  if(typeof id==="number")b.slots[id<3?0:1]=id;
  else{
    p.weapon=id;p.sword=id==="sword";
    p.rate=.71*(["bow","crystal","sword"].includes(id) ? .85**p.skills[0].support : 1);
    p.skills[0].volley=null;p.skills[0].branchTime=0;p.shot=0;
  }
  applyRelics();updateSkillBar();
}
function marchName(id){return typeof id==="string"?starterLabels[id]:relics[id][0]}
function marchDetail(id){
  return typeof id==="string"?"主武器　技のLvを引き継ぐ":relics[id][1]+"　"+relics[id][2];
}
function marchIcon(id){
  if(typeof id==="string")return skillIcon(0,"attack",id);
  const c=document.createElement("canvas");c.width=c.height=16;
  const g=c.getContext("2d"),gold=["#ff8056","#83eafa","#ccadff","#ffcd60","#74ffc8","#ff6479"][id];
  const rows=[
    ["   ##   ","  ####  "," ##++## "," ##..## ","##.++.##","##.++.##","##.++.##","##.++.##"],
    ["   #####","   #++##","   #++##","   ##++#","  ##++##"," ##++###","####### "],
    [" #     #"," ##  ###"," ##+##+#","  #++## ","  #+##  ","  ###   ","  #     "],
    [" ##  ## "," ###### ","  ####  ","   ++   "," ++##++ ","  +##+  "," ++++++ "," ++  ++ "],
    ["   ++   "," +####+ "," ##++## ","+#++++#+","+#++++#+"," ##++## "," +####+ ","   ++   "],
    ["   +    ","  ++  + "," +## ++ "," +###++ ","+##++##+","+#++++#+"," +#++#+ ","  ++++  "]
  ][id];
  rows.forEach((row,y)=>[...row].forEach((k,x)=>{
    if(k===" ")return;
    g.fillStyle=k==="+"?gold:k==="."?"#332537":"#92603b";
    g.fillRect(x*2,y*2,2,2);g.fillStyle="#fff6c0";if(k==="+")g.fillRect(x*2,y*2,1,1);
  }));
  return c;
}
function marchItem(id,sub,act){
  const el=button("","march-item",act);
  const name=document.createElement("strong"),note=document.createElement("small");
  name.textContent=marchName(id);note.textContent=sub;
  el.append(marchIcon(id),name,note);return el;
}
function openKit(){
  const p=run.player,o=run.op,b=o.bag,data=researchData(p),panel=ui.kit;
  function render(){
    const body=panel.querySelector("section");body.replaceChildren();
    panel.querySelector("output").textContent=data.points.toLocaleString()+" RP";
    for(const id of [...b.arms,...b.owned]){
      const active=p.weapon===id||b.slots.includes(id);
      const row=document.createElement("article"),mod=b.mods[id]??=[0,0];
      const item=marchItem(id,(active?"◆ 装着中　":"装着　")+marchDetail(id),()=>{equipMarch(id);render()});
      item.setAttribute("aria-pressed",String(active));row.append(item);
      const paths=typeof id==="string"?["全攻撃 +10%","会心 +5pt"]:
        ["固有效果 +"+Math.round(100*relics[id][5])+"pt",id<3?"移動 +3.5%":"会心 +4pt"];
      paths.forEach((label,j)=>{
        const cost=[400,900,1800][mod[j]];
        const upgrade=button(label+"　"+mod[j]+"/3"+(cost?"　"+cost+" RP":"　MAX"),"tool",()=>{
          if(!cost||data.points<cost)return;
          data.points-=cost;mod[j]++;applyRelics();sample("loot");render();
        });
        upgrade.disabled=!cost||data.points<cost;row.append(upgrade);
      });
      const perk=document.createElement("small");
      perk.className="perk";
      perk.textContent=(mod.every(x=>x===3)?"★ 覚醒済み　":"◇ 両方Lv.3で覚醒　")+marchSpecial[id];
      row.append(perk);body.append(row);
    }
  }
  render();panel.showModal();
}
function marchLoot(){
  const o=run.op,b=o.bag,p=run.player;
  modal("loot","★ 星鉄補給庫　"+(o.leg+1)+" / 2","戦利品を一つ選択","獲得した装備はすぐに装着。交換と研究は一時停止の「装備庫」から。");
  const pick=arr=>arr[Math.floor(Math.random()*arr.length)];
  const arm=pick(researchWeapons.filter(k=>!b.arms.includes(k)));
  const relic=pick(relics.map((_,j)=>j).filter(j=>!b.owned.includes(j)));
  function take(id){
    if(mode!=="loot")return;
    if(id==="supply"){
      if(o.lives<2)o.lives++;else researchData(p).points+=1600;
      p.hp=p.maxHp;
    }else if(id==="forge")researchData(p).points+=2700;
    else{
      (typeof id==="string"?b.arms:b.owned).push(id);equipMarch(id);
    }
    o.leg++;o.count=0;o.zone=null;
    p.hurt=2;run.magnetUntil=run.t+4;
    chooseBeacon();checkpoint();sample("loot");
    setMode("playing");updateHud();
    announce(o.saveError?"端末に保存できませんでした":o.practice?"練習出撃　次の封印へ":"星灯を点火　自動保存済み",2);
  }
  for(const id of [arm,relic])if(id!=null)ui.actions.append(marchItem(id,marchDetail(id),()=>take(id)));
  if(arm==null||relic==null)ui.actions.append(button("星鉄の精錬　＋2,700 RP","tool",()=>take("forge")));
  ui.actions.append(button("全回復 ＋ "+(o.lives<2?"残機1":"1,600 RP"),"primary",()=>take("supply")));
}

// Seal progress advances on kills. Its sentry can be hunted before the quota is met.
const marchRoles=["突撃兵","呪弓兵","結界兵"];
function chooseBeacon(){
  const o=run.op,p=run.player;
  const a=(o.i*1.9+o.leg*2.15)+Math.random()*.8;
  const dx=Math.cos(a)*415,dy=Math.sin(a)*415;
  o.beacon={x:p.x+(Math.abs(p.x+dx)>970?-dx:dx),y:p.y+(Math.abs(p.y+dy)>685?-dy:dy)};
  o.goal=26+o.i*10+o.leg*12;
  o.streak=0;o.starred=false;o.open=false;o.spawnIn=0;o.seq=0;
  const role=(o.i+o.leg)%3;
  spawnEnemy(role,100);
  const e=run.enemies.at(-1);
  const hp=Math.round((92+o.i*47+o.leg*26)*(1+o.i*.24));
  Object.assign(e,o.beacon,{type:{...e.type,size:22},hp,maxHp:hp,unit:role,sentry:true,fire:1.4});
  o.sentry=e;
}
function marchWave(dt){
  const o=run.op,p=run.player;
  if(run.finalBattle)return false;
  if(!o.open&&o.count>=o.goal&&o.sentry.hp<=0){
    o.open=true;sample("loot");announce(o.leg===2?"封印解除　赤星の門へ":"封印解除　光る宝箱へ",2);
  }
  if(o.open&&p.hp>0&&distance(p,o.beacon)<46){
    if(o.leg<2){marchLoot();return false}
    p.x=0;p.y=140;p.hurt=1.5;
    p.evadeLeft=0;p.evadeCD=0;
    run.gems.length=0;run.particles.length=0;run.magnetUntil=0;
    return true;
  }
  // A fixed cap and short packets prevent a backlog spawning all at once.
  o.spawnIn-=dt;
  if(o.spawnIn<=0){
    const size=4+o.rank+o.leg;
    o.spawnIn=o.open?1.4:Math.max(.38,.92-o.i*.03);
    const angle=Math.random()*Math.PI*2;
    for(let k=0;k<size&&run.enemies.length<(o.open?13:26+o.i*4);k++){
      const n=++o.seq,elite=n%Math.max(6,13-o.rank)===0;
      const type=elite?(n+o.leg)%3:districtEnemy(n%7===0,o.i>=2&&n%17===0);
      const dir=angle+k*.23+(k%2?Math.PI:0);
      const d=235+Math.random()*130;
      const x=Math.abs(p.x+Math.cos(dir)*d)>arena.x-24?-Math.cos(dir):Math.cos(dir);
      const y=Math.abs(p.y+Math.sin(dir)*d)>arena.y-24?-Math.sin(dir):Math.sin(dir);
      spawnEnemy(type,d,Math.atan2(y,x));
      const e=run.enemies.at(-1);
      if(elite){
        e.unit=(Math.floor(n/(13-o.rank))+o.i+o.leg)%3;
        e.type={...e.type,size:15};
        e.hp=e.maxHp=Math.round(e.maxHp*2.7);
      }
    }
  }
  return false;
}
function marchUnit(e,p,dt,angle,range){
  if(e.charge>0)return;
  if(e.wind>0){
    e.wind-=dt;
    if(e.wind<=0){
      if(e.unit===0){
        e.dx=Math.cos(e.dir);e.dy=Math.sin(e.dir);
        e.charge=e.dashTime=.38;e.dashSpeed=590;
      }else if(e.unit===1){
        for(let k=-1;k<=1;k++)addShot(e.x,e.y,e.dir+k*.32,205,11,"orb",6);
      }else{
        for(const other of run.enemies)if(other!==e&&other.hp>0&&distance(e,other)<150)other.ward=run.t+2.5;
        e.ward=run.t+1.6;
      }
      e.fire=e.sentry?1.8:3.2;
    }
  }else if(e.fire<=0&&range<(e.unit===0?235:350)){
    e.wind=.75;e.dir=angle;
  }
}
function drawMarchMarks(o,p){
  if(run.finalBattle)return;
  const b=o.beacon;
  ctx.save();ctx.imageSmoothingEnabled=false;
  const ink=o.open?"#ffdc76":"#9eaac4";
  const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
  const t=run.t;
  for(const e of run.enemies){
    if(e.ward>t)pixelRing(e.x,e.y,e.type.size+5,"#63dbef",2);
    if(e.unit==null)continue;
    const color=["#ff8061","#f6bcfc","#61e5f1"][e.unit],y=e.y-e.type.size-12;
    if(e.wind>0){
      if(e.unit===2)pixelRing(e.x,e.y,150,color,2);
      else for(let j=e.unit?-1:0;j<=e.unit;j++)
        for(let r=20;r<225;r+=12)box(e.x+r*Math.cos(e.dir+j*.32),e.y+r*Math.sin(e.dir+j*.32),4,4,color);
    }
    for(let j=-1;j<=1;j++)box(e.x+j*5-2,y+Math.abs(j)*3,4,5,color);
    if(e.sentry){
      box(e.x-27,y-10,54,6,"#1b1122");box(e.x-26,y-9,52*Math.max(0,e.hp/e.maxHp),4,"#ffca64");
    }
  }
  if(o.leg<2)drawChest(b);
  if(o.rank===2&&!o.starred&&!o.open)pixelRing(b.x,b.y,140,"#ffdd807f",2);
  ctx.translate(Math.round(b.x),Math.round(b.y));
  if(o.leg===2){
    for(const k of [-1,1]){
      box(25*k-6,-44,12,63,"#221927");box(25*k-3,-42,6,60,ink);
      box(25*k-9,-48,18,7,ink);
    }
    box(-33,-52,66,6,ink);box(-18,-39,36,55,o.open?"#ba293c":"#21182c");
    for(let j=0;j<5;j++){
      const a=j*2*Math.PI/5-Math.PI/2;
      pixelLine(0,-15,15*Math.cos(a),-15+15*Math.sin(a),ink,5);
    }
  }
  if(!o.open){box(-8,-8,16,13,"#25182c");box(-3,-5,6,7,ink)}
  for(let j=0;j<12;j++){
    const a=t*.65+j*Math.PI/6;
    box(Math.cos(a)*39-2,Math.sin(a)*39-2,4,4,ink);
  }
  ctx.restore();
}
function marchCompass(o,p){
  if(run.finalBattle)return;
  const alive=o.sentry.hp>0,target=alive?o.sentry:o.beacon;
  const ink=o.open?"#ffdc76":"#9eaac4";
  const a=Math.atan2(target.y-p.y,target.x-p.x);
  if(distance(p,target)>74){
    ctx.save();ctx.translate(p.x+83*Math.cos(a),p.y+83*Math.sin(a));ctx.rotate(a);
    for(let j=-3;j<=3;j++){
      plot(-3*Math.abs(j),j*3,11,5,"#181020");plot(-3*Math.abs(j),j*3,7,3,alive?"#ff8061":ink);
    }
    ctx.restore();
  }
}
function marchGoal(o){
  if(run.finalBattle)return "最終決戦";
  if(o.open)return o.leg===2?"門へ":"宝箱へ";
  if(o.count>=o.goal)return marchRoles[o.sentry.unit];
  return o.count+"/"+o.goal;
}

function marchMenu(practice=false,weapon){
  const state=practice?null:readMarch();
  const list=opDialog.querySelector("section"),route=opDialog.querySelector("nav");
  const focus=state?.i??0;
  route.replaceChildren();list.replaceChildren();
  opDialog.querySelector("output").textContent=practice?"練習出撃":"踏破 "+clearedOps+" / 16";
  opDialog.querySelector("p").textContent=practice?"全作戦を選択可能。後半の面には練習用の強化を付与。遠征記録には影響しません。":
    "赤い矢印の守衛と必要数の敵を倒せ。半数を倒す前に守衛を討つと追加RPと磁石。金の矢印を追って宝箱を二つ開き、門の先のボスへ。各区間の☆を達成すると、その面のボスへの威力＋20％。全16面で残機2。使い切って敗北すると遠征終了。宝箱と各面の開始時に自動保存。";
  function start(i,s){
    if(!practice&&state&&!s&&!confirm("進行中の遠征を破棄して赤の広場から出発しますか？ 踏破記録は残ります。"))return;
    opDialog.close();
    if(practice&&ui.lab.open)ui.lab.close();
    launchOperation(i,s?.hero.weapon||weapon,practice,s);
  }
  if(!practice){
    if(state)route.append(button("続きから　"+operations[focus][0]+"　封印 "+(state.leg+1)+"/3　Lv."+state.hero.level+"　残機 "+state.lives,"primary",()=>start(focus,state)));
    route.append(button(state?"新たな遠征":"赤の広場から出発",state?"tool":"primary",()=>start(0)));
  }
  operations.forEach(([name,id],i)=>{
    const rank=1+Math.floor(i/3);
    if(i%3===0){
      const heading=document.createElement("h3");
      heading.textContent="第"+rank+"章　"+chapterNames[rank-1];list.append(heading);
    }
    const b=button("","op-card",()=>start(i,practice?null:state));
    b.disabled=!practice&&i!==focus;
    b.classList.toggle("next",!practice&&i===focus);
    const status=practice?"練習":i===focus?"現在地":i<clearedOps?"踏破":"未踏";
    for(const text of ["★"+rank+"  /  "+String(i+1).padStart(2,"0")+"　"+status,name,
      districts[i][0],...(i>=6?["弾道　"+districts[i][5]]:[]),enemyTypes[id].name]){
      const line=document.createElement("span");line.textContent=text;b.append(line);
    }
    const badge=districtTile(i);badge.setAttribute("aria-hidden","true");b.append(badge);
    list.append(b);
  });
  opDialog.showModal();opDialog.scrollTop=0;
  if(!opDialog.querySelector("canvas.flag").dataset.ready)paintMarchSky(opDialog.querySelector("canvas.flag"));
}
function operationResult(win){
  const {i,name,rank,practice,total,lives}=run.op,p=run.player;
  let next;
  if(win&&i<15){
    next=marchSnapshot(i+1,0);next.hero.hp=p.maxHp;
    next.hero.xp=0;
  }
  if(!practice){
    if(win){
      clearedOps=Math.max(clearedOps,i+1);
      try{localStorage.setItem(campaignKey,String(clearedOps))}catch{}
    }
    writeMarch(run.op,next);
  }
  const status=practice?"練習出撃":run.op.saveError?"保存エラー":next?"次の戦域を保存しました":win?"全作戦完遂":"遠征終了";
  modal("result","★"+rank+"　"+name,win?(next?"戦域解放":"赤の広場に朝が来た"):"遠征失敗",
    (win?enemyTypes[run.op.boss].name+"撃破\n":"")+status+"　通算 "+total+"撃破 ／ Lv."+p.level+" ／ 残機 "+lives+
    (next?"\n\n"+marchLore[i+1]:""));
  if(next)ui.actions.append(button("進軍　"+operations[i+1][0],"primary",()=>launchOperation(i+1,p.weapon,practice,next)));
  if(practice)ui.actions.append(button("再挑戦","tool",()=>launchOperation(i,p.weapon,true)));
  ui.actions.append(button("作戦地図","tool",()=>{intro();marchMenu(practice,practice?p.weapon:undefined)}),button("タイトルへ","tool",intro));
  sample(win?"win":"fail",.2);
}
function paintMarchSky(canvas){
  const g=canvas.getContext("2d");
  canvas.dataset.ready="1";
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.floor(x),Math.floor(y),w,h)};
  const sky=["#171936","#282448","#493052","#763751","#bb4951","#ea704c","#ffb566"];
  sky.forEach((c,i)=>rect(0,9*i,320,10,c));
  for(let i=0;i<73;i++)rect(i*127%320,i*31%39,1,1,"#ffda96");
  for(let y=-17;y<=17;y++){
    const w=Math.round(Math.sqrt(289-y*y));rect(217-w,30+y,2*w,1,"#ffdc89");
  }
  for(let i=0;i<26;i++)rect(i*91%320,16+i*17%26,6+i%25,1,"#e86c5e");
  for(let k=0;k<2;k++)for(let x=0;x<320;x+=6){
    const y=41+8*k+Math.floor(4*Math.sin(x*.12)+6*Math.cos(x*.05)+3*Math.sin(x*1.5));
    rect(x,y,6,64-y,k?"#17182c":"#482645");
    if(x%4===0)rect(x+1,y+2,1,2,"#f88f53");
  }
  for(const [x,y] of [[19,31],[36,22],[52,36],[115,39],[157,32],[183,38],[252,29],[272,18],[291,29]]){
    rect(x-6,y,13,64-y,"#181627");rect(x-6,y,2,64-y,"#922c40");
    for(let j=0;j<9;j++)rect(x-Math.floor(j*.88),y+j-9,1+Math.floor(j*.88)*2,1,"#38152d");
    rect(x,y-13,1,6,"#ffbf56");rect(x-2,y-12,5,1,"#ffe99c");
    for(let j=-1;j<=1;j++)rect(x+3*j,y+4,1,6,"#ff7350");
    rect(x-7,y+1,15,1,"#bd4551");
  }
  for(let x=0;x<320;x+=4)rect(x,59,3,5,"#110f21");
}

const marchSpecial={
 sword:"赤衛の剣　ジャスト回避の強化中は威力さらに＋55%",
 crystal:"霜の核　会心で敵を減速、減速中の敵に＋35%",
 axe:"城砕き　守衛と結界兵に2倍、結界の軽減を無視",
 bow:"冬の狩人　距離180以上で威力＋50%",
 scythe:"収穫祭　HP30%以下の敵に威力＋65%",
 hammer:"破城鐘　初撃とHP75%以上の敵に威力＋60%",
 spear:"近衛の槍　敵弾を避けた直後の3秒間、全攻撃が会心",
 fist:"不屈　HP50%以下で威力＋80%",
 0:"鋼の意志　被弾後の無敵時間＋0.25秒",
 1:"永久凍土　減速中も通常の移動速度を維持",
 2:"天馬　ジャスト回避で回避を即再使用",
 3:"戴冠　ボスのHPが半分を切ると威力＋35%",
 4:"再点火　精鋭と守衛の撃破で＋120 RP",
 5:"灼印　会心で雑魚が2秒間炎上"
};
function marchHit(e,p,amount,critical,s){
  if(e.ward>run.t&&s.armed!=="axe")amount*=.4;
  switch(s.armed){
    case "sword": if(p.perfectUntil>run.t)amount*=1.55;break;
    case "crystal":
      if(e.slow>0)amount*=1.35;
      if(critical)e.slow=Math.max(e.slow||0,1.2);break;
    case "axe": if(e.sentry||e.unit===2)amount*=2;break;
    case "bow": if(squaredGap(e,p)>=180*180)amount*=1.5;break;
    case "scythe": if(e.hp<=e.maxHp*.3)amount*=1.65;break;
    case "hammer": if(e.hp>=e.maxHp*.75)amount*=1.6;break;
    case "fist": if(p.hp<=p.maxHp*.5)amount*=1.8;break;
  }
  if(e.type.boss)amount*=1+.2*run.op.stars;
  if(s.medal===3&&e.type.boss&&e.hp<e.maxHp*.5)amount*=1.35;
  if(s.medal===5&&critical&&!e.type.boss)e.burn=2;
  return amount;
}
function marchKill(enemy){
  const o=run.op;
  o.total++;
  if(run.finalBattle)return;
  marchTaskKill(o,enemy);
  if(enemy.sentry&&o.count<o.goal/2){
    const bonus=300+o.rank*100;
    researchData(run.player).points+=bonus;
    run.magnetUntil=run.t+5;
    announce("先制奪取　＋"+bonus+" RP　結晶を吸収",2);
  }
  if(enemy.unit!=null&&o.stats.medal===4)researchData(run.player).points+=120;
  o.count=Math.min(o.count+1,o.goal);
}

// One optional star per seal. Stars are spent at the end of this battlefield.
const starTasks=["先制奪取","印のそばで8撃破","無傷で15撃破","精鋭4体討伐","ジャスト回避","無傷で精鋭3体"];
function earnStar(o){
  if(o.starred||run.finalBattle||o.open)return;
  o.starred=true;o.stars++;
  sample("gem",.15,.1,1.3);
  announce("★ "+starTasks[o.rank-1]+"　ボス火力 ＋"+20*o.stars+"％",2);
}
function marchTaskKill(o,enemy){
  if(o.starred||o.open)return;
  switch(o.rank){
    case 1:if(enemy.sentry&&o.count<o.goal/2)earnStar(o);break;
    case 2:if(distance(o.beacon,run.player)<140&&++o.streak>=8)earnStar(o);break;
    case 3:if(++o.streak>=15)earnStar(o);break;
    case 4:case 6:if(enemy.unit!=null&&++o.streak>=(o.rank===4?4:3))earnStar(o);break;
  }
}
function starStatus(o){
  if(run.finalBattle||o.starred||o.open)return "★".repeat(o.stars)+"☆".repeat(3-o.stars)+"　＋"+o.stars*20+"%";
  return "☆ "+starTasks[o.rank-1];
}
