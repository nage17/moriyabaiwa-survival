"use strict";
// 工区対抗戦: evolutions of the ropeway tower and the four weapons. Only data and pure lookups; siege.js applies them.
// base: steps shared by every building of the kind. a, b: two roads. A weapon takes one of them once its base is complete;
// a ropeway tower may walk both. A step's fx holds the totals of its road up to that step.
const siegeEvo=(()=>{
  const trees={
    relay:{both:true,
      base:[{name:"高い支柱",cost:100,note:"索道の範囲が1マス広がる",fx:{range:1}}],
      a:{name:"採掘監督所",tag:"採掘",steps:[
        {name:"採掘監督所",cost:250,note:"範囲内の採掘と農業が20%速くなる",fx:{dig:.2}},
        {name:"突撃作業隊",cost:700,note:"範囲内の採掘と農業が40%速くなる",fx:{dig:.4}},
        {name:"労働英雄の鉱区",cost:1800,note:"範囲内の採掘と農業が60%速くなる",fx:{dig:.6}}]},
      b:{name:"工場監督所",tag:"工場",steps:[
        {name:"工場監督所",cost:250,note:"範囲内の工場、発電所、研究所、召喚炉が15%速くなる",fx:{work:.15}},
        {name:"三交代制",cost:700,note:"範囲内の工場などが30%速くなる",fx:{work:.3}},
        {name:"眠らぬ工業地区",cost:1800,note:"範囲内の工場などが45%速くなる",fx:{work:.45}}]}},
    cannon:{
      base:[{name:"長距離照準",cost:60,gain:.1,note:"射程が0.5マス伸びる",fx:{range:.5}},{name:"速い装填",cost:120,gain:.18,note:"撃つ間隔が15%短くなる",fx:{cd:.85}}],
      a:{name:"ガトリング砲",tag:"速射",steps:[
        {name:"ガトリング砲",cost:280,gain:.5,note:"約2.2倍の速さで連射する。1発の威力は下がる",fx:{cd:.45,power:.75,feed:.5,cue:"rapid"}},
        {name:"不夜城ガトリング",cost:840,gain:.5,note:"約3.6倍の速さで撃ち続ける。砲弾を多く使う",fx:{cd:.28,power:.75,feed:.5,cue:"rapid"}}]},
      b:{name:"おにぎり榴弾砲",tag:"重砲",steps:[
        {name:"おにぎり榴弾砲",cost:280,gain:.5,note:"重いおにぎりを撃つ。威力と爆発が大きく、射程も1マス伸びる",fx:{cd:1.3,power:2,range:1,blast:1.25,rice:true,cue:"heavy"}},
        {name:"もち米特大砲",cost:840,gain:.55,note:"爆発がさらに広がり、もち米が敵の足にくっついて遅くする",fx:{cd:1.4,power:2.6,range:1,blast:1.5,rice:true,stick:2.5,cue:"heavy"}}]}},
    gun:{
      base:[{name:"長い銃身",cost:75,gain:.1,note:"射程が0.5マス伸びる",fx:{range:.5}},{name:"給弾の改良",cost:150,gain:.18,note:"撃つ間隔が15%短くなる",fx:{cd:.85}}],
      a:{name:"赤い弾幕",tag:"弾幕",steps:[
        {name:"赤い弾幕",cost:360,gain:.45,note:"同時に狙う敵が2体増える",fx:{targets:2,power:.95}},
        {name:"赤い吹雪",cost:1080,gain:.5,note:"同時に狙う敵が4体増え、威力も25%上がる",fx:{targets:4,power:1.25}}]},
      b:{name:"凍土の狙撃銃",tag:"狙撃",steps:[
        {name:"凍土の狙撃銃",cost:360,gain:.45,note:"いちばん体力の多い敵を、装甲ごと撃ち抜く。射程が2マス伸びる",fx:{snipe:true,cd:4,power:7,range:2,feed:4,cue:"heavy"}},
        {name:"一撃必殺",cost:1080,gain:.6,note:"威力が上がり、体力が25%を切った敵はその場で倒す。おにぎり部長には効かない",fx:{snipe:true,cd:4,power:11,range:2.5,feed:4,finish:.25,cue:"heavy"}}]}},
    tesla:{
      base:[{name:"高い鉄塔",cost:130,gain:.1,note:"射程が0.5マス伸びる",fx:{range:.5}},{name:"寒冷碍子",cost:260,gain:.15,note:"敵を遅くする時間が1秒伸び、威力が15%上がる",fx:{slow:1,power:1.15}}],
      a:{name:"極北の吹雪塔",tag:"凍結",steps:[
        {name:"極北の吹雪塔",cost:600,gain:.4,note:"電撃が2体多く飛び移り、当たった敵を短く凍らせる。威力も15%上がる",fx:{jumps:2,ice:.35,power:1.15,cue:"frost"}},
        {name:"永久凍土",cost:1800,gain:.5,note:"5体多く飛び移り、凍る時間が伸びる。威力も50%上がる",fx:{jumps:5,ice:.6,power:1.5,cue:"frost"}}]},
      b:{name:"雷雲召喚塔",tag:"落雷",steps:[
        {name:"雷雲召喚塔",cost:600,gain:.5,note:"敵が集まる場所へ雷を落とし、まとめて焼く",fx:{sky:1.1,power:1.5,cue:"tesla"}},
        {name:"赤都雷帝",cost:1800,gain:.6,note:"雷が太くなり、威力も範囲も増える。電力を多く使う",fx:{sky:1.45,power:2.3,volt:1.5,cue:"tesla"}}]}},
    laser:{
      base:[{name:"望遠レンズ",cost:210,gain:.1,note:"射程が0.5マス伸びる",fx:{range:.5}},{name:"節電回路",cost:400,gain:.12,note:"使う電力が35%減り、威力が10%上がる",fx:{volt:.65,power:1.1}}],
      a:{name:"溶鉱炉レンズ",tag:"収束",steps:[
        {name:"溶鉱炉レンズ",cost:950,gain:.5,note:"同じ敵を焼き続けるほど熱くなり、3秒で威力が2.2倍になる",fx:{focus:2.2,cue:"flame"}},
        {name:"人工太陽",cost:2800,gain:.6,note:"3秒で威力が4倍になる。おにぎり部長に強い",fx:{focus:4,cue:"flame"}}]},
      b:{name:"プリズム塔",tag:"拡散",steps:[
        {name:"プリズム塔",cost:950,gain:.5,note:"熱線が3本に分かれ、3体を同時に焼く",fx:{beams:3,power:.75}},
        {name:"赤星プリズム",cost:2800,gain:.6,note:"熱線が5本に分かれ、5体を同時に焼く",fx:{beams:5,power:.95}}]}}
  };
  const roads=["base","a","b"],none={range:0,cd:1,power:1,volt:1,dig:0,work:0,targets:0,jumps:0,slow:0,ice:0,stick:0,feed:1,blast:0,beams:1,focus:1,finish:0,sky:0};
  const steps=(k,road)=>{const t=trees[k];return !t?[]:road==="base"?t.base:t[road]?.steps||[]},at=(b,road)=>b.evo?.[roads.indexOf(road)]||0;
  // Adds up what a building has become. Same steps, same answer, so each mix is worked out once.
  const known=new Map();
  function of(b){
    if(!b?.evo||!trees[b.k])return none;const key=b.k+b.evo.join();let v=known.get(key);if(v)return v;
    v={...none};
    for(const fx of [...steps(b.k,"base").slice(0,b.evo[0]).map(p=>p.fx),steps(b.k,"a")[b.evo[1]-1]?.fx,steps(b.k,"b")[b.evo[2]-1]?.fx])for(const n in fx||{})v[n]=["cd","power","volt"].includes(n)?v[n]*fx[n]:["range","targets","jumps","slow"].includes(n)?v[n]+fx[n]:fx[n];
    known.set(key,v);return v;
  }
  // The next step on a road. shut says why it cannot be taken.
  function next(b,road){
    const t=trees[b.k],list=steps(b.k,road),n=at(b,road),step=list[n]||null;let shut="";
    if(step&&road!=="base"&&!t.both){if(at(b,road==="a"?"b":"a"))shut="もう一方の道を選択済み";else if(at(b,"base")<t.base.length)shut="共通の強化を終えると選べる"}
    return {step,n,of:list.length,shut};
  }
  // Anything read from a save or from another machine passes through here.
  function clean(k,v){
    const t=trees[k];if(!t||!Array.isArray(v))return null;
    const evo=roads.map((r,n)=>Number.isInteger(v[n])?Math.max(0,Math.min(steps(k,r).length,v[n])):0);
    if(!t.both){if(evo[1])evo[2]=0;if(evo[1]||evo[2])evo[0]=t.base.length}
    return evo.some(Boolean)?evo:null;
  }
  const code=b=>b.evo?b.evo[0]+b.evo[1]*4+b.evo[2]*16:0,decode=(k,v)=>clean(k,[v&3,v>>2&3,v>>4&3]);
  const taken=b=>b.evo?roads.flatMap(r=>steps(b.k,r).slice(0,at(b,r))):[];
  const spent=b=>taken(b).reduce((v,p)=>v+p.cost,0),worth=b=>taken(b).reduce((v,p)=>v*(1+(p.gain||0)),1);
  const title=b=>{const r=at(b,"a")>=at(b,"b")?"a":"b",n=at(b,r);return n&&!trees[b.k].both?steps(b.k,r)[n-1].name:""};
  return {trees,roads,at,of,next,clean,code,decode,spent,worth,title};
})();
