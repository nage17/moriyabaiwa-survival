"use strict";
// Second form of the science division fusion: a warhead that ignores the six people inside it.
// Every message they send comes out garbled and is turned into another attack.
const pleaText=[..."助けてください"],garbledText=[..."蜉ｩ縺代※縺上□縺輔＞縲"];
const morseTape=[0,0,0,1,1,1,0,0,0],morseBeats=[.95,1.3,1.65,2.45,3.25,4.05,4.95,5.3,5.65];
const pleaMarks=[.78,.54],pleaTime=3.7,pleaRadius=170;

const glyphTiles=new Map();
// Characters are thresholded onto a small grid, then outlined so they read as pixel art.
function pleaGlyph(char,safe){
  const key=char+safe;
  let art=glyphTiles.get(key);
  if(art)return art;
  const n=20,raw=document.createElement("canvas");raw.width=raw.height=n;
  const pen=raw.getContext("2d",{willReadFrequently:true});
  pen.font="bold 16px 'MS Gothic',monospace";pen.textAlign="center";pen.textBaseline="middle";pen.fillText(char,n/2,n/2+1);
  const data=pen.getImageData(0,0,n,n).data,on=(x,y)=>x>=0&&y>=0&&x<n&&y<n&&data[(y*n+x)*4+3]>105;
  art=document.createElement("canvas");art.width=art.height=n;
  const g=art.getContext("2d");
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    if(on(x,y))g.fillStyle=safe?(y<9?"#f2fffb":"#7dffee"):(y<7?"#fff3c4":y<13?"#ff9a5c":"#ff4d6d");
    else if(on(x-1,y)||on(x+1,y)||on(x,y-1)||on(x,y+1)||on(x-1,y-1)||on(x+1,y+1)||on(x-1,y+1)||on(x+1,y-1))g.fillStyle=safe?"#04303c":"#1c0414";
    else continue;
    g.fillRect(x,y,1,1);
  }
  glyphTiles.set(key,art);return art;
}
function drawGlyph(char,x,y,safe=false,size=40){
  ctx.drawImage(pleaGlyph(char,safe),Math.round(x-size/2),Math.round(y-size/2),size,size);
}

// Stepped beam with a dark rim, stable on a 6 px grid. Draws along the local x axis.
function pleaBeam(from,to,half,t,violet){
  const colors=violet?["#16051f","#6a1b9a","#c25cff","#f6e6ff"]:["#1f0410","#b3122c","#ff5a2e","#ffe9a8"];
  const step=24,shift=Math.floor(t*30);
  for(let k=0;k<4;k++){
    ctx.fillStyle=colors[k];
    const base=half*[1.18,1,.66,.3][k];
    ctx.fillRect(from,-Math.round(base),to-from,Math.round(base)*2);
    if(k===3)continue;
    for(let x=from,i=0;x<to;x+=step,i++){
      const bump=((i*7+shift*3)%5)*1.5;
      ctx.fillRect(x,-Math.round(base+bump),12,Math.round(base+bump)*2);
    }
  }
}

let echoTile;
function pleaEcho(){
  if(echoTile)return echoTile;
  const [left,w]=playerFrames.front,im=enemyArt.player.image,h=24;
  const art=document.createElement("canvas");art.height=h;art.width=Math.round(h*w/im.height);
  const g=art.getContext("2d");
  g.drawImage(im,left,0,w,im.height,0,0,art.width,h);
  g.globalCompositeOperation="source-atop";
  g.fillStyle="#d8246f";g.fillRect(0,0,art.width,h);
  for(let y=0;y<h;y+=4){g.fillStyle="#ff9cc4";g.fillRect(0,y,art.width,1)}
  // One-pixel rim, so the shape stays legible over any floor.
  const rim=document.createElement("canvas");rim.width=art.width+2;rim.height=h+2;
  const r=rim.getContext("2d");
  for(const [x,y] of [[0,1],[2,1],[1,0],[1,2]])r.drawImage(art,x,y);
  r.globalCompositeOperation="source-in";r.fillStyle="#1c0414";r.fillRect(0,0,rim.width,rim.height);
  r.globalCompositeOperation="source-over";r.drawImage(art,1,1);
  return echoTile=rim;
}

