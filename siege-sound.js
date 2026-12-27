"use strict";
// 工区対抗戦: every sound of the mode. It reads the match and never changes it.
// The rules report what happened as [name, detail]; hear() decides what that sounds like, how loud, and from which side.
const siegeSound=(()=>{
  // [volume, shortest gap in seconds, voices at once, pitch drift, rank]
  // Rank 2 always sounds, 1 gives way to it, 0 is dropped first in a crowded night.
  const cues={
    tap:[.3,.05,2,0,1],pick:[.34,.05,2,0,1],deny:[.36,.15,1,0,1],place:[.34,.07,3,.06,1],ready:[.34,.14,3,.03,1],raise:[.34,.09,3,0,1],evolve:[.75,.3,2,0,2],sell:[.4,.1,2,.05,1],cable:[.4,.12,2,.04,1],
    dig:[.3,.1,2,.05,1],gears:[.3,.1,2,.05,1],volt:[.3,.1,2,.04,1],grass:[.32,.1,2,.06,1],steel:[.3,.1,2,.05,1],furnace:[.32,.1,2,.04,1],
    gun:[.16,.075,4,.10,0],rapid:[.17,.09,4,.10,0],cannon:[.21,.10,4,.08,0],heavy:[.32,.16,3,.06,0],rocket:[.26,.14,3,.07,0],tesla:[.24,.14,3,.10,0],laser:[.17,.15,3,.05,0],frost:[.28,.16,3,.06,0],flame:[.24,.16,3,.08,0],aura:[.22,.8,1,.02,0],
    burst:[.21,.10,4,.12,0],pop:[.16,.07,4,.16,0],hex:[.26,.25,2,.08,0],wall:[.3,.18,2,.10,0],crumble:[.42,.22,2,.06,1],
    summon:[.26,.45,2,.07,0],drums:[.24,18,1,0,1],chief:[.42,4,1,0,2],alarm:[.7,5,1,0,2],strike:[.55,4,1,0,2],
    tick:[.3,.5,1,0,1],night:[.6,2,1,0,2],dawn:[.5,2,1,0,2],study:[.6,.3,1,0,2],raid:[.5,.4,1,0,2],feast:[.55,.4,1,0,2],start:[.6,1,1,0,2],fall:[.85,.6,2,0,2],win:[.75,1,1,0,2],lose:[.5,1,1,0,2]
  };
  // How far the music steps back, and for how long.
  const dips={evolve:[.5,.7],study:[.5,.8],alarm:[.5,.8],night:[.45,1.4],dawn:[.55,1],chief:[.5,.9],raid:[.6,.6],feast:[.6,.7],strike:[.6,.6],start:[.5,1],fall:[.35,1.6],win:[.3,2.2],lose:[.35,2.2]};
  // The sound of the first press on a building.
  const voices={mine:"dig",quarry:"dig",coal:"dig",paddy:"grass",shells:"gears",rounds:"gears",lab:"gears",core:"gears",power:"volt",tesla:"volt",laser:"volt",lamp:"volt",shield:"volt",camp:"furnace",relay:"cable",cannon:"steel",gun:"steel",magazine:"steel",wall:"steel",spikes:"steel"};
  const buffers=new Map(),nextAt=new Map(),busy=new Map(),heat=new Map();
  let script,active=0,drift=0;

  // The bank is only fetched by someone who opens this mode with sound on.
  function load(){
    if(script||typeof audio==="undefined"||!audio)return;
    Object.assign(spotlights,Object.fromEntries(Object.entries(dips).map(([k,v])=>["siege-"+k,v])));
    script=document.createElement("script");script.src="siege-bank.js?v=1";
    script.onerror=()=>{script.remove();script=null};
    script.onload=()=>{
      // A few sounds at a time: all of them at once would hold up a slow machine for a moment.
      const list=Object.entries(siegeSamples),some=()=>{const from=performance.now();while(list.length&&performance.now()-from<6)unpack(...list.shift());if(list.length)setTimeout(some,30)};
      const unpack=(id,data)=>{
        const pcm=new Int16Array(fromBase64(data).buffer),b=audio.createBuffer(1,pcm.length,22050),out=b.getChannelData(0);
        for(let i=0;i<pcm.length;i++)out[i]=pcm[i]/32768;
        buffers.set(id,b);delete siegeSamples[id];
      };some();
    };
    document.head.append(script);
  }
  // near: 0 to 1, how close to the middle of the view. pan: -1 left to 1 right.
  function play(id,{near=1,pan=0,rate=1,loud=1}={}){
    const cue=cues[id];if(!cue||!sound||!audio||audio.state!=="running"||!fxBus)return;
    if(!buffers.size){load();return}
    const [volume,gap,most,wander,rank]=cue,now=audio.currentTime,count=busy.get(id)||0;
    if(!buffers.has(id)||near<.04||now<(nextAt.get(id)||0)||count>=most||rank<2&&active>=(rank?18:12))return;
    nextAt.set(id,now+gap);
    // A cue that keeps repeating settles into the background.
    const h=heat.get(id),warm=h?h.v*Math.exp((h.at-now)/.8):0;heat.set(id,{v:warm+1,at:now});
    const voice=audio.createBufferSource(),gain=audio.createGain(),side=audio.createStereoPanner?.();
    voice.buffer=buffers.get(id);voice.playbackRate.value=rate*(1+wander*(++drift*.618%1*2-1));
    gain.gain.value=volume*loud*near*(rank<2?Math.max(rank?.5:.4,1/Math.sqrt(1+warm*.4)):1);
    voice.connect(gain);
    if(side){side.pan.value=Math.max(-1,Math.min(1,pan))*.7;gain.connect(side).connect(fxBus)}else gain.connect(fxBus);
    active++;busy.set(id,count+1);
    voice.onended=()=>{active--;busy.set(id,busy.get(id)-1);voice.disconnect();gain.disconnect();side?.disconnect()};
    voice.start();
    if(dips[id])makeRoom("siege-"+id,1);
  }

  const where=(s,i)=>[siege.X(i),siege.Y(i)],mark=(s,...list)=>{const e=s.fx.findLast(e=>list.includes(e.k));return e&&[e.x,e.y]};
  // ear([x,y]) turns a plot into {near, pan}. mine: the player's own yard, whose news is heard wherever the view is.
  function hear(e,v,s,ear,mine){
    const from=(spot,id,more)=>{const p=spot?ear(spot):{near:.5,pan:0};play(id,{...p,...more})};
    // News of one's own yard is never quite lost.
    const news=(spot,id,more)=>{const p=spot?ear(spot):{near:1,pan:0};play(id,{...p,near:Math.max(.45,p.near),...more})};
    if(e==="gun")from(mark(s,"trace"),"gun");
    else if(e==="laser")from(mark(s,"ray"),"laser");
    else if(e==="tesla")from(mark(s,"bolt"),"tesla");
    else if(e==="mortar"){const q=s.shells[s.shells.length-1];from(q&&[q.x,q.y],"cannon")}
    else if(e==="boom"){const b=s.fx.findLast(e=>e.k==="boom");from(b&&[b.x,b.y],"burst",b?.r>1.1?{rate:.72,loud:1.35}:{})}
    else if(e==="kill"){const d=siege.troops[v]?.size||1;from(mark(s,"puff"),"pop",{rate:1.25-.35*d,loud:d>1.2?1.8:1})}
    else if(e==="slam"){const b=s.fx.findLast(e=>e.k==="slam");from(b&&[b.x,b.y],"burst",{rate:.55,loud:1.8})}
    else if(e==="battle")from(v,"steel",{loud:1.6});
    else if(e==="hex")from(mark(s,"venom","water"),"hex");
    // Works with their own voice: {cue, i} from the rules.
    else if(e==="sound"){if(v&&cues[v.cue]){const spot=v.i>=0?where(s,v.i):null;(v.cue==="evolve"?mine?news:null:from)?.(spot,v.cue)}}
    else if(!mine)return;
    else if(e==="build")news(where(s,v),"place",s.b[v]&&siege.flat(s.b[v].k)?{rate:1.3,loud:.7}:{});
    else if(e==="ready"){const b=s.b[v];if(b&&!siege.flat(b.k))from(where(s,v),b.k==="relay"?"cable":"ready")}
    else if(e==="upgrade"){const lv=s.g.inCore(v)?s.lv:s.b[v]?.lv||1;news(where(s,v),"raise",{rate:2**((lv-2)/12)})}
    else if(e==="sell")news(where(s,v),"sell");
    else if(e==="summon")from(where(s,v),"summon");
    else if(e==="study")play("study");
    else if(e==="call")news(null,"chief");
    else if(e==="lost")v==="wall"||v==="spikes"?from(mark(s,"wreck"),"wall"):news(mark(s,"wreck"),"crumble");
    else if(e==="core")play("alarm");
    else if(e==="night")play("night");
    else if(e==="day")play("dawn");
    else if(e==="power")play(v);
  }
  // The last seconds before nightfall.
  let told=0;
  function countdown(s){
    const n=s.phase==="day"&&!s.free&&!s.over&&s.timer>0?Math.ceil(s.timer):0;
    if(n&&n<told&&n<=5)play("tick",{rate:n===1?1.5:1.1});told=n;
  }
  return {load,play,hear,countdown,select:k=>play(voices[k]||"tap"),cues:Object.keys(cues)};
})();
