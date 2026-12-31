/**
 * Pets who do things their own way sp: walking pace. ad: what the adoption card says. li: the note on the About card. tip: advice that is true for real pets too
 */
import * as THREE from 'three';
import { clamp, smoothstep, vec3 } from '../../core/helpers.js';
import { HALF_PI, TAU } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { cylinder, roundedBox, torus } from '../../engine/shapes.js';
import { hasGear, wearCareGear } from './care-gear.js';
import { LOW_POSES, POSES } from '../pet.js';
import { glossy } from '../../wardrobe/party-items.js';

const TREADS = 14;

export const SPECIAL_NEEDS = {
  deaf: {
    n: 'Deaf',
    sp: 1,
    deaf: 1,
    ad: '{n} is deaf, and reads hands beautifully',
    hi: 'Welcome home, {n}! Tricks work with hand signals. Stomp softly to say hello.',
    li: '{n} is deaf. Get their attention first, then sign: hands, faces and floor taps all say plenty.',
    tip: 'Keep each hand signal the same every time, wake them with a light touch or a soft stomp, and use a leash or a fence outdoors.',
  },
  blind: {
    n: 'Blind',
    sp: 0.84,
    blind: 1,
    ad: '{n} is blind, and maps a room by nose',
    hi: 'Welcome home, {n}! They are sniffing out where everything is.',
    li: '{n} is blind. Your voice, smells and noisy toys tell them everything they need.',
    tip: 'Keep furniture where it is, talk before you touch, and pick toys that jingle, squeak or smell.',
  },
  both: {
    n: 'Deaf and blind',
    sp: 0.74,
    deaf: 1,
    blind: 1,
    ad: '{n} is deaf and blind, and knows you by touch',
    hi: 'Welcome home, {n}! A gentle touch says everything.',
    li: '{n} can’t see or hear. Touch, smells and a steady routine are their whole language.',
    tip: 'Let them sniff your hand before you stroke them, teach touch signals, and keep the room the same.',
  },
  three: {
    n: 'Three legs, one at the back missing',
    sp: 0.94,
    gone: 'rR',
    hop: 1,
    ad: '{n} has three legs and does not care',
    hi: 'Welcome home, {n}! Three legs, full speed.',
    li: '{n} gets about on three legs with a happy little hop.',
    tip: 'Rugs on slippery floors, a healthy weight and shorter walks keep the other legs comfortable.',
  },
  threef: {
    n: 'Three legs, one at the front missing',
    sp: 0.9,
    gone: 'fR',
    hop: 1,
    ad: '{n} has three legs and one big bounce',
    hi: 'Welcome home, {n}! Three legs, all bounce.',
    li: '{n} gets about on three legs with a bouncy hop.',
    tip: 'Rugs on slippery floors, a raised bowl and shorter walks keep the other legs comfortable.',
  },
  wheels: {
    n: 'Uses a wheelchair',
    sp: 1.02,
    wheels: 1,
    ad: '{n} has wheels, and corners like a race car',
    hi: 'Welcome home, {n}! Mind your toes, they’re quick.',
    li: '{n}’s back legs don’t work, so a cart does the rolling. It comes off for naps.',
    tip: 'Take the cart off to rest, check for sore spots, and leave wide paths between furniture.',
  },
  wobbly: {
    n: 'Wobbly walker',
    sp: 0.82,
    wob: 1,
    ad: '{n} wobbles, topples, and gets right back up',
    hi: 'Welcome home, {n}! Wobbly, happy, unstoppable.',
    li: '{n} has a wobbly walk from birth. It isn’t painful, and it won’t get worse.',
    tip: 'Carpets for grip, low beds, and time to do things their own way.',
  },
  oneeye: {
    n: 'One eye',
    sp: 1,
    one: 1,
    ad: '{n} has one eye and a permanent wink',
    hi: 'Welcome home, {n}! That wink gets everyone.',
    li: '{n} sees with one eye, so things on the other side can come as a surprise.',
    tip: 'Come up on the side they can see, and say hello first.',
  },
};

export const NO_SPECIAL_NEEDS = {
  sp: 1,
};

export function careOf(d) {
  return d && d.cr && Object.hasOwn(SPECIAL_NEEDS, d.cr) ? SPECIAL_NEEDS[d.cr] : NO_SPECIAL_NEEDS;
}

export const cloudMaterial = new THREE.MeshStandardMaterial({
  color: '#667f92',
  roughness: 0.1,
  envMapIntensity: 1,
});

