"use strict";

// Gold silhouettes on a shared grid so the two tools cross when evolved.
const insigniaCache = new Map();
function insignia(weapon, evolved) {
  const key = weapon + (evolved ? "-star" : "");
  if (insigniaCache.has(key)) return insigniaCache.get(key);
  const tile = document.createElement("canvas");
  tile.width = tile.height = 24;
  const pen = tile.getContext("2d");
  const pixels = new Set();
  function shape(points) {
    for (let y=0;y<24;y++) {
      const cuts=[];
      points.forEach(([x1,y1],i)=>{
        const [x2,y2]=points[(i+1)%points.length];
        if ((y1>y+.5)!==(y2>y+.5)) cuts.push(x1+(y+.5-y1)*(x2-x1)/(y2-y1));
      });
      cuts.sort((a,b)=>a-b);
      for(let k=0;k<cuts.length;k+=2)
        for(let x=Math.round(cuts[k]);x<Math.round(cuts[k+1]);x++) pixels.add(y*24+x);
    }
  }
  if (weapon==="scythe" || evolved) {
    shape([[10,1],[15,3],[19,6],[22,11],[22,15],[20,19],[17,21],[12,21],[8,19],[5,16],[4,13],[7,12],[9,15],[12,17],[16,17],[19,14],[19,10],[16,5]]);
    shape([[7,14],[10,17],[4,23],[1,21]]);
  }
  if (weapon==="hammer" || evolved) {
    shape([[2,9],[10,1],[15,5],[6,14]]);
    shape([[7,10],[10,7],[23,20],[20,23]]);
  }
  pen.fillStyle="#700f24";
  for(const i of pixels) pen.fillRect(i%24-1,Math.floor(i/24)-1,3,3);
  for(const i of pixels) {
    pen.fillStyle=!pixels.has(i-24)?"#fff0a0":!pixels.has(i+24)?"#ec9019":"#ffce32";
    pen.fillRect(i%24,Math.floor(i/24),1,1);
  }
  insigniaCache.set(key,tile);
  return tile;
}

function drawInsignia(id,up,size) {
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(insignia(id,up),-size/2,-size/2,size,size);
}

const starterPairs = {
  axe: {attack:"伐採斧",support:"研ぎ石",evolution:"赤鋼の断裂",
    attackEffect:"正面の狭い範囲に高威力の斬撃。Lvで威力と射程が上昇",
    supportEffect:"斧の威力が20%ずつ上がる",effect:"斬撃に続いて地割れが奥まで走る"},
  bow: {attack:"狩人の弓",support:"弓弦",evolution:"白夜の斉射",
    attackEffect:"敵を貫通する矢を放つ。威力が上がるが連射は遅め",
    supportEffect:"矢を放つ間隔が15%ずつ短くなる",effect:"貫通矢を扇状に5本放つ"},
  scythe: {attack:"収穫の鎌",support:"赤い穂束",evolution:"紅月の大鎌",
    attackEffect:"広く薙ぎ払い、命中した敵を2秒間出血させる",
    supportEffect:"出血の威力が30%ずつ上がる",effect:"全方向を刈り取り、出血が4秒続く"},
  hammer: {attack:"鍛造槌",support:"鋳鉄の柄",evolution:"大地の鼓動",
    attackEffect:"敵のいる地点に重い円形の打撃。Lvで範囲と威力が上昇",
    supportEffect:"槌の打撃半径が12ずつ広がる",effect:"広範囲に衝撃波を放ち敵を減速させる"}
};

const starterMasks = {
  axe:["..aa...../.abba..a./.abbbaa../..abaa.../..aabaa../...aabba./..a..aba./.a....a../a........",
       "........./........./...aaaaa./..abbbba./.abbbba../aaaaaaa../accccca../aaaaaaa../........."],
  bow:["..aaaa..a/....baa.a/.....baa./....a.aa./...a..ba./..a..ba../.a..ba.../a..aa..../..aa.....",
       ".......aa/......aa./.....aa../....aa.../...aa..b./..aa..b../.aa..b.../aa..b..../...b....."],
  scythe:["..aaaa.../.abbbbaa./a.....aba/.....a..a/....a...a/...a...../..a....../.a......./a........",
          ".a..a..a./.ab.ab.a./..a.a.a../..babaa../...aaa.../..bbbbb../....a..../...aaa.../..a.a.a.."],
  hammer:["...aa..../..abba.../.abbbaa../..abbbba./...abbbaa/..a.abba./.a...aa../a......../.........",
          "......aaa/.....aba./....aba../...aba.../..aba..../.aba...../aba....../aa......./........."]
};
const extraArt = {
  cold:["a...a...a/.a..a..a./..a.a.a../...aaa.../aaaaaaaaa/...aaa.../..a.a.a../.a..a..a./a...a...a",
        "..aaaaa../.abbbbba./abbaaabba/aba...aba/aba...aba/aba...aba/aba...aba/aaa...aaa/........."],
  coil:["...aaa.../....a..../..bbbbb../....a..../.bbbbbbb./....a..../..bbbbb../....a..../..aaaaa..",
        "..aaaaa../.abbbbba./ab.aaa.ba/ab.a.a.ba/ab.aaa.ba/ab.....ba/.abbbbba./..aaaaa../........."]
};
workshop.push(
  {id:"cold",attack:"寒波",support:"防寒手袋",evolution:"永久凍土",
   attackEffect:"最寄りの敵の周囲に氷柱を出して減速",supportEffect:"凍傷の持続時間を12%ずつ短縮",effect:"氷柱の範囲が広がり、減速が3秒続く"},
  {id:"coil",attack:"放電コイル",support:"変圧器",evolution:"送電網",
   attackEffect:"近くの敵から次の敵へ電撃が伝わる",supportEffect:"雷とコイルの威力が10%ずつ上昇",effect:"電撃が最大10体に伝わる"}
);