// 1: the call for help is swept across the field. Only the readable letter leaves a gap.
function castGarble(e,p,hard,add){
  let hole=0;
  pleaText.forEach((char,k)=>{
    const side=k%4,a=[Math.PI/2,Math.PI,-Math.PI/2,0][side];
    hole=k%2?Math.max(-4,Math.min(4,-hole+(Math.random()<.5?-1:1))):Math.floor(Math.random()*7)-3;
    for(let j=-13;j<=13;j++){
      const near=Math.abs(j-hole);
      if(near===1)continue;
      const x=p.x-Math.cos(a)*360-Math.sin(a)*j*39,y=p.y-Math.sin(a)*360+Math.cos(a)*j*39;
      add("glyph",x,y,a,.55+k*(hard?.66:.72),2.6,14,hard?390:335);
      const q=e.fx.at(-1);
      q.char=near?garbledText[(j+k*3+26)%garbledText.length]:char;
      q.safe=!near;
    }
  });
}

// 2: the machine records the hero and lets six echoes walk the same steps, then rewinds them.
const echoLag=.35,echoStart=.7,echoEnd=3.7;
function castEcho(e,p,hard,add){
  const turn=Math.random()*Math.PI/3;
  e.tape={x:p.x,y:p.y,t:0,log:[],turn,hard,step:0,stop:false};
  for(let k=0;k<6;k++){
    add("echo",p.x,p.y,turn+k*Math.PI/3,echoStart,echoEnd+.75,15);
    e.fx.at(-1).id=k;
  }
}
function tickTape(e,p,dt){
  const tape=e.tape;
  if(!tape)return;
  tape.t+=dt;
  while(tape.log.length/2<=tape.t*20&&tape.log.length<200)tape.log.push(p.x-tape.x,p.y-tape.y);
  const echoes=e.fx.filter(q=>q.kind==="echo");
  const at=Math.max(0,Math.min(tape.log.length/2-1,Math.floor((tape.t-echoLag)*20)))*2;
  if(tape.t<echoStart+echoEnd){
    for(const q of echoes){
      const u=160+tape.log[at],v=tape.log[at+1],a=q.a;
      q.x=tape.x+u*Math.cos(a)-v*Math.sin(a);q.y=tape.y+u*Math.sin(a)+v*Math.cos(a);
    }
    const beat=tape.hard?.5:.6;
    if(tape.t>echoStart+tape.step*beat&&tape.t<echoStart+echoEnd-.5){
      tape.step++;
      const wait=.6;
      for(const q of echoes)e.fx.push({kind:"mine",echo:true,x:q.x,y:q.y,a:0,t:-wait,life:.34,r:60,speed:0,bend:0,face:q.id%5});
      // One echo at a time calls out towards the hero.
      const q=echoes[tape.step%6];
      if(q)for(let j=-1;j<=1;j++)e.fx.push({kind:"face",x:q.x,y:q.y,a:Math.atan2(p.y-q.y,p.x-q.x)+j*.3,t:-.35,life:2.4,r:10,speed:250,bend:0,face:(tape.step+j+5)%5});
      sample("click",.2,.08,.7+tape.step*.08);
    }
  }else if(!tape.stop){
    tape.stop=true;
    sample("cut",.3,.1,.7);
    for(const q of echoes){
      const a=Math.atan2(p.y-q.y,p.x-q.x),len=Math.hypot(p.x-q.x,p.y-q.y)+130;
      e.fx.push({kind:"rewind",x:q.x,y:q.y,a,t:-.75,life:.3,r:15,speed:0,bend:0,len,face:1});
      q.life=0;
    }
    e.tape=null;
  }
}

