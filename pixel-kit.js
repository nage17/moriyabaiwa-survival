"use strict";
// Shared drawing table for icons. Shapes are lit from the top left and snapped to
// six-tone material ramps, so every icon has the same light, palette and dot size.
// Tiles are painted once and cached; nothing here runs per frame.
const pixelKit=(()=>{
  const ramps=Object.fromEntries(Object.entries({
    steel:"1d2138 3a4560 5f7490 8fa6ba c6d8dc f7ffef",
    iron:"14131f 262638 3b3e54 575f76 7f8a9c b5bfc6",
    gold:"3d1a1c 7d3a1e bd6b22 eda236 ffd667 fff6bd",
    brass:"30141c 62281f 98482a cd7540 f0a866 ffdfa6",
    red:"33101f 6a1528 a81f30 dd3b38 ff7a54 ffc39a",
    hide:"25121a 4a2420 74402a a2653a cd955a f0c98d",
    paper:"4a3440 836358 bb9a79 e3cfa0 f8edc6 fffdea",
    blue:"131a40 1f3a78 2b66b4 45a0e6 86d8fb e2fcff",
    aqua:"0d2a3c 14525c 1f8a83 3ccbb0 8cf3d0 e6fff0",
    violet:"1c1038 3d2070 6c3ab0 a166e8 d2a4ff f8e8ff",
    green:"10261f 1f4d33 3c7e3e 6fb54a b4e070 f0ffc0",
    bone:"2b2536 5a5264 8f8990 c2bfb8 e9e6d4 fffff2",
    fire:"6a1528 c42d24 f2641f ffa32e ffdb5c fffbd0"
  }).map(([k,v])=>[k,v.split(" ").map(c=>"#"+c)]));
  const ink="#100f1e",lx=-.56,ly=-.64,lz=.53;
  const clip=(v,a,b)=>v<a?a:v>b?b:v;

  function easel(w,h=w){
    const mat=Array(w*h).fill(null),tone=new Int8Array(w*h);
    const inside=(x,y)=>x>=0&&y>=0&&x<w&&y<h;
    function px(x,y,m,t=3){
      x=Math.round(x);y=Math.round(y);
      if(!inside(x,y))return;
      mat[y*w+x]=m;tone[y*w+x]=t;
    }
    // light(x,y) gives brightness 0..1, or null outside the shape.
    // The shape drops a one-dot shadow on whatever is already underneath it.
    function shape(m,light,{shade=true,seam=false,area=[0,0,w,h]}={}){
      const hit=[],[x0,y0,x1,y1]=[Math.max(0,Math.floor(area[0])),Math.max(0,Math.floor(area[1])),Math.min(w,Math.ceil(area[2])),Math.min(h,Math.ceil(area[3]))];
      for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
        const v=light(x+.5,y+.5);
        if(v!==null)hit.push([x,y,clip(Math.floor(v*6),0,5)]);
      }
      const own=new Set(hit.map(([x,y])=>y*w+x)),done=new Set();
      const reach=seam?[[1,0],[0,1],[-1,0],[0,-1],[1,1]]:shade?[[1,0],[0,1],[1,1]]:[];
      for(const [x,y] of hit)for(const [i,j] of reach){
        const n=(y+j)*w+x+i;
        if(!inside(x+i,y+j)||own.has(n)||done.has(n)||!mat[n])continue;
        done.add(n);tone[n]=seam?0:Math.max(0,tone[n]-2);
      }
      for(const [x,y,t] of hit)px(x,y,m,t);
    }
    function ball(m,x,y,rx,ry=rx,{dim=0,...o}={}){
      shape(m,(a,b)=>{
        const u=(a-x)/rx,v=(b-y)/ry,q=u*u+v*v;
        return q>1?null:.42+.55*(u*lx+v*ly+Math.sqrt(1-q)*lz)-dim;
      },{...o,area:[x-rx,y-ry,x+rx,y+ry]});
    }
    // Round bar from one point to another; wide2 makes it taper.
    function rod(m,x,y,u,v,wide,wide2=wide,o){
      const dx=u-x,dy=v-y,len=Math.hypot(dx,dy)||1,ex=dx/len,ey=dy/len;
      shape(m,(a,b)=>{
        const s=(a-x)*ex+(b-y)*ey;
        if(s<0||s>len)return null;
        const r=(wide+(wide2-wide)*s/len)/2,d=((b-y)*ex-(a-x)*ey)/r;
        if(Math.abs(d)>1)return null;
        return .44+.52*(d*(-ey*lx+ex*ly)+Math.sqrt(1-d*d)*lz);
      },o);
    }
    function ring(m,x,y,outer,inner,o){
      const mid=(outer+inner)/2,half=(outer-inner)/2;
      shape(m,(a,b)=>{
        const q=Math.hypot(a-x,b-y),d=(q-mid)/half;
        if(Math.abs(d)>1)return null;
        return .44+.55*(d*((a-x)*lx+(b-y)*ly)/q+Math.sqrt(1-d*d)*lz);
      },o);
    }
    function measure(pts,x,y){
      let odd=false,near=1e9,nx=0,ny=0;
      for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2){
        const ax=pts[j],ay=pts[j+1],bx=pts[i],by=pts[i+1],dx=bx-ax,dy=by-ay;
        if((ay>y)!==(by>y)&&x<ax+dx*(y-ay)/dy)odd=!odd;
        const k=clip(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1),cx=ax+dx*k-x,cy=ay+dy*k-y,d=Math.hypot(cx,cy);
        if(d<near){near=d;nx=cx/(d||1);ny=cy/(d||1)}
      }
      return {odd,near,nx,ny};
    }
    // Flat plate with a lit and a shaded bevel. base sets how bright its face is.
    function slab(m,pts,{base=.55,bevel=1.2,...o}={}){
      const xs=pts.filter((_,i)=>!(i%2)),ys=pts.filter((_,i)=>i%2);
      const x0=Math.min(...xs),y0=Math.min(...ys),x1=Math.max(...xs),y1=Math.max(...ys),span=x1-x0+y1-y0;
      shape(m,(x,y)=>{
        const e=measure(pts,x,y);
        if(!e.odd)return null;
        return base+(e.near<bevel?.36*(e.nx*lx+e.ny*ly):0)+.12*(.5-(x-x0+y-y0)/span);
      },{...o,area:[x0,y0,x1,y1]});
    }
    const box=(m,x,y,a,b,o)=>slab(m,[x,y,x+a,y,x+a,y+b,x,y+b],o);
    // Something that shines by itself: brightest away from its edge.
    function blaze(m,pts,{low=.08,gain=.17,...o}={}){
      shape(m,(x,y)=>{
        const e=measure(pts,x,y);
        return e.odd?low+gain*e.near:null;
      },{shade:false,...o});
    }
    function row(x,y,n,m,t){for(let i=0;i<n;i++)px(x+i,y,m,t)}
    function line(x,y,u,v,m,t){
      const n=Math.max(1,Math.round(Math.max(Math.abs(u-x),Math.abs(v-y))));
      for(let i=0;i<=n;i++)px(x+(u-x)*i/n,y+(v-y)*i/n,m,t);
    }
    // Hand-placed dots: digits are tones, a dot keeps what is below.
    function dots(x,y,m,rows){
      rows.forEach((r,j)=>[...r].forEach((c,i)=>{if(c!=="."&&c!==" ")px(x+i,y+j,m,+c)}));
    }
    function clear(x,y,a=1,b=1){
      for(let j=0;j<b;j++)for(let i=0;i<a;i++)if(inside(x+i,y+j))mat[(y+j)*w+x+i]=null;
    }
    function spark(x,y,m="gold",big=true){
      if(big){px(x-1,y,m,4);px(x+1,y,m,4);px(x,y-1,m,4);px(x,y+1,m,4)}
      px(x,y,m,5);
    }
    function print(g,outline=true){
      if(outline){
        g.fillStyle=ink;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!mat[y*w+x]&&
          [[1,0],[-1,0],[0,1],[0,-1]].some(([i,j])=>inside(x+i,y+j)&&mat[(y+j)*w+x+i]))g.fillRect(x,y,1,1);
      }
      for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(mat[y*w+x]){
        g.fillStyle=ramps[mat[y*w+x]][tone[y*w+x]];g.fillRect(x,y,1,1);
      }
    }
    const star=(m,x,y,r,o)=>slab(m,Array.from({length:10},(_,k)=>{
      const a=k*Math.PI/5,d=k%2?r*.45:r;return [x+Math.sin(a)*d,y-Math.cos(a)*d];
    }).flat(),o);
    const gem={px,shape,ball,rod,ring,slab,box,blaze,row,line,dots,clear,spark,star,print};

    // Shapes that several icons share.
    gem.bolt=(m,x,y,s=1)=>blaze(m,[5,0,11,0,7.5,6,12,6,3,17,5.4,9,1,9].map((v,i)=>(i%2?y:x)+v*s),{low:.5,gain:.3});
    gem.flame=(x,y,s=1,m="fire")=>{
      const at=a=>a.map((v,i)=>(i%2?y:x)+v*s);
      blaze(m,at([-7,-1,-6,-6,-4,-8,-3.4,-5.6,-1,-14,2.4,-10,3,-6.5,5,-9,7,-4,6.6,1,4,4,-4,4]),{low:.1,gain:.1});
      blaze(m,at([-4.6,1,-3.4,-4,-1.4,-2,0,-8,2.6,-3,4.4,-3.4,4.6,1,3,4,-3,4]),{low:.4,gain:.12});
      blaze(m,at([-2.4,2,-.6,-2.6,1.4,.4,2.4,2,1.4,4,-1.6,4]),{low:.72,gain:.2});
    };
    gem.cross=(m,x,y,arm,half,o)=>slab(m,[x-half,y-arm,x+half,y-arm,x+half,y-half,x+arm,y-half,x+arm,y+half,x+half,y+half,x+half,y+arm,x-half,y+arm,x-half,y+half,x-arm,y+half,x-arm,y-half,x-half,y-half],o);
    gem.skull=(x,y,s=1,m="bone")=>{
      box(m,x-3.6*s,y+3.6*s,7.2*s,4*s,{base:.5,seam:true});ball(m,x,y,6.6*s,5.9*s,{seam:true});box(m,x-3.6*s,y+3.6*s,7.2*s,4*s,{base:.6,shade:false});
      const e=Math.max(2,Math.round(3*s)),cx=Math.round(x),cy=Math.round(y);
      for(const l of [cx-1-e,cx+1])for(let j=0;j<e;j++)row(l,cy-1+j,e,m,0);
      px(cx-1,cy+e,m,1);px(cx,cy+e,m,1);
      for(let i=-2;i<=2;i+=2)for(let j=0;j<2;j++)px(cx+i,Math.round(y+5.4*s)+j,m,1);
    };
    gem.boot=(m,sole="iron")=>{
      slab(m,[6,3,14,3,13.5,12,20,14.5,21,19,5,19,6.4,12],{base:.56});
      box("paper",5,2,10,3,{base:.7});
      for(let i=0;i<3;i++){line(10,7+i*3,13,6+i*3,"paper",5);px(10,8+i*3,m,1)}
      ball(m,18,16.5,3.4,2.6,{shade:false});
      slab(sole,[4,18,21.6,18,21.6,21,10,21,10,20,9,20,9,22,4,22],{base:.6});
    };
    gem.gear=(m,x,y,r,teeth=8)=>{
      for(let i=0;i<teeth;i++){
        const a=i*2*Math.PI/teeth,c=Math.cos(a),s=Math.sin(a);
        slab(m,[x+c*(r-3)-s*2,y+s*(r-3)+c*2,x+c*r-s*1.5,y+s*r+c*1.5,x+c*r+s*1.5,y+s*r-c*1.5,x+c*(r-3)+s*2,y+s*(r-3)-c*2],{shade:false,base:.6});
      }
      ball(m,x,y,r-2,r-2,{shade:false});
    };
    return gem;
  }

  const cache=new Map();
  function tile(key,size,paint,{before,after,outline=true}={}){
    let c=cache.get(key);
    if(!c){
      c=document.createElement("canvas");c.width=c.height=size;
      const g=c.getContext("2d"),e=easel(size);
      before?.(g);paint(e);e.print(g,outline);after?.(g);cache.set(key,c);
    }
    return c;
  }
  return {ramps,ink,easel,tile};
})();
