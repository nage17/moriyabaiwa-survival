"use strict";
// 敵の絵と曲を、入場の後ろで小さな束（pack-*.bin）から読む。画質と音質は元のまま（絵は可逆圧縮）。
// 束の鍵 seed は、パスワードの鍵で開く eight-art.js の中身で包んである。記憶した端末は seed も覚え、次からは束だけを読む。
// 束が開けない時と、ファイルとして直接開いた時は、従来の enemy-art.js を丸ごと読む。
const artPack=(()=>{
  const wraps={eight:"pM2U0UbopcxBe7nEawOzQcj4pwY/NUBeZtxeGWJpnDaNrSBoDzKeIvoyc30xL1klo2MaJgSXRDd8PNOk",art:"bDpA0VO6I69a/jYWCGQO2oY73o1O1Vkkxcf2xTEDRyDuvZ39mVzJ/1sVA+F9t7mKqi3OyxuiiCSWJF3q"};
  const version="?v=1",size=11814779;
  let bytes=0,download,session=0,waiting=false,failed=null,wanted=null,again=null;

  async function get(name,track){
    const reply=await fetch(name+version);
    if(!reply.ok)throw new Error("load");
    if(!track||!reply.body)return new Uint8Array(await reply.arrayBuffer());
    const parts=[],reader=reply.body.getReader();bytes=0;
    for(;;){const {done,value}=await reader.read();if(done)break;parts.push(value);bytes+=value.length;show()}
    const all=new Uint8Array(bytes);let at=0;for(const p of parts){all.set(p,at);at+=p.length}
    return all;
  }
  // The pictures start on their way while the password is typed.
  const pictures=()=>download??=get("pack-art.bin",true).catch(error=>{download=null;throw error});
  const open=(key,box)=>crypto.subtle.decrypt({name:"AES-GCM",iv:box.subarray(0,12)},key,box.subarray(12));
  const lock=raw=>crypto.subtle.importKey("raw",raw,"AES-GCM",false,["decrypt"]);
  async function unwrap(phrase,wrap){
    const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(phrase));
    return lock(await open(await lock(digest),fromBase64(wrap)));
  }
  // The hidden wardens' file opens with the password key, so its contents can vouch for the visitor.
  let vouch;
  const eightFile=()=>vouch??=(typeof encryptedEightArt==="undefined"?loadLocal("eight-art.js?v=3"):Promise.resolve()).catch(error=>{vouch=null;throw error});
  async function seedFrom(key){
    await eightFile();
    const digest=await crypto.subtle.digest("SHA-256",await open(key,fromBase64(encryptedEightArt)));
    return unwrap("eight"+Array.from(new Uint8Array(digest)).join(),wraps.eight);
  }
  async function readPack(seed){
    const raw=await open(seed,await pictures()),length=new DataView(raw).getUint32(0,true);
    const head=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,length))),start=4+length;
    const art={},url=({at,len,type})=>URL.createObjectURL(new Blob([new Uint8Array(raw,start+at,len)],{type}));
    await Promise.all(Object.entries(head.items).filter(([id])=>id!=="trident"&&!id.startsWith("face:")).map(async([id,item])=>{
      const image=new Image(),src=url(item);
      try{image.src=src;await image.decode();art[id]={image,crop:item.crop}}finally{URL.revokeObjectURL(src)}
    }));
    const faces=[];for(let i=0;head.items["face:"+i];i++)faces.push(url(head.items["face:"+i]));
    return {art,faces,trident:url(head.items.trident),coop:new Uint8Array(head.coop),secrets:[new TextEncoder().encode(head.secret)]};
  }

  // key: the password's key. saved: the seed kept with it, if there is one. keep(seed) stores a newly found seed.
  // Rejects with "load" when files are missing and with anything else when the key does not fit.
  async function fetchAll(key,saved,keep){
    if(location.protocol!=="file:")try{
      if(saved)try{return {...await readPack(saved),seed:saved}}catch(error){if(error.name!=="OperationError")throw error}
      const [seed]=await Promise.all([seedFrom(key),pictures()]),found=await readPack(seed);
      keep?.(seed);return {...found,seed};
    }catch(error){
      if(error?.message==="load"||error instanceof TypeError)throw error;
      console.warn("art pack",error);
    }finally{download=null}
    try{await Promise.all([typeof encryptedEnemyArt==="undefined"&&loadLocal("enemy-art.js?v=25"),eightFile()])}catch{throw new Error("load")}
    return null;
  }
  async function enter(key,saved,keep,refused){
    const own=++session;waiting=true;failed=null;again=()=>enter(key,saved,keep,refused);show();
    try{
      const wardens=typeof cryptArt==="undefined"?loadLocal("crypt-art.js?v=1").catch(()=>{}):null;
      const found=await fetchAll(key,saved,keep);
      if(own!==session)return;
      if(found)receiveArt(found);else await readEnemyArt(key,fromBase64(encryptedEnemyArt));
      await wardens;
      if(own!==session)return;
      waiting=false;show();
      const go=wanted;wanted=null;
      if(go&&mode==="intro"&&!document.querySelector("dialog[open]"))go();
      later(key,found,own);
    }catch(error){
      if(own!==session)return;
      if(error?.message==="load"||error instanceof TypeError){failed=true;show();return}
      waiting=false;wanted=null;show();refused?.();
    }
  }
  function leave(){session++;waiting=false;failed=null;wanted=null;show()}

  // Music follows one file at a time, so that it never competes with the pictures.
  async function later(key,found,own){
    const rest=[()=>prepareMusic(key)];
    if(found){
      for(const [name,type] of [["finale","audio/mpeg"],["crypt","audio/ogg"],["polar","audio/mpeg"],["mince","audio/mpeg"]])
        rest.push(async()=>{const track=await open(found.seed,await get("pack-"+name+".bin"));if(own===session)receiveTrack(name,URL.createObjectURL(new Blob([track],{type})))});
      rest.push(()=>prepareAngelTrack(found.secrets));
    }
    rest.push(()=>shibaPack.load());
    for(const step of rest){if(own!==session)return;try{await step()}catch{}}
  }

  // Until the pictures are in, a door that leads to a fight remembers the press and opens by itself.
  const doors="#campaign,#siege-open,#start,#five,#seven,#fifteen,#endless,#online,#debug-mode,#continue-run button,#protocols button";
  let sign;
  function show(){
    if(!sign&&!wanted)return;
    if(!sign){sign=document.createElement("p");sign.id="art-wait";sign.setAttribute("role","status");document.getElementById("siege-open").after(sign)}
    sign.hidden=!wanted||!waiting;
    const text=failed?"絵を読み込めませんでした。通信を確認して、もう一度押してください。":"絵を読み込んでいます… "+Math.min(99,Math.floor(bytes/size*100))+"%　終わると始まります";
    if(sign.textContent!==text)sign.textContent=text;
  }
  function hold(go){
    if(!waiting)return false;
    wanted=go;if(failed)again();show();return true;
  }
  addEventListener("click",e=>{
    const door=waiting&&e.target.closest?.(doors);
    if(!door||door.disabled)return;
    e.preventDefault();e.stopImmediatePropagation();
    const id=door.id;hold(()=>(door.isConnected?door:id&&document.getElementById(id))?.click());
  },true);

  if(location.protocol!=="file:")pictures().catch(()=>{});
  return {enter,leave,hold,eightFile,get waiting(){return waiting}};
})();
