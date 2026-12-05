"use strict";
const coop={secret:null,peer:null,hosting:false,watching:false};
function closestHero(obj){
  const q=run.partner,p=run.player;
  return q && q.hp>0 && (p.hp<=0 || distance(obj,q)<distance(obj,p))?q:p;
}
function areaHurt(damage,inside){
  let landed=false;
  for(const h of [run.player,run.partner]){
    if(h?.hp>0 && inside(h))landed=hurt(damage,undefined,h)||landed;
  }
  return landed;
}
function leadHero(){return run.player.hp<=0 && run.partner ? run.partner:run.player}

// Each player owns their projectiles, timers, pets and effects. The world stays shared.
const personalKeys=["effects","embers","tools","decals","spells","bullets","dive"];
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
  Object.assign(run.partner,{x:48,weapon:coop.weapon||"crystal",sword:coop.weapon==="sword"});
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
    announce((fallen===a?"1P":"2P")+" 復活！");
    playTone(840,.32);
  }
}
function drawPartner(){
  const a=run.player,b=run.partner;
  ctx.save();ctx.font="bold 12px monospace";ctx.textAlign="center";
  for(const h of [a,b]){
    const color=h===a?"#ffda68":"#62eeff",id=h===a?"1P":"2P";
    if(h.hp<=0){
      pixelRing(h.x,h.y,74,"#75ecd78c",3);
      plot(h.x,h.y,26,8,color);plot(h.x,h.y,8,26,color);
      const x=h.x,y=h.y-27;
      plot(x,y,118,23,"#101823ef");ctx.fillStyle=color;
      ctx.fillText(id+" 救助 "+(Math.ceil((rescueSeconds-(h.rescue||0))*10)/10).toFixed(1)+"秒",x,y+4);
      const progress=108*(h.rescue||0)/rescueSeconds;
      plot(x-54+progress/2,y+10,progress,3,color);
      continue;
    }
    drawPlayer(h);
    plot(h.x,h.y-44,25,15,"#12151fea");
    ctx.fillStyle=color;ctx.fillText(id,h.x,h.y-40);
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
// Nearby players share one scene. Distant views render directly to fixed-size canvases.

function sizeCoopViews(){
  const w=ui.field.width,h=ui.field.height;
  coop.output.width=w;coop.output.height=h;
  coop.scene.width=Math.ceil(w*1.5)+4;coop.scene.height=Math.ceil(h*1.5)+4;
  for(const surface of [coop.output,coop.scene]){
    const brush=surface.getContext("2d");
    brush.setTransform(scale,0,0,scale,0,0);
    brush.imageSmoothingEnabled=false;
  }
}
function drawCoopViews(time,first){
  const second=run.partner.hp>0?run.partner:first;
  const center={x:(first.x+second.x)/2,y:(first.y+second.y)/2};
  const {scene,output}=coop,host=ctx;
  const w=output.width,h=output.height;
  try{
    if(Math.abs(first.x-second.x)*scale>scene.width-w-2 ||
       Math.abs(first.y-second.y)*scale>scene.height-h-2){
      drawWorld(time,first,width,height);
      drawFrameEdges(first);
      drawAllyDirection(first);
      ctx=output.getContext("2d");
      drawWorld(time,second,width,height);
      drawFrameEdges(second);
      drawAllyDirection(second);
      return;
    }
    ctx=scene.getContext("2d");
    drawWorld(time,center,scene.width/scale,scene.height/scale);
    function crop(brush,hero){
      ctx=brush;
      const x=Math.round((scene.width-w)/2+(hero.x-center.x)*scale);
      const y=Math.round((scene.height-h)/2+(hero.y-center.y)*scale);
      ctx.drawImage(scene,x,y,w,h,0,0,w/scale,h/scale);
      drawFrameEdges(hero);
      drawAllyDirection(hero);
    }
    crop(host,first);
    crop(output.getContext("2d"),second);
  }finally{ctx=host}
}
function sendTeamHud(now){
  if(!coop.conn?.open || now-coop.lastHud<170)return;
  coop.lastHud=now;
  const p=run.partner,a=run.player;
  const status=mode==="playing"?(ui.notice.hidden?"":ui.notice.textContent):
    mode==="pause"?"一時停止中":ui["modal-title"].textContent;
  const skills=p.skills.map(s=>""+s.attack+s.support+Number(!!s.evolved)).join("");
  const hud={
    hp:Math.ceil(p.hp),maxHp:p.maxHp,level:p.level,xp:Math.floor(p.xp),goal:p.goal,
    ally:Math.ceil(a.hp)+"/"+a.maxHp,weapon:p.weapon,kills:run.kills,
    poison:Math.ceil(Math.max(0,p.poison)),frost:Math.ceil(Math.max(0,p.frost)),buff:Math.ceil(Math.max(0,p.buff)),
    magnet:Math.max(0,Math.ceil(run.magnetUntil-run.t)),
    dogs:p.gear.dog.attack?patrol(p).map(d=>({hp:Math.ceil(d.hp),revive:Math.ceil(d.revive)})):[],
    evolved:p.gear.dog.evolved,clock:ui.clock.textContent,label:ui["clock-label"].textContent,
    boss:ui["boss-hud"].hidden?null:[ui["boss-name"].textContent,ui["boss-hp"].max,Math.ceil(ui["boss-hp"].value)],
    status,playing:mode==="playing",round:coop.round
  };
  const text=JSON.stringify(hud);
  if(text!==coop.lastText||skills!==coop.lastSkills){
    coop.conn.send({hud,skills:skills===coop.lastSkills?undefined:skills});
    coop.lastText=text;coop.lastSkills=skills;
  }
}
function showGuestHud({hud:p,skills}){
  if(!coop.watching||!p||!Array.isArray(p.dogs))return;
  if(coop.musicPlaying!==p.playing || coop.musicRound!==p.round){
    if(coop.musicRound!==p.round && musicUrl)music.currentTime=0;
    coop.musicRound=p.round;
    coop.musicPlaying=!!p.playing;
    syncMusic();
  }
  ui.hud.hidden=false;
  ui.allyLife.hidden=false;
  hudValue(ui.allyLife,"textContent","1P  HP "+p.ally);
  renderStats(p,p.kills,p.magnet,p.dogs,p.evolved);
  hudValue(ui.clock,"textContent",p.clock);
  hudValue(ui["clock-label"],"textContent",p.label);
  ui["boss-hud"].hidden=!p.boss;
  if(p.boss){
    hudValue(ui["boss-name"],"textContent",p.boss[0]);
    hudValue(ui["boss-hp"],"max",p.boss[1]);
    hudValue(ui["boss-hp"],"value",p.boss[2]);
  }
  ui.notice.hidden=!p.status;
  hudValue(ui.notice,"textContent",p.status);
  if(typeof skills==="string"&&skills.length===skillPairs.length*3 && /^[0-5]+$/.test(skills) && Object.hasOwn(starterLabels,p.weapon)){
    const list=skillPairs.map((_,i)=>({attack:+skills[i*3],support:+skills[i*3+1],evolved:skills[i*3+2]==="1"}));
    updateSkillBar({weapon:p.weapon,sword:p.weapon==="sword",skills:list});
  }
}
function closeCoop(reason=""){
  const guest=coop.watching,host=coop.hosting;
  const {peer,stream}=coop;
  clearTimeout(coop.timeout);clearInterval(coop.timer);
  Object.assign(coop,{hosting:false,watching:false,peer:null,stream:null,conn:null,move:null,received:-Infinity});
  stream?.getTracks().forEach(t=>t.stop());
  peer?.destroy();
  ui.overlay.inert=false;ui.sound.closest("header").inert=false;
  ui.guestScreen.srcObject=null;ui.guestView.hidden=true;
  ui.roomSetup.hidden=false;ui.roomKey.textContent="";ui.roomStatus.textContent=reason;
  ui.game.classList.remove("watching");
  coop.output=coop.scene=null;coop.musicPlaying=false;coop.musicRound=null;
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
  if(!coop.secret||!window.Peer||!ui.field.captureStream){
    ui.roomStatus.textContent="このブラウザでは接続できません。最新版のChromeまたはEdgeをお試しください。";return;
  }
  ui.roomSetup.hidden=true;ui.roomStatus.textContent="接続しています…";
  const bytes=new Uint8Array([...coop.secret,...new TextEncoder().encode(code)]);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
  if(!ui.lobby.open)return;
  const room="soviet-v5-"+hash.slice(0,32),proof=hash.slice(32);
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
      if(host && msg.ready && !coop.hosting){
        clearTimeout(coop.timeout);
        coop.hosting=true;coop.lastHud=-Infinity;
        coop.weapon=Object.hasOwn(starterLabels,msg.weapon)&&msg.weapon!=="random"?msg.weapon:"crystal";
        resize();
        ui.lobby.close();
        const limit=[180,420,900].includes(+ui.roomMode.value)?+ui.roomMode.value:180;
        startGame(limit===0,resolveStarter(),null,limit);
        announce("協力開始　1P 黄 ／ 2P 水色");
      }else if(host && Number.isFinite(msg.x)&&Number.isFinite(msg.y)){
        const length=Math.max(1,Math.hypot(msg.x,msg.y));
        coop.move={x:msg.x/length,y:msg.y/length};coop.received=performance.now();
      }else if(!host && msg.hud)showGuestHud(msg);
    });
  };
  peer.on("open",()=>{
    if(!live())return;
    if(host){
      clearTimeout(coop.timeout);
      ui.roomKey.textContent=code;ui.roomStatus.textContent="このコードを相手に伝えてください。参加すると開始します。";
    }else bind(peer.connect(room,{metadata:{proof},serialization:"json"}));
  });
  peer.on("connection",conn=>{
    if(!host||coop.conn||conn.metadata?.proof!==proof||!live()){conn.close();return}
    bind(conn);timeout();
    conn.on("open",()=>{
      if(!live())return;
      ui.roomKey.textContent="";ui.roomStatus.textContent="2Pの映像接続を待っています…";
      coop.output=document.createElement("canvas");
      coop.scene=document.createElement("canvas");
      sizeCoopViews();
      coop.stream=coop.output.captureStream(30);
      coop.output.getContext("2d").drawImage(ui.field,0,0,width,height);
      const track=coop.stream.getVideoTracks()[0];
      track.contentHint="detail";
      const call=peer.call(conn.peer,coop.stream);
      const pc=call.peerConnection;
      pc?.addEventListener("connectionstatechange",()=>{
        if(pc.connectionState!=="connected")return;
        const sender=pc.getSenders().find(s=>s.track?.kind==="video");
        const params=sender?.getParameters();
        if(params?.encodings?.length){
          params.encodings[0].maxBitrate=3000000;
          sender.setParameters(params).catch(()=>{});
        }
      });
      call.on("close",()=>fail());call.on("error",()=>fail());
    });
  });
  peer.on("call",call=>{
    if(host||coop.watching||call.peer!==room||!live()||!coop.conn){call.close();return}
    call.on("close",()=>fail());call.on("error",()=>fail());
    call.on("stream",async stream=>{
      if(!live()||coop.watching)return;
      const receiver=call.peerConnection?.getReceivers().find(r=>r.track.kind==="video");
      if(receiver && "jitterBufferTarget" in receiver)receiver.jitterBufferTarget=35;
      ui.guestScreen.srcObject=stream;
      try{await ui.guestScreen.play()}catch{return fail("映像を再生できませんでした。")}
      if(!live()||coop.watching)return;
      clearTimeout(coop.timeout);coop.watching=true;
      ui.lobby.close();ui.overlay.inert=true;ui.guestView.hidden=false;ui.game.classList.add("watching");ui.overlay.hidden=true;ui.leaveRoom.focus();
      coop.conn.send({ready:true,weapon:resolveStarter()});
      let last={},sent=0;
      coop.timer=setInterval(()=>{
        const m=movement(),now=performance.now();
        if(!coop.conn?.open || (m.x===last.x&&m.y===last.y&&now-sent<155))return;
        coop.conn.send(m);last=m;sent=now;
      },33);
    });
    call.answer();
  });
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