let starterChoice = "random";
const starterLabels = {random:"おまかせ",sword:"剣",crystal:"結晶",axe:"斧",bow:"弓",scythe:"鎌",hammer:"槌"};
function prepareStarters() {
  const list=ui.starters;
  function select(id) {
    starterChoice=id;
    for(const node of list.children) node.setAttribute("aria-pressed",String(node.value===id));
    ui["starter-info"].textContent = id==="random" ? "6種類からランダムに選択" :
      id==="sword" ? "近くの敵を素早く薙ぎ払う" : id==="crystal" ? "近くの敵を狙って結晶弾を連射" : starterPairs[id].attackEffect;
  }
  for(const [id,label] of Object.entries(starterLabels)){
    const node=document.createElement("button");
    node.type="button";
    node.value=id;
    if(id==="random"){
      const dice=document.createElement("span");
      dice.textContent="⚄";
      node.append(dice);
    } else node.append(skillIcon(0,"attack",id));
    node.append(label);
    node.addEventListener("click",()=>select(id));
    list.append(node);
  }
  select(starterChoice);
}
function resolveStarter(){
  const ids=Object.keys(starterLabels).slice(1);
  return starterChoice==="random" ? ids[Math.floor(Math.random()*ids.length)] : starterChoice;
}

function tickArsenal(p, enemies, nearest, ready, haste) {
  if (!nearest) return;
  const {cold,coil,ration}=p.gear;
  if(cold.attack && ready("cold",3.2-.2*cold.attack)){
    const radius=cold.evolved?145:72+cold.attack*6;
    run.effects.push({move:"cold",x:nearest.x,y:nearest.y,radius,life:.44});
    for(const e of enemies) if(distance(e,nearest)<=radius+e.type.size){
      e.slow=Math.max(e.slow||0,cold.evolved?3:1.25);
      hitEnemy(e,9*cold.attack);
    }
  }
  if(coil.attack && ready("coil",2.25)){
    let origin=p,target=nearest;
    const seen=new Set();
    for(let n=0;target && n<(coil.evolved?10:coil.attack+1);n++){
      seen.add(target);
      run.spells.push(makeBolt(origin,target,coil.evolved));
      hitEnemy(target,(9+6*coil.attack)*(1+.1*coil.support));
      origin=target;
      target=null;
      let best=coil.evolved?260:155;
      for(const e of enemies) if(!seen.has(e)&&e.hp>0){
        const d=distance(e,origin);
        if(d<best){best=d;target=e}
      }
    }
  }
  const id=p.weapon;
  if(!starterPairs[id] || p.timers.starter>0) return;
  const skill=p.skills[0], lv=skill.attack, up=skill.evolved;
  const reach={axe:97+10*lv,bow:900,scythe:115+10*lv,hammer:125+10*lv}[id];
  const cooldown={axe:.9,bow:1.06,scythe:1.04,hammer:1.18}[id];
  const targets=enemies.filter(e=>e.hp>0&&distance(e,p)<=reach+e.type.size).sort(byDistance);
  if (!targets.length || !ready("starter",cooldown*haste*(id==="bow"?p.rate/.71:1))) return;
  const extra=ration.support===5?7:ration.support;
  const power=(p.power+1.4*p.level)*(p.buff>0?1.5:1);
  const hit=new Set();
  for(const target of targets.slice(0,1+extra)){
    const aim=Math.atan2(target.y-p.y,target.x-p.x);
    if(id==="bow"){
      for(let i=up?-2:0;i<=(up?2:0);i++){
        const a=aim+i*.18;
        run.bullets.push({arrow:true,gold:up,x:p.x,y:p.y,vx:680*Math.cos(a),vy:680*Math.sin(a),
          life:1.6,damage:power*1.55,struck:new Set()});
      }
      continue;
    }
    const hammer=id==="hammer", axe=id==="axe";
    const half=axe ? .48 : up ? Math.PI : 1.82;
    const center=hammer?target:p;
    const radius=hammer?48+lv*7+skill.support*12+(up?32:0):reach;
    run.effects.push({move:id,x:center.x,y:center.y,aim,half,radius,up,life:.34});
    for(const e of enemies){
      if(hit.has(e)||e.hp<=0) continue;
      const dx=e.x-p.x,dy=e.y-p.y;
      const along=dx*Math.cos(aim)+dy*Math.sin(aim);
      const across=Math.abs(dy*Math.cos(aim)-dx*Math.sin(aim));
      const d=distance(center,e);
      const cone=d<=radius+e.type.size && (hammer || along>=Math.cos(half)*d-e.type.size*.5);
      const fissure=axe&&up&&along>=0&&along<=reach*2&&across<20+e.type.size;
      if(!cone&&!fissure) continue;
      hit.add(e);
      hitEnemy(e,power*(axe?2.55*(1+.2*skill.support):hammer?2.15:.83));
      if(id==="scythe"){
        if (!(e.bleedUntil >= run.t)) e.bleedTick = run.t+.5;
        e.bleedUntil=run.t+(up?4:2);
        e.bleedPower=power*.32*(1+.3*skill.support);

      }
      if(hammer&&up)e.slow=Math.max(e.slow||0,1.5);
    }
  }
}

