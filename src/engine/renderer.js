/**
 * Renderer, light, places
 */
import * as THREE from 'three';
import { byId, color } from '../core/helpers.js';
import { OUTINGS } from '../outings/destinations.js';
import { graphics } from '../state/graphics.js';
import { season } from '../state/season.js';
import { session } from '../state/session.js';

export let IS_NIGHT;
export let MONTH;
export let PREFERS_REDUCED_MOTION;
export let canvas;
export let hemisphereLight;
export let sunLight;
export const STARTED_AT = new Date();

export const createRenderer = (c) => {
  const r = new THREE.WebGLRenderer({
    canvas: c,
    antialias: true,
  });
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  return r;
};

export const scene = new THREE.Scene();
export const camera3d = new THREE.PerspectiveCamera(36, 1, 0.1, 60);

export function canvasTexture(w, h, f, rx = 1, ry = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  return t;
}

export function createEnvironmentMap() {
  const g = new THREE.Scene();
  g.background = color(IS_NIGHT ? '#6d5a63' : '#d9c2a6');
  const p = (w, h, x, y, z, c) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.2),
      new THREE.MeshBasicMaterial({
        color: color(c).multiplyScalar(IS_NIGHT ? 2 : 4),
      }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    g.add(m);
  };
  p(3, 2.4, -3, 2.4, 3.4, '#fff6e2');
  p(1.2, 2.4, 3.6, 1.6, 2, '#ffdcae');
  p(9, 0.6, 0, -3, 0, '#6b3f22');
  const pm = new THREE.PMREMGenerator(graphics.renderer);
  scene.environment = pm.fromScene(g, 0.03).texture;
  pm.dispose();
  g.traverse((o) => o.geometry && o.geometry.dispose());
}

export const roomGroup = new THREE.Group();
export const yardGroup = new THREE.Group();

export const placeAt = (g, o, x, y, z, ry = 0) => {
  o.position.set(x, y, z);
  o.rotation.y = ry;
  o.traverse((m) => {
    if (m.isMesh && m.castShadow !== null) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  g.add(o);
  return o;
};

export const snowMaterials = [];
export const gardenGroup = new THREE.Group();

export /* the colors of each season: spring, summer, autumn, winter */
const grassPalette = () =>
  [
    ['#a0d374', '#8fc766', '#b4e08c', '#a6d97e'],
    ['#8cc263', '#7db356', '#9bd072', '#a8d97f'],
    ['#b8ad66', '#a59850', '#cabb78', '#c79a52'],
    ['#e6f0fb', '#d3e2f3', '#f6faff', '#dbe8f6'],
  ][season.index];

export const treePalette = () =>
  [
    ['#f7b6cb', '#a4d684', '#fbd0de', '#8fca70'],
    ['#6fb35a', '#83c268', '#5fa251', '#93cc72'],
    ['#e08a3c', '#cf5f2e', '#e8b545', '#b8923c'],
    ['#86aa98', '#97baa8', '#7fa392', '#a6c6b6'],
  ][season.index];
export const skyColors = () =>
  IS_NIGHT ? '#54599a' : ['#a9dcf4', '#93d2f5', '#c3dbe6', '#cfe5f3'][season.index];

export const currentSky = () => {
  const { sky: o, keepsSky } = OUTINGS[session.outingKey];
  return o && !IS_NIGHT && !keepsSky && season.index !== 1
    ? '#' +
        color(o)
          .lerp(color(skyColors()), season.index === 3 ? 0.6 : 0.35)
          .getHexString()
    : o || skyColors();
};

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  IS_NIGHT = STARTED_AT.getHours() < 6 || STARTED_AT.getHours() >= 18;
  MONTH = STARTED_AT.getMonth();
  PREFERS_REDUCED_MOTION = matchMedia('(prefers-reduced-motion:reduce)').matches;
  season.index = MONTH === 11 || MONTH < 2 ? 3 : MONTH < 5 ? 0 : MONTH < 8 ? 1 : 2;
  season.isWinter = season.index === 3;
  canvas = byId('view');
  graphics.renderer = createRenderer(canvas);
  hemisphereLight = new THREE.HemisphereLight(
    IS_NIGHT ? '#ffeedd' : '#fffaf0',
    IS_NIGHT ? '#6d5480' : '#d9a878',
    IS_NIGHT ? 1.6 : 1.72,
  );
  sunLight = new THREE.DirectionalLight(IS_NIGHT ? '#ffdcb4' : '#fff0d2', IS_NIGHT ? 1.45 : 2.15);
  sunLight.position.set(-3.4, 6, 4.6);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  Object.assign(sunLight.shadow.camera, {
    left: -6,
    right: 6,
    top: 5,
    bottom: -5,
    near: 1,
    far: 18,
  });
  sunLight.shadow.bias = -0.0008;
  sunLight.shadow.normalBias = 0.03;
  sunLight.shadow.radius = 5;
  scene.add(hemisphereLight, sunLight, sunLight.target);
  createEnvironmentMap();
  scene.add(roomGroup, yardGroup);
  yardGroup.visible = false;
  yardGroup.add(gardenGroup);
  /* the colors of each season: spring, summer, autumn, winter */
}
