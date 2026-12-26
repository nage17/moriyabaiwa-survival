"use strict";
const polarArts=["極夜・三連抜刀","冬宮・八重桜","蒼炎・ネヴァの龍","八方封鎖・銀の星","天穿・流星剣雨","鏡花・白夜分身陣","秘奥義・星砕き"];
function polarPoint(p,a,d){
  return {x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d};
}
function polarTrack(p,a,d){
  return {x:p.x,y:p.y,aim:a,length:d};
}
function polarStart(e){
  if(run.ex&&!run.rush)run.polarStop=1080;
  run.enemies=[e];run.exam=null;run.threats=[];run.waves=[];run.summons=0;
  e.trail=[];e.prev={x:e.x,y:e.y};e.fx=[];e.fire=1.25;e.turn=0;e.aim=wyrmAim(e,run.player);
  Object.assign(e,polarPoint(run.player,e.aim+Math.PI,155));
  if(run.ex||run.rush||run.lab?.preview)startInterception(e);
  run.polarMusic=run.intercept?"intro":"battle";syncMusic();
}
function polarRay(e,o,a,delay,length,kind="cut"){
  const q={...polarTrack(o,a,length),kind,t:-delay,life:.39};
  e.fx.push(q);return q;
}
function polarDash(e,p,c,i){
  const from=i===0?e:polarPoint(p,wyrmAim(p,e)+(i===1?-.91:1.22),230);
  const a=wyrmAim(from,p),d=distance(from,p);
  const q=polarRay(e,from,a,.55,d+260,"dash");
  q.scatter=true;
  if(i===2){
    c.cross=polarRay(e,polarPoint(p,a-Math.PI/2,230),a+Math.PI/2,.55,490,"clone");
  }
  c.move=q;
  Object.assign(e,from);e.aim=a;
}
const blossomRadius=160,blossomEdge=268,blossomReach=720,blossomSpeed=500;
function blossomZone(h,c,outer){
  const d=distance(h,c);
  return outer?d>blossomRadius*(c.scale||1)&&d<=blossomEdge*(c.scale||1):d<=blossomRadius*(c.scale||1);
}
function blossomAxes(n,c){
  if(c.axes)return c.axes[n]||[];
  return [0,1,2,3].map(i=>i*Math.PI/2+(n%2)*Math.PI/4);
}
function blossomHit(q,h,prev){
  const a=wyrmAim(q,h)-q.aim,d=distance(q,h),cross=d*Math.sin(a);
  if(d>(q.reach??blossomReach)||Math.abs(cross)>44)return false;
  const along=d*Math.cos(a)+cross*cross/96;
  return along>=54+prev*blossomSpeed-13&&along<=54+q.t*blossomSpeed+13;
}
function blossomBlade(q){
  ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.aim);
  ctx.translate(54+q.t*blossomSpeed,0);
  for(let i=-44;i<=44;i+=2){
    const x=-i*i/96,w=1-Math.abs(i)/46;
    plot(x-19*w,i,46*w+2,4,"#be15497d");
    plot(x-4*w,i,17*w+2,4,"#ff244a");
    plot(x,i,7*w+2,3,"#fff3dd");
  }
  for(let j=0;j<9;j++){
    const f=(q.t*4+j*.37)%1;
    plot(-24-52*f,Math.sin(j*19+f)*39,6,3,j%2?"#ff759a":"#ffda90");
  }
  ctx.restore();
}
function polarCast(e,p,k){
  const c=e.art={k,t:0,x:p.x,y:p.y,n:0,end:[2.68,4.32,2.48,1.52,3.25,3.36,2.2][k]};
  if(!e.echo)announce(polarArts[k],1.02);
  const a=wyrmAim(e,p);
  if(k===1){
    Object.assign(e,polarPoint(p,a+Math.PI,146));
    c.x=e.x;c.y=e.y;
    if(e.enraged)c.axes=Array.from({length:6},()=>Array.from({length:4},(_,i)=>(i+Math.random())*Math.PI/2));
    c.scale=e.enraged?2:1;c.reach=e.enraged?1000:blossomReach;
  }
  if(k===3){

    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      const reach=Math.max(118,Math.min((width/2-36)/Math.abs(Math.cos(angle)),(height/2-50)/Math.abs(Math.sin(angle))));
      polarRay(e,polarPoint(p,angle,reach),angle+Math.PI,1.02,reach,"ghost");
    }
  }
  if(k===4&&e.enraged){
    e.air=true;c.end=6.15;
    c.rain=Array(12).fill(1);
    for(let left=1+Math.floor(Math.random()*8);left>0;left--){
      const available=c.rain.flatMap((v,i)=>v<3?[i]:[]);
      c.rain[available[Math.floor(Math.random()*available.length)]]++;
    }
  }else if(k===4){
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
    c.n=1;c.end=e.enraged?5.2:2.2;
    polarStar(e,p);
  }
}
function polarStar(e,p){
    const length=Math.hypot(width,height)+400;
    for(let i=0;i<14;i++){
      const angle=Math.random()*Math.PI;
      const center=polarPoint(p,angle+Math.PI/2,i?(Math.random()-.5)*Math.min(width,height)*.84:0);
      polarRay(e,polarPoint(center,angle,-length/2),angle,1.2,length,"star");
    }
    sample("rush",.14);
}
function polarWave(e,o,p,offset=0){
  e.fx.push({...polarTrack(o,wyrmAim(o,p)+offset,950),kind:"dragon",seek:e.enraged&&e.art?.k===2,t:-.38,life:1.85});
}
function tickPolar(e,p,dt){
  if(e.hp<=e.maxHp*.25&&!e.escorts){
    e.escorts=[-1,1].map(side=>{
      const pos=polarPoint(p,wyrmAim(p,e)+side*2.09,175);
      return {...pos,prev:{...pos},echo:side,aim:wyrmAim(pos,p),trail:[],fx:[],
        hit:0,enraged:false,turn:side<0?0:2,fire:side<0?1.1:2.1};
    });
    sample("rush",.16);
  }
  const wasUltimate=e.art?.k===6;
  tickPolarActor(e,p,dt);
  for(const shade of e.escorts||[]){
    if(e.art?.k===6||wasUltimate){
      if(!shade.resting){
        shade.art=null;shade.fx=[];shade.trail=[];shade.walking=shade.air=false;
        shade.resting=true;shade.fire=shade.echo<0?1.1:2.1;
      }
      Object.assign(shade,polarPoint(e,e.aim+shade.echo*Math.PI/2,112));
      shade.prev={x:shade.x,y:shade.y};
      shade.aim=wyrmAim(shade,p);
      continue;
    }
    shade.resting=false;
    shade.enraged=false; // Also normalize escorts restored from older saves.
    tickPolarActor(shade,p,dt);
  }
}
function tickPolarActor(e,p,dt){
  e.hit-=dt;e.walking=false;
  if(!e.echo&&!e.enraged&&e.hp<=e.maxHp*.4){
    e.enraged=true;e.flashTime=.55;e.fx=[];e.art=null;e.air=false;e.turn=5;e.fire=.25;
    sample("shock",.23);announce("白銀覚醒",1);
  }
  if(e.flashTime>0){e.flashTime-=dt;return}
  e.trail=e.trail.filter(o=> (o.life-=dt)>0);
  if(distance(e,e.prev)>12){
    e.trail.push({...e.prev,echo:e.echo,life:.19,aim:e.aim});
    e.prev={x:e.x,y:e.y};
  }
  const speed=e.enraged?1.22:1;
  const step=dt*speed;
  if(!e.art){
    if((e.fire-=step)<=0){
      const max=!e.echo&&e.hp<=e.maxHp*.25?7:e.enraged?6:5;
      const k=max===7&&!e.ultimate&&e.turn!==5?6:e.turn%max;
      if(k===6)e.ultimate=true;
      e.turn=k+1;
      polarCast(e,p,k);
    }else{
      e.aim=wyrmAim(e,p);
      const travel=Math.min(255*step,Math.max(0,distance(e,p)-(e.echo?170:110)));
      if(e.echo)e.aim+=e.echo*.42;
      e.walking=travel>0; e.stride=(e.stride||0)+travel*.11;
      Object.assign(e,polarPoint(e,e.aim,travel));
    }
  }
  const c=e.art;
  if(c){
    const {k}=c;
    c.t+=k===6||k===4?dt:step;
    if(k===6)suspense(1.2-c.t);
    if(k===0&&c.n<3&&c.t>=c.n*.86)polarDash(e,p,c,c.n++);
    if(c.move){
      const m=c.move;
      e.aim=m.aim;
      Object.assign(e,polarPoint(m,m.aim,m.length*clamp(m.t/.115,0,1)));
    }
    if(k===1&&c.n<6&&c.t>=.85+c.n*.57){
      for(const aim of blossomAxes(c.n,c))e.fx.push({kind:"blossom",reach:c.reach,x:c.x,y:c.y,aim,t:0,life:((c.reach??blossomReach)-54)/blossomSpeed});
      const outer=c.n++%2===0;
      areaHurt(19,h=>blossomZone(h,c,outer));
      sample("shock",.14);
    }
    if(k===2&&c.n<(e.echo?1:3)&&c.t>=.68*c.n){e.aim=wyrmAim(e,p);for(const offset of e.enraged?[-.35,0,.35]:[0])polarWave(e,e,p,offset);c.n++}
    if(k===6&&c.end>5&&c.n<3&&c.t>=1.5*c.n){polarStar(e,p);c.n++}
    if(c.rain&&c.n<c.rain.length&&c.t>=c.n*.42){
      const count=c.rain[c.n++];
      for(let i=0;i<count;i++){
        const x=p.x+(Math.random()-.5)*width*.92;
        const y=p.y+(Math.random()-.5)*height*.92;
        e.fx.push({x,y,kind:"rain",t:-1,life:.32,offset:0,reach:500});
      }
    }
    if(k===4&&c.t>c.end-.26)e.air=false;
    if(k===5&&c.n<3&&c.t>=.86+c.n*.66){
      const clone=c.clones[c.n++];
      polarWave(e,polarPoint(clone,clone.aim,clone.length),p);
    }
    if(c.t>=c.end){e.art=null;e.fire=e.echo?1.55:k===6?0:.51;e.air=false}
  }
  const born=[];
  for(const q of e.fx){
    const was=q.t;
    q.t+=q.kind==="fire"||q.kind==="star"||q.kind==="rain"?dt:step;
    if(q.t<0)continue;
    if(was<0&&q.kind!=="fire"&&!born.sound){sample(q.kind==="star"?"boom":"cut",.16);born.sound=true}
    if(q.scatter&&was<.16&&q.t>=.16){
      const tip=polarPoint(q,q.aim,q.length);
      // Randomize inside separate sectors so waves leave readable escape lanes.
      const count=e.enraged?6:4,base=q.aim+Math.PI-1.45;
      for(let j=0;j<count;j++){
        const aim=base+(j+.18+.64*Math.random())*2.9/count;
        born.push({...polarTrack(tip,aim,680),kind:"scarlet",t:-.26,life:1.5});
      }
    }
    if(q.kind==="scarlet"){
      const tip=polarPoint(q,q.aim,460*q.t);
      areaHurt(16,h=>{
        const u=(h.x-tip.x)*Math.cos(q.aim)+(h.y-tip.y)*Math.sin(q.aim);
        const v=(h.y-tip.y)*Math.cos(q.aim)-(h.x-tip.x)*Math.sin(q.aim);
        return Math.abs(v)<41&&Math.abs(u+v*v/78)<15;
      });
    }else if(q.kind==="blossom"){
      areaHurt(18,h=>blossomHit(q,h,was));
    }else if(q.kind==="fire"){
      areaHurt(10,h=>distance(h,q)<22);
    }else if(q.kind==="dragon"){
      const prev=Math.max(0,was);
      if(q.seek&&q.t>.22&&prev<.81){
        const target=wyrmAim(q,p)-q.aim,turn=4.6*(Math.min(q.t,.81)-Math.max(prev,.22));
        q.aim+=clamp(Math.atan2(Math.sin(target),Math.cos(target)),-turn,turn);
      }
      const tip=polarPoint(q,q.aim,(q.t-prev)*515);
      q.x=tip.x;q.y=tip.y;
      if(!q.last||distance(tip,q.last)>24){
        q.last=tip;born.push({...tip,kind:"fire",t:0,life:3});
      }
      areaHurt(21,h=>Math.abs((h.x-tip.x)*Math.cos(q.aim)+(h.y-tip.y)*Math.sin(q.aim))<24&&distance(h,tip)<64);
    }else if(q.kind==="rain"){
      if(was<0)areaHurt(18,h=>distance(h,q)<24);
      const trigger=q.reach?0:1.8;
      if(was<trigger&&q.t>=trigger){
        if(!born.chime){sample("beam",.17);born.chime=true}
        areaHurt(24,h=>{
          const dx=Math.abs(h.x-q.x),dy=Math.abs(h.y-q.y);
          return Math.min(dx,dy)<10&&Math.max(dx,dy)<=(q.reach??56);
        });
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
  const walking=pos.walking&&pose<=1;
  const bob=walking?-3*Math.abs(Math.cos(pos.stride)):Math.sin(run.t*6)*1.6;
  ctx.save();ctx.translate(Math.round(pos.x),Math.round(pos.y+52+bob));
  ctx.scale(Math.cos(a)<0?-1.5525:1.5525,1.5525);ctx.imageSmoothingEnabled=false;
  ctx.globalAlpha*=ghost;
  if(pos.echo){
    const gold=frame.gold??=flashSprite(tile,"#ffbe00a8");
    ctx.globalAlpha*=pos.resting?.35:.93;
    ctx.scale(.86,.86);
    ctx.drawImage(frame.edge??=flashSprite(tile,"#fff895"),x-2,y-2,w+4,h+4);
    ctx.drawImage(gold,x,y,w,h);
    ctx.restore();
    return;
  }
  if(up||ghost<1){
    const tint=ghost<1?(frame.shadow??=flashSprite(tile,"#ee022cd9")):(frame.aura??=flashSprite(tile,"#ffb416de"));
    for(let i=0;i<12;i++){
      const z=(run.t*74+11*i)%81;
      plot(26*Math.sin(i*4),-z,3,6+z%7,i%2?"#ff2335":"#ffe95c");
    }
    ctx.drawImage(tint,x-2,y-2,w+4,h+4);
  }
  if(walking)polarWalk(frame,pos.stride);
  else if(ghost===1)ctx.drawImage(tile,x,y,w,h);
  ctx.restore();
}
function polarPose(e){
  const c=e.art;
  if(!c)return Math.cos(e.aim)>.55?1:0;
  if(c.k===1)return [2,3,4,5,6][Math.floor(c.t*12)%5];
  if(c.k===6){const age=c.t-1.5*Math.max(0,c.n-1);return age<.38?0:age<1.2?2:age<1.32?4:age<1.55?5:6}
  if(c.k===3)return c.t<.82?0:c.t<1.08?3:5;
  const t=c.move?.t??(c.t%.69-.32);
  return t<-.22?2:t<0?3:t<.08?4:t<.19?5:6;
}
function drawPolar(e){
  for(const shade of e.escorts||[])drawPolarActor(shade);
  drawPolarActor(e);
}
function drawPolarActor(e){
  const c=e.art,p=run.player;
  ctx.save();
  if(e.flashTime>0||c?.k===6&&c.t<1.2){
    polarRing(e,65+105*(e.flashTime>0?1-e.flashTime/.55:c.t/1.2),"#ff3040");
  }
  polarBackdrop(e,c);
  if(c?.k===1&&c.n<6){
    const outside=c.n%2===0;
    ctx.save();
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,d=outside?1:-1,q=polarPoint(c,a,blossomRadius*(c.scale||1)+23*d);
      for(const side of [-1,1]){
        const b=polarPoint(c,a+side*.033,blossomRadius*(c.scale||1)+10*d);
        pixelLine(q.x,q.y,b.x,b.y,"#ff3849",3);
      }
    }
    pixelRing(c.x,c.y,blossomEdge*(c.scale||1),"#ff747a",3);
    pixelRing(c.x,c.y,blossomRadius*(c.scale||1),"#ffdf46",3);
    const phase=clamp((c.t-.85-(c.n-1)*.57)/.57,0,1);
    polarRing(c,blossomRadius*(c.scale||1)+(outside?blossomEdge*(c.scale||1)-blossomRadius*(c.scale||1):-blossomRadius*(c.scale||1))*(1-phase),"#ff3944");
    for(const aim of blossomAxes(c.n,c)){
      polarBeam(polarTrack(polarPoint(c,aim,54),aim,(c.reach??blossomReach)-54),0,false);
    }
    for(let i=0;i<56;i++){
      const a=i*2.4+run.t*1.8,v=polarPoint(c,a,44+(i*13+run.t*51)%160);
      plot(v.x,v.y,5,3,i%2?"#ffbd24":"#ffeb85");plot(v.x+2,v.y-2,3,3,"#f12a3b");
    }
    ctx.restore();
  }
  for(const q of e.fx){
    const {t,x,y,kind}=q;
    if(kind==="scarlet"){
      if(t<0){polarBeam({...q,length:152},t,false);continue}
      const tip=polarPoint(q,q.aim,t*460);
      ctx.save();ctx.translate(tip.x,tip.y);ctx.rotate(q.aim);
      redCrescent(-43,0,47,1.1,2.2);
      ctx.restore();
    }else if(kind==="blossom"){blossomBlade(q)}else if(kind==="rain"){
      const span=q.reach||56;
      if(Math.abs(x-p.x)>width/2+span||Math.abs(y-p.y)>height/2+span)continue;
      const trigger=q.reach?0:1.8;
      const remaining=trigger-t;
      if(remaining>0&&remaining<=(q.reach?1:.72)){
        ctx.save();ctx.translate(x,y);
        const urgency=1-remaining/(q.reach?1:.72);
        for(let axis=0;axis<2;axis++){
          ctx.fillStyle=e.echo?"#ffcd30":"#ff304a";
          ctx.globalAlpha=.12+.23*urgency;
          ctx.fillRect(-span,-10,2*span,20);
          ctx.globalAlpha=.55+.45*urgency;
          ctx.fillStyle=e.echo?"#ffdc48":"#ff6475";
          for(const s of [-1,1]){
            ctx.fillRect(-span,s*9-1,2*span,2);
            ctx.fillRect(s*(span-1)-1,-10,2,20);
          }
          ctx.fillStyle="#ffffde";
          for(let j=-span;j<span;j+=32)ctx.fillRect(j,0,Math.min(10,span-j),1);
          ctx.rotate(Math.PI/2);
        }
        ctx.restore();
      }
      if(t<0)pixelRing(x,y,24,"#ffd444",3);
      const h=y+Math.min(0,t/(1-q.offset))*355;
      if(t<0&&t<q.offset-1)continue;
      if(t>=0&&t<.2)pixelRing(x,y,Math.ceil(5+t*95),"#ff6466",3);
      pixelLine(x,h,x,h-40,t<0?"#b51928":"#f3224b",7);pixelLine(x,h,x,h-40,"#fff097",3);
      plot(x,h-34,21,4,t<0?"#ffd334":"#ffb761");plot(x,h-45,5,8,"#ffdf88");
      if(t>=trigger){
        for(let i=0;i<2;i++)polarBeam(polarTrack({x:x-(i?0:span),y:y-(i?span:0)},i*Math.PI/2,span*2),t-trigger,true);
      }
    }else if(kind==="fire"){
      ctx.save();ctx.globalAlpha=Math.min(1,3-q.t);
      for(let i=-2;i<=2;i++){
        const s=14+10*Math.sin(15*t+i*7);
        plot(x+i*7,y-s/2,9,s+7,"#d61622");plot(x+i*7,y-s/4,5,s/2,"#ffb817");
      }
      ctx.restore();
    }else if(kind==="dragon"){
      if(t<0){polarBeam(q,t,false);continue}
      ctx.save();ctx.translate(x,y);ctx.rotate(q.aim);
      redCrescent(-54,0,67,1.32,2.64,1.05);
      for(let i=-20;i<=20;i++){
        const v=i*3,u=-v*v/90;
        plot(u,v,17,7,"#be1024");plot(u+5,v,10,5,"#ffb21c");plot(u+9,v,4,5,"white");
      }
      for(let j=0;j<22;j++){
        const u=-5*j,v=10*Math.sin(j*.44-t*15);
        plot(u,v,10,23-j,"#ed201f");plot(u,v,7,13-j*.5,"#ffd644");
      }
      for(const s of [-1,1]){
        pixelLine(-4,0,-31,s*23,"#ffe95c",4);
        pixelLine(-5,s*5,24,s*8,"#ffac12",6);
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
    if(e.echo){
      const y=e.y-75+Math.sin(run.t*4)*3;
      for(const dx of e.echo<0?[0]:[-7,7]){
        diamond(e.x+dx,y,7,"#492000");diamond(e.x+dx,y,5,"#ffdb22");
        diamond(e.x+dx,y,2,"#ffffff");
      }
    }else if(e.enraged)polarRing(e,43,"#ffc120");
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
    plot(length/2,0,length,5,"#ffdf55");
    for(let x=11;x<length;x+=47)plot(x,Math.sin(x)*t*115,10,3,"#ffdc63");
  }else{
    plot(length/2,0,length,5,"#521121");plot(length/2,0,length,2,"#ffd03d");
    for(let x=20+(run.t*128)%64;x<length;x+=64)
      for(const s of [-1,1])pixelLine(x-7,s*5,x,0,"#fff2b4",2);
  }
  ctx.restore();
}
function polarRing(p,r,col){
  pixelRing(p.x,p.y,r,col,3);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4+run.t*.6,b=polarPoint(p,a,r),d=polarPoint(p,a+Math.PI/4,r);
    pixelLine(b.x,b.y,d.x,d.y,col,2);
    plot(b.x,b.y,6,6,"#fff496");
  }
}

// Render on the combat pixel grid. Gold marks anticipation, scarlet the active edge.
function redCrescent(x,y,r,angle,span,flat=1,ice=false){
  const steps=Math.ceil(r*span/3);
  for(let layer=0;layer<3;layer++)for(let i=0;i<=steps;i++){
    const u=i/steps,a=angle-span*(1-u),w=Math.sin(Math.PI*u)**.7;
    const dx=Math.cos(a),dy=Math.sin(a)*flat;
    const d=r*(.82+.18*u),thick=Math.max(2,w*Math.min(21,r*.16));
    const px=x+d*dx,py=y+d*dy;
    if(!layer)plot(px,py,thick+4,thick+4,ice?"#ad0b14":"#9e072c");
    if(layer===1)plot(px,py,thick,thick,ice?"#ff8416":"#ff1a3e");
    if(layer===2)plot(px+dx*thick*.24,py+dy*thick*.24,2+thick*.34,2+thick*.34,"#fff6d9");
    if(layer===2&&i%4===0){
      const k=thick*(1+.45*Math.sin(i*37));
      plot(px-dx*k,py-dy*k,4,3,ice?"#ffcb22":"#ff4056");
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
    const col=ice?"#ff5909":"#fe2240";
    pixelLine(x,y,x+u,y+v,col,4);
    if(ice){
      const h=l*(1-f)*(.6+i%3*.35);
      pixelLine(x+u*.56,y+v*.58,x+u,y+v-h,"#cc1129",9);
      pixelLine(x+u*.61,y+v*.6,x+u,y+v-h,"#ffdb27",4);
    }
    const dx=x+u*(.6+f),dy=y+v-f*(1-f)*l*5;
    plot(dx,dy,6,7,ice?"#fa4d0d":"#381334");
    plot(dx,dy-3,5,2,ice?"#ffef85":"#ffa369");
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
      const r=Math.min(blossomEdge*(c.scale||1),blossomRadius*(c.scale||1)+age*(c.n%2?310:-400));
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
    for(const q of k===5?c.clones:[c.move,c.cross]){
      if(!q||q.t<0||q.t>.4)continue;
      const tip=polarPoint(q,q.aim,q.length*Math.min(1,q.t/.115));
      if(q.t<.2)redCrescent(tip.x,tip.y,65,q.aim-1.8+q.t*16,2.45);
      polarRupture(tip.x,tip.y+25,q.t-.115,k===0);
    }
  }
}

function polarWalk(frame,phase){
  const {tile,x,y,w,h}=frame;
  const swing=Math.sin(phase);
  // Boots, shins and knees follow opposite phases, with a planted heel on contact.
  for(const side of [-1,1]){
    const lift=Math.max(0,Math.cos(phase)*side),foot=side*(6+swing*10);
    const knee=side*6+lift*6+side*swing*4,sole=-2-lift*7;
    for(const [size,color] of [[9,"#0b0a16"],[6,side<0?"#272031":"#403348"]]){
      pixelLine(side*5,-24,knee,-14-lift*3,color,size);
      pixelLine(knee,-14-lift*3,foot,sole-3,color,size);
    }
    plot(foot+2,sole,11,4,"#100d19");plot(foot+3,sole-2,8,2,"#73657a");
  }
  for(let i=0;i<10;i++){
    const dx=-8-i*1.5,sway=Math.sin(phase+i*.38)*2;
    plot(dx,-23+sway,4,12-i,"#68152b");plot(dx,-19+sway,4,2,"#c22e42");
  }
  const hem=tile.height-18;
  ctx.drawImage(tile,0,0,tile.width,hem,x,y,w,h*hem/tile.height);
}
function startInterception(e){
  run.intercept={t:0};
  run.cue=null;run.noticeTime=0;ui.notice.hidden=true;ui["boss-hud"].hidden=true;
  run.player.x=0;run.player.y=110;
  e.x=64;e.y=-53;e.aim=wyrmAim(e,run.player);e.prev={x:e.x,y:e.y};
  for(const dog of patrol(run.player)){dog.x=0;dog.y=110}
  playTone(74,.8,"sawtooth");
}
function advanceInterception(dt){
  const scene=run.intercept,old=scene.t,t=scene.t+=dt;
  const crossed=s=>old<s&&t>=s;
  if(crossed(.48))sample("shock",.24);
  if(crossed(1.68))playTone(1140,.18,"triangle");
  if(crossed(2.03)){sample("cut",.4);naitoNote(1250,70,.36,"triangle",0,.22)}
  if(crossed(2.28)){run.polarMusic="silent";syncMusic();sample("boom",.32);run.severed=true}
  if(crossed(2.76)){run.polarMusic="battle";syncMusic()}
  if(t>=8.3){
    delete run.intercept;
    run.player.hurt=1;updateHud();
  }
}
function cutPlane(side,shift){
  ctx.beginPath();ctx.moveTo(-480,160);ctx.lineTo(480,-320);
  ctx.lineTo(480,side*600);ctx.lineTo(-480,side*600);ctx.closePath();
  ctx.clip();ctx.translate(-side*shift,side*shift*.52);
}
function severedLab(time,age=9){
  const shift=6*clamp(age*5,0,1);
  for(const side of [-1,1]){
    ctx.save();cutPlane(side,shift);drawLaboratory(time);ctx.restore();
  }
  pixelLine(-188,14,192,-176,"#160e23",10);
  pixelLine(-188,14,192,-176,age<.4?"#ffffff":"#ff3451",3);
  if(age<.75)return;
  ctx.save();ctx.translate(0,-139);
  plot(0,0,144,33,"#170c1cf5");
  for(const s of [-1,1])plot(0,16*s,144,3,"#f52847");
  ctx.font="bold 23px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillStyle="#ff304c";ctx.fillText("! ERROR !",Math.sin(time*14)> .91?3:0,1);
  ctx.restore();
}
function exNight(x,y,w,h,time){

  for(let i=0;i<44;i++){
    const u=(i*173+time*8)%w,b=(i*83+time*(6+i%11))%h;
    plot(x-w/2+u,y+h/2-b,2,3,i%4?"#c57bba85":"#ff7069af");
  }
}
function drawInterception(W,H){
  const t=run.intercept.t,age=t-2.28;
  const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
  const back=ease((t-7.07)/1.23),center=-80+190*back;
  const zoom=back+(1-back)*Math.min(1.35,W/492,H/411)*(1+.15*ease(t/1.7)-.17*ease(age/.4));
  const shake=stillCamera.matches?0:Math.max(0,1-Math.abs(age)*2)*8;
  ctx.save();
  ctx.translate(W/2+Math.sin(t*133)*shake,H/2+Math.cos(t*103)*shake);
  ctx.scale(zoom,zoom);ctx.translate(0,-center);
  drawGround(0,center,false,run.t+t-8.3,W/zoom+50,H/zoom+50);
  if(back>0){ctx.save();ctx.globalAlpha=back;drawPlayer(run.player);ctx.restore()}
  if(age<1){
    for(const side of [-1,1]){
      ctx.save();cutPlane(side,0);
      ctx.translate(-side*ease(age)*62,-80-105*(1-ease(t/.63))+side*ease(age)*33);
      ctx.rotate(side*ease(age)*.68);
      ctx.globalAlpha=1-ease(age);
      drawLegend({x:0,y:0,direction:"front",hit:0});
      ctx.restore();
    }
  }
  if(t<1.88){
    ctx.save();ctx.globalAlpha=ease(t/.6)*(1-ease((t-1.55)/.33));
    polarRing({x:0,y:-80},70+60*(1-ease(t/.7)),"#ffd17e");ctx.restore();
  }
  if(t>1.62&&t<2.87){
    const f=ease((t-1.92)/.24);
    ctx.save();ctx.globalAlpha=1-ease(age/.54);
    for(const [n,col] of [[age<0?4:21,"#ff123c"],[age<0?2:9,"#fff9dc"]])
      pixelLine(-310,75,310,-235,col,n);
    for(let i=6;i>=0;i--){
      const u=-320+ease((t-1.92-i*.022)/.24)*532;
      polarKnight({x:u,y:-80-u/2},-.46,f<.3?3:4,i?.58-i*.08:1,!!i);
    }
    ctx.restore();
  }
  if(age>=0){
    if(age<1.5)for(let i=0;i<118;i++){
      const a=i*2.4,r=age*(50+i%19*15);
      const x=r*Math.cos(a),y=-80+r*Math.sin(a)+110*age*age;
      plot(x,y,4+i%6,4+i%4,i%3?"#301829":"#ffb352");
      plot(x,y-3,4,2,"#ff5947");
    }
    const f=ease((age-.37)/1.14);
    const stride=back*15.71;
    const pos={x:212-84*f-64*back,y:-186+65*f+68*back,walking:back>0,stride};
    polarKnight(pos,2.1,age<.64?5:age<1.47?6:1);
    if(age<.42)redCrescent(0,-80,178,age*9,2.8);
  }
  ctx.restore();
  const bars=Math.min(48,H*.1)*(1-ease((t-7.88)/.42));
  for(const y of [0,H])plot(W/2,y,W,2*bars,"#070815");
  const final=t>2.5;
  ctx.save();ctx.globalAlpha=final?ease((t-2.5)/.15)*(1-ease((t-3.45)/.2)):ease((t-.45)/.32)*(1-ease((t-1.63)/.28));
  ctx.textAlign="center";ctx.textBaseline="middle";
  const y=H*.77,w=Math.min(W*.94,520);
  plot(W/2,y,w,62,"#0b0714eb");
  for(const s of [-1,1])plot(W/2,y+s*31,w,2,final?"#ff2546":"#ffd070");
  ctx.fillStyle=final?"#ff7382":"#ffd887";ctx.font="bold 12px monospace";
  ctx.fillText(final?"ERROR  //  伝説の戦士 撃破":"特殊戦闘　◆　一騎打ち",W/2,y-14);
  ctx.fillStyle="#fff4de";ctx.font="bold 23px sans-serif";
  ctx.fillText(final?"████████":"伝説の戦士",W/2,y+9,w-14);
  ctx.restore();
  if(t>3.65&&t<7.14)polarPortrait(W,H,t-3.65,ease);
}

function polarPortrait(w,h,t,ease){
  const narrow=w<h,pan=stillCamera.matches?1:ease(t/2.18);
  const scale=Math.min(h/1050,w/(narrow?540:1170))*(1+.82*(1-pan));
  const x=w*(narrow?.5:.245)-320*scale,y=(h-1086*scale)*(narrow?.24:.13);
  ctx.save();
  ctx.globalAlpha=1-ease((t-3.15)/.34);
  ctx.fillStyle="#090811";ctx.fillRect(0,0,w,h);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(enemyArt.polar.image,0,0,591,1086,x,y,591*scale,1086*scale);
  const shade=ctx.createLinearGradient(x,0,x+591*scale,0);
  for(const [u,col] of [[0,"#090811"],[.11,"#09081100"],[.77,"#09081100"],[1,"#090811"]])shade.addColorStop(u,col);
  ctx.fillStyle=shade;ctx.fillRect(x-1,0,591*scale+3,h);
  const cx=w*(narrow?.5:.716),cy=h*(narrow?.75:.54),span=Math.min(w*(narrow?.9:.52),h*1.24),size=span/10;
  const veil=ctx.createLinearGradient(0,cy-size*2,0,cy+size*2);
  [0,.5,1].forEach((v,i)=>veil.addColorStop(v,i===1?"#090811ef":"#09081100"));
  ctx.fillStyle=veil;ctx.fillRect(0,cy-size*2,w,size*4);
  for(let i=0;i<78;i++){
    const a=(i*173+t*(17+i%24))%w,b=h-(i*83+t*(30+i%51))%h;
    plot(a,b,2+i%4,2,i%5?"#fd214887":"#ffa050");
  }
  ctx.translate(cx,cy);
  ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.globalAlpha*=ease(t/.28);
  const len=span*.49*ease(t/.55);
  for(const sign of [-1,1])plot(sign*(len*.5+size*.1),size*1.12,len,2,"#e32a42");
  ctx.font="bold "+size*.51+"px serif";ctx.fillStyle="#ffc980";
  ctx.fillText("伝 説 の 剣 士",0,-size*.83);
  ctx.fillText("★",0,size*1.12);
  const impact=ease((t-.57)/.17);
  ctx.globalAlpha*=impact;
  ctx.font="900 "+size+"px serif";
  ctx.shadowColor="#ed1537";ctx.shadowBlur=12;
  ctx.fillStyle="#fff2da";ctx.fillText("ヨシフ・スターリン",0,size*.22,span);
  ctx.restore();
}
