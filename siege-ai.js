"use strict";
// 工区対抗戦: the rival foreman. Plays by exactly the same rules and prices as the player.
const siegeAI=(()=>{
  const S=siege,{N,C,X,Y}=S;
  // pace: seconds between decisions. guard: how much defence it wants for the coming night.
  const levels={
    easy:{name:"新米の工区長",pace:4.2,slip:.35,guard:.8,army:.6,dig:1,power:false},
    normal:{name:"熟練の工区長",pace:2.6,slip:.15,guard:1,army:.9,dig:1,power:true},
    hard:{name:"鬼の工区長",pace:.7,slip:0,guard:1.5,army:.45,dig:1,power:true}
  };
  const opening=["mine","mine","quarry","shells","cannon","mine","lab","paddy","cannon","camp"];
  const paths=[
    ["dig","arms","cannon1","rope","arms2","camp1","cannon2","repair","electro","camp2","arms3","plan","lamp","tesla2","camp3","laser","cannon3","laser2","shield","rush","tesla3"],
    ["dig","electro","cannon1","rope","camp1","tesla2","cannon2","laser","camp2","plan","lamp","laser2","camp3","tesla3","repair","cannon3","shield","rush","arms","arms2"],
    ["cannon1","dig","camp1","cannon2","rope","arms","camp2","plan","camp3","cannon3","arms2","lamp","electro","arms3","tesla2","repair","rush","laser"]
  ];
  function create(level,seed,{path,solo=false}={}){
    const roll=S.dice(seed*7+3);
    return {...levels[level]||levels.normal,level,solo,path:paths[path??roll(paths.length)],wait:1.5,roll,n:0,goal:null};
  }
  // Where the next nights arrive, weighted towards tonight.
  function lanes(s){
    if(s.lanes?.n===s.night)return s.lanes.list;
    const list=[];for(let k=0;k<3;k++){const p=S.nightPlan(s,s.night+k);for(const g of p.gates)list.push([X(g),Y(g),1/(k+1)/p.gates.length]);if(!s.solo&&s.night+k>1){const l=S.landing(s,s.night+k);list.push([X(l),Y(l),.7/(k+1)])}}
    s.lanes={n:s.night,list};return list;
  }
  function threat(s,i,at=5){
    let v=0;for(const [gx,gy,w] of lanes(s)){const d=Math.hypot(gx-C,gy-C),x=C+(gx-C)*at/d,y=C+(gy-C)*at/d;v+=Math.max(0,5-Math.sqrt((X(i)-x)**2+(Y(i)-y)**2))*w}return v;
  }
  function site(s,k){
    const d=S.kinds[k],{hook,posts}=S.network(s);let best=-1,score=-1e9;
    for(let i=0;i<N*N;i++){
      if(hook[i]<0||s.b[i]||S.inCore(i)||s.map[i])continue;
      const x=X(i),y=Y(i),r=Math.hypot(x-C,y-C);if(x<2||y<2||x>N-3||y>N-3)continue;
      if(d.on&&S.vein(s,k,i)<0)continue;
      let v;
      if(S.towers.includes(k))v=threat(s,i)*2-Math.abs(r-(k==="laser"?3.4:4.6))-S.around[i].reduce((n,a)=>n+(s.b[a]?.k===k),0)*.8;
      else if(d.on)v=-r;
      else if(k==="lamp")v=threat(s,i,4)-Math.abs(r-4);
      else if(k==="shield")v=threat(s,i,3)-Math.abs(r-3);
      else v=-threat(s,i)*1.1-Math.abs(r-3.4);
      if(k!=="relay"&&!d.on&&posts.length<3&&r<2.3)v-=2;
      if(v>score){score=v;best=i}
    }
    return best;
  }
  // No deposit in reach: raise a pillar towards the nearest one.
  function extend(s,on){
    if(s.b.some(b=>b?.k==="relay"&&b.raise))return -1;
    const {hook,posts}=S.network(s);let goal=-1,far=1e9;
    for(let i=0;i<N*N;i++)if(s.map[i]===on&&hook[i]<0&&X(i)>1&&Y(i)>1&&X(i)<N-2&&Y(i)<N-2){const d=Math.min(...posts.map(p=>S.gap(p,i)))+S.gap(S.coreAt,i)*.3;if(d<far){far=d;goal=i}}
    if(goal<0)return -1;
    let best=-1,score=1e9;
    for(let i=0;i<N*N;i++)if(hook[i]>=0&&!s.b[i]&&!s.map[i]&&!S.inCore(i)&&X(i)>1&&Y(i)>1&&X(i)<N-2&&Y(i)<N-2){const d=S.gap(i,goal);if(d<score){score=d;best=i}}
    return score<Math.min(...posts.map(p=>S.gap(p,goal)))-.5?best:-1;
  }
  const worth={cannon:26,gun:34,tesla:52,laser:62};
  function strength(s){return s.b.reduce((v,b)=>v+(b&&worth[b.k]?worth[b.k]*(1+.6*(b.lv-1)):0),0)}
  function need(s,ai){
    const p=S.nightPlan(s);let hp=0;for(const k in p.list)hp+=p.list[k]*S.troops[k==="small"?"yopi":k].hp*(k==="chief"?.7:1)*p.vigor;
    if(!s.solo)hp*=1.5;
    return hp/17*ai.guard;
  }
  function wish(s,ai){
    const have=Object.fromEntries(S.order.map(k=>[k,S.count(s,k)])),want={};
    const get=k=>{if(!S.open(s,k))return null;const i=site(s,k);if(i>=0)return {k};const on=S.kinds[k].on,j=on?extend(s,on):-1;return j>=0?{k:"relay",i:j}:null};
    for(const k of opening){want[k]=(want[k]||0)+1;if(have[k]<want[k]){const g=get(k);if(g)return g}}
    // Supplies keep pace with what they feed.
    const lv=k=>s.b.reduce((n,b)=>n+(b?.k===k?1+.5*(b.lv-1):0),0),feed=(k,n)=>{if(lv(k)>=n)return null;const low=s.b.find(b=>b?.k===k&&!b.raise&&b.lv<3);if(have[k]&&low&&ai.roll(2))return {up:low.i};return get(k)||(low?{up:low.i}:null)};
    let g=feed("shells",have.cannon/7)||feed("quarry",have.cannon/6+have.gun/9);if(g)return g;
    if(have.gun&&(g=feed("rounds",have.gun/5)||feed("coal",have.gun/8+have.power*.8)))return g;
    if(S.open(s,"power")&&(g=feed("power",.8+(have.tesla*2.6+have.laser*4)/9)||feed("coal",have.gun/8+lv("power")*.8)))return g;
    const strong=strength(s),must=need(s,ai);
    if(strong<must){
      const list=S.towers.filter(k=>S.open(s,k)&&(k!=="tesla"&&k!=="laser"||have.power)),n=S.towers.reduce((v,k)=>v+have[k],0);
      // A new tower or a stronger one, whichever gives more for the price.
      let best=null,v=0;
      for(const k of list){const c=worth[k]/S.price(s,k)*(n<6?1.5:n<14?1:.55)*(.8+.4*ai.roll());if(c>v&&site(s,k)>=0){v=c;best={k}}}
      for(const b of s.b)if(b&&worth[b.k]&&!b.raise&&b.lv<S.maxLevel){const c=worth[b.k]*.6/S.upgradePrice(s,b)*(.9+threat(s,b.i)*.12);if(c>v){v=c;best={up:b.i}}}
      if(best)return best;
    }
    if(s.night>=5&&S.open(s,"lamp")&&have.lamp<2&&(g=get("lamp")))return g;
    if(s.night>=8&&S.open(s,"shield")&&have.shield<2&&(g=get("shield")))return g;
    const list=[],ups=k=>s.b.filter(b=>b?.k===k&&!b.raise&&b.lv<S.maxLevel).sort((a,b)=>a.lv-b.lv)[0];
    const add=(g,w)=>{if(g)list.push({...g,w})},up=(k,w)=>{const b=ups(k);if(b)list.push({up:b.i,w:w*60/S.upgradePrice(s,b)})};
    if(have.mine<16)add(get("mine"),3*ai.dig);up("mine",4*ai.dig);up("lab",1.6);up("paddy",.5);
    if(have.paddy<3)add(get("paddy"),.6);
    if(!s.solo){if(have.camp<3)add(get("camp"),.8*ai.army);up("camp",1.6*ai.army)}
    up("cannon",.8);up("gun",.8);up("tesla",1);up("laser",1.2);
    if(!list.length)return null;
    let v=ai.roll()*list.reduce((n,o)=>n+o.w,0),n=0;while(n<list.length-1&&(v-=list[n].w)>0)n++;return list[n];
  }
  function muster(s,ai,rival){
    if(!rival)return;const n=k=>S.count(rival,k);
    const v={small:3-n("cannon")*.12-n("tesla")*.4,claw:2.2+n("cannon")*.1+n("wall")*.05-n("tesla")*.4,rice:2+n("gun")*.5-n("laser")*.9,poison:2.4+n("laser")*.4+n("tesla")*.3,water:2.6+n("wall")*.1+n("tesla")*.3};
    const can=S.party.filter(k=>!S.recruits[k].need||S.has(s,S.recruits[k].need)).sort((a,b)=>v[b]-v[a]);let k=0;
    for(const b of s.b)if(b?.k==="camp"){b.unit=ai.level==="easy"||s.night<3?"small":can[k++%Math.min(3,can.length)];b.halt=s.ore<60&&s.phase==="night"}
  }
  function think(s,ai,rival,dt){
    if(s.over)return;ai.wait-=dt;if(ai.wait>0)return;
    ai.wait=ai.pace*(.7+.6*ai.roll());ai.n++;if(ai.roll()<ai.slip)return;
    const id=ai.path.find(id=>S.ready(s,id));if(id&&s.rp>=S.study[id].cost)S.learn(s,id);
    if(ai.n%6===0)muster(s,ai,rival);
    if(ai.power){
      if(s.hp<S.coreHp*.55&&s.rice>=S.powers.feast.rice)S.use(s,"feast");
      if(s.rice>=S.powers.raid.rice+(s.hp<S.coreHp*.7?S.powers.feast.rice:0)&&!s.cool.raid){
        let best,score=ai.level==="hard"?5:7;
        for(const o of s.foes)if(Math.hypot(o.x-C,o.y-C)<9){const n=s.foes.reduce((v,q)=>v+(Math.hypot(q.x-o.x,q.y-o.y)<1.4)*(q.max>400?2:1),0);if(n>score){score=n;best=o}}
        if(best)S.use(s,"raid",best.x,best.y);
      }
    }
    // Several cheap things at once when rich, as a person would with "upgrade all".
    for(let n=0;n<(ai.level==="easy"?1:4);n++){
      ai.goal??=wish(s,ai);const g=ai.goal;if(!g)return;
      if(g.up!=null){const b=s.b[g.up];if(!b||b.lv>=S.maxLevel){ai.goal=null;continue}if(!S.upgrade(s,g.up)){if(b.raise||(g.age=(g.age||0)+ai.pace)>30)ai.goal=null;return}}
      else{const i=g.i??site(s,g.k);if(i<0){ai.goal=null;return}const p=S.plan(s,g.k,i);if(!p.ok){if(!p.cost||(g.age=(g.age||0)+ai.pace)>40)ai.goal=null;return}S.build(s,g.k,i)}
      ai.goal=null;
    }
  }
  return {levels,create,think};
})();
