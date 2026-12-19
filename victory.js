"use strict";
function startLastStandFX(enemy){
  const kind=enemy.type.skill;
  if(!["legend","naito","fusion"].includes(kind)||run.fall)return;
  run.fall={kind,x:enemy.x,y:enemy.y,t:0,right:enemy.right};
  run.threats=[];run.waves=[];run.cue=null;run.noticeTime=0;ui.notice.hidden=true;
  ui["boss-hud"].hidden=true;
  sample(kind==="legend"?"cut":"shock",.2,.15,.68);
  naitoNote(390,48,1.15,"triangle",0,.12);
}
function advanceFall(dt){
  const f=run.fall;
  if(f.t<1.08&&f.t+dt>=1.08){
    sample(f.kind==="legend"?"win":"boom",.24,.2,.8);
    naitoNote(180,35,.84,"sine",0,.17);
  }
  f.t+=dt;
  if(f.t<2.65)return;
  delete run.fall;
  if(!run.lab&&!run.rush&&run.finalBattle){
    if(!run.op&&f.kind==="legend"&&run.difficulty==="hard")beginFinale();
    else if(f.kind!=="fusion")return finish(true);
  }
  updateHud();
}
function drawFall(camera,W,H){
  const f=run.fall,t=f.t,b=Math.max(0,t-1.08),fade=1-awakenEase((t-2.13)/.52);
  const focus=awakenEase(t/.38)*fade;
  const x=camera.x+(f.x-camera.x)*focus,y=camera.y+(f.y-camera.y)*focus;
  const knight=f.kind==="legend",machine=f.kind==="naito";
  const ink=knight?"#ffd766":machine?"#b589ff":"#ff6ec3";
  const kick=stillCamera.matches||!b?0:13*Math.exp(-b*6);
  ctx.save();ctx.translate(W/2+kick*Math.sin(t*96),H/2+kick*Math.cos(t*87));ctx.translate(-x,-y);
  drawGround(x,y,false,run.t,W,H);
  ctx.fillStyle="rgba(19,9,39,"+focus*.4+")";ctx.fillRect(x-W/2,y-H/2,W,H);
  if(run.partner)drawPartner();else drawPlayer(run.player);
  ctx.translate(f.x,f.y);ctx.imageSmoothingEnabled=false;
  if(knight){
    ctx.save();ctx.globalAlpha=1-awakenEase(b/.45);
    ctx.translate(0,24*awakenEase(t));ctx.rotate(-.21*awakenEase(t));
    drawLegend({x:0,y:0,enraged:true,hit:0,phase:0});ctx.restore();
    if(t>.45){
      ctx.save();ctx.rotate(-.53);
      plot(0,0,Math.min(790,1100*(t-.45)),Math.max(0,16*(1-b*3)),"#fff6bd");ctx.restore();
    }
    if(b){
      ctx.save();ctx.translate(0,Math.min(44,b*130));ctx.rotate(Math.PI*.75);
      ctx.globalAlpha=fade;drawWeapon("sword",true,120);ctx.restore();
    }
  }else if(machine){
    if(!b)purpleStorm(t,0,0,1.15-t*.65);
    const img=enemyArt.naito.image;
    ctx.save();ctx.scale(f.right?1:-1,1);ctx.globalAlpha=1-awakenEase(b/.65);
    for(let i=0;i<32;i++){
      const z=debrisSeed(i);
      ctx.drawImage(img,0,img.height*i/32,img.width,img.height/32,
        -96+(z-.5)*(t*14+b*470),-140+i*8+b*b*180,192,8);
    }
    for(let i=0;i<9;i++)plot(0,-124+30*i,176,2+4*b,"#edceff");
    ctx.restore();
  }else{
    wyrmSprite(3,0,0,235,1-awakenEase(t/1.12));
    for(let i=0;i<3;i++){
      const a=i*2*Math.PI/3+t*2,r=110*Math.sin(Math.min(1,t/1.08)*Math.PI)+b*340;
      const u=r*Math.cos(a),v=r*Math.sin(a);
      ctx.save();ctx.globalAlpha=1-awakenEase(b/.66);
      pixelLine(0,0,u,v,wyrmColors[i],6);
      wyrmSprite(i,u,v,108,Math.min(1,t*3)*ctx.globalAlpha);ctx.restore();
    }
  }
  if(b){
    ctx.globalAlpha=fade;
    const r=Math.min(W+H,740*b);
    if(r<Math.hypot(W,H)*.58){pixelRing(0,0,r,ink,9);pixelRing(0,0,r*.97,"#fffbe1",4)}
    for(let i=0;i<108;i++){
      const a=i*2.4,d=(48+debrisSeed(i)*260)*(1-Math.exp(-b*3));
      plot(Math.cos(a)*d,Math.sin(a)*d+(knight?-90:130)*b*b,4+i%5,4+i%9,i%3?ink:"#fff8cd");
    }
    ctx.font="bold 22px sans-serif";ctx.textAlign="center";ctx.strokeStyle="#191021";ctx.lineWidth=6;
    const text=knight?"伝説の戦士　撃破":machine?"最終古代兵器　機能停止":"三竜結合　崩壊";
    ctx.strokeText(text,0,H*.28,W-34);ctx.fillStyle=ink;ctx.fillText(text,0,H*.28,W-34);
  }
  ctx.restore();
}
