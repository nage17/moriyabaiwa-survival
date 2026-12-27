"use strict";

const ui = Object.fromEntries([...document.querySelectorAll("[id]")].map(node => [node.id, node]));
let ctx = ui.field.getContext("2d");
function modeLabel(limit){if(limit===1200)return "EX MODE";if(limit===-1)return "BOSS RUSH";if(limit===rushEx.limit)return rushEx.name;return limit===300?"5分モード":limit===420?"7分モード":limit===900?"15分モード":"クイック";}
const timedFinalBoss = new Map([[300,7],[420,13],[900,14],[1200,23]]);
const arena = { x: 1120, y: 810 };
const enemyTypes = [
  { name: "よぴなが", sprite: "yopinaga", hp: 16, speed: 64, size: 9, ink: "#c3a0dc" },
  { name: "いずみ", sprite: "izumi", hp: 16, speed: 64, size: 9, ink: "#80c7d1" },
  { name: "ふせ", sprite: "fuse", hp: 16, speed: 64, size: 9, ink: "#df9b83" },
  { name: "毒素を含んだヨピナガ", sprite: "poison", hp: 55, speed: 49, size: 15, ink: "#a7dc70", skill: "poison" },
  { name: "水術のいずみ", sprite: "water", hp: 66, speed: 52, size: 16, ink: "#70dcff", skill: "water" },
  { name: "冬をエンジョイする吉永", sprite: "winter", hp: 1095, quickHealth: .8, speed: 38, size: 35, ink: "#92d7f4", skill: "winter", boss: true },
  { name: "超陰湿悪魔龍 フセゴン", sprite: "dragon", hp: 1770, quickHealth: .75, speed: 52, size: 43, ink: "#ff8b9f", skill: "dragon", boss: true },
  { name: "三面の巨像", sprite: "trinity", hp: 3600, speed: 48, size: 52, ink: "#ffd36b", skill: "trinity", boss: true },
  { name: "左手で描いた布施", sprite: "leftFuse", hp: 60, speed: 92, size: 17, ink: "#99dce9", skill: "claw" },
  { name: "インディカ米みたいな布施", sprite: "indica", hp: 2450, speed: 51, size: 36, ink: "#78edff", skill: "indica", boss: true },
  { name:"深淵神話 イズミャル",sprite:"myth",hp:2850,speed:54,size:48,ink:"#db88ff",skill:"myth",boss:true },
  { name:"マスター吉永んにゅ",sprite:"master",hp:4300,speed:42,size:87,ink:"#ff8249",skill:"master",boss:true },
  {name:"赤星の帝王",sprite:"sovereign",hp:16000,speed:66,size:85,ink:"#ffd05e",skill:"sovereign",boss:true},
  {name:"まじきも石ころ兄弟",sprite:"rock0",hp:2400,speed:60,size:44,ink:"#6ceaff",skill:"rocks",boss:true},
  {name:"伝説の戦士",sprite:"legend",hp:520000,speed:78,size:41,ink:"#ffcb56",skill:"legend",boss:true},
  {name:"セカイヲスバルヒュドラ",sprite:"hydra",hp:6800,speed:62,size:70,ink:"#a3ff64",skill:"hydra",boss:true},
  {name:"悪魔的コンビ：ながTSUKA＆タイ-T",sprite:"tank",hp:8200,speed:74,size:62,ink:"#ff993e",skill:"tank",boss:true},
  {name:"最終古代兵器たいT Naito",sprite:"naito",hp:780000,speed:92,size:74,ink:"#d58bff",skill:"naito",boss:true},
  {name:wyrmTitle,sprite:"fusion",hp:38000,speed:75,size:91,ink:"#bc86ff",skill:"fusion",boss:true},
  {name:"超難問龍王 インテリズミ",sprite:"intelli",hp:12600,speed:85,size:55,ink:"#7aeaea",skill:"intelli",boss:true},
  {name:"おにぎり",sprite:"onigiri",hp:16,hpFactor:5,speed:64,size:13,ink:"#e6e4d6"},
  {name:"おにぎり部長",sprite:"captain",hp:580,speed:54,size:32,ink:"#ca78ff",skill:"captain"},
  {name:"伝説の剣士 ヨシフ・スターリン",sprite:"polar",hp:640000,speed:168,size:32,ink:"#ff3530",skill:"polar",boss:true},
  {name:"科学部の合挽肉",sprite:"fusion0",hp:1170000,speed:98,size:162,ink:"#d688ff",skill:"mince",boss:true},
  {name:"にんにく革命家",sprite:"garlic",hp:5200,speed:88,size:54,ink:"#c8fb72",skill:"garlic",boss:true},
  {name:"The onigiri",sprite:"oni",hp:1000000,speed:46,size:66,ink:"#fff6dc",skill:"onigiri",boss:true}
];
const skillPairs = [
  { attack: "結晶弾", support: "速射回路", evolution: "革命の流星群",
    attackEffect: "いちばん近い敵に結晶を撃つ。強化すると威力が上がる", supportEffect: "武器の攻撃が速くなる。強化ごとに間隔が15%短くなる",
    effect: "金色の星を敵3体へ同時に撃つ。星は敵を貫通する" },
  { attack: "光の輪", support: "結晶磁石", evolution: "星の結界",
    attackEffect: "自分を囲む光の輪が、触れた敵を攻撃し続ける。強化すると輪と威力が大きくなる", supportEffect: "経験値の結晶を遠くから拾える。強化ごとに範囲＋45",
    effect: "光の輪が大きくなり、中に入った敵の弾を消す" },
  { attack: "落雷", support: "推進靴", evolution: "連鎖雷",
    attackEffect: "近くの敵に雷を落とす。強化すると、当たる敵が増えて間隔も短くなる", supportEffect: "足が速くなる。強化ごとに移動速度＋15%",
    effect: "雷が敵から敵へ飛び移り、最大6体に当たる" },
  { attack: "火球", support: "再生装甲", evolution: "不死鳥の炎",
    attackEffect: "敵の頭上に火の玉を落とし、まわりごと爆発させる。強化すると範囲が広がり、落ちる回数も増える", supportEffect: "強化ごとに最大HP＋20、さらにその場でHPを40回復",
    effect: "不死鳥が敵に急降下して大爆発。当たるとHPを3回復" },
  ...workshop
];

// Special resonance recipes use skill indices, including the three base spells.
const resonances = [
  [2,"cold","極北雷葬",1.6,"氷と雷の大爆発。まわりの敵を遅くし、最大6体に雷で追い打ち","#76eaff"],
  [3,"coal","紅蓮の再臨",2.3,"不死鳥が3回続けて爆発。最初の爆発が当たるとHPを回復し、最後の爆発で敵を燃やす","#ff843b"],
  [1,"field","星環防衛線",.72,"光の輪がいつも敵の弾を消す。波でまわりを攻撃し、ボス以外を押し返す","#92ffc6"],
  ["rail","coil","シベリア超電導鉄道",1.65,"電撃の列車が十字に走る。動きが遅くなっている敵にはダメージ2倍","#ffdb64"],
  ["flare","siren","赤都大空襲",2.5,"最大5体を順に爆撃し、動きを遅くする。ボスに直撃するとダメージ3倍","#ff6788"],
  ["dog","ball","赤星柴犬突撃隊",2,"柴犬3匹が次々に突進。敵を突き抜け、ボス以外を左右に吹き飛ばす","#ffb241"]
].map(([a,b,name,cd,desc,color])=>({
  ids:[a,b].map(k=>typeof k==="number"?k:skillPairs.findIndex(pair=>pair.id===k)),
  name,cd,desc,color
}));
function resonanceHint(index,p,finishing){
  const r=resonances.find(r=>r.ids.includes(index));
  if(!r)return "";
  const other=r.ids.find(i=>i!==index);
  // Name a resonance only once its other half is in hand.
  if(!p.skills[other].attack&&!p.skills[other].support)return "";
  return "　◆ "+(p.skills[other].evolved?(finishing?"共鳴発動！":"進化で共鳴！"):skillPairs[other].evolution+" と共鳴 → ")+r.name;
}
function resonating(p,k){
  const [a,b]=resonances[k].ids;
  return !!(p.skills[a]?.evolved&&p.skills[b]?.evolved);
}
function tickResonance(p,dt){
  const state=p.resonance??={cd:[],fx:[]},fx=state.fx;
  if(!state.version){
    state.version=2;fx.length=0;state.cd=[];delete state.echo;
  }
  const unlocked=[];
  for(let k=0;k<resonances.length;k++){
    if(!resonating(p,k))continue;
    const r=resonances[k];
    if(state.cd[k]==null){
      unlocked.push(r.name);
      state.cd[k]=unlocked.length*.12-.12;
      if(k===0)run.effects=run.effects.filter(e=>e.move!=="cold");
      if(k===1){run.dive=null;run.braziers=[]}
      if(k===3){
        run.tools=run.tools.filter(e=>e.id!=="rail");
        run.effects=run.effects.filter(e=>e.move!=="coil");
      }
    }
    if(k===2){
      state.angle=((state.angle||0)+dt)%(Math.PI*2);
      for(const s of run.threats){
        if(!s.piercing&&s.life>0&&!(s.delay>0)&&distance(p,s)<140+(s.radius||0)){
          s.life=0;
          if(run.particles.length<180)run.particles.push({x:s.x,y:s.y,vx:0,vy:-48,life:.24,color:"#98ffcb"});
        }
      }
    }
    if((state.cd[k]-=dt)>0)continue;
    const targets=run.enemies.filter(e=>e.hp>0&&!e.air&&!(e.reveal>0));
    if(!targets.length){state.cd[k]=.1;continue}
    targets.sort((a,b)=>((k===4||k===1)?Number(!!b.type.boss)-Number(!!a.type.boss):0)||squaredGap(p,a)-squaredGap(p,b));
    state.cd[k]=r.cd;
    const dmg=rewardPower(p,run.op?1.65:2.15)*(160+Math.min(100,p.level)*2)*(p.buff>0?1.5:1);
    function add(center,radius,delay,scale,step=0){
      fx.push({k,x:center.x,y:center.y,radius,age:-delay,dmg:dmg*scale,step});
    }
    if(k===0)add(targets[0],218,.21,1.45*(1+.1*p.gear.coil.support));
    if(k===1)for(let i=0;i<3;i++)add(targets[0],112+i*60,.31+i*.24,1+i*.4,i);
    if(k===2)add(p,202,0,.95+combatLevel(p)*.009);
    if(k===3){
      add(p,615,0,3.3);
      fx.at(-1).angle=Math.atan2(targets[0].y-p.y,targets[0].x-p.x);
    }
    if(k===4)for(const [i,e] of targets.slice(0,5).entries())add(e,105+p.gear.flare.support*12,.35+i*.115,1.65,i);
    if(k===5){shibaPack.launch(p,targets,dmg);continue}
    sample(["shock","nova","ring","rail","raid"][k],k===2?.09:.2,.35);
  }
  if(unlocked.length)announce("◆ 特殊共鳴　"+unlocked.join(" ／ "),3);
  for(let i=fx.length-1;i>=0;i--){
    const f=fx[i],{k,radius:r}=f;
    f.age+=dt;
    if(f.age>.62){fx.splice(i,1);continue}
    if(f.age<0)continue;
    if(k===2){f.x=p.x;f.y=p.y}
    if(f.done)continue;
    const front=r*Math.min(1,f.age/.36);
    const cos=Math.cos(f.angle||0),sin=Math.sin(f.angle||0);
    if(k===3)f.hits??=new Set();
    let hit=false,bolts=0;
    for(const e of run.enemies){
      if(e.hp<=0||e.air||e.reveal>0)continue;
      const ax=e.x-f.x,ay=e.y-f.y,dx=ax*cos+ay*sin,dy=ay*cos-ax*sin,d=Math.hypot(dx,dy);
      if(k===3){
        if(Math.max(Math.abs(dx),Math.abs(dy))>front+e.type.size||Math.min(Math.abs(dx),Math.abs(dy))>25+e.type.size||f.hits.has(e))continue;
        f.hits.add(e);
        if(bolts++<4)run.spells.push(makeBolt({x:e.x-32,y:e.y-44},e,true));
      }else if(d>r+e.type.size)continue;
      hit=true;
      if(k===0||k===4)e.slow=Math.max(e.slow||0,2);
      if(k===2&&!e.type.boss&&!e.dummy&&d>0){
        e.x=fieldBound(e.x+dx/d*74,arena.x);
        e.y=fieldBound(e.y+dy/d*74,arena.y);
      }
      hitEnemy(e,f.dmg*(k===3&&e.slow>0?2:k===4&&e.type.boss&&d<=e.type.size+36?3:1),k===4||k===1&&f.step===2?"blast":"",resonances[k].name);
      if(k===0&&bolts++<6){
        run.spells.push(makeBolt({x:e.x+30,y:e.y-210},e,true));
        e.chillUntil=run.t+1;hitEnemy(e,f.dmg*.85,"",resonances[k].name);
      }
      if(k===1&&f.step===2)e.burn=Math.max(e.burn||0,3);
    }
    if(k===1&&hit&&f.step===0)restoreHp(p,3);
    if(k===1||k===4)sample("boom",k===4?.21:.13,.1,(k===4?.68:.88)+.1*f.step);
    f.done=k!==3||front>=r;
    if(f.done)delete f.hits;
  }
}
const resonanceArt=new Map();
// Seen from above, facing right: size, outline, frames, picture. Each size divides its
// drawn size, so dots stay square. Waves of ice and the guard ring carry no dark outline.
const resonanceDrawings={
  train:[96,true,2,(k,f)=>{
    for(let x=2;x<50;x+=16){
      k.box("iron",x-2,46,6,4,{base:.5});k.box("red",x,40,14.4,16,{base:.5,bevel:1.6});
      k.box("blue",x+2,42.4,10.4,11.2,{base:.3});k.box("steel",x+3,43.4,8.4,4,{base:.72});
      for(let i=0;i<3;i++)k.px(x+4+i*3,51,"gold",4);k.row(x,40,14,"gold",4);k.row(x,55,14,"gold",2);
    }
    k.rod("steel",64,48,84,48,14);for(const x of [67,73,79])k.box("gold",x,41,2,14,{base:.6});
    k.box("red",50,37,15,22,{base:.56,bevel:2});k.box("gold",53.4,41,8,14,{base:.72,bevel:1.4});k.star("red",57.4,48.2,4.6,{base:.6});
    k.ball("iron",77,48,3.2,3.2,{seam:true});k.ball("fire",77,48,f?1.4:2.2,f?1.4:2.2,{shade:false,dim:-.2});
    k.slab("red",[83,38,94.6,48,83,58],{base:.6,bevel:2});k.box("paper",84,45,5,6,{base:.92});
    for(let i=0;i<4;i++)k.row(0,42+i*4,3+(i+f)%2*3,"aqua",5);
  }],
  plane:[66,true,2,(k,f)=>{
    for(const s of [-1,1]){
      const f=a=>a.map((v,i)=>i%2?33+s*v:v),e=s<0?.68:.5;
      k.slab("steel",f([5,1,3,11,8,11,16,3,26,3,20,28,28,28,45,4,56,2,56,0,5,0]),{base:e,bevel:1.6});
      k.line(24,33+s*21,40,33+s*5,"steel",s<0?2:1);k.line(27,33+s*11,37,33+s*11,"steel",2);
      k.rod("iron",29,33+s*10,41,33+s*10,5);k.ball("gold",42,33+s*10,2,2.4,{seam:true});
      k.star("red",25.4,33+s*20,4.4,{base:.62,shade:false});k.box("red",3,s<0?28:35.4,6,2,{base:.6});
    }
    for(const s of [-1,1])k.blaze("fire",[29,33+s*10-2,29-(f?8:4),33+s*10,29,33+s*10+2],{low:.55,gain:.3});
    k.rod("steel",6,33,58,33,6,4,{shade:false});k.ball("iron",59,33,3,2.4);k.ball("blue",44,33,5,2.6,{seam:true});k.row(43,32,3,"blue",5);
  }],
  ice:[64,false,1,k=>{
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,c=Math.cos(a),s=Math.sin(a),at=(...p)=>p.map((v,j)=>j%2?32+p[j-1]*s+v*c:32+v*c-p[j+1]*s);
      for(const d of [-1,1])k.slab("blue",at(8,0,18,d*9,15,d*2),{base:.93,shade:false});
      k.slab("blue",at(0,0,20,-5,31.4,0,20,0),{base:.86,bevel:1.6,shade:false});k.slab("blue",at(0,0,20,0,31.4,0,20,5),{base:.62,bevel:1.6,shade:false});
      k.line(...at(8,-.5).map(v=>v-.5),...at(28,-.2).map(v=>v-.5),"blue",5);
    }
  }],
  crest:[84,false,1,k=>{
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,c=Math.cos(a),s=Math.sin(a),at=(...p)=>p.map((v,j)=>j%2?42+p[j-1]*s+v*c:42+v*c-p[j+1]*s);
      k.slab("aqua",at(31,-7.6,38,-9,41.4,0,38,9,31,7.6,35,0),{base:.62,bevel:1.6,seam:true});
      k.slab("gold",at(32,-2.6,37,0,32,2.6,29.4,0),{base:.7,seam:true});
    }
  }],
  star:[32,true,1,k=>k.star("gold",16,17,15.4,{base:.7,bevel:2.4})]
};
function resonanceSprite(key){
  const [size,outline,frames,paint]=resonanceDrawings[key],f=frames>1?Math.floor(run.t*12)%frames:0;
  return pixelKit.tile("sprite-"+key+f,size,k=>paint(k,f),{outline});
}
function raidBurst(frame){
  const key="raid"+frame;
  if(resonanceArt.has(key))return resonanceArt.get(key);
  const c=document.createElement("canvas");c.width=c.height=96;
  const g=c.getContext("2d"),t=frame/12;
  g.translate(48,48);
  function puff(x,y,r,color){
    g.fillStyle=color;
    for(let j=-Math.floor(r);j<=r;j++){
      const w=Math.round(Math.sqrt(r*r-j*j));
      g.fillRect(Math.round(x)-w,Math.round(y)+j,w*2,1);
    }
  }
  for(let i=0;i<15;i++){
    const a=i*2.4,d=(12+16*t)*(i%3?.95:.48),x=d*Math.cos(a),y=d*Math.sin(a)-t*9;
    const r=(10+i%5)*(1-t*.6);
    puff(x,y,r+1,"#361e33");puff(x,y-2,r,"#71444a");
    puff(x,y+1,r*(1-t),"#e64318");puff(x*.86,y*.86,r*.8*(1-t),"#ffab22");
  }
  puff(0,0,20*(1-t),"#ff8620");puff(0,0,16*(1-t)**2,"#fffbd2");
  for(let i=0;i<32;i++){
    g.rotate(2.4);g.fillStyle=i%3?"#ffca44":"#fffce4";
    g.fillRect((10+30*Math.sqrt(t))*(.68+i%5*.08),0,1+10*(1-t)**3,1+i%2);
  }
  resonanceArt.set(key,c);return c;
}
function drawResonance(p){
  if(!p.resonance?.version)return;
  const sprite=(key,x,y,size)=>ctx.drawImage(resonanceSprite(key),x-size/2,y-size/2,size,size);
  const line=(x,y,a,b,c,w)=>pixelLine(x,y,a,b,c,w);
  ctx.save();ctx.imageSmoothingEnabled=false;
  if(resonating(p,2)){
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(run.t*.12);
    for(let i=0;i<48;i++){
      if(i%6>3)continue;
      const a=i*Math.PI/24;plot(Math.cos(a)*202,Math.sin(a)*202,6,6,i%6===1?"#d6ffe0a0":"#4fcf9c80");
    }
    ctx.rotate(-run.t*.12);ctx.globalAlpha*=.32;sprite("crest",0,0,252);ctx.restore();
  }
  for(const {x,y,radius:r,k,age,step,angle} of p.resonance.fx){
    if(k===2){if(age>=0){ctx.save();ctx.globalAlpha*=.6;blastArt.draw("mint",x,y,r,age/.62);ctx.restore()}continue}
    const t=Math.max(0,age/.62),u=1-t,c=resonances[k].color;
    ctx.save();ctx.translate(x,y);
    ctx.globalAlpha*=Math.min(1,u*2.8)*.9;
    if(age<0){
      if(k===1&&step===0){
        const a=1+age/.31;
        drawFireDive({elapsed:a,duration:1,drift:90,altitude:275,x:0,y:0,evolved:true});
      }else if(k===4){
        pixelRing(0,0,26-age*42,c,3);
        for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);line(16,0,48,0,"#ffdc84",3)}
        if(step===0||step===3){
          ctx.rotate(-.54);sprite("plane",age*990+90,-82,132);
        }
        line(-age*300,age*590,-age*300+9,age*590-18,"#fff2a8",6);
      }else if(k===0){
        ctx.rotate(age*4);sprite("ice",0,0,60-age*420);
      }
      ctx.restore();continue;
    }
    const s=r*(1-u**5);
    if(k===3){
      ctx.rotate(angle||0);
      const front=r*Math.min(1,age/.36);
      for(let i=0;i<4;i++){
        ctx.rotate(Math.PI/2);
        for(const h of [-19,19]){
          ctx.fillStyle="#f6b648";ctx.fillRect(0,h,front,3);
          ctx.fillStyle="#daffff";ctx.fillRect(0,h+3,front,2);
        }
        for(let j=10;j<front;j+=28){
          ctx.fillStyle="#f4c76575";ctx.fillRect(j,-18,4,38);
        }
        for(let j=16;j<front;j+=54)line(j-12,0,j,Math.sin(j+t*30)*17,"#70eaff",3);
        sprite("train",Math.max(0,front-92),0,192);
      }
    }else{
      if(k===0){
        blastArt.draw("frost",0,0,r,t);
        ctx.rotate(t*.55);sprite("ice",0,0,s*1.98);
        sprite("star",0,0,73*u);
      }else if(k===1){
        blastArt.draw("fire",0,0,r,t);
        if(step===2){
          ctx.translate(0,-t*130);ctx.scale(2.4,2.4);
          for(const d of [-1,1]){
            ctx.save();ctx.scale(d,1);ctx.rotate(.65*Math.sin(t*5));
            flamePixels(phoenixWing,-48,-28,3);ctx.restore();
          }
          flamePixels(phoenixBody,-10,-21,3);
        }
      }else if(k===4){
        const size=r*(1.22+.8*Math.min(1,t*4));
        ctx.drawImage(raidBurst(Math.min(11,Math.floor(t*12))),-size/2,-size/2,size,size);
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

const swordPair = {
  attack: "鋼鉄の剣", support: "速射回路", evolution: "赤星の剣舞",
  attackEffect: "近くの敵を剣で斬る。強化すると威力と届く距離が上がる", supportEffect: "剣を振るのが速くなる。強化ごとに間隔が15%短くなる",
  effect: "前も後ろも、まわりの敵をまとめて連続で斬る"
};


const extraStart=skillPairs.length;
function skillPair(index,p=run.player) {
  if(index>=extraStart){const id=extraId(index,p.weapon),pair=starterPairs[id]||(id==="sword"?swordPair:skillPairs[0]);return branchPair({...pair,support:starterLabels[id]+"・"+pair.support},p,id)}
  if (index !== 0){
    const pair=skillPairs[index];
    if(run?.op&&pair.id==="ball")return {...pair,supportEffect:"武器の攻撃が速くなる。強化ごとに攻撃速度＋25%（武器ごとに上限あり）"};
    if(run?.op&&pair.id==="gear")return {...pair,supportEffect:"ボスに強くなる。0.5秒ごとに、ボスの最大HPの0.1%×Lvまでの追加ダメージ"};
    if(run?.op&&pair.id==="dice")return {...pair,effect:"会心（たまに出る大ダメージ）の威力がさらに＋50%"};
    if(run?.op&&pair.id==="cloak")return {...pair,supportEffect:"ボスと守衛以外に強くなる。強化ごとに追加ダメージが最大6%増える"};
    if(run?.op&&pair.id==="union")return {...pair,attackEffect:"攻撃が当たると、近くの敵1体にもダメージ。強化すると遠くの敵まで届く"};
    return pair;
  }
  const pair=branchPair(starterPairs[p.weapon] || (p.weapon==="sword" ? swordPair : skillPairs[0]),p,p.weapon);
  if(run?.op&&p.skills[0].evolved){
    const [name,,bonus]=blueprints[p.weapon];
    return {...pair,attack:name,evolution:name,effect:pair.effect+" ／ "+bonus};
  }
  return pair;
}

function skillIcon(index, kind, weapon = run?.player.weapon) {
  if(index>=extraStart)return skillIcon(0,kind,extraId(index,weapon));
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 24;
  canvas.className = "skill-icon " + kind;
  canvas.setAttribute("aria-hidden","true");
  const support = kind === "support", up = kind === "evolution";
  const id = index === 0 ? (["sword","crystal"].includes(weapon) ? "starter" : weapon)
    : ["starter","halo","thunder","fire"][index] || skillPairs[index].id;
  const tile = index === 0 && !support ? ["spear","fist"].includes(weapon)?skillTile(weapon,false,up):weaponTile(weapon,up) : skillTile(id,support,up);
  canvas.getContext("2d").drawImage(tile,0,0);
  return canvas;
}

let inspectedSkill = null;
function hideSkillTip() {
  ui["skill-tip"].hidden = true;
  inspectedSkill = null;
}
document.addEventListener("pointerdown", event => {
  if (!inspectedSkill?.contains(event.target)) hideSkillTip();
});
ui["skill-bar"].addEventListener("scroll", hideSkillTip);
window.addEventListener("resize", hideSkillTip);

function updateSkillBar(player=run.player) {
  hideSkillTip();
  const bar = ui["skill-bar"];
  bar.replaceChildren();
  for (const kind of ["attack", "support"]) {
    player.skills.forEach((skill, index) => {
      if (!skill[kind]) return;
      const rk=kind==="attack"?resonances.findIndex((r,k)=>r.ids.includes(index)&&resonating(player,k)):-1;
      const fusion=resonances[rk];
      if(fusion&&fusion.ids[1]===index)return;
      const iconKind = kind === "attack" && skill.evolved ? "evolution" : kind;
      const slot = document.createElement("li");
      const level = "Lv." + skill[kind];
      const pair = skillPair(index,player);
      const maximum = 5;
      const title = fusion?"◆ "+fusion.name:pair[iconKind] + "  " + level + "/" + maximum;
      const effect = fusion?fusion.desc+"（"+fusion.cd+"秒ごと）":iconKind === "evolution" ? pair.effect : pair[kind + "Effect"];
      slot.tabIndex = 0;
      slot.setAttribute("aria-label", title + "　" + effect);
      function showTip() {
        inspectedSkill = slot;
        const tip = ui["skill-tip"];
        ui["tip-name"].textContent = title;
        ui["tip-effect"].textContent = effect+(kind==="attack"&&(index===0?player.weapon:extraId(index,player.weapon))==="fist"&&run?"　現在 "+fistMultiplier(run.kills).toFixed(5)+"倍":"");
        tip.hidden = false;
        const box = slot.getBoundingClientRect();
        const panel = bar.parentElement.getBoundingClientRect();
        const left = panel.right + 10, card = tip.getBoundingClientRect(), zoom = uiSize / 100;
        const beside = left + card.width <= innerWidth - 8;
        tip.style.left = (beside ? left : 8) / zoom + "px";
        tip.style.top = clamp(beside ? box.top : panel.bottom + 8, 6, innerHeight - card.height - 6) / zoom + "px";
      }
      slot.addEventListener("pointerenter", e => { if (e.pointerType !== "touch") showTip(); });
      slot.addEventListener("pointerleave", e => { if (e.pointerType !== "touch" && inspectedSkill === slot) hideSkillTip(); });
      slot.addEventListener("focus", showTip);
      slot.addEventListener("blur", () => { if (inspectedSkill === slot) hideSkillTip(); });
      slot.addEventListener("click", showTip);
      if(fusion){
        const seal=document.createElement("canvas");
        seal.width=seal.height=24;seal.className="skill-icon evolution";
        if(rk===5)shibaPack.icon(seal);
        else seal.getContext("2d").drawImage(resonanceTile(rk),0,0);
        slot.style.color=fusion.color;slot.append(seal,"◆");
      }else slot.append(skillIcon(index, iconKind,player.weapon), level);
      bar.append(slot);
    });
  }
}

function skillOptions(p) {
  const choices = [];
  p.skills.forEach((skill, index) => {
    const pair = skillPair(index,p);
    for (const kind of ["attack", "support"]) {
      if(index>=extraStart&&kind==="support"&&!skill.attack)continue;
      const maximum = 5;
      if (skill[kind] >= maximum) continue;
      const next = skill[kind] + 1;
      const other = kind === "attack" ? "support" : "attack";
      const otherMax = 5;
      const forgedOnly = index===0 && !!run?.op;
      const evolves = !forgedOnly && next === maximum && skill[other] === otherMax;
      const label = kind === "attack" ? "攻撃" : "サポート";
      choices.push({
        index, kind, evolves,
        name: label + "　" + pair[kind] + " Lv." + next + "/" + maximum,
        desc: pair[kind + "Effect"],
        link: forgedOnly ? (skill.evolved?"★ "+pair.effect:"装備庫の鍛造で「"+blueprints[p.weapon][0]+"」に進化") : evolves ? "進化！ " + pair.evolution + "　" + pair.effect :
          "「" + pair[other] + "」（" + (skill[other] ? "いまLv." + skill[other] : "未入手") + "）と両方Lv." + otherMax + "で「" + pair.evolution + "」に進化"
      });
    }
  });
  return choices;
}

function applySkill(p, choice) {
  if (choice.recovery) {
    p.hp = Math.min(p.maxHp, p.hp + 35);
    return;
  }
  const skill = p.skills[choice.index];
  skill[choice.kind]++;
  p.lastPair = choice.index;
  if (choice.kind === "support") {
    if (choice.index === 0 && ["bow","sword","crystal"].includes(p.weapon)) p.rate *= .85;
    if (choice.index === 1) p.magnet += 45;
    if (choice.index === 2) p.speed *= 1.15;
    if (choice.index === 3) {
      p.maxHp += 20;
      p.hp = Math.min(p.maxHp, p.hp + 40);
    }
  }
  p.power = 20 + (p.skills[0].attack - 1) * 7;
  p.aura = p.skills[1].attack;
  const selected = skillPair(choice.index,p);
  if (choice.index<extraStart && selected.id) upgradeWorkshop(p, selected, choice.kind);
  if (choice.evolves && !(run.op && choice.index===0)) {
    skill.evolved = true;
    if(run.lab) return;
    const pair = skillPair(choice.index,p);
    announce(pair.evolution + " に進化！　" + pair.effect, 3);
    sample("win",.2,.4,1.12);
  }
}

function makeBolt(origin, target, evolved) {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const length = Math.max(1, Math.hypot(dx, dy));
  const count = Math.max(5, Math.ceil(length / 22));
  const points = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const offset = i === 0 || i === count ? 0 : (Math.random() - .5) * Math.min(32, length / 3);
    points.push([origin.x + dx * t - dy / length * offset, origin.y + dy * t + dx / length * offset]);
  }
  return { x: target.x, y: target.y, points, evolved, life: .32 };
}

const projectileArt = {
  orb: ["#ff889f", [".xxx.", "x@oox", "xooox", "xooox", ".xxx."]],
  poison: ["#93d947", ["..x..", ".xox.", "x@oox", "xooox", ".xxx."]],
  water: ["#43bfff", ["...xx", "..xo.", ".xoo.", "xo@ox", ".xxx."]],
  frost: ["#8fe9ff", ["x.x.x", ".ooo.", "xo@ox", ".ooo.", "x.x.x"]],
  flame: ["#ff703c", ["..x..", "x.ox.", "xooxx", "xo@ox", ".xxx."]]
};

const redStar = [
  ".....a.....",
  ".....a.....",
  "....aba....",
  "....aba....",
  "aaaabbbaaaa",
  ".abbcccbba.",
  "..abcccba..",
  "...abbba...",
  "..abbabba..",
  "..aba.aba..",
  "..a.....a.."
];

const starFrames=[];
function spinningStar(frame){
  if(starFrames[frame])return starFrames[frame];
  const tile=document.createElement("canvas");
  tile.width=tile.height=40;
  const pen=tile.getContext("2d"),palette={a:"#fffadc",b:"#ffc13f",c:"#fff5c9"};
  pen.translate(20,20);pen.rotate(frame*Math.PI/10);
  redStar.forEach((row,y)=>{
    for(let x=0;x<row.length;x++)if(row[x]!=="."){
      pen.fillStyle=palette[row[x]];
      pen.fillRect(x*2-11,y*2-11,2,2);
    }
  });
  return starFrames[frame]=tile;
}
function drawStarterShot(bullet) {
  if (bullet.arrow) return drawArrow(bullet);
  const gold = Boolean(bullet.struck);
  const color = gold ? "#ffc13f" : "#64cbff";
  if(gold) impactRays(bullet.x,bullet.y,9,.6,color,5,run.t*6);
  const angle = Math.atan2(bullet.vy, bullet.vx);
  ctx.save();
  ctx.translate(Math.round(bullet.x), Math.round(bullet.y));
  ctx.rotate(angle);
  for(const side of [-1,1]) for(let i=0;i<4;i++) plot(-10-i*9,side*(8+Math.sin(run.t*15-i)*3),5-i,3,color);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i < 2 ? "#fff5ba" : color;
    ctx.globalAlpha = 1 - i * .14;
    ctx.fillRect(-10 - i * 6, -2, 6, 4);
    ctx.fillRect(-7 - i * 4, -6 + Math.floor(i / 2), 4, 2);
    ctx.fillRect(-7 - i * 4, 4 - Math.floor(i / 2), 4, 2);
  }
  ctx.globalAlpha = 1;
  if (!gold) {
    diamond(0, 0, 12, "#67bfff");
    diamond(0, 0, 7, "#c0f7ff");
    diamond(-2, 0, 4, "#fff");
    ctx.restore();
    return;
  }
  ctx.restore();
  ctx.drawImage(spinningStar(Math.round(run.t*18)%20),Math.round(bullet.x)-20,Math.round(bullet.y)-20);
}

