"use strict";
// 工区対抗戦: the foreman walks out at night and fights with the weapons of the main game.
// Rules first (no DOM), then what travels to the other machines, then the pictures. Every player has one foreman, in their own yard.
const siegeHero=(()=>{
  const S=siege,{N,C,X,Y,BANK}=S;
  // reach and radius in plots, rest in seconds between blows, power: damage on the first night.
  // study: what the laboratory has to finish first. The fists need nothing.
  const weapons={
    fist:{name:"拳",power:13,rest:.4,reach:1.45,pierce:2,note:"研究なしで使える。目の前の敵を殴る"},
    sword:{study:"arm1",name:"剣",power:20,rest:.42,reach:1.75,pierce:3,note:"前をなぎ払う。速く、扱いやすい"},
    bow:{study:"arm2",name:"弓",power:24,rest:.62,reach:5.5,pierce:4,note:"遠くの敵を、一直線に4体まで貫く"},
    hammer:{study:"arm3",name:"槌",power:50,rest:1.15,reach:1.7,pierce:99,note:"遅いが重い。装甲ごと砕き、まわりの敵の足を止める"},
    sickle:{study:"arm4",name:"鎌",power:22,rest:.72,reach:1.6,pierce:2,note:"まわりをすべて刈る。倒すたびに体力が少し戻る"}
  };
  // The skills of the main game, cut to the size of a yard. art: its icon there. wait: seconds until it can be used again.
  const skills={
    rush:{name:"赤星突撃",wait:9,art:["spear",true],note:"向いている方へ突き進み、通り道の敵を貫く。突撃中は無敵"},
    ball:{name:"跳鉄球",wait:13,art:["ball",true],note:"鉄球が敵から敵へ10回跳ねる。装甲も砕く"},
    dogs:{name:"柴犬突撃隊",wait:15,art:["dog",true],note:"柴犬3匹が駆け抜け、敵を後ろへ押し戻す"},
    rail:{name:"超電導鉄道",wait:19,art:[3],note:"電撃の列車が十字に走る。足の遅くなった敵には2倍効く"},
    frost:{name:"氷雷葬",wait:22,art:[0],note:"まわりの敵を凍らせ、6体に雷を落とす"},
    phoenix:{name:"紅蓮の再臨",wait:24,art:[1],note:"敵の群れで不死鳥が3回爆発する。自分の体力も20%戻る"},
    bombs:{name:"赤星空襲",wait:26,art:[4],note:"体力の多い敵から順に、5体を爆撃する"},
    orbit:{name:"星環防衛線",wait:24,art:["halo",true],note:"6秒間、光の輪が攻撃を防ぎ、近づく敵を焼く"},
    siren:{name:"出撃サイレン",wait:28,art:["siren",true],note:"8秒間、まわり5マスの塔の攻撃が1.6倍速くなる"},
    ration:{name:"前線の配給",wait:28,art:["ration",true],note:"自分の体力を40%、まわり4マスの施設を30%直す"}
  },slots=3,usual=["rush","dogs","frost"];
  const cleanSkills=v=>Array.isArray(v)?[...new Set(v.filter(k=>Object.hasOwn(skills,k)))].slice(0,slots):[...usual];
  const pace=2.9,roll={time:.24,speed:11,rest:1.05,safe:.32},justTime=.3,bonusTime=3,blowRest=.55,downTime=60;
  // What each enemy does to the foreman: wind (warning time), r (size of the marked ground), hurt, from (how near it must be).
  const blows={yopi:[.62,.7,8,1.15],izumi:[.62,.7,8,1.15],fuse:[.62,.7,8,1.15],claw:[.5,.75,12,1.3],rice:[.8,.95,17,1.35],poison:[1,.85,10,4.4],water:[1.05,.95,13,4.8],chief:[1.25,2,34,3]};
  const far=new Set(["poison","water"]);

  // siege-spirit.js joins in once it has loaded: what the foreman does while a warlord of the main game is in the body.
  let spirit=null;const join=v=>{spirit=v;Object.assign(goes,v.goes);kindsOf.push(...v.kinds)};
  // Whatever stands in the other yard is listed for the foreman as something fixed (see siege-army.js).
  const huge=o=>!!o.fixed||o.guest!=null||o.type==="chief"||!!S.troops[o.type].boss,sizeOf=o=>o.size??S.troops[o.type].size;

  const create=(weapon="fist")=>({x:C,y:0,px:C,py:0,w:Object.hasOwn(weapons,weapon)?weapon:"fist",skills:[...usual],form:"",left:0,full:1,tired:0,dash:null,rest:{},acts:[],orbit:0,siren:0,log:[],serial:0,who:0,ready:false,out:false,away:false,there:-1,order:"follow",down:false,hp:100,max:100,cd:0,wait:0,roll:0,rollCd:0,safe:0,hurt:0,just:0,rx:0,ry:1,fx:0,fy:1,step:0,marks:[],kills:0,phase:""});
  // A yard that was saved in the middle of a fight starts with the foreman indoors.
  const clean=h=>{const n=create(h?.w);n.ready=!!h?.ready;return n};
  const owns=(s,k)=>Object.hasOwn(weapons,k)&&(!weapons[k].study||S.has(s,weapons[k].study));
  // The wanted weapon once it has been studied, or else the bare hands.
  const arm=(s,k)=>{s.hero.w=owns(s,k)?k:"fist"};
  // Over the edge lie the bridges, as long as somebody lives behind them. The other yard is the mirror image: there the river is on its left.
  const bridge=(s,x,y)=>!!(s.raid||s.yonder&&!S.prep(s))&&s.spans.some(r=>Math.abs(y-r)<=.62);
  const open=(s,x,y)=>{if(s.flip?x<-.5:x>N-.5)return (s.flip?x>-1:x<N+BANK)&&bridge(s,x,y);const a=Math.round(x),b=Math.round(y);if(!s.g.inside(a,b))return false;const i=S.at(a,b);return !S.blocked(s.map[i])&&!s.g.inCore(i)};
  const vigour=s=>Math.round((100+8*(s.lv-1))*(1+.15*S.rank(s,"hero1")));
  // The foreman keeps pace with the nights the way the shelling does, and with the level of the headquarters.
  const might=s=>S.hardness[s.hard].grow**(s.age-1)*(1+.08*(s.lv-1))*(1+.15*S.rank(s,"hero1"));
  // season: is there anything to go out for? Against another foreman always, once the quiet first day is over.
  const season=s=>s.phase==="night"||s.foes.length>0||!s.solo&&!S.prep(s),can=s=>!s.over&&!s.hero.down&&s.hero.wait<=0&&season(s);
  // The way back into the headquarters is only open in the own yard, not on a bridge and not over there.
  const home=s=>!!s.hero&&!s.hero.away&&s.hero.x<=N-.5;
  // Where the foreman stands and fights: the own yard, or a stage that siege-army.js makes of the other one.
  const stage=s=>s.hero.away&&typeof siegeArmy!=="undefined"?siegeArmy.stage(s):s;

  // Every picture of the foreman goes through here, so the other machines can be shown the same.
  function show(s,e){e={t:0,...e};s.fx.push(e);const h=s.hero;h.log.push([++h.serial,e,s.t,h.away]);if(h.log.length>20)h.log.shift()}

  function enter(s){
    const h=s.hero;if(h.out||!can(s))return false;
    let spot=null;for(let r=2;r<7&&!spot;r++)for(let dy=r;dy>=-r&&!spot;dy--)for(let dx=0;dx<=r&&!spot;dx++)for(const u of [dx,-dx])if(Math.max(Math.abs(u),Math.abs(dy))===r&&open(s,C+u,s.g.cy+dy)){spot=[C+u,s.g.cy+dy];break}
    if(!spot)return false;
    Object.assign(h,{x:spot[0],y:spot[1],px:spot[0],py:spot[1],out:true,ready:false,away:false,there:-1,cd:.2,roll:0,rollCd:0,safe:.8,hurt:0,just:0,marks:[],acts:[],orbit:0,siren:0,rush:null});
    s.fx.push({k:"call",x:h.x,y:h.y,t:0});s.events.push(["hero","out"]);return true;
  }
  function leave(s,why="back"){
    const h=s.hero;if(!h.out||why==="back"&&!home(s))return false;if(h.form)spirit.release(s,true);h.out=h.away=false;h.dash=null;h.marks=[];h.acts=[];h.orbit=h.siren=h.roll=0;h.rush=null;if(why==="back")h.wait=4;s.events.push(["hero",why]);return true;
  }
  function dodge(s,dx,dy){
    const h=s.hero;s=stage(s);if(!h.out||h.roll>0||h.rollCd>0)return false;
    let n=Math.hypot(dx,dy);if(n<.2){dx=h.fx;dy=h.fy;n=Math.hypot(dx,dy)||1}
    h.rx=dx/n;h.ry=dy/n;h.roll=roll.time;h.safe=Math.max(h.safe,roll.safe);h.rollCd=roll.rest;show(s,{k:"heroRoll",x:h.x,y:h.y,X:h.rx,Y:h.ry});
    // Leaving marked ground at the last moment is what counts, wherever the roll ends.
    if(h.marks.some(m=>m.t<=justTime&&Math.hypot(m.x-h.x,m.y-h.y)<=m.r+.1)){
      h.just=bonusTime;h.rollCd=roll.rest/2;h.hp=Math.min(h.max,h.hp+4);
      for(const o of s.foes)if(!o.dead&&Math.hypot(o.x-h.x,o.y-h.y)<3.2)o.slow=Math.max(o.slow,1.6);
      show(s,{k:"heroJust",x:h.x,y:h.y});s.events.push(["hero","just"]);
    }else s.events.push(["hero","roll"]);
    return true;
  }
  function slide(s,dx,dy){
    const h=s.hero,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.2));
    for(let k=0;k<n;k++){const x=h.x+dx/n,y=h.y+dy/n;if(open(s,x,h.y))h.x=x;if(open(s,h.x,y))h.y=y}
  }
  const force=s=>might(s)*(s.hero.just>0?1.4:1);
  function strike(s){
    if(s.hero.form)return spirit.strike(s);
    const h=s.hero,w=weapons[h.w],near=[];
    for(const o of s.foes)if(!o.dead){const d=Math.hypot(o.x-h.x,o.y-h.y);if(d<w.reach+sizeOf(o)*.3)near.push([d,o])}
    if(!near.length){h.cd=.08;return}
    near.sort((a,b)=>a[0]-b[0]);const aim=near[0][1],a=Math.atan2(aim.y-h.y,aim.x-h.x),u=Math.cos(a),v=Math.sin(a),damage=w.power*force(s),before=s.tally.killed;
    h.cd=w.rest;h.fx=u;h.fy=v;h.swing=.18;
    if(h.w==="sword"||h.w==="fist"){for(const [d,o] of near)if(d<.5||(u*(o.x-h.x)+v*(o.y-h.y))/d>.25)S.wound(s,o,damage,w.pierce)}
    else if(h.w==="bow"){let left=4;for(const [d,o] of near){const dx=o.x-h.x,dy=o.y-h.y;if(left&&u*dx+v*dy>0&&Math.abs(u*dy-v*dx)<.45+sizeOf(o)*.15){left--;S.wound(s,o,damage,w.pierce)}}}
    else if(h.w==="hammer"){const x=h.x+u*Math.min(1.1,near[0][0]),y=h.y+v*Math.min(1.1,near[0][0]);for(const o of s.foes)if(!o.dead&&Math.hypot(o.x-x,o.y-y)<1.55){S.wound(s,o,damage,w.pierce);o.slow=Math.max(o.slow,1.1);if(!huge(o))o.ice=Math.max(o.ice,.35)}show(s,{k:"heroQuake",x,y,r:1.55,gold:h.just>0})}
    else for(const [,o] of near)S.wound(s,o,damage,w.pierce);
    const fell=s.tally.killed-before;h.kills+=fell;if(h.w==="sickle")h.hp=Math.min(h.max,h.hp+fell*1.5);
    if(h.w!=="hammer")show(s,{k:{sword:"heroCut",fist:"heroFist",bow:"heroShaft"}[h.w]||"heroReap",x:h.x,y:h.y,a,r:w.reach,gold:h.just>0,flip:h.odd=!h.odd});
    s.events.push(["hero","hit"]);
  }
  // ---- Skills: only ever used when the player says so ---------------------
  const reachOf=(o,x,y)=>Math.hypot(o.x-x,o.y-y),living=s=>s.foes.filter(o=>!o.dead);
  // Where the thickest crowd within "far" stands.
  function crowd(s,far,r){
    const h=s.hero,near=living(s).filter(o=>reachOf(o,h.x,h.y)<far);let best=null,most=0;
    for(const o of near){const n=near.reduce((v,q)=>v+(reachOf(q,o.x,o.y)<r?q.max>400?3:1:0),0);if(n>most){most=n;best=o}}
    return best;
  }
  function facing(s,far=8){
    const h=s.hero,o=living(s).filter(o=>reachOf(o,h.x,h.y)<far).sort((a,b)=>reachOf(a,h.x,h.y)-reachOf(b,h.x,h.y))[0];
    return o?Math.atan2(o.y-h.y,o.x-h.x):Math.atan2(h.fy,h.fx);
  }
  function hit(s,o,power,pierce=99){
    const before=s.tally.killed;S.wound(s,o,power*force(s),pierce);s.hero.kills+=s.tally.killed-before;
  }
  // steer: where the player is heading, for the skills that move.
  function cast(s,n,steer={x:0,y:0}){
    if(!s.hero)return false;s=stage(s);if(s.hero.form)return s.hero.out&&!s.over&&spirit.cast(s,n,steer);
    const h=s.hero,id=h?.skills[n];if(!h?.out||s.over||!id||h.rest[id]>0||id==="rush"&&h.roll>0)return false;
    const at={x:h.x,y:h.y};h.rest[id]=skills[id].wait*(1-.12*S.rank(s,"hero3"));
    if(id==="rush"){
      const m=Math.hypot(steer.x,steer.y),u=m>.2?steer.x/m:h.fx,v=m>.2?steer.y/m:h.fy,l=Math.hypot(u,v)||1;
      h.rx=h.fx=u/l;h.ry=h.fy=v/l;h.roll=.26;h.safe=Math.max(h.safe,.4);h.rush=[];show(s,{k:"heroRush",...at,X:h.rx,Y:h.ry,life:.4});
    }else if(id==="ball")h.acts.push({k:id,...at,t:0,n:10,seen:[]});
    else if(id==="dogs"){const a=facing(s);for(const d of [-.38,0,.38]){h.acts.push({k:id,...at,a:a+d,t:0,seen:[]});show(s,{k:"heroDog",...at,a:a+d,life:.8})}}
    else if(id==="rail"){h.acts.push({k:id,...at,t:0,seen:[]});show(s,{k:"heroRail",...at,life:.7})}
    else if(id==="frost"){
      show(s,{k:"heroFrost",...at,r:3.2,life:.8});
      const near=living(s).filter(o=>reachOf(o,h.x,h.y)<5.5).sort((a,b)=>reachOf(a,h.x,h.y)-reachOf(b,h.x,h.y));
      for(const o of near)if(reachOf(o,h.x,h.y)<3.2){o.slow=Math.max(o.slow,3.5);if(!huge(o))o.ice=Math.max(o.ice,1.4);hit(s,o,34)}
      h.acts.push({k:id,t:0,n:0,list:near.slice(0,6).map(o=>o.id)});
    }else if(id==="phoenix"){h.hp=Math.min(h.max,h.hp+h.max*.2);h.acts.push({k:id,t:0,n:0,...at})}
    else if(id==="bombs"){const list=living(s).filter(o=>reachOf(o,h.x,h.y)<8.5).sort((a,b)=>b.hp-a.hp).slice(0,5).map(o=>({id:o.id,x:o.x,y:o.y}));h.acts.push({k:id,t:0,n:0,list})}
    else if(id==="orbit"){h.orbit=6;h.acts.push({k:id,t:0,n:0})}
    else if(id==="siren"){h.siren=8;show(s,{k:"heroSiren",...at,r:5,life:.8})}
    else{
      h.hp=Math.min(h.max,h.hp+h.max*.4);for(const b of s.b)if(b&&Math.hypot(X(b.i)-h.x,Y(b.i)-h.y)<=4)b.hp=Math.min(b.max,b.hp+b.max*.3);
      show(s,{k:"heroFeed",...at,r:4,life:.9});
    }
    s.events.push(["hero","skill",id]);return true;
  }
  const blast=(s,x,y,r,power)=>{for(const o of living(s)){const d=reachOf(o,x,y);if(d<r+.25)hit(s,o,power*(d<r*.5?1:.7))}s.events.push(["boom"])};
  // Skills that take their time go on from step to step. An entry that returns true is over.
  const goes={
    ball(s,q){
      if(q.t<0)return false;const next=living(s).filter(o=>reachOf(o,q.x,q.y)<4.5).sort((a,b)=>(q.seen.filter(i=>i===a.id).length-q.seen.filter(i=>i===b.id).length)||reachOf(a,q.x,q.y)-reachOf(b,q.x,q.y))[0];
      if(!next||!q.n--)return true;
      show(s,{k:"heroBall",x:q.x,y:q.y,X:next.x,Y:next.y,life:.2});q.x=next.x;q.y=next.y;q.seen.push(next.id);hit(s,next,30);q.t=-.15;return false;
    },
    dogs(s,q,dt){
      const u=Math.cos(q.a),v=Math.sin(q.a);q.x+=u*11*dt;q.y+=v*11*dt;
      for(const o of living(s))if(!q.seen.includes(o.id)&&reachOf(o,q.x,q.y)<.85){
        q.seen.push(o.id);hit(s,o,34);o.slow=Math.max(o.slow,.8);
        // Pushed back, but never into a rock, a building or out of the yard.
        if(!huge(o)&&!o.dead&&!(o.air>0))for(let n=0;n<4;n++){const x=o.x+u*.3,y=o.y+v*.3,a=Math.round(x),b=Math.round(y);if(!open(s,x,y)||s.b[S.at(a,b)]&&s.b[S.at(a,b)].k!=="spikes")break;o.x=x;o.y=y;o.cell=S.at(a,b)}
      }
      return q.t>.75;
    },
    rail(s,q){
      const far=q.t*18;for(const o of living(s)){
        const dx=Math.abs(o.x-q.x),dy=Math.abs(o.y-q.y),along=Math.max(dx,dy);if(Math.min(dx,dy)>.85||along>far||along>10||q.seen.includes(o.id))continue;
        q.seen.push(o.id);hit(s,o,o.slow>0?116:58);
      }
      return far>10;
    },
    frost(s,q){
      if(q.t<.25+q.n*.07)return false;const o=s.foes.find(o=>o.id===q.list[q.n]&&!o.dead);
      if(o){show(s,{k:"heroBolt",x:o.x,y:o.y,life:.3});hit(s,o,42);s.events.push(["hero","zap"])}
      return ++q.n>=q.list.length;
    },
    phoenix(s,q){
      if(q.t<q.n*.45)return false;const h=s.hero,o=crowd(s,6.5,1.9);if(o){q.x=o.x;q.y=o.y}else if(!q.n){q.x=h.x+h.fx*2;q.y=h.y+h.fy*2}
      show(s,{k:"heroFlame",x:q.x,y:q.y,r:1.9,life:.6});blast(s,q.x,q.y,1.9,q.n===2?64:40);return ++q.n>2;
    },
    bombs(s,q){
      if(q.t<.35+q.n*.16)return false;const m=q.list[q.n];if(!m)return true;
      const o=s.foes.find(o=>o.id===m.id&&!o.dead)||m;show(s,{k:"boom",x:o.x,y:o.y,r:1.3});
      for(const f of living(s)){const d=reachOf(f,o.x,o.y);if(d<1.55)hit(s,f,f.id===m.id?78:36)}
      s.events.push(["boom"]);return ++q.n>=q.list.length;
    },
    orbit(s,q){
      const h=s.hero;if(h.orbit<=0)return true;if(q.t<q.n*.3)return false;q.n++;
      for(const o of living(s))if(reachOf(o,h.x,h.y)<2.2){hit(s,o,9);o.slow=Math.max(o.slow,.4)}
      return false;
    }
  };
  function carry(s,dt){
    const h=s.hero;
    for(const k in h.rest)if(h.rest[k]>0)h.rest[k]-=dt;spirit?.tick(s,dt);if(!h.out)return;
    if(h.siren>0){h.siren-=dt;for(const b of s.b)if(b&&S.towers.includes(b.k)&&b.cd>0&&Math.hypot(X(b.i)-h.x,Y(b.i)-h.y)<=5)b.cd-=dt*.6}
    if(h.orbit>0)h.orbit-=dt;
    if(h.rush){for(const o of living(s))if(!h.rush.includes(o.id)&&reachOf(o,h.x,h.y)<1.1){h.rush.push(o.id);hit(s,o,46)}if(h.roll<=0)h.rush=null}
    const list=h.acts;h.acts=[];for(const q of list){q.t+=dt;if(!goes[q.k](s,q,dt)&&h.out)h.acts.push(q)}
  }

  // One blow lands on the foreman, unless a roll, a skill or the last blow still protects them. True when it ended the fight or the possession.
  function harm(s,amount){
    const h=s.hero;if(!h?.out||h.safe>0||h.orbit>0||h.hurt>0)return false;
    h.hp-=amount*S.hardness[s.hard].grow**((s.age-1)*.35)*(h.form?spirit.shield:1);h.hurt=blowRest;s.events.push(["hero","hurt"]);
    if(h.hp>0)return false;
    // A possessed body that gives out only throws the spirit off.
    if(h.form){h.hp=h.max*.35;h.marks=[];spirit.release(s);return true}
    h.hp=0;h.down=true;h.wait=downTime;s.fx.push({k:"wreck",x:h.x,y:h.y,t:0});leave(s,"down");return true;
  }
  // Enemies beside the foreman raise their arm: the marked ground is struck when the mark runs out.
  function threaten(s,dt){
    const h=s.hero,here=new Map(s.foes.filter(o=>!o.dead&&o.guest==null&&!o.fixed).map(o=>[o.id,o]));
    h.marks=h.marks.filter(m=>here.has(m.id));let near=0,cast=0;for(const m of h.marks)m.far?cast++:near++;
    for(const o of here.values()){
      if(o.ice>0||near>=4&&!far.has(o.type)&&!huge(o)||cast>=3&&far.has(o.type))continue;
      const [wind,r,hurt,from]=blows[o.type]||blows.chief,d=Math.hypot(o.x-h.x,o.y-h.y);if(d>from||(o.arm||0)>s.t)continue;
      const cast_=far.has(o.type);o.arm=s.t+wind+1.1+(o.id%7)*.15;
      const own=huge(o),k=own?0:cast_?1:Math.min(1,.8/Math.max(.01,d));
      h.marks.push({id:o.id,x:o.x+(h.x-o.x)*k,y:o.y+(h.y-o.y)*k,r,t:wind,T:wind,hurt,far:cast_,own});cast_?cast++:near++;
    }
    for(const m of h.marks){
      if(m.own){const o=here.get(m.id);m.x=o.x;m.y=o.y}
      m.t-=dt;if(m.t>0)continue;s.fx.push({k:"heroBlow",x:m.x,y:m.y,r:m.r,t:0});
      if(Math.hypot(m.x-h.x,m.y-h.y)<=m.r+.12&&harm(s,m.hurt))return;
    }
    h.marks=h.marks.filter(m=>m.t>0);
  }
  // steer: {x,y} up to length 1. Called once after every step of the yard.
  function step(s,steer={x:0,y:0},dt=S.STEP){
    const h=s.hero;if(!h)return;h.px=h.x;h.py=h.y;
    const top=vigour(s);if(top!==h.max){h.hp+=Math.max(0,top-h.max);h.max=top}
    if(h.phase!==s.phase){h.phase=s.phase;if(s.phase==="night"){h.down=false;h.wait=0;if(!h.out)h.hp=h.max;if(h.ready)enter(s)}}
    const w=stage(s);if(h.wait>0)h.wait-=dt;if(h.down&&h.wait<=0){h.down=false;h.hp=h.max;s.events.push(["hero","healed"]);if(h.ready)enter(s)}carry(w,dt);if(s.over){h.out=h.away=false;return}if(!h.out)return;
    if(s.solo&&s.phase==="day"&&!s.foes.length&&!s.spawns.length){leave(s,"dawn");return}
    for(const k of ["rollCd","safe","hurt","just","swing"])if(h[k]>0)h[k]-=dt;
    if(h.roll>0){h.roll-=dt;const v=(h.dash?h.dash.v:h.rush?19:roll.speed)*dt;slide(w,h.rx*v,h.ry*v)}
    else{const n=Math.hypot(steer.x,steer.y);if(n>.05){const k=pace*(1+.15*S.rank(s,"hero2"))*(h.form?spirit.forms[h.form].pace:1)/Math.max(1,n);slide(w,steer.x*k*dt,steer.y*k*dt);h.fx=steer.x/n;h.fy=steer.y/n;h.step+=dt*pace*Math.min(1,n)}else h.step=0}
    h.cd-=dt;if(h.cd<=0&&h.roll<=0)strike(w);
    threaten(w,dt);if(h.out&&typeof siegeArmy!=="undefined")siegeArmy.cross(s);
  }

  // ---- What the other machines are shown -----------------------------------
  const arms=Object.keys(weapons),shapes=["","legend","polar"],kindsOf=["heroCut","heroFist","heroShaft","heroReap","heroQuake","heroRoll","heroJust","heroRush","heroDog","heroRail","heroFrost","heroBolt","heroFlame","heroBall","heroSiren","heroFeed","boom"];
  const num=(v,lo,hi)=>Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):lo,whole=(v,lo,hi)=>Math.round(num(v,lo,hi)),r2=n=>Math.round((n||0)*100)/100;
  // Drawn as if the yard lay on the left bank, like the rest of the picture.
  function picture(s){
    const h=s.hero;if(!h)return 0;const f=h.away?!s.flip:s.flip,x=v=>r2(f?N-1-v:v),d=v=>r2(f?-v:v);
    return [h.out?1:0,x(h.x),r2(h.y),d(h.fx),r2(h.fy),arms.indexOf(h.w),Math.ceil(20*h.hp/h.max),h.who,h.step?1:0,h.orbit>0?1:0,h.siren>0?1:0,h.just>0?1:0,
      h.log.filter(v=>s.t-v[2]<1&&v[3]===h.away).slice(-16).map(([n,e])=>[n,kindsOf.indexOf(e.k),x(e.x),r2(e.y),e.k==="heroBall"?x(e.X):d(e.X),r2(e.Y),r2(f?Math.PI-(e.a||0):e.a),r2(e.r),e.gold?1:0,r2(e.life),e.flip?1:0]),shapes.indexOf(h.form),h.form?r2(h.left/h.full):0,h.away?1:0,Math.max(0,h.there)];
  }
  // Numbers from another machine: every one of them is held to its range, and names come from the lists above.
  function mirror(s,p){
    if(!Array.isArray(p)){s.hero=null;return}
    // Over the river it is drawn, and heard, in the yard it went to: always one of the other side.
    const there=whole(p[16],0,3),land=p[15]&&s.yard?.(there)||null,away=!!land&&land.flip!==s.flip,where=away?land:s;
    const f=where.flip,top=s.g.h,x=v=>{v=num(v,-1,N+BANK);return f?N-1-v:v},d=v=>{v=num(v,-1,1);return f?-v:v},old=s.hero,h=old||Object.assign(create(),{mirror:true,seen:-1}),was=h.out;
    h.out=!!p[0];h.X=x(p[1]);h.Y=num(p[2],-1,top);if(h.away!==away){h.away=away;h.x=h.px=h.X;h.y=h.py=h.Y}h.there=away?there:-1;if(!was||!h.out||Math.hypot(h.X-h.x,h.Y-h.y)>4){h.x=h.px=h.X;h.y=h.py=h.Y}
    h.fx=d(p[3]);h.fy=num(p[4],-1,1);h.w=arms[whole(p[5],0,arms.length-1)];h.max=20;h.hp=whole(p[6],0,20);h.who=whole(p[7],0,3);h.walks=!!p[8];h.orbit=p[9]?1:0;h.siren=p[10]?1:0;h.just=p[11]?1:0;h.form=shapes[whole(p[13],0,2)];h.left=num(p[14],0,1);h.full=1;
    for(const e of Array.isArray(p[12])?p[12].slice(0,16):[]){
      if(!Array.isArray(e))continue;const n=whole(e[0],0,1e9);if(n<=h.seen)continue;h.seen=n;
      const k=kindsOf[whole(e[1],0,kindsOf.length-1)],a=num(e[6],-10,10);
      if(where.fx.length<60)where.fx.push({k,x:x(e[2]),y:num(e[3],-1,top),X:k==="heroBall"?x(e[4]):d(e[4]),Y:k==="heroBall"?num(e[5],-1,top):num(e[5],-1,1),a:f?Math.PI-a:a,r:num(e[7],0,9),gold:!!e[8],flip:!!e[10],life:num(e[9],0,1.1)||.5,t:0});
    }
    s.hero=h;
  }
  // Between two pictures the mirrored foreman walks on to where the last one showed them.
  function glide(s,dt){
    const h=s.hero;if(!h?.mirror||!h.out)return;const k=Math.min(1,dt*7);h.x+=(h.X-h.x)*k;h.y+=(h.Y-h.y)*k;h.px=h.x;h.py=h.y;h.step=h.walks?h.step+dt*pace:0;
  }

  // ---- Pictures ----------------------------------------------------------
  const Z=64,H=Z/2,tau=Math.PI*2;
  // Until the gate has opened the real portrait: a small foreman in a red coat and a fur hat.
  const cloth={k:"#100f1e",h:"#6b4a33",H:"#94694a",r:"#ff4d3d",f:"#f2c49a",F:"#c98d68",c:"#b6332b",C:"#7f2328",g:"#ffd182",b:"#2a2433",w:"#fff9e6"};
  const rows=["....kkkkkk....","...kHHHHHHk...","..kHHHrrHHHk..","..khhhrrhhhk..",".khhhhhhhhhhk.",".khkffffffkhk.",".khffkffkffhk.","..kfffffffFk..","..kkfFFFFfkk..",".kcckffffkcCk.","kcccckggkcccCk","kccccccgccccCk","kfkcccgccccCkk","kFkccccgcccCkf",".kkgggwwggggk.","..kccccccccCk.","..kcccckcccCk.","..kbbbk.kbbbk.","..kbbbk.kbbbk.","..kkkkk.kkkkk."];
  let doll;const paintDoll=()=>{if(doll)return doll;doll=document.createElement("canvas");doll.width=14;doll.height=rows.length;const g=doll.getContext("2d");rows.forEach((r,y)=>[...r].forEach((c,x)=>{if(cloth[c]){g.fillStyle=cloth[c];g.fillRect(x,y,1,1)}}));return doll};
  const stand=(h,soft)=>[(h.px+(h.x-h.px)*soft)*Z+H,(h.py+(h.y-h.py)*soft)*Z+H];
  // Under everybody's feet: the ground about to be struck, and the foreman's own ring.
  function ground(g,s,time){
    const h=s.hero;if(!h?.out)return;
    for(const m of h.marks){
      const x=m.x*Z+H,y=m.y*Z+H,r=m.r*Z,k=1-Math.max(0,m.t)/m.T,late=m.t<=justTime;
      g.globalAlpha=.24;g.fillStyle="#ff2c3c";g.beginPath();g.arc(x,y,r,0,tau);g.fill();g.globalAlpha=.42;g.beginPath();g.arc(x,y,r*k,0,tau);g.fill();
      g.globalAlpha=1;g.strokeStyle="#100f1e";g.lineWidth=7;g.beginPath();g.arc(x,y,r,0,tau);g.stroke();g.strokeStyle=late?"#fff4a8":"#ff6657";g.lineWidth=late?5:3;g.stroke();
    }
  }
  const tile=id=>{const [a,up]=typeof id==="string"?skills[id].art:[id];return typeof a==="number"?resonanceTile(a):skillTile(a,false,!!up)};
  const blade=k=>k==="fist"?skillTile("fist",false,false):weaponTile(k==="sickle"?"scythe":k,false);
  const stamp=(g,c,x,y,w,a=0,flip=false)=>{g.save();g.translate(x,y);g.rotate(a);if(flip)g.scale(1,-1);g.imageSmoothingEnabled=false;g.drawImage(c,-w/2,-w/2,w,w);g.restore()};
  // team: 0 the player's own side, 1 the other. mine: the player's own foreman.
  function body(g,s,time,soft,glow,team=0,mine=true){
    const h=s.hero,[x,y]=stand(h,soft),foot=y+22,spare=h.just>0;
    if(h.siren>0){const k=time*1.2%1;g.strokeStyle="#ffcf5c";g.globalAlpha=.5*(1-k);g.lineWidth=5;g.beginPath();g.arc(x,y,6*Z*k,0,tau);g.stroke();g.globalAlpha=.35;g.lineWidth=3;g.setLineDash([14,12]);g.beginPath();g.arc(x,y,6*Z,0,tau);g.stroke();g.setLineDash([]);g.globalAlpha=1}
    g.fillStyle="#06050e80";g.beginPath();g.ellipse(x,foot,21,8,0,0,tau);g.fill();
    g.strokeStyle="#100f1e";g.lineWidth=6;g.beginPath();g.ellipse(x,foot,26,11,0,0,tau);g.stroke();g.strokeStyle=spare?"#ffd24a":mine?"#7ff5ff":team?"#ff6657":"#8dffb0";g.lineWidth=3;g.stroke();
    if(h.hurt>0&&Math.floor(time*20)%2)g.globalAlpha=.55;
    const face=Math.abs(h.fx)>Math.abs(h.fy)*1.1?h.fx<0?"left":"right":h.fy<0?"back":"front";
    // The commander the player chose; the figures below stand in while that picture is still loading.
    const soul=!!h.form&&spirit?.body(g,h,x,foot,Math.atan2(h.fy,h.fx),time),drawn=soul||typeof siegeAvatar!=="undefined"&&siegeAvatar.walk(g,h.who,{x,foot,face,step:h.step,hurt:h.hurt>.4,team})!==false;
    if(!drawn&&typeof enemyArt!=="undefined"&&enemyArt.player?.image&&typeof drawHeroBody==="function"){
      const main=ctx;g.save();g.translate(x,y-8);g.scale(1.6,1.6);ctx=g;
      try{drawHeroBody({x:0,y:0,face,walkPhase:h.step*3.2%tau,flash:h.hurt>.4?.1:0})}finally{ctx=main;g.restore()}
    }else if(!drawn){
      const c=paintDoll(),bob=h.step?Math.abs(Math.sin(h.step*4))*4:0,k=3.4;g.save();g.translate(x,foot-bob);g.rotate(h.step?Math.sin(h.step*4)*.06:0);if(h.fx<-.1)g.scale(-1,1);g.imageSmoothingEnabled=false;g.drawImage(c,-7*k,-rows.length*k,14*k,rows.length*k);g.restore();
    }
    // The one weapon in hand, swung with every blow.
    if(!soul){const side=h.fx<-.1?-1:1,swing=h.swing>0?(h.swing/.18-.5)*2.4:0;stamp(g,blade(h.w),x+side*24,foot-22-(h.swing>0?6:0),h.w==="fist"?22:36,side<0?Math.PI-(-.35+swing):-.35+swing,side<0)}
    g.globalAlpha=1;
    if(h.orbit>0){
      const r=2.05*Z;g.save();g.globalCompositeOperation="lighter";g.globalAlpha=.13;g.fillStyle="#92ffc6";g.beginPath();g.arc(x,y,r,0,tau);g.fill();g.globalAlpha=.8;g.strokeStyle="#92ffc6";g.lineWidth=4;g.stroke();g.restore();
      for(let n=0;n<5;n++){const a=time*2.6+n*tau/5;stamp(g,skillTile("halo",false,true),x+Math.cos(a)*r,y+Math.sin(a)*r,34);glow(x+Math.cos(a)*r,y+Math.sin(a)*r,70,"#92ffc6",.8)}
    }
    const w=62,t=Math.round(foot-(soul?132:88));g.fillStyle="#100f1e";g.fillRect(x-w/2-2,t-2,w+4,15);g.fillStyle=h.hp<h.max*.35?"#ff4d3d":"#6fe07a";g.fillRect(x-w/2,t,Math.ceil(w*h.hp/h.max),7);
    if(mine)g.fillStyle=h.rollCd>0?"#6d6880":"#7ff5ff",g.fillRect(x-w/2,t+8,Math.ceil(w*(1-Math.max(0,h.rollCd)/roll.rest)),3);
    if(h.form)spirit.clock(g,h,x,t+13,w);
    glow(x,y-10,150,spare?"#ffd060":"#ffe9c8",spare?.9:.5);
  }
  // Returns true when the effect was one of the foreman's.
  function effect(g,e,o,glow){
    if(!e.k.startsWith("hero"))return !!spirit?.effect(g,e,o,glow);
    const x=e.x*Z+H,y=e.y*Z+H,main=e.gold?"#ffd24a":"#bff4ff",hot=e.gold?"#fffbd0":"#ffffff",add=fn=>{g.save();g.globalCompositeOperation="lighter";fn();g.restore()},a=Math.max(0,1-e.t/.26);
    if(e.k==="heroCut"||e.k==="heroReap"||e.k==="heroFist"){
      if(!a)return true;const all=e.k==="heroReap",r=e.r*Z*.86,span=all?tau*.94:e.k==="heroFist"?1.3:2.5,turn=(1-a)*(all?3:.9)*(e.flip?-1:1);
      add(()=>{g.lineCap="round";for(const [q,w,c,l] of [[1,26,main,.35],[.95,13,main,.75],[.92,5,hot,1]]){g.globalAlpha=a*l;g.strokeStyle=c;g.lineWidth=w*a+1;g.beginPath();g.arc(x,y,r*q,e.a-span/2+turn,e.a+span/2+turn);g.stroke()}});glow(x+Math.cos(e.a)*r*.6,y+Math.sin(e.a)*r*.6,110,main,a);
    }else if(e.k==="heroShaft"){
      if(!a)return true;const u=Math.cos(e.a),v=Math.sin(e.a),l=e.r*Z,k=Math.min(1,e.t/.09),b=y-10;
      add(()=>{for(const [w,c,q] of [[14,main,.3],[6,main,.8],[2.5,hot,1]]){g.globalAlpha=a*q;g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x+u*l*Math.max(0,k-.6),b+v*l*Math.max(0,k-.6));g.lineTo(x+u*l*k,b+v*l*k);g.stroke()}});glow(x+u*l*k,b+v*l*k,80,main,a);
    }else if(e.k==="heroQuake"||e.k==="heroBlow"){
      const mine=e.k==="heroQuake",q=Math.max(0,1-e.t/.4),r=e.r*Z*(.45+.6*Math.min(1,e.t/.22)),c=mine?main:"#ff5a48";if(!q)return true;
      add(()=>{g.globalAlpha=q*.3;g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill();g.globalAlpha=q;g.strokeStyle=c;g.lineWidth=(mine?14:7)*q+1;g.beginPath();g.arc(x,y,r,0,tau);g.stroke();if(mine){g.strokeStyle=hot;g.lineWidth=4*q;for(let n=0;n<8;n++){const b=n*tau/8+.3;g.beginPath();g.moveTo(x+Math.cos(b)*r*.3,y+Math.sin(b)*r*.3);g.lineTo(x+Math.cos(b)*r,y+Math.sin(b)*r);g.stroke()}}});if(mine)glow(x,y,150,c,q);
    }else if(e.k==="heroRoll"){
      if(!a)return true;add(()=>{for(let n=-2;n<3;n++){const u=x-e.Y*n*9,v=y+e.X*n*9;g.globalAlpha=a*.8;g.strokeStyle=n%2?"#5cfaff":"#fffbe1";g.lineWidth=4;g.beginPath();g.moveTo(u,v);g.lineTo(u+e.X*150*(1-a*.4),v+e.Y*150*(1-a*.4));g.stroke()}});
    }else if(e.k==="heroJust"){
      const q=Math.max(0,1-e.t/.5);add(()=>{for(const k of [1,.7]){g.globalAlpha=q;g.strokeStyle=k===1?"#ffd24a":"#fffbd0";g.lineWidth=10*q*k+1;g.beginPath();g.arc(x,y,(1-q)*205*k+24,0,tau);g.stroke()}});glow(x,y,240,"#ffd24a",q);
    }
    else drawSkill(g,e,x,y,glow,add);
    return true;
  }
  const jag=(g,x,y,u,v,w)=>{g.beginPath();g.moveTo(x,y);for(let n=1;n<7;n++)g.lineTo(x+(u-x)*n/7+(Math.random()-.5)*w,y+(v-y)*n/7+(Math.random()-.5)*w*.4);g.lineTo(u,v)};
  function drawSkill(g,e,x,y,glow,add){
    const k=Math.min(1,e.t/(e.life||.5)),q=1-k,r=(e.r||1)*Z;
    if(e.k==="heroRush"){
      const u=e.X*4.9*Z,v=e.Y*4.9*Z;add(()=>{g.lineCap="round";for(const [w,c,l] of [[70,"#ff5a48",.25],[34,"#ffb050",.45],[10,"#fffbd0",1]]){g.globalAlpha=q*l;g.strokeStyle=c;g.lineWidth=w*q+1;g.beginPath();g.moveTo(x+u*k*.8,y+v*k*.8);g.lineTo(x+u*Math.min(1,k*2.4),y+v*Math.min(1,k*2.4));g.stroke()}});
      const p=Math.min(1,k*2.4);g.globalAlpha=q;stamp(g,tile("rush"),x+u*p,y+v*p,76,Math.atan2(v,u)+Math.PI/4);g.globalAlpha=1;glow(x+u*p,y+v*p,160,"#ff9050",q);
    }else if(e.k==="heroBall"){
      const u=e.X*Z+H,v=e.Y*Z+H,p=Math.min(1,k*1.15),a=x+(u-x)*p,b=y+(v-y)*p-Math.sin(p*Math.PI)*34;add(()=>{g.globalAlpha=q*.7;g.strokeStyle="#ffd873";g.lineWidth=12*q+1;g.lineCap="round";g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()});stamp(g,tile("ball"),a,b,58,k*7);if(p===1)glow(u,v,110,"#ffd873",q*4);
    }else if(e.k==="heroDog"){
      const l=e.t*11*Z,u=Math.cos(e.a),v=Math.sin(e.a),a=x+u*l,b=y+v*l-Math.abs(Math.sin(e.t*20))*16;g.fillStyle="#06050e70";g.beginPath();g.ellipse(a,y+v*l+24,24,8,0,0,tau);g.fill();
      add(()=>{g.lineCap="round";for(let n=-1;n<2;n++){g.globalAlpha=.5;g.strokeStyle=n?"#ffb241":"#fffbd0";g.lineWidth=5;g.beginPath();g.moveTo(a-u*36-v*n*14,b-v*36+u*n*14);g.lineTo(a-u*110-v*n*14,b-v*110+u*n*14);g.stroke()}});
      g.globalAlpha=Math.min(1,q*5);g.save();g.translate(a,b);if(u<0)g.scale(-1,1);g.imageSmoothingEnabled=false;g.drawImage(tile("dogs"),-34,-34,68,68);g.restore();g.globalAlpha=1;glow(a,b,110,"#ffb241",.8);
    }else if(e.k==="heroRail"){
      const l=Math.min(10,e.t*18)*Z,a=Math.min(1,q*3);
      for(let n=0;n<4;n++){const c=n*Math.PI/2,u=Math.round(Math.cos(c)),v=Math.round(Math.sin(c));
        add(()=>{for(const d of [-16,16])for(const [w,col,m] of [[9,"#2b66f4",.4],[3,"#cfeaff",.9]]){g.globalAlpha=a*m;g.strokeStyle=col;g.lineWidth=w;jag(g,x-v*d,y+u*d,x+u*l-v*d,y+v*l+u*d,16);g.stroke()}});
        if(l<10*Z){stamp(g,resonanceTile(3),x+u*l,y+v*l,92,c,n===2);glow(x+u*l,y+v*l,190,"#ffdb64",1)}}
    }else if(e.k==="heroFrost"){
      const p=Math.min(1,k*3);add(()=>{g.globalAlpha=q*.35;g.fillStyle="#76eaff";g.beginPath();g.arc(x,y,r*p,0,tau);g.fill();g.globalAlpha=q;g.strokeStyle="#e8ffff";g.lineWidth=9*q+1;g.stroke();
        for(let n=0;n<12;n++){const a=n*tau/12,d=r*p*(n%2?.94:.7);g.globalAlpha=q;g.fillStyle=n%2?"#76eaff":"#e8ffff";g.save();g.translate(x+Math.cos(a)*d,y+Math.sin(a)*d);g.rotate(a);g.beginPath();g.moveTo(26,0);g.lineTo(0,9);g.lineTo(-20,0);g.lineTo(0,-9);g.fill();g.restore()}});
      g.globalAlpha=q;stamp(g,skillTile("cold",false,true),x,y-60*k,84);g.globalAlpha=1;glow(x,y,r*2,"#76eaff",q);
    }else if(e.k==="heroBolt"){
      add(()=>{for(const [w,c,m] of [[18,"#2b66f4",.45],[8,"#86d8fb",.9],[3,"#ffffff",1]]){g.globalAlpha=q*m;g.strokeStyle=c;g.lineWidth=w*q+1;jag(g,x+20,y-300,x,y,56);g.stroke()}g.globalAlpha=q;g.fillStyle="#bfe8ff";g.beginPath();g.ellipse(x,y,46*k+12,20*k+6,0,0,tau);g.fill()});glow(x,y,170,"#80c0ff",q);
    }else if(e.k==="heroFlame"){
      const p=Math.min(1,k*2.6);add(()=>{for(const [m,c,l] of [[1,"#ff4a20",.45],[.72,"#ff9a40",.55],[.4,"#fff4a8",.8]]){g.globalAlpha=q*l;g.fillStyle=c;g.beginPath();g.arc(x,y,r*p*m,0,tau);g.fill()}g.strokeStyle="#ffe678";g.globalAlpha=q;g.lineWidth=8*q+1;g.beginPath();g.arc(x,y,r*p*1.05,0,tau);g.stroke();
        for(let n=0;n<10;n++){const a=n*tau/10+k,d=r*(.4+p*.8);g.fillStyle=n%2?"#ff843b":"#ffd873";g.fillRect(x+Math.cos(a)*d-6,y+Math.sin(a)*d-40*k-6,12*q+2,12*q+2)}});
      g.globalAlpha=Math.min(1,q*2);stamp(g,skillTile("fire",false,true),x,y-90*(1-p)-8,132);g.globalAlpha=1;glow(x,y,r*2.6,"#ff843b",q);
    }else if(e.k==="heroSiren"||e.k==="heroFeed"){
      const feed=e.k==="heroFeed",c=feed?"#7dffa0":"#ffcf5c";add(()=>{for(const m of [1,.66]){g.globalAlpha=q*m;g.strokeStyle=c;g.lineWidth=11*q+1;g.beginPath();g.arc(x,y,r*k*m,0,tau);g.stroke()}
        if(feed)for(let n=0;n<9;n++){const a=n*2.4,d=r*.18*(1+n%4);g.globalAlpha=q;g.fillStyle="#b8ffcb";const u=x+Math.cos(a)*d,v=y+Math.sin(a)*d-70*k;g.fillRect(u-3,v-10,6,20);g.fillRect(u-10,v-3,20,6)}});
      g.globalAlpha=q;stamp(g,tile(feed?"ration":"siren"),x,y-70-40*k,72);g.globalAlpha=1;glow(x,y,240,c,q);
    }
  }
  return {home,season,stage,sizeOf,harm,join,tools:{hit,show,slide,living,reachOf,crowd,facing},get spirit(){return spirit},artsOf:h=>h.form?spirit.forms[h.form].arts:h.skills,downTime,art:id=>skills[id]||spirit.arts[id],icon:id=>skills[id]?tile(id):spirit.icon(id),weapons,skills,slots,usual,cleanSkills,owns,arm,cast,tile,blade,picture,mirror,glide,create,clean,enter,leave,can,dodge,step,ground,body,effect,roll,might};
})();
