"use strict";

const workshop = [
  ["steel", "焼けた鋼球", "圧延機", "赤熱鋼塊", "最寄りの敵に鋼球を飛ばし、炎上させる", "全ダメージ＋2%ずつ", "着弾時の爆発が広がる"],
  ["cloak", "雪中迷彩", "工兵の眼鏡", "白夜の幻影", "回避率＋6%ずつ", "雑魚に追加ダメージ", "回避すると周囲を攻撃"],
  ["ration", "配給チョコ", "工場の汽笛", "冬季配給箱", "最大HPの10%×Lvを回復。Lv.5で自動回復", "初期装備の攻撃本数を増やす", "自動回復が倍になる"],
  ["dog", "巡回犬", "休憩所", "電撃猟犬", "敵を追撃。Lv.3で2匹、Lv.5で3匹", "犬の体力を回復。Lv.5で持続回復", "電撃で足を鈍らせ、接触で毒を与える"],
  ["gear", "旋回歯車", "炊き出し", "回転圧砕機", "旋回する歯車で攻撃。接触した敵弾を45%で相殺", "0.5秒に1回、ボスの最大HPの0.5%×Lvを追加", "歯車が8個になり威力倍増。敵弾を45%で相殺"],
  ["ball", "反跳鉄球", "作業の律動", "暴走フライホイール", "画面の端で跳ね返る鉄球", "初期装備の攻撃間隔を短縮", "鉄球が加速して3個に増える"],
  ["coal", "石炭火鉢", "鉄道員の靴", "灼熱炉", "火鉢を設置。敵の接触か3秒後に爆発・炎上", "移動速度上昇。走ると衝撃波を放つ", "灼熱炉を2基設置。爆発範囲と炎上時間が増加"],
  ["dice", "真鍮のサイコロ", "幸運の硬貨", "勝負師の勲章", "会心ダメージ＋20%ずつ", "会心率＋4%ずつ", "会心ダメージがさらに倍増"],
  ["drain", "赤い徽章", "蓄電池", "赤星の勲章", "撃破時に最大HPのLv%回復（吸収と合計で毎秒3%まで）", "与ダメージの一部を吸収（撃破回復と合計で毎秒3%まで）", "撃破時の回復量が倍になる"],
  ["rail", "鉄道車輪", "絶縁線", "電動車輪", "左右に貫通する車輪を飛ばす", "命中時に敵を減速し、減速中の敵に追加ダメージ", "車輪が上下にも飛ぶ"],
  ["beam", "探照灯", "防寒外套", "極光照射", "ランダムな方向に貫通する光線", "最大HP＋100ずつ", "光線が敵を麻痺させる"],
  ["field", "蒸気圧場", "鋼板", "重力機関", "周囲の敵に毎秒ダメージ", "雑魚からの被ダメージを8%ずつ軽減", "半径＋25%。重力波で敵を押し返して減速"],
  ["pen", "製図鉛筆", "工業教本", "飛翔式削岩機", "距離320以内の最寄りの敵へ30度の範囲に1〜3本発射", "獲得経験値＋5%ずつ", "最寄りの敵へ4本ずつ高速連射。着弾時に爆発"],
  ["bell", "鐘楼の祈り", "守りの聖像", "黎明の鐘", "毎秒、失ったHPの1%×Lvを回復して小爆発（最大HPの4%まで）", "致命傷を受けた時に10%×Lvの確率で復活", "回復量が2倍、爆発の威力が8倍。回復上限は毎秒最大HPの4%"],
  ["union", "労働者の団結", "衛生班", "連帯の衝撃波", "攻撃が近くの別の敵にも伝わる", "回復効果を強化。最大2倍", "衝撃波が周囲の全員に伝わる"]
].map(([id, attack, support, evolution, attackEffect, supportEffect, effect]) =>
  ({ id, attack, support, evolution, attackEffect, supportEffect, effect }));

function initWorkshop(p) {
  p.gear = Object.fromEntries(workshop.map((pair, i) => [pair.id, p.skills[i + 4]]));
  p.timers = {};
  p.pet = { x: p.x, y: p.y, hp: 100, revive: 0 };
  p.travel = 0;
  run.effects = [];
  run.embers = [];
  run.tools = [];
  run.decals = [];
}

function restoreHp(p, amount, limit = Infinity, item = false) {
  if (p.hp<=0 || (!item && (run.finale || run.guard || run.enemies.some(e=>e.type.skill==="mince"&&e.hp>0) || legendActive()))) return;
  const support = p.gear.union.support;
  const multiplier = support === 5 ? 2 : 1 + Math.max(0, support - 1) * .2;
  p.hp = Math.min(p.maxHp, p.hp + Math.min(limit, amount * multiplier * (1+(run.op?.stats?.heal||0))));
}

function rationHeal(p, amount) {
  workshopMark("ration", p.x - 25, p.y);
  restoreHp(p, amount);
}

