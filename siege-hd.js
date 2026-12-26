"use strict";
// 工区対抗戦「最大」画質の素材。選んだ人だけがダウンロードし、端末に残る。描き方は siege-art.js の quality()。
const siegeHD=(()=>{
  // [file, bytes at least: a copy may carry a note of its origin at its end]. tools: siege-art-source/pack_hd.py. A new set of files gets a new number here and in the names below.
  const list=[["siege-ultra.js",69806],["siege-ultra-a0.webp",3878924],["siege-ultra-a1.webp",2808632],["siege-ultra-b0.webp",3721726],["siege-ultra-c0.webp",1003968],["siege-ultra-c1.webp",953000],["siege-ultra-d0.webp",975650],["siege-ultra-e0.webp",1370964]],store="soviet-siege-hd-1",stamp="?v=1",home=location.protocol==="file:",total=list.reduce((n,l)=>n+l[1],0);
  // none: not here. loading. ready: on this device. open: in use. error: the last attempt broke off; what has arrived is kept.
  let state="none",got=0,left=total,stop=null,pack=null,opening=null,kept=true;const mem=new Map(),hear=new Set(),tell=()=>{for(const fn of [...hear])fn()};
  // expedition.js has a list named caches, so the store of the browser is asked for by its full name.
  const disk=globalThis.caches,box=async()=>{try{return await disk.open(store)}catch{return null}};
  const have=async name=>mem.get(name)||await(await(await box())?.match(name+stamp))?.blob()||null;
  const known=(async()=>{if(home){state="ready";return}left=0;for(const [name,size] of list)if(!await have(name))left+=size;if(!left)state="ready"})().catch(()=>{}).then(tell);
  async function one(name,size,signal){
    const old=await have(name);if(old?.size>=size){got+=size;tell();return}
    const from=got,r=await fetch(name+stamp,{signal});if(!r.ok)throw Error(name+" "+r.status);
    let blob;if(r.body?.getReader){const parts=[],pipe=r.body.getReader();for(let at=0;;){const {done,value}=await pipe.read();if(done)break;parts.push(value);got+=value.length;if(got-at>1e5){at=got;tell()}}blob=new Blob(parts)}else blob=await r.blob();
    if(blob.size<size)throw Error(name+" は途中で切れました");got=from+size;
    const c=await box();try{if(!c)throw 0;await c.put(name+stamp,new Response(blob))}catch{kept=false;mem.set(name,blob)}left-=size;tell();
  }
  // Goes on where the last attempt ended. Resolves to true when everything is here.
  async function fetchAll(){
    await known;if(state==="ready"||state==="open")return true;if(state==="loading")return false;
    const mine=stop=new AbortController;state="loading";got=0;tell();
    try{navigator.storage?.persist?.().catch(()=>{});for(const [name,size] of list)await one(name,size,mine.signal);state="ready";return true}
    catch{if(stop===mine)state=mine.signal.aborted?"none":"error";return false}
    finally{if(stop===mine)stop=null;tell()}
  }
  const cancel=()=>{if(state==="loading"){stop?.abort()}};
  async function drop(){cancel();pack=opening=null;mem.clear();try{await disk.delete(store)}catch{}state=home?"ready":"none";got=0;left=total;tell()}
  // The pictures become canvases, each with a copy of half the size for views from further away.
  async function page(name,copies=[1,2]){
    const blob=home?null:await have(name);if(!home&&!blob)throw Error(name);const url=blob?URL.createObjectURL(blob):name+stamp,img=new Image();
    try{await new Promise((ok,no)=>{img.onload=ok;img.onerror=()=>no(Error(name));img.src=url})}finally{if(blob)URL.revokeObjectURL(url)}
    return copies.map(k=>{const c=document.createElement("canvas");c.width=img.naturalWidth/k;c.height=img.naturalHeight/k;const g=c.getContext("2d");if(!g)throw Error("memory");g.imageSmoothingQuality="high";g.drawImage(img,0,0,c.width,c.height);return c});
  }
  const sheets=async part=>{const pages=[];for(const [name] of part.files)pages.push(await page(name));
    // The shapes of the same pictures, at half the size, for siege-lux.js: a0 goes with c0, b0 with d0.
    const shapes=[];for(const [name] of part.files)shapes.push((await page(name.replace(/-([ab])(?=\d)/,(t,c)=>c==="a"?"-c":"-d"),[1]))[0]);return {map:part.map,pages,shapes}};
  async function script(){
    if(typeof siegeUltra!=="undefined")return;const name=list[0][0],blob=home?null:await have(name),url=blob?URL.createObjectURL(new Blob([blob],{type:"text/javascript"})):name+stamp;
    await new Promise((ok,no)=>{const s=document.createElement("script");s.onload=ok;s.onerror=()=>no(Error(name));s.src=url;document.head.append(s)});if(blob)URL.revokeObjectURL(url);
  }
  // The pack for siegeArt.quality(), or null when it cannot be used.
  function open(){
    return opening||=(async()=>{
      await known;if(state!=="ready"&&state!=="open")return null;
      await script();const base=await sheets(siegeUltra.base);base.land=(await page("siege-ultra-e0.webp",[1]))[0];let asked=false;
      const own={base,ranks:null,more(){if(asked)return;asked=true;sheets(siegeUltra.ranks).then(r=>{own.ranks=r;siegeArt.fresh()}).catch(()=>{setTimeout(()=>{asked=false},5000)})}};
      state="open";tell();return pack=own;
    })().catch(()=>{opening=null;if(home){state="error"}else{state="none";tell()}tell();return null});
  }
  // Out of use: the big canvases go, the files stay.
  function close(){if(!pack)return;for(const part of [pack.base,pack.ranks])for(const p of [...part?.pages||[],part?.shapes||[],part?.land?[part.land]:[]])for(const c of p)c.width=c.height=0;pack=opening=null;state="ready";tell()}
  const size=n=>(n/1048576).toFixed(1)+"MB";
  return {list,total,known,fetchAll,cancel,drop,open,close,size,hear,tell,get state(){return state},get got(){return got},get left(){return left},get pack(){return pack},get kept(){return kept},get home(){return home}};
})();
