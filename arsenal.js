"use strict";

// Transparent 24px starter sprites. One character represents one pixel.
const weaponPixels = {
  sword: [
    ".....................kk.",
    "..................kkkwwk",
    ".................kwwwwsk",
    "................kwwwbssk",
    "...............kwwwbssk.",
    "..............kwwwbassk.",
    ".............kwwwbasssk.",
    "............kwwwbasssk..",
    "...........kwwwbasssk...",
    "...kkk....kwwwbasssk....",
    "..klllk..kwwwbasssk.....",
    "..kylyk.kwwwbasssk......",
    "..kdylykwwwbasssk.......",
    "...kdylywwbasssk........",
    "....kdywRdasssk.........",
    ".....kdRRRdssk..........",
    "....kRrdRRdskk..........",
    "...kRrrrdddyklk.........",
    ".kkRrrrrkdylylk.........",
    "kyyrrrrk.kdyylk.........",
    "kywyrrk...kdyyk.........",
    ".kyyyk.....kddk.........",
    "..kyyk......kk..........",
    "...kk..................."
  ],
  crystal: [
    "............k...........",
    "...........ksk..........",
    "..........kwask.....k...",
    ".........kwaassk...kyk..",
    "........kwwaaassk..kyk..",
    ".......kwwwaaassskkywyk.",
    "......kwwwaaaaassskkyk..",
    ".....kwwwwaaaaasssskyk..",
    "....kwwwccwwwaaassssk...",
    "....kccccwaaawwwbbbbk...",
    "....kccccwaaaaaabbbbk...",
    "...kbccccwaaaaabbbbk....",
    "...kccccwaaaaaabbbbk....",
    "...kccccwaaaaaabbbbk....",
    "...kccccaaaaaabbbbk.....",
    "...kkcccsssaaabbaak.....",
    "..kykkcccsssssaabbk.....",
    "..kyk.kccssssbbbbk......",
    ".kywyk.kcssssbbbk.......",
    "..kyk..kccsssbbk........",
    "..kyk...kcssbbk.........",
    "...k.....kssbk..........",
    "..........kbk...........",
    "...........k............"
  ],
  axe: [
    "......k.................",
    ".....kwkkk..............",
    "....kwwwsskk......kkk...",
    "...kwwwwwbssk....kyddk..",
    "..kwwwwwbbbssk..kydddk..",
    "..kwwwwbbbbbbskkyddddk..",
    "...kwwbbbbbbbbssddddk...",
    "....kbbbbbbbbbbsssdk....",
    ".....ksbbbyRRbbbbsssk...",
    "......kkkbyRwRbbbbbbsk..",
    ".........kkyRRRbbbbbbsk.",
    ".........kydyRRbbbbbswk.",
    ".......kkydddyyybbbsawk.",
    "......kyRrrddkyybbaaawk.",
    "......kRyrrdkkbbbaaaawk.",
    ".....kRrryrk.kbbaaaaawk.",
    "....kRrrrryk.ksaaaaawak.",
    "...kRrrrrkk...kaaaawak..",
    ".kkRrrrrk.....kaawwak...",
    "klRrrrrk......kwwkkk....",
    ".klrrrk........kk.......",
    ".krlrk..................",
    "..kklk..................",
    "....k..................."
  ],
  bow: [
    "....kkkkk............kk.",
    "..kklllllkk.......kkkwwk",
    ".kyyyyyyyllkk...kkwwwcck",
    ".kddddddddyllkkkwwcccck.",
    "..kkkakkkkddyllkkkcccck.",
    ".....kak..kkddRRlykccck.",
    "......kak...kkRRydwkck..",
    ".......kak....kyRwdkk...",
    "........kak..kykwRRdk...",
    ".........kakkykwkRRRk...",
    "..........kaykwk.kRRlk..",
    "..........kyawk...kylk..",
    ".........kykwak...kdylk.",
    ".....k..kykwkkak...kylk.",
    "....kRkkykwk..kak..kydlk",
    "..kkRRkyywk....kak.kdylk",
    ".kRRRRyywk......kak.kylk",
    "kRRRRRyrk........kakkylk",
    "kRRRRyrrrk........kakylk",
    "kRRRyrrrrk.........kaylk",
    "kRRyrrrrk...........kydk",
    "kRyrrrrk............kydk",
    ".kkkrrk.............kddk",
    "....kk...............kk."
  ],
  scythe: [
    ".........kk.............",
    "........kllkkk..........",
    ".........kkllykk........",
    "...........kkllyk.......",
    ".............kklyk......",
    "...............kllk.....",
    "................kylk....",
    ".................kylk...",
    ".................kyldk..",
    ".................kdylk..",
    "..................kyydk.",
    ".....k............kyydk.",
    "....kyk...........kyydk.",
    "...klyyk.........kdyydk.",
    "..kdylyykkk....kkdyyydk.",
    "...kdylydddkkkkddyyyydk.",
    "....klyydyyyydddyylyddk.",
    "...klyydylllyyyyllyddk..",
    "..klyyddyyyyllllyyddk...",
    ".klyydkkdddyyyyyyddk....",
    "klyydk..kkkdddddddk.....",
    "kyydk......kkkkkkk......",
    ".kdk....................",
    "..k....................."
  ],
  hammer: [
    "..........k.............",
    ".........klk............",
    "........klylkk..........",
    ".......klywyllk.........",
    "......klyyyyyylk........",
    ".....klyyyyyyyddk.......",
    "....klwyyyyyyddk........",
    "...klwyyyyyyddk.........",
    "..klwyyyyyyddk..........",
    ".klwyyyyyyddk...........",
    "kllyyyyyyddlk...........",
    ".kdlyyyyddyylk..........",
    "..kdlyyddkdyylk.........",
    "...kdlddk.kdyylk........",
    "....kddk...kdyylk.......",
    ".....kk.....kdyylk......",
    ".............kdyylkk....",
    "..............kdyyldk...",
    "...............kdydllk..",
    "................kdyllk..",
    ".................klyylk.",
    "..................kdyyyk",
    "...................kdyyk",
    "....................kkk."
  ],
  cross: [
    ".........kk.............",
    "........kllkkk..........",
    "........klyllykk........",
    ".......klywylllyk.......",
    "......klyyyyyyllyk......",
    ".....klyyyyyyyddllk.....",
    "....klwyyyyyyddkkylk....",
    "...klwyyyyyyddk..kylk...",
    "..klwyyyyyyddk...kyldk..",
    ".klwyyyyyyddk....kdylk..",
    "kllyyyyyyddlk.....kyydk.",
    ".kdlyyyyddyylk....kyydk.",
    "..kdlyyddkdyylk...kyydk.",
    "...kdlddk.kdyylk.kdyydk.",
    "..kdyddykkkkdyylkdyyydk.",
    "...kdylydddkkdyylyyyydk.",
    "....klyydyyyyddyyllyddk.",
    "...klyydylllyyydyylddk..",
    "..klyyddyyyylllldydllk..",
    ".klyydkkdddyyyyyydyllk..",
    "klyydk..kkkdddddddlyylk.",
    "kyydk......kkkkkkkkdyyyk",
    ".kdk...............kdyyk",
    "..k.................kkk."
  ],
  swordGold: [
    ".....................kk.",
    "..................kkkwwk",
    "....k............kwwwwyk",
    "...kyk..........kwwwdyyk",
    "...kyk.........kwwwdyyk.",
    "..kywyk.......kwwwdlyyk.",
    "...kyk.......kwwwdlyyyk.",
    "...kyk......kwwwdlyyyk..",
    "....k......kwwwdlyyyk...",
    "...kkk....kwwwdlyyyk....",
    "..klllk..kwwwdlyyyk.....",
    "..kylyk.kwwwdlyyyk......",
    "..kdylykwwwdlyyyk.......",
    "...kdylywwdlyyyk........",
    "....kdywRdlyyyk.........",
    ".....kdRRRdyyk.....k....",
    "....kRrdRRdykk....kyk...",
    "...kRrrrdddyklk...kyk...",
    ".kkRrrrrkdylylk..kywyk..",
    "kyyrrrrk.kdyylk...kyk...",
    "kywyrrk...kdyyk...kyk...",
    ".kyyyk.....kddk....k....",
    "..kyyk......kk..........",
    "...kk..................."
  ],
  crystalGold: [
    "............k...........",
    "...........kyk..........",
    "....k.....kwlyk.....k...",
    "...kyk...kwllyyk...kyk..",
    "...kyk..kwwlllyyk..kyk..",
    "..kywykkwwwlllyyykkywyk.",
    "...kykkwwwlllllyyykkyk..",
    "...kykwwwwlllllyyyykyk..",
    "....kwwwRRwwwlllyyyyk...",
    "....kRRRRwlllwwwddddk...",
    "....kRRRRwllllllddddk...",
    "...kdRRRRwlllllddddk....",
    "...kRRRRwllllllddddk....",
    "...kRRRRwllllllddddk....",
    "...kRRRRllllllddddk.....",
    "...kkRRRyyylllddllkk....",
    "..kykkRRRyyyyyllddkyk...",
    "..kyk.kRRyyyyddddkkyk...",
    ".kywyk.kRyyyydddkkywyk..",
    "..kyk..kRRyyyddk..kyk...",
    "..kyk...kRyyddk...kyk...",
    "...k.....kyydk.....k....",
    "..........kdk...........",
    "...........k............"
  ],
  axeGold: [
    "......k.................",
    ".....kwkkk..............",
    "....kwwwyykk......kkk...",
    "...kywwwwdyyk....kyddk..",
    "..kwywwwdddyyk..kydddk..",
    "..kywywddddddykkyddddk..",
    "...kywddddddddyyddddk...",
    "...kyddddddddddyyydk....",
    "....kkydddyRRddddyyyk...",
    "......kkkdyRwRddddddyk..",
    ".........kkyRRRddddddyk.",
    ".........kydyRRdddddywk.",
    ".......kkydddyyydddylwk.",
    "......kyRrrddkyyddlllwk.",
    "......kRyrrdkkdddllllwk.",
    ".....kRrryrk.kddlllllwk.",
    "....kRrrrryk.kyllllywlk.",
    "...kRrrrrkk...kllllylk..",
    ".kkRrrrrk.....kllwywyk..",
    "klRrrrrk......kwwkkyk...",
    ".klrrrk........kk.kyk...",
    ".krlrk.............k....",
    "..kklk..................",
    "....k..................."
  ],
  bowGold: [
    "....kkkkk............kk.",
    "..kklllllkk.......kkkwwk",
    ".kyyyyyyyllkk...kkwwwRRk",
    ".kddydddddyllkkkwwRRRRk.",
    "..kkylkkkkddyllkkkRRRRk.",
    "..kywylk..kkddRRlykRRRk.",
    "...kykklk...kkRRydwkRk..",
    "...kyk.klk....kyRwdkk...",
    "....k...klk..kykwRRdk...",
    ".........klkkykwkRRRk...",
    "..........klykwk.kRRlk..",
    "..........kylwk...kylk..",
    ".........kykwlk...kdylk.",
    ".....k..kykwkklk...kylk.",
    "....kRkkykwk..klk..kydlk",
    "..kkRRkyywk....klk.kdylk",
    ".kRRRRyywk......klkykylk",
    "kRRRRRyrk........klykylk",
    "kRRRRyrrrk.......kywyylk",
    "kRRRyrrrrk........kylylk",
    "kRRyrrrrk.........kykydk",
    "kRyrrrrk...........kkydk",
    ".kkkrrk.............kddk",
    "....kk...............kk."
  ]
};
const weaponTiles = new Map();
function weaponTile(id, evolved) {
  const key = !evolved ? id : ["scythe","hammer"].includes(id) ? "cross" : id+"Gold";
  if (weaponTiles.has(key)) return weaponTiles.get(key);
  const colors = {k:"#140f20", w:"#fffef4", a:"#a3efff", s:"#679dcb", b:"#34528e",
    c:"#44bdfb", y:"#ffc230", l:"#fff09a", d:"#b96920", R:"#ff5741", r:"#a82139"};
  const tile=document.createElement("canvas");
  tile.width=tile.height=24;
  const pen=tile.getContext("2d");
  weaponPixels[key].forEach((row,y)=>{
    for(let x=0;x<24;x++){
      if(row[x]===".") continue;
      pen.fillStyle=colors[row[x]];
      pen.fillRect(x,y,1,1);
    }
  });
  weaponTiles.set(key,tile);
  return tile;
}

