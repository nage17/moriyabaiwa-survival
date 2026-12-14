"use strict";
const polarArts=["極夜・三連抜刀","冬宮・八重桜","蒼炎・ネヴァの龍","八方封鎖・銀の星","天穿・流星剣雨","鏡花・白夜分身陣","秘奥義・星砕き"];
function polarPoint(p,a,d){
  return {x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d};
}
function polarTrack(p,a,d){
  return {x:p.x,y:p.y,aim:a,length:d};
}
function polarStart(e){
  if(run.ex)run.polarStop=1080;
  run.enemies=[e];run.exam=null;run.threats=[];run.waves=[];run.summons=0;
  e.trail=[];e.prev={x:e.x,y:e.y};e.fx=[];e.fire=1.25;e.turn=0;e.aim=wyrmAim(e,run.player);
  Object.assign(e,polarPoint(run.player,e.aim+Math.PI,155));
}
function polarRay(e,o,a,delay,length,kind="cut"){
  const q={...polarTrack(o,a,length),kind,t:-delay,life:.39};
  e.fx.push(q);return q;
}
function polarDash(e,p,c,i){
  const from=i===0?e:polarPoint(p,wyrmAim(p,e)+(i===1?-.91:1.22),165);
  const a=wyrmAim(from,p),d=distance(from,p);
  const q=polarRay(e,from,a,.55,d+142,"dash");
  if(i===2)polarRay(e,polarPoint(p,a-Math.PI/2,166),a+Math.PI/2,.55,332);
  c.move=q;
  Object.assign(e,from);e.aim=a;
}
function polarCast(e,p,k){
  const c=e.art={k,t:0,x:p.x,y:p.y,n:0,end:[2.68,4.32,2.48,1.52,3.25,3.36,2.2][k]};
  announce(polarArts[k],1.02);
  const a=wyrmAim(e,p);
  if(k===1){
    Object.assign(e,polarPoint(p,a+Math.PI,102));
    c.x=e.x;c.y=e.y;
  }
  if(k===3){

    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      const reach=Math.max(118,Math.min((width/2-36)/Math.abs(Math.cos(angle)),(height/2-50)/Math.abs(Math.sin(angle))));
      polarRay(e,polarPoint(p,angle,reach),angle+Math.PI,1.02,reach,"ghost");
    }
  }
  if(k===4){
    e.air=true;
    const pitch=112;
    for(let x=-Math.ceil(width/2/pitch);x<=Math.ceil(width/2/pitch);x++)
      for(let y=-Math.ceil(height/2/pitch);y<=Math.ceil(height/2/pitch);y++){
        const q={x:p.x+x*pitch,y:p.y+y*pitch};
        e.fx.push({...q,kind:"rain",t:-1,life:2.08,offset:Math.random()*.55});
      }
  }
  if(k===5){
    c.clones=[];
    for(let i=0;i<3;i++){
      const origin=polarPoint(p,a+Math.PI+i*2.0944,186);
      const aim=wyrmAim(origin,p);
      const q=polarRay(e,origin,aim,.57+i*.66,342,i?"clone":"dash");
      c.clones.push(q);
      if(!i){Object.assign(e,origin);c.move=q}
    }
  }
  if(k===6){
    const length=Math.hypot(width,height)+400;
    for(let i=0;i<14;i++){
      const angle=Math.random()*Math.PI;
      const center=polarPoint(p,angle+Math.PI/2,i?(Math.random()-.5)*Math.min(width,height)*.84:0);
      polarRay(e,polarPoint(center,angle,-length/2),angle,1.2,length,"star");
    }
    sample("rush",.14);
  }
}
function polarWave(e,o,p){
  e.fx.push({...polarTrack(o,wyrmAim(o,p),950),kind:"dragon",t:-.38,life:1.85});
}
function tickPolar(e,p,dt){
  e.hit-=dt;
  if(!e.enraged&&e.hp<=e.maxHp*.4){
    e.enraged=true;e.flashTime=.55;e.fx=[];e.art=null;e.air=false;e.turn=5;e.fire=.25;
    sample("shock",.23);announce("白銀覚醒",1);
  }
  if(e.flashTime>0){e.flashTime-=dt;return}
  e.trail=e.trail.filter(o=> (o.life-=dt)>0);
  if(distance(e,e.prev)>12){
    e.trail.push({...e.prev,life:.19,aim:e.aim});
    e.prev={x:e.x,y:e.y};
  }
  const speed=e.enraged?1.22:1;
  const step=dt*speed;
  if(!e.art){
    if((e.fire-=step)<=0){
      const max=e.hp<=e.maxHp*.25?7:e.enraged?6:5;
      const k=max===7&&!e.ultimate&&e.turn!==5?6:e.turn%max;
      if(k===6)e.ultimate=true;
      e.turn=k+1;
      polarCast(e,p,k);
    }else{
      e.aim=wyrmAim(e,p);
      const travel=Math.min(255*step,Math.max(0,distance(e,p)-110));
      Object.assign(e,polarPoint(e,e.aim,travel));
    }
  }
  const c=e.art;
  if(c){
    const {k}=c;
    c.t+=k===6||k===4?dt:step;
    if(k===0&&c.n<3&&c.t>=c.n*.86)polarDash(e,p,c,c.n++);
    if(c.move){
      const m=c.move;
      e.aim=m.aim;
      Object.assign(e,polarPoint(m,m.aim,m.length*clamp(m.t/.115,0,1)));
    }
    if(k===1&&c.n<6&&c.t>=.85+c.n*.57){
      const outer=c.n++%2===0;
      areaHurt(19,h=>outer?distance(h,c)>112:distance(h,c)<=112);
      sample("shock",.14);
    }
    if(k===2&&c.n<3&&c.t>=.68*c.n){e.aim=wyrmAim(e,p);polarWave(e,e,p);c.n++}
    if(k===4&&c.t>2.99)e.air=false;
    if(k===5&&c.n<3&&c.t>=.86+c.n*.66){
      const clone=c.clones[c.n++];
      polarWave(e,polarPoint(clone,clone.aim,clone.length),p);
    }
    if(c.t>=c.end){e.art=null;e.fire=k===6?0:.51;e.air=false}
  }
  const born=[];
  for(const q of e.fx){
    const was=q.t;
    q.t+=q.kind==="fire"||q.kind==="star"||q.kind==="rain"?dt:step;
    if(q.t<0)continue;
    if(was<0&&q.kind!=="fire"&&!born.sound){sample(q.kind==="star"?"boom":"cut",.16);born.sound=true}
    if(q.kind==="fire"){
      areaHurt(10,h=>distance(h,q)<22);
    }else if(q.kind==="dragon"){
      const tip=polarPoint(q,q.aim,q.t*515);
      if(!q.last||distance(tip,q.last)>24){
        q.last=tip;born.push({...tip,kind:"fire",t:0,life:3});
      }
      areaHurt(21,h=>Math.abs((h.x-tip.x)*Math.cos(q.aim)+(h.y-tip.y)*Math.sin(q.aim))<24&&distance(h,tip)<64);
    }else if(q.kind==="rain"){
      if(was<0)areaHurt(18,h=>distance(h,q)<24);
      if(was<1.8&&q.t>=1.8){
        if(!born.chime){sample("beam",.17);born.chime=true}
        areaHurt(24,h=>Math.min(Math.abs(h.x-q.x),Math.abs(h.y-q.y))<10);
      }
    }else{
      const after=q.kind==="star"?0:.16;
      if(was<after&&q.t>=after)areaHurt(q.kind==="star"?33:21,h=>lineGap(h,q)<(q.kind==="star"?11:16));
      if(q.kind!=="star"&&q.kind!=="cut"&&q.t<.13){
        const d=q.length*clamp(q.t/.115,0,1);
        areaHurt(17,h=>lineGap(h,{...q,length:d})<14);
      }
    }
  }
  e.fx=e.fx.filter(q=>q.t<q.life).concat(born);
}
// Sprite bounds and foot anchors in the supplied concept sheet.
const polarFrames=[
 [646,236,189,185,764,418,74],[894,236,190,185,1016,418,74],
 [1152,216,282,205,1294,418,84],[646,544,141,141,708,681,82],
 [829,542,194,144,877,682,90],[1050,533,189,153,1094,682,96],
 [1242,551,178,135,1330,682,76],[648,790,113,131,709,917,60]
];
function polarSprites(){
  return polarFrames.map(([sx,sy,w,h,ax,ay,high])=>{
    const tile=document.createElement("canvas");tile.width=w;tile.height=h;
    const g=tile.getContext("2d");g.drawImage(enemyArt.polar.image,sx,sy,w,h,0,0,w,h);
    const pixels=g.getImageData(0,0,w,h),b=pixels.data;
    // Drop only backdrop pixels connected to the edge, preserving dark uniform details.
    const pending=[];
    function visit(i){
      const j=i*4;
      if(!b[j+3]||b[j]>20||b[j+1]>19||b[j+2]>31)return;
      b[j+3]=0;pending.push(i);
    }
    for(let i=0;i<w;i++){visit(i);visit(i+w*(h-1))}
    for(let i=0;i<h;i++){visit(i*w);visit(i*w+w-1)}
    while(pending.length){
      const i=pending.pop();
      if(i%w)visit(i-1);
      if(i%w<w-1)visit(i+1);
      visit(i-w);visit(i+w);
    }
    g.putImageData(pixels,0,0);
    if(sx===1050)g.clearRect(181,70,8,32);
    if(sx===1242)g.clearRect(0,0,24,83);
    const k=high/h;
    return {tile,x:(sx-ax)*k,y:(sy-ay)*k,w:w*k,h:high};
  });
}
function polarKnight(pos,a,pose,ghost=1,up=false){
  const frames=enemyArt.polar.frames??=polarSprites();
  const frame=frames[pose],{tile,x,y,w,h}=frame;
  const bob=Math.sin(run.t*6)*1.6;
  ctx.save();ctx.translate(Math.round(pos.x),Math.round(pos.y+39+bob));
  ctx.scale(Math.cos(a)<0?-1.15:1.15,1.15);ctx.imageSmoothingEnabled=false;
  ctx.globalAlpha*=ghost;
  if(up||ghost<1){
    frame.ice??=flashSprite(tile,ghost<1?"#49cfffde":"#b8f4ffaf");
    for(let i=0;i<12;i++){
      const z=(run.t*74+11*i)%81;
      plot(26*Math.sin(i*4),-z,3,6+z%7,i%2?"#71dcff":"#e6ffff");
    }
    ctx.drawImage(frame.ice,x-2,y-2,w+4,h+4);
  }
  if(ghost===1)ctx.drawImage(tile,x,y,w,h);
  ctx.restore();
}
function polarPose(e){
  const c=e.art;
  if(!c)return Math.cos(e.aim)>.55?1:0;
  if(c.k===1)return [2,3,4,5,6][Math.floor(c.t*12)%5];
  if(c.k===6)return c.t<.38?0:c.t<1.2?2:c.t<1.32?4:c.t<1.55?5:6;
  if(c.k===3)return c.t<.82?0:c.t<1.08?3:5;
  const t=c.move?.t??(c.t%.69-.32);
  return t<-.22?2:t<0?3:t<.08?4:t<.19?5:6;
}
function drawPolar(e){
  const c=e.art,p=run.player;
  ctx.save();
  if(e.flashTime>0||c?.k===6&&c.t<1.2){
    ctx.globalAlpha=e.flashTime>0?e.flashTime*.8:.37;
    plot(p.x,p.y,width+8,height+8,e.flashTime>0?"#e1fbff":"#060619");
    ctx.globalAlpha=1;
  }
  polarBackdrop(e,c);
  if(c?.k===1){
    const outside=c.n%2===0;
    ctx.save();ctx.fillStyle="#298dfe42";ctx.beginPath();
    if(outside)ctx.rect(p.x-width,p.y-height,width*2,height*2);
    ctx.arc(c.x,c.y,112,0,Math.PI*2);ctx.fill("evenodd");
    polarRing(c,112,"#aeffff");
    const phase=clamp((c.t-.85-(c.n-1)*.57)/.57,0,1);
    polarRing(c,outside?194-82*phase:28+84*phase,"#428eff");
    for(let i=0;i<56;i++){
      const a=i*2.4+run.t*1.8,v=polarPoint(c,a,44+(i*13+run.t*51)%160);
      plot(v.x,v.y,5,3,i%2?"#97dfff":"#fcfdff");plot(v.x+2,v.y-2,3,3,"#53aaff");
    }
    ctx.restore();
  }
  for(const q of e.fx){
    const {t,x,y,kind}=q;
    if(kind==="rain"){
      if(Math.abs(x-p.x)>width/2+40||Math.abs(y-p.y)>height/2+50)continue;
      if(t<0)pixelRing(x,y,24,"#77efff",3);
      const h=y+Math.min(0,t/(1-q.offset))*355;
      if(t<0&&t<q.offset-1)continue;
      if(t>=0&&t<.2)pixelRing(x,y,Math.ceil(5+t*95),"#ff6466",3);
      pixelLine(x,h,x,h-40,t<0?"#2469cd":"#f3224b",7);pixelLine(x,h,x,h-40,"#eeffff",3);
      plot(x,h-34,21,4,t<0?"#7feaff":"#ffb761");plot(x,h-45,5,8,"#ffdf88");
      if(t>1.24){
        const active=t>=1.8;
        for(let i=0;i<2;i++)polarBeam(polarTrack({x:x-(i?0:56),y:y-(i?56:0)},i*Math.PI/2,112),t-1.8,active);
      }
    }else if(kind==="fire"){
      ctx.save();ctx.globalAlpha=Math.min(1,3-q.t);
      for(let i=-2;i<=2;i++){
        const s=14+10*Math.sin(15*t+i*7);
        plot(x+i*7,y-s/2,9,s+7,"#1d52d9");plot(x+i*7,y-s/4,5,s/2,"#7efcff");
      }
      ctx.restore();
    }else if(kind==="dragon"){
      if(t<0){polarBeam(q,t,false);continue}
      ctx.save();ctx.translate(x,y);ctx.rotate(q.aim);ctx.translate(t*515,0);
      redCrescent(-54,0,67,1.32,2.64,1.05);
      for(let i=-20;i<=20;i++){
        const v=i*3,u=-v*v/90;
        plot(u,v,17,7,"#1248c1");plot(u+5,v,10,5,"#47eeff");plot(u+9,v,4,5,"white");
      }
      for(let j=0;j<22;j++){
        const u=-5*j,v=10*Math.sin(j*.44-t*15);
        plot(u,v,10,23-j,"#3083ed");plot(u,v,7,13-j*.5,"#bbffff");
      }
      for(const s of [-1,1]){
        pixelLine(-4,0,-31,s*23,"#c5fcff",4);
        pixelLine(-5,s*5,24,s*8,"#68dcff",6);
        plot(0,5*s,7,4,"white");
      }
      ctx.restore();
    }else{
      const delay=kind==="star"?0:.16;
      polarBeam(q,t-delay,t>=delay);
      if(kind==="star"||kind==="cut")continue;
      const ghost=kind==="clone"||kind==="ghost";
      for(let i=4;i>=0;i--){
        const f=clamp((t-i*.022)/.115,0,1);
        if(i&&(!f||f===1))continue;
        if(!i&&!ghost)continue;
        const pos=polarPoint(q,q.aim,q.length*f);
        polarKnight(pos,q.aim,f===0?3:f===1?6:4,i?.45-i*.08:.56,true);
      }
    }
  }
  if(!e.air){
    for(const o of e.trail)polarKnight(o,o.aim,4,o.life*1.9,true);
    if(e.enraged)polarRing(e,43,"#78dafa");
    polarKnight(e,c?.k===1?c.t*11:e.aim,polarPose(e),1,e.enraged);
  }
  polarFinish(e,c);
  ctx.restore();
}

