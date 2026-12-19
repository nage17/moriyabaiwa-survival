"use strict";
// Rule, infantry weights, elite weights, palette, landmark bitmap, final volley.
const districts=[
 ["救援箱でHP15%回復","00012","838","51363c 865450 e8ac59","    r    /   rrr   /  rryrr  /   rrr   /  #####  /  #yyy#  / ##yry## / #rrrrr# /#########"],
 ["横切る急行を回避","11220","488","303e53 586778 f6af50","  #####  / #yyyyy# / #bb#bb# / #bb#bb# / ####### / #yrrry# / ####### /  #   #  "],
 ["記念塔から三方向砲撃","22201","883","504234 907648 fbd579","    y    /   yyy   / yy y yy / yy###yy /  #####  /   #b#   /  #####  / #bbbbb# /#########"],
 ["氷の裂け目で減速","11102","4448","21445e 497797 94f5ff","     b   /    by   / b  by  b/ by by bb/ bybyybb /  ybyyb  /  bbbb   "],
 ["弾薬庫を誘爆させる","00021","3338","4a3830 795541 ffa748","  y   y  / rrr rrr / #r# #r# / #r# #r# /#########/ #yyyyy# / ####### "],
 ["鉱脈で研究ポイント獲得","22001","884","363340 66516c e8a3ff","  b   y  / byb yyy /  bbbb   /#########/ #bbbbb# /  #####  /  #   #  "],
 ["深海の渦から脱出","11120","4443","10354d 1d5669 55ebeb","    y    /  #####  / ##bbb## / #bbybb# / #bbbbb# /  #####  / #  #  # /##  #  ##","深海双螺旋"],
 ["縦走する二両を回避","20002","8884","343944 666254 ffc369","      ## /     ##  /  #####  / #bbbbb# /#########/#y#####y#/ ##   ## " ,"左右交差弾"],
 ["毒沼の外に退避","01000","3334","253e39 47734e a3ee55","  #####  / #yyyyy# / #y#y#y# / #yyyyy# / ##y#y## / #bbbbb# / ####### ","毒牙追尾扇"],
 ["格子の隙間へ移動","12112","484","1f3846 38626c 52ffbf","#########/#bybybbb#/#bbybybb#/#bybbybb#/#########/#y#y#y#y#/#########","暗号格子"],
 ["赤星の中心で無敵獲得","02020","8383","502639 803749 ffcc66","    y    /    y    /yyyyyyyyy/ yyyyyyy /  yyyyy  /  yy yy  / y     y ","五芒星弾"],
 ["三つの封印から増援","012012","348","352947 644383 e7a6ff"," y  y  y /bbb b bbb/ bbb#bbb /  #b#b#  /   ###   /  ##b##  / ####### ","三竜開花"],
 ["墓標の間に剣雨","02222","8883","343844 60627a f7db99","   #y#   /   #y#   / ##yyy## /   #y#   /   #y#   /  #####  / ####### ","英霊の雨"],
 ["吹雪に逆らって進む","11011","4488","293857 50658b f0d8a8","    r    /  yyyyy  / ####### / #y#y#y# / #y#y#y# / #y#y#y# /#########","冬宮波状幕"],
 ["収束する電磁輪を回避","20212","8348","302b48 584575 cb93ff","    y    /  b # b  / b  #  b / b yyy b /  b # b  /   ###   /  #####  ","反転光輪"],
 ["実験区の安全な象限へ","01222","338844","392233 71405c ff697d","  #####  /   # #   /   # #   /  # b #  / #bybbb# /#bbbybbb#/#########","終局複合弾"]
];
function districtEnemy(medium,onigiri){
  const d=districts[run.op.i],pool=d[medium?2:1];
  return onigiri?20:Number(pool[Math.floor(Math.random()*pool.length)]);
}
function districtTile(i){
  const canvas=document.createElement("canvas");
  canvas.width=256;canvas.height=192;
  const c=canvas.getContext("2d"),[base,edge,light]=districts[i][3].split(" ").map(s=>"#"+s);
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  box(0,0,256,192,base);
  let seed=i+9;
  const rnd=n=>Math.floor(((seed=seed*16807%2147483647)/2147483647)*n);
  const dark="#101421",metal="#8791a3";
  for(let y=0;y<192;y+=16)for(let x=-16;x<256;x+=32){
    const a=x+y%32;
    box(a,y,32,16,"#090d182e");box(a+1,y+1,31,15,base);
    box(a+1,y+1,30,1,edge+"77");box(a+2,y+2,1,1,metal+"77");
    box(a+rnd(24),y+rnd(12)+2,2+rnd(5),1,edge+"88");
  }
  // District infrastructure, drawn into the tile once per sortie.
  for(const x of [32,224]){
    if([1,5,7].includes(i)){
      for(let y=0;y<192;y+=8)box(x-12,y,24,4,"#241f23");
      for(const a of [-8,8]){box(x+a,0,3,192,dark);box(x+a,0,1,192,metal)}
    }else if([3,6,8,13].includes(i)){
      for(let y=0;y<192;y+=3){
        const a=x+Math.round(6*Math.sin(y*Math.PI/48));
        box(a-14,y,28,3,dark+"99");box(a-14,y,2,3,edge);box(a+rnd(16)-10,y,5,1,light+"55");
      }
    }else if([4,9,14,15].includes(i)){
      box(x-4,0,10,192,dark);box(x-3,0,7,192,edge);box(x-2,0,1,192,metal);
      for(let y=0;y<192;y+=32){box(x-6,y,14,7,dark);box(x-4,y+2,10,2,light+"88")}
    }else{
      box(x-9,0,18,192,dark+"77");
      for(let y=0;y<192;y+=24){box(x-6,y,12,17,edge);box(x-4,y+2,8,12,"#842933");box(x-1,y+5,2,5,light)}
    }
  }
  c.globalAlpha=.55;
  for(let j=0;j<128;j++){
    const a=j*Math.PI/64,r=45+(i===11?8*Math.cos(3*a):0);
    box(Math.round(128+r*Math.cos(a)),Math.round(96+r*Math.sin(a)),2,2,edge);
    if(j%8===0)box(Math.round(128+50*Math.cos(a)),Math.round(96+50*Math.sin(a)),2,2,light);
  }
  const ink={"#":dark,y:light,b:edge,r:"#c23946"};
  const rows=districts[i][4].split("/");
  for(const [cx,cy,k] of [[128,96,5],[34,33,2],[222,162,2]]){
    c.globalAlpha=k===5?.68:.95;
    rows.forEach((row,y)=>[...row].forEach((key,x)=>{
      if(!ink[key])return;
      const u=cx+(x-4)*k,v=cy+(y-4)*k;
      box(u+1,v+2,k,k,dark);box(u,v,k,k,ink[key]);
      if(k===5&&rows[y-1]?.[x]!==key)box(u,v,k,1,"#ffffff42");
    }));
  }
  return canvas;
}
function districtFloor(left,top,w,h){
  const o=run.op,tile=o.tile??=districtTile(o.i);
  for(let x=Math.floor((left+384)/768)*768-384;x<left+w;x+=768)
    for(let y=Math.floor((top+288)/576)*576-288;y<top+h;y+=576)
      ctx.drawImage(tile,x,y,768,576);
  if(!run.finalBattle){
    ctx.strokeStyle="#ffc06e";ctx.lineWidth=4;
    ctx.strokeRect(-arena.x,-arena.y,2*arena.x,2*arena.y);
  }
}

