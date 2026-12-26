"use strict";
// EX MODE forms of three bosses: the quiz dragon, the emperor and the joined dragons.
// Their older moves keep running. This file decides when a new move takes a turn,
// and hands the shapes to bossArts, which warns on the floor before anything hurts.
// Everything kept in `run` is plain data, so a suspended battle resumes as it was.
const overlord=(()=>{
  const {PI,cos,sin,atan2,hypot,random,floor,round,max,min,abs}=Math,tau=PI*2;
  const pick=n=>floor(random()*n),aim=(a,b)=>atan2(b.y-a.y,b.x-a.x);
  const at=(q,a,d)=>({x:q.x+cos(a)*d,y:q.y+sin(a)*d});
  const kinds={12:"sovereign",18:"fusion",19:"intelli"};
  const mark=index=>run.ex?kinds[index]:undefined;
  const heroes=()=>[run.player,run.partner].filter(h=>h?.hp>0);
  const add=(e,k,x,y,delay,more)=>bossArts.add(e.over+"Ex",k,x,y,delay,more);
  const lane=(e,q,a,delay,r,more)=>add(e,"beam",q.x-cos(a)*620,q.y-sin(a)*620,delay,{a,len:1240,r,dmg:18,...more});

  // The pictures are sealed like every other face and only open after entry.
  // Until they arrive the bosses wear their usual look.
  const picture=name=>enemyArt[name+"Ex"]?.image||enemyArt[name]?.image;
  async function unlock(secrets){
    const art=enemyArt;
    try{
      if(typeof sealedExArt==="undefined")await loadLocal("ex-art.js?v=1");
      const raw=await openSealed(sealedExArt,secrets);
      if(!raw)return;
      const size=new DataView(raw).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,size)));
      await Promise.all(Object.entries(head).map(async([id,{at,len,crop}])=>{
        const image=new Image(),url=URL.createObjectURL(new Blob([new Uint8Array(raw,4+size+at,len)],{type:"image/webp"}));
        try{image.src=url;await image.decode();art[id]={image,crop}}finally{URL.revokeObjectURL(url)}
      }));
    }catch{}
  }

  // ---- The quiz dragon -------------------------------------------------------
  // A question always holds ？ where the answer goes.
  const questions=[
    ()=>{const a=6+pick(13),b=3+pick(7);return [a+"×"+b+"＝？",a*b,[a*b+b,a*b-a,a*b+10,a*b-b]]},
    ()=>{const n=11+pick(9);return [n+"の2乗＝？",n*n,[(n-1)**2,(n+1)**2,n*n+10,n*n-n]]},
    ()=>{const x=2+pick(9),a=2+pick(6),b=3+pick(15);return [a+"x＋"+b+"＝"+(a*x+b)+"　x＝？",x,[x+1,x-1,x+2]]},
    ()=>{const n=5+pick(6);return ["2の"+n+"乗＝？",2**n,[2**(n-1),2**(n+1),2*n]]},
    ()=>{const n=5+pick(6);return [n+"角形の内角の和＝？度",(n-2)*180,[(n-1)*180,(n-3)*180,n*180]]},
    ()=>{const p=(2+pick(9))*100,d=2+pick(4);return [p+"円の"+d+"割引＝？円",p*(10-d)/10,[p*d/10,p*(11-d)/10,p*(9-d)/10]]},
    ()=>{const digits="31415926535",n=4+pick(6),v=+digits[n];return ["円周率 3."+digits.slice(1,n)+"？",v,[(v+3)%10,(v+5)%10,(v+8)%10]]},
    ()=>{const s=1+pick(5);return [[s,s+1,2*s+1,3*s+2,5*s+3].join("、")+"、？",8*s+5,[8*s+4,7*s+5,9*s+5]]},
    ()=>{const s=1+pick(4),r=2+pick(2);return [[s,s*r,s*r*r,s*r**3].join("、")+"、？",s*r**4,[s*r**3+s,s*r**4-r,s*r**4+s*r]]}
  ];
  function ask(){
    const [text,answer,near]=questions[pick(questions.length)](),wrong=[];
    while(wrong.length<2){const v=near.splice(pick(near.length),1)[0]??answer+3+wrong.length*4;if(v!==answer&&v>=0&&!wrong.includes(v))wrong.push(v)}
    return {text,answer,wrong};
  }
  function quiz(e,p){
    const s=run.exam,{text,answer,wrong}=ask(),right=pick(3);
    // Nothing else may fly while the hero is reading.
    s.pi=[];s.blocks=[];s.rows=[];bossArts.clear();run.threats=[];
    const options=[wrong[0],wrong[1]];options.splice(right,0,answer);
    const limit=e.enraged?5:6;
    e.deed={kind:"quiz",t:-limit,limit,text,right,x:p.x,y:p.y,
      options:options.map((value,i)=>({value,...at(p,PI/2+(i-1)*-2.1,122)}))};
    announce("超難問　正しい答えの上に立て",1.6);sample("open",.2);
  }
  const quizZone=54;
  function tickQuiz(e,dt){
    const d=e.deed,step=min(1,dt*3);
    e.hit-=dt;d.t+=dt;
    if(d.shown){if(d.t>=.55){e.deed=null;e.fire=.9}return}
    e.x+=(d.x-e.x)*step;e.y+=(d.y-292-e.y)*step;
    if(d.t<0)return;
    d.shown=true;d.t=0;
    let solved=false;
    for(const h of heroes()){
      const choice=d.options.findIndex(o=>distance(o,h)<quizZone);
      if(choice===d.right)solved=true;
      else hurt(choice<0?20:26,undefined,h,true);
    }
    d.solved=solved;
    if(solved){
      strike(e,.045);e.daze=e.enraged?2.6:3.2;
      announce("正解　論破した。今がチャンス",1.8);sample("win",.2);
    }else{announce("不正解　答えは "+d.options[d.right].value,1.8);sample("boom",.18)}
  }
  // Damage that answers one of the boss's own moves. It never lands the last blow.
  function strike(e,part){
    const amount=min(e.maxHp*part,e.hp-1);
    if(amount<=0)return;
    e.hp-=amount;e.hit=.11;showDamage(e,amount,"critical");
  }
  // Walls of blocks sweep the field. Walking through the gap clears the line.
  const cell=40;
  function rows(e,p){
    const s=run.exam,vertical=random()<.5,sign=random()<.5?-1:1,n=e.enraged?4:3;
    s.rows??=[];
    let hole=round((random()*240-120)/cell);
    for(let i=0;i<n;i++){
      s.rows.push({x:p.x,y:p.y,vertical,sign,hole,wide:e.enraged?1.5:2,t:-1.3-i*1.2,v:e.enraged?265:235,far:min(470,(vertical?height:width)/2+45),n:i,of:n});
      hole=clamp(hole+[-3,-2,2,3][pick(4)],-6,6);
    }
    announce("せり上がり　すき間を通れば列が消える",1.4);sample("rail",.15);
  }
  const rowPlace=(r,t=r.t)=>r.sign*(max(0,t)*r.v-r.far);
  function tickRows(e,dt){
    const s=run.exam;
    if(!s.rows?.length)return;
    for(const r of s.rows){
      const before=rowPlace(r);r.t+=dt;
      if(r.gone){r.gone+=dt;continue}
      if(r.t<0)continue;
      const now=rowPlace(r),lo=min(before,now)-cell/2-8,hi=max(before,now)+cell/2+8;
      for(const h of heroes()){
        const along=r.vertical?h.y-r.y:h.x-r.x,across=r.vertical?h.x-r.x:h.y-r.y,open=abs(across-r.hole*cell)<r.wide*cell-4;
        if(along<lo||along>hi)continue;
        if(!open)hurt(18,undefined,h,true);
        else if((now-along)*r.sign>=0){
          r.gone=.001;s.lines=(s.lines||0)+1;sample("level",.13,.05,1+r.n*.12);
          if(e?.hp>1)strike(e,.012);
          if(s.lines===r.of)announce(["","","","トリプル","テトリス"][r.of]+"　全列そろえて送り返した",1.6);
        }
      }
    }
    s.rows=s.rows.filter(r=>r.gone?r.gone<.4:r.t*r.v<r.far*2);
    if(!s.rows.length)s.lines=0;
  }
  function tickIntelliEx(e,p,dt){
    tickRows(e,dt);
    if(e.deed){tickQuiz(e,dt);return true}
    if(e.fire>dt)return false;
    const n=e.step=(e.step??-1)+1;
    if(n%5===2){rows(e,p);e.fire=e.enraged?2.5:3;e.phase+=e.phase%2;return true}
    if(n%5===4){quiz(e,p);return true}
    return false;
  }
  // The final paper: true or false, up to three in a row. Every mistake costs a revival,
  // each retake is one question shorter, and the third one always ends the fight.
  function sayThis(s){
    const {text,answer,wrong}=ask(),f=s.final;
    f.truth=random()<.5;f.text=text.replace("？",f.truth?answer:wrong[0]);f.answer=text.replace("？",answer);
  }
  function examStart(e){
    const s=run.exam,take=s.takes=(s.takes||0)+1;
    bossArts.clear();e.deed=null;e.daze=0;s.rows=[];s.blocks=[];
    s.final={take,total:4-take,n:1,wrong:0};sayThis(s);
  }
  // Called whenever the clock on the current question runs out.
  function grade(e){
    const s=run.exam,f=s.final;
    if(!f.shown){
      let ok=true;
      for(const h of heroes()){const side=answerZone(h,s);if(!side)h.hp*=.5;if(side!==(f.truth?-1:1))ok=false}
      f.shown=ok?"right":"wrong";if(!ok)f.wrong++;
      s.question=1.1;sample(ok?"level":"boom",.17);return;
    }
    if(f.n<f.total){f.n++;f.shown=null;sayThis(s);s.question=5.5;return}
    delete s.question;delete s.final;
    if(f.wrong&&f.take<3){
      e.hp=e.maxHp*(.1+.1*f.wrong);e.fire=1.6;
      announce("追試決定　"+f.wrong+"問まちがいで復活",2);sample("boom",.17);
    }else{
      e.hp=0;run.exam=null;releaseGems();announce(f.wrong?"補習終了　インテリズミEX撃破":"満点　インテリズミEX撃破");
    }
    updateHud();
  }

  // ---- The emperor -----------------------------------------------------------
  const reign=[0,3,5,1,7,4,6,2];
  const order=e=>reign[e.phase++%reign.length];
  const pieces=["rook","bishop","knight","rook","bishop","queen","knight"];
  function begin(e,stage){
    const p=leadHero(),fury=e.hp<=e.maxHp*.5;
    const c=e.cast={stage,age:0,count:0,aim:aim(e,p),fury,marks:[],duration:1};
    if(stage===5){c.leaps=fury?3:2;leap(e,p);announce("赤星、落つ",1.2)}
    if(stage===6){
      c.duration=3.5;
      add(e,"disc",e.x,e.y,2.75,{r:215,dmg:26,early:true});
      announce("玉座の重力",1.2);sample("rail",.18);
    }
    if(stage===7){c.moves=fury?7:4;c.duration=.7+c.moves*.62;announce("御前試合　盤上の帝王",1.3)}
  }
  function leap(e,p){Object.assign(e.cast,{t:0,x:e.x,y:e.y,tx:p.x,ty:p.y,locked:false});sample("rush",.19)}
  const leapLock=.85,leapLand=1.5;
  function tickLeap(e,p,dt){
    const c=e.cast;
    c.t+=dt;c.age=0;
    if(!c.locked){
      // The shadow follows the hero, then stops so it can be left behind.
      const k=min(1,dt*7);c.tx+=(p.x-c.tx)*k;c.ty+=(p.y-c.ty)*k;
      if(c.t>=leapLock){
        c.locked=true;
        const wait=leapLand-leapLock,gap=random()*tau;
        add(e,"disc",c.tx,c.ty,wait,{r:112,dmg:26});
        add(e,"ring",c.tx,c.ty,wait+.05,{gap,wide:.62,speed:310,from:40,life:1.7,dmg:17});
        for(let i=0;i<5;i++){const q=at({x:c.tx,y:c.ty},gap+PI/5+i*tau/5,165);add(e,"disc",q.x,q.y,wait+.3,{r:30,life:2.1,art:"pool",dmg:12})}
      }
    }
    const u=clamp(c.t/leapLand,0,1),go=awakenEase(u/.7);
    e.x=fieldBound(c.x+(c.tx-c.x)*go,arena.x);e.y=fieldBound(c.y+(c.ty-c.y)*go,arena.y);
    c.lift=c.t<leapLand?330*sin(PI*min(1,u<.5?u:.5+(u-.5)**3*4)):0;
    if(c.t<leapLand||c.landed)return c.landed&&c.t>leapLand+.3&&next(e,p);
    c.landed=true;sample("boom",.24,.1,.7);
  }
  function next(e,p){
    const c=e.cast;c.landed=false;
    if(--c.leaps>0)return leap(e,p);
    // The last landing leaves the crown stuck in the ground.
    e.cast=null;e.daze=1.8;e.fire=.6;
  }
  function dropPiece(e,p){
    const c=e.cast,type=pieces[c.count%pieces.length],a=pick(4)*PI/2,delay=1.02;
    // Every piece lands where its own rule of movement already threatens the hero.
    const q=type==="bishop"?at(p,a+PI/4,125):type==="knight"?{x:p.x+cos(a)*88+sin(a)*176,y:p.y+sin(a)*88-cos(a)*176}:at(p,a,type==="queen"?150:125);
    props().push({kind:"piece",type,x:q.x,y:q.y,t:0,life:delay+.45,delay});
    if(type==="knight"){
      for(const [i,j] of [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]])add(e,"disc",q.x+i*88,q.y+j*88,delay,{r:44,dmg:17});
    }else for(const b of type==="rook"?[0,PI/2]:type==="bishop"?[PI/4,-PI/4]:[0,PI/4,PI/2,-PI/4])lane(e,q,b,delay+(type==="queen"?.2:0),type==="queen"?17:21);
    sample("chop",.12,.05,.8);
  }
  function tickMoon(e,p,dt){
    const m=e.moon??=(announce("第二の赤星",1.4),{a:-PI/2,cd:1.6});
    m.a+=dt*.85;
    if((m.cd-=dt)>0||e.cast?.stage>=5||e.daze>0)return;
    m.cd=2.7;m.shots=(m.shots||0)+1;
    const q=moonAt(e),a=aim(q,p);
    for(let i=0;i<5;i++)add(e,"shot",q.x,q.y,a+i*tau/5+(m.shots%2?0:PI/5),.6,{a:a+i*tau/5+(m.shots%2?0:PI/5),v:205,r:11,life:2.6,dmg:13});
  }
  const moonAt=e=>at(e,e.moon.a,205);
  function tickSovereignEx(e,p,dt){
    if(e.enraged)tickMoon(e,p,dt);
    const c=e.cast;
    if(!(c?.stage>=5))return false;
    e.hit-=dt;c.age+=dt;
    if(c.stage===5){tickLeap(e,p,dt);return true}
    if(c.stage===6&&c.age<2.75){
      for(const h of heroes()){
        const d=distance(h,e),a=aim(h,e);
        if(d>46&&d<760){h.x=fieldBound(h.x+cos(a)*92*dt,arena.x);h.y=fieldBound(h.y+sin(a)*92*dt,arena.y)}
      }
      if(c.count<3&&c.age>=.35+c.count*.62){
        const turn=random()*tau;
        for(let i=0;i<9;i++){const a=turn+i*tau/11;const q=at(e,a,430);add(e,"shot",q.x,q.y,.6,{a:a+PI,v:210,r:11,life:1.9,dmg:13})}
        c.count++;
      }
    }
    if(c.stage===7&&c.count<c.moves&&c.age>=c.count*.62){dropPiece(e,p);c.count++}
    if(c.age>=c.duration){
      const heavy=c.stage===6;
      e.cast=null;e.fire=c.fury?.8:1.2;if(heavy)e.daze=1.3;
    }
    return true;
  }

  // ---- The three dragons -----------------------------------------------------
  const willNames=["吉永の突進","布施の光線","泉の波紋"];
  // A fallen dragon leaves its move, and part of its strength, to those still flying.
  function inherit(dead){
    const heirs=run.enemies.filter(e=>e.role<3&&e.hp>0);
    if(dead.over!=="fusion"||!heirs.length)return;
    for(const e of heirs){
      e.legacy=[...new Set([...e.legacy||[],...dead.legacy||[],dead.role])];
      e.hp=min(e.maxHp,e.hp+e.maxHp*.15);
      props().push({kind:"will",role:dead.role,x:dead.x,y:dead.y,tx:e.x,ty:e.y,t:0,life:1});
    }
    announce("結合伝承　"+willNames[dead.role]+"を受け継いだ",1.9);
  }
  function echo(e){
    const p=closestHero(e);
    for(const [i,role] of (e.legacy||[]).entries()){
      const delay=.85+i*.5,a=aim(e,p);
      if(role===0)for(const s of [-1,0,1])add(e,"beam",e.x-sin(a)*s*46,e.y+cos(a)*s*46,delay+abs(s)*.14,{a,len:560,r:15,dmg:15});
      if(role===1)for(const s of [-.24,.24])add(e,"beam",e.x,e.y,delay,{a:a+s,len:1100,r:16,dmg:16});
      if(role===2)add(e,"ring",e.x,e.y,delay,{gap:a+(random()<.5?.6:-.6),wide:.55,speed:340,dmg:15});
    }
  }
  function tickTrine(dt){
    const w=run.wyrms;
    if(!w||w.fused||w.merge!=null)return;
    const pack=run.enemies.filter(e=>e.role<3&&e.hp>0&&e.over);
    if(pack.length<2)return;
    if((w.trine=(w.trine??6)-dt)>0)return;
    w.trine=pack.length===3?8.5:7;
    announce("三位一体　竜と竜を結ぶ線",1.2);sample("beam",.16);
    pack.forEach((e,i)=>{
      if(pack.length===2&&i)return;
      const f=pack[(i+1)%pack.length],a=aim(e,f),q=at(e,a+PI,150);
      add(e,"beam",q.x,q.y,1.05,{a,len:distance(e,f)+300,r:19,life:.6,dmg:18});
      props().push({kind:"link",x:e.x,y:e.y,tx:f.x,ty:f.y,t:0,life:1.05});
    });
  }
  const secrets=["roots","bull","six"];
  function roots(e,p){
    const w=run.wyrms,n=e.enraged?5:3,a=aim(e,p),near=clamp(round((distance(e,p)+30)/72),2,6);
    for(let i=0;i<n;i++){
      const b=a+(i-(n-1)/2)*.44;
      for(let j=0;j<7;j++){const q=at(e,b+.09*sin(j*1.7+i),80+j*72);add(e,"disc",q.x,q.y,.8+j*.12,{r:39,dmg:17,art:"root"})}
    }
    w.pillars??=[];
    for(const s of e.enraged?[-1,0,1]:[-.5,.5]){const q=at(e,a+s*.44,120+near*72);w.pillars.push({x:fieldBound(q.x,arena.x-40),y:fieldBound(q.y,arena.y-40),t:-1.7,life:19})}
    while(w.pillars.length>5)w.pillars.shift();
    e.fire=e.enraged?2:2.5;announce("巨根、地を割る",1.2);sample("boom",.16);
  }
  function charge(e,p){
    const d=e.deed;
    d.t=-.78;d.a=aim(e,p);d.x=e.x;d.y=e.y;d.len=clamp(distance(e,p)+270,430,780);d.crash=null;
    // The bull stops at the first root in its way.
    for(const q of run.wyrms.pillars||[]){
      const u=(q.x-e.x)*cos(d.a)+(q.y-e.y)*sin(d.a),v=abs((q.x-e.x)*sin(d.a)-(q.y-e.y)*cos(d.a));
      if(q.t<0||q.life-q.t<1||v>74||u<60||u>d.len+40||d.crash&&d.crash.u<u)continue;
      d.crash={u,x:q.x,y:q.y};
    }
    if(d.crash)d.len=max(70,d.crash.u-30);
    add(e,"beam",e.x,e.y,.78,{a:d.a,len:d.len+50,r:50,life:.34,dmg:23});
    sample("rush",.2,.1,.7);
  }
  const rushTime=.36;
  function tickBull(e,p,dt){
    const d=e.deed;
    d.t+=dt;
    if(d.t<0)return;
    const u=min(1,d.t/rushTime);
    e.x=fieldBound(d.x+cos(d.a)*d.len*u,arena.x);e.y=fieldBound(d.y+sin(d.a)*d.len*u,arena.y);
    if(u<1)return;
    if(d.crash){
      const w=run.wyrms;w.pillars=w.pillars.filter(q=>q.x!==d.crash.x||q.y!==d.crash.y);
      props().push({kind:"shards",x:d.crash.x,y:d.crash.y,t:0,life:.7});
      e.deed=null;e.daze=3;e.fire=.8;strike(e,.03);
      announce("巨根に激突　体勢を崩した",1.8);sample("boom",.25,.1,.6);return;
    }
    if(d.t<rushTime+.3)return;
    if(--d.left>0)charge(e,p);else{e.deed=null;e.fire=1}
  }
  function six(e,p){
    const a=aim(e,p)+PI/6,s=random()<.5?-1:1;
    for(let i=0;i<6;i++)add(e,"beam",e.x,e.y,1.05,{a:a+i*tau/6,len:660,r:16,life:2.5,spin:s*(e.enraged?.5:.38),dmg:17});
    if(e.enraged)for(let i=0;i<2;i++)add(e,"ring",e.x,e.y,1.5+i*1.1,{gap:a+i*2,wide:.8,speed:240,life:2.4,dmg:14});
    e.deed={kind:"hold",t:-3.5};announce("六合封陣",1.2);sample("beam",.2);
  }
  function beast(e,p){
    e.beast=true;e.deed={kind:"hold",t:-2.9};bossArts.clear();run.wyrms.fx=[];run.wyrms.gardens=null;
    const q=at(p,random()*tau,120);
    add(e,"safe",q.x,q.y,2.6,{r:92,dmg:30,early:true});
    bossCue(e,"rage");announce("最終幻獣兵器　光の内側へ",2.4);
  }
  function tickFusionEx(e,p,dt){
    if(e.role<3)return false;
    const d=e.deed;
    if(d){
      e.hit-=dt;
      if(d.kind==="bull")tickBull(e,p,dt);
      else if((d.t+=dt)>=0){e.deed=null;e.fire=max(e.fire,.6)}
      return true;
    }
    if(!e.beast&&e.hp<=e.maxHp*.25){beast(e,p);return true}
    if(e.fire>dt)return false;
    const n=e.step=(e.step??-1)+1;
    if(n%3!==1)return false;
    const kind=secrets[floor(n/3)%3];
    if(kind==="roots")roots(e,p);
    if(kind==="six")six(e,p);
    if(kind==="bull"){e.deed={kind:"bull",left:e.enraged?4:3};charge(e,p);announce("王道超牛　巨根を盾にしろ",1.5)}
    return true;
  }

  // ---- Shared by all three ---------------------------------------------------
  const turns={intelli:tickIntelliEx,sovereign:tickSovereignEx,fusion:tickFusionEx};
  const props=()=>run.regalia??=[];
  // True when the boss spent this frame here instead of on its older moves.
  function tick(e,p,dt){
    if(e.over!=="fusion")checkBossPhase(e);
    if(e.daze>0){
      e.daze-=dt;e.hit-=dt;
      if(e.over==="intelli")tickRows(e,dt);
      if(e.deed?.shown)tickQuiz(e,dt);
      return true;
    }
    return turns[e.over](e,p,dt);
  }
  function field(dt){
    if(run.wyrms?.pillars)run.wyrms.pillars=run.wyrms.pillars.filter(q=>(q.t+=dt)<q.life);
    if(run.regalia?.length)run.regalia=run.regalia.filter(q=>(q.t+=dt)<q.life);
    tickTrine(dt);
  }
  const busy=e=>e.daze>0||!!e.deed||e.over==="sovereign"&&e.cast?.stage>=5||!!run.exam?.rows?.length;
  const weak=e=>e.daze>0?1.5:1;

  // ---- Extra floor patterns, taken in turns by bossArts ----------------------
  Object.assign(bossArts.looks,{
    intelliEx:["#ff5a7c","#fff4f2","#3338b8","sound","book"],
    sovereignEx:["#ff3a4c","#fff0cc","#5a0c2c","red","star"],
    fusionEx:["#dfe6f2","#ffffff","#6a7590","frost","eye"]
  });
  Object.assign(bossArts.arts,{
    intelliEx:[
      ["円周率、最後まで言えるまで帰れない",c=>{
        // Ten slices numbered like a clock. The digits of pi are struck in order.
        const digits=[3,1,4,1,5,9,2,6,5,3,5,8,9,7,9,3],n=c.hot?9:7,from=run.exam.digit||0;
        for(let i=0;i<n;i++){const v=digits[(from+i)%16];c.wedge(c.e.x,c.e.y,c.a+PI+v*tau/10,PI/10,600,1+i*.4,{mark:String(v),show:max(0,i*.4-.1),dmg:17})}
        run.exam.digit=(from+n)%16;
      }],
      ["次の図形から出よ",c=>{
        const v=[0,1,2].map(i=>c.point(c.p,-PI/2+i*tau/3,205));
        for(let i=0;i<3;i++){const p=v[i],q=v[(i+1)%3];c.beam(p.x,p.y,atan2(q.y-p.y,q.x-p.x),hypot(q.x-p.x,q.y-p.y),16,.85,{life:.35})}
        c.disc(c.p.x,c.p.y,104,2.05);
        for(let i=0;i<4;i++){const q=c.point(c.p,PI/4+i*PI/2,235);c.disc(q.x,q.y,52,2.75)}
      }],
      ["動点Pは止まらない",c=>{
        c.lane(0,0,.85,19);c.lane(PI/2,0,.85,19);c.lane(PI/4,0,1.6,19);c.lane(-PI/4,0,1.6,19);
        for(let i=0;i<(c.hot?6:4);i++)c.shot(c.e.x,c.e.y,c.a+(i-2)*.5,175,1+i*.3,{r:13,home:.9,life:3.2});
      }],
      ["時間切れ、鉛筆を置け",c=>{c.shelter(2,90,28);c.ring(c.e.x,c.e.y,2.6,{gap:c.a+.5,wide:.55,speed:300})}]
    ],
    sovereignEx:[
      ["玉座は一つ、椅子は燃やす",c=>{
        // Out, then back in: the blast travels away from the throne.
        c.disc(c.p.x,c.p.y,92,.85);
        for(let n=0;n<2;n++)for(let i=0;i<8+n*6;i++){const q=c.point(c.p,c.a+i*tau/(8+n*6),168+n*112);c.disc(q.x,q.y,58,1.55+n*.62)}
      }],
      ["記念行進につき、全面通行止め",c=>{
        const s=pick(2)?1:-1;
        for(let i=-4;i<=4;i++)c.lane(PI/2,i*s*112,.85+(i+4)*.15,24);
        for(let i=-3;i<=3;i++)c.lane(0,i*s*112,2.35+(i+3)*.15,24);
      }],
      ["五カ年計画、四年で達成",c=>{
        // Five districts, four of them struck in the order shown. The last one is spared.
        const q=c.point(c.p,c.a,-40),list=[0,1,2,3,4].sort(()=>random()-.5);
        list.forEach((k,i)=>c.wedge(q.x,q.y,k*tau/5,PI/5,640,i<4?1.2+i*.5:2.7,{mark:"一二三四五"[i],free:i===4}));
      }],
      ["星が五つあれば勲章になる",c=>{for(let i=0;i<(c.hot?55:40);i++)c.shot(c.e.x,c.e.y,c.a+PI/5+(i%5)*tau/5+floor(i/5)*(floor(i/5)%2?-.13:.13),225,.7+floor(i/5)*.17,{r:12})}]
    ],
    fusionEx:[
      ["六合、内側から順に",c=>{
        for(let n=0;n<2;n++)for(let i=0;i<6;i++){const a=c.a+PI/6+i*tau/6,R=n?115:225,q=c.point(c.p,a,R*.866);c.stroke(q.x,q.y,a+PI/2,R/2+8,17,.85+n*.7,{life:.32})}
        c.disc(c.p.x,c.p.y,78,2.3);
      }],
      ["伝承、口伝えにつき不正確",c=>{
        for(let n=0;n<3;n++){const q=c.point(c.p,c.a+n*tau/3+.5,330);for(let j=0;j<(c.hot?7:5);j++)c.shot(q.x,q.y,c.a+n*tau/3+.5+PI,235,.75+n*.28+j*.13,{r:12,bend:[.9,0,-.9][n]})}
      }],
      ["王道、脇道、抜け道",c=>{
        c.beam(c.e.x,c.e.y,c.a,980,50,1,{life:.4});
        for(const s of [-1,1]){c.beam(c.e.x,c.e.y,c.a+s*.42,980,26,1.55,{life:.35});c.beam(c.e.x,c.e.y,c.a+s*.78,980,14,2,{life:.35})}
      }],
      ["正式名称を三回言え",c=>{for(let i=0;i<3;i++){c.ring(c.e.x,c.e.y,.8+i*.85,{gap:c.a+[.5,-.5,0][i],wide:.5,speed:330});if(i)c.disc(c.p.x,c.p.y,70,1.1+i*.85,{follow:.72})}}]
    ]
  });

  // ---- Drawing ---------------------------------------------------------------
  function glow(x,y,r,color){
    const g=ctx.createRadialGradient(x,y,r*.25,x,y,r);
    g.addColorStop(0,color+"70");g.addColorStop(.6,color+"2c");g.addColorStop(1,color+"00");
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  // Light and symbols behind the body. The picture itself is never touched.
  function aura(e,size){
    const t=run.t,{x,y}=e;
    if(e.over==="intelli"){
      glow(x,y,size*1.5,e.enraged?"#ff3d5e":"#5a5cff");
      ctx.save();ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 19px monospace";
      const signs="π∑√∞∫÷×＝";
      for(let i=0;i<8;i++){
        const a=i*tau/8+t*.5,q=at(e,a,size*1.12+5*sin(t*3+i));
        ctx.fillStyle="#191538";ctx.fillText(signs[i],q.x+2,q.y+2);ctx.fillStyle=i%2?"#ff8fa3":"#a9b4ff";ctx.fillText(signs[i],q.x,q.y);
      }
      ctx.restore();
    }
    if(e.over==="fusion"){
      glow(x,y,size*1.35,e.beast?"#ff4a6e":"#b9d2ff");
      for(let i=0;i<(e.role===3?16:7);i++){
        const u=(t*.55+i*.37)%1,a=i*2.4;
        plot(x+cos(a)*size*(.55+.3*sin(i)),y+size*.7-u*size*1.7,4,10,i%3?"#ffffffc0":e.beast?"#ff6a80":"#9fc0ff");
      }
      // Each inherited move burns beside its heir.
      for(const [i,role] of (e.legacy||[]).entries()){const a=t*2.4+i*PI,q=at(e,a,size*.95);diamond(q.x,q.y,10,"#2b1c40");diamond(q.x,q.y,7,wyrmColors[role])}
    }
  }
  function smallStar(x,y,r,color,turn){
    ctx.fillStyle=color;ctx.beginPath();
    for(let i=0;i<10;i++)ctx.lineTo(x+cos(turn+i*PI/5)*(i%2?r*.45:r),y+sin(turn+i*PI/5)*(i%2?r*.45:r));
    ctx.fill();
  }
  // Called with the origin already on the emperor.
  function emperor(e){
    const t=run.t,c=e.cast,lift=c?.stage===5?c.lift||0:0;
    if(lift>4){const k=1-lift/460;ctx.globalAlpha=.55;ctx.fillStyle="#12060f";ctx.beginPath();ctx.ellipse(0,72,86*k,22*k,0,0,tau);ctx.fill();ctx.globalAlpha=1}
    ctx.translate(0,-lift);
    glow(0,-18,215,e.enraged?"#ff2038":"#ff7a3c");
    for(let i=0;i<10;i++){
      // A black sun turns behind him, outside the star he always wears.
      const a=i*tau/10-t*.22,long=i%2?186:214;
      for(let k=0;k<6;k++){const r=152+k*(long-152)/6;plot(cos(a)*r,sin(a)*r-18,17-k*2.4,17-k*2.4,"#1a0713");plot(cos(a)*r,sin(a)*r-18,9-k*1.4,9-k*1.4,i%2?"#a3162c":"#ff5a3c")}
    }
    if(e.moon){
      const q=at({x:0,y:0},e.moon.a,205),low=e.moon.cd<.6;
      glow(q.x,q.y,52,"#ff3040");
      for(const [r,color] of [[25,"#1a0713"],[21,"#a3162c"],[15,"#ff4a44"],[8,low?"#ffffff":"#ffc46a"]]){ctx.fillStyle=color;ctx.beginPath();ctx.arc(round(q.x),round(q.y),r,0,tau);ctx.fill()}
      for(let i=0;i<5;i++)plot(q.x+cos(i*tau/5-t)*31,q.y+sin(i*tau/5-t)*31,6,6,"#ffb04a");
    }
    // Two broken rings of light and five small red stars circle the usual figure.
    for(let i=0;i<40;i++)if(i%10<7){const a=i*tau/40+t*.5;plot(cos(a)*150,sin(a)*150-6,7,7,"#5a0c2c");plot(cos(a)*150,sin(a)*150-6,4,4,i%2?"#ffce5a":"#ff5a48")}
    ctx.save();ctx.scale(1.25,1.25);drawEmperor(e);ctx.restore();
    for(let i=0;i<5;i++){const a=i*tau/5-t*.9;smallStar(cos(a)*150,sin(a)*150-6,15,"#2a0713",a);smallStar(cos(a)*150,sin(a)*150-6,11,"#ff3a45",a);plot(cos(a)*150,sin(a)*150-6,4,4,"#fff0b0")}
    if(c?.stage===6&&c.age<2.75)for(let i=0;i<26;i++){
      const u=(t*.8+i*.173)%1,a=i*2.4+u*1.3,r=300*(1-u);plot(cos(a)*r,sin(a)*r,5+u*5,5+u*5,i%3?"#ff4a52":"#ffd27a");
    }
  }
  function dizzy(e,size){
    if(!(e.daze>0))return;
    ctx.save();ctx.translate(round(e.x),round(e.y-size));
    for(let i=0;i<5;i++){const a=run.t*4+i*tau/5;diamond(cos(a)*48,sin(a)*13,9,"#3a1a10");diamond(cos(a)*48,sin(a)*13,6,i%2?"#ffe36a":"#fffbe0")}
    ctx.textAlign="center";ctx.font="bold 15px sans-serif";ctx.lineWidth=5;ctx.strokeStyle="#2a0f18";ctx.fillStyle="#ffe36a";
    ctx.strokeText("体勢崩壊　ダメージ1.5倍",0,size*2);ctx.fillText("体勢崩壊　ダメージ1.5倍",0,size*2);ctx.restore();
  }

  function drawRows(live){
    for(const r of run.exam?.rows||[]){
      if(r.t<-1.3)continue;
      const place=rowPlace(r),span=900,left=(r.hole-r.wide)*cell,right=(r.hole+r.wide)*cell;
      ctx.save();ctx.translate(round(r.x),round(r.y));if(!r.vertical)ctx.transform(0,1,1,0,0,0);
      // From here on X runs along the wall and Y along its path.
      if(!live&&!r.gone){
        ctx.fillStyle=r.t<0?"#5dffb41f":"#5dffb412";ctx.fillRect(left,-r.far,right-left,r.far*2);
        for(const x of [left,right]){ctx.fillStyle="#5dffb488";ctx.fillRect(x-1,-r.far,3,r.far*2)}
        if(r.t<0){ctx.globalAlpha=.35+.3*sin(run.t*14);ctx.fillStyle="#ff5a7c";ctx.fillRect(-span,place-cell/2,span+left,cell);ctx.fillRect(right,place-cell/2,span-right,cell)}
      }
      if(live&&r.t>=0){
        const u=r.gone?r.gone/.4:0;ctx.globalAlpha=1-u;
        for(let k=-22;k<=22;k++){
          const x=k*cell;
          if(x>left-cell/2&&x<right+cell/2-1&&abs(x-(left+right)/2)<(right-left)/2)continue;
          const color=r.gone?"#ffffff":tileColors[(k+22+r.n*2)%7],s=cell*(1-u*.6);
          plot(x,place,s,s,"#1b1430");plot(x,place,s-4,s-4,color);plot(x-3,place-13*(1-u),s-14,5,"#ffffffb0");plot(x,place+13*(1-u),s-8,6,"#16103c66");
        }
      }
      ctx.restore();
    }
  }
  function drawQuiz(d){
    const near=!d.shown&&-d.t<1;
    for(const [i,o] of d.options.entries()){
      const right=d.shown&&i===d.right,wrong=d.shown&&!right;
      ctx.globalAlpha=.8;ctx.fillStyle=right?"#1f8a55":wrong?"#a3172e":"#232a6a";ctx.beginPath();ctx.arc(o.x,o.y,quizZone,0,tau);ctx.fill();ctx.globalAlpha=1;
      pixelRing(o.x,o.y,quizZone,"#140a14",7);pixelRing(o.x,o.y,quizZone,right?"#8dffc0":wrong?"#ff8a9a":near&&floor(run.t*10)%2?"#ffffff":"#a9b4ff",4);
      ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 30px sans-serif";ctx.lineWidth=6;ctx.strokeStyle="#120a24";ctx.fillStyle="#fffbe2";
      ctx.strokeText(o.value,o.x,o.y+1,quizZone*1.8);ctx.fillText(o.value,o.x,o.y+1,quizZone*1.8);
    }
  }
  // The blackboard hangs over the boss and stays inside the view however far the hero walks.
  function drawBoard(d,camera,w,h){
    const wide=min(330,w-24),x=clamp(d.x,camera.x-w/2+wide/2+8,camera.x+w/2-wide/2-8),y=clamp(d.y-153,camera.y-h/2+150,camera.y+h/2-60);
    plot(x,y,wide+12,66,"#3b2413");plot(x,y,wide+6,60,"#9a6532");plot(x,y,wide,54,"#163a30");
    ctx.font="bold 24px sans-serif";ctx.fillStyle="#f6fff2";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(d.text,x,y-4,wide-16);
    const left=d.shown?0:clamp(-d.t/d.limit,0,1);
    plot(x,y+21,wide-14,5,"#0a1f19");ctx.fillStyle=left<.3?"#ff5a6c":"#ffe36a";ctx.fillRect(round(x-(wide-14)/2),round(y+19),(wide-14)*left,5);
  }
  // One sprite per chess piece, on the same drawing table as the icons.
  const outline={rook:k=>{for(const x of [7,14,21])k.box("iron",x,4,5,6);k.box("iron",7,9,19,5);k.box("iron",10,13,13,12);k.box("gold",9,14,15,2)},
    bishop:k=>{k.ball("gold",16.5,4,2.4);k.ball("iron",16.5,12,6.4,8);k.rod("red",18,8,14,15,2);k.box("iron",12,18,9,7);k.box("gold",10,18,13,2)},
    knight:k=>{k.slab("iron",[9,25,10,16,6,15,5,11,12,4,14,2,16,5,22,8,24,16,23,25]);k.ball("red",12.5,9,1.6);k.slab("gold",[17,5,22,8,24,17,21,17,19,10])},
    queen:k=>{k.slab("gold",[6,5,10,11,13,3,16.5,10,20,3,23,11,27,5,24,17,9,17]);k.ball("red",16.5,13.5,2);k.box("iron",11,17,11,8)}};
  const pieceTile=type=>pixelKit.tile("ex-"+type,33,k=>{outline[type](k);k.box("iron",6,25,21,5);k.box("gold",5,28,23,3)});
  const pillarTile=()=>pixelKit.tile("ex-root",40,k=>{
    k.rod("bone",20,39,20,20,15,11);k.rod("bone",20,22,13,8,10,5);k.rod("bone",13,9,16,2,5,2);k.rod("bone",21,20,28,10,8,4);k.rod("bone",28,11,33,7,4,2);
    k.rod("bone",16,34,4,38,6,2);k.rod("bone",24,34,36,38,6,2);k.ball("violet",19,24,2.6);k.line(17,30,18,36,"bone",1);k.line(23,28,22,35,"bone",1);
  });
  function stand(tile,x,y,size,k=1){
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(round(x),round(y));
    const h=round(size*k);ctx.drawImage(tile,0,0,tile.width,max(1,tile.height*k),-size/2,-h,size,h);ctx.restore();
  }
  function drawProp(q,live){
    const u=clamp(q.t/q.life,0,1);
    if(q.kind==="piece"&&live){
      const fall=max(0,1-q.t/.22),out=clamp((q.life-q.t)/.25,0,1);
      ctx.globalAlpha=out;stand(pieceTile(q.type),q.x,q.y+22-fall*fall*300,66);ctx.globalAlpha=1;
    }
    if(q.kind==="link"&&!live){
      for(let i=0;i<9;i++){const k=(i/9+q.t*.9)%1;diamond(q.x+(q.tx-q.x)*k,q.y+(q.ty-q.y)*k,7,"#ffffff")}
    }
    if(q.kind==="will"&&live){
      const k=awakenEase(u);
      for(let i=0;i<7;i++){const v=max(0,k-i*.035),bend=sin(v*PI)*70;diamond(q.x+(q.tx-q.x)*v,q.y+(q.ty-q.y)*v-bend,15-i*1.8,i?wyrmColors[q.role]:"#ffffff")}
    }
    if(q.kind==="shards"&&live){
      ctx.globalAlpha=1-u;
      for(let i=0;i<16;i++){const p=at(q,i*2.4,20+u*(70+i%4*26));plot(p.x,p.y-30*sin(u*PI),8+i%3*4,7+i%4*3,i%3?"#c2bfb8":"#5a5264")}
      ctx.globalAlpha=1;
    }
  }
  function paint(live,camera,w,h){
    drawRows(live);
    if(!live)for(const q of run.wyrms?.pillars||[]){
      if(q.t<0){pixelRing(q.x,q.y,24,"#dfe6f2",3);continue}
      ctx.globalAlpha=clamp((q.life-q.t)/.8,0,1);stand(pillarTile(),q.x,q.y+30,104,min(1,.15+q.t*4));ctx.globalAlpha=1;
    }
    for(const q of run.regalia||[])drawProp(q,live);
    for(const e of run.enemies)if(e.deed?.kind==="quiz")live?drawBoard(e.deed,camera,w,h):drawQuiz(e.deed);
  }
  const active=()=>!!(run?.regalia?.length||run?.exam?.rows?.length||run?.wyrms?.pillars?.length||run?.enemies.some(e=>e.deed?.kind==="quiz"));
  // The final paper reuses the ○ and × hall. Only the writing on the wall differs.
  function examText(s){
    const f=s.final;
    ctx.font="bold 15px sans-serif";ctx.fillStyle="#ffd0d8";
    ctx.fillText((f.take>1?"追試"+(f.take-1)+"回目　":"最終試験　")+f.n+" / "+f.total+"問目",s.x,s.y-138,330);
    ctx.font="bold 25px sans-serif";ctx.fillStyle="#fff9e1";ctx.fillText(f.shown?f.answer:f.text,s.x,s.y-106,330);
    ctx.font="bold 17px sans-serif";
    if(f.shown){ctx.fillStyle=f.shown==="right"?"#8dffc0":"#ff8a9a";ctx.fillText(f.shown==="right"?"正解":"不正解",s.x,s.y+122,325)}
    else{ctx.fillText("正しければ○、まちがいなら✖　残り "+Math.ceil(s.question)+" 秒",s.x,s.y+118,325);ctx.font="bold 13px sans-serif";ctx.fillText("未回答はHP半減　全問正解で撃破",s.x,s.y+140,325)}
  }
  return {mark,picture,unlock,tick,field,paint,active,busy,weak,order,begin,echo,inherit,examStart,grade,examText,aura,emperor,dizzy};
})();