function stageClock(state=run){
  const elapsed=state.t-(state.polarDelay||0);
  return state.polarStop??(state.ex&&state.bossIndex===8?Math.min(1080,elapsed):elapsed);
}
function polarBeam(q,t,strong){
  ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.aim);
  const length=q.length;
  if(strong){
    ctx.globalAlpha*=clamp(1-t*4,0,1);
    plot(length/2,0,length,21,"#990a35");plot(length/2,0,length,12,"#ff2544");
    for(let x=12;x<length;x+=31){
      const s=Math.sin(x)*t*105;
      pixelLine(x,0,x+12,s,"#ff8c6c",3);
      plot(x+12,s,5,3,"#fff4d9");
    }
    plot(length/2,0,length,5,"#ffffff");
    for(let x=11;x<length;x+=47)plot(x,Math.sin(x)*t*115,10,3,"#efffff");
  }else{
    plot(length/2,0,length,5,"#051b44");plot(length/2,0,length,2,"#8df4ff");
    for(let x=20+(run.t*128)%64;x<length;x+=64)
      for(const s of [-1,1])pixelLine(x-7,s*5,x,0,"#eefaff",2);
  }
  ctx.restore();
}
function polarRing(p,r,col){
  pixelRing(p.x,p.y,r,col,3);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4+run.t*.6,b=polarPoint(p,a,r),d=polarPoint(p,a+Math.PI/4,r);
    pixelLine(b.x,b.y,d.x,d.y,col,2);
    plot(b.x,b.y,6,6,"#fffaff");
  }
}

