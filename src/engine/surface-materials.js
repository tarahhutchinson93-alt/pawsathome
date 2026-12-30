/**
 * Materials with a little life in them
 */
import * as THREE from 'three';


export const SURFACE_NOISE_GLSL = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\n`;
export const surfaceMaterials = {};

export function surfaceMaterial(kind, c) {
  const k = kind + c;
  if (surfaceMaterials[k]) {
    return surfaceMaterials[k];
  }
  const m = new THREE.MeshLambertMaterial({
    color: c,
  });
  m.customProgramCacheKey = () => 'sf' + kind;
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 vL;varying vec3 vN1;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;vN1=normal;');
    s.fragmentShader =
      'varying vec3 vL;varying vec3 vN1;\n' +
      SURFACE_NOISE_GLSL +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\nvec3 an=abs(vN1);vec2 uv=an.y>.6?vL.xz:an.x>.6?vL.zy:vL.xy;' +
            (kind === 'fab'
              ? 'float w=sin(uv.x*260.)*sin(uv.y*260.);diffuseColor.rgb*=.94+.05*w+.1*vn(uv*7.);'
              : 'vec2 g=an.y>.6?uv.yx:uv;float r=vn(vec2(g.x*26.+vn(g*3.)*3.,g.y*2.2));float f=vn(vec2(g.x*120.,g.y*7.));diffuseColor.rgb*=.86+.16*r+.07*f;'),
        )
        .replace(
          '#include <opaque_fragment>',
          (kind === 'fab'
            ? 'outgoingLight+=diffuseColor.rgb*pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),3.)*.22;'
            : '') + '\n#include <opaque_fragment>',
        );
  };
  return (surfaceMaterials[k] = m);
}

export const fabric = (c) => surfaceMaterial('fab', c);
export const wood = (c) => surfaceMaterial('wood', c || '#c98d58');
