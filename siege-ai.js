"use strict";
// 工区対抗戦: the rival foreman. Plays by exactly the same rules and prices as the player.
const siegeAI=(()=>{
  const S=siege,{W,H,CX,CY}=S;
  // pace: seconds between decisions. slip: how often a decision is simply missed.
  const levels={
    easy:{name:"新米の工区長",pace:3.6,slip:.42,late:1.4,power:false},
    normal:{name:"熟練の工区長",pace:1.4,slip:.08,late:1,power:true},
    hard:{name:"鬼の工区長",pace:.6,slip:0,late:.92,power:true}
  };
  // What to have, in order. Afterwards the style decides what to grow.
  const openings={
    easy:["mine","gun","ammo","gun","paddy","mine","mortar","camp","gun","mine","tesla"],
    normal:["mine","gun","ammo","mine","paddy","gun","camp","mine","mortar","gun","paddy","mine","tesla","mortar"],
    hard:["mine","mine","gun","ammo","mine","paddy","gun","mine","camp","mortar","mine","gun","paddy","tesla","mortar","camp"]
  };
  const styles={
    storm:{camp:3.6,gun:1.6,mortar:1.6,tesla:1.4,paddy:2,mine:2.4,upgrade:3.6},
    shell:{camp:2.2,gun:1.6,mortar:2.4,tesla:1.6,paddy:1.3,mine:1.6,upgrade:3.6},
    works:{camp:2.6,gun:1.8,mortar:1.6,tesla:1.4,paddy:1.6,mine:2.6,upgrade:3.6}
  };
  function create(level,seed,style){
    const names=level==="hard"?["works","storm"]:Object.keys(styles),roll=S.dice(seed*7+3);
    return {...levels[level]||levels.normal,level,opening:openings[level]||openings.normal,style:styles[style||names[roll(names.length)]],styleName:style,wait:1.5,roll,n:0,goal:null};
  }
  const xy=i=>[i%W,Math.floor(i/W)];
  // The lanes the next nights will use matter most.
  function threat(s,i){
    const [x,y]=xy(i);let v=0;
    for(let k=0;k<3;k++){
      const p=S.nightPlan(s.seed,s.night+k);
      for(const g of p.gates){
        const [gx,gy]=xy(S.gates[g]),px=CX+Math.sign(gx-CX)*3,py=CY+Math.sign(gy-CY)*3;
        v+=Math.max(0,4.5-Math.hypot(x-px,y-py))/(k+1)/p.gates.length;
      }
    }
    return v;
  }
  function site(s,k){
    let best=null,score=-1e9;
    for(let i=0;i<W*H;i++){
      const [x,y]=xy(i),d=Math.max(Math.abs(x-CX),Math.abs(y-CY));
      if(s.map[i]===S.ROCK||s.b[i]&&s.b[i].k!=="rail"||S.inCore(i))continue;
      const on=S.kinds[k].on;
      if(on?s.map[i]!==on:s.map[i])continue; // keep deposits free
      if(!on&&d>4)continue;
      const saved=s.ore;s.ore=1e6;const p=S.plan(s,k,i);s.ore=saved;
      if(!p.ok)continue;
      let v=-p.path.length*1.1;
      if(k==="gun"||k==="tesla")v+=threat(s,i)*2.2-Math.abs(d-3)*.8;
      else if(k==="mortar")v+=threat(s,i)*1.1-Math.abs(d-2)*.9;
      else if(on)v-=d*.8;
      else v-=threat(s,i)*1.2+Math.abs(d-2)*.4;
      if(["gun","mortar","tesla"].includes(k))v-=S.around[i].reduce((n,a)=>n+(s.b[a]?.k===k),0)*1.2;
      if(v>score){score=v;best={i,cost:p.cost}}
    }
    return best;
  }
  function wish(s,ai){
    const have=Object.fromEntries(S.order.map(k=>[k,S.count(s,k)])),need={};
    for(const k of ai.opening){need[k]=(need[k]||0)+1;if(have[k]<need[k]&&site(s,k))return {k}}
    // Ammunition must keep up with the guns.
    if((have.gun+have.mortar*1.3)/5>have.ammo)return {k:"ammo"};
    const list=[];
    for(const [k,w] of Object.entries(ai.style)){
      if(k==="upgrade")continue;
      const cap={camp:3,paddy:4,mine:7,gun:8,mortar:6,tesla:4}[k];
      if(have[k]<cap&&site(s,k))list.push({k,w:w/(1+have[k]*.45)});
    }
    const grow=s.b.filter(b=>b&&!["rail","wall"].includes(b.k)&&b.lv<S.maxLevel);
    if(grow.length){
      grow.sort((a,b)=>a.lv-b.lv||(ai.style[b.k]||1)-(ai.style[a.k]||1)||threat(s,b.i)-threat(s,a.i));
      list.push({up:grow[ai.roll(Math.min(3,grow.length))].i,w:ai.style.upgrade/2});
    }
    if(!list.length)return null;
    let v=ai.roll()*list.reduce((n,o)=>n+o.w,0),n=0;while(n<list.length-1&&(v-=list[n].w)>0)n++;
    return list[n];
  }
  function muster(s,ai,rival){
    // Send what the rival's towers handle worst.
    const guns=S.count(rival,"gun"),mortars=S.count(rival,"mortar"),teslas=S.count(rival,"tesla");
    const v={soldier:3+mortars*.4-guns*.25-teslas*.5,heavy:2+guns*.55-mortars*.8,sled:2+mortars*.35-teslas*.8};
    const best=[...S.recruits].sort((a,b)=>v[b]-v[a]);
    let n=0;for(const b of s.b)if(b?.k==="camp")b.unit=ai.level==="easy"?"soldier":best[n++%2];
  }
  function think(s,ai,rival,dt){
    if(s.over)return;
    ai.wait-=dt;if(ai.wait>0)return;
    ai.wait=ai.pace*(.7+.6*ai.roll());ai.n++;
    if(ai.roll()<ai.slip)return;
    if(s.offer){
      const v=s.offer.map(o=>{const p=s.perks[o.id];return (p[0]+p[1])*2+(o.id==="works"?1.5:S.count(s,o.id==="camp"?"camp":o.id)*.7)+(p[1-o.half]>=2?1:0)});
      S.choose(s,ai.level==="easy"?ai.roll(s.offer.length):v.indexOf(Math.max(...v)));
    }
    if(ai.n%6===0)muster(s,ai,rival);
    if(ai.power){
      if(s.hp<S.coreHp*.55&&s.rice>=S.powers.feast.rice)S.use(s,"feast");
      if(s.rice>=S.powers.raid.rice+(s.hp<S.coreHp*.7?S.powers.feast.rice:0)&&!s.cool.raid){
        let best,score=ai.level==="hard"?4:6;
        for(const f of s.foes){const n=s.foes.reduce((v,o)=>v+(Math.hypot(o.x-f.x,o.y-f.y)<1.3)*(o.max>250?2:1),0);if(n>score){score=n;best=f}}
        if(best)S.use(s,"raid",best.x,best.y);
      }
    }
    // Under fire: another tower before anything else.
    const pressed=s.phase==="night"&&s.foes.some(f=>Math.hypot(f.x-CX,f.y-CY)<2.6)&&s.foes.length>5;
    if(pressed&&ai.goal&&!["gun","mortar","tesla"].includes(ai.goal.k)&&ai.goal.up==null)ai.goal=null;
    ai.goal??=pressed?{k:["gun","mortar","tesla"][ai.roll(3)]}:wish(s,ai);
    const g=ai.goal;if(!g)return;
    if(g.up!=null){
      const b=s.b[g.up];if(!b||b.k==="rail"||b.lv>=S.maxLevel){ai.goal=null;return}
      if(s.ore>=S.upgradePrice(s,b)*ai.late){S.upgrade(s,g.up);ai.goal=null}
      return;
    }
    const place=site(s,g.k);if(!place){ai.goal=null;return}
    if(s.ore>=place.cost*Math.max(1,ai.late)){S.build(s,g.k,place.i);ai.goal=null}
  }
  return {levels,styles,create,think};
})();
