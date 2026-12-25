"use strict";
// 工区対抗戦: the two arrangements of the march. "duty" is for building, "dread" for when summoned enemies set out.
// The rest of the game plays its music through one <audio>; these two need to hand over without a gap, so they use the audio context.
const siegeMusic=(()=>{
  // Both files carry a margin at each end, so the loop is clean whatever a decoder adds at the front.
  const pad=.25,length={duty:125.83231,dread:63.03124};
  const volume=.24; // mastered about 6 dB quieter than the usual march, so both sit at the same level
  // At most one pass of the dark piece, at least this long, and a rest before the other side may start it again.
  const most=63,least=14,rest=30;
  let secrets,loading,out,level=1,playing=false,mood="duty",since=0,calmAt=-99,quietBefore=true;
  const buffers={},spot={duty:0,dread:0};let voice;
  const now=()=>audio.currentTime;

  function unlock(keys){secrets=keys}
  // Fetched only by someone who opens this mode with the music on. Until it is ready the usual march plays.
  async function load(){
    if(loading||!secrets||!musicEnabled)return;
    loading=true;
    try{
      audio??=new (window.AudioContext||window.webkitAudioContext)();
      audio.resume().catch(()=>{});
      if(typeof sealedSiegeTrack==="undefined")await loadLocal("siege-track.js?v=1");
      for(const id of ["duty","dread"]){
        const track=await openSealed(sealedSiegeTrack[id],secrets);
        if(!track)return;
        buffers[id]=await audio.decodeAudioData(track);
        delete sealedSiegeTrack[id].data;
      }
      out=audio.createGain();out.gain.value=volume*level;out.connect(audio.destination);
      syncMusic();
    }catch{loading=false}
  }
  function start(id,at,fade){
    const source=audio.createBufferSource(),gain=audio.createGain(),t=now();
    source.buffer=buffers[id];source.loop=true;source.loopStart=pad;source.loopEnd=pad+length[id];
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(1,t+fade);
    source.connect(gain).connect(out);source.start(t,pad+at);
    voice={id,source,gain,from:t-at};
  }
  // Remembers the place, so the building piece goes on where it was left.
  function stop(fade){
    if(!voice)return;
    const {id,source,gain,from}=voice,t=now();voice=null;
    spot[id]=(t-from)%length[id];
    gain.gain.cancelScheduledValues(t);gain.gain.setValueAtTime(gain.gain.value,t);gain.gain.linearRampToValueAtTime(0,t+fade);
    source.stop(t+fade+.05);source.onended=()=>{source.disconnect();gain.disconnect()};
  }
  function run(on){
    if(on===playing)return;playing=on;
    if(on)start(mood,spot[mood],.4);else stop(.3);
  }
  function turn(next){
    if(next===mood)return;mood=next;
    if(!playing)return;
    if(next==="dread"){stop(.35);start("dread",0,.02)}else{stop(3);start("duty",spot.duty,2.5)}
  }
  function setLevel(v){level=v;if(out)out.gain.setTargetAtTime(volume*v,now(),.03)}

  // mine: the player gave the order, which is always answered.
  function launch(t,mine){
    if(!mine&&(mood==="dread"||t-calmAt<rest))return;
    since=t;turn("dread");
  }
  // Every step of the match: is anything summoned still on the move or inside a yard?
  function watch(yards,t){
    const moving=y=>y.s.lining?.length||y.s.out?.length||y.s.ferry?.length||y.s.foes.some(f=>f.sent),busy=yards.some(moving);
    // An online rival's orders are not reported, only seen.
    const seen=yards.some(y=>y.kind==="net"&&(y.s.out?.length||y.s.ferry?.length));
    if(seen&&quietBefore)launch(t,false);
    quietBefore=!seen;
    if(mood==="dread"&&t-since>least&&(!busy||t-since>most)){calmAt=t;turn("duty")}
  }
  function reset(){turn("duty");spot.duty=spot.dread=0;since=0;calmAt=-99;quietBefore=true}
  return {unlock,load,run,launch,watch,reset,setLevel,get ready(){return !!out},get mood(){return mood},get voice(){return voice?.id}};
})();
