"use strict";
// 工区対抗戦: the foreman crosses the river, and soldiers follow. No drawing and no DOM in this file.
// The attacker's machine moves its foreman and counts the blows; the machine that owns the other yard decides what they do there.
// In that yard the foreman is a foe of type "captain" (o.guest: whose), and every soldier a foe with o.army (whose) and o.mid (which of s.men).
const siegeArmy=(()=>{
  const S=siege,F=siegeHero,{N,C,X,Y,at,BANK}=S;
  const orders={
    follow:{name:"基本",note:"工区長についていき、出会った敵と施設を攻撃する"},
    break:{name:"破壊",note:"近くの施設へ向かい、壊して回る。なくなれば本部を攻める"},
    fight:{name:"戦闘",note:"敵と相手の工区長を探して戦う。施設は後回しにする"},
    guard:{name:"防衛",note:"工区長のまわりを固め、近づく敵だけと戦う。工区長が受けるダメージも減る"}
  },names=Object.keys(orders);
  const base=10,most=s=>base+6*S.rank(s,"army1"),members=s=>(s.men||[]).filter(m=>m.army&&m.hp>0);
  // Against stone the foreman's blows are weaker than against flesh; the headquarters is the hardest of all.
  const siegeOf=s=>1+.2*S.rank(s,"army2"),hard={site:.36,core:.1,man:.55},blow=10;
  const off=(o,x,y)=>Math.hypot(o.x-x,o.y-y),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num=(v,lo,hi)=>Number.isFinite(v)?clamp(v,lo,hi):lo,whole=(v,lo,hi)=>Math.round(num(v,lo,hi)),r2=v=>Math.round(v*100)/100;
  // On the wire every yard lies on the left bank.
  const side=(t,x)=>t.flip?N-1-x:x,cellOf=(t,i)=>t.flip?S.mirrored(i):i;

  // ---- The attacker's machine --------------------------------------------
  // Whom the foreman can strike over there: buildings, soldiers, the other foreman and the headquarters.
  function targets(s,t){
    const old=s.quarry||(s.quarry=new Map()),list=[],seen=new Set();
    const add=(id,kind,ref,x,y,size,hp,max)=>{let o=old.get(id);if(!o)old.set(id,o={id,fixed:true,type:"yopi",slow:0,ice:0,hit:0});Object.assign(o,{kind,ref,x,y,size,hp,max});seen.add(id);list.push(o)};
    for(const b of t.b)if(b)add(1e6+b.i,0,b.i,X(b.i),Y(b.i),1.2,b.hp,b.max);
    for(const m of t.men||[])if(m.hp>0&&!m.away)add(2e6+m.id,1,m.id,m.x,m.y,1,m.hp,m.max);
    if(t.hero?.out&&!t.hero.away)add(3e6,2,0,t.hero.x,t.hero.y,1,t.hero.hp,t.hero.max);
    if(!t.over)add(4e6,3,0,C,t.g.cy,4.4,t.hp,t.max);
    for(const id of old.keys())if(!seen.has(id))old.delete(id);return list;
  }
  // The other yard as the foreman's own rules see it: that ground and those targets, but the studies and the strength of home.
  function stage(s){
    const t=s.yonder;if(!t)return s;
    const w=s.over_there?.t===t?s.over_there.w:null,v=w||{hero:s.hero,raid:(o,n)=>strike(s,t,o,n),g:t.g,map:t.map,b:Array(t.g.cells).fill(null),flip:t.flip,spans:t.spans,fx:t.fx,tally:{killed:0},solo:false,foes:[]};
    if(!w)s.over_there={t,w:v};
    Object.assign(v,{hero:s.hero,map:t.map,fx:t.fx,events:s.events,done:s.done,lv:s.lv,night:s.night,age:s.age,hard:s.hard,phase:s.phase,t:s.t,over:s.over});v.foes=targets(s,t);return v;
  }
  // Blows are added up and leave for the other machine a few times a second.
  function strike(s,t,o,n){
    o.hit=.1;const list=s.blows||(s.blows=new Map()),f=o.kind===0?hard.site*siegeOf(s):o.kind===1?hard.man:o.kind===3?hard.core*siegeOf(s):0,was=list.get(o.id);
    if(was)was[2]+=n*f;else if(list.size<40)list.set(o.id,[o.kind,o.kind===0?cellOf(t,o.ref):o.ref,o.kind===2?blow:n*f]);
  }
  // After every step: over the last plank the foreman is in the other yard, and the soldiers come after.
  function cross(s){
    const h=s.hero,t=s.yonder,edge=N+BANK-.5;
    if(!h.away&&t&&h.x>=edge){h.away=true;h.there=s.yonderSeat??0;h.x-=N+BANK;h.y=span(t,s,h.y);h.px=h.x;h.py=h.y;h.marks=[];s.events.push(["hero","across"])}
    else if(h.away&&(!t||h.x<-.5)){const y=t?span(s,t,h.y):h.y;h.away=false;h.there=-1;h.x=t?h.x+N+BANK:edge-.1;h.y=y;h.px=h.x;h.py=h.y;h.acts=[];s.over_there=null;s.events.push(["hero","homeward"])}
  }
  // The same bridge seen from the other yard.
  function span(to,from,y){const n=from.spans.reduce((b,r,i)=>Math.abs(r-y)<Math.abs(from.spans[b]-y)?i:b,0);return to.spans[n]+(y-from.spans[n])}
  // That yard is lost, or its foreman gone: whoever was over there stands at the bridge again.
  function recall(s){
    const h=s.hero;if(h?.away){const y=s.spans.reduce((a,r)=>Math.abs(r-h.y)<Math.abs(a-h.y)?r:a);Object.assign(h,{away:false,there:-1,x:N+BANK-.7,px:N+BANK-.7,y,py:y,marks:[],acts:[]});s.over_there=null}
    s.blows?.clear();for(const m of s.men||[])if(m.away)bring(s,m,m.gate??0);
  }
  const bring=(s,m,n)=>{const y=s.spans[n]??s.spans[0],x=s.flip?0:N-1;Object.assign(m,{away:false,army:false,known:false,x,y,cell:at(x,y),X:undefined,Y:undefined,home:null})};
  // Whoever has the part of the army walks with the foreman, as many as it can lead: those who already do, then the nearest.
  function muster(s){
    const h=s.hero,men=(s.men||[]).filter(m=>m.hp>0);let n=men.reduce((v,m)=>v+(m.away||m.army&&m.role==="army"),0);
    for(const m of men)if(!m.away&&m.role!=="army")m.army=false;
    if(n<most(s))for(const m of men.filter(m=>m.role==="army"&&!m.army&&!m.away).sort((a,b)=>off(a,h.x,h.y)-off(b,h.x,h.y)).slice(0,most(s)-n))m.army=true;
  }
  function command(s,id){if(!s.hero||!orders[id])return false;s.hero.order=id;return true}
  // The order a soldier goes by: that of its furnace if it has its own, or the foreman's.
  const orderFor=(s,m)=>S.ownOf(s.b[m.from],"army")?.order||s.hero.order;
  // Where soldier n of the band walks: rings around the foreman.
  const place=(h,n,tight)=>{const ring=n<6?0:1,a=n*(ring?.63:1.05)+(ring?.3:0),r=(tight?.8:1.15)+ring*.75;return [h.x+Math.cos(a)*r,h.y+Math.sin(a)*r]};
  // The band inside its own yard.
  function drill(s,dt){
    const h=s.hero;if(!s.men?.length||!h)return;
    if(!h.out){for(const m of s.men)if(m.army&&!m.away){m.army=false;m.home=null}}else muster(s);
    // The healers of the band look after the foreman too, here and over there.
    if(h.out&&h.hp>0)h.hp=Math.min(h.max,h.hp+h.max*.008*Math.min(3,s.men.filter(m=>m.army&&m.hp>0&&S.troops[m.k].mend).length)*dt);
    let n=0;const left=!s.flip&&h.x>N-.5||h.away;
    for(const m of s.men){
      if(!m.army||m.away||m.hp<=0)continue;const k=n++;
      if(left&&s.yonder){
        const g=s.spans.reduce((b,r,i)=>Math.abs(r-(h.away?s.spans[h.gate??0]:h.y))<Math.abs(s.spans[b]-(h.away?s.spans[h.gate??0]:h.y))?i:b,0),x=N-1,y=s.spans[g];if(!h.away)h.gate=g;
        if(S.walk(s,m,x,y,dt,2.4)||off(m,x,y)<.35){if(h.away){m.away=true;m.known=false;m.gate=g;s.events.push(["troop",{k:m.k,v:m.vigor,y,lv:m.lv,m:m.id%100000,h:r2(m.hp/m.max)}])}}
        continue;
      }
      let foe=null,far=1e9;const o=orderFor(s,m),reach=o==="fight"?11:o==="break"?5:3.2;
      for(const q of s.foes)if(!q.dead){const near=o==="guard"?off(q,h.x,h.y)<2.8:off(q,m.x,m.y)<reach&&(o==="fight"||off(q,h.x,h.y)<6);if(near){const g=off(q,m.x,m.y);if(g<far){far=g;foe=q}}}
      if(foe)S.fight(s,m,foe,dt);else S.walk(s,m,...clear(s,place(h,k,o==="guard"),h),dt,off(m,h.x,h.y)>3?3:2.4);
    }
  }
  const clear=(s,[x,y],h)=>{const a=Math.round(x),b=Math.round(y);return s.g.inside(a,b)&&!S.blocked(s.map[at(a,b)])&&!s.g.inCore(at(a,b))?[x,y]:[clamp(h.x,0,N-1),h.y]};
  // What the other machine has to know: null while nobody of ours is there.
  function visit(s){
    const h=s.hero,t=s.yonder;if(!h||!t)return null;const men=(s.men||[]).some(m=>m.away);// One last word when the last of them has come home.
    if(!h.away&&!men){s.blows?.clear();if(!s.met)return null;s.met=false}else s.met=true;
    const hits=[...(s.blows?.values()||[])].map(([k,r,n])=>[k,r,r2(n)]);s.blows?.clear();
    return {o:h.out&&h.away?1:0,x:r2(side(t,h.x)),y:r2(h.y),c:names.indexOf(h.order),z:S.rank(s,"army2"),h:hits,s:(s.men||[]).filter(m=>m.away&&m.hp>0&&orderFor(s,m)!==h.order).slice(0,40).map(m=>[m.id%100000,names.indexOf(orderFor(s,m))])};
  }
  // The answer: how hard the foreman was struck, how the soldiers fare, and who has come home.
  function told(s,p){
    const h=s.hero;if(!p||!h)return;if(p.n>0&&h.out&&h.away)F.harm(F.stage(s),p.n*(p.men.length>1&&(s.men||[]).some(m=>m.away&&orderFor(s,m)==="guard")?.6:1));
    const live=new Map(p.men),back=new Set(p.back);
    for(const m of s.men||[])if(m.away){const id=m.id%100000;if(back.has(id)){bring(s,m,m.gate??0);m.army=false}else if(live.has(id)){m.known=true;m.hp=Math.max(1,m.max*live.get(id))}else if(m.known){m.hp=0;s.events.push(["manlost",m.k,m.role])}}
  }

  // ---- The machine that owns the yard ------------------------------------
  const guests=t=>t.guests||(t.guests=new Map());
  // News of a visitor. from: the seat it belongs to.
  function visited(t,from,p){
    if(t.over)return;let v=guests(t).get(from);if(!v)guests(t).set(from,v={order:"follow",out:false,x:0,y:0});
    v.heard=t.t;v.order=names[p.c];v.own=new Map(p.s.map(([m,c])=>[m,names[c]]));v.zeal=1+.2*p.z;const x=side(t,p.x);
    if(p.o){
      let o=t.foes.find(o=>o.guest===from);
      if(!o){t.foes.push(o={id:t.next++,type:"captain",guest:from,hp:300,max:300,x,y:p.y,cell:0,lane:0,slow:0,ice:0,hit:0,vigor:1,sent:true,step:0,lv:0});t.events.push(["intruder",from])}
      o.X=x;o.Y=p.y;v.out=true;
    }else if(v.out){v.out=false;t.foes=t.foes.filter(o=>o.guest!==from)}
    for(const [k,r,n] of p.h){
      if(k===0){const b=t.b[cellOf(t,r)];if(b)S.harm(t,b,n)}
      else if(k===1){const m=(t.men||[]).find(m=>m.id%100000===r&&!m.away&&m.hp>0);if(m)S.hurtMan(t,m,n)}
      else if(k===2){if(t.hero?.out&&!t.hero.away)F.harm(t,n)}
      else if(!t.over)S.damageCore(t,n);
    }
  }
  // A soldier steps on the bridge.
  function arrive(t,from,o){
    if(t.over||t.ferry.length+t.foes.length>320)return;guests(t).has(from)||guests(t).set(from,{order:"follow",out:true,x:0,y:0,heard:t.t});
    const row=t.spans.reduce((a,r)=>Math.abs(r-o.y)<Math.abs(a-o.y)?r:a);t.ferry.push({type:o.k,vigor:o.v,lv:o.lv,row,t:0,span:BANK/2.4,lane:o.m%7*.1-.3,pace:0,cry:"",from,army:from,mid:o.m,part:o.h});
  }
  const landed=(q,o)=>{const hp=S.soldiers[q.type].hp*o.vigor;q.army=o.army;q.mid=o.mid;q.max=hp;q.hp=Math.max(1,hp*o.part);};
  // Every so often: what the owner of the visitors is told. null once nothing is left to say.
  function report(t,from){
    const v=t.guests?.get(from);if(!v)return null;const cap=t.foes.find(o=>o.guest===from),sum=cap?.sum||0;if(cap)cap.sum=0;
    // Somebody whose machine has gone quiet is not left standing there.
    if(t.t-v.heard>6){t.foes=t.foes.filter(o=>o.guest!==from);v.out=false}
    const men=t.foes.filter(o=>o.army===from&&!o.dead).map(o=>[o.mid,r2(o.hp/o.max)]);for(const o of t.ferry)if(o.army===from)men.push([o.mid,o.part]);
    const back=v.back||[];v.back=[];
    // However many towers fire, one blow is felt at a time, and it is never more than a good knock.
    const n=sum>0?Math.min(15,4+sum/(11*S.hardness[t.hard].grow**(t.age-1))):0;if(!v.out&&!men.length&&!back.length&&t.t-v.heard>2)t.guests.delete(from);
    return {n:r2(n),men:men.slice(0,60),back};
  }
  // The way to a plot, round rocks and through whatever has to be broken down.
  function way(t,goal){
    if(t.trails?.rev!==t.rev||t.trails.map.size>60)t.trails={rev:t.rev,map:new Map()};
    let cost=t.trails.map.get(goal);if(!cost)t.trails.map.set(goal,cost=S.flood(t,[goal],b=>S.solid(b)?2+b.max/160:0,true));return cost;
  }
  // True when the walker has been dealt with here.
  function march(t,o,dt){
    if(o.guest!=null){if(o.hit>0)o.hit-=dt;const k=Math.min(1,dt*9);if(o.X!=null){const d=off(o,o.X,o.Y);if(d>4){o.x=o.X;o.y=o.Y}else{o.x+=(o.X-o.x)*k;o.y+=(o.Y-o.y)*k}}o.cell=at(clamp(Math.round(o.x),0,N-1),clamp(Math.round(o.y),0,t.g.h-1));return true}
    const v=t.guests?.get(o.army);if(!v)return false;
    o.hit-=dt;o.slow-=dt;if(o.biting>0)o.biting-=dt;if(o.ice>0){o.ice-=dt;return true}
    const d=S.soldiers[o.type],power=d.power*Math.sqrt(o.vigor),wire=t.b[o.cell]?.k==="spikes"&&!t.b[o.cell].raise?t.b[o.cell]:null;
    if(wire){S.wound(t,o,13*(1+.6*(wire.lv-1))*dt,99);if(o.dead)return true}
    if(S.troops[o.type].mend)S.mend(t,o,o.type,o.vigor,t.foes,dt);
    const pace=(o.slow>0?.5:1)*(wire?.6:1)*dt,cap=t.foes.find(q=>q.guest===o.army);
    if(!cap){
      // Without the foreman they go home.
      const end=S.landings(t).reduce((a,b)=>Math.abs(Y(b)-o.y)<Math.abs(Y(a)-o.y)?b:a);
      if(off(o,X(end),Y(end))<.6){o.dead=true;(v.back||=[]).push(o.mid);return true}go(t,o,end,2.6*pace,power,dt);return true;
    }
    const word=v.own?.get(o.mid)||v.order;if((o.look=(o.look||0)-dt)<=0){o.look=.35+o.id%5*.03;o.prey=seek(t,o,cap,word)}
    const p=o.prey;let q=null;
    if(p){if(p.k===0)q=t.b[p.r]&&{x:X(p.r),y:Y(p.r),b:t.b[p.r],r:Math.max(.95,d.reach)};else if(p.k===1){const m=t.men.find(m=>m.id===p.r&&m.hp>0&&!m.away);q=m&&{x:m.x,y:m.y,m,r:d.reach+.15}}else if(p.k===2)q=t.hero?.out&&!t.hero.away&&{x:t.hero.x,y:t.hero.y,h:true,r:d.reach+.1};else q={x:C,y:t.g.cy,core:true,r:2.25}}
    if(q){
      if(off(o,q.x,q.y)<=q.r||q.core&&Math.max(Math.abs(o.x-C),Math.abs(o.y-t.g.cy))<2.2){o.dir=[Math.sign(q.x-o.x),0];o.biting=.2;hit(t,o,q,power,dt);return true}
      if(off(o,q.x,q.y)<1.4&&!q.b&&!q.core){step(t,o,q.x,q.y,2.4*pace);return true}
      go(t,o,q.core?t.g.core:at(clamp(Math.round(q.x),0,N-1),clamp(Math.round(q.y),0,t.g.h-1)),2.4*pace,power,dt,q.b);return true;
    }
    o.prey=null;const n=o.mid%12,[x,y]=clear(t,place(cap,n,word==="guard"),cap),far=off(o,x,y);
    if(far<.12)return true;if(far<1.1)step(t,o,x,y,Math.min(far,2.4*pace));else go(t,o,at(clamp(Math.round(x),0,N-1),clamp(Math.round(y),0,t.g.h-1)),(far>3?3:2.4)*pace,power,dt);return true;
  }
  function hit(t,o,q,power,dt){
    const d=S.soldiers[o.type],by=t.guests.get(o.army),k=by?.zeal||1;if(!q.h)dt=dt*S.packed(o,o.type,t.foes,dt)+S.rushed(t,o,o.type,o.x,o.y);
    if(d.shot&&(o.puff=(o.puff||0)-dt)<=0){o.puff=.7;t.fx.push({k:d.shot,x:o.x,y:o.y,X:q.x??X(q.b.i),Y:q.y??Y(q.b.i),t:0});if(d.shot==="venom"&&q.b)q.b.sick=Math.max(q.b.sick||0,1.5)}
    if(q.b)S.harm(t,q.b,power*d.wreck*.42*k*dt);else if(q.m)S.hurtMan(t,q.m,power*dt);else if(q.h){o.jab=(o.jab||0)+dt;if(o.jab>.8){o.jab=0;F.harm(t,9)}}else S.damageCore(t,power*d.wreck*.16*k*dt);
  }
  function seek(t,o,cap,order){
    let best=null,score=1e9;const lead=off(o,cap.x,cap.y),put=(k,r,x,y,far,w=0)=>{const g=off(o,x,y);if(g<far&&g+w<score){score=g+w;best={k,r}}};
    if(order==="guard"){for(const m of t.men||[])if(m.hp>0&&!m.away&&off(cap,m.x,m.y)<2.8)put(1,m.id,m.x,m.y,5);if(t.hero?.out&&!t.hero.away&&off(cap,t.hero.x,t.hero.y)<3)put(2,0,t.hero.x,t.hero.y,5);return best}
    const men=order==="fight"?14:order==="break"?1.3:3;
    // Nobody runs off alone under the plain order.
    if(order==="follow"&&lead>5.5)return null;
    for(const m of t.men||[])if(m.hp>0&&!m.away)put(1,m.id,m.x,m.y,men);if(t.hero?.out&&!t.hero.away)put(2,0,t.hero.x,t.hero.y,men);
    if(best||order==="fight")return best;
    for(const b of t.b)if(b)put(0,b.i,X(b.i),Y(b.i),order==="break"?14:3,(b.k==="wall"||b.k==="spikes"?5:0)-(S.towers.includes(b.k)?1.5:0));
    if(off(o,C,t.g.cy)<(order==="break"?best?0:99:3.6))put(3,0,C,t.g.cy,99,-1);return best;
  }
  const open=(t,x,y)=>{const a=Math.round(x),b=Math.round(y);if(!t.g.inside(a,b))return false;const i=at(a,b);return !S.blocked(t.map[i])&&!t.g.inCore(i)};
  function step(t,o,x,y,m){
    const d=off(o,x,y)||1,k=Math.min(1,m/d),u=o.x+(x-o.x)*k,v=o.y+(y-o.y)*k,free=(a,b)=>{if(!open(t,a,b))return false;const i=at(Math.round(a),Math.round(b));return i===o.cell||!S.solid(t.b[i])};
    o.dir=[Math.sign(x-o.x),0];if(free(u,o.y))o.x=u;if(free(o.x,v))o.y=v;o.cell=at(Math.round(o.x),Math.round(o.y));o.step+=m*.6;
  }
  // One stretch towards a plot; a building that stands in the way is broken down.
  function go(t,o,goal,m,power,dt,aim=null){
    const cost=way(t,goal);let to=-1;for(const a of t.g.around[o.cell])if(cost[a]<(to<0?1e9:cost[to]))to=a;
    if(to<0||cost[to]>1e8)return;const b=t.b[to];if(t.g.inCore(to))return;
    if(S.solid(b)&&to!==o.cell){if(off(o,X(to),Y(to))<=1.15){o.dir=[Math.sign(X(to)-o.x),0];o.biting=.2;hit(t,o,{b},power,dt);return}step(t,o,X(o.cell)+(X(to)-X(o.cell))*.3,Y(o.cell)+(Y(to)-Y(o.cell))*.3,m);return}
    const lane=(o.mid%5-2)*.1;step(t,o,X(to)+(X(to)===X(o.cell)?lane:0),Y(to)+(Y(to)===Y(o.cell)?lane:0),m);
  }

  // ---- What comes over the line is held to its range ----------------------
  const rows=(v,n)=>Array.isArray(v)?v.slice(0,n).filter(Array.isArray):[];
  const cleanVisit=p=>({o:p?.o?1:0,x:num(p?.x,-1,N),y:num(p?.y,-1,N*2),c:whole(p?.c,0,names.length-1),z:whole(p?.z,0,2),h:rows(p?.h,40).map(v=>[whole(v[0],0,3),whole(v[1],0,1e5),num(v[2],0,v[0]===2?blow:6000)]),s:rows(p?.s,40).map(v=>[whole(v[0],0,1e5),whole(v[1],0,names.length-1)])});
  const cleanTroop=o=>({k:typeof o?.k==="string"&&Object.hasOwn(S.soldiers,o.k)?o.k:"yopi",v:num(o?.v,.5,400),y:whole(o?.y,0,N*2),lv:whole(o?.lv,1,S.maxLevel),m:whole(o?.m,0,1e5),h:num(o?.h,.01,1)});
  const cleanTold=p=>({n:num(p?.n,0,15),men:rows(p?.men,60).map(v=>[whole(v[0],0,1e5),num(v[1],0,1)]),back:Array.isArray(p?.back)?p.back.slice(0,60).map(v=>whole(v,0,1e5)):[]});
  return {orders,names,orderFor,most,members,stage,cross,recall,command,drill,visit,told,visited,arrive,landed,report,march,cleanVisit,cleanTroop,cleanTold};
})();