function starImpact(bullet) {
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5;
    const speed = i % 2 ? 135 : 74;
    run.particles.push({ x: bullet.x, y: bullet.y, vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed, life: .22, color: bullet.struck ? "#ffcc54" : "#a4efff" });
  }
}

const shotTiles = new Map();
function pixelShot(shot, kind, size) {
  const [color, rows] = projectileArt[kind];
  const x = Math.round(shot.x);
  const y = Math.round(shot.y);
  ctx.save();
  ctx.fillStyle = color;
  // Solid tapering tail, so the outline follows shot and tail as one shape.
  for (let i = 3; i > 0; i--) {
    const r = size * (1.15 - i * .22);
    ctx.fillRect(x - Math.round(shot.vx * i * .02) - r, y - Math.round(shot.vy * i * .02) - r, r * 2, r * 2);
  }
  const key = kind + size;
  let tile = shotTiles.get(key);
  if (!tile) {
    tile = document.createElement("canvas");
    tile.width = tile.height = size * 5;
    const brush = tile.getContext("2d");
    rows.forEach((row,j) => {
      for (let i=0; i<row.length; i++) {
        if (row[i] === ".") continue;
        brush.fillStyle = row[i] === "@" ? "#fffbe3" : color;
        brush.fillRect(i*size,j*size,size,size);
        if (row[i] === "x") { brush.fillStyle = "#3a10304d"; brush.fillRect(i*size,j*size,size,size); }
      }
    });
    shotTiles.set(key,tile);
  }
  ctx.drawImage(tile,x-2*size-1,y-2*size-1);
  ctx.restore();
}

// Cache only reusable integer radii. Preserve all original pixel positions.
const ringOffsets=new Map();
function pixelRing(x, y, radius, color, size) {
  const count = Math.ceil(2 * Math.PI * radius / size);
  if(Number.isInteger(radius)&&radius>0&&radius<=512&&Number.isInteger(size)&&size>0&&size<=32){
    const key=radius*33+size;
    let offsets=ringOffsets.get(key);
    if(!offsets){
      offsets=new Int16Array(2*count);
      for(let i=0;i<count;i++){
        const angle=i*2*Math.PI/count;
        offsets[i*2]=Math.round(Math.cos(angle)*radius/size)*size;
        offsets[i*2+1]=Math.round(Math.sin(angle)*radius/size)*size;
      }
      if(ringOffsets.size>=128)ringOffsets.delete(ringOffsets.keys().next().value);
      ringOffsets.set(key,offsets);
    }
    ctx.fillStyle=color;
    const cx=Math.round(x),cy=Math.round(y);
    for(let i=0;i<offsets.length;i+=2)ctx.fillRect(cx+offsets[i],cy+offsets[i+1],size,size);
    return;
  }
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const angle = i * 2 * Math.PI / count;
    ctx.fillRect(Math.round(x) + Math.round(Math.cos(angle) * radius / size) * size,
      Math.round(y) + Math.round(Math.sin(angle) * radius / size) * size, size, size);
  }
}

function pixelLine(x, y, endX, endY, color, size) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(endX - x), Math.abs(endY - y)) / 3));
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i++) {
    const px = Math.round((x + (endX - x) * i / steps) / 3) * 3;
    const py = Math.round((y + (endY - y) * i / steps) / 3) * 3;
    ctx.fillRect(px - size / 2, py - size / 2, size, size);
  }
}

function drawBolt({ points, x, y, life, evolved, branch }) {
  if(branch&&!branchOpacity)return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, life * 6)*(branch?branchOpacity:1);
  const glow = evolved ? "#db91ff" : "#57c4ff";
  if(evolved){
    for(let i=0;i<5;i++) forkFlash(x,y,i*1.257-.3,32+(.32-life)*95,"#aa52ff");
    for(let i=2;i<points.length-1;i+=5) forkFlash(...points[i],i%2?.7:2.44,43,"#bc65ff");
  }
  impactRays(x,y,8+(.32-life)*80,1-life/.32,glow,9);
  for (const size of [14, 9, 4]) {
    for (let i = 1; i < points.length; i++) {
      pixelLine(...points[i - 1], ...points[i], size === 14 ? (evolved?"#802bd483":"#2357ff85") : size===9 ? glow : "#fffef2", size);
    }
  }
  for (let i = 2; i < points.length - 1; i += 4) {
    const [bx, by] = points[i];
    const side = i % 8 === 2 ? 1 : -1;
    pixelLine(bx, by, bx + 15 * side, by + 6, glow, 3);
    pixelLine(bx + 15 * side, by + 6, bx + 22 * side, by + 20, glow, 3);
  }
  pixelRing(x, y, 5 + (.32 - life) * 75, glow, 3);
  ctx.restore();
}

function drawExplosion({ x, y, radius, life }) {
  const progress = 1 - life / .32;
  const edge = radius * Math.sqrt(progress);
  ctx.save();
  ctx.globalAlpha = Math.min(1, life * 7);
  impactRays(x,y,edge,progress,"#ff9327",12,.15);
  pixelRing(x, y, edge, "#f75a26", 5);
  pixelRing(x, y, edge * .83, "#ffcf60", 3);
  for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8;
    const reach = edge * (i % 2 ? .74 : 1.08);
    const dx = Math.cos(angle) * reach;
    const dy = Math.sin(angle) * reach;
    pixelLine(x + dx * .72, y + dy * .72, x + dx, y + dy, i % 2 ? "#fff3a2" : "#ff8b38", 4);
  }
  ctx.restore();
}

const flamePalette = ["", "#a32328", "#ed4221", "#ff8222", "#ffcc42", "#fff6bb"];
const phoenixWing = [
  "2.............",
  "32............",
  "2432..........",
  ".34322........",
  "2.344332......",
  "33.3444332....",
  ".34334544332..",
  "..234445544332",
  ".2233344554443",
  "...22333444433",
  ".....23333322.",
  "....2223322...",
  ".......22....."
];
const phoenixBody = [
  "2.....2", "32.2.23", ".32323.", ".24342.", ".34543.", ".34543.",
  "2345432", "3445443", "2345432", ".34543.", ".43534.", "..454..", "...4..."
];

function flamePixels(rows, left, top, size) {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === ".") continue;
      ctx.fillStyle = flamePalette[row[x]];
      ctx.fillRect(left + x * size, top + y * size, size, size);
    }
  });
}

function drawFireDive(dive) {
  const progress = dive.elapsed / dive.duration;
  const lift = 1 - progress * progress;
  const x = dive.x + lift * dive.drift;
  const y = dive.y - lift * dive.altitude;
  const size = dive.evolved ? 3 : 2;
  for(const side of [-1,1]) for(let j=0;j<6;j++) plot(x+side*(10+j*3),y-8*j,5-j*.5,6,j<3?"#fff492":"#ff702b");
  pixelRing(dive.x, dive.y, 10 + 12 * progress, "#ffc65ab0", 2);
  for (let i = 1; i <= 18; i++) {
    const offset = Math.sin(i * 4 + dive.elapsed * 17) * size * 2;
    const tailX = x + offset + i * dive.drift / dive.altitude * 4;
    const tailY = y - i * 4;
    ctx.fillStyle = i < 6 ? "#ffdb5f" : i < 12 ? "#ff7624" : "#e53d2480";
    ctx.fillRect(Math.round(tailX), Math.round(tailY), size * 2, size * 3);
  }
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (dive.evolved) {
    for (const direction of [-1, 1]) {
      ctx.save();
      ctx.scale(direction, 1);
      ctx.rotate(.22 * Math.sin(progress * Math.PI * 4) - .22 * progress);
      for(let j=0;j<5;j++){
        const px=-15-j*8,py=-17-j*3;
        pixelLine(px,py,px-9,py-18-7*Math.sin(j+progress*10),"#ff5426",5);
        plot(px-9,py-22-7*Math.sin(j+progress*10),4,6,"#ffdd56");
      }
      flamePixels(phoenixWing, -48, -28, 3);
      ctx.restore();
    }
    flamePixels(phoenixBody, -10, -21, 3);
  } else {
    const f=Math.floor(dive.elapsed*16)%3;
    ctx.drawImage(pixelKit.tile("meteor"+f,16,k=>{
      const tip=[0,2,-1.6][f];
      k.blaze("fire",[2,10,3,4+f%2,5.4,6,8+tip,.4,10.6,5.4,12.6,3+f%2*2,14,10,11,14.6,5,14.6],{low:.16,gain:.13});
      k.ball("fire",8,10,4.6,4.4,{shade:false,dim:-.16});k.px(6,8,"fire",5);k.px(7,8,"fire",5);
    }),-16,-20,32,32);
  }
  ctx.restore();
}

function updateFireDive(p, dt) {
  const dive = run.dive;
  if (!dive) return;
  dive.elapsed += dt;
  if (dive.target.hp > 0) {
    dive.x = dive.target.x;
    dive.y = dive.target.y;
  }
  if (dive.elapsed < dive.duration) return;
  run.dive = null;
  const { x, y, radius } = dive;
  run.spells.push({ x, y, radius, life: blastLife, fire: true });
  cancelSmallShots(dive,shot=>distance(dive,shot)<=radius+shot.radius);
  let hit = false;
  for (const enemy of run.enemies) {
    if (enemy.hp <= 0 || distance(dive, enemy) > radius + enemy.type.size) continue;
    hitEnemy(enemy,dive.damage,radius>=120||dive.evolved?"blast":"","火球");
    hit = true;
  }
  if (dive.evolved && hit) restoreHp(p, 3);
  const sparks = dive.evolved ? 32 : 14;
  for (let i = 0; i < sparks; i++) {
    const angle = i * 2 * Math.PI / sparks;
    const speed = radius * (1.3 + i % 3);
    run.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: .42, color: flamePalette[2 + i % 4] });
  }
}

// Late mob HP increase, regular boss HP increase, finale HP factor.
// These curves use the actual stage clock, including EX time stops and 0517 profiles.
const timedTuning={
  180:{mob:.04,boss:.05,final:1},
  300:{mob:.07,boss:.09,final:1.06},
  420:{mob:.10,boss:.12,final:1.10},
  900:{mob:.20,boss:.32,final:.80},
  1200:{mob:.14,boss:.08,final:.90}
};
function timedRules(){
  if(run.op||run.rush||run.endless||(run.lab&&!run.lab.profile&&!run.lab.exPractice))return;
  return timedTuning[run.limit];
}
// Expeditions carry levels across stages. Stop passive damage growth, not skill purchases.
function combatLevel(p){
  return run.op?Math.min(100,p.level):p.level;
}
// Flat-damage level rewards keep pace with late battles. Already scaling attacks
// use a lower ceiling. Healing, status damage and branch hits never pass here.
function rewardPower(p,ceiling=5){
  return 1+(ceiling-1)*clamp((p.level-1)/99,0,1);
}
function castSpells(p, dt) {
  run.spells = run.spells.filter(spell => (spell.life -= dt) > 0);
  const boost = rewardPower(p)*(p.buff > 0 ? 1.5 : 1);
  const lightning = p.skills[2];
  const fire = p.skills[3];
  p.lightning -= dt;
  p.fire -= dt;
  updateFireDive(p, dt);
  if (lightning.attack && !resonating(p,0) && p.lightning <= 0 && run.enemies.length) {
    sample("shock",.105,.25,1.4);
    p.lightning = 1.5 - .2 * lightning.attack;
    let origin = p;
    const struck = new Set();
    const count = lightning.evolved ? 6 : lightning.attack;
    for (let i = 0; i < count; i++) {
      const target = nearestAlive(origin,struck);
      if (!target) break;
      struck.add(target);
      const start = lightning.evolved && i > 0 ? origin :
        { x: target.x + 35, y: p.y - height / 2 - 40 };
      const bolt=makeBolt(start,target,lightning.evolved);
      run.spells.push(bolt);
      cancelAlong(bolt,start.x,start.y,8);
      hitEnemy(target, (17 + lightning.attack * 8) * boost * (1+.1*p.gear.coil.support),"","落雷");
      origin = target;
    }
  }
  if (fire.attack && !resonating(p,1) && p.fire <= 0) {
    const target = nearestAlive(p);
    if (!target) return;
    p.fire = 2.2 - .25 * fire.attack;
    run.dive = {
      target, x: target.x, y: target.y, elapsed: 0,
      evolved: fire.evolved, duration: fire.evolved ? .74 : .55,
      altitude: Math.max(180, target.y - p.y + height / 2 + 40),
      drift: target.x > p.x ? -55 : 55,
      radius: fire.evolved ? 130 : 48 + fire.attack * 12,
      damage: (18 + 12 * fire.attack) * boost
    };
  }
}

const keys = new Set();
const vectors = { KeyW: [0,-1], ArrowUp: [0,-1], KeyS: [0,1], ArrowDown: [0,1], KeyA: [-1,0], ArrowLeft: [-1,0], KeyD: [1,0], ArrowRight: [1,0] };
const railCenters = [-430,225,825];
const factories = [
  [-625,-430],[510,-395],[-680,380],[620,430],[-110,-360],
  [20,395],[-865,-40],[972,10],[-40,720],[-20,-600]
];
let enemyArt = {};
const gateHash = "03dcf16f2a4f3868d062be71d565ab26594c523f09e56abf4f2d40e56885dae7";
const artSalt = "n+cQMlEgeH15n+dxV+lkxg==";
let width, height, scale, run, pointer, audio;
let mode = "gate";
let sound = false;
// Effects start with the first tap or key press, because browsers block audio before one.
let soundWanted = readFlag("ussr-sound");
function readFlag(key){
  try{return localStorage.getItem(key)!=="off"}catch{return true}
}
function writeFlag(key,on){
  try{localStorage.setItem(key,on?"on":"off")}catch{}
}

// Lazy, local sample bank. Keep synthesised cues as a fallback.
let sampleLoad,fxBus,fxOut,activeSamples=0,voiceTurn=0;
const fxLevel=.5;
// The player's own volumes, in percent. 100 is the balance the game is tuned for.
const volumeKeys={bgm:"ussr-bgm-volume",fx:"ussr-sound-volume",vc:"ussr-voice-volume"},volumes={bgm:100,fx:100,vc:100};
for(const id in volumes){
  try{
    const saved=parseInt(localStorage.getItem(volumeKeys[id]));
    if(saved>=0&&saved<=200)volumes[id]=saved;
  }catch{}
}
const loudness=id=>(volumes[id]/100)**1.5;
function setVolume(id,percent){
  volumes[id]=percent;
  try{localStorage.setItem(volumeKeys[id],percent)}catch{}
  if(id==="bgm")applyMusicVolume();
  else if(id==="vc")siegeVoice.mix();
  else if(fxOut)fxOut.gain.setTargetAtTime(fxLevel*loudness("fx"),audio.currentTime,.02);
}
const fxHeat=new Map(),tuned=new Set(["click","gem","level","loot","research","win","fail","ring","chain","evade"]);
// Cues worth hearing over the music: how far it dips, and for how long.
const spotlights={cry:[.3,1.1],win:[.35,1.1],hit:[.5,.3],level:[.5,.5],loot:[.5,.55],chain:[.6,.4],evade:[.5,.4],
  nova:[.7,.3],raid:[.65,.45],rail:[.7,.35],fail:[.4,1.1]};
// Evens out how loud callers ask to be, and softens a cue the more it repeats.
function fxVolume(id,volume,now){
  const last=fxHeat.get(id),heat=last?last.heat*Math.exp((last.at-now)/.7):0;
  fxHeat.set(id,{heat:heat+1,at:now});
  return .13*(volume/.13)**.6*Math.max(.5,1/Math.sqrt(1+heat*.4));
}
const fxBuffers=new Map(),fxNext=new Map();
function enableSamples(){
  if(!fxBus){
    fxBus=audio.createGain();
    // Crowded moments are pressed down instead of piling up over the music.
    const press=audio.createDynamicsCompressor();
    fxOut=audio.createGain();
    press.threshold.value=-20;press.knee.value=10;press.ratio.value=4;
    press.attack.value=.012;press.release.value=.14;
    fxOut.gain.value=fxLevel*loudness("fx");
    fxBus.connect(press).connect(fxOut).connect(audio.destination);
  }
  fxBus.gain.setTargetAtTime(sound&&!silenced?1:0,audio.currentTime,.008);
  decodeFuseCry();
  if(!sound||sampleLoad)return;
  const script=document.createElement("script");
  sampleLoad=script;
  script.src="sound-bank.js?v=4";
  script.onerror=()=>{sampleLoad=null;script.remove()};
  script.onload=()=>{
    for(const [id,data] of Object.entries(combatSamples)){
      const pcm=new Int16Array(fromBase64(data).buffer);
      const b=audio.createBuffer(1,pcm.length,22050),out=b.getChannelData(0);
      for(let i=0;i<pcm.length;i++)out[i]=pcm[i]/32768;
      fxBuffers.set(id,b);
      delete combatSamples[id];
    }
  };
  document.head.append(script);
}
// Hit pauses use real milliseconds and never accumulate during a volley.
const impactStates=new WeakMap(), sampleCounts=new Map();
function impactState(){
  if(!impactStates.has(run))impactStates.set(run,{until:0,rank:0,quiet:0,quietNext:0,bass:0,kills:[]});
  return impactStates.get(run);
}
function impactPause(ms){
  const state=impactState(),now=performance.now();
  if(now<state.until&&ms<=state.rank)return;
  state.until=now+ms;state.rank=ms;
}
function suspense(seconds){
  if(seconds<=0||seconds>.14)return;
  const state=impactState(),now=performance.now();
  if(now<state.quietNext)return;
  state.quietNext=now+2800;
  state.quiet=now+seconds*1000;
  quietMix(true);
}
let silenced=false;
function quietMix(on){
  if(silenced===on)return;
  silenced=on;
  if(fxBus){
    fxBus.gain.cancelScheduledValues(audio.currentTime);
    fxBus.gain.setTargetAtTime(on||!sound?0:1,audio.currentTime,.004);
  }
}
function killAccent(){
  const now=performance.now(),s=impactState();
  s.kills.push(now);
  while(s.kills.length&&s.kills[0]<now-450)s.kills.shift();
  sample("kill",.095,.09,.84+.24*Math.min(1,run.kills/1000)+.028*Math.min(18,run.chain));
  if(s.kills.length<8||now<s.bass||!sound||!fxBus||audio.state!=="running")return;
  s.bass=now+850;
  const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
  osc.frequency.setValueAtTime(118,t);osc.frequency.exponentialRampToValueAtTime(41,t+.19);
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.12,t+.015);
  gain.gain.exponentialRampToValueAtTime(.0001,t+.36);
  osc.connect(gain).connect(fxBus);osc.start();osc.stop(t+.38);
  osc.onended=()=>{osc.disconnect();gain.disconnect()};
}
function bossImpact(e){
  const last=run.rush?run.round===rushOrder().length-1:
    ["naito","mince"].includes(e.type.skill)||run.finalBattle&&!(run.limit===900&&run.difficulty==="hard"&&!run.finale);
  impactPause(last?500:250);
  quietMix(false);impactState().quiet=0;
  if(!sound||!fxBus||audio.state!=="running")return;
  const buffer=fxBuffers.get("win")||fxBuffers.get("boom");
  if(!buffer)return;
  const source=audio.createBufferSource();
  source.buffer=buffer;source.playbackRate.value=last?.74:.88;
  const taps=[];
  for(let i=1;i<=5;i++){
    const delay=audio.createDelay(),gain=audio.createGain(),pan=audio.createStereoPanner();
    delay.delayTime.value=i*.137;gain.gain.value=.12*.63**(i-1);pan.pan.value=(i%2?1:-1)*i*.18;
    source.connect(delay).connect(gain).connect(pan).connect(fxBus);
    taps.push(delay,gain,pan);
  }
  source.onended=()=>setTimeout(()=>{source.disconnect();for(const node of taps)node.disconnect()},800);
  source.start();
}
// The briefing demo plays a real assignment without sound.
let hushed=false;
function sample(id,volume=.13,interval=.12,rate=1){
  if(hushed)return false;
  if(!sound||!audio||audio.state!=="running"||!fxBuffers.has(id))return false;
  const now=audio.currentTime;
  if((sampleCounts.get(id)||0)>=4||now<(fxNext.get(id)||0)||activeSamples>=16||activeSamples>=12&&volume<.14)return true;
  fxNext.set(id,now+interval);
  const voice=audio.createBufferSource(),gain=audio.createGain();
  voice.buffer=fxBuffers.get(id);
  // A slight pitch drift keeps repeated blows from sounding like a machine.
  voice.playbackRate.value=tuned.has(id)?rate:rate*(.95+.1*(++voiceTurn*.618%1));
  gain.gain.value=fxVolume(id,volume,now);
  makeRoom(id,volume);
  voice.connect(gain).connect(fxBus);
  activeSamples++;sampleCounts.set(id,(sampleCounts.get(id)||0)+1);
  voice.onended=()=>{activeSamples--;sampleCounts.set(id,sampleCounts.get(id)-1);voice.disconnect();gain.disconnect()};
  voice.start();
  return true;
}
const attackSounds={sword:"cut",axe:"chop",scythe:"rush",bow:"rush",hammer:"punch",
  punch:"punch",stab:"rush",coil:"beam",steel:"chop",cold:"open",beam:"beam"};
function attackSound(id){
  if(!sound||!attackSounds[id])return;
  sample(attackSounds[id],.095,.135,id==="hammer"?.62:id==="stab"?1.3:1);
}
document.addEventListener("click",event=>{
  if(!event.target.closest("button"))return;
  if(event.target.closest("#siege,#siege-sheet"))siegeSound.play("tap");
  else sample("click",.15,.055);
},true);

let lastTime = performance.now();
const clamp = (v, low, high) => Math.max(low, Math.min(v, high));
const distance = (a,b)=>Math.sqrt(squaredGap(a,b));
function nearestAlive(origin,excluded){
  let best,limit=Infinity;
  for(const e of run.enemies){
    if(e.hp<=0||excluded?.has(e))continue;
    const d=squaredGap(e,origin);
    if(d<limit){limit=d;best=e}
  }
  return best;
}
const squaredGap=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
const byDistance = (a, b) => squaredGap(a,run.player) - squaredGap(b,run.player);

function resize() {
  skyline = undefined;
  ui.field.classList.toggle("coop-pixels",coop.hosting);
  const bounds = ui.field.getBoundingClientRect();
  width = bounds.width;
  height = bounds.height;
  scale = Math.min(Math.max(window.devicePixelRatio || 1,1), 2);
  ui.field.width = Math.round(width * scale);
  ui.field.height = Math.round(height * scale);

  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = false;
}

function clock(seconds) {
  const number = Math.max(0, Math.ceil(seconds));
  return [Math.floor(number / 60), number % 60].map(n => String(n).padStart(2, "0")).join(":");
}

function playTone(freq, length = .1, type = "triangle") {
  if (!sound || !audio || audio.state !== "running") return;
  sample(freq<100?"boom":freq<220?"hit":freq<450?"click":freq<800?"gem":"level",length<.1?.048:.14,.09,clamp(freq/260,.65,1.65));
}

let musicEnabled = readFlag("ussr-bgm");
let musicUrl,polarUrl,minceUrl,cryptTrackUrl,angelUrl;
let musicSession = 0;
const music = new Audio();
music.loop = true;
// The usual march is mastered about 7 dB louder than every other track.
const trackVolume=src=>src===musicUrl?.125:.29;
let musicBase=trackVolume(),musicDip=1,dipDepth=1,dipUntil=0,dipNext=0,fxCrowd=0,dipTimer;
// The music steps back a little in a crowded fight and further for a key moment.
function makeRoom(id,volume){
  const now=performance.now(),spot=spotlights[id];
  fxCrowd=Math.min(12,fxCrowd+1);
  // Repeated blasts share one dip, so the music never pumps with every hit.
  if(spot&&volume>=.1&&(now>=dipNext||spot[0]<=.4||now<dipUntil&&spot[0]<dipDepth)){
    dipDepth=spot[0];dipUntil=now+spot[1]*1000;dipNext=dipUntil+2000;
  }
  dipTimer??=setInterval(easeMusic,40);
}
function easeMusic(){
  const now=performance.now();
  fxCrowd*=.96;
  if(now>=dipUntil)dipDepth=1;
  const goal=Math.min(dipDepth,1-.15*Math.min(1,fxCrowd/8));
  musicDip+=(goal-musicDip)*(goal<musicDip?.45:.09);
  if(goal>.99&&musicDip>.985){musicDip=1;clearInterval(dipTimer);dipTimer=undefined}
  applyMusicVolume();
}
function applyMusicVolume(){
  const level=musicDip*saga.hush*loudness("bgm");
  music.volume=Math.min(1,musicBase*level);siegeMusic.setLevel(level);
}

function shouldPlayMusic() {
  return !run?.ascent && !onigiri.waiting && musicEnabled && (musicUrl || finaleUrl) && (protocolMusic || siege.live || (coop.watching ? coop.musicPlaying : ["playing","upgrade","pause","retry","loot"].includes(mode)));
}

function syncMusic() {
  const science=!!run?.guard||run?.enemies?.some(e=>e.type.skill==="mince"&&e.hp>0);
  const depth=underground()?.depth,warden=depth?.boss?.idCrypt,rice=run?.op?.final&&run.finalBattle||run?.rushEx&&run.enemies.some(e=>e.on);
  const desired=depth?.kind===4&&(warden===2||warden===3)&&cryptTrackUrl ||
    run?.polarMusic==="battle" && polarUrl ||
    run?.enemies?.[0]?.angel && angelUrl ||
    science && !(run.morph>1.35) && minceUrl ||
    rice && onigiri.track ||
    (coop.watching?coop.finale:run?.finale||rice||science) && finaleUrl || musicUrl;
  if(desired && music.src!==desired){musicBase=trackVolume(desired);applyMusicVolume();music.src=desired}
  ui.bgm.hidden = mode === "gate";
  ui.bgm.textContent = musicEnabled ? "BGM ON" : "BGM OFF";
  ui.bgm.setAttribute("aria-pressed", String(musicEnabled));
  const own=siege.live&&siegeMusic.ready;
  if(siege.live&&musicEnabled)siegeMusic.load();
  siegeMusic.run(own&&shouldPlayMusic());
  if (own||!shouldPlayMusic()) {
    music.pause();
    return;
  }
  if (!music.paused) return;
  music.play().catch(error => {
    if (error.name === "AbortError" || !shouldPlayMusic()) return;
    musicEnabled = false;
    syncMusic();
    if(!coop.watching)announce("BGMは一時停止の画面からONにできます");
  });
}

function clearMusic() {
  musicSession++;
  music.pause();
  music.removeAttribute("src");
  music.load();
  if (musicUrl) URL.revokeObjectURL(musicUrl);
  musicUrl = undefined;
}