function drawArrow(b) {
  ctx.save();
  ctx.translate(Math.round(b.x),Math.round(b.y));
  ctx.rotate(Math.atan2(b.vy,b.vx));
  const edge=b.gold?"#ffc348":"#79d9ff";
  plot(-15,0,34,5,"#242138");
  plot(-14,0,31,2,"#fff1bc");
  for(let i=0;i<4;i++){
    plot(-27-i*2,0,3,3+i*2,edge);
    plot(5-i*2,0,3,3+i*2,i<2?"#fffddb":edge);
  }
  ctx.restore();
}

function drawArsenal(e) {
  const cold=e.move==="cold",t=1-e.life/(cold ? .44 : .34);
  const r=e.radius;
  ctx.save();
  ctx.translate(Math.round(e.x),Math.round(e.y));
  ctx.globalAlpha=Math.min(1,e.life*6);
  if(cold||e.move==="hammer"){
    const edge=cold?"#92eaff":e.up?"#ffcc32":"#c42c31";
    const d=r*(1-(1-t)**3);
    pixelRing(0,0,d,edge,5);
    pixelRing(0,0,d*.78,cold?"#fff1ce":"#ffcf42",3);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,x=Math.cos(a)*d,y=Math.sin(a)*d;
      if(cold){
        const h=22*(1-t)+7;
        plot(x,y-h/2,7,h,"#4b9acf");
        plot(x,y-h*.75,3,h*.85,"#ceffff");
      }else{
        pixelLine(x*.24,y*.24,x*.82,y*.82,"#493345",5);
        pixelLine(x*.44,y*.44,x*.7,y*.7,edge,2);
      }
    }
    if(!cold){
      ctx.translate(0,-30*Math.max(0,1-6*t));
      ctx.rotate(-.65*Math.max(0,1-6*t));
      drawInsignia("hammer",e.up,e.up?60:48);
    }
  } else {
    const axe=e.move==="axe";
    const edge=axe?"#ff742f":"#cb202f";
    const end=Math.min(1,t*3.5),start=Math.max(0,(t-.42)*1.72);
    const steps=Math.ceil(r*2*e.half/3);
    for(let i=Math.floor(steps*start); i<=steps*end; i++){
      const u=i/steps,a=e.aim+(u*2-1)*e.half;
      const dx=Math.cos(a),dy=Math.sin(a);
      const thick=(axe?32:13)*Math.sin(u*Math.PI);
      pixelLine((r-thick)*dx,(r-thick)*dy,r*dx,r*dy,edge,5);
      plot(dx*r,dy*r,5,5,!axe||e.up?"#ffda64":"#fffbe3");
    }
    const swing = e.aim+(end*2-1)*e.half;
    ctx.save();
    ctx.translate(Math.cos(swing)*(r-12),Math.sin(swing)*(r-12));
    if (!axe) {
      ctx.rotate(.35*Math.sin(swing));
      drawInsignia("scythe",e.up,e.up?54:44);
    } else {
      ctx.rotate(swing+.72);
      const mask=starterMasks[e.move][0].split("/");
      mask.forEach((row,j)=>{
        for(let i=0;i<row.length;i++) if(row[i]!==".")
          plot((i-4)*3,(j-4)*3,3,3,row[i]==="a"?"#fff7cd":e.up?"#ffc642":edge);
      });
    }
    ctx.restore();
    if(axe&&e.up){
      ctx.rotate(e.aim);
      for(let i=0;i<9;i++){
        const x=r+i*r/9;
        pixelLine(x,i%2*10-5,x+r/9,5-i%2*10,"#ffcc66",6);
      }
    }
  }
  ctx.restore();
}
