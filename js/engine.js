/* Bộ xử lý ảnh WebGL2.
   Thứ tự: ảnh gốc -> làm mịn (guided filter) -> da/răng/môi/trang điểm -> nắn hình + màu ảnh.
   Mọi texture nguồn dùng quy ước v = 0 là hàng trên cùng. */
(function () {
'use strict';

const VS = `#version 300 es
in vec2 p; out vec2 uv; uniform float uFlip;
void main(){ uv = p*.5+.5; if(uFlip>.5) uv.y = 1.-uv.y; gl_Position = vec4(p,0,1); }`;

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D;
in vec2 uv; out vec4 o;
float lum(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
`;

const FS_STAT = HEAD + `uniform sampler2D uSrc;
void main(){ vec3 c = texture(uSrc,uv).rgb; float l=lum(c); o = vec4(c, l*l); }`;

const FS_BLUR = HEAD + `uniform sampler2D uSrc; uniform vec2 uDir;
void main(){ vec4 s=vec4(0); float n=0.;
  for(int i=-10;i<=10;i++){ float w=exp(-float(i*i)/32.); s+=texture(uSrc,uv+uDir*float(i))*w; n+=w; }
  o=s/n; }`;

const FS_AB = HEAD + `uniform sampler2D uSrc; uniform float uEps;
void main(){ vec4 m=texture(uSrc,uv); float l=lum(m.rgb); float v=max(m.a-l*l,0.); float e=uEps*clamp(l/.65,.35,1.); float a=v/(v+e); o=vec4(m.rgb*(1.-a), a); }`;

const PERSON = `// mặt nạ người (kênh G, độ phân giải thấp) bám theo mép thật của ảnh nhờ so màu với điểm lân cận
float person(vec2 q){
  float lod=max(0.,log2(1./(uSegPx.x*float(textureSize(uSrc,0).x)))*-1.), s=0., n=1e-4; vec3 c=textureLod(uSrc,q,max(0.,lod-2.)).rgb;
  for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){ vec2 p=q+vec2(x,y)*uSegPx; vec3 d=textureLod(uSrc,p,lod).rgb-c;
    float w=exp(-dot(d,d)*60.-float(x*x+y*y)*.18); s+=texture(uSeg,p).g*w; n+=w; }
  // chặn vật mảnh cùng màu (dây, lưới) dính vào viền người
  return smoothstep(.3,.7,s/n)*smoothstep(.2,.5,texture(uSeg,q).g);
}
`;

const MATTE = `// tách mép mịn (sợi tóc): tìm màu bên trong mF và bên ngoài mB quanh đó rồi xem điểm này nghiêng về bên nào
vec3 mF,mB; float mBand,mSoft,mOld; // mOld: điểm này trùng màu với một chỗ chắc chắn là nền ở gần
float matte(sampler2D m,int ch,vec2 q,float lodK){
  vec2 px=1./vec2(textureSize(m,0)); float seg=px.x*float(textureSize(uSrc,0).x), lod=max(0.,log2(seg)-1.);
  vec3 c=textureLod(uSrc,q,max(0.,lodK)).rgb, c2=textureLod(uSrc,q,max(0.,lod-1.)).rgb; float a0=texture(m,q)[ch], s=0., n=1e-4, nf=1e-5, nb=1e-5, av=a0; mOld=0.; vec3 F=c*1e-5, B=c*1e-5;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 p=q+vec2(x,y)*px*1.3; vec3 d=textureLod(uSrc,p,lod).rgb-c2; float w=exp(-dot(d,d)*60.-float(x*x+y*y)*.3); s+=texture(m,p)[ch]*w; n+=w; }
  for(int i=0;i<36;i++){ float t=float(i)*2.4, r=sqrt((float(i)+.5)/36.); vec2 p=q+vec2(cos(t),sin(t))*r*10.*px; vec3 z=textureLod(uSrc,p,lod).rgb; float v=texture(m,p)[ch]; av+=v;
    float f=smoothstep(.75,.97,v)*(1.2-r), b=(1.-smoothstep(.03,.25,v))*(1.2-r); F+=z*f; nf+=f; B+=z*b; nb+=b; vec3 e=z-c; mOld=max(mOld,b*exp(-dot(e,e)*160.)); }
  mF=F/nf; mB=B/nb; mSoft=av/37.; vec3 d=mF-mB; float bil=smoothstep(.25,.75,s/n), a=clamp(dot(c-mB,d)/max(dot(d,d),1e-4),0.,1.);
  vec3 off=c-mix(mB,mF,a); float sure=smoothstep(.08,.28,length(d))*smoothstep(.1,.8,min(nf,nb))*exp(-dot(off,off)*30.);
  // khe hở giữa các lọn tóc sát mép: màu nền lộ rõ thì vẫn coi là nền
  float gap=smoothstep(.45,.85,sure)*(1.-smoothstep(.86,.97,mSoft));
  mBand=smoothstep(.02,.12,mSoft)*max(1.-smoothstep(.93,.995,a0),gap);
  // kênh 0 (tóc): nhận thêm sợi bay ngoài mặt nạ vì chỉ đổi màu, không cắt ghép
  float top=smoothstep(.01,.3,a0); if(ch==0) top=max(top,smoothstep(.04,.25,mSoft));
  return mix(bil,clamp(a,smoothstep(.75,1.,a0)*(1.-gap),top),sure*mBand);
}
`;
const BACK = `uniform sampler2D uNew; uniform int uNewK; uniform vec3 uC1,uC2; uniform vec2 uFit; uniform float uKs[6],uKo[6];
// nền thay vào: 1 một màu, 2 chuyển màu dọc, 3 chuyển màu toả tròn, 4 ảnh riêng
vec3 newBack(vec2 q){
  // ảnh riêng đặt theo ảnh kết quả, để kéo cao hay dài chân không làm méo nền
  if(uNewK==4){ float y=q.y; for(int i=0;i<5;i++) if(q.y>=uKs[i]&&uKs[i+1]>uKs[i]) y=uKo[i]+(q.y-uKs[i])*(uKo[i+1]-uKo[i])/(uKs[i+1]-uKs[i]); return texture(uNew,(vec2(q.x,y)-.5)*uFit+.5).rgb; }
  float t=uNewK==2?smoothstep(0.,1.,q.y):uNewK==3?smoothstep(.05,.85,length(q-vec2(.5,.42))):0.;
  return mix(uC1,uC2,t)+(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/255.*step(.5,float(uNewK-1));
}
`;

/* ---------- mờ hậu cảnh ----------
   gom nền (bỏ phần người để không loang màu) -> làm nhoè theo hình khẩu độ -> ghép lại sau lưng người */
const SHAPE = `
uniform int bgShape;
// <= 1 là nằm trong hình: 2 lục giác, 3 trái tim, 4 ngôi sao, còn lại tròn
float shp(vec2 p,int k){
  if(k==2){ vec2 a=abs(p); return max(a.x*.866+a.y*.5,a.y)/.88; }
  if(k==3){ p*=1.12; p.y=-p.y+.16; float y=1.2*p.y-sqrt(abs(p.x))*.8; return sqrt(p.x*p.x+y*y); }
  if(k==4){ float a=atan(p.x,-p.y), m=abs(mod(a,1.25664)-.62832), l=length(p); return l*dot(vec2(cos(m),sin(m)),vec2(.588,-.359))/.2646; }
  if(k==8){ p*=1.1; float y=-p.y; return max(abs(y),abs(p.x)/max(.02,.98*sqrt(max(0.,1.-y*y))*(1.-y)*.62)); }
  return length(p);
}`;
const FOCUS = `
uniform float uPeople,uAspect,uSize; uniform vec2 uFocus; uniform int uBand;
// vùng giữ nét: người, hoặc hình tròn / dải ngang đặt trên ảnh
float keepSharp(vec2 q){ if(uPeople>.5) return person(q); vec2 d=(q-uFocus)*vec2(1.,uAspect)/min(1.,uAspect); if(uBand>0) d.x=0.; return 1.-smoothstep(.55,1.2,length(d)/uSize); }`;
const FS_BGPRE = HEAD + `
uniform sampler2D uSrc,uSeg,uRet; uniform vec2 uSegPx,uOutPx; uniform float bgHl;` + PERSON + FOCUS + BACK + `
void main(){
  vec3 c=vec3(0); float top=0.;
  if(uNewK>0){ c=newBack(uv); float a=uNewK==4?lum(textureLod(uNew,(uv-.5)*uFit+.5,6.).rgb):1.; o=vec4(c,1.)*(1.+bgHl*110.*smoothstep(.55,.95,lum(c))*smoothstep(.28,.6,lum(c)-a)); return; }
  for(int y=0;y<4;y++) for(int x=0;x<4;x++){ vec3 k=texture(uRet,uv+(vec2(x,y)-1.5)*.25*uOutPx).rgb; c+=k; top=max(top,lum(k)); }
  c/=16.; float bg=1.-keepSharp(uv);
  // nới vùng người ra một chút để tóc, viền áo không loang bóng vào nền
  if(uPeople>.5){ float m=0.; for(int i=0;i<16;i++){ float t=float(i)*.7854; m=max(m,texture(uSeg,uv+vec2(cos(t),sin(t))*uSegPx*(i<8?2.:4.)).g); } bg*=1.-smoothstep(.08,.35,m); }
  // điểm sáng nhỏ hơn hẳn xung quanh (đèn, ánh phản chiếu) nặng ký hơn để nở thành đốm
  float around=lum(textureLod(uSrc,uv,log2(float(max(textureSize(uSrc,0).x,textureSize(uSrc,0).y)))-5.).rgb);
  float w=bg*(1.+bgHl*110.*smoothstep(.55,.95,top)*smoothstep(.28,.6,top-around));
  o=vec4(c*w,w);
}`;
const FS_BOKEH = HEAD + SHAPE + `
uniform sampler2D uSrc,uRet; uniform vec2 uOutPx,uFocus; uniform float bgBlur,uGround;
void main(){
  // hướng tính theo điểm ảnh, ảnh không vuông vẫn đúng tâm
  vec2 asp=vec2(textureSize(uSrc,0)); asp/=max(asp.x,asp.y);
  float R=bgBlur*.045*float(max(textureSize(uSrc,0).x,textureSize(uSrc,0).y));
  // mặt đất dưới chân gần tiêu điểm nên mờ ít hơn
  if(uGround>0.) R*=mix(.15,1.,smoothstep(0.,.3,abs(uv.y-uGround)));
  R=max(R,.01); float lod=max(0.,log2(R*.15)); vec4 s=vec4(0);
  vec2 v=(uv-.5)*asp; float vl=length(v); vec2 rad=vl>1e-3?v/vl:vec2(1,0), tan_=vec2(-rad.y,rad.x);
  for(int i=0;i<256;i++){
    float t=sqrt((float(i)+.5)/256.), a=float(i)*2.39996; vec2 d=vec2(cos(a),sin(a))*t; float w=1.;
    if(bgShape==0) w=exp(-t*t*3.);
    else if(bgShape==5) w=.3+1.7*smoothstep(.62,.95,t);
    else if(bgShape==9){ vec2 z=(uv-uFocus)*asp; float f=(float(i)+.5)/128.-1.; d=z*f*3.2; }
    else if(bgShape==7){ d=vec2((float(i)+.5)/128.-1.,0.)*1.5; }
    else w=1.-smoothstep(.93,1.07,shp(-d,bgShape));
    if(bgShape==6){ float q=clamp(1.-vl*1.5,.22,1.); d=rad*d.x*q+tan_*d.y*1.25; }
    if(w>0.) s+=textureLod(uSrc,uv+d*R*uOutPx,lod)*w;
  }
  // sát người mà không gom được nền thì lấy nền ở xa hơn
  // ảnh nét chỉ dùng khi cả ảnh không có chút nền nào, không thì khe hẹp giữa tóc và cổ vẫn đọc rõ nền
  if(s.a<.5) s+=textureLod(uSrc,uv,6.)*.5+textureLod(uSrc,uv,7.)*.1+textureLod(uSrc,uv,8.)*.02+textureLod(uSrc,uv,10.)*.002+vec4(textureLod(uRet,uv,0.).rgb,1.)*1e-6;
  o=vec4(s.rgb/max(s.a,1e-5),1.);
}`;
const FS_BGMIX = HEAD + SHAPE + `
uniform sampler2D uSrc,uSeg,uRet,uBg; uniform vec2 uSegPx; uniform float bgBlur,bgLight,bgColor,bgBright,bgSat,bgTemp,bgDim,scAmt,scRange,scFace; uniform int scKind,uPart; uniform float bgEdge,uBase;` + PERSON + FOCUS + BACK + MATTE + `
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
// màu riêng của khung cảnh, không đụng vào người
vec3 bgTone(vec3 b){
  if(bgBright==0.&&bgSat==0.&&bgTemp==0.&&bgDim<=0.) return b;
  b=bgBright>0.?1.-pow(1.-clamp(b,0.,1.),vec3(1.+bgBright*1.3)):b*(1.+bgBright*.8);
  b*=1.+vec3(.16,.01,-.2)*bgTemp; b=mix(vec3(lum(b)),b,1.+bgSat*(bgSat>0.?.9:1.)); b=clamp(b,0.,1.);
  vec2 e=(uv-uFocus)*vec2(1.,uAspect)/max(1.,uAspect); return b*(1.-bgDim*.85*smoothstep(.1,.75,length(e)));
}
void main(){
  vec3 c=texture(uRet,uv).rgb; float k=keepSharp(uv);
  // uPart: 0 ghép luôn, 1 chỉ người (nhân sẵn alpha), 2 chỉ nền mới; tách ra để nắn người mà nền đứng yên
  if(uNewK>0&&uPart<2){ // đổi nền: tách lại mép cho sạch, bỏ màu nền cũ còn ám ở viền
    float a=matte(uSeg,1,uv,log2(float(max(textureSize(uSrc,0).x,textureSize(uSrc,0).y))/uBase)); a*=1.-smoothstep(.12,.3,mOld)*(1.-smoothstep(.35,.65,texture(uSeg,uv).g)); // hoa văn nền sát tóc, cổ áo: đừng nhầm là sợi tóc
    float w=mix(.16,.46,min(1.,bgEdge*1.6)); vec2 sp=10./vec2(textureSize(uSeg,0)); vec3 R=c*1e-4; float rn=1e-4;
    for(int i=0;i<18;i++){ float t=float(i)*2.4, r=sqrt((float(i)+.5)/18.); vec2 p=uv+vec2(cos(t),sin(t))*r*sp; float f=smoothstep(.75,.97,texture(uSeg,p).g)*(1.2-r); R+=texture(uRet,p).rgb*f; rn+=f; } R/=rn;
    k=mix(smoothstep(.56-w,.54+w,a),smoothstep(.42,1.,mSoft)*a,smoothstep(.35,1.,bgEdge)*.9);
    vec3 F=clamp(mix(R,(c-(1.-a)*mB)/max(a,.05),smoothstep(.3,.9,a)),0.,1.); c=mix(c,F,mBand*(1.-smoothstep(.8,1.,a))); }
  vec3 b=bgBlur>0.?texture(uBg,uv).rgb:uNewK>0?newBack(uv):c;
  if(bgLight>0.){ // đốm đèn thêm vào nền, cùng hình khẩu độ
    vec2 p=uv*vec2(1.,uAspect)/max(1.,uAspect);
    for(int n=0;n<3;n++){ float sc=5.+float(n)*2.5; vec2 g=p*sc+float(n)*7.31, id=floor(g);
      for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 q=id+vec2(x,y); float a=h1(q+3.1),e=h1(q+9.7),f=h1(q+21.3),m=h1(q+40.9);
        float yy=(q.y+.5-float(n)*7.31)/sc*max(1.,uAspect)/uAspect;
        if(m>bgLight*.75*(1.-smoothstep(.55,.95,yy))) continue;
        vec2 d=(g-q-vec2(a,e))/(.2+.24*f); int sh=bgShape==3||bgShape==4||bgShape==2||bgShape==8?bgShape:1; float v=shp(d,sh);
        float al=(1.-smoothstep(.92,1.,v))*(.55+.45*smoothstep(.55,.95,v))*(.16+.4*h1(q+55.));
        vec3 warm=mix(vec3(1.,.62,.22),vec3(1.,.88,.62),h1(q+71.)), many=.6+.4*cos(6.2832*(h1(q+83.)+vec3(0.,.33,.67)));
        b=1.-(1.-b)*(1.-mix(warm,many,bgColor)*al); } }
  }
  b=bgTone(b);
  float cut=k; if(uPart>0) k=uPart==1?1.:0.;
  vec3 x=mix(b,c,k);
  if(scKind>0&&scAmt>0.){ // ánh sáng: phủ lên cảnh nhiều, lên người ít hơn theo thanh "Chiếu lên người"
    vec2 p=(uv-.5)*vec2(1.,uAspect)/max(1.,uAspect); float R=mix(.25,1.1,scRange), am=scAmt*mix(1.,mix(.12,1.,scFace),k); vec3 L=vec3(0);
    vec3 g=vec3(0); if(scKind==1||scKind==7){ float n=0., ld=max(0.,log2(float(max(textureSize(uSrc,0).x,textureSize(uSrc,0).y))/220.));
      for(int i=0;i<24;i++){ float t=float(i)*2.4,r=sqrt((float(i)+.5)/24.); vec2 q=vec2(cos(t),sin(t)*1./uAspect)*r*mix(.02,.085,scRange)*max(1.,uAspect); float w=1.-r*r*.7; vec3 z=textureLod(uSrc,uv+q,ld).rgb; g+=z*z*w; n+=w; } g/=n; vec3 gt=bgTone(sqrt(g)); g=mix(gt*gt,g,k); }
    if(scKind==1){ x=1.-(1.-x)*(1.-g*.62*am); x=mix(x,(x-.5)*.94+.51,am*.5); }                                                  // sáng dịu
    if(scKind==2){ vec2 a=p-vec2(-.55,-.6); float an=atan(a.y,a.x); float ray=.62+.38*sin(an*23.)*sin(an*9.+1.3)*smoothstep(.1,.6,length(a)); L=vec3(1.,.8,.48)*exp(-dot(a,a)/(R*R*1.1))*ray*.95; } // nắng xiên
    if(scKind==3){ float d=(1.-smoothstep(-.55,R*.9,p.y)); L=mix(vec3(.95,.38,.42),vec3(1.,.66,.3),smoothstep(-.5,.2,p.y))*d*.55; x=mix(x,x*vec3(1.06,.93,.9),am); }              // ráng chiều
    if(scKind==4){ vec2 a=p-vec2(.0,.42); float f=exp(-dot(a,a)/(R*R*.42)); L=vec3(1.,.58,.2)*f*.62; x*=mix(1.,mix(.5,1.02,f),am); }                                               // ánh nến
    if(scKind==5){ float hx=uv.x-.5, e=mix(.25,.03,scRange); L=vec3(1.,.12,.55)*(1.-smoothstep(-.6,-e,hx))*.75+vec3(.1,.45,1.)*smoothstep(e,.6,hx)*.75; L*=1.35; x*=1.-.4*am; }                                             // neon hai bên
    if(scKind==6){ vec2 q=mat2(.94,.34,-.34,.94)*p; float s=q.y*mix(22.,9.,scRange); float bar=smoothstep(-.35,.35,sin(s*3.1416)); float win=(1.-smoothstep(.4,.52,abs(q.x+.04)))*(.2+.8*smoothstep(.008,.018,abs(q.x-.05)));
      float l=bar*win; x*=mix(vec3(1.),mix(vec3(.5,.52,.6),vec3(1.16,1.08,.94),l),am); }                                                                                   // nắng qua rèm
    if(scKind==7){ vec2 a=(uv-uFocus)*vec2(1.,uAspect)/max(1.,uAspect); float f=1.-smoothstep(R*.22,R*.95,length(a)); x*=mix(1.,mix(.3,1.05,f),am); x=1.-(1.-x)*(1.-g*.2*am*f); }          // tâm điểm
    x=1.-(1.-clamp(x,0.,1.))*(1.-clamp(L*am,0.,1.)); }
  o=vec4(clamp(x,0.,1.),1.); if(uPart==1) o*=cut;
}`;

/* bản thường dùng cho mọi ảnh; bản X (bóng dầu, tạo khối, tóc) chỉ dịch khi dùng tới */
const RETOUCH = `
uniform sampler2D uSrc,uAB,uMean,uM1,uM2,uSeg,uTint,uMakeup,uNeck,uFill; uniform float uNeckLod; uniform vec4 uPoreA[4]; uniform vec3 uPoreB[4]; uniform int uPoreN;
uniform vec2 uSegPx; uniform float uLipMean; uniform vec3 uSkinRef;
uniform float smooth_,texture_,wrinkle,dark,even,white,warm,pink,sat,teeth,teethTone,eyeBright,flash,flashBg,flashShadow,flashTone;
uniform vec3 uFlash; uniform float uAspect,uBase;
${PERSON}
#ifdef EXTRA
uniform sampler2D uHair,uContour; uniform float shine,uCt,hair,hairShine,hairLight,uHairLum; uniform vec3 uHairC;
${MATTE}
vec2 chroma(vec3 c){ float l=lum(c); return vec2(c.r-l,c.b-l)/(l+.12); }
float satOf(vec3 c){ float a=max(c.r,max(c.g,c.b)), b=min(c.r,min(c.g,c.b)); return (a-b)/max(a,.02); }
// nhuộm tóc: kéo sáng theo đường cong để giữ từng sợi, rồi lấy màu theo độ sáng
vec3 dye(vec3 c,float lodK){
  float h=smoothstep(.1,.5,max(texture(uSeg,uv).g,texture(uSeg,uv).b)); if(h<.004) return c; // ngoài người: khỏi tách tóc
  h*=matte(uHair,0,uv,lodK); if(h<.004) return c;
  // nền lộ giữa các lọn: sáng hơn tóc và khác sắc thì bỏ qua
  float hq=texture(uHair,uv).g, H=hq>.02?hq:uHairLum; h*=1.-smoothstep(.1,.45,texture(uM1,uv).r)*(1.-smoothstep(.5,.9,texture(uHair,uv).r)); // mỗi người một độ sáng tóc; chừa mày, mắt
  h*=1.-smoothstep(H*1.6+.08,H*2.+.25,lum(c))*smoothstep(.06,.16,distance(chroma(c),chroma(mF)));
  float lt=max(lum(uHairC),.05), l=clamp(lum(c),.004,1.), hl=clamp(H,.03,.9);
  float goal=clamp(mix(hl,lt,lt>hl?.82:.7)*(1.+hairLight*(hairLight>0.?.55:.6))+max(hairLight,0.)*.05,.03,.88), g=log(goal)/log(hl);
  // lấy độ sáng quanh đó để sợi tóc không bị bệt khi kéo sáng tóc đen
  float m=lum(textureLod(uSrc,uv,3.+lodK).rgb), e=g>1.?min(g,1.6):g, y=goal*pow(l/hl,e), ym=goal*pow(clamp(m,.004,1.)/hl,e); y=clamp(y+(y-ym)*.35,.012,1.);
  y=mix(y,goal*pow(y/goal,.8),step(y,goal)*clamp(1.-g,0.,1.));
  vec3 z=y<lt?uHairC*pow(vec3(y/lt),vec3(.94,1.,1.06)):mix(uHairC,vec3(1),(y-lt)/(1.-lt)*.85);
  z=mix(z,c*(y/l),.08);
  float s=smoothstep(.02,.9,(l-hl)/(hl+.06)); z+=(mix(uHairC,vec3(1),.62)-z)*s*hairShine*.6; z*=1.+hairShine*.12*(s-.35);
  return mix(c,clamp(z,0.,1.),h*hair);
}
#else
vec2 chroma(vec3 c){ float l=lum(c); return vec2(c.r-l,c.b-l)/(l+.12); }
#endif
/* vân da cho cổ vừa được làm sáng: lấy từ mảng da sạch của chính khuôn mặt đó (xem pores trong js/shape.js), rải theo lưới tam giác, mỗi đỉnh một chỗ cắt và một hướng xoay riêng nên không lặp hoa văn */
vec2 rnd(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
vec3 poreAt(vec2 at){
  int n=0; float best=1e9; for(int i=0;i<uPoreN;i++){ vec2 q=(at-uPoreA[i].xy)/uPoreA[i].zw; float l=dot(q,q); if(l<best){ best=l; n=i; } }
  vec4 A=uPoreA[n]; vec3 B=uPoreB[n]; vec2 p=(at-A.xy)/A.zw/.05, s=vec2(p.x-p.y*.57735,p.y*1.1547), f=floor(s), r=s-f; float z=1.-r.x-r.y; vec3 w; vec2 v1,v2,v3;
  if(z>0.){ w=vec3(z,r.y,r.x); v1=f; v2=f+vec2(0,1); v3=f+vec2(1,0); } else { w=vec3(-z,1.-r.y,1.-r.x); v1=f+1.; v2=f+vec2(1,0); v3=f+vec2(0,1); }
  w=pow(w,vec3(1.6)); w/=length(w); float px=A.z*float(textureSize(uSrc,0).x), L=max(0.,log2(px*.02)); vec3 o=vec3(0);
  for(int i=0;i<3;i++){ vec2 g=i==0?v1:i==1?v2:v3, h=rnd(g), c=vec2(g.x+g.y*.5,g.y*.866), d=(p-c)*.05; float a=h.x*6.283+h.y*3., k=i==0?w.x:i==1?w.y:w.z; d=mat2(cos(a),sin(a),-sin(a),cos(a))*d; vec2 q=B.xy+(d+(h-.5)*.07)*A.zw, e=exp2(L)*.5/vec2(textureSize(uSrc,0));
    vec3 m=.25*(textureLod(uSrc,q+e,L).rgb+textureLod(uSrc,q-e,L).rgb+textureLod(uSrc,q+vec2(e.x,-e.y),L).rgb+textureLod(uSrc,q+vec2(-e.x,e.y),L).rgb); o+=k*(log(textureLod(uSrc,q,0.).rgb+.02)-log(m+.02)); }
  return clamp(mix(vec3(dot(o,vec3(.3,.59,.11))),o,.5),-.16,.16)*B.z;
}
void main(){
  vec3 src=texture(uSrc,uv).rgb, c=src;
  vec3 m1=texture(uM1,uv).rgb, m2=texture(uM2,uv).rgb;
  // lông mày vẽ mức 0.5: giữ nét nhưng vùng da quanh nó vẫn đổi màu; mắt, môi mức 1: giữ nguyên cả màu
  float keep=smoothstep(.45,1.,m1.r); m1.r=smoothstep(0.,.5,m1.r);
  float seg=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) seg+=texture(uSeg,uv+vec2(x,y)*uSegPx*.6).r;
  seg = smoothstep(.25,.75,seg/9.);
  vec3 mean=texture(uMean,uv).rgb;
  // hợp vùng da nhận diện được với khuôn mặt; ngưỡng sáng để không lem lên tóc
  float ref=max(lum(uSkinRef),.02), notHair=smoothstep(ref*.34,ref*.58,lum(src));
  // da tối trong ảnh nhiều người: so với độ sáng tại chỗ thay vì một mức chung
  float rl=clamp(lum(mean), min(ref,max(ref*.35,.2)), ref), nhl=smoothstep(rl*.34,rl*.58,lum(src));
  // vân da tính theo cỡ bản xem trước, để bản lưu to hay nhỏ đều giống
  float lodK=log2(float(max(textureSize(uSrc,0).x,textureSize(uSrc,0).y))/uBase);
  vec2 ch=chroma(textureLod(uSrc,uv,max(0.,2.+lodK)).rgb), rc=chroma(uSkinRef); float cq=dot(rc,rc), like=cq<.003?1.:smoothstep(.1,.35,dot(ch,rc)/cq);
  float skin = max(seg*mix(1.,nhl,.6), m2.r*notHair*like);
  // bỏ các vùng có màu khác hẳn da để không lem sang nền
  float d = distance(ch, rc);
  skin *= 1.-smoothstep(.28,.6,d);
  float whole = skin;
  skin *= 1.-m1.r;

  vec4 ab=texture(uAB,uv);
  vec3 base=clamp(c*ab.a+ab.rgb,0.,1.);
  vec3 fine=c-textureLod(uSrc,uv,max(0.,1.6+lodK)).rgb;
  c = mix(c, base, skin*smooth_);
  c += fine*texture_*skin*.9;

  float w = m1.b*(1.-m1.r)*whole;
  float lm=lum(mean), dl=lm-lum(c);
  if(wrinkle>0.){ c += clamp(dl,0.,.22)*wrinkle*w; c = mix(c, base, w*wrinkle*.75); }
  else if(wrinkle<0.) c -= clamp(dl-.004,0.,.16)*(-wrinkle)*1.8*w;

  if(dark>0.){ float l=lum(c); c += m2.b*(1.-m1.r)*whole*dark*( clamp(lm-l,0.,.2)*.6 + .2*l*(1.-l)*vec3(1.05,1.,.92) ); }
  if(even>0.){ vec3 e=c-lum(c); vec3 r=uSkinRef-lum(uSkinRef); c = mix(c, lum(c)+mix(mean-lum(mean),r*(.4+lum(c)*.8),.5), skin*even*.65); }

#ifdef EXTRA
  if(shine>0.&&skin>.003){ // bóng dầu: chỗ sáng và nhạt màu hơn da quanh đó thì đưa về màu da ấy, giữ vân da
    vec2 e=exp2(uNeckLod+1.)/vec2(textureSize(uSrc,0)); vec3 t=uSkinRef*.02; float n=.02, rs=satOf(uSkinRef);
    for(int i=0;i<28;i++){ float a=float(i)*2.4; vec2 q=uv+vec2(cos(a),sin(a))*e*sqrt((float(i)+.5)/28.)*3.8; vec3 z=textureLod(uSrc,q,uNeckLod).rgb; float l=lum(z), oil=smoothstep(-.08,.1,l/ref-1.)*(rs>.08?smoothstep(.04,.24,1.-satOf(z)/rs):1.);
      float k=(max(texture(uSeg,q).r,texture(uM2,q).r)*(1.-texture(uM1,q).r)*(1.-texture(uHair,q).r)+.0005)*smoothstep(ref*.45,ref*.85,l)*(1.01-oil); k*=k; t+=z*k; n+=k; }
    t/=n; float tl=lum(t), ts=satOf(t); vec3 lo=textureLod(uSrc,uv,max(0.,2.+lodK)).rgb, md=lo*.05; n=.05; float full=0.;
    for(int i=0;i<10;i++){ float a=float(i)*2.4; vec2 q=uv+vec2(cos(a),sin(a))*e*sqrt((float(i)+.5)/10.)*.22; float k=1.02-texture(uM1,q).r; md+=textureLod(uSrc,q,max(0.,uNeckLod-2.)).rgb*k; n+=k; full+=smoothstep(.55,.95,texture(uSeg,uv+(q-uv)*2.).r); } md/=n;
    // sát cổ áo trắng, nền trắng thì thôi: màu trắng đó không phải bóng dầu
    float on=skin*(1.-smoothstep(.35,.8,texture(uHair,uv).r))*max(smoothstep(.5,1.,m2.r),smoothstep(.6,1.,full*.1));
    // dạng x/(x+k) để vệt tắt đều, không để lại viền; xong tới đốm loé nhỏ còn lại bên trên
    float up=max(lum(md)-tl,0.), ds=max(1.-satOf(md)/max(ts,.02),0.), a=up/(up+.022*min(1.,tl*1.6))*(ts>.08?ds/(ds+.03):1.); vec3 cut=(md-t)*a*.97;
    float b=smoothstep(.01,.09,lum(lo)-max(lum(md),tl))*(ts>.08?smoothstep(.05,.3,1.-satOf(lo)/ts):1.); cut+=(lo-md)*b*.8;
    vec3 d=max(c-cut*shine*on,0.); c=clamp(mix(d,t*(lum(d)/max(tl,.05)),max(a,b)*.65*shine*on),0.,1.); }
#endif
  vec3 k=max(c,0.);
  if(white>0.){ float b=1.+white*3.2; k = log(c*(b-1.)+1.)/log(b); k = mix(k, vec3(lum(k)), white*.14); }
  else if(white<0.) k = pow(k, vec3(1.-white*.85));
  float tk=clamp(lum(k)/.6,.2,1.);
  k += vec3(.055,.012,-.07)*warm*tk;
  k += vec3(.06,-.03,.012)*pink*tk;
  k = mix(vec3(lum(k)), k, 1.+sat*.75);
  c = mix(c, k, whole*(1.-keep*.92));

  // nọng cằm: bỏ nếp sáng tối cỡ vừa ở dưới hàm rồi thêm bóng nhẹ cho đường hàm rõ
  // rim: mép cổ giáp nền, mặt nạ thô nên dựa thêm vào sắc da
  vec3 nk=texture(uNeck,uv).rgb, c0=c; float rim=smoothstep(.03,.18,texture(uSeg,uv).r)*(1.-smoothstep(.1,.24,d))*nhl*(1.-m1.r); nk*=vec3(whole,whole,max(whole,rim)*like); // màu trung tính (áo trắng, ngọc trai, nền lem vào mép) thì chừa
  if(nk.r+nk.g>.004){ vec2 e=exp2(uNeckLod+1.)/vec2(textureSize(uSrc,0)); vec3 b=vec3(0),m0=textureLod(uSrc,uv,max(0.,uNeckLod-1.)).rgb; float n=0.;
    for(int i=0;i<20;i++){ float t=float(i)*2.4; vec2 q=uv+vec2(cos(t),sin(t))*e*sqrt((float(i)+.5)/20.)*2.4; vec3 z=textureLod(uSrc,q,uNeckLod).rgb; float l=lum(z);
      // chỉ lấy màu da quanh đó, nghiêng về phía sáng để lấp nếp tối
      float k=(texture(uNeck,q).r+.02)*(texture(uSeg,q).r+.002)*l*l; b+=z*k; n+=k; }
    // giữ lại vân da nhỏ, thay phần sáng tối lớn bằng màu da đều
    c = mix(c, clamp(c-m0+b/max(n,1e-6),0.,1.), nk.r*.88);
    c *= 1.-nk.g*vec3(.17,.21,.23); }
  // kéo quá nửa thanh: thay dần bằng sáng tối dựng lại từ da sạch quanh đó, chỉ nhân mức sáng nên vân da còn nguyên (1.6 = 2 x FILL trong js/shape.js)
  if(nk.b>.002){ vec3 g=(texture(uFill,uv).rgb-.50196)*1.6; if(uPoreN>0) g+=poreAt(uv)*(.45+.55*smoothstep(-.05,.3,g.g))*(1.-.85*smooth_); c = mix(c, clamp(c0*exp(g),0.,1.), nk.b); }

#ifdef EXTRA
  if(uCt>.5){ // tạo khối: tối đi bằng chính màu da, sáng lên theo độ sáng của da nên da nào cũng hợp
    vec4 ct=texture(uContour,uv); vec2 q=ct.rg*whole*(1.-m1.r)*(1.-smoothstep(.35,.8,texture(uHair,uv).r)); c*=exp(-q.r*vec3(.34,.48,.53)); float l=lum(c);
    c+=q.g*(1.-l)*(c*.5+mix(uSkinRef,vec3(1.,.97,.92),.5)*.13);
    if(ct.b>.002||ct.a<.99){ // mỡ dưới hàm: dịu mảng sáng dưới hàm rồi phủ bóng mềm sát viền; chỉ trên da, chừa cổ áo, tóc, mép râu
      vec2 e=exp2(uNeckLod+1.)/vec2(textureSize(uSrc,0)); vec3 b=vec3(0), m0=textureLod(uSrc,uv,max(0.,uNeckLod-1.)).rgb; float n=0., full=0., sk=0.;
      for(int i=0;i<20;i++){ float t=float(i)*2.4; vec2 p=uv+vec2(cos(t),sin(t))*e*sqrt((float(i)+.5)/20.)*2.4; float ks=texture(uSeg,p).r*(1.-texture(uHair,p).r), k=(texture(uContour,p).b+.02)*(ks+.002); sk+=ks*(20.-float(i))/210.; b+=textureLod(uSrc,p,uNeckLod).rgb*k; n+=k; vec2 z=uv+(p-uv)*.12; full+=min(1.,texture(uSeg,z).r+texture(uHair,z).r); }
      // sát tóc thì phủ tới tận chân tóc cho khỏi hở vệt sáng; sợi tóc tối thì đã chừa theo độ sáng
      b/=n; vec3 px=textureLod(uSrc,uv,max(0.,1.+lodK)).rgb; float lb=max(lum(b),.02), l0=lum(m0), hr=texture(uHair,uv).r,
        // mép cổ giáp nền: mặt nạ thô nên dựa thêm vào màu da để bóng phủ tới sát mép
        rim=smoothstep(.05,.3,texture(uSeg,uv).r)*(1.-smoothstep(.05,.12,distance(px,b))), on=max(max(whole,rim),smoothstep(.02,.2,hr)*smoothstep(.45,.8,full*.05))*(1.-m1.r)*(1.-smoothstep(.45,.9,hr))*max(smoothstep(.3,.7,full*.05),rim)*smoothstep(.4,.75,lum(px)/lb);
      // nếp gấp phía dưới: nâng nhẹ cho bằng da quanh đó, chừa mép cổ và chân tóc
      c*=mix(vec3(1),clamp(b/max(m0,.02),1.,1.25),min(1.,(1.-ct.a)*2.)*(1.-nk.b)*whole*(1.-m1.r)*smoothstep(.65,.9,sk)*smoothstep(.4,.75,lum(px)/lb)*.85);
      c*=mix(1.,min(1.,lb/max(l0,.02)),min(1.,ct.b*2.6)*on*.7*(1.-nk.b)); c*=exp(-ct.b*on*vec3(.29,.38,.42)*(1.-.6*nk.b)); } }
#endif
  // răng: chỉ lấy điểm sáng, ít bão hoà trong lòng miệng
  float mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b));
  float tm = m1.g*smoothstep(.22,.45,lum(c))*(1.-smoothstep(.38,.62,(mx-mn)/max(mx,.01)))*(1.-smoothstep(.22,.34,(c.r-c.g)/max(mx,.01)));
  if(tm>0.){ vec3 t=c; float l=lum(t);
    t = mix(t, vec3(l), abs(teeth)*(teeth>0.?.8:0.)); t += teeth*(teeth>0.?.2*(1.-l)+.05:.18);
    t += vec3(.07,.03,-.1)*teethTone; c = mix(c,t,tm); }

  if(eyeBright>0.){ vec3 e=c; float l=lum(e); e = e + eyeBright*(.22*smoothstep(.12,.6,l)*(1.-l) + .25*(l-.35)*smoothstep(0.,.3,l));
    e = mix(vec3(lum(e)), e, 1.+.2*eyeBright); c = mix(c,e,m2.g); }

  vec4 t=texture(uTint,uv);
  if(t.a>.003){ vec3 tc=t.rgb/t.a; float r=lum(c)/max(uLipMean,.08);
    vec3 z = tc*mix(1.,min(r,1.9),.8) + pow(max(r-1.25,0.),1.3)*.22; c = mix(c, z, t.a); }

  vec4 mk=texture(uMakeup,uv);
  c = c*(1.-mk.a)+mk.rgb;