// Recordings are sealed with material that only an unlocked edition holds.
async function loadLocal(src) {
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
}
async function openSealed(sealed, secrets) {
  const open = async (secret, text) => {
    const bytes = fromBase64(text), digest = await crypto.subtle.digest("SHA-256", secret);
    const key = await crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["decrypt"]);
    return crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.subarray(0, 12) }, key, bytes.subarray(12));
  };
  for (const [i, secret] of secrets.entries()) {
    const seed = await open(secret, sealed.wraps[i]).catch(() => null);
    if (seed) return open(seed, sealed.data);
  }
}

// If it cannot be opened, the previous fusion track keeps playing.
async function prepareAngelTrack(secrets) {
  if(angelUrl)return;
  try {
    if (typeof sealedAngelTrack === "undefined") await loadLocal("angel-track.js?v=1");
    const track = await openSealed(sealedAngelTrack, secrets);
    if (!track) return;
    angelUrl = URL.createObjectURL(new Blob([track], { type: "audio/mpeg" }));
    syncMusic();
  } catch {}
}

// The eight-headed god's last cry. Without it the fight simply ends as before.
let fuseCry,fuseCryBuffer;
async function prepareFuseCry(secrets) {
  if(fuseCry)return;
  try {
    if (typeof sealedFuseCry === "undefined") await loadLocal("fuse-cry.js?v=1");
    fuseCry = await openSealed(sealedFuseCry, secrets);
    decodeFuseCry();
  } catch {}
}
// Decoding needs the audio context, which only exists after the first tap.
function decodeFuseCry() {
  if(!fuseCry||fuseCryBuffer||!audio)return;
  audio.decodeAudioData(fuseCry.slice(0)).then(buffer=>{fuseCryBuffer=buffer}).catch(()=>{});
}
function playFuseCry() {
  if(!sound||!fxBus||!fuseCryBuffer||audio.state!=="running")return;
  const voice=audio.createBufferSource(),gain=audio.createGain();
  voice.buffer=fuseCryBuffer;gain.gain.value=.5;
  voice.connect(gain).connect(fxBus);
  voice.onended=()=>{voice.disconnect();gain.disconnect()};
  voice.start();
  makeRoom("cry",1);
}

async function prepareMusic(key) {
  clearMusic();
  const session = musicSession;
  try {
    if (typeof encryptedMarch === "undefined") {
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "march.js";
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      });
    }
    const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(encryptedMarch) : fromBase64(encryptedMarch);
    const track = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.subarray(0, 12) }, key, bytes.subarray(12));
    if (session !== musicSession) return;
    musicUrl = URL.createObjectURL(new Blob([track], { type: "audio/mpeg" }));
    syncMusic();
  } catch {
    if (session !== musicSession) return;
    ui.bgm.textContent = "BGM 読込失敗";
    ui.bgm.title = "ページを再読み込みしてください";
  }
}

ui.bgm.addEventListener("click", () => {
  musicEnabled = !musicEnabled;
  writeFlag("ussr-bgm",musicEnabled);
  syncMusic();
});

function setMode(next) {
  mode = next;
  ui.game.dataset.mode = next;
  hideSkillTip();
  if (mode !== "playing") ui["boss-hud"].hidden = true;
  syncMusic();
  if (mode !== "playing") {
    keys.clear();
    pointer = null;
  }
  ui.overlay.hidden = mode === "playing";
  ui.gate.hidden = mode !== "gate";
  ui.intro.hidden = mode !== "intro";
  ui.modal.hidden = ["gate", "intro", "playing"].includes(mode);
  ui.hud.hidden = mode !== "playing";
  ui.hud.classList.toggle("marching",!!run?.op);
  ui.hud.classList.toggle("final",!!run?.op?.final&&!!run.finalBattle||!!run?.rushEx&&run.enemies.some(e=>e.on));
  ui["star-task"].hidden=!run?.op;
  ui.notice.hidden = mode !== "playing" || run.noticeTime <= 0;
  ui.pause.hidden = mode !== "playing";
  ui.sound.hidden = mode === "gate";
}

function recordKey(endless, limit=180) {
  if(difficulty!=="normal")return "soviet-"+difficulty+"-"+(endless?0:limit);
  if(!endless && limit!==180)return "moriyabaiwa-best-"+limit+"-v1";
  return endless ? "moriyabaiwa-endless-v1" : "moriyabaiwa-best-v1";
}

function record(endless = false, limit=180) {
  try { return JSON.parse(localStorage.getItem(recordKey(endless,limit)) || "null"); }
  catch { return null; }
}

function xpGoal(level) {
  const n=level-1;
  return level + 4 + Math.round(n*.2 + n*n*.013);
}

// Nominal duration used only as a tuning denominator. Gates depend on combat objectives.
const operationSeconds=600;
const operations=[
 ["赤の広場",5],["モスクワ駅",9],["三面の記念塔",7],
 ["凍結運河",6],["第七弾薬庫",11],["ウラル鉱山",13],
 ["深海観測所",10],["装甲列車基地",16],["毒竜の巣",15],
 ["暗号研究棟",19],["赤星宮殿",12],["三竜封鎖区",18],
 ["英雄の墓標",14],["冬宮最終防衛線",22],["極秘研究所",17],
 ["終局・零号実験場",23]
];
const campaignKey="soviet-cleared-v1";
let clearedOps=0;
try{clearedOps=clamp(parseInt(localStorage.getItem(campaignKey))||0,0,operations.length)}catch{}
const opDialog=document.getElementById("operations");
ui.campaign.onclick=()=>marchMenu();
function launchOperation(i,weapon=resolveStarter(),practice=false,state=null,trial=null,drill=null){
  if(!operations[i]||(!practice&&i>0&&state?.i!==i))return;
  const [name,boss]=operations[i],rank=1+Math.floor(i/3);
  startGame(false,weapon,null,operationSeconds,{i,name,boss,rank,practice,trial,drill},state);
  announce(run.op.saveError?"保存できません。端末の空き容量を確認してください":name+"　"+marchLore[i],4);
  if(!practice&&!state)saga.newJourney();
  saga.enterStage(run.op,run.op.leg);
}
function requestContinue(){
  if(run.op?.drill)return finish(false);
  const left=run.op?.lives??(2-(run.retries||0));
  if(left<=0)return finish(false);
  modal("retry","残機 "+left,"戦線に復帰しますか？",(run.op?"装備・研究を維持。HP全回復と3秒の無敵。戦闘中のボスは最大HPの25%を回復。":"装備・研究・敵の残りHPを維持。HP全回復と3秒の無敵。")+(run.partner?" 2人で回数を共有。":""));
  ui.actions.append(button("コンティニュー（残り"+left+"回）","primary",()=>{
    if(mode!=="retry")return;
    if(run.op){
      run.op.saved.lives=--run.op.lives;
      writeMarch(run.op,run.op.saved);
    }else run.retries=(run.retries||0)+1;
    for(const p of [run.player,run.partner])if(p){
      Object.assign(p,{hp:p.maxHp,hurt:3,flash:0,evadeCD:0,suppressedUntil:0,poison:0,frost:0,paralyzed:0,frozen:0,bound:0,infected:0,fusionBleed:0});
    }
    const rallied=run.op&&rallyMarchBoss();
    setMode("playing");updateHud();announce("戦線復帰　残り"+(left-1)+"回"+(rallied?"　ボスHP＋25%":""));
  }),button(run.op&&!run.op.practice?"遠征を放棄":"終了","tool",async()=>{if(!run.op||run.op.practice||await gamepad.ask("遠征のセーブを消去して終了しますか？"))finish(false)}));
}
function startGame(endless = false, weapon = resolveStarter(), lab = null, limit = 180, op=null, state=null) {
  const gauntlet=limit===rushEx.limit,ex=limit===1200||gauntlet,rush=limit===-1||gauntlet;
  if(ex||rush){if(!(gauntlet?rushEx.open:protocolOpen)||coop.peer)return;chooseTier("hard")}
  if (musicUrl&&!(op&&run?.op)) music.currentTime = 0;
  run = {
    ex,rush,rushEx:gauntlet,round:0,op,difficulty:op?(op.rank<2?"easy":op.rank<4?"normal":"hard"):difficulty,lab, limit:endless?0:limit, mapSeed: (Math.random()*4294967296)>>>0, opened:new Set(), magnetUntil:0,
    endless, wave: 0, t: 0, kills: 0, spells: [], enemies: [], bullets: [], threats: [], numbers: [], waves: [], gems: [], particles: [],
    player: { orders:validOrders(orders), weapon, sword: weapon === "sword", x: 0, y: 0, hp: 100, maxHp: 100, level: 1, xp: 0, goal: xpGoal(1),
      speed: 182, power: 20, rate: .71, aura: 0, magnet: 79,
      skills: skillPairs.map((_, i) => ({ attack: i === 0 ? 1 : 0, support: 0, evolved: false })),
      lastPair: 0, lightning: 0, fire: 0,
      shot: 0, pulse: 0, poison: 0, poisonTick: 0, frost: 0, buff: 0,
      hurt: 0, flash: 0, toxicHit: false, face: "front", walkPhase: 0 },
    bossIndex: 0, spawn: .22, noticeTime: 0, offer: []
  };
  if(lab)run.player.orders.routes[weapon]=lab.route??orders.routes[weapon];
  initWorkshop(run.player);
  if(ex||lab?.allWeapons||op?.trial)for(let i=0;i<7;i++)run.player.skills.push({attack:0,support:0,evolved:false});
  if(coop.hosting)initPartner();
  if(op)setupMarch(state);
  else if (lab) initLab(lab);
  else if(gauntlet)rushEx.prepare();
  else if(rush){run.chests=[];rushSkill(0)}
  else refreshChests();
  if (!op&&!lab&&!rush) for (let i = 0; i < 6; i++) spawnEnemy(i % 3, 155 + i * 11, i * Math.PI / 3);
  updateSkillBar();
  announce(lab ? "デバッグ　停止ボタンで再設定" : "初期装備　" + skillPair(0).attack, 2);
  setMode("playing");
  if(run.morph||run.intercept||run.labIntro>0){run.noticeTime=0;ui.notice.hidden=true}
  if(gauntlet&&!lab)rushEx.offer();
  else if(rush)rushSpawn();
  if(lab && !run.morph && !run.intercept && !run.labIntro && run.enemies[0]?.type.boss)bossCue(run.guard||run.enemies[0],"enter");
  updateHud();
}

// Quick reaches peak density in three minutes, Endless in sixteen.
function crowdProgress(seconds, endless) {
  if (!endless) return Math.min(1, seconds / (run?.limit || 180)) ** 1.35;
  // Reach a 100-enemy cap at five minutes, then grow more gradually.
  if (seconds <= 300) return .55 * (seconds / 300);
  return Math.min(1, .55 + .45 * ((seconds - 300) / 660));
}

const enemyCap = 175;
function crowdLimit(progress) {
  return Math.min(enemyCap,90 + Math.floor(155 * progress));
}

const timedSpawnTotals = new Map([[180,1000],[300,3000],[420,4500],[900,10000],[1200,50000]]);
function spawnInterval(progress) {
  return 1 / (balance().density * 5 * Math.pow(16/5,progress));
}

// Only count queued reinforcements. They acquire positions and stats on arrival.
function fillCrowd(limit) {
  while (run.enemies.length < limit && (run.summons || run.waiting)) {
    if (run.summons) {
      run.summons--;
      spawnEnemy(2,130);
    } else {
      run.waiting--;
      const medium = run.t > 15 && Math.random() < Math.min(.19, run.t / 520);
      const onigiri = !medium && run.t >= (run.endless ? 300 : run.limit / 2) && Math.random() < .1;
      spawnEnemy(medium ? [3,4,8][Math.floor(Math.random()*3)] : onigiri ? 20 : Math.floor(Math.random()*3));
    }
  }
}

// Give scheduled bosses priority over distant regular enemies.
function callMembers(e){
  e.fire=8;
  if(!reserveEnemySlots(18))return;
  const offset=Math.random()*Math.PI*2;
  for(let i=0;i<18;i++){
    const a=offset+i*Math.PI/9,r=i%2?118:76;
    const before=run.enemies.length;
    spawnEnemy(i%3,0);
    if(run.enemies.length===before)break;
    const unit=run.enemies.at(-1);
    unit.x=fieldBound(e.x+r*Math.cos(a),arena.x-24);
    unit.y=fieldBound(e.y+r*Math.sin(a),arena.y-24);
    unit.hp=unit.maxHp*=3;
    unit.tuning.speed*=3;unit.tuning.damage*=3;
    unit.member=true;
  }
}

function reserveEnemySlots(count) {
  if(run.op&&!run.finalBattle)return run.enemies.length+count<=marchLimit(run.op);
  while(run.enemies.length+count>enemyCap){
    let slot=-1, far=-1;
    run.enemies.forEach((e,i)=>{
      if(e.type.boss||e.type.skill==="captain")return;
      const d=distance(e,run.player);
      if(d>far){slot=i;far=d}
    });
    if(slot<0)return false;
    run.enemies.splice(slot,1);
    run.waiting=(run.waiting||0)+1;
  }
  return true;
}

// Ease in after the second boss, then cap the extra pressure at eight minutes.
function endlessPressure() {
  return run.endless && (!run.lab||run.lab.profile) ? clamp((run.t - 120) / 360, 0, 1) : 0;
}

// Snapshot the build once. Upgrades during a fight keep their full benefit.
function enemyDifficulty(p, seconds, endless, boss) {
  const minutes = boss ? Math.max(1, Math.round(seconds / 60)) : seconds / 60;
  const first = endless ? 8 : 10;
  const target = minutes < 1 ? 1 + (first - 1) * minutes
    : first + (endless ? 9 : 13) * (minutes - 1);
  const expected = Math.min(4 * 10.5 + workshop.length * 10.5, target);
  const strength = p.skills.reduce((sum, skill) =>
    sum + skill.attack + .6 * skill.support + (skill.evolved ? 2.5 : 0), 0);
  const delta = clamp(strength / expected - 1, -1, 1);
  if (boss) return { health: 1 + delta * .3, tempo: 1 + delta * .1, speed: 1, damage: 1 };
  const adjustment = delta * Math.min(1, seconds / 60);
  return { health: 1 + adjustment * .2, tempo: 1 + adjustment * .06,
    speed: 1 + adjustment * .08, damage: 1 + adjustment * .1 };
}

function spawnEnemy(index, radius, angle = Math.random() * Math.PI * 2) {
  if (legendActive() || (index===17 && run.lab?.type!=="17" && !(run.finale && run.difficulty==="hard" && (run.op?.boss===17||run.limit===900||run.ex||run.rush) && run.finalBattle))) return;
  const base = enemyTypes[index];
  const variant = run.ex && [7,11,12,13,15,16,18,19].includes(index);
  const type = variant ? {...base, name:base.name+([16,18].includes(index)?" EX":"EX"), sprite:base.sprite+"Ex"} : base;
  const splitSpawn=radius===undefined && run.partner?.hp>0 && run.player.hp>0 &&
    distance(run.player,run.partner)>Math.min(width,height)*.5;
  const p = splitSpawn && Math.random()<.5 ? run.partner : leadHero();
  const edge = radius ?? Math.min(640, Math.max(width, height) * .58 + 35);
  const x = fieldBound(p.x + Math.cos(angle) * edge, arena.x - 24);
  const y = fieldBound(p.y + Math.sin(angle) * edge, arena.y - 24);
  // Expedition health follows the campaign, independent of the seal clock and build.
  const progress=run.op?60*run.op.leg:stageClock();
  const baseHp = type.hp + (type.skill ? 0 : run.op ? run.op.i : Math.floor(Math.min(300, progress) / 40) * 5);
  const tuning = enemyDifficulty(p, progress, run.endless, type.boss);
  if(run.op&&!type.boss)tuning.health=1;
  if (type.skill === "legend") {
    const evolved = p.skills.slice(0,extraStart).filter(skill => skill.evolved).length / extraStart;
    tuning.duel = clamp((evolved - .5) * 2, 0, 1);
    tuning.health *= 1 + .35 * tuning.duel;
    tuning.damage = 1;
  }
  if(run.partner)tuning.health*=type.boss?1.4:1.2;
  const pressure = endlessPressure();
  tuning.health *= 1 + pressure * (type.boss ? .45 : .30);
  tuning.speed *= 1 + pressure * (type.boss ? .06 : .12);
  tuning.tempo *= 1 + pressure * .10;
  const age = type.boss ? run.wave : run.endless ? run.t / 60 : 0;
  const growth = type.boss ? 1 + .45*age + .035*age**2
    : 1 + .25*age + .035*Math.min(age,5)**2 + .28*Math.max(0,age-5);
  if(!run.op&&!type.boss && timedSpawnTotals.has(run.limit)){
    const late=clamp(stageClock()/run.limit,0,1)**1.4;
    const rules=timedRules();
    if(rules){
      const grace=run.ex?120:30;
      const ramp=clamp((progress-grace)/(run.limit-grace),0,1);
      tuning.health*=1+rules.mob*ramp*ramp;
    }
    const pressure=(run.lab&&!run.lab.profile)||run.rush?0:run.ex?.24:run.difficulty==="hard"?.32:run.difficulty==="easy"?.08:.22;
    tuning.health*=(1+.85*late)*(1+pressure*late);
    tuning.speed*=1+pressure*.25*late;
    tuning.speed*=1+.25*late;
    tuning.damage*=1+.30*late;
  }
  const tier=balance();
  tuning.health*=type.boss?tier.boss:tier.mob*(type.skill?.85:.66);
  tuning.speed*=tier.speed;
  tuning.tempo*=tier.speed;
  if(type.boss&&!["legend","naito","polar","mince"].includes(type.skill)){
    tuning.health*=run.limit===180?3:2.4;
    if(!run.op&&(!run.lab||run.lab.profile)&&!run.rush&&!run.endless&&!run.ex&&run.difficulty!=="easy")
      tuning.health*=1+(run.difficulty==="hard"?.17:.1)*clamp(stageClock()/run.limit,0,1);
  }
  if(run.rush&&!type.boss)tuning.health*=12;
  if(run.ex){
    if(type.boss){tuning.health*=index===17?2:1.45;tuning.tempo*=1.15}
    else for(const key of ["health","damage","speed","tempo"])tuning[key]*=1.5;
  }
  if(run.rushEx)tuning.health*=rushEx.health(index);
  if(variant)tuning.health*={7:2.35,11:9.7,12:5,13:7.6,15:10,16:8,18:1.35,19:5.7}[index];
  if(run.op){
    const {i,rank}=run.op;
    if(type.boss)tuning.health*=rank===6?1.55:1+.06*(rank-1);
    tuning.speed*=1+.025*(rank-1);
    if(!type.boss){
      tuning.health*=run.op.front.hp*(1+.14*(i%3)+.05*run.op.leg);
      tuning.speed*=1.24+.022*i;
      tuning.damage*=1.25+.05*(rank-1);
    }else if(i<12)tuning.health*=.65+i*.26;
    else tuning.health*=.64;
  }
  const rawHp = type.skill==="mince" ? type.hp*(run.rushEx?rushEx.health(23):1) : Math.round(baseHp * tuning.health * growth * (run.endless ? 1 : (type.quickHealth ?? 1))) * (type.hpFactor ?? 1);
  const scaledHp=(run.ex||run.op?.rank===6)&&type.boss?Math.round(rawHp*1.5):rawHp;
  // Apply a fixed chapter correction after the existing encounter scaling.
  let bossFactor=run.op?[1,.95,.88,.8,.74,.7][run.op.rank-1]:run.ex ? .85 : 1;
  const rules=type.boss&&timedRules();
  if(rules){
    const finale=index===timedFinalBoss.get(run.limit)||index===17||index===22;
    // The EX core already received its own 15% reduction. Keep its saved HP ratio.
    if(index!==23)bossFactor*=finale?rules.final:1+rules.boss*clamp(progress/run.limit,0,1);
  }
  if(run.op&&run.finalBattle&&index===run.op.boss)bossFactor*=marchBossScale[run.op.i];
  const hp=type.boss?Math.round(scaledHp*(run.op?2:1)*bossFactor):run.op?marchMobHp(run.op,index,rawHp):rawHp;
  run.enemies.push({ x, y, type, tuning, facingRight: p.x > x, hp, maxHp: hp, fire: 1 + Math.random(), phase: 0, hit: 0, charge: 0, dx: 0, dy: 0 });
  if(overlord.mark(index))run.enemies.at(-1).over=overlord.mark(index);
  if(index===23)fusionStart(run.enemies.at(-1));
  if(index===onigiri.index)onigiri.start(run.enemies.at(-1));
  if(index===22)polarStart(run.enemies.at(-1));
  if(index===18){run.exam=null;startWyrms(run.enemies.at(-1))}
  if(index===19)startIntelli(run.enemies.at(-1));
  if(type.skill==="legend") beginDuel(run.enemies.at(-1));
  if(type.skill==="rocks")spawnTwins(run.enemies.at(-1),angle,edge);
}

function announce(message, time = 2.25) {
  run.noticeTime = time;
  ui.notice.textContent = message;
  ui.notice.hidden = mode !== "playing";
}

const projectileAttempts=new WeakMap();
function cancelSmallShots(attack, overlaps){
  if(!run.threats.some(shot=>shot.life>0 && (shot.delay||0)<=0 && ["orb","poison","water"].includes(shot.kind)))return;
  let tried=projectileAttempts.get(attack);
  if(!tried){tried=new WeakSet();projectileAttempts.set(attack,tried)}
  for(const shot of run.threats){
    if(shot.life<=0 || shot.delay>0 || !["orb","poison","water"].includes(shot.kind) || tried.has(shot) || !overlaps(shot))continue;
    tried.add(shot);
    if(Math.random()>=.65)continue;
    shot.life=0;
    run.particles.push({x:shot.x,y:shot.y,vx:0,vy:-24,life:.22,color:"#ffe47d"});
  }
}
function cancelAlong(attack,x,y,radius,endX=attack.x,endY=attack.y){
  const dx=endX-x,dy=endY-y;
  cancelSmallShots(attack,shot=>{
    const t=clamp(((shot.x-x)*dx+(shot.y-y)*dy)/(dx*dx+dy*dy||1),0,1);
    return Math.hypot(shot.x-x-t*dx,shot.y-y-t*dy)<=radius+shot.radius;
  });
}
function addShot(x, y, angle, speed, damage, kind, radius = 5) {
  run.threats.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, damage, kind, radius, life: 4 });
}

function scatterBossShots(enemy){
  const step=Math.PI/4;
  const start=Math.random()*step;
  for(let i=0;i<8;i++){
    const angle=start+(i+Math.random()*.45)*step;
    addShot(enemy.x,enemy.y,angle,245,15*enemy.tuning.damage,"basic",8);
    run.threats.at(-1).tint=enemy.type.ink;
  }
}

function bounceAntler(shot, p, dt) {
  shot.spin += dt * 7 * shot.side;
  const limitX = Math.max(1, width / 2 - 24);
  const limitY = Math.max(1, height / 2 - 24);
  const dx = shot.x - p.x, dy = shot.y - p.y;
  if (Math.abs(dx) >= limitX) {
    shot.x = p.x + Math.sign(dx) * limitX;
    shot.vx = -Math.sign(dx) * Math.abs(shot.vx);
  }
  if (Math.abs(dy) >= limitY) {
    shot.y = p.y + Math.sign(dy) * limitY;
    shot.vy = -Math.sign(dy) * Math.abs(shot.vy);
  }
}

function drawDragonFire(shot) {
  const purple = shot.kind === "violet";
  const edge = purple ? "#6923cc" : "#c0146e";
  const core = purple ? "#bc69ff" : "#ff4bc6";
  const r = shot.radius;
  ctx.save();
  ctx.translate(Math.round(shot.x), Math.round(shot.y));
  ctx.rotate(Math.atan2(shot.vy,shot.vx));
  const phase = Math.floor(run.t*16) + Math.floor(shot.life*9);
  for (let i=0; i<3; i++) {
    const len = r + (i===1 ? 14 : 5) + (phase+i*2)%5;
    const y = (i-1)*6;
    plot(-len/2,y,len,6,edge);
    plot(-len/2+3,y,len-3,3,core);
    plot(-len-4,y+2*Math.sin(phase+i),3,3,core);
  }
  diamond(0,0,r+4,edge);
  diamond(1,0,r,core);
  diamond(3,0,5,"#fff2ff");
  ctx.restore();
}

function drawAntler(shot) {
  const image = enemyArt[shot.side < 0 ? "antlerL" : "antlerR"]?.image;
  if (!image) return pixelShot(shot, "frost", 4);
  ctx.save();
  ctx.translate(Math.round(shot.x), Math.round(shot.y));
  ctx.rotate(shot.spin);
  ctx.drawImage(image, -12, -21, 24, 42);
  ctx.restore();
}

const clawReach = 78;
function tickClaw(e, p, angle, dt) {
  e.hit -= dt;
  const slow = e.slow > 0;
  if (slow) e.slow -= dt;
  e.fire -= dt * e.tuning.tempo * (1 + Math.min(.45, run.wave * .03));
  const gap = distance(e,p);
  if (e.claw) {
    const strike = e.claw;
    strike.age += dt;
    if (!strike.fired && strike.age >= .36) {
      strike.fired = true;
      if (gap <= clawReach && Math.cos(angle-strike.aim) >= .5) hurt(13 * e.tuning.damage,undefined,p);
    }
    if (strike.age >= .6) e.claw = null;
    return;
  }
  if (gap <= 60 && e.fire <= 0) {
    e.claw = {aim:angle, age:0, fired:false};
    e.fire = 1.95;
    return;
  }
  e.turn = (e.turn ?? Math.random()*.55) - dt;
  if (e.turn <= 0) {
    e.turn += .55;
    e.zig = -(e.zig || 1);
  }
  const direction = angle + (e.zig || 1) * (gap > 75 ? .68 : 1.32);
  const speed = e.type.speed * e.tuning.speed * (1+Math.min(.65,run.wave*.055));
  const step = speed * dt * (slow ? .5 : 1);
  const heading = gap < 34 ? angle + Math.PI : direction;
  e.x = fieldBound(e.x + Math.cos(heading)*step, arena.x);
  e.y = fieldBound(e.y + Math.sin(heading)*step, arena.y);
}

function drawClaw(e) {
  const {aim,age,fired} = e.claw;
  ctx.save();
  ctx.translate(Math.round(e.x),Math.round(e.y));
  ctx.rotate(aim);
  if (!fired) {
    ctx.globalAlpha = .72 + age*.6;
    for (const side of [-1,1]) pixelLine(12,side*20,clawReach*.5,side*clawReach*.866,"#ff9d64",2);
    for(let i=-8;i<=8;i++) {
      const a=i*Math.PI/24;
      plot(Math.cos(a)*clawReach,Math.sin(a)*clawReach,6,6,"#602038");
      plot(Math.cos(a)*clawReach,Math.sin(a)*clawReach,4,4,"#ffcb78");
    }
  } else {
    const t = (age-.36)/.24;
    ctx.globalAlpha = Math.min(1, (1-t)*3.5);
    for (let n=0;n<3;n++) {
      const radius = clawReach - n*14;
      const end = Math.min(16,Math.floor(t*52)-n);
      for (let i=Math.max(0,end-12);i<=end;i++) {
        const a=(i-8)*Math.PI/24;
        const x=Math.cos(a)*radius,y=Math.sin(a)*radius;
        const prev = a-Math.PI/24;
        pixelLine(Math.cos(prev)*radius,Math.sin(prev)*radius,x,y,"#d93442",8);
        pixelLine(Math.cos(prev)*radius+2,Math.sin(prev)*radius,x+2,y,"#fff0af",4);
      }
    }
  }
  ctx.restore();
}

// Cadence, speed and color for the single aimed shot between special moves.
const bossBasics={
  winter:[1.95,216,"#7beaff"],
  dragon:[2.15,202,"#eb84ff"],
  trinity:[2.4,188,"#ffb94f"],
  indica:[1.8,235,"#64f6ce"],
  myth:[2,220,"#c99cff"],
  master:[2.5,185,"#ff805d"],
  hydra:[2.4,195,"#aaff64"],tank:[2.1,225,"#ff9743"],
  rocks:[2.9,195,"#67eaff"],
  legend:[1.18,250,"#ff4659"],
  sovereign:[1.45,240,"#ffcc45"]
};
function tickBossBasic(e,p,dt){
  const [period,speed,color]=bossBasics[e.type.skill];
  e.basicTimer=(e.basicTimer??.72)-dt;
  if(e.basicTimer>0 || e.fire<.34 || e.charge>0 || p.bound>0)return;
  const range=distance(e,p);
  if(range>475 || range<e.type.size+28)return;
  const a=Math.atan2(p.y-e.y,p.x-e.x);
  addShot(e.x,e.y,a,speed,8*e.tuning.damage,"basic",6);
  run.threats.at(-1).tint=color;
  if(run.ex&&e.type.skill==="tank")run.threats.at(-1).piercing=true;
  if(e.type.skill==="legend")run.threats.at(-1).duel=duelPower(e);
  e.basicTimer=period*(run.op?1-.045*(run.op.rank-1):1);
}
function drawBossBasic(s){
  const x=Math.round(s.x),y=Math.round(s.y);
  for(let i=3;i>0;i--)plot(x-s.vx*i*.022,y-s.vy*i*.022,7-i,7-i,s.tint);
  plot(x,y,14,8,s.tint);plot(x,y,8,14,s.tint);
  plot(x,y,5,5,"#fffbed");
}

