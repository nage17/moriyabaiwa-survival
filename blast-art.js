"use strict";
// Shared pixel-art impacts. Every frame is painted once on a coarse cell grid,
// then reused. Shapes dissolve through an ordered dither instead of fading out,
// and open from the middle so enemies and hostile shots stay readable.
const blastArt=(()=>{
  const cell=4,frames=12,limit=420,tiles=new Map();
  // Dark rim first, white-hot core last.
  const palettes={
    fire:["#6e1c2c","#c92f22","#ff6a24","#ffb22e","#ffe98a","#fffbe2"],
    brass:["#6b2f22","#b8562a","#f08a32","#ffc04a","#ffe796","#fffbe2"],
    bell:["#7a4a1a","#c08428","#f0b840","#ffdd6e","#fff2ae","#fffdf0"],
    red:["#5b1230","#a81a38","#ec3a3e","#ff7a4e","#ffc486","#fff6da"],
    sound:["#123f5c","#1f7598","#3fb4cf","#7fe2ee","#c4faff","#f6ffff"],
    frost:["#1d3a7a","#2c6cc0","#4fb0ee","#92e0ff","#d2f8ff","#ffffff"],
    mint:["#14584f","#249078","#4fcf9c","#92f5bd","#d6ffe0","#ffffff"]
  };
  const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  const dither=(x,y)=>(bayer[(y&3)*4+(x&3)]+.5)/16;
  const noise=n=>{const v=Math.sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v)};
  const inks=new Map();
  function ink(color){
    let value=inks.get(color);
    if(value===undefined){
      const n=parseInt(color.slice(1),16);
      value=(255<<24|(n&255)<<16|(n>>8&255)<<8|n>>16)>>>0;inks.set(color,value);
    }
    return value;
  }
  function tile(key,size,paint){
    let art=tiles.get(key);
    if(art)return art;
    art=document.createElement("canvas");art.width=art.height=size;
    // Write cells straight into the bitmap, so a large first blast never hitches.
    const g=art.getContext("2d"),half=size>>1,image=g.createImageData(size,size),cells=new Uint32Array(image.data.buffer);
    paint((x,y,color,w=1)=>{
      const left=half+Math.round(x),top=half+Math.round(y);
      for(let j=top;j<top+w;j++)for(let i=left;i<left+w;i++)if(i>=0&&j>=0&&i<size&&j<size)cells[j*size+i]=ink(color);
    },half);
    g.putImageData(image,0,0);
    if(tiles.size>=limit)tiles.delete(tiles.keys().next().value);
    tiles.set(key,art);return art;
  }
  // Outline of each impact, as a share of its radius.
  const edges={
    fire:a=>.9+.07*Math.sin(5*a+1)+.06*Math.sin(9*a-2),
    brass:a=>.66+.34*Math.abs(Math.cos(4*a))**5,
    bell:a=>.8+.2*Math.abs(Math.cos(4*a))**3,
    red:a=>.52+.48*Math.max(0,Math.cos(5*(a+Math.PI/2)))**2,
    frost:a=>.7+.3*Math.abs(Math.cos(3*a))**6,
    mint:a=>.95+.05*Math.cos(16*a)
  };
  function burst(kind,radius,frame){
    const r=radius/cell,t=(frame+.5)/frames;
    return tile(kind+radius+"."+frame,Math.ceil(r*1.24)*2+4,(put,half)=>{
      const pal=palettes[kind],front=.34+.66*(1-(1-t)**3),fade=Math.max(0,(t-.42)/.58);
      if(kind==="sound"){
        for(let y=-half;y<half;y++)for(let x=-half;x<half;x++){
          const d=Math.hypot(x,y)/r,a=Math.atan2(y,x);
          for(let k=0;k<(radius>200?2:3);k++){
            const ring=front*(1-.17*k),band=Math.max(1.3/r,.05*(1-t*.5));
            if(Math.abs(d-ring)>band||Math.abs(Math.sin(2*a+k*.35))<.3+.12*k||dither(x,y)<fade)continue;
            put(x,y,pal[d>ring?3-k:5-k]);break;
          }
        }
        return;
      }
      // Waves around the hero start as a ring. Large blasts open sooner.
      const open=radius>150?.08:.16;
      const hollow=Math.max(kind==="mint"||kind==="bell"?.55:0,t<open?0:Math.min(.94,((t-open)/.7)**.55));
      for(let y=-half;y<half;y++)for(let x=-half;x<half;x++){
        const d=Math.hypot(x,y)/r,rim=front*edges[kind](Math.atan2(y,x));
        if(d>rim||dither(x,y)<fade)continue;
        const inner=rim*hollow;
        if(d<inner)continue;
        const q=(rim-d)/Math.max(.001,rim-inner);
        // Cooler with time, hotter toward the inside of the shock front.
        const heat=.12+q*1.05-t*.55+(dither(x,y)-.5)*.16;
        put(x,y,pal[clamp(Math.floor(heat*6),0,5)]);
      }
      // Chunky debris flies past the front, always on the grid.
      const count=radius<70?8:14;
      for(let i=0;i<count;i++){
        const a=i*2.4+.5,d=r*front*(.86+.3*noise(i+radius))*(1+.12*t);
        if(noise(i*3+1)<fade)continue;
        const s=t<.5&&i%3===0?2:1;
        put(Math.cos(a)*d,Math.sin(a)*d-(kind==="fire"?t*r*.16:0),pal[t<.35?5:t<.65?3:2],s);
      }
    });
  }
  function show(art,x,y,size=cell){
    const w=art.width*size;
    ctx.drawImage(art,Math.round((x-w/2)/2)*2,Math.round((y-w/2)/2)*2,w,w);
  }
  function draw(kind,x,y,radius,t){
    if(t<0||t>=1)return;
    show(burst(kind,Math.max(16,Math.round(radius/8)*8),Math.floor(t*frames)),x,y);
  }
  // A heavy crescent that leads with a white edge and tears apart behind it.
  function slash(x,y,reach,aim,t,side=1){
    if(t<0||t>=1)return;
    const dir=((Math.round(aim*12/Math.PI)%24)+24)%24,frame=Math.floor(t*8),size=Math.round(reach/6)*6,r=size/3;
    show(tile("slash"+size+"."+dir+"."+frame+(side<0?"-":""),Math.ceil(r*1.08)*2+4,(put,half)=>{
      const pal=palettes.red,u=(frame+.5)/8,lead=-1.05+2.1*(1-(1-Math.min(1,u*1.7))**3),tail=-1.05+2.1*Math.max(0,(u-.3)/.7)**1.4;
      const base=dir*Math.PI/12;
      for(let yy=-half;yy<half;yy++)for(let xx=-half;xx<half;xx++){
        const d=Math.hypot(xx,yy)/r;
        if(d>1.02||d<.45)continue;
        let a=Math.atan2(yy,xx)-base;a=Math.atan2(Math.sin(a),Math.cos(a))*side;
        if(a<tail||a>lead||Math.abs(a)>1.05)continue;
        const along=(a-tail)/Math.max(.05,lead-tail);
        const thick=.36*Math.max(0,1-(a/1.05)**2)**.7*(.35+.65*along);
        const q=(1-d)/Math.max(.001,thick);
        if(q>1||dither(xx,yy)>.25+along*1.1)continue;
        put(xx,yy,q<.16?"#fffbe2":q<.36?"#ffd45e":q<.62?"#ff7a34":q<.84?pal[2]:pal[1]);
      }
    }),x,y,3);
  }
  return {draw,slash};
})();

const blastLife=.42;
// Friendly impacts share one look per source. Rapid sources stay small.
const blastKinds={bell:"bell",siren:"sound",flare:"red",union:"red",fist:"red",coal:"brass",pen:"brass"};
function paintBlasts(ground){
  let small=0;
  for(const e of run.effects){
    if(!e.blast)continue;
    const t=1-e.life/blastLife;
    // The bright opening sits above enemies. The rest burns out on the floor.
    if((t>=.34)!==ground)continue;
    const minor=e.blast==="pen"||e.blast==="union";
    if(minor&&++small>7)continue;
    blastArt.draw(e.burn>0?"fire":blastKinds[e.blast]||"brass",e.x,e.y,e.radius*(minor?.6:1),t);
  }
  for(const s of run.spells)if(s.fire){
    const t=1-s.life/blastLife;
    if((t>=.4)===ground)blastArt.draw("fire",s.x,s.y,s.radius,t);
  }
}