function upgradeWorkshop(p, pair, kind) {
  const gear = p.gear[pair.id];
  if (kind === "attack" && pair.id === "ration") rationHeal(p, p.maxHp * gear.attack / 10);
  if (kind !== "support") return;
  if (pair.id === "dog") for (const dog of patrol(p)) if (dog.hp > 0) dog.hp = 100;
  if (pair.id === "coal") p.speed += 12;
  if (pair.id === "beam") {
    p.maxHp += 100;
    p.hp += 100;
  }
}

function blast(center, radius, damage, burn = 0, color = "#ff9b50", weapon="その他") {
  cancelSmallShots({},shot=>distance(center,shot)<=radius+shot.radius);
  run.effects.push({ x: center.x, y: center.y, radius, color, burn, life: .3 });
  for (const enemy of run.enemies) {
    if (enemy.hp <= 0 || distance(center, enemy) > radius + enemy.type.size) continue;
    hitEnemy(enemy,damage,radius>=120?"blast":"",weapon);
    if (burn) enemy.burn = Math.max(enemy.burn || 0, burn);
  }
}

function patrol(p) {
  const count = Math.min(3, 1 + Math.floor(((p.gear.dog.attack || 1)-1) / 2));
  const pack = p.pet.companions ||= [];
  while (pack.length < count-1) pack.push({x:p.x,y:p.y,hp:100,revive:0});
  return [p.pet,...pack.slice(0,count-1)];
}

// Keep assignments across distance-order changes without retaining defeated enemies.
const patrolLocks=new WeakMap();
function assignPatrol(pack,targets,p){
  const active=pack.filter(d=>d.hp>0);
  const used=new Set();
  const assigned=new Map();
  for(const dog of active){
    const old=patrolLocks.get(dog);
    if(old && targets.includes(old) && !used.has(old) && distance(old,p)<420){
      assigned.set(dog,old);
      used.add(old);
    }
  }
  for(const dog of active){
    if(assigned.has(dog))continue;
    let best,score=Infinity;
    for(const e of targets){
      if(used.has(e) && used.size<targets.length)continue;
      const cost=distance(dog,e)+distance(p,e)*.65;
      if(cost<score){best=e;score=cost}
    }
    if(best){
      used.add(best);
      assigned.set(dog,best);
    }
  }
  for(const dog of pack)patrolLocks.set(dog,assigned.get(dog));
  return assigned;
}

// Closest point along the relative path catches crossings between frames.
function cancelWithGear(item,wheel,index,dt){
  const vx=(wheel.x-item.x)/(dt||1),vy=(wheel.y-item.y)/(dt||1);
  const bit=1<<index;
  for(let i=run.threats.length-1;i>=0;i--){
    const shot=run.threats[i];
    if(shot.piercing || shot.delay>0 || shot.life<=0 || (shot.gearChecks & bit))continue;
    const x=shot.x-item.x,y=shot.y-item.y;
    const dx=shot.vx-vx,dy=shot.vy-vy;
    const t=clamp(-(x*dx+y*dy)/(dx*dx+dy*dy||1),0,dt);
    if((x+t*dx)**2+(y+t*dy)**2>(shot.radius+12)**2)continue;
    shot.gearChecks=(shot.gearChecks||0)|bit;
    if(Math.random()>=.65)continue;
    run.threats.splice(i,1);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      run.particles.push({x:item.x+vx*t,y:item.y+vy*t,vx:95*Math.cos(a),vy:95*Math.sin(a),life:.16,color:j%2?"#ffcf56":"#fffbe4"});
    }
  }
}

