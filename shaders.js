/* すべての GLSL。world グループは反射用に上下反転して二度描かれるため、
   「水面より下を捨てる」判定は反転前の高さ vY で行う。 */
(function () {
  const COMMON = `
precision highp float;
uniform float uT,uFlip,uPx,uAsp,uDist,uPh,uLift,uClimb,uSpeed;
uniform vec3 uPtr,uKey,uAcc,uHor,uZen;
uniform vec3 uDay; uniform float uMoon;   // 昼・朝夕・満月の夜 / 月の満ち欠け(負なら使わない)
float moonLit(vec2 p){ p=vec2(.94*p.x-.34*p.y,.34*p.x+.94*p.y); float a=uMoon*6.2831853; return max(.045,smoothstep(-.04,.16,dot(vec3(p,sqrt(max(0.,1.-dot(p,p)))),vec3(sin(a),0.,-cos(a))))); }
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
vec3 path(float s){
  float a=max(0.,s-9.),k=.075,am=31.3,b=min(a,am),e=a-b,ph=k*b;
  float x=min(s,9.)+sin(ph)/k+cos(ph)*e+5.*(1.-cos(e*.085));
  float z=-(1.-cos(ph))/k-sin(ph)*e+.9*(sin(s*.05+uPh)-sin(uPh))*(1.-smoothstep(0.,20.,a));
  return vec3(x,.42+uLift+uClimb*a*a/(a+14.)+2.4*sin(e*.085),z);
}`;
  const SKYFN = `
uniform sampler2D uNeb; uniform vec3 uNA,uNB;
${Work.sky || `vec3 sky(vec3 d){
  vec2 uv=vec2(atan(d.x,-d.z)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5);
  vec4 n=texture2D(uNeb,uv);
  float up=smoothstep(-.02,.62,d.y);
  vec3 c=mix(uHor*.34,uZen*.8,up);
  float band=n.r;
  c+=uNA*band*band*.17+uNB*pow(n.g,2.5)*(.2+band)*.22;
  c+=(uNA*.5+vec3(.22))*pow(band,5.)*.13;
  c*=1.-.8*n.b*smoothstep(.1,.6,band+.25);
  c+=uHor*exp(-abs(d.y)*9.)*(.25+.45*n.a);
${Work.skyAdd || ''}  return c;
}`}`;
  const LENS = `
uniform vec3 uHoleDir; uniform float uHoleR,uHole;`;

  const S = { COMMON };
  S.full = `varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

  /* 起動時に一度だけ焼く: 天の川と星雲 (正距円筒) */
  S.nebula = `precision highp float; varying vec2 vUv;
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*ns(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
void main(){
  float ph=(vUv.x-.5)*6.2831853,th=(vUv.y-.5)*3.14159265;
  vec3 d=vec3(cos(th)*sin(ph),sin(th),-cos(th)*cos(ph));
  vec3 nb=normalize(cross(normalize(vec3(-.34,.30,-.9)),normalize(vec3(.62,.74,-.1))));
  vec3 w=vec3(fb(d*2.+3.),fb(d*2.+11.),fb(d*2.+23.))-.5;
  float q=dot(d+w*.34,nb), cloud=fb(d*4.2+w*2.5);
  float band=exp(-q*q*13.)*(.45+1.05*cloud);
  float col=fb(d*2.6+w*3.+40.);
  float rift=smoothstep(.46,.68,fb(d*5.+w*3.+70.))*exp(-pow(q*4.2+.12,2.));
  gl_FragColor=vec4(clamp(band,0.,1.3),col,rift,fb(vec3(d.x*7.,d.y*22.,d.z*7.)));
}`;
  /* 起動時に一度だけ焼く: 継ぎ目の無い波 (傾き xy, 高さ z) */
  S.waves = `precision highp float; varying vec2 vUv;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
void main(){vec2 g=vec2(0.);float z=0.;
 for(int i=0;i<46;i++){float f=float(i);vec2 k=floor((vec2(h1(f+1.),h1(f+7.3))*2.-1.)*(3.+f*.42)+.5);float l=max(length(k),1.);
  float a=1./pow(l,1.12),p=dot(k,vUv)*6.2831853+h1(f+3.7)*6.2831853;z+=a*sin(p);g+=a*cos(p)*k*.32;}
 gl_FragColor=vec4(g*.5,z*.32,1.);}`;

  S.skyV = `varying vec3 vD; void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  S.skyF = COMMON + SKYFN + LENS + `
varying vec3 vD; uniform vec3 uCamL;
void main(){
  if(vD.y<-45.){gl_FragColor=vec4(0.,0.,0.,1.);return;}   // 水面に隠れる所は計算しない
  vec3 d=normalize(vD-uCamL); float dark=1.,ring=0.;
  if(uHole>.001){
    float c=dot(d,uHoleDir),an=acos(clamp(c,-1.,1.)),rE=uHoleR*1.45*uHole;
    vec3 tg=normalize(d-uHoleDir*c+1e-5);
    float b=an-rE*rE/max(an,.01);
    d=normalize(uHoleDir*cos(b)+tg*sin(b));
    float x=an/uHoleR;
    dark=mix(1.,smoothstep(.97,1.06,x),uHole);
    dark*=mix(1.,.35+.65*smoothstep(1.,3.6,x),uHole);
    float side=.45+.55*dot(tg,normalize(vec3(-.7,.5,0.)));
    ring=(exp(-pow((x-1.045)*46.,2.))*2.6+exp(-pow((x-1.12)*13.,2.))*.35)*side*uHole;
  }
  gl_FragColor=vec4(sky(d)*dark+mix(uKey,vec3(1.,.72,.45),.55)*ring,1.);
}`;

  S.starV = COMMON + LENS + `
attribute vec4 aS; varying vec3 vC; varying float vY; uniform vec3 uCamL;
void main(){
  vec3 d=normalize(position); float amp=1.;
  if(uHole>.001){float c=dot(d,uHoleDir),b=acos(clamp(c,-1.,1.)),rE=uHoleR*1.45*uHole;
    float a=.5*(b+sqrt(b*b+4.*rE*rE));vec3 tg=normalize(d-uHoleDir*c+1e-5);d=uHoleDir*cos(a)+tg*sin(a);
    amp=1.+uHole*1.3*exp(-pow((a/uHoleR-1.4)*2.,2.));}
  vY=d.y;
  float tw=.72+.28*sin(uT*(1.+aS.z*3.)+aS.z*60.);
  vC=mix(vec3(.62,.76,1.),vec3(1.,.8,.6),aS.y)*aS.w*tw*amp*smoothstep(0.,.13,d.y)*(1.-.85*uDay.x);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(uCamL+d*420.,1.);
  gl_PointSize=max(1.,aS.x*uPx/1000.);
}`;
  S.dotF = `precision mediump float; varying vec3 vC; varying float vY;
void main(){ if(vY<0.)discard; vec2 q=gl_PointCoord-.5;float r=dot(q,q)*4.;float a=exp(-r*4.5)-.011;if(a<=0.)discard;gl_FragColor=vec4(vC*a,1.);}`;
  S.lineF = `precision highp float; varying vec3 vC; varying float vY; void main(){if(vY<0.)discard;gl_FragColor=vec4(vC,1.);}`;

  /* 六つの姿の動き(中身は作品ごと)。粒子と線で同じ関数を使うので、必ず一緒に動く */
  const ANIM = COMMON + `
uniform float uRot,uNoise;
vec2 r2(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
vec3 anim(vec3 p,vec4 d,float m,out float f){
  f=1.;
${Work.anim}  return p;
}
vec3 place(vec3 p,vec4 P){p.xz=r2(p.xz,uRot);return p*P.w+P.xyz;}
void touch(inout vec4 c,inout float gl){
  vec2 q=(c.xy/c.w-uPtr.xy)*vec2(uAsp,1.);float l=length(q),f=exp(-l*l*26.)*uPtr.z;
  c.xy+=normalize(q+1e-4)/vec2(uAsp,1.)*f*.075*c.w; gl+=f*1.1;
}`;
  /* 触れた跡: 粒は外へ弾け、渦を描いて戻る。鈴の音: 光の輪が姿の中を広がる */
  const HIT = `
uniform vec4 uHit[4]; uniform float uHitOn; uniform vec2 uChime;
float hitAt(int i,vec3 p,out float ag,out vec3 dv){ ag=uT-uHit[i].w; dv=p-uHit[i].xyz; return ag<0.||ag>5.?0.:exp(-dot(dv,dv)/60.); }
float chime(vec3 p,vec3 o){ float ag=uT-uChime.x; if(uChime.y<=0.||ag<0.||ag>4.)return 0.; float r=length(p-o)-ag*9.; return uChime.y*exp(-r*r*.07)*exp(-ag*1.1); }
void scatter(inout vec3 p,inout float gl,float s){
  if(uHitOn<.5)return; vec3 q=p;
  for(int i=0;i<4;i++){ float ag; vec3 dv; float g=hitAt(i,q,ag,dv); if(g<.004)continue;
    float f=ag*exp(-ag*1.5)*4.*g*(.5+h1(s*7.1)); vec3 n=normalize(dv+(vec3(h1(s*3.3),h1(s*5.9),h1(s*9.7))-.5)*7.);
    p+=n*f*3.4+cross(n,vec3(0.,1.,0.))*f*2.2+vec3(0.,f*.8*sin(s*90.+ag*4.),0.); gl+=g*exp(-ag*1.9)*.9; }
}`;
  S.figV = ANIM + HIT + `
attribute vec4 aColA,aColB,aDatA,aDatB; attribute vec3 aPosB; attribute float aSeed;
uniform float uMA,uMB,uMix,uInt; uniform vec4 uPA,uPB; varying vec3 vC; varying float vY;
void main(){
  float fa,fb,k=smoothstep(0.,1.,clamp(uMix*1.75-aSeed*.75,0.,1.));
  vec3 p; float f; vec4 col=aColA;
  if(k<=0.){p=place(anim(position,aDatA,uMA,fa),uPA);f=fa;}
  else{
    vec3 a=place(anim(position,aDatA,uMA,fa),uPA),b=place(anim(aPosB,aDatB,uMB,fb),uPB);
    float s1=h1(aSeed*3.1),s2=h1(aSeed*5.7),s3=h1(aSeed*9.3),an=s1*6.283+k*5.+uT*.4;
    vec3 c=vec3(mix(-26.,24.,s2),4.+s3*9.+sin(an)*(2.+4.*s1),-6.+cos(an)*(5.+7.*s1));
    p=mix(mix(a,c,k),mix(c,b,k),k); f=mix(fa,fb,k)+sin(k*3.1416)*.5; col=mix(aColA,aColB,k);
  }
  vY=p.y;
  float tw=.7+.3*sin(uT*(1.5+aSeed*4.)+aSeed*300.),gl=f*tw;
  gl+=f*chime(p,mix(uPA.xyz,uPB.xyz,k)); scatter(p,gl,aSeed);
  vec4 c=projectionMatrix*modelViewMatrix*vec4(p,1.); touch(c,gl);
  gl_Position=c;
  float sz=col.w*mix(uPA.w,uPB.w,k)*uPx/c.w,s=clamp(sz,1.35,90.);
  vC=col.rgb*gl*uInt*min(1.,sz*sz/(s*s)+.12); gl_PointSize=s;
}`;
  S.figLineV = ANIM + HIT + `
attribute vec3 aCol; attribute vec4 aDat; attribute float aRev; uniform float uM,uReveal,uInt; uniform vec4 uP; varying vec3 vC; varying float vY;
void main(){ float f; vec3 p=place(anim(position,aDat,uM,f),uP); vY=p.y;
  float v=uReveal*1.25-aRev, gl=f*smoothstep(0.,.12,v)*(1.+2.6*exp(-abs(v-.06)*16.)*step(uReveal,.999));
  gl*=1.+.7*chime(p,uP.xyz); if(uHitOn>.5)for(int i=0;i<4;i++){ float ag; vec3 dv; float g=hitAt(i,p,ag,dv); gl*=1.-.9*g*smoothstep(0.,.12,ag)*(1.-smoothstep(1.2,3.6,ag)); }
  vec4 c=projectionMatrix*modelViewMatrix*vec4(p,1.); float g2=0.; touch(c,g2); gl_Position=c; vC=aCol*(gl+g2*gl)*uInt; }`;

  /* 汽車: 漆と硝子の車体。窓だけが暖かい */
  S.trainV = COMMON + `attribute float aM,aId; varying vec3 vN,vW; varying vec2 vU; varying float vM,vI,vY;
void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;vU=uv;vM=aM;vI=aId;vY=w.y*uFlip;gl_Position=projectionMatrix*viewMatrix*w;}`;
  S.trainF = COMMON + SKYFN + `varying vec3 vN,vW; varying vec2 vU; varying float vM,vI,vY; uniform vec3 uKeyDir;
float head(vec2 p,vec2 c,float r){vec2 q=p-c;float a=length(q*vec2(1.,.86))-r;vec2 b=q+vec2(0.,r*2.35);float s=length(b*vec2(.62,1.))-r*1.25;return min(a,s);}
void main(){
  if(vY<0.)discard;
  vec3 n=normalize(vN),v=normalize(cameraPosition-vW); if(dot(n,v)<0.)n=-n; n.y*=uFlip; v.y*=uFlip;
  float M=floor(vM+.5); vec3 c;
  if(M==2.){
    vec2 p=vU; float edge=smoothstep(0.,.07,p.x)*smoothstep(0.,.07,1.-p.x)*smoothstep(0.,.05,p.y)*smoothstep(0.,.05,1.-p.y);
    float lamp=.55+.75*exp(-dot(p-vec2(.5,1.),p-vec2(.5,1.))*3.);
    c=mix(vec3(1.,.42,.12),vec3(1.,.74,.36),p.y)*lamp*(.94+.06*sin(uT*3.+vI*7.));
    float d=1.; vec2 q=(p-.5)*vec2(.84,1.);
    if(vI==3.){d=min(head(q,vec2(-.17,-.12),.105),head(q,vec2(.16,-.08),.115));}
    else if(h1(vI+2.)>.55){float o=h1(vI+5.);d=head(q,vec2((o-.5)*.4,-.12+.05*o),.11);}
    c*=mix(.1,1.,smoothstep(-.012,.016,d));
    float cur=smoothstep(.12,.1,min(p.x,1.-p.x)+.03*sin(p.y*9.)*(1.-p.y)); c=mix(c,c*vec3(.55,.2,.16),cur*.8);
    c*=1.-.75*smoothstep(.02,.012,abs(p.y-.72)); c*=edge*1.55;
  } else if(M==3.){ c=vec3(1.,.86,.6)*4.2; }
  else if(M==7.){ c=vec3(1.,.12,.06)*2.6; }
  else {
    vec3 b=M==1.?vec3(.62,.4,.14):M==4.?vec3(.32,.03,.025):M==5.?vec3(.02,.028,.045):M==6.?vec3(.014,.05,.06):M==8.?vec3(.40,.44,.52):M==9.?vec3(.13,.058,.022):M==10.?vec3(.025,.17,.11):M==11.?vec3(.03,.06,.26):M==12.?vec3(.46,.27,.19):M==13.?vec3(.40,.13,.03):M==14.?vec3(.42,.10,.20):vec3(.012,.015,.024);
    float F=pow(1.-max(dot(n,v),0.),4.); vec3 r=reflect(-v,n);
    vec3 env=sky(normalize(r))*(r.y>0.?1.:.35);
    float kl=max(dot(n,uKeyDir),0.),fl=max(dot(n,normalize(vec3(.35,.75,.7))),0.);
    float sp=pow(max(dot(r,uKeyDir),0.),26.),s2=pow(max(dot(r,normalize(vec3(.4,.7,.6))),0.),40.);
    vec3 cool=vec3(.5,.68,1.);
    c=b*(uKey*kl*2.2+cool*(fl*1.15+.22));
    c+=env*(M==1.?b*4.:vec3(.22+1.1*F)); c+=uKey*(sp*.55+F*.4)+cool*s2*(M==1.?.8:.3);
    c+=vec3(1.,.5,.18)*b*exp(-abs(vW.y*uFlip-1.4)*1.2)*.5;
  }
  gl_FragColor=vec4(c,1.);
}`;
  S.trainLineV = COMMON + `attribute float aM; varying vec3 vC; varying float vY;
void main(){vec4 w=modelMatrix*vec4(position,1.);vY=w.y*uFlip;vec4 c=projectionMatrix*viewMatrix*w;c.z-=.0006*c.w;gl_Position=c;
 float sh=.6+.4*sin(position.x*1.7-uT*1.4+position.y*2.); vC=(aM==1.?vec3(1.,.72,.34)*.5:mix(vec3(.55,.8,1.),uKey,.45)*.34)*sh;}`;
  S.trainDotV = COMMON + `varying vec3 vC; varying float vY; attribute float aSeed;
void main(){vec4 w=modelMatrix*vec4(position,1.);vY=w.y*uFlip;vec4 c=projectionMatrix*viewMatrix*w;c.z-=.001*c.w;gl_Position=c;
 float t=pow(.5+.5*sin(uT*(.7+aSeed*2.5)+aSeed*400.),6.);vC=mix(vec3(.75,.9,1.),uKey,.35)*t*.7;gl_PointSize=clamp((.022+.05*aSeed*aSeed)*uPx/c.w*(1.+t),1.,14.);}`;

  /* 汽笛の煙: 発生時刻だけ持つ粒子 */
  S.steamV = COMMON + `attribute vec4 aS; uniform vec3 uChim; uniform float uSpark,uHole,uThin; varying vec3 vC; varying float vY;
void main(){
  float life=mix(4.2,8.5,aS.y),k=fract(uT/life+aS.x),a=k*life,cy=floor(uT/life+aS.x),q=h1(aS.z*91.+cy);
  float puff=.5+.5*sin((uT-a)*4.2);
  vec3 p=uChim; float up=1.-exp(-a*.9);
  p.x-=(uSpeed*.8)*a*(.55+.45*up)+.25*a*a*.1; p.y+=up*(1.9+q*1.5)+a*(.24+.2*q);
  float sp=.09+.5*sqrt(a)*(.45+q*.5); float an=aS.w*6.283+a*(.5+q)*(q>.5?1.:-1.);
  p+=vec3(cos(an)*sp*.8,sin(an)*sp*.7,sin(an*1.3+q*5.)*sp*.8);
  p.z+=-.05*a*a*.4; p+=.3*k*sin(vec3(uT*.7+p.x*.8,uT*.5+p.x*.6,uT*.6+p.x*.7));
  vec4 w=modelMatrix*vec4(p,1.); vY=p.y; gl_Position=projectionMatrix*viewMatrix*w;
  float fade=smoothstep(0.,.03,k)*pow(1.-k,1.6);
  if(uSpark>.5){ float t=pow(.5+.5*sin(uT*6.*aS.y+aS.z*90.),3.);
    vC=mix(vec3(1.,.55,.2),mix(uKey,vec3(1.),.4),smoothstep(0.,.3,k))*fade*(.35+1.8*t); gl_PointSize=clamp((.035+.06*aS.z*aS.z)*uPx/gl_Position.w,1.,16.); }
  else { vC=mix(vec3(1.,.56,.26)*1.1,mix(uKey*.55+.18,uHor+.12,.4),smoothstep(0.,.16,k))*fade*(.35+.65*puff)*.030*uThin;
    gl_PointSize=min((.45+1.75*sqrt(a))*(.6+q*.7)*uPx/gl_Position.w,360.); }
  vC*=1.-.85*uHole*smoothstep(.12,.4,k);
}`;
  S.steamF = `precision highp float; varying vec3 vC; varying float vY; uniform float uSpark;
void main(){if(vY<0.)discard;vec2 q=gl_PointCoord-.5;float r=dot(q,q)*4.;if(r>1.)discard;float a=uSpark>.5?exp(-r*4.5)-.011:(1.-r)*(1.-r);gl_FragColor=vec4(vC*a,1.);}`;
  S.beamV = COMMON + `varying vec3 vN,vW; varying float vL,vY; void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vY=w.y*uFlip;vL=uv.y;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
  S.beamF = COMMON + `varying vec3 vN,vW; varying float vL,vY; void main(){if(vY<0.)discard;float f=abs(dot(normalize(vN),normalize(cameraPosition-vW)));
 gl_FragColor=vec4(vec3(1.,.8,.52)*pow(f,2.2)*pow(clamp(vL,0.,1.),2.4)*.2,1.);}`;

  /* 線路 */
  S.railV = COMMON + `attribute vec4 aR; varying vec3 vC; varying float vY;
void main(){ float s=aR.x; if(aR.w>.5)s-=fract(uDist/.8)*.8;
  vec3 p=path(s),q=path(s+.05); float far=1./(1.+max(s-22.,0.)*.06);vec3 t=normalize(q-p),n=normalize(vec3(-t.z,0.,t.x));
  p+=n*aR.y; p.y+=aR.z; vY=p.y; vec4 w=modelMatrix*vec4(p,1.);gl_Position=projectionMatrix*viewMatrix*w;
  float e=smoothstep(-60.,-25.,s)*(1.-smoothstep(70.,104.,s)),run=exp(-pow(fract(s*.021-uT*.13)-.5,2.)*90.);
  float sky=smoothstep(8.,30.,s);
  vC=mix(vec3(.5,.75,1.),uKey,.4)*e*far*(aR.w>.5?.3+.35*sky:.55+1.3*run+.4*sky); }`;

  /* 燐光の三角標: 遠いものは橙や黄いろ、近いものは青白く */
  S.markV = COMMON + `attribute vec4 aB; uniform float uDot; varying vec3 vC; varying float vY;
void main(){ float x=mod(aB.x-uDist+80.,160.)-80.; vec3 p=position; float a=aB.w*6.283; p.xz=vec2(cos(a)*p.x-sin(a)*p.z,sin(a)*p.x+cos(a)*p.z);
  p=p*aB.z+vec3(x,0.,aB.y); vY=p.y+.01; vec4 w=modelMatrix*vec4(p,1.);gl_Position=projectionMatrix*viewMatrix*w;
  float far=smoothstep(-9.,-34.,aB.y); vec3 c=mix(vec3(.55,.82,1.),mix(vec3(1.,.5,.16),vec3(1.,.82,.3),step(.5,aB.w)),far);
  float f=(1.-smoothstep(56.,78.,abs(x)))*(.8+.2*sin(uT*1.5+aB.w*40.));
  vC=c*f*(uDot>.5?1.7:.42-.22*position.y); gl_PointSize=clamp(.42*uPx/gl_Position.w,2.,60.); }`;

  /* 川面を流れる星 と 速度線 */
  S.riverV = COMMON + `attribute vec4 aS; varying vec3 vC; varying float vY;
void main(){ float cx=cameraPosition.x,x=mod(aS.x*96.-uDist*(.92+.16*aS.w)-cx+48.,96.)-48.+cx; float z=mix(7.6,-46.,pow(aS.y,1.5));
  z+=sin(x*.13+uDist*.13+aS.z*6.)*1.2; vec3 p=vec3(x,.05+.05*sin(uT+aS.z*30.)+aS.w*aS.w*aS.w*.8,z); vY=1.;
  vec4 w=modelMatrix*vec4(p,1.);gl_Position=projectionMatrix*viewMatrix*w;
  float t=pow(.5+.5*sin(uT*(.8+aS.z*2.)+aS.w*200.),4.);
  vC=mix(vec3(.45,.7,1.),mix(uKey,vec3(.62,.4,1.),step(.66,aS.z)),.6)*(.12+t*1.05)*(1.-smoothstep(34.,48.,abs(x-cx)));
  gl_PointSize=clamp((.03+.07*aS.w*aS.w)*uPx/gl_Position.w,1.,18.);}`;
  S.streakV = COMMON + `attribute vec4 aS; attribute float aE; varying vec3 vC; varying float vY;
void main(){ float x=mod(aS.x*160.-uDist*(1.+aS.w)+80.,160.)-80.+aE*(uSpeed-2.)*.34; vec3 p=vec3(x,.3+aS.y*22.,mix(7.,-34.,aS.z)); vY=p.y;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); vC=mix(vec3(.7,.85,1.),uKey,.5)*clamp((uSpeed-4.)*.05,0.,.7)*aE*(1.-smoothstep(60.,80.,abs(x)));}`;

  /* 水面 */
  S.waterV = `varying vec3 vW; void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  S.waterF = COMMON + (Work.water || `varying vec3 vW; uniform sampler2D uRefl,uWave; uniform vec2 uRes; uniform vec4 uRip[10]; uniform float uRipOn; uniform vec3 uKeyDir;
void main(){
  float px=vW.x+uDist; vec2 p=vec2(px,vW.z);
  vec3 a=texture2D(uWave,p/vec2(16.,11.)+vec2(uT*.010,uT*.008)).xyz,b=texture2D(uWave,p/vec2(6.,3.6)+vec2(-uT*.016,uT*.022)).xyz,c=texture2D(uWave,p/vec2(2.4,1.5)+vec2(uT*.03,-uT*.034)).xyz;
  vec3 V=cameraPosition-vW; float D=length(V); vec3 v=V/D;
  float near=1./(1.+D*.018); vec2 s=(a.xy*.42+b.xy*.36+c.xy*.3*near); float glow=0.;
  if(uRipOn>.5)for(int i=0;i<10;i++){ vec4 r=uRip[i]; if(r.w<=0.)continue; float t=uT-r.z; vec2 q=vW.xz-r.xy; float d=length(q)+1e-3,w=d-t*2.7;
    float e=exp(-w*w*1.1)*exp(-t*.75)*r.w; s+=q/d*cos(w*6.5)*e*1.5; glow+=e*(.5+.5*cos(w*6.5))*smoothstep(0.,.25,t); }
  vec3 n=normalize(vec3(-s.x*.2,1.,-s.y*.2));
  float F=.05+.95*pow(1.-max(dot(n,v),0.),4.);
  vec2 uv=gl_FragCoord.xy/uRes; vec2 o=vec2(s.x*.022,s.y*.055)*(.35+.65*near); vec3 R=vec3(0.);
  for(int i=0;i<5;i++){ float k=float(i)-1.; R+=texture2D(uRefl,clamp(uv+o*(1.+.35*k)+vec2(0.,k*.006*(1.+abs(s.y))),.002,.998)).rgb; }
  R*=.2;
  vec3 deep=uZen*.6+uHor*.09+vec3(.001,.005,.012);
  vec3 col=deep+R*(.28+.72*F);
  float cr=smoothstep(.25,1.15,a.z*.55+b.z*.6+c.z*.4);
  col+=mix(vec3(.30,.16,.75),uKey,.3)*cr*cr*.13*near;
  vec3 L=normalize(vec3(uKeyDir.x,.34,uKeyDir.z)); vec3 n2=normalize(vec3(-s.x*.42,1.,-s.y*.42));
  float g=pow(max(dot(reflect(-v,n2),L),0.),90.);
  vec3 ir=.55+.45*cos(6.2831*(vec3(0.,.33,.67)+s.x*.6+vW.z*.06+dot(n2,v)*2.));
  col+=mix(uKey,ir,.6)*g*.6;
  col+=mix(uKey,vec3(.8,.9,1.),.4)*glow*.55;
  float ed=(vW.z-8.6-.5*sin(px*.2618)-.25*sin(px*.7854+1.)); col+=mix(uKey,vec3(.7,.85,1.),.5)*exp(-abs(ed+.35+.2*sin(uT*.7+px*.5236))*7.)*.16;
  col=mix(col,uHor*.45,1.-exp(-max(D-30.,0.)*.0075));
  gl_FragColor=vec4(col,1.);
}`);

  /* 手前の河原・芒・りんどう */
  const SHORE = `float shoreY(float x,float z){float px=x+uDist;float e=z-8.6-.5*sin(px*.2618)-.25*sin(px*.7854+1.);return smoothstep(-.6,5.,e)*(.62+.18*sin(px*.3927+z*.4))-.04;}`;
  S.shoreV = COMMON + SHORE + `varying vec3 vW; void main(){vec4 w=modelMatrix*vec4(position,1.);w.y=shoreY(w.x,w.z);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  S.shoreF = COMMON + `varying vec3 vW; float hh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);}
