/** Outdoor furniture for the patio, the sunroom and the garden. */
import * as THREE from 'three';
import { sound } from '../../audio/sound-effects.js';
import { pick } from '../../core/helpers.js';
import { HALF_PI, TAU, chance, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { cylinder, group, roundedBox, sphere, torus } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { changeNeed } from '../../game/session.js';
import { enjoy, leave, pointOn, tell, tiltHead, walkToFront } from './furniture-kit.js';
import { cushion, flames, roll, shade, standOnLegs } from './shapes-for-furniture.js';
import { FURNITURE_USES, climbOn, setStatus } from '../../pets/behavior/furniture-use.js';
import { angleToCamera } from '../../pets/personality/persona-habits.js';
import { holdPose } from '../../scripting/script-runner.js';
import { glossy } from '../../wardrobe/party-items.js';

const PATIO_ROOMS = ['patio', 'sun'];

const lounger = (details) => ({
  rooms: PATIO_ROOMS,
  likedBy: { dog: 7, cat: 7 },
  isForResting: true,
  button: 'Lounge',
  ...details,
});

const WEAVE_GAP = 0.07;
const CROISSANT_BITES = 3;
const SAUSAGE_BITES = 5;
const SIZZLES = 3;
const POT_PLACES = [-0.5, 0, 0.5];
const CANDLE_FLICKER = { height: 1.6, speed: 9, amount: 0.25 };

/** Woven sides: thin bands wrapped round a box. */
function addWeave(model, width, depth, bottom, top, material) {
  for (let y = bottom; y < top; y += WEAVE_GAP)
    model.add(roundedBox(width + 0.02, 0.035, depth + 0.02, 0.015, material, 0, y, 0));
}

const rattanSofa = lounger({
  key: 'rattansofa',
  name: 'Rattan garden sofa',
  price: 85,
  width: 2.5,
  depth: 1.1,
  height: 0.6,
  seats: [
    [-0.5, 0.1],
    [0.5, 0.1],
  ],
  colors: ['#fff1dc', '#7fb3a6', '#f0a48c', '#8fa9cf'],
  build(color) {
    const rattan = wood('#b98a5a');
    const weave = wood('#cfa474');
    const model = group(
      roundedBox(2.4, 0.3, 1, 0.05, rattan, 0, 0.28, 0),
      roundedBox(2.4, 0.62, 0.14, 0.06, rattan, 0, 0.72, -0.44),
      roll(0.07, 2.44, weave, 0, 1.05, -0.45),
    );
    addWeave(model, 2.4, 1, 0.17, 0.44, weave);
    for (const x of [-1.16, 1.16])
      model.add(
        roundedBox(0.14, 0.4, 0.95, 0.06, rattan, x, 0.58, 0),
        roll(0.07, 0.98, weave, x, 0.79, 0, true),
      );
    for (const x of [-0.53, 0.53])
      model.add(
        roundedBox(1.02, 0.17, 0.84, 0.075, fabric(color), x, 0.51, 0.04),
        cushion(0.5, x < 0 ? shade(color, 0.4) : shade(color, 0.2, '#c96f63'), x * 1.3, 0.8, -0.24, -x * 0.4),
      );
    return standOnLegs(model, 1.08, 0.4, 0.14, rattan, { radius: 0.045 });
  },
});

const SLATS = 11;

const sunLounger = lounger({
  key: 'sunlounger',
  name: 'Sun lounger',
  price: 45,
  width: 0.95,
  depth: 2.05,
  height: 0.46,
  seats: [[0, 0.25]],
  colors: ['#f2b84b', '#5fb0c4', '#e8725a', '#fff1dc'],
  button: 'Sunbathe',
  build(color) {
    const teak = wood('#b57f4c');
    const model = new THREE.Group();
    for (let i = 0; i < SLATS; i++)
      model.add(roundedBox(0.86, 0.035, 0.12, 0.012, teak, 0, 0.32, -0.35 + i * 0.13));
    const back = group(
      roundedBox(0.86, 0.04, 0.72, 0.015, teak, 0, 0, 0),
      roundedBox(0.8, 0.1, 0.72, 0.045, fabric(color), 0, 0.07, 0),
      roll(0.09, 0.6, fabric('#fffaf0'), 0, 0.16, -0.24),
    );
    back.position.set(0, 0.52, -0.66);
    back.rotation.x = 0.62;
    model.add(back, roundedBox(0.8, 0.1, 1.38, 0.045, fabric(color), 0, 0.39, 0.33));
    for (const z of [-0.1, 0.3, 0.7])
      model.add(roundedBox(0.81, 0.012, 0.1, 0.005, fabric(shade(color, 0.6)), 0, 0.442, z));
    for (const x of [-0.42, 0.42]) model.add(roundedBox(0.06, 0.07, 1.95, 0.02, teak, x, 0.29, 0));
    return standOnLegs(model, 0.4, 0.8, 0.28, teak, { radius: 0.04 });
  },
});

const adirondack = lounger({
  key: 'adirondack',
  name: 'Wooden garden chair',
  price: 35,
  width: 1,
  depth: 1.05,
  height: 0.38,
  seats: [[0, 0.12]],
  likedBy: { dog: 5, cat: 6 },
  colors: ['#5fa5b5', '#f3e3cc', '#e8896a', '#7fae6a'],
  build(color) {
    const paint = wood(color);
    const model = new THREE.Group();
    for (let i = 0; i < 6; i++)
      model.add(roundedBox(0.74, 0.04, 0.12, 0.012, paint, 0, 0.36 - i * 0.004, -0.26 + i * 0.13));
    for (let i = 0; i < 5; i++) {
      const across = i - 2;
      const height = 0.98 - Math.abs(across) * 0.09;
      const slat = roundedBox(0.14, height, 0.035, 0.03, paint, across * 0.15, 0.36 + height / 2, -0.44);
      slat.rotation.x = -0.24;
      model.add(slat);
    }
    for (const x of [-0.45, 0.45])
      model.add(
        roundedBox(0.16, 0.04, 0.86, 0.02, paint, x, 0.62, 0.02),
        roundedBox(0.07, 0.6, 0.09, 0.02, paint, x, 0.3, 0.36),
        roundedBox(0.07, 0.6, 0.09, 0.02, paint, x, 0.3, -0.34),
      );
    return model;
  },
});

const gardenDaybed = lounger({
  key: 'gardendaybed',
  name: 'Canopy daybed',
  price: 95,
  width: 2.1,
  depth: 1.9,
  height: 0.52,
  seats: [
    [-0.42, 0.2],
    [0.42, 0.3],
  ],
  likedBy: { dog: 8, cat: 9 },
  colors: ['#f3e3cc', '#8fb7c9', '#f0a9a0', '#a9c79a'],
  build(color) {
    const rattan = wood('#a8764a');
    const base = cylinder(0.98, 0.94, 0.32, rattan, 0, 0.18, 0, 40);
    const mattress = cylinder(0.92, 0.92, 0.18, fabric('#fffaf0'), 0, 0.42, 0, 40);
    base.scale.z = mattress.scale.z = 0.92;
    const model = group(base, mattress);
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(1, 30, 14, Math.PI, Math.PI, 0, HALF_PI),
      fabric(color),
    );
    hood.material.side = THREE.DoubleSide;
    hood.scale.set(1, 1.12, 0.92);
    hood.position.set(0, 0.36, 0.04);
    model.add(hood);
    const arch = torus(1, 0.035, rattan, 0, 0.36, 0.04, Math.PI);
    arch.scale.y = 1.12;
    model.add(arch);
    for (const [x, tint] of [
      [-0.5, '#f2b84b'],
      [0, '#fff1dc'],
      [0.5, '#e8948a'],
    ])
      model.add(cushion(0.42, tint, x, 0.68, -0.48 + Math.abs(x) * 0.2, -x * 0.7));
    return model;
  },
});

