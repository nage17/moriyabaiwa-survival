"use strict";
const naitoPhase="セーフモード解除「排除」";

// Lot and lamp offsets are in map pixels relative to the centre; one pixel = 3 world units.
const districtLights={
  normal:[[-54,-49],[54,60],[-187,78],[144,-62],[-245,-95],[247,118],[53,-158],[-82,180],[-311,123],[313,-162]],
  easy:[],
  hard:[[-100,71],[100,71],[-183,93],[151,-63],[-271,-92],[244,127],[-58,178],[316,-152]]
};
function districtLots(tier){
  if(tier==="normal")return factories;
  const lots=tier==="easy"?
    [[-304,-151],[-210,-143],[-83,-150],[12,-148],[147,-153],[224,-146],[322,-145],
     [-263,26],[193,26],[322,26],[-309,205],[-214,215],[-62,212],[26,208],[172,208],[321,215]]:
    [[-290,-174],[-211,-122],[-73,-177],[90,-187],[211,-152],[287,-97],
     [-281,101],[-228,201],[-82,111],[82,161],[191,98],[297,190]];
  return lots.map(([x,y])=>[x*3,y*3]);
}
function wagonRow(x,w,cy){return cy+Math.round(18*Math.sin(4*Math.PI*(x/w-.5)))}
function crossingRows(tier,x,w,cy){
  if(tier==="hard")return [wagonRow(x,w,cy)-17];
  if(tier==="easy")return [cy-92,cy+68];
  return [cy-17,cy+147,cy-174];
}
function districtStreets(tier,w,h,cx,cy,box,random){
  if(tier==="easy"){
    // Electric tram boulevard with a pair of lit pedestrian crossings.
    box(0,0,w,h,"#83665239");
    for(const y of [cy-75,cy+85]){
      box(0,y-20,w,40,"#233b4e");
      for(const side of [-1,1]){
        box(0,y+side*19,w,2,"#98bdc8");
        box(0,y+side*14,w,1,"#5c8292");
        for(let x=4;x<w;x+=24)box(x,y+side*6,13,1,"#bca576");
      }
      for(const x of [cx-72,cx+36])for(let i=-3;i<=3;i++)box(x,y+i*4,11,2,"#91a8ae");
    }
    for(const x of [28,111,193,263,346,411,487,566,611,716]){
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
      const y=wagonRow(x,w,cy);
      box(x,y-17,1,34,"#584c46");
      for(const j of [-9,-5,5,9])box(x,y+j,1,2,"#99816a");
    }
    for(let y=0;y<h;y++){
      const x=cx+Math.round(10*Math.sin(6*Math.PI*y/h));
      box(x-16,y,33,1,"#584c46");
      for(const j of [-9,-5,5,9])box(x+j,y,2,1,"#917766");
    }
    for(let i=0;i<1450;i++)box(random(w),random(h),3+random(9),1,"#d9dfdb53");
  }
}
function districtBuilding(tier,x,y,b,rand,star,halo){
  if(tier==="easy"){
    // Red-brick workers’ blocks with stepped parapets and red stars.
    const levels=y===296?5:5+rand(4),roof=y-9*levels;
    b(x-29,y-5,63,24,"#15253899");
    for(const s of [-1,1]){
      const u=x+22*s;
      b(u-9,y-28,18,41,"#162d44");b(u-8,y-26,16,36,"#975346");
      for(let i=0;i<5;i++)b(u-7,y-24+i*7,14,4,i%2?"#e7b474":"#314965");
      b(u-10,y-29,20,2,"#b3d8db");
    }
    b(x-16,roof,33,y-roof+14,"#132134");
    b(x-14,roof+1,29,y-roof+10,"#994737");
    for(let j=0;j<levels;j++){
      b(x-13,roof+3+j*9,27,6,"#482936");
      for(let i=-2;i<=2;i++)b(x+i*5-1,roof+4+j*9,3,4,rand(4)?(j%3?"#f3c88a":"#ffcf83"):"#38577a");
    }
    for(const s of [-1,1]){
      b(x+s*15,roof,2,y-roof+14,"#d2b486");
      b(x+s*12,roof+1,1,y-roof+9,"#e2bb79");
    }
    b(x-17,roof-2,35,3,"#c7dce2");b(x-10,roof-7,21,5,"#852733");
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
  e.x=0;e.y=-104;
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
  const gap=Math.round(27*clamp((age-.42)/1.32,0,1));
  ctx.save();ctx.scale(3,3);
  const ink="#201d29",red="#b51e2c",gold="#ffc75d",cream="#d8bd91",snow="#d2d8ce";
  const b=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
  function masonry(x,y,w,h){
    b(x,y,w,h,"#582e31");
    for(let j=0;j<h-2;j+=3){
      b(x+1,y+j,w-2,2,j%2?"#8a4035":"#984c3c");
      for(let k=j%2?5:1;k<w-2;k+=9)b(x+k,y+j,1,2,"#64312f");
    }
  }
  function ledge(x,y,w){
    b(x,y,w,5,ink);b(x,y,w,3,"#998572");b(x,y,w,1,snow);
  }
  function star(x,y,s){
    const rows=[1,1,3,3,5,17,15,13,11,9,9,11,11,13,13];
    rows.forEach((w,j)=>{
      const cut=j>=11?1+2*(j-11):0;
      for(let i=-(w-1)/2;i<=(w-1)/2;i++){
        if(cut&&Math.abs(i)<=(cut-1)/2)continue;
        const edge=Math.abs(i)===(w-1)/2||j===5&&Math.abs(i)>2||j>=11&&Math.abs(i)===(cut+1)/2;
        b(x+i*s,y+j*s,s,s,edge?gold:i<0?"#ff4731":"#ce1729");
      }
    });
  }
  // Hand-set Cyrillic block lettering.
  function sign(x,y,word){
    const glyphs={"С":[15,16,16,16,16,16,15],"Р":[30,17,17,30,16,16,16],"Н":[17,17,17,31,17,17,17],"И":[17,17,19,21,25,17,17],"-":[0,0,0,31,0,0,0],"7":[31,1,2,4,8,8,8]};
    for(const ch of word){
      glyphs[ch].forEach((bits,j)=>{for(let k=0;k<5;k++)if(bits&(16>>k))b(x+k,y+j,1,1,cream)});
      x+=7;
    }
  }
  b(-84,-8,168,20,"#24192277");
  for(let i=0;i<6;i++){b(-39-i*4,2+i*3,79+i*8,3,"#423a3b");b(-39-i*4,2+i*3,79+i*8,1,"#9e8e7a")}
  for(const s of [-1,1]){
    ctx.save();ctx.scale(s,1);
    for(let j=0;j<9;j++)b(65+j*2,-106-j,7+j,4+j,"#d1cbba32");
    masonry(59,-99,12,51);b(67,-99,4,51,"#432128");
    for(let j=0;j<3;j++)b(59,-94+j*13,12,3,"#ab8168");
    ledge(57,-103,16);
    masonry(26,-52,54,54);ledge(27,-56,55);ledge(29,-6,52);
    for(let i=0;i<3;i++){
      const x=46+11*i;
      for(const y of [-47,-28]){
        b(x,y,9,15,ink);b(x+1,y+1,7,12,"#a15b37");
        for(let k=0;k<3;k++)for(const u of [1,5])b(x+u,y+1+k*4,3,3,(i+k)%3?"#ffc072":"#cd753f");
        b(x-1,y+14,11,1,cream);
      }
    }
    masonry(27,-71,17,72);ledge(25,-75,21);
    b(29,-67,13,59,"#47212a");b(30,-67,11,55,red);b(31,-67,1,55,"#f24437");
    for(let j=0;j<6;j++)b(30+j,-12+j,11-j*2,1,red);
    b(28,-68,15,2,gold);
    // Gilded sickle and hammer on the vertical standards.
    for(const [j,row] of ["....XX...","..X..XX..",".XXX..XX.","..XX...X.",".X..X..X.",".....X.X.",".X....XX.","..XXXXX.X",".XX....X.","X........"].entries())
      for(let k=0;k<9;k++)if(row[k]==="X")b(s>0?31+k:39-k,-61+j,1,1,gold);
    b(35,-96,1,21,ink);
    for(let j=0;j<21;j++){
      const y=-95+Math.round(1.5*Math.sin(j*.31-time*3));
      b(36+j,y,1,11,j%13>8?"#a31924":"#ce2431");b(36+j,y,1,1,"#ff6340");
    }
    b(45,-92,1,5,gold);b(43,-91,5,2,gold);
    ctx.restore();
  }
  masonry(-28,-79,57,81);ledge(-30,-82,61);
  masonry(-20,-88,41,6);ledge(-21,-91,43);
  b(-14,-98,29,28,"#50232c");b(-13,-97,27,26,"#861c2b");
  star(-.5,-103,2);
  b(-28,-73,57,14,ink);b(-27,-72,55,11,red);
  b(-27,-72,55,1,gold);b(-27,-62,55,1,gold);sign(-12,-70,"СССР");
  b(-27,-59,55,62,ink);
  if(gap){
    b(-gap,-55,gap*2,57,"#2d1647");
    for(let i=-gap+1;i<gap;i+=3){
      const h=16+Math.round(12*Math.sin(i*4+age*6));
      b(i,-h,2,h,i%2?"#58299e":"#8651bc");
    }
  }
  for(const s of [-1,1]){
    ctx.save();ctx.scale(s,1);
    ctx.beginPath();ctx.rect(0,-56,27,59);ctx.clip();ctx.translate(gap,0);
    b(0,-56,27,59,"#293039");
    for(let j=0;j<6;j++)b(2+4*j,-54,3,54,"#414d53");
    for(let j=0;j<24;j++)b(j+1,-3-2*j,2,5,"#20262e");
    for(const y of [-55,-30,-4]){
      b(1,y,26,4,ink);b(1,y,26,1,"#819094");
      for(let j=0;j<6;j++)b(3+j*4,y+2,1,1,"#9a8971");
    }
    b(0,-56,1,59,ink);b(1,-56,1,59,"#8f8776");
    ctx.restore();
  }
  if(gap===0){b(-19,-39,39,13,ink);b(-18,-38,37,11,"#5b292b");sign(-16,-36,"НИИ-7")}
  for(const s of [-1,1]){
    b(s*26-3,-60,7,6,ink);b(s*26-2,-59,5,3,age?"#d485ff":"#ffc05e");
  }
  ctx.restore();
}
function drawEmergence(e){
  const t=3.2-run.labIntro,k=clamp((t-.86)/1.48,0,1);
  if(k<=0)return;
  const f=k*k*(3-2*k);
  ctx.save();ctx.translate(0,-84+(e.y+84)*f);
  ctx.scale(f,f);
  ctx.drawImage(enemyArt.naito.image,-96,-140,192,256);
  voidGate(0,116*f,90*clamp(run.labIntro/.6,0,1),"#c183ff",t*4);
  for(let i=0;i<32;i++){
    const u=(i*.381+t*.7)%1;
    plot(Math.sin(i*21)*102,99-u*220,3,7,i%3?"#c17bff":"#fff8dc");
  }
  ctx.restore();
}
