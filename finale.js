"use strict";
let difficulty="normal",finaleUrl;
const tiers={
  easy:{mob:.78,boss:.68,damage:.65,speed:.87,density:1.2,order:[5,9,6,7,10,11,13,15,16,12]},
  normal:{mob:1,boss:1,damage:1,speed:1,density:1.35,order:[9,6,10,15,16,13,12,11,7,5]},
  hard:{mob:1.14,boss:1.27,damage:1.18,speed:1.13,density:1.55,order:[6,11,10,16,15,12,13,7,9,5]}
};
function chooseTier(id){
  difficulty=id;
  ui.fifteen.querySelector("small").textContent=id==="hard"?"伝説の戦士 → たいT":"最終戦・伝説の戦士";
  for(const b of ui.difficulty.children)b.setAttribute("aria-pressed",String(b.value===id));
}
function balance(){return tiers[run?.difficulty||difficulty]}
function beginFinale(){
  if(run.difficulty!=="hard" || (run.limit!==900&&!run.ex&&!run.rush) || !run.finalBattle || run.finale)return;
  run.finale=true;
  run.threats=[];run.waves=[];
  spawnEnemy(17,175,-Math.PI/2);
  const e=run.enemies.at(-1);
  if(run.ex)e.type={...e.type,name:"真・最終古代兵器たいT Naito"};
  e.fire=1.35;
  openLaboratory(e);
  syncMusic();
}
// All times below are measured from the impact, including the warning (negative).
const quarterTurn=Math.PI/2;
function lockEyes(e,c,p){
  c.x=p.x;c.y=p.y;
  const sign=e.right?1:-1;
  const aim=Math.atan2(p.y-e.y-12,p.x-e.x-sign*39.5);
  c.rays=[0,1].map(i=>({x:e.x+sign*(31+i*17),y:e.y+6+i*12,aim,length:1600}));
  if(c.rage)for(const side of [-1,1]){
    const eye=c.rays[side*sign>0?1:0];
    c.rays.push({...eye,aim:aim+side*55*Math.PI/180});
  }
}
function brokenLane(x,y,a,rage){
  return Math.abs(Math.sin(2*(Math.atan2(y,x)-a)))<(rage?.53:.67);
}
function ruptureBeat(c,t){
  const period=c.last?.82:c.rage?.94:1.14;
  const first=c.rage?.68:.88;
  const i=Math.min(c.beats-1,Math.max(0,Math.floor((t-first+.43)/period)));
  const pattern=c.last?[0,2,-1,1,3]:c.rage?[0,2,1,-1]:[0,2];
  const gap=c.gap+pattern[i]*Math.PI/8;
  const outer=c.rage && i%2===1;
  return {age:t-first-period*i,gap,previous:c.gap+pattern[Math.max(0,i-1)]*Math.PI/8,
    inner:outer?164:88,outer:outer?249:c.rage?166:255,period,i};
}
const stompSafe=190,stompReturn=1.05;
const stormEcho=1.28,stormReset=1.82;
function tickNaito(e,p,dt){
  if(e.burns){
    e.burns=e.burns.filter(b=>(b.life-=dt)>0);
    if(e.burns.length)areaHurt(14,h=>e.burns.some(b=>distance(h,b)<b.r));
  }
  if(e.sparks)e.sparks=e.sparks.filter(b=>run.t-b.at<.38);
  e.hit-=dt;
  // Once emitted a wave is independent of the next cast or phase.
  e.pressure=(e.pressure||[]).filter(w=>{
    w.r+=570*dt;
    if(w.r>630)return false;
    areaHurt(29,h=>Math.abs(distance(h,w)-w.r)<20&&!brokenLane(h.x-w.x,h.y-w.y,w.gap,w.rage));
    return true;
  });
  const rage=!!e.enraged,last=e.hp<=e.maxHp*.15;
  const d=distance(e,p),a=Math.atan2(p.y-e.y,p.x-e.x);
  if(!e.action){
    e.right=p.x>e.x;
    if(d>150)frontMove(e,a,Math.min(d-150,dt*(d>380?540:165)));
    e.fire-=dt*(run.ex?1.6:1);
    if(e.fire>0)return;
    if(last && e.lastStand===false)e.phase=4;
    e.lastStand=last;
    const order=rage?["storm","hand","phoenix","stomp","tundra","eyes","kiln"]:["stomp","hand","eyes"];
    const kind=order[e.phase++%order.length];
    const delay=kind==="eyes"?(rage?.68:.57):kind==="hand"?(rage?.76:.88):(rage?.88:.76);
    const c=e.action={kind,started:run.t,t:0,delay,x:p.x,y:p.y,rage,last,count:0};
    if(stolenSkills[kind])beginImitation(c,e,p);
    if(kind==="hand"){
      c.gap=Math.round(a/(Math.PI/8))*Math.PI/8+(e.phase%2?Math.PI/4:0);
      c.beats=last?5:rage?4:2;
    }
    if(kind==="eyes")lockEyes(e,c,p);
    if(!c.mimic)naitoNote(80,440,delay);
  }
  const c=e.action;
  c.t+=dt;
  if(c.mimic)return tickImitation(c,e,p);
  const t=c.t-c.delay;
  if(t<0)return;
  if(!c.hit){
    c.hit=true;naitoBeat(e,c,c.kind,1+c.count*.09);
  }
  if(c.kind==="stomp"){
    if(t<.16)areaHurt(35,h=>distance(h,c)<128);
    const reverse=c.rage&&c.count%2===1;
    if(reverse && t>=stompReturn&&t<stompReturn+.15)areaHurt(32,h=>distance(h,c)>stompSafe&&distance(h,c)<520);
    if(t<(reverse?stompReturn+.21:.2))return;
    if(c.count<(c.last?5:c.rage?3:2)){
      c.count++;c.x=p.x;c.y=p.y;c.t=0;c.hit=false;
      c.delay=c.last?.82:c.rage?.88:.7;
      return;
    }
  }else if(c.kind==="hand"){
    if(t<.17)areaHurt(34,h=>distance(h,c)<120);
    const b=ruptureBeat(c,t);
    if(b.i<c.beats){
      if(b.age>=0&&b.age<.17){
        if(c.burst!==b.i){
          c.burst=b.i;naitoBeat(e,c,"pulse",1+b.i*.16);
          e.pressure.push({x:c.x,y:c.y,r:b.age*570,gap:b.gap,rage:c.rage});
        }
        areaHurt(32,h=>{
          const r=distance(h,c);
          return r<b.inner || (r>b.outer&&r<630) || (r<630&&!brokenLane(h.x-c.x,h.y-c.y,b.gap,c.rage));
        });
      }

      if(b.i<c.beats-1||b.age<.52)return;
    }
  }else{
    if(t<.15)areaHurt(29,h=>c.rays.some(r=>lineGap(h,r)<(c.rage?19:24)));
    if(t<.18)return;
    if(c.count<(c.last?7:c.rage?5:3)){
      c.count++;c.t=0;c.hit=false;
      c.delay=c.last?.49:c.rage?.54:.43;
      e.right=p.x>e.x;
      lockEyes(e,c,p);
      playTone(220,.12,"triangle");
      return;
    }
  }
  resolveNaito(e,c);e.action=null;e.fire=c.last?.13:c.rage?.2:.38;
}
function voidGate(x,y,r,hue,spin){
  ctx.save();ctx.translate(x,y);ctx.scale(1,.28);
  ctx.fillStyle="#0c061a";ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
  for(let j=0;j<3;j++){
    ctx.strokeStyle=[hue,"#ffeaff",hue][j];ctx.lineWidth=j===1?4:9;
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4+spin*(j===1?1:-1);
      ctx.beginPath();ctx.arc(0,0,r+j*9,a,a+.68);ctx.stroke();
    }
  }
  ctx.restore();
}
function giantLimb(c,t,hue){
  const foot=c.kind==="stomp",open=clamp((c.t/.18),0,1)*clamp((.43-t)/.18,0,1);
  if(open<=0)return;
  const y=-Math.min(205,height*.29);
  ctx.save();
  voidGate(0,y,106*open,hue,run.t*2);
  ctx.beginPath();ctx.rect(-164,y,328,320);ctx.clip();
  const lift=clamp(-t/.36,0,1),exit=clamp((t-.09)/.29,0,1);
  ctx.translate(0,y*(1-(1-lift)**3+exit*exit));
  titanArmor(foot,hue);
  ctx.restore();
}
// Bevels, seams and rivets share a four-pixel grid.
function titanArmor(foot,hue){
  const ink="#100e22",shadow="#26223f",steel="#535379",lit="#a4b3d1",white="#f6faff";
  const brass="#cb7434",gold="#ffcf72";
  const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  function shell(x,y,w,h,cut,base=steel){
    box(x-cut,y+cut,w+2*cut,h-2*cut,ink);
    box(x-1,y,w+2,h,ink);
    box(x,y+1,w,h-2,base);
    box(x-cut+1,y+cut,w+2*cut-2,h-2*cut,base);
    box(x,y+1,w,1,lit);box(x,y+1,Math.ceil(w*.45),1,white);
    box(x-cut+1,y+cut,1,h-2*cut,lit);
    box(x+w-2,y+2,2,h-3,shadow);
    box(x,y+h-3,w,2,shadow);
  }
  function bolt(x,y){box(x-1,y-1,3,3,ink);box(x,y,1,1,gold)}
  function crest(x,y){
    for(let j=-6;j<=6;j++){
      const w=6-Math.abs(j);
      box(x-w,y+j,w*2+1,1,ink);
      if(w>0)box(x-w+1,y+j,w*2-1,1,w===1?brass:hue);
      if(w>2)box(x-w+3,y+j,w*2-5,1,white);
    }
  }
  ctx.save();ctx.scale(4,4);
  const mid=foot?-7:0;
  shell(mid-11,-69,22,49,3,shadow);
  for(let j=0;j<4;j++){
    const y=-58+j*8;
    shell(mid-10,y,21,11,3);
    box(mid-7,y+2,3,6,lit);box(mid+5,y+2,2,6,shadow);
    box(mid-3,y+2,5,6,ink);box(mid-1,y+2,1,6,hue);
  }
  if(foot){
    // A high greave, overlapping instep plates, toe cap and split tread.
    shell(-20,-35,27,18,3);
    for(let j=0;j<6;j++)box(-17+j,-32+j*2,2,3,lit);
    crest(-6,-27);
    shell(-20,-20,24,13,2,shadow);
    shell(-20,-13,35,11,3);
    for(let i=0;i<4;i++){
      const x=-3+i*5,y=-21+i*3;
      shell(x,y,7,9,2);
      box(x+1,y+2,2,4,lit);box(x+4,y+2,1,4,hue);
    }
    shell(15,-10,10,9,2);
    box(18,-8,6,2,lit);box(17,-8,4,1,white);
    shell(-21,-13,8,10,2,brass);bolt(-17,-9);
    box(-23,-5,49,5,ink);box(-22,-4,47,1,gold);
    for(let i=0;i<8;i++){
      const x=-22+i*6;
      box(x,-2,5,4,ink);box(x,-2,4,1,steel);box(x+1,0,3,1,hue);
    }
  }else{
    // Foreshortened knuckle plates and curled fingertips under a diagonal thumb.
    shell(-15,-36,30,12,3,shadow);
    box(-15,-34,30,2,brass);box(-14,-34,26,1,gold);
    for(const x of [-12,-8,8,12])bolt(x,-30);
    shell(-16,-26,32,17,4);
    for(let j=0;j<4;j++){
      const x=-17+j*9,y=[-15,-17,-16,-13][j];
      shell(x,y-6,6,11,2,shadow);
      box(x+1,y-4,2,5,lit);
      shell(x,y,6,12,2);
      box(x,y+2,4,2,lit);box(x,y+2,2,1,white);
      box(x+1,y+5,4,2,ink);box(x+1,y+5,3,1,hue);
      shell(x,y+9,6,8,2,shadow);
      box(x,y+11,4,1,lit);box(x+1,y+14,4,1,brass);
    }
    crest(0,-30);
    shell(-22,-23,8,14,3,shadow);
    for(let j=0;j<3;j++){
      const x=-20+j*5,y=-17-j*2;
      shell(x,y,7,9,2,j===2?brass:steel);
      box(x+1,y+2,4,1,j===2?gold:white);
    }
    bolt(-7,-16);
  }
  ctx.restore();
}
function shatteredFloor(t,r,hue){
  if(t<0)return;
  for(let i=0;i<12;i++){
    ctx.save();ctx.rotate(i*Math.PI/6+.13*Math.sin(i*7));
    let x=10,y=0;
    for(let j=1;j<=6;j++){
      const u=j*r/6,v=Math.sin(i*41+j*7)*11;
      if(u>t*1450)break;
      pixelLine(x,y,u,v,"#100b20",9-j);
      if(t<.38)pixelLine(x,y,u,v,hue,3);
      if(j===4)pixelLine(x,y,x+32,y+23,"#100b20",4);
      x=u;y=v;
    }
    if(t<.42){
      const s=1-t/.42;
      plot(55+210*t,7*i%15,13*s,17*s,"#251932");
      plot(48+210*t,7*i%15,5*s,12*s,hue);
    }
    ctx.restore();
  }
}
function rimMarks(r,color,active=false){
  ctx.save();ctx.strokeStyle=color;ctx.lineWidth=active?4:2;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    ctx.beginPath();ctx.arc(0,0,r,a-.13,a+.13);ctx.stroke();
  }
  ctx.restore();
}
// Tint the floor only. The cutouts use the same polar limits as the hit test.
function drawNaitoFloor(c){
  if(!c||c.rays)return;
  if(c.mimic)return drawImitation(c,true);
  const t=c.t-c.delay;
  ctx.save();ctx.translate(c.x,c.y);
  ctx.fillStyle="#ff243324";
  ctx.beginPath();
  if(t<0)ctx.arc(0,0,c.kind==="stomp"?128:120,0,Math.PI*2);
  else if(c.kind==="stomp"&&c.rage&&c.count%2===1){
    ctx.arc(0,0,520,0,Math.PI*2);
    ctx.moveTo(stompSafe,0);ctx.arc(0,0,stompSafe,0,Math.PI*2);
  }else if(c.kind==="hand"){
    const b=ruptureBeat(c,t),half=Math.asin(c.rage?.53:.67)/2;
    if(b.age<=.17){
      ctx.arc(0,0,630,0,Math.PI*2);
      for(let i=0;i<4;i++){
        const a=b.gap+i*quarterTurn;
        ctx.moveTo(b.inner*Math.cos(a-half),b.inner*Math.sin(a-half));
        ctx.arc(0,0,b.inner,a-half,a+half);
        ctx.arc(0,0,b.outer,a+half,a-half,true);ctx.closePath();
      }
    }
  }
  ctx.fill("evenodd");ctx.restore();
}

