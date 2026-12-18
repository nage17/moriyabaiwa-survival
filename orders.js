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
  const t=technique(p.orders||orders,id);
  return {...pair,evolution:pair.evolution+"【"+t.name+"】",effect:pair.effect+" ＋ "+t.desc};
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
    if(!s.evolved)continue;
    s.branchTime=(s.branchTime||0)-dt;
    if(s.branchTime>0)continue;
    const id=i?extraId(i,p.weapon):p.weapon;
    const {f,m,r,w,power,cd}=technique(p.orders,id);
    const candidates=run.enemies.filter(e=>e.hp>0&&!e.air&&!(e.reveal>0));
    if(!candidates.length)continue;
    const target=candidates.reduce((a,b)=>{
      if(f===3&&!!a.type.boss!==!!b.type.boss)return b.type.boss?b:a;
      return distance(p,b)<distance(p,a)?b:a;
    });
    if(f!==3&&distance(target,p)>r+target.type.size)continue;
    s.branchTime=cd;
    const angle=Math.atan2(target.y-p.y,target.x-p.x);
    const rays=f===0?[0,Math.PI/2,Math.PI,Math.PI*1.5]:f===1?[angle-.48,angle,angle+.48]:[];
    const center=f===3?target:p, radius=f===2?r*.72:f===3?55+w:r;
    const {x,y}=center;
    fx.push({x,y,radius,rays,m,w,life:.3});
    const struck=new Set();
    const dmg=power*(f===3?1.85:f===2?.8:1)*(id==="fist"?fistMultiplier(run.kills):1);
    for(const e of candidates){
      const dx=e.x-x,dy=e.y-y;
      if(Math.hypot(dx,dy)>radius+e.type.size)continue;
      if(rays.length&&!rays.some(a=>dx*Math.cos(a)+dy*Math.sin(a)>=0&&Math.abs(dx*Math.sin(a)-dy*Math.cos(a))<=w+e.type.size))continue;
      struck.add(e);
      if(m===1)e.slow=Math.max(e.slow||0,2);
      hitEnemy(e,dmg);
    }
    if(m===2){
      let from=struck.values().next().value;
      for(let j=0;from&&j<4;j++){
        const next=candidates.find(e=>e.hp>0&&!struck.has(e)&&distance(e,from)<200);
        if(!next)break;
        run.spells.push(makeBolt(from,next,true));
        hitEnemy(next,dmg*.75);
        struck.add(next);from=next;
      }
    }
  }
}
function drawBranches(p){
  for(const {x,y,radius,rays,m,w,life} of p.branchFx||[]){
    const c=seals[m][2],u=life/.3;
    ctx.save();
    ctx.globalAlpha*=u*.8;
    if(rays.length){
      for(const a of rays){
        const dx=Math.cos(a),dy=Math.sin(a),b=w*u;
        ctx.beginPath();ctx.moveTo(x,y);
        ctx.lineTo(x+radius*.65*dx+b*dy,y+radius*.65*dy-b*dx);
        ctx.lineTo(x+radius*dx,y+radius*dy);
        ctx.lineTo(x+radius*.65*dx-b*dy,y+radius*.65*dy+b*dx);
        ctx.fillStyle=c+"88";ctx.fill();
        pixelLine(x,y,x+radius*dx,y+radius*dy,c,4);
      }
    }else for(let j=0;j<24;j++){
      const a=j*Math.PI/12+u,b=a+.24,r=radius*(1-u**4);
      pixelLine(x+r*Math.cos(a),y+r*Math.sin(a),x+r*Math.cos(b),y+r*Math.sin(b),c,5);
      if(j%3===0)pixelLine(x+r*Math.cos(a),y+r*Math.sin(a),x+radius*.65*Math.cos(b),y+radius*.65*Math.sin(b),"#fff1c0",3);
    }
    ctx.restore();
  }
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
    show("武器分岐　／　"+starterLabels[id]);
    const ids=Object.keys(schools),t=technique(orders,id);
    group(ids.map(k=>starterLabels[k]),ids.indexOf(id),i=>{id=ids[i];routes()},4);
    note("攻撃とサポートが両方Lv.5になると、通常進化に次の技が加わります。");
    note("Ⅰ　攻撃型");
    group(schools[id][0].map((s,i)=>s+"\n"+forms[i]),t.f,i=>{orders.routes[id]=i*4+t.m;routes()});
    note("Ⅱ　追加効果");
    group(seals.map(s=>s[0]+"\n"+s[1]),t.m,i=>{orders.routes[id]=t.f*4+i;routes()});
    note("◆ "+t.name+"　"+t.desc+"\n武器ごとに自動保存 ・ 次の出撃から適用");
  }
  policyBtn.onclick=policy;
  branchBtn.onclick=()=>{id=schools[starterChoice]?starterChoice:id;routes()};
  ui.news.onclick=()=>{
    show("更新履歴");
    for(const line of [
      "★ 最新　国家方針と武器分岐",
      "全8武器に各16ルートを追加。出撃前に攻撃型と追加効果を選択。国家方針は5種類から選べます。",
      "デバッグに特殊共鳴の一括設定と武器分岐の試着を追加。",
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
