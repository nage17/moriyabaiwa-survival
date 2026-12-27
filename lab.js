"use strict";

const labWeapon=ui["lab-weapon"], labEnemy=ui["lab-enemy"];
for(const [id,name] of Object.entries(starterLabels)) if(id!=="random") labWeapon.add(new Option(name,id));
labEnemy.add(new Option("固定ダミー 1体","dummy"));
labEnemy.add(new Option("雑魚ランダム","mix"));
const localLab=location.protocol==="file:" || ["localhost","127.0.0.1","[::1]"].includes(location.hostname);
const reservedLab=["legend","naito","polar","mince"];
let labAccess=localLab,labDigits="";
function addLabEnemies(hidden){
  enemyTypes.forEach((type,i)=>{
    if(type.skill==="onigiri")return;
    if(reservedLab.includes(type.skill)===hidden)labEnemy.add(new Option(type.name,String(i)));
  });
}
addLabEnemies(false);
if(localLab)addLabEnemies(true);
function secretLab(){
  if(mode!=="intro"||ui.lab.open||protocolPlaying||artPack.hold(secretLab))return;
  if(!labAccess){addLabEnemies(true);labAccess=true}
  labDigits="";
  openLab(true);
  labEnemy.value="22";labFields();
}
function labCode(text){
  if(mode!=="intro"||document.querySelector("dialog[open]")||protocolPlaying){labDigits="";return}
  labDigits=(labDigits+text.normalize("NFKC")).slice(-4);
  if(labDigits==="0517")secretLab();
}
window.addEventListener("keydown",ev=>{
  if(ev.repeat||ev.isComposing||ev.ctrlKey||ev.altKey||ev.metaKey)return;
  if(ev.key.length===1)labCode(ev.key);
  else if(ev.key!=="Shift")labDigits="";
});
window.addEventListener("compositionend",ev=>labCode(ev.data||""));
const labTrigger=ui["debug-mode"];
let holdLab;
labTrigger.addEventListener("pointerdown",ev=>{
  if(ev.pointerType==="mouse")return;
  holdLab=setTimeout(()=>{
    if(mode!=="intro"||ui.lab.open)return;
    const code=prompt("コードを入力");
    if(code?.normalize("NFKC").trim()==="0517")secretLab();
  },700);
});
for(const name of ["pointerup","pointerleave","pointercancel"])labTrigger.addEventListener(name,()=>clearTimeout(holdLab));

