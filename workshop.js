"use strict";

const workshop = [
  ["steel", "焼けた鋼球", "圧延機", "赤熱鋼塊", "最寄りの敵に鋼球を飛ばし、炎上させる", "全ダメージ＋2%ずつ", "着弾時の爆発が広がる"],
  ["cloak", "雪中迷彩", "工兵の眼鏡", "白夜の幻影", "回避率＋6%ずつ", "雑魚に追加ダメージ", "回避すると周囲を攻撃"],
  ["ration", "配給チョコ", "工場の汽笛", "冬季配給箱", "最大HPの10%×Lvを回復。Lv.5で自動回復", "初期装備の攻撃本数を増やす", "自動回復が倍になる"],
  ["dog", "巡回犬", "休憩所", "電撃猟犬", "敵を追って攻撃する相棒", "犬の体力を回復。Lv.5で持続回復", "電撃で足を鈍らせ、接触で毒を与える"],
  ["gear", "旋回歯車", "炊き出し", "回転圧砕機", "周囲を回る歯車が敵を削る", "ボスに最大HPに応じた追加ダメージ", "歯車が8個になり威力倍増"],
  ["ball", "反跳鉄球", "作業の律動", "暴走フライホイール", "画面の端で跳ね返る鉄球", "初期装備の攻撃間隔を短縮", "鉄球が加速して3個に増える"],
  ["coal", "石炭火鉢", "鉄道員の靴", "灼熱炉", "敵の足元で爆発し、火傷を与える", "移動速度上昇。走ると衝撃波を放つ", "爆発が大きくなり炎上が長続きする"],
  ["dice", "真鍮のサイコロ", "幸運の硬貨", "勝負師の勲章", "会心ダメージ＋20%ずつ", "会心率＋4%ずつ", "会心ダメージがさらに倍増"],
  ["drain", "赤い徽章", "蓄電池", "赤星の勲章", "撃破時に最大HPのLv%回復", "与えたダメージの一部を吸収", "撃破時の回復量が倍になる"],
  ["rail", "鉄道車輪", "絶縁線", "電動車輪", "左右に貫通する車輪を飛ばす", "命中時に敵を減速し、減速中の敵に追加ダメージ", "車輪が上下にも飛ぶ"],
  ["beam", "探照灯", "防寒外套", "極光照射", "ランダムな方向に貫通する光線", "最大HP＋100ずつ", "光線が敵を麻痺させる"],
  ["field", "蒸気圧場", "鋼板", "重力機関", "周囲の敵に毎秒ダメージ", "被ダメージを8%ずつ軽減", "圧場内の敵を減速"],
  ["pen", "製図鉛筆", "工業教本", "飛翔式削岩機", "ランダムに鉛筆を飛ばす。Lvで連射速度上昇", "獲得経験値＋25%ずつ", "鉛筆が敵を追尾して着弾時に爆発"],
  ["bell", "鐘楼の祈り", "守りの聖像", "黎明の鐘", "毎秒、失ったHPの一部を回復して小爆発", "致命傷を受けた時に10%×Lvの確率で復活", "回復と爆発の威力が倍になる"],
  ["union", "労働者の団結", "衛生班", "連帯の衝撃波", "攻撃が近くの別の敵にも伝わる", "回復効果を強化。最大2倍", "衝撃波が周囲の全員に伝わる"]
].map(([id, attack, support, evolution, attackEffect, supportEffect, effect]) =>
  ({ id, attack, support, evolution, attackEffect, supportEffect, effect }));

function initWorkshop(p) {
  p.gear = Object.fromEntries(workshop.map((pair, i) => [pair.id, p.skills[i + 4]]));
  p.timers = {};
  p.pet = { x: p.x, y: p.y, hp: 100 };
  p.travel = 0;
  run.effects = [];
  run.tools = [];
  run.decals = [];
}

function restoreHp(p, amount) {
  const support = p.gear.union.support;
  const multiplier = support === 5 ? 2 : 1 + Math.max(0, support - 1) * .2;
  p.hp = Math.min(p.maxHp, p.hp + amount * multiplier);
}

function upgradeWorkshop(p, pair, kind) {
  const gear = p.gear[pair.id];
  if (kind === "attack" && pair.id === "ration") restoreHp(p, p.maxHp * gear.attack / 10);
  if (kind !== "support") return;
  if (pair.id === "dog") p.pet.hp = 100;
  if (pair.id === "coal") p.speed += 12;
  if (pair.id === "beam") {
    p.maxHp += 100;
    p.hp += 100;
  }
}

