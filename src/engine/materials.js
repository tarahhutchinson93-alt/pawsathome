/**
 * Materials
 */
import * as THREE from 'three';
import { color } from '../core/helpers.js';

export const FUR_VERTEX_HEADER =
  'attribute float fur;attribute vec4 reg;varying vec3 vP;varying vec4 vReg;varying vec3 vN0;\n';
export const NOISE_GLSL = `float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}\n`;

export const matte = (c, o = {}) =>
  new THREE.MeshLambertMaterial({
    color: c,
    ...o,
  });

export const baseMaterial = new THREE.MeshLambertMaterial({
  vertexColors: true,
});

export /* fur knows which garments cover it (so it never pokes through) and where the toes part */
const TOE_GLSL = `float toe(vec3 p){float f=step(0.,p.z),cz=mix(G.y,E.z,f),w=E.x,x=(abs(p.x)-mix(E.w,E.y,f))/w,dz=p.z-cz;float k=smoothstep(.35*w,.95*w,dz)*smoothstep(.1,.05,p.y);float l=min(min(abs(x+.52),abs(x)),abs(x-.52));return k*(1.-smoothstep(.03,.12,l));}
float nail(vec3 p){if(G.z<.5)return 0.;float f=step(0.,p.z),cz=mix(G.y,E.z,f),w=E.x,x=(abs(p.x)-mix(E.w,E.y,f))/w,dz=(p.z-cz)/w;float c=x<-.52?-.78:x<0.?-.27:x<.52?.27:.78;vec2 d=vec2((x-c)/.13,(p.y-w*.46)/(w*.17));return step(dot(d,d),1.)*step(.75,dz);}\n`;

export const toeUniforms = (M) => ({
  E: {
    value: new THREE.Vector4(M.pw, M.Rb * 0.62, M.B.fLp[2], M.Rb * 0.68),
  },
  G: {
    value: new THREE.Vector4(0, M.B.rLt[2], M.cat ? 0 : 1, 0),
  },
  D: {
    value: new THREE.Vector4(M.H, M.hz, M.rz, M.Rb),
  },
});

export const FUR_PATTERN_GLSL = {
  plush:
    'vec3 q=vP*138.,c=floor(q),f=fract(q)-.5;float r=h31(c);bool cut=vS>.25+r*.75||dot(f,f)>.7*(1.12-vS);float sh=(.9+.17*h31(c+7.));',
  smooth:
    'vec3 q=vP*185.;q.yz=mat2(.8,.6,-.6,.8)*q.yz;q.z*=.42;vec3 c=floor(q),f=fract(q)-.5;f.z*=.6;float r=h31(c);bool cut=vS>.45+r*.55||dot(f,f)>.8*(1.2-vS);float sh=(.95+.09*h31(c+7.));',
  curl: 'vec3 q=vP*62.+sin(vP.yzx*70.)*.6,c=floor(q),f=fract(q)-.5;float r=h31(c);bool cut=vS>.25+r*.75||dot(f,f)>.62*(1.12-vS);float sh=(.82+.3*h31(c+7.))*(1.08-.5*dot(f,f));',
  wire: 'vec3 q=vP*104.+(h31(floor(vP*40.))-.5)*.9,c=floor(q),f=fract(q)-.5;float r=h31(c);bool cut=vS>.12+r*.88||dot(f,f)>.55*(1.1-vS);float sh=.74+.46*h31(c+7.);',
  silky:
    'float al=dot(vP,vec3(0.,-.83,-.557)),cz=dot(vP,vec3(0.,-.557,.83)),wv=sin(al*64.+vP.x*9.+cz*11.)*WV;vec2 q=vec2(vP.x,cz)*128.+wv*2.6;float lk=h31(floor(vec3(q*.22,2.))),st=h31(vec3(floor(q),5.));vec3 c=vec3(floor(q),floor(al*11.+st*4.));vec2 f=fract(q)-.5;float r=h31(c);bool cut=vS>.38+r*.62||dot(f,f)>.52*(1.1-vS);float sh=(.8+.3*st)*(.9+.18*lk)*(1.+.13*cos(al*64.+vP.x*9.+cz*11.)*WV);',
};

