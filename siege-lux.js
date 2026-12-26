"use strict";
// 工区対抗戦「最大」画質の光。HD-2Dのように、ドット絵に立体の影、灯りのにじみ、水の映りこみ、奥行きのぼかしを重ねる。
// The match is drawn on its canvas as before (A). Beside it siege-art.js draws the shape of everything (D): which way each dot
// faces and how high it stands. From the two, this file works out the light, and puts the finished picture back on the canvas.
const siegeLux=(()=>{
  const K=.8,MOST=200;// K: how much height lifts a dot on the screen, as in forge.cpp
  let gl=null,canvas=null,shape=null,deep=null,broken=false,W=0,V=0,w=0,h=0,progs={},tex={},blooms=[],quad=null,lamps=null,lampData=null,lampAt=null,focus=1,was=0,losses=0;
  const head=`#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D A,D,E,S,B,F;uniform vec2 full,half_,org;uniform float zoom,time,dusk,dof;
const float K=.8;const vec3 SUN=vec3(-.590,-.310,.745);
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}
// Which way a dot faces, its height, and whether it is water.
struct Spot{vec3 n;float z;float wet;};
Spot spot(vec2 uv){vec4 d=texture(D,uv);Spot s;s.wet=1.-smoothstep(.12,.42,d.r+d.g);vec2 n=(d.rg*255.-128.)/127.;s.z=d.b*255.*(1.-s.wet);n*=1.-s.wet;s.n=normalize(vec3(n,sqrt(max(.02,1.-dot(n,n)))));return s;}
float high(vec2 uv){vec4 d=texture(D,uv);return d.b*255.*step(.3,d.r+d.g);}
vec2 land(vec2 uv){return (uv*full-org)/zoom;}
vec3 ripple(vec2 p){vec2 q=p*vec2(.045,.075);float t=time*.55,e=.35;
  float a=vn(q+vec2(t*.5,t))+.5*vn(q*2.3+vec2(-t,t*1.3)),b=vn(q+vec2(e,0)+vec2(t*.5,t))+.5*vn((q+vec2(e,0))*2.3+vec2(-t,t*1.3)),c=vn(q+vec2(0,e)+vec2(t*.5,t))+.5*vn((q+vec2(0,e))*2.3+vec2(-t,t*1.3));
  return normalize(vec3((a-b)*.55,(a-c)*.55,1.));}
`,out1="out vec4 o;\n";
  const plain=`#version 300 es
const vec2 P[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));out vec2 uv;void main(){vec2 p=P[gl_VertexID];uv=p*.5+.5;gl_Position=vec4(p,0,1);}`;
  const code={
    // Sun or moon, the shadows of everything that stands, and the shade between buildings.
    sun:[plain,head+out1+`in vec2 uv;void main(){
      Spot s=spot(uv);vec2 p=land(uv);vec3 P=vec3(p.x,p.y+K*s.z,s.z)+s.n*2.;
      float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),shade=0.;
      for(int i=0;i<26;i++){float k=float(i)+.35+j*.9,t=3.2*k+.24*k*k;vec3 q=P+SUN*t;if(q.z>235.)break;vec2 u=(vec2(q.x,q.y-K*q.z)*zoom+org)/full;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;float up=high(u)-q.z;shade=max(shade,smoothstep(1.,6.,up)*(1.-smoothstep(70.,110.,up)));if(shade>.98)break;}
      float ao=0.;for(int i=0;i<8;i++){float a=float(i)*.785+j*.6;for(float r=9.;r<30.;r+=17.){vec2 u=uv+vec2(cos(a),sin(a)*.8)*r*zoom/full;ao+=clamp((high(u)-s.z-5.)/46.,0.,1.);}}ao=1.-min(.62,ao*.085);
      float wrap=clamp((dot(s.n,SUN)+.42)/(SUN.z+.42),0.,1.28);
      float cloud=mix(.70,1.06,smoothstep(.34,.60,fbm(p*.0021+vec2(time*.012,time*.007))));
      vec3 sun=mix(vec3(1.80,1.42,.94),vec3(.13,.20,.40),dusk),sky=mix(vec3(.25,.33,.53),vec3(.060,.088,.20),dusk);
      float fill=.82+.38*max(0.,s.n.y)+.10*s.n.z;
      o=vec4(sky*fill*ao+sun*wrap*(1.-shade*.94)*cloud*mix(1.,ao,.4),1.-shade);}`],
    // One lamp, one square. Its light falls on what faces it, and the large ones throw shadows.
    lamp:[`#version 300 es
uniform vec2 full,org;uniform float zoom;layout(location=0)in vec4 a;layout(location=1)in vec4 c;flat out vec4 A_,C_;out vec2 uv;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;uv=((a.xy+q*a.z)*zoom+org)/full;A_=a;C_=c;gl_Position=vec4(uv*2.-1.,0,1);}`,head+out1+`in vec2 uv;flat in vec4 A_,C_;void main(){
      Spot s=spot(uv);vec2 p=land(uv);vec3 P=vec3(p.x,p.y+K*s.z,s.z);float up=A_.w;vec3 Q=vec3(A_.x,A_.y+K*up,up),d=Q-P;float l=length(d),fall=max(0.,1.-l/A_.z);fall*=fall;fall*=1.+1.6*fall;if(fall<.003)discard;d/=l;
      float lit=clamp((dot(s.n,d)+.28)/1.28,0.,1.);
      if(s.wet>.4){vec3 n=ripple(p),R=normalize(d+vec3(0,.62,.78));lit=.10+2.6*pow(max(0.,dot(n,R)),46.);}
      else if(C_.a>.5&&l>26.){float shade=0.;for(int i=1;i<9;i++){float t=l*(float(i)-.35)/9.;vec3 q=P+s.n*2.5+d*t;if(l-t<22.)break;vec2 u=(vec2(q.x,q.y-K*q.z)*zoom+org)/full;float k=high(u)-q.z;shade=max(shade,smoothstep(2.,8.,k)*(1.-smoothstep(38.,62.,k)));}lit*=1.-.82*shade;}
      o=vec4(C_.rgb*fall*lit,0);}`],
    lit:"",// see below
    glow:[plain,head+out1+`in vec2 uv;uniform vec2 px;uniform float first;void main(){vec3 c=vec3(0);float n=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){float k=float((2-abs(x))*(2-abs(y)));vec3 v=texture(S,uv+vec2(x,y)*px).rgb;if(first>.5){float m=max(v.r,max(v.g,v.b));v*=smoothstep(.72,1.7,m);k/=1.+m*.5;}c+=v*k;n+=k;}o=vec4(min(c/n,vec3(12)),1);}`],
    rise:[plain,head+out1+`in vec2 uv;uniform vec2 px;uniform float gain;void main(){vec3 c=vec3(0);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)c+=texture(S,uv+vec2(x,y)*px).rgb*float((2-abs(x))*(2-abs(y)));o=vec4(c/16.*gain,1);}`],
    // The far edge above and the near edge below go out of focus, as in a photograph of a small model.
    blur:[plain,head+out1+`in vec2 uv;void main(){float k=smoothstep(.27,.52,abs(uv.y-.5))*dof,r=k*min(full.y,full.x*1.2)*.0052;vec3 c=vec3(0);float n=0.;for(int i=0;i<26;i++){float f=float(i)+.5,a=f*2.39996;vec2 q=vec2(cos(a),sin(a))*sqrt(f/26.)*r;vec3 v=texture(S,uv+q/full).rgb;float m=1.+min(5.,dot(v,vec3(.4)));c+=v*m;n+=m;}o=vec4(c/n,k);}`],
    last:""
  };
  const lit=`
vec3 paint(vec2 uv){vec3 a=texture(A,uv).rgb;return a*a;}
// Many lamps together do not burn a hole in the picture: beyond a point, more light adds less.
vec3 light(vec2 uv){vec2 e=1.4/half_;vec3 l=(texture(E,uv).rgb*2.+texture(E,uv+vec2(e.x,e.y*.4)).rgb+texture(E,uv+vec2(-e.x,-e.y*.4)).rgb+texture(E,uv+vec2(-e.x*.4,e.y)).rgb+texture(E,uv+vec2(e.x*.4,-e.y)).rgb)/6.;return l/(1.+max(0.,max(l.r,max(l.g,l.b))-mix(1.45,.55,dusk))*mix(.62,.95,dusk));}
vec3 shown(vec2 uv){vec3 a=paint(uv),l=light(uv);
  float m=dot(sqrt(a),vec3(.3,.59,.11)),top=max(a.r,max(a.g,a.b)),low=min(a.r,min(a.g,a.b)),self=smoothstep(.58,.80,m)*smoothstep(.46,.70,1.-sqrt(low/(top+.001)));
  // The grain of soil and stone catches the light from one side.
  vec2 e=1./full;float g=dot(texture(A,uv-e*1.2).rgb-texture(A,uv+e*1.2).rgb,vec3(.33));
  return a*l*(1.-clamp(g,-.3,.3)*.9)+a*self*mix(.55,1.5,dusk);}
vec3 scene(vec2 uv){vec3 c=shown(uv);Spot s=spot(uv);if(s.wet<.02)return c;
  vec2 p=land(uv);vec3 n=ripple(p),a=paint(uv+n.xy*2.2*zoom/full),l=light(uv);float haze=fbm(p*.004+vec2(time*.02,-time*.015));
  // What stands behind the water is mirrored in it; otherwise it shows the sky.
  vec3 sky=mix(mix(vec3(.035,.13,.21),vec3(.34,.50,.60),smoothstep(.35,.75,haze)),mix(vec3(.010,.022,.070),vec3(.06,.10,.22),smoothstep(.4,.8,haze)),dusk),back=sky;
  for(int i=1;i<20;i++){float t=float(i)*4.6;vec2 u=(vec2(p.x+n.x*t*.55,p.y-2.*K*t+n.y*t*.5)*zoom+org)/full;if(u.y<0.)break;float up=high(u);if(up>t-3.&&up<t+26.){back=mix(shown(u)*.85,sky,.12);break;}}
  float glint=pow(max(0.,dot(n,normalize(SUN+vec3(0,.62,.78)))),260.)*step(.5,texture(E,uv).a);
  float spark=smoothstep(.62,.92,vn(p*vec2(.11,.42)+vec2(time*.7,-time*.5))*vn(p*vec2(.05,.16)-time*.3)*1.5)*(.3+.7*haze);
  vec3 w=a*l*.40+back*(.34+.5*smoothstep(-.12,.25,n.y))+mix(vec3(1.5,1.25,.9),vec3(.35,.45,.7),dusk)*(glint*1.2+spark*.42*texture(E,uv).a)+max(vec3(0),l-mix(vec3(1.9),vec3(.35),dusk))*.10;
  return mix(c,w,s.wet);}
`;
  code.lit=[plain,head+out1+lit+`in vec2 uv;void main(){o=vec4(min(scene(uv),vec3(14)),1);}`];
  code.last=[`#version 300 es
const vec2 P[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));out vec2 uv;void main(){vec2 p=P[gl_VertexID];uv=vec2(p.x,-p.y)*.5+.5;gl_Position=vec4(p,0,1);}`,head+out1+lit+`in vec2 uv;
vec3 film(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec4 f=texture(F,uv);float k=smoothstep(.015,.22,f.a);vec3 c=k>.995?f.rgb:mix(scene(uv),f.rgb,k);
  c+=texture(B,uv).rgb*mix(.34,.62,dusk);
  // Shafts of light through the clouds, and dust that drifts in them.
  vec2 p=land(uv),q=uv*vec2(full.x/full.y,1.);float s=q.x*.80-q.y*.60+org.x/full.y*.12,ray=smoothstep(.42,.86,vn(vec2(s*3.4+time*.022,1.7))*.62+vn(vec2(s*9.5-time*.034,5.1))*.38)*(1.-smoothstep(.05,1.05,q.y*.8+q.x*.18));
  c+=mix(vec3(.40,.31,.17),vec3(.050,.085,.18),dusk)*ray*.85;
  float dust=0.;for(int i=0;i<2;i++){float g=i==0?118.:67.;vec2 m=p/g+vec2(time*(.05+.03*float(i)),-time*.045),id=floor(m),r=fract(m)-.5;float v=hash(id+float(i)*17.);if(v>.55){vec2 o2=vec2(hash(id+3.),hash(id+9.))*.7-.35;float d=length(r-o2)*g;dust+=smoothstep(3.4-float(i),.3,d)*(.35+.65*sin(time*(.6+v)+v*40.)*.5+.3);}}
  c+=dust*mix(vec3(.55,.45,.26),vec3(.20,.36,.55),dusk)*(.35+ray)*.55;
  c=film(c*mix(1.08,1.22,dusk));c=sqrt(c);
  float m=dot(c,vec3(.3,.59,.11));c=mix(vec3(m),c,1.12);c+=mix(vec3(-.012,.0,.022),vec3(.016,.006,-.016),smoothstep(.15,.75,m));
  vec2 v=uv-.5;c*=1.-smoothstep(.26,.82,length(v*vec2(1.,.92)))*.52;
  c+=(hash(gl_FragCoord.xy+fract(time))-.5)/255.;o=vec4(c,1);}`];

  function build([v,f]){
    const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||"link");
    const u={};for(let n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)-1;n>=0;n--){const i=gl.getActiveUniform(p,n);u[i.name]=gl.getUniformLocation(p,i.name)}return {p,u};
  }
  function wake(){
    canvas=document.createElement("canvas");gl=canvas.getContext("webgl2",{alpha:false,antialias:false,depth:false,failIfMajorPerformanceCaveat:true,powerPreference:"high-performance"});
    if(!gl||!gl.getExtension("EXT_color_buffer_float")&&!gl.getExtension("EXT_color_buffer_half_float"))throw Error("no float targets");
    canvas.addEventListener("webglcontextlost",e=>{if(e.target!==canvas)return;if(++losses>2)broken=true;sleep()});
    for(const k in code)progs[k]=build(code[k]);
    quad=gl.createVertexArray();lamps=gl.createVertexArray();gl.bindVertexArray(lamps);gl.bindBuffer(gl.ARRAY_BUFFER,lampAt=gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,MOST*32,gl.DYNAMIC_DRAW);lampData=new Float32Array(MOST*8);
    for(const n of [0,1]){gl.enableVertexAttribArray(n);gl.vertexAttribPointer(n,4,gl.FLOAT,false,32,n*16);gl.vertexAttribDivisor(n,1)}
    shape=document.createElement("canvas");deep=shape.getContext("2d",{alpha:false});
  }
  const sheet=(W,H,float)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    if(!float)return {t,W,H};gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,W,H,0,gl.RGBA,gl.HALF_FLOAT,null);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("target");return {t,f,W,H}};
  const toss=s=>{if(!s)return;gl.deleteTexture(s.t);if(s.f)gl.deleteFramebuffer(s.f)};
  function size(a,b){
    W=canvas.width=a;V=canvas.height=b;w=shape.width=Math.ceil(a/2);h=shape.height=Math.ceil(b/2);for(const k in tex)toss(tex[k]);blooms.forEach(toss);
    tex={A:sheet(W,V),D:sheet(w,h),E:sheet(w,h,1),S:sheet(w,h,1),F:sheet(w,h,1)};blooms=[];for(let n=1,x=w,y=h;n<7&&Math.min(x,y)>8;n++){x=Math.ceil(x/2);y=Math.ceil(y/2);blooms.push(sheet(x,y,1))}
  }
  // Before the match is drawn: the canvas for the shapes, cleared to flat ground. Null where this machine cannot do it.
  function begin(a,b){
    if(broken)return null;
    try{if(!gl)wake();if(gl.isContextLost()){sleep();return null}if(a!==W||b!==V)size(a,b)}catch(e){fail(e);return null}
    deep.setTransform(1,0,0,1,0,0);deep.globalAlpha=1;deep.globalCompositeOperation="source-over";deep.fillStyle="rgb(128,128,0)";deep.fillRect(0,0,w,h);return deep;
  }
  const fail=e=>{console.info("最大の光は使えません: "+(e?.message||e));sleep();broken=true};
  function use(k,to,binds,more={}){
    const {p,u}=progs[k];gl.useProgram(p);gl.bindFramebuffer(gl.FRAMEBUFFER,to?.f||null);gl.viewport(0,0,to?.W||W,to?.H||V);let n=0;
    for(const [name,t] of Object.entries(binds))if(u[name]){gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t.t);gl.uniform1i(u[name],n++)}
    for(const [name,v] of Object.entries({...now,...more}))if(u[name])v.length?gl.uniform2f(u[name],...v):gl.uniform1f(u[name],v);
  }
  let now={};const inks=new Map(),ink=c=>{let v=inks.get(c);if(!v){const n=parseInt(c.slice(1,7),16);inks.set(c,v=[n>>16,n>>8&255,n&255].map(x=>(x/255)**2))}return v};
  // lights: [x, y, radius, colour, strength] in the dots of the map. sharp: something is being placed, so all of it stays in focus.
  function paint(g,{ox,oy,z,time,dusk,lights,sharp}){
    try{
      const t=performance.now(),dt=Math.min(.1,(t-was)/1000);was=t;focus+=((sharp?0:1)-focus)*(1-Math.exp(-dt*7));
      gl.disable(gl.BLEND);gl.activeTexture(gl.TEXTURE0);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
      for(const [k,c] of [["A",g.canvas],["D",shape]]){gl.bindTexture(gl.TEXTURE_2D,tex[k].t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c)}
      now={full:[W,V],half_:[w,h],org:[ox,oy],zoom:z,time:time%3600,dusk,dof:focus};
      const tri=()=>gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindVertexArray(quad);use("sun",tex.E,{D:tex.D});tri();
      let n=0;const x0=-ox/z,y0=-oy/z,x1=(W-ox)/z,y1=(V-oy)/z,list=lights.length>MOST?[...lights].sort((a,b)=>b[2]*b[4]-a[2]*a[4]):lights;
      for(const [x,y,r0,c,a] of list){const r=r0*1.7;if(n>=MOST||a<=0||x+r<x0||x-r>x1||y+r<y0||y-r>y1)continue;const v=ink(c),k=Math.min(1.2,a)*(.24+1.15*dusk);lampData.set([x,y,r,Math.min(60,18+r0*.16),v[0]*k,v[1]*k,v[2]*k,r0>=84?1:0],n*8);n++}
      if(n){gl.bindVertexArray(lamps);gl.bindBuffer(gl.ARRAY_BUFFER,lampAt);gl.bufferSubData(gl.ARRAY_BUFFER,0,lampData,0,n*8);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);use("lamp",tex.E,{D:tex.D});gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.disable(gl.BLEND);gl.bindVertexArray(quad)}
      use("lit",tex.S,{A:tex.A,D:tex.D,E:tex.E});tri();
      let from=tex.S;blooms.forEach((b,i)=>{use("glow",b,{S:from},{px:[1/from.W,1/from.H],first:i?0:1});tri();from=b});
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=blooms.length-1;i>0;i--){use("rise",blooms[i-1],{S:blooms[i]},{px:[1/blooms[i].W,1/blooms[i].H],gain:.72});tri()}gl.disable(gl.BLEND);
      use("blur",tex.F,{S:tex.S});tri();
      use("last",null,{A:tex.A,D:tex.D,E:tex.E,F:tex.F,B:blooms[0]});tri();
      if(gl.isContextLost()){sleep();return false}
      g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation="copy";g.drawImage(canvas,0,0);g.globalCompositeOperation="source-over";return true;
    }catch(e){fail(e);return false}
  }
  // Gives the memory of the graphics card back.
  function sleep(){if(gl&&!gl.isContextLost()){for(const k in tex)toss(tex[k]);blooms.forEach(toss);gl.getExtension("WEBGL_lose_context")?.loseContext()}if(shape)shape.width=shape.height=0;gl=canvas=shape=deep=null;progs={};tex={};blooms=[];W=V=0}
  // A machine that cannot keep up goes without, until 最大 is chosen again.
  const rest=()=>{sleep();broken=true},retry=()=>{broken=false;losses=0};
  return {begin,paint,sleep,rest,retry,get on(){return !!gl&&!broken}};
})();
