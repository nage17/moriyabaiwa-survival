"use strict";
// 工区対抗戦: all pictures, painted pixel by pixel at 24 px per plot. No image files.
const siegeArt=(()=>{
  const Z=24,cache=new Map(),tau=Math.PI*2;
  const ink="#100f19",iron="#292539",steel="#55516b",grey="#7d7a92",silver="#b9c2d4",brass="#8e4c31",gold="#df9545",sun="#ffe095",white="#fff9e6";
  // [main, light, shade, deep]
  const teams=[["#b6332b","#f68049","#7f2328","#4a1722"],["#2c6f93","#83d5d8","#1d4662","#142b43"]];
  function brush(w,h=w){
    const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");
    const r=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
    const disk=(x,y,R,col)=>{for(let j=-R;j<=R;j++){const a=Math.round(Math.sqrt(R*R-j*j+R*.6));r(x-a,y+j,2*a+1,1,col)}};
    const line=(x,y,X,Y,col,s=1)=>{const n=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))));for(let i=0;i<=n;i++)r(x+(X-x)*i/n-(s-1)/2,y+(Y-y)*i/n-(s-1)/2,s,s,col)};
    // A riveted block: outline, face, lit top-left, dark foot.
    const block=(x,y,w,h,face,hi,lo)=>{r(x,y,w,h,ink);r(x+1,y+1,w-2,h-2,face);r(x+1,y+1,w-2,1,hi);r(x+1,y+1,1,h-3,hi);r(x+1,y+h-2,w-2,1,lo);r(x+w-2,y+2,1,h-3,lo)};
    const rows=(x,y,list,pal)=>list.forEach((row,j)=>[...row].forEach((ch,i)=>{if(pal[ch])r(x+i,y+j,1,1,pal[ch])}));
    const star=(x,y,col,hi)=>{rows(x-3,y-3,["...h...","..hhc..","hhhcccc",".hhccc.","..hccc.",".hh.cc.",".h...c."],{h:hi,c:col})};
    return {c,g,r,disk,line,block,rows,star};
  }
  const make=(key,w,h,fn)=>{let c=cache.get(key);if(!c){const b=brush(w,h);fn(b);c=b.c;cache.set(key,c)}return c};
  const shadow=(b,x,y,w,h=3)=>{b.g.globalAlpha=.42;b.r(x+1,y,w-2,h,"#07060d");b.r(x,y+1,w,h-2,"#07060d");b.g.globalAlpha=1};

  function ground(s,team){
    return make("ground"+s.seed+"-"+team,siege.W*Z,siege.H*Z,b=>{
      const roll=siege.dice(s.seed*3+11),base=team?["#28303f","#2d3647","#232a38","#374358"]:["#322c3b","#383141","#2b2633","#443b4e"];
      b.r(0,0,siege.W*Z,siege.H*Z,base[0]);
      for(let n=0;n<2100;n++)b.r(roll(siege.W*Z),roll(siege.H*Z),1+roll(3),1,base[1+roll(2)]);
      // The four avenues are worn paving.
      for(let y=0;y<siege.H;y++)for(let x=0;x<siege.W;x++)if(x===siege.CX||y===siege.CY){
        const X=x*Z,Y=y*Z;
        for(let j=0;j<3;j++)for(let i=0;i<2;i++){const o=j%2*6;b.r(X+i*12+o-(o&&i?0:0),Y+j*8,11,7,base[3]);b.r(X+i*12+o,Y+j*8+6,11,1,base[2]);if(!roll(4))b.r(X+i*12+o+2+roll(6),Y+j*8+2,2,1,base[1])}
      }
      // Snow gathers in patches.
      for(let n=0;n<26;n++){
        const x=roll(siege.W*Z),y=roll(siege.H*Z),w=8+roll(20),h=2+roll(5);
        for(let j=-h;j<=h;j++){const a=Math.round(w*Math.sqrt(1-j*j/(h*h+1))*(.75+.25*roll()));b.g.globalAlpha=.16;b.r(x-a,y+j,a*2,1,"#cfd9ea");if(j<0){b.g.globalAlpha=.12;b.r(x-a+3,y+j,a,1,"#fff")}}
        b.g.globalAlpha=1;
      }
      for(let i=0;i<s.map.length;i++){
        const X=i%siege.W*Z,Y=Math.floor(i/siege.W)*Z,k=s.map[i];
        if(k===siege.ORE){
          b.disk(X+12,Y+14,9,"#1a1724");b.disk(X+11,Y+13,8,"#3d3850");
          for(const [x,y,z] of [[7,12,4],[15,11,5],[11,17,4],[17,17,3]]){b.disk(X+x,Y+y,z,"#1b1826");b.disk(X+x,Y+y,z-1,"#5d5876");b.r(X+x-z+2,Y+y-z+1,z,1,"#8f8baa");}
          for(const [x,y,h] of [[7,16,7],[12,18,11],[17,15,8]]){b.r(X+x-2,Y+y-h,5,h+1,ink);b.r(X+x-1,Y+y-h-1,3,1,ink);b.r(X+x-1,Y+y-h,3,h,gold);b.r(X+x-1,Y+y-h,1,h-1,sun);b.r(X+x+1,Y+y-h+2,1,h-2,brass);b.r(X+x-1,Y+y-h,1,2,white)}
        }else if(k===siege.PADDY){
          b.r(X+1,Y+2,22,20,"#3a3128");b.r(X+2,Y+3,20,18,"#5b4a38");b.r(X+3,Y+4,18,16,"#214a57");
          for(let j=0;j<4;j++){b.r(X+3,Y+6+j*4,18,1,"#34717a");for(let q=0;q<5;q++){const x=X+4+q*4-(j%2);b.r(x,Y+5+j*4,1,2,"#72c26a");b.r(x+1,Y+4+j*4,1,2,"#a6e07f")}}
          b.r(X+5,Y+9,4,1,"#8fd6d6");b.r(X+14,Y+17,4,1,"#8fd6d6");
        }else if(k===siege.ROCK){
          b.disk(X+12,Y+15,9,"#14121d");b.disk(X+11,Y+13,8,"#4d4a60");b.disk(X+9,Y+11,5,"#6b6880");b.disk(X+16,Y+16,5,"#3b384c");
          b.r(X+5,Y+6,9,2,"#dfe7f2");b.r(X+4,Y+8,6,1,"#c0cadc");b.line(X+13,Y+9,X+17,Y+15,"#2a2737");b.r(X+15,Y+12,5,1,"#c0cadc");
        }
      }
      // Fence with gates in the middle of each side.
      const post=(x,y)=>{b.r(x,y,4,4,ink);b.r(x+1,y+1,2,2,grey)};
      for(let x=0;x<siege.W*Z;x+=12)for(const y of [0,siege.H*Z-4])if(Math.abs(x+2-siege.W*Z/2)>16){b.r(x,y+1,12,2,"#17141f");post(x+4,y)}
      for(let y=0;y<siege.H*Z;y+=12)for(const x of [0,siege.W*Z-4])if(Math.abs(y+2-siege.H*Z/2)>16){b.r(x+1,y,2,12,"#17141f");post(x,y+4)}
    });
  }

  const paint={
    core(b,T){
      shadow(b,2,62,68,8);
      b.block(4,26,64,40,"#3b374c","#6d6982","#221f2e");
      for(let y=0;y<4;y++)for(let x=0;x<7;x++)b.r(7+x*9-(y%2)*3,31+y*8,7,1,"#2a2737");
      // chimneys
      for(const x of [9,53]){b.block(x,4,10,28,"#5b4a50","#93787a","#372c36");b.r(x+1,9,8,3,T[0]);b.r(x+1,9,8,1,T[1]);b.r(x+2,4,6,2,ink)}
      b.block(20,14,32,48,"#4b465e","#8783a0","#2a2737");b.block(17,10,38,8,T[0],T[1],T[2]);
      b.disk(36,37,13,ink);b.disk(36,37,12,brass);b.disk(36,37,11,gold);b.disk(36,37,9,"#2a1520");b.disk(36,37,8,T[3]);
      for(let i=0;i<10;i++){const a=i*tau/10-tau/4,d=i%2?3:8,e=(i+1)*tau/10-tau/4,f=i%2?8:3;for(let k=0;k<=8;k++)b.line(36,37,36+Math.cos(a)*d*(1-k/8)+Math.cos(e)*f*k/8,37+Math.sin(a)*d*(1-k/8)+Math.sin(e)*f*k/8,i%2?T[0]:T[1])}
      b.r(35,33,2,2,white);
      b.block(28,54,16,12,"#1c1826","#6d6982","#0f0d15");b.r(30,57,12,8,"#ff9c3e");b.r(32,59,8,6,"#ffd978");for(let i=0;i<4;i++)b.r(31+i*3,56,1,10,ink);
      for(const [x,y] of [[8,44],[8,54],[56,44],[56,54]]){b.r(x,y,8,6,ink);b.r(x+1,y+1,6,4,"#ffbd5a");b.r(x+4,y,1,6,ink);b.r(x+1,y+1,3,1,"#ffe9a8")}
      for(const [x,y] of [[19,12],[51,12],[6,62],[64,62]])b.r(x,y,2,2,sun);
    },
    rail(b,T,mask){
      const arm=[[0,-1],[1,0],[0,1],[-1,0]];if(!mask)mask=10;
      for(let n=0;n<4;n++)if(mask>>n&1){
        const [x,y]=arm[n];
        for(let k=1;k<12;k+=4){const X=12+x*k,Y=12+y*k;if(x)b.r(X-1,Y-6,2,12,"#6a4834");else b.r(X-6,Y-1,12,2,"#6a4834")}
      }
      for(let n=0;n<4;n++)if(mask>>n&1){
        const [x,y]=arm[n];
        if(x){const X=x>0?8:0;for(const Y of [8,14]){b.r(X,Y,16,2,ink);b.r(X,Y,16,1,silver)}}
        else{const Y=y>0?8:0;for(const X of [8,14]){b.r(X,Y,2,16,ink);b.r(X,Y,1,16,silver)}}
      }
    },
    mine(b,T,_,f){
      shadow(b,2,19,21,4);
      b.block(2,14,20,8,"#4a465c","#7d7a92","#292539");b.r(4,17,16,2,T[0]);b.r(4,17,16,1,T[1]);
      b.line(6,14,11,2,ink,3);b.line(18,14,13,2,ink,3);b.line(6,14,11,2,grey);b.line(18,14,13,2,grey);
      b.r(8,8,8,1,silver);b.r(7,11,10,1,silver);
      b.block(9,1,7,4,T[0],T[1],T[2]);
      const y=f?2:0;b.r(11,5+y,3,8,ink);b.r(12,5+y,1,8,sun);b.r(10,12+y,5,2,ink);b.r(11,12+y,3,3,silver);b.r(12,14+y,1,2,white);
      b.r(18,11,4,4,ink);b.r(19,12,2,2,gold);
    },
    paddy(b,T,_,f){
      shadow(b,1,19,22,4);
      b.r(1,9,22,13,ink);b.r(2,10,20,11,"#235764");
      for(let j=0;j<3;j++)for(let i=0;i<5;i++){const x=3+i*4,y=11+j*3+(f&&(i+j)%2?1:0);b.r(x,y,1,3,"#5fa64f");b.r(x+1,y-1,1,2,"#ffe58a");b.r(x+2,y,1,2,"#a6e07f")}
      b.rows(9,0,["......kk......",".....kyyk.....","...kkyYyykk...",".kkyYYyyyyykk.","kyYYyyyyybbyyk","kkkkkkkkkkkkkk",".kwwwkkkwwwbk.",".kwwwkrkwwwbk.",".kwwwkrkwwwbk.",".kkkkkkkkkkkk."],{k:ink,y:"#c98d43",Y:"#ffd67a",b:"#8e5a30",w:"#e8dcc2",r:T[0]});
    },
    ammo(b,T,_,f){
      shadow(b,1,20,22,4);
      b.block(1,9,22,13,"#5a4a52","#947b7b","#352a35");
      for(let i=0;i<3;i++){const x=2+i*5;for(let j=0;j<5;j++)b.r(x+j,9-j,5-j+1,1,j===0?ink:T[j<3?0:1]);b.line(x,9,x+5,4,ink);b.r(x+5,4,1,6,ink)}
      b.block(17,0,5,12,"#6e5557","#a9888a","#3e2f39");b.r(18,3,3,2,T[0]);
      if(f)b.r(18,0,3,1,"#ff9c3e");
      b.r(4,13,5,6,ink);b.r(5,14,3,4,f?"#ffd978":"#ff9c3e");b.r(5,16,3,1,ink);
      b.rows(12,12,["..k..",".kGk.","kGYgk","kGYgk","kbbbk","kGYgk","kGYgk","kkkkk"],{k:ink,G:sun,Y:gold,g:brass,b:T[0]});
    },
    turret(b,T){
      shadow(b,2,19,21,4);
      b.block(3,10,18,12,"#4a465c","#8783a0","#292539");b.r(5,19,14,1,T[0]);
      for(const x of [4,18])b.r(x,20,2,1,sun);
      b.disk(12,12,7,ink);b.disk(12,12,6,T[2]);b.disk(12,11,5,T[0]);b.r(8,8,6,1,T[1]);b.r(8,9,1,3,T[1]);
    },
    teslaBody(b,T,_,f){
      shadow(b,3,19,19,4);
      b.block(4,15,16,7,"#4a465c","#8783a0","#292539");b.r(6,18,12,2,T[0]);b.r(6,18,12,1,T[1]);
      b.r(9,6,7,10,ink);for(let j=0;j<4;j++){b.r(8,7+j*2,9,1,gold);b.r(8,8+j*2,9,1,brass)}
      const h=f?"#e8fbff":"#8fe9ff";b.disk(12,4,4,ink);b.disk(12,4,3,f?"#8fe9ff":"#3b8fd0");b.r(10,2,2,2,h);
      if(f){b.line(8,3,4,1,h);b.line(16,5,20,3,h);b.line(15,2,17,0,h)}
    },
    camp(b,T,_,f){
      shadow(b,1,20,22,4);
      b.block(2,11,20,11,"#6b5140","#a98463","#3f2d28");
      for(let j=0;j<7;j++)b.r(1+j,11-j,22-2*j,1,j%2?T[0]:T[2]);b.r(8,4,8,1,T[1]);b.line(1,11,8,4,ink);b.line(22,11,15,4,ink);b.r(1,11,22,1,ink);
      b.r(9,14,7,8,ink);b.r(10,15,5,7,f?"#ffbd5a":"#33202a");b.r(4,14,3,3,ink);b.r(5,15,1,1,"#ffd978");b.r(18,14,3,3,ink);b.r(19,15,1,1,"#ffd978");
      b.r(12,0,1,5,silver);b.r(13,0,6,4,T[0]);b.r(13,0,6,1,T[1]);b.r(15,1,2,2,sun);
    },
    wall(b,T){
      shadow(b,1,20,22,4);
      b.block(1,4,22,18,"#6a6680","#a3a0ba","#3b384c");b.r(2,10,20,1,"#3b384c");b.r(2,16,20,1,"#3b384c");
      for(const [x,y] of [[8,5],[16,5],[5,11],[13,11],[20,11],[9,17],[17,17]])b.r(x,y,1,5,"#3b384c");
      b.r(2,5,20,2,"#dfe7f2");b.r(3,7,6,1,"#c0cadc");b.r(14,7,5,1,"#c0cadc");
      b.star(12,14,T[0],T[1]);
    }
  };
  const level=(g,x,y,lv)=>{for(let n=1;n<lv;n++){g.fillStyle=ink;g.fillRect(x+n*5-4,y+19,5,5);g.fillStyle="#ffd36b";g.fillRect(x+n*5-3,y+20,3,3);g.fillStyle=white;g.fillRect(x+n*5-3,y+20,1,1)}};
  const pic=(k,team,extra=0,f=0)=>make([k,team,extra,f].join(),k==="core"?72:Z,k==="core"?72:Z,b=>paint[k](b,teams[team],extra,f));
  function flash(c,key,col="#fff9e4"){
    return make("flash"+key,c.width,c.height,b=>{b.g.drawImage(c,0,0);b.g.globalCompositeOperation="source-atop";b.g.globalAlpha=.65;b.r(0,0,c.width,c.height,col)});
  }
  function barrel(g,cx,cy,a,kind,team){
    // Drawn as steps on the grid so a turned barrel keeps hard pixels.
    const dx=Math.cos(a),dy=Math.sin(a),dot=(d,o,s,c)=>{g.fillStyle=c;g.fillRect(Math.round(cx+dx*d-dy*o-s/2),Math.round(cy+dy*d+dx*o-s/2),s,s)};
    if(kind==="gun"){
      for(const o of [-2,2]){for(let d=1;d<12;d++)dot(d,o,3,ink)}
      for(const o of [-2,2]){for(let d=1;d<11;d++)dot(d,o,1,d>8?white:silver)}
      dot(0,0,5,teams[team][0]);dot(0,0,2,sun);
    }else{
      for(let d=-3;d<10;d++)dot(d,0,8,ink);for(let d=-3;d<9;d++)dot(d,0,6,"#5d5876");
      for(let d=-3;d<9;d++)dot(d,-2,2,"#a3a0ba");for(let d=5;d<7;d++)dot(d,0,6,gold);dot(9,0,4,ink);
    }
  }
  function building(g,s,b,team,time){
    const x=b.i%siege.W*Z,y=Math.floor(b.i/siege.W)*Z;let c;
    if(b.k==="rail"){
      let m=0;[[0,-1],[1,0],[0,1],[-1,0]].forEach(([dx,dy],n)=>{const X=b.i%siege.W+dx,Y=Math.floor(b.i/siege.W)+dy;
        if(X>=0&&Y>=0&&X<siege.W&&Y<siege.H){const i=siege.at(X,Y),o=s.b[i];if(siege.inCore(i)||o&&o.k!=="wall")m|=1<<n}});
      g.drawImage(pic("rail",team,m),x,y);return;
    }
    const live=b.work>0||b.busy>0||s.mirror,f=live&&Math.floor(time*6+b.i)%2;
    if(b.k==="gun"||b.k==="mortar")c=pic("turret",team);
    else c=pic(b.k==="tesla"?"teslaBody":b.k,team,0,b.k==="tesla"?+(b.cd>.9||Math.floor(time*3+b.i)%7===0):+f);
    g.drawImage(b.flash>0&&b.k!=="mine"?flash(c,b.k+team):c,x,y);
    if(b.k==="gun"||b.k==="mortar")barrel(g,x+12,y+11,b.aim||-1.57,b.k,team);
    level(g,x,y,b.lv);
  }

  const men={
    yopi:["..kkkkkk..",".kppPPppk.","kpPPPPPppk","kpwkPPwkpk","kpwkPPwkpk","kpPPPPPPpk","kpPkkkkPpk",".kpPrrPpk.","..kkkkkk..",".kpk..kpk.",".kkk..kkk."],
    rice:["....kkkk....","...kwwwwk...","..kwWWWWwk..","..kwWWWWwk..",".kwWkWWkWwk.",".kwWkWWkWwk.","kwWWWWWWWWwk","kwWWWkkWWWwk","kwWnnnnnnWwk",".kwnnnnnnwk.","..kkkkkkkk..",".kbk....kbk."],
    chief:["......kkkkkk......","....kkrrrrrrkk....","...krrrrYYrrrrk...","..kkkkkkkkkkkkkk..","...kwWWWWWWWWwk...","..kwWWWWWWWWWWwk..","..kwWkkWWWWkkWwk..",".kwWWWkkWWkkWWWwk.",".kwWWkRkWWkRkWWwk.",".kwWWWWWWWWWWWWwk.","kwWWWkkkkkkkkWWWwk","kwWWWWkRRRRkWWWWwk","kwWnnnnnnnnnnnnWwk","kwWnnnnYYYYnnnnWwk",".kwnnnnnnnnnnnnwk.","..kkkkkkkkkkkkkk..","..kbbk......kbbk..","..kkkk......kkkk.."],
    soldier:["...kkkk...","..kaaaak..",".kaaYaaak.",".kkkkkkkk.","..kssssk..","..kskksk..",".kaaaaaak.","kakaYakaGk","kskaaakkGk",".kkaaakkGk","..kbkbk.k.","..kk.kk..."],
    heavy:["...kkkkkk...","..kSSSSSSk..",".kSskkkksSk.",".kSkRkkRkSk.",".kSSSSSSSSk.","kkkaaaaaakkk","kSSkaYYakSSk","kSskaYYakSsk","kSSkaaaakSSk",".kkSSSSSSkk.","..kSskkSsk..","..kSSkkSSk..","..kkkkkkkk.."],
    sled:["............","...kkkkkk...","..kRRrRRrk..",".kRRrRRrRrkk",".kRYYYYYYrGk",".kRRrRRrRrkG",".kRRrRRrRrk.","kkkkkkkkkkkk","kgGGGGGGGGgk",".kkgkkkkgkk.","kSSSSSSSSSSk",".kkkkkkkkkk."]
  };
  function troop(type,team){
    const T=teams[team];
    return make("troop"+type+team,men[type][0].length,men[type].length,b=>b.rows(0,0,men[type],{k:ink,p:"#8b62b8",P:"#c3a0dc",w:"#d3cdbd",W:white,n:"#26343a",r:T[0],R:"#ff5a48",Y:sun,a:T[0],s:"#efbd88",b:"#5b4436",G:gold,g:brass,S:silver}));
  }
  // The sealed faces are used only when the gate has already opened them in memory.
  const sealed={yopi:"yopinaga",rice:"onigiri",chief:"captain"};
  function foe(g,f,team,time,zoom=3){
    const d=siege.troops[f.type],x=f.x*Z+12,y=f.y*Z+12,hop=Math.abs(Math.sin(f.step*7))*1.6,name=sealed[f.type];
    const sent=f.sent||siege.recruits.includes(f.type),art=!sent&&name&&typeof enemyArt!=="undefined"&&enemyArt[name];
    const h=Math.round(20*d.size);
    g.globalAlpha=.4;g.fillStyle="#07060d";g.fillRect(Math.round(x-h*.4),Math.round(y+h*.28),Math.round(h*.8),3);g.globalAlpha=1;
    if(art){
      const c=art.crop||[0,0,art.image.width,art.image.height],H=h*1.25,w=H*c[2]/c[3];
      if(f.hit>0&&typeof flashSprite==="function")art.hit??=flashSprite(art.image,"#fff9e480");
      g.drawImage(f.hit>0&&art.hit||art.image,c[0],c[1],c[2],c[3],x-w/2,y+h*.38-H-hop,w,H);
    }else{
      let c=troop(f.type,team);if(f.hit>0)c=flash(c,"t"+f.type+team);
      const k=Math.round((f.type==="chief"?1.7:f.type==="heavy"?1.5:1.35)*zoom)/zoom;
      g.drawImage(c,Math.round((x-c.width*k/2)*zoom)/zoom,Math.round((y+h*.4-c.height*k-hop)*zoom)/zoom,c.width*k,c.height*k);
    }
    if(f.ice>0||f.slow>0){g.globalAlpha=f.ice>0?.6:.35;g.fillStyle="#9ceaff";g.fillRect(Math.round(x-h*.4),Math.round(y+h*.22),Math.round(h*.8),4);g.globalAlpha=1}
    if(f.hp<f.max){const w=Math.max(12,h*.8);g.fillStyle=ink;g.fillRect(Math.round(x-w/2-1),Math.round(y-h*.75-3),w+2,4);g.fillStyle=sent?teams[team][1]:"#ffd36b";g.fillRect(Math.round(x-w/2),Math.round(y-h*.75-2),Math.ceil(w*f.hp/f.max),2)}
  }
  function icon(k,team=0){
    if(siege.recruits.includes(k)||k==="chief")return troop(k,team);
    if(k==="gun"||k==="mortar")return make("icon"+k+team,Z,Z,b=>{b.g.drawImage(pic("turret",team),0,0);barrel(b.g,12,11,-.8,k,team)});
    if(k==="tesla")return pic("teslaBody",team,0,1);
    if(k==="raid")return make("iconraid",Z,Z,b=>{b.disk(12,13,9,ink);b.disk(12,13,8,"#ff6b35");b.disk(12,13,5,"#ffc64d");b.disk(12,13,2,white);for(let i=0;i<8;i++){const a=i*tau/8;b.line(12+8*Math.cos(a),13+8*Math.sin(a),12+11*Math.cos(a),13+11*Math.sin(a),sun)}});
    if(k==="feast")return make("iconfeast",Z,Z,b=>b.rows(0,2,["........ww....ww........",".......ww....ww.........","........ww....ww........","....kkkkkkkkkkkkkkkk....","...kWWWWWWWWWWWWWWWWk...","..kWWWwWWWWwWWWWwWWWWk..",".kkkkkkkkkkkkkkkkkkkkkk.",".kRRRRRRRRRRRRRRRRRRRrk.",".kRrrrrrrrYYrrrrrrrrrrk.","..krrrrrrYYYYrrrrrrrrk..","..krrrrrrrYYrrrrrrrrrk..","...krrrrrrrrrrrrrrrrk...","....kkrrrrrrrrrrrrkk....","......kkkkkkkkkkkk......",".......kggggggggk.......",".......kkkkkkkkkk......."],{k:ink,w:"#c9d5df",W:white,R:"#f68049",r:"#b6332b",Y:sun,g:brass}));
    if(k==="ore")return make("iconore",12,12,b=>b.rows(0,0,["....kkkk....","..kkssSSkk..",".kssSSSSsgk.",".ksSYSSSggk.","ksSYYYSSsggk","ksSSYSSsYggk","kssSSSsYYYgk","kgsssssgYggk",".kgggggggkk.","..kkkkkkk..."],{k:ink,s:grey,S:silver,g:steel,Y:"#ffc864"}));
    if(k==="riceSack")return make("iconrice",12,12,b=>b.rows(0,0,["....kkk.....","...kyyYk....","....kkk.....","..kkyYYkk...",".kyYYYYYyk..",".kyYwwYYyk..","kyYwWWwYYyk.","kyYwWWwYYyk.","kyyYwwYYyyk.",".kbyyyyybk..","..kkkkkkk..."],{k:ink,y:"#c9a56a",Y:"#ecd29a",b:"#8e6a41",w:white,W:"#fff"}));
    if(k==="rail")return pic("rail",team,10);
    return pic(k,team,0,1);
  }
  return {Z,ground,pic,building,foe,icon,teams,troop,flash,ink,brush};
})();
