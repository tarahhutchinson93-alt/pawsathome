import { BONE_NAMES, applyStageShape } from './body-builder.js';

/** Overall sizes, plus helpers that add rounded parts. */
export function measureBody(body) {
  body.shape = applyStageShape(body.id, body.stage);
  body.isCat = body.shape.k === 'cat';
  body.legHeight = body.shape.H || (body.isCat ? 0.37 : 0.4);
  body.length = body.shape.L || (body.isCat ? 0.5 : 0.5);
  body.radius = (body.isCat ? 0.145 : 0.165) * (body.shape.R || 1) * (body.shape.slim || 1);
  body.headSize = (body.isCat ? 0.215 : 0.215) * (body.shape.hs || 1);
  body.chestZ = body.length / 2;
  body.rumpZ = -body.length / 2;
  body.headCenter = [0, body.legHeight + 0.35 + body.shape.nk, body.chestZ + 0.17 + body.shape.nk * 0.4];
  body.parts = [];
  body.joints = {};
  body.addEllipsoid = (bn, tag, c, r) =>
    body.parts.push({
      bn: BONE_NAMES.indexOf(bn),
      tag,
      e: 1,
      c,
      r,
    });
  body.addCone = (bn, tag, a, bb, r1, r2, fl) =>
    body.parts.push({
      bn: BONE_NAMES.indexOf(bn),
      tag,
      a,
      b: bb,
      r1,
      r2,
      fl,
    });
  body.headPoint = (x, y, z) => [
    body.headCenter[0] + x * body.headSize,
    body.headCenter[1] + y * body.headSize,
    body.headCenter[2] + z * body.headSize,
  ];
}

export function addTorso(body) {
  // torso
  body.addEllipsoid(
    'body',
    'body',
    [0, body.legHeight + 0.015, body.rumpZ + 0.03],
    [body.radius * 1.03, body.radius * 1.06, body.radius * 1.12],
  );
  body.addEllipsoid(
    'body',
    'body',
    [0, body.legHeight + 0.02 + (1 - body.shape.wa) * 0.1, -0.05],
    [body.radius * 0.95 * body.shape.wa, body.radius * 0.97 * body.shape.wa, body.length * 0.36],
  );
  body.addEllipsoid(
    'chest',
    'body',
    [0, body.legHeight + 0.03 - (1 - body.shape.wa) * 0.12, body.chestZ - 0.05],
    [body.radius * 1.05, body.radius * (1.16 + (1 - body.shape.wa) * 0.5), body.radius * 1.15],
  );
  body.addCone(
    'neck',
    'neck',
    [0, body.legHeight + 0.1, body.chestZ],
    [0, body.headCenter[1] - 0.08, body.headCenter[2] - 0.05],
    body.radius * 0.88,
    body.radius * 0.72,
  ); // head
}

export function addHead(body) {
  body.addEllipsoid('head', 'head', body.headCenter, [
    body.headSize * (body.isCat ? 1.04 : 1),
    body.headSize * 0.92,
    body.headSize * 0.92,
  ]);
  for (const s of [-1, 1]) {
    body.addEllipsoid('head', 'cheek', body.headPoint(s * 0.48, -0.32, 0.3), [
      body.headSize * 0.46 * (body.shape.cheek || 1),
      body.headSize * 0.42 * (body.shape.cheek || 1),
      body.headSize * 0.46,
    ]);
  }
  body.snoutLength = body.isCat ? 0.2 * (body.shape.sn || 1) : 0.5 * (body.shape.sn || 1);
  body.snoutWidth = (body.isCat ? 0.27 : 0.33) * (body.shape.sw || 1);
  const sb = 0.72 - (body.isCat ? 0 : Math.max(0, 0.32 - body.snoutLength) * 1.5);
  body.addCone(
    'head',
    'muz',
    body.headPoint(0, -0.3, 0.55),
    body.headPoint(0, -0.34, sb + body.snoutLength),
    body.headSize * body.snoutWidth * 1.18,
    body.headSize * body.snoutWidth,
  );
  if (body.isCat) {
    for (const s of [-1, 1]) {
      body.addEllipsoid('head', 'muz', body.headPoint(s * 0.15, -0.36, 0.86), [
        body.headSize * 0.2,
        body.headSize * 0.17,
        body.headSize * 0.17,
      ]);
    }
  } else {
    body.addEllipsoid('head', 'muz', body.headPoint(0, -0.56, 0.62 + body.snoutLength * 0.6), [
      body.headSize * 0.24,
      body.headSize * 0.15,
      body.headSize * 0.36,
    ]);
  }
  if (body.shape.dome) {
    body.addEllipsoid('head', 'head', body.headPoint(0, 0.34, 0.12), [
      body.headSize * 0.74,
      body.headSize * (0.55 + 0.16 * body.shape.dome),
      body.headSize * 0.7,
    ]);
  }
  if (body.shape.jowl) {
    for (const s of [-1, 1]) {
      body.addEllipsoid(
        'head',
        'muz',
        body.headPoint(s * body.snoutWidth * 0.62, -0.52, 0.62 + body.snoutLength * 0.45),
        [body.headSize * 0.2, body.headSize * 0.24, body.headSize * 0.22],
      );
    }
  }
  if (body.shape.puff) {
    body.addEllipsoid('head', 'head', body.headPoint(0, 0.72, -0.05), [
      body.headSize * 0.72,
      body.headSize * 0.5,
      body.headSize * 0.66,
    ]);
  }
}

