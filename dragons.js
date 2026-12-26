"use strict";
const wyrmTitle="超陰湿結合伝承六合級禁断魔龍神秘暴発王道超牛魔導解放戦線軍最終幻獣兵器型巨根魁";
const wyrmNames=["陰湿竜吉永","陰湿竜布施","陰湿竜泉"];
const wyrmMoves=["怯眼邪眼","劇毒猛撃","炎火抱擁","粉爆連撃","轟音氷柱","完全顕現"];
const wyrmColors=["#ff706e","#ec85ff","#79dfff","#d099ff"];
function wyrmHeroes(){
  return [run.player,run.partner].filter(h=>h?.hp>0);
}
function startWyrms(base){
  const p=leadHero();
  run.enemies=[];run.threats=[];run.waves=[];run.summons=0;if(run.endless)run.waiting=0;
  const w=run.wyrms={x:run.endless?p.x:0,y:run.endless?p.y:0,bodies:[],fx:[],hp:base.hp,type:base.type,over:base.over};
  const hp=Math.ceil(base.hp*.2);
  for(let i=0;i<3;i++){
    const a=i*2*Math.PI/3-Math.PI/2;
    run.enemies.push({...base,role:i,hp,maxHp:hp,fire:1.2+i*.88,
      x:fieldBound(p.x+270*Math.cos(a),arena.x-60),y:fieldBound(p.y+270*Math.sin(a),arena.y-60),
      type:{...base.type,name:wyrmNames[i]+(base.over?"EX":""),sprite:"wyrm"+i+(base.over?"Ex":""),size:47,ink:wyrmColors[i]}});
  }
  w.total=3*hp;
}
function resolveWyrms(){
  const w=run.wyrms;
  if(!w)return;
  run.enemies=run.enemies.filter(e=>{
    if(e.expire&&run.t>=e.expire)return false;
    if(e.role==null||e.hp>0)return true;
    if(e.role===3){w.done=true;return true}
    w.bodies.push({x:e.x,y:e.y,role:e.role});
    overlord.inherit(e);
    run.kills++;earnResearch(100);sample("boom",.17,.2,.76);
    return false;
  });
  if(w.done){
    run.enemies=run.enemies.filter(e=>!e.expire);
    run.threats=[];run.waves=[];
    for(const h of [run.player,run.partner])if(h)h.paralyzed=h.infected=h.frozen=h.hex=0;
    if(!run.lab&&!run.ex)run.bossIndex=Math.max(run.bossIndex,Math.floor(run.t/120));
    run.wyrms=null;
  }else if(!w.fused&&w.bodies.length===3){
    w.merge=0;w.fx=[];run.threats=[];run.waves=[];run.cue=null;bossArts.clear();
    ui.notice.hidden=true;run.noticeTime=0;
    naitoNote(58,820,2.35,"triangle",0,.14);
    sample("boom",.2,.2,.65);
  }
}
function mergeWyrms(dt){
  const w=run.wyrms,old=w.merge;
  w.merge+=dt;
  if(old<2.4&&w.merge>=2.4){sample("boom",.23,.2,.75);naitoNote(330,32,.95,"sine",0,.2)}
  if(w.merge<3.6)return;
  delete w.merge;w.fused=true;w.bodies=[];
  const type=w.type||enemyTypes[18];
  run.enemies.push({type,role:3,x:w.x,y:w.y,hp:w.hp*1.5,maxHp:w.hp*1.5,phase:0,fire:1.4,hit:0,
    tuning:{health:1,damage:1,speed:1,tempo:1},charge:0,dx:0,dy:0});
  if(w.over)run.enemies.at(-1).over=w.over;
  bossCue(run.enemies.at(-1),"enter");updateHud();
}
function wyrmAim(e,p){return Math.atan2(p.y-e.y,p.x-e.x)}
const wyrmArms=["sword","bow","axe","crystal","scythe","hammer","spear","fist"];
function armWyrm(e,a,d,dt){
  e.armTime=(e.armTime||0)-dt;
  if(e.armTime>0)return;
  const n=e.armIndex||0,id=wyrmArms[n%8];
  e.armIndex=n+1;e.armTime=(e.enraged?.79:1.11)*(e.beast?.82:1);
  const reach=Math.min(d,360);
  for(const offset of id==="crystal"?[-.32,0,.32]:[0]){
    const shot=id==="bow"||id==="crystal";
    run.wyrms.fx.push({kind:"arm",id,x:e.x,y:e.y,aim:a+offset,reach,
      t:-.56,life:shot?1.35:id==="fist"||id==="spear"?.54:.24});
  }
}
// Shared geometry keeps the warning, active pixels and collision in sync.
function armShape(q,t,mark){
  const {id,reach}=q;
  if(id==="hammer")return mark(reach,0,84);
  if(id==="bow"||id==="crystal"){
    const speed=id==="bow"?740:490;
    if(t>=0)return mark(t*speed,0,17);
    for(let x=0;x<speed*q.life;x+=32)mark(x,0,17);
  }else if(id==="spear"||id==="fist"){
    const fist=id==="fist",len=fist?172:355;
    const y=fist?(t<0?0:32*(Math.floor(t/.18)-1)):0;
    const end=t<0?len:len*(.3+.7*Math.sin(Math.PI*(t%.18)/.18));
    for(let x=28;x<=end;x+=18)mark(x,y,fist?38:19);
  }else{
    const [r,spread]=id==="axe"?[216,.55]:id==="scythe"?[245,1.7]:[184,1.05];
    const angle=t<0?0:spread*(2*t/q.life-1);
    for(let a=t<0?-spread:angle;a<= (t<0?spread:angle);a+=.15)
      for(let x=t<0?r:24;x<=r;x+=20)mark(x*Math.cos(a),x*Math.sin(a),24);
  }
}
function hitWyrmArm(q){
  areaHurt(q.id==="hammer"||q.id==="axe"?17:11,h=>{
    const a=wyrmAim(q,h)-q.aim,d=distance(q,h),u=d*Math.cos(a),v=d*Math.sin(a);
    let hit=false;
    armShape(q,q.t,(x,y,r)=>{if((u-x)**2+(v-y)**2<(r+10)**2)hit=true});
    return hit;
  });
}
// Layered, tapered pixel strokes. All offsets stay local to the attack.
function wyrmStreak(x,y,len,width,color){
  ctx.fillStyle=color;
  for(let i=0;i<len;i+=3){
    const h=3*Math.ceil(width*(i+3)/len/3);
    ctx.fillRect(x-len+i,y-h/2,3,h);
  }
}
function wyrmGem(s,ice){
  const edge=ice?"#3296ef":"#a340ff",light=ice?"#8ffaff":"#ff89ea";
  for(let x=-s;x<s*1.6;x+=2){
    const h=Math.ceil(s*.78*(x<-.3*s?(x+s)/(.7*s):(1.6*s-x)/(1.9*s)));
    plot(x,0,3,2*h+4,"#230e40");
    plot(x,0,3,2*h,edge);
    plot(x,-h*.5,3,h,light);
    plot(x,h*.15,3,2,"#feffff");
  }
  pixelLine(-s,0,-s*.3,-s*.75,"#ffffff",3);
}
function drawWyrmArm(q){
  ctx.rotate(q.aim);
  const {id,t}=q;
  let u=55,v=0;
  armShape(q,t,(x,y,r)=>{
    if(t<0){
      if(id==="hammer")pixelRing(x,y,r,"#ff6576",4);
      else plot(x,y,4,4,"#ff6576");
    }else{u=x;v=y}
  });
  if(t>=0){
    const p=t/q.life;
    if(id==="hammer"){
      ctx.translate(u,0);
      for(let j=0;j<12;j++){
        ctx.rotate(Math.PI/6);
        const x=(65+17*Math.sin(j*27))*Math.sqrt(p);
        pixelLine(0,0,x*.6,7,"#491230",10);
        pixelLine(x*.6,7,x,-5,"#491230",8);
        pixelLine(0,0,x*.6,7,"#ff862b",5);
        pixelLine(x*.6,7,x,-5,"#fff597",3);
      }
      pixelRing(0,0,84*Math.sqrt(p),"#ffd568",5);
      u=0;v=-35*p;
    }else if(id==="bow"||id==="crystal"){
      ctx.translate(u,0);
      wyrmStreak(-8,0,Math.min(118,u),16,"#9d2479");
      wyrmStreak(-5,0,Math.min(84,u),6,"#ffdbac");
      if(id==="crystal")wyrmGem(15,false);
      else{
        pixelLine(-40,0,14,0,"#fffaba",5);
        for(const side of [-1,1]){
          pixelLine(-12,side*12,15,0,"#e63453",8);
          pixelLine(-12,side*12,15,0,"#fffaba",3);
          pixelLine(-42,side*8,-30,0,"#ff7943",5);
        }
      }
      return;
    }else if(id==="spear"||id==="fist"){
      const fist=id==="fist";
      for(const side of [-1,1]){
        wyrmStreak(u-18,v+side*(fist?22:12),u*.72,5,"#ff8d45");
        pixelLine(u-20,v,u+8,v+side*24,"#ffdf87",4);
      }
      wyrmStreak(u,v,u,fist?36:21,"#a81349");
      wyrmStreak(u,v,u*.9,fist?22:11,"#ff982d");
      wyrmStreak(u,v,u*.76,6,"#fffad9");
      if(!fist){ctx.translate(u,v);wyrmGem(16,true);return}
    }else{
      const a=Math.atan2(v,u),r=Math.hypot(u,v),axe=id==="axe",scythe=id==="scythe";
      ctx.rotate(a);
      const arc=Math.min(p*(axe?1.1:scythe?3.4:2.1),scythe?1.65:.97);
      for(let i=0;i<=72;i++){
        const f=i/72,b=-arc*f,d=r*(1-.18*f*f),w=(axe?46:scythe?21:31)*(1-f);
        const x=Math.cos(b),y=Math.sin(b);
        for(const [off,size,c] of [[0,w+4,"#551134"],[0,w,scythe?"#d84eff":"#ff3748"],[.19*w,w*.56,"#ffb436"],[.32*w,w*.24,"#fffde5"],[-.75*w,3,"#ff7250"]])
          plot(x*(d+off),y*(d+off),size+3,size+3,c);
      }
      wyrmStreak(r,0,r,18,"#ff3347");wyrmStreak(r,0,r*.92,7,"#fff8c4");
      u=r*.72;v=0;
    }
  }
  const icon=id==="spear"||id==="fist"?skillTile(id,false,false):weaponTile(id,false);
  ctx.translate(u,v);ctx.rotate(Math.PI/4);
  ctx.drawImage(icon,-24,-24,48,48);
}
function tickWyrm(e,p,dt){
  const w=run.wyrms;
  e.hit-=dt;
  if(!e.enraged&&e.hp<=e.maxHp*.4){
    e.enraged=true;e.fire=Math.min(e.fire,.55);bossCue(e,"rage");
    if(e.role===3)e.phase=0;
  }
  const rage=e.enraged,a=wyrmAim(e,p),d=distance(e,p);
  if(e.role===3)armWyrm(e,a,d,dt);
  if(e.dash>0){
    const step=Math.min(dt,e.dash)*865;
    e.x=fieldBound(e.x+step*Math.cos(e.aim),arena.x);e.y=fieldBound(e.y+step*Math.sin(e.aim),arena.y);
    e.dash-=dt;areaHurt(19,h=>distance(h,e)<52);return;
  }
  if(e.role<3){
    e.biteCd=(e.biteCd??.5)-dt;
    if(e.jaws){
      const j=e.jaws;j.t+=dt;
      if(j.t>=0&&!j.snap){
        j.snap=true;sample("punch",.17,.1,.75);
        areaHurt(12,h=>distance(h,j)<44);
      }
      if(j.t>.2)delete e.jaws;
      return;
    }
    if(!e.lock&&e.biteCd<=0&&d<104&&e.fire>.25){
      e.jaws={x:p.x,y:p.y,t:-.42};e.biteCd=rage?1.28:1.75;return;
    }
  }
  if(!e.lock&&d>(e.role===3?145:74)){
    const step=Math.min(d,dt*(d>520?455:e.role===3?98:rage?168:138));
    e.x+=Math.cos(a)*step;e.y+=Math.sin(a)*step;
  }
  e.fire-=dt;
  if(e.fire>0)return;
  if(e.role===3){
    const k=e.phase++%6;
    const moves=[k];
    if(rage&&(k===2||k===4))moves.push(k===2?3:1);
    announce(moves.map(i=>wyrmMoves[i]).join(" ＋ "),1.12);
    for(const i of moves)castWyrm(e,i,p);
    e.fire=rage?1.56:2.01;
    return;
  }
  if(!e.lock){
    e.lock=true;e.aim=a;e.fire=e.repeat?.48:.8;
    if(!e.repeat)e.repeat=rage?3:1;
    return;
  }
  e.lock=false;
  if(e.role===0){e.dash=.43;sample("rush",.19)}
  if(e.role===1){
    w.fx.push({kind:"ray",x:e.x,y:e.y,aim:e.aim,length:1900,t:0,life:.25});
    sample("beam",.18);
  }
  if(e.role===2)wyrmWave(e,false);
  if(e.legacy&&e.repeat<=1)overlord.echo(e);
  e.fire=--e.repeat>0?.19:1.95;
}
function wyrmOpening(q,a){
  return Math.abs(Math.sin(2*(a-q.aim)))<(q.eye?.78:.54);
}
function wyrmWave(e,eye,delay=0){
  const a=wyrmAim(e,closestHero(e))+.48;
  run.wyrms.fx.push({kind:"wave",x:e.x,y:e.y,t:eye?-1.15-delay:0,aim:a,eye,rage:e.enraged,
    life:(run.endless?Math.max(3200,...wyrmHeroes().map(h=>distance(e,h)+800)):3000)/430});
  sample("shock",.15,.2,.72);
}
function castWyrm(e,k,p){
  const fx=run.wyrms.fx,r=e.enraged,a=wyrmAim(e,p);
  if(k===0)for(let i=0;i<(r?5:3);i++)wyrmWave(e,true,i*.57);
  if(k===1)for(let i=0;i<(r?5:3);i++){
    for(let j=-5;j<=5;j++)fx.push({kind:"venom",x:e.x,y:e.y,aim:a+j*.22+(i%2)*.09,
      t:-.52-i*.39,life:2.8,rank:i});
  }
  if(k===2)for(let i=0;i<(r?8:5);i++){
    const b=a+i*2*Math.PI/(r?8:5),d=i?135+Math.random()*195:0;
    fx.push({kind:"vortex",x:p.x+Math.cos(b)*d,y:p.y+Math.sin(b)*d,t:-.85,life:4.5,rage:r});
  }
  if(k===3)run.wyrms.gardens={until:run.t+3.2,tracks:[],rage:r};
  if(k===4)for(let i=0;i<(r?48:24);i++)fx.push({kind:"shard",x:e.x,y:e.y,
    aim:a+i*Math.PI/12,t:-.85-i*.062,life:2.45,rage:r});
  if(k===5){
    for(const [i,id] of [3,8,4].entries()){
      spawnEnemy(id,223,a+i*2.094);
      const unit=run.enemies.at(-1);
      unit.type={...unit.type,size:Math.round(unit.type.size*1.85)};
      unit.expire=run.t+(r?16:9);
      unit.hp=unit.maxHp=Math.max(unit.hp*3,e.maxHp*.035);
      unit.tuning.damage*=1.45;unit.tuning.speed*=1.35;unit.tuning.tempo*=1.55;
      if(i===2)unit.type={...unit.type,name:"マイクロビキニズミ",sprite:"izumi"};
    }
  }
}
function wyrmStatus(h,dt){
  h.frozen=Math.max(0,(h.frozen||0)-controlTick(dt));
  h.paralyzed=Math.max(0,(h.paralyzed||0)-controlTick(dt));
  h.infected=Math.max(0,(h.infected||0)-dt);
  if(h.infected>0&&(h.sporeTick-=dt)<=0){
    h.sporeTick=1;statusLoss(h,h.maxHp*.018,"toxin");h.flash=.12;
  }
  h.hex=0; // Clear legacy curse on resume.
}
function tickWyrmField(dt){
  const w=run.wyrms,heroes=wyrmHeroes(),next=[];
  const g=w.gardens;
  if(g&&!(run.t<g.until))w.gardens=null;
  else if(g)for(const h of heroes){
    const key=h===run.player?0:1;
    const trail=g.tracks[key]??={i:0,next:0};
    const burst=run.t>=trail.next;
    if(!burst&&distance(h,trail)<18)continue;
    trail.x=h.x;trail.y=h.y;
    if(burst)trail.next=run.t+.64;
    next.push({x:h.x,y:h.y,kind:"flower",garden:1+trail.i++%5,
      t:-.52,life:.23,rage:g.rage,petalsOnly:!burst});
  }
  for(const q of w.fx){
    q.t+=dt;if(q.t>=q.life)continue;
    next.push(q);
    if(q.t<0)continue;
    if(q.kind==="arm"){hitWyrmArm(q);continue}
    if(q.kind==="wave"){
      q.r=q.t*430;
      if(q.eye&&q.r<90)continue;
      for(const h of heroes){
        if(Math.abs(distance(q,h)-q.r)>16)continue;
        if((q.eye&&distance(h,q)<90)||wyrmOpening(q,wyrmAim(q,h)))continue;
        if(!q.eye||!q.rage)hurt(q.eye?12:15,undefined,h,true);
        if(q.eye)h.paralyzed=q.rage?.65:.42;
      }
    }else if(q.kind==="ray")areaHurt(18,h=>lineGap(h,q)<19);
    else if(q.kind==="vortex"){
      for(const h of heroes)if(distance(h,q)<59){
        const a=wyrmAim(h,q)+.78;
        h.x+=Math.cos(a)*dt*113;h.y+=Math.sin(a)*dt*113;
        hurt(q.rage?19:13,undefined,h,true);
      }
    }else if(q.kind==="flower"){
      if(!q.pop){
        q.pop=true;
        if(q.petalsOnly)continue;
        sample("kill",.11);
        for(let i=0;i<6;i++)next.push({kind:"pollen",x:q.x,y:q.y,t:0,life:.88,aim:i*Math.PI/3});
        areaHurt(12,h=>distance(h,q)<(q.rage?70:48));
      }
    }else{
      const ice=q.kind==="shard",dust=q.kind==="pollen";
      const step=dt*(ice?330:dust?131:249);
      q.x+=step*Math.cos(q.aim);q.y+=step*Math.sin(q.aim);
      if(!dust&&q.t*(ice?330:249)<90)continue;
      for(const h of heroes)if(distance(h,q)<(ice&&q.rage?28:dust?13:19)){
        if(dust){if(!h.infected)h.sporeTick=1;h.infected=4}
        else if(hurt(ice?14:7+q.rank*3,undefined,h,true)){
          if(ice)h.frozen=.56;
          else{h.poison=Math.max(h.poison,2+q.rank);h.poisonTick=.65}
        }
      }
    }
  }
  w.fx=next;
}