function fireEnemy(e, angle) {
  if(e.type.skill==="legend")return castLegend(e);
  if(e.type.skill==="sovereign")return castSovereign(e);
  if(e.type.skill==="myth")return castMyth(e);
  if(e.type.skill==="master"){e.pendingSplit=true;return;}
  if(e.type.skill==="indica") return indicaAttack(e);
  e.fire = e.type.boss ? 1.2 : 2.7;
  e.phase++;
  if (!e.type.boss) addShot(e.x, e.y, angle, 205, 9 * e.tuning.damage, "orb");
  switch (e.type.skill) {
    case "poison":
      for (const offset of [-.24, 0, .24]) addShot(e.x, e.y, angle + offset, 175, 7 * e.tuning.damage, "poison");
      break;
    case "water":
      for (const offset of [-.15, .15]) addShot(e.x, e.y, angle + offset, 255, 10 * e.tuning.damage, "water", 9);
      break;
    case "winter":
      for (const side of [-1, 1]) {
        const aim = angle + side * .22;
        run.threats.push({
          x: e.x + side * 14, y: e.y - 12, vx: Math.cos(aim) * 245, vy: Math.sin(aim) * 245,
          kind: "antler", side, spin: 0, radius: 14, life: 5, damage: 9
        });
      }
      if (e.phase % 2 === 0) {
        for (let i = 0; i < 9; i++) addShot(e.x, e.y, angle + i * Math.PI * 2 / 9, 174, 11, "frost", 8);
      } else {
        e.dashTime = .72;
        e.dashSpeed = 520;
        e.charge = .72 + e.dashTime;
        e.dx = Math.cos(angle);
        e.dy = Math.sin(angle);
      }
      break;
    case "trinity": {
      e.fire = 2.7;
      if (e.phase % 3 === 1) {
        e.dashTime = giantFury(e) ? .66 : .54;
        e.dashSpeed = giantFury(e) ? 480 : 415;
        e.charge = .66 + e.dashTime;
        e.dx = Math.cos(angle);
        e.dy = Math.sin(angle);
      } else if (e.phase % 3 === 2) {
        e.jump = {x:e.x, y:e.y, tx:leadHero().x, ty:leadHero().y, age:0, fury:giantFury(e)};
      } else {
        const fury = giantFury(e);
        if (fury) e.headRound = (e.headRound || 0) + 1;
        const bursts = fury && e.headRound % 2 === 0 ? 3 : 1;
        const spread = fury && bursts === 1 ? 2 : 1;
        const aim = Math.atan2(leadHero().y-e.y+77, leadHero().x-e.x);
        for (let j=0; j<bursts; j++) {
          for (let i=-spread; i<=spread; i++) {
            const x = e.x + i*55/spread, y = e.y-77;
            const a = aim + i*.31 + (j===1 ? .15 : 0);
            run.threats.push({kind:"head", homing:run.ex&&i===0, hatch:run.ex&&i===-spread, face:(i+3+1)%3, x, y, vx:Math.cos(a)*260,
              vy:Math.sin(a)*260, radius:21, damage:15, life:3.5, delay:j*.28});
          }
        }
      }
      break;
    }
    case "dragon":
      if (e.phase % 2) {
        for (let i=-2; i<=2; i++) addShot(e.x,e.y,angle+i*.19,215,12,"violet",11);
      } else {
        for (let i=0; i<10; i++) addShot(e.x,e.y,angle+i*Math.PI/5,158,14,"magenta",14);
      }
      if (!run.lab && !run.rush && e.phase % 3 === 0) {
        for (let i = 0; i < 4; i++) {
          if(run.enemies.length<enemyCap)spawnEnemy(2,130,angle+i*1.57);
          else run.summons=(run.summons||0)+1;
        }
      }
      break;
  }
}

const stickReach=52;
function showStick(){
  const active=!!pointer&&(mode==="playing"||coop.watching);
  if(ui.stick.hidden===active)ui.stick.hidden=!active;
  if(!active)return;
  const x=pointer.x-pointer.startX,y=pointer.y-pointer.startY,k=Math.min(1,stickReach/Math.max(1,Math.hypot(x,y)));
  ui.stick.style.transform="translate("+pointer.startX+"px,"+pointer.startY+"px)";
  ui.stick.firstElementChild.style.transform="translate("+x*k+"px,"+y*k+"px)";
}
function movement() {
  const pressed = (...names) => Number(names.some(name => keys.has(name)));
  let x = pressed("KeyD", "ArrowRight") - pressed("KeyA", "ArrowLeft");
  let y = pressed("KeyS", "ArrowDown") - pressed("KeyW", "ArrowUp");
  if (pointer) {
    // Let the origin trail a long drag, so turning back answers at once.
    const dx=pointer.x-pointer.startX,dy=pointer.y-pointer.startY,far=Math.hypot(dx,dy);
    if(far>stickReach){
      pointer.startX+=dx*(1-stickReach/far);
      pointer.startY+=dy*(1-stickReach/far);
    }
    x += (pointer.x - pointer.startX) / 33;
    y += (pointer.y - pointer.startY) / 33;
  }
  x += gamepad.lean.x;
  y += gamepad.lean.y;
  const length = Math.max(1, Math.hypot(x, y));
  return { x: x / length, y: y / length };
}

// Duel hits scale with maximum HP, independent of elapsed waves.
function duelPower(e){ return 1+.15*(e.tuning.duel??0); }
function duelDamage(p, power, duel) {
  const fraction = .145 + .002 * power;
  return p.maxHp * fraction * duel;
}

function perfectEvade(p){
  if(run.op)p.suppressedUntil=0;
  if(run.op)boons.just(p);
  if(run.op){run.op.bag.log.perfect++;institute.perfect(p,run.op);if(run.op.stats.regiments[0]===4)for(const e of run.enemies)if(squaredGap(e,p)<240*240)e.slow=Math.max(e.slow||0,2)}
  if(run.op?.rank===5)earnStar(run.op);
  p.perfectUntil=run.t+3+(run.op?.stats.pursuit||0);
  p.evadeCD*=run.op?.stats.armor===2?0:.5;
  run.slowEnd=run.t+.075;
  sample("evade",.24,.1);
}
const incidents=[
  ["大粛清","増援襲来・雑魚RP×2"],
  ["国家総動員","敵の移動＋20%・雑魚RP×2"],
  ["物資回収","経験値を自動吸引"],
  ["雷撃支援","敵の密集地点に落雷"],
  ["研究所暴走","攻撃力＋40%"]
];
function eventActive(id){return run.incident?.id===id&&!run.incident.paused}
function timedEvents(dt){
  if(run.lab||run.rush||run.endless||!timedSpawnTotals.has(run.limit))return;
  const clock=stageClock();
  if(run.finalBattle||clock>=run.limit){run.incident=null;return}
  const busy=run.wyrms||run.exam||run.guard||run.enemies.some(e=>e.hp>0&&e.type.boss);
  const next=run.nextIncident??60;
  if(!busy&&!run.incident&&clock>=next&&run.limit-clock>=20){
    const id=Math.floor(Math.random()*incidents.length);
    run.nextIncident=Math.max(next+90,clock+45);
    run.incident={id,left:20,pulse:0};
    sample("level",.13,.2,.8);
  }
  const ev=run.incident;
  if(!ev)return;
  ev.paused=!!busy;
  if(busy)return;
  if((ev.left-=dt)<=0){run.incident=null;return}
  if((ev.pulse-=dt)>0)return;
  ev.pulse=ev.id===3?1.4:1;
  if(ev.id===0)run.waiting=(run.waiting||0)+(run.ex?10:4);
  if(ev.id===3){
    const mobs=run.enemies.filter(e=>e.hp>0&&!e.air&&!e.reveal&&!e.type.boss);
    let target,group=[];
    for(const a of mobs.slice(0,8)){
      const near=mobs.filter(b=>distance(a,b)<120);
      if(near.length>group.length){target=a;group=near}
    }
    if(!target)return;
    run.spells.push(makeBolt({x:target.x,y:target.y-320},target,true));
    for(const e of group.slice(0,24))hitEnemy(e,e.maxHp*.75,"blast");
    sample("boom",.1,.25,1.25);
  }
}
function drawCombatBonus(p){
  const left=(p.perfectUntil||0)-run.t;
  if(left<=0)return;
  ctx.save();ctx.translate(p.x,p.y);
  ctx.fillStyle="#381e16";ctx.fillRect(-36,-43,72,14);
  ctx.fillStyle="#ffdf65";ctx.fillRect(-36,-29,72*left/3,2);
  ctx.font="bold 11px monospace";ctx.textAlign="center";ctx.fillText(left>2.35?"JUST!":"ATK +50%",0,-32);
  ctx.restore();
}
function hurt(damage, duel, p=leadHero(), boss=duel!==undefined, fixed=false) {
  if(run.op?.trial?.god||run.op?.drill?.god||run.release||p.hurt>0||p.hp<=0)return false;
  if(p.evadeSafe>0){
    if(damage>0&&p.evadeSafe>=.16&&p.evadeCD>heroRecovery()*14/15)perfectEvade(p);
    return false;
  }
  if (!fixed && Math.random() < .06 * p.gear.cloak.attack) {
    p.hurt = .45;
    workshopMark("cloak",p.x+22,p.y);
    if (p.gear.cloak.evolved) blast(p, 90, 30*rewardPower(p));
    return false;
  }
  if(!fixed&&run.op&&boons.block(p))return false;
  const loss = boss && duel===undefined ? p.maxHp*damage/100*(run.finale||legendActive()?1:1.25) : duel === undefined
    ? damage * (1 + .09 * run.wave) * (1 - .08 * p.gear.field.support)
    : duelDamage(p, damage, duel);
  const hpBefore=p.hp;
  const pressure=run.op?marchPressure(run.op,p,boss):1;
  p.hp = Math.max(0, p.hp - (fixed?damage:loss*pressure*(boss?1-(run.op?.stats.shield||0):1-(run.op?.stats.guard||0))*institute.defense(p,run.op?.stats)*(run.op?boons.guard(run.op):1)*(1+(run.op?.stats.exposed||0))*(!boss&&p.orders?.policy===3?.7:1)*balance().damage*(!boss && run.partner ? .95 : 1)));
  if(run.op){
    if(!fixed&&run.op.rank>=2&&p.hp<hpBefore){
      p.suppressedUntil=run.t+3;
      if(!run.op.recoveryHint&&!boss&&!run.op.depth){
        run.op.recoveryHint=true;
        announce("自動回復低下　ジャスト回避で解除",2);
      }
    }
    if(!fixed)regalia.rescue(p,run.op);
    run.op.bag.log.hurt+=hpBefore-p.hp;
    if(!fixed)boons.wounded(hpBefore-p.hp);
    if(institute.has(run.op.stats,9))p.evadeCD=Math.max(0,(p.evadeCD||0)-.4);
  }
  if(run.op&&(run.op.rank===3||run.op.rank===6)&&loss>0)run.op.streak=0;
  p.hurt = (run.op?.stats.armor===0 ? .83 : .58)+(run.op?.stats.immune||0);
  if(run.finale){p.lastNaitoHit=run.t;p.cleanCount=0}
  p.flash = .19;
  p.toxicHit = false;
  if(!sample("hit",.23,.16,.78))playTone(126, .14, "sawtooth");
  return true;
}

const damageDigits = {
  0:[7,5,5,5,7], 1:[2,6,2,2,7], 2:[7,1,7,4,7], 3:[7,1,7,1,7],
  4:[5,5,7,1,1], 5:[7,4,7,1,7], 6:[7,4,7,5,7], 7:[7,1,2,2,2],
  8:[7,5,7,5,7], 9:[7,5,7,1,7], ".":[0,0,0,0,2], "<":[1,2,4,2,1]
};

function showDamage(enemy, amount, kind="normal") {
  if (!(amount > 0)) return;
  const value = amount < .1 ? "<0.1" : String(amount < 1 ? Math.round(amount*10)/10 : Math.round(amount));
  const rounded = Math.round(amount);
  const tier = rounded >= 10000 ? 4 : rounded >= 1000 ? 3 : rounded >= 100 ? 2 : rounded >= 25 ? 1 : 0;
  const label=damageSprite(value,tier,kind);
  placeDamage(enemy,value,tier,label,kind);
}
const heavyDigits=[
 [14,27,27,27,27,27,14],[4,12,28,12,12,12,31],[30,3,3,14,24,24,31],
 [30,3,3,14,3,3,30],[6,14,30,22,31,6,6],[31,24,24,30,3,3,30],
 [14,24,24,30,27,27,14],[31,3,6,6,12,12,12],[14,27,27,14,27,27,14],[14,27,27,15,3,3,14]
];
const damageCache=new Map();
function damageSprite(value,tier,kind="normal"){
  const key=value+"/"+tier+"/"+kind;
  if(damageCache.has(key))return damageCache.get(key);
  const big=tier===4,unit=[2,3,4,5,5][tier],cols=big?5:3;
  const label=document.createElement("canvas");
  label.width=(value.length*(cols+1)-1)*unit+6;
  label.height=(big?7:5)*unit+7;
  const brush=label.getContext("2d");
  const color={normal:"#ffffff",critical:"#ffdf27",bleed:"#e51a49",poison:"#ca78ff",ice:"#77eaff"}[kind];
  const special=["ice","bleed","poison"].includes(kind);
  for(const pad of [2,0])for(let i=0;i<value.length;i++){
    (big?heavyDigits:damageDigits)[value[i]].forEach((bits,row)=>{
      brush.fillStyle=pad?"#190f23":tier>=3&&!special?(row<2?"#fff295":row<4?"#ffb125":"#ff3c24"):color;
      for(let col=0;col<cols;col++)if(bits&(1<<(cols-col-1))){
        const shift=big?Math.floor((6-row)/2):0;
        brush.fillRect((i*(cols+1)+col)*unit+2-pad+shift,row*unit+2-pad,unit+pad*2,unit+pad*2);
      }
    });
  }
  if(damageCache.size>=256)damageCache.delete(damageCache.keys().next().value);
  damageCache.set(key,label);return label;
}
// In a crush, thin out the small readouts. Damage itself is already applied.
let quietHits=0,lastReadout=0;
const fullHud=()=>ui.game.classList.contains("full-hud");
function placeDamage(enemy,value,tier,label,kind){
  if(!fullHud()){
    // Calm readout: a few numbers at a time are enough to judge power.
    if(run.numbers.length>=(enemy.type.boss?10:6)||Math.abs(run.t-lastReadout)<(enemy.type.boss?.07:.15))return;
    lastReadout=run.t;
  }
  if(run.numbers.length>=24&&!enemy.type.boss&&tier<4&&kind!=="critical"&&++quietHits%4)return;
  const lane = (enemy.damageLane || 0) % 3;
  enemy.damageLane = lane+1;
  const x = enemy.x + [0,-16,16][lane];
  let y = enemy.y - enemy.type.size*1.55 - 11;
  for (let i=0; i<3; i++) {
    if (!run.numbers.some(n => Math.abs(n.x-x)<(n.label.width+label.width)/2 &&
      Math.abs(n.y-(run.t-n.start)*60-y)<(n.label.height+label.height)/2)) break;
    y -= label.height+3;
  }
  run.numbers.push({x,y,value,label,tier,kind,start:run.t,life:.58+tier*.07});
  if (run.numbers.length>48) run.numbers.shift();
}

function drawDamage(camera,wView,hView) {
  if(!run.numbers.length)return;
  let visible=0;
  for(const e of run.enemies)if(Math.abs(e.x-camera.x)<wView/2&&Math.abs(e.y-camera.y)<hView/2)visible++;
  const density=clamp((visible*900000/(wView*hView)-10)/65,0,1);
  const crowded=Math.max(density,clamp((run.numbers.length-12)/48,0,1));
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  for (const n of run.numbers) {
    const age = run.t-n.start;
    const pop = n.tier===4?1+.72*Math.max(0,1-age/.18):1+n.tier*.13*Math.max(0,1-age/.14);
    const scale=Math.max(n.tier<2?.75:.4,1-.6*crowded)+(pop-1)*(1-crowded);
    const w = Math.round(n.label.width*scale), h = Math.round(n.label.height*scale);
    const x = Math.round(n.x), y = Math.round(n.y-age*60-n.tier*5*Math.min(1,age*9));
    if(age>n.life*(1-.46*crowded))continue;
    ctx.globalAlpha = Math.min(1,(n.life*(1-.46*crowded)-age)*6)*(1-.22*crowded);
    if(crowded<.45&&n.tier===4&&age<.24){
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6,d=.55+age*2.5;
        const dx=Math.cos(a)*w,dy=Math.sin(a)*h*1.6;
        pixelLine(x+dx*d,y+dy*d,x+dx*(d+.18),y+dy*(d+.18),j%2?"#ff4526":"#ffe36a",4);
      }
    }else if (crowded<.45&&n.tier >= 2 && age < .23) {
      for (let i=0; i<n.tier*2; i++) {
        const a = i*Math.PI/n.tier;
        const d = w/2+4+age*48;
        const dx = Math.cos(a), dy = Math.sin(a);
        pixelLine(x+d*dx,y+d*dy,x+(d+7)*dx,y+(d+7)*dy,i%2?"#ff7241":"#ffdc56",3);
      }
    }
    ctx.drawImage(n.label,x-Math.floor(w/2),y-Math.floor(h/2),w,h);
  }
  ctx.restore();
}

// Keep percentage damage useful without letting rapid hits erase the giant.
// Expedition bosses cap it so poison, burn and the soup kitchen cannot skip the fight.
const marchPercentCap=.2;
function percentBase(enemy) {
  if(enemy.warden)return enemy.maxHp*.18;
  const base=percentShare(enemy);
  return run.op&&enemy.type.boss?Math.min(base,enemy.maxHp*marchPercentCap):base;
}
function percentShare(enemy) {
  if(enemy.over||run.ex && ["trinity","master","rocks","tank","hydra"].includes(enemy.type.skill))return enemy.maxHp*.095;
  if(enemy.role!=null||enemy.type.skill==="intelli")return enemy.maxHp*.14;
  if(["naito","guardArm","mince","onigiri"].includes(enemy.type.skill))return enemy.maxHp*.035;
  if(enemy.type.skill==="polar")return enemy.maxHp*.045;
  if(enemy.type.skill==="legend")return enemy.maxHp*.06;
  if(enemy.type.skill==="sovereign")return enemy.maxHp*.12;
  return enemy.type.skill === "trinity" ? enemy.maxHp * .35 : enemy.maxHp;
}

function giantFury(enemy) {
  return enemy.type.skill === "trinity" && enemy.hp <= enemy.maxHp / 2;
}

function drainHeal(p, amount) {
  if (p.hp<=0 || p.hp >= p.maxHp) return;
  if (!(p.drainReset > run.t)) {
    p.drainReset = run.t + 1;
    p.drainUsed = 0;
  }
  const remaining = Math.max(0, p.maxHp * .03 * marchRecovery(p) - p.drainUsed);
  if (!remaining) return;
  const before = p.hp;
  restoreHp(p, amount);
  p.hp = Math.min(p.hp, before + remaining);
  p.drainUsed += p.hp - before;
}

function incomingDamage(enemy, amount) {
  if(enemy.idCrypt===4)return eight.damage(enemy,amount);
  if(enemy.idCrypt===2||enemy.idCrypt===3)return crypt.sealedHit(enemy,amount);
  if(enemy.over)return amount*overlord.weak(enemy);
  if(enemy.warden)return enemy.air?0:enemy.armored?amount/1.5:amount;
  if(enemy.reveal>0||enemy.endSignal)return 0;
  if(enemy.on)return onigiri.damage(enemy,amount);
  // The six guards share incoming area attacks, so give them stronger armor.
  if(enemy.type.skill==="guardArm")return amount*.45;
  if(enemy.type.skill==="mince"){
    const hit=amount*.55;
    if(enemy.angel&&!enemy.discharged)return Math.min(hit,Math.max(0,enemy.hp-Math.floor(enemy.maxHp*.3)));
    return enemy.overdrive?hit:Math.min(hit,Math.max(0,enemy.hp-enemy.maxHp*.3));
  }
  if(enemy.type.skill==="polar")return enemy.air||enemy.flashTime>0?0:enemy.enraged?amount:Math.min(amount,Math.max(0,enemy.hp-enemy.maxHp*.4));
  if(enemy.type.skill==="naito"){
    if(run.release)return 0;
    if(!enemy.enraged)return Math.min(amount,Math.max(0,enemy.hp-enemy.maxHp*.4));
    return amount*.7;
  }
  return enemy.type.skill === "legend" && enemy.hp <= enemy.maxHp / 2 ? amount * .75 : amount;
}

let nextHitSound=0;
function hitEnemy(enemy, amount, source="", weapon="その他") {
  if(run.release||enemy.reveal>0||run.op?.drill?.demo&&!run.op.drill.reel.striking)return;
  if (enemy.hp <= 0 || enemy.air || enemy.flashTime>0 && enemy.type.skill==="polar") return;
  const p = run.player;
  const g = p.gear;
  if(!enemy.type.skill&&g.cloak.support&&!(run.op&&(enemy.warden||enemy.type.boss))){
    const bonus=combatLevel(p)+Math.random()*10;
    amount+=g.cloak.support*(run.op?Math.min(amount*.06,bonus):bonus);
  }
  if (enemy.slow > 0) amount *= 1 + .04 * g.rail.support;
  if (g.rail.support && Math.random() < .02 * g.rail.support) enemy.slow = 1;
  const stats=run.op?.stats;

  const critical=p.focusEnd>run.t||(stats?.armed==="spear"&&p.perfectUntil>run.t)||Math.random()<heroCrit(p,stats)+(stats?.aim&&squaredGap(enemy,p)>=180*180?stats.aim:0);
  if(stats)amount=marchHit(enemy,p,amount,critical,stats,weapon);
  if (critical) {
    if (g.dice.attack) workshopMark("dice",enemy.x,enemy.y);
    amount *= heroCritPower(p);
  }
  if(p.perfectUntil>run.t)amount*=1.5;
  if(eventActive(4))amount*=1.4;
  amount *= 1 + .03 * g.steel.support;
  if (enemy.type.boss && g.gear.support && !(enemy.gearBonusUntil > run.t)) {
    enemy.gearBonusUntil = run.t + .5;
    amount += percentBase(enemy) * .005 * g.gear.support;
  }
  amount = incomingDamage(enemy, amount*orderDamage(p,enemy.type.boss));
  if(performance.now()>=nextHitSound){
    nextHitSound=performance.now()+90;
    sample(critical?"crit":"strike",critical?.12:.085,.08);
  }
  if (g.drain.support) drainHeal(p, Math.min(enemy.hp, amount) * (g.drain.support + 1) / 100);
  const shatter=enemy.chillUntil>run.t&&amount>0;
  if(shatter)enemy.chillUntil=0;
  showDamage(enemy,amount,shatter?"ice":critical?"critical":"normal");
  if(run.partner)enemy.lastHit=p;
  if(stats)journalHit(enemy,amount,weapon);
  enemy.hp -= amount;
  enemy.hit = .11;
  if (g.union.attack && !(stats&&weapon==="union")) {
    const reach = 40 + 10 * g.union.attack;
    for (const other of run.enemies) {
      if (other === enemy || other.hp <= 0 || distance(enemy, other) > reach) continue;
      if(stats){
        if(other.unionUntil>run.t)continue;
        other.unionUntil=run.t+.15;
      }
      const splash = incomingDamage(other, 5 * combatLevel(p));
      showDamage(other, splash);
      if(stats)journalHit(other,splash,"union");
      other.hp -= splash;
      other.hit = .11;
      workshopMark("union",enemy.x,enemy.y,other);
      if (!g.union.evolved) break;
    }
    if (g.union.evolved) run.effects.push({ x: enemy.x, y: enemy.y, radius: reach, blast: "union", life: blastLife });
  }
}

function releaseGems() {
  run.enemies = run.enemies.filter(enemy => {
    if(enemy.idCrypt===4&&enemy.hp<=0&&(!enemy.last||enemy.linked.some(e=>e.hp>0)))enemy.hp=1;
    if(enemy.type.skill==="guardArm"){
      if(enemy.hp>0)return true;
      sample("boom",.2);return false;
    }
    if(enemy.split)return enemy.hp>0;
    if (enemy.hp > 0) return true;
    if(enemy.poisonTotal)showDamage(enemy,enemy.poisonTotal,"poison");
    if (enemy.pendingDamage) showDamage(enemy, enemy.pendingDamage);
    run.kills++;
    if(run.op)marchKill(enemy);
    earnResearch(enemy.type.boss||run.rush?100:1);
    if(!enemy.type.boss&&(eventActive(0)||eventActive(1)))earnResearch(1);
    run.chain=run.t<(run.chainUntil||0)?run.chain+1:1;
    run.chainUntil=run.t+1.4;
    killAccent();
    // Every 25 kills in a row the fanfare climbs one step.
    if(run.chain%25===0)sample("chain",.2,.5,2**([0,2,4,5,7,9,11,12][Math.min(7,run.chain/25-1)]/12));
    const p = enemy.lastHit || leadHero();
    if (p.gear.drain.attack && p.hp < p.maxHp) workshopMark("drain",enemy.x,enemy.y,p);
    if (p.gear.drain.attack) drainHeal(p, p.maxHp * p.gear.drain.attack * (p.gear.drain.evolved ? .02 : .01));
    const { x, y, type } = enemy;
    if(type.skill==="mince"){run.player.fusionBleed=0;syncMusic()}
    if(type.skill==="polar"){delete run.polarMusic;syncMusic()}
    if(type.skill==="polar"&&run.polarStop!=null){run.polarDelay=run.t-run.polarStop;delete run.polarStop}
    if(!run.lab&&!run.rush){
      if(type.boss){
        const recipient=closestHero(enemy);
        for(const hero of [run.player,run.partner])if(hero)hero.xp+=18*(1+.05*recipient.gear.pen.support);
        if(recipient.hp>0){recipient.hp=recipient.maxHp;recipient.poison=recipient.frost=0;recipient.buff=16}
        sample("loot",.19);
      }else if(Math.random()<.8)run.gems.push({x,y,value:type.skill?4:1,gift:false});
    }
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 24 + Math.random() * 95;
      run.particles.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: .42, color: type.ink });
    }
    if(type.boss && !enemy.group){bossCue(enemy,"clear");startLastStandFX(enemy)}
    if(enemy.group && !enemy.group.cleared && !run.enemies.some(other=>other.group===enemy.group && other.hp>0)){
      enemy.group.cleared=true;
      bossCue(enemy,"clear");
    }
    return false;
  });
  resolveFusionGuard();
}

function fieldBound(value, limit) {
  return run.endless || run.finalBattle ? value : clamp(value, -limit, limit);
}

// Each district has its own repeatable roll within this run.
function chestDistrict(col, row) {
  const key = col + "," + row;
  let seed = run.mapSeed + Math.imul(col, 73856093) + Math.imul(row, 19349663);
  function roll() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const boxes = [];
  const count = (run.endless ? 1 : 2) + Math.floor(roll()*2);
  for (let i=0; i<count; i++) {
    let pos;
    do {
      pos = {x:col*arena.x*2+(roll()*2-1)*(arena.x-45),
             y:row*arena.y*2+(roll()*2-1)*(arena.y-45)};
    } while (Math.hypot(pos.x,pos.y)<110 || boxes.some(b=>distance(b,pos)<125));
    boxes.push({...pos,id:key+":"+i,loot:["book","heal","magnet"][Math.floor(roll()*3)]});
  }
  return boxes.filter(b=>!run.opened.has(b.id));
}

function refreshChests() {
  const p = run.player;
  const col = Math.floor((p.x+arena.x)/(2*arena.x));
  const row = Math.floor((p.y+arena.y)/(2*arena.y));
  const rx = run.endless ? Math.ceil(width/(4*arena.x)) || 1 : 0;
  const ry = run.endless ? Math.ceil(height/(4*arena.y)) || 1 : 0;
  const key = [col,row,rx,ry].join(",");
  if (run.district === key) return;
  run.district = key;
  run.chests = [];
  for(let i=col-rx;i<=col+rx;i++) for(let j=row-ry;j<=row+ry;j++)
    run.chests.push(...chestDistrict(i,j));
}

function openChest(box) {
  const p = run.player;
  run.opened.add(box.id);
  if(!sample("loot",.19))playTone(880,.22);
  if (box.loot === "book") {
    const pool = skillOptions(p);
    if (pool.length) {
      const prize = pool[Math.floor(Math.random()*pool.length)];
      applySkill(p,prize);
      updateSkillBar();
      announce("秘伝書　" + (prize.evolves ? skillPair(prize.index).evolution + " に進化！" : prize.name),3);
      return;
    }
  }
  if (box.loot === "magnet") {
    run.magnetUntil = run.t + 8;
    announce("磁石　8秒間、経験値を吸収",2);
  } else {
    restoreHp(p,p.maxHp*.4,Infinity,true);
    announce("救急箱　HPを40％回復",2);
  }
}

function drawChest(box) {
  const {x,y}=box;
  if(!run.partner && (Math.abs(x-run.player.x)>width/2+30 || Math.abs(y-run.player.y)>height/2+40)) return;
  const art=pixelKit.tile("chest",24,k=>{
    k.box("hide",2.6,10,18.8,11,{base:.56,bevel:1.5});k.row(3,15,18,"hide",1);k.row(3,18,18,"hide",1);
    k.slab("red",[4.6,3,19.4,3,21.6,6,21.6,11,2.4,11,2.4,6],{base:.6,bevel:2.2});
    for(const u of [4,17]){k.box("gold",u,3,3,18,{base:.6});k.px(u+1,7,"gold",5);k.px(u+1,18,"gold",1)}
    k.row(2,11,20,"iron",0);k.row(2,10,20,"gold",4);
    k.ball("gold",12,12.4,4,4,{seam:true});k.row(11,11,2,"iron",0);k.row(11,12,2,"iron",0);k.px(11,13,"iron",0);
  });
  plot(x,y+13,42,8,"#141627aa");
  ctx.drawImage(art,Math.round(x)-24,Math.round(y)-29,48,48);
  const sy=y-32+Math.round(2*Math.sin(run.t*3+x));
  plot(x,sy,3,13,"#ffc34e");
  plot(x,sy,11,3,"#fff2aa");
  plot(x,sy,5,5,"#fffadc");
}

function recycleDistantEnemies(p) {
  const edge = Math.hypot(width,height)/2 + 120;
  for(const e of run.enemies) {
    if(e.hp<=0 || e.action || e.special || e.cast || e.jump || e.charge>0 || distance(e,p)<edge+550) continue;
    const angle = Math.random()*Math.PI*2;
    e.x=p.x+Math.cos(angle)*edge;
    e.y=p.y+Math.sin(angle)*edge;
    e.fire=Math.max(1,e.fire);
  }
  for(const dog of patrol(p)) if(distance(dog,p)>edge+400) { dog.x=p.x; dog.y=p.y; }
}

