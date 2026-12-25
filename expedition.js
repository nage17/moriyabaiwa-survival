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
const gearSlots=["体","頭","足","アクセサリー"];
const relics=[
 ["赤衛軍の外套","体","雑魚の被害 −18%","guard",.18,.06],
 ["雪原の脚甲","足","移動速度 ＋12%","stride",.12,.04],
 ["極夜の翼衣","体","回避の待ち時間 −15%","dash",.15,.06],
 ["双頭鷲の勲章","アクセサリー","対ボス威力 ＋20%","boss",.2,.08],
 ["星鉄の歯車","アクセサリー","研究収入 ＋30%","rp",.3,.1],
 ["火竜の印章","アクセサリー","対雑魚威力 ＋25%","mob",.25,.1],
 ["防疫外套","体","毒・猛毒・感染の継続被害 −40%","toxin",.4,.1],
 ["観測兵の帽子","頭","距離180以上で会心率 ＋10pt","aim",.1,.03],
 ["工兵の鉄帽","頭","出血の継続被害 −40%","bleedGuard",.4,.1],
 ["赤星の軍帽","頭","守衛・精鋭に威力 ＋15%","elite",.15,.05],
 ["斥候の短靴","足","拘束・麻痺・凍結の時間 −25%","control",.25,.08],
 ["突撃長靴","足","回避の待ち時間 −8%","dash",.08,.02]
];
function gearSlot(id){return typeof id==="string"?-1:gearSlots.indexOf(relics[id][1])}
function statusLoss(p,damage,key){
  const loss=Math.min(p.hp,damage*(1-(run.op?.stats[key]||0)));
  if(run.op)run.op.bag.log.hurt+=loss;
  p.hp-=loss;
}
function controlTick(dt){return dt/(1-(run.op?.stats.control||0))}
function gearPath(id){
  if(id<3)return ["stride",.035,"移動"];
  if(id<6)return ["crit",.04,"会心"];
  return id===6?["bleedGuard",.05,"出血軽減"]:id===8?["toxin",.05,"毒軽減"]:
    gearSlot(id)===2?["stride",.02,"移動"]:["guard",.015,"雑魚軽減"];
}
function validMarch(s){
  return !!s&&!!operations[s.i]&&s.hero?.skills?.length===extraStart&&!!s.bag?.arms?.includes(s.hero.weapon)&&[0,1,2].includes(s.leg);
}
function readMarch(){
  try{
    const s=JSON.parse(localStorage.getItem(marchKey));
    if(validMarch(s))return s;
  }catch{}
  return null;
}
function writeMarch(o,state){
  // The seventeenth stage never touches the travelling save.
  if(o.practice||o.final)return;
  try{
    if(state)localStorage.setItem(marchKey,JSON.stringify(state));
    else localStorage.removeItem(marchKey);
    o.saveError=false;
  }catch{o.saveError=true}
}
function marchSnapshot(i,leg){
  syncLedger();
  const p=run.player,hero={};
  for(const key of ["weapon","skills","orders","research","maxHp","hp","level","goal","xp","power","rate","speed","magnet","aura","lastPair"])hero[key]=p[key];
  hero.skills=p.skills.map(({attack,support,evolved})=>({attack,support,evolved}));
  return structuredClone({i,leg,hero,stars:leg?run.op.stars:0,spawned:leg?run.op.spawned:0,bag:run.op.bag,lives:run.op.lives,total:run.op.total,wingSpent:i===run.op.i&&!!run.op.wingSpent});
}
function checkpoint(){
  const o=run.op;
  o.saved=marchSnapshot(o.i,o.leg);
  writeMarch(o,o.saved);
}
// Compensate for weak encounters at the start of chapters 2 and 3.
const marchBossScale=[1,1,1.12, 2.6,2.4,2, 2.05,1.28,1.65, 1.32,1.18,1.08, 1,1,1, 1];
// Per-star baseline before difficulty, within-chapter and seal modifiers.
const marchFronts=[
  {hp:1,   cap:26,pack:5, gap:.92,rp:30},
  {hp:2.55,grow:[2,2.1,2.15],cap:43,pack:7, gap:.83,rp:36},
  {hp:20,step:300,base:[290,1200,4200],cap:62,pack:9, gap:.74,rp:42},
  {hp:43.2,step:2000,base:[12000,32000,78000],cap:82,pack:11,gap:.65,rp:48},
  {hp:82,step:4000,base:[192000,200000,210000],cap:105,pack:13,gap:.56,rp:54},
  {hp:156,step:10000,base:[300000],cap:134,pack:16,gap:.46,rp:60}
];
// Fixed HP keeps weapon upgrades meaningful. Ease the transition to additive research in the later chapters.
function marchMobHp(o,index,rawHp){
  if(run.finalBattle||![0,1,2,3,4,8,20].includes(index))return rawHp;
  // Chapter two climbs toward the opening of chapter three.
  if(o.front.grow)return Math.round(rawHp*o.front.grow[o.i%3]);
  if(!o.front.base)return rawHp;
  const base=o.front.base[o.i%3]+o.front.step*o.leg;
  const factor=[1,1,1,.72,.56,.56][o.rank-1];
  return Math.round(Math.max(rawHp,base*(index===20?5:index>=3?1.1:1))*factor/2);
}
function setupMarch(state){
  const o=run.op,p=run.player;
  o.front=marchFronts[o.rank-1];o.wingSpent=!!state?.wingSpent;
  o.stars=state?.stars??0;o.leg=state?.leg??0;o.count=0;o.spawned=state?.spawned??0;o.total=state?.total??0;o.lives=state?.lives??2;
  o.bag=state?structuredClone(state.bag):{arms:[p.weapon],owned:[],slots:gearSlots.map(()=>null),mods:{}};
  const b=o.bag;
  if(b.slots.length===2){
    const legacy=b.slots;
    b.slots=gearSlots.map(()=>null);
    for(const id of legacy)if(id!=null)b.slots[gearSlot(id)]=id;
  }
  b.sites??=Array(16).fill(0);b.stock??=[0,0,0,0];b.forged??=[];b.extras??=caches.map(()=>0);
  b.sites.forEach((done,i)=>{if(done===3&&!b.owned.includes(regalia.siteIds[i]))b.owned.push(regalia.siteIds[i])});
  vault.site(o);
  if(state){
    Object.assign(p,structuredClone(state.hero));
    p.sword=p.weapon==="sword";
    initWorkshop(p);
  }
  if(o.practice&&!o.trial&&!state&&o.i){
    // A stand-in build lets late-stage rehearsals reach their intended power.
    for(let j=0;j<o.i*7;j++){
      const options=skillOptions(p);
      const pick=options.find(a=>a.evolves)||options.find(a=>a.index===0)||options[Math.floor(Math.random()*options.length)];
      if(!pick)break;
      applySkill(p,pick);p.level++;
    }
    p.goal=xpGoal(p.level);researchData(p).points=o.i*6200;
  }
  initLedger(o,p);
  applyRelics();p.hurt=2;
  run.chests=[];
  chooseBeacon();
  checkpoint();
}
function applyRelics(){
  const o=run.op;
  o.stats=relicStats(o.bag,run.player.weapon);
  run.player.skills[0].evolved=o.stats.smith;
}
function relicStats(b,weapon){
  const stats={guard:0,stride:0,dash:0,boss:0,rp:0,mob:0,power:0,crit:0,toxin:0,bleedGuard:0,control:0,aim:0,elite:0};
  const forged=id=>b.mods[id]?.every(x=>x===3)?id:null;
  stats.armed=forged(weapon);stats.armor=forged(b.slots[0]);stats.head=forged(b.slots[1]);stats.boots=forged(b.slots[2]);stats.medal=forged(b.slots[3]);
  for(const id of b.slots)if(id!=null){
    const [,,,key,base,gain]=relics[id],mod=b.mods[id]||[0,0];
    stats[key]=(stats[key]||0)+base+gain*mod[0];
    const [extra,step]=gearPath(id);
    stats[extra]+=step*mod[1];
  }
  const mod=b.mods[weapon]||[0,0];
  stats.power+=mod[0]*.1;stats.crit+=mod[1]*.05;
  stats.smith=b.forged.includes(weapon);
  caches.forEach(([,,key,gain],j)=>stats[key]+=gain*b.extras[j]);
  if(stats.armor===6)stats.toxin+=.1;
  if(stats.head===8)stats.bleedGuard+=.1;
  if(stats.boots===10)stats.control+=.15;
  if(stats.head===9)stats.boss+=.08;
  regalia.apply(b,stats);
  // Rice balls eaten on the way to the seventeenth furnace.
  if(b.meals){stats.power+=.1*b.meals[0];stats.stride+=.06*b.meals[1]}
  institute.apply(b,stats);
  return stats;
}
function equipMarch(id){
  const p=run.player,b=run.op.bag;
  if(typeof id==="number")b.slots[gearSlot(id)]=id;
  else{
    p.weapon=id;p.sword=id==="sword";
    p.rate=.71*(["bow","crystal","sword"].includes(id) ? .85**p.skills[0].support : 1);
    p.skills[0].volley=null;p.skills[0].branchTime=0;p.shot=0;
  }
  applyRelics();updateSkillBar();
  if(mode==="pause")run.refreshPauseInventory?.();
}
function removeGear(id){
  const b=run.op.bag,i=gearSlot(id);
  if(i>=0&&b.slots[i]===id){b.slots[i]=null;applyRelics();run.refreshPauseInventory?.()}
}
function marchName(id){return typeof id==="string"?(run?.op?.bag?.forged?.includes(id)?blueprints[id][0]:starterLabels[id]):relics[id][0]}
function marchDetail(id){
  return typeof id==="string"?"主武器　技のLvを引き継ぐ":[relics[id][1],relics[id][2],regalia.preview(id,run.op.bag)].filter(Boolean).join("　");
}
function marchIcon(id){
  if(typeof id==="string")return skillIcon(0,run.op.bag.forged.includes(id)?"evolution":"attack",id);
  return marchArt.relic(id);
}
function marchItem(id,sub,act){
  const el=button("","march-item",act);
  const name=document.createElement("strong"),note=document.createElement("small");
  name.textContent=marchName(id);note.textContent=sub;
  el.append(marchIcon(id),name,note);return el;
}
function openKit(forge=false,slot=null){
  const p=run.player,o=run.op,b=o.bag,data=researchData(p),panel=ui.kit;
  let crafting=forge===true,filter=slot;
  const names=["主武器",...gearSlots];
  function choose(k){
    filter=filter===k?null:k;
    render();panel.scrollTop=0;
  }
  function render(){
    const body=panel.querySelector("section");body.replaceChildren();
    panel.querySelector("output").textContent=data.points.toLocaleString()+" RP";
    const rack=document.createElement("nav");rack.className="arm-rack";
    [p.weapon,...b.slots].forEach((id,i)=>{
      const tile=button("","",()=>{crafting=false;choose(i-1)});
      tile.setAttribute("aria-pressed",String(!crafting&&filter===i-1));
      const label=document.createElement("small");label.textContent=names[i];
      tile.append(label);
      if(id!=null)tile.append(marchIcon(id));else{
        const empty=document.createElement("i");empty.textContent="＋";tile.append(empty);
      }
      tile.append(id==null?"未装着":marchName(id));rack.append(tile);
    });
    body.append(rack);
    body.append(button("★ 国家研究機関　／　武器・部位研究","inst-enter",()=>institute.open(filter!=null&&filter>=0?filter:undefined,render)));
    body.append(button(crafting?"◀ 装備と研究に戻る":"★ 星鉄鍛造所　"+b.forged.length+"/8　｜　探索 "+fieldCount(b)+"/48","primary",()=>{
      crafting=!crafting;render();panel.scrollTop=0;
    }));
    if(crafting){forgePanel(body,b,render);return}
    const heading=document.createElement("div");heading.className="arm-heading";
    heading.append(button("全装備","",()=>{filter=null;render();panel.scrollTop=0}),filter==null?"装着・研究":"部位別　"+names[filter+1]);
    const count=document.createElement("b");count.textContent="支給品 "+b.owned.length+" / "+relics.length;heading.append(count);body.append(heading);
    const visible=id=>filter==null||gearSlot(id)===filter;
    for(const id of [...b.arms,...b.owned].filter(visible)){
      const active=p.weapon===id||b.slots.includes(id);
      const row=document.createElement("article"),mod=b.mods[id]??=[0,0];
      const item=marchItem(id,(active?"◆ 装着中　":"クリックで装着　")+marchDetail(id),()=>{equipMarch(id);render()});
      item.setAttribute("aria-pressed",String(active));row.append(item);
      if(typeof id==="number"){
        const [,,text,,base,gain]=relics[id];
        const [second,step,sub]=gearPath(id);
        const total=Number(((base+gain*mod[0])*100).toFixed(1));
        const effect=text.replace(/\d+(?=pt|%)/,total);
        item.querySelector("small").textContent=(active?"◆ 装着中":"選択で装着")+" ・ "+relics[id][1]+"　"+effect+(mod[1]?" ／ "+sub+" ＋"+Number((step*mod[1]*100).toFixed(1))+(second==="stride"?"%":"pt"):"");
      }
      const paths=typeof id==="string"?["全攻撃 +10%","会心 +5pt"]:
        ["固有效果 +"+Math.round(100*relics[id][5])+"pt",gearPath(id)[2]+" +"+Number((gearPath(id)[1]*100).toFixed(1))+(gearPath(id)[0]==="stride"?"%":"pt")];
      paths.forEach((label,j)=>{
        const cost=[400,900,1800][mod[j]];
        const upgrade=button(label+"　"+mod[j]+"/3"+(cost?"　"+cost+" RP":"　MAX"),"tool",()=>{
          if(!cost||data.points<cost)return;
          syncLedger();data.points-=cost;syncLedger();mod[j]++;applyRelics();run.refreshPauseInventory?.();sample("loot");render();
        });
        upgrade.disabled=!cost||data.points<cost;row.append(upgrade);
      });
      const perk=document.createElement("small");
      perk.className="perk";
      perk.textContent=(mod.every(x=>x===3)?"★ 覚醒済み　":"◇ 両方Lv.3で覚醒　")+marchSpecial[id];
      row.append(perk);
      if(typeof id==="number"){
        const detail=regalia.preview(id,b);
        if(detail){
          const message=document.createElement("small");
          message.className="perk"+(regalia.curse(id)?" cursed":"");
          message.textContent=detail;row.append(message);
        }
        if(active)row.append(button("装備を外す","release-gear",()=>{removeGear(id);render()}))
      }
      if(!active){
        const delta=equipmentDelta(id,p,o);
        if(delta){const preview=document.createElement("small");preview.className="perk";preview.textContent="交換後　"+delta;row.append(preview)}
      }
      body.append(row);
    }
    const missing=relics.map((_,i)=>i).filter(i=>visible(i)&&!b.owned.includes(i)).sort((a,b)=>gearSlot(a)-gearSlot(b));
    if(missing.length){
      const title=document.createElement("p");title.className="arm-heading";title.textContent="未入手　／　入手先は各品の下に表示";
      const list=document.createElement("div");list.className="arm-catalog";
      for(const id of missing){
        const card=document.createElement("div"),desc=document.createElement("small");
        desc.textContent=marchDetail(id)+"　◇ "+regalia.source(id);card.append(marchIcon(id),marchName(id),desc);list.append(card);
      }
      body.append(title,list);
    }
  }
  render();panel.showModal();panel.scrollTop=0;
}
// Continuing costs ground: every living boss body recovers a quarter of its own HP.
function rallyMarchBoss(){
  let rallied=false;
  for(const e of run.enemies){
    if(!(e.hp>0)||!(e.type.boss||e.warden)||e.expire)continue;
    e.hp=Math.min(e.maxHp,e.hp+e.maxHp*.25);rallied=true;
    // A self-destructing master returns to its normal pattern above the 20% threshold.
    if(e.type.skill==="master"&&!e.split&&!e.detonated&&e.cast?.kind==="doom"&&e.hp>e.maxHp*.2){
      e.cast=null;e.leaps=0;e.fire=2.1;
    }
  }
  return rallied;
}
function marchLoot(){
  const o=run.op,b=o.bag,p=run.player;
  const extra=Math.floor(Math.random()*caches.length);
  modal("loot","★ 星鉄補給庫　"+(o.leg+1)+" / 2","戦利品を一つ選択","確定報酬　星鉄 ×1 ＋ "+caches[extra][0]+"（"+caches[extra][1]+"）\n遠征手帳 → 鍛造で合成。青矢印の拠点は門に入るまで探索できます。");
  const pick=arr=>arr[Math.floor(Math.random()*arr.length)];
  const arm=pick(researchWeapons.filter(k=>!b.arms.includes(k)));
  const unseen=relics.map((_,j)=>j).filter(j=>!b.owned.includes(j)&&!regalia.siteIds.includes(j));
  const relic=pick(unseen.filter(id=>b.slots[gearSlot(id)]==null))??pick(unseen);
  const alternative=pick(unseen.filter(j=>j!==relic&&gearSlot(j)!==gearSlot(relic)));
  function take(id){
    if(mode!=="loot")return;
    if(id==="supply"){
      if(o.lives<2&&b.relief!==o.rank){o.lives++;b.relief=o.rank}else researchData(p).points+=1600;
      p.hp=p.maxHp;
    }else if(id==="forge")researchData(p).points+=2700;
    else{
      (typeof id==="string"?b.arms:b.owned).push(id);if(!regalia.curse(id))equipMarch(id);
    }
    b.stock[0]++;b.extras[extra]++;applyRelics();
    o.leg++;journalSector(o);o.count=0;o.zone=null;
    p.hurt=2;run.magnetUntil=run.t+4;
    chooseBeacon();checkpoint();sample("loot");
    setMode("playing");updateHud();
    announce(o.saveError?"端末に保存できませんでした":o.practice?"練習出撃　次の封印へ":"星灯を点火　自動保存済み",2);
  }
  for(const id of [arm,relic,alternative])if(id!=null)ui.actions.append(marchItem(id,marchDetail(id),()=>take(id)));
  if(arm==null||relic==null)ui.actions.append(button("星鉄の精錬　＋2,700 RP","tool",()=>take("forge")));
  ui.actions.append(button("全回復 ＋ "+(o.lives>=2?"1,600 RP":b.relief===o.rank?"1,600 RP（残機回復はこの章で使用済み）":"残機1（各章1回）"),"primary",()=>take("supply")));
}

