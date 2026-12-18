"use strict";
function researchData(p){
  return p.research??={points:0,trees:{}};
}
function earnResearch(amount){
  for(const p of [run.player,run.partner])if(p)researchData(p).points+=amount;
}
function treeIndex(p,id){
  if(id===p.weapon)return 0;
  for(let i=extraStart;i<p.skills.length;i++)if(extraId(i,p.weapon)===id)return i;
  return -1;
}
const studies=[
 ["強化鋼","追加技の威力＋30%",60],
 ["長距離化","射程・範囲＋35%",65],
 ["高速機関","間隔を25%短縮",110],
 ["過負荷","威力＋80%・間隔＋20%",110],
 ["二重展開","十字は8方向、扇は前後、円と爆撃は範囲＋50%",160],
 ["終端増幅","ボスに追加技の威力2倍",160]
];
function treePrice(n){
  if(n<4)return 25;
  if(n<8)return 45;
  return studies[n-8]?.[2];
}
function canStudy(p,id,n){
  if(!Object.hasOwn(schools,id)||!Number.isInteger(n)||n<0||n>13)return false;
  const s=p.skills[treeIndex(p,id)];
  if(!s?.attack)return false;
  const t=p.research?.trees[id]||{};
  if(n<4)return t.form==null;
  if(n<8)return t.form!=null&&t.seal==null;
  if(t.seal==null||!s.evolved)return false;
  const tier=Math.floor(n/2)-4;
  return t[tier]==null&&(!tier||t[tier-1]!=null);
}
function study(p,id,n,free=false){
  const data=researchData(p);
  if(!canStudy(p,id,n)||(!free&&data.points<treePrice(n)))return false;
  if(!free)data.points-=treePrice(n);
  const t=data.trees[id]??={};
  if(n<4)t.form=n;
  else if(n<8)t.seal=n-4;
  else t[Math.floor(n/2)-4]=n;
  p.orders.routes[id]=t.form*4+(t.seal??0);
  p.skills[treeIndex(p,id)].branchTime=0;
  return true;
}
function presetResearch(p,id,route,full){
  if(!p.skills[treeIndex(p,id)]?.attack)return;
  study(p,id,route>>2,true);study(p,id,4+route%4,true);
  if(full)for(const n of [8,10,13])study(p,id,n,true);
}
function initResearch(){
  const panel=ui.research,body=ui["research-body"];
  let id,lastView;
  const hero=()=>coop.watching?coop.snapshot?.state.partner:run?.player;
  function send(n){
    if(coop.watching)coop.conn?.send({study:n,weapon:id});
    else if(study(hero(),id,n,!!(run.lab?.allWeapons&&run.lab.free))){sample("research",.18);updateSkillBar()}
    render();
  }
  function render(){
    const p=hero();
    if(!p)return;
    const data=researchData(p),t=data.trees[id]||{},debug=!coop.watching&&run.lab?.allWeapons;
    const free=debug&&run.lab.free;
    lastView=JSON.stringify([data,p.skills.map(s=>s.evolved)]);
    body.replaceChildren();
    function line(str){
      const el=document.createElement("p");el.textContent=str;body.append(el);
    }
    function grid(){
      const el=document.createElement("div");body.append(el);return el;
    }
    ui["research-amount"].textContent=free?"∞ RP":data.points+" RP";
    line((coop.watching||run.partner?"協力中は戦闘継続　":"戦闘停止中　")+"撃破で研究ポイント獲得。選択はこの試合のみ。");
    const tabs=grid();
    for(const k of Object.keys(schools)){
      if(!p.skills[treeIndex(p,k)]?.attack)continue;
      const b=button(starterLabels[k],"tool",()=>{id=k;render()});
      b.setAttribute("aria-pressed",String(k===id));tabs.append(b);
    }
    function node(g,n,label,on){
      const cost=treePrice(n);
      const b=button((on?"★ ":"")+label+(on?"":"　"+cost+" RP"),"tool",()=>send(n));
      b.setAttribute("aria-pressed",String(on));
      b.disabled=!canStudy(p,id,n)||(!free&&cost>data.points);
      g.append(b);
    }
    line("Ⅰ　攻撃型　／　1つ選択で追加技が発動");
    const a=grid();
    schools[id][0].forEach((name,i)=>node(a,i,name+"\n"+forms[i],t.form===i));
    line("↓　Ⅱ　追加効果　／　攻撃型と組み合わせて進化");
    const b=grid();
    seals.forEach(([name,desc],i)=>node(b,4+i,name+"\n"+desc,t.seal===i));
    if(t.seal!=null){
      const tech=technique(p.orders,id);
      const interval=tech.cd*(t[1]===10?.75:t[1]===11?1.2:1);
      line("◆ "+tech.name+"　"+interval.toFixed(2)+"秒ごと");
      if(!p.skills[treeIndex(p,id)].evolved)line("次の研究条件　武器と対応サポートを両方Lv.5にする");
      else for(let j=0;j<3;j++){
        line(["↓　Ⅲ　構造研究","↓　Ⅳ　動力研究","↓　Ⅴ　最終研究"][j]);
        const g=grid();
        for(let i=8+j*2;i<10+j*2;i++)node(g,i,studies[i-8].slice(0,2).join("\n"),t[j]===i);
        if(t[j]==null)break;
      }
    }else line("🔒　組み合わせ進化後、さらに3段階の研究へ");
    if(debug){
      const tools=grid();
      tools.append(button(free?"消費なし ON":"消費なし OFF","tool",()=>{run.lab.free=!free;render()}),
        button("この武器を進化","tool",()=>{
          const index=treeIndex(p,id),s=p.skills[index];
          for(const kind of ["attack","support"])while(s[kind]<5)applySkill(p,{index,kind,evolves:s[kind]===4&&s[kind==="attack"?"support":"attack"]===5});
          s.evolved=true;updateSkillBar();render();
        }));
      tools.append(button("＋1000 RP","tool",()=>{data.points+=1000;render()}),
        button("この武器を初期化","tool",()=>{delete data.trees[id];updateSkillBar();render()}));
    }
  }
  ui.rp.onclick=()=>{
    if(!hero()||(!coop.watching&&mode!=="playing"))return;
    keys.clear();pointer=null;id=hero().weapon;
    render();panel.showModal();panel.scrollTop=0;
  };
  ui["research-close"].onclick=()=>panel.close();
  window.addEventListener("keydown",e=>{
    if(panel.open){
      e.stopImmediatePropagation();
      if(e.code==="KeyR"&&!e.repeat)panel.close();
    }else if(e.code==="KeyR"&&!e.repeat&&!document.querySelector("dialog[open]"))ui.rp.click();
  },true);
  setInterval(()=>{
    const p=hero();
    const active=coop.watching?!!p:mode==="playing";
    ui.rp.hidden=!active;
    if(!active){if(panel.open)panel.close();return}
    const points=p?.research?.points||0;
    hudValue(ui.rp,"textContent","研究 "+points);
    if(panel.open&&JSON.stringify([p.research,p.skills.map(s=>s.evolved)])!==lastView)render();
  },180);
}