// Render on the combat pixel grid. Blue marks anticipation, scarlet the active edge.
function redCrescent(x,y,r,angle,span,flat=1,ice=false){
  const steps=Math.ceil(r*span/3);
  for(let layer=0;layer<3;layer++)for(let i=0;i<=steps;i++){
    const u=i/steps,a=angle-span*(1-u),w=Math.sin(Math.PI*u)**.7;
    const dx=Math.cos(a),dy=Math.sin(a)*flat;
    const d=r*(.82+.18*u),thick=Math.max(2,w*Math.min(21,r*.16));
    const px=x+d*dx,py=y+d*dy;
    if(!layer)plot(px,py,thick+4,thick+4,ice?"#205cea":"#9e072c");
    if(layer===1)plot(px,py,thick,thick,ice?"#43e4ff":"#ff1a3e");
    if(layer===2)plot(px+dx*thick*.24,py+dy*thick*.24,2+thick*.34,2+thick*.34,"#fff6d9");
    if(layer===2&&i%4===0){
      const k=thick*(1+.45*Math.sin(i*37));
      plot(px-dx*k,py-dy*k,4,3,ice?"#aaffff":"#ff4056");
    }
  }
}
function redSeal(x,y,r){
  pixelRing(x,y,r,"#ed2249",2);
  for(let i=0;i<5;i++){
    const a=i*1.256637-1.5708,b=a+2.513274;
    pixelLine(x+r*.78*Math.cos(a),y+r*.78*Math.sin(a),x+r*.78*Math.cos(b),y+r*.78*Math.sin(b),"#ffe4b2",3);
  }
  for(const s of [-1,1]){
    pixelLine(x+r*s*.84,y,x+r*s*1.34,y,"#ff5060",2);
    pixelLine(x,y+r*s*.84,x,y+r*s*1.34,"#ff5060",2);
  }
}
function polarRupture(x,y,t,ice=false){
  if(t<0||t>.36)return;
  const f=t/.36;
  ctx.save();ctx.globalAlpha*=1-f*f;
  for(let i=0;i<16;i++){
    const k=i*2.4,l=(24+28*Math.sin(i*48)**2)*Math.min(1,f*5);
    const u=Math.cos(k)*l,v=Math.sin(k)*l*.45;
    const col=ice?"#46caff":"#fe2240";
    pixelLine(x,y,x+u,y+v,col,4);
    if(ice){
      const h=l*(1-f)*(.6+i%3*.35);
      pixelLine(x+u*.56,y+v*.58,x+u,y+v-h,"#1869bf",9);
      pixelLine(x+u*.61,y+v*.6,x+u,y+v-h,"#a9ffff",4);
    }
    const dx=x+u*(.6+f),dy=y+v-f*(1-f)*l*5;
    plot(dx,dy,6,7,ice?"#259cff":"#381334");
    plot(dx,dy-3,5,2,ice?"#c2ffff":"#ffa369");
  }
  ctx.restore();
}
function polarBackdrop(e,c){
  if(!c)return;
  const {x,y,t,k}=c;
  ctx.save();
  if(k===1){
    const age=t-.85-(c.n-1)*.57;
    if(c.n&&age<.34){
      ctx.globalAlpha=1-age/.34;
      const r=c.n%2?112+age*390:112-age*285;
      redCrescent(x,y,r,t*12,3.14);redCrescent(x,y,r,t*12+Math.PI,3.14);
      for(let j=0;j<25;j++){
        const a=j*2.4,u=x+r*Math.cos(a),v=y+r*Math.sin(a);
        pixelLine(u,v,u+5,v-10-j%4*7,"#ff483e",3);
      }
    }
  }
  if(k===3||k===5){
    const f=Math.min(1,t*4);
    ctx.globalAlpha=.82*f;
    redSeal(x,y-58,27);
    const shades=k===3?e.fx.filter(q=>q.kind==="ghost"):c.clones;
    for(const q of shades){
      if(q.t>0)continue;
      const u=q.x-18,v=q.y-60;
      pixelLine(u,v-11,u,v+49,"#feb684",2);
      for(let i=0;i<30;i++){
        const h=v+Math.sin(t*8+i*.18)*3;
        plot(u+2+i,h,2,24,"#891438");plot(u+2+i,h-11,2,2,"#ff485b");
      }
      redSeal(u+15,v,8);
    }
    if(k===3)polarRupture(x,y,t-1.13);
  }
  if(k===6&&t<1.82){
    const r=Math.floor(Math.min(92,width*.18,height*.16)*Math.min(1,.3+t*1.5));
    const cy=y-Math.min(height*.22,118);
    ctx.globalAlpha=Math.min(1,(1.82-t)*2);
    for(let j=-r;j<=r;j+=2){
      const w=Math.sqrt(r*r-j*j);
      plot(x,cy+j,w*2,3,j<0?"#9b1338":"#641235");
      const m=Math.sin(j*.18)*w*.55;
      plot(x+m,cy+j,w*.56,2,"#be1b40");
    }
    pixelRing(x,cy,r,"#ff4b5b",3);redSeal(x,cy,r*.78);
    for(let i=0;i<36;i++){
      const a=i*2.4+t*.55,d=r+12+(i*11+t*90)%54;
      plot(x+Math.cos(a)*d,cy+Math.sin(a)*d,4,5,"#ff9372");
    }
    if(t>1.2){
      const f=(t-1.2)/.62;
      ctx.globalAlpha=.82*(1-f);
      redCrescent(x,y,65+f*Math.min(width,height)*.7,-1.4+f*5,3.8,.83);
      polarRupture(x,y,t-1.2);
    }
  }
  ctx.restore();
}
function polarFinish(e,c){
  if(!c)return;
  const {x,y,k,t}=c;
  if(k===1){
    redCrescent(x,y+9,62,t*14,3.6,.38);
    redCrescent(x,y-16,55,t*14+3,2.8,.36);
  }
  if(k===6&&t<1.2){
    redCrescent(e.x,e.y+23,57,t*9,3.8,.3);
    redCrescent(e.x,e.y-18,42,3+t*9,2.9,.36);
  }
  if(k===0||k===5){
    for(const q of k===5?c.clones:[c.move]){
      if(!q||q.t<0||q.t>.4)continue;
      const tip=polarPoint(q,q.aim,q.length*Math.min(1,q.t/.115));
      if(q.t<.2)redCrescent(tip.x,tip.y,65,q.aim-1.8+q.t*16,2.45);
      polarRupture(tip.x,tip.y+25,q.t-.115,k===0);
    }
  }
}
