"use strict";
const angelTitle="蜉ｩ縺代※縺上□縺輔＞縲?";
const angelEyes=[[-455,-310],[-42,-270],[477,-371],[-498,259],[127,354],[397,155]];
const angelArts=["異界・まじきち砲","白翼の断層","万面の螺旋","日蝕・六眼光輪","連鎖する絶叫","熾天の十字葬"];
function ascend(e){
  const hp=Math.round((e.total||e.maxHp)*1.5);
  const boss={x:e.x,y:e.y,type:{...e.type,name:angelTitle,size:78},hp,maxHp:hp,total:hp,
    tuning:e.tuning,overdrive:true,hit:0,charge:0,fx:[],angel:true,clock:0,phase:0,fire:.75,beat:0};
  run.enemies=[boss];run.ascent={t:0};
  run.guard=null;run.morph=0;run.threats=[];run.waves=[];run.bullets=[];run.numbers=[];
  run.effects=[];run.tools=[];run.spells=[];run.particles=[];run.embers=[];run.dive=null;run.cue=null;
  if(run.op)run.op.volley=null;
  for(const p of [run.player,run.partner])if(p)p.fusionBleed=0;
  run.noticeTime=0;ui.notice.hidden=true;ui["boss-hud"].hidden=true;
  syncMusic();sample("shock",.5);
}
function riseAngel(dt){
  const a=run.ascent;
  a.t+=dt;
  if(a.t>=2.3&&a.t-dt<2.3)sample("boom",.55);
  if(a.t>=3.05&&a.t-dt<3.05)sample("cut",.45);
  if(a.t<5.8)return;
  run.ascent=null;
  const e=run.enemies.find(n=>n.angel);
  e.x=run.player.x;e.y=run.player.y-210;
  syncMusic();updateHud();announce(angelTitle,1.8);
}
function flareEye(x,y,r){
  ctx.save();ctx.translate(x,y);
  const g=ctx.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,"#fff");g.addColorStop(.22,"#ff1824");g.addColorStop(1,"#ff001000");
  ctx.fillStyle=g;ctx.fillRect(-r,-r,2*r,2*r);
  ctx.scale(3,.11);ctx.fillRect(-r,-r,r*2,r*2);
  ctx.fillStyle="#fff";ctx.fillRect(-r*.25,-r*.27,r*.5,r*.54);ctx.restore();
}
// Coordinates are normalized to the 3200-square concept image.
function angelBody(x,y,w,t,opacity,eye){
  ctx.save();ctx.translate(x,y);ctx.scale(w/3200,w/3200);
  const img=enemyArt.seraph.image;
  ctx.globalAlpha=opacity;
  // Keep the halo intact. Bend the primaries progressively towards their tips.
  const lift=126*Math.sin(t*4)+30*Math.sin(t*7);
  const scale=img.width/3200;
  ctx.drawImage(img,800*scale,0,1600*scale,img.height,-800,-1460,1600,3200);
  for(let i=0;i<12;i++){
    const x=800+i*40,y=lift*(i/12)**2;
    for(const u of [x,-x-40])ctx.drawImage(img,(1600+u)*scale,0,40*scale,img.height,u,y-1460,40,3200);
  }
  ctx.globalAlpha=eye;
  for(const [u,v] of angelEyes)flareEye(u,v,105+18*Math.sin(t*6));
  ctx.restore();
}
function showAscent(w,h){
  const t=run.ascent.t,beat=Math.max(0,1-Math.abs(t-2.3)*3);
  const shake=t<2.3?2+t*4:beat*32+Math.max(0,1-Math.abs(t-3.1)*5)*12;
  ctx.save();ctx.fillStyle="#050208";ctx.fillRect(0,0,w,h);
  ctx.translate(w/2+shake*Math.sin(137*t),h/2+shake*Math.cos(93*t));
  if(t<2.4){
    const f=t/2.4,r=Math.min(w,h)*.43*(1-f*f);
    ctx.drawImage(enemyArt.fusion0.image,-r*.65,-r*.52,r*1.3,r*1.18);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6+(j%2?1:-1)*(t+2*t*t);
      const x=r*Math.cos(a),y=r*.79*Math.sin(a*1.03);
      for(let k=0;k<3;k++){
        ctx.beginPath();ctx.moveTo(0,0);
        ctx.bezierCurveTo(-y,x,x+60*Math.sin(t*12+j),y+60*Math.cos(t*11+j),x,y);
        ctx.strokeStyle=["#651354","#dc3266","#ffeab6"][k];ctx.lineWidth=[14,6,2][k]*(1-f);ctx.stroke();
      }
      if(j%2)fusionFace((j>>1)%5,x,y,12+r*.16);
      else fusionIcon(fusionGear[j>>1],x,y,a+t*4,24+r*.27);
    }
  }
  if(t>2.64&&t<4.75){
    ctx.textAlign="center";ctx.font="bold 16px monospace";
    ctx.fillStyle="#aededa";ctx.fillText("受信  06 / 06   ｜   "+"助けてください".slice(0,Math.floor((t-2.64)*10)),0,h*.37,w*.88);
  }
  if(t>3){
    const f=clamp((t-3.48)/1.85,0,1);
    angelBody(0,-h*.04,Math.min(w*1.13,h*1.6)*(1.15-.2*f),t,f*f,clamp((t-3)*7,0,1));
    ctx.globalAlpha=clamp((t-4.75)*6,0,1);ctx.textAlign="center";ctx.font="bold "+Math.min(34,w/19)+"px monospace";
    ctx.fillStyle="#a60019";ctx.fillText(angelTitle,3,h*.39+2);ctx.fillStyle="#fff2cf";ctx.fillText(angelTitle,0,h*.39);
  }
  ctx.restore();
  if(beat){ctx.save();ctx.globalAlpha=beat;ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);ctx.restore()}
}