const EGG = { idle: 0.25, ribs: 9, openAt: 0.35, seatY: 0.62, swing: 0.045, speed: 1.6 };

const eggChair = {
  key: 'eggchair',
  name: 'Hanging egg chair',
  price: 65,
  rooms: [...PATIO_ROOMS, 'bedroom', 'living'],
  width: 1.4,
  depth: 1.3,
  height: EGG.seatY,
  seats: [[0, 0.1]],
  likedBy: { dog: 5, cat: 9 },
  colors: ['#f3a9bd', '#fff1dc', '#8fb7a3', '#f2b84b'],
  button: 'Swing in it',
  build(color) {
    const cane = wood('#c99a66');
    const metal = matte('#4a5560');
    const pod = new THREE.Group();
    for (let i = 0; i < EGG.ribs; i++) {
      const rib = torus(0.56, 0.018, cane, 0, 0, 0, Math.PI);
      rib.rotation.set(0, EGG.openAt + (i / (EGG.ribs - 1)) * (-Math.PI - EGG.openAt * 2), HALF_PI, 'YXZ');
      const stretched = group(rib);
      stretched.scale.y = 1.22;
      pod.add(stretched);
    }
    for (const y of [-0.4, -0.15, 0.12, 0.38]) {
      const radius = 0.56 * Math.sqrt(Math.max(0.1, 1 - (y / 0.7) ** 2));
      const hoop = torus(radius, 0.016, cane, 0, y, 0, Math.PI + EGG.openAt * 2);
      hoop.rotation.set(-HALF_PI, 0, -EGG.openAt);
      pod.add(hoop);
    }
    pod.add(
      sphere(0.44, fabric(color), 0, -0.42, 0.04, 1, 0.42, 0.95, 24),
      cushion(0.4, shade(color, 0.45), 0, -0.05, -0.28),
      cylinder(0.012, 0.012, 0.42, metal, 0, 0.88, 0, 8),
    );
    pod.position.y = 0.98;
    const post = torus(0.98, 0.032, metal, 0, 1.05, -0.62, Math.PI);
    post.rotation.set(0, HALF_PI, HALF_PI, 'YXZ');
    const foot = torus(0.56, 0.032, metal, 0, 0.035, 0);
    foot.rotation.x = HALF_PI;
    const model = group(
      foot,
      cylinder(0.032, 0.032, 2, metal, 0, 1.02, -0.56, 12),
      roll(0.032, 0.6, metal, 0, 2.02, -0.28, true),
      pod,
    );
    model.userData.pod = pod;
    model.userData.swingUntil = 0;
    return model;
  },
  *use(pet, item) {
    yield* climbOn(pet, item, 0, 0.1, EGG.seatY);
    const { userData } = item.o;
    setStatus(pet, 'swinging gently');
    try {
      userData.swingUntil = Infinity;
      holdPose(pet, 'sit', item.o.rotation.y);
      yield seconds(2.4);
      holdPose(pet, pet.model.cat ? 'loaf' : 'curl', item.o.rotation.y + 0.3);
      if (pet.model.cat) sound.purr();
      yield seconds(5);
      changeNeed(pet, 'energy', 8);
      tell(pet, `${pet.data.name} would like one of these in every room.`);
      yield* enjoy(pet, 11);
    } finally {
      userData.swingUntil = 0;
    }
    yield* leave(pet);
  },
  animate(parts, dt, now) {
    const amount = parts.swingUntil > now ? 1 : EGG.idle;
    parts.pod.rotation.z = Math.sin(now * EGG.speed) * EGG.swing * amount;
  },
};

