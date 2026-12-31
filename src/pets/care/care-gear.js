/** Helpful things a pet owns, and how they look when worn. Saved as `data.gear`: 1 is on, 0 is put away. */
import * as THREE from 'three';
import { EVERYDAY } from '../../config/care-gear.js';
import { TAU } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { capGeometry, cylinder, group, roundedBox, sphere, torus } from '../../engine/shapes.js';
import { fabric } from '../../engine/surface-materials.js';
import { vec3 } from '../../core/helpers.js';
import { glossy } from '../../wardrobe/party-items.js';

export const hasGear = (data, key) => data.gear?.[key] === 1;
export const ownsGear = (data, key) => data.gear?.[key] !== undefined;

/** 1 for a beginner, down to about half after plenty of practice. */
export const difficulty = (data) => 1 - (data.practice ?? 0) * EVERYDAY.practiceHelps;

const HARNESS_COLOR = '#3f8f86';

/** Each builds the parts it needs as [bone, mesh, place]. */
const LOOKS = {
  halo(model) {
    const { hs: head, hc: center, nk: neck } = model;
    const radius = head * 1.95;
    const tube = matte('#5fa9d8');
    const ring = torus(radius, head * 0.075, tube);
    ring.rotation.x = Math.PI / 2;
    ring.position.z = head * 0.75;
    const halo = group(ring);
    for (const side of [-1, 1]) {
      const arm = cylinder(
        head * 0.045,
        head * 0.045,
        head * 0.7,
        tube,
        side * radius * 0.62,
        -head * 0.3,
        -head * 0.62,
        8,
      );
      arm.rotation.x = 0.5;
      halo.add(arm);
    }
    return [['head', halo, vec3(0, (center[1] + neck[1]) / 2 - head * 0.1, center[2])]];
  },
  collar(model) {
    const radius = model.neckR + model.fl * 0.4;
    const band = torus(radius, 0.014, matte('#3a3640'));
    const box = roundedBox(0.05, 0.04, 0.03, 0.01, glossy('#e8735f', 0.3), 0, -radius - 0.02, 0.01);
    const light = sphere(
      0.007,
      new THREE.MeshBasicMaterial({ color: '#8dff9c' }),
      0,
      -radius - 0.02,
      0.028,
      1,
      1,
      1,
      8,
    );
    const collar = group(band, box, light);
    collar.quaternion.setFromUnitVectors(
      vec3(0, 0, 1),
      model.nd
        .clone()
        .lerp(vec3(0, 0, 1), 0.25)
        .normalize(),
    );
    return [['neck', collar, vec3(...model.nk)]];
  },
  tag(model) {
    const radius = model.neckR + model.fl * 0.55;
    const shape = group(
      cylinder(0.04, 0.04, 0.01, glossy('#ffd25e', 0.3), 0, 0, 0, 22),
      sphere(0.012, matte('#e0463f'), -0.008, 0.007, 0.006, 1, 1, 0.4, 10),
      sphere(0.012, matte('#e0463f'), 0.008, 0.007, 0.006, 1, 1, 0.4, 10),
      sphere(0.012, matte('#e0463f'), 0, -0.004, 0.006, 1, 1, 0.4, 10),
    );
    shape.children[0].rotation.x = Math.PI / 2;
    shape.position.set(0.05, -radius - 0.075, 0.09);
    shape.scale.setScalar(1.35);
    return [['neck', group(shape), vec3(...model.nk)]];
  },
  harness(model) {
    const { H: height, Rb: girth, rz: hips, hz: shoulders, fl: fur } = model;
    const cloth = fabric(HARNESS_COLOR);
    const radius = girth + fur * 0.75;
    const strap = (z) => {
      const loop = torus(radius, 0.022, cloth, 0, 0, z);
      loop.scale.z = 1.5;
      return loop;
    };
    const length = (shoulders - hips) * 0.62;
    const handle = torus(length * 0.36, 0.016, cloth, 0, radius + 0.01, 0, Math.PI);
    handle.rotation.y = Math.PI / 2;
    const vest = group(
      strap(-length / 2),
      strap(length / 2),
      roundedBox(girth * 0.7, 0.028, length, 0.012, cloth, 0, radius - 0.004, 0),
      handle,
    );
    return [['body', vest, vec3(0, height, (hips + shoulders) / 2 + 0.02)]];
  },
  goggles(model) {
    const rubber = matte('#3a3640');
    const lens = new THREE.MeshStandardMaterial({
      color: '#f2a03c',
      roughness: 0.08,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const radius = model.er * 1.5;
    return model.eyes.map((eye, i) => {
      const cup = group(
        torus(radius, model.er * 0.2, rubber),
        new THREE.Mesh(capGeometry(radius, 1.1), lens),
      );
      cup.children[1].scale.z = 0.6;
      cup.rotation.y = (i ? -1 : 1) * 0.2;
      return ['head', cup, eye.clone().add(vec3(0, 0, model.er * 0.35))];
    });
  },
  dragbag(model) {
    const { H: height, Rb: girth, rz: hips, fl: fur, L: length } = model;
    const bag = group(
      sphere(1, fabric('#5a6bb0'), 0, 0, 0, girth * 1.35 + fur, girth * 1.2 + fur, length * 0.5, 24),
      torus(girth * 1.12 + fur, 0.02, fabric('#fff1dc'), 0, 0, length * 0.32),
    );
    bag.userData.onlyWithoutCart = true;
    return [['body', bag, vec3(0, height - girth * 0.1, hips - length * 0.02)]];
  },
};

/** Puts on everything that is switched on. Called whenever the pet is built or its gear changes. */
export function wearCareGear(pet) {
  for (const part of pet.careGear ?? []) {
    part.removeFromParent();
    part.traverse((o) => o.geometry?.dispose());
  }
  pet.careGear = [];
  for (const [key, look] of Object.entries(LOOKS)) {
    if (!hasGear(pet.data, key)) continue;
    for (const [bone, part, place] of look(pet.model)) {
      part.traverse((o) => (o.castShadow = true));
      pet.at(bone, part, place);
      pet.careGear.push(part);
    }
  }
}

/** Little scented pads that mark where things are. */
export const scentPad = (index) =>
  group(
    cylinder(
      0.09,
      0.1,
      0.016,
      matte(['#c9b6e8', '#f6c86a', '#9fd6b0', '#f3a9b8'][index % 4]),
      0,
      0.012,
      0,
      20,
    ),
    ...[0, 1, 2].map((i) => {
      const turn = (i / 3) * TAU;
      return sphere(
        0.02,
        fabric('#7a5aa0'),
        Math.cos(turn) * 0.035,
        0.03,
        Math.sin(turn) * 0.035,
        1,
        0.7,
        1,
        8,
      );
    }),
  );
