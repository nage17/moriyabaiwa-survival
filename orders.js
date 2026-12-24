"use strict";
const doctrines=[
 ["自由作戦","補正なし。従来のバランスで出撃"],
 ["火力集中","直接攻撃＋25% ／ 移動速度−10%"],
 ["機動戦","移動速度＋20% ／ 直接攻撃−10%"],
 ["要塞防衛","雑魚からの被ダメージ−30% ／ 移動速度−8%"],
 ["決戦重視","直接攻撃　対ボス＋35% ／ 対雑魚−15%"]
];
// Names, base reach, width, power and period of each weapon's additional technique.
const schools={
 sword:[[],235,30,170,1.6],
 crystal:[[],430,16,110,1.25],
 axe:[[],260,42,260,2.3],
 bow:[[],570,14,115,1.3],
 scythe:[[],310,29,185,1.95],
 hammer:[[],210,55,290,2.5],
 spear:[[],395,23,165,1.65],
 fist:[[],158,38,125,1.05]
};
// Each row defines the base attack, its specialist upgrade and its cast parameters.
const weaponPaths={
 sword:[
 ["飛燕","射程補完","遠くまで貫く剣気","長剣身","射程がさらに伸びる",{reach:2.1,extend:1.45}],
 ["返し刃","背後防衛","正面と背後を斬り、再度斬り返す","残心","斬り返しを1回追加",{angles:[0,Math.PI],hits:2,more:1,power:.72}],
 ["紅蓮円舞","近接特化","体を軸に刃を一周させる","大旋風","回転半径＋40%",{area:"self",reach:.86,extend:1.4,power:1.48}],
 ["斬首","決着","ボス優先の居合。残りHP30%以下に威力2倍","断罪","処刑ラインを50%に拡大",{area:"lock",execute:.3,power:1.65}]],
 crystal:[
 ["氷晶盾","近接防衛","周囲を減速し雑魚弾を相殺判定","凍結障壁","減速を1秒から3秒に延長",{area:"self",reach:.42,slow:1,guard:true}],
 ["分光","多目標","近い敵3体へ個別に貫通光を放つ","七光","最大7体を狙う",{targets:3,extra:4}],
 ["連星","散開対策","近い敵から順に3体へ結晶を落とす","星団","落下を2回追加",{area:"lock",hop:true,hits:3,more:2,power:.57}],
 ["超新星","集中砲火","ボスに結晶を3連続で落とす","圧縮核","最後の一撃が2倍",{area:"lock",hits:3,finish:true,power:.66}]],
 axe:[
 ["大投擲","射程補完","遠投した斧が往復して2回攻撃","遠心力","往復の射程＋50%",{reach:1.9,extend:1.5,hits:2,power:.75}],
 ["山割り","正面特化","正面に幅広い3本の衝撃波","五重衝波","さらに外側へ2本",{angles:[0,-.42,.42],spread:.84,wide:1.4}],
 ["背水斧","包囲対策","周囲を一掃し雑魚を押し出す","排撃","押し出す距離が2倍",{area:"self",push:38,reach:.82}],
 ["鉄塊断ち","重撃","ボス優先。中心への直撃が強い","鋼鉄破砕","直撃倍率を1.5倍から2倍へ",{area:"lock",direct:true,power:1.5}]],
 bow:[
 ["退避射","近接防衛","近くの敵を押し返し雑魚弾を相殺判定","強弓","押し出す距離が2倍",{area:"self",reach:.3,push:45,guard:true}],
 ["追い矢","多目標","近い4体へ再照準して2連射","矢筒拡張","最大6体を狙う",{targets:4,extra:2,hits:2,power:.59}],
 ["矢の雨","集団制圧","密集地へ3回の範囲射撃","豪雨","着弾半径＋40%",{area:"crowd",hits:3,power:.58,blast:106,extend:1.4}],
 ["鷹の目","遠撃特化","ボス優先。遠いほど威力増加、最大2倍","狙撃眼","威力上限が3倍に",{rangeBonus:true,reach:1.7,power:1.25}]],
 scythe:[
 ["引き鎌","射程補完","離れた雑魚を引き寄せて再攻撃","鉤爪","引き寄せる距離が2倍",{reach:1.65,push:-52,hits:2,power:.68}],
 ["双月","側面防衛","前方と左右を刈り、敵を減速","月蝕","減速を1秒から3秒に延長",{angles:[0,-1.57,1.57],slow:1}],
 ["刈り尽くし","群れ特化","周囲の敵1体につき威力＋10%（上限10体）","豊穣","上限を18体に拡大",{area:"self",harvest:true,reach:.8}],
 ["死の宣告","決着","ボス優先で2回攻撃。残りHP25%以下に2倍","黄泉路","処刑ラインを45%に拡大",{area:"lock",execute:.25,hits:2,power:.88}]],
 hammer:[
 ["落星鎚","遠距離","最も遠い敵に鎚を落とし、破片で周囲を攻撃","飛散鋼","破片の射程＋60%",{area:"far",blast:106,extend:1.6,power:1.42,drop:.24}],
 ["連鎖落鎚","連続落下","近い敵を狙い直し、鎚を2回落とす","三連墜","落下回数を3回に強化",{area:"lock",hits:2,more:1,interval:.19,power:.82,blast:83,drop:.14}],
 ["大陥没","集団制圧","密集地に落下。減速させて同じ場所に余震","断層拡大","着弾・余震の半径＋40%",{area:"crowd",hits:2,interval:.51,slow:1.6,blast:125,extend:1.4,power:.82,drop:.23}],
 ["超重落鎚","対ボス","ボス優先で巨大鎚を落とし中心部に1.6倍","圧砕核","中心部の威力を2.2倍へ",{area:"lock",blast:135,core:true,power:1.65,drop:.32}]],
 spear:[
 ["側衛槍","側面防衛","正面と両脇へ同時に突く","後衛槍","背後にも槍を追加",{angles:[0,-Math.PI/2,Math.PI/2],rear:true}],
 ["穿龍","貫通特化","正面を長距離貫通する二段突き","延長穂","貫通距離＋40%",{hits:2,reach:1.65,extend:1.4,power:.78}],
 ["槍衾","包囲対策","12方向への乱れ突きで雑魚を押し戻す","陣形拡大","防衛半径＋50%",{area:"self",reach:.52,push:38,extend:1.5}],
 ["急所突き","集中砲火","ボスを再照準しながら3連突き","貫心","最後の突きが2倍",{hits:3,finish:true,power:.65,reach:1.45}]],
 fist:[
 ["空圧拳","射程補完","離れた敵まで届く拳圧","波動拳","飛距離＋50%",{reach:2.8,extend:1.5}],
 ["鉄拳連打","連撃特化","近い敵へ高速4連打","六連撃","さらに2発追加",{hits:4,more:2,interval:.1,power:.44}],
 ["受け流し","近接防衛","衝撃波で雑魚弾を相殺判定。通常拳の自傷半減","無傷の拳","通常拳の自傷を無効化",{area:"self",guard:true,reach:.92}],
 ["破城拳","決着","ボス優先。撃破数による威力ボーナスを追加適用","闘争心","追加分を倍増",{area:"lock",kills:true,power:1.72}]]
};
for(const [id,rows] of Object.entries(weaponPaths))schools[id][0]=rows.map(row=>row[0]);
function pathText(id,f){const row=weaponPaths[id][f];return row[1]+"・"+row[2]}

