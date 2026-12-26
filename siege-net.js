"use strict";
// 工区対抗戦: online play. The host is the middle of a star; every player runs their own yard and only squads and small pictures travel.
const siegeNet=(()=>{
  const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  // Seats 0 and 1 are the host's side (upper and lower), 2 and 3 the other side. A 1-on-1 uses 0 and 2.
  let peer=null,line=null,host=false,pair=false,playing=false,timer=0,on={},guests=new Map(),ready=new Set(),level="normal";
  const seats=()=>pair?[1,2,3]:[2],who=()=>[0,1,2,3].map(n=>n===0||guests.get(n)?.open?1:0);
  // Everybody's name and title, seat by seat. Seats played by the machine have none.
  const tags=()=>[0,1,2,3].map(n=>n===0?medals.tag():guests.get(n)?.tag||null);
  const names=list=>[0,1,2,3].map(n=>Array.isArray(list)&&list[n]?medals.clean(list[n]):null);
  function close(why=""){
    const old=peer,had=on;clearTimeout(timer);siegeVoice.leave();
    peer=null;line=null;on={};guests=new Map();ready.clear();playing=false;old?.destroy();
    if(old&&why)had.lost?.(why);
  }
  const post=(c,data)=>{if(c?.open)c.send(data)};
  // The host reaches one seat, or everybody but one; a guest only ever talks to the host.
  function send(data,to=-1,but=-1){if(!host)post(line,data);else for(const [n,c] of guests)if((to<0||n===to)&&n!==but)post(c,data)}
  // on: {code(text), rest() and mixed() of the host, room(who,seat,pair,tags,rest), start({seed,pair,seat,who,level,rest,tags}), message(data,seat), gone(seat), lost(reason)}
  async function open(asHost,code,handlers,two=false){
    close();host=asHost;on=handlers;pair=host&&two;
    if(host)code=Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>alphabet[n%32]).join("");
    code=String(code||"").trim().toUpperCase();
    if(code.length!==8||![...code].every(c=>alphabet.includes(c)))return handlers.lost("8桁の部屋コードを確認してください。");
    if(!coop.secret||!window.Peer)return handlers.lost("このブラウザでは接続できません。最新版のChromeまたはEdgeをお試しください。");
    // Same idea as co-op: the room name is derived from the opened gate, so strangers cannot guess it.
    const bytes=new Uint8Array([...coop.secret,...new TextEncoder().encode("siege"+code)]);
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
    if(on!==handlers)return;
    const room="soviet-siege-25-"+hash.slice(0,32),proof=hash.slice(32);
    const mine=peer=new Peer(host?room:undefined,{secure:true,...siegeNet.options});
    const live=()=>peer===mine,fail=why=>{if(live())close(why)};
    const wait=()=>{clearTimeout(timer);timer=setTimeout(()=>fail("接続できません。コードやネットワークを確認してください。"),25000)};
    wait();
    mine.on("error",e=>{if(e.type==="peer-unavailable"){if(!playing)fail("部屋が見つかりません。コードを確認してください。")}else if(!line?.open&&!guests.size)fail("接続エラー。別の回線で再度お試しください。")});
    // Voice needs the meeting point again later; the match itself does not.
    mine.on("disconnected",()=>setTimeout(()=>{if(live()&&playing&&mine.disconnected&&!mine.destroyed)mine.reconnect()},3000));
    mine.on("call",c=>{if(live()&&playing)siegeVoice.ring(c);else c.close()});
    let opened=false;
    mine.on("open",()=>{
      if(!live()||opened)return;opened=true;
      if(host){clearTimeout(timer);on.code(code);return}
      const c=line=mine.connect(room,{metadata:{proof,tag:medals.tag()},serialization:"binary",reliable:true}),cut=()=>fail(playing?"相手との接続が切れました。":"接続が切れました。部屋が満員か、もう始まっています。");
      c.on("close",cut);c.on("error",cut);
      c.on("data",m=>{
        if(!live()||!m||typeof m!=="object")return;
        const list=Array.isArray(m.who)?[0,1,2,3].map(n=>m.who[n]?1:0):null,seat=[1,2,3].includes(m.seat)?m.seat:2;
        if(m.t==="room"&&list){clearTimeout(timer);on.room(list,seat,!!m.pair,names(m.tags),siege.restOf(m.rest))}
        else if(m.t==="go"&&list&&Number.isInteger(m.seed)&&m.seed>0&&m.seed<1e9){clearTimeout(timer);playing=true;send({t:"ready"});on.start({seed:m.seed,pair:!!m.pair,seat,who:list,level:siegeAI.levels[m.level]?m.level:"normal",rest:siege.restOf(m.rest),tags:names(m.tags)})}
        else if(playing)on.message(m,Number.isInteger(m.s)&&m.s>=0&&m.s<4?m.s:0);
      });
    });
    mine.on("connection",c=>{
      const free=seats().find(n=>!guests.has(n));
      if(!host||free==null||playing||c.metadata?.proof!==proof||!live()){c.close();return}
      c.tag=medals.clean(c.metadata.tag);guests.set(free,c);const seat=()=>[...guests].find(([,g])=>g===c)?.[0]??-1;
      const gone=()=>{
        const n=seat();if(!live()||n<0)return;guests.delete(n);
        if(!playing){tell();return}
        ready.add(n);if(pair)on.gone(n);else close("相手との接続が切れました。");
      };
      c.on("open",()=>{if(!live())return;tell()});c.on("close",gone);c.on("error",gone);
      c.on("data",m=>{
        const n=seat();if(!live()||n<0||!m||typeof m!=="object")return;
        if(m.t==="seat"&&!playing&&pair){const list=seats(),next=[1,2].map(k=>list[(list.indexOf(n)+k)%3]).find(k=>!guests.has(k));if(next!=null){guests.delete(n);guests.set(next,c);tell()}}
        else if(m.t==="tag"&&!playing){c.tag=medals.clean(m.tag);tell()}
        else if(m.t==="ready"){ready.add(n);begin()}
        else if(playing)on.message(m,n);
      });
    });
  }
  // Everyone in the waiting room sees who sits where.
  function tell(){if(!host||playing)return;for(const [n,c] of guests)post(c,{t:"room",who:who(),seat:n,pair,rest:on.rest(),tags:tags()});on.room?.(who(),0,pair,tags(),on.rest())}
  // Friends and machine players change places by lot; the host stays. again: never the same places twice running.
  function lots(again){
    const old=[...guests],at=old.map(([n])=>n).join();if(!pair||!old.length)return;
    do{
      const free=seats();for(let i=free.length-1;i>0;i--){const j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1);[free[i],free[j]]=[free[j],free[i]]}
      guests=new Map(old.map(([,c],k)=>[free[k],c]));
    }while(again&&[...guests.keys()].join()===at);
  }
  function mix(){if(host&&!playing){lots(true);tell()}}
  // A new name or title, while everybody is still waiting.
  function retag(){if(!peer||playing)return;if(host)tell();else send({t:"tag",tag:medals.tag()})}
  document.addEventListener("close",e=>{if(e.target.id==="pass")retag()},true);
  // The host starts every round and picks its ground. In a 2-on-2 the machine plays the empty seats.
  let dealt=null;
  function deal(strength=level){
    // Somebody who is still on the way in is left out.
    for(const [n,c] of guests)if(!c.open){guests.delete(n);c.close()}
    if(!host||dealt||!pair&&!guests.size)return;
    if(on.mixed?.())lots(false);
    level=strength;playing=true;ready.clear();dealt={seed:1+Math.floor(Math.random()*9e8),pair,who:who(),level,rest:on.rest(),tags:tags()};
    for(const [n,c] of guests)post(c,{t:"go",seat:n,...dealt});
    clearTimeout(timer);timer=setTimeout(()=>begin(true),5000);begin();
  }
  function begin(force=false){if(!dealt||!force&&[...guests.keys()].some(n=>!ready.has(n)))return;clearTimeout(timer);const d=dealt;dealt=null;on.start({...d,seat:0})}
  // Voice goes straight to the partner. A guest who sits with the host knows the way; two guests are told by the host.
  const dial=(id,stream)=>peer&&!peer.disconnected&&!peer.destroyed?peer.call(id,stream):null;
  const wayTo=seat=>host?guests.get(seat)?.peer||"":seat===0?line?.peer||"":"";
  return {open,close,send,deal,dial,wayTo,tell,mix,retag,options:{},get host(){return host},get guests(){return [...guests.keys()]},get linked(){return host?guests.size>0:!!line?.open}};
})();