export const FUR_DIRECTION_GLSL = {
  plush: 'vec3(0.,-.45,-.35)*shell*shell*.8',
  smooth: 'vec3(0.,-.4,-.5)*shell*.9',
  curl: 'vec3(0.,-.45,-.35)*shell*shell*.1',
  wire: 'vec3(0.,-.3,-.1)*shell*shell*.35',
  silky: 'vec3(0.,-.85,-.4)*shell*shell*1.05',
};

export const coatTypeOf = (b) => (FUR_PATTERN_GLSL[b.ct] ? b.ct : b.curl ? 'curl' : 'plush');

/** `trim` is how long the coat has been left: 1 is as it grows, less is a haircut. */
export function createFurMaterial(M, kinds = [], trim = 1) {
  const ct = coatTypeOf(M.b);
  const ks = [...new Set(kinds)].sort();
  const key = 'fur' + ct + ks + trim;
  const bag = M.g.userData.fm || (M.g.userData.fm = {});
  return (
    bag[key] ||
    (bag[key] = (() => {
      const m = new THREE.MeshLambertMaterial({
        vertexColors: true,
      });
      const U = toeUniforms(M);
      U.TRIM = { value: trim };
      U.WV = {
        value: M.b.wave ?? 0.3,
      };
      m.customProgramCacheKey = () => key;
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, U);
        s.vertexShader =
          'attribute float shell;uniform float TRIM;varying float vS;varying float vF;\n' +
          FUR_VERTEX_HEADER +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
 vS=shell;vF=fur;vP=position;vReg=reg;vN0=normal;transformed+=(normal*shell+${FUR_DIRECTION_GLSL[ct]})*fur*TRIM;`,
          );
        s.fragmentShader =
          'varying float vS;varying float vF;varying vec3 vP;varying vec4 vReg;varying vec3 vN0;uniform float WV;uniform vec4 D,E,G;\n' +
          NOISE_GLSL +
          TOE_GLSL +
          s.fragmentShader
            .replace(
              '#include <color_fragment>',
              `#include <color_fragment>
 if(vF<.003)discard;${ks.length ? `{float H=D.x,cx=vReg.x+vReg.y,cv,mc=-9.;${ks.map((k) => `{${CLOTH_COVERAGE_GLSL[k]}mc=max(mc,cv);}`).join('')}if(mc>-.015||vS>1.-.75*smoothstep(-.16,-.015,mc))discard;}` : ''}
 float cl=h31(floor(vP*19.)),nl=nail(vP);${FUR_PATTERN_GLSL[ct]}
 if(nl<.5&&cut)discard;{float mt=${ct === 'silky' ? 'h31(floor(vP*46.))' : '.5'};diffuseColor.rgb*=mix(${ct === 'smooth' ? '.86,1.05' : '.68,1.13'},smoothstep(0.,1.,vS))*sh*(.95+.06*cl+.05*mt);}float tk=toe(vP);if(tk>.5&&vS>.55)discard;diffuseColor.rgb*=1.-.42*tk;if(nl>.5){if(vS>.62)discard;diffuseColor.rgb=vec3(.045,.032,.028);}`,
            )
            .replace(
              '#include <opaque_fragment>',
              `vec3 nv=normalize(normal);outgoingLight+=diffuseColor.rgb*pow(1.-abs(dot(nv,normalize(vViewPosition))),2.6)*${ct === 'smooth' ? '.2' : '.34'}*vS;${ct === 'smooth' ? 'outgoingLight+=(diffuseColor.rgb*.7+.05)*pow(clamp(dot(nv,normalize(vec3(-.35,.8,.5))),0.,1.),14.)*.5;' : ct === 'silky' ? 'outgoingLight+=diffuseColor.rgb*pow(clamp(dot(nv,normalize(vec3(-.35,.75,.55))),0.,1.),6.)*.28*vS;' : ''}\n#include <opaque_fragment>`,
            );
      };
      return m;
    })())
  );
}
/* garment painted straight on the body mesh so it bends with the pet */

export /* garment painted straight on the body mesh so it bends with the pet */
const CLOTH_KINDS = {
  sweater: 0,
  overalls: 1,
  socks: 2,
  dress: 3,
  suit: 4,
  tee: 5,
  legs: 6,
  harness: 7,
};

