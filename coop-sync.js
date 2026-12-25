"use strict";
const coop={secret:null,peer:null,hosting:false,watching:false};
function closestHero(obj){
  const q=run.partner,p=run.player;
  return q && q.hp>0 && (p.hp<=0 || squaredGap(obj,q)<squaredGap(obj,p))?q:p;
}
function areaHurt(damage,inside){
  let landed=false;
  for(const h of [run.player,run.partner]){
    if(h?.hp>0 && inside(h))landed=hurt(damage,undefined,h,true)||landed;
  }
  return landed;
}
// Player one is the host. Without a name of their own, players stay 1P and 2P.
function heroName(h){return h.tag?.name||(h===run?.partner?"2P":"1P")}
function leadHero(){return run.player.hp<=0 && run.partner ? run.partner:run.player}

// Each player owns their projectiles, timers, pets and effects. The world stays shared.
const personalKeys=["effects","embers","tools","decals","spells","bullets","dive","braziers"];
function asPartner(fn){
  const primary=run.player,kit=run.kit;
  run.player=run.partner;
  for(const key of personalKeys)[run[key],kit[key]]=[kit[key],run[key]];
  try{return fn(run.partner)}
  finally{
    for(const key of personalKeys)[run[key],kit[key]]=[kit[key],run[key]];
    run.player=primary;
  }
}
function initPartner(){
  coop.round=(coop.round||0)+1;
  run.partner=structuredClone(run.player);
  Object.assign(run.partner,{orders:validOrders(coop.orders),x:48,weapon:coop.weapon||"crystal",sword:coop.weapon==="sword"});
  run.player.tag=medals.tag();run.partner.tag=coop.tag||medals.clean();
  run.kit={bullets:[],spells:[]};
  asPartner(initWorkshop);
}
const rescueSeconds=5;
function checkRescue(dt){
  const a=run.player,b=run.partner;
  if(!b || (a.hp>0 && b.hp>0))return;
  const fallen=a.hp<=0?a:b,helper=a===fallen?b:a;
  if(helper.hp<=0)return;
  fallen.rescue=distance(fallen,helper)<=74?(fallen.rescue||0)+dt:0;
  if(fallen.rescue>=rescueSeconds-1e-7){
    Object.assign(fallen,{hp:Math.ceil(fallen.maxHp*.5),hurt:2,flash:0,poison:0,frost:0,bound:0,rescue:0});
    announce(heroName(fallen)+" 復活！");
    if(helper===a)medals.add("rescue");else if(coop.conn?.open)coop.conn.send({medal:"rescue"});
    playTone(840,.32);
  }
}
function drawPartner(){
  const a=run.player,b=run.partner;
  ctx.save();ctx.font="bold 12px monospace";ctx.textAlign="center";
  for(const h of [a,b]){
    const color=h===a?"#ffda68":"#62eeff",id=h.tag?.name||(h===a?"1P":"2P"),title=medals.titleOf(h.tag?.title);
    if(h.hp<=0){
      pixelRing(h.x,h.y,74,"#75ecd78c",3);
      plot(h.x,h.y,26,8,color);plot(h.x,h.y,8,26,color);
      const x=h.x,y=h.y-27;
      const text=id+" 救助 "+(Math.ceil((rescueSeconds-(h.rescue||0))*10)/10).toFixed(1)+"秒";
      plot(x,y,Math.max(118,Math.ceil(ctx.measureText(text).width)+14),23,"#101823ef");ctx.fillStyle=color;
      ctx.fillText(text,x,y+4);
      const progress=108*(h.rescue||0)/rescueSeconds;
      plot(x-54+progress/2,y+10,progress,3,color);
      continue;
    }
    drawPlayer(h);
    plot(h.x,h.y-44,Math.max(25,Math.ceil(ctx.measureText(id).width)+10),15,"#12151fea");
    ctx.fillStyle=color;ctx.fillText(id,h.x,h.y-40);
    if(title){
      ctx.font="11px monospace";plot(h.x,h.y-58,Math.ceil(ctx.measureText(title).width)+10,14,"#5b2028ea");
      ctx.fillStyle="#ffe5a9";ctx.fillText(title,h.x,h.y-54);ctx.font="bold 12px monospace";
    }
    plot(h.x,h.y-31,34,6,"#10191b");
    const w=32*h.hp/h.maxHp;plot(h.x-16+w/2,h.y-31,w,4,color);
  }
  ctx.restore();
}
function drawAllyDirection(camera){
  const ally=camera===run.player?run.partner:run.player;
  const dx=ally.x-camera.x,dy=ally.y-camera.y;
  const ratio=Math.max(Math.abs(dx)/Math.max(1,width/2-42),Math.abs(dy)/Math.max(1,height/2-76));
  if(ratio<=1 || Math.hypot(dx,dy)<=74)return;
  const color=ally.hp<=0?"#82ffb8":ally===run.partner?"#62eeff":"#ffda68";
  ctx.save();
  ctx.translate(width/2+dx/ratio,height/2+dy/ratio);
  ctx.rotate(Math.atan2(dy,dx));
  for(let i=0;i<6;i++)plot(32-i*2,0,3,3+i*3,color);
  ctx.rotate(-Math.atan2(dy,dx));
  plot(0,0,42,21,"#101823ef");
  ctx.textAlign="center";ctx.font="bold 12px monospace";ctx.fillStyle=color;
  ctx.fillText(ally.hp<=0?"救助":ally===run.partner?"2P":"1P",0,4);
  ctx.restore();
}
function sendTeamHud(now){
  if(!coop.conn?.open || now-coop.lastHud<170)return;
  coop.lastHud=now;
  const p=run.partner,a=run.player;
  const status=mode==="playing"?(ui.notice.hidden?"":ui.notice.textContent):
    mode==="pause"?"一時停止中":ui["modal-title"].textContent;
  const skills=p.skills.map(s=>""+s.attack+s.support+Number(!!s.evolved)).join("");
  const hud={
    incident:run.incident,evadeCD:p.evadeCD,bound:p.bound,paralyzed:p.paralyzed,frozen:p.frozen,hp:Math.ceil(p.hp),maxHp:p.maxHp,level:p.level,xp:Math.floor(p.xp),goal:p.goal,
    ally:Math.ceil(a.hp)+"/"+a.maxHp,allyName:heroName(a),weapon:p.weapon,kills:run.kills,
    venom:!!p.venom,poison:Math.ceil(Math.max(0,p.poison)),frost:Math.ceil(Math.max(0,p.frost)),buff:Math.ceil(Math.max(0,p.buff)),
    magnet:Math.max(0,Math.ceil(run.magnetUntil-run.t)),
    dogs:p.gear.dog.attack?patrol(p).map(d=>({hp:Math.ceil(d.hp),revive:Math.ceil(d.revive)})):[],
    evolved:p.gear.dog.evolved,shiba:resonating(p,5),clock:ui.clock.textContent,label:ui["clock-label"].textContent,
    boss:ui["boss-hud"].hidden?null:[ui["boss-name"].textContent,ui["boss-hp"].max,Math.ceil(ui["boss-hp"].value)],
    status,keepMusic:["playing","upgrade","retry","pause"].includes(mode),sealVictory:!!run.sealVictory,finale:!!run.finale,playing:mode==="playing",round:coop.round
  };
  const text=JSON.stringify(hud);
  if(text!==coop.lastText||skills!==coop.lastSkills){
    coop.conn.send({hud,skills:skills===coop.lastSkills?undefined:skills});
    coop.lastText=text;coop.lastSkills=skills;
  }
}
function showGuestHud({hud:p,skills}){
  if(!coop.watching||!p||!Array.isArray(p.dogs))return;
  showIncident(p.playing?p.incident:null);
  showEvade(p,p.playing);
  if(coop.finale!==p.finale || coop.musicPlaying!==(p.keepMusic??p.playing) || coop.musicRound!==p.round){
    if(coop.musicRound!==p.round && musicUrl)music.currentTime=0;
    coop.finale=p.finale;
    coop.musicRound=p.round;
    coop.musicPlaying=!!(p.keepMusic??p.playing);
    syncMusic();
  }
  ui.hud.hidden=false;
  ui.allyLife.hidden=false;
  hudValue(ui.allyLife,"textContent",(medals.clean({name:p.allyName}).name||"1P")+"  HP "+p.ally);
  renderStats(p,p.kills,p.magnet,p.dogs,p.evolved,p.shiba);
  hudValue(ui.clock,"textContent",p.clock);
  hudValue(ui["clock-label"],"textContent",p.label);
  ui["boss-hud"].hidden=!p.boss;
  if(p.boss){
    hudValue(ui["boss-name"],"textContent",p.boss[0]);
    hudValue(ui["boss-hp"],"max",p.boss[1]);
    hudValue(ui["boss-hp"],"value",p.boss[2]);
  }
  if(p.sealVictory&&!protocolOpen)playProtocol(true);
  ui.notice.hidden=!p.status;
  hudValue(ui.notice,"textContent",p.status);
  if(typeof skills==="string"&&skills.length===skillPairs.length*3 && /^[0-5]+$/.test(skills) && Object.hasOwn(starterLabels,p.weapon)){
    const list=skillPairs.map((_,i)=>({attack:+skills[i*3],support:+skills[i*3+1],evolved:skills[i*3+2]==="1"}));
    updateSkillBar({weapon:p.weapon,sword:p.weapon==="sword",skills:list});
  }
}
function closeCoop(reason=""){
  const guest=coop.watching,host=coop.hosting;
  const {peer}=coop;
  clearTimeout(coop.timeout);clearInterval(coop.timer);
  Object.assign(coop,{hosting:false,watching:false,peer:null,conn:null,tag:null,move:null,received:-Infinity});

  peer?.destroy();
  ui.overlay.inert=false;ui.sound.closest("header").inert=false;
  coop.snapshot=null;coop.previous=null;coop.busy=false;coop.seq=0;coop.latest=0;ui.guestView.hidden=true;
  ui.roomSetup.hidden=false;ui.roomKey.textContent="";ui.roomStatus.textContent=reason;
  ui.game.classList.remove("watching");
  coop.musicPlaying=false;coop.musicRound=null;
  coop.lastText=null;coop.lastSkills=null;
  if(host)resize();
  keys.clear();pointer=null;
  if(guest || host){ui.lobby.close();intro()}
  if(reason && !ui.lobby.open)ui.lobby.showModal();
}
async function openRoom(host){
  const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const code=host?Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>alphabet[n%32]).join(""):ui.roomCode.value.trim().toUpperCase();
  if(code.length!==8||![...code].every(c=>alphabet.includes(c))){
    ui.roomStatus.textContent="8桁の部屋コードを確認してください。";return;
  }
  if(!coop.secret||!window.Peer||!window.CompressionStream || !window.DecompressionStream){
    ui.roomStatus.textContent="このブラウザでは接続できません。最新版のChromeまたはEdgeをお試しください。";return;
  }
  ui.roomSetup.hidden=true;ui.roomStatus.textContent="接続しています…";
  const bytes=new Uint8Array([...coop.secret,...new TextEncoder().encode(code)]);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
  if(!ui.lobby.open)return;
  const room="soviet-v6-"+hash.slice(0,32),proof=hash.slice(32);
  const peer=coop.peer=new Peer(host?room:undefined,{secure:true});
  const live=()=>coop.peer===peer;
  const fail=(msg="接続が切れました。部屋を作り直してください。")=>{if(live())closeCoop(msg)};
  const timeout=()=>{clearTimeout(coop.timeout);coop.timeout=setTimeout(()=>fail("接続できません。コードやネットワークを確認してください。"),25000)};
  timeout();
  peer.on("error",err=>fail(err.type==="peer-unavailable"?"部屋が見つかりません。コードを確認してください。":"接続エラー。別の回線で再度お試しください。"));
  peer.on("close",()=>fail());
  const bind=conn=>{
    coop.conn=conn;
    conn.on("close",()=>fail());conn.on("error",()=>fail());
    conn.on("data",msg=>{
      if(!live()||!msg)return;
      if(!host && msg.frame){receiveWorld(msg,conn).catch(()=>fail("同期データを受信できませんでした。再接続してください。"));return}
      if(!host && msg.start && !coop.watching){joinWorld();return}
      if(!host && msg.medal){medals.relay(msg.medal);return}
      if(host&&coop.hosting&&Number.isInteger(msg.study)&&typeof msg.weapon==="string"&&run?.partner){study(run.partner,msg.weapon,msg.study);return}
      if(host && msg.ready && !coop.hosting){
        clearTimeout(coop.timeout);
        coop.hosting=true;coop.lastHud=-Infinity;
        coop.orders=validOrders(msg.orders);
        coop.weapon=Object.hasOwn(starterLabels,msg.weapon)&&msg.weapon!=="random"?msg.weapon:"crystal";
        resize();
        ui.lobby.close();
        const limit=[180,420,900].includes(+ui.roomMode.value)?+ui.roomMode.value:180;
        startGame(limit===0,resolveStarter(),null,limit);
        announce("協力開始　"+heroName(run.player)+" 黄 ／ "+heroName(run.partner)+" 水色",4);
      }else if(host && Number.isFinite(msg.x)&&Number.isFinite(msg.y)){
        const length=Math.max(1,Math.hypot(msg.x,msg.y));
        coop.move={x:msg.x/length,y:msg.y/length};coop.received=performance.now();
        if(msg.evade===true)requestEvade(run?.partner,coop.move);
      }else if(!host && msg.hud)showGuestHud(msg);
    });
  };
  peer.on("open",()=>{
    if(!live())return;
    if(host){
      clearTimeout(coop.timeout);
      ui.roomKey.textContent=code;ui.roomStatus.textContent="このコードを相手に伝えてください。参加すると開始します。";
    }else bind(peer.connect(room,{metadata:{proof,tag:medals.tag()},serialization:"binary"}));
  });
  peer.on("connection",conn=>{
    if(!host||coop.conn||conn.metadata?.proof!==proof||!live()){conn.close();return}
    coop.tag=medals.clean(conn.metadata.tag);bind(conn);timeout();
    conn.on("open",()=>{
      if(!live())return;
      ui.roomKey.textContent="";
      conn.send({start:true});
    });
  });
  function joinWorld(){
      clearTimeout(coop.timeout);coop.watching=true;
      ui.lobby.close();ui.overlay.inert=true;ui.guestView.hidden=false;ui.game.classList.add("watching");ui.overlay.hidden=true;ui.leaveRoom.focus();
      coop.conn.send({ready:true,weapon:resolveStarter(),orders});
      let last={},sent=0;
      coop.timer=setInterval(()=>{
        const m=movement(),now=performance.now();
        if(!coop.conn?.open || (m.x===last.x&&m.y===last.y&&now-sent<155))return;
        coop.conn.send(m);last=m;sent=now;
      },20);
  }
}
function setupCoop(){
  ui.online.onclick=()=>{ui.roomStatus.textContent="";ui.lobby.showModal()};
  ui.hostRoom.onclick=()=>openRoom(true).catch(()=>closeCoop("部屋を作成できませんでした。"));
  ui.joinRoom.onclick=()=>{
    // Unlock playback on mobile while the join tap is still active.
    if(musicUrl && musicEnabled){music.play().then(()=>{if(!shouldPlayMusic())music.pause()}).catch(()=>{})}
    openRoom(false).catch(()=>closeCoop("接続できませんでした。"));
  };
  ui.closeRoom.onclick=()=>{closeCoop();ui.lobby.close()};
  ui.lobby.oncancel=()=>closeCoop();
  ui.leaveRoom.onclick=()=>closeCoop();
  ui.guestScreen.onpointerdown=e=>{
    if(pointer)return;
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};
    ui.guestScreen.setPointerCapture(e.pointerId);
  };
  ui.guestScreen.onpointermove=e=>{if(pointer?.id===e.pointerId){pointer.x=e.clientX;pointer.y=e.clientY}};
  ui.guestScreen.onlostpointercapture=ui.guestScreen.onpointercancel=ui.guestScreen.onpointerup=e=>{if(pointer?.id===e.pointerId)pointer=null};
}

