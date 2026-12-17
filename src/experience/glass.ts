import { DataTexture, FloatType, Matrix4, NearestFilter, RGBAFormat, ShaderMaterial, Vector2, Vector3, type Texture } from 'three'
import P from '../data/bottle-profile.json'
import { ENV, NOISE, OUT } from './glsl'

/**
 * Vidro traçado por raios no espaço do objeto. Cada pixel entra no vidro, atravessa parede, líquido, ar e tubo,
 * refrata em cada fronteira e sai para o fundo real da cena. A forma é o mesmo perfil que gerou a malha no Blender.
 */
export const U = (y: number) => (y - P.center) / P.scale
export const Y0 = U(0), Y1 = U(941), N = 768
function profileTexture() {
  const d = new Float32Array(N * 4 * 4)
  ;[P.outer, P.inner].forEach((t, r) => {
    const s = Array.from({ length: N }, (_, i) => { const y = (i / (N - 1)) * 941; let k = t.findIndex((q) => q[0] >= y); if (k < 1) k = k === 0 ? 1 : t.length - 1
      const a = t[k - 1], b = t[k], f = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map((c) => (a[c] + (b[c] - a[c]) * f) / (c < 3 ? P.scale : 1)) })
    for (let pass = 0; pass < 3; pass++) for (let i = 1; i < N - 1; i++) for (let c = 0; c < 3; c++) s[i][c] = (s[i - 1][c] + 2 * s[i][c] + s[i + 1][c]) / 4
    const h = (941 / P.scale) / (N - 1)
    for (let i = 0; i < N; i++) { const a = s[Math.max(0, i - 2)], b = s[Math.min(N - 1, i + 2)], w = (Math.min(N - 1, i + 2) - Math.max(0, i - 2)) * h
      d.set([s[i][0], s[i][1], s[i][2], 0], (r * 2 * N + i) * 4); d.set([(b[0] - a[0]) / w, (b[1] - a[1]) / w, 0, 0], ((r * 2 + 1) * N + i) * 4) }
  })
  const x = new DataTexture(d, N, 4, RGBAFormat, FloatType); x.minFilter = x.magFilter = NearestFilter; x.needsUpdate = true; return x
}
const f = (v: number) => `(${v.toFixed(5)})`, px = (v: number) => f(v / P.scale)