function labRows(levels=[]){
  const list=ui["lab-skills"];
  list.replaceChildren();
  const weapon=labWeapon.value;
  const route=ui["lab-route"];
  route.replaceChildren();
  for(let n=0;n<16;n++){
    const t=technique({routes:{[weapon]:n}},weapon);
    route.add(new Option(t.name+" ／ "+t.desc,n));
  }
  route.value=String(run?.lab?.weapon===weapon?run.lab.route??orders.routes[weapon]:orders.routes[weapon]);
  Array.from({length:extraStart+(labAllWeapons?7:0)},(_,i)=>skillPair(i,{weapon,orders:{routes:{[weapon]:+route.value}}})).forEach((pair,i)=>{
    const row=document.createElement("div");
    const levelsHere=levels[i] || {attack:0,support:0};
    const picks=[];
    for(const kind of ["attack","support"]){
      const label=document.createElement("label");
      label.title=pair[kind+"Effect"];
      const select=document.createElement("select");
      const max=5;
      for(let j=0;j<=max;j++) select.add(new Option(j?"Lv."+j:"なし",String(j)));
      select.value=String(levelsHere[kind]);
      select.setAttribute("aria-label",pair[kind]+"のレベル");
      label.append(skillIcon(i,kind,weapon),pair[kind],select);
      picks.push(select);
      row.append(label);
    }
    const evolved=button(pair.evolution,"tool",()=>{
      const on=evolved.getAttribute("aria-pressed")==="true";
      for(const pick of picks) pick.selectedIndex=on?0:pick.length-1;
      refresh();
    });
    evolved.title=pair.effect;
    function refresh(){
      evolved.setAttribute("aria-pressed",String(picks.every(p=>p.selectedIndex===p.length-1)));
    }
    row.onchange=ev=>{
      if(i>=extraStart&&!picks[0].selectedIndex&&picks[1].selectedIndex){
        if(ev.target===picks[1])picks[0].selectedIndex=1;
        else picks[1].selectedIndex=0;
      }
      refresh();
    };
    refresh();
    row.append(evolved);
    list.append(row);
  });
  labPresets();
  route.onchange=()=>{
    const b=list.firstElementChild.querySelector("button");
    const pair=skillPair(0,{weapon,orders:{routes:{[weapon]:+route.value}}});
    b.textContent=pair.evolution;b.title=pair.effect;
    if(b.getAttribute("aria-pressed")!=="true")b.click();
  };

}
function labLevels(){
  return Array.from(ui["lab-skills"].children,row=>{
    const [a,b]=row.querySelectorAll("select");
    return {attack:+a.value,support:+b.value};
  });
}
const awaken=button("HP50％から開始","tool",()=>{
  awaken.setAttribute("aria-pressed",String(awaken.getAttribute("aria-pressed")!=="true"));
});
awaken.id="lab-awaken";
const preview=button("出現演出 ON","tool",()=>{
  const on=preview.getAttribute("aria-pressed")!=="true";
  preview.setAttribute("aria-pressed",String(on));
  preview.textContent=on?"出現演出 ON":"出現演出 OFF";
});
const labPhase=document.createElement("select");
labPhase.id="lab-phase";
labPhase.setAttribute("aria-label","開始形態");
ui["lab-help"].before(awaken,labPhase,preview);
function phaseChoices(type){
  if(!type?.boss)return [];
  const special={
    polar:[[40,"覚醒"],[25,"星砕き解禁"]],
    naito:[[40,"排除"],[15,"複合攻撃"]],
    mince:[[100,"武装分離"],[40,"武装分離・激昂"],[30,"臨界暴走"],["angel","第二形態・白翼"],["end","奥義・オワリ"]],
    fusion:[[40,"三竜・激昂"],["merge","完全形態"],["rage","完全形態・激昂"]],
    master:[[40,"激昂"],[20,"自爆"]],
    legend:[[50,"仮面解除"]]
  };
  return special[type.skill]||[[["trinity","sovereign"].includes(type.skill)?50:40,"激昂"]];
}
const exPractice = new Map([["7",120],["11",240],["13",360],["16",480],["15",600],["19",720],["12",840],["18",960]]);
const exGroup=document.createElement("optgroup");
exGroup.label="EX MODE";
for(const [id,seconds] of exPractice){
  exGroup.append(new Option(enemyTypes[id].name+" EX ("+seconds/60+":00)", "ex-"+id));
}
const practiceMode=document.getElementById("practice-mode"),practiceTier=document.getElementById("practice-tier");
function practiceRoster(current){
  const profile=practiceMode.value,limit=+profile,gauntlet=limit===rushEx.limit,ex=limit===1200,rush=limit<0;
  practiceMode.parentElement.hidden=!labAllWeapons;
  practiceTier.parentElement.hidden=!profile;
  practiceTier.disabled=ex||rush;
  if(ex||rush)practiceTier.value="hard";
  labEnemy.replaceChildren();
  if(!profile){
    labEnemy.add(new Option("固定ダミー 1体","dummy"));
    labEnemy.add(new Option("雑魚ランダム","mix"));
    addLabEnemies(false);
    if(labAccess)addLabEnemies(true);
    if(labAllWeapons)labEnemy.append(exGroup);
  }else{
    const add=(id,time,label)=>{
      const option=new Option(label+"　"+(gauntlet?rushEx.boss(id):enemyTypes[id].name+(ex&&exPractice.has(String(id))?" EX":"")),String(id));
      option.dataset.time=time;labEnemy.add(option);
    };
    if(rush)(gauntlet?rushEx.list:rushList).forEach((id,i)=>add(id,0,"第"+(i+1)+"戦"));
    else{
      const order=tiers[practiceTier.value].order;
      for(let n=1;n<=(ex?9:limit?Math.floor((limit-1)/120):12);n++){
        const special=!limit||limit===900;
        const id=ex?exList[n-1]:special&&n%6===0?18:special&&n%6===5?19:order[(n-1)%order.length];
        const time=ex&&n===9?1080:n*120;
        add(id,time,clock(time));
      }
      if(timedFinalBoss.has(limit))add(timedFinalBoss.get(limit),limit,"最終戦");
      if(limit===900&&practiceTier.value==="hard")add(17,900,"最終戦・後半");
      const mid=limit?limit/2:300;
      add(21,mid,"中ボス");
      for(const id of [0,1,2,3,4,8,20])add(id,mid,"中盤");
    }
  }
  labEnemy.selectedIndex=current?.slot??0;
  if(!profile)labEnemy.value=current?.exPractice?"ex-"+current.type:current?.type??"dummy";
  if(labEnemy.selectedIndex<0)labEnemy.selectedIndex=0;
  labFields();
}
practiceMode.onchange=practiceTier.onchange=()=>practiceRoster();
function labFields(){
  const isEx=labEnemy.value.startsWith("ex-");
  const id=labEnemy.value.replace(/^ex-/,"");
  const warrior=enemyTypes[+labEnemy.value]?.skill==="legend";
  const naito=labEnemy.value==="17";
  const fusion=labEnemy.value==="23";
  preview.hidden=!fusion&&!naito&&labEnemy.value!=="22";
  const options=phaseChoices(enemyTypes[+id]);
  labPhase.hidden=!labAllWeapons||!options.length;
  labPhase.replaceChildren(new Option("通常開始",""));
  for(const [value,name] of options){
    const hp=value==="merge"?100:value==="rage"?40:value;
    labPhase.add(new Option(name+"（HP"+hp+"%）",value));
  }
  awaken.hidden=labAllWeapons||(!fusion&&!warrior&&!naito);
  awaken.textContent=fusion?"HP40％・激昂から開始":naito?"HP40％・"+naitoPhase+"から開始":"HP50％から開始";
  const front=["15","16","17","18","19","21","22","23","24"].includes(labEnemy.value);
  const dummy=(practiceMode.value&&(enemyTypes[id]?.boss||practiceMode.value<0))||isEx || front || warrior || labEnemy.value==="dummy" || labEnemy.value==="13";
  for(const field of [ui["lab-count"],ui["lab-delay"]]){
    field.disabled=dummy;
    field.parentElement.hidden=dummy;
  }
  if(isEx){
    ui["lab-help"].textContent=enemyTypes[id].name+" EX   "+exPractice.get(id)/60+":00";
    return;
  }
  ui["lab-help"].textContent=labEnemy.value==="22"?"EX 18分の剣士。HP40%で覚醒、25%で秘奥義解禁。":labEnemy.value==="21"?"部員18体を召喚。HP・移動速度・攻撃力が通常の3倍。":labEnemy.value==="18"?"三竜を倒すと中央で合体します。":labEnemy.value==="19"?"撃破時に○か✖へ移動して解答します。":naito?"ハード相当のたいTと直接対決。専用BGM・再生阻害あり。":front?"1体で出現。残りHP40%で激昂します。":warrior?"一騎打ち。距離を取ると瞬間移動から専用技を発動。":labEnemy.value==="13"?"兄弟2体で登場。両方を倒すと再出現します。":dummy?"攻撃しない不死の的を1体設置。停止ボタンで再設定できます。":"最初に上限まで出現。撃破後は指定間隔で1体ずつ補充します。";
}
const sealSwitch=document.getElementById("seal-switch"),rushExSwitch=document.getElementById("rush-ex-switch");
rushExSwitch.onclick=()=>{showSealState(rushEx.force(!rushEx.open));refreshProtocol()};
function showSealState(saved=true){
  document.getElementById("seal-state").textContent=(protocolOpen?"解放済み":"ロック中")+
    (saved?"":"（保存できないため今回のみ）");
  sealSwitch.textContent=protocolOpen?"両方を再ロック":"両方を解放";
  document.getElementById("rush-ex-state").textContent=rushEx.name+"："+(rushEx.open?"解放済み":"ロック中")+(saved?"":"（保存できないため今回のみ）");
  rushExSwitch.textContent=rushEx.name+(rushEx.open?"を再ロック":"を解放");
}
sealSwitch.onclick=()=>{
  protocolOpen=!protocolOpen;
  let saved=true;
  try{localStorage.setItem(sealKey,protocolOpen?"1":"0")}catch{saved=false}
  showSealState(saved);
  refreshProtocol();
};
document.getElementById("rush-ex-test").onclick=()=>{ui.lab.close();intro();playProtocol(false,true)};
document.getElementById("seal-test").onclick=()=>{
  ui.lab.close();
  intro();
  playProtocol(false);
};
const avatarSwitch=document.getElementById("avatar-switch");
function showAvatars(saved=true){
  document.getElementById("avatar-state").textContent=(siegeAvatar.all?"4人とも開放済み":"条件を満たした司令官だけ使えます")+(saved?"":"（保存できないため今回のみ）");
  avatarSwitch.textContent=siegeAvatar.all?"条件どおりに戻す":"4人とも開放";
}
avatarSwitch.onclick=()=>showAvatars(siegeAvatar.openAll(!siegeAvatar.all));
let labAllWeapons=false,labUnlocked=false;
const labTabs=ui["lab-tabs"],labFoot=["lab-reset","lab-start"];
function labTab(name){
  for(const b of labTabs.children)b.setAttribute("aria-pressed",String(b.value===name));
  for(const page of ui.lab.querySelectorAll("[data-tab]"))page.hidden=page.dataset.tab!==name;
  for(const id of labFoot)ui[id].hidden=name!=="free";
  ui["drill-start"].hidden=name!=="drill";
  ui["drill-start"].parentElement.hidden=(name==="misc"||name==="reel")&&ui["lab-back"].hidden;
  ui.lab.dataset.page=name;ui.lab.querySelector(".lab-body").scrollTop=0;
  if(name==="drill")showDrill();
  if(name==="reel")reel.show();
}
for(const b of labTabs.children)b.onclick=()=>labTab(b.value);
function openLab(secret=false){
  labAllWeapons=secret=secret||!!run?.lab?.allWeapons;
  labTabs.hidden=!secret;
  if(secret){showSealState();showAvatars();labUnlocked=true}
  const current=run?.lab;
  ui["lab-research"].hidden=!secret;
  ui["lab-rp"].value=current?.rp??1000;
  ui["lab-free"].checked=current?.free??true;
  ui["lab-full"].checked=!!current?.full;
  if(current) setMode("pause");
  labWeapon.value=current?.weapon || resolveStarter();
  practiceMode.value=current?.profile||"";
  practiceTier.value=current?.tier||difficulty;
  practiceRoster(current);
  ui["lab-count"].value=current?.count ?? 10;
  ui["lab-delay"].value=current?.delay ?? 1;
  ui["lab-level"].value=current?.level ?? 1;
  ui["lab-back"].hidden=!current;
  ui["lab-start"].textContent=current?"設定して再開始":"テスト開始";
  awaken.setAttribute("aria-pressed",String(!!current?.awaken));
  preview.setAttribute("aria-pressed",String(current?.preview!==false));
  preview.textContent=current?.preview===false?"出現演出 OFF":"出現演出 ON";
  labFields();
  if(current?.phase)labPhase.value=current.phase;
  labRows(current?.levels);
  ui.lab.showModal();
  labTab(secret&&!current?"drill":"free");
}
labWeapon.onchange=()=>labRows(labLevels());
labEnemy.onchange=labFields;
ui["debug-mode"].onclick=()=>{if(mode==="intro"&&!ui.lab.open)openLab(labUnlocked)};
ui["lab-reset"].onclick=()=>{
  ui["lab-rp"].value=1000;ui["lab-free"].checked=true;ui["lab-full"].checked=false;
  practiceMode.value="";practiceRoster();
  ui["lab-level"].value=1;
  ui["lab-count"].value=10;
  ui["lab-delay"].value=1;
  labFields();labRows();
};
ui["lab-exit"].onclick=()=>{ui.lab.close();intro()};
ui["lab-back"].onclick=()=>{ui.lab.close();setMode("playing")};
ui.lab.oncancel=()=>{if(run?.lab)setMode("playing");else if(labAllWeapons)intro()};
ui["lab-start"].onclick=()=>startLabTest(false);
ui["lab-tree"].onclick=()=>startLabTest(true);
function startLabTest(tree){
  for(const input of ui.lab.querySelectorAll("input")){
    if(input.disabled||input.type==="checkbox"||input.closest("[hidden]"))continue;
    input.required=true;
    if(!input.reportValidity())return;
  }
  const type=labEnemy.value.replace(/^ex-/,""), weapon=labWeapon.value;
  const practice=labAllWeapons && labEnemy.value.startsWith("ex-");
  const phase=labPhase.hidden?"":labPhase.value;
  const config={route:+ui["lab-route"].value,exPractice:practice,phase,allWeapons:labAllWeapons,weapon,type,preview:preview.getAttribute("aria-pressed")==="true",awaken:labAllWeapons?!!phase:(type==="23"||type==="17"||enemyTypes[+type]?.skill==="legend")&&awaken.getAttribute("aria-pressed")==="true",levels:labLevels(),level:+ui["lab-level"].value,
    count:["dummy","13","15","16","17","18","19","21","22","23","24"].includes(type)||enemyTypes[+type]?.skill==="legend"?1:+ui["lab-count"].value,delay:["dummy","13","15","16","17","18","19","21","22","23","24"].includes(type)||enemyTypes[+type]?.skill==="legend"?1:+ui["lab-delay"].value};
  config.free=labAllWeapons&&ui["lab-free"].checked;
  config.full=labAllWeapons&&ui["lab-full"].checked;
  config.rp=labAllWeapons?+ui["lab-rp"].value:0;
  if(config.full)for(const [i,s] of config.levels.entries())if(!i||i>=extraStart)s.attack=s.support=5;
  if(practice){config.count=1;config.delay=1}
  if(labAllWeapons&&practiceMode.value){
    Object.assign(config,{profile:practiceMode.value,tier:practiceTier.value,slot:labEnemy.selectedIndex,time:+labEnemy.selectedOptions[0].dataset.time});
    if(config.profile<0||enemyTypes[type].boss)config.count=config.delay=1;
  }
  config.tree=tree;
  ui.lab.close();
  startGame(true,weapon,config);
  if(tree)ui.rp.click();
};

