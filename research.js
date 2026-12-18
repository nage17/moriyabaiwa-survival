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
const researchWeapons=Object.keys(starterLabels).filter(k=>k!=="random");
const stages=[[0,1,2,3],[4,5,6,7],[8,9],[10,11],[12,13]];
const tierOf=n=>n<4?0:n<8?1:2+Math.floor((n-8)/2);
function branchChoice(t,j){
  return j===0?t.form:j===1?(t.seal==null?null:t.seal+4):t[j-2];
}
const researchRoutes=[
 ["広角十字","十字の判定幅＋50%",85,0],["五連射","扇状攻撃を5方向に",95,1],
 ["環状拡張","円形攻撃の半径＋25%",95,2],["徹甲弾","一点攻撃の直撃威力＋50%",115,3],
 ["焦熱","命中時に2秒炎上",135,4],["氷砕","減速中の敵に威力＋25%",140,5],
 ["高圧伝導","連鎖距離＋100・連鎖威力＋25%",145,6],["極夜駆動","発動間隔をさらに12%短縮",150,7]
];
const researchTotal=14+researchRoutes.length;
const maxRank=n=>n<8?4:1;
function rankOf(t,n){
  if(t.ranks?.[n])return Math.min(maxRank(n),t.ranks[n]);
  if(n>=14||branchChoice(t,tierOf(n))!==n)return 0;
  return n<8&&branchChoice(t,tierOf(n)+1)!=null?2:1;
}
function treePrice(n,t={}){
  const base=n<4?25:n<8?45:n<14?studies[n-8][2]:researchRoutes[n-14][2];
  return Math.ceil(base*(1+.5*rankOf(t,n)));
}
function prerequisites(n){
  if(n>=14)return [researchRoutes[n-14][3]];
  return n<4?[]:stages[tierOf(n)-1];
}
function canStudy(p,id,n){
  if(!Object.hasOwn(schools,id)||!Number.isInteger(n)||n<0||n>=researchTotal)return false;
  const s=p.skills[treeIndex(p,id)];
  if(!s?.attack)return false;
  const t=p.research?.trees[id]||{};
  if(rankOf(t,n)>=maxRank(n))return false;
  return n<4||prerequisites(n).some(k=>rankOf(t,k)>0);
}
function study(p,id,n,free=false){
  if(!canStudy(p,id,n))return false;
  const data=researchData(p),t=data.trees[id]??={},cost=treePrice(n,t);
  if(!free&&data.points<cost)return false;
  if(!free)data.points-=cost;
  if(!t.multi){
    const old=Array.from({length:14},(_,i)=>rankOf(t,i));
    t.ranks=Object.fromEntries(old.map((v,i)=>[i,v]).filter(a=>a[1]));t.multi=true;
  }
  t.ranks[n]=rankOf(t,n)+1;
  if(n<4)t.form=n;
  else if(n<8)t.seal=n-4;
  else if(n<14)t[Math.floor(n/2)-4]=n;
  p.orders.routes[id]=t.form*4+(t.seal??0);
  p.skills[treeIndex(p,id)].branchTime=0;
  return true;
}
function maxResearch(p,id,n){
  const t=researchData(p).trees[id]||{};
  const req=prerequisites(n);
  if(req.length&&!req.some(k=>rankOf(t,k)))maxResearch(p,id,req[0]);
  for(let i=0;i<maxRank(n);i++)if(!study(p,id,n,true))break;
}
function presetResearch(p,id,route,full){
  if(!p.skills[treeIndex(p,id)]?.attack)return;
  if(full){for(let n=0;n<researchTotal;n++)maxResearch(p,id,n);return}
  study(p,id,route>>2,true);study(p,id,4+route%4,true);
}
function researchCount(p,id,free){
  if(!p.skills[treeIndex(p,id)]?.attack)return 0;
  const t=p.research?.trees[id];
  let count=0;
  for(let n=0;n<researchTotal;n++)if(canStudy(p,id,n)&&(free||treePrice(n,t)<=(p.research?.points||0)))count++;
  return count;
}
function rankEffect(n,l){
  if(n>=14)return researchRoutes[n-14][1];
  if(n>=8)l=4;
  if(n<4)return forms[n]+"・威力 "+(100+20*(l-1))+"%";
  return ["威力＋"+(30+l*10)+"%","減速 "+(1.5+.5*l)+"秒","連鎖 最大"+(3+l)+"回","間隔−"+(28+l*4)+"%",
    "威力＋"+(20+l*10)+"%","範囲＋"+(25+l*10)+"%","間隔−"+(20+l*5)+"%","威力＋"+(60+l*20)+"%・間隔＋20%",
    "二重展開・範囲＋"+((l-1)*10)+"%","対ボス "+(1.75+l*.25)+"倍"][n-4];
}
// Original enamel insignia. Shared 48-unit coordinate system.
function insignia(key){
  const paths=[
    "M24 4V44M4 24H44M19 10L24 4 29 10M19 38L24 44 29 38M10 19L4 24 10 29M38 19L44 24 38 29",
    "M24 41L6 13M24 41V5M24 41L42 13M6 21V13H14M34 13H42V21M19 11L24 5 29 11",
    "M41 20A17 17 0 1 0 40 31M33 17L41 22 45 13M34 24A10 10 0 1 0 24 34",
    "M5 41L42 5 34 22 18 35ZM6 25L19 12M23 42L39 26",
    "M23 43Q0 39 14 15L18 24Q28 16 23 4Q43 18 37 34Q34 42 23 43ZM22 41Q17 35 26 26L29 39",
    "M24 4V44M7 14L41 34M7 34L41 14M18 8L24 14 30 8M18 40L24 34 30 40M7 21L15 19 13 11M35 37L33 29 41 27",
    "M26 5H37L26 20H39L13 44 19 28H8Z",
    "M33 5A19 19 0 1 0 43 31Q17 35 33 5ZM7 23H21M5 31H16M34 15V23M30 19H38",
    "M6 14L24 5 42 14V34L24 43 6 34ZM6 14L24 24 42 14M24 24V43M15 10L33 19",
    "M6 18V6H18M30 6H42V18M42 30V42H30M18 42H6V30M15 33L33 15M22 15H33V26",
    "M5 12L18 24 5 36M18 12L31 24 18 36M31 12L44 24 31 36",
    "M11 36A18 18 0 1 1 37 36M24 29L36 13M12 24H16M24 10V14M13 13L16 16M17 39H31",
    "M4 18L24 6 44 18 24 30ZM5 26L24 38 43 26M10 35L24 44 38 35",
    "M24 4V15M24 33V44M4 24H15M33 24H44M39 24A15 15 0 1 1 9 24A15 15 0 1 1 39 24M21 24H27"
  ];
  const arms={sword:"M8 40L16 32M10 25L23 38M14 29L34 6 42 5 41 14 20 34Z",crystal:"M24 4L40 18 24 44 8 18ZM8 18H40M24 4L18 18 24 44 30 18Z",axe:"M8 42L36 5M19 9Q24 29 43 28L38 12Z",bow:"M8 8Q40 8 40 40ZM9 39L40 8M30 8H40V18",hammer:"M8 42L27 21M15 12L23 4 43 22 35 31Z",scythe:"M12 41L24 9M6 14Q36 -5 42 30Q29 12 6 14Z",spear:"M6 42L30 18M24 17L43 4 32 24Z",fist:"M11 38L6 20 12 17 18 24V8H24V19 5H30V19 8H36V21 13H41V30L33 42H14Z"};
  return '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="'+(arms[key]||paths[key]||paths[key-14])+'" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/></svg>';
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
    selected=n;render();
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
      b.dataset.weapon=k;b.insertAdjacentHTML("afterbegin",insignia(k));
      b.setAttribute("aria-pressed",String(k===id));tabs.append(b);
    }
    const equipped=p.skills[treeIndex(p,id)];
    const levels=Array.from({length:researchTotal},(_,n)=>rankOf(t,n));
    el("strong","rt-rank",tabs,"研究等級　"+levels.reduce((a,b)=>a+b,0)+" / 46");
    const map=el("div","rt-map",body);
    const names=[...schools[id][0],...seals.map(a=>a[0]),...studies.map(a=>a[0]),...researchRoutes.map(a=>a[0])];
    const nodes=[],lines=[];
    const mobile=matchMedia("(max-width:680px)").matches;
    const points=mobile?
      [[12,42],[88,42],[12,58],[88,58],[17,29],[83,29],[17,71],[83,71],[50,29],[50,71],[17,17],[83,17],[17,83],[83,83],[37,39],[63,39],[37,61],[63,61],[17,6],[83,6],[17,94],[83,94]]:
      [[38,35],[62,35],[38,65],[62,65],[23,24],[77,24],[23,76],[77,76],[22,50],[78,50],[7,36],[93,36],[7,64],[93,64],[38,11],[62,11],[38,89],[62,89],[8,11],[92,11],[8,89],[92,89]];
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 100 100");svg.setAttribute("preserveAspectRatio","none");map.append(svg);
    function place(b,[x,y]){b.style.left=x+"%";b.style.top=y+"%"}
    const core=el("div","rt-core",map);
    core.innerHTML=insignia(id);
    el("strong","",core,starterLabels[id]+"兵装");place(core,[50,50]);
    for(let n=0;n<researchTotal;n++){
      const j=tierOf(n),l=levels[n];
      const parent=n>=14?points[n-14]:j===0?[50,50]:points[prerequisites(n).slice().sort((a,b)=>{
        const score=i=>(levels[i]?0:200)+Math.hypot(points[i][0]-points[n][0],points[i][1]-points[n][1]);
        return score(a)-score(b);
      })[0]];
      const [x,y]=parent,[u,v]=points[n];
      const path=document.createElementNS(svg.namespaceURI,"path");
      const flip=!mobile&&Math.abs(x-u)>45;
      path.setAttribute("d","M"+x+" "+y+(flip?(v>50?" Q50 105 ":" Q50 -5 "):" L")+u+" "+v);
      path.setAttribute("vector-effect","non-scaling-stroke");
      svg.append(path);lines.push({path,n,lit:l>0});
      const b=button("","rt-node",()=>{selected=n;paint()});
      b.title=names[n]+"　"+rankEffect(n,Math.min(l+1,4));
      b.setAttribute("aria-label",names[n]+" Lv."+l+" "+b.title);
      if(n>=14)b.classList.add("rt-side");
      const icon=el("span","rt-medal",b);icon.innerHTML=insignia(n);
      el("span","rt-stars4",b,"★".repeat(l)+"☆".repeat(maxRank(n)-l));
      el("strong","",b,names[n]+(n<8?" Lv."+l:""));
      b.style.setProperty("--ink",seals[n-4]?.[2]||["#ffdf94","","#b0f7d2","#ff9e65","#ffde71"][j]||"#ffcb78");
      if(flash===n)b.classList.add("rt-flash");
      nodes.push(b);place(b,points[n]);map.append(b);
    }
    flash=null;
    const info=el("section","rt-info",body);
    const text=el("div","",info),title=el("strong","",text),copy=el("small","",text);
    const buy=button("","primary",()=>send(selected));info.append(buy);
    const note=el("div","rt-note",body);
    note.textContent=(coop.watching||run.partner?"協力中は戦闘継続":"戦闘停止中")+"　／　取得ですぐ次の枝へ　／　攻撃型は順番に発動・属性は併用";
    selected??=nodes.findIndex((_,i)=>canStudy(p,id,i));
    if(selected<0)selected=t[2]??0;
    function paint(){
      const cash=hero()?.research?.points||0;
      ui["research-amount"].textContent=free?"∞ RP":cash+" RP";
      for(const tab of tabs.querySelectorAll("button"))tab.classList.toggle("available",researchCount(p,tab.dataset.weapon,free)>0);
      const states=nodes.map((b,n)=>{

        const state=levels[n]===maxRank(n)?"owned":canStudy(p,id,n)?(free||cash>=treePrice(n,t)?"ready":"poor"):"locked";
        b.dataset.state=state;b.setAttribute("aria-pressed",String(selected===n));
        return state;
      });
      for(const {path,n,lit} of lines)path.setAttribute("class",lit?"lit":states[n]==="ready"?"next":"");
      const l=levels[selected],cost=treePrice(selected,t),state=states[selected],j=tierOf(selected);
      title.textContent=names[selected]+(selected<8?"　Lv."+l+(l<4?" → "+(l+1):" MAX"):"")+"　／　"+rankEffect(selected,Math.min(l+1,4));
      copy.textContent=state==="owned"?"研究完了":state==="locked"?"必要な研究　"+prerequisites(selected).map(i=>names[i]).join(" または "):state==="poor"?"あと "+(cost-cash)+" RP":l?"追加強化は任意です":"取得後も他の枝を研究できます";
      buy.disabled=state!=="ready";buy.textContent=state==="owned"?"最大強化":state==="locked"?"未解放":(l?"強化する":"研究する")+(free?"":"　"+cost+" RP");
    }
    paint();panel.refresh=paint;
    if(debug)body.insertBefore(note,map);
    function grid(){const tools=el("div","rt-tools",body);body.insertBefore(tools,map);return tools}
    if(debug){
      const tools=grid();
      function evolve(){
          const index=treeIndex(p,id),s=p.skills[index];
          for(const kind of ["attack","support"])while(s[kind]<5)applySkill(p,{index,kind,evolves:s[kind]===4&&s[kind==="attack"?"support":"attack"]===5});
          s.evolved=true;updateSkillBar();
        }
      tools.append(button("選択した枝を最大化","tool",()=>{
        evolve();
        maxResearch(p,id,selected);updateSkillBar();render();
      }));
      tools.append(button(free?"消費なし ON":"消費なし OFF","tool",()=>{run.lab.free=!free;render()}),
        button("この武器を進化","tool",()=>{evolve();render()}));
      tools.append(button("全方向を最大化","tool",()=>{evolve();presetResearch(p,id,0,true);updateSkillBar();render()}),button("＋1000 RP","tool",()=>{data.points+=1000;render()}),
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
