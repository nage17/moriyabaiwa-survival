"use strict";
// 工区対抗戦: the four commanders. Who is unlocked, who is chosen, and their pictures on the field and beside a name.
// A sheet holds red and blue clothes (rows), front, side and back, each standing, left foot, right foot (columns), and two portraits below.
const siegeAvatar=(()=>{
  const key="soviet-avatar-1",W=64,H=84,FOOT=78,PW=80,PH=88,make=(tag,cls="",text="")=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n};
  const people=[
    {name:"マルハダカ",how:"はじめから使える",ready:()=>true,src:"avatar-maru.png?v=3"},
    {name:"笹見もも",how:"ステージモードを第16面までクリア",ready:()=>clearedOps>=operations.length,src:"avatar-momo.png?v=2"},
    {name:"レーニン",how:"時間制のハード15分をクリア",ready:()=>protocolOpen||!!medals.state.got.seal,src:"avatar-lenin.png?v=2"},
    // This picture is sealed like the photograph it follows, and opens only after entry.
    {name:"技術顧問",how:"ステージモードを完全クリア",ready:()=>saga.won,src:""}
  ];
  let me={pick:0,all:false};
  try{const v=JSON.parse(localStorage.getItem(key));if(v)me={pick:valid(v.pick),all:v.all===true}}catch{}
  function valid(n){return Number.isInteger(n)&&n>=0&&n<4?n:0}
  function save(){try{localStorage.setItem(key,JSON.stringify(me));return true}catch{return false}}
  // The proofs live in files that load later; until then only the first commander is certain.
  const open=n=>{if(me.all)return true;try{return !!people[valid(n)].ready()}catch{return false}};

  // ---- Pictures ----------------------------------------------------------
  const waiting=[];
  function load(p){
    if(p.image||!p.src)return;
    p.image=new Image();p.image.onload=()=>{p.done=true;for(const draw of waiting.splice(0))draw()};p.image.src=p.src;
  }
  const sheet=who=>{const p=people[valid(who)];load(p);return p.done?p:null};
  async function unlock(secrets){
    const p=people[3];if(p.src)return;
    try{const image=await openSealed(sealedAvatarFace,secrets);if(image){p.src=URL.createObjectURL(new Blob([image],{type:"image/png"}));load(p)}}catch{}
  }
  const views={front:0,right:1,left:1,back:2},stride=[0,1,0,2];
  // x and foot: the middle of the feet. step: plots walked, 0 when standing. Returns false while there is no picture yet.
  function walk(g,who,{x,foot,face="front",step=0,hurt=false,team=0}){
    const p=sheet(who)||sheet(0);if(!p)return false;
    const pose=step?stride[Math.floor(step*2.4)%4]:0,col=(views[face]??0)*3+pose;let art=p.image;
    if(hurt)art=p.hit||=flashSprite(p.image,"#fff0dcb8");
    g.save();g.translate(Math.round(x),Math.round(foot)-(pose?1:0));if(face==="left")g.scale(-1,1);
    // Whole pixels stay sharp; a view from afar is smoothed so that it does not flicker.
    g.imageSmoothingEnabled=Math.abs(g.getTransform().a)<.75;
    g.drawImage(art,col*W,(team?1:0)*H,W,H,-W/2,-FOOT,W,H);g.restore();return true;
  }
  // A new canvas with head and shoulders. It is filled when the picture arrives.
  function portrait(who,team=0,dark=false){
    const c=make("canvas","av-face");c.width=PW;c.height=PH;c.setAttribute("aria-hidden","true");
    const draw=()=>{
      const p=sheet(who);if(!p){waiting.push(draw);return}
      const g=c.getContext("2d");g.clearRect(0,0,PW,PH);g.drawImage(p.image,(team?1:0)*PW,2*H,PW,PH,0,0,PW,PH);
      if(dark){g.globalCompositeOperation="source-atop";g.fillStyle="#3b3443";g.fillRect(0,0,PW,PH)}
    };
    draw();return c;
  }

  // ---- Choosing ----------------------------------------------------------
  function fill(box){
    const at=box.contains(document.activeElement)?+document.activeElement.dataset.who:-1,now=api.mine;
    box.replaceChildren(...people.map((p,n)=>{
      const b=make("button","av-card"),free=open(n),on=n===now;b.type="button";b.dataset.who=n;b.disabled=!free;b.setAttribute("aria-pressed",String(on));
      b.append(portrait(n,0,!free),make("b","",p.name),make("small","",on?"使用中":free?"選ぶ":p.how+"で開放"));
      b.onclick=()=>choose(n);return b;
    }));
    if(at>=0)box.children[at].focus({preventScroll:true});
  }
  const show=()=>document.querySelectorAll(".av-pick").forEach(fill);
  function choose(n){if(!open(n))return;me.pick=n;save();show();playTone(620,.09);siegeNet.retag()}
  function picker(){const box=make("div","av-pick");box.setAttribute("role","group");box.setAttribute("aria-label","司令官アバター");fill(box);return box}
  // The practice menu can open all four.
  function openAll(on){me.all=!!on;const kept=save();show();return kept}

  const api={people,valid,open,unlock,walk,portrait,picker,openAll,refresh:show,get all(){return me.all},get mine(){return open(me.pick)?me.pick:0}};
  return api;
})();