void main(){ vec2 p=vec2(mod(vW.x+uDist,96.),vW.z)*7.,i=floor(p),f=fract(p)-.5; float r=hh(i),t=pow(.5+.5*sin(uT*(1.+r*2.)+r*90.),8.);
  float st=smoothstep(.34,.0,length(f+vec2(r-.5,hh(i+9.)-.5)*.5))*step(.86,r);
  float fd=1.-smoothstep(10.,26.,length(cameraPosition-vW));
  vec3 c=${Work.ground || 'uHor*.05+vec3(.003,.005,.009)'}+st*fd*(.05+t*.6)*mix(uKey,r>.95?vec3(1.,.7,.3):vec3(.6,.8,1.),.6);
  gl_FragColor=vec4(c,1.);}`;
  S.grassV = COMMON + SHORE + `attribute vec2 aB; attribute vec4 aI; uniform vec3 uWind; uniform float uWr,uKind; varying vec3 vC; varying float vD;
void main(){
  float cx=cameraPosition.x,x=mod(aI.x-uDist-cx+24.,48.)-24.+cx,z=aI.y,h=position.y,sc=aI.z;
  float a=aI.w*6.283; vec3 p=position; p.xz=vec2(cos(a)*p.x-sin(a)*p.z,sin(a)*p.x+cos(a)*p.z); p*=sc;
  float wv=sin(uT*1.25+x*.55+z*.4)+.5*sin(uT*2.3+x*1.3+aI.w*6.);
  vec2 b=vec2(-.10-.012*uSpeed+wv*.075,wv*.03); vec2 q=vec2(x,z)-uWind.xy; float dl=length(q); b+=q/(dl+.3)*exp(-dl*dl*.35)*uWind.z*.7;
  p.xz+=b*h*h*sc*(uKind>.5?.5:1.); p.y-=dot(b,b)*h*h*sc*.4;
  p+=vec3(x,shoreY(x,z)-.03,z); vec4 w=modelMatrix*vec4(p,1.); gl_Position=projectionMatrix*viewMatrix*w; vD=length(cameraPosition-w.xyz);
  if(uKind>.5) vC=aB.x>.5?mix(${Work.flower || 'vec3(.05,.015,.22),vec3(.34,.17,.80)'},aB.y*aB.y)*(.55+.45*sin(atan(position.x,position.z)*5.+1.))*(.8+.2*sin(uT*.9+aI.w*30.)):vec3(.01,.03,.035);
  else vC=aB.x>.5?(mix(uKey,vec3(.8,.88,1.),.55)*(.10+.42*aB.y)):mix(vec3(.003,.006,.010),uKey*.05+vec3(.01,.018,.026),h*.8);
}`;
  S.grassF = `precision highp float; varying vec3 vC; varying float vD; void main(){float a=smoothstep(1.6,3.4,vD);if(a<fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453))discard;gl_FragColor=vec4(vC,1.);}`;

  /* 車窓の内側: 木の窓枠と、外を見る二人 */
  S.frameV = `varying vec2 vP; void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  S.frameF = COMMON + `varying vec2 vP; uniform float uHalf; float n1(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float boy(vec2 p,float r,float cap){
  float an=atan(p.x,p.y), tuft=.05*sin(an*7.+cap*2.)+.035*sin(an*17.+1.)+.02*sin(an*31.);
  float hair=length((p-vec2(0.,r*.08))*vec2(1.,.93))-r*(1.04+tuft*(1.-cap*step(0.,p.y)));
  float nape=box(p+vec2(0.,r*.62),vec2(r*.66,r*.44),r*.3)+r*.07*sin(p.x/r*13.);
  float ear=min(length((p-vec2(r*1.02,-.2*r))*vec2(1.3,1.)),length((p+vec2(r*1.02,.2*r))*vec2(1.3,1.)))-r*.17;
  float nk=box(p+vec2(0.,r*1.25),vec2(r*.36,r*.5),.008);
  float col=box(p+vec2(0.,r*1.62),vec2(r*.62,r*.17),r*.08);
  float sh=length(max(abs(p+vec2(0.,r*4.35))-vec2(r*.75,r*1.35),0.)*vec2(.92,1.))-r*1.32;
  float d=min(min(min(hair,nape),min(ear,nk)),min(sh,col));
  if(cap>.5){ float c=length((p-vec2(0.,r*.62))*vec2(.80,1.35))-r*.98; c=max(c,-(p.y-r*.18)); d=min(d,min(c,box(p-vec2(0.,r*.30),vec2(r*1.07,r*.15),r*.05))); }
  return d; }
void main(){
  vec2 p=vP; float d=box(p-vec2(0.,.03),vec2(uHalf,.40),.05);
  float b=min(boy(p-vec2(-.15,-.235),.056,0.),boy(p-vec2(.055,-.215),.060,1.));
  if(d<0.&&b>0.){ float gl=smoothstep(.55,1.,fract((p.x*.8+p.y)*1.1+.1))*.012; gl_FragColor=vec4(vec3(1.,.7,.4)*gl+vec3(1.,.6,.3)*exp(d*60.)*.03,.02+exp(d*90.)*.3); return; }
  vec3 c;
  if(b<=0.){ c=vec3(.006,.007,.012)+mix(uKey,vec3(.8,.9,1.),.3)*exp(b*150.)*.55*smoothstep(-.45,-.1,p.y)*smoothstep(-.02,.02,-d+.02)+vec3(1.,.5,.2)*.012; }
  else { float gr=n1(vec2(floor(p.x*260.+sin(p.y*7.)*3.),1.))*.35+n1(vec2(floor(p.x*70.+sin(p.y*4.)*2.),4.))*.4;
    float lamp=.25+1.1*exp(-dot(p-vec2(0.,.85),p-vec2(0.,.85))*2.2);
    c=mix(vec3(.05,.018,.008),vec3(.13,.052,.02),gr)*lamp;
    float bev=exp(-abs(d-.012)*130.); c+=vec3(.9,.48,.18)*bev*.16*lamp; c*=.45+.55*smoothstep(0.,.05,d);
    c+=uKey*exp(-d*70.)*.10; c+=vec3(.8,.45,.15)*exp(-abs(d-.075)*260.)*.10; }
  gl_FragColor=vec4(c,1.);
}`;

  /* 流れ星 */
  S.meteorV = `attribute vec4 aC; varying vec3 vC; varying float vY; void main(){vC=aC.rgb*aC.a;vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

  /* 後処理 */
  S.down = `precision mediump float; varying highp vec2 vUv; uniform sampler2D tA; uniform highp vec2 uPxl; uniform float uFirst;