function sectorZones(o,p){
  const zones=[],i=o.i,side=o.turn%2?1:-1;
  function add(x,y,r,h=0){
    const lock=[0,5,10,11].includes(i);
    zones.push({x:lock?fieldBound(p.x+x,arena.x-35):p.x+x,y:lock?fieldBound(p.y+y,arena.y-35):p.y+y,r,h});
  }
  switch(i){
    case 0:case 5:case 10:add(115*side,50,51);break;
    case 1:add(0,0,1500,46);break;
    case 2:case 11:
      for(let j=0;j<3;j++){
        const a=o.turn+j*2*Math.PI/3;
        add(111*Math.cos(a),111*Math.sin(a),i===2?90:34);
      }break;
    case 3:for(let j=-2;j<=2;j++)add(j*81,j*42*side,67);break;
    case 4:for(let j=-1;j<=1;j++)add(j*157*side,0,99);break;
    case 6:add(65*side,0,164);break;
    case 7:add(0,0,42,1200);add(191*side,0,42,1200);break;
    case 8:for(let j=0;j<4;j++)add(Math.cos(j*1.57)*105,Math.sin(j*1.57)*105,96);break;
    case 9:for(let j=-1;j<=1;j++){add(158*j,0,24,350);add(0,158*j,350,24)}break;
    case 12:for(let j=-4;j<=4;j++)add(84*j,Math.sin(j+o.turn)*45,29,165);break;
    case 13:add(0,0,370,190);break;
    case 14:add(0,0,230);break;
    case 15:for(let j=0;j<4;j++)if(j!==o.turn%4)add(j%2?93:-93,j<2?93:-93,93,93);break;
  }
  return zones;
}
function tickSector(dt){
  const o=run.op,p=run.player,i=o.i;
  if(run.finalBattle){o.zone=null;tickDistrictVolley(o,p,dt);return}
  if(run.enemies.some(e=>e.type.boss)){o.zone=null;return}
  if(!o.zone&&run.t>=(o.next??9)){
    o.turn=(o.turn||0)+1;
    o.next=run.t+13-o.rank;
    o.zone={t:0,parts:sectorZones(o,p)};
  }
  const z=o.zone;if(!z)return;
  z.t+=dt;
  const gift=[0,5,10].includes(i),persistent=[3,6,8,13].includes(i);
  if(i===14)z.parts[0].r=Math.max(0,230-155*Math.max(0,z.t-1));
  const inside=(a,e)=>a.h?Math.abs(a.x-e.x)<=a.r&&Math.abs(a.y-e.y)<=a.h:
    i===14?Math.abs(distance(a,e)-a.r)<13:squaredGap(a,e)<a.r*a.r;
  const contact=z.parts.some(a=>inside(a,p));
  if(gift&&contact){
    if(i===0)p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.15);
    if(i===5){earnResearch(12);announce("鉱脈採掘　研究進行")}
    if(i===10)p.hurt=Math.max(p.hurt,4);
    sample("loot");o.zone=null;return;
  }
  if(z.t>=1.25&&!gift){
    if(persistent&&contact){
      if(i===3)p.frost=Math.max(p.frost,.2);
      if(i===8&&z.t>=(z.tick||0)){hurt(10,undefined,p);z.tick=z.t+.85}
      if(i===6||i===13){
        const a=z.parts[0],speed=i===6?95*dt/Math.max(1,distance(a,p)):0;
        p.x=fieldBound(p.x+(i===6?(a.x-p.x)*speed:(o.turn%2?86:-86)*dt),arena.x);
        p.y=fieldBound(p.y+(a.y-p.y)*speed,arena.y);
      }
    }else if(i===11&&!z.fired){
      z.fired=true;
      for(const [j,a] of z.parts.entries())if(reserveEnemySlots(1)){
        const n=run.enemies.length;spawnEnemy([3,4,8][j],180);
        if(run.enemies.length>n)Object.assign(run.enemies.at(-1),{x:a.x,y:a.y});
      }
    }else if(!persistent&&!z.fired&&i!==11){
      const active=i===4?z.parts.slice(0,1+Math.floor((z.t-1.25)/.33)):z.parts;
      if(active.some(a=>inside(a,p))&&!z.hit){hurt(12+o.rank,undefined,p);z.hit=true}
      if(i!==14)for(const e of [...run.enemies])if(!e.type.boss&&active.some(a=>inside(a,e)))hitEnemy(e,e.maxHp,"blast");
      z.fired=i===4?active.length===3:i!==14;
    }
  }
  if(z.t>(gift?5:persistent?4.5:i===14?2.5:i===4?2.15:1.52))o.zone=null;
}
function drawSector(z){
  if(!z)return;
  const o=run.op,i=o.i,gift=[0,5,10].includes(i);
  const ink=gift?"#73ffad":i===3||i===13?"#84dfff":i===8?"#cbfa58":"#ff7959";
  ctx.save();
  for(const [j,a] of z.parts.entries()){
    const delay=1.25+(i===4?j*.33:0),{x,y,r,h}=a;
    ctx.fillStyle=ink+(z.t>=delay&&!gift?"46":"20");ctx.strokeStyle=ink;ctx.lineWidth=i===14?26:2;
    ctx.beginPath();
    if(h)ctx.rect(x-r,y-h,r*2,h*2);else ctx.arc(x,y,r,0,Math.PI*2);
    if(i!==14)ctx.fill();
    ctx.stroke();
    ctx.fillStyle=ink;
    if(gift){ctx.fillRect(x-15,y-4,30,8);ctx.fillRect(x-4,y-15,8,30)}
    else if(z.t<delay)ctx.fillRect(x-22,y-3,44*(1-z.t/delay),6);
    if(i===6||i===13||i===1||i===7){
      for(let k=0;k<30;k++){
        const b=k*2.4-z.t*3,d=k*5;
        const u=i===6?Math.cos(b)*d:i===7?0:((k*43+z.t*(o.turn%2?230:-230))%720+720)%720-360;
        const v=i===6?Math.sin(b)*d:i===7?(k*47+z.t*360)%800-400:i===1?0:k*11-160;
        ctx.fillRect(x+Math.round(u),y+Math.round(v),i===7?6:12,i===7?22:4);
      }
    }
  }
  ctx.restore();
}

