"use strict";
// 工区対抗戦: the foreman walks out at night and fights with the weapons of the main game.
// Rules first (no DOM), then the pictures. Only the player's own yard in solo and CPU matches has a foreman.
const siegeHero=(()=>{
  const S=siege,{N,C,X,Y}=S;
  // reach and radius in plots, rest in seconds between blows, power: damage on the first night.
  const weapons={
    sword:{name:"剣",power:20,rest:.42,reach:1.75,pierce:3,note:"前をなぎ払う。速く、扱いやすい"},
    bow:{name:"弓",power:24,rest:.62,reach:7,pierce:4,note:"遠くの敵を、一直線に4体まで貫く"},
    hammer:{name:"槌",power:50,rest:1.15,reach:1.7,pierce:99,note:"遅いが重い。装甲ごと砕き、まわりの敵の足を止める"},
    sickle:{name:"鎌",power:22,rest:.72,reach:1.6,pierce:2,note:"まわりをすべて刈る。倒すたびに体力が少し戻る"}
  };
  const pace=3.6,roll={time:.24,speed:11,rest:1.05,safe:.32},justTime=.3,bonusTime=3,blowRest=.55;
  // What each enemy does to the foreman: wind (warning time), r (size of the marked ground), hurt, from (how near it must be).
  const blows={yopi:[.62,.7,8,1.15],izumi:[.62,.7,8,1.15],fuse:[.62,.7,8,1.15],claw:[.5,.75,12,1.3],rice:[.8,.95,17,1.35],poison:[1,.85,10,4.4],water:[1.05,.95,13,4.8],chief:[1.25,2,34,3]};
  const far=new Set(["poison","water"]);

  const create=(weapon="sword")=>({x:C,y:0,px:C,py:0,w:weapons[weapon]?weapon:"sword",ready:false,out:false,down:false,hp:100,max:100,cd:0,wait:0,roll:0,rollCd:0,safe:0,hurt:0,just:0,rx:0,ry:1,fx:0,fy:1,step:0,marks:[],kills:0,phase:""});
  // A yard that was saved in the middle of a fight starts with the foreman indoors.
  const clean=h=>{const n=create(h?.w);n.ready=!!h?.ready;return n};
  const open=(s,x,y)=>{const a=Math.round(x),b=Math.round(y);if(!s.g.inside(a,b))return false;const i=S.at(a,b);return !S.blocked(s.map[i])&&!s.g.inCore(i)};
  const vigour=s=>100+8*(s.lv-1);
  // The foreman keeps pace with the nights the way the shelling does, and with the level of the headquarters.
  const might=s=>S.hardness[s.hard].grow**(s.night-1)*(1+.08*(s.lv-1));
  const can=s=>!s.over&&!s.hero.down&&s.hero.wait<=0&&(s.phase==="night"||s.foes.length>0);

  function enter(s){
    const h=s.hero;if(h.out||!can(s))return false;
    let spot=null;for(let r=2;r<7&&!spot;r++)for(let dy=r;dy>=-r&&!spot;dy--)for(let dx=0;dx<=r&&!spot;dx++)for(const u of [dx,-dx])if(Math.max(Math.abs(u),Math.abs(dy))===r&&open(s,C+u,s.g.cy+dy)){spot=[C+u,s.g.cy+dy];break}
    if(!spot)return false;
    Object.assign(h,{x:spot[0],y:spot[1],px:spot[0],py:spot[1],out:true,ready:true,cd:.2,roll:0,rollCd:0,safe:.8,hurt:0,just:0,marks:[]});
    s.fx.push({k:"call",x:h.x,y:h.y,t:0});s.events.push(["hero","out"]);return true;
  }
  function leave(s,why="back"){
    const h=s.hero;if(!h.out)return;h.out=false;h.marks=[];if(why==="back")h.wait=4;s.events.push(["hero",why]);
  }
  function dodge(s,dx,dy){
    const h=s.hero;if(!h.out||h.roll>0||h.rollCd>0)return false;
    let n=Math.hypot(dx,dy);if(n<.2){dx=h.fx;dy=h.fy;n=Math.hypot(dx,dy)||1}
    h.rx=dx/n;h.ry=dy/n;h.roll=roll.time;h.safe=Math.max(h.safe,roll.safe);h.rollCd=roll.rest;s.fx.push({k:"heroRoll",x:h.x,y:h.y,X:h.rx,Y:h.ry,t:0});
    // Leaving marked ground at the last moment is what counts, wherever the roll ends.
    if(h.marks.some(m=>m.t<=justTime&&Math.hypot(m.x-h.x,m.y-h.y)<=m.r+.1)){
      h.just=bonusTime;h.rollCd=roll.rest/2;h.hp=Math.min(h.max,h.hp+4);
      for(const o of s.foes)if(!o.dead&&Math.hypot(o.x-h.x,o.y-h.y)<3.2)o.slow=Math.max(o.slow,1.6);
      s.fx.push({k:"heroJust",x:h.x,y:h.y,t:0});s.events.push(["hero","just"]);
    }else s.events.push(["hero","roll"]);
    return true;
  }
  function slide(s,dx,dy){
    const h=s.hero,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.2));
    for(let k=0;k<n;k++){const x=h.x+dx/n,y=h.y+dy/n;if(open(s,x,h.y))h.x=x;if(open(s,h.x,y))h.y=y}
  }
  function strike(s){
    const h=s.hero,w=weapons[h.w],near=[];
    for(const o of s.foes)if(!o.dead){const d=Math.hypot(o.x-h.x,o.y-h.y);if(d<w.reach+S.troops[o.type].size*.3)near.push([d,o])}
    if(!near.length){h.cd=.08;return}
    near.sort((a,b)=>a[0]-b[0]);const aim=near[0][1],a=Math.atan2(aim.y-h.y,aim.x-h.x),u=Math.cos(a),v=Math.sin(a),damage=w.power*might(s)*(h.just>0?1.4:1),before=s.tally.killed;
    h.cd=w.rest;h.fx=u;h.fy=v;h.swing=.18;
    if(h.w==="sword"){for(const [d,o] of near)if(d<.5||(u*(o.x-h.x)+v*(o.y-h.y))/d>.25)S.wound(s,o,damage,w.pierce)}
    else if(h.w==="bow"){let left=4;for(const [d,o] of near){const dx=o.x-h.x,dy=o.y-h.y;if(left&&u*dx+v*dy>0&&Math.abs(u*dy-v*dx)<.45+S.troops[o.type].size*.15){left--;S.wound(s,o,damage,w.pierce)}}}
    else if(h.w==="hammer"){const x=h.x+u*Math.min(1.1,near[0][0]),y=h.y+v*Math.min(1.1,near[0][0]);for(const o of s.foes)if(!o.dead&&Math.hypot(o.x-x,o.y-y)<1.55){S.wound(s,o,damage,w.pierce);o.slow=Math.max(o.slow,1.1);if(o.type!=="chief")o.ice=Math.max(o.ice,.35)}s.fx.push({k:"heroQuake",x,y,r:1.55,t:0,gold:h.just>0})}
    else for(const [,o] of near)S.wound(s,o,damage,w.pierce);
    const fell=s.tally.killed-before;h.kills+=fell;if(h.w==="sickle")h.hp=Math.min(h.max,h.hp+fell*1.5);
    if(h.w!=="hammer")s.fx.push({k:h.w==="sword"?"heroCut":h.w==="bow"?"heroShaft":"heroReap",x:h.x,y:h.y,a,r:w.reach,t:0,gold:h.just>0,flip:h.odd=!h.odd});
    s.events.push(["hero","hit"]);
  }
  // Enemies beside the foreman raise their arm: the marked ground is struck when the mark runs out.
  function threaten(s,dt){
    const h=s.hero,here=new Map(s.foes.filter(o=>!o.dead).map(o=>[o.id,o]));
    h.marks=h.marks.filter(m=>here.has(m.id));let near=0,cast=0;for(const m of h.marks)m.far?cast++:near++;
    for(const o of here.values()){
      if(o.ice>0||near>=4&&!far.has(o.type)&&o.type!=="chief"||cast>=3&&far.has(o.type))continue;
      const [wind,r,hurt,from]=blows[o.type],d=Math.hypot(o.x-h.x,o.y-h.y);if(d>from||(o.arm||0)>s.t)continue;
      const cast_=far.has(o.type);o.arm=s.t+wind+1.1+(o.id%7)*.15;
      const own=o.type==="chief",k=own?0:cast_?1:Math.min(1,.8/Math.max(.01,d));
      h.marks.push({id:o.id,x:o.x+(h.x-o.x)*k,y:o.y+(h.y-o.y)*k,r,t:wind,T:wind,hurt,far:cast_,own});cast_?cast++:near++;
    }
    for(const m of h.marks){
      if(m.own){const o=here.get(m.id);m.x=o.x;m.y=o.y}
      m.t-=dt;if(m.t>0)continue;s.fx.push({k:"heroBlow",x:m.x,y:m.y,r:m.r,t:0});
      if(h.safe>0||h.hurt>0||Math.hypot(m.x-h.x,m.y-h.y)>m.r+.12)continue;
      h.hp-=m.hurt*S.hardness[s.hard].grow**((s.night-1)*.35);h.hurt=blowRest;s.events.push(["hero","hurt"]);
      if(h.hp<=0){h.hp=0;h.down=true;s.fx.push({k:"wreck",x:h.x,y:h.y,t:0});leave(s,"down");return}
    }
    h.marks=h.marks.filter(m=>m.t>0);
  }
  // steer: {x,y} up to length 1. Called once after every step of the yard.
  function step(s,steer={x:0,y:0},dt=S.STEP){
    const h=s.hero;if(!h)return;h.px=h.x;h.py=h.y;
    const top=vigour(s);if(top!==h.max){h.hp+=Math.max(0,top-h.max);h.max=top}
    if(h.phase!==s.phase){h.phase=s.phase;if(s.phase==="night"){h.down=false;h.wait=0;if(!h.out)h.hp=h.max;if(h.ready)enter(s)}}
    if(h.wait>0)h.wait-=dt;if(s.over){h.out=false;return}if(!h.out)return;
    if(s.phase==="day"&&!s.foes.length&&!s.spawns.length){leave(s,"dawn");return}
    for(const k of ["rollCd","safe","hurt","just","swing"])if(h[k]>0)h[k]-=dt;
    if(h.roll>0){h.roll-=dt;slide(s,h.rx*roll.speed*dt,h.ry*roll.speed*dt)}
    else{const n=Math.hypot(steer.x,steer.y);if(n>.05){const k=pace/Math.max(1,n);slide(s,steer.x*k*dt,steer.y*k*dt);h.fx=steer.x/n;h.fy=steer.y/n;h.step+=dt*pace*Math.min(1,n)}else h.step=0}
    h.cd-=dt;if(h.cd<=0&&h.roll<=0)strike(s);
    threaten(s,dt);
  }

  // ---- Pictures ----------------------------------------------------------
  const Z=64,H=Z/2,tau=Math.PI*2;
  // Until the gate has opened the real portrait: a small foreman in a red coat and a fur hat.
  const cloth={k:"#100f1e",h:"#6b4a33",H:"#94694a",r:"#ff4d3d",f:"#f2c49a",F:"#c98d68",c:"#b6332b",C:"#7f2328",g:"#ffd182",b:"#2a2433",w:"#fff9e6"};
  const rows=["....kkkkkk....","...kHHHHHHk...","..kHHHrrHHHk..","..khhhrrhhhk..",".khhhhhhhhhhk.",".khkffffffkhk.",".khffkffkffhk.","..kfffffffFk..","..kkfFFFFfkk..",".kcckffffkcCk.","kcccckggkcccCk","kccccccgccccCk","kfkcccgccccCkk","kFkccccgcccCkf",".kkgggwwggggk.","..kccccccccCk.","..kcccckcccCk.","..kbbbk.kbbbk.","..kbbbk.kbbbk.","..kkkkk.kkkkk."];
  let doll;const paintDoll=()=>{if(doll)return doll;doll=document.createElement("canvas");doll.width=14;doll.height=rows.length;const g=doll.getContext("2d");rows.forEach((r,y)=>[...r].forEach((c,x)=>{if(cloth[c]){g.fillStyle=cloth[c];g.fillRect(x,y,1,1)}}));return doll};
  const stand=(h,soft)=>[(h.px+(h.x-h.px)*soft)*Z+H,(h.py+(h.y-h.py)*soft)*Z+H];
  // Under everybody's feet: the ground about to be struck, and the foreman's own ring.
  function ground(g,s,time){
    const h=s.hero;if(!h?.out)return;
    for(const m of h.marks){
      const x=m.x*Z+H,y=m.y*Z+H,r=m.r*Z,k=1-Math.max(0,m.t)/m.T,late=m.t<=justTime;
      g.globalAlpha=.24;g.fillStyle="#ff2c3c";g.beginPath();g.arc(x,y,r,0,tau);g.fill();g.globalAlpha=.42;g.beginPath();g.arc(x,y,r*k,0,tau);g.fill();
      g.globalAlpha=1;g.strokeStyle="#100f1e";g.lineWidth=7;g.beginPath();g.arc(x,y,r,0,tau);g.stroke();g.strokeStyle=late?"#fff4a8":"#ff6657";g.lineWidth=late?5:3;g.stroke();
    }
  }
  function body(g,s,time,soft,glow){
    const h=s.hero,[x,y]=stand(h,soft),foot=y+22,spare=h.just>0;
    g.fillStyle="#06050e80";g.beginPath();g.ellipse(x,foot,21,8,0,0,tau);g.fill();
    g.strokeStyle="#100f1e";g.lineWidth=6;g.beginPath();g.ellipse(x,foot,26,11,0,0,tau);g.stroke();g.strokeStyle=spare?"#ffd24a":"#7ff5ff";g.lineWidth=3;g.stroke();
    if(h.hurt>0&&Math.floor(time*20)%2)g.globalAlpha=.55;
    const face=Math.abs(h.fx)>Math.abs(h.fy)*1.1?h.fx<0?"left":"right":h.fy<0?"back":"front";
    if(typeof enemyArt!=="undefined"&&enemyArt.player?.image&&typeof drawHeroBody==="function"){
      const main=ctx;g.save();g.translate(x,y-8);g.scale(1.6,1.6);ctx=g;
      try{drawHeroBody({x:0,y:0,face,walkPhase:h.step*3.2%tau,flash:h.hurt>.4?.1:0})}finally{ctx=main;g.restore()}
    }else{
      const c=paintDoll(),bob=h.step?Math.abs(Math.sin(h.step*4))*4:0,k=3.4;g.save();g.translate(x,foot-bob);g.rotate(h.step?Math.sin(h.step*4)*.06:0);if(h.fx<-.1)g.scale(-1,1);g.imageSmoothingEnabled=false;g.drawImage(c,-7*k,-rows.length*k,14*k,rows.length*k);g.restore();
    }
    g.globalAlpha=1;
    const w=62,t=Math.round(foot-88);g.fillStyle="#100f1e";g.fillRect(x-w/2-2,t-2,w+4,15);g.fillStyle=h.hp<h.max*.35?"#ff4d3d":"#6fe07a";g.fillRect(x-w/2,t,Math.ceil(w*h.hp/h.max),7);
    g.fillStyle=h.rollCd>0?"#6d6880":"#7ff5ff";g.fillRect(x-w/2,t+8,Math.ceil(w*(1-Math.max(0,h.rollCd)/roll.rest)),3);
    glow(x,y-10,150,spare?"#ffd060":"#a8e8ff",.9);
  }
  // Returns true when the effect was one of the foreman's.
  function effect(g,e,o,glow){
    if(!e.k.startsWith("hero"))return false;
    const x=e.x*Z+H,y=e.y*Z+H,main=e.gold?"#ffd24a":"#bff4ff",hot=e.gold?"#fffbd0":"#ffffff",add=fn=>{g.save();g.globalCompositeOperation="lighter";fn();g.restore()},a=Math.max(0,1-e.t/.26);
    if(e.k==="heroCut"||e.k==="heroReap"){
      if(!a)return true;const all=e.k==="heroReap",r=e.r*Z*.86,span=all?tau*.94:2.5,turn=(1-a)*(all?3:.9)*(e.flip?-1:1);
      add(()=>{g.lineCap="round";for(const [q,w,c,l] of [[1,26,main,.35],[.95,13,main,.75],[.92,5,hot,1]]){g.globalAlpha=a*l;g.strokeStyle=c;g.lineWidth=w*a+1;g.beginPath();g.arc(x,y,r*q,e.a-span/2+turn,e.a+span/2+turn);g.stroke()}});glow(x+Math.cos(e.a)*r*.6,y+Math.sin(e.a)*r*.6,110,main,a);
    }else if(e.k==="heroShaft"){
      if(!a)return true;const u=Math.cos(e.a),v=Math.sin(e.a),l=e.r*Z,k=Math.min(1,e.t/.09),b=y-10;
      add(()=>{for(const [w,c,q] of [[14,main,.3],[6,main,.8],[2.5,hot,1]]){g.globalAlpha=a*q;g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x+u*l*Math.max(0,k-.6),b+v*l*Math.max(0,k-.6));g.lineTo(x+u*l*k,b+v*l*k);g.stroke()}});glow(x+u*l*k,b+v*l*k,80,main,a);
    }else if(e.k==="heroQuake"||e.k==="heroBlow"){
      const mine=e.k==="heroQuake",q=Math.max(0,1-e.t/.4),r=e.r*Z*(.45+.6*Math.min(1,e.t/.22)),c=mine?main:"#ff5a48";if(!q)return true;
      add(()=>{g.globalAlpha=q*.3;g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill();g.globalAlpha=q;g.strokeStyle=c;g.lineWidth=(mine?14:7)*q+1;g.beginPath();g.arc(x,y,r,0,tau);g.stroke();if(mine){g.strokeStyle=hot;g.lineWidth=4*q;for(let n=0;n<8;n++){const b=n*tau/8+.3;g.beginPath();g.moveTo(x+Math.cos(b)*r*.3,y+Math.sin(b)*r*.3);g.lineTo(x+Math.cos(b)*r,y+Math.sin(b)*r);g.stroke()}}});if(mine)glow(x,y,150,c,q);
    }else if(e.k==="heroRoll"){
      if(!a)return true;add(()=>{for(let n=-2;n<3;n++){const u=x-e.Y*n*9,v=y+e.X*n*9;g.globalAlpha=a*.8;g.strokeStyle=n%2?"#5cfaff":"#fffbe1";g.lineWidth=4;g.beginPath();g.moveTo(u,v);g.lineTo(u+e.X*150*(1-a*.4),v+e.Y*150*(1-a*.4));g.stroke()}});
    }else if(e.k==="heroJust"){
      const q=Math.max(0,1-e.t/.5);add(()=>{for(const k of [1,.7]){g.globalAlpha=q;g.strokeStyle=k===1?"#ffd24a":"#fffbd0";g.lineWidth=10*q*k+1;g.beginPath();g.arc(x,y,(1-q)*205*k+24,0,tau);g.stroke()}});glow(x,y,240,"#ffd24a",q);
    }
    return true;
  }
  return {weapons,create,clean,enter,leave,can,dodge,step,ground,body,effect,roll,might};
})();