function swordStrike(p,enemies,nearest,ready,haste){
  const g=p.gear;
  const reach = 82 + 12 * p.skills[0].attack;
  if (p.sword && p.skills[0].attack && nearest && distance(nearest, p) <= reach + nearest.type.size && ready("sword", attackInterval(p,haste))) {
    const extra = g.ration.support === 5 ? 7 : g.ration.support;
    const count = (p.skills[0].evolved ? 5 : 1) + extra;
    const dance = p.skills[0].evolved;
    const struck = new Set();
    const aim = Math.atan2(nearest.y - p.y, nearest.x - p.x);
    if (dance) run.effects.push({x:p.x, y:p.y, dance:true, aim, reach, life:danceDuration});
    for (let i = 0; i < count; i++) {
      const angle = aim + i * 2 * Math.PI / count;
      cancelSmallShots(struck,shot=>{
        const dx=shot.x-p.x,dy=shot.y-p.y;
        const along=dx*Math.cos(angle)+dy*Math.sin(angle);
        return distance(p,shot)<=reach+shot.radius && along>=0 && Math.abs(dx*Math.sin(angle)-dy*Math.cos(angle))<=along*1.15+shot.radius;
      });
      if (!dance) run.effects.push({ x: p.x, y: p.y, angle, reach, life: .24 });
      for (const enemy of enemies) {
        const dx = enemy.x - p.x, dy = enemy.y - p.y;
        const along = dx * Math.cos(angle) + dy * Math.sin(angle);
        const across = Math.abs(dx * Math.sin(angle) - dy * Math.cos(angle));
        if (struck.has(enemy) || distance(p, enemy) > reach + enemy.type.size) continue;
        if (along >= 0 && across <= along * 1.15 + enemy.type.size) {
          struck.add(enemy);
          hitEnemy(enemy, (p.power + 2 * combatLevel(p)) * (p.buff > 0 ? 1.5 : 1),"","sword");
        }
      }
    }
  }
}
function extraAttacks(hero,dt,enemies,nearest,haste){
  for(let i=extraStart;i<hero.skills.length;i++){
    const skill=hero.skills[i];
    if(!skill.attack)continue;
    const id=extraId(i,hero.weapon);
    const timers=skill.timers??={};
    for(const key in timers)timers[key]-=dt;
    function ready(key,delay){
      if(timers[key]>0)return false;
      timers[key]=delay;attackSound(key==="starter"?id:key);return true;
    }
    // A weapon owns its cooldowns and combos, but shares the hero's stats and life.
    const p=Object.create(hero);
    Object.assign(p,{weapon:id,sword:id==="sword",skills:[skill],timers,
      power:20+(skill.attack-1)*7,rate:.71*.85**skill.support,
      shot:skill.shot||0,combo:skill.combo||0,strikeHand:skill.hand||1});
    if(id==="crystal"){shootCrystal(p,dt);skill.shot=p.shot}
    else if(id==="sword")swordStrike(p,enemies,nearest,ready,haste);
    else if(id==="spear"||id==="fist"){
      strikeStarter(p,enemies,nearest,ready,haste);
      if(Object.hasOwn(p,"hp"))hero.hp=p.hp;
      skill.combo=p.combo;skill.hand=p.strikeHand;
    }else swingStarter(p,enemies,ready,haste);
  }
}
function tickWorkshop(p, dt, moved) {
  const g = p.gear;
  const enemies = run.enemies.filter(e => e.hp > 0);
  function nearestLiving(){
    let best,range=Infinity;
    for(const e of enemies){
      if(e.hp<=0)continue;
      const d=(e.x-p.x)**2+(e.y-p.y)**2;
      if(d<range){range=d;best=e}
    }
    return best;
  }
  const nearest=nearestLiving();
  const oldWheels=g.gear.attack ? run.decals.filter(d=>d.id==="gear") : [];
  run.decals = [];
  run.embers = run.embers.filter(patch => run.t - patch.start < 1.6);
  const impacts=[];
  run.effects=run.effects.filter(effect=>{
    effect.life-=dt;
    if(effect.move==="hammer"&&effect.damage&&!effect.landed&&effect.duration-effect.life>=effect.drop){
      effect.landed=true; impacts.push(effect);
    }
    return effect.life>0;
  });
  if(impacts.length){
    sample("boom",.13,.13,.85);
    for(const fx of impacts)cancelSmallShots(impacts,s=>distance(fx,s)<=fx.radius+s.radius);
    for(const e of run.enemies){
      if(e.hp<=0||e.air||e.reveal>0)continue;
      const fx=impacts.find(a=>distance(a,e)<=a.radius+e.type.size);
      if(!fx)continue;
      hitEnemy(e,fx.damage,"blast","hammer");
      if(fx.up)e.slow=Math.max(e.slow||0,1.5);
    }
  }
  for (const id in p.timers) p.timers[id] -= dt;
  function ready(id, seconds) {
    if (p.timers[id] > 0) return false;
    p.timers[id] = seconds;
    attackSound(id==="starter"?p.weapon:id);
    return true;
  }
  function launch(id, angle, speed, damage, target = null) {
    run.tools.push({ id, x: p.x, y: p.y, angle, speed, damage, target, hits: new Set(), life: 3 });
  }
  const haste = heroHaste(p);
  tickArsenal(p,enemies,nearest,ready,haste);
  swordStrike(p,enemies,nearest,ready,haste);
  if(nearest)extraAttacks(p,dt,enemies,nearest,haste);
  if (g.ration.attack === 5 && ready("ration", 5)) rationHeal(p, p.maxHp * (g.ration.evolved ? .1 : .05) * marchRecovery(p));
  if (g.bell.attack && ready("bell", 1)) {
    const factor = g.bell.attack * (g.bell.evolved ? 2 : 1);
    const recovery=marchRecovery(p);
    restoreHp(p, (p.maxHp - p.hp) * .01 * factor * recovery, p.maxHp * .04 * recovery);
    blast(p, 70, rewardPower(p,2.5) * p.hp * (g.bell.evolved ? .04 : .01) * factor, 0, "#ffe19d","bell");
  }
  if (g.field.attack && !resonating(p,2) && ready("field", 1)) {
    const up=g.field.evolved, radius=85*(up?1.25:1);
    cancelSmallShots({},shot=>distance(p,shot)<=radius+shot.radius);

    for(const e of enemies)if(distance(p,e)<=radius+e.type.size){
      hitEnemy(e,rewardPower(p,1.4)*combatLevel(p)*g.field.attack,"","field");
      if(up){
        e.slow=Math.max(e.slow||0,1.2);
        const a=Math.atan2(e.y-p.y,e.x-p.x);
        e.repulse={x:Math.cos(a),y:Math.sin(a),age:0,delay:.18*Math.min(1,distance(p,e)/radius)};
      }
    }
  }
  if(g.field.evolved)for(const e of enemies){
    const force=e.repulse;
    if(!force)continue;
    if(e.dummy||e.cast||e.jump||e.claw||e.charge>0){delete e.repulse;continue}
    const curve=age=>1-(1-clamp((age-force.delay)/.24,0,1))**3;
    const push=(curve(force.age+dt)-curve(force.age))*(e.type.boss?12:54);
    e.x=fieldBound(e.x+force.x*push,arena.x);
    e.y=fieldBound(e.y+force.y*push,arena.y);
    force.age+=dt;
    if(force.age>=force.delay+.24)delete e.repulse;
  }
  if (g.coal.support) {
    p.travel += moved;
    if (p.travel >= 650) {
      p.travel = 0;
      blast(p, 95, 10 * g.coal.support*rewardPower(p),0,undefined,"coal");
    }
  }
  if (nearest && g.steel.attack && ready("steel", 1.45)) launch("steel", 0, 390, 10 * g.steel.attack*rewardPower(p), nearest);
  if(!resonating(p,1))tickBraziers(p,enemies,nearest,ready,dt);
  if (g.rail.attack && !resonating(p,3) && ready("rail", 1.6)) {
    const directions = g.rail.evolved ? [0, Math.PI, Math.PI / 2, -Math.PI / 2] : [0, Math.PI];
    for (const angle of directions) launch("rail", angle, 200 + 45 * g.rail.attack, 40 * g.rail.attack*rewardPower(p));
  }
  if(g.pen.attack && !(p.timers.pen>0)){
    const target=nearestLiving();
    if(target && distance(p,target)<=320){
      const aim=Math.atan2(target.y-p.y,target.x-p.x);
      const up=g.pen.evolved;
      const count=up?4:1+Math.floor((g.pen.attack-1)/2);
      p.timers.pen=up ? .115 : 1.32-.17*g.pen.attack;
      for(let i=0;i<count;i++){
        const spread=((i+Math.random())/count-.5)*Math.PI/6;
        launch("pen",aim+spread,up?650:510,rewardPower(p,1.6)*(up?11:13*g.pen.attack));
        const pencil=run.tools.at(-1);
        pencil.jitter=spread;
      }
    }
  }
  if (nearest && g.beam.attack && ready("beam", 1.2)) {
    const angle = Math.atan2(nearest.y - p.y, nearest.x - p.x) + (Math.random() - .5) * .18;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    cancelAlong({x:p.x+dx*950,y:p.y+dy*950},p.x,p.y,12);
    run.effects.push({ x: p.x, y: p.y, end: { x: p.x + dx * 950, y: p.y + dy * 950 }, color: "#81f7ff", life: .22 });
    for (const e of enemies) {
      const x = e.x - p.x, y = e.y - p.y;
      if (x * dx + y * dy > 0 && Math.abs(x * dy - y * dx) < 12 + e.type.size) {
        hitEnemy(e, 25 * g.beam.attack*rewardPower(p),"","beam");
        if (g.beam.evolved) e.slow = 3;
      }
    }
  }
  const gears = g.gear.evolved ? 8 : g.gear.attack;
  for (let i = 0; i < gears; i++) {
    const angle = 3 * run.t + 2 * Math.PI * i / gears;
    const wheel = { x: p.x + Math.cos(angle) * 60, y: p.y + Math.sin(angle) * 60, id: "gear" };
    cancelWithGear(oldWheels.length===gears ? oldWheels[i] : wheel,wheel,i,dt);
    run.decals.push(wheel);
    for (const e of enemies) {
      if (distance(wheel, e) < 9 + e.type.size && !(e.gearUntil > run.t)) {
        hitEnemy(e, g.gear.attack * (g.gear.evolved ? 6 : 3)*rewardPower(p,3.5),"","gear");
        e.gearUntil = run.t + .25;
      }
    }
  }
  const shiba=resonating(p,5);
  if (g.dog.attack) {
    const pack = patrol(p);
    const targets = enemies.filter(e=>e.hp>0);
    for (const [i,dog] of pack.entries()) {
      const timer = "dog"+i;

      if (dog.hp <= 0) {
        dog.revive = Math.max(0, dog.revive - dt);
        if (dog.revive === 0) {
          Object.assign(dog, {hp:100, x:p.x, y:p.y});
          p.timers[timer] = .35;
        }
      } else if (g.dog.support === 5) dog.hp = Math.min(100, dog.hp + dt * 2);
    }
    const assigned=shiba?null:assignPatrol(pack,targets,p);
    for(const [i,dog] of pack.entries()){
      if(dog.hp>0){
        if(shiba){shibaPack.tick(p,dog,i,enemies,dt);continue}
        const timer="dog"+i;
        const nearest=assigned.get(dog);
        const anchor = nearest || p;
        const angle = i*2*Math.PI/pack.length + .35;
        const range = nearest ? 17 : 36;
        const target = {x:anchor.x+Math.cos(angle)*range,y:anchor.y+Math.sin(angle)*range};
        const step = Math.min(1, dt * 250 / Math.max(1, distance(dog, target)));
        dog.x += (target.x - dog.x) * step;
        dog.y += (target.y - dog.y) * step;
        run.decals.push({ x: dog.x, y: dog.y, id: "dog", face: anchor.x < dog.x ? -1 : 1 });
        if (nearest && distance(dog, nearest) < 20 && nearest.hp>0 && ready(timer, .55)) {
          run.effects.push({bite:true,x:nearest.x,y:nearest.y,life:.2,angle,up:g.dog.evolved});
          dog.hp = Math.max(0, dog.hp - 2);
          if (!dog.hp) dog.revive = 10;
          cancelSmallShots({},shot=>distance(dog,shot)<=20+shot.radius);
          hitEnemy(nearest, (combatLevel(p) + g.dog.attack) * (g.dog.evolved ? 3 : 1),"","dog");
          if (g.dog.evolved) {
            nearest.slow = 2;
            nearest.poisonUntil = run.t + 1;
            run.spells.push(makeBolt({x: dog.x, y: dog.y - 90}, nearest, true));
          }
        }
      }
    }
  }
  const balls = shiba ? 0 : g.ball.evolved ? 3 : g.ball.attack ? 1 : 0;
  while (run.tools.filter(item => item.id === "ball").length < balls) launch("ball", Math.random() * 6.28, g.ball.evolved ? 410 : 260, 0);
  run.tools = run.tools.filter(item => {
    const bouncing = item.id === "ball";
    if(shiba&&bouncing)return false;
    const oldX=item.x,oldY=item.y;
    if (item.id !== "pen" && item.target?.hp > 0) item.angle = Math.atan2(item.target.y - item.y, item.target.x - item.x);
    item.x += Math.cos(item.angle) * item.speed * dt;
    item.y += Math.sin(item.angle) * item.speed * dt;
    if (bouncing) {
      const x = clamp(item.x, p.x - width / 2 + 12, p.x + width / 2 - 12);
      const y = clamp(item.y, p.y - height / 2 + 12, p.y + height / 2 - 12);
      if (x !== item.x || y !== item.y) item.hits.clear();
      if (x !== item.x) item.angle = Math.PI - item.angle;
      if (y !== item.y) item.angle = -item.angle;
      item.x = x;
      item.y = y;
    }
    cancelAlong(item,oldX,oldY,bouncing?12:9);
    for (const e of enemies) {
      if (e.hp <= 0 || item.hits.has(e) || distance(e, item) > (bouncing ? 12 : 9) + e.type.size) continue;
      item.hits.add(e);
      hitEnemy(e, bouncing ? combatLevel(p) * g.ball.attack*rewardPower(p,1.25) : item.damage,"",item.id);
      if (item.id === "steel") {
        blast(item, g.steel.evolved ? 105 : 54, 12 * g.steel.attack*rewardPower(p), 4,undefined,"steel");
        if (g.steel.evolved) run.embers.push({x:item.x, y:item.y, start:run.t});
      }
      if (item.id === "pen" && g.pen.evolved) blast(item, 54, item.damage*.35,0,undefined,"pen");
      if (!bouncing && item.id !== "rail") return false;
    }
    return bouncing || (item.life -= dt) > 0;
  });
}