export const CLOTH_PATTERNS = {
  plain: 0,
  stripe: 1,
  dots: 2,
  check: 3,
  hearts: 4,
  snow: 5,
  denim: 6,
  stars: 7,
  zigzag: 8,
  paws: 9,
  flowers: 10,
  tiger: 11,
  camo: 12,
  ombre: 13,
  rainbow: 14,
  plaid: 15,
  bows: 16,
  berry: 17,
  leather: 18,
  galaxy: 19,
  glitter: 20,
  fleece: 21,
  satin: 22,
};

export const CLOTH_COVERAGE_GLSL = [
  'cv=min(min(cx+vReg.z-.5,(vP.z-D.z-.09)*5.),max((vP.y-H*.5)*6.,vReg.x-.5));',
  'float pants=min(min(vReg.x+vReg.z-.5,(.05-vP.z)*5.),(vP.y-H*.42)*6.);float str=min(vReg.x+vReg.y-.5,(.036-abs(abs(vP.x)-.075))*9.);if(vP.y<H)str=min(cx-.5,min((H*.95-vP.y+.03)*4.,(vP.y-H*.62)*5.));cv=max(pants,str);',
  'cv=min(vReg.y+vReg.z-.5,(H*.4-vP.y)*6.);',
  'cv=min(vReg.x+vReg.y*.4-.5,(vP.z-D.z-.16)*5.);',
  'cv=min(vReg.x+vReg.y+vReg.z-.5,(vP.y-H*.3)*6.);',
  'cv=min(min(cx+vReg.z-.5,(vP.z-D.z-.15)*5.),max((vP.y-H*.74)*6.,vReg.x-.5));',
  'cv=min(min(vReg.x*.9+vReg.z-.5,(-.02-vP.z)*5.),(vP.y-H*.3)*6.);',
  'float hb=vReg.x+vReg.w+vReg.y*.35-.5,h1=(.05-abs(vP.z-(D.y+.005)+(vP.y-H)*.6))*4.,h2=(.034-abs(vP.z-(D.y-.17)))*5.,h3=min((.034-abs(vP.x))*5.,min((D.y+.02-vP.z)*6.,min((vP.z-(D.y-.19))*6.,(H-vP.y)*6.)));cv=min(hb,max(h1,max(h2,h3)));',
];

/** Inside a shoe the sock shrinks around the paw, so that it never shows through the shoe. */
const TUCK_INTO_SHOE_GLSL =
  'float front=step(0.,position.z),tuck=1.-smoothstep(.075*SHOE,.135*SHOE,position.y);transformed.xz=mix(transformed.xz,vec2(sign(position.x)*mix(E.w,E.y,front),mix(G.y,E.z,front)+.012*SHOE),.34*tuck);transformed.y*=1.-.32*tuck;';

