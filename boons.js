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
  // Dark enamel plate, then a frame in the facility's colour once the picture is on it.
  const box=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const under=id=>g=>{
    box(g,0,0,24,24,"#191a2b");
    g.globalAlpha=.4;box(g,1,1,22,9,pixelKit.ramps[metals[id%4]][1]);
    g.globalAlpha=.25;box(g,1,10,22,6,pixelKit.ramps[metals[id%4]][1]);g.globalAlpha=1
  };
  const metals=["fire","aqua","violet","blue"];
  const over=id=>g=>{
    const ramp=pixelKit.ramps[metals[id%4]];
    box(g,0,23,24,1,ramp[2]);box(g,23,0,1,24,ramp[2]);
    box(g,0,0,23,1,tones[id%4]);box(g,0,0,1,23,tones[id%4]);
    for(const [x,y] of [[0,0],[23,0],[0,23],[23,23]])box(g,x,y,1,1,pixelKit.ink);
  };
  const pictures=[
    // Blast left behind by a leaping boot.
    k=>{
      k.blaze("fire",[1.5,13,5,12.6,5,8,8.6,10.6,11,6.6,12.4,11.4,17.4,11,15,14.6,18.6,17.4,14,18,13.6,22.4,10,19.6,6.6,22.6,6,18.6,2,19,4,15.8],{low:.1,gain:.19});
      k.ball("fire",9.6,15,2.4);k.row(9,14,2,"fire",5);
      k.slab("steel",[13,2,18,2,17.6,7,21.6,8.4,21.6,11,13,11,13.6,7],{base:.6,seam:true});
      k.row(13,2,5,"paper",4);k.row(13,11,9,"hide",3);k.px(15,5,"gold",4);k.px(15,7,"gold",4);
      k.row(8,4,4,"paper",5);k.row(6,6,5,"gold",4);k.px(3,8,"fire",3);k.px(18,20,"fire",3);k.px(20,15,"fire",2);
    },
    // Field medic's case.
    k=>{
      k.ring("hide",12,7,4.5,2.6);
      k.box("paper",3,7,18,14,{base:.68,bevel:1.5});
      k.row(3,11,18,"paper",2);k.row(3,12,18,"paper",5);
      for(const x of [5,17]){k.row(x,10,2,"gold",4);k.row(x,11,2,"gold",3);k.row(x,12,2,"gold",1)}
      k.cross("red",12,14,5,1.9,{base:.62});
    },
    // Tied folder, typed sheet and a wax seal.
    k=>{
      k.slab("hide",[3,5,9,5,10.4,7,19,7,19,21,3,21],{base:.55});
      k.slab("paper",[6.4,2.6,17.4,2.6,20.6,5.8,20.6,18,6.4,18],{base:.78,bevel:.9});
      k.slab("paper",[17,2.6,20.6,6.2,17,6.2],{base:.45,bevel:.6});
      k.row(8,5,6,"red",2);for(const [y,n] of [[8,10],[10,8],[12,10],[14,5]])k.row(8,y,n,"paper",1);
      k.row(12,10,4,"iron",0);k.row(12,11,4,"iron",0);
      k.ball("red",16,17,4.2);k.star("gold",16,17,2.6,{base:.7,shade:false});
    },
    // Discharge that swallows the bullets around it.
    k=>{
      k.ring("blue",12,12,9.9,7.8,{shade:false});
      for(const [x,y] of [[3,8],[20,15],[8,20],[16,3]]){k.clear(x,y,2,2);k.spark(x,y,"blue")}
      k.ball("blue",12,12,5.4,5.4,{shade:false});
      k.bolt("gold",5.4,3.2,1.04);
    },
    // One live round left in the magazine.
    k=>{
      k.slab("steel",[5,11,14.4,11,15,16,18,22,8.4,22,5.8,17],{base:.5,bevel:1.5});
      for(let i=0;i<3;i++){k.line(8+i*.5,14+i*2.6,13+i,14+i*2.6,"steel",0);k.line(8+i*.5,15+i*2.6,13+i,15+i*2.6,"steel",4)}
      k.row(5,11,10,"steel",5);
      k.rod("gold",10,11,10,6.6,6);k.row(7,10,6,"gold",1);k.row(7,7,6,"gold",5);
      k.blaze("red",[7,7,7.4,4.6,10,1.6,12.6,4.6,13,7],{low:.36,gain:.2});k.line(8,5,9,4,"red",5);
      k.row(4,4,2,"fire",3);k.row(15,3,3,"fire",4);k.row(16,6,3,"fire",2);k.px(5,7,"fire",2);
    },
    // Skull under an officer's cap.
    k=>{
      k.skull(12,13,1);
      k.slab("red",[4,6.4,6,3,12,1.8,18,3,20,6.4,18,8,6,8],{base:.6});
      k.slab("iron",[5,7.4,19,7.4,20,10,17,9.4,7,9.4,4,10],{base:.6});k.row(6,7,12,"gold",4);
      k.star("gold",12,5,3,{base:.75});
    },
    // Unbroken record: rising columns under a star.
    k=>{
      k.box("hide",3,19,18,3,{base:.6});
      for(let i=0;i<4;i++)k.box("violet",3+i*4.6,15-i*4,4,4+i*4,{base:.4+i*.09});
      k.star("gold",8.5,7,4.6,{base:.72});
    },
    // Riveted shield holding a charge.
    k=>{
      const s=[12,1.8,20.6,4.6,20,13,17,18,12,22.4,7,18,4,13,3.4,4.6];
      k.slab("steel",s,{base:.62,bevel:1.6});
      k.slab("blue",s.map((v,i)=>i%2?12+(v-12)*.74:12+(v-12)*.72),{base:.5,bevel:1.4});
      for(const [x,y] of [[5,6],[18,6],[11,20]])k.px(x,y,"gold",5);
      k.bolt("gold",6.4,4.6,.86);
      k.spark(2,3,"blue");k.spark(21,17,"blue");
    },
    // Pyre over the fallen.
    k=>{
      k.flame(12,12.6,.84);
      k.skull(7,15.4,.74);k.skull(17,15.4,.74);
      k.px(4,6,"fire",3);k.px(20,7,"fire",4);k.px(18,3,"fire",2);
    },
    // Salve bottle with a clock for a label.
    k=>{
      k.box("hide",9,2,6,3.4,{base:.66});
      k.box("green",8.4,5,7.2,3,{base:.7});
      k.slab("green",[7,7.6,17,7.6,19,10,19,21,17.6,22,6.4,22,5,21,5,10],{base:.5,bevel:1.6});
      k.line(6,11,6,18,"green",5);
      k.ball("gold",12.5,15,5.4);k.shape("paper",(x,y)=>Math.hypot(x-12.5,y-15)<4.1?.86:null,{shade:false});
      for(const [x,y] of [[12,11],[12,18],[8,14],[16,14]])k.px(x,y,"red",2);
      k.line(12,15,12,12,"iron",0);k.line(12,15,14,16,"red",2);
    },
    // Horned mask on a signed pact.
    k=>{
      k.slab("paper",[3,3,21,3,20,12,21,22,3,22,4,12],{base:.5,bevel:1});
      for(const s of [-1,1])k.slab("bone",[12+s*4,8,12+s*8.6,7,12+s*10,1.6,12+s*10.6,8,12+s*7,12],{base:.66});
      k.slab("violet",[5.6,8,9,6,15,6,18.4,8,19,13,16,18.4,12,21,8,18.4,5,13],{base:.5,bevel:1.7});
      for(const s of [-1,1]){k.slab("fire",[12+s*1.4,12.4,12+s*5.6,9.4,12+s*5.6,12.8,12+s*3,13.6],{base:.7,shade:false});k.px(s<0?8:15,11,"fire",5)}
      k.line(6,8,10,11,"violet",0);k.line(17,8,13,11,"violet",0);
      k.row(8,16,8,"iron",0);k.row(9,17,6,"iron",0);for(const x of [8,10,13,15])k.px(x,16,"bone",5);for(const x of [9,14])k.px(x,17,"bone",4);
      k.px(12,8,"violet",5);
    },
    // Weighted boot, coil and live current.
    k=>{
      k.boot("steel");
      k.row(6,13,8,"brass",4);k.row(6,14,8,"brass",2);
      k.bolt("gold",11.6,1,.78);
      k.spark(3,8,"blue");k.spark(19,12,"blue",false);
    }
  ];
  // Pixel picture on a facility-coloured plate, shared by the doors, HUD and journal.
  const icon=id=>pixelKit.tile("boon"+id,24,pictures[id],{before:under(id),after:over(id)});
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
    const own=run?.op?.boons||[];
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
