"use strict";
// Integer raster art. The small stamps are shared across sorties; only the active
// floor lives on the operation. Never touch the simulation's random stream.
const marchArt=(()=>{
  const cache=new Map(),tau=2*Math.PI;
  const black="#100f21",iron="#292539",steel="#55516b",silver="#adb7cb",gold="#df9545",brass="#8e4c31",sun="#ffe095",white="#fff9d3",red="#c32e3f",wine="#6c2035";
  function rng(seed){
    return limit=>Math.floor(((seed=seed*16807%2147483647)/2147483647)*limit);
  }
  function sheet(w,h=w){
    const c=document.createElement("canvas");c.width=w;c.height=h;return c;
  }
  function stamp(key,w,h,paint){
    if(!cache.has(key)){
      const c=sheet(w,h);paint(brush(c));cache.set(key,c);
    }
    return cache.get(key);
  }
  function copy(c){
    const out=sheet(c.width,c.height);out.getContext("2d").drawImage(c,0,0);return out;
  }
  function brush(c){
    const g=c.getContext("2d");g.imageSmoothingEnabled=false;
    function rect(x,y,w,h,color){
      g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
    }
    function line(x,y,u,v,color,size=1){
      const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
      for(let j=0;j<=n;j++)rect(x+(u-x)*j/n,y+(v-y)*j/n,size,size,color);
    }
    function disk(x,y,r,color,h=r){
      for(let i=-h;i<=h;i++){
        const w=Math.round(r*Math.sqrt(1-i*i/(h*h)));
        rect(x-w,y+i,w*2+1,1,color);
      }
    }
    function poly(color,...pts){
      const ys=pts.filter((_,i)=>i%2);
      for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
        const cuts=[];
        for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){
          const a=pts[i+1],b=pts[j+1];
          if((a>y)!==(b>y))cuts.push(Math.round(pts[i]+(pts[j]-pts[i])*(y-a)/(b-a)));
        }
        cuts.sort((a,b)=>a-b);
        for(let i=0;i<cuts.length;i+=2)rect(cuts[i],y,cuts[i+1]-cuts[i]+1,1,color);
      }
    }
    function star(x,y,r,hi=sun,lo=red){
      const points=Array.from({length:10},(_,k)=>{
        const a=k*tau/10,d=k%2?r*.44:r;
        return [Math.round(x+Math.sin(a)*d),Math.round(y-Math.cos(a)*d)];
      });
      points.forEach((pt,k)=>poly(k%2?lo:hi,x,y,...pt,...points[(k+1)%10]));
    }
    function glow(x,y,r,color){
      const fill=g.createRadialGradient(x,y,0,x,y,r);
      fill.addColorStop(0,color);fill.addColorStop(1,color.slice(0,7)+"00");
      rect(x-r,y-r,r*2,r*2,fill);
    }
    function edge(x,y,w,h,fill,lit=gold,shade=brass){
      rect(x,y,w,h,black);rect(x+1,y+1,w-2,h-2,shade);
      rect(x+1,y+1,w-3,h-3,lit);rect(x+2,y+2,w-4,h-4,fill);
    }
    return {g,rect,line,disk,poly,star,glow,edge};
  }
  function crest(i){
    return stamp("district"+i,64,64,({g,rect:R,disk:D,line:L,star:S,poly:P,edge:E,glow})=>{
      const light="#"+districts[i][3].split(" ")[2];
      const base="#"+districts[i][3].split(" ")[0];
      for(const [r,c] of [[31,black],[30,brass],[29,sun],[28,gold],[26,black],[25,base],[24,iron]])D(32,32,r,c);
      glow(32,32,26,light+"82");
      for(let k=0;k<32;k++){
        const a=k*tau/32,x=32+28*Math.cos(a),y=32+28*Math.sin(a);
        R(x,y,1,2,k%2?brass:white);
        if(k%8===0){D(x,y,3,black);D(x,y,2,light);R(x-1,y-1,2,1,white)}
      }
      for(const s of [-1,1])for(let j=0;j<7;j++){
        const a=.21+j*.205,x=32+s*Math.sin(a)*22,y=32+Math.cos(a)*22;
        L(x,y,x+s*Math.cos(a)*5,y-Math.sin(a)*5,gold);
        L(x,y,x-s*Math.sin(a)*4,y-Math.cos(a)*4,sun,2);
      }
      function crystal(x,y,w,h){
        P(black,x,y-h-2,x+w+1,y-h*.5,x+w-1,y,x,y+4,x-w,y,x-w-1,y-h*.5);
        P(light,x,y-h,x+w,y-h/2,x,y+2,x-w,y-h/2);
        P("#614f96",x,y-h,x+w,y-h/2,x,y+2);
        L(x,y-h,x-w,y-h/2,white);
      }
      function tower(x,y,w){
        E(x-w,y,w*2+1,45-y,wine);
        P(brass,x-w-1,y,x,y-w*2,x+w+1,y);
        P(sun,x-w-1,y,x,y-w*2,x,y);
        R(x-w,y,w*2+1,2,gold);R(x-1,y+4,3,6,light);
      }
      switch(i){
        case 0:
          tower(22,34,4);tower(42,34,4);tower(32,27,6);S(32,16,6,sun,red);
          D(32,33,4,black);D(32,33,3,sun);L(32,33,34,31,black);break;
        case 1:case 7:
          E(18,18,29,6,steel);E(20,23,25,18,i===7?"#556352":wine);
          for(const x of [23,34]){R(x,25,8,6,black);R(x+1,26,6,4,light);R(x+1,26,2,4,white)}
          for(let j=0;j<5;j++)L(20+j*5,40,16+j*7,46,gold,2);
          D(32,36,6,black);D(32,36,5,brass);D(32,36,3,white);
          if(i===7){E(25,14,15,8,iron);L(33,17,46,11,black,4);L(33,17,46,11,silver,2)}
          else S(32,18,6,red,sun);break;
        case 2:case 11:
          for(const x of [21,43,32]){
            const y=x===32?17:25;
            if(i===11){
              const s=Math.sign(x-32);
              L(30,45,x-2,y+6,brass,5);
              P(light,x-5,y+2,x-7,y-6,x,y,x+7,y-6,x+4,y+7,x,y+12);
              L(x,y+4,x+7*s,y+7,white,2);R(x-2,y+3,4,2,wine);
            }else{
              E(x-6,y,13,15,brass,sun);R(x-4,y+4,9,3,black);R(x-1,y+3,3,7,gold);
              R(x-3,y+5,2,1,light);R(x+2,y+5,2,1,light);R(x-2,y+11,5,1,black);
            }
          }
          if(i===2)E(17,40,31,6,gold,sun);break;
        case 3:
          for(let j=0;j<6;j++){
            g.save();g.translate(32,32);g.rotate(j*tau/6);
            L(0,0,0,-18,light,2);L(-5,-15,0,-10,white);L(5,-15,0,-10,white);g.restore();
          }
          crystal(32,38,6,14);break;
        case 4:
          for(const x of [21,32,43]){
            const y=x===32?16:22;E(x-4,y+6,9,20,brass);
            P(red,x-4,y+7,x,y-2,x+4,y+7);L(x-2,y+7,x,y,white);R(x-3,y+11,7,3,light);
          }
          E(17,39,31,7,wine);S(32,41,6);break;
        case 5:crystal(22,41,6,18);crystal(42,41,6,22);crystal(32,43,8,30);break;
        case 6:
          D(32,19,5,gold);D(32,19,3,iron);L(31,22,31,46,sun,3);R(21,26,23,3,light);
          for(const d of [-1,1]){
            L(31,45,31+13*d,36,brass,3);L(32,44,32+13*d,35,sun,2);
            L(32+13*d,35,32+13*d,30,light,2);
          }break;
        case 8:
          D(32,28,13,black);D(32,27,11,light);R(24,32,17,9,light);
          for(const x of [26,38])D(x,28,4,iron);
          R(31,32,3,3,black);for(let x=27;x<=38;x+=4)R(x,37,2,5,base);
          for(const x of [25,38])P(white,x,40,x+1,47,x+3,40);break;
        case 9:
          for(let j=0;j<5;j++){R(18+j*6,21,3,22,light);R(16,24+j*4,31,1,gold)}
          E(23,28,19,16,iron);D(32,34,4,light);R(31,34,3,7,light);break;
        case 10:S(32,32,21,white,brass);S(32,32,17,"#ff5a42",wine);S(32,32,8,sun,gold);break;
        case 12:
          P(white,28,23,32,13,36,23,33,42,31,42);P(steel,32,14,36,23,33,42,32,42);
          E(21,36,23,5,brass);R(30,40,5,8,gold);S(32,38,5);break;
        case 13:
          E(16,39,33,6,steel,sun);for(let x=19;x<47;x+=6){R(x,25,4,15,silver);R(x,26,2,12,white)}
          P(gold,14,26,32,14,50,26);P(base,20,24,32,17,44,24);S(32,20,5);break;
        case 14:
          for(let j=0;j<3;j++){g.save();g.translate(32,32);g.rotate(j*tau/6);D(0,0,18,light,6);D(0,0,16,iron,5);g.restore()}
          D(32,32,5,light);D(31,31,2,white);break;
        case 15:
          P(white,26,17,38,17,38,28,47,43,45,46,19,46,17,43,26,28);
          P(base,28,19,36,19,36,29,44,43,20,43,28,29);
          P(red,26,33,39,33,44,43,20,43);E(23,15,19,6,steel);
          D(31,37,2,sun);D(36,30,1,white);D(33,25,1,light);break;
      }
      S(32,54,5,white,gold);
    });
  }

  // One repeating precinct, 768 × 576 world units. Keep the central path low contrast.
  function floor(i){
    const c=sheet(768,576),{g,rect:R,line:L,disk:D,edge:E,star:S,glow,poly:P}=brush(c);
    const [base,edge,light]=districts[i][3].split(" ").map(s=>"#"+s);
    const random=rng(5401+i*127);
    const frozen=[3,12,13].includes(i),wet=[3,6,8].includes(i),rail=[1,5,7].includes(i),tech=[4,9,14,15].includes(i);
    R(0,0,768,576,base);
    R(0,0,768,576,"#0b102846");
    const w=tech?96:rail?48:64,h=tech?72:rail?32:36;
    for(let y=0;y<576;y+=h)for(let x=tech?0:-(y/h%2)*w/2;x<768;x+=w){
      R(x+1,y+1,w-2,h-2,base);
      R(x+1,y+1,w-2,h-2,["#f7f0da06","#0d0c1c14","#21243229","#92919408"][random(4)]);
      R(x+3,y+1,w-7,2,edge+"79");R(x+1,y+3,1,h-6,edge+"95");
      R(x+2,y+h-3,w-4,2,"#14112531");
      if(tech)for(const a of [4,w-7])for(const b of [5,h-7]){
        R(x+a,y+b,3,3,"#17142494");R(x+a,y+b,2,1,edge);
      }
      for(let k=0;k<6;k++){
        const u=x+random(w-14)+3,v=y+random(h-8)+4;
        R(u,v,random(11)+2,1+random(2),k%2?"#160e201c":"#fbf4d50b");
      }
      if(!random(8)){
        let u=x+random(w-25)+10;
        for(let b=1;b<17;b++){u+=random(5)-2;R(u,y+b,2,1,"#100e222e")}
      }
    }
    // Inlaid lanes and radial brass paving.
    for(const y of [107,469]){
      R(0,y-5,768,11,"#16132374");R(0,y-3,768,1,edge);R(0,y+3,768,1,edge);
      for(let x=0;x<768;x+=24){R(x,y,17,1,light+"5b");R(x+19,y-1,3,3,edge)}
    }
    g.save();g.translate(384,288);
    for(const [r,ink] of [[122,"#16152980"],[119,edge],[117,base],[110,edge],[107,base],[88,edge],[86,base]])D(0,0,r,ink);
    for(let j=0;j<48;j++){
      const a=j*tau/48;
      L(109*Math.cos(a),109*Math.sin(a),118*Math.cos(a),118*Math.sin(a),"#141423a0",2);
      if(j%3===0)D(Math.round(98*Math.cos(a)),Math.round(98*Math.sin(a)),2,light+"75");
    }
    g.globalAlpha=.46;g.drawImage(crest(i),-88,-88,176,176);g.restore();
    for(const offset of railOffsets){
      const x=384+offset;
      R(x-49,0,98,576,"#0c0e2066");
      R(x-43,0,86,576,edge);
      R(x-40,0,80,576,black);
      if(rail){
        for(let y=0;y<576;y+=18){
          R(x-37,y,74,12,"#503c37");R(x-36,y,72,2,"#956447");
          R(x-26,y+5,48,2,"#261f2e");R(x-35,y+9,70,2,"#322131");
        }
        for(const u of [x-24,x+24]){
          R(u-5,0,12,576,"#121421ae");R(u-4,0,8,576,steel);R(u-3,0,2,576,silver);
          for(let y=0;y<576;y+=18){R(u-8,y+4,4,4,brass);R(u+4,y+4,4,4,brass)}
        }
      }else if(wet){
        R(x-38,0,76,576,base);
        R(x-36,0,72,576,"#08112966");
        for(let y=0;y<576;y+=2){
          const w=random(30)+2;
          R(x-34+random(68-w),y,w,1+random(2),random(2)?light+"47":edge);
          if(!(y%16)){
            R(x-38,y,3+random(8),8,light+"58");R(x+30,y+3,7,4,edge);
          }
        }
        for(let y=114;y<576;y+=288){
          for(let k=-3;k<=3;k++)E(x+k*14-6,y-26,13,54,base,edge,iron);
          for(const v of [-25,22])R(x-52,y+v,104,3,steel);
        }
      }else if(tech){
        for(const a of [-24,0,24]){
          const u=x+a;
          R(u-9,0,18,576,edge);R(u-8,0,6,576,steel);R(u-7,0,2,576,silver+"8f");
          R(u+4,0,4,576,"#0d0a2161");R(u-2,0,3,576,light+"6a");
          for(let y=0;y<576;y+=72)E(u-11,y+6,23,14,iron,steel,edge);
        }
        for(let y=0;y<576;y+=144){
          E(x-40,y+46,80,31,base,edge,iron);
          for(let z=0;z<6;z++)L(x-35+12*z,y+66,x-26+12*z,y+54,light+"77",3);
        }
      }else{
        const cloth=[12,13].includes(i)?"#303859":i===11?"#4d2e59":"#702032";
        R(x-38,0,76,576,cloth);
        for(const a of [-32,32,-26,26])R(x+a,0,2,576,gold+"87");
        for(let y=0;y<576;y+=48){
          for(const side of [-1,1]){
            L(x,y,x+side*23,y+23,light+"50",2);L(x+side*23,y+23,x,y+47,gold+"85",2);
          }
          S(x,y+24,13,edge,brass);
        }
      }
      for(let y=0;y<576;y+=48)for(const a of [-48,44]){
        R(x+a,y,5,44,base);R(x+a,y,5,1,light+"77");
      }
    }
    for(let j=0;j<130;j++){
      const x=random(760),y=random(568),n=random(7)+2;
      for(let k=0;k<n;k++)R(x+random(13),y+random(8),1+random(4),1+random(2),random(2)?"#fff1d322":"#12132052");
    }
    // Regional terrain extends past the formal medallion. Keep sightlines clear.
    for(const side of [-1,1]){
      g.save();g.translate(384,0);g.scale(side,1);g.beginPath();g.rect(0,0,384,576);g.clip();
      if(frozen){
        const snow=i===12?"#a9bad2":i===13?"#879ac7":"#7cb9d4";
        for(let j=0;j<(i===12?23:13);j++){
          const x=157+random(188),y=28+random(518);
          for(let k=0;k<10;k++){
            const u=x-35+random(67),v=y+random(19);
            D(u,v,8+random(27),snow+"39",random(7)+2);
            R(u-6,v-3,6+random(18),1,"#f3ffff69");
          }
        }
        for(let j=0;j<450;j++)R(random(383),random(576),random(3)+1,1,"#eeffff66");
      }
      if(i===8||i===6){
        for(let n=0;n<15;n++){
          let u=246+random(90),v=random(490)+35;
          const moss=i===6?"#39b7b9":"#92c73f";
          for(let k=0;k<21;k++){
            u+=random(13)-6;v+=2;
            D(u,v,5+random(7),"#101e2880",5);
            D(u,v-2,4+random(5),moss+"45",4);
            R(u-2,v-4,4,2,moss+"99");
          }
        }
        if(i===6)for(let n=0;n<56;n++){
          const u=141+random(232),v=random(540)+15;
          D(u,v,random(3)+2,"#7efbff47");R(u-1,v-2,2,1,"#d4f7ff8f");
        }
      }
      if(i===1||i===7){
        for(let k=0;k<24;k++){
          R(222,k*24,5,21,i===7?"#ffa84080":"#f5c88186");
          R(210,k*24,2,20,"#dfb4795f");
        }
        for(const y of [35,220,508]){
          E(119,y,79,27,iron,edge,black);
          for(let j=0;j<7;j++)L(123+9*j,y+19,131+9*j,y+7,i===7?gold:steel,3);
        }
      }
      if(i===5||i===4){
        for(let k=0;k<18;k++){
          const u=143+random(68),v=18+random(524);
          D(u,v,12+random(14),"#160c1c80",10);
          for(let j=0;j<6;j++){
            const a=u+random(36)-18,b=v+random(13)-6;
            D(a,b,random(5)+3,iron,5);D(a,b-2,4,edge,3);
            R(a-2,b-5,4,2,light+"a8");
          }
          glow(u,v,30,light+"30");
        }
      }
      if(i===9||i===14||i===15){
        for(let k=0;k<9;k++){
          const x=28+k*19,y=150-k*9;
          for(const v of [-1,1]){
            const z=288+v*y,b=288+v*(y+49);
            L(x,z,x+49,b,black+"85",4);L(x+49,b,246,b,black+"85",4);
            L(x,z,x+49,b,light+"60",1);L(x+49,b,246,b,light+"60",1);
            D(x,z,5,iron);D(x,z,2,light+"a0");
          }
        }
        if(i===15)for(const y of [36,515]){
          E(0,y,239,33,iron,edge,black);R(0,y,6,33,iron);
          R(0,y+6,228,21,wine);
          for(let k=0;k<23;k++)L(k*10,y+6,k*10+6,y+25,iron,5);
          glow(79,y+16,92,"#ff472f58");
        }
      }
      if(i===2||i===10||i===13){
        for(const y of [57,519]){
          for(const k of [-1,1]){
            L(0,y+k*31,109,y+k*31,gold+"79",2);
            L(110,y+k*31,140,y,gold+"79",2);
          }
          for(let k=0;k<5;k++){
            const u=k*23;
            if(i===13){
              P(iron,u-10,y,u,y-21,u+10,y,u,y+21);
              P(edge,u-8,y,u,y-19,u+8,y,u,y+19);
              L(u,y-15,u,y+12,light+"86",2);
            }else if(i===10){
              S(u,y,12-k,gold+"a0",brass);
            }else{
              E(u-9,y-17,18,34,base,edge,iron);R(u-5,y-13,3,26,light+"70");
            }
          }
        }
      }
      if(i===11){
        for(const y of [41,351]){
          for(let j=0;j<17;j++){
            const u=j*12,v=y+Math.round(22*Math.sin(j*.195));
            D(u,v,9,black,5);D(u,v,8,steel,4);D(u,v,5,iron,2);
            R(u-4,v-4,6,1,silver);R(u+5,v-1,9,3,steel);
          }
          E(83,y+11,30,33,iron,steel,black);S(98,y+27,13,light,edge);
        }
      }
      g.restore();
    }
    // Stage-specific street furniture in the corners, with a common directional light.
    for(const x of [184,584])for(const y of [92,380]){
      g.save();g.translate(x,y);
      D(5,29,39,"#0e0b1e76",10);
      E(-30,9,60,22,iron,edge,black);E(-33,5,66,15,steel,edge,iron);
      if(frozen){
        for(let j=0;j<45;j++)D(random(82)-41,random(16)+19,random(8)+1,"#c4eaff52",2);
      }
      if(i===3||i===5||i===8){
        for(let j=-1;j<=1;j++){
          const d=19*j,v=25*j,z=-47+random(25);
          P(black,d-11,13,v-8,z+11,v,z-7,v+10,z+7,d+10,13);
          P(edge,d-9,10,v-6,z+12,v,z-4,v+8,z+9,d+8,10);
          P(light+"ac",d-7,9,v-6,z+12,v,z-3,d,9);
          L(v,z-3,v+7,z+9,white);
        }
      }else if(i===12){
        E(-14,-39,28,52,steel,silver,iron);E(-23,-30,46,13,steel,silver,iron);
        S(0,-23,10,red,wine);R(-14,-40,28,3,white);
      }else if(i===4||i===7){
        for(let j=0;j<3;j++){
          const u=j*18-25;E(u,-24,16,35,brass,gold,wine);
          P(red,u+1,-24,u+7,-37,u+14,-24);R(u+3,-15,10,4,sun);
        }
        E(-31,-6,62,14,edge,brass,black);
      }else if(tech||i===6){
        E(-23,-44,46,52,iron,steel,black);
        if(i===9){
          E(-18,-38,36,26,base,silver,edge);
          for(let k=0;k<7;k++)R(-13,-34+3*k,random(23)+3,1,light);
        }else{
          D(0,-20,17,edge);D(0,-20,14,black);
          D(0,-20,11,light+"99");D(0,-20,7,light);D(-3,-24,3,white);
        }
        for(let k=0;k<4;k++)R(-15+8*k,0,4,3,k===1?light:edge);
      }else{
        E(-14,-41,28,51,base,edge,iron);E(-20,-45,40,10,edge,silver,iron);
        R(-9,-34,18,36,i===13?steel:wine);
        S(0,-21,10,light,brass);R(-10,-6,20,2,gold);
        if(i===2)for(let k=-1;k<=1;k++)E(14*k-6,-60,13,18,gold,sun,brass);
        else{
          E(-10,-65,21,22,light,brass,black);R(-5,-62,6,15,white);R(3,-63,2,17,brass);
          P(iron,-15,-64,0,-77,15,-64);L(-13,-65,0,-76,gold,2);
        }
      }
      glow(0,i===0||i===1||i===10||i===11||i===13?-51:-19,57,light+"55");
      g.restore();
    }
    R(0,0,768,576,"#15172c22");
    return c;
  }

  function relic(i){
    return stamp("gear"+i,40,40,({g,rect:R,disk:D,poly:P,line:L,star:S,edge:E,glow})=>{
      if(i>=12)return paintRegalia(i,{g,R,D,P,L,S,E,glow});
      const light=["#ff6652","#79ecff","#cb89ff",sun,"#54ffd6","#ff8026","#86ef92","#63c8ff","#9ac78c","#ff5151","#50edca","#ff9936"][i];
      glow(20,20,20,light+"44");
      function mirrored(fn){
        g.save();fn();g.translate(40,0);g.scale(-1,1);fn();g.restore();
      }
      const moss="#4e6e54",mint="#b4dd91",pine="#183d3b",aqua="#6df8de",navy="#19304e",sky="#67bad6",scarlet="#ff5040";
      if(i===6){
        // Sealed field coat, rubberized skirt, twin cartridge filters.
        mirrored(()=>{
          P(black,20,2,12,3,8,11,3,14,1,30,6,32,5,37,19,39,20,36);
          P(pine,20,4,12,5,9,12,4,15,2,29,8,30,7,36,19,37);
          P(moss,19,13,10,12,5,16,4,26,9,24,9,34,18,36);
          P(mint,10,13,5,16,4,23,7,17,14,15);
          L(12,21,9,34,pine,2);L(7,33,17,35,mint);
          L(3,26,7,27,sun,2);E(10,25,7,6,pine,mint,black);
          L(8,12,14,4,mint,2);L(14,4,19,4,white);
        });
        R(19,18,2,18,black);R(8,21,24,3,iron);E(17,20,6,5,brass,sun);
        D(20,11,10,black,8);D(20,10,9,moss,7);D(20,12,8,pine,6);
        for(const x of [16,24]){
          D(x,11,4,black);D(x,11,3,gold);D(x,11,2,aqua);R(x-1,10,2,1,white);
          E(x-3,15,6,5,steel,silver,black);L(x-2,17,x+1,17,black);
        }
        R(24,25,5,7,white);R(26,26,1,5,red);R(24,28,5,1,red);
      }else if(i===7){
        // Fur ushanka with brass observation optics.
        D(20,16,15,black,13);D(20,15,14,navy,11);D(20,13,12,steel,9);
        L(11,8,18,5,silver,2);L(20,5,20,12,navy);
        mirrored(()=>{
          P(black,6,12,12,16,10,34,4,37,1,32,3,17);
          P(steel,6,14,10,16,8,33,4,35,3,29);
          for(let j=0;j<7;j++)L(4+j%2,18+j*2,6+j%2,17+j*2,j%2?iron:silver);
          E(6,10,15,13,steel,silver,navy);
          for(let x=7;x<19;x+=2)L(x,12+x%3,x+1,16,x%3?iron:silver);
        });
        S(20,14,6,sun,red);R(7,21,26,6,black);
        for(const x of [13,27]){
          D(x,24,7,black);D(x,23,6,gold);D(x,23,5,navy);D(x,23,4,sky);
          L(x-3,24,x+1,20,white,2);L(x,26,x+3,23,"#326799");
        }
      }else if(i===8){
        D(20,21,17,black,16);D(20,21,16,pine,15);D(18,19,14,moss,13);
        D(16,15,10,"#7c995e",8);L(8,14,14,9,mint,2);L(15,8,20,8,white);
        P(pine,26,8,34,19,33,24,25,22,28,19);
        for(let x=5;x<35;x+=5){R(x,19,2,2,black);R(x,19,1,1,mint)}
        D(20,25,19,black,5);D(20,24,18,moss,4);L(4,23,34,23,mint);
        E(14,11,12,11,white,silver,steel);R(19,12,3,8,red);R(16,15,8,3,red);
        L(9,29,15,36,brass,2);L(16,36,24,36,gold,2);L(25,35,31,28,brass,2);
        E(20,33,7,6,iron,sun);
      }else if(i===9){
        P(black,1,10,9,5,25,3,39,10,33,23,33,30,20,37,7,30,7,22);
        P(wine,3,11,11,6,25,4,37,11,32,20,8,20);
        P(red,4,11,13,6,25,5,34,10,13,14,9,18);
        L(5,10,16,6,scarlet,2);L(16,6,25,5,sun);
        E(6,16,28,10,wine,gold,black);D(20,28,13,black,6);D(20,27,11,iron,4);
        L(10,29,18,32,steel);L(18,32,24,32,silver);
        for(let j=0;j<3;j++)L(8,20+j,19,24+j,j===0?white:gold);
        for(let j=0;j<3;j++)L(20,24+j,31,20+j,j===0?white:gold);
        D(20,17,7,brass);D(20,17,6,black);S(20,17,7,sun,gold);S(20,17,4,scarlet,red);
        for(const x of [8,32])D(x,21,2,sun);
      }else if(i===10){
        // Scout boot with laced leather and a wing clasp.
        P(black,12,11,28,6,31,27,35,31,32,36,22,37,18,35,3,38,1,32,5,27,14,22);
        P(brass,14,13,26,9,29,27,32,32,25,34,18,31,4,35,4,30,16,23);
        P(pine,13,11,27,8,27,22,21,29,10,26,15,21);
        L(12,12,26,8,mint,3);L(4,30,11,27,gold,2);L(4,34,16,32,mint);
        for(let j=0;j<4;j++){L(13,14+j*3,18,16+j*3,sun);L(14,17+j*3,19,13+j*3,gold)}
        for(let j=0;j<4;j++){
          P(navy,20,19,39-j,2+j*5,33-j,13+j*4,21,25);
          L(21,20+j,37-j,4+j*5,aqua,2);L(25,16+j*2,36-j,4+j*5,white);
        }
        D(22,23,5,brass);S(22,23,5,white,aqua);
      }else if(i===11){
        P(black,14,3,35,3,32,23,36,34,32,38,2,38,1,29,6,24,14,21);
        P(iron,16,5,33,5,30,24,34,34,4,35,3,29,17,23);
        P(wine,17,7,31,6,28,25,18,23);P(red,17,6,26,6,22,23,16,21);
        E(12,3,24,6,steel,silver);L(15,6,25,6,white);
        for(let j=0;j<3;j++){L(14,11+j*4,31,12+j*4,black,3);L(14,11+j*4,30,12+j*4,brass);E(24,10+j*4,6,5,iron,sun)}
        P(steel,4,28,13,24,22,31,3,32);L(5,28,13,25,silver,2);L(5,31,16,31,white);
        R(3,33,31,2,gold);for(let x=4;x<34;x+=5)R(x,35,3,2,steel);
        D(25,26,6,wine);S(25,26,6,sun,scarlet);
      }else if(i===0){
        P(black,1,34,7,14,14,4,26,4,33,14,38,35,23,38,19,26,17,38);
        mirrored(()=>{
          P(wine,2,33,8,14,14,6,20,10,16,36);
          P(red,4,32,10,14,19,11,12,26,10,33);
          L(5,29,12,14,light,2);L(3,33,16,36,gold,2);
          P(silver,5,14,9,7,16,4,20,11,16,15,15,13,10,17,10,14);
          L(8,11,15,6,white,2);
        });
        E(15,3,10,8,wine);S(20,14,6,white,gold);
        for(const x of [13,25]){L(x,19,x+(x<20?-4:4),32,wine,2);R(x,18,2,2,sun)}
        for(let y=21;y<=29;y+=4)R(19,y,2,2,gold);
      }else if(i===1){
        P(black,1,35,4,29,13,23,18,4,38,4,30,27,30,36,15,39,1,38);
        P(steel,3,34,14,24,19,6,35,6,28,26,28,34,3,37);
        P("#277297",21,11,31,11,25,27,16,24);
        for(let j=0;j<4;j++){
          const x=17-2*j,y=8+j*5;
          L(x,y,x+13,y+3,silver,3);L(x,y,x+7,y+2,white);
        }
        E(16,4,21,6,light,white,steel);L(4,34,15,26,light,3);
        L(3,36,27,34,sun);D(23,28,6,brass);D(23,27,5,light);S(23,27,5,white,steel);
      }else if(i===2||i===3){
        const pale=i===2?light:sun,mid=i===2?"#855acd":gold,dark=i===2?"#40296f":brass;
        mirrored(()=>{
          for(let k=3;k>=0;k--){
            const x=1+3*k,y=4+k*7;
            P(black,x-1,y-2,20,16,20,36-k,x+2,y+9);
            P(dark,x,y,19,17,19,33-k,x+3,y+8);
            P(mid,x,y,17,16+k*2,18,24+k*3,x+4,y+6);
            L(x,y,16,16+k*2,pale,2);
          }
          if(i===3){
            P(gold,9,10,12,5,18,5,20,20,13,17,14,10);L(12,6,17,6,white);
            R(13,8,2,2,black);S(15,3,3);
          }
        });
        P(gold,12,16,27,16,27,25,20,34,12,26);P(i===2?"#4e3497":wine,14,18,25,18,25,25,20,31,14,25);
        S(20,23,6,white,pale);
        for(const x of [15,24])for(let j=0;j<3;j++)R(x,19+j*2,1,1,sun);
        if(i===2){D(20,12,5,black);D(20,12,4,mid);L(18,12,20,10,white,2);L(19,15,22,12,pale)}
      }else if(i===4){
        for(let j=0;j<8;j++){
          g.save();g.translate(20,20);g.rotate(j*tau/8);E(-4,-19,8,11,steel,silver,iron);g.restore();
        }
        D(20,20,15,black);D(20,20,14,silver);D(20,22,13,steel);D(20,20,11,iron);
        for(let j=0;j<8;j++)D(20+Math.cos(j*tau/8)*12,20+Math.sin(j*tau/8)*12,1,white);
        D(20,20,10,"#104346");D(20,20,9,"#12837e");L(13,16,17,12,aqua);L(23,27,27,23,pine);S(20,20,11,light,"#1fbfae");S(20,20,5,white,light);
      }else{
        D(20,23,16,brass);D(20,23,14,wine);D(20,23,12,black);
        P(red,5,29,1,12,11,19,9,6,18,11,26,1,25,10,33,6,31,16,38,21,34,26,25,23,18,28,28,35,17,37);
        P(light,9,29,5,19,14,24,12,12,18,17,23,6,23,14,29,12,28,17,36,21,28,21,22,20,14,27,21,35);
        L(17,19,21,11,sun,2);L(22,16,26,17,black,2);R(24,17,3,1,white);L(18,28,28,25,sun,2);
        for(let j=0;j<5;j++)L(10+j,26+j,12+j,25+j,j%2?wine:sun);
        L(30,29,34,28,scarlet);L(29,32,31,32,gold);
      }
    });
  }
  function beacon(gate,open){
    return stamp("beacon"+gate+open,72,84,({rect:R,disk:D,poly:P,line:L,star:S,edge:E,glow})=>{
      const trim=open?gold:silver,hi=open?sun:"#d8f5ff",lo=open?brass:steel;
      D(36,77,35,"#09061999",6);
      if(gate){
        E(7,26,58,51,iron,trim,lo);
        D(36,42,20,lo);D(36,42,18,trim);D(36,42,16,black);
        R(20,42,33,32,black);
        for(let x=-14;x<=14;x++){
          const start=44-Math.floor(Math.sqrt(225-x*x));
          R(36+x,start,1,74-start,open?(x%6?wine:red):(x%5?iron:steel));
        }
        if(open){
          glow(36,60,28,"#ff431fee");glow(36,71,18,"#ffe873dd");
          for(let j=0;j<18;j++)R(23+(j*11)%26,72-j*2,2,2,hi);
        }else for(let y=38;y<=63;y+=25)E(20,y,33,6,steel,silver,iron);
        for(const x of [11,61]){
          E(x-7,28,15,47,steel,trim,black);
          for(let j=-1;j<=1;j++)R(x+3*j-1,34,2,37,iron);
          P(black,x-9,28,x,6,x+9,28);P(wine,x-7,27,x,9,x+7,27);
          L(x-6,26,x,10,red,2);R(x,5,1,10,trim);D(x,8,2,hi);
          E(x-9,26,19,6,lo,hi,iron);E(x-9,69,19,7,lo,hi,iron);
          E(x-5,40,11,15,open?"#ff7027":"#4693ac",trim,iron);R(x-1,42,3,11,hi);
          glow(x,47,14,hi+"66");
        }
        P(iron,14,25,36,8,58,25);L(14,25,36,8,trim,2);L(36,8,58,25,lo,2);
        D(36,17,12,black);D(36,17,11,trim);D(36,17,9,wine);S(36,17,9,hi,red);
        for(let j=0;j<3;j++)E(11-j*4,72+j*3,50+j*8,5,steel,trim,iron);
      }else{
        E(11,48,50,30,wine,trim,lo);
        E(13,40,46,14,red,hi,lo);E(10,46,52,12,red,trim,lo);
        for(const y of [48,51,62,67,72])R(13,y,46,2,y<55?"#ff7942":"#a6342e");
        for(const x of [14,51]){
          E(x,41,7,36,trim,hi,lo);
          for(let y=46;y<76;y+=9)R(x+2,y,2,2,iron);
        }
        E(10,54,52,6,trim,hi,lo);E(10,73,52,5,lo,trim,iron);
        if(open){R(12,55,48,2,white);glow(36,55,35,"#ffbf38aa")}
      }
      const y=gate?49:58;
      D(36,y,10,black);D(36,y,9,trim);D(36,y,7,open?red:iron);
      if(open)S(36,y,8,white,sun);
      else{D(36,y-3,4,hi);D(36,y-3,2,iron);E(30,y-2,13,9,trim,hi,steel);R(35,y,3,4,black)}
    });
  }
  function drawBeacon(g,gate,open,t){
    g.drawImage(beacon(gate,open),-54,-96,108,126);
    if(!open)return;
    for(let j=0;j<9;j++){
      const a=t*.95+j*tau/9,x=Math.round(54*Math.cos(a)),y=Math.round(23*Math.sin(a)-((t*24+13*j)%58));
      g.fillStyle=sun;g.fillRect(x-3,y,7,2);g.fillRect(x,y-3,2,8);
    }
  }
  function mark(g,e){
    const badge=stamp("unit"+e.unit,21,17,({disk:D,rect:R,line:L,poly:P})=>{
      const color=["#ff7851","#ee9dff","#6ceaff"][e.unit];
      P(black,0,1,20,1,20,10,10,17,0,10);
      P(color,2,2,18,2,18,9,10,15,2,9);
      P(iron,4,3,16,3,16,8,10,13,4,8);
      if(e.unit===0){L(6,9,10,4,white,2);L(10,4,14,9,white,2)}
      if(e.unit===1){D(10,7,4,white);D(10,7,3,iron);D(10,7,1,color)}
      if(e.unit===2){R(6,6,9,3,white);R(9,3,3,9,white)}
    });
    const x=Math.round(e.x),y=Math.round(e.y-e.type.size*2-17);
    g.drawImage(badge,x-10,y);
    if(e.sentry){
      g.fillStyle=black;g.fillRect(x-28,y-7,56,7);
      g.fillStyle=sun;g.fillRect(x-26,y-5,Math.round(52*Math.max(0,e.hp/e.maxHp)),3);
    }
  }

  // Panoramic frieze above the route. Back to front, with a reflected sunset.
  function sky(canvas){
    const {g,rect:R,disk:D,poly:P,line:L,star:S,glow}=brush(canvas),rand=rng(413);
    const gradient=g.createLinearGradient(0,0,0,96);
    ["#111935","#352753","#843254","#e75143","#ffc069"].forEach((v,i)=>gradient.addColorStop(i/4,v));
    R(0,0,640,128,gradient);
    for(let k=0;k<160;k++)R(rand(640),rand(49),1,1,k%3?"#ffdbc881":white);
    glow(405,61,115,"#ff9746c9");D(405,61,38,sun);D(405,59,35,"#fff3b1");
    for(let k=0;k<31;k++){
      const x=rand(680)-50,y=rand(65)+5,len=rand(107)+26;
      for(let j=0;j<7;j++)R(x+rand(len/2),y+rand(5),rand(len/2)+8,1,y>40?"#ef795f9c":"#af526965");
      R(x+8,y+5,len/2,1,"#ffb3766f");
    }
    for(let k=0;k<2;k++)for(let x=0;x<640;x+=9){
      const y=78+10*k-rand(15),color=k?"#613050":"#a44750";
      R(x,y,9,110-y,color);
      if(rand(3)===0){R(x,y-11,5,15,color);R(x+2,y-18,1,10,color)}
      for(let j=0;j<4;j++)R(x+rand(7),y+rand(12)+1,1,2,gold);
    }
    function tower(x,y,r,dome){
      const wall="#361f3a",roof="#692939",lit="#be4a3d";
      R(x-r,y,2*r+1,108-y,black);R(x-r+2,y,r+3,108-y,wall);
      R(x+r-2,y,2,107-y,lit);
      if(dome){
        D(x,y-8,r+1,roof,r-1);
        P(roof,x-r,y-11,x,y-r-17,x+r,y-11);
        for(let j=0;j<4;j++)L(x-r+1+j*4,y-9,x+j*2-2,y-r-8,j===3?gold:lit,2);
        R(x,y-r-21,1,9,sun);D(x,y-r-19,1,sun);
      }else{
        P(black,x-r-2,y,x,y-r*2-4,x+r+2,y);
        P(roof,x,y-r*2-2,x+r,y,x+2,y);
        L(x+1,y-r*2,x+r+1,y-1,gold);
        R(x,y-r*2-12,1,10,gold);S(x,y-r*2-11,5,sun,red);
      }
      R(x-r-2,y,2*r+5,5,black);R(x-r-2,y,2*r+5,1,gold);
      R(x-r-1,y+3,2*r+3,1,lit);
      for(let j=-1;j<=1;j++){
        const u=x+j*Math.floor(r*.5);R(u-1,y+8,3,10,black);R(u,y+9,1,8,gold);
      }
      if(r>=11&&!dome){
        D(x,y+26,10,black);D(x,y+26,8,gold);D(x,y+26,7,iron);
        L(x,y+26,x-4,y+22,white);L(x,y+26,x+5,y+23,white);
        for(let j=-1;j<=1;j++)R(x+6*j,y+39,2,11,red);
      }
    }
    for(const x of [5,36,58,181,215,278,496,523,614]){
      const y=rand(24)+47;
      R(x,y,8,55,iron);R(x+6,y,2,55,brass);R(x-1,y,10,2,black);
      for(let j=1;j<4;j++)R(x,y+6*j,7,2,red);
      for(let j=0;j<13;j++)D(x+4+j*3,y-j*2,3+rand(6),"#2b1b3578",3+rand(4));
    }
    for(const args of [[75,67,8,1],[102,51,12,0],[130,61,9,1],[153,80,7,0],[250,74,7,0],[314,61,11,1],[340,77,7,1],[453,71,9,0],[477,53,11,0],[543,62,10,1],[570,45,13,0],[597,66,9,1]])tower(...args);
    for(const x of [21,166,290,509,625]){
      R(x,44,2,61,black);P(red,x,47,x-13,46,x-33,38,x-24,49,x-32,55,x-12,61,x,60);
      L(x-27,53,x-8,58,"#ff7951");S(x-7,53,5,sun,gold);
    }
    R(0,95,640,13,black);
    for(let x=0;x<640;x+=6){R(x,91,4,6,black);R(x,99,4,1,brass);if(rand(4)===0)R(x,102,2,4,gold)}
    R(0,108,640,20,"#231a36");
    for(let j=0;j<600;j++){
      const x=rand(640);
      R(x,108+rand(20),rand(14)+1,1,Math.abs(x-405)<rand(60)?gold:j%3?"#4d2845":"#893345");
    }
    canvas.dataset.ready="1";
  }
  // Telegraph bounds and their timing bars are drawn separately by drawSector.
  function detail(g,i,a,t,delay,side){
    const x=Math.round(a.x),y=Math.round(a.y);
    if(i===1||i===7){
      const rail=stamp("express"+i,96,40,({rect:R,edge:E,star:S,disk:D})=>{
        const paint=i===1?wine:"#41564d";
        E(0,15,96,10,iron,steel);E(3,1,90,38,paint,silver,black);
        for(let j=0;j<2;j++){
          const v=j*25+4;R(6,v+3,84,2,gold);
          for(let u=9;u<88;u+=10){E(u,v,8,7,steel,iron,black);R(u+2,v+2,4,3,sun)}
        }
        E(7,10,82,20,steel,silver,black);
        for(const u of [11,66]){
          E(u,12,18,16,iron,steel,black);
          for(let k=0;k<5;k++)R(u+2,14+k*2,14,1,steel);
        }
        D(48,20,12,black);D(48,20,11,brass);D(48,20,9,paint);S(48,20,9,sun,red);
      });
      g.save();g.translate(x,y);g.rotate((a.dir||1)*Math.PI/2);
      const length=a.h;
      if(t>=delay){
        const front=Math.round(expressFront(t));
        for(let j=1;j<=3;j++)g.drawImage(rail,front-192*j,-40,192,80);
        g.fillStyle=sun;
        for(const v of [-25,19])g.fillRect(front-8,v,7,6);
      }else{
        g.fillStyle="#ff66352b";g.fillRect(-length,-40,length*2,80);
        g.fillStyle="#ff805a";
        for(const k of [-40,38])g.fillRect(-length,k,length*2,2);
        g.fillStyle="#ffcd73";
        for(let j=-9;j<=9;j++)for(let k=-4;k<=4;k++)g.fillRect(j*96+Math.round(96*(t%1))-Math.abs(k)*4,4*k,7,4);
      }
      g.restore();return;
    }
    if(i===6||i===13){
      g.fillStyle=i===6?"#9afaffb0":"#d3f8ffab";
      for(let k=0;k<60;k++){
        const b=k*2.4-t*3,d=k*2.6;
        const u=i===6?Math.cos(b)*d:((k*43+t*side*230)%720+720)%720-360;
        const v=i===6?Math.sin(b)*d:k*6-180;
        g.fillRect(x+Math.round(u),y+Math.round(v),i===6?4:5+k%20,2);
      }
      return;
    }
    if(i===9||i===14)return;
    const glyph=stamp("field"+i,40,40,({g:c,rect:R,disk:D,poly:P,line:L,star:S,edge:E,glow})=>{
      if(i===0){
        E(11,4,18,11,black,silver,steel);E(2,10,36,25,"#28745a",white,iron);
        E(1,13,38,8,"#399765",sun,iron);
        D(20,22,11,iron);D(20,22,10,"#177450");R(17,14,6,16,white);R(12,19,16,6,white);
      }else if(i===10){
        glow(20,20,20,"#f0cb3380");S(20,21,20,white,gold);S(20,21,15,"#ff5448",wine);
      }else if(i===3){
        for(let j=-2;j<=2;j++){
          const u=j*7+20,v=Math.abs(j)*5+5;
          P(steel,u-5,32,u+3,v,u+4,32);P("#60daff",u-4,32,u+3,v,u,32);
          L(u-3,29,u+3,v,white);
        }
      }else if(i===12){
        P(white,16,13,24,13,24,30,20,39,16,30);P("#8db5ff",20,13,24,13,24,30,20,39);
        E(17,1,6,14,wine,sun);E(8,10,24,6,brass,sun);S(20,13,6);
      }else if(i===15){
        for(let k=0;k<3;k++)for(let j=-5;j<=5;j++){
          const angle=tau*k/3+j*.15;L(20+Math.cos(angle)*7,20+Math.sin(angle)*7,20+Math.cos(angle)*16,20+Math.sin(angle)*16,gold,2);
        }
        D(20,20,4,white);
      }else{
        const art=crest(i);
        // Cut out just the central pictogram.
        c.save();c.beginPath();c.arc(20,20,20,0,tau);c.clip();c.drawImage(art,-12,-12);c.restore();
      }
    });
    const reward=i===0||i===5||i===10;
    const r=reward?29:i===12?19:22;
    g.drawImage(glyph,x-r,y-r+(reward?Math.round(3*Math.sin(t*4)):0),2*r,2*r);
  }

  function ore(i){
    return stamp("ore"+i,32,32,({poly:P,line:L,star:S,edge:E,disk:D,glow})=>{
      const c=[silver,"#59ecff","#ff863e","#c394ff"][i];
      glow(16,16,16,c+"66");
      if(!i){
        for(const y of [16,7]){
          P(black,2,y+5,10,y,28,y,31,y+8,21,y+13,2,y+13);
          P(steel,4,y+6,20,y+6,28,y+2,29,y+7,20,y+11,4,y+11);
          P(c,4,y+6,11,y+1,28,y+1,20,y+6);L(6,y+6,19,y+6,white);
        }
        S(14,16,5);
      }else if(i===1){
        P(black,3,13,16,1,29,12,16,31);P(c,5,13,16,3,27,12,16,29);
        P("#326fbd",16,3,27,12,16,29);L(5,13,26,12,white);L(7,11,16,4,white,2);
      }else if(i===2){
        P(red,3,18,8,8,10,14,19,1,20,12,26,8,28,22,17,31,7,27);
        P(c,7,20,18,6,16,19,23,15,23,24,15,29);P(sun,12,24,17,17,19,25,15,29);
      }else{
        D(16,16,13,black);D(16,16,12,gold);D(16,16,10,iron);
        P(c,9,18,20,2,17,14,25,14,11,30,15,18);L(11,17,19,6,white);
      }
    });
  }
  function site(g,s){
    const art=stamp("site"+s.k,56,60,({rect:R,disk:D,edge:E,star:S,line:L,glow,g:b})=>{
      D(28,53,27,"#091224bd",6);E(3,45,50,10,steel,silver,iron);
      E(9,39,38,10,iron,gold,brass);
      if(s.k===0){
        for(const x of [11,44]){L(x,41,27,6,black,4);L(x,41,27,6,silver,2)}
        for(let j=0;j<3;j++)L(17,21+j*6,38,21+j*6,gold,2);
      }else if(s.k===1){
        for(const d of [-1,1]){L(27-18*d,6,27+18*d,44,black,5);L(27-18*d,6,27+18*d,44,silver,3)}
      }else E(19,9,18,34,wine);
      D(28,23,17,black);D(28,23,16,gold);D(28,23,14,iron);
      b.drawImage(ore(s.k+1),14,9,28,28);
      for(const x of [9,43]){R(x,47,5,4,"#7cffff");glow(x,49,12,"#42efff98")}
    });
    g.save();g.translate(s.x,s.y);
    const radius=[104,145,54][s.k];
    g.fillStyle="#2ddcec13";g.beginPath();g.arc(0,0,radius,0,tau);g.fill();
    for(let j=0;j<48;j++){
      const a=tau*j/48;g.fillStyle=j/48<s.progress/(s.k===1?5:3)?sun:"#61e9ffaf";
      g.fillRect(Math.round(radius*Math.cos(a))-2,Math.round(radius*Math.sin(a))-2,5,5);
    }
    g.drawImage(art,-34,-62,68,73);g.restore();
  }
  function arrow(g,p,target,kind,radius){
    const a=Math.atan2(target.y-p.y,target.x-p.x);
    const img=stamp("arrow"+kind,42,34,({poly:P,line:L,star:S})=>{
      const col=["#ff5541",sun,"#48efff",silver][kind];
      P(black,0,7,17,10,12,0,41,17,12,34,17,24,0,27,6,17);
      P(col,4,10,22,13,18,5,37,17,18,29,22,21,4,24,9,17);
      P(["#ad182a",brass,"#1d6cbd",steel][kind],9,17,36,17,19,28,22,20,5,23);
      L(19,6,35,16,white,2);S(16,17,7,white,black);
    });
    g.save();g.imageSmoothingEnabled=false;
    g.translate(Math.round(p.x+radius*Math.cos(a)),Math.round(p.y+radius*Math.sin(a)));
    g.rotate(a);g.drawImage(img,-21,-17);g.restore();
  }
  return {stamp,arrow,site,ore:i=>copy(ore(i)),detail,floor,badge:i=>copy(crest(i)),relic:i=>copy(relic(i)),mark,drawBeacon,sky};
})();