// Seal progress advances on kills. Its sentry can be hunted before the quota is met.
// Keep seal guardians alive long enough to signal their opening move.
const marchSentryFloor=[0,0,0,1700,2600,3700,4300,6700,9600,15500,22000,32000,46000,54000,64000,78000];
const marchRoles=["突撃兵","呪弓兵","結界兵"];
function chooseBeacon(){
  const o=run.op,p=run.player;
  const a=(o.i*1.9+o.leg*2.15)+Math.random()*.8;
  const dx=Math.cos(a)*415,dy=Math.sin(a)*415;
  o.beacon={x:p.x+(Math.abs(p.x+dx)>970?-dx:dx),y:p.y+(Math.abs(p.y+dy)>685?-dy:dy)};
  o.goal=marchQuota(o,o.leg);o.drained=false;
  o.streak=0;o.starred=false;o.open=false;o.spawnIn=0;o.seq=0;
  const role=o.final?[1,0,2][o.leg]:(o.i+o.leg)%3;
  if(o.i===8&&o.leg===1){
    spawnEnemy(24,100);
    o.sentry=Object.assign(run.enemies.at(-1),o.beacon,{sentry:true});
    bossCue(o.sentry,"enter");
    return;
  }
  spawnEnemy(role,100);
  const e=run.enemies.at(-1);
  const hp=Math.max(Math.round((92+o.i*47+o.leg*26)*(1+o.i*.24)*(1+.16*(o.rank-1))),Math.round(e.maxHp*1.32),Math.round(marchSentryFloor[o.i]*(1+.08*o.leg)));
  Object.assign(e,o.beacon,{type:{...e.type,size:22},hp,maxHp:hp,unit:role,sentry:true,fire:o.rank>=2?.55:1.4});
  o.sentry=e;
  if(o.final)paddy.guard(o);
}
function marchQuota(o,leg){return o.final?paddy.quota(leg):26+o.i*10+leg*12+8*(o.rank-1)}
// Each battlefield fields three times its kill goals, released seal by seal.
// Unused reserves carry over. Underground rooms and boss escorts are separate.
const marchReserve=3;
function marchBudget(o){
  let total=0;
  for(let leg=0;leg<=o.leg;leg++)total+=marchQuota(o,leg);
  return Math.max(0,marchReserve*total-o.spawned);
}
// Even with the reserve spent, the current goal always stays within reach.
function marchRoom(o){
  const budget=marchBudget(o);
  if(o.open||budget>=o.goal)return budget;
  const alive=run.enemies.reduce((n,e)=>n+(e.hp>0&&!e.sentry?1:0),0);
  return Math.max(budget,o.goal-o.count-alive);
}
function marchLimit(o){
  if(o.final)return paddy.limit(o);
  return Math.round(2.5*(o.open?13:o.front.cap+o.i%3*4+o.leg*2));
}
function marchWave(dt){
  const o=run.op,p=run.player;
  if(run.finalBattle)return false;
  if(o.drill?.foe==="mid"&&o.sentry.hp<=0){finish(true);return false}
  const below=o.depth;
  vault.tick(o,p,dt);
  if(below||o.depth)return false;
  if(!o.open&&o.count>=o.goal&&o.sentry.hp<=0){
    o.open=true;sample("loot");announce(o.final?(o.leg===2?"釜の蓋が開いた　中へ":"炊き出しの湯気が上がった"):o.leg===2?(o.site?"未探索あり　門を通ると戻れません":"封印解除　赤星の門へ"):"封印解除　光る宝箱へ",2);
  }
  if(o.open&&p.hp>0&&distance(p,o.beacon)<46){
    if(o.leg<2){if(o.final)paddy.rest(o);else marchLoot();return false}
    if(o.final)paddy.arrive(o);
    p.x=0;p.y=140;p.hurt=1.5;p.railPush=null;o.debris=[];
    p.evadeLeft=0;p.evadeCD=0;
    run.gems.length=0;run.particles.length=0;run.magnetUntil=0;
    return true;
  }
  // A fixed cap and short packets prevent a backlog spawning all at once.
  o.spawnIn-=dt;
  if(o.spawnIn<=0){
    const {pack,gap}=o.front,step=o.i%3;
    const size=pack+Math.floor(o.leg/2)+step;
    const limit=marchLimit(o),spacing=[12,9,9,8,7,6][o.rank-1];
    o.spawnIn=o.open?1.4:gap-step*.025;
    const angle=Math.random()*Math.PI*2;
    if(!o.drained&&!marchBudget(o)){
      o.drained=true;
      if(!o.open)announce("敵の増援が途絶えた",2);
    }
    const wave=Math.min(size,marchRoom(o));
    for(let k=0;k<wave&&run.enemies.length<limit;k++){
      const n=++o.seq,elite=n%spacing===0;
      const type=elite?(n+o.leg)%3:districtEnemy(n%7===0,o.i>=2&&n%17===0);
      const dir=angle+k*.23+(k%2?Math.PI:0);
      const d=235+Math.random()*130;
      const x=Math.abs(p.x+Math.cos(dir)*d)>arena.x-24?-Math.cos(dir):Math.cos(dir);
      const y=Math.abs(p.y+Math.sin(dir)*d)>arena.y-24?-Math.sin(dir):Math.sin(dir);
      spawnEnemy(type,d,Math.atan2(y,x));o.spawned++;
      const e=run.enemies.at(-1);
      if(elite){
        e.unit=o.final?[0,1,0,1,2][n/spacing%5]:(n/spacing+o.i+o.leg)%3;
        if(o.rank>=2)e.fire=.55+Math.random()*.55;
        e.type={...e.type,size:15};
        e.hp=e.maxHp=Math.round(e.maxHp*2.7);
      }
      if(o.final)paddy.dress(e);
    }
  }
  return false;
}
// Ordinary attacks stay more survivable with higher HP, even at the final front.
function marchPressure(o,p,boss){
  const tier=o.rank-1;
  if(boss)return 1+.04*tier;
  return 1+tier*(.08+.09*Math.max(0,p.maxHp-100)/100);
}
function marchRecovery(p){
  return run?.op&&p.suppressedUntil>run.t?1-.15*(run.op.rank-1):1;
}
function marchUnit(e,p,dt,angle,range){
  if(e.charge>0)return;
  const rank=run.op.rank;
  if(e.wind>0){
    e.wind-=dt;
    if(e.wind<=0){
      if(e.unit===0){
        e.dx=Math.cos(e.dir);e.dy=Math.sin(e.dir);
        e.charge=e.dashTime=.38;e.dashSpeed=590+32*(rank-1);
      }else if(e.unit===1){
        for(let k=-1;k<=1;k++){
          const pierce=rank>=3&&k===0;
          addShot(e.x,e.y,e.dir+k*.32,205+12*(rank-1),11*e.tuning.damage,pierce?"piercer":"orb",6);
          if(pierce)Object.assign(run.threats.at(-1),{piercing:true,tint:"#ff5967"});
        }
      }else{
        for(const other of run.enemies)if(other!==e&&other.hp>0&&distance(e,other)<150)other.ward=run.t+2.5;
        e.ward=run.t+1.6;
      }
      e.fire=e.sentry?1.8-.1*(rank-1):3.2-.18*(rank-1);
    }
  }else if(e.fire<=0&&range<(e.unit===0?235+12*(rank-1):350)){
    e.wind=.75;e.dir=angle;
  }
}
function drawMarchMarks(o,p){
  if(run.finalBattle)return;
  const b=o.beacon;
  ctx.save();ctx.imageSmoothingEnabled=false;
  const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
  const t=run.t;
  for(const e of run.enemies){
    if(e.ward>t)pixelRing(e.x,e.y,e.type.size+5,"#63dbef",2);
    if(e.unit==null)continue;
    const color=["#ff8061","#f6bcfc","#61e5f1"][e.unit];
    if(e.wind>0&&o.depth)cryptFx.guard(e,color,o.rank);
    else if(e.wind>0){
      if(e.unit===2)pixelRing(e.x,e.y,150,color,2);
      else for(let j=e.unit?-1:0;j<=e.unit;j++){
        const piercing=e.unit===1&&j===0&&o.rank>=3;
        const dx=Math.cos(e.dir+j*.32),dy=Math.sin(e.dir+j*.32);
        const reach=e.unit===0?225+12*(o.rank-1):350;
        for(let r=20;r<reach;r+=12)box(e.x+r*dx,e.y+r*dy,piercing?6:4,4,piercing?"#ff5967":color);
      }
    }
  }
  if(o.depth){vault.marks(o,p);ctx.restore();return}
  if(o.site){
    vault.marks(o,p);
    if(o.open&&o.leg===2&&distance(p,b)<320){
      ctx.font="bold 14px sans-serif";ctx.textAlign="center";
      ctx.fillStyle="#131126ed";ctx.fillRect(b.x-89,b.y-118,178,22);
      ctx.fillStyle="#8af7ff";ctx.fillText(o.site.k===4?"布施神の祭壇が出現":o.site.k===5?"黒陽の奥殿が出現":"地下 第"+(o.site.target+1)+"面　"+o.site.k+"/3",b.x,b.y-102);
    }
  }
  if(o.rank===2&&!o.starred&&!o.open)pixelRing(b.x,b.y,140,"#ffdd807f",2);
  if(o.final){paddy.beacon(b,o,t);ctx.restore();return}
  ctx.translate(Math.round(b.x),Math.round(b.y));
  marchArt.drawBeacon(ctx,o.leg===2,o.open,t);
  ctx.restore();
}
function marchCompass(o,p){
  if(run.finalBattle||o.depth)return;
  if(o.final)paddy.signs(o);
  const alive=o.sentry.hp>0,target=alive?o.sentry:o.beacon;
  if(distance(p,target)>72)marchArt.arrow(ctx,p,target,alive?0:o.open?1:3,82);
  const s=o.site;
  if(!s)return;
  const d=distance(p,s);
  // The optional site stays a faint hint beside the main arrow.
  if(d>130){ctx.save();ctx.globalAlpha*=.5;marchArt.arrow(ctx,p,s,2,130);ctx.restore()}
}
function marchGoal(o){
  if(o.depth)return vault.goal(o);
  if(run.finalBattle)return "最終決戦";
  if(o.open)return o.final?(o.leg===2?"釜へ":"炊き出しへ"):o.leg===2?"門へ":"宝箱へ";
  if(o.count>=o.goal)return o.final?paddy.guards[o.leg]:o.sentry.type.boss?"中ボス討伐":marchRoles[o.sentry.unit];
  return o.count+"/"+o.goal;
}

