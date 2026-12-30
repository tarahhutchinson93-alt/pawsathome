/** What the food and drink looks like, from the entries in config/cafe.js. */
import * as THREE from 'three';
import { TAU } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { cylinder, group, roundedBox, sphere, torus } from '../../engine/shapes.js';
import { fabric } from '../../engine/surface-materials.js';
import { glossy } from '../../wardrobe/party-items.js';

const china = () => glossy('#fffaf2', 0.35);

const swirl = (color, y, radius) =>
  group(
    sphere(radius, matte(color), 0, y, 0, 1, 0.5, 1, 18),
    sphere(radius * 0.68, matte(color), 0, y + radius * 0.4, 0, 1, 0.6, 1, 16),
    sphere(radius * 0.36, matte(color), 0.01, y + radius * 0.78, 0, 1, 0.9, 1, 12),
  );

const LOOKS = {
  cup: ({ color, trim }) =>
    group(
      cylinder(0.15, 0.16, 0.014, china(), 0, 0.007, 0, 26),
      cylinder(0.105, 0.075, 0.1, glossy(trim, 0.4), 0, 0.064, 0, 24),
      torus(0.035, 0.01, glossy(trim, 0.4), 0.115, 0.065, 0),
      swirl(color, 0.12, 0.092),
      sphere(0.014, fabric('#a5673a'), 0.03, 0.17, 0.05, 1, 0.5, 1, 8),
    ),
  glass: ({ color, trim }) => {
    const straw = cylinder(0.008, 0.008, 0.26, matte('#e8735f'), 0.035, 0.26, 0, 8);
    straw.rotation.z = -0.2;
    return group(
      cylinder(0.075, 0.055, 0.2, glossy(color, 0.2), 0, 0.11, 0, 22),
      cylinder(0.055, 0.06, 0.012, china(), 0, 0.006, 0, 22),
      swirl(trim, 0.21, 0.07),
      straw,
    );
  },
  cake: ({ color, trim }) =>
    group(
      cylinder(0.14, 0.15, 0.014, china(), 0, 0.007, 0, 24),
      cylinder(0.075, 0.055, 0.075, fabric('#d9a066'), 0, 0.052, 0, 18),
      swirl(color, 0.1, 0.075),
      sphere(0.017, matte(trim), 0, 0.185, 0, 1, 1, 1, 10),
    ),
  stack: ({ color, trim }) => {
    const model = group(cylinder(0.17, 0.18, 0.014, china(), 0, 0.007, 0, 26));
    for (let i = 0; i < 3; i++) {
      const slice = roundedBox(
        0.19,
        0.03,
        0.19,
        0.012,
        fabric(i === 1 ? trim : color),
        0,
        0.034 + i * 0.032,
        0,
      );
      slice.rotation.y = i * 0.25;
      model.add(slice);
    }
    model.add(roundedBox(0.05, 0.02, 0.05, 0.008, matte('#fff0b8'), 0, 0.125, 0));
    return model;
  },
  plate: ({ color, trim }) => {
    const model = group(roundedBox(0.38, 0.018, 0.17, 0.01, glossy('#3f4a55', 0.4), 0, 0.009, 0));
    for (const x of [-0.11, 0, 0.11])
      model.add(
        sphere(0.044, fabric(trim), x, 0.045, 0, 0.8, 0.65, 1.2, 12),
        sphere(0.046, matte(color), x, 0.07, 0, 0.8, 0.35, 1.3, 12),
        roundedBox(0.075, 0.05, 0.022, 0.006, matte('#2f4236'), x, 0.05, 0),
      );
    return model;
  },
  bowl: ({ color, trim }) => {
    const model = group(
      cylinder(0.14, 0.085, 0.09, glossy(trim, 0.4), 0, 0.045, 0, 26),
      cylinder(0.125, 0.125, 0.01, matte(color), 0, 0.087, 0, 26),
    );
    for (let i = 0; i < 6; i++) {
      const loop = torus(
        0.03,
        0.007,
        matte('#fff0c8'),
        Math.cos((i / 6) * TAU) * 0.055,
        0.094,
        Math.sin((i / 6) * TAU) * 0.055,
      );
      loop.rotation.x = Math.PI / 2;
      model.add(loop);
    }
    return model;
  },
};

export function menuModel(item) {
  const model = LOOKS[item.look](item);
  model.traverse((part) => {
    if (part instanceof THREE.Mesh) part.castShadow = part.receiveShadow = true;
  });
  return model;
}
