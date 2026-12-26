"use strict";
// The player's name, the achievements and the titles they give. Partners and rivals online see the name and the title worn.
// What older saves already prove is awarded on the title screen, so nobody has to repeat anything.
const medals=(()=>{
  const key="ussr-profile-1",longest=10,make=(tag,cls="",text="")=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
  const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}},whole=v=>Number.isFinite(+v)?Math.max(0,Math.floor(+v)):0;
  // n holds what no other save remembers.
  let me={name:"",title:"",got:{},n:{}};
  const yard=()=>read("soviet-siege-1"),sum=o=>Object.values(o||{}).reduce((a,v)=>a+whole(v),0);
  const jobs=()=>Object.values(read("soviet-assignments-1").seen||{}).reduce((a,v)=>a+[1,2,4].filter(k=>v&k).length,0);
  const nights=()=>Math.max(0,...Object.values(yard().best||{}).map(whole)),marathon=()=>Math.max(...["moriyabaiwa-endless-v1","soviet-easy-0","soviet-hard-0"].map(k=>whole(read(k).elapsed)));
  const ops=()=>clearedOps,did=k=>()=>whole(me.n[k]);
  // [id, title, what to do, progress, goal, unit, hidden until]
  const groups=[
    ["赤星遠征",[
      ["op1","広場の新兵","第1面を踏破する",ops,1],
      ["op6","ウラルの古参兵","第6面まで踏破する",ops,6,"面"],
      ["op9","毒竜殺し","第9面まで踏破する",ops,9,"面"],
      ["op12","竜封じの英雄","第12面まで踏破する",ops,12,"面"],
      ["op16","冬宮の解放者","全16面を踏破する",ops,16,"面"],
      ["lives","不死身の同志","残機を2つ残して第16面を踏破する",did("lives"),1],
      ["forge","兵器廠の親方","1回の遠征で、8種類の主武器をすべて鍛造する",did("forge"),8,"種"],
      ["dodge","紙一重の達人","1回の遠征で、ジャスト回避を100回決める",did("dodge"),100,"回"],
      ["oni","十七炉の火消し","第17面のボスを倒す",()=>Number(saga.won),1,"",()=>saga.ready()]]],
    ["地下作戦",[
      ["vault1","地下の第一発見者","地下の宝物庫を1か所開ける",()=>saga.pages(),1],
      ["vault16","日誌の読破者","地下の宝物庫を16か所すべて開ける",()=>saga.pages(),16,"か所"],
      ["job16","特務工作員","地下の任務を16種類成功させる",jobs,16,"種"],
      ["job48","地下の生き字引","地下の任務を48種類すべて成功させる",jobs,48,"種"],
      ["eight","八つ首の調停者","布施神を倒す",did("eight"),1],
      ["sun","黒陽を沈めた者","地下の奥の奥にいるボスを倒す",did("sun"),1,"",()=>me.n.eight>0]]],
    ["時間制モード",[
      ["t15","最終決戦の生還者","15分モードをクリアする",did("t15"),1],
      ["seal","封印を破りし者","ハードの15分モードをクリアする",did("seal"),1],
      ["endless","終わらない夜勤","エンドレスで10分生き延びる",()=>Math.floor(marathon()/60),10,"分"],
      ["rush","ボスの天敵","BOSS RUSHを制覇する",did("rush"),1,"",()=>protocolOpen],
      ["rushex","三つの門を越えし者","BOSS RUSH EXを制覇する",did("rushex"),1,"",()=>rushEx.open]]],
    ["工区対抗戦",[
      ["cpu1","見習い工区長","CPU戦の1対1で「新米」に勝つ",()=>whole(yard().wins?.easy),1],
      ["cpu2","熟練工区長","CPU戦の1対1で「熟練」に勝つ",()=>whole(yard().wins?.normal),1],
      ["cpu3","鬼を泣かせた者","CPU戦の1対1で「鬼」に勝つ",()=>whole(yard().wins?.hard),1],
      ["pair","名コンビの片割れ","CPU戦の2対2で勝つ",()=>sum(yard().pairs),1],
      ["n10","十夜の番人","ソロ防衛で10夜を越える",nights,10,"夜"],
      ["n20","眠らない番人","ソロ防衛で20夜を越える",nights,20,"夜"],
      ["full","鉄壁の工区長","本部の体力が満タンのまま対戦に勝つ",did("full"),1],
      ["horde","大進軍の指揮官","1回の対戦で、敵を100体攻め込ませる",did("horde"),100,"体"]]],
    ["二人プレイ・オンライン",[
      ["coop","背中を預けた戦友","オンライン協力でクリアする",did("coop"),1],
      ["rescue","戦場の衛生兵","オンライン協力で、倒れた仲間を5回助ける",did("rescue"),5,"回"],
      ["net1","好敵手","工区対抗戦のオンライン対戦で1勝する",did("net"),1],
      ["net10","工区の覇者","工区対抗戦のオンライン対戦で10勝する",did("net"),10,"勝"]]]
  ];
  const all=groups.flatMap(g=>g[1]),byId=new Map(all.map(a=>[a[0],a])),titleOf=id=>byId.get(id)?.[1]||"";

  // Names travel to other people's screens: no control or direction marks, no stacks of accents, ten letters at most.
  const tidy=s=>[...String(s??"").slice(0,200).normalize("NFC").replace(/[\p{C}\p{Zl}\p{Zp}]/gu,"").replace(/(\p{M})\p{M}+/gu,"$1").replace(/\s+/g," ").trim()].slice(0,longest).join("").trim();
  const clean=t=>t&&typeof t==="object"?{name:tidy(typeof t.name==="string"?t.name:""),title:typeof t.title==="string"&&byId.has(t.title)?t.title:"",avatar:siegeAvatar.valid(t.avatar)}:{name:"",title:"",avatar:0};
  // The commander is only asked for when somebody else is to see it: that answer needs the whole game to be loaded.
  const plain=()=>({name:me.name,title:me.got[me.title]?me.title:""}),tag=()=>({...plain(),avatar:siegeAvatar.mine});
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(me));return true}catch{return false}};
  {
    const v=read(key);me.name=tidy(typeof v.name==="string"?v.name:"");
    for(const id of byId.keys())if(v.got?.[id])me.got[id]=1;
    for(const k of ["lives","forge","dodge","eight","sun","t15","seal","rush","rushex","full","horde","coop","rescue","net"])me.n[k]=whole(v.n?.[k]);
    if(me.got[v.title])me.title=v.title;
  }

  // ---- Awards ------------------------------------------------------------
  const news=[];let slip=null,timer=0;
  function tell(){
    if(timer||!news.length)return;
    const list=news.splice(0);
    if(!slip){slip=make("div","medal-slip");slip.setAttribute("role","status");slip.setAttribute("popover","manual");document.body.append(slip)}
    slip.replaceChildren(make("i","star"),make("div"));
    slip.lastChild.append(make("small","",list.length>1?"実績を"+list.length+"個達成":"実績達成"),make("b","",list.length>2?"称号「"+titleOf(list[0])+"」ほか":"称号「"+list.map(titleOf).join("」「")+"」"),make("small","","プレイヤー証で着けられます"));
    // A popover lies above every open panel, the yard duel included.
    slip.hidden=false;try{slip.hidePopover?.();slip.showPopover?.()}catch{}
    playTone(880,.3);
    timer=setTimeout(()=>{timer=0;slip.hidden=true;try{slip.hidePopover?.()}catch{}tell()},5200);
  }
  function review(){
    // The travelling save keeps its own proof of what happened underground and at the forge.
    const s=readMarch();if(s)proof(s.bag);
    let any=false;
    for(const [id,,,now,goal] of all)if(!me.got[id]&&now()>=goal){me.got[id]=1;news.push(id);any=true}
    save();if(any)tell();show();
  }
  const best=(k,v)=>{me.n[k]=Math.max(whole(me.n[k]),whole(v))};
  function add(k,n=1){me.n[k]=whole(me.n[k])+n;review()}
  function proof(bag){best("forge",bag.forged?.length);best("dodge",bag.log?.perfect);if(bag.eightWon)best("eight",1);if(bag.blackSun)best("sun",1)}
  // A stage of the expedition has ended, won or lost. Practice does not count.
  function stage(o,win){if(o.practice)return;proof(o.bag);if(win&&o.i===15&&o.lives>=2)best("lives",1)}
  function timed(win){
    if(!win||run.lab)return;
    if(run.limit===900&&!run.rush)best("t15",1);if(run.sealVictory)best("seal",1);if(run.rush)best(run.rushEx?"rushex":"rush",1);
    if(run.partner){add("coop");coop.conn?.open&&coop.conn.send({medal:"coop"})}else review();
  }
  // Only these two reach a guest from the host's battlefield.
  const relay=id=>{if(id==="coop"||id==="rescue")add(id)};
  function duel({win,net,s}){
    best("horde",s.tally.sent);if(win&&s.hp>=s.max)best("full",1);
    // A rival who leaves at once is not a victory.
    if(win&&net&&s.t>=180)me.n.net=whole(me.n.net)+1;
    review();
  }

  // ---- The pass: name, title, list ---------------------------------------
  const won=()=>all.filter(a=>me.got[a[0]]).length;
  // What the others see. cls: extra look.
  function badge(t,fallback="",cls=""){const n=make("span","id-tag "+cls);if(t?.title)n.append(make("small","",titleOf(t.title)));n.append(make("b","",t?.name||fallback));return n}
  function plate(){const n=make("div","id-plate"),b=make("button","tool","変更");b.type="button";b.onclick=()=>open(b);n.append(make("div"),b);fill(n);return n}
  function fill(n){n.firstChild.replaceChildren(make("small","","相手に見える名前と称号"),badge(plain(),"名前なし"))}
  let box=null,body=null,card=null;
  function show(){
    document.querySelectorAll(".id-plate").forEach(fill);
    if(card){card.querySelector("span").replaceChildren(badge(plain(),"名前を決める"));card.querySelector("em").textContent=won()+" / "+all.length}
    if(box?.open)list();
  }
  function wear(id){me.title=id;save();show();playTone(620,.09)}
  function list(){
    const at=box.contains(document.activeElement)?document.activeElement.dataset?.id:null;
    box.querySelector(".pass-look").replaceChildren(badge(plain(),"名前なし"));box.querySelector("output").textContent=won()+" / "+all.length;
    body.replaceChildren();const now=plain().title,choice=(id,parts)=>{const b=make("button","medal");b.type="button";b.dataset.id=id;b.append(...parts);return b};
    const none=choice("",[make("b","","称号を着けない")]);none.dataset.got="true";none.setAttribute("aria-pressed",String(!now));none.onclick=()=>wear("");body.append(none);
    for(const [group,rows] of groups){
      body.append(make("h3","",group));const grid=make("div","medal-grid");
      for(const [id,title,how,value,goal,unit="",when] of rows){
        const got=!!me.got[id],dark=!got&&when&&!when(),n=Math.min(goal,value()),b=choice(id,[make("b","",dark?"？？？":title),make("small","",dark?"先へ進むと、条件がわかります":how)]);
        b.dataset.got=String(got);
        if(got){b.setAttribute("aria-pressed",String(id===now));b.append(make("em","",id===now?"着用中":"着ける"));b.onclick=()=>wear(id)}
        else{b.disabled=true;if(!dark&&goal>1){const p=make("progress");p.max=goal;p.value=n;p.setAttribute("aria-hidden","true");b.append(make("em","",n+" / "+goal+unit),p)}else b.append(make("em","","未達成"))}
        grid.append(b);
      }
      body.append(grid);
    }
    if(at!=null)body.querySelector('[data-id="'+at+'"]')?.focus({preventScroll:true});
  }
  function open(from=null){
    if(!box){
      box=make("dialog");box.id="pass";box.setAttribute("aria-label","プレイヤー証");
      const head=make("header"),shut=make("button","tool","閉じる"),top=make("div","pass-top"),field=make("label"),name=make("input"),look=make("div","pass-look");
      shut.type="button";shut.onclick=()=>box.close();head.append(make("strong","","★ プレイヤー証"),shut);
      name.id="player-name";name.maxLength=longest*2;name.autocomplete="off";name.spellcheck=false;name.enterKeyHint="done";name.placeholder="10文字まで";
      // Half-typed Japanese stays as it is until the field is left.
      name.oninput=()=>{me.name=tidy(name.value);save();show()};name.onchange=()=>{name.value=me.name};
      name.onkeydown=e=>{if(e.key==="Escape")return;e.stopPropagation();if(e.key==="Enter"&&!e.isComposing){e.preventDefault();name.blur()}};name.onkeyup=e=>e.stopPropagation();
      field.append(make("span","","プレイヤーネーム"),name);
      const view=make("div");view.append(make("span","","相手からの見え方"),look);top.append(field,view);
      const title=make("h2","","実績と称号");title.append(make("output"));body=make("section");
      box.append(head,top,title,make("p","","実績を達成すると、称号がもらえます。押すと着けられ、オンライン協力と工区対抗戦で相手に見えます。"),body);
      box.addEventListener("close",()=>{name.value=me.name;box.from?.isConnected&&box.from.focus()});
      document.body.append(box);
    }
    box.from=from;box.querySelector("input").value=me.name;box.showModal();list();box.scrollTop=0;
  }
  card=document.getElementById("pass-open");card.onclick=()=>open(card);
  document.getElementById("roomSetup").before(plate());
  return {tag,clean,titleOf,badge,plate,open,review,stage,timed,duel,relay,add,get groups(){return groups},get state(){return me}};
})();
