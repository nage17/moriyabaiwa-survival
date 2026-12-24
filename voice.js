"use strict";
// Syllable voices for the story, built from scratch: one short sung vowel per letter, never real words.
// Measured from the author's two reference sounds: the man's open vowel rings at 700, 1200, 2750 and 3600 Hz with
// much breath in it; the woman's clear tone sits at 870 Hz, here the ringing octave above a 435 Hz voice.
const voices=(()=>{
  const rate=22050,tau=Math.PI*2;
  const people={
    a:{pitch:435,size:1.18,length:.095,tilt:1.05,breath:.05,ring:.5},
    v:{pitch:128,size:1,length:.105,tilt:.8,breath:.3,ring:0}
  };
  people.d=people.v;
  const vowels={a:[700,1200,2750],i:[290,2200,2950],u:[330,1250,2350],e:[480,1850,2550],o:[460,820,2600],n:[260,1000,2200]};
  // Kana in table order. Rows give the way a syllable starts, columns the vowel.
  const rows=[["","あいうえお"],["pop","かきくけこ"],["pop","がぎぐげご"],["hiss","さしすせそ"],["hiss","ざじずぜぞ"],["pop","たちつてと"],["pop","だぢづでど"],
    ["hum","なにぬねの"],["hiss","はひふへほ"],["pop","ばびぶべぼ"],["pop","ぱぴぷぺぽ"],["hum","まみむめも"],["","らりるれろ"],["","ぁぃぅぇぉ"]];
  const table={や:["","a"],ゆ:["","u"],よ:["","o"],ゃ:["","a"],ゅ:["","u"],ょ:["","o"],わ:["","a"],を:["","o"],ん:["hum","n"]};
  for(const [onset,row] of rows)[...row].forEach((c,i)=>table[c]=[onset,"aiueo"[i]]);
  // Which syllable a letter makes. Kanji have no reading here, so each keeps one of its own.
  function syllable(c,last){
    if(c==="ー")return ["",last||"a"];
    if("っッ".includes(c))return null;
    const code=c.codePointAt(0);
    if(code>=0x30a1&&code<=0x30f6)c=String.fromCodePoint(code-96);
    if(table[c])return table[c];
    if(!/[\p{L}\p{N}]/u.test(c))return null;
    return [["","pop","hiss","hum"][(code>>3)%4],"aiueo"[code%5]];
  }
  function grain(who,onset,vowel){
    const p=people[who],n=Math.round(rate*p.length),out=new Float32Array(n),formants=vowels[vowel].map(f=>f*p.size);
    const gain=f=>formants.reduce((sum,c,i)=>sum+[1,.62,.3][i]/(1+((f-c)/(60+c*.07))**2),.03);
    for(let h=1;h*p.pitch<5200;h++){
      const f=h*p.pitch,level=gain(f)/h**p.tilt+(h===2?p.ring*.5:0),shift=h*h*.7;
      for(let i=0;i<n;i++){
        // Each syllable leans in from slightly below its note.
        const t=i/rate,bend=t+.0018*Math.exp(-t/.02);
        out[i]+=level*Math.sin(tau*f*bend+shift);
      }
    }
    // Breath through the same mouth shape.
    let seed=who.charCodeAt(0)*977+vowel.charCodeAt(0);const noise=()=>(seed=seed*16807%2147483647)/1073741823.5-1;
    const air=new Float32Array(n);
    for(const [k,f] of formants.entries()){
      const r=Math.exp(-Math.PI*(120+f*.08)/rate),c=2*r*Math.cos(tau*f/rate);let y1=0,y2=0;
      for(let i=0;i<n;i++){const y=noise()*(1-r)+c*y1-r*r*y2;y2=y1;y1=y;air[i]+=y*[1,.8,.5][k]}
    }
    const even=a=>{const top=a.reduce((m,v)=>Math.max(m,Math.abs(v)),1e-6);for(let i=0;i<n;i++)a[i]/=top};
    even(out);even(air);
    const lead={hiss:.02,pop:.007,hum:.022}[onset]||0;
    for(let i=0;i<n;i++){
      const t=i/rate,left=p.length-t,shape=Math.min(1,left/.035)*(.55+.45*Math.exp(-t/.05));
      let sung=out[i]*Math.min(1,Math.max(0,t-(onset==="hum"?0:lead))/.008),wind=air[i]*p.breath;
      if(t<lead)onset==="hum"?sung*=.4:wind=onset==="hiss"?noise()*.3:noise()*.5*(1-t/lead);
      out[i]=(sung+wind)*shape;
    }
    even(out);return out;
  }
  const cache=new Map();
  function speak(who,c,{last,rise=1,volume=.15}={}){
    const s=people[who]&&syllable(c,last);if(!s)return last;
    const id=who+s;
    if(!cache.has(id)){const data=grain(who,...s),buffer=audio.createBuffer(1,data.length,rate);buffer.copyToChannel(data,0);cache.set(id,buffer)}
    const node=audio.createBufferSource(),level=audio.createGain();let end=node;
    node.buffer=cache.get(id);node.playbackRate.value=rise*(.96+Math.random()*.08);level.gain.value=volume;
    if(who==="v"){
      // The adviser is only ever heard over the radio, until the picture comes on.
      const low=audio.createBiquadFilter(),high=audio.createBiquadFilter();
      low.type="highpass";low.frequency.value=380;high.type="lowpass";high.frequency.value=2700;end=node.connect(low).connect(high);level.gain.value*=1.5;
    }
    end.connect(level).connect(fxBus);node.onended=()=>level.disconnect();node.start();
    return s[1]==="n"?last:s[1];
  }
  return {rate,syllable,grain,speak,people};
})();
