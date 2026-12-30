/**
 * The paintbrush
 */
import * as THREE from 'three';
import { sound } from '../../audio/sound-effects.js';
import { byId, color, lerp, randomBetween, vec3 } from '../../core/helpers.js';
import { chance } from '../../core/units.js';
import { raycaster } from '../../game/session.js';
import { dyedBodies } from '../body/body-builder.js';
import { MAX_DABS, NUMBERS_PER_DAB, dabAmount, markingPoint } from '../breeds/painted-markings.js';
import { cleanSpec } from './lookalike-breed.js';
import { applyEditedColors, cancelPhotoRequest } from './photo-maker.js';
import { adoption } from '../../state/adoption.js';
import { lookalike } from '../../state/lookalike.js';
import { session } from '../../state/session.js';
import { closetNote } from '../../wardrobe/design-studio.js';

export const paintPet = () =>
  lookalike.editorPlace === 'closet'
    ? session.mode === 'closet'
      ? session.selectedPet
      : null
    : session.mode === 'adopt'
      ? adoption.previewPet
      : null;

export function setBrush(b) {
  if (b) {
    b.r = b.r || 42;
    b.c = b.c || '#fdf8ee';
    if (!lookalike.brush) {
      const p = paintPet();
      lookalike.brushYaw = p ? p.yaw : 0.35;
    }
  }
  lookalike.brush = b;
  const p = paintPet();
  if (lookalike.editorPlace === 'closet' && p) {
    p.undress(!!b);
  }
}

export function undoStroke(all) {
  if (!lookalike.spec || !lookalike.spec.d) {
    return;
  }
  if (all) {
    delete lookalike.spec.d;
    delete lookalike.spec.dc;
  } else {
    const n = strokes.pop();
    lookalike.spec.d = lookalike.spec.d.slice(
      0,
      n != null && n < lookalike.spec.d.length ? n : -NUMBERS_PER_DAB,
    );
    if (!lookalike.spec.d.length) {
      delete lookalike.spec.d;
      delete lookalike.spec.dc;
    }
  }
  if (all) {
    strokes.length = 0;
  }
  applyEditedColors();
}

export const strokes = [];

export /* where on the coat are we pointing? Reads the posed body, so it works however they stand */
function coatHit(pet) {
  const b = pet.base;
  b.boundingSphere = new THREE.Sphere(vec3(0, 0.5, 0), 4);
  pet.root.updateMatrixWorld(true);
  const h = raycaster.intersectObject(b, false)[0];
  if (!h) {
    return null;
  }
  const P = pet.model.g.attributes.position;
  const o = vec3(0, 0, 0);
  const t = vec3(0, 0, 0);
  const nn = vec3(0, 0, 0);
  const N = pet.model.g.attributes.normal;
  let hw = 0;
  for (const i of [h.face.a, h.face.b, h.face.c]) {
    o.add(t.fromBufferAttribute(P, i));
    nn.add(t.fromBufferAttribute(N, i));
    for (const k of [2, 3, 4, 5]) {
      hw += pet.model.tw[i * 9 + k] / 3;
    }
  }
  o.multiplyScalar(1 / 3);
  return {
    m: markingPoint(pet.model, o, hw, vec3(0, 0, 0)),
    n: nn,
  };
}

