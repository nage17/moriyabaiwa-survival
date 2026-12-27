"use strict";
// Who hosts the underground: the expedition, or a lone chamber dug for BOSS RUSH EX.
const underground=()=>run?.op?.depth?run.op:run?.den;
const crypt=(()=>{
 const names=["二浪受験海洋獣 モズクイズミ","右腕に羽生えてるし右翼かもしれない共産色の巨人","暗黒魔術師「金正恩」","破壊神アドルフ・ヒトラー"];
 const skills=[["モリ投げ","深海潜行","モリ突き"],["通常突進","火炎突進","岩石突進"],tyrant.names[2],tyrant.names[3]];
 names.push("布施神（ぬのほどこしん）","よぴっぴ");skills.push(eight.names,[...yopippi.names]);
 skills.forEach((list,id)=>{if(deep.arts[id])list.push(...deep.arts[id])});
 // Wardens that guard ordinary vaults and learn more on the way down.
 const local=id=>id<2||id===5;
 const tau=2*Math.PI,aim=(q,p)=>Math.atan2(p.y-q.y,p.x-q.x),pos=(q,a,r)=>({x:q.x+r*Math.cos(a),y:q.y+r*Math.sin(a)});
 // Use the current stage for revisited vaults as well as local guardians.
 const guardianHp=[3300,6000,11000,20000,32000,45000,72000,105000,145000,190000,240000,275000,310000,350000,400000,460000];
 const frames=new Map(),trident=new Image();
 // Pre-render the luminous rim once at double gameplay resolution.
 let thrown;
 trident.onload=()=>{
   thrown=document.createElement("canvas");
   thrown.width=64;thrown.height=274;
   const pen=thrown.getContext("2d");
   pen.imageSmoothingQuality="high";
   for(const [x,y] of [[2,4],[6,4],[4,2],[4,6]])pen.drawImage(trident,x,y,56,266);
   pen.globalCompositeOperation="source-in";
   pen.fillStyle="#77edffbb";pen.fillRect(0,0,64,274);
   pen.globalCompositeOperation="source-over";
   pen.drawImage(trident,4,4,56,266);
 };
 function load(){
   if(frames.size)return;eight.load();
   if(typeof cryptArt==="undefined"){loadLocal("crypt-art.js?v=1").then(load,()=>{});return}
   for(const [key,src] of Object.entries(cryptArt)){const im=new Image();im.src=src;frames.set(Number(key),im)}
 }
 // A short burst gets through in full. Sustained attacks meet the seal
 // until the rite ends. Damage never stops and the pool is per boss.
 const opening=30000;
 function sealedHit(q,amount){
   if(q.exposed)return amount*1.25;
   const direct=Math.min(q.opening,amount);
   q.opening-=direct;
   return direct+(amount-direct)*.08;
 }
 function start(o,d,id){
   load();
   if(!local(id))spawnEnemy(0,190,0);
   const q=d.boss=run.enemies.at(-1);
   const hp=id===5?yopippi.strength(guardianHp[o.i],o.leg):id>=2?[1800000,1750000,480000][id-2]:
     Math.round(guardianHp[o.i]*(1+.08*o.leg)*[.82,.92][id]);
   Object.assign(q,{x:0,y:-92,warden:true,idCrypt:id,hp,maxHp:hp,air:false,hit:0,type:{...q.type,size:[30,34,24,36,,40][id],speed:0,name:names[id]}});
   if(id===2||id===3)Object.assign(q,{opening,exposed:false,recovered:0});
   syncMusic();
   if(id===4)eight.init(q,d);
   if(o.trial?.hot&&o.trial.id===id)q.hp=Math.ceil(q.maxHp*.5)-1;
   Object.assign(d,{fx:[],next:0,cd:1,age:0,transition:0,skill:-1});
   if(id!==4)announce((local(id)?"地下"+(deep.level(o)+1)+"階　":"")+names[id]+(local(id)?"　技"+deep.skills(id,o)+"種":"")+(id===2||id===3?"　奥義の直後に結界が崩れる！":""),2);sample("nova")
 }
 // Each cycle ends in the ultimate, leaving a predictable counter window.
 const rotations={
   2:[[0,1,2,3,4,5,6],[5,3,0,4,2,1,6],[1,4,3,5,2,0,6]],
   3:[[0,1,2,3,4],[2,1,3,0,4],[1,0,3,2,4]]
 };
 function cast(d,q,p){
   const id=q.idCrypt,o=underground(),n=d.next++,count=skills[id].length;
   const order=rotations[id]?.[Math.floor(n/count)%3];
   const k=d.skill=local(id)?deep.order(id,o,n):order?order[n%count]:n%count,a=aim(q,p),hot=q.hp<=q.maxHp*.5;
   d.age=0;d.cd=[2.15,hot?1.38:1.7,hot?1.64:1.98,hot?1.92:2.36][id];
   const add=(kind,at,delay,life,r,power,extra={})=>d.fx.push({kind,x:at.x,y:at.y,t:-delay,delay,life,r,power:!local(id)?Math.round(power*(hot?1.95:1.6)):power,a,...extra});
   const dash=(kind,delay,speed)=>add("dash",q,delay,.54,33,19,{speed,style:kind,turn:id===1&&hot&&kind===0});
   if(id===0){
     if(!k)for(let i=-1;i<=1;i++)add("fork",q,.6,1.9,14,14,{a:a+i*.32,speed:310});
     if(k===1){q.air=true;add("dive",p,1.55,.33,89,23);d.cd=2.04}
     if(k===2)add("stab",q,.43,.25,18,13,{len:158})
   }else if(id===1&&k<3)dash(k,hot?.5:.65,hot&&k?940:718);
   if(id===5)yopippi.cast(k,d,q,p,a,hot,add);
   if(local(id)){
     if(k>2&&id<2)deep.cast(id,k,d,q,p,a,hot,add,deep.tier(o));
     // The dive keeps its own clock: the next art waits until the beast is back up.
     if(id||k!==1)d.cd*=deep.tempo(o)*deep.link(o,k)
   }
   if(id===2||id===3){
     if(id===3)q.facing=Math.cos(a)<0?-1:1;
     tyrant.cast(id,k,d,q,p,a,hot,add);
   }
 }
 function tick(o,d,p,dt){
   const q=d.boss,id=q.idCrypt;
   if(q.hp<=0){
     if(id===4)playFuseCry();
     if(id===4||(o.trial?!o.trial.chain:!d.hiddenBoss))return true;
     if(!d.transition){d.fx=[];run.threats=[];d.transition=id===2?2.25:1.1;sample("boom");announce(["封印解除","封印解除","生贄の儀式　破壊神召喚","破壊神消滅",,"封印解除"][id],d.transition)}
     d.transition-=dt;
     if(d.transition<=0){if(id===3)return true;start(o,d,local(id)?2:3)}
     return false
   }
   d.age+=dt;q.hit-=dt;q.armored=false;
   d.cd-=dt;if(id===4)eight.act(d,q,p,dt);else if(d.cd<=0)cast(d,q,p);
   if(id===2||id===3){
     q.exposed=id===2?d.skill===6&&d.age>=2.25:d.skill===4&&d.age>=2.57;
     q.opening=Math.min(opening,q.opening+dt*20000);
   }
   if(id===0&&!q.air&&d.skill!==2&&distance(q,p)>90){const v=pos(q,aim(q,p),dt*83);Object.assign(q,v)}
   if(id===3&&d.fx.some(f=>f.kind==="lie"&&f.t<0||f.kind==="dash"||f.kind==="crush")){ /* planted attack */ }else if((id===2||id===3)&&distance(p,q)>270&&!d.fx.some(f=>f.kind==="dash")&&d.skill!==(id===2?6:4)){Object.assign(q,pos(q,aim(q,p),dt*(id===2?154:201)))}else if((id===2||id===3)&&d.cd<.52&&d.skill!==(id===2?6:4)){q.x+=Math.sign(p.x-q.x)*dt*52;q.y+=Math.sign(p.y-q.y)*dt*35}
   // It keeps its distance: close enough to breathe on the hero, never on top of them.
   if(id===5&&distance(q,p)>190&&!d.fx.some(f=>["dash","sweep","cone"].includes(f.kind)))Object.assign(q,pos(q,aim(q,p),dt*104));
   for(const f of d.fx){
     const {kind:k,r,a}=f;
     f.t+=dt;
     if(id===5)yopippi.tick(f,d,dt);
     if(id===2||id===3)tyrant.tick(f,d,q,p,dt);
     if(f.t<0){
       if(k==="dive"&&f.t<-.64){f.x=p.x;f.y=p.y}
       continue
     }
     if(!f.began){
       f.began=true;if(k==="halo")eight.halo(f,p);
       if(k==="dive"){q.air=false;q.x=f.x;q.y=f.y}
       if(["dive","geyser","meteor","hammer","tide","rift"].includes(k)&&!(d.hush>run.t)&&(d.hush=run.t+.1))sample("boom",.18,.12)
     }
     if(f.speed){
       if(f.turn)f.a+=clamp(Math.sin(aim(f,p)-a)*3,-2,2)*dt;
       Object.assign(f,pos(f,f.a,f.speed*dt))
     }
     if(k==="dash"){
       q.x=clamp(f.x,-910,910);q.y=clamp(f.y,-610,610);
       if(q.x!==f.x||q.y!==f.y){f.x=q.x;f.y=q.y;f.t=f.life}
       q.armored=f.style===2;
       if(!(f.pulse>f.t)){
         f.pulse=f.t+.065;
         if(f.style===1)d.fx.push({kind:"fire",x:f.x,y:f.y,t:0,life:1.9,r:28,power:11});
         if(f.style===2)for(const s of [-1,1])d.fx.push({kind:"rock",x:f.x,y:f.y,t:0,life:2,r:10,a:a+s*1.55,speed:163,power:12})
       }
       if(f.t>=f.life&&f.style===3)d.fx.push({kind:"crush",x:q.x,y:q.y,t:-.33,delay:.33,life:.36,r:108,power:22})
     }
     const gap=distance(f,p);
     if(k==="soul"){
       if(gap<26){f.t=f.life;continue}
       Object.assign(f,pos(f,aim(f,q),distance(f,q)*dt/Math.max(dt,f.life-f.t)));
       if(f.t>=f.life){
         const heal=Math.min(q.maxHp-q.hp,q.maxHp*.005,Math.max(0,q.maxHp*.12-q.recovered));
         q.hp+=heal;q.recovered+=heal;
       }
     }
     const len=f.len?clamp((p.x-f.x)*Math.cos(a)+(p.y-f.y)*Math.sin(a),0,f.len):0;
     if(f.power&&(f.shape?(id===5?yopippi:tyrant).touch(f,p):distance(len?pos(f,a,len):f,p)<=f.r+6)&&hurt(f.power,undefined,p,true)){
       if(k==="stab")p.frost=1.6*(1-(o.stats.control||0));
       if(id===5)yopippi.taint(p,o)
     }
   }
   d.fx=d.fx.filter(f=>f.t<f.life);
   return false
 }

 function body(q){
   const d=underground().depth,id=q.idCrypt,k=d.skill,t=d.age;
   if(id===3)return abyss.body(q,d,frames);
   if(id===4)return eight.body(q);if(id===5)return yopippi.body(q);if(q.air)return;
   let sheet=id,row=0,col=0;
   if(id>=2){
     sheet=id===2?2:4;col=Math.floor(run.t*6)%5;
     if(id===2&&k>=5&&t<1.85){sheet=3;row=k-4;col=Math.min(4,Math.floor(t*3))}
     if(q.hp<=0){sheet=id===2?3:6;row=id===2?3:2;col=clamp(4-Math.floor(d.transition*(id===2?2:4)),0,4)}
   }
   const image=frames.get(sheet*100+row*10+col),w=[92,114,117,155][id];
   ctx.save();ctx.translate(Math.round(q.x),Math.round(q.y+3*Math.sin(run.t*5)-(id===3&&k===4&&t<2.1?24:0)));
   ctx.imageSmoothingEnabled=false;
   if(id===1&&d.fx.some(f=>f.kind==="dash"&&f.t>=0))ctx.rotate(.18*Math.sin(t*50));
   const figure=()=>ctx.drawImage(image,-w/2,-w*.55,w,id===0?w*1.25:w);
   if(image?.naturalWidth){if(id<2)cryptFx.trail(q,figure);figure()}
   else pixelRing(0,0,31,"#ffd679",5);
   if(q.armored)pixelRing(0,0,52,"#ffc358",4);
   ctx.restore()
 }
 function sigil(x,y,r,c){
   pixelRing(x,y,r,c,2);
   for(let i=0;i<6;i++){
     const a=pos({x,y},run.t+i*tau/6,r),b=pos({x,y},run.t+(i+2)*tau/6,r);
     pixelLine(a.x,a.y,b.x,b.y,c,2)
   }
 }
 function missile(x,y,a,z,c){
   ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(z,z);
   const gold="#ffc566",white="#fff8cd",dark="#190f27";
   for(let i=0;i<9;i++)plot(-12-i*2,0,3,Math.max(2,10-i+2*Math.sin(i+run.t*37)),i<4?white:c);
   for(let i=0;i<6;i++){
     plot(-10+i,0,2,23-i*2,dark);plot(-10+i,0,1,19-i*2,c);
     plot(10+i*2,0,2,13-i*2,dark);plot(10+i*2,0,2,10-i*2,c)
   }
   plot(0,0,22,14,dark);
   ["#e7dafa","#988fae","#564966","#382743","#685578"].forEach((col,i)=>plot(0,i*2-4,20,2,col));
   for(const j of [-8,7]){plot(j,0,3,12,dark);plot(j,0,1,11,gold)}
   plot(0,0,9,7,dark);plot(0,0,5,5,c);plot(-1,-1,2,2,white);ctx.restore()
 }
 function paint(d,front=false){
   const q=d.boss,id=q.idCrypt;
   if(d.transition){
     cryptFx.hush();
     if(!front){cryptFx.decor(d);body(q);sigil(q.x,q.y,67+9*Math.sin(run.t*6),"#ff315e")}
     return
   }
   if(!front){
     if(d.skill>=0)cryptFx.announceArt(d,q,skills[id][d.skill],local(id)?deep.skills(id,underground()):0);
     cryptFx.decor(d);cryptFx.gather(d,q)
   }
   for(const f of d.fx){
     if(id===2||id===3){
       if(!front)cryptFx.under(f,d,q);
       if(tyrant.layer(f,front)||tyrant.paint(f,d,q,missile,front)||front)continue;
       abyss.paint(f)
     }else if(id===5&&yopippi.paint(f,d,q,front))continue;
     else if(f.kind==="halo"){if(front)cryptFx.halo(f,run.player)}
     else cryptFx.paint(f,d,q,front,thrown)
   }
 }
 function hud(d){
   const q=d.boss,id=q.idCrypt,seal=id===2||id===3;
   const rage=(id===1||id>=4)&&q.hp<=q.maxHp*.5;
   hudValue(ui["boss-name"],"textContent",q.type.name+(rage?"【激昂】":""));
   hudValue(ui["boss-hp"],"max",q.maxHp);
   hudValue(ui["boss-hp"],"value",q.hp);
   const left=id===4&&q.last?q.linked.filter(e=>e.hp>0).length+"体残存　":"";
   hudValue(ui["crypt-action"],"textContent",left+(q.exposed?"結界崩壊　攻撃好機！":skills[id][d.skill]||"出現"));
   const bar=ui["crypt-seal"];
   hudValue(bar,"hidden",!seal);
   if(seal){
     hudValue(bar,"className",q.exposed?"open":"");
     hudValue(bar,"value",q.exposed?clamp(d.cd/1.25,0,1):q.opening/opening)
   }
 }
 const portrait=id=>{load();return id===5?yopippi.portrait:id===4?eight.icons[0]:frames.get([0,100,200,400][id])};
 return {start,tick,paint,body,hud,load,portrait,names,skills,trident,sealedHit}
})();

 // Destruction arts. Poses follow the live attack clock, including early wall impacts.
