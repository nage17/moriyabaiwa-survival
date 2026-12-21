"use strict";
function sortieLogic(g){
 const {ctx:c,i,int,shuffle}=g,{ink,white,gold,red,ice,panel,rect:R,line:L,disk:D,icon:I,text:T}=stationArt;
 const directions=[[1,0],[0,1],[-1,0],[0,-1]];
 const tips=[
 ["短音・長音を覚えて順に打電。点は短く、線は長く光る。","再生で何度でも聞き直せる。"],
 ["線路を回し、左の始発から右の終点へ接続。","金色の通電区間の先から直す。"],
 ["石面を押すと両隣も回転。全て北向きに。","同じ面を4回で元通り。"],
 ["方向を選び、氷を壁まで滑って赤旗へ。","盤外の縁も壁になる。"],
 ["指令の記号順に架空の信号回路を切る。","線の両端の記号を照合。"],
 ["冷却・加熱を切り替えて、針を金の枠に合計12秒維持。","中央で早めに逆方向へ。"],
 ["水路を回し、左のポンプから右の排水口まで接続。","青くなった管の先端に注目。"],
 ["影と同じ部品を左から順番に取り付ける。","部品は同じものも使える。"],
 ["心音が中央の金線を通る瞬間に空白か画面を押す。12回成功。","音を消しても線で判断可能。"],
 ["暗号列の各数字に表示の鍵を足し、一の位を入力。","9の次は0。"],
 ["封蝋の刻印が一つだけ違う宝箱を見抜く。","中央の紋章の突起に注目。"],
 ["火は木に、木は水に、水は火に勝つ。敵に勝つ竜印を選ぶ。","火→木→水→火の順。"],
 ["光った墓碑の順番を覚えて再現する。","再生ボタンで確認できる。"],
 ["鏡を反転し、光を左端から右の星へ通す。","反射点を手前から修正。"],
 ["3種の薬品を加減して目標の配合比に合わせる。","数値は各瓶の上にも表示。"],
 ["封印を解く。記憶、暗号、反射の3工程。","最終工程は手前の鏡から回す。"]
 ];
 g.help=tips[i][0]+"　クリックで操作";g.hint=tips[i][1];
 let phase=0,k=0,round=0,buttons=[],focus=0,seq=[],n=0,clock=0,lit=-1,delay=0,top="",sub="",scene=()=>{},tick=()=>{};
 const count=()=>g.easy?1:([1,2,1,2,3,1,2,3,1,3,5,1,2,2,3,1][k]);
 function button(x,y,w,h,label,fn,art){
   buttons.push({x,y,w,h,label,fn,art})
 }
 function row(list,y,w,fn,h=46){
   list.forEach((t,j)=>button(240+(j-list.length/2)*w+2,y,w-4,h,t,()=>fn(j)))
 }
 function correct(){
   sample("gem",.15,.05,1+n*.04);g.burst(240,40,ice)
 }
 function wrong(){g.miss();g.left=Math.max(0,g.left-(g.easy?1:3));g.say("照合失敗　時間減少",.8)}
 function done(){
   if(delay)return;
   correct();delay=[1,6,13].includes(k)?1.82:.65;g.say("認証完了",.65)
 }
 function accept(j){
   if(lit>=0||clock>0)return;
   if(seq[n]===j){correct();n++;if(n===seq.length)done()}
   else wrong()
 }
 function init(){
   k=i===15?[12,9,13][phase]:i;
   if(i===15)g.instructions=tips[k][0];
   delay=0;buttons=[];focus=0;n=0;seq=[];lit=-1;clock=0;scene=()=>{};tick=()=>{};sub="";top="";
   if(k===0||k===12){
     const count=k===0?2:5,words=k===0?["・ 短","━ 長"]:["Ⅰ","Ⅱ","Ⅲ","Ⅳ","Ⅴ"];
     seq=Array.from({length:(k===0?5:4)+round},()=>int(count));
     const period=g.easy?1.25:.92,replay=()=>{clock=period*seq.length;lit=seq[0]};
     replay();
     tick=dt=>{
       clock=Math.max(0,clock-dt);const j=Math.floor(seq.length-clock/period),u=period-clock%period;
       lit=clock>0&&u<(k===0&&seq[j]===0?.24:.62)?seq[j]:-1;
       if(lit>=0&&lit!==tick.prev)sample("gem",.13,.1,1+lit*.19);tick.prev=lit;
       top=clock>0?"受信中　"+(j+1)+" / "+seq.length:"記憶した順に入力　"+n+" / "+seq.length;
       sub=g.easy?seq.map(j=>words[j]).join("  "):"■ ".repeat(n)+"□ ".repeat(seq.length-n)
     };
     row(words,104,k===0?150:78,accept,64);button(188,190,104,36,"再生",replay)
   }else if([1,6,13].includes(k)){
     // Every board starts from a connected path with reversible rotations.
     const w=6,h=4,mirror=k===13,grid=[],start=int(h),ends=[start],path=[];
     let y=start;
     for(let x=0;x<w;x++){
       let next=x===w-1?y:int(h);if(x%2===0&&next===y)next=(y+2)%h;
       const step=Math.sign(next-y);
       for(;;){path.push(y*w+x);if(y===next)break;y+=step}
       ends.push(y)
     }
     const end=y;
     const rot=a=>((a<<1)&15)|(a>>3);
     for(let j=0;j<h*w;j++){
       const idx=path.indexOf(j),p=path[idx-1]??-1,q=path[idx+1]??-1;
       let mask=idx<0?[3,5,6,12][int(4)]:(idx===0||p===j-1?4:p<j?8:2)|(idx===path.length-1||q===j+1?1:q<j?8:2);
       let v=mirror?(idx<0?0:mask===5||mask===10?0:mask===6||mask===9?1:2):mask;
       const solution=v;
       for(let a=1+int(3);a>0;a--)v=mirror?(v?3-v:0):rot(v);
       grid.push({v,solution})
     }
     const X=j=>130+(j%w)*44,Y=j=>76+Math.floor(j/w)*44;
     let rays=[],last=0;
     function trace(){
       rays=[];let x=0,y=start,d=0;const seen=new Set();
       while(x>=0&&x<w&&y>=0&&y<h){
         const j=x+w*y,b=grid[j],tag=j*4+d;
         if(seen.has(tag))break;seen.add(tag);last=j;
         if(mirror){if(b.v)d=b.v===1?[1,0,3,2][d]:[3,2,1,0][d]}
         else{const entry=1<<((d+2)%4);if(!(b.v&entry))break;d=Math.log2(b.v^entry)}
         rays.push([j,d]);x+=directions[d][0];y+=directions[d][1]
       }
       return x===w&&y===end
     }
     for(let j=0;j<grid.length;j++){
       const b=grid[j];
       button(X(j)-21,Y(j)-21,42,42,"",()=>{
         b.v=mirror?(b.v?3-b.v:0):rot(b.v);if(trace())done()
       },()=>{
         const x=X(j),y=Y(j),color=g.easy&&b.v!==b.solution?gold:"#809fb1";
         if(mirror){
           if(b.v){const s=b.v===1?1:-1;L(c,x-13,y-13*s,x+13,y+13*s,ink,8);L(c,x-13,y-13*s,x+13,y+13*s,color,4);L(c,x-11,y-13*s,x+15,y+13*s,white,1)}
         }else{
           directions.forEach(([dx,dy],d)=>{if(b.v&(1<<d)){
             L(c,x,y,x+dx*21,y+dy*21,ink,14);
             L(c,x,y,x+dx*21,y+dy*21,color,10);
             L(c,x,y,x+dx*21,y+dy*21,k===1?"#383143":"#345c80",5);
             if(k===1)for(let u=6;u<21;u+=8)L(c,x+u*dx-7*dy,y+u*dy-7*dx,x+u*dx+7*dy,y+u*dy+7*dx,"#b38355",2)
           }});
           D(c,x,y,5,color)
         }
       })
     }
     if(trace()){
       const first=grid[path[0]];
       first.v=mirror?3-first.solution:rot(first.solution);
       if(!mirror)while(first.v&4)first.v=rot(first.v);
       trace()
     }
     top=mirror?"鏡を回し、赤い光を右の星へ":k===1?"線路を接続　左 → 右":"排水管を接続　左 → 右";
     scene=()=>{
       const col=mirror?red:k===1?gold:ice;
       if(k===1){if(!delay)stationArt.engine(c,77,Y(start*w))}else stationArt.emblem(c,k,79,Y(start*w),col);T(c,406,Y(end*w)+6,"★",gold,20);
       L(c,94,Y(start*w),130,Y(start*w),col,3);
       const flow=delay>0?Math.min(rays.length,(1.82-delay)*rays.length/1.57):rays.length;
       for(let step=0;step<rays.length;step++){
         const [j,d]=rays[step],[a,b]=directions[d],u=clamp(flow-step,0,1);
         L(c,X(j),Y(j),X(j)+a*44*u,Y(j)+b*44*u,col,3);
         const shimmer=(g.t*1.8)%1;
         if(shimmer<u)D(c,X(j)+a*44*shimmer,Y(j)+b*44*shimmer,2,white);
         if(k===1&&delay>0&&step===Math.min(rays.length-1,Math.floor(flow))){
           c.save();c.translate(X(j)+a*44*u,Y(j)+b*44*u);c.rotate(d*Math.PI/2);stationArt.engine(c,0,0);c.restore()
         }
       }
     }
   }else if(k===2){
     const faces=[0,0,0,0,0],moves=faces.map(()=>1+int(3));
     const turn=(j,step)=>{for(const d of [-1,0,1])faces[(j+d+5)%5]=(faces[(j+d+5)%5]+step)%4};
     moves.forEach((v,j)=>turn(j,v));
     top="隣接する三面が連動　すべて ↑ に揃えよ";sub="左端と右端も連動";
     faces.forEach((_,j)=>button(52+j*76,87,72,93,"",()=>{
       turn(j,1);moves[j]=(moves[j]+1)%4;if(faces.every(v=>!v))done()
     },()=>{
       const x=88+j*76;I(c,"beast",x,114,faces[j]?red:ice,3);T(c,x,163,"↑→↓←"[faces[j]],gold,19);
       if(g.easy)T(c,x,201,"残 "+(4-moves[j])%4)
     }))
   }else if(k===3){
     let pos=0,wall=new Set(),route=[],target;
     function slide(j,d){
       const [a,b]=directions[d];
       while(j%7+a>=0&&j%7+a<7&&Math.floor(j/7)+b>=0&&Math.floor(j/7)+b<5&&!wall.has(j+a+b*7))j+=a+b*7;
       return j
     }
     // Choose a target reachable in several actual slides, verified by BFS.
     for(let attempt=0;attempt<60;attempt++){
       wall=new Set(Array.from({length:7},()=>1+int(34)));route=[];route[0]=[];
       const queue=[0];for(const j of queue)for(let d=0;d<4;d++){
         const v=slide(j,d);if(!route[v]){queue.push(v);route[v]=[...route[j],d]}
       }
       target=queue.at(-1);if(route[target].length>=5)break
     }
     top="氷上搬送　金の結晶に停止";const art=()=>{sub=g.easy?"初期位置から "+route[target].map(d=>"→↓←↑"[d]).join(" "):"矢印キーか右の操作盤で滑走"};
     art();
     for(let j=0;j<35;j++)button(54+j%7*35,64+Math.floor(j/7)*35,34,34,"",()=>{},()=>{
       const x=71+j%7*35,y=81+Math.floor(j/7)*35;
       if(wall.has(j))I(c,"crate",x,y,ice);else if(j===pos)I(c,"man",x,y);else if(j===target)I(c,"gem",x,y,gold);else L(c,x-7,y+4,x+5,y-4,"#83d6f6",2)
     });
     directions.forEach(([a,b],d)=>button(352+a*38,119+b*38,36,36,"→↓←↑"[d],()=>{pos=slide(pos,d);if(pos===target)done()}));
     button(325,202,92,31,"戻す",()=>pos=0)
   }else if(k===4){
     const marks=shuffle(["◆","★","●","▲","■"]);seq=shuffle([0,1,2,3,4]);
     tick=()=>top="遮断指令　"+seq.slice(n).map(j=>marks[j]).join(" → ");
     marks.forEach((v,j)=>button(70,53+38*j,340,36,"",()=>{
       if(seq.indexOf(j)>=n)accept(j)
     },()=>{
       const y=71+j*38,col=[red,gold,ice,"#aef384","#ff92d6"][j];
       for(let x=122;x<360;x+=3){const u=y+Math.round(5*Math.sin(x*.05+j));if(seq.indexOf(j)<n&&Math.abs(x-240)<17)continue;
         R(c,x,u-4,4,9,ink);R(c,x,u-3,4,6,col);R(c,x,u-2,4,1,white)}
       T(c,98,y+6,v,col,17);T(c,383,y+6,v,col,17)
     }))
   }else if(k===5){
     let heat=20,dir=1,t=0,mid=48+int(15);top="炉心圧力　金の枠に維持";
     row(["冷却 −","加熱 ＋"],166,132,j=>dir=j?1:-1);
     tick=dt=>{heat=clamp(heat+dt*dir*(g.easy?13:23),0,100);
       if(Math.abs(heat-mid)<(g.easy?17:10)){t+=dt;if(t>12)done()}
       if(t>4&&t<8)mid=32;else if(t>=8)mid=70;
       sub=(dir>0?"加熱":"冷却")+"　"+heat.toFixed(0)+"℃　安定 "+t.toFixed(1)+" / 12 秒"};
     scene=()=>{for(let j=0;j<=100;j++)R(c,90+j*3,93,2,34,Math.abs(j-mid)<(g.easy?17:10)?gold:j<mid?ice:red);
       R(c,88+heat*3,82,4,59,white)}
   }else if(k===7){
     const shapes=["crate","tank","tower","train"];seq=Array.from({length:5},()=>int(4));
     top="部品照合　左から取り付け";sub="上段の設計図と同じ形を下段から選択";
     shapes.forEach((s,j)=>button(90+j*76,159,70,55,"",()=>accept(j),()=>I(c,s,125+j*76,190,ice,3)));
     scene=()=>seq.forEach((v,j)=>{I(c,shapes[v],108+j*66,97,j<n?ice:gold,3);if(j===n)T(c,108+j*66,137,"▲",gold)})
   }else if(k===8){
     g.action="心拍";let beat=2,rate=.84+int(4)*.055;
     tick=()=>{if(g.t>beat+.32)beat+=rate;top="心拍　"+n+" / 12";sub="中央で押す　SPACE"};
     button(154,183,172,42,"心拍に合わせる",()=>{
       if(Math.abs(g.t-beat)<(g.easy?.31:.21)){n++;beat+=rate;correct();if(n>=12)done()}else wrong()
     });
     scene=()=>{R(c,212,66,56,85,"#70dfe333");R(c,239,65,2,87,gold);
       for(let j=0;j<4;j++){const x=240+(beat+j*rate-g.t)*132;if(x>450)break;I(c,"gem",x,108,red)}
       for(let x=36;x<445;x+=2){const d=(x+g.t*132)%120;R(c,x,119+Math.sin(d*.26)*26*Math.exp(-(((d-60)/13)**2)),2,2,ice)}}
   }else if(k===9){
     const shift=1+int(8),raw=Array.from({length:5},()=>int(10));seq=raw.map(v=>(v+shift)%10);
     tick=()=>{top="鍵 ＋"+shift+"　  "+raw.join("   ");sub=seq.map((v,j)=>j<n||g.easy?v:"＿").join("  ")};
     for(let j=0;j<10;j++)button(88+j%5*62,94+Math.floor(j/5)*61,57,55,j,()=>accept(j))
   }else if(k===10){
     top="偽の封蝋を一つ選択";const pick=int(8),dir=int(4);
     for(let j=0;j<8;j++)button(78+j%4*82,61+Math.floor(j/4)*89,76,81,"",()=>j===pick?done():wrong(),()=>{
       const x=116+j%4*82,y=104+Math.floor(j/4)*89;
       I(c,"crate",x,y,gold,5);D(c,x,y,10,red);const [a,b]=directions[(dir+(j===pick?1:0))%4];
       L(c,x,y,x+a*9,y+b*9,white,4);if(g.easy&&j===pick)T(c,x,y-26,"▼")
     })
   }else if(k===11){
     const e=["火","木","水"],foes=Array.from({length:9},()=>int(3));seq=foes.map(j=>(j+2)%3);
     tick=()=>{top="敵の属性　"+(e[foes[n]]||"済")+"　 "+n+"/9";sub="火 ＞ 木 ＞ 水 ＞ 火"};
     row(e,130,100,accept,64)
   }else{
     const goal=[1+int(6),1+int(6),1+int(6)],v=[0,0,0];top="血清配合　目標 "+goal.join(" ： ");
     for(let j=0;j<3;j++){
       const x=130+j*110;
       for(const s of [-1,1])button(x-32,133-s*73,64,34,s===1?"＋":"−",()=>{v[j]=clamp(v[j]+s,0,7);if(goal.every((a,b)=>a===v[b]))done()})
     }
     scene=()=>v.forEach((a,j)=>{const x=130+j*110;panel(c,x-17,98,34,77,ink,white);
       R(c,x-12,170-a*9,24,a*9,[red,ice,gold][j]);T(c,x,92,a+"/"+goal[j]);R(c,x-10,107,2,59,"#ffffff66")})
   }
 }
 init();
 function use(j){if(!delay&&buttons[j]){focus=j;buttons[j].fn()}}
 return {
   key(code){
     const d=["ArrowRight","ArrowDown","ArrowLeft","ArrowUp"].indexOf(code);
     if(k===3&&d>=0)return use(35+d);
     if(d>=0)focus=(focus+(d<2?1:-1)+buttons.length)%buttons.length;
     if(code==="Enter"||code==="Space")use(focus)
   },
   click(x,y){use(buttons.findIndex(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h))},
   update(dt){
     if(delay>0){delay-=dt;if(delay<=0){
       if(++round<count())init();else if(i===15&&++phase<3){round=0;init()}else g.finish(true)
     }}else tick(dt);
     g.status=i===15?"封印 "+(phase+1)+"/3":count()>1?"工程 "+(round+1)+"/"+count():"操作盤"
   },
   draw(){
     R(c,16,14,448,235,"#0e1622c9");stationArt.board(c,k,g.t);
     T(c,240,33,top,gold,14);T(c,240,50,sub,white,11);
     buttons.forEach((b,j)=>{
       const on=j===lit;
       panel(c,b.x,b.y,b.w,b.h,on?"#b36624":j===focus?"#284c5a":"#233044",on?white:j===focus?ice:"#54687b");
       R(c,b.x+5,b.y+b.h-7,2,2,j===focus?gold:"#566475");
       if(b.art)b.art();else T(c,b.x+b.w/2,b.y+b.h/2+5,b.label,on?white:ice,14)
     });
     scene()
   }
 }
}