// Stagger the jets along the actual fracture. Seed the shapes by joint so they
// stay stable between frames and on the second player's screen.
function fissureJet(x,y,seed,age,rage){
  if(age<0||age>.34)return;
  const f=age/.34,k=Math.sin(Math.PI*Math.sqrt(f));
  const red=rage?"#7724cf":"#2167ee",light=rage?"#e193ff":"#4cefff";
  const lean=Math.sin(seed*7)*18;
  ctx.save();ctx.translate(x,y);
  ctx.globalAlpha=1-f*f;
  for(const side of [-1,1,0]){
    const h=k*(side?29+seed%4*7:65+seed%5*11);
    const rows=Math.ceil(h/4);
    for(let i=0;i<rows;i++){
      const u=i/rows,w=Math.ceil((1-u)*(side?6:12));
      const dx=side*(9+21*u)+lean*u+Math.sin(u*8+seed+f*4)*4;
      const px=3*Math.round(dx/3);
      plot(px,-4*i,2*w+4,5,red);
      plot(px,-4*i,2*w,4,light);
      if(!side&&u<.76)plot(px,-4*i,w,4,"#fff9df");
    }
  }
  for(let n=0;n<6;n++){
    const vx=Math.sin(seed+n*17)*(35+n*7);
    const px=Math.round(vx*f),py=Math.round(-f*(1-f)*(180+42*n));
    if(n%2)plot(px,py,3,7,light);
    else{
      plot(px,py,8,7,"#1b102c");plot(px,py-2,6,3,"#694262");
      plot(px,py+3,5,2,light);
    }
  }
  ctx.restore();
}
function drawRupture(c,t,hue){
  const b=ruptureBeat(c,t);
  if(b.i>=c.beats)return;
  ctx.save();
  const hot=b.age>=0&&b.age<.17;
  if(b.age>.17)ctx.globalAlpha=.32;
  if(t>=0){
    rimMarks(b.inner,hot?hue:"#ff6468",hot);
    rimMarks(b.outer,hot?hue:"#ff6468",hot);
  }
  for(let i=0;i<4;i++){
    ctx.save();ctx.rotate(b.gap+i*quarterTurn+Math.PI/4);
    let x=0,y=0;
    for(let j=1;j<=13;j++){
      const u=j*36,v=Math.sin(j*37+i*11)*13;
      if(t>=0 && b.i===0 && u>t*1600)break;
      if(t>=0){
        pixelLine(x,y,u,v,"#170923",8);
        const pulse=Math.abs(b.age+.26-j*.021)<.055;
        pixelLine(x,y,u,v,hot||pulse?"#fff3cd":hue,hot?7:pulse?5:3);
        if(j%2===0)pixelLine(x,y,x+27,y+31,hue,4);
      }
      x=u;y=v;
    }
    ctx.restore();
  }
  ctx.restore();

}
function drawJets(c,t){
  const b=ruptureBeat(c,t);
  if(b.age>=0&&b.age<.43){
    for(let i=0;i<4;i++){
      const a=b.gap+i*quarterTurn+Math.PI/4;
      for(let j=2;j<=10;j+=2){
        const u=j*36,v=Math.sin(j*37+i*11)*13;
        fissureJet(u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a),
          i*11+j,b.age-(j-2)*.011,c.rage);
      }
    }
  }

}
function drawNaito(e){
  for(const w of e.pressure||[]){
    const half=Math.asin(w.rage?.53:.67)/2;
    ctx.save();ctx.translate(w.x,w.y);
    ctx.globalAlpha=clamp((630-w.r)/65,0,1);
    for(let i=0;i<4;i++){
      const a=w.gap+i*quarterTurn;
      ctx.beginPath();ctx.arc(0,0,w.r,a+half,a+quarterTurn-half);
      ctx.strokeStyle=w.rage?"#bc64ff":"#36dfff";ctx.lineWidth=9;ctx.stroke();
      ctx.strokeStyle="#fffaff";ctx.lineWidth=3;ctx.stroke();
    }
    ctx.restore();
  }
  const c=e.action,t=c?c.t-c.delay:0;
  const hue=e.enraged?"#c77bff":"#54ebff";
  if(c?.kind==="hand"){ctx.save();ctx.translate(c.x,c.y);shatteredFloor(t,240,hue);drawRupture(c,t,hue);drawJets(c,t);ctx.restore()}
  ctx.save();ctx.translate(e.x,e.y);ctx.scale(e.right?1:-1,1);
  if(e.enraged){
    const age=run.t-(e.awake??0);
    if(age<1.4)pixelRing(0,0,age*410,hue,8);
    for(let i=0;i<16;i++){
      ctx.rotate(Math.PI/8);
      plot(0,115,8,36+12*Math.sin(run.t*4+i),hue);
      plot(0,132,4,18,"#f4d9ff");
    }
  }
  if(e.hit>0)ctx.globalAlpha=.84;
  ctx.drawImage(enemyArt.naito.image,-96,-140,192,256);
  if(e.enraged){
    for(const [x,y] of [[31,6],[48,18]]){
      plot(x,y,27,4,"#9a39fc");plot(x,y,12,7,"#de91ff");plot(x,y,8,4,"#ffffff");
    }
  }
  ctx.restore();
  drawNaitoBeats(e);
  if(c==null)return;
  if(c.mimic)return drawImitation(c,false);
  if(c.rays){
    if(t>=.15)return;
    for(const r of c.rays){
      const x=r.x+Math.cos(r.aim)*r.length,y=r.y+Math.sin(r.aim)*r.length;
      if(t<0){
        ctx.save();ctx.strokeStyle="#ff9b99";ctx.lineWidth=2;
        ctx.setLineDash([18,10]);ctx.beginPath();ctx.moveTo(r.x,r.y);ctx.lineTo(x,y);ctx.stroke();ctx.restore();
      }else{pixelLine(r.x,r.y,x,y,"#1a1838",34);pixelLine(r.x,r.y,x,y,hue,26);pixelLine(r.x,r.y,x,y,"#fffef2",12)}
      pixelRing(r.x,r.y,t<0?10-22*t:10,"#fff5ff",3);
    }
    return;
  }
  const foot=c.kind==="stomp",radius=foot?128:120;
  ctx.save();ctx.translate(c.x,c.y);
  if(foot)shatteredFloor(t,177,hue);
  if(t<0){
    ctx.globalAlpha=.85;
    rimMarks(radius,"#ff876c");
  }else if(t<.17)impactRays(0,0,116+170*t,t,hue,22);
  giantLimb(c,t,hue);
  if(foot&&c.rage&&c.count%2===1&&t>=0){
    const live=t>=stompReturn;
    rimMarks(stompSafe,t<.16?"#ff9666":"#68ffde",live);
    rimMarks(stompSafe+Math.max(0,stompReturn-t)*310,live?hue:"#ff7373");
  }
  ctx.restore();
}