export function paintDab(first) {
  const p = paintPet();
  if (!p || !lookalike.brush || !lookalike.spec) {
    return false;
  }
  const h = coatHit(p);
  if (!h) {
    return false;
  }
  const r = lookalike.brush.r;
  const st = ['heart', 'star'].includes(lookalike.brush.t);
  if (!first) {
    if (st) {
      return true;
    }
    if (
      lookalike.activeStroke &&
      lookalike.activeStroke.at &&
      lookalike.activeStroke.at.distanceTo(h.m) * 1000 < r * 0.5
    ) {
      return true;
    }
  }
  let ci = -1;
  if (lookalike.brush.t !== 'era') {
    lookalike.spec.dc = lookalike.spec.dc || [];
    ci = lookalike.spec.dc.indexOf(lookalike.brush.c);
    if (ci < 0) {
      if (lookalike.spec.dc.length > 11) {
        paintNote('That’s all 12 paint colors. Reuse one, or clear the paint.');
        return true;
      }
      lookalike.spec.dc.push(lookalike.brush.c);
      ci = lookalike.spec.dc.length - 1;
    }
  } else if (!lookalike.spec.d) {
    return true;
  }
  const a = [Math.abs(h.n.x), Math.abs(h.n.y), Math.abs(h.n.z)];
  const ax = a.indexOf(Math.max(...a));
  const sh = st ? (lookalike.brush.t === 'heart' ? 1 : 4) + ax : lookalike.brush.t === '7' ? 7 : 0;
  const mk = (x) => [
    sh,
    Math.round(x * 1000),
    Math.round(h.m.y * 1000),
    Math.round(h.m.z * 1000),
    st ? Math.round(r * 1.6 + 10) : r,
    ci,
    0,
  ];
  const L = [mk(h.m.x)];
  if (lookalike.brush.mir && Math.abs(h.m.x) > 0.012) {
    L.push(mk(-h.m.x));
  }
  lookalike.spec.d = lookalike.spec.d || [];
  if (!lookalike.spec.dc) {
    lookalike.spec.dc = [];
  }
  if (lookalike.spec.d.length + L.length * NUMBERS_PER_DAB > MAX_DABS * NUMBERS_PER_DAB) {
    paintNote('The coat is full of paint. Undo a little to add more.');
    return true;
  }
  for (const d of L) {
    lookalike.spec.d.push(...d);
    liveDab(p, d);
  }
  lookalike.activeStroke = {
    at: h.m.clone(),
  };
  if (chance(0.3)) {
    sound.tone(randomBetween(620, 480), 420, 0.04, 'sine', 0.05);
  }
  return true;
}

export const paintNote = (t) => {
  const q = byId('bDesc');
  if (lookalike.editorPlace === 'closet') {
    closetNote(t);
  } else {
    q.textContent = t;
  }
};

export /* show the paint at once; the coat is properly redone when the brush lifts */
function liveDab(p, d) {
  const M = p.model;
  const P = M.g.attributes.position;
  const A = M.g.attributes.color;
  const o = vec3(0, 0, 0);
  const m = vec3(0, 0, 0);
  const c = d[5] < 0 ? null : color(lookalike.spec.dc[d[5]]);
  const a = A.array;
  if (M.dk) {
    delete dyedBodies[M.dk];
  }
  for (let i = 0; i < P.count; i++) {
    const w = M.tw;
    const h = w[i * 9 + 2] + w[i * 9 + 3] + w[i * 9 + 4] + w[i * 9 + 5];
    markingPoint(M, o.fromBufferAttribute(P, i), h, m);
    const k = dabAmount(d, 0, m);
    if (k <= 0 || !c) {
      continue;
    }
    const s = lerp(0.6, 1, M.aoA[i]) * k;
    a[i * 3] = a[i * 3] * (1 - k) + c.r * s;
    a[i * 3 + 1] = a[i * 3 + 1] * (1 - k) + c.g * s;
    a[i * 3 + 2] = a[i * 3 + 2] * (1 - k) + c.b * s;
  }
  A.needsUpdate = true;
}
/* before the first stroke the pet must own its colors, so shared coats are never touched */

export /* before the first stroke the pet must own its colors, so shared coats are never touched */
function paintDown() {
  if (!lookalike.brush || !['adopt', 'closet'].includes(session.mode)) {
    return false;
  }
  const p = paintPet();
  if (!p || !coatHit(p)) {
    return false;
  }
  if (!p.data.breed.startsWith('pic:')) {
    applyEditedColors();
  }
  strokes.push(lookalike.spec && lookalike.spec.d ? lookalike.spec.d.length : 0);
  lookalike.activeStroke = {};
  return paintDab(true);
}

export function paintUp() {
  if (!lookalike.activeStroke) {
    return false;
  }
  lookalike.activeStroke = null;
  lookalike.spec = cleanSpec(lookalike.spec);
  applyEditedColors();
  return true;
}

export function resetPhotoMaker() {
  cancelPhotoRequest();
  lookalike.requestId++;
  lookalike.spec = null;
  lookalike.keepSpec = null;
  lookalike.editorPlace = 'adopt';
  lookalike.brush = null;
  strokes.length = 0;
  lookalike.photo = null;
  lookalike.zone = 'c';
  lookalike.message = '';
  lookalike.isManual = false;
}
