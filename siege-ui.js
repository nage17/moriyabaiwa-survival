"use strict";
// 工区対抗戦: screen, controls and the match itself.
const siegeGame=(()=>{
  const S=siege,A=siegeArt,Z=A.Z,{W,H}=S;
  const saveKey="soviet-siege-1",names=["第一工区","第七工区"];
  const tools=[...S.order.filter(k=>k!=="rail"&&k!=="wall"),"wall","rail","raid","feast","look"];
  const make=(tag,cls="",text="")=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
  const put=(n,k,v)=>{if(n[k]!==v)n[k]=v};
  let match=null,dom=null,tool="mine",cur=S.at(S.CX,3),aimed=false,paint=null,zoom=3,last=0,clock=0,noticeUntil=0,seen={};
  let bag={wins:{},taught:false};
  try{const v=JSON.parse(localStorage.getItem(saveKey));for(const id in siegeAI.levels)bag.wins[id]=Math.max(0,Math.floor(Number(v.wins[id])||0));bag.taught=!!v.taught}catch{}
  const store=()=>{try{localStorage.setItem(saveKey,JSON.stringify(bag))}catch{}};
  const padOn=()=>typeof gamepad!=="undefined"&&gamepad.on;
  const play=(id,v=.13,gap=.12,rate=1)=>{if(typeof sample==="function")sample(id,v,gap,rate)};

  // ---- Screen ------------------------------------------------------------
  function picture(k,team=0,size=""){
    const src=A.icon(k,team),c=make("canvas",size);c.width=src.width;c.height=src.height;c.getContext("2d").drawImage(src,0,0);c.setAttribute("aria-hidden","true");return c;
  }
  function screen(){
    if(dom)return dom;
    const root=make("dialog");root.id="siege";root.setAttribute("aria-label","工区対抗戦");
    const side=n=>{const d=make("div","sg-side"),t=make("div"),b=make("b","",names[n]),v=make("span"),p=make("progress");p.max=S.coreHp;p.setAttribute("aria-label",names[n]+"の本部の体力");t.append(b,v);d.append(t,p);return {d,v,p}};
    const me=side(0),foe=side(1);me.d.classList.add("me");foe.d.classList.add("foe");
    const mid=make("div","sg-mid"),night=make("b"),timer=make("span");mid.append(night,timer);
    const bar=make("div","sg-bar"),stock=make("div","sg-stock"),ore=make("b"),rice=make("b");
    const oreBox=make("span"),riceBox=make("span");oreBox.append(picture("ore"),ore);riceBox.append(picture("riceSack"),rice);oreBox.title="星鉄";riceBox.title="米";stock.append(oreBox,riceBox);
    const squad=make("div","sg-squad"),stop=make("button","tool","中断");stop.type="button";stop.onclick=()=>pause();
    bar.append(stock,squad,stop);
    const yard=make("div","sg-yard"),view=make("canvas"),notice=make("p","sg-notice"),flag=make("p","sg-flag","第七工区を偵察中");notice.setAttribute("role","status");notice.hidden=flag.hidden=true;
    view.setAttribute("aria-label","工区の地図");yard.append(view,flag,notice);
    const info=make("div","sg-info"),title=make("b"),text=make("span");info.append(title,text);
    const rack=make("div","sg-tools");rack.setAttribute("role","group");rack.setAttribute("aria-label","建てるもの");
    const keys=new Map(tools.map(k=>{
      const b=make("button"),cost=make("small"),label=k==="look"?"偵察":S.kinds[k]?.name||S.powers[k].name;
      b.type="button";b.append(k==="look"?picture("heavy",1):picture(k),make("span","",label),cost);b.setAttribute("aria-label",label);
      b.onclick=()=>{if(tool===k&&k==="feast")act();else{select(k);play("click",.09)}};rack.append(b);return [k,{b,cost}]}));
    root.append(me.d,mid,foe.d,bar,yard,info,rack);
    const sheet=make("dialog");sheet.id="siege-sheet";
    document.body.append(root,sheet);
    root.addEventListener("cancel",e=>{e.preventDefault();if(match&&!sheet.open)pause()});
    sheet.addEventListener("cancel",e=>{e.preventDefault();sheet.escape?.()});
    sheet.addEventListener("click",e=>{if(e.target===sheet&&sheet.light)sheet.escape?.()});
    dom={root,sheet,me,foe,night,timer,ore,rice,squad,yard,view,notice,flag,info,title,text,keys,stop,g:view.getContext("2d")};
    new ResizeObserver(fit).observe(yard);
    bindPointer(view);return dom;
  }
  function fit(){
    if(!dom?.root.open)return;
    const dpr=window.devicePixelRatio||1;
    let w=dom.yard.clientWidth,h=dom.yard.clientHeight,cell=Math.min(w/W,h/H);
    if(cell<4)return;
    // Dots land on whole screen pixels when that costs little room. Otherwise draw larger and shrink evenly.
    const fits=Math.floor(cell*dpr/Z);
    if(fits*Z/dpr>=cell*.9){zoom=fits;cell=fits*Z/dpr}
    else zoom=Math.min(5,Math.max(2,fits+1));
    dom.view.width=W*Z*zoom;dom.view.height=H*Z*zoom;
    dom.view.style.width=cell*W+"px";dom.view.style.height=cell*H+"px";
    draw();
  }
  // A panel over the yard. Against the CPU everything waits while it is open.
  function panel({title,tag="",body=[],light=false,escape=null,kind=""}){
    const {sheet}=screen(),head=make("header");head.append(make("i","star"),make("div"));
    if(tag)head.lastChild.append(make("small","",tag));head.lastChild.append(make("h2","",title));
    sheet.dataset.kind=kind;sheet.light=light;sheet.escape=escape;sheet.replaceChildren(head,...body);
    if(!sheet.open)sheet.showModal();
    paint=null;(sheet.querySelector("[data-first]")||sheet.querySelector("button"))?.focus();
  }
  function shut(){dom.sheet.close();dom.sheet.dataset.kind="";last=performance.now()}
  function push(text,cls,fn,first=false){const b=make("button",cls,text);b.type="button";b.onclick=fn;if(first)b.dataset.first="";return b}

  // ---- Before the match --------------------------------------------------
  function lobby(message=""){
    screen();
    const lines=make("ol","sg-how");
    for(const [k,b,t] of [["mine","掘って、つなぐ","星鉄と米を配給線で本部へ運ぶ"],["gun","夜を守る","毎晩、怪物の群れが門から来る"],["camp","攻め込む","出撃所の兵が、夜に相手の拠点を襲う"]]){
      const li=make("li");li.append(picture(k),make("b","",b),make("span","",t));lines.append(li)}
    const cpu=make("section");cpu.append(make("h3","","1人で遊ぶ（CPUの工区長と対戦）"));
    const row=make("div","sg-row");
    for(const [id,l] of Object.entries(siegeAI.levels)){
      const b=push("",id==="normal"?"primary":"tool",()=>begin({level:id}),id==="normal");
      b.append(make("span","",{easy:"新米",normal:"熟練",hard:"鬼"}[id]),make("small","",(bag.wins[id]||0)+"勝"));b.setAttribute("aria-label",l.name);row.append(b)}
    cpu.append(row);
    const net=make("section");net.append(make("h3","","友だちと対戦（オンライン）"));
    const code=make("input");code.placeholder="8桁の部屋コード";code.maxLength=8;code.autocomplete="off";code.setAttribute("aria-label","部屋コード");code.setAttribute("autocapitalize","characters");
    const status=make("p","sg-status",message);status.setAttribute("role","status");
    const line=make("div","sg-row two"),room=push("部屋を作る","tool",()=>link(true)),join=push("参加する","tool",()=>link(false));
    const field=make("div","sg-row two");field.append(code,join);line.append(room);net.append(line,field,status);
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
    const away=()=>{siegeNet.close();shut();document.getElementById("siege-open")?.focus()};
    panel({title:"工区対抗戦",tag:"拠点を建てて守り、相手の拠点へ攻め込む",kind:"lobby",escape:away,body:[lines,cpu,net,push("閉じる","tool",away)]});
  }

  function begin({level="",seed=1+Math.floor(Math.random()*9e8)}){
    const d=screen();
    match={me:S.create(seed),rival:S.create(seed),seed,level,net:!level,ai:level?siegeAI.create(level,seed+Math.floor(Math.random()*1e6)):null,
      start:performance.now(),steps:0,sentPic:0,heard:performance.now(),watched:false,done:false,again:0,paused:false};
    if(match.net)match.rival.mirror=true;
    cur=S.at(S.CX,3);aimed=false;paint=null;seen={};clock=0;last=performance.now();
    if(d.sheet.open)shut();
    if(!d.root.open)d.root.showModal();
    document.activeElement?.blur?.();
    siege.live=true;if(typeof syncMusic==="function")syncMusic();
    select("mine");fit();say(match.net?"対戦開始":siegeAI.levels[level].name+"との勝負、開始",3);play("open",.16);
    clearInterval(match.beat);if(match.net)match.beat=setInterval(online,50);
    requestAnimationFrame(loop);
  }
  function leave(){
    if(match){clearInterval(match.beat);clearTimeout(match.ending);match.done=true}
    if(match?.net){siegeNet.send({t:"quit"});siegeNet.close()}
    match=null;siege.live=false;dom.sheet.close();dom.root.close();
    if(typeof syncMusic==="function")syncMusic();
    document.getElementById("siege-open")?.focus();
  }

  // ---- Running -----------------------------------------------------------
  const waiting=()=>!match||match.paused||dom.sheet.open;
  function advance(){
    const m=match;
    if(m.ai)siegeAI.think(m.rival,m.ai,m.me,S.STEP);
    S.step(m.me);if(m.ai)S.step(m.rival);
    drain();
  }
  function loop(now){
    if(!match)return;
    const dt=Math.min(.1,(now-last)/1000);last=now;
    if(match.ai&&!match.done&&!waiting()){clock+=dt;while(clock>=S.STEP&&!match.done&&!dom.sheet.open){clock-=S.STEP;advance()}}
    if(match?.net)for(const f of match.rival.foes)if(f.X!=null){const k=Math.min(1,dt*7);f.x+=(f.X-f.x)*k;f.y+=(f.Y-f.y)*k;f.step+=dt*.6}
    if(match){hud(now);draw(now/1000);requestAnimationFrame(loop)}
  }
  // Online, both yards follow the wall clock, even in a tab that is not in front.
  function online(){
    const m=match;if(!m?.net||m.done)return;
    const now=performance.now(),due=Math.floor((now-m.start)/1000/S.STEP);
    for(let n=0;n<600&&m.steps<due&&!m.done;n++){m.steps++;advance()}
    if(now-m.sentPic>(m.watched?170:480)){m.sentPic=now;siegeNet.send({t:"pic",p:S.picture(m.me)})}
    if(m.me.offer&&(m.offerAt??=now)&&now-m.offerAt>14000){S.choose(m.me,0);if(dom.sheet.dataset.kind==="perk")shut()}
    if(!m.me.offer)m.offerAt=null;
    if(now-m.heard>20000)cut("相手からの通信が途絶えました。");
  }
  function hear(m){
    const now=match;if(!now?.net)return;now.heard=performance.now();
    if(m.t==="pic"&&!now.done)now.rival=S.mirror(now.seed,m.p,now.rival);
    else if(m.t==="force"&&!now.done){const f=S.cleanForce(m.f);S.receive(now.me,f)}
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
    const m=match,s=m.me,quick=tool!=="look";
    for(const [e,v] of s.events.splice(0)){
      if(e==="gun"&&quick)play("click",.035,.09,1.5);
      else if(e==="tesla"&&quick)play("shock",.07,.25);
      else if(e==="mortar"&&quick)play("strike",.06,.2,.7);
      else if((e==="boom"||e==="blast")&&quick)play("boom",.12,.16);
      else if(e==="kill"&&quick)play("kill",.045,.12);
      else if(e==="build")play("punch",.1,.08);
      else if(e==="upgrade")play("research",.14);
      else if(e==="sell")play("rail",.09);
      else if(e==="lost"&&v!=="wall"){play("boom",.15,.2,.8);say(S.kinds[v].name+"が壊された",2.4)}
      else if(e==="core"){if(!(m.alarm>s.t)){m.alarm=s.t+6;play("hit",.16);say("本部が攻撃されている！",2.4)}}
      else if(e==="night"){play("raid",.12);if(!seen.launch)say("第"+s.night+"夜　敵が来る",2.6);seen.launch=false}
      else if(e==="launch"){
        if(m.ai)S.receive(m.rival,S.cleanForce(v));else siegeNet.send({t:"force",f:v});
        const list=[...S.recruits,"chief"].filter(k=>v[k]).map(k=>S.troops[k].name+v[k]).join("、");say("出撃　"+list,3.6);seen.launch=true;play("rail",.14)}
      else if(e==="day")play("open",.1);
      else if(e==="offer")pick();
      else if(e==="evolve"){const p=S.perks.find(p=>p.id===v);say("進化　"+p.evo,4);play("win",.16)}
      else if(e==="power"&&v==="feast")play("level",.16);
      else if(e==="fall"){play("nova",.2);m.fell=s.t;if(m.net)siegeNet.send({t:"fall",at:s.t});settle()}
    }
    if(m.ai)for(const [e,v] of m.rival.events.splice(0)){
      if(e==="launch"){S.receive(s,S.cleanForce(v));if(v.chief)say("敵のおにぎり部長が向かってくる",3)}
      else if(e==="fall"){m.rivalFell=m.rival.t;settle()}
      else if(tool==="look"&&e==="boom")play("boom",.08,.25);
    }
    // Tell the attacker when the blow lands.
    if(m.rival.hp<(m.rivalHp??S.coreHp)-1&&!(m.landed>s.t)){m.landed=s.t+20;say("敵の本部に攻撃が届いた",2.6);play("crit",.12)}
    m.rivalHp=m.rival.hp;
  }
  function settle(quit=false){
    const m=match;if(m.ending||m.over)return;m.done=true;
    // Online both may fall within the same moment; wait for the other word first.
    m.ending=setTimeout(()=>{
      if(match!==m)return;m.over=true;clearInterval(m.beat);
      const mine=m.fell??Infinity,theirs=quit?-1:m.rivalFell??Infinity,win=mine>theirs,draw=mine===theirs,s=m.me;
      if(win&&m.level){bag.wins[m.level]=(bag.wins[m.level]||0)+1}
      bag.taught=bag.taught||win;store();play(win?"win":"fail",.18);
      const facts=make("dl","sg-facts");
      for(const [a,b] of [["越えた夜",s.night-1],["倒した敵",s.tally.killed],["送り込んだ兵",s.tally.sent]]){const d=make("div");d.append(make("dt","",a),make("dd","",String(b)));facts.append(d)}
      const status=make("p","sg-status"),again=push("もう一度","primary",()=>{if(m.net){m.meAgain=true;again.disabled=true;status.textContent="相手の返事を待っています…";siegeNet.send({t:"again"});rematch()}else begin({level:m.level})},true);again.dataset.again="";
      if(quit){again.hidden=true;siegeNet.close()}
      panel({title:draw?"引き分け":win?"勝利":"敗北",tag:quit?"相手が退出しました":draw?"両工区の本部が同時に停止":win?names[1]+"の本部を破壊":names[0]+"の本部が破壊された",kind:win?"win":"end",escape:leave,
        body:[facts,...(win||draw?[]:[make("p","",tip(s))]),...(m.net?[status]:[]),again,push("タイトルへ戻る","tool",leave)]});
    },m.net?1300:700);
  }
  // One useful remark after a defeat, taken from what the yard was missing.
  function tip(s){
    const n=k=>S.count(s,k),dry=s.b.filter(b=>b&&(b.k==="gun"||b.k==="mortar")&&b.ammo<=2).length;
    if(dry>1||!n("ammo"))return "塔が弾切れでした。弾薬工場を増やすか、強化しましょう。";
    if(n("gun")+n("mortar")+n("tesla")<5)return "塔が少なめでした。赤い矢印の門の前に、塔を集めましょう。";
    if(!n("mortar"))return "臼砲がありませんでした。群れと装甲には臼砲が効きます。";
    if(n("mine")<4)return "星鉄が足りませんでした。早いうちに採掘機を4つまで増やしましょう。";
    return "塔の強化と、米を使う砲撃要請・炊き出しも役立ちます。";
  }
  function rematch(){const m=match;if(m?.net&&m.meAgain&&m.rivalAgain&&siegeNet.host){m.meAgain=m.rivalAgain=false;siegeNet.deal()}}

  function pick(){
    const m=match,s=m.me;if(!s.offer||m.done)return;
    if(dom.sheet.open&&dom.sheet.dataset.kind!=="perk"){if(dom.sheet.dataset.kind!=="plot"){m.later=true;return}}
    const list=make("div","sg-perks");
    s.offer.forEach((o,n)=>{
      const p=S.perks.find(p=>p.id===o.id),have=s.perks[o.id],b=make("button","tool sg-card");b.type="button";
      const pips=make("span","pips");for(let i=0;i<2;i++)pips.append(make("i",i<have[o.half]?"on":i===have[o.half]?"next":""));
      const text=make("span"),strong=make("strong","",p.halves[o.half][0]);strong.append(pips);
      text.append(strong,make("small","",p.halves[o.half][1]),make("em","",have[o.half]===1&&have[1-o.half]===2?"これで「"+p.evo+"」に進化":"「"+p.halves[1-o.half][0]+"」も最大で進化"));
      b.append(picture(p.of),text);b.onclick=()=>{S.choose(s,n);shut();play("gem",.14);drain()};list.append(b)});
    panel({title:"方針をひとつ選ぶ",tag:"第"+(s.night-1)+"夜を越えた",kind:"perk",body:[list]});
    play("level",.14);
  }
  function pause(){
    if(!match||match.done)return;
    const back=()=>{shut();if(match?.later){match.later=false;pick()}};
    const list=make("div","sg-stack");
    list.append(push("再開","primary",back,true),push("遊び方","tool",()=>help()));
    if(typeof openSettings==="function")list.append(push("設定","tool",openSettings));
    list.append(push(match.net?"降参して退出":"やめる","tool",()=>{
      panel({title:match?.net?"降参しますか":"やめますか",kind:"menu",escape:pause,body:[make("p","",match?.net?"相手の勝ちになります。":"この対戦は保存されません。"),push("続ける","primary",back,true),push(match?.net?"降参する":"タイトルへ戻る","tool",leave)]})}));
    panel({title:match.net?"メニュー":"一時停止",tag:match.net?"オンライン中は時間が止まりません":"",kind:"menu",escape:back,body:[list]});
  }
  function help(){
    const list=make("dl","sg-help");
    for(const [a,b] of [["勝ち方","相手の本部の体力を0にすると勝ち。毎晩の怪物は両方の工区を同じように襲い、夜を重ねるほど強くなる。"],["昼と夜","昼は建てる時間。赤い矢印が、今夜の敵の門。夜は32秒。朝になると施設が少し直り、方針をひとつ選べる。"],
      ["運搬","採掘機の星鉄は、弾薬工場と出撃所が先、余りが本部へ届く。塔の頭に赤い印が出たら弾切れ。"],["兵の相性","突撃兵には機銃と電撃、重装兵には臼砲、爆薬そりには電撃と防壁。上の列に、敵が準備中の兵が出る。"],["強化","建てた施設を選ぶと、強化、撤去、作る兵の変更ができる。"],
      ["操作",padOn()?"スティックで場所を選び、"+gamepad.ok+"で建てる。LBとRB（L1とR1）で札を切りかえ、スタートボタンで中断。":matchMedia("(pointer: coarse)").matches?"下の札を選び、地図をタップして場所を決め、もう一度タップで建てる。防壁と配給線はなぞって置ける。":"札を選んで地図をクリック。キーは、矢印かWASDで移動、Spaceで決定、QとEで札を切りかえ、Fで偵察、Escで中断。"]]){
      list.append(make("dt","",a),make("dd","",b))}
    panel({title:"遊び方",kind:"menu",escape:pause,body:[list,push("戻る","primary",pause,true)]});
  }
  function plot(i){
    const s=match.me,b=s.b[i];if(!b)return;
    const d=S.kinds[b.k],back=()=>shut(),list=make("div","sg-stack");
    if(b.k!=="rail"){
      if(b.lv<S.maxLevel){
        const cost=S.upgradePrice(s,b),gain={mine:"採掘が35%速くなる",paddy:"実りが50%速くなる",ammo:"弾作りが50%速くなる",gun:"威力60%と射程が上がる",mortar:"威力60%と射程が上がる",tesla:"威力60%と射程が上がる",camp:"兵作りが50%速くなる",wall:"丈夫になる"}[b.k];
        const u=push("","primary",()=>{if(S.upgrade(s,i)){drain();shut()}},s.ore>=cost);u.append(make("span","","強化 Lv."+(b.lv+1)+"　星鉄 "+cost),make("small","",s.ore>=cost?gain:"星鉄が足りません（いま "+Math.floor(s.ore)+"）"));u.disabled=s.ore<cost;list.append(u);
      }else list.append(make("p","","これ以上は強化できません。"));
    }
    if(b.k==="camp"){
      const row=make("div","sg-units");
      for(const k of S.recruits){const t=S.troops[k],u=make("button","tool");u.type="button";u.setAttribute("aria-pressed",String(b.unit===k));u.append(picture(k),make("b","",t.name),make("small","",t.note),make("i","","星鉄"+t.ore+"・米"+t.rice));u.onclick=()=>{b.unit=k;play("click",.1);shut()};row.append(u)}
      list.append(make("h3","","ここで作る兵"),row);
    }
    list.append(push("撤去する"+(b.k==="rail"?"":"　星鉄 +"+S.refund(s,b)),"tool",()=>{S.sell(s,i);drain();shut()}),push("閉じる","tool",back));
    const load=b.k==="gun"||b.k==="mortar"?"弾 "+b.ammo+" / "+S.ammoCap(b):b.k==="camp"||b.k==="ammo"?"届いた星鉄 "+b.ore+(b.k==="camp"?"・米 "+b.rice:""):"";
    panel({title:d.name+(b.k==="rail"?"":" Lv."+b.lv),tag:[b.k==="rail"?"":"耐久 "+Math.ceil(b.hp)+" / "+b.max,load,S.network(s).linked[i]||b.k==="wall"?"":"本部とつながっていません"].filter(Boolean).join("　"),light:true,kind:"plot",escape:back,body:[list]});
  }

  // ---- Controls ----------------------------------------------------------
  function select(k){
    const was=tool;tool=k;aimed=false;
    for(const [id,{b}] of dom.keys)b.setAttribute("aria-pressed",String(id===k));
    dom.keys.get(k).b.scrollIntoView?.({block:"nearest",inline:"nearest"});
    if(match?.net&&(was==="look")!==(k==="look"))siegeNet.send({t:"look",on:k==="look"});
  }
  function act(){
    const s=match.me;if(match.done||waiting())return;
    if(tool==="look"){select("mine");return}
    if(tool==="feast"||tool==="raid"){
      const p=S.powers[tool];
      if(S.use(s,tool,cur%W,Math.floor(cur/W)))drain();
      else{say(s.cool[tool]>0?"あと"+Math.ceil(s.cool[tool])+"秒で使えます":"米が足りません（"+p.rice+"必要）",1.6);play("fail",.05)}
      return;
    }
    const b=s.b[cur];
    if(b&&(b.k!=="rail"||tool==="rail")&&!paint?.moved){plot(cur);return}
    const p=S.build(s,tool,cur);
    if(p.ok)drain();
    else if(!paint?.moved){say(p.why,1.6);play("fail",.05)}
  }
  function cellAt(e){
    const r=dom.view.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*W),y=Math.floor((e.clientY-r.top)/r.height*H);
    return x>=0&&y>=0&&x<W&&y<H?S.at(x,y):-1;
  }
  function bindPointer(v){
    const line=()=>tool==="wall"||tool==="rail";
    v.addEventListener("pointerdown",e=>{
      if(!match||waiting()||paint||e.button>0)return;
      const i=cellAt(e);if(i<0)return;v.setPointerCapture(e.pointerId);
      paint={id:e.pointerId,first:i,again:aimed&&i===cur,mouse:e.pointerType==="mouse",moved:false};cur=i;aimed=true;
    });
    v.addEventListener("pointermove",e=>{
      const i=cellAt(e);if(i<0||!match||waiting())return;
      if(!paint){if(e.pointerType==="mouse"){cur=i;aimed=true}return}
      if(paint.id!==e.pointerId||i===cur)return;
      if(line()){if(!paint.moved){paint.moved=true;act()}cur=i;act()}else{cur=i;paint.moved=true}
    });
    v.addEventListener("pointerup",e=>{
      if(paint?.id!==e.pointerId)return;
      const p=paint;paint=null;if(!match||waiting())return;
      if(p.moved&&(line()||!p.mouse))return;
      if(tool==="look")return;
      // A finger covers the plot, so the first tap only shows the plan.
      const b=match.me.b[cur];
      if(p.mouse||p.again||b&&b.k!=="rail"&&!["raid","feast"].includes(tool)){act();if(!p.mouse)aimed=false}
    });
    for(const k of ["pointercancel","lostpointercapture"])v.addEventListener(k,e=>{if(paint?.id===e.pointerId)paint=null});
    // Without this, the tap that opens a panel would also press whatever appears under the finger.
    v.addEventListener("touchend",e=>e.preventDefault(),{passive:false});
    v.addEventListener("contextmenu",e=>e.preventDefault());
  }
  const moves={ArrowUp:[0,-1],KeyW:[0,-1],ArrowRight:[1,0],KeyD:[1,0],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0]};
  window.addEventListener("keydown",e=>{
    if(!dom?.root.open&&!dom?.sheet.open)return;
    const other=[...document.querySelectorAll("dialog[open]")].some(d=>d!==dom.root&&d!==dom.sheet);if(other)return;
    if(dom.sheet.open){
      // Panels: arrows walk through the buttons. Everything else stays native.
      if(e.target instanceof HTMLInputElement&&e.code!=="ArrowDown"&&e.code!=="ArrowUp"){e.stopPropagation();return}
      const kind=dom.sheet.dataset.kind,digit=/^Digit([123])$/.exec(e.code);
      if(kind==="perk"&&digit){dom.sheet.querySelectorAll(".sg-card")[digit[1]-1]?.click();e.preventDefault()}
      else if(moves[e.code]&&e.isTrusted){
        const list=[...dom.sheet.querySelectorAll("button:not(:disabled),input")].filter(n=>n.offsetParent),n=list.indexOf(document.activeElement),[x,y]=moves[e.code];
        list[(n+(x+y>0?1:list.length-1)+list.length)%list.length]?.focus();e.preventDefault();
      }
      e.stopPropagation();return;
    }
    if(!match)return;
    e.stopPropagation();
    if(moves[e.code]){
      const [x,y]=moves[e.code],X=cur%W+x,Y=Math.floor(cur/W)+y;e.preventDefault();
      if(tool!=="look"&&X>=0&&Y>=0&&X<W&&Y<H){cur=S.at(X,Y);aimed=true}
    }else if(e.code==="Space"||e.code==="Enter"){e.preventDefault();if(!e.repeat){if(!aimed&&tool!=="look"&&tool!=="feast")aimed=true;else act()}}
    else if(e.code==="KeyQ"||e.code==="KeyE"){select(tools[(tools.indexOf(tool)+(e.code==="KeyE"?1:tools.length-1))%tools.length]);aimed=tool!=="look";play("click",.07)}
    else if(e.code==="KeyF"&&!e.repeat){select(tool==="look"?"mine":"look");aimed=tool!=="look"}
    else if(/^Digit[1-9]$/.test(e.code)){select(tools[+e.code.slice(5)-1]);aimed=true}
    else if((e.code==="Escape"||e.code==="KeyP")&&!e.repeat){e.preventDefault();pause()}
  },true);
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&match?.ai&&!waiting())pause()});

  window.addEventListener("gamepaddisconnected",()=>{if(match?.ai&&!waiting())pause()});

  // ---- Reading out -------------------------------------------------------
  function say(text,seconds=2){dom.notice.textContent=text;dom.notice.hidden=false;noticeUntil=performance.now()+seconds*1000}
  function lesson(s){
    if(bag.taught)return null;
    const n=k=>S.count(s,k);
    for(const [k,t] of [["mine","光っている鉱脈に置く。線路は自動で引かれる"],["gun","赤い矢印の門と本部のあいだに置く"],["ammo","塔に弾を配る。どこに置いてもよい"],["paddy","緑の湿地に置く。米は兵と必殺に使う"],["camp","夜になると、作った兵が相手の拠点へ攻め込む"]])if(!n(k))return [k,t];
    bag.taught=true;store();say("準備完了。あとは塔と採掘機を増やそう",4);return null;
  }
  function hud(now){
    const {me:s,rival:r}=match,d=dom;
    if(!d.notice.hidden&&now>noticeUntil)d.notice.hidden=true;
    for(const [box,v] of [[d.me,s],[d.foe,r]]){put(box.p,"value",v.hp);put(box.v,"textContent",Math.ceil(v.hp/S.coreHp*100)+"%")}
    d.me.d.dataset.hit=s.coreFlash>0;
    const left=Math.max(0,Math.ceil(s.timer));
    put(d.night,"textContent","第"+s.night+"夜");put(d.timer,"textContent",(s.phase==="day"?"夜まで ":"朝まで ")+left);
    d.root.dataset.phase=s.phase;d.root.dataset.soon=s.phase==="day"&&left<=5;
    put(d.ore,"textContent",String(Math.floor(s.ore)));put(d.rice,"textContent",String(Math.floor(s.rice)));
    const text=S.recruits.map(k=>r.squad[k]).join();
    if(d.squad.dataset.v!==text){d.squad.dataset.v=text;d.squad.replaceChildren();
      const some=S.recruits.filter(k=>r.squad[k]);if(some.length)d.squad.append(make("small","","敵が準備中"));
      for(const k of some){const n=make("span");n.append(picture(k,1),make("b","",String(r.squad[k])));n.title=S.troops[k].name;d.squad.append(n)}}
    const hint=lesson(s);
    for(const [k,{b,cost}] of d.keys){
      const p=S.powers[k];let t="",off=false;
      if(p){t=s.cool[k]>0?Math.ceil(s.cool[k])+"秒":"米"+p.rice;off=s.cool[k]>0||s.rice<p.rice}
      else if(k!=="look"){const c=S.price(s,k);t=String(c);off=s.ore<c}else t="敵を見る";
      put(cost,"textContent",t);b.classList.toggle("off",off);b.classList.toggle("hint",hint?.[0]===k&&tool!==k);
    }
    let title,line;
    if(tool==="look"){title="第七工区";line="施設と兵の動きが見える。ほかの札を選ぶと戻る"}
    else if(S.powers[tool]){const p=S.powers[tool];title=p.name+"　米"+p.rice;line=p.note+(tool==="feast"?"。もう一度押すと実行":"")}
    else{
      const k=S.kinds[tool],p=aimed?S.plan(s,tool,cur):null,b=aimed&&s.b[cur];title=k.name;line=k.note;
      if(hint){title=k.name;line=hint[0]===tool?hint[1]:"次は「"+S.kinds[hint[0]].name+"」を選ぼう"}
      if(b&&b.k!=="rail"){title=S.kinds[b.k].name+" Lv."+b.lv;line="選ぶと、強化や撤去ができる"}
      else if(p?.ok){title=k.name+"　星鉄"+p.cost;line=(p.path.length?"配給線"+p.path.length+"本つき。":"")+(padOn()?gamepad.ok+"で建てる":matchMedia("(pointer: coarse)").matches?"もう一度タップで建てる":k.note)}
      else if(p?.why)line=p.why+(p.cost?"（"+p.cost+"必要）":"");
    }
    put(d.title,"textContent",title);put(d.text,"textContent",line);
    d.flag.hidden=tool!=="look";
  }

  // ---- The yard ----------------------------------------------------------
  function draw(time=performance.now()/1000){
    if(!match||!dom)return;
    const look=tool==="look",s=look?match.rival:match.me,team=look?1:0,g=dom.g,w=W*Z,h=H*Z;
    g.setTransform(zoom,0,0,zoom,0,0);g.imageSmoothingEnabled=false;
    g.drawImage(A.ground(s,team),0,0);
    if(s.phase==="night"){g.globalAlpha=.36*(s.mirror?1:Math.min(1,(32-s.timer)/2,s.timer/2));g.fillStyle="#0a0c2c";g.fillRect(0,0,w,h);g.globalAlpha=1}
    const X=i=>i%W*Z,Y=i=>Math.floor(i/W)*Z,kind=S.kinds[tool];
    if(kind?.on&&!look){const on=Math.floor(time*3)%2;for(let i=0;i<W*H;i++)if(s.map[i]===kind.on&&(!s.b[i]||s.b[i].k==="rail"))frame(g,X(i),Y(i),on?"#fff4c5":"#ffc864")}
    for(const b of s.b)if(b?.k==="rail")A.building(g,s,b,team,time);
    for(const c of s.crates){
      const a=c.path[c.n],b=c.path[Math.min(c.n+1,c.path.length-1)];if(S.inCore(a))continue;
      const x=X(a)+(X(b)-X(a))*c.t+12,y=Y(a)+(Y(b)-Y(a))*c.t+12;
      g.fillStyle=A.ink;g.fillRect(Math.round(x)-4,Math.round(y)-4,8,8);g.fillStyle={ore:"#ffc864",rice:"#fff9e6",shell:"#ff6b4a"}[c.kind];g.fillRect(Math.round(x)-3,Math.round(y)-3,6,5);g.fillStyle="#00000055";g.fillRect(Math.round(x)-3,Math.round(y)+1,6,1);
    }
    const linked=s.mirror?null:S.network(s).linked;
    for(const b of s.b){
      if(!b||b.k==="rail")continue;A.building(g,s,b,team,time);
      if(b.hp<b.max*.98){g.fillStyle=A.ink;g.fillRect(X(b.i)+3,Y(b.i),18,4);g.fillStyle=b.hp<b.max*.35?"#ff6657":"#8dffb0";g.fillRect(X(b.i)+4,Y(b.i)+1,Math.ceil(16*b.hp/b.max),2)}
      // Out of shells, or cut off: a blinking lamp.
      if(linked&&Math.floor(time*3)%2&&((b.k==="gun"||b.k==="mortar")&&b.ammo<=0||b.k!=="wall"&&!linked[b.i])){const x=X(b.i)+8,y=Y(b.i)-5;g.fillStyle=A.ink;g.fillRect(x,y,9,10);g.fillStyle="#ff4d3d";g.fillRect(x+1,y+1,7,8);g.fillStyle="#fff";g.fillRect(x+4,y+2,1,4);g.fillRect(x+4,y+7,1,1)}
    }
    let core=A.pic("core",team);if(s.coreFlash>0)core=A.flash(core,"core"+team,"#ff8a6a");
    g.drawImage(core,(S.CX-1)*Z,(S.CY-1)*Z);
    // Chimney smoke
    for(const x of [14,58])for(let n=0;n<3;n++){const a=(time*.35+n/3+x*.01)%1;g.globalAlpha=.35*(1-a);g.fillStyle="#b9b3c4";const z=Math.round(3+a*6);g.fillRect(Math.round((S.CX-1)*Z+x-z/2+a*5),Math.round((S.CY-1)*Z+4-a*20),z,z)}g.globalAlpha=1;
    for(const f of [...s.foes].sort((a,b)=>a.y-b.y))A.foe(g,f,1-team,time,zoom);
    for(const q of s.shells){
      if(q.t<0)continue;const k=q.t/q.time,x=(q.x+(q.tx-q.x)*k)*Z+12,y=(q.y+(q.ty-q.y)*k)*Z+12-Math.sin(k*Math.PI)*(q.raid?0:20);
      g.strokeStyle="#ff6b4a88";ring(g,q.tx*Z+12,q.ty*Z+12,q.r*Z,"#ff8b5a",12);
      g.fillStyle=A.ink;g.fillRect(Math.round(x)-3,Math.round(y)-3,7,7);g.fillStyle="#ffe095";g.fillRect(Math.round(x)-2,Math.round(y)-2,5,5);g.fillStyle="#ff8b3a";g.fillRect(Math.round(x),Math.round(y),3,3);
    }
    for(const e of s.fx)effect(g,e);
    if(s.phase==="day"||s.timer>27)gates(g,s,time);
    if(!look&&aimed&&!match.done)ghost(g,s,time);
  }
  function frame(g,x,y,c){g.fillStyle=c;for(const [a,b,w,h] of [[0,0,7,2],[0,0,2,7],[17,0,7,2],[22,0,2,7],[0,22,7,2],[0,17,2,7],[17,22,7,2],[22,17,2,7]])g.fillRect(x+a,y+b,w,h)}
  function ring(g,x,y,r,c,n=20){g.fillStyle=c;for(let i=0;i<n*2;i++){const a=i*Math.PI/n;g.fillRect(Math.round(x+Math.cos(a)*r)-1,Math.round(y+Math.sin(a)*r)-1,2,2)}}
  function stroke(g,x,y,X,Y,c,z,shake=0){const n=Math.max(1,Math.ceil(Math.hypot(X-x,Y-y)/3));g.fillStyle=c;for(let i=0;i<=n;i++){const j=shake&&i&&i<n?(Math.sin(i*12.9+x)*43758.5%1)*shake:0;g.fillRect(Math.round(x+(X-x)*i/n+j)-z/2,Math.round(y+(Y-y)*i/n-j)-z/2,z,z)}}
  function effect(g,e){
    const x=e.x*Z+12,y=e.y*Z+12;
    if(e.k==="trace"){stroke(g,x,y,e.X*Z+12,e.Y*Z+12,"#ffe9a8",1);g.fillStyle="#fff";g.fillRect(Math.round(e.X*Z+10),Math.round(e.Y*Z+10),4,4)}
    else if(e.k==="bolt"){stroke(g,x,y-4,e.X*Z+12,e.Y*Z+12,"#3b8fd0",4,5);stroke(g,x,y-4,e.X*Z+12,e.Y*Z+12,"#dffaff",2,5)}
    else if(e.k==="boom"){
      const a=e.t/.5,r=e.r*Z*Math.min(1,.45+a*1.6);
      for(const [c,k] of [["#5a2430",1],["#e24a2c",.86],["#ff9c3e",.64],["#fff0b8",.36]]){const R=r*k*(1-a*a*(k<.9?1:.55));if(R<2)continue;g.globalAlpha=k===1?.6*(1-a):1-a*a;g.fillStyle=c;for(let j=-Math.floor(R/3);j<=R/3;j++){const w=Math.sqrt(Math.max(0,R*R-j*j*9));g.fillRect(Math.round((x-w)/3)*3,Math.round(y/3)*3+j*3,Math.round(w*2/3)*3,3)}}
      g.globalAlpha=1;
    }else if(e.k==="puff"||e.k==="wreck"){
      const a=e.t/.5,n=e.k==="wreck"||e.big?10:5,r=(e.big||e.k==="wreck"?22:11)*a;g.globalAlpha=1-a;
      for(let i=0;i<n;i++){const t=i*6.283/n+x;g.fillStyle=i%2?"#ffd36b":e.k==="wreck"?"#7d7a92":"#fff4d8";g.fillRect(Math.round(x+Math.cos(t)*r)-2,Math.round(y+Math.sin(t)*r)-2,4,4)}g.globalAlpha=1;
    }else if(e.k==="heal"){const a=e.t/.5;g.globalAlpha=1-a;ring(g,x,y,30+a*110,"#8dffb0",26);g.globalAlpha=1}
  }
  function gates(g,s,time){
    const list=S.nightPlan(s.seed,s.night).gates,b=Math.floor(time*(s.timer<6?6:2.5))%3;
    for(const n of list){
      const i=S.gates[n],[dx,dy]=[[0,1],[-1,0],[0,-1],[1,0]][n],x=i%W*Z+12+dx*(4+b*3),y=Math.floor(i/W)*Z+12+dy*(4+b*3);
      for(const [c,o] of [[A.ink,2],["#ff4d3d",0]]){g.fillStyle=c;for(let k=0;k<9;k++){const half=9-k+o,px=x+dx*(k-4),py=y+dy*(k-4);if(dx)g.fillRect(Math.round(px)-(o?1:0),Math.round(py-half),1+(o?2:0),half*2);else g.fillRect(Math.round(px-half),Math.round(py)-(o?1:0),half*2,1+(o?2:0))}}
    }
  }
  function ghost(g,s,time){
    const x=cur%W*Z,y=Math.floor(cur/W)*Z,blink=Math.floor(time*4)%2;
    if(S.powers[tool]){if(tool==="raid"){const ok=s.rice>=S.powers.raid.rice&&!s.cool.raid;ring(g,x+12,y+12,1.75*Z,ok?"#ff8b5a":"#8c8490",26);frame(g,x,y,ok?"#ffe095":"#8c8490")}return}
    const b=s.b[cur];
    if(b&&b.k!=="rail"){frame(g,x,y,blink?"#fff":"#6fddc8");if(S.kinds[b.k].range)ring(g,x+12,y+12,S.reach(s,b)*Z,"#6fddc8",30);return}
    const p=S.plan(s,tool,cur);
    g.globalAlpha=.6;for(const c of p.path)g.drawImage(A.pic("rail",0,10),c%W*Z,Math.floor(c/W)*Z);
    if(p.ok||p.cost){g.globalAlpha=p.ok?.8:.4;g.drawImage(A.icon(tool),x,y)}g.globalAlpha=1;
    if(S.kinds[tool].range&&(p.ok||p.cost))ring(g,x+12,y+12,S.reach(s,{k:tool,lv:1})*Z,p.ok?"#ffe095":"#8c8490",30);
    frame(g,x,y,p.ok?blink?"#fff":"#8dffb0":"#ff6657");
  }

  document.getElementById("siege-open")?.addEventListener("click",()=>lobby());
  if(typeof gamepad!=="undefined")gamepad.register?.(()=>!!match&&!match.done&&!dom.sheet.open&&![...document.querySelectorAll("dialog[open]")].some(d=>d!==dom.root));
  return {lobby,begin,leave,select,get match(){return match},get tool(){return tool},get cursor(){return cur}};
})();
