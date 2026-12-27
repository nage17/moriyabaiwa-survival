"use strict";
// Stage 17: The onigiri. Its rice lives on the boss itself, so no skill can sweep it away.
// Every pattern leaves a way through at the hero's base speed.
const onigiri=(()=>{
  const index=25,reach=480;
  // "drawing" is the author's own picture, only made smaller. Its lines are never redrawn.
  const art={};
  let show=null;
  for(const name of ["drawing","rice"]){
    const img=art[name]=new Image();img.src="oni-"+name+".png";
  }
  // The two hands on the 1024-pixel drawing, for the blows from above.
  const hands={lh:[8,196,136,158],rh:[832,132,148,170]};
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
    }},
    // The character for rice, written in rice. It turns as it flies and falls apart where the hero stood.
    glyph:{name:"米という字",tick(e,g,p,a){
      const n=beat(a,[1.9,1.7,1.45][g.phase],.1);
      if(n<0)return;
      if(n>=[3,4,4][g.phase])return true;
      const u=(a.from??=Math.random()*tau)+n*2.3,c=inside(p.x+300*Math.cos(u),p.y+300*Math.sin(u),reach-20);
      const f={...c,a:aim(c,p),spin:n%2?-.9:.9,hold:.95,fly:235,t:0};
      f.span=f.hold+Math.min(1.7,Math.hypot(p.x-c.x,p.y-c.y)/f.fly);
      g.flocks.push(f);
      kome.forEach(([x,y])=>grain(g,c.x,c.y,0,0,{gold:n%2===1,form:.7,span:f.span,then:160,place(t){
        const q=f.spin*t,far=Math.max(0,t-f.hold)*f.fly,grow=Math.min(1,.3+t),ux=(x*Math.cos(q)-y*Math.sin(q))*grow,uy=(x*Math.sin(q)+y*Math.cos(q))*grow;
        return [f.x+Math.cos(f.a)*far+ux,f.y+Math.sin(f.a)*far+uy,Math.atan2(uy,ux)];
      }}));
      sample("strike",.11,.2,.5);
    }},
    // A bowl closes in while it turns. One chip in the rim is the way out.
    bowl:{name:"茶碗によそう",tick(e,g,p,a){
      if(a.t>5.4)return true;
      if(!a.set){
        a.set=true;const c=inside(p.x,p.y,230),turn=Math.random()*tau,w=(Math.random()<.5?-1:1)*[.6,.7,.8][g.phase],count=36;
        g.bowls.push({...c,turn,w,t:0,life:4.4});
        for(let i=0;i<count-6;i++)grain(g,c.x,c.y,0,0,{form:.8,span:4.4,then:165,place(t){
          const k=Math.min(1,t/4.4),u=turn+w*t+(i+3.5)*tau/count,q=222-118*k*k*(3-2*k);return [c.x+Math.cos(u)*q,c.y+Math.sin(u)*q,u];
        }});
        sample("open",.13,.2,.6);
      }
      const n=beat(a,[1.3,1.15,.95][g.phase],1.2);
      if(n>=0&&a.t<4.6)for(let k=-1;k<=1;k++)grain(g,e.x,e.y,aim(e,p)+k*.42,170);
    }},
    // Straw bales roll about, spill at every bounce and lean toward the hero.
    bale:{name:"米俵ころがし",tick(e,g,p,a){
      if(a.t>6.2)return true;
      const n=beat(a,.55,.2);
      if(n<0||n>=[3,4,5][g.phase])return;
      const u=aim(e,p)+(n%2?1:-1)*(.3+n*.28),b={kind:"bale",x:e.x,y:e.y,vx:Math.cos(u)*225,vy:Math.sin(u)*225,t:0,life:6.6,power:17,
        at(x,y,t){const d=t-this.t;return t>.35&&t<this.life&&Math.hypot(x-this.x-this.vx*d,y-this.y-this.vy*d)<36},
        step(dt){
          this.x+=this.vx*dt;this.y+=this.vy*dt;const d=Math.hypot(this.x,this.y);
          if(d<reach-26||this.x*this.vx+this.y*this.vy<0)return;
          const v=aim(this,run.player)+rnd(-.5,.5);this.vx=Math.cos(v)*225;this.vy=Math.sin(v)*225;
          ring(g,this.x*.95,this.y*.95,9,Math.random()*tau,118);sample("chop",.13,.1,.6);
        }};
      g.zones.push(b);sample("rush",.1,.1,.5);
    }},
    // Two long sticks close on the hero's place, again and again.
    chop:{name:"箸でつまむ",tick(e,g,p,a){
      const n=beat(a,[.74,.7,.62][g.phase],.1);
      if(n<0)return;
      if(n>=[5,6,8][g.phase])return true;
      a.dir=(a.dir??Math.random()*tau)+rnd(.8,1.9);
      const x0=p.x,y0=p.y,dir=a.dir,c=Math.cos(dir),q=Math.sin(dir);
      g.zones.push({kind:"chop",x:x0,y:y0,dir,t:0,life:1.25,power:18,
        at(x,y,t){return t>=.82&&t<1&&Math.abs(-(x-x0)*q+(y-y0)*c)<25&&Math.abs((x-x0)*c+(y-y0)*q)<330},
        step(dt){if(this.t<.82&&this.t+dt>=.82){
          sample("cut",.14,.1,1.5);
          for(let k=-2;k<=2;k++)for(const side of [-1,1])if((k+n)%2)grain(g,x0+c*k*95,y0+q*k*95,dir+side*Math.PI/2,125);
        }}});
    }},
    // Seedlings mark the paddies. At harvest every ear shoots along the ridges, so the plots between stay safe.
    plant:{name:"田植えと稲刈り",tick(e,g,p,a){
      if(!a.set){
        a.set=true;const dir=Math.random()*Math.PI/2,c=Math.cos(dir),q=Math.sin(dir),gap=116,ox=rnd(0,gap),oy=rnd(0,gap),way=Math.random()<.5?-1:1;
        for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
          const u=i*gap+ox,v=j*gap+oy,x=u*c-v*q,y=u*q+v*c;
          if(Math.hypot(x,y)>reach-16)continue;
          const ripe=1.7+(i*way+5)*.2;
          g.zones.push({kind:"ear",x,y,t:0,life:ripe+.25,ripe,dir,power:0,at:()=>false,step(dt){
            if(this.t<ripe&&this.t+dt>=ripe){for(let k=0;k<4;k++)grain(g,x,y,dir+k*Math.PI/2,132,{gold:true,die:2.5});sample("cut",.07,.1,.8)}
          }});
        }
        sample("open",.1,.2,1.1);
      }
      if(a.t>6.2)return true;
      const n=beat(a,[1.3,1.2,1][g.phase],1.5);
      if(n>=0)for(let k=-1;k<=1;k++)grain(g,e.x,e.y,aim(e,p)+k*.24,185);
    }},
    // Tea floods one side, then another. The dry side moves every time.
    tea:{name:"お茶漬け",tick(e,g,p,a){
      const n=beat(a,1.75,.15);
      if(n<0)return;
      if(n>=5)return true;
      let dir=a.dir==null?aim({x:0,y:0},p):a.dir+[Math.PI,Math.PI/2,-Math.PI/2][Math.floor(Math.random()*3)];
      const side=()=>p.x*Math.cos(dir)+p.y*Math.sin(dir);
      if(side()<-250)dir+=Math.PI;
      a.dir=dir;const line=side()-105,c=Math.cos(dir),q=Math.sin(dir);
      g.zones.push({kind:"tea",dir,line,t:0,life:2.35,power:19,at(x,y,t){return t>=1.2&&t<2.05&&x*c+y*q>line+6},step(dt){
        if(this.t<1.2&&this.t+dt>=1.2){
          sample("rush",.16,.1,.45);
          const half=Math.sqrt(Math.max(0,reach*reach-line*line)),from=rnd(0,90);
          for(let v=-half+from;v<half;v+=112)grain(g,line*c-v*q,line*q+v*c,dir+Math.PI,120);
        }
      }});
    }},
    // Eighty-eight grains, one for each labour a farmer gives the rice. They leave in the order they were laid.
    eighty:{name:"八十八の手間",tick(e,g,p,a){
      while((a.n||0)<88&&a.t>.1+(a.n||0)*.02){
        const i=a.n||0;a.n=i+1;
        const c=inside(e.x+(64+i*4.4)*Math.cos(i*.58),e.y+(64+i*4.4)*Math.sin(i*.58),reach-10);
        grain(g,c.x,c.y,aim(c,p),0,{wait:1.5+i*.034,aim:true,off:i%4===3?rnd(-.35,.35):0,then:285,gold:i%8===0});
      }
      if(a.t>.5&&a.t<6&&beat(a.beat??={t:0},.4)>=0)sample("strike",.06,.1,1.3);
      if(a.beat)a.beat.t=a.t;
      return a.t>6.6;
    }}
  };
  // Thirteen squares across, twelve units apart.
  const kome=[];
  ["......#......",".#....#....#.","..#...#...#..","...#..#..#...","......#......","......#......","#############","......#......",".....###.....","....#.#.#....","..##..#..##..","##....#....##","......#......"]
    .forEach((row,y)=>[...row].forEach((c,x)=>{if(c==="#")kome.push([(x-6)*17,(y-6)*17])}));
  // In the last third a second dish may arrive before the first is finished.
  const sides={tea:["seven"],plant:["seven","glyph"],press:["ration"],chop:["ration"],nori:["glyph"],bale:["seven"]};
  const books=[["ration","seven","plan","glyph","bale"],["steam","nori","seconds","plant","chop","bowl","bale","glyph"],["riot","press","tea","eighty","chop","bowl","plant","nori","seconds","steam","bale"]];
  function choose(g){
    if(!g.deck.length){
      g.deck=[...books[g.phase]].sort(()=>Math.random()-.5);
      if(g.deck.at(-1)===g.last)g.deck.reverse();
      if(!g.opened){
        // Open each phase with something it has just learned.
        const lead=["glyph","plant","tea"][g.phase];
        g.deck=g.deck.filter(k=>k!==lead);g.deck.push(lead);g.opened=true;
      }
    }
    return g.last=g.deck.pop();
  }

  function start(e){
    // Fixed strength: the furnace does not care how the hero got here.
    e.hp=e.maxHp=run.rushEx?rushEx.onigiriHp:9e6;
    e.x=0;e.y=120;
    show={t:0,e};ui.hud.classList.add("final");
    e.on={phase:0,rest:.8,rice:[],lanes:[],presses:[],sheets:[],slams:[],zones:[],flocks:[],bowls:[],deck:[],act:null,side:null,lull:1.2,t:0,budget:0,opened:false,clap:0};
    const p=run.player;Object.assign(p,{x:0,y:-100,hurt:Math.max(p.hurt,2)});
  }
  const fields=["rice","lanes","presses","sheets","slams","zones","flocks","bowls"];
  function clear(g){for(const k of fields)g[k].length=0}
  function shift(e,g,phase){
    g.phase=phase;g.act=g.side=null;clear(g);
    if(show)land();
    g.deck=[];g.opened=false;g.lull=1.7;g.rest=1.7;
    e.enraged=phase>=2;
    // Healing is sealed here. Each broken phase drops one warm mouthful instead.
    const p=run.player;if(p.hp>0)p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.3);
    announce(cries[phase-1],2.4);
    run.cue={stage:"rage",start:run.t,name:["","湯気が上がった","芯まで熱い","最後のひと口"][phase],ink:e.type.ink,x:e.x,y:e.y};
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
    const next=gates[g.phase];
    if(next&&e.hp<=e.maxHp*next+1){shift(e,g,g.phase+1);if(g.phase===3)g.feast=17}
    // The arena is a round paddy.
    const d=Math.hypot(p.x,p.y);
    if(d>reach-14){p.x*=(reach-14)/d;p.y*=(reach-14)/d}
    // It strolls around the middle and never chases.
    const hx=g.phase===3?0:Math.sin(g.t*.31)*120,hy=g.phase===3?0:50+Math.cos(g.t*.23)*70;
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
        if(g.side){g.side.t+=dt;if(g.side.t>0&&attacks[g.side.id].tick(e,g,p,g.side,dt))g.side=null}
        if(attacks[g.act.id].tick(e,g,p,g.act,dt)){g.act=null;g.rest=[.95,.8,.65][g.phase]}
      }else if((g.rest-=dt)<=0){
        const id=choose(g),more=g.phase===2&&!g.side&&Math.random()<.6&&sides[id];
        g.act={id,t:0};g.clap=.5;
        if(more)g.side={id:more[Math.floor(Math.random()*more.length)],t:-1.4};
        announce(attacks[id].name+(more?"　と　"+attacks[g.side.id].name:""),1.1);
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
    for(const z of g.zones){z.step?.(dt);z.t+=dt;if(z.power&&p.hp>0&&z.at(p.x,p.y,z.t))wound(p,z.power)}
    g.zones=g.zones.filter(z=>z.t<z.life);
    g.flocks=g.flocks.filter(f=>{if(f.t<f.hold-.15)f.a=aim(f,p);return (f.t+=dt)<f.span});
    g.bowls=g.bowls.filter(b=>(b.t+=dt)<b.life);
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
      g.feast=0;clear(g);g.meal=null;
      announce("湯気が晴れた　いまのうちに",2.4);sample("open",.2,.2,.8);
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
      }else if(r.place){
        const [x,y,a]=r.place(r.t);r.x=x;r.y=y;r.a=a;
        if(r.t>=r.span){r.place=null;r.speed=r.then}
      }else{
        if(r.wait!=null){
          if(r.pause&&r.t<r.pause){const k=1-r.t/r.pause;r.x+=Math.cos(r.a)*r.speed*2*k*dt;r.y+=Math.sin(r.a)*r.speed*2*k*dt}
          if(r.t<r.wait){if(r.aim&&r.t>r.wait-.4)r.a=aim(r,p)+(r.off||0)}
          else{r.wait=null;r.speed=r.then;r.live=true}
        }else{r.x+=Math.cos(r.a)*r.speed*dt;r.y+=Math.sin(r.a)*r.speed*dt}
        if(r.t>1&&Math.hypot(r.x,r.y)>reach+34)continue;
        if(r.t>(r.die||9))continue;
      }
      // Grains that are still forming cannot hurt.
      r.soft=r.press?r.press.t<.55:r.place?r.t<r.form:r.wait!=null&&!r.pause;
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
    for(const z of g.zones)if(z.kind==="tea")drawTea(z);else if(z.kind==="ear")drawEar(z);
    for(const b of g.bowls){
      // Lacquer under the rice, open where the rim is chipped.
      const k=Math.min(1,b.t/4.4),q=222-118*k*k*(3-2*k),from=b.turn+b.w*b.t+3*tau/36,to=from+30*tau/36;
      ctx.globalAlpha=Math.min(.9,b.t);ctx.strokeStyle="#3a0d18";ctx.lineWidth=20;ctx.beginPath();ctx.arc(b.x,b.y,q,from,to);ctx.stroke();
      ctx.strokeStyle="#a8322c";ctx.lineWidth=12;ctx.stroke();ctx.strokeStyle="#e6ac65";ctx.lineWidth=2;ctx.beginPath();ctx.arc(b.x,b.y,q+8,from,to);ctx.stroke();
      const m=to+3*tau/36;ctx.fillStyle="#ffd34f";for(let j=0;j<3;j++){const d=q-16+j*14+b.t*30%14;ctx.fillRect(Math.round(b.x+Math.cos(m)*d)-4,Math.round(b.y+Math.sin(m)*d)-4,8,8)}
      ctx.globalAlpha=1;
    }
    for(const s of g.slams)if(s.t<.8){
      ctx.globalAlpha=.25+.3*s.t;ctx.fillStyle="#120b16";ctx.beginPath();ctx.arc(s.x,s.y,82*s.t/.8,0,tau);ctx.fill();
      ctx.globalAlpha=1;pixelRing(Math.round(s.x),Math.round(s.y),82,"#ff7a4d",3);
    }
    ctx.globalAlpha=1;
  }
  // The picture as it was drawn, 168 units wide around its middle. It only hops, leans and lands.
  function figure(brush,g,t,alpha=1){
    const clap=g?.clap>0?Math.sin(g.clap*Math.PI/.5):0,hop=g?Math.abs(Math.sin(t*3.2)):0,heat=g?.phase||0;
    if(g){
      // Light from the furnace keeps the black lines readable on the dark water.
      const light=brush.createRadialGradient(0,0,20,0,0,112),color=["255,217,138","255,196,110","255,140,90","255,96,70"][heat];
      light.addColorStop(0,"rgba("+color+",.8)");light.addColorStop(.62,"rgba("+color+","+(.5+.12*Math.sin(t*(3+heat*2)))+")");light.addColorStop(1,"rgba("+color+",0)");
      brush.fillStyle=light;brush.fillRect(-112,-112,224,224);
    }
    brush.save();brush.imageSmoothingEnabled=true;brush.imageSmoothingQuality="high";brush.globalAlpha=alpha;
    brush.translate(0,60);brush.rotate(Math.sin(t*3.2)*.045);brush.scale(1+.05*clap,1-.07*clap+.02*hop);
    brush.drawImage(art.drawing,-84,-148-4*hop-10*clap,168,168);
    brush.restore();
  }
  function drawTea(z){
    const up=clamp((z.t-.75)/.45,0,1),gone=clamp((z.t-2.05)/.3,0,1),edge=z.line+(reach-z.line)*(1-up*up)+(reach-z.line)*gone;
    ctx.save();ctx.beginPath();ctx.arc(0,0,reach,0,tau);ctx.clip();ctx.rotate(z.dir);
    if(z.t<1.2){
      ctx.globalAlpha=.13+.1*Math.sin(z.t*16);ctx.fillStyle="#ff7a4d";ctx.fillRect(z.line,-reach,reach*2,reach*2);
      ctx.globalAlpha=.95;for(let v=-reach;v<reach;v+=24)ctx.fillRect(z.line,v,4,14);
    }
    if(up){
      ctx.globalAlpha=.86;ctx.fillStyle="#5f7d2a";ctx.fillRect(edge,-reach,reach*2,reach*2);
      ctx.fillStyle="#86a43c";for(let v=-reach;v<reach;v+=34)for(let u=0;u<5;u++)ctx.fillRect(Math.round(edge+24+u*92+(v*7+z.t*60)%60),v+(u%2)*16,26,4);
      ctx.globalAlpha=1;for(let v=-reach;v<reach;v+=12){const d=Math.round(5*Math.sin(v*.09+z.t*9));ctx.fillStyle="#e9f2c4";ctx.fillRect(edge+d-4,v,9,12);ctx.fillStyle="#b9d06a";ctx.fillRect(edge+d+5,v,6,12)}
    }
    ctx.restore();ctx.globalAlpha=1;
  }
  function drawEar(z){
    const k=Math.min(1,z.t/1.3),x=Math.round(z.x),y=Math.round(z.y),ripe=z.ripe-z.t,h=Math.round(6+16*k);
    if(z.t<z.ripe){
      // Ridges show where the ears will shoot.
      ctx.save();ctx.translate(x,y);ctx.rotate(z.dir);ctx.globalAlpha=.16+(ripe<.5?.34:0);ctx.fillStyle=ripe<.5?"#ff7a4d":"#ffd98a";ctx.fillRect(-58,-2,116,4);ctx.fillRect(-2,-58,4,116);ctx.restore();ctx.globalAlpha=1;
      ctx.fillStyle="#0f1f2e";ctx.fillRect(x-7,y+1,15,3);
      ctx.fillStyle=k<1?"#6f9a4a":"#b98f35";ctx.fillRect(x-1,y-h,3,h);ctx.fillRect(x-6,y-Math.round(h*.7),3,Math.round(h*.7));ctx.fillRect(x+5,y-Math.round(h*.8),3,Math.round(h*.8));
      if(k===1){ctx.fillStyle=ripe<.25?"#ffffff":"#ffdf7a";for(const [u,v] of [[-9,-15],[-4,-24],[3,-23],[8,-17]])ctx.fillRect(x+u,y+v,5,7)}
    }else{ctx.globalAlpha=.8;ctx.fillStyle="#ffe9b0";ctx.fillRect(x-12,y-9,25,3);ctx.globalAlpha=1}
  }
  function drawBale(z){
    const x=Math.round(z.x),y=Math.round(z.y),spin=z.t*7,side=Math.atan2(z.vy,z.vx);
    ctx.fillStyle="#0a0f1e";ctx.globalAlpha=.4;ctx.beginPath();ctx.ellipse(x,y+24,32,9,0,0,tau);ctx.fill();ctx.globalAlpha=z.t<.35?.5:1;
    ctx.save();ctx.translate(x,y);ctx.rotate(side+Math.PI/2);
    ctx.fillStyle="#1b1118";ctx.fillRect(-36,-25,72,50);ctx.fillStyle="#c49a4a";ctx.fillRect(-33,-22,66,44);ctx.fillStyle="#e3c06e";ctx.fillRect(-33,-22,66,10);ctx.fillStyle="#8f6a2f";ctx.fillRect(-33,14,66,8);
    ctx.fillStyle="#7a5526";for(let j=0;j<4;j++){const v=((j*11+spin*6)%44)-22;ctx.fillRect(-31,Math.round(v),62,2)}
    for(const u of [-22,-2,18]){ctx.fillStyle="#1b1118";ctx.fillRect(u-1,-25,7,50);ctx.fillStyle="#f2dc9c";ctx.fillRect(u,-24,5,48)}
    ctx.restore();ctx.globalAlpha=1;
  }
  function drawSticks(z){
    const k=clamp(z.t/.82,0,1),open=(1-k*k*k)*.5,fade=z.t>1?clamp((1.25-z.t)/.25,0,1):1;
    ctx.save();ctx.translate(z.x,z.y);ctx.rotate(z.dir);
    if(z.t<.82){ctx.globalAlpha=.2+.3*k;ctx.fillStyle="#ff7a4d";ctx.fillRect(-330,-25,660,50);ctx.globalAlpha=.9;for(let u=-330;u<330;u+=26){ctx.fillRect(u,-25,14,3);ctx.fillRect(u,22,14,3)}}
    ctx.globalAlpha=fade;
    for(const s of [-1,1]){
      ctx.save();ctx.translate(-420,0);ctx.rotate(s*open);ctx.translate(0,s*8);
      ctx.fillStyle="#1b0d14";ctx.fillRect(0,-10,752,20);ctx.fillStyle="#8e231f";ctx.fillRect(0,-7,746,14);ctx.fillStyle="#d4574a";ctx.fillRect(0,-6,746,3);
      ctx.fillStyle="#e6ac65";for(const u of [90,112,134])ctx.fillRect(u,-7,8,14);ctx.fillStyle="#f6dca0";ctx.fillRect(690,-7,56,14);ctx.restore();
    }
    ctx.restore();ctx.globalAlpha=1;
  }
  function draw(e){
    if(!art.rice.complete||!art.drawing.complete)return;
    if(!turned)bake();
    const g=e.on;
    ctx.save();ctx.imageSmoothingEnabled=false;
    drawFloorMarks(g);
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
    for(const z of g.zones)if(z.kind==="bale")drawBale(z);
    for(const r of g.rice)stamp(r);
    ctx.globalAlpha=1;
    for(const z of g.zones)if(z.kind==="chop")drawSticks(z);
    for(const s of g.slams)if(s.t>.5){
      const k=clamp((s.t-.5)/.3,0,1),h=-330*(1-k*k),[hx,hy,hw,hh]=hands[s.hand],size=.62;
      ctx.globalAlpha=s.t>.95?clamp((1.15-s.t)/.2,0,1):1;
      ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(art.drawing,hx,hy,hw,hh,s.x-hw*size/2,s.y-hh*size/2+h,hw*size,hh*size);ctx.restore();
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
    const c=document.createElement("canvas");c.width=c.height=size*3;c.style.imageRendering="auto";
    const b=c.getContext("2d");
    const paint=()=>{
      // Warm paper behind it, or the thin arms and legs would vanish into the dark tile.
      b.fillStyle="#e2a75c";b.fillRect(0,0,size*3,size*3);b.imageSmoothingEnabled=true;b.imageSmoothingQuality="high";
      b.drawImage(art.drawing,size*.06,0,size*2.88,size*2.88);
    };
    art.drawing.decode().then(paint,()=>{});
    return c;
  }

  // --- the entrance --------------------------------------------------------------
  // Rice leaves the paddies and gathers, two hands press it once, and it jumps down into the arena.
  // The battle stands still meanwhile. Any key or tap goes straight to the landing.
  const press=3.1,leap=5,fall=5.55,down=5.95;
  let crowd;
  const ease=k=>k*k*(3-2*k);
  // The body of the drawing on a 48-square grid, one run per row: [row, first, last].
  const rows=[[9,25,25],[10,23,27],[11,22,28],[12,20,29],[13,18,30],[14,17,31],[15,16,32],[16,14,33],[17,13,34],[18,12,34],[19,12,35],[20,12,35],[21,10,36],[22,10,37],[23,10,37],[24,9,38],[25,9,38],[26,9,38],[27,9,38],[28,9,38],[29,9,38],[30,10,38],[31,11,36],[32,12,34],[33,16,30],[34,18,18]];
  const shape=rows.flatMap(([y,a,b])=>Array.from({length:b-a+1},(_,i)=>[(a+i)/48-.5,y/48-.5]));
  function stage(dt){
    if(!show)return false;
    if(!(run?.op?.final||run?.rushEx)||!run.enemies.includes(show.e)){show=null;return false}
    // A rehearsal that begins in a later phase goes straight to it.
    if(show.e.hp<show.e.maxHp){land();return false}
    if(!art.drawing.complete||!art.rice.complete)return true;
    const t=show.t,past=at=>t<at&&show.t>=at;
    if(!t){loadTrack();theatre.hit("lid");if(!hum(3.34,false))theatre.hit("melt")}
    show.t+=dt;
    for(const at of [.7,1.5,2.1,2.5])if(past(at))theatre.hit("beat");
    if(past(press-.12))quietHum(.05);
    if(past(press)){show.loud=true;theatre.hit("stamp");sample("shock",.2,.1,.7);rewind()}
    if(past(leap))sample("rush",.16,.1,.5);
    if(show.t>=down)land();
    return !!show;
  }
  function land(){
    const {e,loud}=show;show=null;quietHum(.05);
    if(!loud)rewind();else syncMusic();
    run.cue=null;run.kickAt=run.t;if(e.on)e.on.clap=.5;
    theatre.hit("lid");sample("shock",.22,.1,.6);
    for(let i=0;i<60;i++)run.particles.push({x:e.x,y:e.y+62,vx:Math.cos(i*2.4)*rnd(90,360),vy:Math.sin(i*2.4)*rnd(30,150),life:rnd(.4,1),color:["#fffdf0","#ffb85a","#8fc4d8"][i%3]});
  }
  function skipShow(){if(show&&mode==="playing"&&!saga.active&&show.t>.5&&show.t<fall)show.t=fall}
  addEventListener("keydown",e=>{
    if(!show||mode!=="playing"||saga.active||!["Space","Enter","ShiftLeft","ShiftRight"].includes(e.code))return;
    e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)skipShow();
  },true);
  addEventListener("pointerdown",e=>{if(show&&!e.target.closest?.("button"))skipShow()},true);
  const rays=(b,x,y,far,t,a,c)=>{
    b.fillStyle=a;b.fillRect(x-far,y-far,far*2,far*2);b.fillStyle=c;
    for(let i=0;i<16;i++){const u=t*.12+i*tau/16;b.beginPath();b.moveTo(x,y);b.lineTo(x+Math.cos(u)*far*1.5,y+Math.sin(u)*far*1.5);b.lineTo(x+Math.cos(u+tau/32)*far*1.5,y+Math.sin(u+tau/32)*far*1.5);b.fill()}
  };
  function front(w,h){
    if(!show||!art.drawing.complete||!art.rice.complete)return;
    if(!turned)bake();
    const t=show.t,size=Math.min(w*.8,h*.62),x=w/2,y=h*.42,still=stillCamera.matches;
    ctx.save();ctx.imageSmoothingEnabled=false;
    const away=clamp((t-leap-.25)/.3,0,1);
    ctx.globalAlpha=Math.min(1,.55+t*1.4)*(1-away);
    if(t<press){
      ctx.fillStyle="#05060d";ctx.fillRect(0,0,w,h);
      // The furnace breathes under the water.
      const warm=clamp(t/press,0,1),glow=ctx.createRadialGradient(x,y,0,x,y,size*(.35+.4*warm));
      glow.addColorStop(0,"rgba(255,160,70,"+(.15+.5*warm+.08*Math.sin(t*7))+")");glow.addColorStop(1,"rgba(255,110,50,0)");ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
      if(!crowd||crowd.w!==w||crowd.h!==h){
        crowd={w,h,list:Array.from({length:Math.min(420,shape.length)},(_,i)=>{
          const spot=shape[Math.floor((i+.5)*shape.length/Math.min(420,shape.length))];
          return {spot,x:Math.random()*w,y:h*(.1+.95*Math.random()),late:Math.random()*.9,turn:Math.random()*tau,way:Math.random()<.5?-1:1,gold:Math.random()<.14};
        })};
      }
      const grow=size/168*.62;
      for(const q of crowd.list){
        const k=ease(clamp((t-.25-q.late)/1.45,0,1)),lift=Math.min(1,t*1.2),tx=x+q.spot[0]*size,ty=y+q.spot[1]*size;
        const dx=tx-q.x,dy=ty-q.y,swirl=Math.sin(k*Math.PI)*.55*q.way,beat=k===1?Math.sin(t*9+q.turn)*1.5:0;
        const px=q.x+dx*k-dy*swirl*.5,py=q.y+dy*k+dx*swirl*.5-lift*14*(1-k)+beat,n=Math.round((q.turn+t*(1-k)*5*q.way)/tau*32),s=32*Math.max(.55,grow)*(.75+.4*k);
        ctx.globalAlpha=(.35+.65*k)*lift;ctx.drawImage(turned[((n%32)+32)%32+(q.gold?32:0)],Math.round(px-s/2),Math.round(py-s/2),s,s);
      }
      // Two hands come in from the dark.
      const near=clamp((t-2.45)/(press-2.45),0,1),gap=(w/2+size*.4)*(1-near**3)+size*.27;
      ctx.globalAlpha=1;ctx.imageSmoothingEnabled=true;
      if(near)for(const [id,side] of [["lh",-1],["rh",1]]){const [hx,hy,hw,hh]=hands[id],k=size*.62/hh;ctx.drawImage(art.drawing,hx,hy,hw,hh,x+side*gap-hw*k/2,y-hh*k/2,hw*k,hh*k)}
    }else{
      const since=t-press;
      if(away<1){
        rays(ctx,x,y,Math.max(w,h),still?0:t,"#7c1520","#a8262a");
        const glow=ctx.createRadialGradient(x,y,0,x,y,size*.75);glow.addColorStop(0,"#ffd98a");glow.addColorStop(.45,"#f08a3cc0");glow.addColorStop(1,"#f08a3c00");ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
        // The shock of the press, in rings of rice.
        for(let i=0;i<40;i++){const u=i*tau/40,d=size*(.35+since*1.5)*(i%2?1:.8),k=Math.round(u/tau*32)%32;if(since<1){ctx.globalAlpha=(1-since)*(1-away);ctx.drawImage(turned[k+(i%5?0:32)],Math.round(x+Math.cos(u)*d)-18,Math.round(y+Math.sin(u)*d)-18,36,36)}}
        ctx.globalAlpha=1-away;ctx.fillStyle="#05060d";const bar=Math.round(h*.09);ctx.fillRect(0,0,w,bar);ctx.fillRect(0,h-bar,w,bar);
      }
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
      if(t<fall){
        // Squeezed thin, springs back, stands proud, then crouches and is gone.
        const spring=Math.exp(-since*4.5)*Math.cos(since*17),crouch=clamp((t-leap+.3)/.3,0,1),up=clamp((t-leap)/.28,0,1),sx=1-.38*spring+.16*crouch*(1-up)-.2*up,sy=1+.3*spring-.26*crouch*(1-up)+.35*up;
        ctx.globalAlpha=1;ctx.save();ctx.translate(x,y+size*.42-up*up*(h+size));ctx.rotate(still?0:Math.sin(since*3.2)*.04*(1-crouch));ctx.scale(sx,sy);ctx.drawImage(art.drawing,-size/2,-size*.92,size,size);ctx.restore();
        title(w,h,since,1-away,y+size*.5);
      }else{
        // Its shadow finds the paddy first.
        const k=clamp((t-fall)/(down-fall),0,1),c=leadHero(),ex=w/2+show.e.x-c.x,ey=h/2+show.e.y-c.y;
        ctx.globalAlpha=.55*k;ctx.fillStyle="#05060d";ctx.beginPath();ctx.ellipse(ex,ey+66,20+64*k,6+14*k,0,0,tau);ctx.fill();
        ctx.globalAlpha=1;ctx.drawImage(art.drawing,ex-70,ey-104-(1-k*k)*(h*.7+200),140,196);
      }
    }
    if(t>.5&&t<leap){ctx.globalAlpha=.6;ctx.fillStyle="#fff0cc";ctx.font="13px DotGothic16, monospace";ctx.textAlign="right";ctx.fillText(matchMedia("(pointer: coarse)").matches?"タップで進む ▶":"SPACEで進む ▶",w-16,h-14)}
    ctx.restore();
  }
  function title(w,h,since,alpha,top){
    const k=clamp((since-.45)/.22,0,1);if(!k)return;
    const size=Math.min(w*.185,h*.2,150),grow=1+(1-k)*1.3,y=Math.min(top+size*.55,h*.88);
    ctx.save();ctx.globalAlpha=alpha*k;ctx.translate(w/2,y);ctx.scale(grow,grow);ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.font=size+"px Onigiri, serif";ctx.lineJoin="round";
    ctx.fillStyle="#05060d";for(const [u,v] of [[-4,0],[4,0],[0,-4],[0,4],[6,6],[9,9]])ctx.fillText("The onigiri",u,v);
    ctx.fillStyle="#ffe9b0";ctx.fillText("The onigiri",0,0);
    if(since>.75){ctx.font="20px DotGothic16, monospace";const wide=132;ctx.fillStyle="#05060d";ctx.fillRect(-wide/2-3,-size*.62-19,wide+6,32);ctx.fillStyle="#b6332b";ctx.fillRect(-wide/2,-size*.62-16,wide,26);ctx.fillStyle="#fff0cc";ctx.fillText("最終兵器",0,-size*.62-2)}
    ctx.restore();
  }

  // --- its own music ---------------------------------------------------------------
  // The song's quiet opening is kept apart from the rest: it waits in the story and under the entrance,
  // and the loud part starts the moment the hands press. The loop ends in the song's own silence.
  let secrets,track,quiet,loading,box=[];
  function unlock(keys){secrets=keys}
  async function loadTrack(){
    if(loading||!secrets)return;loading=true;
    try{
      if(typeof sealedOnigiriTrack==="undefined")await loadLocal("onigiri-track.js?v=1");
      const [loop,soft]=await Promise.all([openSealed(sealedOnigiriTrack,secrets),openSealed(sealedOnigiriBox,secrets)]);
      if(soft)quiet=await audio?.decodeAudioData(soft).catch(()=>null);
      if(loop){track=URL.createObjectURL(new Blob([loop],{type:"audio/mpeg"}));syncMusic()}
    }catch{loading=false}
  }
  function rewind(){
    syncMusic();
    if(track&&music.src===track)try{music.currentTime=0}catch{}
  }
  function hum(from=0,loop=true){
    quietHum(.4);
    if(!quiet||!musicEnabled||audio?.state!=="running")return false;
    const long=quiet.duration,out=audio.createGain();out.gain.value=Math.min(1,.55*loudness("bgm"));out.connect(audio.destination);
    const set={out,parts:[],timer:0};let at=audio.currentTime+.03;
    const part=(when,offset)=>{
      const s=audio.createBufferSource(),g=audio.createGain();s.buffer=quiet;s.connect(g).connect(out);
      g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(1,when+(offset?.05:.35));
      if(loop){g.gain.setValueAtTime(1,when+long-offset-.5);g.gain.linearRampToValueAtTime(0,when+long-offset)}
      s.start(when,offset);set.parts.push(s);s.onended=()=>g.disconnect();return when+long-offset-.5;
    };
    at=part(at,from);
    if(loop)set.timer=setInterval(()=>{if(at<audio.currentTime+1)at=part(at,0)},300);
    box.push(set);return true;
  }
  function quietHum(fade=.4){
    for(const {out,parts,timer} of box){clearInterval(timer);out.gain.setTargetAtTime(0,audio.currentTime,fade/3);setTimeout(()=>{for(const s of parts)try{s.stop()}catch{}out.disconnect()},fade*1000+300)}
    box=[];
  }

  // Straight to the boss: no seals, no sentry, no vault.
  function enter(o,p){
    Object.assign(o,{final:true,boss:index,name:"第十七炉",lives:0,site:null,zone:null,starred:true,open:true,tile:null});
    o.sentry.hp=0;run.enemies=[];
    Object.assign(p,{x:o.beacon.x,y:o.beacon.y});
    spawnWave(p,.01);
    ui.hud.classList.add("final");loadTrack();syncMusic();
  }
  // "at" is the section to begin with. Three is the boss.
  function launch(state,practice,at=0){
    const weapon=state.hero.weapon;
    startGame(false,weapon,null,operationSeconds,{i:15,final:true,name:"第十七炉",boss:index,rank:6,practice,trial:null,drill:null},{...structuredClone(state),leg:Math.min(2,at),...at?{}:{spawned:0}});
    if(at>2)enter(run.op,run.player);else paddy.begin(run.op,run.player);
    paddy.keep(run.op,at);
    updateSkillBar();updateHud();
  }
  // Attacks in the air hold functions, which a save cannot keep. Phase and health stay.
  const calm=e=>Object.assign(e.on,{rice:[],lanes:[],presses:[],sheets:[],slams:[],zones:[],flocks:[],bowls:[],act:null,side:null,rest:1.2});
  const left=()=>{const e=run.enemies.find(e=>e.on);return e?Math.max(0,e.hp)/e.maxHp:0};
  return {index,reach,bale:drawBale,drawing:art.drawing,stage,front,unlock,loadTrack,hum,quietHum,attacks,get busy(){return !!show},get clock(){return show?.t??99},get track(){return track},get waiting(){return !!show&&!show.loud},start,tick,draw,damage,floor,portrait,launch,enter,left,calm};
})();
