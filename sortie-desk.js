"use strict";
// Underground puzzles. Key = station * 3 + 1. Each board is generated solvable.
const sortieDesk=(()=>{
 const {rect:R,line:L,disk:D,panel,icon:I,text:T,emblem,board,ice,ink,gold,red,white}=stationArt;
 const green="#9af773",violet="#e396fa",steel="#728796",works={};
 // Shared desk: buttons with spatial keyboard focus, rounds, and penalties.
 function desk(g,i,rounds,build){
   const c=g.ctx;let round=0,delay=0,focus=0;
   const d={top:"",sub:"",buttons:[],label:"",scene(){},tick(){},
     add(x,y,w,h,label,fn,art){d.buttons.push({x,y,w,h,label,fn,art});return d.buttons.length-1},
     good(n=0){sample("gem",.15,.05,1+n*.05)},
     wrong(text,cost=4){g.miss();g.left=Math.max(0,g.left-(g.easy?1:cost));g.say(text+"　時間 −"+(g.easy?1:cost)+"秒",1.4)},
     done(text="解除成功"){if(delay)return;delay=.9;d.good(4);g.burst(240,60,ice);g.say(text,.9)},
     get busy(){return delay>0}};
   function init(){d.buttons=[];focus=0;d.top=d.sub="";d.scene=()=>{};d.tick=()=>{};d.keys=d.press=d.drag=null;build(d,round)}
   init();
   const use=j=>{if(!delay&&d.buttons[j]){focus=j;d.buttons[j].fn(j)}};
   return {
     desk:d,
     key(code){
       if(delay)return;
       if(d.keys?.(code))return;
       const v={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1],KeyD:[1,0],KeyA:[-1,0],KeyS:[0,1],KeyW:[0,-1]}[code];
       if(v&&d.buttons.length){
         const a=d.buttons[focus],ax=a.x+a.w/2,ay=a.y+a.h/2;let best=-1,min=1e9;
         d.buttons.forEach((b,j)=>{const x=b.x+b.w/2-ax,y=b.y+b.h/2-ay,u=x*v[0]+y*v[1],w=Math.abs(x*v[1])+Math.abs(y*v[0]);if(j!==focus&&u>4&&u+w*2.2<min){min=u+w*2.2;best=j}});
         if(best>=0){focus=best;sample("click",.05)}
       }
       if(code==="Enter"||code==="Space")use(focus)
     },
     click(x,y){
       if(delay)return;
       if(d.press?.(x,y))return;
       use(d.buttons.findIndex(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h))
     },
     update(dt){
       if(delay>0){delay-=dt;if(delay<=0){delay=0;if(++round<rounds)init();else g.finish(true)}}
       else{d.drag?.(g.finger);d.tick(dt)}
       g.status=(rounds>1?"工程 "+(round+1)+"/"+rounds:"")+(d.label?"　"+d.label:"")
     },
     draw(){
       R(c,16,14,448,235,"#0e1622d9");board(c,i,g.t);
       T(c,240,31,d.top,gold,13);if(d.sub)T(c,240,46,d.sub,white,11);
       d.buttons.forEach((b,j)=>{
         const on=j===focus;
         if(b.art!==false){panel(c,b.x,b.y,b.w,b.h,on?"#284c5a":"#233044",on?ice:"#54687b")}
         if(b.art)b.art(b,on);else if(b.label)T(c,b.x+b.w/2,b.y+b.h/2+5,b.label,on?white:ice,13)
       });
       d.scene()
     }}
 }

 // 5 Written orders: deduce the cutting order from the torn page.
 works[13]=g=>{
   g.help="命令書の手がかりから、5本の線を切る順番を推理する。順番どおりに切れば解除。間違えると最初から。";
   g.hint="「最初」「最後」と「直後」の行から埋める。";g.limit=100;
   const {ctx:c}=g,marks=["◆","★","●","▲","■"],cols=[red,gold,ice,green,violet];
   const perms=[];(function f(a){if(a.length===5)perms.push(a);else for(let j=0;j<5;j++)if(!a.includes(j))f([...a,j])})([]);
   return desk(g,4,2,d=>{
     const order=perms[g.int(120)],at=a=>o=>o.indexOf(a);
     let pool=[];
     for(let a=0;a<5;a++){
       const p=at(a);
       pool.push([marks[a]+" は最初でも最後でもない",o=>p(o)>0&&p(o)<4],[marks[a]+" は3番目より前",o=>p(o)<2],[marks[a]+" は3番目より後",o=>p(o)>2]);
       for(let b=0;b<5;b++)if(a!==b){const q=at(b);pool.push([marks[a]+" は "+marks[b]+" より先",o=>p(o)<q(o)],[marks[a]+" のすぐ後に "+marks[b],o=>q(o)===p(o)+1],[marks[a]+" と "+marks[b]+" の間に1本",o=>Math.abs(p(o)-q(o))===2])}
     }
     let clues;
     do{
       clues=[];let left=perms;
       for(const k of g.shuffle(pool.filter(k=>k[1](order)))){const next=left.filter(k[1]);if(next.length<left.length){clues.push(k);left=next}if(left.length===1)break}
       for(const k of [...clues])if(perms.filter(o=>clues.every(u=>u===k||u[1](o))).length===1)clues.splice(clues.indexOf(k),1)
     }while(clues.length>4);
     let n=0;d.order=order;d.top="命令書を読み、切る順番を決めよ";
     const slots=g.shuffle([0,1,2,3,4]);d.at=m=>slots.indexOf(m);
     slots.forEach((m,j)=>d.add(238,52+j*38,186,34,"",()=>{
       if(order.indexOf(m)<n)return;
       if(order[n]===m){n++;d.good(n);sample("cut",.14);if(n===5)d.done()}else{n=0;d.wrong("順番が違う",5)}
     },b=>{
       const cut=order.indexOf(m)<n,y=b.y+17;
       for(let x=b.x+30;x<b.x+158;x+=3){if(cut&&Math.abs(x-b.x-94)<16)continue;const u=y+Math.round(4*Math.sin(x*.06+j));R(c,x,u-4,4,9,ink);R(c,x,u-3,4,6,cols[m]);R(c,x,u-2,4,1,white)}
       T(c,b.x+16,y+6,marks[m],cols[m],16);T(c,b.x+171,y+6,cut?order.indexOf(m)+1:marks[m],cut?white:cols[m],16)
     }));
     d.scene=()=>{
       panel(c,54,52,176,186,"#d9c79a","#fff0c4");R(c,62,72,160,2,"#9b2f2a");c.textAlign="center";c.font="bold 12px 'Yu Gothic',monospace";c.fillStyle="#7d2020";c.fillText("極秘　切断命令",142,68);
       c.fillStyle="#2f2622";c.font="bold 12px 'Yu Gothic',monospace";clues.forEach((k,j)=>c.fillText(k[0],142,94+j*24));
       for(let j=0;j<5;j++){const x=70+j*36;c.fillStyle="#7d6a4a";c.fillRect(x-11,204,24,26);c.fillStyle="#efe0b0";c.fillRect(x-9,206,20,22);const m=order[j];if(j<n||g.easy&&j===0)T(c,x+1,223,marks[m],cols[m],15);else{c.fillStyle="#7d6a4a";c.font="bold 11px monospace";c.fillText(j+1,x+1,221)}}
     }
   })
 };

 // 7 Drainage: join each pair of ports without letting pipes cross.
 works[19]=g=>{
   g.help="同じ色の口どうしを、なぞって管でつなぐ。管は交差できない。4組すべてつなげば排水できる。";
   g.hint="端に近い組から、外側を回すようにつなぐ。";g.hold="押したままなぞる。キーなら矢印で選び、Spaceでつなぎ始める";g.limit=100;
   const {ctx:c}=g,W=7,H=5,S=38,x0=107,y0=52,cols=[red,ice,gold,green],marks=["●","■","★","▲"],N=W*H;
   const near=j=>[j%W<W-1?j+1:-1,j+W<N?j+W:-1,j%W?j-1:-1,j-W>=0?j-W:-1];
   function route(a,b,used){const from=new Map([[a,-1]]);for(const j of from.keys()){if(j===b){const r=[];for(let k=j;k!==-1;k=from.get(k))r.push(k);return r.reverse()}for(const k of near(j))if(k>=0&&!from.has(k)&&(k===b||!used.has(k)))from.set(k,j)}return null}
   return desk(g,6,2,(d,round)=>{
     let sol;
     for(let tries=0;tries<900;tries++){
       const used=new Set();sol=[];
       for(let k=0;k<4;k++){
         let j=g.int(N),t=0;while(used.has(j)&&t++<50)j=g.int(N);if(used.has(j))break;
         const path=[j];used.add(j);const len=5+g.int(4);
         while(path.length<len){const q=near(path.at(-1)).filter(a=>a>=0&&!used.has(a)&&near(a).filter(b=>path.includes(b)).length===1);if(!q.length)break;const a=q[g.int(q.length)];path.push(a);used.add(a)}
         if(path.length<4)break;sol.push(path)
       }
       if(sol.length<4||used.size<(round?24:21))continue;
       const ends=new Set(sol.flatMap(p=>[p[0],p.at(-1)]));
       // Reject boards that fall to drawing four shortest lines in order.
       const lay=new Set(ends);let easy=true;for(const p of sol){const r=route(p[0],p.at(-1),lay);if(!r){easy=false;break}r.forEach(j=>lay.add(j))}
       if(!easy)break
     }
     const pipe=sol.map(()=>[]),end=j=>sol.findIndex(p=>p[0]===j||p.at(-1)===j);
     const joined=k=>pipe[k].length>1&&end(pipe[k][0])===k&&end(pipe[k].at(-1))===k&&pipe[k][0]!==pipe[k].at(-1);
     let hold=-1,cur=17,down=false,last=null;d.sol=sol;d.geo={W,S,x0,y0};
     d.top="同じ印の口をつなげ";
     function take(j){
       const e=end(j),k=e>=0?e:pipe.findIndex(p=>p.includes(j));if(k<0)return hold=-1;
       if(e>=0&&!(pipe[k].at(-1)===j&&pipe[k].length>1&&!joined(k)))pipe[k]=[j];else pipe[k].length=pipe[k].indexOf(j)+1;hold=k;sample("click",.08)
     }
     function go(j){
       if(hold<0||j<0)return false;const p=pipe[hold];if(p.at(-1)===j)return true;
       if(p.length>1&&p.at(-2)===j){p.pop();return true}
       if(!near(p.at(-1)).includes(j)||joined(hold)||p.includes(j))return false;const e=end(j);if(e>=0&&e!==hold)return false;
       pipe.forEach((q,k)=>{if(k!==hold&&q.includes(j)&&e<0)q.length=q.indexOf(j)});p.push(j);
       if(joined(hold)){d.good(hold);hold=-1;if(sol.every((_,k)=>joined(k)))d.done("通水開始")}else sample("click",.05,.03);
       return true
     }
     const cell=(x,y)=>{const a=Math.floor((x-x0)/S),b=Math.floor((y-y0)/S);return a>=0&&a<W&&b>=0&&b<H?a+b*W:-1};
     d.press=(x,y)=>{const j=cell(x,y);if(j<0)return false;cur=j;take(j);down=true;last={x,y};return true};
     d.drag=f=>{
       if(!f){if(down){down=false;hold=-1}return}if(!down)return;
       const n=Math.max(1,Math.ceil(Math.hypot(f.x-last.x,f.y-last.y)/9));
       for(let u=1;u<=n&&hold>=0;u++){const j=cell(last.x+(f.x-last.x)*u/n,last.y+(f.y-last.y)*u/n);if(j>=0&&go(j))cur=j}
       last={x:f.x,y:f.y}
     };
     d.keys=code=>{
       const v=["ArrowRight","ArrowDown","ArrowLeft","ArrowUp"].indexOf(code);
       if(v>=0){const j=near(cur)[v];if(j>=0){if(hold<0)cur=j;else if(go(j))cur=j}return true}
       if(code==="Space"||code==="Enter"){if(hold>=0)hold=-1;else take(cur);return true}
     };
     d.tick=()=>{d.label="接続 "+sol.filter((_,k)=>joined(k)).length+"/4"};
     const X=j=>x0+(j%W+.5)*S,Y=j=>y0+(Math.floor(j/W)+.5)*S;
     d.scene=()=>{
       for(let j=0;j<N;j++)panel(c,X(j)-S/2,Y(j)-S/2,S-1,S-1,j===cur?"#284c5a":"#1f2b3a",j===cur?ice:"#46586a");
       if(g.easy)sol.forEach((p,k)=>{if(!joined(k))for(let u=1;u<Math.min(3,p.length);u++)D(c,X(p[u]),Y(p[u]),3,cols[k])});
       pipe.forEach((p,k)=>{
         for(const [w,col] of [[17,ink],[13,cols[k]],[5,"#ffffff77"]])for(let u=1;u<p.length;u++)L(c,X(p[u-1]),Y(p[u-1]),X(p[u]),Y(p[u]),col,w);
         if(joined(k))for(let u=0;u<p.length-1;u++){const f=(g.t*2)%1;D(c,X(p[u])+(X(p[u+1])-X(p[u]))*f,Y(p[u])+(Y(p[u+1])-Y(p[u]))*f,3,white)}
       });
       sol.forEach((p,k)=>{for(const j of [p[0],p.at(-1)]){D(c,X(j),Y(j),14,ink);D(c,X(j),Y(j),12,cols[k]);D(c,X(j),Y(j),9,ink);T(c,X(j),Y(j)+5,marks[k],cols[k],13)}});
       if(hold>=0)T(c,240,247,"つないでいます　"+marks[hold],cols[hold],10)
     }
   })
 };

 // 8 Shunting yard: slide the wagons aside so the locomotive can leave.
 const yards=["H.FFCCH.....AAJID...JID.BGJ.EEBGKKK.","EEE.GFJJ.IGFAA.IG.B..CCCB.D.....DHHH","BBEE..III..JAAH..JC.HFF.CGGG.DCKK..D",".B...G.BDKKGAAD.....DJJ..IEEHF.ICCHF","K.GG..K.DF.JAADF.J.EE....BIH.C.BIH.C",".CC.FJ..H.FJAAH.F..KIEEEGKI..BGDD..B",".EE....IIDDJAA...JKKKBBJC.FFF.CHHHGG","..JJKKEE.D.CAA.D.CIHHFFFIGG...IBB...","KF.B..KF.BJJAAH.G...H.G...HCIEDD.CIE","DDI.....IFEEAABFKJCCBFKJ....G..HH.G.","JF...GJFBCIGAABCIK..D.IK.HD....HD.EE","..CHGG..CH.IAABH.I.KBEE..KBFF..JJDD."];
 const simple=["..G...EEGH..AA.H.FDD.CCFIBB..FIKKKJJ","HHC.....CKGGAACK..II.FF.EDDJ..E..JBB","HJ.KCCHJFK..AAF.B.....B...DII.EEDGGG","..DDCC..II..AA.KFBGGGKFB.EEH..JJJH.."];
 function slides(s){
   const out=[];
   for(const ch of new Set(s.replace(/\./g,""))){
     const first=s.indexOf(ch),step=s[first+1]===ch&&first%6<5?1:6;
     for(const dir of [-1,1]){let cur=s;for(let n=1;;n++){
       const a=dir<0?cur.indexOf(ch):cur.lastIndexOf(ch),b=a+dir*step;
       if(b<0||b>35||step===1&&Math.floor(b/6)!==Math.floor(a/6)||cur[b]!==".")break;
       const q=[...cur];q[dir<0?cur.lastIndexOf(ch):cur.indexOf(ch)]=".";q[b]=ch;cur=q.join("");out.push({ch,dir,n,s:cur})}}
   }return out
 }
 function clearYard(s){const from=new Map([[s,null]]);for(const a of from.keys()){if(a[17]==="A"){const path=[];for(let q=a;from.get(q);q=from.get(q).prev)path.unshift(from.get(q));return path}for(const m of slides(a))if(!from.has(m.s))from.set(m.s,{...m,prev:a})}return []}
 works[22]=g=>{
   g.help="貨車を前後にずらして、赤い機関車を右の出口まで出す。車両は向いている方向にしか動かない。車両をなぞって動かす。";
   g.hint="出口の列をふさぐ車両を、上か下へよける。";g.hold="車両をなぞる。キーならSpaceで持ち、矢印で動かす";g.limit=130;
   const {ctx:c}=g,S=33,x0=128,y0=48;
   return desk(g,7,1,d=>{
     const list=g.easy?simple:yards;let s=list[g.int(list.length)];
     // The mirrored yard is a different picture with the same number of moves.
     if(g.int(2)&&!g.easy)s=Array.from({length:6},(_,y)=>s.slice((5-y)*6,(5-y)*6+6)).join(""),d.row=3;else d.row=2;
     const exit=d.row*6+5,start=s;let sel="A",hold=null,lit=false,moves=0,cur=s.indexOf("A");
     const flip=q=>d.row===3?Array.from({length:6},(_,y)=>q.slice((5-y)*6,(5-y)*6+6)).join(""):q;
     d.plan=()=>clearYard(flip(s)).map(m=>{const f=start.indexOf(m.ch),v=start[f+6]===m.ch;return {ch:m.ch,dir:v&&d.row===3?-m.dir:m.dir,n:m.n}});
     d.where=ch=>{const a=s.indexOf(ch);return {x:x0+(a%6+.5)*S,y:y0+(Math.floor(a/6)+.5)*S,v:s[a+6]===ch}};d.size=S;
     const move=(ch,dir)=>{const m=slides(s).find(m=>m.ch===ch&&m.dir===dir&&m.n===1);if(!m)return false;s=m.s;moves++;sample("chop",.07,.05);hint=null;if(s[exit]==="A")d.done("発車");return true};
     let hint=null;d.top="赤い機関車を右の出口へ";
     const cell=(x,y)=>{const a=Math.floor((x-x0)/S),b=Math.floor((y-y0)/S);return a>=0&&a<6&&b>=0&&b<6?a+b*6:-1};
     d.press=(x,y)=>{const j=cell(x,y);if(j<0||s[j]===".")return false;sel=s[j];cur=j;hold={x,y};lit=false;return true};
     d.drag=f=>{if(!f)return hold=null;if(!hold)return;const v=d.where(sel).v,u=v?f.y-hold.y:f.x-hold.x;if(Math.abs(u)>S*.55){const q=Math.sign(u);if(move(sel,q))hold[v?"y":"x"]+=q*S;else hold[v?"y":"x"]=(v?f.y:f.x)-q*S*.5}};
     d.keys=code=>{
       const v=["ArrowRight","ArrowDown","ArrowLeft","ArrowUp"].indexOf(code);
       if(code==="Space"||code==="Enter"){if(lit)lit=false;else if(s[cur]!=="."){sel=s[cur];lit=true}sample("click",.08);return true}
       if(v<0)return;
       const step=[1,6,-1,-6][v];
       if(lit){if(d.where(sel).v===(v%2===1)&&move(sel,v<2?1:-1))cur+=step;return true}
       if(v%2?cur+step>=0&&cur+step<36:Math.floor((cur+step)/6)===Math.floor(cur/6)&&cur+step>=0){cur+=step;sample("click",.05)}return true
     };
     d.pick=()=>[cur,lit];
     d.add(56,196,62,40,"最初へ",()=>{s=start;hint=null;lit=false});
     d.tick=()=>{d.label="移動 "+moves;if(g.easy&&!hint)hint=d.plan()[0]};
     d.scene=()=>{
       panel(c,x0-7,y0-7,S*6+14,S*6+14,"#2c3038","#7d8389");
       for(let y=0;y<6;y++)for(let x=0;x<6;x++){const X=x0+x*S,Y=y0+y*S;R(c,X,Y,S-1,S-1,"#191d25");R(c,X,Y+9,S-1,2,"#4b4f59");R(c,X,Y+22,S-1,2,"#4b4f59")}
       if(!lit)panel(c,x0+cur%6*S,y0+Math.floor(cur/6)*S,S-1,S-1,"#22343c",ice);
       const ey=y0+d.row*S;R(c,x0+6*S,ey,42,S-1,"#191d25");R(c,x0+6*S,ey+9,42,2,gold);R(c,x0+6*S,ey+22,42,2,gold);T(c,x0+6*S+22,ey-5,"出口",gold,12);if(g.t%.8>.35)T(c,x0+6*S+24,ey+22,"▶",gold,15);
       for(const ch of new Set(s.replace(/\./g,""))){
         const cs=[...s].flatMap((q,j)=>q===ch?[j]:[]),a=cs[0],b=cs.at(-1),x=x0+a%6*S+1,y=y0+Math.floor(a/6)*S+2,w=(b%6-a%6+1)*S-3,h=(Math.floor(b/6)-Math.floor(a/6)+1)*S-5,v=h>w;
         const col=ch==="A"?"#a52e2e":["#4c6a57","#6d5a3b","#45597c","#5d4a6d"][ch.charCodeAt(0)%4],on=lit?sel===ch:cs.includes(cur);
         panel(c,x,y,w,h,col,on?(lit&&g.t%.3<.15?white:ice):ch==="A"?gold:"#a9a58f");
         if(v)for(let u=9;u<h-8;u+=8)R(c,x+5,y+u,w-10,3,"#0004");else for(let u=9;u<w-8;u+=8)R(c,x+u,y+5,3,h-10,"#0004");
         if(ch==="A"){D(c,x+w-12,y+h/2,8,ink);D(c,x+w-12,y+h/2,6,gold);T(c,x+17,y+h/2+6,"★",gold,16)}
         if(on)T(c,x+w/2,y+h/2+5,v?"↕":"↔",white,15);
         if(hint?.ch===ch)T(c,x+w/2,y+h/2+6,v?hint.dir>0?"↓":"↑":hint.dir>0?"→":"←",gold,19)
       }
     }
   })
 };

 // 10 Code recovery: green place, gold digit, grey absent.
 works[28]=g=>{
   g.help="4桁の暗証番号を推理する（同じ数字は使われない）。入力すると、◎場所も正しい・○数字だけ正しい・×含まれない、が出る。7回以内。";
   g.hint="最初の2回で8種類の数字を試し、残りを絞る。";g.limit=120;
   const {ctx:c}=g;
   return desk(g,9,1,d=>{
     let code,rows,cur;const fresh=()=>{code=g.shuffle([0,1,2,3,4,5,6,7,8,9]).slice(0,4);rows=[];cur=[];d.code=code};fresh();
     const mark=(r,k)=>r[k]===code[k]?2:code.includes(r[k])?1:0,know=n=>{let v=-1;for(const r of rows){const k=r.indexOf(n);if(k>=0)v=Math.max(v,mark(r,k))}return v};
     d.rows=()=>rows.map(r=>[r,r.map((_,k)=>mark(r,k))]);
     const put=n=>{if(cur.length<4&&!cur.includes(n)){cur.push(n);sample("click",.09)}};
     const send=()=>{
       if(cur.length<4)return g.say("4桁そろえてから照合",1);
       rows.push(cur);const win=cur.every((v,k)=>v===code[k]);cur=[];
       if(win)return d.done("暗号解読");sample("shock",.08);
       if(rows.length>=7){d.wrong("回数切れ　番号が変わった",6);fresh()}
     };
     for(let j=0;j<9;j++)d.add(262+j%3*54,54+Math.floor(j/3)*44,51,41,String(j+1),()=>put(j+1),(b,on)=>key(b,on,j+1));
     d.add(262,186,51,41,"消す",()=>{cur.pop();sample("click",.07)});d.add(316,186,51,41,"0",()=>put(0),(b,on)=>key(b,on,0));d.add(370,186,51,41,"照合",send);
     function key(b,on,n){const v=know(n);T(c,b.x+25,b.y+27,n,[ "#5c6473",gold,green][v]||(on?white:ice),18);if(v>=0)T(c,b.x+42,b.y+14,["×","○","◎"][v],["#8b8f9c",gold,green][v],10)}
     d.keys=code=>{const n=/^(?:Digit|Numpad)(\d)$/.exec(code);if(n){put(+n[1]);return true}if(code==="Backspace"){cur.pop();return true}if(code==="Enter"&&cur.length===4){send();return true}};
     d.top="暗証番号を解読せよ";
     d.tick=()=>{d.label="残り "+(7-rows.length)+"回"};
     d.scene=()=>{
       panel(c,56,46,192,194,"#141a1c","#5b6f66");
       for(let r=0;r<7;r++){
         const row=rows[r]||(r===rows.length?cur:[]);
         for(let k=0;k<4;k++){
           const x=74+k*42,y=51+r*26.5,v=rows[r]?mark(rows[r],k):-1;
           R(c,x,y,38,24,ink);R(c,x+1,y+1,36,22,v===2?"#2f7a3e":v===1?"#8a6420":v===0?"#3b3f49":r===rows.length?"#21424a":"#1b2326");
           const hint=g.easy&&k===0&&r===rows.length&&row[k]===undefined;
           if(row[k]!==undefined||hint)T(c,x+(v>=0?13:19),y+18,hint?code[0]:row[k],hint?"#8df0c077":white,16);
           if(v>=0)T(c,x+28,y+17,["×","○","◎"][v],["#a8acb8",gold,green][v],13)
         }
       }
     }
   })
 };

 // 11 Appraisal: one light fake among nine, two weighings.
 works[31]=g=>{
   g.help="9個の宝箱に1つだけ、軽い偽物がある。左右の皿に同じ数を載せて量り、2回で見抜く。箱を押すと、左→右→下ろす。";
   g.hint="3個ずつ量ると、残りも含めて3組に絞れる。";g.limit=100;
   const {ctx:c}=g;
   return desk(g,10,2,d=>{
     let fake,side,left,log,tilt,mode;const fresh=()=>{fake=g.int(9);side=Array(9).fill(0);left=g.easy?3:2;log=[];tilt=0;mode=false;d.fake=fake};fresh();
     const on=v=>side.flatMap((q,j)=>q===v?[j]:[]),suspect=j=>log.every(l=>l.t===0?!l.a.includes(j)&&!l.b.includes(j):(l.t<0?l.a:l.b).includes(j));
     for(let j=0;j<9;j++)d.add(56+j*41,192,39,48,"",()=>{
       if(mode){if(j===fake)d.done("偽物を発見");else{d.wrong("本物だった　箱を入れ替えます",6);fresh()}return}
       side[j]=(side[j]+1)%3;tilt=0;sample("click",.09)
     },(b,f)=>{
       const x=b.x+19;if(side[j]&&!mode)T(c,x,b.y+27,side[j]===1?"左":"右",side[j]===1?ice:violet,14);else I(c,"crate",x,b.y+19,gold);
       T(c,x,b.y+44,j+1,mode&&f?white:g.easy&&!suspect(j)?"#666c78":gold,11)
     });
     d.add(346,54,76,40,"量る",()=>{
       const a=on(1),b=on(2);if(!left)return g.say("もう量れない。偽物を選ぶ",1.2);if(!a.length||a.length!==b.length)return g.say("左右に同じ数を載せる",1.2);
       left--;tilt=a.includes(fake)?-1:b.includes(fake)?1:0;log.push({a,b,t:tilt});sample("chop",.14);if(!left)g.say("偽物を選ぶ",1.2)
     });
     d.add(346,98,76,40,"",()=>{mode=!mode;sample("click",.09)},(b,f)=>T(c,b.x+38,b.y+25,mode?"量りに戻る":"偽物を選ぶ",mode?red:f?white:ice,12));
     d.add(346,142,76,34,"全部下ろす",()=>{side.fill(0);tilt=0});
     let lean=0;d.tick=dt=>{lean+=(tilt-lean)*Math.min(1,dt*6);d.top=mode?"偽物だと思う箱を押せ":"軽い箱が偽物　皿は軽い側が上がる";d.label="残り "+left+"回"};
     d.scene=()=>{
       const y=lean*13;D(c,146,66,6,gold);R(c,143,66,6,104,"#a5805d");R(c,120,168,52,7,gold);L(c,92,74+y,200,74-y,gold,4);
       for(const [x,v,u] of [[92,1,y],[200,2,-y]]){
         L(c,x,74+u,x-34,128+u,steel,1);L(c,x,74+u,x+34,128+u,steel,1);R(c,x-38,128+u,76,5,gold);
         on(v).forEach((j,k)=>{const a=x-26+k%4*17,b=119+u-Math.floor(k/4)*16;R(c,a-7,b-7,15,15,ink);R(c,a-6,b-6,13,13,"#a5652f");T(c,a+1,b+5,j+1,white,11)});T(c,x,150+u,v===1?"左":"右",v===1?ice:violet,11)
       }
       panel(c,246,54,94,122,"#d9c79a","#fff0c4");c.textAlign="left";c.fillStyle="#3a2c22";c.font="bold 10px 'Yu Gothic',monospace";
       c.fillText("鑑定の記録",253,69);
       log.forEach((l,k)=>{const y=86+k*34;c.fillText("左 "+l.a.map(j=>j+1).join(""),253,y);c.fillText("右 "+l.b.map(j=>j+1).join(""),253,y+11);c.fillStyle="#9b2f2a";c.fillText(l.t===0?"→ つりあう":l.t<0?"→ 左が軽い":"→ 右が軽い",253,y+22);c.fillStyle="#3a2c22"})
     }
   })
 };

 // 12 Dragon seals: a four-by-four seal, every sign once per row, column and block.
 works[34]=g=>{
   g.help="竜印の陣を完成させる。縦・横・太枠の4マスに、火・水・木・雷がひとつずつ入る。マスを押すと印が変わる。";
   g.hint="同じ列にすでに3種類ある場所から埋める。";g.limit=90;
   const {ctx:c}=g,names=["","火","水","木","雷"],cols=["",red,ice,green,gold],S=46,x0=148,y0=50;
   const peers=Array.from({length:16},(_,j)=>Array.from({length:16},(_,k)=>k).filter(k=>k!==j&&(k%4===j%4||k>>2===j>>2||(k%4>>1)===(j%4>>1)&&k>>3===j>>3)));
   function count(a){const j=a.indexOf(0);if(j<0)return 1;let n=0;for(let v=1;v<5&&n<2;v++)if(!peers[j].some(k=>a[k]===v)){a[j]=v;n+=count(a);a[j]=0}return n}
   return desk(g,11,1,d=>{
     const full=Array(16).fill(0);(function fill(j){if(j===16)return true;for(const v of g.shuffle([1,2,3,4]))if(!peers[j].some(k=>full[k]===v)){full[j]=v;if(fill(j+1))return true;full[j]=0}return false})(0);
     const fix=[...full];let left=16;for(const j of g.shuffle([...Array(16).keys()])){if(left<=(g.easy?8:5))break;const v=fix[j];fix[j]=0;if(count([...fix])!==1)fix[j]=v;else left--}
     const now=[...fix],bad=j=>now[j]&&peers[j].some(k=>now[k]===now[j]);d.full=full;d.now=now;
     for(let j=0;j<16;j++)d.add(x0+j%4*S+(j%4>>1)*4,y0+(j>>2)*S+(j>>3)*4,S-2,S-2,"",()=>{
       if(fix[j])return g.say("最初からある印は変えられない",.9);
       now[j]=(now[j]+1)%5;sample("gem",.09,.03,.8+now[j]*.12);if(now.every(v=>v)&&!now.some((_,k)=>bad(k)))d.done("竜印、開帳")
     },(b,on)=>{
       if(fix[j]){R(c,b.x+3,b.y+3,b.w-6,b.h-7,"#4a3a2c")}
       if(now[j]){D(c,b.x+22,b.y+22,16,bad(j)?"#7c1f25":ink);T(c,b.x+22,b.y+30,names[now[j]],cols[now[j]],22);if(bad(j)&&g.t%.4>.2)R(c,b.x+3,b.y+b.h-7,b.w-6,3,red)}
       else T(c,b.x+22,b.y+27,"・","#5d7183",14)
     });
     d.top="四つの竜印を重ならないように置け";
     d.scene=()=>{for(let v=1;v<5;v++){const n=now.filter(q=>q===v).length;T(c,92,58+v*38,names[v],cols[v],20);T(c,118,57+v*38,n+"/4",n===4?green:white,11)}emblem(c,11,386,142,violet)}
   })
 };

 // 13 Gravestones: sixteen stones, eight dates, each written twice.
 works[37]=g=>{
   g.help="16の墓碑には、同じ日付が2つずつ刻まれている。最初に見える日付を覚え、同じ日付を2つずつめくる。";
   g.hint="はしの列から順に覚える。めくり間違いは5回まで減点なし。";g.limit=95;
   const {ctx:c}=g,dates=["昨日","明日","1/9","3/12","6/22","8/3","11/7","12/25"];
   return desk(g,12,1,d=>{
     const deck=g.shuffle([...dates,...dates]),open=new Set();let pick=[],show=g.easy?6:4,back=0,miss=0;d.deck=deck;d.open=open;d.wait=()=>show>0||back>0;
     for(let j=0;j<16;j++)d.add(56+j%8*46.4,58+(j>>3)*92,43,86,"",()=>{
       if(show>0||back>0||open.has(j)||pick.includes(j))return;pick.push(j);sample("click",.1);
       if(pick.length===2){
         if(deck[pick[0]]===deck[pick[1]]){pick.forEach(k=>open.add(k));pick=[];d.good(open.size/3);if(open.size===16)d.done("全員の名前がそろった")}
         else{back=.85;miss++;if(miss>5)d.wrong("墓碑が違う",2);else sample("shock",.05)}
       }
     },(b,on)=>{
       const x=b.x+21,up=show>0||open.has(j)||pick.includes(j),col=open.has(j)?"#6f8f7d":up?"#a39a8a":"#5b6070";
       R(c,b.x+2,b.y+2,b.w-4,b.h-5,on?"#23424c":"#1a2430");D(c,x,b.y+25,17,ink);R(c,b.x+4,b.y+25,35,50,ink);D(c,x,b.y+25,15,col);R(c,b.x+6,b.y+25,31,48,col);R(c,b.x+3,b.y+72,37,8,ink);R(c,b.x+4,b.y+73,35,5,"#4a4f5d");
       if(up){R(c,b.x+7,b.y+33,29,20,"#241e20");T(c,x,b.y+48,deck[j],open.has(j)?green:gold,12)}
       else{R(c,x-2,b.y+20,4,26,"#30343f");R(c,x-8,b.y+27,16,4,"#30343f")}
       if(on)R(c,b.x+8,b.y+78,27,3,ice)
     });
     d.tick=dt=>{show-=dt;if(back>0&&(back-=dt)<=0)pick=[];d.top=show>0?"日付を覚えろ　"+Math.ceil(show):"同じ日付を2つめくれ";d.label="対 "+open.size/2+"/8　間違い "+miss}
   })
 };

 // 15 Serum: pour like onto like until every tube is pure.
 works[43]=g=>{
   g.help="混ざった血清を試験管ごとに1色へ分ける。管を押して持ち、次の管を押すと注ぐ。注げるのは同じ色の上か、空の管だけ。";
   g.hint="まず空の管に、いちばん上に多い色を集める。";g.limit=120;
   const {ctx:c}=g,cols=[red,ice,gold,green],marks=["●","■","★","▲"];
   const pour=(t,a,b)=>{if(a===b||!t[a].length||t[b].length>=4)return 0;const v=t[a].at(-1);if(t[b].length&&t[b].at(-1)!==v)return 0;let n=0;while(t[a].at(-1)===v&&t[a].length&&t[b].length<4){t[b].push(t[a].pop());n++}return n};
   const pure=t=>t.every(q=>!q.length||q.length===4&&q.every(v=>v===q[0]));
   function solve(t){
     const seen=new Set();let left=6000;
     const f=(t,path)=>{if(pure(t))return path;if(left--<0)return null;const id=t.map(q=>q.join("")).sort().join("|");if(seen.has(id))return null;seen.add(id);
       for(let a=0;a<6;a++)for(let b=0;b<6;b++){if(!t[a].length||!t[b].length&&(new Set(t[a]).size===1||t.findIndex(q=>!q.length)!==b))continue;const u=t.map(q=>[...q]);if(!pour(u,a,b))continue;const r=f(u,[...path,[a,b]]);if(r)return r}return null};
     return f(t,[])
   }
   return desk(g,14,1,d=>{
     let tubes;do{const all=g.shuffle(Array.from({length:16},(_,j)=>j&3));tubes=[0,1,2,3,4,5].map(j=>j<4?all.slice(j*4,j*4+4):[])}while(tubes.slice(0,4).some(q=>new Set(q).size<2)||!solve(tubes));
     const first=tubes.map(q=>[...q]),past=[];let sel=-1,moves=0,hint=null;d.solve=()=>solve(tubes);d.sel=()=>sel;
     for(let j=0;j<6;j++)d.add(60+j*46,60,42,176,"",()=>{
       if(sel<0){if(tubes[j].length){sel=j;sample("click",.1)}return}
       const from=sel;sel=-1;if(from===j)return;const old=tubes.map(q=>[...q]);
       if(pour(tubes,from,j)){past.push(old);moves++;hint=null;sample("gem",.12,.04,.7+tubes[j].length*.12);if(pure(tubes))d.done("分離完了")}else g.say("同じ色の上か、空の管にだけ注げる",1.2)
     },(b,on)=>{
       const up=sel===j?-9:0,x=b.x+6,y=b.y+22+up;R(c,b.x+2,b.y+2,38,171,on?"#23424c":"#17202c");
       R(c,x,y,30,138,ink);R(c,x-3,y-5,36,7,"#a8bcc6");R(c,x+3,y+2,24,133,"#263341");
       tubes[j].forEach((v,k)=>{const h=y+102-k*32;R(c,x+3,h,24,32,cols[v]);R(c,x+3,h,24,2,"#ffffff88");T(c,x+15,h+21,marks[v],ink,14)});R(c,x+5,y+4,3,126,"#ffffff44");
       if(sel===j||hint?.includes(j))T(c,x+15,b.y+13,"▼",hint?.[0]===j||sel===j?gold:ice,13)
     });
     d.add(346,72,76,46,"一手戻す",()=>{if(past.length){tubes=past.pop();sel=-1;hint=null;sample("click",.09)}});
     d.add(346,126,76,46,"最初へ",()=>{tubes=first.map(q=>[...q]);past.length=0;sel=-1;hint=null});
     d.top="試験管ごとに、ひとつの色へ";d.tick=()=>{d.label="手数 "+moves;if(g.easy&&!hint&&sel<0)hint=solve(tubes)?.[0]||[]}
   })
 };

 // 16 Final seal: draw the sigil in a single stroke.
 works[46]=g=>{
   g.help="封印の紋章を一筆で描く。点から点へ、すべての線を1回ずつ通る。同じ線は2度通れない。3枚で開く。";
   g.hint="線が奇数本集まる点から始める。なければどこからでも描ける。";g.hold="点を順に押すか、なぞる。矢印とSpaceキーでも選べる";g.limit=100;
   const {ctx:c}=g,P=Array.from({length:8},(_,j)=>({x:240+88*Math.cos(j*Math.PI/4-Math.PI/2),y:146+88*Math.sin(j*Math.PI/4-Math.PI/2)}));
   const id=(a,b)=>a<b?a*8+b:b*8+a;
   return desk(g,15,3,(d,round)=>{
     const size=[8,10,12][round];let trail;
     do{trail=[g.int(8)];const used=new Set();while(trail.length<=size){const a=trail.at(-1),q=[0,1,2,3,4,5,6,7].filter(b=>b!==a&&!used.has(id(a,b)));if(!q.length)break;const b=q[g.int(q.length)];used.add(id(a,b));trail.push(b)}}while(trail.length<=size);
     const edges=new Map(trail.slice(1).map((b,j)=>[id(trail[j],b),false])),deg=j=>trail.slice(1).reduce((n,b,k)=>n+(b===j)+(trail[k]===j),0),odd=[...P.keys()].filter(j=>deg(j)%2);
     let path=[],down=false;d.trail=trail;d.points=P;
     const free=(a,b)=>edges.get(id(a,b))===false,reset=()=>{path=[];for(const k of edges.keys())edges.set(k,false)};
     const visit=j=>{
       if(!deg(j)||d.busy)return;
       if(!path.length){path=[j];sample("click",.1);return}
       const a=path.at(-1);if(a===j)return;
       if(path.at(-2)===j&&!free(a,j)){edges.set(id(a,j),false);path.pop();sample("click",.06);return}
       if(!free(a,j))return;edges.set(id(a,j),true);path.push(j);d.good(path.length*.6);
       if([...edges.values()].every(Boolean))d.done("封印 "+(round+1)+" 解除");
       else if(![...P.keys()].some(b=>free(j,b)))g.say("行き止まり　一つ前の点を押すと戻れる",1.8)
     };
     P.forEach((q,j)=>d.add(q.x-21,q.y-21,42,42,"",()=>visit(j),false));
     d.add(54,196,74,40,"やり直し",reset);
     d.press=(x,y)=>{const j=P.findIndex(q=>Math.hypot(q.x-x,q.y-y)<25);if(j<0)return false;visit(j);down=true;return true};
     d.drag=f=>{if(!f){down=false;return}if(!down)return;const j=P.findIndex(q=>Math.hypot(q.x-f.x,q.y-f.y)<17);if(j>=0&&path.at(-1)!==j&&path.at(-2)!==j)visit(j)};
     d.top="すべての線を、一筆でなぞれ";let cursor=0;
     d.keys=code=>{
       // Arrows walk around the circle; the centre is empty.
       const v={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[code];if(v){cursor=(cursor+v+8)%8;sample("click",.05);return true}
       if(code==="Space"||code==="Enter"){visit(cursor);return true}if(code==="Backspace"){reset();return true}
     };d.cursor=()=>cursor;
     d.tick=()=>{d.label="残り "+[...edges.values()].filter(v=>!v).length+"本"};
     d.scene=()=>{
       D(c,240,146,104,"#2a0f1c");D(c,240,146,101,"#160b16");
       for(const [k,on] of edges){const a=P[k>>3],b=P[k&7];L(c,a.x,a.y,b.x,b.y,ink,8);L(c,a.x,a.y,b.x,b.y,on?gold:"#7a4655",on?5:3);if(on)L(c,a.x,a.y,b.x,b.y,white,1)}
       P.forEach((q,j)=>{if(!deg(j))return;const now=path.at(-1)===j,can=path.length?free(path.at(-1),j):true;D(c,q.x,q.y,15,ink);D(c,q.x,q.y,13,now?gold:can?red:"#5b3947");D(c,q.x,q.y,8,ink);if(now)D(c,q.x,q.y,5,white);
         if(!path.length&&g.easy&&(!odd.length||odd.includes(j)))T(c,q.x,q.y+5,"始",gold,12);if(cursor===j)for(const [u,v] of [[-17,-17],[13,-17],[-17,13],[13,13]])R(c,q.x+u,q.y+v,5,5,ice)});
       T(c,392,70,"紋章",gold,12);for(let k=0;k<3;k++){D(c,392,96+k*34,12,ink);D(c,392,96+k*34,10,k<round||k===round&&d.busy?gold:"#4c2534")}
     }
   })
 };
 return works
})();
