"use strict";
// 工区対抗戦: all pictures. A plot is 64 dots wide. Sprites come from siege-atlas.webp (see siege-atlas.js);
// the ground is laid from its textures in blocks, and light is painted over everything at the end.
const siegeArt=(()=>{
  const Z=64,H=32,B=24,BLOCK=8,cache=new Map(),{ramps,ink,easel}=pixelKit,S=siege,{N}=S,map={...siegeAtlas,...siegeRanks};
  const teams=["red","blue"],glow=["#ff8a5c","#8fe4f2"],tag=["r","b"];
  const make=(key,w,h,fn)=>{let c=cache.get(key);if(!c){c=document.createElement("canvas");c.width=w;c.height=h;fn(c.getContext("2d"),c);cache.set(key,c)}return c};
  function sheet(key,w,h,paint){return make(key,w,h,g=>{const e=easel(w,h);paint(e);e.print(g)})}

  // ---- The atlas ---------------------------------------------------------
  const file=new Image(),image=document.createElement("canvas"),half=document.createElement("canvas");let small=false;let ready=false;const queue=[];
  // Drawn from a canvas, the sheet costs a tenth of what the file itself does.
  file.onload=()=>{image.width=file.naturalWidth;image.height=file.naturalHeight;image.getContext("2d").drawImage(file,0,0);half.width=image.width/2;half.height=image.height/2;const q=half.getContext("2d");q.imageSmoothingQuality="high";q.drawImage(file,0,0,half.width,half.height);ready=true;for(const fn of queue.splice(0))fn()};
  const load=()=>{if(!file.src)file.src="siege-atlas.webp?v=3"},then=fn=>{load();ready?fn():queue.push(fn)};
  // The looks of level 10 and up lie on a sheet of their own, which is fetched when the first building comes near them.
  const crown=new Image(),crowns=document.createElement("canvas"),crownsHalf=document.createElement("canvas"),waiting=[];let crowned=false;
  crown.onload=()=>{for(const [c,k] of [[crowns,1],[crownsHalf,2]]){c.width=crown.naturalWidth/k;c.height=crown.naturalHeight/k;const q=c.getContext("2d");q.imageSmoothingQuality="high";q.drawImage(crown,0,0,c.width,c.height)}crowned=true;for(const fn of waiting.splice(0))fn()};
  crown.onerror=()=>setTimeout(()=>{if(!crowned)crown.src="siege-ranks.webp?v=1&t="+Date.now()},4000);
  const fetchCrowns=fn=>{if(!crown.src)crown.src="siege-ranks.webp?v=1";if(fn)crowned?fn():waiting.push(fn)};
  function put(g,name,x,y,k=1){const a=map[name];if(!a||!ready)return;const top=siegeRanks[name];if(top&&!crowned)return;const image=top?crowns:sheets[0],half=top?crownsHalf:sheets[1];if(small)g.drawImage(half,a[0]/2,a[1]/2,a[2]/2,a[3]/2,x-a[4]*k,y-a[5]*k,a[2]*k,a[3]*k);else g.drawImage(image,a[0],a[1],a[2],a[3],x-a[4]*k,y-a[5]*k,a[2]*k,a[3]*k)}
  const sheets=[image,half];
  // Seen from far away, half the dots are enough.
  const far=(v,z)=>{small=v;if(z)fine=2**Math.ceil(Math.log2(z)-.01)};
  // Screen dots per world dot, rounded up to a power of two: what the small copies below are made for.
  let fine=1;
  const single=name=>make("one"+name,map[name][2],map[name][3],g=>put(g,name,map[name][4],map[name][5]));
  function putFlash(g,name,x,y,col="#fff9e4"){
    if(!map[name]||!ready)return;const a=map[name],c=make("fl"+name+col,a[2],a[3],q=>{q.drawImage(single(name),0,0);q.globalCompositeOperation="source-atop";q.globalAlpha=.6;q.fillStyle=col;q.fillRect(0,0,a[2],a[3])});g.drawImage(c,x-a[4],y-a[5]);
  }

  // ---- Ground ------------------------------------------------------------
  // Everything about one yard's soil that does not change is laid in blocks of 8 by 8 plots, only where someone looks.
  const blocks=new Map(),step=4;
  function noise(seed){
    const r=S.dice(seed),L=64,grid=Float32Array.from({length:L*L},()=>r()),mix=(a,b,t)=>a+(b-a)*t*t*(3-2*t);
    return (x,y)=>{const X=Math.floor(x),Y=Math.floor(y),q=(i,j)=>grid[(j&63)*L+(i&63)];return mix(mix(q(X,Y),q(X+1,Y),x-X),mix(q(X,Y+1),q(X+1,Y+1),x-X),y-Y)};
  }
  function soil(s){
    if(s.soil)return s.soil;const n=noise(s.seed*3+11),m=noise(s.seed*5+3),shore=s.flip?0:N-1,wet=[];
    s.map.forEach((v,i)=>{if(v===S.WATER)wet.push(i)});
    const near=new Map();for(const i of wet)for(let y=-1;y<2;y++)for(let x=-1;x<2;x++){const a=S.X(i)+x,b=S.Y(i)+y;if(s.g.inside(a,b)){const k=S.at(a,b);(near.get(k)||near.set(k,[]).get(k)).push(i)}}
    const cy=s.g.cy,rough=(x,y)=>n(x*1.7,y*1.7)*.6+m(x*4.3,y*4.3)*.4;
    // A worn road leads from the headquarters to each bridge.
    const bend=S.C+(shore-S.C)*.55,ways=s.solo?[]:s.spans.flatMap(r=>[[S.C,cy,bend,r],[bend,r,shore,r]]).map(([a,b,c,e])=>[a,b,c-a,e-b,(c-a)**2+(e-b)**2||1]);
    const road=(x,y)=>{let d=81;for(let n=0;n<ways.length;n++){const w=ways[n],u=w[2],v=w[3];let k=((x-w[0])*u+(y-w[1])*v)/w[4];k=k<0?0:k>1?1:k;const p=w[0]+u*k-x,q=w[1]+v*k-y,e=p*p+q*q;if(e<d)d=e}return Math.sqrt(d)};
    const value={n,m,near,rough,
      // Far from a road the second half can only be below zero, and all that counts is which side of zero it is.
      dirt:(x,y)=>{const wild=n(x*.33+9,y*.33)*.7+m(x*1.3,y*1.3)*.42-.62;if(wild>0)return wild;const near=(1.15-road(x,y))*.5;return near<=-.35?-1:Math.max(wild,near+(rough(x,y)-.5)*.7)},
      plaza:(x,y)=>{const d=3.1-Math.max(Math.abs(x-S.C),Math.abs(y-cy));return d<=-1.05?-1:d+(rough(x,y)-.5)*2.1},
      water:(x,y)=>{const list=near.get(S.at(Math.max(0,Math.min(N-1,Math.floor(x+.5))),Math.max(0,Math.min(s.g.h-1,Math.floor(y+.5)))));if(!list)return -1;let d=9;for(const i of list){const a=Math.max(0,Math.abs(x-S.X(i))-.5),b=Math.max(0,Math.abs(y-S.Y(i))-.5);d=Math.min(d,Math.hypot(a,b))}return .16-d+(rough(x,y)-.5)*.42}};
    Object.defineProperty(s,"soil",{value,configurable:true,enumerable:false});return value;
  }
  // ---- Mountains and woods ----------------------------------------------
  // Plots of rock that touch are one mountain, or one wood. Which of the two never changes, even when a part is cleared.
  function masses(s){
    if(s.masses)return s.masses;const value=new Map(),was=new Set(s.dug),rock=i=>s.map[i]===S.ROCK||was.has(i),roll=S.dice(s.seed*13+7);
    for(let i=0;i<s.g.cells;i++)if(rock(i)&&!value.has(i)){
      const kind=s.style!==2&&roll(5)<2?"wood":"hill",list=[i];value.set(i,kind);
      for(let n=0;n<list.length;n++)for(let y=-1;y<2;y++)for(let x=-1;x<2;x++){const a=S.X(list[n])+x,b=S.Y(list[n])+y,k=s.g.inside(a,b)?S.at(a,b):-1;if(k>=0&&rock(k)&&!value.has(k)){value.set(k,kind);list.push(k)}}
      if(kind==="wood")continue;
      // The summit stands on the plot with the most company; from there the ridge falls away on both sides.
      const own=new Set(list),near=k=>s.g.around[k].filter(a=>own.has(a)),top=list.reduce((a,k)=>near(k).length>near(a).length?k:a),line=[top],fall=new Map([[top,0]]);
      for(const k of line)for(const a of near(k))if(!fall.has(a)){fall.set(a,fall.get(k)+1);line.push(a)}
      for(const k of list)value.set(k,list.length>1?Math.max(34,58+Math.min(6,list.length)*5-(fall.get(k)??2)*21):46);
    }
    Object.defineProperty(s,"masses",{value,configurable:true,enumerable:false});return value;
  }
  // How deep a spot lies inside its mass, in plots; below 0 is outside.
  function depth(is,x,y){
    const a=Math.floor(x),b=Math.floor(y);if(!is(a,b))return -1;let d=1.4;
    for(let j=b-1;j<b+2;j++)for(let i=a-1;i<a+2;i++)if(!is(i,j)){const u=Math.max(i-x,0,x-i-1),v=Math.max(j-y,0,y-j-1),e=Math.hypot(u,v);if(e<d)d=e}
    return d;
  }
  // Rock from shade to light, then what lies on the peaks.
  const crags=[["#191a24","#272935","#383a47","#4d4f5a","#676869","#85847a","#a5a18e"],["#1b2132","#2b3449","#3f4c62","#596a80","#8199ad","#bfd3de","#f2fbff"],["#21141a","#341f23","#4d2d2c","#6b4036","#8b5843","#ab7655","#cd9a72"]];
  // A mountain is a crest line through the middles of its plots, with one slope falling away on every side.
  // The crests around a plot: [x, y, run, rise, height here, height there, reach]. A square of four is filled by a dome.
  function crests(s,is,x,y){
    const mass=masses(s),list=[],spot=(a,b)=>{const v=(a*7349+b*9151+s.seed%997*31>>>0)%9973;return [a+.5+(v%9-4)*.022,b+.52+(v%7-3)*.02,mass.get(S.at(a,b))+v%11-5]};
    // Only what can reach this plot.
    const add=([X,Y,h],[u,v,k],r)=>{const f=r*1.15;if(Math.max(X,u)+f>x&&Math.min(X,u)-f<x+1&&Math.max(Y,v)+f>y&&Math.min(Y,v)-f<y+1)list.push([X,Y,u-X,v-Y,h,k,r])};
    for(let b=y-2;b<y+3;b++)for(let a=x-2;a<x+3;a++)if(is(a,b)){
      const p=spot(a,b),e=is(a+1,b),d=is(a,b+1),o=is(a+1,b+1);if(!e&&!d&&!is(a-1,b)&&!is(a,b-1))add(p,p,.62);
      if(e)add(p,spot(a+1,b),.62);if(d)add(p,spot(a,b+1),.62);
      if(e&&d&&o){const l=[p,spot(a+1,b),spot(a,b+1),spot(a+1,b+1)],m=[a+1,b+1,Math.max(...l.map(q=>q[2]))+15];for(const q of l)add(m,q,.8)}
      else{if(o&&!e&&!d)add([p[0],p[1],p[2]*.7],[a+1.5,b+1.5,mass.get(S.at(a+1,b+1))*.7],.46);if(is(a-1,b+1)&&!d&&!is(a-1,b))add([p[0],p[1],p[2]*.7],[a-.5,b+1.5,mass.get(S.at(a-1,b+1))*.7],.46)}
    }
    return list;
  }
  // Heights of the rock in and around one block, on a grid of 2 dots, or null where there is none.
  const FINE=32,PAD=1;
  function* relief(s,is,x0,y0){
    const w=(BLOCK+2*PAD)*FINE,h=(BLOCK+3+PAD)*FINE,so=soil(s);let high=null;
    for(let b=y0-PAD;b<y0+BLOCK+3;b++)for(let a=x0-PAD;a<x0+BLOCK+PAD;a++){
      let some=false;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++)some||=is(a+u,b+v);if(!some)continue;
      yield;high||=new Float32Array(w*h);const part=slope(s,is,a,b);
      for(let j=0;j<FINE;j++)high.set(part.subarray(j*FINE,(j+1)*FINE),((b-y0+PAD)*FINE+j)*w+(a-x0+PAD)*FINE);
    }
    return high&&{high,w,h,taken:new Uint8Array(w*(BLOCK*FINE))};
  }
  // Works out the slopes of a whole yard in idle moments, so that a new block has little left to do.
  function warm(s,is){
    if(s.warmed||!window.requestIdleCallback)return;Object.defineProperty(s,"warmed",{value:true,configurable:true,enumerable:false});
    const list=[];s.map.forEach((v,i)=>{const x=S.X(i),y=S.Y(i);for(let b=y-1;b<y+2;b++)for(let a=x-1;a<x+2;a++)if(is(a,b)){list.push([x,y]);return}});
    const go=idle=>{while(list.length&&idle.timeRemaining()>3)slope(s,is,...list.pop());if(list.length)requestIdleCallback(go)};requestIdleCallback(go);
  }
  // The heights of one plot. They are kept with the yard, so that clearing a plot only works out the few around it again.
  function slope(s,is,a,b){
    if(!s.slopes)Object.defineProperty(s,"slopes",{value:new Map(),configurable:true,enumerable:false});
    let mask=0;for(let v=-2;v<4;v++)for(let u=-2;u<4;u++)mask=mask*2+is(a+u,b+v);
    const id=b*99+a,old=s.slopes.get(id);if(old?.mask===mask)return old.part;
    const part=new Float32Array(FINE*FINE),so=soil(s),list=crests(s,is,a,b);
    for(let j=0;j<FINE;j++)for(let i=0;i<FINE;i++){
        const x=a+(i+.5)/FINE,y=b+(j+.5)/FINE;let best=0,wide=0,top=1;
        for(const [px,py,u,v,h0,h1,r] of list){
          const l=u*u+v*v,k=l?Math.max(0,Math.min(1,((x-px)*u+(y-py)*v)/l)):0,dx=x-px-u*k,dy=y-py-v*k,d=dx*dx+dy*dy;if(d>r*r*1.3)continue;
          const t=1-Math.sqrt(d)/r,H=(h0+(h1-h0)*k)*(l?1-k*(1-k):1),up=H*t*(.62+.38*t);if(up>best){best=up;top=H}wide=Math.max(wide,t);
        }
        if(!best)continue;
        // Spurs: the slope swells and sinks across the way down, so that light and shade alternate.
        const f=so.n(x*4.1+7,y*2.3+3)*3+so.m(x*2.2,y*2.2)*1.4,spur=Math.abs(f%1-.5)*2,side=Math.min(1,Math.max(0,1-best/top)*2.2),t=wide+(so.rough(x*2.4,y*2.4)-.5)*.3;
        if(t<=.04)continue;
        const crag=(so.m(x*7,y*7)-.5)*7;
        part[j*FINE+i]=Math.max(3,best*(1-.42*spur*side)+crag*Math.min(1,t*3)+5*t);
      }
    s.slopes.set(id,{mask,part});return part;
  }
  // One line of plots of a mountain, painted from the back to the front, each dot raised by its height.
  const rgb=c=>parseInt(c.slice(1),16),swap=v=>(255<<24|(v&255)<<16|v&65280|v>>16)>>>0,tint=c=>swap(rgb(c));
  const hues=crags.map(l=>l.map(tint)),grass=["#33422a","#46592f","#627440","#84934f"].map(tint),snow=["#8fabc4","#c3d6e4","#e6f1f8","#ffffff"].map(tint),line=tint("#100f1e");
  // One strip serves every block.
  let strip=null,dots=null;
  function ridge(g,s,rock,x0,y0,row){
    const {high,w,taken}=rock,W=BLOCK*FINE,so=soil(s),pal=hues[s.style],from=(row-y0+PAD)*FINE;let some=false;
    for(let n=from*w,e=n+FINE*w;n<e&&!some;n++)some=high[n]>0;if(!some)return;
    const REACH=72,top=(row-y0)*FINE-REACH,tall=REACH+FINE+2,c=strip||=Object.assign(document.createElement("canvas"),{width:W,height:tall}),q=c.getContext("2d",{willReadFrequently:true}),img=dots||=q.createImageData(W,tall),out=new Uint32Array(img.data.buffer);out.fill(0);
    let l=W,t=tall,e=0,f=0;// the part of the strip in use
    for(let j=0;j<FINE;j++)for(let i=0;i<W;i++){
      const n=(from+j)*w+i+PAD*FINE,h=high[n];if(!h)continue;
      const dx=high[n+2]-high[n-2],dy=(high[n+2*w]||0)-(high[n-2*w]||0),x=x0+i/FINE,y=row+j/FINE;
      // Light from the top left; steps of shade, never a smooth blend.
      const up=Math.min(1,h/80),tilt=Math.max(-1,Math.min(1,dx*.085-dy*.012)),grain=(so.m(x*11,y*11)-.5)*.9;
      let k=Math.max(1,Math.min(6,Math.round(2.7+tilt*2.5+up*1.1+grain))),ink=pal[k];
      if(s.style===0&&h<34+(so.rough(x*3,y*3)-.5)*34)ink=grass[Math.max(0,Math.min(3,k-2))];
      else if(s.style===1&&h>30+(so.rough(x*3,y*3)-.5)*30)ink=snow[Math.max(0,Math.min(3,k-2))];
      const foot=!high[n+w]||!high[n+1]||!high[n-1];if(foot&&h<14)ink=line;
      const head=REACH+j-Math.round(h/2),low=REACH+j+1;
      for(let v=Math.max(0,head);v<low;v++)out[v*W+i]=ink;
      if(i<l)l=i;if(i>e)e=i;if(head<t)t=head;if(low>f)f=low;
    }
    // A dark rim against the ground, but not where the mountain goes on behind.
    const seen=(i,v)=>{const y=top+v;return y>=0&&y<BLOCK*FINE&&taken[y*w+i]};
    l=Math.max(0,l-1);t=Math.max(0,t-1);e=Math.min(W,e+2);f=Math.min(tall,f+1);if(e<=l)return;
    const rim=[],body=o=>out[o]&&out[o]!==line;
    for(let v=t;v<f;v++)for(let i=l;i<e;i++){const o=v*W+i;if(!out[o]&&!seen(i,v)&&(body(o+W)||i&&body(o-1)||i<W-1&&body(o+1)))rim.push(o)}
    for(const o of rim)out[o]=line;
    for(let v=t;v<f;v++)for(let i=l;i<e;i++){const y=top+v;if(out[v*W+i]&&y>=0&&y<BLOCK*FINE)taken[y*w+i]=1}
    q.putImageData(img,0,0,l,t,e-l,f-t);g.drawImage(c,l,t,e-l,f-t,l*2,(top+t)*2,(e-l)*2,(f-t)*2);
  }
  // The stray boulders of the red land, in its own colour.
  function boulder(name){const a=map[name];return make("red"+name,a[2],a[3],g=>{g.drawImage(single(name),0,0);g.globalCompositeOperation="color";g.fillStyle="#8b5843";g.fillRect(0,0,a[2],a[3]);g.globalCompositeOperation="destination-in";g.drawImage(single(name),0,0)})}
  const texture=name=>name==="calm"?calm():make("tx"+name,map[name][2],map[name][3],g=>g.drawImage(image,...map[name].slice(0,4),0,0,map[name][2],map[name][3]));
  // Names a block of soil, with the plots that were cleared in it or beside it.
  const plate=(s,bx,by)=>[s.seed,s.style,+s.flip,s.g.h,s.side,bx,by,...s.dug.filter(i=>{const x=S.X(i)-bx*BLOCK,y=S.Y(i)-by*BLOCK;return x>-4&&x<BLOCK+4&&y>-4&&y<BLOCK+4})].join();
  // A block is laid in small steps. until: the moment to stop at; what is left goes on at the next call.
  const laying=new Map();
  function block(s,bx,by,until=Infinity){
    const key=plate(s,bx,by);let c=blocks.get(key);
    if(c){blocks.delete(key);blocks.set(key,c);return c}
    if(!ready)return null;
    let job=laying.get(key);if(!job){if(laying.size>5)laying.delete(laying.keys().next().value);laying.set(key,job=lay(s,bx,by))}
    for(;;){const step=job.next();if(step.done){c=step.value;break}if(performance.now()>=until)return null}
    laying.delete(key);while(blocks.size>56)blocks.delete(blocks.keys().next().value);
    blocks.set(key,c);return c;
  }
  function* lay(s,bx,by){
    let c;const W=BLOCK*Z,q=W/step,x0=bx*BLOCK,y0=by*BLOCK,so=soil(s);c=document.createElement("canvas");c.width=c.height=W;
    const g=c.getContext("2d"),spread=(g,name)=>{g.fillStyle=g.createPattern(texture(name),"repeat");g.fillRect(0,0,W,W)};
    spread(g,"g"+s.style+"a");
    const t=document.createElement("canvas"),m=document.createElement("canvas"),tg=t.getContext("2d"),mg=m.getContext("2d");t.width=t.height=W;m.width=m.height=q;tg.imageSmoothingEnabled=g.imageSmoothingEnabled=false;
    // A second texture is cut out with a ragged edge; its rim gets a dark line below and a light one above.
    const cut=function*(value,name,low,high){
      const img=mg.createImageData(q,q),v=new Float32Array((q+2)*(q+2));let some=false;
      for(let j=-1;j<=q;j++){if(!(j&7))yield;for(let i=-1;i<=q;i++){const a=value(x0+(i+.5)*step/Z-.5,y0+(j+.5)*step/Z-.5);v[(j+1)*(q+2)+i+1]=a;if(a>0)some=true}}
      if(!some)return;
      const on=(i,j)=>v[(j+1)*(q+2)+i+1]>0;
      const edge=[];for(let j=0;j<q;j++)for(let i=0;i<q;i++){if(on(i,j))img.data[(j*q+i)*4+3]=255;else if(on(i,j-1)||on(i-1,j))edge.push(i,j,low);else if(on(i,j+1)||on(i+1,j))edge.push(i,j,high)}
      yield;mg.putImageData(img,0,0);
      tg.globalCompositeOperation="copy";tg.fillStyle=tg.createPattern(texture(name),"repeat");tg.fillRect(0,0,W,W);tg.globalCompositeOperation="destination-in";tg.drawImage(m,0,0,W,W);g.drawImage(t,0,0);
      for(let n=0;n<edge.length;n+=3){g.fillStyle=edge[n+2];g.fillRect(edge[n]*step,edge[n+1]*step,step,step)}
    };
    yield* cut(so.dirt,"g"+s.style+"b","#0a081438","#fff4d81e");yield* cut(so.plaza,"cob","#0a081470","#fff4d830");yield* cut(so.water,"calm",["#c9b98a","#eef8fa","#b98d68"][s.style],["#5a4a3c","#8fb4cc","#4a3030"][s.style]);
    // The plots: a groove along the top and left of each one, with light caught on its far side.
    g.fillStyle="#0a081499";for(let n=0;n<W;n+=Z){g.fillRect(n,0,2,W);g.fillRect(0,n,W,2)}
    g.fillStyle="#fff4d82a";for(let n=0;n<W;n+=Z){g.fillRect(n+2,0,2,W);g.fillRect(0,n+2,W,2)}
    // The shade of a mountain, and the dark floor of a wood.
    const mass=masses(s),part=kind=>(x,y)=>s.g.inside(x,y)&&s.map[S.at(x,y)]===S.ROCK&&(kind==="wood")===(mass.get(S.at(x,y))==="wood"),hill=part("hill"),wood=part("wood");
    let rocky=false;for(let y=y0-1;y<=y0+BLOCK;y++)for(let x=x0-1;x<=x0+BLOCK;x++)rocky||=hill(x,y)||wood(x,y);
    if(rocky)for(let j=0;j<q;j++)for(let i=0;i<q;i++){
      if(!i&&!(j&7))yield;
      const x=x0+(i+.5)*step/Z,y=y0+(j+.5)*step/Z,a=Math.floor(x),b=Math.floor(y);
      if(hill(Math.floor(x-.2),Math.floor(y-.1))&&!hill(a,b)&&so.rough(x*2,y*2)>.3){g.fillStyle="#0a081466";g.fillRect(i*step,j*step,step,step)}
      else if(wood(a,b)&&depth(wood,x,y)+(so.rough(x*2,y*2)-.5)*.5>.12){g.fillStyle=s.style===1?"#1d2b3acc":(i+j)%5?"#1c2a1edd":"#2d3f27dd";g.fillRect(i*step,j*step,step,step)}
    }
    const rock=yield* relief(s,hill,x0,y0);warm(s,hill);
    // Things that stand on the ground, back to front. Neighbours reach into this block.
    const roll=S.dice(s.seed*7+1),kind=Uint32Array.from({length:s.g.cells},()=>roll(1e6));
    const at=(i,name,dx=0,dy=0,k=1)=>put(g,name,(S.X(i)-x0)*Z+H+dx,(S.Y(i)-y0)*Z+H+dy,k);
    for(let y=y0-1;y<y0+BLOCK+3;y++){yield;if(rock)ridge(g,s,rock,x0,y0,y);const trees=[];for(let x=x0-2;x<x0+BLOCK+2;x++){
      if(!s.g.inside(x,y))continue;const i=S.at(x,y),v=s.map[i],r=kind[i];
      if(v===S.ROCK){
        // A wood closes the gaps between its plots: a tree on every plot, and one on each line where two of them meet.
        if(wood(x,y)){const tree=(dx,dy,n,k)=>trees.push([i,"pine"+(s.style===1?2+n%2:n%2),dx,dy,k]);
          tree(r%13-6,r%7+6,r,.92);tree(-20+r%7,-12+r%5,r>>3,.74);if(wood(x+1,y))tree(32+r%7-3,r%9-2,r>>2,.86);else tree(17,-9+r%5,r>>4,.7);if(wood(x,y+1))tree(r%15-7,33,r>>5,.8)}
      }
      else if(S.deposit(v))at(i,"lump_"+{[S.ORE]:"ore",[S.STONE]:"stone",[S.COAL]:"coal",[S.PADDY]:"paddy"}[v]+r%2);
      else if(!v&&s.g.rim(i)&&(s.solo||s.spans.every(b=>Math.abs(b-y)>2||Math.abs(x-(s.flip?0:N-1))>4))){
        const n=r%100;if(n>7&&n<26&&s.style===2){const a=map["rock"+n%3];g.drawImage(boulder("rock"+n%3),(x-x0)*Z+H+r%21-10-a[4],(y-y0)*Z+H+r%17-4-a[5])}else if(n<26)at(i,s.style===2?"stump":s.style===1?"pine"+(2+n%2):n<16?"pine"+n%2:"birch"+n%2,r%21-10,r%17-4);else if(n<30)at(i,["barrel","crate","wagon","lampost"][n%4],r%13-6,r%9);else if(n<42&&s.style!==1)at(i,"bush",r%25-12,r%19-6,.8)}
      else if(!v&&r%100<5&&s.style===0)at(i,"bush",r%31-15,r%25-8,.55);
    }
      trees.sort((a,b)=>a[3]-b[3]);for(const t of trees)at(...t)}
    return c;
  }
  // The same soil for a view from further away: a half or a quarter of the dots. These are small enough to keep.
  const minis=new Map();
  function soilAt(s,bx,by,level,make=true,until=Infinity){
    if(level===1)return make||blocks.has(plate(s,bx,by))?block(s,bx,by,until):null;
    const key=plate(s,bx,by)+"/"+level;let c=minis.get(key);if(c||!make)return c||null;
    const from=soilAt(s,bx,by,level*2,true,until);if(!from)return null;
    if(minis.size>420)minis.clear();c=document.createElement("canvas");c.width=c.height=BLOCK*Z*level;const g=c.getContext("2d",{alpha:false});g.imageSmoothingQuality="high";g.drawImage(from,0,0,c.width,c.height);minis.set(key,c);return c;
  }
  // Still water: four close shades in slow, broad shapes and a few short glints. 256 dots, and its edges meet.
  function calm(){
    return make("calm",256,256,g=>{
      const q=64,roll=S.dice(977),tau=Math.PI*2,waves=[[1,1,1],[2,-1,.7],[1,-2,.6],[3,1,.4],[2,3,.3],[4,-2,.2]].map(([a,b,k])=>[a,b,k,roll()*tau]);
      const at=(x,y)=>waves.reduce((v,[a,b,k,p])=>v+k*Math.sin((a*x+b*y)/q*tau+p),0)/3.2;
      for(let y=0;y<q;y++)for(let x=0;x<q;x++){const v=(at(x+3*Math.sin(y/q*tau*2),y)+1)*1.9+((x+y&1)-.5)*.16;g.fillStyle=["#234a6b","#285273","#2d5a7b","#326283"][Math.max(0,Math.min(3,Math.floor(v)))];g.fillRect(x*4,y*4,4,4)}
      for(let n=0;n<9;n++){const x=roll(q-8),y=2+n*7,l=3+roll(4);g.fillStyle="#4d7f9c";g.fillRect(x*4,y*4,l*4,4);g.fillStyle="#3b6d8d";g.fillRect((x+1)*4,(y+1)*4,(l-1)*4,4)}
    });
  }
  // The river between the two banks, with a bridge at each crossing. It never changes, so it is painted once in lengths of 8 plots.
  function reach(n){
    const W=S.BANK*Z,L=BLOCK*Z;return make("reach"+n,W,L,g=>{
      g.fillStyle=g.createPattern(calm(),"repeat");g.fillRect(0,0,W,L);
      // Deep in the middle, shallow by the banks.
      for(let x=0;x<W;x+=8){const e=Math.min(x,W-8-x)/W*2;g.fillStyle=e<.32?`rgba(112,176,176,${(.26*(1-e/.32)).toFixed(3)})`:`rgba(12,28,58,${(.3*(e-.32)).toFixed(3)})`;g.fillRect(x,0,8,L)}
      for(let j=0;j<L;j+=8){const y=n*L+j,a=10+Math.round((Math.sin(y*.013)+Math.sin(y*.041+1))*5),b=10+Math.round((Math.sin(y*.017+4)+Math.sin(y*.037))*5);
        g.fillStyle="#8fc0c43c";g.fillRect(a+4,j,7,8);g.fillRect(W-b-11,j,7,8);g.fillStyle="#2b2832";g.fillRect(0,j,a+4,8);g.fillRect(W-b-4,j,b+4,8);g.fillStyle="#63606a";g.fillRect(0,j,a,8);g.fillRect(W-b,j,b,8);g.fillStyle="#97949a";g.fillRect(a-3,j,3,y%24?8:5);g.fillRect(W-b,j,3,y%24?8:5)}
    });
  }
  function river(g,h,spans,y0,y1){
    const L=BLOCK*Z,low=Math.min(h*Z,y1);
    for(let n=Math.max(0,Math.floor(y0/L));n*L<low;n++){const c=reach(n),t=Math.min(L,h*Z-n*L);g.drawImage(c,0,0,c.width,t,0,n*L,c.width,t)}
    for(const r of spans)if((r+2)*Z>y0&&(r-2)*Z<y1)put(g,"bridge",S.BANK*H,r*Z+H);
  }
  // The rail from a digger to its lump.
  function track(g,ax,ay,bx,by){
    const flat=ay===by,x=Math.min(ax,bx),y=Math.min(ay,by),n=Math.max(Math.abs(bx-ax),Math.abs(by-ay)),r=(p,q,w,h,c)=>{g.fillStyle=c;flat?g.fillRect(x+p,y+q,w,h):g.fillRect(x+q,y+p,h,w)};
    r(0,-15,n,30,"#0a081440");for(let k=3;k<n;k+=11){r(k,-14,6,28,"#38201a");r(k,-14,5,26,"#7c5230");r(k+1,-13,2,24,"#a07244")}for(const q of [-9,6]){r(0,q+2,n,3,"#0c0b16");r(0,q,n,3,"#8fa9bd");r(0,q,n,1,"#f4fff4")}
  }
  // The clouds over everything nobody has reached yet.
  function fog(s,circles){
    const k=4,W=N*k,T=s.g.h*k,c=document.createElement("canvas"),g=c.getContext("2d");c.width=W;c.height=T;
    const img=g.createImageData(W,T),d=img.data,n=noise(s.seed+5);
    for(let y=0;y<T;y++)for(let x=0;x<W;x++){
      let far=9;for(const [a,b,r] of circles){const v=Math.hypot(x/k-a-.5,y/k-b-.5)-r;if(v<far)far=v}
      const cloud=n(x/15,y/15)*.55+n(x/6+3,y/6+7)*.3+n(x/2.6,y/2.6+20)*.15,a=Math.max(0,Math.min(1,(far+.9+(cloud-.5)*1.6)/1.9)),i=(y*W+x)*4,l=Math.max(0,cloud-.22);
      d[i]=30+l*120;d[i+1]=36+l*128;d[i+2]=54+l*150;d[i+3]=a*a*(3-2*a)*226;
    }
    g.putImageData(img,0,0);return c;
  }

  // The same cloud without an end, for the space around the map. Its edges meet.
  function beyond(g,ox,oy,z,W,V){
    const c=make("beyond",120,120,g=>{
      const roll=S.dice(431),layer=n=>{const a=Array.from({length:n*n},()=>roll()),q=(x,y)=>a[y%n*n+x%n],m=(a,b,t)=>a+(b-a)*t*t*(3-2*t);return (x,y)=>{const u=x*n/120,v=y*n/120,X=Math.floor(u),Y=Math.floor(v);return m(m(q(X,Y),q(X+1,Y),u-X),m(q(X,Y+1),q(X+1,Y+1),u-X),v-Y)}},a=layer(8),b=layer(20),e=layer(40);
      for(let y=0;y<120;y++)for(let x=0;x<120;x++){const l=Math.max(0,a(x,y)*.55+b(x,y)*.3+e(x,y)*.15-.22)*.8;g.fillStyle=`rgb(${22+l*100|0},${26+l*108|0},${40+l*128|0})`;g.fillRect(x,y,1,1)}
    }),k=Z/4*z;
    g.save();g.imageSmoothingEnabled=true;g.setTransform(k,0,0,k,ox,oy);g.fillStyle=g.createPattern(c,"repeat");g.fillRect(-ox/k,-oy/k,W/k,V/k);g.restore();
  }

  // ---- Light -------------------------------------------------------------
  const beam=c=>make("beam"+c,128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,c);r.addColorStop(.25,c+"a8");r.addColorStop(.55,c+"3c");r.addColorStop(1,c+"00");g.fillStyle=r;g.fillRect(0,0,128,128)});
  const shine=(g,x,y,r,c,a=1)=>{g.globalAlpha=a;g.drawImage(beam(c),x-r,y-r,r*2,r*2);g.globalAlpha=1};

  // ---- Buildings ---------------------------------------------------------
  const tier=lv=>lv>=10?2+Math.min(5,Math.floor(lv/10)):lv>=7?2:lv>=4?1:0,shown=lv=>{if(lv>=8)fetchCrowns();return crowned?tier(lv):Math.min(2,tier(lv))},turrets={cannon:-4,gun:-4,laser:-4},spins={mine:7,quarry:11,coal:6};
  function look(k,team,lv,time=0,live=false){return k+tag[team]+(k==="relay"?0:shown(lv))+(spins[k]?"."+(live?Math.floor(time*spins[k])%3:0):"")}
  // From level 10 on the plinth is higher, and the bright metal of a gun is that of its rank. Per look: dots that the gun is lifted, and the seven tones.
  const lifts=[0,0,0,4,4,8,8,12],metal={gold:"32131a 662a1a 9c4f1e d08328 f2b140 ffd873 fff8c8",steel:"14182a 262f4a 3f5070 607a98 8fa9bd c3d6de f4fff4"};
  const tones=[,,,"08202c 0f4048 1a6a6c 2a9c92 50cbb4 98f2d8 ecfff4","140a2e 2c1656 502a8c 7e48c2 b07ae8 dcb2ff faecff","1c0e12 3a1618 6e2418 b8401c f0701c ffb044 ffeaa0","4c5a78 74869e 9db0be c2d2d6 dfeae6 f2faf2 ffffff","5a2408 a04c10 e08a1c ffb830 ffd85c fff0a0 ffffff"];
  const shades=t=>t.split(" ").map(c=>parseInt(c,16));let sealedSheet=false;
  function gun(name,n){
    if(n<3||!ready||sealedSheet)return null;
    return make("gun"+name+"/"+n,map[name][2],map[name][3],(g,c)=>{
      g.drawImage(single(name),0,0);let d;
      // Opened from a folder, the browser keeps the dots to itself; the gun then stays as it is.
      try{d=g.getImageData(0,0,c.width,c.height)}catch{sealedSheet=true;return}
      const to=shades(tones[n]),swap=new Map();for(const m of ["steel","gold"])if(m==="gold"||/[ab]1\./.test(name))shades(metal[m]).forEach((v,i)=>swap.set(v,to[i]));
      const p=d.data;for(let i=0;i<p.length;i+=4){const v=swap.get(p[i]<<16|p[i+1]<<8|p[i+2]);if(v!=null&&p[i+3]===255){p[i]=v>>16;p[i+1]=v>>8&255;p[i+2]=v&255}}
      g.putImageData(d,0,0);
    });
  }
  function putGun(g,name,n,x,y){const c=gun(name,n),a=map[name];c?g.drawImage(c,x-a[4],y-a[5]):put(g,name,x,y)}
  // A weapon on one of the two roads carries another gun; a ropeway tower carries what it was given.
  const form=b=>{const a=siegeEvo.at(b,"a"),c=siegeEvo.at(b,"b");return b.k==="relay"?a+c?""+a+c:"":a?"a"+a:c?"b"+c:""};
  const face24=a=>((Math.round(-a*12/Math.PI)%24)+24)%24;
  const level=(n,col)=>make("lv"+n+col,String(n).length*8+2,14,g=>{g.imageSmoothingEnabled=false;const c=number(n,col);g.drawImage(c,0,0,c.width*2,c.height*2)});
  function rank(g,x,y,lv){const c=level(lv,lv>=S.maxLevel?"#ffd667":lv>=7?"#ffe6a0":"#ffffff");g.drawImage(c,Math.round(x-c.width/2),y+17)}
  // The bosses' gate: a ring of gold between four black pillars, on a round dais. Painted here, not in the atlas. It stands on [46,62].
  function shrine(team,lv){
    const t=tier(lv),m=teams[team],n=Math.max(0,t-2),gold=["gold","aqua","violet","fire","bone","gold"][n],lamp=["violet","aqua","violet","fire","aqua","gold"][n],post=n===4?"bone":"iron",up=n*2;
    return sheet("altar"+team+t,92,106,e=>{
      e.ball("iron",46,82,38,17,{dim:.12});e.ball(t>1?gold:"steel",46,78,35,15,{dim:t>1?.2:.1});e.ball("iron",46,77,31,12.6,{dim:.1});e.ball("violet",46,77,25,9.4,{dim:.24});
      for(let n=0;n<12;n++){const a=n*Math.PI/6;e.px(46+Math.cos(a)*28,77+Math.sin(a)*11,gold,4)}
      const pillar=(x,y,h)=>{e.slab(post,[x-5,y,x-4,y-h+6,x,y-h,x+4,y-h+6,x+5,y],{base:.42,seam:true});e.line(x-2,y-h+7,x-2,y-4,"iron",4);e.box(m,x-3,y-h+12,6,13,{base:.6});e.px(x,y-h+17,gold,5);e.ball(lamp,x,y-h-3,3+n*.3,4+n*.5,{seam:true});e.box(t?gold:"steel",x-6,y-3,12,5,{base:.55})};
      pillar(17,70,38+up);pillar(75,70,38+up);
      e.ring("iron",46,46,28,19,{seam:true});e.ring(gold,46,46,25.6,21.4);for(let n=0;n<8;n++){const a=n*Math.PI/4+.39;e.ball(n%2?m:lamp,46+Math.cos(a)*23.5,46+Math.sin(a)*23.5,2.6)}
      e.slab("bone",[24,31,14,20,15,8,21,17,31,24],{base:.6,seam:true});e.slab("bone",[68,31,78,20,77,8,71,17,61,24],{base:.6,seam:true});
      e.star(t>1?gold:m,46,17,t?12:10,{base:.62,seam:true});e.px(46,17,gold,5);
      pillar(10,90,t?34+up:28);pillar(82,90,t?34+up:28);if(t)for(const x of [30,62])e.flame(x,86,.8+n*.08,lamp);if(n>1)for(const x of [26,66])e.slab(lamp,[x-3,14,x,3-(n>3?2:0),x+3,14,x,18],{base:.7,seam:true});if(n>2)for(const x of [38,46,54])e.star(gold,x,94,n>4?6:4,{base:.7,seam:true})
    });
  }
  // The mouth of the gate turns behind the ring; it burns red while a rite is under way.
  function gateway(g,s,b,x,y,team,time){
    const hot=s.boss?.left>0,rest=!hot&&(s.boss||s.bossWait>0),c=shrine(team,b.lv);
    g.save();g.beginPath();g.arc(x,y-16,20,0,7);g.clip();g.fillStyle="#0d0618";g.fillRect(x-22,y-38,44,44);
    if(!rest)for(let n=0;n<3;n++){g.globalAlpha=.75;g.strokeStyle=hot?["#ff4d3d","#ffb040","#ffe8b0"][n]:["#6c3ab0","#a166e8","#e6c8ff"][n];g.lineWidth=7-n*2;const a=time*(hot?7:1.6)+n*2.1;g.beginPath();for(let k=0;k<14;k++){const q=a+k*.36,r=19-k*1.3;g.lineTo(x+Math.cos(q)*r,y-16+Math.sin(q)*r)}g.stroke()}
    g.restore();g.globalAlpha=1;g.drawImage(c,x-46,y-62);
    if(b.flash>0){g.globalCompositeOperation="lighter";g.globalAlpha=.35;g.drawImage(c,x-46,y-62);g.globalAlpha=1;g.globalCompositeOperation="source-over"}
    if(hot){g.globalCompositeOperation="lighter";shine(g,x,y-16,58+10*Math.sin(time*9),"#ff5a30",.7);g.globalCompositeOperation="source-over"}
  }
  // The magazine: a low vault of brick and iron with a shell over the door. It stands on [42,62].
  function vault(team,lv){
    const t=tier(lv),m=teams[team],n=Math.max(0,t-2),trim=t>1?["gold","aqua","violet","fire","bone","gold"][n]:"steel";
    return sheet("magazine"+team+t,84,90,e=>{
      e.box("iron",6,66,72,16,{base:.3});e.box("steel",6,64,72,5,{base:.5});
      e.box("hide",11,38,62,28,{base:.42});for(let y=42;y<64;y+=6)for(let x=13+(y%12?0:5);x<70;x+=10)e.row(x,y,7,"hide",y%12?2:3);
      e.ball(m,42,38,33,20,{seam:true});for(const x of [20,42,64])e.rod(trim,x,38,42+(x-42)*.7,20,4);e.box("iron",8,37,68,5,{base:.5,seam:true});
      for(const x of [10,74])e.box(trim,x-4,36,8,32,{base:.55,seam:true});
      e.box("iron",29,44,26,24,{base:.2,seam:true});e.box("steel",31,46,10,22,{base:.42});e.box("steel",43,46,10,22,{base:.42});for(const x of [38,45])e.px(x,57,"gold",5);
      e.box("iron",35,8,14,20,{base:.3,seam:true});e.box("gold",36,13,12,14,{base:.6});e.slab("fire",[36,13,38,6,42,2,46,6,48,13],{base:.6});e.box("steel",35,24,14,4,{base:.7});
      if(t)e.star(trim==="steel"?"gold":trim,42,37,6+Math.min(3,n),{base:.7,seam:true});if(t>1)for(const x of [10,74])e.ball(trim,x,33,4.4,5,{seam:true});if(n>1)for(const x of [18,66])e.flame(x,30,.8+n*.08,trim);
    });
  }
  // Half of what is inside stands before the door: shells at the left, crates of rounds at the right. full: 0 to 1 each.
  function pile(g,x,y,full){
    const box=(c,a,b,w,h)=>{g.fillStyle=c;g.fillRect(a,b,w,h)};
    for(let n=0;n<Math.ceil(full[0]*4);n++){const a=x-35+n%2*9+(n>1?4:0),b=y+(n>1?-9:4);box(ink,a,b-1,9,15);box("#e08328",a+1,b+4,7,9);box("#ffc45c",a+2,b+4,2,9);box("#c8342c",a+1,b,7,4);box("#ff8a6a",a+2,b,2,4)}
    for(let n=0;n<Math.ceil(full[1]*4);n++){const a=x+13+n%2*11,b=y+9-(n>1?9:0);box(ink,a,b-1,12,10);box("#5f7a3c",a+1,b,10,8);box("#8aa858",a+1,b,10,2);box("#ffdb5c",a+4,b+3,4,3)}
  }
  function building(g,s,b,team,time){
    const x=S.X(b.i)*Z+H,y=S.Y(b.i)*Z+H+4,k=b.k,live=!b.raise&&!!(b.work>0||b.busy>0||s.mirror);
    if(k==="altar"){
      if(!b.raise){gateway(g,s,b,x,y,team,time);rank(g,x,y+12,b.lv);return}
      const c=shrine(team,1),h=Math.max(2,Math.round(106*(1-b.raise/b.span)));g.globalAlpha=.28;g.drawImage(c,x-46,y-62);g.globalAlpha=1;g.drawImage(c,0,106-h,92,h,x-46,y+44-h,92,h);return;
    }
    if(k==="magazine"){
      const c=vault(team,b.raise?1:b.lv);
      if(b.raise){const h=Math.max(2,Math.round(90*(1-b.raise/b.span)));g.globalAlpha=.28;g.drawImage(c,x-42,y-62);g.globalAlpha=1;g.drawImage(c,0,90-h,84,h,x-42,y+28-h,84,h);return}
      g.drawImage(c,x-42,y-62);if(b.flash>0){g.globalCompositeOperation="lighter";g.globalAlpha=.35;g.drawImage(c,x-42,y-62);g.globalAlpha=1;g.globalCompositeOperation="source-over"}
      const most=S.holds(b.lv);if(!small)pile(g,x,y,s.mirror?[1,1]:[b.shell/most.shell,b.round/most.round]);if(!small)rank(g,x,y+8,b.lv);return;
    }
    if(b.raise){
      // Scaffolding fills from the ground up.
      const a=map[look(k,team,1)],h=Math.max(2,Math.round(a[3]*(1-b.raise/b.span)));if(!ready)return;
      g.globalAlpha=.28;put(g,look(k,team,1),x,y);g.globalAlpha=1;g.drawImage(image,a[0],a[1]+a[3]-h,a[2],h,x-a[4],y-a[5]+a[3]-h,a[2],h);
      g.fillStyle="#3c1c1a";for(const v of [-25,0,24])g.fillRect(x+v,y-42,3,62);for(const v of [-38,-18,2])g.fillRect(x-26,y+v,53,3);g.fillStyle="#e0a14c";for(const v of [-25,0,24])g.fillRect(x+v,y-42,1,62);for(const v of [-38,-18,2])g.fillRect(x-26,y+v,53,1);return;
    }
    const shape=form(b),n=k==="relay"?0:shown(b.lv),lift=lifts[n],name=shape&&turrets[k]==null?k+tag[team]+shape+(n>2?"."+n:""):look(k,team,b.lv,time+b.i,live);
    b.flash>0?putFlash(g,name,x,y):put(g,name,x,y);
    if(k==="camp"){const f=Math.floor(time*(b.busy>0||s.mirror?14:6)+b.i)%8;put(g,"swirl"+f,x,y-20-lift)}
    if(turrets[k]!=null){
      // The gun jumps back when it fires.
      const a=b.aim??0,kick=(shape?Math.max(0,b.fire||0)*60:k==="cannon"?Math.max(0,b.cd-.85)*22:k==="gun"?Math.max(0,b.cd-.1)*30:0)*(b.ammo>0||k==="laser"?1:0);
      putGun(g,k+"T"+tag[team]+(shape||Math.min(2,n))+"."+face24(a),n,Math.round(x-Math.cos(a)*kick),Math.round(y+turrets[k]-lift-Math.sin(a)*kick));
      if(b.fire>0&&k!=="laser"){const r=k==="cannon"?48:40;g.save();g.translate(x+Math.cos(a)*r,y-21-lift+Math.sin(a)*r);g.rotate(a);put(g,"muzzle"+Math.min(2,Math.floor((.12-b.fire)*25)),0,0,k==="cannon"?1.2:.7);g.restore()}
    }
    if(b.sick>0){g.fillStyle="#b4e070";for(let n=0;n<4;n++){const t=(time*1.4+n/4)%1;g.globalAlpha=1-t;g.fillRect(Math.round(x-18+n*11),Math.round(y-t*34),5,5)}g.globalAlpha=1}
    if(b.guard>0){g.globalAlpha=.5;putFlash(g,name,x,y,"#8cf3d0");g.globalAlpha=1}
    if(!S.flat(k)&&k!=="relay"&&!small)rank(g,x,y,b.lv);
  }
  function core(g,s,team,time){
    const x=S.C*Z+H,y=s.g.cy*Z+H+2,name="core"+tag[team]+shown(s.lv);put(g,name,x,y);if(s.coreFlash>0){g.globalAlpha=.3+.2*Math.sin(time*14);putFlash(g,name,x,y,"#ff8a6a");g.globalAlpha=1}
  }

  // The level stands under the building.
  const font={0:"111101101101111",1:"010110010010111",2:"111001111100111",3:"111001111001111",4:"101101111001001",5:"111100111001111",6:"111100111101111",7:"111001001010010",8:"111101111101111",9:"111101111001111"};
  const number=(n,col="#ffe4ef")=>make("no"+n+col,String(n).length*4+1,7,g=>{[...String(n)].forEach((d,k)=>{g.fillStyle=ink;[...font[d]].forEach((v,i)=>{if(v==="1")g.fillRect(k*4+i%3,Math.floor(i/3),3,3)});g.fillStyle=col;[...font[d]].forEach((v,i)=>{if(v==="1")g.fillRect(k*4+1+i%3,1+Math.floor(i/3),1,1)})})});

  // ---- The small fry of the main game ------------------------------------
  // Their sealed faces are used only when the gate has already opened them in memory.
  const sealed={yopi:"yopinaga",izumi:"izumi",fuse:"fuse",claw:"leftFuse",poison:"poison",water:"water",rice:"onigiri",chief:"captain",dragon:"dragon",myth:"myth",tank:"tank",master:"master",intelli:"intelli",rocks:"rock0",fusion:"fusion",naito:"naito"};
  const auras={dragon:"#8ef060",myth:"#6cb4ff",tank:"#ff993e",master:"#ff6a49",intelli:"#ffe07a",rocks:"#6ceaff",fusion:"#bc86ff",naito:"#d060ff"};
  const face=k=>typeof enemyArt!=="undefined"&&enemyArt[sealed[k]]||null;
  // The shadow, and the ring of those who were summoned. x and y: where the feet stand.
  function footing(g,x,y,h,ring){
    const k=Math.max(1,fine),w=Math.ceil(h*.42+6),t=Math.ceil(h*.18+5),c=make("foot"+h.toFixed(1)+"/"+k+ring,w*2*k,t*2*k,q=>{
      q.scale(k,k);q.translate(w,t);q.fillStyle="#06050e70";q.beginPath();q.ellipse(3,1,h*.4,h*.17,0,0,7);q.fill();
      if(ring){q.strokeStyle=ring;q.globalAlpha=.85;q.lineWidth=2.5;q.beginPath();q.ellipse(0,0,h*.42,h*.18,0,0,7);q.stroke()}
    });
    g.drawImage(c,x-w,y-t,w*2,t*2);
  }
  // ---- Soldiers: a raider with a sledgehammer, a guard behind a shield ----
  // pose: 0 and 1 the two steps, 2 the blow. They look to the right. The feet stand on [18,38].
  const coats=[["#f0803c","#b04a20","#6f2a18"],["#46c4b4","#24867e","#174f52"]];
  function trooper(k,team,pose){
    return make("man"+k+team+pose,40,42,(g,c)=>{
      const [hi,mid,low]=coats[team],p=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)},step=pose===1?2:0,hit=pose===2,lean=hit?2:0;
      // boots and legs
      p(12-step/2,30,5,6,"#3a3448");p(20+step/2,30,5,6,"#3a3448");p(11-step/2,35,7,3,"#241d2c");p(20+step/2,35,7,3,"#241d2c");
      // greatcoat, belt, buttons
      p(10+lean,17,17,14,mid);p(10+lean,17,4,14,low);p(22+lean,17,5,10,hi);p(10+lean,26,17,2,"#4a2f22");p(17+lean,26,3,2,"#ffd36b");p(18+lean,19,2,2,"#ffd36b");p(18+lean,23,2,2,"#ffd36b");
      // face
      p(13+lean,9,13,9,"#f0c49a");p(13+lean,9,3,9,"#c98f68");p(20+lean,12,2,3,"#241d2c");p(24+lean,12,2,3,"#241d2c");p(22+lean,16,3,1,"#9c5a48");
      if(k==="raider"){
        // a pointed cloth helmet with a star
        p(11+lean,6,16,4,mid);p(13+lean,3,12,3,hi);p(17+lean,0,4,3,hi);p(11+lean,9,3,8,low);p(20+lean,5,4,4,"#e8413c");p(21+lean,4,2,6,"#e8413c");
        if(hit){p(24,20,8,3,"#8a5a34");p(30,22,3,9,"#8a5a34");p(28,29,11,8,"#aeb6c6");p(28,29,11,2,"#e6edf5");p(28,35,11,2,"#6b7387");p(25+lean,19,4,5,"#f0c49a")}
        else{p(5,8,3,20,"#8a5a34");p(1,2,11,8,"#aeb6c6");p(1,2,11,2,"#e6edf5");p(1,8,11,2,"#6b7387");p(5,20,5,5,low);p(5,24,4,4,"#f0c49a")}
      }else{
        // a steel helmet, a spear and a tall shield
        p(11+lean,4,16,6,"#8d97aa");p(13+lean,2,12,2,"#c6cfdd");p(13+lean,4,6,2,"#c6cfdd");p(10+lean,9,18,2,"#5b6478");
        const far=hit?6:0;if(hit){p(22,14,17,2,"#8a5a34");p(35,12,5,6,"#e6edf5")}else{p(7,3,2,33,"#8a5a34");p(6,0,4,6,"#e6edf5");p(5,20,5,5,low)}
        p(22+far/3,17,12,16,"#5b6478");p(23+far/3,18,10,14,mid);p(23+far/3,18,3,14,hi);p(24+far/3,32,8,3,"#5b6478");p(27+far/3,22,3,7,"#ffd36b");p(25+far/3,24,7,3,"#ffd36b");
      }
      // a dark line around it all
      const all=g.getImageData(0,0,c.width,c.height),d=all.data,w=c.width,solid=(x,y)=>x>=0&&y>=0&&x<w&&y<c.height&&d[(y*w+x)*4+3]>0,edge=[];
      for(let y=0;y<c.height;y++)for(let x=0;x<w;x++)if(!solid(x,y)&&(solid(x-1,y)||solid(x+1,y)||solid(x,y-1)||solid(x,y+1)))edge.push([x,y]);
      for(const [x,y] of edge)p(x,y,1,1,ink);
    });
  }
  // m: one of s.men, or a soldier on the march. x and y: plots.
  function soldier(g,m,k,team,x=m.x,y=m.y,plain=false){
    const px=x*Z+H,foot=y*Z+H+16,pose=m.swing>0?2:Math.floor(m.step*4)&1,c=trooper(k,team,pose),size=1.45,lift=pose===1?2:0;
    g.imageSmoothingEnabled=true;footing(g,px,foot-1,44,m.ring||glow[team]);g.imageSmoothingEnabled=false;
    g.save();g.translate(Math.round(px),Math.round(foot-lift));g.scale((m.face||1)*size,size);g.drawImage(c,-18,-38);if(m.hit>0){g.globalCompositeOperation="lighter";g.globalAlpha=.6;g.drawImage(c,-18,-38)}g.restore();
    if(m.hp<m.max){const t=Math.round(foot-62);g.fillStyle=ink;g.fillRect(Math.round(px-17),t,34,6);g.fillStyle=glow[team];g.fillRect(Math.round(px-16),t+1,Math.ceil(32*Math.max(0,m.hp)/m.max),4)}
    if(m.lv>1&&!plain){const l=level(m.lv,"#e2b4ff");g.drawImage(l,Math.round(px-l.width/2),Math.round(foot-78))}
  }
  // One of s.men, whatever it is: the two in uniform by their own drawing, the others as they always look.
  function man(g,m,team,time,x=m.x,y=m.y,plain=false){
    if(m.k==="raider"||m.k==="guard"){soldier(g,m,m.k,team,x,y,plain);return}
    foe(g,{...m,type:m.k,sent:true,hp:m.hp,slow:0,ice:0,dir:[m.face,0]},team,time,x+(m.swing>0?(m.face||1)*.14:0),y,plain);
  }
  function foe(g,f,team,time,fx=f.x,fy=f.y,plain=false){
    if(f.type==="raider"||f.type==="guard"){soldier(g,{...f,swing:f.biting>0&&time*2.4%1<.45?1:0,face:(f.dir?f.dir[0]:f.X!=null?f.X-f.x:0)<-.02?-1:(f.dir?f.dir[0]:0)>0?1:team?-1:1},f.type,team,fx,fy,plain);return}
    const d=S.troops[f.type],air=f.air>0?Math.sin((1-f.air/.35)*Math.PI)*30:0,x=fx*Z+H,y=fy*Z+H,walk=f.step*7,hop=Math.abs(Math.sin(walk))*3.4+air,h=46*d.size,art=face(f.type),foot=y+h*.36,lv=f.lv||0;
    // Those who were summoned stand on a ring of their side's colour, and a high level burns.
    g.imageSmoothingEnabled=true;footing(g,x,foot-2,h,f.ring||(f.sent?glow[team]:""));
    if(d.boss){g.globalCompositeOperation="lighter";shine(g,x,foot-h*.45,h*(1.05+.07*Math.sin(time*4)),auras[f.type],.42);g.globalCompositeOperation="source-over"}
    else if(lv>=4&&!plain){const c=lv>=7?"#ff7a2a":"#b060ff";g.globalCompositeOperation="lighter";shine(g,x,foot-h*.5,h*(.8+.08*Math.sin(time*7+f.id)),c,.5);g.globalCompositeOperation="source-over";g.fillStyle=lv>=7?"#ffd060":"#dcb2ff";for(let n=0;n<(lv>=7?5:3);n++){const t=(time*1.3+n*.37+f.id*.13)%1;g.globalAlpha=1-t;g.fillRect(Math.round(x+Math.sin(n*2.4+f.id)*h*.4),Math.round(foot-t*h*1.2),3,3)}g.globalAlpha=1}
    if(f.cry==="guard"){g.strokeStyle="#bfe6ff";g.lineWidth=3;g.globalAlpha=.75;g.beginPath();g.ellipse(x,foot-h*.5,h*.52,h*.66,0,0,7);g.stroke();g.globalAlpha=1}
    else if(f.cry==="charge")for(let n=0;n<3;n++){g.globalAlpha=.75-n*.2;g.fillStyle=n?"#ff8a50":"#ffe08a";const q=Math.round(((time*2.5+n*.37+f.id*.2)%1)*h*.5);g.fillRect(Math.round(x-h*.72+n*h*.68),Math.round(foot-h*.25-q),5,Math.round(h*.4))}
    g.globalAlpha=1;const veiled=f.cry==="smoke"&&!(f.veil<=0);if(veiled)g.globalAlpha=.5;
    g.save();g.translate(x,foot-hop);g.rotate(Math.sin(walk)*.07);if(!air){const q=Math.sin(walk*2)*.035;g.scale(1+q,1-q)}
    let tall=h*1.35;
    if(art&&d.boss){
      // Wide figures are held to the same room as tall ones. The dragon looks left in its picture.
      const pair=f.type==="rocks"&&enemyArt.rock1?[enemyArt.rock1,art]:[art];g.imageSmoothingEnabled=true;
      for(const [n,p] of pair.entries()){
        const c=p.crop||[0,0,p.image.width,p.image.height],k=Math.min(tall/c[3],h*1.7/c[2])*(pair.length>1?.78:1),w=c[2]*k,v=c[3]*k,ox=pair.length>1?(n?-.34:.36)*h:0;
        if(f.hit>0&&typeof flashSprite==="function")p.hit??=flashSprite(p.image,"#fff9e480");
        g.save();g.translate(ox,pair.length>1?-n*4:0);if(f.type==="dragon"&&(f.dir?f.dir[0]>0:f.X>f.x+.02))g.scale(-1,1);g.drawImage(f.hit>0&&p.hit||p.image,c[0],c[1],c[2],c[3],-w/2,-v,w,v);g.restore();if(pair.length<2)tall=v;
      }
    }else if(d.boss){const name="foe_chief"+(Math.floor(walk/1.57)&1),k=h/36;g.scale(k,k);f.hit>0?putFlash(g,name,0,-4):putFlash(g,name,0,-4,auras[f.type]);tall=h*1.15
    }else if(art){
      const c=art.crop||[0,0,art.image.width,art.image.height],w=tall*c[2]/c[3];g.imageSmoothingEnabled=true;
      if(f.hit>0&&typeof flashSprite==="function")art.hit??=flashSprite(art.image,"#fff9e480");
      g.drawImage(f.hit>0&&art.hit||art.image,c[0],c[1],c[2],c[3],-w/2,-tall,w,tall);
    }else{const name="foe_"+f.type+(Math.floor(walk/1.57)&1),k=h/36;g.scale(k,k);f.hit>0?putFlash(g,name,0,-4):put(g,name,0,-4);tall=h*1.15}
    g.restore();g.imageSmoothingEnabled=false;g.globalAlpha=1;
    if(veiled)for(let n=0;n<(plain?2:4);n++){const a=time*1.1+n*1.7+f.id;g.globalAlpha=.42;g.fillStyle=n%2?"#c9c4d6":"#8f8aa2";g.beginPath();g.arc(x+Math.cos(a)*h*.32,foot-h*.4+Math.sin(a*1.3)*h*.3,h*.27,0,7);g.fill();g.globalAlpha=1}
    if(f.ice>0||f.slow>0){g.globalAlpha=f.ice>0?.55:.3;g.fillStyle="#86d8fb";g.beginPath();g.ellipse(x,foot-2,h*.46,h*.2,0,0,7);g.fill();if(f.ice>0){g.fillRect(x-h*.3,foot-h,h*.6,h*.9)}g.globalAlpha=1}
    if(f.hp<f.max||lv>0){const w=Math.max(24,h*.8),t=Math.round(foot-tall-10);if(f.hp<f.max&&d.boss){g.fillStyle=ink;g.fillRect(Math.round(x-w/2-2),t-3,w+4,11);g.fillStyle=auras[f.type];g.fillRect(Math.round(x-w/2),t-1,Math.ceil(w*f.hp/f.max),7)}else if(f.hp<f.max){g.fillStyle=ink;g.fillRect(Math.round(x-w/2-1),t,w+2,6);g.fillStyle=f.sent?glow[team]:"#ffd36b";g.fillRect(Math.round(x-w/2),t+1,Math.ceil(w*f.hp/f.max),4)}
      if(lv>1&&!plain){const c=level(lv,"#e2b4ff");g.drawImage(c,Math.round(x-c.width/2),t-14)}}
  }

  // ---- Icons -------------------------------------------------------------
  const own=k=>k.startsWith("altar")||k.startsWith("magazine");
  const gems={ore:"lump_ore0"},faceOf=k=>S.recruits[k]?.icon||(S.troops[k]?k:"");
  // Fills a canvas now, or as soon as the atlas has arrived.
  function icon(k,team=0){
    // "cannon@3", "cannon:a1@3": the look of level 30.
    if(k.includes("@")&&!own(k)){
      const [,kind,shape="",lv]=k.match(/^(\w+)(?::(\w+))?@(\d)$/),n=2+ +lv,key="icon"+k+team;let c=cache.get(key);if(c)return c;c=document.createElement("canvas");cache.set(key,c);
      const name=kind+tag[team]+(shape&&turrets[kind]==null?shape+"."+n:n+(spins[kind]?".0":"")),big=kind==="core";c.width=big?190:80;c.height=big?262:128;
      then(()=>fetchCrowns(()=>{const g=c.getContext("2d"),x=big?94:40,y=big?172:108,was=small;small=false;put(g,name,x,y);if(turrets[kind]!=null){const t=kind+"T"+tag[team]+(shape||2);putGun(g,t+(shape?".21":".3"),n,x,y+turrets[kind]-lifts[n])}small=was;c.done=true;c.painted?.forEach(fn=>fn())}));return c;
    }
    // "cannon:a1": an evolved form.
    if(k.includes(":")){
      const [kind,shape]=k.split(":"),gun=turrets[kind]!=null,name=gun?kind+tag[team]+"1":kind+tag[team]+shape,key="icon"+k+team;let c=cache.get(key);if(c)return c;c=document.createElement("canvas");cache.set(key,c);
      const a=map[name],top=gun?a[5]-56:a[5]-88,w=gun?88:80,h=gun?88:104;c.width=w;c.height=h;
      then(()=>{const g=c.getContext("2d"),x=w/2,y=a[5]-top;put(g,name,x,y);if(gun)put(g,kind+"T"+tag[team]+shape+".21",x,y+turrets[kind]);c.painted?.forEach(fn=>fn())});return c;
    }
    if(k==="raider"||k==="guard")return make("icon"+k+team,40,42,g=>g.drawImage(trooper(k,team,0),0,0));
    if(k.startsWith("altar"))return make("icon"+k+team,92,106,g=>{g.fillStyle="#3d2070";g.beginPath();g.arc(46,46,20,0,7);g.fill();g.drawImage(shrine(team,+k.split("@")[1]*10||1),0,0)});
    if(k.startsWith("magazine"))return make("icon"+k+team,84,90,g=>g.drawImage(vault(team,+k.split("@")[1]*10||1),0,0));
    const troop=faceOf(k),art=troop&&face(troop);
    if(art){const c=art.crop||[0,0,art.image.width,art.image.height],h=96,w=Math.round(h*c[2]/c[3]);return make("face"+troop,w,h,g=>g.drawImage(art.image,c[0],c[1],c[2],c[3],0,0,w,h))}
    const name=troop?"foe_"+(S.troops[troop].boss?"chief":troop)+"0":gems[k]||(k==="core"?"core"+tag[team]+"0":map[k+tag[team]+"0"]?k+tag[team]+"0":map[k+tag[team]+"0.0"]?k+tag[team]+"0.0":"");
    if(name){
      const key="icon"+name;let c=cache.get(key);if(c)return c;c=document.createElement("canvas");cache.set(key,c);
      const a=map[name],[l,t,w,h]=troop?[a[4]-20,a[5]-46,42,50]:k==="core"?[a[4]-94,a[5]-146,190,236]:k==="ore"?[a[4]-36,a[5]-52,74,72]:[a[4]-34,a[5]-62,72,84];c.width=w;c.height=h;
      then(()=>{const g=c.getContext("2d");put(g,name,a[4]-l,a[5]-t);if(turrets[k]!=null)put(g,k+"T"+tag[team]+"0.3",a[4]-l,a[5]-t+turrets[k]);c.painted?.forEach(fn=>fn())});return c;
    }
    const m=teams[team];return sheet("icon"+k+team,B,B,e=>{
      if(k==="oldore"){for(const [x,y,h] of [[6,20,11],[12,22,19],[18,20,13]])e.slab("gold",[x-3.4,y,x-3,y-h+4,x,y-h,x+3,y-h+4,x+3.4,y],{base:.6})}
      else if(k==="riceSack"){e.ball("hide",12,15,8.6,7.6);e.slab("hide",[8,3,16,3,14,9,10,9],{base:.6});e.row(9,8,6,m,4);e.ball("bone",12,16,3.6,3)}
      else if(k==="rp"){e.slab("aqua",[9,2,15,2,15,8,20,20,17,22,7,22,4,20,9,8],{base:.55});e.row(8,2,8,"bone",5);e.px(9,17,"aqua",5);e.px(14,14,"aqua",5)}
      else if(k==="volt")e.bolt("gold",3,0,1.4);
      else if(k==="raid"){e.flame(12,17,1.35);e.ball("iron",12,16,4.6)}
      else if(k==="feast"){e.ball(m,12,12,10,9.6);e.box("iron",0,0,24,9,{shade:false,base:.1});e.clear(0,0,24,10);e.ball("bone",12,10,9.4,3.4);e.box(m,8,20,8,3);for(const x of [8,13])e.line(x,1,x+1,5,"bone",4)}
      else if(k==="look"){e.ring("steel",10,10,8.4,5.6);e.ball("blue",10,10,5.4);e.rod("hide",16,16,22,22,4)}
      else{e.gear("steel",12,12,11);e.ball("gold",12,12,3.4)}
    });
  }
  // A copy for the page. It is filled again when the atlas arrives.
  function copy(k,team,c){const src=icon(k,team),draw=()=>{c.width=src.width;c.height=src.height;c.getContext("2d").drawImage(src,0,0)};draw();if(!ready||k.includes("@")&&!own(k)&&!src.done)(src.painted||=[]).push(draw);return c}
  return {auras,Z,soilAt,far,BLOCK,river,track,fog,beyond,put,shine,beam,building,core,foe,man,icon,copy,then,load,teams,glow,ink,ramps,tier,turrets,get ready(){return ready}};
})();