function wyrmSprite(role,x,y,size,alpha=1){
  const name=role===3?"fusion":"wyrm"+role,img=run.ex?overlord.picture(name):enemyArt[name].image;
  if(run.ex)size*=role===3?1.22:1.1;
  const k=size/Math.max(img.width,img.height);
  ctx.save();ctx.translate(x,y);ctx.globalAlpha=alpha;
  ctx.drawImage(img,-k*img.width/2,-k*img.height/2,k*img.width,k*img.height);ctx.restore();
}
function drawWyrm(e){
  if(e.over)overlord.aura(e,e.role===3?118:66);
  const color=wyrmColors[e.role];
  if(e.lock){
    if(e.role===2)pixelRing(e.x,e.y,70+e.fire*55,color,6);
    else{
      const d=e.role===0?372:1700;
      ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.aim);
      for(const sign of [-1,1])for(let i=0;i<d;i+=32)plot(i,sign*(e.role?18:48),21,3,"#ff7975");
      ctx.restore();
    }
  }
  ctx.save();ctx.translate(e.x,e.y+Math.sin(run.t*3+e.role)*4);
  if(e.role===3){
    for(let i=0;i<22;i++){
      const a=i*2.4+run.t*.55,r=107+10*Math.cos(i*4+run.t);
      plot(Math.cos(a)*r,Math.sin(a)*r,5,11,e.enraged?"#ff475b":"#bf77ff");
    }
  }
  wyrmSprite(e.role,0,0,e.role===3?235:133,e.hit>0?.78:1);
  if(e.role<3){
    if(e.jaws){
      const j=e.jaws;ctx.save();ctx.translate(j.x-e.x,j.y-e.y);
      if(j.t<0)rimMarks(44,"#ff6543");
      const gap=Math.max(0,-j.t*91);
      for(const s of [-1,1]){
        plot(0,s*(gap+12),68,8,"#9b264c");
        for(let i=-2;i<=2;i++)for(let k=0;k<4;k++)plot(i*13,s*(gap+8-k*4),10-k*2,4,"#fff3cf");
      }
      ctx.restore();
    }
    plot(0,-68,78,8,"#181226");plot(36*(e.hp/e.maxHp-1),-68,72*e.hp/e.maxHp,4,color);
  }
  ctx.restore();
  if(e.over)overlord.dizzy(e,e.role===3?128:70);
}
// Attacks already in flight are drawn separately so they can be outlined.
const wyrmShots=new Set(["vortex","pollen","shard","venom","ray"]);
function drawWyrmField(camera,w,h,flying=false){
  const state=run.wyrms;
  if(!state)return;
  if(!flying)for(const b of state.bodies)wyrmSprite(b.role,b.x,b.y,113,.52);
  for(const q of state.fx){
    const {x,y,t,kind}=q;
    if((t>=0&&wyrmShots.has(kind))!==flying)continue;
    if(Math.abs(x-camera.x)>w/2+140||Math.abs(y-camera.y)>h/2+140){
      if(kind!=="arm"&&kind!=="wave"&&kind!=="ray")continue;
    }
    ctx.save();ctx.translate(x,y);
    if(kind==="arm"){drawWyrmArm(q);ctx.restore();continue}
    if(kind==="wave"){
      const r=q.r||52;
      if(q.eye&&t< -1.15){ctx.restore();continue}
      if(q.eye&&(t<0||r<90)){
        for(let j=0;j<4;j++){
          ctx.save();ctx.rotate(q.aim+j*Math.PI/2);
          for(let d=92;d<620;d+=42){
            for(const side of [-1,1])pixelLine(d-9,side*6,d,0,"#6effda",4);
          }
          ctx.restore();
        }
        pixelRing(0,0,90,"#6effda",4);
        ctx.restore();continue;
      }
      if(t<0)rimMarks(90,"#ff9188");
      else{
        const count=Math.ceil(r*.7);
        for(let i=0;i<count;i++){
          const a=i*2*Math.PI/count;
          if(wyrmOpening(q,a))continue;
          const u=Math.cos(a)*r,v=Math.sin(a)*r;
          if(Math.abs(x+u-camera.x)>w/2+15||Math.abs(y+v-camera.y)>h/2+15)continue;
          plot(u,v,16,16,"#261037");plot(u,v,11,11,q.eye?"#ff468b":"#a66aff");plot(u,v,5,5,"#fff3ff");
        }
      }
    }else if(kind==="ray"){
      ctx.rotate(q.aim);
      for(const [height,color] of [[38,"#311342"],[26,"#db55ff"],[9,"#fffaff"]])plot(q.length/2,0,q.length,height,color);
    }else if(kind==="vortex"){
      if(t<0)rimMarks(59,"#ff7772");
      else for(let j=0;j<10;j++){
        const a=run.t*10+j*1.4,d=14+j*4;
        for(let k=0;k<9;k++)plot(Math.cos(a+k*.22)*d,Math.sin(a+k*.22)*d*.4-j*9+23,10,10,k<3?"#ff4537":k<7?"#ff9428":"#fff798");
      }
    }else if(kind==="flower"){
      const r=q.rage?70:48;
      const seed=(q.garden||1)-1;
      if(t<0){
        const u=clamp((t+.52)/.12,0,1);
        const s=Math.round((q.petalsOnly?26:34)*(1-(1-u)**3+.18*Math.sin(u*Math.PI)));
        ctx.drawImage(enemyArt["garden"+(seed+1)].image,-s,-s,2*s,2*s);
        if(!q.petalsOnly)rimMarks(r,t<-.12?"#ff6a8b":"#fff0a2");
      }else{
        const u=t/.23;
        ctx.globalAlpha*=1-u*u;
        if(!q.petalsOnly)pixelRing(0,0,r,"#ffad50",6);
        for(let i=0;i<(q.petalsOnly?6:18);i++){
          const a=i*2.4+seed+u*.48,d=r*(.24+(1-(1-u)**2)*(.6+i%4*.18));
          plot(d*Math.cos(a),d*Math.sin(a)-14*u,4+i%3,5,["#ff85ae","#fff49a","#bba0ff","#ffffff"][i%4]);
        }
      }
    }else if(kind==="pollen"){
      plot(0,0,12,12,"#9f4a12");plot(0,0,8,8,"#ffea62");
    }else{
      ctx.rotate(q.aim);
      const ice=kind==="shard",size=ice&&q.rage?22:13;
      if(t<0){
        if(t>-.6)for(const s of [-1,1])pixelLine(48+30*t,s*7,65+30*t,0,ice?"#b9faff":"#abff78",3);
      }else if(ice){
        wyrmStreak(-6,0,48,10,"#4172c9");
        wyrmGem(size,true);
      }else{
        const bend=Math.sin(17*t+q.aim*4);
        for(let j=10;j>=0;j--){
          const r=2+16*(1-j/11)**2,y=bend*j*.9;
          plot(-3*j,y,r+4,r+4,"#282039");
          plot(-3*j,y,r,r,"#70cb18");
        }
        plot(0,0,14,18,"#a1ee29");plot(0,0,18,12,"#a1ee29");
        plot(2,-4,7,4,"#f6ffac");
        plot(-19,-7*bend,5,5,"#d2ff43");
      }
    }
    ctx.restore();
  }
}
function drawMerge(camera,W,H){
  const w=run.wyrms,t=w.merge,pull=awakenEase((t-.8)/1.6),back=awakenEase((t-2.99)/.61);
  const focus=awakenEase(t/.55)*(1-back);
  let scale=1;
  for(const b of w.bodies)scale=Math.min(scale,W/(2*Math.abs(b.x-w.x)+190),H/(2*Math.abs(b.y-w.y)+190));
  const zoom=1+(scale-1)*focus*(1-awakenEase((t-1.4)/1.1));
  const X=camera.x+(w.x-camera.x)*focus,Y=camera.y+(w.y-camera.y)*focus;
  const shock=Math.max(0,t-2.4),shake=stillCamera.matches?0:shock?18*Math.exp(-shock*6):pull*6;
  ctx.save();ctx.translate(W/2+shake*Math.sin(91*t),H/2+shake*Math.cos(87*t));ctx.scale(zoom,zoom);ctx.translate(-X,-Y);
  ctx.imageSmoothingEnabled=false;drawGround(X,Y,false,run.t,W/zoom,H/zoom);
  ctx.fillStyle="rgba(27,4,52,"+focus*.58+")";ctx.fillRect(X-W/zoom,Y-H/zoom,W*2/zoom,H*2/zoom);
  ctx.translate(w.x,w.y);
  if(!shock)for(const b of w.bodies){
    const a=wyrmAim(w,b)+pull*4.5,r=distance(w,b)*(1-pull);
    const x=r*Math.cos(a),y=r*Math.sin(a),color=wyrmColors[b.role];
    pixelLine(x,y,0,0,"#140627",17);pixelLine(x,y,0,0,color,6);
    for(let j=0;j<20;j++){
      const f=(j/20+t*.83)%1;
      plot(x*f+Math.sin(j)*13,y*f+Math.cos(j)*13,8,8,"#ffe4ff");
    }
    pixelRing(x,y,76+11*Math.sin(t*9),color,7);
    wyrmSprite(b.role,x,y,125*(1-pull*.6));
  }
  if(t>1.45)purpleStorm(t,0,0,.7+pull*.5);
  if(shock){
    const r=Math.hypot(W,H)*shock;
    if(shock<.58){pixelRing(0,0,r,"#ad44ff",24);pixelRing(0,0,r,"#fff3ff",7)}
    wyrmSprite(3,0,0,235+86*(1-back));
    ctx.fillStyle="rgba(245,209,255,"+(stillCamera.matches?.14:.92)*Math.exp(-shock*10)+")";
    ctx.fillRect(-W,-H,2*W,2*H);
  }
  ctx.restore();
  ctx.save();ctx.textAlign="center";ctx.font="bold 19px sans-serif";ctx.fillStyle="#fff4c3";
  ctx.shadowColor="#291633";ctx.shadowBlur=5;
  const lines=shock?[wyrmTitle.slice(0,17),wyrmTitle.slice(17)]:["三竜結合　◆　禁断解放"];
  lines.forEach((s,i)=>ctx.fillText(s,W/2,H*.78+24*i,W-32));ctx.restore();
}