// Violet imitations use a shared timeline for damage, floor cues and sprites.
const stolenSkills={
  storm:"紫電・残響雷",
  phoenix:"冥炎・双翼不死鳥",
  tundra:"永久凍土・逆巻く氷獄",
  kiln:"灼熱炉・連鎖融解"
};
function beginImitation(c,e,p){
  c.mimic=true;c.aim=Math.atan2(p.y-e.y,p.x-e.x);
  c.marks=[];c.delay=0;
  if(c.kind==="storm")c.total=4;
  if(c.kind==="phoenix")c.total=15;
  announce(c.last&&c.kind==="kiln"?"\u7d2b\u96fb\u7740\u706b  BURST":stolenSkills[c.kind],1.05);
  naitoNote(148,({storm:1380,phoenix:740,tundra:980,kiln:55})[c.kind],.44);
}
function tickImitation(c,e,p){
  const t=c.t;
  let end;
  if(c.kind==="storm"){
    if(!c.count||c.count<c.total&&t>=c.at+stormReset)stormWave(c,p);
    if(t>=c.at&&!c.fired){
      c.fired=true;
      naitoBeat(e,c.marks[0],c.count===1?"storm":"echo",.8+c.count*.15);
    }
    if(t>=c.at&&t<c.at+.14)areaHurt(c.count===1?26:28,h=>c.marks.some(m=>distance(h,m)<m.r));
    const echo=t-c.at-stormEcho;
    if(echo>=0&&!c.repeated){
      c.repeated=true;
      naitoBeat(e,c.marks[0],"echo",1.6);
    }
    if(echo>=0&&echo<.14)areaHurt(28,h=>c.marks.some(m=>distance(h,m)<m.r));
    end=c.at+stormReset;
  }else if(c.kind==="phoenix"){
    const interval=c.last?.66:.78;
    if(c.marks.length<c.total && t>=c.marks.length*interval){
      const a=c.aim+c.marks.length*quarterTurn;
      c.marks.push({x:p.x,y:p.y,at:t+.62,a,branches:c.marks.length>=9?[-Math.PI/3,0,Math.PI/3]:forks});
    }
    for(const m of c.marks){
      const age=t-m.at;
      if(age>=0&&!m.flown){m.flown=true;naitoBeat(e,birdPosition(m,0),"wing")}
      if(age>=.34&&!m.split){m.split=true;naitoBeat(e,m,"wing")}
      if(age>=0&&age<.68){
        const birds=age<.34?[birdPosition(m,age)]:m.branches.map(a=>forkPoint(m,a,age));
        areaHurt(30,h=>birds.some(b=>distance(h,b)<49));
      }
      if(age>=.68&&!m.landed){
        m.landed=true;
        for(const a of m.branches){
          const b={...forkPoint(m,a,.68),r:136,life:3};
          (e.burns??=[]).push(b);
          naitoBeat(e,b,"flare");
          areaHurt(24,h=>distance(h,b)<b.r);
        }
      }
    }
    end=(c.total-1)*interval+1.77;
  }else if(c.kind==="tundra"){
    end=tickIce(c,e,p);
  }else{
    end=tickFurnace(c,e);
  }
  if(t>end){resolveNaito(e,c);e.action=null;e.fire=c.last?.1:.18}
}
function birdPosition(m,t){
  const s=(t-.34)*1040;
  return {x:m.x+s*Math.cos(m.a),y:m.y+s*Math.sin(m.a)};
}
function shadeDisk(x,y,r){
  ctx.fillStyle="#ff263423";ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}
