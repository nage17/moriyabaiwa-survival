"use strict";
// Attacks for the two hidden wardens. The joke is always on the tyrant:
// boasts that miss, applause nobody dares to stop, and an empire that cannot count.
const tyrant=(()=>{
 const {sin,cos,PI,round,floor,max,min,abs,hypot,atan2}=Math,tau=PI*2;
 const names={
   2:["南の風、ときどき紙くず","全弾命中（当局発表）","最初に拍手をやめた者","十万人でめくる一枚の絵","膝を曲げるな","三段目はどこへ行った","机の上の赤いボタン"],
   3:["冬服は不要である","三時間つづく嘘","二度落ちた画学生","反対意見はありません","千年のはずが十二年"]
 };
 const tiles=new Map();
 function tile(name,rows,palette){
   let c=tiles.get(name);
   if(c)return c;
   c=document.createElement("canvas");c.width=rows[0].length+2;c.height=rows.length+2;
   const g=c.getContext("2d"),on=(x,y)=>rows[y]?.[x]!==undefined&&rows[y][x]!==".";
   for(let y=-1;y<=rows.length;y++)for(let x=-1;x<=rows[0].length;x++){
     if(on(x,y))g.fillStyle=palette[+rows[y][x]];
     else if(on(x-1,y)||on(x+1,y)||on(x,y-1)||on(x,y+1))g.fillStyle="#140a14";
     else continue;
     g.fillRect(x+1,y+1,1,1)
   }
   tiles.set(name,c);return c
 }
 // Text on a coarse grid. One colour, optional dark rim.
 function word(text,color,px=16,rim=true){
   const key=text+color+px+rim;
   let c=tiles.get(key);
   if(c)return c;
   const w=ceilWidth(text,px),h=px+6,raw=document.createElement("canvas");raw.width=w;raw.height=h;
   const pen=raw.getContext("2d",{willReadFrequently:true});
   pen.font="bold "+px+"px 'MS Gothic',monospace";pen.textAlign="center";pen.textBaseline="middle";pen.fillText(text,w/2,h/2+1);
   const data=pen.getImageData(0,0,w,h).data,on=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&data[(y*w+x)*4+3]>105;
   c=document.createElement("canvas");c.width=w;c.height=h;
   const g=c.getContext("2d");
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     if(on(x,y))g.fillStyle=color;
     else if(rim&&(on(x-1,y)||on(x+1,y)||on(x,y-1)||on(x,y+1)))g.fillStyle="#140a14";
     else continue;
     g.fillRect(x,y,1,1)
   }
   if(tiles.size>220)tiles.clear();
   tiles.set(key,c);return c
 }
 const ceilWidth=(text,px)=>Math.ceil([...text].reduce((n,v)=>n+(v.charCodeAt(0)<256?px*.6:px),0))+6;
 const stamp=(im,x,y,z=2)=>ctx.drawImage(im,round(x-im.width*z/2),round(y-im.height*z/2),im.width*z,im.height*z);
 const move=(f,a,r)=>{f.x+=cos(a)*r;f.y+=sin(a)*r};
 const inside=(x,y)=>({x:clamp(x,-925,925),y:clamp(y,-625,625)});
 const strength=(q,power)=>Math.round(power*(q.hp<=q.maxHp*.5?1.95:1.6));

 const balloon=()=>tile("balloon",["...00000...","..0111100..",".011221100.",".012211100.",".011111000.",".011110000.","..0111000..","...00000...",".....3.....","....3.3....","...44444...","..4454544..","..4544454..","..4454544..","...44444..."],["#8fb6c4","#e6f7f4","#ffffff","#e8d6b0","#a3642e","#ffc46b"]);
 // A clockwork toy in step, with the key still in its back.
 const toy=n=>tile("toy"+n,["...00000...","...01110...","....222....","....222....","..3333333..","55.33433.3.","5533343333.","55.33433.3.","...33433...",...(n?["...666.....","...66.666..","...77....77","...77......"]:["...666666..","...66...777","...77......","...77......"])],["#ffd23e","#ff3b30","#ffd9ae","#ff3b30","#ffe680","#ffd23e","#ffffff","#8a2230"]);
 const hand=()=>tile("hand",["..1.1.1..","..1.1.1.1","1.1111111","111111111",".11111111","..111111.","..333333.","..333333."],["","#ffffff","","#ff2f5e"]);
 // Pale rim around the dark one, so a small shape reads on any floor.
 function lit(im,color){
   const key="lit"+color+[...tiles].find(e=>e[1]===im)?.[0];
   let c=tiles.get(key);
   if(c)return c;
   c=document.createElement("canvas");c.width=im.width+4;c.height=im.height+4;
   const g=c.getContext("2d");
   for(const [x,y] of [[1,2],[3,2],[2,1],[2,3]])g.drawImage(im,x,y);
   g.globalCompositeOperation="source-in";g.fillStyle=color;g.fillRect(0,0,c.width,c.height);
   g.globalCompositeOperation="source-over";g.drawImage(im,2,2);
   tiles.set(key,c);return c
 }
 const gauge=(f,k=1)=>clamp(1+f.t/(f.delay*k),0,1);

 function cast(id,k,d,q,p,a,hot,add){
   if(id===2){
     if(k===0){
       // Bags drift in on the wind and split open above the hero.
       const wind=p.x>0?-1:1;
       for(let i=0;i<9;i++)add("balloon",{x:p.x-wind*(330+floor(i/3)*105),y:p.y+(i%3-1)*105+Math.random()*34-17},.35+i%3*.12,2.7,15,11,
         {wind,speed:215+Math.random()*40,pop:.75+Math.random()*1.35});
     }
     if(k===1)for(let i=0;i<6;i++){
       const s=i?inside(p.x+cos(i*2.4+a)*(75+i*25),p.y+sin(i*2.4+a)*(75+i*25)):{x:p.x,y:p.y};
       add("boast",s,1.3+i*.09,.32,58,14,{lie:i%2===1,ox:s.x,oy:s.y});
     }
     if(k===2){
       const gap=Math.random()*tau;
       for(let i=0;i<2;i++)add("clap",p,.75+i*.95,2.5,16,12,{gap:gap+i*2.3,spin:i?-1:1,far:300,shape:true});
     }
     if(k===3){
       const beats=hot?4:3,turn=floor(Math.random()*2),mark=["万","歳"];
       const c=inside(p.x,p.y);
       for(let b=0;b<beats;b++)for(let j=-2;j<=2;j++)for(let i=-3;i<=3;i++){
         const on=b===2?(abs(i)+turn)%2===0:(i+j+b+turn+8)%2===0;
         if(!on)add("safe",{x:c.x+i*92,y:c.y+j*92},.9+b*.66,.12,44,0,{beat:b});
         else add("card",{x:c.x+i*92,y:c.y+j*92},.9+b*.66,.24,44,12,{i,j,beat:b,mark:mark[b%2],shape:true});
       }
     }
     if(k===4)for(let n=0;n<3;n++){
       const side=n%2?-1:1,hole=floor(Math.random()*5)-2,from=p.x-side*400,pace=hot?300:265;
       add("rank",{x:from,y:p.y},.6+n*.62,2.7,0,0,{side,from,pace,hole});
       for(let j=-5;j<=5;j++)if(j!==hole&&j!==hole+1)
         add("toy",{x:p.x-side*400,y:p.y+j*52},.6+n*.62,2.7,15,16,{side,from,pace});
     }
     if(k===5)add("booster",q,.5,2.15,16,12,{stage:0,ax:p.x,ay:p.y,sx:q.x,sy:q.y});
     if(k===6){add("button",p,1.95,.3,177,38);add("backfire",q,2.25,.75,60,0);d.cd=3.5}
     return
   }
   if(k===0)add("dash",q,.68,.54,33,19,{speed:1320,style:3,turn:false,snow:true});
   if(k===1)for(let n=0;n<5;n++)for(let j=-3;j<=3;j++)
     add("lie",{x:q.x+q.facing*24,y:q.y-46},.94+n*.24,2.1,11,14,{a:a+(j+(n%2?.5:0))*.24,speed:330,char:"ウソ"});
   if(k===2){
     for(let i=0;i<3;i++)add("stroke",p,.95+i*.38,.34,21,13,{a:a+i*1.15+.5,len:760,track:.78,hue:i});
     for(let i=0;i<2;i++)add("reject",p,2.05+i*.72,.36,92,16,{track:.72,turn:i?.16:-.2});
   }
   if(k===3){announce("「はい」を破り捨てて、総統の回復を止めろ",1.8);
     for(let i=0;i<5;i++){const b=i*tau/5;add("soul",{x:q.x+228*cos(b),y:q.y+228*sin(b)},.46,1.95,12,0)}}
   if(k===4){add("reich",p,2.15,.42,324,42);d.cd=3.8}
 }

 // Runs once per frame per effect, before the shared collision check.
 function tick(f,d,q,p,dt){
   const k=f.kind;
   if(f.t<0){
     if(f.track&&f.t<-f.track){
       const s=inside(p.x,p.y);
       f.x=s.x-(f.len?cos(f.a)*f.len/2:0);f.y=s.y-(f.len?sin(f.a)*f.len/2:0);
     }
     // The announced target stays up on the map. The missile has other ideas.
     if(k==="boast"&&f.lie&&!f.moved&&f.t>-.8){
       f.moved=true;
       const b=Math.random()*tau,s=inside(p.x+cos(b)*45,p.y+sin(b)*45);
       f.x=s.x;f.y=s.y;
     }
     return
   }
   if(!f.rung){
     f.rung=true;
     if(["boast","trash","button","reich","backfire"].includes(k))sample("boom",k==="trash"?.12:.24,.12);
     if(k==="card"&&!f.i&&!f.j||k==="reject"||k==="stroke")sample("click",.3,.1,.8);
     if(k==="reject")sample("punch",.3,.1,.8);
   }
   if(k==="balloon"){
     f.x+=f.wind*f.speed*dt;f.y+=sin(f.t*4+f.pop*9)*22*dt;
     if(f.t>=f.pop){
       f.t=f.life;f.power=0;
       d.fx.push({kind:"trash",x:f.x,y:f.y+34,t:-.6,delay:.6,life:.34,r:54,power:strength(q,13),a:0});
     }
   }
   if(k==="clap"){
     // Closes one clap at a time.
     const n=f.t/f.life*9,u=floor(n)+min(1,(n%1)*2.6);
     f.radius=f.far-(f.far-34)*min(1,u/9);
     f.gap+=f.spin*.2*dt;
     if(floor(n)!==f.beat){f.beat=floor(n);sample("punch",.12,.08,1.5)}
   }
   if(k==="toy"||k==="rank"){
     const n=f.t/.34;
     f.x=f.from+f.side*f.pace*.34*(floor(n)+min(1,(n%1)*2.4));
   }
   if(k==="lie")f.r=11+min(13,f.t*13);
   if(k==="booster")fly(f,d,q,p,dt);
   if(k==="dash"&&f.snow&&!(f.chill>f.t)){
     f.chill=f.t+.085;
     d.fx.push({kind:"ice",x:f.x,y:f.y+18,t:-.62,delay:.62,life:.5,r:30,power:strength(q,9),a:0});
   }
 }
 function shed(f,d,q,count,r=8){
   sample("boom",.2,.1,1.1);
   const b=Math.random()*tau;
   for(let j=0;j<count;j++)d.fx.push({kind:"scrap",x:f.x,y:f.y,t:0,life:2.5,a:b+j*tau/count,speed:275,r,power:strength(q,14)});
 }
 function fly(f,d,q,p,dt){
   const t=f.t;
   if(t<.85){
     const half=t<.4,u=half?t/.4*.55:.55+(t-.4)/.45*.45;
     f.a=atan2(f.ay-f.sy,f.ax-f.sx);
     f.x=f.sx+(f.ax-f.sx)*u;f.y=f.sy+(f.ay-f.sy)*u;
     if(!half&&f.stage===0){f.stage=1;shed(f,d,q,12)}
     return
   }
   if(f.stage===1){f.stage=2;shed(f,d,q,12)}
   // The third stage is on its own now.
   f.a+=dt*(6.6*sin((t-.85)*5.2)+2.2*sin(atan2(p.y-f.y,p.x-f.x)-f.a));
   move(f,f.a,dt*330);
   if(t>=f.life){Object.assign(f,inside(f.x,f.y));shed(f,d,q,18)}
 }
 // Shapes that are not a circle or a beam.
 function touch(f,p){
   const x=p.x-f.x,y=p.y-f.y;
   if(f.kind==="card")return abs(x)<=f.r&&abs(y)<=f.r;
   if(abs(hypot(x,y)-f.radius)>f.r)return false;
   return cos(atan2(y,x)-f.gap)<cos(.5)
 }

 function plate(x,y,text,color,back,z=2){
   const im=word(text,color,14,false);
   plot(x,y,im.width*z+12,im.height*z+4,"#140a14");plot(x,y,im.width*z+6,im.height*z-2,back);stamp(im,x,y,z)
 }
 function target(f,color){
   const u=gauge(f);
   ctx.globalAlpha=.2;ctx.fillStyle=color;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,tau);ctx.fill();ctx.globalAlpha=1;
   pixelRing(f.x,f.y,f.r,"#140a14",6);pixelRing(f.x,f.y,f.r,color,3);
   pixelRing(f.x,f.y,max(3,round(f.r*(1-u))),"#ffe7a0",3)
 }
 function bricks(f,u,color,edge){
   for(let j=0;j<18;j++){
     const a=j*2.4,r=f.r*(.2+.8*u)*(.35+.65*((j*37)%10)/10),s=10-(j%3)*2;
     plot(f.x+cos(a)*r,f.y+sin(a)*r-36*sin(PI*u)*(j%4)/3,s+4,s+4,"#140a14");
     plot(f.x+cos(a)*r,f.y+sin(a)*r-36*sin(PI*u)*(j%4)/3,s,s,j%2?color:edge)
   }
 }
 let picture;
 // One huge character shared by the whole stand. Each card shows its own piece.
 function mosaic(mark){
   picture??={};
   if(picture[mark])return picture[mark];
   const c=document.createElement("canvas");c.width=7*11;c.height=5*11;
   const g=c.getContext("2d",{willReadFrequently:true});
   g.font="bold 52px 'MS Gothic',monospace";g.textAlign="center";g.textBaseline="middle";g.fillText(mark,c.width/2,c.height/2+3);
   const im=g.getImageData(0,0,c.width,c.height);
   for(let i=0;i<im.data.length;i+=4){const on=im.data[i+3]>110;im.data.set(on?[255,176,60,255]:[232,34,52,255],i)}
   g.putImageData(im,0,0);return picture[mark]=c
 }

 // Flying things go above the hero's auras. Floor markings stay below everyone.
 const aloft=new Set(["clap","toy","balloon","booster","scrap","boast","lie","soul"]);
 const layer=(f,front)=>f.kind==="card"||f.kind==="safe"?false:aloft.has(f.kind)!==front;
 function frame(x,y,r,w,color){
   for(const s of [-1,1]){plot(x,y+s*(r-w/2),r*2,w,color);plot(x+s*(r-w/2),y,w,r*2,color)}
 }

 function paint(f,d,q,missile,front){
   const {x,y,a,r,t,kind:k}=f,warn=t<0,u=warn?gauge(f):clamp(t/f.life,0,1);
   ctx.imageSmoothingEnabled=false;
   if(k==="balloon"){
     if(warn)return true;
     plot(x,y+48,24,6,"#0a061488");
     stamp(lit(balloon(),"#ff5a5a"),x,y-4+sin(t*5)*3,3);
   }else if(k==="trash"){
     if(warn){target(f,"#d9a35c");for(let j=0;j<7;j++)plot(x+(j-3)*9,y-34*(1-u)-20+(j*13)%17,9,7,["#e9e2cc","#b89a6a","#8fa3a8"][j%3])}
     else bricks(f,u,"#e9e2cc","#8c7350");
   }else if(k==="boast"){
     if(warn){
       if(!f.moved)target(f,"#ff6a58");
       else{pixelRing(f.ox,f.oy,40,"#8b93a0",3);target(f,"#ff3d6e")}
       if(t>-.62)missile(x+(f.moved?sin(t*24)*16:0),y+t*640,PI/2+(f.moved?sin(t*19)*.5:0),1.8,"#ff5a3c");
     }else blastArt.draw("fire",x,y,r*1.08,u);
     // The report was printed before launch.
     if(t>-.5)plate(f.ox,f.oy-r-12,"命中","#ffe27a","#a3172e",f.lie?1.5:1.5);
   }else if(k==="clap"){
     const R=warn?f.far:f.radius,beat=t/f.life*9;
     // Later rings wait as a faint line until their turn is near.
     if(t<-.75)return true;
     const edge=.5,steps=Math.ceil(R*tau/7);
     ctx.globalAlpha=warn?.3+.4*u:1;
     for(const [w,c] of [[r*2+2,"#1a0612"],[r*2-6,"#a30f36"],[8,"#ff4a6e"]]){
       ctx.fillStyle=c;
       for(let j=0;j<steps;j++){
         const b=j*tau/steps;
         if(cos(b-f.gap)>=cos(edge))continue;
         ctx.fillRect(round(x+R*cos(b)-w/2),round(y+R*sin(b)-w/2),w,w)
       }
     }
     // White gloves on top. Fewer hands as the ring tightens, never smaller ones.
     const span=tau-edge*2,n=max(3,round(R*span/82)),open=warn?9:12*abs(cos(beat*PI));
     for(let j=0;j<n;j++){
       const b=f.gap+edge+(j+.5)*span/n;
       ctx.save();ctx.translate(round(x+R*cos(b)),round(y+R*sin(b)));ctx.rotate(b-PI/2);
       for(const s of [-1,1]){ctx.save();ctx.scale(s,1);stamp(hand(),10+open,0,3.4);ctx.restore()}
       ctx.restore()
     }
     ctx.globalAlpha=warn?.5+.5*u:1;
     // The way out.
     for(const s of [-1,1]){
       const px=x+R*cos(f.gap+s*edge),py=y+R*sin(f.gap+s*edge);
       plot(px,py,24,24,"#04222c");plot(px,py,16,16,"#4df5e2");plot(px,py,6,6,"#ffffff")
     }
     if(R>70)for(let j=0;j<3;j++){
       const d=R-26+j*24+(floor(run.t*6)%3)*4,px=x+d*cos(f.gap),py=y+d*sin(f.gap);
       for(const s of [-1,1]){
         const ax=px-13*cos(f.gap)+s*13*-sin(f.gap),ay=py-13*sin(f.gap)+s*13*cos(f.gap);
         pixelLine(ax,ay,px,py,"#04222c",9);pixelLine(ax,ay,px,py,"#4df5e2",5)
       }
     }
     ctx.globalAlpha=1;
   }else if(k==="safe"){
     if(front||t<-.62)return true;
     for(const s of [-1,1])for(const v of [-1,1]){
       plot(x+s*(r-14),y+v*(r-7),18,5,"#4df5e2");plot(x+s*(r-7),y+v*(r-14),5,18,"#4df5e2")
     }
   }else if(k==="card"){
     if(warn&&t<-.62)return true;
     const rim=r-1;
     if(front){
       // Only the frame is lifted above auras, so the boss is never hidden.
       frame(x,y,rim+1,warn?6:9,"#140a14");frame(x,y,rim-1,warn?3:5,warn?"#ff9a3c":"#ffffff");
       return true
     }
     if(warn){
       const v=1+t/.62;
       plot(x,y,rim*2,rim*2,"#4a1420");
       plot(x,y,round(rim*2*v),round(rim*2*v),"#a81c2e");
     }else{
       ctx.drawImage(mosaic(f.mark),(f.i+3)*11,(f.j+2)*11,11,11,round(x-rim),round(y-rim),rim*2,rim*2);
       if(u<.35){ctx.globalAlpha=.75;plot(x,y,rim*2,rim*2,"#fff3d8");ctx.globalAlpha=1}
     }
   }else if(k==="rank"){
     // Red file, cyan lane. The lane shows where the missing pair will pass.
     if(t>2.1)return true;
     const lane=y+(f.hole+.5)*52,flow=(run.t*60)%30;
     ctx.globalAlpha=warn?.2+.25*u:.45;
     for(const s of [-1,1]){
       const a=s<0?y-5*52-24:lane+32,b=s<0?lane-32:y+5*52+24;
       if(b>a){plot(x,(a+b)/2,44,b-a,"#c4123f");plot(x+f.side*24,(a+b)/2,5,b-a,"#ff6a6a")}
     }
     ctx.globalAlpha=warn?.3+.4*u:.8;
     for(let j=0;j<11;j++){
       const px=x+f.side*(j*30+flow);
       for(const s of [-1,1])plot(px,lane+s*40,16,4,"#4df5e2");
       if(j%3===1)for(let i=0;i<4;i++)for(const s of [-1,1])plot(px+f.side*(i*-5),lane+s*i*5,6,5,"#4df5e2")
     }
     ctx.globalAlpha=1;
   }else if(k==="toy"){
     const n=floor(max(0,t)/.34)%2;
     ctx.globalAlpha=warn?.35+.5*u:1;
     plot(x,y+20,30,7,"#0a0612");
     ctx.save();ctx.translate(round(x),round(y));ctx.scale(f.side,1);stamp(toy(n),0,-4,3.2);ctx.restore();ctx.globalAlpha=1;
   }else if(k==="booster"){
     if(warn){
       pixelLine(f.sx,f.sy,f.ax,f.ay,"#ff8a5caa",4);pixelRing(f.ax,f.ay,26,"#ff6a58",4);
       missile(x,y-10,-PI/2,2.4,"#ff5a3c");
     }else{
       for(let j=1;j<9;j++)plot(x-cos(a)*j*9+sin(j*5+t*30)*4,y-sin(a)*j*9+cos(j*7)*4,16-j,16-j,j>4?"#a898ae99":"#ffb04e");
       missile(x,y,a,2.6-f.stage*.4,"#ff5a3c");
       if(f.stage===2&&floor(t*8)%2)stamp(word("？","#ffe27a",16),x,y-34,2);
     }
   }else if(k==="scrap"){
     ctx.save();ctx.translate(round(x),round(y));ctx.rotate(t*9+a);
     plot(0,0,30,24,"#ff5a3c");plot(0,0,26,20,"#140a14");plot(0,0,20,14,"#ffd9a0");plot(-4,-3,9,4,"#ffffff");plot(7,0,5,14,"#ff7a3c");ctx.restore()
   }else if(k==="button"){
     if(warn){
       target(f,"#ff4a5e");
       const press=u>.55?8:0;
       plot(x,y+26,150,58,"#140a14");plot(x,y+26,142,50,"#7b4a2b");plot(x,y+8,142,8,"#a86b3d");
       plot(x,y+2,76,26,"#140a14");plot(x,y+2,68,20,"#c9ced6");
       plot(x,y-14+press,58,30-press,"#140a14");plot(x,y-14+press,50,24-press,"#d8182f");plot(x-8,y-20+press,22,6,"#ff8a8a");
       if(u>.55)missile(x,y-(1-u)*1250,PI/2,4,"#ff5a3c");
     }else{blastArt.draw("fire",x,y,r*1.05,u);bricks(f,u,"#7b4a2b","#d8182f")}
   }else if(k==="backfire"){
     // What goes up comes down on the launch pad.
     if(warn){if(t>-.5)missile(x+30*sin(t*9),y-70+t*900,PI/2,2.2,"#df75ff")}
     else{blastArt.draw("brass",x,y,96,u);plate(x,y-96,"発射は成功","#ffe27a","#a3172e",1.5)}
   }else if(k==="ice"){
     if(warn){
       for(let j=0;j<9;j++){const b=j*2.4,g=r*sqrtish(j/9);plot(x+cos(b)*g,y+sin(b)*g*.6,13,9,j%3?"#dff4ff":"#ffffff")}
       if(t>-.35)pixelRing(x,y,r,"#5fc4ff",3);
     }else for(let j=0;j<5;j++){
       const h=(40-abs(j-2)*9)*sin(PI*min(1,.15+u)),px=x+(j-2)*13;
       for(const [w,c] of [[16,"#12304f"],[10,"#7cd0ff"],[4,"#ffffff"]])for(let i=0;i<h;i+=5)plot(px,y+12-i,max(2,w*(1-i/h)),6,c)
     }
   }else if(k==="lie"){
     if(warn){if(t>-.3&&floor(t*20)%2)pixelLine(x,y,x+cos(a)*90,y+sin(a)*90,"#ff8a5c",2);return true}
     const z=1.3+min(1.2,t*1.15);
     const text=word(f.char,t<.3?"#fff3c8":"#ffb070",12);
     stamp(text,x-z,y,z);stamp(text,x+z,y,z);
   }else if(k==="stroke"){
     if(t<-f.track)return true;
     const paintTone=["#c23b4e","#3f6fb5","#d19a2e"][f.hue],go=clamp((t+f.track)/.5,0,1),n=floor(f.len/16);
     ctx.save();ctx.translate(round(x),round(y));ctx.rotate(a);
     for(let j=0;j<n*go;j++){
       const w=r*2-6+((j*7)%5)*2;
       plot(j*16+8,0,18,w+8,"#140a14aa");
     }
     for(let j=0;j<n*go;j++){
       const w=r*2-6+((j*7)%5)*2;
       plot(j*16+8,0,18,w,paintTone);plot(j*16+8,-w/2+6,18,4,"#ffffff55");plot(j*16+8,w/4,18,3,"#00000033");
       if(!warn)plot(j*16+8,((j*11)%13)-6,18,(1-u)*r*1.4,"#fff6d0");
     }
     if(go<1){plot(f.len*go+10,0,20,30,"#140a14");plot(f.len*go+10,0,14,24,"#e8d6b0");plot(f.len*go+44,0,56,12,"#140a14");plot(f.len*go+44,0,52,7,"#b4793f")}
     ctx.restore()
   }else if(k==="reject"){
     if(t<-f.track)return true;
     if(warn){target(f,"#ff4a5e");const h=230*(1-clamp((t+.3)/.3,0,1));if(t>-.3){plot(x,y-h-46,38,60,"#140a14");plot(x,y-h-46,30,54,"#8a5a34");plot(x,y-h-10,112,26,"#140a14");plot(x,y-h-10,104,18,"#c9a36a")}}
     else{
       ctx.save();ctx.translate(round(x),round(y));ctx.rotate(f.turn);ctx.globalAlpha=1-u*u;
       const z=u<.15?3.6:3.1;
       for(const s of [-1,1])plot(0,s*36,176,6,"#e0142c");
       for(const s of [-1,1])plot(s*86,0,6,76,"#e0142c");
       stamp(word("不合格","#ff2440",16),0,0,z);ctx.restore();
       pixelRing(x,y,round(r*(.6+.4*u)),"#ffd9a0",5);
     }
   }else if(k==="soul"){
     // A signed slip of agreement on its way to the only reader.
     const tilt=sin(run.t*7+f.x*.02)*.2;
     ctx.save();ctx.translate(round(x),round(y));ctx.rotate(tilt);ctx.globalAlpha=warn?.5:1;
     plot(0,0,42,34,"#140a14");plot(0,0,36,28,"#fff3cf");plot(0,-12,36,4,"#c9a36a");
     stamp(word("はい","#a3172e",12,false),0,2,1.4);ctx.restore();ctx.globalAlpha=1;
     if(warn)pixelRing(x,y,round(35-14*u),"#ffe27a",3);
     else for(let j=1;j<5;j++){const b=atan2(q.y-y,q.x-x);plot(x-cos(b)*(16+j*9),y-sin(b)*(16+j*9),7-j,7-j,"#ffe27a")}
   }else if(k==="reich"){
     if(warn){
       target(f,"#ff5a3c");
       const years=round(1000-988*min(1,u*1.12)),shake=u>.6?sin(t*70)*3*u:0;
       for(let j=0;j<10;j++){
         const b=j*tau/10-PI/2,px=x+cos(b)*(r-46)+shake,py=y+sin(b)*(r-46),h=92;
         plot(px,py-h/2+14,34,h+8,"#140a14");
         for(let i=0;i<6;i++)plot(px+(u>i*.14+.12?sin(j*9+i)*7*u:0),py-i*14+10,28,13,i%2?"#9a8f86":"#c4b7a8");
         plot(px,py-h+22,40,10,"#140a14");plot(px,py-h+22,36,6,"#e0d2bd");
       }
       for(let j=0;j<9;j++){let px=x,py=y;const b=j*.7;for(let i=1;i<=floor(u*8);i++){const nx=x+cos(b+sin(i*3+j)*.12)*i*36,ny=y+sin(b+sin(i*3+j)*.12)*i*36;pixelLine(px,py,nx,ny,"#2a0d14",7);px=nx;py=ny}}
       plate(x,y-96,"あと"+years+"年",years<100?"#ff7a5c":"#ffe27a","#2b1a22",2.4);
     }else{
       blastArt.draw("fire",x,y,r,u);bricks({x,y,r},u,"#c4b7a8","#8a7f78");
       bricks({x:x+20,y:y-20,r:r*.7},u,"#e0d2bd","#9a8f86");
       plate(x,y-96,"十二年で閉店","#ffe27a","#a3172e",2)
     }
   }else return false;
   return true
 }
 const sqrtish=v=>Math.sqrt(v);
 return {names,cast,tick,touch,layer,paint}
})();
