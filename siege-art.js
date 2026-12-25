"use strict";
// 工区対抗戦: all pictures. A plot is 32 dots wide and a building 24, so pipes show between them.
// Painted with the shared pixel easel. No image files.
const siegeArt=(()=>{
  const Z=32,B=24,O=4,cache=new Map(),{ramps,ink,easel}=pixelKit,S=siege,{N}=S;
  const teams=["red","blue"],glow=["#ff8a5c","#8fe4f2"];
  const make=(key,w,h,fn)=>{let c=cache.get(key);if(!c){c=document.createElement("canvas");c.width=w;c.height=h;fn(c.getContext("2d"),c);cache.set(key,c)}return c};
  function sheet(key,w,h,paint){return make(key,w,h,g=>{const e=easel(w,h);paint(e);e.print(g)})}

  // ---- Ground ------------------------------------------------------------
  const lands=[["#3a4440","#424d48","#333c39","#4d5953"],["#38495a","#415465","#304050","#4c6173"],["#4a3e40","#54474a","#403538","#61535a"]];
  function ground(s){
    return make("ground"+s.seed+"-"+s.style+"-"+!!s.flip,N*Z,N*Z,g=>{
      const roll=S.dice(s.seed*3+11),pal=lands[s.style]||lands[0],W=N*Z,r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
      r(0,0,W,W,pal[0]);
      // Broad soft banks, then tufts and cinders.
      for(let n=0;n<70;n++){
        const x=roll(W),y=roll(W),w=30+roll(80),h=12+roll(30);g.globalAlpha=.35;
        for(let j=-h;j<=h;j+=2){const a=Math.round(w*Math.sqrt(1-j*j/(h*h+1))/2)*2;r(x-a,y+j,a*2,2,pal[1+n%2])}
      }
      g.globalAlpha=1;
      for(let n=0;n<700;n++){const x=roll(W),y=roll(W),k=roll(4);if(k){r(x,y,1,3,pal[2]);r(x+2,y+1,1,2,pal[2]);r(x+1,y+2,1,1,pal[3])}else{r(x,y,3,2,pal[2]);r(x,y,2,1,pal[3])}}
      for(let i=0;i<s.map.length;i++){
        const k=s.map[i],X=S.X(i)*Z,Y=S.Y(i)*Z,same=(dx,dy)=>S.inside(S.X(i)+dx,S.Y(i)+dy)&&s.map[S.at(S.X(i)+dx,S.Y(i)+dy)]===k;
        if(k===S.WATER){
          r(X,Y,Z,Z,"#1f3a78");
          for(let n=0;n<6;n++)r(X+roll(24),Y+2+roll(28),4+roll(6),1,roll(3)?"#2b66b4":"#45a0e6");
          if(!same(0,-1)){r(X,Y,Z,5,"#c6d8dc");r(X,Y+5,Z,2,"#5f7490")}if(!same(0,1))r(X,Y+28,Z,4,"#8fa6ba");
          if(!same(-1,0))r(X,Y,4,Z,"#8fa6ba");if(!same(1,0))r(X+28,Y,4,Z,"#8fa6ba");
        }else if(k===S.ROCK)g.drawImage(tile(k,roll(3)),X+O,Y+O);
      }
      for(let i=0;i<s.map.length;i++)if(S.deposit(s.map[i])){const X=S.X(i)*Z-8,Y=S.Y(i)*Z-8;g.globalAlpha=.35;r(X+4,Y+38,42,8,"#07060d");g.globalAlpha=1;g.drawImage(lump(s.map[i],roll(3)),X,Y)}
    });
  }
  const tile=(k,v)=>sheet("tile"+k+v,B,B,e=>{e.ball("steel",9,14,7.5,7.5,{dim:.12});e.ball("steel",16,16-v,6.5,6,{dim:.2});for(const [x,y,w] of [[5,7,7],[4,9,4],[14,11-v,5]])e.row(x,y,w,"bone",5)});
  // Deposits are great lumps, wider than a plot.
  const lump=(k,v)=>sheet("lump"+k+v,48,48,e=>{
    const shard=(m,x,y,h,w,lean=0)=>{e.slab(m,[x-w,y,x-w+1+lean,y-h*.7,x+lean,y-h,x+lean,y],{base:.78});e.slab(m,[x+lean,y,x+lean,y-h,x+w-1+lean,y-h*.66,x+w,y],{base:.46,shade:false})};
    if(k===S.ORE){for(const [x,y,h,w,l] of [[14,30,17,7,-3],[34,30,19,7,3],[24,33,30-v,9,0],[9,40,14,6,-2],[39,41,13,6,2],[19,43,18,7,-1],[31,44,20+v,7,1]])shard("gold",x,y,h,w,l);e.spark(24,8+v,"gold");e.spark(35,16,"gold",false)}
    else if(k===S.STONE){e.slab("bone",[3,38,5,22,14,9,27,4+v,39,11,45,25,43,39,30,44,12,44],{base:.5,bevel:3});e.slab("bone",[12,22,22,9,32,18,26,29,14,30],{base:.74,shade:false});e.slab("bone",[32,18,40,16,43,30,34,37,26,29],{base:.44,shade:false});e.slab("bone",[14,30,26,29,34,37,28,43,13,42],{base:.34,shade:false});e.line(22,9,27,5+v,"bone",5)}
    else if(k===S.COAL){for(const [x,y,r] of [[13,30,10],[34,31,11],[24,20,12],[23,36,11],[38,40,6],[9,40,6]])e.ball("iron",x,y,r,r*.86,{dim:.12});for(const [x,y] of [[20,14],[30,27],[11,26],[24,33],[37,28],[16,37]]){e.px(x,y,"steel",5);e.px(x+1,y,"steel",4)}}
    else{e.box("hide",2,6,44,38,{base:.42});e.box("aqua",5,9,38,32,{base:.32,bevel:.8});for(let j=0;j<5;j++)for(let i=0;i<7;i++){const x=8+i*5+(j+v)%2*2,y=13+j*6;e.line(x,y,x,y+3,"green",3);e.px(x-1,y+1,"green",2);e.px(x+1,y-1,"green",4)}}
  });
  // The rail from a digger to its lump, painted from the middle of one plot to the middle of the other.
  function track(g,ax,ay,bx,by){
    const flat=ay===by,x=Math.min(ax,bx),y=Math.min(ay,by),n=Math.max(Math.abs(bx-ax),Math.abs(by-ay)),r=(p,q,w,h,c)=>{g.fillStyle=c;flat?g.fillRect(x+p,y+q,w,h):g.fillRect(x+q,y+p,h,w)};
    r(0,-9,n,18,"#1d2138");for(let k=2;k<n;k+=6)r(k,-7,3,14,"#6a3430");for(const q of [-5,3]){r(0,q,n,2,"#8fa6ba");r(0,q+1,n,1,"#3a4560")}
  }
  // The clouds over everything nobody has reached yet.
  function fog(s,circles){
    const k=4,W=N*k,c=document.createElement("canvas"),g=c.getContext("2d");c.width=c.height=W;
    const img=g.createImageData(W,W),d=img.data,roll=S.dice(s.seed+5),L=10,grid=Array.from({length:L*L},()=>roll()),mix=(a,b,t)=>a+(b-a)*t*t*(3-2*t);
    const noise=(x,y)=>{const X=Math.floor(x),Y=Math.floor(y),q=(i,j)=>grid[(j%L)*L+i%L];return mix(mix(q(X,Y),q(X+1,Y),x-X),mix(q(X,Y+1),q(X+1,Y+1),x-X),y-Y)};
    for(let y=0;y<W;y++)for(let x=0;x<W;x++){
      let far=9;for(const [a,b,r] of circles){const v=Math.hypot(x/k-a-.5,y/k-b-.5)-r;if(v<far)far=v}
      const cloud=Math.floor((noise(x/14,y/14)*.65+noise(x/5+3,y/5+7)*.35)*7)/7,a=Math.max(0,Math.min(1,Math.floor((far+.8)*5)/9)),i=(y*W+x)*4;
      d[i]=38+cloud*66;d[i+1]=42+cloud*66;d[i+2]=54+cloud*66;d[i+3]=a*246;
    }
    g.putImageData(img,0,0);return c;
  }
  function river(){return make("river",Z*3,N*Z,g=>{
    const roll=S.dice(9),W=Z*3;let e=[4,6];
    for(let y=0;y<N*Z;y++){
      if(y%9===0)e=[Math.max(1,Math.min(9,e[0]+roll(3)-1)),Math.max(1,Math.min(9,e[1]+roll(3)-1))];
      g.fillStyle="#4a4a58";g.fillRect(0,y,W,1);g.fillStyle="#5f7490";g.fillRect(e[0],y,W-e[0]-e[1],1);g.fillStyle="#1f3a78";g.fillRect(e[0]+4,y,W-e[0]-e[1]-8,1);g.fillStyle="#2756a0";g.fillRect(e[0]+16,y,W-e[0]-e[1]-32,1);
    }
    for(let n=0;n<260;n++){g.fillStyle=n%3?"#2b66b4":"#45a0e6";g.fillRect(16+roll(60),roll(N*Z),1,4+roll(9))}
  })}

  // ---- Buildings ---------------------------------------------------------
  const base=(e,m,y=13,h=9)=>{e.box("iron",2,y,20,h,{base:.62});e.row(5,y+h-3,14,m,3);e.row(5,y+h-3,14,m,4);e.px(4,y+2,"gold",4);e.px(19,y+2,"gold",4)};
  const hall=(e,m,wall="hide")=>{
    e.box(wall,2,11,20,11,{base:.5});for(let n=0;n<3;n++)e.slab(m,[2+n*6,11,8+n*6,5,8+n*6,11],{base:.6});
    e.box("brass",18,1,4,10,{base:.55});e.row(18,3,4,m,4);
  };
  const paint={
    mine(e,m,f){base(e,m,16,6);e.rod("steel",5,17,11,2,2);e.rod("steel",19,17,13,2,2);e.row(7,12,10,"steel",3);e.row(9,7,6,"steel",4);e.box(m,8,0,8,4,{base:.65});e.rod("gold",12,4,12,13+f*3,2);e.slab("steel",[9.5,12+f*3,14.5,12+f*3,12,18+f*2],{base:.75})},
    relay(e,m){e.box("iron",5,19,14,4,{base:.55});e.rod("steel",7,20,11,5,2);e.rod("steel",17,20,13,5,2);e.line(8,16,15,12,"steel",3);e.line(16,16,9,12,"steel",2);e.line(9,12,14,8,"steel",3);e.box("hide",2,5,20,3,{base:.6});e.ball("gold",4,9,1.8);e.ball("gold",20,9,1.8);e.star(m,12,3.6,4.4,{base:.75})},
    quarry(e,m,f){e.box("bone",2,14,9,8,{base:.5});e.box("bone",8,12,8,10,{base:.62});e.ring("steel",15,10,7.4,2);for(let i=0;i<8;i++){const a=(i+f*.5)*Math.PI/4;e.px(15+Math.cos(a)*7.6-.5,10+Math.sin(a)*7.6-.5,"steel",5)}e.ball("brass",15,10,2.6);e.box(m,2,8,6,5,{base:.6})},
    shells(e,m,f){hall(e,m);if(f)e.px(19,0,"fire",4);e.box("iron",4,14,5,8,{base:.2});e.row(5,17,3,"fire",f?5:3);e.row(5,19,3,"fire",f?4:2);e.slab("gold",[12,21,12,14,14.5,10.5,17,14,17,21],{base:.62});e.row(12,18,5,m,4)},
    rounds(e,m,f){hall(e,m,"steel");if(f)e.px(19,0,"fire",4);for(let i=0;i<3;i++){const x=5+i*5;e.slab("gold",[x,21,x,15,x+1.5,12.5,x+3,15,x+3,21],{base:.66});e.row(x,19,3,"brass",3)}},
    lab(e,m,f){e.box("iron",3,14,18,8,{base:.6});e.ball("steel",12,12,8.4,8.4);e.slab("green",[9.5,3,14.5,3,14.5,7,18,14,6,14,9.5,7],{base:.55+f*.14});e.row(9,2,6,"bone",5);e.px(10,11,"green",5);e.px(14,9-f,"green",5);e.star(m,12,18.4,3.6,{base:.75});e.px(4,16,"gold",5);e.px(19,16,"gold",5)},
    paddy(e,m,f){e.box("hide",1,9,22,13,{base:.42});e.box("aqua",3,11,18,9,{base:.34,bevel:.6});for(let j=0;j<2;j++)for(let i=0;i<5;i++){const x=4+i*4,y=14+j*4+(f&&(i+j)%2?1:0);e.line(x,y,x,y+2,"green",3);e.row(x-1,y-1,2,"gold",4)}e.slab("gold",[4,8,12,1,20,8],{base:.58});e.box("paper",7,7,10,5,{base:.6});e.box(m,10,8,4,4,{base:.5})},
    camp(e,m,f){e.box("hide",3,12,18,10,{base:.46});e.slab(m,[0,13,12,3,24,13,21,14,12,7,3,14],{base:.6});e.box("iron",9,14,6,8,{base:.15+f*.1});if(f)e.box("fire",10,15,4,7,{base:.75});e.rod("steel",19,1,19,8,1.4);e.slab(m,[12,0,19,0,19,5,12,5,14,2.5],{base:.7});e.px(5,16,"gold",4);e.px(18,16,"gold",4)},
    coal(e,m,f){base(e,m,16,6);e.slab("hide",[3,16,5,5,19,5,21,16],{base:.42});e.box("iron",7,8,10,8,{base:.06});e.ball("iron",10,14+f,3,2.6,{dim:.1});e.ball("iron",15,15-f,3,2.6,{dim:.1});e.px(9,13+f,"steel",5);e.px(15,13-f,"steel",5);e.box("hide",4,3,16,3,{base:.7});e.star(m,12,4,4,{base:.75})},
    power(e,m,f){base(e,m,15,7);e.box("brass",3,2,5,14,{base:.55});e.box("brass",16,2,5,14,{base:.55});e.row(3,4,5,m,4);e.row(16,4,5,m,4);e.ball("steel",12,12,6.4);e.bolt("gold",8,6,.72);if(f){e.px(5,1,"fire",4);e.px(18,1,"fire",4)}},
    cannonBase(e,m){base(e,m,12,10);e.ball(m,12,12,7,6.6)},
    gunBase(e,m){base(e,m,13,9);e.box(m,6,7,12,10,{base:.55})},
    laserBase(e,m){base(e,m,13,9);e.ring("gold",12,11,8,5.4);e.ball("fire",12,11,4.6)},
    tesla(e,m,f){base(e,m,16,6);e.rod("brass",12,18,12,6,7,5);for(let j=0;j<4;j++)e.row(8,8+j*3,8,"gold",4-j%2);e.ball("blue",12,5,4.6);if(f){e.line(8,3,4,1,"blue",5);e.line(16,5,21,3,"blue",5);e.line(14,1,17,0,"blue",5)}},
    wall(e,m){e.ball("iron",12,16,9,6);e.box("steel",3,9,18,8,{base:.45});e.ball("steel",12,17,9,4.6,{shade:false});e.ring(m,12,9,9,5.4);for(let a=0;a<8;a++)e.px(12+Math.cos(a*.785)*7-.5,9+Math.sin(a*.785)*7-.5,m,5);e.ball(m,12,9,5,5,{dim:.3,shade:false})},
    spikes(e,m){for(const x of [4,12,20]){e.rod("hide",x,9,x,22,2.4);}for(const y of [12,18])e.line(1,y,22,y,"steel",4);for(let i=0;i<6;i++){const x=2+i*4;e.line(x,10,x+2,14,"steel",5);e.line(x+2,16,x,20,"steel",5)}e.px(12,8,m,4)},
    lamp(e,m,f){e.box("iron",5,18,14,4,{base:.55});e.rod("steel",8,20,12,9,2);e.rod("steel",16,20,12,9,2);e.slab(m,[4,3,12,1,14,11,7,13],{base:.55});e.ball("gold",15.5,6.5,5,5.4);e.ball("bone",16.4,6,2.6+f*.4)},
    shield(e,m,f){base(e,m,16,6);e.rod("steel",5,18,7,7,2.4);e.rod("steel",19,18,17,7,2.4);e.ring("gold",12,9,8.4,6.8);e.ball("aqua",12,9,5.6+f*.4);e.px(10,6,"aqua",5)}
  };
  function core(team){return sheet("core"+team,72,72,e=>{
    const m=teams[team];
    e.box("iron",3,28,66,41,{base:.55});for(let y=0;y<4;y++)for(let x=0;x<8;x++)e.row(6+x*8+(y%2)*3,34+y*8,6,"iron",1);
    for(const x of [7,53]){e.box("brass",x,3,12,28,{base:.55});e.row(x,9,12,m,4);e.row(x,10,12,m,3);e.row(x+2,4,8,"iron",0)}
    e.box("steel",18,15,36,50,{base:.4});e.box(m,14,10,44,9,{base:.55});
    e.ring("gold",36,38,16,12.6);e.ball("iron",36,38,12.4,12.4,{dim:.1});e.star(m,36,38.6,12,{base:.7});e.star("gold",36,38.6,4.6,{base:.8});
    e.box("hide",28,56,16,13,{base:.3});e.box("fire",30,58,12,11,{base:.72});for(let i=0;i<4;i++)e.line(31+i*3,58,31+i*3,68,"iron",0);
    for(const [x,y] of [[7,44],[7,56],[55,44],[55,56]]){e.box("gold",x,y,10,7,{base:.75});e.line(x+5,y,x+5,y+6,"iron",0)}
  })}
  const body={cannon:"cannonBase",gun:"gunBase",laser:"laserBase"};
  const pic=(k,team,f=0)=>k==="core"?core(team):sheet([k,team,f].join(),B,B,e=>paint[body[k]||k](e,teams[team],f));
  function flash(c,key,col="#fff9e4"){
    return make("flash"+key+col,c.width,c.height,g=>{g.drawImage(c,0,0);g.globalCompositeOperation="source-atop";g.globalAlpha=.65;g.fillStyle=col;g.fillRect(0,0,c.width,c.height)});
  }
  function barrel(g,cx,cy,a,kind,team){
    // Drawn as steps on the grid so a turned barrel keeps hard dots.
    const dx=Math.cos(a),dy=Math.sin(a),st=ramps.steel,go=ramps.gold,te=ramps[teams[team]];
    const dot=(d,o,s,c)=>{g.fillStyle=c;g.fillRect(Math.round(cx+dx*d-dy*o-s/2),Math.round(cy+dy*d+dx*o-s/2),s,s)};
    const wide=(from,to,o,s,c)=>{for(let d=from;d<to;d++)dot(d,o,s,c)};
    if(kind==="gun"){for(const o of [-3,3])wide(0,13,o,4,ink);for(const o of [-3,3]){wide(0,12,o,2,st[2]);wide(0,12,o-.5,1,st[5])}dot(0,0,8,ink);dot(0,0,6,te[3]);dot(-1,-1,2,te[5])}
    else if(kind==="laser"){wide(-2,12,0,6,ink);wide(-2,11,0,4,go[3]);wide(-2,11,-1,1,go[5]);dot(12,0,5,ink);dot(12,0,3,"#fff")}
    else{wide(-4,12,0,9,ink);wide(-4,11,0,7,st[2]);wide(-4,11,-1.6,2,st[4]);for(const d of [5,6])dot(d,0,7,go[3]);dot(11,0,5,ink)}
  }
  // The level stands under the building.
  const font={0:"111101101101111",1:"010110010010111",2:"111001111100111",3:"111001111001111",4:"101101111001001",5:"111100111001111",6:"111100111101111",7:"111001001010010",8:"111101111101111",9:"111101111001111"};
  const number=(n,col="#ffe4ef")=>make("no"+n+col,String(n).length*4+1,7,g=>{[...String(n)].forEach((d,k)=>{g.fillStyle=ink;[...font[d]].forEach((v,i)=>{if(v==="1")g.fillRect(k*4+i%3,Math.floor(i/3),3,3)});g.fillStyle=col;[...font[d]].forEach((v,i)=>{if(v==="1")g.fillRect(k*4+1+i%3,1+Math.floor(i/3),1,1)})})});
  function rank(g,x,y,lv){const c=number(lv,lv>=S.maxLevel?"#ffd667":"#ffe4ef");g.drawImage(c,Math.round(x+12-c.width/2),y+22)}
  function building(g,s,b,team,time){
    const x=S.X(b.i)*Z+O,y=S.Y(b.i)*Z+O;
    if(b.raise){
      // Scaffolding fills from the ground up.
      const c=pic(b.k,team),h=Math.max(2,Math.round(B*(1-b.raise/b.span)));
      g.globalAlpha=.3;g.drawImage(c,x,y);g.globalAlpha=1;g.drawImage(c,0,B-h,B,h,x,y+B-h,B,h);
      g.fillStyle="#eda236";for(const v of [2,21])g.fillRect(x+v,y+2,1,20);for(const v of [6,13,20])g.fillRect(x+2,y+v,20,1);return;
    }
    const live=!!(b.work>0||b.busy>0||s.mirror),f=k=>+(k==="tesla"?b.cd>.85||Math.floor(time*3+b.i)%7===0:k==="lamp"?Math.floor(time*2)%2:live&&Math.floor(time*6+b.i)%2);
    g.fillStyle="#07060d66";g.fillRect(x+1,y+21,22,3);
    const c=pic(b.k,team,body[b.k]?0:f(b.k));
    g.drawImage(b.flash>0?flash(c,b.k+team+f(b.k)):c,x,y);
    if(body[b.k])barrel(g,x+12,y+11,b.aim||-1.57,b.k,team);
    if(b.sick>0){g.fillStyle="#b4e070";for(let n=0;n<3;n++){const t=(time*1.4+n/3)%1;g.globalAlpha=1-t;g.fillRect(Math.round(x+5+n*6),Math.round(y+14-t*14),3,3)}g.globalAlpha=1}
    if(b.guard>0){g.fillStyle="#8cf3d066";g.fillRect(x,y,B,B)}
    if(!S.flat(b.k)&&b.k!=="relay")rank(g,x,y,b.lv);
  }

  // ---- The small fry of the main game ------------------------------------
  // Their sealed faces are used only when the gate has already opened them in memory.
  const sealed={yopi:"yopinaga",izumi:"izumi",fuse:"fuse",claw:"leftFuse",poison:"poison",water:"water",rice:"onigiri",chief:"captain"};
  const inks={yopi:"violet",izumi:"aqua",fuse:"brass",claw:"blue",poison:"green",water:"blue",rice:"bone",chief:"violet"};
  const stand=k=>sheet("stand"+k,20,20,e=>{const m=inks[k];if(k==="rice"||k==="chief"){e.slab(m,[10,1,19,17,1,17],{base:.72,bevel:3});e.box("iron",6,11,8,6,{base:.2})}else{e.ball(m,10,9,8,7.6);e.box(m,5,14,3,4);e.box(m,12,14,3,4)}e.box("iron",6,8,2,3,{shade:false,base:.1});e.box("iron",12,8,2,3,{shade:false,base:.1})});
  const face=k=>typeof enemyArt!=="undefined"&&enemyArt[sealed[k]]||null;
  function foe(g,f,team,time){
    const d=S.troops[f.type],air=f.air>0?Math.sin((1-f.air/.35)*Math.PI)*14:0,x=f.x*Z+16,y=f.y*Z+16,hop=Math.abs(Math.sin(f.step*7))*1.6+air,h=Math.round(24*d.size),art=face(f.type),foot=y+h*.38;
    // A squad sent by the other yard stands on a plate of its colour.
    g.globalAlpha=f.sent?.8:.4;g.fillStyle=f.sent?ramps[teams[team]][3]:"#07060d";g.fillRect(Math.round(x-h*.42),Math.round(foot-3),Math.round(h*.84),4);g.globalAlpha=1;
    if(art){
      const c=art.crop||[0,0,art.image.width,art.image.height],H=h*1.35,w=H*c[2]/c[3];
      if(f.hit>0&&typeof flashSprite==="function")art.hit??=flashSprite(art.image,"#fff9e480");
      g.drawImage(f.hit>0&&art.hit||art.image,c[0],c[1],c[2],c[3],x-w/2,foot-H-hop,w,H);
    }else{const c=stand(f.type),k=h*1.2;g.drawImage(f.hit>0?flash(c,"st"+f.type):c,x-k/2,foot-k-hop,k,k)}
    if(f.ice>0||f.slow>0){g.globalAlpha=f.ice>0?.6:.35;g.fillStyle="#86d8fb";g.fillRect(Math.round(x-h*.4),Math.round(foot-4),Math.round(h*.8),4);g.globalAlpha=1}
    if(f.hp<f.max){const w=Math.max(12,h*.8),t=Math.round(foot-h*1.4-3);g.fillStyle=ink;g.fillRect(Math.round(x-w/2-1),t,w+2,4);g.fillStyle=f.sent?glow[team]:"#ffd36b";g.fillRect(Math.round(x-w/2),t+1,Math.ceil(w*f.hp/f.max),2)}
  }

  // ---- Icons -------------------------------------------------------------
  function icon(k,team=0){
    const m=teams[team],troop=S.recruits[k]?.icon||(S.troops[k]?k:"");
    if(troop){const art=face(troop);if(!art)return stand(troop);const c=art.crop||[0,0,art.image.width,art.image.height],h=64,w=Math.round(h*c[2]/c[3]);return make("face"+troop,w,h,g=>g.drawImage(art.image,c[0],c[1],c[2],c[3],0,0,w,h))}
    if(body[k])return make("icon"+k+team,B,B,g=>{g.drawImage(pic(k,team),0,0);barrel(g,11,12,-.8,k,team)});
    if(paint[k])return pic(k,team,k==="tesla"?1:0);
    return sheet("icon"+k+team,B,B,e=>{
      if(k==="ore"){for(const [x,y,h] of [[6,20,11],[12,22,19],[18,20,13]])e.slab("gold",[x-3.4,y,x-3,y-h+4,x,y-h,x+3,y-h+4,x+3.4,y],{base:.6})}
      else if(k==="riceSack"){e.ball("hide",12,15,8.6,7.6);e.slab("hide",[8,3,16,3,14,9,10,9],{base:.6});e.row(9,8,6,m,4);e.ball("bone",12,16,3.6,3)}
      else if(k==="rp"){e.slab("aqua",[9,2,15,2,15,8,20,20,17,22,7,22,4,20,9,8],{base:.55});e.row(8,2,8,"bone",5);e.px(9,17,"aqua",5);e.px(14,14,"aqua",5)}
      else if(k==="volt")e.bolt("gold",3,0,1.4);
      else if(k==="raid"){e.flame(12,17,1.35);e.ball("iron",12,16,4.6)}
      else if(k==="feast"){e.ball(m,12,12,10,9.6);e.box("iron",0,0,24,9,{shade:false,base:.1});e.clear(0,0,24,10);e.ball("bone",12,10,9.4,3.4);e.box(m,8,20,8,3);for(const x of [8,13])e.line(x,1,x+1,5,"bone",4)}
      else if(k==="look"){e.ring("steel",10,10,8.4,5.6);e.ball("blue",10,10,5.4);e.rod("hide",16,16,22,22,4)}
      else{e.gear("steel",12,12,11);e.ball("gold",12,12,3.4)}
    });
  }
  return {Z,track,fog,river,number,ground,pic,building,foe,icon,teams,glow,flash,ink,ramps};
})();