export function glassMaterial(logo: Texture, cubeL: Texture, cubeD: Texture, tier: number, share?: ShaderMaterial['uniforms']) {
  const fine = !!share
  return new ShaderMaterial({
    defines: { EV: [4, 5, 6, 7][tier], ST: [12, 18, 26, 34][tier], AA: fine ? [1, 2, 3, 4][tier] : 0 },
    uniforms: share ?? { uProf: { value: profileTexture() }, uLogo: { value: logo }, uCubeL: { value: cubeL }, uCubeD: { value: cubeD }, uDark: { value: 0 }, uEnvRot: { value: 0 }, uEnvI: { value: 1 },
      uBg: { value: null }, uVP: { value: new Matrix4() }, uInv: { value: new Matrix4() }, uCam: { value: new Vector3() }, uView: { value: new Vector3(0, 0, -1) },
      uLiqN: { value: new Vector3(0, 1, 0) }, uLiqH: { value: U(P.fill) }, uSlosh: { value: 0 }, uT: { value: 0 }, uWrap: { value: 1 }, uPump: { value: 0 }, uSweep: { value: new Vector2(-9, 0) }, uGain: { value: 1 } },
    vertexShader: 'varying vec3 vO;varying vec3 vW;void main(){vO=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `precision highp float;precision highp sampler2D;
    uniform mat4 modelMatrix;uniform sampler2D uProf,uBg,uLogo;uniform mat4 uVP,uInv;uniform vec3 uCam,uView,uLiqN;uniform float uLiqH,uSlosh,uT,uWrap,uPump,uGain;uniform vec2 uSweep;varying vec3 vO,vW;
    ${ENV}${NOISE}
    const float YA=${f(Y0)},YB=${f(Y1)};
    vec4 pf(float y,int r){float t=clamp((y-YA)/(YB-YA),0.,1.)*${f(N - 1)};int i=int(min(t,${f(N - 2)}));return mix(texelFetch(uProf,ivec2(i,r),0),texelFetch(uProf,ivec2(i+1,r),0),t-float(i));}
    float gauge(vec2 q,float w){vec2 s=q*q;return mix(sqrt(sqrt(dot(s,s))),sqrt(s.x+s.y),w);}
    // >1 fora, <1 dentro; s devolve a menor semi-dimensão (passo seguro)
    float ext(vec3 p,out float s){vec4 f=pf(p.y,0);s=min(f.x,f.y);float r=gauge(p.xz/f.xy,f.z);return max(r,1.+max(p.y-YB,YA-p.y)/s);}
    float cav(vec3 p,out float s){vec4 f=pf(p.y,2);s=min(f.x,f.y);float r=gauge(p.xz/f.xy,f.z);return max(r,1.+(${f(U(126))}-p.y)/s);}
    vec3 nrm(vec3 p,int row){vec4 f=pf(p.y,row),g=pf(p.y,row+1);vec2 q=p.xz/f.xy,s=q*q;float a=max(sqrt(sqrt(dot(s,s))),1e-4),b=max(sqrt(s.x+s.y),1e-4);
      vec2 k=g.xy/f.xy;vec3 A=vec3(q.x*s.x/f.x,-(s.x*s.x*k.x+s.y*s.y*k.y),q.y*s.y/f.y)/(a*a*a),B=vec3(q.x/f.x,-(s.x*k.x+s.y*k.y),q.y/f.y)/b;vec3 n=mix(A,B,f.z);
      if(row==0){if(p.y>YB-.004)n=vec3(0,1,0);if(p.y<YA+.004)n=vec3(0,-1,0);}else if(p.y<${f(U(128.5))})n=vec3(0,-1,0);return normalize(n);}
    float fres(float c,float a,float b){float r=(a-b)/(a+b);r*=r;return r+(1.-r)*pow(1.-clamp(c,0.,1.),5.);}
    vec3 world(vec3 d){return normalize((modelMatrix*vec4(d,0.)).xyz);}

    vec3 outside(vec3 p,vec3 d,float l){vec3 w=world(d),e=env(w,l);float k=dot(w,uView);vec3 q=(modelMatrix*vec4(p,1.)).xyz+w*(2.6/max(k,.35));vec4 c=uVP*vec4(q,1.);vec2 u=c.xy/c.w*.5+.5;
      vec2 o=smoothstep(vec2(-.06),vec2(.02),u)*smoothstep(vec2(1.06),vec2(.98),u);return mix(e,textureLod(uBg,clamp(u,.002,.998),0.).rgb*uGain,smoothstep(.12,.55,k)*o.x*o.y);}
    // haste de plástico vertical: escurece na borda, acende no centro
    void rod(vec3 p,vec3 d,float L,float R,float a,float b,inout vec3 thr,inout vec3 col){vec2 o=p.xz,v=d.xz;float A=dot(v,v),B=dot(o,v),C=dot(o,o)-R*R,D=B*B-A*C;if(D<0.||A<1e-5)return;float t=(-B-sqrt(D))/A;if(t<0.||t>L)return;float y=p.y+d.y*t;if(y<a||y>b)return;
      vec2 n=(o+v*t)/R;float c=abs(dot(n,v)/sqrt(A)),rim=pow(1.-c,1.6);vec3 nn=vec3(n.x,0.,n.y);col+=thr*env(world(reflect(d,nn)),2.)*(.05+.22*rim);thr*=mix(vec3(.90,.91,.90),vec3(.50,.52,.52),rim);}
    float wrapTop(vec3 p){float t=${f(U(508))};return p.z>0.?t+${px(42)}*max(0.,1.-abs(p.x)/${px(100)}):t;}
    vec3 trace(vec3 o){
      vec3 ro=(uInv*vec4(uCam,1.)).xyz,d=normalize(o-ro),p=o,n=nrm(p,0);if(dot(n,d)>0.)n=-n;
      float F=fres(-dot(d,n),1.,1.5);vec3 rw=world(reflect(d,n)),col=env(rw,.6)*F*1.1,thr=vec3(1.-F);
      vec3 vw=normalize(vW-uCam);float sw=exp(-pow((o.x*.8+o.y*.35-uSweep.x)*3.2,2.))*uSweep.y;col+=sw*(.06+F*.9);
      d=refract(d,n,1./1.5);p+=d*.004;int m=0;float s,so;vec3 up=uLiqN;bool done=false;
      bool low=o.y<${f(U(112))};
      for(int e=0;e<EV;e++){
        if(low&&e>2)break; // a base maciça multiplica ressaltos: corta cedo e termina num brilho suave
        float L=0.,h=0.;bool hitIn=false,hitPl=false;
        if(m==0){ // parede de vidro: até sair ou tocar na cavidade
          for(int i=0;i<ST;i++){float a=ext(p+d*h,so),c=cav(p+d*h,s);if(a>=1.||c<=1.){hitIn=c<=1.&&a<1.;break;}L=h;h+=max(min((1.-a)*so,(c-1.)*s)*.95,.011);}
          float A=L,B=h;for(int i=0;i<5;i++){float M=(A+B)*.5;float a=ext(p+d*M,so),c=cav(p+d*M,s);if(a>=1.||c<=1.)B=M;else A=M;}h=B;
          thr*=exp(-h*vec3(.078,.036,.052));p+=d*h;
          vec3 q;float no;
          if(hitIn){q=nrm(p,2);q=dot(q,d)>0.?-q:q;bool liq=dot(p,up)<uLiqH;no=liq?1.361:1.;vec3 r=refract(d,q,1.5/no);if(r==vec3(0.)){d=reflect(d,q);p+=d*.006;}else{float k=fres(-dot(d,q),1.5,no);col+=thr*k*env(world(reflect(d,q)),1.)*.9;thr*=1.-k;d=r;p+=d*.006;m=liq?1:2;}}
          else{q=nrm(p,0);q=dot(q,d)>0.?-q:q;
            float wr=uWrap*step(${f(U(116))},p.y)*step(p.y,wrapTop(p));if(wr>.02){col+=thr*wr*vec3(.011)*(1.+2.*env(world(reflect(d,q)),4.));thr*=1.-wr;if(wr>.98){done=true;break;}}
            if(p.z>0.&&p.y>${f(U(500))}&&p.y<${f(U(710))})thr*=1.-.97*texture2D(uLogo,vec2(p.x/${px(660)}+.5,(p.y-${f(U(500))})/${px(210)})).r;
            vec3 r=refract(d,q,1.5);if(r==vec3(0.)){d=reflect(d,q);p+=d*.006;}else{float k=fres(-dot(d,q),1.5,1.);col+=thr*k*env(world(reflect(d,q)),1.5+float(e))*.5;col+=thr*(1.-k)*outside(p,r,1.+float(e)*1.1);done=true;break;}}
        }else{ // líquido ou ar
          float pl=1e3,dn=dot(d,up);float pd=dot(p,up)-uLiqH;if(abs(dn)>1e-4){float t=-pd/dn;if(t>.003)pl=t;}
          for(int i=0;i<ST;i++){float c=cav(p+d*h,s);if(c>=1.)break;L=h;h+=max((1.-c)*s*.95,.013);if(h>pl)break;}
          if(pl<h&&cav(p+d*pl,s)<1.){h=pl;hitPl=true;}else{float A=L,B=h;for(int i=0;i<5;i++){float M=(A+B)*.5;if(cav(p+d*M,s)>=1.)B=M;else A=M;}h=B;}
          rod(p,d,h,${px(P.tube.r)},${f(U(P.tube.y0))}+uPump,${f(U(P.tube.y1))}+uPump,thr,col);rod(p,d,h,${px(P.housing.r)},${f(U(P.housing.y0))}+uPump,${f(U(P.housing.y1))}+uPump,thr,col);
          if(m==1)thr*=exp(-h*vec3(.020,.070,.215));p+=d*h;float ni=m==1?1.361:1.;
          if(hitPl){float c=cav(p,s);vec3 rd=normalize(vec3(p.x,0.,p.z*3.)+1e-4);vec3 q=normalize(up-rd*smoothstep(.90,1.,c)*1.1+vec3(sin(p.x*9.+uT*3.1),0.,cos(p.z*17.-uT*2.6))*(.010+uSlosh*.10));q=dot(q,d)>0.?-q:q;float no=m==1?1.:1.361;vec3 r=refract(d,q,ni/no);
            if(r==vec3(0.)){d=reflect(d,q);d.y=dot(d,up)*(m==1?-1.:1.)<.01?d.y-(m==1?.03:-.03):d.y;d=normalize(d);p+=d*.008;}else{float k=fres(-dot(d,q),ni,no);col+=thr*k*env(world(reflect(d,q)),1.)*.8;thr*=1.-k;d=r;m=m==1?2:1;p+=d*.008;}}
          else{vec3 q=nrm(p,2);q=dot(q,d)>0.?-q:q;vec3 r=refract(d,q,ni/1.5);if(r==vec3(0.)){d=reflect(d,q);p+=d*.006;}else{float k=fres(-dot(d,q),ni,1.5);col+=thr*k*env(world(reflect(d,q)),1.)*.9;thr*=1.-k;d=r;p+=d*.006;m=0;}}
        }
        if(max(thr.r,thr.g)<.02){done=true;break;}
      }
      if(!done){vec3 wd=world(d);col+=thr*mix(env(wd,5.),env(vec3(wd.x,abs(wd.y)+.25,wd.z),6.),.55)*(low?.90:.95);}
      vec3 x=max(col-.86,0.);col=min(col,.86)+.14*(1.-exp(-x*4.));
      return min(col,1.);}
    // um raio por pixel; só onde a refração muda depressa se lançam mais, para as arestas não ficarem picotadas
    void main(){vec3 dx=dFdx(vO),dy=dFdy(vO),c=trace(vO);
      #if AA>0
      float l=dot(c,vec3(.3,.6,.1)),g=abs(dFdx(l))+abs(dFdy(l));
      if(g>.035){c=sqrt(c);for(int i=0;i<AA;i++){vec2 j=i==0?vec2(.33,-.17):i==1?vec2(-.33,.17):i==2?vec2(.17,.33):vec2(-.17,-.33);c+=sqrt(trace(vO+dx*j.x+dy*j.y));}c/=float(AA+1);c*=c;}
      #endif
      gl_FragColor=vec4(c,1.);${OUT}}`,
  })
}
