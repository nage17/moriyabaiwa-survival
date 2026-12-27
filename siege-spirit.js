"use strict";
// 工区対抗戦: for a short time the foreman becomes one of two warlords of the main game, blows and skills included.
// The rules lean on siegeHero (it lends its tools below); the pictures are the ones the main game draws in its own duels.
const siegeSpirit=(()=>{
  const S=siege,F=siegeHero,{hit:blow,show,slide,living,reachOf,crowd,facing}=F.tools;
  const span=12,more=3,tire=100,shield=.65,force=.62,hit=(s,o,power)=>blow(s,o,power*force);
  // rest: seconds between blows, reach in plots, pace: how much faster the feet are.
  const forms={
    legend:{study:"spirit1",name:"伝説の戦士",rest:.52,reach:2.5,pace:1.2,ink:"#ffcf5c",arts:["flash","crescent","finale"],blow:"大剣のなぎ払い。3回に1回、斬撃が飛ぶ"},
    polar:{study:"spirit2",name:"スターリン",rest:.32,reach:3.3,pace:1.45,ink:"#ff4a5c",arts:["triple","bloom","star"],blow:"目にも留まらぬ居合。4回に1回、円く斬る"}
  };
  const arts={
    flash:{name:"瞬歩・一閃",wait:6,note:"一瞬で駆け抜け、通り道をすべて斬る"},
    crescent:{name:"絶空・三連斬波",wait:11,note:"三日月の斬撃を3つずつ、3回飛ばす"},
    finale:{name:"奥義・無明神楽",wait:19,note:"まわりを4回斬り、最後に十字の大斬撃"},
    triple:{name:"極夜・三連抜刀",wait:7.5,note:"敵の群れへ3回続けて斬りこむ"},
    bloom:{name:"冬宮・八重桜",wait:12,note:"内側と外側に、桜の刃が交互に4回咲く"},
    star:{name:"秘奥義・星砕き",wait:19,note:"少し間を置き、あたり一面を8本の線で断つ"}
  };
  const has=(s,id)=>Object.hasOwn(forms,id)&&S.has(s,forms[id].study),lasts=s=>span+more*S.rank(s,"spirit3");
  const known=s=>Object.keys(forms).filter(id=>has(s,id));

  function possess(s,id){
    const h=s.hero;if(!h?.out||s.over||h.form||h.tired>0||h.roll>0||!has(s,id))return false;
    Object.assign(h,{form:id,left:lasts(s),full:lasts(s),hp:Math.min(h.max,h.hp+h.max*.5),safe:Math.max(h.safe,1),marks:[],cd:.35,beat:0});for(const k of forms[id].arts)h.rest[k]=0;
    show(s,{k:"soulRise",x:h.x,y:h.y,r:3,gold:id==="legend",life:.9});
    for(const o of living(s))if(reachOf(o,h.x,h.y)<3){o.slow=Math.max(o.slow,2);hit(s,o,30)}
    s.events.push(["hero","possess",id]);return true;
  }
  // The body gives out, the time is up, or the foreman goes home: all three end it, and it needs a long rest.
  function release(s,quiet=false){
    const h=s.hero;if(!h.form)return;const gold=h.form==="legend";
    h.form="";h.left=0;h.tired=tire;h.dash=null;h.acts=h.acts.filter(q=>!arts[q.k]&&q.k!=="wave");
    if(quiet)return;h.safe=Math.max(h.safe,1);show(s,{k:"soulFall",x:h.x,y:h.y,r:1.6,gold,life:.6});s.events.push(["hero","release"]);
  }
  function tick(s,dt){
    const h=s.hero;if(h.tired>0)h.tired-=dt;
    if(h.form&&(h.left-=dt)<=0)release(s);
    if(h.dash){for(const o of living(s))if(!h.dash.seen.includes(o.id)&&reachOf(o,h.x,h.y)<h.dash.r){h.dash.seen.push(o.id);hit(s,o,h.dash.power)}if(h.roll<=0)h.dash=null}
  }
  // A cut along a line: a the direction, l its length, w half its width.
  function line(s,x,y,a,l,w,power){
    const u=Math.cos(a),v=Math.sin(a);
    for(const o of living(s)){const dx=o.x-x,dy=o.y-y,m=u*dx+v*dy;if(m>-.4&&m<l+.3&&Math.abs(u*dy-v*dx)<w+F.sizeOf(o)*.15)hit(s,o,power)}
  }
  const round=(s,x,y,from,to,power)=>{for(const o of living(s)){const d=reachOf(o,x,y);if(d>=from&&d<to+.2)hit(s,o,power)}};

  function strike(s){
    const h=s.hero,f=forms[h.form],near=living(s).map(o=>[reachOf(o,h.x,h.y)-F.sizeOf(o)*.3,o]).filter(v=>v[0]<f.reach).sort((a,b)=>a[0]-b[0]);
    if(!near.length){h.cd=.08;return}
    const o=near[0][1],a=Math.atan2(o.y-h.y,o.x-h.x);h.cd=f.rest;h.fx=Math.cos(a);h.fy=Math.sin(a);h.swing=.24;h.beat=(h.beat||0)+1;const at={x:h.x,y:h.y,a,flip:h.odd=!h.odd};
    if(h.form==="legend"){
      for(const [d,o] of near)if(d<.6||(h.fx*(o.x-h.x)+h.fy*(o.y-h.y))/Math.max(.1,d)>-.1)hit(s,o,46);
      show(s,{k:"soulCut",...at,r:f.reach,gold:true,life:.3});
      if(h.beat%3===0)wave(s,a,40);
    }else if(h.beat%4===0){round(s,h.x,h.y,0,2.4,40);show(s,{k:"soulRing",...at,r:2.4,life:.32})}
    else{line(s,h.x,h.y,a,f.reach,.55,30);show(s,{k:"soulSlash",...at,r:f.reach,life:.24})}
    s.events.push(["hero","hit"]);
  }
  function wave(s,a,power){const h=s.hero;h.acts.push({k:"wave",x:h.x,y:h.y,a,power,t:0,seen:[]});show(s,{k:"soulWave",x:h.x,y:h.y,a,life:.62})}

  function cast(s,n,steer={x:0,y:0}){
    const h=s.hero,id=forms[h.form].arts[n];if(!id||h.rest[id]>0||h.roll>0)return false;
    h.rest[id]=arts[id].wait*(1-.12*S.rank(s,"hero3"));
    if(id==="flash"){
      const m=Math.hypot(steer.x,steer.y),a=m>.2?Math.atan2(steer.y,steer.x):facing(s);h.rx=h.fx=Math.cos(a);h.ry=h.fy=Math.sin(a);
      h.roll=.24;h.safe=Math.max(h.safe,.5);h.dash={v:27,r:1.25,power:88,seen:[]};show(s,{k:"soulFlash",x:h.x,y:h.y,a,r:6.4,gold:true,life:.45});
    }else if(id==="triple"){h.safe=Math.max(h.safe,.9);h.acts.push({k:id,t:0,n:0})}
    else if(id==="finale"){h.safe=Math.max(h.safe,1.9);h.acts.push({k:id,t:0,n:0})}
    else if(id==="star"){
      // Every line runs through one of the enemies, or anywhere when there are too few of them.
      const list=living(s).filter(o=>reachOf(o,h.x,h.y)<7).sort((a,b)=>b.hp-a.hp),cuts=Array.from({length:8},(_,k)=>{const o=list[k%Math.max(1,list.length)],a=(k*.39+s.rnd%7*.1)%Math.PI,x=o?o.x:h.x+Math.cos(k*2.4)*2.5,y=o?o.y:h.y+Math.sin(k*2.4)*2.5;return {a,x:x-Math.cos(a)*6.5,y:y-Math.sin(a)*6.5}});
      for(const c of cuts)show(s,{k:"soulStar",...c,r:7,life:1.05});h.safe=Math.max(h.safe,.8);h.acts.push({k:id,t:0,cuts});
    }else h.acts.push({k:id,x:h.x,y:h.y,t:0,n:0});
    s.events.push(["hero","skill",id]);return true;
  }
  const goes={
    wave(s,q,dt){
      const u=Math.cos(q.a),v=Math.sin(q.a);q.x+=u*13*dt;q.y+=v*13*dt;
      for(const o of living(s))if(!q.seen.includes(o.id)&&Math.abs(u*(o.x-q.x)+v*(o.y-q.y))<.6&&Math.abs(u*(o.y-q.y)-v*(o.x-q.x))<1.25){q.seen.push(o.id);hit(s,o,q.power)}
      return q.t>.6;
    },
    crescent(s,q){
      if(q.t<q.n*.3)return false;const a=facing(s);s.hero.fx=Math.cos(a);s.hero.fy=Math.sin(a);s.hero.swing=.24;for(const d of [-.42,0,.42])wave(s,a+d,44);
      s.events.push(["hero","zan"]);return ++q.n>2;
    },
    finale(s,q){
      const h=s.hero;if(q.t<(q.n<4?q.n*.27:1.5))return false;h.swing=.24;
      if(q.n<4){round(s,h.x,h.y,0,3.1,38);show(s,{k:"soulRing",x:h.x,y:h.y,a:q.n*1.7,r:3.1,gold:true,flip:!!(q.n%2),life:.34});s.events.push(["hero","zan"]);q.n++;return false}
      const a=facing(s);for(const b of [a,a+Math.PI/2,a+Math.PI,a-Math.PI/2])line(s,h.x,h.y,b,9,1,b===a?150:110);
      show(s,{k:"soulCross",x:h.x,y:h.y,a,r:9,gold:true,life:.7});s.events.push(["boom"]);return true;
    },
    triple(s,q){
      if(q.t<q.n*.2)return false;const h=s.hero,o=crowd(s,6.5,1.4),a=o?Math.atan2(o.y-h.y,o.x-h.x):Math.atan2(h.fy,h.fx),l=o?Math.min(6.5,reachOf(o,h.x,h.y)+1.4):3.5,x=h.x,y=h.y;
      line(s,x,y,a,l,.95,64);slide(s,Math.cos(a)*l,Math.sin(a)*l);h.px=h.x;h.py=h.y;h.fx=Math.cos(a);h.fy=Math.sin(a);h.swing=.2;h.marks=[];
      show(s,{k:"soulFlash",x,y,a,r:l,life:.4});s.events.push(["hero","zan"]);return ++q.n>2;
    },
    bloom(s,q){
      if(q.t<.25+q.n*.42)return false;const out=q.n%2;out?round(s,q.x,q.y,2.4,4.6,54):round(s,q.x,q.y,0,2.5,54);
      show(s,{k:"soulBloom",x:q.x,y:q.y,a:q.n*.39,r:out?4.6:2.5,flip:!!out,life:.5});s.events.push(["hero","zan"]);return ++q.n>3;
    },
    star(s,q){
      if(q.t<.6)return false;const seen=new Map();
      for(const c of q.cuts)for(const o of living(s)){const u=Math.cos(c.a),v=Math.sin(c.a),dx=o.x-c.x,dy=o.y-c.y,m=u*dx+v*dy,n=seen.get(o.id)||0;if(n<3&&m>-.4&&m<13&&Math.abs(u*dy-v*dx)<.8){seen.set(o.id,n+1);hit(s,o,72)}}
      s.events.push(["boom"]);return true;
    }
  };

  // ---- Pictures ----------------------------------------------------------
  const Z=64,H=Z/2,tau=Math.PI*2;
  // The main game paints with its own brush and its own clock; both are lent to it for one figure.
  function lend(g,time,face,fn){
    const brush=ctx,world=run;g.save();ctx=g;run={t:time,player:{x:Math.cos(face)*100,y:Math.sin(face)*100,speed:120},enemies:[],threats:[]};
    try{fn()}finally{ctx=brush;run=world;g.restore();g.globalAlpha=1;g.globalCompositeOperation="source-over"}
  }
  // x, foot: the middle of the feet. a: where it looks. swing: 1 to 0 over a blow. keep: an object of its own for every figure on the field.
  // False while the pictures of the main game are not there.
  function figure(g,kind,{x,foot,a=0,time=0,step=0,swing=0,size=1,ghost=1,up=true,keep={}}){
    if(typeof enemyArt==="undefined"||!enemyArt[kind]?.image)return false;
    lend(g,time,a,()=>{
      g.translate(Math.round(x),Math.round(foot));g.scale(size,size);g.imageSmoothingEnabled=false;
      if(kind==="polar")polarKnight({x:0,y:-52,walking:step>0&&!swing,stride:step*3.4},a,swing>0?swing>.7?3:swing>.35?4:5:step?(Math.cos(a)>.55?1:0):Math.cos(a)>.55?1:0,ghost,up);
      else{
        g.globalAlpha=ghost;const e=keep.legend??={x:0,y:0,direction:""};e.x=0;e.y=0;e.enraged=up;g.translate(0,-54+(step?-2*Math.abs(Math.sin(step*4)):0));
        if(swing>0)g.rotate((Math.cos(a)<0?-1:1)*Math.sin(swing*Math.PI)*.16);
        legendFigure(e);
      }
    });
    return true;
  }
  function body(g,h,x,foot,a,time){
    const polar=h.form==="polar";
    if(!figure(g,h.form,{x,foot,a,time,step:h.step,swing:h.swing>0?h.swing/.24:0,size:polar?.92:.95,keep:h.keep??={}}))return false;
    // The big sword of the knight sweeps with every blow.
    if(!polar&&h.swing>0){const k=h.swing/.24;lend(g,time,a,()=>{g.translate(x,foot-50);g.rotate(a+(k-.5)*3*(h.odd?1:-1));g.scale(2.3,2.3);g.translate(10,0);legendBlade(true)})}
    return true;
  }
  // The time that is left, over the foreman's head.
  function clock(g,h,x,y,w){g.fillStyle="#100f1e";g.fillRect(x-w/2-2,y-2,w+4,8);g.fillStyle=forms[h.form].ink;g.fillRect(x-w/2,y,Math.ceil(w*Math.max(0,Math.min(1,h.left/(h.full||1)))),4)}

  const kinds=["soulRise","soulFall","soulCut","soulWave","soulSlash","soulRing","soulFlash","soulCross","soulBloom","soulStar"];
  function effect(g,e,o,glow){
    if(!e.k.startsWith("soul"))return false;
    const x=e.x*Z+H,y=e.y*Z+H-8,k=Math.min(1,e.t/(e.life||.5)),q=1-k,r=(e.r||1)*Z,a=e.a||0,ink=e.gold?"#ffcf5c":"#ff3a55",hot="#fff6d9",u=Math.cos(a),v=Math.sin(a);
    const add=fn=>{g.save();g.globalCompositeOperation="lighter";fn();g.restore()};
    if(e.k==="soulRise"||e.k==="soulFall"){
      const up=e.k==="soulRise";add(()=>{for(const [w,c,m] of [[96,ink,.35],[52,ink,.6],[20,hot,1]]){g.globalAlpha=q*m;g.fillStyle=c;const n=w*(up?Math.min(1,k*5):1)*(.3+.7*q);g.fillRect(x-n/2,y-(up?420:200),n,(up?420:200)+26)}});
      lend(g,e.t,0,()=>{g.globalAlpha=Math.min(1,q*1.6);redSeal(x,y+14,Math.round(r*Math.min(1,k*2.5)*.8)+6);pixelRing(x,y+14,Math.round(r*Math.min(1,k*2)),ink,6)});glow(x,y,r*2.4,ink,q);
    }else if(e.k==="soulCut"||e.k==="soulRing"){
      const all=e.k==="soulRing",wide=all?5.9:2.9,turn=(k-.5)*(all?2.4:.9)*(e.flip?-1:1);
      lend(g,e.t,0,()=>{g.globalAlpha=Math.min(1,q*1.8);if(e.flip){g.translate(x,y);g.rotate(a);g.scale(1,-1);redCrescent(0,0,r*.95,wide/2+turn*-1,wide,1,e.gold)}else redCrescent(x,y,r*.95,a+wide/2+turn,wide,1,e.gold)});glow(x+u*r*.5,y+v*r*.5,r*1.5,ink,q*.8);
    }else if(e.k==="soulWave"){
      const l=e.t*13*Z;lend(g,e.t,0,()=>{g.globalAlpha=Math.min(1,q*4);g.translate(x+u*l,y+v*l);g.rotate(a);g.scale(1.35,1.35);drawSolarCrescent({x:0,y:0,aim:0},true,e.t)});glow(x+u*l,y+v*l,170,"#ff843b",.9);
    }else if(e.k==="soulSlash"){
      lend(g,e.t,0,()=>polarBeam({x,y,aim:a,length:r},k*.24,true));add(()=>{g.globalAlpha=q;g.strokeStyle=hot;g.lineWidth=7*q+1;g.beginPath();g.moveTo(x+u*20,y+v*20);g.lineTo(x+u*r*Math.min(1,k*3+.3),y+v*r*Math.min(1,k*3+.3));g.stroke()});glow(x+u*r*.7,y+v*r*.7,110,ink,q);
    }else if(e.k==="soulFlash"){
      // Shadows of the runner stay behind on the way.
      for(let n=0;n<4;n++){const m=(n+.5)/4;figure(g,e.gold?"legend":"polar",{x:x+u*r*m,foot:y+v*r*m+30,a,time:e.t,size:.9,ghost:q*(.2+.14*n),swing:.5})}
      lend(g,e.t,0,()=>polarBeam({x,y,aim:a,length:r},k*.25,true));add(()=>{for(const [w,c,m] of [[46,ink,.35],[18,ink,.8],[6,hot,1]]){g.globalAlpha=q*m;g.strokeStyle=c;g.lineWidth=w*q+1;g.beginPath();g.moveTo(x,y);g.lineTo(x+u*r,y+v*r);g.stroke()}});glow(x+u*r,y+v*r,220,ink,q);
    }else if(e.k==="soulCross"){
      add(()=>{for(const b of [0,Math.PI/2])for(const [w,c,m] of [[120,"#ff4a20",.3],[58,ink,.6],[16,hot,1]]){g.globalAlpha=q*m;g.strokeStyle=c;g.lineWidth=w*q+1;const i=Math.cos(a+b)*r*Math.min(1,k*6),j=Math.sin(a+b)*r*Math.min(1,k*6);g.beginPath();g.moveTo(x-i,y-j);g.lineTo(x+i,y+j);g.stroke()}});
      lend(g,e.t,0,()=>{g.globalAlpha=q;for(const b of [0,1,2,3]){const c=a+b*Math.PI/2;polarRupture(x+Math.cos(c)*r*.45,y+Math.sin(c)*r*.45,k*.36,true)}pixelRing(x,y,Math.round(60+k*260),"#ffdf46",6)});glow(x,y,r*1.4,"#ff9a40",q);
    }else if(e.k==="soulBloom"){
      // flip: the outer ring of the blossom.
      const from=e.flip?2.4*Z:0;lend(g,e.t,0,()=>{g.globalAlpha=q*.32;g.fillStyle="#ff2a48";g.beginPath();g.arc(x,y,r,0,tau);if(from)g.arc(x,y,from,0,tau,true);g.fill();g.globalAlpha=Math.min(1,q*2);
        for(let n=0;n<8;n++){const b=a+n*tau/8,d=from+(r-from)*Math.min(1,k*1.6);blossomBlade({x:x+Math.cos(b)*(d-70),y:y+Math.sin(b)*(d-70),aim:b,t:0})}
        pixelRing(x,y,Math.round(r),"#ff747a",3);for(let n=0;n<26;n++){const b=n*2.4+k*2,d=from+(r-from)*((n*.37+k)%1);plot(x+Math.cos(b)*d,y+Math.sin(b)*d-k*20,8,5,n%2?"#ffb8cc":"#ffeb85")}});glow(x,y,r*1.8,"#ff5a78",q);
    }else if(e.k==="soulStar"){
      const l=13*Z,wait=.6,late=e.t>=wait;lend(g,e.t,0,()=>polarBeam({x,y,aim:a,length:l},late?(e.t-wait)*.55:0,late));
      if(late){const w=1-(e.t-wait)/.45;if(w>0)add(()=>{for(const [n,c,m] of [[34,"#ff244a",.5],[7,hot,1]]){g.globalAlpha=w*m;g.strokeStyle=c;g.lineWidth=n*w+1;g.beginPath();g.moveTo(x,y);g.lineTo(x+u*l,y+v*l);g.stroke()}});glow(x+u*l/2,y+v*l/2,260,"#ff3a55",Math.max(0,w))}
    }
    return true;
  }
  // Small pictures for the buttons and the laboratory, painted once.
  const made=new Map();
  function icon(id){
    if(made.has(id))return made.get(id);
    const c=document.createElement("canvas"),g=c.getContext("2d");c.width=c.height=96;let whole=true;g.imageSmoothingEnabled=false;
    if(forms[id]){
      g.save();g.scale(1.5,1.5);whole=figure(g,id,{x:32,foot:id==="polar"?112:102,a:id==="polar"?0:Math.PI/2,time:.2,size:id==="polar"?.95:1});g.restore();
      if(!whole){g.fillStyle=forms[id].ink;g.font="bold 64px sans-serif";g.textAlign="center";g.fillText(id==="polar"?"斬":"戦",48,72)}
    }else lend(g,.1,0,()=>{
      if(id==="flash"||id==="triple")for(const n of id==="flash"?[0]:[-26,0,26])polarBeam({x:8+Math.abs(n)*.3,y:80+n*.6,aim:-.78,length:id==="flash"?112:92},.02,true);
      if(id==="crescent")for(const n of [0,1,2]){g.save();g.translate(30+n*20,48);g.scale(.62,.62);drawSolarCrescent({x:0,y:0,aim:0},true,n/16);g.restore()}
      if(id==="finale"){redCrescent(48,48,40,3.4,2.6,1,true);redCrescent(48,48,40,6.5,2.6,1,true);polarBeam({x:12,y:84,aim:-.78,length:102},.02,true)}
      if(id==="bloom"){for(let n=0;n<8;n++){g.save();g.translate(48,48);g.scale(.42,.42);blossomBlade({x:Math.cos(n*tau/8)*-4,y:Math.sin(n*tau/8)*-4,aim:n*tau/8,t:0});g.restore()}}
      if(id==="star"){for(let n=0;n<4;n++)polarBeam({x:48-Math.cos(n*.785+.2)*46,y:48-Math.sin(n*.785+.2)*46,aim:n*.785+.2,length:92},.03,true);redSeal(48,48,30)}
    });
    if(whole)made.set(id,c);return c;
  }
  const api={forms,arts,kinds,shield,has,known,lasts,possess,release,tick,strike,cast,goes,figure,body,clock,effect,icon};
  F.join(api);return api;
})();
