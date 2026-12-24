"use strict";
const vault=(()=>{
  // 名称、設備、床材、灯色、設備操作、危険区域、守護者
  const zones=[
    ["赤旗地下司令部","通信機","452637","ffb856","touch","砲撃",0],
    ["廃棄された地下鉄","転轍機","293746","ffd056","order","暴走列車",0],
    ["三面石像の納骨堂","石面","453e35","ffd78b","dash","石柱落下",1],
    ["永久凍土の封印研究所","解凍炉","183951","83eeff","hold","氷結帯",0],
    ["極秘兵器庫","弾薬箱","394036","ff9d49","dash","十字砲火",1],
    ["地底溶鉱炉","圧力弁","462a29","ff682c","order","溶岩噴出",1],
    ["深海隔離ドック","排水機","133c49","46e6ed","hold","高圧水流",0],
    ["装甲列車の地下整備廠","制動機","343440","ff7744","touch","装甲列車",1],
    ["地底に広がる巨大生物の巣","卵嚢","293c29","aafa69","dash","毒胞子",0],
    ["地下暗号通信局","復号盤","183739","4bf3aa","order","走査光",1],
    ["赤星皇帝の地下宝殿","王印","442136","ffd673","hold","星の裁き",1],
    ["三竜の地下孵化場","竜卵","342347","ef92ff","dash","竜炎",0],
    ["無名戦士の地下霊廟","慰霊灯","263445","94bdff","touch","亡霊の行進",0],
    ["冬宮地下の氷晶回廊","氷晶","233558","9eeaff","order","氷槍",1],
    ["禁断の実験区画","培養槽","362048","ed79ff","dash","変異毒",0],
    ["破壊神の封印施設","封印石","401927","ff4858","hold","黒陽の刻印",1]
  ];
  const area=o=>o.site?.target??o.i;
  const complete=b=>b.sites.filter(v=>v===3).length;
  function report(o){
    const b=o.bag,n=complete(b);
    return "黒陽計画　宝物庫 "+n+"/16　生首 "+Math.min(n,8)+"/8　"+(b.blackSun?"封印完了":n>=8&&!b.eightWon?"布施神の祭壇へ":n===16?"封印の奥へ":b.eightWon?"残りの宝物庫を探せ":"各宝物庫に一つ")
  }
  function story(b){
    const n=complete(b);
    return b.blackSun?"通信記録 00　黒い太陽が消えた。十六の地下駅に、朝の始発を告げるベルが鳴った。":
      n===16&&b.eightWon?"最終電文　錠が外れた。魔術師は笑っている。「最後の生贄は、私だ」":
      b.eightWon?"解読済み電文　布施神は門番だった。十六の宝物庫は、黒い太陽を閉じ込める錠だ。":
      n>=8?"通信傍受　八つの声がそろった。青い入口で『ぬのほどこしん』を呼べ。":
      n>=4?"回収日誌　袋の中から同じ声がする。「八つに分けたのは、誰を守るためだ？」":
      "極秘指令　地下に散った八つの首を回収せよ。どの宝物庫から始めてもよい。"
  }
  const title=o=>zones[area(o)][0];
  function setupRoom(o,d){
    const i=area(o),[,device,,,mode]=zones[i],a=i*.83+d.kind*.48;
    d.nodes=Array.from({length:3},(_,j)=>({x:Math.round(217*Math.cos(a+j*2.094)),y:Math.round(145*Math.sin(a+j*2.094)),charge:0}));
    d.done=0;d.danger=[];d.clock=.86;
    d.task=device+"を"+({dash:"回避で破壊",order:"番号順に起動",hold:"踏んで充電",touch:"回収"})[mode]
  }
  function hazards(o,d,p,dt){
    const i=area(o),[,,,,mode,hazard]=zones[i];
    for(const [j,n] of d.nodes.entries()){
      if(n.done||mode==="order"&&j!==d.done)continue;
      if(distance(n,p)>39||mode==="dash"&&!(p.evadeSafe>0))continue;
      if(mode==="hold"&&(n.charge+=dt)<.7)continue;
      n.done=true;d.done++;sample("shock");
      for(const e of run.enemies.slice()){
        e.slow=2; e.ward=0;hitEnemy(e,e.maxHp*.18,"","地下設備")
      }
      if(d.done===3){d.danger=[];run.threats=[];announce("制御完了　"+hazard+"停止",1.5)}
    }
    if(d.done===3)return;
    if((d.clock-=dt)<=0){
      const a=d.wave++%3;
      d.clock=3.1;
      const zone=(x,y,w,h,delay=0)=>d.danger.push({x,y,w,h,t:-1.2-delay});
      switch(i){
        case 1:case 7:zone(0,(a-1)*128,650,74);break;
        case 3:case 6:case 12:zone(0,p.y,640,68);if(i===12)zone(0,p.y-104,640,52,.45);break;
        case 4:case 10:case 15:zone(p.x,0,54,430);zone(0,p.y,640,54,i===4?0:.55);break;
        case 9:case 13:for(let j=-2;j<=2;j++)if(j!==a-1)zone(j*130,0,66,430,j*.14+.28);break;
        default:for(let j=0;j<[1,2,3,2,2,4,2,2,3,2,2,5,2,2,4][i];j++)
          zone(clamp(p.x+Math.sin(j*2+a)*j*54,-280,280),clamp(p.y+Math.cos(j*2+a)*j*44,-170,170),i===8?116:84,i===8?116:84,j*.18)
      }
    }
    for(const v of d.danger){
      v.t+=dt;
      if(v.t>=0&&Math.abs(p.x-v.x)<v.w/2&&Math.abs(p.y-v.y)<v.h/2&&hurt(9+o.rank*2,undefined,p,true)&&i===3)p.frost=.6
    }
    d.danger=d.danger.filter(v=>v.t<(i===8||i===14?1.2:.42))
  }
  function showRoom(o,d){
    const [,,,color,mode,hazard]=zones[area(o)],c="#"+color;
    for(const {x,y,w,h,t} of d.danger){
      ctx.fillStyle=t<0?"#ff532332":"#ff4829aa";ctx.fillRect(x-w/2,y-h/2,w,h);
      ctx.fillStyle=t<0?"#ff9860":"#fff7ae";
      for(const s of [-1,1]){
        ctx.fillRect(x-w/2,y+s*h/2-1,w,2);ctx.fillRect(x+s*w/2-1,y-h/2,2,h)
      }
      if(t<0)label({x,y},hazard,4,"#ffbf78");
      else if(area(o)===1||area(o)===7){
        for(let j=-4;j<=4;j++){const X=x+j*102+Math.round(260*t)%102;
          ctx.fillStyle=ink;ctx.fillRect(X-49,y-34,100,68);ctx.fillStyle=c;ctx.fillRect(X-45,y-31,91,62);
          ctx.fillStyle=iron;ctx.fillRect(X-43,y-26,87,52);
          for(let n=-3;n<=3;n++){ctx.fillStyle=rim;ctx.fillRect(X+n*11,y-23,3,46)}
        }
      }else for(let j=0;j<24;j++)plot(x+Math.sin(j*37)*w*.46,y+Math.sin(j*7+t*10)*h*.43,5,8,c)
    }
    d.nodes.forEach((n,j)=>{
      const active=!n.done&&(mode!=="order"||j===d.done);
      pixelRing(n.x,n.y,38,n.done?"#69ffa9":active?c:rim,3);
      ctx.drawImage(deviceArt(area(o)),Math.round(n.x)-32,Math.round(n.y)-34,64,64);
      label(n,n.done?"済":mode==="order"?String(j+1):mode==="hold"?Math.floor(n.charge/.7*100)+"%":mode==="dash"?"回避":"接触",49,active?c:cream)
    })
  }
  // One machine per facility, in the order of zones.
  const devices=[
    k=>{k.rod("steel",7,9,4,1,2);k.box("iron",3,8,26,18,{base:.6,bevel:2});k.box("gold",6,11,11,7,{base:.7});for(let i=0;i<4;i++)k.line(7+i*2,17,8+i*3,12,"iron",i%2?0:2);for(const x of [20,25])k.ball("red",x+.5,13,2.4);for(let i=0;i<5;i++)k.row(7+i*4,22,2,"paper",i%2?3:5)},
    k=>{k.box("iron",4,20,24,7,{base:.55,bevel:2});k.rod("steel",15,22,24,5,3.4);k.ball("red",24.4,5,3.6);k.gear("brass",12,21,6.6);k.ball("gold",12,21,2)},
    k=>{k.slab("bone",[7,5,16,1,25,5,26,20,21,27,11,27,6,20],{base:.55,bevel:3});for(const x of [9,18]){k.box("bone",x,11,5,3,{base:.06});k.px(x+2,12,"gold",5);k.row(x,9,5,"bone",5)}k.slab("bone",[15,12,17,12,18.6,18,13.4,18],{base:.76});k.row(12,22,8,"bone",0);k.line(23,5,20,12,"bone",1)},
    k=>{k.box("steel",4,3,24,24,{base:.5,bevel:2.4});k.box("blue",8,7,16,14,{base:.3});k.flame(16,18,.76);k.row(8,23,16,"blue",4);for(let x=9;x<24;x+=4)k.px(x,24,"fire",4);k.spark(26,3,"blue")},
    k=>{k.box("green",3,9,26,17,{base:.5,bevel:2});k.row(4,15,24,"green",0);for(let i=0;i<4;i++){k.rod("gold",7.5+i*5.6,11,7.5+i*5.6,5,4);k.slab("red",[5.5+i*5.6,5,7.5+i*5.6,1.4,9.5+i*5.6,5],{base:.66})}k.star("gold",16,20.4,4.6,{base:.7})},
    k=>{k.rod("iron",16,28,16,18,6);k.ring("red",16,13,12,8.4);for(let i=0;i<3;i++){const a=i*Math.PI/3,c=Math.cos(a)*9.4,s=Math.sin(a)*9.4;k.rod("red",16-c,13-s,16+c,13+s,2.6,2.6)}k.ball("gold",16,13,3.6,3.6,{seam:true})},
    k=>{k.box("steel",4,12,24,14,{base:.52,bevel:2.2});k.ball("aqua",12,17,6.4,6.4,{seam:true});for(let i=0;i<4;i++){const a=i*Math.PI/2+.5;k.rod("steel",12,17,12+Math.cos(a)*5,17+Math.sin(a)*5,2)}k.rod("brass",24,14,24,3,5);k.rod("brass",22,4.4,29,4.4,5);k.ball("gold",22,21,2.6)},
    k=>{k.box("iron",4,20,24,7,{base:.55,bevel:2});k.rod("steel",15,22,8,5,3.6);k.box("red",4,2,7,6,{base:.6});k.ball("steel",16,21,5);k.ball("paper",24,15,4.6,4.6,{seam:true});k.line(24,15,26,12,"red",3)},
    k=>{k.ball("green",16,15,9.4,12.6);for(const [x,y,r] of [[12,10,2.6],[19,16,3],[13,21,2.4]])k.ball("green",x,y,r,r,{dim:-.24});for(const s of [-1,1]){k.line(16+s*8,24,16+s*13,27,"green",2);k.line(16+s*7,26,16+s*9,29,"green",1)}k.line(16,3,14,8,"green",1)},
    k=>{k.box("iron",3,6,26,21,{base:.55,bevel:2});k.box("green",6,9,20,9,{base:.16});for(let i=0;i<6;i++)k.row(7+i*3,11+i%3*2,2,"green",i%2?5:4);for(let i=0;i<5;i++)k.ball(i===2?"red":"steel",8+i*4,22.4,1.8)},
    k=>{k.slab("red",[5,20,27,20,29,27,3,27],{base:.5,bevel:2});k.box("gold",9,14,14,8,{base:.62,bevel:2});k.slab("gold",[7,14,5,4,11,9,16,2,21,9,27,4,25,14],{base:.66,bevel:1.8});for(const [x,y] of [[5,4],[16,2.6],[27,4]])k.ball("red",x,y,1.8);k.star("red",16,11,2.6,{base:.7})},
    k=>{k.slab("hide",[3,21,29,21,26,28,6,28],{base:.5,bevel:2});k.ball("violet",16,14.4,8.6,11.6);for(let y=0;y<5;y++)for(let x=0;x<4;x++){const u=10+x*4+y%2*2,w=7+y*4;if(((u-16)/7.4)**2+((w-14.4)/10)**2<1){k.px(u,w,"violet",1);k.px(u+1,w-1,"violet",4)}}k.line(4,23,10,26,"gold",3);k.line(27,23,21,26,"gold",4)},
    k=>{k.box("steel",6,24,20,4,{base:.5});k.box("iron",9,7,14,18,{base:.55,bevel:2});k.slab("steel",[7,8,16,2,25,8],{base:.66});k.box("blue",11.4,10,9.2,12,{base:.2});k.flame(16,19,.62,"blue");k.ring("iron",16,2.6,2.4,1)},
    k=>{k.slab("blue",[16,1,24,11,21,28,11,28,8,11],{base:.6,bevel:3.2});k.slab("blue",[25,12,29,18,27,28,22,28],{base:.4,bevel:1.8,seam:true});k.slab("blue",[7,14,3,20,5,28,10,28],{base:.7,bevel:1.8,seam:true});k.line(16,3,13,22,"blue",5);k.spark(22,6,"paper")},
    k=>{k.box("iron",6,24,20,4,{base:.6});k.box("iron",6,2,20,4,{base:.6});k.box("violet",8,6,16,18,{base:.34,bevel:1.6});k.ball("green",16,15,4.6,5.6,{dim:-.1});for(const [x,y] of [[11,10],[20,9],[19,20],[12,20]])k.ball("violet",x,y,1.5,1.5,{shade:false,dim:-.3});k.line(9,8,9,20,"violet",5);k.px(15,14,"red",4);k.px(18,14,"red",4)},
    k=>{k.slab("iron",[8,3,24,3,28,10,26,28,6,28,4,10],{base:.6,bevel:3});k.ball("red",16,15,7,7,{seam:true});k.ball("iron",16,15,4.6,4.6,{dim:.3});for(let i=0;i<8;i++){const a=i*Math.PI/4;k.px(15.5+Math.cos(a)*9,14.5+Math.sin(a)*9,"red",4)}k.row(10,25,12,"red",3)}
  ];
  const deviceArt=i=>pixelKit.tile("device"+i,32,devices[i]);

  const rooms=[
    ["弾薬工廠","#ff9654"],["医療棟","#66efbb"],["禁書庫","#d4a0ff"],["変電所","#71dbff"]
  ];
  const exit={x:0,y:206},doors=[{x:-105,y:-167},{x:105,y:-167}],lock={x:0,y:-165};
  function record(o){
    const book=o.bag.tunnels??={};
    return book[area(o)]??={truck:Math.random()<.5,deck:boons.deck(),perk:[]}
  }
  function passage(r){return {x:r.deck[2]%2?302:-302,y:r.mission?((r.mission.seed%5)-2)*44:0}}
  function site(o){
    const b=o.bag,n=complete(b);
    let target=o.i,k=b.sites[target];
    const r=record({i:o.i,bag:b});
    if(!o.trial&&k===3){
      if(n>=8&&!b.eightWon)k=4;
      else if(n===16&&!b.blackSun)k=5;
      else if(o.i===15&&n<16){target=b.sites.findIndex(v=>v!==3);k=b.sites[target]}
    }
    if(k<2)dispatch.roll(o,target,record({i:target,bag:b}));
    if(k>=2)crypt.load();
    boons.activate(o,r.perk);
    if(k===3){o.site=null;return}
    const a=target*1.73+.32;
    o.site={target,k,x:Math.round(705*Math.cos(a)),y:Math.round(488*Math.sin(a)),clock:0,fire:.5,pads:[],truck:record({i:target,bag:b}).truck}
  }
  function reward(o){
    const s=o.site,b=o.bag,p=run.player,k=s.k,rp=750+o.rank*250;
    b.sites[area(o)]=k+1;b.stock[k+1]++;
    researchData(p).points+=rp;p.hp=Math.min(p.maxHp,p.hp+p.maxHp*.25);
    let msg=ores[k+1]+" ＋1　HP＋25%　＋"+rp+" RP";
    if(k===2){
      saga.vaultOpened(o,area(o));
      if(o.lives<2){o.lives++;msg+="　残機＋1"}else{researchData(p).points+=1500;msg+="　＋1500 RP"}
      const n=complete(b);msg=(n<=8?"布施の生首 "+n+"/8　":"")+regalia.grant({i:area(o),bag:b})+msg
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
    announce(title(o)+"　上の扉で進路選択 ／ 下の階段で帰還",3)
  }
  function leave(o,p){
    const h=o.depth.home;
    reset(p,h.x,h.y);run.enemies=h.enemies;run.gems=h.gems;
    o.depth=null;o.next=run.t+5;syncMusic();
    if(o.site)o.site.block=true;
    announce("地上へ帰還　次の星灯で保存",2)
  }
  function begin(o,p,id,boss=false){
    const d=o.depth;
    // Boon ids name a facility too; the room itself only needs the facility.
    d.boon=id;id=boss?4:id%4;
    Object.assign(d,{kind:id,time:0,fire:1.3,wave:0});
    reset(p,0,92);
    const n=boss?1:5+o.rank+(o.site.k===2?6:1);
    if(!boss)setupRoom(o,d);
    for(let i=0;i<n;i++){
      const a=i*6.283/n;
      spawnEnemy(boss?0:(id+i)%3,190,a);
      const e=run.enemies.at(-1);
      e.x=boss?0:245*Math.cos(a);e.y=boss?-78:118*Math.sin(a)-48;
      e.hp=e.maxHp=Math.ceil(e.maxHp*(boss?20+o.rank*3:i%3===0?2.4:1));
      if(boss)crypt.start(o,d,o.trial?.id??(d.ritual===4?4:d.hiddenBoss?2:zones[area(o)][6]))
      else if(i%3===0){e.unit=(id+area(o)+i/3)%3;e.fire=.8+i*.14}
    }
    if(!boss)announce(rooms[id][0]+"　"+d.task+" ／ 敵を全滅させよ",2)
  }
  function clear(o,p,d){
    const id=d.boon,r=record(o);
    if(d.kind===4){
      if(d.ritual){
        const isGod=d.ritual===4;
        o.bag[isGod?"eightWon":"blackSun"]=true;
        if(!isGod)saga.blackSun(o);
        researchData(p).points+=isGod?8000:16000;
        leave(o,p);site(o);if(o.site)o.site.block=true;
        announce(isGod?"布施神撃破　＋8000 RP　遠征手帳に解読電文":"黒陽計画終結　＋16000 RP　遠征手帳に最終記録",4);return
      }
      d.kind=5;syncMusic();run.threats=[];sample("loot");announce("封印解除　中央の宝物庫へ",2);return
    }
    r.perk.push(id);
    if(id===1){p.hp=p.maxHp;if(o.lives===2)researchData(p).points+=1500;else o.lives++}
    if(id===2)researchData(p).points+=4000;
    const secret=o.site.k===2;
    const msg=secret?"隠し区画制圧　＋3,000 RP":reward(o);
    if(secret){r.secret=true;researchData(p).points+=3000;site(o)}
    d.kind=-1;d.time=0;run.threats=[];run.magnetUntil=run.t+2;
    announce(boons.list[id].name+"　"+boons.list[id].text+"　"+msg,4)
  }
  function tick(o,p,dt){
    if(p.hp<=0)return;
    const d=o.depth,r=record(o),s=o.site;
    if(!d){
      if(!s)return;
      const dist=distance(p,s);
      if(s.k){
        if(dist>78)s.block=false;
        if(dist<42&&!s.block){
          enter(o,p);
          if(s.k===1&&!r.mission?.won){
            dispatch.open(area(o),dispatch.roll(o,area(o),r),won=>{
              if(!won)leave(o,p);
              else announce("上の扉から恩恵をひとつ選べ",2)
            })
          }
          if(s.k>=4){o.depth.ritual=s.k;o.depth.hiddenBoss=s.k===5;begin(o,p,0,true)}
        }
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
      if(s.k===2&&distance(p,lock)<36)begin(o,p,0,true);
      else if(s.k===2&&!r.secret&&p.evadeSafe>0&&distance(p,passage(r))<45)begin(o,p,r.deck[2]);
      if(s.k===1&&r.mission?.won)doors.forEach((door,i)=>{
        if(distance(p,door)<36){d.boon=r.deck[i];d.kind=d.boon%4;reset(p,0,65);clear(o,p,d)}
      });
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
    hazards(o,d,p,dt);
    if(d.done===3&&!run.enemies.length){d.nodes=null;clear(o,p,d)}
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
        const c=id==="exit"?gold:rooms[id]?.[1]||cyan;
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
  // A door shows its picture and name, then the effect in two short lines.
  function gift(id,q){
    const b=boons.list[id],c=boons.tones[id%4];
    put(id%4,q);
    ctx.drawImage(boons.icon(id),Math.round(q.x-24),Math.round(q.y-46),48,48);
    label(q,b.name,-65,c);
    b.door.forEach((line,j)=>label(q,line,43+j*24,j||b.once?cream:c));
    if(b.once)label(q,"その場で受け取る",91,"#a59c89");
    else label(q,b.risk?"代償あり　この面の間":"この面の間",91,b.risk?"#ff8a7a":"#a59c89");
  }
  function floor(d){
    const id=d.kind,i=area(run.op),c="#"+zones[i][3];
    ctx.fillStyle="#0a0914";ctx.fillRect(-4000,-4000,8000,8000);
    const tile=marchArt.stamp("bunkerArea"+i,360,270,({rect:R,line:L,disk:D,edge:E,glow:G,star:S})=>{
      R(0,0,360,270,ink);
      for(let y=8;y<260;y+=12)for(let x=2;x<348;x+=18){
        const n=(x*13+y*17)%31;
        R(x,y,17,11,n<10?"#252439":n<20?"#292a40":"#2c2c42");R(x,y,17,1,"#424156");
        R(x+2,y+2,1,1,rim);R(x+15,y+8,1,1,ink);L(x+4,y+7,x+6+n%6,y+5,"#1f2034")
      }
      for(let r of [66,62,50]){D(180,135,r,"#514253");D(180,135,r-1,"#2d293e")}
      S(180,135,48,"#703246","#492639");
      R(20,25,320,220,"#"+zones[i][2]+"99");
      if(i===1||i===7){
        for(const y of [71,135,199]){
          R(20,y-18,320,36,ink);
          for(let x=20;x<340;x+=9){R(x,y-16,6,32,"#583e37");R(x,y-16,1,32,"#876551")}
          for(const dy of [-12,12]){R(20,y+dy,320,4,iron);R(20,y+dy,320,1,rim)}
          for(let x=21;x<335;x+=12)R(x,y-20,6,2,c)
        }
      }else if([3,6,8,11,14].includes(i)){
        for(let j=0;j<76;j++){
          const x=28+(j*103)%301,y=32+(j*73)%204;
          if(i===8||i===11){L(x,y,x+7,y-6,"#100f20",3);D(x,y,j%5+2,ink);D(x,y-1,j%5+1,c+"66");R(x-1,y-2,2,1,c)}
          else{R(x,y,7+j%9,1,c+"68");R(x-3,y+2,6,1,c+"39");if(i===3)L(x,y,x+4,y-5,c+"55")}
        }
      }else if([0,4,5,9].includes(i)){
        for(let j=0;j<4;j++){
          const x=35+j*93;
          R(x,25,12,220,ink);R(x+2,25,8,220,i===5?"#a32717":iron);R(x+3,25,2,220,c+"aa");
          for(let y=28;y<240;y+=27)E(x-1,y,14,5,iron,rim,ink)
        }
      }else{
        for(let j=0;j<16;j++){const a=j*Math.PI/8,x=180+Math.round(91*Math.cos(a)),y=135+Math.round(91*Math.sin(a));L(x,y,360-x,270-y,c+"40");D(x,y,6,ink);S(x,y,5,c,red)}
      }
      for(let x of [0,340])for(let y=0;y<260;y+=26){E(x,y,20,28,iron,rim,ink);E(x+4,y,9,28,"#783c32",gold,ink);R(x+5,y,3,28,"#ba6445");E(x+2,y+12,14,5,iron,rim,ink)}
      for(let x=16;x<340;x+=36)for(let y of [0,245]){
        E(x,y,36,25,iron,rim,ink);E(x+3,y+4,30,17,ink,"#606177",ink);
        for(let j=6;j<31;j+=4)R(x+j,y+6,2,12,"#38394c");
        R(x+9,y+19,18,2,c);G(x+18,y+19,32,c+"49")
      }
      for(let x of [26,308])for(let y of [27,206]){
        E(x,y,26,35,iron,rim,ink);
        if([1,3,6,7,9,14].includes(i)){E(x+5,y+3,16,27,"#124657",c,ink);R(x+8,y+6,3,19,c);D(x+15,y+12,3,c)}
        else if([4,5,8,11].includes(i)){for(let j=0;j<3;j++)for(let i=0;i<6;i++)E(x+2+i*4,y+2+j*10,4,10,i%2?red:"#82502e",gold,ink)}
        else{E(x+2,y+2,22,29,"#722232",gold,ink);S(x+13,y+15,10,gold,cream)}
        G(x+12,y+19,36,c+"33")
      }
    });
    ctx.save();ctx.imageSmoothingEnabled=false;if(id===4){for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=i===-1?20:0,h=j===-1?30:0,w=320+l+(i===1?20:0),b=210+h+(j===1?30:0);ctx.drawImage(tile,20-l,30-h,w,b,i*640-320-2*l,j*420-210-2*h,w*2,b*2)}}else {ctx.drawImage(tile,-360,-270,720,540);for(const x of [-310,264])for(const y of [-184,132])ctx.drawImage(deviceArt(i),x,y,48,48)}ctx.restore()
  }
  function marks(o,p){
    const d=o.depth,s=o.site;
    if(!d){
      if(s.k>=4){put("gate",s,112);if(s.k===4)for(let j=0;j<8;j++){const a=j*Math.PI/4+run.t*.45;const im=eight.icons[j+1];if(im?.naturalWidth)ctx.drawImage(im,s.x+Math.cos(a)*78-14,s.y+Math.sin(a)*56-24,28,34)}label(s,s.k===4?"八首融合　布施神を召喚":"黒陽の奥殿　暗黒魔術師", -85,gold);return}
      if(s.k){put("gate",s);label(s,title(o)+"　▼ 進入");if(s.k===1&&record(o).mission)label(s,record(o).mission.won?"報酬選択":dispatch.name(area(o),record(o).mission),42);return}
      if(s.truck){
        ctx.strokeStyle="#ffe09566";ctx.setLineDash([6,7]);ctx.beginPath();ctx.ellipse(s.x,s.y,157,100,0,0,7);ctx.stroke();ctx.setLineDash([]);
        put("car",s.car||s,88);if(distance(p,s)<300)label(s,"輸送車に接触して鍵を奪え",-135)
      }else{
        put("tower",s);if(distance(p,s)<300)label(s,"弾幕を抜けて暗号盤を踏む　"+s.pads.filter(Boolean).length+"/3",-161);
        for(let i=0;i<3;i++){const a=i*2.094-1.57,x=s.x+122*Math.cos(a),y=s.y+122*Math.sin(a);
          pixelRing(x,y,32,s.pads[i]?"#7eff99":cyan,3);label({x,y},s.pads[i]?"済":String(i+1),5)}
      }
      return
    }
    if(d.nodes){showRoom(o,d);label({x:0,y:-195},d.done===3?"設備停止　残敵 "+run.enemies.length:d.task+"　"+d.done+"/3",0)}
    if(d.kind===4)crypt.paint(d);
    if(!o.trial){const stairs=d.kind===4?{x:0,y:618}:exit;put("exit",stairs,70);label(stairs,d.kind>=0&&d.kind<5?"回避で地上へ":"地上へ戻る",28,gold)}
    if(d.kind===-1){
      label({x:0,y:0},s.k===1?"恩恵をひとつ選ぶ":title(o),-35,"#"+zones[area(o)][3]);
      if(s.k===1)doors.forEach((q,i)=>{gift(record(o).deck[i],q)});
      else{
        const r=record(o),q=passage(r);
        if(!r.secret){
          ctx.save();ctx.translate(q.x,q.y);ctx.scale(Math.sign(q.x),1);
          for(let j=0;j<25;j++){
            const x=19+Math.round(6*Math.sin(j*.7))-Math.abs(j-11);
            ctx.fillStyle=ink;ctx.fillRect(x-6,j*4-48,14,5);
            ctx.fillStyle=j%5?"#ffab50":cream;ctx.fillRect(x,j*4-48,4,4);
            if(j===10||j===16)for(let k=0;k<12;k++)ctx.fillRect(x-3*k,j*4-48+k*2,4,3)
          }
          ctx.restore();
          if(distance(p,q)<180)label({x:q.x*.63,y:q.y},"回避で突破　"+boons.list[r.deck[2]].name,-30,gold)
        }
        put("gate",lock);label(lock,zones[area(o)][6]?"共産色の巨人":"モズクイズミ",39);label(lock,"討伐報酬　"+marchName(regalia.siteIds[area(o)]),63)}
    }else if(d.kind===5){marchArt.drawBeacon(ctx,false,true,run.t);label({x:0,y:0},"大宝物庫　報酬を回収",-102)}
  }
  function goal(o){
    const d=o.depth;
    return d.kind===-1?(o.site.k===1?"恩恵を選ぶ":title(o)):d.kind===5?"宝物庫":d.kind===4?["海洋獣","巨人","魔術師","破壊神","布施神"][d.boss.idCrypt]+" "+Math.ceil(d.boss.hp/d.boss.maxHp*100)+"%":d.task+" "+d.done+"/3 敵"+run.enemies.length
  }
  function practice(o,p){crypt.load();enter(o,p);begin(o,p,0,true)}
  return {deviceArt,guardian:i=>zones[i][6],report,story,title,record,site,tick,marks,floor,goal,practice,warden:crypt.body}
})();