const danceDuration = .46;
function drawStarDance(e) {
  const elapsed = danceDuration - e.life;
  const r = e.reach;
  ctx.save();
  ctx.translate(Math.round(e.x), Math.round(e.y));
  impactRays(0,0,r*.8,elapsed/danceDuration,"#ff5a36",10,elapsed*3);
  function flare(x, y, s) {
    plot(x,y,3*s,15*s,"#ff5425");
    plot(x,y,15*s,3*s,"#ffac33");
    plot(x,y,2*s,10*s,"#ffffcf");
    plot(x,y,10*s,2*s,"#ffffcf");
    plot(x,y,5*s,5*s,"#fffde8");
  }

  // Sample a tapered arc on a pixel grid. The leading edge races ahead of the tail.
  function cut(angle, bend, t, finish) {
    if (t < 0 || t >= 1) return;
    const head = 1 - Math.pow(1 - Math.min(1,t / .48), 3);
    const tail = Math.pow(Math.max(0,(t-.22)/.78), 1.6);
    const length = r * (finish ? 1.13 : .94);
    const c = Math.cos(angle), s = Math.sin(angle);
    const alpha = Math.min(1,(1-t)*1.85);
    const sign = Math.sign(bend);
    const steps = Math.max(1, Math.ceil(length * (head-tail)));
    for (let j=0; j<=steps; j++) {
      const f = j / steps, u = tail + (head-tail)*f;
      const along = (2*u-1)*length;
      const across = bend * r * (4*u*(1-u) - .36);
      const x = along*c - across*s, y = along*s + across*c;
      const taper = Math.pow(Math.sin(Math.PI*f),.68);
      const w = (finish ? 14 : 7) * taper;
      ctx.globalAlpha = alpha;
      const stripe = (offset,size,color) => {
        const px = Math.round((x-s*offset*sign)/2)*2;
        const py = Math.round((y+c*offset*sign)/2)*2;
        plot(px,py,size,size,color);
      };
      if (w > 3) stripe(-w*1.45, 3, "#f1313a");
      stripe(-w*.48, 4+2*Math.round(w*.66), "#bf1637");
      stripe(0, 4+2*Math.round(w*.46), "#ff5424");
      stripe(w*.31, 4+2*Math.round(w*.28), "#ffb329");
      stripe(w*.55, 2+2*Math.round(w*.15), "#fffce0");
    }
    const x = (2*head-1)*length, y = bend*r*(4*head*(1-head)-.36);
    const hx = x*c-y*s, hy = x*s+y*c;
    ctx.globalAlpha = alpha;
    flare(hx,hy,finish ? 2 : 1);
    for (let j=-2; j<=2; j++) {
      const ray = angle + j*.54, dist = t*(finish ? 49 : 28)*(1-.16*(j&1));
      const dx = Math.cos(ray), dy = Math.sin(ray);
      pixelLine(hx+dx*dist,hy+dy*dist,hx+dx*(dist+7),hy+dy*(dist+7),j%2 ? "#ff643b" : "#ffe177",3);
    }
  }

  // Two quick five-point passes, a short hold, then a crossing finisher.
  for (let i=0; i<10; i++) {
    const angle = e.aim + i*Math.PI*.8 + (i>=5 ? .39 : 0);
    cut(angle, (i%2 ? -1 : 1)*(.28+.08*(i%3)), (elapsed-i*.018)/.119, false);
  }
  const t = (elapsed-.286)/.174;
  if(t>0){
    for(const side of [-1,1]){
      cut(e.aim+side*.88,side*.32,(t-.19)/.81,false);
    }
    impactRays(0,0,r*t,t,"#ffcd54",12,e.aim);
  }
  cut(e.aim-.66,.16,t,true);
  cut(e.aim+.66,-.16,(t-.1)/.9,true);
  if (t>0 && t<1) {
    ctx.globalAlpha = Math.min(.94, (1-t)*1.45);
    for (let i=0;i<5;i++) {
      const a = i*Math.PI*.4-Math.PI/2, b = a+Math.PI*.8;
      const radius = r*(.68+.32*(1-(1-t)**3));
      const x = radius*Math.cos(a), y = radius*Math.sin(a);
      pixelLine(x,y,radius*Math.cos(b),radius*Math.sin(b),"#ff5834",3);
      flare(x,y,1);
    }
  }
  ctx.restore();
}

