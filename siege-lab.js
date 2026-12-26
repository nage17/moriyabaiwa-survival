"use strict";
// 工区対抗戦: the research chart. Branches spread from the central laboratory; the lines are the studies' own conditions (from).
const siegeLab=(()=>{
  // Where a study hangs. Every group holds whole families, so that each line on the chart stays inside its branch.
  const groups=[
    {id:"aim",name:"照準と弾薬",pic:"look",note:"どの塔にも効く研究。射程、威力、撃つ速さを上げる",has:["optics","powder","load","slug","thrifty"]},
    {id:"guns",name:"塔",pic:"cannon",note:"大砲、機銃塔、電磁塔、熱線塔、結界塔を開き、強くする",has:["cannon1","arms","electro"]},
    {id:"yield",name:"採掘と工場",pic:"mine",note:"ジェム、米、弾、電力を多く作る",has:["dig","terrace","works","loot"]},
    {id:"carry",name:"運搬と研究点",pic:"relay",note:"荷を速く遠くへ運び、研究点を増やす",has:["rope","signal","school","soul"]},
    {id:"site",name:"本部と工事",pic:"core",note:"本部を固くし、建設と強化を安く速くする",has:["hull","rush","coregun","norm","repair","dawn"]},
    {id:"wall",name:"防壁と罠",pic:"wall",note:"防壁、鉄条網、探照灯、砲撃要請で敵を止める",has:["wall2","spikes","thorn","lamp","raid2"]},
    {id:"arms",name:"工区長の武器",pic:"sword",note:"出陣で使える武器を増やす",has:["arm1","arm2","arm3","arm4"]},
    {id:"hero",name:"鍛錬と憑依",pic:"face",note:"工区長を強くし、伝説の戦士とスターリンに変身できるようにする",has:["hero1","hero2","spirit1","hero3"]},
    {id:"camp",name:"召喚とボス",pic:"camp",note:"相手へ送り込む敵を強く、速く、安くし、兵を増やし、ボスを呼べるようにする",has:["depot","ranks","camp1","boss1"]}
  ];
  // The small sign beside a picture tells apart the studies of one building.
  const signs={optics:"wide",powder:"up",load:"fast",slug:"burst",thrifty:"save",cannon1:"wide",cannon2:"up",cannon3:"burst",cannon4:"wide",arms2:"up",arms3:"three",tesla2:"cold",tesla3:"burst",laser2:"up",laser3:"two",shield2:"wide",grid:"plus",
    dig:"fast",sift:"up",rope:"fast",signal:"wide",terrace:"up",works:"fast",loot:"plus",soul:"plus",school:"up",hull:"heart",rush:"fast",coregun:"up",norm:"save",repair:"plus",dawn:"heart",wall2:"heart",thorn:"burst",spikes2:"fire",lamp2:"wide",raid2:"up",
    hero1:"up",hero2:"fast",hero3:"clock",spirit3:"clock",army1:"plus",army2:"up",camp1:"fast",body:"heart",swift:"fast",depot:"plus",cheap:"save",ranks:"plus",drill:"up",boss5:"clock"};
  const glyphs={
    up:["#ffd182","...#...|..###..|.#####.|#######|..###..|..###..|..###.."],fast:["#8cf3d0","#..#...|##.##..|.##.##.|..##.##|.##.##.|##.##..|#..#..."],
    wide:["#9fd4ff","###.###|#.....#|#.....#|...#...|#.....#|#.....#|###.###"],save:["#8dffb0","..###..|..###..|..###..|#######|.#####.|..###..|...#..."],
    plus:["#8dffb0","..###..|..###..|#######|#######|#######|..###..|..###.."],heart:["#ff8b9c",".##.##.|#######|#######|#######|.#####.|..###..|...#..."],
    burst:["#ffb066","#..#..#|.#.#.#.|..###..|#######|..###..|.#.#.#.|#..#..#"],clock:["#fff0d1",".#####.|#..#..#|#..#..#|#..##.#|#.....#|#.....#|.#####."],
    cold:["#a8e8ff","...#...|.#.#.#.|..###..|#######|..###..|.#.#.#.|...#..."],fire:["#ff9a5c","...#...|..##...|..###..|.####.#|#######|#######|.#####."],
    two:["#ffd182","#.#.##.|#.#...#|.#....#|.#...#.|.#..#..|#.#.#..|#.#.###"],three:["#ffd182","#.#.##.|#.#...#|.#....#|.#..##.|.#....#|#.#...#|#.#.##."]};
  function sign(id){
    const [col,art]=glyphs[id],c=document.createElement("canvas"),g=c.getContext("2d"),rows=art.split("|");c.width=c.height=9;c.className="lb-sign";c.setAttribute("aria-hidden","true");
    for(const [ink,r] of [["#0b0a14",1],[col,0]]){g.fillStyle=ink;rows.forEach((row,y)=>[...row].forEach((p,x)=>{if(p==="#")g.fillRect(x+1-r,y+1-r,1+2*r,1+2*r)}))}
    return c;
  }
  // The chart in dots around the laboratory. Branches share the circle by the room they need.
  function chart(studies,flat){
    const kids=id=>studies.filter(v=>v.from===id),nodes=[],at={},some=groups.map(g=>({...g,has:g.has.filter(id=>studies.some(v=>v.id===id))})).filter(g=>g.has.length);
    // A study no group names would vanish from the chart: it joins the last branch instead.
    const placed=new Set,walk=id=>{placed.add(id);kids(id).forEach(v=>walk(v.id))};some.forEach(g=>g.has.forEach(walk));
    for(const v of studies)if(!placed.has(v.id)&&(!v.from||!studies.some(o=>o.id===v.from))){some[some.length-1].has.push(v.id);walk(v.id)}
    const gap=.8,room=id=>{const k=kids(id);return k.length?Math.max(1.2,k.reduce((n,v)=>n+Math.max(1.1,room(v.id)),0)):1},total=some.reduce((n,g)=>n+gap+Math.max(2.4,g.has.reduce((m,id)=>m+room(id),0)),0);
    const [sx,sy]=flat?[1.5,.7]:[.94,1.12],ring=flat?[275,430,540,650,760,870]:[215,400,545,690,835,980],put=(id,parent,a,r,kind,group)=>{const n={id,parent,x:Math.sin(a)*r*sx,y:-Math.cos(a)*r*sy,kind,group,size:kind==="hub"?100:kind==="root"?112:58};nodes.push(n);return at[id]=n};
    const root=put("",null,0,0,"root","");let turn=-(gap+Math.max(2.4,some[0].has.reduce((m,id)=>m+room(id),0)))/2;
    for(const g of some){
      const need=g.has.reduce((m,id)=>m+room(id),0),wide=Math.max(2.4,need),from=turn+gap/2+(wide-need)/2,hub=put("#"+g.id,root,(turn+(gap+wide)/2)/total*Math.PI*2,ring[0],"hub",g.id);let s=from,odd=0;
      const spread=(id,parent,s,depth,far)=>{const w=depth>1?Math.max(1.1,room(id)):room(id),n=put(id,parent,(s+w/2)/total*Math.PI*2,ring[depth]+far,"study",g.id);let t=s;const next=kids(id);next.forEach((v,k)=>{spread(v.id,n,t,depth+1,0);t+=Math.max(1.1,room(v.id))});return w};
      for(const id of g.has){const lone=!kids(id).length;s+=spread(id,hub,s,1,lone&&odd++%2?ring[2]-ring[1]:0);if(!lone)odd=1}
      turn+=gap+wide;
    }
    // Neighbours that touch push each other away, and nobody stands on a line of someone else.
    const shove=(n,x,y)=>{if(n!==root){n.x+=x;n.y+=y}};
    for(let k=0;k<900;k++){
      let calm=true;
      // Everybody keeps room for a name below.
      for(let i=1;i<nodes.length;i++)for(let j=0;j<i;j++){
        const a=nodes[i],b=nodes[j],dx=a.x-b.x,dy=a.y-b.y,big=a.kind!=="study"||b.kind!=="study",w=(big?172:128)-Math.abs(dx),h=(j?big?152:104:176)-Math.abs(dy);
        if(w>0&&h>0){if(w<h){const f=Math.sign(dx||1)*(w*.3+.1);shove(a,f,0);shove(b,-f,0)}else{const f=Math.sign(dy||1)*(h*.3+.1);shove(a,0,f);shove(b,0,-f)}calm=false}}
      for(const n of nodes)if(n.parent)for(const q of nodes){
        const p=n.parent;if(q===n||q===p||q===root)continue;const lx=n.x-p.x,ly=n.y-p.y,t=Math.max(0,Math.min(1,((q.x-p.x)*lx+(q.y-p.y)*ly)/(lx*lx+ly*ly))),dx=q.x-p.x-lx*t,dy=q.y-p.y-ly*t,d=Math.hypot(dx,dy)||1,min=q.size/2+14;
        if(t>.05&&t<.95&&d<min){const f=(min-d)*.3+.1;shove(q,dx/d*f,dy/d*f);shove(n,-dx/d*f*t,-dy/d*f*t);calm=false}}
      if(calm)break;
    }
    for(const n of nodes){n.x=Math.round(n.x);n.y=Math.round(n.y)}
    return {nodes,at,groups:some};
  }

  // o: match state s, rules S, the page's helpers, and learn(study), which buys and answers whether it did.
  function open(o){
    const {S,s,make,push,put,picture,icon,learn,play,shut,first}=o,studies=S.studies.filter(v=>!(v.duel&&s.solo)),by=id=>studies.find(v=>v.id===id);
    const {nodes,at,groups:mine}=chart(studies,innerWidth>=innerHeight),small=innerWidth<760||innerHeight<540;
    const view=make("div","lb-view"),plane=make("div","lb-plane"),card=make("section","lb-card"),bar=make("div","lb-bar"),nav=make("nav","lb-nav"),cam={x:0,y:0,z:1};
    const state=v=>S.rank(s,v.id)>=S.steps(v.id).length?"done":!S.ready(s,v.id)?"shut":s.free||s.rp>=S.fee(s,v.id)?"go":"wait",rate=()=>S.rates(s).find(r=>r[0]==="rp")?.[1]||0;
    const able=()=>studies.filter(v=>state(v)==="go").sort((a,b)=>S.fee(s,a.id)-S.fee(s,b.id));
    const badgeOf=g=>{const c=make("span","lb-penta");c.append(g.pic==="sword"?icon("arm1"):g.pic==="face"?icon("hero1"):picture(g.pic));return c};
    let picked="",sure=false,armed=false,dragged=false;

    // ---- The chart
    const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),lines=[];svg.setAttribute("aria-hidden","true");plane.append(svg);
    for(const layer of ["bed","pipe"])for(const n of nodes)if(n.parent){const l=document.createElementNS(ns,"line");for(const [k,v] of [["x1",n.parent.x],["y1",n.parent.y],["x2",n.x],["y2",n.y]])l.setAttribute(k,v);l.setAttribute("class",layer);svg.append(l);if(layer==="pipe")lines.push([l,n])}
    for(const n of nodes){
      const v=by(n.id),g=mine.find(g=>"#"+g.id===n.id),b=push("","lb-node",e=>{
        if(dragged)return;
        const again=picked===n.id&&(e.detail===0||armed);
        if(v&&again&&sure)buy(v);else{play("tap");pick(n.id,true)}});
      n.b=b;n.v=v;n.g=g;b.dataset.kind=n.kind;b.dataset.id=n.id;b.style.left=n.x+"px";b.style.top=n.y+"px";b.style.setProperty("--s",n.size+"px");
      const face=make("span","lb-face");b.append(face);
      if(v){face.append(icon(v.id));if(signs[v.id])b.append(sign(signs[v.id]));n.pips=make("span","lb-pips");if(S.steps(v.id).length>1)for(const _ of S.steps(v.id))n.pips.append(make("i"));n.price=make("em");b.append(n.pips,n.price,make("small","",v.name))}
      // A branch is a large blue pentagon over a signboard with its name: only studies are small octagons with a price.
      else if(g){face.remove();const plate=make("span","lb-plate");n.sum=make("small");n.count=make("em");plate.append(make("b","",g.name),n.sum);b.append(badgeOf(g),plate,n.count)}
      else{face.append(make("i","star"),picture("rp"));b.setAttribute("aria-label","中央研究室")}
      b.addEventListener("pointerdown",()=>{armed=picked===n.id&&sure});
      b.addEventListener("focus",()=>{if(!b.matches(":focus-visible")&&!o.pad())return;pick(n.id,false);reveal(n)});
      plane.append(b);
    }
    view.append(plane);

    // ---- Camera
    const seen=()=>{const r=view.getBoundingClientRect(),low=card.isConnected&&!card.hidden?card.getBoundingClientRect():null;const side=low&&low.width<r.width*.5&&innerHeight<540;return {w:side?r.width-low.width-8:r.width,h:low&&!side?low.top-r.top:r.height,top:56}};
    const reach=nodes.reduce((m,n)=>({x:Math.max(m.x,Math.abs(n.x)+50),y:Math.max(m.y,Math.abs(n.y)+55)}),{x:0,y:0});
    reach.top=Math.min(...nodes.map(n=>n.y))-45;reach.low=Math.max(...nodes.map(n=>n.y))+45;
    const lay=(glide=false)=>{
      cam.z=Math.max(small?.22:.35,Math.min(1.8,cam.z));cam.x=Math.max(-reach.x,Math.min(reach.x,cam.x));cam.y=Math.max(-reach.y,Math.min(reach.y,cam.y));
      const r=seen();plane.classList.toggle("glide",glide);plane.style.transform="translate("+Math.round(r.w/2-cam.x*cam.z)+"px,"+Math.round((r.h+r.top)/2-cam.y*cam.z)+"px) scale("+cam.z.toFixed(3)+")";view.dataset.far=String(cam.z<.57);plane.style.setProperty("--name",Math.max(13,Math.min(small?18:17,10.4/cam.z)).toFixed(1)+"px")};
    const look=(x,y,z=cam.z)=>{cam.x=x;cam.y=y;cam.z=z;lay(true)};
    const reveal=n=>{const r=seen(),x=(n.x-cam.x)*cam.z,y=(n.y-cam.y)*cam.z,mx=r.w/2-60,my=(r.h-r.top)/2-50;if(Math.abs(x)>mx||Math.abs(y)>my)look(n.x-Math.sign(x)*Math.min(Math.abs(x),mx)/cam.z,n.y-Math.sign(y)*Math.min(Math.abs(y),my)/cam.z)};
    const zoom=(f,px,py)=>{const r=seen(),a=(px??r.w/2)-r.w/2,b=(py??(r.h+r.top)/2)-(r.h+r.top)/2,was=cam.z;cam.z=Math.max(small?.22:.35,Math.min(1.8,cam.z*f));cam.x+=a/was-a/cam.z;cam.y+=b/was-b/cam.z;lay(px==null)};
    const home=()=>look(0,small?0:(reach.top+reach.low)/2,small?.62:whole());
    const whole=()=>{const r=seen();return Math.min((r.w-(nav.offsetWidth?nav.offsetWidth*2+30:0))/2/reach.x,(r.h-r.top)/(reach.low-reach.top))};
    // The branch's own picture stands in the middle, as large as the studies around it allow.
    const frame=id=>{
      const hub=at["#"+id],own=nodes.filter(n=>n.group===id),far=(f,room)=>Math.max(...own.map(f))+room,r=seen(),left=nav.offsetWidth?nav.offsetWidth+24:0,right=left?66:0;
      const z=Math.min((r.w/2-left)/far(n=>hub.x-n.x,68),(r.w/2-right)/far(n=>n.x-hub.x,68),(r.h-r.top)/2/Math.max(far(n=>hub.y-n.y,45),far(n=>n.y-hub.y,65)));look(hub.x,hub.y,Math.max(small?.5:.58,Math.min(1.1,z)))};
    const hands=new Map;let start=null;
    const middle=()=>{const p=[...hands.values()],x=p.reduce((n,q)=>n+q.x,0)/p.length,y=p.reduce((n,q)=>n+q.y,0)/p.length;return {x,y,d:p.length>1?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0}};
    view.addEventListener("pointerdown",e=>{if(e.button>0)return;if(!hands.size)dragged=false;hands.set(e.pointerId,{x:e.clientX,y:e.clientY});start={...middle(),x0:e.clientX,y0:e.clientY}});
    view.addEventListener("pointermove",e=>{
      if(!hands.has(e.pointerId))return;hands.set(e.pointerId,{x:e.clientX,y:e.clientY});const m=middle(),r=view.getBoundingClientRect();
      if(!dragged){if(hands.size<2&&Math.hypot(e.clientX-start.x0,e.clientY-start.y0)<8)return;dragged=true;for(const id of hands.keys())try{view.setPointerCapture(id)}catch{}}
      cam.x-=(m.x-start.x)/cam.z;cam.y-=(m.y-start.y)/cam.z;if(start.d&&m.d)zoom(m.d/start.d,m.x-r.left,m.y-r.top);start={...start,...m};lay()});
    const lift=e=>{if(!hands.delete(e.pointerId))return;if(hands.size)start={...start,...middle()};else if(dragged)setTimeout(()=>{if(!hands.size)dragged=false},0)};
    for(const k of ["pointerup","pointercancel"])window.addEventListener(k,lift);
    view.addEventListener("wheel",e=>{e.preventDefault();const r=view.getBoundingClientRect();zoom(Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*.0018),e.clientX-r.left,e.clientY-r.top)},{passive:false});

    // ---- The card of the chosen study
    const art=make("div","lb-art"),title=make("b"),pips=make("span","sg-pips"),note=make("p"),need=make("small"),go=push("","primary lb-go",()=>{const v=by(picked);if(!v)return;if(state(v)==="shut"){let to=by(v.from);while(to&&state(to)==="shut"&&to.from)to=by(to.from);if(to){play("tap");pick(to.id,true)}}else buy(v)}),head=make("div","lb-name");
    head.append(title,pips);card.append(art,head,note,need,go);card.setAttribute("aria-live","polite");
    function pick(id,move=false){
      const n=at[id];if(!n)return;picked=id;sure=true;for(const q of nodes)put(q.b.dataset,"on",String(q===n));
      art.replaceChildren(n.v?icon(id):n.g?badgeOf(n.g):picture("rp"),...(n.v&&signs[id]?[sign(signs[id])]:[]));tell();
      const was=view.dataset.branch||"";view.dataset.branch=n.group;for(const q of nodes)put(q.b.dataset,"in",String(!!n.group&&q.group===n.group));for(const [l,q] of lines)put(l.dataset,"in",String(!!n.group&&q.group===n.group));
      for(const g of mine)g.tab?.setAttribute("aria-pressed",String(n.group===g.id));
      if(n.kind==="root")move&&home();else if(n.group!==was||move&&n.kind==="hub")frame(n.group);if(n.kind==="study"&&(move||n.group!==was))setTimeout(()=>picked===id&&view.isConnected&&reveal(n),0);
    }
    function tell(){
      const n=at[picked],v=n.v,g=n.g;put(card.dataset,"state",v?state(v):"");put(card.dataset,"kind",n.kind);put(title,"textContent",v?v.name:g?g.name:"中央研究室");
      go.hidden=!v||state(v)==="done";
      if(!v){const own=studies.filter(q=>!g||at[q.id].group===g.id),done=own.filter(q=>state(q)==="done").length;pips.replaceChildren();put(note,"textContent",g?g.note:"青い五角形はカテゴリー。押すと、その先の研究が大きく開く");put(need,"textContent","完了 "+done+" / "+own.length+"　今できる研究 "+own.filter(q=>state(q)==="go").length);return}
      const st=state(v),rank=S.rank(s,v.id),most=S.steps(v.id).length,fee=S.fee(s,v.id),lack=Math.ceil(fee-s.rp),r=rate();
      pips.replaceChildren(...most>1?Array.from({length:most},(_,k)=>make("i",k<rank?"on":"")):[]);put(note,"textContent",v.note);
      const later=studies.filter(q=>q.from===v.id).map(q=>q.name).join("、");
      put(need,"textContent",st==="wait"?"あと"+lack+"点"+(r>0?"（約"+Math.ceil(lack/r)+"秒）":""):st==="shut"?"先に「"+by(v.from).name+"」が必要":(most>1?rank+" / "+most+"段階　":"")+(later?(rank?"この先：":"次に開く：")+later:st==="done"?"研究済み":""));
      const text=st==="shut"?"必要な研究へ":(rank?"次の段階　":"研究する　")+(s.free?"0":fee)+"点";put(go,"textContent",text);put(go.dataset,"state",st);
    }
    function buy(v){
      const st=state(v);if(st!=="go"||!learn(v)){play("deny");const b=at[v.id].b;b.classList.remove("no");void b.offsetWidth;b.classList.add("no");tell();return}
      const n=at[v.id];n.b.classList.remove("got");void n.b.offsetWidth;n.b.classList.add("got");refresh();
    }

    // ---- The edges: points above right, branches on the left
    const num=make("b"),speed=make("small"),points=make("div","lb-points"),next=push("","tool lb-next",()=>{const list=able();if(!list.length){play("deny");return}play("tap");const n=list.findIndex(v=>v.id===picked);pick(list[(n+1)%list.length].id,true)}),out=push("×","lb-out",shut);
    points.append(picture("rp"),num,speed);out.setAttribute("aria-label","研究を閉じる");out.title="閉じる（G）";
    const zooms=make("div","lb-zoom"),nearer=push("＋","tool",()=>zoom(1.25)),farther=push("－","tool",()=>zoom(.8)),all=push("全体","tool",()=>{play("tap");pick("",true)});nearer.setAttribute("aria-label","拡大");farther.setAttribute("aria-label","縮小");zooms.append(nearer,farther,all);
    bar.append(out,make("h2","","中央研究室"),...(o.net?[make("small","lb-net","オンライン中は時間が止まりません")]:[]),next,points);nav.setAttribute("aria-label","研究の枝");
    for(const [n,g] of mine.entries()){const b=push(g.name,"tool",()=>{play("tap");pick("#"+g.id,true)});b.dataset.id=g.id;g.chip=make("i");b.prepend(badgeOf(g));b.append(g.chip,make("kbd","",String(n+1)));g.tab=b;nav.append(b)}
    let last="";
    function refresh(){
      const now=studies.map(v=>state(v)+S.rank(s,v.id)).join();put(num,"textContent",s.free?"∞":String(Math.floor(s.rp)));put(speed,"textContent",s.free?"":"+"+o.fine(rate())+"/秒");
      if(now!==last){
        last=now;for(const n of nodes)if(n.v){const st=state(n.v),rank=S.rank(s,n.id);n.b.dataset.state=st;[...n.pips.children].forEach((p,k)=>p.className=k<rank?"on":"");put(n.price,"textContent",st==="done"||st==="shut"?"":s.free?"0":String(S.fee(s,n.id)));n.b.setAttribute("aria-label",n.v.name+"　"+({done:"研究済み",go:"研究できる",wait:"研究点が足りない",shut:"先に必要な研究がある"})[st]+(st==="done"?"":"　"+S.fee(s,n.id)+"点"))}
        for(const g of mine){const own=studies.filter(v=>at[v.id].group===g.id),k=own.filter(v=>state(v)==="go").length,hub=at["#"+g.id];hub.b.dataset.state=own.every(v=>state(v)==="done")?"done":"hub";put(hub.count,"textContent",k?String(k):"");put(hub.sum,"textContent","研究済み "+own.filter(v=>state(v)==="done").length+"/"+own.length);put(g.chip,"textContent",k?String(k):"");hub.b.setAttribute("aria-label","カテゴリー　"+g.name+"　今できる研究"+k)}
        for(const [l,n] of lines)l.dataset.state=n.kind==="hub"?"hub":n.b.dataset.state;
        const k=able().length;put(next,"textContent","今できる研究 "+k);next.dataset.some=String(!!k);
      }
      for(const n of nodes)if(n.v&&n.b.dataset.state==="wait")n.b.style.setProperty("--fill",Math.floor(100*s.rp/S.fee(s,n.id))+"%");
      for(const g of mine)g.tab.setAttribute("aria-pressed",String(at[picked]?.group===g.id));
      if(picked!==""||at[picked])tell();
    }
    // An arrow key goes to the nearest study in that direction.
    const steer=(dx,dy)=>{
      const n=at[picked]||at[""];let best=null,least=Infinity;
      for(const q of nodes){if(q===n||q.kind==="root"&&n.kind!=="hub")continue;const x=q.x-n.x,y=q.y-n.y,ahead=x*dx+y*dy,aside=Math.abs(x*dy)+Math.abs(y*dx);if(ahead<12||aside>ahead*1.6)continue;const cost=ahead+aside*1.5;if(cost<least){least=cost;best=q}}
      if(!best)return;play("tap");pick(best.id);reveal(best);best.b.focus({preventScroll:true});
    };
    const body=[view,bar,nav,zooms,card];
    return {body,steer,zoom,pages:n=>mine[n]&&nav.children[n].click(),start(){
      refresh();const n=at[first]||at[""];pick(n.id);if(n.id){frame(n.group);reveal(n);n.b.classList.add("seek")}else home();
      plane.classList.remove("glide");n.b.focus({preventScroll:true});sure=false;refresh();
      const size=()=>lay(),beat=setInterval(()=>{if(!view.isConnected||!o.alive()){clearInterval(beat);window.removeEventListener("resize",size);for(const k of ["pointerup","pointercancel"])window.removeEventListener(k,lift)}else refresh()},400);window.addEventListener("resize",size);
    }};
  }
  return {open,groups,chart};
})();
