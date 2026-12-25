"use strict";
// 工区対抗戦: voice between the two partners of a 2-on-2. Sound goes straight from one browser to the other, never through the other side.
// Each side sends its own voice by its own call, so a mic is only ever open while its owner has switched it on.
const siegeVoice=(()=>{
  let mate="",stream=null,out=null,into=null,busy=0,hear=true,on={},meterIn=null,meterOut=null,retry=0,tries=0;
  const player=document.createElement("audio");player.autoplay=true;player.setAttribute("playsinline","");
  const can=()=>!!(navigator.mediaDevices?.getUserMedia&&window.RTCPeerConnection);
  const why=e=>({NotAllowedError:"マイクの使用が許可されていません。ブラウザの設定で、このページのマイクを許可してください",SecurityError:"このページではマイクを使えません",NotFoundError:"マイクが見つかりません",NotReadableError:"マイクを使えません。ほかのアプリが使っていないか確かめてください"}[e?.name]||"マイクを使えませんでした");
  // Whether somebody is talking on a stream. Uses the sound engine of the game when it is running.
  function meter(s){
    try{
      if(typeof audio==="undefined"||!audio)return null;const from=audio.createMediaStreamSource(s),a=audio.createAnalyser(),v=new Uint8Array(256);a.fftSize=256;from.connect(a);
      let till=0;
      // Speech has short gaps, so the mark stays on for a moment.
      return {loud(){a.getByteTimeDomainData(v);let m=0;for(const n of v)m=Math.max(m,Math.abs(n-128));if(m>6)till=performance.now()+450;return performance.now()<till},stop(){from.disconnect()}};
    }catch{return null}
  }
  function hush(){const c=into;into=null;c?.close();meterIn?.stop();meterIn=null;player.pause();player.srcObject=null}
  function off(tell=true){
    const had=!!stream||busy;busy=0;clearTimeout(retry);const c=out;out=null;c?.close();for(const t of stream?.getTracks()||[])t.stop();stream=null;meterOut?.stop();meterOut=null;if(had&&tell)on.mic?.(false);
  }
  function call(){
    clearTimeout(retry);if(!stream||!mate||out)return;
    const c=siegeNet.dial(mate,stream);
    const again=()=>{if(out===c)out=null;if(stream&&!out&&mate){if(++tries>5){off();on.fail?.("味方に声がつながりません。別の回線で試してください")}else retry=setTimeout(call,2000)}};
    if(!c){again();return}
    out=c;c.on("close",again);c.on("error",again);c.on("iceStateChanged",v=>{if(v==="connected"||v==="completed")tries=0});
    // Nobody picked up: the partner may not be ready yet.
    setTimeout(()=>{if(out===c&&!c.open)c.close(),again()},9000);
  }
  async function mic(){
    if(stream||busy){off();return}
    if(!can()){on.fail?.("このブラウザではマイクを使えません");return}
    if(!mate){on.fail?.("味方につながるのを待っています");return}
    const mine=busy=performance.now()||1;
    try{
      const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
      if(busy!==mine){for(const t of s.getTracks())t.stop();return}
      busy=0;stream=s;tries=0;meterOut=meter(s);for(const t of s.getTracks())t.onended=()=>{if(stream===s){off();on.fail?.("マイクが外れました")}};
      on.mic?.(true);call();
    }catch(e){if(busy!==mine)return;busy=0;on.mic?.(false);on.fail?.(why(e))}
  }
  // A call from outside: only the partner is let in, and gets nothing back on it.
  function ring(c){
    if(!mate||c.peer!==mate){c.close();return}
    const was=into;into=c;was?.close();
    c.on("stream",s=>{if(into!==c)return;player.srcObject=s;player.muted=!hear;start();meterIn?.stop();meterIn=meter(s)});
    c.on("close",()=>{if(into===c)hush()});c.on("error",()=>{if(into===c)hush()});c.answer();
  }
  const start=()=>player.play().catch(()=>{});
  // A browser that refuses to play by itself starts at the next press.
  window.addEventListener("pointerdown",()=>{if(into&&player.srcObject&&player.paused)start()},true);
  function listen(v){hear=v;player.muted=!v}
  // on: {mic(isOn), fail(text)}
  function join(id,handlers){on=handlers;if(mate===id)return;leave();on=handlers;mate=id}
  function leave(){off(false);hush();mate="";on={}}
  return {join,leave,mic,ring,listen,get ready(){return !!mate},get hearing(){return hear},get live(){return !!stream},get waiting(){return !!busy},get linked(){return !!into},
    get talking(){return !!stream&&!!meterOut?.loud()},get heard(){return !!into&&!!meterIn?.loud()},stop:off};
})();
