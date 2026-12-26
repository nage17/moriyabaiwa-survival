// The keys of the siege: what each does, and which key the player has given it.
// The key handler in siege-ui.js knows only the first key of every action. read() turns the pressed key into that one,
// so a new action needs a row here and a line there written with its first key.
const siegeKeys=(()=>{
  "use strict";
  const saveKey="soviet-siege-keys";
  // [id, group, name, first key, when]
  // when: field (the foreman is out), chosen (a building is chosen), yard (nothing is), any (all but field), always.
  const rows=[
    ["fight","出陣","出陣する、戻る","KeyT","always"],
    ["north","出陣","上へ動く","KeyW","field"],["south","出陣","下へ動く","KeyS","field"],["west","出陣","左へ動く","KeyA","field"],["east","出陣","右へ動く","KeyD","field"],
    ["roll","出陣","回避","Space","field"],
    ["skill1","出陣","1つ目の技","Digit1","field"],["skill2","出陣","2つ目の技","Digit2","field"],["skill3","出陣","3つ目の技","Digit3","field"],
    ["soul1","出陣","伝説の戦士を憑依","Digit4","field"],["soul2","出陣","スターリンを憑依","Digit5","field"],
    ["rally","出陣","軍を集める、解く","KeyR","field"],["order0","出陣","軍：基本命令","KeyZ","field"],["order1","出陣","軍：破壊命令","KeyX","field"],["order2","出陣","軍：戦闘命令","KeyC","field"],["order3","出陣","軍：防衛命令","KeyV","field"],
    ["groupQ","建てる","守りの施設","KeyQ","yard"],["groupW","建てる","採掘の施設","KeyW","yard"],["groupE","建てる","工場の施設","KeyE","yard"],["groupR","建てる","支援の施設","KeyR","yard"],
    ["mass","建てる","囲んで置く","KeyZ","any"],["clear","建てる","囲んで撤去","KeyC","any"],
    ["up","強化","1段階強化","KeyA","any"],["raise","強化","選んだ施設を強化","KeyE","chosen"],["fold","強化","強化メニューを開く","KeyR","chosen"],["evolve","強化","進化、次の研究","KeyU","chosen"],
    ["most","強化","レベルアップ+10","KeyS","any"],["all","強化","すべてレベルアップ","KeyD","any"],["even","強化","レベルをそろえる","KeyX","any"],["out","強化","撤去","Delete","any"],
    ["study","画面","研究","KeyG","any"],["ledger","画面","生産の一覧","KeyL","any"],["ranges","画面","射程と稼働","KeyO","any"],["visit","画面","敵陣を見る","KeyV","any"],["home","画面","本部へ戻る","KeyH","any"],
    ["sortie","対戦","出撃の準備、出撃","KeyB","any"],["say","対戦","味方へ連絡","KeyU","yard"],["give","対戦","味方へ物資","KeyY","any"],["mic","対戦","マイク","KeyM","any"],
    ["stop","時間","一時停止","Space","any"],["fast","時間","早送り","KeyF","any"],["night","時間","夜を呼ぶ","KeyN","any"],["menu","時間","メニュー","KeyP","always"]
  ];
  const acts=new Map(rows.map(([id,group,name,first,when])=>[id,{id,group,name,first,when,key:first}]));
  let signs={};
  const digit=c=>/^Digit\d$/.test(c);
  // Arrows, Enter, Escape, Shift and the zoom keys always keep their work; the numbers take buildings and roads outside the field.
  const fits=(a,c)=>/^Key[A-Z]$/.test(c)||digit(c)&&a.when==="field"||/^(Space|Tab|Delete|Insert|Home|End|PageUp|PageDown|Bracket(Left|Right)|Quote|Backquote|Backslash|Comma|Period|Slash|IntlRo|IntlYen)$/.test(c);
  const meet=(a,b)=>a===b||a==="always"||b==="always"||a==="any"&&b!=="field"||b==="any"&&a!=="field";
  const clash=(a,c)=>[...acts.values()].filter(b=>b!==a&&b.key===c&&meet(a.when,b.when));
  // What a key may mean now, the nearest first.
  const layers={field:[["field"],["always","any","yard","chosen"]],chosen:[["chosen"],["always","any"],["yard"]],yard:[["always","any","yard"]]};
  function read(code,now){
    const c=code.replace(/^Numpad(\d)$/,"Digit$1"),near=[];let moved=false;
    for(const layer of layers[now]){
      const here=[...acts.values()].filter(a=>layer.includes(a.when)),a=here.find(a=>a.key===c);
      // A first key that means something nearer in the handler must not slip through from further away.
      if(a)return near.some(b=>b.first===a.first)?"":a.key===a.first?code:a.first;
      moved||=here.some(b=>b.first===c);near.push(...here);
    }
    return moved?"":code;
  }
  const names={Space:"Space",Tab:"Tab",Delete:"Del",Insert:"Ins",Home:"Home",End:"End",PageUp:"PgUp",PageDown:"PgDn",BracketLeft:"[",BracketRight:"]",Quote:"'",Backquote:"`",Backslash:"\\",Comma:",",Period:".",Slash:"/",IntlRo:"_",IntlYen:"¥"};
  const sign=c=>!c?"":/^Key/.test(c)?c.slice(3):digit(c)?c.slice(5):signs[c]||names[c]||c;
  const label=id=>sign(acts.get(id)?.key);
  // A small key on a button. Anything that is no action is shown as it stands.
  function cap(id){const k=document.createElement("kbd");if(acts.has(id)){k.dataset.act=id;k.textContent=label(id)}else k.textContent=id;return k}
  const paint=()=>{for(const k of document.querySelectorAll("kbd[data-act]"))k.textContent=label(k.dataset.act)};
  // {id} in a sentence becomes the key.
  const tell=text=>text.replace(/\{(\w+)\}/g,(all,id)=>acts.has(id)?label(id)||"（未設定）":all);
  function save(){
    const keys={};for(const a of acts.values())if(a.key!==a.first)keys[a.id]=a.key;
    try{Object.keys(keys).length?localStorage.setItem(saveKey,JSON.stringify({keys,signs})):localStorage.removeItem(saveKey)}catch{}paint();
  }
  // Gives an action a key. Whoever had it takes the old one, or its first one, or goes without. Returns what else changed, or null if the key cannot be used.
  function set(id,code,shown=""){
    const a=acts.get(id),c=code.replace(/^Numpad(\d)$/,"Digit$1");if(!a||!fits(a,c))return null;
    const old=a.key,others=clash(a,c);a.key=c;if(names[c]&&shown.length===1&&shown.trim())signs[c]=shown;
    for(const b of others){b.key="";b.key=[old,b.first].find(k=>k&&fits(b,k)&&!clash(b,k).length)||""}
    save();return others;
  }
  function reset(){for(const a of acts.values())a.key=a.first;signs={};save()}
  try{
    const v=JSON.parse(localStorage.getItem(saveKey))||{};
    for(const [c,t] of Object.entries(v.signs||{}))if(names[c]&&typeof t==="string"&&t.length===1)signs[c]=t;
    for(const [id,c] of Object.entries(v.keys||{})){const a=acts.get(id);if(a&&typeof c==="string"&&(!c||fits(a,c)))a.key=c}
    // A new action may have come with a key that the player already uses: it gives way.
    for(const a of acts.values())if(a.key&&a.key===a.first&&!(v.keys&&a.id in v.keys)&&clash(a,a.key).some(b=>b.key!==b.first))a.key="";
    for(const a of acts.values())if(a.key&&clash(a,a.key).length)a.key="";
  }catch{}
  return {acts,read,label,cap,tell,set,reset,paint,get changed(){return [...acts.values()].some(a=>a.key!==a.first)}};
})();
