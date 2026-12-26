"use strict";
// The expedition's story: short radio scenes above ground, sixteen diary pages below.
// Scenes play once per expedition, never in practice, and can be read again from the map.
const saga=(()=>{
  // The record began again for everyone on 2026-12-24. The first one stays untouched under "soviet-story-1".
  const key="soviet-story-2",buildKey="soviet-final-build-1",campKey="soviet-final-camp-1";
  const cast={
    a:["通信手　笹見もも","live"],
    v:["技術顧問（映像なし）","live"],
    d:["研究者",""]
  };
  // id: [title, picture, lines, note for the stage hands]. Lines without a speaker are narration.
  // A line may end with stage directions: a mood (sad, shock, glad), p<picture>, x<where the camera looks>, or a cue.
  const scenes={
    s1:["灯の消えた広場",1,[
      ["","冬の夜。赤の広場の灯が、ひとつ残らず消えた。","lights"],
      ["a","聞こえますか、同志。こちら通信手、笹見もも。動ける人は、もうあなただけです。","sad"],
      ["v","私は技術顧問だ。映像は切れているが、声は届くだろう。星鉄を集めたまえ。灯を取り戻せる。","x239"],
      ["v","ところで、腹は減っていないかね。戦う者は、まず食べることだ。","x239"]]],
    s2:["荷札",10,[
      ["a","倒した敵に、荷札が付いています。「試料　二号」……試料？","shock x230"],
      ["v","古い倉庫の札だろう。気にしなくていい。","x110"],
      ["a","青い矢印の先に、地下への入口もあります。誰かの日誌が落ちているそうです。見つけたら、読ませてください。"]],"2"],
    s3:["先月の設計図",1,[
      ["a","記念塔の下から、巨像の設計図が出てきました。日付は……先月です。","shock x239"],
      ["a","昔の怪物じゃありません。誰かが、いま作っています。","sad x239"],
      ["v","設計図では、腹はふくれないよ。先へ進みたまえ。","x120"]]],
    s4:["氷の下の声",2,[
      ["a","氷の下から声がします。地下の研究室と、つながっているみたい。"],
      ["v","地下は勧めないね。寒いし、何もない。"],
      ["a","顧問。どうして「何もない」と知っているんですか？","shock"],
      ["v","……寒い所には、たいてい何もないものだ。"]]],
    s5:["空の食料庫",11,[
      ["a","弾薬庫の隣は食料庫です。でも、棚が全部からっぽで。","sad x70"],
      ["a","床に、米俵を引きずった跡だけ残っています。","x160"],
      ["v","米は無事だよ。……いや、無事だといいね。","x240"]]],
    s6:["十七番目の宛先",10,[
      ["a","星鉄の送り状を見つけました。宛先は「第十七炉」。","x230"],
      ["a","変ですね。この国の炉は、十六までしかないのに。","sad x230"],
      ["v","書き間違いだろう。急ごう、同志。","x110"]],"17"],
    s7:["六つの心音",3,[
      ["a","観測所の計器に、心音が六つ。海の底から聞こえます。","shock x150 heart"],
      ["","受信　「縺溘☆縺代※縺上□縺輔＞」","x150 heart garble"],
      ["v","雑音だ。消していい。","x240"],
      ["a","……消しません。誰かが、しゃべっています。","sad x150 heart"]]],
    s8:["言い間違い",3,[
      ["a","「おにぎり」と呼ばれる怪物がいましたよね。ちっとも似ていないのに。"],
      ["v","あれは失敗作だ。完成品は、別にある。"],
      ["a","……顧問。いま、なんて？","shock"],
      ["v","言い間違いだ。列車に気をつけたまえ。","x250"]]],
    s9:["沼の底の看板",12,[
      ["a","巣の奥に、古い看板があります。「誰も腹を空かせない国へ」。","x165"],
      ["a","いい言葉なのに。どうして、毒の沼の底にあるんでしょう。","sad x165"],
      ["v","……いい言葉だったからだよ。","x60"]]],
    s10:["責任者の名前",13,[
      ["a","暗号が解けました。全部の実験に、同じ責任者がいます。","x120"],
      ["a","肩書きは……「技術顧問」。","shock x220"],
      ["v","君たちは、よく食べているようだね。頭がよく回る。","x220"],
      ["","通信は、向こうから切れた。","cut x160"]]],
    s11:["答え",4,[
      ["d","やあ。顔を見せるのは初めてだね。","sign"],
      ["a","どうして、怪物なんか作ったんですか！","shock"],
      ["d","怪物ではない。答えだよ。玉座に座る者は、蓄えるばかりで配らないからね。"]]],
    s12:["三つの名札",4,[
      ["a","竜の首輪に、名札が三つ。……人の名前です。","shock"],
      ["d","全員、覚えている。好きな食べ物もだ。"],
      ["d","それでも、まだ足りない。"]]],
    s13:["温かい供え物",14,[
      ["a","墓標のひとつに、炊きたてのご飯が供えてあります。まだ温かい。","shock x154"],
      ["a","眠っているのは、小さな女の子。名字が……あの研究者と同じです。","sad x154"],
      ["","雪の上に、足跡がひとつ。研究所のほうへ続いている。","x262"]]],
    s14:["閉じた門",5,[
      ["d","門は閉めておいた。できれば、帰ってほしくてね。"],
      ["a","帰りません。灯は、あと三つです。"],
      ["d","そうか。もうすぐだ。もうすぐ、すべての空腹が終わる。"]]],
    s15:["献立表",15,[
      ["a","この壁、実験の記録じゃありません。……献立です。","shock x80"],
      ["a","一番から十五番まで。私たちが倒した相手が、全部。","sad x240"],
      ["d","仕込みは終わった。星鉄も、君が集めてくれた。あとは炊くだけだよ。","x160"]]],
    s16:["最後から二番目の答え",6,[
      ["","受信　「縺溘☆縺代※縺上□縺輔＞」","garble"],
      ["a","海で聞いた、六つの声です。声は助けを呼んでいるのに、体は何もかも壊そうとしています。","sad"],
      ["d","十六番目。最後から二番目の答えだ。"],
      ["a","同志。あの人たちを、もう眠らせてあげてください。","sad"]]],
    after:["足りない一冊",1,[
      ["","実験場は静かに冷えて、広場に朝が来た。"],
      ["a","でも、第十七炉が見つかっていません。あの研究者も。","sad"],
      ["a","地下の日誌を集めてください。本当の行き先が、書いてあるはずです。"]],"dawn"],
    black:["大家",6,[
      ["","地下の奥で、黒い太陽が消えた。"],
      ["a","魔術師も破壊神も、ここを借りていただけみたいです。"],
      ["a","じゃあ……この地下の大家さんは、誰なんでしょう。","sad"]]],
    gate:["十六冊の地図",9,[
      ["a","日誌が十六冊、そろいました。破れた端をつなぐと……地図になります。","x161"],
      ["a","第十七炉は、赤の広場の真下。ずっと、私たちの足の下にあったんです。","shock x161"],
      ["a","行きましょう、同志。朝ごはんの前に。","x161"]],"map"],
    road:["足の下の田んぼ",7,[
      ["","広場の真下に、田んぼが広がっていた。冷たい金色の稲が、風もないのに揺れている。"],
      ["a","ずっと、この上を歩いていたんですね……。待って、同志。お米に、足が生えています！","shock"],
      ["d","収穫前の米は、気が立っている。釜は、田んぼと米倉の、ずっと奥だ。"],
      ["a","食べ物を粗末にする人は、許しません。行きましょう。"]]],
    final:["第十七炉",7,[
      ["","稲の道の終わりに、家ほどもある釜が待っていた。"],
      ["d","来たね。ここが第十七炉。いちばん大きな、釜だ。"],
      ["d","十七番目は違う。世界中が満腹になるまで止まらない。止め方は、私も知らない。"],
      ["a","やめてください！　そんなの、誰も頼んでいません！","shock"],
      ["d","おにぎりには、具が要る。……妹はいつも、大きいほうを私にくれた。","hum"],
      ["d","今度は、私の番だ。","hum"],
      ["","研究者は白衣をたたみ、湯気の向こうへ歩いていった。釜の蓋が、静かに閉まる。","hum walk"],
      ["","最終兵器「The onigiri」　起動。","p17 ignite hum"]]],
    end:["大きいほうを、君に",7,[
      ["","大きなおにぎりは、湯気になってほどけた。"],
      ["","残ったのは、小さな握り飯がひとつ。包み紙に、震えた字で「大きいほうを、君に」。","p16 x165 lull"],
      ["a","……半分こじゃ、足りませんね。みんなで分けましょう。","sad p16 x165 lull"],
      ["","広場に、炊きたての湯気が上がる。受信機が鳴った。今度は、文字化けしていない。","p8 x170 song"],
      ["","「ありがとう」　六つの声が、そろっていた。","p8 x170 song thanks decode"],
      ["a","同志。おかわり、ありますよ。","glad p8 x170 song"],
      ["","赤星遠征　おしまい","p8 x170 song curtain"]],"burst"]
  };
  // Pages turn up in this order, whichever vault is opened first.
  const diary=[
    ["妹と、握り飯がひとつ。妹は半分に割って、大きいほうを私にくれた。","「わたしのほうが、小さいから」"],
    ["妹は、春を待てなかった。","誰も腹を空かせない国を作る。そう決めた。私は十一だった。"],
    ["一粒の米を、一晩で茶碗一杯に増やす方法を見つけた。","これで足りる。みんなに配れる。"],
    ["凍らせた米が、翌朝、棚の上を歩いていた。","少し、かわいい。"],
    ["軍が研究費をくれるという。条件はひとつ。「兵器にしろ」","米は米だ。名前が変わるだけだ、と自分に言った。"],
    ["星鉄を混ぜると、よく言うことを聞く。","昨日、初めて人の形になった。なぜか、おにぎりと呼んでしまった。"],
    ["志願者が六人。炉の中で、ひとつになってしまった。","六人とも、扉の外に家族がいた。"],
    ["炉から電文が届く。文字が化けて、読めない。","……読めないことにした。"],
    ["三角の形にこだわる理由を、助手に聞かれた。","妹が握ると、いつも三角になった。それだけだ。"],
    ["黒い太陽を拝む魔術師が、地下を貸してくれと言う。","家賃は星鉄で払うそうだ。断る理由がない。"],
    ["強い者に米を渡せば、配ってくれると思っていた。","誰も配らなかった。強い者ほど、蓄えた。"],
    ["全員を満たすか。全員をなくすか。","空腹を終わらせる方法は二つある。米は、どちらでもできる。"],
    ["墓に、炊きたてのご飯を供えた。","三角に握ろうとして、手が震えて、できなかった。"],
    ["最後の炉には、星鉄を集めてくれる強い者が要る。","広場の灯を消そう。困っている人がいれば、きっと出てくる。"],
    ["現れた。いい目をしている。","声をかけた。「腹は減っていないかね」。妹に、いつも聞いていた言葉だ。"],
    ["足りないのは、具だけだ。いちばん深く悔やんでいる者がいい。","探すまでもなかった。私だ。"]
  ];
  // The researcher's photograph is sealed like the other faces and opens only after entry.
  async function unlock(secrets){
    onigiri.unlock(secrets);
    if(cast.d[1])return;
    try{
      const image=await openSealed(sealedStoryFace,secrets);
      if(image)cast.d[1]=URL.createObjectURL(new Blob([image],{type:"image/webp"}));
    }catch{}
  }
  const digits=["一","二","三","四","五","六","七","八","九","十","十一","十二","十三","十四","十五","十六"];
  const scene=id=>id[0]==="d"&&diary[id.slice(1)-1]?["日誌　其の"+digits[id.slice(1)-1],9,diary[id.slice(1)-1].map(t=>["",t,"x190 lull page"]),id]:scenes[id];

  let book;
  function save(){try{localStorage.setItem(key,JSON.stringify(book))}catch{}}
  function load(){
    try{book=JSON.parse(localStorage.getItem(key))}catch{}
    if(!book||!Array.isArray(book.seen)){book={seen:[],told:[],vaults:0,won:false};save()}
    if(!Array.isArray(book.told)){book.told=toldSoFar();save()}
  }
  // "seen" is the lasting collection. "told" is only this expedition's part of it, and a new expedition empties it.
  // Records without it get what a player at this point of the expedition has already heard.
  function toldSoFar(){
    const s=readMarch();if(!s)return [...book.seen];
    const deep=s.bag.sites?.filter(n=>n===3).length||0;
    return book.seen.filter(id=>/^s\d/.test(id)?id.slice(1)<=s.i+1:/^d\d/.test(id)?id.slice(1)<=deep:false);
  }
  function newJourney(){book.told=[];save()}
  function mark(id){
    if(id==="recap")return;
    for(const list of [book.seen,book.told])if(!list.includes(id))list.push(id);
  }
  // The title screen loads the record, once the save and the clear count are known.
  const pages=()=>{let n=0;for(let i=0;i<16;i++)n+=book.vaults>>i&1;return n};
  const ready=()=>clearedOps>=16&&pages()===16;
  const seen=id=>book.seen.includes(id);
  const told=id=>book.told.includes(id),fresh=ids=>ids.filter(id=>!told(id));
  // Someone who joins mid-way hears the story so far in three lines.
  function recap(){
    const i=run?.op?.final?16:run?.op?.i||0;
    return ["これまでの話",i<9?1:4,[
      ["a","通信が戻りました、同志。ここまでを短くまとめますね。"],
      ["a","広場の灯が消えて、怪物が現れました。大昔のものじゃありません。誰かが、いまも作っています。"],
      i<9?["v","私は技術顧問だ。君に星鉄集めを頼んでいる。ところで、腹は減っていないかね。"]:
        ["a","作っていたのは、味方のはずの「技術顧問」。地下の日誌を書いた、あの研究者でした。"]]];
  }

  const box=document.createElement("dialog");box.id="saga";box.setAttribute("aria-labelledby","saga-title");
  box.innerHTML=`<div class="saga-view"><canvas aria-hidden="true"></canvas><strong id="saga-title"></strong><div class="saga-shout" aria-hidden="true"><i></i><em></em></div></div>
  <div class="saga-plate"><div class="saga-talk"><div class="saga-face"><img alt=""><canvas width="80" height="88" aria-hidden="true"></canvas></div><div><b></b><p></p></div></div>
  <footer><button class="tool" type="button">スキップ</button><span></span><button class="primary" type="button">次へ ▶</button></footer></div>`;
  document.body.append(box);
  const veil=document.createElement("div");veil.className="saga-veil";veil.hidden=true;veil.onanimationend=()=>{veil.hidden=true};document.body.append(veil);
  const view=box.querySelector(".saga-view"),title=box.querySelector("#saga-title"),face=box.querySelector(".saga-face"),
    photo=face.querySelector("img"),mask=face.querySelector("canvas"),shout=box.querySelector(".saga-shout"),
    talk=box.querySelector(".saga-talk"),who=box.querySelector("b"),words=box.querySelector("p"),count=box.querySelector("span"),
    [skipButton,nextButton]=box.querySelectorAll("button");
  const shouts={ignite:["最終兵器","The onigiri"],curtain:["赤星遠征","おしまい"]};
  let lines=[],at=0,typed=0,timer=0,opened=0,done=null,waiting=null,hush=1,hushTimer=0;
  // The battle march steps back while people talk, and leaves the room to the lullaby.
  function soften(goal){
    clearInterval(hushTimer);
    hushTimer=setInterval(()=>{
      hush+=(goal-hush)*.12;
      if(Math.abs(goal-hush)<.01){hush=goal;clearInterval(hushTimer)}
      applyMusicVolume();
    },40);
  }
  // Speech keeps its own pace: it breathes at commas and hesitates at dots.
  const pause=c=>"。？！".includes(c)?300:c==="、"?150:c==="…"?130:c==="　"?120:42;
  function type(){
    clearTimeout(timer);
    const {text,speaker,has}=lines[at],mood=["sad","shock","glad"].find(m=>has.has(m));let spoken=0;
    typed=0;words.textContent="";
    if(theatre.calm){typed=text.length;words.textContent=text;return}
    const step=()=>{
      words.textContent=text.slice(0,++typed);
      const c=text[typed-1];
      if(speaker&&!"。、…　「」？！".includes(c)&&spoken++%2===0)theatre.voice(speaker,c,typed-1,text,mood);
      if(typed<text.length)timer=setTimeout(step,has.has("page")?pause(c)*1.5:pause(c));
    };
    if(!has.has("decode")){timer=setTimeout(step,at&&lines[at-1].id===lines[at].id?60:450);return}
    // The six voices come through as noise, then clear up one letter at a time.
    const noise="縺ゅｊ縺後→縺",clear="ありがとう";let k=0;
    const turn=()=>{
      words.textContent="「"+clear.slice(0,k)+noise.slice(k)+"」";
      if(k++<clear.length)timer=setTimeout(turn,k===1?1100:300);
      else{typed=clear.length+2;words.textContent=text.slice(0,typed);timer=setTimeout(step,900)}
    };
    turn();
  }
  function show(){
    const {speaker,title:name,picture,note,n,total,id,has}=lines[at],person=cast[speaker];
    if(!n&&!told(id)&&!lines.reading){mark(id);save()}
    if(title.textContent!==name){title.textContent=name;title.style.animation="none";title.offsetWidth;title.style.animation=""}
    let look=160,mood="calm",cue="",scenery=picture;
    for(const d of has){
      if(/^x\d+$/.test(d))look=+d.slice(1);
      else if(/^p\d+$/.test(d))scenery=+d.slice(1);
      else if(["sad","shock","glad"].includes(d))mood=d;
      else if(["lights","heart","cut","sign","walk","ignite","thanks"].includes(d))cue=d;
    }
    theatre.look(look);theatre.show(scenery,scenery===picture?note:"");theatre.cue(cue);
    const song=has.has("song")?"dawn":has.has("lull")?"box":has.has("hum")?"furnace":"";
    theatre.tune(song);soften(song?0:.3);
    talk.classList.toggle("alone",!person);talk.classList.toggle("page",has.has("page"));words.classList.toggle("garble",has.has("garble"));
    who.hidden=!person;who.textContent=person?.[0]||"";
    const photographed=speaker==="d",portrait=person&&(!photographed||person[1]);
    face.hidden=!portrait;photo.hidden=!photographed;
    if(photographed&&person[1]&&photo.getAttribute("src")!==person[1])photo.src=person[1];
    theatre.speak(portrait?mask:null,speaker,mood,()=>typed<lines[at]?.text.length);
    const loud=shouts[has.has("ignite")?"ignite":has.has("curtain")?"curtain":""];
    shout.hidden=!loud;talk.classList.toggle("silent",!!loud);shout.dataset.kind=has.has("curtain")?"curtain":"ignite";
    if(loud){shout.children[0].textContent=loud[0];shout.children[1].textContent=loud[1]}
    count.textContent=(n+1)+" / "+total;
    nextButton.textContent=has.has("ignite")&&!lines.reading?"出撃 ▶":at===lines.length-1?"閉じる":"次へ ▶";
    type();
  }
  function next(){
    if(performance.now()-opened<350)return;
    const text=lines[at].text;
    if(typed<text.length){clearTimeout(timer);typed=text.length;words.textContent=text;return}
    sample("click",.1);
    if(++at<lines.length)show();else close();
  }
  function close(){
    clearTimeout(timer);theatre.close();soften(1);
    // Skipped scenes count as seen: they stay readable from the map.
    if(!lines.reading){for(const l of lines)mark(l.id);save()}
    if(box.open)box.close();
    if(!theatre.calm&&!lines.reading){veil.hidden=true;veil.offsetWidth;veil.hidden=false}
    if(run&&mode==="playing")run.player.hurt=Math.max(run.player.hurt,1.5)
    const then=done;done=null;then?.();
  }
  function play(ids,then,reading=false){
    lines=[];lines.reading=reading;if(ids.includes("final"))onigiri.loadTrack();
    for(const id of ids){
      const [name,picture,text,note=""]=id==="recap"?recap():scene(id);
      text.forEach(([speaker,words,stage=""],n)=>lines.push({speaker,text:words,has:new Set(stage.split(" ").filter(Boolean)),title:name,picture,note,n,total:text.length,id}));
    }
    if(!lines.length)return then?.();
    done=then;at=0;opened=performance.now();
    keys.clear();pointer=null;title.textContent="";
    if(!box.open)box.showModal();
    theatre.open(view.querySelector("canvas"));
    theatre.warm(new Set(lines.flatMap(l=>["story-"+l.picture,...[...l.has].filter(d=>/^p\d+$/.test(d)).map(d=>"story-"+d.slice(1)),"face-momo",...(l.has.has("page")?["story-notes"]:[])])));
    show();nextButton.focus({preventScroll:true});
  }
  nextButton.onclick=next;skipButton.onclick=()=>{if(performance.now()-opened>=350)close()};
  talk.onclick=view.onclick=next;
  box.addEventListener("cancel",e=>e.preventDefault());
  window.addEventListener("keydown",e=>{
    if(!box.open)return;
    e.stopImmediatePropagation();
    if(e.code==="Tab")return;
    if((e.code==="Enter"||e.code==="Space")&&document.activeElement===skipButton)return;
    e.preventDefault();
    if(e.repeat)return;
    if(["Space","Enter","ArrowRight","KeyD"].includes(e.code))next();
    else if(e.code==="Escape"&&performance.now()-opened>=350)close();
  },true);

  // Scenes wait for the battlefield, so none of them covers a menu.
  function queue(ids){
    if(!run?.op||run.op.practice||!ids.length)return;
    if(waiting?.run!==run)waiting={run,ids:[]};
    waiting.ids.push(...ids);
  }
  function hold(){
    if(box.open)return true;
    if(!waiting||waiting.run!==run||mode!=="playing"||dispatch.active||run.op.depth?.kind>=0)return false;
    const {ids}=waiting;waiting=null;play(ids);
    return true;
  }
  function enterStage(o,leg){
    if(box.open){done=null;close()}
    waiting=null;
    if(o.practice)return;
    const id="s"+(o.i+1);
    if(!book.seen.length&&(o.i||leg))queue(["recap"]);
    if(!leg)queue(fresh([id]));
  }
  function vaultOpened(o,area){
    if(o.practice)return;
    if(!(book.vaults>>area&1)){
      book.vaults|=1<<area;save();
      queue(["d"+pages()]);
      if(ready())queue(fresh(["gate"]));
      return;
    }
    // A vault opened on an earlier expedition gives the next page not yet read on this one.
    for(let n=1;n<=pages();n++)if(!told("d"+n))return queue(["d"+n]);
  }
  function blackSun(o){if(!o.practice)queue(fresh(["black"]))}

  function keepBuild(state){try{localStorage.setItem(buildKey,JSON.stringify(state))}catch{}}
  function savedBuild(){
    try{const s=JSON.parse(localStorage.getItem(buildKey));if(validMarch(s))return s}catch{}
    return null;
  }
  // Stage 16 is won. Its build is what the hero brings to the seventeenth furnace.
  function mainCleared(){
    const state=marchSnapshot(15,2);
    Object.assign(state.hero,{hp:state.hero.maxHp,xp:0});
    keepBuild(state);
    play(fresh(ready()?["gate"]:["after"]));
  }
  // Where the last attempt at the seventeenth stage got to. It has its own drawer, apart from the travelling save.
  function camp(state){try{if(state)localStorage.setItem(campKey,JSON.stringify(state));else localStorage.removeItem(campKey)}catch{}}
  function savedCamp(){
    try{const c=JSON.parse(localStorage.getItem(campKey));if([1,2,3].includes(c?.at)&&validMarch(c.state))return c}catch{}
    return null;
  }
  const spots=["足の下の田んぼ","集団農場の米倉","第十七炉の釜場","おにぎり"];
  // from: "" goes on from the last camp, "road" starts over, "boss" skips the road, "supply" starts over with a lent build.
  function startFinal(from="road"){
    const old=from===""&&savedCamp(),lent=()=>drill.build(15,resolveStarter(),2);
    const state=old?old.state:from!=="supply"&&savedBuild()||lent(),at=old?old.at:from==="boss"?3:0;
    if(opDialog.open)opDialog.close();
    begin(state,at);
  }
  function begin(state,at){
    onigiri.launch(state,false,at);
    waiting=null;
    queue([...(book.seen.length?[]:["recap"]),...(seen("gate")?[]:["gate"]),...fresh(["road",...(at>2?["final"]:[])])]);
  }
  const ignite=()=>queue(fresh(["final"]));
  function finalResult(win){
    const p=run.player,o=run.op,first=win&&!book.won,fight=!!run.finalBattle,last=o.camp;
    if(win){book.won=true;save();camp(null)}
    modal("result","★6　第17面",win?"ごちそうさまでした":fight?"炊き直し":"おなかが鳴った",
      (win?"The onigiri 撃破":fight?"おにぎりの残りHP "+Math.max(1,Math.ceil(100*onigiri.left()))+"%":paddy.place(o))+"　"+clock(Math.floor(run.t))+
      "\n"+starterLabels[p.weapon]+"　Lv."+p.level+(win?"":"\n遠征の記録は減りません。何度でも挑めます。"));
    if(!win){
      ui.actions.append(button(fight?"おにぎりから再挑戦":last.at?"この区間からもう一度":"もう一度挑む","primary",()=>begin(last.state,last.at)));
      if(last.at)ui.actions.append(button("田んぼからやり直す","tool",()=>startFinal("road")));
    }
    ui.actions.append(button("作戦地図","tool",()=>{intro();marchMenu()}),button("タイトルへ","tool",intro));
    sample(win?"win":"fail",.2);focusFirst(ui.actions.firstElementChild);
    if(first||win&&!told("end"))play(["end"]);
  }

  // Everything met so far, to read again.
  function shelf(){
    const list=document.createElement("dialog");list.id="saga-shelf";list.setAttribute("aria-label","物語の記録");
    const header=document.createElement("header"),body=document.createElement("section");
    header.append("★ 物語の記録",button("閉じる","tool",()=>list.close()));
    const add=(parent,id,label,open)=>{
      const b=button(open?label+"　"+scene(id)[0].replace(/^日誌　/,""):label+"　？？？","tool",()=>play([id],null,true));
      b.disabled=!open;parent.append(b);
    };
    const group=name=>{const h=document.createElement("h3"),d=document.createElement("div");h.textContent=name;body.append(h,d);return d};
    const top=group("地上の通信");
    for(let i=1;i<=16;i++)add(top,"s"+i,"第"+i+"面",seen("s"+i));
    const low=group("地下の日誌　"+pages()+" / 16");
    diary.forEach((_,i)=>add(low,"d"+(i+1),"日誌",i<pages()));
    const last=group("結末");
    add(last,"after","遠征のあと",seen("after"));add(last,"black","黒陽計画",seen("black"));
    add(last,"gate","第十七炉",seen("gate"));add(last,"road","第17面",seen("road"));add(last,"final","第17面",seen("final"));add(last,"end","終章",book.won);
    list.append(header,body);list.addEventListener("close",()=>list.remove());
    document.body.append(list);list.showModal();
  }
  // The seventeenth card appears once both halves of the country are cleared.
  function mapCard(list){
    const n=pages(),open=ready();
    if(!open&&clearedOps<16&&n<16)return;
    const head=document.createElement("h3");head.textContent=open?"第十七炉":"？？？";head.dataset.rank="終章";
    const spot=savedCamp(),card=button("","op-card wide final",()=>startFinal(spot?"":"road")),body=document.createElement("span");
    card.disabled=!open;card.dataset.state=open?book.won?"踏破":"出現":"未踏";body.className="op-body";
    const line=(className,text)=>{const s=document.createElement("span");s.className=className;s.textContent=text;return s};
    const onigiriName=el=>{const b=document.createElement("b");b.className="oni-name";b.textContent="The onigiri";el.append(b);return el};
    if(open)body.append(line("op-name","最終兵器"),onigiriName(line("op-boss","ボス ")),
      line("op-shots",(spot?"続きから　"+spots[spot.at]:"道中3区間と決戦　"+(savedBuild()?"第16面を制覇した時の装備で挑戦":"支給装備で挑戦"))+"。失敗しても遠征の記録は減りません"));
    else body.append(line("op-name","？？？"),line("op-gimmick","地上の踏破 "+clearedOps+" / 16　地下の日誌 "+n+" / 16"),
      line("op-shots","日誌は、地下の宝物庫を開けると手に入ります"));
    card.append(line("op-number","17"),open?onigiri.portrait(56):marchArt.badge(15),body,line("op-status",card.dataset.state));
    list.append(head,card);
    // It rises the first time, and again whenever a later expedition reaches the end.
    if(open&&(!seen("card")||told("gate")&&!told("card"))){
      mark("card");save();card.classList.add("emerge");
      setTimeout(()=>{
        if(!card.isConnected)return;
        head.scrollIntoView({block:"center",behavior:theatre.calm?"auto":"smooth"});theatre.hit("lid");
        setTimeout(()=>theatre.hit("stamp"),1250);
      },350);
    }
    if(!open)return;
    if(spot)list.append(button("田んぼから始める","tool wide",()=>startFinal("road")));
    if(seen("final")&&spot?.at!==3)list.append(button("おにぎりとの決戦から始める","tool wide",()=>startFinal("boss")));
    if(savedBuild())list.append(button("支給装備で挑む　初期武器「"+starterLabels[resolveStarter()]+"」","tool wide",()=>startFinal("supply")));
  }
  // Every scene by id, for the debug window. play([id],then,true) shows one without touching the record.
  const catalogue=()=>[...Object.keys(scenes).filter(id=>/^s\d/.test(id)).map(id=>["地上",id]),...diary.map((_,i)=>["日誌","d"+(i+1)]),
    ...["after","black","gate","road","final","end"].map(id=>["結末",id])].map(([group,id])=>({group,id,title:scene(id)[0]}));
  return {unlock,catalogue,newJourney,get active(){return box.open},get hush(){return hush},get won(){if(!book)load();return !!book.won},ready,pages,hold,play,queue,enterStage,vaultOpened,blackSun,mainCleared,startFinal,ignite,camp,finalResult,shelf,mapCard,load};
})();