const abyss=(()=>{
 const {sin,cos,PI,round}=Math, tau=PI*2;
 const cache=new Map();
 const heat=["#461730","#882039","#e4381a","#ff7321","#ffbc35","#fff69c","#fffef2"];
 function stamp(im,x,y,w,h){
   ctx.drawImage(im,round(x-w/2),round(y-h/2),round(w),round(h))
 }
 function body(q,d,frames){
   const t=d.age,k=d.skill,crush=d.fx.find(f=>f.kind==="crush");
   let key=400+Math.floor(run.t*6)%5,y=sin(run.t*5)*3,s=172,tilt=0;
   if(q.hp<=0)key=620+clamp(4-Math.floor(d.transition*4.5),0,4);
   else if(k===0){
     key=crush?(crush.t<0?503:504):t<.42?500:t<.68?501:t<1.23?502:504;
     if(key===502){s=194;tilt=clamp(Math.sin(d.fx.find(f=>f.kind==="dash")?.a||0)*q.facing,-.55,.55)}
     if(crush)y=crush.t<0?-32*sin(-crush.t*PI/.33):10*(1-crush.t/.36)
   }else if(k===1){
     key=t<.31?510:t<.94?511:510+Math.floor(t*9)%2;
     if(t>=.94&&t<2.1){tilt=.05*sin(t*38);s+=5*sin(t*32)}
   }else if(k===2){
     key=t<1.75?410+Math.floor(t*9)%5:t<2.05?503:t<2.4?504:410+Math.floor(t*7)%5
   }else if(k===3){
     key=t<.46?510:t<1.94?511:604
   }else if(k===4){
     key=t<.42?610:t<1.18?510:t<2.15?503:t<2.57?504:614;
     y-=t<2.15?Math.min(1,t*2)*42:0;
     if(q.exposed)s=159
   }
   const im=frames.get(key);
   ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(round(q.x),round(q.y));
   for(let j=-3;j<=3;j++)plot(0,56+j*3,96-j*j*8,3,"#10081788");
   ctx.scale(q.facing||1,1);ctx.translate(0,round(y-8));ctx.rotate(tilt);
   if(im?.naturalWidth)stamp(im,0,0,s,s);else pixelRing(0,0,35,"#ffbb54",4);
   ctx.restore()
 }
 // Pixel clusters with a hot rim, then a broken crust as the plume cools.
 function cloud(frame){
   const name="ash"+frame;
   if(cache.has(name))return cache.get(name);
   const c=document.createElement("canvas");c.width=c.height=49;
   const g=c.getContext("2d");
   for(let y=-24;y<=24;y++)for(let x=-24;x<=24;x++){
     const a=Math.atan2(y,x),r=Math.hypot(x,y);
     const lobe=sin(a*7+frame*.34)+.68*cos(a*11-frame*.52)+.34*sin(x*2+y*3);
     const v=20-r+lobe*2.5;
     if(v<0||frame>4&&v>26-frame*3+lobe)continue;
     const n=v*.35+1+sin(x*.55+frame)*cos(y*.5)*1.7-frame*.37;
     g.fillStyle=heat[clamp(Math.floor(n),0,6)];g.fillRect(x+24,y+24,1,1)
   }
   cache.set(name,c);return c
 }
 function blast(r,u,stone){
   const edge=r*Math.sqrt(u),frame=Math.floor(u*8);
   ctx.globalAlpha=1-u*u;
   for(let j=0;j<14;j++){
     const a=j*tau/14,b=edge*(.69+.3*sin(j*72)**2),x=cos(a),y=sin(a);
     if(stone){
       pixelLine(0,0,x*b*.58,y*b*.58,"#321324",10);
       pixelLine(x*b*.58,y*b*.58,x*b-y*8,y*b+x*8,"#ff8f35",4);
       plot(x*b,y*b-29*sin(PI*u),10,11,"#382137");plot(x*b-2,y*b-3-29*sin(PI*u),7,4,"#ffbc68")
     }else{
       pixelLine(x*b*.68,y*b*.68,x*b,y*b,j%2?"#ff8a25":"#ffde79",4);
       if(j%2)stamp(cloud(frame),x*b*.56,y*b*.56,edge*.86,edge*.86)
     }
   }
   pixelRing(0,0,round(edge),u<.5?"#ffeb93":"#e54929",5);
   const s=10+edge*(stone?.82:1.25);stamp(cloud(frame),0,0,s,s)
 }


 // The lunge and the landing. Everything else is drawn by tyrant.js.
 function paint(f){
   const {x,y,a,r,t,kind:k}=f,u=t<0?1+t/f.delay:clamp(t/f.life,0,1);
   ctx.save();ctx.translate(round(x),round(y));ctx.imageSmoothingEnabled=false;
   if(k==="dash"){
     ctx.rotate(a);
     if(t<0){
       const len=f.speed*f.life;
       ctx.fillStyle="#ff441c28";ctx.fillRect(0,-r,len,r*2);
       for(let i=0;i<6;i++){
         const p=len*(i+u)/6;
         for(const side of [-1,1])pixelLine(p-10,side*7,p,0,"#ffbf75",3)
       }
       for(const side of [-1,1])pixelLine(0,side*r,len,side*r,"#ff765a",3)
     }else for(let j=-3;j<=3;j++){
       const tail=60+65*(1+sin(39*t+j*6.8));
       pixelLine(-tail,j*10,-38,j*8,"#a61632",7);
       pixelLine(-tail*.85,j*10,-41,j*8,"#ffbf42",3)
     }
   }else if(t<0){
     plot(0,0,3,32,"#ffba61");plot(0,0,32,3,"#ffba61");
     pixelRing(0,0,r,"#ff6748",4);
     pixelRing(0,0,round(r*(1-u)),"#ffca75",3);
     for(let j=0;j<8;j++){
       const b=t*.65+j*tau/8,dx=cos(b),dy=sin(b);
       pixelLine(dx*r,dy*r,dx*(r-14),dy*(r-14),"#fff3ac",4)
     }
   }else blast(r,u,true);
   ctx.restore()
 }
 return {body,paint}
})();