function blast(center, radius, damage, burn = 0, color = "#ff9b50") {
  run.effects.push({ x: center.x, y: center.y, radius, color, life: .3 });
  for (const enemy of run.enemies) {
    if (enemy.hp <= 0 || distance(center, enemy) > radius + enemy.type.size) continue;
    hitEnemy(enemy, damage);
    if (burn) enemy.burn = Math.max(enemy.burn || 0, burn);
  }
}

function tickWorkshop(p, dt, moved) {
  const g = p.gear;
  const enemies = run.enemies.filter(e => e.hp > 0);
  const nearest = enemies.slice().sort(byDistance)[0];
  run.decals = [];
  run.effects = run.effects.filter(effect => (effect.life -= dt) > 0);
  for (const id in p.timers) p.timers[id] -= dt;
  function ready(id, seconds) {
    if (p.timers[id] > 0) return false;
    p.timers[id] = seconds;
    return true;
  }
  function launch(id, angle, speed, damage, target = null) {
    run.tools.push({ id, x: p.x, y: p.y, angle, speed, damage, target, hits: new Set(), life: 3 });
  }
  const haste = Math.max(.25, 1 - .15 * g.ball.support);
  const reach = 82 + 12 * p.skills[0].attack;
  if (p.sword && nearest && distance(nearest, p) <= reach + nearest.type.size && ready("sword", p.rate * .8 * haste)) {
    const extra = g.ration.support === 5 ? 7 : g.ration.support;
    const count = (p.skills[0].evolved ? 5 : 1) + extra;
    const struck = new Set();
    const aim = Math.atan2(nearest.y - p.y, nearest.x - p.x);
    for (let i = 0; i < count; i++) {
      const angle = aim + i * 2 * Math.PI / count;
      run.effects.push({ x: p.x, y: p.y, angle, reach, life: .24 });
      for (const enemy of enemies) {
        const dx = enemy.x - p.x, dy = enemy.y - p.y;
        const along = dx * Math.cos(angle) + dy * Math.sin(angle);
        const across = Math.abs(dx * Math.sin(angle) - dy * Math.cos(angle));
        if (struck.has(enemy) || distance(p, enemy) > reach + enemy.type.size) continue;
        if (along >= 0 && across <= along * 1.15 + enemy.type.size) {
          struck.add(enemy);
          hitEnemy(enemy, (p.power + 2 * p.level) * (p.buff > 0 ? 1.5 : 1));
        }
      }
    }
  }
  if (g.ration.attack === 5 && ready("ration", 5)) restoreHp(p, p.maxHp * (g.ration.evolved ? .1 : .05));
  if (g.bell.attack && ready("bell", 1)) {
    const factor = g.bell.attack * (g.bell.evolved ? 2 : 1);
    restoreHp(p, (p.maxHp - p.hp) * .05 * factor);
    blast(p, 70, p.hp * .01 * factor, 0, "#ffe19d");
  }
  if (g.field.attack && ready("field", 1)) {
    blast(p, 85, p.level * g.field.attack, 0, "#96c1da");
    if (g.field.evolved) for (const e of enemies) if (distance(p, e) < 85) e.slow = 1.2;
  }
  if (g.coal.support) {
    p.travel += moved;
    if (p.travel >= 650) {
      p.travel = 0;
      blast(p, 95, 10 * g.coal.support);
    }
  }
  if (nearest && g.steel.attack && ready("steel", 1.45)) launch("steel", 0, 390, 10 * g.steel.attack, nearest);
  if (nearest && g.coal.attack && ready("coal", 2.3)) blast(nearest, g.coal.evolved ? 115 : 70, 10 * g.coal.attack, g.coal.evolved ? 10 : 5);
  if (g.rail.attack && ready("rail", 1.6)) {
    const directions = g.rail.evolved ? [0, Math.PI, Math.PI / 2, -Math.PI / 2] : [0, Math.PI];
    for (const angle of directions) launch("rail", angle, 200 + 45 * g.rail.attack, 10 * g.rail.attack);
  }
  if (nearest && g.pen.attack && ready("pen", 6 - g.pen.attack)) launch("pen", Math.random() * 2 * Math.PI, 420, 20 * g.pen.attack, g.pen.evolved ? nearest : null);
  if (nearest && g.beam.attack && ready("beam", 1.2)) {
    const angle = Math.atan2(nearest.y - p.y, nearest.x - p.x) + (Math.random() - .5) * .18;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    run.effects.push({ x: p.x, y: p.y, end: { x: p.x + dx * 950, y: p.y + dy * 950 }, color: "#81f7ff", life: .22 });
    for (const e of enemies) {
      const x = e.x - p.x, y = e.y - p.y;
      if (x * dx + y * dy > 0 && Math.abs(x * dy - y * dx) < 12 + e.type.size) {
        hitEnemy(e, 10 * g.beam.attack);
        if (g.beam.evolved) e.slow = 3;
      }
    }
  }
  const gears = g.gear.evolved ? 8 : g.gear.attack;
  for (let i = 0; i < gears; i++) {
    const angle = 3 * run.t + 2 * Math.PI * i / gears;
    const wheel = { x: p.x + Math.cos(angle) * 60, y: p.y + Math.sin(angle) * 60, id: "gear" };
    run.decals.push(wheel);
    for (const e of enemies) {
      if (distance(wheel, e) < 9 + e.type.size && !(e.gearUntil > run.t)) {
        hitEnemy(e, g.gear.attack * (g.gear.evolved ? 6 : 3));
        e.gearUntil = run.t + .25;
      }
    }
  }
  if (g.dog.attack) {
    const dog = p.pet;
    if (g.dog.support === 5) dog.hp = Math.min(100, dog.hp + dt * 2);
    if (dog.hp > 0) {
      const target = nearest || p;
      const step = Math.min(1, dt * 250 / Math.max(1, distance(dog, target)));
      dog.x += (target.x - dog.x) * step;
      dog.y += (target.y - dog.y) * step;
      run.decals.push({ x: dog.x, y: dog.y, id: "dog" });
      if (nearest && distance(dog, nearest) < 20 && ready("dog", .55)) {
        dog.hp -= 2;
        hitEnemy(nearest, (p.level + g.dog.attack) * (g.dog.evolved ? 3 : 1));
        if (g.dog.evolved) {
          nearest.slow = 2;
          nearest.poisonUntil = run.t + 1;
          run.spells.push(makeBolt({x: dog.x, y: dog.y - 90}, nearest, true));
        }
      }
    }
  }
  const balls = g.ball.evolved ? 3 : g.ball.attack ? 1 : 0;
  while (run.tools.filter(item => item.id === "ball").length < balls) launch("ball", Math.random() * 6.28, g.ball.evolved ? 410 : 260, 0);
  run.tools = run.tools.filter(item => {
    const bouncing = item.id === "ball";
    if (item.target?.hp > 0) item.angle = Math.atan2(item.target.y - item.y, item.target.x - item.x);
    item.x += Math.cos(item.angle) * item.speed * dt;
    item.y += Math.sin(item.angle) * item.speed * dt;
    if (bouncing) {
      const x = clamp(item.x, p.x - width / 2 + 8, p.x + width / 2 - 8);
      const y = clamp(item.y, p.y - height / 2 + 8, p.y + height / 2 - 8);
      if (x !== item.x || y !== item.y) item.hits.clear();
      if (x !== item.x) item.angle = Math.PI - item.angle;
      if (y !== item.y) item.angle = -item.angle;
      item.x = x;
      item.y = y;
    }
    for (const e of enemies) {
      if (e.hp <= 0 || item.hits.has(e) || distance(e, item) > 9 + e.type.size) continue;
      item.hits.add(e);
      hitEnemy(e, bouncing ? p.level * g.ball.attack : item.damage);
      if (item.id === "steel") blast(item, g.steel.evolved ? 105 : 54, 12 * g.steel.attack, 4);
      if (item.id === "pen" && g.pen.evolved) blast(item, 65, item.damage);
      if (!bouncing && item.id !== "rail") return false;
    }
    return bouncing || (item.life -= dt) > 0;
  });
}

