"use strict";
const naitoPhase="セーフモード解除「排除」";

function districtStreets(tier,w,h,cx,cy,box,random){
  if(tier==="easy"){
    // Electric tram boulevard with a pair of lit pedestrian crossings.
    box(0,0,w,h,"#36798342");
    for(const y of [cy-75,cy+85]){
      box(0,y-20,w,40,"#233b4e");
      for(const side of [-1,1]){
        box(0,y+side*19,w,2,"#98bdc8");
        box(0,y+side*14,w,1,"#5c8292");
        for(let x=4;x<w;x+=24)box(x,y+side*6,13,1,"#bca576");
      }
      for(const x of [cx-72,cx+36])for(let i=-3;i<=3;i++)box(x,y+i*4,11,2,"#91a8ae");
    }
    for(let x=28;x<w;x+=82){
      for(const y of [cy-96,cy+65]){
        box(x,y-13,2,15,"#162937");box(x,y-14,8,2,"#acc7cb");
        box(x+3,y-12,5,2,"#a1fbff");
      }
    }
  }else{
    // Old wagon roads and timber fences beneath the first railway.
    box(0,0,w,h,"#756459");
    for(let i=0;i<9500;i++){
      const x=random(w),y=random(h);
      box(x,y,2+random(10),1+random(3),i%3?"#a9bbbc47":"#392c314d");
    }
    for(let x=0;x<w;x++){
      const y=cy+Math.round(21*Math.sin(x*.019));
      box(x,y-17,1,34,"#584c46");
      for(const j of [-9,-5,5,9])box(x,y+j,1,2,"#99816a");
    }
    for(let y=0;y<h;y++){
      const x=cx+Math.round(10*Math.sin(y*.036));
      box(x-16,y,33,1,"#584c46");
      for(const j of [-9,-5,5,9])box(x+j,y,2,1,"#917766");
    }
    for(let i=0;i<1450;i++)box(random(w),random(h),3+random(9),1,"#d9dfdb53");
  }
}
function districtBuilding(tier,x,y,b,rand,star,halo){
  if(tier==="easy"){
    // Stepped towers, illuminated crowns and glass-fronted side wings.
    if(y>330&&y<420)y+=42;
    if(y>490)x-=70;
    const levels=5+rand(4),roof=y-9*levels;
    b(x-29,y-5,63,24,"#15253899");
    for(const s of [-1,1]){
      const u=x+22*s;
      b(u-9,y-28,18,41,"#162d44");b(u-8,y-26,16,36,"#62859a");
      for(let i=0;i<5;i++)b(u-7,y-24+i*7,14,4,i%2?"#9dd9db":"#314965");
      b(u-10,y-29,20,2,"#b3d8db");
    }
    b(x-16,roof,33,y-roof+14,"#132134");
    b(x-14,roof+1,29,y-roof+10,"#53728b");
    for(let j=0;j<levels;j++){
      b(x-13,roof+3+j*9,27,6,"#183b59");
      for(let i=-2;i<=2;i++)b(x+i*5-1,roof+4+j*9,3,4,rand(4)?(j%3?"#8be2ea":"#ffcf83"):"#38577a");
    }
    for(const s of [-1,1]){
      b(x+s*15,roof,2,y-roof+14,"#a2c2ca");
      b(x+s*12,roof+1,1,y-roof+9,"#e2bb79");
    }
    b(x-17,roof-2,35,3,"#c7dce2");b(x-10,roof-7,21,5,"#35526e");
    b(x-5,roof-11,11,4,"#889ead");b(x,roof-23,1,15,"#d6dfe0");
    star(x,roof-16,5,"#f05043");halo(x,roof-16,10,"#ff564884");
    b(x-8,y+2,17,12,"#25304a");b(x-5,y+4,10,9,"#f5bf75");b(x,y+4,1,9,"#613c41");
  }else{
    b(x-26,y-6,57,24,"#32283365");
    b(x-22,y-10,45,24,"#382f31");
    for(let j=0;j<7;j++)b(x-21,y-9+j*3,43,2,j%2?"#925b3b":"#77513c");
    b(x+11,y-29,5,17,"#633f38");b(x+10,y-30,7,2,"#ddbca2");
    for(let j=0;j<17;j++){
      const r=5+Math.round(j*1.25);
      b(x-r,y-26+j,r*2+1,1,j<5?"#c1cccc":j%3?"#423336":"#5c4040");
      for(const s of [-1,1])b(x+s*r-1,y-26+j,3,2,"#d7ddcf");
    }
    b(x-5,y-4,10,18,"#442c27");
    for(const s of [-1,1]){
      b(x+s*14-4,y-5,9,10,"#322930");
      b(x+s*14-3,y-4,7,7,"#f9b65b");
      b(x+s*14,y-4,1,8,"#653c27");b(x+s*14-3,y,7,1,"#653c27");
    }
    for(let j=0;j<6;j++)b(x-29+j*5,y+18,3,8,"#453439");
    b(x-30,y+20,31,2,"#aa8664");
  }
}