function initLab(config){
  if(config.profile){
    const limit=+config.profile;
    Object.assign(run,{ex:limit===1200||limit===rushEx.limit,rush:limit<0,rushEx:limit===rushEx.limit,round:limit<0?config.slot:0,endless:limit===0,limit,difficulty:config.tier,t:config.time,wave:limit===0?Math.floor(config.time/60):0});
    if(limit>0)run.polarStop=config.time;
  }
  if(config.exPractice){
    const time=exPractice.get(config.type);
    Object.assign(run,{ex:true,endless:false,difficulty:"hard",limit:1200,t:time,polarStop:time});
  }
  if(config.type==="22"||config.type==="23")run.difficulty="hard";
  if(config.type==="17"){run.finale=true;run.difficulty="hard"}
  const p=run.player;
  run.chests=[];
  p.level=config.level;
  p.goal=xpGoal(p.level);
  p.skills[0].attack=0;
  config.levels.forEach((levels,index)=>{
    for(const kind of ["attack","support"]){
      for(let j=0;j<levels[kind];j++){
        const option=skillOptions(p).find(o=>o.index===index && o.kind===kind);
        applySkill(p,option);
      }
    }
  });
  researchData(p).points=config.rp;
  if(config.full||(!config.tree&&p.skills[0].evolved))presetResearch(p,p.weapon,config.route,config.full);
  if(config.full)for(let i=extraStart;i<p.skills.length;i++){
    const id=extraId(i,p.weapon);presetResearch(p,id,p.orders.routes[id],true);
  }
  p.power=20+7*Math.max(0,p.skills[0].attack-1);
  p.hp=p.maxHp;
  run.effects=[];
  run.spawn=config.delay;
  if(config.type==="dummy"){
    spawnEnemy(0,76,0);
    Object.assign(run.enemies[0],{dummy:true,hp:100000,maxHp:100000,
      type:{name:"ダミー",size:17,hp:100000,speed:0,ink:"#ffb846"}});
  }else{
    for(let i=0;i<config.count;i++) labSpawn(i*2.4,100+Math.sqrt(i)*29);
  }
}
function labSpawn(angle,radius){
  const type=run.lab.type,first=run.enemies.length;
  if(run.rushEx&&type!=="17"){run.finalBattle=type==="23"||+type===onigiri.index;rushEx.summon(+type);if(+type>=100)return}
  else spawnEnemy(type==="mix"?Math.floor(Math.random()*3):+type,radius,angle);
  const e=run.enemies.at(-1);
  if(type==="17"){
    e.fire=2.5;
    if(run.lab.preview && !run.labRuins)openLaboratory(e);
  }
  if(run.lab.phase){
    const phase=run.lab.phase;
    drill.applyPhase(phase,first);
  }else if(run.lab.awaken)e.hp=e.maxHp*(["17","23"].includes(type)?.4:.5);
}
function tickLab(dt){
  if(run.wyrms||run.exam)return;
  if(run.lab.type==="dummy")return;
  recycleDistantEnemies(run.player);
  const count=run.lab.exPractice ? run.enemies.filter(e=>e.type.boss).length : run.enemies.length;
  if(count>=run.lab.count){run.spawn=run.lab.delay;return}
  run.spawn-=dt;
  if(run.spawn<=0){
    labSpawn(Math.random()*Math.PI*2,160);
    if(run.lab.type==="13")bossCue(run.enemies.at(-1),"enter");
    run.spawn=run.lab.delay;
  }
}
function drawDummy(e){
  const {x,y}=e;
  plot(x,y+22,30,5,"#32253a");
  plot(x,y+15,7,17,"#b87842");
  for(const [size,c] of [[34,"#312339"],[30,"#ffc86c"],[24,"#ad323d"],[16,"#fff0ba"],[8,"#d53436"]]){
    plot(x,y,size,size-8,c);
    plot(x,y,size-8,size,c);
  }
  if(e.hit>0)plot(x,y,8,8,"#fffbe2");
}

