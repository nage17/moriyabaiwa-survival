"use strict";

// Pixel-grid drawings for attack, evolution and support icons.
const skillTiles = new Map();
function skillTile(id, support, up) {
  const key=id+(support?"-support":up?"-gold":"");
  if(skillTiles.has(key))return skillTiles.get(key);
  const tile=document.createElement("canvas");
  tile.width=tile.height=24;
  const pen=tile.getContext("2d");
  const grid=Array.from({length:24},()=>Array(24).fill(""));
  const dark="#171426", metal="#7387a5", pale="#d4e6ff", white="#fffbd9",
    gold="#ffca4e", copper="#be672c", red="#ed4248", blue="#49acf3",
    aqua="#62ead6", purple="#ac83fb", green="#82d164", pink="#ff8ca1";
  const main=up?gold:support?aqua:blue;
  function rect(x,y,w,h,c){
    x=Math.round(x);y=Math.round(y);
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(grid[j]&&i>=0&&i<24)grid[j][i]=c;
  }
  function dot(x,y,c,s=1){rect(x-(s-1)/2,y-(s-1)/2,s,s,c)}
  function line(x,y,u,v,c,s=1){
    const n=Math.max(1,Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))));
    for(let i=0;i<=n;i++)dot(x+(u-x)*i/n,y+(v-y)*i/n,c,s);
  }
  function disc(x,y,r,c){
    for(let j=-r;j<=r;j++){
      const w=Math.round(Math.sqrt(r*r-j*j));
      rect(x-w,y+j,2*w+1,1,c);
    }
  }
  function rim(x,y,r,c,width=2){
    disc(x,y,r,c);disc(x,y,r-width,"");
  }
  function star(x,y,c=white){
    rect(x-2,y,5,1,c);rect(x,y-3,1,7,c);dot(x,y,white);
  }
  function cross(x,y,c){rect(x-2,y-6,5,13,c);rect(x-6,y-2,13,5,c)}
  function bolt(x,y,c){
    for(let j=0;j<9;j++)rect(x+3-Math.round(j*.6),y+j,5,1,c);
    rect(x-2,y+8,10,3,c);
    for(let j=0;j<9;j++)rect(x+3-Math.round(j*.59),y+10+j,Math.max(1,5-Math.floor(j*.55)),1,c);
    line(x+4,y+1,x,y+7,white);
  }
  function flame(x,y){
    for(let i=-1;i<=1;i++){
      const h=i===0?12:i===1?9:7;
      for(let j=0;j<h;j++)rect(x+i*5-2+Math.round(Math.sin(j*.5)),y-j,Math.min(6,h-j),1,j<5?red:"#ff7929");
    }
    disc(x,y,7,red);disc(x,y+1,5,"#ff9f25");disc(x,y+2,3,white);
    line(x,y-4,x-1,y+1,gold,3);
  }
  function boot(c){
    rect(5,3,9,13,c);rect(4,2,11,4,pale);rect(4,6,11,2,dark);
    rect(5,13,13,7,c);rect(15,15,6,5,c);rect(4,19,17,3,metal);
    for(let i=0;i<3;i++)rect(10,9+i*3,5,1,white);
    rect(5,20,15,1,white);rect(17,15,3,2,pale);
  }
  function starMedal(x,y){
    disc(x,y,7,copper);disc(x,y-1,6,gold);
    line(x,y-5,x-3,y+3,red,2);line(x,y-5,x+3,y+3,red,2);
    line(x-4,y-2,x+4,y-2,red,2);dot(x,y-1,white);
  }
  const name=support?id+"S":id;
  switch(name){
    case "spear":case "spearS":
      line(3,21,17,7,copper,3);line(3,20,16,7,gold);
      line(10,10,15,15,red,2);line(10,10,4,11,red,2);
      if(!support)for(let i=0;i<9;i++)line(22-i,2+i,22-i*.5,2+i,up?gold:pale,2);
      line(13,11,22,2,white);break;
    case "fist":case "fistS":
      rect(4,10,16,10,support?pale:copper);rect(7,13,10,4,dark);
      for(let j=0;j<4;j++){disc(4+j*5,8,3,up?red:gold);disc(4+j*5,8,1,dark);dot(4+j*5,5,white)}
      rect(5,18,14,2,up?red:gold);break;
    case "flare":case "flareS":
      line(5,20,14,10,metal,6);line(4,19,13,10,pale,2);line(9,9,15,15,red,3);
      if(!support){disc(17,6,5,up?gold:red);star(17,6)}break;
    case "siren":case "sirenS":
      for(let j=0;j<12;j++)rect(3+j,10-j*.5,1,5+j,up?gold:support?aqua:red);
      rect(14,4,2,17,pale);rect(4,14,4,7,metal);
      for(let j=-1;j<=1;j++)line(18,12+j*4,22,12+j*7,gold,2);break;
    case "starterS":
      for(const x of [3,12]){line(x,4,x+6,11,aqua,3);line(x+6,11,x,19,blue,3);line(x,3,x+6,10,white)}break;
    case "axeS":
      for(let j=0;j<7;j++)rect(8-j,8+j,14,1,pale);
      rect(2,15,14,4,metal);for(let j=0;j<6;j++)rect(16+j,14-j,1,5,blue);
      star(8,5);line(4,14,15,14,white);break;
    case "bowS":
      line(3,18,18,3,metal,4);line(4,18,19,3,aqua,2);line(5,20,20,5,white);
      dot(3,20,gold,4);dot(20,3,gold,4);break;
    case "scytheS":
      for(let i=-1;i<=1;i++){line(11,21,11+i*6,5,gold,2);for(let j=0;j<3;j++)dot(11+i*(7-j),4+j*3,gold,3)}
      rect(6,13,12,4,red);rect(8,13,5,1,pink);break;
    case "hammerS":
      line(4,19,18,5,metal,5);line(3,18,17,4,pale,2);for(let i=0;i<3;i++)line(3+i*3,16-i*3,7+i*3,20-i*3,copper,2);
      line(15,3,20,8,aqua,3);break;
    case "halo":
      rim(11,12,9,main);rim(11,12,6,up?copper:aqua,1);star(11,12);star(18,6);dot(3,15,white,2);break;
    case "haloS":
      rim(11,13,9,red,5);rect(1,2,21,11,"");
      for(const x of [2,16]){rect(x,3,5,11,red);rect(x,3,5,5,pale);rect(x,3,2,5,white)}
      star(11,8,gold);break;
    case "thunder":bolt(8,2,up?"#dc9aff":blue);if(up){line(5,10,2,15,purple);line(19,6,16,11,purple);}star(4,6);star(18,17);break;
    case "thunderS":boot(blue);line(1,11,6,11,aqua,2);line(2,15,7,15,white);break;
    case "fire":
      if(up)for(let i=0;i<6;i++){line(1+i,3+i*2,11,12+i,gold,2);line(22-i,3+i*2,12,12+i,gold,2)}
      flame(11,14);break;
    case "fireS":case "fieldS":
      for(let j=0;j<19;j++){let w=8-Math.max(0,j-11);rect(11-w,3+j,w*2+1,1,metal);rect(11-w,3+j,w+1,1,blue)}
      rect(3,3,17,2,pale);if(id==="fire")cross(11,11,white);else{line(11,4,11,19,pale);dot(6,7,white,2);dot(16,7,white,2)}break;
    case "steel":case "ball":
      if(id==="steel")flame(12,13);
      else for(let i=0;i<3;i++)line(1,8+i*4,11,8+i*4,i===1?white:blue,2);
      disc(13,14,8,id==="steel"?red:metal);disc(12,13,6,id==="steel"?gold:main);
      dot(10,10,white,4);dot(14,8,pale,2);line(12,20,17,18,dark);break;
    case "steelS":
      for(const y of [5,16]){rect(3,y,17,5,metal);rect(4,y,15,1,white);for(const x of [4,19]){disc(x,y+2,3,aqua);dot(x,y+2,dark,2)}}
      rect(1,11,22,2,"#ff9031");break;
    case "cloak":
      for(let y=2;y<22;y++){const r=Math.min(10,Math.floor(y*.52)+1);rect(12-r,y,2*r,1,pale);rect(12,y,r,1,blue)}
      disc(12,9,4,dark);rect(10,8,4,1,aqua);rect(9,13,6,2,red);line(12,16,12,21,metal,2);break;
    case "cloakS":
      line(2,6,21,6,metal,2);rect(9,11,6,2,gold);
      for(const x of [6,17]){disc(x,12,5,copper);disc(x,12,4,aqua);line(x-2,12,x,10,white,2)}break;
    case "ration":
      rect(4,2,15,20,copper);for(let i=0;i<2;i++)for(let j=0;j<3;j++){rect(5+i*7,3+j*6,6,5,"#753c32");rect(5+i*7,3+j*6,5,1,"#ffab68")}
      rect(3,14,17,8,red);rect(3,13,17,2,pale);star(11,18,gold);break;
    case "rationS":
      rect(8,3,7,14,copper);rect(6,3,11,4,gold);rect(10,8,3,5,dark);rect(2,15,20,5,metal);rect(3,15,18,2,pale);break;
    case "dog": {
      const fur=up?"#374677":"#9c4828", trim=up?aqua:"#ffae43";
      for(const side of [-1,1]){
        const x=11+side*7;
        for(let i=0;i<9;i++)rect(x-(side>0?i:0),2+i,i+1,1,fur);
        line(x,5,x-side*2,9,trim,2);
      }
      disc(11,11,8,fur);
      for(const side of [-1,1]){
        const x=11+side*5;
        line(x+side*2,9,x-side*2,11,trim,2);
        rect(x-1,11,3,2,dark);dot(x,11,up?aqua:white);
        line(x+side*3,13,x,17,white,3);
      }
      disc(11,15,4,white);rect(9,13,5,2,dark);rect(10,15,3,1,dark);
      rect(10,17,3,2,red);rect(5,19,13,2,up?blue:red);
      dot(11,20,gold,3);dot(11,20,white);
      if(up){line(14,1,10,6,gold,2);line(10,6,14,6,gold);line(14,6,11,9,gold)}
      break;
    }
    case "dogS":
      rect(4,10,16,11,copper);for(let i=0;i<10;i++)rect(11-i,2+i,2*i+2,1,red);
      rect(9,13,6,8,dark);rect(6,12,2,7,gold);line(2,10,11,2,white);break;
    case "gear":case "rail":
      for(let i=0;i<8;i++){const a=i*Math.PI/4;line(11,11,11+8*Math.cos(a),11+8*Math.sin(a),metal,2);if(id==="gear")dot(11+9*Math.cos(a),11+9*Math.sin(a),gold,4)}
      rim(11,11,8,id==="gear"?copper:pale,3);
      for(let i=0;i<8;i++){const a=i*Math.PI/4;line(11,11,11+6*Math.cos(a),11+6*Math.sin(a),metal,2)}
      disc(11,11,4,up?gold:red);dot(11,11,white,3);break;
    case "gearS":case "field":
      for(const x of [5,11,17])for(let j=0;j<9;j++)dot(x+Math.sin(j*.7)*1.5,3+j,id==="field"?main:white,2);
      for(let j=0;j<8;j++)rect(2+j,13+j,20-2*j,1,id==="field"?metal:red);rect(2,13,20,2,gold);break;
    case "ballS":
      for(const x of [7,17]){disc(x-3,x===7?18:15,3,aqua);rect(x,x===7?6:3,2,13,pale)}
      line(7,7,18,4,aqua,3);break;
    case "coal":
      flame(11,13);rect(2,14,20,4,metal);rect(2,14,20,1,pale);for(const x of [5,16])rect(x,18,3,4,copper);break;
    case "coalS":boot(copper);break;
    case "dice":
      rect(3,3,18,18,copper);rect(3,3,16,16,gold);rect(4,3,14,2,white);
      for(const [x,y] of [[6,7],[15,7],[11,11],[6,15],[15,15]])dot(x,y,dark,3);break;
    case "diceS":disc(11,12,10,copper);disc(11,11,9,gold);disc(11,11,7,copper);disc(11,11,6,gold);star(11,11);star(18,5);break;
    case "drain":line(5,2,10,11,red,5);line(18,2,13,11,red,5);starMedal(12,15);break;
    case "drainS":
      rect(5,4,14,18,metal);rect(6,6,12,14,green);rect(9,2,6,2,pale);rect(10,8,3,10,white);rect(7,11,9,3,white);break;
    case "railS":rim(9,9,7,aqua,4);line(10,15,19,17,aqua,3);line(19,17,19,21,copper,3);star(17,5);break;
    case "beam":
      for(let i=0;i<14;i++)rect(8+i,10-i*.55,1,4+i,up?gold:"#9eedff");
      rect(2,7,8,10,metal);rect(7,6,3,12,pale);line(6,16,3,21,copper,2);line(6,16,12,21,copper,2);break;
    case "beamS":
      rect(6,4,12,17,blue);for(const x of [2,17])rect(x,6,5,11,metal);rect(6,3,12,4,pale);rect(10,4,4,17,dark);
      for(const y of [9,13,17])rect(10,y,4,1,gold);break;
    case "pen":
      line(5,17,17,5,copper,5);line(4,16,16,4,gold,3);line(16,4,19,7,pale,2);line(17,3,20,6,red,3);line(3,18,5,20,white,3);dot(2,21,metal,2);break;
    case "penS":
      rect(2,5,20,16,copper);for(const x of [2,12]){rect(x,4,9,14,white);for(let j=0;j<3;j++)rect(x+1,7+j*3,6,1,metal)}
      rect(11,5,1,15,red);break;
    case "bell":
      disc(11,6,4,gold);for(let j=0;j<12;j++){const w=4+Math.floor(j/3);rect(11-w,6+j,2*w+1,1,gold);rect(11+w-2,6+j,3,1,copper)}
      line(9,7,7,15,white,2);disc(11,19,3,copper);rect(2,17,19,2,white);break;
    case "bellS":disc(11,9,8,gold);rect(3,9,17,13,gold);rect(5,7,13,13,"#82404a");cross(11,13,white);break;
    case "union":
      for(const [x,y] of [[5,15],[18,15],[11,8]]){disc(x,y,4,gold);rect(x-4,y+4,9,3,red)}
      break;
    case "unionS":rect(2,4,20,16,white);rect(2,4,20,2,metal);cross(12,12,red);break;
    case "cold":
      for(let i=0;i<6;i++){const a=i*Math.PI/3;const x=11+9*Math.sin(a),y=11+9*Math.cos(a);line(11,11,x,y,main,2);dot(x,y,pale,3)}
      dot(11,11,white,5);break;
    case "coldS":rect(6,3,13,16,aqua);rect(2,9,6,7,blue);rect(5,18,14,4,pale);for(const x of [9,12,15])rect(x,3,1,7,metal);break;
    case "coil":
      rect(9,4,6,16,metal);for(const y of [7,11,15]){rect(3,y,18,3,gold);rect(3,y,16,1,white)}
      rect(6,19,12,3,metal);disc(12,4,3,gold);break;
    case "coilS":rect(3,4,18,17,metal);rect(5,6,14,13,dark);rect(5,2,4,3,aqua);rect(15,2,4,3,aqua);line(13,7,9,12,gold,2);line(9,12,14,12,gold,2);line(14,12,10,17,gold,2);break;
    default: throw Error("Missing skill art: "+name);
  }
  if(up){star(19,5);star(4,18,gold)}
  for(let y=0;y<24;y++)for(let x=0;x<24;x++){
    const c=grid[y][x];
    if(!c)continue;
    pen.fillStyle=dark;pen.fillRect(x-1,y-1,3,3);
  }
  for(let y=0;y<24;y++)for(let x=0;x<24;x++){
    const c=grid[y][x];
    if(!c)continue;
    const top=!grid[y-1]?.[x], bottom=!grid[y+1]?.[x];
    pen.fillStyle=c;pen.fillRect(x,y,1,1);
    if(c!==dark && (top||bottom)){
      pen.fillStyle=top?"#fff7d343":"#2a12274a";pen.fillRect(x,y,1,1);
    }
  }
  skillTiles.set(key,tile);
  return tile;
}