function spawnWave(p,dt) {
  if(run.rush)return;
  if(run.op){
    if(!marchWave(dt))return;
  }else if(timedSpawnTotals.has(run.limit)&&!run.finalBattle)queueStage(dt);
  if(run.wyrms)return;
  if (run.endless) {
    run.wave = Math.floor(run.t / 60);
    recycleDistantEnemies(p);
    refreshChests();
  }
  for (let i=run.chests.length-1;i>=0;i--) {
    const hero=closestHero(run.chests[i]);
    if(distance(hero,run.chests[i])<33){
      const chest=run.chests.splice(i,1)[0];
      if(hero===run.partner)asPartner(()=>openChest(chest));else openChest(chest);
    }
  }
  if (legendActive()) { run.bossIndex=Math.max(run.bossIndex,run.wave); return; }
  const finalBoss = run.op?.boss??timedFinalBoss.get(run.limit);
  if(finalBoss !== undefined && (run.op||stageClock() >= run.limit)){
    if(!run.finalBattle){
      run.waiting=run.summons=0;
      run.enemies=[];
      run.threats=[];
      run.waves=[];
      run.finalBattle=true;
      run.exam=null;
      if(run.ex){run.polarStop=run.limit;spawnEnemy(finalBoss,170);updateHud();return}
      if(run.op&&finalBoss===17){beginFinale();return}
      spawnEnemy(finalBoss,270);
      if(finalBoss!==14)bossCue(run.enemies.at(-1),"enter");
      updateHud();
    }
    return;
  }
  const minute = run.bossIndex + 1;
  const bossTime=run.ex&&minute===9?1080:minute*120;
  if(stageClock()>=bossTime && (run.endless || bossTime<run.limit)){
    const order=balance().order;
    const special=run.endless||run.limit===900;
    let index=run.ex?exList[minute-1]:special&&minute%6===0?18:special&&minute%6===5?19:order[run.bossIndex%order.length];
    if(run.op&&index===run.op.boss)index=index===7?6:7;
    if(!reserveEnemySlots(index===13?2:1))return;
    run.bossIndex++;
    if(run.ex)run.polarStop=bossTime;
    spawnEnemy(index, 270);

    if(!run.intercept)bossCue(run.enemies.at(-1),"enter");
    if(run.wyrms||legendActive())return;
  }
  if(!run.captainSeen && stageClock()>=(run.endless?300:run.limit/2) && reserveEnemySlots(1)){
    run.captainSeen=true;spawnEnemy(21,270);
  }
  const density = crowdProgress(stageClock(), run.endless);
  const limit = crowdLimit(density);
  if(!run.endless)return fillCrowd(limit);
  run.spawn -= dt;
  while(run.spawn<=0){
    run.spawn += spawnInterval(density) / (run.partner?1.08:1) / (1 + .30 * endlessPressure());
    run.waiting=(run.waiting||0)+1;
  }
  fillCrowd(limit);
}

const evadeButton=document.getElementById("evade");
const evadeQueue=new WeakMap();
const touchPlay=matchMedia("(pointer:coarse)");
// Focus helps keyboard play. On touch screens it only draws a stray outline.
function focusFirst(node){if(!touchPlay.matches)node?.focus({preventScroll:true})}
function requestEvade(p,m){
  if(mode!=="playing"||!p||p.hp<=0||p.evadeCD>0||p.bound||p.paralyzed>0||p.frozen>0)return;
  evadeQueue.set(p,{x:m.x,y:m.y,at:performance.now()});
}
function pressEvade(){
  if(ui.research.open)return;
  const m=movement();
  if(coop.watching){
    if(coop.conn?.open)coop.conn.send({...m,evade:true});
  }else requestEvade(run?.player,m);
}
evadeButton.addEventListener("pointerdown",e=>{e.preventDefault();pressEvade()});
evadeButton.addEventListener("click",e=>{if(!e.detail)pressEvade()});
function showEvade(p,active){
  evadeButton.hidden=!active||!p||p.hp<=0;
  if(evadeButton.hidden)return;
  const cd=p.evadeCD||0;
  const text=cd>0?(Math.ceil(cd*10)/10).toFixed(1):gamepad.on?"回避\n"+gamepad.ok:touchPlay.matches?"回避":"回避\nSPACE";
  if(evadeButton.textContent!==text)evadeButton.textContent=text;
  const wait=Math.round(100*Math.min(1,cd/3))+"%";
  if(evadeButton.style.getPropertyValue("--wait")!==wait)evadeButton.style.setProperty("--wait",wait);
  const locked=cd>0||!!p.bound||p.paralyzed>0||p.frozen>0;
  if(evadeButton.disabled!==locked)evadeButton.disabled=locked;
}
function moveHero(p,dt,input){
  if(p.hp<=0)return 0;
  p.hurt -= dt;
  if(run.op)boons.tick(p,dt);
  p.flash = Math.max(0, p.flash - dt);
  p.buff -= dt;
  p.frost -= dt;
  tickVenom(p,dt);
  p.poison -= dt;
  if (p.poison > 0) {
    p.poisonTick -= dt;
    if (p.poisonTick <= 0) {
      statusLoss(p,3,"toxin");
      p.flash = .15;
      p.toxicHit = true;
      p.poisonTick = .85;
    }
  }
  p.bound=Math.max(0,(p.bound||0)-controlTick(dt));
  if(run.wyrms)wyrmStatus(p,dt);
  const locked=p.bound||p.paralyzed>0||p.frozen>0;
  let move=locked?{x:0,y:0}:input;
  p.evadeCD=Math.max(0,(p.evadeCD||0)-dt);
  p.evadeSafe=Math.max(0,(p.evadeSafe||0)-dt);
  if(p.railPush){railMove(p,dt);return 0}
  const tap=evadeQueue.get(p);
  if(tap){
    evadeQueue.delete(p);
    if(!locked&&p.hp>0&&!p.evadeCD&&performance.now()-tap.at<180){
      const len=Math.hypot(tap.x,tap.y);
      const fallback={left:[-1,0],right:[1,0],front:[0,1],back:[0,-1]};
      [p.evadeX,p.evadeY]=len>.05?[tap.x/len,tap.y/len]:fallback[p.face]||[0,1];
      p.evadeLeft=.16;p.evadeSafe=.26+(run.op?.stats.dodge||0);p.evadeCD=heroRecovery();
      if(run.op)boons.dash(p);
    }
  }
  const step=Math.min(dt,p.evadeLeft||0);
  if(step&&!locked)move={x:p.evadeX,y:p.evadeY};
  p.evadeLeft=Math.max(0,(p.evadeLeft||0)-dt);
  const oldX = p.x;
  const oldY = p.y;
  const speed = step?900*step/dt:heroStride(p);
  p.x = fieldBound(p.x + move.x * speed * dt, arena.x);
  p.y = fieldBound(p.y + move.y * speed * dt, arena.y);
  const distanceMoved = Math.hypot(p.x - oldX, p.y - oldY);
  const walking = (move.x !== 0 || move.y !== 0) && distanceMoved > 0;
  p.walkPhase = walking ? (p.walkPhase + distanceMoved * Math.PI / 42) % (2 * Math.PI) : 0;
  if (Math.abs(move.x) > Math.abs(move.y)) {
    p.face = move.x < 0 ? "left" : "right";
  } else if (move.y !== 0) {
    p.face = move.y < 0 ? "back" : "front";
  }
  return distanceMoved;
}
function shootCrystal(p,dt){
  p.shot -= dt;
  if (p.skills[0].attack && p.weapon === "crystal" && p.shot <= 0 && run.enemies.length) {
    const extra = (p.gear.ration.support === 5 ? 7 : p.gear.ration.support)+(run.op&&p.level<=8?1:0);
    const targets = run.enemies.slice().sort(byDistance).slice(0, (p.skills[0].evolved ? 3 : 1) + extra);
    for (const target of targets) {
      const angle = Math.atan2(target.y - p.y, target.x - p.x);
      run.bullets.push({ x: p.x, y: p.y, vx: Math.cos(angle) * 515, vy: Math.sin(angle) * 515,
        struck: p.skills[0].evolved ? new Set() : null, damage: (p.power + 1.4 * combatLevel(p)) * (p.buff > 0 ? 1.5 : 1), life: 1.5 });
    }
    sample("beam",.065,.18,1.3);
    p.shot = attackInterval(p,heroHaste(p));
  }
}
function heroAttacks(p,dt,distanceMoved){
  tickResonance(p,dt);
  tickWorkshop(p, dt, distanceMoved);
  tickBranches(p,dt);
  castSpells(p, dt);
  shootCrystal(p,dt);
  p.pulse -= dt;
  if (p.aura && !resonating(p,2) && p.pulse <= 0) {
    p.pulse = .62;
    cancelSmallShots({},shot=>distance(p,shot)<=auraRadius(p)+shot.radius);
    if (p.skills[1].evolved) run.threats = run.threats.filter(shot => shot.piercing || shot.delay > 0 || distance(p, shot) > 122);
    for (const enemy of run.enemies) {
      if (distance(p, enemy) < auraRadius(p) + enemy.type.size) {
        hitEnemy(enemy, (32 + 24 * p.aura) * rewardPower(p,3.2) * (p.buff > 0 ? 1.5 : 1),"","光の輪");
      }
    }
  }

}
function tickBullets(dt){
  run.bullets = run.bullets.filter(bullet => {
    const x=bullet.x,y=bullet.y;
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.life -= dt;
    if(run.threats.length)cancelAlong(bullet,x,y,bullet.arrow?4:5);
    if (bullet.arrow) {
      for (const e of run.enemies) {
        if (e.hp <= 0) continue;
        const dx=e.x-bullet.x,dy=e.y-bullet.y;
        const reach=e.type.size+4;
        if(Math.abs(dx)>reach+Math.abs(bullet.vx)*dt||Math.abs(dy)>reach+Math.abs(bullet.vy)*dt)continue;
        const back=clamp(-(dx*bullet.vx+dy*bullet.vy)/(680*680),0,dt);
        if ((dx+back*bullet.vx)**2+(dy+back*bullet.vy)**2>reach*reach||bullet.struck.has(e)) continue;
        bullet.struck.add(e);
        hitEnemy(e,bullet.damage,"","bow");
        starImpact(bullet);
      }
      return bullet.life>0;
    }
    const enemy = run.enemies.find(e => e.hp > 0 && squaredGap(e,bullet)<(e.type.size+5)**2 && !bullet.struck?.has(e));
    if (enemy) {
      hitEnemy(enemy, bullet.damage,"","crystal");
      starImpact(bullet);
    }
    if (enemy && bullet.struck) bullet.struck.add(enemy);
    return bullet.life > 0 && (!enemy || bullet.struck);
  });

}
function update(dt) {
  if(run.op?.drill?.demo&&drill.direct(dt))return;
  if(run.ascent)return riseAngel(dt);
  if(run.morph)return advanceMorph(dt);
  if(run.intercept)return advanceInterception(dt);
  if(run.fall)return advanceFall(dt);
  if(run.wyrms?.merge!=null)return mergeWyrms(dt);
  if(run.exam?.question)return tickQuestion(dt);
  const p = run.player;
  if(run.labIntro>0){
    const before=awakeningLength-run.labIntro;
    run.labIntro=run.labIntro<=dt+1e-7?0:run.labIntro-dt;
    awakeningSound(before,awakeningLength-run.labIntro);
    if(!run.labIntro){bossCue(run.enemies[0],"enter");updateHud()}
    return;
  }
  if(run.release)return advanceRelease(dt);
  if(run.finale&&enterRelease(run.enemies.find(e=>e.type.skill==="naito")))return;
  if (run.duelIntro > 0) { run.duelIntro=Math.max(0,run.duelIntro-dt); return; }
  run.t += dt;
  if(run.op){run.op.bag.log.time+=dt;run.op.bag.log.current.time+=dt}
  if(run.ex && !run.rush && run.polarStop==null && run.enemies.some(e=>e.type.boss)){
    run.polarStop=stageClock();
  }
  if(run.ex && run.polarStop!=null && !run.wyrms && !run.exam && !run.guard &&
     !run.enemies.some(e=>e.type.boss)){
    run.polarDelay=run.t-run.polarStop;
    delete run.polarStop;
  }
  run.numbers = run.numbers.filter(n => run.t-n.start < n.life);
  run.noticeTime -= dt;
  ui.notice.hidden = run.noticeTime <= 0;
  const distanceMoved=moveHero(p,dt,movement());
  const q=run.partner;
  let moved=0;
  if(q){
    moved=moveHero(q,dt,performance.now()-coop.received<400?coop.move:{x:0,y:0});

  }
  if(run.guard)resolveFusionGuard();
  if(run.den)rushEx.tick(p,dt);
  if (run.lab) tickLab(dt);
  else {
    spawnWave(leadHero(),dt);
    if(mode!=="playing")return;
    if(run.op){if(!run.op.depth)tickSector(dt)}else timedEvents(dt);
  }

  if(run.morph||run.intercept||run.duelIntro>0||run.labIntro>0)return;
  if(p.hp<=0){
    run.spells=run.spells.filter(spell=>(spell.life-=dt)>0);
    run.effects.length=run.tools.length=run.bullets.length=run.embers.length=0;
    run.dive=null;
  }
  if(q?.hp<=0){
    for(const key of personalKeys)if(Array.isArray(run.kit[key]))run.kit[key].length=0;
    run.kit.dive=null;
  }
  if(p.hp>0)heroAttacks(p,dt,distanceMoved);
  if(q?.hp>0)asPartner(hero=>heroAttacks(hero,dt,moved));
  if(run.guard){
    if(!livingArms().length)resolveFusionGuard();
    else tickFusion(run.guard,leadHero(),dt);
  }
  for (const enemy of run.enemies) {
    const p=leadHero();
    if (enemy.type.skill === "dragon" && Math.abs(p.x - enemy.x) > 8) {
      enemy.facingRight = p.x > enemy.x;
    }
    const target=enemy.type.boss?p:closestHero(enemy);
    const angle = Math.atan2(target.y - enemy.y, target.x - enemy.x);
    if(enemy.cast?.kind==="doom"){
      if(run.ex){tickMasterLeap(enemy,target,dt);continue}
      enemy.cast.age+=dt;
      if(enemy.cast.age>=2.8){masterBurst(enemy,275,42);enemy.detonated=true;enemy.hp=0}
      continue;
    }
    if (enemy.hp <= 0) continue;
    if (enemy.bleedUntil && enemy.bleedTick <= run.t && enemy.bleedTick <= enemy.bleedUntil) {
      enemy.bleedTick += .5;
      const bleed = incomingDamage(enemy, enemy.bleedPower);
      if(run.op)journalHit(enemy,bleed,"出血");
      enemy.hp -= bleed;
      showDamage(enemy, bleed,"bleed");
      for (let i=0;i<3;i++) run.particles.push({x:enemy.x+i*4,y:enemy.y,vx:i*9-9,vy:42+i*14,life:.28,color:"#ff4865"});
      if (enemy.hp <= 0) continue;
    }
    const beforeStatus = enemy.hp;
    if (enemy.burn > 0) {
      enemy.burn -= dt;
      const burn=incomingDamage(enemy, percentBase(enemy) * .03 * dt);
      if(run.op)journalHit(enemy,burn,"炎上");
      enemy.hp -= burn;
    }
    const poison=enemy.poisonUntil>run.t?incomingDamage(enemy,percentBase(enemy)*(run.op&&enemy.type.boss?.06:.1)*dt):0;
    if(poison>0){
      if(run.op)journalHit(enemy,poison,"毒");
      enemy.hp-=poison;
      enemy.poisonTotal=(enemy.poisonTotal||0)+poison;
      enemy.poisonAge=(enemy.poisonAge||0)+dt;
    }
    if(enemy.poisonTotal&&(enemy.poisonAge>=.4||!poison||enemy.hp<=0)){
      showDamage(enemy,enemy.poisonTotal,"poison");
      enemy.poisonTotal=enemy.poisonAge=0;
    }
    if(enemy.type.skill==="naito"&&enterRelease(enemy))return;
    if (beforeStatus - enemy.hp > poison+1e-8) {
      enemy.pendingDamage = (enemy.pendingDamage || 0) + beforeStatus - enemy.hp - poison;
      enemy.damageTime = (enemy.damageTime || 0) + dt;
    }
    if (enemy.pendingDamage && (enemy.damageTime >= .4 || !(enemy.burn>0))) {
      showDamage(enemy, enemy.pendingDamage);
      enemy.pendingDamage = enemy.damageTime = 0;
    }
    if (enemy.hp <= 0) continue;
    if(enemy.railPush){railMove(enemy,dt);continue}
    if (enemy.dummy||enemy.type.skill==="guardArm") continue;
    if(enemy.over&&overlord.tick(enemy,target,dt))continue;
    if(["hydra","tank"].includes(enemy.type.skill)){checkBossPhase(enemy);tickFront(enemy,closestHero(enemy),dt);continue;}
    if(enemy.role!=null){tickWyrm(enemy,target,dt);continue}
    if(enemy.type.skill==="intelli"){tickIntelli(enemy,target,dt);continue}
    if(enemy.type.skill==="naito"){tickNaito(enemy,closestHero(enemy),dt);continue;}
    if(enemy.on){onigiri.tick(enemy,closestHero(enemy),dt);continue}
    if(enemy.type.skill==="garlic"){checkBossPhase(enemy);tickGarlic(enemy,closestHero(enemy),dt);continue}
    if(enemy.group){checkBossPhase(enemy);tickRock(enemy,p,dt);continue;}
    if(enemy.type.skill==="mince"){if(enemy.angel)tickAngel(enemy,p,dt);else tickFusion(enemy,p,dt);continue}
    if(enemy.type.skill==="polar"){tickPolar(enemy,p,dt);continue}
    if(enemy.type.skill==="legend"){
      unmaskLegend(enemy);
      if(enemy.cast)tickLegend(enemy,p,dt);
      else stalkLegend(enemy,p,dt);
      continue;
    }
    else if(enemy.type.boss)checkBossPhase(enemy);
    if(enemy.cast){
      if(enemy.type.skill==="sovereign")tickSovereign(enemy,p,dt);
      else if(enemy.split)tickPart(enemy,p,dt);
      else if(enemy.type.skill==="myth")tickMyth(enemy,p,dt);
      else tickIndica(enemy,p,dt);
      continue;
    }
    if (enemy.type.skill === "claw") {
      tickClaw(enemy,target,angle,dt);
      continue;
    }
    if (enemy.jump) {
      const j = enemy.jump;
      j.age += dt;
      const t = Math.min(1,j.age / 1.08);
      enemy.x = j.x + (j.tx-j.x)*t;
      enemy.y = j.y + (j.ty-j.y)*t;
      enemy.hit -= dt;
      if (t >= 1) {
        enemy.jump = null;
        enemy.fire = 1.4;
        run.waves.push({x:j.tx,y:j.ty,r:0,hit:false,limit:j.fury?295:235});
        if (j.fury) run.waves.push({x:j.tx,y:j.ty,r:0,hit:false,limit:295,delay:.65});
        playTone(90,.22,"triangle");
      }
      continue;
    }
    if(enemy.warden)continue;
    if(enemy.type.boss)tickBossBasic(enemy,p,dt);
    const range = distance(target, enemy);
    let speed = (eventActive(1)&&!enemy.type.boss?1.2:1)*enemy.type.speed * enemy.tuning.speed * (1 + Math.min(.85, run.wave * .055));
    let dx = Math.cos(angle);
    let dy = Math.sin(angle);
    if(enemy.unit!=null){
      marchUnit(enemy,target,dt,angle,range);
      if(enemy.wind>0||(enemy.unit===1&&range<185))speed=0;
    }
    if (enemy.charge > 0) {
      const before = Math.min(enemy.charge, enemy.dashTime ?? .42);
      enemy.charge = Math.max(0, enemy.charge - dt);
      const active = before - Math.min(enemy.charge, enemy.dashTime ?? .42);
      speed = dt > 0 ? (enemy.dashSpeed ?? 370)*active/dt : 0;
      dx = enemy.dx;
      dy = enemy.dy;
    } else if (enemy.type.skill && range < (enemy.type.boss ? 158 : 216)) {
      speed = 0;
    }
    if (enemy.slow > 0 && !enemy.charge) {
      enemy.slow -= dt;
      speed *= .5;
    }
    if (range > enemy.type.size + 9 || enemy.charge > 0) {
      enemy.x = fieldBound(enemy.x + dx * speed * dt, arena.x);
      enemy.y = fieldBound(enemy.y + dy * speed * dt, arena.y);
    }
    enemy.hit -= dt;
    if (!enemy.charge) enemy.fire -= dt * enemy.tuning.tempo * (1 + Math.min(.75, run.wave * .045)) * (giantFury(enemy) ? 1.28 : 1);
    if (!enemy.charge && enemy.type.skill && enemy.fire <= 0 && range < 500) {
      if(enemy.type.skill==="captain"&&!run.rush)enemy.rally=true;
      else fireEnemy(enemy, angle);
    }
    const victim=closestHero(enemy);
    if (distance(victim, enemy) < enemy.type.size + 12) hurt((enemy.type.boss ? 18 : 10) * enemy.tuning.damage,undefined,victim,enemy.type.boss);
  }

  bossArts.tick(dt);
  if(run.ex)overlord.field(dt);
  const captain=run.enemies.find(e=>e.rally&&e.hp>0);
  if(captain){captain.rally=false;callMembers(captain)}
  if(run.wyrms)tickWyrmField(dt);
  // Sweep along X to skip pairs that cannot overlap.
  const bodies=run.enemies.slice().sort((a,b)=>a.x-b.x);
  let largest=0;
  for(const body of bodies)largest=Math.max(largest,body.type.size);
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j];
      if(b.x-a.x>(a.type.size+largest)*.8+5)break;
      if (a.claw || b.claw || a.jump || b.jump || a.charge > 0 || b.charge > 0) continue;
      if(a.action || b.action || a.cast || b.cast || a.group || b.group || a.type.skill==="legend" || b.type.skill==="legend") continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const spacing = (a.type.size + b.type.size) * .8;
      const squared = dx * dx + dy * dy;
      if (squared >= spacing * spacing) continue;
      const gap = Math.sqrt(squared);
      const shift = Math.min(65 * dt, (spacing - gap) * .5);
      const x = gap ? dx / gap * shift : shift;
      const y = gap ? dy / gap * shift : 0;
      a.x = fieldBound(a.x - x, arena.x);
      a.y = fieldBound(a.y - y, arena.y);
      b.x = fieldBound(b.x + x, arena.x);
      b.y = fieldBound(b.y + y, arena.y);
    }
  }

  if(p.hp>0)tickBullets(dt);
  if(q?.hp>0)asPartner(()=>tickBullets(dt));
  run.waves = run.waves.filter(wave => {
    if (wave.delay > 0) { wave.delay -= dt; return true; }
    wave.r += dt*245;
    const victim=[p,q].find(h=>h?.hp>0 && Math.abs(distance(h,wave)-wave.r)<18);
    if (!wave.hit && victim) {
      hurt(17,undefined,victim,true);
      wave.hit = true;
    }
    return wave.r < (wave.limit || 235);
  });

  tickOre(leadHero(),dt);
  run.threats = run.threats.filter(shot => {
    if(shot.life<=0)return false;
    if (shot.delay > 0) { shot.delay -= dt; return true; }
    if(shot.homing && shot.life>2.35){
      const aim=wyrmAim(shot,closestHero(shot));
      const angle=Math.atan2(shot.vy,shot.vx);
      const turn=Math.atan2(Math.sin(aim-angle),Math.cos(aim-angle));
      const next=angle+clamp(turn,-2.3*dt,2.3*dt);
      shot.vx=260*Math.cos(next);
      shot.vy=260*Math.sin(next);
    }
    if(shot.hatch && (shot.life<2.87 || distance(shot,closestHero(shot))<48)){
      if(run.enemies.some(e=>e.type.skill==="trinity") && reserveEnemySlots(1)){
        spawnEnemy(0,100);
        const head=run.enemies.at(-1);
        Object.assign(head,{x:shot.x,y:shot.y,face:shot.face,hp:head.hp*30,maxHp:head.hp*30,
          type:{...head.type,name:"巨像の頭",size:18,speed:125}});
      }
      return false;
    }
    if(shot.kind==="district")steerDistrict(shot,dt);
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    if (shot.kind === "antler") bounceAntler(shot, leadHero(), dt);
    shot.life -= dt;
    const p=closestHero(shot);
    if(shot.kind==="ore"){
      if(shot.life>0 && distance(p,shot)>26)return true;
      burstOre(shot,p);return false;
    }
    if (distance(p, shot) >= 11 + shot.radius) return shot.life > 0;
    if (hurt(shot.damage,shot.duel,p,!["orb","poison","water","piercer"].includes(shot.kind))) {
      if (shot.kind === "poison") {
        p.poison = 3.5;
        p.poisonTick = .5;
      }
      if (shot.kind === "frost") p.frost = 1.9 * (1 - .12*p.gear.cold.support);
    }
    return false;
  });
  if (!q && p.hp <= 0 && Math.random() < .1 * p.gear.bell.support) {
    p.hp = p.maxHp * .1;
    p.hurt = 2;
    announce("守りの聖像で復活");
  }
  if (run.lab && p.hp <= 0 || run.op?.drill?.god) p.hp = p.maxHp;
  if(q)checkRescue(dt);
  if (p.hp <= 0 && !(q?.hp>0)) {
    requestContinue();
    return;
  }

  if (run.lab?.type==="dummy") run.enemies[0].hp=run.enemies[0].maxHp;
  for(const e of run.enemies)if(e.type.skill==="legend")unmaskLegend(e);
  for(const e of run.enemies.filter(e=>e.pendingSplit && e.hp>0)){
    if(reserveEnemySlots(3)){
      delete e.pendingSplit;
      splitMaster(e);
    }
  }
  settleMasters();
  if(run.exam){
    const examBoss=run.enemies.find(e=>e.type.skill==="intelli");
    if(!examBoss)run.exam=null;
    else if(examBoss.hp<=0){beginQuestion(examBoss);return}
  }
  if(run.wyrms)resolveWyrms();
  const defeated=run.enemies.find(e=>e.type.skill==="mince"&&!e.angel&&e.hp<=0);
  if(defeated)return ascend(defeated);
  releaseGems();
  if(run.fall)return;
  if(!run.wyrms && !run.lab && !run.finalBattle && !legendActive() && (run.waiting || run.summons)){
    fillCrowd(crowdLimit(crowdProgress(stageClock(),run.endless)));
  }
  let keptGems=0;
  const magnetActive=run.t<run.magnetUntil||eventActive(2);
  for(const gem of run.gems){
    const collector=closestHero(gem);
    const p=collector;
    const gap2=squaredGap(collector,gem);
    if (gap2 < (gem.gift ? 961 : 256)) {
      if(gem.gift)sample("loot",.2);else sample("gem",.042,.22,1.42);
      const xp=gem.value*(1+.05*p.gear.pen.support+(run.op?.stats.xp||0));
      run.player.xp+=xp;
      if(q)q.xp+=xp;
      if (gem.gift) {
        p.hp = p.maxHp;
        p.poison = p.frost = 0;
        p.buff = 16;
        announce("ギフト獲得 · 全回復 ／ 与ダメージ1.5倍", 3);
        playTone(630, .26);
      }
      continue;
    }
    if (!gem.gift && magnetActive) gem.magnetized = true;
    if (gap2 < (p.magnet+(run.op?.stats.magnet||0))**2 || gem.pulling || gem.magnetized) {
      const gap=Math.sqrt(gap2);
      gem.pulling = true;
      const step = Math.min(gap, dt * (gem.magnetized ? Math.max(650,gap*3) : 345));
      gem.x += (collector.x - gem.x) / gap * step;
      gem.y += (collector.y - gem.y) / gap * step;
    }
    run.gems[keptGems++]=gem;
  }
  run.gems.length=keptGems;
  run.particles = run.particles.filter(spark => {
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.life -= dt;
    return spark.life > 0;
  });
  if(run.op){
    if(run.finalBattle&&!run.wyrms&&!run.guard&&!run.exam&&!run.enemies.some(e=>e.hp>0&&e.type.boss))finish(true);
    else nextUpgrade();
    updateHud();return;
  }
  if(run.lab?.profile){updateHud();return}
  if(run.rush){rushReward();updateHud();return}
  if(run.difficulty==="hard" && run.limit===900 && run.finalBattle && !run.finale && !run.enemies.some(e=>e.type.boss && e.hp>0))beginFinale();
  if (!run.endless && stageClock() >= run.limit && (!timedFinalBoss.has(run.limit) || (run.finalBattle && !run.enemies.some(e=>e.type.boss && e.hp>0)))) finish(true);
  else nextUpgrade();
  updateHud();
}

function hudValue(node, key, value) {
  if (node[key] !== value) node[key] = value;
}

function renderStats(p,kills,magnet,dogs,evolved,shiba=false){
  hudValue(ui.hp, "max", p.maxHp);
  hudValue(ui.hp, "value", p.hp);
  const low=String(p.hp>0&&p.hp<=p.maxHp*.3);
  if(ui.hud.dataset.low!==low)ui.hud.dataset.low=low;
  hudValue(ui["hp-label"], "textContent", Math.ceil(p.hp) + " / " + p.maxHp);
  hudValue(ui.xp, "max", p.goal);
  hudValue(ui.xp, "value", p.xp);
  hudValue(ui["xp-label"], "textContent", Math.floor(p.xp) + " / " + p.goal);
  hudValue(ui.level, "textContent", "Lv. " + p.level);
  hudValue(ui["pet-status"], "hidden", !dogs.length);
  if (dogs.length) {
    const name = shiba ? "赤星柴犬" : evolved ? "電撃猟犬" : "巡回犬";
    hudValue(ui["pet-name"], "textContent", name+" ×"+dogs.length);
    hudValue(ui["pet-hp"], "value", dogs.reduce((n,d)=>n+d.hp,0)/dogs.length);
    hudValue(ui["pet-life"], "textContent", dogs.map(d=>d.hp>0 ? Math.ceil(d.hp) : "↻"+Math.ceil(d.revive)+"秒").join(" / "));
  }
  hudValue(ui.kills, "textContent", String(kills));
  hudValue(ui["status-magnet"], "hidden", !magnet);
  if (magnet) hudValue(ui["status-magnet"], "textContent", "磁石 " + magnet + "秒");
  const recovery=marchRecovery(p);
  hudValue(ui["status-recovery"],"hidden",recovery===1);
  if(recovery<1)hudValue(ui["recovery-time"],"textContent","−"+Math.round(100*(1-recovery))+"% "+Math.ceil(p.suppressedUntil-run.t)+"秒");
  const gifts=boons.hud(p);
  hudValue(ui.effects, "hidden", !(gifts || recovery<1 || magnet || p.venom || p.poison > 0 || p.frost > 0 || p.buff > 0));
  for (const key of ["poison","frost","buff"]) {
    const badge = ui["status-" + key];
    const venom=key==="poison" && p.venom;
    hudValue(badge, "hidden", !venom && p[key] <= 0);
    if (!badge.hidden) {
      if(key==="poison")hudValue(ui["poison-label"],"textContent",venom?"猛毒 ":"毒 ");
      const seconds = venom?"討伐まで":Math.ceil(p[key]) + "秒";
      if (ui[key+"-time"].textContent !== seconds) ui[key+"-time"].textContent = seconds;
    }
  }
}

