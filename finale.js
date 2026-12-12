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
  if(run.difficulty!=="hard" || run.limit!==900 || !run.finalBattle || run.finale)return;
  run.finale=true;
  run.threats=[];run.waves=[];
  spawnEnemy(17,175,-Math.PI/2);
  const e=run.enemies.at(-1);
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
  // Leave two narrow corridors between the main beam and its parallel guards.
  if(c.rage)for(const side of [-1,1]){
    const r=c.rays[0],gap=c.last?113:132;
    c.rays.push({x:r.x-side*gap*Math.sin(aim),y:r.y+side*gap*Math.cos(aim),aim,length:1600,guard:true});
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
  const was=e.enraged;
  checkBossPhase(e);
  if(!was&&e.enraged){
    e.echoes=[];e.action=null;e.phase=0;e.fire=1.45;e.awake=run.t;
    playTone(52,.9,"sawtooth");
    announce(naitoPhase,1.4);
  }
  tickEchoes(e,dt);
  const rage=!!e.enraged,last=e.hp<=e.maxHp*.15;
  const d=distance(e,p),a=Math.atan2(p.y-e.y,p.x-e.x);
  if(!e.action){
    e.right=p.x>e.x;
    if(d>150)frontMove(e,a,Math.min(d-150,dt*(d>380?540:165)));
    e.fire-=dt;
    if(e.fire>0)return;
    const order=rage?["storm","hand","phoenix","stomp","tundra","eyes","kiln"]:["stomp","hand","eyes"];
    const kind=order[e.phase++%order.length];
    const delay=kind==="eyes"?(rage?.48:.57):kind==="hand"?(rage?.76:.88):(rage?.65:.76);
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
    // Echoes are fixed in world space, including across the change of attack.
    if(c.kind==="stomp" && (!c.rage||c.count%2===0)){
      const aim=Math.atan2(p.y-c.y,p.x-c.x);
      e.echoes.push({x:c.x,y:c.y,aim,delay:.77,span:415});
    }
    if(c.kind==="eyes" && (c.rage||c.count%2===0)){
      const ray=c.rays[0];
      e.echoes.push({x:c.x,y:c.y,aim:ray.aim+Math.PI/2,delay:c.last?.49:.64,span:318});
    }
    if(c.kind==="hand"&&c.rage){
      const b=ruptureBeat(c,0);
      e.echoes.push({x:c.x,y:c.y,aim:b.gap,delay:.66,span:350});
    }
  }
  if(c.kind==="stomp"){
    if(t<.16)areaHurt(35,h=>distance(h,c)<128);
    const reverse=c.rage&&c.count%2===1;
    if(reverse && t>=.52&&t<.67)areaHurt(32,h=>distance(h,c)>107&&distance(h,c)<520);
    if(t<(reverse?.73:.2))return;
    if(c.count<(c.last?5:c.rage?3:2)){
      c.count++;c.x=p.x;c.y=p.y;c.t=0;c.hit=false;
      c.delay=c.last?.55:c.rage?.6:.7;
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
    if(t<.15)areaHurt(29,h=>c.rays.some(r=>lineGap(h,r)<24));
    if(t<.18)return;
    if(c.count<(c.last?7:c.rage?5:3)){
      c.count++;c.t=0;c.hit=false;
      c.delay=c.last?.29:c.rage?.33:.43;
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
function tickEchoes(e,dt){
  e.echoes=(e.echoes||[]).filter(q=>{
    q.delay-=dt;
    if(q.delay<=0){
      areaHurt(23,h=>{
        const x=h.x-q.x,y=h.y-q.y,u=Math.cos(q.aim),v=Math.sin(q.aim);
        return Math.abs(x*v-y*u)<17 && Math.abs(x*u+y*v)<q.span;
      });
    }
    return q.delay>-.14;
  });
}
function drawEchoes(e){
  for(const q of e.echoes||[]){
    ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.aim);
    if(q.delay>0){
      ctx.globalAlpha=clamp(1-q.delay,.32,.9);
      const shift=(q.delay*120)%32;
      for(let x=0;x<q.span-32;x+=32)for(const side of [-1,1])
        plot((x+shift)*side,0,13,2,"#ff8f86");
    }else{
      plot(0,0,q.span*2,24,"#14192ebe");
      plot(0,0,q.span*2,10,e.enraged?"#c77bff":"#54ebff");plot(0,0,q.span*2,3,"#fff7df");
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
    ctx.moveTo(107,0);ctx.arc(0,0,107,0,Math.PI*2);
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
  drawEchoes(e);
  drawNaitoBeats(e);
  if(c==null)return;
  if(c.mimic)return drawImitation(c,false);
  if(c.rays){
    if(t>=.15)return;
    for(const r of c.rays){
      const x=r.x+Math.cos(r.aim)*r.length,y=r.y+Math.sin(r.aim)*r.length;
      if(t<0){
        ctx.save();ctx.strokeStyle=r.guard?"#ff6577":"#ff9b99";ctx.lineWidth=2;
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
    rimMarks(107,t>=.52?hue:"#ff6468",t>=.52);
    rimMarks(107+Math.max(0,.52-t)*300,t>=.52?hue:"#ff7373");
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
  c.total=c.kind==="storm"?4:({phoenix:2,tundra:2,kiln:3})[c.kind]+Number(c.last);
  announce(stolenSkills[c.kind],1.05);
  naitoNote(148,({storm:1380,phoenix:740,tundra:980,kiln:55})[c.kind],.44);
}
function tickImitation(c,e,p){
  const t=c.t;
  let end;
  if(c.kind==="storm"){
    if(!c.count||c.count<c.total&&t>=c.at+.26)stormWave(c,p);
    if(t>=c.at&&!c.fired){
      c.fired=true;
      naitoBeat(e,c.marks[0],c.count===1?"storm":"echo",.8+c.count*.15);
    }
    if(t>=c.at&&t<c.at+.14)areaHurt(c.count===1?26:28,h=>c.marks.some(m=>distance(h,m)<m.r));
    end=c.at+.26;
  }else if(c.kind==="phoenix"){
    const interval=c.last?.84:1.04;
    if(c.marks.length<c.total && t>=c.marks.length*interval){
      const a=c.aim+c.marks.length*quarterTurn;
      c.marks.push({x:p.x,y:p.y,at:t+.62,a});
    }
    for(const m of c.marks){
      const age=t-m.at;
      if(age>=0&&!m.flown){m.flown=true;naitoBeat(e,birdPosition(m,0),"wing")}
      if(age>=.34&&!m.split){m.split=true;naitoBeat(e,m,"wing")}
      if(age>=0&&age<.68){
        const birds=age<.34?[birdPosition(m,age)]:forks.map(a=>forkPoint(m,a,age));
        areaHurt(30,h=>birds.some(b=>distance(h,b)<49));
      }
      if(age>=.68&&!m.landed){
        m.landed=true;
        for(const a of forks){
          const b={...forkPoint(m,a,.68),r:136,life:3};
          (e.burns??=[]).push(b);
          naitoBeat(e,b,"flare");
          areaHurt(24,h=>distance(h,b)<b.r);
        }
      }
    }
    end=(c.total-1)*interval+1.77;
  }else if(c.kind==="tundra"){
    end=.36+(c.total-1)*1.06+.94+.04;
    for(let i=0;i<c.total;i++){
      const wave=iceFront(c,i);
      if(wave.r>0&&c.count===i){c.count++;naitoBeat(e,c,"ice")}
      if(wave.r>0)areaHurt(27,h=>Math.abs(distance(h,c)-wave.r)<19&&iceSolid(Math.atan2(h.y-c.y,h.x-c.x),wave));
    }
    if(t>.7&&t<end)areaHurt(18,h=>distance(h,c)<67);
  }else{
    if(!c.marks.length){
      for(let i=0;i<c.total;i++){
        const a=c.aim+i*Math.PI/3;
        for(let j=-2;j<=2;j++){
          const x=139*j,y=(i-1)*135;
          c.marks.push({x:c.x+x*Math.cos(a)-y*Math.sin(a),y:c.y+x*Math.sin(a)+y*Math.cos(a),at:.84+i*.64+Math.abs(j)*.11});
        }
      }
    }
    for(const m of c.marks){
      const age=t-m.at;
      if(age>=0&&!m.burn){m.burn=true;naitoBeat(e,m,"kiln",1+Math.round(m.at*9)%3*.23)}
      if(age>=0&&age<.21)areaHurt(31,h=>distance(h,m)<91);
      else if(age>=.21&&age<1.27)areaHurt(16,h=>distance(h,m)<49);
    }
    end=.84+(c.total-1)*.64+1.5;
  }
  if(t>end){resolveNaito(e,c);e.action=null;e.fire=c.last?.1:.18}
}
function birdPosition(m,t){
  const s=(t-.34)*1040;
  return {x:m.x+s*Math.cos(m.a),y:m.y+s*Math.sin(m.a)};
}
function iceFront(c,i){
  const f=(c.t-.36-i*1.06)/.94;
  return {r:f<0||f>1?0:68+365*(i%2?f:1-f),angle:c.aim+i*Math.PI/3,half:c.last?.33:.44};
}
function iceSolid(a,w){return Math.abs(Math.sin(a-w.angle))>Math.sin(w.half)}
function shadeDisk(x,y,r){
  ctx.fillStyle="#ff263423";ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}
function drawImitation(c,floor){
  if(c.kind==="storm")return drawStorm(c,floor);
  const t=c.t,violet="#b264ff",core="#fff3ff";
  if(c.kind==="tundra"){
    if(floor){shadeDisk(c.x,c.y,67);return}
    ctx.save();ctx.translate(c.x,c.y);
    rimMarks(67,t<.7?"#ff756c":violet,true);
    for(let i=0;i<c.total;i++){
      const w=iceFront(c,i),pre=t-.36-i*1.06;
      if(!w.r&&(pre<-.5||pre>=0))continue;
      const r=w.r||(i%2?68:433);
      for(let j=0;j<96;j++){
        const a=j*Math.PI/48;
        if(!iceSolid(a,w))continue;
        const x=r*Math.cos(a),y=r*Math.sin(a);
        if(!w.r){plot(x,y,5,5,"#ff767d");continue}
        const k=(i%2?1:-1)*(j%3?10:23);
        pixelLine(x,y,x+Math.cos(a)*k,y+Math.sin(a)*k,violet,8);
        if(j%3===0){
          const tip=r+k*1.6;
          for(const s of [-1,1])pixelLine(r*Math.cos(a+s*.025),r*Math.sin(a+s*.025),tip*Math.cos(a),tip*Math.sin(a),"#bdefff",4);
        }
        plot(x,y,6,6,j%3?"#ccb6ff":core);
      }
    }
    ctx.restore();return;
  }
  for(const m of c.marks){
    const age=t-m.at;
    if(c.kind==="phoenix"){
      if(age>=.68)continue;
      if(floor){
        for(const a of forks){
          const b=forkPoint(m,a,.68);
          shadeDisk(b.x,b.y,136);
        }
      }
      ctx.save();ctx.translate(m.x,m.y);ctx.rotate(m.a);
      for(const angle of [0,...forks]){
        const incoming=angle===0;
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
        for(const angle of age<.34?[0]:forks){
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
    }else{
      if(age<-.84||age>1.27)continue;
      if(floor){if(age<0)shadeDisk(m.x,m.y,91);continue}
      ctx.save();ctx.translate(m.x,m.y);
      if(age<0){
        rimMarks(91,"#ff766f");
        plot(0,0,36,26,"#201430");plot(0,0,26,34,"#312044");
        for(let j=-1;j<=1;j++)plot(j*7,0,4,12+9*(1+age),violet);
        plot(0,-14,24,4,core);
      }else{
        const r=age<.21?91:49;
        pixelRing(0,0,r,violet,5);
        for(let j=0;j<7;j++){
          const a=j*2.4,dist=r*(j+1)/9;
          fissureJet(Math.cos(a)*dist,Math.sin(a)*dist,j,(age+j*.048)%.34,true);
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
  const rotation=Math.random()*Math.PI*2;
  for(let i=0;i<(first?1:60);i++){
    const band=Math.floor(i/12);
    const a=rotation+(i+Math.random()*.8+band*.5)*Math.PI/6;
    const r=first?0:band*88+Math.sqrt(900+Math.random()*8316);
    c.marks.push({x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a),r:first?63:32,seed:Math.random()*6});
  }
  c.at=c.t+(first?.56:c.last?.48:.56);
  c.count++;c.fired=false;
}
function drawStorm(c,floor){
  const age=c.t-c.at;
  if(age>.24)return;
  for(const m of c.marks){
    const {x,y,r}=m;
    if(floor){if(age<0)shadeDisk(x,y,r);continue}
    if(age<0){
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        plot(x+r*Math.cos(a),y+r*Math.sin(a),5,5,"#ff8173");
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