const cryptStage=document.getElementById("crypt-stage");
operations.forEach(([name],i)=>cryptStage.add(new Option((i+1)+" "+name,i)));
function cryptButtons(config){
  ui.actions.append(button("地下ボス再戦","tool",()=>quickCrypt(config)),button("地下ボス選択","tool",()=>{intro();secretLab();labTab("misc")}))
}
function cryptResult(win){
  if(run.op.drill)return drill.result(win);
  const o=run.op;
  modal("result","地下訓練",win?"討伐完了":"訓練終了",o.depth.boss.type.name+"　"+run.t.toFixed(2)+" 秒");
  cryptButtons(o.trial);ui.actions.append(button("タイトルへ","tool",intro))
}
function quickCrypt(config){
  if(ui.lab.open)ui.lab.close();
  launchOperation(config.stage,config.weapon,true,null,config);
  const p=run.player;
  p.level=config.level;p.goal=xpGoal(p.level);p.skills[0].attack=0;
  config.levels.forEach((pair,index)=>{
    for(const kind of ["attack","support"])for(let n=0;n<pair[kind];n++){
      const choice=skillOptions(p).find(a=>a.index===index&&a.kind===kind);
      if(choice)applySkill(p,choice)
    }
  });
  p.hp=p.maxHp;researchData(p).points=config.rp;
  if(config.full)presetResearch(p,p.weapon,config.route,true);
  vault.practice(run.op,p);updateSkillBar();updateHud()
}
crypt.names.forEach((name,id)=>{
  const el=button(["モズクイズミ","共産色の巨人","暗黒魔術師","破壊神","布施神","よぴっぴ"][id],"tool",()=>{
    const levels=labLevels(),stage=+cryptStage.value;
    let level=clamp(+ui["lab-level"].value,1,999);
    if(!levels.some(s=>s.attack)){
      levels[0].attack=5;levels[1].attack=4;
      if(level===1)level=12+stage*6
    }
    const on=key=>document.getElementById("crypt-"+key).checked;
    quickCrypt({id,stage,weapon:labWeapon.value,levels,level,chain:on("chain"),god:on("god"),hot:on("hot"),route:+ui["lab-route"].value,full:ui["lab-full"].checked,rp:ui["lab-free"].checked?1000000:+ui["lab-rp"].value})
  });
  el.title=name;document.querySelector("#crypt-lab div").append(el)
})