let hudNews={};
function updateHud() {
  const p = run.player;
  ui.allyLife.hidden=!run.partner;
  if(run.partner)hudValue(ui.allyLife,"textContent",heroName(run.partner)+"  HP "+Math.ceil(run.partner.hp)+" / "+run.partner.maxHp);
  if(run.op){
    const task=starStatus(run.op),key=run.op.i+"/"+run.op.leg+"/"+task;
    hudValue(ui["star-task"],"textContent",task);
    // Show place and star task for a moment whenever they change.
    if(hudNews.run!==run||hudNews.key!==key)hudNews={run,key,until:run.t+6};
    const fresh=String(run.t<hudNews.until);
    if(ui.hud.dataset.fresh!==fresh)ui.hud.dataset.fresh=fresh;
  }
  const [order,done]=run.op?marchOrder(run.op):["",run.endless||run.rush||run.lab?0:stageClock()/run.limit];
  hudValue(ui.objective,"textContent",order);
  hudValue(ui.objective,"hidden",!order);
  hudValue(ui.advance,"hidden",!done&&!run.op);
  hudValue(ui.advance,"value",Math.min(1,done));
  const gauge=Math.min(1,done||0).toFixed(2);
  if(ui.hud.style.getPropertyValue("--done")!==gauge)ui.hud.style.setProperty("--done",gauge);
  hudValue(ui.clock, "textContent", run.op?marchGoal(run.op):run.rush?(run.round+1)+"/"+rushOrder().length:run.endless ? clock(Math.floor(run.t)) : clock(Math.max(0,run.limit-stageClock())));
  hudValue(ui["clock-label"], "textContent", run.op?.final?"第17面　"+paddy.place(run.op):run.op?"第"+(run.op.i+1)+"面　区間 "+(run.op.leg+1)+"/3　残機 "+run.op.lives:run.polarStop!=null&&!run.rush?"時間停止":run.rush?modeLabel(run.limit):run.lab ? "デバッグ" : run.finalBattle ? "最終決戦" : run.endless ? "経過時間" : "残り時間");
  renderStats(p,run.kills,Math.max(0,Math.ceil(run.magnetUntil-run.t)),p.gear.dog.attack?patrol(p):[],p.gear.dog.evolved,resonating(p,5));
  const depth=underground()?.depth;
  const warden=depth?.kind===4&&depth.boss?.hp>0?depth.boss:null;
  hudValue(ui["crypt-status"],"hidden",!warden);
  const boss = warden||run.enemies.findLast(e => e.type.boss||run.rush);
  hudValue(ui["boss-hud"], "hidden", !boss || !!run.ascent || !!run.morph || !!run.intercept || !!run.fall || run.labIntro>0 || mode !== "playing");
  if (boss) {
    if(warden)return crypt.hud(depth);
    if(run.guard||boss.type.skill==="mince"){
      const core=run.guard||boss;
      const arms=run.guard?livingArms():[];
      const extra=run.guard?arms.reduce((sum,w)=>sum+Math.max(0,w.hp),0):0;
      hudValue(ui["boss-name"],"textContent",core.type.name+(core.angel?"【第二形態】":run.guard?"【第一形態・残り"+arms.length+"本】":core.overdrive?"【臨界暴走】":core.enraged?"【武装分離・激昂】":"【武装分離】")+" 再生阻害");
      hudValue(ui["boss-hp"],"max",core.total||core.maxHp);
      hudValue(ui["boss-hp"],"value",core.hp+extra);return;
    }
    if(boss.role!=null&&boss.role<3){
      const living=run.enemies.filter(e=>e.role!=null);
      hudValue(ui["boss-name"],"textContent",living.map(e=>e.type.name+(e.enraged?"★":"")).join("・"));
      hudValue(ui["boss-hp"],"max",run.wyrms.total);
      hudValue(ui["boss-hp"],"value",living.reduce((n,e)=>n+Math.max(0,e.hp),0));return;
    }
    hudValue(ui["boss-name"], "textContent", boss.type.skill==="naito"&&boss.enraged?naitoPhase:boss.type.name + (boss.type.skill==="legend" ? (boss.enraged?"【覚醒】":"【仮面】")+" 【再生阻害】" : ["naito","onigiri"].includes(boss.type.skill) ? "【再生阻害】" : boss.enraged || giantFury(boss) ? "【激昂】" : ""));
    hudValue(ui["boss-hp"], "max", boss.group?.max || boss.split?.max || boss.maxHp);
    hudValue(ui["boss-hp"], "value", boss.group ? run.enemies.reduce((n,e)=>n+(e.group===boss.group?e.hp:0),0) : boss.split ? run.enemies.reduce((n,e)=>n+(e.split===boss.split?e.hp:0),0) : boss.hp);
  }
}

function button(label, className, action) {
  const control = document.createElement("button");
  control.type = "button";
  control.className = className;
  control.textContent = label;
  control.addEventListener("click", action);
  return control;
}

function modal(next, tag, title, copy) {
  setMode(next);
  ui["modal-tag"].textContent = tag.replace(/^★\s*(?!\d)/,"");
  ui["modal-title"].textContent = title;
  ui["modal-copy"].textContent = copy;
  ui["modal-note"].hidden = true;
  ui.modal.dataset.kind = next;
  ui.modal.scrollTop = ui.overlay.scrollTop = 0;
  ui.choices.hidden = next !== "upgrade";
  ui.choices.replaceChildren();
  ui.actions.replaceChildren();
}

function randomTeamUpgrade(p){
  p.xp-=p.goal;
  p.goal=xpGoal(++p.level);
  const pool=skillOptions(p);
  const pick=pool[Math.floor(Math.random()*pool.length)];
  applySkill(p,pick||{recovery:true});
  if(!pick)return "応急手当";
  const pair=skillPair(pick.index,p);
  return pick.evolves?"★"+pair.evolution:pair[pick.kind]+" Lv."+p.skills[pick.index][pick.kind];
}
function nextUpgrade(){
  const a=run.player,b=run.partner;
  if(b){
    const gains=[];
    if(a.hp>0 && a.xp>=a.goal){
      gains.push("1P "+randomTeamUpgrade(a));
      updateSkillBar();
    }
    if(b.hp>0 && b.xp>=b.goal)gains.push("2P "+asPartner(randomTeamUpgrade));
    if(gains.length){
      if(!sample("level",.17,.32))playTone(790,.23);
      announce(gains.join(" ／ "),2.4);
    }
    return;
  }
  if(a.hp>0 && a.xp>=a.goal)offerUpgrade();
  else if(mode==="upgrade")setMode("playing");
}
function offerUpgrade() {
  const p = run.player;
  p.xp -= p.goal;
  p.level++;
  p.goal = xpGoal(p.level);
  if(!sample("level",.17,.32))playTone(790,.23);
  modal("upgrade", "レベル " + p.level, "強化を選ぶ", p.level<6?"攻撃と補助の組をどちらも5まで育てると進化":"");
  const pool = skillOptions(p);
  run.offer = [];
  const priority = pool.find(option => option.evolves) || pool.find(option => option.index === p.lastPair &&
    option.kind === (p.skills[p.lastPair].attack > p.skills[p.lastPair].support ? "support" : "attack"));
  if (priority) run.offer.push(...pool.splice(pool.indexOf(priority), 1));
  const newAttacks = pool.filter(o => o.kind === "attack" && !p.skills[o.index].attack);
  if (newAttacks.length) {
    const arms=newAttacks.filter(o=>o.index>=extraStart);
    const picks=arms.length&&p.level%2===0?arms:newAttacks;
    const pick=picks[Math.floor(Math.random()*picks.length)];
    run.offer.push(...pool.splice(pool.indexOf(pick), 1));
  }
  while (pool.length && run.offer.length < 3) {
    run.offer.push(...pool.splice(Math.floor(Math.random() * pool.length), 1));
  }
  if (!run.offer.length) run.offer.push({ recovery: true, name: "応急手当", desc: "HPを35回復", link: "全スキル進化済み" });
  run.offer.forEach((upgrade, i) => {
    const control = button("", "choice", () => chooseUpgrade(i));
    const number = document.createElement("span");
    number.className = "choice-number";
    number.textContent = i + 1;
    const text = document.createElement("span");
    const name = document.createElement("strong");
    const desc = document.createElement("small");
    text.className = "choice-body";
    name.textContent = upgrade.name;
    if(!upgrade.recovery){
      const level=p.skills[upgrade.index][upgrade.kind],pair=skillPair(upgrade.index,p);
      const tag=document.createElement("span");
      tag.className="choice-tag";
      tag.textContent=(upgrade.kind==="attack"?"攻撃":"補助")+(upgrade.evolves?"　進化":level?"":"　新規");
      control.dataset.kind=upgrade.evolves?"evolution":upgrade.kind;
      name.textContent=pair[upgrade.kind];
      text.append(tag,name,levelPips(level,level+1));
    }else text.append(name);
    desc.textContent = upgrade.desc;
    const link = document.createElement("small");
    link.className = "skill-link";
    link.textContent = upgrade.link + resonanceHint(upgrade.index,p,upgrade.evolves);
    text.append(desc, link);
    control.append(number);
    if (!upgrade.recovery) {
      control.classList.add("has-icon");
      control.append(skillIcon(upgrade.index, upgrade.evolves ? "evolution" : upgrade.kind));
    }
    control.append(text);
    ui.choices.append(control);
  });
  focusFirst(ui.choices.firstElementChild);
}
// Five marks: earned levels are solid, the one on offer is highlighted.
function levelPips(level,next=level){
  const row=document.createElement("span");
  row.className="pips";
  row.setAttribute("role","img");
  row.setAttribute("aria-label",next>level?"Lv."+level+"から"+next+"へ":"Lv."+level);
  for(let i=1;i<=5;i++){
    const pip=document.createElement("i");
    pip.className=i<=level?"on":i<=next?"next":"";
    row.append(pip);
  }
  return row;
}

function chooseUpgrade(index) {
  if(mode!=="upgrade" || !run.offer[index])return;
  if(run.rushEx)return rushEx.choose(run.offer[index]);
  if(run.rush){rushSkill(run.offer[index].index);run.round++;setMode("playing");rushSpawn();updateHud();return}
  applySkill(run.player,run.offer[index]);
  updateSkillBar();
  nextUpgrade();
  updateHud();
}

const saveSlots=[180,300,420,900,1200,-1,rushEx.limit,0];
const slotFor=limit=>limit===0?"endless-v1":"timed-"+limit+"-v1";
const canSuspend=()=>run && !run.op && !run.lab && !run.partner && saveSlots.includes(run.endless?0:run.limit);
let savingRun = false;

async function showSavedRun() {
  const list=ui["continue-run"];
  list.replaceChildren();
  try {
    const saves=await Promise.all(saveSlots.map(limit=>entryStorage("readonly",store=>store.get(slotFor(limit)))));
    if(mode!=="intro")return;
    saveSlots.forEach((limit,index)=>{
      const saved=saves[index];
      if(limit===rushEx.limit?!rushEx.open:!protocolOpen&&(limit===1200||limit===-1))return;
      if(saved)list.append(button("続きから "+(limit===180?"3分モード":limit?modeLabel(limit):"エンドレス")+" "+clock(Math.floor(stageClock(saved))), "primary",()=>continueRun(limit)));
    });
  } catch {
    announceSave("このブラウザでは中断データを読み込めません。");
  }
}

async function suspendRun(event, stay=false) {
  if (mode !== "pause" || !canSuspend() || savingRun) return;
  savingRun = true;
  const control = event.currentTarget;
  const saveSlot=slotFor(run.endless?0:run.limit);
  control.disabled = true;
  try {
    const previous = await entryStorage("readonly", store => store.get(saveSlot));
    if (previous && previous.saveId !== run.saveId &&
        !await gamepad.ask("前の保存データ（" + clock(Math.floor(stageClock(previous))) + "）を上書きしますか？")) return;
    // IndexedDB preserves enemy references, hit sets and shared skill objects.
    // Exclude transient canvas labels and rebuild visible districts on resume.
    // Functions cannot be cloned. pauseGame installs a fresh inventory callback.
    if(run.rushEx)rushEx.calm();
    const snapshot = {...run, saveId:crypto.randomUUID(), checkpoint:stay, numbers:[], chests:[], district:null, offer:[], refreshPauseInventory:undefined};
    await entryStorage("readwrite", store => store.put(snapshot, saveSlot));
    run.saveId=snapshot.saveId;
    run.checkpoint=stay;
    if(stay){control.textContent="保存済み "+clock(Math.floor(stageClock()));return}
    intro();
    announceSave("中断しました。同じブラウザで「続きから」を選べます。");
  } catch (error) {
    console.error("Save failed",error);
    ui["modal-note"].textContent = "保存できませんでした。ブラウザの空き容量や保存設定をご確認ください。";
    ui["modal-note"].hidden = false;
  } finally {
    control.disabled = false;
    savingRun = false;
  }
}

function announceSave(message) {
  ui["save-message"].textContent = message;
  ui["save-message"].hidden = false;
}

// Whole health of the science club's last boss in this mode. A save from an older version is brought to it.
const minceTotal=()=>Math.round(enemyTypes[23].hp*(run.ex?1.5*.85:1)*(run.rushEx?rushEx.health(23):1));
async function continueRun(limit) {
  const saveSlot=slotFor(limit);
  if (mode !== "intro") return;
  const control = ui["continue-run"];
  control.disabled = true;
  try {
    const saved = await entryStorage("readonly", store => store.get(saveSlot));
    if (mode !== "intro") return;
    if (!saved || (saved.endless?0:saved.limit)!==limit || !(saved.opened instanceof Set) || ![19,21,skillPairs.length+7,skillPairs.length].includes(saved.player.skills.length)) {
      announceSave("再開できる中断データがありません。");
      return;
    }
    run = saved;
    run.player.orders=validOrders(run.player.orders);
    if(!run.ex&&!run.rushEx&&run.player.skills.length>skillPairs.length)run.player.skills.length=skillPairs.length;
    if(run.player.lastPair>=run.player.skills.length)run.player.lastPair=0;
    chooseTier(saved.difficulty||"normal");
    if(!saved.difficulty)run.bossIndex=Math.floor(run.t/120);
    run.difficulty=difficulty;
    // Preserve earned evolutions and grant the missing stat increments from the old 3/2 caps.
    run.player.skills.slice(0,4).forEach((s,index)=>{
      if(s.evolved)for(const kind of ["attack","support"]){
        while(s[kind]<5)applySkill(run.player,{index,kind});
      }
    });
    run.player.goal=xpGoal(run.player.level);
    run.player.weapon ??= run.player.sword ? "sword" : "crystal";
    while (run.player.skills.length < skillPairs.length) {
      const entry = {attack:0,support:0,evolved:false};
      if(run.player.skills.length<extraStart)run.player.gear[skillPairs[run.player.skills.length].id] = entry;
      run.player.skills.push(entry);
    }
    for (const e of run.enemies) {
      if (e.type.boss && !e.angel && !e.split && e.role==null && !(run.ex&&(e.type.skill==="naito"||e.type.sprite?.endsWith("Ex")))) e.type = enemyTypes.find(type => type.skill === e.type.skill) || e.type;
    }
    const core=run.guard||run.enemies.find(e=>e.type.skill==="mince");
    if(core&&!core.angel&&core.total&&core.total!==minceTotal()){
      const total=minceTotal(),shield=Math.round(total*2/7);
      core.total=total;
      core.hp*= (total-shield)/core.maxHp;
      core.maxHp=total-shield;
      if(run.guard)for(const arm of run.enemies){
        const hp=Math.floor(shield/6)+(arm.slot<shield%6?1:0);
        arm.hp*=hp/arm.maxHp;arm.maxHp=hp;
      }
    }
    if(!run.rush)refreshChests();
    if(run.rushEx)rushEx.resume();
    updateSkillBar();
    run.noticeTime = 0;
    setMode("playing");
    updateHud();
    pauseGame();
  } catch {
    run = undefined;
    setMode("intro");
    announceSave("中断データの読み込みに失敗しました。");
  } finally {
    control.disabled = false;
  }
}

async function clearFinishedRun(id, limit) {
  const saveSlot=slotFor(limit);
  if (!id) return;
  try {
    await entryStorage("readwrite", store => {
      const request = store.get(saveSlot);
      request.onsuccess = () => {
        if (request.result?.saveId === id && !request.result.checkpoint) store.delete(saveSlot);
      };
      return request;
    });
  } catch { entryStatus("終了した中断データを削除できませんでした。"); }
}

const effectsKey="ussr-show-effects";
let showEffects=true;
try{showEffects=localStorage.getItem(effectsKey)!=="off"}catch{}
function effectsSwitch(){
  const control=button("","tool",()=>{
    showEffects=!showEffects;
    try{localStorage.setItem(effectsKey,showEffects?"on":"off")}catch{}
    refresh();
    if(control!==labEffects)labEffects.textContent=control.textContent;
    ui.game.classList.toggle("calm",!showEffects);
    labEffects.setAttribute("aria-pressed",String(showEffects));
  });
  function refresh(){
    control.textContent="派手な演出　"+(showEffects?"ON":"OFF");
    control.setAttribute("aria-pressed",String(showEffects));
  }
  refresh();
  return control;
}
// Optional overlays. Hiding the stick leaves drag steering untouched.
const viewSwitches=[["スティック","ussr-stick","show-stick",true],["スキル表示","ussr-skill-icons","show-skills",true],["くわしい表示","ussr-full-hud","full-hud",false],
  ["体力欄をたたむ","ussr-fold-player","fold-player",false],["目標・時間をたたむ","ussr-fold-clock","fold-clock",false],["ボス欄をたたむ","ussr-fold-boss","fold-boss",false]].map(([label,key,look,initial])=>{
  let on=initial;
  try{on=(localStorage.getItem(key)??(initial?"on":"off"))==="on"}catch{}
  const control=button("","tool",()=>{on=!on;writeFlag(key,on);refresh()});
  function refresh(){
    control.textContent=label+" "+(on?"ON":"OFF");control.setAttribute("aria-pressed",String(on));
    ui.game.classList.toggle(look,on);
    // The same switch sits on the battle plate itself.
    const tab=ui.hud.querySelector('[data-fold="'+look.slice(5)+'"]');
    if(!tab)return;
    tab.setAttribute("aria-expanded",String(!on));tab.setAttribute("aria-label",label);
    hideSkillTip();
  }
  const tab=ui.hud.querySelector('[data-fold="'+look.slice(5)+'"]');
  // Give the keyboard straight back: Space must stay the evade key.
  tab?.addEventListener("click",()=>{control.click();tab.blur()});
  refresh();return control;
});
// Size of the battle display. Windows and messages stop at 75% so they stay readable.
const uiSizes=[50,75,100];
let uiSize=100;
function setUiSize(size){
  uiSize=uiSizes.includes(size)?size:100;
  ui.game.dataset.size=uiSize;
  try{localStorage.setItem("ussr-ui-size",uiSize)}catch{}
  hideSkillTip();
}
try{setUiSize(Number(localStorage.getItem("ussr-ui-size")??100))}catch{setUiSize(100)}
function sizeSwitch(){
  const row=document.createElement("div"),title=document.createElement("span");
  row.className="size-row";row.setAttribute("role","group");row.setAttribute("aria-label","UIサイズ");
  title.textContent="UIサイズ";row.append(title);
  const show=()=>[...row.querySelectorAll("button")].forEach((b,i)=>b.setAttribute("aria-pressed",String(uiSizes[i]===uiSize)));
  for(const size of uiSizes)row.append(button(size+"%","tool",()=>{setUiSize(size);show()}));
  show();return row;
}
const labEffects=effectsSwitch();
ui["lab-tools"].append(labEffects);
function pauseInventory(){
  return "\n国家方針　"+doctrines[run.player.orders?.policy||0].join(" ／ ")+"\n" + run.player.skills.map((_, i) => {
    const pair = skillPair(i);
    const skill = run.player.skills[i];
    if (!skill.attack && !skill.support) return "";
    const fusion=resonances.find((r,k)=>r.ids.includes(i)&&resonating(run.player,k));
    if(fusion)return fusion.ids[0]===i?"◆ "+fusion.name+"　"+fusion.desc+"（"+fusion.cd+"秒ごと）":"";
    if(run.op&&i===0&&!skill.evolved)return pair.attack+" Lv."+skill.attack+" ／ "+pair.support+" Lv."+skill.support+"　鍛造先 "+blueprints[run.player.weapon][0];
    return skill.evolved ? "★ " + pair.evolution + "　" + pair.effect :
      pair.attack + " " + skill.attack + "/5 ＋ " + pair.support + " " + skill.support + "/5 → " + pair.evolution;
  }).filter(Boolean).join("\n");
}
function pauseGame() {
  if(dispatch.active||saga.active)return;
  if (ui.orders.open||ui.institute.open||journalOpen()||ui.lab.open||ui.research.open||ui.kit.open) return;
  if (run?.lab && mode==="playing") return openLab();
  if (run?.op?.drill?.demo) return void setTimeout(reel.back);
  if (savingRun) return;
  if (mode === "pause") {
    setMode("playing");
    return;
  }
  if (mode !== "playing") return;
  modal("pause", run.op?run.op.name:"作戦中", "一時停止", "");
  const status=document.createElement("dl"),kit=document.createElement("section");
  status.className="pause-status";kit.className="pause-kit";
  for(const [name,value,wide] of pauseStatus()){
    const cell=document.createElement("div"),dt=document.createElement("dt"),dd=document.createElement("dd");
    dt.textContent=name;dd.textContent=value;cell.className=wide?"wide":"";
    cell.append(dt,dd);status.append(cell);
  }
  ui["modal-copy"].append(status,kit);
  let guide=false;
  run.refreshPauseInventory=()=>{guide?showResonances(kit):showInventory(kit)};
  run.refreshPauseInventory();
  ui.actions.append(button("再開する", "primary", pauseGame));
  if(run.op)ui.actions.append(button("遠征手帳","journal-entry",openJournal),button("装備庫・研究","journal-entry",openKit));
  if(run.op?.drill)ui.actions.append(...drill.actions(run.op));
  else if(run.op?.trial)cryptButtons(run.op.trial);
  ui.actions.append(button("特殊共鳴",canSuspend()?"tool":"tool wide",event=>{
    guide=!guide;
    run.refreshPauseInventory();
    event.currentTarget.textContent=guide?"スキル一覧":"特殊共鳴";
    kit.scrollIntoView({block:"nearest",behavior:"smooth"});
  }));
  if (canSuspend()){
    ui.actions.append(button("セーブ", "tool", event=>suspendRun(event,true)));
    ui.actions.append(button("保存して中断", "tool", event=>suspendRun(event,false)));
  }
  ui.actions.append(button("設定","tool wide",openSettings));
  if (run.partner) ui.actions.append(button("協力を終了", "tool quit", ()=>closeCoop()));
  else ui.actions.append(button("終了", "tool quit", async()=>{
    if(savingRun || !await gamepad.ask("このプレイを終了してホームへ戻りますか？"))return;
    savingRun=true;
    try{await clearFinishedRun(run.saveId,run.endless?0:run.limit);intro()}finally{savingRun=false}
  }));
  focusFirst(ui.actions.firstElementChild);
}
function volumeSlider(id,name,source){
  const row=document.createElement("label"),title=document.createElement("span"),range=document.createElement("input"),out=document.createElement("output");
  row.className="volume";title.textContent=name;
  Object.assign(range,{type:"range",min:0,max:200,step:10,value:volumes[id]});
  range.setAttribute("aria-label",name);
  const show=()=>{
    out.textContent=range.value+"%";range.setAttribute("aria-valuetext",range.value+"%");
    range.style.setProperty("--fill",range.value/2+"%");
  };
  range.oninput=()=>{
    setVolume(id,+range.value);show();
    // Moving the slider means the player wants to hear it.
    if(+range.value&&source?.getAttribute("aria-pressed")==="false")source.click();
    if(id==="vc"&&+range.value)siegeVoice.listen(true);
  };
  if(id==="fx")range.onchange=()=>sample("crit",.2,.05);
  // The same volume may have been changed in another window.
  row.refresh=()=>{if(+range.value!==volumes[id]){range.value=volumes[id];show()}};
  show();row.append(title,range,out);
  return row;
}
// Every sound and display switch, for the settings window and the notebook.
function settingSwitches(){
  const controls=document.createElement("div");controls.className="j-controls";
  controls.append(volumeSlider("bgm","BGMの音量",ui.bgm),volumeSlider("fx","効果音の音量",ui.sound),volumeSlider("vc","味方の声（VC）"),sizeSwitch());
  for(const source of [ui.bgm,ui.sound,labEffects,...viewSwitches]){
    const copy=mirrorSwitch(source);copy.classList.add("switch");controls.append(copy);
  }
  controls.append(...gamepad.setting());
  return controls;
}
function openSettings(){
  const note=document.createElement("p");
  note.textContent="UIサイズは、戦闘中の表示と、強化の選択・一時停止の画面に効きます（文字が読めるよう、選択画面とお知らせは75%まで）。戦闘中の欄は、▲を押してもたためます。\n音量は100%が標準です。BGMは、戦闘中に一時停止して開くと、聞きながら調整できます。「くわしい表示」をONにすると、戦闘中に経験値の数字、ペットの体力、連続撃破、すべてのダメージ数字なども出ます。";
  ui["order-title"].textContent="設定";ui.orders.className="settings";
  ui["order-content"].replaceChildren(settingSwitches(),note);
  if(!ui.orders.open)ui.orders.showModal();
}
function mirrorSwitch(source){
  const copy=button("","tool",()=>source.click());
  copy.dataset.view=viewSwitches.indexOf(source);
  const sync=()=>{copy.textContent=source.textContent;copy.setAttribute("aria-pressed",source.getAttribute("aria-pressed"))};
  sync();
  const watch=new MutationObserver(()=>copy.isConnected?sync():watch.disconnect());
  watch.observe(source,{childList:true,attributes:true,attributeFilter:["aria-pressed"]});
  return copy;
}
function pauseStatus(){
  const o=run.op,chosen=run.player.orders?.policy||0,policy=chosen?[["国家方針",doctrines[chosen].join("　"),true]]:[];
  if(o)return [
    ["現在地",o.final?"第17面　"+paddy.place(o):"第"+(o.i+1)+"面　区間 "+(o.leg+1)+"/3"],
    o.final?["再挑戦","何度でも"]:["残機",String(o.lives)],
    ["次にすること",marchOrder(o)[0],true],
    ...(o.final?[]:[["☆の条件",starTasks[o.rank-1]+"　"+o.stars+"/3（ボス威力＋"+starBonus(o)+"％）",true]]),
    ...(o.saveError?[["記録","保存に失敗しています",true]]:[]),
    ...policy
  ];
  return [
    ["モード",run.rush?modeLabel(run.limit):run.endless?"エンドレス":modeLabel(run.limit)],
    run.rush?["進行",(run.round+1)+"/"+rushOrder().length]:run.endless?["経過",clock(Math.floor(run.t))]:
      run.finalBattle?["残り","最終決戦"]:["残り",clock(Math.max(0,run.limit-stageClock()))],
    ["撃破",run.kills.toLocaleString("ja-JP")],["レベル",String(run.player.level)],
    ...policy
  ];
}
function kitHeading(host,text){
  const head=document.createElement("h3");head.textContent=text;host.replaceChildren(head);
}
function showInventory(host){
  kitHeading(host,"持っているスキル");
  const p=run.player,list=document.createElement("ul");
  p.skills.forEach((skill,i)=>{
    if(!skill.attack&&!skill.support)return;
    const pair=skillPair(i),fusion=resonances.find((r,k)=>r.ids.includes(i)&&resonating(p,k));
    if(fusion&&fusion.ids[0]!==i)return;
    const row=document.createElement("li"),icons=document.createElement("span"),body=document.createElement("div");
    const name=document.createElement("strong"),note=document.createElement("small");
    const forged=run.op&&i===0&&!skill.evolved;
    icons.className="pair-icons";
    if(skill.attack)icons.append(skillIcon(i,skill.evolved?"evolution":"attack"));
    if(skill.support)icons.append(skillIcon(i,"support"));
    if(fusion){
      row.className="fusion";name.textContent="◆ "+fusion.name;note.textContent=fusion.desc+"（"+fusion.cd+"秒ごと）";
      body.append(name,note);
    }else if(skill.evolved){
      row.className="evolved";name.textContent="★ "+pair.evolution;note.textContent=pair.effect;
      body.append(name,note);
    }else{
      name.textContent=pair.attack;note.textContent=pair.support;
      const upper=document.createElement("span"),lower=document.createElement("span"),goal=document.createElement("em");
      upper.className=lower.className="pair-line";
      upper.append(name,levelPips(skill.attack));lower.append(note,levelPips(skill.support));
      goal.textContent=forged?"鍛造すると "+blueprints[p.weapon][0]:"どちらも5で "+pair.evolution;
      body.append(upper,lower,goal);
    }
    row.append(icons,body);list.append(row);
  });
  host.append(list);
}
function showResonances(host){
  kitHeading(host,"特殊共鳴　2つとも進化で合体技");
  const p=run.player,list=document.createElement("ul");
  for(const r of resonances){
    const row=document.createElement("li"),icons=document.createElement("span"),body=document.createElement("div");
    const name=document.createElement("strong"),need=document.createElement("em"),note=document.createElement("small");
    const ready=r.ids.every(i=>p.skills[i].evolved);
    row.className=ready?"fusion":"";icons.className="pair-icons";
    icons.append(...r.ids.map(i=>skillIcon(i,"evolution")));
    name.textContent=(ready?"発動中　":"")+r.name;
    need.textContent=r.ids.map(i=>(p.skills[i].evolved?"★":"☆")+skillPairs[i].evolution+"（"+skillPairs[i].attack+"）").join(" ＋ ");
    note.textContent=r.desc+"（"+r.cd+"秒ごと）";
    body.append(name,need,note);row.append(icons,body);list.append(row);
  }
  host.append(list);
}

