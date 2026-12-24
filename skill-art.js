"use strict";

// Attack, evolution and support icons, painted on the shared 24-dot easel.
// Each entry gets the easel, whether the skill is evolved, and its lead material.
const skillPictures=(()=>{
  const steam=(k,m)=>{for(const x of [6,12,18])for(let j=0;j<8;j++)k.row(x+Math.round(Math.sin(j*.85+x)*1.2),2+j,2,m,j<2?2:j<5?4:5)};
  const bowl=(k,m)=>{
    k.slab(m,[2,12,22,12,20,18,16,21.6,8,21.6,4,18],{base:.56,bevel:1.8});
    k.row(2,11,20,"gold",5);k.row(2,12,20,"gold",3);k.row(4,13,16,m,1);
  };
  const flare=(k,up,lit)=>{
    k.rod("steel",4,20,12,12,6.4);k.rod("red",10,14,14,10,8);k.line(8,12,13,17,"red",4);
    k.rod("iron",3,21,5.4,18.6,6.8);
    if(lit){k.ball(up?"gold":"red",17,7,5.4);k.spark(17,6,"gold");k.px(12,3,"gold",4);k.px(21,13,"gold",4);k.px(22,2,"gold",3)}
    else {k.ball("iron",14,10,3.2,3.2);k.px(13,9,"iron",0);k.px(14,10,"iron",0)}
  };
  const spear=(k,m,short)=>{
    k.rod("hide",2,22,14,10,3);
    for(let i=0;i<4;i++)k.line(5+i*2,18-i*2,6+i*2,19-i*2,"gold",i%2?2:4);
    if(short){k.rod("gold",13,11,16,8,4);k.rod("aqua",15.4,8.6,20,4,3);k.spark(20,3,"aqua",false)}
    else k.slab(m,[22.6,1.4,20,10,14.6,12.4,11.6,9.4,14,4],{base:.6,bevel:2.4});
    k.slab("red",[8,9,11,9,15,13,15,16,12,14,10,12],{base:.55});
    if(!short)k.line(14,10,21,3,m,5);
  };
  const horn=(k,m)=>{
    k.slab("iron",[5,14,9,14,10,21,6,21],{base:.6});
    k.slab(m,[2,9,6,8.4,15,3,15,20,6,15,2,15],{base:.58,bevel:2.2});
    k.shape("steel",(x,y)=>{const u=(x-15.4)/2.2,v=(y-11.5)/9;return u*u+v*v>1?null:.86-.4*(y/24)});
    k.shape("iron",(x,y)=>{const u=(x-15.6)/1.1,v=(y-11.5)/6.4;return u*u+v*v>1?null:.2},{shade:false});
    for(const j of [-1,0,1]){k.line(19,11+j*4,22,11+j*6,"gold",4);k.line(19,12+j*4,22,12+j*6,"gold",3)}
  };
  const knuckle=(k,m,trim)=>{
    k.slab(m,[4,10,20,10,21,17,18,21.6,6,21.6,3,17],{base:.55,bevel:1.8});
    k.slab("iron",[7,14,17,14,16,18,8,18],{base:.12,shade:false});
    for(let j=0;j<4;j++){k.ring(trim,4.5+j*5,8,3.5,1.2,{seam:true});k.px(3+j*5,5,trim,5)}
    k.star("red",12,19.6,2,{base:.7,shade:false});
  };
  const lens=(k,m)=>{
    k.rod("hide",7,15,3,22,2.6);k.rod("hide",7,15,12,22,2.6);
    k.shape(m,(x,y)=>x<10||Math.abs(y-10)>1.8+(x-10)*.62?null:.99-(x-10)*.03-Math.abs(y-10)*.02,{shade:false});
    k.box("steel",2,5.6,7,9,{base:.5,bevel:1.8});k.box("iron",8,4,3,12,{base:.66});
    k.row(3,8,4,"steel",1);k.row(3,10,4,"steel",1);k.row(3,12,4,"steel",1);
  };
  const barrel=(k,m)=>{
    k.box("iron",8,2,8,19,{base:.45});
    for(let j=0;j<4;j++)k.rod(m,4,6+j*4,20,6+j*4,3,3,{seam:true});
    k.ball("gold",12,3.4,3.2,3.2,{seam:true});k.line(5,1,7,4,"blue",5);k.line(18,1,16,4,"blue",5);k.px(4,3,"blue",4);k.px(19,3,"blue",4);k.slab("steel",[5,20,19,20,21,22.6,3,22.6],{base:.6});
  };
  const wheel=(k,m,hub)=>{
    k.ring(m,12,12,10,6.6);for(let i=0;i<4;i++){const a=i*Math.PI/4,c=Math.cos(a)*7,s=Math.sin(a)*7;k.rod("steel",12-c,12-s,12+c,12+s,2,2,{shade:false})}
    k.ball(hub,12,12,3.8,3.8,{seam:true});k.px(11,10,hub,5);
    for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;k.px(11.5+Math.cos(a)*8.3,11.5+Math.sin(a)*8.3,"iron",1)}
  };
  const flake=(k,m)=>{
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3+.0001,s=Math.sin(a),c=Math.cos(a);
      k.rod(m,12,12,12+s*10,12+c*10,2.6,2,{shade:false});
      for(const d of [-.6,.6])k.line(11.5+s*6,11.5+c*6,11.5+s*6+Math.sin(a+d)*3.6,11.5+c*6+Math.cos(a+d)*3.6,m,4);
      k.px(11.5+s*9.6,11.5+c*9.6,m,5);
    }
    k.ball("paper",12,12,3,3,{seam:true});
  };
  const medal=k=>{
    k.slab("red",[3,1,9,1,14,9,10,12],{base:.5});k.slab("red",[21,1,15,1,10,9,14,12],{base:.62,seam:true});
    k.line(5,2,10,9,"gold",4);k.line(18,2,13,9,"gold",3);
    k.ball("gold",12,15.6,7,7,{seam:true});k.ring("brass",12,15.6,5.8,4.6,{shade:false});k.star("red",12,15.8,4.8,{base:.66});
  };
  const bar=(k,m)=>{
    k.box("hide",4,1.6,16,19,{base:.45});
    for(let i=0;i<2;i++)for(let j=0;j<3;j++)k.box("hide",5+i*7,3+j*5,6.4,4.4,{base:.62,bevel:1.3});
    k.slab("paper",[3.4,11,7,12.6,11,11,15,12.6,20.6,11,20.6,16,3.4,16],{base:.8});
    k.box(m,3,13.4,18,9,{base:.56,bevel:1.4});k.star("gold",12,18,3.6,{base:.72});
  };
  const cloak=(k,m,trim)=>{
    k.slab(m,[12,1,17,5,18.4,11,22,22.4,2,22.4,5.6,11,7,5],{base:.62,bevel:2.2});
    for(const [a,b] of [[7,5],[10,9],[15,16],[18,20]])k.line(a,14,b,21,m,a<11?2:1);
    k.shape("iron",(x,y)=>((x-12)/4.4)**2+((y-9)/4.8)**2>1?null:.06,{shade:false});
    k.row(9,8,2,trim,5);k.row(13,8,2,trim,4);k.slab("red",[7,12,17,12,18,15,12,17,6,15],{base:.56,seam:true});
    k.px(12,14,"gold",5);
  };
  const oven=k=>{
    k.flame(12,14.4,.98);
    k.box("iron",2,14,20,5,{base:.66,bevel:1.4});k.row(4,16,16,"fire",3);for(let x=5;x<20;x+=3)k.px(x,16,"iron",1);
    for(const x of [4,16])k.box("brass",x,18.6,4,4,{base:.55});
  };
  const troop=k=>{
    for(const [x,y,s] of [[12,7.4,1.06],[5.8,13,1],[18.2,13,1]]){
      k.slab("red",[x-4.6*s,y+8,x-3.4*s,y+3.6,x+3.4*s,y+3.6,x+4.6*s,y+8],{base:.55,seam:true});
      k.ball("brass",x,y,3.6*s,3.8*s,{seam:true,dim:-.1});k.px(x-2,y,"iron",0);k.px(x+1,y,"iron",0);
      k.slab("gold",[x-4*s,y-.6,x-3*s,y-3.6,x+3*s,y-3.6,x+4*s,y-.6],{base:.55,shade:false});k.px(x-.5,y-3,"red",4);
    }
  };
  const shiba=(k,up)=>{
    const fur=up?"blue":"brass",dim=up?.12:.17,hot=up?"aqua":"gold";
    for(const s of [-1,1]){k.slab(fur,[12+s*2,7,12+s*9.6,1.4,12+s*9.6,11],{base:.36});k.slab("red",[12+s*6,6,12+s*8.4,3.4,12+s*8.4,8],{base:.5,shade:false})}
    k.ball(fur,12,11.6,9,8,{shade:false,dim});
    for(const s of [-1,1])k.ball("paper",12+s*4.4,15.4,4.6,4,{shade:false});
    k.ball("paper",12,15.6,4,4.4,{shade:false});
    for(const s of [-1,1]){k.row(s<0?6:14,10,4,"iron",0);k.row(s<0?7:14,11,3,"iron",0);k.px(s<0?8:15,10,hot,5);k.row(s<0?6:15,7,3,"gold",4);k.row(s<0?7:15,8,2,"gold",3)}
    k.row(10,13,4,"iron",0);k.row(11,14,2,"iron",0);k.px(10,13,"iron",4);k.row(8,16,8,"iron",0);k.row(9,17,6,"iron",0);k.px(9,16,"paper",5);k.px(14,16,"paper",5);k.row(11,17,2,"red",4);
    k.row(6,20,12,up?"blue":"red",3);k.row(7,21,10,up?"blue":"red",1);k.ball("gold",12,21,2,2,{seam:true});
    if(up){k.bolt("gold",9,1,.42)}
  };
  return {
    spear:(k,up)=>spear(k,up?"gold":"steel"),spearS:k=>spear(k,"aqua",true),
    fist:(k,up)=>knuckle(k,up?"red":"brass","gold"),fistS:k=>knuckle(k,"paper","aqua"),
    flare:(k,up)=>flare(k,up,true),flareS:k=>flare(k,false,false),
    siren:(k,up)=>horn(k,up?"gold":"red"),sirenS:k=>horn(k,"aqua"),
    starterS:k=>{for(const x of [2,11])k.slab(x===2?"aqua":"blue",[x,3,x+4.6,3,x+10.6,12,x+4.6,21,x,21,x+6,12],{base:.58,bevel:1.5,seam:true})},
    axeS:k=>{
      k.slab("steel",[7,7,22,7,17,15,2,15],{base:.74});k.slab("steel",[2,15,17,15,17,20,2,20],{base:.46});k.slab("blue",[17,15,22,7,22,12,17,20],{base:.36});
      k.line(8,9,15,9,"steel",5);k.line(6,12,10,12,"steel",3);k.px(5,17,"steel",1);k.px(12,18,"steel",1);
      k.spark(17,4,"gold");k.px(21,3,"gold",4);k.px(13,3,"gold",3);
    },
    bowS:k=>{
      k.rod("hide",4,20,20,4,5);k.rod("aqua",3,19,19,3,2);
      for(let i=0;i<5;i++)k.line(5+i*3,16-i*3,8+i*3,19-i*3,"paper",i%2?3:5);
      k.ball("gold",4,20,3.2);k.ball("gold",20,4,3.2);
    },
    scytheS:k=>{
      for(const [x,y] of [[3,3],[17,3],[10,1]]){
        k.line(x+2,y+9,12,22,"gold",x===10?4:2);k.line(x+1,y+9,11,22,"gold",3);
        k.dots(x,y,"gold",["..5.",".54.","5442","4532","5442","4532","5442",".432","..2."]);
      }
      k.slab("red",[7,15,17,15,16,19,8,19],{base:.6,seam:true});k.row(9,16,5,"red",5);
    },
    hammerS:k=>{
      k.rod("hide",2.6,21.4,14,10,6);for(let i=0;i<4;i++)k.line(4+i*2.4,16-i*2.4,8+i*2.4,20-i*2.4,i%2?"hide":"brass",i%2?1:4);
      k.rod("steel",13,11,18,6,7);k.rod("aqua",17,7,20.4,3.6,8.4);
    },
    halo:(k,up)=>{
      k.ring(up?"gold":"blue",12,12,10.4,7.6);k.ring(up?"red":"aqua",12,12,6.2,4.4);
      for(let i=0;i<4;i++){const a=i*Math.PI/2+.6;k.ball(up?"gold":"aqua",12+Math.cos(a)*9,12+Math.sin(a)*9,2,2,{seam:true})}
      k.spark(12,12,"gold");k.spark(11,11,"gold",false);
    },
    haloS:k=>{
      k.shape("red",(x,y)=>{const q=Math.hypot(x-12,y-13),d=(q-6.8)/3.2;return y<13||Math.abs(d)>1?null:.44+.52*(d*((x-12)*-.56+(y-13)*-.64)/q+Math.sqrt(1-d*d)*.53)});
      for(const x of [2,15.4]){k.box("red",x,6,6.6,8,{base:.58,bevel:1.6,shade:false});k.box("steel",x,2,6.6,5,{base:.7,bevel:1.5})}
      k.spark(12,6,"gold");k.px(11,11,"gold",4);k.px(9,9,"gold",3);k.px(14,10,"gold",3);
    },
    thunder:(k,up)=>{const m=up?"violet":"blue";k.slab(m,[10,.8,20,.8,14.4,9,20.6,9,7,23,11,13.4,3.6,13.4],{base:.4,bevel:1});k.blaze(m,[11,2,17.6,2,12,10,17.4,10,10,18.6,13,12,6.6,12],{low:.62,gain:.24});k.spark(4,6,m);k.spark(19,17,m);if(up){k.line(2,17,5,20,"violet",4);k.line(21,3,22,7,"violet",4)}},
    thunderS:k=>{k.boot("blue","steel");k.row(0,9,4,"aqua",4);k.row(1,13,4,"aqua",5);k.row(0,17,3,"aqua",3)},
    fire:(k,up)=>{if(up)for(const s of [-1,1])for(let i=0;i<4;i++)k.slab(i%2?"gold":"fire",[12,15+i*1.4,12+s*(11.4-i*1.2),1+i*4,12+s*(8.6-i*.6),12+i*3],{base:i%2?.74:.5,shade:false});k.flame(12,17.4,up?1.1:1.16)},
    fireS:k=>{k.slab("steel",[2.6,3,21.4,3,21.4,12,18,18,12,22.6,6,18,2.6,12],{base:.62,bevel:1.5});k.slab("blue",[5,5.4,19,5.4,19,12,16.4,16.4,12,19.6,7.6,16.4,5,12],{base:.52});k.cross("paper",12,11.4,4.6,1.7,{base:.82})},
    fieldS:k=>{k.slab("steel",[2.6,3,21.4,3,21.4,12,18,18,12,22.6,6,18,2.6,12],{base:.6,bevel:1.6});k.slab("aqua",[5,5.4,11,5.4,11,18.8,7.6,16.4,5,12],{base:.6});k.slab("blue",[13,5.4,19,5.4,19,12,16.4,16.4,13,18.8],{base:.42});for(const [x,y] of [[4,4],[19,4],[11,20]])k.px(x,y,"gold",5)},
    steel:(k,up)=>{
      k.flame(13,11,.86);k.ball(up?"gold":"iron",12,14.4,8.4,8);
      for(const [a,b,c,d] of [[6,17,11,15],[11,15,15,18],[11,15,13,10],[13,10,18,11],[13,10,10,8]]){k.line(a,b,c,d,"fire",3)}
      k.px(11,15,"fire",5);k.px(13,10,"fire",5);k.line(7,12,9,9,up?"gold":"iron",5);
    },
    steelS:k=>{
      for(const y of [6.4,17.6]){k.rod("steel",3,y,21,y,6);k.box("steel",5,y-.4,14,1,{base:.4,shade:false});for(const x of [4,20])k.ball("aqua",x,y,3.4,3.4,{seam:true});k.px(4,y-1,"iron",0);k.px(19,y-1,"iron",0)}
      k.row(1,11,22,"fire",5);k.row(1,12,22,"fire",3);
    },
    cloak:(k,up)=>cloak(k,up?"gold":"steel",up?"red":"aqua"),
    cloakS:k=>{
      k.row(1,8,22,"hide",3);k.row(1,9,22,"hide",1);k.row(1,10,22,"hide",2);k.box("gold",10,9,4,3,{base:.7});
      for(const x of [6.4,17.6]){k.ball("brass",x,12,5.6,5.6,{seam:true});k.shape("aqua",(a,b)=>Math.hypot(a-x,b-12)>4?null:.36+(b-8)*.045,{shade:false});k.line(x-3,12,x,9,"aqua",5);k.line(x-1,14,x+2,11,"aqua",4)}
    },
    ration:(k,up)=>bar(k,up?"violet":"red"),
    rationS:k=>{
      k.box("gold",6,2,12,4,{base:.7});k.box("hide",9,5,6,11,{base:.55});k.slab("iron",[10.4,8,13.6,8,13.6,13,10.4,13],{base:.1,shade:false});
      k.slab("steel",[4,15,20,15,22,18,22,21,2,21,2,18],{base:.62,bevel:1.6});k.row(4,20,16,"steel",1);k.px(4,18,"iron",0);k.px(19,18,"iron",0);
    },
    dog:shiba,
    dogS:k=>{
      k.box("hide",4,11,16,11,{base:.6});for(let y=13;y<22;y+=3)k.row(4,y,16,"hide",1);
      k.slab("red",[12,1,23,11,21,13.6,3,13.6,1,11],{base:.55,bevel:1.8});for(let i=0;i<3;i++)k.line(10-i*2.6,5+i*2.6,9-i*2.6,12,"red",1);
      k.shape("iron",(x,y)=>x>8&&x<16&&y>14+Math.max(0,2-Math.sqrt(Math.max(0,16-(x-12)**2)))?.08:null,{shade:false});
      k.row(9,20,6,"gold",2);k.row(9,21,6,"gold",3);k.slab("paper",[10,8,14,8,14,11,10,11],{base:.85});k.px(11,9,"red",3);k.px(12,9,"red",3);
    },
    gear:(k,up)=>{k.gear(up?"gold":"brass",12,12,11);k.ring("steel",12,12,7.4,5);k.ball(up?"gold":"red",12,12,4,4,{seam:true});k.star(up?"red":"gold",12,12.2,3,{base:.78,shade:false})},
    gearS:k=>{steam(k,"paper");bowl(k,"red");k.star("gold",12,17.4,2.6,{base:.75,shade:false})},
    field:(k,up)=>{steam(k,up?"gold":"blue");bowl(k,"steel")},
    ball:(k,up)=>{for(let i=0;i<4;i++){k.row(i%2,7+i*4,8,i%2?"paper":"blue",i%2?5:3)}k.ball("steel",14,12,8.6);k.ring(up?"gold":"blue",14,12,6.4,3.4,{shade:false});k.ball(up?"gold":"blue",14,12,2.4,2.4,{seam:true});k.line(9,8,11,6,"steel",5)},
    ballS:k=>{
      k.slab("aqua",[8,4,21,1.4,21,5.4,8,8],{base:.62});k.box("steel",7.6,5,2.6,13,{base:.66});k.box("steel",18.8,3,2.6,12,{base:.66});
      k.ball("aqua",6,18.6,4.2,3.4);k.ball("aqua",17,15.6,4.2,3.4);
    },
    coal:oven,coalS:k=>{k.boot("hide");k.row(6,12,8,"red",3);k.row(6,13,8,"red",1)},
    dice:(k,up)=>{
      const m=up?"red":"gold",dot=up?"paper":"iron",t=up?5:0;
      k.slab(m,[12,1.4,22,6.4,12,11.6,2,6.4],{base:.82});k.slab(m,[2,6.4,12,11.6,12,22.6,2,17],{base:.6});k.slab(m,[22,6.4,12,11.6,12,22.6,22,17],{base:.34});
      k.row(10,6,3,dot,t);
      for(const [x,y] of [[3,9],[6,14],[9,18],[14,18],[18,10]])for(let j=0;j<2;j++)k.row(x,y+j,2,dot,t);
    },
    diceS:k=>{k.ball("gold",13,13.4,9.6,9.4);k.ball("gold",11.4,11.6,9.8,9.8,{seam:true});k.ring("brass",11.4,11.6,8.2,7,{shade:false});k.star("gold",11.4,12,6,{base:.8});k.spark(19,3,"gold")},
    drain:medal,
    drainS:k=>{
      k.box("gold",8.4,1.4,7.2,4,{base:.66});k.slab("steel",[6,5,18,5,20,7.6,20,22.4,4,22.4,4,7.6],{base:.6,bevel:1.8});
      k.box("green",6.2,8.4,11.6,12,{base:.5,shade:false});k.cross("paper",12,14.4,4.4,1.6,{base:.84});k.line(6,8,6,19,"green",5);
    },
    rail:(k,up)=>wheel(k,up?"gold":"steel",up?"red":"red"),
    railS:k=>{k.rod("aqua",16.4,13,20,17,3);k.box("brass",17.6,16.6,4.6,5.6,{base:.6});k.ring("aqua",10,10,8.6,3.2);k.ring("aqua",10,10,6.2,5.4,{shade:false});k.ball("iron",10,10,2.4,2.4);k.spark(20,5,"gold")},
    beam:(k,up)=>lens(k,up?"gold":"blue"),
    beamS:k=>{
      for(const s of [-1,1])k.slab("blue",[12+s*7,5,12+s*11,8,12+s*11,18,12+s*7,18],{base:.45});
      k.slab("blue",[5,3,19,3,20,22,4,22],{base:.58,bevel:1.8});k.slab("steel",[5,2,11,2,11,9,6,7],{base:.76});k.slab("steel",[19,2,13,2,13,9,18,7],{base:.62});
      k.row(11,3,2,"iron",0);for(let y=4;y<22;y++)k.row(12,y,1,"blue",0);for(const y of [11,15,19]){k.px(10,y,"gold",5);k.px(14,y,"gold",4)}
      k.row(5,17,6,"blue",1);k.row(14,17,5,"blue",1);
    },
    pen:(k,up)=>{
      k.rod(up?"violet":"gold",7,17,16,8,6);k.rod("steel",15.4,8.6,17.6,6.4,6.8);k.rod("red",17.2,6.8,20.4,3.6,6.4);
      k.slab("paper",[5,14.6,9.4,19,2.4,21.6],{base:.72});k.slab("iron",[3,19.4,4.6,21,1.6,22.4],{base:.2,shade:false});
      k.line(8,14,14,8,up?"violet":"gold",5);
    },
    penS:k=>{
      k.box("red",1.6,5,20.8,16.6,{base:.5});k.slab("paper",[3,4,8,3,12,5,12,19,8,17.4,3,18.6],{base:.8,bevel:.9});k.slab("paper",[21,4,16,3,12,5,12,19,16,17.4,21,18.6],{base:.68,bevel:.9});
      for(let j=0;j<4;j++){k.row(5,7+j*3,j===3?3:5,"paper",1);k.row(14,7+j*3,j===3?3:5,"paper",1)}k.line(12,5,12,18,"paper",0);k.box("red",16.4,2,2.4,7,{base:.6});
    },
    bell:(k,up)=>{k.ring("hide",12,3.4,3,1.2);k.ball("brass",12,20.6,3,2.6);k.slab("gold",[9.4,4,14.6,4,17.4,8,18.4,15,21.6,19.4,2.4,19.4,5.6,15,6.6,8],{base:.56,bevel:3.2});k.line(9,7,7,15,"gold",5);k.row(3,18,18,"gold",1);k.row(6,14,12,"gold",1);if(up)k.star("red",12,11.6,4,{base:.62,shade:false})},
    bellS:k=>{k.shape("gold",(x,y)=>y>21.6||Math.abs(x-12)>9||(y<11&&Math.hypot(x-12,(y-11)*.95)>9)?null:.74-(x+y)*.012);k.shape("violet",(x,y)=>y>19||Math.abs(x-12)>6.4||(y<11&&Math.hypot(x-12,y-11)>6.4)?null:.5-(y-5)*.02);k.box("gold",11,5,2,14,{base:.8});k.box("gold",6,10.6,12,2,{base:.8,shade:false});k.line(7,9,10,6,"violet",5);k.line(14,16,16,14,"violet",4);k.row(3,20,18,"gold",5)},
    union:troop,
    unionS:k=>{k.ring("hide",12,5.4,4,2.2);k.box("paper",2,5,20,17,{base:.7,bevel:1.6});k.row(2,9,20,"paper",2);k.row(2,10,20,"paper",5);k.cross("red",12,14.6,5,1.8,{base:.6});for(const x of [4,18])k.row(x,9,2,"gold",3)},
    cold:(k,up)=>flake(k,up?"gold":"blue"),
    coldS:k=>{
      k.rod("aqua",6.4,14.6,3.6,9,5);k.slab("aqua",[7,3,10,1.6,18,1.6,20.4,4,19.6,17,7,17],{base:.6,bevel:2});
      for(const x of [10,13,16])k.line(x,3,x,8,"aqua",1);k.box("paper",5.6,16,15.4,6,{base:.74,bevel:1.8});for(let x=7;x<20;x+=3)k.px(x,19,"paper",2);
      k.spark(13,12,"paper");
    },
    coil:(k,up)=>barrel(k,up?"gold":"brass"),
    coilS:k=>{
      for(const [x,m] of [[4,"red"],[15.4,"aqua"]])k.box(m,x,1.6,4.6,4,{base:.62});
      k.box("steel",2,4.4,20,17.6,{base:.58,bevel:1.8});k.box("iron",4.6,7.4,14.8,11.6,{base:.2,shade:false});k.bolt("gold",7,7.4,.68);k.row(4,20,16,"steel",1);
    }
  };
})();
// Badges for the twin resonances, in the order of the resonances list.
const resonancePictures=[
  k=>{
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,s=Math.sin(a),c=Math.cos(a),at=(r,w)=>[12+s*r+c*w,12-c*r+s*w];
      k.slab(i%2?"aqua":"blue",[...at(1,0),...at(6,2.4),...at(11.4,0),...at(6,-2.4)],{base:.72,bevel:1.2,shade:false});
    }
    k.star("gold",12,12,4.4,{base:.8,seam:true});
  },
  k=>{
    for(const s of [-1,1]){
      k.slab("fire",[12,12,12+s*11,1,12+s*11,9,12+s*8,15,12+s*4,18],{base:.34,shade:false});
      k.slab("fire",[12,12,12+s*9.6,3.6,12+s*8,12,12+s*4,16],{base:.62,shade:false});
      for(let i=0;i<3;i++)k.line(12+s*3-(s<0),12+i*2,12+s*(9-i)-(s<0),5+i*3.4,"fire",4);
      k.line(12+s*2-(s<0),17,12+s*4-(s<0),22,"fire",2);
    }
    k.slab("fire",[10,7,11,4,14,3,13.4,6,14.4,12,12,23,9.6,12],{base:.86,seam:true});k.px(12,4,"iron",0);k.px(14,4,"gold",3);
  },
  k=>{
    k.ring("aqua",12,12,10.8,6.6);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;k.ball("gold",12+Math.cos(a)*8.8,12+Math.sin(a)*8.8,1.7,1.7,{seam:true})}
    k.star("gold",12,12.4,5,{base:.7});
  },
  k=>{
    k.box("iron",1,18.4,22,3,{base:.5});for(let x=2;x<22;x+=4)k.row(x,20,2,"hide",3);
    k.box("red",2,5,8,11,{base:.58,seam:true});k.box("blue",3.4,7,5,4,{base:.72});k.row(1,4,10,"gold",4);
    k.rod("steel",9,11.6,20,11.6,8.4);k.box("iron",16,3,3,5,{base:.6});k.row(15,2,5,"gold",4);
    k.star("red",15,12,3.2,{base:.66,shade:false});k.slab("red",[19,13,23,18.6,17,18.6],{base:.6});k.px(20,9,"gold",5);k.px(21,9,"gold",5);
    for(const x of [5,11,16])k.ball("gold",x,17.6,2.7,2.7,{seam:true});
  },
  k=>{
    k.slab("steel",[12,8,22.6,13,22.6,16,14,14.6,14,19,17,21.6,17,23,7,23,7,21.6,10,19,10,14.6,1.4,16,1.4,13],{base:.56,bevel:1.3});
    k.rod("steel",12,2,12,22,4.4,3,{shade:false});k.ball("blue",12,7,1.7,2.6,{shade:false});
    for(const x of [6,18]){k.box("iron",x-1.5,9,3,6,{base:.6,seam:true});k.px(x-.5,8,"fire",4)}
    k.star("red",3.8,14.4,2,{base:.66,shade:false});k.star("red",20.2,14.4,2,{base:.66,shade:false});k.px(12,1,"gold",5);
  }
];
const resonanceTile=i=>pixelKit.tile("resonance"+i,24,resonancePictures[i]);
function skillTile(id,support,up){
  const paint=skillPictures[support?id+"S":id];
  if(!paint)throw Error("Missing skill art: "+id+(support?"S":""));
  return pixelKit.tile("skill"+id+(support?"-support":up?"-gold":""),24,k=>{
    paint(k,!support&&up);
    // Evolved icons carry two small glints in otherwise empty corners.
    if(up&&!support){k.spark(21,3,"gold");k.spark(3,20,"gold")}
  });
}
