"use strict";
// 工区対抗戦: the rules. No drawing, no DOM, no network in this file.
// Each side runs only its own yard; in a duel the sides meet through the squads they launch.
const siege=(()=>{
  const E=siegeEvo;
  // A yard is 23 large plots wide. Solo and 2-on-2 yards are 23 deep; in a 1-on-1 it is twice as deep.
  // It used to be 33 smaller plots for the same ground, so whatever walks covers fewer plots a second (stride).
  const N=23,C=11,BANK=3,stride=.7,STEP=1/20,coreHp=1000,maxLevel=50;
  const at=(x,y)=>y*N+x,X=i=>i%N,Y=i=>Math.floor(i/N),lands={};
  function land(h){
    if(lands[h])return lands[h];
    const cells=N*h,cy=h>>1,inside=(x,y)=>x>=0&&y>=0&&x<N&&y<h,core=at(C,cy);
    const middle=Uint8Array.from({length:cells},(_,i)=>Math.abs(X(i)-C)<=1&&Math.abs(Y(i)-cy)<=1);
    return lands[h]={h,cells,cy,core,inside,inCore:i=>middle[i]===1,
      around:Array.from({length:cells},(_,i)=>[[0,-1],[1,0],[0,1],[-1,0]].filter(([x,y])=>inside(X(i)+x,Y(i)+y)).map(([x,y])=>at(X(i)+x,Y(i)+y))),
      rim:i=>X(i)<1||Y(i)<1||X(i)>N-2||Y(i)>h-2};
  }
  const GROUND=0,ORE=1,PADDY=2,ROCK=3,STONE=4,COAL=5,WATER=6,RAIL=7;
  const blocked=k=>k>0&&k!==RAIL,deposit=k=>k===ORE||k===PADDY||k===STONE||k===COAL;

  // key: the letter that picks it. need: the study that unlocks it. on: the ground it digs, two plots away with a rail between.
  const kinds={
    mine:{name:"ジェム採掘機",cost:60,hp:120,on:ORE,time:1.5,note:"ジェムの鉱脈の上下左右に、くっつけて置く。1つの鉱脈に4基まで"},
    relay:{name:"索道塔",cost:45,hp:110,time:1.5,note:"荷を運ぶ範囲を広げる。施設は範囲の中にだけ建つ"},
    quarry:{name:"石切場",cost:50,hp:120,on:STONE,time:1.5,note:"石の上下左右に、くっつけて置く。切り出した石を砲弾工場へ送る"},
    shells:{name:"砲弾工場",cost:70,hp:150,time:2,note:"石から砲弾を作り、大砲へ配る"},
    cannon:{name:"大砲",cost:70,hp:190,time:2,range:3.5,ammo:"shell",note:"爆発する砲弾で群れを撃つ。砲弾が必要"},
    wall:{name:"防壁",cost:12,hp:340,time:.6,note:"敵を足止めする。なぞって続けて置ける"},
    lab:{name:"研究所",cost:120,hp:150,time:3,note:"研究点を生む。研究そのものは、中央の本部を選んで行う"},
    paddy:{name:"米田",cost:50,hp:100,on:PADDY,time:1.5,note:"湿地の上下左右に、くっつけて置く。米は召喚と、非常時の命令に使う"},
    camp:{name:"召喚炉",cost:110,hp:180,time:3,note:"キャラを召喚する。召喚炉ごとに「軍」「攻め」「守り」の役割を決める"},
    coal:{name:"炭鉱",cost:60,hp:120,on:COAL,time:1.5,any:["arms","electro"],note:"石炭の上下左右に、くっつけて置く。銃弾工場と発電所で使う"},
    rounds:{name:"銃弾工場",cost:100,hp:150,time:2,need:"arms",note:"石と石炭から銃弾を作り、機銃塔へ配る"},
    gun:{name:"機銃塔",cost:90,hp:190,time:2,range:3,ammo:"round",need:"arms",note:"とても速く撃つ。装甲には弱い。銃弾が必要"},
    power:{name:"発電所",cost:130,hp:160,time:3,need:"electro",note:"石炭を燃やして電力をためる"},
    tesla:{name:"電磁塔",cost:160,hp:180,time:3,range:3,need:"electro",note:"電撃が敵から敵へ飛び移り、動きを遅くする。電力を使う"},
    laser:{name:"熱線塔",cost:260,hp:180,time:3,range:4.5,need:"laser",note:"遠くまで届く熱線で、装甲ごと焼く。電力を使う"},
    spikes:{name:"鉄条網",cost:18,hp:160,time:.6,need:"spikes",note:"踏んだ敵を傷つけ、遅くする。なぞって続けて置ける"},
    lamp:{name:"探照灯",cost:80,hp:120,time:2,range:2.5,need:"lamp",note:"まわりの塔の射程を伸ばし、撃つ速さを25%上げる"},
    shield:{name:"結界塔",cost:220,hp:180,time:3,range:3,need:"shield",note:"範囲内の施設への攻撃を、電力で受け止める"},
    altar:{name:"ボス召喚施設",cost:240,hp:380,time:5,need:"boss1",duel:true,single:true,note:"ボスを召喚して相手の工区へ送る。倒されるまで次は召喚できず、倒されたあとも待ち時間がある。1つだけ建つ"},
    magazine:{name:"砲弾庫",cost:80,hp:260,time:2,range:2.5,note:"工場で余った砲弾と銃弾をためておき、範囲の中の弾が足りない大砲と機銃塔へ、近い順に装填する。索道が切れても、たまっている分は配れる"}
  };
  // The rack: four groups, one key each. Pressing it again moves on inside the group.
  const groups={Q:["cannon","gun","tesla","laser","wall","spikes","lamp","shield"],W:["mine","quarry","paddy","coal"],E:["shells","rounds","power","lab","magazine"],R:["relay","camp","altar","raid","feast"]};
  const order=Object.keys(kinds),flat=k=>k==="wall"||k==="spikes",towers=["cannon","gun","tesla","laser"];
  const f=lv=>1+.5*(lv-1);

  // Studies, bought at the headquarters. cost: one number, or one per step; every step adds the same again.
  const studies=[
    {id:"arms",row:"解禁",name:"機銃の配備",cost:40,note:"炭鉱、銃弾工場、機銃塔を解禁"},
    {id:"electro",row:"解禁",name:"全国電化",cost:70,note:"炭鉱、発電所、電磁塔を解禁"},
    {id:"laser",row:"解禁",name:"熱線塔の開発",cost:160,from:"electro",note:"熱線塔を解禁"},
    {id:"spikes",row:"解禁",name:"鉄条網",cost:25,note:"鉄条網を解禁"},
    {id:"lamp",row:"解禁",name:"探照灯",cost:60,note:"探照灯を解禁"},
    {id:"shield",row:"解禁",name:"結界塔",cost:170,from:"electro",note:"結界塔を解禁"},
    {id:"dig",row:"採掘と運搬",name:"近道坑道",cost:[45,120,260],note:"1段階ごとに、採掘と農業が20%速くなる"},
    {id:"rope",row:"採掘と運搬",name:"急行荷役",cost:[40,100,220],note:"1段階ごとに、荷の運ばれる速さが40%上がる"},
    {id:"signal",row:"採掘と運搬",name:"高架索道",cost:[55,160],note:"1段階ごとに、本部と索道塔の範囲が1マス広がる"},
    {id:"soul",row:"採掘と運搬",name:"魂の回収",cost:[60,170],note:"敵を倒すと研究点が入る。1体につき0.15点、2段階で0.3点"},
    {id:"sift",row:"採掘と運搬",name:"選鉱場",cost:[70,180,360],from:"dig",note:"1段階ごとに、ジェム採掘機の産出が15%増える"},
    {id:"terrace",row:"採掘と運搬",name:"棚田",cost:[35,90],note:"1段階ごとに、米田の収穫が35%増える"},
    {id:"works",row:"採掘と運搬",name:"流れ作業",cost:[60,150],note:"1段階ごとに、砲弾工場、銃弾工場、発電所が15%速くなる"},
    {id:"grid",row:"採掘と運搬",name:"大型蓄電池",cost:[60,150],from:"electro",note:"1段階ごとに、発電所にためられる電力が40%増える"},
    {id:"loot",row:"採掘と運搬",name:"戦利品の回収",cost:[50,130],note:"1段階ごとに、敵を倒して入るジェムが50%増える"},
    {id:"school",row:"採掘と運搬",name:"研究員の増員",cost:[60,170],note:"1段階ごとに、本部と研究所の研究点が15%増える"},
    {id:"optics",row:"照準と弾薬",name:"照準鏡",cost:[80,240],note:"1段階ごとに、すべての塔の射程が0.5マス伸びる"},
    {id:"cannon1",row:"照準と弾薬",name:"長い砲身",cost:[35,130],note:"1段階ごとに、大砲の射程が0.5マス伸びる"},
    {id:"powder",row:"照準と弾薬",name:"星鉄の弾薬",cost:[60,110,190,300,450],note:"1段階ごとに、すべての塔の威力が10%上がる"},
    {id:"load",row:"照準と弾薬",name:"速射訓練",cost:[90,210,400],note:"1段階ごとに、すべての塔の撃つ速さが8%上がる"},
    {id:"thrifty",row:"照準と弾薬",name:"節約給弾",cost:[40,110],note:"1段階ごとに、大砲と機銃塔の弾の減りが15%少なくなる"},
    {id:"slug",row:"照準と弾薬",name:"装甲の研究",cost:[80,200],note:"1段階ごとに、装甲のある敵（おにぎり、部長、ボス）への威力が15%上がる"},
    {id:"wall2",row:"工事と守り",name:"鉄筋建築",cost:[50,120,260],note:"1段階ごとに、施設の耐久が25%、防壁と鉄条網は45%上がる"},
    {id:"rush",row:"工事と守り",name:"突貫工事",cost:100,note:"建設と強化が12%安くなり、工期が半分になる"},
    {id:"repair",row:"工事と守り",name:"不屈の再建",cost:[70,180],note:"施設が少しずつ自動で直る。2段階で、壊された施設のジェムが半分戻る"},
    {id:"hull",row:"工事と守り",name:"本部の装甲",cost:[50,130,280],note:"1段階ごとに、本部の体力が25%上がる"},
    {id:"shield2",row:"工事と守り",name:"結界の増幅",cost:[120,260],from:"shield",note:"1段階ごとに、結界塔の範囲が0.5マス広がる"},
    {id:"norm",row:"工事と守り",name:"部品の規格化",cost:[80,200],note:"1段階ごとに、施設と本部の強化が7%安くなる"},
    {id:"thorn",row:"工事と守り",name:"有刺防壁",cost:[50,130],note:"防壁を壊そうとする敵を傷つける。2段階で2倍"},
    {id:"dawn",row:"工事と守り",name:"夜明けの点検",cost:55,note:"朝になると、つながっている施設がすべて全快する"},
    {id:"coregun",row:"工事と守り",name:"本部の主砲",cost:[45,120,240],note:"1段階ごとに、本部の砲の威力が60%上がる"},
    {id:"raid2",row:"工事と守り",name:"重砲撃",cost:[70,180],note:"1段階ごとに、砲撃要請の威力が35%上がり、待ち時間が2秒短くなる"},
    {id:"cannon2",row:"兵器",name:"大口径",cost:90,from:"cannon1",note:"大砲の威力が40%上がる"},
    {id:"cannon3",row:"兵器",name:"赤都大空襲",cost:260,from:"cannon2",note:"砲弾が割れて、まわりにも3発落ちる"},
    {id:"arms2",row:"兵器",name:"星鉄弾",cost:110,from:"arms",note:"機銃の威力が35%上がり、装甲に強くなる"},
    {id:"arms3",row:"兵器",name:"赤星機関砲",cost:280,from:"arms2",note:"機銃が3体を同時に撃つ"},
    {id:"tesla2",row:"兵器",name:"凍結碍子",cost:130,from:"electro",note:"電磁塔の射程が0.5マス伸び、敵を遅くする時間も伸びる"},
    {id:"tesla3",row:"兵器",name:"極北雷葬",cost:300,from:"tesla2",note:"電撃が8体に飛び移り、敵を凍らせる"},
    {id:"laser2",row:"兵器",name:"収束鏡",cost:240,from:"laser",note:"熱線の威力が45%上がる"},
    {id:"cannon4",row:"兵器",name:"榴霰弾",cost:[110,260],from:"cannon2",note:"1段階ごとに、砲弾の爆発が15%広がる"},
    {id:"laser3",row:"兵器",name:"双子の熱線",cost:320,from:"laser2",note:"熱線塔が、もう1体を同時に焼く"},
    {id:"spikes2",row:"兵器",name:"焼けた鉄条網",cost:[45,120],from:"spikes",note:"1段階ごとに、鉄条網の傷が50%増える"},
    {id:"lamp2",row:"兵器",name:"大型探照灯",cost:130,from:"lamp",note:"探照灯の範囲が1マス広がり、塔の速さが25%から40%に上がる"},
    {id:"arm1",row:"出陣",name:"剣の支給",cost:30,note:"工区長の武器に、前をなぎ払う剣を解禁"},
    {id:"arm2",row:"出陣",name:"弓の支給",cost:45,note:"遠くの敵を4体まで貫く弓を解禁"},
    {id:"arm3",row:"出陣",name:"槌の支給",cost:60,note:"遅いが重く、装甲ごと砕く槌を解禁"},
    {id:"arm4",row:"出陣",name:"鎌の支給",cost:60,note:"まわりをすべて刈り、倒すと回復する鎌を解禁"},
    {id:"hero1",row:"出陣",name:"工区長の鍛錬",cost:[45,110,230],note:"1段階ごとに、工区長の体力と威力が15%上がる"},
    {id:"hero2",row:"出陣",name:"軽い軍靴",cost:50,note:"工区長の足が15%速くなる"},
    {id:"hero3",row:"出陣",name:"技の反復",cost:[60,150],note:"1段階ごとに、技の待ち時間が12%短くなる"},
    {id:"army1",row:"出陣",name:"軍の統率",cost:[70,170],note:"工区長が連れて行ける人数が、1段階ごとに6人増える（はじめは10人）"},
    {id:"army2",row:"出陣",name:"攻城の訓練",cost:[90,220],duel:true,note:"1段階ごとに、工区長と軍が、相手の施設と本部に与える傷が20%増える"},
    {id:"spirit1",row:"出陣",name:"伝説の戦士の憑依",cost:180,note:"出陣中に12秒だけ、伝説の戦士に変身できる。通常攻撃と技が変わる"},
    {id:"spirit2",row:"出陣",name:"スターリンの憑依",cost:300,from:"spirit1",note:"出陣中に12秒だけ、伝説の剣士スターリンに変身できる"},
    {id:"spirit3",row:"出陣",name:"憑依の修行",cost:[110,240],from:"spirit1",note:"1段階ごとに、憑依の時間が3秒長くなる"},
    {id:"camp1",row:"召喚",name:"増産計画",cost:60,note:"召喚にかかる時間が30%短くなる"},
    {id:"camp2",row:"召喚",name:"術者の召喚",cost:120,from:"camp1",note:"毒素ヨピナガと水術のいずみを召喚できる。全員の体力＋25%"},
    {id:"camp3",row:"召喚",name:"おにぎり部長の召喚",cost:260,from:"camp2",duel:true,note:"毎晩、おにぎり部長が1体、攻めの部隊に加わる。3体までためられる"},
    {id:"body",row:"召喚",name:"鋼の体",cost:[90,200,380],from:"camp1",note:"1段階ごとに、召喚した敵の体力と攻撃が10%上がる"},
    {id:"swift",row:"召喚",name:"俊足の術",cost:[80,200],from:"camp1",duel:true,note:"1段階ごとに、出撃した敵の足が8%速くなる"},
    {id:"depot",row:"召喚",name:"大きな待機所",cost:[50,130],duel:true,note:"1段階ごとに、攻めの召喚炉にためられる数が25%増える"},
    {id:"cheap",row:"召喚",name:"召喚の節約",cost:[60,150],from:"camp1",note:"1段階ごとに、召喚に使うジェムが10%減る"},
    {id:"ranks",row:"召喚",name:"兵舎の増設",cost:[60,140,280],note:"1段階ごとに、軍と守りの召喚炉1つにつき、上限が2人増える"},
    {id:"drill",row:"召喚",name:"戦いの訓練",cost:[80,200],from:"ranks",note:"1段階ごとに、軍と守りのキャラの体力と攻撃が15%上がる"},
    {id:"boss1",row:"ボス",name:"ボス召喚施設",cost:90,duel:true,note:"ボス召喚施設を解禁。速攻のフセゴン、壁と兵を流すイズミャル、塔を砲撃するながTSUKA＆タイ-Tを召喚できる"},
    {id:"boss2",row:"ボス",name:"強敵の召喚",cost:170,from:"boss1",duel:true,note:"総大将のマスター吉永んにゅ、電気を止めるインテリズミ、味方の盾になる石ころ兄弟を召喚できる"},
    {id:"boss3",row:"ボス",name:"三竜融合の召喚",cost:300,from:"boss2",duel:true,note:"体力が減るたびに技が変わる三竜融合を召喚できる"},
    {id:"boss4",row:"ボス",name:"最終古代兵器",cost:460,from:"boss3",duel:true,note:"決戦用の最終古代兵器たいT Naitoを召喚できる。強いが、費用と待ち時間が大きい"},
    {id:"boss5",row:"ボス",name:"再召喚の準備",cost:[90,220],from:"boss1",duel:true,note:"1段階ごとに、ボスが倒されたあとの待ち時間が15%短くなる"}
  ];
  // Studies that are gone. A yard saved with one of them gets its points back.
  const former={plan:190};
  const study=Object.fromEntries(studies.map(v=>[v.id,v]));

  // The night is the small fry of the main game, and so is everything the two sides summon against each other.
  // pack: how much harder it strikes for each of its own kind close by. mend: what it heals in those beside it. rush: its first blow, in seconds of striking. These three only when summoned.
  // armor: taken off every hit. bold: ignores buildings beside the road. cast: strikes from afar. leap: jumps over the first wall.
  const troops={
    yopi:{name:"よぴなが",hp:34,speed:1.1,bite:8,size:.8,pay:2,pack:.1},
    izumi:{name:"いずみ",hp:50,speed:.95,bite:7,size:.8,pay:2,mend:14},
    fuse:{name:"ふせ",hp:36,speed:1.1,bite:15,size:.8,pay:2,rush:2.5},
    claw:{name:"左手で描いた布施",hp:85,speed:1.75,bite:20,size:1,pay:4,leap:true},
    poison:{name:"毒素を含んだヨピナガ",hp:120,speed:.8,bite:16,size:1,pay:5,cast:2.1},
    rice:{name:"おにぎり",hp:230,speed:.8,bite:26,size:1.05,pay:6,armor:6},
    water:{name:"水術のいずみ",hp:140,speed:.75,bite:30,size:1.05,pay:8,cast:2.7},
    chief:{name:"おにぎり部長",hp:1100,speed:.5,bite:70,size:1.7,pay:80,armor:4,bold:true},
    // The bosses of the timed game on hard. moves: what they do in turn, each after a warning on the ground (see act).
    // In a move: wash and tower multiply the blow on walls and on towers, men the blow on soldiers, sick halves a building's work, numb stops those named in "stops" (or all).
    // proof: how much of a blow of that tower gets through. hold: stands still while a tower is in reach. lead: allies nearby are faster and hit harder. taunt: towers shoot at it first.
    // split: below half its health it breaks its armor and runs. heads: one move for each third of its health. last: the blow it deals when it falls. hot: seconds after a blow in which it takes more damage.
    dragon:{name:"超陰湿悪魔龍 フセゴン",hp:2300,speed:.95,bite:70,size:2.2,pay:110,armor:3,boss:true,bold:true,moves:[{reach:5,r:2.1,hit:40,n:2,sick:11,men:1.5,tint:"green"}]},
    myth:{name:"深淵神話 イズミャル",hp:2700,speed:.6,bite:80,size:2.3,pay:110,armor:3,boss:true,bold:true,moves:[{reach:5,r:1.25,hit:22,n:5,wash:9,men:5,tint:"blue"}]},
    tank:{name:"ながTSUKA＆タイ-T",hp:2300,speed:.55,bite:45,size:2.4,pay:120,armor:8,boss:true,bold:true,hold:true,moves:[{reach:6.8,r:1.05,hit:14,n:3,guns:true,tower:3.2,tint:"orange"}]},
    master:{name:"マスター吉永んにゅ",hp:4200,speed:.55,bite:90,size:2.6,pay:170,armor:5,boss:true,bold:true,lead:5,moves:[{call:8},{reach:4.4,r:.95,hit:62,n:4,tint:"red"}]},
    intelli:{name:"超難問龍王 インテリズミ",hp:2700,speed:.6,bite:55,size:2.4,pay:170,armor:4,boss:true,bold:true,proof:{tesla:.35,laser:.35},moves:[{reach:6,r:1.8,hit:22,n:3,drain:160,numb:7,stops:["tesla","laser","shield","power"],tint:"gold"},{heal:.06}]},
    rocks:{name:"まじきも石ころ兄弟",hp:4600,speed:.5,bite:115,size:2.3,pay:180,armor:13,boss:true,bold:true,taunt:true,split:1.8,moves:[{reach:2.6,r:2.3,hit:70,n:1,self:true,tint:"blue"}]},
    fusion:{name:"三竜融合",hp:4100,speed:.52,bite:100,size:2.9,pay:260,armor:6,boss:true,bold:true,heads:true,last:{r:3.2,hit:210},moves:[{reach:4.8,r:1.7,hit:52,n:2,sick:8,tint:"green"},{reach:5,r:1.1,hit:74,n:4,tint:"orange"},{reach:5,r:1.5,hit:50,n:3,numb:4,tint:"blue"}]},
    naito:{name:"最終古代兵器 たいT Naito",hp:7600,speed:.45,bite:150,size:3,pay:420,armor:9,boss:true,bold:true,hot:3,moves:[{reach:4.6,r:2,hit:165,n:1,tint:"violet"},{reach:7,r:1,hit:108,n:4,guns:true,tint:"red"},{reach:3.2,r:3,hit:100,n:1,self:true,sick:5,tint:"violet"}]},
    // The other foreman, come over in person: moved from its own machine (see siege-army.js).
    captain:{name:"敵の工区長",hp:300,speed:2,bite:0,size:1,pay:0}
  };
  for(const t of Object.values(troops)){t.speed*=stride;if(t.cast)t.cast*=.85;for(const m of t.moves||[])if(m.reach){m.reach*=.8;m.r*=.85}}
  const small=["yopi","izumi","fuse"],trio=n=>Object.fromEntries(small.map((k,at)=>[k,Math.ceil((n-at)/3)]));
  // What a furnace can summon. trait: what sets it apart, in a word or two.
  const recruits={
    yopi:{name:"よぴなが",icon:"yopi",trait:"数で押す",ore:7,rice:1,time:5,best:"attack",note:"いちばん安くて早い。近くによぴながが多いほど、攻撃が上がる（1体につき10%、60%まで）。範囲攻撃に弱い"},
    izumi:{name:"いずみ",icon:"izumi",trait:"仲間を回復",ore:12,rice:1,time:9,best:"army",note:"近くの仲間の傷を治し続ける。軍では工区長の傷も治す。攻撃は弱い"},
    fuse:{name:"ふせ",icon:"fuse",trait:"体当たり",ore:11,rice:1,time:8,best:"attack",note:"攻撃が高く、5秒ごとに強い体当たりをする。体力は低い"},
    claw:{name:"左手で描いた布施",icon:"claw",trait:"速い・破壊",ore:16,rice:1,time:11,best:"army",note:"足が速い。攻めでは最初の防壁を跳びこえ、軍では施設を壊すのが得意"},
    rice:{name:"おにぎり",icon:"rice",trait:"硬い盾役",ore:28,rice:2,time:18,best:"guard",note:"硬くて、敵を足止めするのが得意。大砲と熱線に弱い"},
    poison:{name:"毒素を含んだヨピナガ",icon:"poison",trait:"遠くから毒",ore:24,rice:2,time:15,need:"camp2",best:"guard",note:"離れて毒を撃つ。敵の足を鈍らせ、施設の働きを半分にする"},
    water:{name:"水術のいずみ",icon:"water",trait:"遠くから連撃",ore:34,rice:3,time:20,need:"camp2",best:"attack",note:"離れて水を撃ち、となりの施設にも続けて当てる"}
  };
  // What everybody from one furnace does. Any of the summoned can take any part.
  const roles={
    army:{name:"軍",note:"本部のそばで待ち、工区長が出陣すると、ついて行って戦う"},
    attack:{name:"攻め",note:"炉で待ち、まとまると自分たちで相手の工区へ攻め込む"},
    guard:{name:"守り",note:"自分の工区の持ち場に立ち、攻めてきた敵と戦う"}
  },roleNames=Object.keys(roles);
  // How they fight on foot, in the army and on guard (s.men). pace: plots a second. power: a second. wreck: against buildings. hurt: how much of a blow is felt.
  const soldiers={
    yopi:{hp:46,pace:1.7,reach:.7,power:9,pierce:1,wreck:1,hurt:1},
    izumi:{hp:64,pace:1.6,reach:.7,power:7,pierce:1,wreck:1,hurt:1},
    fuse:{hp:48,pace:1.8,reach:.7,power:16,pierce:1,wreck:1,hurt:1},
    claw:{hp:95,pace:2.3,reach:.75,power:22,pierce:2,wreck:1.7,hurt:1},
    rice:{hp:240,pace:1.2,reach:.8,power:24,pierce:4,wreck:1,hurt:.8},
    poison:{hp:110,pace:1.25,reach:2.2,power:14,pierce:3,wreck:.8,hurt:1,shot:"venom"},
    water:{hp:130,pace:1.2,reach:2.6,power:21,pierce:3,wreck:1.1,hurt:1,shot:"water"}
  };
  const party=Object.keys(recruits),mostMen=64;
  // How the attackers leave. auto: as soon as a squad has gathered. night: all at once at nightfall. hand: only when told.
  const starts={auto:{name:"まとまったら自動",note:"そろうたびに、自動で出撃する"},night:{name:"夜に合わせて",note:"夜が来るたびに、たまった全員で出撃する"},hand:{name:"自分で合図",note:"「今すぐ出撃」を押すまで、炉にためておく"}},squad=8,sizes=[4,8,12,0];
  // Where the guards stand while nobody attacks.
  const posts={all:{name:"全体を守る",note:"工区の全体に散らばり、どこに敵が来ても駆けつける。持ち場を離れる時間は長くなる"},bridge:{name:"橋の前",note:"橋ごとに分かれて、渡ってくる敵を迎えうつ"},core:{name:"本部",note:"本部を囲んで守る"},camp:{name:"召喚炉",note:"それぞれの召喚炉のまわりを守る"},
    spot:{name:"場所を指定",note:"地図で選んだ場所のまわりを守る",own:true}};
  // How far a guard leaves its place to meet an enemy, in plots.
  const chases={hold:{name:"動かない",far:1.8,note:"持ち場のすぐ近くに来た敵とだけ戦う"},near:{name:"ふつう",far:4.5,note:"持ち場に近づいた敵を迎えうち、終わると戻る"},far:{name:"遠くまで",far:9,note:"遠くの敵も追いかける。持ち場が空きやすい"}};
  // What the bosses' building can call, one at a time. rite: seconds until it steps out. rest: seconds after its fall until the next may come.
  // sort: what it is for, in a word. good and bad: whom it beats, and what beats it.
  const bosses={
    dragon:{need:"boss1",ore:260,rice:20,rite:5,rest:35,sort:"速攻",note:"足が速く、儀式も待ち時間も短い。毒の霧で、広い範囲の施設の働きを11秒間、半分にする",good:"塔が固まった守り",bad:"体力が低い"},
    myth:{need:"boss1",ore:300,rice:24,rite:8,rest:45,sort:"壁と兵を流す",note:"5か所に大波を落とす。防壁と鉄条網には5倍、兵には2倍よく効く",good:"防壁と防衛兵",bad:"塔には効きにくい"},
    tank:{need:"boss1",ore:340,rice:26,rite:8,rest:40,sort:"塔を砲撃",note:"遠くで止まり、塔の射程の外から砲撃する。塔には2倍よく効く",good:"大砲や機銃塔",bad:"近づいてくる兵と工区長"},
    master:{need:"boss2",ore:440,rice:34,rite:8,rest:55,sort:"総大将",note:"仲間を何度も呼ぶ。近くの味方は足と攻撃が40%上がり、受ける傷が30%減る",good:"味方の大軍と一緒に出す時",bad:"1体だけで出すと弱い"},
    intelli:{need:"boss2",ore:440,rice:34,rite:8,rest:55,sort:"電気を止める",note:"電力を奪い、電磁塔、熱線塔、結界塔、発電所を7秒間止める。電気の攻撃は3分の1しか効かず、自分の傷も治す",good:"電気の塔",bad:"大砲と機銃塔"},
    rocks:{need:"boss2",ore:420,rice:32,rite:8,rest:35,sort:"味方の盾",note:"とても硬く、塔の攻撃を引き受ける。体力が半分を切ると、岩が割れて走り出す",good:"味方を無傷で通したい時",bad:"割れた後と、熱線塔"},
    fusion:{need:"boss3",ore:720,rice:50,rite:10,rest:95,sort:"三段変化",note:"体力が減るたびに頭が変わる。毒で鈍らせ、火で焼き、氷で施設を止める。倒れる時に大爆発する",good:"本部の近くまで届く時",bad:"遠くで倒されると爆発が無駄になる"},
    naito:{need:"boss4",ore:1200,rice:80,rite:12,rest:125,sort:"決戦",note:"いちばん頑丈で、重い一撃を放つ。足が遅く、技のあと3秒は冷却中で、受ける傷が1.6倍になる。儀式も待ち時間も長い",good:"勝負を決めたい時",bad:"冷却中のすき、時間と費用"}
  };
  const lair=Object.keys(bosses),riteOf=type=>bosses[type].rite;
  // How a squad moves once it is sent. line: gathers at the bridge and keeps one pace, the tough in front. wave: three parts, one after another.
  const forms={
    line:{name:"足並みをそろえる",note:"橋の手前で集まり、いちばん遅い者に合わせて進む。硬い敵が前、術者が後ろ"},
    fast:{name:"急がせる",note:"集まらず、それぞれの速さで進む。速い敵が先に着く"},
    wave:{name:"3波に分ける",note:"3つの組が8秒おきに出る。大砲の爆発にまとめて当たりにくい"}
  };
  // A cry is paid in rice and lasts for that one sortie.
  const cries={
    none:{name:"なし",note:"米を使わない"},
    charge:{name:"突撃",base:10,each:.6,pace:1.35,note:"相手の工区を進む速さが35%上がる"},
    guard:{name:"鉄の隊列",base:12,each:.8,cut:.75,note:"受ける傷が25%減る"},
    smoke:{name:"煙幕",base:14,each:.8,veil:7,note:"橋を渡ってから7秒間、塔に狙われない。爆発には巻き込まれる"}
  };
  const cryNames=Object.keys(cries),cryPrice=(k,n)=>n&&cries[k]?.base?Math.round(cries[k].base+cries[k].each*n):0;
  const mostOrders=10,mostChiefs=3;
  const powers={
    raid:{name:"砲撃要請",rice:25,wait:14,note:"選んだ場所の敵をまとめて吹き飛ばす"},
    feast:{name:"炊き出し",rice:40,wait:25,note:"本部を15%、施設をすべて修理する"}
  };
  const maps=[
    {name:"赤い広場",note:"見通しがよく、守りやすい。大砲の威力＋10%",bonus:{cannon:1.1}},
    {name:"凍る大河",note:"川が道をしぼる。電磁塔の威力＋15%",bonus:{tesla:1.15}},
    {name:"大鉱山",note:"岩が多く、ジェムが豊か。採掘＋10%",bonus:{mine:1.1}}
  ];
  const hardness={
    easy:{name:"イージー",hp:.75,grow:1.12,start:420},
    normal:{name:"ノーマル",hp:1,grow:1.15,start:340},
    hard:{name:"ハード",hp:1.25,grow:1.18,start:300}
  };

  // One number of state, so a yard can be saved and carried on with the same luck.
  const next=s=>s*16807%2147483647,seedOf=v=>Math.abs(Math.floor(v))%2147483646+1;
  function dice(seed){let s=seedOf(seed);return n=>{s=next(s);return n?s%n:s/2147483647}}
  const chance=s=>{s.rnd=next(s.rnd);return s.rnd/2147483647};

  // ---- Ground ------------------------------------------------------------
  const mirrored=i=>at(N-1-X(i),Y(i));
  function survey(seed,style=0,flip=false,h=N,side=0){
    const G=land(h),{cells:ALL,cy,around,inCore,core:coreAt}=G,spans=bridges(seed,h);
    for(let attempt=0;;attempt++){
      const roll=dice(seed+attempt*977+style*31),map=Array(ALL).fill(GROUND),far=i=>Math.hypot(X(i)-C,Y(i)-cy);
      if(style===1){
        // A frozen river around two sides, with fords.
        const turn=roll(2),long=turn?h:N,mid=turn?C:cy;
        for(const side of [-1,1]){
          let y=mid+side*(6+roll(2));
          for(let x=0;x<long;x++){
            if(roll(3)===0)y+=roll(3)-1;y=side<0?Math.max(mid-8,Math.min(mid-6,y)):Math.min(mid+7,Math.max(mid+5,y));
            if(x%8>=3&&x%8<=5)continue;
            for(const w of [0,1])map[turn?at(y+w,x):at(x,y+w)]=WATER;
          }
        }
      }
      // A deposit is one big lump with a bed on each side, where the diggers stand.
      const keep=new Set(spans.flatMap(r=>[-1,0,1].flatMap(d=>[1,2,3,4].map(n=>at(N-n,r+d)))));for(const i of keep)map[i]=GROUND;
      const nodes=[],node=(kind,near,out,n)=>{
        for(let tries=0;n&&tries<1500;tries++){
          const i=roll(ALL),x=X(i),y=Y(i),d=far(i);
          if(d<near||d>out||x<3||y<3||x>N-4||y>h-4||nodes.some(o=>Math.hypot(X(o)-x,Y(o)-y)<3.1))continue;
          const beds=around[i];if([i,...beds].some(c=>map[c]||keep.has(c)||inCore(c)))continue;
          map[i]=kind;for(const b of beds)map[b]=RAIL;nodes.push(i);n--;
        }
      };
      const rich=style===2;
      node(ORE,3.1,4.6,2);node(STONE,3.1,4.6,1);node(PADDY,3.1,5,1);node(COAL,3.5,5.4,1);
      node(ORE,5.6,8.5,rich?4:3);node(STONE,5.6,9,1);node(COAL,5.6,9,1);node(PADDY,5.6,9,1);
      node(ORE,8.4,12,rich?3:2);node(COAL,8.4,12,1);node(STONE,8.4,12,1);
      if(h>N){node(ORE,12,22,rich?6:5);node(STONE,12,22,2);node(COAL,12,22,2);node(PADDY,12,22,2)}
      const size=style===2?4:2;
      for(let n=(style===2?10:style===1?4:6)*(h>N?2:1),tries=0;n&&tries<1800;tries++){
        const i=roll(ALL);if(map[i]||keep.has(i)||far(i)<3.2)continue;
        const cells=[i];for(let k=0;cells.length<size&&k<40;k++){const c=cells[roll(cells.length)],a=around[c][roll(around[c].length)];if(!map[a]&&!keep.has(a)&&!cells.includes(a)&&far(a)>3)cells.push(a)}
        for(const c of cells)map[c]=ROCK;n--;
      }
      // Every border must reach the headquarters without breaking anything.
      const seen=new Uint8Array(ALL),line=[coreAt];seen[coreAt]=1;
      for(let n=0;n<line.length;n++)for(const a of around[line[n]])if(!seen[a]&&!blocked(map[a])){seen[a]=1;line.push(a)}
      const rim=[0,1,2,3].every(side=>Array.from({length:(side%2?h:N)-6},(_,k)=>edge(side,k+3,h)).filter(i=>seen[i]).length>8)&&spans.every(r=>seen[at(N-1,r)]);
      if(rim&&[ORE,ORE,STONE,PADDY,COAL].every((k,n,l)=>map.filter((v,i)=>v===k&&far(i)<5.5).length>=(k===ORE?2:1)))return flip?map.map((_,i)=>map[mirrored(i)]):map;
    }
  }
  const edge=(side,k,h)=>[at(k,0),at(N-1,k),at(k,h-1),at(0,k)][side];
  // The bridges over the river: the same rows for both banks.
  function bridges(seed,h){const roll=dice(seed*13+7);return h>N?[4,13,22,31,40].map(r=>r+roll(3)):[3,10,17].map(r=>r+roll(3))}
  // Which way the night comes from, and with what. Same seed, same nights for both sides.
  function nightPlan(s,n=s.night){
    // The sides open one after another and stay open, so a defence is never wasted.
    const roll=dice(s.seed*31),sides=[0,1,2,3],H=s.g.h,h=hardness[s.hard];
    for(let i=3;i>0;i--){const j=roll(i+1);[sides[i],sides[j]]=[sides[j],sides[i]]}
    // In a duel the river belongs to the other foreman, and nothing comes through a partner's yard.
    if(!s.solo)sides.splice(sides.indexOf(1),1);if(s.side)sides.splice(sides.indexOf(s.side===1?2:0),1);
    const spot=dice(s.seed*31+n*7919),gates=sides.slice(0,Math.min(4,n)).map(side=>{
      for(let t=0;t<200;t++){const long=side%2?H:N,e=edge(side,5+spot(long-10),H),i=s.flip?mirrored(e):e;if(!blocked(s.map[i])&&!(s.shut||(s.shut=closed(s)))[i])return i}
      return s.flip?mirrored(edge(side,C,H)):edge(side,C,H);
    });
    // The same order as a sortie: small fry, then the ones with tricks, then onigiri, then their chief.
    const waves=marches.map(([at,part,name],k)=>({at,name,...host(s,ageOf(n)+Math.floor(at/beat),part*1.17,k===marches.length-1)})),list={};
    for(const w of waves)for(const k in w.list)list[k]=(list[k]||0)+w.list[k];
    return {gates,waves,list};
  }
  // Who marches at an age. part: how much of a whole host. last: their chief comes too.
  // Many weak ones rather than a few strong ones; past "most" they grow stronger instead of more.
  function host(s,age,part,last=false){
    const h=hardness[s.hard],late=s.solo?0:Math.max(0,age-6),many=1.3,most=last?110:75;
    let push=(1+late*.16)*part*many,vigor=h.hp*h.grow**(age-1)*(s.solo?1.03**(age-1)*1.018**(Math.max(0,age-8)**2):1.22**late)/many;
    const some=(from,k)=>age<from?0:(1+(age-from)*k)*push,all=(8+age*2)*push+some(2,.8)+some(3,.6)+some(4,.9)+some(6,.6),over=Math.max(1,all/most);
    push/=over;vigor=Math.min(1e9,vigor*over);
    return {vigor,list:{...trio(Math.round((8+age*2)*push)),claw:Math.round(some(2,.8)),poison:Math.round(some(3,.6)),rice:Math.round(some(4,.9)),water:Math.round(some(6,.6)),chief:last?Math.min(6,1+Math.floor(age/15)+Math.floor(late/4)):0}};
  }
  // Where the other side comes off its bridges.
  const landings=s=>s.spans.map(r=>at(s.flip?0:N-1,r));
  function closed({map,g:{cells,core,around}}){
    const seen=new Uint8Array(cells),line=[core];seen[core]=1;
    for(let n=0;n<line.length;n++)for(const a of around[line[n]])if(!seen[a]&&!blocked(map[a])){seen[a]=1;line.push(a)}
    return seen.map(v=>1-v);
  }
  // A day of four minutes and a night of three. Everything that grows with the time goes by s.age instead, which counts minutes
  // of war: seven to a day and a night, so nothing jumps when the calendar turns.
  const nightLength=180,dayLength=240,beat=60,ages=7,ageOf=night=>1+ages*(night-1),rests=[0,5,10];
  // A night comes as an army in six divisions: when each sets out, its share of the men, and its name.
  const marches=[[0,.9,"先陣"],[28,1,"二番備え"],[56,1.05,"三番備え"],[84,1.1,"四番備え"],[112,1.15,"五番備え"],[142,1.8,"本陣"]];
  // The first day can be long and quiet: nobody attacks, from outside or over the river. rest: its minutes, 0 for an ordinary day.
  const prep=s=>s.night===1&&s.phase==="day"&&!s.free&&s.rest!==0,restOf=n=>rests.includes(n)?n:5;

  // tall: twice as deep. side: 1 the upper half of a pair, 2 the lower half.
  function create(seed,{map=0,hard="normal",solo=false,free=false,flip=false,tall=false,side=0,rest=5}={}){
    const g=land(tall?N*2:N);rest=restOf(rest);
    return {v:6,seed,style:map,hard,solo,free,flip,tall,side,rest,g,spans:bridges(seed,g.h),map:survey(seed,map,flip,g.h),b:Array(g.cells).fill(null),ore:free?99999:solo?hardness[hard].start:340,rice:20,rp:free?9999:0,power:20,hp:coreHp,max:coreHp,lv:1,
      night:1,age:1,beat,wave:0,melee:0,rage:0,phase:"day",timer:rest*60||dayLength,t:0,rnd:seedOf(seed^Math.floor(Math.random()*1e9)),foes:[],out:[],ferry:[],crates:[],shells:[],fx:[],spawns:[],stock:[],men:[],post:solo?"all":"bridge",chase:"near",assault:{start:"auto",size:squad,gates:[],form:"line",cry:"none"},lining:[],boss:null,bossWait:0,bossSpan:1,omens:[],
      done:{},dug:[],cool:{raid:0,feast:0},events:[],rev:1,coreGun:0,next:1,income:0,gain:0,tally:{sent:0,killed:0,built:0},over:false};
  }
  // Only plain data is kept; everything derived is worked out again.
  function save(s){const {yonder,yard,rivals,g,map,net,flows,way,road,aura,shut,crews,events,fx,...rest}=s;return JSON.stringify(rest)}
  function load(text){
    const s=JSON.parse(text),g=land(N),old=s?.v<6;
    if(!s||![4,5,6].includes(s.v)||s.tall||!Array.isArray(s.b)||s.b.length!==(old?33*33:g.cells)||!hardness[s.hard]||!maps[s.style]||!Number.isInteger(s.seed))throw Error("save");
    for(const b of s.b)if(b){if(!kinds[b.k])throw Error("save");const evo=E.clean(b.k,b.evo);delete b.evo;if(evo)b.evo=evo}
    // The fast ropeway used to reach one plot further as well.
    if(s.v===4&&s.done.rope)s.done.signal=1;
    for(const id in s.done)if(!study[id]){s.rp+=former[id]||0;delete s.done[id]}
    if(old)return resettle(s);dated(s);
    const map=survey(s.seed,s.style);s.dug=(s.dug||[]).filter(i=>map[i]===ROCK);for(const i of s.dug)map[i]=GROUND;
    return Object.assign(s,{stock:[],men:[],post:s.post==="bridge"||!s.post?"all":s.post,chase:"near",assault:{start:"auto",size:squad,gates:[],form:"line",cry:"none"},lining:[],boss:null,bossWait:0,bossSpan:1,omens:[],g,spans:bridges(s.seed,g.h),map,events:[],fx:[]});
  }
  // A yard from the time of the small plots: its buildings do not fit the new ground, so all they cost comes back.
  // Night, studies, headquarters and stores stay, and the night begins again from a full day.
  // Saved while a day and a night took one minute together: those nights are the minutes of now.
  function dated(s){
    if(s.age)return s;s.age=s.night;const first=s.night===1;s.night=Math.ceil(s.night/ages);
    Object.assign(s,{beat,wave:0,melee:0,rage:0,spawns:[]});if(s.phase==="night"||!first){s.phase="day";s.timer=dayLength;if(first)s.rest=0}return s;
  }
  function resettle(was){
    const s=create(was.seed,{map:was.style,hard:was.hard,solo:true,free:!!was.free,rest:0});
    was=dated({...was});for(const k of ["age","rice","rp","power","hp","max","lv","night","t","done","tally"])if(was[k]!=null)s[k]=was[k];
    s.ore=was.ore+was.b.reduce((v,b)=>v+(b?invested(was,b):0),0);if(was.hero)s.hero=was.hero;s.moved=true;return s;
  }

  // The plots with something on them, in order. Most of a yard is empty, and the clock asks many times in one step.
  // Whoever goes through them still looks at s.b, because a building can fall on the way.
  const built=new WeakMap();
  function sites(s){
    let v=built.get(s);if(v?.rev===s.rev&&v.list===s.b)return v.at;
    const at=[];for(let i=0;i<s.b.length;i++)if(s.b[i])at.push(i);
    const many={};for(const i of at)many[s.b[i].k]=(many[s.b[i].k]||0)+1;
    built.set(s,{rev:s.rev,list:s.b,at,many,shields:at.filter(i=>s.b[i].k==="shield")});return at;
  }
  const shields=s=>{sites(s);return built.get(s).shields};

  // ---- Prices and strength -----------------------------------------------
  const rank=(s,id)=>+s.done[id]||0,has=(s,id)=>rank(s,id)>0,steps=id=>[].concat(study[id].cost),fee=(s,id)=>steps(id)[rank(s,id)]??Infinity,
    count=(s,k)=>{sites(s);return built.get(s).many[k]||0};
  function open(s,k){const d=kinds[k];return !(d.duel&&s.solo)&&(!!s.free||(!d.need||has(s,d.need))&&(!d.any||d.any.some(id=>has(s,id))))}
  const thrift=s=>has(s,"rush")?.88:1;
  // more: how many of the kind are planned before this one.
  const price=(s,k,more=0)=>s.free?0:Math.round(kinds[k].cost*thrift(s)*(k==="mine"?1+.05*(count(s,"mine")+more):k==="lab"?1+count(s,"lab")+more:k==="camp"?1+.5*(count(s,"camp")+more):1));
  // The first five steps grow steeply. From there on the climb is gentler, so that levels 10, 20 and 30 come within a match.
  const climb=(k,lv)=>{const a=Math.min(lv,5)-1,b=Math.max(0,lv-5);return k==="core"?160*1.75**a*1.2**b:kinds[k].cost*.85*1.62**a*1.15**b};
  const upgradePrice=(s,b)=>s.free?0:Math.round(climb(b.k,b.lv)*thrift(s)*(1-.07*rank(s,"norm")));
  // What a level is worth: strength of a shot, output of a works, and vigour of whatever is summoned.
  const might=lv=>1+.6*(lv-1),brood=lv=>1+.45*(lv-1);
  const digging=s=>1+.2*rank(s,"dig");
  // What the later studies add: output of a kind of works, research points, pace of fire, use of shells, gems for a summons.
  const craft=(s,k)=>1+(k==="mine"?.15*rank(s,"sift"):k==="paddy"?.35*rank(s,"terrace"):k==="shells"||k==="rounds"||k==="power"?.15*rank(s,"works"):0);
  const wits=s=>1+.15*rank(s,"school"),tempo=s=>1+.08*rank(s,"load"),feed=s=>1-.15*rank(s,"thrifty"),oreOf=(s,u)=>Math.round(u.ore*(1-.1*rank(s,"cheap")));
  const heat=s=>1.1**(s.age-1)*1.12**Math.max(0,s.age-6)*(has(s,"camp2")?1.25:1)*(1+.1*rank(s,"body"));
  // The headquarters behaves like a building: it has a level, and research points come out of it.
  const centre=s=>({k:"core",i:s.g.core,lv:s.lv,hp:s.hp,max:s.max});
  // [what, now, after one more level] for the panel of a building.
  function stats(s,b){
    const k=b.k,up=Math.min(maxLevel,b.lv+1),two=fn=>[fn(b.lv),fn(up)],e=E.of(b),aid=support(s,b),hit=(base,per,boost)=>two(lv=>base*might(lv)*bonus(s,k)*boost*e.power/per);
    if(k==="relay")return [["範囲（マス）",...two(()=>span(s,b))],["支援する施設",...two(()=>covered(s,b).length)]];
    if(k==="core")return [["研究点/秒",...two(lv=>.4*f(lv)*wits(s))],["体力",...two(lv=>coreMax(lv,s))],["本部の砲",...two(lv=>13*might(lv)*(1+.6*rank(s,"coregun")))]];
    if(k==="mine")return [["ジェム/秒",...two(lv=>2.1*f(lv)*digging(s)*aid.dig*bonus(s,"mine")*craft(s,k))]];
    if(k==="paddy")return [["米/秒",...two(lv=>f(lv)*digging(s)*aid.dig*craft(s,k)/2)]];
    if(k==="quarry")return [["石/秒",...two(lv=>f(lv)*digging(s)*aid.dig/2.2)]];
    if(k==="coal")return [["石炭/秒",...two(lv=>f(lv)*digging(s)*aid.dig/2.4)]];
    if(k==="shells")return [["砲弾/秒",...two(lv=>16/1.4*f(lv)*aid.work*craft(s,k))]];
    if(k==="rounds")return [["銃弾/秒",...two(lv=>52/1.4*f(lv)*aid.work*craft(s,k))]];
    if(k==="power")return [["電力/秒",...two(lv=>16/1.9*f(lv)*aid.work*craft(s,k))],["蓄電",...two(lv=>60*f(lv)*(1+.4*rank(s,"grid")))]];
    if(k==="lab")return [["研究点/秒",...two(lv=>.8*(1+.45*(lv-1))*aid.work*wits(s))]];
    if(k==="cannon")return [["1発の威力",...hit(26,1,has(s,"cannon2")?1.4:1)],...(e.cd<1||e.cd>1?[["発射/秒",...two(()=>1/1.15/e.cd)]]:[]),["射程",...two(lv=>reach(s,{...b,lv}))]];
    if(k==="gun")return [["毎秒の威力",...hit(9,.22*e.cd,has(s,"arms2")?1.35:1)],["射程",...two(lv=>reach(s,{...b,lv}))]];
    if(k==="tesla")return [["1撃の威力",...hit(24,1,1)],...(e.sky?[]:[["当たる数",...two(()=>(has(s,"tesla3")?8:4)+e.jumps)]]),["射程",...two(lv=>reach(s,{...b,lv}))]];
    if(k==="laser")return [["毎秒の威力",...hit(17,.25,has(s,"laser2")?1.45:1)],["射程",...two(lv=>reach(s,{...b,lv}))]];
    if(k==="camp"){const u=recruits[b.unit]||recruits.yopi,t=troops[u.icon],e=lv=>brood(lv)*heat(s);return [["体力",...two(lv=>t.hp*e(lv))],["攻撃",...two(lv=>t.bite*Math.sqrt(e(lv)))],["召喚/分",...two(lv=>60*calling(lv)*aid.work/(u.time*(has(s,"camp1")?.7:1)))]]}
    if(k==="altar")return [["ボスの体力",...two(lv=>Math.round(100*brood(lv)))],["待ち時間",...two(lv=>Math.round(100*calm(s,lv)))]];
    if(k==="magazine")return [["砲弾の上限",...two(lv=>holds(lv).shell)],["銃弾の上限",...two(lv=>holds(lv).round)],["範囲",...two(lv=>reach(s,{...b,lv}))]];
    if(k==="lamp"||k==="shield")return [["範囲",...two(lv=>reach(s,{...b,lv}))],...(k==="shield"?[["受け止める力",...two(lv=>4*f(lv))]]:[])];
    if(flat(k))return [["耐久",...two(lv=>sturdy(s,k,lv))]];
    return [];
  }
  const calling=lv=>1+.05*(lv-1),coreMax=(lv,s)=>Math.round(coreHp*(1+.2*(lv-1))*(1+.25*(s?rank(s,"hull"):0)));
  // Plots a second that a load travels on the ropeway.
  const haste=s=>6.5*stride*(1+.4*rank(s,"rope"));
  // Every range is a circle of whole plots: a plot is inside when its middle is. Radii go in halves.
  const covers=(a,i,r)=>(X(a)-X(i))**2+(Y(a)-Y(i))**2<=r*r+.01;
  const span=(s,b)=>(b.k==="relay"?4.5:6)+rank(s,"signal")+E.of(b).range;
  function reach(s,b){
    let r=kinds[b.k].range||0;if(!r)return 0;
    r+=b.lv>=10?1:b.lv>=5?.5:0;
    if(towers.includes(b.k)){r+=.5*rank(s,"optics");if(b.lit)r+=.5}
    if(b.k==="cannon")r+=.5*rank(s,"cannon1");if(b.k==="tesla"&&has(s,"tesla2"))r+=.5;if(b.k==="shield")r+=.5*rank(s,"shield2");if(b.k==="lamp")r+=has(s,"lamp2");r+=E.of(b).range;
    return r;
  }
  const sturdy=(s,k,lv)=>Math.round(kinds[k].hp*(1+.55*(lv-1))*(1+(flat(k)?.45:.25)*rank(s,"wall2")));
  const gap=(a,b)=>{const x=X(a)-X(b),y=Y(a)-Y(b);return Math.sqrt(x*x+y*y)};

  // ---- Ropeway: headquarters and relays are the pillars, everything else hangs on the nearest one
  function network(s){
    if(s.net?.rev===s.rev)return s.net;
    const {cells,core:coreAt}=s.g,posts=[coreAt,...s.b.flatMap(b=>b?.k==="relay"&&!b.raise?[b.i]:[])],link=new Map([[coreAt,-1]]),line=[coreAt];
    const range=i=>span(s,i===coreAt?{k:"core"}:s.b[i]);
    for(let n=0;n<line.length;n++)for(const p of posts)if(!link.has(p)&&covers(p,line[n],Math.max(range(p),range(line[n])))){link.set(p,line[n]);line.push(p)}
    const hook=new Int16Array(cells).fill(-1);
    const far=line.map(range);for(let i=0;i<cells;i++){let d=1e9;for(let n=0;n<line.length;n++){const p=line[n],g=gap(i,p);if(g<d&&covers(p,i,far[n])){d=g;hook[i]=p}}}
    return s.net={rev:s.rev,posts:line,link,hook,range};
  }
  const linked=(s,i)=>network(s).hook[i]>=0;
  // What the evolved towers do for the works around them. Two towers never add up: the better one counts.
  const digs=k=>!!kinds[k]?.on,works=k=>["shells","rounds","power","lab","camp"].includes(k),alone={dig:1,work:1};
  const covered=(s,p)=>s.b.filter(b=>b&&(digs(b.k)||works(b.k))&&covers(p.i,b.i,span(s,p)));
  function support(s,b){
    if(!digs(b.k)&&!works(b.k))return alone;
    if(s.aura?.rev!==s.rev){
      const at=new Map();
      for(const i of network(s).posts){const p=s.b[i],e=p&&E.of(p);if(e&&(e.dig||e.work))for(const c of covered(s,p)){const v=at.get(c.i)||{dig:1,work:1};v.dig=Math.max(v.dig,1+e.dig);v.work=Math.max(v.work,1+e.work);at.set(c.i,v)}}
      s.aura={rev:s.rev,at};
    }
    return s.aura.at.get(b.i)||alone;
  }
  function route(s,from,to){
    const {link,hook}=network(s),{inCore,core:coreAt}=s.g,climb=i=>{const list=[];for(let p=inCore(i)?coreAt:link.has(i)?i:hook[i];p>=0;p=link.get(p)??-1)list.push(p);return list};
    const a=climb(from),b=climb(to);if(!a.length||!b.length)return null;
    const meet=a.find(p=>b.includes(p));
    const path=[from,...a.slice(0,a.indexOf(meet)+1),...b.slice(0,b.indexOf(meet)).reverse(),to];
    return path.filter((p,n)=>n===0||p!==path[n-1]);
  }

  // A digger stands right against its deposit: above, below, left or right of it.
  // One from an older save may stand up to 2.5 away and keeps working (old).
  const near=(s,k,i,old)=>{
    let best=-1,d=old?6.26:1.1;const x=X(i),y=Y(i),r=old?2:1;
    for(let b=y-r;b<=y+r;b++)for(let a=x-r;a<=x+r;a++){const v=(a-x)**2+(b-y)**2;if(v<d&&s.g.inside(a,b)&&s.map[at(a,b)]===kinds[k].on&&(old||crew(s,at(a,b))<4)){d=v;best=at(a,b)}}
    return best;
  };
  function crew(s,v){
    if(s.crews?.rev!==s.rev||s.crews.list!==s.b){const n=new Map();for(const b of s.b)if(b&&kinds[b.k].on){const v=vein(s,b.k,b.i);n.set(v,(n.get(v)||0)+1)}s.crews={rev:s.rev,list:s.b,n}}
    return s.crews.n.get(v)||0;
  }
  // The deposit of the digger on this plot, or the one a new digger here would get. -1: none.
  function vein(s,k,i){const b=s.b[i];return b?.k===k?b.vein??=near(s,k,i,true):near(s,k,i,false)}
  // What stands in the way of building here: "" for nothing.
  const lump={[ORE]:"ジェムの鉱脈",[STONE]:"石",[COAL]:"石炭",[PADDY]:"湿地"};
  function bar(s,k,i){
    if(s.g.inCore(i))return "本部の上には建てられません";
    if(s.b[i])return "もう建っています";
    if(kinds[k].single&&count(s,k))return kinds[k].name+"は1つだけ建てられます";
    if(s.map[i]===WATER)return "川の上には建てられません";
    if(deposit(s.map[i]))return lump[s.map[i]]+"の上には建てられません";
    if(s.g.rim(i))return "いちばん端の列は、敵が入ってくる道です";
    if(!linked(s,i))return "索道の範囲の外です。索道塔で広げましょう";
    if(kinds[k].on&&vein(s,k,i)<0)return !s.g.around[i].some(a=>s.map[a]===kinds[k].on)?lump[kinds[k].on]+"の上下左右に、くっつけて置きましょう":"この"+lump[kinds[k].on]+"はいっぱいです（4基まで）";
    return "";
  }
  const fits=(s,k,i)=>!bar(s,k,i);

  // ---- Building ----------------------------------------------------------
  function plan(s,k,i){
    const d=kinds[k],no=why=>({ok:false,why,cost:0});
    if(!d||!(i>=0&&i<s.g.cells)||!open(s,k))return no("");
    // The foreman builds and studies at the headquarters, not in the field.
    if(s.hero?.out)return no("出陣中は建てられません。帰還してから建てましょう");
    const why=bar(s,k,i);if(why)return no(why);
    const cost=price(s,k);
    return {ok:s.ore>=cost,why:s.ore>=cost?"":"ジェムが足りません",cost};
  }
  // Rocks and trees make way for whatever is built on them, for good.
  function clear(s,i){if(s.map[i]!==ROCK)return;s.map[i]=GROUND;s.dug.push(i);delete s.chart}
  function build(s,k,i){
    const p=plan(s,k,i);if(!p.ok||s.over)return p;
    s.ore-=p.cost;const max=sturdy(s,k,1),time=s.free?.2:kinds[k].time*(has(s,"rush")?.5:1);
    const at=kinds[k].on?vein(s,k,i):null;clear(s,i);
    s.b[i]={k,i,...(at==null?{}:{vein:at}),lv:1,hp:max,max,cd:.5,raise:time,span:time,ammo:0,due:0,stone:0,coal:0,rice:0,aim:0,flash:0,...(k==="camp"?{unit:"yopi",no:[1,2,3,4,5,6,7,8,9].find(n=>!s.b.some(c=>c?.no===n))||9,queue:[],calls:[],owed:[],own:{},loop:false,role:s.solo?"guard":["attack","guard","army"].find(v=>!s.b.some(c=>c?.role===v))||"attack"}:k==="magazine"?{shell:0,round:0}:{})};
    s.rev++;s.tally.built++;s.events.push(["build",i]);return p;
  }
  function upgrade(s,i){
    if(s.g.inCore(i)){
      const cost=upgradePrice(s,centre(s));if(s.lv>=maxLevel||s.ore<cost||s.over)return false;
      s.ore-=cost;s.lv++;const was=s.max;s.max=coreMax(s.lv,s);s.hp+=s.max-was;s.fx.push({k:"rise",x:C,y:s.g.cy,t:0,big:true});s.events.push(["upgrade",s.g.core]);return true;
    }
    const b=s.b[i];if(!b||b.raise||b.lv>=maxLevel||b.k==="relay")return false;
    const cost=upgradePrice(s,b);if(s.ore<cost)return false;
    s.ore-=cost;b.lv++;const was=b.max;b.max=sturdy(s,b.k,b.lv);b.hp+=b.max-was;s.fx.push({k:"rise",x:X(i),y:Y(i),t:0,...(b.lv%10?{}:{evo:true})});s.events.push(["upgrade",i],...(b.lv%10?[]:[["sound",{cue:"evolve",i}]]));return true;
  }
  // Raise every building of a kind, lowest first, as far as the stock goes.
  function upgradeAll(s,k,limit=maxLevel){
    let n=0;for(;;){
      const b=s.b.filter(b=>b?.k===k&&!b.raise&&b.lv<limit).sort((a,b)=>a.lv-b.lv)[0];
      if(!b||!upgrade(s,b.i))return n;n++;
    }
  }
  // What raising these buildings to a level takes, lowest first: n steps for cost out of today's stock, all steps for total.
  function forecast(s,list,limit=maxLevel){
    const steps=[],r={n:0,cost:0,all:0,total:0,next:0};
    for(const b of list)if(!b.raise)for(let lv=b.lv;lv<limit;lv++)steps.push([lv,upgradePrice(s,{k:b.k,lv})]);
    steps.sort((a,b)=>a[0]-b[0]);
    r.next=steps[0]?.[1]||0;
    for(const [,p] of steps){r.all++;r.total+=p;if(r.total<=s.ore){r.n++;r.cost=r.total}}
    return r;
  }
  const evolvePrice=(s,b,road)=>s.free?0:Math.round((E.next(b,road).step?.cost||0)*thrift(s));
  function evolve(s,i,road){
    const b=s.b[i];if(!b||b.raise||s.over||!E.roads.includes(road))return false;
    const {step,shut}=E.next(b,road),cost=evolvePrice(s,b,road);if(!step||shut||s.ore<cost)return false;
    s.ore-=cost;b.evo=b.evo?[...b.evo]:[0,0,0];b.evo[E.roads.indexOf(road)]++;b.heat=0;s.rev++;
    s.fx.push({k:"rise",x:X(i),y:Y(i),t:0,evo:true});s.events.push(["evolve",i],["sound",{cue:"evolve",i}]);return true;
  }
  // The same step for every building of the kind that stands where this one stands.
  function evolveAll(s,i,road){
    const b=s.b[i];if(!b)return 0;const n=E.at(b,road);let done=0;
    for(const c of [b,...s.b.filter(c=>c?.k===b.k&&c!==b)])if(E.at(c,road)===n&&evolve(s,c.i,road))done++;
    return done;
  }
  function upgradeMax(s,i){let n=0;while(upgrade(s,i))n++;return n}
  const invested=(s,b)=>{let v=kinds[b.k].cost;for(let n=1;n<b.lv;n++)v+=climb(b.k,n);v+=E.spent(b);return s.free?0:v*thrift(s)};
  const refund=(s,b)=>Math.floor(invested(s,b)*.6*b.hp/b.max);
  function sell(s,i){const b=s.b[i];if(!b)return 0;const v=refund(s,b);if(b.k==="camp")cancel(s,i);s.ore+=v;s.b[i]=null;s.rev++;s.events.push(["sell",i]);return v}
  const ready=(s,id)=>{const v=study[id];return !!v&&rank(s,id)<steps(id).length&&!(v.duel&&s.solo)&&(!v.from||has(s,v.from))};
  function learn(s,id){
    if(!ready(s,id)||s.rp<fee(s,id)||s.over||s.hero?.out)return false;
    if(!s.free)s.rp-=fee(s,id);s.done[id]=rank(s,id)+1;s.rev++;
    if(id==="hull"){const was=s.max;s.max=coreMax(s.lv,s);s.hp+=s.max-was}
    if(id==="wall2")for(const b of s.b)if(b){const max=sturdy(s,b.k,b.lv);b.hp*=max/b.max;b.max=max}
    s.events.push(["study",id]);return true;
  }

  // ---- Paths for the attackers -------------------------------------------
  function field(s){
    if(s.way?.rev===s.rev)return s.way.cost;
    const cost=flood(s,Array.from({length:s.g.cells},(_,i)=>i).filter(s.g.inCore),b=>solid(b)?2+b.max/130:0);
    s.way={rev:s.rev,cost};return cost;
  }
  // The way out over one bridge, or over the nearest (-1). Its own side steps around the works where it can.
  function road(s,gate=-1){
    const n=shape(s);if(s.road?.n!==n)s.road={n,ways:{}};
    return s.road.ways[gate]||=flood(s,landings(s).filter((_,n)=>gate<0||n===gate),b=>solid(b)?5:0);
  }
  // The line of plots still to visit: a heap in two flat lists that are kept from one call to the next, so nothing is thrown away.
  const queued=[],plotOf=[];
  function flood(s,from,toll){
    const {cells,around,inCore}=s.g,cost=new Float64Array(cells).fill(1e9),map=s.map,b=s.b;let size=0;
    const push=(v,i)=>{let n=size++;while(n){const p=n-1>>1;if(queued[p]<=v)break;queued[n]=queued[p];plotOf[n]=plotOf[p];n=p}queued[n]=v;plotOf[n]=i};
    for(const i of from){cost[i]=0;push(0,i)}
    while(size){
      const v=queued[0],c=plotOf[0];
      if(--size){
        const w=queued[size],i=plotOf[size];let n=0;
        for(;;){let k=2*n+1;if(k>=size)break;if(k+1<size&&queued[k+1]<queued[k])k++;if(w<=queued[k])break;queued[n]=queued[k];plotOf[n]=plotOf[k];n=k}
        queued[n]=w;plotOf[n]=i;
      }
      if(v>cost[c])continue;
      const next=around[c];for(let n=0;n<next.length;n++){
        const a=next[n];if(blocked(map[a])||inCore(a))continue;
        const w=v+1+(b[a]?toll(b[a]):0);
        if(w<cost[a]-1e-4){cost[a]=w;push(w,a)}
      }
    }
    return cost;
  }
  // Counts up when a plot becomes free or taken. A road that asks for nothing else lasts until then, whatever is studied or finished meanwhile.
  function shape(s){
    const was=s.shape;if(was?.rev===s.rev&&was.list===s.b)return was.n;
    const on=new Uint8Array(s.g.cells);for(const i of sites(s))if(solid(s.b[i]))on[i]=1;
    let same=was?.on.length===on.length;for(let i=0;same&&i<on.length;i++)same=on[i]===was.on[i];
    Object.defineProperty(s,"shape",{value:{rev:s.rev,list:s.b,on,n:(was?.n||0)+(same?0:1)},configurable:true,enumerable:false});return s.shape.n;
  }
  const solid=b=>!!b&&b.k!=="spikes";
  function spawn(s,type,gate,vigor,sent=false){
    const d=troops[type],hp=d.hp*vigor,off=chance(s)*.7-.35;
    s.foes.push({id:s.next++,type,hp,max:hp,x:X(gate)+off,y:Y(gate)-off,lane:off*.9,cell:gate,slow:0,ice:0,hit:0,vigor,sent,step:chance(s)});
  }
  // ---- Furnaces, the stock and sorties ------------------------------------
  const camps=s=>{const list=[];for(const i of sites(s)){const b=s.b[i];if(b?.k==="camp"&&!b.raise)list.push(b)}return list},inYard=b=>b.role!=="attack";
  // How many one furnace may keep. Attackers wait inside it, so there is room for more of them; only half during the quiet first day, so that no match is decided by the first squad.
  const holdOf=(s,b)=>inYard(b)?7+Math.floor(Math.min(b.lv,30)*.7)+2*rank(s,"ranks"):Math.floor((6+2*Math.min(b.lv,10))*(1+.25*rank(s,"depot"))*(prep(s)?.5:1));
  const ofCamp=(s,i)=>s.men.reduce((n,m)=>n+(m.from===i&&m.hp>0),0)+s.stock.reduce((n,o)=>n+(o.from===i&&o.k!=="chief"),0);
  const room=s=>camps(s).reduce((n,b)=>n+(inYard(b)?0:holdOf(s,b)),0),menRoom=s=>Math.min(mostMen,camps(s).reduce((n,b)=>n+(inYard(b)?holdOf(s,b):0),0));
  // The attackers who wait, all of them or one kind. They are kept by type.
  const waits=o=>o.role==="attack"||o.k==="chief";
  const stocked=(s,k,only=null)=>s.stock.reduce((n,o)=>n+(waits(o)&&(k?o.k===k:o.k!=="chief")&&(!only||only(o))),0)+s.men.reduce((n,m)=>n+(m.role==="attack"&&!m.away&&m.hp>0&&(!k||m.k===k)&&(!only||only(m))),0);
  const forces=(s,role)=>s.men.filter(m=>m.role===role&&m.hp>0).length+s.stock.filter(o=>o.role===role||role==="attack"&&o.k==="chief").length;
  const packed=(s,b)=>ofCamp(s,b.i)+b.calls.length>=holdOf(s,b)||inYard(b)&&s.men.length+camps(s).reduce((n,c)=>n+(inYard(c)?c.calls.length:0),0)>=mostMen;
  // ---- Orders -------------------------------------------------------------
  // Everybody follows the orders of its part: s.post and s.chase, s.assault, the foreman's order. A furnace may have its own instead,
  // kept for each part in b.own: guard {post,gate,spot,chase}, attack {start,size,gates,form,cry}, army {order}.
  const common=(s,role)=>role==="guard"?{post:s.post,gate:-1,spot:-1,chase:s.chase}:role==="attack"?{...s.assault,gates:[...s.assault.gates]}:{order:s.hero?.order||"follow"};
  const ownOf=(b,role=b?.role)=>b?.k==="camp"&&b.role===role&&b.own?.[role]||null;
  const orderOf=(s,b,role=b.role)=>ownOf(b,role)||common(s,role);
  // on: its own orders, which begin as the common ones; off: back to those.
  function detach(s,i,on=true){const b=s.b[i];if(b?.k!=="camp")return;if(!on)delete b.own[b.role];else b.own[b.role]||=common(s,b.role);rouse(s,i)}
  function direct(s,i,change){const b=s.b[i];if(b?.k!=="camp")return;detach(s,i);Object.assign(b.own[b.role],change);rouse(s,i)}
  // The same orders for every furnace that has the same part.
  function copyOwn(s,i){const b=s.b[i];let n=0;if(b?.k==="camp")for(const c of camps(s))if(c!==b&&c.role===b.role){if(ownOf(b))c.own[c.role]=JSON.parse(JSON.stringify(ownOf(b)));else delete c.own[c.role];rouse(s,c.i);n++}return n}
  function rouse(s,i){for(const m of s.men)if(m.from===i){m.home=null;m.foe=0}}
  // The attackers of one furnace with its own orders, or (null) all who go by the common ones.
  const ofGroup=(s,i)=>o=>{const own=ownOf(s.b[o.from],"attack");return i==null?!own:o.from===i&&!!own};
  const canCall=(s,u)=>!!recruits[u]&&(!recruits[u].need||has(s,recruits[u].need));
  // Gives a furnace its part. Those it has called already take it as well; whoever is over the river first comes home with the foreman.
  function assign(s,i,role){
    const b=s.b[i];if(b?.k!=="camp"||!roles[role]||b.role===role)return false;b.role=role;
    for(const o of s.stock)if(o.from===i&&o.k!=="chief")o.role=role;for(const m of s.men)if(m.from===i){m.role=role;m.home=null;m.foe=0}
    s.events.push(["role",i,role]);return true;
  }
  // The stock of one furnace (b.queue): paid for when it is ordered. Every kind has a line of its own, and all the lines move at once,
  // one body at a time in each (b.calls: {u, left, span}). loop: whenever one has come out, the same is bought again; what cannot be paid yet waits in b.owed.
  const short=(s,u)=>s.free?"":s.rice<u.rice?"rice":s.ore<oreOf(s,u)?"ore":"";
  function pay(s,u,back=0){if(!s.free){const n=back?-1:1;s.ore-=n*oreOf(s,u);s.rice=Math.min(300,s.rice-n*u.rice)}}
  // How many of a kind are paid for and still to come, the one being called among them.
  const ordered=(b,u)=>b.queue.reduce((n,k)=>n+(k===u),0)+b.calls.some(c=>c.u===u);
  function enlist(s,i,u,n=1){
    const b=s.b[i];if(b?.k!=="camp"||s.over||!canCall(s,u))return 0;
    let got=0;while(got<n&&ordered(b,u)+b.owed.filter(k=>k===u).length<mostOrders&&!short(s,recruits[u])){pay(s,recruits[u]);b.queue.push(u);got++}if(got)b.unit=u;return got;
  }
  // Takes one of a kind out of the stock, the last first, or everything. It is paid back in full, even when it had been begun.
  function cancel(s,i,u=null){
    const b=s.b[i];if(b?.k!=="camp")return false;let gone=[];
    if(u===null){gone=[...b.queue.splice(0),...b.calls.splice(0).map(c=>c.u)];b.owed.length=0}
    else{const at=b.queue.lastIndexOf(u),on=b.calls.findIndex(c=>c.u===u),due=b.owed.lastIndexOf(u);if(due>=0)b.owed.splice(due,1);if(at>=0)gone=b.queue.splice(at,1);else if(on>=0)gone=b.calls.splice(on,1).map(c=>c.u)}
    for(const k of gone)pay(s,recruits[k],1);return gone.length>0;
  }
  function repeat(s,i,on){const b=s.b[i];if(b?.k!=="camp")return;b.loop=on;if(!on)b.owed.length=0}
  // Buys the same stock for all the other furnaces, in turns, as far as it can be paid.
  function copyOrders(s,i){const b=s.b[i];let n=0;if(b?.k==="camp"){const all=camps(s).filter(c=>c!==b);for(const c of all)repeat(s,c.i,b.loop);for(const u of [...b.calls.map(c=>c.u),...b.queue])for(const c of all)n+=enlist(s,c.i,u)}return n}
  // How fast a furnace works through its lines, in seconds of a recruit's time a second.
  const callPace=(s,b)=>linked(s,b.i)?calling(b.lv)*(b.sick>0?.5:1)*support(s,b).work*craft(s,"camp")/(has(s,"camp1")?.7:1):0;
  function summon(s,b,dt){
    const pace=callPace(s,b);
    for(const c of b.calls)if((c.left-=dt*pace)<=0){b.work=.6;if(b.loop)b.owed.push(c.u);s.stock.push({k:c.u,lv:b.lv,from:b.i,role:b.role});s.fx.push({k:"call",x:X(b.i),y:Y(b.i),t:0});s.events.push(["summon",b.i,c.u])}
    b.calls=b.calls.filter(c=>c.left>0);
    for(let n=0;n<b.queue.length&&!packed(s,b);){const u=b.queue[n];if(b.calls.some(c=>c.u===u)){n++;continue}b.queue.splice(n,1);b.calls.push({u,left:recruits[u].time,span:recruits[u].time})}
    for(let n=0;n<b.owed.length;){const u=b.owed[n];if(short(s,recruits[u])){n++;continue}b.owed.splice(n,1);pay(s,recruits[u]);b.queue.push(u)}
  }
  // What keeps a furnace waiting: "" while it works.
  function idle(s,b){
    if(b.calls.length)return "";if(!b.queue.length)return b.owed.length?short(s,recruits[b.owed[0]]):"order";
    return packed(s,b)?"full":"";
  }
  // ---- Bosses -------------------------------------------------------------
  // s.boss is set from the first moment of the rite until the boss has fallen in the other yard: {type, left (seconds of the rite), gate, at (the seat it went to)}.
  const altar=s=>{for(const i of sites(s))if(s.b[i]?.k==="altar")return s.b[i];return null},calm=(s,lv)=>(1-.04*(Math.min(lv,10)-1))*.985**Math.max(0,lv-10)*(1-.15*rank(s,"boss5"));
  const canBoss=(s,type)=>Object.hasOwn(bosses,type)&&(!!s.free||has(s,bosses[type].need));
  // What stands in the way of a boss: "" for nothing.
  function bossBar(s,type){
    const b=altar(s),v=bosses[type];if(!b)return "ボス召喚施設がありません";if(b.raise)return "建設中です";
    if(s.boss)return s.boss.left>0?"召喚の儀式の途中です":troops[s.boss.type].name+"が倒されるまで、次は召喚できません";
    if(s.bossWait>0)return "あと"+Math.ceil(s.bossWait)+"秒で、次のボスを召喚できます";
    if(prep(s))return "準備期間が終わるまでは召喚できません";
    if(!canBoss(s,type))return "研究「"+study[v.need].name+"」が必要です";
    if(!s.free&&s.ore<v.ore)return "ジェムが足りません";if(!s.free&&s.rice<v.rice)return "米が足りません（"+v.rice+"必要）";
    return "";
  }
  function callBoss(s,type,gate=-1){
    if(s.over||s.solo||bossBar(s,type))return false;const v=bosses[type];if(!s.free){s.ore-=v.ore;s.rice-=v.rice}
    s.boss={type,left:riteOf(type),gate:s.spans[gate]!=null?gate:-1,at:-1};s.events.push(["rite",type]);return true;
  }
  // The rite is broken when its building falls; the boss itself is gone when it has fallen, or has no yard left to walk to.
  function rite(s,dt){
    if(s.bossWait>0){s.bossWait=Math.max(0,s.bossWait-dt);if(!s.bossWait)s.events.push(["bossrest"])}
    if(!(s.boss?.left>0))return;const b=altar(s);
    if(!b){s.boss=null;s.bossWait=s.bossSpan=20;s.events.push(["ritebroken"]);return}
    s.boss.left-=dt*(b.sick>0?.5:1);b.work=.2;if(s.boss.left>0)return;
    s.boss.left=0;depart(s,{from:b.i,type:s.boss.type,lv:b.lv,vigor:brood(b.lv)*heat(s),gate:s.boss.gate,sq:0,line:false,lag:0,place:0,pace:0,cry:"none"});
    s.fx.push({k:"call",x:X(b.i),y:Y(b.i),t:0});s.events.push(["bossout",s.boss.type]);
  }
  function bossDown(s){
    if(!s.boss||s.boss.left>0)return;const type=s.boss.type;s.boss=null;
    s.bossWait=s.bossSpan=Math.round(bosses[type].rest*calm(s,altar(s)?.lv||1));s.events.push(["bossdown",type]);
  }
  // A boss takes its moves in turn: it stops, marks the ground, and strikes when the mark runs out. Returns true while it stands still.
  function act(s,o,d,dt){
    const root=Math.sqrt(o.vigor);
    if(d.lead&&(o.horn=(o.horn||0)-dt)<=0){o.horn=.5;for(const q of s.foes)if(q!==o&&q.sent&&!troops[q.type].boss&&off(q,o.x,o.y)<d.lead)q.led=s.t+.7}
    if(o.cast){
      if((o.cast.t-=dt)>0)return true;const m=o.cast.m;
      for(const q of o.cast.marks){
        for(const n of sites(s)){const b=s.b[n];if(!b||off(q,X(n),Y(n))>q.r+.1)continue;if(m.sick)b.sick=Math.max(b.sick||0,m.sick);if(m.numb&&(!m.stops||m.stops.includes(b.k)))b.numb=Math.max(b.numb||0,m.numb);harm(s,b,m.hit*root*(flat(b.k)?m.wash||1:towers.includes(b.k)?m.tower||1:1))}
        const h=s.hero;if(h?.out&&off(q,h.x,h.y)<=q.r+.12)siegeHero.harm?.(s,30);for(const p of s.men)if(!p.away&&off(q,p.x,p.y)<=q.r+.1)hurtMan(s,p,m.hit*root*.6*(m.men||1));s.fx.push({k:"slam",x:q.x,y:q.y,r:q.r,tint:q.tint,t:0});
      }
      // However many marks touch the headquarters, it is one blow.
      if(o.cast.marks.some(q=>off(q,C,s.g.cy)<=q.r+1.2))damageCore(s,m.hit*root*.3);
      if(m.drain)s.power=Math.max(0,s.power-m.drain);
      s.omens=s.omens.filter(q=>!o.cast.marks.includes(q));o.cast=null;o.rest=4;if(d.hot)o.hot=d.hot;s.events.push(["slam"]);return false;
    }
    // Half a minute in one place is enough: then it moves up for a while.
    if(o.stay&&(o.stood=(o.stood||0)+dt)>30)o.stay=false;else if(!o.stay&&o.stood>0)o.stood-=dt*3;
    if((o.rest=(o.rest??3)-dt)>0)return !!o.stay;
    const m=d.moves[d.heads?o.hp>o.max*2/3?0:o.hp>o.max/3?1:2:(o.turn||0)%d.moves.length];o.rest=.6;
    if(m.heal){o.turn=(o.turn||0)+1;if(o.hp<o.max){o.hp=Math.min(o.max,o.hp+o.max*m.heal);s.fx.push({k:"slam",x:o.x,y:o.y,r:1.2,tint:"green",t:0})}return false}
    if(m.call){o.turn=(o.turn||0)+1;for(let n=0;n<m.call;n++){spawn(s,small[n%3],o.cell,o.vigor*.6,true);const q=s.foes[s.foes.length-1];q.x=o.x+Math.cos(n*1.05)*.8;q.y=o.y+Math.sin(n*1.05)*.8}return false}
    const seen=[];for(const n of sites(s)){const b=s.b[n],g=off(o,X(n),Y(n));if(solid(b)&&g<=m.reach)seen.push([g-(m.guns&&towers.includes(b.k)?9:0)+(b.k==="wall"?4:0),X(n),Y(n)])}
    if(off(o,C,s.g.cy)<=m.reach+1)seen.push([2,C,s.g.cy]);const h=s.hero;if(h?.out&&off(o,h.x,h.y)<=m.reach)seen.push([m.guns?3:0,h.x,h.y]);
    if(d.hold&&!(o.stood>0&&!o.stay))o.stay=sites(s).some(n=>s.b[n]&&!s.b[n].raise&&towers.includes(s.b[n].k)&&off(o,X(n),Y(n))<=m.reach);
    if(!seen.length)return false;
    // Marks keep a little apart, so that several of them do not fall on one plot.
    const marks=[],wind=m.wind||1.2;seen.sort((a,b)=>a[0]-b[0]);
    if(m.self)marks.push([0,o.x,o.y]);else for(const q of seen)if(marks.length<m.n&&marks.every(p=>Math.hypot(p[1]-q[1],p[2]-q[2])>m.r*.9))marks.push(q);
    o.turn=(o.turn||0)+1;o.cast={m,t:wind,marks:marks.map(([,x,y])=>({x,y,r:m.r,t:wind,T:wind,tint:m.tint,by:o.id}))};s.omens.push(...o.cast.marks);return true;
  }

  // ---- Soldiers ----------------------------------------------------------
  // One of s.men: {id,k,role,from,lv,vigor,hp,max,x,y,cell,face,step,hit,cd,swing,army,away}. k: a type of troops. from: the plot of its furnace.
  // army: walks with the foreman just now, who moves it (siege-army.js). away: not in this yard now.
  const vigorOf=(s,lv)=>brood(lv)*heat(s)*(1+.15*rank(s,"drill"));
  function muster(s,o){
    const free=s.g.around[o.from].find(a=>!blocked(s.map[a])&&!solid(s.b[a])&&!s.g.inCore(a))??o.from,vigor=vigorOf(s,o.lv),hp=soldiers[o.k].hp*vigor;
    s.men.push({id:s.next++,k:o.k,role:o.role,from:o.from,lv:o.lv,vigor,hp,max:hp,x:X(free),y:Y(free),cell:free,face:1,step:0,hit:0,cd:0,swing:0,army:false,away:false});
  }
  // Those who belong in the yard step out of the furnace while there is room for them; attackers go in.
  function changeOver(s){
    if(s.stock.some(o=>!waits(o))){
      const out=new Map();for(const m of s.men)out.set(m.from,(out.get(m.from)||0)+1);
      s.stock=s.stock.filter(o=>{if(waits(o))return true;const b=s.b[o.from],n=out.get(o.from)||0;if(s.men.length>=mostMen||b?.k==="camp"&&n>=holdOf(s,b))return true;out.set(o.from,n+1);muster(s,o);return false});
    }
  }
  // One step towards a point, around rocks and water, and around buildings where that is no detour. True once it is there.
  function walk(s,m,x,y,dt,pace=soldiers[m.k].pace){
    x=Math.max(0,Math.min(N-1,x));y=Math.max(0,Math.min(s.g.h-1,y));
    const far=Math.hypot(x-m.x,y-m.y);if(far<.08){m.step=0;return true}
    const free=(x,y)=>{const a=Math.round(x),b=Math.round(y);return s.g.inside(a,b)&&!blocked(s.map[at(a,b)])&&!s.g.inCore(at(a,b))};
    let gx=x,gy=y;const goal=at(Math.round(x),Math.round(y));
    if(far>1.2&&m.cell!==goal){
      const n=shape(s);if(s.flows?.n!==n||s.flows.map.size>80)s.flows={n,map:new Map()};
      let cost=s.flows.map.get(goal);if(!cost)s.flows.map.set(goal,cost=flood(s,[goal],b=>solid(b)?3:0));
      let to=-1;for(const a of s.g.around[m.cell])if(cost[a]<(to<0?1e9:cost[to]))to=a;
      if(to>=0){const lane=(m.id%5-2)*.1;gx=X(to)+(X(to)===X(m.cell)?lane:0);gy=Y(to)+(Y(to)===Y(m.cell)?lane:0)}
    }
    const d=Math.hypot(gx-m.x,gy-m.y)||1,go=Math.min(d,pace*dt),u=m.x+(gx-m.x)/d*go,v=m.y+(gy-m.y)/d*go;
    if(free(u,m.y))m.x=u;if(free(m.x,v))m.y=v;m.cell=at(Math.round(m.x),Math.round(m.y));m.step+=dt*pace;if(Math.abs(gx-m.x)>.05)m.face=gx<m.x?-1:1;return false;
  }
  // What sets the three small ones apart, wherever they fight. o: a foe or one of s.men. all: those who stand on its side.
  const crowd=(o,k,all,dt)=>{const by=troops[k].pack;if(!by)return 1;if((o.count=(o.count||0)-dt)<=0){o.count=.5;let n=-1;for(const q of all)if((q.type||q.k)===k&&!q.away&&!q.dead&&q.hp>0&&off(q,o.x,o.y)<1.7)n++;o.pack=Math.max(0,Math.min(6,n))}return 1+by*(o.pack||0)};
  // Its first blow, and another every five seconds: worth so many seconds of striking.
  function rushed(s,o,k,x,y){const n=troops[k].rush;if(!n||s.t<(o.ram||0))return 0;o.ram=s.t+5;s.fx.push({k:"slam",x,y,r:.5,tint:"orange",t:0});return n}
  // Heals the four worst hurt beside it. Nobody is healed twice within a moment, however many healers there are.
  function mend(s,o,k,vigor,all,dt){
    const n=troops[k].mend;if(!n||(o.care=(o.care??1)-dt)>0)return;o.care=2;
    const hurt=all.filter(q=>q!==o&&(q.sent||q.role)&&q.guest==null&&!q.away&&!q.dead&&q.hp>0&&q.hp<q.max&&!(q.eased>s.t)&&off(q,o.x,o.y)<1.9).sort((a,b)=>a.hp/a.max-b.hp/b.max).slice(0,4);
    for(const q of hurt){q.hp=Math.min(q.max,q.hp+n*vigor);q.eased=s.t+1.5;s.fx.push({k:"mend",x:q.x,y:q.y,t:0})}
  }
  // Goes up to an enemy and strikes it.
  function fight(s,m,o,dt){
    const d=soldiers[m.k],near=d.reach+troops[o.type].size*.25;if(off(o,m.x,m.y)>near){walk(s,m,o.x,o.y,dt);return}
    m.face=o.x<m.x?-1:1;m.busy=1.2;if((m.cd-=dt)>0)return;m.cd=.6;m.swing=.22;if(!d.shot)meet(s,m,o);
    if(d.shot)s.fx.push({k:d.shot,x:m.x,y:m.y,X:o.x,Y:o.y,t:0});if(d.shot==="venom")o.slow=Math.max(o.slow,1);wound(s,o,d.power*(s.rage>0?1.25:1)*(.6*crowd(m,m.k,s.men,.6)+rushed(s,m,m.k,o.x,o.y))*Math.sqrt(m.vigor),d.pierce*Math.sqrt(m.vigor));
  }
  function hurtMan(s,m,n){if(m.hp<=0)return;m.hp-=n*soldiers[m.k].hurt;m.hit=.1;m.calm=4;if(m.hp<=0){s.fx.push({k:"puff",x:m.x,y:m.y,t:0});s.events.push(["manlost",m.k,m.role])}}
  // ---- Melee --------------------------------------------------------------
  // The one who is struck gives a little ground, unless it is big. Only in one's own yard: over the river the other machine moves them.
  function shove(s,q,x,y,n){
    const d=Math.hypot(q.x-x,q.y-y)||1,u=q.x+(q.x-x)/d*n,v=q.y+(q.y-y)/d*n,a=Math.round(u),b=Math.round(v);if(!s.g.inside(a,b))return;
    const i=at(a,b);if(blocked(s.map[i])||s.g.inCore(i)||solid(s.b[i]))return;q.x=u;q.y=v;q.cell=i;
  }
  // m strikes o: sparks between them, and o steps back.
  function meet(s,m,o){
    if(s.raid||o.guest!=null||o.fixed)return;o.busy=1.2;if((m.id+(m.blows=(m.blows||0)+1))%2===0)s.fx.push({k:"clash",x:(m.x+o.x)/2,y:(m.y+o.y)/2,t:0});
    if(!(o.ice>0)&&!(o.air>0)&&!troops[o.type].boss&&o.type!=="chief"&&o.type!=="rice")shove(s,o,m.x,m.y,.1);
  }
  // The small ones leave the road for a soldier who is near, at most three to one, and strike blow by blow. True while it fights.
  function engage(s,o,d,dt){
    if(d.bold||d.boss||d.cast||o.type==="chief")return false;
    if((o.look=(o.look||0)-dt)<=0){
      o.look=.35+o.id%5*.03;const was=o.rival;o.rival=0;let far=2.4;
      for(const m of s.men){if(m.away||!(m.hp>0))continue;const a=o.x-m.x,b=o.y-m.y;if(a>far||a<-far||b>far||b<-far)continue;const g=Math.sqrt(a*a+b*b)+(m.id!==was&&m.ganged>s.t?m.gang*.5:0);if(g<far&&!(m.id!==was&&m.ganged>s.t&&m.gang>=3)){far=g;o.rival=m.id}}
      const m=o.rival&&s.men.find(m=>m.id===o.rival);if(m){m.gang=m.ganged>s.t?m.id===was?Math.max(1,m.gang):m.gang+1:1;m.ganged=s.t+.6}
    }
    const m=o.rival&&s.men.find(m=>m.id===o.rival&&!m.away&&m.hp>0);if(!m){o.rival=0;return false}
    const g=off(m,o.x,o.y);o.dir=[m.x-o.x,m.y-o.y];
    if(g>.72){
      const go=(o.pace||d.speed)*1.25*(o.slow>0?.5:1)*dt/g,x=o.x+(m.x-o.x)*go,y=o.y+(m.y-o.y)*go,i=at(Math.round(x),Math.round(y));
      if(!s.g.inside(Math.round(x),Math.round(y))||blocked(s.map[i])||s.g.inCore(i)||solid(s.b[i])){o.rival=0;return false}
      o.x=x;o.y=y;o.cell=i;return true;
    }
    o.busy=1.2;if((o.cool=(o.cool||0)-dt)>0)return true;o.cool=.6;o.biting=.2;
    hurtMan(s,m,d.bite*Math.sqrt(o.vigor)*(o.sent?.6*crowd(o,o.type,s.foes,.6)+rushed(s,o,o.type,m.x,m.y):.6));if(m.k!=="rice")shove(s,m,o.x,o.y,.07);return true;
  }
  // Where many meet it becomes a battle: the soldiers shout and strike a quarter harder, and after a victory a while longer.
  // s.melee: seconds without a fight until it is over; s.rage: seconds the shout still lasts.
  function battle(s,dt){
    if(s.rage>0)s.rage-=dt;let men=0,foes=0;for(const m of s.men)if(m.busy>0){m.busy-=dt;men++}for(const o of s.foes)if(o.busy>0){o.busy-=dt;foes++}
    if(s.melee>0){
      if(men&&foes){s.melee=3;s.rage=Math.max(s.rage,1)}
      else if((s.melee-=dt)<=0){
        s.melee=0;const home=s.men.filter(m=>!m.away&&m.hp>0);s.quiet=s.t+15;
        if(home.length){s.rage=12;for(const m of home){m.hp=Math.min(m.max,m.hp+m.max*.25);if(m.id%2)s.fx.push({k:"mend",x:m.x,y:m.y,t:0})}s.events.push(["cheer",s.tally.killed-(s.felled||0)])}else s.events.push(["routed"]);
      }
    }else if(men>=4&&foes>=5&&!(s.quiet>s.t)){s.melee=3;s.rage=1;s.felled=s.tally.killed;let x=0,y=0;for(const m of s.men)if(m.busy>0){x+=m.x/men;y+=m.y/men}s.events.push(["battle",[x,y]])}
  }
  // Whom an enemy meets on its way.
  const inWay=(s,o)=>{let best=null,far=.75;for(const m of s.men){const a=o.x-m.x,b=o.y-m.y;if(a>.75||a<-.75||b>.75||b<-.75||m.away||!(m.hp>0))continue;const g=Math.sqrt(a*a+b*b);if(g<far){far=g;best=m}}return best};
  // The plot where soldier n of all stands: the nearest one that is free.
  function stand(s,m,n,all){
    const land=landings(s),b=s.b[m.from]?.k==="camp"?m.from:s.g.core,o=m.role==="guard"&&(ownOf(s.b[m.from],"guard")||common(s,"guard")),post=o?o.post==="spot"&&o.spot<0?"camp":o.post:m.role,ends=land[o?.gate]!=null?[land[o.gate]]:land;let x,y;
    if(post==="bridge"&&ends.length){const e=ends[n%ends.length],row=Math.floor(n/ends.length),side=Math.sign(C-X(e))||1;x=X(e)+side*(1+Math.floor(row/3));y=Y(e)+[0,1,-1][row%3]}
    else if(post==="core"){const a=n/all*Math.PI*2;x=C+Math.cos(a)*2.6;y=s.g.cy+Math.sin(a)*2.6}
    // All round the yard, a little towards the river, where the other side lands.
    else if(post==="all"){const a=(n+.5)/all*Math.PI*2;x=C+Math.cos(a)*N*.3;y=s.g.cy+Math.sin(a)*s.g.h*.3}
    else if(post==="spot"){const a=n*2.4,r=n?.55+n*.09:0;x=X(o.spot)+Math.cos(a)*r;y=Y(o.spot)+Math.sin(a)*r}
    else if(post==="army"){x=C+n%5-2;y=s.g.cy+3+Math.floor(n/5)}
    else{const a=n*2.4;x=X(b)+Math.cos(a)*(1.1+n*.05);y=Y(b)+Math.sin(a)*(1.1+n*.05)}
    let best=null,far=1e9;for(let v=-3;v<4;v++)for(let u=-3;u<4;u++){const a=Math.round(x)+u,c=Math.round(y)+v;if(!s.g.inside(a,c))continue;const i=at(a,c);if(blocked(s.map[i])||s.g.inCore(i)||solid(s.b[i]))continue;const g=Math.hypot(a-x,c-y);if(g<far){far=g;best=[a+(n%3-1)*.16,c+(n%2)*.2-.1]}}
    return best||[m.x,m.y];
  }
  function guardYard(s,dt){
    if(!s.men.length)return;
    const top=camps(s).reduce((n,b)=>Math.max(n,b.lv),0),seen={},all={};const part=m=>ownOf(s.b[m.from],"guard")&&m.role==="guard"?m.from:m.role,claims=new Map();for(const m of s.men)if(!m.army){all[part(m)]=(all[part(m)]||0)+1;if(m.foe)claims.set(m.foe,(claims.get(m.foe)||0)+1)}let inside=false;
    for(const m of s.men){
      if(m.hp<=0)continue;if(m.away)continue;
      if(m.hit>0)m.hit-=dt;if(m.swing>0)m.swing-=dt;if(m.calm>0)m.calm-=dt;else if(m.hp<m.max)m.hp=Math.min(m.max,m.hp+m.max*.03*dt);
      // At home everybody is trained up to the best furnace.
      const lv=Math.max(m.lv,top),v=vigorOf(s,lv);if(v!==m.vigor){const max=soldiers[m.k].hp*v;m.hp*=max/m.max;m.max=max;m.vigor=v;m.lv=lv}
      mend(s,m,m.k,m.vigor,s.men,dt);if(m.army)continue;const g=part(m),n=seen[g]=(seen[g]??-1)+1;
      if((m.look=(m.look||0)-dt)<=0||m.home==null){
        m.look=.4+m.id%5*.03;m.home=stand(s,m,n,all[g]);const o=m.role==="guard"&&(ownOf(s.b[m.from],"guard")||common(s,"guard")),whole=o&&o.post==="all",leash=whole?99:o?chases[o.chase].far:{army:3.5,attack:1.8}[m.role],was=m.foe;let far=1e9;m.foe=0;
        for(const o of s.foes)if(!o.dead&&off(o,m.home[0],m.home[1])<leash){const g=off(o,m.x,m.y)+(whole?1.6*((claims.get(o.id)||0)-(o.id===was)):0);if(g<far){far=g;m.foe=o.id}}
        // Those who hold the whole yard share the enemies out among themselves.
        if(m.foe!==was){if(was)claims.set(was,claims.get(was)-1);if(m.foe)claims.set(m.foe,(claims.get(m.foe)||0)+1)}
      }
      const o=m.foe&&s.foes.find(o=>o.id===m.foe&&!o.dead);if(o)fight(s,m,o,dt);else{
        m.foe=0;const there=walk(s,m,...m.home,dt);
        // An attacker at its furnace goes in and waits there.
        if(m.role==="attack"&&(there||s.b[m.from]?.k!=="camp"||off(m,X(m.from),Y(m.from))<1.6)){m.inside=inside=true;s.stock.push({k:m.k,lv:m.lv,from:m.from,role:"attack"})}
      }
    }
    if(inside)s.men=s.men.filter(m=>!m.inside);
    if(s.men.some(m=>m.hp<=0))s.men=s.men.filter(m=>m.hp>0);
  }

  // Squads that need no signal. nightfall: those who go by the night.
  function sallies(s,start){
    if(s.solo||prep(s)||!s.stock.length)return;const list=camps(s).filter(b=>b.role==="attack"),alone=list.filter(b=>ownOf(b));
    for(const [i,a,hold] of [[null,s.assault,list.filter(b=>!ownOf(b)).reduce((n,b)=>n+holdOf(s,b),0)],...alone.map(b=>[b.i,ownOf(b),holdOf(s,b)])]){
      if(a.start!==start)continue;const only=ofGroup(s,i);if(start==="night"||stocked(s,null,only)>=Math.max(1,Math.min(a.size||hold,hold)))launch(s,{...a,only});
    }
  }
  // Everybody at once: each group by its own orders. i: only the group of that furnace.
  function launchAll(s,i=null){
    const groups=i!=null?[[i,orderOf(s,s.b[i])]]:[[null,s.assault],...camps(s).filter(b=>ownOf(b,"attack")).map(b=>[b.i,ownOf(b)])];
    return groups.reduce((n,[at,a])=>n+launch(s,{...a,only:i!=null&&!ownOf(s.b[i])?o=>o.from===i:ofGroup(s,at)}),0);
  }
  // Sends the summoned out. only: whom. pick: {kind: how many}, or null for all. gates: bridges, shared evenly; none = the nearest.
  // Returns how many set out.
  function launch(s,{only=null,pick=null,gates=[],form="line",cry="none"}={}){
    if(s.over||s.solo||prep(s))return 0;
    if(!forms[form])form="line";
    const left={},gone=[];for(const k of [...party,"chief"])left[k]=pick?Math.max(0,Math.floor(pick[k]||0)):Infinity;
    const goes=o=>{return (!only||only(o))&&left[o.k]>0&&(left[o.k]--,gone.push(o))};s.stock.sort((a,b)=>b.lv-a.lv);s.stock=s.stock.filter(o=>!(waits(o)&&goes(o)));
    // Attackers who are still on their way in set out from where they stand.
    s.men=s.men.filter(m=>!(m.role==="attack"&&!m.army&&!m.away&&m.hp>0&&goes(m)));
    if(!gone.length)return 0;
    const price=cryPrice(cry,gone.length);if(!s.free&&s.rice<price||!cries[cry])cry="none";else if(!s.free)s.rice-=price;
    gates=[...new Set(gates)].filter(n=>s.spans[n]!=null);if(!gates.length)gates=[-1];
    // Kind by kind, so that every bridge gets its share of each; the tough leave first.
    const place=o=>o.k==="chief"?0:o.k==="rice"?1:troops[o.k].cast?3:2;gone.sort((a,b)=>place(a)-place(b));
    const from=camps(s),id=s.next++,each=gates.map(()=>({n:0,pace:9})),squad=[];
    gone.forEach((o,n)=>{
      const g=n%gates.length,type=o.k;each[g].pace=Math.min(each[g].pace,troops[type].speed);
      squad.push({type,lv:o.lv,vigor:brood(o.lv)*heat(s),...(o.vigor?{spot:[o.x,o.y,o.cell]}:{}),g,gate:gates[g],from:s.b[o.from]?.k==="camp"?o.from:from.length?from[n%from.length].i:s.g.core,lag:[0,0,.7,1.4][place(o)],place:[0,0,2,4][place(o)],sq:id*8+g,line:form==="line",cry,at:.1+(from.length?Math.floor(n/from.length)*.3:n*.2)});
    });
    if(form==="wave")squad.forEach((o,n)=>{const part=Math.floor(n/gates.length)%3;o.at=.1+part*8+Math.floor(n/3/Math.max(1,from.length))*.3});
    const swift=1+.08*rank(s,"swift");for(const o of squad){if(o.line)o.pace=each[o.g].pace;if(swift>1)o.pace=Math.min(2,(o.pace||troops[o.type].speed)*swift);delete o.g;s.lining.push(o)}
    s.events.push(["launch",{n:squad.length,gates}]);return squad.length;
  }
  // One of a squad steps out of a furnace (or the headquarters when none is left) and walks to its bridge.
  function depart(s,o){
    const i=o.from,free=a=>!blocked(s.map[a])&&!solid(s.b[a])&&!s.g.inCore(a);
    let door=s.g.around[i].find(free);
    if(door==null&&s.g.inCore(i)){let far=9;for(let a=0;a<s.g.cells;a++)if(free(a)&&gap(a,i)<far){far=gap(a,i);door=a}}
    s.out.push({id:s.next++,type:o.type,x:o.spot?o.spot[0]:X(i),y:o.spot?o.spot[1]:Y(i)+.3,cell:o.spot?o.spot[2]:door??i,lane:chance(s)*.6-.3,lv:o.lv,vigor:o.vigor,step:chance(s),gate:o.gate,sq:o.sq,line:o.line,lag:o.lag,place:o.place,pace:o.pace,cry:o.cry});
  }
  // The tough wait nearest to the bridge, those who strike from afar behind them.
  const atPost=(o,way)=>way<2.5+o.place+o.id%2;
  // A squad in line starts over the bridge when its last member has come near.
  function gather(s){
    const late=new Set(s.lining.map(o=>o.sq));for(const o of s.out)if(o.line&&!o.go&&!atPost(o,road(s,o.gate)[o.cell]))late.add(o.sq);
    for(const o of s.out)if(o.line&&!o.go&&!late.has(o.sq))o.go=true;
  }
  function leaveBy(s,o,dt){
    const cost=road(s,o.gate),way=cost[o.cell],pace=((o.go||!o.line)&&o.pace||troops[o.type].speed)*1.2;o.step+=dt*pace;
    const gx=X(o.cell)+o.lane,gy=Y(o.cell)+o.lane,far=Math.hypot(gx-o.x,gy-o.y),m=pace*dt;
    if(far>m){o.x+=(gx-o.x)*m/far;o.y+=(gy-o.y)*m/far;return}
    if(o.line&&atPost(o,way)&&(!o.go||(o.lag-=dt)>0)){o.step-=dt*pace;return}
    if(way<=0){o.gone=true;s.tally.sent++;s.events.push(["cross",{k:o.type,v:o.vigor,y:Y(o.cell),lv:o.lv,...(o.pace?{p:o.pace}:{}),...(o.cry!=="none"?{c:o.cry}:{})}]);return}
    let to=-1;for(const a of s.g.around[o.cell])if(to<0||cost[a]<cost[to])to=a;o.cell=to;
  }

  // ---- Combat ------------------------------------------------------------
  const off=(o,x,y)=>{const a=o.x-x,b=o.y-y;return Math.sqrt(a*a+b*b)};
  // raid: the stage of a foreman who fights over there; what is struck belongs to the other machine. guest: such a foreman, seen from here.
  function wound(s,o,damage,pierce=0){
    if(s.raid){s.raid(o,damage);return}if(o.guest!=null){o.sum=(o.sum||0)+damage;o.hit=.1;return}
    if(o.cry==="guard")damage*=cries.guard.cut;if(troops[o.type].armor)damage*=1+.15*rank(s,"slug");
    const kin=troops[o.type];if(o.led>s.t)damage*=.7;if(kin.boss)damage*=(o.hot>0?1.6:1)*(kin.proof?.[s.by]||1);
    const armor=Math.max(0,(o.torn?0:kin.armor||0)*Math.sqrt(o.vigor)-pierce);
    o.hp-=Math.max(damage*.2,damage-armor);o.hit=.1;
    if(o.hp<=0&&!o.dead){
      o.dead=true;s.ore+=troops[o.type].pay*(1+.5*rank(s,"loot"));s.rp+=.15*rank(s,"soul");s.tally.killed++;
      s.fx.push({k:"puff",x:o.x,y:o.y,t:0,big:troops[o.type].size>1.2});s.events.push(["kill",o.type]);
      if(troops[o.type].boss){s.omens=s.omens.filter(q=>q.by!==o.id);for(let n=0;n<5;n++)s.fx.push({k:"boom",x:o.x+chance(s)*2-1,y:o.y+chance(s)*2-1,r:1.3,t:-n*.13});s.events.push(["felled",o.type,o.from]);if(kin.last)farewell(s,o,kin.last)}
    }
  }
  // The last blow of one that falls.
  function farewell(s,o,q){
    const n=q.hit*Math.sqrt(o.vigor);for(const i of sites(s)){const b=s.b[i];if(b&&off(o,X(i),Y(i))<=q.r)harm(s,b,n)}
    for(const p of s.men)if(!p.away&&off(o,p.x,p.y)<=q.r)hurtMan(s,p,n*.5);if(off(o,C,s.g.cy)<=q.r+1.2)damageCore(s,n*.5);
    for(const tint of ["green","orange","blue"])s.fx.push({k:"slam",x:o.x,y:o.y,r:q.r*(tint==="green"?1:tint==="orange"?.75:.5),tint,t:0});s.events.push(["slam"]);
  }
  function burst(s,x,y,r,damage,q={}){
    for(const o of s.foes)if(!o.dead){const d=off(o,x,y);if(d<r+.25){wound(s,o,damage*(d<r*.5?1:.65),99);if(q.stick)o.slow=Math.max(o.slow,q.stick)}}
    s.fx.push({k:"boom",x,y,r,t:0,...(q.rice?{rice:true}:{})});
  }
  function harm(s,b,n){
    // A shield pays for the blow with electricity.
    if(b.k!=="shield"||s.power>0)for(const at of shields(s)){const g=s.b[at];if(g?.k==="shield"&&!g.raise&&s.power>0&&covers(g.i,b.i,reach(s,g))){
      const strong=4*f(g.lv),used=Math.min(s.power,n/strong);s.power-=used;n-=used*strong;g.work=.2;if(n<=0){b.guard=.15;return}
    }}
    b.hp-=n;b.flash=.12;
    if(b.hp<=0&&s.b[b.i]===b){if(rank(s,"repair")>1&&!b.raise)s.ore+=Math.floor(invested(s,b)*.5);if(b.k==="camp")cancel(s,b.i);s.b[b.i]=null;s.rev++;s.fx.push({k:"wreck",x:X(b.i),y:Y(b.i),t:0});s.events.push(["lost",b.k])}
  }
  function damageCore(s,n){
    s.hp=Math.max(0,s.hp-n);s.coreFlash=.15;s.events.push(["core"]);
    if(s.hp<=0&&!s.over){s.over=true;s.events.push(["fall"])}
  }
  const cap=b=>b.k==="cannon"?24+8*b.lv:90+30*b.lv;
  const bonus=(s,k)=>(maps[s.style].bonus[k]||1)*(towers.includes(k)?1+.1*rank(s,"powder"):1);
  // Puts them in the order of their distance.
  const lined=(list,x,y)=>{const far=new Map();for(const o of list)far.set(o,off(o,x,y));return list.sort((a,c)=>far.get(a)-far.get(c))};
  // Only the first n of that order.
  function nearest(list,x,y,n){
    const some=[],far=[];
    for(const o of list){const a=o.x-x,b=o.y-y,d=Math.sqrt(a*a+b*b);let k=some.length;if(k>=n&&d>=far[k-1])continue;while(k&&far[k-1]>d)k--;some.splice(k,0,o);far.splice(k,0,d);if(some.length>n){some.pop();far.pop()}}
    return some;
  }
  function shoot(s,b,dt){
    b.cd-=dt*tempo(s)*(b.lit?has(s,"lamp2")?1.4:1.25:1)*(b.sick>0?.5:1);if(b.cd>0)return;
    const d=kinds[b.k],x=X(b.i),y=Y(b.i),r=reach(s,b),e=E.of(b),strong=might(b.lv)*bonus(s,b.k)*e.power,sound=name=>s.events.push(e.cue?["sound",{cue:e.cue,i:b.i}]:[name]);
    if(d.ammo&&b.ammo<=0)return;
    // Whoever stands on a plot of the circle is in range.
    const rr=r*r+.01,near=[];for(const o of s.foes){const a=Math.round(o.x)-x,b=Math.round(o.y)-y;if(a*a+b*b<=rr&&!o.dead&&!(o.veil>0))near.push(o)}if(!near.length){b.cd=.1;return}
    // One that draws the fire is shot at before all others.
    if(near.length>1&&near.some(o=>troops[o.type].taunt&&!o.torn)){const some=near.filter(o=>troops[o.type].taunt&&!o.torn);near.length=0;near.push(...some)}
    if(b.k==="cannon"){
      // Neighbours within one plot can only stand in the nine squares around.
      const box=new Map(),key=(x,y)=>(Math.floor(y)+2)*64+Math.floor(x)+2;for(const o of near){const k=key(o.x,o.y),l=box.get(k);l?l.push(o):box.set(k,[o])}
      let best,score=-1;for(const o of near){
        let n=-off(o,C,s.g.cy)*.05;
        for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const l=box.get(key(o.x+u,o.y+v));if(l)for(const q of l)n+=off(q,o.x,o.y)<1}
        if(n>score){score=n;best=o}
      }
      b.cd=1.15*e.cd;b.ammo=Math.max(0,b.ammo-e.feed*feed(s));b.fire=.12;b.aim=Math.atan2(best.y-y,best.x-x);
      const lead=.4*troops[best.type].speed*(best.slow>0?.5:1),way=best.dir||[0,0];
      s.shells.push({x,y,tx:best.x+way[0]*lead,ty:best.y+way[1]*lead,t:0,time:.45,damage:26*strong*(has(s,"cannon2")?1.4:1),r:(e.blast||.85)*(1+.15*rank(s,"cannon4")),split:has(s,"cannon3"),...(e.rice?{rice:true,stick:e.stick}:{})});
      sound("mortar");return;
    }
    if(b.k==="gun"&&e.snipe){
      const o=lined(near,x,y).reduce((a,c)=>c.hp>a.hp?c:a);b.cd=.22*e.cd;b.ammo=Math.max(0,b.ammo-e.feed*feed(s));b.fire=.12;b.aim=Math.atan2(o.y-y,o.x-x);
      wound(s,o,9*strong*(has(s,"arms2")?1.35:1)*(has(s,"arms3")?1.5:1),99);if(!o.dead&&o.type!=="chief"&&!troops[o.type].boss&&o.hp<o.max*e.finish)wound(s,o,o.hp*5,99);
      s.fx.push({k:"snipe",x,y,X:o.x,Y:o.y,t:0});sound("gun");return;
    }
    if(b.k==="gun"){
      b.cd=.22*e.cd;b.ammo=Math.max(0,b.ammo-feed(s));b.fire=.1;const some=nearest(near,x,y,(has(s,"arms3")?3:1)+e.targets);b.aim=Math.atan2(some[0].y-y,some[0].x-x);
      for(const o of some){wound(s,o,9*strong*(has(s,"arms2")?1.35:1),has(s,"arms2")?5:0);s.fx.push({k:"trace",x,y,X:o.x,Y:o.y,t:0})}
      sound("gun");return;
    }
    const need=(b.k==="laser"?1.1:2.6)*e.volt;if(s.power<need){b.dry=true;b.cd=.3;return}
    b.dry=false;s.power-=need;lined(near,x,y);
    if(b.k==="laser"){
      const o=near.find(o=>o.id===b.mark)||near.reduce((a,c)=>c.hp>a.hp?c:a);b.heat=b.mark===o.id?Math.min(3,(b.heat||0)+.25):0;b.mark=o.id;b.cd=.25;b.aim=Math.atan2(o.y-y,o.x-x);
      const hot=1+(e.focus-1)*b.heat/3;for(const q of [o,...near.filter(q=>q!==o).slice(0,e.beams-1+has(s,"laser3"))]){wound(s,q,17*strong*(has(s,"laser2")?1.45:1)*hot,99);s.fx.push({k:"ray",x,y,X:q.x,Y:q.y,t:0,hot})}
      sound("laser");return;
    }
    const top=has(s,"tesla3"),drag=(has(s,"tesla2")?2.4:1.4)+e.slow;b.cd=1;
    if(e.sky){
      // The cloud strikes where most of them stand together.
      const some=near.slice(0,60);let best=some[0],most=-1;for(const o of some){const n=some.reduce((v,q)=>v+(off(q,o.x,o.y)<e.sky),0);if(n>most){most=n;best=o}}
      for(const o of s.foes)if(!o.dead&&off(o,best.x,best.y)<e.sky+.25){wound(s,o,24*strong,20);o.slow=Math.max(o.slow,drag);if(top&&!troops[o.type].boss)o.ice=Math.max(o.ice,.4)}
      s.fx.push({k:"sky",x:best.x,y:best.y,r:e.sky,t:0});sound("tesla");return;
    }
    let from={x,y},left=near;
    for(let n=0;n<(top?8:4)+e.jumps&&left.length;n++){
      const o=left.reduce((a,c)=>off(c,from.x,from.y)<off(a,from.x,from.y)?c:a);if(n&&off(o,from.x,from.y)>2)break;
      wound(s,o,24*strong*.9**n,4);o.slow=Math.max(o.slow,drag);const ice=Math.max(top?.4:0,e.ice)*(troops[o.type].boss?0:o.type==="chief"?.4:1);if(ice)o.ice=Math.max(o.ice,ice);
      s.fx.push({k:"bolt",x:from.x,y:from.y,X:o.x,Y:o.y,t:0});from={x:o.x,y:o.y};
      left=(n?left:s.foes.filter(q=>!q.dead&&off(q,x,y)<r+3)).filter(q=>q!==o);
    }
    sound("tesla");
  }

  // ---- Works -------------------------------------------------------------
  function haul(s,kind,from,to,value=1){
    const path=route(s,from,to);if(!path||path.length<2)return false;
    s.crates.push({kind,path,n:0,t:0,value});return true;
  }
  // A magazine takes what the towers have no room for, and hands it out over the short way, without the ropeway.
  const holds=lv=>({shell:Math.round(120*f(lv)),round:Math.round(480*f(lv))});
  const pack={shell:8,round:26},eats={shell:"cannon",round:"gun"};
  function lay(s,kind,from,list){
    let best,score=1;for(const m of list)if(!m.raise&&linked(s,m.i)){const v=(waitingFor(m,kind)+pack[kind])/holds(m.lv)[kind];if(v<=score){score=v;best=m}}
    if(!best||!haul(s,kind,from,best.i,pack[kind]))return false;
    best["way_"+kind]=(best["way_"+kind]||0)+pack[kind];return true;
  }
  // The nearest gun with room for a whole load comes first, and is filled up before the next one; at the same distance, the emptier.
  function issue(s,b,dt,by){
    if((b.cd-=dt*(b.sick>0?.5:1))>0)return;b.cd=.2;const r=reach(s,b);let best,score=Infinity;
    for(const kind in eats)if(b[kind]>=1)for(const c of by[eats[kind]])if(!c.raise&&covers(b.i,c.i,r)&&c.ammo+c.due+pack[kind]<=cap(c)){const v=gap(b.i,c.i)+(c.ammo+c.due)/cap(c)*.1;if(v<score){score=v;best=[c,kind]}}
    if(!best)return;const [c,kind]=best,n=Math.min(pack[kind],b[kind]);
    b[kind]-=n;c.due+=n;b.work=.3;b.cd=.25/(1+.1*(b.lv-1));s.crates.push({kind,path:[b.i,c.i],n:0,t:0,value:n});
  }
  const waitingFor=(b,kind)=>b[kind]+(b["way_"+kind]||0);
  function deliver(s,kind,from,users,room){
    let best,score=room;for(const c of users)if(!c.raise&&linked(s,c.i)){const v=waitingFor(c,kind);if(v<score){score=v;best=c}}
    if(!best||!haul(s,kind,from,best.i))return false;
    best["way_"+kind]=(best["way_"+kind]||0)+1;return true;
  }
  function produce(s,b,dt,by){
    if(!linked(s,b.i))return;
    b.cd-=dt*(b.sick>0?.5:1);const aid=support(s,b),speed=(b.k==="camp"?calling(b.lv)*(b.sick>0?.5:1):f(b.lv))*(works(b.k)?aid.work:1)*craft(s,b.k),dig=digging(s)*aid.dig,coreAt=s.g.core;
    if(b.k==="camp"){
      // The quiet first day is for filling the stock; nobody leaves before it is over.
      summon(s,b,dt);
      return;
    }
    if(b.cd>0)return;
    // High levels carry fuller crates rather than more of them.
    if(b.k==="mine"){const v=2.6*2.1*speed*dig*bonus(s,"mine");b.cd=2.6;b.work=.5;haul(s,"ore",b.i,coreAt,v)}
    else if(b.k==="paddy"){b.cd=3/speed/dig;b.work=.5;haul(s,"rice",b.i,coreAt,1.5)}
    else if(b.k==="quarry"){if(deliver(s,"stone",b.i,[...by.shells,...by.rounds],4)){b.cd=2.2/speed/dig;b.work=.5}else b.cd=.4}
    else if(b.k==="coal"){if(deliver(s,"coal",b.i,[...by.rounds,...by.power],4)){b.cd=2.4/speed/dig;b.work=.5}else b.cd=.4}
    else if(b.k==="lab"){b.cd=1;s.rp+=.8*(1+.45*(b.lv-1))*aid.work*wits(s);b.work=.5}
    else if(b.k==="power"){if(b.coal>0&&s.power<store(s)){b.coal--;s.power=Math.min(store(s),s.power+16);b.cd=1.9/speed;b.work=1.5}else b.cd=.3}
    else if(b.k==="shells"||b.k==="rounds"){
      const shell=b.k==="shells",kind=shell?"shell":"round",load=pack[kind];
      if((b.made||0)>0){
        let best,score=.94;for(const c of shell?by.cannon:by.gun)if(!c.raise&&linked(s,c.i)){const v=(c.ammo+c.due)/cap(c);if(v<score){score=v;best=c}}
        if(best&&haul(s,kind,b.i,best.i,load)){best.due+=load;b.made--;b.cd=.3/speed;return}
        if(!best&&lay(s,kind,b.i,by.magazine)){b.made--;b.cd=.3/speed;return}
      }
      if((b.made||0)<3&&b.stone>0&&(shell||b.coal>0)){b.stone--;if(!shell)b.coal--;b.made=(b.made||0)+2;b.cd=1.4/speed;b.work=1}else b.cd=.2;
    }
  }
  // Every good as [name, made a second, used a second, in store]. Towers count as if they fired without a pause;
  // the works count only for what those towers can use, and never for more than they are fed.
  function rates(s){
    const up=s.b.filter(b=>b&&!b.raise&&linked(s,b.i)),dig=digging(s),held=k=>s.b.reduce((n,b)=>n+(b?.[k]||0),0),ammo=(k,kind)=>s.b.reduce((n,b)=>n+(b?.k===k?b.ammo:b?.k==="magazine"?b[kind]:0),0);
    const sum=(k,v)=>up.reduce((n,b)=>n+(b.k===k?v*f(b.lv)*(digs(k)?support(s,b).dig*dig:support(s,b).work):0),0)*craft(s,k),fire=(k,v,e)=>up.reduce((n,b)=>n+(b.k===k?v*(b.lit?has(s,"lamp2")?1.4:1.25:1)*e(E.of(b)):0),0)*tempo(s)*(kinds[k].ammo?feed(s):1);
    const shot=fire("cannon",1/1.15,e=>e.feed/e.cd),round=fire("gun",1/.22,e=>e.feed/e.cd),volt=fire("tesla",2.6,e=>e.volt)+fire("laser",1.1/.25,e=>e.volt);
    const top={shells:sum("shells",1/1.4),rounds:sum("rounds",1/1.4),power:sum("power",1/1.9)},want={shells:Math.min(top.shells,shot/16),rounds:Math.min(top.rounds,round/52),power:Math.min(top.power,volt/16)};
    const stone=sum("quarry",1/2.2),coal=sum("coal",1/2.4),share=(have,use)=>use>0?Math.min(1,have/use):1,fed={stone:share(stone,want.shells+want.rounds),coal:share(coal,want.rounds+want.power)};
    // What is left over lets a works run faster than its towers need.
    const spare={stone:Math.max(0,stone-want.shells-want.rounds),coal:Math.max(0,coal-want.rounds-want.power)};
    const shells=Math.min(top.shells,want.shells*fed.stone+spare.stone),rounds=Math.min(top.rounds,want.rounds*Math.min(fed.stone,fed.coal)+Math.min(spare.stone,spare.coal)),power=Math.min(top.power,want.power*fed.coal+spare.coal);
    // Only a furnace that buys again by itself spends without being asked.
    const eat={ore:0,rice:0};
    for(const b of up)if(b.k==="camp"&&b.loop)for(const {u:k} of b.calls){const u=recruits[k],v=callPace(s,b)/u.time;eat.ore+=oreOf(s,u)*v;eat.rice+=u.rice*v}
    return [["ore",sum("mine",2.1*bonus(s,"mine"))+2,eat.ore,s.ore],["rice",sum("paddy",1/2)+.1,eat.rice,s.rice],["rp",wits(s)*(.4*f(s.lv)+up.reduce((n,b)=>n+(b.k==="lab"?.8*(1+.45*(b.lv-1))*support(s,b).work:0),0)),0,s.rp],["volt",power*16,volt,s.power],
      ["stone",stone,want.shells+want.rounds,held("stone")],["coal",coal,want.rounds+want.power,held("coal")],["shell",shells*16,shot,ammo("cannon","shell")],["round",rounds*52,round,ammo("gun","round")]];
  }
  const store=s=>{let v=0;for(const i of sites(s)){const b=s.b[i];if(b?.k==="power"&&!b.raise)v+=60*f(b.lv)*(1+.4*rank(s,"grid"))}return 80+v};
  function drop(s,c,lost){
    const to=c.path[c.path.length-1],b=s.b[to];
    if(s.g.inCore(to)){if(lost)return;if(c.kind==="ore"){s.ore+=c.value;s.gain+=c.value}else if(c.kind==="rice")s.rice=Math.min(300,s.rice+c.value);return}
    if(!b)return;
    if(b.k==="magazine"){b["way_"+c.kind]=Math.max(0,(b["way_"+c.kind]||0)-c.value);if(!lost)b[c.kind]=Math.min(holds(b.lv)[c.kind],b[c.kind]+c.value);return}
    if(c.kind==="shell"||c.kind==="round"){b.due=Math.max(0,b.due-c.value);if(!lost&&kinds[b.k].ammo===c.kind)b.ammo=Math.min(cap(b),b.ammo+c.value)}
    else{b["way_"+c.kind]=Math.max(0,(b["way_"+c.kind]||0)-1);if(!lost)b[c.kind]++}
  }

  function march(s,o,dt){
    if((o.guest!=null||o.army!=null)&&siegeArmy.march(s,o,dt))return;
    const d=troops[o.type],{around,inCore,inside}=s.g;o.hit-=dt;o.slow-=dt;if(o.biting>0)o.biting-=dt;if(o.veil>0)o.veil-=dt;
    if(o.ice>0){o.ice-=dt;return}
    if(o.air>0){const m=Math.min(1,dt/o.air);o.x+=(X(o.cell)-o.x)*m;o.y+=(Y(o.cell)-o.y)*m;o.air-=dt;return}
    const cost=field(s),i=o.cell,x=X(i),y=Y(i),wire=s.b[i]?.k==="spikes"&&!s.b[i].raise?s.b[i]:null;
    if(wire){wound(s,o,13*(1+.6*(wire.lv-1))*(1+.5*rank(s,"spikes2"))*dt,99);o.hit=0;wire.hp-=dt*4;if(wire.hp<=0){s.b[i]=null;s.rev++}if(o.dead)return}
    const pace=(o.pace||d.speed)*(o.cry==="charge"?cries.charge.pace:1)*(o.slow>0?d.boss?.75:.5:1)*(wire?d.boss?.85:.6:1)*(o.led>s.t?1.4:1)*(o.torn?d.split:1);
    if(o.hot>0)o.hot-=dt;if(d.split&&!o.torn&&o.hp<o.max/2){o.torn=true;s.fx.push({k:"boom",x:o.x,y:o.y,r:1.6,t:0});s.events.push(["boom"])}
    if(d.boss&&act(s,o,d,dt))return;o.step+=dt*pace;if(o.sent&&d.mend)mend(s,o,o.type,o.vigor,s.foes,dt);
    if(s.men.length&&engage(s,o,d,dt))return;
    // A soldier in the way is fought first; the great ones only push past.
    const man=s.men.length?inWay(s,o):null;if(man){o.biting=.2;hurtMan(s,man,d.bite*Math.sqrt(o.vigor)*dt);if(!d.bold){o.dir=[man.x-o.x,man.y-o.y];return}}
    let to=-1;for(const a of around[i])if(cost[a]<(to<0?1e9:cost[to]))to=a;
    if(to<0)return;
    if(d.cast){
      let best,far=d.cast;for(const n of sites(s)){const u=o.x-n%N;if(u>far||u<-far)continue;const v=o.y-Math.floor(n/N);if(v>far||v<-far)continue;const b=s.b[n];if(solid(b)){const g=Math.sqrt(u*u+v*v);if(g<far){far=g;best=b}}}
      if(best){
        o.charge=(o.charge||0)+dt;if(o.charge<1.7)return;
        o.charge=0;
        if(o.type==="poison"){best.sick=4;s.fx.push({k:"venom",x:o.x,y:o.y,X:X(best.i),Y:Y(best.i),t:0});harm(s,best,d.bite*Math.sqrt(o.vigor));s.events.push(["hex"]);return}
        let hop=best;const seen=new Set();
        for(let n=0;n<4&&hop;n++){seen.add(hop.i);s.fx.push({k:"water",x:n?hop.fx:o.x,y:n?hop.fy:o.y,X:X(hop.i),Y:Y(hop.i),t:0});harm(s,hop,d.bite*Math.sqrt(o.vigor)*.75**n);
          const a=around[hop.i].find(a=>!seen.has(a)&&solid(s.b[a])),was=hop.i;hop=a==null?null:s.b[a];if(hop){hop.fx=X(was);hop.fy=Y(was)}}
        s.events.push(["hex"]);return;
      }
    }
    if(o.type==="chief"&&!s.free){o.call=(o.call??6)-dt;if(o.call<=0){o.call=9;for(let n=0;n<6;n++){spawn(s,small[n%3],i,o.vigor,o.sent);const q=s.foes[s.foes.length-1];q.x=o.x+Math.cos(n*1.05)*.7;q.y=o.y+Math.sin(n*1.05)*.7}s.events.push(["call"])}}
    if(d.leap&&!o.leapt&&s.b[to]?.k==="wall"){
      const dx=X(to)-x,dy=Y(to)-y,over=inside(X(to)+dx,Y(to)+dy)?at(X(to)+dx,Y(to)+dy):-1;
      if(over>=0&&!blocked(s.map[over])&&!solid(s.b[over])&&!inCore(over)){o.leapt=true;o.cell=over;o.air=.35;return}
    }
    let target=null;
    if(!d.bold)for(const a of around[i])if(solid(s.b[a])&&(!target||a===to))target=s.b[a];
    if(!target&&solid(s.b[to]))target=s.b[to];
    const core=!target&&inCore(to),dir=[X(to)-x,Y(to)-y];o.dir=dir;
    if(target||core){
      const aim=target?[X(target.i)-x,Y(target.i)-y]:dir,gx=x+aim[0]*.3+(aim[0]?0:o.lane),gy=y+aim[1]*.3+(aim[1]?0:o.lane),far=Math.hypot(gx-o.x,gy-o.y);
      if(far>.06){const m=Math.min(1,pace*dt/far);o.x+=(gx-o.x)*m;o.y+=(gy-o.y)*m}
      if(far>=.35)return;
      const n=d.bite*(o.led>s.t?1.4:1)*Math.sqrt(o.vigor)*(o.sent?crowd(o,o.type,s.foes,dt)*dt+rushed(s,o,o.type,o.x,o.y):dt);o.biting=.2;
      if(core)damageCore(s,n*.32);else{harm(s,target,n);const sharp=rank(s,"thorn");if(sharp&&target.k==="wall"){wound(s,o,9*sharp*(1+.6*(target.lv-1))*dt,99);o.hit=0}}return;
    }
    const nx=X(to)+(dir[0]?0:o.lane),ny=Y(to)+(dir[1]?0:o.lane),far=Math.hypot(nx-o.x,ny-o.y),m=pace*dt;
    if(far<=m+.02){o.x=nx;o.y=ny;o.cell=to}
    else{o.x+=(nx-o.x)*m/far;o.y+=(ny-o.y)*m/far;if(Math.abs(o.x-X(to))<.5&&Math.abs(o.y-Y(to))<.5)o.cell=to}
  }

  function use(s,power,x,y){
    const p=powers[power];if(!p||s.over||!s.free&&(s.rice<p.rice||s.cool[power]>0))return false;
    if(!s.free){s.rice-=p.rice;s.cool[power]=p.wait-(power==="raid"?2*rank(s,"raid2"):0)}
    if(power==="raid"){
      const strong=80*hardness[s.hard].grow**(s.age-1)*(1+.35*rank(s,"raid2"));
      for(let n=0;n<5;n++)s.shells.push({x:x+2,y:y-6,tx:x+(n?Math.cos(n*1.57)*.9:0),ty:y+(n?Math.sin(n*1.57)*.9:0),t:-n*.12,time:.5,damage:strong*(n?.6:1),r:1.2,raid:true});
    }else{s.hp=Math.min(s.max,s.hp+s.max*.15);for(const b of s.b)if(b)b.hp=b.max;s.fx.push({k:"heal",x:C,y:s.g.cy,t:0})}
    s.events.push(["power",power]);return true;
  }

  // A division comes over the border close together: the small ones in front, their chief behind them. span: seconds from first to last.
  function approach(s,{list,vigor,at=0},gates,span=11){
    const all=small.reduce((v,k)=>v+(list[k]||0),0);
    for(const type in list)for(let n=0;n<list[type];n++){
      // The three small ones take turns.
      const turn=small.indexOf(type),place=turn<0?n:n*3+turn;
      s.spawns.push({type,gate:gates[place%gates.length],vigor,at:at+(type==="chief"?span*.6+n*2:(place+.5)*span/(turn<0?list[type]:all))});
    }
  }
  // Every minute of war: gems, points and a round of repairs. Alone, a few scouts come by day.
  function supply(s){
    s.age++;s.rp+=4+s.age;s.ore+=30+12*s.age;mendAll(s,s.phase==="night"?.12:.3);s.events.push(["supply"]);
  }
  const mendAll=(s,part)=>{for(const b of s.b)if(b&&!b.raise&&linked(s,b.i))b.hp=Math.min(b.max,b.hp+b.max*part)};
  function clockwork(s,dt){
    if(s.phase==="night"&&s.wave<marches.length&&nightLength-s.timer>=marches[s.wave][0])s.events.push(["wave",++s.wave]);
    // Before the first night the war has not begun.
    if(s.night===1&&s.phase==="day"||s.age>=ageOf(s.night+(s.phase==="night"?1:0)))return;
    if((s.beat-=dt)>0)return;s.beat+=beat;supply(s);
    if(s.solo&&!s.free&&s.phase==="day"&&s.timer>30){const {gates}=nightPlan(s),{vigor,list}=host(s,s.age,.4);approach(s,{vigor,list:Object.fromEntries(small.map(k=>[k,list[k]]))},gates.slice(0,1),6);s.events.push(["scouts"])}
  }
  function nightfall(s){
    // Whoever calls the night early still gets the supplies of the minutes that are left out.
    while(s.age<ageOf(s.night))supply(s);
    s.phase="night";s.timer=nightLength;s.beat=beat;s.wave=0;
    const p=nightPlan(s);for(const w of p.waves)approach(s,w,p.gates);
    if(!s.solo&&has(s,"camp3")){const b=camps(s).sort((a,c)=>c.lv-a.lv)[0];if(b&&stocked(s,"chief")<mostChiefs)s.stock.push({k:"chief",lv:b.lv,from:b.i,role:"attack"})}
    s.events.push(["night"]);
    sallies(s,"night");
  }
  function dawn(s){
    s.phase="day";s.night++;s.timer=dayLength;mendAll(s,has(s,"dawn")?1:.35);
    s.events.push(["day"]);
  }
  function hurry(s){if(s.phase!=="day")return;s.call=true;s.timer=Math.min(s.timer,1)}
  // Someone from the other yard sets foot on a bridge.
  function receive(s,o){
    if(s.over||s.ferry.length+s.foes.length>320&&!troops[o.k].boss)return;
    const row=s.spans.reduce((a,r)=>Math.abs(r-o.y)<Math.abs(a-o.y)?r:a);
    s.ferry.push({type:o.k,vigor:o.v,lv:o.lv,row,t:0,span:BANK/((o.p||troops[o.k].speed)*1.2),lane:chance(s)*.8-.4,pace:o.p||0,cry:o.c||"",from:o.w});
  }
  function step(s){
    if(s.over)return;
    const dt=STEP;s.t+=dt;s.timer-=dt;s.ore+=2*dt;s.rice=Math.min(300,s.rice+.1*dt);s.coreFlash=Math.max(0,(s.coreFlash||0)-dt);
    s.clock=(s.clock||0)+dt;if(s.clock>=5){s.income=s.gain/s.clock+2;s.gain=s.clock=0}
    for(const k in s.cool)s.cool[k]=Math.max(0,s.cool[k]-dt);
    if(s.timer<=0&&!(s.free&&s.phase==="day"&&!s.call)){s.call=false;s.phase==="day"?nightfall(s):dawn(s)}else if(s.timer<0)s.timer=0;
    clockwork(s,dt);
    for(const o of s.spawns)if((o.at-=dt)<=0)spawn(s,o.type,o.gate,o.vigor);
    s.spawns=s.spawns.filter(o=>o.at>0);
    for(const o of s.ferry)if((o.t+=dt)>=o.span){spawn(s,o.type,at(s.flip?0:N-1,o.row),o.vigor,true);const q=s.foes[s.foes.length-1];q.lv=o.lv;q.y=o.row+o.lane;q.from=o.from;if(o.pace)q.pace=o.pace;if(o.cry){q.cry=o.cry;if(o.cry==="smoke")q.veil=cries.smoke.veil}if(o.army!=null)siegeArmy.landed(q,o)}
    s.ferry=s.ferry.filter(o=>o.t<o.span);
    rite(s,dt);for(const q of s.omens)q.t=Math.max(0,q.t-dt);
    changeOver(s);if(!s.solo)sallies(s,"auto");
    if(s.lining.length){for(const o of s.lining)if((o.at-=dt)<=0)depart(s,o);s.lining=s.lining.filter(o=>o.at>0)}
    if(s.out.length)gather(s);for(const o of s.out)leaveBy(s,o,dt);
    s.out=s.out.filter(o=>!o.gone);s.rp+=.4*f(s.lv)*wits(s)*dt;
    const by={cannon:[],gun:[],shells:[],rounds:[],power:[],camp:[],magazine:[]},mend=has(s,"repair"),lamps=[];
    const all=sites(s);for(const n of all){const b=s.b[n];if(!b)continue;by[b.k]?.push(b);if(b.k==="lamp"&&!b.raise)lamps.push(b)}
    for(const n of all){
      const b=s.b[n];if(!b)continue;if(b.flash>0)b.flash-=dt;if(b.sick>0)b.sick-=dt;if(b.numb>0)b.numb-=dt;if(b.guard>0)b.guard-=dt;if(b.work>0)b.work-=dt;if(b.fire>0)b.fire-=dt;
      if(b.raise){b.raise-=dt;if(b.raise<=0){b.raise=0;s.rev++;s.fx.push({k:"dust",x:X(b.i),y:Y(b.i),t:0});s.events.push(["ready",b.i])}continue}
      if(mend&&b.hp<b.max)b.hp=Math.min(b.max,b.hp+b.max*.008*dt);
      if(flat(b.k)||b.k==="relay"||b.k==="lamp"||b.k==="shield"||b.k==="altar")continue;
      if(b.k==="magazine"){issue(s,b,dt,by);continue}
      if(b.numb>0)continue;
      if(kinds[b.k].range){b.lit=lamps.some(l=>covers(l.i,b.i,reach(s,l)));s.by=b.k;shoot(s,b,dt);s.by=""}else produce(s,b,dt,by);
    }
    s.coreGun-=dt;
    if(s.coreGun<=0){
      let best,far=3.6;for(const o of s.foes)if(!o.dead){const g=off(o,C,s.g.cy);if(g<far){far=g;best=o}}
      if(best){s.coreGun=.5;wound(s,best,13*might(s.lv)*(1+.6*rank(s,"coregun"))*1.05**(s.age-1),3);s.fx.push({k:"trace",x:C,y:s.g.cy-1.2,X:best.x,Y:best.y,t:0})}
    }
    const fast=haste(s);
    for(const c of s.crates){
      const a=c.path[c.n],z=c.path[c.n+1];c.t+=dt*fast/Math.max(1,gap(a,z));
      while(c.t>=1&&!c.done){
        c.t=0;c.n++;const here=c.path[c.n];
        if(!s.g.inCore(here)&&!s.b[here]){c.done=true;drop(s,c,true)}
        else if(c.n>=c.path.length-1){c.done=true;drop(s,c)}
      }
    }
    s.crates=s.crates.filter(c=>!c.done);
    for(const q of s.shells){
      q.t+=dt;if(q.t<q.time)continue;
      q.done=true;burst(s,q.tx,q.ty,q.r,q.damage,q);s.events.push(["boom"]);
      if(q.split)for(let n=0;n<3;n++){const a=n*2.09+q.tx;s.shells.push({x:q.tx,y:q.ty,tx:q.tx+Math.cos(a)*1.1,ty:q.ty+Math.sin(a)*1.1,t:0,time:.28,damage:q.damage*.45,r:q.r*.8,...(q.rice?{rice:true,stick:q.stick}:{})})}
    }
    s.shells=s.shells.filter(q=>!q.done);
    guardYard(s,dt);if(s.men.length||s.melee)battle(s,dt);for(const o of s.foes)if(!o.dead)march(s,o,dt);
    s.foes=s.foes.filter(o=>!o.dead);for(const o of s.foes)if(o.led&&o.led<=s.t)o.led=0;
    for(const e of s.fx)e.t+=dt;
    s.fx=s.fx.filter(e=>e.t<({clash:.22,trace:.08,bolt:.16,ray:.2,snipe:.28,water:.35,venom:.35,boom:.75,rise:.8,slam:.55}[e.k]||e.life||.5));
  }

  // ---- What the other side is allowed to see -----------------------------
  const names=Object.keys(troops),tints=["red","orange","gold","green","blue","violet"];
  // The cry of a walker as a number; smoke only while it lasts.
  const mark=o=>o.cry==="smoke"&&o.veil!=null&&o.veil<=0?0:Math.max(0,cryNames.indexOf(o.cry)),unmark=v=>{const k=cryNames[whole(v,0,cryNames.length-1)];return k==="none"?{}:k==="smoke"?{cry:k,veil:1}:{cry:k}};
  // Always written as if the yard lay on the left bank.
  function picture(s){
    const r=n=>Math.round(n*100)/100,x=v=>r(s.flip?N-1-v:v),cell=i=>s.flip?mirrored(i):i;
    return {n:s.night,g:s.age,p:s.phase==="night"?1:0,h:Math.ceil(s.hp),m:s.max,l:s.lv,d:s.over?1:0,
      b:s.b.flatMap(b=>b?[[cell(b.i),order.indexOf(b.k),b.lv,Math.ceil(9*b.hp/b.max),r(s.flip?Math.PI-(b.aim||0):b.aim||0),b.raise?1:0,E.code(b)]]:[]),
      f:[...s.foes.filter(o=>troops[o.type].boss),...s.foes.filter(o=>!troops[o.type].boss&&o.guest==null)].slice(0,140).map(o=>[names.indexOf(o.type),x(o.x),r(o.y),Math.ceil(9*o.hp/o.max),o.id%100000,o.sent?1:0,o.lv||0,mark(o),o.army==null?0:o.army+1,...(o.hot>0?[1]:o.torn?[2]:o.led>s.t?[3]:[])]),
      o:s.out.slice(0,90).map(o=>[names.indexOf(o.type),x(o.x),r(o.y),9,o.id%100000,1,o.lv,mark(o)]),
      y:s.ferry.slice(0,60).map(o=>[names.indexOf(o.type),o.row,r(o.t/o.span),o.lv,r(o.lane),mark(o)]),a:siegeHero.picture(s),
      ...(s.men.length?{e:s.men.filter(m=>!m.away&&m.hp>0).slice(0,mostMen).map(m=>[names.indexOf(m.k),x(m.x),r(m.y),Math.ceil(9*m.hp/m.max),m.id%100000,m.lv,m.swing>0?1:0,(s.flip?-m.face:m.face)>0?1:0,roleNames.indexOf(m.role)])}:{}),
      ...(s.boss?{w:[names.indexOf(s.boss.type),r(s.boss.left)]}:{}),...(s.omens.length?{q:s.omens.slice(0,12).map(q=>[x(q.x),r(q.y),q.r,r(q.t),r(q.T),tints.indexOf(q.tint)])}:{})};
  }
  // Data from another machine: accept only numbers in range, never names or markup.
  const num=(v,lo,hi)=>Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):lo,whole=(v,lo,hi)=>Math.round(num(v,lo,hi)),rows=(v,n)=>Array.isArray(v)?v.slice(0,n).filter(Array.isArray):[];
  function mirror(s,p){
    if(!p||typeof p!=="object")return s;
    const {cells,h}=s.g,top=order.length-1,side=v=>s.flip?N-1-v:v;
    s.night=whole(p.n,1,99);s.age=whole(p.g,1,700);s.phase=p.p?"night":"day";s.lv=whole(p.l,1,maxLevel);s.max=num(p.m,1,coreMax(maxLevel)*4);s.hp=num(p.h,0,s.max);
    // What stands in the yard, without what changes all the time. While it stays the same, nothing has to be worked out again.
    const look=()=>JSON.stringify([s.lv,s.done,s.b.map(b=>b&&[b.k,b.lv,b.raise,b.evo])]),was=look();
    s.b=Array(cells).fill(null);
    for(const v of rows(p.b,cells)){
      const c=whole(v[0],0,cells-1),i=s.flip?mirrored(c):c,k=order[whole(v[1],0,top)],aim=num(v[4],-7,7);clear(s,i);
      s.b[i]={k,i,lv:whole(v[2],1,maxLevel),hp:whole(v[3],1,9),max:9,aim:s.flip?Math.PI-aim:aim,raise:v[5]?1:0,span:2,ammo:20,flash:0};const evo=E.decode(k,whole(v[6],0,63));if(evo)s.b[i].evo=evo;
    }
    const crowd=(list,old,n)=>{const before=new Map(old.map(o=>[o.id,o]));return rows(list,n).map(v=>{
      const id=whole(v[4],0,1e5),x=side(num(v[1],-1,N)),y=num(v[2],-1,h),o=before.get(id);
      return {id,type:names[whole(v[0],0,names.length-1)],x:o?o.x:x,y:o?o.y:y,X:x,Y:y,hp:whole(v[3],1,9),max:9,step:o?.step||0,slow:0,ice:0,hit:0,sent:!!v[5],lv:whole(v[6],0,maxLevel),...unmark(v[7]),...(v[8]?{army:whole(v[8],1,4)-1}:{}),...(v[9]===1?{hot:1}:v[9]===2?{torn:true}:v[9]===3?{led:1}:{})};
    })};
    s.foes=crowd(p.f,s.foes,140);s.out=crowd(p.o,s.out,90);
    const were=new Map(s.men.map(m=>[m.id,m]));s.men=rows(p.e,mostMen).map(v=>{
      const id=whole(v[4],0,1e5),x=side(num(v[1],-1,N)),y=num(v[2],-1,h),o=were.get(id);
      const k=names[whole(v[0],0,names.length-1)];return {id,k:soldiers[k]?k:"yopi",role:roleNames[whole(v[8],0,2)],x:o?o.x:x,y:o?o.y:y,X:x,Y:y,hp:whole(v[3],1,9),max:9,lv:whole(v[5],1,maxLevel),swing:v[6]?.2:0,face:(v[7]?1:-1)*(s.flip?-1:1),step:o?.step||0,hit:0};
    });
    s.ferry=rows(p.y,60).map(v=>({type:names[whole(v[0],0,names.length-1)],row:whole(v[1],0,h-1),t:num(v[2],0,1),span:1,lv:whole(v[3],1,maxLevel),lane:num(v[4],-.5,.5),...unmark(v[5])}));
    const kind=Array.isArray(p.w)?names[whole(p.w[0],0,names.length-1)]:"";s.boss=troops[kind]?.boss?{type:kind,left:num(p.w[1],0,30)}:null;
    // A mark that has run out since the last picture is shown as a blow.
    const old=s.omens;s.omens=rows(p.q,12).map(v=>({x:side(num(v[0],-1,N)),y:num(v[1],-1,h),r:num(v[2],0,4),t:num(v[3],0,3),T:num(v[4],.2,3),tint:tints[whole(v[5],0,tints.length-1)]}));
    for(const q of old)if(s.fx.length<60&&!s.omens.some(v=>Math.abs(v.x-q.x)+Math.abs(v.y-q.y)<.1))s.fx.push({k:"slam",x:q.x,y:q.y,r:q.r,tint:q.tint,t:0});
    siegeHero.mirror(s,p.a);if(look()!==was)s.rev++;return s;
  }
  const cleanForce=o=>({k:names.includes(o?.k)?o.k:"yopi",v:num(o?.v,.5,400),y:whole(o?.y,0,N*2),lv:whole(o?.lv,1,maxLevel),p:o?.p?num(o.p,.3,2):0,c:cryNames.includes(o?.c)&&o.c!=="none"?o.c:"",w:whole(o?.w,0,3)});

  return {holds,flood,solid,harm,damageCore,soldiers,roles,roleNames,starts,squad,sizes,chases,common,ownOf,orderOf,detach,direct,copyOwn,ofGroup,launchAll,mend,packed:crowd,rushed,assign,holdOf,ofCamp,forces,waits,posts,menRoom,mostMen,walk,fight,hurtMan,vigorOf,bosses,lair,riteOf,altar,canBoss,bossBar,callBoss,bossDown,calm,wits,oreOf,prep,rests,restOf,forms,cries,cryPrice,mostOrders,camps,room,stocked,canCall,enlist,cancel,repeat,short,ordered,callPace,copyOrders,idle,launch,bar,crew,rank,steps,fee,covers,haste,N,C,STEP,GROUND,ORE,PADDY,ROCK,STONE,COAL,WATER,RAIL,BANK,X,Y,at,land,landings,mirrored,blocked,kinds,order,flat,towers,studies,study,troops,small,recruits,party,powers,maps,hardness,maxLevel,coreHp,coreMax,centre,stats,might,brood,heat,cap,store,
    create,wound,save,load,open,has,ready,learn,plan,build,upgrade,upgradeAll,upgradeMax,forecast,evolve,evolveAll,evolvePrice,support,covered,upgradePrice,price,refund,sell,network,vein,fits,deposit,groups,linked,span,reach,gap,count,step,hurry,use,receive,nightPlan,nightLength,dayLength,ageOf,ages,marches,rates,picture,mirror,cleanForce,dice};
})();
