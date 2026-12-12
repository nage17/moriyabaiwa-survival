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
    // Stepped towers, illuminated crowns and glass-fronted side wings.
    const levels=y===296?5:5+rand(4),roof=y-9*levels;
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
  const age = run.labIntro>0?3.2-run.labIntro:run.finale?4:0;
  const lift=clamp((age-.42)/1.32,0,1);
  const light=age>0?"#cb8aff":"#69e5df",glass=age>0?"#7746ae":"#287783";
  const dark="#151929",iron="#344255",brass="#c0824e",gold="#ffce83",snow="#ccd8dc";
  ctx.save();ctx.scale(3,3);
  const b=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
  function oval(x,y,rx,ry,c){
    for(let j=-ry;j<=ry;j++){
      const span=Math.round(rx*Math.sqrt(1-j*j/(ry*ry)));
      b(x-span,y+j,span*2+1,1,c);
    }
  }
  // The forecourt is built around the release shaft, directly over the road junction.
  oval(0,-3,89,35,"#241e2890");
  for(const [r,c] of [[85,dark],[83,"#978575"],[81,"#384451"],[72,"#52606a"],[58,dark],[56,brass],[55,iron]]){
    oval(0,-4,r,Math.round(r*.39),c);
  }
  for(let j=0;j<9;j++)b(-26-j*2,4+2*j,53+4*j,1,"#83929b");
  for(const s of [-1,1]){
    ctx.save();ctx.scale(s,1);
    // Low side galleries with copper roof, buttresses and recessed windows.
    b(22,-49,54,50,dark);b(26,-46,48,43,"#533a42");
    for(let j=-44;j<0;j+=4)b(26,j,48,1,"#392e37");
    for(let i=0;i<4;i++){
      const u=33+11*i;
      b(u,-35,9,23,dark);b(u+1,-37,7,3,dark);
      b(u+2,-34,5,17,"#ba6a3c");
      for(let k=0;k<4;k++)b(u+2,-33+k*4,5,3,k%2?"#fbd481":"#db8e49");
      b(u+4,-34,1,17,iron);b(u-1,-15,11,2,"#897061");
      b(u-1,-14,2,11,"#262433");
    }
    b(28,-9,49,4,iron);b(29,-9,47,1,"#92939a");
    for(let k=0;k<11;k++)b(24,-57+k,46+k,1,k%3===0?"#758580":"#456267");
    b(28,-46,52,2,dark);b(28,-47,52,1,snow);
    // Twin high-voltage spires, ceramic insulators and suspended cables.
    for(let x=30;x<=65;x++){
      const y=-83+Math.round(12*Math.sin((x-30)*Math.PI/35));
      b(x,y,1,1,dark);b(x,y+4,1,1,dark);
    }
    b(57,-65,17,61,dark);b(59,-64,13,58,iron);
    for(let j=0;j<5;j++){
      b(60,-57+10*j,11,8,dark);b(61,-56+10*j,9,6,glass);
      b(63,-56+10*j,2,6,light);b(68,-56+10*j,1,6,light);
    }
    b(55,-68,21,5,dark);b(56,-68,19,2,brass);
    b(62,-96,7,29,dark);b(63,-95,2,28,"#909ca8");
    for(let j=0;j<6;j++){
      b(58,-92+j*4,15,3,"#6f4334");b(58,-92+j*4,15,1,gold);
    }
    b(65,-107,1,14,iron);oval(65,-102,4,4,dark);oval(65,-102,3,3,glass);b(64,-104,2,3,light);
    // Conduits run around both sides of the stone apron.
    for(let j=0;j<2;j++){
      const u=77+j*4;
      b(u,-31,4,32,dark);b(u+1,-30,2,31,brass);
      b(59,1+j*3,u-55,3,dark);b(60,1+j*3,u-58,1,gold);
    }
    ctx.restore();
  }
  // Ribbed glass observatory and rotating atomic lens.
  for(let j=0;j<=39;j++){
    const w=Math.round(39*Math.sqrt(1-(j/39)**2));
    b(-w,-63-j,2*w+1,1,dark);
    if(w>3)b(2-w,-63-j,2*w-3,1,j>26?"#54687b":"#283a54");
    for(const v of [-.82,-.53,0,.53,.82])b(v*w-1,-63-j,2,1,"#879296");
    if(j%9===0)b(-w,-63-j,w*2+1,1,iron);
  }
  b(-1,-120,3,18,dark);b(0,-119,1,17,gold);
  b(-6,-105,13,4,brass);b(-3,-108,7,4,iron);
  for(let j=-4;j<=4;j++)b(-4+Math.abs(j),-118+j,9-2*Math.abs(j),1,"#ed384e");
  oval(0,-79,19,19,dark);oval(0,-79,17,17,brass);oval(0,-79,16,16,"#142338");
  for(let i=0;i<3;i++){
    const a=i*Math.PI/3+time*.21;
    for(let j=0;j<72;j++){
      const x=14*Math.cos(j*Math.PI/36),y=5*Math.sin(j*Math.PI/36);
      b(x*Math.cos(a)-y*Math.sin(a),-79+x*Math.sin(a)+y*Math.cos(a),1,1,light);
    }
  }
  oval(0,-79,4,4,glass);oval(0,-79,2,2,"#faffee");
  for(const [y,w,c] of [[-64,42,dark],[-62,41,snow],[-60,40,brass],[-58,38,dark]])b(-w,y,w*2+1,2,c);
  b(-35,-56,71,58,dark);b(-33,-55,67,55,iron);
  for(let j=0;j<5;j++)b(-30-j,-1+j,61+j*2,1,j%2?dark:"#8b929c");
  // Radial vault, splitting along its vertical axis.
  for(const [r,c] of [[32,dark],[30,"#859299"],[28,iron],[26,brass],[24,dark],[21,"#111126"]])oval(0,-28,r,r,c);
  for(let j=0;j<24;j++){
    const a=j*Math.PI/12;
    b(Math.cos(a)*29-1,-29+Math.sin(a)*29,2,2,j%3?dark:light);
  }
  if(lift>0){
    oval(0,-28,20,20,"#301346");oval(0,-28,16,16,"#58217e");
    for(let i=0;i<30;i++){
      const a=i*2.4+time*1.8,r=4+i%15;
      b(r*Math.cos(a),-28+r*Math.sin(a),2,2,i%2?light:"#e8ddff");
    }
  }
  const gap=Math.round(22*lift);
  for(let j=-21;j<=21;j++){
    const w=Math.round(Math.sqrt(441-j*j));
    if(w<=gap)continue;
    for(const s of [-1,1]){
      const x=s<0?-w:gap;
      b(x,j-28,w-gap,1,j%6===0?"#233043":j%6===1?"#647383":"#425267");
      b(s*gap,j-28,1,1,light);
    }
  }
  if(gap<8){
    oval(0,-28,10-gap,10-gap,dark);oval(0,-28,8-gap,8-gap,brass);
    b(-2,-32,5,8,dark);b(0,-31,1,6,light);
  }
  for(const s of [-1,1]){
    b(s*32-3,-51,7,46,dark);b(s*32-2,-49,5,42,"#667485");
    for(let k=0;k<6;k++)b(s*32-2,-46+k*6,5,2,brass);
    b(s*48-2,5,5,9,dark);b(s*48-1,4,3,4,light);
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
