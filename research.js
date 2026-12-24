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
// Forge emblems on the shared easel: eight weapon heads, then one emblem per branch.
const forgePictures=(()=>{
  const at=(x,y,a)=>(r,w=0)=>[x+Math.sin(a)*r+Math.cos(a)*w,y-Math.cos(a)*r+Math.sin(a)*w];
  const around=(n,draw,turn=0)=>{for(let i=0;i<n;i++)draw(at(16,16,turn+i*2*Math.PI/n),i)};
  const shot=(k,q,from,to,m="steel")=>{
    k.rod("gold",...q(from),...q(to-3),2.6,2.6);
    k.slab(m,[...q(to),...q(to-5,3.4),...q(to-3.6),...q(to-5,-3.4)],{base:.7,seam:true});
  };
  const haft=(k,to=9)=>{k.rod("hide",4,28,32-to,to,4);for(let i=0;i<3;i++)k.line(5+i*2,24-i*2,7+i*2,26-i*2,"gold",i%2?2:4);k.ball("gold",4.6,27.4,2.4)};
  const blade=(k,m,wide)=>{
    k.rod("hide",4,28,11,21,4);k.ball("gold",4.6,27.4,2.6);
    k.slab(m,[29.6,2.4,25,13-wide*.2,14+wide*.5,21,11-wide*.1,18-wide*.5,19+wide*.2,7],{base:.7,bevel:2.6});
    k.line(14,18,27,5,m,5);k.slab("gold",[6,15,9,14,18,23,17,26,14,26,6,18],{base:.62,seam:true});
  };
  const bolt=(k,m,x=6,y=2,s=1.6)=>{
    k.slab(m,[6,0,13,0,8.6,6.4,13.6,6.4,3,17.6,6,10,.6,10].map((v,i)=>(i%2?y:x)+v*s),{base:.36,bevel:1.2,seam:true});
    k.blaze(m,[6.8,1,11.2,1,7.4,7.2,11.2,7.2,5.6,13,7.4,9.2,2.2,9.2].map((v,i)=>(i%2?y:x)+v*s),{low:.6,gain:.16});
  };
  const orbit=(k,m,r)=>{
    k.ring(m,16,16,r,r-2.6);
    around(3,q=>k.slab("steel",[...q(r+2,-1),...q(r+1,5),...q(r-3,8),...q(r-2.6,1)],{base:.76,seam:true}));
  };
  const spear=k=>{k.rod("hide",3,29,18,14,3.6);k.slab("steel",[29.6,2.4,26,14,19,18,14,13,18,6],{base:.68,bevel:3});k.line(17,14,28,3,"steel",5);k.slab("red",[10,13,14,13,19,18,19,22,15,19,13,16],{base:.56,seam:true});k.line(9,20,12,23,"gold",4)};
  const frost=k=>{
    around(6,q=>{k.rod("blue",...q(0),...q(13.4),3.2,2.4,{shade:false});for(const r of [6,10])for(const s of [-1,1])k.line(...q(r).map(v=>v-.5),...q(r+3,s*3.4).map(v=>v-.5),"blue",4)});
    k.ball("paper",16,16,3.6,3.6,{seam:true});
  };
  return {
    spear,bow:k=>{
      k.shape("hide",(x,y)=>{const q=Math.hypot(x-10,y-22),d=(q-16)/2.2;return Math.abs(d)>1||x<9||y>23?null:.44+.5*(d*((x-10)*-.56+(y-22)*-.64)/q+Math.sqrt(1-d*d)*.53)});
      k.line(9,5,26,22,"paper",4);k.rod("gold",4,28,24,8,2.4);k.slab("steel",[29,3,27,11,21,5],{base:.74,seam:true});
      k.slab("red",[3,23,9,20,9,23,12,23,9,29,3,29],{base:.56,seam:true});
    },
    axe:k=>{haft(k,5);k.slab("steel",[17,4,23,10,28,17,24,24,17,21,15,16,11,11,6,10,9,4],{base:.62,bevel:3});k.line(9,5,16,4,"steel",5);k.line(27,17,23,23,"steel",5);k.slab("red",[17,9,21,9,23,14,19,16,15,12],{base:.6,seam:true})},
    hammer:k=>{haft(k,8);k.slab("steel",[13,2,28,17,22,24,7,9],{base:.6,bevel:2.8});k.slab("gold",[17,6,24,13,18,20,11,13],{base:.62,seam:true});k.star("red",17.6,13,4,{base:.6,shade:false})},
    fist:k=>{
      k.slab("steel",[4,17,28,17,27,24,23,29,9,29,5,24],{base:.6,bevel:2.2});k.slab("iron",[9,21,23,21,21,25.4,11,25.4],{base:.1,shade:false});
      for(let i=0;i<4;i++){k.ring("gold",6+i*6.6,12,4.6,1.8,{seam:true});k.slab("red",[6+i*6.6-2,8,6+i*6.6,3,6+i*6.6+2,8],{base:.66,seam:true})}
    },
    scythe:k=>{k.rod("hide",6,30,20,8,3.6);k.line(9,20,13,22,"gold",4);k.shape("steel",(x,y)=>{const a=Math.hypot(x-13,y-17),b=Math.hypot(x-10.4,y-20.6);return a>14.6||b<13.4||x<3?null:.9-(a-9)*.02-(x+y)*.008});k.line(5,7,14,3,"steel",5);k.slab("gold",[17,6,23,9,21,13,15,10],{base:.6,seam:true})},
    crystal:k=>blade(k,"blue",6),sword:k=>blade(k,"steel",1),
    0:k=>{around(4,q=>shot(k,q,2,14));k.ball("red",16,16,3.6,3.6,{seam:true})},
    14:k=>{around(4,q=>shot(k,q,3,14.6,"red"),Math.PI/4);around(4,q=>shot(k,q,2,14));k.ball("gold",16,16,4,4,{seam:true})},
    1:k=>{for(const a of [-.75,.75,0])shot(k,at(16,28,a),2,a?22:26);k.ball("red",16,27,3.6,3.2,{seam:true})},
    15:k=>{for(const a of [-1.1,1.1,-.55,.55,0])shot(k,at(16,28,a),2,a?21:26,Math.abs(a)===.55?"red":"steel");k.ball("gold",16,27,3.8,3.4,{seam:true})},
    2:k=>orbit(k,"blue",11.6),16:k=>{orbit(k,"blue",11.8);k.ring("gold",16,16,6.6,3.6)},
    3:k=>{k.ring("red",16,16,11.6,8);around(4,q=>k.rod("steel",...q(5),...q(15),2.6,2.6,{seam:true}));k.ball("gold",16,16,3,3)},
    4:k=>k.flame(16,24,1.6),
    18:k=>{k.flame(16,20,1.36,"violet");k.box("iron",3,24,26,5,{base:.6,bevel:1.5});for(let x=5;x<28;x+=4)k.row(x,26,2,"violet",4)},
    5:frost,6:k=>bolt(k,"gold"),
    7:k=>{k.gear("violet",16,16,14.6,12);k.ball("paper",16,16,8.8,8.8,{seam:true,dim:-.12});k.rod("iron",16,17,16,9.4,2);k.rod("red",16,16,21,18,2);for(const [x,y] of [[15,8],[22,15],[15,22],[8,15]])k.px(x,y,"iron",1);k.ball("gold",16,16,1.6,1.6)},
    8:k=>{for(const y of [4,15]){k.slab("steel",[2,y+5,20,y,30,y+3,12,y+8],{base:.8});k.slab("steel",[2,y+5,12,y+8,12,y+13,2,y+10],{base:.52});k.slab("steel",[12,y+8,30,y+3,30,y+8,12,y+13],{base:.3});k.px(5,y+8,"gold",5);k.px(9,y+9,"gold",4);k.line(8,y+4,18,y+1,"steel",5)}},
    12:k=>{for(const [y,m] of [[13,"steel"],[7,"red"],[1,"gold"]]){k.slab(m,[2,y+7,16,y+13,16,y+16.6,2,y+10.4],{base:.4,seam:true});k.slab(m,[30,y+7,16,y+13,16,y+16.6,30,y+10.4],{base:.2,shade:false});k.slab(m,[16,y+1,30,y+7,16,y+13,2,y+7],{base:.74,bevel:1.4,shade:false})}},
    9:k=>{around(4,q=>{k.rod("blue",...q(3),...q(10),3,3);k.slab("blue",[...q(16),...q(8.6,5),...q(10.4),...q(8.6,-5)],{base:.7,seam:true})},Math.PI/4);k.ring("gold",16,16,5.4,2.4,{seam:true})},
    10:k=>{for(let i=0;i<3;i++){const x=2+i*8.6;k.slab(["red","gold","paper"][i],[x,4,x+5.6,4,x+12,16,x+5.6,28,x,28,x+6,16],{base:.62,bevel:1.7,seam:true})}},
    11:k=>{k.gear("red",16,16,15,10);k.ring("iron",16,16,10.6,8.6);bolt(k,"gold",7.4,3.6,1.38)},
    13:k=>{k.star("red",16,17,15,{base:.56,bevel:2});k.ring("gold",16,17,7,4.8,{seam:true});k.star("gold",16,17,3.8,{base:.8})},
    17:k=>{
      k.slab("red",[9,20,4,28,10,27],{base:.5});k.slab("red",[23,20,28,28,22,27],{base:.4});
      k.box("gold",10,13,12,13,{base:.56,bevel:3});k.slab("steel",[10,13,11.4,7,16,1.4,20.6,7,22,13],{base:.62,bevel:2.6});k.row(10,13,12,"gold",1);k.row(10,23,12,"gold",1);k.row(10,24,12,"gold",5);
      k.star("red",16,18.6,4.4,{base:.6,shade:false});k.flame(16,30,.44);
    },
    19:k=>{around(5,q=>k.slab("blue",[...q(4,-4),...q(15,-1.6),...q(11,2.4),...q(5,4)],{base:.6,bevel:1.6}));bolt(k,"gold",6.4,3,1.46)},
    20:k=>{around(3,q=>{for(let i=0;i<5;i++)k.ball("blue",...at(16,16,Math.atan2(q(1)[0]-16,16-q(1)[1])+i*.2)(13.4),2,2,{shade:false})});bolt(k,"violet",6.4,2.6,1.5)},
    21:k=>{k.shape("violet",(x,y)=>Math.hypot(x-16,y-16)>14.4||Math.hypot(x-20,y-13)<10?null:.72-(x+y-20)*.012);k.star("gold",18,16,12,{base:.64,bevel:2.2,seam:true})}
  };
})();
const forgeArt=key=>pixelKit.tile("forge"+key,32,forgePictures[key]);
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