// 4: one neutron splits one nucleus. Each split feeds the next generation.
const neutronTime=.46;
function castChain(e,p,hard){
  for(let wave=0;wave<2;wave++){
    const turn=Math.random()*6.28,count=hard?17:15,atoms=[];
    for(let k=0;k<count;k++){
      const a=turn+k*2.4,r=78*Math.sqrt(k+.35);
      atoms.push({x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r});
    }
    const near=(o,list)=>list.reduce((m,n)=>Math.hypot(n.x-o.x,n.y-o.y)<Math.hypot(m.x-o.x,m.y-o.y)?n:m);
    const first=near(e,atoms),open=1.15+wave*2.05;
    Object.assign(first,{at:open,sx:e.x,sy:e.y});
    let lit=[first],rest=atoms.filter(n=>n!==first);
    while(rest.length){
      const next=[];
      for(const from of lit)for(let k=0;k<2&&rest.length;k++){
        const to=near(from,rest);
        rest=rest.filter(n=>n!==to);
        Object.assign(to,{at:from.at+neutronTime,sx:from.x,sy:from.y});next.push(to);
      }
      lit=next;
    }
    for(const n of atoms){
      e.fx.push({kind:"atom",x:n.x,y:n.y,sx:n.sx,sy:n.sy,a:0,t:-n.at,show:1.15+(n.at-open),life:.36,r:hard?70:66,speed:0,bend:0,face:0});
      const a=Math.random()*6.28;
      for(let j=0;j<3;j++)e.fx.push({kind:"spark",x:n.x,y:n.y,a:a+j*2*Math.PI/3,t:-n.at-.05,life:2,r:8,speed:hard?270:240,bend:0,face:1});
    }
  }
}
const atomArt=[0,1].map(hot=>{
  const art=document.createElement("canvas");art.width=art.height=17;
  const g=art.getContext("2d"),dot=(x,y,c,w=1)=>{g.fillStyle=c;g.fillRect(x,y,w,w)};
  for(let j=0;j<40;j++){
    const a=j*Math.PI/20,u=7.4*Math.cos(a),v=2.8*Math.sin(a);
    for(const s of [-1,1])dot(Math.round(8+(u-s*v)*.72),Math.round(8+(s*u+v)*.72),hot?"#ffcf69":"#7a8f5a");
  }
  for(const [x,y,c] of [[6,6,1],[9,6,0],[5,9,0],[8,9,1],[7,7,0]]){dot(x-1,y-1,"#160b12",5);dot(x,y,c?hot?"#ff5a2e":"#5f7a3a":hot?"#fff1b8":"#c9d68a",3)}
  return art;
});
function drawAtom(q){
  if(q.t>=0)return blastArt.draw("fire",0,0,q.r*1.08,q.t/q.life);
  const near=q.t>-neutronTime;
  ctx.drawImage(atomArt[near&&Math.floor(q.t*16)%2?1:0],-25,-25,51,51);
  if(!near){pixelRing(0,0,q.r,"#8fa35c55",2);return}
  const f=1+q.t/neutronTime,x=(q.sx-q.x)*(1-f),y=(q.sy-q.y)*(1-f);
  pixelRing(0,0,q.r,"#ff7250",3);
  pixelLine(q.sx-q.x,q.sy-q.y,x,y,"#ffcf6966",3);
  plot(x,y,17,17,"#1c0414");plot(x,y,11,11,"#7dffee");plot(x,y,5,5,"#ffffff");
}

// 5: three short, three long, three short.
function castMorse(e,p,hard,add){
  const turn=Math.random()*Math.PI;
  morseTape.forEach((long,k)=>{
    if(long){
      add("cross",p.x,p.y,turn+(k-3)*Math.PI/3,morseBeats[k],.4,24);
      Object.assign(e.fx.at(-1),{lock:.72,beat:k});
    }else{
      add("mine",p.x,p.y,0,morseBeats[k],.32,72);
      Object.assign(e.fx.at(-1),{lock:.62,beat:k});
      const n=hard?14:12,a=Math.random()*6.28;
      for(let j=0;j<n;j++){add("spark",e.x,e.y,a+j*2*Math.PI/n,morseBeats[k],2.6,8,235);Object.assign(e.fx.at(-1),{lock:.05,home:true})}
    }
  });
}