function drawImitation(c,floor){
  if(c.kind==="storm")return drawStorm(c,floor);
  const t=c.t,violet="#b264ff",core="#fff3ff";
  if(c.kind==="tundra")return drawNaitoIce(c,floor);
  if(c.kind==="kiln")return drawMines(c,floor);
  for(const m of c.marks){
    const age=t-m.at;
    if(c.kind==="phoenix"){
      if(age>=.68)continue;
      if(floor){
        for(const a of m.branches){
          const b=forkPoint(m,a,.68);
          shadeDisk(b.x,b.y,136);
        }
      }
      ctx.save();ctx.translate(m.x,m.y);ctx.rotate(m.a);
      for(const [index,angle] of [0,...m.branches].entries()){
        const incoming=index===0;
        if(incoming&&age>=.34)continue;
        ctx.save();ctx.rotate(angle);
        const start=incoming?-354:0;
        if(floor){
          ctx.fillStyle="#ff243324";ctx.fillRect(start,-49,354,98);
        }else{
          for(const side of [-1,1])for(let j=0;j<11;j++)plot(start+j*32,side*47,17,3,"#ff7576");
          if(!incoming)for(let k=0;k<28;k++)plot(354+136*Math.cos(k*Math.PI/14),136*Math.sin(k*Math.PI/14),6,6,"#ff9178");
        }
        ctx.restore();
      }
      if(!floor&&age>=0){
        for(const angle of age<.34?[0]:m.branches){
          ctx.save();ctx.rotate(angle);
          const x=(age-.34)*1040;
          for(const side of [-1,1])for(let k=1;k<=10;k++){
            const u=x-16*k,v=side*(26+11*Math.sin(age*19-k*.6));
            pixelLine(u,v,u-13,v+side*5,k<4?"#ffcd8a":violet,k<6?6:3);
          }
          ctx.save();ctx.translate(x,0);ctx.rotate(-quarterTurn);
          const palette=["","#371247","#7029bf","#b259ff","#f0a5ff",core];
          function feathers(rows,dx,dy){
            rows.forEach((row,y)=>{for(let j=0;j<row.length;j++)if(row[j]!==".")plot(dx+4*j,dy+4*y,4,4,palette[row[j]])});
          }
          for(const side of [-1,1]){
            ctx.save();ctx.scale(side,1);ctx.rotate(.31*Math.sin(age*18));
            feathers(phoenixWing,-64,-36);ctx.restore();
          }
          feathers(phoenixBody,-12,-26);ctx.restore();
          ctx.restore();
        }
      }
      ctx.restore();
    }
  }
}