function openLaboratory(e){
  run.labIntro=3.2;
  run.cue=null;
  run.noticeTime=0;ui.notice.hidden=true;
  e.x=0;e.y=-53;
  for(const h of [run.player,run.partner]){
    if(!h)continue;
    const dx=(run.partner?(h===run.player?-46:46):0)-h.x,dy=125-h.y;
    h.x+=dx;h.y+=dy;
    for(const dog of patrol(h)){dog.x+=dx;dog.y+=dy}
  }
  playTone(61,1.2,"sawtooth");
}

function drawLaboratory(time){
  const age=run.labIntro>0?3.2-run.labIntro:run.finale?4:0;
  const lift=clamp((age-.5)/1.25,0,1);
  const light=age>0?"#ab85ff":"#6dd5d5";
  ctx.save();ctx.scale(3,3);
  const b=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
  // Recessed central blast doors and two copper induction towers.
  b(-52,-54,104,69,"#17172675");
  b(-46,-58,92,62,"#202734");b(-44,-56,88,58,"#505565");
  for(const s of [-1,1]){
    const x=s*42;
    b(x-8,-65,17,69,"#252535");b(x-6,-63,13,65,"#5b5c65");
    b(x-4,-80,9,18,"#302f41");b(x-1,-91,3,18,"#a19582");
    for(let i=0;i<4;i++)b(x-6,-78+i*4,13,2,"#bd7949");
    b(x-2,-92,5,4,light);
    for(let j=0;j<5;j++){
      b(x-5,-58+j*12,11,8,"#242137");b(x-3,-56+j*12,7,3,light);
    }
    b(x-9,-65,19,2,"#d6d3bb");
  }
  b(-34,-62,68,65,"#262131");b(-30,-53,60,55,"#101526");
  b(-32,-63,64,4,"#9b8774");
  b(-11,-69,22,12,"#212339");
  for(let i=0;i<3;i++)b(-6+5*i,-67,3,7,light);
  if(lift>0){
    for(let i=-8;i<=8;i++){
      const h=18+Math.round(18*Math.sin(i*4+age*6));
      b(3*i,-h-13,2,h+12,i%2?"#58299e":"#8651bc");
    }
  }
  for(const s of [-1,1]){
    const x=s<0?-30:Math.round(30*lift),w=30-Math.round(30*lift);
    if(w<1)continue;
    b(x,-53,w,54,"#495362");
    for(let j=0;j<9;j++)b(x,-52+j*6,w,2,"#293546");
    b(s<0?x+w-2:x,-53,2,54,light);
    for(let k=0;k<w-4;k+=6)b(x+k,-5,4,4,"#e3b550");
  }
  for(let i=0;i<4;i++)b(-33-i*2,3+i*3,66+4*i,2,"#848798");
  ctx.restore();
}
function drawEmergence(e){
  const t=3.2-run.labIntro,k=clamp((t-.74)/1.4,0,1);
  ctx.save();ctx.translate(0,e.y);
  const h=256*(1-(1-k)**2);
  if(k>0){
    ctx.save();ctx.beginPath();ctx.rect(-105,-220,210,336);ctx.clip();
    ctx.drawImage(enemyArt.naito.image,-96,116-h,192,256);ctx.restore();
    voidGate(0,116,90*k*clamp(run.labIntro/.6,0,1),"#c183ff",t*4);
    for(let i=0;i<32;i++){
      const f=(i*.381+t*.7)%1;
      plot(Math.sin(i*21)*102,99-f*220,3,7,i%3?"#c17bff":"#fff8dc");
    }
  }
  ctx.restore();
}