function finish(cleared) {
  if(cleared&&impactState().until>performance.now()&&impactState().rank>=250){impactState().finish=true;return}
  if(run.op?.drill)return drill.result(cleared);
  if(run.op?.trial)return cryptResult(cleared);
  if(run.op)return operationResult(cleared);
  if (run.saveId) clearFinishedRun(run.saveId,run.endless?0:run.limit);
  const elapsed = run.endless||run.rush ? Math.floor(run.t) : Math.min(run.limit, stageClock());
  const best = record(run.endless,run.limit);
  if(run.rushEx)rushEx.record(cleared);
  else if (!run.partner && (!best || elapsed > best.elapsed || (elapsed === best.elapsed && run.kills > best.kills))) {
    try { localStorage.setItem(recordKey(run.endless,run.limit), JSON.stringify({ elapsed, kills: run.kills })); }
    catch { /* ローカル保存が無効でもゲームは続けられる */ }
  }
  if(!sample(cleared?"win":"fail",.21))playTone(cleared ? 910 : 145, .4);
  run.sealVictory=!!(cleared&&!run.lab&&run.limit===900&&run.difficulty==="hard"&&run.finale);
  if(run.sealVictory&&!protocolOpen)playProtocol(true);
  if(cleared&&!run.lab&&run.limit===1200)rushEx.exCleared();
  medals.timed(cleared);
  const finalBoss = run.finalBattle && enemyTypes[run.finale ? 17 : timedFinalBoss.get(run.limit)];
  const result = run.rushEx?(cleared?"四つの門を制覇":"第"+(run.round+1)+"戦で敗北"):cleared ? (finalBoss ? finalBoss.name + "撃破" : "生存成功") : "生存失敗";
  modal("result", (run.endless?"エンドレス":modeLabel(run.limit))+(cleared?"　任務完了":"　任務失敗"), result,
    "生存 " + clock(elapsed) + " ／ 撃破 " + run.kills + " ／ Lv. " + run.player.level);
  ui.actions.append(button("もう一度", "primary", () => startGame(run.endless,run.player.weapon,null,run.limit)), button("タイトルへ", "tool", intro));
  focusFirst(ui.actions.firstElementChild);
}

function intro() {
  if(coop.peer)return closeCoop();
  run = undefined;
  setMode("intro");
  refreshProtocol();
  ui["save-message"].hidden = true;
  showSavedRun();
  const records = [180,300,420,900,0,...(protocolOpen?[1200,-1]:[])].map(limit => {
    const endless=limit===0;
    const best = record(endless,limit);
    return best ? (endless ? "エンドレス " : modeLabel(limit)+" ") + clock(best.elapsed) + " ／ " + best.kills + "撃破" : "";
  }).concat(rushEx.open?rushEx.line():"").filter(Boolean);
  ui.record.hidden = !records.length;
  ui.record.textContent = records.join("\n");
  showCampaign();
  medals.review();
  rushEx.review();
  ui.intro.scrollTop = ui.overlay.scrollTop = 0;
  focusFirst(ui.campaign);
}

function diamond(x, y, size, color) {
  ctx.fillStyle = color;
  const unit = Math.max(1, Math.round(size / 3));
  for (let row = -2; row <= 2; row++) {
    const span = 5 - 2 * Math.abs(row);
    ctx.fillRect(Math.round(x - span * unit / 2), Math.round(y + (row - .5) * unit), span * unit, unit);
  }
}

function line(x, y, targetX, targetY, color, lineWidth = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(targetX, targetY);
  ctx.stroke();
}

function ring(x, y, radius, color, lineWidth = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
}

function pixelScene(w, h, title, seamless = false) {
  const layer = document.createElement("canvas");
  layer.width = w;
  layer.height = h;
  const brush = layer.getContext("2d");
  function box(x, y, width, height, color) {
    brush.fillStyle = color;
    brush.fillRect(Math.floor(x), Math.floor(y), width, height);
  }
  let seed = 1922;
  function random(n) {
    seed = seed * 16807 % 2147483647;
    return Math.floor(seed / 2147483647 * n);
  }
  if (title) {
    const horizon = Math.floor(h * .75);
    const sky = ["#632c3d", "#8c343a", "#b84132", "#d65d39", "#ee8750", "#ffba67"];
    for (let y = 0; y < horizon; y++) {
      const band = y / horizon * (sky.length - 1);
      box(0, y, w, 1, sky[Math.floor(band)]);
      for (let x = y % 2; x < w; x += 2) {
        if (random(100) < (band % 1) * 100) box(x, y, 1, 1, sky[Math.ceil(band)]);
      }
    }
    const radius = Math.max(12, Math.floor(Math.min(w, h) * .15));
    for (let y = -radius; y <= radius; y++) {
      const half = Math.floor(Math.sqrt(radius ** 2 - y ** 2));
      box(w * .18 - half, h * .36 + y, half * 2, 1, "#ffdb88");
    }
    for (let i = 0; i < w / 4; i++) {
      const x = random(w), y = random(horizon);
      box(x, y, 5 + random(25), 1, "#ffca803d");
    }
    for (let depth = 0; depth < 2; depth++) {
      const base = horizon + depth * 13;
      const wall = depth ? "#232332" : "#663344";
      for (let x = -3; x < w; x += 26 + random(12)) {
        const roof = base - 7 - random(18);
        const stack = roof - 10 - random(Math.max(10, Math.floor(h * .26)));
        box(x, roof, 40, h, wall);
        box(x + 6, stack, 5, roof - stack, wall);
        box(x + 5, stack, 7, 2, "#362435");
        box(x + 7, stack + 3, 1, roof - stack - 3, "#ae4840");
        for (let i = 0; i < 6; i++) {
          box(x + 6 + i * 3, stack - 3 - i * 2, 4 + i * 2, 2 + i, "#492b3d80");
        }
        for (let j = 0; j < 12; j++) box(x + 14 + j, roof - Math.floor(j / 2), 1, 7, wall);
        for (let j = 0; j < 6; j++) {
          box(x + 2 + j * 5, roof + 4, 3, 4, random(3) ? "#f5a452" : "#483447");
          box(x + 2 + j * 5, roof + 6, 3, 1, wall);
        }
      }
    }
    box(0, h - 9, w, 9, "#141a27");
    for (let x = 0; x < w; x += 8) box(x, h - 14, 2, 6, "#141a27");
    box(0, h - 13, w, 1, "#141a27");
  } else {
    const cx = Math.floor(w/2), cy = Math.floor(h/2);
    function halo(x,y,r,color) {
      const light = brush.createRadialGradient(x,y,0,x,y,r);
      light.addColorStop(0,color);
      light.addColorStop(1,"#ff9e4200");
      box(x-r,y-r,2*r,2*r,light);
    }
    function disk(x,y,r,color) {
      for(let j=-r;j<=r;j++) {
        const half=Math.floor(Math.sqrt(r*r-j*j));
        box(x-half,y+j,half*2+1,1,color);
      }
    }
    function star(x,y,r,color) {
      const points=[];
      for(let i=0;i<10;i++) {
        const a=i*Math.PI/5-Math.PI/2, d=i%2?r*.44:r;
        points.push([Math.cos(a)*d,Math.sin(a)*d]);
      }
      for(let row=-r;row<=r;row++) {
        const cuts=[];
        points.forEach(([ax,ay],i)=>{
          const [bx,by]=points[(i+1)%10];
          if ((ay>row)!==(by>row)) cuts.push(Math.round(ax+(row-ay)*(bx-ax)/(by-ay)));
        });
        cuts.sort((a,b)=>a-b);
        for(let i=0;i<cuts.length;i+=2) box(x+cuts[i],y+row,cuts[i+1]-cuts[i]+1,1,color);
      }
    }
    const district=run.difficulty||"normal";
    // Frosted paving, with irregular patches of windblown snow.
    box(0,0,w,h,"#263850");
    const stones=["#324960","#334b64","#354e66","#30465e"];
    for(let y=0;y<h;y+=13) for(let x=-(y%2)*12;x<w;x+=25) {
      box(x,y,24,12,stones[random(4)]);
      box(x+1,y,22,1,"#415a70");
      box(x,y+1,1,10,"#394f68");
      box(x+random(17),y+random(9)+2,3+random(5),1,"#2b41563d");
    }
    for(let i=0;i<240;i++) {
      let x=random(w),y=random(h);
      for(let j=0;j<18;j++) {
        box(x,y,random(18)+3,random(4)+1,"#86b2c921");
        x+=random(9)-3; y+=random(5)-2;
      }
    }
    for(let i=0;i<6500;i++) box(random(w),random(h),1+random(4),1,i%4?"#20314742":"#a8cde155");
    if(district!=="normal")districtStreets(district,w,h,cx,cy,box,random);
    if(district!=="hard"){
    // Central cast-iron roundel.
    for(const [r,c] of [[49,"#1d3046"],[47,"#75818a"],[46,"#354456"],[42,"#8e7763"],[41,"#24384c"],[38,"#34495b"]]) disk(cx,cy,r,c);
    for(let i=0;i<32;i++) {
      const a=i*Math.PI/16;
      box(cx+Math.cos(a)*44-1,cy+Math.sin(a)*44-1,2,2,"#a5987d");
    }
    star(cx,cy,36,"#212f44");
    star(cx,cy,33,"#ad835f");
    star(cx,cy,30,"#873f47");
    star(cx,cy,23,"#773845");
    for(let i=0;i<180;i++) box(cx+random(96)-48,cy+random(96)-48,random(4)+1,1,"#7797aa35");
    }
    for(const track of district==="hard"?[-430]:railCenters) {
      const x=Math.round((track+arena.x)/3);
      box(x-13,0,27,h,"#243449");
      for(let y=0;y<h;y+=7) {
        box(x-10,y,21,5,"#172337");
        box(x-10,y,21,3,"#564955");
        box(x-10,y,21,1,"#76676a");
        for(const side of [-1,1]) {
          box(x+side*8,y,1,2,"#1d2838");
          box(x+side*11,y+random(4),3,random(5)+1,"#5b7892");
        }
      }
      for(const rail of [x-6,x+5]) {
        box(rail-1,0,4,h,"#162435");
        box(rail,0,2,h,"#627486");
        box(rail,0,1,h,"#aec0cb");
        for(let y=5;y<h;y+=32) box(rail-1,y,4,2,"#354459");
      }
      for(const y of crossingRows(district,x,w,cy)) {
        for(let i=0;i<7;i++) {
          box(x-12,y+i*5,25,4,"#645459");
          box(x-12,y+i*5,25,1,"#927869");
        }
        for(const side of [-1,1]) for(let i=0;i<6;i++) box(x+side*15,y+6*i,2,3,"#bc965c");
      }
    }
    // Snow-capped brick workshops, furnaces and banners.
    for(const [px,py] of districtLots(district)) {
      const x=Math.round((px+arena.x)/3), y=Math.round((py+arena.y)/3);
      if(district!=="normal"){
        districtBuilding(district,x,y,box,random,star,halo);
        continue;
      }
      box(x-23,y-11,56,30,"#19293c88");
      for(const off of [-19,-9]) {
        box(x+off-1,y-45,8,32,"#212337");
        box(x+off,y-44,5,30,"#753b43");
        box(x+off,y-44,1,29,"#b05d48");
        for(let k=0;k<3;k++) box(x+off,y-40+k*8,5,3,"#b3988b");
        box(x+off-2,y-46,9,3,"#292537");
        box(x+off-2,y-47,9,1,"#9cb6cf");
        for(let k=0;k<7;k++) box(x+off+k*3,y-51-k*2,5+k*2,3+k,"#8796ab23");
      }
      box(x-26,y-16,53,30,"#192335");
      box(x-24,y-14,49,26,"#603741");
      for(let i=0;i<7;i++) {
        box(x-24,y-14+i*4,49,1,"#412e3c");
        for(let k=0;k<5;k++) box(x-23+k*10+(i%2)*4,y-13+4*i,1,3,"#462d39");
      }
      for(let i=0;i<3;i++) for(let j=0;j<17;j++) {
        const top=y-17-Math.floor(j*.53);
        box(x-25+i*17+j,top,1,y-14-top,"#233146");
        box(x-25+i*17+j,top,1,2,"#a2bed0");
      }
      box(x-27,y-15,55,3,"#879eb6");
      box(x-27,y-16,55,1,"#d6e2e5");
      for(let k=-2;k<=2;k++) {
        const wx=x+k*10;
        box(wx-4,y-9,9,17,"#222437");
        box(wx-3,y-8,7,14,"#ba5932");
        for(let j=0;j<3;j++) for(const u of [-3,1])
          box(wx+u,y-8+j*5,3,4,random(5)?"#ffc270":"#844337");
        box(wx-4,y+7,9,1,"#93a7b5");
        halo(wx,y+4,16,"#ff862b49");
      }
      box(x-26,y+11,53,2,"#7897ae");
      box(x+14,y-44,2,26,"#192636");
      for(let k=0;k<21;k++) {
        const dy=Math.round(1.5*Math.sin(k*.3));
        box(x+16+k,y-44+dy,1,13,k>12?"#9a2436":"#be2f39");
        box(x+16+k,y-44+dy,1,1,"#ed5945");
      }
      star(x+24,y-37,4,"#ffcb66");
    }
    for(const [dx,dy] of districtLights[district]) {
      const x=cx+dx,y=cy+dy;
      halo(x,y,42,"#ffa14a45");
      box(x-4,y-1,10,4,"#162439");
      box(x-2,y-30,4,30,"#1d2334");
      box(x-1,y-27,1,24,"#93684c");
      box(x-5,y-35,11,11,"#172638");
      box(x-3,y-34,7,8,"#ff9537");
      box(x-2,y-33,5,6,"#ffedab");
      box(x-6,y-36,13,2,"#abc3d2");
      halo(x,y-30,24,"#ff972f87");
    }
    if (!seamless) for(let i=0;i<7;i++) {
      brush.strokeStyle=["#15202e","#617589","#243244","#243244","#243244","#98acbd","#485b73"][i];
      brush.strokeRect(i+.5,i+.5,w-2*i-1,h-2*i-1);
    }
  }
  return layer;
}

let skyline;
let yard, endlessYard, yardTier;
function drawGround(x, y, art, time, viewWidth=width, viewHeight=height) {
  const width=viewWidth,height=viewHeight;
  const left = x - width / 2;
  const top = y - height / 2;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if(run&&yardTier!==run.difficulty){yard=endlessYard=undefined;yardTier=run.difficulty}
  if(run?.op)districtFloor(left,top,width,height);
  else if(run?.rushEx&&run.enemies.some(e=>e.on))onigiri.floor(left,top,width,height);
  else if (art) {
    skyline ??= pixelScene(Math.ceil(width / 4), Math.ceil(height / 4), true);
    ctx.drawImage(skyline, left, top, width, height);
  } else if (run.endless || run.finalBattle) {
    const tw=arena.x*2, th=arena.y*2;
    endlessYard ??= pixelScene(Math.ceil(tw/3),Math.ceil(th/3),false,true);
    const startX=Math.floor((left+arena.x)/tw)*tw-arena.x;
    const startY=Math.floor((top+arena.y)/th)*th-arena.y;
    for(let tx=startX;tx<left+width;tx+=tw)
      for(let ty=startY;ty<top+height;ty+=th) ctx.drawImage(endlessYard,tx,ty,tw,th);
  } else {
    yard ??= pixelScene(Math.ceil(arena.x * 2 / 3), Math.ceil(arena.y * 2 / 3), false);
    // Carry the scenery past the playable boundary without obscuring its frame.
    if(left< -arena.x||top< -arena.y||left+width>arena.x||top+height>arena.y){
      const tw=arena.x*2,th=arena.y*2;
      endlessYard??=pixelScene(Math.ceil(tw/3),Math.ceil(th/3),false,true);
      for(let i=Math.floor((left+arena.x)/tw);i*tw-arena.x<left+width;i++){
        for(let j=Math.floor((top+arena.y)/th);j*th-arena.y<top+height;j++){
          if(i||j)ctx.drawImage(endlessYard,i*tw-arena.x,j*th-arena.y,tw,th);
        }
      }
    }
    ctx.drawImage(yard, -arena.x, -arena.y, arena.x * 2, arena.y * 2);
  }
  if(run?.difficulty==="hard" && (!run.op||run.op.i>=13&&!run.op.final) && Math.abs(x)<width/2+285 && Math.abs(y)<height/2+405 && !run.labIntro && !run.morph){
    if(run.labRuins)drawLabRuins();
    else if(run.severed)severedLab(time,run.intercept?run.intercept.t-2.28:9);
    else drawLaboratory(time);
  }
  if(run?.ex||run?.lab?.type==="22")exNight(x,y,width,height,time);
  ctx.fillStyle = "#f9f6df99";
  // Fewer moving snow pixels leave more of the same video budget for sprites.
  const flakes=run?.op?([3,12,13].includes(run.op.i)?78:0):coop.hosting?36:130;
  for (let i = 0; i < flakes; i++) {
    const sx = (i * 139.7 + time * 9) % width;
    const sy = (i * 73.1 + time * (18 + i % 24)) % height;
    ctx.fillRect(left + Math.floor(sx / 2) * 2, top + Math.floor(sy / 2) * 2, 2, 2);
  }
  ctx.restore();
}

function drawDashArrow(e) {
  const distance = (e.dashTime ?? .42)*(e.dashSpeed ?? 370);
  const {x,y,dx,dy} = e;
  const color = e.type.skill === "winter" ? "#8ff6ff" : "#ff9451";
  ctx.save();
  ctx.globalAlpha = .88;
  for (const side of [-1,1]) {
    const ax=x-side*dy*e.type.size, ay=y+side*dx*e.type.size;
    pixelLine(ax,ay,ax+dx*distance,ay+dy*distance,color,2);
  }
  for (let d=65; d<distance+50; d+=52) {
    const tip=Math.min(distance,d);
    for (const side of [-1,1]) {
      const ax=x+dx*tip, ay=y+dy*tip;
      const bx=ax-18*dx-side*14*dy, by=ay-18*dy+side*14*dx;
      pixelLine(ax,ay,bx,by,"#342033",9);
      pixelLine(ax,ay,bx,by,color,5);
    }
    if (tip===distance) break;
  }
  ctx.restore();
}

function drawEnemy(enemy, time, useSprite = true) {
  if(enemy.warden)return vault.warden(enemy);
  if(enemy.face!=null){
    ctx.drawImage(enemyArt.trinityEx.image,[136,371,645][enemy.face],278,246,337,enemy.x-22,enemy.y-26,44,52);
    return;
  }
  if(enemy.role!=null)return drawWyrm(enemy);
  if(enemy.type.skill==="intelli")return drawIntelli(enemy);
  if(enemy.expire){
    ctx.save();ctx.font="bold 12px sans-serif";ctx.textAlign="center";ctx.fillStyle="#ffe9a8";
    ctx.fillText(enemy.type.name,enemy.x,enemy.y-2*enemy.type.size-16);ctx.restore();
  }
  if(enemy.type.skill==="naito")return drawNaito(enemy);
  if(enemy.type.skill==="mince")return enemy.angel?drawAngel(enemy):drawFusion(enemy);
  if(enemy.type.skill==="polar")return drawPolar(enemy);
  if(enemy.type.skill==="legend")return drawLegend(enemy);
  if(["hydra","tank"].includes(enemy.type.skill))return drawFront(enemy);
  if(enemy.on)return onigiri.draw(enemy);
  if(enemy.type.skill==="garlic")return drawGarlic(enemy);
  if(enemy.group)return drawRock(enemy);
  if(enemy.type.skill==="sovereign")return drawSovereign(enemy);
  if(enemy.type.skill==="myth")return drawMyth(enemy);
  if(enemy.type.skill==="master")return drawMaster(enemy);
  if(enemy.dummy) return drawDummy(enemy);
  if(enemy.type.skill==="indica") return drawIndica(enemy);
  if(enemy.type.paddy) return paddy.drawMob(enemy,time);
  const { x, y, type } = enemy;
  const r = type.size * (type.boss ? 1.25 : 1);
  const bounce = Math.sin(time * 7 + x * .06) * 2;
  if (enemy.jump) {
    const j = enemy.jump;
    pixelRing(j.tx,j.ty,66,"#ff6648",4);
    pixelRing(j.tx,j.ty,66*(1-j.age/1.08),"#ffda70",3);
    plot(j.tx,j.ty,16,3,"#ffebbc");
    plot(j.tx,j.ty,3,16,"#ffebbc");
  }
  if (enemy.charge > (enemy.dashTime ?? .42)) drawDashArrow(enemy);
  ctx.fillStyle = "#10181ac9";
  ctx.beginPath();
  if (!type.boss) ctx.ellipse(x, y + r * .75, r * 1.18, r * .45, 0, 0, 2 * Math.PI);
  ctx.fill();
  if(!type.skill&&!type.boss&&!enemy.jump&&type.sprite!=="dragon"&&useSprite&&enemyArt[type.sprite]){
    const art=enemyArt[type.sprite],crop=art.crop,h=r*3.05,w=h*crop[2]/crop[3];
    if(enemy.hit>0)art.hit??=flashSprite(art.image,"#fff9e480");
    ctx.drawImage(enemy.hit>0?art.hit:art.image,crop[0],crop[1],crop[2],crop[3],x-w/2,y+bounce+r*.94-h,w,h);
    return;
  }
  ctx.save();
  ctx.translate(x, y + bounce - (enemy.jump ? Math.sin(Math.PI*enemy.jump.age/1.08)*128 : 0));
  const sprite = useSprite ? enemyArt[type.sprite] : undefined;
  if (sprite) {
    const [, , cropWidth, cropHeight] = sprite.crop;
    const height = r * (type.boss ? 3.3 : 3.05);
    const width = height * cropWidth / cropHeight;
    if (enemy.hit > 0) sprite.hit ??= flashSprite(sprite.image, "#fff9e480");
    ctx.save();
    if (type.sprite === "dragon" && enemy.facingRight) ctx.scale(-1, 1);
    ctx.drawImage(enemy.hit > 0 ? sprite.hit : sprite.image, ...sprite.crop, -width / 2, r * .94 - height, width, height);
    ctx.restore();
  } else {
    ctx.fillStyle = enemy.hit > 0 ? "#fffef1" : type.ink;
    ctx.beginPath();
    ctx.moveTo(-r, r * .7);
    ctx.lineTo(-r, -r * .5);
    ctx.lineTo(-r * .7, -r * 1.04);
    ctx.lineTo(-r * .38, -r * .79);
    ctx.lineTo(r * .39, -r * .79);
    ctx.lineTo(r * .73, -r * 1.04);
    ctx.lineTo(r, -r * .47);
    ctx.lineTo(r, r * .7);
    ctx.lineTo(r * .4, r * .49);
    ctx.lineTo(0, r * .78);
    ctx.lineTo(-r * .42, r * .49);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#1b2226";
    ctx.fillRect(-r * .55, -r * .26, r * .36, r * .28);
    ctx.fillRect(r * .19, -r * .26, r * .36, r * .28);
  }
  if (type.boss && !sprite) {
    diamond(0, r * .38, r * .27, "#1b2226");
    line(-r - 12, -r * .5, -r, 0, type.ink, 4);
    line(r + 12, -r * .5, r, 0, type.ink, 4);
  }
  if (type.skill && !type.boss && enemy.hp < enemy.maxHp) {
    ctx.fillStyle = "#142022";
    ctx.fillRect(-r, r + 6, r * 2, 3);
    ctx.fillStyle = type.ink;
    ctx.fillRect(-r, r + 6, r * 2 * enemy.hp / enemy.maxHp, 3);
  }
  ctx.restore();
}

// Horizontal bounds of the four poses in the original transparent sheet.
const playerFrames = {
  front: [0, 129],
  back: [218, 125],
  left: [458, 111],
  right: [617, 111]
};

function auraRadius(p) {
  return p.skills[1].evolved ? 122 : 53 + 9 * p.aura;
}

const auraTiles = new Map();
function auraTile(radius, evolved) {
  if (auraTiles.has(radius)) return auraTiles.get(radius);
  const tile = document.createElement("canvas");
  const mid = Math.ceil(radius / 3) + 2;
  tile.width = tile.height = mid * 2 + 1;
  const ink = tile.getContext("2d");
  const edge = evolved ? "#ffac39" : "#36cdbd";
  const light = evolved ? "#ffe7a0" : "#a2f5e4";
  for (let y = -mid; y <= mid; y++) {
    for (let x = -mid; x <= mid; x++) {
      const d = radius - Math.hypot(x, y) * 3;
      if (d < -4.5 || d > 10.5) continue;
      const spoke = Math.min(Math.abs(x), Math.abs(y), Math.abs(Math.abs(x)-Math.abs(y)));
      if (Math.abs(d) <= 1.5) ink.fillStyle = light;
      else if (d > 4.5 && d <= 7.5) ink.fillStyle = edge + "90";
      else if (d > 0 && spoke === 0) ink.fillStyle = light;
      else ink.fillStyle = edge + (d > 7.5 ? "18" : "42");
      ink.fillRect(mid + x, mid + y, 1, 1);
    }
  }
  auraTiles.set(radius, tile);
  return tile;
}

function drawAura(p) {
  const radius = auraRadius(p);
  const evolved = p.skills[1].evolved;
  const tile = auraTile(radius, evolved);
  const size = tile.width * 3;
  const edge = evolved ? "#ffab37" : "#37d5c4";
  const shadow = evolved ? "#953e20" : "#14546a";
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tile, -Math.floor(size/2), -Math.floor(size/2), size, size);
  const count = evolved ? 8 : 4;
  for (let i = 0; i < count; i++) {
    const angle = run.t * .32 + i * 2 * Math.PI / count;
    const orbit = radius - 3;
    if(evolved){
      const u=Math.cos(angle),v=Math.sin(angle);
      plot(u*orbit,v*orbit,17,3,"#fff894");
      plot(u*orbit,v*orbit,3,17,"#fff894");
    }
    const inner=orbit-12;
    const sx=Math.cos(-angle)*inner,sy=Math.sin(-angle)*inner;
    plot(sx,sy,3,9,edge);plot(sx,sy,9,3,edge);plot(sx,sy,3,3,"#fffdd8");
    for (let j = 1; j <= 4; j++) {
      const a = angle - (7 + 5*j) / orbit;
      plot(Math.cos(a)*orbit, Math.sin(a)*orbit, 4, 4, edge + ["", "ff", "bf", "88", "55"][j]);
    }
    const x = Math.round(Math.cos(angle)*orbit);
    const y = Math.round(Math.sin(angle)*orbit);
    plot(x,y,10,10,shadow);
    plot(x,y,6,14,edge);
    plot(x,y,evolved ? 18 : 10,4,edge);
    plot(x,y,2,evolved ? 20 : 10,"#fffbe0");
    plot(x,y,evolved ? 12 : 6,2,"#fffbe0");
    plot(x,y,6,6,"#fffbe0");
    if (evolved) plot(x,y,2,2,"#ff6342");
  }
  ctx.restore();
}

function drawAfflictions(p) {
  if(run.wyrms){
    const label=[p.hex||p.paralyzed>0?"麻痺":"",p.infected>0?"感染":"",p.frozen>0?"凍結":""].filter(Boolean).join(" ");
    if(label){
      ctx.save();ctx.textAlign="center";ctx.font="bold 13px sans-serif";ctx.lineWidth=4;
      ctx.strokeStyle="#221132";ctx.fillStyle="#ffdf74";ctx.strokeText(label,p.x,p.y-53);ctx.fillText(label,p.x,p.y-53);ctx.restore();
    }
  }
  if (p.venom || p.poison > 0) {
    for (let i=0; i<5; i++) {
      const t = (run.t*1.22+i*.2)%1;
      const x = p.x + (i%2 ? -1 : 1)*(13+3*Math.sin(t*5+i));
      const y = p.y+15-39*t;
      const size = t<.68 ? 6 : 4;
      plot(x,y,size+2,size+2,"#332044");
      plot(x,y,size,size,"#aeed4e");
      plot(x-1,y-1,2,2,"#efffc9");
    }
  }
  if (p.frost > 0) {
    for (const dx of [-12,0,12]) {
      const x = p.x+dx, y=p.y+17;
      diamond(x,y,4,"#45abeb");
      plot(x,y-3,3,8,"#b7f6ff");
      plot(x,y-7,2,3,"#ffffff");
    }
  }
}

function drawPlayer(p) {
  if(p.evadeSafe>0){
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(p.evadeY,p.evadeX));
    ctx.globalAlpha*=Math.min(1,p.evadeSafe*7);
    for(let i=-3;i<=3;i++){
      const len=Math.min(1,(.26+(run.op?.stats.dodge||0)-p.evadeSafe)*12)*(64-9*Math.abs(i)+9*Math.sin(i*5));
      pixelLine(-9-len,i*5,-7,i*4,i%2?(p.perfectUntil>run.t?"#ffb723":"#5cfaff"):"#fffbe1",3);
    }
    ctx.restore();
  }
  drawCombatBonus(p);
  boons.aura(p);
  drawAfflictions(p);
  drawHeroBody(p);
  if (p.flash > 0) {
    const t = 1 - p.flash / (p.toxicHit ? .15 : .19);
    ctx.save();
    ctx.globalAlpha = 1-t;
    for (let i=0; i<6; i++) {
      const a = (i+.5)*Math.PI/3, x = Math.cos(a), y = Math.sin(a);
      const r = 17+t*10;
      pixelLine(p.x+x*r,p.y+y*r,p.x+x*(r+6),p.y+y*(r+6),p.toxicHit?"#c4ff65":"#ff795d",3);
    }
    ctx.restore();
  }
}
// A dark keyline inside a pale one keeps the hero readable on any effect colour.
const heroStage=document.createElement("canvas"),heroShade=document.createElement("canvas");
heroStage.width=heroShade.width=144;heroStage.height=heroShade.height=144;
const heroBrush=heroStage.getContext("2d"),shadeBrush=heroShade.getContext("2d");
function drawHeroBody(p){
  const main=ctx,k=2,half=36;
  heroBrush.setTransform(1,0,0,1,0,0);
  heroBrush.clearRect(0,0,144,144);
  heroBrush.setTransform(k,0,0,k,(half-p.x)*k,(half-p.y)*k);
  ctx=heroBrush;
  try{drawHeroSprite(p)}finally{ctx=main}
  const x=Math.round(p.x)-half,y=Math.round(p.y)-half;
  main.save();main.imageSmoothingEnabled=false;
  for(const [ink,gap] of [["#fff3cf",3],["#1a0d10",1.5]]){
    shadeBrush.globalCompositeOperation="copy";shadeBrush.drawImage(heroStage,0,0);
    shadeBrush.globalCompositeOperation="source-in";shadeBrush.fillStyle=ink;shadeBrush.fillRect(0,0,144,144);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      main.drawImage(heroShade,x+gap*Math.cos(a),y+gap*Math.sin(a),half*2,half*2);
    }
  }
  main.drawImage(heroStage,x,y,half*2,half*2);
  main.restore();
}
function drawHeroSprite(p){
  const [left, frameWidth] = playerFrames[p.face];
  const art = enemyArt.player;
  const image = p.flash > .045 ? (p.toxicHit ? art.toxic : art.hit) || art.image : art.image;
  const height = 40;
  const width = Math.round(height * frameWidth / image.height);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(p.x - width / 2, p.y - 23);
  if (p.walkPhase === 0) {
    ctx.drawImage(image, left, 0, frameWidth, image.height, 0, 0, width, height);
  } else {
    const stride = Math.sin(p.walkPhase);
    const bob = Math.round(2 * Math.abs(stride));
    const sideView = p.face === "left" || p.face === "right";
    const hip = 29;
    const split = Math.round(frameWidth / 2);
    const legTop = Math.round(hip * image.height / height);
    // Pivot each leg at the hip, keeping the top edge tucked under the torso.
    for (const side of [-1, 1]) {
      const step = side * stride;
      const lift = Math.round(3 * Math.max(0, step));
      const sourceX = side < 0 ? 0 : split;
      const sourceWidth = side < 0 ? split : frameWidth - split;
      const pivot = width * (side < 0 ? .25 : .75);
      ctx.save();
      ctx.translate(pivot, hip - bob);
      ctx.rotate(step * (sideView ? .34 : .09));
      ctx.drawImage(image, left + sourceX, legTop, sourceWidth, image.height - legTop,
        -width / 4, -1, width / 2, height - hip + 1 - lift + bob);
      ctx.restore();
    }
    ctx.drawImage(image, left, 0, frameWidth, legTop, 0, -bob, width, hip);
  }
  ctx.restore();
}

