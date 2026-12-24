"use strict";
const stationArt=(()=>{
 const ink="#10121e",white="#fff4c5",gold="#ffc864",red="#fc6750",ice="#60e3e6";
 function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 function panel(c,x,y,w,h,base,edge){
   rect(c,x,y,w,h,ink);rect(c,x+2,y+2,w-4,h-4,base);
   rect(c,x+2,y+2,w-4,2,edge);rect(c,x+2,y+2,2,h-5,edge);rect(c,x+3,y+h-4,w-6,2,"#0004")
 }
 function line(c,x,y,X,Y,col,w=1){
   const n=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))/w));
   for(let j=0;j<=n;j++)rect(c,x+(X-x)*j/n-w/2,y+(Y-y)*j/n-w/2,w,w,col)
 }
 function disk(c,x,y,r,col){
   for(let j=-r;j<=r;j++){const a=Math.floor(Math.sqrt(r*r-j*j));rect(c,x-a,y+j,2*a+1,1,col)}
 }
 function text(c,x,y,str,col=white,size=11){
   c.textAlign="center";c.font="bold "+size+"px 'Yu Gothic',monospace";c.fillStyle=ink;c.fillText(str,x+1,y+1);c.fillStyle=col;c.fillText(str,x,y)
 }
 const sprites={
 man:["    kk     ","  kkrrkk   "," krRRrrrk  "," krYYrrrk  ","kbbbbbbbk  "," kssksskk  "," ksssssk   ","kkkrrrkkk  ","kBbbYbbBk  ","ksbbybbsk  "," kkkYkkk   "," kbkkkbk   "," kk   kk   "],
 beast:["  k     k  "," kRk   kRk "," krrkkkrrk ","krRrrrrrrrk","krkkrrrkkrk","krYYrkrYYrk"," krkkkkkrk ","kkbkssskbkk","kbrbkkkbrbk","kkrbbbbbrkk","  kkk kkk  "],
 crate:["kkkkkkkkkkk","kyYYYYYYYyk","kYbyyyybbYk","kYyybbyyyYk","kYyyYbyyyYk","kYYYYYYYYYk","kbyykYkyybk","kbyyyyyyybk","kybbbbbbbyk","kkkkkkkkkkk"],
 egg:["    kkk    ","   kRrrk   ","  kRsrrrk  "," kRssrrrrk "," kRrrbbrrk ","kRrrbrrbrrk","krrbrrrbbrk","krrrbbrrbrk"," kbrbrrbbk ","  kbbbbbk  ","   kkkkk   "],
 tank:["kkk     kkk","kBkkkkkkkBk","kbkBBBBBkbk","kBkbbbbb kB","kbkbRRRbkbb","kBkbrYrbkBk","kbkbrrrbkbk","kBkbbbbb kB","kbkkkkkkkbk","kBk     kBk","kkk     kkk"],
 tower:["     Y     ","  Y  k  Y  ","   y k y   ","    kBk    ","   kbrbk   ","   kBBbk   ","  kbbKbbk  "," kBBBBBBbk "," kbyYYYybk "," kbrkrkrbk ","kkkkkkkkkkk"],
 gem:["    kkk    ","   kRRrk   ","  kRsrrrk  "," kRsrbrbrk ","kRsrbbbrbrk","krrbbbbbbrk"," krbbrrbbk ","  krbrbbk  ","   krbbk   ","    krk    ","     k     "],
 train:[" kkkkkkkkk ","kyYYYYYYYyk","kbbbbbbbbbk","kbRRRbRRRbk","kbrbrbrbrbk","kbbbbbbbbbk","kyyyyyyyyyk","kYbkkkkkbYk","kbbrrrrrbbk","kykkkkkkkyk"," kk     kk "]
 };
 const cache=new Map();
 function icon(c,key,x,y,color=red,z=2){
   const id=key+color;let b=cache.get(id);
   if(!b){b=document.createElement("canvas");b.width=12;b.height=14;
     const a=b.getContext("2d"),colors={k:ink,r:color,R:white,s:"#efbd88",b:"#394356",B:"#8395a1",y:"#ac643c",Y:gold,K:"#291a2c"};
     sprites[key].forEach((row,j)=>[...row].forEach((ch,i)=>{if(colors[ch])rect(a,i,j,1,1,colors[ch])}));cache.set(id,b)
   }
   rect(c,x-5*z,y+4*z,10*z,2*z,"#080c1599");c.drawImage(b,Math.round(x-5.5*z),Math.round(y-6*z),12*z,14*z)
 }
 // The metal console has separate faceplates so highlights and signals cost no new textures.
 function board(c,i,t){
   const hue=[gold,gold,"#e8b779",ice,red,red,ice,gold,"#9af773",ice,gold,"#dd95fa",ice,ice,"#e396fa",red][i];
   for(const side of [0,1]){
     const x=side?432:18;
     panel(c,x,16,30,233,"#32383e","#717679");
     for(const y of [22,237]){
       disk(c,x+7,y,3,ink);rect(c,x+6,y-1,2,2,white);
       disk(c,x+22,y,3,ink);rect(c,x+21,y-1,2,2,white)
     }
     for(let j=0;j<7;j++){
       rect(c,x+6,34+j*5,18,3,ink);
       rect(c,x+6,36+j*5,18,1,"#6d6c69")
     }
     for(const y of [85,121,157]){
       disk(c,x+15,y,12,ink);disk(c,x+15,y,10,"#9b7957");disk(c,x+15,y,8,"#252633");
       for(let a=0;a<9;a++)rect(c,x+15+7*Math.cos(a*.52+1),y+7*Math.sin(a*.52+1),1,1,white);
       const b=2.2+Math.sin(t*1.3+y)*.8+side;
       line(c,x+15,y,x+15+7*Math.sin(b),y+7*Math.cos(b),hue,2);
       disk(c,x+15,y,2,gold)
     }
     panel(c,x+4,178,22,52,ink,"#92836e");
     for(let n=0;n<10;n++)rect(c,x+9,222-4*n,12,2,n<6+3*Math.sin(t*2+side)?hue:"#413743")
   }
 }
 function emblem(c,i,x,y,h){
   const r=(a,b,w,v,k)=>rect(c,x+a,y+b,w,v,k);
   const l=(a,b,u,v,k,w)=>line(c,x+a,y+b,x+u,y+v,k,w);
   const d=(a,b,w,k)=>disk(c,x+a,y+b,w,k);
   if([0,4,9].includes(i)){
     panel(c,x-13,y-9,26,20,"#453b39","#a98d69");
     r(-9,-5,18,7,ink);
     for(let n=-7;n<9;n+=3)r(n,-3,2,3,h);
     for(let n=-8;n<=7;n+=4)d(n,6,2,"#bd8461");
     l(-9,-10,-11,-19,white);l(7,-10,13,-21,white);r(-12,-20,3,2,h)
   }else if(i===5||i===7){
     for(let n=0;n<8;n++)l(0,0,14*Math.cos(n*.7854),14*Math.sin(n*.7854),ink,6);
     for(let n=0;n<8;n++)l(0,0,13*Math.cos(n*.7854),13*Math.sin(n*.7854),"#946149",4);
     d(0,0,10,"#be8566");d(0,0,8,ink);d(0,0,6,h);d(0,0,4,"#8d3f2b");r(-2,-3,4,2,white)
   }else if(i===6||i===14||i===3){
     panel(c,x-10,y-17,20,35,"#284052","#9cb5b1");
     r(-6,-14,12,27,ink);r(-5,-10,10,21,h+"aa");r(-5,-9,10,2,h);
     r(-4,-13,2,24,white+"aa");d(2,3,3,h);d(1,-4,1,white);r(-9,14,18,2,h)
   }else if(i===2||i===12){
     d(0,-6,10,ink);d(0,-6,8,"#858486");r(-9,-7,18,17,"#676676");
     r(-2,-10,4,13,ink);r(-6,-6,12,3,ink);r(-1,-9,1,11,h);r(-5,-5,9,1,h);
     r(-13,9,26,6,ink);r(-11,9,22,2,"#9a8b7e");d(10,6,2,gold)
   }else if(i===1){
     panel(c,x-8,y-18,16,27,"#373746","#998571");r(-2,8,4,12,ink);
     d(0,-10,5,ink);d(0,-10,3,red);d(0,1,5,ink);d(0,1,3,ice);r(-5,15,11,4,"#777365")
   }else if(i===8||i===11){
     for(let j=-2;j<3;j++){l(0,10,j*8,-6+Math.abs(j)*4,ink,4);l(0,10,j*8,-6+Math.abs(j)*4,h,1)}
     icon(c,"egg",x,y-3,h,2)
   }else{
     d(0,0,14,ink);d(0,0,12,h);d(0,0,10,"#472331");
     for(let j=0;j<5;j++)l(9*Math.sin(j*1.257),-9*Math.cos(j*1.257),9*Math.sin((j+2)*1.257),-9*Math.cos((j+2)*1.257),h,2);
     d(0,0,3,white)
   }
 }
 function engine(c,x,y){
   const r=(a,b,w,h,k)=>rect(c,x+a,y+b,w,h,k);
   panel(c,x-25,y-13,50,26,"#5c3441","#d87245");
   r(-22,-9,44,18,"#362738");r(-23,-3,46,2,gold);
   for(let n=-20;n<19;n+=7){r(n,-8,6,4,"#455968");r(n,-8,5,1,ice);r(n,1,6,5,"#986347");r(n,2,4,2,white)}
   for(let n=-19;n<=17;n+=8){disk(c,x+n,y+11,4,ink);disk(c,x+n,y+11,2,"#837878")}
   r(-18,10,35,2,"#b29677");r(19,-10,4,7,red);r(22,-7,2,2,white)
 }


 function actor(c,x,y,kind,t,angle,accent=ice){
   const box=(a,b,w,h,color)=>rect(c,x+a,y+b,w,h,color);
   const rod=(a,b,u,v,color,w)=>line(c,x+a,y+b,x+u,y+v,color,w);
   const orb=(a,b,r,color)=>disk(c,x+a,y+b,r,color);
   const flap=Math.round(Math.sin(t*8)*4);
   box(-13,10,26,5,"#080d16a0");
   if(kind==="dragon"||kind==="leviathan"){
     for(const s of [-1,1]){
       for(let j=0;j<16;j++){
         const y0=Math.round(-7+flap-j*.65),l=3+Math.round((16-j)*.82);
         box((7+j)*s,y0,1,l,ink);box((7+j)*s,y0+1,1,l-2,j%6?accent:"#411b29");
         box((7+j)*s,y0+4,1,l/2,"#42132c88")
       }
       rod(5*s,-7,22*s,-17+flap,white,2);rod(4*s,-5,10*s,-16,gold,3)
     }
     orb(0,0,12,ink);orb(0,0,10,accent);box(-9,-3,18,6,ink);
     for(const s of [-1,1]){rod(2*s,1,8*s,-2,white,2);box(s*5,5,2,5,gold)}
     orb(0,7,5,ink);orb(0,7,3,red);orb(0,7,1,gold)
   }else if(kind==="ghost"){
     for(let j=0;j<5;j++)box(-10+j*4,2,4,10+Math.sin(t*7+j)*5,"#9983ec99");
     orb(0,-3,11,ink);orb(0,-3,9,accent);box(-6,2,12,5,white);box(-1,0,3,3,ink);
     for(const s of [-1,1])orb(4*s,-4,3,ink);
     for(let j=-3;j<4;j+=3)box(j,4,1,3,ink)
   }else if(kind==="armor"){
     for(const s of [-1,1]){
       panel(c,x+(s>0?6:-14),y-14,9,29,"#515449","#a59668");
       for(let j=-11;j<13;j+=4)box(s*10-2,j,5,2,ink)
     }
     panel(c,x-9,y-12,18,25,"#54583d",gold);
     orb(0,0,9,ink);orb(0,0,7,"#828054");box(-4,-5,8,2,white);
     rod(0,0,Math.cos(angle)*22,Math.sin(angle)*22,ink,6);
     rod(0,0,Math.cos(angle)*22,Math.sin(angle)*22,accent,3);
     orb(0,0,3,red)
   }else{
     for(const s of [-1,1]){
       box(s*5-3,6,6,7,ink);box(s*5-2,6,4,5,"#683f36");
       orb(9*s,1,6,ink);orb(9*s,0,5,accent);box(9*s-3,-3,6,2,white)
     }
     panel(c,x-9,y-9,18,19,"#58232a",gold);
     orb(0,-8,10,ink);orb(0,-9,8,accent);box(-10,-10,20,3,ink);box(-7,-7,14,6,"#381e28");
     box(-5,-6,10,2,white);box(-2,-13,4,5,gold);box(-6,3,12,2,gold);box(-2,0,4,7,ink)
   }
 }


 function floor(i,rand){
   const b=document.createElement("canvas");b.width=480;b.height=264;
   const c=b.getContext("2d");c.imageSmoothingEnabled=false;
   const [base,light]=[
    ["#402c32",red],["#283542",gold],["#433d38","#f8c688"],["#254764",ice],
    ["#333e36","#ffa357"],["#4a292a",red],["#14404d",ice],["#303646","#ff9464"],
    ["#233b35","#b1e37d"],["#123839","#6ef0ba"],["#432532",gold],["#362441","#db93fa"],
    ["#253449","#97c5ff"],["#25385e","#91e5fd"],["#31223f","#ed89ff"],["#421a2b",red]][i];
   const R=(...v)=>rect(c,...v);
   R(0,0,480,264,ink);
   for(let y=0;y<264;y+=16)for(let x=-12*(y%32?1:0);x<480;x+=24){
     R(x,y,23,15,base);R(x,y,23,1,"#ffffff17");R(x+1,y+2,1,1,"#ffffff38");R(x,y+1,23,14,rand()<.5?"#0001":"#fff0");
     for(let k=0;k<4;k++)R(x+rand()*20,y+rand()*14,1+rand()*4,1,"#0002")
   }
   if([1,7].includes(i)){
     for(const y of [62,132,202]){
       R(0,y-19,480,38,ink);for(let x=0;x<480;x+=12){R(x,y-18,7,36,"#59413c");R(x,y-18,2,36,"#89644b")}
       for(const d of [-12,12]){R(0,y+d,480,5,"#474857");R(0,y+d,480,1,"#afb5ae")}
     }
   }else if([3,6,8,11,14].includes(i)){
     for(let n=0;n<100;n++){const x=rand()*480,y=rand()*264;
       if(i===8||i===11){disk(c,x,y,6,ink);disk(c,x,y,4,light+"44");R(x-2,y-2,3,1,light)}
       else{line(c,x,y,x+7,y-3,light+"55");R(x+7,y-3,8,1,light+"33")}
     }
   }else if([0,4,5,9].includes(i)){
     for(let x=34;x<480;x+=134){R(x,0,15,264,ink);R(x+2,0,10,264,"#42505d");R(x+4,0,3,264,light+"aa");
       for(let y=6;y<264;y+=31)panel(c,x-2,y,18,8,"#3e454a","#6a7174")}
   }else{
     for(let j=0;j<16;j++){const x=240+110*Math.cos(j*Math.PI/8),y=132+110*Math.sin(j*Math.PI/8);
       line(c,x,y,480-x,264-y,light+"66",2);disk(c,x,y,7,ink);disk(c,x,y,4,light)}
   }
   // Enamel sign, alternating rivet plates and cable conduits at the room edges.
   for(const y of [12,248]){
     R(0,y,480,4,ink);
     for(let j=0;j<48;j++){R(j*10,y,6,1,light);R(j*10+3,y+2,6,1,light+"88")}
   }
   for(const x of [13,462])for(const y of [58,167]){
     R(x,y,6,40,ink);R(x+1,y,2,39,"#a5805d");R(x+4,y,1,35,"#e6c586");
     for(let j=0;j<3;j++)R(x-1,y+2+j*16,8,3,"#836454")
   }
   for(let j=0;j<7;j++){
     const x=60+j*60;
     for(const y of [17,244]){
       for(let r=17;r>1;r-=3)disk(c,x,y,r,light+"0d");
       R(x-7,y-2,14,4,ink);R(x-5,y-1,10,2,light);R(x-3,y,6,1,white)
     }
   }
   if(i===8||i===11)for(let j=0;j<9;j++){
     const x=j*61,y=j%2?24:239,s=j%2?1:-1;
     for(let n=0;n<12;n++){
       const a=x+Math.sin(n*.6+j)*6;
       R(a,y+s*n*3,6,4,ink);R(a+1,y+s*n*3,2,3,light+"66")
     }
   }
   for(const x of [29,451])for(const y of [35,226])emblem(c,i,x,y,light);
   R(0,0,480,264,"#080c174f");
   for(let x=0;x<480;x+=32)for(const y of [0,253]){panel(c,x,y,32,11,"#38404b","#707880");R(x+5,y+5,20,2,ink);R(x+6,y+5,9,1,light)}
   for(const x of [0,471])for(let y=0;y<264;y+=24){R(x,y,9,23,ink);R(x+2,y,5,22,"#765144");R(x+2,y+2,5,6,light)}
   return b
 }
 function hero(g,x=240,y=210){
   const p={x,y,a:-1.57,dash:0};
   function move(dt,speed=112,lock=false){
     const held=(a,b)=>g.held.has(a)||g.held.has(b);
     let dx=held("KeyD","ArrowRight")-held("KeyA","ArrowLeft"),dy=held("KeyS","ArrowDown")-held("KeyW","ArrowUp");
     if(g.finger){dx=g.finger.x-p.x;dy=g.finger.y-p.y;if(Math.hypot(dx,dy)<5)dx=dy=0}
     if(g.stick){dx=g.stick.x;dy=g.stick.y}
     const n=Math.hypot(dx,dy);
     if(n)p.a=Math.atan2(dy,dx);
     if(!lock&&g.tap&&g.cd<=0){p.dash=.16;g.ifr=Math.max(g.ifr,.24);g.cd=1.25;sample("rush")}
     p.dash-=dt;
     p.moving=n>0||p.dash>0;
     if(p.moving){const step=dt*(p.dash>0?385:speed);p.x=clamp(p.x+Math.cos(p.a)*step,19,461);p.y=clamp(p.y+Math.sin(p.a)*step,22,241)}
   }
   function hit(){if(g.ifr<=0){g.hp--;g.ifr=1.2;g.miss();g.burst(p.x,p.y,red)}}
   function paint(key="man"){
     if(g.t<2.6)text(g.ctx,p.x,p.y-19+Math.sin(g.t*8)*2,"▼あなた",ice,12);
     if(p.dash>0)line(g.ctx,p.x,p.y,p.x-23*Math.cos(p.a),p.y-23*Math.sin(p.a),ice,4);
     icon(g.ctx,key,p.x,p.y+(p.moving?Math.sin(g.t*18)*1.6:0),g.ifr>0?ice:red);
     rect(g.ctx,p.x-10,p.y+15,20,2,ink);rect(g.ctx,p.x-10,p.y+15,20*(1-Math.max(0,g.cd)/1.25),2,ice)
   }
   return {p,move,hit,paint}
 }
 return {actor,emblem,board,engine,ink,white,gold,ice,red,rect,panel,line,disk,text,icon,floor,hero}
})();
