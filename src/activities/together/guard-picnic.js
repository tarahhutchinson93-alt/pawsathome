import * as THREE from 'three';
import { coinText } from '../home/base-activities.js';
import { sound } from '../../audio/sound-effects.js';
import { REWARDS } from '../../config/rewards.js';
import { clamp, lerp, pick, randomBetween, smoothstep, vec3 } from '../../core/helpers.js';
import { chance, seconds } from '../../core/units.js';
import { matte } from '../../engine/materials.js';
import { emitParticles } from '../../engine/particles.js';
import { camera3d, canvasTexture, scene } from '../../engine/renderer.js';
import { group, roundedBox, torus } from '../../engine/shapes.js';
import { fabric, wood } from '../../engine/surface-materials.js';
import { earnCoins } from '../../game/coins.js';
import { changeNeed, say } from '../../game/session.js';
import { freeCell, walkableBounds } from '../../house/pathfinding.js';
import { frameActivity } from '../../input/overview.js';
import { angleTowardCamera, gatherFamily, hideGameButtons, showGameButtons } from '../../outings/beach.js';
import { angleTo, setStatus } from '../../pets/behavior/furniture-use.js';
import { directionTo } from '../../pets/social/meetings.js';
import { changeBond, releaseCrew } from '../../pets/social/park-regulars.js';
import { bondKey, noseReach } from '../../pets/social/together.js';
import { saveGame, savedGame } from '../../save/game-save.js';
import { holdPose, untilStill, walkTo } from '../../scripting/script-runner.js';
import { clock } from '../../state/clock.js';

