"use strict";
// 工区対抗戦: its own music. "duty" and "dread" are arrangements of the march, for building and for when summoned enemies set out.
// "naito" is the last battle's piece, for as long as anyone keeps the ancient weapon in play. It outranks the other two.
// The rest of the game plays its music through one <audio>; these need to hand over without a gap, so they use the audio context.
const siegeMusic=(()=>{
  // Both files carry a margin at each end, so the loop is clean whatever a decoder adds at the front.
  const pad=.25,length={duty:125.83231,dread:63.03124,naito:74.24891};
  // Twelve seconds of build-up, as long as the summoning rite, played once before the loop.
  const intro={naito:12};
  const volume=.24; // mastered about 6 dB quieter than the usual march, so all sit at the same level
  // At most one pass of the dark piece, at least this long, and a rest before the other side may start it again.
  const most=63,least=14,rest=30;
  let secrets,loading,out,level=1,playing=false,mood="duty",since=0,calmAt=-99,quietBefore=true;
  let clock=0,called=0,raised=0,sealed;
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
  // The ancient weapon's piece costs nothing until a match is under way, and is only unpacked once somebody can call a boss.
  const fetchGiant=()=>sealed??=(async()=>{
    if(typeof sealedSiegeGiant==="undefined")await loadLocal("siege-giant-track.js?v=1");
    const track=await openSealed(sealedSiegeGiant,secrets);
    delete sealedSiegeGiant.data;return track;
  })().catch(()=>{sealed=undefined});
  let arming;
  function armGiant(){
    if(arming||buffers.naito||!out||!musicEnabled)return;
    arming=fetchGiant().then(track=>track&&audio.decodeAudioData(track)).then(b=>{
      if(!b)throw Error("no track");
      buffers.naito=b;
      if(playing&&mood==="naito"){stop(.35);start("naito",now()-raised,.05)}
    }).catch(()=>{setTimeout(()=>{arming=undefined},5000)});
  }
  // Should the music start before it is unpacked, the dark march stands in.
  const piece=()=>mood==="naito"&&!buffers.naito?"dread":mood;
  function start(id,at,fade){
    const source=audio.createBufferSource(),gain=audio.createGain(),t=now();
    source.buffer=buffers[id];source.loop=true;source.loopStart=pad+(intro[id]||0);source.loopEnd=source.loopStart+length[id];
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(1,t+fade);
    source.connect(gain).connect(out);source.start(t,pad+place(id,at));
    voice={id,source,gain,from:t-at};
  }
  // Seconds since the beginning, as a place in the file.
  function place(id,at){const lead=intro[id]||0;return at<lead?at:lead+(at-lead)%length[id]}
  // Remembers the place, so the building piece goes on where it was left.
  function stop(fade){
    if(!voice)return;
    const {id,source,gain,from}=voice,t=now();voice=null;
    spot[id]=place(id,t-from);
    gain.gain.cancelScheduledValues(t);gain.gain.setValueAtTime(gain.gain.value,t);gain.gain.linearRampToValueAtTime(0,t+fade);
    source.stop(t+fade+.05);source.onended=()=>{source.disconnect();gain.disconnect()};
  }
  function run(on){
    if(on===playing)return;playing=on;
    if(on)start(piece(),spot[piece()]||0,.4);else stop(.3);
  }
  function turn(next){
    if(next===mood)return;mood=next;
    if(!playing)return;
    const id=piece();
    if(id==="duty"){stop(3);start(id,spot.duty,2.5)}
    else if(voice?.id!==id){stop(.35);start(id,0,.02)}
  }
  function setLevel(v){level=v;if(out)out.gain.setTargetAtTime(volume*v,now(),.03)}

  // mine: the player gave the order, which is always answered.
  function launch(t,mine){
    if(mood==="naito"||!mine&&(mood==="dread"||t-calmAt<rest))return;
    since=t;turn("dread");
  }
  // The rite of the ancient weapon has begun, on either side. A second one does not start the piece again.
  function herald(){
    called=clock;if(mood==="naito")return;
    if(audio)raised=now();
    armGiant();
    // Unpacking takes a moment; what is playing goes on until then, unless the file is slow to come.
    if(buffers.naito)turn("naito");
    else{mood="naito";setTimeout(()=>{if(playing&&mood==="naito"&&!buffers.naito&&voice?.id==="duty"){stop(.35);start("dread",0,.02)}},2000)}
  }
  // Every step of the match: is anything summoned still on the move or inside a yard?
  function watch(yards,t){
    clock=t;
    if(out&&musicEnabled&&t>15)fetchGiant();
    if(!buffers.naito&&!arming&&yards.some(y=>y.s.boss||y.s.b?.some(b=>b?.k==="altar")))armGiant();
    if(yards.some(y=>y.s.boss?.type==="naito")){if(mood!=="naito")herald();called=t-3}
    // The call can come a moment before the yard shows it.
    else if(mood==="naito"&&t-called>3){calmAt=t;turn("duty")}
    const moving=y=>y.s.lining?.length||y.s.out?.length||y.s.ferry?.length||y.s.foes.some(f=>f.sent),busy=yards.some(moving);
    // An online rival's orders are not reported, only seen.
    const seen=yards.some(y=>y.kind==="net"&&(y.s.out?.length||y.s.ferry?.length));
    if(seen&&quietBefore)launch(t,false);
    quietBefore=!seen;
    if(mood==="dread"&&t-since>least&&(!busy||t-since>most)){calmAt=t;turn("duty")}
  }
  function reset(){turn("duty");clock=called=0;spot.duty=spot.dread=0;since=0;calmAt=-99;quietBefore=true}
  return {unlock,load,run,launch,herald,watch,reset,setLevel,get ready(){return !!out},get mood(){return mood},get voice(){return voice?.id}};
})();
