"use strict";
const rushList=[3,4,8,21,5,6,9,7,10,11,13,15,16,19,12,18,14,17];
const exList=[7,11,13,16,15,19,14,18,12];
function extraId(index,weapon){
  return Object.keys(starterLabels).filter(id=>id!=="random"&&id!==weapon)[index-extraStart];
}
function stageBudget(t){
  const total=timedSpawnTotals.get(run.limit);
  if(!total)return;
  const count=run.ex?50000:Math.round(total*balance().density*(run.partner?1.08:1))+6;
  // Integrate exponential arrivals; never iterate over missed frames.
  const k=run.ex?3:1.85;
  return 6+Math.floor((count-6)*Math.expm1(k*clamp(t/run.limit,0,1))/Math.expm1(k)+1e-8);
}
function queueStage(dt){
  const due=stageBudget(run.t);
  const prior=run.scheduled??stageBudget(Math.max(0,run.t-dt));
  run.waiting=(run.waiting||0)+Math.max(0,due-prior);
  run.scheduled=due;
}
function rushSkill(index){
  const p=run.player,skill=p.skills[index],hp=p.hp;
  for(const kind of ["attack","support"]){
    while(skill[kind]<5)applySkill(p,{index,kind});
  }
  skill.evolved=true;
  p.hp=run.round<9?p.maxHp:hp;
  updateSkillBar();
}
function rushSpawn(){
  const id=rushList[run.round];
  run.cue=null;
  run.exam=null;
  run.player.hurt=1;
  run.player.x=run.player.y=0;
  if(id===17){
    run.finalBattle=true;
    beginFinale();
  }else{
    spawnEnemy(id,230);
    if(enemyTypes[id].boss&&id!==14)bossCue(run.enemies.at(-1),"enter");
  }
  announce("BOSS RUSH　"+(run.round+1)+" / "+rushList.length+"　"+enemyTypes[id].name,2);
}
function rushReward(){
  if(run.enemies.length||run.wyrms||run.fall)return;
  const p=run.player;
  if(run.round<9)p.hp=p.maxHp;
  if(run.round===rushList.length-1)return finish(true);
  for(const k of ["threats","waves","bullets","effects","spells","tools","embers","decals","gems"])run[k]=[];
  run.dive=null;
  p.level++;
  const pool=p.skills.flatMap((s,i)=>s.evolved?[]:[i]);
  run.offer=[];
  modal("upgrade","BOSS RUSH  /  "+(run.round+1)+" CLEAR","進化スキルを選択",
    (run.round<9?"HP全回復":"撃破回復なし")+"　次戦　"+enemyTypes[rushList[run.round+1]].name);
  for(let i=0;i<3&&pool.length;i++){
    const index=pool.splice(Math.floor(Math.random()*pool.length),1)[0],pair=skillPair(index,p);
    run.offer.push({index});
    const b=button("","choice has-icon",()=>chooseUpgrade(i));
    const label=document.createElement("span"),desc=document.createElement("small");
    label.textContent=(i+1)+"　"+pair.evolution;
    desc.textContent=pair.attack+" ＋ "+pair.support+"　"+pair.effect;
    label.append(desc);b.append(skillIcon(index,"evolution"),label);
    ui.choices.append(b);
  }
  ui.choices.firstElementChild.focus();
}
const sealKey="soviet-seal-v1";
let protocolOpen=false,protocolPlaying=false,protocolMusic=false;
try{protocolOpen=localStorage.getItem(sealKey)==="1"}catch{}
const protocolNames=["EX MODE","BOSS RUSH"];
const protocolInfo=["真・最終古代兵器","連戦プロトコル"];
const protocolWarnings=["警告：生存確率 0.01%未満。後悔しても知りません","警告：連続戦闘プロトコル起動。装備を構築せよ"];
const protocols=document.getElementById("protocols"),warningLine=document.getElementById("warning-line");
let typing;
function warnProtocol(i){
  clearInterval(typing);warningLine.textContent="";
  if(i<0)return;
  const msg=protocolWarnings[i];
  typing=setInterval(()=>{
    warningLine.textContent=msg.slice(0,warningLine.textContent.length+1);
    if(warningLine.textContent===msg)clearInterval(typing);
  },28);
}
function refreshProtocol(){
  protocols.classList.toggle("released",protocolOpen);
  document.getElementById("overlay").classList.toggle("charged",protocolOpen);
  warnProtocol(-1);
  warningLine.hidden=false;
  if(!protocolOpen)warningLine.textContent="ハード15分で最終古代兵器を撃破すると解放";
  protocols.replaceChildren();
  protocolNames.forEach((name,i)=>{
    const b=button(name,"protocol",()=>startGame(false,resolveStarter(),null,i?-1:1200));
    const sub=document.createElement("small");
    sub.textContent=protocolOpen?(i?"全18戦・進化装備":"20分・全武器解禁"):"[ LOCKED - ??? ]";
    b.append(sub);b.disabled=!protocolOpen;
    b.title=protocolOpen?protocolInfo[i]:"ハード15分をクリアして解放";
    b.onmouseenter=b.onfocus=()=>{if(protocolOpen)warnProtocol(i)};
    b.onmouseleave=b.onblur=()=>{if(protocolOpen)warnProtocol(-1)};
    protocols.append(b);
  });
}
function playProtocol(real=false){
  if(protocolPlaying)return;
  protocolPlaying=true;
  if(real){
    protocolOpen=true;
    try{localStorage.setItem(sealKey,"1")}catch{}
    protocolMusic=true;
  }
  const root=document.createElement("div");
  root.id="breach";
  root.setAttribute("role","dialog");
  root.setAttribute("aria-modal","true");
  root.innerHTML='<canvas></canvas><section><b>WARNING: UNKNOWN DATA DETECTED</b><pre></pre><div class="drops"></div><strong>NEW MODES UNLOCKED</strong><small></small></section>';
  document.body.append(root);
  const old=document.activeElement,overlay=document.getElementById("overlay");
  overlay.inert=true;
  const c=root.querySelector("canvas"),g=c.getContext("2d"),log=root.querySelector("pre");
  const drops=root.querySelector(".drops");
  const cards=protocolNames.map((name,i)=>{
    const b=button(name,"protocol",ev=>{
      if(!ready||!real||coop.peer)return;
      ev.stopPropagation();close();startGame(false,resolveStarter(),null,i?-1:1200);
    });
    b.innerHTML=name+"<br>－"+protocolInfo[i]+"－<small>"+(i?"休む暇なき歴代ボス連戦":"不可能レベルの極限戦闘")+"</small>";
    b.disabled=true;drops.append(b);return b;
  });
  const begin=performance.now();
  let ready=false,phase=0;
  function bolt(x,y,u,v,n){
    g.beginPath();g.moveTo(x,y);
    for(let j=1;j<=18;j++){
      const f=j/18,k=Math.sin(j*74+n*19)*Math.sin(f*Math.PI)*21;
      g.lineTo(x+(u-x)*f+k,y+(v-y)*f+Math.sin(j*45+n)*k);
    }
    g.strokeStyle="#851aff";g.lineWidth=5;g.stroke();
    g.strokeStyle="#f4ddff";g.lineWidth=1.4;g.stroke();
  }
  function tick(now){
    const t=(now-begin)/1000;
    if(t<1)return requestAnimationFrame(tick);
    if(!phase){phase=1;protocolMusic=false;music.pause();root.classList.add("live");playTone(65,.22,"sawtooth")}
    const w=innerWidth,h=innerHeight;
    if(c.width!==w||c.height!==h){c.width=w;c.height=h}
    g.clearRect(0,0,w,h);
    for(let i=0;i<24;i++){
      g.fillStyle="rgba(190,85,255,"+(t<2.5?.28:.08)+")";
      g.fillRect(Math.random()*w-w*.2,Math.random()*h,w*.45,Math.random()*5);
    }
    if(t>=1.2){
      const progress=Math.min(1,(t-1.2)/1.3);
      if(t<2.5)overlay.style.transform="translate("+Math.sin(t*143)*5+"px,"+Math.cos(t*108)*4+"px)";
      else overlay.style.transform="";
      const s="DECRYPTING SEALED PROTOCOL...\nLIMITER: COMPLETELY DESTROYED";
      log.textContent=s.slice(0,Math.ceil(progress*1.12*s.length));
      for(let j=0;j<13;j++){
        const a=j*2.4,r=progress*Math.hypot(w,h)*.65;
        bolt(w/2,h/2,w/2+Math.cos(a)*r,h/2+Math.sin(a)*r,j);
      }
    }
    if(t>=2.5){
      if(phase===1){phase=2;root.classList.add("broken");sample("boom",.32);playTone(115,.45,"triangle")}
      g.fillStyle="rgba(210,145,255,"+Math.max(0,1-(t-2.5)*5)+")";g.fillRect(0,0,w,h);
      for(let i=0;i<3;i++)bolt(Math.random()*w,0,w/2,h/2,Math.floor(t*12)+i);
    }
    if(t>=3.82&&phase===2){phase=3;root.classList.add("stamped");playTone(730,.32)}
    if(t<4.5)return requestAnimationFrame(tick);
    ready=true;
    root.querySelector("section>small").textContent=(real?"":"TEST  /  ")+"クリック・決定キーで閉じる";
    cards.forEach(b=>b.disabled=false);
  }
  function close(){
    if(!ready)return;
    window.removeEventListener("keydown",guard,true);
    root.remove();overlay.inert=false;protocolPlaying=false;
    refreshProtocol();syncMusic();
    if(mode==="result")ui.actions.firstElementChild?.focus();
    else if(mode==="intro")ui.start.focus({preventScroll:true});
    else old?.focus();
  }
  function guard(ev){
    ev.stopImmediatePropagation();ev.preventDefault();
    if(!ev.repeat&&["Enter","Space","Escape"].includes(ev.code))close();
  }
  window.addEventListener("keydown",guard,true);
  root.onclick=close;
  requestAnimationFrame(tick);
}
window.addEventListener("keydown",e=>{
  if(e.code==="KeyU"&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&["intro","result"].includes(mode))playProtocol();
});