/** Ears that fold over and hang, in head sizes. */
const FOLDED_EAR = {
  root: 0.24,
  fold: 0.175,
  tip: 0.2,
  foldY: 0.8,
  hang: 0.72,
  flatness: 1.95,
  facing: [0.96, 0.28, 0],
};

export function addEars(body) {
  body.earLength = body.shape.earL || 1;
  for (const [s, bn] of [
    [1, 'earL'],
    [-1, 'earR'],
  ]) {
    if (body.isCat && body.shape.fold) {
      body.addCone(
        bn,
        'ear',
        body.headPoint(s * 0.52, 0.56, 0.0),
        body.headPoint(s * 0.74, 0.8, 0.1),
        body.headSize * 0.27,
        body.headSize * 0.2,
        [[0, 0, 1], 1.8],
      );
      body.addCone(
        bn,
        'ear',
        body.headPoint(s * 0.74, 0.8, 0.1),
        body.headPoint(s * 0.74, 0.6, 0.34),
        body.headSize * 0.19,
        body.headSize * 0.07,
      );
    } else if (body.isCat) {
      body.addCone(
        bn,
        'ear',
        body.headPoint(s * 0.56, 0.58, 0.02),
        body.headPoint(s * 0.74, 0.58 + 0.72 * body.earLength, 0.02),
        body.headSize * 0.36,
        body.headSize * 0.05,
        [[0, 0, 1], 2.1],
      );
    } else if (body.shape.ear === 'up' && body.shape.notch) {
      const o = body.shape.earW || 1.3;
      if (s < 0) {
        body.addCone(
          bn,
          'ear',
          body.headPoint(s * 0.62, 0.5, -0.05),
          body.headPoint(s * 0.86, 0.58 + 0.34 * body.earLength, -0.02),
          body.headSize * 0.36 * o,
          body.headSize * 0.29 * o,
          [[0, 0, 1], 2.6],
        );
        body.addCone(
          bn,
          'ear',
          body.headPoint(s * 1.06, 0.58 + 0.38 * body.earLength, -0.02),
          body.headPoint(s * 1.12, 0.58 + 0.74 * body.earLength, -0.01),
          body.headSize * 0.15 * o,
          body.headSize * 0.045,
          [[0, 0, 1], 2.1],
        );
      } else {
        body.addCone(
          bn,
          'ear',
          body.headPoint(s * 0.62, 0.5, -0.05),
          body.headPoint(s * 0.9, 0.58 + 0.42 * body.earLength, -0.02),
          body.headSize * 0.36 * o,
          body.headSize * 0.27 * o,
          [[0, 0, 1], 2.6],
        );
        body.addCone(
          bn,
          'ear',
          body.headPoint(s * 0.9, 0.58 + 0.42 * body.earLength, -0.02),
          body.headPoint(s * 1, 0.58 + 0.74 * body.earLength, -0.01),
          body.headSize * 0.27 * o,
          body.headSize * 0.07,
          [[0, 0, 1], 2.6],
        );
      }
    } else if (body.shape.ear === 'up') {
      body.addCone(
        bn,
        'ear',
        body.headPoint(s * 0.56, 0.58, -0.05),
        body.headPoint(s * 0.72, 0.58 + 0.72 * body.earLength, -0.02),
        body.headSize * 0.33,
        body.headSize * 0.08,
        [[0, 0, 1], 2],
      );
    } else if (body.shape.ear === 'half' && body.shape.rose) {
      body.addCone(
        bn,
        'ear',
        body.headPoint(s * 0.6, 0.56, -0.05),
        body.headPoint(s * 1.02, 0.94, -0.08),
        body.headSize * 0.27,
        body.headSize * 0.19,
        [[0, 0, 1], 1.9],
      );
      body.addCone(
        bn,
        'ear',
        body.headPoint(s * 1.02, 0.94, -0.08),
        body.headPoint(s * 1.44, 0.62, 0.08),
        body.headSize * 0.19,
        body.headSize * 0.09,
        [[0, 0, 1], 1.5],
      );
    } else if (body.shape.ear === 'half' && body.shape.fold) {
      // lifts away from the head, then folds and hangs down the side
      const tipY = FOLDED_EAR.foldY - FOLDED_EAR.hang * body.earLength;
      body.addCone(
        bn,
        'ear',
        body.headPoint(s * 0.6, 0.56, -0.08),
        body.headPoint(s * 0.98, 0.84, -0.06),
        body.headSize * FOLDED_EAR.root,
        body.headSize * FOLDED_EAR.fold,
        [[0, 0, 1], FOLDED_EAR.flatness],
      );
      body.addCone(
        bn,
        'ear',
        body.headPoint(s * 1, 0.8, -0.04),
        body.headPoint(s * 1.2, tipY, 0.08),
        body.headSize * FOLDED_EAR.fold,
        body.headSize * FOLDED_EAR.tip,
        [FOLDED_EAR.facing, FOLDED_EAR.flatness],
      );
    } else if (body.shape.ear === 'half') {
      body.addCone(
        bn,
        'ear',
        body.headPoint(s * 0.6, 0.56, -0.05),
        body.headPoint(s * 0.86, 0.92, -0.02),
        body.headSize * 0.25,
        body.headSize * 0.15,
        [[0, 0, 1], 1.9],
      );
      body.addCone(
        bn,
        'ear',
        body.headPoint(s * 0.86, 0.92, -0.02),
        body.headPoint(s * 1.12, 0.74, 0.14),
        body.headSize * 0.14,
        body.headSize * 0.05,
      );
    } else {
      body.addCone(
        bn,
        'ear',
        body.headPoint(s * 0.84, 0.42 + (body.shape.earY || 0), -0.12),
        body.headPoint(s * 1.12, 0.42 + (body.shape.earY || 0) - 0.95 * body.earLength, 0.05),
        body.headSize * (body.shape.puff ? 0.3 : 0.22) * (body.shape.ew || 1),
        body.headSize * (body.shape.puff ? 0.42 : 0.34) * (body.shape.ew || 1),
        [[0.96, 0.28, 0], body.shape.puff ? 1.3 : 2.3],
      );
    }
    body.joints[bn] =
      body.shape.ear === 'flop' ? body.headPoint(s * 0.76, 0.52, -0.1) : body.headPoint(s * 0.54, 0.6, 0);
  }
  // legs
}

