"use strict";
// BOSS RUSH EX: the EX bosses, the wardens of the underground and the onigiri, split by four gates. A run sets both run.rush and run.ex; run.rushEx tells it apart.
// Opens once stage 17 and EX MODE have both been cleared, or by hand from the practice menu.
const rushEx=(()=>{
  const limit=-2,name="BOSS RUSH EX";
  // From 100 on: the wardens of crypt.js, by their number there.
  const gates=[["第一の門",[100,7,101,13,11]],["第二の門",[105,16,15,19,12]],["第三の門",[104,18,102,103]],["最後の門",[22,23,17,25]]];
  const list=gates.flatMap(g=>g[1]),firsts=gates.map((g,i)=>gates.slice(0,i).reduce((n,q)=>n+q[1].length,0));
  const gateOf=round=>firsts.findLastIndex(n=>n<=round);
  const draft=5,startLevel=30,levelStep=3,rest=.4,aid=.5;
  // Health against EX MODE. The last gate is far tougher there, where twenty minutes of growth come first.
  const tough={16:.75,15:.85,22:.6,23:.35,17:.85};
  // The wardens have a fixed health, and fight with what they know on this floor of the expedition.
  const wardens={100:[90000,6],101:[260000,11],105:[420000,14],104:[900000,15],102:[1200000,15],103:[1500000,15]};
  const onigiriHp=2400000;
  const keys={open:"soviet-seal-ex-v1",clear:"soviet-ex-clear-v1",best:"soviet-rush-ex-v2"};
  const get=k=>{try{return localStorage.getItem(keys[k])}catch{return null}},put=(k,v)=>{try{localStorage.setItem(keys[k],v);return true}catch{return false}};
  let open=get("open")==="1",exDone=get("clear")==="1";
  const steps=()=>[["第17面のボスを倒す",saga.won],["EX MODEをクリア",exDone]];

  // ---- Unlocking ---------------------------------------------------------
  function exCleared(){exDone=true;put("clear","1");if(get("open")==="0")put("open","")}
  // On the title screen. "0" means the practice menu closed it again on purpose.
  function review(){
    if(open||get("open")==="0"||!steps().every(s=>s[1])||protocolPlaying)return;
    open=true;put("open","1");refreshProtocol();playProtocol(true,true);
  }
  function force(on){open=on;return put("open",on?"1":"0")}

  // ---- A run -------------------------------------------------------------
  function prepare(){
    const p=run.player;
    run.chests=[];run.draft=draft;run.deck=2;p.level=startLevel;p.goal=xpGoal(p.level);
    rushSkill(0);
  }
  const boss=id=>id>=100?crypt.names[id-100]:id===18?"三竜融合 EX":(id===17?"真・":"")+enemyTypes[id].name+([7,11,12,13,15,16,18,19].includes(id)?" EX":"");
  // One choice of three evolutions. Between fights the fourth card trades the evolution for health.
  function offer(){
    const p=run.player,first=run.draft>0,next=first?run.round:run.round+1;
    if(first)modal("upgrade",name+"  /  出撃準備 "+(draft-run.draft+1)+"/"+draft,"最初の進化スキルを選択","初戦　"+boss(list[0]));
    else{
      const gate=firsts.includes(next);
      modal("upgrade",name+"  /  "+(run.round+1)+" CLEAR",gate?gates[gateOf(next)][0]+"が開いた":"進化か、手当か",
        (gate?"HP全回復・コンティニュー"+(run.regained?"が1回戻った":"は満タン"):"HP"+rest*100+"%回復")+"　次戦　"+boss(list[next]));
    }
    const pool=p.skills.flatMap((s,i)=>s.evolved?[]:[i]);
    run.offer=[];
    for(let i=0;i<3&&pool.length;i++){
      const index=pool.splice(Math.floor(Math.random()*pool.length),1)[0],pair=skillPair(index,p);
      card({index},pair.evolution,(pair.support?pair.attack+" ＋ "+pair.support:pair.attack)+"　"+pair.effect+resonanceHint(index,p,true),skillIcon(index,"evolution"));
    }
    if(!first&&p.hp<p.maxHp)card({aid:true},"応急手当","進化のかわりに、HPを"+aid*100+"%回復");
    focusFirst(ui.choices.firstElementChild);
  }
  function card(pick,title,note,icon){
    const i=run.offer.push(pick)-1,b=button("",icon?"choice has-icon":"choice aid",()=>chooseUpgrade(i));
    const label=document.createElement("span"),desc=document.createElement("small");
    label.textContent=(i+1)+"　"+title;desc.textContent=note;label.append(desc);
    if(icon)b.append(icon);
    b.append(label);ui.choices.append(b);
  }
  function choose(pick){
    const p=run.player;
    if(pick.aid)p.hp=Math.min(p.maxHp,p.hp+p.maxHp*aid);
    else{rushSkill(pick.index);p.lastPair=pick.index}
    if(run.draft>0){
      run.draft--;p.hp=p.maxHp;
      if(run.draft)return offer();
    }else run.round++;
    setMode("playing");rushSpawn();updateHud();
  }
  // The field is swept, so nothing of the last boss reaches the next one.
  function won(){
    const p=run.player;
    p.level+=levelStep;p.goal=xpGoal(p.level);
    bossArts.clear();
    for(const k of ["rift","labRuins","regalia","trine","polarMusic","severed","polarDelay","polarStop"])delete run[k];
    Object.assign(p,{poison:0,frost:0,paralyzed:0,frozen:0,bound:0,infected:0,fusionBleed:0,venom:false});
    run.regained=false;
    // A gate is the only bench on the way: full health, and one spent continue comes back.
    if(firsts.includes(run.round+1)){
      p.hp=p.maxHp;
      if(run.retries){run.retries--;run.regained=true}
    }else p.hp=Math.min(p.maxHp,p.hp+p.maxHp*rest);
    syncMusic();offer();
  }
  // ---- Guests from the expedition ---------------------------------------
  function summon(id){
    run.ex=id<100&&id!==onigiri.index;run.finale=false;
    if(id<100)return spawnEnemy(id,230);
    const [hp,floor]=wardens[id],k=id-100,p=run.player;
    run.den={i:floor,leg:0,rank:6,stats:{},trial:{id:k},depth:{kind:4,time:0}};
    if(k<2||k===5)spawnEnemy(0,190,0);
    crypt.start(run.den,run.den.depth,k);
    Object.assign(run.den.depth.boss,{hp,maxHp:hp});
    Object.assign(p,{x:0,y:92});
    for(const dog of patrol(p))Object.assign(dog,{x:0,y:92});
  }
  // The chamber has walls. It closes with its warden.
  function tick(p,dt){
    if(p.hp<=0)return;
    const o=run.den,d=o.depth,X=930,Y=630;
    p.x=clamp(p.x,-X,X);p.y=clamp(p.y,-Y,Y);d.time+=dt;
    for(const e of run.enemies){e.x=clamp(e.x,-X+3,X-3);e.y=clamp(e.y,-Y+19,Y-20)}
    if(!crypt.tick(o,d,p,dt))return;
    delete run.den;run.threats=[];cryptFx.hush();bossCue(d.boss,"clear");syncMusic();
  }
  function calm(){for(const e of run.enemies)if(e.on)onigiri.calm(e)}
  function resume(){
    // Suspended before the wardens joined: the same boss, at its new place.
    if(run.deck!==2){run.round=Math.max(0,list.indexOf([7,11,13,16,15,19,12,18,22,23,17][run.round]));run.deck=2}
    if(run.den)crypt.load();
    if(run.enemies.some(e=>e.on))onigiri.loadTrack();
  }
  const title=round=>gates[gateOf(round)][0]+"　"+(round+1)+" / "+list.length;

  // ---- Records -----------------------------------------------------------
  function best(){try{return JSON.parse(get("best"))}catch{return null}}
  function record(cleared){
    const now={clear:!!cleared,round:run.round+1,time:Math.floor(run.t)},old=best();
    const score=v=>[+v.clear,v.round,-v.time],a=score(now),b=old&&score(old),at=b?a.findIndex((v,i)=>v!==b[i]):0;
    const fresh=!old||at>=0&&a[at]>b[at];
    if(fresh)put("best",JSON.stringify(now));
    return fresh;
  }
  const line=()=>{const v=best();return v?name+" "+(v.clear?"制覇 "+clock(v.time):"第"+v.round+"戦まで "+clock(v.time)):""};
  return {limit,name,list,gates,draft,onigiriHp,summon,tick,calm,resume,boss,prepare,offer,choose,won,title,review,force,exCleared,steps,record,line,health:id=>tough[id]??1,get open(){return open}};
})();
