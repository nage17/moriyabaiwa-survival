"use strict";
// 工区対抗戦: screen, controls and the match itself.
const siegeGame=(()=>{
  const E=siegeEvo,S=siege,A=siegeArt,F=siegeHero,M=siegeMate,R=siegeArmy,{Z,ink}=A,{N,X,Y,BANK}=S,H=Z/2,FAR=N+BANK,DOT=4;
  const K=siegeKeys,saveKey="soviet-siege-1",yardKey="soviet-siege-solo",names=["第一工区","第二工区","第七工区","第八工区"];
  const tools=Object.values(S.groups).flat(),about=k=>S.kinds[k]||S.powers[k];
  const shelves={Q:"守り",W:"採掘",E:"工場",R:"支援"},brief={mine:"採掘機",altar:"ボス召喚",raid:"砲撃",feast:"炊き出し"};
  const make=(tag,cls="",text="")=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
  const put=(n,k,v)=>{if(typeof n[k]==="string")v=String(v);else if(k==="hidden")v=!!v;if(n[k]!==v)n[k]=v},attr=(n,k,v)=>{if(n.getAttribute(k)!==v)n.setAttribute(k,v)};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  // tool: what the next press builds ("" = nothing). chosen: the building whose panel is open.
  // lane: the group of the rack whose number keys are live. wand: a kind of upgrade that goes to every building pressed.
  let lane="",wand="",tell=false,unfold=false,turnStudy=0;
  let match=null,dom=null,tool="",cur=-1,aimed=false,chosen=-1,ranges=0,last=0,clock=0,noticeUntil=0,look=2,goal=null,desk=false,plan=null,bulk=false,shelf="W",shopping=false,aiding=false,page="say",flagging="",bare=false,mass=false,clearing=false,box=null,branch="",held=new Set(),dpr=1,hudAt=0,soft=1,tired=0;
  const cam={x:0,y:0,z:1};
  // Sizes in dots. The player's own yard always lies on the left bank; in a pair it is the upper or the lower half.
  const wide=()=>(match?.solo===false?N+FAR:N)*Z,tall=()=>(match?.rows||N)*Z,myTop=()=>match?.my.oy||0,core=()=>match.me.g.core;
  // tap: how many taps of a finger build. wide: the stock shows what comes in and goes out as well.
  let bag={wins:{},pairs:{},best:{},taught:false,look:null,rest:5,tap:2,wide:null,skills:[...F.usual]};
  // span: how many of the short nights of before make one night now; "before" keeps the old records as they were.
  // Nights held are remembered apart for every length of the preparation.
  const mark=(map,hard,rest)=>map+hard+(S.restOf(rest)===5?"":"-"+rest);
  try{
    const v=JSON.parse(localStorage.getItem(saveKey))||{};
    bag.look=[-1,0,1,2,3].includes(v.look)?v.look:null;for(const id in siegeAI.levels){bag.wins[id]=Math.max(0,Math.floor(Number(v.wins?.[id])||0));bag.pairs[id]=Math.max(0,Math.floor(Number(v.pairs?.[id])||0))}
    for(let m=0;m<S.maps.length;m++)for(const h in S.hardness)for(const r of S.rests){const k=mark(m,h,r);bag.best[k]=Math.max(0,Math.floor(Number(v.best?.[k])||0));if(v.span!==S.ages&&bag.best[k])bag.best[k]=Math.max(1,Math.round(bag.best[k]/S.ages))}
    if(v.span!==S.ages)bag.before=v.best;else bag.before=v.before;
    bag.taught=!!v.trained;bag.tap=v.tap===1?1:2;bag.wide=typeof v.wide==="boolean"?v.wide:null;bag.rest=S.restOf(v.rest);bag.mix=v.mix===true;bag.weapon=F.weapons[v.weapon]?v.weapon:"";bag.skills=F.cleanSkills(v.skills);
  }catch{}
  const store=()=>{try{localStorage.setItem(saveKey,JSON.stringify({look:bag.look,tap:bag.tap,wide:bag.wide??undefined,rest:bag.rest,mix:bag.mix,wins:bag.wins,pairs:bag.pairs,best:bag.best,span:S.ages,before:bag.before,taught:true,trained:bag.taught,weapon:bag.weapon||undefined,skills:bag.skills}))}catch{}};
  const kept=()=>{try{const t=localStorage.getItem(yardKey);return t?S.load(t):null}catch{return null}};
  const keep=s=>{try{s?localStorage.setItem(yardKey,S.save(s)):localStorage.removeItem(yardKey)}catch{}};
  const padOn=()=>typeof gamepad!=="undefined"&&gamepad.on,coarse=matchMedia("(pointer: coarse)"),touch=()=>coarse.matches;
  const play=(id,how)=>siegeSound.play(id,how);
  // How a plot of that yard sounds from where the view stands.
  const ear=(y,[a,b])=>{
    const w=dom.view.width/cam.z/2,h=dom.view.height/cam.z/2,x=((a+y.ox)*Z+H-cam.x)/w,v=((b+y.oy)*Z+H-cam.y)/h,out=Math.max(0,Math.abs(x)-1,Math.abs(v)-1);
    return {pan:x,near:Math.max(0,1-out*1.4)};
  };

  // ---- Screen ------------------------------------------------------------
  function picture(k,team=0,cls=""){
    const c=A.copy(k,team,make("canvas",cls));c.setAttribute("aria-hidden","true");return c;
  }
  // What a yard owns: its name, and its picture unless it is drawn here.
  const goods={ore:["ジェム","ore"],rice:["米","riceSack"],rp:["研究点","rp"],volt:["電力","volt"],stone:["石"],coal:["石炭"],shell:["砲弾"],round:["銃弾"]};
  function lump(k){
    const c=make("canvas"),g=c.getContext("2d"),r=(col,...l)=>{g.fillStyle=col;for(const [x,y,w,h] of l)g.fillRect(x,y,w,h)};c.width=c.height=24;c.setAttribute("aria-hidden","true");
    if(k==="stone"||k==="coal"){const [a,b,d]=k==="stone"?["#7d7888","#c4c0b8","#f6f3e6"]:["#1c2234","#4a5674","#a9bcd8"];r(k==="coal"?"#8493b0":ink,[7,3,10,18],[3,7,18,14],[5,5,14,16]);r(a,[8,4,8,16],[4,8,16,12],[6,6,12,14]);r(b,[8,5,7,8],[5,9,9,6]);r(d,[9,6,4,2],[6,10,3,2],[15,14,3,2])}
    else if(k==="shell"){r(ink,[8,1,8,22],[6,5,12,18]);r("#d8452f",[9,3,6,5],[7,6,10,9]);r("#ff9a6c",[9,5,2,9]);r("#d9a14a",[7,15,10,3]);r("#8a5a24",[7,18,10,4])}
    else for(const x of [2,9,16]){r(ink,[x,4,6,18]);r("#f5bb7e",[x+1,6,4,6],[x+2,5,2,1]);r("#d9a14a",[x+1,12,4,8]);r("#ffe8b8",[x+1,7,1,12])}
    return c;
  }
  // The four groups on a phone: a pick, a factory, a sword and a set square, like tools on a belt.
  function crest(key){
    const c=make("canvas"),g=c.getContext("2d"),r=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};c.width=c.height=24;c.setAttribute("aria-hidden","true");
    const slant=(col,x,y,n,w)=>{for(let k=0;k<n;k++)r(col,x+k,y-k,w,w)};
    if(key==="W"){slant(ink,1,20,15,4);slant("#8a5a24",2,20,14,2);slant("#d9a14a",2,20,14,1);
      r(ink,5,0,13,6);r(ink,15,2,6,6);r(ink,18,5,6,13);r("#aeb9c8",6,1,11,4);r("#aeb9c8",15,3,5,5);r("#aeb9c8",19,7,4,10);r("#f2f6fa",7,1,9,1);r("#f2f6fa",16,3,3,1);r("#6d7a8c",19,14,3,3)}
    else if(key==="E"){r(ink,15,0,7,14);r("#8b98a8",16,1,5,12);r("#d3dbe4",16,1,2,12);for(const x of [1,6,11])for(let k=0;k<6;k++)r(ink,x-1,7+k,k+2,7);r(ink,0,12,24,11);for(const x of [1,6,11])for(let k=0;k<5;k++)r("#ffd667",x,8+k,k+1,6);r("#f5b52e",1,13,22,9);r("#ffd667",1,13,22,2);for(const x of [3,8,13])r("#7a4a16",x,17,3,3);r("#7a4a16",18,16,4,6)}
    else if(key==="Q"){slant(ink,7,14,13,5);r(ink,19,0,5,5);slant("#aeb9c8",8,14,13,3);slant("#f7fafc",8,14,13,1);r("#f7fafc",20,1,3,3);slant(ink,0,22,6,3);slant("#8a5a24",1,21,5,2);for(let k=0;k<8;k++)r(ink,3+k,10+k,4,4);for(let k=0;k<8;k++)r("#f5a21e",4+k,11+k,2,2);r("#ffe678",4,11,2,2)}
    else{for(let k=0;k<20;k++)r(ink,1,1+k,k+4,4);for(let k=0;k<17;k++)r("#ffd667",2,3+k,k+2,2);r("#ffd667",2,19,18,3);for(let k=0;k<6;k++)r(ink,6,11+k,k+2,2);for(let k=0;k<4;k++)r("#30384a",7,13+k,k+1,1);for(const y of [7,11,15])r("#8a5a24",2,y,2,1);slant(ink,12,10,9,4);slant("#e9eef4",13,10,8,2);slant("#ff6657",20,3,2,2)}
    return c;
  }
  // The size of the window is asked once, not in every picture: asking makes the browser lay out the page.
  let roomyStock=null;const wideStock=()=>bag.wide??(roomyStock??=innerWidth>=1000&&innerHeight>=540);window.addEventListener("resize",()=>{roomyStock=null});
  let over="";
  function push(text,cls,fn,first=false){const b=make("button",cls,text);b.type="button";b.onclick=fn;if(first)b.dataset.first="";return b}
  function screen(){
    if(dom)return dom;
    const root=make("dialog");root.id="siege";root.setAttribute("aria-label","工区対抗戦");
    const view=make("canvas","sg-view");view.setAttribute("aria-label","工区の地図");
    // Top right: gems and research points. Top left: everything else. Pressing either shows or hides what comes in and goes out.
    const stock=make("button","sg-stock"),main=make("button","sg-main"),stat={};for(const b of [stock,main]){b.type="button";b.onclick=()=>{bag.wide=!wideStock();store();play("tap");b.blur();hudAt=0}}
    for(const [k,[name,pic]] of Object.entries(goods)){
      const row=make("span"),n=make("b"),made=make("i"),used=make("i"),net=make("small");row.dataset.k=k;row.title=name;row.append(pic?picture(pic):lump(k),n,made,used,net);(k==="ore"||k==="rp"?main:stock).append(row);stat[k]={row,n,made,used,net}}
    // Top middle: both headquarters and the clock
    const side=tag=>{const d=make("div","sg-side"),rows=[0,1].map(()=>{const r=make("div","sg-hq"),b=make("b"),v=make("span"),p=make("progress"),t=make("div");t.append(b,v);r.append(t,p);d.append(r);return {r,b,v,p}});d.dataset.tag=tag;return {d,rows}};
    const me=side("自軍"),foe=side("敵軍"),top=make("div","sg-top"),mid=make("div","sg-mid"),night=make("b"),timer=make("span"),span=make("progress"),squad=make("div","sg-squad");
    me.d.classList.add("me");foe.d.classList.add("foe");span.setAttribute("aria-hidden","true");mid.append(night,timer,span);top.append(me.d,mid,foe.d,squad);
    // The edges, one place for each kind of button: left what to read, right the clock, below left the chosen building.
    const chip=(icon,name,label,key,fn,cls="")=>{const b=make("button","sg-chip "+cls);b.type="button";b.append(typeof icon==="string"?picture(icon):icon,make("span","",name),K.cap(key));b.title=label;b.setAttribute("aria-label",label);b.onclick=()=>{fn();b.blur()};return b};
    const sign=draw=>{const c=make("canvas"),g=c.getContext("2d");c.width=c.height=24;c.setAttribute("aria-hidden","true");for(const [col,o] of [[ink,1],["#fff9e6",0]]){g.fillStyle=col;draw((x,y,w,h)=>o?g.fillRect(x-1,y-1,w+2,h+2):g.fillRect(x,y,w,h))}return c};
    const play1=(r,x)=>{for(let n=0;n<8;n++)r(x+n,4+n,2,16-n*2)},arrow=(r,x,y)=>{for(let n=0;n<6;n++)r(x+5-n,y+n,2+n*2,1);r(x+4,y+6,4,9)};
    const words=(r,x,y,rows)=>rows.forEach((row,j)=>[...row].forEach((c,i)=>{if(c==="#")r(x+i,y+j,1,1)}));
    // Bottom left: what can be done to the chosen building, or, with none chosen, to every building pressed next.
    const glyph={M:"#.########.##.#",A:".#.#.#####.##.#",X:"#.##.#.#.#.##.#",L:"#..#..#..#..###",E:"####..##.#..###",Q:"####.##.####..#","+":"....#.###.#....","1":".#.##..#..#.###","0":"####.##.##.####"},spell=(r,x,y,w)=>[...w].forEach((c,n)=>words(r,x+n*4,y,glyph[c].match(/.../g)));
    const pad=make("div","sg-pad"),doing={};pad.setAttribute("role","group");pad.setAttribute("aria-label","強化と撤去");
    for(const [id,name,label,key,draw] of [["up","強化","1段階強化","up",r=>arrow(r,6,4)],["most","10段階","10段階まで続けて強化","most",r=>{arrow(r,0,6);spell(r,12,2,"+10")}],["all","同じ種類","同じ種類をすべて1段階強化","all",r=>{arrow(r,0,6);spell(r,12,2,"ALL")}],["even","そろえる","同じ種類のレベルをそろえる","even",r=>{arrow(r,0,6);spell(r,14,2,"EQ")}],["out","撤去","撤去","out",r=>{r(5,6,14,2);r(9,3,6,2);r(6,9,12,12)}]]){
      const b=doing[id]=chip(sign(draw),name,label,key,()=>wave(id));b.dataset.id=id;b.cost=make("i");b.append(b.cost);pad.append(b)}
    const speeds=make("div","sg-speed"),speed=[chip(sign(r=>{r(6,4,4,16);r(14,4,4,16)}),"停止","一時停止","stop",()=>setSpeed(match?.speed?0:match?.was||1)),chip(sign(r=>play1(r,8)),"等速","普通の速さ","",()=>setSpeed(1)),chip(sign(r=>{play1(r,3);play1(r,12)}),"早送り","早送り","fast",()=>faster())];
    const fast=make("b","sg-times");speed[2].append(fast);speeds.append(...speed);
    const stop=chip("gear","メニュー","メニュー","menu",()=>pause(),"sg-gear");
    const map=make("canvas","sg-map");map.setAttribute("aria-label","全体図");
    const zoomer=make("div","sg-zoom");zoomer.append(push("＋","sg-small",()=>zoom(1)),push("－","sg-small",()=>zoom(-1)));zoomer.firstChild.setAttribute("aria-label","拡大");zoomer.lastChild.setAttribute("aria-label","縮小");
    const corner=make("div","sg-corner");zoomer.append(K.cap("home"));zoomer.lastChild.hidden=true;corner.append(map,zoomer);const right=make("div","sg-right");
    const side2=make("div","sg-left"),study=chip("rp","研究","研究","study",()=>research()),supply=chip("ore","生産","生産の一覧","ledger",()=>ledger()),aim=chip("cannon","射程","塔の射程、施設の稼働を表示","ranges",()=>overlay()),spy=chip("look","敵陣","相手の拠点へ","visit",()=>visit()),gather=chip(emblem("army",3),"指揮","軍、攻め、守りの部隊に命令する","sortie",()=>sortie(!desk)),mate=chip(sign(r=>{for(const x of [3,13]){r(x+2,4,5,5);r(x,11,9,3);r(x+1,14,7,6)}r(11,12,3,2)}),"味方","味方への連絡と助け合い","say",()=>allies(!aiding)),call=chip("lamp","夜へ","夜を呼ぶ","night",()=>{if(match&&!match.net&&!match.done){S.hurry(match.me);play("raid",.1)}});
    const reserve=make("i","sg-forces");for(const k of S.roleNames){const n=make("b");n.dataset.role=k;reserve.append(n)}gather.append(reserve);gather.classList.add("sg-lead");
    const fight=chip(sign(r=>{for(let n=0;n<13;n++)r(17-n,4+n,3,3);r(3,12,3,3);r(6,15,3,3);r(9,18,3,3);r(2,19,4,3)}),"出陣","自分で出陣する","fight",()=>muscle(),"sg-fight");
    side2.append(study,fight,gather,mate,supply,aim,spy);speeds.append(call);
    // While the foreman is out a finger steers on the map; the roll has a button of its own.
    const evade=push("","sg-evade",()=>{});evade.append(make("b","","回避"));evade.hidden=true;evade.addEventListener("pointerdown",e=>{e.preventDefault();roll()});
    // The three skills: a key each, or a button each around the roll.
    const arts=make("div","sg-arts");arts.hidden=true;for(let n=0;n<F.slots;n++){const b=push("","",()=>{});b.append(make("i"),K.cap("skill"+(n+1)),make("b"));b.addEventListener("pointerdown",e=>{e.preventDefault();unleash(n)});arts.append(b)}
    // The warlords that can be let in, once they have been studied.
    const souls=make("div","sg-souls");souls.hidden=true;for(const [n,[id,f]] of Object.entries(siegeSpirit.forms).entries()){const b=push("","",()=>{});b.dataset.id=id;b.title=f.name+"を憑依させる";b.setAttribute("aria-label",b.title);b.append(make("i"),K.cap("soul"+(n+1)),make("b"),make("span","","憑依"));b.addEventListener("pointerdown",e=>{e.preventDefault();possess(id)});souls.append(b)}
    // In the field the rack makes way for the orders: four for the army, and one that sends the attackers off.
    const army=make("div","sg-army");army.hidden=true;army.setAttribute("role","group");army.setAttribute("aria-label","軍への命令");
    {const b=push("","sg-rally",()=>rally());b.title="攻めの部隊を、今すぐ相手の工区へ出撃させる";b.append(make("b"),make("span"),K.cap("rally"));army.append(b);for(const [n,[id,o]] of Object.entries(R.orders).entries()){const b=push("","sg-order",()=>command(id));b.dataset.id=id;b.title=o.note;b.setAttribute("aria-label",o.name+"命令");b.append(make("b","",o.name),make("span","","命令"),K.cap("order"+n));army.append(b)}army.append(make("p","sg-duty"))}
    const stick=make("div","sg-stick");stick.append(make("i"));stick.hidden=true;stick.setAttribute("aria-hidden","true");
    // Online with a partner: the microphone, and a mark that lights up while the partner talks.
    const mike=make("div","sg-voice"),mic=chip(sign(r=>{r(9,2,6,11);r(5,9,2,5);r(17,9,2,5);r(6,14,3,2);r(15,14,3,2);r(8,15,8,2);r(11,17,2,3);r(7,20,10,2)}),"マイク","マイク（味方だけに聞こえる）","mic",()=>siegeVoice.mic()),heard=make("span","sg-heard","味方の声");mike.append(mic,heard);mike.hidden=true;
    const talk=make("div","sg-talk");talk.setAttribute("role","log");talk.setAttribute("aria-label","味方との連絡");
    const alarms=make("div","sg-alarms");alarms.setAttribute("role","group");alarms.setAttribute("aria-label","困っている施設");
    // Bottom middle: everything that can be built, in four groups
    const wipe=make("button","sg-wipe"),rise=make("button","sg-wipe sg-rise"),dock=make("div","sg-dock"),rack=make("div","sg-tools"),keys=new Map();rack.setAttribute("role","group");rack.setAttribute("aria-label","建てるもの");
    // On a small screen one group shows at a time, and these tabs turn the page.
    const tabs=make("div","sg-tabs");
    for(const [key,list] of Object.entries(S.groups)){
      const box=make("div","sg-group"),row=make("div"),tab=push("","",()=>{shop(shopping&&shelf===key?"":key);tab.blur()});box.dataset.key=key;tab.dataset.key=key;tab.append(crest(key),make("span","",shelves[key]),make("i"));tab.setAttribute("aria-label",shelves[key]+"の施設を選ぶ");tabs.append(tab);
      for(const [n,k] of list.entries()){
        const b=make("button"),cost=make("small"),many=make("i"),lock=make("span","sg-lock"),note=make("span","sg-word",about(k).note);b.type="button";note.hidden=true;b.append(picture(k),make("b","",brief[k]||about(k).name),cost,many,make("kbd","",String(n+1)),lock,note,make("u","","?"));
        if(S.kinds[k])cost.dataset.gem="";b.setAttribute("aria-label",about(k).name);b.dataset.k=k;
        b.onclick=e=>{if(b.dragged){b.dragged=false;return}if(shopping&&(e.target.localName==="u"||!note.hidden)){note.hidden=!note.hidden;play("tap");return}if(k==="feast"){shop("");spend(k)}else if(S.kinds[k]&&match&&!S.open(match.me,k))research([S.kinds[k].any||S.kinds[k].need].flat()[0]);else{select(tool===k?"":k);play("pick")}};
        b.onpointerenter=e=>{if(e.pointerType==="mouse")over=k};b.onpointerleave=()=>{if(over===k)over=""};dragOut(b,k);row.append(b);keys.set(k,{b,cost,many,lock})}
      if(key==="R"){wipe.type="button";wipe.append(sign(r=>{for(let n=0;n<15;n++){r(4+n,4+n,3,3);r(18-n,4+n,3,3)}}),make("b","","撤去"),make("small","","まとめて"));wipe.setAttribute("aria-label","まとめて撤去");wipe.title="囲んだ施設をまとめて撤去";wipe.onclick=()=>{shop("");sweep(!clearing);wipe.blur()};
        rise.type="button";rise.append(sign(r=>arrow(r,6,4)),make("b","","強化"),make("small","","続けて"));rise.setAttribute("aria-label","押した施設を続けて強化");rise.onclick=()=>{shop("");wave("up");rise.blur()};row.append(rise,wipe)}
      const cap=make("h3","",shelves[key]);cap.append(K.cap("group"+key));box.append(row,cap);rack.append(box);
    }
    const aisle=make("header","sg-aisle");aisle.append(make("h3"),push("×","sg-close",()=>shop("")));aisle.lastChild.setAttribute("aria-label","閉じる");rack.prepend(aisle);
    const more=make("div","sg-more"),info=make("div","sg-info"),title=make("b"),text=make("span"),drop=push("やめる","tool",()=>{select("");choose(-1)}),pact=make("div","sg-desk sg-mate");info.append(title,text,more,drop);
    const plot=make("div","sg-plot");plot.hidden=true;plot.setAttribute("role","group");dock.append(info,tabs,rack);
    const board=make("div","sg-desk");board.hidden=true;board.setAttribute("role","group");board.setAttribute("aria-label","指揮");
    pact.hidden=true;pact.setAttribute("role","group");pact.setAttribute("aria-label","味方と助け合う");
    const show=make("div","sg-show");show.hidden=true;
    const notice=make("p","sg-notice"),flag=make("p","sg-flag","停止中　建設と強化はできます");notice.setAttribute("role","status");const versus=make("div","sg-versus");notice.hidden=flag.hidden=versus.hidden=true;
    right.append(main,corner,alarms,talk);root.append(view,show,make("div","sg-veil"),right,stock,top,side2,pad,speeds,mike,stop,flag,dock,plot,board,pact,versus,notice,stick,evade,arts,souls,army);A.then(()=>draw());
    const sheet=make("dialog");sheet.id="siege-sheet";
    document.body.append(root,sheet);
    root.addEventListener("cancel",e=>{e.preventDefault();if(match&&!sheet.open)back()});
    sheet.addEventListener("cancel",e=>{e.preventDefault();sheet.escape?.()});
    sheet.addEventListener("click",e=>{if(e.target===sheet&&sheet.light)sheet.escape?.()});
    dom={root,sheet,view,stock,main,pad,doing,wipe,rise,more,g:view.getContext("2d",{alpha:false}),stat,me,foe,night,timer,span,squad,alarms,tabs,speeds,speed,fast,map,m:map.getContext("2d"),study,fight,evade,arts,souls,army,stick,aim,spy,gather,reserve,board,mate,pact,mike,mic,talk,call,keys,rack,info,title,text,drop,plot,notice,flag,dock,versus,show};
    new ResizeObserver(fit).observe(root);new ResizeObserver(()=>{dom.low=dock.offsetHeight}).observe(dock);
    bindPointer(view);bindMap(map);turn(shelf);return dom;
  }
  function turn(key){shelf=key;dom.rack.firstChild.firstChild.textContent=shelves[key];for(const b of dom.tabs.children)b.setAttribute("aria-pressed",String(shopping&&b.dataset.key===key));for(const b of dom.rack.children)b.classList.toggle("open",b.dataset.key===key)}
  // On a phone a group opens over the whole screen, and closes once something has been taken from it.
  function shop(key){
    const on=!!key;if(!on&&!shopping)return;if(on){select("");choose(-1);sortie(false);allies(false)}
    shopping=on;dom.root.dataset.shop=String(on);for(const n of dom.rack.querySelectorAll(".sg-word"))n.hidden=true;turn(key||shelf);dom.rack.scrollTop=0;hudAt=0;play("tap");
  }
  // Dots always land on whole screen dots, so the steps are whole numbers.
  const steps=()=>[.25,.375,.5,.625,.75,1,1.25,1.5,1.75,2,2.5,3,4].filter(z=>{const cell=z*Z/dpr;return cell>=26&&cell<=232});
  function fit(){
    if(!dom?.root.open)return;landed();
    const w=dom.root.clientWidth,h=dom.root.clientHeight;if(w<10||h<10)return;roomyStock=null;
    // Beyond two dots per point, or on a very large screen, more dots cost a lot and show nothing.
    // 低 draws few dots, so that at the usual size one dot of the art is one dot of the canvas; the browser enlarges the rest.
    const old=dpr,[most,dots]=bare?[.6,.3e6*thin]:[[Math.min(w,h)<560?.8:.7,.55e6],[1.5,2.6e6],[2,4.2e6],[3,8.3e6]][look];// 最大 is drawn finer than an ordinary screen, and the browser brings it down: smooth edges without a blur.
    const own=window.devicePixelRatio||1,fine=look>2&&siegeHD.pack&&siegeLux.works?Math.max(1.5,own):own;dpr=Math.min(fine,most,Math.max(look?1:bare?.4:.5,Math.sqrt(dots/(w*h))));if(old!==dpr&&!cam.fresh)cam.fresh=cam.z*Z/old;
    dom.view.width=Math.round(w*dpr);dom.view.height=Math.round(h*dpr);
    if(!steps().includes(cam.z)||cam.fresh){const want=cam.fresh>1?cam.fresh:!look?bare?92:Z/dpr:Math.min(w,h)<560?80:116;goal=null;cam.z=steps().reduce((a,z)=>Math.abs(z*Z/dpr-want)<Math.abs(a*Z/dpr-want)?z:a);cam.fresh=false}
    hold();draw();
  }
  // Any plot, up to the corners of the map, can be brought to the middle of the screen.
  function hold(){cam.x=clamp(cam.x,0,wide());cam.y=clamp(cam.y,0,tall())}
  function zoom(dir,cx,cy){
    if(!dom)return;landed();const list=steps(),from=goal?.z??cam.z,n=clamp(list.indexOf(from)+dir,0,list.length-1),z=list[n]??from;if(z===from)return;
    const w=dom.view.width,h=dom.view.height,px=cx==null?w/2:cx*dpr,py=cy==null?h/2:cy*dpr,wx=cam.x+(px-w/2)/cam.z,wy=cam.y+(py-h/2)/cam.z;
    goal={z,wx,wy,px,py};
  }
  // The picture glides to its new size instead of jumping, and the plot under the pointer stays where it is.
  function glide(dt){
    if(!goal)return;const {z,wx,wy,px,py}=goal,k=1-Math.exp(-dt*16);cam.z=Math.abs(cam.z/z-1)<.012?z:cam.z*Math.pow(z/cam.z,k);
    cam.x=wx-(px-dom.view.width/2)/cam.z;cam.y=wy-(py-dom.view.height/2)/cam.z;hold();if(cam.z===z)goal=null;
  }
  const origin=()=>[Math.round(dom.view.width/2-cam.x*cam.z),Math.round(dom.view.height/2-cam.y*cam.z)];
  function pointAt(x,y){const r=dom.view.getBoundingClientRect(),[ox,oy]=origin();return [((x-r.left)*dpr-ox)/cam.z/Z,((y-r.top)*dpr-oy)/cam.z/Z-myTop()]}
  function cellAt(x,y){const [a,b]=pointAt(x,y).map(Math.floor);return match.me.g.inside(a,b)?S.at(a,b):-1}
  // What a press means to touch. Buildings stand taller than their plot and barrels reach past it, so those parts count as well.
  function pick(x,y,slack=0){
    const i=cellAt(x,y);if(tool||match.me.b[i]||match.me.g.inCore(i))return i;
    const [px,py]=pointAt(x,y),s=match.me,cx=S.C+.5,cy=s.g.cy+.5;let best=i,near=1e9;
    for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){
      const a=Math.floor(px)+dx,b=Math.floor(py)+dy;if(!s.g.inside(a,b))continue;const o=s.b[S.at(a,b)];if(!o)continue;
      const u=px-a-.5,v=py-b-.5,gun=A.turrets[o.k]!=null,side=(gun?.72:.5)+slack,up=(gun?.95:o.k==="relay"?1.3:.85)+slack;
      if(Math.abs(u)<side&&v>-up&&v<.5+slack){const d=Math.hypot(u,v+.2);if(d<near){near=d;best=o.i}}
    }
    return best===i&&Math.abs(px-cx)<1.5&&py<cy&&py>cy-2.4?s.g.core:best;
  }
  function bridgeAt(x,y){const [a,b]=pointAt(x,y),s=match.me;return match.solo||s.over||a<N-.3||a>FAR+.3?-1:s.spans.findIndex(r=>Math.abs(b-r-.4)<1.2)}
  function centre(i,soft){goal=null;const x=X(i)*Z+H,y=(Y(i)+myTop())*Z+H;if(soft){
      // Follow a cursor only when it nears the edge.
      const w=dom.view.width/cam.z*.3,h=dom.view.height/cam.z*.24;cam.x=clamp(cam.x,x-w,x+w);cam.y=clamp(cam.y,y-h,y+h)}else{cam.x=x;cam.y=y}hold()}

  function panel({title,tag="",body=[],light=false,escape=null,kind=""}){
    const {sheet}=screen(),head=make("header");head.append(make("i","star"),make("div"));
    if(tag)head.lastChild.append(make("small","",tag));head.lastChild.append(make("h2","",title));
    sheet.dataset.kind=kind;sheet.light=light;sheet.escape=escape;sheet.replaceChildren(head,...body);
    if(!sheet.open)sheet.showModal();
    held.clear();(sheet.querySelector("[data-first]")||sheet.querySelector("button"))?.focus();sheet.scrollTop=0;
  }
  function shut(){dom.sheet.close();dom.sheet.dataset.kind="";last=performance.now()}

  // ---- Before the match --------------------------------------------------
  let pickMap=0,pickHard="normal",pickPair=false,pickCpu="normal";
  // How long the quiet before the first night lasts. Every row on the screen shows the same choice.
  function quiet(then){
    const row=make("div","sg-row sg-rest"),show=()=>{for(const b of dom.sheet.querySelectorAll(".sg-rest button"))b.setAttribute("aria-pressed",String(+b.dataset.id===bag.rest))};
    row.setAttribute("role","group");row.setAttribute("aria-label","準備時間");
    for(const n of S.rests){const b=push(n+"分","tool",()=>{bag.rest=n;store();show();then?.()});b.dataset.id=n;b.setAttribute("aria-pressed",String(n===bag.rest));row.append(b)}
    return row;
  }
  // How much is drawn: the same row in the menu of a match and before it.
  // A tablet with little memory starts at 低. 最小 is -1: 低 with still scenery (see "Still scenery"), for those who choose it.
  const looks=["最小","低","中","高","最大"],feeble=()=>touch()&&(navigator.deviceMemory||8)<=4,usual=()=>{const n=bag.look??(feeble()?0:touch()?1:2);return n===3&&!["ready","open"].includes(siegeHD.state)?2:n};
  function quality(){
    const all=make("div","sg-quality"),row=make("div","sg-row five sg-look"),more=make("div","sg-hd");let asked=false;
    const now=()=>match?bare?-1:look:usual(),mark=()=>[...row.children].forEach((b,n)=>b.setAttribute("aria-pressed",String(n-1===now())));
    row.setAttribute("role","group");row.setAttribute("aria-label","画質");
    looks.forEach((t,at)=>{const n=at-1,b=push("","tool",()=>{asked=n===3;if(n<3||["ready","open"].includes(siegeHD.state))setLook(n);mark();show()});b.append(make("span","",t),make("small","",["止まる時に","古い端末向け","光と影あり","すべて表示","立体の光と影"][at]));b.setAttribute("aria-label","画質"+t);row.append(b)});
    // The files for 最大 are fetched only when the player says so. The match goes on meanwhile.
    const say=make("p"),bar=make("progress"),keys=make("div","sg-hdkeys");say.setAttribute("role","status");bar.max=siegeHD.total;more.append(say,bar,keys);let shown="";
    function show(){
      if(shown&&!all.isConnected){siegeHD.hear.delete(show);return}
      const {state,got,left,total,size}=siegeHD,busy=state==="loading",here=state==="ready"||state==="open";mark();
      more.hidden=!(busy||asked||bag.look===3||here&&now()===3);bar.hidden=!busy;bar.value=got;
      const text=busy?"ダウンロード中　"+size(got)+" / "+size(total)+"。このまま遊べます":here?siegeHD.home?"超高画質の素材を使えます。立体の光と影は、公開ページで遊ぶ時だけ付きます":"超高画質の素材（"+size(total)+"）は"+(siegeHD.kept?"この端末に保存済みです":"保存できないため、ページを閉じると消えます"):(state==="error"?siegeHD.home?"素材のファイルを読めません":"途中で止まりました。続きから始められます":left<total&&left?"残りの素材（"+size(left)+"）をダウンロードすると、「最大」になります":"超高画質の素材は、ほしい人だけのダウンロードです。新しめのパソコンやタブレット向けで、通信量は"+size(total)+"です");
      if(say.textContent!==text)say.textContent=text;
      if(shown!==state){
        const had=keys.contains(document.activeElement);shown=state;keys.replaceChildren(...busy?[push("取り消す","tool",()=>siegeHD.cancel())]:here?siegeHD.home?[]:[push("素材を削除","tool",()=>{if(look===3||bag.look===3)setLook(touch()?1:2);asked=true;siegeHD.drop()})]:siegeHD.home?[]:[push(state==="error"?"続きをダウンロード":"ダウンロード "+size(left),"primary",()=>getHD())]);if(had)(keys.querySelector("button")||row.lastChild).focus();
      }
    }
    siegeHD.hear.add(show);show();shown||="none";all.append(row,more);return all;
  }
  async function getHD(){if(await siegeHD.fetchAll()){setLook(3);siegeHD.tell();if(match)say("超高画質の素材がそろいました",4)}}
  // What a player sets for themselves before a match. The lobby and the waiting room both show it.
  function gear(){const box=make("div","sg-own");box.append(make("h3","","司令官アバター"),siegeAvatar.picker(),make("h3","","画質（自分の画面だけ）"),quality());if(touch())box.append(make("h3","","施設の置き方"),taps());return box}
  // How a finger builds: at once, or after a look at the plan.
  function taps(){
    const row=make("div","sg-row two sg-look"),mark=()=>[...row.children].forEach((b,n)=>b.setAttribute("aria-pressed",String(n+1===bag.tap)));row.setAttribute("role","group");row.setAttribute("aria-label","施設の置き方");
    for(const [t,note] of [["1回タップ","すぐに置く"],["2回タップ","場所を見てから置く"]]){const b=push("","tool",()=>{bag.tap=[...row.children].indexOf(b)+1;store();mark()});b.append(make("span","",t),make("small","",note));row.append(b)}mark();return row;
  }
  // The waiting room. Everybody gathers here and the match begins when the host says so.
  function hall(host,two,code){
    const seats=make("div","sg-seats"),state=make("p","sg-state"),rules=make("div","sg-own"),pace=make("b"),out=()=>{siegeNet.close();lobby()};
    state.setAttribute("role","status");seats.dataset.pair=String(two);
    const key=make("div","sg-code"),copy=push("コピー","tool",()=>{const done=ok=>{copy.textContent=ok?"コピー済み":"できません";setTimeout(()=>{copy.textContent="コピー"},1600)};if(navigator.clipboard)navigator.clipboard.writeText(code).then(()=>done(true),()=>done(false));else done(false)});
    key.append(make("small","","部屋コード"),make("output","",code),copy);
    const start=push("開始","primary sg-go",()=>{start.disabled=true;state.textContent="始めています…";siegeNet.deal(pickCpu)}),level=make("div","sg-row"),strength=make("h3","","空いた席のCPUの強さ");
    const now=push("ランダムに分ける","tool",()=>siegeNet.mix());
    if(host){
      const mark=()=>[...level.children].forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.id===pickCpu)));
      for(const [id,t] of [["easy","新米"],["normal","熟練"],["hard","鬼"]]){const b=push(t,"tool",()=>{pickCpu=id;mark()});b.dataset.id=id;level.append(b)}
      mark();rules.append(make("h3","","準備時間"),quiet(siegeNet.tell));if(two){
        const each=push("","tool",()=>{bag.mix=!bag.mix;store();lots()}),lots=()=>{each.textContent="毎試合まぜる　"+(bag.mix?"ON":"OFF");each.setAttribute("aria-pressed",String(!!bag.mix))};lots();
        const row=make("div","sg-row two");row.append(now,each);rules.append(make("h3","","チーム分け"),row,strength,level);
      }
    }else{const line=make("p","sg-pace");line.append("準備時間　",pace);rules.append(line);if(two)rules.append(push("席をかえる","tool",()=>siegeNet.send({t:"seat"})))}
    const own=gear();own.prepend(medals.plate());
    panel({title:two?"2対2の待合室":"1対1の待合室",tag:host?"コードを友だちに伝えて、そろったら開始":"部屋の主が開始すると始まります",kind:"room",escape:out,body:[key,seats,state,rules,own,...(host?[start]:[]),push("部屋を出る","tool",out)]});
    let had=1;
    return (who,seat,tags=[],rest=bag.rest)=>{
      const list=two?[0,2,1,3]:[0,2],here=list.filter(n=>who[n]).length;
      seats.replaceChildren(...list.map(n=>{
        const b=make("div","sg-seat");b.dataset.side=n>>1;b.dataset.me=String(n===seat);b.dataset.empty=String(!who[n]);
        b.append(make("small","",(n>>1?"青組":"赤組")+(two?n&1?"・下":"・上":"")+(n===seat?"・あなた":n?"":"・部屋の主")),...(who[n]?[siegeAvatar.portrait(tags[n]?.avatar,n>>1)]:[]),who[n]?medals.badge(tags[n],"名前なし"):make("span","sg-vacant",two?"参加待ち（CPU）":"参加待ち"));return b;
      }));
      const full=here===list.length;pace.textContent=rest+"分";start.disabled=now.disabled=here<2;start.textContent=two&&!full&&here>1?"開始（空いた席はCPU）":"開始";strength.hidden=level.hidden=full;
      state.dataset.full=String(host&&full);state.textContent=!host?"部屋の主が開始するのを待っています。":full?"全員そろいました。「開始」で始まります。":here<2?"参加を待っています…　"+here+" / "+list.length+"人":"あと"+(list.length-here)+"人入れます。今のまま始めると、空いた席はCPUが戦います。";
      if(here>had)play("ready");had=here;
    };
  }
  function lobby(message=""){
    screen();
    const away=()=>{siegeNet.close();shut();document.getElementById("siege-open")?.focus()};
    const head=(k,t,note)=>{const d=make("div","sg-head");d.append(picture(k),make("b","",t),make("span","",note));return d};
    const saved=kept(),solo=make("section");solo.append(head("cannon","ソロ防衛","毎晩来る敵から、本部を何夜守れるか"));
    if(saved){const s=saved,b=push("","primary",()=>resume(),true);b.append(make("span","","続きから"),make("small","",s.free?S.maps[s.style].name+"・自由建設":S.maps[s.style].name+"・"+S.hardness[s.hard].name+"・第"+s.night+"夜"));solo.append(b)}
    solo.append(make("p","sg-tale","地図は3種類、難しさは3段階。途中で保存して、また再開できます。"));
    solo.append(push(saved?"新しく始める":"始める",saved?"tool":"primary",()=>setup(),!saved));
    const cpu=make("section");cpu.append(head("camp","CPU戦","敵を召喚して攻め、相手の本部を壊せば勝ち"));
    const kind=make("div","sg-row two"),row=make("div","sg-row"),shown=()=>{[...kind.children].forEach((b,n)=>b.setAttribute("aria-pressed",String(!!n===pickPair)));[...row.children].forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.id===pickCpu)));[...row.children].forEach(b=>b.lastChild.textContent=((pickPair?bag.pairs:bag.wins)[b.dataset.id]||0)+"勝")};
    for(const [two,t,note] of [[false,"1対1","縦に長い地図"],[true,"2対2","CPUの味方と組む"]]){const b=push("","tool",()=>{pickPair=two;shown()});b.append(make("span","",t),make("small","",note));kind.append(b)}
    for(const [id,l] of Object.entries(siegeAI.levels)){const b=push("","tool",()=>{pickCpu=id;shown()});b.dataset.id=id;b.append(make("span","",{easy:"新米",normal:"熟練",hard:"鬼"}[id]),make("small"));b.setAttribute("aria-label",l.name);row.append(b)}
    shown();cpu.append(make("h3","","人数"),kind,make("h3","","相手の強さ"),row,make("h3","","準備時間"),quiet(),push("対戦を始める","primary",()=>begin({level:pickCpu,pair:pickPair,rest:bag.rest})));
    const net=make("section");net.append(head("relay","オンライン対戦","部屋コードを友だちに伝えて始める"));
    const code=make("input");code.placeholder="8桁の部屋コード";code.maxLength=8;code.autocomplete="off";code.setAttribute("aria-label","部屋コード");code.setAttribute("autocapitalize","characters");
    const status=make("p","sg-status",message);status.setAttribute("role","status");
    const room=push("1対1の部屋を作る","tool",()=>link(true,false)),room2=push("2対2の部屋を作る","tool",()=>link(true,true)),join=push("参加する","tool",()=>link(false)),field=make("div","sg-row two net");field.append(room,room2,code,join);
    net.append(medals.plate(),field,status);
    const lock=on=>{for(const b of [room,room2,join])b.disabled=on};let place=null;
    const handlers={
      code:text=>{place=hall(true,handlers.two,text);siegeNet.tell()},
      room:(who,seat,two,tags,rest)=>{if(!match)(place||=hall(false,two,code.value.trim().toUpperCase()))(who,seat,tags,rest)},
      rest:()=>bag.rest,mixed:()=>bag.mix,
      start:go=>begin({...go,net:true}),
      message:hear,gone:seat=>fallen(seat,true),
      lost:why=>{if(match?.net)cut(why);else if(place)lobby(why);else{lock(false);status.textContent=why}}
    };
    function link(host,two){
      lock(true);handlers.two=two;status.textContent="接続しています…";
      siegeNet.open(host,code.value,handlers,two).catch(()=>{siegeNet.close();lock(false);status.textContent="接続できませんでした。"});
    }
    code.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();link(false)}};
    panel({title:"工区対抗戦",tag:"掘って、つないで、守って、攻め込む",kind:"lobby",escape:away,body:[solo,cpu,net,gear(),...(touch()?[]:[push("キー設定","tool sg-shut",()=>keyboard(lobby))]),push("閉じる","tool sg-shut",away)]});
    if(message)status.scrollIntoView({block:"center"});
  }
  function setup(){
    const maps=make("div","sg-maps"),hard=make("div","sg-row"),best=make("p","sg-best");
    const show=()=>{[...maps.children].forEach((b,n)=>b.setAttribute("aria-pressed",String(n===pickMap)));[...hard.children].forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.id===pickHard)));const v=bag.best[mark(pickMap,pickHard,bag.rest)];best.textContent=v?"最高記録　"+v+"夜":"まだ記録がありません"};
    S.maps.forEach((m,n)=>{const b=push("","tool",()=>{pickMap=n;show()}),c=make("canvas");c.width=c.height=N*3;chart(c.getContext("2d"),S.create(n*7+5,{map:n,solo:true}),3);const t=make("span");t.append(make("b","",m.name),make("small","",m.note));b.append(c,t);maps.append(b)});
    for(const [id,h] of Object.entries(S.hardness)){const b=push(h.name,"tool",()=>{pickHard=id;show()});b.dataset.id=id;hard.append(b)}
    const start=free=>{if(kept()&&!start.sure){start.sure=true;best.textContent="続きのデータは消えます。よければ、もう一度押してください。";return}keep(null);begin({solo:true,map:pickMap,hard:pickHard,free,rest:bag.rest})};
    const go=make("div","sg-row two");go.append(push("ソロ防衛を始める","primary",()=>start(false),true),push("自由建設（資源無限）","tool",()=>start(true)));
    show();panel({title:"ソロ防衛",tag:"地図と難しさを選ぶ",kind:"setup",escape:()=>lobby(),body:[maps,hard,make("h3","","準備時間"),quiet(show),best,go,push("戻る","tool",()=>lobby())]});
  }
  function resume(){const s=kept();if(s){const moved=s.moved;delete s.moved;begin({solo:true,yard:s});if(moved)say("マスが大きくなったので、建てた施設の代金をジェムで全額戻しました。新しい戦場に建て直してください",9)}else lobby("続きのデータを読めませんでした。")}

  // seat: 0 and 1 are one side (upper, lower), 2 and 3 the other. A 1-on-1 uses 0 and 2.
  function begin({level="",seed=1+Math.floor(Math.random()*9e8),solo=false,map=seed%S.maps.length,hard="normal",free=false,yard=null,pair=false,net=false,seat=0,who=[1,0,0,0],tags=[],rest=5}){
    const d=screen(),side=seat>>1,seats=solo?[0]:pair?[0,1,2,3]:[0,2],host=!net||siegeNet.host;
    const yards=seats.map(n=>{
      const team=n>>1===side?0:1,flip=team===1,kind=n===seat?"me":net&&(!host||who[n])?"net":"cpu";
      const s=n===seat&&yard||S.create(seed,{map,hard,solo,free,flip,tall:!solo&&!pair,side:pair?(n&1)+1:0,rest});if(kind==="net")s.mirror=true;
      return {seat:n,s,team,kind,ox:team?FAR:0,oy:pair?(n&1)*N:0,ai:kind==="cpu"&&host?siegeAI.create(level||"normal",seed+n*77+Math.floor(Math.random()*1e6)):null,name:"",fell:Infinity};
    });
    for(const [n,y] of [...yards].sort((a,b)=>a.team-b.team||a.oy-b.oy).entries()){y.tag=y.kind==="me"?medals.tag():y.kind==="net"?tags[y.seat]:null;y.name=y.tag?.name||names[y.team*2+(y.oy?1:0)]}
    const my=yards.find(y=>y.seat===seat);
    match={yards,my,me:my.s,seed:my.s.seed,level,solo,net,host,pair,who,rows:solo||yard?N:N*2,start:performance.now(),steps:0,sentPic:0,heard:performance.now(),watched:!!pair,done:false,speed:1};
    for(const y of yards)if(!solo)y.s.rivals=yards.filter(o=>o.team!==y.team&&(!pair||o.oy===y.oy)).map(o=>o.s);
    for(const y of yards)y.s.yard=n=>yards.find(o=>o.seat===n)?.s;
    my.s.hero=F.clean(my.s.hero);my.s.hero.skills=[...bag.skills];my.s.hero.who=typeof siegeAvatar==="undefined"?0:siegeAvatar.mine;F.arm(my.s,bag.weapon);stickAt=null;d.stick.hidden=true;
    cur=my.s.g.core;aimed=false;chosen=-1;wand="";shopping=false;d.root.dataset.shop=d.root.dataset.chosen="false";turn(shelf);desk=false;plan={view:"attack",more:false,fine:false};d.board.hidden=d.pact.hidden=true;aiding=false;flagging="";match.flights=[];match.flags=[];match.loaded=-99;match.flagged=0;match.stamps=new Map();match.said=[];d.talk.replaceChildren();ranges=0;over="";clock=0;last=performance.now();bits.length=0;cam.fresh=true;fall=null;centre(cur);
    d.root.dataset.mode=solo?"solo":net?"net":"cpu";d.root.dataset.pair=String(pair);d.plot.hidden=true;d.map.width=(solo?N:N+FAR)*DOT;d.map.height=match.rows*DOT;d.squad.dataset.v="";
    for(const [box,team] of [[d.me,0],[d.foe,1]])box.rows.forEach((r,n)=>{r.y=yards.filter(y=>y.team===team).sort((a,b)=>a.oy-b.oy)[n];r.r.hidden=!r.y;if(r.y)r.p.setAttribute("aria-label",r.y.name+"の本部の体力")});
    if(d.sheet.open)shut();
    if(!d.root.open)d.root.showModal();
    document.activeElement?.blur?.();
    setLook(usual(),false);tired=0;siege.live=true;siegeMusic.reset();if(typeof syncMusic==="function")syncMusic();
    select("");fit();centre(cur);say(yard?"第"+my.s.night+"夜から再開":net?"対戦開始":solo?free?"自由建設":S.maps[my.s.style].name+"の防衛、開始":siegeAI.levels[level].name+(pair?"2人との2対2、開始":"との勝負、開始"),1.8);play("start");
    d.versus.hidden=!net;if(net){d.versus.replaceChildren(faces(0),make("strong","","対"),faces(1));match.greet=setTimeout(()=>{d.versus.hidden=true},2500)}
    connect();
    clearInterval(match.beat);if(net)match.beat=setInterval(online,50);
    requestAnimationFrame(loop);
  }
  // Both sides with their names and titles, before an online match and after it.
  function faces(team){const n=make("div");n.dataset.side=team;for(const y of match.yards.filter(y=>y.team===team)){if(y.tag)n.append(siegeAvatar.portrait(y.tag.avatar,team));n.append(medals.badge(y.tag,y.kind==="cpu"||match.net&&!match.host&&!match.who[y.seat]?"CPU":y.name))}return n}
  function leave(){
    if(match){clearInterval(match.beat);clearTimeout(match.ending);clearTimeout(match.greet);match.done=true}
    if(match?.net){siegeNet.send({t:"quit"});siegeNet.close()}
    match=null;dress();siege.live=false;held.clear();dom.sheet.close();dom.root.close();
    if(typeof syncMusic==="function")syncMusic();
    document.getElementById("siege-open")?.focus();
  }

  // ---- Running -----------------------------------------------------------
  const waiting=()=>!match||dom.sheet.open;
  function faster(){if(match&&fighting()){say("出陣中は、早送りできません",1.6);return}if(match)setSpeed(match.speed>=2?match.speed===3?1:3:2)}
  function setSpeed(n){if(!match||match.net)return;if(n)match.was=n;match.speed=n;play("tap")}
  // Whoever a yard's summons march against: the yard straight across, or its partner once that one has fallen.
  const target=y=>{const list=match.yards.filter(o=>o.team!==y.team&&o.fell===Infinity);return list.find(o=>o.oy===y.oy)||list[0]};
  function advance(){
    const m=match;
    for(const y of m.yards){if(y.kind==="net"||y.fell<Infinity)continue;if(y.ai)siegeAI.think(y.s,y.ai,target(y)?.s,S.STEP);for(const f of y.s.foes){f.px=f.x;f.py=f.y}for(const f of y.s.out){f.px=f.x;f.py=f.y}for(const f of y.s.men){f.px=f.x;f.py=f.y}S.step(y.s);if(y===m.my&&y.s.hero){across(y);F.step(y.s,steer());R.drill(y.s,S.STEP)}if(m.pair&&y.ai)mateThink(y)}
    m.turns=(m.turns||0)+1;if(!m.solo&&m.turns%3===0)raids();if(m.pair)deliver();drain();
  }
  // The yard behind the bridges. When it changes, whoever was in the old one stands at the bridge again.
  function across(y){
    const s=y.s,t=match.solo||s.over?null:target(y)||null;if((t?.s||null)!==(s.yonder||null)){if(s.yonder)R.recall(s);s.yonder=t?.s||null;s.yonderSeat=t?t.seat:-1}
  }
  // What the visitors do goes to the yard they are in, and what is done to them comes back.
  function raids(){
    const m=match,me=m.my;if(me.fell===Infinity){const p=R.visit(me.s),t=p&&m.yards.find(y=>y.seat===me.s.yonderSeat);if(t){if(t.kind==="net")siegeNet.send({t:"raid",s:t.seat,f:me.seat,p},m.host?t.seat:-1);else R.visited(t.s,me.seat,R.cleanVisit(p))}}
    if(m.turns%6===0)for(const y of m.yards)if(y.kind!=="net"&&y.s.guests?.size)for(const from of [...y.s.guests.keys()]){const p=R.report(y.s,from),to=p&&m.yards.find(o=>o.seat===from);if(!to)continue;if(to.kind==="net")siegeNet.send({t:"band",s:from,f:y.seat,p},m.host?from:-1);else if(to===me&&y.seat===me.s.yonderSeat)R.told(me.s,p)}
  }
  // The same over the line. The host passes on what is meant for somebody else, and says who sent it.
  function raided(m,seat){
    const now=match,to=now.yards.find(o=>o.seat===m.s),from=now.host?seat:Number.isInteger(m.f)?m.f:-1;if(!to||now.done)return;
    if(m.t==="band"){const p=R.cleanTold(m.p);if(to===now.my){if(from===to.s.yonderSeat)R.told(to.s,p)}else if(now.host&&to.kind==="net"&&to.seat>>1!==seat>>1)siegeNet.send({t:"band",s:to.seat,f:from,p},to.seat);return}
    if(![0,1,2,3].includes(from)||to.seat>>1===from>>1||!now.yards.some(o=>o.seat===from))return;
    const p=m.t==="raid"?R.cleanVisit(m.p):R.cleanTroop(m.p);
    if(to.kind==="net"){if(now.host)siegeNet.send({t:m.t,s:to.seat,f:from,p},to.seat);return}
    if(S.prep(to.s)||to.fell<Infinity)return;m.t==="raid"?R.visited(to.s,from,p):R.arrive(to.s,from,p);
  }
  // The yard somebody's foreman stands in, and where that is on the whole map.
  const landOf=y=>y.s.hero?.away?match.yards.find(o=>o.seat===y.s.hero.there)||y:y;
  // The yard moves in twenty steps a second; pictures in between show each walker on its way from one step to the next.
  const between=(f,k)=>{const o=f["p"+k];return o==null||Math.abs(f[k]-o)>1?f[k]:o+(f[k]-o)*soft};
  // Picture quality: -1 the least, 0 light, 1 middle, 2 full, 3 with the big sheets.
  function setLook(n,keepIt=true){
    if(n===3)siegeLux.retry();look=Math.max(0,n);bare=n<0;stage=null;thin=1;if(keepIt){bag.look=n;store()}
    if(match&&n===3&&!siegeHD.pack)siegeHD.open().then(pack=>{if(look!==3||!match){siegeHD.close();return}if(pack)dress();else{look=2;dress()}});
    dress();
  }
  // Until the big sheets are open, 最大 is drawn like 高.
  function dress(){const on=!!match;document.body.classList.toggle("sg-only",on&&bare);siegeArt.quality(look,on&&look===3?siegeHD.pack:null);if(!on||look!==3){siegeHD.close();siegeLux.sleep()}if(match)for(const y of match.yards)y.slabs=null;if(dom){dom.root.dataset.look=bare?"min":look;if(dom.root.open)fit()}}
  // A machine that cannot keep up is told, once, where the lighter picture is.
  function weary(ms){
    if(match.done||document.hidden||dom.sheet.open||bare||tired<0)return;
    tired=ms>(look?30:70)?tired+1:Math.max(0,tired-2);if(tired>150&&siegeLux.on){tired=0;siegeLux.rest();fit();say("重いため、陰と影を休ませました。画質の「最大」を押すと戻ります",6)}
    if(tired>(look?150:60)){tired=-1;say(!look?"カクつく時は、メニューの「画質」で「最小」を選べます":padOn()?"カクつく時は、メニューの「画質」を下げてください":"カクつく時は、右下のメニューで「画質」を下げられます",6)}
  }
  // A machine that falls behind lets the clock go a little slower. Making up for everything at once would freeze the picture.
  const TURN=20;
  // 最小 aims at 30 pictures a second. Where the time goes into filling the screen rather than into the match, fewer dots are drawn: twice at most.
  // turned: the match has moved on in this picture.
  let turned=false,thin=1,gaps=0,work=0,seen=0;
  function lighten(gap,ms){
    if(!bare||dom.sheet.open||document.hidden||gap>400||thin<.6)return;gaps+=gap;work+=ms;if(++seen<120)return;
    const slow=gaps/seen>37&&work<gaps*.45;gaps=work=seen=0;if(slow){thin*=.75;fit()}
  }
  function loop(now){
    if(!match)return;
    // 最小 draws as often as it can, so that it stays above 30. 低 keeps an even 30 pictures a second. Fast screens would draw every picture twice, and nothing moves behind an open panel.
    if(now-last<(dom.sheet.open?120:look?11:bare?14:30)){requestAnimationFrame(loop);return}
    const dt=Math.min(.1,(now-last)/1000),begun=performance.now(),gap=now-last;weary(gap);last=now;turned=false;
    if(!match.net&&!match.done&&!waiting()){clock=Math.min(.35,clock+dt*match.speed);const from=performance.now();while(clock>=S.STEP&&!match.done&&!dom.sheet.open){clock-=S.STEP;turned=true;advance();if(clock>=S.STEP&&performance.now()-from>TURN*match.speed){clock%=S.STEP;break}}soft=clamp(clock/S.STEP,0,1)}
    if(match?.net)soft=clamp((now-match.start)/1000/S.STEP-match.steps,0,1);
    if(match?.net)for(const y of match.yards)if(y.kind==="net"){const k=Math.min(1,dt*(match.pair?4:6));for(const f of [...y.s.foes,...y.s.out])if(f.X!=null){f.x+=(f.X-f.x)*k;f.y+=(f.Y-f.y)*k;f.step+=dt*S.troops[f.type].speed}for(const f of y.s.men)if(f.X!=null){if(Math.hypot(f.X-f.x,f.Y-f.y)>.06)f.step+=dt*1.3;else f.step=0;f.x+=(f.X-f.x)*k;f.y+=(f.Y-f.y)*k}for(const f of y.s.ferry)f.t=Math.min(1,f.t+dt/3);F.glide(y.s,dt)}
    if(!match)return;
    descend(now/1000);glide(dt);if(fighting()&&!waiting())follow(dt);else if(held.size&&!waiting()){goal=null;const v=dt*700*dpr/cam.z;for(const k of held)if(moves[k]){cam.x+=moves[k][0]*v;cam.y+=moves[k][1]*v}hold()}
    drift(dt);if(now-hudAt>(look?90:bare?500:180)||dom.told!==tool+chosen){hudAt=now;dom.told=tool+chosen;hud(now)}else if(bare&&now-mapAt>1000){mapAt=now;minimap(now)}draw(now/1000);lighten(gap,performance.now()-begun);requestAnimationFrame(loop);
  }
  // Online, both yards follow the wall clock, even in a tab that is not in front.
  function online(){
    const m=match;if(!m?.net||m.done)return;
    const now=performance.now(),due=Math.floor((now-m.start)/1000/S.STEP);
    for(let n=0;n<600&&m.steps<due&&!m.done;n++){m.steps++;advance()}
    const eye=cam.x+(dom.view.width/cam.z)/2>(N+BANK)*Z;if(!m.pair&&eye!==m.eye){m.eye=eye;siegeNet.send({t:"look",on:eye})}
    if(now-m.sentPic>(m.pair?320:m.watched?200:600)){m.sentPic=now;for(const y of m.yards)if(y.kind!=="net"&&!y.said){y.said=y.fell<Infinity;siegeNet.send({t:"pic",s:y.seat,p:S.picture(y.s)})}}
    if(m.pair&&now-(m.sentStock||0)>900){m.sentStock=now;for(const y of m.yards)if(y.kind!=="net"&&y.fell===Infinity){const p=partner(y);if(p?.kind==="net"&&p.fell===Infinity)siegeNet.send({t:"stock",s:y.seat,w:M.supply(y.s)},m.host?p.seat:-1)}}
    if(now-m.heard>20000&&(!m.host||siegeNet.linked))cut("相手からの通信が途絶えました。");
  }
  // from: the seat that sent it. A guest hears only from the host, who passes the others' news on.
  function hear(m,from){
    const now=match;if(!now?.net)return;now.heard=performance.now();
    const seat=now.host?from:Number.isInteger(m.s)?m.s:-1,y=now.yards.find(o=>o.seat===seat);
    if(m.t==="pic"&&!now.done&&y?.kind==="net"){S.mirror(y.s,m.p);if(now.host&&now.pair)siegeNet.send({t:"pic",s:from,p:m.p},-1,from)}
    else if(m.t==="raid"||m.t==="band"||m.t==="troop")raided(m,from);
    else if(m.t==="force"&&!now.done){
      const to=now.yards.find(o=>o.seat===m.s);if(!to||now.host&&to.seat>>1===from>>1)return;
      if(now.host&&m.f)m.f.w=from;
      if(to.kind!=="net"){S.receive(to.s,S.cleanForce(m.f));if(to===now.my)play("drums")}else if(now.host)siegeNet.send({t:"force",s:to.seat,f:S.cleanForce(m.f)},to.seat);
    }
    else if(m.t==="felled"&&!now.done){
      const to=now.yards.find(o=>o.seat===m.s);if(!to||now.host&&to.seat>>1===from>>1)return;
      if(to.kind!=="net")S.bossDown(to.s);else if(now.host)siegeNet.send({t:"felled",s:to.seat},to.seat);
    }
    else if(now.pair&&["stock","load","sign","stamp","chat","mic"].includes(m.t))comrade(m,seat);
    else if(m.t==="line"&&now.pair&&!now.host&&!now.lined&&typeof m.id==="string"&&/^[\w-]{1,80}$/.test(m.id)){now.lined=true;tune(m.id)}
    else if(m.t==="look")now.watched=!!m.on;
    else if(m.t==="fall"&&y)fallen(seat,!!m.gone,Number.isFinite(m.at)?m.at:0);
    else if(m.t==="again"&&now.host){(now.agree||=new Set()).add(from);rematch()}
    else if(m.t==="quit"){
      if(now.over)siegeNet.close(now.host&&now.pair?"":"相手が退出しました。");
      else if(now.pair&&!now.host)cut("部屋の主が退出しました。");
      else fallen(now.pair?from:now.yards.find(o=>o.kind==="net").seat,true);
    }
  }
  // A headquarters is lost. gone: its foreman walked out.
  function fallen(seat,gone=false,at=match?.me.t||0){
    const m=match,y=m?.yards.find(o=>o.seat===seat);if(!y||y.fell<Infinity||m.over)return;
    y.fell=gone&&!m.pair?-1:at;y.s.over=true;y.s.hp=0;y.gone=gone;y.s.foes.length=y.s.ferry.length=y.s.out.length=y.s.men.length=0;y.s.guests?.clear();if(y.s.hero)y.s.hero.out=y.s.hero.away=false;
    if(m.net&&(m.host||y.kind==="me"))siegeNet.send({t:"fall",s:seat,at:y.fell,gone},-1,seat);
    // A boss that was in that yard is gone with it.
    for(const o of m.yards)if(o.kind!=="net"&&o.s.boss?.at===seat)S.bossDown(o.s);
    y.s.omens=[];if(gone&&y===partner(m.my)){siegeVoice.leave();if(aiding)allies()}
    burst(y,S.C,y.s.g.cy);if(y.kind==="me"){choose(-1);select("");allies(false)}
    const team=m.yards.filter(o=>o.team===y.team);
    if(team.every(o=>o.fell<Infinity))settle(gone&&!m.pair);
    else say(y.name+(gone?"の工区長が退出した":"の本部が落ちた")+(y.kind==="me"?"。味方の戦いを見守ろう":""),4);
  }
  function cut(why){
    if(!match||match.ending&&!match.over)return; // the result is already on its way
    if(match.over){const p=dom.sheet.querySelector(".sg-status");if(p)p.textContent=why;dom.sheet.querySelector("[data-again]")?.setAttribute("disabled","");return}
    clearInterval(match.beat);match.done=match.over=true;siegeNet.close();
    panel({title:"対戦を中断しました",kind:"end",escape:leave,body:[make("p","",why+"\n勝敗は記録されません。"),push("タイトルへ戻る","primary",leave,true)]});
  }
  const onView=y=>{const w=dom.view.width/cam.z/2,h=dom.view.height/cam.z/2;return cam.x+w>y.ox*Z&&cam.x-w<(y.ox+N)*Z&&cam.y+h>y.oy*Z&&cam.y-h<(y.oy+y.s.g.h)*Z};
  function drain(){
    const m=match;
    for(const y of m.yards){
      if(y.kind==="net")continue;const s=y.s,mine=y.kind==="me";
      for(const [e,v,more] of s.events.splice(0)){
        siegeSound.hear(e,v,s,p=>ear(y,p),mine);
        if(e==="launch")siegeMusic.launch(m.me.t,mine);
        if(e==="cross"){const t=target(y),boss=S.troops[v.k].boss;if(boss){v.w=y.seat;if(t&&s.boss)s.boss.at=t.seat;else S.bossDown(s)}if(t){if(t.kind==="net")siegeNet.send({t:"force",s:t.seat,f:v},m.host?t.seat:-1);else{S.receive(t.s,S.cleanForce(v));if(t===m.my)play("drums");if(t===m.my&&(boss||v.k==="chief"))say("敵の"+S.troops[v.k].name+"が橋を渡ってくる",3)}}}
        else if(e==="felled"){const o=m.yards.find(o=>o.seat===more&&o.team!==y.team);if(o)o.kind==="net"?siegeNet.send({t:"felled",s:o.seat},m.host?o.seat:-1):S.bossDown(o.s);if(mine){say(S.troops[v].name+"を倒した！",3);play("win")}}
        else if(e==="troop"){const t=m.yards.find(o=>o.seat===s.yonderSeat);if(t?.kind==="net")siegeNet.send({t:"troop",s:t.seat,f:y.seat,p:v},m.host?t.seat:-1);else if(t)R.arrive(t.s,y.seat,R.cleanTroop(v))}
        else if(e==="intruder"){if(mine){say("敵の工区長が攻め込んできた！",3.2);play("drums")}}
        else if(e==="fall"){play("fall");fallen(y.seat);if(!match||m.over)return}
        else if(!mine)continue;
        else if(e==="hero")news(v,s,more);
        else if(e==="summon"){const role=s.b[v]?.role,k="first_"+role;if(!m.net&&!m[k]&&role){m[k]=true;say({army:"軍の1体目。工区長が出陣すると、ついてくる",attack:S.orderOf(s,s.b[v],"attack").start==="auto"?"攻めの1体目。"+(S.orderOf(s,s.b[v],"attack").size?S.orderOf(s,s.b[v],"attack").size+"体":"満員まで")+"そろうと、自動で相手の工区へ攻め込む":"攻めの1体目。左の「指揮」で出撃させる",guard:"守りの1体目。持ち場に立ち、攻めてきた敵と戦う"}[role],4)}}
        else if(e==="ready"){if(s.b[v]?.k==="camp"&&!m.net&&S.count(s,"camp")===1)say("召喚炉が完成。"+(touch()?"タップ":"クリック")+"して、役割と、召喚するキャラを選ぼう",4)}
        else if(e==="launch"){play("cable");say(v.n+"体が"+bridgesOf(v.gates)+"へ出撃！",2.6)}
        else if(e==="study"){say("研究完了　"+S.study[v].name+(S.steps(v).length>1?" "+S.rank(s,v)+"段階目":""),2.6)}
        else if(e==="bossout")say(S.troops[v].name+"が出撃した",2.6);
        else if(e==="bossdown")say(S.troops[v].name+"が倒された。次の召喚まで"+Math.ceil(s.bossWait)+"秒",3.4);
        else if(e==="bossrest"){say("次のボスを召喚できる",2.6);play("ready")}
        else if(e==="ritebroken")say("ボス召喚施設が壊され、儀式が止まった",3);
        else if(e==="call")say("おにぎり部長が仲間を呼んだ",2.2);
        else if(e==="lost"&&v!=="wall"&&v!=="spikes"){say(S.kinds[v].name+"が壊された",2.4)}
        else if(e==="core"){if(!(m.alarm>s.t)){m.alarm=s.t+6;say("本部が攻撃されている！",2.4)}}
        else if(e==="night"){say("第"+s.night+"夜　敵が来る"+(s.hero&&!s.hero.out?touch()||padOn()?"　「出陣」で自分も戦える":"　Tで自分も出陣できる":""),3)}
        else if(e==="wave"){if(v>1){const last=v===S.marches.length;say(S.marches[v-1][2]+(last?"が動いた！　敵の総大将が来る":"が攻めてくる"),last?3.4:2.2);play(last?"chief":"drums");if(last)play("drums")}}
        else if(e==="battle"){say("合戦だ！　味方が奮い立ち、攻撃が上がる",2.6);play("start",{rate:.7});play("drums")}
        else if(e==="cheer"){say("勝どき！　"+(v>0?v+"体を倒した。":"")+"味方の傷が治った",2.8);play("win",{rate:1.25,loud:.6})}
        else if(e==="routed"){say("守りの部隊が全滅した。召喚炉で立て直そう",2.8)}
        else if(e==="scouts")say("敵の物見が来た",2);
        else if(e==="day"){if(m.solo){if(!s.free&&s.night-1>(bag.best[mark(s.style,s.hard,s.rest)]||0)){bag.best[mark(s.style,s.hard,s.rest)]=s.night-1;store()}keep(s)}}
      }
    }
    heralds();siegeSound.countdown(m.me);siegeMusic.watch(m.yards,m.me.t);
    for(const y of m.yards)if(y.team&&!m.solo){
      if(y.s.hp<(y.was??S.coreHp)-1&&y.fell===Infinity&&!(m.landed>m.me.t)){m.landed=m.me.t+20;say(y.name+"の本部に攻撃が届いた",2.6);play("strike")}
      y.was=y.s.hp;
    }
  }
  // Whoever calls a boss, everybody sees it: told from the state of the yards, so it works for a mirrored yard too.
  function heralds(){
    const m=match;for(const y of m.yards){
      const type=y.fell===Infinity&&y.s.boss?.type||"";if(type===(y.boss||""))continue;y.boss=type;if(type)herald(y,type);
    }
  }
  let showing=0;
  function herald(y,type){
    const last=type==="naito",box=dom.show,text=make("p"),who=y===match.my?"あなたが召喚":y.team?(match.pair?y.name:"相手")+"が召喚":y.name+"が召喚";
    text.append(make("small","",last?"最終古代兵器　起動":"ボス出現"),make("b","",S.troops[type].name),make("small","",who+(y.team?"。守りを固めよう":"")));
    box.replaceChildren(picture(type,y.team),text);box.dataset.last=String(last);box.dataset.foe=String(!!y.team);box.hidden=true;void box.offsetWidth;box.hidden=false;
    dom.root.classList.toggle("sg-doom",last);play(last?"fall":"chief");if(last){siegeMusic.herald?.();play("chief")}
    clearTimeout(showing);showing=setTimeout(()=>{if(dom){box.hidden=true;dom.root.classList.remove("sg-doom")}},last?4000:2600);
  }
  function settle(quit=false){
    const m=match;if(m.ending||m.over)return;m.done=true;
    // Online both may fall within the same moment; wait for the other word first.
    m.ending=setTimeout(()=>{
      if(match!==m)return;m.over=true;clearInterval(m.beat);
      const lost=t=>Math.max(...m.yards.filter(y=>y.team===t).map(y=>y.fell)),mine=lost(0),theirs=m.solo?Infinity:lost(1),win=!m.solo&&mine>theirs,even=mine===theirs,s=m.me,held=s.night-1;
      if(win&&!m.net){const b=m.pair?bag.pairs:bag.wins;b[m.level]=(b[m.level]||0)+1}
      if(m.solo)keep(null);
      store();if(m.solo)medals.review();else medals.duel({win,net:m.net,s});play(win?"win":"lose");
      const facts=make("dl","sg-facts");
      for(const [a,b] of [["越えた夜",held],["倒した敵",s.tally.killed],m.solo?["建てた数",s.tally.built]:["攻め込んだ数",s.tally.sent],...(m.pair?[["味方へ送った回数",s.tally.given||0]]:[])]){const d=make("div");d.append(make("dt","",a),make("dd","",String(b)));facts.append(d)}
      const status=make("p","sg-status"),again=push("もう一度","primary",()=>{if(m.net){m.meAgain=true;again.disabled=true;status.textContent=m.pair?"全員の返事を待っています…":"相手の返事を待っています…";siegeNet.send({t:"again"});rematch()}else if(m.solo)begin({solo:true,map:s.style,hard:s.hard,free:s.free,rest:s.rest});else begin({level:m.level,pair:m.pair,rest:s.rest})},true);again.dataset.again="";
      if(quit){again.hidden=true;siegeNet.close()}
      const best=m.solo&&!s.free?make("p","sg-best",S.maps[s.style].name+"・"+S.hardness[s.hard].name+"の最高記録　"+(bag.best[mark(s.style,s.hard,s.rest)]||0)+"夜"):null;
      const versus=m.net?make("div","sg-versus"):null;versus?.append(faces(0),make("strong","","対"),faces(1));
      panel({title:m.solo?held+"夜を守りぬいた":even?"引き分け":win?"勝利":"敗北",tag:quit?"相手が退出しました":m.solo?"本部が破壊された":even?"両工区の本部が同時に停止":win?m.pair?"相手の本部を2つとも破壊":m.yards.find(y=>y.team).name+"の本部を破壊":m.pair?"味方の本部が2つとも破壊された":m.my.name+"の本部が破壊された",kind:win?"win":"end",escape:leave,
        body:[...(versus?[versus]:[]),facts,...(best?[best]:[]),...(win||even||m.net?[]:[make("p","",tip(s))]),...(m.net?[status]:[]),again,push("タイトルへ戻る","tool",leave)]});
    },m.net?1300:900);
  }
  // One useful remark after a defeat, taken from what the yard was missing.
  function tip(s){
    const n=k=>S.count(s,k),dry=s.b.filter(b=>b&&S.kinds[b.k].ammo&&b.ammo<=2).length;
    if(dry>1)return "塔が弾切れでした。石切場と工場を増やすか、強化しましょう。";
    if(S.towers.reduce((v,k)=>v+n(k),0)<5)return "塔が少なめでした。赤い矢印の方角に、塔を集めましょう。";
    if(n("mine")<8)return "ジェムが足りませんでした。索道塔で範囲を広げ、採掘機を増やしましょう。";
    if(Object.keys(s.done).length<3)return "研究が少なめでした。本部をクリックして研究すると、強い塔を建てられます。";
    return "同じ塔を増やすより、強化と研究を進めるほうが強くなります。砲撃要請と炊き出しも使いましょう。";
  }
  function rematch(){const m=match;if(m?.net&&m.host&&m.meAgain&&siegeNet.guests.length&&siegeNet.guests.every(n=>m.agree?.has(n))){m.meAgain=false;m.agree=null;siegeNet.deal()}}

  // ---- Panels ------------------------------------------------------------
  const badge={arms:"gun",electro:"tesla",laser:"laser",spikes:"spikes",lamp:"lamp",shield:"shield",dig:"mine",rope:"relay",signal:"relay",soul:"rp",optics:"look",cannon1:"cannon",powder:"shells",wall2:"wall",rush:"gear",repair:"wall",hull:"core",shield2:"shield",cannon2:"cannon",cannon3:"cannon",arms2:"rounds",arms3:"gun",tesla2:"tesla",tesla3:"tesla",laser2:"laser",sift:"mine",terrace:"paddy",works:"shells",grid:"power",loot:"ore",school:"lab",load:"gun",thrifty:"rounds",slug:"rice",norm:"gear",thorn:"wall",dawn:"feast",coregun:"core",raid2:"raid",cannon4:"cannon",laser3:"laser",spikes2:"spikes",lamp2:"lamp",hero1:"core",hero2:"relay",hero3:"rp",body:"rice",swift:"claw",depot:"camp",cheap:"ore",army1:"claw",army2:"claw",ranks:"rice",drill:"rice",boss1:"altar",boss2:"master",boss3:"fusion",boss4:"naito",boss5:"altar",camp1:"camp",camp2:"poison",camp3:"chief"},arms={arm1:"sword",arm2:"bow",arm3:"hammer",arm4:"sickle"};
  // A picture of the main game, copied so that it can stand in several places.
  const copied=c=>{const n=make("canvas");n.width=c.width;n.height=c.height;n.getContext("2d").drawImage(c,0,0);n.setAttribute("aria-hidden","true");return n};
  const portraitOf=id=>id==="hero1"||id==="hero2"?siegeAvatar.portrait(siegeAvatar.mine,0):arms[id]?copied(F.blade(arms[id])):id==="spirit1"||id==="spirit3"?copied(siegeSpirit.icon("legend")):id==="spirit2"?copied(siegeSpirit.icon("polar")):picture(badge[id]||"rp");
  // The chart itself is drawn by siege-lab.js. first: the study a locked building waits for.
  function research(first=""){
    if(match&&fighting()){say(afar,2.4);play("deny");return}
    if(!match||match.done||waiting()||match.me.over)return;const s=match.me;centre(core());
    const lab=siegeLab.open({S,s,make,push,put,picture,copied,fine,play,shut,first,net:match.net,icon:portraitOf,pad:padOn,alive:()=>!!match&&dom.sheet.open,
      learn:v=>{if(!S.learn(s,v.id))return false;if(arms[v.id]){bag.weapon=arms[v.id];F.arm(s,bag.weapon);store()}drain();return true}});
    panel({title:"中央研究室",kind:"study",escape:shut,body:lab.body});Object.assign(dom.sheet,{pages:lab.pages,steer:lab.steer,nearer:lab.zoom});lab.start();
  }
  const fine=v=>v%1===0?String(v):v>=100?String(Math.round(v)):v>=10?v.toFixed(1):v.toFixed(2);
  const signed=v=>Math.abs(v)<.05?"±0":(v>0?"+":"−")+tenth(Math.abs(v)),tenth=v=>v>=100?String(Math.round(v)):v.toFixed(1);
  function ledger(){
    if(!match||match.done||waiting())return;const s=match.me,list=make("div","sg-ledger"),by={ore:"mine",rice:"paddy",stone:"quarry",coal:"coal",shell:"shells",round:"rounds",volt:"power",rp:"lab"},eaters={ore:"召喚炉",rice:"召喚炉",stone:"工場",coal:"銃弾工場と発電所",shell:"大砲",round:"機銃塔",volt:"塔"};
    for(const [k,made,used] of S.rates(s)){
      const of=by[k],n=S.count(s,of);if(!n&&!used)continue;
      const row=make("div"),short=used>made*1.02,bar=make("progress"),net=make("em","",signed(made-used)+"/秒");bar.max=Math.max(made,used,.01);bar.value=made;
      row.dataset.short=String(short);row.append(picture(of),make("b","",goods[k][0]),make("span","",S.kinds[of].name+" "+n+"基"),net,bar,make("i","","増える +"+tenth(made)+(used?"　"+eaters[k]+"が使う −"+tenth(used):"")),...(short?[make("small","",k==="ore"||k==="rice"?"召喚で減っていく。止まるまでは、たまっている分を使う":"塔が撃ち続けると足りなくなる。"+S.kinds[of].name+"を増やすか強化する")]:[]));list.append(row)}
    if(!list.children.length)list.append(make("p","","まだ何も作っていません。"));
    const dry=s.b.filter(b=>b&&!b.raise&&(S.kinds[b.k].ammo&&b.ammo<=0||b.dry)).length;
    panel({title:"生産の一覧",tag:dry?"弾か電力が切れた塔　"+dry+"基":"1秒ごとの量。弾と電力は、塔が撃ち続けた時の量",kind:"ledger",light:true,escape:shut,body:[list,push("戻る","primary",shut,true)]});
  }
  function lookRow(){
    const row=quality();
    const box=make("div","sg-stack");box.append(make("h3","","画質"),row);if(touch())box.append(make("h3","","施設の置き方"),taps());return box;
  }
  function pause(){
    if(!match||match.done||waiting())return;
    const s=match.me,list=make("div","sg-stack");
    list.append(push("再開","primary",shut,true),push("遊び方","tool",()=>help()));
    if(padOn()){list.append(push("研究","tool",()=>{shut();research()}));if(!match.solo)list.append(push("相手の拠点を見る","tool",()=>{shut();visit()}),push("指揮（軍、攻め、守り）","tool",()=>{shut();sortie()}),...(match.pair?[push("味方に伝える","tool",()=>{shut();allies(true,"say")}),push("味方へ物資を送る","tool",()=>{shut();allies(true,"give")})]:[]));else if(s.phase==="day")list.append(push("夜を呼ぶ","tool",()=>{shut();early()}))}
    if(padOn())list.append(...(S.kinds[tool]?[push(mass?"1つずつ置く":"囲んで、まとめて置く","tool",()=>{shut();many(!mass)})]:[]),push("囲んで、まとめて撤去","tool",()=>{shut();sweep(true)}));
    if(typeof openSettings==="function")list.append(push("設定","tool",openSettings));
    if(!touch())list.append(push("キー設定","tool",()=>keyboard(pause)));
    list.append(lookRow());
    if(match.solo)list.append(push("保存して、タイトルへ戻る","tool",()=>{keep(s);leave()}));
    list.append(push(match.net?"降参して退出":match.solo?"この防衛をやめる":"やめる","tool",()=>{
      panel({title:match?.net?"降参しますか":"やめますか",kind:"menu",escape:()=>{shut();pause()},body:[make("p","",match?.net?"相手の勝ちになります。":match?.solo?"続きのデータは消えます。最高記録は残ります。":"この対戦は保存されません。"),push("続ける","primary",shut,true),push(match?.net?"降参する":"タイトルへ戻る","tool",()=>{if(match?.solo)keep(null);leave()})]})}));
    panel({title:match.net?"メニュー":"一時停止",tag:match.net?"オンライン中は時間が止まりません":"",kind:"menu",escape:shut,body:[list]});
  }
  // Which key does what. Press a row, then the key.
  let asking=null;
  function keyboard(leave){
    const box=make("div","sg-keys"),told=make("p","sg-status",""),rows=new Map();told.setAttribute("role","status");
    const show=()=>{for(const [id,b] of rows){const on=asking?.id===id;b.setAttribute("aria-pressed",String(on));b.lastChild.textContent=on?"押す":K.label(id)||"なし";b.dataset.none=String(!on&&!K.label(id))}again.disabled=!K.changed};
    const stopIt=text=>{asking=null;told.textContent=text;show()};
    for(const a of K.acts.values()){
      if(!rows.size||box.lastChild.dataset.group!==a.group){const g=make("section");g.dataset.group=a.group;g.append(make("h3","",a.group));box.append(g)}
      const b=push("","tool",()=>{
        if(asking?.id===a.id){stopIt("変えるのをやめた");return}
        asking={id:a.id,take:e=>{
          if(e.code==="Escape"){stopIt("変えるのをやめた");return}if(/^(Shift|Control|Alt|Meta)/.test(e.code))return;
          const was=K.set(a.id,e.code,e.key);if(!was){told.textContent=/^(Digit|Numpad)\d$/.test(e.code)?"数字は、出陣中の操作にだけ使える。ほかのキーを押す":"そのキーは使えない。ほかのキーを押す";play("deny");return}
          play("pick");stopIt("「"+a.name+"」を "+K.label(a.id)+" にした"+was.map(o=>"。「"+o.name+"」は "+(K.label(o.id)||"なし")+" になった").join(""));
        }};told.textContent="「"+a.name+"」に使うキーを押す。Escでやめる";show();b.focus();
      });b.dataset.id=a.id;b.append(make("span","",a.name),make("b"));rows.set(a.id,b);box.lastChild.append(b);
    }
    const again=push("はじめのキーに戻す","tool",()=>{K.reset();stopIt("すべて、はじめのキーに戻した")}),close=()=>{asking=null;shut();leave()};
    show();panel({title:"キー設定",tag:"変えたい操作を押してから、新しいキーを押す",kind:"keys",escape:close,body:[told,box,make("p","","矢印、Enter、Esc、Shiftと、施設を選ぶ数字は変えられません。"),again,push("戻る","primary",close,true)]});
  }
  function help(){
    const list=make("dl","sg-help"),duel=!match?.solo;
    for(const [a,b] of [
      ["準備期間","始める前に、0分・5分・10分から選ぶ。その間は、夜の敵も相手の召喚も来ない。0分では、始まってすぐに出撃でき、4分で最初の夜が来る。CPU戦とソロでは、夜を呼ぶボタンで早く終えられる。"],
      ["目的",duel?match?.pair?"相手2人の本部を両方とも壊すと勝ち。味方の本部が落ちても、もう1つが残っていれば続く。":"相手の本部を壊すと勝ち。毎晩の敵は両方の工区を同じように襲う。":"毎晩来る敵から本部を守り、できるだけ多くの夜を越える。召喚炉を建てると、「守り」と「軍」のキャラも戦う。"],
      ["昼と夜","昼は4分、夜は3分。夜の敵は、先陣、二番備えから五番備え、本陣の6つに分かれて、続けて攻めてくる。本陣には、おにぎり部長がいる。敵は時間とともに強くなり、夜ごとに来る方角が増える。1分ごとに補給が届き、ジェムと研究点が入って、施設が少し直る。夜を早く呼んでも、残りの補給はまとめて届く。"+(match?.solo?"昼にも、少数の物見が来る。":"")],
      ["合戦","守りのキャラに近づいた敵は、道を外れて斬りかかってくる。大勢がぶつかると合戦になり、味方の攻撃が25%上がる。敵を退けると勝どきが上がり、傷が25%治って、12秒間、攻撃が上がったままになる。"],
      ["出陣","左の「出陣」か{fight}キーで、工区長が自分の工区の戦場に出る。武器は1つだけ持てる。はじめは拳で、研究の「出陣」の列で剣、弓、槌、鎌を解禁する。武器の攻撃は自動。赤い円は敵の攻撃で、円が黄色く光った時に回避すると、3秒間強くなる。倒れると、60秒たつまで戻れない。出陣中は、研究と施設の設置ができない。帰還できるのは、自分の工区にいる時だけ。"],
      ["出陣の技","10種類の技から3つを選んで出る。好きな時に使え、使うと、技ごとの時間がたつまで次を使えない。"+(padOn()?"ボタンは"+gamepad.arts.join("、")+"。":touch()?"右下の3つのボタンで使う。":"{skill1}、{skill2}、{skill3}のキーで使う。")],
      ["攻め込む","相手がいる対戦では、準備期間が終われば昼でも出陣できる。橋を渡ると、相手の工区に入れる。武器と技で施設、相手のキャラと工区長、本部を攻撃できるが、塔にも狙われる。出陣中は研究と施設の設置ができず、帰還できるのは自分の工区にいる時だけ。"],
      ["軍への命令","役割を「軍」にした召喚炉のキャラは、出陣すると工区長についてくる。はじめは10人まで、研究「軍の統率」で22人まで。命令は4つ。"+Object.values(R.orders).map(o=>o.name+"命令は、"+o.note).join("。")+"。出陣中は、下のボタンか、"+(padOn()?"十字キー":"{order0}、{order1}、{order2}、{order3}")+"で変える。工区長が倒れると、軍は自分の工区へ引き返す。"],
      ["憑依","研究の「出陣」で解禁すると、出陣中に、伝説の戦士か、伝説の剣士スターリンに変身できる。12秒の間、体力が半分戻り、傷は3分の2に減り、通常攻撃と3つの技がそのボスのものに変わる。力尽きても、元の姿に戻るだけ。解けた後は、100秒たつまで憑依できない。"+(padOn()?"ボタンは"+gamepad.souls.join("、")+"。":touch()?"技のボタンの近くの「憑依」で使う。":"{soul1}、{soul2}のキーで使う。")],
      ["掘る","ジェム採掘機は、鉱脈の上下左右に、くっつけて置く。1つの鉱脈に4基まで。石、石炭、湿地も同じ。"],
      ["置ける場所","施設を選ぶと、置けるマスが緑、置けないマスが赤になる。岩や木は、上に建てると片付く。置けないのは、川、鉱脈、ほかの施設の上、いちばん端の列、索道の範囲の外だけ。"],
      ["範囲を広げる","施設は、明るい範囲にだけ建つ。索道塔を建てると霧が晴れて範囲が広がり、遠くの鉱脈に届く。"],
      ["弾を運ぶ","石切場、砲弾工場、大砲の順に、荷が自動で運ばれる。塔の右の縦のゲージが残りの弾で、緑は十分、黄は半分以下、赤は残りわずか。赤い印が出たら弾切れ。砲弾庫を塔の近くに建てると、余った弾をためておき、弾が足りない塔へ、近い順に装填する。電磁塔と熱線塔は、発電所の電力を使う。"],
      ["強化","施設をクリックすると、上に名前と耐久、下の左に能力と強化、下の右に進化の道筋が出る。同じ施設をもう一度クリックすると、その場で1段階上がる。施設を選ばずに左下の強化ボタンを押すと、その後にクリックした施設を続けて強化できる。ジェムで10段階まで上がり、威力、毎秒の生産量、召喚する敵の強さが増える。"],
      ["研究","中央の本部をクリックして行う。新しい塔の解禁、採掘、射程、威力、守り、召喚を伸ばせる。印が並ぶ研究は、続けて何段階も進められる。"],
      ["まとめて置く、撤去する",(padOn()?"メニューから選び、角を2つ決めて囲む。":touch()?"施設を選んで「囲んで置く」を押し、指でなぞって囲む。地図は2本指で動かす。撤去は、下の「支援」を押して「撤去」から。":"施設を選び、Shiftを押しながらドラッグして囲む。{mass}キーか「囲んで置く」で、囲む置き方のままにできる。撤去は{clear}キーか左下の「撤去」から。")+"置ける場所にだけ、ジェムの足りる分まで建つ。採掘機は鉱脈のまわりに、防壁は囲んだ線の上に並ぶ。撤去は、種類ごとに外してから決められる。"],
      ["資源の増減","右上にジェムと研究点、左上に米や電力などの、持っている量と1秒ごとの増減が出る。緑のプラスは増え、赤のマイナスは減る。押すと、増える量と使う量も出る。石と石炭は工場、弾は塔と砲弾庫にある合計。弾と電力は、塔が撃ち続けた時の量で計算する。"],
      ["範囲","攻撃や索道の届く範囲は、マス目に沿った円で示す。色の付いたマスが範囲の中。敵は、立っているマスで判定する。左の「射程」か{ranges}キーで、すべての範囲を表示する。もう一度押すと「稼働」になり、動いている施設は緑、余って待つ施設は黄、足りずに止まった施設は赤になる。"],
      ...(!duel?[["召喚","召喚炉を建ててキャラを押すと、その場でジェムと米を払い、ストックに入る。「守り」は自分の工区で敵と戦い、「軍」は工区長の出陣についてくる。左の「指揮」で、守る場所と、敵を追う距離を決められる。"]]:[]),
      ...(duel?[["召喚と役割","召喚炉でキャラを押すと、その場でジェムと米を払い、ストックに入る。ストックはキャラの種類ごとに分かれ、それぞれのゲージがたまるたびに1体ずつ出てくる。違う種類は同時に進み、かかる時間は種類ごとに違う。下に並んだストックを押すと、取り消して素材が全部戻る。「くり返す」を入れると、召喚が終わるたびに同じキャラを買い足す。召喚炉ごとに、役割を1つ決める。「軍」は工区長の出陣についてくる。「攻め」はまとまると自動で攻め込む。「守り」は自分の工区で戦う。どのキャラも、どの役割にも就ける。役割はいつでも変えられ、もう召喚したキャラも、いっしょに変わる。"],
        ["指揮","左の「指揮」か{sortie}キーで開く。3つの部隊の人数、命令、召喚炉の役割を、まとめて見て変えられる。召喚炉を選んで「指示」を開くと、その炉だけに別の命令を出せる。守りなら、全体、橋、本部、地図で選んだ場所、敵を追う距離まで決められる。人数の上限は、召喚炉ごとに決まり、レベルと研究で増える。"],
["攻めの出撃","攻めの部隊は、はじめは"+S.squad+"体そろうたびに自動で出撃する。数は4体、8体、12体、満員から選べる。「夜に合わせて」や「自分で合図」にも変えられる。渡る橋は、指揮の画面か、地図の橋で選ぶ。橋は2つ以上選べて、均等に分かれる。橋ごとに、相手の守りの厚さも出る。"],...(match?.pair?[["味方と助け合う","左の「味方」から開く。{give}キーは物資、{say}キーは連絡。ジェム、米、砲弾、銃弾を送ると、4秒で味方の本部に届く。弾は、自分の塔が半分より多く持っている分から集める。連絡では、スタンプ、地図の場所を指す合図、文字のチャット、マイクが使える（チャットとマイクは味方が人の時）。どれも相手の組には届かない。CPUの味方もスタンプと合図に応え、熟練と鬼は頼まなくても助けてくれる。"]]:[]),
        ["ボス","研究の「ボス」の列で、ボス召喚施設を解禁する。施設を1つ建て、ボスと橋を選んで召喚する。儀式のあと、ボスが相手の工区へ攻め込む。召喚できるのは1体ずつで、倒されるまで次は呼べない。倒されたあとも、待ち時間がある。ボスにはそれぞれ得意な相手がある。速攻、壁と兵、塔、電気、味方の大軍、盾、三段変化、決戦から、相手の守りに合わせて選ぶ。最終古代兵器は強いが、技のあと3秒は冷却中で、受ける傷が1.6倍になる。ボスの技は、地面の円が満ちた時に当たる。施設のレベルを上げると、ボスが強くなり、待ち時間が短くなる。"],
        ["号令","米を使って、その出撃だけを強くする。突撃は速く、鉄の隊列は傷が減り、煙幕は渡ってすぐの間、塔に狙われない。出撃を「夜に合わせて」にすると、相手が夜の敵と戦う時に攻め込める。"]]:[]),
      ["操作",padOn()?"スティックで場所を選び、"+gamepad.ok+"で建てる。LBとRB（L1とR1）で施設を切りかえ、スタートボタンでメニュー。":touch()?"下の絵（採掘、工場、守り、支援）を押すと、施設の一覧が開く。施設を選び、地図をタップして建てる。一覧の「?」で説明が出る。1回のタップで置くか、2回で置くかは、施設を選んだ時に出るボタンか、メニューで変えられる。防壁はなぞって続けて置ける。1本指で地図を動かし、2本指で拡大と縮小。":"下の施設をクリックして選び、置きたい場所をクリックして建てる。{groupQ}・{groupW}・{groupE}・{groupR}で組を選び、続けて数字を押すと、その施設がマウスの位置に建つ。{groupW}の後に1なら、採掘機。同じ文字をもう一度押すと、建てずに次の施設へ持ちかえる。右クリックで取り消し。防壁はなぞって続けて置ける。地図はドラッグか矢印キー、拡大はホイール、{home}で本部へ。施設を選んで、{up}か{raise}で強化、{fold}で強化メニュー、{most}で10段階、{evolve}で進化、{all}で同じ種類をすべて1段階、{even}でレベルをそろえる、{out}で撤去。施設にカーソルを合わせるだけでも、{up}・{most}・{all}・{even}・{out}が使える。{study}で研究、{sortie}で出撃の準備、もう一度{sortie}で出撃、"+(match?.pair?"{say}で味方に連絡（開いている間は数字キーでスタンプ、Enterで文字）、{give}で物資、{mic}でマイク、":"")+"{visit}で相手を見る、{stop}で一時停止、{fast}で早送り。停止中も建てられる。キーは、メニューの「キー設定」で変えられる。"]]){
      list.append(make("dt","",a),make("dd","",K.tell(b)))}
    panel({title:"遊び方",kind:"menu",escape:()=>{shut();pause()},body:[list,push("戻る","primary",()=>{shut();pause()},true)]});
  }

  // ---- The menu of a building --------------------------------------------
  const picked=()=>chosen<0||!match?null:chosen===core()?S.centre(match.me):match.me.b[chosen];
  function choose(i){
    if(i>=0&&shopping)shop("");if(i>=0&&desk)sortie(false);if(i>=0&&aiding)allies(false);
    if(i>=0&&match.me.g.inCore(i))i=core();if(i!==chosen)tell=unfold=false;chosen=i;if(i>=0)lane=wand="";const p=dom.plot,b=picked();p.replaceChildren();p.hidden=!b;p.sign="";if(!b){chosen=-1;dom.root.dataset.chosen="false";for(const o of Object.values(dom.doing)){o.disabled=false;o.cost.textContent=""}return}
    dom.root.dataset.chosen="true";menu();stand();
  }
  // The other half of the plate at the left: what a level is worth, ten levels at once, and one level for all of the kind.
  function spread(on=!unfold){const b=picked();if(!b||b.k==="relay")return;unfold=on;play("tap");menu();stand()}
  function stand(){
    const p=dom.plot;
    // The view slides until the building stands clear between the name above and the plates below.
    const [,y]=spot(chosen),side=innerWidth>=560&&innerHeight<540,low=p.plates.getBoundingClientRect().top-56,high=!side?p.head.getBoundingClientRect().bottom+44:innerHeight*.24,to=high>low?(high+low)/2:clamp(y,high,low);
    if(Math.abs(y-to)>2){goal=null;cam.y+=(y-to)*dpr/cam.z;hold()}
  }
  const worth={core:"本部の研究点、体力、砲の威力が上がる。",mine:"採掘が速くなる。数字は、1秒あたりに増えるジェムの量。",paddy:"収穫が速くなる。数字は、1秒あたりに増える米の量。",quarry:"切り出しが速くなる。数字は、1秒あたりの石の量。",coal:"採掘が速くなる。数字は、1秒あたりの石炭の量。",shells:"砲弾を速く作る。数字は、石が足りている時の1秒あたりの量。",rounds:"銃弾を速く作る。数字は、石と石炭が足りている時の1秒あたりの量。",power:"発電が速くなり、ためられる電力も増える。",lab:"研究が速くなる。数字は、1秒あたりに増える研究点。",cannon:"砲弾の威力が上がる。",gun:"銃弾の威力が上がる。",tesla:"電撃の威力が上がる。",laser:"熱線の威力が上がる。",camp:"召喚する敵が強くなり、召喚も速くなる。",lamp:"照らす範囲が広がる。",magazine:"ためられる弾が増え、配るのも速くなる。Lv.5とLv.10で範囲も広がる。",shield:"守る範囲が広がり、受け止める力も増える。"};
  // The ammunition inside a building: [name, now, most].
  const holding=(s,b)=>b.k==="magazine"?[["砲弾",b.shell,S.holds(b.lv).shell],["銃弾",b.round,S.holds(b.lv).round]]:S.kinds[b.k]?.ammo?[["弾",b.ammo,S.cap(b)]]:[];
  const plenty=v=>v>.5?2:v>.25?1:0,loadInk=["#ff5a48","#ffc83c","#7ee05c"];
  // Rebuilt only when something on it changes; the numbers that move are filled in by refresh().
  // Above: the name and the health. Below left: what it does, and its next level. Below right: the way it grows.
  function menu(){
    const p=dom.plot,s=match.me,b=picked(),hq=b.k==="core",k=hq?{name:"中央本部",note:"壊されると負け。研究は、ここで行う"}:S.kinds[b.k],fixed=b.k==="relay",top=b.lv>=S.maxLevel,at=p.contains(document.activeElement)?chosenButtons().indexOf(document.activeElement):-1;
    p.replaceChildren();p.evo=p.queue=p.lair=p.learn=null;p.dataset.kind=b.k;p.sign=signOf(b);
    const head=p.head=make("header"),bar=make("div","sg-name"),life=make("div","sg-life"),meter=make("progress"),ask=push("?","sg-ask",()=>{tell=!tell;play("tap");menu()}),close=push("×","sg-close",()=>choose(-1));
    meter.max=1;meter.setAttribute("aria-label","耐久");ask.setAttribute("aria-label","説明");ask.setAttribute("aria-pressed",String(tell));close.setAttribute("aria-label","閉じる");p.life=meter;p.hp=make("span");life.append(meter,p.hp);
    const name=make("h3","",E.title(b)||k.name);if(!fixed)name.append(make("b",top?"top":"","Lv."+b.lv));
    // Every button that does the same thing, on the plates and on the pad, is filled in by refresh().
    p.acts={up:[],most:[],all:[],even:[],out:[]};
    if(!hq){const out=push("","sg-scrap",()=>scrap()),mark=dom.doing.out.querySelector("canvas");out.setAttribute("aria-label","撤去");out.title="撤去";out.cost=make("i");out.append(copied(mark),out.cost,K.cap("out"));bar.append(out);p.acts.out.push(out)}
    bar.append(picture(faceOf(b)),name,ask,close);head.append(bar,life);if(tell)head.append(make("p","sg-role",k.note));
    const plates=p.plates=make("div","sg-plates"),side=make("div","sg-raise"),base=make("section","sg-base"),facts=make("div"),row=make("dl","sg-now"),stats=S.stats(s,b);
    for(const [what,now] of stats){const d=make("div");d.append(make("dt","",what),make("dd","",fine(now)));row.append(d)}
    p.load=make("p","sg-note");p.gauges=hq?[]:holding(s,b).map(([name])=>{const box=make("div","sg-ammo"),bar=make("progress"),n=make("span");bar.max=1;bar.setAttribute("aria-label",name+"の残り");box.append(make("b","",name),bar,n);return {box,bar,n}});
    facts.append(row,...p.gauges.map(v=>v.box),p.load);base.append(facts);
    if(!fixed){
      const up=push("","primary sg-up",()=>raise()),fold=push("","tool sg-fold",()=>spread());up.cost=make("b");up.setAttribute("aria-label","1段階強化");if(top)up.append(make("span","","最大"));else up.append(picture("ore"),up.cost,K.cap("raise"));p.acts.up.push(up);
      fold.setAttribute("aria-label","強化のメニュー");fold.setAttribute("aria-expanded",String(unfold));fold.append(make("u"),K.cap("fold"));base.append(up,fold);
      if(unfold){
        const box=make("section","sg-fan"),cap=make("div","sg-cap"),shut=push("×","sg-close",()=>spread(false)),table=make("dl","sg-stats");shut.setAttribute("aria-label","メニューを閉じる");cap.append(make("h4","",(stats[0]?.[0]||"強化").replace("/秒","の速さ")),shut);
        for(const [what,now,next] of stats)if(!top&&fine(now)!==fine(next)){const v=make("dd","",fine(now));v.append(make("i","","→"),make("em","",fine(next)));table.append(make("dt","",what),v)}
        box.append(cap,make("p","",worth[b.k]||"強化すると、丈夫になり、働きも良くなる。"));if(table.children.length)box.append(table);
        const act=(id,label,fn)=>{const n=push("","primary sg-lift",fn);n.word=make("span","",label);n.partly=make("small");n.cost=make("b");n.append(n.word,n.partly,picture("ore"),n.cost);p.acts[id].push(n);box.append(n)};
        act("most","レベルアップ+10",()=>raiseMax());if(!hq)act("all","すべてレベルアップ",()=>raiseAll());if(!hq)act("even","同じ種類のレベルをそろえる",()=>raiseAll(true));side.append(box);
      }
    }
    if(roomy())for(const [id,o] of Object.entries(dom.doing)){o.cost.textContent="";o.disabled=id==="out"?hq:fixed||hq&&(id==="all"||id==="even");if(!o.disabled)p.acts[id].push(o)}
    side.append(base);plates.dataset.open=String(unfold&&!fixed);
    plates.append(side);const more=hq?advice(p):b.k==="camp"?summons(p,b):b.k==="altar"?lairs(p):E.trees[b.k]?growth(p,b):null;if(more)plates.append(more);
    p.append(head,plates);refresh();if(at>=0)chosenButtons()[at]?.focus();
  }
  // The three parts a furnace can have: a sign and a colour each, the same everywhere on the screen.
  const inks={army:"#ffd24a",attack:"#ff7258",guard:"#62b8ff"},crests={
    army:["00010000","00111000","11111110","01111100","00111000","01101100","01000100"],
    attack:["00000011","00000111","10001110","11011100","01111000","00110000","11011000"],
    guard:["11111110","11111110","11111110","11111110","01111100","00111000","00010000"]};
  function emblem(role,k=3){
    const c=make("canvas"),g=c.getContext("2d");c.width=c.height=10*k;c.className="sg-crest";c.setAttribute("aria-hidden","true");
    for(const [col,o] of [[ink,1],[inks[role],0]]){g.fillStyle=col;crests[role].forEach((row,y)=>[...row].forEach((v,x)=>{if(v==="1")g.fillRect((x+1-o*.5)*k,(y+1.5-o*.5)*k,k*(1+o),k*(1+o))}))}return c;
  }
  const campName=b=>"召喚炉"+b.no;
  function appoint(b,role){
    const s=match.me;if(!S.assign(s,b.i,role))return;play("cable");
    say(campName(b)+"は「"+S.roles[role].name+"」。"+{army:"出陣すると、ついてくる",attack:"相手の工区へ攻め込む",guard:"自分の工区を守る"}[role],2.6);
  }
  // Three buttons, one of them pressed. small: only the signs, for the list of all furnaces.
  function parts(b,then,small=false){
    const g=make("div",small?"sg-part small":"sg-part");g.setAttribute("role","group");g.setAttribute("aria-label",campName(b)+"の役割");
    for(const [k,v] of Object.entries(S.roles)){if(match.solo&&k==="attack")continue;const o=push("","",()=>{appoint(b,k);then()});o.dataset.role=k;o.title=v.note;o.setAttribute("aria-label",v.name);o.setAttribute("aria-pressed",String(b.role===k));o.append(emblem(k),make("b","",v.name));g.append(o)}
    return g;
  }
  // The orders of one furnace. Folded they are one line; any press gives the furnace orders of its own.
  function ordersOf(box,p,b){
    const s=match.me,own=S.ownOf(b),again=fn=>()=>{fn();play("tap");menu()},fold=push("","tool sg-fine",again(()=>{plan.fine=!plan.fine}));
    fold.append(make("b","",own?"個別の指示":"指示（全体と同じ）"),make("span","",gist(s,b)),make("i","",plan.fine?"閉じる":"変える"));fold.dataset.own=String(!!own);fold.setAttribute("aria-expanded",String(!!plan.fine));box.append(fold);p.watch=null;
    if(!plan.fine)return;
    const now=make("div","sg-orders");now.dataset.role=b.role;box.append(now);
    p.watch=directions(now,b.role,S.orderOf(s,b),change=>S.direct(s,b.i,change),again,b).watch;
    if(b.role==="attack"){const go=push("","primary",()=>{const n=S.launchAll(s,b.i);if(!n){say(S.prep(s)?"準備期間が終わるまでは出撃できません":"この召喚炉には、出撃できるキャラがいません",2);play("deny")}drain();refresh()});go.append(make("span","","この炉だけ、今すぐ出撃"));now.append(go)}
    const row=make("div","sg-pair"),same=push("同じ役割の炉へ写す","tool",()=>{const n=S.copyOwn(s,b.i);play(n?"tap":"deny");say(n?n+"つの召喚炉に、同じ指示を写した":"同じ役割の召喚炉が、ほかにありません",1.8)}),back=push("全体と同じに戻す","tool",again(()=>S.detach(s,b.i,false)));back.disabled=!own;row.append(same,back);now.append(row);
  }
  // What a furnace is to call: its part, whom, the line of orders, and how it goes on.
  function summons(p,b){
    const s=match.me,box=make("section","sg-call"),row=make("div","sg-units"),opts=make("div","sg-opts"),flip=(label,on,fn)=>{const o=push(label,"tool",()=>{fn();play("tap");menu()});o.setAttribute("aria-pressed",String(!!on));opts.append(o);return o};
    box.append(make("h4","","① "+campName(b)+"の役割"),parts(b,()=>menu()),make("p","sg-note",S.roles[b.role].note));ordersOf(box,p,b);
    p.calls=[];p.men=make("b");const cap=make("h4","","② 押すと素材を払ってストック");cap.append(p.men);
    for(const u of S.party){const t=S.recruits[u],shut=!S.canCall(s,u),o=push("","tool",()=>{
        const want=bulk?5:1,got=S.enlist(s,b.i,u,want),lack={ore:"ジェム",rice:"米"}[S.short(s,t)];if(got<want)say((got?got+"体だけストックした。":"")+(lack?lack+"が足りません":"ストックは1種類につき"+S.mostOrders+"体までです"),1.8);play(got?"furnace":"deny");refresh()}),many=make("u"),left=make("em");p.calls.push([o,t,u,many,left]);
      o.disabled=shut;o.title=t.note;o.append(picture(u),make("b","",t.name),left,many,make("small","",shut?"研究「"+S.study[t.need].name+"」で解禁":"ジェム"+S.oreOf(match.me,t)+"・米"+t.rice));if(shut)left.textContent=t.trait;
      // Whom the part suits best.
      if(!shut&&t.best===b.role){o.classList.add("fit");o.append(make("i","","おすすめ"))}row.append(o)}
    p.queue=make("div","sg-queue");p.queue.setAttribute("aria-label","ストック");
    flip("くり返す",b.loop,()=>S.repeat(s,b.i,!b.loop)).title="1体の召喚が終わるたびに、同じキャラの素材を払って、ストックに足す";flip("5体ずつ",bulk,()=>{bulk=!bulk});
    const same=push("全炉へ写す","tool",()=>{const n=S.copyOrders(s,b.i);play(n?"furnace":"deny");say(n?"ほかの召喚炉に、合わせて"+n+"体をストックした":b.queue.length||b.calls.length?"素材が足りないか、ストックがいっぱいです":"写すストックがありません",1.8);refresh()});same.disabled=S.count(s,"camp")<2;opts.append(same,push("全部取り消す","tool",()=>{S.cancel(s,b.i);refresh()}));
    const go=push("","primary sg-study",()=>sortie(true,b.role));go.append(make("span","","「"+S.roles[b.role].name+"」に命令する"),K.cap("sortie"));
    box.append(cap,row,p.queue,opts,go);return box;
  }
  // wanted: the boss picked in the menu. exit: the bridge it will take, -1 the nearest.
  let wanted="dragon",exit=-1;
  function summon(){
    const s=match?.me;if(!s||match.done||waiting()||s.over)return;const why=S.bossBar(s,wanted);
    if(why){say(why,2.4);play("deny");return}
    S.callBoss(s,wanted,exit);drain();if(match&&!match.done&&!roomy())choose(-1);
  }
  function lairNow(p,s){
    const v=p.lair,b=s.boss,why=S.bossBar(s,wanted),total=b?.left>0?S.riteOf(b.type):s.bossSpan;
    put(v.state,"textContent",b?.left>0?S.troops[b.type].name+"を召喚中　あと"+Math.ceil(b.left)+"秒":b?S.troops[b.type].name+"が戦っている。倒されるまで、次は召喚できない":s.bossWait>0?"次の召喚まで　あと"+Math.ceil(s.bossWait)+"秒":S.prep(s)?"準備期間のあとに召喚できる":"召喚できるボスは1体ずつ");
    v.bar.hidden=!(b?.left>0||!b&&s.bossWait>0);put(v.bar,"value",1-(b?.left>0?b.left:s.bossWait)/total);
    put(v.why,"textContent",S.troops[wanted].name+"を召喚");v.go.disabled=!!why;v.go.title=why;
  }
  function lairs(p){
    const s=match.me,box=make("section","sg-call sg-lair"),row=make("div","sg-units"),ways=make("div","sg-ways"),state=make("p","sg-boss"),bar=make("progress"),why=make("span"),go=push("","primary sg-study",()=>summon());
    if(!S.canBoss(s,wanted))wanted=S.lair.filter(k=>S.canBoss(s,k)).pop()||"dragon";
    for(const k of S.lair){const v=S.bosses[k],shut=!S.canBoss(s,k),o=push("","tool",()=>{wanted=k;play("tap");menu()});
      o.disabled=shut;o.title=v.note;o.setAttribute("aria-pressed",String(k===wanted));o.append(picture(k),make("b","",S.troops[k].name),make("i","sg-sort",v.sort),make("small","",shut?"研究「"+S.study[v.need].name+"」で解禁":"ジェム"+v.ore+"・米"+v.rice));row.append(o)}
    for(const n of [-1,...s.spans.keys()]){const o=push(n<0?"近い橋":bridgeName(n),"tool",()=>{exit=n;play("tap");menu()});o.setAttribute("aria-pressed",String(exit===n));ways.append(o)}
    bar.max=1;bar.setAttribute("aria-hidden","true");go.append(why);p.lair={state,bar,go,why};
    const v=S.bosses[wanted],traits=make("dl","sg-traits");for(const [a,b] of [["得意",v.good],["苦手",v.bad],["時間","儀式"+v.rite+"秒、倒された後の待ち"+Math.round(v.rest*S.calm(s,S.altar(s)?.lv||1))+"秒"]])traits.append(make("dt","",a),make("dd","",b));
    box.append(row,ways,state,bar,make("p","sg-role",v.note),traits,go);return box;
  }
  // A way of growing as dots and lines: done, next, and what lies behind it. nodes: {x, y, state, from, name}.
  function path(nodes){
    const ns="http://www.w3.org/2000/svg",el=(n,o)=>{const e=document.createElementNS(ns,n);for(const k in o)e.setAttribute(k,o[k]);return e},far=Math.max(...nodes.map(n=>n.x)),step=roomy()||innerHeight<540?28:clamp(Math.floor(Math.min(200,innerWidth-182)/far),28,64),w=far*step+16,h=Math.max(...nodes.map(n=>n.y))*18+16,at=n=>[n.x*step+8,n.y*18+8];
    const svg=el("svg",{viewBox:"0 0 "+w+" "+h,width:w,height:h,class:"sg-path","aria-hidden":"true"});
    for(const n of nodes)if(n.from){const [x,y]=at(n.from),[u,v]=at(n);svg.append(el("path",{d:"M"+x+" "+y+"L"+(u-14)+" "+v+"L"+u+" "+v,"data-state":n.state}))}
    for(const n of nodes){const [x,y]=at(n),c=el("circle",{cx:x,cy:y,r:n.state==="next"?6:5,"data-state":n.state}),t=el("title",{});t.textContent=n.name;c.append(t);svg.append(c)}
    return svg;
  }
  // The headquarters: the studies that can be done now, the cheapest first, and the row the shown one belongs to.
  function advice(p){
    const s=match.me,open=S.studies.filter(v=>S.ready(s,v.id)).sort((a,b)=>S.fee(s,a.id)-S.fee(s,b.id)),box=make("section","sg-evo"),top=make("div","sg-evo-top"),all=push("研究の一覧","tool sg-study",()=>research());all.append(K.cap("study"));top.append(make("b","","研究"));
    const v=open[turnStudy%Math.max(1,open.length)];if(!v){top.append(all);box.append(top,make("p","sg-role","すべて研究済み"));return box}
    let root=v;const known=id=>S.studies.find(o=>o.id===id);while(root.from&&known(root.from))root=known(root.from);
    const nodes=[];let lane=0;const grow=(o,x,from)=>{const n={x,y:lane,from,name:o.name,state:S.rank(s,o.id)>=S.steps(o.id).length?"done":o===v?"next":"later"};nodes.push(n);S.studies.filter(q=>q.from===o.id).forEach((q,k)=>{if(k)lane++;grow(q,x+1,n)})};grow(root,0,null);
    top.append(path(nodes),all);const go=push("","tool sg-road",()=>{if(S.learn(s,v.id)){turnStudy=0;if(arms[v.id]){bag.weapon=arms[v.id];F.arm(s,bag.weapon);store()}drain();say("研究「"+v.name+"」",1.6);menu()}else{say("研究点が足りません（"+S.fee(s,v.id)+"必要）",1.6);play("deny")}}),cost=make("i"),price=make("span");
    cost.append(picture("rp"),price);go.append(arms[v.id]?copied(F.blade(arms[v.id])):picture(badge[v.id]||"rp"),make("b","",v.name),make("small","",v.note),cost,K.cap("evolve"));p.learn={o:go,cost:price,id:v.id};box.append(top,go);
    if(open.length>1){const other=push("ほかの研究を見る（"+(turnStudy%open.length+1)+"/"+open.length+"）","tool sg-other",()=>{turnStudy++;play("tap");menu()});box.append(other)}
    return box;
  }
  // Evolutions: one shared line, then two roads. Only the steps that can come next are offered.
  let whole=false;
  const faceOf=b=>{const n=E.at(b,"a"),m=E.at(b,"b");return b.k==="relay"?n+m?"relay:"+n+m:"relay":(n||m?b.k+":"+(n?"a"+n:"b"+m):b.k)+(b.lv>=10?"@"+Math.floor(b.lv/10):"")};
  function growth(p,b){
    const t=E.trees[b.k],box=make("section","sg-evo"),top=make("div","sg-evo-top"),all=push("同じ種類も","tool",()=>{whole=!whole;menu()}),way=r=>r==="base"?t.base:t[r].steps,nodes=[];p.evo=[];
    all.title="同じ段階の施設を、まとめて進化させる";all.setAttribute("aria-pressed",String(whole));
    let last=null;for(const road of E.roads){let from=road==="base"?null:last;const {n,shut}=E.next(b,road);
      for(const [k,v] of way(road).entries()){const o={x:(road==="base"?0:t.base.length)+k,y:road==="base"?.5:road==="a"?0:1,from,name:v.name,state:k<n?"done":k===n&&!shut?"next":"later"};nodes.push(o);from=o}if(road==="base")last=from}
    top.append(make("b","","進化"),path(nodes),all);box.append(top);
    const open=E.roads.filter(r=>{const {step,shut}=E.next(b,r);return step&&!shut});
    for(const [n,road] of open.entries()){
      const {step,n:at,shut}=E.next(b,road),o=push("","tool sg-road",()=>evolve(road)),cost=make("i"),price=make("span");o.dataset.road=road;cost.append(picture("ore"),price);
      o.append(picture(road==="base"?faceOf(b):b.k+":"+(b.k==="relay"?road==="a"?at+1+""+E.at(b,"b"):E.at(b,"a")+""+(at+1):road+(at+1))),make("b","",step.name),make("small","",step.note),cost,K.cap(open.length>1?String(n+1):"evolve"));
      o.setAttribute("aria-label",(road==="base"?"共通の強化":t[road].tag+"の道")+"　"+step.name);p.evo.push({o,cost:price,road,step,shut});box.append(o);
    }
    if(!open.length)box.append(make("p","sg-role","進化はすべて完了"));
    else if(open.length===1&&open[0]==="base")box.append(make("p","sg-role","この先は「"+t.a.name+"」"+(t.both?"と":"か")+"「"+t.b.name+"」"));
    return box;
  }
  function evolve(road){
    const s=match?.me,b=picked();if(!b||match.done||b.k==="core"||!E.trees[b.k])return;const {step,shut}=E.next(b,road),cost=S.evolvePrice(s,b,road);
    if(b.raise)say("建設中です",1.4);else if(!step)say("この道は最後まで進化済みです",1.6);else if(shut)say(shut,1.8);
    else if(s.ore<cost)say("進化にはジェムが"+cost+"必要です",1.6);
    else{const n=whole?S.evolveAll(s,chosen,road):+S.evolve(s,chosen,road);drain();say(step.name+(n>1?"　"+n+"基を進化":"に進化"),2);menu();return}
    play("deny");
  }
  const signOf=b=>[b.k,b.evo,whole,roomy(),tell,unfold,b.k==="core"&&turnStudy,b.lv,b.unit,b.loop,b.role,b.k==="camp"&&JSON.stringify(S.orderOf(match.me,b))+!!S.ownOf(b)+plan.fine+plan.more,bulk,b.k==="camp"&&S.count(match.me,"camp")>1,!!b.raise,Object.values(match.me.done).join(""),b.k==="altar"&&wanted+exit].join();
  function refresh(){
    const p=dom.plot,s=match.me,b=picked();if(!b||match.done){if(chosen>=0)choose(-1);return}
    if(p.sign!==signOf(b)){menu();return}
    const hq=b.k==="core",k=S.kinds[b.k]||{},a=p.acts,price=v=>v<Infinity?short(v):"";
    put(p.life,"value",b.hp/b.max);put(p.hp,"textContent",Math.ceil(b.hp)+" / "+b.max);
    const load=k.ammo?b.ammo<=0?"弾切れ":"":b.k==="magazine"?"":b.k==="shells"?"石 "+b.stone:b.k==="rounds"?"石 "+b.stone+"・石炭 "+b.coal:b.k==="power"?"石炭 "+b.coal:b.k==="camp"?"ストック "+(b.queue.length+b.calls.length)+({order:"・キャラを押して召喚",full:"・満員",rice:"・米が足りない",ore:"・ジェムが足りない"}[S.idle(s,b)]||"・召喚中"):hq?"":b.k==="relay"?"荷を運ぶ範囲を広げる":"",aid=hq?null:S.support(s,b),helped=aid&&Math.max(aid.dig*!!k.on,aid.work*!k.on);
    if(!hq)holding(s,b).forEach(([,now,most],n)=>{const o=p.gauges[n];put(o.bar,"value",now/most);put(o.n,"textContent",Math.floor(now)+" / "+most);const v=String(b.k==="magazine"?2:plenty(now/most));if(o.box.dataset.v!==v)o.box.dataset.v=v});
    put(p.load,"textContent",[b.raise?"建設中":"",load,hq||S.linked(s,b.i)?"":"範囲外で止まっている",helped>1?"索道塔の支援 +"+Math.round(helped*100-100)+"%":""].filter(Boolean).join("　"));
    if(b.k!=="relay"){
      const each=(id,fn)=>{for(const o of a[id])fn(o,o.dataset.id===id)},cost=b.lv<S.maxLevel&&!b.raise?S.upgradePrice(s,b):Infinity,mates=hq?[]:s.b.filter(c=>c?.k===b.k);
      each("up",(o,pad)=>{if(!pad)put(o.cost,"textContent",price(cost));o.disabled=!(s.ore>=cost)});
      // The whole bill, and a word when the gems pay only for a part of it.
      const show=(id,r,done)=>each(id,(o,pad)=>{o.disabled=!r.n;put(o.cost,"textContent",r.all?short(r.total):pad?"":done);if(!pad)put(o.partly,"textContent",r.n&&r.n<r.all?"一部だけできます（"+(id==="most"?"+"+r.n:r.n+(id==="all"?"基":"段階"))+"　"+short(r.cost)+"）":"")});
      show("most",S.forecast(s,[b],Math.min(S.maxLevel,b.lv+10)),b.raise?"建設中":"最大");show("all",round(s,mates),"最大");show("even",S.forecast(s,mates,b.lv),"済み");each("even",(o,pad)=>{if(!pad)put(o.word,"textContent","同じ種類をLv."+b.lv+"にそろえる")});
    }
    if(p.learn){const f=S.fee(s,p.learn.id);put(p.learn.cost,"textContent",s.free?"0":s.rp>=f?String(f):Math.floor(s.rp)+" / "+f);p.learn.o.classList.toggle("short",!s.free&&s.rp<f)}
    for(const {o,cost,road,step,shut} of p.evo||[]){const v=S.evolvePrice(s,b,road),n=whole&&step?s.b.filter(c=>c?.k===b.k&&!c.raise&&E.at(c,road)===E.at(b,road)&&!E.next(c,road).shut).length:1;put(cost,"textContent",!step?"完了":n>1?price(v*n)+"・"+n+"基":price(v));o.classList.toggle("short",s.ore<v);o.disabled=!step||!!shut||!!b.raise||s.ore<v}
    for(const o of a.out)put(o.cost,"textContent","+"+short(S.refund(s,b)));
    if(p.queue){orders(p,s,b);if(p.watch)watch(s).forEach((v,n)=>{put(p.watch[n],"textContent",v);p.watch[n].dataset.v=v})}if(p.lair)lairNow(p,s);
  }
  const roomy=()=>innerWidth>=760&&innerHeight>=540;
  // One level for every building of a kind, the lowest first: how many the gems reach, and the bill.
  const turnOf=list=>list.filter(b=>!b.raise&&b.lv<S.maxLevel).sort((a,b)=>a.lv-b.lv);
  const round=(s,list)=>{const r={n:0,cost:0,all:0,total:0};for(const b of turnOf(list)){r.all++;r.total+=S.upgradePrice(s,b);if(r.total<=s.ore){r.n++;r.cost=r.total}}return r};
  // The keys work on the building whose menu is open, or else on the one under the pointer.
  const under=()=>!match||match.done?-1:chosen>=0?chosen:!aimed||cur<0||tool||clearing||flagging?-1:match.me.g.inCore(cur)?core():match.me.b[cur]?cur:-1;
  function raise(){const i=under();if(i<0)return;if(S.upgrade(match.me,i))drain();else if(chosen<0){play("deny");say(match.me.b[i]?.k==="relay"?"索道塔は、クリックして進化させる":(match.me.b[i]||S.centre(match.me)).lv>=S.maxLevel?"最大レベルです":match.me.b[i]?.raise?"建設中です":"ジェムが足りません",1.4)}}
  // Pressing the building whose menu is open raises it on the spot.
  function boost(){
    const s=match.me,b=picked();if(!b||b.k==="relay")return;const p=b.lv<S.maxLevel?S.upgradePrice(s,b):0;
    if(b.raise)say("建設中です",1.4);else if(!p)say("最大レベルです",1.4);else if(s.ore<p){say("強化にはジェムが"+p+"必要です",1.6);play("deny")}else raise();
  }
  // Night now. During the quiet first day this ends it for everybody.
  function early(){for(const y of S.prep(match.me)?match.yards:[match.my])S.hurry(y.s)}
  // The line of orders of a furnace, equal ones together. Pressing a group takes one out.
  function orders(p,s,b){
    const n=S.ofCamp(s,b.i),most=S.holdOf(s,b);put(p.men,"textContent",n+" / "+most+"体");p.men.classList.toggle("full",n>=most);for(const [o,t] of p.calls)o.classList.toggle("poor",!o.disabled&&!!S.short(s,t));
    // Every kind has its own line: how many are still to come, and how far the one being called has got.
    const pace=S.callPace(s,b),word=(u,c)=>c?pace?Math.max(1,Math.ceil(c.left/pace))+"秒":"停止":b.queue.includes(u)?"満員":"",part=c=>c?((1-Math.max(0,c.left)/c.span)*100).toFixed(1)+"%":"0%";
    for(const [o,t,u,many,left] of p.calls){const c=b.calls.find(c=>c.u===u),n=S.ordered(b,u);put(many,"textContent",n?"×"+n:"");put(left,"textContent",c?"あと"+word(u,c):n?"満員":t.trait+(o.disabled||!pace?"":" "+Math.round(t.time/pace)+"秒"));o.classList.toggle("on",!!c);o.style.setProperty("--k",part(c))}
    const kinds=S.party.filter(u=>S.ordered(b,u)),key=kinds.join();
    if(p.queue.key!==key||!p.queue.children.length){p.queue.key=key;p.queue.replaceChildren();p.lines=[];
      for(const u of kinds){const o=push("","tool",()=>{if(S.cancel(s,b.i,u))play("tap");refresh()}),n=make("b"),left=make("small");o.setAttribute("aria-label",S.recruits[u].name+"を1体取り消して、素材を戻す");o.title="押すと1体取り消して、素材が全部戻る";o.append(picture(u),n,left,make("i","","−"));p.queue.append(o);p.lines.push([o,u,n,left])}
      if(!kinds.length)p.queue.append(make("small","","ストックなし。上のキャラを押すと、素材を払って召喚する"));}
    for(const [o,u,n,left] of p.lines){const c=b.calls.find(c=>c.u===u);put(n,"textContent","×"+S.ordered(b,u));put(left,"textContent",word(u,c));o.style.setProperty("--k",part(c))}
  }

  // ---- The command board --------------------------------------------------
  // One place for everybody who has been summoned: the three parts with their numbers, the orders of the part that is open, and which furnace has which part.
  const bridgesOf=list=>!list.length||list[0]<0?"近い橋":[...list].sort((a,b)=>a-b).map(bridgeName).join("と"),bridgeName=n=>"橋"+(n+1);
  // How thick the far side of each bridge is held, against the others.
  function watch(s){
    const y=target(match.my);if(!y)return s.spans.map(()=>"");
    const v=s.spans.map(r=>siegeAI.guard(y.s,r)),mean=v.reduce((a,b)=>a+b,0)/v.length;
    return v.map(n=>n<8?"無防備":n<mean*.75?"手薄":n>mean*1.25?"厳重":"並");
  }
  // The orders of one part as rows of buttons, on the board for everybody and in a furnace for its own.
  // o: the orders as they are. set: takes what changes. again: wraps a press so that everything is drawn anew. b: the furnace, or null.
  function directions(box,role,o,set,again,b=null){
    const s=match.me,seen={watch:null,cries:null};
    const group=(title,cls="")=>{const g=make("div","sg-pick "+cls);g.setAttribute("role","group");g.setAttribute("aria-label",title);box.append(make("h4","",title),g);return g};
    const choice=(g,label,on,change)=>{const v=push("","tool",again(()=>set(typeof change==="function"?change():change))),small=make("small");v.append(make("span","",label),small);v.setAttribute("aria-pressed",String(on));g.append(v);return small},note=text=>box.append(make("p","sg-note",text));
    if(role==="army"){
      const g=group("命令（いつでも変えられる）");for(const [k,v] of Object.entries(R.orders))if(!s.solo||k!=="break")choice(g,v.name,o.order===k,{order:k});note(R.orders[o.order].note);
    }else if(role==="attack"){
      const g=group("出撃のしかた");for(const [k,v] of Object.entries(S.starts))choice(g,v.name,o.start===k,{start:k});
      if(o.start==="auto"){const n=group("何体そろったら出撃するか");for(const k of S.sizes)choice(n,k?k+"体":"満員",o.size===k,{size:k})}else note(S.starts[o.start].note);
      const ways=group("渡る橋（2つ以上選ぶと、分かれて進む）","ways");choice(ways,"近い橋",!o.gates.length,{gates:[]});
      seen.watch=s.spans.map((_,n)=>choice(ways,String(n+1),o.gates.includes(n),()=>({gates:o.gates.includes(n)?o.gates.filter(v=>v!==n):[...o.gates,n]})));
      const fold=push(plan.more?"隊形と号令を閉じる":"隊形："+S.forms[o.form].name+"　号令："+S.cries[o.cry].name,"tool sg-more2",again(()=>{plan.more=!plan.more}));fold.setAttribute("aria-expanded",String(plan.more));box.append(fold);
      if(plan.more){
        const shape=group("隊形","shape");for(const [k,v] of Object.entries(S.forms))choice(shape,v.name,o.form===k,{form:k});note(S.forms[o.form].note);
        const cry=group("号令（出撃のたびに米を使う）","cry");seen.cries=Object.entries(S.cries).map(([k,v])=>[k,choice(cry,v.name,o.cry===k,{cry:k})]);note(S.cries[o.cry].note);
      }
    }else{
      const g=group("持ち場","posts");for(const [k,v] of Object.entries(S.posts))if((b||!v.own)&&!(s.solo&&k==="bridge")){
        if(k!=="spot"){choice(g,v.name,o.post===k,{post:k});continue}
        const v2=push("","tool",()=>pinpoint(b));v2.append(make("span","",v.name),make("small"));v2.setAttribute("aria-pressed",String(o.post==="spot"));g.append(v2)}
      note(S.posts[o.post].note);
      if(b&&o.post==="bridge"){const ways=group("守る橋","ways");choice(ways,"全部",o.gate<0,{gate:-1});s.spans.forEach((_,n)=>choice(ways,String(n+1),o.gate===n,{gate:n}))}
      if(o.post!=="all"){const c=group("敵を追う距離");for(const [k,v] of Object.entries(S.chases))choice(c,v.name,o.chase===k,{chase:k});note(S.chases[o.chase].note)}
    }
    return seen;
  }
  // The orders of a furnace in a few words.
  function gist(s,b){
    const o=S.orderOf(s,b);
    return b.role==="army"?R.orders[o.order].name:b.role==="attack"?(o.start==="auto"?(o.size?o.size+"体":"満員")+"で出撃":S.starts[o.start].name)+"・"+bridgesOf(o.gates):(o.post==="bridge"&&o.gate>=0?bridgeName(o.gate)+"の前":o.post==="spot"?"旗の場所":S.posts[o.post].name)+(o.post==="all"?"":"・"+S.chases[o.chase].name);
  }
  // A place on the map for the guards of one furnace: the next press on the ground is taken for it.
  let pinned=-1;
  function pinpoint(b){pinned=b.i;choose(-1);select("");flagging="post";match.aim=null}
  function pin(x,y){
    const s=match.me,a=Math.floor(x),c=Math.floor(y-match.my.oy),i=s.g.inside(a,c)?S.at(a,c):-1;
    if(i<0||S.blocked(s.map[i])||s.g.inCore(i)){say("そこは守れません。自分の工区の、歩ける場所を選んでください",2);play("deny");return}
    const b=s.b[pinned];flagging="";if(b?.k!=="camp"||b.role!=="guard")return;S.direct(s,b.i,{post:"spot",spot:i});play("pick");say(campName(b)+"の守りは、旗の場所につく",2);plan.fine=true;if(roomy())choose(b.i);
  }
  const spotWord={name:"守る場所",ink:"#62b8ff"},flagWord=()=>flagging==="post"?spotWord:M.signals[flagging];
  function sortie(on=true,view=""){
    if(!dom)return;const s=match?.me;if(!on||!match||match.done||waiting()||s.over){desk=false;dom.board.hidden=true;dom.root.dataset.desk="false";return}
    if(tool||flagging)select("");choose(-1);allies(false);desk=true;dom.board.hidden=false;dom.root.dataset.desk="true";if(view)plan.view=view;else if(s.hero?.out)plan.view="army";if(match.solo&&plan.view==="attack")plan.view="guard";outfit();
  }
  const mostOf=(s,role)=>S.camps(s).reduce((n,b)=>n+(b.role===role?S.holdOf(s,b):0),0);
  function outfit(){
    const p=dom.board,s=match.me,h=s.hero,at=p.contains(document.activeElement)?chosenButtons().indexOf(document.activeElement):-1,again=fn=>()=>{fn();play("tap");outfit()},view=plan.view;
    p.replaceChildren();p.sign=signDesk(s);p.dataset.role=view;p.watch=p.cries=p.go=null;
    const head=make("header"),close=push("×","sg-close",()=>sortie(false));close.setAttribute("aria-label","閉じる");head.append(make("h3","","指揮"),close);p.append(head);
    const tabs=make("div","sg-corps");p.tabs=S.roleNames.filter(k=>!match.solo||k!=="attack").map(k=>{const o=push("","",again(()=>{plan.view=k})),n=make("b"),small=make("small");o.dataset.role=k;o.setAttribute("aria-pressed",String(k===view));o.append(emblem(k,4),make("span","",S.roles[k].name),n,small);tabs.append(o);return {k,n,small}});p.append(tabs);
    const now=make("section","sg-orders");now.dataset.role=view;p.append(now);
    p.faces=make("div","sg-faces");now.append(p.faces);
    // The common orders. Furnaces with their own do not hear them.
    const set=change=>{if(view==="army")R.command(s,change.order);else if(view==="attack")Object.assign(s.assault,change);else Object.assign(s,change)},own=S.camps(s).filter(b=>S.ownOf(b,view));
    const seen=directions(now,view,S.common(s,view),set,again);p.watch=seen.watch;p.cries=seen.cries;
    if(own.length){now.append(make("p","sg-note sg-apart",own.sort((a,b)=>a.no-b.no).map(b=>campName(b)).join("、")+"は、個別の指示で動く"),push("個別の指示をやめて、全体にそろえる","tool sg-more2",again(()=>{for(const b of own)S.detach(s,b.i,false)})))}
    if(view==="army"){if(!h?.out){p.go=push("","primary",()=>{sortie(false);muscle()});p.go.append(p.total=make("span"),K.cap("fight"));now.append(p.go)}}
    else if(view==="attack"){p.go=push("","primary",()=>depart());p.go.append(p.total=make("span"));now.append(p.go)}
    const list=make("div","sg-camps"),camps=S.camps(s);p.append(make("h4","","召喚炉の役割（押すと変わる）"));p.rows=[];
    for(const b of [...camps].sort((a,b)=>a.no-b.no)){
      const row=make("div"),open=push("","tool",()=>{sortie(false);centre(b.i);choose(b.i)}),n=make("small"),who=b.calls[0]?.u||b.queue[0];open.title=campName(b)+"を開く";open.append(picture(who||"camp"),make("b","",campName(b)),n);if(S.ownOf(b))open.append(make("small","sg-apart","個別："+gist(s,b)));row.dataset.role=b.role;row.append(open,parts(b,()=>outfit(),true));list.append(row);p.rows.push({b,n})}
    if(!camps.length)list.append(make("p","sg-note","まだ召喚炉がない。「支援」の召喚炉を建てると、キャラを召喚できる"));p.append(list);
    muster();if(at>=0)chosenButtons()[at]?.focus();
  }
  const signDesk=s=>S.camps(s).map(b=>b.i+b.role+!!S.ownOf(b)+gist(s,b)+(b.calls[0]?.u||b.queue[0])).join()+!!s.hero?.out;
  // The numbers on the board.
  function muster(){
    const p=dom.board,s=match.me,h=s.hero;if(match.done||s.over){sortie(false);return}if(p.sign!==signDesk(s)){outfit();return}
    for(const {k,n,small} of p.tabs){put(n,"textContent",S.forces(s,k)+"体");put(small,"textContent",mostOf(s,k)?"上限 "+mostOf(s,k):"炉なし")}
    for(const {b,n} of p.rows)put(n,"textContent","Lv."+b.lv+"　"+S.ofCamp(s,b.i)+"/"+S.holdOf(s,b)+({order:"　ストックなし",rice:"　米不足",ore:"　ジェム不足"}[S.idle(s,b)]||""));
    // Who is there, by kind.
    const kinds={};for(const m of s.men)if(m.role===plan.view&&m.hp>0)kinds[m.k]=(kinds[m.k]||0)+1;for(const o of s.stock)if(o.k==="chief"?plan.view==="attack":o.role===plan.view)kinds[o.k]=(kinds[o.k]||0)+1;
    const key=plan.view+JSON.stringify(kinds);if(p.faces.key!==key){p.faces.key=key;p.faces.replaceChildren();for(const [k,n] of Object.entries(kinds)){const o=make("span");o.title=(S.recruits[k]||S.troops[k]).name;o.append(picture(k),make("b","","×"+n));p.faces.append(o)}if(!p.faces.children.length)p.faces.append(make("small","",mostOf(s,plan.view)?"まだ誰もいない。召喚炉で、キャラを召喚しよう":"下の一覧で、召喚炉の1つを「"+S.roles[plan.view].name+"」にしよう"))}
    if(p.watch)watch(s).forEach((v,n)=>{put(p.watch[n],"textContent",v);p.watch[n].dataset.v=v});
    const all=S.stocked(s)+S.stocked(s,"chief"),calm=S.prep(s);
    for(const [k,small] of p.cries||[]){const v=S.cryPrice(k,all||1);put(small,"textContent",v?"米"+v:"");small.classList.toggle("bad",!s.free&&s.rice<v)}
    if(plan.view==="attack"){put(p.total,"textContent",calm?"準備期間のあとに出撃できる":all?"今すぐ"+all+"体で出撃":"出撃できるキャラがいない");p.go.disabled=calm||!all}
    else if(p.go){const n=Math.min(R.most(s),S.forces(s,"army"));put(p.total,"textContent",n?"軍の"+n+"体と出陣する":"ひとりで出陣する")}
  }
  // A bridge pressed on the board or on the map.
  function gate(n,board=false){
    const a=match.me.assault;if(!board&&(!desk||plan.view!=="attack")){sortie(true,"attack");if(!desk)return;a.gates=[n]}else a.gates=a.gates.includes(n)?a.gates.filter(v=>v!==n):[...a.gates,n];
    if(!board){play("tap");outfit()}
  }
  // All the attackers at once, without waiting for more.
  function depart(){
    const s=match?.me;if(!s||match.solo||match.done||waiting()||s.over)return;const n=S.stocked(s)+S.stocked(s,"chief");
    if(S.prep(s)||!n){say(S.prep(s)?"準備期間が終わるまでは出撃できません":"攻めの部隊がいません。召喚炉の役割を「攻め」にして、召喚しましょう",2.4);play("deny");return}
    S.launchAll(s);drain();if(desk)muster();
  }
  function raiseMax(){const i=under();if(i<0||match.me.b[i]?.k==="relay")return;let n=0;while(n<10&&S.upgrade(match.me,i))n++;if(n){drain();if(n>1)say(n+"段階強化",1.4)}}
  function raiseAll(even=false){
    const s=match?.me,b=s?.b[under()];if(!b||b.k==="relay")return;let n=0;if(even)n=S.upgradeAll(s,b.k,b.lv);else for(const o of turnOf(s.b.filter(o=>o?.k===b.k)))if(S.upgrade(s,o.i))n++;else break;
    if(n){drain();say(S.kinds[b.k].name+"を合わせて"+n+"段階強化",1.8)}
  }
  function scrap(){const i=under();if(i<0||i===core())return;S.sell(match.me,i);drain();if(chosen>=0)choose(-1)}

  const deeds={up:()=>raise(),most:()=>raiseMax(),all:()=>raiseAll(),even:()=>raiseAll(true),out:()=>scrap()};
  // A button of the pad: works on the chosen building, or waits for the buildings that are pressed next.
  function wave(k){
    if(!match||match.done||waiting()||match.me.over)return;if(chosen>=0){deeds[k]();return}if(k==="out"){sweep(!clearing);return}
    const on=wand!==k;select("");sortie(false);allies(false);wand=on?k:"";play("tap");
  }

  // ---- Many at once ------------------------------------------------------
  // box: {a, b, ready, open}: two corners. ready: drawn and waiting for the word. open: its second corner follows the cursor.
  const skip=new Set(),boxing=()=>clearing||mass&&!!S.kinds[tool];
  const nearCell=(x,y)=>{const [a,b]=pointAt(x,y).map(Math.floor);return S.at(clamp(a,0,N-1),clamp(b,0,match.me.g.h-1))};
  const inBox=i=>{const [x,u]=[X(box.a),X(box.b)].sort((a,b)=>a-b),[y,v]=[Y(box.a),Y(box.b)].sort((a,b)=>a-b);return X(i)>=x&&X(i)<=u&&Y(i)>=y&&Y(i)<=v};
  // What the box means: the plots that will be built, those the gems do not reach, or the buildings that will go.
  let counted=null;
  function lot(){
    const s=match.me,key=[box.a,box.b,tool,clearing,s.rev,clearing?[...skip].join():Math.floor(s.ore)].join("|");if(counted?.key===key&&counted.s===s)return counted;
    const x0=Math.min(X(box.a),X(box.b)),x1=Math.max(X(box.a),X(box.b)),y0=Math.min(Y(box.a),Y(box.b)),y1=Math.max(Y(box.a),Y(box.b)),cells=[],r=counted={key,s,list:[],rest:[],cost:0,kinds:new Map(),x0,x1,y0,y1};
    // Walls and wire go round the edge; everything else fills the box, nearest to the first corner first.
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(clearing||!S.flat(tool)||x===x0||x===x1||y===y0||y===y1)cells.push(S.at(x,y));
    if(clearing){for(const i of cells){const b=s.b[i];if(!b)continue;r.kinds.set(b.k,(r.kinds.get(b.k)||0)+1);if(!skip.has(b.k))r.list.push(i)}return r}
    cells.sort((a,b)=>S.gap(a,box.a)-S.gap(b,box.a));const on=S.kinds[tool].on,crews=new Map();
    for(const i of cells){
      if(!S.fits(s,tool,i))continue;if(on){const v=S.vein(s,tool,i),n=crews.get(v)??S.crew(s,v);if(n>=4)continue;crews.set(v,n+1)}
      const c=S.price(s,tool,r.list.length);if(!r.rest.length&&r.cost+c<=s.ore){r.cost+=c;r.list.push(i)}else r.rest.push(i);
    }
    return r;
  }
  const refunds=l=>l.list.reduce((n,i)=>n+S.refund(match.me,match.me.b[i]),0);
  // The box is drawn. A mouse builds at once, and so does a finger that is set to one tap; taking down always asks.
  function settleBox(now){
    box.open=false;const l=lot();
    if(clearing?!l.kinds.size:!l.list.length){say(clearing?"囲んだ中に施設がありません":l.rest.length?"ジェムが足りません（"+S.price(match.me,tool)+"必要）":box.a===box.b&&S.bar(match.me,tool,box.a)||"囲んだ中に、置ける場所がありません",1.6);play("deny");box=null}
    else if(!clearing&&now)confirmBox();else{box.ready=true;play("tap")}
  }
  function confirmBox(){
    if(!box||!match||match.done||waiting()||match.me.over)return;const s=match.me,l=lot();
    if(clearing){if(!l.list.length)return;const n=l.list.length,sum=refunds(l);for(const i of l.list)S.sell(s,i);box=null;skip.clear();drain();say(n+"基を撤去　ジェム +"+short(sum),2);return}
    let n=0;for(const i of l.list)n+=S.build(s,tool,i).ok;const all=l.list.length+l.rest.length,name=S.kinds[tool].name;box=null;drain();if(all>1)say(name+"を"+n+"基　"+(n<all?"ジェムが足りず、残り"+(all-n)+"基は置いていない":"まとめて配置"),2);
  }
  function many(on){mass=on&&!!S.kinds[tool];box=null;if(mass)say(padOn()?"置く範囲の、角を2つ選ぶ":touch()?"なぞって囲む。地図は2本指で動かす":"ドラッグで囲む。地図は右ドラッグで動かす",2.4);play("tap")}
  function sweep(on){
    if(!match||match.done||waiting()||match.me.over)return;select("");choose(-1);sortie(false);allies(false);clearing=on;play("tap");
    if(on)say(padOn()?"撤去する範囲の、角を2つ選ぶ":touch()?"撤去する施設を、なぞって囲む":"撤去する施設を、ドラッグで囲む",2.4);
  }
  // The buttons that go with the tool in hand, beside its name.
  let lifted=-1e4;
  function extras(){
    const m=dom.more,l=box?.ready?lot():null,own=!!S.kinds[tool],key=[tool,mass,clearing,!!l,l&&[...l.kinds].join(),[...skip].join(),bag.tap].join("|");
    // The number on the button moves with the gems; the button itself stays, so that no press gets lost.
    const word=l&&l.list.length+(clearing?"基を撤去":"基を置く");if(m.key===key){if(l){put(m.go.firstChild,"textContent",word);m.go.disabled=!l.list.length}return}m.key=key;m.replaceChildren();
    const add=(text,fn,cls="tool",key="")=>{const run=()=>{if(b.disabled)return;fn();b.blur()},b=push("",cls,()=>{if(performance.now()-lifted>400)run()});if(text)b.append(make("span","",text));
      // A finger counts when it lifts: right after a stroke on the map the browser may hold the click back.
      // The click that follows is dropped, even when it lands on the button that has replaced this one.
      b.addEventListener("pointerup",e=>{const r=b.getBoundingClientRect();if(e.pointerType!=="mouse"&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){lifted=performance.now();run()}});if(key)b.append(K.cap(key));m.append(b);return b};
    if(clearing&&l){
      if(l.kinds.size>1)for(const [k,n] of l.kinds){const b=add("",()=>{if(!skip.delete(k))skip.add(k);play("tap")},"tool sg-kind");b.append(picture(k),make("b","",String(n)));b.setAttribute("aria-label",S.kinds[k].name+" "+n+"基を撤去する");b.setAttribute("aria-pressed",String(!skip.has(k)))}
      m.go=add(word,confirmBox,"primary sg-out","Enter");m.go.disabled=!l.list.length;
    }
    if(!clearing&&own){
      if(l)m.go=add(word,confirmBox,"primary","Enter");
      add("囲んで置く",()=>many(!mass),"tool","mass").setAttribute("aria-pressed",String(mass));
      if(touch()&&!l){const b=add(bag.tap+"回タップで置く",()=>{bag.tap=3-bag.tap;store();play("tap")});b.setAttribute("aria-label","置き方を切りかえる。今は"+bag.tap+"回タップ")}
    }
  }
  // What each works is doing: 0 at work, 1 waiting because nobody needs more, 2 stopped for want of something.
  const moods=new WeakMap();
  function mood(s,b,time){
    if(b.raise||S.flat(b.k)||["relay","lamp","shield","altar","magazine"].includes(b.k))return -1;
    const k=b.k,why=k==="camp"?S.idle(s,b):"",now=!S.linked(s,b.i)?2:S.kinds[k].ammo?b.ammo<=0?2:0:k==="tesla"||k==="laser"?b.dry?2:0:k==="shells"||k==="rounds"?(b.made||0)>=3?1:!b.made&&(b.stone<=0||k==="rounds"&&b.coal<=0)?2:0:k==="power"?s.power>=S.store(s)?1:b.coal<=0?2:0:k==="quarry"||k==="coal"?b.cd<=.4&&!(b.work>0)?1:0:k==="camp"?!why?0:why==="rice"||why==="ore"?2:1:0;
    // Only what lasts is shown, so the colours do not flicker between two loads.
    const m=moods.get(b)||{v:now,at:time,next:now};moods.set(b,m);if(m.next!==now){m.next=now;m.at=time}if(time-m.at>.9)m.v=now;return m.v;
  }
  function overlay(){ranges=(ranges+1)%3;if(ranges===2)say("緑は動いている、黄は余って待っている、赤は足りずに止まっている",3.6)}

  // ---- Partners ----------------------------------------------------------
  const partner=y=>match?.pair?match.yards.find(o=>o.team===y.team&&o!==y):null;
  const told=y=>y.kind==="net"?y.told||M.nothing:M.supply(y.s);
  const worldAt=(x,y)=>{const [a,b]=pointAt(x,y);return [a,b+myTop()]};
  // Something goes from one yard to its partner's. Returns how much left.
  function send(from,k,n){
    const to=partner(from);if(!to||to.fell<Infinity||from.fell<Infinity)return 0;
    n=M.give(from.s,k,n);if(!n)return 0;
    match.flights.push({from,to,k,n,t:0});if(to.kind==="net")siegeNet.send({t:"load",s:to.seat,k,n},match.host?to.seat:-1);
    if(to===match.my){say(from.name+"が"+M.goods[k].name+n+"を送ってくれた",2.6);play("cable")}
    return n;
  }
  // A machine's machine-to-person talk goes the same way as everybody else's.
  const hands=y=>({send:(k,n)=>send(y,k,n),sign:(k,x,v)=>signal(y,k,x,v),stamp:k=>stamp(y,k)});
  function mateThink(y){const p=partner(y);if(p&&p.fell===Infinity&&!y.s.over)M.think(y,told(p),p.s.hp/p.s.max,p.kind!=="cpu",hands(y),S.STEP)}
  function deliver(){
    const m=match;for(const f of m.flights)if((f.t+=S.STEP)>=M.travel&&f.to.kind!=="net"){
      const n=M.accept(f.to.s,f.k,f.n);if(n&&f.to.ai&&f.to.fell===Infinity&&f.from.kind!=="cpu")M.thank(f.to,hands(f.to));if(f.to===m.my&&n){f.to.s.fx.push({k:"rise",x:S.C,y:f.to.s.g.cy,t:0,big:true});say(M.goods[f.k].name+n+"が届いた",2);play("ready")}}
    m.flights=m.flights.filter(f=>f.t<M.travel);
  }
  // A signal reaches the partner only; the other side never hears of it.
  function signal(from,k,x,y){
    const to=partner(from);if(!to)return;
    if(to.kind==="net")siegeNet.send({t:"sign",s:from.seat,k,x,y},match.host?to.seat:-1);
    else if(to.kind==="cpu"&&to.ai){if(to.fell===Infinity)M.answer(to,{k,x,y},told(from),hands(to))}
    if(from===match.my||to===match.my)raiseFlag(from,k,x,y);
  }
  function raiseFlag(from,k,x,y){
    const v=M.signals[k],mine=from===match.my;match.flags=match.flags.filter(f=>f.seat!==from.seat||!v.spot!==!f.spot);
    match.flags.push({seat:from.seat,name:from.name,mine,k,x,y,spot:!!v.spot,until:performance.now()+(mine?5000:v.spot||v.want?14000:4000)});
    if(!mine){say(from.name+"「"+v.name+"」",3);play(v.spot?"strike":"ready");alarmAt=0}
  }
  // Is there a person at the partner's desk? Only the host knows a machine from the yard itself.
  const human=y=>!!y&&!y.gone&&match.net&&(match.host?y.kind==="net":!!match.who[y.seat]);
  // A stamp or a line of text. Both go to the partner only.
  function stamp(from,k){
    const to=partner(from);if(!to)return;
    if(from===match.my||to===match.my){match.stamps.set(from.seat,{k,from:performance.now(),until:performance.now()+4500});jot(from,M.stamps[k].name,k);if(from!==match.my)play("ready")}
    if(to.kind==="net")siegeNet.send({t:"stamp",s:from.seat,k},match.host?to.seat:-1);
    else if(to.ai&&from.kind!=="cpu"&&to.fell===Infinity)M.reply(to,k,told(from),hands(to),from.oy+from.s.g.cy+.5);
  }
  function chat(from,text){
    const to=partner(from);if(!to)return;
    if(to.kind==="net")siegeNet.send({t:"chat",s:from.seat,text},match.host?to.seat:-1);
    if(from!==match.my&&to!==match.my)return;jot(from,text);if(from!==match.my)play("ready");
  }
  // What was said: for some seconds over the map, and on the board for longer.
  const spoken=v=>{const p=make("p",v.mine?"mine":""),t=make("span","",v.text);if(v.face)p.append(siegeAvatar.portrait(...v.face));p.append(make("b","",v.mine?"あなた":v.name));if(v.k)p.append(siegeStamp.copy(v.k));p.append(t);return p};
  function jot(from,text,k=""){
    const v={name:from.name,face:from.tag&&[from.tag.avatar,from.team],mine:from===match.my,text,k},p=spoken(v),list=match.said;list.push(v);if(list.length>30)list.shift();
    dom.talk.append(p);while(dom.talk.children.length>4)dom.talk.firstChild.remove();setTimeout(()=>p.remove(),9000);recall();
  }
  function recall(){const box=aiding&&dom.pact.log;if(!box)return;box.replaceChildren(...match.said.map(spoken));box.hidden=!match.said.length;box.scrollTop=box.scrollHeight}
  // Voice between two people of one side.
  function tune(id){siegeVoice.join(id,{mic:on=>{const m=match;if(!m?.pair||!m.net)return;siegeNet.send({t:"mic",s:m.my.seat,on},m.host?partner(m.my).seat:-1);if(!m.done)say(on?"マイクを入れた。味方だけに聞こえる":"マイクを切った",2.4);voice()},fail:text=>{if(match&&!match.done)say(text,5);play("deny");voice()}});voice()}
  function connect(){
    const m=match,p=partner(m.my);
    // Two guests on the other side cannot know each other's address; the host tells each of them.
    if(m.net&&m.host)for(const y of m.yards)if(y.kind==="net"){const o=partner(y);if(o?.kind==="net")siegeNet.send({t:"line",id:siegeNet.wayTo(o.seat)},y.seat)}
    if(!m.net||!human(p)){siegeVoice.leave();return}
    const id=siegeNet.wayTo(p.seat);if(id)tune(id);
    // A new round: say again whether the microphone is on.
    if(siegeVoice.live)siegeNet.send({t:"mic",s:m.my.seat,on:true},m.host?p.seat:-1);
  }
  function voice(){
    const m=match,d=dom,p=m?.pair&&partner(m.my),on=!!p&&human(p);d.mike.hidden=!on;if(!on)return;
    const live=siegeVoice.live,far=!!p.mic;d.mic.setAttribute("aria-pressed",String(live));d.mic.classList.toggle("talking",siegeVoice.talking);put(d.mic.children[1],"textContent",siegeVoice.waiting?"準備中":live?"マイク入":"マイク切");
    d.mike.dataset.far=far?!siegeVoice.hearing?"mute":siegeVoice.heard?"talk":"on":"off";
    const b=aiding&&d.pact.mic;if(b){b.setAttribute("aria-pressed",String(live));put(b,"textContent",siegeVoice.waiting?"準備中…":live?"マイクを切る":"マイクを入れる");d.pact.ear.setAttribute("aria-pressed",String(!siegeVoice.hearing));put(d.pact.ear,"textContent",siegeVoice.hearing?"味方の声を消す":"味方の声を出す");put(d.pact.far,"textContent","味方のマイク："+(far?"入":"切"));d.pact.loud.refresh()}
  }
  // News from another machine. The host lets it through only between partners.
  function comrade(m,seat){
    const now=match;
    if(m.t==="load"){
      const v=M.cleanLoad(m),to=now.yards.find(y=>y.seat===m.s),from=to&&partner(to);if(!v||!to||!from||now.done||now.host&&from.seat!==seat||!now.host&&to!==now.my)return;
      if(from.fell<Infinity||to.fell<Infinity)return;now.flights.push({from,to,...v,t:0});
      if(to.kind==="net")siegeNet.send({t:"load",s:to.seat,...v},to.seat);
      else if(to===now.my){say(from.name+"が"+M.goods[v.k].name+v.n+"を送ってくれた",2.6);play("cable")}
      return;
    }
    const from=now.yards.find(y=>y.seat===seat),to=from&&partner(from);if(!from||from.kind!=="net"||!to||!now.host&&to!==now.my)return;
    if(m.t==="stock"){from.told=M.cleanSupply(m.w);if(to.kind==="net")siegeNet.send({t:"stock",s:seat,w:from.told},to.seat);return}
    if(m.t==="mic"){from.mic=!!m.on;if(to.kind==="net")siegeNet.send({t:"mic",s:seat,on:from.mic},to.seat);return}
    const t=performance.now();
    if(m.t==="chat"){const text=M.cleanText(m.text);if(!text||t-(from.wrote||0)<200)return;from.wrote=t;chat(from,text);return}
    if(t-(from.spoke||0)<400)return;
    if(m.t==="stamp"){const k=M.cleanStamp(m.k);if(k){from.spoke=t;stamp(from,k)}return}
    const v=M.cleanSign(m);if(!v)return;from.spoke=t;signal(from,v.k,v.x,v.y);
  }
  // The player speaks.
  function speak(k){
    const m=match;if(!m?.pair||m.done||waiting())return;
    if(M.signals[k].spot){allies(false);select("");flagging=k;m.aim=null;return}
    plant(S.C+.5,m.my.oy+m.me.g.cy+.5,k);
  }
  function plant(x,y,k=flagging){
    const m=match,now=performance.now();if(k==="post"){pin(x,y);return}if(!k||!m?.pair||m.done)return;
    if(now-m.flagged<900){play("deny");return}m.flagged=now;flagging="";
    signal(m.my,k,clamp(x,0,wide()/Z),clamp(y,0,tall()/Z));play("pick");if(aiding)allies(false);
  }
  function press(k){
    const m=match,now=performance.now();if(!m?.pair||m.done||waiting()||!M.cleanStamp(k))return;
    if(now-m.flagged<900){play("deny");return}m.flagged=now;stamp(m.my,k);play("pick");allies(false);
  }
  // Sends what is written. False: too soon after the last line, so it stays where it is.
  function write(text){
    const m=match,now=performance.now();text=M.cleanText(text);if(!text||!m?.pair||m.done||!human(partner(m.my)))return true;
    if(now-(m.wrote||0)<400)return false;m.wrote=now;chat(m.my,text);play("pick");return true;
  }
  function hand(k,n){
    const m=match,p=partner(m.my);if(!p||m.done||waiting())return;const wait=M.rest-(m.me.t-m.loaded);
    const why=m.me.over?"":p.fell<Infinity?"味方の本部は落ちています":wait>0?"次の荷は、あと"+Math.ceil(wait)+"秒で送れます":"";
    if(why){say(why,1.8);play("deny");return}
    const v=send(m.my,k,Math.min(n,M.room(told(p),k)));if(!v){play("deny");return}
    m.loaded=m.me.t;play("cable");say(p.name+"へ"+M.goods[k].name+v+"を送った",2.2);pledge();
  }
  const doses={ore:[100,500],rice:[10,30],shell:[],round:[]};
  function allies(on=true,which=page){
    if(!dom)return;if(!on||!match?.pair||match.done||waiting()){aiding=false;dom.pact.hidden=true;return}
    if(tool||flagging)select("");choose(-1);sortie(false);aiding=true;page=which;const p=dom.pact,y=partner(match.my);p.hidden=false;p.replaceChildren();p.rows=[];p.log=p.mic=p.line=p.loud=null;
    const head=make("header"),name=make("h3","","味方と助け合う"),close=push("×","sg-close",()=>allies(false));p.state=make("b");name.append(p.state);close.setAttribute("aria-label","閉じる");head.append(name,close);
    const tabs=make("div","sg-pages");for(const [id,text] of [["say","伝える"],["give","物資を送る"]]){const b=push(text,"tool",()=>{allies(true,id);play("tap")});b.append(K.cap(id));b.setAttribute("aria-pressed",String(page===id));tabs.append(b)}
    const signs=want=>{const box=make("div","sg-calls");for(const [k,v] of Object.entries(M.signals))if(!!v.want===want){const b=push("","tool",()=>speak(k));b.dataset.id=k;b.style.setProperty("--c",v.ink);b.append(picture(v.icon),make("span","",v.name));box.append(b)}return box};
    p.append(head,tabs);
    if(page==="give"){
      const list=make("div","sg-gifts");
      for(const [k,v] of Object.entries(M.goods)){
        const row=make("div"),label=make("span"),has=make("small"),acts=[...doses[k],0].map(n=>{const b=push("","tool",()=>hand(k,n||half(k)));row.append(b);return {b,n}});
        label.append(make("b","",v.name),has);row.prepend(picture(v.icon),label);row.dataset.k=k;list.append(row);p.rows.push({k,has,acts});
      }
      p.append(make("h4","","送る（4秒で届く）"),list,make("h4","","味方にたのむ"),signs(true));
    }else{
      const box=make("div","sg-stamps");Object.entries(M.stamps).forEach(([k,v],n)=>{const b=push("","tool",()=>press(k));b.dataset.id=k;b.style.setProperty("--c",v.ink);b.append(siegeStamp.copy(k),make("span","",v.name),make("kbd","",String((n+1)%10)));box.append(b)});
      p.append(make("h4","","スタンプ"),box,make("h4","","地図の場所を選んで伝える"),signs(false));
      if(human(y)){
        const log=p.log=make("div","sg-log"),form=make("div","sg-write"),line=p.line=make("input"),go=()=>{if(write(line.value))line.value=""},sure=push("送信","tool",()=>{go();if(!padOn())line.focus()});
        line.type="text";line.maxLength=M.longest;line.placeholder=touch()?"味方へ書く":"味方へ書く（Enter）";line.autocomplete="off";line.enterKeyHint="send";line.setAttribute("aria-label","味方へ書く");line.send=go;line.onfocus=()=>held.clear();form.append(line,sure);
        const mics=make("div","sg-mics");p.mic=push("","tool",()=>siegeVoice.mic());p.ear=push("","tool",()=>{siegeVoice.listen(!siegeVoice.hearing);voice()});p.far=make("small");mics.append(p.mic,p.ear);const cap=make("h4","","ボイスチャット");cap.append(p.far);p.loud=volumeSlider("vc","味方の声");
        p.append(make("h4","","チャット"),log,form,cap,mics,p.loud);recall();voice();
      }else p.append(make("small","sg-alone",y.gone?"味方は退出しました。":"チャットとマイクは、味方が人の時に使えます。"));
    }
    pledge();
  }
  const half=k=>M.goods[k].gun?M.spare(match.me,k):Math.floor(M.spare(match.me,k)/2);
  // The numbers on the board.
  function pledge(){
    if(!aiding)return;const p=dom.pact,s=match.me,y=partner(match.my);if(match.done||!y){allies(false);return}
    const w=told(y),gone=y.fell<Infinity,wait=Math.max(0,Math.ceil(M.rest-(s.t-match.loaded)));
    put(p.state,"textContent",y.name+(gone?"　陥落":"　本部 "+Math.ceil(y.s.hp/y.s.max*100)+"%"));
    for(const {k,has,acts} of p.rows){
      const gun=M.goods[k].gun,room=M.room(w,k),empty=w[k==="shell"?4:5],n=gun?S.count(y.s,gun):0;
      put(has,"textContent",gun?!n?S.kinds[gun].name+"がない":empty?"弾切れ "+empty+"基":room<1?"満タン":"あと"+short(room)+"入る":"味方 "+short(w[k==="ore"?0:1]));has.classList.toggle("bad",!!gun&&!!n&&!!empty);
      for(const {b,n} of acts){const v=Math.min(n||half(k),room);put(b,"textContent",wait&&!gone&&!s.over?"あと"+wait+"秒":n?String(n):gun?v?v+"発を送る":"送れる弾がない":"半分"+(v?short(v):""));b.disabled=gone||s.over||wait>0||v<1||M.spare(s,k)<(n||1)}
    }
  }

  // ---- Controls ----------------------------------------------------------
  function select(k){
    if(k&&S.kinds[k]&&fighting()){say(afar,2.4);play("deny");return}
    if(k&&S.kinds[k]&&match&&!S.open(match.me,k)){const v=S.kinds[k];say("研究「"+(v.any||[v.need]).map(id=>S.study[id].name).join("」か「")+"」で解禁",2);play("deny");return}
    if(k&&shopping)shop("");tool=k;flagging=wand="";lane=Object.keys(S.groups).find(g=>S.groups[g].includes(k))||"";aimed=false;clearing=false;box=null;skip.clear();if(!S.kinds[k])mass=false;if(k){choose(-1);sortie(false);allies(false)}
    for(const [id,{b}] of dom.keys)b.setAttribute("aria-pressed",String(id===k));
    if(lane)turn(lane);glow();
  }
  const glow=()=>{for(const b of dom.rack.children)b.classList.toggle("hot",!!lane&&b.dataset.key===lane)};
  // A letter opens its group, and a number takes the building from it and sets it down where the mouse points.
  // The same letter again walks through the group instead, over what is still locked.
  function reachIn(key){
    const here=aimed&&!touch(),list=S.groups[key].filter(k=>S.powers[k]||S.open(match.me,k));
    if(lane!==key){select("");choose(-1);sortie(false);allies(false);lane=key;turn(key);glow();play("pick")}
    else if(list.length)select(list[(list.indexOf(tool)+1)%list.length]);
    aimed=here;
  }
  function take(n){
    const k=S.groups[lane][n],here=aimed&&cur>=0&&!touch(),at=cur;if(!k||S.kinds[k]?.duel&&match.solo)return;if(k==="feast"){spend(k);return}
    if(tool!==k)select(k);if(tool!==k)return;aimed=here;play("pick");if(here&&S.kinds[k]&&!mass&&S.plan(match.me,k,at).ok)act(at);
  }
  // The other yard lies across the river, on the same ground.
  function visit(){if(!match||match.solo)return;const there=cam.x<(N+BANK/2)*Z,y=there?match.yards.filter(o=>o.team&&o.fell===Infinity).sort((a,b)=>Math.abs(a.oy-match.my.oy)-Math.abs(b.oy-match.my.oy))[0]||match.my:match.my;if(there)choose(-1);cam.x=(y.ox+S.C)*Z+H;cam.y=(y.oy+y.s.g.cy)*Z+H;hold()}
  function spend(k,x=S.C,y=match.me.g.cy){
    const s=match?.me,p=S.powers[k];if(!s||match.done||waiting())return;
    if(S.use(s,k,x,y)){drain();return}
    say(s.cool[k]>0?"あと"+Math.ceil(s.cool[k])+"秒で使えます":"米が足りません（"+p.rice+"必要）",1.6);play("deny");
  }
  // Press on a plot. quiet: part of a stroke, so no complaints and no panels.
  function act(i,quiet=false){
    const s=match.me;if(match.done||waiting()||i<0||s.over)return;cur=i;if(tool==="feast"){spend(tool);return}
    if(wand){if(quiet||!s.b[i]&&!s.g.inCore(i))return;const was=s.ore;aimed=true;deeds[wand]();if(s.ore===was&&!s.free&&wand!=="up"){say("ジェムが足りないか、もう上げられません",1.4);play("deny")}if(touch())aimed=false;return}
    if(boxing()&&!quiet){if(box?.ready&&inBox(i))confirmBox();else if(box?.open){box.b=i;settleBox(true)}else box={a:i,b:i,open:true};return}
    if(tool==="raid"){spend("raid",X(i),Y(i));return}
    if(!tool||(s.b[i]||s.g.inCore(i))&&!quiet){const b=s.b[i]||s.g.inCore(i);if(b){if(!tool&&chosen===(s.g.inCore(i)?core():i)){boost();return}if(tool)select("");choose(i);siegeSound.select(s.g.inCore(i)?"core":b.k)}else choose(-1);return}
    const p=S.build(s,tool,i);
    if(p.ok)drain();
    else if(!quiet){say(p.why+(p.cost?"（"+p.cost+"必要）":""),1.6);play("deny")}
  }
  const back=()=>{if(shopping)shop("");else if(box)box=null;else if(clearing)sweep(false);else if(tool||flagging||wand||lane)select("");else if(aiding)allies(false);else if(desk)sortie(false);else if(chosen>=0&&unfold)spread(false);else if(chosen>=0)choose(-1);else pause()};

  const chosenButtons=()=>{const own=!aiding&&!desk,list=[...(aiding?dom.pact:desk?dom.board:dom.plot).querySelectorAll("button:not(:disabled):not(.sg-close)"),...(own&&roomy()?dom.pad.querySelectorAll("button:not(:disabled)"):[])],n=list.findIndex(b=>b.matches(".sg-acts .primary, .sg-up"));return n>0?[list[n],...list.filter((_,i)=>i!==n)]:list};
  function bindPointer(v){
    const down=new Map();let stroke=null,pinch=0,button=0;
    // stroke: {id,x,y,sx,sy,moved,paint,again}
    v.addEventListener("pointerdown",e=>{
      if(!match||waiting())return;v.setPointerCapture(e.pointerId);down.set(e.pointerId,[e.clientX,e.clientY]);
      if(fighting()&&e.pointerType!=="mouse"&&!tool&&!clearing&&!wand){if(!stickAt)stickAt={id:e.pointerId,sx:e.clientX,sy:e.clientY,x:0,y:0};else roll();stroke=null;return}
      if(down.size===2){pinch=spread();if(stroke?.box&&stroke.moved)box=null;if(stroke)stroke.moved=true;stroke=stroke&&{...stroke,paint:false,two:true};return}
      if(down.size>2)return;
      button=e.button;const mouse=e.pointerType==="mouse",i=pick(e.clientX,e.clientY,mouse?0:.18);
      stroke={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,mouse,again:aimed&&i===cur,paint:button===0&&!!tool&&S.flat(tool)&&(mouse||aimed||!match.me.b[i]&&i>=0&&S.linked(match.me,i)),first:i};
      if(button===0&&(boxing()||e.shiftKey&&mouse&&S.kinds[tool])){stroke.box=true;stroke.paint=false;stroke.first=nearCell(e.clientX,e.clientY)}
      if(button===0){cur=i;aimed=i>=0}
    });
    v.addEventListener("pointerdown",landed,{capture:true});
    const spread=()=>{const [a,b]=[...down.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])},middle=()=>{const [a,b]=[...down.values()];return [(a[0]+b[0])/2,(a[1]+b[1])/2]};
    v.addEventListener("pointermove",e=>{
      if(stickAt?.id===e.pointerId){const dx=e.clientX-stickAt.sx,dy=e.clientY-stickAt.sy,n=Math.hypot(dx,dy),k=n<8?0:Math.min(1,n/46)/n;stickAt.x=dx*k;stickAt.y=dy*k;stickAt.moved||=n>12;showStick();return}
      if(!match||waiting())return;const i=down.has(e.pointerId)?cellAt(e.clientX,e.clientY):pick(e.clientX,e.clientY);
      if(!down.has(e.pointerId)){if(e.pointerType==="mouse"){cur=i;aimed=i>=0;v.style.cursor=!tool&&(i>=0?match.me.b[i]||match.me.g.inCore(i):bridgeAt(e.clientX,e.clientY)>=0)?"pointer":""}return}
      const was=down.get(e.pointerId),mid=down.size===2&&middle();down.set(e.pointerId,[e.clientX,e.clientY]);
      if(down.size===2){
        const now=spread(),m=middle(),r=v.getBoundingClientRect();cam.x-=(m[0]-mid[0])*dpr/cam.z;cam.y-=(m[1]-mid[1])*dpr/cam.z;hold();
        if(now>pinch*1.22){zoom(1,m[0]-r.left,m[1]-r.top);pinch=now}else if(now<pinch/1.22){zoom(-1,m[0]-r.left,m[1]-r.top);pinch=now}
        return;
      }
      if(!stroke||stroke.id!==e.pointerId||stroke.two)return;
      if(!stroke.moved&&Math.hypot(e.clientX-stroke.x,e.clientY-stroke.y)<(stroke.mouse?8:12))return;
      if(stroke.box){stroke.moved=true;const to=nearCell(e.clientX,e.clientY);if(box?.a!==stroke.first||box.b!==to||box.ready)box={a:stroke.first,b:to};cur=to;aimed=true;return}
      if(stroke.paint){
        // Fill every plot along the stroke, even when the pointer is fast.
        if(!stroke.moved){stroke.moved=true;act(stroke.first,true)}
        if(i>=0){let x=X(cur),y=Y(cur);for(let n=0;n<80&&S.at(x,y)!==i;n++){const dx=X(i)-x,dy=Y(i)-y;if(Math.abs(dx)>=Math.abs(dy))x+=Math.sign(dx);else y+=Math.sign(dy);act(S.at(x,y),true)}cur=i}
        aimed=true;return;
      }
      goal=null;stroke.moved=true;cam.x-=(e.clientX-was[0])*dpr/cam.z;cam.y-=(e.clientY-was[1])*dpr/cam.z;hold();
      if(!stroke.mouse)aimed=false;
    });
    const showStick=()=>{const d=dom.stick;d.hidden=!stickAt?.moved;if(d.hidden)return;d.style.transform=`translate(${stickAt.sx}px,${stickAt.sy}px)`;d.firstChild.style.transform=`translate(${stickAt.x*40}px,${stickAt.y*40}px)`};
    const up=(e,cancel)=>{
      down.delete(e.pointerId);if(stickAt?.id===e.pointerId){const tap=!stickAt.moved&&!cancel;stickAt=null;dom.stick.hidden=true;if(tap&&match&&!waiting()){const i=pick(e.clientX,e.clientY,.18);if(i>=0)act(i)}return}
      if(down.size)return;const p=stroke;stroke=null;if(p?.box&&!p.two&&match&&!waiting()){if(cancel){box=null;return}if(p.moved){if(box){settleBox(p.mouse||bag.tap===1)}return}const i=p.first;if(box?.ready&&inBox(i)&&(!clearing||box.a===box.b))confirmBox();else{box={a:i,b:i};settleBox(p.mouse||bag.tap===1)}if(!p.mouse)aimed=false;return}if(!p||cancel||!match||waiting()||p.moved||p.two)return;
      if(flagging){if(button===2)select("");else if(!button)plant(...worldAt(e.clientX,e.clientY));return}const over=!button&&!tool&&!wand&&bridgeAt(e.clientX,e.clientY);if(over>=0&&over!==false){gate(over);return}
      if(button===2){if(box||clearing)back();else if(tool||wand)select("");else if(aiding)allies(false);else if(desk)sortie(false);else if(chosen>=0)choose(-1);return}
      if(button)return;
      const b=match.me.b[p.first]||p.first>=0&&match.me.g.inCore(p.first);
      // A finger covers the plot, so the first tap only shows the plan.
      if(p.mouse||!tool||p.again||b||bag.tap===1){act(p.first);if(!p.mouse)aimed=false}
    };
    v.addEventListener("pointerup",e=>up(e,false));v.addEventListener("pointercancel",e=>up(e,true));
    v.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse"&&!down.size)aimed=false});
    // Without this, the tap that opens a panel would also press whatever appears under the finger.
    v.addEventListener("touchend",e=>e.preventDefault(),{passive:false});
    v.addEventListener("contextmenu",e=>e.preventDefault());
    let turn=0;v.addEventListener("wheel",e=>{e.preventDefault();turn+=e.deltaMode?e.deltaY*30:e.deltaY;if(Math.abs(turn)<50)return;const r=v.getBoundingClientRect();zoom(turn<0?1:-1,e.clientX-r.left,e.clientY-r.top);turn=0},{passive:false});
  }
  // Pull a card out of the rack and let go over the yard to build it there.
  function dragOut(b,k){
    let from=null;
    const over=e=>document.elementFromPoint(e.clientX,e.clientY)===dom.view;
    b.addEventListener("pointerdown",e=>{if(e.button===0){from=[e.clientX,e.clientY,false];if(e.pointerType==="mouse")b.setPointerCapture(e.pointerId)}b.dragged=false});
    b.addEventListener("pointermove",e=>{
      if(!from||k==="feast"||!match||waiting())return;
      if(!from[2]&&Math.hypot(e.clientX-from[0],e.clientY-from[1])>12&&over(e)){from[2]=true;if(tool!==k)select(k)}
      if(from[2]){const lift=e.pointerType==="mouse"?0:34;cur=cellAt(e.clientX,e.clientY-lift);aimed=cur>=0}
    });
    b.addEventListener("pointerup",e=>{if(from?.[2]){b.dragged=true;setTimeout(()=>b.dragged=false,60);if(over(e)&&tool===k&&cur>=0){if(boxing()){box={a:cur,b:cur};settleBox(true)}else act(cur);if(e.pointerType!=="mouse")aimed=false}}from=null});
    b.addEventListener("pointercancel",()=>{from=null;aimed=false});
  }
  function bindMap(c){
    const go=e=>{if(!match||waiting())return;const r=c.getBoundingClientRect();if(flagging&&e.type==="pointerdown"){plant((e.clientX-r.left)/r.width*wide()/Z,(e.clientY-r.top)/r.height*tall()/Z);return}cam.x=(e.clientX-r.left)/r.width*wide();cam.y=(e.clientY-r.top)/r.height*tall();hold()};
    c.addEventListener("pointerdown",e=>{c.setPointerCapture(e.pointerId);go(e)});c.addEventListener("pointermove",e=>{if(e.buttons)go(e)});c.addEventListener("touchend",e=>e.preventDefault(),{passive:false});
  }
  // ---- The foreman in the field -------------------------------------------
  const fighting=()=>!!match&&!match.done&&!!match.me.hero?.out;
  let stickAt=null;
  // The controller belongs to the foreman, not to the cursor.
  const afield=()=>fighting()&&!!match.speed&&!desk&&!aiding&&!flagging&&!tool&&!clearing&&!wand&&chosen<0;
  const walks={ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1],ArrowLeft:[-1,0],KeyW:[0,-1],KeyD:[1,0],KeyS:[0,1],KeyA:[-1,0]};
  function steer(){
    let x=0,y=0;if(waiting())return {x,y};for(const k of held)if(walks[k]){x+=walks[k][0];y+=walks[k][1]}
    if(stickAt){x+=stickAt.x;y+=stickAt.y}if(padOn()){x+=gamepad.lean.x;y+=gamepad.lean.y}
    const n=Math.max(1,Math.hypot(x,y));return {x:x/n,y:y/n};
  }
  function roll(){if(!fighting()||waiting()||!match.speed)return;const d=steer();if(F.dodge(match.me,d.x,d.y))drain()}
  function unleash(n){if(!fighting()||waiting()||!match.speed)return;if(F.cast(match.me,n,steer()))drain();else play("deny",{loud:.5})}
  function possess(id){
    if(!fighting()||waiting()||!match.speed)return;const s=match.me,h=s.hero;
    if(siegeSpirit.possess(s,id)){drain();return}
    if(!siegeSpirit.has(s,id))say("研究の「出陣」で、"+siegeSpirit.forms[id].name+"の憑依を解禁できる",2);else if(h.tired>0)say("次の憑依まで、あと"+Math.ceil(h.tired)+"秒",1.5);play("deny",{loud:.5});
  }
  // From the field: the attackers set out.
  function rally(){if(fighting()&&!waiting())depart()}
  function command(id){if(!fighting()||waiting()||!R.command(match.me,id))return;say(R.orders[id].name+"命令　"+R.orders[id].note,2.4);play("pick",{loud:1.4})}
  const afar="出陣中は、研究と施設の設置ができません。帰還してから行いましょう";
  function follow(dt){const h=match.me.hero,land=landOf(match.my),x=(h.px+(h.x-h.px)*soft+land.ox)*Z+H,y=(h.py+(h.y-h.py)*soft+land.oy)*Z+H,k=1-Math.exp(-dt*9);goal=goal&&{...goal,wx:x,wy:y,px:dom.view.width/2,py:dom.view.height/2};cam.x+=(x-cam.x)*k;cam.y+=(y-cam.y)*k;hold()}
  const fists=()=>padOn()?"スティックで移動、"+gamepad.ok+"で回避、"+gamepad.arts.join("・")+"で技":touch()?"なぞって移動、右下で回避と技":K.tell("{north}・{west}・{south}・{east}で移動、{roll}で回避、{skill1}・{skill2}・{skill3}で技");
  function sally(){const s=match.me,h=s.hero;select("");choose(-1);if(!F.enter(s))say(h.wait>0?"あと"+Math.ceil(h.wait)+"秒で出陣できる":"今は出陣できない",1.8);drain()}
  // The button: go out, come back, or choose the weapon and the skills. Once chosen, the next nights go without the panel.
  function muscle(){
    if(!match||match.done||waiting()||match.me.over||!match.me.hero)return;const s=match.me,h=s.hero,later=!F.season(s);
    if(h.out){h.ready=false;if(!F.leave(s)){say("戻れるのは、自分の工区にいる時だけ。橋を渡って帰ろう",2.4);play("deny")}drain();return}
    if(h.down&&!later){say("工区長は手当て中。あと"+Math.ceil(h.wait)+"秒で出陣できる",2);play("deny");return}
    if(!later&&match.geared){sally();return}
    const list=make("div","sg-row sg-arms"),kit=make("div","sg-row sg-kit"),count=make("small","sg-count");
    const mark=()=>{
      for(const b of list.children)b.setAttribute("aria-pressed",String(b.dataset.id===h.w));
      for(const b of kit.children){const n=h.skills.indexOf(b.dataset.id);b.setAttribute("aria-pressed",String(n>=0));put(b.lastChild,"textContent",n<0?"":String(n+1))}
      put(count,"textContent",h.skills.length+" / "+F.slots);go.disabled=h.skills.length<F.slots;put(go,"textContent",go.disabled?"技をあと"+(F.slots-h.skills.length)+"つ選ぶ":later?"この装備で、次の夜に出陣する":"出陣する");
    };
    for(const [id,w] of Object.entries(F.weapons)){
      const own=F.owns(s,id),b=push("","tool",()=>{if(!own){shut();research(w.study);return}h.w=bag.weapon=id;store();mark();play("pick")});b.dataset.id=id;b.dataset.shut=String(!own);
      b.append(copied(F.blade(id)),make("span","",w.name),make("small","",own?w.note:"研究で解禁（"+S.study[w.study].cost+"点）"));list.append(b);
    }
    for(const [id,k] of Object.entries(F.skills)){
      const b=push("","tool",()=>{const n=h.skills.indexOf(id);if(n>=0)h.skills.splice(n,1);else if(h.skills.length<F.slots)h.skills.push(id);else{say("技は3つまで。外したい技を先に押す",1.8);play("deny");return}if(h.skills.length===F.slots){bag.skills=[...h.skills];store()}mark();play("pick")});b.dataset.id=id;
      b.append(copied(F.tile(id)),make("span","",k.name),make("small","",k.note),make("em","","再使用 "+k.wait+"秒"),make("b"));kit.append(b);
    }
    const leaveIt=()=>{if(h.skills.length<F.slots)h.skills=[...bag.skills];shut()};
    const go=push("出陣する","primary sg-go",()=>{shut();match.geared=true;if(later){h.ready=true;say("夜になったら出陣する",2.4);play("cable")}else sally()},true);
    const head=(text,more)=>{const n=make("h3","",text);if(more)n.append(more);return n};mark();
    panel({title:"工区長の出陣",tag:match.net?"オンライン中は時間が止まりません":"",kind:"arms",light:true,escape:leaveIt,body:[head("武器　1つ持つ"),list,head("技　3つ選ぶ　",count),kit,make("p","","武器の攻撃は自動、技は自分で使う。"+fists()+"。\n赤い円は敵の攻撃。円が黄色く光った時に回避すると、3秒間強くなる。倒れると、60秒たつまで戻れない。\n出陣中は、研究と施設の設置ができない。戻れるのは、自分の工区にいる時だけ。"+(s.solo?"":"\n橋を渡ると、相手の工区を攻められる。「軍」で兵を集めれば、一緒に戦う。")),go,...(later&&h.ready?[push("出陣をやめる","tool",()=>{h.ready=false;leaveIt();say("次の夜は出陣しない",1.8)})]:[]),push("戻る","tool",leaveIt)]});
  }
  function news(v,s,more){
    const h=s.hero;
    if(v==="across"){say(landOf(match.my).name+"に攻め込んだ！",2.4);play("drums")}
    else if(v==="healed"){if(!h.out)say("工区長の手当てが終わった。また出陣できる",2.4)}
    else if(v==="homeward")say("自分の工区へ戻る橋に出た",1.8);
    else if(v==="out"){if(match.speed>1)setSpeed(1);select("");choose(-1);sortie(false);held.clear();goal=null;play("start");if(!match.fought){match.fought=true;say(fists()+"。攻撃は自動",5)}}
    else if(v==="skill"){const id=more;play({rush:"rapid",ball:"heavy",dogs:"summon",rail:"volt",frost:"frost",phoenix:"flame",bombs:"raid",orbit:"evolve",siren:"start",ration:"feast",finale:"heavy",star:"volt",bloom:"flame"}[id]||"ready",{loud:/^(rush|ball|frost|phoenix|rail)$/.test(id)?2:1});say(F.art(id).name+"！",.9);if(siegeSpirit.arts[id]&&typeof sample==="function")sample("cut",.2,.05)}
    else if(v==="possess"){play("evolve",{loud:1.4});if(typeof sample==="function")sample("shock",.2,.1,.8);say(siegeSpirit.forms[more].name+"、憑依！",1.6)}
    else if(v==="release"){play("cable",{rate:.7,loud:1.4});say("憑依が解けた",1.6)}
    else if(v==="zan"){if(typeof sample==="function")sample("cut",.16,.06)}
    else if(v==="zap")play("tesla",{loud:1.2});
    else if(v==="hit"&&h.form){if(typeof sample!=="function"||!sample("cut",.1,.08,h.form==="polar"?1.25:.8))play("rapid",{loud:1.6})}
    else if(v==="hit")play({fist:"rapid",sword:"rapid",bow:"gun",hammer:"heavy",sickle:"frost"}[h.w],{loud:1.5});
    else if(v==="roll"){if(typeof sample==="function")sample("evade",.14,.1);else play("cable",{rate:1.6})}
    else if(v==="just"){if(typeof sample==="function")sample("evade",.24,.1);play("ready",{rate:1.5,loud:1.6});say("ジャスト回避！",1)}
    else if(v==="hurt")play("strike",{rate:1.4,loud:.7});
    else{held.clear();stickAt=null;if(v==="down"){play("crumble");say("工区長が倒れた。60秒後に、また出陣できる",3.4)}else if(v==="dawn")say("敵を退けた。工区長が本部へ戻った　倒した数 "+h.kills,2.8)}
  }
  const downs={},moves={ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1],ArrowLeft:[-1,0]};
  window.addEventListener("keydown",e=>{
    if(!dom?.root.open&&!dom?.sheet.open)return;
    const other=[...document.querySelectorAll("dialog[open]")].some(d=>d!==dom.root&&d!==dom.sheet);if(other)return;
    if(asking&&dom.sheet.open){if(e.isTrusted){e.preventDefault();e.stopPropagation();if(!e.repeat)asking.take(e);return}asking=null}
    if(dom.sheet.open){
      // Panels: arrows walk through the buttons. Everything else stays native.
      if(e.target instanceof HTMLInputElement&&e.code!=="ArrowDown"&&e.code!=="ArrowUp"){e.stopPropagation();return}
      if(dom.sheet.dataset.kind==="study"&&moves[e.code]&&e.isTrusted){dom.sheet.steer(...moves[e.code]);e.preventDefault()}
      else if(dom.sheet.dataset.kind==="study"&&/^(Equal|Semicolon|NumpadAdd|Minus|NumpadSubtract)$/.test(e.code)&&!e.ctrlKey)dom.sheet.nearer(/Minus|Subtract/.test(e.code)?.8:1.25);
      else if(moves[e.code]&&e.isTrusted){
        const list=[...dom.sheet.querySelectorAll("button:not(:disabled),input")].filter(n=>n.offsetParent),n=list.indexOf(document.activeElement),[x,y]=moves[e.code];
        list[(n+(x+y>0?1:list.length-1)+list.length)%list.length]?.focus();e.preventDefault();
      }else if(K.read(e.code,"yard")==="KeyG"&&dom.sheet.dataset.kind==="study"&&!e.repeat)shut();
      else if(/^(Digit|Numpad)[1-9]$/.test(e.code)&&dom.sheet.dataset.kind==="study"&&!e.repeat)dom.sheet.pages?.(e.code.slice(-1)-1);
      else if(K.read(e.code,"yard")==="KeyL"&&dom.sheet.dataset.kind==="ledger"&&!e.repeat)shut();
      e.stopPropagation();return;
    }
    if(aiding&&e.target===dom.pact.line){
      // While writing, every key belongs to the text. An Enter that only settles a conversion sends nothing.
      e.stopPropagation();if(e.isComposing||e.keyCode===229)return;
      if(e.code==="Escape"){e.preventDefault();allies(false)}else if(e.key==="Enter"){e.preventDefault();if(!e.repeat)e.target.send()}
      return;
    }
    if(aiding&&e.isTrusted&&(moves[e.code]||e.code==="Home"||e.code==="End")&&e.target.matches?.(".sg-mate input[type=range]")){e.stopPropagation();return}
    if(!match||e.ctrlKey||e.metaKey||e.altKey)return;
    e.stopPropagation();const code=e.isTrusted?K.read(e.code,fighting()&&match.speed&&!desk?"field":chosen>=0?"chosen":"yard"):e.code;
    // From here on every key goes by the first key of what it does.
    if(code!==e.code)e.preventDefault();if(!code)return;downs[e.code]=code;
    if(!e.isTrusted){
      if(code==="KeyT"){muscle();e.preventDefault();return}
      if(afield()){if(code==="Space")roll();else if(code==="Escape")pause();else if(/^Digit[123]$/.test(code))unleash(code.slice(-1)-1);else if(code==="Digit4"||code==="Digit5")possess(code==="Digit4"?"legend":"polar");else if(code==="KeyR")rally();else if(/^Key[ZXCV]$/.test(code))command(R.names["ZXCV".indexOf(code[3])]);e.preventDefault();return}
      // A controller steers a cursor instead of the view, and walks through the panel of a chosen building.
      if(flagging){
        // The signal follows the stick, over every yard.
        const p=match.aim||=[cam.x/Z,cam.y/Z];
        if(moves[code]){p[0]=clamp(p[0]+moves[code][0],0,wide()/Z);p[1]=clamp(p[1]+moves[code][1],0,tall()/Z);goal=null;cam.x=p[0]*Z;cam.y=p[1]*Z;hold()}
        else if(code==="Space")plant(...p);else if(code==="Escape")select("");
        e.preventDefault();return;
      }
      if((desk||aiding||chosen>=0)&&!tool){
        const list=chosenButtons(),n=list.indexOf(document.activeElement);
        if(moves[code])list[(n+(moves[code][0]+moves[code][1]>0?1:n<0?0:list.length-1)+list.length)%list.length]?.focus();
        else if(code==="Space"){const b=list[Math.max(0,n)],at=Math.max(0,n);b?.click();if(desk||aiding||chosen>=0)chosenButtons()[at]?.focus()}
        else if(code==="Escape")aiding?allies(false):desk?sortie(false):unfold?spread(false):choose(-1);else if(code==="KeyQ"||code==="KeyE"){choose(-1);allies(false);select(tools[0]);aimed=true}
        e.preventDefault();return;
      }
      if(moves[code]){const from=cur<0?core():cur,x=X(from)+moves[code][0],y=Y(from)+moves[code][1];if(match.me.g.inside(x,y)){cur=S.at(x,y);aimed=true;centre(cur,true)}}
      else if(code==="Space"){if(!aimed){aimed=true;centre(cur,true)}else act(cur);aimed=true}
      else if(code==="KeyQ"||code==="KeyE"){const list=tools.filter(k=>S.powers[k]||S.open(match.me,k));const n=list.indexOf(tool);select(list[(n+(code==="KeyE"?1:n<0?0:list.length-1)+list.length)%list.length]);aimed=true;play("pick")}
      else if(code==="Escape")back();
      e.preventDefault();return;
    }
    if(e.target instanceof HTMLButtonElement&&code==="Enter")return;
    if(code==="KeyT"){if(!e.repeat)muscle();return}
    if(fighting()&&match.speed&&!desk){
      if(walks[code]){e.preventDefault();held.add(code);return}
      if(code==="Space"||code==="ShiftLeft"||code==="ShiftRight"){e.preventDefault();if(!e.repeat)roll();return}
      if(/^(Digit|Numpad)[123]$/.test(code)){e.preventDefault();if(!e.repeat)unleash(code.slice(-1)-1);return}
      if(/^(Digit|Numpad)[45]$/.test(code)){e.preventDefault();if(!e.repeat)possess(code.endsWith("4")?"legend":"polar");return}
      if(code==="KeyR"&&chosen<0){e.preventDefault();if(!e.repeat)rally();return}
      if(/^Key[ZXCV]$/.test(code)){e.preventDefault();if(!e.repeat)command(R.names["ZXCV".indexOf(code[3])]);return}
    }
    if(moves[code]){e.preventDefault();held.add(code)}
    else if(code==="Space"){e.preventDefault();if(!e.repeat&&!match.net)setSpeed(match.speed?0:match.was||1)}
    else if(e.repeat)return;
    // With a building chosen E, R and U belong to its plates.
    else if(chosen>=0&&code==="KeyE")raise();
    else if(chosen>=0&&code==="KeyR")spread();
    else if(chosen>=0&&code==="KeyU"&&(dom.plot.learn||dom.plot.evo?.length)){const p=dom.plot;if(p.learn)p.learn.o.click();else if(p.evo.length>1)say("進化の道を、1か2で選ぶ",1.6);else evolve(p.evo[0].road)}
    else if(S.groups[code.slice(3)]&&code.length===4)reachIn(code.slice(3));
    else if(lane&&!aiding&&/^(Digit|Numpad)[1-8]$/.test(code))take(code.slice(-1)-1);
    else if(code==="KeyG")research();
    else if(code==="KeyL")ledger();
    else if(code==="KeyO")overlay();
    else if(code==="KeyC")sweep(!clearing);
    else if(code==="KeyZ"){if(S.kinds[tool])many(!mass)}
    else if(code==="KeyF")faster();
    else if(code==="KeyV")visit();
    else if(code==="KeyN"){if(!match.net&&!match.done)early()}
    else if(code==="KeyH")centre(core());
    else if(code==="KeyB")sortie(!desk);
    else if(code==="KeyY")allies(!aiding||page!=="give","give");
    else if(code==="KeyU")allies(!aiding||page!=="say","say");
    else if(code==="KeyM"){if(!dom.mike.hidden)siegeVoice.mic()}
    else if(aiding&&page==="say"&&/^(Digit|Numpad)\d$/.test(code))press(Object.keys(M.stamps)[(+code.slice(-1)+9)%10]);
    else if(aiding&&dom.pact.line&&code==="Enter"){e.preventDefault();dom.pact.line.focus()}
    else if(code==="KeyA")raise();
    else if(code==="KeyS")raiseMax();
    else if(code==="KeyD")raiseAll();
    else if(code==="KeyX")raiseAll(true);
    else if(/^(Digit|Numpad)[123]$/.test(code)){const v=dom.plot.evo?.[code.slice(-1)-1];if(chosen>=0&&v)evolve(v.road)}
    else if(code==="Delete"||code==="Backspace")clearing&&box?.ready?confirmBox():scrap();
    else if(code==="Equal"||code==="NumpadAdd"||code==="Semicolon")zoom(1);
    else if(code==="Minus"||code==="NumpadSubtract")zoom(-1);
    else if(code==="Enter"){if(box?.ready)confirmBox();else if(tool==="feast")spend(tool);else if(aimed)act(cur)}
    else if(code==="KeyP"){e.preventDefault();pause()}
    else if(code==="Escape"){e.preventDefault();back()}
  },true);
  window.addEventListener("keyup",e=>{held.delete(downs[e.code]||e.code);delete downs[e.code]},true);window.addEventListener("blur",()=>held.clear());
  // The keyboard's Space is the pause key, never a press on the last button.
  window.addEventListener("keyup",e=>{if(e.code==="Space"&&dom?.root.open&&!dom.sheet.open)e.preventDefault()},true);
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&match&&!match.net&&!waiting())pause()});
  window.addEventListener("gamepaddisconnected",()=>{if(match&&!match.net&&!waiting())pause()});

  // ---- Reading out -------------------------------------------------------
  function say(text,seconds=2){dom.notice.textContent=text;dom.notice.hidden=false;noticeUntil=performance.now()+seconds*1000}
  function lesson(s){
    // Nobody is led by the hand in a match against people.
    if(bag.taught||s.free||match.net)return null;
    const n=k=>S.count(s,k),wants=[["mine",2,"光っている鉱脈の上下左右に、くっつけて置く。まず2基"],["quarry",1,"石の上下左右に、くっつけて置く"],["shells",1,"石を砲弾に変える。どこに置いてもよい"],["cannon",2,"赤い矢印が、今夜敵の来る方角。そちら側に2基置く"],["lab",1,"研究点が増える。研究は、中央の本部をクリックして行う"],["mine",4,"採掘機を4基に増やす"]];
    for(const [k,c,t] of wants)if(n(k)<c)return S.kinds[k].on&&!s.b.some((_,i)=>S.fits(s,k,i))?["relay","範囲の端に置くと、その先まで建てられる"]:[k,t];
    bag.taught=true;store();say(s.solo?"準備完了。施設をクリックして強化しよう":"準備完了。施設をクリックして強化し、召喚炉で攻め込もう",4);return null;
  }
  // What has come to a stop, and where. Pressing one goes to a building that waits.
  let alarmAt=0;
  function alarm(now){
    if(now-alarmAt<500)return;alarmAt=now;
    const s=match.me,d=dom.alarms,up=s.b.filter(b=>b&&!b.raise),list=[];
    const add=(id,pic,text,of)=>{if(of.length)list.push([id,pic,text+(of.length>1?" "+of.length:""),of])};
    if(!match.done&&!s.over){
      add("dry","shells","弾切れ",up.filter(b=>S.kinds[b.k].ammo&&b.ammo<=0));add("volt","volt","電力不足",up.filter(b=>b.dry));
      add("off","relay","範囲の外",up.filter(b=>b.k!=="relay"&&!S.flat(b.k)&&!S.linked(s,b.i)));
      {const idle=up.filter(b=>b.k==="camp");add("rice","riceSack","米不足",idle.filter(b=>S.idle(s,b)==="rice"));add("order","camp","召喚が空",idle.filter(b=>S.idle(s,b)==="order"));add("full","camp","攻めが満員",idle.filter(b=>b.role==="attack"&&S.orderOf(s,b).start==="hand"&&S.idle(s,b)==="full").slice(0,1))}
    }
    // A partner's last signal stays here for a while; pressing it goes there, or opens what was asked for.
    const f=match.done?null:match.flags.findLast(f=>!f.mine&&now<f.until&&(M.signals[f.k].spot||M.signals[f.k].want));if(f)list.unshift(["sign",M.signals[f.k].icon,"味方："+M.signals[f.k].name,[f]]);
    const key=list.slice(0,3).map(v=>v[2]).join();d.now=Object.fromEntries(list.map(v=>[v[0],v[3]]));if(d.key===key)return;d.key=key;
    d.replaceChildren(...list.slice(0,3).map(([id,pic,text])=>{const b=push("","",()=>{const of=d.now[id];if(!of?.length||match.done)return;if(id==="full"){sortie(true,"attack");return}if(id==="sign"){const f=of[0];if(M.signals[f.k].want)allies(true,"give");else{select("");goal=null;cam.x=f.x*Z;cam.y=f.y*Z;hold()}return}const b=of[d.turn=((d.turn??-1)+1)%of.length];centre(b.i);select("");choose(b.i)});b.dataset.id=id;b.append(picture(pic),make("span","",text));return b}));
  }
  const short=n=>n>=1e6?(n/1e6).toFixed(1)+"M":n>=1e4?(n/1e3).toFixed(1)+"k":String(Math.floor(n));
  let mapAt=0;
  function hud(now){
    const s=match.me,d=dom,them=match.yards.filter(y=>y.team);
    if(!d.notice.hidden&&now>noticeUntil)put(d.notice,"hidden",true);
    for(const box of [d.me,d.foe])for(const {y,b,v,p,r} of box.rows)if(y){put(p,"max",y.s.max);put(p,"value",y.s.hp);put(b,"textContent",match.solo?"本部":match.pair&&y===match.my&&!y.tag?.name?"あなた":y.name);put(v,"textContent",y.fell<Infinity?"陥落":Math.ceil(y.s.hp/y.s.max*100)+"%");put(r.dataset,"hit",y.s.coreFlash>0)}
    const left=Math.max(0,Math.ceil(s.timer));
    const calm=S.prep(s);if(d.phase!==s.phase+s.night){d.phase=s.phase+s.night;d.span.max=Math.max(1,s.timer)}put(d.span,"value",s.free&&s.phase==="day"?0:bare?left:s.timer);alarm(now);put(d.night,"textContent",calm?"準備期間":"第"+s.night+"夜"+(s.phase==="night"&&s.wave?"　"+S.marches[s.wave-1][2]:""));put(d.timer,"textContent",calm?"残り "+Math.floor(left/60)+":"+String(left%60).padStart(2,"0"):s.free&&s.phase==="day"&&!s.call?"昼":(s.phase==="day"?"夜まで ":"朝まで ")+Math.floor(left/60)+":"+String(left%60).padStart(2,"0"));
    put(d.root.dataset,"phase",s.phase);put(d.root.dataset,"soon",s.phase==="day"&&left<=5&&!s.free);
    const full=wideStock();for(const b of [d.stock,d.main])if(b.dataset.wide!==String(full)){b.dataset.wide=String(full);b.title=full?"増える量と使う量をかくす":"増える量と使う量も出す";attr(b,"aria-expanded",String(full))}
    const has={rice:true,ore:true,rp:true,volt:S.has(s,"electro")||s.free,stone:["quarry","shells","rounds"],coal:["coal","rounds","power"],shell:["shells","cannon"],round:["rounds","gun"]};
    for(const [k,made,used,held] of S.rates(s)){
      const r=d.stat[k],on=has[k]===true||Array.isArray(has[k])&&has[k].some(w=>S.count(s,w));put(r.row,"hidden",!on);if(!on)continue;
      put(r.n,"textContent",s.free&&(k==="ore"||k==="rp")?"∞":short(held));put(r.made,"textContent",made>=.05?"+"+tenth(made):"");put(r.used,"textContent",used>=.05?"−"+tenth(used):"");put(r.net,"textContent",signed(made-used));
      const v=made-used;put(r.row.dataset,"net",v<-.05?"minus":v>.05?"plus":"even");
    }
    d.speed.forEach((b,n)=>attr(b,"aria-pressed",String(n===2?match.speed>1:match.speed===n)));put(d.fast,"textContent",match.speed>1?"×"+match.speed:"");attr(d.aim,"aria-pressed",String(ranges>0));put(d.aim.children[1],"textContent",ranges===2?"稼働":"射程");attr(d.wipe,"aria-pressed",String(clearing));extras();
    const h=s.hero;put(d.fight,"hidden",!h);put(d.evade,"hidden",!h?.out||!touch()||padOn());if(h){const word=h.out?F.home(s)?"戻る":"戻れない":h.down?"手当て中":"出陣";put(d.fight.children[1],"textContent",word);attr(d.fight,"aria-pressed",String(h.out||h.ready));d.fight.classList.toggle("ready",!h.out&&!h.down&&(s.phase==="night"||s.foes.some(o=>o.sent)));d.fight.classList.toggle("far",h.out&&!F.home(s));put(d.root.dataset,"fight",String(h.out));d.evade.classList.toggle("rest",h.rollCd>0);put(d.arts,"hidden",!h.out);if(h.out)[...d.arts.children].forEach((b,n)=>{const id=F.artsOf(h)[n],k=F.art(id),left=Math.max(0,h.rest[id]||0);if(b.dataset.id!==id){b.dataset.id=id;b.firstChild.replaceChildren(copied(F.icon(id)));b.title=k.name;b.setAttribute("aria-label",k.name)}b.style.setProperty("--k",(left/k.wait*100).toFixed(1)+"%");put(b.dataset,"rest",String(left>0));put(b.children[1],"textContent",padOn()?gamepad.arts[n]:K.label("skill"+(n+1)));put(b.lastChild,"textContent",left>0?String(Math.ceil(left)):"")});put(d.souls,"hidden",!h.out);if(h.out)[...d.souls.children].forEach((b,n)=>{const id=b.dataset.id,here=h.form===id,left=here?h.left:h.form?0:Math.max(0,h.tired);put(b,"hidden",!siegeSpirit.has(s,id));if(b.hidden)return;if(!b.firstChild.firstChild)b.firstChild.append(copied(siegeSpirit.icon(id)));put(b.dataset,"on",String(here));b.dataset.rest=String(!here&&(!!h.form||h.tired>0));b.style.setProperty("--k",(here?100-h.left/h.full*100:h.form?100:left/60*100).toFixed(1)+"%");put(b.children[1],"textContent",padOn()?gamepad.souls[n]:K.label("soul"+(n+1)));put(b.children[2],"textContent",left>0?String(Math.ceil(left)):"")})
      put(d.army,"hidden",!h.out||match.solo&&!S.forces(s,"army"));put(d.army.children[0],"hidden",match.solo);if(!d.army.hidden){const band=R.members(s).length,wait=S.stocked(s)+S.stocked(s,"chief"),[go,...rest]=d.army.children,note=rest.pop();put(go.children[0],"textContent","攻め "+wait+"体");put(go.children[1],"textContent",S.prep(s)?"準備期間":wait?"今すぐ出撃":"召喚中");go.disabled=!wait||S.prep(s);put(go.children[2],"textContent",padOn()?gamepad.band[4]:K.label("rally"));for(const [n,b] of rest.entries()){put(b,"hidden",match.solo&&b.dataset.id==="break");attr(b,"aria-pressed",String(h.order===b.dataset.id));put(b.lastChild,"textContent",padOn()?gamepad.band[n]:K.label("order"+n))}put(note,"textContent",band?"軍 "+band+"体："+R.orders[h.order].note:"軍がいない。召喚炉の役割を「軍」にすると、ついてくる")}
    }else put(d.root.dataset,"fight","false");
    put(d.call,"hidden",match.net||s.phase!=="day");put(d.call,"title",calm?"準備を終えて、夜を呼ぶ":"夜を呼ぶ");put(d.gather,"hidden",match.solo&&!S.count(s,"camp"));put(d.spy,"hidden",match.solo||!!h?.out);put(d.mate,"hidden",!match.pair);voice();if(match.pair){attr(d.mate,"aria-pressed",String(aiding));if(aiding)pledge()}if(!d.gather.hidden){attr(d.gather,"aria-pressed",String(desk));for(const n of d.reserve.children){put(n,"hidden",match.solo&&n.dataset.role==="attack");put(n,"textContent",String(S.forces(s,n.dataset.role)))}d.gather.classList.toggle("ready",!S.prep(s)&&s.assault.start==="hand"&&S.room(s)>0&&S.stocked(s)>=S.room(s));if(desk)muster()}d.study.classList.toggle("ready",S.studies.some(v=>S.ready(s,v.id)&&s.rp>=v.cost)&&!s.free);
    if(!match.solo){
      const n={};for(const y of them)for(const o of [...y.s.out,...y.s.ferry,...s.foes.filter(f=>f.sent)].slice(0,300))if(y===them[0]||!s.foes.includes(o)){const k=o.type;n[k]=(n[k]||0)+1}
      const text=JSON.stringify(n);
      if(d.squad.dataset.v!==text&&now-(d.squad.at||0)>400){d.squad.at=now;d.squad.dataset.v=text;
        // While the same kinds are on their way, only the numbers change.
        const some=[...S.party,"chief",...S.lair].filter(k=>n[k]),kinds=some.join();
        if(d.squad.kinds!==kinds||d.squad.children.length!==some.length+1){
          d.squad.kinds=kinds;d.squad.replaceChildren();if(some.length)d.squad.append(make("small","","攻めてくる敵"));
          for(const k of some){const o=make("span");o.append(picture(k,1),make("b"));d.squad.append(o)}
        }
        some.forEach((k,i)=>put(d.squad.children[i+1].lastChild,"textContent",n[k]))}
    }else if(d.squad.dataset.v!==String(s.night)+s.phase){
      // Alone: what tonight brings.
      d.squad.dataset.v=String(s.night)+s.phase;d.squad.replaceChildren();if(!s.free||s.phase==="night"){d.squad.append(make("small","","今夜の敵"));
      for(const [k,n] of Object.entries(S.nightPlan(s).list))if(n){const o=make("span");o.append(picture(k),make("b","",String(n)));d.squad.append(o)}}
    }
    const hint=lesson(s);
    if(hint&&d.hinted!==hint[0]&&!tool){d.hinted=hint[0];turn(Object.keys(S.groups).find(g=>S.groups[g].includes(hint[0])))}
    for(const [k,{b,cost,many,lock}] of d.keys){
      const p=S.powers[k];let t="",off=false,shut=false;
      if(p){t=s.cool[k]>0?Math.ceil(s.cool[k])+"秒":"米"+p.rice;off=!s.free&&(s.cool[k]>0||s.rice<p.rice)}
      else{const c=S.price(s,k);shut=!S.open(s,k);t=shut?"要研究":String(c);put(many,"textContent",S.count(s,k)||"");off=s.ore<c;b.hidden=shut&&S.kinds[k].duel}
      if(shut&&(S.kinds[k].any||S.kinds[k].need))put(lock,"textContent","本部で「"+(S.kinds[k].any||[S.kinds[k].need]).map(id=>S.study[id].name).join("」か「")+"」を研究してください");put(cost,"textContent",t);b.classList.toggle("off",off);b.classList.toggle("shut",shut);b.classList.toggle("hint",hint?.[0]===k&&tool!==k);
    }
    // A dot on a group: something in it can be paid for and has not been built yet.
    for(const b of d.tabs.children){const list=S.groups[b.dataset.key];put(b.lastChild,"hidden",!list.some(k=>S.kinds[k]&&S.open(s,k)&&!S.count(s,k)&&s.ore>=S.price(s,k)));b.classList.toggle("hint",!!hint&&!tool&&!shopping&&list.includes(hint[0]))}
    let title="",line="";if(chosen>=0)refresh();const b=picked();
    const peek=over&&over!==tool?over:"",show=peek||tool;
    if(flagging==="post"){title="守る場所を選ぶ";line=padOn()?"スティックで場所を選び、"+gamepad.ok+"で決める":"自分の工区で、守ってほしい場所を"+(touch()?"タップ":"クリック")}
    else if(flagging){title="「"+M.signals[flagging].name+"」";line=padOn()?"スティックで場所を選び、"+gamepad.ok+"で伝える":"伝えたい場所を"+(touch()?"タップ":"クリック")+"。右上の全体図でもよい"}
    else if(wand){title={up:"続けて強化",most:"10段階ずつ強化",all:"同じ種類をすべて1段階強化",even:"レベルをそろえる"}[wand];const o=aimed&&cur>=0&&(s.b[cur]||s.g.inCore(cur)&&S.centre(s));line=o&&o.k!=="relay"?(S.kinds[o.k]?.name||"中央本部")+"　Lv."+o.lv+(o.raise||o.lv>=S.maxLevel?"":"　次は"+short(S.upgradePrice(s,o))):"強化する施設を"+(touch()?"タップ":"クリック")}
    else if(clearing){
      const l=box&&lot();title="まとめて撤去";line=l?.list.length?"ジェム +"+short(refunds(l))+"が戻る":box?.ready?"残すものだけになっている":padOn()?"角を2つ選ぶ":(touch()?"なぞって":"ドラッグで")+"施設を囲む";
    }else if(box&&!peek){
      const l=lot();title=S.kinds[tool].name+"　"+l.list.length+"基　ジェム "+short(l.cost);line=l.rest.length?"ジェムが足りず、あと"+l.rest.length+"基は置けない":"";
    }else if(show){
      const k=about(show),kind=S.kinds[show],shut=kind&&!S.open(s,show);title=k.name;line=k.note;
      if(shut)line="研究「"+(kind.any||[kind.need]).map(id=>S.study[id].name).join("」か「")+"」で解禁　"+k.note;
      else if(kind){
        title+="　ジェム "+S.price(s,show);if(hint&&!peek)line=hint[0]===tool?hint[1]:"次は「"+S.kinds[hint[0]].name+"」を選ぼう";
        const p=!peek&&aimed&&cur>=0?S.plan(s,tool,cur):null;
        if(p&&!p.ok&&!s.b[cur])line=p.why+(p.cost?"（"+p.cost+"必要）":"");
        else if(p?.ok&&(padOn()||touch()))line=padOn()?gamepad.ok+"で建てる":bag.tap===1?"":"もう一度タップで建てる";
      }else title+="　米 "+k.rice;
    }else if(b){}
    else if(lane&&!padOn()&&!touch()){title=shelves[lane];line="数字を押すと、マウスの位置に置く。もう一度"+K.label("group"+lane)+"で、置かずに選ぶ"}
    else if(aimed&&s.b[cur]&&!padOn()&&!touch()){const o=s.b[cur];title=S.kinds[o.k].name+(o.k==="relay"?"":"　Lv."+o.lv);line=S.stats(s,o).slice(0,3).map(([w,v])=>w+" "+fine(v)).join("　")||S.kinds[o.k].note;if(o.k!=="relay"&&!o.raise&&o.lv<S.maxLevel)line+=K.tell("　{up}で強化 ")+short(S.upgradePrice(s,o))}
    else if(hint){title="次は「"+S.kinds[hint[0]].name+"」";line=hint[1]}
    put(d.info,"hidden",!title||shopping);put(d.title,"textContent",title);put(d.text,"textContent",line);d.info.classList.toggle("bad",!!line&&aimed&&cur>=0&&!!S.kinds[tool]&&!!S.bar(match.me,tool,cur)&&!match.me.b[cur]);put(d.drop,"hidden",!tool&&!flagging&&!clearing&&!wand);for(const [id,o] of Object.entries(d.doing))attr(o,"aria-pressed",String(id==="out"?clearing:wand===id));attr(d.rise,"aria-pressed",String(!!wand));
    put(d.flag,"hidden",match.speed!==0);
    if(!bare&&now-mapAt>(look?200:400)){mapAt=now;minimap(now)}
  }

  // ---- The yard ----------------------------------------------------------
  const landInk={0:"#33402f",1:"#e06cf0",2:"#3c9e5e",3:"#7f8a9c",4:"#e9e6d4",5:"#12111a",6:"#2b66b4",7:"#5a4630"};
  function chart(g,s,k){for(let i=0;i<s.g.cells;i++){const v=s.map[i];g.fillStyle=landInk[v===S.RAIL?0:v];g.fillRect(X(i)*k,Y(i)*k,k,k);if(S.deposit(v)&&k>1)g.fillRect(X(i)*k-1,Y(i)*k-1,k+2,k+2)}}
  function sketch(g,y,now){
    const k=DOT,s=y.s,h=s.g.h,t=y.team;g.save();g.translate(y.ox*k,y.oy*k);
    if(!s.chart){const c=make("canvas");c.width=N*k;c.height=h*k;chart(c.getContext("2d"),s,k);Object.defineProperty(s,"chart",{value:c,configurable:true,enumerable:false})}
    g.drawImage(s.chart,0,0);if(!s.free)g.drawImage(clouds(s),0,0,N*k,h*k);
    for(const b of s.b)if(b){g.fillStyle=b.flash>0||b.hp<b.max*.4?"#fff":S.towers.includes(b.k)?A.glow[t]:b.k==="wall"?"#8fa6ba":b.k==="camp"||b.k==="altar"?"#ff5cf0":"#d2a4ff";g.fillRect(X(b.i)*k,Y(b.i)*k,k,k)}
    g.fillStyle=y.fell<Infinity?"#555":A.glow[t];g.fillRect((S.C-1)*k,(s.g.cy-1)*k,k*3,k*3);g.fillStyle="#fff";g.fillRect(S.C*k,s.g.cy*k,k,k);
    g.fillStyle="#ff4d3d";for(const f of s.foes)g.fillRect(Math.round(f.x*k),Math.round(f.y*k),2,2);
    g.fillStyle=t?"#ff9cf6":"#fff27a";for(const f of s.out)g.fillRect(Math.round(f.x*k),Math.round(f.y*k),2,2);
    g.fillStyle="#8dffb0";for(const f of s.men)if(!f.away)g.fillRect(Math.round(f.x*k),Math.round(f.y*k),2,2);
    if(!s.free&&y===match.my&&(s.phase==="day"||s.timer>S.nightLength-10)&&Math.floor(now/300)%2)for(const i of S.nightPlan(s).gates){g.fillStyle="#ff4d3d";g.fillRect(clamp(X(i)-1,0,N-3)*k,clamp(Y(i)-1,0,h-3)*k,k*3,k*3)}
    g.restore();
  }
  function minimap(now){
    const g=dom.m,k=DOT;for(const y of match.yards)sketch(g,y,now);
    if(!match.solo){g.fillStyle="#2b66b4";g.fillRect(N*k,0,BANK*k,match.rows*k);g.fillStyle="#c49a64";for(const y of match.yards)if(!y.team)for(const r of y.s.spans)g.fillRect(N*k-1,(y.oy+r)*k-1,BANK*k+2,4);if(match.pair){g.fillStyle="#e9e6d4";g.fillRect(0,N*k-1,N*k,1);g.fillRect(FAR*k,N*k-1,N*k,1)}}
    for(const y of match.yards){const h=y.s.hero;if(!h?.out)continue;const o=landOf(y),x=Math.round((o.ox+h.x+.5)*k),v=Math.round((o.oy+h.y+.5)*k);g.fillStyle=ink;g.fillRect(x-4,v-4,8,8);g.fillStyle=y.team?"#ff6657":"#7ff5ff";g.fillRect(x-3,v-3,6,6)}
    const w=dom.view.width/cam.z/Z*k,h=dom.view.height/cam.z/Z*k;if(match.pair&&Math.floor(now/250)%2)for(const f of match.flags)if(now<f.until&&f.spot){g.fillStyle=ink;g.fillRect(f.x*k-5,f.y*k-5,10,10);g.fillStyle=M.signals[f.k].ink;g.fillRect(f.x*k-4,f.y*k-4,8,8)}
    g.strokeStyle="#fff";g.lineWidth=1;g.strokeRect(Math.round(cam.x/Z*k-w/2)+.5,Math.round(cam.y/Z*k-h/2)+.5,Math.round(w),Math.round(h));
  }
  // What is left inside, as a column of eight marks beside the building. From far away it grows wider, so it can still be read.
  function gauge(g,x,y,v,c,calm=0){
    const w=Math.round(Math.max(9,5/cam.z)),h=50,n=v>0?Math.max(1,Math.round(v*8)):0,l=Math.round(x-w/2);
    g.fillStyle="#0b0a14";g.fillRect(l,y-h,w,h);g.fillStyle="#3a3f50";g.fillRect(l+2,y-h+2,w-4,h-4);g.fillStyle=c;
    for(let k=0;k<8;k++)if(k<n)g.fillRect(l+2,y-7-k*6,w-4,5);
    if(!n){g.fillStyle=calm||Math.floor(performance.now()/300)%2?"#ff5a48":"#5c1c1c";g.fillRect(l+2,y-h+2,w-4,h-4)}
  }
  // How far one pillar of the ropeway reaches.
  const lit=(s,p)=>S.span(s,p===s.g.core?{k:"core"}:s.b[p]);
  // Fog lifts round the headquarters and every relay. Redrawn only when a relay comes or goes.
  function clouds(s){
    const {posts}=S.network(s),key=posts.map(p=>p+":"+lit(s,p)).join();if(s.fog?.key!==key)Object.defineProperty(s,"fog",{value:{key,c:A.fog(s,posts.map(p=>[X(p),Y(p),lit(s,p)+1.6]))},configurable:true,enumerable:false});return s.fog.c;
  }
  // Is there any fog in sight? Beyond every circle of light, corner by corner.
  function hazy(s,x,y,w,h){const rounds=S.network(s).posts.map(p=>[X(p)+.5,Y(p)+.5,Math.max(0,lit(s,p)-.6)**2]),seen=(a,b)=>rounds.some(([x,y,r])=>(a/Z-x)**2+(b/Z-y)**2<r);for(let i=0;i<=8;i++)for(let j=0;j<=8;j++)if(!seen(clamp(x+w*i/8,0,N*Z),clamp(y+h*j/8,0,s.g.h*Z)))return true;return false}
  function frame(g,x,y,c,r=0){for(const [q,o] of [[ink,1],[c,0]]){g.fillStyle=q;const a=x-r*Z,b=y-r*Z,w=Z*(1+r*2),l=18+r*10,t=4;for(const [p,n,i,j] of [[0,0,l,t],[0,0,t,l],[w-l,0,l,t],[w-t,0,t,l],[0,w-t,l,t],[0,w-l,t,l],[w-l,w-t,l,t],[w-t,w-l,t,l]])g.fillRect(a+p-o,b+n-o,i+o*2,j+o*2)}}
  // A range on the ground: the plots inside the circles [plot, radius], washed with colour and fenced along their outer sides.
  const zones=new Map();
  function zone(g,s,circles,c,wash=.13){
    const h=s.g.h,key=h+"|"+circles.map(([i,r])=>i+":"+r).join();let z=zones.get(key);
    if(!z){
      const on=new Uint8Array(N*h),fill=new Path2D(),edge=new Path2D();
      for(const [i,r] of circles){const q=Math.ceil(r),x=X(i),y=Y(i);for(let b=Math.max(0,y-q);b<=Math.min(h-1,y+q);b++)for(let a=Math.max(0,x-q);a<=Math.min(N-1,x+q);a++)if(S.covers(i,S.at(a,b),r))on[S.at(a,b)]=1}
      const in_=(a,b)=>a>=0&&b>=0&&a<N&&b<h&&on[S.at(a,b)],line=(a,b,u,v)=>{edge.moveTo(a*Z,b*Z);edge.lineTo(u*Z,v*Z)};
      for(let b=0;b<h;b++)for(let a=0;a<N;a++)if(in_(a,b)){fill.rect(a*Z,b*Z,Z,Z);if(!in_(a,b-1))line(a,b,a+1,b);if(!in_(a,b+1))line(a,b+1,a+1,b+1);if(!in_(a-1,b))line(a,b,a,b+1);if(!in_(a+1,b))line(a+1,b,a+1,b+1)}
      if(zones.size>80)zones.clear();zones.set(key,z={fill,edge});
    }
    const k=Math.max(1,.5/cam.z);if(wash){g.globalAlpha=wash;g.fillStyle=c;g.fill(z.fill)}
    g.lineCap="square";g.globalAlpha=.7;g.strokeStyle=ink;g.lineWidth=8*k;g.stroke(z.edge);g.globalAlpha=1;g.strokeStyle=c;g.lineWidth=4*k;g.stroke(z.edge);
  }
  // Every plot for the chosen building: green where it can stand, crossed out where it cannot, dark where the ropeway does not reach.
  let survey=null;
  function plots(s,k){
    if(survey?.s===s&&survey.k===k&&survey.rev===s.rev)return survey;
    const p=survey={s,k,rev:s.rev,ok:new Path2D(),no:new Path2D(),cross:new Path2D(),idle:new Path2D(),far:new Path2D(),lumps:[]},{hook}=S.network(s),on=S.kinds[k].on;
    for(let i=0;i<s.g.cells;i++){
      const x=X(i)*Z,y=Y(i)*Z,v=s.map[i];
      if(hook[i]<0){p.far.rect(x,y,Z,Z);continue}
      if(on&&v===on){p.lumps.push(i);continue}
      if(s.b[i]||s.g.inCore(i))continue;
      if(S.fits(s,k,i))p.ok.rect(x+4,y+4,Z-8,Z-8);
      else if(v===S.WATER||S.deposit(v)||s.g.rim(i)){p.no.rect(x,y,Z,Z);p.cross.moveTo(x+22,y+22);p.cross.lineTo(x+42,y+42);p.cross.moveTo(x+42,y+22);p.cross.lineTo(x+22,y+42)}
      else p.idle.rect(x,y,Z,Z);
    }
    return p;
  }
  // Everything the ropeway reaches.
  const served=s=>{const {posts}=S.network(s);return posts.map(p=>[p,lit(s,p)])};
  const rings=new Map();
  function ring(g,x,y,r,c,n=20){
    const key=r.toFixed(1)+c+n,half=Math.ceil(r)+4;let v=rings.get(key);
    if(!v){v=make("canvas");v.width=v.height=half*2;const q=v.getContext("2d");q.fillStyle=c;for(let i=0;i<n*2;i++){const a=i*Math.PI/n;q.fillRect(Math.round(half+Math.cos(a)*r)-2,Math.round(half+Math.sin(a)*r)-2,4,4)}if(rings.size>60)rings.clear();rings.set(key,v)}
    g.drawImage(v,Math.round(x)-half,Math.round(y)-half);
  }
  function streak(g,pts,c,w,a=1){g.globalAlpha=a;g.strokeStyle=c;g.lineWidth=w;g.lineJoin=g.lineCap="round";g.beginPath();pts.forEach(([x,y],n)=>n?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.globalAlpha=1}
  const zigzag=(x,y,u,v,shake)=>{const n=Math.max(2,Math.round(Math.hypot(u-x,v-y)/16));return Array.from({length:n+1},(_,i)=>{const j=i&&i<n?shake:0;return [x+(u-x)*i/n+(Math.random()-.5)*j,y+(v-y)*i/n+(Math.random()-.5)*j]})};
  // Pipes run along the gaps between plots; pillars are joined by a beam of light.
  const pipes=new Map();
  function pipe(a,b){
    const key=a*4000+b;let p=pipes.get(key);if(p)return p;
    const ax=X(a)*Z+H,ay=Y(a)*Z+H,bx=X(b)*Z+H,by=Y(b)*Z+H,list=[[ax,ay]];
    if(ax!==bx&&ay!==by||Math.abs(ax-bx)+Math.abs(ay-by)>Z){
      const gy=ay+(by<ay?-H:H),gx=bx+(ax<bx?-H:H);
      list.push([ax,gy],[gx,gy]);if(by!==gy)list.push([gx,by]);
    }
    list.push([bx,by]);p={list,len:0};for(let n=1;n<list.length;n++)p.len+=Math.abs(list[n][0]-list[n-1][0])+Math.abs(list[n][1]-list[n-1][1]);
    if(pipes.size>6000)pipes.clear();pipes.set(key,p);return p;
  }
  function along({list,len},t){let d=len*t;for(let n=1;n<list.length;n++){const [x,y]=list[n-1],[u,v]=list[n],l=Math.abs(u-x)+Math.abs(v-y);if(d<=l&&l)return [x+(u-x)*d/l,y+(v-y)*d/l];d-=l}return list[list.length-1]}
  function duct(g,p,wide,c,dy=0){g.fillStyle=c;for(let n=1;n<p.list.length;n++){const [x,y]=p.list[n-1],[u,v]=p.list[n];g.fillRect(Math.min(x,u)-wide/2,Math.min(y,v)-wide/2+dy,Math.abs(u-x)+wide,Math.abs(v-y)+wide)}}
  // Collars every half plot, so the pipe reads as bolted together.
  function collars(g,p){for(let n=1;n<p.list.length;n++){const [x,y]=p.list[n-1],[u,v]=p.list[n],flat=y===v,l=Math.abs(u-x)+Math.abs(v-y);for(let d=16;d<l;d+=32){const a=x+Math.sign(u-x)*d,b=y+Math.sign(v-y)*d;g.fillStyle="#0d0e17";flat?g.fillRect(a-4,b-10,8,20):g.fillRect(a-10,b-4,20,8);g.fillStyle="#8fa9bd";flat?g.fillRect(a-3,b-9,6,18):g.fillRect(a-9,b-3,18,6);g.fillStyle="#f4fff4";flat?g.fillRect(a-3,b-9,2,10):g.fillRect(a-9,b-3,10,2)}}}
  function beam(g,a,b,time){if(!look){const p=i=>[X(i)*Z+H,Y(i)*Z+H-(i===match.me.g.core?122:50)];streak(g,[p(a),p(b)],"#8fe0f4",3,.8);return}const top=i=>i===match.me.g.core||i===S.at(S.C,match.me.g.cy)?122:50,p=[[X(a)*Z+H,Y(a)*Z+H-top(a)],[X(b)*Z+H,Y(b)*Z+H-top(b)]];g.globalCompositeOperation="lighter";const thin=look>2&&A.rich;streak(g,p,"#2a9cd0",thin?6:12,thin?.14:.22+.06*Math.sin(time*3));streak(g,p,"#54c8f0",thin?3:5,.5);streak(g,p,"#d8ffff",2,.9);g.globalCompositeOperation="source-over";const t=time*.6%1;g.fillStyle="#fff";g.fillRect(Math.round(p[0][0]+(p[1][0]-p[0][0])*t)-3,Math.round(p[0][1]+(p[1][1]-p[0][1])*t)-3,6,6)}

  // ---- Loose bits: smoke, sparks, splinters. World dots, thrown away when they die.
  const bits=[];
  const room=()=>cam.z<.4||bare?0:[0,180,420,700][look];
  function throwBit(x,y,u,v,life,c,z=4,fall=0){if(bits.length<room())bits.push({x,y,u,v,life,t:0,c,z,fall})}
  function puff(x,y,k=1){if(bits.length<room())bits.push({x,y,u:10+Math.random()*12,v:-26-Math.random()*12,life:1.9,t:0,smoke:true,z:k})}
  function drift(dt){for(const b of bits){b.t+=dt;b.x+=b.u*dt;b.y+=b.v*dt;b.v+=b.fall*dt}for(let n=bits.length-1;n>=0;n--)if(bits[n].t>=bits[n].life){bits[n]=bits[bits.length-1];bits.pop()}}
  function burst(y,x,v){for(let n=0;n<70;n++){const a=Math.random()*6.283,q=80+Math.random()*320;throwBit((y.ox+x)*Z+H,(y.oy+v)*Z+H-30,Math.cos(a)*q,Math.sin(a)*q*.7-120,.7+Math.random(),["#ffd873","#ff7a2a","#8e97aa","#3f3a4c"][n%4],4+n%5,420)}for(let n=0;n<8;n++)y.s.fx.push({k:"boom",x:x+Math.random()*3-1.5,y:v+Math.random()*3-1.5,r:1.5,t:-n*.05})}

  // ---- Light: collected while drawing, then painted over the whole view at a quarter of its size.
  const lights=[],shade=document.createElement("canvas");
  const light=(x,y,r,c,a=1)=>{if(look)lights.push([x,y,r,c,a])};
  const chimneys={shells:[19,-70],rounds:[20,-54],power:[-13,-52]},lamps={mine:["#ec7cf0",16,-8,52],shells:["#ff8a30",-14,2,80],rounds:["#ffb040",-8,-4,56],lab:["#50ffb8",0,-20,86],power:["#7fe0ff",0,4,70],camp:["#a050ff",0,-18,120],tesla:["#54a8ff",0,-52,96],shield:["#6cffe0",0,-26,96],lamp:["#ffe08a",0,-38,240],laser:["#ff9a40",0,-16,70],altar:["#c060ff",0,-20,150],relay:["#6cdcff",0,-58,90],cannon:["#ffb060",0,-4,44],gun:["#ffb060",0,-4,44],coal:["#ffc060",-8,-14,44],paddy:["#ffd080",2,-6,44]};

  const dusk=s=>s.phase!=="night"?0:s.mirror?1:Math.min(1,(S.nightLength-s.timer)/2.5,Math.max(0,s.timer)/2.5);
  // How long the day or the night has lasted, and what is left of it.
  function hour(s){const key=s.phase+s.night;if(match.hour?.key!==key)match.hour={key,full:s.timer};const h=match.hour;h.full=Math.max(h.full,s.timer);return {night:s.phase==="night",gone:h.full-s.timer,left:s.free&&s.phase==="day"?Infinity:Math.max(0,s.timer)}}
  // 最大 opens a match by coming down through the clouds to the headquarters. Any touch ends it.
  const FALL=3.4;let fall=null;
  function arrive(time){
    if(match.arrived==null){match.arrived=true;if(performance.now()-match.start<6000&&!goal&&!matchMedia("(prefers-reduced-motion: reduce)").matches)fall={from:time,z:cam.z}}
    return fall?Math.max(0,1-(time-fall.from)/(FALL*.75)):0;
  }
  function descend(time){if(!fall)return;const t=(time-fall.from)/FALL;if(t>=1||goal||fighting()||held.size){landed();return}const k=1-(1-Math.max(0,t))**3;cam.z=fall.z*(.6+.4*k);hold()}
  function landed(){if(fall){cam.z=fall.z;fall=null;hold()}}
  function draw(time=performance.now()/1000){
    if(!match||!dom)return;
    const g=dom.g,W=dom.view.width,V=dom.view.height,[ox,oy]=origin(),z=cam.z;lights.length=0;spare=dom.sheet.open?50:bare?5:12;A.far(z<=.55,z);
    // 最大 with its sheets: everything is drawn twice, once as a picture and once as a shape, for siege-lux.js.
    const deep=look>2&&A.rich?siegeLux.begin(W,V):null;A.traces(g,deep);
    g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;if(bare)scenery(g,ox,oy,z,W,V);else{g.fillStyle="#1a1d28";g.fillRect(0,0,W,V)}
    // Beyond the map lies nothing but cloud.
    if(!bare)if(ox>0||oy>0||ox+wide()*z<W||oy+tall()*z<V)A.beyond(g,ox,oy,z,W,V);
    g.imageSmoothingEnabled=z%1!==0||look>2;
    const at=(x,y)=>{g.setTransform(z,0,0,z,ox+x*Z*z,oy+y*Z*z);return [-ox/z-x*Z,-oy/z-y*Z,W/z,V/z]};
    if(!match.solo&&!bare){const v=at(N,0);if(v[0]<BANK*Z&&v[0]+v[2]>0)A.river(g,match.rows,match.yards.filter(y=>!y.team).flatMap(y=>y.s.spans.map(r=>r+y.oy)),v[1],v[1]+v[3],time)}
    for(const y of match.yards)if(onView(y))yard(g,y,time,at(y.ox,y.oy),bare?2:0);
    if(match.pair)at(0,0),convoy(g,time);
    if(match.pair&&!bare){at(0,0);for(const x0 of [0,FAR])for(let x=0;x<N;x++)A.put(g,x%4?"link0":"wall"+(x0?"b":"r")+"1",(x0+x)*Z+H,N*Z+(x%4?0:4))}
    at(0,0);if(!match.solo)crossing(g,time);
    for(const b of bits){const a=1-b.t/b.life;if(b.smoke)A.put(g,"puff"+Math.min(7,Math.floor(b.t/b.life*8)),b.x,b.y,b.z);else{g.globalAlpha=Math.min(1,a*2);g.fillStyle=b.c;g.fillRect(Math.round(b.x),Math.round(b.y),b.z,b.z)}}g.globalAlpha=1;
    A.traces(g,null);
    if(deep&&!match.solo)for(const y of match.yards)if(!y.team)for(const r of y.s.spans)for(const x of [N*Z+14,(N+BANK)*Z-14])light(x,(r+y.oy)*Z-22,150,"#ffc070",.8);
    if(deep&&siegeLux.paint(g,{ox,oy,z,time,...hour(match.me),kind:match.me.style,map:[wide(),tall()],cover:arrive(time),lights}));
    else if(look)glowing(g,time,W,V,ox,oy);
    else{const n=dusk(match.me);if(n){g.setTransform(1,0,0,1,0,0);g.globalAlpha=.42*n;g.fillStyle="#1c2466";g.fillRect(0,0,W,V);g.globalAlpha=1}}
    // Still among the clouds: no marks yet.
    if(fall&&time-fall.from<FALL*.45){A.far(false);return}
    signs(g,time);if(match.pair)flags(g,time);A.far(false);ahead();
    const s=match.me,v=at(0,match.my.oy);
    if(!s.free&&!s.over&&(s.phase==="day"||s.timer>S.nightLength-5)&&cam.x<FAR*Z)gates(g,s,time,...v);
    if(!match.done&&!s.over&&!flagging)ghost(g,s,time);
  }
  // ---- Still scenery -----------------------------------------------------
  // At 最小 the ground, the buildings and the clouds are painted once, on square tiles that stay where they are on the map.
  // A picture of the match is those tiles and whoever moves on top of them. When something changes, only its own spot is painted again,
  // and only a few spots at a time, so that no single picture takes long.
  let stage=null;const TILE=160,KEEP=70,MOST=2;
  // Whoever stands deeper in the clouds than this cannot be seen.
  function hidden(s){const rounds=S.network(s).posts.map(p=>[X(p),Y(p),(lit(s,p)+2)**2]);return f=>!rounds.some(([x,y,r])=>(f.x-x)**2+(f.y-y)**2<r)}
  // What can be seen of a building from the outside, as one number.
  function imprint(s,b,mine){
    const v=b.k==="magazine"?S.holds(b.lv):null,part=(n,most)=>Math.max(0,Math.min(9,Math.ceil(n/most*8)));
    return ((((b.lv*17+Math.ceil(b.hp/b.max*16))*17+Math.ceil((b.raise||0)/(b.span||1)*8))*24+(A.turrets[b.k]!=null?(Math.round((b.aim||0)/Math.PI*8)+16)%16:0))*100
      +(mine?v?part(b.shell,v.shell)*10+part(b.round,v.round):S.kinds[b.k].ammo?part(b.ammo,S.cap(b)):0:0))*8+(b.dry?1:0)+(b.k==="camp"&&b.calls?.length?2:0)+(b.sick>0?4:0)+1;
  }
  // Paints a spot of one tile. All numbers are dots of the picture, counted from the corner of the map. part: see yard().
  function paint(q,x,y,w,h,part=1){
    const L=q.x,T=q.y,z=stage.z,g=q.g;x=Math.max(L,Math.floor(x));y=Math.max(T,Math.floor(y));w=Math.min(L+TILE,Math.ceil(x+w))-x;h=Math.min(T+TILE,Math.ceil(y+h))-y;if(w<=0||h<=0)return;
    g.setTransform(1,0,0,1,0,0);g.save();g.beginPath();g.rect(x-L,y-T,w,h);g.clip();g.globalAlpha=1;
    const at=(u,v)=>{g.setTransform(z,0,0,z,u*Z*z-L,v*Z*z-T);return [x/z-u*Z,y/z-v*Z,w/z,h/z]},[wx,wy,ww,wh]=at(0,0);
    if(wx<0||wy<0||wx+ww>wide()||wy+wh>tall())A.beyond(g,-L,-T,z,TILE,TILE);
    g.imageSmoothingEnabled=z%1!==0;
    if(!match.solo){const v=at(N,0);if(v[0]<BANK*Z&&v[0]+v[2]>0)A.river(g,match.rows,match.yards.filter(y=>!y.team).flatMap(y=>y.s.spans.map(r=>r+y.oy)),v[1],v[1]+v[3],0)}
    for(const o of match.yards){const v=at(o.ox,o.oy);if(v[0]<N*Z&&v[0]+v[2]>0&&v[1]<o.s.g.h*Z&&v[1]+v[3]>0)yard(g,o,0,v,part)}
    if(match.pair){at(0,0);for(const x0 of [0,FAR])for(let n=0;n<N;n++)A.put(g,n%4?"link0":"wall"+(x0?"b":"r")+"1",(x0+n)*Z+H,N*Z+(n%4?0:4))}
    g.restore();
  }
  // The whole scenery hangs on these: pillars and clouds, a fallen headquarters, whether a foreman carries a torch.
  const broad=()=>match.yards.map(o=>[S.network(o.s).posts.map(p=>p+":"+lit(o.s,p)).join(),o.s.hero?.out?o.s.hero.away?2:1:0,o.fell<Infinity,o.s.over,o.s.free].join()).join("|")+A.ready+A.crowned;
  const inView=q=>{const [l,t,r,b]=stage.see;return q.x<r&&q.x+TILE>l&&q.y<b&&q.y+TILE>t};
  // busy: something was painted in this picture, so whatever can wait should.
  let busy=false;
  function scenery(g,ox,oy,z,W,V){
    const stretch=(from,k)=>{g.imageSmoothingEnabled=true;for(const q of from)g.drawImage(q.c,q.x*k+ox,q.y*k+oy,TILE*k+1,TILE*k+1)};busy=true;
    if(stage?.m===match&&stage.z!==z&&goal){
      // While the view glides to another size, the old tiles are stretched.
      const k=z/stage.z;g.fillStyle="#1a1d28";g.fillRect(0,0,W,V);plain(g,ox,oy,z);stretch(stage.tiles.values(),k);return;
    }
    const all=broad(),first=stage?.m!==match,fresh=first||stage.z!==z;
    // Other clouds or pillars: every tile is painted again, one after the other.
    if(!fresh&&stage.all!==all){stage.all=all;for(const q of stage.tiles.values())q.done=false}
    // After a change of size the old tiles stay below the new ones until those cover the view.
    if(fresh)stage={m:match,z,all,tiles:new Map(),spare:[],old:first?null:{z:stage.z,tiles:stage.tiles},signs:new Map(),blocks:new Map(),turn:0};
    const see=stage.see=[-ox,-oy,W-ox,V-oy],from=performance.now(),soon=ms=>performance.now()-from<ms,{tiles,spare}=stage;busy=false;
    const tile=(u,v,done)=>{
      let q=spare.pop();if(!q&&tiles.size>=KEEP){const [k,old]=tiles.entries().next().value;if(!inView(old)){tiles.delete(k);q=old}}
      if(!q){const c=make("canvas");c.width=c.height=TILE;q={c,g:c.getContext("2d",{alpha:false})}}
      q.x=u*TILE;q.y=v*TILE;q.done=done;tiles.set(u*1000+v,q);paint(q,q.x,q.y,TILE,TILE,done?1:3);return q;
    };
    const u0=Math.floor(see[0]/TILE),u1=Math.ceil(see[2]/TILE),v0=Math.floor(see[1]/TILE),v1=Math.ceil(see[3]/TILE),shown=[],finish=q=>{busy=q.done=true;paint(q,q.x,q.y,TILE,TILE)};let holes=0;
    if(fresh)note();
    // New ground comes first, a few tiles in a picture; its buildings follow, and then the tiles just outside the view.
    for(let v=v0;v<v1;v++)for(let u=u0;u<u1;u++){
      const n=u*1000+v;let q=tiles.get(n);if(q){tiles.delete(n);tiles.set(n,q)}else if(first||!busy||soon(6)){q=tile(u,v,first||!!stage.old);busy=true}
      if(q)shown.push(q);else holes++;
    }
    if(!busy)for(const q of shown)if(!q.done){finish(q);if(!soon(5))break}
    if(!busy)for(let v=v0-1;v<=v1&&!busy;v++)for(let u=u0-1;u<=u1&&!busy;u++)if(v<v0||v===v1||u<u0||u===u1){const q=tiles.get(u*1000+v);if(!q){tile(u,v,true);busy=true}else if(!q.done)finish(q)}
    if(holes){g.fillStyle="#1a1d28";g.fillRect(0,0,W,V);plain(g,ox,oy,z);if(stage.old)stretch(stage.old.tiles.values(),z/stage.old.z)}
    else if(stage.old){spare.push(...[...stage.old.tiles.values()].slice(0,KEEP-tiles.size));stage.old=null}
    if(!busy)mend();
    g.imageSmoothingEnabled=false;for(const q of shown)g.drawImage(q.c,q.x+ox,q.y+oy);
  }
  // What the small map shows, enlarged: it stands in for ground that has not been painted yet.
  function plain(g,ox,oy,z){const k=Z/DOT*z;g.imageSmoothingEnabled=true;g.drawImage(dom.m.canvas,ox,oy,dom.m.canvas.width*k,dom.m.canvas.height*k)}
  const headOf=o=>o.s.lv*2+(o.fell<Infinity);
  // Remembers how every building looks that has just been painted.
  function note(){for(const o of match.yards){const v=new Float64Array(o.s.g.cells),mine=o===match.my;for(let i=0;i<v.length;i++)if(o.s.b[i])v[i]=imprint(o.s,o.s.b[i],mine);v.head=headOf(o);stage.signs.set(o,v)}}
  // Looks at a part of the plots in every picture, and paints the spots that have changed. Tiles out of sight only learn that they are old.
  function mend(){
    const {z,signs,blocks,tiles}=stage,PART=5;stage.turn=(stage.turn+1)%PART;let left=MOST;
    const spot=(o,x,y,w,h)=>{let seen=false;const a=(o.ox*Z+x)*z,b=(o.oy*Z+y)*z,r=a+w*z,l=b+h*z;for(let v=Math.floor(b/TILE);v*TILE<l;v++)for(let u=Math.floor(a/TILE);u*TILE<r;u++){const q=tiles.get(u*1000+v);if(!q)continue;if(inView(q)){paint(q,a,b,w*z,h*z);seen=true}else q.done=false}return seen};
    for(const o of match.yards){
      const s=o.s,v=signs.get(o),mine=o===match.my;if(!v||v.length!==s.g.cells){stage.z=0;return}
      if(v.head!==headOf(o)){v.head=headOf(o);spot(o,S.C*Z-110,s.g.cy*Z-190,300,340)}
      for(let i=stage.turn;i<v.length&&left;i+=PART){const b=s.b[i],n=b?imprint(s,b,mine):0;if(n===v[i])continue;v[i]=n;if(spot(o,X(i)*Z-46,Y(i)*Z-100,156,200))left--}
      // A block of ground that has just been laid, or that has other pipes now: its tiles are painted again, one by one.
      const B=A.BLOCK*Z,[l,t,r,b]=stage.see.map(v=>v/z),x=l-o.ox*Z,y=t-o.oy*Z;
      for(let by=Math.max(0,Math.floor(y/B));by*B<Math.min(b-o.oy*Z,s.g.h*Z);by++)for(let bx=Math.max(0,Math.floor(x/B));bx*B<Math.min(r-o.ox*Z,N*Z);bx++){
        const n=o.seat*1e4+by*99+bx,was=blocks.get(n);if(was&&(bx+by*3+stage.turn)%PART)continue;
        const key=slab(o,bx,by)?.key||"";if(key===was)continue;blocks.set(n,key);if(was==null&&key)continue;
        for(const q of tiles.values())if(q.x+TILE>(o.ox*Z+bx*B)*z&&q.x<(o.ox*Z+bx*B+B)*z&&q.y+TILE>(o.oy*Z+by*B)*z&&q.y<(o.oy*Z+by*B+B)*z)q.done=false;
      }
    }
  }
  // Hard light does two jobs in one pass: below the middle it darkens, above it glows. So half is plain daylight.
  function glowing(g,time,W,V,ox,oy){
    const q=look>2?4:6,w=Math.ceil(W/q),h=Math.ceil(V/q),l=dom.shade||=shade.getContext("2d",{alpha:false}),n=dusk(match.me),mix=(a,b)=>Math.round((a+(b-a)*n)/2),z=cam.z;if(shade.width!==w||shade.height!==h){shade.width=w;shade.height=h}
    l.globalCompositeOperation="source-over";l.globalAlpha=1;l.fillStyle=`rgb(${mix(255,126)},${mix(249,130)},${mix(240,192)})`;l.fillRect(0,0,w,h);l.globalCompositeOperation="lighter";
    for(const [x,y,r,c,a] of lights)if((x+r)*z+ox>0&&(x-r)*z+ox<W&&(y+r)*z+oy>0&&(y-r)*z+oy<V)A.shine(l,(x*z+ox)/q,(y*z+oy)/q,r*(1.05+.4*n)*z/q,c,Math.min(1,a*((look>2?.055:.08)+.31*n)));
    const soft=g.imageSmoothingEnabled;g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=true;g.globalCompositeOperation="hard-light";g.drawImage(shade,0,0,w*q,h*q);
    g.globalCompositeOperation="source-over";g.imageSmoothingEnabled=soft;
  }
  // A numbered board at the player's end of every bridge. Gold: chosen for the next sortie.
  function signs(g,time){
    if(match.solo||match.me.over)return;const s=match.me,z=cam.z,[ox,oy]=origin(),k=Math.max(1,Math.round(15*dpr/9)),picked=s.assault.gates;
    g.setTransform(1,0,0,1,0,0);
    s.spans.forEach((r,n)=>{
      const x=Math.round(ox+(N+.55)*Z*z),y=Math.round(oy+(match.my.oy+r+.5)*Z*z-(z>.5?46*z:0)),used=picked.includes(n),w=9*k;if(x<-60||x>dom.view.width+60||y<-60||y>dom.view.height+60)return;
      g.fillStyle=ink;g.fillRect(x-w/2-k,y-w/2-k,w+2*k,w+2*k);g.fillStyle=used&&desk&&Math.floor(time*3)%2?"#fff":used?"#ffc940":"#8b93a8";g.fillRect(x-w/2,y-w/2,w,w);g.fillStyle=used?"#6b2016":"#272c3f";g.fillRect(x-w/2+k,y-w/2+k,w-2*k,w-2*k);
      g.fillStyle=used?"#ffe9a0":"#fff9e6";[...["010110010010111","111001111100111","111001111001111","101101111001001","111100111001111"][n]].forEach((v,i)=>{if(v==="1")g.fillRect(x-w/2+(3+i%3)*k,y-w/2+(2+Math.floor(i/3))*k,k,k)});
    });
  }
  // Loads for a partner, on their way from one headquarters to the other.
  function convoy(g,time){
    for(const f of match.flights){
      const t=clamp((f.t+soft*S.STEP)/M.travel,0,1),a=f.from,b=f.to,x=(S.C+.5)*Z,y0=(a.oy+a.s.g.cy)*Z-60,y1=(b.oy+b.s.g.cy)*Z-60,y=y0+(y1-y0)*t,kind=f.k;
      g.globalCompositeOperation="lighter";streak(g,[[x,y0],[x,y]],M.signals[kind==="ore"||kind==="rice"?kind:"ammo"].ink,8,.25);g.globalCompositeOperation="source-over";
      for(let n=0;n<5;n++)parcel(g,x+Math.sin(time*5+n*1.3)*15,y-Math.sign(y1-y0)*n*26,kind,2.6-n*.25);light(x,y,120,"#ffd873",.9);
    }
  }
  // Signals of the two partners. One that lies off the screen waits at its edge.
  function flags(g,time){
    const now=performance.now(),z=cam.z,[ox,oy]=origin(),W=dom.view.width,V=dom.view.height,u=Math.round(15*dpr);g.setTransform(1,0,0,1,0,0);
    match.flags=match.flags.filter(f=>now<f.until&&match.yards.some(y=>y.seat===f.seat));
    g.save();g.font=u+"px "+(dom.face||=getComputedStyle(dom.root).fontFamily);g.textAlign="center";g.textBaseline="middle";
    for(const f of match.flags){
      const v=M.signals[f.k],X0=ox+f.x*Z*z,Y0=oy+f.y*Z*z,text=(f.mine?"":f.name+"　")+v.name,w=g.measureText(text).width+u*1.4,h=u*1.9,x=clamp(X0,w/2+6*dpr,W-w/2-6*dpr),y=clamp(Y0,130*dpr,V-((dom.low||0)+20)*dpr),away=Math.abs(x-X0)>w/2||Math.abs(y-Y0)>2,rise=away?0:Math.abs(Math.sin(time*4))*6*dpr+26*dpr;
      g.globalAlpha=Math.min(1,(f.until-now)/600);
      if(!away&&v.spot){const r=(.5+(time*1.2%1)*.9)*Z*z;g.strokeStyle=ink;g.lineWidth=6*dpr;g.beginPath();g.ellipse(X0,Y0,r,r*.75,0,0,7);g.stroke();g.strokeStyle=v.ink;g.lineWidth=3*dpr;g.stroke()}
      const top=Math.round(y-rise-h);g.fillStyle=ink;g.fillRect(Math.round(x-w/2)-2*dpr,top-2*dpr,w+4*dpr,h+4*dpr);g.fillStyle=v.ink;g.fillRect(Math.round(x-w/2),top,w,h);
      if(!away){g.fillStyle=v.ink;g.beginPath();g.moveTo(x-7*dpr,top+h);g.lineTo(x+7*dpr,top+h);g.lineTo(x,top+h+10*dpr);g.fill()}
      g.fillStyle="#1a1420";g.fillText(text,x,top+h/2+1);
    }
    // Stamps stand over the headquarters of whoever sent them.
    for(const [seat,v] of match.stamps){
      if(now>=v.until){match.stamps.delete(seat);continue}
      const y=match.yards.find(o=>o.seat===seat),d=M.stamps[v.k],age=(now-v.from)/1000,unit=Math.max(1,Math.round(2.4*dpr)),s=24*unit,pop=age<.12?.6+age*3.4:1,X=ox+(y.ox+S.C+.5)*Z*z,Y=oy+(y.oy+y.s.g.cy-.9)*Z*z;if(X<-s||X>W+s||Y<-s||Y>V+s*2)continue;
      const w=(s+16*dpr)*pop,h=(s+u*1.5+14*dpr)*pop,left=Math.round(X-w/2),top=Math.round(Math.max(Y-h-10*dpr,Y>0?96*dpr:-1e4));g.globalAlpha=Math.min(1,(v.until-now)/500);
      g.fillStyle=ink;g.fillRect(left-3*dpr,top-3*dpr,w+6*dpr,h+6*dpr);g.fillStyle=d.ink;g.fillRect(left,top,w,h);g.fillStyle="#fff9e6";g.fillRect(left+3*dpr,top+3*dpr,w-6*dpr,h-6*dpr);
      g.fillStyle=d.ink;g.beginPath();g.moveTo(X-9*dpr,top+h);g.lineTo(X+9*dpr,top+h);g.lineTo(X,top+h+12*dpr);g.fill();
      g.imageSmoothingEnabled=false;g.drawImage(siegeStamp.icon(v.k),Math.round(X-s*pop/2),Math.round(top+6*dpr*pop),s*pop,s*pop);
      if(pop===1){g.fillStyle="#1a1420";g.fillText(d.name,X,top+s+u*.75+7*dpr,w-6*dpr)}
    }
    g.restore();
    // Where the stick would put it.
    if(flagging&&match.aim&&padOn()){const [a,b]=match.aim;g.setTransform(z,0,0,z,ox,oy);ring(g,a*Z,b*Z,44,"#fff",12);ring(g,a*Z,b*Z,20,flagWord().ink,8)}
  }
  // A soldier of a band wears a ring in the colour of its side.
  // The board on a furnace: its number and the sign of its part.
  const badges={};
  function badgeOf(b){return badges[b.role+b.no]||=(()=>{const c=make("canvas"),g=c.getContext("2d");c.width=42;c.height=24;g.fillStyle=ink;g.fillRect(0,0,42,24);g.fillStyle=inks[b.role];g.fillRect(2,2,38,20);g.fillStyle="#20202e";g.fillRect(16,4,22,16);g.fillStyle="#1a1420";[...["010110010010111","111001111100111","111001111001111","101101111001001","111100111001111","111100111101111","111001001010010","111101111101111","111101111001111"][b.no-1]].forEach((v,i)=>{if(v==="1")g.fillRect(5+i%3*3,5+Math.floor(i/3)*3,3,3)});g.drawImage(emblem(b.role,2),17,2);return c})()}
  const ringed=(g,x,y,c)=>{g.strokeStyle=ink;g.lineWidth=5;g.beginPath();g.ellipse(x*Z+H,y*Z+H+16,17,7,0,0,7);g.stroke();g.strokeStyle=c;g.lineWidth=2.5;g.stroke()};
  // Those on the bridges, in the coordinates of the whole map.
  function crossing(g,time){
    for(const y of match.yards)for(const o of y.s.ferry){const k=Math.min(1,(o.t+(o.span>1?soft*S.STEP:0))/o.span),x=y.team?N+BANK*k:N+BANK*(1-k);A.foe(g,{...o,x:x-.5,y:y.oy+o.row+o.lane*.7,step:time*S.troops[o.type].speed+o.lane*9,hp:1,max:1,sent:true,id:o.lane*99|0},1-y.team,time,x-.5,y.oy+o.row+o.lane*.7,cam.z<.55)}
    // A foreman between the two banks belongs to neither picture.
    for(const y of match.yards){const h=y.s.hero;if(!h?.out||y.s.over)continue;const land=landOf(y),x=land.s.flip?-h.x:h.x-N+1;if(x<-.2)continue;g.save();g.translate(land.ox*Z,land.oy*Z);F.body(g,y.s,time,soft,(X,V,r,c,a)=>light(X+land.ox*Z,V+land.oy*Z,r,c,a),y.team,y===match.my);g.restore()}
  }
  // The soil with its pipes, rails and wall links, in blocks. A block is painted again only when what lies on it changes.
  function works(o){
    const s=o.s;if(o.works?.rev===s.rev&&o.works.list===s.b)return o.works;
    const net=S.network(s),key=s.b.reduce((v,b)=>b?v+b.i+b.k+net.hook[b.i]+",":v,"")+s.dug.length;
    if(o.works?.key===key){o.works.rev=s.rev;o.works.list=s.b;return o.works}
    const lines=[],rails=[],links=[],wall=i=>s.b[i]?.k==="wall";
    for(const b of s.b)if(b){
      if(!S.flat(b.k)&&b.k!=="relay"&&net.hook[b.i]>=0)lines.push(pipe(b.i,net.hook[b.i]));
      if(S.kinds[b.k].on){const v=S.vein(s,b.k,b.i);if(v>=0){const x=X(b.i)*Z+H,y=Y(b.i)*Z+H,u=X(v)*Z+H,w=Y(v)*Z+H;if(x===u||y===w)rails.push([x,y,x*.42+u*.58,y*.42+w*.58]);else rails.push([x,y,u,y],[u,y,u,y*.42+w*.58])}}
      if(b.k==="wall")for(const [dx,dy,n] of [[1,0,0],[0,1,1],[1,1,2],[-1,1,3]]){const x=X(b.i)+dx,y=Y(b.i)+dy;if(s.g.inside(x,y)&&wall(S.at(x,y))&&!(dx&&dy&&(wall(S.at(x,Y(b.i)))||wall(S.at(X(b.i),y)))))links.push(["link"+n,X(b.i)*Z+H+dx*H,Y(b.i)*Z+H+dy*H+4])}
    }
    return o.works={rev:s.rev,list:s.b,key,lines,rails,links};
  }
  // One block of the ground at a level of detail: all the dots, a half or a quarter. Far views need many blocks, so they get small ones.
  let spare=0;
  const detail=()=>{const z=cam.z;return Math.min(A.dense,z>1?2:z>.55?1:z>.27?.5:.25)},most={2:36,1:40,.5:90,.25:220};
  function slab(o,bx,by){
    const q=detail(),s=o.s,L=A.BLOCK*Z,w=works(o),all=o.slabs||={2:new Map(),1:new Map(),.5:new Map(),.25:new Map()},slabs=all[q],n=by*99+bx,x0=bx*L,y0=by*L;
    let c=slabs.get(n);if(c?.works===w.key)return c;
    // New soil takes a while to lay: only so much of it in one picture, and the rest a moment later.
    let soil=A.soilAt(s,bx,by,q,false);if(!soil){if(spare<=0)return c||null;const t=performance.now();soil=A.soilAt(s,bx,by,q,true,t+spare);spare-=performance.now()-t;if(!soil)return c||null}
    const near=(x,y,u,v)=>Math.max(x,u)>x0-60&&Math.min(x,u)<x0+L+60&&Math.max(y,v)>y0-60&&Math.min(y,v)<y0+L+60;
    const lines=w.lines.filter(p=>p.list.some(([x,y],k)=>k&&near(x,y,...p.list[k-1]))),rails=w.rails.filter(r=>near(...r)),links=w.links.filter(l=>near(l[1],l[2],l[1],l[2])),key=JSON.stringify([lines.map(p=>p.list),rails,links,s.dug.length]);
    if(c?.key===key){c.works=w.key;return c}
    if(!c){if(slabs.size>=most[q]){const old=slabs.keys().next().value;c=slabs.get(old);slabs.delete(old)}else{c=make("canvas");c.width=c.height=L*q}}else slabs.delete(n);slabs.set(n,c);
    c.works=w.key;c.key=key;c.shape=soil.shape;const g=c.getContext("2d",{alpha:false});g.setTransform(1,0,0,1,0,0);g.drawImage(soil,0,0);if(o.team){g.globalAlpha=.1;g.fillStyle="#4030c0";g.fillRect(0,0,L,L);g.globalAlpha=1}
    g.scale(q,q);g.translate(-x0,-y0);
    for(const [t,col,dy] of [[22,"#06050e60",4],[20,"#0d0e17",0],[16,"#2c3458",0],[12,"#46558a",-1],[5,"#8098c8",-3],[3,"#1c2240",4]])for(const p of lines)duct(g,p,t,col,dy);
    for(const p of lines)collars(g,p);for(const r of rails)A.track(g,...r);for(const l of links)A.put(g,...l);
    // Pipes and rails lie on top of a pond, so the shape of the ground has to know them.
    if(c.shape&&lines.length+rails.length){
      const own=make("canvas"),d=own.getContext("2d",{alpha:false}),k=c.shape.width/L;own.width=own.height=c.shape.width;d.drawImage(c.shape,0,0);d.scale(k,k);d.translate(-x0,-y0);d.strokeStyle="rgb(128,128,7)";d.lineJoin="round";
      for(const [w,list] of [[22,lines.map(p=>p.list)],[30,rails.map(([a,b,u,v])=>[[a,b],[u,v]])]]){d.lineWidth=w;for(const l of list){d.beginPath();for(const q of l)d.lineTo(...q);d.stroke()}}c.shape=own;
    }
    return c;
  }
  // Between pictures, the soil nobody has looked at yet is laid ahead of time, so that moving and shrinking the view never waits.
  function ahead(){
    if(!match||bare&&(busy||turned)||!look&&A.warm())return;spare=Math.min(4,spare);if(spare<=0)return;const n=A.BLOCK,q=bare?detail():.25;
    for(const y of match.yards)for(let by=0;by*n<y.s.g.h;by++)for(let bx=0;bx*n<N;bx++)if(!A.soilAt(y.s,bx,by,q,false)){const t=performance.now();A.soilAt(y.s,bx,by,q,true,t+spare);spare-=performance.now()-t;if(spare<=0)return}
  }
  // At 低 only the parts of the cloud that hide something are drawn, row by row. thick: squares of two plots.
  function veil(g,mist,thick,vx,vy,vw,vh){
    const q=Z*2,W=thick.wide;for(let y=Math.max(0,Math.floor(vy/q));y*W<thick.length&&y*q<vy+vh;y++)for(let x=Math.max(0,Math.floor(vx/q)),to=Math.min(W,Math.ceil((vx+vw)/q));x<to;x++){
      if(!thick[y*W+x])continue;const from=x;while(x+1<to&&thick[y*W+x+1])x++;const w=Math.min(mist.width-from*8,(x+1-from)*8),h=Math.min(8,mist.height-y*8);g.drawImage(mist,from*8,y*8,w,h,from*q,y*q,w*16,h*16);
    }
  }
  // The buildings whose corner lies between these lines, row by row.
  function within(s,x0,y0,x1,y1){
    const list=[],l=Math.max(0,Math.floor(x0/Z)+1),r=Math.min(N-1,Math.ceil(x1/Z)-1),low=Math.min(s.g.h-1,Math.ceil(y1/Z)-1);
    for(let y=Math.max(0,Math.floor(y0/Z)+1);y<=low;y++)for(let x=l;x<=r;x++){const b=s.b[y*N+x];if(b)list.push(b)}return list;
  }
  const ores=new WeakMap(),oresOf=s=>{let v=ores.get(s.map);if(!v){v=[];s.map.forEach((k,i)=>{if(k===S.ORE)v.push(i)});ores.set(s.map,v)}return v};
  // One yard, in its own coordinates. view: the part of it on the screen.
  // part: 0 everything, 1 only what stands still, 2 only what moves, 3 only the ground and the clouds (all three for 最小).
  function yard(g,o,time,[vx,vy,vw,vh],part=0){
    const s=o.s,team=o.team,WD=N*Z,HT=s.g.h*Z,x0=vx-(part?100:90),y0=vy-90,x1=vx+vw+60,y1=vy+vh+110,tiny=cam.z<.55||!look,close=cam.z>.4,sight=(x,y)=>x>x0&&x<x1&&y>y0&&y<y1,mine=o===match.my,still=part!==2,moving=!(part&1),dt=moving?Math.min(.1,Math.max(0,time-(o.drawn||time))):0;if(moving)o.drawn=time;
    const glow=(x,y,r,c,a)=>light(x+o.ox*Z,y+o.oy*Z,r,c,a),often=n=>Math.random()<n*dt&&(match.speed>0);
    g.save();g.beginPath();g.rect(0,0,WD,HT);g.clip();A.within(g,WD,HT);
    const L=A.BLOCK*Z,sharp=g.imageSmoothingEnabled;if(A.dense<1)g.imageSmoothingEnabled=true;if(still)for(let by=Math.max(0,Math.floor(vy/L));by*L<Math.min(vy+vh,HT);by++)for(let bx=Math.max(0,Math.floor(vx/L));bx*L<Math.min(vx+vw,WD);bx++){const c=slab(o,bx,by);if(c){g.drawImage(c,bx*L,by*L,L,L);A.ground(g,c,bx*L,by*L,L,L)}else{if(part&&stage)stage.blocks.set(o.seat*1e4+by*99+bx,"");const dim=A.soilAt(s,bx,by,.25,false);if(dim){g.drawImage(dim,bx*L,by*L,L,L);A.ground(g,dim,bx*L,by*L,L,L);continue}g.fillStyle=["#3c5038","#a0b2c4","#5a4742"][s.style];g.fillRect(bx*L,by*L,L,L)}}g.imageSmoothingEnabled=sharp;
    const net=S.network(s),kind=mine&&S.kinds[tool],coreAt=s.g.core,cells=s.g.cells;
    // Scorched earth fades slowly.
    if(bare)o.marks=null;const marks=bare?[]:o.marks||=[];for(const m of marks){m.t+=dt;g.globalAlpha=.2*Math.max(0,1-m.t/14);g.fillStyle="#0a0810";g.beginPath();g.ellipse(m.x,m.y,m.r,m.r*.7,0,0,7);g.fill()}g.globalAlpha=1;while(marks.length&&(marks[0].t>14||marks.length>40))marks.shift();
    // Deposits glimmer.
    if(!bare)for(const i of oresOf(s))if(sight(X(i)*Z,Y(i)*Z)){const x=X(i)*Z+H,y=Y(i)*Z+H;glow(x,y-20,92,"#d050f0",.75+.15*Math.sin(time*2+i));if(often(1.3))throwBit(x+o.ox*Z+Math.random()*60-30,y+o.oy*Z-10-Math.random()*44,0,-14,.8,"#ffd8ff",3)}
    // While something is being placed, plots out of reach go dark and the right spots light up.
    if(kind&&moving){
      const p=plots(s,tool),grid=Math.max(2,1/cam.z);
      g.globalAlpha=.62;g.fillStyle="#08070f";g.fill(p.far);g.globalAlpha=.34;g.fill(p.idle);
      g.globalAlpha=.24;g.fillStyle="#ff4d3d";g.fill(p.no);g.globalAlpha=.75;g.strokeStyle="#ff6657";g.lineWidth=grid*1.5;g.stroke(p.cross);
      g.globalAlpha=kind.on?.34:.2;g.fillStyle="#5dff94";g.fill(p.ok);g.globalAlpha=.7;g.strokeStyle="#8dffb0";g.lineWidth=grid;g.stroke(p.ok);g.globalAlpha=1;
      zone(g,s,served(s),"#6cdcff",0);
      if(kind.on){const c=Math.floor(time*3)%2?"#fff6bd":"#eda236";for(const i of p.lumps)if(sight(X(i)*Z,Y(i)*Z))frame(g,X(i)*Z,Y(i)*Z,S.crew(s,i)>=4?"#8f8990":c,.25)}
    }
    const near=part>2?[]:within(s,x0,y0,x1,y1),boss=s.hero?.out&&!s.hero.away&&!s.over?s.hero:null,guests=match.yards.filter(y=>y!==o&&y.s.hero?.out&&y.s.hero.away&&y.s.hero.there===o.seat),torch=boss||guests.find(y=>y===match.my)?.s.hero;
    const pace=S.haste(s)*S.STEP*soft,on=(c,a,b)=>Math.min(1,c.t+pace/Math.max(1,S.gap(a,b)));
    if(close&&!bare)for(const c of s.crates){
      const a=c.path[c.n],b=c.path[Math.min(c.n+1,c.path.length-1)],post=i=>net.link.has(i);if(post(a)&&post(b))continue;
      const [x,y]=post(a)?along(pipe(b,a),1-on(c,a,b)):along(pipe(a,b),on(c,a,b));if(sight(x,y))parcel(g,x,y,c.kind);
    }
    if(!bare)for(const b of near)if(S.kinds[b.k].on&&!b.raise&&b.work>0){const v=S.vein(s,b.k,b.i);if(v>=0){const t=clamp(1-b.work/.5,0,1),[x,y]=load(v,b.i,t);parcel(g,x,y,{mine:"ore",quarry:"stone",coal:"coal",paddy:"rice"}[b.k],1.5)}}
    // Buildings and walkers stand in one row order, so nobody walks on a roof.
    const row=[];
    if(still&&part<3)for(const b of near)row.push([Y(b.i)*Z+H+(b.k==="spikes"?-30:4),()=>{
      const x=X(b.i)*Z+H,y=Y(b.i)*Z+H+4;A.building(g,s,part?{...b,fire:0,flash:0,guard:0,cd:0}:b,team,time);if(b.raise){if(often(10))throwBit(x+o.ox*Z+Math.random()*50-25,y+o.oy*Z-Math.random()*40,Math.random()*60-30,-50,.5,"#ffd873",3,200);return}
      const l=lamps[b.k];if(l)glow(x+l[1],y+l[2],l[3]*(1+.04*(b.lv-1)),l[0],(b.k==="shells"||b.k==="rounds"?b.work>0||s.mirror?.75+.25*Math.random():.3:b.k==="camp"?b.calls?.length||s.mirror?.95:.5:.8));
      if(b.fire>0)glow(x+Math.cos(b.aim)*46,y-20+Math.sin(b.aim)*46,110,"#ffb050",1);
      const c=chimneys[b.k];if(c&&(b.work>0||s.mirror)&&often(2.4)){puff(x+c[0]+o.ox*Z,y+c[1]+o.oy*Z,.5+.05*b.lv);if(b.k==="power")puff(x+13+o.ox*Z,y+c[1]+o.oy*Z,.5+.05*b.lv)}
      if(b.k==="mine"&&b.work>0&&often(26))throwBit(x+o.ox*Z,y+o.oy*Z-6,Math.random()*140-70,-60-Math.random()*70,.45,Math.random()<.5?"#ffb8f6":"#ffd873",3,360);
      if(b.k==="quarry"&&b.work>0&&often(30))throwBit(x+o.ox*Z+4,y+o.oy*Z-14,-50-Math.random()*90,-50-Math.random()*60,.4,"#ffe678",3,400);
      if(b.k==="camp"&&(b.calls?.length||s.mirror)&&often(12)){const a=Math.random()*6.28;throwBit(x+o.ox*Z+Math.cos(a)*24,y+o.oy*Z-16+Math.sin(a)*12,0,-40,.9,Math.random()<.5?"#cc84ff":"#ff70f0",3)}
      if(b.k==="tesla"&&!part&&(b.cd>.8||Math.random()<.04)){const a=Math.random()*6.28;g.globalCompositeOperation="lighter";streak(g,zigzag(x,y-50,x+Math.cos(a)*24,y-50+Math.sin(a)*18,12),"#94dffa",2,.9);g.globalCompositeOperation="source-over"}
      if(b.hp<b.max*.98){g.fillStyle=ink;g.fillRect(x-22,y-52,44,7);g.fillStyle=b.hp<b.max*.35?"#ff6657":"#8dffb0";g.fillRect(x-21,y-51,Math.ceil(42*b.hp/b.max),5);if(b.hp<b.max*.45&&often(3))puff(x+o.ox*Z,y+o.oy*Z-20,.6)}
      if(mine&&!s.over)holding(s,b).forEach(([,now,most],n)=>gauge(g,x+(n?-30:30),y+15,now/most,b.k==="magazine"?n?"#ffe27a":"#ff9c3c":loadInk[plenty(now/most)],part));
      // Out of shells or current, a furnace with nothing to do, or cut off: a blinking lamp.
      if(mine&&(part||Math.floor(time*3)%2)&&(S.kinds[b.k].ammo&&b.ammo<=0||b.dry||b.k==="camp"&&!b.calls.length&&!b.queue.length&&!s.stock.length&&!s.men.length||!S.flat(b.k)&&net.hook[b.i]<0)){g.fillStyle=ink;g.fillRect(x-10,y-66,20,22);g.fillStyle="#ff4d3d";g.fillRect(x-8,y-64,16,18);g.fillStyle="#fff";g.fillRect(x-2,y-61,4,8);g.fillRect(x-2,y-51,4,3)}
    }]);
    // At 最小 the clouds are part of the scenery, so whoever is under them is left out here.
    const under=part===2&&!s.free&&!torch?hidden(s):null;
    if(moving)for(const f of s.foes)if(f.guest==null&&sight(f.x*Z,f.y*Z)&&!under?.(f))row.push([f.y*Z+H,()=>{if(f.army!=null)ringed(g,between(f,"x"),between(f,"y"),f.army===match.my.seat?"#8dffb0":team?"#8fd0ff":"#ff6657");A.foe(g,f,1-team,time,between(f,"x"),between(f,"y"),tiny);if(f.lv>=4)glow(f.x*Z+H,f.y*Z+H-16,60,f.lv>=7?"#ff7a2a":"#b060ff",.6)}]);
    if(moving)for(const f of s.out)if(sight(f.x*Z,f.y*Z))row.push([f.y*Z+H,()=>{f.hp=f.max=1;f.sent=true;A.foe(g,f,team,time,between(f,"x"),between(f,"y"),tiny);if(f.lv>=4)glow(f.x*Z+H,f.y*Z+H-16,60,f.lv>=7?"#ff7a2a":"#b060ff",.6)}]);
    if(moving)for(const m of s.men)if(!m.away&&sight(m.x*Z,m.y*Z))row.push([m.y*Z+H,()=>{m.ring=inks[m.role];A.man(g,m,team,time,between(m,"x"),between(m,"y"),tiny)}]);
    if(still&&S.C*Z+170>vx&&S.C*Z-90<vx+vw&&s.g.cy*Z+150>vy&&s.g.cy*Z-140<vy+vh)row.push([s.g.cy*Z+H+84,()=>{
      const x=S.C*Z+H,y=s.g.cy*Z+H;if(o.fell<Infinity){g.globalAlpha=.75;A.core(g,s,team,time);g.globalAlpha=.55;g.fillStyle="#0a0810";g.fillRect(x-92,y-150,184,240);g.globalAlpha=1;if(often(9))puff(x+o.ox*Z+Math.random()*150-75,y+o.oy*Z-Math.random()*90,1.5);glow(x,y,190,"#ff5a20",.5+.3*Math.random());return}
      A.core(g,s,team,time);if(look>2&&A.rich)glow(x,y+64,110,team?"#8fd0ff":"#ffc080",.6);else glow(x,y+20,250,team?"#8fd0ff":"#ffc080",.95);glow(x,y-112,90,team?"#60c8ff":"#ff5040",.8+.2*Math.sin(time*2));for(const q of [-68,68])glow(x+q,y+20,80,"#ffc050",.6);
      if(often(3))puff(x+(Math.random()<.5?-40:40)+o.ox*Z,y-112+o.oy*Z,.8);if(s.hp<s.max*.4&&often(6))puff(x+o.ox*Z+Math.random()*100-50,y+o.oy*Z-40,1.2);
    }]);
    row.sort((a,b)=>a[0]-b[0]);for(const [,fn] of row)fn();
    // Which part every furnace has, over whatever stands in front of it.
    if(mine&&!s.over&&still&&part<3)for(const b of near)if(b.k==="camp"&&b.role)g.drawImage(badgeOf(b),X(b.i)*Z+H-21,Y(b.i)*Z+H-84);
    // Flags where guards were sent.
    if(mine&&!s.over&&(chosen>=0||desk||flagging==="post"))for(const b of s.b){const own=S.ownOf(b,"guard");if(own?.post!=="spot"||own.spot<0)continue;const x=X(own.spot)*Z+H,y=Y(own.spot)*Z+H;ring(g,x,y+8,20,b.i===chosen?"#fff":inks.guard,5);g.fillStyle=ink;g.fillRect(x-4,y-44,8,54);g.fillStyle="#e8d8b0";g.fillRect(x-2,y-42,4,50);g.drawImage(badgeOf(b),x+2,y-46)}
    // Whom a furnace is calling, each over a gauge that fills up.
    if(mine&&!s.over&&!tiny)for(const b of near)if(b.k==="camp"&&b.calls?.length){
      const some=b.calls.slice(0,3),w=34,x=Math.round(X(b.i)*Z+H-some.length*w/2),y=Y(b.i)*Z+H-126;
      some.forEach((c,n)=>{const u=x+n*w,pic=A.icon(c.u,team);g.fillStyle=ink;g.fillRect(u,y,w-1,40);g.fillStyle="#4a2568";g.fillRect(u+2,y+2,w-5,27);g.imageSmoothingEnabled=true;const k=Math.min(27/pic.width,27/pic.height)||0;g.drawImage(pic,u+(w-1)/2-pic.width*k/2,y+2+(27-pic.height*k)/2,pic.width*k,pic.height*k);g.imageSmoothingEnabled=false;
        g.fillStyle="#2a1838";g.fillRect(u+2,y+31,w-5,7);g.fillStyle="#ff8cf6";g.fillRect(u+2,y+31,Math.round((w-5)*Math.min(1,1-c.left/c.span)),7)});
    }
    if(moving)omens(g,s,time);
    // The foreman walks the ropeways over the roofs, so nothing ever hides them or the ground about to be struck.
    if(boss&&moving){if(mine)F.ground(g,s,time);F.body(g,s,time,soft,glow,team,mine)}
    if(moving)for(const y of guests)F.body(g,y.s,time,soft,glow,y.team,y===match.my);
    if(still)for(const [a,p] of net.link)if(p>=0)beam(g,a,p,time);
    if(moving){
    if(close&&!bare)for(const c of s.crates){const a=c.path[c.n],b=c.path[Math.min(c.n+1,c.path.length-1)];if(!net.link.has(a)||!net.link.has(b))continue;const top=i=>i===coreAt?122:50,q=on(c,a,b),x=(X(a)+(X(b)-X(a))*q)*Z+H,y=(Y(a)+(Y(b)-Y(a))*q)*Z+H-top(a)+(top(a)-top(b))*q;if(sight(x,y))parcel(g,x,y,c.kind)}
    if(ranges===2&&mine)for(const b of near){const v=mood(s,b,time);if(v<0)continue;const c=["#5dff94","#ffdb5c","#ff4d3d"][v];g.globalAlpha=v===2?.34+.14*Math.sin(time*6):.26;g.fillStyle=c;g.fillRect(X(b.i)*Z,Y(b.i)*Z,Z,Z);g.globalAlpha=1;frame(g,X(b.i)*Z,Y(b.i)*Z,c)}
    if(ranges===1&&mine){zone(g,s,served(s),"#6cdcff",0);for(const [k,c] of [["cannon","#ffa32e"],["gun","#ffdb5c"],["tesla","#86d8fb"],["laser","#ff7a54"],["lamp","#fff6bd"],["shield","#8cf3d0"],["magazine","#d9a14a"]]){const list=s.b.filter(b=>b?.k===k&&!b.raise).map(b=>[b.i,S.reach(s,b)]);if(list.length)zone(g,s,list,c,.07)}}
    for(const b of near)if(b.k==="shield"&&!b.raise&&(s.power>0||s.mirror)){
      const x=X(b.i)*Z+H,y=Y(b.i)*Z+H,r=S.reach(s,b)*Z;if(b.work>0)zone(g,s,[[b.i,r/Z]],"#8cf3d0",.2);else{g.globalAlpha=.4;A.shine(g,x,y,r*.6,"#3ccbb0",.18)}}
    for(const q of s.shells){
      if(q.t<0)continue;const k=Math.min(1,(q.t+soft*S.STEP)/q.time),x=(q.x+(q.tx-q.x)*k)*Z+H,y=(q.y+(q.ty-q.y)*k)*Z+H-20*(1-k)-Math.sin(k*Math.PI)*(q.raid?0:56);
      ring(g,q.tx*Z+H,q.ty*Z+H,q.r*Z,q.rice?"#fff4d8":"#ff8b5a",14);g.fillStyle="#06050e60";g.beginPath();g.ellipse((q.x+(q.tx-q.x)*k)*Z+H,(q.y+(q.ty-q.y)*k)*Z+H,8,5,0,0,7);g.fill();
      if(q.rice){
        // A riceball the size of a cart, turning as it flies.
        const r=9+q.r*5;g.save();g.translate(x,y);g.rotate(k*5);g.lineJoin="round";for(const [c,w] of [[ink,9],["#f7f4ec",5]]){g.fillStyle=g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(0,-r*.8);g.lineTo(r*.8,r*.55);g.lineTo(-r*.8,r*.55);g.closePath();g.fill();g.stroke()}g.fillStyle="#1c2030";g.fillRect(-r*.34,r*.1,r*.68,r*.66);g.restore();glow(x,y,60,"#fff0c8",.6);if(often(30))throwBit(x+o.ox*Z,y+o.oy*Z,Math.random()*40-20,0,.4,"#fffdf4",4,120);continue}
      A.shine(g,x,y,26,"#ff8b3a",.8);g.fillStyle=ink;g.beginPath();g.arc(x,y,8,0,7);g.fill();g.fillStyle="#ffd873";g.beginPath();g.arc(x-1,y-1,5.5,0,7);g.fill();g.fillStyle="#fffbd0";g.fillRect(x-4,y-5,4,4);glow(x,y,70,"#ff9a40",.8);if(often(40))throwBit(x+o.ox*Z,y+o.oy*Z,0,-10,.35,"#ffa84c",4);
    }
    for(const e of s.fx)if(e.t>=0)effect(g,e,o,glow);
    if(o.fell<Infinity||s.mirror){for(const e of s.fx)if(o.kind==="net"||o.fell<Infinity)e.t+=dt;s.fx=s.fx.filter(e=>e.t<(e.life||.75))}
    }
    if(!s.free&&(!part||torch?part!==1&&part!==3:still)&&(still&&part||hazy(s,vx,vy,vw,vh))){const soft=g.imageSmoothingEnabled;g.imageSmoothingEnabled=true;const all=clouds(s),mist=torch?lantern(all,torch,HT):all;if(look){if(!A.cloud(g,mist,0,0,WD,HT))g.drawImage(mist,0,0,WD,HT);A.flatten(g,all,0,0,WD,HT)}else veil(g,mist,all.thick,vx,vy,vw,vh);g.imageSmoothingEnabled=soft}
    A.without(g);g.restore();
  }
  // Ground a boss is about to strike: it fills up until the blow falls.
  const tints={red:"#ff4d3d",orange:"#ff9a30",gold:"#ffd24a",green:"#8ef060",blue:"#5cb8ff",violet:"#d070ff"};
  function omens(g,s,time){
    for(const q of s.omens||[]){
      const x=q.x*Z+H,y=q.y*Z+H,r=q.r*Z,c=tints[q.tint]||tints.red,k=1-clamp(q.t/q.T,0,1);
      g.fillStyle=c;g.globalAlpha=.2;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.globalAlpha=.36;g.beginPath();g.arc(x,y,r*k,0,7);g.fill();g.globalAlpha=1;
      for(const [col,w] of [[ink,8],[k>.75&&Math.floor(time*16)%2?"#fff":c,4]]){g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.arc(x,y,r,0,7);g.stroke()}
    }
  }
  const cargo={ore:["#8226a4","#ec7cf0","#fff2ff"],rice:["#9c8068","#f7ebc8","#fffdec"],shell:["#8a1a2a","#ff8a62","#ffd0ac"],round:["#7f3a22","#f5bb7e","#ffe8b8"],stone:["#686272","#e0dccc","#ffffff"],coal:["#0e1018","#45506a","#c6d8e8"]};
  // A load on its way from the deposit: first along the column, then along the row, as the rails lie.
  function load(v,i,t){const dx=X(i)-X(v),dy=Y(i)-Y(v),d=(Math.abs(dx)+Math.abs(dy))*t,a=Math.min(d,Math.abs(dy)),b=d-a;return [(X(v)+Math.sign(dx)*b)*Z+H,(Y(v)+Math.sign(dy)*a)*Z+H]}
  const loads=new Map();
  function parcel(g,x,y,kind,k=1){const r=Math.round(6*k),key=kind+r;let c=loads.get(key);if(!c){c=make("canvas");c.width=c.height=r*2+2;pack(c.getContext("2d"),r+1,r+1,kind,r);loads.set(key,c)}g.drawImage(c,Math.round(x)-r-1,Math.round(y)-r-1)}
  function pack(g,p,q,kind,r){const [a,b,c]=cargo[kind];g.fillStyle=ink;g.fillRect(p-r-1,q-r-1,r*2+2,r*2+2);g.fillStyle=a;g.fillRect(p-r,q-r,r*2,r*2);g.fillStyle=b;g.fillRect(p-r,q-r,r*2-2,r*2-3);g.fillStyle=c;g.fillRect(p-r+1,q-r+1,r,2)}
  function effect(g,e,o,glow){
    if(F.effect(g,e,o,glow))return;
    const x=e.x*Z+H,y=e.y*Z+H,u=e.X*Z+H,v=e.Y*Z+H-8,add=fn=>{g.globalCompositeOperation="lighter";fn();g.globalCompositeOperation="source-over"},fly=(n,cs,q,z=4,f=300)=>{if(e.lit)return;e.lit=true;for(let i=0;i<n;i++){const a=Math.random()*6.283,w=q*(.4+Math.random());throwBit(x+o.ox*Z,y+o.oy*Z-10,Math.cos(a)*w,Math.sin(a)*w*.7-q*.5,.35+Math.random()*.4,cs[i%cs.length],z,f)}};
    if(e.k==="clash"){if(bare)return;const a=1-e.t/.22;g.globalAlpha=a;g.fillStyle="#fff6c8";g.fillRect(x-9*a,y-21,18*a,3);g.fillRect(x-1.5,y-20-9*a,3,18*a);g.globalAlpha=1;if(look&&!e.lit)fly(3,["#ffe08a","#ffffff"],110,3);return}
    if(e.k==="trace"){add(()=>{streak(g,[[x,y-20],[u,v]],"#ffb050",4,.35);streak(g,[[x+(u-x)*.35,y-20+(v-y+20)*.35],[u,v]],"#fff4c0",2,.95)});A.shine(g,u,v,16,"#ffd873",.9)}
    else if(e.k==="bolt"){add(()=>{const p=zigzag(x,y-(e.x%1?8:50),u,v,18);streak(g,p,"#2b66f4",10,.35);streak(g,p,"#86d8fb",4,.8);streak(g,p,"#ffffff",1.6,1)});glow(u,v,90,"#60b8ff",1)}
    else if(e.k==="snipe"){const a=1-e.t/.28,p=[[x,y-22],[u,v]];add(()=>{streak(g,p,"#54aaec",12*a+1,.4*a);streak(g,p,"#ffffff",4*a+1,a)});if(!e.lit){e.lit=true;for(let n=0;n<10;n++)throwBit(u+o.ox*Z,v+o.oy*Z,Math.random()*200-100,-140*Math.random(),.4,n%2?"#ffffff":"#94dffa",4,300)}glow(u,v,100,"#a0d8ff",a)}
    else if(e.k==="sky"){const a=1-e.t/.5,r=e.r*Z;add(()=>{g.globalAlpha=.4*a;g.fillStyle="#60a8ff";g.beginPath();g.ellipse(x,y,r,r*.8,0,0,7);g.fill();for(const d of [-.5,0,.5]){const q=zigzag(x+d*r*.6,y-330,x+d*r*1.4,y+(d?8:0),46);streak(g,q,"#2b66f4",(d?9:18)*a+1,.4*a);streak(g,q,"#94dffa",(d?4:8)*a+1,.9*a);streak(g,q,"#ffffff",(d?1.6:3)*a+.6,a)}});if(!e.lit){e.lit=true;o.marks?.push({x,y,r:r*.6,t:0});for(let n=0;n<14;n++)throwBit(x+o.ox*Z,y+o.oy*Z,Math.random()*300-150,-160*Math.random(),.45,n%2?"#ffffff":"#7fe0ff",4,360)}glow(x,y,r*3,"#80c0ff",a)}
    else if(e.k==="ray"){const a=1-e.t/.25,p=[[x,y-22],[u,v]],w=.7+.5*(e.hot||1)*.6;add(()=>{streak(g,p,"#f2641f",18*w,.3*a);streak(g,p,"#ff9a40",9*w,.6*a);streak(g,p,"#fffbd0",3.4*w,a)});A.shine(g,u,v,34,"#ffb050",a);glow((x+u)/2,(y+v)/2,120,"#ff8030",a);glow(u,v,90,"#ff8030",a);if(Math.random()<.5)throwBit(u+o.ox*Z,v+o.oy*Z,Math.random()*160-80,-90*Math.random(),.35,"#ffe678",3,300)}
    else if(e.k==="water"||e.k==="venom"){const a=e.t/.36,c=e.k==="water"?["#2b66b4","#54aaec","#e8ffff"]:["#28583a","#6fa84c","#f0ffc4"];for(let n=0;n<6;n++){const t=clamp(a*1.6-n*.1,0,1),p=x+(u-x)*t,q=y+(v-y)*t-Math.sin(t*Math.PI)*24,r=10-n*1.2;g.fillStyle=c[0];g.beginPath();g.arc(p,q,r,0,7);g.fill();g.fillStyle=c[1];g.beginPath();g.arc(p-1,q-1,r*.7,0,7);g.fill();g.fillStyle=c[2];g.fillRect(p-r*.4,q-r*.5,3,3)}glow(u,v,50,c[1],.7)}
    else if(e.k==="boom"){const a=e.t/.75,k=e.r*Z/54;if(!e.lit){fly(16,e.rice?["#fffdf4","#f7ebc8","#1c2030","#ffffff"]:["#ffd873","#ff8a30","#7a1e24","#8d816d"],190*k,e.rice?6:4);o.marks?.push({x,y,r:e.r*Z*.7,t:0})}A.put(g,"boom"+Math.min(13,Math.floor(a*14)),x,y-6,k*1.25);if(a<.5)glow(x,y,e.r*Z*2.6,"#ff9030",1-a*2)}
    else if(e.k==="puff"||e.k==="wreck"){
      const a=e.t/.5,big=e.big||e.k==="wreck";fly(big?26:9,e.k==="wreck"?["#8e97aa","#7c5230","#ff8a30","#3f3a4c"]:["#ffe678","#ffffff","#b07ae8"],big?230:130,big?6:4);
      if(e.k==="wreck"){A.put(g,"boom"+Math.min(13,Math.floor(a*14)),x,y-10,.8);glow(x,y,120,"#ff8030",1-a)}else{g.globalAlpha=1-a;g.strokeStyle="#fff4d8";g.lineWidth=4*(1-a)+1;g.beginPath();g.arc(x,y,(big?50:24)*(.3+a),0,7);g.stroke();g.globalAlpha=1}
    }
    else if(e.k==="slam"){
      const a=clamp(e.t/.55,0,1),c=tints[e.tint]||tints.red,r=e.r*Z;fly(20,[c,"#fffbe0","#3f3a4c"],210,6);if(!e.scar){e.scar=true;o.marks?.push({x,y,r:r*.8,t:0})}
      add(()=>{g.fillStyle=c;g.globalAlpha=.55*(1-a);g.beginPath();g.arc(x,y,r*(.5+.5*a),0,7);g.fill();g.globalAlpha=1-a;const q=g.createLinearGradient(0,y-190,0,y);q.addColorStop(0,c+"00");q.addColorStop(1,c);g.fillStyle=q;g.fillRect(x-r*.4*(1-a),y-190,r*.8*(1-a),190);g.strokeStyle="#fffbe0";g.lineWidth=12*(1-a)+1;g.beginPath();g.arc(x,y,r*(.4+.7*a),0,7);g.stroke();g.globalAlpha=1});glow(x,y,r*2.4,c,1-a);
    }
    else if(e.k==="dust")fly(14,["#b4b8b0","#8d816d"],90,5,60);
    else if(e.k==="rise"){const a=e.t/.8,w=e.big?90:26;add(()=>{g.globalAlpha=.5*(1-a);const q=g.createLinearGradient(0,y-120*a-40,0,y+30);q.addColorStop(0,"#ffd87300");q.addColorStop(1,"#ffc040");g.fillStyle=q;g.fillRect(x-w,y-120*a-40,w*2,150*a+70);g.globalAlpha=1});if(!e.lit){e.lit=true;for(let n=0;n<(e.big?40:14);n++)throwBit(x+o.ox*Z+Math.random()*w*2-w,y+o.oy*Z+20-Math.random()*30,0,-70-Math.random()*90,.6+Math.random()*.3,n%3?"#ffd873":"#fffbd0",4)}glow(x,y,w*3,"#ffc050",1-a)}
    else if(e.k==="call"){const a=e.t/.5;add(()=>{streak(g,[[x,y-20],[x,y-20-150*(1-a)]],"#a050ff",26*(1-a)+1,.35);A.shine(g,x,y-16,80*(.5+a),"#b060ff",1-a)});fly(12,["#cc84ff","#ff70f0"],110,4,0);glow(x,y,190,"#a050ff",1-a)}
    else if(e.k==="mend"){const a=e.t/.5;g.globalAlpha=1-a;for(const [u,v,r] of [[-20,-30,7],[16,-46,9],[2,-14,6]]){const q=Math.round(x+u),w=Math.round(y+v-a*34);g.fillStyle="#0d3b22";g.fillRect(q-r-2,w-4,r*2+4,8);g.fillRect(q-4,w-r-2,8,r*2+4);g.fillStyle="#7dffa6";g.fillRect(q-r,w-2,r*2,4);g.fillRect(q-2,w-r,4,r*2)}g.globalAlpha=1}
    else if(e.k==="heal"){const a=e.t/.5;g.globalAlpha=1-a;g.strokeStyle="#8dffb0";g.lineWidth=8;g.beginPath();g.arc(x,y,70+a*420,0,7);g.stroke();g.globalAlpha=1;glow(x,y,400,"#60ff90",1-a)}
  }
  // Red arrows show where tonight's enemies enter. Off the screen, they wait at its edge.
  function gates(g,s,time,x0,y0,w,h){
    const b=Math.floor(time*(s.timer<6?6:2.5))%3,k=dpr/cam.z,top=78*k,low=((dom.low||0)+18)*k;
    for(const i of S.nightPlan(s).gates){
      const gx=X(i)*Z+H,gy=Y(i)*Z+H,x=clamp(gx,x0+90*k,x0+w-90*k),y=clamp(gy,y0+top,y0+h-low),off=Math.hypot(gx-x,gy-y)>16,a=off?Math.atan2(gy-y,gx-x):Math.atan2(s.g.cy*Z-gy,S.C*Z-gx),z=off?1.7*k:2;
      g.save();g.translate(x+Math.cos(a)*b*5*z,y+Math.sin(a)*b*5*z);g.rotate(a);g.scale(z,z);for(const [c,o] of [[ink,2.5],["#7a1420",0]]){g.fillStyle=c;g.beginPath();g.moveTo(11+o*1.5,0);g.lineTo(-8-o,-9-o);g.lineTo(-4-o*.3,0);g.lineTo(-8-o,9+o);g.fill()}g.fillStyle="#ff4d3d";g.beginPath();g.moveTo(10,0);g.lineTo(-7,-8);g.lineTo(-4,0);g.fill();g.fillStyle="#d8303a";g.beginPath();g.moveTo(10,0);g.lineTo(-7,8);g.lineTo(-4,0);g.fill();g.restore();
    }
  }
  // What a building reaches right now, evolutions and studies included. The works a ropeway tower helps are framed.
  function area(g,s,b,i){
    const post=b.k==="core"||b.k==="relay",r=post?S.span(s,b):S.reach(s,b);if(r)zone(g,s,[[i,r]],post?"#6cdcff":"#ffc45c");
    if(b.k==="relay"&&!b.raise){const e=E.of(b);for(const c of S.covered(s,b)){const on=S.kinds[c.k].on?e.dig:e.work;if(on)frame(g,X(c.i)*Z,Y(c.i)*Z,S.kinds[c.k].on?"#ec7cf0":"#ffc940",-.06)}}
  }
  function ghost(g,s,time){
    const blink=Math.floor(time*4)%2,b=picked();
    if(b){const x=X(chosen)*Z,y=Y(chosen)*Z,hq=b.k==="core";area(g,s,b,chosen);frame(g,x,y,blink?"#fff":"#8cf3d0",hq?1:0)}
    // The arrow over the chosen building: gold when another press would raise it.
    if(b&&b.k!=="relay"&&!b.raise&&b.lv<S.maxLevel){
      const can=s.ore>=S.upgradePrice(s,b),x=X(chosen)*Z+H,y=Y(chosen)*Z-(b.k==="core"?150:44)-(can?Math.round(Math.abs(Math.sin(time*4))*5):0);
      for(const [c,o] of [[ink,3],[can?"#ffd24a":"#77707c",0]]){g.fillStyle=c;for(let n=0;n<4;n++)g.fillRect(x-4-n*4-o,y+n*4-o,8+n*8+o*2,4+o*2);g.fillRect(x-6-o,y+16-o,12,10+o*2);if(o)g.fillRect(x+6-o,y+16-o,o*2,10+o*2)}
    }
    if(box?.open&&aimed&&cur>=0)box.b=cur;
    if(box){
      const l=lot(),k=Math.max(1,.5/cam.z),c=clearing?"#ff6657":"#8dffb0",x=l.x0*Z,y=l.y0*Z,w=(l.x1-l.x0+1)*Z,h=(l.y1-l.y0+1)*Z;
      g.globalAlpha=.1;g.fillStyle=c;g.fillRect(x,y,w,h);g.globalAlpha=1;
      if(clearing)for(const i of l.list){g.globalAlpha=.42;g.fillStyle="#ff4d3d";g.fillRect(X(i)*Z,Y(i)*Z,Z,Z);g.globalAlpha=1;frame(g,X(i)*Z,Y(i)*Z,"#ff8b78")}
      else{const pic=A.icon(tool);for(const [part,a] of [[l.list,.85],[l.rest,.3]])for(const i of part){g.globalAlpha=a;g.drawImage(pic,X(i)*Z,Y(i)*Z-18);g.globalAlpha=1;frame(g,X(i)*Z,Y(i)*Z,a>.5?"#8dffb0":"#8f8990")}}
      for(const [q,t] of [[ink,8*k],[blink&&box.ready?"#fff":c,4*k]]){g.strokeStyle=q;g.lineWidth=t;g.strokeRect(x,y,w,h)}return;
    }
    if(!aimed||cur<0)return;const x=X(cur)*Z,y=Y(cur)*Z;
    if(clearing){frame(g,x,y,s.b[cur]?"#ff6657":"#ffb0a0");return}
    if(tool==="raid"){const ok=s.free||s.rice>=S.powers.raid.rice&&!s.cool.raid;zone(g,s,[[cur,1.5]],ok?"#ff7a54":"#8f8990");frame(g,x,y,ok?"#ffd667":"#8f8990");return}
    // Pointing at a building is enough to see its range.
    const under=s.g.inCore(cur)?core():cur,seen=under===core()?S.centre(s):s.b[cur];if(seen&&under!==chosen)area(g,s,seen,under);
    if(s.g.inCore(cur)){if(!b)frame(g,S.C*Z,s.g.cy*Z,blink?"#fff":"#8cf3d0",1);return}
    if(!tool||s.b[cur]){if(s.b[cur]||tool)frame(g,x,y,blink?"#fff":"#8cf3d0");return}
    const at=S.kinds[tool]?.on?S.vein(s,tool,cur):-1,p=S.plan(s,tool,cur),good=p.ok||p.cost>0,c=p.ok?"#ffdb5c":"#8f8990";
    if(good&&at>=0){streak(g,[[x+H,y+H],[X(at)*Z+H,y+H],[X(at)*Z+H,Y(at)*Z+H]],"#ffdb5c",6,.8);frame(g,X(at)*Z,Y(at)*Z,"#ffdb5c",.25)}
    if(good){
      const hook=S.network(s).hook[cur];if(!S.flat(tool)&&hook>=0){if(tool==="relay")beam(g,cur,hook,time);else duct(g,pipe(cur,hook),8,"#ffd66799")}
      g.globalAlpha=p.ok?.85:.45;const i=A.icon(tool);g.drawImage(i,x+H-32,y+H+4-54);g.globalAlpha=1;
      const r=tool==="relay"?S.span(s,{k:"relay"}):S.reach(s,{k:tool,lv:1});if(r)zone(g,s,[[cur,r]],tool==="relay"&&p.ok?"#6cdcff":c)}
    if(!good)streak(g,[[x+16,y+16],[x+48,y+48]],"#ff6657",7),streak(g,[[x+48,y+16],[x+16,y+48]],"#ff6657",7);
    frame(g,x,y,p.ok?blink?"#fff":"#8dffb0":good?"#ffc45c":"#ff6657");
  }
  // The foreman carries a lantern: the cloud opens around them.
  const mist=document.createElement("canvas");
  function lantern(c,h,deep){
    if(mist.width!==c.width||mist.height!==c.height){mist.width=c.width;mist.height=c.height}
    const m=mist.getContext("2d"),k=c.width/(N*Z),x=((h.px+(h.x-h.px)*soft)*Z+H)*k,y=((h.py+(h.y-h.py)*soft)*Z+H)*c.height/deep,r=6*Z*k;
    m.globalCompositeOperation="copy";m.drawImage(c,0,0);m.globalCompositeOperation="destination-out";
    const q=m.createRadialGradient(x,y,r*.45,x,y,r);q.addColorStop(0,"#000");q.addColorStop(1,"#0000");m.fillStyle=q;m.fillRect(x-r,y-r,r*2,r*2);return mist;
  }
  // Where a plot of the player's yard is on the screen.
  const spot=i=>{const r=dom.view.getBoundingClientRect(),[ox,oy]=origin();return [r.left+((X(i)*Z+H)*cam.z+ox)/dpr,r.top+(((Y(i)+myTop())*Z+H)*cam.z+oy)/dpr]};

  document.getElementById("siege-open")?.addEventListener("click",()=>{siegeSound.load();siegeMusic.load();lobby()});
  if(typeof gamepad!=="undefined")gamepad.register?.(()=>!!match&&!match.done&&!dom.sheet.open&&![...document.querySelectorAll("dialog[open]")].some(d=>d!==dom.root)&&(afield()?"field":true));
  return {get box(){return box},many,sweep,press,write,allies,speak,plant,hand,get aiding(){return aiding},get flagging(){return flagging},setLook,lobby,setup,begin,leave,select,visit,research,sortie,depart,appoint,get plan(){return plan},get desk(){return desk},centre,cam,cellAt,get tool(){return tool},get cursor(){return cur},get chosen(){return chosen},
    get match(){return match},roll,unleash,possess,muscle,rally,command,spot,draw,choose};
})();