export function addLegs(body) {
  const fx = body.radius * 0.62;
  const rx = body.radius * 0.68;
  body.pawWidth = body.isCat ? 0.056 : 0.064;
  for (const [s, q] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    // front: shoulder, elbow, wrist. back: hip, knee, hock and toes, as in a real dog or cat
    const fz = body.chestZ - 0.05;
    const rh = body.rumpZ + 0.03;
    const E = [s * fx, body.legHeight * 0.56, fz - body.legHeight * 0.125];
    const KN = [s * rx, body.legHeight * 0.6, rh + body.legHeight * 0.13];
    const HK = [s * rx, body.legHeight * 0.285, rh - body.legHeight * 0.16];
    const zf = rh - body.legHeight * 0.045;
    body.addCone(
      'f' + q + 'u',
      'leg',
      [s * fx, body.legHeight, fz],
      E,
      body.radius * 0.54,
      body.pawWidth * 1.06,
    );
    body.addCone('f' + q + 'l', 'leg', E, [s * fx, 0.07, fz], body.pawWidth * 1.04, body.pawWidth * 0.84);
    body.addEllipsoid(
      'f' + q + 'p',
      'paw',
      [s * fx, 0.05, fz + 0.03],
      [body.pawWidth * 1.1, 0.05, body.pawWidth * 1.45],
    );
    body.addCone(
      'r' + q + 'u',
      'leg',
      [s * rx, body.legHeight, rh],
      KN,
      body.radius * 0.7,
      body.pawWidth * 1.22,
    );
    body.addCone('r' + q + 'l', 'leg', KN, HK, body.pawWidth * 1.14, body.pawWidth * 0.72);
    body.addCone('r' + q + 'p', 'leg', HK, [s * rx, 0.065, zf], body.pawWidth * 0.72, body.pawWidth * 0.76);
    body.addEllipsoid(
      'r' + q + 't',
      'paw',
      [s * rx, 0.05, zf + 0.03],
      [body.pawWidth * 1.08, 0.05, body.pawWidth * 1.45],
    );
    if (body.shape.puff) {
      body.addEllipsoid(
        'f' + q + 'l',
        'leg',
        [s * fx, 0.13, body.chestZ - 0.05],
        [body.pawWidth * 1.5, 0.09, body.pawWidth * 1.5],
      );
      body.addEllipsoid(
        'r' + q + 'p',
        'leg',
        [s * rx, 0.13, zf - 0.02],
        [body.pawWidth * 1.5, 0.09, body.pawWidth * 1.5],
      );
    }
    if (body.shape.fea) {
      body.addEllipsoid(
        'f' + q + 'l',
        'leg',
        [s * fx, 0.12, body.chestZ - 0.07],
        [body.pawWidth * 1.25, 0.1, body.pawWidth * 1.45],
      );
      body.addEllipsoid(
        'r' + q + 'p',
        'leg',
        [s * rx, 0.12, zf - 0.03],
        [body.pawWidth * 1.25, 0.1, body.pawWidth * 1.5],
      );
    }
    body.joints['f' + q + 'u'] = [s * fx, body.legHeight, fz];
    body.joints['f' + q + 'l'] = E;
    body.joints['f' + q + 'p'] = [s * fx, 0.05, fz];
    body.joints['r' + q + 'u'] = [s * rx, body.legHeight, rh];
    body.joints['r' + q + 'l'] = KN;
    body.joints['r' + q + 'p'] = HK;
    body.joints['r' + q + 't'] = [s * rx, 0.05, zf];
  }
  // tail
}