function angelVolley(e,p,id){
  const tau=2*Math.PI,hard=e.hp<=e.maxHp*.45,final=e.hp<=e.maxHp*.2;
  const aim=Math.atan2(p.y-e.y,p.x-e.x);
  function add(kind,x,y,a,wait,life,r,speed=0,bend=0){
    e.fx.push({kind,x,y,a,t:-wait,life,r,speed,bend,face:Math.floor(Math.random()*5)});
  }
  announce(angelArts[id],1);
  switch(id){
    case 0:
      for(let k=0;k<(hard?5:4);k++){
        const base=Math.random()*tau;
        for(let j=0;j<(hard?3:2);j++){
          const a=base+j*.38;
          add("gun",p.x+310*Math.cos(a),p.y+310*Math.sin(a),a+Math.PI,1.32+k*1.38,.61,96);
          const q=e.fx.at(-1);
          q.len=1450;
          q.faces=Array.from({length:52},()=>({id:Math.floor(Math.random()*5),x:Math.random(),y:Math.random()*2-1}));
        }
      }break;
    case 1:
      for(let k=0;k<5;k++){
        const hole=(k%3-1)*3;
        for(let j=-13;j<=13;j++)if(Math.abs(j-hole)>1){
          const sign=k%2?1:-1;
          add("wall",p.x+j*39,p.y-sign*350,sign*Math.PI/2,.38+k*.58,2.65,14,hard?410:345);
        }
      }break;
    case 2:
      for(let k=0;k<13;k++)for(let j=0;j<10;j++){
        if(j===k%10)continue;
        const a=aim+j*tau/10+k*.16;
        add(k%3?"spark":"face",e.x,e.y,a,.52+k*.16,3.4,10,230+25*(k%4),k%2?.32:-.32);
      }break;
    case 3:
      for(let j=0;j<6;j++){
        add("ray",e.x,e.y,aim+j*tau/6,1.15,3.25,12,0,hard?.85:.62);
        e.fx.at(-1).eye=[0,1,2,5,4,3][j];
      }
      break;
    case 4:
      for(let k=0;k<16;k++){
        const a=k*2.4,r=k%4*75;
        add("mine",p.x+r*Math.cos(a),p.y+r*Math.sin(a),a,.94+k*.17,.32,87);
      }break;
    case 5:
      for(let k=0;k<3;k++){
        for(const side of [-1,1])add("cross",p.x,p.y,side*Math.PI/4+k*.42,.95+k*.91,.31,22);
        for(let j=0;j<8;j++){
          const a=j*tau/8+k*.25;
          for(let l=-2;l<=2;l++)add("face",p.x+420*Math.cos(a),p.y+420*Math.sin(a),a+Math.PI+l*.14,.45+k*.82,2.8,10,265);
        }
      }break;
  }
  if(hard&&id!==2){
    for(let k=0;k<(final?5:3);k++)for(let j=0;j<14;j++)
      add("spark",e.x,e.y,aim+j*tau/14+k*.21,.72+k*.67,3,8,245);
  }
  e.fire=[hard?8:6.6,4.2,3.8,4.95,4.3,4.6][id]-(hard?.35:0)-(final?.35:0);
}
function tickAngel(e,p,dt){
  const t=e.clock+=dt;
  if(!e.discharged&&e.hp<=e.maxHp*.3)startSignal(e,p);
  if(e.endSignal)return tickSignal(e,dt);
  const a=t*.66+Math.sin(t*.81)*.56;
  const dx=p.x+Math.cos(a)*255-e.x,dy=p.y+Math.sin(a)*183-e.y;
  const f=Math.min(1,dt*2.5);
  e.x+=dx*f;e.y+=dy*f;
  if((e.fire-=dt)<=0)angelVolley(e,p,e.phase++%6);
  if((e.beat-=dt)<=0){
    e.beat=e.hp<e.maxHp*.45?1.35:2.15;
    for(const side of [-1,1]){
      const x=e.x+side*115,y=e.y-34;
      for(let k=-1;k<=1;k++)e.fx.push({kind:"wing",x,y,a:Math.atan2(p.y-y,p.x-x)+k*.24,t:-.42,life:2.65,r:10,speed:320,bend:side*.14});
    }
  }
  let n=0;
  for(const q of e.fx){
    q.t+=dt;
    if(q.t>=q.life)continue;
    const beam=q.kind==="gun"||q.kind==="cross"||q.kind==="ray";
    if(q.kind==="ray")alignEye(e,q);
    if(q.t<0){
      if(q.kind==="gun"&&q.t<-1.08)q.a=Math.atan2(p.y-q.y,p.x-q.x);
    }else{
      if(q.t<dt&&beam&&q.face%2===0)sample("cut",.18,.1);
      q.a+=dt*q.bend;
      const c=Math.cos(q.a),s=Math.sin(q.a);
      q.x+=c*q.speed*dt;q.y+=s*q.speed*dt;
      if(q.kind==="mine"&&q.t<dt)sample("boom",.25,.12);
      for(const hero of [run.player,run.partner]){
        if(!hero||hero.hp<=0)continue;
        const x=hero.x-q.x,y=hero.y-q.y;
        const along=x*c+y*s;
        const touch=beam?Math.abs(x*s-y*c)<q.r+5&&along>=(q.kind==="cross"?-1150:0)&&along<=(q.len||1150):x*x+y*y<(q.r+5)**2;
        if(touch&&hurt(beam?30:q.kind==="mine"?26:16,undefined,hero,true))hero.fusionBleed=2;
      }
    }
    e.fx[n++]=q;
  }
  e.fx.length=n;
}
function alignEye(e,q){
  const [u,v]=angelEyes[q.eye],k=(385+10*Math.sin(e.clock*4))/3200;
  q.x=e.x+u*k;q.y=e.y+v*k;
}
const quill=document.createElement("canvas");
quill.width=32;quill.height=16;
{
  const pen=quill.getContext("2d");
  for(let j=3;j<=30;j++){
    const y=10-Math.round(Math.sin(j*.11)*4),h=Math.round(Math.sin((j-3)*.116)*5);
    for(let v=-h-1;v<=h+1;v++){
      if(Math.abs(v)>2&&(j-Math.abs(v)+32)%7===0)continue;
      pen.fillStyle=Math.abs(v)>h?"#31144f":v===0?"#ffdf83":v>=h-1?"#9963ce":v<0?"#ffffff":"#dfd5ff";
      pen.fillRect(j,y+v,1,1);
    }
  }
  pen.fillStyle="#fff9c2";pen.fillRect(0,10,6,1);
}
function drawAngel(e){
  if(e.endSignal)return;
  const t=e.clock;
  ctx.save();
  angelBody(e.x,e.y,385+10*Math.sin(t*4),t,1,.93);
  for(const q of e.fx){
    if(q.t< (q.kind==="gun"?-1.32:q.kind==="ray"?-1.15:-.78)||q.t<0&&q.kind==="spark")continue;
    if(q.kind==="ray")alignEye(e,q);
    const hot=q.t>=0;
    ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a);
    if(q.kind==="gun"){
      drawFacePortal(q,t);
      if(hot)drawFaceStream(q,q.t,q.r);
      else{
        plot(q.len/2,0,q.len,2*q.r,"#bb277331");
        for(const side of [-1,1])pixelLine(0,side*q.r,q.len,side*q.r,"#ff6476",3);
      }
    }else if(q.kind==="cross"||q.kind==="ray"){
      const w=q.r*2;
      for(const [color,size] of hot?[["#ff153350",w+14],["#fe1833",w],["#ffae45",w*.61],["#fffbea",w*.32]]:[["#ed183c35",w],["#ffba77",2]]){
        ctx.fillStyle=color;ctx.fillRect(q.kind==="ray"?0:-1150,-size/2,q.kind==="ray"?1150:2300,size);
      }
      if(hot){
        for(let j=0;j<33;j++){
          const d=(j*37+t*570)%1150,side=(j%2?1:-1);
          plot(d,side*(q.r+(j*7)%9),5+j%5*3,2,j%3?"#ff7427":"#fff893");
        }
      }
      ctx.rotate(-q.a);
      if(q.kind==="ray")flareEye(0,0,hot?23:13);
      else pixelRing(0,0,hot?32:23,"#ffcc70",2);
    }else if(q.kind==="mine"){
      if(!hot){
        pixelRing(0,0,q.r,"#ff7250",2);pixelRing(0,0,-q.t*q.r,"#ffe48c",3);
        ctx.rotate(-q.a);fusionFace(q.face,0,0,26);
      }else{
        ctx.fillStyle="#ff432466";ctx.beginPath();ctx.arc(0,0,q.r,0,7);ctx.fill();
        for(let j=0;j<65;j++){
          const a=j*2.4,d=Math.min(q.r-6,(q.t+.02)*(120+j%11*23));
          const x=Math.round(Math.cos(a)*d/3)*3,y=Math.round(Math.sin(a)*d/3)*3;
          plot(x,y,15,15,"#ba1831");plot(x,y,12,9,"#ff7122");plot(x,y,6,6,"#fff8b3");
        }
        pixelRing(0,0,q.r,"#fff5a2",4);
      }
    }else{
      ctx.globalAlpha=hot?1:.52;
      if(q.kind==="face"){plot(-12,0,22,5,"#b9186a");plot(-20,0,18,2,"#ffcf67");ctx.rotate(-q.a);fusionFace(q.face,0,0,q.r+2)}
      else if(q.kind==="spark"){
        const violet=q.bend>0;
        for(let j=-7;j<=3;j++){
          const r=j<0?8+j:8-j*2;
          plot(j*3,0,3,r*2,violet?"#561970":"#760e30");
          plot(j*3,0,3,r*1.5,violet?"#cf68ff":"#ff4620");
          if(j>-5)plot(j*3,0,3,r*.8,"#fff4b6");
        }
      }else{
        ctx.imageSmoothingEnabled=false;
        ctx.drawImage(quill,-32,-16,64,32);
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

const endBeats=[3.6,5.25,6.85,8.4,9.9,11.35];
function startSignal(e,p){
  ashNoise??=buildAsh();
  e.discharged=true;
  e.fx.length=0;
  run.threats.length=0;
  if(run.op)run.op.volley=null;
  const route=[];
  let a=Math.random()*Math.PI*2;
  const direction=Math.random()<.5?1:-1;
  for(let i=0;i<6;i++){
    a+=direction*(.88+Math.random()*.18);
    route.push({x:p.x+192*Math.cos(a),y:p.y+192*Math.sin(a),r:104-i*4});
  }
  e.endSignal={t:0,x:p.x,y:p.y,route,i:0,last:-2};
  run.noticeTime=0;ui.notice.hidden=true;
  sample("shock",.5);
}
function tickSignal(e,dt){
  const s=e.endSignal,t=s.t+=dt;
  e.x+=(s.x-e.x)*dt*4;e.y+=(s.y-88-e.y)*dt*4;
  if(t<3.5&&Math.floor(t*2)!==Math.floor((t-dt)*2))sample("click",.35,.08,1+t*.14);
  if(s.i<6&&t>=endBeats[s.i]){
    const spot=s.route[s.i];
    for(const p of [run.player,run.partner]){
      if(!p||p.hp<=0||Math.hypot(p.x-spot.x,p.y-spot.y)<=spot.r)continue;
      hurt(p.maxHp*(s.i===5?.95:.62),undefined,p,true,true);
    }
    s.last=t;
    sample("boom",s.i===0?.84:.5,.12,.68+s.i*.09);
    s.i++;
  }
  if(t>=12.65){
    delete e.endSignal;
    e.fire=1.45;e.beat=1.45;
    announce("受信途絶　／　制御核露出",1.3);
  }
}
function shakeSignal(s){
  const k=Math.max(0,1-(s.t-s.last)*2.8)*(s.i===1?14:6);
  ctx.translate(Math.round(k*Math.sin(s.t*131)),Math.round(k*Math.cos(s.t*91)));
}
// A tiled turbulence field keeps the fire coherent as it rises. Palette-indexed at 20 fps.
const fallout=document.createElement("canvas");
fallout.width=440;fallout.height=260;
const ashBrush=fallout.getContext("2d"),ashFrame=ashBrush.createImageData(440,260);
const ashPixels=new Uint32Array(ashFrame.data.buffer);
const fireColors="100c20 201122 351228 53162a 77212a a52c22 d43c1a f35a1c ff841e ffad2c ffd44b fff198 fffbd6 fffff9".split(" ").map(h=>0xff000000|parseInt(h.slice(4),16)<<16|parseInt(h.slice(2,4),16)<<8|parseInt(h.slice(0,2),16));
let ashNoise,ashTick=-1;
function buildAsh(){
  const map=new Float32Array(512*512);
  let seed=177;
  for(let n=8;n<=512;n*=2){
    const grid=Float32Array.from({length:n*n},()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296-.5);
    const step=512/n,weight=2*Math.pow(8/n,.52);
    for(let j=0;j<512;j++){
      const y=j/step,a=(y|0)*n,b=(a+n)%grid.length,v=y%1;
      for(let i=0;i<512;i++){
        const x=i/step,l=x|0,r=(l+1)%n,u=x%1;
        map[j*512+i]+=weight*((1-v)*(grid[a+l]*(1-u)+grid[a+r]*u)+v*(grid[b+l]*(1-u)+grid[b+r]*u));
      }
    }
  }
  return map;
}
function cloudFrame(time){
  const frame=Math.floor(time*20);
  if(frame===ashTick)return fallout;
  ashTick=frame;
  const t=frame/20,g=1-Math.exp(-2.7*t),lift=124*(1-Math.exp(-2*t)),top=202-lift;
  const noise=ashNoise??=buildAsh();
  for(let y=0;y<260;y++){
    const row=((y+Math.floor(t*18))&511)*512,swirl=((y*2+Math.floor(t*27))&511)*512;
    const dy=y-top;
    for(let x=0;x<440;x++){
      const dx=x-220,d=Math.abs(dx),n=noise[row+x],m=noise[swirl+((x*2+80)&511)];
      const warp=n*13+m*6,edge=d+warp;
      const crown=Math.hypot(dx*.44,dy+7*g-.00048*dx*dx)-g*54+warp;
      const trunk=edge-g*(24+.0029*(dy-78)**2);
      const dust=214-y+warp-d*.065;
      const shape=Math.min(crown,trunk,dust);
      let light=3+y*.033-d*.017+n*2+Math.max(0,5-Math.abs(y-197)*.17);
      if(shape<0){
        const ridge=Math.abs(Math.sin(4*n+2*m+dy*.042+t*.8));
        light=3+4*ridge+m*2.8+Math.max(0,6+shape*.36)+Math.max(0,4-Math.abs(y-174)*.07);
        if(crown<0)light+=dy*.049-1;
        if(dust<0)light-=(y-215)*.095;
      }else light+=Math.max(0,4-shape*.26);
      const fireball=17-Math.hypot(dx,y-170)/(5+70*g)-t*5+n*2;
      ashPixels[y*440+x]=fireColors[Math.max(0,Math.min(13,Math.max(light,fireball)|0))];
    }
  }
  ashBrush.putImageData(ashFrame,0,0);
  return fallout;
}
function paintCataclysm(t,x,y,w,h,age){
  ctx.save();ctx.translate(x,y);ctx.scale(w/440,h/260);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(cloudFrame(t),0,0);
  const u=1-Math.exp(-2*t);
  for(let k=0;k<3;k++){
    const v=(t*.52+k/3)%1;
    ctx.globalAlpha=.75*(1-v);
    ctx.strokeStyle="#fff7bc";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.ellipse(220,180-u*(66+v*43),u*(60+185*v),v*17,0,0,7);ctx.stroke();
  }
  ctx.globalAlpha=1;
  // Backlit industrial skyline swallowed by the pressure front.
  for(let j=0;j<60;j++){
    const d=Math.abs(j-30),collapse=clamp(1-(t-.02*d)*1.4,0,1);
    const height=Math.floor((8+(j*31%19)+(j%7===0?31:0))*collapse);
    ctx.fillStyle="#2a1021";ctx.fillRect(j*8,213-height,9,height);
    ctx.fillStyle="#ffca65";
    for(let r=4;r<height;r+=5)ctx.fillRect(8*j+2,213-r,3,2);
  }
  for(let j=0;j<260;j++){
    const v=(j*.713+t*(.18+j%9*.031))%1,a=j*2.4;
    const px=220+Math.cos(a)*315*v,py=192+Math.sin(a)*247*v+v*v*64;
    ctx.fillStyle=j%5===0?"#27121d":j%2?"#ffe6a0":"#ff9626";
    ctx.fillRect(px|0,py|0,j%3+1,j%4+1);
    if(j%4===0){ctx.fillRect((px-3*Math.cos(a))|0,(py-3*Math.sin(a))|0,2,1)}
  }
  if(age<.6){
    ctx.globalAlpha=(1-age/.6)*.68;
    ctx.strokeStyle="#fff8b1";ctx.lineWidth=6;
    ctx.beginPath();ctx.ellipse(220,196,age*680,age*220,0,0,7);ctx.stroke();
  }
  ctx.restore();
}
function signalFace(id,x,y,r){
  const [u,v]=[[1255,1170],[1610,1100],[1940,1150],[1270,1740],[1610,1850],[2010,1700]][id];
  const img=enemyArt.seraph.image,k=img.width/3200;
  ctx.save();pixelRing(x,y,r+1,"#ffcf69",2);
  ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.clip();
  ctx.drawImage(img,(u-210)*k,(v-210)*k,420*k,420*k,x-r,y-r,r*2,r*2);ctx.restore();
}
function drawSignal(s,c,w,h){
  const {t,i,route}=s,age=t-s.last,spot=route[i],next=route[i+1];
  const x=c.x-w/2,y=c.y-h/2;
  ctx.save();
  ctx.fillStyle="#140815b8";ctx.fillRect(x,y,w,h);
  if(t<3.6){
    const size=320*Math.min(1,(3.6-t)*1.8);
    angelBody(s.x,s.y-88,size,t,.85,1);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3+t*t,r=200*(1-t/3.6);
      signalFace(j,s.x+r*Math.cos(a),s.y+r*Math.sin(a),17);
    }
    flareEye(s.x,s.y,10+t*16);
  }else{
    ctx.imageSmoothingEnabled=false;
    paintCataclysm(t-3.6,x-16,y-16,w+32,h+32,age);
    if(age<.44){
      ctx.globalAlpha=1-age/.44;
      ctx.fillStyle=i===1?"#fff8d2bb":"#ff72082a";ctx.fillRect(x,y,w,h);
      pixelRing(s.x,s.y,age*1020+1,"#ffdc76",7);
      ctx.globalAlpha=1;
    }
    for(let j=0;j<95;j++){
      ctx.fillStyle=j%3?"#ffe6b4":"#ed5721";
      ctx.fillRect(x+(j*173+t*32)%w,y+(j*73+t*(32+j%51))%h,2,3);
    }
  }
  if(spot){
    if(next){
      ctx.setLineDash([5,6]);ctx.strokeStyle="#ffcf69";ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(spot.x,spot.y);ctx.lineTo(next.x,next.y);ctx.stroke();ctx.setLineDash([]);
      pixelRing(next.x,next.y,next.r,"#341529",7);pixelRing(next.x,next.y,next.r,"#ffcf69",3);
      signalFace(i+1,next.x,next.y,12);
    }
    const inside=Math.hypot(c.x-spot.x,c.y-spot.y)<=spot.r;
    ctx.fillStyle=inside?"#005965ed":"#002439ee";ctx.beginPath();ctx.arc(spot.x,spot.y,spot.r,0,7);ctx.fill();
    pixelRing(spot.x,spot.y,spot.r,"#021124",9);pixelRing(spot.x,spot.y,spot.r,"#75fff5",5);
    pixelRing(spot.x,spot.y,spot.r+Math.min(45,(endBeats[i]-t)*46),"#fffce0",2);
    if(!inside){
      ctx.save();ctx.translate(c.x,c.y);ctx.rotate(Math.atan2(spot.y-c.y,spot.x-c.x));
      for(let j=-4;j<=4;j++){ctx.fillStyle="#002033";ctx.fillRect(40-Math.abs(j)*3,j*3-2,12,7);ctx.fillStyle="#74ffed";ctx.fillRect(42-Math.abs(j)*3,j*3,8,3)}
      ctx.restore();
    }
  }
  ctx.fillStyle="#160c26ac";ctx.beginPath();ctx.arc(c.x,c.y,24,0,7);ctx.fill();
  const line=t<1.1?"第六実験場　／　起爆中止要請":t<2.1?"中止権限なし　／　自動執行":spot?"水色の円へ　　"+(i+1)+" / 6　　"+(endBeats[i]-t).toFixed(2):"応答なし";
  const bottom=c.y+h*.46;
  ctx.fillStyle="#120912ed";ctx.fillRect(c.x-165,bottom-42,330,55);
  ctx.textAlign="center";ctx.font="bold 18px monospace";ctx.fillStyle="#ffaf68";
  ctx.fillText("★  奥義　オワリ  ★",c.x,bottom-21);
  ctx.font="bold 14px monospace";ctx.fillStyle="#94ffef";ctx.fillText(line,c.x,bottom);
  ctx.restore();
}