function drawSteelArc(effect) {
  const progress = 1 - effect.life / .24;
  const sweep = effect.angle + (progress - .5) * .85;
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

function drawWorkshop() {
  for (const effect of run.effects) {
    if (effect.angle !== undefined) drawSteelArc(effect);
    else if (effect.end) pixelLine(effect.x, effect.y, effect.end.x, effect.end.y, effect.color, 4);
    else pixelRing(effect.x, effect.y, effect.radius * (1 - effect.life / .32), effect.color, 3);
  }
  for (const item of [...run.tools, ...run.decals]) {
    const { x, y, id } = item;
    if (id === "dog") {
      ctx.fillStyle = "#d99b58";
      ctx.fillRect(x - 10, y - 5, 16, 10);
      ctx.fillRect(x + 3, y - 10, 9, 10);
      ctx.fillRect(x - 13, y - 9, 4, 7);
      ctx.fillStyle = "#241d27";
      ctx.fillRect(x + 8, y - 7, 2, 2);
      ctx.fillRect(x - 8, y + 4, 4, 4);
      ctx.fillRect(x + 3, y + 4, 4, 4);
    } else if (id === "pen") {
      pixelLine(x, y, x - Math.cos(item.angle) * 18, y - Math.sin(item.angle) * 18, "#ffc064", 4);
    } else {
      pixelRing(x, y, 7, id === "steel" ? "#ff7246" : "#cadade", 3);
      diamond(x, y, 5, id === "gear" ? "#ffa452" : "#fff2be");
    }
  }
}