const PARASOL_PANELS = 8;

const parasolTable = {
  key: 'parasoltable',
  name: 'Parasol table',
  price: 60,
  rooms: PATIO_ROOMS,
  width: 1.5,
  depth: 1.5,
  likedBy: { dog: 6, cat: 5 },
  colors: ['#e8725a', '#4a9fb8', '#f2b84b', '#7fae6a'],
  button: 'Rest in the shade',
  build(color) {
    const teak = wood('#b57f4c');
    const model = group(
      cylinder(0.7, 0.7, 0.05, teak, 0, 0.66, 0, 36),
      cylinder(0.03, 0.03, 2.2, wood('#fff1dc'), 0, 1.1, 0, 12),
      cylinder(0.24, 0.28, 0.09, matte('#8a8f98'), 0, 0.045, 0, 24),
      sphere(0.05, matte('#fffaf0'), 0, 2.28, 0),
      cylinder(0.1, 0.08, 0.2, glossy('#f9d977', 0.2), 0.38, 0.79, 0.2, 18),
      cylinder(0.05, 0.04, 0.13, glossy('#f7b8a8', 0.2), 0.12, 0.75, 0.42, 14),
    );
    for (let i = 0; i < PARASOL_PANELS; i++) {
      const slice = TAU / PARASOL_PANELS;
      const panel = new THREE.Mesh(
        new THREE.ConeGeometry(1.15, 0.42, 3, 1, true, i * slice, slice),
        fabric(i % 2 ? '#fffaf0' : color),
      );
      panel.material.side = THREE.DoubleSide;
      panel.position.y = 2.06;
      const frill = roundedBox(0.84, 0.1, 0.015, 0.005, panel.material);
      const middle = (i + 0.5) * slice;
      frill.position.set(Math.sin(middle) * 1.07, 1.82, Math.cos(middle) * 1.07);
      frill.rotation.y = middle;
      model.add(panel, frill);
    }
    return standOnLegs(model, 0.36, 0.36, 0.64, teak, { splay: -0.1 });
  },
  *use(pet, item) {
    yield* walkToFront(pet, item, 'enjoying the shade', { gap: 0.2 });
    holdPose(pet, 'lie', angleToCamera(pet));
    yield seconds(1.4);
    if (!pet.model.cat) pet.open(0.6);
    pet.yawn();
    yield seconds(3);
    changeNeed(pet, 'energy', 6);
    tell(pet, `Cool stone, warm breeze, possible snacks above. ${pet.data.name} is not moving.`);
    yield* enjoy(pet, 9);
  },
};

