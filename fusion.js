"use strict";
const fusionMoves=["魔剣 イズミート","魔弓 フセボウ","魔斧 ナゲェックス","魔槍 シミランス","魔鎚 ナイテウンマー","魔鎌 ヨシセクル","まじきち砲","まじきち爆弾"];
const fusionFaces=[[315,198,72],[590,190,82],[302,423,86],[465,478,87],[624,414,90]];
const fusionGear=[7,5,2,4,3,6];
function livingArms(){
  return run.enemies.filter(w=>w.type.skill==="guardArm"&&w.hp>0);
}
function resolveFusionGuard(){
  if(!run.guard||run.morph)return;
  const arms=livingArms();
  if(!arms.length){impactPause(120);detachFusion(run.guard);return}
  // Keep the remaining targets reachable even if the player outruns the core.
  const p=run.player,e=run.guard;
  if(distance(e,p)>Math.max(480,Math.hypot(width,height)*.62)){
    Object.assign(e,polarPoint(p,wyrmAim(p,e),240));
    e.fx=[];
    for(const w of arms){
      w.orbit=w.launch=0;
      Object.assign(w,polarPoint(e,run.t*.7+w.slot*Math.PI/3,195));
    }
  }
}
function fusionUnits(e){
  return run.guard===e?livingArms():e.units;
}
function makeArms(e){
  return fusionGear.map((id,i)=>({
    ...polarPoint(e,i*Math.PI/3,195),slot:i,id,angle:i*Math.PI/3,
    cool:[1,3,5,7,9,2][i],back:3,melee:0
  }));
}
function detachFusion(e){
  delete run.guard;
  e.units=makeArms(e);
  e.fx=[];e.dashes=e.arrows=e.hammer=e.spears=e.beams=0;
  e.fire=4;e.normal=1.8;e.phase=0;
  run.enemies=[e];run.player.hurt=1.5;
  run.player.fusionBleed=0;
  run.cue=null;
  e.reveal=1.35;
  updateHud();
  sample("boom",.35);announce("第二形態　六魔装・自律解放",2);
}
function axeReach(e,w){
  return (e.enraged?111:83)*(1+.3*(w.turns||0));
}
function fusionWeapons(e,p,dt){
  const guarded=run.guard===e;
  const arms=fusionUnits(e);
  for(const w of arms){
    if(guarded&&w.hp<=0)continue;
    const i=w.slot;
    w.angle=wyrmAim(w,p);
    if(!guarded&&(w.cool-=dt)<=0){
      fusionCast(e,p,i);
      w.cool=e.overdrive&&i===4?17:[8,10,9,11,15,4][i]*(e.enraged?.83:1);
    }
    const flight=i===3?e.fx.find(q=>q.kind==="spear"):i===0?e.fx.find(q=>q.kind==="dash"):null;
    if(flight){
      w.x=flight.x;w.y=flight.y;w.angle=flight.a;
      continue;
    }
    if(i===2&&w.orbit>0){
      w.orbit=Math.max(0,w.orbit-dt);
      const progress=1-w.orbit/1.8;
      // Two revolutions. The second takes half as long as the first.
      const turns=guarded?progress*2:progress<2/3?progress*1.5:1+(progress-2/3)*3;
      w.turns=guarded?0:Math.min(2,Math.floor(turns+1e-6));
      Object.assign(w,polarPoint(e,w.start+turns*Math.PI*2,195));
      w.angle=turns*Math.PI*6;
      if(!w.orbit){w.launch=1.9;w.path=wyrmAim(w,p)}
    }else if(i===2&&w.launch>0){
      w.launch-=dt;w.angle=(1.9-w.launch)*(guarded?18:34);
      if(w.launch<1.28)Object.assign(w,polarPoint(w,w.path,(guarded?625:1000)*dt));
    }else if(guarded){
      const a=run.t*.7+i*Math.PI/3;
      Object.assign(w,polarPoint(e,a,195));w.angle=a;
    }else if(i===5){
      if((w.back-=dt)<=0){w.retreat=.35;w.back=4.4}
      const v=w.retreat>0?-560:distance(w,p)>42?140:0;
      w.retreat=Math.max(0,(w.retreat||0)-dt);
      Object.assign(w,polarPoint(w,w.angle,v*dt));
      if((w.melee-=dt)<=0&&distance(w,p)<90){fusionHit(p,7);w.melee=1}
    }else{
      const a=i*1.257+Math.sin(run.t*.8+i)*.85+run.t*(i%2?.34:-.46);
      const goal=polarPoint(p,a,[139,288,215,231,176][i]);
      Object.assign(w,polarPoint(w,wyrmAim(w,goal),Math.min(distance(w,goal),(165+i*21)*dt)));
    }
    if(i===2&&(w.orbit>0||w.launch>0&&w.launch<1.28)&&distance(p,w)<axeReach(e,w))fusionHit(p,14);
  }
  const arm=i=>arms.find(w=>w.slot===i&&(!guarded||w.hp>0));
  if(arm(1)&&e.arrows>0&&(e.nextArrow-=dt)<=0){
    const w=arm(1);
    const n=guarded?1:1+Math.floor(Math.random()*3);
    const aim=wyrmAim(w,p)+Math.sin(e.arrows*2)*.22;
    for(let i=0;i<n;i++)fusionFx(e,"arrow",w,.19,3,{a:aim+(i-(n-1)/2)*.29,v:e.enraged?512:335,r:20,side:i>0});
    e.arrows--;e.nextArrow=e.enraged?.145:.28;
  }
  if(arm(0)&&e.dashes>0&&(e.nextDash-=dt)<=0){
    const w=arm(0);
    if(!guarded&&distance(w,p)>425)Object.assign(w,polarPoint(p,wyrmAim(p,w),325));
    const aim=wyrmAim(w,p),len=Math.min(960,distance(w,p)+204)*(guarded?1:2.5);
    for(const offset of guarded?[0]:[0,-.52,.52]){
      const o=offset?polarPoint(p,aim+Math.PI+offset,Math.min(distance(w,p)+125,400)):w;
      fusionFx(e,"dash",o,guarded?.64:.94,.42,{a:aim+offset,len,r:guarded?78:117,clone:offset!==0});
    }
    e.nextDash=guarded?1.07:1.38;e.dashes--;
  }
  if(arm(3)&&e.spears>0&&(e.nextSpear-=dt)<=0&&!e.fx.some(q=>q.kind==="spear")){
    const w=arm(3);
    fusionFx(e,"spear",w,.54,2,{a:wyrmAim(w,p),v:e.enraged?900:580,r:32,range:clamp(distance(w,p)+65,190,650)});
    e.nextSpear=1.42;e.spears--;
  }
  if(arm(4)&&e.hammer>0&&(e.fallIn-=dt)<=0){
    const j=(e.overdrive?15:10)-e.hammer--;
    if(e.overdrive){
      const r=Math.round(94*(1+4*j/14));
      const speed=p.speed*(p.frost>0?.61:1);
      const warning=(r+8)/Math.max(1,speed)+.32-.01*j+Math.max(0,p.bound||0);
      fusionFx(e,"hammer",p,warning,.29,{r,drop:.54-.023*j,warning,order:j+1});
      e.fallIn=.99-.026*j;
    }else{
      fusionFx(e,"hammer",p,1.4-j*.045,.29,{r:94+j*10,drop:.72-j*.055});
      e.fallIn=1.23-j*.053;
    }
  }
  if(e.beams>0&&(e.nextBeam-=dt)<=0){
    const count=guarded?1:2+Math.floor(Math.random()*3),base=Math.random()*Math.PI*2;
    // Leave a lateral escape route perpendicular to the volley.
    for(let i=0;i<count;i++){
      const angle=base+(i-(count-1)/2)*.34+(e.overdrive?(i%2)*Math.PI+(Math.random()-.5)*.2:0);
      const edge=Math.min(width/Math.max(.01,Math.abs(Math.cos(angle))),height/Math.max(.01,Math.abs(Math.sin(angle))));
      const o=polarPoint(p,angle,e.overdrive?edge*(.28+Math.random()*.15):Math.min(315,Math.min(width,height)*.39));
      const faces=Array.from({length:guarded?48:24},()=>({id:Math.floor(Math.random()*5),x:Math.random(),y:Math.random()*2-1}));
      fusionFx(e,"beam",o,e.overdrive?Math.max(.95,170/p.speed+.2):1.12,.61,{a:wyrmAim(o,p),r:128,len:e.overdrive?Math.max(1450,edge):1450,faces});
    }
    e.beams--;e.nextBeam=1.37;
  }
}
function fusionStart(e){
  run.player.fusionBleed=0;
  run.enemies=[e];run.threats=[];run.waves=[];run.cue=null;
  Object.assign(e,{x:run.player.x,y:run.player.y-170,fx:[],fire:1,normal:1.65,hammer:0,fallIn:0,combo:0});
  run.severed=true;
  if(!run.lab||run.lab.preview){
    openLaboratory(e);
    run.labIntro=0;
    run.morph=8;
  }else run.labRuins=true;
  const shield=Math.round(e.maxHp*2/7);
  e.total=e.maxHp;e.hp=e.maxHp=e.total-shield;
  if(run.lab?.awaken)e.units=makeArms(e);
  else{
    run.guard=e;
    run.enemies=makeArms(e).map(w=>{
      const hp=Math.floor(shield/6)+(w.slot<shield%6?1:0);
      return {...w,hp,maxHp:hp,hit:0,tuning:{...e.tuning},type:{skill:"guardArm",name:fusionMoves[w.slot],boss:true,size:55,ink:"#cd7cff"}};
    });
  }

  syncMusic();
}
function advanceMorph(dt){
  const old=run.morph;
  run.morph=Math.max(0,old-dt);
  awakeningSound(8-old,8-run.morph);
  if(old>3&&run.morph<=3)sample("cut",.36);
  if(old>1.35&&run.morph<=1.35){sample("boom",.45);syncMusic()}
  if(!run.morph){run.player.hurt=1;bossCue(run.guard||run.enemies[0],"enter");updateHud()}
}
function fusionFace(id,x,y,r){
  const [a,b,s]=fusionFaces[id];
  ctx.save();ctx.translate(x,y);
  pixelRing(0,0,r+1,"#c16bff",3);
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.clip();
  ctx.drawImage(enemyArt.fusion0.image,a-s,b-s,s*2,s*2,-r,-r,2*r,2*r);ctx.restore();
}
function fusionIcon(id,x,y,a,size){
  ctx.save();ctx.translate(x,y);ctx.rotate(a);
  if(!run.morph)size*=2;
  const img=enemyArt["fusion"+id].image,w=size*img.width/img.height;
  ctx.rotate(id===1||id===7?-2.14:id===5?0:1);
  ctx.drawImage(img,-w/2,-size/2,w,size);
  ctx.restore();
}
function drawFusionReveal(t,back){
  const u=awakenEase((t-5)/1.65);
  const k=194+38*Math.sin(u*Math.PI);
  ctx.save();ctx.translate(0,-104);
  ctx.globalAlpha=u;
  if(t<6.65)ctx.filter="brightness(0)";
  ctx.drawImage(enemyArt.fusion0.image,-k,-k*.74,2*k,1.83*k);
  ctx.filter="none";
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3+(1-u)*3,d=195+(1-u)*205;
    fusionIcon(fusionGear[i],Math.cos(a)*d,Math.sin(a)*d,a,132);
    if(u<1)pixelLine(-k,(i-3)*37,k,(i-3)*37-10,"#e9c3ff",3);
  }
  ctx.restore();
  ctx.save();ctx.globalAlpha=1-back;
  ctx.textAlign="center";ctx.font="bold 22px sans-serif";
  plot(0,89,360,42,"#110b20ed");ctx.fillStyle="#fff1cc";
  ctx.fillText(t<5?"最終古代兵器 たいT Naito":u<1?"ERROR  //  融合反応を検出":"科学部の合挽肉",0,96,345);
  ctx.restore();
}
function fusionFx(e,kind,o,delay,life,props={}){
  e.fx.push({kind,x:o.x,y:o.y,t:-delay,life,...props});
}
function fusionCast(e,p,i){
  const rage=e.enraged,w=fusionUnits(e).find(w=>w.slot===i);
  if(i<6&&!w)return;
  sample("open",.16);
  switch(i){
    case 0:e.dashes=rage?3:1;e.nextDash=0;break;
    case 1:e.arrows=rage?22:7;e.nextArrow=0;break;
    case 2:w.start=wyrmAim(e,w);w.orbit=1.8;w.turns=0;break;
    case 3:e.spears=rage?5:3;e.nextSpear=0;break;
    case 4:if(e.hammer>0)break;e.hammer=e.overdrive?15:10;e.fallIn=0;break;
    case 5:
      for(const offset of run.guard?[0]:[-.43,0,.43]){
        fusionFx(e,"arc",w,.46,3,{a:wyrmAim(w,p)+offset,v:run.guard?294:588,r:64});
      }
      break;
    case 6:e.beams=run.guard?4+Math.floor(Math.random()*4):5+Math.floor(Math.random()*3);e.nextBeam=0;break;
    case 7:
      if(e.overdrive){e.bombWaves=4;e.bombWait=0;break}
      for(let j=0;j<(run.guard?20:45);j++){
        const target=polarPoint(p,j*2.4+Math.random()*.42,j?120+Math.random()*385:0);
        fusionFx(e,"bomb",target,1.45+j*(run.guard?.126:.088),.32,{r:148,id:Math.floor(Math.random()*5),fromX:e.x,fromY:e.y});
      }
  }
}
function fusionHit(p,d){
  if(hurt(d,undefined,p,true)){p.fusionBleed=3;p.bleedTick=1}
}
function fusionOverdrive(e,p){
  e.overdrive=true;e.reveal=2.4;
  e.fx=[];e.dashes=e.arrows=e.spears=e.beams=e.hammer=0;
  e.phase=0;e.fire=.12;e.normal=2;
  for(const w of e.units){
    w.orbit=w.launch=w.retreat=0;
    w.cool=[3.5,2,5,6,.25,4][w.slot];
  }
  e.bombWaves=4;e.bombWait=2.9;e.nextBombCycle=18;
  run.cue=null;run.noticeTime=0;ui.notice.hidden=true;
  p.fusionBleed=0;p.hurt=2.9;
  sample("shock",.3);playTone(55,1.2,"sawtooth");
}
function tickFusion(e,p,dt){
  if(e.reveal>0){
    if(e.overdrive&&e.reveal>.85&&e.reveal-dt<=.85)sample("boom",.45);
    e.reveal=Math.max(0,e.reveal-dt);return;
  }
  checkBossPhase(e);
  if(!run.guard&&!e.units){
    // Previous saves have only the exposed core and legacy effects.
    e.units=makeArms(e);e.fx=[];e.hammer=0;e.phase=0;
  }
  if(!run.guard&&!e.overdrive&&e.hp<=e.maxHp*.3+.0001){fusionOverdrive(e,p);return}
  if(e.nextBombCycle>0&&(e.nextBombCycle-=dt)<=0){fusionCast(e,p,7);e.nextBombCycle=15}
  if(e.bombWaves>0&&(e.bombWait-=dt)<=0){
    const count=30+Math.floor(Math.random()*11),base=Math.random()*Math.PI*2;
    for(let j=0;j<count;j++){
      const target=polarPoint(p,base+j*2.4+Math.random()*.4,j?145+Math.random()*425:0);
      fusionFx(e,"bomb",target,1.45+j*.045,.32,{r:148,id:Math.floor(Math.random()*5),fromX:e.x,fromY:e.y});
    }
    e.bombWait=2.4;e.bombWaves--;
    announce("まじきち爆弾　"+(4-e.bombWaves)+" / 4",.75);
  }
  if(p.fusionBleed>0){
    p.fusionBleed=Math.max(0,p.fusionBleed-dt);
    if((p.bleedTick-=dt)<=0){statusLoss(p,p.maxHp*.012,"bleedGuard");p.bleedTick+=1}
  }
  if((e.fire-=dt)<=0){
    const choices=e.overdrive?[6]:run.guard?[...livingArms().map(w=>w.slot),6,7]:[6,7];
    const i=choices[e.phase++%choices.length];
    fusionCast(e,p,i);
    announce(fusionMoves[i],1.25);
    if(e.overdrive)e.fire=e.beams*1.37+3.4;
    else e.fire=run.guard?3.85:i===6?e.beams*1.37+1:e.enraged?5:7;
  }
  if((e.normal-=dt)<=0){
    fusionFx(e,"orb",e,.33,3,{a:wyrmAim(e,p),v:245,r:20});e.normal=2.15;
  }
  if(distance(e,p)>200)Object.assign(e,polarPoint(e,wyrmAim(e,p),98*dt));
  fusionWeapons(e,p,dt);
  const active=e.fx;e.fx=[];
  for(const q of active){
    const before=q.t;q.t+=dt;
    if(q.kind==="beam")suspense(-q.t);
    if(q.t>=q.life)continue;
    if(q.t>=0){
      let hit=false,dmg=10;
      if(q.v){
        const step=Math.min(dt,q.t)*q.v;
        Object.assign(q,polarPoint(q,q.a,step));
        hit=distance(q,p)<q.r+10;
        if(q.kind==="spear"){
          const lance=fusionUnits(e).find(w=>w.slot===3);
          if(!lance)continue;
          lance.x=q.x;lance.y=q.y;
          if(!hit&&q.v*q.t<q.range){e.fx.push(q);continue}
          if(hit)fusionHit(p,10);
          fusionFx(e,"burst",q,1.15,.34,{r:164});
          if(!run.guard){
            const n=4+Math.floor(Math.random()*3),base=Math.random()*Math.PI*2;
            for(let i=0;i<n;i++){
              const a=base+(i+Math.random()*.44)*Math.PI*2/n;
              fusionFx(e,"shock",q,.46,2.4,{a,v:335,r:34});
            }
          }
          continue;
        }
        if(q.kind==="orb")dmg=6;
      }else if(q.len){
        const proj=(p.x-q.x)*Math.cos(q.a)+(p.y-q.y)*Math.sin(q.a);
        const end=q.kind==="dash"?q.len*Math.min(1,q.t/.26):q.len;
        if(q.kind==="dash"&&!q.clone){const blade=fusionUnits(e).find(w=>w.slot===0);if(blade)Object.assign(blade,polarPoint(q,q.a,end))}
        hit=distance(p,polarPoint(q,q.a,clamp(proj,0,end)))<q.r+8;
        dmg=q.kind==="beam"?13:10;
      }else{
        hit=distance(q,p)<q.r+8;dmg=q.kind==="axe"?15:10;
      }
      if(before<0&&!q.v)sample(q.kind==="dash"?"cut":"boom",.19);
      if(hit){fusionHit(p,dmg);if(q.v)continue}
    }
    e.fx.push(q);
  }
}