function drawSteelArc(effect) {
  const progress = 1 - effect.life / .24;
  const sweep = effect.angle + (progress - .5) * .85;
  impactRays(effect.x+Math.cos(sweep)*effect.reach,effect.y+Math.sin(sweep)*effect.reach,progress*16,progress,"#ff9242",5,sweep);
  ctx.save();
  ctx.globalAlpha = Math.min(1, effect.life * 9);
  for (let i = -16; i <= 16; i++) {
    const angle = sweep + i * .055;
    const thickness = 1 - Math.abs(i) / 17;
    const radius = effect.reach - 6 + 6 * thickness;
    const x = Math.cos(angle), y = Math.sin(angle);
    const inner = radius - 15 * thickness;
    pixelLine(effect.x + inner * x, effect.y + inner * y,
      effect.x + radius * x, effect.y + radius * y, "#da4931", 3);
    pixelLine(effect.x + (radius - 7 * thickness) * x, effect.y + (radius - 7 * thickness) * y,
      effect.x + radius * x, effect.y + radius * y, "#ffcd62", 3);
    ctx.fillStyle = "#fff5cf";
    ctx.fillRect(Math.round(effect.x + radius * x), Math.round(effect.y + radius * y), 3, 3);
  }
  ctx.restore();
}


function workshopMark(id, x, y, target) {
  if (run.effects.length >= 60 || 0 < (run.player.timers["mark"+id] || 0)) return;
  run.player.timers["mark"+id] = .14;
  run.effects.push({mark:id, x, y, target, life:.42});
}