vec3 s(highp vec2 o){vec3 c=texture2D(tA,vUv+o*uPxl).rgb; if(uFirst>.5){c=min(c,vec3(12.));float l=max(c.r,max(c.g,c.b));c*=max(0.,l-.32)/(l+.45);} return c;}
void main(){vec3 c=s(vec2(0.))*.25+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625;gl_FragColor=vec4(c,1.);}`;
  S.up = `precision mediump float; varying highp vec2 vUv; uniform sampler2D tA; uniform highp vec2 uPxl; uniform float uK;
void main(){vec3 c=texture2D(tA,vUv).rgb*4.;highp vec4 o=vec4(1.,1.,-1.,0.)*uPxl.xyxy;
 c+=(texture2D(tA,vUv+o.xw).rgb+texture2D(tA,vUv+o.zw).rgb+texture2D(tA,vUv+o.wy).rgb+texture2D(tA,vUv-o.wy).rgb)*2.;
 c+=texture2D(tA,vUv+o.xy).rgb+texture2D(tA,vUv-o.xy).rgb+texture2D(tA,vUv+o.zy).rgb+texture2D(tA,vUv-o.zy).rgb;gl_FragColor=vec4(c/16.*uK,1.);}`;
  S.rays = `precision mediump float; varying highp vec2 vUv; uniform sampler2D tA; uniform highp vec2 uSun;