const bistroSet = {
  key: 'gardenbistro',
  name: 'Garden table for two',
  price: 45,
  rooms: PATIO_ROOMS,
  width: 1.95,
  depth: 0.95,
  likedBy: { dog: 6, cat: 5 },
  colors: ['#5f9a94', '#fffaf0', '#33303f', '#e59a7c'],
  button: 'Ask for a bite',
  build(color) {
    const iron = matte(color);
    const model = group(
      cylinder(0.38, 0.38, 0.035, iron, 0, 0.68, 0, 32),
      cylinder(0.025, 0.025, 0.66, iron, 0, 0.34, 0, 10),
      cylinder(0.24, 0.26, 0.03, iron, 0, 0.015, 0, 24),
      cylinder(0.15, 0.13, 0.02, matte('#fffaf0'), -0.1, 0.71, 0.1, 22),
      roundedBox(0.17, 0.06, 0.12, 0.03, matte('#d99a4e'), -0.1, 0.75, 0.1),
      cylinder(0.05, 0.04, 0.08, matte('#fffaf0'), 0.16, 0.73, -0.04, 16),
      sphere(0.06, matte('#f28fa5'), 0.02, 0.84, -0.2, 1, 0.8, 1, 12),
      cylinder(0.03, 0.04, 0.12, glossy('#8fb7c9', 0.2), 0.02, 0.76, -0.2, 14),
    );
    for (const side of [-1, 1]) {
      const chair = group(
        cylinder(0.24, 0.24, 0.04, iron, 0, 0.42, 0, 24),
        cylinder(0.21, 0.21, 0.05, fabric('#fff1dc'), 0, 0.46, 0, 24),
      );
      const back = torus(0.23, 0.018, iron, 0, 0.62, -0.2, Math.PI);
      back.scale.y = 1.5;
      const curl = torus(0.09, 0.013, iron, 0, 0.74, -0.2);
      chair.add(back, curl);
      standOnLegs(chair, 0.16, 0.16, 0.42, iron, { radius: 0.016, splay: 0.1 });
      chair.position.x = side * 0.7;
      chair.rotation.y = -side * HALF_PI;
      model.add(chair);
    }
    return model;
  },
  *use(pet, item) {
    yield* walkToFront(pet, item, 'being very good', { gap: 0.26 });
    const croissant = pointOn(item, -0.1, 0.75, 0.1);
    holdPose(pet, pet.model.cat ? 'reach' : 'beg', pet.yaw, croissant);
    yield seconds(1.8);
    holdPose(pet, 'sit', angleToCamera(pet), null);
    tiltHead(pet, 1.2, 0.34);
    yield seconds(1.4);
    holdPose(pet, 'eat', pet.yaw);
    for (let bite = 0; bite < CROISSANT_BITES; bite++) {
      sound.crunch();
      yield seconds(0.38);
    }
    changeNeed(pet, 'food', 4);
    tell(pet, `You said one bite. ${pet.data.name} heard “one croissant”.`);
    yield* enjoy(pet, 10);
  },
};