function plot(x,y,w,h,color) {
  ctx.fillStyle=color;
  ctx.fillRect(Math.round(x-w/2),Math.round(y-h/2),w,h);
}

function stamp(id,x,y) {
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(skillTile(id,false,run.player.gear[id].evolved),Math.round(x)-12,Math.round(y)-12);
  ctx.restore();
}

function drawMachine(item) {
  if(item.shiba)return shibaPack.draw(item);
  const {x,y,id,angle}=item;
  const gold=run.player.gear[id].evolved;
  const light=gold?"#ffdb68":"#b9eeff", dark="#23223a", white="#fff8dc";
  const spin=run.t*7;
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  if(id==="dog"){
    ctx.scale(item.face,1);
    if(gold){
      forkFlash(-6,-4,3.4+Math.sin(spin)*.3,21,"#4488ff");
      plot(0,-16,8,2,"#93ffff");
    }
    const stride=Math.sin(run.t*22)*3;
    const fur=gold?"#587197":"#a65a36";
    for(const i of [-1,1]){
      plot(i*6-stride,6,4,8,dark);
      plot(i*6+stride,6,4,9,fur);
      plot(i*6+stride+1,10,5,2,white);
    }
    ctx.translate(0,-Math.round(Math.abs(stride)));
    pixelLine(-7,0,-15,-6+stride,fur,5);
    plot(-1,0,20,11,fur); plot(-2,-3,14,6,dark);
    plot(7,-5,11,14,fur); plot(5,-13,5,6,dark);
    plot(6,-15,3,5,dark); plot(12,-3,9,5,white);
    plot(16,-5,4,3,dark); plot(10,-8,3,3,gold?"#68ffff":dark);
    plot(6,0,10,3,gold?"#50ffff":"#ff3835"); plot(8,3,3,3,"#ffce50");
    if(gold) pixelLine(-11,-6,-6,-10+stride,"#85ffff",2);
  } else if(id==="pen"){
    ctx.rotate(angle);
    if(gold && item.life>2.92)plot(-28,0,23,3,"#ffcb58");
    for(let i=0;i<5;i++) plot(-22-i*6,Math.sin(spin+i)*3+(item.jitter||0)*i*6,4,3,gold?light:"#ff9779");
    plot(-9,0,22,7,dark); plot(-9,0,19,5,"#e99a35");
    plot(-9,-2,18,2,white); plot(-18,0,4,6,"#e54d45");
    if(gold) for(let i=0;i<4;i++) plot(-12+i*4,0,3,12-i*2,i%2?white:light);
    plot(1,0,5,5,white); plot(4,0,3,3,dark);
  } else if(id==="steel"||id==="ball"){
    const hot=id==="steel";
    for(let i=0;i<3;i++){const a=spin*2+i*2.094;plot(Math.cos(a)*16,Math.sin(a)*16,4,4,hot?"#ffba34":light)}
    if (!hot) ctx.scale(1.33,1.33);
    ctx.rotate(angle);
    for(let i=6;i>0;i--){
      ctx.globalAlpha=(7-i)/8;
      plot(-i*5,Math.sin(i+spin*2)*i*.65,9,14-i*2,hot?"#ff4925":light);
    }
    ctx.globalAlpha=1;
    plot(0,0,18,12,dark); plot(0,0,12,18,dark);
    plot(0,0,14,10,hot?"#ff5122":"#50679b");
    plot(0,0,10,14,hot?"#ff9825":"#819bc8");
    plot(1,-1,8,8,hot?"#ffe564":light); plot(3,-3,4,4,white);
    if(gold) impactRays(0,0,12,.65,hot?"#ff641f":"#ffc441",5,spin);
    if(gold) pixelRing(0,0,10,"#ffcb53",2);
  } else {
    const gear=id==="gear";
    ctx.rotate(spin*(gear?1:-1));
    for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);pixelLine(14,0,11,-8,gear?"#ffb643":light,2)}
    pixelRing(0,0,9,dark,4);
    pixelRing(0,0,8,gear?"#e78b38":light,3);
    for(let i=0;i<8;i++){
      ctx.rotate(Math.PI/4);
      plot(5,0,7,2,gear?"#b65c2f":"#8697bc");
      if(gear) plot(10,0,5,5,light);
      else if(gold) plot(12,0,3,3,"#7fffff");
    }
    plot(0,0,9,9,dark); plot(0,0,5,5,gold?white:"#ff5835");
  }
  ctx.restore();
}