function tickDistrictVolley(o,p,dt){
  if(o.i<6)return;
  const boss=run.guard||run.enemies.find(e=>e.hp>0&&e.type.boss);
  if(!boss||run.morph||run.intercept||run.labIntro>0||run.duelIntro>0||run.release||run.fall||run.exam?.question||run.wyrms?.merge!=null){
    o.volley=null;o.cooldown=3;return;
  }
  if(!o.volley){
    o.cooldown=(o.cooldown??3)-dt;
    if(o.cooldown>0||run.threats.length>95)return;
    o.volley={x:boss.x,y:boss.y,px:p.x,py:p.y,t:-1,n:0,aim:Math.atan2(p.y-boss.y,p.x-boss.x)};
    announce(districts[o.i][5],1);
  }
  const v=o.volley;
  v.t+=dt;
  if(v.t<v.n*.16)return;
  const count=[10,6,3,2,2,3,4,5,2,9][o.i-6];
  if(run.threats.length<160)districtBurst(o.i,v,(x,y,a,s,turn,returning)=>{
    addShot(x,y,a,s,13+o.rank,"district",5);
    Object.assign(run.threats.at(-1),{turn,returning,life:3.8,piercing:true,
      ink:["#54e6ff","#ffb050","#b5ff54","#5fffc4","#ffcc54","#f495ff","#ff9268","#8fddff","#cd91ff","#ff638f"][o.i-6]});
  });
  if(++v.n>=count){o.volley=null;o.cooldown=9-o.rank*.5}
}
// Preview and live bullets share origins and launch angles.
function districtBurst(i,v,emit){
  const {x,y,px,py,n,aim}=v,tau=Math.PI*2;
  const ray=(a,s=162,turn=0,back=false)=>emit(x,y,a,s,turn,back);
  switch(i){
    case 6:case 15:
      for(let j=0;j<(i===6?2:3);j++)ray(aim+n*.37+j*tau/(i===6?2:3),155,.48);
      if(i===15&&n%3===0)for(let k=-2;k<=2;k++)ray(aim+.37*k,215);
      break;
    case 7:
      for(const side of [-1,1])for(let j=-1;j<=1;j++)
        emit(px+side*340,py+j*132+55*Math.sin(n*.95+side),side===1?Math.PI:0,195,side*.18);
      break;
    case 8:
      for(let j=-3;j<=3;j++)ray(aim+j*.39+(n-1)*.13,172,j===0?"aim":-j*.08);
      break;
    case 9:
      for(let j=-4;j<=4;j++){
        emit(px+j*85,py-260-n*90,Math.PI/2,157,0);
        emit(px-260-n*90,py+j*85,0,157,0);
      }break;
    case 10:
      for(let j=0;j<5;j++)for(let k=0;k<6;k++){
        const a=j*tau/5+n*.25-Math.PI/2,b=a+tau*2/5;
        const dx=(6-k)*Math.cos(a)+k*Math.cos(b),dy=(6-k)*Math.sin(a)+k*Math.sin(b);
        ray(Math.atan2(dy,dx),35*Math.hypot(dx,dy));
      }break;
    case 11:
      for(let j=0;j<30;j++){const a=tau*j/30+n*.12;ray(a,140+68*Math.cos(6*a),.16)}
      break;
    case 12:
      for(let j=-5;j<=5;j++)if(j!==n-2)emit(px+j*76+n*12,py-275-n*65,Math.PI/2,221,0);
      break;
    case 13:
      for(let j=-6;j<=6;j++)emit(px+j*66,py-290-78*n+50*Math.sin(j*.9+n),Math.PI/2,190,0);
      break;
    case 14:
      for(let j=0;j<22;j++)if(j%11!==0)ray(aim+j*tau/22+n*.24,205,0,true);
  }
}
function steerDistrict(s,dt){
  const age=3.8-s.life;
  if(s.returning&&age>=1.65){s.vx*=-1;s.vy*=-1;s.returning=false}
  if(!s.turn)return;
  let turn=s.turn;
  if(turn==="aim"){
    if(age>1.1)return;
    const p=run.player,d=Math.atan2(p.y-s.y,p.x-s.x)-Math.atan2(s.vy,s.vx);
    turn=clamp(Math.atan2(Math.sin(d),Math.cos(d)),-.85,.85);
  }
  const c=Math.cos(turn*dt),b=Math.sin(turn*dt),vx=s.vx;
  s.vx=c*vx-b*s.vy;s.vy=b*vx+c*s.vy;
}
function districtPreview(o){
  const v=o.volley;if(!v||v.t>=0)return;
  ctx.save();ctx.globalAlpha=.68;ctx.fillStyle="#ffcf88";
  districtBurst(o.i,v,(x,y,a)=>{
    for(let d=12;d<([7,9,12,13].includes(o.i)?230:118);d+=18)ctx.fillRect(Math.round(x+Math.cos(a)*d)-2,Math.round(y+Math.sin(a)*d)-2,4,4);
  });
  ctx.restore();
}
function districtPixel(s){
  const x=Math.round(s.x),y=Math.round(s.y);
  ctx.fillStyle="#170f27";ctx.fillRect(x-7,y-4,14,8);ctx.fillRect(x-4,y-7,8,14);
  ctx.fillStyle=s.ink;ctx.fillRect(x-5,y-3,10,6);ctx.fillRect(x-3,y-5,6,10);
  ctx.fillStyle="#fff";ctx.fillRect(x-2,y-2,4,4);
}