// Boss rehearsal page. One tap picks the boss, one more starts the fight.
const drillPick={stage:0,side:"stage",foe:"stage",phase:"",style:1,weapon:"",variant:0,god:false,scene:true,chain:false,tune:null,tuning:false};
function drillPortrait(foe,stage){
  const c=document.createElement("canvas");c.width=c.height=96;
  const g=c.getContext("2d");
  if(foe.id==="stage"){g.imageSmoothingEnabled=false;g.drawImage(marchArt.badge(stage),0,0,96,96);return c}
  if(foe.crypt!=null){
    const image=crypt.portrait(foe.crypt),paint=()=>drillFace(g,image,0,0,image.naturalWidth,image.naturalHeight);
    if(image?.naturalWidth)paint();else image?.addEventListener("load",paint,{once:true});
    return c;
  }
  if(foe.id==="oni")return onigiri.portrait();
  const type=enemyTypes[foe.id==="mid"?24:operations[stage][1]],art=enemyArt[type.sprite];
  if(!art)return c;
  const [x,y,w,h]=type.skill==="polar"?[0,0,591,1086]:art.crop||[0,0,art.image.width,art.image.height];
  drillFace(g,art.image,x,y,w,h);
  return c;
}
// Trim empty margins so every face fills its tile.
function drillFace(g,image,x,y,w,h){
  const probe=document.createElement("canvas"),n=128;probe.width=probe.height=n;
  const pen=probe.getContext("2d",{willReadFrequently:true});
  pen.drawImage(image,x,y,w,h,0,0,n,n);
  const data=pen.getImageData(0,0,n,n).data;
  let left=n,top=n,right=0,bottom=0;
  for(let v=0;v<n;v++)for(let u=0;u<n;u++)if(data[4*(v*n+u)+3]>60){left=Math.min(left,u);right=Math.max(right,u+1);top=Math.min(top,v);bottom=Math.max(bottom,v+1)}
  if(right<=left)return;
  const sx=x+left*w/n,sy=y+top*h/n,sw=(right-left)*w/n,sh=(bottom-top)*h/n,k=92/Math.max(sw,sh);
  g.imageSmoothingQuality="high";
  g.drawImage(image,sx,sy,sw,sh,48-sw*k/2,94-sh*k,sw*k,sh*k);
}
function drillChoice(host,list,current,pick){
  host.replaceChildren(...list.map(([value,text,title])=>{
    const b=button(text,"tool",()=>pick(value));
    if(title)b.title=title;
    b.setAttribute("aria-pressed",String(value===current));return b;
  }));
  host.hidden=list.length<2;
}
function showDrill(){
  const pick=drillPick;
  if(!researchWeapons.includes(pick.weapon))pick.weapon=researchWeapons.includes(labWeapon.value)?labWeapon.value:"sword";
  const set=change=>{Object.assign(pick,change);showDrill()};
  const stages=ui["drill-stages"];
  if(!stages.children.length||stages.dataset.art!==String(!!enemyArt.sovereign)){
    stages.dataset.art=String(!!enemyArt.sovereign);
    stages.replaceChildren(...[...operations,["第十七炉",onigiri.index]].map(([name,id],i)=>{
      const b=button("","",()=>set(drill.spot(i,drillPick.side))),n=document.createElement("b"),label=document.createElement("span");
      n.textContent=i+1;label.textContent=name;b.title="第"+(i+1)+"面　"+name+"　"+enemyTypes[id].name;
      b.append(n,drillPortrait({id:i===16?"oni":"boss"},i),label);return b;
    }));
  }
  const foes=drill.foes(pick.stage),foe=drill.find(pick.stage,pick.foe),under=foe.crypt!=null,last=foe===drill.oni||foe===drill.road,whole=foe===drill.opening||foe===drill.road,tile=last?16:pick.stage;
  [...stages.children].forEach((b,i)=>b.setAttribute("aria-pressed",String(i===tile)));
  pick.foe=foe.id;
  drillChoice(ui["drill-sides"],[["stage","面を最初から"],["boss","ボスだけ"],["crypt","地下ボス"]],pick.side,side=>set(side==="crypt"?{side,foe:"crypt"+vault.guardian(pick.stage),phase:""}:drill.spot(tile,side)));
  const wardens=ui["drill-wardens"];
  if(under&&!wardens.children.length)wardens.replaceChildren(...drill.wardens.map(w=>{
    const b=button("","",()=>set({foe:w.id,stage:drill.nearest(w,drillPick.stage),phase:""})),label=document.createElement("span");
    label.textContent=w.short;b.title=w.name;b.append(drillPortrait(w),label);return b;
  }));
  [...wardens.children].forEach((b,i)=>b.setAttribute("aria-pressed",String(drill.wardens[i]===foe)));
  stages.hidden=under;
  const several=!last&&!whole&&foes.length>1;
  ui["drill-foes"].hidden=under||!several;
  ui["drill-about"].hidden=under||several;
  ui["drill-about"].textContent=foe===drill.opening?"3つの区間を進み、最後に「"+foes.at(-1).name+"」と戦います。":foe===drill.road?"田んぼ、米倉、釜場の3区間を進み、最後に「"+drill.oni.name+"」と戦います。":foe.name;
  wardens.hidden=ui["drill-depth"].hidden=!under;
  if(under){
    ui["drill-floors"].replaceChildren(...operations.map(([name],i)=>{
      const b=button(String(i+1),foe.stages.includes(i)?"found":"",()=>set({stage:i}));
      b.title=name;b.setAttribute("aria-label","第"+(i+1)+"面　"+name);b.setAttribute("aria-pressed",String(i===pick.stage));return b;
    }));
  }
  ui["drill-kit"].textContent="第"+(tile+1)+"面に着く頃の装備";
  ui["drill-stage"].textContent=under?foe.name:"第"+(tile+1)+"面　"+(last?"第十七炉":operations[pick.stage][0]);
  ui["drill-foes"].replaceChildren(...foes.map(f=>{
    const b=button("","tool",()=>set({foe:f.id,phase:""})),tag=document.createElement("small"),name=document.createElement("span");
    tag.textContent=f.tag;name.textContent=f.name;b.append(tag,name);
    b.setAttribute("aria-pressed",String(f.id===foe.id));return b;
  }));
  const phases=[["","最初から"],...drill.phases(pick.stage,foe)];
  if(!phases.some(([v])=>v===pick.phase))pick.phase="";
  drillChoice(ui["drill-phases"],phases,pick.phase,phase=>set({phase}));
  ui["drill-options"].replaceChildren(...[["god","無敵"],...(under?foe.crypt<3?[["chain","続けて連戦"]]:[]:[["scene","登場演出"]])].map(([key,text])=>{
    const b=button(text+" "+(pick[key]?"ON":"OFF"),"tool switch",()=>set({[key]:!pick[key]}));
    b.setAttribute("aria-pressed",String(pick[key]));return b;
  }));
  drillChoice(ui["drill-styles"],drill.styles.map((s,i)=>[i,s.name,s.note]),pick.style,style=>set({style}));
  ui["drill-arms"].replaceChildren(...researchWeapons.map(id=>{
    const b=button("","",()=>set({weapon:id}));
    b.title=starterLabels[id];b.setAttribute("aria-label",starterLabels[id]);b.setAttribute("aria-pressed",String(id===pick.weapon));
    b.append(skillIcon(0,"attack",id));return b;
  }));
  drillSummary(foe);
  const tuning=pick.tuning&&!!pick.tune;
  ui["drill-main"].hidden=tuning;ui["drill-tune"].hidden=!tuning;
  if(tuning)drillTune();
  ui["drill-start"].textContent=whole?"第"+(tile+1)+"面を始める":"このボスと戦う";
}
const drillPair=(i,weapon)=>i?skillPairs[i]:starterPairs[weapon]||(weapon==="sword"?swordPair:skillPairs[0]);
// Hand tuning takes over the whole page, so only one job is on screen at a time.
function drillTune(){
  const {weapon,tune}=drillPick;
  const change=(levels,forged=tune.forged)=>{
    const spot=document.activeElement?.dataset.spot;
    drillPick.tune={levels,forged};drillTune();
    ui["drill-pairs"].querySelector('[data-spot="'+spot+'"]')?.focus({preventScroll:true});
  };
  const put=(i,pair)=>change(tune.levels.map((old,k)=>k===i?pair:old));
  const all=n=>change(tune.levels.map((_,i)=>[Math.max(n,i?0:1),n]),n===5);
  ui["drill-tune-all"].replaceChildren(button("全部最大","tool",()=>all(5)),button("全部なし","tool",()=>all(0)),
    button("おまかせに戻す","tool",()=>{drillPick.tune=null;drillPick.tuning=false;showDrill()}));
  ui["drill-pairs"].replaceChildren(...tune.levels.map((levels,i)=>{
    const pair=drillPair(i,weapon),card=document.createElement("div"),done=i?levels[0]===5&&levels[1]===5:tune.forged;
    card.className=done?"done":levels[0]||levels[1]?"owned":"";
    ["attack","support"].forEach((kind,k)=>{
      const line=document.createElement("div"),name=document.createElement("span"),value=document.createElement("b"),low=i||k?0:1;
      line.title=pair[kind+"Effect"];name.textContent=pair[kind];value.textContent=levels[k];
      const step=(text,by,label)=>{
        const next=levels[k]+by,b=button(text,"tool",()=>put(i,levels.map((n,j)=>j===k?next:n)));
        b.dataset.spot=i+kind+by;b.setAttribute("aria-label",pair[kind]+"を"+label);b.disabled=next<low||next>5;return b;
      };
      line.append(skillIcon(i,kind,weapon),name,step("−",-1,"下げる"),value,step("＋",1,"上げる"));card.append(line);
    });
    const name=i?pair.evolution:blueprints[weapon][0];
    const top=i?button(done?"★ "+name:"最大にして進化","tool",()=>put(i,done?[0,0]:[5,5])):
      button((done?"★ ":"")+name+(done?"":"に進化"),"tool",()=>change(tune.levels,!tune.forged));
    top.dataset.spot=i+"top";top.title=done?"もう一度押すと外す":name;top.setAttribute("aria-pressed",String(done));
    card.append(top);return card;
  }));
}
function openTune(){
  const {stage,foe,weapon,style,variant}=drillPick,from=foe==="stage"?stage-1:stage;
  if(!drillPick.tune){
    const state=drill.build(from,weapon,style,variant);
    drillPick.tune={levels:skillPairs.map((_,i)=>state?[state.hero.skills[i].attack,state.hero.skills[i].support]:[i?0:1,0]),forged:!!state?.bag.forged.includes(weapon)};
  }
  drillPick.tuning=true;showDrill();ui.lab.querySelector(".lab-body").scrollTop=0;
}
ui["drill-tune-back"].onclick=()=>{drillPick.tuning=false;showDrill()};
function drillSummary(foe){
  const host=ui["drill-build"],{stage,weapon,style,variant,tune}=drillPick;
  const state=drill.build(foe.id==="stage"?stage-1:stage,weapon,style,variant,tune);
  const el=(tag,text,cls)=>{const a=document.createElement(tag);if(text!=null)a.textContent=text;if(cls)a.className=cls;return a};
  if(!state){host.replaceChildren(el("p","最初の面なので、"+starterLabels[weapon]+"だけを持って始めます。"),button("スキルを自分で調整","tool",openTune));return}
  const {hero,bag}=state,skills=el("div",null,"drill-skills"),gear=el("div",null,"drill-gear");
  hero.skills.map((s,i)=>({s,i})).filter(({s})=>s.attack||s.support).sort((a,b)=>b.s.attack+b.s.support-a.s.attack-a.s.support).forEach(({s,i})=>{
    const forged=i===0&&bag.forged.includes(weapon),done=s.evolved||forged;
    const pair=drillPair(i,weapon);
    const cell=el("span",null,done?"done":"");
    cell.title=done?(i?pair.evolution:blueprints[weapon][0]):pair.attack+" "+s.attack+"/5　"+pair.support+" "+s.support+"/5";
    cell.append(skillIcon(i,done?"evolution":s.attack?"attack":"support",weapon),done?"進化":s.attack+"・"+s.support);
    skills.append(cell);
  });
  bag.slots.forEach(id=>{
    if(id==null)return;
    const cell=el("span");cell.title=relics[id][1]+"　"+relics[id][2];
    cell.append(marchArt.relic(id),relics[id][0]);gear.append(cell);
  });
  host.replaceChildren(el("p","Lv."+hero.level+"　HP "+hero.maxHp+"　"+(tune?"スキルは自分で調整したもの":drill.styles[style].note)),skills,
    button(tune?"スキルの調整を続ける":"スキルを自分で調整","tool",openTune),gear,
    button(tune?"別の装備にする":"別のスキルと装備にする","tool",()=>{drillPick.variant++;showDrill()}));
}
ui["drill-start"].onclick=()=>drill.start({...drillPick,tuning:false});
