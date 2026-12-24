"use strict";
// Four laboratories per slot. One level in either incoming branch opens the next patent.
const institute=(()=>{
  const prices=[[250,750,1500,3500],[250,750,1500,3500],[450,1050,2000,4000],[1250],[1750],[450,1050,2000,4000],[2500],[3000],[4000],[4500],[6000]];
  const parents=[[],[0],[0],[1],[2],[3,4],[5],[5],[6],[6,7],[7]];
  const positions=[[0,0],[-1,1],[1,1],[-1,2],[1,2],[0,3],[-1,4],[1,4],[-1.35,5],[0,5],[1.35,5]];
  const kinds=["基礎","試作","改良","精錬","校正","統合","増幅","展開","極限","結晶","完成"];
  // Name, effect per unit, description. Duration and probability are stored as fractions.
  const effects={
    guard:["積層装甲",.005,"雑魚からの通常被害を軽減（合計上限75%）"],
    shield:["防爆隔壁",.004,"ボスからの直接被害を軽減。固定ダメージを除く"],
    immune:["緊急遮断",.006,"被弾後の無敵時間を延長","秒"],
    toxin:["活性炭膜",.006,"毒・竜毒・感染の継続被害を軽減（上限95%）"],
    bleedGuard:["止血繊維",.006,"出血の継続被害を軽減（上限95%）"],
    heal:["衛生設備",.01,"通常の回復効果を増幅。回復上限・再生阻害は維持"],
    crisis:["不屈の壁",.007,"HPが半分以下の時に直接被害を軽減。固定ダメージを除く"],
    crit:["精密照準",.002,"会心率に加算","pt"],
    aim:["測距儀",.004,"距離180以上の会心率に加算","pt"],
    strike:["徹甲弾",.01,"会心ダメージ倍率に加算","pt"],
    elite:["標的識別",.008,"精鋭と守衛に対する威力を強化"],
    boss:["決戦教範",.005,"対ボス攻撃力に加算"],
    mob:["掃討戦術",.005,"対雑魚攻撃力に加算"],
    opener:["先制射撃",.006,"残りHPが75%以上の敵に追加威力"],
    finish:["追撃命令",.006,"残りHPが25%以下の敵に追加威力"],
    stride:["軽量骨格",.004,"移動速度に加算"],
    dash:["復帰機構",.003,"回避の待ち時間を短縮（合計上限65%）"],
    control:["脱出装置",.006,"拘束・麻痺・凍結の時間を短縮（上限85%）"],
    dodge:["位相滑走",.003,"回避の無敵時間を延長","秒"],
    riposte:["反転攻勢",.007,"ジャスト回避後の強化中に追加威力"],
    pursuit:["疾風機関",.01,"ジャスト回避後の強化時間を延長","秒"],
    magnet:["磁力収集",2,"結晶の回収半径を拡大","px"],
    rp:["記録装置",.008,"撃破による研究収入を増加"],
    xp:["学習回路",.006,"経験値結晶からの獲得量を増加"],
    bounty:["戦果褒章",5,"守衛・精鋭の撃破ごとに追加RPを獲得","RP"],
    near:["近接教範",.005,"距離100以内で追加威力"],
    far:["遠征光学",.005,"距離180以上で追加威力"]
  };
  const programs=[
    [["要塞化","guard","shield","immune"],["防疫局","toxin","bleedGuard","heal"],["救護隊","heal","crisis","immune"],["鉄の誓い","shield","crisis","guard"]],
    [["狙撃班","aim","far","crit"],["参謀局","elite","boss","opener"],["弾道学","strike","crit","finish"],["前線指揮","mob","opener","near"]],
    [["雪原行軍","stride","control","magnet"],["緊急離脱","dash","dodge","control"],["反撃機動","riposte","pursuit","dash"],["突撃隊","near","stride","dodge"]],
    [["科学勲章","rp","bounty","xp"],["収穫祭","magnet","xp","rp"],["赤旗勲章","boss","elite","finish"],["連邦英雄","finish","strike","riposte"]]
  ];
  const patents=[
    ["赤い要塞","HPが満タンの時、直接被害を25%軽減"],
    ["滅菌工程","ジャスト回避で通常毒・感染・出血を解除"],
    ["野戦病院","守衛撃破で最大HPの8%を回復"],
    ["最後の盾","HP25%以下の時、直接被害を15%軽減"],
    ["地平線","距離300以上の攻撃に威力＋12%"],
    ["攻城命令","結界による威力低下を60%から30%に緩和"],
    ["鋼の雨","減速中の敵への会心に威力＋15%"],
    ["前衛の誉れ","HP満タンの敵への威力＋15%"],
    ["雪上輸送","守衛撃破時に結晶を6秒間吸引"],
    ["退避信号","被弾時に回避の残り待ち時間を0.4秒短縮"],
    ["鏡面装甲","ジャスト回避直後の1秒間は確定会心"],
    ["突破口","ジャスト回避で減速を解除しHPを3回復"],
    ["計画達成","赤星の獲得ごとに追加500 RP"],
    ["星の引力","ジャスト回避で結晶を2秒間吸引"],
    ["赤旗掲揚","赤星1個につき対ボス威力に3pt加算"],
    ["戦列復帰","守衛撃破で回避を即時再使用可能にする"]
  ];
  const accent=["#ff7951","#76dbff","#72edbf","#ffcf58"];
  const fmt=n=>n.toLocaleString("ja-JP");
  const trees=programs.map((row,slot)=>row.flatMap(([name,...keys],lane)=>prices.map((costs,j)=>{
    const key=keys[[0,0,1,2,1,2,0,1,0,2,1][j]];
    const [label,unit,desc,suffix="%"]=effects[key];
    const step=unit*[1,1,1,2,2,1,2,2,3,3,4][j];
    const patent=j===10?patents[slot*4+lane]:null;
    return {slot,lane,j,key,name,label,patent,title:patent?.[0]??(label+"・"+kinds[j]),step,desc,costs,
      value:x=>"+"+Number((x*(suffix==="%"||suffix==="pt"?100:1)).toFixed(3))+suffix,
      prev:parents[j].map(i=>lane*11+i)};
  })));
  const ranks=(bag,s)=>bag.institute?.[s]||[];
  const limits={guard:.75,toxin:.95,bleedGuard:.95,control:.85,dash:.65};
  function apply(bag,stats){
    stats.patents=0;
    for(const k in effects)stats[k]??=0;
    bag.slots.forEach((id,s)=>{
      if(id==null)return;
      const levels=ranks(bag,s);
      levels.forEach((lv,i)=>{if(lv){const n=trees[s][i];stats[n.key]+=n.step*lv;if(n.patent)stats.patents|=1<<(4*s+n.lane)}});
    });
    for(const [key,max] of Object.entries(limits))stats[key]=Math.min(max,stats[key]);
  }
  function available(n,lv){return !n.prev.length||n.prev.some(i=>lv[i])}
  function buy(slot,index){
    if(mode!=="pause"||!run?.op||!ui.institute.open)return false;
    const bag=run.op.bag,n=trees[slot]?.[index],data=researchData(run.player);
    if(!n||bag.slots[slot]==null)return false;
    const lv=ranks(bag,slot),rank=lv[index]||0,cost=n.costs[rank];
    if(!cost||data.points<cost||!available(n,lv))return false;
    syncLedger();data.points-=cost;
    (bag.institute??={})[slot]=lv;lv[index]=rank+1;
    applyRelics();syncLedger();run.refreshPauseInventory?.();sample("loot");
    return true;
  }
  // Rehearsal only: buy the cheapest open patents until the budget runs out.
  function fund(bag,slot,budget){
    const lv=(bag.institute??=gearSlots.map(()=>[]))[slot]??=[];
    let spent=0;
    for(;;){
      let best=-1,price=Infinity;
      trees[slot].forEach((n,i)=>{
        const cost=n.costs[lv[i]||0];
        if(cost<price&&available(n,lv)){price=cost;best=i}
      });
      if(best<0||spent+price>budget)return spent;
      spent+=price;lv[best]=(lv[best]||0)+1;
    }
  }
  function progress(bag,s){
    const levels=ranks(bag,s);
    let spent=0,count=0;
    trees[s].forEach((n,i)=>{const lv=levels[i]||0;count+=lv;for(let j=0;j<lv;j++)spent+=n.costs[j]});
    return {spent,count};
  }
  const has=(s,id)=>!!(s?.patents&(1<<id));
  function perfect(p,o){
    const s=o.stats;
    if(has(s,1))p.poison=p.infected=p.fusionBleed=0;
    if(has(s,10))p.focusEnd=run.t+1;
    if(has(s,11)){p.frost=0;restoreHp(p,3)}
    if(has(s,13))run.magnetUntil=Math.max(run.magnetUntil,run.t+2);
  }
  function guardKill(o,p){
    if(has(o.stats,2))restoreHp(p,p.maxHp*.08);
    if(has(o.stats,8))run.magnetUntil=Math.max(run.magnetUntil,run.t+6);
    if(has(o.stats,15))p.evadeCD=0;
  }
  function defense(p,s){
    if(!s)return 1;
    if(p.hp===p.maxHp&&has(s,0))return .75;
    return (p.hp<=p.maxHp*.5?1-s.crisis:1)*(p.hp<=p.maxHp*.25&&has(s,3)?.85:1);
  }
  const stars=(s,count)=>1+count*(has(s,14)?.23:.2);
  function damage(e,p,s,amount,critical){
    const gap=squaredGap(e,p);
    const bonus=(gap<=10000?s.near:gap>=32400?s.far:0)+(p.perfectUntil>run.t?s.riposte:0)
      +(e.hp>=e.maxHp*.75?s.opener:e.hp<=e.maxHp*.25?s.finish:0);
    return amount*(1+bonus+(gap>=90000&&has(s,4)?.12:0)+(critical&&e.slow>0&&has(s,6)?.15:0)+(e.hp===e.maxHp&&has(s,7)?.15:0));
  }

  // Copper busbars, riveted castings and a snow-lit laboratory, rasterized once.
  const ink="#100f1c",dark="#212035",metal="#435169",rim="#8a9eaf",gold="#e9a548",cream="#fff1b2",red="#cc3033",ice="#86eeeb";
  function tools(w,h){
    const a=diaryRaster(w,h),{box:b,line:l,disc:d}=a;
    function plate(x,y,w,h,c){
      b(x,y,w,h,ink);b(x+1,y+1,w-2,h-2,rim);b(x+1,y+2,w-2,h-3,dark);b(x+2,y+2,w-4,h-4,c)
    }
    function gear(x,y,r){
      for(let i=0;i<16;i++){
        const angle=i*Math.PI/8,u=Math.sin(angle),v=Math.cos(angle);
        l(x+u*r*.68-1,y+v*r*.68-1,x+u*r-1,y+v*r-1,metal,3)
      }
      d(x,y,r-1,rim);d(x,y,r-2,metal);d(x,y,r-4,ink);
      for(let i=0;i<6;i++)l(x,y,x+(r-3)*Math.cos(i*Math.PI/3),y+(r-3)*Math.sin(i*Math.PI/3),metal,2);
      d(x,y,4,dark);d(x,y,2,gold)
    }
    return {...a,plate,gear}
  }
  let hall;
  function factory(){
    if(hall)return hall;
    const {c,g,box:b,line:l,disc:d,plate,gear,star}=tools(448,304);
    b(0,0,448,304,ink);
    let seed=512;
    const rnd=n=>(seed=seed*16807%2147483647)%n;
    for(let x=0;x<448;x+=16){
      plate(x,14,16,260,dark);
      for(let i=0;i<9;i++)b(x+3+rnd(10),20+rnd(230),1,2,metal)
    }
    for(const x of [17,129,241,353]){
      plate(x,38,78,197,metal);
      for(let j=0;j<175;j++)b(x+5,45+j,68,1,["#102135","#163349","#25506a","#416b7d","#956152"][Math.floor(j/35)]);
      for(let j=0;j<100;j++)b(x+6+rnd(65),48+rnd(154),1,1,"#faffff66");
      for(let j=0;j<68;j+=7){
        const y=178+rnd(21);b(x+5+j,y,7,219-y,dark);
        for(let k=0;k<4;k++)b(x+6+j,y+k*5+1,2,2,rnd(3)?gold:metal)
      }
      for(let j=0;j<=4;j++)b(x+4+j*17,45,2,178,ink);
      for(let j=0;j<=7;j++)b(x+4,45+j*25,70,2,ink);
      for(let j=0;j<17;j++){b(x+31+j,49,1,57-Math.abs(j-8),j<3||j>13?"#7d1e27":"#b52829")}
      star(x+39,73);
      for(let j=0;j<9;j++)plate(x+j*9,228,8,50,j%2?dark:metal)
    }
    for(const x of [0,112,224,336,448]){
      for(let j=-1;j<=1;j++){const k=x+j*6; b(k-2,0,5,300,ink);b(k-1,0,3,300,"#693935");b(k,0,1,300,"#cd7242")}
      for(let y=18;y<280;y+=43){plate(x-10,y,21,7,metal);for(let j of [-7,7])b(x+j,y+2,2,2,gold)}
      for(const y of [52,163,252]){gear(x,y,18);d(x,y,6,ink);d(x,y,4,"#be4735");d(x,y,2,cream)}
    }
    for(let x=0;x<448;x+=28){
      plate(x,0,28,16,metal);l(x+1,14,x+15,1,ink,2);l(x+15,1,x+26,14,ink,2);
      b(x,272,28,32,"#382535");plate(x,275,28,28,dark);
      for(let j=0;j<4;j++){b(x+4+j*5,280,3,14,ink);b(x+4+j*5,281,2,2+rnd(11),j%2?red:gold)}
    }
    for(let x=0;x<448;x++)b(x,19+Math.abs(Math.sin(x*Math.PI/112))*18,1,2,ink);
    for(const x of [56,168,280,392]){
      b(x,15,1,20,ink);plate(x-7,32,15,5,metal);b(x-5,37,11,2,cream);
      for(let j=0;j<25;j++)b(x-6-j/2,39+j,12+j,1,"#ffba4e22")
    }
    g.fillStyle="#0c122882";g.fillRect(0,0,448,304);
    hall=c;return c
  }
  const stamps=new Map();
  function symbol(key){
    if(stamps.has(key))return stamps.get(key);
    const {c,box:b,line:l,disc:d,star,plate,gear}=tools(24,24);
    function cross(x,y,col){b(x-2,y-6,5,13,col);b(x-6,y-2,13,5,col)}
    function wing(x,y,col){
      for(let j=0;j<4;j++){l(x,y+2*j,x+12-j*2,y-5+3*j,col,2);l(x,y+2*j,x+9-j*2,y-4+3*j,cream)}
    }
    function shield(color){
      for(let y=0;y<17;y++){const r=Math.min(8,17-y);b(12-r,y+3,r*2+1,1,gold);b(13-r,y+3,Math.max(0,r*2-1),1,color);b(13-r,y+3,r-1,1,"#ffffff35")}
      l(5,4,18,4,cream);l(5,4,5,12,cream)
    }
    function lens(x,y){d(x,y,5,gold);d(x,y,4,"#235483");l(x-3,y+1,x,y-2,ice,2);b(x-2,y-1,2,2,cream)}
    function slash(){l(3,18,18,3,red,3);l(4,19,19,4,cream)}
    switch(key){
      case "guard":shield("#4773a8");star(12,10);break;
      case "shield":shield("#a12d2c");for(const j of [6,10,14])l(j,7,j+3,10,cream,2);break;
      case "immune":d(12,12,9,gold);d(12,12,7,metal);l(12,6,12,12,cream,2);l(12,12,16,15,red,2);b(10,1,5,2,rim);break;
      case "toxin":d(12,11,9,"#48996e");for(let x of [8,16]){d(x,10,4,ink);d(x,10,2,ice);plate(x-3,15,6,6,metal)}b(11,12,3,6,cream);break;
      case "bleedGuard":for(let j=0;j<12;j++)b(12-j*.58,2+j,1+1.16*j,1,red);d(12,14,7,red);l(8,12,8,16,cream);l(12,17,19,10,cream,2);l(10,15,12,17,cream,2);break;
      case "heal":plate(2,6,20,15,red);b(9,3,7,3,gold);cross(12,13,cream);break;
      case "crisis":shield("#623254");l(13,4,9,11,gold,3);l(9,11,14,11,cream,2);l(14,11,10,17,gold,2);break;
      case "crit":for(const r of [8,6,4,2])d(12,12,r,r%4?ink:red);for(let x of [2,16]){b(x,12,7,1,cream);b(12,x,1,7,cream)}b(11,11,3,3,gold);break;
      case "aim":l(10,5,6,14,metal,5);l(14,5,17,14,metal,4);b(9,7,8,4,gold);lens(6,14);lens(18,14);break;
      case "strike":for(let j=0;j<3;j++){l(3+j*4,13+j*3,12+j*4,4+j*3,red,3);l(3+j*4,13+j*3,12+j*4,4+j*3,cream)}break;
      case "elite":for(let j=0;j<3;j++){l(4,9+j*4,11,13+j*4,gold,2);l(11,13+j*4,19,9+j*4,cream,2)}star(12,6);break;
      case "boss":b(4,8,17,11,"#ab3526");for(const x of [4,11,18]){l(x,12,x,5,gold,2);d(x+1,5,2,cream)}b(3,17,19,3,gold);star(12,12);break;
      case "mob":for(let x of [5,12,19]){d(x,13,3,rim);b(x-2,16,5,4,metal)}l(3,9,12,3,red,2);l(12,3,20,9,red,2);break;
      case "opener":wing(3,11,gold);l(4,20,18,6,ice,2);b(13,4,8,2,cream);b(19,5,2,7,cream);break;
      case "finish":d(11,12,8,metal);d(11,12,6,ink);slash();b(3,14,2,7,cream);b(4,19,7,2,cream);break;
      case "stride":wing(7,8,ice);b(6,11,7,8,"#a44f31");b(2,16,10,4,gold);b(2,20,13,1,cream);break;
      case "dash":for(let x of [2,8,14]){l(x,5,x+6,11,x===8?gold:ice,2);l(x+6,11,x,18,x===8?gold:ice,2)}break;
      case "control":for(let x of [7,17]){d(x,12,5,rim);d(x,12,3,ink)}slash();break;
      case "dodge":for(let x of [4,9,14]){l(x,7,x-3,18,x===14?cream:ice,2);d(x+2,5,2,gold)}break;
      case "riposte":shield("#294454");slash();l(5,11,11,18,gold,2);break;
      case "pursuit":gear(10,13,9);wing(9,9,ice);break;
      case "magnet":d(12,13,9,red);d(12,13,4,ink);b(2,3,21,10,ink);for(let x of [3,16]){b(x,4,5,10,red);b(x,3,5,4,cream)}break;
      case "rp":b(9,3,7,10,rim);b(7,2,11,2,cream);for(let j=0;j<10;j++)b(9-j*.65,11+j,7+j*1.3,1,j<3?cream:"#209e9d");b(9,15,3,3,ice);d(14,12,1,ice);break;
      case "xp":plate(1,5,22,15,gold);b(3,5,8,12,cream);b(13,5,8,12,cream);for(let j=7;j<16;j+=3){b(4,j,6,1,metal);b(14,j,6,1,metal)}b(16,3,3,8,red);break;
      case "bounty":b(6,2,13,9,red);b(10,2,4,8,gold);d(12,15,7,gold);d(12,15,5,"#9e4b27");star(12,15);break;
      case "near":l(4,4,19,19,ice,2);slash();l(11,18,18,11,gold,2);l(5,11,12,18,gold,2);break;
      case "far":l(4,20,11,13,gold,3);lens(14,10);l(10,16,16,21,cream);l(9,16,6,21,cream);break;
    }
    stamps.set(key,c);return c
  }

  function medal(n,lv,ready){
    const {c,g,box:b,disc:d,line:l}=tools(36,36);
    const light=lv?gold:ready?accent[n.lane]:"#747e93";
    const r=n.j===0||n.j>=8?17:15;
    d(18,18,r,ink);d(18,18,r-1,light);d(18,19,r-2,dark);d(18,17,r-3,metal);d(18,18,r-4,ink);
    for(let a=0;a<8;a++)b(18+Math.sin(a*Math.PI/4)*(r-2),18+Math.cos(a*Math.PI/4)*(r-2),1,1,cream);
    if(n.j>=8){
      for(const side of [-1,1])for(let i=0;i<4;i++){
        const x=18+side*(15-i);
        l(x,17+3*i,x+side*2,13+3*i,light,2);
      }
    }else if(n.j===3||n.j===4){
      for(const x of [3,29]){b(x,12,4,12,ink);b(x+1,13,2,10,light)}
    }
    g.drawImage(symbol(n.key),6,6);
    if(n.patent){b(11,0,15,5,red);for(let x of [12,17,22])b(x,0,2,4,cream)}
    if(n.j>=8)for(const i of [0,1,2]){l(13+i*4,31,14+i*4,33,gold,2);b(14+i*4,31,1,1,cream)}
    if(n.costs.length===4)for(let j=0;j<4;j++){b(8+j*5,31,5,4,ink);b(9+j*5,32,3,2,j<lv?cream:metal)}
    return c
  }
  function location(n){const [x,y]=positions[n.j];return [56+n.lane*112+x*25,43+y*46]}
  function schematic(tree,lv,selected){
    const {c,g,line:l,box:b,disc:d}=tools(448,304);
    g.drawImage(factory(),0,0);
    for(const n of tree){
      const [x,y]=location(n);
      for(const i of n.prev){
        const [a,h]=location(tree[i]),t=(h+y)/2,lit=lv[i],col=lit?gold:"#567080";
        for(const [u,v] of [[-2,ink],[-1,col],[0,lit?cream:"#99adb5"]]){
          const w=1-2*u;
          l(a+u,h,a+u,t+u,v,w);l(a+u,t+u,x+u,t+u,v,w);l(x+u,t+u,x+u,y,v,w)
        }
        d(x,t,2,ink);b(x-1,t-1,3,3,lit?cream:rim);
      }
    }
    const [x,y]=location(tree[selected]);
    for(let i=0;i<4;i++){
      const u=i&1?1:-1,v=i&2?1:-1;
      l(x+u*18,y+v*18,x+u*12,y+v*18,cream,2);
      l(x+u*18,y+v*18,x+u*18,y+v*12,cream,2);
    }
    return c
  }
  function insignia(n){
    const {c,g,box:b,line:l,disc:d,gear,star}=tools(132,66);
    b(0,0,132,66,"#271522");
    for(let x=0;x<132;x+=10){b(x,0,6,66,"#611b29");l(66,32,x,0,"#983328",3)}
    for(let x of [4,128])gear(x,49,25);
    for(let u of [-1,1])for(let j=0;j<8;j++){
      const x=66+u*(51-j*2),y=16+5*j;
      l(x,y,x-u*3,y+6,"#a45330",2);l(x,y,x+u*5,y-5,gold,2);l(x,y,x-u*3,y-6,cream);
    }
    d(66,33,31,ink);d(66,33,29,gold);d(66,33,27,metal);d(66,33,26,ink);
    for(let x of [21,111])star(x,10);
    g.drawImage(symbol(n.key),42,9,48,48);star(66,59);
    if(n.patent){star(55,56);star(77,56)}
    return c
  }
  function summary(s){
    return patents.filter((_,i)=>has(s,i)).map(p=>p[0]).join("・");
  }
  function open(slot,onReturn){
    const el=ui.institute;
    if(!run?.op||mode!=="pause"||el.open)return;
    const bag=run.op.bag,data=researchData(run.player);
    slot??=Math.max(0,bag.slots.findIndex(id=>id!=null));
    let chosen=0;
    el.innerHTML='<header><strong>★ 国家研究機関</strong><span>部位研究</span><output></output><button class="inst-weapons">武器研究</button><button class="inst-back">戻る ×</button></header><nav></nav><main><section></section><aside></aside></main><footer>各項目を1段階研究すると次の枝へ進めます。合流は片方で開放。全分岐を取得可能。装備を替えても遠征中は有効です。</footer>';
    const q=s=>el.querySelector(s),map=q("section"),info=q("aside"),nav=q("nav");
    q(".inst-back").onclick=()=>el.close();
    const weapons=q(".inst-weapons");
    weapons.prepend(skillIcon(0,"attack",run.player.weapon));
    weapons.onclick=()=>{
      ui.research.openTree();
      if(ui.research.open)ui.research.addEventListener("close",()=>{
        if(!el.open)return;
        run.refreshPauseInventory?.();render();weapons.focus({preventScroll:true});
      },{once:true});
    };
    el.onclose=()=>{el.replaceChildren();onReturn?.()};
    el.onkeydown=e=>e.stopPropagation();
    function invest(i){
      if(!buy(slot,i))return;
      render();map.querySelectorAll("button")[i].focus({preventScroll:true});
    }
    function next(s){
      const lv=ranks(bag,s),t=trees[s];
      const index=t.findIndex((n,i)=>available(n,lv)&&n.costs[lv[i]||0]<=data.points);
      return index<0?0:index;
    }
    function render(){
      const lv=ranks(bag,slot),tree=trees[slot],equipped=bag.slots[slot]!=null;
      q("output").textContent=fmt(data.points)+" RP";
      nav.replaceChildren();
      gearSlots.forEach((name,s)=>{
        const id=bag.slots[s],prog=progress(bag,s);
        const tab=button("","",()=>{slot=s;chosen=next(s);render();nav.children[s].focus({preventScroll:true})});
        tab.innerHTML="<b>"+name+"</b><small>"+(id==null?"未装着":prog.count+" / 92")+"</small>";
        tab.prepend(marchIcon(id??[0,9,1,3][s]));tab.classList.toggle("vacant",id==null);
        tab.setAttribute("aria-pressed",String(slot===s));nav.append(tab)
      });
      map.replaceChildren(document.createElement("canvas"));
      programs[slot].forEach(([name],i)=>{
        const label=document.createElement("b");label.textContent=name;
        label.style.cssText="left:"+i*25+"%;color:"+accent[i];map.append(label)
      });
      const controls=[];
      tree.forEach((n,i)=>{
        const level=lv[i]||0,unlocked=available(n,lv),cost=n.costs[level],ready=unlocked&&equipped&&cost<=data.points;
        const [x,y]=location(n);
        const cell=button("","",()=>select(i));
        cell.style.cssText="left:"+x/448*100+"%;top:"+y/304*100+"%;--lamp:"+accent[n.lane];
        cell.classList.toggle("sealed",!unlocked);cell.classList.toggle("ready",ready);
        cell.title=n.name+" ／ "+n.title+"　"+level+"/"+n.costs.length+"　"+(cost?fmt(cost)+" RP":"MAX");
        cell.setAttribute("aria-label",cell.title);
        cell.append(medal(n,level,ready));cell.ondblclick=()=>invest(i);
        if(level===n.costs.length)cell.classList.add("done");
        map.append(cell);controls.push(cell);
      });
      function select(i){
        chosen=i;
        controls.forEach((a,j)=>a.setAttribute("aria-pressed",String(j===i)));
        map.firstChild.replaceWith(schematic(tree,lv,i));
        const n=tree[i],level=lv[i]||0,cost=n.costs[level],prog=progress(bag,slot);
        let total=0;
        tree.forEach((a,j)=>{if(a.key===n.key)total+=a.step*(lv[j]||0)});
        const req=n.prev.map(j=>tree[j].title).join(" または ");
        const locked=!available(n,lv);
        info.innerHTML='<small>'+n.name+'　／　'+kinds[n.j]+'　'+level+' / '+n.costs.length+'</small><h3>'+n.label+'</h3><p>'+n.desc+'</p><div>この部位の累計<br><strong>'+n.value(total)+(cost?" → "+n.value(total+n.step):"")+'</strong></div>';
        info.prepend(insignia(n));
        if(n.patent){
          const extra=document.createElement("p");
          extra.className="inst-patent";extra.textContent="★ "+n.patent.join("　");
          info.querySelector("div").after(extra)
        }
        const action=button(!equipped?"装備が必要":!cost?"研究完了":locked?"未開放":data.points<cost?"不足 "+fmt(cost-data.points)+" RP":"研究する　"+fmt(cost)+" RP","",()=>invest(i));
        action.disabled=!equipped||!cost||locked||data.points<cost;info.append(action);
        const capped=limits[n.key]&&run.op.stats[n.key]>=limits[n.key];
        const hint=document.createElement("p");hint.textContent=!equipped?"赤軍装備庫でこの部位に装備してください。":locked?"条件　"+req+" を1段階":cost?(capped?"現在の装備では上限到達。次の枝は開放可能。":"必要 "+fmt(cost)+" RP　／　ダブルクリック可"):"この項目は最大です。";
        const summary=document.createElement("div");summary.className="inst-progress";
        summary.innerHTML="研究済 "+lv.filter(Boolean).length+" / 44　　"+prog.count+" / 92 段階<progress max='92' value='"+prog.count+"'></progress>完遂まで "+fmt(200000-prog.spent)+" RP";
        info.append(hint,summary)
      }
      select(chosen)
    }
    chosen=next(slot);render();el.showModal();el.scrollTop=0;
  }
  return {open,fund,apply,damage,progress,has,perfect,guardKill,defense,stars,summary};
})();
