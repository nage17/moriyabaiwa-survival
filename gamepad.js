"use strict";
// Controllers. Movement is read as a direction; everything else is turned into the
// keys and clicks the game already understands, so no screen needs its own pad code.
// Loaded first, so it sees real key presses before any screen swallows them.
// Globals from other files are only touched once polling runs.
const gamepad=(()=>{
 const brands={
   xbox:{face:["A","B","X","Y"],side:["LB","RB","LT","RT"],menu:"☰",view:"⧉"},
   sony:{face:["✕","○","□","△"],side:["L1","R1","L2","R2"],menu:"OPTIONS",view:"SHARE"},
   nintendo:{face:["B","A","Y","X"],side:["L","R","ZL","ZR"],menu:"＋",view:"−"}
 };
 const none={x:0,y:0},dead=.24;
 // Research cells: the first press selects, a second one on the same cell buys.
 const buyable=".rt-node[data-state=ready][aria-pressed=true],#institute section .ready[aria-pressed=true]";
 const cells={research:".rt-node[aria-pressed=true]",institute:"section button[aria-pressed=true]"};
 const targets="button,input,select,summary,a[href]";
 const evades=[0,1,2,4,5,6,7];
 let on=false,brand="xbox",swap=false,looping=false,active=null,lean=none;
 let was=[],fresh=new Set(),screen="",since=0,armed=false,repeat=null,spot=null,scrollAt=0,tip=0,toured=false;
 const held=new Set(),stack=[],boards=[];
 try{swap=localStorage.getItem("ussr-pad-swap")==="on"}catch{}

 // The right-hand button confirms on Nintendo pads, the lower one elsewhere. The setting swaps them.
 const confirmIndex=()=>(brand==="nintendo")!==swap?1:0;
 const backIndex=()=>1-confirmIndex();
 const names=()=>brands[brand];
 const okName=()=>names().face[confirmIndex()],backName=()=>names().face[backIndex()];
 function identify(id){
   return /057e|nintendo|switch|joy-?con|^pro controller/i.test(id)?"nintendo":/054c|playstation|dualshock|dualsense|^wireless controller/i.test(id)?"sony":"xbox";
 }

 // ---------- Reading the pad ----------
 function read(pad){
   const down=pad.buttons.map(b=>b.pressed||b.value>.5);
   let [x=0,y=0]=pad.axes,far=Math.hypot(x,y);
   if(far<dead)x=y=0;
   else{const k=Math.min(1,(far-dead)/(.92-dead))/far;x*=k;y*=k}
   // Pads without the standard layout report their cross as one axis with eight steps.
   const hat=pad.mapping!=="standard"&&pad.axes.length>9?Math.round((pad.axes[9]+1)*3.5):-1;
   if(hat>=0&&hat<8){down[12]=[7,0,1].includes(hat);down[15]=[1,2,3].includes(hat);down[13]=[3,4,5].includes(hat);down[14]=[5,6,7].includes(hat)}
   const u=(down[15]?1:0)-(down[14]?1:0),v=(down[13]?1:0)-(down[12]?1:0);
   if(u||v){const n=Math.hypot(u,v);x=u/n;y=v/n}
   const look=pad.mapping==="standard"?pad.axes[3]||0:0;
   return {down,x,y,look:Math.abs(look)>dead?look:0};
 }
 const busy=s=>s.down.some(Boolean)||Math.hypot(s.x,s.y)>.5;
 function key(code,type="keydown",target=window,repeat=false){target.dispatchEvent(new KeyboardEvent(type,{code,repeat,bubbles:true,cancelable:true}))}
 function tap(code,target){key(code,"keydown",target);key(code,"keyup",target)}
 function hold(codes){
   for(const code of [...held])if(!codes.includes(code)){held.delete(code);key(code,"keyup")}
   for(const code of codes)if(!held.has(code)){held.add(code);key(code)}
 }

 // ---------- Which screen has the controls ----------
 function track(list){
   for(const {target} of list){
     if(target.tagName!=="DIALOG")continue;
     const at=stack.indexOf(target);
     if(at>=0)stack.splice(at,1);
     if(target.open)stack.push(target);
   }
 }
 const windows=new MutationObserver(track);
 windows.observe(document,{subtree:true,attributes:true,attributeFilter:["open"]});
 function place(){
   track(windows.takeRecords());
   const top=stack.findLast(d=>d.open&&d.isConnected);
   if(saga.active&&top?.id!=="pad-ask")return {kind:"story"};
   if(protocolPlaying)return {kind:"scene"};
   const wish=top?.id!=="pad-ask"&&boards.map(wants=>wants()).find(Boolean);
   if(wish)return {kind:"board",field:wish==="field"};
   if(top?.id==="dispatch"&&dispatch.playing)return {kind:"mission",style:dispatch.playing};
   if(top)return {kind:"menu",root:top,name:top.id};
   if(coop.watching)return {kind:"battle"};
   if(mode==="playing")return {kind:"battle"};
   return {kind:"menu",root:ui.overlay,name:mode};
 }

 // ---------- Menus: move a visible cursor between buttons ----------
 const usable=el=>!el.disabled&&el.type!=="hidden"&&el.getClientRects().length>0&&!el.closest("[inert]")&&getComputedStyle(el).visibility!=="hidden";
 const choices=root=>[...root.querySelectorAll(targets)].filter(usable);
 const box=el=>el.getBoundingClientRect();
 function scroller(el){
   for(let n=el;n&&n!==document.body;n=n.parentElement)if(n.scrollHeight>n.clientHeight+4&&/auto|scroll/.test(getComputedStyle(n).overflowY))return n;
   return null;
 }
 function focus(el,quiet){
   if(!el)return;
   el.focus({preventScroll:true});el.scrollIntoView({block:"nearest",inline:"nearest"});
   remember(el);
   if(!quiet)sample("click",.06);
 }
 function remember(el){const r=box(el);spot={x:r.left+r.width/2,y:r.top+r.height/2,text:el.textContent,look:el.className}}
 function settle(p,entered){
   const now=document.activeElement;
   const fits=now&&now!==p.root&&p.root.contains(now)&&now.matches(targets)&&usable(now);
   const cell=entered&&cells[p.name]&&p.root.querySelector(cells[p.name]);
   if(cell){focus(cell,true);return cell}
   if(fits&&!(entered&&now.closest("header"))){if(entered)remember(now);return now}
   const list=choices(p.root);
   if(!list.length)return null;
   let next;
   if(!entered&&spot){
     // The screen redrew itself: return to the same button, or to whatever took its place.
     const near=el=>{const r=box(el);return Math.hypot(r.left+r.width/2-spot.x,r.top+r.height/2-spot.y)};
     const same=list.filter(el=>el.textContent===spot.text&&el.className===spot.look);
     next=(same.length?same:list).reduce((a,b)=>near(a)<=near(b)?a:b);
   }else if(p.name==="intro")next=ui.campaign;
   else if(p.name==="gate")next=ui.password;
   else if(p.name==="loot")next=list[0];
   next??=list.find(el=>el.matches(".primary,.choice"))||list.find(el=>!el.closest("header,nav"))||list[0];
   focus(next,true);
   return next;
 }
 function step(p,now,dx,dy){
   if(dx&&adjust(now,dx))return;
   const from=box(now),list=choices(p.root).filter(el=>el!==now);
   let best=null,least=Infinity;
   for(const el of list){
     const r=box(el);
     const ahead=dx?dx*(r.left+r.width/2-from.left-from.width/2):dy*(r.top+r.height/2-from.top-from.height/2);
     if(ahead<=4)continue;
     const gap=Math.max(0,dx>0?r.left-from.right:dx<0?from.left-r.right:dy>0?r.top-from.bottom:from.top-r.bottom);
     const aside=dx?Math.max(0,r.top-from.bottom+3,from.top-r.bottom+3):Math.max(0,r.left-from.right+3,from.left-r.right+3);
     const drift=dx?Math.abs(r.top+r.height/2-from.top-from.height/2):Math.abs(r.left+r.width/2-from.left-from.width/2);
     // Sideways presses stay on their own row.
     if(dx&&aside>Math.max(30,from.height))continue;
     const cost=gap+ahead*.2+aside*2.4+drift*.25;
     if(cost<least){least=cost;best=el}
   }
   const pane=scroller(best||now);
   if(dy&&pane){
     // Long text between two buttons scrolls past instead of being jumped over.
     const view=box(pane),r=best&&box(best),beyond=!best?1:dy>0?r.top-view.bottom:view.top-r.bottom;
     const room=dy>0?pane.scrollHeight-pane.clientHeight-pane.scrollTop:pane.scrollTop;
     if(room>2&&(!best||beyond>pane.clientHeight*.25)){pane.scrollBy({top:dy*pane.clientHeight*.4});return}
   }
   if(best)focus(best);
 }
 function changed(el,...kinds){for(const kind of kinds)el.dispatchEvent(new Event(kind,{bubbles:true}))}
 function adjust(el,dx){
   if(el.matches("select")){
     let n=el.selectedIndex+dx;
     while(el.options[n]?.disabled)n+=dx;
     if(el.options[n]){el.selectedIndex=n;changed(el,"input","change")}
     return true;
   }
   if(!el.matches("input[type=range],input[type=number]"))return false;
   const old=el.value;
   if(dx>0)el.stepUp();else el.stepDown();
   if(el.value!==old)changed(el,"input","change");
   return true;
 }
 function press(p,el){
   if(!el)return;
   if(el.matches("input[type=text],input[type=password],input:not([type])"))return write(el);
   if(el.matches("select,input[type=range],input[type=number]"))return;
   if(el.matches(buyable))el.dispatchEvent(new MouseEvent("dblclick",{bubbles:true,cancelable:true}));
   else el.click();
 }
 function back(p){
   if(p.name==="pause")return pauseGame();
   if(p.root.tagName!=="DIALOG")return;
   if(p.name==="dispatch")return tap("Escape");
   if(p.root.dispatchEvent(new Event("cancel",{cancelable:true}))&&p.root.open)p.root.close();
 }
 function tabsOf(root){
   if(root.tagName!=="DIALOG")return null;
   for(const nav of root.querySelectorAll("nav")){
     const list=[...nav.querySelectorAll("button[aria-pressed]")].filter(usable);
     if(list.length>1)return list;
   }
   return null;
 }
 function turnTab(root,d){
   const list=tabsOf(root);if(!list)return;
   const at=list.findIndex(b=>b.getAttribute("aria-pressed")==="true");
   const next=list[at<0?0:(at+d+list.length)%list.length];
   next.focus({preventScroll:true});remember(next);next.click();
 }

 // ---------- Small windows only a pad needs ----------
 function windowed(id){
   const d=document.createElement("dialog");d.id=id;d.className="pad-window";document.body.append(d);
   d.addEventListener("close",()=>d.remove());return d;
 }
 // Browser confirm boxes cannot be answered with a pad.
 function ask(text){
   if(!on)return window.confirm(text);
   return new Promise(done=>{
     const d=windowed("pad-ask"),p=document.createElement("p"),row=document.createElement("div");
     let yes=false;p.textContent=text;
     row.append(button("やめる","tool",()=>d.close()),button("はい","primary",()=>{yes=true;d.close()}));
     d.append(p,row);d.addEventListener("close",()=>done(yes));
     d.showModal();row.firstChild.focus();
   });
 }
 function write(input){
   const d=windowed("pad-keys"),out=document.createElement("output"),grid=document.createElement("div"),row=document.createElement("div");
   const secret=input.type==="password";
   const letters=secret?"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_.,!?@#$%&*+=/:;'\"()[]{}<>^~|\\` ":"ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
   const show=()=>{out.textContent=(secret?"●".repeat(input.value.length):input.value)||"　"};
   const set=v=>{if(input.maxLength>0&&v.length>input.maxLength)return;input.value=v;changed(input,"input");show()};
   grid.className="pad-grid";
   for(const c of letters)grid.append(button(c===" "?"空白":c,"tool",()=>set(input.value+c)));
   row.append(button("1文字消す","tool",()=>set(input.value.slice(0,-1))),button("完了","primary",()=>d.close()));
   d.append(out,grid,row);show();d.showModal();grid.firstChild.focus();
 }

 // ---------- Button guide, shown only while a pad is in use ----------
 const hint=document.createElement("div");
 hint.id="pad-hint";hint.setAttribute("aria-hidden","true");
 if("popover" in hint)hint.popover="manual";
 let shown="",above=null;
 function guide(parts,top){
   const text=on?parts.map(p=>p.join(" ")).join("|"):"";
   // A window opened later would cover the guide, so raise it again.
   if(text===shown&&top===above&&(!text||hint.isConnected))return;
   shown=text;above=top;
   if(!hint.isConnected)document.body.append(hint);
   hint.replaceChildren(...(text?parts:[]).map(([buttons,label])=>{
     const item=document.createElement("span");
     for(const name of buttons.split(" ")){const b=document.createElement("b");b.textContent=name;b.dataset.key=name;item.append(b)}
     item.append(label);return item;
   }));
   if(hint.showPopover){if(hint.matches(":popover-open"))hint.hidePopover();if(text)hint.showPopover()}
   else hint.hidden=!text;
 }
 function guideFor(p,now){
   const n=names(),ok=okName();
   if(p.kind==="story")return [[ok,"次へ"],[n.menu,"スキップ"]];
   if(p.kind==="battle")return performance.now()<tip?[["スティック","移動"],[ok,"回避"],[n.face[3],run?.op?"遠征手帳":"武器研究"],[n.menu,"一時停止"]]:[];
   if(p.kind!=="menu")return [];
   const list=[];
   if(now?.matches("select,input[type=range],input[type=number]"))list.push(["◀ ▶","変える"]);
   else if(now?.matches(buyable))list.push([ok,"研究する"]);
   else if(now)list.push([ok,now.matches("input[type=text],input[type=password],input:not([type])")?"文字を入れる":now.matches(".rt-node,#institute section button")?"選ぶ":"決定"]);
   if(p.name==="pause")list.push([backName(),"再開"]);
   else if(p.root.tagName==="DIALOG")list.push([backName(),"戻る"]);
   if(tabsOf(p.root))list.push([n.side[0]+" "+n.side[1],"切り替え"]);
   if(p.name==="journal")list.push([n.side[2]+" "+n.side[3],"ページ"]);
   if(p.name==="pause"&&run?.op)list.push([n.face[3],"遠征手帳"]);
   return list;
 }

 // ---------- Switching between pad, keys and touch ----------
 function use(value){
   if(on===value)return;
   on=value;document.body.classList.toggle("pad",on);
   if(!on){hold([]);lean=none;guide([],null);screen=""}
   document.body.style.setProperty("--pad-ok",'"'+okName()+'"');
   titleLine();dispatch.reword();
 }
 function titleLine(){
   let line=document.querySelector(".controls.pads");
   if(!line){
     line=document.createElement("p");line.className="controls pads";
     document.querySelector(".controls.keys").before(line);
   }
   line.replaceChildren();
   const n=names();
   for(const [name,label] of [["スティック","移動"],[okName(),"回避"],[n.menu,"一時停止"]]){
     const k=document.createElement("kbd");k.textContent=name;line.append(k," "+label+"　");
   }
   // Browsers do not count pad buttons as a gesture, and keep sound locked until one.
   if(navigator.userActivation&&!navigator.userActivation.hasBeenActive){
     const note=document.createElement("small");note.textContent="音が出ない時は、一度だけ画面かキーを押してください";line.append(note);
   }
 }
 for(const kind of ["keydown","pointerdown","pointermove"])window.addEventListener(kind,e=>{
   if(on&&e.isTrusted&&(kind!=="pointermove"||e.movementX||e.movementY))use(false);
 },true);

 // ---------- One look at the pad per frame ----------
 function loop(){
   const pads=[...(navigator.getGamepads?.()||[])].filter(p=>p?.connected);
   if(!pads.length){looping=false;return}
   requestAnimationFrame(loop);
   // The last pad that was touched is the one that plays.
   let pad=pads.find(p=>p.index===active),state=pad&&read(pad);
   if(!pad||!busy(state))for(const other of pads){
     if(other===pad)continue;
     const s=read(other);
     if(busy(s)||!pad){if(other.index!==active)was=[];pad=other;state=s;active=other.index;if(busy(s))break}
   }
   const next=identify(pad.id);
   if(next!==brand){brand=next;if(on){on=false;use(true)}}
   if(!document.hasFocus()){was=state.down;hold([]);lean=none;return}
   play(state);
 }
 function play(state){
   const now=performance.now(),{down}=state;
   fresh=new Set(down.flatMap((v,i)=>v&&!was[i]?[i]:[]));was=down;
   const woke=!on&&busy(state);
   if(woke)use(true);
   if(!on){lean=none;return}
   const p=place(),id=p.kind+(p.name||""),entered=id!==screen;
   if(entered){screen=id;since=now;armed=false;repeat=null;if(p.kind==="battle"&&!toured&&run){toured=true;tip=now+7000}}
   lean=p.kind==="battle"||p.kind==="mission"&&p.style==="walk"||p.field?{x:state.x,y:state.y}:none;
   if(p.kind==="mission")mission(p,state);
   else if(p.kind==="board")p.field?field():board(state,now);
   else{
     hold([]);
     if(p.kind==="battle")battle();
     else if(p.kind==="menu")return menu(p,state,now,entered,woke);
     else if(now-since>300){
       if(p.kind==="scene"){if(fresh.has(0)||fresh.has(1)||fresh.has(9))tap("Space")}
       else if(fresh.has(confirmIndex()))tap("Space");
       else if(fresh.has(9))tap("Escape");
     }
   }
   guide(guideFor(p),p.kind+(p.name||""));
 }
 function battle(){
   if(evades.some(i=>fresh.has(i)))tap("Space");
   if(fresh.has(9)){if(coop.watching)ui.leaveRoom.click();else tap("Escape")}
   else if(fresh.has(3)&&!ui.rp.hidden)ui.rp.click();
   else if(fresh.has(8)&&run?.op&&!coop.watching)tap("KeyJ");
 }
 function arrows(state,least=.5){
   const {x,y}=state;
   if(Math.max(Math.abs(x),Math.abs(y))<least)return "";
   return Math.abs(x)>Math.abs(y)?x>0?"ArrowRight":"ArrowLeft":y>0?"ArrowDown":"ArrowUp";
 }
 function mission(p,state){
   const codes=[];
   // Leave the button that started the assignment out of it.
   if(!state.down.some(Boolean))armed=true;
   if(armed&&(p.style==="desk"?state.down[confirmIndex()]:evades.some(i=>state.down[i])))codes.push("Space");
   if(p.style!=="walk"){
     // Keep the current direction until another one clearly wins.
     const now=[...held].find(c=>c.startsWith("Arrow")),next=arrows(state,now?.35:.55);
     if(next)codes.push(next);
   }
   hold(codes);
   if(armed&&p.style==="desk"&&fresh.has(backIndex())&&dispatch.erasable)tap("Backspace");
   if(fresh.has(9))tap("Escape");
 }
 // A screen that runs on keys alone gets arrows (repeating while held), Space, Escape, Q and E.
 function board(state,now){
   if(!state.down.some(Boolean))armed=true;
   const way=arrows(state,repeat?.way?.35:.55);
   if(way!==repeat?.way)repeat=way?{way,at:now+360}:null;
   hold([...(way?[way]:[]),...(armed&&state.down[confirmIndex()]?["Space"]:[])]);
   if(repeat&&now>=repeat.at){repeat.at=now+115;key(way,"keydown",window,true)}
   if(!armed)return;
   if(fresh.has(backIndex())||fresh.has(9))tap("Escape");
   if(fresh.has(4))tap("KeyQ");
   if(fresh.has(5))tap("KeyE");
   if(fresh.has(8))tap("KeyT");
 }
 // Somebody is walking there: the stick is read through "lean", the face buttons are three skills and the roll.
 function field(){
   hold([]);repeat=null;
   if([confirmIndex(),6,7].some(i=>fresh.has(i)))tap("Space");
   arts().forEach((i,n)=>{if(fresh.has(i))tap("Digit"+(n+1))});
   if(fresh.has(4))tap("Digit4");
   // The cross gives the band its orders, a press on the right stick calls it.
   [12,15,13,14].forEach((i,n)=>{if(fresh.has(i))tap("Key"+"ZXCV"[n])});if(fresh.has(11))tap("KeyR");
   if(fresh.has(5))tap("Digit5");
   if(fresh.has(9))tap("Escape");
   if(fresh.has(8))tap("KeyT");
 }
 const arts=()=>[2,3,backIndex()];
 function menu(p,state,now,entered,woke){
   let el=settle(p,entered);
   if(!state.down.some(Boolean)&&now-since>(p.name==="upgrade"?420:200))armed=true;
   const way=arrows(state);
   if(way!==repeat?.way)repeat=way?{way,at:0}:null;
   if(repeat&&el&&!woke&&(now-since>200)&&now>=repeat.at){
     repeat.at=now+(repeat.at?115:360);
     const [dx,dy]={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[way];
     step(p,el,dx,dy);
   }
   if(state.look){
     const pane=scroller(el||p.root)||[p.root,...p.root.querySelectorAll("*")].find(n=>scroller(n)===n);
     pane?.scrollBy(0,state.look*Math.min(40,now-scrollAt)*.9);
   }
   scrollAt=now;
   if(armed&&!woke){
     if(fresh.has(confirmIndex()))press(p,el);
     else if(fresh.has(backIndex()))back(p);
     else if(fresh.has(9)){if(p.name==="pause"||p.name==="dispatch")back(p)}
     else if(fresh.has(3)||fresh.has(8)){
       if(p.name==="pause"&&run?.op)openJournal();
       else if(p.name==="research"||p.name==="journal")p.root.close();
     }
     else if(fresh.has(4)||fresh.has(5))turnTab(p.root,fresh.has(5)?1:-1);
     else if((fresh.has(6)||fresh.has(7))&&p.name==="journal")tap(fresh.has(7)?"ArrowRight":"ArrowLeft",p.root);
   }
   const after=place();
   if(after.kind==="menu"&&after.root===p.root&&after.name===p.name){
     el=settle(p,false);guide(guideFor(p,el),id(p));
   }
 }
 const id=p=>p.kind+(p.name||"");
 function wake(){if(!looping){looping=true;was=[];requestAnimationFrame(loop)}}
 window.addEventListener("gamepadconnected",wake);
 window.addEventListener("gamepaddisconnected",e=>{
   if(e.gamepad.index!==active)return;
   active=null;
   if(!on)return;
   // A flat battery should not cost a life.
   const p=place();use(false);
   if(p.kind==="mission"||p.kind==="battle"&&!coop.watching)tap("Escape");
 });
 window.addEventListener("load",()=>{if([...(navigator.getGamepads?.()||[])].some(Boolean))wake()});

 // How to operate an assignment, in the pad's own words.
 const special={19:ok=>ok+"でつなぎ始め、スティックで伸ばす",22:ok=>ok+"で車両を持ち、スティックで動かす",20:ok=>ok+"を押している間、浮上",
   28:(ok,no)=>"スティックで選び、"+ok+"で決定、"+no+"で1つ消す",46:ok=>"スティックで点を選び、"+ok+"でつなぐ"};
 function controls(g,act){
   const ok=okName(),v=g.i*3+g.type;
   if(!g.fallback){
     if(special[v])return special[v](ok,backName());
     if(g.type===1)return "スティックで選び、"+ok+"で決定";
     if(g.type===0&&g.i===4)return "スティックで狙う。離すと自動で狙う";
   }
   return (g.type===0?"攻撃は自動　／　":"")+"スティックで移動、"+ok+"で"+act;
 }
 // Offered in the settings once a pad has been seen.
 function setting(){
   if(active==null)return [];
   const b=button("","tool switch",()=>{
     swap=!swap;writeFlag("ussr-pad-swap",swap);label();
     document.body.style.setProperty("--pad-ok",'"'+okName()+'"');titleLine();dispatch.reword();
   });
   const label=()=>{b.textContent="決定ボタン "+okName()};
   label();return [b];
 }
 return {get on(){return on},get lean(){return lean},get ok(){return okName()},get arts(){return arts().map(i=>names().face[i])},get souls(){return names().side.slice(0,2)},get band(){return ["↑","→","↓","←","R3"]},ask,controls,setting,
   // register(fn): while fn() is true, the pad types keys for that screen. See board(), and field() for fn() === "field".
   register(wants){boards.push(wants)}};
})();