function drawWeapon(id,up,size) {
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(weaponTile(id,up),-size/2,-size/2,size,size);
}

const starterPairs = {
  axe: {attack:"伐採斧",support:"研ぎ石",evolution:"赤鋼の断裂",
    attackEffect:"正面の狭い範囲に高威力の斬撃。Lvで威力と射程が上昇",
    supportEffect:"斧の威力が20%ずつ上がる",effect:"斧を振り下ろし、地割れが扇状に広がる"},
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

workshop.push(
  {id:"cold",attack:"寒波",support:"防寒手袋",evolution:"永久凍土",
   attackEffect:"自分から氷の衝撃波を放ち、敵を減速",supportEffect:"凍傷の持続時間を12%ずつ短縮",effect:"半径210の氷の衝撃波。減速が3秒続く"},
  {id:"coil",attack:"放電コイル",support:"変圧器",evolution:"送電網",
   attackEffect:"自分から近くの敵へ同時に放電。Lvで対象数が増加",supportEffect:"雷とコイルの威力が10%ずつ上昇",effect:"周囲の最大10体に直接放電し、敵同士も電流でつなぐ"}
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
  const {cold,coil,ration}=p.gear;
  if(cold.attack && ready("cold",3.2-.2*cold.attack)){
    run.effects.push({move:"cold",up:cold.evolved,x:p.x,y:p.y,radius:cold.evolved?210:95+cold.attack*9,life:.65,hits:new Set()});
  }
  for(const wave of run.effects) if(wave.move==="cold"){
    const r=iceRadius(wave);
    cancelSmallShots(wave,shot=>{
      const d=distance(wave,shot);
      return d<=r+shot.radius && d>=r-shot.radius-28;
    });
    wave.hits ||= new Set();
    for(const e of enemies){
      const d=distance(wave,e);
      if(wave.hits.has(e)||d>r+e.type.size||d<r-e.type.size-28)continue;
      wave.hits.add(e);
      e.slow=Math.max(e.slow||0,wave.up?3:1.25);
      hitEnemy(e,9*cold.attack);
    }
  }
  if (!nearest) return;
  const range=coil.evolved?260:165+coil.attack*9;
  if(coil.attack && distance(p,nearest)<=range && ready("coil",2.25)){
    const targets=enemies.filter(e=>e.hp>0 && distance(e,p)<=range)
      .sort(byDistance).slice(0,coil.evolved?10:coil.attack+1);
    const discharge={};
    targets.forEach((target,order)=>{
      cancelAlong(discharge,p.x,p.y,8,target.x,target.y);
      run.effects.push({move:"coil",up:coil.evolved,endpoint:target,range,order,life:.85});
      hitEnemy(target,(9+6*coil.attack)*(1+.1*coil.support));
    });
    if(coil.evolved){
      const angle=e=>Math.atan2(e.y-p.y,e.x-p.x);
      targets.sort((a,b)=>angle(a)-angle(b));
      targets.forEach((source,order)=>{
        const endpoint=targets[(order+1)%targets.length];
        if(source!==endpoint && (targets.length>2||order===0) && distance(source,endpoint)<155){
          cancelAlong(discharge,source.x,source.y,8,endpoint.x,endpoint.y);
          run.effects.push({move:"coil",up:true,source,endpoint,range,order,life:.85});
        }
      });
    }
  }
  const id=p.weapon;
  if(!p.skills[0].attack || !starterPairs[id] || p.timers.starter>0) return;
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
    run.effects.push({move:id,x:center.x,y:center.y,aim,half,radius,up,life:axe&&up?riftLife:.34});
    cancelSmallShots(hit,shot=>{
      const d=distance(center,shot),dx=shot.x-p.x,dy=shot.y-p.y;
      const along=dx*Math.cos(aim)+dy*Math.sin(aim);
      const across=Math.abs(dy*Math.cos(aim)-dx*Math.sin(aim));
      return (d<=radius+shot.radius && (hammer || along>=Math.cos(half)*d-shot.radius)) ||
        (axe&&up&&d<=reach*riftLength+shot.radius&&along>=0&&across*Math.cos(riftHalf)-along*Math.sin(riftHalf)<=shot.radius);
    });
    for(const e of enemies){
      if(hit.has(e)||e.hp<=0) continue;
      const dx=e.x-p.x,dy=e.y-p.y;
      const along=dx*Math.cos(aim)+dy*Math.sin(aim);
      const across=Math.abs(dy*Math.cos(aim)-dx*Math.sin(aim));
      const d=distance(center,e);
      const cone=d<=radius+e.type.size && (hammer || along>=Math.cos(half)*d-e.type.size*.5);
      const fissure=axe&&up&&d<=reach*riftLength+e.type.size&&along>=0&&across*Math.cos(riftHalf)-along*Math.sin(riftHalf)<=e.type.size;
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
  for(const side of [-1,1]){
    pixelLine(-8,side*5,-35,side*9,edge,2);
    plot(-42,side*9,6,2,"#fffdd5");
  }
  if(b.gold) for(const side of [-1,1]){
    pixelLine(4,0,-19,side*14,"#ff943d",4);
    pixelLine(4,0,-15,side*10,"#fff8af",2);
  }
  plot(-15,0,34,5,"#242138");
  plot(-14,0,31,2,"#fff1bc");
  for(let i=0;i<4;i++){
    plot(-27-i*2,0,3,3+i*2,edge);
    plot(5-i*2,0,3,3+i*2,i<2?"#fffddb":edge);
  }
  ctx.restore();
}

const riftLife=.62, riftLength=2.45;
const riftHalf=Math.PI/4;

function drawAxeRift(e){
  const age=riftLife-e.life-.10;
  if(age<=0)return;
  const front=Math.min(1,age/.21),reach=riftLength*e.radius;
  ctx.save();
  ctx.translate(Math.round(e.x),Math.round(e.y));
  const segments=[];
  // Seven radial faults, with staggered forks between adjacent rays.
  for(let j=-3;j<=3;j++){
    const a=e.aim+j*riftHalf/3, u=Math.cos(a),v=Math.sin(a);
    const point=(d,w)=>[d*u-w*v,d*v+w*u];
    let last=point(12,0);
    for(let k=1;k<=Math.ceil(front*14);k++){
      const d=12+(reach-12)*Math.min(k/14,front);
      const shift=Math.sin(k*19.4+j*8.2)*Math.min(11,d*.068);
      const next=point(d,shift);
      const thick=(j===0?20:14)-Math.floor(k*.4);
      segments.push([last,next,thick]);
      if(k>3 && (k+j)%2===0){
        const side=j===3?-1:j===-3?1:k%4<2?1:-1;
        const fork=point(d-6,shift+side*d*.075);
        segments.push([next,fork,8],[fork,point(d+6,shift+side*d*.12),5]);
      }
      last=next;
    }
    if(front<1)impactRays(...last,6,front*.6,"#ff8925",4,a);
  }
  ctx.globalAlpha=Math.min(1,e.life/.22);
  for(const [scale,color] of [[1.4,"#201622"],[1,"#812536"],[.66,"#ed4919"],[.35,"#ffa52f"],[.17,"#fff0a5"]]){
    if(scale<.2&&age>.32)continue;
    for(const [a,b,w] of segments)pixelLine(...a,...b,color,Math.max(2,Math.round(w*scale)));
  }
  for(let i=0;i<38;i++){
    const f=.22+.76*((i*.618)%1),t=(age-.21*f)/.32;
    if(t<=0||t>=1)continue;
    const a=e.aim+riftHalf*Math.sin(i*22.7),d=reach*f+12*t;
    const x=Math.cos(a)*d,y=Math.sin(a)*d-96*t*(1-t);
    plot(x,y,7,7,"#312133");plot(x,y-2,5,3,"#ec732b");
  }
  ctx.restore();
}

function drawArsenal(e) {
  if(e.move==="axe" && e.up)return drawChop(e);
  if(e.move==="cold" || e.move==="pressure" || e.move==="eruption")return;
  if(e.move==="coil")return drawCircuit(e);
  const t=1-e.life/.34;
  const r=e.radius;
  ctx.save();
  ctx.translate(Math.round(e.x),Math.round(e.y));
  ctx.globalAlpha=Math.min(1,e.life*6);
  if(e.move==="hammer"){
    const edge=e.up?"#ffcc32":"#c42c31";
    const d=r*(1-(1-t)**3);
    impactRays(0,0,d,t,edge,12,.26);
    pixelRing(0,0,d,edge,5);
    pixelRing(0,0,d*.78,"#ffcf42",3);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,x=Math.cos(a)*d,y=Math.sin(a)*d;
      if(e.up && i%2===0) forkFlash(x*.3,y*.3,a,d*.7,"#ff982f");
      pixelLine(x*.24,y*.24,x*.82,y*.82,"#493345",5);
      pixelLine(x*.44,y*.44,x*.7,y*.7,edge,2);
    }
    ctx.translate(0,-30*Math.max(0,1-6*t));
    ctx.rotate(-.65*Math.max(0,1-6*t));
    drawWeapon("hammer",e.up,e.up?60:48);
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
      if(e.up){
        plot(dx*(r-thick-9),dy*(r-thick-9),4,4,axe?"#ffd05c":"#ff598b");
        if(i%7===0) pixelLine(dx*(r+4),dy*(r+4),dx*(r+18),dy*(r+18),"#ffbd45",3);
      }
      if(i%4===0) plot(dx*(r+8+u*6),dy*(r+8+u*6),4,4,axe?"#ffb839":"#ff4757");
    }
    const swing = e.aim+(end*2-1)*e.half;
    impactRays(Math.cos(swing)*r,Math.sin(swing)*r,t*20,t,edge,6,swing);
    ctx.save();
    ctx.translate(Math.cos(swing)*(r-12),Math.sin(swing)*(r-12));
    if (!axe) {
      ctx.rotate(.35*Math.sin(swing));
      drawWeapon("scythe",e.up,e.up?60:48);
    } else {
      ctx.rotate(swing+.72);
      drawWeapon("axe",e.up,40);
    }
    ctx.restore();

  }
  ctx.restore();
}
