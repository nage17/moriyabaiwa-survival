"use strict";
// 工区対抗戦: screen, controls and the match itself.
const siegeGame=(()=>{
  const S=siege,A=siegeArt,{Z,ink}=A,{N,X,Y}=S,size=N*Z,H=Z/2,BANK=3;
  const saveKey="soviet-siege-1",yardKey="soviet-siege-solo",names=["第一工区","第七工区"];
  const tools=Object.values(S.groups).flat(),about=k=>S.kinds[k]||S.powers[k];
  const make=(tag,cls="",text="")=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
  const put=(n,k,v)=>{if(n[k]!==v)n[k]=v};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  // tool: what the next press builds ("" = nothing). chosen: the building whose panel is open.
  let match=null,dom=null,tool="",cur=-1,aimed=false,chosen=-1,ranges=false,last=0,clock=0,noticeUntil=0,seen={},held=new Set(),dpr=1;
  const cam={x:size/2,y:size/2,z:2},wide=()=>match?.rival?size*2+BANK*Z:size;
  let bag={wins:{},best:{},taught:false};
  try{
    const v=JSON.parse(localStorage.getItem(saveKey))||{};
    for(const id in siegeAI.levels)bag.wins[id]=Math.max(0,Math.floor(Number(v.wins?.[id])||0));
    for(let m=0;m<S.maps.length;m++)for(const h in S.hardness)bag.best[m+h]=Math.max(0,Math.floor(Number(v.best?.[m+h])||0));
    bag.taught=!!v.trained;
  }catch{}
  const store=()=>{try{localStorage.setItem(saveKey,JSON.stringify({wins:bag.wins,best:bag.best,taught:true,trained:bag.taught}))}catch{}};
  const kept=()=>{try{const t=localStorage.getItem(yardKey);return t?S.load(t):null}catch{return null}};
  const keep=s=>{try{s?localStorage.setItem(yardKey,S.save(s)):localStorage.removeItem(yardKey)}catch{}};
  const padOn=()=>typeof gamepad!=="undefined"&&gamepad.on,touch=()=>matchMedia("(pointer: coarse)").matches;
  const play=(id,v=.13,gap=.12,rate=1)=>{if(typeof sample==="function")sample(id,v,gap,rate)};

  // ---- Screen ------------------------------------------------------------
  function picture(k,team=0,cls=""){
    const src=A.icon(k,team),c=make("canvas",cls);c.width=src.width;c.height=src.height;c.getContext("2d").drawImage(src,0,0);c.setAttribute("aria-hidden","true");return c;
  }
  let over="";
  function push(text,cls,fn,first=false){const b=make("button",cls,text);b.type="button";b.onclick=fn;if(first)b.dataset.first="";return b}
  function screen(){
    if(dom)return dom;
    const root=make("dialog");root.id="siege";root.setAttribute("aria-label","工区対抗戦");
    const view=make("canvas","sg-view");view.setAttribute("aria-label","工区の地図");
    // Top left: stock
    const stock=make("div","sg-stock"),stat={};
    for(const [k,pic,name] of [["ore","ore","星鉄"],["rice","riceSack","米"],["rp","rp","研究点"],["power","volt","電力"]]){
      const box=make("span"),n=make("b"),more=make("small");box.append(picture(pic),n,more);box.title=name;stock.append(box);stat[k]={box,n,more}}
    // Top middle: both headquarters and the clock
    const side=n=>{const d=make("div","sg-side"),t=make("div"),b=make("b","",names[n]),v=make("span"),p=make("progress");p.max=S.coreHp;p.setAttribute("aria-label",names[n]+"の本部の体力");t.append(b,v);d.append(t,p);return {d,b,v,p}};
    const me=side(0),foe=side(1),top=make("div","sg-top"),mid=make("div","sg-mid"),night=make("b"),timer=make("span"),squad=make("div","sg-squad");
    me.d.classList.add("me");foe.d.classList.add("foe");mid.append(night,timer);top.append(me.d,mid,foe.d,squad);
    // The edges, one place for each kind of button: left what to read, right the clock, below left the chosen building.
    const chip=(icon,label,key,fn,cls="")=>{const b=make("button","sg-chip "+cls);b.type="button";b.append(typeof icon==="string"?picture(icon):icon,make("kbd","",key));b.title=label;b.setAttribute("aria-label",label);b.onclick=()=>{fn();b.blur()};return b};
    const sign=draw=>{const c=make("canvas"),g=c.getContext("2d");c.width=c.height=24;c.setAttribute("aria-hidden","true");for(const [col,o] of [[ink,1],["#fff9e6",0]]){g.fillStyle=col;draw((x,y,w,h)=>o?g.fillRect(x-1,y-1,w+2,h+2):g.fillRect(x,y,w,h))}return c};
    const play1=(r,x)=>{for(let n=0;n<8;n++)r(x+n,4+n,2,16-n*2)},arrow=(r,x,y)=>{for(let n=0;n<6;n++)r(x+5-n,y+n,2+n*2,1);r(x+4,y+6,4,9)};
    const words=(r,x,y,rows)=>rows.forEach((row,j)=>[...row].forEach((c,i)=>{if(c==="#")r(x+i,y+j,1,1)}));
    const speeds=make("div","sg-speed"),speed=[chip(sign(r=>{r(6,4,4,16);r(14,4,4,16)}),"一時停止","Space",()=>setSpeed(match?.speed?0:match?.was||1)),chip(sign(r=>play1(r,8)),"普通の速さ","",()=>setSpeed(1)),chip(sign(r=>{play1(r,3);play1(r,12)}),"早送り","F",()=>faster())];
    const fast=make("b","sg-times");speed[2].append(fast);speeds.append(...speed);
    const stop=chip("gear","メニュー","P",()=>pause(),"sg-gear");
    const map=make("canvas","sg-map");map.setAttribute("aria-label","全体図");
    const zoomer=make("div","sg-zoom");zoomer.append(push("＋","sg-small",()=>zoom(1)),push("－","sg-small",()=>zoom(-1)));zoomer.firstChild.setAttribute("aria-label","拡大");zoomer.lastChild.setAttribute("aria-label","縮小");
    const corner=make("div","sg-corner");corner.append(map,zoomer);
    const side2=make("div","sg-left"),study=chip("rp","研究","G",()=>research()),supply=chip("ore","生産の一覧","L",()=>ledger()),aim=chip("lamp","塔の射程を表示","O",()=>{ranges=!ranges}),spy=chip("look","相手の拠点へ","V",()=>visit()),call=chip("raid","夜を呼ぶ","N",()=>{if(match&&!match.net&&!match.done){S.hurry(match.me);play("raid",.1)}});
    side2.append(study,supply,aim,spy,call);
    const acts=make("div","sg-acts"),up=chip(sign(r=>arrow(r,6,4)),"強化","A",()=>raise()),most=chip(sign(r=>{arrow(r,0,8);words(r,10,2,["#...#..#..#.#","##.##.#.#.#.#","#.#.#.###..#.","#...#.#.#.#.#","#...#.#.#.#.#"])}),"上げられるだけ強化","S",()=>raiseMax()),all=chip(sign(r=>{arrow(r,0,8);words(r,11,2,[".#..#...#...","#.#.#...#...","###.#...#...","#.#.#...#...","#.#.###.###."])}),"同じ種類をすべて強化","D",()=>raiseAll()),even=chip(sign(r=>{arrow(r,0,8);words(r,12,2,["###..#..","#...#.#.","##..#.#.","#...###.","###..##."])}),"同じ種類をこの段階までそろえる","X",()=>raiseAll(true)),out=chip(sign(r=>{r(4,5,16,3);r(9,2,6,3);r(6,9,12,12)}),"撤去","Del",()=>scrap(),"sg-out");
    acts.append(up,most,all,even,out);
    // Bottom middle: everything that can be built, in four groups
    const dock=make("div","sg-dock"),rack=make("div","sg-tools"),keys=new Map();rack.setAttribute("role","group");rack.setAttribute("aria-label","建てるもの");
    for(const [key,list] of Object.entries(S.groups)){
      const box=make("div","sg-group"),row=make("div");
      for(const k of list){
        const b=make("button"),cost=make("small");b.type="button";b.append(picture(k),cost);b.setAttribute("aria-label",about(k).name);b.dataset.k=k;
        b.onclick=()=>{if(b.dragged){b.dragged=false;return}if(k==="feast")spend(k);else{select(tool===k?"":k);play("click",.09)}};
        b.onpointerenter=e=>{if(e.pointerType==="mouse")over=k};b.onpointerleave=()=>{if(over===k)over=""};dragOut(b,k);row.append(b);keys.set(k,{b,cost})}
      box.append(row,make("kbd","",key));rack.append(box);
    }
    const info=make("div","sg-info"),title=make("b"),text=make("span"),drop=push("やめる","tool",()=>{select("");choose(-1)});info.append(title,text,drop);
    const plot=make("div","sg-plot");plot.hidden=true;dock.append(plot,info,rack);
    const notice=make("p","sg-notice"),flag=make("p","sg-flag","停止中　建設と強化はできます");notice.setAttribute("role","status");notice.hidden=flag.hidden=true;
    root.append(view,stock,top,corner,side2,speeds,acts,stop,flag,notice,dock);
    const sheet=make("dialog");sheet.id="siege-sheet";
    document.body.append(root,sheet);
    root.addEventListener("cancel",e=>{e.preventDefault();if(match&&!sheet.open)back()});
    sheet.addEventListener("cancel",e=>{e.preventDefault();sheet.escape?.()});
    sheet.addEventListener("click",e=>{if(e.target===sheet&&sheet.light)sheet.escape?.()});
    dom={root,sheet,view,g:view.getContext("2d"),stat,me,foe,night,timer,squad,speeds,speed,fast,map,m:map.getContext("2d"),study,aim,spy,call,acts,up,most,all,even,out,keys,rack,info,title,text,drop,plot,notice,flag,dock};
    new ResizeObserver(fit).observe(root);
    bindPointer(view);bindMap(map);return dom;
  }
  // Dots always land on whole screen dots, so the steps are whole numbers.
  const steps=()=>{const list=[];for(let z=1;z<=12;z++){const cell=z*Z/dpr;if(cell>=12&&cell<=130)list.push(z)}return list};
  function fit(){
    if(!dom?.root.open)return;
    dpr=window.devicePixelRatio||1;const w=dom.root.clientWidth,h=dom.root.clientHeight;if(w<10||h<10)return;
    dom.view.width=Math.round(w*dpr);dom.view.height=Math.round(h*dpr);
    if(!steps().includes(cam.z)||cam.fresh){const want=Math.min(w,h)<560?42:62;cam.z=steps().reduce((a,z)=>Math.abs(z*Z/dpr-want)<Math.abs(a*Z/dpr-want)?z:a);cam.fresh=false}
    hold();draw();
  }
  // Keep the yard in sight, with some slack so nothing hides behind the dock.
  function hold(){
    const w=dom.view.width/cam.z,h=dom.view.height/cam.z,pad=(half,slack,full)=>[Math.min(full/2,half-slack),Math.max(full/2,full-half+slack)];
    const [a,b]=pad(w/2,90,wide()),[c,d]=pad(h/2,Math.min(190,h*.3),size);cam.x=clamp(cam.x,a,b);cam.y=clamp(cam.y,c,d);
  }
  function zoom(dir,cx,cy){
    if(!dom)return;const list=steps(),n=clamp(list.indexOf(cam.z)+dir,0,list.length-1),z=list[n]??cam.z;if(z===cam.z)return;
    const w=dom.view.width,h=dom.view.height,px=cx==null?w/2:cx*dpr,py=cy==null?h/2:cy*dpr,wx=cam.x+(px-w/2)/cam.z,wy=cam.y+(py-h/2)/cam.z;
    cam.z=z;cam.x=wx-(px-w/2)/z;cam.y=wy-(py-h/2)/z;hold();
  }
  const origin=()=>[Math.round(dom.view.width/2-cam.x*cam.z),Math.round(dom.view.height/2-cam.y*cam.z)];
  function pointAt(x,y){const r=dom.view.getBoundingClientRect(),[ox,oy]=origin();return [((x-r.left)*dpr-ox)/cam.z/Z,((y-r.top)*dpr-oy)/cam.z/Z]}
  function cellAt(x,y){const [a,b]=pointAt(x,y).map(Math.floor);return S.inside(a,b)?S.at(a,b):-1}
  function centre(i,soft){const x=X(i)*Z+H,y=Y(i)*Z+H;if(soft){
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
  let pickMap=0,pickHard="normal";
  function lobby(message=""){
    screen();
    const away=()=>{siegeNet.close();shut();document.getElementById("siege-open")?.focus()};
    const head=(k,t,note)=>{const d=make("div","sg-head");d.append(picture(k),make("b","",t),make("span","",note));return d};
    const saved=kept(),solo=make("section");solo.append(head("wall","ソロ防衛","毎晩来る敵から、本部を何夜守れるか"));
    if(saved){const s=saved,b=push("","primary",()=>resume(),true);b.append(make("span","","続きから"),make("small","",s.free?S.maps[s.style].name+"・自由建設":S.maps[s.style].name+"・"+S.hardness[s.hard].name+"・第"+s.night+"夜"));solo.append(b)}
    solo.append(push(saved?"新しく始める":"始める",saved?"tool":"primary",()=>setup(),!saved));
    const cpu=make("section");cpu.append(head("camp","CPU戦","CPUの工区長と1対1。相手の本部を壊せば勝ち"));
    const row=make("div","sg-row");
    for(const [id,l] of Object.entries(siegeAI.levels)){const b=push("","tool",()=>begin({level:id}));b.append(make("span","",{easy:"新米",normal:"熟練",hard:"鬼"}[id]),make("small","",(bag.wins[id]||0)+"勝"));b.setAttribute("aria-label",l.name+"と対戦");row.append(b)}
    cpu.append(row);
    const net=make("section");net.append(head("relay","オンライン対戦","友だちと1対1。部屋コードを伝えて始める"));
    const code=make("input");code.placeholder="8桁の部屋コード";code.maxLength=8;code.autocomplete="off";code.setAttribute("aria-label","部屋コード");code.setAttribute("autocapitalize","characters");
    const status=make("p","sg-status",message);status.setAttribute("role","status");
    const room=push("部屋を作る","tool",()=>link(true)),join=push("参加する","tool",()=>link(false)),field=make("div","sg-row net");field.append(room,code,join);net.append(field,status);
    const handlers={
      code:text=>{status.replaceChildren("このコードを相手に伝えてください。参加すると始まります。",make("output","",text))},
      start:seed=>begin({seed}),
      message:hear,
      lost:why=>{if(match?.net)cut(why);else{room.disabled=join.disabled=false;status.textContent=why}}
    };
    function link(host){
      room.disabled=join.disabled=true;status.textContent="接続しています…";
      siegeNet.open(host,code.value,handlers).catch(()=>{siegeNet.close();room.disabled=join.disabled=false;status.textContent="接続できませんでした。"});
    }
    code.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();link(false)}};
    panel({title:"工区対抗戦",tag:"掘って、つないで、守って、攻め込む",kind:"lobby",escape:away,body:[solo,cpu,net,push("閉じる","tool",away)]});
  }
  function setup(){
    const maps=make("div","sg-maps"),hard=make("div","sg-row"),best=make("p","sg-best");
    const show=()=>{[...maps.children].forEach((b,n)=>b.setAttribute("aria-pressed",String(n===pickMap)));[...hard.children].forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.id===pickHard)));const v=bag.best[pickMap+pickHard];best.textContent=v?"最高記録　"+v+"夜":"まだ記録がありません"};
    S.maps.forEach((m,n)=>{const b=push("","tool",()=>{pickMap=n;show()}),c=make("canvas");c.width=c.height=N*2;chart(c.getContext("2d"),S.create(n*7+5,{map:n}),2);const t=make("span");t.append(make("b","",m.name),make("small","",m.note));b.append(c,t);maps.append(b)});
    for(const [id,h] of Object.entries(S.hardness)){const b=push(h.name,"tool",()=>{pickHard=id;show()});b.dataset.id=id;hard.append(b)}
    const start=free=>{if(kept()&&!start.sure){start.sure=true;best.textContent="続きのデータは消えます。よければ、もう一度押してください。";return}keep(null);begin({solo:true,map:pickMap,hard:pickHard,free})};
    const go=make("div","sg-row two");go.append(push("ソロ防衛を始める","primary",()=>start(false),true),push("自由建設（資源無限）","tool",()=>start(true)));
    show();panel({title:"ソロ防衛",tag:"地図と難しさを選ぶ",kind:"setup",escape:()=>lobby(),body:[maps,hard,best,go,push("戻る","tool",()=>lobby())]});
  }
  function resume(){const s=kept();if(s)begin({solo:true,yard:s});else lobby("続きのデータを読めませんでした。")}

  function begin({level="",seed=1+Math.floor(Math.random()*9e8),solo=false,map=seed%S.maps.length,hard="normal",free=false,yard=null}){
    const d=screen(),me=yard||S.create(seed,{map,hard,solo,free});
    match={me,seed:me.seed,level,solo,net:!level&&!solo,rival:solo?null:S.create(seed,{map,flip:true}),ai:level?siegeAI.create(level,seed+Math.floor(Math.random()*1e6)):null,
      start:performance.now(),steps:0,sentPic:0,heard:performance.now(),watched:false,done:false,speed:1};
    if(match.net)match.rival.mirror=true;
    cur=S.coreAt;aimed=false;chosen=-1;ranges=false;over="";seen={};clock=0;last=performance.now();cam.x=cam.y=size/2;cam.fresh=true;
    d.root.dataset.mode=solo?"solo":match.net?"net":"cpu";d.plot.hidden=true;d.map.width=(solo?N:N*2+BANK)*4;d.map.height=N*4;d.squad.dataset.v="";
    if(d.sheet.open)shut();
    if(!d.root.open)d.root.showModal();
    document.activeElement?.blur?.();
    siege.live=true;if(typeof syncMusic==="function")syncMusic();
    select("");fit();say(yard?"第"+me.night+"夜から再開":match.net?"対戦開始":solo?free?"自由建設":S.maps[me.style].name+"の防衛、開始":siegeAI.levels[level].name+"との勝負、開始",3);play("open",.16);
    clearInterval(match.beat);if(match.net)match.beat=setInterval(online,50);
    requestAnimationFrame(loop);
  }
  function leave(){
    if(match){clearInterval(match.beat);clearTimeout(match.ending);match.done=true}
    if(match?.net){siegeNet.send({t:"quit"});siegeNet.close()}
    match=null;siege.live=false;held.clear();dom.sheet.close();dom.root.close();
    if(typeof syncMusic==="function")syncMusic();
    document.getElementById("siege-open")?.focus();
  }

  // ---- Running -----------------------------------------------------------
  const waiting=()=>!match||dom.sheet.open;
  function faster(){if(match)setSpeed(match.speed>=2?match.speed===3?1:3:2)}
  function setSpeed(n){if(!match||match.net)return;if(n)match.was=n;match.speed=n;play("click",.08)}
  function advance(){
    const m=match;
    if(m.ai)siegeAI.think(m.rival,m.ai,m.me,S.STEP);
    S.step(m.me);if(m.ai)S.step(m.rival);
    drain();
  }
  function loop(now){
    if(!match)return;
    const dt=Math.min(.1,(now-last)/1000);last=now;
    if(!match.net&&!match.done&&!waiting()){clock=Math.min(.35,clock+dt*match.speed);while(clock>=S.STEP&&!match.done&&!dom.sheet.open){clock-=S.STEP;advance()}}
    if(match?.net)for(const f of match.rival.foes)if(f.X!=null){const k=Math.min(1,dt*7);f.x+=(f.X-f.x)*k;f.y+=(f.Y-f.y)*k;f.step+=dt*.6}
    if(!match)return;
    if(held.size&&!waiting()){const v=dt*620*dpr/cam.z;for(const k of held){cam.x+=moves[k][0]*v;cam.y+=moves[k][1]*v}hold()}
    hud(now);draw(now/1000);requestAnimationFrame(loop);
  }
  // Online, both yards follow the wall clock, even in a tab that is not in front.
  function online(){
    const m=match;if(!m?.net||m.done)return;
    const now=performance.now(),due=Math.floor((now-m.start)/1000/S.STEP);
    for(let n=0;n<600&&m.steps<due&&!m.done;n++){m.steps++;advance()}
    const eye=cam.x+(dom.view.width/cam.z)/2>size+BANK*Z;if(eye!==m.eye){m.eye=eye;siegeNet.send({t:"look",on:eye})}
    if(now-m.sentPic>(m.watched?200:600)){m.sentPic=now;siegeNet.send({t:"pic",p:S.picture(m.me)})}
    if(now-m.heard>20000)cut("相手からの通信が途絶えました。");
  }
  function hear(m){
    const now=match;if(!now?.net)return;now.heard=performance.now();
    if(m.t==="pic"&&!now.done)now.rival=S.mirror(now.seed,now.me.style,m.p,now.rival);
    else if(m.t==="force"&&!now.done)S.receive(now.me,S.cleanForce(m.f));
    else if(m.t==="look")now.watched=!!m.on;
    else if(m.t==="fall"){now.rivalFell=Number.isFinite(m.at)?m.at:0;settle()}
    else if(m.t==="again"){now.rivalAgain=true;rematch()}
    else if(m.t==="quit"){if(now.done&&now.over)siegeNet.close("相手が退出しました。");else{now.rivalFell=-1;settle(true)}}
  }
  function cut(why){
    if(!match||match.ending&&!match.over)return; // the result is already on its way
    if(match.over){const p=dom.sheet.querySelector(".sg-status");if(p)p.textContent=why;dom.sheet.querySelector("[data-again]")?.setAttribute("disabled","");return}
    clearInterval(match.beat);match.done=match.over=true;siegeNet.close();
    panel({title:"対戦を中断しました",kind:"end",escape:leave,body:[make("p","",why+"\n勝敗は記録されません。"),push("タイトルへ戻る","primary",leave,true)]});
  }
  function drain(){
    const m=match,s=m.me,here=cam.x<size+BANK*Z;
    for(const [e,v] of s.events.splice(0)){
      if(e==="gun"&&here)play("click",.03,.09,1.5);
      else if(e==="laser"&&here)play("shock",.03,.2,1.6);
      else if(e==="tesla"&&here)play("shock",.07,.25);
      else if(e==="mortar"&&here)play("strike",.05,.2,.7);
      else if(e==="hex"&&here)play("shock",.05,.3,.7);
      else if(e==="boom"&&here)play("boom",.1,.16);
      else if(e==="kill"&&here)play("kill",.04,.12);
      else if(e==="build")play("punch",.1,.08);
      else if(e==="upgrade")play("research",.12,.1);
      else if(e==="sell")play("rail",.09);
      else if(e==="study"){play("level",.16);say("研究完了　"+S.study[v].name,2.6)}
      else if(e==="call")say("おにぎり部長が仲間を呼んだ",2.2);
      else if(e==="lost"&&v!=="wall"&&v!=="spikes"){play("boom",.15,.2,.8);say(S.kinds[v].name+"が壊された",2.4)}
      else if(e==="core"){if(!(m.alarm>s.t)){m.alarm=s.t+6;play("hit",.16);say("本部が攻撃されている！",2.4)}}
      else if(e==="night"){play("raid",.12);if(!seen.launch)say("第"+s.night+"夜　敵が来る",2.6);seen.launch=false}
      else if(e==="launch"){
        if(m.ai)S.receive(m.rival,S.cleanForce(v));else siegeNet.send({t:"force",f:v});
        const total=S.party.reduce((n,k)=>n+v[k],0)+v.chief;say(total+"体が川を渡り、相手の拠点へ向かった",3);seen.launch=true;play("rail",.14)}
      else if(e==="day"){play("open",.1);if(m.solo){if(!s.free&&s.night-1>(bag.best[s.style+s.hard]||0)){bag.best[s.style+s.hard]=s.night-1;store()}keep(s)}}
      else if(e==="power"&&v==="feast")play("level",.16);
      else if(e==="fall"){play("nova",.2);m.fell=s.t;if(m.net)siegeNet.send({t:"fall",at:s.t});settle()}
    }
    if(m.ai)for(const [e,v] of m.rival.events.splice(0)){
      if(e==="launch"){S.receive(s,S.cleanForce(v));if(v.chief)say("敵のおにぎり部長が向かってくる",3)}
      else if(e==="fall"){m.rivalFell=m.rival.t;settle()}
      else if(cam.x>size&&e==="boom")play("boom",.08,.25);
    }
    if(m.rival){
      if(m.rival.hp<(m.rivalHp??S.coreHp)-1&&!(m.landed>s.t)){m.landed=s.t+20;say("敵の本部に攻撃が届いた",2.6);play("crit",.12)}
      m.rivalHp=m.rival.hp;
    }
  }
  function settle(quit=false){
    const m=match;if(m.ending||m.over)return;m.done=true;
    // Online both may fall within the same moment; wait for the other word first.
    m.ending=setTimeout(()=>{
      if(match!==m)return;m.over=true;clearInterval(m.beat);
      const mine=m.fell??Infinity,theirs=quit?-1:m.rivalFell??Infinity,win=!m.solo&&mine>theirs,even=mine===theirs,s=m.me,held=s.night-1;
      if(win&&m.level)bag.wins[m.level]=(bag.wins[m.level]||0)+1;
      if(m.solo)keep(null);
      store();play(win?"win":"fail",.18);
      const facts=make("dl","sg-facts");
      for(const [a,b] of [["越えた夜",held],["倒した敵",s.tally.killed],m.solo?["建てた数",s.tally.built]:["送り込んだ数",s.tally.sent]]){const d=make("div");d.append(make("dt","",a),make("dd","",String(b)));facts.append(d)}
      const status=make("p","sg-status"),again=push("もう一度","primary",()=>{if(m.net){m.meAgain=true;again.disabled=true;status.textContent="相手の返事を待っています…";siegeNet.send({t:"again"});rematch()}else if(m.solo)begin({solo:true,map:s.style,hard:s.hard,free:s.free});else begin({level:m.level})},true);again.dataset.again="";
      if(quit){again.hidden=true;siegeNet.close()}
      const best=m.solo&&!s.free?make("p","sg-best",S.maps[s.style].name+"・"+S.hardness[s.hard].name+"の最高記録　"+(bag.best[s.style+s.hard]||0)+"夜"):null;
      panel({title:m.solo?held+"夜を守りぬいた":even?"引き分け":win?"勝利":"敗北",tag:quit?"相手が退出しました":m.solo?"本部が破壊された":even?"両工区の本部が同時に停止":win?names[1]+"の本部を破壊":names[0]+"の本部が破壊された",kind:win?"win":"end",escape:leave,
        body:[facts,...(best?[best]:[]),...(win||even?[]:[make("p","",tip(s))]),...(m.net?[status]:[]),again,push("タイトルへ戻る","tool",leave)]});
    },m.net?1300:900);
  }
  // One useful remark after a defeat, taken from what the yard was missing.
  function tip(s){
    const n=k=>S.count(s,k),dry=s.b.filter(b=>b&&S.kinds[b.k].ammo&&b.ammo<=2).length;
    if(dry>1)return "塔が弾切れでした。石切場と工場を増やすか、強化しましょう。";
    if(S.towers.reduce((v,k)=>v+n(k),0)<5)return "塔が少なめでした。赤い矢印の方角に、塔を集めましょう。";
    if(n("mine")<8)return "星鉄が足りませんでした。索道塔で範囲を広げ、採掘機を増やしましょう。";
    if(!n("lab"))return "研究所がありませんでした。研究すると、強い塔を建てられます。";
    return "同じ塔を増やすより、強化と研究を進めるほうが強くなります。砲撃要請と炊き出しも使いましょう。";
  }
  function rematch(){const m=match;if(m?.net&&m.meAgain&&m.rivalAgain&&siegeNet.host){m.meAgain=m.rivalAgain=false;siegeNet.deal()}}

  // ---- Panels ------------------------------------------------------------
  function research(){
    if(!match||match.done||waiting())return;const s=match.me,list=make("div","sg-tree");
    const points=make("p","sg-best");
    const rows=[...new Set(S.studies.filter(v=>!(v.duel&&s.solo)).map(v=>v.row))];
    const show=focus=>{
      points.textContent="研究点　"+Math.floor(s.rp)+(S.count(s,"lab")?"":"　研究所を建てると増えていく");list.replaceChildren();
      for(const name of rows){
        const row=make("div","sg-line");row.append(make("h3","",name));
        for(const v of S.studies.filter(v=>v.row===name)){
          const done=S.has(s,v.id),can=S.ready(s,v.id),b=push("","tool",()=>{if(S.learn(s,v.id)){drain();show(v.id)}});b.dataset.id=v.id;b.dataset.state=done?"done":can?s.rp>=v.cost?"go":"wait":"shut";
          b.append(make("b","",v.name),make("small","",v.note),make("i","",done?"完了":can?"研究点 "+v.cost:"「"+S.study[v.from]?.name+"」の後"));b.disabled=b.dataset.state!=="go";row.append(b)}
        list.append(row)}
      if(focus)(list.querySelector("[data-state=go]")||dom.sheet.querySelector(".sg-close"))?.focus();
    };
    const close=push("戻る","primary sg-close",shut,true);show();
    panel({title:"研究",tag:match.net?"オンライン中は時間が止まりません":"",kind:"study",light:true,escape:shut,body:[points,list,close]});
  }
  function ledger(){
    if(!match||match.done||waiting())return;const s=match.me,list=make("div","sg-ledger"),label={ore:["星鉄","mine"],rice:["米","paddy"],stone:["石","quarry"],coal:["石炭","coal"],shell:["砲弾","shells"],round:["銃弾","rounds"],volt:["電力","power"]};
    for(const [k,made,used] of S.rates(s)){
      const [name,of]=label[k],n=S.count(s,of);if(!n&&!used)continue;
      const row=make("div"),short=used>made*1.02,bar=make("progress");bar.max=Math.max(made,used,1);bar.value=made;
      row.dataset.short=String(short);row.append(picture(of),make("b","",name),make("span","",S.kinds[of].name+" "+n+"基"),bar,make("i","","毎分 "+Math.round(made)+(used?"　最大の消費 "+Math.round(used):"")),make("small","",short?"足りなくなることがある":""));list.append(row)}
    if(!list.children.length)list.append(make("p","","まだ何も作っていません。"));
    const dry=s.b.filter(b=>b&&!b.raise&&(S.kinds[b.k].ammo&&b.ammo<=0||b.dry)).length;
    panel({title:"生産の一覧",tag:dry?"弾か電力が切れた塔　"+dry+"基":"",kind:"ledger",light:true,escape:shut,body:[list,push("戻る","primary",shut,true)]});
  }
  function pause(){
    if(!match||match.done||waiting())return;
    const s=match.me,list=make("div","sg-stack");
    list.append(push("再開","primary",shut,true),push("遊び方","tool",()=>help()));
    if(padOn()){list.append(push("研究","tool",()=>{shut();research()}));if(match.rival)list.append(push("相手の拠点を見る","tool",()=>{shut();visit()}));else if(s.phase==="day")list.append(push("夜を呼ぶ","tool",()=>{shut();S.hurry(s)}))}
    if(typeof openSettings==="function")list.append(push("設定","tool",openSettings));
    if(match.solo)list.append(push("保存して、タイトルへ戻る","tool",()=>{keep(s);leave()}));
    list.append(push(match.net?"降参して退出":match.solo?"この防衛をやめる":"やめる","tool",()=>{
      panel({title:match?.net?"降参しますか":"やめますか",kind:"menu",escape:()=>{shut();pause()},body:[make("p","",match?.net?"相手の勝ちになります。":match?.solo?"続きのデータは消えます。最高記録は残ります。":"この対戦は保存されません。"),push("続ける","primary",shut,true),push(match?.net?"降参する":"タイトルへ戻る","tool",()=>{if(match?.solo)keep(null);leave()})]})}));
    panel({title:match.net?"メニュー":"一時停止",tag:match.net?"オンライン中は時間が止まりません":"",kind:"menu",escape:shut,body:[list]});
  }
  function help(){
    const list=make("dl","sg-help"),duel=!match?.solo;
    for(const [a,b] of [
      ["目的",duel?"相手の本部の体力を0にすると勝ち。毎晩の敵は両方の工区を同じように襲う。":"毎晩来る敵から本部を守り、できるだけ多くの夜を越える。5夜ごとに、おにぎり部長が来る。"],
      ["掘る","採掘機は、鉱石の上下左右に1マス空けて置く。1つの鉱石に4基まで。石、石炭、湿地も同じ。"],
      ["範囲を広げる","施設は、明るい範囲にだけ建つ。索道塔を建てると霧が晴れて範囲が広がり、遠くの鉱石に届く。"],
      ["弾を運ぶ","石切場、砲弾工場、大砲の順に、荷が自動で運ばれる。塔に赤い印が出たら弾切れ。電磁塔と熱線塔は、発電所の電力を使う。"],
      ["研究と強化","研究所で研究点をため、新しい塔や力を解禁する。施設は10段階まで強化でき、同じ種類をまとめて強化もできる。"],
      ...(duel?[["攻める","召集所を建てて、送る敵を選ぶ。集まった敵は、夜になると相手の拠点へ向かう。"]]:[]),
      ["操作",padOn()?"スティックで場所を選び、"+gamepad.ok+"で建てる。LBとRB（L1とR1）で施設を切りかえ、スタートボタンでメニュー。":touch()?"下の施設を選び、地図をタップで場所を決め、もう一度タップで建てる。防壁はなぞって続けて置ける。1本指で地図を動かし、2本指で拡大と縮小。":"Q・W・E・Rで施設の組を選び、同じキーで次の施設へ。クリックで建て、右クリックで取り消し。防壁はなぞって続けて置ける。地図はドラッグか矢印キー、拡大はホイール、Hで本部へ。施設を選んで、Aで強化、Sで上げられるだけ、Dで同じ種類をすべて、Xで段階をそろえる、Deleteで撤去。Spaceで一時停止、Fで早送り。停止中も建てられる。"]]){
      list.append(make("dt","",a),make("dd","",b))}
    panel({title:"遊び方",kind:"menu",escape:()=>{shut();pause()},body:[list,push("戻る","primary",()=>{shut();pause()},true)]});
  }

  // The chosen building is described above the rack; its buttons are at the lower left, and the match goes on.
  const gains={mine:"採掘量が増える",paddy:"実りが速くなる",quarry:"石を速く切り出す",coal:"石炭を速く掘る",shells:"砲弾作りが速くなる",rounds:"銃弾作りが速くなる",lab:"研究点が速くたまる",camp:"召集が速くなる",power:"発電が速く、蓄電も増える",cannon:"威力60%と射程が上がる",gun:"威力60%と射程が上がる",tesla:"威力60%と射程が上がる",laser:"威力60%と射程が上がる",wall:"丈夫になる",spikes:"傷を増やし、丈夫になる",lamp:"範囲が広がる",shield:"受け止める力が増える"};
  function choose(i){
    chosen=i;const p=dom.plot,b=match?.me.b[i];p.replaceChildren();p.hidden=b?.k!=="camp";if(!b){chosen=-1;return}
    if(b.k!=="camp")return;
    const row=make("div","sg-units");
    for(const k of S.party){const t=S.recruits[k],shut=t.need&&!S.has(match.me,t.need),u=push("","tool",()=>{b.unit=k;b.halt=false;play("click",.1);choose(i)});
      u.setAttribute("aria-pressed",String(b.unit===k&&!b.halt));u.disabled=!!shut;u.append(picture(k),make("b","",t.name),make("small","",shut?"研究「"+S.study[t.need].name+"」で解禁":t.note),make("i","","星鉄"+t.ore+"・米"+t.rice));row.append(u)}
    const halt=push("","tool",()=>{b.halt=!b.halt;choose(i)});halt.setAttribute("aria-pressed",String(!!b.halt));halt.append(make("b","","召集を休む"),make("small","","星鉄と米をためたい時に"));row.append(halt);
    p.append(make("h3","","相手へ送り込む敵を選ぶ"),row);
  }
  function chosenText(s,b){
    const k=S.kinds[b.k],load=k.ammo?"弾 "+Math.floor(b.ammo)+"/"+S.cap(b):b.k==="shells"?"石 "+b.stone:b.k==="rounds"?"石 "+b.stone+"・石炭 "+b.coal:b.k==="power"?"石炭 "+b.coal:b.k==="camp"?"米 "+b.rice+(b.halt?"・休止中":b.busy>0?"・召集中":""):"";
    const top=b.lv>=S.maxLevel,lift=b.k==="relay"?"":top?"最大まで強化済み":"強化 星鉄 "+S.upgradePrice(s,b)+"："+gains[b.k];
    return [k.name+(b.k==="relay"?"":" Lv."+b.lv),[b.raise?"建設中":"耐久 "+Math.ceil(b.hp)+"/"+b.max,load,S.linked(s,b.i)?"":"範囲外で止まっている",lift,"撤去 +"+S.refund(s,b)].filter(Boolean).join("　")];
  }
  function raise(){if(chosen>=0&&match&&!match.done&&S.upgrade(match.me,chosen))drain()}
  function raiseMax(){if(chosen<0||!match||match.done||match.me.b[chosen]?.k==="relay")return;const n=S.upgradeMax(match.me,chosen);if(n)drain()}
  function raiseAll(even=false){const b=match?.me.b[chosen];if(!b||match.done||b.k==="relay")return;const n=S.upgradeAll(match.me,b.k,even?b.lv:S.maxLevel);if(n){drain();say(S.kinds[b.k].name+"を合わせて"+n+"段階強化",1.8)}}
  function scrap(){if(chosen<0||!match||match.done)return;S.sell(match.me,chosen);drain();choose(-1)}

  // ---- Controls ----------------------------------------------------------
  function select(k){
    if(k&&S.kinds[k]&&match&&!S.open(match.me,k)){const v=S.kinds[k];say("研究「"+(v.any||[v.need]).map(id=>S.study[id].name).join("」か「")+"」で解禁",2);play("fail",.05);return}
    tool=k;aimed=false;if(k)choose(-1);
    for(const [id,{b}] of dom.keys)b.setAttribute("aria-pressed",String(id===k));
    if(k)dom.keys.get(k).b.scrollIntoView?.({block:"nearest",inline:"nearest"});
  }
  // The other yard lies across the river, on the same ground.
  function visit(){if(!match?.rival)return;const there=cam.x<size+BANK*Z;cam.x=there?size*1.5+BANK*Z:size/2;cam.y=size/2;if(there)choose(-1);hold()}
  function spend(k,x=S.C,y=S.C){
    const s=match?.me,p=S.powers[k];if(!s||match.done||waiting())return;
    if(S.use(s,k,x,y)){drain();return}
    say(s.cool[k]>0?"あと"+Math.ceil(s.cool[k])+"秒で使えます":"米が足りません（"+p.rice+"必要）",1.6);play("fail",.05);
  }
  // Press on a plot. quiet: part of a stroke, so no complaints and no panels.
  function act(i,quiet=false){
    const s=match.me;if(match.done||waiting()||i<0)return;cur=i;if(tool==="feast"){spend(tool);return}
    if(tool==="raid"){spend("raid",X(i),Y(i));return}
    if(!tool||s.b[i]&&!quiet){const b=s.b[i];if(b){if(tool)select("");choose(i);play("click",.07)}else choose(-1);return}
    const p=S.build(s,tool,i);
    if(p.ok)drain();
    else if(!quiet){say(p.why+(p.cost?"（"+p.cost+"必要）":""),1.6);play("fail",.05)}
  }
  const back=()=>{if(tool)select("");else if(chosen>=0)choose(-1);else pause()};

  const chosenButtons=()=>[...dom.acts.querySelectorAll("button:not(:disabled)"),...dom.plot.querySelectorAll("button:not(:disabled)")];
  function bindPointer(v){
    const down=new Map();let stroke=null,pinch=0,button=0;
    // stroke: {id,x,y,sx,sy,moved,paint,again}
    v.addEventListener("pointerdown",e=>{
      if(!match||waiting())return;v.setPointerCapture(e.pointerId);down.set(e.pointerId,[e.clientX,e.clientY]);
      if(down.size===2){pinch=spread();if(stroke)stroke.moved=true;stroke=stroke&&{...stroke,paint:false,two:true};return}
      if(down.size>2)return;
      button=e.button;const i=cellAt(e.clientX,e.clientY),mouse=e.pointerType==="mouse";
      stroke={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,mouse,again:aimed&&i===cur,paint:button===0&&!!tool&&S.flat(tool)&&(mouse||aimed||!match.me.b[i]&&i>=0&&S.linked(match.me,i)),first:i};
      if(button===0){cur=i;aimed=i>=0}
    });
    const spread=()=>{const [a,b]=[...down.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])},middle=()=>{const [a,b]=[...down.values()];return [(a[0]+b[0])/2,(a[1]+b[1])/2]};
    v.addEventListener("pointermove",e=>{
      if(!match||waiting())return;const i=cellAt(e.clientX,e.clientY);
      if(!down.has(e.pointerId)){if(e.pointerType==="mouse"){cur=i;aimed=i>=0}return}
      const was=down.get(e.pointerId),mid=down.size===2&&middle();down.set(e.pointerId,[e.clientX,e.clientY]);
      if(down.size===2){
        const now=spread(),m=middle(),r=v.getBoundingClientRect();cam.x-=(m[0]-mid[0])*dpr/cam.z;cam.y-=(m[1]-mid[1])*dpr/cam.z;hold();
        if(now>pinch*1.22){zoom(1,m[0]-r.left,m[1]-r.top);pinch=now}else if(now<pinch/1.22){zoom(-1,m[0]-r.left,m[1]-r.top);pinch=now}
        return;
      }
      if(!stroke||stroke.id!==e.pointerId||stroke.two)return;
      if(!stroke.moved&&Math.hypot(e.clientX-stroke.x,e.clientY-stroke.y)<(stroke.mouse?5:9))return;
      if(stroke.paint){
        // Fill every plot along the stroke, even when the pointer is fast.
        if(!stroke.moved){stroke.moved=true;act(stroke.first,true)}
        if(i>=0){let x=X(cur),y=Y(cur);for(let n=0;n<80&&S.at(x,y)!==i;n++){const dx=X(i)-x,dy=Y(i)-y;if(Math.abs(dx)>=Math.abs(dy))x+=Math.sign(dx);else y+=Math.sign(dy);act(S.at(x,y),true)}cur=i}
        aimed=true;return;
      }
      stroke.moved=true;cam.x-=(e.clientX-was[0])*dpr/cam.z;cam.y-=(e.clientY-was[1])*dpr/cam.z;hold();
      if(!stroke.mouse)aimed=false;
    });
    const up=(e,cancel)=>{
      down.delete(e.pointerId);if(down.size)return;const p=stroke;stroke=null;if(!p||cancel||!match||waiting()||p.moved||p.two)return;
      if(button===2){if(tool)select("");else if(chosen>=0)choose(-1);return}
      if(button)return;
      const b=match.me.b[p.first];
      // A finger covers the plot, so the first tap only shows the plan.
      if(p.mouse||!tool||p.again||b){act(p.first);if(!p.mouse)aimed=false}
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
    b.addEventListener("pointerup",e=>{if(from?.[2]){b.dragged=true;setTimeout(()=>b.dragged=false,60);if(over(e)&&tool===k){act(cur);if(e.pointerType!=="mouse")aimed=false}}from=null});
    b.addEventListener("pointercancel",()=>{from=null;aimed=false});
  }
  function bindMap(c){
    const go=e=>{if(!match||waiting())return;const r=c.getBoundingClientRect();cam.x=(e.clientX-r.left)/r.width*wide();cam.y=(e.clientY-r.top)/r.height*size;hold()};
    c.addEventListener("pointerdown",e=>{c.setPointerCapture(e.pointerId);go(e)});c.addEventListener("pointermove",e=>{if(e.buttons)go(e)});c.addEventListener("touchend",e=>e.preventDefault(),{passive:false});
  }
  const moves={ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1],ArrowLeft:[-1,0]};
  window.addEventListener("keydown",e=>{
    if(!dom?.root.open&&!dom?.sheet.open)return;
    const other=[...document.querySelectorAll("dialog[open]")].some(d=>d!==dom.root&&d!==dom.sheet);if(other)return;
    if(dom.sheet.open){
      // Panels: arrows walk through the buttons. Everything else stays native.
      if(e.target instanceof HTMLInputElement&&e.code!=="ArrowDown"&&e.code!=="ArrowUp"){e.stopPropagation();return}
      if(moves[e.code]&&e.isTrusted){
        const list=[...dom.sheet.querySelectorAll("button:not(:disabled),input")].filter(n=>n.offsetParent),n=list.indexOf(document.activeElement),[x,y]=moves[e.code];
        list[(n+(x+y>0?1:list.length-1)+list.length)%list.length]?.focus();e.preventDefault();
      }else if(e.code==="KeyG"&&dom.sheet.dataset.kind==="study"&&!e.repeat)shut();
      e.stopPropagation();return;
    }
    if(!match||e.ctrlKey||e.metaKey||e.altKey)return;
    e.stopPropagation();const code=e.code;
    if(!e.isTrusted){
      // A controller steers a cursor instead of the view, and walks through the panel of a chosen building.
      if(chosen>=0&&!tool){
        const list=chosenButtons(),n=list.indexOf(document.activeElement);
        if(moves[code])list[(n+(moves[code][0]+moves[code][1]>0?1:n<0?0:list.length-1)+list.length)%list.length]?.focus();
        else if(code==="Space"){const b=list[Math.max(0,n)],at=Math.max(0,n);b?.click();if(chosen>=0)chosenButtons()[at]?.focus()}
        else if(code==="Escape")choose(-1);else if(code==="KeyQ"||code==="KeyE"){choose(-1);select(tools[0]);aimed=true}
        e.preventDefault();return;
      }
      if(moves[code]){const x=X(cur<0?S.coreAt:cur)+moves[code][0],y=Y(cur<0?S.coreAt:cur)+moves[code][1];if(S.inside(x,y)){cur=S.at(x,y);aimed=true;centre(cur,true)}}
      else if(code==="Space"){if(!aimed){aimed=true;centre(cur,true)}else act(cur);aimed=true}
      else if(code==="KeyQ"||code==="KeyE"){const list=tools.filter(k=>S.powers[k]||S.open(match.me,k));const n=list.indexOf(tool);select(list[(n+(code==="KeyE"?1:n<0?0:list.length-1)+list.length)%list.length]);aimed=true;play("click",.07)}
      else if(code==="Escape")back();
      e.preventDefault();return;
    }
    if(e.target instanceof HTMLButtonElement&&code==="Enter")return;
    if(moves[code]){e.preventDefault();held.add(code)}
    else if(code==="Space"){e.preventDefault();if(!e.repeat&&!match.net)setSpeed(match.speed?0:match.was||1)}
    else if(e.repeat)return;
    else if(S.groups[code.slice(3)]&&code.length===4){
      // The same key walks through its group, over what is still locked.
      const list=S.groups[code.slice(3)].filter(k=>S.powers[k]||S.open(match.me,k));if(!list.length)return;
      const k=list[(list.indexOf(tool)+1)%list.length];select(k);aimed=cur>=0&&!touch()}
    else if(code==="KeyG")research();
    else if(code==="KeyL")ledger();
    else if(code==="KeyO")ranges=!ranges;
    else if(code==="KeyF")faster();
    else if(code==="KeyV")visit();
    else if(code==="KeyN"){if(!match.net&&!match.done)S.hurry(match.me)}
    else if(code==="KeyH")centre(S.coreAt);
    else if(code==="KeyA")raise();
    else if(code==="KeyS")raiseMax();
    else if(code==="KeyD")raiseAll();
    else if(code==="KeyX")raiseAll(true);
    else if(code==="Delete"||code==="Backspace")scrap();
    else if(code==="Equal"||code==="NumpadAdd"||code==="Semicolon")zoom(1);
    else if(code==="Minus"||code==="NumpadSubtract")zoom(-1);
    else if(code==="Enter"){if(tool==="feast")spend(tool);else if(aimed)act(cur)}
    else if(code==="KeyP"){e.preventDefault();pause()}
    else if(code==="Escape"){e.preventDefault();back()}
  },true);
  window.addEventListener("keyup",e=>held.delete(e.code),true);window.addEventListener("blur",()=>held.clear());
  // The keyboard's Space is the pause key, never a press on the last button.
  window.addEventListener("keyup",e=>{if(e.code==="Space"&&dom?.root.open&&!dom.sheet.open)e.preventDefault()},true);
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&match&&!match.net&&!waiting())pause()});
  window.addEventListener("gamepaddisconnected",()=>{if(match&&!match.net&&!waiting())pause()});

  // ---- Reading out -------------------------------------------------------
  function say(text,seconds=2){dom.notice.textContent=text;dom.notice.hidden=false;noticeUntil=performance.now()+seconds*1000}
  function lesson(s){
    if(bag.taught||s.free)return null;
    const n=k=>S.count(s,k),wants=[["mine",2,"光っている鉱石の上下左右に置く。まず2基"],["quarry",1,"石の上下左右に置く"],["shells",1,"石を砲弾に変える。どこに置いてもよい"],["cannon",2,"赤い矢印が、今夜敵の来る方角。そちら側に2基置く"],["lab",1,"研究点がたまったら「研究」で新しい施設を解禁する"],["mine",4,"採掘機を4基に増やす"]];
    for(const [k,c,t] of wants)if(n(k)<c)return S.kinds[k].on&&!s.b.some((_,i)=>S.fits(s,k,i))?["relay","範囲の端に置くと、その先まで建てられる"]:[k,t];
    bag.taught=true;store();say("準備完了。施設を選んで強化し、範囲を広げよう",4);return null;
  }
  const short=n=>n>=1e6?(n/1e6).toFixed(1)+"M":n>=1e4?(n/1e3).toFixed(1)+"k":String(Math.floor(n));
  let mapAt=0;
  function hud(now){
    const {me:s,rival:r}=match,d=dom;
    if(!d.notice.hidden&&now>noticeUntil)d.notice.hidden=true;
    for(const [box,v] of [[d.me,s],[d.foe,r]])if(v){put(box.p,"value",v.hp);put(box.v,"textContent",Math.ceil(v.hp/S.coreHp*100)+"%")}
    put(d.me.b,"textContent",match.solo?"本部":names[0]);d.me.d.dataset.hit=s.coreFlash>0;
    const left=Math.max(0,Math.ceil(s.timer));
    put(d.night,"textContent","第"+s.night+"夜");put(d.timer,"textContent",s.free&&s.phase==="day"&&!s.call?"昼":(s.phase==="day"?"夜まで ":"朝まで ")+left);
    d.root.dataset.phase=s.phase;d.root.dataset.soon=s.phase==="day"&&left<=5&&!s.free;
    const st=d.stat;put(st.ore.n,"textContent",s.free?"∞":short(s.ore));put(st.ore.more,"textContent",s.income?"+"+Math.round(s.income)+"/秒":"");put(st.rice.n,"textContent",short(s.rice));
    put(st.rp.n,"textContent",s.free?"∞":short(s.rp));put(st.power.n,"textContent",Math.floor(s.power)+"/"+Math.round(S.store(s)));st.power.box.hidden=!S.has(s,"electro")&&!s.free;
    d.speed.forEach((b,n)=>b.setAttribute("aria-pressed",String(n===2?match.speed>1:match.speed===n)));put(d.fast,"textContent",match.speed>1?"×"+match.speed:"");d.aim.setAttribute("aria-pressed",String(ranges));
    d.call.hidden=match.net||s.phase!=="day";d.spy.hidden=!r;d.study.classList.toggle("ready",S.studies.some(v=>S.ready(s,v.id)&&s.rp>=v.cost)&&!s.free);
    if(r){
      const text=S.party.map(k=>r.squad[k]).join();
      if(d.squad.dataset.v!==text){d.squad.dataset.v=text;d.squad.replaceChildren();
        const some=S.party.filter(k=>r.squad[k]);if(some.length)d.squad.append(make("small","","相手が召集中"));
        for(const k of some){const n=make("span");n.append(picture(k,1),make("b","",String(r.squad[k])));n.title=S.recruits[k].name;d.squad.append(n)}}
    }else if(d.squad.dataset.v!==String(s.night)+s.phase){
      // Alone: what tonight brings.
      d.squad.dataset.v=String(s.night)+s.phase;d.squad.replaceChildren();if(!s.free||s.phase==="night"){d.squad.append(make("small","","今夜の敵"));
      for(const [k,n] of Object.entries(S.nightPlan(s).list))if(n){const o=make("span");o.append(picture(k),make("b","",String(n)));d.squad.append(o)}}
    }
    const hint=lesson(s);
    for(const [k,{b,cost}] of d.keys){
      const p=S.powers[k];let t="",off=false,shut=false;
      if(p){t=s.cool[k]>0?Math.ceil(s.cool[k])+"秒":"米"+p.rice;off=!s.free&&(s.cool[k]>0||s.rice<p.rice)}
      else{const c=S.price(s,k);shut=!S.open(s,k);t=shut?"研究":String(c);off=s.ore<c;b.hidden=shut&&S.kinds[k].duel}
      put(cost,"textContent",t);b.classList.toggle("off",off);b.classList.toggle("shut",shut);b.classList.toggle("hint",hint?.[0]===k&&tool!==k);
    }
    let title="",line="";const b=chosen>=0?s.b[chosen]:null;if(chosen>=0&&(!b||match.done))choose(-1);
    const peek=over&&over!==tool?over:"",show=peek||tool;
    if(show){
      const k=about(show),kind=S.kinds[show],shut=kind&&!S.open(s,show);title=k.name;line=k.note;
      if(shut)line="研究「"+(kind.any||[kind.need]).map(id=>S.study[id].name).join("」か「")+"」で解禁　"+k.note;
      else if(kind){
        title+="　星鉄 "+S.price(s,show);if(hint&&!peek)line=hint[0]===tool?hint[1]:"次は「"+S.kinds[hint[0]].name+"」を選ぼう";
        const p=!peek&&aimed&&cur>=0?S.plan(s,tool,cur):null;
        if(p&&!p.ok&&!s.b[cur])line=p.why+(p.cost?"（"+p.cost+"必要）":"");
        else if(p?.ok&&(padOn()||touch()))line=padOn()?gamepad.ok+"で建てる":"もう一度タップで建てる";
      }else title+="　米 "+k.rice;
    }else if(b)[title,line]=chosenText(s,b);
    else if(hint){title="次は「"+S.kinds[hint[0]].name+"」";line=hint[1]}
    d.info.hidden=!title;put(d.title,"textContent",title);put(d.text,"textContent",line);d.drop.hidden=!tool&&!b;
    d.flag.hidden=match.speed!==0;
    const can=b&&b.k!=="relay"&&!b.raise,cost=can&&b.lv<S.maxLevel?S.upgradePrice(s,b):Infinity,mates=can?s.b.filter(c=>c?.k===b.k&&!c.raise):[],low=mates.reduce((v,c)=>c.lv<S.maxLevel?Math.min(v,S.upgradePrice(s,c)):v,Infinity),under=can?mates.filter(c=>c.lv<b.lv).reduce((v,c)=>Math.min(v,S.upgradePrice(s,c)),Infinity):Infinity;
    d.acts.dataset.on=String(!!b);d.up.disabled=d.most.disabled=!(s.ore>=cost);d.all.disabled=!(s.ore>=low);d.even.disabled=!(s.ore>=under);d.out.disabled=!b;
    if(now-mapAt>200){mapAt=now;minimap(now)}
  }

  // ---- The yard ----------------------------------------------------------
  const landInk={0:"#2c2738",1:"#eda236",2:"#3c7e3e",3:"#7f8a9c",4:"#e9e6d4",5:"#0c0b13",6:"#2b66b4"};
  function chart(g,s,k,o=0){for(let i=0;i<N*N;i++){const v=s.map[i];g.fillStyle=landInk[v];g.fillRect(X(i)*k+o,Y(i)*k,k,k);if(S.deposit(v)&&k>1){g.fillRect(X(i)*k+o-1,Y(i)*k-1,k+2,k+2)}}}
  function sketch(g,s,team,o,now){
    const k=4;g.save();g.translate(o,0);chart(g,s,k);if(!s.free)g.drawImage(clouds(s),0,0,N*k,N*k);
    for(const b of s.b)if(b){g.fillStyle=b.flash>0||b.hp<b.max*.4?"#fff":S.towers.includes(b.k)?A.glow[team]:b.k==="wall"?"#8fa6ba":"#d2a4ff";g.fillRect(X(b.i)*k,Y(b.i)*k,k,k)}
    g.fillStyle=A.glow[team];g.fillRect((S.C-1)*k,(S.C-1)*k,k*3,k*3);g.fillStyle="#fff";g.fillRect(S.C*k,S.C*k,k,k);
    g.fillStyle="#ff4d3d";for(const f of s.foes)g.fillRect(Math.round(f.x*k),Math.round(f.y*k),3,3);
    if(!s.free&&!team&&(s.phase==="day"||s.timer>25)&&Math.floor(now/300)%2)for(const i of S.nightPlan(s).gates){g.fillStyle="#ff4d3d";g.fillRect(clamp(X(i)-1,0,N-3)*k,clamp(Y(i)-1,0,N-3)*k,k*3,k*3)}
    g.restore();
  }
  function minimap(now){
    const g=dom.m,k=4;sketch(g,match.me,0,0,now);if(match.rival){g.fillStyle="#2b66b4";g.fillRect(N*k,0,BANK*k,N*k);sketch(g,match.rival,1,(N+BANK)*k,now)}
    const w=dom.view.width/cam.z/Z*k,h=dom.view.height/cam.z/Z*k;g.strokeStyle="#fff";g.lineWidth=1;g.strokeRect(Math.round(cam.x/Z*k-w/2)+.5,Math.round(cam.y/Z*k-h/2)+.5,Math.round(w),Math.round(h));
  }
  // Fog lifts round the headquarters and every relay. Redrawn only when a relay comes or goes.
  function clouds(s){
    const {posts}=S.network(s),key=posts.join()+S.has(s,"rope");if(s.fog?.key!==key)Object.defineProperty(s,"fog",{value:{key,c:A.fog(s,posts.map(p=>[X(p),Y(p),S.span(s,{k:p===S.coreAt?"core":"relay"})+1.6]))},configurable:true,enumerable:false});return s.fog.c;
  }
  function frame(g,x,y,c){g.fillStyle=c;for(const [a,b,w,h] of [[0,0,9,2],[0,0,2,9],[23,0,9,2],[30,0,2,9],[0,30,9,2],[0,23,2,9],[23,30,9,2],[30,23,2,9]])g.fillRect(x+a,y+b,w,h)}
  function ring(g,x,y,r,c,n=20){g.fillStyle=c;for(let i=0;i<n*2;i++){const a=i*Math.PI/n;g.fillRect(Math.round(x+Math.cos(a)*r)-1,Math.round(y+Math.sin(a)*r)-1,2,2)}}
  function streak(g,x,y,ex,ey,c,z,shake=0){const n=Math.max(1,Math.ceil(Math.hypot(ex-x,ey-y)/3));g.fillStyle=c;for(let i=0;i<=n;i++){const j=shake&&i&&i<n?(Math.sin(i*12.9+x)*43758.5%1)*shake:0;g.fillRect(Math.round(x+(ex-x)*i/n+j)-z/2,Math.round(y+(ey-y)*i/n-j)-z/2,z,z)}}
  // Pipes run along the gaps between plots; pillars are joined by a beam of light.
  const pipes=new Map();
  function pipe(a,b){
    const key=a*2000+b;let p=pipes.get(key);if(p)return p;
    const ax=X(a)*Z+H,ay=Y(a)*Z+H,bx=X(b)*Z+H,by=Y(b)*Z+H,list=[[ax,ay]];
    if(ax!==bx&&ay!==by||Math.abs(ax-bx)+Math.abs(ay-by)>Z){
      const gy=ay+(by<ay?-H:H),gx=bx+(ax<bx?-H:H);
      list.push([ax,gy],[gx,gy]);if(by!==gy)list.push([gx,by]);
    }
    list.push([bx,by]);p={list,len:0};for(let n=1;n<list.length;n++)p.len+=Math.abs(list[n][0]-list[n-1][0])+Math.abs(list[n][1]-list[n-1][1]);
    if(pipes.size>6000)pipes.clear();pipes.set(key,p);return p;
  }
  function along({list,len},t){let d=len*t;for(let n=1;n<list.length;n++){const [x,y]=list[n-1],[u,v]=list[n],l=Math.abs(u-x)+Math.abs(v-y);if(d<=l&&l)return [x+(u-x)*d/l,y+(v-y)*d/l];d-=l}return list[list.length-1]}
  function duct(g,p,wide,c){g.fillStyle=c;for(let n=1;n<p.list.length;n++){const [x,y]=p.list[n-1],[u,v]=p.list[n];g.fillRect(Math.min(x,u)-wide/2,Math.min(y,v)-wide/2,Math.abs(u-x)+wide,Math.abs(v-y)+wide)}}
  function beam(g,a,b,time){const ax=X(a)*Z+H,ay=Y(a)*Z+H,bx=X(b)*Z+H,by=Y(b)*Z+H;g.globalAlpha=.4+.1*Math.sin(time*3);streak(g,ax,ay,bx,by,"#45a0e6",6);g.globalAlpha=.9;streak(g,ax,ay,bx,by,"#aeeaff",2);g.globalAlpha=1}
  function draw(time=performance.now()/1000){
    if(!match||!dom)return;
    const g=dom.g,W=dom.view.width,V=dom.view.height,[ox,oy]=origin();
    g.setTransform(1,0,0,1,0,0);g.fillStyle="#23262f";g.fillRect(0,0,W,V);g.imageSmoothingEnabled=false;
    const at=o=>{g.setTransform(cam.z,0,0,cam.z,ox+o*cam.z,oy);return [-ox/cam.z-o,-oy/cam.z,W/cam.z,V/cam.z]};
    const far=size+BANK*Z;
    if(match.rival){const v=at(size);if(v[0]<BANK*Z&&v[0]+v[2]>0)g.drawImage(A.river(),0,0);const r=at(far);if(r[0]+r[2]>0)yard(g,match.rival,1,time,r)}
    const v=at(0);if(v[0]<size)yard(g,match.me,0,time,v);
    const s=match.me;at(0);
    if(!s.free&&(s.phase==="day"||s.timer>S.nightLength-5)&&cam.x<far)gates(g,s,time,...v);
    if(!match.done)ghost(g,s,time);
  }
  // One yard, in its own coordinates. view: the part of it on the screen.
  function yard(g,s,team,time,[vx,vy,vw,vh]){
    const x0=vx-40,y0=vy-48,x1=vx+vw+16,y1=vy+vh+16,sight=(x,y)=>x>x0&&x<x1&&y>y0&&y<y1,mine=team===0;
    g.save();g.beginPath();g.rect(0,0,size,size);g.clip();
    g.drawImage(A.ground(s),0,0);
    const net=S.network(s),kind=mine&&S.kinds[tool];
    if(team){g.globalAlpha=.16;g.fillStyle="#6c3ab0";g.fillRect(0,0,size,size);g.globalAlpha=1}
    if(s.phase==="night"){g.globalAlpha=.34*(s.mirror?1:Math.min(1,(S.nightLength-s.timer)/2,s.timer/2));g.fillStyle="#0a0c34";g.fillRect(0,0,size,size);g.globalAlpha=1}
    // While something is being placed, plots out of reach go dark and the right spots light up.
    if(kind){
      g.fillStyle="#08070f70";for(let i=0;i<N*N;i++)if(net.hook[i]<0&&sight(X(i)*Z,Y(i)*Z))g.fillRect(X(i)*Z,Y(i)*Z,Z,Z);
      if(kind.on){const c=Math.floor(time*3)%2?"#fff6bd":"#eda236";for(let i=0;i<N*N;i++)if(sight(X(i)*Z,Y(i)*Z)){
        if(s.map[i]===kind.on){if(net.hook[i]>=0)frame(g,X(i)*Z,Y(i)*Z,c)}
        else if(S.fits(s,tool,i)){g.fillStyle="#8dffb050";g.fillRect(X(i)*Z+4,Y(i)*Z+4,24,24)}}}
    }
    const near=s.b.filter(b=>b&&sight(X(b.i)*Z,Y(b.i)*Z));
    // Rails, pipes, wall links: everything that lies under the buildings.
    const lines=[];for(const b of s.b)if(b&&!S.flat(b.k)&&b.k!=="relay"&&net.hook[b.i]>=0)lines.push(pipe(b.i,net.hook[b.i]));
    for(const [w,c] of [[10,"#1d2138"],[6,"#3a3f6a"],[2,"#272b4c"]])for(const p of lines)duct(g,p,w,c);
    for(const b of near)if(S.kinds[b.k].on){const v=S.vein(s,b.k,b.i);if(v>=0)A.track(g,X(b.i)*Z+H,Y(b.i)*Z+H,(X(b.i)+X(v)*2)*Z/3+H,(Y(b.i)+Y(v)*2)*Z/3+H)}
    const wall=i=>s.b[i]?.k==="wall";
    for(const b of near)if(b.k==="wall")for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){
      const x=X(b.i)+dx,y=Y(b.i)+dy;if(!S.inside(x,y)||!wall(S.at(x,y))||dx&&dy&&(wall(S.at(x,Y(b.i)))||wall(S.at(X(b.i),y))))continue;
      for(const [z,c] of [[10,ink],[8,"#5f7490"],[3,"#8fa6ba"]])streak(g,X(b.i)*Z+H,Y(b.i)*Z+H-(z===3?2:0),x*Z+H,y*Z+H-(z===3?2:0),c,z)}
    for(const b of near)if(b.k==="spikes")A.building(g,s,b,team,time);
    for(const c of s.crates){
      const a=c.path[c.n],b=c.path[Math.min(c.n+1,c.path.length-1)],post=i=>net.link.has(i);
      const [x,y]=post(a)&&post(b)?[(X(a)+(X(b)-X(a))*c.t)*Z+H,(Y(a)+(Y(b)-Y(a))*c.t)*Z+H]:post(a)?along(pipe(b,a),1-c.t):along(pipe(a,b),c.t);if(!sight(x,y))continue;
      const p=Math.round(x),q=Math.round(y);g.fillStyle=ink;g.fillRect(p-3,q-3,6,6);g.fillStyle={ore:"#ffd667",rice:"#fffff2",shell:"#ff7a54",round:"#f0a866",stone:"#c2bfb8",coal:"#7f8a9c"}[c.kind];g.fillRect(p-2,q-2,4,4);
    }
    for(const b of near)if(S.kinds[b.k].on&&!b.raise&&b.work>0){const v=S.vein(s,b.k,b.i);if(v>=0)tug(g,v,b.i,1-b.work/.5,b.k)}
    const core0=S.C*Z+H-36;let core=A.pic("core",team);if(s.coreFlash>0)core=A.flash(core,"core"+team,"#ff8a6a");
    g.drawImage(core,core0,core0);
    for(const x of [13,59])for(let n=0;n<3;n++){const a=(time*.35+n/3+x*.01)%1,z=Math.round(3+a*6);g.globalAlpha=.35*(1-a);g.fillStyle="#b9b3c4";g.fillRect(Math.round(core0+x-z/2+a*5),Math.round(core0+4-a*20),z,z)}g.globalAlpha=1;
    for(const b of near){
      if(b.k==="spikes")continue;const x=X(b.i)*Z+4,y=Y(b.i)*Z+4;A.building(g,s,b,team,time);
      if(b.hp<b.max*.98&&!b.raise){g.fillStyle=ink;g.fillRect(x+3,y-3,18,4);g.fillStyle=b.hp<b.max*.35?"#ff6657":"#8dffb0";g.fillRect(x+4,y-2,Math.ceil(16*b.hp/b.max),2)}
      // Out of shells or current, or cut off: a blinking lamp.
      if(mine&&!b.raise&&Math.floor(time*3)%2&&(S.kinds[b.k].ammo&&b.ammo<=0||b.dry||!S.flat(b.k)&&net.hook[b.i]<0)){g.fillStyle=ink;g.fillRect(x+8,y-7,9,10);g.fillStyle="#ff4d3d";g.fillRect(x+9,y-6,7,8);g.fillStyle="#fff";g.fillRect(x+12,y-5,1,4);g.fillRect(x+12,y,1,1)}
    }
    for(const [a,p] of net.link)if(p>=0)beam(g,a,p,time);
    if(ranges&&mine)for(const b of s.b)if(b&&S.kinds[b.k].range&&!b.raise)ring(g,X(b.i)*Z+H,Y(b.i)*Z+H,S.reach(s,b)*Z,{cannon:"#ffa32e",gun:"#ffdb5c",tesla:"#86d8fb",laser:"#ff7a54",lamp:"#fff6bd",shield:"#8cf3d0"}[b.k],30);
    for(const b of near)if(b.k==="shield"&&!b.raise&&(s.power>0||s.mirror))ring(g,X(b.i)*Z+H,Y(b.i)*Z+H,S.reach(s,b)*Z,b.work>0?"#e6fff0":"#3ccbb088",26);
    for(const f of [...s.foes].sort((a,b)=>a.y-b.y))if(sight(f.x*Z,f.y*Z))A.foe(g,f,1-team,time);
    for(const q of s.shells){
      if(q.t<0)continue;const k=q.t/q.time,x=(q.x+(q.tx-q.x)*k)*Z+H,y=(q.y+(q.ty-q.y)*k)*Z+H-Math.sin(k*Math.PI)*(q.raid?0:26);
      ring(g,q.tx*Z+H,q.ty*Z+H,q.r*Z,"#ff8b5a",12);
      g.fillStyle=ink;g.fillRect(Math.round(x)-4,Math.round(y)-4,8,8);g.fillStyle="#ffe095";g.fillRect(Math.round(x)-3,Math.round(y)-3,6,6);g.fillStyle="#ff8b3a";g.fillRect(Math.round(x),Math.round(y),3,3);
    }
    for(const e of s.fx)effect(g,e);
    if(!s.free){g.imageSmoothingEnabled=cam.z<2;g.drawImage(clouds(s),0,0,size,size);g.imageSmoothingEnabled=false}
    g.restore();
  }
  const tint={mine:"#ffd667",quarry:"#e9e6d4",coal:"#8fa6ba",paddy:"#b4e070"};
  function tug(g,a,b,t,k){t=clamp(t,0,1);const x=(X(a)+(X(b)-X(a))*t)*Z+H,y=(Y(a)+(Y(b)-Y(a))*t)*Z+H;g.fillStyle=ink;g.fillRect(Math.round(x)-3,Math.round(y)-3,6,6);g.fillStyle=tint[k];g.fillRect(Math.round(x)-2,Math.round(y)-2,4,4)}
  function effect(g,e){
    const x=e.x*Z+H,y=e.y*Z+H,u=e.X*Z+H,v=e.Y*Z+H;
    if(e.k==="trace"){streak(g,x,y,u,v,"#ffe9a8",1);g.fillStyle="#fff";g.fillRect(Math.round(u-2),Math.round(v-2),4,4)}
    else if(e.k==="bolt"){streak(g,x,y-4,u,v,"#2b66b4",4,5);streak(g,x,y-4,u,v,"#e2fcff",2,5)}
    else if(e.k==="ray"){g.globalAlpha=1-e.t/.25;streak(g,x,y,u,v,"#f2641f",6);streak(g,x,y,u,v,"#ffdb5c",4);streak(g,x,y,u,v,"#fffbd0",2);g.globalAlpha=1}
    else if(e.k==="water"||e.k==="venom"){const a=e.t/.36,c=e.k==="water"?["#2b66b4","#86d8fb"]:["#3c7e3e","#b4e070"];for(let n=0;n<4;n++){const t=clamp(a*1.6-n*.12,0,1),p=Math.round(x+(u-x)*t),q=Math.round(y+(v-y)*t-Math.sin(t*Math.PI)*10);g.fillStyle=c[0];g.fillRect(p-4+n,q-4+n,8-n,8-n);g.fillStyle=c[1];g.fillRect(p-2,q-3+n,4-n%2,3)}}
    else if(e.k==="boom"){
      const a=e.t/.5,r=e.r*Z*Math.min(1,.45+a*1.6);
      for(const [c,k] of [["#6a1528",1],["#c42d24",.86],["#ffa32e",.64],["#fffbd0",.36]]){const R=r*k*(1-a*a*(k<.9?1:.55));if(R<2)continue;g.globalAlpha=k===1?.6*(1-a):1-a*a;g.fillStyle=c;for(let j=-Math.floor(R/3);j<=R/3;j++){const w=Math.sqrt(Math.max(0,R*R-j*j*9));g.fillRect(Math.round((x-w)/3)*3,Math.round(y/3)*3+j*3,Math.round(w*2/3)*3,3)}}
      g.globalAlpha=1;
    }else if(e.k==="puff"||e.k==="wreck"){
      const a=e.t/.5,n=e.k==="wreck"||e.big?10:5,r=(e.big||e.k==="wreck"?22:11)*a;g.globalAlpha=1-a;
      for(let i=0;i<n;i++){const t=i*6.283/n+x;g.fillStyle=i%2?"#ffd667":e.k==="wreck"?"#8fa6ba":"#fff4d8";g.fillRect(Math.round(x+Math.cos(t)*r)-2,Math.round(y+Math.sin(t)*r)-2,4,4)}g.globalAlpha=1;
    }else if(e.k==="heal"){const a=e.t/.5;g.globalAlpha=1-a;ring(g,x,y,30+a*150,"#8dffb0",26);g.globalAlpha=1}
  }
  // Red arrows show where tonight's enemies enter. Off the screen, they wait at its edge.
  function gates(g,s,time,x0,y0,w,h){
    const b=Math.floor(time*(s.timer<6?6:2.5))%3,k=dpr/cam.z,top=74*k,low=(dom.dock.offsetHeight+18)*k;
    for(const i of S.nightPlan(s).gates){
      const gx=X(i)*Z+H,gy=Y(i)*Z+H,x=clamp(gx,x0+20*k,x0+w-20*k),y=clamp(gy,y0+top,y0+h-low),off=Math.hypot(gx-x,gy-y)>8,a=off?Math.atan2(gy-y,gx-x):Math.atan2(size/2-gy,size/2-gx),z=Math.max(1,off?1.2*k:1);
      for(const [c,o] of [[ink,2],["#ff4d3d",0]]){g.fillStyle=c;for(let d=-6-o;d<=6+o;d+=1){const half=(6+o-d)*.62;for(let q=-half;q<=half;q+=1)g.fillRect(Math.round(x+(Math.cos(a)*(d+b*2)-Math.sin(a)*q)*z),Math.round(y+(Math.sin(a)*(d+b*2)+Math.cos(a)*q)*z),Math.ceil(z)+1,Math.ceil(z)+1)}}
    }
  }
  function ghost(g,s,time){
    const blink=Math.floor(time*4)%2;
    if(chosen>=0&&s.b[chosen]){const b=s.b[chosen],x=X(chosen)*Z,y=Y(chosen)*Z,r=S.reach(s,b)||(b.k==="relay"?S.span(s,b):0);frame(g,x,y,blink?"#fff":"#8cf3d0");if(r)ring(g,x+H,y+H,r*Z,"#8cf3d0",36)}
    if(!aimed||cur<0)return;const x=X(cur)*Z,y=Y(cur)*Z;
    if(tool==="raid"){const ok=s.free||s.rice>=S.powers.raid.rice&&!s.cool.raid;ring(g,x+H,y+H,1.75*Z,ok?"#ff7a54":"#8f8990",26);frame(g,x,y,ok?"#ffd667":"#8f8990");return}
    if(!tool||s.b[cur]){if(s.b[cur]||tool)frame(g,x,y,blink?"#fff":"#8cf3d0");return}
    const p=S.plan(s,tool,cur),good=p.ok||p.cost>0,c=p.ok?"#ffdb5c":"#8f8990";
    if(good){g.globalAlpha=p.ok?.85:.45;g.drawImage(A.icon(tool),x+4,y+4);g.globalAlpha=1;
      const r=tool==="relay"?S.span(s,{k:"relay"}):S.reach(s,{k:tool,lv:1});if(r)ring(g,x+H,y+H,r*Z,c,36);
      const hook=S.network(s).hook[cur];if(!S.flat(tool)&&hook>=0){if(tool==="relay")beam(g,cur,hook,time);else duct(g,pipe(cur,hook),4,"#ffd66799")}}
    frame(g,x,y,p.ok?blink?"#fff":"#8dffb0":"#ff6657");
  }

  document.getElementById("siege-open")?.addEventListener("click",()=>lobby());
  if(typeof gamepad!=="undefined")gamepad.register?.(()=>!!match&&!match.done&&!dom.sheet.open&&![...document.querySelectorAll("dialog[open]")].some(d=>d!==dom.root));
  return {lobby,setup,begin,leave,select,choose,visit,research,centre,cam,cellAt,get match(){return match},get tool(){return tool},get cursor(){return cur},get chosen(){return chosen},
    spot:i=>{const r=dom.view.getBoundingClientRect(),[ox,oy]=origin();return [r.left+((X(i)*Z+H)*cam.z+ox)/dpr,r.top+((Y(i)*Z+H)*cam.z+oy)/dpr]}};
})();
