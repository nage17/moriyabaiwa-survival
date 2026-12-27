"use strict";
const rushList=[3,4,8,21,5,6,9,7,10,11,13,15,16,19,12,18,14,17];
const exList=[7,11,13,16,15,19,12,18,22];
// The running rush: BOSS RUSH EX brings its own list.
const rushOrder=()=>run?.rushEx?rushEx.list:rushList;
function extraId(index,weapon){
  return Object.keys(starterLabels).filter(id=>id!=="random"&&id!==weapon)[index-extraStart];
}
function stageBudget(t){
  const total=timedSpawnTotals.get(run.limit);
  if(!total)return;
  const count=run.ex?50000:Math.round(total*balance().density*(run.partner?1.08:1))+6;
  // Integrate exponential arrivals; never iterate over missed frames.
  if(run.ex){
    const early=timedSpawnTotals.get(900)*tiers.hard.density*Math.expm1(1.85*clamp(t,0,120)/900)/Math.expm1(1.85);
    const late=Math.expm1(2.7*clamp((t-120)/1080,0,1))/Math.expm1(2.7);
    return 6+Math.floor(early+(count-6-early)*late+1e-8);
  }
  const k=1.85;
  return 6+Math.floor((count-6)*Math.expm1(k*clamp(t/run.limit,0,1))/Math.expm1(k)+1e-8);
}
function queueStage(dt){
  const due=stageBudget(stageClock());
  const prior=run.scheduled??stageBudget(Math.max(0,stageClock()-dt));
  run.waiting=(run.waiting||0)+Math.max(0,due-prior);
  run.scheduled=due;
}
function rushSkill(index){
  const p=run.player,skill=p.skills[index],hp=p.hp;
  for(const kind of ["attack","support"]){
    while(skill[kind]<5)applySkill(p,{index,kind});
  }
  skill.evolved=true;
  p.hp=run.round<9&&!run.rushEx?p.maxHp:hp;
  updateSkillBar();
}
function rushSpawn(){
  const id=rushOrder()[run.round];
  run.cue=null;
  run.exam=null;
  run.player.hurt=1;
  run.player.x=run.player.y=0;
  // From here on the EX bosses fight without the walls of the yard, as they do in EX MODE.
  if(run.rushEx&&id===23)run.finalBattle=true;
  if(run.rushEx&&id!==17){rushEx.summon(id);bossCue(run.enemies.at(-1),"enter")}
  else if(id===17){
    run.finalBattle=true;
    beginFinale();
  }else{
    spawnEnemy(id,230);
    if(enemyTypes[id].boss&&id!==14)bossCue(run.enemies.at(-1),"enter");
  }
  announce(run.rushEx?rushEx.title(run.round)+"　"+rushEx.boss(id):"BOSS RUSH　"+(run.round+1)+" / "+rushList.length+"　"+enemyTypes[id].name,2);
}
function rushReward(){
  if(run.enemies.length||run.wyrms||run.fall||run.guard||run.morph||run.exam||run.den)return;
  const p=run.player;
  if(run.round<9&&!run.rushEx)p.hp=p.maxHp;
  if(run.round===rushOrder().length-1)return finish(true);
  for(const k of ["threats","waves","bullets","effects","spells","tools","embers","decals","gems"])run[k]=[];
  run.dive=null;
  if(p.resonance)p.resonance.fx=[];
  if(run.rushEx)return rushEx.won();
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
    desc.textContent=pair.attack+" ＋ "+pair.support+"　"+pair.effect+resonanceHint(index,p,true);
    label.append(desc);b.append(skillIcon(index,"evolution"),label);
    ui.choices.append(b);
  }
  focusFirst(ui.choices.firstElementChild);
}
const sealKey="soviet-seal-v1";
let protocolOpen=false,protocolPlaying=false,protocolMusic=false;
try{protocolOpen=localStorage.getItem(sealKey)==="1"}catch{}
const protocolNames=["EX MODE","BOSS RUSH"];
const protocolInfo=["真・最終古代兵器","連戦プロトコル"];
const protocolWarnings=["警告：生存確率 0.01%未満。後悔しても知りません","警告：連続戦闘プロトコル起動。装備を構築せよ","警告：EXボスと地下の主が待機中。門を越えるまで、HPは全回復しない"];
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
  protocols.classList.toggle("released",protocolOpen||rushEx.open);
  document.getElementById("overlay").classList.toggle("charged",protocolOpen);
  warnProtocol(-1);
  warningLine.hidden=false;
  if(!protocolOpen)warningLine.textContent="ハード15分をクリアすると、新しいモードを解放";
  protocols.replaceChildren();
  protocolNames.forEach((name,i)=>{
    const b=button(protocolOpen?name:"???","protocol",()=>startGame(false,resolveStarter(),null,i?-1:1200));
    const sub=document.createElement("small");
    sub.textContent=protocolOpen?(i?"全"+rushList.length+"戦・進化装備":"20分・全武器解禁"):"未解放";
    b.append(sub);b.disabled=!protocolOpen;
    b.title=protocolOpen?protocolInfo[i]:"ハード15分をクリアして解放";
    b.onmouseenter=b.onfocus=()=>{if(protocolOpen)warnProtocol(i)};
    b.onmouseleave=b.onblur=()=>{if(protocolOpen)warnProtocol(-1)};
    protocols.append(b);
  });
  const b=button(protocolOpen||rushEx.open?rushEx.name:"???","protocol ex",()=>startGame(false,resolveStarter(),null,rushEx.limit)),sub=document.createElement("small");
  if(rushEx.open)sub.textContent="全"+rushEx.list.length+"戦・EXボスと地下ボス・全武器解禁";
  else for(const text of ["開放条件",...rushEx.steps().map(([text,done])=>(done?"✓ ":"□ ")+text)]){const part=document.createElement("span");part.textContent=text+"　";sub.append(part)}
  b.append(sub);b.disabled=!rushEx.open;
  b.onmouseenter=b.onfocus=()=>{if(rushEx.open)warnProtocol(2)};
  b.onmouseleave=b.onblur=()=>{if(rushEx.open)warnProtocol(-1)};
  protocols.append(b);
}
function sealLettering(node){
  const font={N:"9ddbb99",E:"f88e88f",W:"9999ff9",M:"9ff9999",O:"6999996",D:"e99999e",S:"788611e",U:"9999996",L:"888888f",C:"7888887",K:"99aca99"};
  const label=node.textContent;
  const canvas=document.createElement("canvas");
  canvas.width=label.length*5-1;canvas.height=8;
  const p=canvas.getContext("2d");
  for(const [i,ch] of [...label].entries()){
    [...(font[ch]||"")].forEach((row,y)=>{
      for(let x=0;x<4;x++)if(parseInt(row,16)&(8>>x)){
        p.fillStyle="#b64411";p.fillRect(i*5+x,y+1,1,1);
        p.fillStyle=y<3?"#fff9ce":y<5?"#ffd865":"#ffa632";
        p.fillRect(i*5+x,y,1,1);
      }
    });
  }
  node.style.backgroundImage="url("+canvas.toDataURL()+")";
}
// ex: the seal of BOSS RUSH EX, which has a single card.
function playProtocol(real=false,ex=false){
  if(protocolPlaying)return;
  protocolPlaying=true;
  if(real){
    if(!ex){
      protocolOpen=true;
      try{localStorage.setItem(sealKey,"1")}catch{}
    }
    protocolMusic=true;
  }
  const root=document.createElement("div");
  root.id="breach";
  root.setAttribute("role","dialog");
  root.setAttribute("aria-modal","true");
  root.innerHTML='<canvas></canvas><section><b>WARNING: UNKNOWN DATA DETECTED</b><pre></pre><div class="drops"></div><strong>NEW MODES UNLOCKED</strong><small></small></section>';
  if(ex){root.classList.add("ex");root.querySelector("strong").textContent="NEW MODE UNLOCKED"}
  document.body.append(root);
  sealLettering(root.querySelector("strong"));
  const old=document.activeElement,overlay=document.getElementById("overlay");
  overlay.inert=true;
  const c=root.querySelector("canvas"),g=c.getContext("2d"),log=root.querySelector("pre");
  const drops=root.querySelector(".drops");
  const cards=(ex?[rushEx.name]:protocolNames).map((name,i)=>{
    const b=button(name,"protocol",ev=>{
      if(!ready||!real||coop.peer)return;
      ev.stopPropagation();close();startGame(false,resolveStarter(),null,ex?rushEx.limit:i?-1:1200);
    });
    b.innerHTML=name+"<br>－"+(ex?"四つの門":protocolInfo[i])+"－<small>"+(ex?"EXボスと地下の主、全"+rushEx.list.length+"戦":i?"休む暇なき歴代ボス連戦":"不可能レベルの極限戦闘")+"</small>";
    b.disabled=true;drops.append(b);return b;
  });
  const begin=performance.now();
  let ready=false,phase=0;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let impacts=0;
  function box(x,y,w,h,color){
    g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function line(x,y,u,v,color,size=1){
    const steps=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
    for(let j=0;j<=steps;j++)box(x+(u-x)*j/steps-(size>>1),y+(v-y)*j/steps-(size>>1),size,size,color);
  }
  function bolt(x,y,u,v,n){
    for(const [color,size] of [["#531790",5],["#ac52ff",3],["#fffaff",1]]){
      let a=x,b=y;
      for(let j=1;j<=13;j++){
        const f=j/13,k=Math.sin(j*74+n*19)*Math.sin(f*Math.PI)*9;
        const px=x+(u-x)*f+k,py=y+(v-y)*f+Math.sin(j*45+n)*k;
        line(a,b,px,py,color,size);
        if(j%4===0)line(px,py,px+2*k,py+9,color);
        a=px;b=py;
      }
    }
  }
  function burst(x,y,age,r){
    if(age<0||age>.76)return;
    const f=age/.76,rad=r*(1-(1-f)**3);
    g.globalAlpha=1-f;
    for(let i=0;i<240;i++){
      const a=i*2.4,dx=Math.cos(a),dy=Math.sin(a);
      if(i<64){
        const l=rad*(.5+.5*Math.sin(i*71));
        line(x+dx*l*.67,y+dy*l*.67+30*f*f,x+dx*l,y+dy*l+30*f*f,["#ffc85c","#faf5ff","#e57dff","#914aff"][i%4],i%3+1);
      }
      box(x+dx*rad*.7,y+dy*rad*.7,2,2,"#e3b6ff");
    }
    g.globalAlpha=1;
  }
  function scene(t){
    const scale=Math.max(2,Math.round(Math.min(innerWidth,innerHeight)/210));
    const w=Math.ceil(innerWidth/scale),h=Math.ceil(innerHeight/scale),x=w>>1,y=h>>1;
    if(c.width!==w||c.height!==h){c.width=w;c.height=h}
    g.clearRect(0,0,w,h);
    const age=t-2.5,span=Math.hypot(x,y),step=Math.floor(t*11);
    if(age<0){
      for(let i=0;i<16;i++)box(Math.sin(step*13+i)*x+x,(step*29+i*67)%h,w*.4,1+i%3,"#bb59ff55");
      const reach=Math.max(0,(t-1.2)/1.3)*span;
      for(let i=0;i<9&&reach>0;i++){
        const a=i*2.4;
        bolt(x,y,x+Math.cos(a)*reach,y+Math.sin(a)*reach,i);
      }
    }else{
      box(0,0,w,h,"#100822");
      for(let i=0;i<42;i++){
        const a=i*2.4,r=(i*17+age*55)%span;
        line(x+Math.cos(a)*r,y+Math.sin(a)*r,x+Math.cos(a)*r*1.36,y+Math.sin(a)*r*1.36,i%2?"#411477":"#2b1157",i%3+1);
      }
      for(let i=0;i<110;i++){
        const u=i*157%w,v=(i*83+h*2-age*(15+i%23))%h;
        box(u,v,1,2,i%3?"#9260f9":"#f2c6ff");
        if(i%11===0){box(u-2,v,5,1,"#ffdb88");box(u,v-2,1,5,"#ffffff")}
      }
      for(let i=0;i<4;i++)bolt(x,y,i%2?w:0,i<2?0:h,i+(reduced?0:step));
    }
    // Two steel chains recoil link by link after the seal breaks.
    if(age<.68){
      for(const side of [-1,1])for(let i=-Math.ceil(x/9)-1;i<=Math.ceil(x/9)+1;i++){
        const dir=i<0?-1:1,fly=Math.max(0,age)*dir;
        const u=x+i*9+fly*w*.95,v=y+side*i*5+fly*side*90+fly*fly*85;
        const edge=i%2===0;
        box(u-6,v-4,13,9,"#160d2e");box(u-5,v-3,11,7,"#8555b5");
        box(u-5,v-3,10,2,t>2.23?"#fff6be":"#e7cafa");
        box(u-3,v-1,7,3,"#201135");
        if(edge)box(u-6,v,13,2,"#c899ff");
      }
      if(age<0){
        const cy=y-Math.min(58,Math.floor(y*.6));
        box(x-10,cy-15,20,18,"#ffbf46");box(x-7,cy-18,14,4,"#fff39d");
        box(x-6,cy-12,12,12,"#281039");box(x-16,cy-5,32,21,"#240b35");
        box(x-14,cy-4,28,18,"#c55525");box(x-14,cy-4,28,14,"#ffb939");
        box(x-14,cy-4,28,2,"#fff9bf");box(x-3,cy,6,5,"#25112e");box(x-1,cy+4,2,5,"#25112e");
        if(t>1.9)bolt(x-2,cy-17,x+1,cy+16,3);
      }
    }
    if(age>=0){
      if(!reduced&&age<.16){g.globalAlpha=.8-age*5;box(0,0,w,h,"#edd4ff");g.globalAlpha=1}
      burst(x,y,age,span);
      for(let i=0;i<cards.length;i++){
        const hit=age-.31-i*.38;
        if(hit>=0&&impacts===i){impacts++;sample("shock",.24);playTone(i?138:98,.16,"triangle")}
        const vertical=innerWidth<=520;
        burst(vertical||ex?x:x+(i?1:-1)*Math.min(x*.48,180/scale),y+(vertical?(i?9:-32):-12),hit,Math.min(125,span*.78));
      }
      burst(x,y+22,t-3.82,94);
    }
  }
  function tick(now){
    const t=(now-begin)/1000;
    if(t<1)return requestAnimationFrame(tick);
    if(!phase){phase=1;root.classList.add("live");playTone(65,.22,"sawtooth")}
    scene(t);
    if(t>=1.2){
      const progress=Math.min(1,(t-1.2)/1.3);
      if(!reduced&&t<2.5)overlay.style.transform="translate("+Math.sin(t*143)*5+"px,"+Math.cos(t*108)*4+"px)";
      else overlay.style.transform="";
      const s="DECRYPTING SEALED PROTOCOL...\nLIMITER: COMPLETELY DESTROYED";
      log.textContent=s.slice(0,Math.ceil(progress*1.12*s.length));

    }
    if(t>=2.5){
      if(phase===1){phase=2;root.classList.add("broken");sample("boom",.32);playTone(115,.45,"triangle")}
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
    root.remove();overlay.inert=false;protocolPlaying=false;protocolMusic=false;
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