export function addTail(body) {
  const tb = [0, body.legHeight + 0.09, body.rumpZ - 0.1];
  body.tailFluff = body.shape.tf || 1;
  body.tailPoints =
    body.isCat && body.shape.tail === 'stub'
      ? [
          tb,
          [0, body.legHeight + 0.1, body.rumpZ - 0.12],
          [0, body.legHeight + 0.105, body.rumpZ - 0.13],
          [0, body.legHeight + 0.11, body.rumpZ - 0.14],
        ]
      : body.isCat
        ? [
            tb,
            [0, body.legHeight + 0.17, body.rumpZ - 0.27],
            [0, body.legHeight + 0.32, body.rumpZ - 0.36],
            [0, body.legHeight + 0.5, body.rumpZ - 0.34],
          ]
        : {
            curl: [
              tb,
              [0, body.legHeight + 0.27, body.rumpZ - 0.17],
              [0, body.legHeight + 0.36, body.rumpZ - 0.05],
              [0.02, body.legHeight + 0.28, body.rumpZ + 0.06],
            ],
            plain: [
              tb,
              [0, body.legHeight + 0.18, body.rumpZ - 0.22],
              [0, body.legHeight + 0.28, body.rumpZ - 0.32],
              [0, body.legHeight + 0.38, body.rumpZ - 0.38],
            ],
            stub: [
              tb,
              [0, body.legHeight + 0.11, body.rumpZ - 0.13],
              [0, body.legHeight + 0.12, body.rumpZ - 0.15],
              [0, body.legHeight + 0.13, body.rumpZ - 0.17],
            ],
            pom: [
              tb,
              [0, body.legHeight + 0.2, body.rumpZ - 0.13],
              [0, body.legHeight + 0.27, body.rumpZ - 0.15],
              [0, body.legHeight + 0.32, body.rumpZ - 0.16],
            ],
          }[body.shape.tail];
  const tr = (
    body.isCat
      ? [0.045, 0.04, 0.04, 0.036]
      : {
          curl: [0.07, 0.075, 0.075, 0.05],
          plain: [0.055, 0.042, 0.034, 0.024],
          stub: [0.06, 0.055, 0.05, 0.04],
          pom: [0.035, 0.03, 0.06, 0.085],
        }[body.shape.tail]
  ).map((x) => x * body.tailFluff);
  for (let i = 0; i < 3; i++) {
    body.addCone('t' + i, 'tail', body.tailPoints[i], body.tailPoints[i + 1], tr[i], tr[i + 1]);
    body.joints['t' + i] = body.tailPoints[i];
  }
  body.joints.body = [0, body.legHeight, body.rumpZ + 0.03];
  body.joints.chest = [0, body.legHeight, body.chestZ - 0.12];
  body.joints.neck = [0, body.legHeight + 0.12, body.chestZ];
  body.joints.head = [0, body.headCenter[1] - 0.1, body.headCenter[2] - 0.07]; // field
}
