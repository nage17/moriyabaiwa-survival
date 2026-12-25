"use strict";
// 工区対抗戦, 2-on-2: what partners send each other, the signals on the map, and how a machine partner answers.
// Rules only: no drawing, no DOM, no network.
const siegeMate=(()=>{
  const S=siege,{N,C,X,Y}=S;
  const goods={ore:{name:"ジェム",icon:"ore",most:5000},rice:{name:"米",icon:"riceSack",most:300},shell:{name:"砲弾",icon:"shells",most:400,gun:"cannon"},round:{name:"銃弾",icon:"rounds",most:1500,gun:"gun"}};
  // spot: needs a place on the map. want: asks for goods.
  const signals={
    guard:{name:"ここを守って",icon:"shield",spot:true,ink:"#54c8f0"},
    strike:{name:"ここを攻めて",icon:"camp",spot:true,ink:"#ff7a54"},
    look:{name:"ここを見て",icon:"look",spot:true,ink:"#ffd24a"},
    ore:{name:"ジェムがほしい",icon:"ore",want:true,ink:"#ec7cf0"},
    rice:{name:"米がほしい",icon:"riceSack",want:true,ink:"#f7ebc8"},
    ammo:{name:"弾がほしい",icon:"shells",want:true,ink:"#ffa32e"}
  };
  // Stamps say something at once, without a place.
  const stamps={
    go:{name:"攻めて！",ink:"#ff7a54"},hold:{name:"守って！",ink:"#54c8f0"},help:{name:"助けて！",ink:"#ff6657"},now:{name:"今だ！",ink:"#ffd24a"},wait:{name:"待って！",ink:"#ffa88a"},
    nice:{name:"ナイス！",ink:"#ffe08a"},ok:{name:"了解！",ink:"#8dffb0"},no:{name:"むり！",ink:"#c9a4ff"},thanks:{name:"ありがとう",ink:"#ff9cb0"},sorry:{name:"ごめん！",ink:"#94dffa"}
  };
  const longest=60;
  const travel=4,rest=5;           // seconds on the way, and between two loads of one foreman
  const guns=(s,k)=>s.b.filter(b=>b&&b.k===goods[k].gun&&!b.raise&&S.linked(s,b.i));

  // What a yard could give away now. Towers keep half of a full load for themselves.
  const extra=b=>Math.max(0,Math.floor(b.ammo-S.cap(b)/2));
  const spare=(s,k)=>s.over?0:Math.min(goods[k].most,goods[k].gun?guns(s,k).reduce((n,b)=>n+extra(b),0):Math.floor(s[k]));
  // What the partner sees of a yard: gems, rice, room for shells and rounds, and how many of its towers are empty.
  const space=b=>Math.max(0,S.cap(b)-b.ammo-b.due);
  const supply=s=>[Math.floor(s.ore),Math.floor(s.rice),...["shell","round"].map(k=>Math.floor(guns(s,k).reduce((n,b)=>n+space(b),0))),...["shell","round"].map(k=>guns(s,k).filter(b=>b.ammo<=0).length)];
  const nothing=[0,0,0,0,0,0];
  const room=(w,k)=>k==="ore"?Infinity:k==="rice"?Math.max(0,300-w[1]):w[k==="shell"?2:3];

  // Takes up to n out of a yard and says how much really left.
  function give(s,k,n){
    if(!goods[k]||s.over||s.free)return 0;n=Math.min(Math.floor(n)||0,spare(s,k));if(n<=0)return 0;
    if(!goods[k].gun)s[k]-=n;
    else{
      // Every tower gives the same share, the last ones make up for the rounding.
      const list=guns(s,k),all=list.reduce((v,b)=>v+extra(b),0);let left=n;
      for(const b of list){const v=Math.min(left,Math.floor(extra(b)*n/all));b.ammo-=v;left-=v}
      for(const b of list){const v=Math.min(left,extra(b));b.ammo-=v;left-=v}
    }
    s.tally.given=(s.tally.given||0)+1;return n;
  }
  // A load has arrived: ammunition goes to the emptiest towers first.
  function accept(s,k,n){
    if(s.over||!goods[k])return 0;
    if(k==="ore"){s.ore+=n;return n}
    if(k==="rice"){const v=Math.min(n,Math.max(0,300-s.rice));s.rice+=v;return v}
    let left=n;const list=guns(s,k).sort((a,b)=>a.ammo/S.cap(a)-b.ammo/S.cap(b));
    // Up to the same mark for all, then whatever is left from the emptiest on.
    for(const part of [.5,1])for(const b of list){const v=Math.min(left,Math.max(0,Math.floor(S.cap(b)*part-b.ammo)));b.ammo+=v;left-=v}
    return n-left;
  }

  // From another machine: only known names and numbers in range.
  const num=(v,lo,hi)=>Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):lo;
  const own=(o,k)=>typeof k==="string"&&Object.hasOwn(o,k);
  const cleanLoad=m=>own(goods,m?.k)&&Number.isFinite(m.n)&&m.n>=1?{k:m.k,n:Math.floor(num(m.n,1,goods[m.k].most))}:null;
  const cleanSign=m=>own(signals,m?.k)?{k:m.k,x:num(m.x,0,N*2+S.BANK),y:num(m.y,0,N*2)}:null;
  const cleanStamp=k=>own(stamps,k)?k:"";
  // One line of plain text: no control marks, nothing that turns the writing round, no pile of accents.
  const cleanText=v=>typeof v==="string"?Array.from(v.slice(0,400).normalize("NFC").replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Co}\p{Cs}]/gu," ").replace(/(\p{M}{2})\p{M}+/gu,"$1").replace(/\s+/g," ").trim()).slice(0,longest).join(""):"";
  const cleanSupply=w=>nothing.map((_,i)=>Math.floor(num(Array.isArray(w)?w[i]:0,0,1e7)));

  // ---- The machine as a partner ------------------------------------------
  // me: its yard {s,ai,oy}, w: supply of the partner, health: 0 to 1, act: {send(k,n), sign(k,x,y), stamp(k)}
  const mind=ai=>ai.mate||={wait:3,gave:-99,asked:-99,said:-99,order:null};
  const strongEnough=s=>s.hp>s.max*.35;
  function ammo(me,w,act){
    let n=0;for(const k of ["shell","round"]){const v=Math.min(spare(me.s,k),room(w,k),k==="shell"?80:300);if(v>=(k==="shell"?8:26))n+=act.send(k,v)}return n;
  }
  // A signal from its partner.
  function answer(me,m,w,act){
    const {s,ai}=me,q=mind(ai),say=k=>act.stamp(k);if(s.over)return;
    const share=(k,part,least)=>{const v=Math.floor(spare(s,k)*part);return v>=least?act.send(k,v):0};
    if(m.k==="look")return;
    if(m.k==="ore"||m.k==="rice"||m.k==="ammo"){
      if(s.t-q.gave<12||!strongEnough(s))return say("no");
      const n=m.k==="ammo"?ammo(me,w,act):m.k==="ore"?share("ore",.5,40):room(w,"rice")>=5?share("rice",.5,5):0;
      if(n)q.gave=s.t;return say(n?"ok":"no");
    }
    if(m.k==="strike"||m.x>N){q.order={row:m.y-me.oy,until:s.t+60};return say("ok")}
    // Hold this place: in its own yard with towers, in the partner's with supplies.
    if(m.y>=me.oy&&m.y<me.oy+s.g.h){s.heed={x:m.x-.5,y:m.y-me.oy-.5,until:s.t+60};ai.goal=null;return say("ok")}
    if(s.t-q.gave<12||!strongEnough(s))return say("no");
    const n=ammo(me,w,act)+share("ore",.3,40);if(n)q.gave=s.t;say(n?"ok":"no");
  }
  // A stamp from its partner. at: the middle of the partner's yard.
  function reply(me,k,w,act,at){
    const {s,ai}=me,q=mind(ai);if(s.over)return;
    if(k==="go"||k==="now"){s.halt=0;q.order={row:s.g.cy,until:s.t+60,now:k==="now"};act.stamp("ok")}
    else if(k==="wait"){q.order=null;s.halt=s.t+45;act.stamp("ok")}
    else if(k==="hold"){q.order=null;s.heed={x:C,y:s.g.cy,until:s.t+60};ai.goal=null;act.stamp("ok")}
    else if(k==="help")answer(me,{k:"guard",x:C+.5,y:at},w,act);
  }
  // Goods from a person have arrived.
  function thank(me,act){const {s,ai}=me,q=mind(ai);if(s.over||s.t-(q.thanked??-99)<20)return;q.thanked=s.t;act.stamp("thanks")}
  // Now and then, without being asked. person: the partner is a human, so it is worth talking.
  function think(me,w,health,person,act,dt){
    const {s,ai}=me,q=mind(ai);if(s.over||(q.wait-=dt)>0)return;q.wait=1.5;
    if(q.order){
      if(s.t>q.order.until)q.order=null;
      else if(!S.prep(s)&&S.stocked(s)+S.stocked(s,"chief")>=(q.order.now?1:Math.min(4,S.room(s)))&&S.stocked(s)){
        const g=s.spans.reduce((a,r,n)=>Math.abs(r-q.order.row)<Math.abs(s.spans[a]-q.order.row)?n:a,0);
        S.launch(s,{gates:[g],form:"line"});ai.since=s.t;q.order=null;
      }
    }
    // A beginner only helps when asked.
    if(ai.level!=="easy"&&strongEnough(s)&&s.t-q.gave>40){
      if(w[4]>=2&&spare(s,"shell")>=24||w[5]>=2&&spare(s,"round")>=80){if(ammo(me,w,act))q.gave=s.t}
      else if(health<.45&&health<s.hp/s.max&&s.ore>200){if(act.send("ore",Math.floor(s.ore*.35)))q.gave=s.t}
    }
    if(!person||s.t-q.said<50)return;
    const v=supply(s),tell=(k)=>{q.said=s.t;act.sign(k,C+.5,me.oy+s.g.cy+.5)};
    if(s.hp<s.max*.5&&s.foes.length)tell("guard");else if(v[4]+v[5]>=3&&s.foes.length)tell("ammo");
  }
  return {goods,signals,stamps,longest,cleanStamp,cleanText,reply,thank,travel,rest,spare,supply,nothing,room,give,accept,cleanLoad,cleanSign,cleanSupply,answer,think};
})();
