"use strict";
// 工区対抗戦「最大」画質の光。HD-2Dのように、ドット絵に立体の影と、水の映りこみを重ねる。光は絵を見せるためのもので、絵より目立たせない。
// The match is drawn on its canvas as before (A). Beside it siege-art.js draws the shape of everything (D): which way each dot
// faces and how high it stands. From the two, this file works out the light, and puts the finished picture back on the canvas.
const siegeLux=(()=>{
  const K=.8,MOST=200,PAD=240;// PAD: dots beyond the left and the top edge, so that what stands just outside still throws its shadow in
  // K: how much height lifts a dot on the screen, as in forge.cpp
  let gl=null,canvas=null,shape=null,deep=null,haze=null,puffs=null,broken=false,W=0,V=0,w=0,h=0,progs={},tex={},blooms=[],quad=null,lamps=null,lampData=null,lampAt=null,losses=0;
  const head=`#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D A,D,E,S,B,F,C;uniform vec2 full,half_,org,map;uniform float zoom,time,dusk,warm,kind,cover;uniform vec3 SUN,sunC,skyC;const float PAD=240.;
vec2 deep(vec2 uv){return (uv*full+PAD)/(full+PAD);}
const float K=.8;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}
// Which way a dot faces, its height, and whether it is water.
struct Spot{vec3 n;float z;float wet;};
Spot spot(vec2 uv){vec4 d=texture(D,deep(uv));Spot s;s.wet=1.-smoothstep(.12,.42,d.r+d.g);vec2 n=(d.rg*255.-128.)/127.;s.z=d.b*255.*(1.-s.wet);n*=1.-s.wet;s.n=normalize(vec3(n,sqrt(max(.02,1.-dot(n,n)))));return s;}
float high(vec2 uv){vec4 d=texture(D,deep(uv));return d.b*255.*step(.3,d.r+d.g);}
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
      for(int i=0;i<26;i++){float k=float(i)+.35+j*.9,t=(3.2*k+.24*k*k)*max(1.,.60/SUN.z);vec3 q=P+SUN*t;if(q.z>235.)break;vec2 u=(vec2(q.x,q.y-K*q.z)*zoom+org)/full;if(u.x*full.x<-PAD||u.y*full.y<-PAD||u.x>1.||u.y>1.)break;float up=high(u)-q.z;shade=max(shade,smoothstep(1.,6.,up)*(1.-smoothstep(70.,110.,up)));if(shade>.98)break;}
      float ao=0.;for(int i=0;i<8;i++){float a=float(i)*.785+j*.6;for(float r=9.;r<30.;r+=17.){vec2 u=uv+vec2(cos(a),sin(a)*.8)*r*zoom/full;ao+=clamp((high(u)-s.z-5.)/46.,0.,1.);}}ao=1.-min(.62,ao*.085);
      float wrap=clamp((dot(s.n,SUN)+.42)/(SUN.z+.42),0.,1.22);
      float fill=.82+.38*max(0.,s.n.y)+.10*s.n.z;
      o=vec4(skyC*fill*ao+sunC*wrap*(1.-shade*(.9-.22*warm))*mix(1.,ao,.4),1.-shade);}`],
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
    glow:[plain,head+out1+`in vec2 uv;uniform vec2 px;uniform float first;void main(){vec3 c=vec3(0);float n=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){float k=float((2-abs(x))*(2-abs(y)));vec3 v=texture(S,uv+vec2(x,y)*px).rgb;if(first>.5){float m=max(v.r,max(v.g,v.b));v*=smoothstep(1.0,2.2,m);k/=1.+m*.5;}c+=v*k;n+=k;}o=vec4(min(c/n,vec3(12)),1);}`],
    rise:[plain,head+out1+`in vec2 uv;uniform vec2 px;uniform float gain;void main(){vec3 c=vec3(0);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)c+=texture(S,uv+vec2(x,y)*px).rgb*float((2-abs(x))*(2-abs(y)));o=vec4(c/16.*gain,1);}`],
    last:""
  };
  const lit=`
vec3 paint(vec2 uv){vec3 a=texture(A,uv).rgb;return a*a;}
// Many lamps together do not burn a hole in the picture: beyond a point, more light adds less.
vec3 light(vec2 uv){vec2 e=1.4/half_;vec3 l=(texture(E,uv).rgb*2.+texture(E,uv+vec2(e.x,e.y*.4)).rgb+texture(E,uv+vec2(-e.x,-e.y*.4)).rgb+texture(E,uv+vec2(-e.x*.4,e.y)).rgb+texture(E,uv+vec2(e.x*.4,-e.y)).rgb)/6.;return l/(1.+max(0.,max(l.r,max(l.g,l.b))-mix(1.30,.95,dusk))*mix(.8,.9,dusk));}
vec3 shown(vec2 uv){vec3 a=paint(uv),l=light(uv);
  float m=dot(sqrt(a),vec3(.3,.59,.11)),top=max(a.r,max(a.g,a.b)),low=min(a.r,min(a.g,a.b)),self=smoothstep(.58,.80,m)*smoothstep(.46,.70,1.-sqrt(low/(top+.001)));
  // The grain of soil and stone catches the light from one side.
  vec2 e=1./full;float g=dot(texture(A,uv-e*1.2).rgb-texture(A,uv+e*1.2).rgb,vec3(.33));
  return a*l*(1.-clamp(g,-.3,.3)*.9)+a*self*mix(.16,1.0,dusk);}
vec3 scene(vec2 uv){Spot s=spot(uv);vec2 p=land(uv);
  if(s.wet<.02){
    // Gusts run over the grass.
    if(kind<.5&&s.z<3.){vec3 a=paint(uv);float blade=smoothstep(.01,.06,a.g-a.r),gust=smoothstep(.45,.85,vn(p*vec2(.0045,.007)-vec2(time*.42,time*.12)))*blade;return shown(uv+vec2(sin(time*4.+p.x*.09+p.y*.05),0)*1.2*gust*zoom/full)*(1.+.20*gust);}
    return shown(uv);}
  vec3 c=shown(uv);vec3 n=ripple(p),a=paint(uv+n.xy*2.2*zoom/full),l=light(uv);float haze=fbm(p*.004+vec2(time*.02,-time*.015));
  // What stands behind the water is mirrored in it; otherwise it shows the sky.
  vec3 sky=mix(mix(vec3(.035,.13,.21),vec3(.34,.50,.60),smoothstep(.35,.75,haze)),mix(vec3(.010,.022,.070),vec3(.06,.10,.22),smoothstep(.4,.8,haze)),dusk)+vec3(1.05,.42,.16)*warm*(.35+.65*smoothstep(.3,.8,haze)),back=sky;
  for(int i=1;i<20;i++){float t=float(i)*4.6;vec2 u=(vec2(p.x+n.x*t*.55,p.y-2.*K*t+n.y*t*.5)*zoom+org)/full;if(u.y<0.)break;float up=high(u);if(up>t-3.&&up<t+26.){back=mix(shown(u)*.85,sky,.12);break;}}
  float glint=pow(max(0.,dot(n,normalize(SUN+vec3(0,.62,.78)))),mix(260.,90.,warm))*step(.5,texture(E,uv).a);
  float spark=smoothstep(.62,.92,vn(p*vec2(.11,.42)+vec2(time*.7,-time*.5))*vn(p*vec2(.05,.16)-time*.3)*1.5)*(.3+.7*haze);
  vec3 w=a*l*.40+back*(.34+.5*smoothstep(-.12,.25,n.y))+sunC*1.4*(glint*(.35+.3*warm)+spark*(.14+.22*warm)*texture(E,uv).a)+max(vec3(0),l-mix(vec3(1.9),vec3(.35),dusk))*.10;
  w=mix(w,w*vec3(1.55,.88,.55)+vec3(.10,.035,.0),warm*.75);return mix(c,w,s.wet);}
`;
  // Clouds: what covers the unknown, and the sea of them round the land. The sun models them like everything else.
  const clouds=`
// How high the cloud piles up here: two layers of heaped balls that drift past each other.
float puff(vec2 p){return texture(C,(p+vec2(time*13.,time*4.))/1900.).r*.62+texture(C,(p*vec2(1.,1.12)+vec2(time*7.,-time*3.)+370.)/760.).r*.38;}
float bank(vec2 uv,float r){vec2 e=r*zoom/full;return (texture(F,uv+e*vec2(.9,.3)).a+texture(F,uv+e*vec2(-.3,.9)).a+texture(F,uv-e*vec2(.9,.3)).a+texture(F,uv-e*vec2(-.3,.9)).a)*.25;}
vec3 cloudy(vec2 uv,vec3 c,out float m){
  vec2 p=land(uv);float h=puff(p);vec2 w=vec2(h-.45,texture(C,p/530.).r-.45)*zoom/full;m=bank(uv+w*70.,13.);vec2 e=min(p,map-p);float in_=min(e.x,e.y);
  // At the rim of the map the cloud inside joins the sea outside without a seam.
  if(in_<60.)m=max(m,texture(F,(clamp(p,vec2(12.),map-12.)*zoom+org)/full).a);
  m=clamp(m+(h-.47)*2.6*m*(1.-m),0.,1.);
  m=max(m,1.-smoothstep(-12.+90.*(h-.3),12.+90.*(h-.3),in_));m=max(m,smoothstep(h*.9,h*.9+.3,cover*1.05));vec2 s=normalize(SUN.xy);
  // The bank throws its shadow on the land beside it.
  c*=1.-.40*smoothstep(.1,.95,bank(uv+s*52.*zoom/full+w*150.,30.))*(1.-m);if(m<.004)return c;
  float fine=texture(C,(p+vec2(time*16.,time*5.))/330.).r;h+=(fine-.4)*.20;float lit=clamp(.50+(fine-texture(C,(p+s*7.+vec2(time*16.,time*5.))/330.).r)*.7+(h-puff(p+s*16.))*2.6+(h-puff(p+s*80.))*2.3,0.,1.3);
  // Through the gaps, far below, a second sea that moves less.
  vec2 o=(.5*full-org)/zoom,f=(p-o)*1.7+o*.55+400.;float low=puff(f),gap=1.-smoothstep(.26,.50,h);
  vec3 near=skyC*(.42+.62*h)+sunC*lit*(.10+.62*h),far=(skyC*.55+sunC*.12)*(.35+.6*low);
  return mix(c,mix(near,far,gap*.75)*.66,m);}
`;
  // Baked once: balls of many sizes heaped on each other. Its edges meet.
  code.bake=[plain,`#version 300 es
precision highp float;in vec2 uv;out vec4 o;
vec2 h2(vec2 p){p=fract(p*vec2(.1031,.1030)+.013);p+=dot(p,p.yx+33.33);return fract((p.xx+p.yy*vec2(1.,1.7))*vec2(p.y,p.x+.31)*7.3);}
float balls(vec2 p,float n){vec2 i=floor(p*n),f=fract(p*n);float v=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),k=h2(mod(i+g,n)+n*3.),d=g+k-f;v=max(v,(1.-dot(d,d)*1.15)*(.62+.38*k.x));}return max(v,0.);}
void main(){vec2 w=.018*vec2(sin(uv.y*18.85),cos(uv.x*12.57)),p=uv+w;float a=balls(p,4.),b=balls(p+.31,9.),c=balls(p+.17,19.),d=balls(p+.53,38.);o=vec4(a*.46+b*.29+c*.16+d*.09,0,0,1);}`];
  code.lit=[plain,head+out1+lit+`in vec2 uv;void main(){o=vec4(min(scene(uv),vec3(14)),1);}`];
  code.last=[`#version 300 es
const vec2 P[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));out vec2 uv;void main(){vec2 p=P[gl_VertexID];uv=vec2(p.x,-p.y)*.5+.5;gl_Position=vec4(p,0,1);}`,head+out1+lit+clouds+`in vec2 uv;
// Up to .7 a colour stays as painted; only what is brighter is eased in below white.
vec3 film(vec3 x){vec3 y=max(vec3(0),x-.7);return min(x,vec3(.7))+.3*y/(y+.3);}
void main(){
  float m0;
  vec3 c=scene(uv);
  // A little more edge where the art is finer than the screen.
  vec2 e=1./full;vec3 m4=(paint(uv+vec2(e.x,0))+paint(uv-vec2(e.x,0))+paint(uv+vec2(0,e.y))+paint(uv-vec2(0,e.y)))*.25,here=paint(uv);float g4=dot(here-m4,vec3(.33))/(dot(here,vec3(.33))+.06);c*=1.+clamp(g4,-.35,.35)*.42;
  c=cloudy(uv,c,m0);c+=texture(B,uv).rgb*mix(.06,.20,dusk)*(1.-.85*m0);
  c=sqrt(film(c));float m=dot(c,vec3(.3,.59,.11));c=mix(vec3(m),c,1.06);
  // The light is that of the place, never of the screen: no darker corners, no brighter middle.
  c+=(hash(gl_FragCoord.xy+fract(time))-.5)/255.;o=vec4(c,1);}`];
  // What the wind carries: petals over the meadow, snow, sparks over the red soil, and fireflies at night. They stay with the land and take its light.
  const TILE=[1500,900],EACH=96;
  code.mote=[head.replace("uniform sampler2D","uniform vec2 from,tiles;uniform sampler2D")+`out vec2 q;flat out vec4 tint;flat out float glow;
void main(){
  int each=${EACH},k=gl_InstanceID%each,t=gl_InstanceID/each;vec2 T=vec2(${TILE}.),cell=from+vec2(t%int(tiles.x),t/int(tiles.x));float n=float(k);
  vec4 r=vec4(hash(vec2(n,1.7)),hash(vec2(n,5.3)),hash(vec2(n,9.1)),hash(vec2(n,13.9)));bool night=k%3==0&&kind!=1.;
  vec2 wind=kind==1.?vec2(26.+20.*r.z,44.+26.*r.w):vec2(38.+34.*r.z,9.+12.*r.w);if(night)wind=vec2(6.*(r.z-.5),kind==2.?-16.-10.*r.w:-4.*r.w);
  vec2 p=T*r.xy+wind*time+vec2(sin(time*(.5+r.z)+r.w*6.)*26.,cos(time*(.7+r.w)+r.z*6.)*12.),age=fract(p/T);p=T*(cell+age);
  float up=30.+90.*r.w,size=night?2.6+r.z*1.6:kind==1.?1.9+2.8*r.z:kind==2.?1.9+1.7*r.z:3.4+2.6*r.z,turn=time*(1.+2.*r.w)+r.x*6.28;
  vec2 g=(p*zoom+org)/full,u=g+(g-.5)*up/900.;vec3 l=textureLod(E,clamp(g,0.,1.),0.).rgb;
  float ends=smoothstep(0.,.05,age.x)*smoothstep(0.,.05,1.-age.x)*smoothstep(0.,.05,age.y)*smoothstep(0.,.05,1.-age.y);
  if(night){float on=smoothstep(.15,.9,sin(time*(1.1+r.z)+r.x*40.))*smoothstep(.45,.9,dusk);tint=vec4(kind==2.?vec3(1.,.52,.22):vec3(.86,1.,.42),on*ends);glow=1.;size*=3.2;}
  else{vec3 c=kind==1.?vec3(.95,.97,1.):kind==2.?vec3(.95,.78,.52):(k%4==1?vec3(.62,.78,.34):vec3(1.,.74,.80));tint=vec4(sqrt(min(c*c*(l+.12),vec3(1))),(kind==1.?.85:.9)*ends);glow=0.;}
  if(any(lessThan(p,vec2(0)))||any(greaterThan(p,map)))tint.a=0.;
  q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec2 d=q*max(size,1.1/zoom);if(glow<.5&&kind!=1.){d.y*=.35+.55*abs(sin(turn*1.3));float s=sin(turn),c=cos(turn);d=mat2(c,s,-s,c)*d;}
  u+=d*zoom/full;gl_Position=vec4(u.x*2.-1.,1.-u.y*2.,0,1);
}`,`#version 300 es
precision highp float;in vec2 q;flat in vec4 tint;flat in float glow;out vec4 o;void main(){float l=length(q);float a=glow>.5?smoothstep(.34,.18,l)+.34*pow(max(0.,1.-l),2.):smoothstep(1.,.75,l);if(a*tint.a<.004)discard;o=vec4(mix(tint.rgb,vec3(1,1,.9),glow*smoothstep(.3,.1,l)*.6),a*tint.a);}`];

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
    puffs=sheet(512,512,1);gl.bindTexture(gl.TEXTURE_2D,puffs.t);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.REPEAT);gl.bindVertexArray(quad);gl.disable(gl.BLEND);use("bake",puffs,{});gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindTexture(gl.TEXTURE_2D,puffs.t);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    shape=document.createElement("canvas");deep=shape.getContext("2d",{alpha:false});haze=document.createElement("canvas");deep.fog=haze.getContext("2d");
  }
  const sheet=(W,H,float)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    if(!float)return {t,W,H};gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,W,H,0,gl.RGBA,gl.HALF_FLOAT,null);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("target");return {t,f,W,H}};
  const toss=s=>{if(!s)return;gl.deleteTexture(s.t);if(s.f)gl.deleteFramebuffer(s.f)};
  function size(a,b){
    W=canvas.width=a;V=canvas.height=b;w=Math.ceil(a/2);h=Math.ceil(b/2);shape.width=w+PAD/2;shape.height=h+PAD/2;deep.pad=PAD/2;haze.width=Math.ceil(a/4);haze.height=Math.ceil(b/4);for(const k in tex)toss(tex[k]);blooms.forEach(toss);
    tex={A:sheet(W,V),D:sheet(w,h),F:sheet(haze.width,haze.height),E:sheet(w,h,1),S:sheet(w,h,1)};blooms=[];for(let n=1,x=w,y=h;n<7&&Math.min(x,y)>8;n++){x=Math.ceil(x/2);y=Math.ceil(y/2);blooms.push(sheet(x,y,1))}
  }
  // Before the match is drawn: the canvas for the shapes, cleared to flat ground. Null where this machine cannot do it.
  function begin(a,b){
    if(broken)return null;
    try{if(!gl)wake();if(gl.isContextLost()){sleep();return null}if(a!==W||b!==V)size(a,b)}catch(e){fail(e);return null}
    deep.setTransform(1,0,0,1,0,0);deep.globalAlpha=1;deep.globalCompositeOperation="source-over";deep.fillStyle="rgb(128,128,0)";deep.fillRect(0,0,shape.width,shape.height);deep.fog.setTransform(1,0,0,1,0,0);deep.fog.clearRect(0,0,haze.width,haze.height);return deep;
  }
  const fail=e=>{console.info("最大の光は使えません: "+(e?.message||e));sleep();broken=true};
  function use(k,to,binds,more={}){
    const {p,u}=progs[k];gl.useProgram(p);gl.bindFramebuffer(gl.FRAMEBUFFER,to?.f||null);gl.viewport(0,0,to?.W||W,to?.H||V);let n=0;
    for(const [name,t] of Object.entries(binds))if(u[name]){gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t.t);gl.uniform1i(u[name],n++)}
    for(const [name,v] of Object.entries({...now,...more}))if(u[name])v.length?gl["uniform"+v.length+"f"](u[name],...v):gl.uniform1f(u[name],v);
  }
  // ---- The sky -----------------------------------------------------------
  // [where the light comes from, its colour, the colour of the shade, how golden, how dark]. It always comes from the left or from behind, as the art is painted.
  const skies={
    dawn:[[-.86,-.14,.47],[1.28,.80,.58],[.33,.34,.50],.65,.30],
    day:[[-.66,-.32,.68],[1.06,.90,.64],[.34,.40,.53],0,0],
    late:[[-.50,-.58,.64],[1.12,.88,.56],[.33,.38,.52],.1,0],
    gold:[[-.60,-.60,.53],[1.42,.80,.36],[.31,.30,.46],.7,.08],
    set:[[-.72,-.52,.46],[1.46,.56,.28],[.27,.22,.42],1,.34],
    blue:[[-.72,-.44,.53],[.20,.14,.30],[.17,.17,.36],.35,.75],
    moon:[[-.74,-.26,.62],[.31,.43,.72],[.085,.115,.21],0,1],
    high:[[-.42,-.60,.68],[.33,.45,.74],[.085,.115,.21],0,1],
    first:[[-.86,-.14,.47],[.30,.26,.42],[.20,.20,.38],.3,.62]
  };
  const mixed=(a,b,k)=>typeof a==="number"?a+(b-a)*k:a.map((v,i)=>mixed(v,b[i],k)),ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
  // gone and left: seconds since the day or night began, and until it ends.
  function skyAt(night,gone,left){
    const part=ease(gone/Math.max(1,gone+left)),{dawn,day,late,gold,set,blue,moon,high,first}=skies;
    if(!night){if(!isFinite(left))return day;let v=mixed(day,late,part);if(gone<6)v=mixed(dawn,v,ease(gone/6));if(left<11)v=left>5?mixed(v,gold,ease((11-left)/6)):mixed(gold,set,ease((5-left)/5));return v}
    let v=mixed(moon,high,part);if(gone<5.5)v=gone<2.5?mixed(set,blue,ease(gone/2.5)):mixed(blue,v,ease((gone-2.5)/3));if(left<4.5)v=left>1.5?mixed(v,first,ease((4.5-left)/3)):mixed(first,dawn,ease((1.5-left)/1.5));return v;
  }
  let sky=null,skyTime=0;
  // The light never jumps, even when a night is called early.
  function heaven(time,want){const dt=time-skyTime;skyTime=time;sky=!sky||dt<=0||dt>1?want:mixed(sky,want,1-Math.exp(-dt*3));const d=sky[0],l=Math.hypot(...d);return {SUN:d.map(v=>v/l),sunC:sky[1],skyC:sky[2],warm:sky[3],dusk:sky[4]}}
  let now={};const inks=new Map(),ink=c=>{let v=inks.get(c);if(!v){const n=parseInt(c.slice(1,7),16);inks.set(c,v=[n>>16,n>>8&255,n&255].map(x=>(x/255)**2))}return v};
  // lights: [x, y, radius, colour, strength] in the dots of the map.
  function paint(g,{ox,oy,z,time,night,gone,left,kind,map,cover=0,lights}){
    try{
      gl.disable(gl.BLEND);gl.activeTexture(gl.TEXTURE0);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
      for(const [k,c] of [["A",g.canvas],["D",shape],["F",haze]]){gl.bindTexture(gl.TEXTURE_2D,tex[k].t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c)}
      now={full:[W,V],half_:[w,h],org:[ox,oy],zoom:z,time:time%3600,kind,map,cover,...heaven(time,skyAt(night,gone,left))};const dusk=now.dusk;
      const tri=()=>gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindVertexArray(quad);use("sun",tex.E,{D:tex.D});tri();
      let n=0;const x0=-ox/z,y0=-oy/z,x1=(W-ox)/z,y1=(V-oy)/z,list=lights.length>MOST?[...lights].sort((a,b)=>b[2]*b[4]-a[2]*a[4]):lights;
      for(const [x,y,r0,c,a] of list){const r=r0*1.7;if(n>=MOST||a<=0||x+r<x0||x-r>x1||y+r<y0||y-r>y1)continue;const v=ink(c).map((q,i,l)=>q*.86+.14*(l[0]*.3+l[1]*.59+l[2]*.11)),k=Math.min(1.2,a)*(.22+1.30*ease(dusk*1.7-.7*((x*.37+y*.61)%97/97)));lampData.set([x,y,r,Math.min(60,18+r0*.16),v[0]*k,v[1]*k,v[2]*k,r0>=84?1:0],n*8);n++}
      if(n){gl.bindVertexArray(lamps);gl.bindBuffer(gl.ARRAY_BUFFER,lampAt);gl.bufferSubData(gl.ARRAY_BUFFER,0,lampData,0,n*8);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);use("lamp",tex.E,{D:tex.D});gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.disable(gl.BLEND);gl.bindVertexArray(quad)}
      use("lit",tex.S,{A:tex.A,D:tex.D,E:tex.E});tri();
      let from=tex.S;blooms.forEach((b,i)=>{use("glow",b,{S:from},{px:[1/from.W,1/from.H],first:i?0:1});tri();from=b});
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=blooms.length-1;i>0;i--){use("rise",blooms[i-1],{S:blooms[i]},{px:[1/blooms[i].W,1/blooms[i].H],gain:.72});tri()}gl.disable(gl.BLEND);
      use("last",null,{A:tex.A,D:tex.D,E:tex.E,B:blooms[0],F:tex.F,C:puffs});tri();
      if(z>=.4&&cover<.5){const [a,b]=TILE,from=[Math.floor(x0/a),Math.floor(y0/b)],tiles=[Math.floor(x1/a)-from[0]+1,Math.floor(y1/b)-from[1]+1];gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);use("mote",null,{E:tex.E},{from,tiles});gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,EACH*Math.min(16,tiles[0]*tiles[1]));gl.disable(gl.BLEND)}
      if(gl.isContextLost()){sleep();return false}
      g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation="copy";g.drawImage(canvas,0,0);g.globalCompositeOperation="source-over";return true;
    }catch(e){fail(e);return false}
  }
  // Gives the memory of the graphics card back.
  function sleep(){if(gl&&!gl.isContextLost()){for(const k in tex)toss(tex[k]);blooms.forEach(toss);gl.getExtension("WEBGL_lose_context")?.loseContext()}if(shape)shape.width=shape.height=haze.width=haze.height=0;gl=canvas=shape=deep=haze=puffs=null;progs={};tex={};blooms=[];W=V=0}
  // A machine that cannot keep up goes without, until 最大 is chosen again.
  const rest=()=>{sleep();broken=true},retry=()=>{broken=false;losses=0};
  return {begin,paint,sleep,rest,retry,get works(){return !broken},get on(){return !!gl&&!broken}};
})();