// One authoritative simulation. Send drawing state only, never the decrypted artwork.
const remoteIds=new WeakMap();
let nextRemoteId=1;
const omitFields=new Set(["label","lastHit","hits","struck","opened","district","offer"]);
function packWorld(){
  const seen=new Map();
  const world={...run,playing:mode==="playing"};
  for(const e of [run.player,run.partner,...run.enemies,...run.threats,...run.bullets,...run.kit.bullets]){
    if(!remoteIds.has(e))remoteIds.set(e,nextRemoteId++);
    e.netId=remoteIds.get(e);
  }
  return JSON.stringify(world,(key,v)=>{
    if(omitFields.has(key))return undefined;
    if(typeof v==="number")return Math.round(v*1000)/1000;
    if(v && typeof v==="object"){
      if(seen.has(v))return {$ref:seen.get(v)};
      seen.set(v,seen.size);
    }
    return v;
  });
}
async function sendWorld(now){
  const conn=coop.conn;
  if(!conn?.open||coop.busy||conn.dataChannel?.bufferedAmount>32000||now-(coop.sentAt||0)<32)return;
  if(mode!=="playing" && coop.sentMode===mode && now-coop.sentAt<600)return;
  coop.sentAt=now;coop.sentMode=mode;coop.busy=true;
  try{
    const stream=new Blob([packWorld()]).stream().pipeThrough(new CompressionStream("gzip"));
    const frame=await new Response(stream).arrayBuffer();
    if(conn===coop.conn && conn.open)conn.send({frame,seq:coop.seq=(coop.seq||0)+1});
  }finally{if(conn===coop.conn)coop.busy=false}
}
const remoteLabels=new Map();
async function receiveWorld(msg,conn){
  if(!coop.watching || !(msg.seq>(coop.latest||0)))return;
  const stream=new Blob([msg.frame]).stream().pipeThrough(new DecompressionStream("gzip"));
  const text=await new Response(stream).text();
  if(conn!==coop.conn||msg.seq<=(coop.latest||0))return;
  const refs=[];
  function restore(obj){
    if(!obj || typeof obj!=="object")return obj;
    if(Object.hasOwn(obj,"$ref"))return refs[obj.$ref];
    refs.push(obj);
    for(const key of Object.keys(obj))obj[key]=restore(obj[key]);
    return obj;
  }
  const state=restore(JSON.parse(text));
  for(const h of [state.player,state.partner])h.tag=medals.clean(h.tag);
  for(const n of state.numbers){
    const key=n.value+"-"+n.tier+"-"+n.kind;
    if(remoteLabels.size>256)remoteLabels.clear();
    if(!remoteLabels.has(key))remoteLabels.set(key,damageSprite(n.value,n.tier,n.kind));
    n.label=remoteLabels.get(key);
  }
  const previous=coop.snapshot?.positions;
  const positions=new Map(),moving=[];
  for(const e of [state.player,state.partner,...state.enemies,...state.threats,...state.bullets,...state.kit.bullets]){
    positions.set(e.netId,{x:e.x,y:e.y});
    const old=previous?.get(e.netId);
    if(old && distance(old,e)<100)moving.push({e,old,end:positions.get(e.netId)});
  }
  coop.latest=msg.seq;
  coop.snapshot={state,positions,moving,at:performance.now()};
}
function drawRemote(now){
  const snap=coop.snapshot;
  if(!snap)return;
  const {state,moving,at}=snap;
  const k=clamp((now-at)/32,0,1);
  for(const {e,old,end} of moving){
    e.x=old.x+(end.x-old.x)*k;e.y=old.y+(end.y-old.y)*k;
  }
  const saved=run;
  try{
    run=state;
    const camera=state.partner.hp>0?state.partner:state.player;
    drawWorld(now/1000,camera,width,height);
    drawFrameEdges(camera);
    drawAllyDirection(camera);
  }catch(error){
    console.error("Co-op render",error);
    coop.snapshot=null;
    ctx.setTransform(scale,0,0,scale,0,0);
  }finally{run=saved}
}
