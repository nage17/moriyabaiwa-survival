"use strict";
// Stage 17: The onigiri. Its rice lives on the boss itself, so no skill can sweep it away.
// Every pattern leaves a way through at the hero's base speed.
const onigiri=(()=>{
  const index=25,reach=480;
  const art={};
  for(const name of ["body","face","lh","rh","lf","rf","rice"]){
    const img=art[name]=new Image();img.src="oni-"+name+".png";
  }
  // Top-left corner of each limb on the 168-pixel body grid.
  const limbs={lh:[0,31],rh:[126,21],lf:[19,118],rf:[116,120]};
  const gates=[.7,.35,.12];
  const cries=["「まだ熱いぞ」","「残してくれても、いいんだ」","「いただきます」"];
  const tau=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a);

  // --- grains --------------------------------------------------------------
  function grain(g,x,y,a,speed,more){
    if(g.rice.length>520)return null;
    const r={x,y,a,speed,t:0,...more};
    g.rice.push(r);return r;
  }
  function ring(g,x,y,count,offset,speed){
    for(let i=0;i<count;i++)grain(g,x,y,offset+i*tau/count,speed);
  }
  const aim=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  function inside(x,y,limit){
    const d=Math.hypot(x,y),k=d>limit?limit/d:1;
    return {x:x*k,y:y*k};
  }

  // --- attacks: tick(e,g,p,a,dt) returns true once finished ------------------
  // beat(a,gap) counts how many times a pulse has come due.
  function beat(a,gap,delay=0){
    if(a.t<delay+(a.n||0)*gap)return -1;
    a.n=(a.n||0)+1;return a.n-1;
  }
  const attacks={
    ration:{name:"配給は平等に",tick(e,g,p,a){
      const count=[18,20,24,24][g.phase],n=beat(a,[.72,.64,.56,.56][g.phase],.35);
      if(n>=0){
        if(n>=[7,9,10,10][g.phase])return true;
        ring(g,e.x,e.y,count,(a.base??=Math.random()*tau)+n*Math.PI/count+n*n*.012,142+10*g.phase);
        sample("rush",.08,.2,.7);
      }
    }},
    seven:{name:"一粒に七人の神様",tick(e,g,p,a){
      const n=beat(a,[1.7,1.5,1.3,1.3][g.phase],.1);
      if(n>=0){
        if(n>=[3,4,5,5][g.phase])return true;
        const base=Math.random()*tau;
        for(let i=0;i<7;i++){
          const u=base+i*tau/7;
          grain(g,p.x+165*Math.cos(u),p.y+165*Math.sin(u),u+Math.PI,0,{wait:.85+i*.13,aim:true,then:330,gold:true});
        }
        sample("strike",.1,.2,.6);
      }
    }},
    plan:{name:"第一次五粒年計画",tick(e,g,p,a){
      a.dir??=Math.floor(Math.random()*4)*Math.PI/2;
      a.gap??=clamp(-p.x*Math.sin(a.dir)+p.y*Math.cos(a.dir),-260,260);
      const n=beat(a,[1.25,1.12,1,1][g.phase],.2);
      if(n<0)return;
      if(n>=5)return true;
      if(n)a.gap=clamp(a.gap+rnd(60,135)*(Math.random()<.5?-1:1),-300,300);
      const c=Math.cos(a.dir),s=Math.sin(a.dir),speed=205,wide=54;
      for(let v=-reach;v<=reach;v+=27){
        if(Math.abs(v-a.gap)<wide)continue;
        const u=-Math.sqrt(Math.max(0,reach*reach-v*v))-12;
        grain(g,u*c-v*s,u*s+v*c,a.dir,speed,{straight:true});
      }
      g.lanes.push({dir:a.dir,v:a.gap,wide,t:0,life:4.2});
      sample("chop",.1,.2,.7);
    }},
    steam:{name:"冷めないうちに",tick(e,g,p,a){
      const n=beat(a,[2.7,2.5,2.2,2.2][g.phase],.15);
      if(n>=0){
        if(n>=[2,3,3,3][g.phase])return true;
        const c=inside(p.x,p.y,170),door=Math.floor(Math.random()*3),turn=Math.random()*tau;
        g.presses.push({...c,turn,door,t:0,life:2.55});
        for(let side=0;side<3;side++)for(let k=0;k<20;k++){
          const f=(k+.5)/20;
          if(side===door&&Math.abs(f-.5)<.15)continue;
          const a0=turn+side*tau/3,a1=a0+tau/3;
          grain(g,0,0,0,0,{press:g.presses.at(-1),ux:Math.cos(a0)*(1-f)+Math.cos(a1)*f,uy:Math.sin(a0)*(1-f)+Math.sin(a1)*f});
        }
        sample("open",.12,.2,.8);
      }
    }},
    nori:{name:"海苔のカーテン",tick(e,g,p,a){
      const n=beat(a,[1.5,1.45,1.3,1.3][g.phase],.1);
      if(n>=0){
        if(n>=[3,4,5,5][g.phase])return true;
        a.dir=(a.dir??Math.random()*tau)+(n%2?Math.PI/2:Math.PI/4);
        const v=-p.x*Math.sin(a.dir)+p.y*Math.cos(a.dir)+rnd(-24,24);
        for(let k=-3;k<=3;k++)if(Math.abs(v+k*205)<reach-20)g.sheets.push({dir:a.dir,v:v+k*205,t:0});
      }
      const m=Math.floor(a.t/1.1);
      if(m!==a.m){a.m=m;for(let k=-1;k<=1;k++)grain(g,e.x,e.y,aim(e,p)+k*.36,150)}
    }},
    seconds:{name:"おかわり",tick(e,g,p,a){
      const n=beat(a,[2,1.8,1.55,1.55][g.phase],.2);
      if(n>=0){
        if(n>=[2,3,4,4][g.phase])return true;
        for(let i=0;i<22;i++)grain(g,e.x,e.y,i*tau/22+rnd(-.1,.1),rnd(120,330),{pause:.85,wait:1.4+i%4*.14,aim:true,off:i%4===0?0:rnd(-.5,.5),then:275});
        sample("rush",.1,.2,.9);
      }
    }},
    riot:{name:"米騒動",tick(e,g,p,a){
      const span=g.phase===3?9:7.5;
      if(a.t>span)return true;
      const n=beat(a,.19,.3);
      if(n<0)return;
      const spin=(a.way??=Math.random()<.5?-1:1)*(a.t<span/2?a.t:span-a.t)*.82;
      for(let k=0;k<5;k++)grain(g,e.x,e.y,spin+k*tau/5+(a.base??=Math.random()*tau),158);
      if(n%6===0)sample("rush",.07,.2,1.1);
    }},
    press:{name:"強めに握る",tick(e,g,p,a){
      const n=beat(a,.82,.1);
      if(n<0)return;
      if(n>=6)return a.t>.1+6*.82+.5;
      g.slams.push({x:p.x,y:p.y,t:0,hand:n%2?"lh":"rh"});
    }}
  };
  const books=[["ration","seven","plan"],["steam","nori","seconds","plan","ration","seven"],["riot","press","steam","nori","seconds","plan","seven"]];
  function choose(g){
    if(!g.deck.length){
      g.deck=[...books[g.phase]].sort(()=>Math.random()-.5);
      if(g.deck.at(-1)===g.last)g.deck.reverse();
      if(!g.opened){
        // Open each phase with something it has just learned.
        const lead=["ration","steam","riot"][g.phase];
        g.deck=g.deck.filter(k=>k!==lead);g.deck.push(lead);g.opened=true;
      }
    }
    return g.last=g.deck.pop();
  }

  function start(e){
    // Fixed strength: the furnace does not care how the hero got here.
    e.hp=e.maxHp=9e6;
    e.x=0;e.y=-120;
    e.on={phase:0,rest:.8,rice:[],lanes:[],presses:[],sheets:[],slams:[],deck:[],act:null,lull:2.8,rise:2.4,t:0,budget:0,opened:false,clap:0};
    const p=run.player;Object.assign(p,{x:0,y:100,hurt:Math.max(p.hurt,2)});
  }
  function shift(e,g,phase){
    g.phase=phase;g.act=null;g.rise=0;g.rice.length=g.lanes.length=g.presses.length=g.sheets.length=g.slams.length=0;
    g.deck=[];g.opened=false;g.lull=1.7;g.rest=1.7;
    e.enraged=phase>=2;
    // Healing is sealed here. Each broken phase drops one warm mouthful instead.
    const p=run.player;if(p.hp>0)p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.3);
    announce(cries[phase-1],2.4);
    run.cue={stage:"rage",start:run.t,name:["","湯気が上がった","具が見えた","最後のひと口"][phase],ink:e.type.ink,x:e.x,y:e.y};
    sample("shock",.2,.2,.8);
    for(let i=0;i<36;i++)run.particles.push({x:e.x,y:e.y,vx:Math.cos(i*2.4)*rnd(60,250),vy:Math.sin(i*2.4)*rnd(60,250),life:rnd(.4,.9),color:i%3?"#fffdf0":"#ffd98a"});
  }
  // Skills that hit harder than the furnace expects are damped, never ignored.
  function damage(e,amount){
    const g=e.on;
    if(!g||g.lull>0||g.feast>0)return 0;
    if(g.phase===3)amount*=1.35;
    const pace=e.maxHp/115;
    const free=Math.max(0,pace*1.5-g.budget),full=Math.min(amount,free),hit=full+(amount-full)*.12;
    g.budget+=hit;
    const gate=gates[g.phase];
    return gate?Math.min(hit,Math.max(0,e.hp-e.maxHp*gate)):hit;
  }
  function wound(p,power){
    if(hurt(power,undefined,p,true))p.toxicHit=false;
  }
  function tick(e,p,dt){
    const g=e.on;
    g.t+=dt;g.lull=Math.max(0,g.lull-dt);g.budget=Math.max(0,g.budget-e.maxHp/115*dt);
    g.clap=Math.max(0,g.clap-dt);
    if(g.rise>0){
      // It climbs out of the furnace and lands on its own weight.
      if(g.rise===2.4)theatre.hit("lid");
      g.rise=Math.max(0,g.rise-dt);
      if(!g.rise){g.clap=.5;run.kickAt=run.t;sample("shock",.2,.2,.7);for(let i=0;i<30;i++)run.particles.push({x:e.x,y:e.y+66,vx:Math.cos(i*2.4)*rnd(70,240),vy:Math.sin(i*2.4)*rnd(20,90),life:rnd(.35,.8),color:i%3?"#fffdf0":"#ffb85a"})}
      return;
    }
    const next=gates[g.phase];
    if(next&&e.hp<=e.maxHp*next+1){shift(e,g,g.phase+1);if(g.phase===3)g.feast=17}
    // The arena is a round paddy.
    const d=Math.hypot(p.x,p.y);
    if(d>reach-14){p.x*=(reach-14)/d;p.y*=(reach-14)/d}
    // It strolls around the middle and never chases.
    const hx=g.phase===3?0:Math.sin(g.t*.31)*120,hy=g.phase===3?0:-60+Math.cos(g.t*.23)*70;
    e.x+=clamp(hx-e.x,-46*dt,46*dt);e.y+=clamp(hy-e.y,-46*dt,46*dt);
    if(p.hp>0&&distance(e,p)<58)wound(p,14);
    if(g.lull<=0){
      if(g.feast>0)feast(e,g,p,dt);
      else if(g.phase===3)lastCrumbs(e,g,p,dt);
      else if(g.act){
        g.act.t+=dt;
        // The last third never leaves the field quiet.
        if(g.phase===2&&["nori","press","seven"].includes(g.act.id)&&(g.drizzle=(g.drizzle??1.5)-dt)<=0){
          g.drizzle=2.1;ring(g,e.x,e.y,14,Math.random()*tau,122);
        }
        if(attacks[g.act.id].tick(e,g,p,g.act,dt)){g.act=null;g.rest=[1.15,.95,.8][g.phase]}
      }else if((g.rest-=dt)<=0){
        const id=choose(g);g.act={id,t:0};g.clap=.5;announce(attacks[id].name,1.1);
      }
    }
    moveRice(e,g,p,dt);
    let kept=0;
    for(const s of g.slams){
      const before=s.t;s.t+=dt;
      if(before<.8&&s.t>=.8){
        if(Math.hypot(p.x-s.x,p.y-s.y)<82)wound(p,20);
        ring(g,s.x,s.y,12,Math.random()*tau,150);sample("punch",.2,.1,.6);run.kickAt=run.t;
      }
      if(s.t<1.15)g.slams[kept++]=s;
    }
    g.slams.length=kept;kept=0;
    for(const s of g.sheets){
      const before=s.t;s.t+=dt;
      if(before<.95&&s.t>=.95)sample("cut",.12,.1,.5);
      if(s.t>=.95&&s.t<1.35&&Math.abs(-p.x*Math.sin(s.dir)+p.y*Math.cos(s.dir)-s.v)<42)wound(p,17);
      if(s.t<1.55)g.sheets[kept++]=s;
    }
    g.sheets.length=kept;
    for(const list of ["lanes","presses"])g[list]=g[list].filter(s=>(s.t+=dt)<s.life);
  }
  // Seventeen seconds of the whole menu, while the lid is still on.
  function feast(e,g,p,dt){
    const a=g.meal??={t:0,n:0,s:0,q:0};
    a.t+=dt;g.feast-=dt;
    if(a.t>a.n*1.25){a.n++;ring(g,e.x,e.y,20,a.n*.41,128);sample("rush",.08,.2,.7)}
    if(a.t>3+a.s*3.4&&a.t<15){
      a.s++;const base=Math.random()*tau;
      for(let i=0;i<7;i++){const u=base+i*tau/7;grain(g,p.x+175*Math.cos(u),p.y+175*Math.sin(u),u+Math.PI,0,{wait:1+i*.14,aim:true,then:310,gold:true})}
    }
    if(a.t>6+a.q*3&&a.t<15.5){
      a.q++;const dir=Math.random()*tau;g.sheets.push({dir,v:-p.x*Math.sin(dir)+p.y*Math.cos(dir),t:0});
    }
    if(g.feast<=0){
      g.feast=0;g.rice.length=g.sheets.length=0;g.meal=null;
      announce("具がむき出しだ　いまのうちに",2.4);sample("open",.2,.2,.8);
    }
  }
  function lastCrumbs(e,g,p,dt){
    const a=g.crumbs??={t:0,n:0};a.t+=dt;
    if(a.t>.8+a.n*1.35){a.n++;ring(g,e.x,e.y,16,a.n*.37,125);if(a.n%2)for(let k=-1;k<=1;k++)grain(g,e.x,e.y,aim(e,p)+k*.3,190)}
  }
  function moveRice(e,g,p,dt){
    let kept=0;
    for(const r of g.rice){
      r.t+=dt;
      if(r.press){
        const s=r.press;
        if(s.t>=2.45){if(Math.random()<.3)grain(g,r.x,r.y,Math.atan2(r.uy,r.ux),150);continue}
        const k=300*(1-.86*Math.max(0,s.t-.55)/1.9);
        const x=s.x+r.ux*k,y=s.y+r.uy*k;
        r.a=Math.atan2(-r.uy,-r.ux);r.x=x;r.y=y;
      }else{
        if(r.wait!=null){
          if(r.pause&&r.t<r.pause){const k=1-r.t/r.pause;r.x+=Math.cos(r.a)*r.speed*2*k*dt;r.y+=Math.sin(r.a)*r.speed*2*k*dt}
          if(r.t<r.wait){if(r.aim&&r.t>r.wait-.4)r.a=aim(r,p)+(r.off||0)}
          else{r.wait=null;r.speed=r.then;r.live=true}
        }else{r.x+=Math.cos(r.a)*r.speed*dt;r.y+=Math.sin(r.a)*r.speed*dt}
        if(r.t>1&&Math.hypot(r.x,r.y)>reach+34)continue;
        if(r.t>9)continue;
      }
      // Grains that are still forming cannot hurt.
      r.soft=r.press?r.press.t<.55:r.wait!=null&&!r.pause;
      if(!r.soft&&p.hp>0){
        const dx=p.x-r.x,dy=p.y-r.y,c=Math.cos(r.a),s=Math.sin(r.a),along=clamp(dx*c+dy*s,-5,5);
        if((dx-along*c)**2+(dy-along*s)**2<100)wound(p,r.press?14:13);
      }
      g.rice[kept++]=r;
    }
    g.rice.length=kept;
  }

  // --- drawing ---------------------------------------------------------------
  // Turned copies are baked once so hundreds of grains stay crisp and cheap.
  let turned;
  function bake(){
    turned=[];
    for(const tint of [null,"#ffcf6e"])for(let i=0;i<32;i++){
      const c=document.createElement("canvas");c.width=c.height=32;
      const b=c.getContext("2d");b.imageSmoothingEnabled=false;
      b.translate(16,16);b.rotate(i*tau/32-Math.PI/2);b.drawImage(art.rice,-9,-14,18,28);
      if(tint){b.setTransform(1,0,0,1,0,0);b.globalCompositeOperation="source-atop";b.globalAlpha=.42;b.fillStyle=tint;b.fillRect(0,0,32,32)}
      turned.push(c);
    }
  }
  function stamp(r){
    const k=Math.round(((r.a%tau+tau)%tau)/tau*32)%32;
    ctx.globalAlpha=r.soft?.45+.3*Math.sin(r.t*18):1;
    ctx.drawImage(turned[k+(r.gold||r.wait!=null&&r.pause?32:0)],Math.round(r.x)-16,Math.round(r.y)-16);
  }
  function band(s,wide,paint){
    ctx.save();ctx.rotate(s.dir);ctx.translate(0,s.v);paint(Math.sqrt(Math.max(0,reach*reach-s.v*s.v)),wide);ctx.restore();
  }
  function drawFloorMarks(g){
    for(const s of g.lanes)band(s,s.wide,(half,wide)=>{
      ctx.globalAlpha=.2*Math.min(1,(s.life-s.t)*2);ctx.fillStyle="#ffd98a";ctx.fillRect(-half,-wide+8,2*half,2*wide-16);
      ctx.globalAlpha*=2.6;for(let x=-half+20;x<half;x+=56)for(let j=0;j<4;j++)ctx.fillRect(Math.round(x+j*4+s.t*90%56),-j*4-2,4,4),ctx.fillRect(Math.round(x+j*4+s.t*90%56),j*4-2,4,4);
    });
    for(const s of g.sheets)band(s,42,(half,wide)=>{
      const live=s.t>=.95,fade=live?clamp((1.55-s.t)/.2,0,1):1;
      if(live){
        ctx.globalAlpha=fade;ctx.fillStyle="#0c1712";ctx.fillRect(-half,-wide,2*half,2*wide);
        ctx.fillStyle="#1f3a2b";for(let x=-half;x<half;x+=22)for(let j=0;j<4;j++)ctx.fillRect(x+(j*13+x*7)%17,-wide+6+j*20,12,3);
        ctx.fillStyle="#8fe08c";ctx.fillRect(-half,-wide,2*half,3);ctx.fillRect(-half,wide-3,2*half,3);
      }else{
        const k=s.t/.95;
        ctx.globalAlpha=.34;ctx.fillStyle="#0c1712";ctx.fillRect(-half,-wide*k,2*half,2*wide*k);
        ctx.globalAlpha=.9;ctx.fillStyle="#ff7a4d";for(let x=-half;x<half;x+=24){ctx.fillRect(x,-wide,14,3);ctx.fillRect(x,wide-3,14,3)}
      }
    });
    ctx.globalAlpha=1;
    for(const s of g.presses){
      // A gold mark shows the one open side.
      const m=s.turn+(s.door+.5)*tau/3,k=.5*300*(1-.86*Math.max(0,s.t-.55)/1.9);
      const x=s.x+Math.cos(m)*k,y=s.y+Math.sin(m)*k;
      for(let j=0;j<3;j++){const q=14+j*13+s.t*40%13;for(const w of [-1,0,1])ctx.fillStyle="#ffd34f",ctx.fillRect(Math.round(x+Math.cos(m)*(q-Math.abs(w)*6)-Math.sin(m)*w*8)-3,Math.round(y+Math.sin(m)*(q-Math.abs(w)*6)+Math.cos(m)*w*8)-3,6,6)}
    }
    for(const s of g.slams)if(s.t<.8){
      ctx.globalAlpha=.25+.3*s.t;ctx.fillStyle="#120b16";ctx.beginPath();ctx.arc(s.x,s.y,82*s.t/.8,0,tau);ctx.fill();
      ctx.globalAlpha=1;pixelRing(Math.round(s.x),Math.round(s.y),82,"#ff7a4d",3);
    }
    ctx.globalAlpha=1;
  }
  function figure(brush,g,t){
    // Drawn on the 168-pixel grid around the middle of the body.
    const step=Math.sin(t*3.2),clap=g?.clap>0?Math.sin(g.clap*Math.PI/.5):0;
    const sway={lh:[-3*clap,-12*clap+2*step],rh:[3*clap,-12*clap-2*step],lf:[0,Math.min(0,4*step)],rf:[0,Math.min(0,-4*step)]};
    const bob=Math.round(Math.sin(t*3.2*2)*1.5);
    for(const id of ["lf","rf"])brush.drawImage(art[id],Math.round(limbs[id][0]-84+sway[id][0]),Math.round(limbs[id][1]-84+sway[id][1]));
    brush.drawImage(art.body,-84,-84+bob);
    if(g?.phase>=2){
      // The pickled plum: a red star showing through the rice.
      const glow=.65+.35*Math.sin(t*7);
      brush.save();brush.translate(0,30+bob);
      brush.globalAlpha=glow*.5;brush.fillStyle="#ff5a3c";for(let r=26;r>8;r-=6){brush.globalAlpha=glow*.16;brush.beginPath();brush.arc(0,0,r,0,tau);brush.fill()}
      brush.globalAlpha=1;
      for(const [size,color] of [[15,"#3a0d18"],[12,"#c22a35"],[7,"#ff7a55"]]){
        brush.fillStyle=color;brush.beginPath();
        for(let k=0;k<10;k++){const r=k%2?size*.45:size,u=-Math.PI/2+k*Math.PI/5;brush.lineTo(Math.round(r*Math.cos(u)),Math.round(r*Math.sin(u)))}
        brush.fill();
      }
      brush.restore();
    }
    brush.drawImage(art.face,-84,-84+bob);
    for(const id of ["lh","rh"])brush.drawImage(art[id],Math.round(limbs[id][0]-84+sway[id][0]),Math.round(limbs[id][1]-84+sway[id][1]));
  }
  // The hatch opens, light pours out, and the body rises behind its near edge.
  function climb(e,g){
    const past=2.4-g.rise,open=clamp(past/.5,0,1),up=clamp((past-.6)/1.5,0,1),k=1-(1-up)**2;
    const x=Math.round(e.x),y=Math.round(e.y+70),rx=Math.round(96*open),ry=Math.round(30*open);
    const oval=(w,h,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,Math.max(1,w),Math.max(1,h),0,0,tau);ctx.fill()};
    oval(rx+8,ry+6,"#3b2413");oval(rx+4,ry+3,"#e6ac65");oval(rx,ry,"#ff8a3a");oval(rx*.8,ry*.74,"#ffd98a");
    ctx.save();ctx.beginPath();ctx.rect(x-130,y-330,260,330);ctx.ellipse(x,y,Math.max(1,rx),Math.max(1,ry),0,0,Math.PI);ctx.clip();
    ctx.globalAlpha=.16*open;ctx.fillStyle="#ffd98a";for(let i=0;i<3;i++)ctx.fillRect(x-rx+i*18,y-230,2*rx-i*36,230);
    ctx.globalAlpha=1;ctx.translate(x,y-70+Math.round(180*(1-k)));if(up)figure(ctx,g,g.t);
    ctx.restore();
    for(let j=0;j<16;j++){
      const u=(past*.8+j*.37)%1,w=8+Math.round(u*18);
      ctx.globalAlpha=.5*(1-u)*open;ctx.fillStyle="#fffdf4";ctx.fillRect(Math.round(x+(j%7-3)*30*(.6+u*.6)-w/2),Math.round(y-u*120),w,w-3);
    }
    ctx.globalAlpha=1;ctx.restore();
  }
  function draw(e){
    if(!art.rice.complete||!art.body.complete)return;
    if(!turned)bake();
    const g=e.on;
    ctx.save();ctx.imageSmoothingEnabled=false;
    drawFloorMarks(g);
    if(g.rise>0)return climb(e,g);
    ctx.fillStyle="#0a0f1e";ctx.globalAlpha=.4;ctx.beginPath();ctx.ellipse(e.x,e.y+74,66,15,0,0,tau);ctx.fill();ctx.globalAlpha=1;
    ctx.save();ctx.translate(Math.round(e.x),Math.round(e.y));
    if(g.feast>0){
      for(let j=0;j<3;j++)pixelRing(0,0,96+j*5+Math.round(3*Math.sin(g.t*5+j)),["#fff6dc","#ffd98a","#c98645"][j],2);
    }
    figure(ctx,g,g.t);
    if(e.hit>0){ctx.globalAlpha=.16;ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(0,0,60,0,tau);ctx.fill();ctx.globalAlpha=1}
    // Steam, thicker as it wears down.
    for(let j=0;j<4+4*g.phase;j++){
      const u=(g.t*.45+j*.37)%1,x=Math.sin(j*2.7+g.t)*34+(j%5-2)*9;
      ctx.globalAlpha=.34*(1-u);ctx.fillStyle="#fffdf4";const w=6+Math.round(u*12);ctx.fillRect(Math.round(x-w/2),Math.round(-70-u*64),w,w-2);
    }
    ctx.restore();ctx.globalAlpha=1;
    for(const r of g.rice)stamp(r);
    ctx.globalAlpha=1;
    for(const s of g.slams)if(s.t>.5){
      const k=clamp((s.t-.5)/.3,0,1),h=-330*(1-k*k),img=art[s.hand];
      ctx.globalAlpha=s.t>.95?clamp((1.15-s.t)/.2,0,1):1;
      ctx.drawImage(img,Math.round(s.x-img.width*1.7),Math.round(s.y-img.height*1.7+h),Math.round(img.width*3.4),Math.round(img.height*3.4));
    }
    ctx.restore();
  }

  // --- the paddy under the square ---------------------------------------------
  let water;
  function floor(left,top,w,h){
    if(!water){
      water=document.createElement("canvas");water.width=water.height=256;
      const b=water.getContext("2d");let seed=17;const roll=n=>(seed=seed*16807%2147483647)%n;
      b.fillStyle="#14283a";b.fillRect(0,0,256,256);
      for(let i=0;i<150;i++){b.fillStyle=["#183145","#112335","#1c394c"][i%3];b.fillRect(roll(256),roll(256),8+roll(34),1+i%2)}
      for(let y=16;y<256;y+=32)for(let x=16;x<256;x+=32){
        const dx=x+roll(5)-2,dy=y+roll(5)-2;
        b.fillStyle="#0f1f2e";b.fillRect(dx-4,dy+2,9,2);
        b.fillStyle="#3f5e45";b.fillRect(dx,dy-6,1,8);b.fillRect(dx-2,dy-4,1,6);b.fillRect(dx+2,dy-5,1,7);
        b.fillStyle="#8a7a42";b.fillRect(dx+2,dy-7,2,2);b.fillRect(dx-3,dy-5,1,2);
      }
    }
    for(let x=Math.floor(left/512)*512;x<left+w;x+=512)for(let y=Math.floor(top/512)*512;y<top+h;y+=512)ctx.drawImage(water,x,y,512,512);
    // Dark cavern beyond the rim, a wooden rim and the furnace light in the middle.
    ctx.save();
    ctx.beginPath();ctx.rect(left,top,w,h);ctx.arc(0,0,reach+8,0,tau,true);ctx.fillStyle="#070a14e8";ctx.fill();
    const light=ctx.createRadialGradient(0,-60,30,0,-60,reach);
    light.addColorStop(0,"#ffb85a30");light.addColorStop(1,"#ffb85a00");ctx.fillStyle=light;ctx.fillRect(-reach,-reach,2*reach,2*reach);
    pixelRing(0,0,reach+8,"#3b2413",12);pixelRing(0,0,reach+8,"#956948",6);pixelRing(0,0,reach+3,"#e6ac65",2);
    ctx.restore();
  }
  function portrait(size=96){
    const c=document.createElement("canvas");c.width=c.height=size;
    const b=c.getContext("2d");
    const paint=()=>{b.clearRect(0,0,size,size);b.save();b.imageSmoothingEnabled=false;b.translate(size/2,size/2);b.scale(size/172,size/172);figure(b,null,0);b.restore()};
    Promise.all(Object.values(art).map(i=>i.decode().catch(()=>{}))).then(paint);
    return c;
  }

  // Straight to the furnace: no seals, no sentry, no vault.
  function enter(o,p){
    Object.assign(o,{final:true,boss:index,name:"第十七炉",lives:0,site:null,zone:null,starred:true,open:true,tile:null});
    o.sentry.hp=0;run.enemies=[];
    Object.assign(p,{x:o.beacon.x,y:o.beacon.y});
    spawnWave(p,.01);
    ui.hud.classList.add("final");syncMusic();
  }
  function launch(state,practice){
    const weapon=state.hero.weapon;
    startGame(false,weapon,null,operationSeconds,{i:15,final:true,name:"第十七炉",boss:index,rank:6,practice,trial:null,drill:null},{...structuredClone(state),leg:2});
    enter(run.op,run.player);
    updateSkillBar();updateHud();
  }
  const left=()=>{const e=run.enemies.find(e=>e.on);return e?Math.max(0,e.hp)/e.maxHp:0};
  return {index,reach,start,tick,draw,damage,floor,portrait,launch,enter,left};
})();
