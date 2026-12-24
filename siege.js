"use strict";
// 工区対抗戦: the rules. No drawing, no DOM, no network in this file.
// Each side runs only its own yard; the sides meet through the squads they launch.
const siege=(()=>{
  const W=13,H=15,STEP=1/20,CX=6,CY=7,coreHp=1000;
  const at=(x,y)=>y*W+x,inside=(x,y)=>x>=0&&y>=0&&x<W&&y<H;
  const inCore=i=>Math.abs(i%W-CX)<=1&&Math.abs(Math.floor(i/W)-CY)<=1;
  const steps=[[0,-1],[1,0],[0,1],[-1,0]];
  const around=Array.from({length:W*H},(_,i)=>steps.map(([x,y])=>inside(i%W+x,Math.floor(i/W)+y)?at(i%W+x,Math.floor(i/W)+y):-1).filter(n=>n>=0));
  const gates=[at(CX,0),at(W-1,CY),at(CX,H-1),at(0,CY)];
  const GROUND=0,ORE=1,PADDY=2,ROCK=3;

  const kinds={
    mine:{name:"採掘機",cost:30,grow:8,hp:120,on:ORE,note:"星鉄の鉱脈に置く。掘った星鉄を工場と本部へ運ぶ"},
    paddy:{name:"米田",cost:30,grow:8,hp:100,on:PADDY,note:"湿地に置く。米は出撃所と本部へ届く"},
    ammo:{name:"弾薬工場",cost:40,grow:15,hp:150,note:"星鉄から弾を作り、機銃塔と臼砲へ配る"},
    gun:{name:"機銃塔",cost:30,grow:3,hp:170,range:2.9,note:"近くの敵を速く撃つ。装甲には弱い。弾が必要"},
    mortar:{name:"臼砲",cost:60,grow:8,hp:150,range:4.4,note:"遠くの群れをまとめて砲撃。装甲にも効く。弾が必要"},
    tesla:{name:"電磁塔",cost:75,grow:12,hp:150,range:2.7,note:"電撃が飛び移り、敵を遅くする。弾はいらない"},
    camp:{name:"出撃所",cost:55,grow:20,hp:170,note:"星鉄と米で兵を作る。夜になると相手の拠点へ攻め込む"},
    wall:{name:"防壁",cost:6,grow:0,hp:260,note:"敵を足止めする。なぞって続けて置ける"},
    rail:{name:"配給線",cost:3,grow:0,hp:1,note:"施設と本部をつなぐ線路。施設を置くと自動でも引かれる"}
  };
  const order=Object.keys(kinds);
  const conducts=b=>b&&b.k!=="wall";
  const maxLevel=3;
  // armor: taken off every bullet. bold: walks past buildings and only breaks what blocks the way.
  const troops={
    yopi:{name:"よぴなが",hp:34,speed:.85,bite:9,size:.8,pay:1},
    rice:{name:"おにぎり",hp:120,speed:.6,bite:16,size:.95,pay:3},
    chief:{name:"おにぎり部長",hp:850,speed:.42,bite:60,size:1.6,pay:40,armor:3,bold:true},
    soldier:{name:"突撃兵",hp:62,speed:.95,bite:13,size:.85,pay:1,ore:1,rice:1,time:4.8,note:"数で押す。機銃と電撃に弱い"},
    heavy:{name:"重装兵",hp:300,speed:.52,bite:36,size:1.05,pay:6,armor:6,bold:true,ore:2,rice:2,time:11,note:"装甲で機銃をはじく。臼砲に弱い"},
    sled:{name:"爆薬そり",hp:70,speed:1.75,bite:0,size:.95,pay:4,blast:210,ore:2,rice:1,time:7.5,note:"速い。最初にぶつかった施設ごと爆発"}
  };
  const recruits=["soldier","heavy","sled"];
  const powers={
    raid:{name:"砲撃要請",rice:25,wait:14,note:"選んだ場所の敵をまとめて吹き飛ばす"},
    feast:{name:"炊き出し",rice:40,wait:25,note:"本部を15%、施設をすべて修理する"}
  };
  // Two halves, two levels each. Both full = the pair evolves.
  const perks=[
    {id:"gun",of:"gun",evo:"赤星機関砲",evoNote:"機銃が3体を同時に撃つ",halves:[["連射機構","機銃の発射が25%速くなる"],["星鉄弾","機銃の威力が30%上がり、装甲に強くなる"]]},
    {id:"mortar",of:"mortar",evo:"赤都大空襲",evoNote:"砲弾が割れて、まわりにも3発落ちる",halves:[["大口径","臼砲の威力が35%上がる"],["改良信管","臼砲の爆発が25%広がる"]]},
    {id:"tesla",of:"tesla",evo:"極北雷葬",evoNote:"電撃が7体に飛び移り、敵を凍らせる",halves:[["高電圧","電撃の威力が35%上がる"],["凍結碍子","電撃が遠くへ届き、遅くする時間が延びる"]]},
    {id:"camp",of:"camp",evo:"おにぎり部長の合流",evoNote:"毎晩、おにぎり部長が攻撃に加わる",halves:[["増産計画","兵を作る時間が20%短くなる"],["特別配給","送り込む兵の体力が25%上がる"]]},
    {id:"works",of:"mine",evo:"五か年計画",evoNote:"本部が毎秒4の星鉄を生み出す",halves:[["深掘り","採掘が20%速くなる"],["突貫工事","建設と強化の費用が12%下がる"]]}
  ];
  const evolved=(s,id)=>{const p=s.perks[id];return p[0]>=2&&p[1]>=2};

  function dice(seed){
    let s=Math.abs(Math.floor(seed))%2147483646+1;
    return n=>{s=s*16807%2147483647;return n?s%n:s/2147483647};
  }
  // Same seed, same yard, same nights: both sides face identical ground.
  function survey(seed){
    for(let attempt=0;;attempt++){
      const roll=dice(seed+attempt*977),map=Array(W*H).fill(GROUND);
      const ring=(kind,count,near,far)=>{
        for(let n=0,tries=0;n<count&&tries<600;tries++){
          const i=roll(W*H),x=i%W,y=Math.floor(i/W),d=Math.max(Math.abs(x-CX),Math.abs(y-CY));
          if(d<near||d>far||map[i]||gates.includes(i))continue;
          if(x===CX||y===CY)continue; // the four avenues stay open
          if(kind===ROCK&&around[i].some(a=>map[a]&&map[a]!==ROCK))continue;
          map[i]=kind;n++;
        }
      };
      ring(ORE,2,3,3);ring(PADDY,2,3,4);ring(ORE,3,4,5);ring(PADDY,2,5,6);ring(ORE,2,5,7);ring(ROCK,11,3,7);
      if(map.filter(v=>v===ORE).length===7&&map.filter(v=>v===PADDY).length===4)return map;
    }
  }
  function nightPlan(seed,n){
    const roll=dice(seed*31+n*7919),list=[0,1,2,3];
    for(let i=3;i>0;i--){const j=roll(i+1);[list[i],list[j]]=[list[j],list[i]]}
    const count=n<3?1:n<6?2:n<9?3:4;
    const late=Math.max(0,n-5);
    return {gates:list.slice(0,count),yopi:2+n*3+late*2,rice:n<2?0:n-1+late,chief:n%4?0:Math.ceil(n/8)+Math.floor(late/2),
      vigor:(1+.22*(n-1))*1.36**late};
  }
  const dayLength=n=>n===1?45:24,nightLength=32;

  function create(seed){
    return {seed,map:survey(seed),b:Array(W*H).fill(null),ore:190,rice:15,hp:coreHp,night:1,phase:"day",timer:dayLength(1),t:0,
      foes:[],crates:[],shells:[],fx:[],spawns:[],squad:{soldier:0,heavy:0,sled:0},inbox:[],perks:Object.fromEntries(perks.map(p=>[p.id,[0,0]])),
      offer:null,cool:{raid:0,feast:0},events:[],rev:1,roll:dice(seed^Math.floor(Math.random()*1e9)),coreGun:0,next:1,
      tally:{sent:0,killed:0,built:0,hurt:0},over:false};
  }
  const count=(s,k)=>s.b.reduce((n,b)=>n+(b?.k===k),0);
  const thrift=s=>1-.12*s.perks.works[1];
  function price(s,k){const d=kinds[k];return Math.max(1,Math.round((d.cost+d.grow*(d.grow?count(s,k):0))*thrift(s)))}
  const upgradePrice=(s,b)=>Math.round(kinds[b.k].cost*(b.lv===1?1.4:2.6)*thrift(s));
  const reach=(s,b)=>kinds[b.k].range+(b.lv-1)*.25+(b.k==="tesla"?.45*s.perks.tesla[1]:0);

  // ---- Network -----------------------------------------------------------
  function network(s){
    if(s.net?.rev===s.rev)return s.net;
    const linked=new Uint8Array(W*H),line=[];
    for(let i=0;i<W*H;i++)if(inCore(i)){linked[i]=1;line.push(i)}
    for(let n=0;n<line.length;n++)for(const a of around[line[n]])if(!linked[a]&&conducts(s.b[a])){linked[a]=1;line.push(a)}
    return s.net={rev:s.rev,linked,trees:new Map()};
  }
  // Shortest way along the rails from one building to every other.
  function tree(s,from){
    const net=network(s);let prev=net.trees.get(from);
    if(prev)return prev;
    prev=new Int16Array(W*H).fill(-1);prev[from]=from;
    for(let line=[from],n=0;n<line.length;n++)for(const a of around[line[n]])if(prev[a]<0&&net.linked[a]){prev[a]=line[n];line.push(a)}
    net.trees.set(from,prev);return prev;
  }
  function route(s,from,to){
    const prev=tree(s,from);if(prev[to]<0)return null;
    const path=[to];while(path[0]!==from)path.unshift(prev[path[0]]);return path;
  }
  const coreAt=at(CX,CY);

  // ---- Building ----------------------------------------------------------
  function plan(s,k,i){
    const d=kinds[k],no=why=>({ok:false,why,path:[],cost:0});
    if(!d||!(i>=0&&i<W*H))return no("");
    if(inCore(i))return no("本部の上には建てられません");
    if(s.map[i]===ROCK)return no("岩があります");
    const old=s.b[i];
    if(old&&(old.k!=="rail"||k==="rail"))return no("もう建っています");
    if(gates.includes(i)&&k!=="rail")return no("敵の通り道です");
    if(d.on&&s.map[i]!==d.on)return no(d.on===ORE?"星鉄の鉱脈の上に置けます":"湿地の上に置けます");
    let path=[];
    if(k!=="wall"){
      const {linked}=network(s),cost=new Float32Array(W*H).fill(1e9),prev=new Int16Array(W*H).fill(-1),open=new Set([i]);cost[i]=0;
      let end=-1;
      while(open.size){
        let c=-1;for(const o of open)if(c<0||cost[o]<cost[c])c=o;
        open.delete(c);
        if(c!==i&&linked[c]){end=c;break}
        for(const a of around[c]){
          const b=s.b[a];
          if(s.map[a]===ROCK||b&&!conducts(b))continue;
          const w=cost[c]+(linked[a]?0:b?.1:s.map[a]?4:1);
          if(w<cost[a]){cost[a]=w;prev[a]=c;open.add(a)}
        }
      }
      if(end<0)return no("本部とつなげません");
      for(let c=prev[end];c!==i&&c>=0;c=prev[c])if(!s.b[c])path.push(c);
    }
    const cost=price(s,k)+path.length*price(s,"rail");
    return {ok:s.ore>=cost,why:s.ore>=cost?"":"星鉄が足りません",path,cost};
  }
  const put=(s,k,i)=>{s.b[i]={k,i,lv:1,hp:kinds[k].hp,max:kinds[k].hp,cd:1,ammo:["gun","mortar"].includes(k)?12:0,ore:0,rice:0,due:0,aim:0,unit:"soldier",flash:0}};
  function build(s,k,i){
    const p=plan(s,k,i);if(!p.ok||s.over)return p;
    s.ore-=p.cost;for(const c of p.path)put(s,"rail",c);
    put(s,k,i);s.rev++;s.tally.built++;s.events.push(["build",i]);return p;
  }
  function upgrade(s,i){
    const b=s.b[i];if(!b||b.k==="rail"||b.lv>=maxLevel)return false;
    const cost=upgradePrice(s,b);if(s.ore<cost)return false;
    s.ore-=cost;b.lv++;b.max=Math.round(kinds[b.k].hp*(1+.55*(b.lv-1)));b.hp=b.max;s.events.push(["upgrade",i]);return true;
  }
  function refund(s,b){
    const d=kinds[b.k];let v=d.cost;if(b.lv>1)v+=d.cost*1.4;if(b.lv>2)v+=d.cost*2.6;
    return Math.floor(v*.6*thrift(s)*b.hp/b.max);
  }
  function sell(s,i){
    const b=s.b[i];if(!b)return 0;
    const v=refund(s,b);s.ore+=v;s.b[i]=b.k==="rail"||b.k==="wall"?null:railUnder(i);s.rev++;s.events.push(["sell",i]);return v;
  }
  // The track below a building survives it, so one breach does not cut the whole line.
  function railUnder(i){return {k:"rail",i,lv:1,hp:1,max:1,cd:0,ammo:0,ore:0,rice:0,due:0,aim:0,flash:0}}

  // ---- Paths for the attackers -------------------------------------------
  function field(s){
    if(s.way?.rev===s.rev)return s.way.cost;
    const cost=new Float32Array(W*H).fill(1e9),open=new Set();
    for(let i=0;i<W*H;i++)if(inCore(i)){cost[i]=0;open.add(i)}
    while(open.size){
      let c=-1;for(const o of open)if(c<0||cost[o]<cost[c])c=o;
      open.delete(c);
      for(const a of around[c]){
        if(s.map[a]===ROCK||inCore(a))continue;
        const b=s.b[a],w=cost[c]+1+(b&&b.k!=="rail"?1.5+b.max/90:0);
        if(w<cost[a]){cost[a]=w;open.add(a)}
      }
    }
    s.way={rev:s.rev,cost};return cost;
  }
  const solid=b=>b&&b.k!=="rail";
  function spawn(s,type,gate,vigor,ours=false){
    const d=troops[type],g=gates[gate],side=gate%2;
    const hp=d.hp*vigor,off=(s.roll()-.5)*.7;
    s.foes.push({id:s.next++,type,hp,max:hp,x:g%W+(side?0:off),y:Math.floor(g/W)+(side?off:0),lane:off*.8,cell:g,slow:0,ice:0,hit:0,vigor,sent:ours,step:s.roll()});
  }
  function arrive(s,force,gate){
    // force: {soldier,heavy,sled,chief,vigor}
    let delay=0;
    for(const type of ["sled","soldier","heavy","chief"])for(let n=0;n<(force[type]||0);n++){s.spawns.push({type,gate,vigor:force.vigor,at:delay,sent:true});delay+=type==="soldier"?.35:.8}
  }

  // ---- Combat ------------------------------------------------------------
  const gap=(f,x,y)=>Math.hypot(f.x-x,f.y-y);
  function wound(s,f,damage,pierce=0){
    const armor=Math.max(0,(troops[f.type].armor||0)-pierce);
    f.hp-=Math.max(damage*.15,damage-armor);f.hit=.1;
    if(f.hp<=0&&!f.dead){
      f.dead=true;s.ore+=troops[f.type].pay;s.tally.killed++;
      s.fx.push({k:"puff",x:f.x,y:f.y,t:0,big:troops[f.type].size>1.2});s.events.push(["kill",f.type]);
    }
  }
  function burst(s,x,y,r,damage){
    for(const f of s.foes)if(!f.dead){const d=gap(f,x,y);if(d<r+.25)wound(s,f,damage*(d<r*.5?1:.65),99)}
    s.fx.push({k:"boom",x,y,r,t:0});
  }
  function damageBuilding(s,b,n){
    b.hp-=n;b.flash=.12;
    if(b.hp<=0&&s.b[b.i]===b){
      s.b[b.i]=b.k==="wall"?null:railUnder(b.i);s.rev++;s.fx.push({k:"wreck",x:b.i%W,y:Math.floor(b.i/W),t:0});s.events.push(["lost",b.k]);
    }
  }
  function damageCore(s,n){
    s.hp=Math.max(0,s.hp-n);s.tally.hurt+=n;s.coreFlash=.15;s.events.push(["core"]);
    if(!s.hp&&!s.over){s.over=true;s.events.push(["fall"])}
  }
  const ammoCap=b=>30+10*b.lv;
  function shoot(s,b,dt){
    b.cd-=dt;if(b.cd>0)return;
    const x=b.i%W,y=Math.floor(b.i/W),r=reach(s,b),perk=s.perks[b.k],strong=1+.6*(b.lv-1);
    if(b.k!=="tesla"&&b.ammo<=0)return;
    let near=s.foes.filter(f=>!f.dead&&gap(f,x,y)<=r&&(b.k!=="mortar"||gap(f,x,y)>.8));
    if(!near.length)return;
    if(b.k==="mortar"){
      // Aim where the crowd is thickest.
      let best,score=-1;for(const f of near){const n=near.reduce((v,o)=>v+(gap(o,f.x,f.y)<1),0)+f.hp/900;if(n>score){score=n;best=f}}
      b.cd=1.7;b.ammo-=2;b.aim=Math.atan2(best.y-y,best.x-x);
      const d=troops[best.type],lead=.45*d.speed*(best.slow>0?.5:1),way=s.map&&best.dir||[0,0];
      s.shells.push({x,y,tx:best.x+way[0]*lead,ty:best.y+way[1]*lead,t:0,time:.55,damage:42*strong*(1+.35*perk[0]),r:.85*(1+.25*perk[1]),split:evolved(s,"mortar")});
      s.events.push(["mortar"]);return;
    }
    near.sort((a,c)=>gap(a,x,y)-gap(c,x,y));
    if(b.k==="gun"){
      b.cd=.3/(1+.25*perk[0]);b.ammo-=1;b.aim=Math.atan2(near[0].y-y,near[0].x-x);
      for(const f of near.slice(0,evolved(s,"gun")?3:1)){wound(s,f,9.5*strong*(1+.3*perk[1]),2*perk[1]);s.fx.push({k:"trace",x,y,X:f.x,Y:f.y,t:0})}
      s.events.push(["gun"]);return;
    }
    const top=evolved(s,"tesla");b.cd=1.15;
    let from={x,y},left=[...near];
    for(let n=0;n<(top?7:3)&&left.length;n++){
      left.sort((a,c)=>gap(a,from.x,from.y)-gap(c,from.x,from.y));
      const f=left.shift();if(n&&gap(f,from.x,from.y)>2)break;
      wound(s,f,17*strong*(1+.35*perk[0])*.88**n,3);f.slow=Math.max(f.slow,1.3+.6*perk[1]);if(top)f.ice=Math.max(f.ice,.45);
      s.fx.push({k:"bolt",x:from.x,y:from.y,X:f.x,Y:f.y,t:0});from={x:f.x,y:f.y};
      if(!n)left=s.foes.filter(o=>!o.dead&&o!==f&&gap(o,f.x,f.y)<4);
    }
    s.events.push(["tesla"]);
  }

  function haul(s,kind,from,to){
    const path=route(s,from,to);if(!path||path.length<2)return false;
    s.crates.push({kind,path,n:0,t:0});return true;
  }
  function produce(s,b,dt){
    const {linked}=network(s);if(!linked[b.i])return;
    b.cd-=dt;
    const speed=1+(b.k==="mine"?.35:.5)*(b.lv-1);
    if(b.k==="mine"||b.k==="paddy"){
      if(b.cd>0)return;
      const ore=b.k==="mine";b.cd=(ore?3:3.6)/speed/(ore?1+.2*s.perks.works[0]:1);
      // Workshops come first, then the headquarters.
      const want=ore?"ore":"rice";let best,score=1e9;
      for(const c of s.b){
        if(!c||!linked[c.i]||!(ore&&c.k==="ammo"||c.k==="camp"))continue;
        const need=c.k==="ammo"?2:Math.max(2,troops[c.unit][want]+1),have=c[want]+(c["way_"+want]||0);
        if(have<need&&have/need<score){score=have/need;best=c}
      }
      if(best&&haul(s,want,b.i,best.i))best["way_"+want]=(best["way_"+want]||0)+1;
      else haul(s,want,b.i,coreAt);
      b.flash=0;b.work=.4;return;
    }
    if(b.k==="ammo"){
      if(b.cd>0)return;
      if(b.shells>0){
        let best,score=.93;
        for(const c of s.b)if(c&&linked[c.i]&&(c.k==="gun"||c.k==="mortar")){
          const v=(c.ammo+c.due)/ammoCap(c);if(v<score){score=v;best=c}
        }
        if(best&&haul(s,"shell",b.i,best.i)){best.due+=10;b.shells--;b.cd=.45/speed;return}
      }
      if((b.shells||0)<4&&b.ore>0){b.ore--;b.shells=(b.shells||0)+2;b.cd=1.6/speed;b.work=1}
      return;
    }
    if(b.k==="camp"){
      const u=troops[b.unit];
      if(b.busy>0){
        b.busy-=dt*speed/(1-.2*s.perks.camp[0]);
        if(b.busy<=0){s.squad[b.busyUnit]++;s.events.push(["recruit",b.busyUnit]);b.busy=0}
      }else if(b.ore>=u.ore&&b.rice>=u.rice){b.ore-=u.ore;b.rice-=u.rice;b.busy=b.span=u.time;b.busyUnit=b.unit}
    }
  }
  function drop(s,c){
    const to=c.path[c.path.length-1];
    if(inCore(to)){if(c.kind==="ore")s.ore+=6;else if(c.kind==="rice")s.rice+=2;return}
    const b=s.b[to];if(!b)return;
    if(c.kind==="shell"){b.due=Math.max(0,b.due-10);if(b.k==="gun"||b.k==="mortar")b.ammo=Math.min(ammoCap(b),b.ammo+10)}
    else if(b.k==="ammo"||b.k==="camp"){b[c.kind]++;b["way_"+c.kind]=Math.max(0,(b["way_"+c.kind]||0)-1)}
  }
  function lose(s,c){
    const b=s.b[c.path[c.path.length-1]];if(!b)return;
    if(c.kind==="shell")b.due=Math.max(0,b.due-10);else b["way_"+c.kind]=Math.max(0,(b["way_"+c.kind]||0)-1);
  }

  function march(s,f,dt){
    const d=troops[f.type];f.hit-=dt;f.slow-=dt;
    if(f.ice>0){f.ice-=dt;return}
    const cost=field(s),i=f.cell,x=i%W,y=Math.floor(i/W);
    const pace=d.speed*(f.slow>0?.5:1);f.step+=dt*pace;
    // Settle in the middle of the present cell first, a little off centre so crowds spread.
    let next=-1;for(const a of around[i])if(cost[a]<(next<0?1e9:cost[next]))next=a;
    if(next<0)return;
    let target=null;
    if(!d.bold)for(const a of around[i])if(solid(s.b[a])&&(!target||a===next)){target=s.b[a]}
    if(!target&&solid(s.b[next]))target=s.b[next];
    const core=!target&&inCore(next),dir=[next%W-x,Math.floor(next/W)-y];f.dir=dir;
    const blocked=target||core;
    if(blocked){
      const aim=target?[target.i%W-x,Math.floor(target.i/W)-y]:dir;
      const gx=x+aim[0]*.3+(aim[0]?0:f.lane),gy=y+aim[1]*.3+(aim[1]?0:f.lane),far=Math.hypot(gx-f.x,gy-f.y);
      if(far>.06){const m=Math.min(1,pace*dt/far);f.x+=(gx-f.x)*m;f.y+=(gy-f.y)*m}
      if(far<.35){
        if(d.blast){
          f.dead=true;const n=d.blast*Math.sqrt(f.vigor);
          if(core)damageCore(s,n*.22);
          else for(const b of [...s.b])if(solid(b)){const g=gap(f,b.i%W,Math.floor(b.i/W));if(g<1.5)damageBuilding(s,b,b===target?n:n*.45)}
          s.fx.push({k:"boom",x:f.x,y:f.y,r:1.1,t:0});s.events.push(["blast"]);return;
        }
        const n=d.bite*Math.sqrt(f.vigor)*dt;f.biting=.2;
        if(core)damageCore(s,n*.32);else damageBuilding(s,target,n);
      }
      return;
    }
    const nx=next%W+(dir[0]?0:f.lane),ny=Math.floor(next/W)+(dir[1]?0:f.lane),far=Math.hypot(nx-f.x,ny-f.y),m=pace*dt;
    if(far<=m+.02){f.x=nx;f.y=ny;f.cell=next}else{f.x+=(nx-f.x)*m/far;f.y+=(ny-f.y)*m/far;
      if(Math.abs(f.x-next%W)<.5&&Math.abs(f.y-Math.floor(next/W))<.5)f.cell=next}
  }

  function offer(s){
    const pool=[];
    for(const p of perks)for(const h of [0,1])if(s.perks[p.id][h]<2){
      const owned=p.id==="works"||count(s,p.of)>0,begun=s.perks[p.id][0]+s.perks[p.id][1];
      pool.push({id:p.id,half:h,weight:(owned?3:1)+begun*1.4});
    }
    const pick=[];
    while(pick.length<3&&pool.length){
      let v=s.roll()*pool.reduce((n,o)=>n+o.weight,0),n=0;while(n<pool.length-1&&(v-=pool[n].weight)>0)n++;
      pick.push(pool.splice(n,1)[0]);
    }
    s.offer=pick.length?pick:null;if(pick.length)s.events.push(["offer"]);
  }
  function choose(s,n){
    const o=s.offer?.[n];if(!o)return false;
    s.perks[o.id][o.half]++;s.offer=null;
    s.events.push(evolved(s,o.id)?["evolve",o.id]:["perk",o.id]);return true;
  }
  function use(s,power,x,y){
    const p=powers[power];if(!p||s.over||s.rice<p.rice||s.cool[power]>0)return false;
    s.rice-=p.rice;s.cool[power]=p.wait;
    if(power==="raid"){
      const strong=70*(1+.22*(s.night-1));
      for(let n=0;n<5;n++)s.shells.push({x:x+2,y:y-6,tx:x+(n?Math.cos(n*1.57)*.8:0),ty:y+(n?Math.sin(n*1.57)*.8:0),t:-n*.12,time:.5,damage:strong*(n?.6:1),r:1.05,split:false,raid:true});
    }else{
      s.hp=Math.min(coreHp,s.hp+coreHp*.15);for(const b of s.b)if(b)b.hp=b.max;s.fx.push({k:"heal",x:CX,y:CY,t:0});
    }
    s.events.push(["power",power]);return true;
  }

  function nightfall(s){
    s.phase="night";s.timer=nightLength;
    const p=nightPlan(s.seed,s.night),list=[];
    for(const type of ["yopi","rice","chief"])for(let n=0;n<p[type];n++)list.push({type,gate:p.gates[n%p.gates.length],vigor:p.vigor,at:type==="chief"?9+n*3:(n+.5)*19/p[type]});
    s.spawns.push(...list);
    for(const f of s.inbox.splice(0))arrive(s,f,p.gates[0]);
    // Our own squad leaves at the same moment.
    const force={...s.squad,chief:evolved(s,"camp")?1:0,vigor:(1+.17*(s.night-1))*1.18**Math.max(0,s.night-4)*(1+.25*s.perks.camp[1])};
    s.squad={soldier:0,heavy:0,sled:0};
    const total=force.soldier+force.heavy+force.sled+force.chief;
    if(total){s.tally.sent+=total;s.events.push(["launch",force])}
    s.events.push(["night"]);
  }
  function dawn(s){
    s.phase="day";s.night++;s.timer=dayLength(s.night);s.ore+=20+8*s.night;
    const {linked}=network(s);for(const b of s.b)if(b&&linked[b.i])b.hp=Math.min(b.max,b.hp+b.max*.35);
    offer(s);s.events.push(["day"]);
  }
  // An enemy squad has reached us. Late ones wait for our next nightfall.
  function receive(s,force){
    if(s.phase==="night"&&s.timer>8)arrive(s,force,nightPlan(s.seed,s.night).gates[0]);else s.inbox.push(force);
  }
  function step(s){
    if(s.over)return;
    const dt=STEP;s.t+=dt;s.timer-=dt;
    s.ore+=(1.1+(evolved(s,"works")?4:0))*dt;s.rice+=.12*dt;s.coreFlash=Math.max(0,(s.coreFlash||0)-dt);
    for(const k in s.cool)s.cool[k]=Math.max(0,s.cool[k]-dt);
    if(s.timer<=0)s.phase==="day"?nightfall(s):dawn(s);
    for(const o of s.spawns)if((o.at-=dt)<=0)spawn(s,o.type,o.gate,o.vigor,!!o.sent);
    s.spawns=s.spawns.filter(o=>o.at>0);
    const {linked}=network(s);
    for(const b of s.b){
      if(!b||b.k==="rail"||b.k==="wall"){if(b?.flash>0)b.flash-=dt;continue}
      if(b.flash>0)b.flash-=dt;if(b.work>0)b.work-=dt;
      if(kinds[b.k].range){if(b.k!=="tesla"||linked[b.i])shoot(s,b,dt)}else produce(s,b,dt);
    }
    // The furnace itself keeps stragglers off.
    s.coreGun-=dt;
    if(s.coreGun<=0){
      const f=s.foes.filter(f=>!f.dead&&gap(f,CX,CY)<3.4).sort((a,b)=>gap(a,CX,CY)-gap(b,CX,CY))[0];
      if(f){s.coreGun=.55;wound(s,f,11*(1+.08*s.night));s.fx.push({k:"trace",x:CX,y:CY-.6,X:f.x,Y:f.y,t:0})}
    }
    for(const c of s.crates){
      c.t+=dt*3.4;
      if(c.t>=1){
        c.t-=1;c.n++;const here=c.path[c.n];
        if(!inCore(here)&&!conducts(s.b[here])){c.done=true;lose(s,c)}
        else if(c.n>=c.path.length-1||inCore(here)&&inCore(c.path[c.path.length-1])){c.done=true;drop(s,c)}
      }
    }
    s.crates=s.crates.filter(c=>!c.done);
    for(const q of s.shells){
      q.t+=dt;if(q.t<q.time)continue;
      q.done=true;burst(s,q.tx,q.ty,q.r,q.damage);s.events.push(["boom"]);
      if(q.split)for(let n=0;n<3;n++){const a=n*2.09+q.tx;s.shells.push({x:q.tx,y:q.ty,tx:q.tx+Math.cos(a)*1.1,ty:q.ty+Math.sin(a)*1.1,t:0,time:.28,damage:q.damage*.45,r:q.r*.8})}
    }
    s.shells=s.shells.filter(q=>!q.done);
    for(const f of s.foes)if(!f.dead){march(s,f,dt);if(f.biting>0)f.biting-=dt}
    s.foes=s.foes.filter(f=>!f.dead);
    for(const e of s.fx)e.t+=dt;s.fx=s.fx.filter(e=>e.t<(e.k==="trace"?.08:e.k==="bolt"?.16:.5));
  }

  // ---- What the other side is allowed to see -----------------------------
  function picture(s){
    const r=n=>Math.round(n*100)/100;
    return {n:s.night,p:s.phase==="night"?1:0,h:Math.ceil(s.hp),q:[s.squad.soldier,s.squad.heavy,s.squad.sled],
      b:s.b.flatMap(b=>b?[[b.i,order.indexOf(b.k),b.lv,Math.ceil(9*b.hp/b.max),r(b.aim||0),recruits.indexOf(b.unit)]]:[]),
      f:s.foes.slice(0,140).map(f=>[Object.keys(troops).indexOf(f.type),r(f.x),r(f.y),Math.ceil(9*f.hp/f.max),f.id%100000])};
  }
  // Data from another machine: accept only numbers in range, never names or markup.
  const num=(v,lo,hi)=>Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):lo;
  const whole=(v,lo,hi)=>Math.round(num(v,lo,hi));
  function mirror(seed,p,old){
    const s=old?.mirror&&old.seed===seed?old:Object.assign(create(seed),{mirror:true});
    if(!p||!Array.isArray(p.b)||!Array.isArray(p.f)||!Array.isArray(p.q))return s;
    const names=Object.keys(troops);
    s.night=whole(p.n,1,99);s.phase=p.p?"night":"day";s.hp=num(p.h,0,coreHp);s.squad={soldier:whole(p.q[0],0,999),heavy:whole(p.q[1],0,999),sled:whole(p.q[2],0,999)};
    s.b=Array(W*H).fill(null);
    for(const v of p.b.slice(0,W*H)){
      if(!Array.isArray(v))continue;
      const i=whole(v[0],0,W*H-1),k=order[whole(v[1],0,order.length-1)];put(s,k,i);
      Object.assign(s.b[i],{lv:whole(v[2],1,maxLevel),hp:whole(v[3],1,9),max:9,aim:num(v[4],-4,4),unit:recruits[whole(v[5],0,2)],ammo:20});
    }
    const before=new Map(s.foes.map(f=>[f.id,f]));
    s.foes=p.f.slice(0,140).filter(Array.isArray).map(v=>{
      const id=whole(v[4],0,1e5),x=num(v[1],-1,W),y=num(v[2],-1,H),o=before.get(id);
      return {id,type:names[whole(v[0],0,names.length-1)],x:o?o.x:x,y:o?o.y:y,X:x,Y:y,hp:whole(v[3],1,9),max:9,step:o?.step||0,slow:0,ice:0,hit:0};
    });
    s.rev++;return s;
  }
  function cleanForce(f){
    return {soldier:whole(f?.soldier,0,80),heavy:whole(f?.heavy,0,40),sled:whole(f?.sled,0,40),chief:whole(f?.chief,0,1),vigor:num(f?.vigor,1,12)};
  }
  return {W,H,STEP,CX,CY,GROUND,ORE,PADDY,ROCK,at,inCore,around,gates,kinds,order,troops,recruits,powers,perks,evolved,maxLevel,coreHp,ammoCap,
    create,plan,build,upgrade,upgradePrice,price,refund,sell,network,step,choose,use,receive,nightPlan,reach,count,picture,mirror,cleanForce,dice};
})();
