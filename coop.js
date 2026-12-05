"use strict";
const coop={secret:null,peer:null,hosting:false,watching:false};
function closestHero(obj){
  const q=run.partner,p=run.player;
  return q && distance(obj,q)<distance(obj,p)?q:p;
}
function movePartner(p,dt,speed){
  const q=run.partner;
  const {x,y}=performance.now()-coop.received<400 && !p.bound?coop.move:{x:0,y:0};
  const dx=clamp(q.x+x*speed*dt-p.x,-Math.max(30,width/2-32),Math.max(30,width/2-32));
  const dy=clamp(q.y+y*speed*dt-p.y,-Math.max(30,height/2-64),Math.max(30,height/2-64));
  q.x=fieldBound(p.x+dx,arena.x);q.y=fieldBound(p.y+dy,arena.y);
  q.walkPhase=x||y?q.walkPhase+dt*13:0;
  if(x||y)q.face=Math.abs(x)>Math.abs(y)?(x<0?"left":"right"):(y<0?"back":"front");
  q.shot-=dt;
  if(q.shot>0)return;
  let best=500,target;
  for(const e of run.enemies){
    const d=distance(q,e);
    if(e.hp>0&&d<best){best=d;target=e}
  }
  if(!target)return;
  const aim=Math.atan2(target.y-q.y,target.x-q.x);
  for(const offset of p.skills[0].evolved?[-.14,0,.14]:[0]){
    run.bullets.push({x:q.x,y:q.y,vx:515*Math.cos(aim+offset),vy:515*Math.sin(aim+offset),
      damage:p.power*(p.buff>0?1.5:1),life:1.35,struck:p.skills[0].evolved?new Set():null});
  }
  q.shot=Math.max(.18,p.rate*(1-.12*p.gear.ball.support));
}
function drawPartner(){
  const p=run.player,q=run.partner;
  q.flash=p.flash;
  drawPlayer(q);
  ctx.save();ctx.font="bold 12px monospace";ctx.textAlign="center";
  for(const h of [p,q]){
    plot(h.x,h.y-44,25,15,"#12151fea");
    ctx.fillStyle=h===p?"#ffda68":"#62eeff";
    ctx.fillText(h===p?"1P":"2P",h.x,h.y-40);
  }
  ctx.restore();
}
function sendTeamHud(now){
  if(!coop.conn?.open || now-coop.lastHud<120)return;
  coop.lastHud=now;
  const p=run.player;
  const status=mode==="playing"?[ui.clock.textContent,ui["boss-hud"].hidden?"":ui["boss-name"].textContent+" "+Math.ceil(ui["boss-hp"].position*100)+"%",ui.notice.hidden?"":ui.notice.textContent].filter(Boolean).join("  "):
    mode==="upgrade"?"1Pが強化を選択中":mode==="pause"?"一時停止中":ui["modal-title"].textContent;
  coop.conn.send({status:"2P  HP "+Math.ceil(p.hp)+"/"+p.maxHp+"  Lv."+p.level+"  "+status});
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
  const room="soviet-v1-"+hash.slice(0,32),proof=hash.slice(32);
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
        ui.lobby.close();
        const limit=Number(ui.roomMode.value);
        startGame(limit===0,resolveStarter(),null,limit);
        announce("協力開始　1P 黄 ／ 2P 水色");
      }else if(host && Number.isFinite(msg.x)&&Number.isFinite(msg.y)){
        const length=Math.max(1,Math.hypot(msg.x,msg.y));
        coop.move={x:msg.x/length,y:msg.y/length};coop.received=performance.now();
      }else if(!host && typeof msg.status==="string")ui.guestHud.textContent=msg.status.slice(0,160);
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
      coop.stream=ui.field.captureStream(30);
      const call=peer.call(conn.peer,coop.stream);
      call.on("close",()=>fail());call.on("error",()=>fail());
    });
  });
  peer.on("call",call=>{
    if(host||coop.watching||call.peer!==room||!live()||!coop.conn){call.close();return}
    call.on("close",()=>fail());call.on("error",()=>fail());
    call.on("stream",async stream=>{
      if(!live()||coop.watching)return;
      ui.guestScreen.srcObject=stream;
      try{await ui.guestScreen.play()}catch{return fail("映像を再生できませんでした。")}
      if(!live()||coop.watching)return;
      clearTimeout(coop.timeout);coop.watching=true;
      ui.lobby.close();ui.overlay.inert=true;ui.sound.closest("header").inert=true;ui.guestView.hidden=false;ui.guestHud.textContent="2P 接続完了";
      coop.conn.send({ready:true});
      coop.timer=setInterval(()=>{if(coop.conn?.open)coop.conn.send(movement())},33);
    });
    call.answer();
  });
}
function setupCoop(){
  ui.online.onclick=()=>{ui.roomStatus.textContent="";ui.lobby.showModal()};
  ui.hostRoom.onclick=()=>openRoom(true).catch(()=>closeCoop("部屋を作成できませんでした。"));
  ui.joinRoom.onclick=()=>openRoom(false).catch(()=>closeCoop("接続できませんでした。"));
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
