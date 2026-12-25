"use strict";
// 工区対抗戦: the stamps partners send each other. Drawn on 24 by 24 dots with the shared table of pixel-kit.js.
const siegeStamp=(()=>{
  const B=24,done=new Map();
  const art={
    go(e){e.rod("steel",6,18,19,5,4.4,2.4);e.slab("steel",[17,3,22,2,21,7,18,8],{base:.75});e.rod("gold",3.5,12.5,11.5,20.5,3);e.rod("hide",7,17,3,21,3.4);e.ball("red",3,21,2)},
    hold(e){e.slab("steel",[3,4,12,1.5,21,4,20,14,12,22.5,4,14],{base:.5});e.slab("red",[5.5,6,12,4,18.5,6,17.6,13,12,19,6.4,13],{base:.5});e.star("gold",12,11.5,5.4)},
    help(e){e.ring("red",12,12,10.6,5);for(const [x,y,w,h] of [[10,1.6,4,5],[10,17.4,4,5],[1.6,10,5,4],[17.4,10,5,4]])e.box("bone",x,y,w,h,{base:.75})},
    now(e){e.ring("gold",12,12,11,9.4);e.bolt("gold",6,3.4,1.05)},
    wait(e){e.box("red",7,11,11,8,{base:.5});for(const [x,y,h] of [[6.4,5,9],[9.4,2.6,11],[12.4,2.6,11],[15.4,4.4,10]])e.box("red",x,y,2.8,h,{base:.62,seam:true});e.slab("red",[17,12,21.5,9,22,11.4,17.6,18],{base:.6});e.box("iron",7,18.6,11,4,{base:.4});e.row(8,20,9,"gold",4)},
    nice(e){e.box("iron",2,12,5,9,{base:.4});e.slab("gold",[7,12,11,8,12,2,15,2,16,5,14.6,9.6,21,9.6,22,12,20,21,9,21,7,19.6],{base:.62});for(const y of [13,16,19])e.row(15,y,6,"gold",1)},
    ok(e){e.ball("green",12,12,10.8);for(const [m,o] of [["iron",1],["bone",0]]){e.rod(m,6,12+o,10.6,17+o,3.4);e.rod(m,10.2,17+o,18,7+o,3.4)}},
    no(e){e.ball("violet",12,12,10.8);for(const [m,o] of [["iron",1],["bone",0]]){e.rod(m,7,7+o,17,17+o,3.4);e.rod(m,17,7+o,7,17+o,3.4)}},
    thanks(e){e.ball("red",7.6,8.6,5.8);e.ball("red",16.4,8.6,5.8);e.slab("red",[2.4,11,21.6,11,12,22],{base:.46,bevel:.4,shade:false});e.ball("red",12,11,6,4.6,{shade:false});e.spark(7,6,"bone")},
    sorry(e){e.slab("blue",[12,1,19.4,13,12,20,4.6,13],{base:.5});e.ball("blue",12,14.4,8,7.6,{shade:false});e.spark(9,12,"bone");e.row(9,15,2,"iron",0);e.row(14,15,2,"iron",0);e.row(11,18,3,"iron",0)}
  };
  function icon(k){
    let c=done.get(k);if(c)return c;c=document.createElement("canvas");c.width=c.height=B;const e=pixelKit.easel(B,B);art[k]?.(e);e.print(c.getContext("2d"));done.set(k,c);return c;
  }
  // A copy for the page.
  function copy(k){const c=document.createElement("canvas");c.width=c.height=B;c.getContext("2d").drawImage(icon(k),0,0);c.setAttribute("aria-hidden","true");return c}
  return {icon,copy};
})();