function drawChain(){
  const left=run.chainUntil-run.t;
  if(!run.chain || run.chain<8 || left<=0 || run.finalBattle)return;
  ctx.save();
  ctx.translate(width-16,height*.34);
  ctx.globalAlpha=Math.min(1,left*3);
  ctx.textAlign="right";
  ctx.font="bold "+(18+Math.round(5*clamp((left-1.25)/.15,0,1)))+"px monospace";
  ctx.lineWidth=4;ctx.strokeStyle="#191528";
  const text=run.chain+" KO";
  ctx.strokeText(text,0,0);
  ctx.fillStyle=run.chain>=50?"#ff9b4c":"#ffde77";ctx.fillText(text,0,0);
  ctx.fillRect(-60,6,60*left/1.4,3);
  ctx.restore();
}

// Pitch contours follow the actual hit frames, independent of rendering speed.
function naitoNote(from,to,duration,type="triangle",delay=0,volume=.065){
  if(!sound||!audio||audio.state!=="running")return;
  const at=audio.currentTime+delay,v=audio.createOscillator(),g=audio.createGain();
  v.type=type;
  v.frequency.setValueAtTime(from,at);
  v.frequency.exponentialRampToValueAtTime(to,at+duration);
  g.gain.setValueAtTime(.0001,at);
  g.gain.linearRampToValueAtTime(volume,at+.006);
  g.gain.exponentialRampToValueAtTime(.0001,at+duration);
  v.connect(g).connect(audio.destination);
  v.start(at);v.stop(at+duration);
}
function naitoBeat(e,pos,kind,pitch=1){
  const heavy=["hand","stomp","echo","flare"].includes(kind);
  (e.sparks??=[]).push({x:pos.x,y:pos.y,at:run.t,kind,heavy});
  // Simultaneous mines and thunder share one voice.
  if(e.beatTime===run.t&&e.beatKind===kind)return;
  e.beatTime=run.t;e.beatKind=kind;
  if(heavy)sample("boom",.155,.36,kind==="echo"?1.24:.83);
  else if(kind==="wing")sample("cut",.12,.28,.78);
  else if(kind==="kiln"||kind==="storm")sample("shock",.13,.24,1.14);
  else if(kind==="eyes")sample("beam",.14,.2,.72);
  if(heavy&&!stillCamera.matches)run.kickAt=run.t;
  if(kind==="ice"){
    for(let j=0;j<3;j++)naitoNote(780+j*310,1700+j*350,.38,"sine",j*.052,.04);
  }else if(kind==="wing")naitoNote(145,1230,.48,"sawtooth",0,.037);
  else if(kind==="eyes")naitoNote(1520*pitch,108,.24,"square",0,.032);
  else{
    naitoNote((heavy?172:260)*pitch,39,heavy?.49:.23,"sine",0,.15);
    naitoNote((kind==="storm"||kind==="echo"?1900:475)*pitch,76,.135,"sawtooth",0,.055);
    if(heavy)naitoNote(84,30,.4,"triangle",.085,.1);
  }
}
function resolveNaito(e,c){
  let best=0;
  for(const h of [run.player,run.partner]){
    if(!h||h.hp<=0||h.lastNaitoHit>=c.started)continue;
    h.cleanAt=run.t;h.cleanCount=(h.cleanCount||0)+1;
    best=Math.max(best,h.cleanCount);
  }
  if(best){
    const f=523*Math.pow(2,Math.min(5,best-1)/12);
    [1,1.5,2].forEach((k,i)=>naitoNote(f*k,f*k,.32,"sine",i*.062,.07));
  }
}
function drawClean(h){
  const f=(run.t-h.cleanAt)/.62;
  if(!h.cleanCount||!(f>=0&&f<1))return;
  ctx.save();ctx.translate(h.x,h.y-55-15*f);
  ctx.globalAlpha=Math.min(1,(1-f)*4);
  ctx.font="bold 13px monospace";ctx.textAlign="center";ctx.lineWidth=4;
  ctx.strokeStyle="#161024";ctx.fillStyle="#ffea84";
  const s="CLEAN x"+h.cleanCount;
  ctx.strokeText(s,0,0);ctx.fillText(s,0,0);
  for(const side of [-1,1])plot(side*(40+14*f),-5,11,3,"#fff6bd");
  ctx.restore();
}
function drawNaitoBeats(e){
  const hue=e.enraged?"#ce77ff":"#56eaff";
  const c=e.action;
  if(c){
    const f=c.t/(c.mimic?.36:c.delay);
    if(f<1)for(let j=0;j<12;j++){
      const a=j*Math.PI/6+f,r=19+96*(1-f);
      const x=e.x+r*Math.cos(a),y=e.y+r*Math.sin(a);
      pixelLine(x,y,x+14*Math.cos(a),y+14*Math.sin(a),hue,4);
      plot(x,y,4,4,"#fffaff");
    }
  }
  for(const b of e.sparks||[]){
    const f=(run.t-b.at)/.38;
    if(f<0||f>=1)continue;
    ctx.save();ctx.translate(b.x,b.y);ctx.globalAlpha=.95*(1-f*f);
    const ice=b.kind==="ice",fire=b.kind==="kiln",electric=b.kind==="storm"||b.kind==="echo";
    const color=ice?"#a7faff":fire?"#ff9748":hue;
    const n=b.heavy?20:9;
    for(let i=0;i<n;i++){
      const a=i*6.283/n+b.at,r=(1-(1-f)**3)*(b.heavy?165:88)*(.55+i%4*.15);
      const dx=r*Math.cos(a),dy=r*Math.sin(a)-(fire?115*f:0);
      const x=dx*(.6+.4*f),y=dy*(.6+.4*f);
      pixelLine(x,y,dx,dy,color,ice?8:4);
      plot(dx,dy,4,ice?9:4,"#fffbe4");
    }
    if(electric)for(let j=-1;j<=1;j++){
      const x=j*31;
      pixelLine(x,0,x*1.6,-1*(1-f)**2*(j?108:215),j?color:"#ffffff",j?4:8);
    }
    ctx.restore();
  }
}
function stormWave(c,p){
  const first=c.count===0;
  c.marks=[];
  const scale=Math.sqrt(3),offset=Math.random()*Math.PI*2;
  if(first)c.marks.push({x:p.x,y:p.y,r:63*scale,seed:Math.random()*6});
  else for(let band=1;band<=4;band++){
    const rotation=Math.random()*Math.PI*2,n=6*band;
    for(let i=0;i<n;i++){
      const a=rotation+(i+.16*(Math.random()-.5))*Math.PI*2/n;
      const d=184*band+34*(Math.random()-.5);
      c.marks.push({x:p.x+150*Math.cos(offset)+d*Math.cos(a),y:p.y+150*Math.sin(offset)+d*Math.sin(a),r:32*scale,seed:Math.random()*6});
    }
  }
  c.at=c.t+(first?.94:c.last?.72:.8);
  c.count++;c.fired=false;c.repeated=false;
}
function drawStorm(c,floor){
  const elapsed=c.t-c.at;
  const age=elapsed>.24?elapsed-stormEcho:elapsed;
  if(age>.24)return;
  for(const m of c.marks){
    const {x,y,r}=m;
    if(floor){if(age<0)shadeDisk(x,y,r);continue}
    if(age<0){
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6+(elapsed>0?age:0);
        plot(x+r*Math.cos(a),y+r*Math.sin(a),5,5,elapsed>0&&age<-.32?"#cd85ff":"#ff8173");
      }
      plot(x,y,4,6-24*age,"#ffe1bd");
      continue;
    }
    ctx.save();ctx.globalAlpha=1-age/.24;
    pixelRing(x,y,r,"#d08aff",5);
    let u=x,v=y;
    for(let i=1;i<=6;i++){
      const X=x+i*4+16*Math.sin(i*4+m.seed),Y=y-i*(c.count===1?55:25);
      pixelLine(u,v,X,Y,"#982cff",8);
      pixelLine(u,v,X,Y,"#fffaff",3);
      u=X;v=Y;
    }
    ctx.restore();
  }
}
const forks=[-Math.PI/4,Math.PI/4];
function forkPoint(m,angle,age){
  const s=(age-.34)*1040;
  return {x:m.x+s*Math.cos(m.a+angle),y:m.y+s*Math.sin(m.a+angle)};
}
function drawBurns(e){
  for(const b of e.burns||[]){
    ctx.save();ctx.translate(b.x,b.y);
    ctx.globalAlpha=Math.min(1,b.life*3);
    ctx.fillStyle="#9122bf55";ctx.beginPath();ctx.arc(0,0,b.r,0,Math.PI*2);ctx.fill();
    pixelRing(0,0,b.r,"#ea88ff",6);
    for(let j=0;j<52;j++){
      const a=j*2.4,d=b.r*Math.sqrt(j/52),x=d*Math.cos(a),y=d*Math.sin(a);
      const f=(run.t*2+j*.37)%1;
      plot(x,y-7,14,14,"#8427c8");
      plot(x,y-12*f,8,8+16*f,"#f057ca");
      plot(x,y-6,5,9,"#ffe2a4");
      plot(x+4,y-34*f,4,4,"#ffbb6b");
    }
    ctx.restore();
  }
}