// Keep residual flames behind enemies and projectiles.
function drawSteelEmbers() {
  if (!run.embers.length) return;
  ctx.save();
  for (const patch of run.embers) {
    const age = run.t - patch.start;
    const fade = Math.min(1, age * 7, (1.6 - age) * 1.7);
    ctx.globalAlpha = fade * .8;
    const frame = Math.floor(age * 12);
    for (let i=0; i<19; i++) {
      const a = i * 2.4, r = 16 * Math.sqrt(i);
      const x = Math.round(patch.x + Math.cos(a)*r);
      const y = Math.round(patch.y + Math.sin(a)*r*.72);
      const phase = frame*.78 + i*3.7;
      const h = 2*Math.round((8 + 4*Math.sin(phase) + (i%3)*2)*fade);
      const lean = Math.round(Math.sin(phase*.65)*3);
      plot(x,y,16,5,"#8e291e");
      plot(x,y-2,12,4,"#f44a1c");
      plot(x+lean,y-h*.5,7,h,"#ff641b");
      plot(x+lean*2,y-h,3,5,"#ff922d");
      plot(x,y-h*.25,4,h*.5+2,"#ffdb66");
      const rise = (age*32 + i*11) % 28;
      if (i%3 === 0) plot(x+lean+rise*.24,y-h-rise,2,3,"#ffc454");
    }
  }
  ctx.restore();
}

// Short, deterministic rays keep the silhouette stable between frames.
function impactRays(x,y,r,t,color,count=8,phase=0) {
  const length = Math.max(2,Math.round(13*(1-t)));
  for(let i=0;i<count;i++){
    const a=phase+i*2*Math.PI/count;
    const u=Math.cos(a),v=Math.sin(a),d=r+(i%3)*3;
    const px=x+d*u,py=y+d*v;
    pixelLine(px,py,px+u*length,py+v*length,color,3);
    plot(px,py,3,3,"#fff9da");
  }
}

