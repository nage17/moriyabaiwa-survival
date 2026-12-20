"use strict";
const vault=(()=>{
  const rooms=[
    ["弾薬工廠","火薬庫を奪取","本面の攻撃力＋15%","#ff9654"],
    ["医療棟","衛生班を救出","全回復・残機＋1／満タン時1,500 RP","#66efbb"],
    ["禁書庫","呪術兵を撃破","追加4,000 RP","#d4a0ff"],
    ["変電所","動力炉を制圧","本面の直撃被害−20%","#71dbff"]
  ];
  const exit={x:0,y:206},doors=[{x:-156,y:-167},{x:156,y:-167}],lock={x:0,y:-165};
  function record(o){
    const book=o.bag.tunnels??={};
    return book[o.i]??={truck:Math.random()<.5,deck:[0,1,2,3].map(i=>[Math.random(),i]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]),perk:[]}
  }
  function passage(r){return {x:r.deck[2]%2?302:-302,y:0}}
  function site(o){
    const k=o.bag.sites[o.i],r=record(o);
    if(k===2)crypt.load();
    o.sortiePower=r.perk.includes(0)?1.15:1;o.sortieGuard=r.perk.includes(3)?.8:1;
    if(k===3){o.site=null;return}
    const a=o.i*1.73+.32;
    o.site={k,x:Math.round(705*Math.cos(a)),y:Math.round(488*Math.sin(a)),clock:0,fire:.5,pads:[],truck:r.truck}
  }
  function reward(o){
    const s=o.site,b=o.bag,p=run.player,k=s.k,rp=750+o.rank*250;
    b.sites[o.i]=k+1;b.stock[k+1]++;
    researchData(p).points+=rp;p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.25);
    let msg=ores[k+1]+" ＋1　HP＋25%　＋"+rp+" RP";
    if(k===2){
      if(o.lives<2){o.lives++;msg+="　残機＋1"}else{researchData(p).points+=1500;msg+="　＋1500 RP"}
      msg=regalia.grant(o)+msg
    }
    site(o);sample("loot");return msg
  }
  function reset(p,x,y){
    for(const key of ["threats","waves","particles","effects","numbers","tools","bullets","spells","decals","embers","braziers"])if(Array.isArray(run[key]))run[key]=[];
    run.dive=null;run.enemies=[];run.gems=[];
    p.x=x;p.y=y;p.hurt=1;p.railPush=null;p.evadeLeft=0;p.evadeSafe=0;
    if(p.resonance)p.resonance.fx=[];
    for(const dog of patrol(p)){dog.x=x;dog.y=y}
  }
  function enter(o,p){
    o.depth={home:{x:p.x,y:p.y,enemies:run.enemies,gems:run.gems},kind:-1,time:0};
    o.zone=null;o.debris=[];reset(p,0,77);
    announce("地下鉄道跡　上の扉で進路選択 ／ 下の階段で帰還",3)
  }
  function leave(o,p){
    const h=o.depth.home;
    reset(p,h.x,h.y);run.enemies=h.enemies;run.gems=h.gems;
    o.depth=null;o.next=run.t+5;
    if(o.site)o.site.block=true;
    announce("地上へ帰還　次の星灯で保存",2)
  }
  function begin(o,p,id){
    const d=o.depth;
    Object.assign(d,{kind:id,time:0,fire:1.3,wave:0});
    reset(p,0,92);
    const boss=id===4,n=boss?1:5+o.rank+(o.site.k===2?6:1);
    d.breaker=boss?null:{x:Math.random()<.5?228:-228,y:-105};
    for(let i=0;i<n;i++){
      const a=i*6.283/n;
      spawnEnemy(boss?0:(id+i)%3,190,a);
      const e=run.enemies.at(-1);
      e.x=boss?0:245*Math.cos(a);e.y=boss?-78:118*Math.sin(a)-48;
      e.hp=e.maxHp=Math.ceil(e.maxHp*(boss?20+o.rank*3:i%3===0?2.4:1));
      if(boss)crypt.start(o,d,o.trial?.id??o.i%2)
      else if(i%3===0){e.unit=[0,2,1,1][id];e.fire=.8+i*.14}
    }
    if(!boss)announce(rooms[id][0]+"　"+rooms[id][1]+" ／ 敵を全滅させよ",2)
  }
  function clear(o,p,d){
    const id=d.kind,r=record(o);
    if(id===4){
      d.kind=5;run.threats=[];sample("loot");announce("封印解除　中央の宝物庫へ",2);return
    }
    r.perk.push(id);
    if(id===1){p.hp=p.maxHp;if(o.lives===2)researchData(p).points+=1500;else o.lives++}
    if(id===2)researchData(p).points+=4000;
    const secret=o.site.k===2;
    const msg=secret?"隠し区画制圧　＋3,000 RP":reward(o);
    if(secret){r.secret=true;researchData(p).points+=3000;site(o)}
    d.kind=-1;d.time=0;run.threats=[];run.magnetUntil=run.t+2;
    announce(rooms[id][2]+"　"+msg,3)
  }
  function tick(o,p,dt){
    if(p.hp<=0)return;
    const d=o.depth,r=record(o),s=o.site;
    if(!d){
      if(!s)return;
      const dist=distance(p,s);
      if(s.k){
        if(dist>78)s.block=false;
        if(dist<42&&!s.block)enter(o,p);
        return
      }
      if(dist>450)return;
      s.clock+=dt;
      if(s.truck){
        const a=s.clock*1.17;
        s.car={x:s.x+Math.cos(a)*157,y:s.y+Math.sin(a)*100};
        if(distance(p,s.car)<44){
          const msg=reward(o);o.site.block=dist<78;announce("輸送車から鍵を奪取！　青い地下入口へ　"+msg,3);return
        }
      }else{
        for(let i=0;i<3;i++){
          if(s.pads[i])continue;
          const a=i*2.094-1.57;
          if(distance(p,{x:s.x+122*Math.cos(a),y:s.y+122*Math.sin(a)})<34){s.pads[i]=true;sample("gem")}
        }
        if(s.pads.filter(Boolean).length===3){announce("暗号解読　地下入口へ　"+reward(o),3);return}
      }
      if((s.fire-=dt)<=0){
        s.fire=s.truck?1.25:.9;
        const q=s.car||s;
        for(let j=0;j<8;j++)addShot(q.x,q.y,j*.7854+s.clock*.4,115,6+o.rank,"orb",5)
      }
      return
    }
    const wide=d.kind===4,X=wide?930:310,Y=wide?630:210; p.x=clamp(p.x,-X,X);p.y=clamp(p.y,-Y,Y);
    d.time+=dt;
    if(!o.trial&&distance(p,wide?{x:0,y:618}:exit)<32&&d.time>.6&&(d.kind===-1||d.kind===5||p.evadeSafe>0)){leave(o,p);return}
    if(d.kind===-1){
      if(d.time<.65)return;
      if(s.k===2&&distance(p,lock)<36)begin(o,p,4);
      else if(s.k===2&&!r.secret&&p.evadeSafe>0&&distance(p,passage(r))<45)begin(o,p,r.deck[2]);
      if(s.k===1)doors.forEach((door,i)=>{if(distance(p,door)<36)begin(o,p,r.deck[i])});
      return
    }
    if(d.kind===5){
      if(Math.hypot(p.x,p.y)<43){
        const msg=reward(o);leave(o,p);announce(msg,3.5)
      }
      return
    }
    for(const e of run.enemies){e.x=clamp(e.x,-X+3,X-3);e.y=clamp(e.y,-Y+19,Y-20)}
    if(d.kind===4){if(crypt.tick(o,d,p,dt)){if(o.trial)cryptResult(true);else clear(o,p,d)}return}
    if(!run.enemies.length){clear(o,p,d);return}
    if(d.breaker&&distance(p,d.breaker)<35){
      d.breaker=null;run.threats=[];d.fire+=3;sample("shock");
      for(const e of run.enemies){e.slow=3;e.ward=0;hitEnemy(e,e.maxHp*.32,"","地下変圧器")}
      announce("逆流放電　敵を減速・弾幕停止",1.8);return
    }
    if((d.fire-=dt)>0)return;
    d.wave++;
    {
      d.fire=1.6;
      const side=d.wave%2?1:-1;
      if(d.kind===1){p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.025);return}
      for(let i=-4;i<=4;i++){
        if(Math.abs(i-d.wave%5+2)<=1)continue;
        if(d.kind===0)addShot(i*70,-210,Math.PI/2,150,9+o.rank,"orb",6);
        else if(d.kind===3)addShot(side*310,i*45,side>0?Math.PI:0,165,9+o.rank,"orb",6);
        else addShot(side*275,-165,Math.atan2(p.y+165,p.x-side*275)+i*.17,125,8+o.rank,"orb",5)
      }
    }
  }

  const ink="#100f20",iron="#36374a",rim="#848698",gold="#efa64e",cream="#fff5be",red="#b42035",cyan="#66f5ff";
  function sprite(id){
    return marchArt.stamp("vault"+id,64,64,({rect:R,line:L,disk:D,edge:E,star:S,glow:G})=>{
      D(32,53,28,"#09091899",6);
      const lamp=(x,y,c)=>{G(x,y,12,c+"88");R(x-2,y-2,5,5,c);R(x-1,y-1,2,3,cream)};
      if(id==="car"){
        for(let x of [11,29,47]){D(x,47,8,ink);D(x,47,5,rim);D(x,47,3,iron);D(x,47,1,gold)}
        E(2,21,39,23,"#495a44","#90a670",ink);
        for(let x=5;x<40;x+=8){R(x,22,2,20,"#24382f");R(x+2,23,1,17,"#85906a")}
        S(21,32,9,gold,red);E(41,24,15,20,red,gold,ink);E(43,26,12,10,"#4889a2",rim,ink);L(45,33,50,27,cream);E(53,35,10,11,iron,rim,ink);lamp(59,39,gold);
      }else if(id==="tower"){
        for(let s of [-1,1]){L(32,8,32+s*17,51,ink,5);L(32,8,32+s*17,51,rim,2);for(let j=0;j<4;j++)L(32+s*(4+j*3),18+j*8,32-s*(6+j*3),26+j*8,iron,2)}
        E(9,43,46,13,red,gold,ink);S(32,49,7,cream,gold);D(31,19,14,iron,7);L(16,11,43,22,rim,4);L(30,17,37,6,cream,2);lamp(37,6,red)
      }else if(id==="warden"){
        for(let s of [-1,1]){
          const x=27+22*s;
          E(x,17,11,37,iron,rim,ink);
          for(let j=0;j<7;j++)E(x-1,18+j*5,13,5,iron,rim,ink);
          E(26+s*13,30,11,26,"#594043",gold,ink);E(26+s*13,49,11,9,ink,rim,iron);
          lamp(31+s*13,54,"#ff5025")
        }
        E(14,10,36,34,red,gold,ink);D(32,26,17,ink);D(32,25,15,rim);D(32,25,13,iron);
        for(let i=0;i<12;i++)D(32+11*Math.cos(i*.524),25+11*Math.sin(i*.524),2,gold);
        S(32,24,10,cream,red);E(21,34,23,8,ink,gold,iron);lamp(32,37,"#ff3425");R(24,37,17,1,cream)
      }else{
        const c=id==="exit"?gold:rooms[id]?.[3]||cyan;
        E(4,43,56,14,iron,rim,ink);
        for(let y=49;y<=60;y+=3)E(12-(y-49)/3,y,40+2*(y-49)/3,4,iron,rim,ink);
        D(32,28,25,ink);D(32,28,23,rim);D(32,28,21,iron);D(32,28,17,ink);R(16,26,33,21,ink);
        for(let x of [6,48]){E(x,24,10,29,iron,gold,ink);for(let y=28;y<=47;y+=6)R(x+3,y,4,3,rim);lamp(x+5,29,c)}
        for(let y=0;y<6;y++)R(18,45-y*3,29,1,c+["aa","88","66","44","33","22"][y]);
        S(32,12,10,gold,red);G(32,39,21,c+"55");for(let j=0;j<3;j++){L(26,29+j*4,32,25+j*4,c,2);L(32,25+j*4,38,29+j*4,c,2)}
      }
    })
  }
  function put(id,q,w=100){ctx.drawImage(sprite(id),Math.round(q.x-w/2),Math.round(q.y-w*.68),w,w)}
  function label(q,str,dy=-73,col=cream){
    ctx.font="bold 14px sans-serif";ctx.textAlign="center";
    const w=Math.ceil(ctx.measureText(str).width)+18,x=Math.round(q.x-w/2),y=Math.round(q.y+dy);
    ctx.fillStyle=ink;ctx.fillRect(x,y-17,w,24);ctx.fillStyle=col;ctx.fillRect(x,y+5,w,2);ctx.fillText(str,q.x,y)
  }
  function floor(d){
    const id=d.kind,c=rooms[id]?.[3]||(id===4?"#ff573c":cyan);
    ctx.fillStyle="#0a0914";ctx.fillRect(-4000,-4000,8000,8000);
    const tile=marchArt.stamp("bunker"+id,360,270,({rect:R,line:L,disk:D,edge:E,glow:G,star:S})=>{
      R(0,0,360,270,ink);
      for(let y=8;y<260;y+=12)for(let x=2;x<348;x+=18){
        const n=(x*13+y*17)%31;
        R(x,y,17,11,n<10?"#252439":n<20?"#292a40":"#2c2c42");R(x,y,17,1,"#424156");
        R(x+2,y+2,1,1,rim);R(x+15,y+8,1,1,ink);L(x+4,y+7,x+6+n%6,y+5,"#1f2034")
      }
      for(let r of [66,62,50]){D(180,135,r,"#514253");D(180,135,r-1,"#2d293e")}
      S(180,135,48,"#703246","#492639");
      for(let x of [0,340])for(let y=0;y<260;y+=26){E(x,y,20,28,iron,rim,ink);E(x+4,y,9,28,"#783c32",gold,ink);R(x+5,y,3,28,"#ba6445");E(x+2,y+12,14,5,iron,rim,ink)}
      for(let x=16;x<340;x+=36)for(let y of [0,245]){
        E(x,y,36,25,iron,rim,ink);E(x+3,y+4,30,17,ink,"#606177",ink);
        for(let j=6;j<31;j+=4)R(x+j,y+6,2,12,"#38394c");
        R(x+9,y+19,18,2,c);G(x+18,y+19,32,c+"49")
      }
      for(let x of [26,308])for(let y of [27,206]){
        E(x,y,26,35,iron,rim,ink);
        if(id===1||id===3){E(x+5,y+3,16,27,"#124657",c,ink);R(x+8,y+6,3,19,c);D(x+15,y+12,3,c)}
        else if(id===2){for(let j=0;j<3;j++)for(let i=0;i<6;i++)E(x+2+i*4,y+2+j*10,4,10,i%2?red:"#82502e",gold,ink)}
        else{E(x+2,y+2,22,29,"#722232",gold,ink);S(x+13,y+15,10,gold,cream)}
        G(x+12,y+19,36,c+"33")
      }
    });
    ctx.save();ctx.imageSmoothingEnabled=false;if(id===4){for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=i===-1?20:0,h=j===-1?30:0,w=320+l+(i===1?20:0),b=210+h+(j===1?30:0);ctx.drawImage(tile,20-l,30-h,w,b,i*640-320-2*l,j*420-210-2*h,w*2,b*2)}}else ctx.drawImage(tile,-360,-270,720,540);ctx.restore()
  }
  function marks(o,p){
    const d=o.depth,s=o.site;
    if(!d){
      if(s.k){put("gate",s);label(s,"地下鉄道跡　▼ 進入");return}
      if(s.truck){
        ctx.strokeStyle="#ffe09566";ctx.setLineDash([6,7]);ctx.beginPath();ctx.ellipse(s.x,s.y,157,100,0,0,7);ctx.stroke();ctx.setLineDash([]);
        put("car",s.car||s,88);label(s,"輸送車に接触して鍵を奪え",-135)
      }else{
        put("tower",s);label(s,"弾幕を抜けて暗号盤を踏む　"+s.pads.filter(Boolean).length+"/3",-161);
        for(let i=0;i<3;i++){const a=i*2.094-1.57,x=s.x+122*Math.cos(a),y=s.y+122*Math.sin(a);
          pixelRing(x,y,32,s.pads[i]?"#7eff99":cyan,3);label({x,y},s.pads[i]?"済":String(i+1),5)}
      }
      return
    }
    if(d.breaker){put("tower",d.breaker,60);label(d.breaker,"触れて放電",-48,cyan)}
    if(d.kind===4)crypt.paint(d);
    if(!o.trial){const stairs=d.kind===4?{x:0,y:618}:exit;put("exit",stairs,70);label(stairs,d.kind>=0&&d.kind<5?"回避で地上へ":"地上へ戻る",28,gold)}
    if(d.kind===-1){
      if(s.k===1)doors.forEach((q,i)=>{const id=record(o).deck[i],r=rooms[id];put(id,q);label(q,r[0],-65,r[3]);label(q,r[2],43,r[3])});
      else{
        const r=record(o),q=passage(r);
        if(!r.secret){
          ctx.save();ctx.translate(q.x,0);ctx.scale(Math.sign(q.x),1);
          for(let j=0;j<25;j++){
            const x=19+Math.round(6*Math.sin(j*.7))-Math.abs(j-11);
            ctx.fillStyle=ink;ctx.fillRect(x-6,j*4-48,14,5);
            ctx.fillStyle=j%5?"#ffab50":cream;ctx.fillRect(x,j*4-48,4,4);
            if(j===10||j===16)for(let k=0;k<12;k++)ctx.fillRect(x-3*k,j*4-48+k*2,4,3)
          }
          ctx.restore();
          if(distance(p,q)<180)label({x:q.x*.63,y:0},"回避で突破　"+rooms[r.deck[2]][0],-30,gold)
        }
        put("gate",lock);label(lock,"封印の間　地下三連戦",39);label(lock,"討伐報酬　"+marchName(regalia.siteIds[o.i]),63)}
    }else if(d.kind===5){marchArt.drawBeacon(ctx,false,true,run.t);label({x:0,y:0},"大宝物庫　報酬を回収",-102)}
  }
  function goal(o){
    const d=o.depth;
    return d.kind===-1?"地下・進路選択":d.kind===5?"宝物庫":d.kind===4?["海洋獣","巨人","魔術師","破壊神"][d.boss.idCrypt]+" "+Math.ceil(d.boss.hp/d.boss.maxHp*100)+"%":rooms[d.kind][0]+" 残"+run.enemies.length
  }
  function practice(o,p){crypt.load();enter(o,p);begin(o,p,4)}
  return {record,site,tick,marks,floor,goal,practice,warden:crypt.body}
})();