export function createClothMaterial(M, o) {
  const m = new THREE.MeshLambertMaterial({
    side: THREE.DoubleSide,
  });
  const u = {
    c1: {
      value: color(o.c[0]),
    },
    c2: {
      value: color(o.c[1]),
    },
    c3: {
      value: color(o.c[2] || o.c[1]),
    },
    SZ: {
      value: o.sz || 1,
    },
    D: {
      value: new THREE.Vector4(M.H, M.hz, M.rz, M.Rb),
    },
    FL: {
      value: M.fl,
    },
  };
  m.customProgramCacheKey = () => 'cl' + o.kind + o.pat + (o.inShoe ? 'shoe' : '');
  const k = CLOTH_KINDS[o.kind];
  const pt = CLOTH_PATTERNS[o.pat];
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, o.inShoe && { ...toeUniforms(M), SHOE: { value: o.inShoe } });
    s.vertexShader =
      (o.inShoe ? 'uniform vec4 E,G;uniform float SHOE;\n' : '') +
      'uniform float FL;\n' +
      FUR_VERTEX_HEADER +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\n vP=position;vReg=reg;vN0=normal;transformed+=normal*max(.022,min(fur,FL)*${k === 2 ? '1.0+.008' : '.92+.006'});${o.inShoe ? TUCK_INTO_SHOE_GLSL : ''}`,
      );
    s.fragmentShader =
      'varying vec3 vP;varying vec4 vReg;varying vec3 vN0;uniform float SZ;uniform vec3 c1,c2,c3;uniform vec4 D;\n' +
      'float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
 float H=D.x,a=atan(vP.x,vP.y-H),cv,cx=vReg.x+vReg.y;
 ${CLOTH_COVERAGE_GLSL[k]}
 if(cv<0.)discard;vec2 uv=vec2(a*D.w*1.15,vP.z);${k === 2 ? 'uv=vec2(vP.x,vP.y);' : ''}${((pt >= 2 && pt <= 4) || (pt >= 7 && pt < 13) || pt >= 15) && k !== 2 ? 'if(vN0.z>.6)uv=vP.xy;' : ''}uv*=SZ;vec3 cc=c1;
 ${['', 'cc=mix(c1,c2,smoothstep(-.12,.12,sin(uv.y*' + (k === 2 ? '120.' : '62.') + ')));', 'vec2 g=uv*15.;g.x+=.5*mod(floor(g.y),2.);cc=mix(c2,c1,smoothstep(.2,.26,length(fract(g)-.5)));', 'vec2 g=step(.5,fract(uv*11.));cc=mix(c1,c2,(g.x+g.y)*.5);', 'vec2 g=uv*11.;g.x+=.5*mod(floor(g.y),2.);vec2 e=(fract(g)-.5)*3.;e.y=-e.y;e.y+=.2-abs(e.x)*.75;cc=mix(c2,c1,smoothstep(.72,.84,length(e)));', 'float zz=fract(uv.y*6.);vec2 g=vec2(uv.x*24.,uv.y*24.);cc=mix(c1,c2,step(.5,zz)*step(.3+.4*abs(fract(g.x)-.5)*2.,fract(zz*2.)));cc=mix(cc,c3,step(zz,.12));', 'cc=c1*(.94+.12*step(.5,fract((uv.x+uv.y)*85.)));cc=mix(cc,c3,step(abs(cv-.13),.018));', 'vec2 g=uv*10.;g.x+=.5*mod(floor(g.y),2.);vec2 e=(fract(g)-.5)*2.5;float r=length(e)*(1.-.3*cos(5.*atan(e.x,e.y)));cc=mix(c2,c1,smoothstep(.5,.6,r));', 'float t=fract(uv.y*9.+abs(fract(uv.x*8.)-.5)*1.1);cc=mix(c1,c2,smoothstep(.45,.5,t)*(1.-smoothstep(.95,1.,t)));', 'vec2 g=uv*8.5;g.x+=.5*mod(floor(g.y),2.);vec2 e=(fract(g)-.5)*2.;float r=length((e-vec2(0.,-.2))*vec2(1.,1.25))-.34;r=min(r,length(e-vec2(-.44,.12))-.13);r=min(r,length(e-vec2(-.16,.38))-.145);r=min(r,length(e-vec2(.16,.38))-.145);r=min(r,length(e-vec2(.44,.12))-.13);cc=mix(c2,c1,smoothstep(-.03,.04,r));', 'vec2 g=uv*10.;g.x+=.5*mod(floor(g.y),2.);vec2 e=(fract(g)-.5)*2.4;float r=length(e)*(1.-.32*abs(cos(2.5*atan(e.x,e.y))));cc=mix(c2,c1,smoothstep(.55,.63,r));cc=mix(c3,cc,smoothstep(.2,.26,length(e)));', 'float t=sin(uv.y*42.+sin(uv.x*26.)*1.3+sin(uv.x*61.)*.5);cc=mix(c1,c2,smoothstep(.45,.6,t*(.72+.28*sin(uv.x*17.+uv.y*9.))));', 'float n1=sin(uv.x*21.+sin(uv.y*17.)*2.)+sin(uv.y*25.+cos(uv.x*13.)*2.),n2=sin(uv.x*17.+4.+sin(uv.y*23.)*1.8)+sin(uv.y*19.+2.);cc=mix(c1,c2,smoothstep(.35,.42,n1));cc=mix(cc,c3,smoothstep(.75,.82,n2));', 'cc=mix(c1,c2,smoothstep(D.z+.12,D.y+.02,vP.z));', 'float t=floor(uv.y*20.);cc=.5+.5*cos(6.2832*(t/7.+vec3(0.,.67,.33)));cc=mix(cc,vec3(1.),.12);cc*=cc;', 'vec2 g=fract(uv*6.5);vec2 b=step(vec2(.52),g),t=step(abs(g-.26),vec2(.035));cc=mix(c1,c2,(b.x+b.y)*.42);cc=mix(cc,c3,max(t.x,t.y)*.75);', 'vec2 g=uv*8.5;g.x+=.5*mod(floor(g.y),2.);vec2 e=(fract(g)-.5)*2.6;float r=max(abs(e.y)-abs(e.x)*.72,abs(e.x)-.7);r=min(r,length(e)-.16);cc=mix(c2,c1,smoothstep(-.02,.05,r));', 'vec2 g=uv*9.;g.x+=.5*mod(floor(g.y),2.);vec2 e=(fract(g)-.5)*2.5;e.y-=.05;float r=length(vec2(e.x*(1.-.35*e.y),e.y*.86))-.55;cc=mix(c2,c1,smoothstep(-.03,.03,r));cc=mix(cc,c3,step(length(vec2(e.x,(e.y-.5)*2.2)),.36));cc=mix(cc,vec3(1.,.95,.75),step(length(fract(e*3.4)-.5),.13)*step(r,-.1));', 'float sh=pow(max(dot(normalize(vN0),normalize(vec3(.35,.8,.5))),0.),5.);float gr=sin(uv.x*95.+sin(uv.y*70.)*2.)*sin(uv.y*88.+sin(uv.x*64.)*2.);cc=c1*(.93+.05*gr);float sm=min(abs(vP.z-(D.y-.13)),abs(vP.z-(D.z+.26)));cc*=mix(.62,1.,smoothstep(.003,.007,sm));cc=cc*1.15+(.13+c1*.5)*sh;float rb=.86+.14*step(.5,fract(uv.x*46.));cc=mix(c2*rb,cc,smoothstep(.2,.215,cv));', 'vec2 g=uv*3.;float n=sin(g.x*3.1+sin(g.y*2.3)*1.7)+sin(g.y*3.7+sin(g.x*2.9)*1.6);cc=mix(c1,c2,smoothstep(-.6,1.5,n));cc=mix(cc,c3,smoothstep(.9,1.9,n)*.8);vec2 q=uv*26.;vec2 id=floor(q);vec2 of=vec2(hs(id),hs(id+7.3))-.5;float st=step(.72,hs(id+3.1));cc=mix(cc,vec3(1.),st*smoothstep(.2,.08,length(fract(q)-.5-of*.55)));', 'vec2 id=floor(uv*150.);float a1=hs(id),a2=hs(id+5.7);cc=mix(c1,c2,step(.7,a1)*.75);cc=mix(cc,vec3(1.),step(.9,a2)*.85);cc*=.82+.36*hs(id+2.2);', 'float f1=sin(uv.x*44.+sin(uv.y*37.)*2.2)*sin(uv.y*41.+sin(uv.x*33.)*2.2);cc=c1*(.9+.13*f1);float rb=.86+.14*step(.5,fract(uv.x*46.));cc=mix(c2*rb,cc,smoothstep(.2,.215,cv));', 'float sh=pow(max(dot(normalize(vN0),normalize(vec3(.35,.8,.5))),0.),5.);cc=c1*.92+(.08+c1*.25)*sh;float rb=.86+.14*step(.5,fract(uv.x*46.));cc=mix(c2*rb,cc,smoothstep(.2,.215,cv));'][pt]}
 cc=mix(c3,cc,smoothstep(.07,.085,cv));${pt !== 6 ? 'cc*=.93+.09*sin(uv.x*230.)*sin(uv.y*190.);' : ''}
 if(!gl_FrontFacing)cc*=.6;diffuseColor.rgb=cc;`,
      );
  };
  return m;
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  baseMaterial.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.rgb*=.9;',
    );
  };
  /* fur knows which garments cover it (so it never pokes through) and where the toes part */
}
