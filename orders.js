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
 sword:[["十文字斬","三日月乱舞","円月斬","居合抜き"],235,30,170,1.6],
 crystal:[["星十字","流星扇","結晶星環","彗星核"],430,16,110,1.25],
 axe:[["十字断層","裂地三斧","断層環","大地崩壊"],260,42,260,2.3],
 bow:[["四方射","三連斉射","円陣射","鷹の目"],570,14,115,1.3],
 scythe:[["十字刈り","三日月刈り","輪廻の鎌","死神の印"],310,29,185,1.95],
 hammer:[["四方震","三連震","大地震","隕石落とし"],210,55,290,2.5],
 spear:[["四方突き","三叉突き","旋風槍","一騎討ち"],395,23,165,1.65],
 fist:[["四神拳","三連拳","旋風拳","破城拳"],158,38,125,1.05]
};
const forms=["十字に貫通","敵へ扇状に3本","自分の周囲を一掃","ボス優先で一点爆撃"];
const seals=[["紅蓮","威力＋40%","#ff674c"],["氷河","2秒減速","#69eaff"],["雷鳴","近くの別の敵へ最大4回連鎖","#ffe164"],["白夜","再発動までの時間−32%","#d6a0ff"]];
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
  const cd=period*(m===3?.68:1);
  return {f,m,r,w,cd,power:power*(m===0?1.4:1),name:seals[m][0]+"・"+names[f],
    desc:forms[f]+" ／ "+seals[m][1]+" ／ "+(+cd.toFixed(2))+"秒ごと"};
}
function branchPair(pair,p,id){
  if(!schools[id])return pair;
  const tree=p.research?.trees[id];
  if(tree?.form==null)return pair;
  const types=[0,1,2,3].filter(n=>rankOf(tree,n)),mods=[4,5,6,7].filter(n=>rankOf(tree,n));
  if(types.length>1||mods.length>1)return {...pair,evolution:pair.evolution+"【複合兵装】",effect:pair.effect+" ＋ "+types.map(n=>schools[id][0][n]).join(" → ")+(mods.length?" ／ "+mods.map(n=>seals[n-4][0]).join("・"):"")};
  const t=technique(p.orders,id);
  t.desc=rankEffect(t.f,rankOf(tree,t.f))+" ／ "+rankEffect(t.m+4,rankOf(tree,t.m+4));
  return {...pair,evolution:pair.evolution+"【"+(tree.seal==null?schools[id][0][tree.form]:t.name)+"】",effect:pair.effect+" ＋ "+(tree.seal==null?forms[tree.form]:t.desc)};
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
  for(let i=fx.length-1;i>=0;i--)if((fx[i].life-=dt)<=0)fx.splice(i,1);
  for(let i=0;i<p.skills.length;i=i===0?extraStart:i+1){
    const s=p.skills[i];
    const id=i?extraId(i,p.weapon):p.weapon;
    const tree=p.research?.trees[id];
    if(!s.attack||tree?.form==null)continue;
    s.branchTime=(s.branchTime||0)-dt;
    if(s.branchTime>0)continue;
    const lv=n=>rankOf(tree,n)*(n>=8&&n<14?4:1);
    const cycle=s.formCycle||0,owned=[0,1,2,3].filter(n=>lv(n)),attributes=[0,1,2,3].filter(n=>lv(n+4));
    const f=owned[cycle%owned.length],m=attributes[cycle%attributes.length]??-1;
    const [,baseR,width,basePower,period]=schools[id],w=width*(f===0&&lv(14)?1.5:1);
    const r=baseR*(1+(lv(9)?.25+.1*lv(9):0))*(1+.1*Math.max(0,lv(12)-1))*(lv(12)&&f>1?1.5:1);
    const power=basePower*(1+.2*(lv(f)-1))*(lv(4)?1.3+.1*lv(4):1)*(lv(8)?1.2+.1*lv(8):1)*(lv(11)?1.6+.2*lv(11):1)*(s.evolved?1:.55);
    const cd=period*(lv(21)?.88:1)/Math.sqrt(owned.length)*(lv(7)?.72-.04*lv(7):1)*(lv(10)?.8-.05*lv(10):1)*(lv(11)?1.2:1);
    const candidates=run.enemies.filter(e=>e.hp>0&&!e.air&&!(e.reveal>0));
    if(!candidates.length)continue;
    const target=candidates.reduce((a,b)=>{
      if(f===3&&!!a.type.boss!==!!b.type.boss)return b.type.boss?b:a;
      return distance(p,b)<distance(p,a)?b:a;
    });
    if(f!==3&&distance(target,p)>r+target.type.size)continue;
    s.branchTime=cd;s.formCycle=cycle+1;
    const angle=Math.atan2(target.y-p.y,target.x-p.x);
    const rays=f===0?[0,Math.PI/2,Math.PI,Math.PI*1.5]:f===1?[angle-.48,angle,angle+.48]:[];
    if(f===1&&lv(15))rays.push(angle-.96,angle+.96);
    if(lv(12)&&f===1)rays.push(...rays.map(a=>a+Math.PI));
    if(lv(12)&&f===0)rays.push(...rays.map(a=>a+Math.PI/4));
    const center=f===3?target:p,radius=f===2?r*.72*(lv(16)?1.25:1):f===3?(55+w)*r/baseR:r;
    const {x,y}=center;
    const flags=[8,9,10,11,12,13].reduce((bits,n,i)=>bits|(lv(n)?1<<i:0),0);
    fx.push({x,y,radius,rays,m,w,id,flags,life:.3});
    const struck=new Set();
    const dmg=power*(f===3?1.85:f===2?.8:1)*(id==="fist"?fistMultiplier(run.kills):1);
    for(const e of candidates){
      const dx=e.x-x,dy=e.y-y;
      if(Math.hypot(dx,dy)>radius+e.type.size)continue;
      if(rays.length&&!rays.some(a=>dx*Math.cos(a)+dy*Math.sin(a)>=0&&Math.abs(dx*Math.sin(a)-dy*Math.cos(a))<=w+e.type.size))continue;
      struck.add(e);
      if(lv(18))e.burn=Math.max(e.burn||0,2);
      if(lv(5))e.slow=Math.max(e.slow||0,1.5+.5*lv(5));
      hitEnemy(e,dmg*(lv(19)&&e.slow>0?1.25:1)*(lv(17)&&f===3&&e===target?1.5:1)*(lv(13)&&e.type.boss?1.75+.25*lv(13):1));
    }
    if(lv(6)){
      let from=struck.values().next().value;
      for(let j=0;from&&j<3+lv(6);j++){
        const next=candidates.find(e=>e.hp>0&&!struck.has(e)&&distance(e,from)<(lv(20)?300:200));
        if(!next)break;
        run.spells.push(makeBolt(from,next,true));
        hitEnemy(next,dmg*(lv(20)?1:.75));
        struck.add(next);from=next;
      }
    }
  }
}
// Static pixel sprites, shared across players and across every research tier.
const branchTiles=new Map();
function branchTile(m,ring){
  const key=m+":"+ring;
  if(branchTiles.has(key))return branchTiles.get(key);
  const tile=document.createElement("canvas"),s=ring?128:112;
  tile.width=s;tile.height=ring?s:32;
  const g=tile.getContext("2d"),ink=seals[m]?.[2]||"#ffdf9a";
  const glow=ink+"54";
  function stroke(path,color,width=1){
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();
    path.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
  }
  g.translate(ring?64:0,ring?64:16);
  if(ring){
    for(let i=0;i<12;i++){
      g.rotate(Math.PI/6);
      stroke([[53,-15],[56,0],[53,15]],glow,7);
      stroke([[53,-15],[56,0],[53,15]],ink,2);
      stroke([[48,-10],[52,-3],[60,0],[51,2],[48,10]],"#fffbe5",1);
      if(m===0)stroke([[54,-6],[43,3],[57,2]],"#ffbe48",3);
      if(m===1)stroke([[43,-6],[62,0],[43,6],[49,0],[43,-6]],ink,2);
      if(m===2)stroke([[49,-13],[39,-3],[48,1],[34,10]],ink,2);
      if(m===3)stroke([[44,-11],[42,1],[44,11]],ink,2);
    }
  }else{
    for(const y of [-1,1]){
      stroke([[0,0],[83,y*3],[105,0]],glow,4);
      stroke([[14,0],[86,y*2],[110,0]],ink,1);
      for(let i=0;i<6;i++){
        const x=10+i*15,h=y*(4+(i*7%9));
        stroke([[x,h],[x+3+i,h*.78]],i%2?ink:"#ffefaa",1);
      }
    }
    stroke([[0,0],[110,0]],"#fffdea",1);
  }
  branchTiles.set(key,tile);return tile;
}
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
  if(id==="spear"||id==="bow"){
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
    for(let i=-2;i<=1;i++){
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
function drawBranches(p){
  if(!p.branchFx?.length)return;
  ctx.save();ctx.imageSmoothingEnabled=false;
  for(const {x,y,radius:r,rays,m,w,life,id="sword",flags=0} of p.branchFx){
    const t=1-life/.3,u=1-(1-t)**4,ring=!rays.length;
    const tile=branchTile(m,ring);
    const icon=branchWeapon(id);
    const span=r*(.32+.68*u),size=(flags&1?35:26)+(flags&4?7:0);
    ctx.save();ctx.translate(x,y);
    ctx.globalAlpha*=Math.min(1,(1-t)*1.7)*.84;
    if(ring){
      ctx.rotate((m===3?-1:1)*t*(flags&8?2:1));
      ctx.drawImage(tile,-span,-span,2*span,2*span);
      if(flags&2||flags&16){
        ctx.rotate(.26-t*2);ctx.drawImage(tile,-span*.71,-span*.71,span*1.42,span*1.42);
      }

    }else for(const a of rays){
      ctx.save();ctx.rotate(a);
      const h=Math.max(14,w)*(flags&1?1.25:1);
      const len=Math.min(span,id==="spear"?114:id==="bow"?63:size*2.4);
      ctx.drawImage(tile,0,-h,span-len*.36,h*2);
      ctx.drawImage(icon,span-len,-len/4,len,len/2);
      ctx.restore();
    }
    if(flags&4||flags&8||flags&32){
      const n=flags&32?5:8;
      ctx.fillStyle=flags&32?"#ffdf56":flags&8?"#ff624d":"#fff9db";
      for(let i=0;i<n;i++){
        ctx.rotate(Math.PI*2/n);
        ctx.fillRect(9+u*size,-2,flags&32?20:10,4);
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

function initOrders(){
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
    note("敵1体で1 RP、ボスは100 RP。協力時は2人それぞれに加算。試合ごとにリセットされます。");
    note("Ⅰ　25 RPで攻撃型を選び、追加技を解禁。\nⅡ　45 RPで追加効果を選び、組み合わせ進化。");
    note("各枝は取得した瞬間に次が開きます。攻撃型は順番に発動し、属性は併用できます。");
    note("Ⅲ　威力 ／ 範囲　→　Ⅳ　速度 ／ 過負荷　→　Ⅴ　二重展開 ／ 対ボス特化");
  }
  policyBtn.onclick=policy;
  branchBtn.onclick=()=>{id=schools[starterChoice]?starterChoice:id;routes()};
  ui.news.onclick=()=>{
    show("更新履歴");
    for(const line of [
      "★ 最新　特殊共鳴の再設計",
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