#ifdef EXTRA
  if(hair>0.) c=dye(c,lodK);
#endif

  // đèn flash: chủ thể sáng gắt và phẳng, giảm theo khoảng cách; nền tối đi; bóng đổ sau lưng
  if(flash>0.){
    float pr=person(uv); vec2 d=(uv-uFlash.xy)*vec2(1.,uAspect);
    float fall=1./(1.+dot(d,d)/(uFlash.z*uFlash.z)), lit=max(pr,.22*fall*fall);
    float sh=0.; if(flashShadow>0.) sh=smoothstep(.35,.65,texture(uSeg,uv-uFlash.z*vec2(.035,.022/uAspect)).g)*(1.-pr);
    float l=lum(c); vec3 tone=1.+vec3(.07,.005,-.09)*flashTone;
    vec3 x=(c*(1.+flash*1.15*fall)+flash*.07*(1.-l)*(1.-l)+flash*.16*pow(max(l,0.),4.))*tone;
    x=mix(x, .7+.3*(1.-exp(-(x-.7)/.3)), step(.7,x));
    x=mix(vec3(lum(x)),x,1.+.1*flash);
    vec3 b=c*(1.-flashBg*min(1.,flash*1.6)*.82)*(1.-sh*flashShadow*.6*min(1.,flash*1.6));
    c=mix(b,x,lit);
  }
  o=vec4(clamp(c,0.,1.),1.);
}`;

const FS_FINAL = HEAD + `
uniform sampler2D uSrc, uOps, uField, uEdge, uDist; uniform sampler3D uLut; uniform float uLock, uLockS, uHasEdge;
uniform sampler2D uBack, uWall; uniform int uSplit; uniform vec4 uWallBox; uniform float uHasWall;
// nền mới nằm ở lớp riêng: 1 ghép trước khi chỉnh màu, 2 ghép sau cùng (nền ảnh thẻ giữ đúng màu đã chọn)
vec2 gB;
vec3 tap(vec2 q){ vec4 f=texture(uSrc,q); if(uSplit<1) return f.rgb; vec3 b=texture(uBack,q+gB).rgb; return uSplit<2?f.rgb+b*(1.-f.a):mix(b,min(f.rgb/max(f.a,.02),1.),smoothstep(.02,.2,f.a)); }
uniform sampler2D uCurve; uniform float uHasCurve, uHasHsl; uniform vec3 uHsl[8];
uniform vec2 uIn, uOut; uniform int uBody, uFace; uniform float uYs[6], uYo[6]; uniform float uHasField;
uniform float bright,contrast,high,shadow,satur,vib,temp,tint,fade,sharp,vignette,grain,uLutAmt,clarity,hue,deblur,denoise,uBase;
// không lấy điểm ngoài khung ảnh, tránh kéo sọc ở mép
vec2 inside(vec2 a,vec2 p){ vec2 d=p-a, e=max(mix(a,uIn-a,step(0.,d)),0.)*.7+1e-4, r=min(abs(d)/e,1e4); r*=r; r*=r; return a+d/sqrt(sqrt(1.+r)); }
// màu nền ở q: ngoài người là chính ảnh, sau viền người thì chép từ chỗ nền đã tìm sẵn. o: tin được tới đâu, dải sát viền, chỗ phải chép; at: chỗ lấy màu chính
vec3 behind(vec2 q,out vec3 o,out vec2 at){
  ivec2 n=textureSize(uWall,0); vec2 g=(q/uIn-uWallBox.xy)/uWallBox.zw*vec2(n)-.5, b=floor(g), f=g-b; vec3 c=vec3(0); float s=0., m=-1.; o=vec3(0); at=q/uIn;
  if(b.x<0.||b.y<0.||b.x>float(n.x-2)||b.y>float(n.y-2)) return c;
  for(int i=0;i<4;i++){ ivec2 e=ivec2(i&1,i>>1); vec4 t=texelFetch(uWall,ivec2(b)+e,0); float k=(e.x>0?f.x:1.-f.x)*(e.y>0?f.y:1.-f.y), v=floor(t.z*.5)/15.; if(v<=0.) continue;
    vec2 a=q/uIn+t.xy; o+=k*vec3(v,t.z-2.*floor(t.z*.5),t.x!=0.||t.y!=0.?1.:0.); c+=k*tap(a)*(1.+t.w); s+=k; if(k>m){ m=k; at=a; } }
  return c/max(s,1e-4); }
