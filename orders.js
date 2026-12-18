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
    const impacts=[];
    fx.push({x,y,radius,rays,m,w,id,form:f,flags,impacts,life:.42});
    const struck=new Set();
    const dmg=power*(f===3?1.85:f===2?.8:1)*(id==="fist"?fistMultiplier(run.kills):1);
    for(const e of candidates){
      const dx=e.x-x,dy=e.y-y;
      if(Math.hypot(dx,dy)>radius+e.type.size)continue;
      if(rays.length&&!rays.some(a=>dx*Math.cos(a)+dy*Math.sin(a)>=0&&Math.abs(dx*Math.sin(a)-dy*Math.cos(a))<=w+e.type.size))continue;
      if(impacts.length<5&&!impacts.some(h=>Math.hypot(h.x-dx,h.y-dy)<58))impacts.push({x:dx,y:dy});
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
function branchRing(m){
  const key="ring:"+m;
  if(branchTiles.has(key))return branchTiles.get(key);
  const tile=document.createElement("canvas"),s=128;
  tile.width=s;tile.height=s;
  const g=tile.getContext("2d"),ink=seals[m]?.[2]||"#ffdf9a";
  const glow=ink+"54";
  function stroke(path,color,width=1){
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();
    path.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
  }
  g.translate(64,64);
  {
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
  if(id==="bow"){
    plate(steel,-31,-10,0,0,-31,10,-24,0);plate(white,-31,-10,0,0,-24,0);
    for(const y of [-1,1])plate("#ee5031",-67,0,-80,y*8,-94,y*8,-86,0);
  }else if(id==="spear"){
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
    if(id==="hammer"){g.fillStyle=steel;g.fillRect(-38,-21,35,42);g.fillStyle=white;g.fillRect(-7,-22,7,44);plate(gold,-34,0,-20,-14,-8,0,-20,14)}
    else for(let i=-2;i<=1;i++){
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
// Eight different engraved trails. Quantize alpha for crisp pixels at all scales.
function forgedTrail(id,m){
  const key=[id,m].join("/");
  if(branchTiles.has(key))return branchTiles.get(key);
  const c=document.createElement("canvas"),g=c.getContext("2d");
  c.width=128;c.height=48;g.translate(0,24);
  const a=seals[m]?.[2]||"#ffb536",b="#fffbdc";
  function shape(color,...v){
    g.beginPath();for(let i=0;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);
    g.closePath();g.fillStyle=color;g.fill();
  }
  function line(color,...v){
    g.beginPath();for(let i=0;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);
    g.strokeStyle=color;g.stroke();
  }
  shape(a+"60",0,0,92,-6,126,0,92,6);
  for(const side of [-1,1]){
    g.save();g.scale(1,side);
    switch(id){
      case "sword":
        shape(a,3,1,60,13,99,11,125,0,91,7,50,8);
        line(b,32,9,74,15,99,11,116,4);break;
      case "crystal":
        for(let i=0;i<4;i++){
          const x=19+i*25,y=5+i*2;
          shape(a,x-9,y,x,y-5,x+14,y,x,y+5);
          shape(b,x-7,y,x,y-4,x+7,y);
        }break;
      case "bow":
        for(let j=0;j<3;j++)line(j?a:b,12+j*12,4+j*5,83+j*6,3+j*3,119,1);
        break;
      case "spear":
        line(a,12,1,74,6,111,1);
        shape(b,72,1,82,13,88,16,81,4,90,1,84,13,94,1);break;
      case "axe":
        for(let j=0;j<4;j++){
          const x=26*j;shape(a,x,1,x+17,9,x+6,17,x+30,10,x+25,3);
          line(b,x+7,17,x+30,10,x+26,6);
        }break;
      case "scythe":
        shape(a,5,1,37,16,71,21,103,14,124,0,87,12,50,14);
        line(b,30,14,70,21,95,17,118,5);break;
      case "hammer":
        line(a,0,1,39,4,46,13,64,9,74,18,100,9,118,2);
        line(b,74,18,77,10,89,4,106,6);
        shape(a,98,2,89,18,99,14,116,1);break;
      case "fist":
        shape(a,1,2,33,10,28,4,76,18,65,9,102,15,118,0);
        shape(b,34,2,86,11,79,5,99,10,111,0);break;
    }
    if(m===0)for(let i=0;i<6;i++)shape("#ff8429",16*i,15-i%3,16*i+16,7,16*i+6,8);
    if(m===1)for(let i=1;i<6;i++)shape("#aaeaff",20*i,6,20*i-5,19-i%3*4,20*i+4,5);
    if(m===2)line(b,2,6,31,16,29,7,62,13,55,5,82,16,114,2);
    if(m===3)for(let j=1;j<12;j++)line("#eebcff",j*10,j%2?14:17,j*10+6,j%2?14:17);
    g.restore();
  }
  shape(b,0,0,95,-2,127,0,95,2);
  const data=g.getImageData(0,0,128,48);
  for(let i=3;i<data.data.length;i+=4)data.data[i]=Math.round(data.data[i]/85)*85;
  g.putImageData(data,0,0);branchTiles.set(key,c);return c;
}
// Discrete impact frames, shared by all targets hit in one volley.
function forgeImpact(id,m,frame){
  const key="impact/"+id+"/"+m+"/"+frame;
  if(branchTiles.has(key))return branchTiles.get(key);
  const tile=document.createElement("canvas");tile.width=tile.height=72;
  const g=tile.getContext("2d"),t=frame/9,q=1-(1-t)**3;
  g.translate(36,36);
  const ink=seals[m]?.[2]||"#ffba42",hot="#fffbd9",shade=["#b82134","#246bea","#ed6c17","#7535d4"][m]||"#db4327";
  function dot(x,y,size,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),size,size)}
  function cut(x,y,X,Y,w,c){
    const steps=Math.ceil(Math.hypot(X-x,Y-y))||1;
    for(let j=0;j<=steps;j++){
      const f=j/steps,d=Math.max(1,Math.round(w*(1-f)));
      dot(x+(X-x)*f-d/2,y+(Y-y)*f-d/2,d,c);
    }
  }
  function arc(r,start,length,flat){
    for(let i=0;i<72;i++){
      const a=start+length*i/72,h=Math.sin(i*Math.PI/72);
      const x=r*Math.cos(a),y=r*Math.sin(a)*flat;
      dot(x,y,1+Math.floor(5*h),shade);dot(x,y,1+Math.floor(3*h),ink);
      if(i>18&&i<63)dot(x,y,1,hot);
    }
  }
  const r=9+21*q;
  switch(id){
    case "sword":case "scythe":
      for(let i=0;i<(id==="sword"?2:3);i++){
        g.rotate(id==="sword"?1.57:2.094);
        arc(r*.88,q*3,2.45,1);
        if(id==="sword"){cut(-r,0,r,0,6,ink);cut(-r,0,r,0,2,hot)}
        else arc(r*.65,q*3+.6,1.9,1);
      }break;
    case "hammer":case "axe":
      arc(r,0,6.29,.37);
      for(let i=0;i<9;i++){
        const x=(i-4)*6*q,y=-(8+i*13%22)*4*t*(1-t);
        dot(x,y,5,"#322336");dot(x,y,4,shade);dot(x,y,2,ink);
        cut(x*.35,1,x,y,3,ink);
      }
      if(id==="axe")cut(0,5,4,-33,10,hot);
      break;
    case "fist":
      arc(r,0,6.29,.94);arc(r*.62,-q*3,4,.94);
      for(let i=0;i<7;i++){g.rotate(.898);cut(3,0,r,0,8,shade);cut(3,0,r-3,0,5,ink)}
      break;
    case "spear":case "bow":
      g.rotate(1.57);arc(r*.85,0,6.29,.29);g.rotate(-1.57);
      for(const y of [-1,1]){
        cut(-r,0,r,0,5,ink);cut(-r,0,r,0,2,hot);
        cut(1,0,id==="bow"?-r:r,y*r*.48,4,ink);
      }break;
    case "crystal":
      for(let i=0;i<6;i++){
        g.rotate(Math.PI/3);cut(r*.42,0,r,0,8,shade);
        cut(r*.42,-1,r,-1,5,ink);cut(r*.42,-2,r-3,-2,2,hot);
      }break;
  }
  for(let i=0;i<14;i++){
    const a=i*2.4,d=(12+i*17%22)*q;
    cut(d*Math.cos(a),d*Math.sin(a),1.27*d*Math.cos(a),1.27*d*Math.sin(a),2,i%2?ink:hot);
  }
  if(frame<6)for(let j=0;j<4;j++){g.rotate(1.57);cut(0,0,19-frame*3,0,9-frame,hot)}
  branchTiles.set(key,tile);return tile;
}
function drawBranches(p){
  if(!p.branchFx?.length)return;
  ctx.save();ctx.imageSmoothingEnabled=false;
  for(const {x,y,radius:r,rays,m,w,life,impacts=[],form=0,id="sword",flags=0} of p.branchFx){
    const t=1-life/.42,u=1-Math.max(0,1-t*1.9)**3,ring=!rays.length;
    const tile=ring?branchRing(m):forgedTrail(id,m,form);
    const icon=branchWeapon(id);
    const span=r*(.32+.68*u),size=(flags&1?35:26)+(flags&4?7:0);
    ctx.save();ctx.translate(x,y);
    ctx.globalAlpha*=Math.min(1,(1-t)*1.7)*.84;
    ctx.save();
    if(ring){
      ctx.rotate((m===3?-1:1)*t*(flags&8?2:1));
      ctx.drawImage(tile,-span,-span,2*span,2*span);
      if(form===3){
        ctx.rotate(.42-t*(flags&8?2:1));ctx.rotate(Math.PI/2);
        const reach=Math.min(186,span*1.35);
        ctx.drawImage(forgedTrail(id,m),-reach-70*(1-u),-25,reach,50);
        ctx.drawImage(icon,-94-70*(1-u),-24,96,48);
      }else{
        const sweep=forgedTrail(id,m);
        for(let j=0;j<8;j++){
          ctx.rotate(Math.PI/4);ctx.save();
          ctx.translate(span*.8,0);ctx.rotate(Math.PI/2);
          ctx.drawImage(sweep,-span*.38,-Math.min(40,span*.16),span*.76,Math.min(80,span*.32));
          ctx.restore();
        }
      }
      if(flags&2||flags&16){
        ctx.rotate(.26-t*2);ctx.drawImage(tile,-span*.71,-span*.71,span*1.42,span*1.42);
      }

    }else for(const a of rays){
      ctx.save();ctx.rotate(a);
      const h=Math.max(14,w)*(flags&1?1.25:1);
      const len=Math.min(span,id==="spear"?114:id==="bow"?63:size*2.4);
      const tail=span*Math.max(0,(t-.42)*1.47);
      ctx.drawImage(tile,tail,-h,Math.max(1,span-len*.36-tail),h*2);
      if(flags&2){
        ctx.fillStyle="#ffefd2";
        for(let j=0;j<6;j++)ctx.fillRect(span*(.1+j*.13+t*.12),h*(j%2?1:-1)*(.6+.35*t),5,2);
      }
      ctx.drawImage(icon,span-len,-len/4,len,len/2);
      ctx.restore();
    }
    ctx.restore();
    const frame=Math.max(0,Math.min(9,Math.floor(t*10)));
    const burst=forgeImpact(id,m,frame);
    function strike(dx,dy,d){
      ctx.save();ctx.translate(dx,dy);
      if(id==="spear"||id==="bow")ctx.rotate(Math.atan2(dy,dx));
      ctx.drawImage(burst,-d/2,-d/2,d,d);ctx.restore();
    }
    if(form===3)strike(0,0,Math.min(195,r*1.7));
    else for(const hit of impacts)strike(hit.x,hit.y,(flags&8?111:82)+(flags&32?16:0));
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
