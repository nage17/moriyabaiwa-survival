"use strict";
// Looks of the underground attacks. Nothing here moves, times or measures a hit:
// every picture is read from the attack that crypt.js, eight.js and vault.js already run.
// Order of loudness: warnings keep a dark rim and a clear edge, strikes fill the area they
// really hit, and leftovers break up into dots so the next warning can be read through them.
const cryptFx=(()=>{
  const {sin,cos,PI,round,floor,max,min,abs,hypot}=Math,tau=PI*2,cell=3,dark="#120a18";
  const inks={
    water:["#0f3158","#1d62a0","#2fa3dc","#6fe0f5","#c9fbff","#ffffff"],
    fire:["#5a1226","#b3241f","#f0541c","#ff9a2a","#ffdd66","#fffbe0"],
    lava:["#4a0f1c","#8e1a1a","#d83c16","#ff7a1e","#ffc648","#fff6c8"],
    ice:["#1c3a78","#2f6fc4","#58b8f2","#9ee6ff","#dcfaff","#ffffff"],
    poison:["#1f3a1c","#3a7424","#6fb52c","#a9e645","#dcff8c","#fbffe0"],
    mutant:["#371350","#6f2496","#b045d8","#e07cff","#f8bfff","#ffffff"],
    violet:["#1a0a34","#46207e","#8a3fd0","#c67cff","#ecc8ff","#ffffff"],
    gold:["#5e2d10","#a8611a","#e8a02c","#ffcf4e","#fff0a0","#fffff0"],
    scan:["#0c4636","#138a62","#25cf8e","#6dffbe","#ccffe8","#ffffff"],
    stone:["#2a2030","#54434e","#87706a","#b59c86","#dcc8a6","#fff2d6"],
    black:["#0a0410","#3a0c26","#8c1636","#ff3c50","#ffa07a","#fff0d0"]
  };
  const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],grain=(x,y)=>(bayer[(y&3)*4+(x&3)]+.5)/16;
  const noise=n=>{const v=sin(n*127.1+31.7)*43758.5453;return v-floor(v)};
  const tiles=new Map();
  function tile(key,w,h,paint){
    let c=tiles.get(key);
    if(c)return c;
    c=document.createElement("canvas");c.width=w;c.height=h;
    const g=c.getContext("2d");
    paint((x,y,color,a=1,b=1)=>{g.fillStyle=color;g.fillRect(round(x),round(y),a,b)});
    if(tiles.size>=360)tiles.delete(tiles.keys().next().value);
    tiles.set(key,c);return c
  }
  // Rainbow heads and beams get a full ramp from their one colour.
  function ramp(kind){
    if(inks[kind])return inks[kind];
    const n=parseInt(kind.slice(1,7),16),rgb=[n>>16,n>>8&255,n&255];
    const mix=(to,k)=>"#"+rgb.map(v=>round(v+(to-v)*k).toString(16).padStart(2,"0")).join("");
    return inks[kind]=[mix(12,.72),mix(12,.4),kind,mix(255,.35),mix(255,.7),"#ffffff"]
  }
  const stamp=(im,x,y,z=cell)=>ctx.drawImage(im,round(x-im.width*z/2),round(y-im.height*z/2),im.width*z,im.height*z);

  // An eruption. Rises fast, holds, then crumbles from the foot.
  function column(kind,x,y,u,z=cell){
    if(u<0||u>=1)return;
    const f=floor(u*12),W=30,H=46;
    const im=tile("col"+kind+f,W,H,put=>{
      const pal=ramp(kind),v=(f+.5)/12,tall=(H-9)*min(1,v/.26)**.6*(v>.7?1-(v-.7)*.5:1),gone=max(0,(v-.5)/.5);
      for(let j=0;j<=tall;j++)for(let i=-14;i<=14;i++){
        const k=j/tall,foot=5*max(0,1-j/7),crown=k>.72?5.5*sin((k-.72)/.28*PI):0;
        const w=4.2+foot+crown+1.7*sin(j*.55-f*1.9)+(k>.95?-2:0),q=1-abs(i-1.2*sin(j*.22+f))/w;
        if(q<=0||grain(i+15,j)<gone*(1.25-k*.5))continue;
        put(i+15,H-2-j,pal[clamp(floor(q*5.4+.5*sin(j*.8-f*2.4)+k*.5-v*1.5+.6),0,5)])
      }
      for(let n=0;n<10;n++){
        const s=n%2?-1:1,go=min(1,v*1.7),px=15+s*(4+n*1.05)*go*1.1,py=H-3-tall*(.35+.65*noise(n))-7*sin(go*PI)*noise(n+4)+v*v*16;
        if(noise(n+9)>gone)put(px,py,pal[n%3?4:5],n%4?1:2,n%4?1:2)
      }
    });
    ctx.drawImage(im,round(x-W*z/2),round(y-(H-4)*z),W*z,H*z)
  }
  // One repeating length of beam. Drawn along the local x axis.
  function beam(kind,len,half,t){
    const f=floor(t*18)%6,W=32,H=22;
    const im=tile("beam"+kind+f,W,H,put=>{
      const pal=ramp(kind);
      for(let x=0;x<W;x++){
        const a=x/W*tau,w=9.3+1.1*sin(a*2-f*PI/3)+.6*sin(a*3+f*PI/3*2);
        for(let y=-10;y<=10;y++){
          const q=1-abs(y)/w;
          if(q<=0)continue;
          const streak=sin(a*2+y*1.9-f*PI/3*2)>.72?1:0;
          put(x,y+11,pal[clamp(floor(q*6.2)+streak,0,5)])
        }
      }
    });
    const h=half*2.36,step=96;
    for(let s=0;s<len;s+=step){const w=min(step,len-s);ctx.drawImage(im,0,0,W*w/step,H,round(s),round(-h/2),Math.ceil(w)+1,round(h))}
  }
  // Head at the origin, tail behind it.
  function comet(kind,x,y,a,z,t){
    const f=floor(t*16)%4,W=46,H=20;
    const im=tile("comet"+kind+f,W,H,put=>{
      const pal=ramp(kind);
      for(let x=0;x<W;x++)for(let y=-9;y<=9;y++){
        const k=x/(W-9),w=x<W-9?8*k**.8+1.4*sin(x*.6+f*PI/2):sqrtPos(64-(x-W+9)**2),q=1-abs(y-(1-min(1,k))*2.2*sin(x*.3-f*PI/2))/max(.1,w);
        if(q<=0||grain(x,y+9)>k*1.9)continue;
        put(x,y+10,pal[clamp(floor(q*3+k*3-.4),0,5)])
      }
    });
    ctx.save();ctx.translate(round(x),round(y));ctx.rotate(a);ctx.drawImage(im,-(W-9)*z,-H*z/2,W*z,H*z);ctx.restore()
  }
  const sqrtPos=v=>v>0?Math.sqrt(v):0;
  // Turning water, smoke or shadow. The middle stays open.
  function swirl(kind,x,y,r,t,hole=.18){
    const f=floor(t*14)%12,S=58;
    const im=tile("swirl"+kind+hole+f,S,S,put=>{
      const pal=ramp(kind);
      for(let y=0;y<S;y++)for(let x=0;x<S;x++){
        const X=x-S/2+.5,Y=y-S/2+.5,d=hypot(X,Y)/(S/2);
        if(d>1||d<hole)continue;
        const arm=sin(3*Math.atan2(Y,X)+d*9+f*tau/12);
        if(arm<-.15||grain(x,y)>.45+arm*.6-(d>.86?(d-.86)*4:0))continue;
        put(x,y,pal[clamp(floor(arm*3+(1-d)*2),0,4)])
      }
    });
    stamp(im,x,y,r*2/S)
  }
  function shard(kind,x,y,h,lean=0,wide=1){
    const im=tile("shard"+kind,13,28,put=>{
      const pal=ramp(kind);
      for(let j=0;j<27;j++){const w=.6+5.2*(j/26)**.75;for(let i=-6;i<=6;i++)if(abs(i)<=w)put(i+6,j+1,abs(i)>w-1?pal[0]:i<-w*.2?pal[4]:i<w*.25?pal[3]:pal[1])}
      for(let j=4;j<24;j++)put(5,j,pal[5])
    });
    ctx.save();ctx.translate(round(x),round(y));ctx.rotate(lean);ctx.drawImage(im,-19*wide,-h,38*wide,h);ctx.restore()
  }
  const feather=c=>tile("feather"+c,17,9,put=>{const pal=ramp(c);for(let i=0;i<16;i++){const w=3.6*sin(min(1,i/12)*PI*.8+.25);for(let j=-4;j<=4;j++)if(abs(j)<=w&&!(i%5===4&&j>1))put(i,j+4,abs(j)>w-1?pal[0]:j<0?pal[3]:pal[2])}for(let i=0;i<17;i++)put(i,4,pal[5])});
  function lights(x,y,r,count,color,t,size=6){
    for(let j=0;j<count;j++){const k=(noise(j*3)+t*(.5+noise(j)*.7))%1,a=j*2.4+t*.7;plot(x+cos(a)*r*k,y+sin(a)*r*k*.8-k*18,size*(1-k)+2,size*(1-k)+2,j%3?color:"#ffffff")}
  }
  function ringOf(x,y,r,w,color){pixelRing(x,y,max(2,round(r)),dark,w+4);pixelRing(x,y,max(2,round(r)),color,w)}

  // ---- Warnings -------------------------------------------------------------
  // A lane fills toward its end and arrows run along it. The two edges are the real width.
  function lane(x,y,a,len,half,color,u,t){
    ctx.save();ctx.translate(round(x),round(y));ctx.rotate(a);
    ctx.fillStyle=dark+"70";ctx.fillRect(0,-half,len,half*2);
    ctx.fillStyle=color+"3c";ctx.fillRect(0,-half,round(len*u),half*2);
    for(const s of [-1,1]){ctx.fillStyle=dark;ctx.fillRect(0,s*half-4,len,8);ctx.fillStyle=color;ctx.fillRect(0,s*half-2,len,4)}
    const arm=min(half*.62,18);
    for(let p=(t*260)%64;p<len;p+=64){
      ctx.fillStyle=p<len*u?"#fff3c4":color;
      for(let i=0;i<5;i++)for(const s of [-1,1])ctx.fillRect(round(p-i*4),round(s*i*arm/4)-3,6,6)
    }
    ctx.restore()
  }
  // A ritual circle: outer edge is the hit, the inner ring closes on the moment of impact.
  function circle(x,y,r,color,u,t,marks=8){
    ctx.fillStyle=dark+"66";ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
    ctx.fillStyle=color+"38";ctx.beginPath();ctx.arc(x,y,r*u,0,tau);ctx.fill();
    ringOf(x,y,r,4,color);
    for(let j=0;j<marks;j++){
      const a=j*tau/marks+t*.9,b=a+tau/marks*.5;
      pixelLine(x+cos(a)*(r-6),y+sin(a)*(r-6),x+cos(b)*(r-20),y+sin(b)*(r-20),color,3);
      pixelLine(x+cos(b)*(r-20),y+sin(b)*(r-20),x+cos(a+tau/marks)*(r-6),y+sin(a+tau/marks)*(r-6),color,3)
    }
    pixelRing(x,y,max(3,round(r*(1-u))),"#fff0b8",3)
  }

  // ---- Leftovers ------------------------------------------------------------
  // Scorches, splashes and rings that outlive the hit by a moment. Purely visual.
  let jolt={t:-9,power:0};
  function leave(d,item){(d.decor??=[]).push({t0:run.t,...item});if(d.decor.length>70)d.decor.splice(0,d.decor.length-70)}
  function hitstop(power){if(run.t-jolt.t>.12||power>jolt.power)jolt={t:run.t,power}}
  function shake(){
    const t=run.t-jolt.t;
    if(!underground()?.depth||t<0||t>.24||stillCamera.matches)return;
    const k=jolt.power*(1-t/.24);ctx.translate(round(k*cos(t*88)),round(k*.7*sin(t*71)))
  }
  function decor(d){
    if(!d.decor)return;
    d.decor=d.decor.filter(v=>run.t>=v.t0&&run.t-v.t0<v.life);
    for(const v of d.decor){
      const u=(run.t-v.t0)/v.life,x=v.x,y=v.y;
      if(v.kind==="wave")blastArt.draw(v.art,x,y,v.r,u);
      else if(v.kind==="column")column(v.art,x,y,u,v.z);
      else if(v.kind==="crack"){
        ctx.globalAlpha=1-u*u;
        for(let j=0;j<7;j++){let a=j*tau/7+v.seed,px=x,py=y;for(let i=1;i<4;i++){a+=(noise(j*5+i+v.seed)-.5)*.9;const nx=px+cos(a)*v.r/3,ny=py+sin(a)*v.r/3;pixelLine(px,py,nx,ny,dark,8-i*2);if(u<.55)pixelLine(px,py,nx,ny,v.art,3);px=nx;py=ny}}
        ctx.globalAlpha=1
      }else if(v.kind==="puddle"){ctx.globalAlpha=.55*(1-u);ringOf(x,y,v.r*(.5+.5*u),3,v.art);ringOf(x,y,v.r*u*.7,3,v.art);ctx.globalAlpha=1}
      else if(v.kind==="bits"){
        for(let j=0;j<v.n;j++){const a=j*2.4+v.seed,s=v.r*(.4+.6*noise(j+v.seed))*(1-(1-u)**2),z=(v.size||9)*(1-u)+2,px=x+cos(a)*s,py=y+sin(a)*s*.75-sin(u*PI)*34*noise(j*3);plot(px,py,z+4,z+4,dark);plot(px,py,z,z,v.colors[j%v.colors.length])}
      }else if(v.kind==="feather"){
        ctx.save();ctx.globalAlpha=1-u*u;ctx.translate(round(x+v.dx*u+12*sin(u*9+v.seed)),round(y+v.dy*u+u*34));ctx.rotate(v.seed+sin(u*8)*.8);stamp(feather(v.art),0,0,2);ctx.restore()
      }
    }
  }
  const impact=(d,x,y,r,art,color,power=4)=>{
    leave(d,{kind:"wave",x,y,r:r*1.12,art,life:.5});leave(d,{kind:"crack",x,y,r:r*.95,art:color,seed:x*.1+y,life:1.5});
    leave(d,{kind:"bits",x,y,r:r*1.25,n:14,seed:x,colors:[color,"#ffffff",color+""],life:.6});hitstop(power)
  };
  // First frame of an effect, or the first frame after its warning.
  const once=(f,key)=>f[key]?false:f[key]=true;

  // ---- Wardens ----------------------------------------------------------------
  const front=new Set(["fork","rock","head","slice","quill","ember"]);
  const leads={fork:.7,tide:1,rift:.75};
  const elements=["water","fire","violet","fire","gold","poison"];
  function paint(f,d,q,above,thrown){
    const {kind:k,x,y,a,r,t}=f,warn=t<0,now=run.t;
    let u=warn?clamp(1+t/(f.delay||1),0,1):clamp(t/f.life,0,1);
    if(!warn&&front.has(k)!==above||warn&&above)return true;
    // The second set of a double art stays faint until its own turn comes.
    const lead=leads[k];
    if(warn&&lead&&-t>lead&&f.delay>lead+.2){ctx.save();ctx.globalAlpha*=.24;lane(x,y,a,f.len||f.speed*f.life,r+4,k==="rift"?"#ff8a3a":"#46e4ff",0,now);ctx.restore();return true}
    if(warn&&lead&&f.delay>lead+.2)u=clamp(1+t/lead,0,1);
    ctx.imageSmoothingEnabled=false;
    if(k==="fork"){
      if(warn){lane(x,y,a,f.speed*f.life,20,"#46e4ff",u,now);if(u>.35)lights(x,y,34,8,"#8ff4ff",now);return true}
      if(floor(t*11)!==f.drop){f.drop=floor(t*11);leave(d,{kind:"puddle",x,y,r:26,art:"#46e4ff",life:.55})}
      comet("water",x-cos(a)*10,y-sin(a)*10,a,3.4,now);
      for(const s of [-1,1])for(let j=1;j<7;j++){const w=s*(7+j*3)*sin(t*17+j);plot(x-cos(a)*j*17-sin(a)*w,y-sin(a)*j*17+cos(a)*w,9-j,9-j,j%2?"#c9fbff":"#4fc6ee")}
      ctx.save();ctx.translate(round(x),round(y));
      if(thrown){ctx.rotate(a+PI/2);ctx.imageSmoothingEnabled=true;ctx.drawImage(thrown,-16,-26,32,137)}
      else{ctx.rotate(a);plot(-23,0,52,4,"#ce964b");for(let i=-1;i<=1;i++)plot(-7,i*7,17,3,"#e6fdff")}
      ctx.restore();return true
    }
    if(k==="dive"){
      if(warn){
        // Something large circles under the floor.
        swirl("water",x,y,r*(1.25-.25*u),now);circle(x,y,r,"#46e4ff",u,now,6);
        const b=now*4.2,s=r*(1-u)*.8;ctx.save();ctx.translate(round(x+cos(b)*s),round(y+sin(b)*s));ctx.rotate(b+PI/2);ctx.fillStyle="#04101ed0";ctx.beginPath();ctx.ellipse(0,0,34,15,0,0,tau);ctx.fill();plot(-4,-13,14,12,"#04101e");ctx.restore();
        if(t>-.4)for(let j=0;j<9;j++)plot(x+cos(j*2.4)*r*.7,y+sin(j*2.4)*r*.6-(1+t/.4)*26*noise(j),6,6,j%2?"#ffffff":"#8ff4ff");
        return true
      }
      if(once(f,"shown")){
        impact(d,x,y,r,"sound","#6fe0f5",6);leave(d,{kind:"puddle",x,y,r:r*1.3,art:"#6fe0f5",life:1.1});
        leave(d,{kind:"column",x,y:y+14,art:"water",z:4.4,life:.85});
        for(let j=0;j<8;j++)leave(d,{kind:"column",x:x+cos(j*tau/8)*r*.72,y:y+sin(j*tau/8)*r*.6+8,art:"water",z:1.9,life:.6+.05*(j%3)})
      }
      ringOf(x,y,r,5,"#c9fbff");return true
    }
    if(k==="stab"){
      if(warn){lane(x,y,a,f.len,r+4,"#46e4ff",u,now);return true}
      if(once(f,"shown")){const X=x+cos(a)*f.len,Y=y+sin(a)*f.len;impact(d,X,Y,44,"frost","#9ee6ff",3);for(let j=1;j<6;j++)leave(d,{kind:"column",x:x+cos(a)*f.len*j/5,y:y+sin(a)*f.len*j/5+10,art:"water",z:1.5,life:.4+j*.05})}
      ctx.save();ctx.translate(round(x),round(y));ctx.rotate(a);beam("water",f.len,r,now);
      plot(f.len*.45,0,f.len*.9,5,"#ce964b");plot(f.len-26,0,8,42,"#ffe3ae");for(let i=-1;i<=1;i++){plot(f.len-6,i*17,40,9,dark);plot(f.len-6,i*17,36,5,"#fff7d8")}ctx.restore();
      for(let j=0;j<7;j++)shard("ice",x+cos(a)*f.len*(j+1)/7-sin(a)*(j%2?r:-r),y+sin(a)*f.len*(j+1)/7+cos(a)*(j%2?r:-r)+8,26*(1-u)+4,(j%2?.3:-.3),.55);
      return true
    }
    if(k==="dash"){
      const style=f.style,color=["#ff4a5c","#ff7a2a","#e0b070",0,"#ff8ae0","#a9e645"][style]||"#ff6436",art=style===1?"fire":style===2?"stone":style===4?"mutant":style===5?"poison":"red";
      if(warn){
        lane(x,y,a,f.speed*f.life,r,color,u,now);
        // Pawing at the ground before the run.
        for(let j=0;j<8;j++){const b=(now*2.6+j/8)%1;plot(x-cos(a)*(20+b*58)+sin(a)*(j%2?14:-14)*b,y-sin(a)*(20+b*58)+cos(a)*(j%2?14:-14)*b+18,13*(1-b)+3,13*(1-b)+3,ramp(art==="red"?"stone":art)[3])}
        return true
      }
      if(once(f,"shown")){leave(d,{kind:"wave",x:q.x,y:q.y,r:84,art:style===2?"brass":style===4?"bell":"red",life:.4});hitstop(3)}
      if(art==="red"){
        // The right wing sheds as it charges.
        if(floor(t*32)!==f.drop){f.drop=floor(t*32);leave(d,{kind:"feather",x:x+sin(t*90)*26,y:y+cos(t*70)*22,dx:-cos(a)*46,dy:-sin(a)*46,seed:t*40,art:f.drop%3?"#e8343f":"#fff0d8",life:.95})}
        for(let j=-2;j<=2;j++){const w=j*11,n=70+34*sin(now*37+j*4);pixelLine(x-cos(a)*28-sin(a)*w,y-sin(a)*28+cos(a)*w,x-cos(a)*n-sin(a)*w*1.3,y-sin(a)*n+cos(a)*w*1.3,j%2?"#ffd9a0":"#e8343f",j%2?4:8)}
      }else if(style===4){for(let j=0;j<8;j++){const w=(j-3.5)*10;pixelLine(x-sin(a)*w,y+cos(a)*w,x-cos(a)*(120+18*sin(now*30+j))-sin(a)*w,y-sin(a)*(120+18*sin(now*30+j))+cos(a)*w,rainbow[j],8)}}
      else{comet(art,x-cos(a)*8,y-sin(a)*8,a,5.4,now);if(style===2&&floor(t*24)!==f.drop){f.drop=floor(t*24);leave(d,{kind:"crack",x,y:y+16,r:46,art:"#ffac48",seed:t*9,life:1.1})}}
      // Bow wave at the front edge of the hit.
      for(let j=-4;j<=4;j++){const b=a+j*.27;plot(x+cos(b)*(r+7),y+sin(b)*(r+7),11-abs(j),11-abs(j),j%2?"#fff3c4":color)}
      return true
    }
    // Arts the wardens learn on the lower floors.
    if(k==="geyser"){
      if(warn){swirl("water",x,y,r*(1.2-.2*u),now+x);circle(x,y,r,"#46e4ff",u,now,5);return true}
      if(once(f,"shown")){impact(d,x,y,r,"sound","#6fe0f5",3);leave(d,{kind:"puddle",x,y,r:r*1.3,art:"#6fe0f5",life:.9});leave(d,{kind:"column",x,y:y+12,art:"water",z:2.7,life:.75})}
      ringOf(x,y,r,4,"#c9fbff");return true
    }
    if(k==="whirl"){
      if(warn){circle(x,y,r,"#46e4ff",u,now,6);return true}
      const z=u>.9?(1-u)*10:1;
      ctx.fillStyle="#04101e90";ctx.beginPath();ctx.arc(x,y,r*z,0,tau);ctx.fill();
      swirl("water",x,y,r*1.06*z,now*1.7,.1);ringOf(x,y,r*z,3,"#c9fbff");lights(x,y,r,6,"#8ff4ff",-now*1.3,6);return true
    }
    if(k==="tide"){
      if(warn){lane(x,y,a,f.len,r+5,"#46e4ff",u,now);return true}
      if(once(f,"shown")){hitstop(4);for(let j=2;j<9;j++)leave(d,{kind:"column",x:x+cos(a)*f.len*j/10,y:y+sin(a)*f.len*j/10+14,art:"water",z:1.9,life:.5+j%3*.07})}
      ctx.save();ctx.translate(round(x),round(y));ctx.rotate(a);beam("water",f.len,(r+5)*(u>.8?(1-u)*5:1),now);ctx.restore();return true
    }
    if(k==="meteor"||k==="hammer"){
      const big=k==="hammer";
      if(warn){
        circle(x,y,r,big?"#ff4a5c":"#ff8a3a",u,now,big?12:6);
        const fall=big?.7:.42;
        if(t>-fall){
          const h=-t/fall*620,z=big?8:4;
          for(let j=1;j<7;j++)plot(x+sin(j*3+now*40)*4,y-h-z*5-j*z*3.4,z*(7-j)*.9,z*3.4,j<3?"#ffdd66":j<5?"#ff7a2a":"#b3241f");
          if(big)blastArt.draw("red",x,y-h,74,.12);
          ctx.save();ctx.translate(round(x),round(y-h));ctx.rotate(floor(now*12)*.5);stamp(boulder(),0,0,z);ctx.restore()
        }
        return true
      }
      if(once(f,"shown")){
        impact(d,x,y,r,big?"red":"fire",big?"#ff4a5e":"#ff8f35",big?9:3);
        leave(d,{kind:"column",x,y:y+14,art:"fire",z:big?6.5:2.6,life:big?1:.6});
        if(big)for(let j=0;j<12;j++)leave(d,{kind:"column",x:x+cos(j*tau/12)*r*.8,y:y+sin(j*tau/12)*r*.7+10,art:"lava",z:2.3,life:.6+j%4*.07})
      }
      ringOf(x,y,r,4,"#fff3c4");return true
    }
    if(k==="rift"){
      if(warn){lane(x,y,a,f.len,r+5,"#ff8a3a",u,now);return true}
      if(once(f,"shown")){hitstop(3);for(let j=1;j<8;j++){const X=x+cos(a)*f.len*j/8,Y=y+sin(a)*f.len*j/8;leave(d,{kind:"crack",x:X,y:Y,r:44,art:"#ff9a2a",seed:j+a*7,life:1.1});leave(d,{kind:"column",x:X,y:Y+10,art:"lava",z:1.5,life:.42+j*.04})}}
      ctx.save();ctx.translate(round(x),round(y));ctx.rotate(a);beam("lava",f.len,(r+5)*(1-u*.6),now);ctx.restore();return true
    }
    if(k==="quill"){
      if(warn){if(t>-.5)lane(x,y,a,150,11,"#ff6a7a",u,now);return true}
      for(let j=1;j<4;j++)plot(x-cos(a)*(14+j*11),y-sin(a)*(14+j*11),9-j*2,9-j*2,j%2?"#ffd9a0":"#e8343f");
      ctx.save();ctx.translate(round(x),round(y));ctx.rotate(a);plot(0,0,40,17,dark);stamp(feather(f.face%2?"#fff0d8":"#e8343f"),0,0,2.2);ctx.restore();return true
    }
    if(k==="ember"){
      if(warn){if(t>-.6){pixelLine(x+cos(a)*34,y+sin(a)*34,x+cos(a)*(50+70*u),y+sin(a)*(50+70*u),"#ff9a2a",4)}return true}
      comet("fire",x,y,a,1.45,now+a);pixelRing(x,y,r+2,"#fff3c4",2);return true
    }
    if(k==="fire"){
      const v=f.t/f.life,big=min(1,v*8)*(v>.75?(1-v)*4:1);
      ctx.fillStyle="#ff5a1e30";ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();pixelRing(x,y,r,"#ff7a2a",3);
      for(let j=0;j<3;j++)column("fire",x+(j-1)*17,y+12+(j%2)*6,.12+((now*1.9+j*.37+x*.01)%1)*.42,(1.05+.3*(j%2))*max(.3,big));
      return true
    }
    if(k==="rock"){
      if(floor(t*8)!==f.drop){f.drop=floor(t*8);leave(d,{kind:"bits",x,y:y+6,r:20,n:3,seed:t*9,colors:["#b59c86","#87706a"],size:6,life:.4})}
      ctx.save();ctx.translate(round(x),round(y));ctx.rotate(floor(t*14)*.5);
      stamp(boulder(),0,0,2.2);ctx.restore();return true
    }
    if(k==="head"){
      const c=rainbow[f.face];
      if(warn){lane(x,y,a,190,17,c,u,now);ringOf(x,y,30*(1-u)+14,3,c);return true}
      comet(c,x,y,a,3.1,now+f.face*.1);
      for(let j=1;j<6;j++)plot(x-cos(a)*(26+j*15)+sin(j*3+now*13)*9,y-sin(a)*(26+j*15)+cos(j*2+now*11)*9,8-j,8-j,rainbow[(f.face+j)%8]);
      ringOf(x,y,21,3,c);eight.face(f.face+1,x,y,38,43);return true
    }
    if(k==="laser"){
      const n=round(((a%tau+tau)%tau)/(tau/8)),c=rainbow[(n+8)%8];
      if(warn){
        ctx.save();ctx.translate(round(x),round(y));ctx.rotate(a);ctx.fillStyle=dark+"60";ctx.fillRect(40,-r-3,f.len,r*2+6);ctx.fillStyle=c+"30";ctx.fillRect(40,-r-3,f.len*u,r*2+6);
        for(const s of [-1,1]){ctx.fillStyle=c;ctx.fillRect(40,s*(r+3)-1,f.len,3)}
        for(let p=(now*420)%90;p<f.len*u;p+=90)plot(p+40,0,26,4,"#ffffff");ctx.restore();
        ringOf(x,y,120*(1-u)+44,4,c);lights(x,y,120,3,c,-now*.8+n,9);return true
      }
      if(once(f,"shown")){if(!n){leave(d,{kind:"wave",x,y,r:150,art:"bell",life:.5});hitstop(6)}for(let j=1;j<6;j++)leave(d,{kind:"bits",x:x+cos(a)*j*170,y:y+sin(a)*j*170,r:46,n:6,seed:j+n,colors:[c,"#ffffff"],life:.75})}
      const w=(r+5)*(t<.06?.5+t*8:u>.8?(1-u)*5:1);
      ctx.save();ctx.translate(round(x),round(y));ctx.rotate(a);ctx.translate(34,0);beam(c,f.len,max(2,w),now);ctx.restore();
      swirl(c,x,y,58,now,.3);return true
    }
    if(k==="slice"){
      if(warn){
        ctx.save();ctx.translate(round(x),round(y));ctx.rotate(a);ctx.fillStyle="#ff5f9a2e";ctx.fillRect(0,-r,f.len,r*2);
        for(const s of [-1,1]){ctx.fillStyle=dark;ctx.fillRect(0,s*r-3,f.len,6);ctx.fillStyle="#ff7ab0";ctx.fillRect(0,s*r-1,f.len,3)}
        plot(f.len*u,0,30,5,"#ffffff");plot(f.len*u/2,0,f.len*u,3,"#ffd0e4");ctx.restore();return true
      }
      if(once(f,"shown")){leave(d,{kind:"bits",x:x+cos(a)*120,y:y+sin(a)*120,r:120,n:12,seed:a*9,colors:["#ff98dc","#ffffff","#ffe27e"],size:7,life:.7});hitstop(2)}
      ctx.save();ctx.translate(round(x+cos(a)*f.len/2),round(y+sin(a)*f.len/2));ctx.rotate(a);
      for(const [w,c] of [[r*2+8,dark],[r*2+2,"#c42a78"],[r*1.4,"#ff98dc"],[r*.7,"#fff4fb"]])for(let j=-14;j<=14;j++){const h=w*sqrtPos(1-(j/14.5)**2)*(1-u*.55);ctx.fillStyle=c;ctx.fillRect(round(j*f.len/28)-5,round(-h/2-7*(1-(j/14)**2)),10,round(h))}
      ctx.restore();return true
    }
    return false
  }
  const rainbow=["#ff5059","#ff9451","#ffe968","#81fb8f","#61e0ec","#669dff","#c28cff","#ff98dc"];
  const boulder=()=>tile("boulder",13,12,put=>{const pal=inks.stone;for(let y=0;y<12;y++)for(let x=0;x<13;x++){const q=1-hypot((x-6)/6.6,(y-5.5)/6)-.08*sin(x*2.1+y*1.4);if(q>0)put(x,y,q<.13?dark:pal[clamp(floor(4.6-(x+y)*.17+noise(x*7+y)*1.3),1,5)])}});
  // The halo closes on the hero from every side. The gap to dodge into is time, not space.
  function halo(f,p){
    const r=32+max(0,-f.t)*103,u=f.t<0?clamp(1+f.t/f.delay,0,1):1,now=run.t,{x,y}=p;
    ctx.imageSmoothingEnabled=false;
    for(let j=0;j<16;j++){
      const a=j*tau/16+now*.7,c=rainbow[j>>1],len=j%2?20:46;
      pixelLine(x+cos(a)*(r+8),y+sin(a)*(r+8),x+cos(a)*(r+8+len),y+sin(a)*(r+8+len),dark,10);
      pixelLine(x+cos(a)*(r+8),y+sin(a)*(r+8),x+cos(a)*(r+8+len),y+sin(a)*(r+8+len),c,6);
      plot(x+cos(a)*(r+len+12),y+sin(a)*(r+len+12),9,9,"#fff8cb")
    }
    ringOf(x,y,r,5,u>.82?"#ffffff":"#ffe27e");pixelRing(x,y,30,"#4df5e2",3);
    if(f.t>=0){blastArt.draw("bell",x,y,150,f.t/f.life);if(once(f,"shown"))hitstop(5)}
    ctx.fillStyle=dark;ctx.fillRect(round(x)-112,round(y)-80,224,23);
    ctx.fillStyle="#fff8cb";ctx.textAlign="center";ctx.font="bold 15px sans-serif";ctx.fillText(f.t<0?"全域・輪が閉じる瞬間に回避":"神の後光",x,y-63)
  }
  // The two tyrants keep their own drawings. This adds weight under them.
  function under(f,d,q){
    const {kind:k,x,y,r,t}=f;
    if(t<0){
      ctx.save();ctx.globalAlpha*=.38;
      if(k==="reich"){const u=clamp(1+t/f.delay,0,1);swirl("black",x,y,r*(1.05-.1*u),run.t*.6,.45);if(u>.5&&floor(u*40)!==f.drop){f.drop=floor(u*40);hitstop(1.5)}}
      if(k==="button")swirl("violet",x,y,r*1.02,run.t*.7,.5);
      ctx.restore();
      return
    }
    if(k==="booster"&&floor(t*22)!==f.drop){f.drop=floor(t*22);leave(d,{kind:"bits",x,y,r:26,n:4,seed:t*31,colors:["#c8bcc8","#8d8090","#ffb04e"],size:9,life:.5})}
    if(k==="dash"&&floor(t*24)!==f.drop){f.drop=floor(t*24);leave(d,{kind:"bits",x,y:y+20,r:52,n:6,seed:t*17,colors:["#ffffff","#bfe9ff","#7cc8ff"],size:9,life:.55})}
    if(!once(f,"shown"))return;
    if(k==="dash")impact(d,q.x,q.y,80,"frost","#dff4ff",4);
    if(k==="boast"){impact(d,x,y,r,"fire","#ff7a3c",3);leave(d,{kind:"column",x,y:y+10,art:"fire",z:2.5,life:.6})}
    if(k==="trash")leave(d,{kind:"wave",x,y,r:r*1.1,art:"brass",life:.4});
    if(k==="card"&&!f.i&&!f.j){hitstop(3);leave(d,{kind:"bits",x,y,r:300,n:22,seed:x,colors:["#ffb03c","#e82234","#ffffff"],size:8,life:.6})}
    if(k==="button"||k==="reich"){
      impact(d,x,y,r,"fire","#ffac48",9);leave(d,{kind:"column",x,y:y+30,art:"fire",z:k==="reich"?7:6,life:1.05});
      const n=k==="reich"?14:9;for(let j=0;j<n;j++)leave(d,{kind:"column",x:x+cos(j*tau/n)*r*.78,y:y+sin(j*tau/n)*r*.72+10,art:k==="reich"?"lava":"fire",z:2.6,life:.7+.07*(j%4)})
    }
    if(k==="backfire"){impact(d,x,y,r,"brass","#ffc566",4);leave(d,{kind:"column",x,y:y+12,art:"violet",z:3,life:.7})}
    if(k==="stroke"){hitstop(3);for(let j=1;j<7;j++)leave(d,{kind:"bits",x:x+cos(f.a)*f.len*j/7,y:y+sin(f.a)*f.len*j/7,r:52,n:7,seed:j+f.hue,colors:[["#c23b4e","#3f6fb5","#d19a2e"][f.hue],"#fff6d0"],size:10,life:.6})}
    if(k==="reject"){impact(d,x,y,r,"red","#ff4a5e",6)}
    if(k==="crush"){impact(d,x,y,r,"fire","#ff8f35",7);for(let j=0;j<8;j++)leave(d,{kind:"column",x:x+cos(j*tau/8)*r*.75,y:y+sin(j*tau/8)*r*.65+8,art:"stone",z:2.1,life:.6})}
    if(k==="ice")leave(d,{kind:"bits",x,y,r:32,n:5,seed:x,colors:["#ffffff","#7cd0ff"],size:7,life:.45})
  }
  // Power gathers around the warden at the start of each art.
  function gather(d,q){
    if(q.air||d.skill<0||q.hp<=0)return;
    const u=d.age/.5;
    if(u>=1)return;
    const id=q.idCrypt,pal=ramp(elements[id]);
    ctx.imageSmoothingEnabled=false;swirl(elements[id],q.x,q.y+8,64+34*(1-u),run.t,.42);
    for(let j=0;j<14;j++){const a=j*2.4+u*2,r=(1-u)*(120+30*noise(j))+30;plot(q.x+cos(a)*r,q.y+sin(a)*r*.8,9*(1-u)+4,9*(1-u)+4,id===4?rainbow[j%8]:pal[3+j%3])}
  }
  // After-images of a rushing warden, drawn by its own body routine.
  function trail(q,draw){
    const path=q.path??=[],last=path.at(-1);
    if(!last||run.t<last.t||run.t-last.t>=.035){path.push({x:q.x,y:q.y,t:run.t});while(path.length>7||path.length&&(path[0].t>run.t||run.t-path[0].t>.3))path.shift()}
    path.slice(0,-1).forEach((v,j)=>{
      if(hypot(v.x-q.x,v.y-q.y)<34)return;
      ctx.save();ctx.globalAlpha*=.09+.06*j;ctx.translate(round(v.x-q.x),round(v.y-q.y));draw(j);ctx.restore()
    })
  }

  // ---- Name plate for the last art of a cycle -----------------------------------
  let plate,shownFor;
  const finales={0:1,1:2,2:6,3:4,4:5};
  function announceArt(d,q,name,known=0){
    const key=d.next,big=(known>3?known-1:finales[q.idCrypt])===d.skill||q.idCrypt===4&&d.skill===8;
    if(shownFor===d&&plate?.key===key)return;
    if(!plate){plate={node:document.createElement("div"),key:0};plate.node.id="crypt-art";plate.node.setAttribute("aria-hidden","true");plate.node.append(document.createElement("canvas"),document.createElement("b"));ui.game.append(plate.node)}
    shownFor=d;plate.key=key;
    const {node}=plate;node.classList.remove("on");
    if(!big||!name)return;
    const c=node.firstChild,face=crypt.portrait(q.idCrypt),g=c.getContext("2d");
    c.width=c.height=72;g.imageSmoothingEnabled=false;
    if(q.idCrypt===5)g.drawImage(face,0,2,72,68);
    else if(face?.naturalWidth){const w=face.naturalWidth,h=face.naturalHeight,s=min(w,h*.62);g.drawImage(face,(w-s)/2,h*.04,s,s,0,0,72,72)}
    node.lastChild.textContent=name;node.style.setProperty("--tone",ramp(elements[q.idCrypt])[3]);
    void node.offsetWidth;node.classList.add("on")
  }
  function hush(){plate?.node.classList.remove("on")}

  // ---- Vault machinery: one strike per facility -------------------------------------
  const sites=[
    {art:"fire",mode:"shell"},{art:"gold",mode:"train"},{art:"stone",mode:"pillar"},{art:"ice",mode:"spikes"},
    {art:"gold",mode:"tracer"},{art:"lava",mode:"columns"},{art:"water",mode:"beam"},{art:"fire",mode:"train"},
    {art:"poison",mode:"cloud"},{art:"scan",mode:"beam"},{art:"gold",mode:"beam",star:true},{art:"mutant",mode:"columns"},
    {art:"ice",mode:"ghosts"},{art:"ice",mode:"spikes"},{art:"mutant",mode:"cloud"},{art:"black",mode:"beam",star:true}
  ];
  function hazard(d,i,v){
    const {x,y,w,h,t}=v,site=sites[i],pal=ramp(site.art),color=pal[3],long=w>h,len=max(w,h),half=min(w,h)/2,now=run.t;
    ctx.save();ctx.imageSmoothingEnabled=false;
    if(t<0){
      const u=clamp(1+t/1.2,0,1);
      ctx.fillStyle=dark+"70";ctx.fillRect(x-w/2,y-h/2,w,h);
      ctx.fillStyle="#ff4a2c40";ctx.fillRect(x-w/2*(long?1:u),y-h/2*(long?u:1),w*(long?1:u),h*(long?u:1));
      // Hazard tape on the long sides, corners on the square ones.
      ctx.beginPath();ctx.rect(x-w/2,y-h/2,w,h);ctx.clip();
      for(let s=-len/2-40+(now*50)%32;s<len/2+20;s+=32)for(const e of [-1,1])for(let n=0;n<3;n++)long?plot(x+s+n*4,y+e*(h/2-3-n*3),14,4,"#ffb13d"):plot(x+e*(w/2-3-n*3),y+s+n*4,4,14,"#ffb13d");
      ctx.restore();ctx.save();ctx.imageSmoothingEnabled=false;
      ctx.fillStyle="#ff6a48";for(const s of [-1,1]){ctx.fillRect(x-w/2,y+s*h/2-2,w,4);ctx.fillRect(x+s*w/2-2,y-h/2,4,h)}
      if(site.mode==="train"){for(const s of [-1,1])plot(x,y+s*23,w,4,"#c9b08a");const go=-w/2+w*u*.4;ctx.fillStyle="#fff2b055";ctx.beginPath();ctx.moveTo(x-w/2,y-8);ctx.lineTo(x+go,y-h/2);ctx.lineTo(x+go,y+h/2);ctx.lineTo(x-w/2,y+8);ctx.fill();plot(x-w/2+8,y,16,22,"#fffbe0")}
      if((site.mode==="shell"||site.mode==="pillar")&&t>-.45){const fall=-t/.45*520,s=1-fall/700;ctx.fillStyle="#05020a99";ctx.beginPath();ctx.ellipse(x,y+10,max(4,34*s),max(2,16*s),0,0,tau);ctx.fill();
        if(site.mode==="shell"){plot(x,y-fall-26,18,34,dark);plot(x,y-fall-26,12,28,"#8d97a8");plot(x,y-fall-10,12,8,"#d8322f");for(let j=1;j<6;j++)plot(x+sin(j*3+now*40)*3,y-fall-40-j*13,14-j*2,12,j<3?"#ffdd66":"#ff7a2a")}
        else pillar(x,y-fall)}
      ctx.restore();return
    }
    const life=i===8||i===14?1.2:.42,k=t/life;
    if(once(v,"shown")){
      hitstop(site.mode==="train"?4:3);
      if(site.mode==="shell"||site.mode==="pillar"){impact(d,x,y,half*1.15,site.mode==="shell"?"fire":"brass",color,5);leave(d,{kind:"column",x,y:y+20,art:site.art,z:2.7,life:.65})}
      else for(let j=0;j<5;j++){const s=(j-2)*len/5;leave(d,{kind:"bits",x:x+(long?s:0),y:y+(long?0:s),r:half+34,n:6,seed:j+x,colors:[color,pal[4],pal[2]],life:.6})}
    }
    ctx.fillStyle=pal[1]+"90";ctx.fillRect(x-w/2,y-h/2,w,h);
    if(site.mode==="beam"){
      ctx.save();ctx.translate(round(x),round(y));if(!long)ctx.rotate(PI/2);ctx.translate(-len/2,0);beam(site.art,len,half,now);
      if(site.star)for(let j=0;j<6;j++){const s=(j*len/6+now*500)%len;ctx.save();ctx.translate(s,0);ctx.rotate(now*6+j);for(let n=0;n<5;n++){ctx.rotate(tau/5);plot(9,0,18,6,i===15?"#0a0410":"#ffffff")}plot(0,0,12,12,i===15?"#ff3c50":"#fff0a0");ctx.restore()}
      ctx.restore()
    }else if(site.mode==="tracer"){
      for(let j=0;j<9;j++){const lanePos=(j%5-2)*half*.4,s=((j*.37+now*3.4)%1-.5)*len,X=long?x+s:x+lanePos,Y=long?y+lanePos:y+s;plot(X,Y,long?74:8,long?8:74,dark);plot(X,Y,long?68:4,long?4:68,j%2?"#ffdd66":"#fff8d8")}
      for(const e of [-1,1]){const X=x+(long?e*len/2:0),Y=y+(long?0:e*len/2);blastArt.draw("brass",X,Y,46,(now*6)%1)}
    }else if(site.mode==="spikes"){
      const n=floor(len/26),grow=min(1,k*6)*(k>.75?(1-k)*4:1);
      for(let j=0;j<=n;j++)for(const e of [-1,0,1]){const s=(j/n-.5)*(len-20)+e*7,X=x+(long?s:e*half*.62),Y=y+(long?e*half*.62:s)+14;shard("ice",X,Y,(30+18*noise(j*3+e))*grow+4,(noise(j+e*5)-.5)*.5,.62)}
    }else if(site.mode==="columns"){
      for(let j=0;j<5;j++)column(site.art,x+cos(j*tau/5+x)*(j?half*.66:0),y+sin(j*tau/5+x)*(j?half*.5:0)+16,clamp(.1+k*.85-j*.03,0,.98),1.9)
    }else if(site.mode==="cloud"){
      const fade=k>.75?(1-k)*4:1;
      for(let j=0;j<7;j++){const a=j*tau/7+now*.8,rr=j?half*.58:0;swirl(site.art,x+cos(a)*rr,y+sin(a)*rr*.9,half*(.52+.08*sin(now*5+j))*max(.35,fade),now+j*.3,.02)}
      for(let j=0;j<10;j++){const b=(now*.9+noise(j))%1;plot(x+(noise(j*3)-.5)*w*.85,y+h*.42-b*h*.85,7*(1-b)+3,7*(1-b)+3,j%2?pal[5]:pal[3])}
    }else if(site.mode==="ghosts"){
      for(let j=0;j<9;j++){const s=((j/9+now*.9)%1-.5)*len,Y=y+(j%2?-1:1)*half*.34;ctx.globalAlpha=.35;plot(x+s-22,Y+3,34,16,"#94bdff");ctx.globalAlpha=1;stationArt.actor(ctx,round(x+s),round(Y),"ghost",now+j,0,j%2?"#dcfaff":"#9ec4ff")}
    }else if(site.mode==="train"){
      const go=(now*980)%104;
      for(let j=-4;j<=4;j++){const X=x+j*104+go;if(abs(X-x)>w/2+40)continue;
        plot(X,y,98,66,dark);plot(X,y,92,60,pal[1]);plot(X,y-6,92,34,pal[2]);plot(X,y-24,92,8,pal[4]);plot(X,y+22,92,8,"#2a2636");
        for(let n=-1;n<=1;n++){plot(X+n*28,y-4,20,18,dark);plot(X+n*28,y-4,15,13,"#fff2b0")}
        for(const e of [-1,1]){plot(X+e*30,y+32,16,8,dark);plot(X+e*30+sin(now*60+j)*8,y+36,6,6,"#fff6c0")}}
      for(let j=0;j<12;j++)plot(x+(((j*.31+now*2.2)%1)-.5)*w,y+(j%2?-1:1)*(half+4+8*noise(j)),14,4,j%3?"#ffdd66":"#ffffff")
    }
    // The true edge stays visible for as long as it can hurt.
    ctx.fillStyle="#fff7ce";for(const s of [-1,1]){ctx.fillRect(x-w/2,y+s*h/2-1,w,3);ctx.fillRect(x+s*w/2-1,y-h/2,3,h)}
    ctx.restore()
  }
  function pillar(x,y){plot(x,y-40,48,108,dark);for(let j=0;j<6;j++)plot(x,y-84+j*17,42,15,j%2?"#b59c86":"#87706a");plot(x-13,y-42,7,98,"#dcc8a6");for(const s of [-1,1])plot(x,y-42+s*50,56,12,"#dcc8a6")}

  // ---- Guards in the vault rooms ---------------------------------------------------
  function guard(e,color,rank){
    const u=clamp(1-e.wind/.75,0,1),now=run.t;
    if(e.unit===2){
      // A ward harms nobody, so it stays a light outline.
      pixelRing(e.x,e.y,150,color,2);pixelRing(e.x,e.y,max(3,round(150*u)),color,2);
      for(let j=0;j<6;j++){const a=j*tau/6+now;plot(e.x+cos(a)*150*(1-u),e.y+sin(a)*150*(1-u),7,7,"#ffffff")}
      return
    }
    for(let j=e.unit?-1:0;j<=e.unit;j++)lane(e.x,e.y,e.dir+j*.32,e.unit===0?225+12*(rank-1):350,e.unit===0?e.type.size+3:9,e.unit===1&&!j&&rank>=3?"#ff5967":color,u,now);
    lights(e.x,e.y,38,6,color,-now*1.4,7)
  }
  function room(d){
    decor(d);
    ctx.imageSmoothingEnabled=false;
    for(const f of d.traps||[]){
      const u=clamp(1+f.t/f.delay,0,1),{x,y,r,a}=f;
      if(f.t<0){if(f.k==="disc")circle(x,y,r,"#ff6a48",u,run.t,5);else lane(x,y,a,f.len,r+5,"#ff5967",u,run.t);continue}
      if(once(f,"shown")){
        if(f.k==="disc"){impact(d,x,y,r,"fire","#ff9a2a",3);leave(d,{kind:"column",x,y:y+10,art:"fire",z:r/24,life:.55})}
        else hitstop(3)
      }
      if(f.k==="disc")ringOf(x,y,r,3,"#fff3c4");
      else{ctx.save();ctx.translate(round(x),round(y));ctx.rotate(a);beam("fire",f.len,(r+5)*(1-.7*f.t/f.life),run.t);ctx.restore()}
    }
    for(const e of run.enemies)if(e.charge>0&&e.unit!=null)comet("fire",e.x,e.y,Math.atan2(e.dy,e.dx),2.8,run.t);
    let n=0;
    for(const s of run.threats)if(s.life>0&&!(s.delay>0)&&n++<60)comet(s.piercing?"#ff5967":s.kind==="poison"?"poison":"violet",s.x,s.y,Math.atan2(s.vy,s.vx),.95,run.t)
  }
  return {swirl,beam,circle,lane,paint,halo,under,decor,gather,trail,announceArt,hush,hazard,guard,room,shake,rainbow}
})();