export /* the cart, and a leg that isn't there */
function createWheelCart(M, isChunky, c = '#4a9fd0') {
  const g = new THREE.Group();
  const m = glossy('#d5dbe2', 0.3);
  const k = matte(c);
  const r = M.H * 0.56;
  const w = M.Rb * 1.5 + M.fl * 0.5 + 0.03;
  const z = M.rz + 0.05;
  const y = M.H * 0.96;
  g.userData.w = [];
  for (const s of [-1, 1]) {
    const h = new THREE.Group();
    const t = torus(r, r * (isChunky ? 0.24 : 0.13), matte('#33303a'));
    for (let i = 0; isChunky && i < TREADS; i++) {
      const turn = (i / TREADS) * TAU;
      const knob = roundedBox(r * 0.2, r * 0.2, r * 0.5, 0.008, matte('#4a4652'));
      knob.position.set(Math.cos(turn) * r * 1.16, Math.sin(turn) * r * 1.16, 0);
      knob.rotation.z = turn;
      t.add(knob);
    }
    t.rotation.y = HALF_PI;
    h.add(t);
    const hub = cylinder(r * 0.22, r * 0.22, 0.03, k, 0, 0, 0, 18);
    hub.rotation.z = HALF_PI;
    h.add(hub);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566;
      const sp = cylinder(0.006, 0.006, r * 0.86, m, 0, Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, 6);
      sp.rotation.x = a;
      h.add(sp);
    }
    h.position.set(s * w, r + r * 0.13, z);
    g.add(h);
    g.userData.w.push(h);
    const bar = cylinder(0.012, 0.012, M.L * 0.95, m, s * (w - 0.035), y, z + M.L * 0.42, 8);
    bar.rotation.x = HALF_PI;
    const post = cylinder(0.012, 0.012, y - r * 1.13, m, s * (w - 0.035), (y + r * 1.13) / 2, z, 8);
    g.add(bar, post);
  }
  const ax = cylinder(0.012, 0.012, w * 2, m, 0, r * 1.13, z - 0.0, 8);
  ax.rotation.z = HALF_PI;
  const ar = torus(M.Rb * 1.1 + M.fl, 0.014, k, 0, M.H, z + 0.02);
  ar.scale.y = 1.02;
  const st = torus(M.Rb * 1.12 + M.fl, 0.013, k, 0, M.H + 0.02, M.hz - 0.1);
  g.add(ax, ar, st);
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
    }
  });
  g.userData.r = r * 1.13;
  return g;
}

export function fitCareGear(pet) {
  wearCareGear(pet);
  const c = careOf(pet.data);
  for (const q of ['fL', 'fR', 'rL', 'rR']) {
    for (const [s, k] of [['u', 0.42], ['l', 0.02], ['p', 0.02], ...(q[0] === 'r' ? [['t', 0.02]] : [])]) {
      const b = pet.bones[q + s];
      if (b) {
        b.scale.setScalar(c.gone === q ? (s === 'u' ? k : 0.05) : 1);
      }
    }
  }
  if (pet.cart) {
    pet.root.remove(pet.cart);
    pet.cart.traverse((o) => o.geometry && o.geometry.dispose());
    pet.cart = null;
  }
  if (c.wheels) {
    pet.cart = createWheelCart(pet.model, hasGear(pet.data, 'tires'));
    pet.cartAmount = 1;
    pet.cartP = null;
    pet.root.add(pet.cart);
  }
}

export const WHEELCHAIR_POSES = {};

export /* which stance to use: a cart holds the hips up, so sitting is a stand with a tucked chin. It comes off to lie down */
function updateCare(pet, c, pz, dt) {
  const P = POSES[pz];
  if (!pet.cart) {
    return P;
  }
  const on =
    !LOW_POSES.includes(pz) &&
    !pet.leapArc &&
    (!pet.free || pet.isOnRamp) &&
    Math.abs(pet.rollAngle) < 0.02 &&
    pet.activity !== 'bath' &&
    pet.cur.hh > 0.5;
  const s = pet.root.scale.x;
  if (on) {
    pet.cartOff = 0;
  } else if (!pet.cartOff) {
    pet.cartOff = 1;
    const a = pet.yaw + Math.PI / 2;
    const k = (pet.model.Rb * 2.4 + 0.68) * s * (pet.pos.x > 0 ? -1 : 1);
    pet.cartP =
      pet.free || pet.leapArc
        ? pet.cartL || [pet.pos.x, pet.pos.z, pet.yaw]
        : [pet.pos.x + Math.sin(a) * k, pet.pos.z + Math.cos(a) * k, pet.yaw + 0.15];
  }
  if (on && pet.cartAmount > 0.98) {
    pet.cartL = [pet.pos.x, pet.pos.z, pet.yaw];
  }
  pet.cartAmount = clamp((pet.cartAmount ?? 1) + (on ? dt * 2.6 : -dt * 2), 0, 1);
  for (const part of pet.careGear) if (part.userData.onlyWithoutCart) part.visible = pet.cartAmount < 0.5;
  const k = smoothstep(0, 1, pet.cartAmount);
  const g = pet.cart;
  pet.root.updateWorldMatrix(true, false);
  if (pet.cartP && k < 1) {
    const v = pet.root.worldToLocal(vec3(pet.cartP[0], 0, pet.cartP[1]));
    g.position.set(v.x * (1 - k), v.y * (1 - k) + (pet.activity === 'bath' ? 0 : 0), v.z * (1 - k));
    g.rotation.y = (pet.cartP[2] - pet.yaw - pet.spin) * (1 - k);
  } else {
    g.position.set(0, 0, 0);
    g.rotation.y = 0;
  }
  g.visible = pet.activity !== 'bath' && !pet.hid;
  for (const w of g.userData.w) {
    w.rotation.x +=
      (pet.cartAmount > 0.9 ? (pet.v * dt) / (g.userData.r * s) : 0) +
      (pet.cartAmount > 0.9 ? pet.turnSpeed * dt * 0.8 * Math.sign(w.position.x) * -1 : 0);
  }
  if (pet.cartAmount > 0.5 && P.hh < 0.8 && !LOW_POSES.includes(pz)) {
    return (
      WHEELCHAIR_POSES[pz] ||
      (WHEELCHAIR_POSES[pz] = {
        ...P,
        hh: 0.95,
        sh: Math.min(P.sh, 1),
        rf: 0,
        bx: 0,
        sc: 0,
        hr: 0,
      })
    );
  }
  return P;
}