function forkFlash(x,y,a,r,c){
  const u=Math.cos(a),v=Math.sin(a);
  let px=x,py=y;
  for(const [f,w] of [[.36,.12],[.49,-.09],[.74,.05],[1,-.14]]){
    const qx=x+r*(u*f-v*w),qy=y+r*(v*f+u*w);
    pixelLine(px,py,qx,qy,c,5);
    pixelLine(px,py,qx,qy,"#fffaff",2);
    px=qx;py=qy;
  }
}

function drawBite(e){
  const t=1-e.life/.2, tint=e.up?"#44caff":"#ff7846";
  ctx.save();
  ctx.translate(e.x,e.y);
  ctx.rotate(e.angle);
  ctx.globalAlpha=Math.min(1,e.life*12);
  for(const side of [-1,1]){
    const gap=3+16*Math.max(0,1-t*3);
    for(let i=-1;i<=1;i++){
      const x=i*9,y=side*(gap+Math.abs(i)*3);
      pixelLine(x-3,y+side*7,x,y,tint,5);
      pixelLine(x-2,y+side*5,x,y,"#fffadc",2);
    }
  }
  if(e.up) for(let i=0;i<3;i++) forkFlash(0,0,2.094*i+t,20+t*18,tint);
  if(t>.25)impactRays(0,0,t*24,t,tint,5);
  ctx.restore();
}

function drawWorkshop() {
  const g=run.player.gear;
  for(const e of run.effects){
    const {x,y,life,color,mark}=e;
    if(e.shibaBurst){if(showEffects)shibaImpact(x,y,life);continue}
    if(e.bite){drawBite(e);continue;}
    if(!showEffects && !(e.angle!==undefined||["spear","fist","axe","hammer","scythe"].includes(e.move)))continue;
    if(e.move){ drawArsenal(e); continue; }
    if(e.dance){ drawStarDance(e); continue; }
    if(e.angle!==undefined){drawSteelArc(e);continue;}
    ctx.save();
    ctx.globalAlpha=Math.min(1,life*6);
    if(mark){
      const t=1-life/.42;
      const tx=e.target?x+(e.target.x-x)*t:x;
      const ty=e.target?y+(e.target.y-y)*t-18*Math.sin(t*Math.PI):y-15-20*t;
      if(mark==="union") pixelLine(x,y,e.target.x,e.target.y,"#ff9060",3);
      else stamp(mark,tx,ty);
    } else if(e.end){
      const tint=g.beam.evolved?"#91ffbe":color;
      const dx=e.end.x-x,dy=e.end.y-y;
      if(g.beam.evolved) for(let j=0;j<10;j++){
        const u=j/10,v=(j+1)/10;
        const wave=k=>.026*Math.sin(13*k-run.t*18);
        pixelLine(x+dx*u-dy*wave(u),y+dy*u+dx*wave(u),x+dx*v-dy*wave(v),y+dy*v+dx*wave(v),"#52efaa",3);
      }
      for(let i=0;i<6;i++){
        const u=(i/6+run.t*2)%1;
        plot(x+dx*u,y+dy*u,5,12,tint);
      }
      for(const side of [-1,1])
        pixelLine(x,y,e.end.x-side*dy*.014,e.end.y+side*dx*.014,tint,3);
      ctx.globalAlpha*=.24;
      pixelLine(x,y,e.end.x,e.end.y,tint,18);
      ctx.globalAlpha=Math.min(1,life*8);
      pixelLine(x,y,e.end.x,e.end.y,"#fffde3",5);
    } else {
      const t=1-life/.3, r=e.radius*(1-(1-t)**2);
      const bell=color==="#ffe19d", fire=e.burn>0;
      impactRays(x,y,r,t,color,bell?6:9,t*.55);
      if((bell&&g.bell.evolved)||(fire&&e.radius>=100)){
        const tint=bell?"#fff597":"#ff671b";
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4+t*.45;
          const sx=x+Math.cos(a)*r*.8,sy=y+Math.sin(a)*r*.8;
          pixelLine(sx,sy,sx,sy-26*(1-t),tint,5);
          plot(sx,sy-26*(1-t),9,3,"#fffadb");
        }
      }
      if(bell) stamp("bell",x+28,y-16-14*t);
      pixelRing(x,y,r,color,3);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6, u=Math.cos(a),v=Math.sin(a);
        const px=x+r*u,py=y+r*v;
        if(fire){
          const h=(1-t)*(15+i%3*9);
          plot(px,py-h/2,9,h+3,"#f34124");
          plot(px,py-h/3,5,h*.65+2,"#ffda51");
          plot(px,py-h-6,3,3,"#fff8bd");
        } else if(bell){
          plot(px,py,3,11,color);plot(px,py,7,3,"#fffcd4");
        } else pixelLine(px,py,px-10*u,py-10*v,"#fff1bd",3);
      }
    }
    ctx.restore();
  }
  if(!showEffects)return;
  for(const item of run.tools) drawMachine(item);
  for(const item of run.decals) drawMachine(item);
}