const tileForms=[
  [[-1,0],[0,0],[1,0],[0,1]],[[0,-1],[0,0],[0,1],[0,2]],
  [[0,0],[1,0],[0,1],[1,1]],[[-1,0],[0,0],[0,1],[1,1]],
  [[-1,1],[0,1],[0,0],[1,0]],[[0,-1],[0,0],[0,1],[1,1]],[[1,-1],[1,0],[1,1],[0,1]]
];
const tileColors=["#c687ff","#5ceaff","#ffdc51","#fa6083","#69ed9f","#ff9544","#6186ff"];
function startIntelli(e){
  run.exam={blocks:[],pi:[],round:0};
  e.fire=1.2;
}
function blockTouch(b,h,r){
  // Sweep the full drop between frames, including high-speed enraged drops.
  const x=(b.x+(b.oldX??b.x))/2,y=(b.y+(b.oldY??b.y))/2;
  const w=12+r+Math.abs(b.x-x),hgt=12+r+Math.abs(b.y-y);
  if(Math.abs(x-h.x)>48+w||Math.abs(y-h.y)>48+hgt)return false;
  return tileForms[b.form].some(([u,v])=>Math.abs(x+24*u-h.x)<w&&Math.abs(y+24*v-h.y)<hgt);
}
function tickIntelli(e,p,dt){
  const s=run.exam,a=wyrmAim(e,p);
  e.hit-=dt;checkBossPhase(e);
  if(distance(e,p)>166){e.x+=Math.cos(a)*dt*85;e.y+=Math.sin(a)*dt*85}
  if((e.fire-=dt)<=0){
    if(e.phase++%2===0){
      const n=(e.enraged?32:18)+(e.over?6:0);
      for(let i=0;i<n;i++)s.pi.push({x:e.x,y:e.y,a:a+i*2*Math.PI/n,v:i%2?170:233,life:4});
      sample("beam",.14);
    }else{
      for(let j=0;j<(e.enraged?4:2)+(e.over?1:0);j++){
        const dir=s.round++%4,vertical=dir%2===0,sign=dir<2?1:-1;
        s.blocks.push({form:Math.floor(Math.random()*7),vertical,sign,hard:e.enraged,
          offset:j===0?0:(Math.random()-.5)*.66,t:-(e.enraged?1:1.12)-j*(e.enraged?.66:.82)});
      }
      sample("open",.18);
    }
    e.fire=(e.enraged?1.84:2.35)*(e.over?.84:1);
  }
  s.pi=s.pi.filter(q=>{
    q.x+=dt*q.v*Math.cos(q.a);q.y+=dt*q.v*Math.sin(q.a);
    areaHurt(11,h=>distance(h,q)<20);
    return (q.life-=dt)>0;
  });
  const camera=leadHero();
  for(const b of s.blocks){
    const length=b.vertical?height:width,across=b.vertical?width:height;
    b.t+=dt;
    const warning=b.hard?1:1.12;
    if(b.t < -warning)continue;
    const axis=b.vertical?camera.x:camera.y;
    if(b.lane==null){
      const cells=tileForms[b.form].map(cell=>24*cell[b.vertical?0:1]);
      b.mid=(Math.min(...cells)+Math.max(...cells))/2;
      b.span=Math.max(...cells)-Math.min(...cells)+24;
      b.lane=axis+across*b.offset-b.mid;
    }
    const f=clamp(b.t/(b.hard?.25:.68),0,1);
    const coords=tileForms[b.form].map(cell=>cell[b.vertical?1:0]*b.sign);
    const end=length/2-14-24*Math.max(...coords);
    const pos=b.sign*((-length/2-68)*(1-f)+end*f),off=b.lane-axis;
    // Dock only after the crossing, without sweeping back across the field.
    if(f===1&&!b.set)b.dock=clamp(off+b.mid,b.span/2-across/2,across/2-b.span/2)-b.mid;
    const cross=b.set?b.dock:off;
    b.oldX=b.x;b.oldY=b.y;
    b.x=camera.x+(b.vertical?cross:pos);b.y=camera.y+(b.vertical?pos:cross);
    if(b.t<0)continue;
    if(f===1&&!b.set){b.set=true;sample("punch",.12)}

    areaHurt(b.hard?19:14,h=>blockTouch(b,h,9));
  }
  if(s.blocks.length)run.gems=run.gems.filter(g=>!s.blocks.some(b=>b.t>=0&&blockTouch(b,g,5)));
}
function drawIntelli(e){
  const s=run.exam,img=e.over?overlord.picture("intelli"):enemyArt.intelli.image;
  if(e.over)overlord.aura(e,88);
  ctx.drawImage(img,e.x-79,e.y-102,158,210);
  if(e.over)overlord.dizzy(e,96);
  ctx.save();ctx.textAlign="center";ctx.font="bold 26px monospace";ctx.lineWidth=5;
  for(const q of s.pi){
    ctx.strokeStyle="#26123b";ctx.strokeText("π",q.x,q.y+7);
    ctx.fillStyle=e.enraged?"#ffc477":"#bcffff";ctx.fillText("π",q.x,q.y+7);
  }
  for(const b of s.blocks){
    if(b.t<0){
      if(b.lane==null)continue;
      const p=leadHero();
      ctx.save();ctx.translate(b.vertical?b.x:p.x,b.vertical?p.y:b.y);ctx.rotate(b.vertical?Math.PI/2:0);
      const len=b.vertical?height:width;
      ctx.translate(0,b.vertical?-b.mid:b.mid);
      const half=b.span/2+9;
      for(const side of [-1,1])pixelLine(-len/2,half*side,len/2,half*side,b.hard?"#ff5374":"#ffb575",2);
      plot(0,0,len,half*2,b.hard?"#ff45553e":"#ff936729");
      for(let i=-len/2+((b.t+2)*105%62)*b.sign;i<len/2;i+=62)for(const d of [-1,1])pixelLine(i,0,i-10*b.sign,9*d,"#ff8b75",4);
      ctx.restore();continue;
    }
    for(const [i,j] of tileForms[b.form]){
      const x=b.x+i*24,y=b.y+j*24;
      plot(x,y,24,24,"#231935");plot(x,y,21,21,tileColors[b.form]);
      plot(x-2,y-8,15,3,"#ffffffbc");plot(x,y+8,19,4,"#16153c70");
    }
  }
  ctx.restore();
}
function beginQuestion(e){
  const s=run.exam;
  s.question=6;s.pi=[];s.x=run.endless?leadHero().x:0;s.y=run.endless?leadHero().y:0;
  run.threats=[];run.waves=[];run.noticeTime=0;ui.notice.hidden=true;
  e.hp=1;e.x=s.x;e.y=s.y-113;
  if(e.over)overlord.examStart(e);
  wyrmHeroes().forEach((h,i)=>{h.x=s.x;h.y=s.y+75*i;h.bound=h.frost=0});
  sample("level",.16);
}
function answerZone(h,s){
  for(const side of [-1,1])if(Math.hypot(h.x-s.x-side*87,h.y-s.y)<66)return side;
  return 0;
}
function tickQuestion(dt){
  const s=run.exam,e=run.enemies.find(q=>q.type.skill==="intelli");
  wyrmHeroes().forEach((h,i)=>{
    const v=h===run.player?movement():performance.now()-coop.received<400?coop.move:{x:0,y:0};
    h.x=s.x+clamp(h.x-s.x+v.x*h.speed*dt,-138,138);
    h.y=s.y+clamp(h.y-s.y+v.y*h.speed*dt,-92,92);
  });
  if((s.question-=dt)>0)return;
  if(s.final)return overlord.grade(e);
  let missing=false;
  for(const h of wyrmHeroes())if(!answerZone(h,s)){h.hp*=.5;missing=true}
  const revive=missing||Math.random()<.5;
  delete s.question;
  if(revive){
    e.hp=e.maxHp*.5;e.fire=1.6;e.phase=0;
    announce(missing?"未回答　HP半減・強制復活":"✖　インテリズミ復活");
    sample("boom",.17);
  }else{
    e.hp=0;run.exam=null;releaseGems();announce("○　インテリズミ撃破");
  }
  updateHud();
}
function drawQuestion(W,H){
  const s=run.exam;
  ctx.save();ctx.translate(W/2,H/2);const k=Math.min(1,W/345,H/370);ctx.scale(k,k);
  ctx.translate(-s.x,-s.y);
  drawGround(s.x,s.y,false,run.t,W/k,H/k);
  ctx.fillStyle="#16103385";ctx.fillRect(s.x-W/k,s.y-H/k,2*W/k,2*H/k);
  ctx.textAlign="center";
  for(const side of [-1,1]){
    const x=s.x+side*87;
    ctx.beginPath();ctx.arc(x,s.y,66,0,2*Math.PI);ctx.fillStyle=side<0?"#007990ba":"#a1274aba";ctx.fill();
    pixelRing(x,s.y,66,side<0?"#61fff4":"#ff9496",5);
    ctx.fillStyle="white";ctx.font="bold 58px sans-serif";ctx.fillText(side<0?"○":"✖",x,s.y+20);
  }
  for(const h of wyrmHeroes())drawPlayer(h);
  if(s.final){overlord.examText(s);ctx.restore();return}
  ctx.font="bold 17px sans-serif";ctx.fillStyle="#fff9e1";
  ctx.fillText("この後【超難問龍王 インテリズミ】は",s.x,s.y-129,330);
  ctx.fillText("倒れるでしょうか？",s.x,s.y-104);
  ctx.fillText("残り "+Math.ceil(s.question)+" 秒　未回答はHP半減・強制復活",s.x,s.y+128,325);
  ctx.restore();
}