// One plain sentence for the HUD, plus progress from 0 to 1.
function marchOrder(o){
  if(o.depth)return ["地下の任務を進めろ",1];
  if(run.finalBattle)return ["ボスを倒せ",1];
  if(o.open)return [o.final?(o.leg===2?"金の矢印の釜へ進め":"金の矢印の炊き出しへ進め"):o.leg===2?"金の矢印の門へ進め":"金の矢印の宝箱へ進め",1];
  const left=o.goal-o.count,done=o.count/o.goal,guard=o.sentry.hp>0;
  if(left<=0)return ["赤い矢印の"+(o.sentry.type.boss?"中ボス":"守衛")+"を倒せ",1];
  return [guard?"敵と赤い矢印の守衛を倒せ":"守衛撃破　あと"+left+"体倒せ",done];
}
// The title card doubles as the save summary.
function showCampaign(){
  const state=readMarch();
  saga.load();
  const last=saga.ready();
  ui["campaign-state"].textContent=state?"続きから　第"+(state.i+1)+"面 "+operations[state.i][0]:last?saga.won?"全17ステージ制覇":"第17面が出現":"全16ステージ";
  ui["campaign-detail"].textContent=state?"区間 "+(state.leg+1)+"/3　Lv."+state.hero.level+"　残機 "+state.lives+(last&&!saga.won?"　★第17面が出現":""):clearedOps?"踏破 "+clearedOps+" / 16":"進み具合は自動で保存";
  ui["campaign-track"].replaceChildren(...operations.map((_,i)=>{
    const stop=document.createElement("i");
    stop.className=state&&i===state.i?"here":i<clearedOps?"done":"";
    return stop;
  }));
}
function marchMenu(practice=false,weapon){
  const state=practice?null:readMarch();
  const list=opDialog.querySelector("section"),route=opDialog.querySelector("nav");
  const focus=state?.i??0;
  route.replaceChildren();list.replaceChildren();
  opDialog.querySelector("output").textContent=practice?"練習出撃":saga.won?"踏破 17 / 17":"踏破 "+clearedOps+" / 16";
  opDialog.classList.toggle("practice",practice);
  opDialog.querySelector(".op-note").textContent=practice?"全作戦を選択可能。後半の面には練習用の強化を付与。遠征記録には影響しません。":"";
  async function start(i,s){
    if(!practice&&state&&!s&&!await gamepad.ask("進行中の遠征を破棄して赤の広場から出発しますか？ 踏破記録は残ります。"))return;
    opDialog.close();
    if(practice&&ui.lab.open)ui.lab.close();
    launchOperation(i,s?.hero.weapon||weapon,practice,s);
  }
  if(!practice){
    if(state)route.append(button("続きから　"+operations[focus][0]+"　封印 "+(state.leg+1)+"/3　Lv."+state.hero.level+"　残機 "+state.lives,"primary",()=>start(focus,state)));
    route.append(button(state?"新たな遠征":"赤の広場から出発",state?"tool":"primary",()=>start(0)),button("物語の記録","tool",saga.shelf));
  }
  operations.forEach(([name,id],i)=>{
    const rank=1+Math.floor(i/3);
    if(i%3===0){
      const heading=document.createElement("h3");
      heading.textContent=chapterNames[rank-1];heading.dataset.rank="第"+rank+"章";list.append(heading);
    }
    const b=button("",i===15?"op-card wide":"op-card",()=>start(i,practice?null:state));
    b.disabled=!practice&&i!==focus;
    b.classList.toggle("next",!practice&&i===focus);
    const status=practice?"練習":i===focus?"現在地":i<clearedOps?"踏破":"未踏";
    b.dataset.state=status;
    const badge=marchArt.badge(i);badge.setAttribute("aria-hidden","true");
    const body=document.createElement("span");body.className="op-body";
    const line=(className,text)=>{
      const el=document.createElement("span");el.className=className;el.textContent=text;return el;
    };
    body.append(line("op-name",name),line("op-gimmick",districts[i][0]),
      line("op-boss",(i===8?"中ボス "+enemyTypes[24].name+" → ":"")+"ボス "+enemyTypes[id].name),
      ...(i>=6?[line("op-shots","弾道 "+districts[i][4])]:[]));
    b.append(line("op-number",String(i+1)),badge,body,line("op-status",status));
    list.append(b);
  });
  if(!practice)saga.mapCard(list);
  opDialog.showModal();opDialog.scrollTop=0;
  if(!opDialog.querySelector("canvas.flag").dataset.ready)marchArt.sky(opDialog.querySelector("canvas.flag"));
}
function operationResult(win){
  if(run.op.final){saga.finalResult(win);return medals.review()}
  medals.stage(run.op,win);
  const {i,name,rank,practice,total,lives}=run.op,p=run.player;
  let next;
  if(win&&!practice&&i<15){
    next=marchSnapshot(i+1,0);next.hero.hp=p.maxHp;
    next.hero.xp=0;
  }
  if(!practice){
    if(win){
      clearedOps=Math.max(clearedOps,i+1);
      try{localStorage.setItem(campaignKey,String(clearedOps))}catch{}
    }
    if(next){
      sample("win",.2);
      return launchOperation(i+1,p.weapon,false,next);
    }
    writeMarch(run.op,null);
  }
  const status=practice?"練習出撃":run.op.saveError?"保存エラー":win?"全作戦完遂":"遠征終了";
  modal("result","★"+rank+"　"+name,win?(practice?"練習完了":"赤の広場に朝が来た"):"遠征失敗",
    (win?enemyTypes[run.op.boss].name+"撃破\n":"")+status+"　通算 "+total+"撃破 ／ Lv."+p.level+" ／ 残機 "+lives+
    "\n探索 "+fieldCount(run.op.bag)+"/48　鍛造 "+run.op.bag.forged.length+"/8"+(run.op.bag.forged.length===8?"　★ 全兵装完成":""));
  if(practice)ui.actions.append(button("再挑戦","tool",()=>launchOperation(i,p.weapon,true)));
  ui.actions.append(button("作戦地図","tool",()=>{intro();marchMenu(practice,practice?p.weapon:undefined)}),button("タイトルへ","tool",intro));
  sample(win?"win":"fail",.2);
  if(win&&!practice){
    if(saga.ready())ui.actions.prepend(button("第17面へ　第十七炉","primary",()=>saga.startFinal()));
    else ui["modal-copy"].textContent+="\n地下の日誌 "+saga.pages()+" / 16　すべて集めると、続きが読めます";
    saga.mainCleared();
  }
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
 5:"灼印　会心で雑魚が2秒間炎上",
 6:"密閉繊維　毒・猛毒・感染の軽減がさらに＋10pt",
 7:"狙撃手　距離180以上の会心に威力＋20%",
 8:"止血帯　出血の軽減がさらに＋10pt",
 9:"赤旗の号令　対ボス威力＋8pt",
 10:"脱出術　拘束・麻痺・凍結の短縮がさらに＋15pt",
 11:"突撃命令　ジャスト回避後の3秒間、威力＋15%"
};
// Gear contributes percentage points to one multiplier. Critical hits and enemy wards remain separate.
let earnedAttacks;
function marchHit(e,p,amount,critical,s,weapon){
  const boss=e.type.boss||e.warden;
  let scale=marchBaseScale(run.op,s,boss,p);
  scale+=institute.damage(e,p,s,1,critical)-1;
  scale+=regalia.hit(e,p,s,critical)-1;
  if(e.sentry||e.unit!=null)scale+=s.elite;
  if(s.head===7&&critical&&squaredGap(e,p)>=180*180)scale+=.2;
  if(s.boots===11&&p.perfectUntil>run.t)scale+=.15;
  if(s.smith)scale+=steelHit(e,p,1,critical)-1;
  switch(s.armed){
    case "sword": if(p.perfectUntil>run.t)scale+=.55;break;
    case "crystal":
      if(e.slow>0)scale+=.35;
      if(critical)e.slow=Math.max(e.slow||0,1.2);break;
    case "axe": if(e.sentry||e.unit===2)scale+=1;break;
    case "bow": if(squaredGap(e,p)>=180*180)scale+=.5;break;
    case "scythe": if(e.hp<=e.maxHp*.3)scale+=.65;break;
    case "hammer": if(e.hp>=e.maxHp*.75)scale+=.6;break;
    case "fist": if(p.hp<=p.maxHp*.5)scale+=.8;break;
  }
  if(s.medal===3&&boss&&e.hp<e.maxHp*.5)scale+=.35;
  if(s.medal===5&&critical&&!boss)e.burn=2;
  earnedAttacks??=new Set([...skillPairs.slice(1).map(a=>a.id||a.attack),...resonances.map(r=>r.name),"光の輪","落雷","火球"]);
  if(earnedAttacks.has(weapon)){
    scale+=s.regiments[0]>=2&&e.slow>0?.35:0;
    scale+=s.regiments[1]>=2&&boss?.30:0;
    scale+=s.regiments[2]>=2&&e.poisonUntil>run.t?.35:0;
    scale+=s.regiments[3]>=2&&p.hp>=p.maxHp*.8?.25:0;
    scale+=s.regiments[4]>=2&&!boss?.30:0;
  }
  if(e.ward>run.t&&s.armed!=="axe")amount*=institute.has(s,5)?.7:.4;
  return amount*marchPower(scale,s.hex);
}
function marchKill(enemy){
  const o=run.op;
  o.total++;
  journalKill(enemy);
  boons.kill(enemy);
  if(o.stats.regiments[1]===4&&(enemy.sentry||enemy.unit!=null))run.player.furnaceEnd=run.t+6;
  if(enemy.sentry)institute.guardKill(o,run.player);
  if((enemy.sentry||enemy.unit!=null)&&o.stats.bounty)researchData(run.player).points+=o.stats.bounty;
  if(run.finalBattle)return;
  if(o.depth)return;
  marchTaskKill(o,enemy);
  if(enemy.sentry&&o.count<o.goal/2){
    const bonus=300+o.rank*100;
    researchData(run.player).points+=bonus;
    run.magnetUntil=Math.max(run.magnetUntil,run.t+5);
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
  if(o.stats.regiments[4]===4){restoreHp(run.player,run.player.maxHp*.2);run.player.evadeCD=0}
  if(institute.has(o.stats,12))researchData(run.player).points+=500;
  sample("gem",.15,.1,1.3);
  announce("★ "+starTasks[o.rank-1]+"　ボス火力 ＋"+starBonus(o)+"％",2);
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
function starBonus(o){return Math.round(100*(institute.stars(o.stats,o.stars)-1))}
function starStatus(o){
  if(run.finalBattle||o.starred||o.open)return "★".repeat(o.stars)+"☆".repeat(3-o.stars)+"　＋"+starBonus(o)+"%";
  return "☆ "+starTasks[o.rank-1];
}

// The three optional sites stay available until the boss gate. Once per map.
const fieldJobs=["輸送車か暗号盤から鍵を奪取","地下任務を達成して報酬選択","封印機関を倒し宝物庫を回収"];
const ores=["星鉄","蒼晶","竜火","雷芯"];
const blueprints={
  sword:["曙光の軍刀",[3,2,1],"近距離で威力＋40%"],
  bow:["彗星弓",[1,2,3],"遠距離で威力＋45%"],
  spear:["北辰槍",[2,1,3],"守衛・精鋭・ボスに＋35%"],
  hammer:["雷鳴鎚",[1,3,2],"HP半分以上の敵に＋45%"],
  axe:["砕氷斧",[3,1,2],"雑魚への威力＋45%"],
  scythe:["日蝕の鎌",[2,3,1],"HP半分以下の敵に＋60%"],
  crystal:["白夜の水晶",[2,2,2],"命中で減速、減速中に＋30%"],
  fist:["紅蓮の鉄拳",[2,2,2],"会心時に炎上・威力＋55%"]
};
const caches=[
  ["強化鋼板","雑魚軽減＋2%","guard",.02],["風切羽","移動＋2%","stride",.02],
  ["照準器","会心＋2pt","crit",.02],["破甲弾","対ボス＋4%","boss",.04],
  ["戦術書","対雑魚＋4%","mob",.04],["研究手帳","研究収入＋6%","rp",.06]
];
function fieldCount(b){return b.sites.reduce((v,n)=>v+n,0)}
function forgeArm(id){
  const b=run.op.bag,recipe=[4,...blueprints[id][1]];
  if(b.forged.includes(id)||recipe.some((n,j)=>n>b.stock[j]))return;
  recipe.forEach((n,j)=>b.stock[j]-=n);b.forged.push(id);
  if(!b.arms.includes(id))b.arms.push(id);
  equipMarch(id);sample("loot");
}
function forgePanel(body,b,render){
  const summary=document.createElement("p");
  summary.textContent="拠点 "+fieldCount(b)+"/48　鍛造 "+b.forged.length+"/8　｜　宝箱で星鉄、青矢印で鍵を奪い地下へ。部屋制圧・宝物庫で素材を獲得。門を通るまで探索可能。全8種には全16面の宝箱32個と48件の探索が必要です。主武器は鍛造でのみ進化し、固有効果も獲得。鍛造後は自動装着。既に所持している場合も研究を引き継ぎます。";
  body.append(summary);
  const stock=document.createElement("div");stock.className="stock";body.append(stock);
  ores.forEach((name,j)=>{const cell=document.createElement("span");cell.append(marchArt.ore(j),name+" ×"+b.stock[j]);stock.append(cell)});
  for(const [id,[name,cost,effect]] of Object.entries(blueprints)){
    const done=b.forged.includes(id),recipe=[4,...cost];
    const pair=starterPairs[id]||(id==="sword"?swordPair:skillPairs[0]);
    const btn=marchItem(id,pair.effect+" ／ "+effect,()=>{if(done)equipMarch(id);else forgeArm(id);render()});
    btn.querySelector("canvas").replaceWith(skillIcon(0,"evolution",id));
    btn.querySelector("strong").textContent=name+"　"+(done?(run.player.weapon===id?"◆ 装着中":"★ 完成・装着する"):starterLabels[id]+"を鍛造");
    btn.classList.add("blueprint");
    btn.disabled=!done&&recipe.some((n,j)=>n>b.stock[j]);
    if(done)btn.setAttribute("aria-pressed",String(run.player.weapon===id));
    if(!done){
      const list=document.createElement("small");list.className="ingredients";
      recipe.forEach((n,j)=>{const span=document.createElement("span");span.textContent=ores[j]+" "+n;span.className=b.stock[j]>=n?"have":"need";list.append(span)});
      btn.append(list);
    }
    body.append(btn);
  }
  const note=document.createElement("p");
  note.textContent="宝箱の追加品（自動適用・重複可）　"+caches.map(([name,desc],j)=>name+" ×"+b.extras[j]+" "+desc).join("　");
  body.append(note);
}
function steelHit(e,p,amount,crit){
  switch(p.weapon){
    case "sword":return squaredGap(e,p)<150**2?amount*1.4:amount;
    case "bow":return squaredGap(e,p)>180**2?amount*1.45:amount;
    case "spear":return e.unit!=null||e.type.boss?amount*1.35:amount;
    case "hammer":return e.hp>=e.maxHp*.5?amount*1.45:amount;
    case "axe":return e.type.boss?amount:amount*1.45;
    case "scythe":return e.hp<=e.maxHp*.5?amount*1.6:amount;
    case "crystal":if(e.slow>0)amount*=1.3;e.slow=Math.max(e.slow||0,1);break;
    case "fist":if(crit){e.burn=2;amount*=1.55}break;
  }
  return amount;
}
