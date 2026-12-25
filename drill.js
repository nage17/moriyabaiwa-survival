"use strict";
// Boss rehearsal (0517). Builds the hero a player would bring to each stage,
// then opens the boss at once. Everything here is practice: nothing is saved.
const drill=(()=>{
  // On arrival at each boss, averaged over automated runs of the whole expedition.
  const levels=[13,21,27,33,39,44,48,53,58,62,67,72,75,79,83,88];
  const income=[5200,16000,28000,43800,63000,84000,116000,151000,194000,228000,266000,310000,378000,444000,518000,626000];
  const kills=[135,314,534,803,1126,1465,1861,2299,2826,3324,3880,4503,5277,6036,6866,7941];
  // How thoroughly the expedition was played. "dig": every n-th vault was cleared.
  const styles=[
    {name:"控えめ",note:"寄り道なし。経験値とRPも少なめ",level:.92,rp:.75,dig:0,stars:1},
    {name:"標準",note:"地下を2面に1回攻略。平均的な育ち方",level:1,rp:1,dig:2,stars:2},
    {name:"強め",note:"地下をすべて攻略。経験値もRPも多め",level:1.12,rp:1.15,dig:1,stars:3}
  ];
  const studyOrder=[0,4,8,1,5,9,2,6,10,3,7,11,12,13,14,15,16,17,18,19,20,21];
  function dice(seed){
    let s=seed%2147483646+1;
    return n=>{s=s*16807%2147483647;return n?s%n:s/2147483647};
  }
  // Same offers as a level-up: finish the current pair, one new attack, one at random.
  function train(level,roll){
    const skills=skillPairs.map((_,i)=>({attack:i?0:1,support:0,evolved:false}));
    let last=0;
    for(let n=1;n<level;n++){
      const pool=[];
      skills.forEach((s,index)=>{for(const kind of ["attack","support"])if(s[kind]<5)pool.push({index,kind})});
      if(!pool.length)break;
      const finishing=pool.find(o=>o.index&&skills[o.index][o.kind]===4&&skills[o.index][o.kind==="attack"?"support":"attack"]===5);
      const pair=skills[last],next=pair.attack>pair.support?"support":"attack";
      const follow=finishing||pool.find(o=>o.index===last&&o.kind===next)||pool.find(o=>o.index===last);
      const started=pool.filter(o=>skills[o.index].attack),fresh=pool.filter(o=>o.kind==="attack"&&!skills[o.index].attack);
      const owned=skills.filter(s=>s.attack).length;
      let pick=follow;
      if(!pick||!finishing&&roll()<.3){
        const pickNew=fresh.length&&owned<4+n/7&&roll()<.7;
        const list=pickNew?fresh:started.length?started:pool;
        pick=list[roll(list.length)];
      }
      const s=skills[pick.index];
      s[pick.kind]++;last=pick.index;
      s.evolved=pick.index>0&&s.attack===5&&s.support===5;
    }
    return {skills,last};
  }
  // Skills chosen by hand; a pair evolves at 5 and 5, the main weapon only by forging.
  function tuned(tune){
    const skills=tune.levels.map(([attack,support],i)=>({attack,support,evolved:i>0&&attack===5&&support===5}));
    return {skills,last:0};
  }
  function makeHero(weapon,level,roll,tune){
    const {skills,last}=tune?tuned(tune):train(level,roll),at=id=>skills[skillPairs.findIndex(a=>a.id===id)];
    const maxHp=100+20*skills[3].support+100*at("beam").support;
    return {weapon,skills,orders:structuredClone(validOrders(orders)),research:{points:0,trees:{}},maxHp,hp:maxHp,level,goal:xpGoal(level),xp:0,
      power:20+7*(skills[0].attack-1),rate:.71*(["bow","sword","crystal"].includes(weapon)?.85**skills[0].support:1),
      speed:182*1.15**skills[2].support+12*at("coal").support,magnet:79+45*skills[1].support,aura:skills[1].attack,lastPair:last};
  }
  const worth={boss:5,power:5,crit:4,strike:3,near:3,far:3,shield:3,elite:2,guard:2,dash:2,stride:2,opener:2,finish:2,riposte:2,crisis:2};
  function pack(stage,weapon,style,roll){
    const plain=relics.map((_,id)=>id).filter(id=>!regalia.siteIds.includes(id)&&!regalia.curse(id));
    const others=researchWeapons.filter(id=>id!==weapon);
    const bag={arms:[weapon],owned:[],slots:gearSlots.map(()=>null),mods:{},sites:Array(16).fill(0),stock:[0,0,0,0],forged:[],extras:caches.map(()=>0)};
    const draw=list=>list.splice(roll(list.length),1)[0];
    for(let n=0;n<2*(stage+1);n++){
      bag.stock[0]++;bag.extras[roll(caches.length)]++;
      const open=plain.filter(id=>!bag.owned.some(k=>gearSlot(k)===gearSlot(id)));
      if(open.length){const id=open[roll(open.length)];plain.splice(plain.indexOf(id),1);bag.owned.push(id)}
      else{
        const k=roll(4);
        if(k<2&&plain.length)bag.owned.push(draw(plain));
        else if(k===2&&others.length)bag.arms.push(draw(others));
      }
    }
    let digs=0;
    if(style.dig)for(let i=0;i<=stage;i+=style.dig){
      digs++;bag.sites[i]=3;for(let k=1;k<4;k++)bag.stock[k]++;
      if(!bag.owned.includes(regalia.siteIds[i]))bag.owned.push(regalia.siteIds[i]);
    }
    for(const id of bag.owned){
      const s=gearSlot(id),old=bag.slots[s],value=k=>k==null?-1:regalia.curse(k)?0:worth[relics[k][3]]||1;
      if(value(id)>value(old))bag.slots[s]=id;
    }
    const recipe=[4,...blueprints[weapon][1]];
    if(recipe.every((n,j)=>n<=bag.stock[j])){recipe.forEach((n,j)=>bag.stock[j]-=n);bag.forged.push(weapon)}
    return {bag,digs};
  }
  // Spend like a player does: the weapon first, then the worn gear and its laboratories.
  function invest(hero,bag,total){
    const data=hero.research;
    let purse=total*.25;
    for(const id of [hero.weapon,...bag.slots])if(id!=null)bag.mods[id]=[0,0];
    for(let step=0;step<3;step++)for(let j=0;j<2;j++)for(const id of Object.keys(bag.mods)){
      const cost=[400,900,1800][step];
      if(purse>=cost){purse-=cost;bag.mods[id][j]++}
    }
    data.points=Math.round(total*.45+purse);
    for(let busy=true;busy;)busy=studyOrder.some(n=>study(hero,hero.weapon,n));
    let left=data.points+Math.round(total*.3);
    const worn=bag.slots.map((id,s)=>id==null?-1:s).filter(s=>s>=0);
    worn.forEach((s,k)=>{left-=institute.fund(bag,s,left/(worn.length-k))});
    data.points=Math.max(0,Math.round(left));
  }
  function build(stage,weapon,kind=1,variant=0,tune=null){
    if(stage<0&&!tune)return null;
    const style=styles[kind],rank=1+Math.floor(stage/3);
    const roll=dice(7919*(variant+1)+97*researchWeapons.indexOf(weapon));
    roll();
    const {bag,digs}=pack(stage,weapon,style,dice(104729*(variant+1)+31*researchWeapons.indexOf(weapon)));
    const hero=makeHero(weapon,stage<0?1:Math.round(levels[stage]*style.level),roll,tune);
    if(tune){
      bag.forged=bag.forged.filter(id=>id!==weapon);
      if(tune.forged)bag.forged.push(weapon);
    }
    // One vault pays 1,000 RP plus 250 per chapter, three times, and the full-lives bonus.
    invest(hero,bag,Math.round((income[stage]||0)*style.rp+digs*(3*(750+250*rank)+1500)));
    return {i:stage,leg:2,hero,bag,stars:style.stars,spawned:0,lives:2,total:kills[stage]||0};
  }

  // Opponents available on a stage, in the order they are met.
  function foes(stage){
    const list=[{id:"boss",tag:"面のボス",name:enemyTypes[operations[stage][1]].name}];
    if(stage===8)list.unshift({id:"mid",tag:"中ボス",name:enemyTypes[24].name});
    return list;
  }
  // The whole stage from its first section, and the seventeenth stage, which has a road of its own.
  const opening={id:"stage",name:"面を最初から"};
  const road={id:"road",name:"面を最初から"};
  const oni={id:"oni",tag:"第17面",name:enemyTypes[onigiri.index].name};
  const find=(stage,id)=>[...foes(stage),opening,road,oni,...wardens].find(f=>f.id===id)||foes(stage)[0];
  // Tiles count 17 stages; the last one shares the sixteenth stage's build.
  const spot=(tile,side)=>tile===16?{stage:15,foe:side==="stage"?"road":"oni",phase:"",side}:{stage:tile,foe:side==="stage"?"stage":"boss",phase:"",side};
  // Underground bosses in the order a run meets them, with the stages where each really appears.
  const wardens=[[0,"モズクイズミ"],[1,"共産色の巨人"],[5,"よぴっぴ"],[4,"布施神"],[2,"暗黒魔術師"],[3,"破壊神"]].map(([id,short])=>({
    id:"crypt"+id,crypt:id,short,name:crypt.names[id],
    stages:operations.map((_,i)=>i).filter(i=>id<2||id===5?vault.guardian(i)===id:id===4?i>=7:i===15)
  }));
  const nearest=(warden,stage)=>warden.stages.reduce((a,b)=>Math.abs(b-stage)<Math.abs(a-stage)?b:a);
  function phases(stage,foe){
    if(foe.id==="stage"||foe.id==="road")return [];
    if(foe.crypt!=null)return [["half","残りHP50%"]];
    if(foe.id==="oni")return [["70","湯気"],["35","具"],["12","最後のひと口"]].map(([v,name])=>[v,name+"（HP"+v+"%）"]);
    const type=enemyTypes[foe.id==="mid"?24:operations[stage][1]];
    return phaseChoices(type).map(([value,name])=>[String(value),name+"（HP"+(value==="merge"?100:value==="rage"?40:value==="angel"?100:value==="end"?30:value)+"%）"]);
  }
  let latest=null;
  function start(config){
    if(!config.demo)latest=config;
    if(ui.lab.open)ui.lab.close();
    const {stage,weapon}=config,phase=config.demo==="merge"?"":config.phase,foe=find(stage,config.foe);
    const whole=foe.id==="stage";
    const state=build(whole?stage-1:stage,weapon,config.style,config.variant,config.tune);
    if(whole&&state)Object.assign(state,{i:stage,leg:0,stars:0});
    if(foe.id==="road")state.leg=0;
    if(foe.crypt!=null)state.bag.sites[stage]=2;
    if(foe.id==="mid"){state.leg=1;state.stars=Math.min(1,state.stars)}
    const trial=foe.crypt==null?null:{id:foe.crypt,hot:phase==="half",chain:!!config.chain&&(foe.crypt<3||foe.crypt===5)};
    launchOperation(stage,weapon,true,state,trial,{...config,foe:foe.id,name:foe.name,since:0});
    const o=run.op,p=run.player;
    if(!whole)run.kills=kills[stage]-(kills[stage-1]||0);
    // The last seal's star is already counted in the build.
    if(!whole&&foe.id!=="mid")o.starred=true;
    if(trial)vault.practice(o,p);
    else if(foe.id==="road")paddy.begin(o,p);
    else if(foe.id==="oni"){onigiri.enter(o,p);applyPhase(phase,0);announce("第17面　"+foe.name,3)}
    else if(whole)announce(operations[stage][0]+"　ボスまで進め",3);
    else if(foe.id==="mid"){
      Object.assign(o.sentry,{x:p.x,y:p.y-190});
      applyPhase(phase,0);
    }else{
      const site=o.site;
      o.site=null;o.sentry.hp=0;o.open=true;run.enemies=[];Object.assign(p,{x:o.beacon.x,y:o.beacon.y});
      spawnWave(p,.01);
      o.site=site;
      applyPhase(phase,0);
    }
    if(!config.scene)for(const key of ["morph","labIntro","duelIntro"])if(run[key]>0)run[key]=.001;
    if(config.demo){
      o.drill.reel={t:0,still:0,calm:0,strike:.9};
      const ready={mince:"end",fusion:"rage",onigiri:"12"}[run.enemies.at(-1)?.type.skill];
      if(config.demo==="clear"&&ready&&foe.crypt==null)applyPhase(ready,0);
    }
    o.drill.since=run.t;o.drill.hurt=o.bag.log.hurt;
    updateSkillBar();updateHud();
  }
  // Shared with the free practice screen: jump to a later form of whatever has just appeared.
  function applyPhase(phase,first){
    if(!phase)return;
    const e=run.guard||run.enemies.at(-1);
    if(phase==="angel"||phase==="end"){
      ascend(e);
      if(phase==="end")run.enemies[0].hp=Math.floor(run.enemies[0].maxHp*.3);
      return;
    }
    if(run.guard){
      run.morph=0;run.labIntro=0;
      for(const w of run.enemies)w.hp=0;
      resolveFusionGuard();first=0;
    }
    if(phase==="merge"||phase==="rage"){run.enemies=[];run.wyrms.merge=3.6;mergeWyrms(0)}
    const fraction=phase==="merge"?1:phase==="rage"?.4:Number(phase)/100;
    for(const unit of run.enemies.slice(first))unit.hp=unit.maxHp*fraction;
  }
  // A screening watches one moment, then returns to its list. True stops the current frame.
  function direct(dt){
    const o=run.op,{demo,reel:show}=o.drill,boss=o.depth?.boss,w=run.wyrms;
    if(show.over)return true;
    const scene=run.ascent||run.morph||run.intercept||run.fall||run.release||w?.merge!=null||run.exam?.question||run.labIntro>0||run.duelIntro>0||
      onigiri.busy||o.depth?.transition>0||boss?.fuse>0;
    const spoken=run.noticeTime>0||run.cue&&run.t-run.cue.start<2.2;
    show.t+=dt;show.still=scene?0:show.still+dt;show.calm=scene||spoken?0:show.calm+dt;
    const killing=!show.won&&(demo==="clear"||demo==="summon"&&boss?.idCrypt===2||demo==="merge"&&w&&!w.fused);
    if(run.exam?.question)Object.assign(run.player,{x:run.exam.x+87,y:run.exam.y});
    if(killing&&!scene&&(show.strike-=dt)<=0){
      show.strike=.6;show.striking=true;
      for(const e of run.enemies.slice())if(e.hp>0&&(e.type.boss||e.warden)){
        if(e.idCrypt===4)Object.assign(e,{fuse:0,last:true,linked:[]});
        e.hp=1;hitEnemy(e,1e6);
        if(e.on)e.hp=0;
      }
      show.striking=false;
    }
    // Bosses keep naming their attacks, so a quiet moment is not always coming.
    if(!killing&&show.t>2.4&&(show.calm>.9||show.still>5)||show.t>60){show.over=true;setTimeout(()=>{if(run?.op===o)reel.back()});return true}
    return false;
  }
  function choose(){Object.assign(drillPick,latest);intro();secretLab()}
  function actions(o){
    const list=[button("やり直す","tool",()=>start(latest)),button("選び直す","tool",choose)];
    const god=button("","tool",()=>{o.drill.god=latest.god=!o.drill.god;label()});
    const label=()=>{god.textContent="無敵 "+(o.drill.god?"ON":"OFF");god.setAttribute("aria-pressed",String(!!o.drill.god))};
    label();
    return [...list,god];
  }
  function result(win){
    if(run.op.drill.demo){
      // Let the last blow play out before the list comes back.
      const show=run.op.drill.reel;if(!show.won){show.won=true;show.t=show.still=show.calm=0}
      return;
    }
    const o=run.op,d=o.drill,p=run.player,whole=["stage","road"].includes(d.foe),tile=["oni","road"].includes(d.foe)?16:o.i,time=run.t-d.since;
    const boss=o.depth?.boss||run.enemies.find(e=>e.type.boss&&e.hp>0);
    const left=win||!boss?"":"　ボスの残りHP "+Math.ceil(100*Math.max(0,boss.hp)/boss.maxHp)+"%";
    const title=o.trial?.chain?boss.type.name:whole?o.name+(win?"":boss?"　"+boss.type.name:"　区間 "+(o.leg+1)+"/3"):d.name;
    modal("result","第"+(tile+1)+"面　"+(o.trial?"地下ボス練習":"練習"),win?whole?"突破":"討伐完了":"戦闘不能",title+left+"\n時間 "+time.toFixed(1)+"秒　受けたダメージ "+Math.round(o.bag.log.hurt-(d.hurt||0)).toLocaleString("ja-JP")+
      "\n"+starterLabels[p.weapon]+"　Lv."+p.level+"　装備「"+styles[d.style].name+"」"+(d.god?"　無敵":""));
    const again=button("もう一度","primary",()=>start(latest));
    ui.actions.append(again);
    const next=o.trial&&wardens[wardens.findIndex(w=>w.crypt===o.trial.id)+1];
    if(next)ui.actions.append(button("次の地下ボスへ","tool",()=>start({...latest,stage:nearest(next,o.i),foe:next.id,phase:""})));
    if(!o.trial&&tile<16)ui.actions.append(button(latest.side==="stage"?"次の面へ":"次の面のボスへ","tool",()=>start({...latest,...spot(tile+1,latest.side)})));
    ui.actions.append(button("選び直す","tool",choose),button("タイトルへ","tool",intro));
    sample(win?"win":"fail",.2);focusFirst(again);
  }
  return {styles,build,foes,find,spot,opening,road,oni,wardens,nearest,phases,start,direct,applyPhase,actions,result,get latest(){return latest}};
})();