export /* a picnic, guarded */
function* guardPicnic(p) {
  const C = gatherFamily(p, 3);
  const all = [p, ...C.map((c) => c.q)];
  const B = walkableBounds();
  const lv = savedGame.pn | 0;
  const g = new THREE.Group();
  const cv = canvasTexture(128, 128, (x) => {
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        x.fillStyle = (i + j) % 2 ? '#fff6e6' : i % 2 ? '#e8604a' : '#f2a596';
        x.fillRect(i * 16, j * 16, 16, 16);
      }
    }
  });
  const bl = roundedBox(
    1.5,
    0.02,
    1.15,
    0.01,
    matte('#fff', {
      map: cv,
    }),
    0,
    0.012,
    0,
  );
  g.add(bl);
  const FD3 = [];
  const sw = () =>
    group(
      roundedBox(0.17, 0.03, 0.17, 0.012, fabric('#f0cf96'), 0, 0.02, 0),
      roundedBox(0.18, 0.012, 0.18, 0.005, matte('#7fb85a'), 0, 0.042, 0),
      roundedBox(0.16, 0.016, 0.16, 0.005, matte('#f0907a'), 0, 0.055, 0),
      roundedBox(0.17, 0.03, 0.17, 0.012, fabric('#e8c284'), 0, 0.078, 0),
    );
  for (const [x, z] of [
    [-0.45, 0.2],
    [0.05, 0.27],
    [0.5, 0.12],
    [-0.2, -0.2],
    [0.3, -0.22],
  ]) {
    const s = sw();
    s.rotation.y = randomBetween(3);
    s.position.set(x, 0.02, z);
    g.add(s);
    FD3.push(s);
  }
  const bk2 = group(
    roundedBox(0.34, 0.2, 0.24, 0.04, wood('#c08a4e'), 0, 0.12, 0),
    torus(0.13, 0.012, wood('#8a5a34'), 0, 0.22, 0),
  );
  bk2.position.set(-0.55, 0.02, -0.32);
  g.add(bk2);
  const x0 = clamp(p.pos.x * 0.5, B.x0 + 2.4, B.x1 - 2.4);
  const c = freeCell(x0, 0.75);
  g.position.set(c[0], 0, c[1]);
  g.traverse((o) => {
    o.castShadow = o.receiveShadow = true;
  });
  scene.add(g);
  let left = 5;
  let ch = null;
  const n = all.length;
  const at = all.map((q, i) => {
    const a = n === 1 ? 0 : lerp(-1.75, 1.75, i / (n - 1));
    const r = 1.2 + noseReach(q) * 0.45;
    return freeCell(
      g.position.x + Math.sin(a + Math.PI) * r * 1.15,
      g.position.z + Math.cos(a + Math.PI) * r,
    );
  });
  try {
    frameActivity(p, () => [g.position.x, 0.25, g.position.z - 0.1, n > 2 ? 4.6 : 3.6, 4.4, 0.6, 0]);
    all.forEach((q, i) => {
      walkTo(q, at[i][0], at[i][1]);
      setStatus(q, 'definitely not looking at the food');
    });
    yield untilStill(...all);
    const sit = () =>
      all.forEach((q) => holdPose(q, 'sit', angleTo(q, g.position), vec3(g.position.x, 0.1, g.position.z)));
    sit();
    say('Picnic time! When somebody creeps toward a sandwich, tap their name.');
    showGameButtons(
      all.map((q) => [
        q.data.name,
        () => {
          ch = q;
        },
      ]),
    );
    yield seconds(1.6);
    const N = 8 + Math.min(4, lv);
    for (let r = 0; r < N && left > 0; r++) {
      yield randomBetween(1.4, 0.5);
      ch = null;
      const th = pick(all);
      const f = FD3.find((s) => s.visible);
      const T = Math.max(1, 2.1 - lv * 0.13 - r * 0.05);
      const fk = lv > 1 && chance(0.3) ? pick(all) : null;
      if (fk && fk !== th) {
        fk.tw = 0.3;
        holdPose(fk, 'snoop', null, vec3(g.position.x, 0.1, g.position.z));
        yield seconds(0.35);
        holdPose(fk, 'sit');
      }
      const a = [th.pos.x, th.pos.z];
      const fw = f.getWorldPosition(vec3(0, 0, 0));
      const k0 = directionTo(th, {
        pos: fw,
      });
      const dst = Math.max(0, Math.hypot(fw.x - a[0], fw.z - a[1]) - noseReach(th) * 0.95);
      let hit = 0;
      th.free = true;
      for (let t = 0; t < T && !hit; t += clock.frameSeconds) {
        const k = smoothstep(0, 1, t / T);
        th.activity = 'do';
        th.pose = th.model.cat ? 'crouch' : k > 0.5 ? 'sniff' : 'crouch';
        th.wantYaw = angleTo(th, fw);
        th.look = fw;
        th.pos.x = a[0] + k0[0] * dst * k;
        th.pos.z = a[1] + k0[1] * dst * k;
        th.v = 0.35;
        if (ch) {
          hit = ch === th ? 1 : -1;
          ch = null;
          if (hit < 0) {
            hit = 0;
            sound.tone(240, 170, 0.1, 'triangle', 0.1);
            say('That one is innocent!');
          }
        }
        yield seconds(0);
      }
      th.v = 0;
      if (hit) {
        sound.coin();
        holdPose(th, 'sit', null, camera3d.position);
        th.headTiltTimer = 1;
        th.headTiltAngle = 0.35;
        say(
          pick([
            'Leave it! ' + th.data.name + ' was “only smelling it”.',
            'Caught! ' + th.data.name + ' looks at the sky.',
            th.data.name + ' has never seen a sandwich before in their life.',
          ]),
        );
        yield seconds(0.7);
      } else {
        f.visible = false;
        left--;
        sound.crunch();
        th.open(0.4);
        emitParticles('dirt', fw, 3, {
          z: 0.06,
          g: 3,
        });
        holdPose(th, 'stand', null, camera3d.position);
        changeNeed(th, 'food', 6);
        th.delight = 0.6;
        say(th.data.name + ' got one! ' + (left ? left + ' left.' : 'That was the last one.'));
        yield seconds(0.9);
      }
      for (let t = 0; t < 0.6; t += clock.frameSeconds) {
        const k = smoothstep(0, 1, t / 0.6);
        th.pos.x = lerp(th.pos.x, a[0], k * 0.35);
        th.pos.z = lerp(th.pos.z, a[1], k * 0.35);
        th.v = 0.3;
        yield seconds(0);
      }
      th.v = 0;
      th.free = false;
      holdPose(th, 'sit', angleTo(th, g.position), vec3(g.position.x, 0.1, g.position.z));
    }
    hideGameButtons();
    if (left) {
      say('Well guarded! Now everybody gets a share.');
      for (const other of all) {
        const f = FD3.filter((s) => s.visible)[0];
        if (!f) {
          break;
        }
        f.visible = false;
        other.open(0.4);
        sound.crunch();
        changeNeed(other, 'food', 6);
        changeNeed(other, 'joy', 8);
        other.delight = 0.7;
        yield seconds(0.35);
      }
    }
    const pay = 1 + left;
    earnCoins(pay, 'picnic', REWARDS.guardPicnic.cooldownSeconds);
    if (left > 3) {
      savedGame.pn = Math.min(9, lv + 1);
      sound.yay();
    }
    yield seconds(0.8);
    all.forEach((q) =>
      holdPose(q, pick(['lie', q.model.cat ? 'loaf' : 'sploot', 'sit']), angleTowardCamera(q), null),
    );
    for (const c of C) {
      savedGame.bond[bondKey(p, c.q)] = changeBond(p, c.q) + 0.4;
    }
    say(left + ' of 5 sandwiches survived. ' + coinText(pay) + ' earned.');
    saveGame();
    yield seconds(2.4);
  } finally {
    hideGameButtons();
    all.forEach((q) => {
      q.free = false;
    });
    scene.remove(g);
    g.traverse((o) => o.geometry && o.geometry.dispose());
    releaseCrew(C);
  }
}
