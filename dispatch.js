"use strict";
// Each row is one station, three assignments and a shared recovered dispatch.
const dispatch=(()=>{
 const book=[
 ["最後の送信","短波の呼び声","禁書奪取","司令部発、各局へ。八つの貨物は同じ列車に積むな。"],
 ["終電の囮","分岐器の復旧","屋根の上の追跡","消された終着駅。運転士の手帳には、存在しない十七番線。"],
 ["石像の衛兵","三面の誓い","石の瞳","三面の像が見つめる壁に「門番は八つの声で話す」とある。"],
 ["最後の暖炉","凍結搬送路","研究班救出","解凍記録。試料は別々の部屋にいても、同じ夢を見ていた。"],
 ["固定砲座","時限装置の解除","雪中の地雷原","赤い封蝋の命令書。黒陽計画に武器の持ち込みを禁ず。"],
 ["溶岩への誘導","鋼の焼き入れ","落ちる足場","十六の錠は鋳造された。鍵の発注は一度もなかった。"],
 ["隔壁死守","排水網再接続","潜水回収","水深八百。海底ケーブルの向こうから、鐘が八度鳴った。"],
 ["装甲突破","機関車の入換","圧延機の谷","整備兵の日記。車両の窓が内側から溶けていた。"],
 ["孵化阻止","心音同期","眠れる巨獣","記録紙に八本の脈。九本目は我々の足元から来ている。"],
 ["妨害局破壊","暗号鍵の復元","光の警戒網","復号結果。『彼は囚人ではない。扉を押さえている』"],
 ["黄金の近衛","贋作鑑定","金塊の搬出","国庫の台帳。黒い太陽の買い手は、名前のない魔術師。"],
 ["三色の竜","竜印の陣","最後の竜卵","火の中に残った殻。内側に巨大な翼の影が焼き付いている。"],
 ["帰らぬ連隊","墓碑の記憶","昨日の自分","同じ筆跡で、違う日付の墓碑が十六。最後の一つは明日。"],
 ["反射の刃","冬宮の分光器","閉じる回廊","結晶の中で、太陽の光だけが逆向きに落ちていた。"],
 ["変異群体","血清の分離","非常灯の下で","最後の培養記録。神は器を待っている。術者が笑っている。"],
 ["守護者の残響","黒陽の封印","空間崩落","『我々は神を封じた。だが、扉を開く者までは封じられなかった』"]
 ];
 // One radio line per assignment sets the scene before it starts.
 const calls=[
 ["送信機がまだ生きています。広場へ、短い電文を送れます。","誰かが打っています。同じ調子で返してみてください。","黒塗りの書類が残っています。照明の外を歩いてください。"],
 ["終電が、時刻表どおりに走っています。乗客は敵だけです。","線路が切れています。つなげば、列車が道を開きます。","走る列車の屋根です。足元の切れ目に気をつけて。"],
 ["石像の位置が、さっきと違います。目を離さないで。","石の顔が、ばらばらの方を向いています。","あの目が開いたら、動かないでください。"],
 ["暖炉がひとつだけ残っています。火を絶やさないで。","床が全部凍っています。止まれる場所を探しましょう。","研究員が取り残されています。一緒に連れて帰りましょう。"],
 ["砲座が動きます。そこなら持ちこたえられます。","時限装置です。命令書が半分だけ残っていました。","雪の下に地雷があります。探知機の数字を信じてください。"],
 ["溶岩が近すぎます。……でも、押し返すには便利ですね。","星鉄がまだ熱いままです。温度を保ってください。","床板がもちません。同じ場所に戻らないで。"],
 ["壁の外から叩かれています。穴を全部ふさいでください！","排水管が抜かれています。口どうしをつなぎ直しましょう。","沈んだ試料を拾います。酸素は長くもちません。"],
 ["整備廠の扉が閉まります。戦車で突っ切ってください！","貨車が詰まって、機関車が出られません。","圧延機が止まりません。赤く光ったら離れて。"],
 ["卵が脈を打っています。かえる前に壊してください。","記録紙の心音に、こちらから合わせてみてください。","大きいのが寝ています。足音を立てないで。"],
 ["銃が鳴りません。飛んできた弾を、そのまま返しましょう。","番号は4桁です。間違えても、手がかりは残ります。","光に触れると警報が鳴ります。すき間を通ってください。"],
 ["金の盾は正面からでは破れません。ぶつけてやりましょう。","宝箱のひとつが、妙に軽いんです。","全部は持てませんよ。欲張りすぎないで。"],
 ["竜の色が違います。祭壇の火と水と木を借りてください。","封印の陣が欠けています。重ならないように埋めて。","卵がまだ温かいです。炎が来たら柱の裏へ。"],
 ["もう亡くなった人たちです。灯りの中で眠らせてあげて。","墓碑が十六。同じ日付が、ふたつずつあります。","後ろから来るのは……昨日のあなたです。"],
 ["壁に当てた刃は、強くなって戻ります。","鏡をそろえると、光が向こうへ届きます。","床も壁も氷です。滑り出したら止まれません。"],
 ["倒すと増えます。小さいうちに片付けてください。","試験管の中身が混ざっています。色ごとに戻しましょう。","明かりが落ちました。何か、一緒にいます。"],
 ["黒い太陽が回っています。光を追いかけないで。","紋章をなぞれば封印が開きます。同じ線は、二度なぞれません。","引き寄せられています！　石を集めて、早く外へ！"]
 ];
 const categories=["武力制圧","技術攻略","特殊任務"],tones=["#ff9960","#63eced","#ffe17c"];
 const box=document.createElement("dialog");
 box.id="dispatch";box.setAttribute("aria-labelledby","dispatch-title");
 box.innerHTML=`<header><b>★</b><div><small></small><strong id="dispatch-title"></strong></div><output></output><button aria-label="中断">Ⅱ</button></header>
 <div class="gauge"><b></b><span></span></div>
 <div class="scope"><canvas width="480" height="264"></canvas><div class="paper"><small></small><h2></h2><q></q><figure><canvas width="480" height="264" role="img" aria-label="お手本の動画"></canvas><dl></dl></figure><p></p><i></i><div></div></div></div>
 <footer><strong></strong><span></span><button>回避</button></footer>
 <div class="pad"><span class="stick" aria-label="移動パッド"><b></b></span><button></button></div>`;
 document.body.append(box);
 const $=s=>box.querySelector(s),canvas=$("canvas"),ctx=canvas.getContext("2d"),paper=$(".paper");
 const actions=[...box.querySelectorAll("footer button,.pad button")];
 ctx.imageSmoothingEnabled=false;
 let g=null,film=null,held=new Set(),finger=null,stick=null;
 const touch=matchMedia("(pointer:coarse)");
 const historyKey="soviet-assignments-1";
 function history(){try{return JSON.parse(localStorage.getItem(historyKey))||{}}catch{return {}}}
 function roll(o,i,r){
   if(r.mission)return r.mission;
   const list=history()[i]||[];
   const left=[0,1,2].filter(x=>!list.slice(0,list.length%3).includes(x)&&x!==list.at(-1));
   return r.mission={type:left[Math.floor(Math.random()*left.length)],seed:1+Math.floor(Math.random()*2147483645),fails:0}
 }
 function remember(o,i,m){
   if(o.practice)return;
   const h=history(),a=h[i]||[];
   if(h.last?.[i]===m.seed)return;
   (h.last??={})[i]=m.seed;
   (h.seen??={})[i]=(h.seen[i]||0)|(1<<m.type);
   h[i]=[...(a.length>=3?[]:a),m.type];
   try{localStorage.setItem(historyKey,JSON.stringify(h))}catch{}
 }
 function archive(parent,o){
   const h=history(),seen=h.seen||{};
   const total=book.reduce((s,_,i)=>s+categories.filter((_,k)=>seen[i]&(1<<k)).length,0);
   const page=document.createElement("details");page.className="mission-records";
   const header=document.createElement("summary");header.textContent="地下作戦記録　"+total+" / 48　▾";page.append(header);
   const records=document.createElement("div");records.className="j-records";page.append(records);
   book.forEach((row,i)=>{
     const line=document.createElement("section"),caption=document.createElement("strong");
     caption.textContent=String(i+1).padStart(2,"0")+"　"+vault.title({i});line.append(caption);
     const m=o.bag.tunnels?.[i]?.mission;
     for(let k=0;k<3;k++){
       const item=document.createElement("span"),win=seen[i]&(1<<k);
       item.textContent=(win?"✓ ":m?.type===k&&!m.won?"▶ ":"・")+row[k];
       item.style.color=win?tones[k]:"#a59c89";line.append(item)
     }
     if(m?.won){const story=document.createElement("div");story.textContent=row[3];line.append(story)}
     records.append(line)
   });parent.append(page)
 }
 function button(text,fn){
   const b=document.createElement("button");b.textContent=text;b.onclick=fn;$(".paper div").append(b);return b
 }
 // The rule goes in the briefing; the keys that work here get their own line.
 function controls(){
   const puzzle=g.type===1&&!g.fallback,act=g.action||"回避";
   if(gamepad.on)return gamepad.controls(g,act);
   if(g.hold)return g.hold;
   if(puzzle)return touch.matches?"画面を押して操作":"クリック、または矢印とSpaceキー";
   if(g.type===0&&g.i===4&&!g.fallback)return touch.matches?"画面をなぞって狙う":"マウスで押して狙う、または矢印";
   return (g.type===0?"攻撃は自動　／　":"")+(touch.matches?"画面かパッドで移動、ボタンで"+act:"WASD・矢印・マウスで移動、"+act+"はSpaceキー")
 }
 function overlay(tag,title,desc,call="",how=""){
   $(".paper q").textContent=call;$(".paper q").hidden=!call;$(".paper i").textContent=how;$(".paper i").hidden=!how;
   paper.hidden=false;$(".paper small").textContent=tag;$(".paper h2").textContent=title;
   film=null;$(".paper figure").hidden=true;$(".paper p").hidden=!desc;
   $(".paper p").textContent=desc;$(".paper div").replaceChildren();held.clear();finger=stick=null;knob.style.transform="";g.tap=false;g.play=false;
   $("header button").disabled=true
 }
 function resume(){
   g.play=true;g.halted=false;film=null;paper.hidden=true;$("header button").disabled=false;canvas.focus()
 }
 function pause(){
   if(!g?.play)return;
   g.halted=true;
   const risk=!g.lab&&g.t>0,cost=risk?"（失敗扱い）":"";
   overlay("作戦中断",g.name,g.help+(risk?"　途中で離れるとHPを20%失います。":""),"",controls());button("再開",resume).focus();button("最初から"+cost,()=>abandon(()=>start(g.fallback)));button((g.lab?"任務選択":"地上へ帰還")+cost,()=>abandon(exit))
 }
 function exit(){
   const old=g;g=film=null;box.close();held.clear();finger=stick=null;keys.clear();pointer=undefined;
   if(old.muted!=null)music.muted=old.muted;
   if(old.lab){ui.lab.showModal();document.querySelector("#mission-index").focus()}
   else old.end(old.m.won)
 }
 // Flawless pay grows by chapter. Failure hurts, but never kills outside combat.
 function bounty(i){return 1000+500*(1+Math.floor(i/3))}
 function wound(){const p=run.player;p.hp=Math.max(Math.min(p.hp,1),p.hp-p.maxHp*.2);updateHud()}
 function abandon(next){
   if(!g.lab&&g.t>0){g.m.fails++;wound()}
   next()
 }
 function finish(win,reason=""){
   if(!g.play)return;
   const {m,i,lab}=g;g.over=true;
   if(win){
     const perfect=!g.errors&&!g.fallback&&!m.fails&&g.left>0;
     if(!lab&&!m.won){
       if(!g.fallback)remember(run.op,i,m);
       if(g.cache)researchData(run.player).points+=350;
       if(perfect){const p=run.player;p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.3);researchData(p).points+=bounty(i)}
       m.won=true
     }
     sample("loot");
     overlay("極秘電文　／　"+String(i+1).padStart(2,"0"),perfect?"完全成功":"任務成功",book[i][3]+(g.cache&&!lab?"　臨時宝箱＋350 RP":"")+(perfect&&!lab?"　無傷報酬 ＋"+bounty(i).toLocaleString("ja-JP")+" RP・HP30%回復":""));
     button(lab?"もう一度":"報酬の扉へ",lab?()=>start(false,true):exit).focus();
     if(lab)button("任務選択",exit)
   }else{
     m.fails++;sample("boom");
     if(!lab)wound();
     overlay(lab?"訓練　／　体力の損失なし":"HP −20%　／　残機消費なし",reason||"時間切れ",m.fails>=2?"支援解禁　制限時間と耐久を拡張。"+g.hint:"同じ配置で再挑戦できます。"+g.hint);
     button("再挑戦",()=>start(false)).focus();
     if(m.fails>=3)button("戦闘で強行突破",()=>start(true));
     button(lab?"任務選択":"地上へ帰還",exit)
   }
 }
 // What the player steers: a hero on foot, a puzzle desk, or a craft with one lever.
 function steering(){return g.type===1&&!g.fallback?"desk":g.type===2&&g.i===6?"lever":"walk"}
 // The controls line follows the device in use, even while the sheet is open.
 function reword(){
   if(!g||paper.hidden)return;
   const line=$("figure dt.how+dd");
   if(!$(".paper figure").hidden&&line)line.textContent=controls();
   if(!$(".paper i").hidden)$(".paper i").textContent=controls();
 }
 const roller=seed=>()=>(seed=seed*16807%2147483647)/2147483647;
 // Everything an engine needs, shared by the real assignment and its silent demo.
 function prepare(i,type,seed,{easy=false,lab=false,fallback=false}){
   const rand=roller(seed),s={i,type,lab,fallback,easy,rand,int:n=>Math.floor(rand()*n),shuffle:a=>{for(let j=a.length-1;j>0;j--){const k=Math.floor(rand()*(j+1));[a[j],a[k]]=[a[k],a[j]]}return a},
     t:0,left:(easy?120:80),errors:0,cd:0,ifr:0,toast:"",until:0,event:-1,
     hp:easy?14:8,parts:[],status:"",hint:"",miss:()=>{s.errors++;sample("boom",.07)},say:(str,t=1.5)=>{s.toast=str;s.until=s.t+t},
     burst:(x,y,c)=>{for(let n=0;n<10;n++)s.parts.push({x,y,u:rand()*92-46,v:-rand()*80,c,t:.45})}
   };
   return s
 }
 function ignite(s){
   const v=s.i*3+s.type,made=!s.fallback&&(sortieField[v]||sortieDesk[v]);
   s.engine=(made||[sortieBattle,sortieLogic,sortieEscape][s.type])(s);
   if(s.limit)s.left=Math.round(s.limit*(s.easy?1.4:1))
 }
 function sparks(s,dt){
   for(let n=s.parts.length-1;n>=0;n--){
     const p=s.parts[n];p.t-=dt;p.x+=dt*p.u;p.y+=dt*p.v;p.v+=280*dt;
     stationArt.rect(s.ctx,p.x,p.y,3,3,p.c);if(p.t<=0)s.parts.splice(n,1)
   }
 }
 // The demo is the real assignment on a fixed seed, driven by recorded hands.
 // Changing an engine means recording its tape again (see demo-record.cjs outside the public folder).
 const screen=$("figure canvas").getContext("2d"),STEP=1/60;
 screen.imageSmoothingEnabled=false;
 const codes={l:"ArrowLeft",r:"ArrowRight",u:"ArrowUp",d:"ArrowDown",s:"Space"};
 function rewind(){
   const [seed,frames,text]=film.tape;
   Object.assign(film,{n:0,due:0,rest:0,at:null,hit:-9,acts:text.split(" ").map(a=>{const [,gap,op,x,y]=a.match(/^(\d*)([a-zA-Z])(?:(-?\d+),(-?\d+))?$/);return [+gap,op,+x,+y]}),next:0,frames});
   let sum=0;for(const a of film.acts)a[0]=sum+=a[0];
   const s=film.s=prepare(film.i,film.type,seed,{lab:true});
   Object.assign(s,{m:{seed},ctx:screen,held:new Set(),finger:null,stick:null,play:true,bg:film.bg,finish(){film.n=film.frames}});
   ignite(s)
 }
 function act([,op,x,y]){
   const s=film.s,code=codes[op.toLowerCase()];
   if(code){
     if(op===op.toLowerCase()){s.held.add(code);if(op==="s"){s.tap=true;film.hit=film.n}s.engine.key?.(code)}
     else s.held.delete(code)
   }else if(op==="p"){film.at=s.finger={x,y};film.hit=film.n;s.engine.click?.(x,y)}
   else if(op==="m")film.at=s.finger={x,y};
   else if(op==="q")s.finger=null
 }
 function project(dt){
   if(film.rest>0){if((film.rest-=dt)<=0)rewind();return}
   film.due=Math.min(film.due+dt,.1);
   hushed=true;
   try{
     let moved=false;
     while(film.due>=STEP&&film.n<film.frames){
       const s=film.s;film.due-=STEP;moved=true;
       while(film.next<film.acts.length&&film.acts[film.next][0]<=film.n)act(film.acts[film.next++]);
       s.t+=STEP;s.left-=STEP;s.cd-=STEP;s.ifr-=STEP;
       s.engine.update(STEP);s.tap=false;film.n++
     }
     if(moved){
       screen.drawImage(film.bg,0,0);film.s.engine.draw();sparks(film.s,dt);hands()
     }
     if(film.n>=film.frames)film.rest=1.3
   }catch(e){console.warn("demo",film.i*3+film.type,e);film=null;$("figure canvas").hidden=true}
   finally{hushed=false}
 }
 // Show the hands as well: a stick and button on foot, a fingertip on the desk.
 function hands(){
   const {disk:D,rect:R,text:T,gold,red,ink,white}=stationArt,s=film.s,c=screen,fresh=film.n-film.hit;
   R(c,0,0,58,17,"#9a3026");T(c,29,13,"お手本",white,12);
   if(film.at){
     const {x,y}=film.at;
     if(fresh<16)pixelTap(c,x,y,8+fresh);
     D(c,x,y,7,ink);D(c,x,y,5,fresh<16?gold:white);return
   }
   if(s.type===1)return;
   const h=s.held,dx=h.has("ArrowRight")-h.has("ArrowLeft"),dy=h.has("ArrowDown")-h.has("ArrowUp");
   c.globalAlpha=.85;
   if(!(s.i===6&&s.type===2)){D(c,38,226,24,ink);D(c,38,226,21,"#39465a");D(c,38+dx*11,226+dy*11,10,dx||dy?gold:"#80715a")}
   if(s.action!==""){const on=fresh<20;D(c,440,226,24,ink);D(c,440,226,21,on?red:"#5c2a2a");c.globalAlpha=1;T(c,440,230,s.action||"回避",on?white:"#c9b9a0",(s.action||"").length>3?10:12)}
   else{const on=h.has("Space");D(c,440,226,24,ink);D(c,440,226,21,on?red:"#5c2a2a");c.globalAlpha=1;T(c,440,230,on?"押す":"離す",on?white:"#c9b9a0",12)}
   c.globalAlpha=1
 }
 function pixelTap(c,x,y,r){for(let n=0;n<20;n++)stationArt.rect(c,x+r*Math.cos(n*.314)-1,y+r*Math.sin(n*.314)-1,3,3,stationArt.gold)}
 function brief(){
   const v=g.i*3+g.type,[goal,care]=dispatchBrief[v],tape=typeof demoTapes!=="undefined"&&demoTapes[v],list=$("figure dl");
   list.replaceChildren();
   for(const [key,name,text] of [["goal","目的",goal],["how","操作",controls()],["care","注意",care]]){
     const a=document.createElement("dt"),b=document.createElement("dd");a.className=key;a.textContent=name;b.textContent=text;list.append(a,b)
   }
   const end=document.createElement("dd");end.className="end";
   end.textContent=(g.type===1?"時間切れで失敗":"耐久 ◆ か時間がなくなると失敗")+(g.lab?"":"　HP −20%");list.append(end);
   $(".paper figure").hidden=false;$("figure canvas").hidden=!tape;
   if(tape){film={i:g.i,type:g.type,tape,bg:g.bg};rewind();project(STEP)}
 }
 // Goal and pips. An engine may set g.score; otherwise the count in its status is used.
 function gauge(){
   const m=g.score||/(\d+) ?\/ ?(\d+)/.exec(g.status)?.slice(1).map(Number),bar=$(".gauge span");
   const key=m?Math.floor(m[0])+"/"+m[1]:"";
   if(bar.dataset.now===key)return;
   bar.dataset.now=key;bar.hidden=!m;
   if(!m)return;
   if(bar.childElementCount!==m[1])bar.replaceChildren(...Array.from({length:m[1]},()=>document.createElement("i")));
   [...bar.children].forEach((b,j)=>b.className=j<Math.floor(m[0])?"on":"")
 }
 function start(fallback=false,reroll=false){
   const {i,m,lab,end,muted}=g;
   if(reroll){m.seed=1+Math.floor(Math.random()*2147483645);m.fails=0}
   if(muted!=null)music.muted=muted;
   const type=fallback?0:m.type,easy=m.fails>=2;
   g=Object.assign(prepare(i,type,m.seed,{easy,lab,fallback}),{m,end,muted,finish,ctx,held,
     name:fallback?"強行突破":book[i][type]});
   // Surprises use their own numbers, so a demo of the same seed plays out the same way.
   const luck=roller(m.seed%99991+7);
   g.event=fallback?-1:Math.floor(luck()*10)<3?Math.floor(luck()*7):-1;
   g.bg=stationArt.floor(i,luck);
   if(type===2&&i===14)music.muted=true;
   ignite(g);
   box.style.setProperty("--signal",tones[type]);
   $("header small").textContent="第"+(i+1)+"区　"+vault.title({i})+"　／　"+categories[type];
   $("#dispatch-title").textContent=g.name;
   const turret=type===0&&i===4&&!fallback;
   for(const b of actions){b.hidden=turret||g.action===""||type===1&&!g.action;b.textContent=g.action||"回避"}
   $(".pad").hidden=turret||type===1;
   // While playing: the goal above the picture, the danger below it. The full rule waits in the pause sheet.
   const [goal,care]=fallback?["敵を8体倒す","敵から離れて撃つ"]:dispatchBrief[i*3+type];
   $(".gauge b").textContent=goal;$("footer span").textContent=care;
   frame(0);
   overlay(lab?"訓練　／　進行記録に影響なし":m.fails?"再出撃　"+(m.fails+1)+" 回目":"地下作戦指令",g.name,fallback?g.help:easy?"支援中　"+g.hint:"",fallback?"":"「"+calls[i][type]+"」",fallback?controls():"");
   if(!fallback)brief();
   button("任務開始",resume).focus();
   if(m.fails>=3&&!fallback)button("強行突破",()=>start(true));
   button(lab?"任務選択":"地上へ帰還",exit)
 }
 function open(i,m,end){
   if(g)return;
   g={i,m,end,lab:!end,muted:music.muted};
   keys.clear();pointer=undefined;box.showModal();start()
 }
 function frame(dt){
   if(!g)return;
   if(!g.play&&dt){if(film&&!document.hidden)project(dt);return}
   if(dt){
     g.t+=dt;g.left-=dt;g.cd-=dt;g.ifr-=dt;
     if(g.event>=0&&g.t>5&&g.left>0){
       if(g.event===0&&g.type===1){g.left+=10;g.say("予備電源　制限時間＋10秒")}else if(g.event===0){g.hp+=2;g.say("救援物資　耐久＋2")}
       if(g.event===1){g.left+=12;g.say("研究員からの通信　制限時間＋12秒")}
       if(g.event===2){g.say("傍受した声「八つの首を、ここへ……」",2.6);sample("nova")}
       if(g.event===3){g.say("停電・予備発電に切替　時間＋8秒");g.left+=8;g.outage=g.t+1.6}
       if(g.event===4){
         g.cache=true;g.say("秘密の宝箱　成功時に追加報酬",3);sample("loot")
       }
       if(g.event===5){g.quake=g.t+.65;g.say("崩落　予備経路を確保・時間＋6秒",2);g.left+=6;sample("boom")}
       if(g.event===6){
         g.event=-1;
         overlay("臨時取引　／　時計停止","地下商人","「余った物資だ。持っていくなら、どちらかひとつ」");
         button("時間＋15秒",()=>{g.left+=15;resume()}).focus();
         if(g.type===1)button("解法のヒント",()=>{g.say(g.hint,8);resume()});
         else button("耐久＋3",()=>{g.hp+=3;resume()});
         return
       }
       g.event=-1
     }
     g.finger=finger;g.stick=stick||(gamepad.lean.x||gamepad.lean.y?gamepad.lean:null);g.engine.update(dt);g.tap=false;
     if(g.left<=0||g.hp<=0)finish(false,g.hp<=0?"耐久限界":"時間切れ")
   }
   ctx.drawImage(g.bg,g.quake>g.t?Math.round(Math.sin(g.t*49)*2):0,0);
   if(g.outage>g.t){ctx.fillStyle="#160e20a0";ctx.fillRect(0,0,480,264)}
   g.engine.draw();
   if(g.cache&&g.t<8)stationArt.icon(ctx,"crate",30,39,stationArt.gold);
   sparks(g,dt);gauge();
   const msg=g.until>g.t?g.toast:g.status;
   if($("footer strong").textContent!==msg)$("footer strong").textContent=msg;
   const info=(g.type===1?"":"◆ "+g.hp+"　")+Math.ceil(g.left)+" 秒";
   if($("output").textContent!==info)$("output").textContent=info;
   const low=String(g.left<10||g.type!==1&&g.hp<=2);
   if(box.dataset.low!==low)box.dataset.low=low;
   for(const b of actions)b.disabled=g.cd>0||!g.play
 }
 function press(code){
   if(code==="Escape"||code==="KeyP")return pause();
   if(!g.play)return;
   if(["Space","ShiftLeft","ShiftRight","Enter"].includes(code))g.tap=true;
   g.engine.key?.(code)
 }
 window.addEventListener("keydown",e=>{
   if(!g)return;
   e.stopImmediatePropagation();
   if(!g.play){if(e.code==="Escape"){e.preventDefault();if(g.over||g.lab||!g.t)exit();else if(g.halted)resume()}return}
   e.preventDefault();held.add(e.code);if(!e.repeat)press(e.code)
 },true);
 window.addEventListener("keyup",e=>held.delete(e.code),true);
 window.addEventListener("blur",pause);document.addEventListener("visibilitychange",()=>{if(document.hidden)pause()});
 box.oncancel=e=>{e.preventDefault();pause()};
 $("header button").onclick=pause;
 // On touch the action fires on contact, so a second finger never waits for a click.
 for(const b of actions){b.onpointerdown=e=>{if(e.pointerType!=="mouse"){e.preventDefault();b.fired=true;press("Space")}};b.onclick=()=>{if(b.fired)b.fired=false;else press("Space")}}
 const pad=$(".stick"),knob=$(".stick b");
 function lean(e){
   const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,n=Math.hypot(x,y),m=Math.min(1,34/(n||1));
   stick={x:n<7?0:x/n,y:n<7?0:y/n};knob.style.transform="translate("+x*m+"px,"+y*m+"px)"
 }
 pad.onpointerdown=e=>{if(!g?.play)return;e.preventDefault();pad.setPointerCapture(e.pointerId);lean(e)};
 pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId)&&g?.play)lean(e)};
 pad.onlostpointercapture=()=>{stick=null;knob.style.transform=""};
 function coords(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*480/r.width,y:(e.clientY-r.top)*264/r.height}}
 canvas.onpointerdown=e=>{
   if(!g?.play)return;canvas.setPointerCapture(e.pointerId);
   finger=coords(e);g.engine.click?.(finger.x,finger.y)
 };
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))finger=coords(e)};
 canvas.onlostpointercapture=()=>finger=null;
 const select=document.querySelector("#mission-index");
 book.forEach((row,i)=>{const group=document.createElement("optgroup");group.label=(i+1)+"　"+vault.title({i});select.append(group);
   row.slice(0,3).forEach((name,k)=>group.append(new Option((i+1)+"　"+categories[k]+"・"+name,i*3+k)))});
 document.querySelector("#mission-go").onclick=()=>{const v=+select.value;ui.lab.close();open(Math.floor(v/3),{type:v%3,fails:0,seed:1+Math.floor(Math.random()*2147483645)})};
 return {archive,get active(){return !!g},get playing(){return g?.play?steering():""},get erasable(){return g?.i===9},reword,roll,open,frame,name:(i,m)=>book[i][m.type],log:i=>book[i][3]}
})();
