"use strict";
// BOSS RUSH EX: every EX boss in a row, split by three gates. A run sets both run.rush and run.ex; run.rushEx tells it apart.
// Opens once stage 17 and EX MODE have both been cleared, or by hand from the practice menu.
const rushEx=(()=>{
  const limit=-2,name="BOSS RUSH EX";
  const gates=[["第一の門",[7,11,13,16]],["第二の門",[15,19,12,18]],["最後の門",[22,23,17]]];
  const list=gates.flatMap(g=>g[1]),firsts=gates.map((g,i)=>gates.slice(0,i).reduce((n,q)=>n+q[1].length,0));
  const gateOf=round=>firsts.findLastIndex(n=>n<=round);
  const draft=5,startLevel=30,levelStep=4,rest=.4,aid=.5;
  // Health against EX MODE. The last gate is far tougher there, where twenty minutes of growth come first.
  const tough={16:.75,15:.85,22:.6,23:.35,17:.85};
  const keys={open:"soviet-seal-ex-v1",clear:"soviet-ex-clear-v1",best:"soviet-rush-ex-v1"};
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
    run.chests=[];run.draft=draft;p.level=startLevel;p.goal=xpGoal(p.level);
    rushSkill(0);
  }
  const boss=id=>id===18?"三竜融合 EX":(id===17?"真・":"")+enemyTypes[id].name+([7,11,12,13,15,16,18,19].includes(id)?" EX":"");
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
    for(const k of ["regalia","trine","polarMusic","severed","polarDelay","polarStop"])delete run[k];
    Object.assign(p,{poison:0,frost:0,paralyzed:0,frozen:0,bound:0,infected:0,fusionBleed:0,venom:false});
    run.regained=false;
    // A gate is the only bench on the way: full health, and one spent continue comes back.
    if(firsts.includes(run.round+1)){
      p.hp=p.maxHp;
      if(run.retries){run.retries--;run.regained=true}
    }else p.hp=Math.min(p.maxHp,p.hp+p.maxHp*rest);
    syncMusic();offer();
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
  return {limit,name,list,draft,boss,prepare,offer,choose,won,title,review,force,exCleared,steps,record,line,health:id=>tough[id]??1,get open(){return open}};
})();
