"use strict";
// How the sixteen vaults grow harder on the way down. The first floor is the measure:
// nothing here acts there. Every third floor below teaches the garrison one more trick,
// and each single floor quickens the machines and the warden a little.
const deep=(()=>{
  const {sin,cos,floor,max,min,hypot,random,PI}=Math,tau=PI*2;
  const level=o=>vault.level(o),tier=o=>floor(level(o)/3);
  // Wardens: three old arts, then one more per tier. Yopippi waits on floors 9, 12 and 15.
  const arts=[["潮柱の行列","八方モリ","居残り渦潮","大津波"],["隕石の配給","羽根の嵐","地割れ","火の輪くぐり","革命の鉄槌"]];
  arts[5]=yopippi.extra;
  const skills=(id,o)=>3+min(tier(o),arts[id].length);
  const tempo=o=>1-.016*level(o);
  // From floor 4 a new art leads straight into an old one, sooner on every tier.
  const link=(o,k)=>k>2&&tier(o)?1-.1*tier(o):1;
  const beat=o=>3.1-.07*level(o);
  // The facility's own machine always runs. Every other wave a second one joins it late,
  // borrowed from the floors above: one kind on floor 4, five to choose from on floor 16.
  function machines(o,wave){
    const i=level(o),kinds=tier(o),turn=floor(wave/2);
    return kinds&&wave%2?[[i,0],[i-3*(1+turn%kinds),.75]]:[[i,0]]
  }

  // Old and new arts take turns, so a rush always follows a barrage.
  function order(id,o,n){
    const extra=skills(id,o)-3;
    if(!extra)return n%3;
    const round=floor(n/2);
    return n%2?3+round%extra:round%3
  }

  // The added arts of the two wardens. "add" is the warden's own effect queue.
  function cast(id,k,d,q,p,a,hot,add,depth){
    const at=(s,b,r)=>({x:s.x+cos(b)*r,y:s.y+sin(b)*r});
    if(id===0){
      if(k===3){
        const wings=depth>2?[-.5,0,.5]:[-.2,.2];
        for(const w of wings)for(let i=0;i<9;i++)add("geyser",at(q,a+w,75+i*64),.65+i*.11,.32,42,14);
        add("geyser",p,1.25,.32,66,15);
        d.cd=2.3
      }
      if(k===4){
        for(let v=0;v<(hot?3:2);v++)for(let i=0;i<10;i++)add("fork",q,.75+v*.65,1.9,14,13,{a:a+i*tau/10+v*.31,speed:265});
        d.cd=hot?2.9:2.4
      }
      if(k===5){
        for(let i=0;i<3;i++)add("whirl",at(p,a+PI/3+i*tau/3,215),1,4.4,50,13,{a:a+PI+PI/3+i*tau/3,speed:hot?82:64,turn:true});
        d.cd=2.6
      }
      if(k===6){
        // Two sets of walls cross. The gap the hero stands in stays dry.
        for(let v=0;v<2;v++)for(let i=0;i<4;i++){
          const b=a+v*PI/2,s=at(p,b+PI/2,(i-1.5)*124);
          add("tide",at(s,b,-650),1.05+v*.95,.45,33,18,{a:b,len:1300})
        }
        d.cd=3.2
      }
      return
    }
    if(k===3){
      for(let i=0;i<(hot?10:7);i++)add("meteor",i?at(p,random()*tau,70+random()*180):p,.95+i*.14,.32,52,16);
      d.cd=2.4
    }
    if(k===4){
      for(let v=0;v<(hot?4:3);v++)for(let i=-3;i<=3;i++)add("quill",q,.6+v*.38,2.4,10,12,{a:a+(i+(v%2?.5:0))*.21,speed:285});
      d.cd=2.4
    }
    if(k===5){
      for(let v=0;v<2;v++)for(let i=0;i<6;i++)add("rift",q,.85+v*.7,.36,17,16,{a:a+(i+v/2)*tau/6,len:640});
      d.cd=2.5
    }
    if(k===6){
      for(let v=0;v<3;v++){
        const open=a+(v%2?.8:-.8);
        for(let i=2;i<17;i++)add("ember",q,.7+v*.72,3,11,13,{a:open+i*tau/18,speed:hot?225:190})
      }
      d.cd=3
    }
    if(k===7){
      const s={x:p.x,y:p.y};
      add("hammer",s,1.9,.36,200,28);
      for(let i=0;i<8;i++)add("rift",s,2.45,.36,17,16,{a:a+i*tau/8,len:560});
      d.cd=3.4
    }
  }

  // Guards in the vault rooms. Their tricks land in d.traps, apart from the machines.
  const hint=["","番兵が二連突進を使う","番兵が地雷をまく","番兵が迫撃を呼ぶ","番兵は倒れると爆発する","番兵が一斉射撃を始める"];
  function guards(o,d,p,dt){
    const t=tier(o),X=300,Y=200;
    if(!t)return;
    d.traps??=[];
    const trap=(k,x,y,delay,more)=>d.traps.push({k,x,y,t:-delay,delay,life:.32,r:40,a:0,...more});
    const disc=(x,y,r,delay)=>trap("disc",clamp(x,-X,X),clamp(y,-Y,Y),delay,{r});
    for(const e of run.enemies){
      if(e.unit==null)continue;
      const fired=e.wound>0&&!(e.wind>0);e.wound=e.wind;
      if(e.unit===0){
        // A second rush, aimed anew and announced like the first.
        if(e.rushed&&!(e.charge>0)){
          e.rushed=false;
          if(!e.again){e.again=true;e.wind=e.wound=.6;e.dir=Math.atan2(p.y-e.y,p.x-e.x)}else e.again=false
        }
        if(e.charge>0)e.rushed=true
      }else if(fired&&e.unit===1&&t>1){
        for(let j=0;j<3;j++){const a=j*tau/3+d.time;disc(p.x+cos(a)*62,p.y+sin(a)*62,33,1.05+j*.12)}
      }else if(fired&&e.unit===2&&t>2){disc(p.x,p.y,54,1.1);if(t>3)disc(p.x+(p.x>0?-95:95),p.y,54,1.4)}
    }
    if(t>3){
      const now=run.enemies.filter(e=>e.unit!=null);
      for(const e of d.garrison||[])if(e.hp<=0)disc(e.x,e.y,72,.95);
      d.garrison=now
    }
    if(t>4&&run.enemies.some(e=>e.unit===1)&&(d.salvo=(d.salvo??5)-dt)<=0){
      d.salvo=7;
      for(let j=-1;j<=1;j++)trap("lane",-330,p.y+j*112,1.25+Math.abs(j)*.25,{r:19,len:660})
    }
    for(const f of d.traps){
      f.t+=dt;
      if(f.t<0||f.t>=f.life)continue;
      const along=f.len?clamp(p.x-f.x,0,f.len):0;
      if(hypot(p.x-f.x-along,p.y-f.y)<f.r+5)hurt(8+o.rank*2,undefined,p,true)
    }
    d.traps=d.traps.filter(f=>f.t<f.life)
  }
  const warn=o=>hint[tier(o)];
  return {level,tier,arts,skills,tempo,link,beat,order,machines,cast,guards,warn}
})();