// Ice and furnace patterns share world coordinates and impact times.
function iceLane(m,x,y){
  return Math.abs(Math.sin(2*(Math.atan2(y-m.y,x-m.x)-m.angle)))<.52;
}
function tickIce(c,e,p){
  const t=c.t;
  if(t>=(c.nextDrop||0)&&!c.finish){
    const i=c.marks.length,big=i===19;
    const a=Math.random()*Math.PI*2,r=36+Math.random()*164;
    const m={x:big?e.x:p.x+r*Math.cos(a),y:big?e.y:p.y+r*Math.sin(a),
      big,angle:big?Math.atan2(p.y-e.y,p.x-e.x)+Math.PI/6:Math.random()*quarterTurn,at:t+(big?1.05:.54),
      speed:big?670:410,limit:big?1080:178};
    c.marks.push(m);
    c.nextDrop=t+.66-i*.024;
    if(big){
      c.finish=m.at+1.72;
      if(c.last){
        announce("氷結連鎖　凍った炉を抜けろ",1);
        c.mines=[];
        for(let j=1;j<=5;j++)for(let k=0;k<20;k++){
          const b=m.angle+k*Math.PI/10+(Math.random()-.5)*.16,d=135*j+80*(Math.random()-.5);
          const q={x:m.x+d*Math.cos(b),y:m.y+d*Math.sin(b),at:m.at+d/m.speed};
          q.frozen=iceLane(m,q.x,q.y);
          c.mines.push(q);
        }
      }
    }
  }
  for(const m of c.marks){
    const age=t-m.at;
    if(age<0)continue;
    if(!m.hit){m.hit=true;naitoBeat(e,m,"ice");if(m.big)naitoBeat(e,m,"flare")}
    m.r=age*m.speed;
    if(age<.13)areaHurt(27,h=>distance(h,m)<(m.big?105:59));
    if(m.r<m.limit)areaHurt(m.big?32:22,h=>Math.abs(distance(h,m)-m.r)<(m.big?21:14)&&!iceLane(m,h.x,h.y));
  }
  if(c.mines)tickMines(c,e);
  return c.finish??Infinity;
}
function drawNaitoIce(c,floor){
  for(const m of c.marks){
    const age=c.t-m.at;
    if(age<0){
      if(floor){shadeDisk(m.x,m.y,m.big?105:59);continue}
      ctx.save();ctx.translate(m.x,m.y);
      rimMarks(m.big?105:59,"#ff786b");
      if(m.big)for(let j=0;j<4;j++){
        const a=m.angle+j*quarterTurn;
        for(let d=105;d<630;d+=33)plot(d*Math.cos(a),d*Math.sin(a),6,6,"#77fff1");
      }
      const f=-age/(m.big?1.05:.54);
      ctx.translate(0,-f*f*(m.big?430:254));
      const scale=m.big?2.85:1.48;ctx.scale(scale,scale);
      for(let j=0;j<16;j++){
        const w=2+Math.min(j,2*(16-j))*2;
        plot(0,-j*6,w*2+4,7,"#512294");
        plot(0,-j*6,w*2,6,"#a878ff");
        plot(-w*.4,-j*6,w*.75,6,"#affaff");
        plot(0,-j*6,3,6,"#ffffff");
      }
      ctx.restore();
    }else if(!floor&&m.r<m.limit){
      const n=Math.max(32,Math.ceil(m.r*.62));
      for(let j=0;j<n;j++){
        const a=j*2*Math.PI/n;
        if(Math.abs(Math.sin(2*(a-m.angle)))<.52)continue;
        const u=Math.cos(a),v=Math.sin(a);
        plot(u*m.r+m.x,v*m.r+m.y,m.big?19:12,m.big?19:12,"#8440df");
        plot(u*m.r+m.x,v*m.r+m.y,8,8,"#c4ffff");
        if(j%4===0)plot(u*(m.r-15)+m.x,v*(m.r-15)+m.y,5,5,"#bd78ff");
      }
    }
  }
  if(c.mines)drawMines(c,floor);
}
function tickFurnace(c,e){
  if(!c.mines){
    c.mines=[];
    for(let i=0;i<81;i++){
      const a=Math.random()*Math.PI*2,d=500*Math.sqrt(Math.random());
      const start=Math.random()*.46,flight=.32+d*.0006;
      c.mines.push({x:c.x+d*Math.cos(a),y:c.y+d*Math.sin(a),sx:e.x,sy:e.y,
        start,flight,at:start+flight+.72+Math.random()*(c.last?1.8:2.5)});
    }
    c.finish=Math.max(...c.mines.map(m=>m.at))+.42;
  }
  tickMines(c,e);
  return c.finish;
}
function tickMines(c,e){
  for(const m of c.mines){
    const age=c.t-m.at;
    if(m.frozen||age<0)continue;
    if(!m.fired){
      m.fired=true;
      if(c.thump===undefined||c.t-c.thump>.115){
        c.thump=c.t;
        naitoBeat(e,m,c.last&&c.kind==="kiln"?"storm":"kiln",m.at*.65);
      }
    }
    if(age<.21)areaHurt(31,h=>distance(h,m)<68);
  }
}
function drawMines(c,floor){
  for(const m of c.mines){
    const age=c.t-m.at;
    if(age>.4||age< -1.25&&c.kind!=="kiln")continue;
    if(m.flight&&c.t<m.start+m.flight){
      if(floor||c.t<m.start)continue;
      const f=(c.t-m.start)/m.flight;
      const x=m.sx+(m.x-m.sx)*f,y=m.sy+(m.y-m.sy)*f-560*f*(1-f);
      plot(x,y,16,16,"#211534");plot(x,y,12,10,"#ff7238");plot(x,y,5,6,"#fff1a0");
      continue;
    }
    const charged=c.last&&c.kind==="kiln";
    if(floor){if(!m.frozen&&age<0&&age>-.6)shadeDisk(m.x,m.y,68);continue}
    ctx.save();ctx.translate(m.x,m.y);
    if(m.frozen){
      plot(0,0,26,20,"#303771");plot(0,0,19,15,"#62efe8");
      plot(0,0,4,26,"#ddffff");plot(0,0,26,4,"#ddffff");
    }else if(age<0){
      const hot=age>-.6;
      plot(0,0,30,24,"#211534");plot(0,0,24,30,"#482559");
      for(let k=-1;k<=1;k++)plot(k*7,0,4,hot?19:9,hot?"#ff942d":"#ac68cd");
      if(hot){
        rimMarks(68,"#ff766f");
        plot(0,-14,22,5,"#fff1af");
        if(charged)plot(0,-24,5,12,"#d68aff");
      }
    }else{
      ctx.globalAlpha=Math.min(1,(.4-age)*5);
      pixelRing(0,0,Math.min(68,24+age*520),"#ff9a42",6);
      for(let i=-2;i<=2;i++){
        const h=(1-age/.4)*(88-23*Math.abs(i));
        plot(i*15,-h/2,16,h,"#ad36ea");plot(i*15,-h*.34,10,h*.68,"#ff7031");
        plot(i*15,-h*.22,6,h*.44,"#fff9a2");
      }
      if(charged&&age<.15)for(let j=0;j<5;j++)pixelLine(j%2*14,-j*32,(1-j%2)*14,-(j+1)*32,"#f1caff",5);
    }
    ctx.restore();
  }
}