const fireBowl = {
  key: 'firebowl',
  name: 'Fire bowl',
  price: 65,
  rooms: ['patio'],
  width: 1.1,
  depth: 1.1,
  likedBy: { dog: 8, cat: 8 },
  colors: ['#5a5f66', '#a5563a', '#c9c2b6'],
  button: 'Warm up by the fire',
  build(color) {
    const metal = matte(color);
    const rim = torus(0.48, 0.035, metal, 0, 0.42, 0);
    rim.rotation.x = HALF_PI;
    const bowl = cylinder(0.48, 0.24, 0.24, metal, 0, 0.3, 0, 32);
    const model = group(bowl, rim, cylinder(0.42, 0.42, 0.02, matte('#2a1a16'), 0, 0.415, 0, 28));
    for (let i = 0; i < 4; i++) {
      const log = roll(0.055, 0.56, wood('#6b4327'), 0, 0.45 + (i % 2) * 0.04, 0);
      log.rotation.set(HALF_PI, 0, i * 0.8);
      model.add(log);
    }
    for (let i = 0; i < 9; i++) {
      const turn = (i / 9) * TAU;
      model.add(
        sphere(
          0.1,
          matte(i % 2 ? '#b0a89b' : '#9a948a'),
          Math.cos(turn) * 0.46,
          0.04,
          Math.sin(turn) * 0.46,
          1.1,
          0.7,
          1,
          9,
        ),
      );
    }
    const fire = flames(0.13, 0.64);
    model.add(fire);
    Object.assign(model.userData, { fire, glow: [0, 0.8, 0] });
    return standOnLegs(model, 0.2, 0.2, 0.2, metal, { radius: 0.035 });
  },
  use: (pet, item) => FURNITURE_USES.fire(pet, item),
};

const barbecue = {
  key: 'barbecue',
  name: 'Barbecue',
  price: 55,
  rooms: ['patio'],
  width: 1.2,
  depth: 0.75,
  likedBy: { dog: 10, cat: 6 },
  colors: ['#c9473a', '#3f4a55', '#3f7f78'],
  button: 'Wait for a sausage',
  build(color) {
    const shell = glossy(color, 0.35);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.38, 28, 12, 0, TAU, 0, HALF_PI), shell);
    lid.material.side = THREE.DoubleSide;
    lid.scale.set(1.1, 0.75, 0.85);
    lid.position.set(-0.12, 0.98, -0.42);
    lid.rotation.x = -1.25;
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.38, 28, 12, 0, TAU, HALF_PI, HALF_PI), shell);
    bowl.scale.set(1.1, 0.7, 0.85);
    bowl.position.set(-0.12, 0.83, 0);
    const model = group(
      bowl,
      lid,
      cylinder(0.4, 0.4, 0.02, matte('#33303f'), -0.12, 0.82, 0, 28),
      roundedBox(0.34, 0.04, 0.46, 0.015, wood('#c98d58'), 0.48, 0.76, 0),
      cylinder(0.12, 0.1, 0.02, matte('#fffaf0'), 0.48, 0.79, 0.05, 20),
      roundedBox(0.8, 0.03, 0.4, 0.01, wood('#c98d58'), 0, 0.26, 0),
    );
    model.children[2].scale.z = 0.8;
    for (let i = 0; i < 4; i++)
      model.add(
        roll(
          0.035,
          0.2,
          matte(i % 2 ? '#b0603a' : '#8f4a2c'),
          -0.3 + (i % 2) * 0.32,
          0.855,
          -0.1 + Math.floor(i / 2) * 0.17,
        ),
      );
    model.userData.smoke = 0;
    return standOnLegs(model, 0.32, 0.2, 0.62, matte('#4a5560'), { radius: 0.025, splay: 0.08 });
  },
  *use(pet, item) {
    yield* walkToFront(pet, item, 'waiting politely', { gap: 0.4 });
    const grill = pointOn(item, -0.1, 0.86, 0);
    holdPose(pet, 'sit', pet.yaw, grill);
    for (let wait = 0; wait < SIZZLES; wait++) {
      sound.tone(2400, 1600, 0.18, 'sawtooth', 0.012);
      tiltHead(pet, 0.8, wait % 2 ? 0.32 : -0.32);
      pet.wag = 1;
      yield seconds(1.2);
    }
    holdPose(pet, 'eat', pet.yaw);
    for (let bite = 0; bite < SAUSAGE_BITES; bite++) {
      sound.crunch();
      yield seconds(0.32);
    }
    changeNeed(pet, 'food', 10);
    tell(pet, `One plain pet-safe sausage, well earned. ${pet.data.name} waited nearly four seconds.`);
    yield* enjoy(pet, 13);
  },
  animate(parts, dt) {
    parts.smoke -= dt;
    if (parts.smoke > 0 || !parts.it) return;
    parts.smoke = 0.7;
    emitParticles('smoke', pointOn(parts.it, -0.1, 0.95, 0), 1, { z: 0.14 });
  },
};

