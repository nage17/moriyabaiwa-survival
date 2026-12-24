"use strict";
// 工区対抗戦: two players. Each machine runs its own yard; only squads and small pictures travel.
const siegeNet=(()=>{
  const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let peer=null,conn=null,host=false,timer=0,on={};
  function close(why=""){
    const old=peer,had=on;clearTimeout(timer);
    peer=null;conn=null;on={};old?.destroy();
    if(old&&why)had.lost?.(why);
  }
  function send(data){if(conn?.open)conn.send(data)}
  // on: {code(text), start(seed), message(data), lost(reason)}
  async function open(asHost,code,handlers){
    close();host=asHost;on=handlers;
    if(host)code=Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>alphabet[n%32]).join("");
    code=String(code||"").trim().toUpperCase();
    if(code.length!==8||![...code].every(c=>alphabet.includes(c)))return handlers.lost("8桁の部屋コードを確認してください。");
    if(!coop.secret||!window.Peer)return handlers.lost("このブラウザでは接続できません。最新版のChromeまたはEdgeをお試しください。");
    // Same idea as co-op: the room name is derived from the opened gate, so strangers cannot guess it.
    const bytes=new Uint8Array([...coop.secret,...new TextEncoder().encode("siege"+code)]);
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
    if(on!==handlers)return;
    const room="soviet-siege-1-"+hash.slice(0,32),proof=hash.slice(32);
    const mine=peer=new Peer(host?room:undefined,{secure:true,...siegeNet.options});
    const live=()=>peer===mine,fail=why=>{if(live())close(why)};
    const wait=()=>{clearTimeout(timer);timer=setTimeout(()=>fail("接続できません。コードやネットワークを確認してください。"),25000)};
    wait();
    mine.on("error",e=>{if(e.type==="peer-unavailable")fail("部屋が見つかりません。コードを確認してください。");else if(!conn?.open)fail("接続エラー。別の回線で再度お試しください。")});
    const bind=c=>{
      conn=c;
      c.on("close",()=>fail("相手との接続が切れました。"));c.on("error",()=>fail("相手との接続が切れました。"));
      c.on("data",m=>{
        if(!live()||!m||typeof m!=="object")return;
        if(m.t==="go"&&!host&&Number.isInteger(m.seed)&&m.seed>0&&m.seed<1e9){clearTimeout(timer);send({t:"ready"});on.start(m.seed)}
        else if(m.t==="ready"&&host&&siegeNet.seed){clearTimeout(timer);const s=siegeNet.seed;siegeNet.seed=0;on.start(s)}
        else on.message(m);
      });
    };
    mine.on("open",()=>{
      if(!live())return;
      if(host){clearTimeout(timer);on.code(code)}else bind(mine.connect(room,{metadata:{proof},serialization:"binary",reliable:true}));
    });
    mine.on("connection",c=>{
      if(!host||conn||c.metadata?.proof!==proof||!live()){c.close();return}
      bind(c);wait();c.on("open",()=>{if(live())deal()});
    });
  }
  // The host picks the ground for every round.
  function deal(){siegeNet.seed=1+Math.floor(Math.random()*9e8);send({t:"go",seed:siegeNet.seed})}
  return {open,close,send,deal,seed:0,options:{},get host(){return host},get linked(){return !!conn?.open}};
})();