function drawHeroSkills(camera,viewWidth,viewHeight){
    if (showEffects&&run.player.aura&&!resonating(run.player,2)) drawAura(run.player);
    drawWorkshop();
    if(showEffects){
      drawBranches(run.player);
      drawResonance(run.player);
      if(run.dive)drawFireDive(run.dive);
      for(const spell of run.spells){
        if(spell.fire)continue;
        if(spell.radius)drawExplosion(spell);
        else drawBolt(spell);
      }
    }
    for (const bullet of run.bullets) {
      if(camera&&(Math.abs(bullet.x-camera.x)>viewWidth/2+72||Math.abs(bullet.y-camera.y)>viewHeight/2+72))continue;
      drawStarterShot(bullet);
    }
}
function draw(time) {
  const cinema=!!run?.ascent && mode==="playing";
  const atomic=!!run?.enemies?.[0]?.endSignal && mode==="playing";
  if(document.body.classList.contains("atomic")!==atomic)document.body.classList.toggle("atomic",atomic);
  if(document.body.classList.contains("ascent")!==cinema)document.body.classList.toggle("ascent",cinema);
  const camera=run?leadHero():{x:0,y:0};

  drawWorld(time,camera,width,height);
  drawFrameEdges(camera);
  if(run?.partner)drawAllyDirection(camera);
  if(document.body.classList.contains("oni-stage")!==onigiri.busy)document.body.classList.toggle("oni-stage",onigiri.busy);
  if(onigiri.busy)onigiri.front(width,height);
}
// Composite combat effects on a shared pixel grid, keeping the HUD and damage text sharp.
const combatSurface=document.createElement("canvas");
const combatBrush=combatSurface.getContext("2d");
function pixelPass(camera,w,h,paint,alpha=1){
  const main=ctx,unit=2,cols=Math.ceil(w/unit),rows=Math.ceil(h/unit);
  if(combatSurface.width!==cols||combatSurface.height!==rows){
    combatSurface.width=cols;combatSurface.height=rows;
  }
  combatBrush.clearRect(0,0,cols,rows);
  combatBrush.save();
  combatBrush.imageSmoothingEnabled=false;
  combatBrush.scale(1/unit,1/unit);
  combatBrush.translate(w/2-camera.x,h/2-camera.y);
  ctx=combatBrush;
  try{paint()}finally{ctx=main;combatBrush.restore()}
  main.save();main.imageSmoothingEnabled=false;main.globalAlpha*=alpha;
  main.drawImage(combatSurface,camera.x-w/2,camera.y-h/2,cols*unit,rows*unit);
  main.restore();
}
// Black outline that follows whatever paint() draws. Call inside a pixelPass.
const shotSurface=document.createElement("canvas"),rimSurface=document.createElement("canvas");
const shotBrush=shotSurface.getContext("2d"),rimBrush=rimSurface.getContext("2d");
const rimSteps=[[-2,0],[2,0],[0,-2],[0,2],[-1,-1],[1,-1],[-1,1],[1,1]];
function outlined(paint){
  const layer=ctx,w=layer.canvas.width,h=layer.canvas.height;
  for(const [surface,brush] of [[shotSurface,shotBrush],[rimSurface,rimBrush]]){
    if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
    else brush.clearRect(0,0,w,h);
  }
  shotBrush.save();shotBrush.imageSmoothingEnabled=false;shotBrush.setTransform(layer.getTransform());
  ctx=shotBrush;
  try{paint()}finally{ctx=layer;shotBrush.restore()}
  for(const [x,y] of rimSteps)rimBrush.drawImage(shotSurface,x,y);
  rimBrush.globalCompositeOperation="source-in";rimBrush.fillStyle="#0b0610";rimBrush.fillRect(0,0,w,h);
  rimBrush.globalCompositeOperation="source-over";
  layer.save();layer.setTransform(1,0,0,1,0,0);
  layer.drawImage(rimSurface,0,0);layer.drawImage(shotSurface,0,0);
  layer.restore();
}
function drawWorld(time,camera,viewWidth,viewHeight){
  if(run?.ascent)return showAscent(viewWidth,viewHeight);
  if(run?.morph)return drawAwakening(camera,viewWidth,viewHeight);
  if(run?.intercept)return drawInterception(viewWidth,viewHeight);
  ctx.save();
  if(run?.labIntro>0){
    drawAwakening(camera,viewWidth,viewHeight);
    ctx.restore();
    return;
  }
  if(run?.fall){drawFall(camera,viewWidth,viewHeight);ctx.restore();return}
  if(run?.wyrms?.merge!=null){drawMerge(camera,viewWidth,viewHeight);ctx.restore();return}
  if(run?.exam?.question){drawQuestion(viewWidth,viewHeight);ctx.restore();return}
  if(run?.release){drawRelease(camera,viewWidth,viewHeight);ctx.restore();return}
  if(run?.finale&&run.t-run.kickAt<.16&&!stillCamera.matches){
    const t=run.t-run.kickAt;
    ctx.translate(0,Math.round(5*(1-t/.16)*Math.cos(t*93)));
  }
  if(underground()?.depth)cryptFx.shake();else cryptFx.hush();
  const signal=run?.enemies?.[0]?.endSignal;
  if(signal&&!stillCamera.matches)shakeSignal(signal);
  ctx.translate(viewWidth / 2 - camera.x, viewHeight / 2 - camera.y);
  if(underground()?.depth)vault.floor(underground().depth);else drawGround(camera.x, camera.y, !run, time,viewWidth,viewHeight);
  if(run?.rift)releaseFloor(run.rift,camera.x,camera.y,viewWidth,viewHeight,1);
  // Quiet the floor so people and shots stand out from it.
  if(run&&!underground()?.depth){ctx.fillStyle="#17122052";ctx.fillRect(camera.x-viewWidth/2,camera.y-viewHeight/2,viewWidth,viewHeight)}
  if(run&&!run.ex&&!run.polarMusic){ctx.fillStyle="#ffe9bd0d";ctx.fillRect(camera.x-viewWidth/2,camera.y-viewHeight/2,viewWidth,viewHeight)}
  if (run) {
    const effectsPass=(paint,alpha)=>pixelPass(camera,viewWidth,viewHeight,paint,alpha);
    if(run.enemies.some(e=>e.action?.kind==="aura")){
      ctx.fillStyle="#91ed482b";ctx.fillRect(camera.x-viewWidth/2,camera.y-viewHeight/2,viewWidth,viewHeight);
    }
    drawSector(run.op?.zone);
    if(run.op?.debris?.length){
      ctx.save();
      for(const e of run.op.debris){
        ctx.globalAlpha=e.railPush.left/.42;
        drawEnemy(e,run.t);
      }
      ctx.restore();
    }
    if(run.op)drawMarchMarks(run.op,run.player);
    if(run.den)crypt.paint(run.den.depth);
    if(run.op&&!run.op.depth)districtPreview(run.op);
    for (const chest of run.chests) drawChest(chest);
    for (const gem of run.gems) {
      if (Math.abs(gem.x-camera.x)>viewWidth/2+24 || Math.abs(gem.y-camera.y)>viewHeight/2+24) continue;
      if (gem.gift) {
        ring(gem.x, gem.y, 17 + Math.sin(time * 5) * 3, "#ffe69d");
        diamond(gem.x, gem.y, 11, "#ffe69d");
      } else {
        const gx=Math.round(gem.x),gy=Math.round(gem.y);
        ctx.fillStyle="#e0fb92";
        ctx.fillRect(gx-1,gy-5,2,10);
        ctx.fillRect(gx-3,gy-3,6,6);
        ctx.fillRect(gx-5,gy-1,10,2);
      }
    }
    if(run.finale||run.partner||run.embers.length||run.braziers?.length||run.spells.length||run.player.gear.field.attack||
       run.effects.some(e=>e.blast||e.move==="cold"||e.move==="eruption"||(e.move==="axe"&&e.up))||
       run.enemies.some(e=>e.group||e.cast?.kind==="doom"))effectsPass(()=>{
    if(run.finale){
      const boss=run.enemies.find(e=>e.type.skill==="naito");
      if(boss){drawBurns(boss);drawNaitoFloor(boss.action)}
    }
    if(showEffects)for(const e of run.effects) if(e.move==="axe" && e.up) drawAxeRift(e);
    for(const e of run.enemies)if(e.cast?.kind==="doom")drawDanger(e);
    if(showEffects&&run.player.hp>0){drawSkillGround();drawSteelEmbers()}
    if(showEffects&&run.partner?.hp>0)asPartner(()=>{
      for(const e of run.effects)if(e.move==="axe"&&e.up)drawAxeRift(e);
      drawSkillGround();drawSteelEmbers();
    });
    drawOreField();
    });
    if(bossArts.active())effectsPass(()=>bossArts.paint(false,camera,viewWidth,viewHeight));
    if(overlord.active())effectsPass(()=>overlord.paint(false,camera,viewWidth,viewHeight));
    for(const enemy of run.enemies){
      if(enemy.type.boss)continue;
      if(!enemy.type.skill&&!enemy.jump&&!enemy.charge&&!enemy.expire){
        const pad=Math.max(80,enemy.type.size*4);
        if(Math.abs(enemy.x-camera.x)>viewWidth/2+pad||Math.abs(enemy.y-camera.y)>viewHeight/2+pad)continue;
      }
      drawEnemy(enemy,run.t);
      if(enemy.unit!=null)marchArt.mark(ctx,enemy);
    }
    effectsPass(()=>{
    if(run.player.hp>0)drawHeroSkills(camera,viewWidth,viewHeight);
    else if(showEffects)for(const spell of run.spells)if(spell.radius&&!spell.fire)drawExplosion(spell);
    if(run.partner?.hp>0)asPartner(()=>drawHeroSkills(camera,viewWidth,viewHeight));
    },1-.34*clamp((run.enemies.length-25)/50,0,1)-.14*clamp((run.effects.length-10)/24,0,1));
    // Keep silhouettes and attack warnings above friendly effects, below hostile shots.
    drawDamage(camera,viewWidth,viewHeight);
    ctx.save();
    if(run.guard)drawFusion(run.guard);
    for(const boss of run.enemies){
      if(!boss.type.boss||boss.type.skill==="guardArm")continue;
      const r=Math.max(82,boss.type.size*1.55);
      const shade=ctx.createRadialGradient(boss.x,boss.y,0,boss.x,boss.y,r);
      shade.addColorStop(0,"#100c2150");
      shade.addColorStop(.6,"#100c2125");
      shade.addColorStop(1,"#100c2100");
      ctx.fillStyle=shade;
      ctx.fillRect(boss.x-r,boss.y-r,2*r,2*r);
      drawEnemy(boss,run.t);
    }
    ctx.restore();
    if(run.wyrms||run.waves.length||run.threats.length||run.particles.length||run.enemies.some(e=>e.claw||e.cast))effectsPass(()=>{
    drawWyrmField(camera,viewWidth,viewHeight);
    for (const enemy of run.enemies) if (enemy.claw&&!enemy.claw.fired) drawClaw(enemy);
    for(const e of run.enemies) if(e.cast?.kind==="laser") drawIndicaBeams(e.cast,leadHero());
    for (const wave of run.waves) {
      if (wave.delay > 0) continue;
      pixelRing(wave.x,wave.y,wave.r,"#e64226",7);
      pixelRing(wave.x,wave.y,wave.r,"#ffda74",4);
      if (wave.r>12) pixelRing(wave.x,wave.y,wave.r-12,"#ff9262",3);
    }
    if(run.wyrms||run.threats.length||run.enemies.some(e=>e.claw?.fired))outlined(()=>{
    if(run.wyrms)drawWyrmField(camera,viewWidth,viewHeight,true);
    for (const enemy of run.enemies) if (enemy.claw?.fired) drawClaw(enemy);
    for (const shot of run.threats) {
      if (shot.delay > 0 || Math.abs(shot.x-camera.x)>viewWidth/2+60 || Math.abs(shot.y-camera.y)>viewHeight/2+60) continue;
      if(shot.kind==="district"){districtPixel(shot);continue;}
      if(shot.kind==="basic"||shot.kind==="piercer"){drawBossBasic(shot);continue;}
      if(shot.kind==="ore"){drawOre(shot.x,shot.y,"#9ffaff",5);continue;}
      if(shot.kind==="hair"){drawNeedle(shot);continue;}
      if(shot.kind==="spit"){drawSpit(shot);continue;}
      if (shot.kind === "violet" || shot.kind === "magenta") {
        drawDragonFire(shot);
        continue;
      }
      if (shot.kind === "head" && enemyArt.trinity) {
        const sx = [136,371,645][shot.face];
        ctx.save();
        ctx.translate(shot.x,shot.y);
        ctx.rotate((3.5-shot.life)*4*(shot.face===1 ? -1 : 1));
        ctx.beginPath();
        ctx.ellipse(0,0,22,26,0,0,Math.PI*2);
        ctx.clip();
        ctx.drawImage((run.ex?enemyArt.trinityEx:enemyArt.trinity).image,sx,278,246,337,-22,-26,44,52);
        ctx.restore();
        pixelRing(shot.x,shot.y,24,"#ffab49",3);
        continue;
      }
      if (shot.kind === "antler") {
        drawAntler(shot);
        continue;
      }
      pixelShot(shot, shot.kind, Math.round(shot.radius / 2.5));
    }
    });
    if(showEffects)for (const spark of run.particles) {
      ctx.globalAlpha = Math.min(1, spark.life * 3);
      ctx.fillStyle = spark.color;
      ctx.fillRect(spark.x, spark.y, 3, 3);
    }
    ctx.globalAlpha = 1;
    const veil=run.enemies.find(e=>e.cast?.kind==="veil");
    if(veil)drawVeil(veil.cast,leadHero());
    });
    if(bossArts.active())effectsPass(()=>outlined(()=>bossArts.paint(true,camera,viewWidth,viewHeight)));
    if(overlord.active())effectsPass(()=>overlord.paint(true,camera,viewWidth,viewHeight));
    // Shots from the hidden wardens stay above the hero's own auras.
    if(underground()?.depth?.kind===4)crypt.paint(underground().depth,true);
    if(signal)drawSignal(signal,camera,viewWidth,viewHeight);
    if(run.partner)drawPartner();else drawPlayer(run.player);
    if(run.op)marchCompass(run.op,run.player);
    if(run.finale){drawClean(run.player);if(run.partner)drawClean(run.partner)}
    if(run.player.bound>0)for(let j=-1;j<=1;j++){
      pixelLine(run.player.x-16,run.player.y+j*8-4,run.player.x+16,run.player.y+j*8+3,"#351940",6);
      pixelLine(run.player.x-16,run.player.y+j*8-4,run.player.x+16,run.player.y+j*8+3,"#cb77fb",2);
    }
    if(!run.partner&&(fullHud()||run.player.hp<run.player.maxHp*.7)){
    const barX = run.player.x - 15;
    const barY = run.player.y - 32;
    ctx.fillStyle = "#10191bd9";
    ctx.fillRect(barX - 1, barY - 1, 32, 5);
    ctx.fillStyle = "#f597a6";
    ctx.fillRect(barX, barY, 30 * run.player.hp / run.player.maxHp, 3);
    }
  }
  ctx.restore();
}
function drawFrameEdges(camera){
  const shade = ctx.createRadialGradient(width / 2, height / 2, Math.min(width,height) * .22, width / 2, height / 2, Math.max(width,height) * .71);
  shade.addColorStop(0, "#0a141600");
  shade.addColorStop(1, "#080f1426");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
  if(run?.morph||run?.intercept||run?.fall||run?.labIntro>0||run?.release||run?.exam?.question||run?.wyrms?.merge!=null)return;
  if(run && (mode==="playing" || coop.watching && run.playing)){drawEncounter(camera);drawChain();if(run.duelIntro>0)drawDuelIntro(camera);}
}

const eventHud=document.getElementById("incident");
function showIncident(ev){
  eventHud.hidden=!ev||ev.paused;
  if(eventHud.hidden)return;
  const [name,desc]=incidents[ev.id];
  const text=name+" "+Math.ceil(ev.left)+"秒 ｜ "+desc;
  if(eventHud.textContent!==text)eventHud.textContent=text;
}
function frame(now) {
  if(dispatch.active){dispatch.frame(Math.min(.05,(now-lastTime)/1000));lastTime=now;requestAnimationFrame(frame);return}
  if(siege.live){lastTime=now;requestAnimationFrame(frame);return}
  if(!coop.watching)showIncident(mode==="playing"?run?.incident:null);
  if(!coop.watching)showEvade(run?.player,mode==="playing");
  showStick();
  const dt = Math.min(.034, (now - lastTime) / 1000);
  lastTime = now;
  const feedback=run&&impactStates.get(run);
  const remaining=feedback?feedback.until-now:0;
  if(silenced&&(mode!=="playing"||!feedback||now>=feedback.quiet))quietMix(false);
  if(mode==="playing"&&!saga.hold()&&!onigiri.stage(dt)&&(!ui.research.open||run.partner)&&remaining<=0){
    if(feedback?.finish){feedback.finish=false;finish(true)}
    else update((run.slowEnd>run.t?.38:1)*(feedback?.until?Math.min(dt,-remaining/1000):dt));
  }
  if(coop.watching)drawRemote(now);
  else if(!saga.active)draw(now/1000);
  if(coop.hosting){sendTeamHud(now);sendWorld(now)}
  requestAnimationFrame(frame);
}

function fromBase64(text) {
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text);
  const raw=atob(text),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return bytes;
}

async function passwordKey(password) {
  // The salt is the first 16 bytes of enemy-art.js. The pictures' own files hang on this key too.
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: fromBase64(artSalt), iterations: 310000 },
    material, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
}

function flashSprite(source, color) {
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  const brush = canvas.getContext("2d");
  brush.drawImage(source,0,0);
  brush.globalCompositeOperation = "source-atop";
  brush.fillStyle = color;
  brush.fillRect(0,0,canvas.width,canvas.height);
  return canvas;
}

// Everything the pictures' pack holds, from art-pack.js.
function receiveArt({art,faces,trident,coop:secret,secrets}) {
  eight.receive(faces);
  crypt.trident.src=trident;
  coop.secret=secret;
  useArt(art,secrets);
}
function receiveTrack(name,url) {
  if(name==="finale"){if(finaleUrl)URL.revokeObjectURL(finaleUrl);finaleUrl=url}
  else if(name==="crypt"){if(cryptTrackUrl)URL.revokeObjectURL(cryptTrackUrl);cryptTrackUrl=url}
  else if(name==="polar"){if(polarUrl)URL.revokeObjectURL(polarUrl);polarUrl=url}
  else{if(minceUrl)URL.revokeObjectURL(minceUrl);minceUrl=url}
  syncMusic();
}
function useArt(art,secrets) {
  enemyArt=art;
  enemyArt.player.hit = flashSprite(enemyArt.player.image, "#fff8e6a8");
  enemyArt.player.toxic = flashSprite(enemyArt.player.image, "#b7ff688c");
  prepareFuseCry(secrets);
  siegeMusic.unlock(secrets);
  saga.unlock(secrets);
  yopippi.unlock(secrets);
  overlord.unlock(secrets);
  siegeAvatar.unlock(secrets);
}

// The whole of enemy-art.js at once: the way in when the packs cannot be used.
async function readEnemyArt(key, pack) {
  const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: pack.subarray(16, 28) }, key, pack.subarray(28));
  const underground=await eight.unlock(key);
  crypt.trident.src=underground.trident;
  if(cryptTrackUrl)URL.revokeObjectURL(cryptTrackUrl);
  cryptTrackUrl=URL.createObjectURL(new Blob([fromBase64(underground.track)],{type:"audio/ogg"}));
  coop.secret = new Uint8Array(await crypto.subtle.digest("SHA-256",decrypted));
  const artwork = JSON.parse(new TextDecoder().decode(decrypted));
  const angelSecrets=["angel"+Array.from(coop.secret).join(),artwork.minceTrack+artwork.polarTrack+artwork.finaleTrack].map(s=>new TextEncoder().encode(s));
  if(minceUrl)URL.revokeObjectURL(minceUrl);
  minceUrl=URL.createObjectURL(new Blob([fromBase64(artwork.minceTrack)],{type:"audio/mpeg"}));
  delete artwork.minceTrack;
  if(polarUrl)URL.revokeObjectURL(polarUrl);
  polarUrl=URL.createObjectURL(new Blob([fromBase64(artwork.polarTrack)],{type:"audio/mpeg"}));
  delete artwork.polarTrack;
  if(finaleUrl)URL.revokeObjectURL(finaleUrl);
  finaleUrl=URL.createObjectURL(new Blob([fromBase64(artwork.finaleTrack)],{type:"audio/mpeg"}));
  delete artwork.finaleTrack;
  const entries = await Promise.all(Object.entries(artwork).map(async ([id, { crop, png }]) => {
    const image = new Image();
    const url = URL.createObjectURL(new Blob([fromBase64(png)], { type: ["hydra","tank"].includes(id)?"image/webp":"image/png" }));
    try {
      image.src = url;
      await image.decode();
      if (id === "trinity") {
        // Key out the white backdrop once at load time.
        const art = document.createElement("canvas");
        art.width = image.width;
        art.height = image.height;
        const brush = art.getContext("2d");
        brush.drawImage(image, 0, 0);
        const pixels = brush.getImageData(0,0,art.width,art.height);
        const data = pixels.data;
        for (let i=0; i<data.length; i+=4) {
          const white = Math.min(data[i],data[i+1],data[i+2]);
          if (white > 235) data[i+3] = Math.min(data[i+3], (255-white)*13);
        }
        brush.putImageData(pixels,0,0);
        return [id, {image:art, crop}];
      }
      return [id, { image, crop }];
    } finally {
      URL.revokeObjectURL(url);
    }
  }));
  useArt(Object.fromEntries(entries),angelSecrets);
  prepareAngelTrack(angelSecrets);
}

async function entryStorage(mode, operation) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open("moriyabaiwa-admission", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("entry");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction("entry", mode);
      const request = operation(transaction.objectStore("entry"));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

function entryStatus(message) {
  ui["entry-status"].textContent = message;
  ui["entry-status"].hidden = !message;
}

// The title opens at once. The pictures arrive behind it.
function admit(key,seed,remembered) {
  intro();
  artPack.enter(key,seed,found=>{
    if(remembered())entryStorage("readwrite",store=>store.put(found,"seed")).catch(()=>{});
  },async()=>{
    // The stored key no longer fits the pictures.
    await entryStorage("readwrite",store=>store.clear()).catch(()=>{});
    ui["forget-entry"].hidden=true;
    setMode("gate");
    ui["gate-error"].textContent="敵画像を開けませんでした。もう一度パスワードを入力してください。";
    ui["gate-error"].hidden=false;
  });
}
async function restoreEntry() {
  await titleReady;
  try {
    const [key,seed] = await Promise.all(["key","seed"].map(name=>entryStorage("readonly", store => store.get(name))));
    if (!key){artPack.eightFile().catch(()=>{});return}
    ui["forget-entry"].hidden = false;
    admit(key,seed,()=>!ui["forget-entry"].hidden);
  } catch {
    // If local storage is unavailable, manual entry still works.
  } finally {
    ui.enter.disabled = false;
  }
}
// The title uses parts of files that come after this one.
const titleReady=new Promise(done=>addEventListener("DOMContentLoaded",done,{once:true}));

ui["gate-form"].addEventListener("submit", async event => {
  event.preventDefault();
  if (ui.enter.disabled) return;
  const input = ui.password;
  const password = input.value;
  const remember = ui["remember-entry"].checked;
  ui.enter.disabled = true;
  ui["gate-error"].hidden = true;
  try {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
    const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
    if (hash !== gateHash) {
      ui["gate-error"].textContent = "パスワードが違います。";
      ui["gate-error"].hidden = false;
      input.select();
      return;
    }
    const key = await passwordKey(password);
    input.value = "";
    entryStatus("");
    if (remember) {
      try {
        await entryStorage("readwrite", store => store.put(key, "key"));
        ui["forget-entry"].hidden = false;
      } catch {
        entryStatus("このブラウザでは入場を記憶できませんでした。");
      }
    }
    admit(key,null,()=>remember&&!ui["forget-entry"].hidden);
  } catch {
    ui["gate-error"].textContent = "パスワードを確認できませんでした。HTTPS またはローカルで開いてください。";
    ui["gate-error"].hidden = false;
  } finally {
    ui.enter.disabled = false;
  }
});

ui["forget-entry"].addEventListener("click", async () => {
  const forget = ui["forget-entry"];
  forget.disabled = true;
  ui.start.disabled = ui.five.disabled = ui.seven.disabled = ui.fifteen.disabled = ui.endless.disabled = true;
  try {
    await entryStorage("readwrite", store => store.clear());
    artPack.leave();
    clearMusic();
    coop.secret=null;
    enemyArt = {};
    forget.hidden = true;
    ui["remember-entry"].checked = false;
    ui["gate-error"].hidden = true;
    setMode("gate");
    ui.password.focus();
  } catch {
    entryStatus("入場の記憶を解除できませんでした。もう一度お試しください。");
  } finally {
    forget.disabled = false;
    ui.start.disabled = ui.five.disabled = ui.seven.disabled = ui.fifteen.disabled = ui.endless.disabled = false;
  }
});

ui.start.addEventListener("click", () => startGame(false));
prepareStarters();
initOrders();
initResearch();
chooseTier("normal");
for(const b of ui.difficulty.children)b.onclick=()=>{chooseTier(b.value);intro()};
ui.five.addEventListener("click",()=>startGame(false,resolveStarter(),null,300));
ui.seven.addEventListener("click",()=>startGame(false,resolveStarter(),null,420));
ui.fifteen.addEventListener("click",()=>startGame(false,resolveStarter(),null,900));
ui.endless.addEventListener("click", () => startGame(true));
ui.pause.addEventListener("click", pauseGame);
ui.sound.addEventListener("click", async () => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  soundWanted = !soundWanted;
  if (soundWanted) {
    audio ??= new Audio();
    try { await audio.resume(); }
    catch { soundWanted = false; return; }
  }
  sound = soundWanted;
  writeFlag("ussr-sound",sound);
  if(audio)enableSamples();
  showSound();
  playTone(540);
});
function showSound(){
  ui.sound.textContent = "効果音 "+(soundWanted?"ON":"OFF");
  ui.sound.setAttribute("aria-pressed", String(soundWanted));
}
showSound();
for(const source of [ui.bgm,ui.sound]){
  const copy=mirrorSwitch(source);copy.classList.add("switch");ui.policy.parentElement.append(copy);
}
ui.policy.parentElement.append(button("音量・表示設定","tool",openSettings));
ui["timed-fold"].onclick=()=>{
  const open=ui["timed-fold"].closest(".timed").classList.toggle("open");
  ui["timed-fold"].setAttribute("aria-expanded",String(open));
};
async function wakeSound(){
  if(sound||!soundWanted)return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if(!Audio)return;
  audio ??= new Audio();
  try{await audio.resume()}catch{return}
  if(sound||!soundWanted||audio.state!=="running")return;
  sound=true;enableSamples();
}
for(const kind of ["pointerup","keydown"])window.addEventListener(kind,wakeSound,true);

window.addEventListener("keydown", event => {
  if(["Space","ShiftLeft","ShiftRight"].includes(event.code)&&(mode==="playing"||coop.watching)&&!ui.research.open){
    event.preventDefault();if(!event.repeat)pressEvade();return;
  }
  if (event.code in vectors && (mode === "playing" || coop.watching)) {
    event.preventDefault();
    keys.add(event.code);
  }
  if (event.repeat) return;
  if(coop.watching)return;
  if(event.code==="KeyJ"&&run?.op&&!document.querySelector("dialog[open]")){if(mode==="playing")pauseGame();if(mode==="pause")openJournal();return}
  if (event.code === "Escape" || event.code === "KeyP") pauseGame();
  if (mode === "upgrade" && /^Digit[1-4]$/.test(event.code)) chooseUpgrade(Number(event.code.at(-1)) - 1);
});
window.addEventListener("keyup", event => keys.delete(event.code));
window.addEventListener("blur", () => {
  keys.clear();
  pointer = undefined;
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && mode === "playing") pauseGame();
});

ui.field.addEventListener("pointerdown", event => {
  if (mode !== "playing" || pointer) return;
  pointer = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY };
  ui.field.setPointerCapture(event.pointerId);
});
ui.field.addEventListener("pointermove", event => {
  if (pointer?.id !== event.pointerId) return;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
});
for (const kind of ["pointerup", "pointercancel", "lostpointercapture"]) {
  ui.field.addEventListener(kind, event => {
    if (pointer?.id === event.pointerId) pointer = undefined;
  });
}
window.addEventListener("resize", resize);
if(window.ResizeObserver)new ResizeObserver(resize).observe(ui.field);
function trackDisplayScale(){
  matchMedia("(resolution: "+window.devicePixelRatio+"dppx)").addEventListener("change",()=>{
    resize();trackDisplayScale();
  },{once:true});
}
trackDisplayScale();
resize();
requestAnimationFrame(frame);
setupCoop();
restoreEntry();