float off3(vec3 a,vec3 b){ vec3 e=abs(a-b); return max(e.r,max(e.g,e.b)); }
// điểm viền I lẫn cả da S lẫn nền cũ (C tối, D sáng): tách phần nền cũ ra rồi thay bằng nền B ở chỗ mới. Không giải thích được bằng ba màu ấy (bóng viền hàm, tóc) thì để nguyên
vec3 swap(vec3 I,vec3 S,vec3 C,vec3 D,vec3 B){
  vec3 g=I-S, a=C-S, b=D-S; float l=.0015, p=dot(a,a)+l, q=dot(b,b)+l, m=dot(a,b), x=dot(a,g), y=dot(b,g), w=p*q-m*m; vec2 u=vec2(x*q-y*m,y*p-x*m)/w;
  if(u.x<0.) u=vec2(0,y/q); if(u.y<0.) u=vec2(x/p,0); u=max(u,0.); u/=max(1.,u.x+u.y);
  vec3 e=g-u.x*a-u.y*b; float k=u.x+u.y; return mix(I,S+e*(1.-k)+k*(B-S),1.-smoothstep(.3,.55,length(e)/max(length(g),.06))); }
// ghép người đã nắn lên nền đứng yên; trả phần chênh so với màu ở s. Sát viền, điểm nào y như nền ở đó hay nền ngay phía ngoài thì là nền dính theo người: bỏ đi
vec3 wall(vec2 q,vec2 p,float on,inout vec2 s){
  vec3 o,z; vec2 a,b; vec3 B=behind(q,o,a); on*=o.x; if(on<=0.) return vec3(0);
  float d=.0055*uLockS, x=texture(uDist,p/uIn).x, r=1.; vec3 I=tap(p/uIn);
  vec3 Z=behind(p,z,b); r=max(1.-smoothstep(d*.55,d,x),z.z); if(z.x*z.y*r>0.){ float e=off3(I,Z), big=max(uIn.x,uIn.y); vec2 h=vec2(.005*big,0), n=vec2(texture(uDist,(p+h.xy)/uIn).x-texture(uDist,(p-h.xy)/uIn).x,texture(uDist,(p+h.yx)/uIn).x-texture(uDist,(p-h.yx)/uIn).x);
    if(length(n)>.003){ n=normalize(n); for(int i=-1;i<2;i++){ vec3 y, Y=behind(p+(n*(d*1.3-min(x,d))+vec2(-n.y,n.x)*float(i)*.0035)*big,y,b); if(y.x>0.) e=min(e,off3(I,Y)); }
      vec3 C=Z, D=Z; for(int i=0;i<4;i++){ vec3 y, Y=behind(p+vec2(i<2?i*2-1:0,i<2?0:i*2-5)*.0016*big,y,b); if(y.x>0.){ if(lum(Y)<lum(C)) C=Y; if(lum(Y)>lum(D)) D=Y; } } // vạch nền cũ nằm sát điểm này mới tính là lẫn vạch
      // có vạch chạy ngang viền ở đây: so với điểm viền ngay bên cạnh, cùng độ sâu mà không vướng vạch (J), phần lệch theo màu vạch thì bỏ; hai bên đều vướng thì tách theo ba màu
      if(off3(C,D)>.08){ vec3 q4[4]; float w4[4], m=0.; for(int i=0;i<4;i++){ vec3 y; q4[i]=behind(p+vec2(-n.y,n.x)*(i<2?.004:.007)*(i%2<1?1.:-1.)*big,y,b); w4[i]=y.x; m+=sign(off3(q4[i],C)-off3(q4[i],D)); }
        vec3 M=m<0.?C:D, c=C+D-2.*M, J=vec3(0); float k=0.; for(int i=0;i<4;i++){ if(i==2&&k>0.) break; if(w4[i]>0.&&off3(q4[i],M)<.06){ J+=tap((p+vec2(-n.y,n.x)*(i<2?.004:.007)*(i%2<1?1.:-1.)*big)/uIn); k++; } }
        if(k>0.){ I-=c*clamp(dot(I-J/k,c)/max(dot(c,c),1e-4),0.,1.); C=D=M; e=off3(I,M); } }
      vec3 S=tap((p-n*.003*big)/uIn); if(min(off3(S,C),off3(S,D))<.12) S=tap((p-n*.007*big)/uIn); I=mix(I,swap(I,S,C,D,B),min(1.,z.x)*z.y); }
    r*=mix(1.,smoothstep(.035,.11,e),min(1.,z.x)*z.y); }
  vec3 c=mix(tap(s),mix(B,I,r),on); if(on>.5) s=r>.5?p/uIn:a; return c-tap(s); }