const seals=[["紅蓮","威力＋25%","#ff674c"],["氷河","2秒減速","#69eaff"],["雷鳴","近くの別の敵へ最大4回連鎖","#ffe164"],["白夜","再発動までの時間−16%","#d6a0ff"]];
function validOrders(o){
  const routes={};
  for(const id of Object.keys(schools)){
    const n=o?.routes?.[id];
    routes[id]=Number.isInteger(n)&&n>=0&&n<16?n:({sword:0,crystal:6,axe:8,bow:7,scythe:9,hammer:12,spear:4,fist:15})[id];
  }
  return {policy:Number.isInteger(o?.policy)&&doctrines[o.policy]?o.policy:0,routes};
}
let orders=validOrders();
try{orders=validOrders(JSON.parse(localStorage.getItem("ussr-orders-1")))}catch{}
function technique(o,id){
  const n=o?.routes?.[id]||0,f=n>>2,m=n%4;
  const [names,r,w,power,period]=schools[id];
  const cd=period*(m===3?.84:1);
  return {f,m,r,w,cd,power:power*(m===0?1.25:1),name:seals[m][0]+"・"+names[f],
    desc:pathText(id,f)+" ／ "+seals[m][1]+" ／ "+(+cd.toFixed(2))+"秒ごと"};
}
function branchPair(pair,p,id){
  if(!schools[id])return pair;
  const tree=p.research?.trees[id];
  if(tree?.form==null)return pair;
  const types=[0,1,2,3].filter(n=>rankOf(tree,n)),mods=[4,5,6,7].filter(n=>rankOf(tree,n));
  if(types.length>1||mods.length>1)return {...pair,evolution:pair.evolution+"【複合兵装】",effect:pair.effect+" ＋ "+types.map(n=>schools[id][0][n]).join(" → ")+(mods.length?" ／ "+mods.map(n=>seals[n-4][0]).join("・"):"")};
  const t=technique(p.orders,id);
  t.desc=rankEffect(t.f,rankOf(tree,t.f),id)+" ／ "+rankEffect(t.m+4,rankOf(tree,t.m+4));
  return {...pair,evolution:pair.evolution+"【"+(tree.seal==null?schools[id][0][tree.form]:t.name)+"】",effect:pair.effect+" ＋ "+(tree.seal==null?pathText(id,tree.form):t.desc)};
}
function orderDamage(p,boss){
  switch(p.orders?.policy){
    case 1:return 1.25;
    case 2:return .9;
    case 4:return boss?1.35:.85;
    default:return 1;
  }
}
function tickBranches(p,dt){
  const fx=p.branchFx??=[];
  for(let i=fx.length-1;i>=0;i--){
    const e=fx[i],age=(e.duration||.42)-e.life;
    if(e.duration)advanceBranch(p,e,age,age+dt);
    if((e.life-=dt)<=0)fx.splice(i,1);
  }
  for(let i=0;i<p.skills.length;i=i===0?extraStart:i+1){
    const s=p.skills[i];
    const id=i?extraId(i,p.weapon):p.weapon;
    const tree=p.research?.trees[id];
    if(!s.attack||tree?.form==null)continue;
    s.branchTime=(s.branchTime||0)-dt;
    if(s.branchTime>0)continue;
    const lv=n=>rankOf(tree,n);
    const cycle=s.formCycle||0,owned=[0,1,2,3].filter(n=>lv(n)),attributes=[0,1,2,3].filter(n=>lv(n+4));
    const [,baseR,width,basePower,period]=schools[id];
    const scale=(1+(lv(9)?.4:0))*(lv(12)?1.25:1);
    const candidates=run.enemies.filter(e=>e.hp>0&&!e.air&&!(e.reveal>0));
    if(!candidates.length){s.volley=null;s.branchTime=.08;continue}
    const nearest=candidates.reduce((a,b)=>squaredGap(p,b)<squaredGap(p,a)?b:a);
    // Skip out-of-range styles without stalling the other learned attacks.
    let cast;
    for(let skip=0;skip<owned.length;skip++){
      const f=s.volley?.f??owned[(cycle+skip)%owned.length];
      const cfg=weaponPaths[id][f][5],up=!!lv(14+f);
      const reach=baseR*scale*(cfg.reach||1)*(up&&cfg.extend&&!cfg.blast?cfg.extend:1);
      if(!cfg.area||cfg.area==="self"){
        if(distance(p,nearest)>reach+nearest.type.size){s.volley=null;continue}
      }
      cast={f,cfg,up,reach};break;
    }
    if(!cast){s.branchTime=.06;continue}
    const {f,cfg,up,reach}=cast;
    const m=attributes[cycle%attributes.length]??-1;
    const total=(cfg.hits||1)+(up?cfg.more||0:0);
    const beat=s.volley?.beat||0;
    const last=beat+1>=total;
    const w=width*(cfg.wide||1)*(up?cfg.widen||1:1);
    // Share one additive damage budget across ranks, seals and steel.
    const powerBonus=.15*(lv(f)-1)+(lv(4)?.15+.10*lv(4):0)+.4*lv(8)+.65*lv(11);
    const power=basePower*(1+powerBonus)*(s.evolved?1:.68);
    const rotation=1+.14*(owned.length-1);
    const cd=period*(lv(21)?.88:1)/rotation*(lv(7)?.88-.04*lv(7):1)*(lv(10)?.8:1)*(lv(11)?1.15:1);
    const interval=cfg.interval||.18;
    s.branchTime=last?Math.max(.14,cd-beat*interval):interval;
    s.volley=last?null:{f,beat:beat+1};
    if(last)s.formCycle=cycle+(owned.indexOf(f)-cycle%owned.length+owned.length)%owned.length+1;
    let target=nearest;
    if(f===3)for(const e of candidates){
      if(e.type.boss&&(cfg.area||distance(p,e)<=reach+e.type.size)&&(!target.type.boss||distance(p,e)<distance(p,target)))target=e;
    }
    const radius=cfg.area&&cfg.area!=="self"?(cfg.blast||55+w)*scale*(cfg.blast&&up?(cfg.extend||1):1):reach;
    if(cfg.targets||cfg.hop||cfg.area==="crowd")candidates.sort((a,b)=>squaredGap(p,a)-squaredGap(p,b));
    if(cfg.hop)target=candidates[beat%candidates.length];
    if(cfg.area==="crowd"){
      let best=0;
      for(const e of candidates.slice(0,12)){
        let score=0;
        for(const other of candidates)if(squaredGap(e,other)<=radius*radius)score++;
        if(score>best){target=e;best=score}
      }
    }
    const aim=e=>Math.atan2(e.y-p.y,e.x-p.x);
    const angle=aim(target),offsets=[...(cfg.angles||[0])];
    if(up&&cfg.spread)offsets.push(-cfg.spread,cfg.spread);
    if(up&&cfg.rear)offsets.push(Math.PI);
    const rays=cfg.area?[]:cfg.targets?candidates.slice(0,cfg.targets+(up?cfg.extra:0)).map(aim):offsets.map(a=>angle+a);
    if(cfg.area==="far")target=candidates.reduce((a,b)=>distance(p,a)>distance(p,b)?a:b);
    if(id==="hammer"&&f===2&&beat&&s.quake)target=s.quake;
    const {x,y}=cfg.area&&cfg.area!=="self"?target:p;
    if(id==="hammer"&&f===2)s.quake=beat?null:{x,y};
    const flags=[8,9,10,11,12,13].reduce((bits,n,i)=>bits|(lv(n)?1<<i:0),0);
    const impacts=[];
    const form=cfg.area==="self"?2:cfg.area?3:rays.length>1?1:0;
    if(cfg.guard)cancelSmallShots({},shot=>Math.hypot(x-shot.x,y-shot.y)<=radius+shot.radius);
    const harvest=cfg.harvest?1+.1*Math.min(up?18:10,candidates.filter(e=>distance(p,e)<=radius).length):1;
    const fists=id==="fist"?fistMultiplier(run.kills):1;
    const dmg=power*(cfg.power||1)*harvest*(cfg.finish&&last&&up?2:1)*(fists+(cfg.kills?(fists-1)*(up?2:1):0));
    const aftershock=id==="hammer"&&f===2&&beat>0;
    const drop=aftershock?0:cfg.drop||0;
    const duration=drop+.46;
    const effect={x,y,fromX:p.x,fromY:p.y,aim:angle,radius,rays,m,w,id,form,flags,impacts,life:duration,duration,dmg,drop,f,up,evolved:!!s.evolved,aftershock};
    fx.push(effect);
    if(id==="hammer"||form===2)advanceBranch(p,effect,-.01,0);
    else applyBranchHits(effect,cfg,lv,candidates,candidates,target);
  }
}
// Sweep each sector once. Store contact history outside save and network data.
const sweepVictims=new WeakMap();
function advanceBranch(p,fx,prev,now){
  const sweep=fx.form===2,hammer=fx.id==="hammer";
  if(!sweep&&!hammer)return;
  if(hammer){
    if(fx.landed||now<fx.drop)return;
    fx.landed=true;
    sample("boom",fx.f===3?.2:.13,.12,fx.f===3?.67:.91);
  }else{
    fx.x=p.x;fx.y=p.y;
    if(prev>.38)return;
  }
  const tree=p.research?.trees[fx.id];
  if(!tree)return;
  const lv=n=>rankOf(tree,n),cfg=weaponPaths[fx.id][fx.f][5];
  const start=prev/.38,end=Math.min(1,now/.38);
  let victims=sweepVictims.get(fx);
  if(!victims){victims=new WeakSet();sweepVictims.set(fx,victims)}
  const enemies=run.enemies.filter(e=>e.hp>0&&!e.air&&!(e.reveal>0));
  const contacts=enemies.filter(e=>{
    if(victims.has(e)||distance(fx,e)>fx.radius+e.type.size)return false;
    if(!sweep)return true;
    const a=(Math.atan2(e.y-fx.y,e.x-fx.x)-fx.aim+Math.PI*2)%(Math.PI*2);
    const phase=fx.id==="spear"?Math.round(a*6/Math.PI)%12/12:
      fx.id==="fist"||fx.id==="axe"?Math.min(.96,distance(e,fx)/fx.radius)*.78:
      fx.id==="bow"||fx.id==="crystal"?0:a/(Math.PI*2);
    return phase>=start-1e-6&&phase<=end+1e-6;
  });
  for(const e of contacts)victims.add(e);
  if(contacts.length)applyBranchHits(fx,cfg,lv,contacts,enemies,null);
}
function applyBranchHits(fx,cfg,lv,contacts,candidates,target){
    const {x,y,radius,rays,w,id,impacts,dmg,up}=fx,baseR=schools[id][1];
    const struck=new Set();
    for(const e of contacts){
      const dx=e.x-x,dy=e.y-y;
      if(Math.hypot(dx,dy)>radius+e.type.size)continue;
      if(rays.length&&!rays.some(a=>dx*Math.cos(a)+dy*Math.sin(a)>=0&&Math.abs(dx*Math.sin(a)-dy*Math.cos(a))<=w+e.type.size))continue;
      if(impacts.length<5&&!impacts.some(h=>Math.hypot(h.x-dx,h.y-dy)<58))impacts.push({x:dx,y:dy});
      struck.add(e);
      if(lv(18))e.burn=Math.max(e.burn||0,2);
      if(lv(5))e.slow=Math.max(e.slow||0,1.5+.5*lv(5));
      if(cfg.slow)e.slow=Math.max(e.slow||0,up&&cfg.slow===1?3:cfg.slow);
      const d=Math.hypot(dx,dy);
      if(cfg.push&&!e.type.boss&&!e.dummy&&d>0){
        const shift=Math.max(-Math.max(0,d-42),cfg.push*(up&&id!=="spear"?2:1));
        e.x+=dx/d*shift;e.y+=dy/d*shift;
      }
      const execute=cfg.execute&&e.hp<=e.maxHp*(cfg.execute+(up?.2:0))?2:1;
      const far=cfg.rangeBonus?1+Math.min(1,d/baseR)*(up?2:1):1;
      const direct=cfg.direct&&e===target?(up?2:1.5):cfg.core&&d<=radius*.48+e.type.size?(up?2.2:1.6):1;
      hitEnemy(e,dmg*execute*far*direct*(lv(19)&&e.slow>0?1.2:1)*(lv(13)&&e.type.boss?1.55:1),cfg.core?"blast":"",id);
    }
    if(lv(6)&&!fx.chained&&struck.size){
      fx.chained=true;
      let from=struck.values().next().value;
      for(let j=0;from&&j<3+lv(6);j++){
        const next=candidates.find(e=>e.hp>0&&!struck.has(e)&&distance(e,from)<(lv(20)?300:200));
        if(!next)break;
        run.spells.push({...makeBolt(from,next,true),branch:true});
        hitEnemy(next,dmg*(lv(20)?1:.75),"",id);
        struck.add(next);from=next;
      }
    }
}
// Static pixel sprites, shared across players and across every research tier.
const branchTiles=new Map();
// Cached silhouettes point along the local positive X axis.
function branchWeapon(id){
  if(branchTiles.has(id))return branchTiles.get(id);
  const c=document.createElement("canvas");c.width=96;c.height=48;
  const g=c.getContext("2d");
  g.translate(96,24);
  function plate(color,...v){
    g.beginPath();for(let i=0;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);
    g.closePath();g.fillStyle=color;g.fill();
  }
  const gold="#ffcb54",white="#fffde3",steel="#7ca5c3",dark="#25192a";
  g.fillStyle=dark;g.fillRect(-94,-3,76,6);
  g.fillStyle=gold;g.fillRect(-94,-2,76,2);
  g.fillStyle="#ab2c25";g.fillRect(-94,0,76,2);
  if(id==="crystal"){
    g.clearRect(-96,-24,96,48);plate("#3157b0",-88,0,-42,-21,0,0,-42,21);plate("#5edfff",-88,0,-42,-21,0,0);plate(white,-74,0,-42,-10,-10,0,-42,6);
  }else if(id==="bow"){
    plate(steel,-31,-10,0,0,-31,10,-24,0);plate(white,-31,-10,0,0,-24,0);
    for(const y of [-1,1])plate("#ee5031",-67,0,-80,y*8,-94,y*8,-86,0);
  }else if(id==="spear"){
    for(const d of [-1,1]){
      plate("#e33828",-32,0,-56,12*d,-49,5*d,-69,6*d,-47,d);
      plate(gold,-34,0,-52,6*d,-44,2*d);
    }
    plate(dark,-40,0,-31,-8,0,0,-31,8);
    plate(white,-38,0,-31,-6,0,0);
    plate(steel,-38,0,-31,6,0,0);
    plate(gold,-41,-4,-35,-4,-35,4,-41,4);
    plate(dark,-33,0,-30,-2,-10,0,-30,2);
  }else if(id==="scythe"||id==="axe"){
    plate(steel,-40,-14,-20,-11,-6,-21,0,0,-6,21,-21,12,-40,14,-32,0);
    plate(white,-6,-21,0,0,-6,21,-4,0);
    plate(gold,-29,-13,-20,0,-29,13,-35,0);
    if(id==="scythe")plate(white,-4,-14,-29,-16,-69,-4,-39,-20,-17,-23);
  }else if(id==="hammer"||id==="fist"){
    if(id==="hammer"){g.fillStyle=steel;g.fillRect(-38,-21,35,42);g.fillStyle=white;g.fillRect(-7,-22,7,44);plate(gold,-34,0,-20,-14,-8,0,-20,14)}
    else for(let i=-2;i<=1;i++){
      const y=i*9;
      plate(gold,-31,y,-6,y,0,y+4,-6,y+8,-31,y+8);
      plate(white,-20,y,-5,y,0,y+4,-7,y+2);
    }
    g.fillStyle=steel;g.fillRect(-34,-19,6,38);
  }else{
    const h=id==="crystal"?14:5;
    plate(white,-74,0,-55,-h,0,0);
    plate(steel,-74,0,-55,h,0,0);
    plate(gold,-68,-14,-60,0,-68,14,-73,0);
  }
  branchTiles.set(id,c);return c;
}
// Eight different engraved trails. Quantize alpha for crisp pixels at all scales.
function forgedTrail(id,m){
  const key=[id,m].join("/");
  if(branchTiles.has(key))return branchTiles.get(key);
  const c=document.createElement("canvas"),g=c.getContext("2d");
  c.width=128;c.height=48;g.translate(0,24);
  const a=seals[m]?.[2]||"#ffb536",b="#fffbdc";
  function shape(color,...v){
    g.beginPath();for(let i=0;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);
    g.closePath();g.fillStyle=color;g.fill();
  }
  function line(color,...v){
    g.beginPath();for(let i=0;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);
    g.strokeStyle=color;g.stroke();
  }
  shape(a+"60",0,0,92,-6,126,0,92,6);
  for(const side of [-1,1]){
    g.save();g.scale(1,side);
    switch(id){
      case "sword":
        shape(a,3,1,60,13,99,11,125,0,91,7,50,8);
        line(b,32,9,74,15,99,11,116,4);break;
      case "crystal":
        for(let i=0;i<4;i++){
          const x=19+i*25,y=5+i*2;
          shape(a,x-9,y,x,y-5,x+14,y,x,y+5);
          shape(b,x-7,y,x,y-4,x+7,y);
        }break;
      case "bow":
        for(let j=0;j<3;j++)line(j?a:b,12+j*12,4+j*5,83+j*6,3+j*3,119,1);
        break;
      case "spear":
        line(a,12,1,74,6,111,1);
        shape(b,72,1,82,13,88,16,81,4,90,1,84,13,94,1);break;
      case "axe":
        for(let j=0;j<4;j++){
          const x=26*j;shape(a,x,1,x+17,9,x+6,17,x+30,10,x+25,3);
          line(b,x+7,17,x+30,10,x+26,6);
        }break;
      case "scythe":
        shape(a,5,1,37,16,71,21,103,14,124,0,87,12,50,14);
        line(b,30,14,70,21,95,17,118,5);break;
      case "hammer":
        line(a,0,1,39,4,46,13,64,9,74,18,100,9,118,2);
        line(b,74,18,77,10,89,4,106,6);
        shape(a,98,2,89,18,99,14,116,1);break;
      case "fist":
        shape(a,1,2,33,10,28,4,76,18,65,9,102,15,118,0);
        shape(b,34,2,86,11,79,5,99,10,111,0);break;
    }
    if(m===0)for(let i=0;i<6;i++)shape("#ff8429",16*i,15-i%3,16*i+16,7,16*i+6,8);
    if(m===1)for(let i=1;i<6;i++)shape("#aaeaff",20*i,6,20*i-5,19-i%3*4,20*i+4,5);
    if(m===2)line(b,2,6,31,16,29,7,62,13,55,5,82,16,114,2);
    if(m===3)for(let j=1;j<12;j++)line("#eebcff",j*10,j%2?14:17,j*10+6,j%2?14:17);
    g.restore();
  }
  shape(b,0,0,95,-2,127,0,95,2);
  const data=g.getImageData(0,0,128,48);
  for(let i=3;i<data.data.length;i+=4)data.data[i]=Math.round(data.data[i]/85)*85;
  g.putImageData(data,0,0);branchTiles.set(key,c);return c;
}
// Discrete impact frames, shared by all targets hit in one volley.
function forgeImpact(id,m,frame){
  const key="impact/"+id+"/"+m+"/"+frame;
  if(branchTiles.has(key))return branchTiles.get(key);
  const tile=document.createElement("canvas");tile.width=tile.height=72;
  const g=tile.getContext("2d"),t=frame/9,q=1-(1-t)**3;
  g.translate(36,36);
  const ink=seals[m]?.[2]||"#ffba42",hot="#fffbd9",shade=["#b82134","#246bea","#ed6c17","#7535d4"][m]||"#db4327";
  function dot(x,y,size,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),size,size)}
  function cut(x,y,X,Y,w,c){
    const steps=Math.ceil(Math.hypot(X-x,Y-y))||1;
    for(let j=0;j<=steps;j++){
      const f=j/steps,d=Math.max(1,Math.round(w*(1-f)));
      dot(x+(X-x)*f-d/2,y+(Y-y)*f-d/2,d,c);
    }
  }
  function arc(r,start,length,flat){
    for(let i=0;i<72;i++){
      const a=start+length*i/72,h=Math.sin(i*Math.PI/72);
      const x=r*Math.cos(a),y=r*Math.sin(a)*flat;
      dot(x,y,1+Math.floor(5*h),shade);dot(x,y,1+Math.floor(3*h),ink);
      if(i>18&&i<63)dot(x,y,1,hot);
    }
  }
  const r=9+21*q;
  switch(id){
    case "sword":case "scythe":
      for(let i=0;i<(id==="sword"?2:3);i++){
        g.rotate(id==="sword"?1.57:2.094);
        arc(r*.88,q*3,2.45,1);
        if(id==="sword"){cut(-r,0,r,0,6,ink);cut(-r,0,r,0,2,hot)}
        else arc(r*.65,q*3+.6,1.9,1);
      }break;
    case "hammer":case "axe":
      arc(r,0,6.29,.37);
      for(let i=0;i<9;i++){
        const x=(i-4)*6*q,y=-(8+i*13%22)*4*t*(1-t);
        dot(x,y,5,"#322336");dot(x,y,4,shade);dot(x,y,2,ink);
        cut(x*.35,1,x,y,3,ink);
      }
      if(id==="axe")cut(0,5,4,-33,10,hot);
      break;
    case "fist":
      arc(r,0,6.29,.94);arc(r*.62,-q*3,4,.94);
      for(let i=0;i<7;i++){g.rotate(.898);cut(3,0,r,0,8,shade);cut(3,0,r-3,0,5,ink)}
      break;
    case "spear":case "bow":
      g.rotate(1.57);arc(r*.85,0,6.29,.29);g.rotate(-1.57);
      for(const y of [-1,1]){
        cut(-r,0,r,0,5,ink);cut(-r,0,r,0,2,hot);
        cut(1,0,id==="bow"?-r:r,y*r*.48,4,ink);
      }break;
    case "crystal":
      for(let i=0;i<6;i++){
        g.rotate(Math.PI/3);cut(r*.42,0,r,0,8,shade);
        cut(r*.42,-1,r,-1,5,ink);cut(r*.42,-2,r-3,-2,2,hot);
      }break;
  }
  for(let i=0;i<14;i++){
    const a=i*2.4,d=(12+i*17%22)*q;
    cut(d*Math.cos(a),d*Math.sin(a),1.27*d*Math.cos(a),1.27*d*Math.sin(a),2,i%2?ink:hot);
  }
  if(frame<6)for(let j=0;j<4;j++){g.rotate(1.57);cut(0,0,19-frame*3,0,9-frame,hot)}
  branchTiles.set(key,tile);return tile;
}
// Local X follows the attack. Only the visual timeline changes, never damage.
// Travelling energy is separate from the player's weapon. Local +X is forward.
function branchWave(id,m){
  const key="wave/"+id+"/"+m;
  if(branchTiles.has(key))return branchTiles.get(key);
  const c=document.createElement("canvas");c.width=80;c.height=96;
  const g=c.getContext("2d");
  g.translate(0,48);
  const palette=[
    ["#ad1832","#ff5728","#ffc94f"],["#263eaf","#299cff","#92fcff"],
    ["#bb3a1e","#ffa620","#fff251"],["#592299","#ae53ff","#f4beff"]
  ];
  const [shadow,body,edge]=palette[m]||({
    sword:palette[0],scythe:palette[3],spear:palette[1],
    hammer:palette[2],axe:palette[0],fist:palette[2]
  })[id];
  const white="#fffde6";
  function stroke(x,y,w,h,color){
    g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
  }
  function arc(front,depth,height,width,color,tilt=0){
    for(let y=-height;y<=height;y++){
      const u=y/height,x=front-u*u*depth+tilt*u;
      const weight=width*(1-u*u);
      stroke(x-weight,y,weight+1,1,color);
    }
  }
  if(id==="sword"||id==="scythe"){
    const deep=id==="scythe",slope=deep?-7:12;
    arc(69,deep?50:40,46,23,shadow+"85",slope);
    arc(68,deep?49:40,46,16,body,slope);
    arc(66,deep?49:40,46,9,edge,slope);
    arc(64,deep?49:40,45,4,white,slope);
    arc(55,44,39,3,edge,slope);
    arc(73,31,33,1,edge,slope);
    if(deep){arc(39,36,37,8,body,-4);arc(38,36,37,3,white,-4)}
  }else if(id==="spear"){
    for(let x=0;x<79;x++){
      const h=Math.min(1+x*.28,(79-x)*.68);
      stroke(x,-h,1,h*2,shadow);
      stroke(x,-h*.7,1,h*1.4,body);
      stroke(x,-h*.31,1,h*.62,white);
    }
    for(const d of [-1,1]){
      for(let x=3;x<65;x++)stroke(x,d*(65-x)*.57,3,2,edge);
      for(let x=1;x<43;x++)stroke(x,d*(43-x)*.91,2,2,body);
    }
    arc(34,12,34,3,edge);
  }else if(id==="axe"){
    for(let y=-44;y<=44;y++){
      const u=Math.abs(y),x=74-u*.84-(u%11)*.5;
      stroke(x-23,y,23,1,shadow);stroke(x-17,y,17,1,body);
      stroke(x-10,y,9,1,edge);stroke(x-4,y,3,1,white);
      if(u%9<6)stroke(x-34,y,9,1,edge);
    }
  }else{
    const punch=id==="fist";
    for(let j=2;j>=0;j--){
      const x=70-j*22,h=(punch?40:46)-j*8,d=punch?14:22;
      arc(x,d,h,10,shadow);arc(x-1,d,h,7,body);arc(x-1,d,h,3,j?edge:white);
      if(punch)arc(x-2*d,-d,h,2,edge);
      else for(let i=-3;i<=3;i++)stroke(x-d-6+Math.abs(i)*3,i*10,4,4,body);
    }
  }
  for(let j=0;j<19;j++){
    const x=(j*17)%43,y=(j*31)%74-37;
    stroke(x,y,2+j%6,1+j%2,j%3?edge:body);
  }
  branchTiles.set(key,c);return c;
}
function drawMeleeWave(fx,t,p){
  const {id,m,rays,form,radius:r,w,flags}=fx;
  const focus=form===3,sweep=form===2;
  const dx=fx.x-(fx.fromX??fx.x),dy=fx.y-(fx.fromY??fx.y);
  const aim=fx.aim??rays[0]??0;
  const wave=branchWave(id,m);
  const boost=(flags&1?1.12:1)*(flags&4?1.06:1);
  const height=Math.min(152,Math.max(52,w*2.7))*boost;
  const length=height*(id==="spear"?1.65:id==="hammer"?1.08:.84);
  const turn=id==="hammer"?-1.9:id==="axe"?-1.38:id==="scythe"?1.68:-1.18;
  const h=Math.min(1,t/.32);
  // One grip follows the live hero, even when the hit is centered on a distant boss.
  if(h<1&&fx.fromX!=null){
    ctx.save();ctx.translate(p.x-fx.x,p.y-fx.y);
    ctx.rotate(aim);ctx.globalAlpha*=Math.min(1,(1-h)*3);
    if(id==="fist"){
      const x=10+17*Math.sin(h*Math.PI);
      ctx.drawImage(branchWeapon(id),55,0,41,48,x-10,-10,21,22);
    }else{
      const spear=id==="spear";
      ctx.translate(10,2);ctx.rotate(spear?0:turn*(1-1.24*Math.sin(h*2.15)));
      const len=spear?77:55;
      ctx.drawImage(branchWeapon(id),spear?-34+24*Math.sin(h*Math.PI):-9,-len/4,len,len/2);
    }
    ctx.restore();
  }
  const travel=Math.min(1,t/.81);
  if(focus){
    const f=Math.min(1,t/.33);
    if(f<1){
      ctx.save();ctx.rotate(aim);
      const d=Math.hypot(dx,dy)*(f-1);
      ctx.drawImage(wave,d-length*.85,-height/2,length,height);ctx.restore();
    }
    if(t>=.33&&id==="fist")pressureBurst(fx.radius,(t-.33)/.67,fx.aim);
    return;
  }
  for(let j=0;j<rays.length;j++){
    const angle=rays[j],v=travel;
    const progress=1-(1-v)**1.55;
    const d=r*progress;
    const size=height*(.5+.5*Math.min(1,t*5));
    const len=Math.min(length,d+8);
    ctx.save();ctx.rotate(angle);
    const bend=id==="scythe"?Math.sin(v*Math.PI)*w*.6:0;
    ctx.translate(d,bend);
    if(id==="scythe")ctx.rotate(.28*Math.cos(v*Math.PI));
    if(j%2)ctx.scale(1,-1);
    {
      const tail=Math.min(d*.65,len*1.9);
      ctx.save();ctx.globalAlpha*=.38;
      ctx.drawImage(forgedTrail(id,m),-tail-len*.38,-size*.19,tail,size*.38);
      ctx.restore();
    }
    ctx.drawImage(wave,-len*.9,-size/2,len,size);
    ctx.restore();
  }
}
function pressureBurst(radius,q,aim=0){
  if(q<0||q>=1)return;
  ctx.save();ctx.rotate(aim);ctx.globalAlpha*=Math.min(1,(1-q)*3);
  const d=radius*Math.min(1,q*1.22);
  for(let i=0;i<9;i++){
    ctx.rotate(Math.PI*2/9);
    const w=d*.34,h=Math.min(15,d*.31)*(1-q*.6);
    for(let j=0;j<2;j++){
      const x=d*(1-j*.14)+Math.sin(i*4)*h*.32;
      ctx.fillStyle=j?"#ffac34":"#ffef91";ctx.beginPath();
      ctx.moveTo(x-h*2,-w);ctx.quadraticCurveTo(x+h*2,0,x-h*2,w);
      ctx.quadraticCurveTo(x+h*.35,0,x-h*2,-w);ctx.fill();
    }
    pixelLine(d*.73,0,d,0,"#fffbe1",3);
    if(q>.42)pixelLine(d*.94,w*.4,d*(1+.22*q),w*.5,"#ffc445",3);
  }
  ctx.restore();
}
function heavyWave(r,t,aim=0,fan=false,hammer=false){
  if(t<0||t>=1)return;
  const d=r*Math.min(1,t*1.4),n=fan?5:14;
  ctx.save();ctx.globalAlpha*=Math.min(1,(1-t)*4);
  for(let i=0;i<n;i++){
    const a=aim+(fan?(i-2)*Math.PI/10:i*Math.PI/7);
    for(let j=-8;j<=8;j++){
      const b=a+j*(fan?.019:.027),w=1-Math.abs(j)/9;
      const x=Math.cos(b),y=Math.sin(b),tip=d-(1-w*w)*12;
      if(tip<6)continue;
      const base=Math.max(0,tip-(hammer?24:16)*w);
      pixelLine(x*base,y*base,x*tip,y*tip,hammer?"#2587da":"#df4831",5);
      pixelLine(x*(tip-7*w),y*(tip-7*w),x*tip,y*tip,hammer?"#85f6ff":"#ffd447",4);
      if(w>.32)pixelLine(x*tip,y*tip,x*tip,y*tip,"#fffde0",3);
    }
    const k=d*(.55+.09*(i%3));
    pixelLine(k*Math.cos(a),k*Math.sin(a),d*.91*Math.cos(a),d*.91*Math.sin(a),hammer?"#aaeeff":"#ffb640",3);
  }
  ctx.restore();
}
function drawFallingHammer(fx,age){
  const t=age-(fx.drop??.16),heavy=fx.f===3;
  if(t>=0)heavyWave(fx.radius,t/.42,fx.aim,false,true);
  if(fx.aftershock||t>.2)return;
  const fall=Math.min(1,age/(fx.drop||.16)),size=heavy?116:fx.id?90:68;
  ctx.save();
  ctx.fillStyle="#1a102577";ctx.fillRect(-size*.32,-4,size*.64,9);
  ctx.translate(0,-(1-fall*fall)*195-(t>0?Math.sin(t*5*Math.PI)*14:0));
  if(t<0)for(let j=-3;j<=3;j++){
    ctx.fillStyle=j%2?"#ffae3b99":"#ffe5ae";
    ctx.fillRect(j*7,-18,2,-Math.round(15+fall*(67-j*j*6)));
  }
  ctx.globalAlpha*=Math.min(1,(.2-t)*8);
  ctx.rotate(-Math.PI*.75-.48*(1-fall)+Math.max(0,t)*1.6);
  ctx.translate(size*.33,size*.33);drawWeapon("hammer",fx.evolved??fx.up,size);
  ctx.restore();
}
function drawWeaponSweep(fx,age){
  const {id,aim,radius:r,m}=fx,ink=seals[m]?.[2]||"#ffad37",u=Math.min(1,age/.38);
  if(id==="fist"||id==="axe"){
    if(id==="fist")pressureBurst(r,age/.36,aim);else heavyWave(r,age/.41,aim);
    if(age<.15){
      ctx.save();ctx.rotate(aim);ctx.translate(18,0);ctx.rotate((age/.15-1)*1.7);
      if(id==="axe")ctx.drawImage(branchWeapon(id),-10,-15,60,30);
      else ctx.drawImage(branchWeapon(id),55,0,41,48,-8,-12,24,26);
      ctx.restore();
    }
    return;
  }
  if(id==="spear"||id==="crystal"||id==="bow"){
    const spear=id==="spear",ice=id==="crystal";
    for(let i=0;i<12;i++){
      const h=spear?(age-i*.38/12)/.11:age/.41;
      if(h<0||h>=1)continue;
      ctx.save();ctx.rotate(aim+i*Math.PI/6);
      const d=r*(1-(1-Math.min(1,h*(spear?3:1.6)))**3);
      ctx.globalAlpha*=Math.min(1,2*(1-h));
      if(spear){
        const start=15+h*h*r*.78;
        if(d>start)ctx.drawImage(branchWave(id,m),start,-22,d-start,44);
        if(h<.38/12/.11)ctx.drawImage(branchWeapon(id),-26+24*Math.sin(h*10.9),-18,72,36);
      }else{
        const size=ice?d*.47:48;
        pixelLine(10,0,d,0,ice?"#92faff":ink,2);
        ctx.drawImage(branchWeapon(id),d-size,-size/4,size,size/2);
      }
      ctx.restore();
    }
    return;
  }
  const scythe=id==="scythe",head=aim+u*2*Math.PI;
  const span=Math.min(u*6.283,scythe?2.65:2.1);
  const steps=Math.ceil(span*r/2);
  for(let i=steps;i>=0&&steps;i--){
    const f=i/steps,a=head-f*span,c=Math.cos(a),s=Math.sin(a);
    const tip=r*(scythe?1-.53*f*f:1-.09*f*f);
    const w=(scythe?29:21)*Math.sin(Math.PI*Math.pow(f,.65));
    for(let j=0;j<=w;j+=3){
      ctx.fillStyle=j<3?"#fffde8":j<w*.42?(scythe?"#eabaff":"#ffdf62"):j<w*.8?(scythe?"#9355eb":"#ff5032"):ink;
      ctx.fillRect(3*Math.round(c*(tip-j)/3),3*Math.round(s*(tip-j)/3),3,3);
    }
    if(f>.12&&f<.88&&i%19<15){
      const d=tip-w-8;
      ctx.fillStyle=scythe?"#c39bff":"#ffb239";
      ctx.fillRect(3*Math.round(c*d/3),3*Math.round(s*d/3),3,3);
    }
  }
}
function drawBranchMotion(fx,t,p){
  if(fx.id!=="bow"&&fx.id!=="crystal")return drawMeleeWave(fx,t,p);
  const {id,radius:r,rays,m,w,form,flags}=fx;
  const art=branchWeapon(id),trail=forgedTrail(id,m),ink=seals[m]?.[2]||"#ffd452";
  const sweep=form===2,focus=form===3;
  const count=focus?1:sweep?6:rays.length;
  const scale=(flags&1?1.12:1)*(flags&4?1.06:1);
  const size=Math.min(108*scale,focus?r*1.28:r*.8);
  const clamp=v=>Math.min(1,Math.max(0,v));
  const ease=v=>1-(1-clamp(v))**3;
  const h=Math.min(40,Math.max(12,w*.83));
  function weapon(x,y,a,len,alpha=1){
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.globalAlpha*=alpha;
    ctx.drawImage(art,-len,-len/4,len,len/2);ctx.restore();
  }
  function streak(start,end,y,width){
    if(end>start)ctx.drawImage(trail,start,y-width,end-start,width*2);
  }
  for(let j=0;j<count;j++){
    ctx.save();
    const a=focus?(id==="hammer"?Math.PI/2:.86):sweep?j*Math.PI/3:rays[j];
    ctx.rotate(a);
    if(focus)ctx.translate(-r,0);
    const q=clamp((t-(form===1?j%3*.035:0))*1.1);

    switch(id){
      case "bow":{
        const draw=clamp(q*6),flight=clamp((q-.16)*1.75);
        const tip=40+(r-40)*flight-draw*8*(1-flight);
        if(q<.5&&!focus&&!sweep&&j===0){
          ctx.save();
          if(fx.fromX!=null){
            const dx=p.x-fx.x,dy=p.y-fx.y;
            ctx.translate(dx*Math.cos(a)+dy*Math.sin(a),dy*Math.cos(a)-dx*Math.sin(a));
          }
          const bend=draw*(1-clamp(flight*5)),x=19;
          for(const d of [-1,1]){
            pixelLine(x-10,26*d,x+6,12*d,ink,4);
            pixelLine(x+6,12*d,x+9,0,"#fff5be",4);
            pixelLine(x-10,26*d,x-10-bend*17,0,"#ffeabc",2);
          }
          ctx.restore();
        }
        streak(Math.max(0,tip-r*.52),tip-26,0,h*.64);
        weapon(tip,0,0,Math.min(size,74));break;
      }
      case "crystal":{
        for(let i=-1;i<=1;i++){
          const d=r*(.15+.85*ease((q-.13*Math.abs(i))*1.6));
          const y=i*(1-ease(q*1.6))*42+i*ease((q-.6)*3)*26;
          streak(d*.45,d,y,h*.4);
          weapon(d,y,i*(1-q)*.68,size*.55);
        }break;
      }
    }
    ctx.restore();
  }
}
function drawBranches(p){
  if(!branchOpacity||!p.branchFx?.length)return;
  ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=branchOpacity;
  for(const fx of p.branchFx){
    const {x,y,radius:r,m,life,impacts=[],form,id,flags}=fx;
    const age=Math.max(0,(fx.duration||.42)-life),t=age/(fx.duration||.42);
    ctx.save();ctx.translate(x,y);
    ctx.globalAlpha*=Math.min(1,(1-t)*3)*.88;
    if(id==="hammer"||form===2){
      if(id==="hammer")drawFallingHammer(fx,age);
      else drawWeaponSweep(fx,age);
      ctx.restore();continue;
    }
    drawBranchMotion(fx,t,p);
    function strike(dx,dy,d){
      // Inverse of the travelling front's easing. Never defer combat damage.
      const fraction=Math.min(1,Math.hypot(dx,dy)/r);
      const arrival=id==="bow"||id==="crystal"?0:form===3?.33:.81*(1-(1-fraction)**(1/1.55));
      if(t<arrival)return;
      const frame=Math.min(9,Math.floor((t-arrival)/Math.min(.64,1-arrival)*10));
      if(frame===9&&t-arrival>.64)return;
      const burst=forgeImpact(id,m,frame);
      ctx.save();ctx.translate(dx,dy);
      if(id==="spear"||id==="bow")ctx.rotate(Math.atan2(dy,dx));
      ctx.drawImage(burst,-d/2,-d/2,d,d);ctx.restore();
    }
    if(form===3&&id!=="fist")strike(0,0,Math.min(195,r*1.7));
    else for(const hit of impacts)strike(hit.x,hit.y,(flags&8?111:82)+(flags&32?16:0));
    ctx.restore();
  }
  ctx.restore();
}
let branchOpacity=1;
function initOrders(){
  const slider=document.getElementById("branch-opacity"),key="ussr-branch-opacity";
  try{slider.value=localStorage.getItem(key)??"100"}catch{}
  function adjust(){
    branchOpacity=slider.valueAsNumber/100;
    document.getElementById("branch-percent").value=slider.value+"%";
  }
  adjust();
  slider.oninput=()=>{adjust();try{localStorage.setItem(key,slider.value)}catch{}};

  const panel=ui.orders,content=ui["order-content"];
  const policyBtn=ui.policy,branchBtn=ui.routes;
  let id="sword";
  function save(){
    policyBtn.textContent="国家方針 ・ "+doctrines[orders.policy][0];
    try{localStorage.setItem("ussr-orders-1",JSON.stringify(orders))}catch{}
  }
  function show(title){
    ui["order-title"].textContent=title;
    content.replaceChildren();
    if(!panel.open)panel.showModal();
  }
  function group(items,current,choose,cols=2){
    const grid=document.createElement("div");
    grid.style.setProperty("--cols",cols);
    items.forEach((label,i)=>{
      const b=button(label,"tool",()=>{choose(i);save()});
      b.setAttribute("aria-pressed",String(i===current));
      grid.append(b);
    });
    content.append(grid);
  }
  function note(str){
    const p=document.createElement("p");p.textContent=str;content.append(p);
  }
  function policy(){
    show("国家方針");
    note("出撃時に適用。途中セーブには出撃時の方針が残ります。");
    group(doctrines.map(d=>d.join("　")),orders.policy,i=>{orders.policy=i;policy()},1);
  }
  function routes(){
    show("武器研究　／　試合中に R キー");
    note("敵1体で10 RP（EXは2 RP）、ボスは1,000 RP。1武器の最大強化は100,000 RP。協力時は2人それぞれに加算。試合ごとにリセットされます。");
    note("Ⅰ　250 RPで攻撃型を選び、追加技を解禁。\nⅡ　450 RPで追加効果を選び、組み合わせ進化。");
    note("各枝は取得した瞬間に次が開きます。攻撃型は順番に発動し、属性は併用できます。");
    note("Ⅲ　威力 ／ 範囲　→　Ⅳ　速度 ／ 過負荷　→　Ⅴ　戦域拡張 ／ 対ボス特化");
  }
  policyBtn.onclick=policy;
  branchBtn.onclick=()=>{id=schools[starterChoice]?starterChoice:id;routes()};
  ui.news.onclick=()=>{
    show("更新履歴");
    for(const line of [
      "★ 最新　赤星遠征・1面に湧く敵の数に上限",
      "地上に湧く敵は1面につき目標撃破数の3倍まで（第1面342体〜第16面2,052体）。区間ごとに増え、余りは次へ。上限に達しても目標に必要な数は現れます。残りは一時停止で確認できます。",
      "赤星遠征の危険と見返りを見直し",
      "コンティニューすると、戦闘中のボスが最大HPの25%を回復。星鉄補給庫での残機回復は各章1回になりました。",
      "地下作戦は失敗や途中離脱でHPを20%失います（残機は減りません）。無傷で完全成功するとHP30%回復と1,500〜4,000 RP。章が進むほど増えます。",
      "呪い装備に「呪力」を追加。欠点はそのままで、1つにつき攻撃力＋25%。装備・研究の頭打ちを受けません。",
      "中断保存の不具合を修正",
      "時間制・エンドレス・EX・BOSSラッシュで「セーブ」「保存して中断」ができなかった問題を修正しました。",
      "赤星遠征・第2章を強化",
      "第4〜6面の敵・守衛・ボスの体力を引き上げ、精鋭の出現頻度も上昇。第7面へ向けて少しずつ手強くなります。",
      "赤星遠征のボス戦を引き締め",
      "地上ボスへの毒・炎上・炊き出しの割合ダメージを通常の2割までに制限。もともと軽減のある後半のボスは据え置き。道中の敵、地下、時間制モードは従来通りです。",
      "破壊神の五つの技を刷新",
      "地下ボスの名前・体力・技名を画面上部に集約。破壊神の突進、火炎、ミサイル、亡霊、黒太陽の予兆と動きを一新。",
      "地下の隠しボス連戦を調整",
      "暗黒魔術師と破壊神は周回ごとに技順が変化。青いゲージが尽きると連続攻撃の威力が低下。奥義の後、金色の間は結界が消え、与ダメージ＋25%。",
      "赤星遠征の戦闘バランスを調整",
      "★2から敵の攻撃を強化。被弾後3秒は吸収・撃破回復の上限と配給・鐘の自動回復が低下。ジャスト回避で即解除できます。",
      "★3から呪弓兵の中央の赤い弾は相殺不可。突撃兵の射程と精鋭の出現頻度も上昇。",
      "装備・研究などの攻撃補正は合計＋75%を超えると伸びが緩やかに。遠征手帳で実効倍率を確認できます。",
      "会心威力、攻撃速度、特殊共鳴、工兵の眼鏡と連帯の衝撃波を調整。レベルに連動する攻撃の威力はLv100で上限に。以降もスキルは取得できます。",
      "第3〜12面のボスと地下の守護者・隠しボスの耐久を見直しました。時間制モードは従来通りです。",
      "国家研究機関で控え武器も研究可能に。主武器を替えずに育成できます。",
      "モズクイズミのモリ投げを刷新。地下の隠しボス連戦に専用BGMを追加。",
      "地下作戦・全48任務",
      "各面で武力制圧・技術攻略・特殊任務のいずれかに挑戦。失敗でHPを20%失い、2回で支援、3回で強行突破。無傷の完全成功でHP30%回復と章に応じたRP。主要報酬は全任務共通。",
      "黒陽計画",
      "地下宝物庫8か所で布施神を融合召喚。撃破と16施設の宝物庫回収で裏ボスが出現。第16面の青矢印から取り逃した施設へ。",
      "全16面に固有の地下施設が出現",
      "設備を3つ制御して罠を止め、敵を全滅させよう。守護者を倒すと宝物庫へ。",
      "遠征の戦闘調整",
      "装備の攻撃補正を加算に変更。5系統の2部位効果にレベル取得技の強化を追加。地下ボスの耐久を調整。",
      "封印の間・地下三連戦",
      "青矢印を追い輸送車を捕まえるか暗号盤を踏んで地下へ。進路を選んで制圧、地下の敵を倒して面専用装備を回収。下の階段から途中帰還できます。",
      "赤星柴犬突撃隊",
      "電撃猟犬と暴走フライホイールの特殊共鳴。3匹の柴犬が敵陣を突き抜け、雑魚を左右に吹き飛ばします。",
      "遠征装備の拡張",
      "装備は4部位で全40品。セット効果と呪いを追加しました。戦闘中の遠征手帳（R）から装備図鑑、部位研究、特殊共鳴、設定を開けます。各面の探索を3件完了すると専用装備を獲得。",
      "国家研究機関",
      "遠征手帳・赤軍装備庫に部位研究を追加。体・頭・足・アクセサリーを各44項目、92段階まで研究できます。装備を交換しても同じ部位の研究は遠征中引き継ぎます。",
      "赤軍装備庫",
      "赤星遠征に体・頭・足・アクセサリーの4枠と全12品を追加。防疫外套で毒や感染、工兵の鉄帽で出血、斥候の短靴で拘束・麻痺・凍結を軽減できます。",
      "遠征手帳",
      "赤星遠征の一時停止画面か J キーで開けます。能力値を選ぶと効果の計算がわかります。装備交換の前後比較、区画別の戦績と研究費台帳も追加。",
      "赤星遠征",
      "16面を戦果で進軍。守衛と敵を倒し、星鉄補給庫で武器や装備を選択。残機2を共有し、面の開始時と補給後に自動保存。一時停止から装備交換・研究ができます。",
      "戦闘処理の軽量化",
      "描画解像度を維持しながら、画面外の描画、弾の当たり判定、敵の探索、経験値の回収処理を軽量化しました。",
      "研究費の表示とイベント抽選",
      "研究ツリーに必要RPと不足分を表示。戦場イベントは毎回5種類から抽選され、同じイベントが続くこともあります。",
      "ジャスト回避と戦場イベント",
      "回避開始から0.1秒以内に攻撃をすり抜けると、再使用までの残り時間が半減。3秒間、攻撃力が50％上昇します。",
      "時間制では1分後から5種類のイベントが発生。ボス戦では一時停止します。後半の敵の耐久と移動速度を調整しました。",
      "武器研究と全周攻撃",
      "武器1本の全研究に必要な費用は100,000 RP。剣は回転斬り、槍は十二連突き、拳は衝撃波、槌は落下と着弾に合わせて攻撃します。",
      "飛ぶ斬撃と衝撃波",
      "近接武器の追加攻撃は手元で振り抜き、離れた敵に斬撃や衝撃波を飛ばします。",
      "◆ 戦闘の手応え",
      "会心・大爆発・ボス撃破に一瞬の停止を追加。白は通常、黄は会心、赤金は1,000以上、深紅は出血、紫は毒、水色は凍結破壊。1万以上は専用のドット数字で表示します。",
      "連続撃破で音程が上がり、大量撃破で重低音が響きます。大技直前の静寂とボス撃破時の残響も追加しました。",
      "◆ 武器別の専用研究",
      "8武器に各4つの追加技と専用派生を追加。武器の弱点を補うか、得意な距離で火力を伸ばすかを選べます。複数取得すると射程内の技を順番に使います。",
      "◆ 特殊共鳴の再設計",
      "指定の2技が進化すると攻撃が合体。サポート効果は残り、装備欄の◆で共鳴技を確認できます。",
      "◆ 兵器研究局",
      "全武器で22項目を同時に取得可能。攻撃型と属性の追加強化は任意です。研究の横に、今選べる候補数を表示。金の経路で研究状況を確認できます。武器と属性、上位研究によって追加技の見た目が変わります。",
      "◆ 武器研究所",
      "Stable Audioで生成した素材を使い、戦闘と操作の効果音を更新。",
      "撃破で研究ポイントを獲得。戦闘中の研究ボタンから武器ごとに5段階の進化を選べます。特殊共鳴5種の効果と演出を刷新。",
      "◆ 国家方針と武器分岐",
      "全8武器に各16ルートを追加。国家方針は5種類から選べます。",
      "◆ 特殊共鳴　第一弾",
      "進化スキル2つで自動発動する共鳴を5種類追加。一時停止から条件を確認できます。",
      "◆ EXボス強化",
      "悪魔的コンビEXに分裂する紙片、ヒュドラEXに追尾光線と7方向の毒ブレスを追加。"
    ])note(line);
  };
  ui["orders-close"].onclick=()=>panel.close();
  save();
}
function labPresets(){
  const box=ui["lab-presets"],list=ui["lab-skills"];
  box.replaceChildren();
  const rows=Array.from(list.children);
  const refresh=()=>{
    const levels=labLevels();
    for(const [j,b] of Array.from(box.children).entries()){
      const ids=resonances[j]?.ids||resonances.flatMap(r=>r.ids);
      b.setAttribute("aria-pressed",String(ids.every(i=>levels[i].attack===5&&levels[i].support===5)));
    }
  };
  for(const r of [...resonances,{ids:resonances.flatMap(r=>r.ids),name:"全共鳴"}]){
    const b=button(r.name,"tool",()=>{
      const on=b.getAttribute("aria-pressed")==="true";
      for(const i of r.ids){
        for(const select of rows[i].querySelectorAll("select"))select.value=on?"0":"5";
        rows[i].dispatchEvent(new Event("change"));
      }
      refresh();
    });
    b.title=r.ids.map(i=>skillPairs[i].evolution).join(" × ");
    box.append(b);
  }
  list.onchange=refresh;
  list.onclick=refresh;
  refresh();
}
