"use strict";
// The road to the seventeenth furnace: the paddy under the square, the rice store, the furnace hall.
// It borrows the marching rules of the other stages. The boss itself lives in onigiri.js.
const paddy=(()=>{
  const names=["足の下の田んぼ","集団農場の米倉","第十七炉の釜場"];
  const guards=["かかし隊長","米俵の番人","釜の番人"];
  const hints=["苗を踏むと回復　放っておくと稲穂兵になる","コンバインの通り道から離れろ","足元の湯気から逃げ続けろ"];
  // Fewer and tougher than above ground, so the field itself stays readable.
  const quotas=[100,115,130],crowd=[125,135,145];
  const tau=Math.PI*2,rice="#fffbe8";
  const roll=n=>Math.floor(Math.random()*n);

  // --- the march -----------------------------------------------------------------
  function begin(o,p){
    Object.assign(o,{final:true,boss:onigiri.index,name:"第十七炉",lives:0,site:null});
    ui.hud.classList.remove("final");
    settle(o,p);
  }
  // Every section is a new place, so nothing follows the hero into it.
  function settle(o,p){
    run.enemies=[];run.threats=[];run.waves=[];run.gems=[];o.debris=[];
    Object.assign(p,{x:0,y:0,railPush:null,evadeLeft:0,evadeCD:0,hurt:Math.max(p.hurt,2)});
    for(const dog of patrol(p))Object.assign(dog,{x:0,y:20});
    Object.assign(o,{count:0,zone:null,paddy:{t:0,next:6,beds:[],mower:null,bales:[],vents:[],chase:0}});
    chooseBeacon();
    announce("区間 "+(o.leg+1)+"/3　"+names[o.leg]+"　"+hints[o.leg],4);
    onigiri.loadTrack();updateHud();
  }
  // Called for the guard that chooseBeacon has just placed.
  function guard(o){
    const e=o.sentry;
    o.starred=true;
    e.hp=e.maxHp=Math.round(e.maxHp*4);
    Object.assign(e,{unit:[1,0,2][o.leg],ringIn:2.4});
    e.type={...e.type,size:26,name:guards[o.leg]};
    dress(e);
  }
  // The usual infantry in a harvest coat, tougher than anything above ground.
  function dress(e){
    e.hp=e.maxHp=Math.round(e.maxHp*2.1);e.tuning.damage*=1.25;
    if(e.type.sprite==="onigiri")return;
    const look=e.unit!=null?["bale","straw","pot"][e.unit]:["white","brown","black"][roll(3)];
    e.type={...e.type,paddy:look,ink:{white:rice,brown:"#d8ac6a",black:"#7d6796",bale:"#e3c06e",straw:"#d9b45a",pot:"#8fa3b5"}[look]};
  }
  const meals=[
    ["塩むすび","最大HP ＋80　HP全回復","#fffbe8",p=>{p.maxHp+=80}],
    ["梅むすび","全攻撃 ＋10%　HP全回復","#e0483c",(p,b)=>{b.meals[0]++}],
    ["昆布むすび","移動速度 ＋6%　HP全回復","#2f5a3c",(p,b)=>{b.meals[1]++}]
  ];
  function rest(o){
    const p=run.player,b=o.bag;
    b.meals??=[0,0];
    modal("loot","炊き出し　"+(o.leg+1)+" / 2","握り飯をひとつ選ぶ","効果は、おにぎりとの決戦まで続きます。\n次は「"+names[o.leg+1]+"」。");
    for(const [name,note,color,eat] of meals){
      const el=button("","march-item",()=>{
        if(mode!=="loot")return;
        eat(p,b);applyRelics();p.hp=p.maxHp;
        o.leg++;journalSector(o);
        settle(o,p);checkpoint();keep(o,o.leg);
        sample("loot");setMode("playing");updateHud();
      });
      const title=document.createElement("strong"),text=document.createElement("small");
      title.textContent=name;text.textContent=note;el.append(meal(color),title,text);ui.actions.append(el);
    }
    focusFirst(ui.actions.firstElementChild);
  }
  // The gate of the last section is the lid of the furnace.
  function arrive(o){
    keep(o,3);onigiri.loadTrack();
    saga.ignite();
  }
  // A place to come back to. "at" counts sections; three is the boss.
  function keep(o,at){
    const state=marchSnapshot(15,Math.min(2,at));
    state.hero.hp=state.hero.maxHp;
    o.camp={at,state};
    if(at&&!o.practice)saga.camp(o.camp);
  }

  // --- the three fields ------------------------------------------------------------
  const wound=(p,power)=>hurt(power,undefined,p);
  function crush(test){
    for(const e of [...run.enemies])if(e.hp>0&&!e.sentry&&!e.type.boss&&test(e))hitEnemy(e,e.maxHp,"blast");
  }
  function volley(e,count,speed){
    if(run.threats.length>150)return;
    const from=Math.random()*tau;
    for(let i=0;i<count;i++){
      addShot(e.x,e.y,from+i*tau/count,speed,15,"district",5);
      Object.assign(run.threats.at(-1),{ink:rice,life:3.6,piercing:true});
    }
    sample("rush",.07,.2,.7);
  }
  function tick(o,p,dt){
    const g=o.paddy;if(!g)return;
    g.t+=dt;
    const e=o.sentry;
    if(e.hp>0&&distance(e,p)<430&&(e.ringIn-=dt)<=0){e.ringIn=[3.2,2.9,2.6][o.leg];volley(e,[12,14,16][o.leg],150)}
    if(o.leg===0)plant(o,g,p,dt);else if(o.leg===1)mow(o,g,p,dt);else boil(o,g,p,dt);
  }
  // Seedlings ripen into archers unless somebody walks over them first.
  function plant(o,g,p,dt){
    if(!g.beds.length&&g.t>=g.next&&!o.open){
      const from=Math.random()*tau;g.trod=0;
      for(let i=0;i<5;i++){
        const a=from+i*tau/5,d=130+Math.random()*80;
        g.beds.push({x:fieldBound(p.x+Math.cos(a)*d,arena.x-40),y:fieldBound(p.y+Math.sin(a)*d,arena.y-40),t:0});
      }
      sample("rush",.08,.1,.5);
    }
    if(!g.beds.length)return;
    g.beds=g.beds.filter(b=>{
      b.t+=dt;
      if(b.t>.35&&p.hp>0&&distance(b,p)<34){
        g.trod++;p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.03);sample("chop",.12,.1,.7);
        for(let i=0;i<8;i++)run.particles.push({x:b.x,y:b.y,vx:Math.cos(i*tau/8)*90,vy:Math.sin(i*tau/8)*70-40,life:.45,color:i%2?"#8fbf5a":rice});
        if(g.trod===5){p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.1);announce("5つとも踏んだ　HP＋10%",1.6);sample("loot")}
        return false;
      }
      if(b.t<4.6)return true;
      if(marchRoom(o)>0&&reserveEnemySlots(1)){
        const n=run.enemies.length;spawnEnemy(1,180);
        if(run.enemies.length>n){
          const e=run.enemies.at(-1);o.spawned++;
          Object.assign(e,{x:b.x,y:b.y,unit:1,fire:.9});e.type={...e.type,size:15};e.hp=e.maxHp=Math.round(e.maxHp*2);dress(e);
          volley(e,8,135);
        }
      }
      return false;
    });
    if(!g.beds.length)g.next=g.t+5;
  }
  // The combine crosses the field on the hero's line, twice, and drops bales behind it.
  const swath=58,pace=640,warn=1.35;
  function mow(o,g,p,dt){
    if(!g.mower&&g.t>=g.next){
      const again=g.pass===1,flat=again?!g.flat:Math.random()<.5;
      g.flat=flat;g.pass=again?0:1;
      const side=Math.random()<.5?1:-1,line=flat?p.y:p.x;
      g.mower={flat,side,line:clamp(line,-(flat?arena.y:arena.x)+swath,(flat?arena.y:arena.x)-swath),t:0,drop:.35,hit:false,far:flat?arena.x:arena.y};
      sample("alarm",.1,.4,.8);
    }
    const m=g.mower;
    if(m){
      m.t+=dt;
      const run_=(m.t-warn)*pace-m.far-90;m.at=run_*m.side;
      if(m.t>warn){
        const near=e=>Math.abs((m.flat?e.y:e.x)-m.line)<swath&&Math.abs((m.flat?e.x:e.y)-m.at)<74;
        if(!m.hit&&p.hp>0&&near(p)&&hurt(p.maxHp*.42,undefined,p,false,true)){
          m.hit=true;p.evadeLeft=0;
          const away=Math.sign((m.flat?p.y:p.x)-m.line)||1,edge=m.flat?arena.y:arena.x;
          p.railPush={dx:m.flat?m.side*180:(Math.abs(m.line)>edge-300?-Math.sign(m.line):away)*230,dy:m.flat?(Math.abs(m.line)>edge-300?-Math.sign(m.line):away)*230:m.side*180,left:.42};
        }
        crush(near);
        if((m.drop-=dt)<=0&&Math.abs(m.at)<m.far-60){
          m.drop=.42;const w=g.bales.length%2?1:-1;
          g.bales.push({kind:"bale",x:m.flat?m.at-m.side*90:m.line,y:m.flat?m.line:m.at-m.side*90,vx:m.flat?0:w*150,vy:m.flat?w*150:0,t:0});
        }
        if(run_>m.far+120){g.mower=null;g.next=g.t+(g.pass?0:3.4)}
      }
    }
    g.bales=g.bales.filter(z=>{
      z.t+=dt;if(z.t>.4){z.x+=z.vx*dt;z.y+=z.vy*dt}
      if(z.t>.4&&p.hp>0&&Math.abs(p.x-z.x)<(z.vx?30:40)&&Math.abs(p.y-z.y)<(z.vx?40:30))wound(p,17);
      return z.t<3.2&&Math.abs(z.x)<arena.x&&Math.abs(z.y)<arena.y;
    });
  }
  // Steam follows the hero's steps, then closes a ring with one way out.
  const hot=.95;
  function boil(o,g,p,dt){
    if(g.t>=g.next){
      if(g.chase<6){
        g.vents.push({x:p.x,y:p.y,r:66,t:0});g.chase++;g.next=g.t+.44;
      }else{
        const door=roll(8);
        for(let i=0;i<8;i++)if(i!==door)g.vents.push({x:p.x+Math.cos(i*tau/8)*150,y:p.y+Math.sin(i*tau/8)*150,r:60,t:-.15});
        g.vents.push({x:p.x,y:p.y,r:70,t:-.75});
        g.chase=0;g.next=g.t+3.2;
      }
      sample("click",.05,.05,.6);
    }
    g.vents=g.vents.filter(v=>{
      const before=v.t;v.t+=dt;
      if(before<hot&&v.t>=hot){sample("rush",.1,.12,.6);crush(e=>squaredGap(e,v)<v.r*v.r)}
      if(v.t>=hot&&v.t<hot+.4&&p.hp>0&&squaredGap(p,v)<(v.r-4)**2)wound(p,19);
      return v.t<hot+.6;
    });
  }

  // --- drawing -----------------------------------------------------------------------
  function sheet(w,h,paint){
    const c=document.createElement("canvas");c.width=w;c.height=h;
    const g=c.getContext("2d");paint((x,y,u,v,color)=>{g.fillStyle=color;g.fillRect(x,y,u,v)},g);return c;
  }
  const bin={};
  const once=(key,make)=>bin[key]??=make();
  // Small harvest soldiers, two steps each.
  function body(look,step){
    return once(look+step,()=>{
      if(look==="bale")return sheet(26,24,b=>{
        b(5,20-step,4,4,"#1b1118");b(16,19+step,4,4,"#1b1118");
        b(1,3,24,17,"#1b1118");b(2,4,22,15,"#c49a4a");b(2,4,22,4,"#e8c878");b(2,16,22,3,"#8f6a2f");
        for(const y of [10,13])b(3,y,20,1,"#a67c38");
        for(const x of [5,18]){b(x,3,3,17,"#f2dc9c");b(x+2,3,1,17,"#8f6a2f")}
        b(9,9,3,4,"#1b1118");b(15,9,3,4,"#1b1118");b(10,10,1,1,"#ff7a4d");b(16,10,1,1,"#ff7a4d");
        b(0,1,8,3,"#b6332b");b(18,1,8,3,"#b6332b");
      });
      if(look==="straw")return sheet(26,30,b=>{
        b(12,16,3,13,"#5b3b22");b(12,16,1,13,"#8a5d34");
        b(1,12+step,24,3,"#1b1118");b(2,12+step,22,2,"#8a5d34");for(const x of [0,22]){b(x,11+step,4,5,"#e3c06e");b(x+1,15+step,1,3,"#c49a4a")}
        b(7,11,13,11,"#1b1118");b(8,12,11,9,"#7c2a26");b(8,12,11,2,"#a83c32");b(12,14,3,3,"#ffd34f");
        for(let x=7;x<20;x+=2)b(x,21,1,3+x%3,"#e3c06e");
        b(8,4,11,8,"#1b1118");b(9,5,9,6,"#f2dc9c");b(10,7,2,2,"#1b1118");b(15,7,2,2,"#1b1118");b(12,10,4,1,"#8a5d34");
        b(4,4,19,2,"#1b1118");b(5,3,17,2,"#c49a4a");b(9,0,9,3,"#e3c06e");b(9,2,9,1,"#b6332b");
      });
      if(look==="pot")return sheet(28,28,b=>{
        b(6,24-step,5,4,"#10131c");b(17,23+step,5,4,"#10131c");
        b(2,9,24,15,"#10131c");b(3,10,22,13,"#46525f");b(3,10,22,3,"#8fa3b5");b(3,20,22,3,"#2d3742");b(5,13,2,7,"#6f8192");
        b(0,12,3,4,"#8fa3b5");b(25,12,3,4,"#8fa3b5");
        b(1,6,26,4,"#10131c");b(2,6,24,3,"#8a5d34");b(2,6,24,1,"#c98645");b(11,2,6,4,"#10131c");b(12,3,4,3,"#c98645");
        b(8,14,3,3,"#ffb04d");b(17,14,3,3,"#ffb04d");b(11,19,6,1,"#ff7a4d");
      });
      const [skin,dark,light]={white:["#f4efe0","#b9b2a4","#ffffff"],brown:["#d8ac6a","#8f6a3a","#f0cf94"],black:["#6b5784","#3a2c4e","#9a83b8"]}[look];
      return sheet(16,20,b=>{
        b(4,16-step,3,4,"#1b1118");b(9,15+step,3,4,"#1b1118");
        b(4,1,8,1,"#1b1118");b(2,3,12,12,"#1b1118");b(3,2,10,14,"#1b1118");
        b(3,4,10,10,skin);b(4,2,8,13,skin);b(4,3,3,8,light);b(10,8,3,6,dark);b(5,14,6,1,dark);b(11,2,2,2,"#e3c06e");
        b(5,7,2,3,"#1b1118");b(9,7,2,3,"#1b1118");b(3,5,10,1,"#b6332b");b(1,10+step,2,3,"#1b1118");b(13,11-step,2,3,"#1b1118");
      });
    });
  }
  function drawMob(e,time){
    const look=e.type.paddy,step=Math.floor(time*6+e.x*.03)&1;
    let art=body(look,step);
    if(e.hit>0)art=once(look+step+"hit",()=>flashSprite(body(look,step),"#fff9e4b0"));
    const k=e.type.size/(e.unit!=null?9.5:7),w=art.width*k,h=art.height*k,lean=e.wind>0?Math.round(Math.sin(time*50)*2):0;
    ctx.fillStyle="#0a0f1e90";ctx.fillRect(Math.round(e.x-w*.4),Math.round(e.y+e.type.size-3),Math.round(w*.8),6);
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(art,Math.round(e.x-w/2)+lean,Math.round(e.y+e.type.size-h),Math.round(w),Math.round(h));ctx.restore();
  }
  function meal(color){
    return sheet(22,22,b=>{
      for(let y=0;y<16;y++){const w=4+Math.round(y*.95);b(11-Math.ceil(w/2)-1,3+y,w+2,1,"#1b1118");b(11-Math.ceil(w/2),3+y,w,1,y<5?"#ffffff":"#f4efe0")}
      b(2,19,18,1,"#1b1118");b(7,12,8,7,"#17251d");b(8,13,1,5,"#2f4a3a");b(9,7,4,3,color);
    });
  }
  // Each ground is one repeating tile, 512 world units wide.
  function tile(leg){
    return once("floor"+leg,()=>sheet(256,256,(b,g)=>{
      let seed=29+leg*97;const r=n=>(seed=seed*16807%2147483647)%n;
      if(leg===0){
        b(0,0,256,256,"#14283a");
        for(let i=0;i<170;i++)b(r(256),r(256),8+r(30),1+i%2,["#183145","#112335","#1f4054"][i%3]);
        for(let y=14;y<256;y+=26)for(let x=14;x<256;x+=26){
          const u=x+r(5)-2,v=y+r(5)-2;b(u-4,v+2,9,2,"#0f1f2e");b(u,v-7,1,9,"#5a7d4a");b(u-2,v-4,1,6,"#3f5e45");b(u+2,v-6,1,8,"#4d6e45");b(u+2,v-8,2,3,"#c9a544");b(u-3,v-5,1,2,"#c9a544");
        }
        // Mud ridges divide the water.
        for(const [x,y,w,h] of [[0,0,256,9],[0,0,9,256],[128,9,8,120],[9,126,247,8]]){
          b(x,y,w,h,"#2b2018");b(x+1,y+1,w-2,h-3,"#4c3826");for(let i=0;i<w*h/60;i++)b(x+1+r(Math.max(1,w-4)),y+1+r(Math.max(1,h-4)),2,1,i%3?"#60482f":"#6f8a45");
        }
      }else if(leg===1){
        b(0,0,256,256,"#3d2e1c");
        for(let y=0;y<256;y+=8){b(0,y,256,1,"#2f2316");for(let i=0;i<26;i++)b(r(256),y+2+r(5),3+r(9),1,["#6b5128","#8a6a34","#57421f"][i%3])}
        for(let i=0;i<120;i++){const x=r(256),y=r(256);b(x,y-3,1,4,"#b38b43");b(x+1,y-2,1,3,"#8a6a34")}
        // Loading rails and stacked sacks of the collective farm.
        for(const y of [60,72]){b(0,y,256,3,"#1a1a22");b(0,y,256,1,"#6d7883")}
        for(let x=0;x<256;x+=16)b(x,56,6,24,"#24190f");
        for(const [x,y] of [[30,150],[52,150],[41,138],[190,196],[212,196]]){b(x,y,20,13,"#1b1118");b(x+1,y+1,18,11,"#b9a67c");b(x+1,y+1,18,3,"#d9c79c");b(x+7,y+4,6,5,"#8e2a24")}
      }else{
        b(0,0,256,256,"#1d1c26");
        for(let y=0;y<256;y+=64)for(let x=0;x<256;x+=64){
          b(x,y,64,64,"#12121a");b(x+1,y+1,62,62,(x+y)/64%2?"#2b2a36":"#262530");b(x+1,y+1,62,2,"#3a3946");
          for(const [u,v] of [[5,5],[57,5],[5,57],[57,57]]){b(x+u,y+v,3,3,"#0d0d13");b(x+u,y+v,2,1,"#6d6a78")}
        }
        // Fire shows through the grates.
        for(const [x,y] of [[64,0],[192,128]])for(let i=0;i<7;i++){b(x+10,y+9+i*7,44,4,"#0d0d13");b(x+10,y+10+i*7,44,2,i%2?"#a83a1c":"#d9682a")}
        for(let i=0;i<60;i++)b(r(256),r(256),4+r(9),1,"#36303a");
        b(0,190,256,3,"#5c1f1c");b(0,190,256,1,"#93302a");
      }
    }));
  }
  function floor(left,top,w,h){
    const leg=run.op.leg,art=tile(leg);
    ctx.save();ctx.imageSmoothingEnabled=false;
    for(let x=Math.floor(left/512)*512;x<left+w;x+=512)for(let y=Math.floor(top/512)*512;y<top+h;y+=512)ctx.drawImage(art,x,y,512,512);
    ctx.beginPath();ctx.rect(left,top,w,h);ctx.rect(arena.x,-arena.y,-2*arena.x,2*arena.y);ctx.fillStyle="#070a14e0";ctx.fill("evenodd");
    ctx.strokeStyle="#3b2413";ctx.lineWidth=14;ctx.strokeRect(-arena.x,-arena.y,2*arena.x,2*arena.y);
    ctx.strokeStyle=["#8fae5a","#e6ac65","#d9682a"][leg];ctx.lineWidth=4;ctx.strokeRect(-arena.x,-arena.y,2*arena.x,2*arena.y);
    ctx.restore();
  }
  function dashes(x,y,w,h){
    ctx.fillStyle="#ff7a4d";
    for(let u=0;u<w;u+=26){ctx.fillRect(x+u,y,14,3);ctx.fillRect(x+u,y+h-3,14,3)}
    for(let v=0;v<h;v+=26){ctx.fillRect(x,y+v,3,14);ctx.fillRect(x+w-3,y+v,3,14)}
  }
  // Everything the field does to the hero, painted under the soldiers.
  function marks(o){
    const g=o.paddy;if(!g||run.finalBattle)return;
    ctx.save();ctx.imageSmoothingEnabled=false;
    for(const b of g.beds){
      const x=Math.round(b.x),y=Math.round(b.y),k=b.t/4.6,h=8+Math.round(22*k);
      ctx.fillStyle="#0f1f2e";ctx.fillRect(x-24,y-3,48,14);
      for(let i=-2;i<=2;i++){
        ctx.fillStyle=k<.55?"#7fae55":"#c49a3c";ctx.fillRect(x+i*9-1,y+6-h-(i&1)*4,3,h);
        ctx.fillStyle=k<.55?"#a9d676":"#ffdf7a";ctx.fillRect(x+i*9+1,y+4-h-(i&1)*4,4,k<.55?3:8);
      }
    }
    const m=g.mower;
    if(m){
      const long=2*m.far,box=m.flat?[-m.far,m.line-swath,long,2*swath]:[m.line-swath,-m.far,2*swath,long];
      if(m.t<warn+.25){
        ctx.globalAlpha=.16+.08*Math.sin(m.t*18);ctx.fillStyle="#ff7a4d";ctx.fillRect(...box);ctx.globalAlpha=.9;dashes(...box);
        for(let u=-m.far+(m.t*260)%90;u<m.far;u+=90)for(let j=0;j<4;j++){const s=u*m.side-j*6*m.side;for(const w of [-1,1])m.flat?ctx.fillRect(s-3,m.line+w*j*6-3,6,6):ctx.fillRect(m.line+w*j*6-3,s-3,6,6)}
        ctx.globalAlpha=1;
      }
    }
    for(const v of g.vents){
      if(v.t<hot)continue;
      const x=Math.round(v.x),y=Math.round(v.y);
      const u=(v.t-hot)/.6;
      ctx.globalAlpha=.8*(1-u);ctx.fillStyle="#ffe9b0";ctx.beginPath();ctx.arc(x,y,v.r,0,tau);ctx.fill();
      for(let i=0;i<9;i++){const w=20+Math.round(18*u)+i%3*5;ctx.fillStyle=i%2?"#ffffff":"#dfe6ea";ctx.fillRect(Math.round(x+Math.sin(i*2.4)*v.r*.55-w/2),Math.round(y-u*120-i*15*Math.min(1,u*4)),w,w-6)}
      ctx.globalAlpha=1;
    }
    ctx.restore();
  }
  // Warnings again, thin, above the crowd.
  function signs(o){
    const g=o.paddy;if(!g)return;
    ctx.save();ctx.imageSmoothingEnabled=false;
    for(const b of g.beds){
      const x=Math.round(b.x),y=Math.round(b.y),late=b.t>3.3;
      pixelRing(x,y+2,34,late&&Math.sin(b.t*26)>0?"#ff7a4d":"#a9f07a",3);
      ctx.fillStyle="#10131c";ctx.fillRect(x-23,y+20,46,8);ctx.fillStyle=late?"#ff7a4d":"#a9f07a";ctx.fillRect(x-21,y+22,Math.round(42*(1-b.t/4.6)),4);
    }
    for(const v of g.vents)if(v.t>0&&v.t<hot){ctx.globalAlpha=.12+.2*v.t/hot;ctx.fillStyle="#ff7a4d";ctx.beginPath();ctx.arc(v.x,v.y,v.r*v.t/hot,0,tau);ctx.fill();ctx.globalAlpha=1;pixelRing(Math.round(v.x),Math.round(v.y),v.r,"#ff7a4d",3)}
    const m=g.mower;
    if(m){
      if(m.t<warn){ctx.globalAlpha=.85;m.flat?dashes(-m.far,m.line-swath,2*m.far,2*swath):dashes(m.line-swath,-m.far,2*swath,2*m.far);ctx.globalAlpha=1}
      if(m.t>warn-.2)combine(m);
    }
    for(const z of g.bales)onigiri.bale(z);
    ctx.restore();
  }
  function combine(m){
    const art=once("combine",()=>sheet(72,60,b=>{
      // Seen from above, driving to the right.
      b(2,6,46,48,"#120d14");b(4,8,42,44,"#9c2b25");b(4,8,42,6,"#c8483c");b(4,44,42,8,"#6d1c1a");
      b(8,18,18,24,"#1b1118");b(9,19,16,22,"#e3c06e");for(let i=0;i<9;i++)b(10+i*7%14,20+i*5%19,3,2,"#fff3c8");
      b(30,20,13,20,"#1b1118");b(31,21,11,18,"#8fc4d8");b(31,21,11,5,"#d3eef5");
      for(const y of [1,51])for(const x of [6,32]){b(x,y,13,8,"#0b0b10");b(x+2,y+2,9,2,"#3a3a46")}
      b(48,0,20,60,"#120d14");b(50,2,10,56,"#c98645");b(50,2,3,56,"#f0b36c");
      b(15,46,3,3,"#ffd34f");b(13,48,7,1,"#ffd34f");
    }));
    const spin=Math.floor(run.t*22)%3;
    ctx.save();ctx.translate(Math.round(m.flat?m.at:m.line),Math.round(m.flat?m.line:m.at));ctx.rotate(m.flat?(m.side>0?0:Math.PI):m.side*Math.PI/2);
    ctx.drawImage(art,-76,-60,144,120);
    for(let y=-58;y<58;y+=12){ctx.fillStyle=(y/12+spin&1)?"#dfe6ea":"#77838e";ctx.fillRect(48+spin*4,y,16,8)}
    ctx.restore();
    if(m.t>warn)for(let i=0;i<4;i++){
      const u=(run.t*3+i/4)%1,d=80+u*70,s=(i%2?1:-1)*(10+u*34);ctx.globalAlpha=1-u;ctx.fillStyle=i%2?"#e3c06e":rice;
      ctx.fillRect(Math.round(m.flat?m.at-m.side*d:m.line+s),Math.round(m.flat?m.line+s:m.at-m.side*d),7,5);ctx.globalAlpha=1;
    }
  }
  // A field kitchen between sections; the great lid at the end.
  function beacon(b,o,t){
    const last=o.leg===2,art=once(last?"cauldron":"kitchen",()=>sheet(56,46,q=>{
      q(6,40,8,6,"#10131c");q(42,40,8,6,"#10131c");q(2,18,52,24,"#10131c");q(4,20,48,20,last?"#3a3f4b":"#46525f");q(4,20,48,4,"#8fa3b5");q(4,35,48,5,"#262c36");q(8,25,3,9,"#6f8192");
      q(0,23,4,7,"#8fa3b5");q(52,23,4,7,"#8fa3b5");q(18,25,20,12,"#10131c");q(19,26,18,10,last?"#8e2a24":"#7a4a1c");
      for(const [x,y,w,h] of last?[[22,28,3,1],[23,28,1,6],[22,33,3,1],[28,28,5,1],[32,28,1,3],[30,31,2,3]]:[[24,29,8,1],[26,31,4,1],[24,33,8,1]])q(x,y,w,h,"#ffd34f");
    })),lid=once("lid",()=>sheet(56,16,q=>{q(1,8,54,7,"#10131c");q(2,9,52,5,"#8a5d34");q(2,9,52,2,"#c98645");q(20,2,16,7,"#10131c");q(22,3,12,6,"#c98645")}));
    const k=last?3:2,w=56*k,lift=o.open?Math.round(12+4*Math.sin(t*4)):0;
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(Math.round(b.x),Math.round(b.y));
    if(o.open){ctx.fillStyle="#ffb85a";ctx.globalAlpha=.22+.08*Math.sin(t*5);ctx.beginPath();ctx.arc(0,0,60+10*k,0,tau);ctx.fill();ctx.globalAlpha=1}
    ctx.drawImage(art,-w/2,-30*k,w,46*k);
    if(o.open){ctx.fillStyle="#ffd98a";ctx.fillRect(-w/2+3*k,-13*k,w-6*k,2*k)}
    ctx.drawImage(lid,-w/2,-26*k-lift,w,16*k);
    for(let i=0;i<(o.open?9:4);i++){const u=(t*.5+i*.31)%1,s=8+Math.round(u*14);ctx.globalAlpha=.5*(1-u);ctx.fillStyle="#fffdf4";ctx.fillRect(Math.round(Math.sin(i*2.7+t)*w*.3-s/2),Math.round(-22*k-lift-u*70),s,s-2)}
    ctx.restore();
  }
  const place=o=>run.finalBattle?"最終兵器":"区間 "+(o.leg+1)+"/3　"+names[o.leg];
  const hint=o=>run.finalBattle?"おにぎりの攻撃を避けきる":hints[o.leg];
  return {names,guards,hint,quota:leg=>quotas[leg],limit:o=>o.open?30:crowd[o.leg],signs,begin,guard,dress,rest,arrive,keep,tick,floor,marks,beacon,drawMob,place};
})();
