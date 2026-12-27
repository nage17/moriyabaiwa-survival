"use strict";
// Extra attacks for every boss without a theme song of its own. They run beside
// the boss's older moves. Every shape warns on the floor before it can hurt.
const bossArts=(()=>{
  const {PI,cos,sin,atan2,hypot,random,floor,round,max,min}=Math,tau=PI*2;
  const pick=n=>floor(random()*n);
  // One character is one pixel: k outline, a main, b light, c dark, r accent.
  const maps={
    snow:["..kkkk..",".kbbaak.","kbbaaaak","kbaaaaak","kaaaaack","kaaaacck",".kaacck.","..kkkk.."],
    tack:["...kk...","..kbbk..","...kk...","...bk...",".kkkkkk.","kabbaaak","kaaaacck",".kkkkkk."],
    grain:["......kk","....kkbk","..kkbbak",".kbbaaak",".kbaaak.","kbaaak..","kaakk...","kkk....."],
    stone:["..kkkk..",".kbbaak.","kbbaaack","kbaaaack","kaaaccck","kaacccck",".kccck..","..kkk..."],
    star:["...kk...","...kbk..","kkkbakkk","kbbaaaak",".kbaaak.",".kaaaak.","kaakkaak","kkk..kkk"],
    eye:["..kkkk..",".kbbbbk.","kbbkkbbk","kbkrrkbk","kbkrrkbk","kbbkkbbk",".kbbbbk.","..kkkk.."],
    crown:["k..kk..k","kk.kk.kk","kakaakak","kaaaaaak","karaarak","kaaaaaak","kcccccck","kkkkkkkk"],
    shell:["....kkk.","..kkbbak",".kbbbaak","kbaaaaak","kbaaaaak",".kaaccak","..kkccak","....kkk."],
    drop:["...kk...","..kbk...","..kbak..",".kbaaak.","kbaaaack","kaaaaack",".kaacck.","..kkkk.."],
    clove:["....k...","...kbk..","..kbak..",".kbbaak.",".kbaaak.","kbbaaack","kbaaacck",".kkkkkk."],
    feather:["......kk","....kkbk","...kbbak","..kbbak.",".kbaak..",".kaakk..","kckk....","kk......"],
    weed:[".kk..kk.","kbak.kak",".kbaakk.","..kaak..",".kkaabk.","kaakkbak","kak..kak",".k....k."],
    coin:["..kkkk..",".kbbaak.","kbakkaak","kbkaakak","kakaakck","kaakkack",".kaacck.","..kkkk.."],
    book:["kkkkkkkk","kbbkbbbk","kbakbaak","kbbkbbbk","kbakbaak","kbbkbbbk","kccccccc","kkkkkkkk"],
    letter:["kkkkkkkk","kkbbbbkk","kbkbbkbk","kbbkkbbk","kbbbbbbk","kbbbbbbk","kaaaaaak","kkkkkkkk"]
  };
  const sprites=new Map();
  function sprite(name,main,light,dark,accent="#e33a3a"){
    const key=name+main;
    let tile=sprites.get(key);
    if(tile)return tile;
    tile=document.createElement("canvas");tile.width=tile.height=8;
    const g=tile.getContext("2d"),inks={k:"#160d18",a:main,b:light,c:dark,r:accent};
    maps[name].forEach((row,y)=>{for(let x=0;x<8;x++)if(inks[row[x]]){g.fillStyle=inks[row[x]];g.fillRect(x,y,1,1)}});
    sprites.set(key,tile);return tile;
  }
  // [main, light, dark, blast palette, sprite]
  const looks={
    winter:["#8fe4ff","#f4fdff","#3f86c9","frost","snow"],
    dragon:["#e06bff","#ffe0ff","#6d2a9c","red","tack"],
    trinity:["#ffb648","#fff0b8","#a8541c","brass","stone"],
    indica:["#f3e7bf","#fffdf0","#b39a5c","bell","grain"],
    myth:["#a77bff","#e9dcff","#4b2c8f","sound","eye"],
    master:["#ff8a5a","#ffe3c2","#a23a22","fire","letter"],
    sovereign:["#ffce4a","#fff6c8","#b3202c","red","crown"],
    rocks:["#a8b6c4","#eaf4ff","#566274","brass","stone"],
    legend:["#ff5a4a","#ffe6a4","#8a1630","red","star"],
    hydra:["#9df05c","#efffc4","#3f7d28","mint","drop"],
    tank:["#ff9a3d","#ffe7a6","#8d3d18","fire","shell"],
    fusion:["#c58cff","#f3e2ff","#5b2c99","sound","star"],
    intelli:["#76ebe6","#eaffff","#227a86","sound","book"],
    garlic:["#d9f7a0","#fbfff0","#74993c","mint","clove"],
    warden0:["#4fd6a0","#d4ffe9","#1c6f5c","sound","weed"],
    warden1:["#ff6a4a","#ffe2b0","#94222c","fire","feather"],
    warden4:["#ffe06a","#fffbe0","#b3802a","bell","coin"]
  };
  // The last entry of each list joins once the boss is worn down.
  const arts={
    winter:[
      ["雪合戦、一人二役",c=>{
        // The boss and its reflection across the hero throw in turn.
        for(let i=0;i<(c.hot?5:4);i++){
          const s=i%2?-1:1,x=c.p.x+s*(c.e.x-c.p.x),y=c.p.y+s*(c.e.y-c.p.y);
          const far=c.point(c.p,atan2(y-c.p.y,x-c.p.x),max(230,min(330,hypot(x-c.p.x,y-c.p.y))));
          for(let j=-2;j<=2;j++)c.shot(far.x,far.y,atan2(c.p.y-far.y,c.p.x-far.x)+j*.23,255,.7+i*.5,{r:11});
        }
      }],
      ["露天風呂、外は零下",c=>c.shelter(1.75,c.hot?88:104,24)],
      ["全国的に初滑り",c=>{
        for(let i=0;i<9;i++)c.lane(c.a+PI/2,(i-4)*92,.8+(i%2?.62:0),24,{march:1});
      }]
    ],
    dragon:[
      ["既読無視",c=>{for(let i=0;i<(c.hot?9:7);i++)c.disc(c.p.x,c.p.y,62,.75+i*.3,{follow:.72})}],
      ["上履きに画鋲",c=>{
        for(let i=0;i<(c.hot?22:16);i++){const q=c.near(70,330);c.disc(i?q.x:c.p.x,i?q.y:c.p.y,25,.85+(i%4)*.12,{life:2.8,art:"tack",dmg:12})}
      }],
      ["全員に聞こえる独り言",c=>{for(let i=0;i<4;i++)c.ring(c.e.x,c.e.y,.7+i*.62,{gap:c.a+(i%2?.55:-.55),wide:.5,speed:300})}]
    ],
    trinity:[
      ["三者三様",c=>{for(let i=0;i<3;i++)c.beam(c.e.x,c.e.y,c.a+PI/3+i*tau/3,620,19,.9,{life:2.1,spin:c.hot?.82:.62})}],
      ["満場一致",c=>{
        const {x,y}=c.p;
        for(let i=0;i<3;i++){const q=c.point(c.p,c.a+i*tau/3,150);c.disc(q.x,q.y,86,.8+i*.18)}
        c.disc(x,y,118,1.75);
        if(c.hot)c.ring(x,y,1.9,{gap:c.a+PI,wide:.7,speed:280});
      }],
      ["多数決、少数意見は尊重",c=>{
        // Three parties meet near the hero. Only the smallest one is spared.
        const q=c.point(c.p,c.a+PI,70);
        for(let n=0;n<2;n++){const free=pick(3);for(let i=0;i<3;i++)if(i!==free)c.wedge(q.x,q.y,c.a+i*tau/3+n*.5,PI/3,640,1.2+n*1.35)}
      }]
    ],
    indica:[
      ["長粒種",c=>{for(let i=0;i<(c.hot?18:13);i++){const q=i%4?c.near(20,240):c.p;c.stroke(q.x,q.y,random()*PI,80,14,.75+i*.13)}}],
      ["パラリと仕上がる",c=>{
        const n=c.hot?44:32;
        for(let i=0;i<n;i++)c.shot(c.e.x,c.e.y,c.a+i*2.4,170+(i%4)*32,.6+i*.045,{r:9,art:"grain"});
      }],
      ["国際米相場",c=>{
        // A bar chart that climbs, then crashes on the far right.
        const heights=[150,210,180,290,350,430,560];
        heights.forEach((h,i)=>c.beam(c.p.x-270+i*90,c.p.y+250,-PI/2,h,33,.75+i*.2,{life:.3}));
        c.beam(c.p.x+330,c.p.y-280,PI/2,560,38,2.35,{life:.4});
      }]
    ],
    myth:[
      ["深き者の点呼",c=>{
        const n=c.hot?10:8;
        for(let i=0;i<n;i++){const a=c.a+i*3*tau/n,q=c.point(c.p,a,270);c.beam(q.x,q.y,a+PI+.05*(i%2?1:-1),310,17,.8+i*.16,{life:.28})}
      }],
      ["名状しがたい宿題",c=>{for(let i=0;i<(c.hot?20:15);i++){const q=c.point(c.p,c.a+i*.78,i*15);c.disc(q.x,q.y,42,.75+i*.085)}}],
      ["星辰、そろう",c=>{
        const v=[0,1,2,3,4].map(i=>c.point(c.p,-PI/2+i*tau/5,265));
        for(let i=0;i<5;i++){const p=v[i],q=v[(i+2)%5];c.beam(p.x,p.y,atan2(q.y-p.y,q.x-p.x),hypot(q.x-p.x,q.y-p.y),16,1+i*.12,{life:.95-i*.12})}
        c.disc(c.p.x,c.p.y,82,2.45);
      }]
    ],
    master:[
      ["んにゅ三段跳び",c=>{for(let i=0;i<(c.hot?4:3);i++)c.disc(c.p.x,c.p.y,62+i*18,.85+i*.66,{follow:.74})}],
      ["免許皆伝（有料）",c=>{
        for(let n=0;n<(c.hot?3:2);n++)for(let i=0;i<2;i++)c.lane(n*PI/4+i*PI/2+(n===2?PI/8:0),0,.8+n*.62,23,{follow:.6});
      }],
      ["弟子一同、敬礼",c=>{
        for(let n=0;n<2;n++){const g=pick(16);for(let i=0;i<16;i++){if((i-g+16)%16<3)continue;const q=c.point(c.p,i*tau/16,330);c.shot(q.x,q.y,i*tau/16+PI,190,.8+n*.95,{r:13})}}
      }]
    ],
    sovereign:[
      ["勅令、全員起立",c=>{for(let i=0;i<(c.hot?14:10);i++)c.beam(c.p.x+(i-(c.hot?7:5))*76,c.p.y+300,-PI/2,600,21,.8+(i%3)*.4,{life:.3})}],
      ["赤い絨毯は血圧に悪い",c=>{
        c.beam(c.e.x,c.e.y,c.a,900,58,.95,{life:.45});
        for(const s of [-1,1])for(let i=0;i<3;i++)c.beam(c.e.x,c.e.y,c.a+s*(.36+i*.32),900,22,1.5+i*.24,{life:.3});
      }],
      ["戴冠式、来賓なし",c=>{for(let i=0;i<3;i++)c.ring(c.p.x,c.p.y,.8+i*.85,{gap:c.a+i*2.1,wide:.52,speed:-235,from:360,life:1.6})}]
    ],
    rocks:[
      ["石橋を叩いて割る",c=>{
        for(const s of c.hot?[-1,1]:[1])for(let i=0;i<10;i++){const q=c.point(c.p,c.a+s*.5,-250+i*56);c.disc(q.x,q.y,43,.75+i*.13+(s<0?.5:0))}
      }],
      ["転がる兄、転がす弟",c=>{
        for(let i=0;i<(c.hot?8:6);i++){const s=i%2?1:-1,y=c.p.y+(i-(c.hot?4:3))*74;c.shot(c.p.x+s*400,y,s>0?PI:0,285,.8+i*.17,{r:24,size:6,life:2.9})}
      }],
      ["河原で三日",c=>{
        for(let n=0;n<2;n++)for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++)if((i+j+n)%2===0)c.disc(c.p.x+i*88,c.p.y+j*88,45,.95+n*.85);
      }]
    ],
    legend:[
      ["一騎、当たり千",c=>{for(let i=0;i<(c.hot?7:5);i++)c.lane(c.a+i*2.4,0,.7+i*.3,17,{follow:.55,dmg:12})}],
      ["名乗りは最後まで聞け",c=>{for(let i=0;i<(c.hot?4:3);i++)c.ring(c.e.x,c.e.y,.7+i*.5,{gap:c.a+(i%2?.48:-.48),wide:.46,speed:340,dmg:12})}],
      ["伝説、諸説あり",c=>{for(let i=0;i<16;i++){const q=i%3?c.near(40,280):c.p;c.disc(q.x,q.y,50,.72+i*.11,{dmg:12})}}]
    ],
    hydra:[
      ["九枚舌",c=>{for(let i=0;i<9;i++)c.beam(c.e.x,c.e.y,c.a+(i%2?1:-1)*floor((i+1)/2)*.27,820,17,.75+i*(c.hot?.11:.15),{life:.3})}],
      ["星に優しくない雨",c=>{for(let i=0;i<(c.hot?18:13);i++){const q=i%5?c.near(30,310):c.p;c.disc(q.x,q.y,46,.8+i*.1,{life:1.9,art:"pool",dmg:12})}}],
      ["首、足りてる？",c=>{
        for(let i=0;i<6;i++){const q=c.point(c.p,c.a+i*tau/6,310);for(let j=-1;j<=1;j++)c.shot(q.x,q.y,c.a+i*tau/6+PI+j*.36,215,.8+(i%2)*.7,{r:11})}
      }]
    ],
    tank:[
      ["縦列駐車、一発勝負",c=>{
        for(let i=0;i<(c.hot?9:7);i++){const q=c.point(c.p,c.a,-90*((c.hot?4:3)-i));c.stroke(q.x,q.y,c.a+PI/2,130,34,.8+(i%2)*.6+i*.04)}
      }],
      ["二人乗り、二方向",c=>{
        for(let i=0;i<(c.hot?16:12);i++)for(const s of [-1,1])c.shot(c.e.x+s*58*cos(c.a+PI/2),c.e.y+s*58*sin(c.a+PI/2),c.a+s*(.85-i*.12),300,.6+i*.1,{r:9});
      }],
      ["車検切れ",c=>{
        for(let i=0;i<4;i++)c.beam(c.e.x,c.e.y,c.a+PI/4+i*PI/2,560,18,.9,{life:2.2,spin:.72});
        for(let i=0;i<8;i++){const q=c.near(110,260);c.disc(q.x,q.y,46,1.1+i*.2)}
      }]
    ],
    fusion:[
      ["会議は踊る、龍は泳ぐ",c=>{for(let i=0;i<6;i++)c.lane(c.a+.5*i,(i%3-1)*60,.8+i*.27,24)}],
      ["三つ巴の残業",c=>{for(let i=0;i<(c.hot?45:33);i++)c.shot(c.e.x,c.e.y,c.a+PI/3+(i%3)*tau/3+floor(i/3)*.2,240,.7+floor(i/3)*.1,{r:12})}],
      ["鱗一枚につき一生",c=>{for(let i=0;i<18;i++){const q=c.point(c.p,c.a+i*tau/9,i<9?195:95);c.disc(q.x,q.y,55,i<9?.85:1.55)}c.disc(c.p.x,c.p.y,70,2.2)}]
    ],
    intelli:[
      ["途中式も書け",c=>{
        let q=c.point(c.p,c.a+PI,230);
        for(let i=0;i<(c.hot?8:6);i++){
          const goal=i%2?c.near(120,240):c.point(c.p,random()*tau,40),a=atan2(goal.y-q.y,goal.x-q.x),n=c.point(goal,a,110);
          c.beam(q.x,q.y,a,hypot(n.x-q.x,n.y-q.y),19,.8+i*.3,{life:.3});q=n;
        }
      }],
      ["次のうち正しいものを選べ",c=>{
        // Four quarters, one right answer. Two questions once enraged.
        const q=c.point(c.p,c.a+.6,45);
        for(let n=0;n<(c.hot?2:1);n++){const right=pick(4);
          for(let i=0;i<4;i++)c.wedge(q.x,q.y,PI/4+i*PI/2,PI/4,520,1.55+n*1.75,{mark:"アイウエ"[i],free:i===right,show:n*1.75})}
      }],
      ["部分点なし",c=>{for(let i=0;i<4;i++)c.ring(i%2?c.p.x:c.e.x,i%2?c.p.y:c.e.y,.85+i*.75,{gap:c.a+(pick(3)-1)*.45,wide:.45,speed:i%2?-230:290,from:i%2?350:0,life:1.65})}]
    ],
    garlic:[
      ["翌日の面接",c=>{for(let i=0;i<(c.hot?8:6);i++)c.shot(c.e.x,c.e.y,c.a+i*tau/(c.hot?8:6),165,.6+(i%2)*.35,{r:22,size:5,home:1.15,life:3.4,art:"cloud"})}],
      ["ニンニク増し増し",c=>{for(let i=0;i<4;i++){const q=i?c.near(90,210):c.p;for(let j=0;j<(c.hot?4:3);j++)c.disc(q.x,q.y,36+j*26,.7+i*.42+j*.34)}}],
      ["万国の臭気よ、団結せよ",c=>{
        for(let n=0;n<3;n++){const g=random()*tau;for(let i=0;i<14;i++){const a=g+i*tau/16,q=c.point(c.p,a,320);c.shot(q.x,q.y,a+PI,205,.75+n*.7,{r:13})}}
      }]
    ],
    warden0:[
      ["三度目の正直、潮位上昇",c=>{
        const s=pick(2)?1:-1;
        for(let n=0;n<(c.hot?3:2);n++){const free=2+pick(8);for(let i=0;i<13;i++)if(i<free||i>free+1)c.shot(c.p.x+s*350,c.p.y+(i-6)*54,s>0?PI:0,205,.8+n*1.05,{r:19,size:5,life:3.2,art:"drop"})}
      }],
      ["判定は、いつもE",c=>{
        const {x,y}=c.p;
        c.beam(x-120,y-175,PI/2,350,26,.95,{life:.5});
        for(let i=0;i<3;i++)c.beam(x-120,y-150+i*150,0,290,26,1.15+i*.2,{life:.5});
        if(c.hot)for(let i=0;i<3;i++)c.disc(x+60-i*10,y-75+i*150-(i===2?75:0),50,2.2);
      }],
      ["もずく、からむ",c=>{for(let i=0;i<14;i++)c.shot(c.e.x,c.e.y,c.a+(i-7)*.4,200,.6+(i%2)*.55,{r:12,bend:[1.15,0,-1.15][i%3],life:3})}]
    ],
    warden1:[
      ["片翼の羽根占い",c=>{for(let i=0;i<(c.hot?34:24);i++)c.shot(c.p.x-330+random()*560,c.p.y-340-random()*40,PI/2-.38,265,.6+i*.075,{r:10,life:2.7})}],
      ["右か、左か",c=>{
        // Half the room, then the other half. Moving across once is enough.
        const first=pick(2)?1:-1;
        for(let n=0;n<(c.hot?3:2);n++)c.beam(c.p.x+first*(n%2?-1:1)*256,c.p.y-430,PI/2,860,258,1.2+n*.95,{life:.25,dmg:19});
      }],
      ["爆発の平等な分配",c=>{for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++)c.disc(c.p.x+i*104,c.p.y+j*104,42,.85+((i+3)*2+j+2)%4*.42)}]
    ],
    warden4:[
      ["お布施は、お気持ちで",c=>{for(let i=0;i<(c.hot?24:17);i++){const q=i%4?c.near(20,290):c.p;c.disc(q.x,q.y,i%6===5?84:44,.75+i*.105,{art:"coin"})}}],
      ["八方、塞がりました",c=>{
        for(let n=0;n<2;n++)for(let i=0;i<8;i++){const a=i*tau/8+n*tau/16,q=c.point(c.p,a,155+n*-60);c.stroke(q.x,q.y,a+PI/2,120,17,.85+n*.75)}
        c.disc(c.p.x,c.p.y,72,2.45);
      }],
      ["輪廻は四周目から有料",c=>{for(let i=0;i<4;i++)c.ring(c.e.x,c.e.y,.7+i*.55,{gap:c.a+i*.7,wide:.5,speed:330})}]
    ]
  };

  function key(e){
    if(e.warden)return "warden"+e.idCrypt;
    return e.over?e.over+"Ex":e.role!=null?"fusion":e.type.skill;
  }
  function free(e){
    return e.hp>0&&e.type.boss|| e.hp>0&&e.warden;
  }
  // Bosses with their own music, scripted scenes and split bodies keep their old moves.
  function host(){
    if(run.op?.drill?.demo||run.guard||run.morph||run.release||run.intercept||run.finale||run.duelIntro>0||run.labIntro>0)return;
    if(run.wyrms?.merge!=null||run.exam?.question)return;
    const ok=e=>free(e)&&arts[key(e)]&&!e.air&&!e.dummy&&!e.split&&!e.detonated&&!e.railPush&&!(e.reveal>0)&&!(e.fuse>0)&&
      !["doom","split","break"].includes(e.cast?.kind);
    return run.enemies.find(e=>e.warden&&ok(e))||run.enemies.find(ok);
  }
  // One shape from a boss that times its own moves. See overlord.js.
  function add(host,k,x,y,delay,more){
    (run.arts??={wait:4,next:0,fx:[]}).fx.push({host,k,x,y,t:-delay,delay,life:.3,dmg:15,...k==="ring"?{w:13,from:0,life:1.9}:null,...more});
  }
  const clear=()=>{if(run.arts)run.arts.fx=[]};
  const worn=e=>e.enraged||e.hp<=e.maxHp*.5;
  function cast(state,e,p){
    const id=key(e),list=arts[id],hot=worn(e),count=hot?list.length:list.length-1;
    // The new move opens the second half, then all of them take turns.
    if(hot&&!state.hot){state.hot=true;state.next=list.length-1}
    const n=state.next++%count,[name,play]=list[hot?n%list.length:n];
    const base={host:id},a=atan2(p.y-e.y,p.x-e.x);
    const add=(k,x,y,delay,more)=>state.fx.push({...base,k,x,y,t:-delay,delay,life:.3,dmg:15,...more});
    const c={
      e,p:{x:p.x,y:p.y},a,hot,
      point:(q,b,d)=>({x:q.x+cos(b)*d,y:q.y+sin(b)*d}),
      near:(from,to)=>c.point(c.p,random()*tau,from+random()*(to-from)),
      disc:(x,y,r,delay,more)=>add("disc",x,y,delay,{r,...more}),
      beam:(x,y,b,len,r,delay,more)=>add("beam",x,y,delay,{a:b,len,r,dmg:17,...more}),
      stroke:(x,y,b,half,r,delay,more)=>add("beam",x-cos(b)*half,y-sin(b)*half,delay,{a:b,len:half*2,r,dmg:16,...more}),
      // A line across the whole field, pushed sideways from the hero.
      lane:(b,side,delay,r,more)=>add("beam",c.p.x-sin(b)*side-cos(b)*620,c.p.y+cos(b)*side-sin(b)*620,delay,{a:b,len:1240,r,dmg:16,mid:620,...more}),
      ring:(x,y,delay,more)=>add("ring",x,y,delay,{w:13,from:0,life:1.9,...more}),
      wedge:(x,y,b,half,r,delay,more)=>add("wedge",x,y,delay,{a:b,half,r,dmg:20,...more}),
      shot:(x,y,b,v,delay,more)=>add("shot",x,y,delay,{a:b,v,r:11,life:2.6,dmg:14,...more}),
      shelter:(delay,r,dmg)=>{
        const q=c.near(110,190);add("safe",q.x,q.y,delay,{r,dmg,life:.3});
        for(let i=0;i<(hot?10:6);i++){const v=c.near(60,300);if(hypot(v.x-q.x,v.y-q.y)>r+55)c.disc(v.x,v.y,46,.8+i*.1,{dmg:12})}
      }
    };
    play(c);
    announce(name,1.1);
    sample("rail",.12,.2,.8);
  }
  function touch(f,h){
    const x=h.x-f.x,y=h.y-f.y,d=hypot(x,y);
    if(f.k==="disc"||f.k==="shot")return d<f.r+6;
    if(f.k==="safe")return d>f.r;
    if(f.k==="wedge")return d<f.r&&cos(atan2(y,x)-f.a)>cos(f.half);
    if(f.k==="ring")return Math.abs(d-reach(f))<f.w&&cos(atan2(y,x)-f.gap)<cos(f.wide);
    const along=clamp(x*cos(f.a)+y*sin(f.a),0,f.len);
    return hypot(x-cos(f.a)*along,y-sin(f.a)*along)<f.r+5;
  }
  const reach=f=>max(0,(f.from||(f.speed<0?360:0))+f.speed*max(0,f.t));
  function tick(dt){
    const state=run.arts??={wait:4,next:0,fx:[]},e=host(),p=leadHero();
    if(!e){
      if(state.fx.length&&!run.enemies.some(q=>free(q)&&arts[key(q)]))state.fx=[];
      return;
    }
    if(state.id!==key(e)){state.id=key(e);state.wait=4;state.next=0;state.hot=false;state.fx=[]}
    for(const f of state.fx){
      f.t+=dt;
      if(f.t<0){
        // Aimed marks follow the hero until they lock.
        if(f.follow&&-f.t>f.follow){f.x=p.x-(f.mid?cos(f.a)*f.mid:0);f.y=p.y-(f.mid?sin(f.a)*f.mid:0)}
        continue;
      }
      if(!f.live){f.live=true;if(f.k!=="shot"&&!(state.hush>run.t)){state.hush=run.t+.12;sample(f.k==="beam"?"cut":"boom",.1,.12,1.1)}}
      if(f.k==="shot"){
        if(f.home&&f.t<2.2){const turn=atan2(p.y-f.y,p.x-f.x)-f.a;f.a+=clamp(atan2(sin(turn),cos(turn)),-f.home*dt,f.home*dt)}
        if(f.bend)f.a+=f.bend*dt*max(0,1-f.t*.55);
        f.x+=cos(f.a)*f.v*dt;f.y+=sin(f.a)*f.v*dt;
      }
      if(f.spin)f.a+=f.spin*dt;
      if(f.free||f.t>=f.life)continue;
      for(const h of [run.player,run.partner]){
        if(!(h?.hp>0)||!touch(f,h))continue;
        const hit=hurt(f.dmg,f.host==="legend"?duelPower(e):undefined,h,true);
        if(hit&&f.k==="shot")f.t=f.life;
      }
    }
    state.fx=state.fx.filter(f=>f.t<f.life);
    if(p.hp<=0||p.bound>0||distance(e,p)>620||e.over&&overlord.busy(e)||run.ex&&e.type.skill==="hydra"&&e.action?.rays)return;
    if((state.wait-=dt)>0)return;
    const rank=run.op?.rank||3;
    state.wait=(worn(e)?6.1:7.6)*(1.14-.045*rank)*(e.over?.9:1);
    cast(state,e,p);
    // Give the hero room to read it. The older moves resume at once afterwards.
    if(e.warden){const d=underground().depth;d.cd=max(d.cd,.4)}
    else if(e.fire>=0)e.fire=max(e.fire,.5);
  }

  function mark(f,look){
    const u=clamp(1+f.t/min(f.delay,1.2),0,1),[main,light,dark]=look;
    return {u,main,light,dark};
  }
  function floorDisc(f,look){
    const {u,main,light}=mark(f,look),r=round(f.r);
    ctx.globalAlpha=.16+.16*u;ctx.fillStyle=main;ctx.beginPath();ctx.arc(f.x,f.y,r,0,tau);ctx.fill();
    ctx.globalAlpha=1;pixelRing(f.x,f.y,r,"#140a14",6);pixelRing(f.x,f.y,r,main,3);
    pixelRing(f.x,f.y,max(4,round(r*(1-u))),light,3);
  }
  function floorBeam(f,look){
    const {u,main,light}=mark(f,look);
    ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.a);
    ctx.globalAlpha=.14+.12*u;ctx.fillStyle=main;ctx.fillRect(0,-f.r,f.len,f.r*2);
    ctx.globalAlpha=.3;ctx.fillRect(0,-f.r*u,f.len,f.r*2*u);
    ctx.globalAlpha=.95;
    for(const s of [-1,1]){ctx.fillStyle="#140a14";ctx.fillRect(0,s*f.r-3,f.len,6);ctx.fillStyle=u>.75?light:main;ctx.fillRect(0,s*f.r-1,f.len,3)}
    ctx.restore();
  }
  function floorWedge(f,look){
    const {u,main,light}=mark(f,look),shown=f.t>-f.delay+(f.show||0);
    if(!shown)return;
    const near=-f.t<.62;
    ctx.save();ctx.translate(f.x,f.y);
    ctx.globalAlpha=f.t<0?(f.free&&near?.05:.12+.2*u):.45;ctx.fillStyle=f.free&&near?"#7dffb0":main;
    if(!f.free||f.t<0){ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,f.r,f.a-f.half,f.a+f.half);ctx.closePath();ctx.fill()}
    ctx.globalAlpha=1;
    for(const s of [-1,1])pixelLine(0,0,cos(f.a+s*f.half)*f.r,sin(f.a+s*f.half)*f.r,light,3);
    if(f.mark){
      // The answer turns green shortly before the strike.
      const x=cos(f.a)*110,y=sin(f.a)*110;
      plot(x,y,38,38,"#140a14");plot(x,y,32,32,near?(f.free?"#1f8a55":"#a3172e"):"#28475c");
      ctx.fillStyle="#fffbe2";ctx.font="bold 24px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.fillText(near?(f.free?"○":"×"):f.mark,round(x),round(y)+1);
    }
    ctx.restore();
  }
  function floorSafe(f,look){
    const {u,main,light}=mark(f,look),r=f.r;
    ctx.save();ctx.globalAlpha=f.t<0?.1+.22*u:.36;ctx.fillStyle=f.t<0?main:light;
    ctx.beginPath();ctx.arc(f.x,f.y,1300,0,tau);ctx.arc(f.x,f.y,r,0,tau,true);ctx.fill();
    ctx.globalAlpha=.4;ctx.fillStyle="#ff9d5c";ctx.beginPath();ctx.arc(f.x,f.y,r,0,tau);ctx.fill();ctx.globalAlpha=1;
    for(let i=0;i<14;i++){const a=i*tau/14;plot(f.x+cos(a)*r,f.y+sin(a)*r,19,15,"#140a14");plot(f.x+cos(a)*r,f.y+sin(a)*r,14,10,i%2?"#8f8a8a":"#c2b8ac")}
    // Steam, so the shelter reads as warm.
    for(let i=0;i<5;i++){const v=(run.t*.6+i*.2)%1;ctx.globalAlpha=.8*(1-v);plot(f.x+(i-2)*22+sin(run.t*4+i)*5,f.y+20-v*62,7,11,"#fff6e4")}
    ctx.globalAlpha=1;
    pixelRing(f.x,f.y,round(r+150*(1-u)),"#ffe7a0",3);
    ctx.restore();
  }
  function floorShot(f,look){
    if(f.t<-.65)return;
    const n=26+(f.t+.65)*50;
    pixelLine(f.x,f.y,f.x+cos(f.a)*n,f.y+sin(f.a)*n,look[0],3);
    pixelRing(f.x,f.y,f.r+4,look[1],2);
  }
  function seen(f,camera,w,h){
    const pad=f.k==="disc"?f.r:f.k==="shot"?60:1400;
    return Math.abs(f.x-camera.x)<w/2+pad&&Math.abs(f.y-camera.y)<h/2+pad;
  }
  function stampAt(tile,x,y,size,angle=0){
    ctx.save();ctx.translate(round(x),round(y));if(angle)ctx.rotate(angle);
    ctx.imageSmoothingEnabled=false;ctx.drawImage(tile,-size*4,-size*4,size*8,size*8);ctx.restore();
  }
  // Floor warnings go under everybody, live attacks above the friendly effects.
  function paint(live,camera,w,h){
    for(const f of run.arts.fx){
      if(!seen(f,camera,w,h))continue;
      const look=looks[f.host],on=f.t>=0,[main,light,dark,blast,art]=look;
      if(!live){
        if(f.k==="safe"||f.k==="wedge"){(f.k==="safe"?floorSafe:floorWedge)(f,look);continue}
        if(on||f.t<-1.25&&f.k!=="wedge"&&!f.early)continue;
        if(f.k==="disc")floorDisc(f,look);
        if(f.k==="beam")floorBeam(f,look);
        if(f.k==="shot")floorShot(f,look);
        if(f.k==="ring"){pixelRing(f.x,f.y,max(20,f.from),main,3);pixelRing(f.x+cos(f.gap)*max(20,f.from),f.y+sin(f.gap)*max(20,f.from),12,"#7dffb0",3)}
        continue;
      }
      if(!on)continue;
      const u=clamp(f.t/f.life,0,1),tile=sprite(art,main,light,dark);
      if(f.k==="disc"){
        if(f.art==="tack")stampAt(tile,f.x,f.y,5);
        else if(f.art==="pool"){
          for(let i=0;i<9;i++){const a=i*2.4,r=f.r*(.2+.7*((i*5)%9)/9),s=16+6*sin(run.t*5+i);plot(f.x+cos(a)*r,f.y+sin(a)*r,s+5,s,dark);plot(f.x+cos(a)*r,f.y+sin(a)*r,s,s-5,i%2?main:light)}
          pixelRing(f.x,f.y,round(f.r),main,3);
        }else{
          blastArt.draw(blast,f.x,f.y,f.r*1.1,u);
          stampAt(tile,f.x,f.y-34*sin(PI*u),f.r>70?6:4);
        }
      }else if(f.k==="shot"){
        if(f.art==="cloud"){
          for(let i=0;i<6;i++){const a=i*tau/6+f.t*2;plot(f.x+cos(a)*13,f.y+sin(a)*10,20,17,dark);plot(f.x+cos(a)*13,f.y+sin(a)*10-2,16,13,main)}
          stampAt(tile,f.x,f.y,3);
        }else{
          for(let i=3;i>0;i--)plot(f.x-cos(f.a)*i*9,f.y-sin(f.a)*i*9,f.r*(1.3-i*.25),f.r*(1.3-i*.25),main);
          stampAt(tile,f.x,f.y,f.size||3,["shell","grain","feather"].includes(art)?f.a+(art==="shell"?0:PI/4):art==="stone"||art==="snow"?f.t*6*(cos(f.a)<0?-1:1):0);
        }
      }else if(f.k==="ring"){
        const R=reach(f),steps=Math.ceil(R*tau/9);
        if(R<8)continue;
        for(const [size,color] of [[f.w*2,dark],[f.w*1.4,main],[6,light]]){
          ctx.fillStyle=color;
          for(let i=0;i<steps;i++){const a=i*tau/steps;if(cos(a-f.gap)<cos(f.wide))ctx.fillRect(round(f.x+cos(a)*R-size/2),round(f.y+sin(a)*R-size/2),size,size)}
        }
      }else if(f.k==="beam"){
        const open=min(1,f.t/.07)*min(1,(f.life-f.t)/.1);
        ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.a);if(f.r>120)ctx.globalAlpha=.5;
        for(const [k,color] of [[1,dark],[.76,main],[.36,light]]){ctx.fillStyle=color;ctx.fillRect(0,-f.r*k*open,f.len,f.r*2*k*open)}
        if(f.r<120)for(let d=(run.t*520)%64;d<f.len;d+=64)ctx.drawImage(tile,round(d)-12,-12,24,24);
        ctx.restore();
      }else if(f.k==="wedge"&&!f.free){
        for(let i=0;i<13;i++){const a=f.a+f.half*(.85*sin(i*2.4)),r=40+i*f.r/14;blastArt.draw(blast,f.x+cos(a)*r,f.y+sin(a)*r,56,u)}
      }else if(f.k==="safe"){
        for(let i=0;i<26;i++){const a=i*2.4,r=f.r+45+(i*37)%330;stampAt(tile,f.x+cos(a)*r,f.y+sin(a)*r+u*30,4)}
      }
    }
  }
  const active=()=>!!run?.arts?.fx.length;
  return {tick,paint,active,arts,looks,add,clear};
})();
