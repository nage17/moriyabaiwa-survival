"use strict";
// The expedition's story: short radio scenes above ground, sixteen diary pages below.
// Scenes play once, never in practice, and can be read again from the map.
const saga=(()=>{
  const key="soviet-story-1",buildKey="soviet-final-build-1";
  const cast={
    a:["通信手アーニャ","face-anya.png"],
    v:["技術顧問（映像なし）","face-voice.png"],
    d:["研究者",""]
  };
  // id: [title, picture, lines]. Lines without a speaker are narration.
  const scenes={
    s1:["灯の消えた広場",1,[
      ["","冬の夜。赤の広場の灯が、ひとつ残らず消えた。"],
      ["a","聞こえますか、同志。こちら通信手アーニャ。動ける人は、もうあなただけです。"],
      ["v","私は技術顧問だ。映像は切れているが、声は届くだろう。星鉄を集めたまえ。灯を取り戻せる。"],
      ["v","ところで、腹は減っていないかね。戦う者は、まず食べることだ。"]]],
    s2:["荷札",2,[
      ["a","倒した敵に、荷札が付いています。「試料　二号」……試料？"],
      ["v","古い倉庫の札だろう。気にしなくていい。"],
      ["a","青い矢印の先に、地下への入口もあります。誰かの日誌が落ちているそうです。見つけたら、読ませてください。"]]],
    s3:["先月の設計図",1,[
      ["a","記念塔の下から、巨像の設計図が出てきました。日付は……先月です。"],
      ["a","昔の怪物じゃありません。誰かが、いま作っています。"],
      ["v","設計図では、腹はふくれないよ。先へ進みたまえ。"]]],
    s4:["氷の下の声",2,[
      ["a","氷の下から声がします。地下の研究室と、つながっているみたい。"],
      ["v","地下は勧めないね。寒いし、何もない。"],
      ["a","顧問。どうして「何もない」と知っているんですか？"],
      ["v","……寒い所には、たいてい何もないものだ。"]]],
    s5:["空の食料庫",2,[
      ["a","弾薬庫の隣は食料庫です。でも、棚が全部からっぽで。"],
      ["a","床に、米俵を引きずった跡だけ残っています。"],
      ["v","米は無事だよ。……いや、無事だといいね。"]]],
    s6:["十七番目の宛先",2,[
      ["a","星鉄の送り状を見つけました。宛先は「第十七炉」。"],
      ["a","変ですね。この国の炉は、十六までしかないのに。"],
      ["v","書き間違いだろう。急ごう、同志。"]]],
    s7:["六つの心音",3,[
      ["a","観測所の計器に、心音が六つ。海の底から聞こえます。"],
      ["","受信　「縺溘☆縺代※縺上□縺輔＞」"],
      ["v","雑音だ。消していい。"],
      ["a","……消しません。誰かが、しゃべっています。"]]],
    s8:["言い間違い",3,[
      ["a","「おにぎり」と呼ばれる怪物がいましたよね。ちっとも似ていないのに。"],
      ["v","あれは失敗作だ。完成品は、別にある。"],
      ["a","……顧問。いま、なんて？"],
      ["v","言い間違いだ。列車に気をつけたまえ。"]]],
    s9:["沼の底の看板",3,[
      ["a","巣の奥に、古い看板があります。「誰も腹を空かせない国へ」。"],
      ["a","いい言葉なのに。どうして、毒の沼の底にあるんでしょう。"],
      ["v","……いい言葉だったからだよ。"]]],
    s10:["責任者の名前",4,[
      ["a","暗号が解けました。全部の実験に、同じ責任者がいます。"],
      ["a","肩書きは……「技術顧問」。"],
      ["v","君たちは、よく食べているようだね。頭がよく回る。"],
      ["","通信は、向こうから切れた。"]]],
    s11:["答え",4,[
      ["d","やあ。顔を見せるのは初めてだね。"],
      ["a","どうして、怪物なんか作ったんですか！"],
      ["d","怪物ではない。答えだよ。玉座に座る者は、蓄えるばかりで配らないからね。"]]],
    s12:["三つの名札",4,[
      ["a","竜の首輪に、名札が三つ。……人の名前です。"],
      ["d","全員、覚えている。好きな食べ物もだ。"],
      ["d","それでも、まだ足りない。"]]],
    s13:["温かい供え物",5,[
      ["a","墓標のひとつに、炊きたてのご飯が供えてあります。まだ温かい。"],
      ["a","眠っているのは、小さな女の子。名字が……あの研究者と同じです。"],
      ["","雪の上に、足跡がひとつ。研究所のほうへ続いている。"]]],
    s14:["閉じた門",5,[
      ["d","門は閉めておいた。できれば、帰ってほしくてね。"],
      ["a","帰りません。灯は、あと三つです。"],
      ["d","そうか。もうすぐだ。もうすぐ、すべての空腹が終わる。"]]],
    s15:["献立表",5,[
      ["a","この壁、実験の記録じゃありません。……献立です。"],
      ["a","一番から十五番まで。私たちが倒した相手が、全部。"],
      ["d","仕込みは終わった。星鉄も、君が集めてくれた。あとは炊くだけだよ。"]]],
    s16:["最後から二番目の答え",6,[
      ["","受信　「縺溘☆縺代※縺上□縺輔＞」"],
      ["a","海で聞いた、六つの声です。声は助けを呼んでいるのに、体は何もかも壊そうとしています。"],
      ["d","十六番目。最後から二番目の答えだ。"],
      ["a","同志。あの人たちを、もう眠らせてあげてください。"]]],
    after:["足りない一冊",1,[
      ["","実験場は静かに冷えて、広場に朝が来た。"],
      ["a","でも、第十七炉が見つかっていません。あの研究者も。"],
      ["a","地下の日誌を集めてください。本当の行き先が、書いてあるはずです。"]]],
    black:["大家",6,[
      ["","地下の奥で、黒い太陽が消えた。"],
      ["a","魔術師も破壊神も、ここを借りていただけみたいです。"],
      ["a","じゃあ……この地下の大家さんは、誰なんでしょう。"]]],
    gate:["十六冊の地図",9,[
      ["a","日誌が十六冊、そろいました。破れた端をつなぐと……地図になります。"],
      ["a","第十七炉は、赤の広場の真下。ずっと、私たちの足の下にあったんです。"],
      ["a","行きましょう、同志。朝ごはんの前に。"]]],
    final:["第十七炉",7,[
      ["","広場の真下に、田んぼが広がっていた。冷たい金色の稲が、風もないのに揺れている。"],
      ["d","来たね。ここが第十七炉。いちばん大きな、釜だ。"],
      ["d","十七番目は違う。世界中が満腹になるまで止まらない。止め方は、私も知らない。"],
      ["a","やめてください！　そんなの、誰も頼んでいません！"],
      ["d","おにぎりには、具が要る。……妹はいつも、大きいほうを私にくれた。"],
      ["d","今度は、私の番だ。"],
      ["","研究者は白衣をたたみ、湯気の向こうへ歩いていった。釜の蓋が、静かに閉まる。"],
      ["","最終兵器「The onigiri」　起動。"]]],
    end:["大きいほうを、君に",8,[
      ["","大きなおにぎりは、湯気になってほどけた。"],
      ["","残ったのは、小さな握り飯がひとつ。包み紙に、震えた字で「大きいほうを、君に」。"],
      ["a","……半分こじゃ、足りませんね。みんなで分けましょう。"],
      ["","広場に、炊きたての湯気が上がる。受信機が鳴った。今度は、文字化けしていない。"],
      ["","「ありがとう」　六つの声が、そろっていた。"],
      ["a","同志。おかわり、ありますよ。"],
      ["","赤星遠征　おしまい"]]]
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
    if(cast.d[1])return;
    try{
      const image=await openSealed(sealedStoryFace,secrets);
      if(image)cast.d[1]=URL.createObjectURL(new Blob([image],{type:"image/webp"}));
    }catch{}
  }
  const digits=["一","二","三","四","五","六","七","八","九","十","十一","十二","十三","十四","十五","十六"];
  const scene=id=>id[0]==="d"&&diary[id.slice(1)-1]?["日誌　其の"+digits[id.slice(1)-1],9,diary[id.slice(1)-1].map(t=>["",t])]:scenes[id];

  let book;
  function save(){try{localStorage.setItem(key,JSON.stringify(book))}catch{}}
  function load(){
    try{book=JSON.parse(localStorage.getItem(key))}catch{}
    const fresh=!book||!Array.isArray(book.seen);
    if(fresh)book={seen:[],vaults:0,won:false};
    // Vaults opened before the story existed still count.
    let vaults=book.vaults|0;
    readMarch()?.bag.sites?.forEach((n,i)=>{if(n===3)vaults|=1<<i});
    if(fresh&&clearedOps===16)try{
      const old=JSON.parse(localStorage.getItem("soviet-assignments-1"))||{};
      for(let i=0;i<16;i++)if(old.seen?.[i]||old[i]?.length)vaults|=1<<i;
    }catch{}
    if(fresh||vaults!==book.vaults){book.vaults=vaults;save()}
  }
  // The title screen loads the record, once the save and the clear count are known.
  const pages=()=>{let n=0;for(let i=0;i<16;i++)n+=book.vaults>>i&1;return n};
  const ready=()=>clearedOps>=16&&pages()===16;
  const seen=id=>book.seen.includes(id);
  const fresh=ids=>ids.filter(id=>!seen(id));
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
  box.innerHTML=`<div class="saga-view"><img alt=""><strong id="saga-title"></strong></div>
  <div class="saga-talk"><img alt="" width="80" height="88"><div><b></b><p></p></div></div>
  <footer><button class="tool" type="button">スキップ</button><span></span><button class="primary" type="button">次へ ▶</button></footer>`;
  document.body.append(box);
  const view=box.querySelector(".saga-view img"),title=box.querySelector("#saga-title"),face=box.querySelector(".saga-talk img"),
    talk=box.querySelector(".saga-talk"),who=box.querySelector("b"),words=box.querySelector("p"),count=box.querySelector("span"),
    [skipButton,nextButton]=box.querySelectorAll("button");
  const calm=matchMedia("(prefers-reduced-motion: reduce)");
  let lines=[],at=0,typed=0,timer=0,opened=0,done=null,waiting=null;
  function type(){
    clearInterval(timer);
    const text=lines[at].text;
    if(calm.matches){typed=text.length;words.textContent=text;return}
    typed=0;words.textContent="";
    timer=setInterval(()=>{
      words.textContent=text.slice(0,++typed);
      if(typed>=text.length)clearInterval(timer);
    },30);
  }
  function show(){
    const {speaker,title:name,picture,n,total,id}=lines[at],person=cast[speaker];
    if(!n&&id!=="recap"&&!seen(id)&&!lines.reading){book.seen.push(id);save()}
    title.textContent=name;
    const src="story-"+picture+".png";if(view.getAttribute("src")!==src)view.src=src;
    talk.classList.toggle("alone",!person);who.hidden=!person;face.hidden=!person?.[1];
    if(person)who.textContent=person[0];
    if(person?.[1]){if(face.getAttribute("src")!==person[1])face.src=person[1]}
    count.textContent=(n+1)+" / "+total;
    nextButton.textContent=at===lines.length-1?"閉じる":"次へ ▶";
    type();
  }
  function next(){
    if(performance.now()-opened<350)return;
    const text=lines[at].text;
    if(typed<text.length){clearInterval(timer);typed=text.length;words.textContent=text;return}
    sample("click",.1);
    if(++at<lines.length)show();else close();
  }
  function close(){
    clearInterval(timer);
    // Skipped scenes count as seen: they stay readable from the map.
    if(!lines.reading){for(const l of lines)if(l.id!=="recap"&&!seen(l.id))book.seen.push(l.id);save()}
    if(box.open)box.close();
    if(run&&mode==="playing"){run.player.hurt=Math.max(run.player.hurt,1.5);lastTime=performance.now()}
    const then=done;done=null;then?.();
  }
  function play(ids,then,reading=false){
    lines=[];lines.reading=reading;
    for(const id of ids){
      const [name,picture,text]=id==="recap"?recap():scene(id);
      text.forEach(([speaker,words],n)=>lines.push({speaker,text:words,title:name,picture,n,total:text.length,id}));
    }
    if(!lines.length)return then?.();
    done=then;at=0;opened=performance.now();
    keys.clear();pointer=null;
    if(!box.open)box.showModal();
    show();nextButton.focus({preventScroll:true});
  }
  nextButton.onclick=next;skipButton.onclick=()=>{if(performance.now()-opened>=350)close()};
  talk.onclick=box.querySelector(".saga-view").onclick=next;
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
    if(o.practice||book.vaults>>area&1)return;
    book.vaults|=1<<area;save();
    queue(["d"+pages()]);
    if(ready())queue(fresh(["gate"]));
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
  function startFinal(supplied=false){
    const weapon=resolveStarter();
    const state=!supplied&&savedBuild()||drill.build(15,weapon,2);
    if(opDialog.open)opDialog.close();
    onigiri.launch(state,false);
    waiting=null;
    queue([...(book.seen.length?[]:["recap"]),...fresh(["gate","final"])]);
  }
  function finalResult(win){
    const p=run.player,first=win&&!book.won;
    if(win){book.won=true;save()}
    modal("result","★6　第17面",win?"ごちそうさまでした":"炊き直し",
      (win?"The onigiri 撃破":"残りHP "+Math.max(1,Math.ceil(100*onigiri.left()))+"%")+"　"+clock(Math.floor(run.t))+
      "\n"+starterLabels[p.weapon]+"　Lv."+p.level+(win?"":"\n遠征の記録は減りません。何度でも挑めます。"));
    if(!win)ui.actions.append(button("もう一度挑む","primary",()=>startFinal(!savedBuild())));
    ui.actions.append(button("作戦地図","tool",()=>{intro();marchMenu()}),button("タイトルへ","tool",intro));
    sample(win?"win":"fail",.2);focusFirst(ui.actions.firstElementChild);
    if(first||win&&!seen("end"))play(["end"]);
  }

  // Everything met so far, to read again.
  function shelf(){
    const list=document.createElement("dialog");list.id="saga-shelf";list.setAttribute("aria-label","物語の記録");
    const header=document.createElement("header"),body=document.createElement("section");
    header.append("★ 物語の記録",button("閉じる","tool",()=>list.close()));
    const reach=Math.max(clearedOps,readMarch()?.i+1||0);
    const add=(parent,id,label,open)=>{
      const b=button(open?label+"　"+scene(id)[0].replace(/^日誌　/,""):label+"　？？？","tool",()=>play([id],null,true));
      b.disabled=!open;parent.append(b);
    };
    const group=name=>{const h=document.createElement("h3"),d=document.createElement("div");h.textContent=name;body.append(h,d);return d};
    const top=group("地上の通信");
    for(let i=1;i<=16;i++)add(top,"s"+i,"第"+i+"面",i<=reach||seen("s"+i));
    const low=group("地下の日誌　"+pages()+" / 16");
    diary.forEach((_,i)=>add(low,"d"+(i+1),"日誌",i<pages()));
    const last=group("結末");
    add(last,"after","遠征のあと",clearedOps>=16);add(last,"black","黒陽計画",seen("black"));
    add(last,"gate","第十七炉",ready());add(last,"final","第17面",seen("final"));add(last,"end","終章",book.won);
    list.append(header,body);list.addEventListener("close",()=>list.remove());
    document.body.append(list);list.showModal();
  }
  // The seventeenth card appears once both halves of the country are cleared.
  function mapCard(list){
    const n=pages(),open=ready();
    if(!open&&clearedOps<16&&n<16)return;
    const head=document.createElement("h3");head.textContent=open?"第十七炉":"？？？";head.dataset.rank="終章";
    const card=button("","op-card wide final",()=>startFinal()),body=document.createElement("span");
    card.disabled=!open;card.dataset.state=open?book.won?"踏破":"出現":"未踏";body.className="op-body";
    const line=(className,text)=>{const s=document.createElement("span");s.className=className;s.textContent=text;return s};
    if(open)body.append(line("op-name","最終兵器"),line("op-boss","ボス The onigiri"),
      line("op-shots",savedBuild()?"第16面を制覇した時の装備で挑戦。失敗しても遠征の記録は減りません":"支給装備で挑戦。失敗しても遠征の記録は減りません"));
    else body.append(line("op-name","？？？"),line("op-gimmick","地上の踏破 "+clearedOps+" / 16　地下の日誌 "+n+" / 16"),
      line("op-shots","日誌は、地下の宝物庫を開けると手に入ります"));
    card.append(line("op-number","17"),open?onigiri.portrait(56):marchArt.badge(15),body,line("op-status",card.dataset.state));
    list.append(head,card);
    if(open&&savedBuild()){
      const spare=button("支給装備で挑む　初期武器「"+starterLabels[resolveStarter()]+"」","tool wide",()=>startFinal(true));
      list.append(spare);
    }
  }
  return {unlock,get active(){return box.open},get won(){return book.won},ready,pages,hold,play,queue,enterStage,vaultOpened,blackSun,mainCleared,startFinal,finalResult,shelf,mapCard,load};
})();
