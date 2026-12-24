"use strict";
function researchData(p){
  return p.research??={points:0,trees:{}};
}
function earnResearch(amount){
  if(run.op){
    researchData(run.player).points+=marchRP(run.op,amount);
    return;
  }
  for(const p of [run.player,run.partner])if(p)researchData(p).points+=amount*(run.ex&&amount===1?2:10);
}
function treeIndex(p,id){
  if(id===p.weapon)return 0;
  if(p.skills.length<=extraStart)return -1;
  const pos=researchWeapons.indexOf(id),first=researchWeapons.indexOf(p.weapon);
  if(pos>=0&&first>=0)return extraStart+pos-Number(pos>first);
  return -1;
}
const studies=[
 ["強化鋼","追加技の威力＋40%（加算）",1250],
 ["長距離化","射程・範囲＋40%",1750],
 ["高速機関","間隔を20%短縮",3000],
 ["過負荷","威力＋65%（加算）・間隔＋15%",4000],
 ["戦域拡張","射程・範囲＋25%",5500],
 ["終端増幅","対ボス追加技の威力＋55%",6500]
];
const researchWeapons=Object.keys(starterLabels).filter(k=>k!=="random");
const stages=[[0,1,2,3],[4,5,6,7],[8,9],[10,11],[12,13]];
const tierOf=n=>n<4?0:n<8?1:2+Math.floor((n-8)/2);
function branchChoice(t,j){
  return j===0?t.form:j===1?(t.seal==null?null:t.seal+4):t[j-2];
}
const researchRoutes=[
 ...[2500,2500,2500,2500].map((price,i)=>[null,null,price,i]),
 ["焦熱","命中時に2秒炎上",3500,4],["氷砕","減速中の敵に威力＋20%",3500,5],
 ["高圧伝導","連鎖距離＋100・連鎖威力＋25%",3500,6],["極夜駆動","発動間隔をさらに12%短縮",3500,7]
];
const researchTotal=14+researchRoutes.length;
const maxRank=n=>n<8?4:1;
function rankOf(t,n){
  if(t.ranks?.[n])return Math.min(maxRank(n),t.ranks[n]);
  if(n>=14||branchChoice(t,tierOf(n))!==n)return 0;
  return n<8&&branchChoice(t,tierOf(n)+1)!=null?2:1;
}
const rankCosts=[[250,750,1500,3500],[450,1050,2000,4000]];
function rankCost(n,rank){
  return n<8?rankCosts[n<4?0:1][rank]??0:n<14?studies[n-8][2]:researchRoutes[n-14][2];
}
function treePrice(n,t={}){return rankCost(n,rankOf(t,n))}
function remainingResearch(levels){
  let cost=0;
  levels.forEach((level,n)=>{for(let j=level;j<maxRank(n);j++)cost+=rankCost(n,j)});
  return cost;
}
function prerequisites(n){
  if(n>=14)return [researchRoutes[n-14][3]];
  return n<4?[]:stages[tierOf(n)-1];
}
function hasResearchWeapon(p,id){
  if(run?.op&&p===run.player&&run.op.bag.arms.includes(id))return true;
  return !!p.skills[treeIndex(p,id)]?.attack;
}
function canStudy(p,id,n){
  if(!Object.hasOwn(schools,id)||!Number.isInteger(n)||n<0||n>=researchTotal)return false;
  if(!hasResearchWeapon(p,id))return false;
  const t=p.research?.trees[id]||{};
  if(rankOf(t,n)>=maxRank(n))return false;
  return n<4||prerequisites(n).some(k=>rankOf(t,k)>0);
}
function study(p,id,n,free=false){
  if(!canStudy(p,id,n))return false;
  const data=researchData(p),t=data.trees[id]??={},cost=treePrice(n,t);
  if(!free&&data.points<cost)return false;
  if(!free){if(run?.op)syncLedger();data.points-=cost;if(run?.op)syncLedger()}
  if(!t.multi){
    const old=Array.from({length:14},(_,i)=>rankOf(t,i));
    t.ranks=Object.fromEntries(old.map((v,i)=>[i,v]).filter(a=>a[1]));t.multi=true;
  }
  t.ranks[n]=rankOf(t,n)+1;
  if(n<4)t.form=n;
  else if(n<8)t.seal=n-4;
  else if(n<14)t[Math.floor(n/2)-4]=n;
  p.orders.routes[id]=t.form*4+(t.seal??0);
  const skill=p.skills[treeIndex(p,id)];
  if(skill){skill.branchTime=0;skill.volley=null}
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
  if(!hasResearchWeapon(p,id))return 0;
  const t=p.research?.trees[id];
  let count=0;
  for(let n=0;n<researchTotal;n++)if(canStudy(p,id,n)&&(free||treePrice(n,t)<=(p.research?.points||0)))count++;
  return count;
}
function rankEffect(n,l,id){
  if(n>=14&&n<18)return weaponPaths[id][n-14][0]+"・"+weaponPaths[id][n-14][4];
  if(n>=14)return researchRoutes[n-14][1];
  if(n>=8)return studies[n-8][1];
  if(n<4)return pathText(id,n)+"・威力 "+(100+15*(l-1))+"%";
  return ["威力＋"+(15+l*10)+"%","敵を"+(1.5+.5*l)+"秒遅くする","近くの敵へ最大"+(3+l)+"回飛び移る","出る間隔−"+(12+l*4)+"%",
    ][n-4];
}
// Pixel art is rasterized once, with a fixed light source at the top left.
const labArt=new Map();
function forgeArt(key){
  if(labArt.has(key))return labArt.get(key);
  const c=document.createElement("canvas");c.width=c.height=32;
  const g=c.getContext("2d");
  g.translate(16,16);
  const W="#fff8cc",Y="#ffbf39",R="#fb4827",B="#5ddfff",S="#7896cd",D="#20142b",P="#ca80ff";
  function poly(color,...p){
    g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.closePath();g.fillStyle=color;g.fill();
  }
  function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
  function repeat(n,draw){g.save();for(let i=0;i<n;i++){draw(i);g.rotate(Math.PI*2/n)}g.restore()}
  function circle(r,color,width=2,start=0,end=6.29){
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.arc(0,0,r,start,end);g.stroke();
  }
  function bolt(col){poly(col,-6,-13,7,-13,1,-3,10,-3,-6,14,-2,2,-10,2);poly(W,-4,-12,3,-12,-5,0,-8,0)}
  function flame(col){poly(col,-12,4,-9,-7,-5,-2,0,-15,6,-3,10,-7,12,5,6,13,-6,13);poly(Y,-8,6,-2,-1,0,-7,7,6,4,13,-4,13);poly(W,-4,10,1,2,3,13,-3,13)}
  function star(col){poly(col,0,-14,4,-5,15,-4,7,3,9,14,0,8,-10,14,-7,3,-15,-4,-4,-5);poly(W,0,-12,0,1,-11,-3,-3,-3)}
  if(typeof key==="string"){
    g.rotate(-.785);rect(-14,-1,20,3,Y);
    if(key==="spear"||key==="bow"){
      poly(R,-3,0,-12,-6,-7,-1,-13,5);
      poly(S,-5,0,1,-5,16,0,1,5);poly(W,-5,0,1,-5,16,0);
      rect(-6,-3,3,6,Y);
    }else if(key==="axe"||key==="hammer"){
      poly(S,1,-11,13,-14,10,0,13,14,1,11,3,0);rect(4,-11,5,22,Y);
      if(key==="axe")repeat(2,()=>poly(W,0,-8,15,-13,7,-14,-2,-12,-8,-6));
    }else if(key==="fist"){
      for(let i=-2;i<2;i++){rect(-8,i*6,18,5,R);rect(-4,i*6,15,3,Y);rect(7,i*6,4,2,W)}
      rect(-12,-9,4,18,S);
    }else if(key==="scythe"){
      poly(S,4,-11,11,-6,13,3,6,10,-10,12,3,5);
      poly(W,10,-6,15,2,9,10,-10,12,6,7);
    }else{
      const h=key==="crystal"?10:4;
      poly(S,-7,0,0,-h,16,0,0,h);poly(key==="crystal"?B:W,-7,0,0,-h,16,0);
      rect(-7,-7,3,14,Y);
    }
  }else switch(key){
    case 0:case 14:repeat(4,()=>{rect(-2,-10,4,10,Y);poly(W,0,-15,4,-8,-4,-8);if(key===14)rect(5,-10,3,6,R)});break;
    case 1:case 15:g.rotate(-1);for(let i=0;i<(key===1?3:5);i++){poly(i%2?Y:W,-1,7,-1,-8,-3,-8,0,-15,3,-8,1,-8,1,7);g.rotate(key===1?1:.5)}break;
    case 2:case 16:circle(12,B,2);repeat(3,()=>poly(W,0,-14,11,-8,13,1,8,-5));if(key===16)circle(7,Y);break;
    case 3:circle(10,R,3);repeat(4,()=>rect(-1,-15,2,10,W));rect(-2,-2,4,4,Y);break;
    case 4:flame(R);break;
    case 5:repeat(6,()=>{rect(-1,-14,3,15,B);poly(W,-6,-12,0,-9,6,-12,0,-5)});break;
    case 6:bolt(Y);break;
    case 7:circle(10,P,3);repeat(12,()=>rect(-1,-14,2,3,W));rect(-1,-8,2,9,W);rect(0,-1,7,2,Y);break;
    case 8:for(const y of [-7,3]){poly(S,-13,y,8,y-5,14,y,12,y+5,-11,y+7);poly(W,-13,y,7,y-5,13,y,-9,y+3)}break;
    case 9:repeat(4,()=>poly(B,2,-4,8,-10,3,-10,13,-14,11,-3,9,-8,4,-2));circle(4,W);break;
    case 10:for(const x of [-14,-6,2])poly(x===2?W:Y,x,-10,x+5,-10,x+13,0,x+5,10,x,10,x+8,0);break;
    case 11:repeat(10,()=>rect(-2,-14,4,6,R));circle(9,Y,4);bolt(R);break;
    case 12:for(const y of [5,-4]){poly(S,-14,y,0,y-8,14,y,0,y+8);poly(W,-14,y,0,y-8,14,y,0,y+4)}break;
    case 13:star(R);circle(5,Y);break;
    case 17:g.rotate(.7);poly(Y,-5,9,-5,-6,0,-15,5,-6,5,9);rect(-3,-6,2,13,W);rect(-7,10,14,3,R);break;
    case 18:flame(P);rect(-12,9,24,3,R);break;
    case 19:repeat(5,()=>poly(B,-4,-7,-2,-15,3,-10,1,-4));bolt(W);break;
    case 20:repeat(3,()=>circle(12,B,3,0,1.4));bolt(P);break;
    case 21:circle(10,P,5,.3,4.9);star(Y);break;
  }
  const im=g.getImageData(0,0,32,32),d=im.data;
  for(let i=3;i<d.length;i+=4)d[i]=d[i]>95?255:0;
  g.putImageData(im,0,0);labArt.set(key,c);return c;
}
function insignia(key){
  const c=forgeArt(key);
  return '<img alt="" draggable="false" src="'+(c.url??=c.toDataURL())+'">';
}
function drawResearchFoundry(map,mobile){
  const c=document.createElement("canvas"),w=mobile?144:352,h=mobile?320:176;
  c.width=w;c.height=h;c.className="foundry";map.append(c);
  const g=c.getContext("2d"),black="#141321",metal="#38354a",edge="#726075";
  function box(x,y,a,b,color){g.fillStyle=color;g.fillRect(x,y,a,b)}
  function beam(x,y,len){
    box(x,y,len,6,black);box(x,y,len,1,edge);box(x,y+2,len,2,metal);
    for(let j=2;j<len;j+=9)box(x+j,y+2,1,1,edge);
  }
  box(0,0,w,h,"#534052");
  for(let x=0;x<w;x+=24){
    box(x,18,22,h-52,metal);
    for(let y=23;y<h-58;y+=7)for(let i=2;i<22;i+=5)box(x+i,y,4,6,(y+x+i)%9?"#675465":"#ab6861");
    box(x,0,3,h,black);box(x,0,1,h,edge);
  }
  for(let j=0;j<2;j++){
    const y=j?h-72:0;
    for(let x=0;x<w;x+=28)for(let i=0;i<15;i++){
      box(x+i,y+i,3,2,black);box(x+27-i,y+i,3,2,black);
    }
    beam(0,y+14,w);
  }
  for(let x=14;x<w;x+=56){
    box(x,0,1,26,black);box(x-4,24,9,3,black);box(x-3,27,7,2,"#ffda8c");
    for(let i=0;i<12;i++)box(x-4-i,29+i*2,9+i*2,2,"#ffb06918");
  }
  for(const x of [8,w-39]){
    box(x,14,31,5,"#b55830");box(x+4,19,1,24,black);box(x+26,19,1,24,black);
    box(x,43,31,12,black);for(let i=1;i<27;i+=6)for(let j=0;j<5;j++)box(x+i+j,45+j,3,1,"#ffc153");
    box(x+14,55,3,6,black);box(x+14,60,8,3,black);box(x+20,57,2,5,black);
  }
  for(const x of [w/2-59,w/2+45]){
    box(x,18,15,39,"#941d2b");box(x+1,18,1,38,"#eb813b");box(x+13,18,1,38,"#eb813b");
    g.drawImage(forgeArt(13),x+1,23,13,13);
  }
  for(let x=-8;x<w;x+=32){
    const y=h-41-(x*7%19);
    box(x,y,22,h-y,black);box(x+2,y,16,h-y,metal);beam(x-2,y,26);
    box(x+3,y+9,12,20,"#a43a26");box(x+5,y+10,8,18,"#ff923e");
    for(let j=0;j<3;j++)box(x+2,y+12+j*5,14,2,black);
  }
  for(let x=0;x<w;x+=7)box(x,h-34,1,12,black);
  box(0,h-34,w,1,edge);beam(0,h-24,w);box(0,h-18,w,18,black);
  for(const x of [w/2-29,19,w-77]){
    box(x,h-15,58,8,"#7a362d");box(x,h-14,58,3,"#ff9b46");
    for(let i=0;i<56;i+=6)box(x+i,h-12,4,5,metal);
  }
  for(const x of [w/2-40,w/2+33]){
    box(x,h-28,8,18,black);box(x,h-35,7,7,black);box(x-1,h-36,9,3,"#ef912a");box(x+6,h-32,2,2,"#8fdcef");
    box(x+6,h-25,9,3,black);box(x+14,h-24,2,6,edge);
  }
  box(0,0,w,h,"#100f2175");
  const mid=w/2;
  for(let j=0;j<6;j++)box(mid-19-j*3,h-28-j*3,38+j*6,28+j*3,"#ff65280b");
  box(mid-18,h-27,36,23,black);
  for(let j=0;j<7;j++)box(mid-15+j*5,h-25,4,17,metal);
  box(mid-20,h-28,40,5,"#a94728");
  box(mid-18,h-28,36,3,"#ff9426");box(mid-16,h-28,32,1,"#fff1a6");
  box(mid-13,h-26,2,9,"#ffac29");box(mid+7,h-26,3,5,"#ffd643");
  const hook=document.createElement("canvas");hook.width=32;hook.height=44;
  const pen=hook.getContext("2d");
  function bar(x,y,a,b,ink){pen.fillStyle=ink;pen.fillRect(x,y,a,b)}
  for(const x of [7,24])bar(x,0,1,25,black);
  bar(4,23,24,9,black);
  for(let x=5;x<24;x+=6)for(let y=0;y<5;y++)bar(x+y,24+y,3,1,"#f99d2d");
  bar(15,32,3,8,black);bar(15,38,7,3,black);bar(20,35,2,5,black);
  hook.className="forge-hook";hook.style.width=3200/w+"%";map.append(hook);
  for(const x of [w/2-25,w/2+48]){
    const sparks=document.createElement("i");sparks.className="weld";sparks.style.left=x/w*100+"%";sparks.style.bottom=18/h*100+"%";map.append(sparks);
  }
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
      if(!debug&&!hasResearchWeapon(p,k))continue;
      const b=button((run?.op&&k===p.weapon?"装着中　":"")+starterLabels[k],"tool",()=>{id=k;selected=null;render()});
      b.dataset.weapon=k;b.prepend(skillIcon(0,"attack",k));
      b.setAttribute("aria-pressed",String(k===id));tabs.append(b);
    }
    const equipped=p.skills[treeIndex(p,id)];
    const levels=Array.from({length:researchTotal},(_,n)=>rankOf(t,n));
    el("strong","rt-rank",tabs,"研究等級　"+levels.reduce((a,b)=>a+b,0)+" / 46　残り "+remainingResearch(levels).toLocaleString("ja-JP")+" RP");
    const map=el("div","rt-map",body);
    const names=[...schools[id][0],...seals.map(a=>a[0]),...studies.map(a=>a[0]),...researchRoutes.map((a,i)=>i<4?weaponPaths[id][i][3]:a[0])];
    const nodes=[],lines=[];
    const mobile=matchMedia("(max-width:680px)").matches;
    drawResearchFoundry(map,mobile);
    const points=mobile?
      [[12,42],[88,42],[12,58],[88,58],[17,29],[83,29],[17,71],[83,71],[50,29],[50,71],[50,17],[50,83],[50,6],[50,94],[37,39],[63,39],[37,61],[63,61],[17,6],[83,6],[17,94],[83,94]]:
      [[38,35],[62,35],[38,65],[62,65],[23,24],[77,24],[23,76],[77,76],[22,50],[78,50],[7,36],[93,36],[7,64],[93,64],[38,11],[62,11],[38,89],[62,89],[8,11],[92,11],[8,89],[92,89]];
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 100 100");svg.setAttribute("preserveAspectRatio","none");map.append(svg);
    function place(b,[x,y]){b.style.left=x+"%";b.style.top=y+"%"}
    const core=el("div","rt-core",map);
    core.append(skillIcon(0,"attack",id));
    el("strong","",core,starterLabels[id]+"兵装");place(core,[50,50]);
    for(let n=0;n<researchTotal;n++){
      const j=tierOf(n),l=levels[n];
      // Fixed lanes. Alternatives share a tier, so purchasing never reroutes the map.
      const parents=mobile?[[4,5],[6,7]]:[[4,6],[5,7]];
      const sources=n<4?[-1]:n<8?[n-4]:n<10?parents[n-8]:n<14?[n-2]:[n-14];
      const [u,v]=points[n];
      for(const i of sources){
        const path=document.createElementNS(svg.namespaceURI,"path");
        const [x,y]=i<0?[50,50]:points[i];
        path.setAttribute("d","M"+x+" "+y+" L"+u+" "+v);
        path.setAttribute("vector-effect","non-scaling-stroke");
        svg.append(path);lines.push({path,n,lit:l>0&&(i<0||levels[i]>0)});
      }
      const b=button("","rt-node",()=>{selected=n;paint()});
      b.addEventListener("dblclick",event=>{
        event.preventDefault();
        if(b.dataset.state==="ready")send(n);
      });
      b.title="ダブルクリックで取得　"+names[n]+"　"+rankEffect(n,Math.min(l+1,4),id);
      b.setAttribute("aria-label",names[n]+" Lv."+l+" "+b.title);
      if(n>=14)b.classList.add("rt-side");
      const icon=el("span","rt-medal",b);
      const pathIndex=n<4?n:n>=14&&n<18?n-14:-1;
      const spec=weaponPaths[id][pathIndex];
      const badge=spec?.[5];
      const emblem=!badge?n:badge.guard?5:badge.execute?13:badge.targets?15:badge.area==="crowd"?16:badge.push?9:badge.area==="self"?2:badge.direct||badge.rangeBonus?17:badge.finish||badge.crush?3:badge.hop?20:badge.angles?1:badge.hits?10:14;
      icon.innerHTML=insignia(emblem);
      el("span","rp-price",b,"");
      if(n<4)el("span","rt-role",b,spec[1]);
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
    note.textContent=(coop.watching||run.partner?"協力中は戦闘継続":"戦闘停止中")+"　／　ダブルクリックで取得・強化　／　次段は前段のどれか1つで解放・派生は直結のみ";
    selected??=nodes.findIndex((_,i)=>canStudy(p,id,i));
    if(selected<0)selected=t[2]??0;
    function paint(){
      const cash=hero()?.research?.points||0;
      ui["research-amount"].textContent=free?"∞ RP":cash+" RP";
      for(const tab of tabs.querySelectorAll("button"))tab.classList.toggle("available",researchCount(p,tab.dataset.weapon,free)>0);
      const states=nodes.map((b,n)=>{

        const state=levels[n]===maxRank(n)?"owned":canStudy(p,id,n)?(free||cash>=treePrice(n,t)?"ready":"poor"):"locked";
        const price=treePrice(n,t);
        const badge=b.querySelector(".rp-price");
        badge.textContent=state==="owned"?"MAX":state==="locked"?"鍵":state==="poor"?"あと"+(price-cash).toLocaleString()+" RP":free?"✓ 無料":"✓ "+price.toLocaleString()+" RP";
        b.title=names[n]+"　"+badge.textContent;
        b.dataset.state=state;b.setAttribute("aria-pressed",String(selected===n));
        return state;
      });
      for(const {path,n,lit} of lines)path.setAttribute("class",lit?"lit":levels[n]?"":states[n]==="ready"?"next":"");
      const l=levels[selected],cost=treePrice(selected,t),state=states[selected],j=tierOf(selected);
      title.textContent=names[selected]+(selected<8?"　Lv."+l+(l<4?" → "+(l+1):" MAX"):"")+"　／　"+rankEffect(selected,Math.min(l+1,4),id);
      copy.textContent=state==="owned"?"研究完了":state==="locked"?"必要な研究　"+prerequisites(selected).map(i=>names[i]).join(" または "):state==="poor"?"あと "+(cost-cash)+" RP":l?"追加強化は任意です":"取得後も他の枝を研究できます";
      info.dataset.status=state;
      info.style.setProperty("--funded",(free||!cost?100:Math.min(100,cash/cost*100))+"%");
      if(!free&&(state==="poor"||state==="ready"))copy.textContent="所持 "+cash.toLocaleString()+" / 必要 "+cost.toLocaleString()+" RP　"+(state==="poor"?"あと "+(cost-cash).toLocaleString()+" RP":"✓ 研究可能");
      buy.disabled=state!=="ready";buy.textContent=state==="owned"?"最大強化":state==="locked"?"未解放":(l?"強化する":"研究する")+(free?"":"　"+cost+" RP");
    }
    paint();panel.refresh=paint;
    if(debug)body.insertBefore(note,map);
    function grid(){const tools=el("div","rt-tools",body);body.insertBefore(tools,map);return tools}
    if(debug){
      const tools=grid();
      if(!equipped.attack){
        const equip=button(starterLabels[id]+"を取得（Lv.1）","primary",()=>{
          applySkill(p,{index:treeIndex(p,id),kind:"attack"});
          updateSkillBar();selected=null;render();
        });
        tools.append(equip);
        note.textContent="未装備　／　上のタブで武器を選んで取得できます";
        copy.textContent="先に武器を取得してください";
      }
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
      tools.append(button("全方向を最大化","tool",()=>{evolve();presetResearch(p,id,0,true);updateSkillBar();render()}),button("＋10万 RP","tool",()=>{data.points+=100000;render()}),
        button("この武器を初期化","tool",()=>{delete data.trees[id];updateSkillBar();render()}));
    }
  }
  matchMedia("(max-width:680px)").addEventListener("change",()=>{if(panel.open)render()});
  ui.rp.onclick=()=>{
    if(!coop.watching&&run?.op&&mode==="playing"){pauseGame();openJournal(true);return}
    panel.openTree();
  };
  const inResearchMenu=()=>journalOpen()||ui.institute.open;
  panel.openTree=()=>{
    if(!hero()||(!coop.watching&&mode!=="playing"&&!inResearchMenu()))return;
    keys.clear();pointer=null;id=hero().weapon;selected=null;
    if(!run?.op&&!researchCount(hero(),id,false))id=researchWeapons.find(k=>researchCount(hero(),k,false))||id;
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
    if(!active&&!inResearchMenu()){if(panel.open)panel.close();return}
    const free=!coop.watching&&run.lab?.allWeapons&&run.lab.free;
    const count=Object.keys(schools).reduce((v,k)=>v+researchCount(p,k,free),0);
    hudValue(ui.rp,"textContent",(run?.op&&!coop.watching?"遠征手帳":"武器研究")+(fullHud()?" "+(free?"∞":(p.research?.points||0).toLocaleString())+"\u00a0RP":""));
    if(ui.rp.dataset.ready!==String(count>0))ui.rp.dataset.ready=String(count>0);
    if(ui.rp.dataset.count!==String(count))ui.rp.dataset.count=String(count);
    hudValue(ui.rp,"title",(run?.op?"遠征手帳　":"")+"武器研究候補 "+count+"件 （R）");
    if(panel.open){
      if(lastView!==signature(p))render();
      else if(ui["research-amount"].textContent!==(free?"∞ RP":(p.research?.points||0)+" RP"))panel.refresh();
    }
  },180);
}