void main(){highp vec2 d=(uSun-vUv)*.035,u=vUv;vec3 c=vec3(0.);float w=1.;for(int i=0;i<22;i++){u+=d;c+=texture2D(tA,u).rgb*w;w*=.92;}gl_FragColor=vec4(c/11.,1.);}`;
  S.final = `precision highp float; varying vec2 vUv; uniform sampler2D tA,tB,tR; uniform float uT,uAsp,uBloom,uRay,uFade,uFlash; uniform vec3 uKey; uniform vec2 uShade;   // アイコンの後ろの影(濃さ, 場所 1=下の段 2=下半分 3=上と下)
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 q=vUv-.5; float r2=dot(q*vec2(min(uAsp,1.6)/1.3,1.),q*vec2(min(uAsp,1.6)/1.3,1.)); vec2 ca=q*r2*.0035;
  vec3 c=vec3(texture2D(tA,vUv+ca).r,texture2D(tA,vUv).g,texture2D(tA,vUv-ca).b);
  c=min(c,vec3(20.))+texture2D(tB,vUv).rgb*uBloom+texture2D(tR,vUv).rgb*uRay;
  c+=uKey*uFlash*.25*exp(-r2*3.);
  c*=1.06*(1.-.66*smoothstep(.12,.62,r2)); c=aces(c);
  c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.12);
  c+=(fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.022;
  if(uShade.x>0.){ float y=vUv.y,m=uShade.y>1.5&&uShade.y<2.5?1.-smoothstep(.40,.70,y):1.-smoothstep(.12,.32,y); if(uShade.y>2.5)m=max(m,smoothstep(.66,.88,y)); c*=1.-uShade.x*m; }
  gl_FragColor=vec4(c*uFade,1.);
}`;
  window.GLSL = S;
})();
