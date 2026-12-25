"use strict";
// 工区対抗戦: the rules. No drawing, no DOM, no network in this file.
// Each side runs only its own yard; in a duel the sides meet through the squads they launch.
const siege=(()=>{
  const N=33,C=16,STEP=1/20,coreHp=1000,maxLevel=10;
  const at=(x,y)=>y*N+x,X=i=>i%N,Y=i=>Math.floor(i/N),inside=(x,y)=>x>=0&&y>=0&&x<N&&y<N;
  const inCore=i=>Math.abs(X(i)-C)<=1&&Math.abs(Y(i)-C)<=1,coreAt=at(C,C);
  const around=Array.from({length:N*N},(_,i)=>[[0,-1],[1,0],[0,1],[-1,0]].filter(([x,y])=>inside(X(i)+x,Y(i)+y)).map(([x,y])=>at(X(i)+x,Y(i)+y)));
  const GROUND=0,ORE=1,PADDY=2,ROCK=3,STONE=4,COAL=5,WATER=6,RAIL=7;
  const blocked=k=>k>0&&k!==RAIL,deposit=k=>k===ORE||k===PADDY||k===STONE||k===COAL;

  // key: the letter that picks it. need: the study that unlocks it. on: the ground it digs, two plots away with a rail between.
  const kinds={
    mine:{name:"星鉄採掘機",cost:60,hp:120,on:ORE,time:1.5,note:"星鉄の鉱石の上下左右に置く。1つの鉱石に4基まで"},
    relay:{name:"索道塔",cost:45,hp:110,time:1.5,note:"荷を運ぶ範囲を広げる。施設は範囲の中にだけ建つ"},
    quarry:{name:"石切場",cost:50,hp:120,on:STONE,time:1.5,note:"石の上下左右に置く。切り出した石を砲弾工場へ送る"},
    shells:{name:"砲弾工場",cost:70,hp:150,time:2,note:"石から砲弾を作り、大砲へ配る"},
    cannon:{name:"大砲",cost:70,hp:190,time:2,range:4.3,ammo:"shell",note:"爆発する砲弾で群れを撃つ。砲弾が必要"},
    wall:{name:"防壁",cost:12,hp:340,time:.6,note:"敵を足止めする。なぞって続けて置ける"},
    lab:{name:"研究所",cost:120,hp:150,time:3,note:"研究点を生む。研究で新しい施設と力を解禁する"},
    paddy:{name:"米田",cost:50,hp:100,on:PADDY,time:1.5,note:"湿地の上下左右に置く。米は召集と、非常時の命令に使う"},
    camp:{name:"召集所",cost:110,hp:180,time:3,duel:true,note:"米で敵を呼び集め、夜ごとに相手の拠点へ攻め込ませる"},
    coal:{name:"炭鉱",cost:60,hp:120,on:COAL,time:1.5,any:["arms","electro"],note:"石炭の上下左右に置く。銃弾工場と発電所で使う"},
    rounds:{name:"銃弾工場",cost:100,hp:150,time:2,need:"arms",note:"石と石炭から銃弾を作り、機銃塔へ配る"},
    gun:{name:"機銃塔",cost:90,hp:190,time:2,range:3.6,ammo:"round",need:"arms",note:"とても速く撃つ。装甲には弱い。銃弾が必要"},
    power:{name:"発電所",cost:130,hp:160,time:3,need:"electro",note:"石炭を燃やして電力をためる"},
    tesla:{name:"電磁塔",cost:160,hp:180,time:3,range:3.3,need:"electro",note:"電撃が敵から敵へ飛び移り、動きを遅くする。電力を使う"},
    laser:{name:"熱線塔",cost:260,hp:180,time:3,range:5.2,need:"laser",note:"遠くまで届く熱線で、装甲ごと焼く。電力を使う"},
    spikes:{name:"鉄条網",cost:18,hp:160,time:.6,need:"spikes",note:"踏んだ敵を傷つけ、遅くする。なぞって続けて置ける"},
    lamp:{name:"探照灯",cost:80,hp:120,time:2,range:3,need:"lamp",note:"まわりの塔の射程を伸ばし、撃つ速さを25%上げる"},
    shield:{name:"結界塔",cost:220,hp:180,time:3,range:3.2,need:"shield",note:"範囲内の施設への攻撃を、電力で受け止める"}
  };
  // The rack: four groups, one key each. Pressing it again moves on inside the group.
  const groups={Q:["cannon","gun","tesla","laser","wall","spikes","lamp","shield"],W:["mine","quarry","paddy","coal"],E:["shells","rounds","power","lab"],R:["relay","camp","raid","feast"]};
  const order=Object.keys(kinds),flat=k=>k==="wall"||k==="spikes",towers=["cannon","gun","tesla","laser"];
  const f=lv=>1+.5*(lv-1);

  // Studies. Everything that is not here at the start has to be researched.
  const studies=[
    {id:"cannon1",row:"大砲",name:"長い砲身",cost:35,note:"大砲の射程が15%伸びる"},
    {id:"cannon2",row:"大砲",name:"大口径",cost:90,from:"cannon1",note:"大砲の威力が40%上がる"},
    {id:"cannon3",row:"大砲",name:"赤都大空襲",cost:260,from:"cannon2",note:"砲弾が割れて、まわりにも3発落ちる"},
    {id:"arms",row:"機銃",name:"機銃の配備",cost:40,note:"炭鉱、銃弾工場、機銃塔を解禁"},
    {id:"arms2",row:"機銃",name:"星鉄弾",cost:110,from:"arms",note:"機銃の威力が35%上がり、装甲に強くなる"},
    {id:"arms3",row:"機銃",name:"赤星機関砲",cost:280,from:"arms2",note:"機銃が3体を同時に撃つ"},
    {id:"electro",row:"電気",name:"全国電化",cost:70,note:"炭鉱、発電所、電磁塔を解禁"},
    {id:"tesla2",row:"電気",name:"凍結碍子",cost:130,from:"electro",note:"電磁塔の射程と、敵を遅くする時間が伸びる"},
    {id:"tesla3",row:"電気",name:"極北雷葬",cost:300,from:"tesla2",note:"電撃が8体に飛び移り、敵を凍らせる"},
    {id:"laser",row:"熱線",name:"熱線塔の開発",cost:160,from:"electro",note:"熱線塔を解禁"},
    {id:"laser2",row:"熱線",name:"収束鏡",cost:240,from:"laser",note:"熱線の威力が45%上がる"},
    {id:"spikes",row:"防衛",name:"鉄条網",cost:25,note:"鉄条網を解禁"},
    {id:"wall2",row:"防衛",name:"鉄筋の防壁",cost:80,from:"spikes",note:"防壁と鉄条網の耐久が80%上がる"},
    {id:"lamp",row:"防衛",name:"探照灯",cost:60,note:"探照灯を解禁"},
    {id:"shield",row:"防衛",name:"結界塔",cost:170,from:"electro",note:"結界塔を解禁"},
    {id:"dig",row:"工業",name:"深掘り",cost:45,note:"採掘と農業が20%速くなる"},
    {id:"plan",row:"工業",name:"五か年計画",cost:190,from:"dig",note:"採掘と農業がさらに30%速くなる"},
    {id:"rope",row:"工業",name:"高速索道",cost:55,note:"索道の範囲が1マス広がり、荷が速く届く"},
    {id:"rush",row:"工業",name:"突貫工事",cost:100,from:"rope",note:"建設と強化が12%安くなり、工期が半分になる"},
    {id:"repair",row:"工業",name:"夜間修理班",cost:70,note:"施設が少しずつ自動で直る"},
    {id:"camp1",row:"召集",name:"増産計画",cost:60,duel:true,note:"召集にかかる時間が30%短くなる"},
    {id:"camp2",row:"召集",name:"術者の召集",cost:120,from:"camp1",duel:true,note:"毒素ヨピナガと水術のいずみを送れる。全員の体力＋25%"},
    {id:"camp3",row:"召集",name:"おにぎり部長の合流",cost:260,from:"camp2",duel:true,note:"毎晩、おにぎり部長が攻撃に加わる"}
  ];
  const study=Object.fromEntries(studies.map(v=>[v.id,v]));

  // The night is the small fry of the main game, and so are the squads both sides send each other.
  // armor: taken off every hit. bold: ignores buildings beside the road. cast: strikes from afar. leap: jumps over the first wall.
  const troops={
    yopi:{name:"よぴなが",hp:40,speed:1.05,bite:10,size:.8,pay:2},
    izumi:{name:"いずみ",hp:40,speed:1.05,bite:10,size:.8,pay:2},
    fuse:{name:"ふせ",hp:40,speed:1.05,bite:10,size:.8,pay:2},
    claw:{name:"左手で描いた布施",hp:85,speed:1.75,bite:20,size:1,pay:4,leap:true},
    poison:{name:"毒素を含んだヨピナガ",hp:120,speed:.8,bite:16,size:1,pay:5,cast:2.1},
    rice:{name:"おにぎり",hp:230,speed:.8,bite:26,size:1.05,pay:6,armor:6},
    water:{name:"水術のいずみ",hp:140,speed:.75,bite:30,size:1.05,pay:8,cast:2.7},
    chief:{name:"おにぎり部長",hp:1100,speed:.5,bite:70,size:1.7,pay:80,armor:4,bold:true}
  };
  const small=["yopi","izumi","fuse"];
  // What a camp can gather. "small" goes out as all three of them in turn.
  const recruits={
    small:{name:"よぴなが・いずみ・ふせ",icon:"yopi",ore:9,rice:1,time:4,note:"安くて数で押せる。範囲攻撃に弱い"},
    claw:{name:"左手で描いた布施",icon:"claw",ore:16,rice:1,time:6,note:"速い。最初の防壁を跳びこえる"},
    rice:{name:"おにぎり",icon:"rice",ore:28,rice:2,time:10,note:"硬い。銃弾に強く、大砲と熱線に弱い"},
    poison:{name:"毒素を含んだヨピナガ",icon:"poison",ore:24,rice:2,time:8,need:"camp2",note:"離れて毒を撃ち、施設の働きを半分にする"},
    water:{name:"水術のいずみ",icon:"water",ore:34,rice:3,time:11,need:"camp2",note:"離れて水を撃ち、となりの施設にも続けて当てる"}
  };
  const party=Object.keys(recruits);
  const powers={
    raid:{name:"砲撃要請",rice:25,wait:14,note:"選んだ場所の敵をまとめて吹き飛ばす"},
    feast:{name:"炊き出し",rice:40,wait:25,note:"本部を15%、施設をすべて修理する"}
  };
  const maps=[
    {name:"赤い広場",note:"見通しがよく、守りやすい。大砲の威力＋10%",bonus:{cannon:1.1}},
    {name:"凍る大河",note:"川が道をしぼる。電磁塔の威力＋15%",bonus:{tesla:1.15}},
    {name:"大鉱山",note:"岩が多く、星鉄が豊か。採掘＋10%",bonus:{mine:1.1}}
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
  function survey(seed,style=0,flip=false){
    for(let attempt=0;;attempt++){
      const roll=dice(seed+attempt*977+style*31),map=Array(N*N).fill(GROUND),far=i=>Math.hypot(X(i)-C,Y(i)-C);
      if(style===1){
        // A frozen river around two sides, with fords.
        const turn=roll(2);
        for(const side of [-1,1]){
          let y=C+side*(8+roll(2));
          for(let x=0;x<N;x++){
            if(roll(3)===0)y+=roll(3)-1;y=side<0?Math.max(4,Math.min(C-6,y)):Math.min(N-5,Math.max(C+6,y));
            if(x%11>=4&&x%11<=6)continue;
            for(const w of [0,1])map[turn?at(y+w,x):at(x,y+w)]=WATER;
          }
        }
      }
      // A deposit is one big lump with a rail bed on each side; a digger stands at the end of each rail.
      const keep=new Set(),nodes=[],node=(kind,near,out,n)=>{
        for(let tries=0;n&&tries<1500;tries++){
          const i=roll(N*N),x=X(i),y=Y(i),d=far(i);
          if(d<near||d>out||x<4||y<4||x>N-5||y>N-5||nodes.some(o=>Math.hypot(X(o)-x,Y(o)-y)<4.4))continue;
          const beds=around[i],ends=beds.map(b=>at(2*X(b)-x,2*Y(b)-y));
          if([i,...beds,...ends].some(c=>map[c]||keep.has(c)||inCore(c)))continue;
          map[i]=kind;for(const b of beds)map[b]=RAIL;for(const e of ends)keep.add(e);nodes.push(i);n--;
        }
      };
      node(ORE,4.4,5.6,2);node(STONE,4.4,6,1);node(PADDY,4.4,6.6,1);node(COAL,4.8,7.4,1);
      node(ORE,8,12,style===2?5:4);node(STONE,8,13,2);node(COAL,8,13,2);node(PADDY,8,13,2);
      node(ORE,12,17,style===2?5:4);node(COAL,12,17,2);node(STONE,12,17,2);
      const size=style===2?4:2;
      for(let n=style===2?20:style===1?7:11,tries=0;n&&tries<900;tries++){
        const i=roll(N*N);if(map[i]||keep.has(i)||far(i)<4.5)continue;
        const cells=[i];for(let k=0;cells.length<size&&k<40;k++){const c=cells[roll(cells.length)],a=around[c][roll(around[c].length)];if(!map[a]&&!keep.has(a)&&!cells.includes(a)&&far(a)>4)cells.push(a)}
        for(const c of cells)map[c]=ROCK;n--;
      }
      // Every border must reach the headquarters without breaking anything.
      const seen=new Uint8Array(N*N),line=[coreAt];seen[coreAt]=1;
      for(let n=0;n<line.length;n++)for(const a of around[line[n]])if(!seen[a]&&!blocked(map[a])){seen[a]=1;line.push(a)}
      const rim=[0,1,2,3].every(side=>Array.from({length:N-8},(_,k)=>edge(side,k+4)).filter(i=>seen[i]).length>12);
      if(rim&&[ORE,ORE,STONE,PADDY,COAL].every((k,n,l)=>map.filter((v,i)=>v===k&&far(i)<7.5).length>=(k===ORE?2:1)))return flip?map.map((_,i)=>map[mirrored(i)]):map;
    }
  }
  const edge=(side,k)=>[at(k,0),at(N-1,k),at(k,N-1),at(0,k)][side];
  // Which way the night comes from, and with what. Same seed, same nights for both sides.
  function nightPlan(s,n=s.night){
    // The sides open one after another and stay open, so a defence is never wasted.
    const roll=dice(s.seed*31),sides=[0,1,2,3],h=hardness[s.hard],late=s.solo?0:Math.max(0,n-6);
    for(let i=3;i>0;i--){const j=roll(i+1);[sides[i],sides[j]]=[sides[j],sides[i]]}
    // In a duel the river between the yards is the side the other foreman's squads come from.
    if(!s.solo)sides.splice(sides.indexOf(1),1);
    const spot=dice(s.seed*31+n*7919),gates=sides.slice(0,n<4?1:n<7?2:n<11?3:4).map(side=>{
      for(let t=0;t<200;t++){const e=edge(side,8+spot(N-16)),i=s.flip?mirrored(e):e;if(!blocked(s.map[i])&&!(s.shut||(s.shut=closed(s.map)))[i])return i}
      return s.flip?mirrored(edge(side,C)):edge(side,C);
    });
    // The same order as a sortie: small fry, then the ones with tricks, then onigiri, then their chief.
    const push=1+late*.16,deep=s.solo?1.011**(Math.max(0,n-9)**2):1.22**late,some=(from,k)=>n<from?0:Math.round((1+(n-from)*k)*push);
    return {gates,vigor:h.hp*h.grow**(n-1)*deep,list:{small:Math.round((4+n*2)*push),claw:some(2,.8),poison:some(3,.6),rice:some(4,.9),water:some(6,.6),chief:n%5?0:1+Math.floor(n/15)+Math.floor(late/4)}};
  }
  function landing(s,n=s.night){
    const spot=dice(s.seed*17+n*7907);s.shut||=closed(s.map);
    for(let t=0;t<200;t++){const e=edge(1,7+spot(N-14)),i=s.flip?mirrored(e):e;if(!blocked(s.map[i])&&!s.shut[i])return i}
    return s.flip?at(0,C):at(N-1,C);
  }
  function closed(map){
    const seen=new Uint8Array(N*N),line=[coreAt];seen[coreAt]=1;
    for(let n=0;n<line.length;n++)for(const a of around[line[n]])if(!seen[a]&&!blocked(map[a])){seen[a]=1;line.push(a)}
    return seen.map(v=>1-v);
  }
  const nightLength=35,dayLength=n=>n===1?60:26;

  const empty=()=>Object.fromEntries(party.map(k=>[k,0]));
  function create(seed,{map=0,hard="normal",solo=false,free=false,flip=false}={}){
    return {v:3,seed,style:map,hard,solo,free,flip,map:survey(seed,map,flip),b:Array(N*N).fill(null),ore:free?99999:solo?hardness[hard].start:340,rice:20,rp:free?9999:0,power:20,hp:coreHp,
      night:1,phase:"day",timer:dayLength(1),t:0,rnd:seedOf(seed^Math.floor(Math.random()*1e9)),foes:[],crates:[],shells:[],fx:[],spawns:[],squad:empty(),inbox:[],
      done:{},cool:{raid:0,feast:0},events:[],rev:1,coreGun:0,next:1,income:0,gain:0,tally:{sent:0,killed:0,built:0},over:false};
  }
  // Only plain data is kept; everything derived is worked out again.
  function save(s){const {map,net,way,shut,events,fx,...rest}=s;return JSON.stringify(rest)}
  function load(text){
    const s=JSON.parse(text);
    if(!s||s.v!==3||!Array.isArray(s.b)||s.b.length!==N*N||!hardness[s.hard]||!maps[s.style]||!Number.isInteger(s.seed))throw Error("save");
    for(const b of s.b)if(b&&!kinds[b.k])throw Error("save");
    return Object.assign(s,{map:survey(s.seed,s.style),events:[],fx:[]});
  }

  // ---- Prices and strength -----------------------------------------------
  const has=(s,id)=>!!s.done[id],count=(s,k)=>s.b.reduce((n,b)=>n+(b?.k===k),0);
  function open(s,k){const d=kinds[k];return !(d.duel&&s.solo)&&(!!s.free||(!d.need||has(s,d.need))&&(!d.any||d.any.some(id=>has(s,id))))}
  const thrift=s=>has(s,"rush")?.88:1;
  const price=(s,k)=>s.free?0:Math.round(kinds[k].cost*thrift(s)*(k==="mine"?1+.05*count(s,"mine"):k==="lab"?1+count(s,"lab"):k==="camp"?1+.5*count(s,"camp"):1));
  const upgradePrice=(s,b)=>s.free?0:Math.round(kinds[b.k].cost*.85*1.62**(b.lv-1)*thrift(s));
  const span=(s,b)=>(b.k==="relay"?5.6:7.2)+(has(s,"rope")?1:0);
  function reach(s,b){
    let r=(kinds[b.k].range||0)+(kinds[b.k].range?(b.lv-1)*.08:0);
    if(b.k==="cannon"&&has(s,"cannon1"))r*=1.15;if(b.k==="tesla"&&has(s,"tesla2"))r+=.7;
    if(b.lit)r+=.5;return r;
  }
  const sturdy=(s,k,lv)=>Math.round(kinds[k].hp*(1+.55*(lv-1))*(flat(k)&&has(s,"wall2")?1.8:1));
  const gap=(a,b)=>{const x=X(a)-X(b),y=Y(a)-Y(b);return Math.sqrt(x*x+y*y)};

  // ---- Ropeway: headquarters and relays are the pillars, everything else hangs on the nearest one
  function network(s){
    if(s.net?.rev===s.rev)return s.net;
    const posts=[coreAt,...s.b.flatMap(b=>b?.k==="relay"&&!b.raise?[b.i]:[])],link=new Map([[coreAt,-1]]),line=[coreAt];
    const range=i=>i===coreAt?span(s,{k:"core"}):span(s,{k:"relay"});
    for(let n=0;n<line.length;n++)for(const p of posts)if(!link.has(p)&&gap(p,line[n])<=Math.max(range(p),range(line[n]))){link.set(p,line[n]);line.push(p)}
    const hook=new Int16Array(N*N).fill(-1);
    for(let i=0;i<N*N;i++){let d=1e9;for(const p of line){const g=gap(i,p);if(g<=range(p)+.01&&g<d){d=g;hook[i]=p}}}
    return s.net={rev:s.rev,posts:line,link,hook,range};
  }
  const linked=(s,i)=>network(s).hook[i]>=0;
  function route(s,from,to){
    const {link,hook}=network(s),climb=i=>{const list=[];for(let p=inCore(i)?coreAt:link.has(i)?i:hook[i];p>=0;p=link.get(p)??-1)list.push(p);return list};
    const a=climb(from),b=climb(to);if(!a.length||!b.length)return null;
    const meet=a.find(p=>b.includes(p));
    const path=[from,...a.slice(0,a.indexOf(meet)+1),...b.slice(0,b.indexOf(meet)).reverse(),to];
    return path.filter((p,n)=>n===0||p!==path[n-1]);
  }

  // The deposit a digger on this plot would reach, or -1.
  function vein(s,k,i){
    for(const b of around[i]){const x=2*X(b)-X(i),y=2*Y(b)-Y(i);if(s.map[b]===RAIL&&inside(x,y)&&s.map[at(x,y)]===kinds[k].on)return at(x,y)}
    return -1;
  }
  const fits=(s,k,i)=>!s.map[i]&&!s.b[i]&&!inCore(i)&&X(i)>1&&Y(i)>1&&X(i)<N-2&&Y(i)<N-2&&linked(s,i)&&(!kinds[k].on||vein(s,k,i)>=0);

  // ---- Building ----------------------------------------------------------
  function plan(s,k,i){
    const d=kinds[k],no=why=>({ok:false,why,cost:0});
    if(!d||!(i>=0&&i<N*N)||!open(s,k))return no("");
    if(inCore(i))return no("本部の上には建てられません");
    if(s.map[i]===WATER||s.map[i]===ROCK)return no(s.map[i]===WATER?"川の上には建てられません":"岩があります");
    if(s.b[i])return no("もう建っています");
    if(X(i)<2||Y(i)<2||X(i)>N-3||Y(i)>N-3)return no("地図の端は敵の通り道です");
    if(s.map[i])return no(s.map[i]===RAIL?"線路の通り道です":"鉱石の上下左右に、1マス空けて置きましょう");
    if(d.on&&vein(s,k,i)<0)return no({[ORE]:"星鉄の鉱石",[STONE]:"石",[COAL]:"石炭",[PADDY]:"湿地"}[d.on]+"の上下左右に、1マス空けて置きましょう");
    if(!linked(s,i))return no("索道の範囲の外です。索道塔で広げましょう");
    const cost=price(s,k);
    return {ok:s.ore>=cost,why:s.ore>=cost?"":"星鉄が足りません",cost};
  }
  function build(s,k,i){
    const p=plan(s,k,i);if(!p.ok||s.over)return p;
    s.ore-=p.cost;const max=sturdy(s,k,1),time=s.free?.2:kinds[k].time*(has(s,"rush")?.5:1);
    s.b[i]={k,i,lv:1,hp:max,max,cd:.5,raise:time,span:time,ammo:0,due:0,stone:0,coal:0,rice:0,aim:0,flash:0,...(k==="camp"?{unit:"small"}:{})};
    s.rev++;s.tally.built++;s.events.push(["build",i]);return p;
  }
  function upgrade(s,i){
    const b=s.b[i];if(!b||b.raise||b.lv>=maxLevel||b.k==="relay")return false;
    const cost=upgradePrice(s,b);if(s.ore<cost)return false;
    s.ore-=cost;b.lv++;const was=b.max;b.max=sturdy(s,b.k,b.lv);b.hp+=b.max-was;s.events.push(["upgrade",i]);return true;
  }
  // Raise every building of a kind, lowest first, as far as the stock goes.
  function upgradeAll(s,k,limit=maxLevel){
    let n=0;for(;;){
      const b=s.b.filter(b=>b?.k===k&&!b.raise&&b.lv<limit).sort((a,b)=>a.lv-b.lv)[0];
      if(!b||n>300||!upgrade(s,b.i))return n;n++;
    }
  }
  function upgradeMax(s,i){let n=0;while(upgrade(s,i))n++;return n}
  function refund(s,b){let v=kinds[b.k].cost;for(let n=1;n<b.lv;n++)v+=kinds[b.k].cost*.85*1.62**(n-1);return s.free?0:Math.floor(v*.6*thrift(s)*b.hp/b.max)}
  function sell(s,i){const b=s.b[i];if(!b)return 0;const v=refund(s,b);s.ore+=v;s.b[i]=null;s.rev++;s.events.push(["sell",i]);return v}
  const ready=(s,id)=>{const v=study[id];return !!v&&!has(s,id)&&!(v.duel&&s.solo)&&(!v.from||has(s,v.from))};
  function learn(s,id){
    if(!ready(s,id)||s.rp<study[id].cost||s.over)return false;
    if(!s.free)s.rp-=study[id].cost;s.done[id]=1;s.rev++;
    if(id==="wall2")for(const b of s.b)if(b&&flat(b.k)){const max=sturdy(s,b.k,b.lv);b.hp*=max/b.max;b.max=max}
    s.events.push(["study",id]);return true;
  }

  // ---- Paths for the attackers -------------------------------------------
  function field(s){
    if(s.way?.rev===s.rev)return s.way.cost;
    const cost=new Float32Array(N*N).fill(1e9),heap=[];
    const push=(v,i)=>{let n=heap.push([v,i])-1;while(n){const p=n-1>>1;if(heap[p][0]<=heap[n][0])break;[heap[p],heap[n]]=[heap[n],heap[p]];n=p}};
    const pop=()=>{const top=heap[0],end=heap.pop();if(heap.length){heap[0]=end;for(let n=0;;){let c=2*n+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[n][0]<=heap[c][0])break;[heap[c],heap[n]]=[heap[n],heap[c]];n=c}}return top};
    for(let i=0;i<N*N;i++)if(inCore(i)){cost[i]=0;push(0,i)}
    while(heap.length){
      const [v,c]=pop();if(v>cost[c])continue;
      for(const a of around[c]){
        if(blocked(s.map[a])||inCore(a))continue;
        const b=s.b[a],w=v+1+(solid(b)?2+b.max/130:0);
        if(w<cost[a]-1e-4){cost[a]=w;push(w,a)}
      }
    }
    s.way={rev:s.rev,cost};return cost;
  }
  const solid=b=>!!b&&b.k!=="spikes";
  function spawn(s,type,gate,vigor,sent=false){
    const d=troops[type],hp=d.hp*vigor,off=chance(s)*.7-.35;
    s.foes.push({id:s.next++,type,hp,max:hp,x:X(gate)+off,y:Y(gate)-off,lane:off*.9,cell:gate,slow:0,ice:0,hit:0,vigor,sent,step:chance(s)});
  }
  function arrive(s,force,gate){
    let delay=0;
    for(const type of ["claw","small","rice","poison","water","chief"])for(let n=0;n<(force[type]||0);n++){s.spawns.push({type:type==="small"?small[n%3]:type,gate,vigor:force.vigor,at:delay,sent:true});delay+=type==="small"?.3:.7}
  }

  // ---- Combat ------------------------------------------------------------
  const off=(o,x,y)=>{const a=o.x-x,b=o.y-y;return Math.sqrt(a*a+b*b)};
  function wound(s,o,damage,pierce=0){
    const armor=Math.max(0,(troops[o.type].armor||0)*Math.sqrt(o.vigor)-pierce);
    o.hp-=Math.max(damage*.2,damage-armor);o.hit=.1;
    if(o.hp<=0&&!o.dead){
      o.dead=true;s.ore+=troops[o.type].pay;s.tally.killed++;
      s.fx.push({k:"puff",x:o.x,y:o.y,t:0,big:troops[o.type].size>1.2});s.events.push(["kill",o.type]);
    }
  }
  function burst(s,x,y,r,damage){
    for(const o of s.foes)if(!o.dead){const d=off(o,x,y);if(d<r+.25)wound(s,o,damage*(d<r*.5?1:.65),99)}
    s.fx.push({k:"boom",x,y,r,t:0});
  }
  function harm(s,b,n){
    // A shield pays for the blow with electricity.
    if(b.k!=="shield"||s.power>0)for(const g of s.b)if(g?.k==="shield"&&!g.raise&&s.power>0&&gap(g.i,b.i)<=reach(s,g)){
      const strong=4*f(g.lv),used=Math.min(s.power,n/strong);s.power-=used;n-=used*strong;g.work=.2;if(n<=0){b.guard=.15;return}
    }
    b.hp-=n;b.flash=.12;
    if(b.hp<=0&&s.b[b.i]===b){s.b[b.i]=null;s.rev++;s.fx.push({k:"wreck",x:X(b.i),y:Y(b.i),t:0});s.events.push(["lost",b.k])}
  }
  function damageCore(s,n){
    s.hp=Math.max(0,s.hp-n);s.coreFlash=.15;s.events.push(["core"]);
    if(!s.hp&&!s.over){s.over=true;s.events.push(["fall"])}
  }
  const cap=b=>b.k==="cannon"?24+8*b.lv:90+30*b.lv;
  const bonus=(s,k)=>maps[s.style].bonus[k]||1;
  function shoot(s,b,dt){
    b.cd-=dt*(b.lit?1.25:1)*(b.sick>0?.5:1);if(b.cd>0)return;
    const d=kinds[b.k],x=X(b.i),y=Y(b.i),r=reach(s,b),strong=(1+.6*(b.lv-1))*bonus(s,b.k);
    if(d.ammo&&b.ammo<=0)return;
    const near=s.foes.filter(o=>!o.dead&&off(o,x,y)<=r);if(!near.length){b.cd=.1;return}
    if(b.k==="cannon"){
      let best,score=-1;for(const o of near){const n=near.reduce((v,q)=>v+(off(q,o.x,o.y)<1),0)-off(o,C,C)*.05;if(n>score){score=n;best=o}}
      b.cd=1.15;b.ammo--;b.aim=Math.atan2(best.y-y,best.x-x);
      const lead=.4*troops[best.type].speed*(best.slow>0?.5:1),way=best.dir||[0,0];
      s.shells.push({x,y,tx:best.x+way[0]*lead,ty:best.y+way[1]*lead,t:0,time:.45,damage:26*strong*(has(s,"cannon2")?1.4:1),r:.85,split:has(s,"cannon3")});
      s.events.push(["mortar"]);return;
    }
    near.sort((a,c)=>off(a,x,y)-off(c,x,y));
    if(b.k==="gun"){
      b.cd=.22;b.ammo--;b.aim=Math.atan2(near[0].y-y,near[0].x-x);
      for(const o of near.slice(0,has(s,"arms3")?3:1)){wound(s,o,9*strong*(has(s,"arms2")?1.35:1),has(s,"arms2")?5:0);s.fx.push({k:"trace",x,y,X:o.x,Y:o.y,t:0})}
      s.events.push(["gun"]);return;
    }
    const need=b.k==="laser"?1.1:2.6;if(s.power<need){b.dry=true;b.cd=.3;return}
    b.dry=false;s.power-=need;
    if(b.k==="laser"){
      const o=near.find(o=>o.id===b.mark)||near.reduce((a,c)=>c.hp>a.hp?c:a);b.mark=o.id;b.cd=.25;b.aim=Math.atan2(o.y-y,o.x-x);
      wound(s,o,17*strong*(has(s,"laser2")?1.45:1),99);s.fx.push({k:"ray",x,y,X:o.x,Y:o.y,t:0});s.events.push(["laser"]);return;
    }
    const top=has(s,"tesla3");b.cd=1;let from={x,y},left=near;
    for(let n=0;n<(top?8:4)&&left.length;n++){
      const o=left.reduce((a,c)=>off(c,from.x,from.y)<off(a,from.x,from.y)?c:a);if(n&&off(o,from.x,from.y)>2)break;
      wound(s,o,24*strong*.9**n,4);o.slow=Math.max(o.slow,has(s,"tesla2")?2.4:1.4);if(top)o.ice=Math.max(o.ice,.4);
      s.fx.push({k:"bolt",x:from.x,y:from.y,X:o.x,Y:o.y,t:0});from={x:o.x,y:o.y};
      left=(n?left:s.foes.filter(q=>!q.dead&&off(q,x,y)<r+3)).filter(q=>q!==o);
    }
    s.events.push(["tesla"]);
  }

  // ---- Works -------------------------------------------------------------
  function haul(s,kind,from,to,value=1){
    const path=route(s,from,to);if(!path||path.length<2)return false;
    s.crates.push({kind,path,n:0,t:0,value});return true;
  }
  const waitingFor=(b,kind)=>b[kind]+(b["way_"+kind]||0);
  function deliver(s,kind,from,users,room){
    let best,score=room;for(const c of users)if(!c.raise&&linked(s,c.i)){const v=waitingFor(c,kind);if(v<score){score=v;best=c}}
    if(!best||!haul(s,kind,from,best.i))return false;
    best["way_"+kind]=(best["way_"+kind]||0)+1;return true;
  }
  function produce(s,b,dt,by){
    if(!linked(s,b.i))return;
    b.cd-=dt*(b.sick>0?.5:1);const speed=f(b.lv)*(b.k==="camp"&&b.sick>0?.5:1),dig=(has(s,"dig")?1.2:1)*(has(s,"plan")?1.3:1);
    if(b.k==="camp"){
      const u=recruits[b.unit];
      if(b.busy>0){b.busy-=dt*speed/(has(s,"camp1")?.7:1);if(b.busy<=0){s.squad[b.busyUnit]++;b.busy=0;s.events.push(["recruit"])}}
      else if(!b.halt&&b.rice>=u.rice&&s.ore>=u.ore){s.ore-=u.ore;b.rice-=u.rice;b.busy=u.time;b.busyUnit=b.unit}
      return;
    }
    if(b.cd>0)return;
    // High levels carry fuller crates rather than more of them.
    if(b.k==="mine"){const v=2.6*2.1*speed*dig*bonus(s,"mine");b.cd=2.6;b.work=.5;haul(s,"ore",b.i,coreAt,v)}
    else if(b.k==="paddy"){b.cd=3/speed/dig;b.work=.5;if(!deliver(s,"rice",b.i,by.camp,4))haul(s,"rice",b.i,coreAt,1.5)}
    else if(b.k==="quarry"){if(deliver(s,"stone",b.i,[...by.shells,...by.rounds],4)){b.cd=2.2/speed/dig;b.work=.5}else b.cd=.4}
    else if(b.k==="coal"){if(deliver(s,"coal",b.i,[...by.rounds,...by.power],4)){b.cd=2.4/speed/dig;b.work=.5}else b.cd=.4}
    else if(b.k==="lab"){b.cd=1;s.rp+=.8*(1+.45*(b.lv-1));b.work=.5}
    else if(b.k==="power"){if(b.coal>0&&s.power<store(s)){b.coal--;s.power=Math.min(store(s),s.power+16);b.cd=1.9/speed;b.work=1.5}else b.cd=.3}
    else if(b.k==="shells"||b.k==="rounds"){
      const shell=b.k==="shells",kind=shell?"shell":"round",pack=shell?8:26;
      if((b.made||0)>0){
        let best,score=.94;for(const c of shell?by.cannon:by.gun)if(!c.raise&&linked(s,c.i)){const v=(c.ammo+c.due)/cap(c);if(v<score){score=v;best=c}}
        if(best&&haul(s,kind,b.i,best.i,pack)){best.due+=pack;b.made--;b.cd=.3/speed;return}
      }
      if((b.made||0)<3&&b.stone>0&&(shell||b.coal>0)){b.stone--;if(!shell)b.coal--;b.made=(b.made||0)+2;b.cd=1.4/speed;b.work=1}else b.cd=.2;
    }
  }
  function rates(s){
    const dig=(has(s,"dig")?1.2:1)*(has(s,"plan")?1.3:1),sum=(k,v)=>s.b.reduce((n,b)=>n+(b?.k===k&&!b.raise&&linked(s,b.i)?60*v*f(b.lv):0),0),use=(k,v)=>60*v*s.b.reduce((n,b)=>n+(b?.k===k&&!b.raise?1:0),0);
    const shell=sum("shells",2*8/1.4),round=sum("rounds",2*26/1.4);
    return [["ore",sum("mine",2.1*bonus(s,"mine"))*dig,0],["rice",sum("paddy",1/3)*dig,0],["stone",sum("quarry",1/2.2)*dig,sum("shells",1/1.4)+sum("rounds",1/1.4)],["coal",sum("coal",1/2.4)*dig,sum("rounds",1/1.4)+sum("power",1/1.9)],
      ["shell",shell,use("cannon",1/1.15)],["round",round,use("gun",1/.22)],["volt",sum("power",16/1.9),use("tesla",2.6)+use("laser",1.1/.25)]];
  }
  const store=s=>80+s.b.reduce((v,b)=>v+(b?.k==="power"&&!b.raise?60*f(b.lv):0),0);
  function drop(s,c,lost){
    const to=c.path[c.path.length-1],b=s.b[to];
    if(inCore(to)){if(lost)return;if(c.kind==="ore"){s.ore+=c.value;s.gain+=c.value}else if(c.kind==="rice")s.rice=Math.min(300,s.rice+c.value);return}
    if(!b)return;
    if(c.kind==="shell"||c.kind==="round"){b.due=Math.max(0,b.due-c.value);if(!lost&&kinds[b.k].ammo===c.kind)b.ammo=Math.min(cap(b),b.ammo+c.value)}
    else{b["way_"+c.kind]=Math.max(0,(b["way_"+c.kind]||0)-1);if(!lost)b[c.kind]++}
  }

  function march(s,o,dt){
    const d=troops[o.type];o.hit-=dt;o.slow-=dt;if(o.biting>0)o.biting-=dt;
    if(o.ice>0){o.ice-=dt;return}
    if(o.air>0){const m=Math.min(1,dt/o.air);o.x+=(X(o.cell)-o.x)*m;o.y+=(Y(o.cell)-o.y)*m;o.air-=dt;return}
    const cost=field(s),i=o.cell,x=X(i),y=Y(i),wire=s.b[i]?.k==="spikes"&&!s.b[i].raise?s.b[i]:null;
    if(wire){wound(s,o,13*(1+.6*(wire.lv-1))*dt,99);o.hit=0;wire.hp-=dt*4;if(wire.hp<=0){s.b[i]=null;s.rev++}if(o.dead)return}
    const pace=d.speed*(o.slow>0?.5:1)*(wire?.6:1);o.step+=dt*pace;
    let to=-1;for(const a of around[i])if(cost[a]<(to<0?1e9:cost[to]))to=a;
    if(to<0)return;
    if(d.cast){
      let best,far=d.cast;for(const b of s.b)if(solid(b)){const g=off(o,X(b.i),Y(b.i));if(g<far){far=g;best=b}}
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
      const n=d.bite*Math.sqrt(o.vigor)*dt;o.biting=.2;
      if(core)damageCore(s,n*.32);else harm(s,target,n);return;
    }
    const nx=X(to)+(dir[0]?0:o.lane),ny=Y(to)+(dir[1]?0:o.lane),far=Math.hypot(nx-o.x,ny-o.y),m=pace*dt;
    if(far<=m+.02){o.x=nx;o.y=ny;o.cell=to}
    else{o.x+=(nx-o.x)*m/far;o.y+=(ny-o.y)*m/far;if(Math.abs(o.x-X(to))<.5&&Math.abs(o.y-Y(to))<.5)o.cell=to}
  }

  function use(s,power,x,y){
    const p=powers[power];if(!p||s.over||!s.free&&(s.rice<p.rice||s.cool[power]>0))return false;
    if(!s.free){s.rice-=p.rice;s.cool[power]=p.wait}
    if(power==="raid"){
      const strong=80*hardness[s.hard].grow**(s.night-1);
      for(let n=0;n<5;n++)s.shells.push({x:x+2,y:y-6,tx:x+(n?Math.cos(n*1.57)*.9:0),ty:y+(n?Math.sin(n*1.57)*.9:0),t:-n*.12,time:.5,damage:strong*(n?.6:1),r:1.2,raid:true});
    }else{s.hp=Math.min(coreHp,s.hp+coreHp*.15);for(const b of s.b)if(b)b.hp=b.max;s.fx.push({k:"heal",x:C,y:C,t:0})}
    s.events.push(["power",power]);return true;
  }

  function nightfall(s){
    s.phase="night";s.timer=nightLength;
    const p=nightPlan(s),list=[];
    for(const type in p.list)for(let n=0;n<p.list[type];n++)list.push({type:type==="small"?small[n%3]:type,gate:p.gates[n%p.gates.length],vigor:p.vigor,at:type==="chief"?8+n*4:(n+.5)*20/p.list[type]});
    s.spawns.push(...list);
    for(const o of s.inbox.splice(0))arrive(s,o,landing(s));
    if(!s.solo){
      const force={...s.squad,chief:has(s,"camp3")?1:0,vigor:1.15**(s.night-1)*1.2**Math.max(0,s.night-6)*(has(s,"camp2")?1.25:1)},total=force.chief+party.reduce((n,k)=>n+s.squad[k],0);
      s.squad=empty();
      if(total){s.tally.sent+=total;s.events.push(["launch",force])}
    }
    s.events.push(["night"]);
  }
  function dawn(s){
    s.phase="day";s.night++;s.timer=dayLength(s.night);s.rp+=4+s.night;s.ore+=30+12*s.night;
    for(const b of s.b)if(b&&!b.raise&&linked(s,b.i))b.hp=Math.min(b.max,b.hp+b.max*.35);
    s.events.push(["day"]);
  }
  function hurry(s){if(s.phase!=="day")return;s.call=true;s.timer=Math.min(s.timer,1)}
  function receive(s,force){if(s.phase==="night"&&s.timer>10)arrive(s,force,landing(s));else s.inbox.push(force)}
  function step(s){
    if(s.over)return;
    const dt=STEP;s.t+=dt;s.timer-=dt;s.ore+=2*dt;s.rice=Math.min(300,s.rice+.1*dt);s.coreFlash=Math.max(0,(s.coreFlash||0)-dt);
    s.clock=(s.clock||0)+dt;if(s.clock>=5){s.income=s.gain/s.clock+2;s.gain=s.clock=0}
    for(const k in s.cool)s.cool[k]=Math.max(0,s.cool[k]-dt);
    if(s.timer<=0&&!(s.free&&s.phase==="day"&&!s.call)){s.call=false;s.phase==="day"?nightfall(s):dawn(s)}else if(s.timer<0)s.timer=0;
    for(const o of s.spawns)if((o.at-=dt)<=0)spawn(s,o.type,o.gate,o.vigor,!!o.sent);
    s.spawns=s.spawns.filter(o=>o.at>0);
    const by={cannon:[],gun:[],shells:[],rounds:[],power:[],camp:[]},mend=has(s,"repair"),lamps=[];
    for(const b of s.b)if(b){by[b.k]?.push(b);if(b.k==="lamp"&&!b.raise)lamps.push(b)}
    for(const b of s.b){
      if(!b)continue;if(b.flash>0)b.flash-=dt;if(b.sick>0)b.sick-=dt;if(b.guard>0)b.guard-=dt;if(b.work>0)b.work-=dt;
      if(b.raise){b.raise-=dt;if(b.raise<=0){b.raise=0;s.rev++;s.events.push(["ready",b.i])}continue}
      if(mend&&b.hp<b.max)b.hp=Math.min(b.max,b.hp+b.max*.008*dt);
      if(flat(b.k)||b.k==="relay"||b.k==="lamp"||b.k==="shield")continue;
      if(kinds[b.k].range){b.lit=lamps.some(l=>gap(l.i,b.i)<=reach(s,l));shoot(s,b,dt)}else produce(s,b,dt,by);
    }
    s.coreGun-=dt;
    if(s.coreGun<=0){
      let best,far=4.6;for(const o of s.foes)if(!o.dead){const g=off(o,C,C);if(g<far){far=g;best=o}}
      if(best){s.coreGun=.5;wound(s,best,13*1.08**(s.night-1),3);s.fx.push({k:"trace",x:C,y:C-.6,X:best.x,Y:best.y,t:0})}
    }
    const fast=has(s,"rope")?10:6.5;
    for(const c of s.crates){
      const a=c.path[c.n],z=c.path[c.n+1];c.t+=dt*fast/Math.max(1,gap(a,z));
      while(c.t>=1&&!c.done){
        c.t=0;c.n++;const here=c.path[c.n];
        if(!inCore(here)&&!s.b[here]){c.done=true;drop(s,c,true)}
        else if(c.n>=c.path.length-1){c.done=true;drop(s,c)}
      }
    }
    s.crates=s.crates.filter(c=>!c.done);
    for(const q of s.shells){
      q.t+=dt;if(q.t<q.time)continue;
      q.done=true;burst(s,q.tx,q.ty,q.r,q.damage);s.events.push(["boom"]);
      if(q.split)for(let n=0;n<3;n++){const a=n*2.09+q.tx;s.shells.push({x:q.tx,y:q.ty,tx:q.tx+Math.cos(a)*1.1,ty:q.ty+Math.sin(a)*1.1,t:0,time:.28,damage:q.damage*.45,r:q.r*.8})}
    }
    s.shells=s.shells.filter(q=>!q.done);
    for(const o of s.foes)if(!o.dead)march(s,o,dt);
    s.foes=s.foes.filter(o=>!o.dead);
    for(const e of s.fx)e.t+=dt;
    s.fx=s.fx.filter(e=>e.t<({trace:.08,bolt:.16,ray:.2,water:.35,venom:.35}[e.k]||.5));
  }

  // ---- What the other side is allowed to see -----------------------------
  const names=Object.keys(troops);
  function picture(s){
    const r=n=>Math.round(n*100)/100;
    return {n:s.night,p:s.phase==="night"?1:0,h:Math.ceil(s.hp),q:party.map(k=>s.squad[k]),
      b:s.b.flatMap(b=>b?[[b.i,order.indexOf(b.k),b.lv,Math.ceil(9*b.hp/b.max),r(b.aim||0),b.raise?1:0]]:[]),
      f:s.foes.slice(0,140).map(o=>[names.indexOf(o.type),r(o.x),r(o.y),Math.ceil(9*o.hp/o.max),o.id%100000,o.sent?1:0])};
  }
  // Data from another machine: accept only numbers in range, never names or markup.
  const num=(v,lo,hi)=>Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):lo,whole=(v,lo,hi)=>Math.round(num(v,lo,hi));
  function mirror(seed,style,p,old){
    const s=old?.mirror&&old.seed===seed?old:Object.assign(create(seed,{map:style,flip:true}),{mirror:true});
    if(!p||!Array.isArray(p.b)||!Array.isArray(p.f)||!Array.isArray(p.q))return s;
    s.night=whole(p.n,1,99);s.phase=p.p?"night":"day";s.hp=num(p.h,0,coreHp);s.squad=Object.fromEntries(party.map((k,n)=>[k,whole(p.q[n],0,999)]));
    s.b=Array(N*N).fill(null);
    for(const v of p.b.slice(0,N*N)){
      if(!Array.isArray(v))continue;
      const i=mirrored(whole(v[0],0,N*N-1)),k=order[whole(v[1],0,order.length-1)];
      s.b[i]={k,i,lv:whole(v[2],1,maxLevel),hp:whole(v[3],1,9),max:9,aim:Math.PI-num(v[4],-4,4),raise:v[5]?1:0,span:2,ammo:20,flash:0};
    }
    const before=new Map(s.foes.map(o=>[o.id,o]));
    s.foes=p.f.slice(0,140).filter(Array.isArray).map(v=>{
      const id=whole(v[4],0,1e5),x=N-1-num(v[1],-1,N),y=num(v[2],-1,N),o=before.get(id);
      return {id,type:names[whole(v[0],0,names.length-1)],x:o?o.x:x,y:o?o.y:y,X:x,Y:y,hp:whole(v[3],1,9),max:9,step:o?.step||0,slow:0,ice:0,hit:0,sent:!!v[5]};
    });
    s.rev++;return s;
  }
  function cleanForce(o){return {...Object.fromEntries(party.map(k=>[k,whole(o?.[k],0,k==="small"?120:60)])),chief:whole(o?.chief,0,1),vigor:num(o?.vigor,1,20)}}

  return {N,C,STEP,GROUND,ORE,PADDY,ROCK,STONE,COAL,WATER,RAIL,X,Y,at,inside,inCore,coreAt,around,blocked,kinds,order,flat,towers,studies,study,troops,small,recruits,party,powers,maps,hardness,maxLevel,coreHp,cap,store,
    create,save,load,open,has,ready,learn,plan,build,upgrade,upgradeAll,upgradeMax,upgradePrice,price,refund,sell,network,vein,fits,landing,deposit,groups,linked,span,reach,gap,count,step,hurry,use,receive,nightPlan,nightLength,rates,picture,mirror,cleanForce,dice};
})();