function drawFusion(e){
  const t=run.t,p=run.player;
  ctx.save();
  const r=194+6*Math.sin(t*4);
  ctx.save();
  if(distance(e,p)<180)ctx.globalAlpha=.62;
  ctx.drawImage(enemyArt.fusion0.image,e.x-r,e.y-r*.74,2*r,1.83*r);
  ctx.restore();
  if(e.reveal>0){
    if(e.overdrive){
      const age=2.4-e.reveal,burst=clamp((age-1.55)/.85,0,1);
      const radius=195*(1-awakenEase(age/1.55))+32+190*burst;
      for(const w of e.units){
        const a=w.slot*Math.PI/3+age*age*2;
        const o=polarPoint(e,a,radius);
        pixelLine(e.x,e.y,o.x,o.y,"#ff416b",4);
        fusionIcon(w.id,o.x,o.y,a,74);
      }
      for(let j=0;j<72;j++){
        const a=j*2.4+age*1.6,d=(1-(age*1.3+j*.35)%1)*350;
        const o=polarPoint(e,a,d);
        plot(o.x,o.y,5,5,j%3?"#ef4577":"#ffde95");
      }
      if(burst>0)pixelRing(e.x,e.y,Math.round(burst*Math.hypot(width,height)), "#ff638a",9);
      const y=p.y+Math.min(100,height*.29);
      plot(p.x,y,Math.min(width-12,334),46,"#210b1cf5");
      ctx.fillStyle="#ffd297";ctx.textAlign="center";ctx.font="bold 19px sans-serif";
      ctx.fillText("限界突破　◆　臨界暴走",p.x,y+7,width-28);
      ctx.restore();return;
    }
    const u=1-e.reveal/1.35;
    for(const w of e.units){
      const a=w.slot*Math.PI/3+u*2*Math.PI;
      fusionIcon(w.id,e.x+195*u*Math.cos(a),e.y+195*u*Math.sin(a),a,66);
    }
    pixelRing(e.x,e.y,Math.round(240*u),"#de77ff",6);
    const y=p.y+Math.min(96,height*.28);
    plot(p.x,y,Math.min(width-16,332),44,"#180d26ef");
    ctx.fillStyle="#ffdd9e";ctx.textAlign="center";ctx.font="bold 18px sans-serif";
    ctx.fillText("第二形態　◆　本体攻撃可能",p.x,y+6,width-28);
    ctx.restore();return;
  }
  for(const w of fusionUnits(e)||[]){
    const axe=w.slot===2&&(w.orbit>0||w.launch>0);
    if(w.launch>=1.28&&w.slot===2){
      const end=polarPoint(w,w.path,run.guard?800:1280);
      pixelLine(w.x,w.y,end.x,end.y,"#ff866c",4);
    }
    if(axe)redCrescent(w.x,w.y,axeReach(e,w),w.angle,4.8);
    const moving=e.fx.some(q=>(w.slot===3&&q.kind==="spear"&&q.t>=0)||(w.slot===0&&q.kind==="dash"));
    if(!moving)fusionIcon(w.id,w.x,w.y,w.angle,axe||w.slot===5?100:66);
    if(run.guard){
      plot(w.x,w.y-65,58,7,"#210f30");
      const n=54*clamp(w.hp/w.maxHp,0,1);
      plot(w.x-27+n/2,w.y-65,n,3,"#ffcc60");
    }
  }
  for(const q of e.fx){
    const {kind,x,y,r,t:u}=q;
    ctx.save();ctx.translate(x,y);
    if(q.len){
      ctx.rotate(q.a);
      const beam=kind==="beam";
      if(q.clone)ctx.globalAlpha=.72;
      if(beam){
        drawFacePortal(q,t);
      }
      if(u<0){
        for(const s of [-1,1])pixelLine(0,s*r,q.len,s*r,"#ff5670",3);
        plot(q.len/2,0,q.len,2*r,"#ff40661f");
        if(!beam)fusionIcon(7,55,0,-1,138);
      }else if(beam){
        drawFaceStream(q,u,r);
      }else{
        const d=q.len*Math.min(1,u/.26);
        pixelLine(0,0,d,0,"#d08fff",6);
        for(let i=0;i<d;i+=q.clone?136:72)redCrescent(i,0,r,i%3+u*11,2.6);
        fusionIcon(7,d,0,u*18-1,150);
      }
    }else if(q.v){
      if(u<0){
        const tip=polarPoint({x:0,y:0},q.a,kind==="spear"?q.range:kind==="shock"||kind==="arc"?255:95);
        pixelLine(0,0,tip.x,tip.y,"#ff748a",3);
        if(kind==="arrow"&&!q.side)fusionIcon(5,0,0,q.a,118);
      }else if(kind==="orb"){
        pixelRing(0,0,r,"#e569ff",7);plot(0,0,r,r,"#fff6eb");
      }else if(kind==="shock"){
        ctx.rotate(q.a);
        for(let i=-32;i<=32;i+=3){
          const u=-i*i/56;
          plot(u-10,i,23,5,"#812ee0");plot(u,i,8,4,"#ffefff");
        }
      }else if(kind==="arc")redCrescent(0,0,r,q.a+1,2.4);
      else fusionIcon(kind==="spear"?4:1,0,0,q.a,kind==="spear"?115:79);
    }else{
      if(kind==="bomb"&&u< -1.45){ctx.restore();continue}
      if(kind==="bomb"&&u<-.98){
        const f=clamp((u+1.45)/.47,0,1);
        fusionFace(q.id,(q.fromX-x)*(1-f),(q.fromY-y)*(1-f)-85*Math.sin(f*Math.PI),40);
      }else{
        pixelRing(0,0,r,u<0?"#ff667d":"#fff8ca",4);
        if(u<0){
          pixelRing(0,0,r*Math.min(1,-u/(q.warning||1)),"#ffc77c",2);
          if(q.order){
            pixelRing(0,0,20,"#fff2be",3);
            ctx.textAlign="center";ctx.font="bold 14px monospace";ctx.fillStyle="#fff";
            ctx.fillText(q.order+"/15",0,5);
          }
          if(kind==="bomb")fusionFace(q.id,0,0,43);
        }else{
          const f=u/q.life;
          ctx.globalAlpha=1-f*.74;
          for(let i=0;i<23;i++){
            const a=i*2.4,d=r*(.45+f*.55);
            pixelLine(Math.cos(a)*d*.32,Math.sin(a)*d*.32,Math.cos(a)*d,Math.sin(a)*d,i%2?"#ca5fff":"#fff2be",6);
          }
          pixelRing(0,0,r*f,"#e37aff",11);
        }
        if(kind==="hammer")fusionIcon(3,-18,-360*clamp(-u/q.drop,0,1)+25,-1,142);
        if(kind==="axe"){
          const a=u<0?t*3:u*19;
          fusionIcon(2,r*.63*Math.cos(a),r*.63*Math.sin(a),a,153);
          if(u>=0)redCrescent(0,0,r*.92,a,4);
        }
      }
    }
    ctx.restore();
  }
  if(p.fusionBleed>0){
    plot(p.x,p.y-62,74,18,"#490f20");
    ctx.fillStyle="#ffb9af";ctx.font="bold 13px sans-serif";ctx.textAlign="center";
    ctx.fillText("出血 "+Math.ceil(p.fusionBleed)+"秒",p.x,p.y-57);
  }
  ctx.restore();
}

function drawFacePortal(q,t){
  ctx.fillStyle="#150523";
  ctx.beginPath();ctx.ellipse(0,0,68,87,0,0,Math.PI*2);ctx.fill();
  for(let i=0;i<4;i++){
    ctx.save();ctx.rotate(t*3+i*.4);ctx.scale(.48,1);
    pixelRing(0,0,72+i*9,i%2?"#c080ff":"#7125da",5);ctx.restore();
  }
  for(let i=0;i<5;i++){
    const f=q.faces[i],a=i*1.257+t*3+f.x*.51,d=60+f.y*18;
    fusionFace(i,Math.cos(a)*d,Math.sin(a)*d,19);
  }
}
function drawFaceStream(q,u,r){
  for(const [n,c] of [[2*r,"#5c0caeae"],[1.47*r,"#c53cffa0"],[.54*r,"#ffeaff"]])plot(q.len/2,0,q.len,n,c);
  q.faces.forEach((f,i)=>{
    const d=(f.x*q.len+u*920)%q.len;
    if(d<Math.hypot(width,height)+80)fusionFace(f.id,d,f.y*(r-30),21+i%9);
  });
}
