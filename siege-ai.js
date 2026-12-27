"use strict";
// 工区対抗戦: the rival foreman. Plays by exactly the same rules and prices as the player.
const siegeAI=(()=>{
  const E=siegeEvo,S=siege,{N,C,X,Y}=S,free=(s,i)=>!s.b[i]&&(!s.map[i]||s.map[i]===S.RAIL)&&!s.g.inCore(i)&&!s.g.rim(i);
  // Ties go to the plot away from the river, whichever bank the yard is on.
  const orders={},scan=s=>orders[s.g.h+!!s.flip]||=Array.from({length:s.g.cells},(_,i)=>s.flip?S.mirrored(i):i);
  // pace: seconds between decisions. guard: how much defence it wants for the coming night.
  const levels={
    easy:{name:"新米の工区長",pace:4.2,slip:.35,guard:.8,army:.6,dig:1,power:false},
    normal:{name:"熟練の工区長",pace:2.6,slip:.15,guard:1,army:.9,dig:1,power:true},
    hard:{name:"鬼の工区長",pace:.7,slip:0,guard:2,army:.9,dig:1,purse:40,grow:.8,power:true}
  };
  const opening=["mine","mine","quarry","shells","cannon","mine","lab","paddy","cannon","camp"];
  // A study named twice is taken to its second step at that point, and so on.
  const paths=[
    ["dig","arms","cannon1","camp1","signal","arms2","powder","dig","cannon2","school","sift","repair","optics","electro","camp2","ranks","boss1","body","rope","load","arms3","powder","lamp","wall2","tesla2","camp3","laser","hull","drill","ranks","boss2","cannon3","powder","laser2","slug","sift","optics","dig","shield","load","cannon4","body","rush","soul","tesla3","powder","boss3","depot","ranks","drill","hull","laser3","load","body","wall2","powder","cannon4","sift","cheap","boss4","boss5","coregun"],
    ["dig","electro","cannon1","camp1","signal","tesla2","cannon2","powder","laser","school","dig","sift","camp2","ranks","boss1","body","optics","load","lamp","laser2","rope","camp3","powder","tesla3","repair","hull","drill","ranks","boss2","cannon3","shield","rush","optics","dig","arms","powder","wall2","arms2","shield2","body","load","slug","sift","soul","laser3","powder","boss3","boss4","depot","ranks","drill","hull","grid","powder","cannon4","load","body","cheap","coregun"],
    ["cannon1","dig","camp1","cannon2","signal","powder","arms","school","sift","camp2","ranks","boss1","body","dig","optics","load","camp3","cannon3","arms2","powder","lamp","electro","rope","arms3","tesla2","repair","rush","laser","powder","hull","drill","ranks","boss2","optics","dig","wall2","slug","cannon4","body","load","powder","sift","soul","powder","boss3","boss4","depot","ranks","drill","load","cannon4","body","cheap","coregun"]
  ];
  function create(level,seed,{path,solo=false}={}){
    const roll=S.dice(seed*7+3);
    return {...levels[level]||levels.normal,level,solo,path:paths[path??roll(paths.length)],wait:1.5,roll,bent:roll(2),n:0,goal:null};
  }
  // Where the next nights arrive, weighted towards tonight.
  function lanes(s){
    if(s.lanes?.n===s.night)return s.lanes.list;
    const list=[],duel=s.solo?0:s.spans.length;
    for(let k=0;k<3;k++){const p=S.nightPlan(s,s.night+k);for(const g of p.gates)list.push([X(g),Y(g),1/(k+1)/p.gates.length])}
    // Whoever crosses a bridge heads straight for the headquarters; the nearest bridges are used most.
    for(const g of S.landings(s))if(duel)list.push([X(g),Y(g),1.5/duel*(Math.abs(Y(g)-s.g.cy)<8?1.3:.6)]);
    s.lanes={n:s.night,list};return list;
  }
  function threat(s,i,at=3.6){
    if(s.heed?.until>s.t)return weigh(s,i,at);
    // Asked for every plot, many times over, and the same until the night changes.
    const list=lanes(s),of=list.known||=new Map();let known=of.get(at);if(!known)of.set(at,known=new Float64Array(s.g.cells).fill(-1));
    return known[i]<0?known[i]=weigh(s,i,at):known[i];
  }
  function weigh(s,i,at){
    let v=0;
    // The place its partner asked it to hold.
    if(s.heed?.until>s.t)v+=Math.max(0,4-Math.hypot(X(i)-s.heed.x,Y(i)-s.heed.y))*1.2;
    for(const [gx,gy,w] of lanes(s)){const cy=s.g.cy,d=Math.hypot(gx-C,gy-cy),x=C+(gx-C)*at/d,y=cy+(gy-cy)*at/d;v+=Math.max(0,4-Math.sqrt((X(i)-x)**2+(Y(i)-y)**2))*w}return v;
  }
  function site(s,k){
    const d=S.kinds[k],{hook,posts}=S.network(s);let best=-1,score=-1e9;
    for(const i of scan(s)){
      if(hook[i]<0||!free(s,i))continue;
      const x=X(i),y=Y(i),r=Math.hypot(x-C,y-s.g.cy);
      // The plots against a deposit are for diggers.
      if(d.on?S.vein(s,k,i)<0:s.map[i]===S.RAIL)continue;
      let v;
      if(S.towers.includes(k))v=threat(s,i)*2-Math.abs(r-(k==="laser"?2.8:3.5))-s.g.around[i].reduce((n,a)=>n+(s.b[a]?.k===k),0)*.8;
      else if(d.on)v=-r;
      else if(k==="lamp")v=threat(s,i,3)-Math.abs(r-3);
      else if(k==="shield")v=threat(s,i,2.5)-Math.abs(r-2.5);
      // Among the guns that eat, on the side away from the enemy.
      else if(k==="magazine")v=s.b.reduce((n,b)=>n+(b&&S.kinds[b.k].ammo&&S.covers(i,b.i,S.kinds.magazine.range)&&!s.b.some(m=>m?.k===k&&S.covers(m.i,b.i,S.reach(s,m)))?1:0),0)-threat(s,i)*.25;
      else v=-threat(s,i)*1.1-Math.abs(r-3);
      if(k!=="relay"&&!d.on&&posts.length<3&&r<2.1)v-=2;
      if(v>score){score=v;best=i}
    }
    return best;
  }
  // No deposit in reach: raise a pillar towards the nearest one.
  function extend(s,on){
    if(s.b.some(b=>b?.k==="relay"&&b.raise))return -1;
    const {hook,posts}=S.network(s);let goal=-1,far=1e9;
    for(const i of scan(s))if(s.map[i]===on&&hook[i]<0&&!s.g.rim(i)){const d=Math.min(...posts.map(p=>S.gap(p,i)))+S.gap(s.g.core,i)*.3;if(d<far){far=d;goal=i}}
    if(goal<0)return -1;
    let best=-1,score=1e9;
    for(const i of scan(s))if(hook[i]>=0&&s.map[i]!==S.RAIL&&free(s,i)){const d=S.gap(i,goal);if(d<score){score=d;best=i}}
    return score<Math.min(...posts.map(p=>S.gap(p,goal)))-.5?best:-1;
  }
  const worth={cannon:26,gun:34,tesla:52,laser:62};
  function strength(s){return s.b.reduce((v,b)=>v+(b&&worth[b.k]?worth[b.k]*(1+.6*(b.lv-1))*E.worth(b):0),0)}
  // The road a tower takes: a foreman mixes them, but always decides the same for the same plot.
  const road=(b,ai)=>E.at(b,"base")<E.trees[b.k].base.length?"base":E.at(b,"b")||!E.at(b,"a")&&(b.i*7+ai.path.length+ai.bent)%2?"b":"a";
  function need(s,ai){
    const p=S.nightPlan(s);let hp=0;
    // A seventh of the night: what comes in one minute of it.
    for(const w of p.waves)for(const k in w.list)hp+=w.list[k]*S.troops[k].hp*(k==="chief"?.7:1)*w.vigor/S.ages;
    if(!s.solo)hp=hp*.7+(s.rivals||[]).reduce((v,r)=>v+r.b.reduce((n,b)=>n+(b?.k==="camp"?420*S.brood(b.lv)*S.heat(r):0),0)+Math.min(40,r.stock.length)*35*S.heat(r),0)+300*S.heat(s)+(s.rivals||[]).reduce((v,r)=>v+(r.boss?S.troops[r.boss.type].hp*.6:S.altar(r)?500:0)*S.heat(r),0);
    return hp/17*ai.guard*(s.heed?.until>s.t?1.35:1);
  }
  function wish(s,ai){
    const have=Object.fromEntries(S.order.map(k=>[k,S.count(s,k)])),want={};
    const get=k=>{if(!S.open(s,k))return null;const i=site(s,k);if(i>=0)return {k};const on=S.kinds[k].on,j=on?extend(s,on):-1;return j>=0?{k:"relay",i:j}:null};
    for(const k of opening){if(s.solo&&k==="camp")continue;want[k]=(want[k]||0)+1;if(have[k]<want[k]){const g=get(k);if(g)return g}}
    // Supplies keep pace with what they feed.
    const lv=k=>s.b.reduce((n,b)=>n+(b?.k===k?1+.5*(b.lv-1):0),0),feed=(k,n)=>{if(lv(k)>=n)return null;const low=s.b.find(b=>b?.k===k&&!b.raise&&b.lv<3);if(have[k]&&low&&ai.roll(2))return {up:low.i};return get(k)||(low?{up:low.i}:null)};
    let g=feed("shells",have.cannon/7)||feed("quarry",have.cannon/6+have.gun/9);if(g)return g;
    if(have.gun&&(g=feed("rounds",have.gun/5)||feed("coal",have.gun/8+have.power*.8)))return g;
    if(S.open(s,"power")&&(g=feed("power",.8+(have.tesla*2.6+have.laser*4)/9)||feed("coal",have.gun/8+lv("power")*.8)))return g;
    const strong=strength(s),must=need(s,ai);
    // The best foreman grows first: more and better diggers while the line still holds.
    if(ai.grow&&strong>must*.55){
      const low=s.b.filter(b=>b?.k==="mine"&&!b.raise&&b.lv<Math.min(8,1+s.age*ai.grow)).sort((a,b)=>a.lv-b.lv)[0];
      if(have.mine<Math.min(16,4+s.age*1.5)&&(g=get("mine")))return g;
      if(low)return {up:low.i};
    }
    if(strong<must){
      const list=S.towers.filter(k=>S.open(s,k)&&(k!=="tesla"&&k!=="laser"||have.power)),n=S.towers.reduce((v,k)=>v+have[k],0);
      // A new tower or a stronger one, whichever gives more for the price.
      let best=null,v=0;
      for(const k of list){const c=worth[k]/S.price(s,k)*(n<6?1.5:n<14?1:.55)*(.8+.4*ai.roll());if(c>v&&site(s,k)>=0){v=c;best={k}}}
      for(const b of s.b)if(b&&worth[b.k]&&!b.raise&&b.lv<S.maxLevel){const c=worth[b.k]*.6/S.upgradePrice(s,b)*(.9+threat(s,b.i)*.12);if(c>v){v=c;best={up:b.i}}}
      if(ai.level!=="easy")for(const b of s.b)if(b&&worth[b.k]&&!b.raise&&b.lv>2){const r=road(b,ai),{step,shut}=E.next(b,r);if(step&&!shut){const c=worth[b.k]*(1+.6*(b.lv-1))*E.worth(b)*step.gain*(r==="base"?1.7:1)/S.evolvePrice(s,b,r)*(.9+threat(s,b.i)*.12);if(c>v){v=c;best={up:b.i,road:r}}}}
      if(best)return best;
    }
    if(s.age>=3&&ai.level!=="easy"&&have.magazine<Math.min(3,Math.floor((have.cannon+have.gun)/5))&&(g=get("magazine")))return g;
    if(s.age>=5&&S.open(s,"lamp")&&have.lamp<2&&(g=get("lamp")))return g;
    if(s.age>=8&&S.open(s,"shield")&&have.shield<2&&(g=get("shield")))return g;
    const list=[],ups=k=>s.b.filter(b=>b?.k===k&&!b.raise&&b.lv<S.maxLevel).sort((a,b)=>a.lv-b.lv)[0];
    const add=(g,w)=>{if(g)list.push({...g,w})},up=(k,w)=>{const b=ups(k);if(b)list.push({up:b.i,w:w*60/S.upgradePrice(s,b)})};
    if(have.mine<16)add(get("mine"),3*ai.dig);up("mine",4*ai.dig);up("lab",1.6);if(s.lv<S.maxLevel)list.push({up:s.g.core,w:1.8*60/S.upgradePrice(s,S.centre(s))});up("paddy",.5);
    if(have.paddy<3)add(get("paddy"),.6);
    if(!s.solo){if(have.camp<(s.tall?6:4))add(get("camp"),1.4*ai.army);up("camp",3*ai.army);if(!have.altar)add(get("altar"),4);else up("altar",1.4*ai.army)}
    up("cannon",.8);up("gun",.8);up("tesla",1);up("laser",1.2);
    if(ai.level!=="easy"){
      const b=s.b.filter(b=>b&&worth[b.k]&&!b.raise&&b.lv>2&&!E.next(b,road(b,ai)).shut&&E.next(b,road(b,ai)).step).sort((a,b)=>b.lv+threat(s,b.i)*.3-a.lv-threat(s,a.i)*.3)[0];
      if(b){const r=road(b,ai);list.push({up:b.i,road:r,w:(r==="base"?2:4)*60/S.evolvePrice(s,b,r)*E.next(b,r).step.gain*3})}
    }
    // A pillar among many diggers or works is worth a foreman of its own.
    if(ai.level!=="easy")for(const b of s.b)if(b?.k==="relay"&&!b.raise){
      const near=S.covered(s,b),dig=near.filter(c=>S.kinds[c.k].on).reduce((v,c)=>v+1+.5*(c.lv-1),0),work=near.filter(c=>!S.kinds[c.k].on).reduce((v,c)=>v+1+.5*(c.lv-1),0);
      for(const [r,n] of [["a",dig],["b",work*.7]]){const {step}=E.next(b,r);if(step&&n>5)list.push({up:b.i,road:r,w:n*24/S.evolvePrice(s,b,r)})}
    }
    if(!list.length)return null;
    let v=ai.roll()*list.reduce((n,o)=>n+o.w,0),n=0;while(n<list.length-1&&(v-=list[n].w)>0)n++;return list[n];
  }
  // How well a yard is guarded where bridge n lands: the worth of its towers there.
  const guard=(rival,r)=>rival.b.reduce((v,b)=>v+(b&&worth[b.k]&&!b.raise?worth[b.k]*(1+.6*(b.lv-1))*Math.max(0,1-Math.abs(Y(b.i)-(r+rival.g.cy)/2)/6.5):0),0);
  // Orders for the furnaces: whatever the rival's towers handle worst.
  function muster(s,ai,rival){
    if(!rival)return;const n=k=>S.count(rival,k);
    const v={yopi:2.8-n("cannon")*.12-n("tesla")*.4,fuse:2.7-n("cannon")*.06-n("tesla")*.3+n("wall")*.05,izumi:2.3+n("gun")*.08-n("laser")*.1,claw:2.2+n("cannon")*.1+n("wall")*.05-n("tesla")*.4,rice:2+n("gun")*.5-n("laser")*.9,poison:2.4+n("laser")*.4+n("tesla")*.3,water:2.6+n("wall")*.1+n("tesla")*.3};
    const can=ai.level==="easy"||s.age<3?S.small:Object.keys(v).filter(k=>S.canCall(s,k)).sort((a,b)=>v[b]-v[a]).slice(0,4);
    // Gems go to the towers first while the first day lasts, and whenever they are short.
    if(s.ore<60&&s.phase==="night"||S.prep(s)&&s.timer>35)return;
    // The second furnace (and the fifth) keeps the yard, all the others fill the squads.
    // At home a wall of onigiri with a crowd behind it.
    const keep=["rice","yopi","fuse",...(S.canCall(s,"poison")?["poison"]:[])];
    s.assault.start="hand";s.post=ai.level==="hard"?"core":"bridge";S.camps(s).forEach((b,n)=>{
      const home=(n===1||n===4)&&!(ai.level==="easy"&&s.age<3);S.assign(s,b.i,home?"guard":"attack");if(home&&[...b.queue,...b.calls.map(c=>c.u)].some(u=>!keep.includes(u)))S.cancel(s,b.i);
      while(b.queue.length<2&&S.enlist(s,b.i,home?keep[ai.watch=((ai.watch||0)+1)%keep.length]:can[ai.turn=((ai.turn||0)+1)%can.length]));
    });
  }
  // Saves up a squad, then picks the bridge, the order of march and the cry.
  function strike(s,ai,rival){
    const have=S.stocked(s),chief=S.stocked(s,"chief");if(!rival||S.prep(s)||!have&&!chief){ai.since=s.t;return}
    // Its partner asked it to wait.
    if(s.halt>s.t)return;
    const hard=ai.level==="hard",easy=ai.level==="easy",want=Math.min(S.room(s)*.9,(hard?12:easy?4:8)+s.age*(easy?.5:1.4));
    if(have<want&&s.t-(ai.since??=s.t)<(hard?55:45))return;
    // The night keeps the rival's towers busy: worth a short wait.
    if(hard&&s.phase==="day"&&s.timer<14&&have<S.room(s))return;
    ai.since=s.t;if(easy){S.launch(s,{form:"fast"});return}
    const list=s.spans.map((r,n)=>[guard(rival,r)+Math.abs(r-s.g.cy)*5.7+ai.roll()*(hard?20:120),n]).sort((a,b)=>a[0]-b[0]);
    const n=k=>S.count(rival,k),two=have>=18&&ai.roll()<(hard?.4:.25),blast=n("cannon")>n("gun")+n("tesla")+n("laser");
    const form=blast&&ai.roll()<.5?"wave":ai.roll()<.2?"fast":"line",cries=["guard","smoke","charge"];
    const cry=cries[ai.roll()<.5?0:1+ai.roll(2)],rich=s.rice>=S.cryPrice(cry,have+chief)+(ai.power?S.powers.feast.rice*.6:0);
    S.launch(s,{gates:list.slice(0,two?2:1).map(v=>v[1]),form,cry:rich&&s.age>(hard?1:3)?cry:"none"});
  }
  // How well each boss suits the rival's yard, 1 for an ordinary choice.
  function suits(s,rival){
    const n=k=>S.count(rival,k),flats=n("wall")+n("spikes"),guns=n("cannon")+n("gun"),volts=n("tesla")+n("laser")*1.3+n("shield"),army=s.stock.length+(rival.foes?.length||0);
    return {dragon:.9+Math.min(.5,(guns+volts)*.02),myth:.6+Math.min(.9,flats*.02)+Math.min(.7,(rival.men?.length||0)*.05),tank:.6+Math.min(.8,guns*.05),master:.7+Math.min(1.1,army*.05),
      intelli:.6+Math.min(1.6,volts*.16),rocks:.8+Math.min(.6,army*.03),fusion:1.5,naito:rival.hp<rival.max*.6||s.night>8?1.8:1.4};
  }
  // A boss that suits the rival, over the bridge that is held the thinnest. It saves up a little for one it cannot pay yet.
  function loose(s,ai,rival){
    if(!rival||s.boss||s.bossWait>0||S.prep(s)||s.halt>s.t||!S.altar(s)||s.hp<s.max*.35)return;
    const can=S.lair.filter(k=>S.canBoss(s,k)),now=can.filter(k=>!S.bossBar(s,k));if(!now.length){ai.vow=null;return}
    const fit=suits(s,rival),luck=ai.level==="easy"?1.5:.35;ai.vow??={t:s.t,pick:can.map(k=>[fit[k]+ai.roll()*luck,k]).sort((a,b)=>b[0]-a[0])[0][1]};
    let pick=ai.vow.pick;if(!now.includes(pick)){if(s.t-ai.vow.t<(ai.level==="hard"?20:35))return;pick=now.sort((a,b)=>fit[b]-fit[a])[0]}
    ai.vow=null;
    const way=s.spans.map((r,n)=>[guard(rival,r)+Math.abs(r-s.g.cy)*5.7+ai.roll()*90,n]).sort((a,b)=>a[0]-b[0])[0][1];S.callBoss(s,pick,ai.level==="easy"?-1:way);
  }
  function think(s,ai,rival,dt){
    if(s.over)return;ai.wait-=dt;if(ai.wait>0)return;
    ai.wait=ai.pace*(.7+.6*ai.roll());ai.n++;if(ai.roll()<ai.slip)return;
    const seen={},id=ai.path.find(id=>!(s.solo&&S.study[id].row==="召喚")&&(seen[id]=(seen[id]||0)+1)>S.rank(s,id)&&S.ready(s,id));if(id&&s.rp>=S.fee(s,id))S.learn(s,id);
    if(ai.n%(ai.level==="hard"?6:3)===0)muster(s,ai,rival);
    if(!s.solo){strike(s,ai,rival);loose(s,ai,rival)}
    if(ai.power){
      if(s.hp<s.max*.55&&s.rice>=S.powers.feast.rice)S.use(s,"feast");
      if(s.rice>=S.powers.raid.rice+(s.hp<s.max*.7?S.powers.feast.rice:0)&&!s.cool.raid){
        let best,score=ai.level==="hard"?5:7;
        for(const o of s.foes)if(Math.hypot(o.x-C,o.y-s.g.cy)<6.5){const n=s.foes.reduce((v,q)=>v+(Math.hypot(q.x-o.x,q.y-o.y)<1.4)*(q.max>400?2:1),0);if(n>score){score=n;best=o}}
        if(best)S.use(s,"raid",best.x,best.y);
      }
    }
    // Several cheap things at once when rich, as a person would with "upgrade all".
    // The furnaces eat gems too: a good foreman leaves them something to burn.
    if(ai.purse&&!s.solo&&s.ore<ai.purse*S.count(s,"camp")&&strength(s)>need(s,ai)*.8)return;
    for(let n=0;n<(ai.level==="easy"?1:4);n++){
      ai.goal??=wish(s,ai);const g=ai.goal;if(!g)return;
      if(g.up!=null){const b=g.up===s.g.core?S.centre(s):s.b[g.up];if(!b||!g.road&&b.lv>=S.maxLevel){ai.goal=null;continue}if(!(g.road?S.evolve(s,g.up,g.road):S.upgrade(s,g.up))){if(b.raise||(g.age=(g.age||0)+ai.pace)>30)ai.goal=null;return}}
      else{const i=g.i??site(s,g.k);if(i<0){ai.goal=null;return}const p=S.plan(s,g.k,i);if(!p.ok){if(!p.cost||(g.age=(g.age||0)+ai.pace)>40)ai.goal=null;return}S.build(s,g.k,i)}
      ai.goal=null;
    }
  }
  return {levels,create,think,guard};
})();