// At 78% and 54% health one readable voice asks to abort. Reaching it stops the volley,
// and the machine answers by shutting the eye of whoever spoke.
function startPlea(e,p){
  e.pleas=(e.pleas||0)+1;
  e.fx.length=0;e.tape=null;
  const alive=[0,1,2,3,4,5].filter(k=>!e.freed?.includes(k));
  e.plea={t:0,x:p.x,y:p.y,turn:Math.random()*6.28,spin:Math.random()<.5?1:-1,real:alive[Math.floor(Math.random()*alive.length)],alive,broken:[]};
  announce("中止要請を傍受　／　読める声へ",1.1);
  sample("shock",.35,.1,1.2);
}
function pleaSpot(s,k){
  const a=s.turn+k*Math.PI/3+s.spin*s.t*.42,r=pleaRadius*Math.min(1,s.t/.7);
  return {x:s.x+r*Math.cos(a),y:s.y+r*Math.sin(a)};
}
function tickPlea(e,p,dt){
  const s=e.plea;
  s.t+=dt;
  e.x+=(s.x-e.x)*Math.min(1,dt*3);e.y+=(s.y-e.y)*Math.min(1,dt*3);
  if(s.t<.8)return;
  for(const k of s.alive){
    if(s.broken.includes(k))continue;
    const spot=pleaSpot(s,k);
    for(const hero of [run.player,run.partner]){
      if(!hero||hero.hp<=0||Math.hypot(hero.x-spot.x,hero.y-spot.y)>40)continue;
      if(k===s.real){
        (e.freed??=[]).push(k);
        e.fx.length=0;e.plea=null;e.fire=1.5;e.beat=1.5;
        e.thanks={x:spot.x,y:spot.y,t:0,id:k};
        announce("中止要請・却下　／　発信者の眼を閉鎖",1.8);
        sample("level",.3);
        return;
      }
      s.broken.push(k);
      e.fx.push({kind:"mine",x:spot.x,y:spot.y,a:0,t:-.12,life:.34,r:84,speed:0,bend:0,face:k%5});
      break;
    }
  }
  if(s.t<pleaTime)return;
  // Nobody answered. Every remaining mouth opens towards the middle.
  for(const k of s.alive){
    const spot=pleaSpot(s,k),a=Math.atan2(p.y-spot.y,p.x-spot.x);
    e.fx.push({kind:"gun",x:spot.x-Math.cos(a)*90,y:spot.y-Math.sin(a)*90,a,t:-1-(k%3)*.55,life:.5,r:62,speed:0,bend:0,face:k%5,len:1300,fixed:true,
      faces:Array.from({length:40},()=>({id:Math.floor(Math.random()*5),x:Math.random(),y:Math.random()*2-1}))});
  }
  e.plea=null;e.fire=3;
  announce("応答なし　／　自動執行",1.6);
  sample("shock",.45);
}
function drawPlea(e){
  const s=e.plea,t=s.t,fade=Math.min(1,t/.5);
  const pulse=Math.floor(t*6)%2;
  pixelRing(s.x,s.y,Math.round(pleaRadius*Math.min(1,t/.7)),"#5b1b54",3);
  const left=Math.max(0,1-(t-.8)/(pleaTime-.8));
  for(let j=0;j<48;j++)if(j/48<left){
    const a=j*Math.PI/24-Math.PI/2;
    plot(s.x+58*Math.cos(a),s.y+58*Math.sin(a),6,6,left<.3&&pulse?"#ff4d6d":"#ffcf69");
  }
  for(const k of s.alive){
    if(s.broken.includes(k))continue;
    const {x,y}=pleaSpot(s,k),real=k===s.real;
    ctx.globalAlpha=fade;
    signalFace(k,x,y,30);
    if(t<.8)continue;
    // Speech balloon: garbled letters churn, the real one spells the plea.
    const w=real?134:118,top=y-78,n=Math.floor(t*5);
    plot(x,top,w+8,44,"#120716");plot(x,top,w,36,real?"#0b3b46":"#3a1030");
    plot(x,top+26,14,10,"#120716");plot(x,top+22,8,8,real?"#0b3b46":"#3a1030");
    for(let j=0;j<4;j++)drawGlyph(real?pleaText[j]:garbledText[(n+j*3+k)%garbledText.length],x-45+j*30,top,real,40);
  }
  ctx.globalAlpha=1;
}
function drawThanks(s){
  const u=s.t/1.5;
  ctx.globalAlpha=Math.max(0,1-u);
  signalFace(s.id,s.x,s.y-90*u,30);
  for(let j=0;j<18;j++){
    const a=j*2.4,d=20+u*(70+j*7);
    plot(s.x+Math.cos(a)*d,s.y-90*u+Math.sin(a)*d,j%3?4:8,j%3?4:8,j%2?"#7dffee":"#f2fffb");
  }
  ctx.globalAlpha=1;
}
// Paper tape over the machine: the rhythm can be read before it lands.
function drawMorse(e){
  const now=morseTape.findIndex((_,k)=>e.fx.some(q=>q.beat===k&&q.t<0));
  if(now<0)return;
  const x=e.x-117,y=e.y-205;
  plot(e.x,y,258,36,"#1a0d12");plot(e.x,y,250,28,"#e9d9ae");plot(e.x,y-11,250,2,"#b89f6a");plot(e.x,y+11,250,2,"#b89f6a");
  let u=x;
  morseTape.forEach((long,k)=>{
    const w=long?36:14;
    plot(u+w/2,y,w,10,k<now?"#b9a77c":k===now?"#e02038":"#2b1a1f");
    u+=w+9;
  });
}
