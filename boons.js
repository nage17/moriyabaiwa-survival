"use strict";
// Underground boons. Each lasts for one battlefield and changes how it is played.
// The id is saved: id % 4 is the facility (0 arsenal, 1 infirmary, 2 archive, 3 substation).
// Ids 0-3 also exist in older saves, so never renumber this list.
const boons=(()=>{
  const list=[
    {name:"火薬回避",door:["回避した場所で","大爆発"],text:"回避すると、よけた場所が爆発する。敵に近づいてから回避すると強い"},
    {name:"野戦病院",door:["今すぐ全回復","残機＋1"],text:"今すぐ体力が全回復し、残機＋1。残機が満タンなら1,500 RP",once:true},
    {name:"機密書類",door:["今すぐ","4,000 RP"],text:"今すぐ4,000 RPを受け取る。戦いは楽にならない",once:true},
    {name:"放電回避",door:["ジャスト回避で","弾を消す"],text:"ジャスト回避（当たる直前の回避）で、まわりの小さな弾を消し、敵を3秒遅くする"},
    {name:"最後の弾倉",door:["体力半分以下で","攻撃力＋40%"],text:"体力が半分以下の間、攻撃力＋40%。回復しすぎると切れる"},
    {name:"精鋭狩り",door:["精鋭と守衛を倒すと","体力8%回復"],text:"精鋭か守衛を倒すたびに、最大HPの8%を回復する"},
    {name:"無傷の記録",door:["無傷で倒し続けて","攻撃力 最大＋30%"],text:"1体倒すごとに攻撃力＋1%、最大＋30%。被弾すると0に戻る"},
    {name:"過充電の盾",door:["12秒 無傷なら","盾が1枚"],text:"12秒間被弾しないと盾が1枚できる。盾は次の被弾を1回防ぐ"},
    {name:"大粛清の火",door:["8体倒すごとに","大爆発"],text:"8体倒すごとに、最後に倒した敵が爆発する。敵を集めて戦うと強い"},
    {name:"時限の傷薬",door:["被弾後5秒よけると","傷が半分戻る"],text:"被弾しても、続けて5秒間よけきれば、受けた傷の半分が戻る"},
    {name:"禁断の契約",door:["攻撃力＋35%","被ダメージ＋25%"],text:"攻撃力＋35%。そのかわり、受けるダメージ＋25%",risk:true},
    {name:"高圧の靴",door:["回避の待ち−40%","歩く速さ−12%"],text:"回避の待ち時間が40%短くなる。そのかわり、歩く速さ−12%",risk:true}
  ];
  const tones=["#ff9654","#66efbb","#d4a0ff","#71dbff"];
  const shieldTime=12,salveTime=5,chain=8;
  const has=(id,o=run?.op)=>!!o?.boons?.includes(id);
  // Progress inside one stretch of play. Nothing here is saved.
  const state=()=>run.boon??={streak:0,kills:0,charge:0,shield:false,wound:0,salve:0};
  // Three different facilities, one of their three boons each. The fourth entry keeps the saved shape.
  function deck(){
    return [0,1,2,3].map(i=>[Math.random(),i+4*Math.floor(Math.random()*3)]).sort((a,b)=>a[0]-b[0]).map(a=>a[1])
  }
  function activate(o,perks){o.boons=[...new Set(perks)].filter(id=>list[id]&&!list[id].once)}
  function burst(at,radius,p){
    const flat=5*(p.power+1.4*combatLevel(p));
    cancelSmallShots({},shot=>distance(at,shot)<=radius);
    run.effects.push({x:at.x,y:at.y,radius,color:tones[0],burn:1,blast:"coal",life:blastLife});
    for(const e of run.enemies){
      if(e.hp<=0||distance(at,e)>radius+e.type.size)continue;
      const strong=e.type.boss||e.warden||e.sentry;
      hitEnemy(e,strong?flat:Math.max(flat,e.maxHp*(e.unit!=null?.2:.45)),"blast","地下の恩恵")
    }
    sample("boom",.2,.12)
  }
  function dash(p){if(has(0))burst({x:p.x,y:p.y},95,p)}
  function just(p){
    if(!has(3))return;
    for(const shot of run.threats)if(shot.life>0&&["orb","poison","water"].includes(shot.kind)&&distance(shot,p)<260){
      shot.life=0;run.particles.push({x:shot.x,y:shot.y,vx:0,vy:-24,life:.22,color:tones[3]})
    }
    for(const e of run.enemies)if(distance(e,p)<260)e.slow=Math.max(e.slow||0,3);
    run.effects.push({x:p.x,y:p.y,radius:200,color:tones[3],burn:0,blast:"bell",life:blastLife});
    sample("shock",.16)
  }
  function kill(enemy){
    const p=run.player,s=state();
    if(has(6))s.streak=Math.min(30,s.streak+1);
    if(has(5)&&(enemy.sentry||enemy.unit!=null)){restoreHp(p,p.maxHp*.08);workshopMark("ration",p.x-25,p.y)}
    if(has(8)&&++s.kills>=chain){s.kills=0;burst(enemy,125,p)}
  }
  // A ready shield swallows one ordinary hit.
  function block(p){
    const s=run.boon;
    if(!has(7)||!s?.shield)return false;
    s.shield=false;s.charge=0;p.hurt=.7;sample("shock",.2);
    run.effects.push({x:p.x,y:p.y,radius:60,color:tones[3],burn:0,blast:"bell",life:blastLife});
    return true
  }
  function wounded(lost){
    const s=state();s.streak=0;s.charge=0;
    if(has(9)&&lost>0){s.wound=lost*.5;s.salve=salveTime}
  }
  function tick(p,dt){
    if(!run.op.boons?.length||p.hp<=0)return;
    const s=state();
    if(has(7)&&!s.shield&&(s.charge+=dt)>=shieldTime){s.shield=true;sample("gem",.12,.1,1.3)}
    if(s.salve>0&&(s.salve-=dt)<=0){restoreHp(p,s.wound);s.wound=0;workshopMark("ration",p.x-25,p.y)}
  }
  function power(o,p){
    if(!o.boons?.length)return 0;
    return (has(4,o)&&p&&p.hp<=p.maxHp*.5?.4:0)+(has(6,o)?.01*(run.boon?.streak||0):0)+(has(10,o)?.35:0)
  }
  const guard=o=>has(10,o)?1.25:1,recovery=()=>has(11)?.6:1,stride=()=>has(11)?.88:1;
  // Pixel seal on a facility-coloured plate, shared by the doors, HUD and journal.
  function icon(id){
    return marchArt.stamp("boon"+id,24,24,({rect:R,line:L,disk:D,edge:E})=>{
      const c=tones[id%4],k="#100f20",w="#fff5be",r="#d8323f";
      E(1,1,22,22,k,c,k);
      if(id===0){D(12,14,6,r);D(12,14,4,"#ff9654");D(12,14,2,w);for(const [x,y] of [[4,6],[19,6],[4,18],[19,18]])L(x,y,x<12?x+3:x-3,y<12?y+3:y-3,c,2)}
      if(id===1){R(9,5,6,14,r);R(5,9,14,6,r);R(10,6,2,12,"#ff8a8a");R(6,10,12,2,"#ff8a8a")}
      if(id===2){R(5,5,12,15,"#9c7a4c");R(7,4,12,15,w);for(const y of [7,10,13])R(9,y,8,1,"#6b5a4a");R(13,14,5,4,r)}
      if(id===3){D(12,12,8,"#1b4a66");L(14,4,9,12,w,2);L(9,12,14,12,w,2);L(14,12,10,20,w,2)}
      if(id===4){for(let j=0;j<3;j++){R(5+j*5,j===2?9:12,4,j===2?10:7,j===2?"#ffb347":"#5d5648");R(6+j*5,j===2?6:10,2,3,j===2?r:"#5d5648")}}
      if(id===5){D(12,11,7,"#8a8f9e");R(8,16,8,4,"#8a8f9e");R(8,9,3,4,k);R(13,9,3,4,k);R(11,14,2,2,k);R(16,4,4,2,r);R(17,3,2,4,r)}
      if(id===6){for(let j=0;j<4;j++)R(5+j*4,17-j*4,3,3+j*4,j===3?w:c);R(5,20,15,1,w)}
      if(id===7){for(let y=0;y<14;y++){const h=y<7?7:Math.max(1,14-y);R(12-h,5+y,h*2,1,"#2c7ba0")}R(11,6,2,11,w);R(7,9,10,2,w)}
      if(id===8){D(8,14,4,k);D(8,14,3,"#8a5a3a");D(16,14,4,k);D(16,14,3,"#8a5a3a");D(12,9,5,r);D(12,9,3,"#ffb347");R(11,8,2,2,w)}
      if(id===9){R(9,4,6,3,w);E(7,7,10,13,"#2f8f6e",w,k);R(11,10,2,7,w);R(9,12,6,2,w)}
      if(id===10){D(12,12,8,"#4a1a5c");R(7,9,4,3,r);R(13,9,4,3,r);R(8,15,8,2,w);for(const x of [9,12,15])R(x,14,1,4,k);L(6,4,8,7,c,2);L(18,4,16,7,c,2)}
      if(id===11){R(7,5,5,10,"#8f9db0");R(7,13,12,5,"#8f9db0");R(6,18,14,2,k);L(17,5,14,9,w,2);L(14,9,18,9,w,2);L(18,9,15,12,w,2)}
    })
  }
  // One chip per lasting boon under the HP bar: the picture and only the number that matters now.
  function reading(id,p){
    const s=run.boon;
    if(id===4)return p.hp<=p.maxHp*.5?"＋40%":"";
    if(id===6)return "＋"+(s?.streak||0)+"%";
    if(id===7)return s?.shield?"盾あり":Math.ceil(shieldTime-(s?.charge||0))+"秒";
    if(id===8)return "あと"+(chain-(s?.kills||0));
    if(id===9)return s?.salve>0?Math.ceil(s.salve)+"秒":"";
    return ""
  }
  const chips=new Map();
  function hud(p){
    const own=run.op?.boons||[];
    for(const [id,node] of chips)if(node.hidden===own.includes(id))node.hidden=!own.includes(id);
    for(const id of own){
      let node=chips.get(id);
      if(!node){
        node=document.createElement("span");node.className="boon";node.title=list[id].name+"　"+list[id].text;
        node.style.color=tones[id%4];node.append(picture(id),document.createElement("b"));
        document.getElementById("effects").append(node);chips.set(id,node)
      }
      const text=reading(id,p),lit=String(id===4?!!text:id===7?!!run.boon?.shield:id===9?!!text:true);
      if(node.lastChild.textContent!==text)node.lastChild.textContent=text;
      if(node.dataset.lit!==lit)node.dataset.lit=lit
    }
    return own.length>0
  }
  function picture(id){
    const c=document.createElement("canvas");c.width=c.height=24;c.getContext("2d").drawImage(icon(id),0,0);
    c.setAttribute("aria-hidden","true");return c
  }
  // Only the states that change the next move are shown on the hero.
  function aura(p){
    if(run.op?.boons?.includes(7)&&run.boon?.shield)pixelRing(p.x,p.y-4,25,tones[3],2)
  }
  return {list,tones,deck,activate,has,dash,just,kill,block,wounded,tick,power,guard,recovery,stride,icon,picture,hud,aura}
})();
