"use strict";
function researchData(p){
  return p.research??={points:0,trees:{}};
}
function earnResearch(amount){
  for(const p of [run.player,run.partner])if(p)researchData(p).points+=amount;
}
function treeIndex(p,id){
  if(id===p.weapon)return 0;
  if(p.skills.length<=extraStart)return -1;
  const pos=researchWeapons.indexOf(id),first=researchWeapons.indexOf(p.weapon);
  if(pos>=0&&first>=0)return extraStart+pos-Number(pos>first);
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
const researchWeapons=Object.keys(starterLabels).filter(k=>k!=="random");
const stages=[[0,1,2,3],[4,5,6,7],[8,9],[10,11],[12,13]];
function researchCount(p,id,free){
  const t=p.research?.trees[id];
  if(!p.skills[treeIndex(p,id)]?.attack)return 0;
  const row=stages[t?.form==null?0:t.seal==null?1:t[0]==null?2:t[1]==null?3:4];
  return row.filter(n=>canStudy(p,id,n)&&(free||treePrice(n)<=(p.research?.points||0))).length;
}
function initResearch(){
  const panel=ui.research,body=ui["research-body"];
  let id,lastView,selected,flash;
  const hero=()=>coop.watching?coop.snapshot?.state.partner:run?.player;
  const signature=p=>JSON.stringify([p.research?.trees,p.skills.map(s=>s.attack+10*s.support+100*Number(s.evolved))]);
  function send(n){
    if(coop.watching)coop.conn?.send({study:n,weapon:id});
    else if(study(hero(),id,n,!!(run.lab?.allWeapons&&run.lab.free))){
      sample("research",.18);updateSkillBar();flash=n;
    }
    selected=null;render();
  }
  function render(){
    const p=hero();
    if(!p)return;
    const data=researchData(p),t=data.trees[id]||{},debug=!coop.watching&&run.lab?.allWeapons;
    const free=debug&&run.lab.free;
    lastView=signature(p);
    body.replaceChildren();
    function el(tag,cls,parent,text){
      const a=document.createElement(tag);a.className=cls;
      if(text!=null)a.textContent=text;parent.append(a);return a;
    }
    const tabs=el("nav","rt-tabs",body);
    for(const k of Object.keys(schools)){
      if(!p.skills[treeIndex(p,k)]?.attack)continue;
      const b=button(starterLabels[k],"tool",()=>{id=k;selected=null;render()});
      b.dataset.weapon=k;b.prepend(skillIcon(0,"attack",k));
      b.setAttribute("aria-pressed",String(k===id));tabs.append(b);
    }
    const equipped=p.skills[treeIndex(p,id)];
    const picked=[t.form,t.seal==null?null:t.seal+4,t[0],t[1],t[2]];
    const level=picked.filter(v=>v!=null).length;
    el("strong","rt-rank",tabs,"★".repeat(level)+"☆".repeat(5));
    const map=el("div","rt-map",body);
    const stars=el("div","rt-stars",map);
    stars.style.boxShadow=Array.from({length:155},(_,i)=>((i*7919)%997)+"px "+((i*i*31)%463)+"px 0 "+(i%8?0:1)+"px #bceafa").join(",");
    const icons=[1,3,8,2,3,19,2,5,4,13,9,17,14,6];
    const names=[...schools[id][0],...seals.map(a=>a[0]),...studies.map(a=>a[0])];
    const desc=[...forms,...seals.map(a=>a[1]),...studies.map(a=>a[1])];
    const nodes=[],points=[],lines=[];
    const vertical=matchMedia("(max-width:680px)").matches;
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 1000 1000");svg.setAttribute("preserveAspectRatio","none");map.append(svg);
    function link(a,b,n,lit){
      const [x,y]=a,[u,v]=b;
      const path=document.createElementNS(svg.namespaceURI,"path");
      path.setAttribute("d","M"+x+" "+y+" L"+u+" "+v);
      path.setAttribute("vector-effect","non-scaling-stroke");
      svg.append(path);lines.push({path,n,lit});
    }
    const pos=(x,y)=>vertical?[y,x]:[x,y];
    const place=(e,[x,y])=>{e.style.left=x/10+"%";e.style.top=y/10+"%"};
    stages.forEach((row,j)=>{
      const x=100+j*200;
      const head=el("span","rt-stage",map,["Ⅰ 攻撃型","Ⅱ 属性","Ⅲ 構造","Ⅳ 動力","Ⅴ 最終"][j]);
      place(head,pos(vertical?24+j*200:x,vertical?500:43));
      row.forEach((n,i)=>{
        const y=row.length===4?125+i*250:250+i*500;
        points[n]=pos(vertical?x+10:x,vertical?y:90+y*.87);
        const b=button("","rt-node",()=>{selected=n;paint()});
        b.title=names[n]+"　"+desc[n];b.setAttribute("aria-label",b.title);
        const icon=el("span","rt-medal",b);
        icon.append(skillIcon(icons[n],"evolution",id));
        el("strong","",b,names[n]);
        el("small","",b,picked[j]===n?"★ 取得済":treePrice(n)+" RP");
        b.style.setProperty("--ink",seals[n-4]?.[2]||["#75dbff","","#a1ecbf","#ffa974","#f8c960"][j]);
        if(flash===n)b.classList.add("rt-flash");
        nodes[n]=b;place(b,points[n]);map.append(b);
        if(j>0)link(pos(x-100,vertical?500:525),points[n],n,picked[j]===n);
        if(j<4)link(points[n],pos(x+100,vertical?500:525),n,picked[j]===n);
      });
    });
    flash=null;
    const info=el("section","rt-info",body);
    const text=el("div","",info),title=el("strong","",text),copy=el("small","",text);
    const buy=button("","primary",()=>send(selected));info.append(buy);
    const note=el("div","rt-note",body);
    note.textContent=(coop.watching||run.partner?"協力中は戦闘継続":"戦闘停止中")+"　／　各段階で選べるのは1つ　／　"+(t.seal!=null?technique(p.orders,id).name:"この試合のみ有効");
    selected??=nodes.findIndex((_,i)=>canStudy(p,id,i));
    if(selected<0)selected=level===5?t[2]:level===2?8:0;
    function paint(){
      const cash=hero()?.research?.points||0;
      ui["research-amount"].textContent=free?"∞ RP":cash+" RP";
      for(const tab of tabs.querySelectorAll("button"))tab.classList.toggle("available",researchCount(p,tab.dataset.weapon,free)>0);
      const states=nodes.map((b,n)=>{
        const j=stages.findIndex(r=>r.includes(n));
        const state=picked[j]===n?"owned":canStudy(p,id,n)?(free||cash>=treePrice(n)?"ready":"poor"):"locked";
        b.dataset.state=state;b.setAttribute("aria-pressed",String(selected===n));
        return state;
      });
      for(const {path,n,lit} of lines)path.setAttribute("class",lit?"lit":states[n]==="ready"?"next":"");
      const cost=treePrice(selected),state=states[selected];
      title.textContent=names[selected]+"　／　"+desc[selected];
      const row=stages.findIndex(r=>r.includes(selected));
      copy.textContent=state==="owned"?"取得済み":state==="locked"?(picked[row]!=null?"この段階は選択済み":row>=2&&!equipped.evolved?"上位研究には武器と対応サポートの両方がLv.5必要":"前の段階を研究してください"):state==="poor"?"あと "+(cost-cash)+" RP":"選択した研究を確定します";
      buy.disabled=state!=="ready";buy.textContent=state==="owned"?"取得済み":state==="locked"?"未解放":free?"研究する":"研究する　"+cost+" RP";
    }
    paint();panel.refresh=paint;
    function grid(){return el("div","rt-tools",body)}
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
  matchMedia("(max-width:680px)").addEventListener("change",()=>{if(panel.open)render()});
  ui.rp.onclick=()=>{
    if(!hero()||(!coop.watching&&mode!=="playing"))return;
    keys.clear();pointer=null;id=hero().weapon;selected=null;
    if(!researchCount(hero(),id,false))id=researchWeapons.find(k=>researchCount(hero(),k,false))||id;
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
    const free=!coop.watching&&run.lab?.allWeapons&&run.lab.free;
    const count=Object.keys(schools).reduce((v,k)=>v+researchCount(p,k,free),0);
    hudValue(ui.rp,"textContent","研究 "+count);
    if(ui.rp.dataset.ready!==String(count>0))ui.rp.dataset.ready=String(count>0);
    hudValue(ui.rp,"title","今選べる研究候補 "+count+"件 （R）");
    if(panel.open){
      if(lastView!==signature(p))render();
      else if(ui["research-amount"].textContent!==(free?"∞ RP":(p.research?.points||0)+" RP"))panel.refresh();
    }
  },180);
}
