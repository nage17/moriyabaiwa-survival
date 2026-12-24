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
 ["装甲突破","機関部の組立","圧延機の谷","整備兵の日記。車両の窓が内側から溶けていた。"],
 ["孵化阻止","心音同期","眠れる巨獣","記録紙に八本の脈。九本目は我々の足元から来ている。"],
 ["妨害局破壊","暗号鍵の復元","光の警戒網","復号結果。『彼は囚人ではない。扉を押さえている』"],
 ["黄金の近衛","贋作鑑定","金塊の搬出","国庫の台帳。黒い太陽の買い手は、名前のない魔術師。"],
 ["三色の竜","竜印の相剋","最後の竜卵","火の中に残った殻。内側に巨大な翼の影が焼き付いている。"],
 ["帰らぬ連隊","墓碑の記憶","昨日の自分","同じ筆跡で、違う日付の墓碑が十六。最後の一つは明日。"],
 ["反射の刃","冬宮の分光器","閉じる回廊","結晶の中で、太陽の光だけが逆向きに落ちていた。"],
 ["変異群体","血清調合","非常灯の下で","最後の培養記録。神は器を待っている。術者が笑っている。"],
 ["守護者の残響","黒陽の封印","空間崩落","『我々は神を封じた。だが、扉を開く者までは封じられなかった』"]
 ];
 const categories=["武力制圧","技術攻略","特殊任務"],tones=["#ff9960","#63eced","#ffe17c"];
 const box=document.createElement("dialog");
 box.id="dispatch";box.setAttribute("aria-labelledby","dispatch-title");
 box.innerHTML=`<header><b>★</b><div><small></small><strong id="dispatch-title"></strong></div><output></output><button aria-label="中断">Ⅱ</button></header>
 <div class="scope"><canvas width="480" height="264"></canvas><div class="paper"><small></small><h2></h2><p></p><div></div></div></div>
 <footer><strong></strong><span></span><button>回避</button></footer>`;
 document.body.append(box);
 const $=s=>box.querySelector(s),canvas=$("canvas"),ctx=canvas.getContext("2d"),paper=$(".paper");
 ctx.imageSmoothingEnabled=false;
 let g=null,held=new Set(),finger=null;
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
 function overlay(tag,title,desc){
   paper.hidden=false;$(".paper small").textContent=tag;$(".paper h2").textContent=title;
   $(".paper p").textContent=desc;$(".paper div").replaceChildren();held.clear();finger=null;g.tap=false;g.play=false;
   $("header button").disabled=true
 }
 function resume(){
   g.play=true;g.halted=false;paper.hidden=true;$("header button").disabled=false;canvas.focus()
 }
 function pause(){
   if(!g?.play)return;
   g.halted=true;
   const risk=!g.lab&&g.t>0,cost=risk?"（失敗扱い）":"";
   overlay("作戦中断",g.name,g.help+(risk?"　途中で離れるとHPを20%失います。":""));button("再開",resume).focus();button("最初から"+cost,()=>abandon(()=>start(g.fallback)));button((g.lab?"任務選択":"地上へ帰還")+cost,()=>abandon(exit))
 }
 function exit(){
   const old=g;g=null;box.close();held.clear();finger=null;keys.clear();pointer=undefined;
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
 function start(fallback=false,reroll=false){
   const {i,m,lab,end,muted}=g;
   if(reroll){m.seed=1+Math.floor(Math.random()*2147483645);m.fails=0}
   if(muted!=null)music.muted=muted;
   let seed=m.seed;
   const rand=()=> (seed=seed*16807%2147483647)/2147483647;
   const type=fallback?0:m.type,easy=m.fails>=2;
   g={i,m,lab,end,muted,type,fallback,easy,rand,int:n=>Math.floor(rand()*n),shuffle:a=>{for(let j=a.length-1;j>0;j--){const k=Math.floor(rand()*(j+1));[a[j],a[k]]=[a[k],a[j]]}return a},
     name:fallback?"強行突破":book[i][type],t:0,left:(easy?120:80),errors:0,cd:0,ifr:0,toast:"",until:0,
     hp:easy?14:8,parts:[],status:"",hint:"",finish,ctx,held,miss:()=>{g.errors++;sample("boom",.07);},say:(s,t=1.5)=>{g.toast=s;g.until=g.t+t},
     burst:(x,y,c)=>{for(let n=0;n<10;n++)g.parts.push({x,y,u:rand()*92-46,v:-rand()*80,c,t:.45})}
   };
   g.event=fallback?-1:g.int(10)<3?g.int(7):-1;
   g.bg=stationArt.floor(i,rand);
   if(type===2&&i===14)music.muted=true;
   g.engine=[sortieBattle,sortieLogic,sortieEscape][type](g);
   box.style.setProperty("--signal",tones[type]);
   $("header small").textContent="第"+(i+1)+"区　"+vault.title({i})+"　／　"+categories[type];
   $("#dispatch-title").textContent=g.name;
   $("footer button").hidden=type===1&&!g.action;
   $("footer button").textContent=g.action||"回避";
   $("footer span").textContent=g.help;
   frame(0);
   overlay(lab?"訓練　／　進行記録に影響なし":m.fails?"再出撃　"+(m.fails+1)+" 回目":"地下作戦指令",g.name,g.help+(easy?"　支援中 "+g.hint:""));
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
   if(!g||(!g.play&&dt))return;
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
     g.finger=finger;g.engine.update(dt);g.tap=false;
     if(g.left<=0||g.hp<=0)finish(false,g.hp<=0?"耐久限界":"時間切れ")
   }
   ctx.drawImage(g.bg,g.quake>g.t?Math.round(Math.sin(g.t*49)*2):0,0);
   if(g.outage>g.t){ctx.fillStyle="#160e20a0";ctx.fillRect(0,0,480,264)}
   g.engine.draw();
   if(g.cache&&g.t<8)stationArt.icon(ctx,"crate",30,39,stationArt.gold);
   for(let n=g.parts.length-1;n>=0;n--){
     const p=g.parts[n];p.t-=dt;p.x+=dt*p.u;p.y+=dt*p.v;p.v+=280*dt;
     stationArt.rect(ctx,p.x,p.y,3,3,p.c);if(p.t<=0)g.parts.splice(n,1)
   }
   const msg=g.until>g.t?g.toast:g.status;
   if(g.instructions&&$("footer span").textContent!==g.instructions)$("footer span").textContent=g.instructions;
   if($("footer strong").textContent!==msg)$("footer strong").textContent=msg;
   const info=(g.type===1?"":"◆ "+g.hp+"　")+Math.ceil(g.left)+" 秒";
   if($("output").textContent!==info)$("output").textContent=info;
   $("footer button").disabled=g.cd>0||!g.play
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
 $("footer button").onclick=()=>press("Space");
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
 return {archive,get active(){return !!g},roll,open,frame,name:(i,m)=>book[i][m.type],log:i=>book[i][3]}
})();