const PLANTER_FLOWERS = 15;

const planters = {
  key: 'planters',
  name: 'Flower planters',
  price: 25,
  rooms: PATIO_ROOMS,
  width: 1.55,
  depth: 0.6,
  likedBy: { dog: 5, cat: 7 },
  colors: ['#c9714f', '#fff1dc', '#5f8fa8', '#8a6a4a'],
  button: 'Smell every flower',
  build(color) {
    const model = new THREE.Group();
    const petals = [
      ['#f28fa5', '#f6c544'],
      ['#b48be0', '#fff6ee'],
      ['#f0883c', '#fff6ee'],
    ];
    petals.forEach((tints, pot) => {
      const x = (pot - 1) * 0.5;
      const height = pot === 1 ? 0.46 : 0.34;
      model.add(
        cylinder(0.23, 0.17, height, matte(color), x, height / 2, 0, 26),
        cylinder(0.2, 0.2, 0.02, matte('#6b4a34'), x, height - 0.01, 0, 22),
        sphere(0.2, matte('#7fb56a'), x, height + 0.05, 0, 1.15, 0.6, 1.1, 14),
      );
      for (let i = 0; i < PLANTER_FLOWERS / 3; i++) {
        const turn = i * 1.26 + pot;
        const reach = i ? 0.16 : 0;
        const y = height + 0.2 + (i % 2) * 0.09;
        const stem = cylinder(0.009, 0.011, 0.2, matte('#6fa75c'), 0, 0, 0, 6);
        stem.position.set(x + Math.cos(turn) * reach, y - 0.1, Math.sin(turn) * reach);
        model.add(
          stem,
          sphere(
            0.062,
            matte(tints[i % 2]),
            x + Math.cos(turn) * reach,
            y,
            Math.sin(turn) * reach,
            1,
            0.6,
            1,
            10,
          ),
          sphere(
            0.024,
            matte('#8a5a34'),
            x + Math.cos(turn) * reach,
            y + 0.03,
            Math.sin(turn) * reach,
            1,
            0.8,
            1,
            8,
          ),
        );
      }
    });
    return model;
  },
  *use(pet, item) {
    for (const side of POT_PLACES) {
      yield* walkToFront(pet, item, 'smelling the flowers', { side, gap: 0.26 });
      holdPose(pet, 'sniff', pet.yaw, pointOn(item, side, 0.55, 0));
      yield seconds(0.9);
      emitParticles('leaf', pointOn(item, side, 0.6, 0.1), 1, { z: 0.07 });
    }
    if (!pet.model.cat || chance(0.4)) {
      pet.shake2 = 0.4;
      sound.tone(700, 300, 0.12, 'sawtooth', 0.05);
      tell(pet, `Pink: lovely. Purple: lovely. Orange: achoo!`);
    } else {
      pet.slowBlink();
      tell(pet, `${pet.data.name} has decided the purple ones are the best.`);
    }
    yield* enjoy(pet, 9);
  },
};

