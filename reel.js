"use strict";
// Screening room (0517): replays story scenes and boss cinematics. Nothing here reaches a save.
const reel=(()=>{
  const pick={side:"story",tile:0};
  let spot=0;
  const el=(tag,text,cls)=>{const a=document.createElement(tag);if(text!=null)a.textContent=text;if(cls)a.className=cls;return a};
  const read=ids=>{sample("click",.1);saga.play(ids,null,true)};
  const plain=name=>name.replace(/（HP.*$/,"");

  // Each boss on a tile, with the moments it can perform.
  function cast(tile){
    if(tile>=17)return [[drill.wardens[tile-17],15]];
    if(tile===16)return [[drill.oni,15]];
    return drill.foes(tile).map(foe=>[foe,tile]);
  }
  function moments(foe,stage){
    if(foe.crypt!=null)return [["enter","登場"],...foe.crypt===2?[["summon","破壊神の召喚"]]:[],["clear","撃破"]];
    return [["enter","登場"],...drill.phases(stage,foe).map(([phase,name])=>[phase,plain(name)]),["clear","撃破"]];
  }
  function film(foe,stage,kind){
    spot=ui.lab.querySelector(".lab-body").scrollTop;
    const at=foe.crypt!=null?drill.nearest(foe,stage):stage;
    document.body.classList.add("reel");
    drill.start({stage:at,foe:foe.id,phase:["enter","clear","summon"].includes(kind)?"":kind,demo:kind,style:0,weapon:"crystal",variant:0,
      god:true,scene:kind==="enter",chain:kind==="summon",tune:{levels:skillPairs.map((_,i)=>[i?0:1,0]),forged:false}});
  }
  function back(){
    if(!run?.op?.drill?.demo)return;
    document.body.classList.remove("reel");
    intro();secretLab();labTab("reel");
    ui.lab.querySelector(".lab-body").scrollTop=spot;
  }
  const exit=button("■ 一覧に戻る","tool",back);
  exit.id="reel-exit";document.querySelector("main").append(exit);

  // The map card rises here without touching the record that hides it afterwards.
  function emergence(){
    const box=document.createElement("dialog");box.id="reel-card";box.setAttribute("aria-label","第17面の出現");
    const card=el("div",null,"op-card wide final emerge"),body=el("span",null,"op-body");
    card.dataset.state="出現";
    body.append(el("span","最終兵器","op-name"),el("span","ボス The onigiri","op-boss"));
    card.append(el("span","17","op-number"),onigiri.portrait(56),body,el("span","出現","op-status"));
    const close=button("閉じる","tool",()=>box.close());
    box.append(card,close);
    box.addEventListener("close",()=>box.remove());
    document.body.append(box);box.showModal();
    setTimeout(()=>{if(box.isConnected)theatre.hit("lid")},350);
    setTimeout(()=>{if(box.isConnected)theatre.hit("stamp")},1600);
  }
  function story(host){
    const groups=new Map();
    for(const scene of saga.catalogue())groups.set(scene.group,[...groups.get(scene.group)||[],scene]);
    for(const [name,list] of groups){
      const head=el("div",null,"reel-head"),grid=el("div",null,"reel-grid");
      head.append(el("h3",{地上:"地上の通信",日誌:"地下の日誌"}[name]||name),button("▶ 続けて再生","tool",()=>read(list.map(s=>s.id))));
      list.forEach((s,i)=>{
        const b=button("","tool",()=>read([s.id]));
        if(name==="地上")b.append(el("b",i+1));
        b.append(el("span",s.title));grid.append(b);
      });
      host.append(head,grid);
    }
    const grid=el("div",null,"reel-grid");
    grid.append(button("第17面の出現","tool",emergence),
      button("おにぎりの起動から登場まで","tool",()=>{sample("click",.1);saga.play(["final"],()=>film(drill.oni,15,"enter"),true)}),
      button("EXモードの封印解除","tool",()=>document.getElementById("seal-test").click()));
    host.append(el("h3","節目の演出"),grid);
  }
  let tiles;
  function bosses(host){
    tiles??=[...[...operations.keys()].map(i=>[{id:"boss"},i,i+1]),[drill.oni,15,17],...drill.wardens.map(w=>[w,15,"地下"])].map(([foe,stage,label],i)=>{
      const b=button("","",()=>{pick.tile=i;show()});
      b.title=i<16?enemyTypes[operations[i][1]].name:foe.name;b.setAttribute("aria-label",b.title);
      b.append(el("b",label),drillPortrait(foe,stage));return b;
    });
    tiles.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===pick.tile)));
    const grid=el("div",null,"reel-tiles");grid.append(...tiles);host.append(grid);
    for(const [foe,stage] of cast(pick.tile)){
      const row=el("div",null,"reel-grid");
      row.append(...moments(foe,stage).map(([kind,name])=>button("▶ "+name,"tool",()=>film(foe,stage,kind))));
      host.append(el("h3",foe.name),row);
    }
  }
  function show(){
    const host=ui["reel-list"];
    drillChoice(ui["reel-sides"],[["story","物語"],["boss","ボスの演出"]],pick.side,side=>{pick.side=side;show()});
    host.replaceChildren();
    (pick.side==="story"?story:bosses)(host);
  }
  return {show,back};
})();