vec2 warp(vec2 p,int from,int to){
  vec2 q=p;
  for(int i=from;i<to;i++){
    vec4 a=texelFetch(uOps,ivec2(0,i),0); vec2 d=q-a.xy; float far=max(a.z,a.w); if(dot(d,d)>=far*far) continue;
    vec4 b=texelFetch(uOps,ivec2(1,i),0), e=texelFetch(uOps,ivec2(2,i),0); vec2 l=vec2(d.x*b.x+d.y*b.y, -d.x*b.y+d.y*b.x);
    vec2 n=l/a.zw; float t=dot(n,n); if(t>=1.) continue;
    float w=(1.-t)*(1.-t); vec2 m=(l*e.xy-e.zw)*w;
    q += vec2(m.x*b.x-m.y*b.y, m.x*b.y+m.y*b.x);
  }
  return q;
}
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
// chỉnh riêng từng màu: mỗi sắc nằm giữa hai màu mốc nên chuyển êm; màu gần xám gần như đứng yên
vec3 hslTune(vec3 c){
  float C[9]=float[9](0.,30.,60.,120.,180.,225.,270.,315.,360.);
  float mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b)), d=mx-mn, l=(mx+mn)*.5, L=lum(c); if(d<1e-4) return c;
  float h=60.*(mx==c.r?mod((c.g-c.b)/d+6.,6.):mx==c.g?(c.b-c.r)/d+2.:(c.r-c.g)/d+4.), s=min(1.,d/(1.-abs(2.*l-1.)+1e-5)); vec3 k=vec3(0);
  for(int i=0;i<8;i++) if(h>=C[i]&&h<=C[i+1]){ k=mix(uHsl[i],uHsl[(i+1)%8],smoothstep(0.,1.,(h-C[i])/(C[i+1]-C[i]))); break; }
  float g=smoothstep(.02,.16,d); h+=k.x*30.*g; s=k.y>0.?s+k.y*s*(1.-s)*1.2*g:s*(1.+k.y); s=clamp(s,0.,1.);
  vec3 n=mod(vec3(0.,8.,4.)+h/30.,12.); c=l-s*min(l,1.-l)*max(vec3(-1),min(min(n-3.,9.-n),1.));
  c+=L-lum(c); // đổi sắc hay độ đậm thì giữ nguyên độ sáng
  if(k.z<=0.) return clamp(c*(1.+k.z*.6*g),0.,1.);
  // sáng lên theo tỉ lệ để màu tối giữ sắc và không nổi nhiễu; màu đã sáng mới pha thêm trắng
  c=max(c,0.); float m=max(c.r,max(c.g,c.b)), a=k.z*1.2*max(g,smoothstep(.12,.34,d/(mx+.06))); c*=(1.+a)/(1.+a*min(m,1.));
  return clamp(mix(c,vec3(1),k.z*.5*g*smoothstep(.3,.95,m)),0.,1.);
}
vec3 hueRot(vec3 c,float a){ vec3 k=vec3(.57735); float s=sin(a),co=cos(a); return c*co+cross(k,c)*s+k*dot(k,c)*(1.-co); }
void main(){
  vec2 u=uv;
  float y=u.y*uOut.y, ys=y;
  for(int i=0;i<5;i++) if(y>=uYo[i] && uYo[i+1]>uYo[i]) ys = uYs[i]+(y-uYo[i])*(uYs[i+1]-uYs[i])/(uYo[i+1]-uYo[i]);
  vec2 p0=vec2(u.x, ys/uIn.y), pn=p0; if(uHasField>.5) p0+=texture(uField,p0).xy;
  vec2 p=p0*uIn, pb=p;
  p=warp(p,0,uBody); if(uHasEdge>.5) p+=texture(uEdge,p/uIn).xy*uIn; p=warp(p,uBody,uFace);
  // khoá nền: ngoài viền người, độ dời tắt hẳn trong một dải hẹp nên cảnh phía sau đứng yên
  // phía người nở ra thì dải hẹp hơn vẫn không gập; phần cộng thêm co theo cỡ khuôn mặt
  vec2 pw=p; float on=0.; // pw: chỗ lấy màu nếu nền không bị khoá
  if(uLock>0.){ vec2 m=p-pb; float L=length(m)/max(uIn.x,uIn.y); if(L>1e-6){ vec2 D=texture(uDist,p/uIn).xy; float sp=D.x, gr=clamp((texture(uDist,pb/uIn).x-sp)/L,0.,1.), x=sp-.005*uLockS;
    float k=smoothstep(0.,L*mix(2.6,1.3,gr)+.004*uLockS,x), t=clamp(x/(L*2.+.004*uLockS),0.,1.);
    // viền người thu vào và mặt nạ rõ nét: tắt nhanh ngay từ viền, đường thẳng phía sau ít bị kéo theo hơn hẳn
    t=t<.5?t*4./3.:1.-(1.-t)*(1.-t)*4./3.;
    p=pb+m*(1.-uLock*mix(k,max(k,t),D.y*(1.-gr))); on=uHasWall*smoothstep(.3,1.5,L*uBase); } }
  // không lấy điểm ngoài khung ảnh, tránh kéo sọc ở mép
  p=inside(pb,p); vec2 s=p/uIn, px=1./uIn; gB=pn-s;
  vec3 dc=vec3(0); if(on>0.) dc=wall(pb,inside(pb,pw),on,s);
  vec3 c=tap(s);
  // bước lấy mẫu tính theo điểm ảnh gốc, nên ảnh phóng lớn khi lưu vẫn nét như bản xem trước
  float rc=max(uIn.x,uIn.y)/uBase, r=max(1.,rc);
  if(denoise>0.){ vec3 a=c; float w=1., sg=mix(.03,.11,denoise);
    for(int i=0;i<16;i++){ float t=float(i)*2.4; vec3 k=tap(s+vec2(cos(t),sin(t))*r*.9*sqrt(float(i)+1.)*px), d=k-c; float q=exp(-dot(d,d)/(2.*sg*sg)); a+=k*q; w+=q; }
    c=mix(c,a/w,min(1.,denoise*1.4)); }
  if(deblur>0.){ // làm rõ viền trên độ sáng; bỏ qua nhiễu li ti và chặn quầng sáng quanh viền
    float L=lum(c), b1=0., b2=0., mn=L, mx=L;
    for(int i=0;i<8;i++){ float t=float(i)*.7854; vec2 v=vec2(cos(t),sin(t))*r*px; float k=lum(tap(s+v*1.2)); b1+=k; mn=min(mn,k); mx=max(mx,k); b2+=lum(tap(s+v*2.8)); }
    float d=(L-b1/8.)*1.9+(L-b2/8.)*1.; d*=smoothstep(.004+.03*denoise,.03+.09*denoise,abs(d));
    c += clamp(L+d*deblur,mn-.035*deblur,mx+.035*deblur)-L; }
  if(sharp>0.||clarity!=0.){
    vec3 n=(tap(s+vec2(r,0)*px)+tap(s-vec2(r,0)*px)+tap(s+vec2(0,r)*px)+tap(s-vec2(0,r)*px))*.25;
    c += (c-n)*sharp*1.8;
    if(clarity!=0.){ vec3 g=vec3(0); for(int i=0;i<12;i++){ float a=float(i)*2.4, q=rc*3.2*sqrt(float(i)+1.); g+=tap(s+vec2(cos(a),sin(a))*q*px); }
      c += (lum(c)-lum(g/12.))*clarity*.9; }
  }
  c=clamp(c+dc,0.,1.);
  c = pow(c, vec3(exp2(-bright*.9)));
  float l=lum(c);
  float dk=max(1.-l,0.); c += c*shadow*.9*dk*dk*dk + shadow*.06*dk*dk*dk*dk;
  c += high*.35*l*l*(high>0.?(1.-l)*2.2:1.);
  c = clamp(c,0.,1.);
  vec3 sc=c*c*(3.-2.*c);
  c = contrast>0. ? mix(c,sc,contrast*.9) : mix(c, vec3(.5)+(c-.5)*.55, -contrast);
  c += (vec3(.11,.015,-.13)*temp + vec3(.05,-.06,.05)*tint)*smoothstep(0.,.35,max(c.r,max(c.g,c.b)));
  if(hue!=0.) c=hueRot(c,hue*.6);
  l=lum(c); float mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b));
  c = mix(vec3(l), c, max(0.,1.+satur + vib*(1.-clamp(mx-mn,0.,1.))*.9*min(1.,1.+satur)));
  c = clamp(c,0.,1.);
  if(uHasHsl>.5) c = hslTune(c);
  if(uHasCurve>.5){ vec3 q=c*(255./256.)+.5/256.; c=clamp(vec3(texture(uCurve,vec2(q.r,.5)).r,texture(uCurve,vec2(q.g,.5)).g,texture(uCurve,vec2(q.b,.5)).b),0.,1.); }
  if(uLutAmt>0.) c = mix(c, texture(uLut, c*(24./25.)+.5/25.).rgb, uLutAmt);
  c = mix(c, c*.82+.12, fade);
  vec2 v=uv-.5; c *= 1.-vignette*smoothstep(.12,.62,dot(v,v)*1.3)*1.1;
  if(grain>0.){ vec2 g=floor(uv*uOut/r); c += (hash(g)+hash(g+17.3)-1.)*grain*.17*min(1.,rc)*(1.-lum(c)*.55); }
  if(uSplit>1) c=mix(texture(uBack,pn).rgb,clamp(c,0.,1.),texture(uSrc,s).a);
  o=vec4(clamp(c,0.,1.),1.);
}`;

const RETOUCH_KEYS = { smooth:'smooth_', texture:'texture_', wrinkle:'wrinkle', dark:'dark', even:'even', white:'white', warm:'warm', pink:'pink', sat:'sat', teeth:'teeth', teethTone:'teethTone', eyeBright:'eyeBright', flash:'flash', flashBg:'flashBg', flashShadow:'flashShadow', flashTone:'flashTone' };
const X_KEYS = ['shine','hair','hairShine','hairLight'];
const COLOR_KEYS = ['bright','contrast','high','shadow','satur','vib','temp','tint','fade','sharp','vignette','grain','clarity','hue','deblur','denoise'];
const BG_TONE = ['bgBright','bgSat','bgTemp','bgDim'], BG_KEYS = ['bgBlur','bgHl','bgLight','bgColor',...BG_TONE,'scAmt','scRange','scFace'];
const FS = { stat:FS_STAT, blur:FS_BLUR, ab:FS_AB, retouch:HEAD+RETOUCH, retouchX:HEAD+'#define EXTRA 1\n'+RETOUCH, bgpre:FS_BGPRE, bokeh:FS_BOKEH, bgmix:FS_BGMIX, final:FS_FINAL };
// chỉ những khoá này làm đổi lớp mờ; còn lại chỉ cần ghép lại
const BLUR_KEYS = ['bgBlur','bgHl','bgShape','bgRegion','bgX','bgY','bgSize','bgNew','bgC','bgPhoto'];
/* nền chuyển màu: 1 là một màu (lấy bgC), 2-5 như dưới đây, 6 là ảnh riêng */
const GRAD = [['#d6e9f8','#7fb0dc',2],['#ffe6d6','#f0a3b4',2],['#ccd0d5','#565a62',3],['#dccff3','#8b9cd6',2]], rgb = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16)/255);
const MAX_OPS = 1024, LUT_N = 25;
/* tám màu mốc của phần Từng màu; khoá trạng thái là hsl + số màu + h, s, l */
const HSL_KEYS = [0,1,2,3,4,5,6,7].map(i => ['h','s','l'].map(c => 'hsl'+i+c));
/* đường cong qua các điểm [vào, ra], đi đều giữa các điểm nên không vọt quá */
function curveFn(P) {
  const n = P.length, d = [], m = []; for (let i = 0; i < n-1; i++) d.push((P[i+1][1]-P[i][1])/Math.max(1e-4, P[i+1][0]-P[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n-1 ? d[n-2] : d[i-1]*d[i] <= 0 ? 0 : 2*d[i-1]*d[i]/(d[i-1]+d[i]));
  return x => { if (x <= P[0][0]) return P[0][1]; if (x >= P[n-1][0]) return P[n-1][1]; let i = 0; while (x > P[i+1][0]) i++; const h = P[i+1][0]-P[i][0], t = (x-P[i][0])/h, a = t*t, b = a*t;
    return Math.max(0, Math.min(1, (2*b-3*a+1)*P[i][1]+(b-2*a+t)*h*m[i]+(3*a-2*b)*P[i+1][1]+(b-a)*h*m[i+1])); };
}
/* gộp đường chung và ba đường màu thành một bảng 256 mức */
function curveTable(c) { const [m, ...q] = ['m','r','g','b'].map(k => c[k] ? curveFn(c[k]) : x => x), d = new Float32Array(1024); for (let i = 0; i < 256; i++) { const x = m(i/255); q.forEach((f, k) => { d[i*4+k] = f(x); }); d[i*4+3] = 1; } return d; }

class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false, depth: false });
    if (!gl) throw new Error('Trình duyệt này chưa chạy được bộ xử lý ảnh. Hãy cập nhật điện thoại hoặc trình duyệt rồi mở lại.');
    this.half = this._half();
    this.maxTex = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), ...gl.getParameter(gl.MAX_VIEWPORT_DIMS), 16384);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    // ba bộ của khung cảnh chỉ dịch khi dùng tới, để điện thoại mở nhanh hơn
    this.prog = {}; this.wait = {}; gl.getExtension('KHR_parallel_shader_compile'); const first = ['stat','blur','ab','retouch','final']; this.warm(first); for (const k of first) this.prog[k] = this._program(k);
    this.tex = {};
    this.opsData = new Float32Array(MAX_OPS * 12);
    this.hasField = false; this.hasLut = false;
    this.dirty = true;
  }
  /* thử thật xem máy có vẽ được vào texture 16 bit và tạo mipmap cho nó không */
  _half() {
    const gl = this.gl; gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float');
    const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 4, 4, 0, gl.RGBA, gl.HALF_FLOAT, null); gl.generateMipmap(gl.TEXTURE_2D);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE && !this._errors();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(t); return ok;
  }
  _errors() { let e = 0; for (let i = 0, x; i < 8 && (x = this.gl.getError()); i++) e = e || x; return e; }
  /* giao cho máy dịch trước mà không chờ kết quả; tới lúc dùng mới hỏi */
  warm(L) {
    const gl = this.gl; for (const k of L) { if (this.prog[k] || this.wait[k] || gl.isContextLost()) continue; const p = gl.createProgram(), S = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS[k]]].map(([t, s]) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(p, sh); return sh; });
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); this.wait[k] = { p, S }; }
  }
  _program(k) {
    this.warm([k]); const gl = this.gl, { p, S } = this.wait[k]; delete this.wait[k];
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(S.map(s => gl.getShaderInfoLog(s) || '').join('')+gl.getProgramInfoLog(p) || 'webgl'); for (const s of S) gl.deleteShader(s);
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  _params(target, min, mag) {
    const gl = this.gl;
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, mag);
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (target === gl.TEXTURE_3D) gl.texParameteri(target, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
  }
  _image(name, img, { premult = false, mip = false } = {}) {
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0);
    const t = this.tex[name] || (this.tex[name] = gl.createTexture());
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premult);
    const at = img.at, box = at ? [...at, img.width, img.height].join() : ''; // at: ảnh chỉ là một ô của texture lớn, phần còn lại trong suốt
    if (at) { if (t.box !== box) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, at[2], at[3], 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texSubImage2D(gl.TEXTURE_2D, 0, at[0], at[1], gl.RGBA, gl.UNSIGNED_BYTE, img); }
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); t.box = box;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    this._params(gl.TEXTURE_2D, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, gl.LINEAR);
  }
  _fbo(name, w, h, float) {
    const gl = this.gl, old = this['f_' + name];
    if (old && old.w === w && old.h === h) return old;
    if (old) { gl.deleteTexture(old.t); gl.deleteFramebuffer(old.f); }
    gl.activeTexture(gl.TEXTURE0);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (float && this.half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this._params(gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return this['f_' + name] = { t, f, w, h };
  }
  _pass(prog, target, w, h, textures, set) {
    const gl = this.gl, { p, u } = this.prog[prog] || (this.prog[prog] = this._program(prog));
    gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, target); if (target) gl.viewport(0, 0, w, h); else gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.uniform1f(u.uFlip, target ? 0 : 1);
    let i = 0;
    for (const [n, t, is3d] of textures) {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(is3d ? gl.TEXTURE_3D : gl.TEXTURE_2D, t);
      if (u[n]) gl.uniform1i(u[n], i); i++;
    }
    if (set) set(u, gl);
    // ảnh lớn: vẽ từng dải, mỗi lệnh ngắn thôi để card của điện thoại không bị hệ thống ngắt
    const W = target ? w : gl.drawingBufferWidth, H = target ? h : gl.drawingBufferHeight, n = Math.ceil(W*H/2.5e6);
    if (n < 2) gl.drawArrays(gl.TRIANGLES, 0, 3);
    else { gl.enable(gl.SCISSOR_TEST); for (let j = 0, y = 0; j < n; j++) { const y1 = Math.round(H*(j+1)/n); gl.scissor(0, y, W, y1-y); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush(); y = y1; } gl.disable(gl.SCISSOR_TEST); }
  }

  setSource(img, w, h, blurPx) {
    if (this.gl.isContextLost()) return;
    if (Math.max(w, h) > this.maxTex) throw new Error('Ảnh quá lớn so với bộ nhớ đồ hoạ của máy.');
    this.w = w; this.h = h; this.blurPx = Math.max(1, blurPx);
    this._image('src', img, { mip: true });
    const k = Math.min(1, 4 / Math.max(1, blurPx), this.lean ? 1600 / Math.max(w, h) : 1), sw = Math.max(8, Math.round(w * k)), sh = Math.max(8, Math.round(h * k));
    const A = this._fbo('a', sw, sh, true), M = this._fbo('mean', sw, sh, true), B = this._fbo('b', sw, sh, true), AB = this._fbo('ab', sw, sh, true);
    const st = Math.min(1, blurPx*k/4);
    const blur = (from, tmp, to) => {
      this._pass('blur', tmp.f, sw, sh, [['uSrc', from.t]], (u, gl) => gl.uniform2f(u.uDir, st / sw, 0));
      this._pass('blur', to.f, sw, sh, [['uSrc', tmp.t]], (u, gl) => gl.uniform2f(u.uDir, 0, st / sh));
    };
    this._pass('stat', A.f, sw, sh, [['uSrc', this.tex.src]]);
    blur(A, B, M);
    this._pass('ab', A.f, sw, sh, [['uSrc', M.t]], (u, gl) => gl.uniform1f(u.uEps, .0045));
    blur(A, B, AB); if (this.strict) this._drop('a', 'b');
    this.dirty = true;
  }
  /* bản lưu (strict) chỉ vẽ một lần: xong bước nào trả bộ nhớ của bước đó, để lúc nén ảnh chỉ còn khung ảnh cuối */
  _drop(...L) { const gl = this.gl; for (const n of L) { const f = this['f_'+n], t = this.tex[n]; if (f) { gl.deleteTexture(f.t); gl.deleteFramebuffer(f.f); this['f_'+n] = null; } if (t) { gl.deleteTexture(t); delete this.tex[n]; } } }
  _float(name, f, four) {
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0); const t = this.tex[name] || (this.tex[name] = gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, four ? gl.RGBA16F : gl.RG16F, f.w, f.h, 0, four ? gl.RGBA : gl.RG, gl.FLOAT, f.data); this._params(gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR);
  }
  setMasks(m1, m2, seg, info) { this._float('dist', info.people ? seg.dist || (seg.dist = Shape.distField(seg.canvas, seg.img, seg.hair)) : { w:1, h:1, data:new Float32Array(2) }); this._image('m1', m1); this._image('m2', m2); this._image('seg', seg.canvas); this.info = info; this.segPx = [1 / seg.canvas.width, 1 / seg.canvas.height]; this.dirty = true; }
  setMakeup(tint, makeup, neck = Shape.mk(1, 1), fill = neck) { this.pore = (neck.pore || []).slice(0, 4); this._image('neck', neck); this._image('fill', fill); this._image('tint', tint, { premult: true }); this._image('makeup', makeup, { premult: true }); this.dirty = true; }
  /* mặt nạ tạo khối; null là không dùng */
  setContour(c) { this.hasCt = !!c; if (c) this._image('contour', c); this.dirty = true; }
  /* mặt nạ tóc, ảnh nền riêng: chỉ nạp lên card khi dùng tới */
  _lazy(name, img, mip) { const k = 'l_'+name; if (this[k] !== img || !this.tex[name]) { this._image(name, img || Shape.mk(1, 1), { mip }); this[k] = img; } return this.tex[name]; }
  setLut(data) {
    this.hasLut = !!data; if (!data) return;
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0);
    const t = this.tex.lut || (this.tex.lut = gl.createTexture()); gl.bindTexture(gl.TEXTURE_3D, t);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, LUT_N, LUT_N, LUT_N, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    this._params(gl.TEXTURE_3D, gl.LINEAR, gl.LINEAR);
  }
  setCurve(c) {
    const key = c ? JSON.stringify(c) : ''; if (!c && this.tex.curve) return; if (this.tex.curve && key === this.lastCurve) return; this.lastCurve = key;
    const gl = this.gl, t = this.tex.curve || (this.tex.curve = gl.createTexture()); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 256, 1, 0, gl.RGBA, gl.FLOAT, curveTable(c || {})); this._params(gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR);
  }
  setField(field) { this.hasField = !!field; if (field) this._float('field', field); }

  /* skin/color: giá trị -1..1; warp: {body, face, edge, lock, lockS, ys, yo}; opt.plain: nền mới không theo phần chỉnh màu */
  render(skin, color, warp, lutAmt, opt = {}) {
    if (this.gl.isContextLost()) { this.err = this.gl.CONTEXT_LOST_WEBGL; return; }
    const gl = this.gl, T = this.tex, base = Math.min(1600, this.srcMax || Math.max(this.w, this.h)), hairOn = skin.hair > 0 && !!this.hair, X = hairOn || skin.shine > 0 || this.hasCt, R = this._fbo('ret', this.w, this.h, false);
    const key = JSON.stringify(Object.keys(RETOUCH_KEYS).map(k => skin[k] || 0).concat(X_KEYS.map(k => skin[k] || 0), skin.hairColor || '')), swap = skin.bgNew > 0 && !!this.info.people, bg = swap || skin.bgBlur > 0 || skin.bgLight > 0 || BG_TONE.some(k => skin[k]) || (skin.scKind > 0 && skin.scAmt > 0); let out = R;
    // có nắn hình thì nền mới để riêng một lớp, chỉ người bị nắn
    const split = !swap ? 0 : opt.plain ? 2 : warp.body.length || warp.face.length || warp.edge || (this.hasField && !opt.noField) ? 1 : 0; let back = null;
    if (this.dirty || key !== this.lastSkin) {
      this._pass(X ? 'retouchX' : 'retouch', R.f, this.w, this.h,
        [['uSrc', T.src], ['uAB', this.f_ab.t], ['uMean', this.f_mean.t], ['uM1', T.m1], ['uM2', T.m2], ['uSeg', T.seg], ['uTint', T.tint], ['uMakeup', T.makeup], ['uNeck', T.neck], ['uFill', T.fill], ...(X ? [['uContour', this.hasCt ? T.contour : T.neck], ['uHair', this._lazy('hair', this.hair)]] : [])],
        (u) => {
          gl.uniform2f(u.uSegPx, ...this.segPx); gl.uniform1f(u.uNeckLod, Math.max(0, Math.log2(this.blurPx*1.5)));
          { const q = this.pore || [], A = new Float32Array(16), B = new Float32Array(12); q.forEach((p, i) => { A.set(p.slice(0, 4), i*4); B.set(p.slice(4, 7), i*3); }); gl.uniform1i(u.uPoreN, q.length); if (q.length) { gl.uniform4fv(u.uPoreA, A); gl.uniform3fv(u.uPoreB, B); } }
          gl.uniform1f(u.uLipMean, this.info.lipMean); gl.uniform3f(u.uFlash, ...(this.info.flash || [.5, .4, .7])); gl.uniform1f(u.uAspect, this.h / this.w); gl.uniform1f(u.uBase, base); gl.uniform3f(u.uSkinRef, ...this.info.skinRef);
          for (const k in RETOUCH_KEYS) gl.uniform1f(u[RETOUCH_KEYS[k]], skin[k] || 0);
          if (X) { for (const k of X_KEYS) gl.uniform1f(u[k], skin[k] || 0); if (!hairOn) gl.uniform1f(u.hair, 0); gl.uniform1f(u.uCt, this.hasCt ? 1 : 0); gl.uniform1f(u.uHairLum, this.info.hairLum || .15); gl.uniform3f(u.uHairC, ...rgb(skin.hairColor || '#6b4230')); }
        });
      this.lastSkin = key; this.dirty = false; this.lastBg = this.lastBlur = this.lastPre = '';
      if (this.strict) this._drop('mean', 'ab', 'm1', 'm2', 'tint', 'makeup', 'neck', 'fill', 'contour', 'hair');
    }
    if (bg) {
      // làm nhoè ở cỡ cố định nên bản lưu giống hệt bản xem trước
      const q = (this.fast ? 500 : 1000)/Math.max(this.w, this.h), bw = Math.max(8, Math.round(this.w*q)), bh = Math.max(8, Math.round(this.h*q));
      const A = this._fbo('bgA', bw, bh, true), B = this._fbo('bgB', bw, bh, true), D = out = this._fbo('dof', this.w, this.h, false), 
        keyOf = L => JSON.stringify([L.map(x => skin[x] ?? null), swap && skin.bgNew === 6 ? [warp.ys, warp.yo] : 0, bw]), k = split+keyOf([...BG_KEYS,...BLUR_KEYS,'scKind','bgEdge']), kb = keyOf(BLUR_KEYS), kp = keyOf(BLUR_KEYS.slice(1));
      // nền trơn hay đã mờ thì lớp nền nhỏ là đủ, đỡ bộ nhớ khi lưu ảnh lớn
      if (split) { const low = (skin.bgNew === 1 || skin.bgBlur > 0) && !(skin.bgLight > 0) && !(skin.scKind > 0 && skin.scAmt > 0); back = this._fbo('back', low ? bw : this.w, low ? bh : this.h, false); }
      if (k !== this.lastBg) {
        const set = u => { gl.uniform2f(u.uSegPx, ...this.segPx); gl.uniform2f(u.uOutPx, 1/bw, 1/bh); const rg = swap ? 0 : skin.bgRegion || 0, fc = (rg && this.info.flash) || this.info.focus || [.5, .5]; gl.uniform2f(u.uFocus, rg && skin.bgX != null ? skin.bgX : fc[0], rg && skin.bgY != null ? skin.bgY : fc[1]); gl.uniform1f(u.uPeople, this.info.people && !rg ? 1 : 0); gl.uniform1i(u.uBand, rg === 2 ? 1 : 0); gl.uniform1f(u.uSize, rg ? .08+.62*(skin.bgSize ?? .45) : .4); gl.uniform1f(u.uGround, rg || swap ? 0 : this.info.ground || 0); gl.uniform1f(u.uAspect, this.h/this.w);
          const G = GRAD[skin.bgNew-2], ph = skin.bgNew === 6 && this.photo, a = ph ? this.w/warp.yo[5]/(ph.width/ph.height) : 1; gl.uniform1fv(u.uKs, warp.ys.map(y => y/this.h)); gl.uniform1fv(u.uKo, warp.yo.map(y => y/warp.yo[5]));
          gl.uniform1i(u.uNewK, !swap ? 0 : ph ? 4 : G ? G[2] : 1); gl.uniform3f(u.uC1, ...rgb(G ? G[0] : skin.bgC || '#ffffff')); gl.uniform3f(u.uC2, ...rgb(G ? G[1] : '#ffffff')); gl.uniform2f(u.uFit, Math.min(1, a), Math.min(1, 1/a)); gl.uniform1f(u.bgEdge, skin.bgEdge || 0); gl.uniform1f(u.uBase, base);
          gl.uniform1i(u.bgShape, skin.bgShape || 0); gl.uniform1i(u.scKind, skin.scKind || 0); for (const x of BG_KEYS) gl.uniform1f(u[x], skin[x] || 0);
          if (!skin.bgShape || !this.half) gl.uniform1f(u.bgHl, 0); else if (skin.bgShape === 7 || skin.bgShape === 9) gl.uniform1f(u.bgHl, (skin.bgHl || 0)*.1); };
        const N = ['uNew', this._lazy('photo', swap && skin.bgNew === 6 ? this.photo : null, true)];
        if (skin.bgBlur > 0 && kb !== this.lastBlur) {
          if (kp !== this.lastPre) {
          this._pass('bgpre', A.f, bw, bh, [['uSrc', T.src], ['uSeg', T.seg], ['uRet', R.t], N], set);
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.generateMipmap(gl.TEXTURE_2D); this._params(gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); this.lastPre = kp; }
          this._pass('bokeh', B.f, bw, bh, [['uSrc', A.t], ['uRet', R.t]], set); this.lastBlur = kb;
        }
        const mix = (to, part) => this._pass('bgmix', to.f, to.w, to.h, [['uSrc', T.src], ['uSeg', T.seg], ['uRet', R.t], ['uBg', B.t], N], u => { set(u); gl.uniform1i(u.uPart, part); });
        mix(D, split ? 1 : 0); if (split) mix(back, 2); this.lastBg = k;
      }
    }
    if (this.strict) this._drop('src', 'seg', 'photo', 'bgA', 'bgB', ...(bg ? ['ret'] : []));
    const ops = [...warp.body, ...warp.face].slice(0, MAX_OPS), nb = Math.min(warp.body.length, MAX_OPS);
    this.opsData.fill(0); ops.forEach((o, i) => this.opsData.set(o, i * 12));
    gl.activeTexture(gl.TEXTURE0); const t = T.ops || (T.ops = gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 3, MAX_OPS, 0, gl.RGBA, gl.FLOAT, this.opsData);
    this._params(gl.TEXTURE_2D, gl.NEAREST, gl.NEAREST);
    if (!T.field) { this.setField({ w: 1, h: 1, data: new Float32Array(2) }); this.hasField = false; }
    if (warp.edge) { if (warp.edge !== this.lastEdge) { this._float('edge', warp.edge); this.lastEdge = warp.edge; } } else if (!T.edge) this._float('edge', { w:1, h:1, data:new Float32Array(2) });
    const wall = warp.lock && this.info.people && !split && ops.length+!!warp.edge ? warp.wall : null; if (wall && (wall !== this.lastWall || !T.wall)) { this._float('wall', wall, true); this.lastWall = wall; }
    if (!T.lut) { this.setLut(new Uint8Array(LUT_N ** 3 * 4)); this.hasLut = false; }
    this.setCurve(color.curve);
    const ow = this.w, oh = Math.max(1, Math.round(warp.yo[5]));
    if (this.canvas.width !== ow || this.canvas.height !== oh) { this.canvas.width = ow; this.canvas.height = oh; }
    this._pass('final', null, ow, oh,
      [['uSrc', out.t], ['uOps', T.ops], ['uField', T.field], ['uEdge', T.edge], ['uDist', T.dist], ['uLut', T.lut, true], ['uCurve', T.curve], ['uBack', back ? back.t : T.curve], ['uWall', wall ? T.wall : T.curve]],
      (u) => {
        gl.uniform1f(u.uHasWall, wall ? warp.wallK ?? 1 : 0); if (wall) gl.uniform4f(u.uWallBox, ...wall.box);
        gl.uniform2f(u.uIn, this.w, this.h); gl.uniform2f(u.uOut, ow, warp.yo[5]);
        gl.uniform1i(u.uBody, nb); gl.uniform1i(u.uFace, ops.length);
        gl.uniform1fv(u.uYs, warp.ys); gl.uniform1fv(u.uYo, warp.yo);
        gl.uniform1f(u.uHasField, this.hasField && !opt.noField ? 1 : 0);
        gl.uniform1f(u.uHasEdge, warp.edge ? 1 : 0); gl.uniform1i(u.uSplit, split); gl.uniform1f(u.uLock, warp.lock && this.info.people && !split ? 1 : 0); gl.uniform1f(u.uLockS, warp.lockS ?? 1);
        gl.uniform1f(u.uBase, base);
        for (const k of COLOR_KEYS) gl.uniform1f(u[k], color[k] || 0);
        const hs = HSL_KEYS.flat().map(k => color[k] || 0); gl.uniform1f(u.uHasHsl, hs.some(Boolean) ? 1 : 0); gl.uniform3fv(u.uHsl, hs); gl.uniform1f(u.uHasCurve, color.curve ? 1 : 0);
        gl.uniform1f(u.uLutAmt, this.hasLut ? lutAmt : 0);
      });
    const e = this.err = this.strict ? this._errors() : 0; if (e) console.error('WebGL error', e); if (this.strict) this._drop('ret', 'dof', 'back', ...Object.keys(T));
  }
  /* iPhone giới hạn tổng bộ nhớ canvas nên trả lại ngay */
  dispose() { const x = this.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); this.canvas.width = this.canvas.height = 1; }
}
window.Engine = Engine; window.LUT_N = LUT_N; Engine.GRAD = GRAD; Engine.HSL = HSL_KEYS; Engine.curveFn = curveFn;
})();
