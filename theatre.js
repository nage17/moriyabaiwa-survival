"use strict";
// Stage hands for the story: living pictures on a 320x136 grid, portraits, room sounds and one small tune.
const theatre=(()=>{
  const W=320,H=136,tau=Math.PI*2;
  const calm=matchMedia("(prefers-reduced-motion: reduce)");
  const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  const grid=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");g.imageSmoothingEnabled=false;return [c,g]};
  const [stage,b]=grid(W,H),[before,old]=grid(W,H),[mask,cut]=grid(W,H);
  const pictures={};
  const load=name=>{
    if(!pictures[name]){const img=pictures[name]=new Image();img.src=name+".png"}
    return pictures[name];
  };
  let screen,brush,timer=0,last=0,t=0,scene,cue="",cueAt=0,cues=new Set(),change=9,jolt=0,thanked=-1,cameraX=160,focus=160;

  // --- brushes ----------------------------------------------------------------
  const px=(x,y,w,h,color,alpha=1)=>{b.globalAlpha=alpha;b.fillStyle=color;b.fillRect(Math.round(x),Math.round(y),w,h)};
  // Dithered light, baked once per size and colour.
  const halos=new Map();
  function halo(x,y,r,color,alpha=1){
    const key=r+color;
    if(!halos.has(key)){
      const [c,g]=grid(2*r,2*r);g.fillStyle=color;
      for(let v=0;v<2*r;v++)for(let u=0;u<2*r;u++){
        const q=1-Math.hypot(u-r,v-r)/r+(bayer[v%4*4+u%4]/16-.5)*.2;
        if(q>.1){g.globalAlpha=q>.72?.5:q>.4?.3:.15;g.fillRect(u,v,1,1)}
      }
      halos.set(key,c);
    }
    b.globalAlpha=Math.max(0,alpha);b.drawImage(halos.get(key),Math.round(x-r),Math.round(y-r));b.globalAlpha=1;
  }
  const roll=n=>{const v=Math.sin(n*127.1+3.7)*43758.5453;return v-Math.floor(v)};
  const wave=(speed,shift=0)=>.5+.5*Math.sin(t*speed+shift);
  const flicker=(shift=0)=>.75+.15*Math.sin(t*9+shift)+.1*Math.sin(t*23+shift*3);
  const span=(from,time)=>Math.max(0,Math.min(1,(t-cueAt-from)/time));
  function snow(count,slant=6,color="#f4fbff",fast=1){
    for(let i=0;i<count;i++){
      const deep=1+i%3,y=(roll(i)*H+t*(7+deep*5)*fast)%H,x=((roll(i+500)*W+t*slant*deep+Math.sin(t+i)*3)%W+W)%W;
      px(x,y,deep===3?2:1,deep===3?2:1,color,.4+deep*.2);
    }
  }
  function steam(x,y,count,high,color="#ffffff",wide=8){
    for(let i=0;i<count;i++){
      const u=(t*.22+i/count)%1,r=2+Math.round(u*5);
      px(x+Math.sin(i*2.3+t*.8+u*4)*wide*(.3+u)-r/2,y-u*high,r,r,color,.42*(1-u)*Math.min(1,u*6));
    }
  }
  function embers(count,left=0,right=W,color="#ff9a4a"){
    for(let i=0;i<count;i++){
      const u=(t*(.06+roll(i)*.08)+roll(i+40))%1;
      px(left+roll(i+80)*(right-left)+Math.sin(t*1.4+i)*5,H-u*H,1+i%2,1+i%2,color,(1-u)*(.5+.5*Math.sin(t*6+i)));
    }
  }
  const digits={1:"010110010010111",2:"111001111100111",7:"111001010010010"};
  function number(text,x,y,size,color,tilt){
    [...text].forEach((d,k)=>[...digits[d]].forEach((on,i)=>{
      if(on==="1")px(x+(k*4+i%3)*size,y+Math.floor(i/3)*size+(k*4+i%3)*size*tilt,size,size,color);
    }));
  }

  // --- the pictures, each with something that never stands still ----------------
  const square={lamps:[[30,77],[190,77],[290,77]],windows:Array.from({length:46},(_,i)=>[4+roll(i)*312,80+roll(i+90)*20])};
  const live={
    1(){
      // The square loses its lamps one after another, or stays dark.
      const out=cue==="lights"?t-cueAt:99;
      square.windows.forEach(([x,y],i)=>{if(out<.7+i*.045)px(x,y,2,3,"#ffcf7a",.9)});
      square.lamps.forEach(([x,y],i)=>{
        const off=1.3+i*.55,on=out<off-.35||out<off&&Math.sin(out*60)>0;
        if(on){halo(x,y,34,"#ffc861",.95);px(x-5,y-3,4,6,"#fff3c4");px(x+4,y-3,4,6,"#fff3c4");px(x-22,y+38,44,1,"#ffc861",.4)}
        if(cue==="lights"&&out>off)once("lamp"+i,()=>hit("lamp"));
      });
      if(scene.note==="dawn"){b.globalCompositeOperation="screen";px(0,0,W,H,"#6d5a72",.35+.2*span(0,3));b.globalCompositeOperation="source-over";halo(214,104,90,"#ffd9a0",.8)}
      px(239,42,1,4,"#e6ac65",t%2<1?1:.4);snow(56,5,"#f0d8d4",.7);
    },
    2(){
      halo(166,82,50,"#ffe3a0",.5*flicker());px(163,80,6,5,"#fffbe6",flicker());
      for(let i=0;i<9;i++){const u=(t*.16+i/9)%1;px(172-u*76,52-u*32,3+Math.round(u*9),3+Math.round(u*8),"#8ba6c0",.5*(1-u))}
      snow(90,-26);
    },
    3(){
      // Light shafts sway, the serpent watches, and the telescope blinks.
      for(let i=0;i<4;i++){const x=30+i*76+Math.sin(t*.25+i)*14;for(let y=0;y<H;y+=4)px(x-y*.32,y,16,4,"#7ff0e2",.05*(1+wave(.6,i)))}
      halo(150,98,46,"#ffc861",.35*flicker());
      if(cue==="heart"){
        const beat=(t-cueAt)%1.1,k=Math.max(0,1-beat*3)+Math.max(0,1-Math.abs(beat-.28)*5)*.6;
        for(let i=0;i<6;i++){const x=118+i*13;halo(x,122,16,"#ff5a5a",k);px(x-1,121,3,3,"#ffb3a0",.4+.6*k)}
        beats(Math.floor((t-cueAt)/1.1));
      }
      px(241,92,4,4,"#ffffff",wave(3));halo(243,94,14,"#7dffee",.5*wave(3));
      if(t%5.2>.2)px(250,57,3,2,"#ff7a6a");else px(249,55,5,5,"#0a2b3a");
      for(let i=0;i<26;i++){const u=(t*(.05+roll(i)*.05)+roll(i+9))%1;px(roll(i+30)*W+Math.sin(t+i)*4,H-u*H,1+i%2,1+i%2,"#b7f5ee",.6*(1-u))}
    },
    4(){
      halo(160,42,72,"#ffb85a",.45*flicker());
      for(let i=0;i<5;i++){const x=56+i*58-10;halo(x-20,40,20,"#ffb85a",.3*flicker(i))}
      for(let i=0;i<24;i++)px((roll(i)*W+t*3*(1+i%3))%W,roll(i+7)*96+Math.sin(t*.7+i)*5,1,1,"#ffe0a0",.25+.5*wave(2,i));
    },
    5(){
      // Rows of the aurora slide past each other.
      const img=load("story-5");
      for(let y=4;y<50;y+=2){const d=Math.round(Math.sin(t*.9+y*.16)*2.4);if(d)b.drawImage(img,3,y,W-6,2,3+d,y,W-6,2)}
      for(let i=0;i<14;i++)px(roll(i)*W,roll(i+60)*36,1,1,"#ffffff",wave(2.4,i*2));
      halo(160,94,38,"#ffbf63",.4*flicker());snow(80,8);
    },
    6(){
      for(let i=0;i<16;i++){const k=i%8,low=i>7,x=6+k*40+(low?14:0)+(low?15:12),y=low?82:50;halo(x,y,low?20:15,"#ff8a3a",.25+.6*wave(1.8,i*1.3)**2)}
      for(let i=0;i<6;i++){px(136+i*9,117,5,5,"#0d0916");px(136+i*9,117,5,5,"#7dffee",.25+.75*wave(2.6,-i*.8))}
      embers(34);
    },
    7(){
      const img=load("story-7");
      for(let i=0;i<13;i++){
        const y=Math.round(70+i*i*.42),h=Math.max(2,Math.round(.84*i+1)),d=Math.round(Math.sin(t*1.3+i*.7)*(1+i*.16));
        if(d&&y+h<=H)b.drawImage(img,4,y,W-8,h,4+d,y,W-8,h);
      }
      halo(160,50,104,"#ffb85a",.4*flicker());halo(160,50,30,"#fff0b8",.7*flicker(2));
      steam(160,60,18,56,"#fff2d8",26);embers(18,60,260,"#ffd98a");
      if(cue==="walk")walk();
    },
    8(){
      halo(214,72,80,"#fff6d8",.35+.15*wave(.7));steam(154,104,9,50);steam(170,104,9,56);steam(182,104,7,44);
      const img=load("story-8");
      for(let i=0;i<12;i++){const up=wave(2.2,i*1.9)>.72?1:0;if(up)b.drawImage(img,198+i*9,103,9,22,198+i*9,102,9,22)}
      for(let i=0;i<20;i++)px(roll(i)*W,108+roll(i+50)*26,1,1,"#ffffff",wave(3,i*2.2)**3);
      // Six small lights go home.
      if(thanked>=0)for(let i=0;i<6;i++){
        const k=Math.min(1,(t-thanked)/9),x=120+i*18+Math.sin(t*.9+i*1.7)*8,y=96-k*(72+i*4)+Math.sin(t*1.3+i)*3;
        halo(x,y,13,"#ff9a3a",1-k*.4);px(x-2,y-2,5,5,"#ffc83f",1-k*.4);px(x-1,y-1,3,3,"#ffffff",1-k*.3);
      }
    },
    9(){
      halo(44,38,88,"#ffb85a",.35*flicker());halo(44,38,24,"#fff3c4",.5*flicker(1));
      steam(276,84,5,30,"#fffdf2",5);
      const note=scene.note;
      if(note==="map")return map();
      if(note?.[0]!=="d")return;
      // The right-hand page belongs to today's sketch. The pen reaches it from the top.
      const k=calm.matches?1:Math.min(1,Math.max(0,(t-.5)/2.6)),n=note.slice(1)-1,ink=load("story-notes");
      b.globalAlpha=1;b.fillStyle="#efe1bd";b.beginPath();b.moveTo(163,28);b.lineTo(230,24);b.lineTo(234,114);b.lineTo(163,116);b.fill();
      if(!ink.complete||!k)return;
      const rows=Math.ceil(64*k);
      b.drawImage(ink,n*60,0,60,rows-1,168,38,60,rows-1);
      const part=(t*3)%1;if(k<1){b.drawImage(ink,n*60,rows-1,60*part,1,168,37+rows,60*part,1);const x=168+60*part,y=37+rows;for(let j=0;j<16;j++)px(x+j*.6,y-j,2,1,j<3?"#1a1420":"#a8352e")}
    },
    10(){
      halo(120,30,90,"#ffd08a",.25*flicker());
      if(scene.note==="17")number("17",198,46,5,"#6d2b28",.19);else number("2",208,48,5,"#6d2b28",.19);
      snow(64,10);
    },
    11(){
      const d=Math.sin(t*1.1)*5;halo(160+d,30,92,"#ffb85a",.32*flicker());px(158+d,24,5,4,"#fff3c4");
      for(let i=0;i<20;i++)px(roll(i)*W+Math.sin(t*.4+i)*6,(roll(i+5)*96+t*2)%96,1,1,"#ffe0a0",.4*wave(1.5,i));
    },
    12(){
      for(let i=0;i<9;i++){
        const u=(t*(.25+roll(i)*.2)+roll(i+3))%1,x=20+roll(i+20)*280,y=96+roll(i+40)*34,r=1+Math.round(u*4);
        if(u<.9)px(x-r,y-r,2*r,Math.max(1,r),"#c8f070",.7);else px(x-6,y-2,12,1,"#eaffb0",.7);
      }
      for(let i=0;i<12;i++){const x=(roll(i)*W+t*6)%(W+60)-50;px(x,70+roll(i+2)*44,46,2+i%3,"#a9c878",.09+.05*wave(.8,i))}
      halo(165,56,70,"#c8e07a",.2+.1*wave(1.2));
    },
    13(){
      const lost=cue==="cut"?t-cueAt:0,rows=lost?99:Math.min(8,1+t*3);
      for(let i=0;i<8;i++){
        const y=21+i*9;
        if(i>=rows)px(62,y-2,196,9,"#0a211f");
        else if(!lost&&i===Math.floor(t*5)%8)px(62,y-2,196,9,"#7dffee",.18);
      }
      // The same signature, eight times.
      if(!lost&&t>2.8)for(let i=0;i<8;i++)px(190,20+i*9,62,7,"#ff5a3c",.35+.3*wave(4));
      px(58,16+(t*40)%78,204,2,"#b9fff2",.12);
      if(lost){
        for(let y=16;y<94;y+=2)px(58,y,204,2,"#0a211f",Math.min(1,lost*4));
        if(lost<.9)for(let i=0;i<220;i++)px(58+Math.random()*202,16+Math.random()*76,3,1,"#b9fff2",.7*(1-lost));
        else px(160-60*Math.max(0,1.3-lost),54,Math.max(0,120*(1.3-lost)),1,"#ffffff");
        if(lost>1.6&&t%1<.5)px(66,22,5,7,"#7dffee");
      }
      px(27,85,6,6,"#ffb09a",.3+.7*wave(3));
    },
    14(){steam(154,84,8,34,"#fffaf0",6);halo(154,92,44,"#ffc878",.35*flicker());snow(84,5)},
    15(){
      halo(160,10,120,"#ffb85a",.28*flicker());
      const n=Math.min(15,Math.floor((t-.4)*7));
      for(let i=Math.max(0,n);i<15;i++){const x=22+i%5*57,y=7+Math.floor(i/5)*33;px(x-1,y-1,50,32,"#150e18",.88)}
      if(n>=0&&n<15)once("card"+n,()=>hit("card"));
      embers(10,0,W,"#ffd98a");
    },
    16(){halo(158,78,96,"#ffd9a0",.35+.1*wave(1));steam(158,56,10,46,"#fffaf0",9);for(let i=0;i<16;i++)px(roll(i)*W,roll(i+8)*80,1,1,"#ffe9c4",.6*wave(1.4,i*2))},
    17(){
      const hot=cue==="ignite",k=hot?.5+.5*Math.sin((t-cueAt)*3.2-1.5):0;
      if(hot){
        // The seams glow before anything else moves.
        b.globalCompositeOperation="multiply";px(0,0,W,H,"#ff5a3c",.25+.45*k);b.globalCompositeOperation="source-over";
        px(88,79,144,2,"#ffd34f",.5+.5*k);halo(160,84,100,"#ff7a3a",.4+.6*k);
        for(const x of [14,48,272,306]){halo(x,20,26,"#ff3a2e",k);px(x-2,18,5,4,"#ffd0b0",.3+.7*k)}
        for(let i=0;i<8;i++){const u=(t*.9+i/8)%1,s=i%2?1:-1;px(160+s*(74+u*70),80-u*14,4+u*10,3+u*7,"#ffe9d0",.55*(1-u))}
        embers(40,60,260);
      }else steam(160,34,5,26,"#cbbdb4",40);
    }
  };
  // The researcher leaves the coat behind and walks into the steam. Only a small figure, seen from behind.
  function walk(){
    const k=span(.5,3.4),y=122-k*46,s=1-.62*k,x=160+Math.sin(k*9)*1.5,step=Math.sin(t*7)>0;
    const part=(dx,dy,w,h,color)=>px(x+dx*s,y+dy*s,Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s)),color,1-span(3.1,.8));
    part(-5,-14,4,step?14:12,"#1a1826");part(1,-14,4,step?12:14,"#1a1826");
    part(-7,-31,14,19,"#2c3044");part(-7,-31,2,19,"#e6a05a");part(-9,-30,3,14,"#232638");part(6,-30,3,14,"#232638");
    part(-4,-40,8,9,"#14121c");part(-4,-40,2,9,"#c98645");
    px(98,122,22,4,"#c3c8dc");px(100,119,18,4,"#eef0f8");px(108,120,1,5,"#a9aecb");
    if(t-cueAt>4.1)once("lid",()=>{turn(17,"");jolt=.5;hit("lid")});
  }
  // The last weapon comes apart grain by grain. The author's drawing keeps its own fine lines,
  // so it goes straight onto the sharper front canvas instead of the 320-pixel stage.
  function burst(g,x,y,unit){
    const img=onigiri.drawing,since=t-1.3,n=48,size=92,left=(114-x)*unit,top=(30-y)*unit,cell=size/n*unit,cut=1024/n;
    if(!img.complete||!img.naturalWidth)return;
    g.imageSmoothingEnabled=true;g.globalAlpha=Math.min(1,t*2);
    const glow=g.createRadialGradient(left+size/2*unit,top+size/2*unit,0,left+size/2*unit,top+size/2*unit,62*unit);
    glow.addColorStop(0,"rgba(255,222,150,.85)");glow.addColorStop(.6,"rgba(255,206,120,.5)");glow.addColorStop(1,"rgba(255,206,120,0)");
    g.fillStyle=glow;g.fillRect(left-20*unit,top-20*unit,(size+40)*unit,(size+40)*unit);
    if(since<=0||calm.matches){g.drawImage(img,left,top,size*unit,size*unit);g.globalAlpha=1;return}
    once("melt",()=>hit("melt"));
    for(let v=0;v<n;v++)for(let u=0;u<n;u++){
      const r=roll(u*31+v*7),k=(since-v*.03-r*1.2)*.6;
      if(k>=1)continue;
      const f=Math.max(0,k);g.globalAlpha=1-f;
      g.drawImage(img,u*cut,v*cut,cut,cut,left+u*cell+Math.sin(r*40+f*6)*f*26*unit,top+v*cell-f*(50+r*50)*unit,cell+.6,cell+.6);
    }
    g.globalAlpha=1;
  }
  // Sixteen loose pages find their places, then a line shows the way down.
  function map(){
    for(let y=22;y<118;y+=2)px(88,y,146,2,"#1a1016",.82);
    for(let i=0;i<16;i++){
      const u=calm.matches?1:Math.min(1,Math.max(0,(t-.3-i*.13)/.7)),k=1-(1-u)**3,c=i%4,r=i>>2,side=i%2?1:-1;
      if(!u)continue;
      const x=103+c*29+side*(1-k)*190,y=24+r*23-(1-k)*(40-r*30);
      px(x,y,28,22,["#e9d7ab","#dcc695","#f1e4c1"][i%3]);px(x,y+21,28,1,"#a48a68");px(x+27,y,1,22,"#a48a68");
      if(k<.98)for(let j=0;j<4;j++)px(x+4,y+4+j*4,18-j*3,1,"#6b5560");
      else once("page"+i,()=>hit("card"));
    }
    const line=t-3;if(line<0&&!calm.matches)return;
    // Square above, furnace straight below.
    for(const [x,h] of [[128,9],[138,14],[148,20],[158,12],[178,17]]){px(x,46-h,6,h,"#6b5560");px(x+2,42-h,2,4,"#6b5560")}
    px(110,46,102,1,"#3a2c3c");for(let j=0;j<Math.min(40,line*26);j++)if(j%4<2)px(160,48+j,2,1,"#b6332b");
    if(line>1.5||calm.matches){halo(161,98,22,"#ff8a3a",.6+.4*wave(4));px(150,94,23,11,"#3a2c3c");px(152,96,19,7,"#d9482b");px(157,97,9,5,"#ffd34f",.5+.5*wave(4));once("found",()=>hit("lamp"))}
  }

  // --- running the show ---------------------------------------------------------
  function once(id,run){if(!cues.has(id)){cues.add(id);if(t>.1)run()}}
  function turn(picture,note){
    old.globalAlpha=1;old.drawImage(stage,0,0);
    scene={picture,note};change=0;t=0;cueAt=0;cue="";cues=new Set();thanked=-1;
    load("story-"+picture);room(picture,note);
  }
  function paint(){
    const img=load("story-"+scene.picture);
    b.globalAlpha=1;b.globalCompositeOperation="source-over";
    if(!img.complete||!img.naturalWidth){b.fillStyle="#07050c";b.fillRect(0,0,W,H);return false}
    b.drawImage(img,0,0);live[scene.picture]?.();b.globalAlpha=1;
    if(change<.6&&!calm.matches){
      // Old picture leaves through a dither, sixteen steps.
      const level=Math.floor(change/.6*16);
      cut.globalCompositeOperation="copy";cut.drawImage(before,0,0);cut.globalCompositeOperation="destination-out";
      cut.fillStyle="#000";bayer.forEach((v,i)=>{if(v<level)for(let y=i>>2;y<H;y+=4)for(let x=i%4;x<W;x+=4)cut.fillRect(x,y,1,1)});
      b.drawImage(mask,0,0);
    }
    return true;
  }
  function tick(now){
    timer=requestAnimationFrame(tick);
    if(now-last<38)return;
    const dt=Math.min(.1,(now-last)/1000);last=now;
    const box=screen.parentElement,vw=box.clientWidth,vh=box.clientHeight;
    if(!vw||!vh)return;
    if(paint()){t+=dt;change+=dt}
    jolt=Math.max(0,jolt-dt);
    const zoom=Math.max(vw/W,vh/H)*1.05,w=Math.min(W,Math.ceil(vw/zoom)),h=Math.min(H,Math.ceil(vh/zoom));
    const fine=scene.note==="burst"?Math.max(1,Math.min(6,Math.round(zoom*(devicePixelRatio||1)))):1;
    if(screen.width!==w*fine||screen.height!==h*fine){screen.width=w*fine;screen.height=h*fine}
    // The camera leans toward whoever matters and never quite stops.
    cameraX+=(focus-cameraX)*Math.min(1,dt*1.1);
    const sway=calm.matches?0:Math.sin(now/5200)*Math.min(16,(W-w)/2),shake=jolt&&!calm.matches?Math.round(Math.sin(now/18)*jolt*7):0;
    const x=Math.round(Math.max(0,Math.min(W-w,cameraX-w/2+sway))),y=Math.round((H-h)*.6);
    brush.imageSmoothingEnabled=false;brush.fillStyle="#07050c";brush.fillRect(0,0,w*fine,h*fine);
    brush.drawImage(stage,x,y,w,h,0,shake*fine,w*fine,h*fine);
    if(scene.note==="burst")burst(brush,x,y,fine);
    if(portrait)face(now);
  }

  // --- portraits ------------------------------------------------------------------
  let portrait;
  const moods={calm:[0,1,2],sad:[3,4,5],shock:[6,7,2],glad:[8,9,8]};
  function face(now){
    const {canvas,who,mood,since,talking}=portrait,g=canvas.getContext("2d"),talk=talking()&&!calm.matches;
    g.clearRect(0,0,80,88);
    if(who==="a"){
      const [rest,open,blink]=moods[mood]||moods.calm,sheet=load("face-momo");
      const frame=talk&&now%230<120?open:!talk&&now%3900<130?blink:rest;
      if(sheet.complete)g.drawImage(sheet,frame*80,0,80,88,0,talk&&now%460<120?1:0,80,88);
      return;
    }
    const age=(now-since)/1000;
    if(who==="v"){
      g.fillStyle="#0d1a1c";g.fillRect(0,0,80,88);
      for(let i=0;i<150;i++){g.fillStyle=i%6?"#17383a":"#4c9a8f";g.fillRect(Math.random()*80,Math.random()*88,2,1)}
      g.fillStyle="#7dffee";
      for(let i=0;i<36;i++){const h=talk?1+Math.abs(Math.sin(i*.9+now/70)*Math.sin(i*.31+now/190))*17:1+Math.abs(Math.sin(i*.5+now/600))*1.6;g.fillRect(4+i*2,44-h,1,h*2)}
      g.fillStyle="#0d1a1c66";for(let y=0;y<88;y+=4)g.fillRect(0,y,80,1);
      return;
    }
    // Static in front of the photograph while the line opens. The photograph itself is never touched.
    if(age<.9&&!calm.matches){
      g.globalAlpha=Math.min(1,(.9-age)*2.2);g.fillStyle="#0d1a1c";g.fillRect(0,0,80,88);
      for(let i=0;i<420;i++){g.fillStyle=i%3?"#4c9a8f":"#c8fff4";g.fillRect(Math.random()*80,Math.random()*88,3,1)}
      g.globalAlpha=1;
    }
  }
  function speak(canvas,who,mood,talking){
    if(!canvas){portrait=null;return}
    portrait={canvas,who,mood,talking,since:portrait?.who===who?portrait.since:performance.now()};
  }

  // --- sound: everything is made on the spot -----------------------------------------
  const audible=()=>audio&&sound&&fxBus&&audio.state==="running";
  let hiss,nodes=[],roomTimer,roomKind="",song=0;
  function noise(){
    if(!hiss){hiss=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate);const d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
    const s=audio.createBufferSource();s.buffer=hiss;s.loop=true;return s;
  }
  function pluck(freq,length,volume,type="sine",out=fxBus,to){
    const o=audio.createOscillator(),g=audio.createGain(),at=audio.currentTime;
    o.type=type;o.frequency.setValueAtTime(freq,at);if(to)o.frequency.exponentialRampToValueAtTime(to,at+length);
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(volume,at+.008);g.gain.exponentialRampToValueAtTime(.0001,at+length);
    o.connect(g).connect(out);o.start();o.stop(at+length+.02);o.onended=()=>g.disconnect();
  }
  function puff(low,length,volume,kind="lowpass"){
    const s=noise(),f=audio.createBiquadFilter(),g=audio.createGain(),at=audio.currentTime;
    f.type=kind;f.frequency.value=low;g.gain.setValueAtTime(volume,at);g.gain.exponentialRampToValueAtTime(.0001,at+length);
    s.connect(f).connect(g).connect(fxBus);s.start(at,Math.random()*2);s.stop(at+length);s.onended=()=>g.disconnect();
  }
  // Each room: noise filter, pitch, loudness, how much it breathes, and what else is heard in it.
  const rooms={wind:["bandpass",420,.2,.6],sea:["lowpass",260,.3,.35],hall:["lowpass",150,.22,.15],fire:["lowpass",190,.34,.2],
    room:["lowpass",120,.16,.1],drip:["lowpass",230,.16,.2],hum:["lowpass",95,.4,.05],morning:["bandpass",1500,.035,.5]};
  const roomOf=[,"wind","wind","sea","hall","wind","fire","fire","morning","room","wind","hall","drip","hum","wind","hum","morning","hum"];
  const extras={sea:[3.4,()=>pluck(880,1.6,.02,"sine",fxBus,860)],drip:[1.7,()=>pluck(900+Math.random()*500,.12,.05,"sine",fxBus,1700)],
    room:[1,()=>puff(3200,.03,.05,"highpass")],fire:[.5,()=>puff(1800,.05,.03+Math.random()*.05,"highpass")]};
  function quiet(){
    clearInterval(roomTimer);roomKind="";
    for(const [s,g] of nodes){g.gain.setTargetAtTime(0,audio.currentTime,.15);s.stop(audio.currentTime+.8)}
    nodes=[];
  }
  function room(picture){
    const kind=roomOf[picture];
    if(!audible()||kind===roomKind)return;
    quiet();roomKind=kind;
    const [type,freq,volume,breath]=rooms[kind],s=noise(),f=audio.createBiquadFilter(),g=audio.createGain(),slow=audio.createOscillator(),depth=audio.createGain(),at=audio.currentTime;
    f.type=type;f.frequency.value=freq;f.Q.value=type==="bandpass"?1.6:.7;
    g.gain.setValueAtTime(0,at);g.gain.setTargetAtTime(volume,at,.4);
    slow.frequency.value=.13;depth.gain.value=freq*breath;slow.connect(depth).connect(f.frequency);
    s.connect(f).connect(g).connect(fxBus);s.start();slow.start();nodes=[[s,g]];s.onended=()=>{slow.stop();g.disconnect()};
    if(extras[kind])roomTimer=setInterval(()=>{if(audible()&&Math.random()<.8)extras[kind][1]()},extras[kind][0]*1000);
  }
  const hits={
    lamp:()=>{pluck(1900,.06,.05,"square",fxBus,500);puff(500,.18,.2)},
    card:()=>puff(1500,.07,.16,"bandpass"),
    lid:()=>{pluck(74,1.6,.5,"sine",fxBus,32);puff(300,.9,.6);pluck(311,1.4,.05);pluck(466,1.1,.03)},
    alarm:()=>{for(let i=0;i<3;i++)setTimeout(()=>{if(audible()&&screen?.isConnected&&timer)pluck(392,1.2,.06,"sawtooth",fxBus,233)},i*1960);pluck(46,4,.4,"sine",fxBus,58)},
    beat:()=>{pluck(58,.3,.6,"sine",fxBus,38);puff(120,.2,.3)},
    melt:()=>{puff(2400,2.6,.16,"highpass");pluck(523,2.4,.05);pluck(784,2.8,.04)},
    cut:()=>{puff(2600,.5,.3,"highpass");pluck(1000,.5,.05,"square",fxBus,60)},
    sign:()=>puff(1800,.7,.16,"bandpass"),
    stamp:()=>{puff(260,.3,.6);pluck(96,.35,.4,"sine",fxBus,48)}
  };
  function hit(id){if(audible())hits[id]?.()}
  let lastBeat=-1;
  function beats(n){
    if(n===lastBeat||!audible())return;lastBeat=n;
    pluck(62,.22,.5,"sine",fxBus,40);setTimeout(()=>{if(audible()&&timer)pluck(54,.26,.36,"sine",fxBus,36)},270);
  }
  // A line falls a little toward its end and lifts on a question. Moods move the whole voice.
  let vowel;
  function voice(who,c,at,text,mood){
    if(!audible())return;
    const u=at/text.length,asks=/？[」]?$/.test(text)&&text.length-at<7;
    vowel=voices.speak(who,c,{last:vowel,rise:({sad:.93,shock:1.1,glad:1.06}[mood]||1)*(1.04-.09*u)*(asks?1.14:1)});
  }
  // One lullaby. It belongs to the sister: thin in the diary, whole again in the morning.
  const melody=[[7,1],[10,1],[12,1],[10,2],[7,1],[5,1],[7,1],[3,1],[0,3],[3,1],[5,1],[7,1],[10,2],[5,1],[7,1],[5,1],[3,1],[5,3],
    [7,1],[10,1],[12,1],[15,2],[12,1],[10,1],[7,1],[5,1],[7,3],[3,1],[5,1],[7,1],[5,2],[3,1],[5,1],[2,1],[3,1],[3,3]];
  const bass=[-9,-14,-16,-12,-16,-14,-12,-14,-9,-12,-16,-14,-16,-14,-9,-9];
  let songKind="",songOut;
  function tune(kind){
    if(kind===songKind)return;
    clearInterval(song);if(songKind==="furnace")onigiri.quietHum(.6);songKind=kind;
    if(songOut){const g=songOut;g.gain.setTargetAtTime(0,audio.currentTime,.3);setTimeout(()=>g.disconnect(),2500);songOut=null}
    if(!kind||!audio||audio.state!=="running"||!musicEnabled)return;
    // Before the last furnace the song's own opening plays. Without it, the lullaby stands in.
    if(kind==="furnace"&&onigiri.hum())return;
    const full=kind==="dawn",beat=full?.44:.62,out=songOut=audio.createGain();
    out.gain.value=Math.min(1,.5*loudness("bgm"));out.connect(audio.destination);
    let i=0,at=audio.currentTime+.9,count=0;
    const note=(step,when,length,volume,type)=>{
      const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=440*2**(step/12);
      g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(volume,when+.01);g.gain.exponentialRampToValueAtTime(.0001,when+length);
      o.connect(g).connect(out);o.start(when);o.stop(when+length+.02);o.onended=()=>g.disconnect();
    };
    song=setInterval(()=>{
      while(at<audio.currentTime+.5){
        const [step,length]=melody[i];
        note(step,at,beat*length+1.1,.16,"sine");note(step+12,at,.5,.05,"triangle");
        if(full&&step>=3)note(step-(step%12===5||step%12===10?5:4),at,beat*length+.6,.05,"sine");
        if(count%3===0){const root=bass[count/3%16];note(root,at,beat*3,full?.15:.07,"sine");if(full){note(root+7,at+beat,beat*1.6,.05,"triangle");note(root+12,at+2*beat,beat*1.3,.05,"triangle")}}
        at+=beat*length;count+=length;
        if(++i===melody.length){i=0;count=0;at+=beat*3}
      }
    },120);
  }

  return {
    open(canvas){
      if(timer)return;
      screen=canvas;brush=canvas.getContext("2d");last=performance.now();
      b.globalAlpha=1;b.fillStyle="#07050c";b.fillRect(0,0,W,H);lastBeat=-1;
      timer=requestAnimationFrame(tick);
    },
    close(){cancelAnimationFrame(timer);timer=0;scene=null;portrait=null;if(audio){quiet();tune("")}},
    show(picture,note){if(!scene||scene.picture!==picture||scene.note!==note){const first=!scene;turn(picture,note);if(first)cameraX=focus}},
    cue(id){
      if(id==="thanks")thanked=t;
      cue=id;cueAt=t;
      if(id==="cut")hit("cut");else if(id==="ignite"){jolt=.7;hit("lid");hit("alarm")}else if(id==="sign")hit("sign");
    },
    look(x){focus=x;if(calm.matches)cameraX=x},
    warm(ids){for(const id of ids)load(id)},
    speak,tune,voice,hit,get calm(){return calm.matches}
  };
})();