function enterRelease(e){
  if(!e||e.enraged||e.hp>e.maxHp*.4||run.release)return false;
  e.hp=Math.max(1,e.hp);
  Object.assign(e,{action:null,cast:null,hit:0,pressure:[],burns:[],sparks:[],
    bleedUntil:0,burn:0,poisonUntil:0,pendingDamage:0,phase:0,fire:1.45});
  for(const kit of [run,run.kit]){
    if(!kit)continue;
    for(const key of personalKeys)kit[key]=key==="dive"?null:[];
  }
  for(const key of ["waves","threats","numbers","particles"])run[key]=[];
  run.cue=null;run.noticeTime=0;ui.notice.hidden=true;
  run.release={t:0,x:e.x,y:e.y,right:e.right};
  naitoNote(260,38,.96,"sawtooth");
  updateHud();
  return true;
}
function advanceRelease(dt){
  const s=run.release,t=s.t,now=s.t=Math.min(3.8,t+dt);
  for(const [at,f] of [[1,460],[1.4,590],[1.8,820]]){
    if(t<at&&now>=at)naitoNote(f,f*1.4,.15,"square",0,.04);
  }
  if(t<1&&now>=1)naitoNote(90,1550,1.24);
  if(t<2.2&&now>=2.2){
    naitoNote(215,32,.94,"sine",0,.19);
    naitoNote(1260,68,.56,"sawtooth");
  }
  const push=u=>awakenEase((u-2.2)/.38);
  const step=38*(push(now)-push(t));
  if(step>0)for(const h of [run.player,run.partner]){
    if(!h||h.hp<=0)continue;
    const a=Math.atan2(h.y-s.y,h.x-s.x);
    h.x+=step*Math.cos(a);h.y+=step*Math.sin(a);
  }
  if(now<3.8-1e-7)return;
  const e=run.enemies.find(q=>q.type.skill==="naito");
  run.release=null;
  run.rift={x:s.x,y:s.y};
  if(e){
    e.enraged=true;e.awake=run.t-1.4;
    bossCue(e,"rage");updateHud();
  }
}
function releaseFloor(s,x,y,w,h,amount){
  ctx.save();ctx.globalAlpha=amount;
  ctx.fillStyle="#8826cf18";ctx.fillRect(x-w/2,y-h/2,w,h);
  ctx.translate(s.x,s.y);
  for(let i=0;i<11;i++){
    let u=0,v=0;
    for(let j=1;j<=8;j++){
      const a=i*2.4+.17*debrisSeed(i*50+j);
      const X=Math.cos(a)*j*51,Y=Math.sin(a)*j*51;
      pixelLine(u,v,X,Y,"#30144675",6);
      pixelLine(u,v,X,Y,"#c16aff75",3);
      u=X;v=Y;
    }
  }
  ctx.restore();
}
function drawRelease(camera,w,h){
  const s=run.release,t=s.t,burst=t-2.2;
  const back=awakenEase((t-3.2)/.6);
  const focus=awakenEase(t/.52)*(1-back);
  const shake=stillCamera.matches?0:burst>=0?21*Math.exp(-6*burst):t<1?3:1;
  const x=camera.x+(s.x-camera.x)*focus+shake*Math.sin(107*t);
  const y=camera.y+(s.y-camera.y)*focus+shake*Math.cos(91*t);
  const zoom=1+focus*(Math.min(1.4,w/360,h/440)-1);
  const W=w/zoom,H=h/zoom,D=Math.hypot(W,H);
  ctx.save();ctx.translate(w/2,h/2);ctx.scale(zoom,zoom);ctx.translate(-x,-y);
  ctx.imageSmoothingEnabled=false;
  drawGround(x,y,false,run.t,W,H);
  if(back)releaseFloor(s,x,y,W,H,back);
  ctx.save();ctx.translate(s.x,s.y);
  if(t>=1&&burst<0){
    for(let i=0;i<185;i++){
      const f=((t-1)*1.72+debrisSeed(i))%1,a=i*2.4+.22*f;
      const r=D*.65*(1-f*f),u=Math.cos(a),v=Math.sin(a);
      const l=6+f*28;
      pixelLine(r*u,r*v,(r+l)*u,(r+l)*v,i%4?"#b954fc":"#f0caff",i%3?4:6);
    }
  }
  if(burst>=0){
    purpleStorm(t,0,0,1-.38*back);
    const r=D*(1-(1-Math.min(1,burst))**3);
    if(r>0&&r<D*.62)for(const [size,color] of [[24,"#6915be"],[14,"#cb6bff"],[5,"#fffaff"]])
      pixelRing(0,0,r,color,size);
  }
  ctx.scale(s.right?1:-1,1);
  const art=enemyArt.naito;
  art.releaseWhite??=flashSprite(art.image,"#ffffff");
  ctx.drawImage(art.image,-96,-140,192,256);
  if(t<1){
    ctx.globalAlpha=(stillCamera.matches?.22:.36+.32*Math.cos(t*17))*(1-awakenEase((t-.82)/.18));
    ctx.drawImage(art.releaseWhite,-96,-140,192,256);ctx.globalAlpha=1;
  }
  if(burst<0){
    for(let i=0;i<9;i++){
      let u=8,v=0;
      for(let j=1;j<=Math.min(9,Math.floor(t*13));j++){
        const a=i*2.4+debrisSeed(53*i+j)*.38;
        const X=Math.cos(a)*j*7,Y=Math.sin(a)*j*10;
        pixelLine(u,v,X,Y,"#9220ed",7);pixelLine(u,v,X,Y,"#f4ceff",2);
        u=X;v=Y;
      }
    }
  }else for(const [u,v] of [[31,6],[48,18]]){
    plot(u,v,56-30*back,6,"#b755ff");plot(u,v,5,26,"#e899ff");
    plot(u,v,23-11*back,5,"#fff");plot(u,v,3,15,"#fff");
  }
  ctx.restore();
  if(run.partner)drawPartner();else drawPlayer(run.player);
  ctx.restore();
  if(t>=1&&burst<0){
    const size=Math.min(20,Math.floor(w/23)),tick=Math.floor(t*25);
    ctx.font="bold "+size+"px monospace";ctx.textAlign="center";
    const labels=["CRITICAL: SAFE MODE RELEASED","SYSTEM: TARGET SKILL COPY COMPLETE","EXECUTING: 『排除』"];
    labels.forEach((label,i)=>{
      const age=t-1-i*.4;if(age<0)return;
      const Y=h*.72+i*size*1.55;
      const jitter=stillCamera.matches?0:Math.round((debrisSeed(tick+i)-.5)*(age<.12?12:2));
      const span=Math.min(w-12,ctx.measureText(label).width+26);
      ctx.fillStyle="#140e26ec";ctx.fillRect((w-span)/2,Y-size,span,size*1.38);
      ctx.fillStyle="#b85aff";ctx.fillRect((w-span)/2,Y-size,4,size*1.38);
      ctx.fillStyle=i===2?"#ffb6f8":"#e7eeff";
      ctx.fillText(label,w/2+jitter,Y,w-30);
      ctx.fillStyle="#ba72ff90";ctx.fillRect(w/2-span/2+debrisSeed(tick+7*i)*span*.6,Y-size*.6,span*.34,2);
    });
  }
  if(burst>=0&&burst<.32){
    ctx.fillStyle="rgba(245,225,255,"+(stillCamera.matches?.18:.95)*(1-burst/.32)**2+")";
    ctx.fillRect(0,0,w,h);
  }
}