const lanterns = {
  key: 'lanterns',
  name: 'Garden lanterns',
  price: 25,
  rooms: [...PATIO_ROOMS, 'bedroom'],
  width: 0.85,
  depth: 0.5,
  likedBy: { dog: 3, cat: 8 },
  colors: ['#4a5560', '#fffaf0', '#b0713f'],
  button: 'Watch the candlelight',
  build(color) {
    const frame = matte(color);
    const model = new THREE.Group();
    const candles = [];
    for (const [x, z, size] of [
      [-0.2, 0, 1],
      [0.18, 0.06, 0.72],
      [0.02, -0.12, 0.5],
    ]) {
      const candle = new THREE.MeshBasicMaterial({ color: '#ffd98a' });
      const lantern = group(
        roundedBox(0.28, 0.05, 0.28, 0.02, frame, 0, 0.025, 0),
        roundedBox(0.28, 0.05, 0.28, 0.02, frame, 0, 0.5, 0),
        cylinder(0.02, 0.15, 0.13, frame, 0, 0.59, 0, 4),
        torus(0.06, 0.012, frame, 0, 0.69, 0),
        cylinder(0.055, 0.055, 0.2, matte('#fff6e6'), 0, 0.15, 0, 16),
        sphere(0.035, candle, 0, 0.3, 0, 1, 1.7, 1, 10),
      );
      lantern.children[2].rotation.y = Math.PI / 4;
      for (const px of [-0.12, 0.12])
        for (const pz of [-0.12, 0.12]) lantern.add(roundedBox(0.02, 0.46, 0.02, 0.005, frame, px, 0.26, pz));
      lantern.scale.setScalar(size);
      lantern.position.set(x, 0, z);
      model.add(lantern);
      candles.push(lantern.children[5]);
    }
    Object.assign(model.userData, { light: 1, candles });
    return model;
  },
  *use(pet, item) {
    yield* walkToFront(pet, item, 'watching the candlelight', { gap: 0.42 });
    holdPose(pet, 'loaf', pet.yaw, pointOn(item, -0.2, 0.3, 0));
    if (!pet.model.cat) holdPose(pet, 'lie', pet.yaw, pointOn(item, -0.2, 0.3, 0));
    yield seconds(3);
    pet.slowBlink();
    yield seconds(2);
    changeNeed(pet, 'energy', 5);
    tell(pet, pick(['Everything is very calm now.', `${pet.data.name} could watch this all evening.`]));
    yield* enjoy(pet, 8);
  },
  animate({ candles }, dt, now) {
    const { height, speed, amount } = CANDLE_FLICKER;
    candles.forEach((candle, i) => {
      candle.scale.y = height + Math.sin(now * (speed + i * 2) + i) * amount;
    });
  },
};

const STRIPES = 9;

const outdoorRug = {
  key: 'outdoorrug',
  name: 'Striped outdoor rug',
  price: 15,
  rooms: PATIO_ROOMS,
  width: 3,
  depth: 1.9,
  isFlat: true,
  colors: ['#5f9fb8', '#e8896a', '#7fae6a', '#4a5560'],
  build(color) {
    const model = new THREE.Group();
    const stripe = 1.8 / STRIPES;
    for (let i = 0; i < STRIPES; i++)
      model.add(
        roundedBox(
          2.9,
          0.022,
          stripe,
          0.006,
          fabric(i % 2 ? '#fff6e6' : color),
          0,
          0.006,
          -0.9 + (i + 0.5) * stripe,
        ),
      );
    for (const x of [-1.48, 1.48])
      for (let i = 0; i < 14; i++)
        model.add(roundedBox(0.08, 0.012, 0.035, 0.004, fabric('#fff6e6'), x, 0.006, -0.84 + i * 0.129));
    return model;
  },
};

export const PATIO_FURNITURE = [
  rattanSofa,
  sunLounger,
  adirondack,
  gardenDaybed,
  eggChair,
  parasolTable,
  bistroSet,
  fireBowl,
  barbecue,
  planters,
  lanterns,
  outdoorRug,
];
