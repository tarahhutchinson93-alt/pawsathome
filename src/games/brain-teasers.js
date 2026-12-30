/**
 * Brain teasers and trip challenges
 */
import * as THREE from 'three';
import { sound } from '../audio/sound-effects.js';
import { pick, randomBetween, vec3 } from '../core/helpers.js';
import { chance, seconds } from '../core/units.js';
import { matte } from '../engine/materials.js';
import { emitParticles } from '../engine/particles.js';
import { PREFERS_REDUCED_MOTION, camera3d, scene } from '../engine/renderer.js';
import { cylinder, group, roundedBox, sphere } from '../engine/shapes.js';
import { wood } from '../engine/surface-materials.js';
import { raycaster, say } from '../game/session.js';
import {
  ARCADE_GAMES,
  GAMES,
  GRID_DIRECTIONS,
  closeGame,
  gameLevel,
  gamesToday,
  openGames,
  setGameMood,
  shuffle,
  startGame,
} from './arcade.js';
import { codeBreaker } from './code-breaker.js';
import { herdSheep } from './herd-sheep.js';
import { hiddenBones } from './hidden-bones.js';
import { iceMaze } from './ice-maze.js';
import { memoryStones } from './memory-stones.js';
import { napSpots } from './nap-spots.js';
import { pathPuzzle } from './path-puzzle.js';
import { pipePuzzle } from './pipe-puzzle.js';
import { whoDidIt } from './who-did-it.js';
import { wordPuzzle } from './word-puzzle.js';
import { freeCell } from '../house/pathfinding.js';
import { currentPlaceKey, petsHere, visitPlace } from '../house/travel.js';
import { OUTINGS } from '../outings/destinations.js';
import { roamTo } from '../pets/movement/personal-space.js';
import { savedGame } from '../save/game-save.js';
import { finishScript, holdPose, untilStill, walkTo } from '../scripting/script-runner.js';
import { disposeModel } from '../seasons/seasons.js';
import { clock } from '../state/clock.js';
import { props } from '../state/props.js';
import { puzzle } from '../state/puzzle.js';
import { scenery } from '../state/scenery.js';
import { session } from '../state/session.js';
import { createElement } from '../ui/hud.js';
import { svgIcon } from '../ui/icons.js';

export let CHALLENGE_PLACE;
export let FIVE_LETTER_WORDS;
export const BRAIN_TEASERS = [
  ['naps', 'Nap spots', 'One cat per row, column and blanket. Cats never touch, not even corners.'],
  ['sweep', 'Sprinkler patch', 'Dig every safe square. The numbers count hidden sprinklers next door.'],
  ['pipes', 'Water works', 'Turn the pipes until water reaches every bowl.'],
  ['code', 'Secret recipe', 'Work out the hidden recipe from right and nearly right tastes.'],
  ['word', 'Secret word', 'Guess the pet word, letter by letter.'],
  ['ice', 'Slippery pond', 'On ice they slide until something stops them. Reach the fish.'],
];
export const TRIP_CHALLENGES = [
  ['mystery', 'yard', 'Who did it?', 'Sniff out clues in the garden and name the culprit.'],
  ['herd', 'park', 'Duckling roundup', 'Guide the lost ducklings back to the pond before time runs out.'],
  ['stones', 'beach', 'Tide stones', 'Each stone flips its neighbors. Make them all glow.'],
  ['path', 'woods', 'Scent trail', 'Remember the trail of stones and lead the way.'],
];
export const DIFFICULTY_NAMES = ['Relaxed', 'Challenging', 'Expert'];
export const isBrainTeaser = (k) => BRAIN_TEASERS.some((g) => g[0] === k);
export const difficultyLevel = (k) => gameLevel(k) + [0, 4, 8][savedGame.gh | 0];
export const gameName = (k) =>
  (ARCADE_GAMES.find((g) => g[0] === k) ||
    BRAIN_TEASERS.find((g) => g[0] === k) ||
    TRIP_CHALLENGES.map((g) => [g[0], g[2]]).find((g) => g[0] === k))[1];

export const basePay = (k) => {
  const l = Math.min(difficultyLevel(k), 22);
  return CHALLENGE_PLACE[k] ? 26 + l * 3 : isBrainTeaser(k) ? 22 + l * 3 : 12 + l * 2;
};

export const hintButton = (f) => {
  const b = createElement('button', 'Ask ' + session.selectedPet.data.name + ' for a hint', () => {
    if (f() !== false) {
      puzzle.hintsUsed++;
      sound.pop();
      setGameMood('yay');
      b.textContent = 'Another hint';
    }
  });
  b.className = 'hintB';
  return b;
};

export const buttonBar = (...b) => {
  const d = createElement('div');
  d.className = 'gbar';
  d.append(...b);
  return d;
};

export /* swipe, arrow keys and buttons for the ones you steer */
function bindSteering(cv, go) {
  let sw = null;
  cv.tabIndex = 0;
  cv.onpointerdown = (e) => {
    sw = [e.clientX, e.clientY];
    cv.setPointerCapture(e.pointerId);
  };
  cv.onpointermove = (e) => {
    if (!sw) {
      return;
    }
    const a = e.clientX - sw[0];
    const b = e.clientY - sw[1];
    if (Math.max(Math.abs(a), Math.abs(b)) > 22) {
      go(Math.abs(a) > Math.abs(b) ? (a > 0 ? 1 : 3) : b > 0 ? 2 : 0);
      sw = null;
    }
  };
  cv.onpointerup = cv.onpointercancel = () => {
    sw = null;
  };
  cv.onkeydown = (e) => {
    const i = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key);
    if (i >= 0) {
      e.preventDefault();
      e.stopPropagation();
      go(i);
    }
  };
  const pd = createElement('div');
  pd.className = 'gpad';
  for (const [i, t, a] of [
    [3, 'M15 5l-7 7 7 7', 'Left'],
    [0, 'M5 15l7-7 7 7', 'Up'],
    [2, 'M5 9l7 7 7-7', 'Down'],
    [1, 'M9 5l7 7-7 7', 'Right'],
  ]) {
    const b = createElement('button', null, () => go(i));
    b.innerHTML = svgIcon('<path d="' + t + '"/>');
    b.setAttribute('aria-label', a);
    pd.append(b);
  }
  return pd;
}
/* nap spots: make a board with exactly one answer */

export /* nap spots: make a board with exactly one answer */
function solveNapSpots(n, G, max = 2) {
  const out = [];
  const q = [];
  const go = (r, cols, reg) => {
    if (out.length >= max) {
      return;
    }
    if (r === n) {
      out.push([...q]);
      return;
    }
    for (let c = 0; c < n; c++) {
      const g = 1 << G[r * n + c];
      if (cols & (1 << c) || reg & g || (r && Math.abs(q[r - 1] - c) < 2)) {
        continue;
      }
      q[r] = c;
      go(r + 1, cols | (1 << c), reg | g);
    }
  };
  go(0, 0, 0);
  return out;
}

export function createNapSpots(n) {
  const nb = (i) =>
    GRID_DIRECTIONS.map(([a, b]) => {
      const x = (i % n) + a;
      const y = ((i / n) | 0) + b;
      return x < 0 || y < 0 || x >= n || y >= n ? -1 : x + y * n;
    }).filter((j) => j >= 0);
  for (let tr = 0; tr < 60; tr++) {
    let sol;
    do {
      sol = shuffle([...Array(n).keys()]);
    } while (sol.some((c, i) => i && Math.abs(c - sol[i - 1]) < 2));
    const G = Array(n * n).fill(-1);
    sol.forEach((c, r) => {
      G[r * n + c] = r;
    });
    const w = sol.map(() => 0.25 + Math.random());
    let left = n * n - n;
    while (left) {
      const i = (Math.random() * n * n) | 0;
      if (G[i] >= 0) {
        continue;
      }
      const o = nb(i).filter((j) => G[j] >= 0);
      if (!o.length) {
        continue;
      }
      const g = G[pick(o)];
      if (Math.random() > w[g]) {
        continue;
      }
      G[i] = g;
      left--;
    }
    const joined = (g) => {
      const c = [];
      G.forEach((v, i) => v === g && c.push(i));
      const s = new Set([c[0]]);
      const st = [c[0]];
      while (st.length) {
        for (const j of nb(st.pop())) {
          if (G[j] === g && !s.has(j)) {
            s.add(j);
            st.push(j);
          }
        }
      }
      return s.size === c.length;
    };
    for (let k = 0; k < 260; k++) {
      const a = solveNapSpots(n, G);
      if (a.length === 1) {
        return {
          G,
          sol,
        };
      }
      const alt = a.find((q) => q.some((c, r) => c !== sol[r]));
      const cs = shuffle(alt.map((c, r) => r * n + c).filter((i, r) => alt[r] !== sol[r]));
      let ok = false;
      for (const i of cs) {
        const g = G[i];
        for (const h of shuffle([...new Set(nb(i).map((j) => G[j]))].filter((h) => h !== g))) {
          G[i] = h;
          if (joined(g)) {
            ok = true;
            break;
          }
          G[i] = g;
        }
        if (ok) {
          break;
        }
      }
      if (!ok) {
        break;
      }
    }
  }
  return null;
}
/* sprinkler patch: only boards that logic alone can finish */

export /* sprinkler patch: only boards that logic alone can finish */
function createSweep(w, h, m, st) {
  const N = w * h;
  const nb = (i) => {
    const x = i % w;
    const y = (i / w) | 0;
    const o = [];
    for (let a = -1; a < 2; a++) {
      for (let b = -1; b < 2; b++) {
        const X = x + a;
        const Y = y + b;
        if ((a || b) && X >= 0 && Y >= 0 && X < w && Y < h) {
          o.push(X + Y * w);
        }
      }
    }
    return o;
  };
  const near = new Set([st, ...nb(st)]);
  let best = null;
  for (let t = 0; t < 400; t++) {
    const M = new Set(shuffle([...Array(N).keys()].filter((i) => !near.has(i))).slice(0, m));
    const num = (i) => nb(i).filter((j) => M.has(j)).length;
    const open = new Set();
    const fl = new Set();
    const op = (i) => {
      const q = [i];
      while (q.length) {
        const c = q.pop();
        if (open.has(c)) {
          continue;
        }
        open.add(c);
        if (!num(c)) {
          q.push(...nb(c));
        }
      }
    };
    op(st);
    best = {
      M,
      num,
      nb,
    };
    for (let go = true; go;) {
      go = false;
      const C = [];
      for (const i of open) {
        const u = nb(i).filter((j) => !open.has(j) && !fl.has(j));
        if (u.length) {
          C.push([u, num(i) - nb(i).filter((j) => fl.has(j)).length]);
        }
      }
      const use = (u, r) => {
        if (!u.length) {
          return;
        }
        if (r === 0) {
          u.forEach(op);
          go = true;
        } else if (r === u.length) {
          u.forEach((j) => fl.add(j));
          go = true;
        }
      };
      for (const [u, r] of C) {
        use(u, r);
        if (go) {
          break;
        }
      }
      if (go) {
        continue;
      }
      for (const [a, r] of C) {
        for (const [b, s] of C) {
          if (a !== b && a.length < b.length && a.every((j) => b.includes(j))) {
            const d = b.filter((j) => !a.includes(j));
            use(d, s - r);
            if (go) {
              break;
            }
          }
        }
        if (go) {
          break;
        }
      }
    }
    if (open.size === N - m) {
      return best;
    }
  }
  return m > 5 ? createSweep(w, h, m - 1, st) : best;
}
/* slippery pond */

export /* slippery pond */
function createIceMaze(n, want) {
  let best = null;
  for (let t = 0; t < 500; t++) {
    const W = [...Array(n * n)].map(() => chance(0.17));
    const s = 0;
    W[0] = false;
    const d = new Map([[s, 0]]);
    const pr = new Map();
    const q = [s];
    const mv = (i, k) => {
      let x = i % n;
      let y = (i / n) | 0;
      for (;;) {
        const X = x + GRID_DIRECTIONS[k][0];
        const Y = y + GRID_DIRECTIONS[k][1];
        if (X < 0 || Y < 0 || X >= n || Y >= n || W[X + Y * n]) {
          return x + y * n;
        }
        x = X;
        y = Y;
      }
    };
    while (q.length) {
      const c = q.shift();
      for (let k = 0; k < 4; k++) {
        const e = mv(c, k);
        if (!d.has(e)) {
          d.set(e, d.get(c) + 1);
          pr.set(e, [c, k]);
          q.push(e);
        }
      }
    }
    let g = 0;
    let m = 0;
    for (const [c, v] of d) {
      if (v > m) {
        m = v;
        g = c;
      }
    }
    if (!best || Math.abs(m - want) < Math.abs(best.par - want)) {
      /* stopping on the fish while sliding past could be shorter: search again with that rule */ const f =
        iceMovesFrom(n, W, s, g);
      if (!best || Math.abs(f.length - want) < Math.abs(best.par - want)) {
        best = {
          W,
          g,
          par: f.length,
        };
      }
    }
    if (best.par === want) {
      break;
    }
  }
  return best;
}

export const slideOnIce = (n, W, g, i, k) => {
  let x = i % n;
  let y = (i / n) | 0;
  for (;;) {
    const X = x + GRID_DIRECTIONS[k][0];
    const Y = y + GRID_DIRECTIONS[k][1];
    if (X < 0 || Y < 0 || X >= n || Y >= n || W[X + Y * n]) {
      return x + y * n;
    }
    x = X;
    y = Y;
    if (x + y * n === g) {
      return g;
    }
  }
};

export function iceMovesFrom(n, W, s, g) {
  const pr = new Map([[s, null]]);
  const q = [s];
  while (q.length) {
    const c = q.shift();
    if (c === g) {
      break;
    }
    for (let k = 0; k < 4; k++) {
      const e = slideOnIce(n, W, g, c, k);
      if (!pr.has(e)) {
        pr.set(e, [c, k]);
        q.push(e);
      }
    }
  }
  const o = [];
  let c = g;
  while (pr.get(c)) {
    o.unshift(pr.get(c)[1]);
    c = pr.get(c)[0];
  }
  return o;
}
/* who did it: suspects, traits and clues that leave exactly one */

export /* who did it: suspects, traits and clues that leave exactly one */
const SUSPECT_TRAITS = {
  size: ['small', 'big'],
  coat: ['fluffy', 'smooth-coated'],
  ears: ['floppy-eared', 'pointy-eared'],
  tail: ['curly-tailed', 'straight-tailed'],
  col: ['red', 'blue', 'green', 'yellow'],
};

export const SUSPECT_NAMES = [
  'Pretzel',
  'Mango',
  'Bandit',
  'Olive',
  'Waffles',
  'Domino',
  'Clover',
  'Pickles',
  'Noodle',
  'Ginger',
  'Bramble',
  'Peanut',
];
export const MYSTERY_CASES = [
  'Who dug up the flower bed?',
  'Who ate the picnic sandwich?',
  'Who ran off with the slipper?',
  'Who tipped over the watering can?',
  'Who left muddy prints on the washing?',
  'Who swiped the birthday cake?',
  'Who buried the car keys?',
];
export const traitText = (k, v, no) =>
  k === 'col'
    ? no
      ? 'is not wearing a ' + v + ' collar'
      : 'wears a ' + v + ' collar'
    : 'is ' + (no ? SUSPECT_TRAITS[k].find((x) => x !== v) : v);

export function createMystery(l) {
  const n = Math.min(10, 5 + ((l / 2) | 0));
  const ks = Object.keys(SUSPECT_TRAITS);
  const liar = l >= 9;
  for (let t = 0; t < 4000; t++) {
    const seen = new Set();
    const P = shuffle([...SUSPECT_NAMES])
      .slice(0, n)
      .map((name) => {
        let o;
        let s;
        do {
          o = {
            name,
          };
          for (const k of ks) {
            o[k] = pick(SUSPECT_TRAITS[k]);
          }
          s = ks.map((k) => o[k]).join();
        } while (seen.has(s));
        seen.add(s);
        return o;
      });
    const w = P[(Math.random() * n) | 0];
    const C = [];
    const used = new Set();
    const lit = (tru) => {
      const k = pick(ks);
      const yes = chance(0.6);
      const v = yes === tru ? w[k] : pick(SUSPECT_TRAITS[k].filter((x) => x !== w[k]));
      return {
        k,
        v,
        no: !yes,
        f: (p) => (p[k] === v) === yes,
      };
    };
    const mk = (tru) => {
      const kinds = l < 3 ? ['is'] : l < 6 ? ['is', 'or', 'or'] : ['is', 'or', 'if', 'xor'];
      const ty = pick(kinds);
      if (ty === 'is') {
        const a = lit(tru);
        return {
          t: 'The culprit ' + traitText(a.k, a.v, a.no) + '.',
          f: a.f,
          id: traitText(a.k, a.v, a.no),
        };
      }
      let a;
      let b;
      do {
        const u = chance(0.5);
        if (ty === 'or') {
          a = lit(tru ? u : false);
          b = lit(tru ? (u ? chance(0.5) : true) : false);
        } else if (ty === 'if') {
          a = lit(tru ? u : true);
          b = lit(tru ? (u ? true : chance(0.5)) : false);
        } else {
          a = lit(u);
          b = lit(tru ? !u : u);
        }
      } while (a.k === b.k);
      const A = traitText(a.k, a.v, a.no);
      const B = traitText(b.k, b.v, b.no);
      const id = ty + a.k + b.k;
      return ty === 'or'
        ? {
            t: 'The culprit ' + A + ', or ' + B + ', or both.',
            f: (p) => a.f(p) || b.f(p),
            id,
          }
        : ty === 'if'
          ? {
              t: 'If the culprit ' + A + ', then the culprit ' + B + '.',
              f: (p) => !a.f(p) || b.f(p),
              id,
            }
          : {
              t: 'The culprit ' + A + ' or ' + B + ', but not both.',
              f: (p) => a.f(p) !== b.f(p),
              id,
            };
    };
    const add = (tru) => {
      for (let q = 0; q < 30; q++) {
        const c = mk(tru);
        if (used.has(c.id) || c.f(w) !== tru) {
          continue;
        }
        const k = P.filter(c.f).length;
        if (k === n || (tru && k < Math.max(2, n * 0.4))) {
          continue;
        }
        used.add(c.id);
        C.push(c);
        return true;
      }
    };
    if (liar) {
      const m = 5 + (l > 14 ? 1 : 0);
      add(false);
      while (C.length < m) {
        if (!add(true)) {
          break;
        }
      }
      if (C.length < m) {
        continue;
      }
      const ok = P.filter((p) => C.filter((c) => !c.f(p)).length === 1);
      if (ok.length !== 1) {
        continue;
      } /* if two clues could be dropped it is too loose */
      return {
        P,
        w,
        C: shuffle(C),
        liar,
      };
    }
    for (let q = 0; q < 9 && P.filter((p) => C.every((c) => c.f(p))).length > 1; q++) {
      add(true);
    }
    if (P.filter((p) => C.every((c) => c.f(p))).length !== 1) {
      continue;
    }
    for (let i = C.length; i--;) {
      const D = C.filter((_, j) => j !== i);
      if (P.filter((p) => D.every((c) => c.f(p))).length === 1) {
        C.splice(i, 1);
      }
    }
    if (C.length < Math.min(5, 3 + ((l / 3) | 0))) {
      continue;
    }
    return {
      P,
      w,
      C: shuffle(C),
    };
  }
  return createMystery(Math.max(0, l - 1));
}

export /* flat stones to hop between */
function createPads(c, r, k) {
  const G = new THREE.Group();
  const m = [];
  const at = [];
  for (let i = 0; i < c * r; i++) {
    const x = ((i % c) - (c - 1) / 2) * 1.02;
    const z = 0.35 + (((i / c) | 0) - (r - 1) / 2) * 0.86;
    const o = cylinder(0.36, 0.4, 0.09, matte(k), x, 0.045, z, 26);
    o.scale.x = 1.08 + Math.sin(i * 2.3) * 0.06;
    o.rotation.y = i * 1.7;
    o.castShadow = o.receiveShadow = true;
    G.add(o);
    m.push(o);
    at.push([x, z]);
  }
  scene.add(G);
  return {
    m,
    at,
    hit: (v) => {
      let b = -1;
      let d = 0.6;
      at.forEach(([x, z], i) => {
        const e = Math.hypot(v.x - x, v.z - z);
        if (e < d) {
          d = e;
          b = i;
        }
      });
      return b;
    },
    end() {
      scene.remove(G);
      disposeModel(G);
    },
  };
}

export function* hopToPad(pet, K, i) {
  const [x, z] = K.at[i];
  const d = Math.hypot(x - pet.pos.x, z - pet.pos.z);
  if (d > 1.7) {
    pet.free = false;
    pet.pos.y = 0;
    const n = freeCell(x + ((pet.pos.x - x) / d) * 0.9, z + ((pet.pos.z - z) / d) * 0.9);
    walkTo(pet, n[0], n[1], true);
    yield untilStill(pet);
  }
  pet.free = true;
  if (d > 0.15) {
    pet.wantYaw = Math.atan2(x - pet.pos.x, z - pet.pos.z);
    pet.leap(x, 0.09, z);
    yield () => !pet.leapArc;
  } else {
    pet.hop(0.22);
    yield seconds(0.35);
  }
  holdPose(pet, 'stand', 0, camera3d.position);
  pet.pos.y = 0.09;
}

export const clearForGame = () => {
  restoreFog();
  props.bowls.visible = false;
  const f = scene.fog;
  if (f) {
    scenery.savedFog = [f, f.near, f.far];
    f.near += 9;
    f.far += 12;
  }
};

export const restoreFog = () => {
  if (
    scenery.savedFog &&
    scene.fog === scenery.savedFog[0] &&
    scenery.savedFog[0].near === scenery.savedFog[1] + 9
  ) {
    scenery.savedFog[0].near = scenery.savedFog[1];
    scenery.savedFog[0].far = scenery.savedFog[2];
  }
  scenery.savedFog = null;
};

export let asT = 0;

export /* everyone else gives the player some room */
function moveOthersAside(p) {
  for (const other of petsHere()) {
    if (other !== p && !other.leapArc && !(other.asd > clock.now) && Math.abs(other.pos.x) < 2.9) {
      other.asd = clock.now + 4;
      if (other.script) {
        finishScript(other.script);
      }
      roamTo(other, other.pos.x < 0 ? -3.9 : 3.9, randomBetween(1.4, -0.6), true, () =>
        other.set('idle', {
          pose: 'sit',
          t: randomBetween(40, 25),
        }),
      );
    }
  }
}
/* the signpost that marks a challenge in every outdoor place */

export /* the signpost that marks a challenge in every outdoor place */
const CHALLENGE_SIGN_SPOTS = {
  yard: [1.6, -2.95],
  park: [-0.75, -3.05],
  beach: [-1.9, -2.4],
  woods: [0.35, -2.95],
};

export const challengeAt = (k) => TRIP_CHALLENGES.find((g) => g[1] === k);
export let challengeSign = null;
export let signTimer = 0;
export let signPlace = '';

export function createSign() {
  const g = group(
    cylinder(0.045, 0.055, 1.05, wood('#a8683b'), 0, 0.52, 0, 12),
    roundedBox(0.82, 0.44, 0.07, 0.05, wood('#d9a066'), 0, 0.98, 0.03),
    roundedBox(0.7, 0.32, 0.02, 0.03, matte('#fff3da'), 0, 0.98, 0.07),
  );
  const o = matte('#c9581c');
  g.add(sphere(0.075, o, 0, 0.94, 0.085, 1.1, 0.9, 0.25, 14));
  for (const [a, b] of [
    [-0.09, 1.0],
    [-0.035, 1.06],
    [0.035, 1.06],
    [0.09, 1.0],
  ]) {
    g.add(sphere(0.028, o, a, b, 0.085, 1, 1.2, 0.4, 10));
  }
  return g;
}

export function updateSign(dt) {
  if (puzzle.state && puzzle.state.cam && (asT -= dt) < 0) {
    asT = 0.8;
    moveOthersAside(session.selectedPet);
  }
  const k =
    session.place === 'yard' && session.mode === 'play' && CHALLENGE_SIGN_SPOTS[session.outingKey]
      ? session.outingKey
      : '';
  if (!challengeSign) {
    if (!k) {
      return;
    }
    challengeSign = createSign();
    challengeSign.traverse((m) => {
      if (m.isMesh) {
        m.castShadow = true;
      }
    });
    scene.add(challengeSign);
  }
  challengeSign.visible =
    !!k && !(session.openGame && session.openGame !== 'list' && CHALLENGE_PLACE[session.openGame]);
  if (!k) {
    return;
  }
  if (k !== signPlace) {
    signPlace = k;
    signTimer = 12;
    challengeSign.position.set(CHALLENGE_SIGN_SPOTS[k][0], 0, CHALLENGE_SIGN_SPOTS[k][1]);
    challengeSign.rotation.y = -CHALLENGE_SIGN_SPOTS[k][0] * 0.08;
  }
  if (!PREFERS_REDUCED_MOTION) {
    challengeSign.rotation.z =
      Math.max(0, Math.sin(clock.now * 0.9) - 0.85) * Math.sin(clock.now * 16) * 0.35;
  }
  if (
    signTimer > 0 &&
    !session.openGame &&
    (signTimer -= dt) <= 0 &&
    session.selectedPet &&
    !gamesToday().n.includes(challengeAt(k)[0]) &&
    !session.isPartyOn
  ) {
    say(
      session.selectedPet.data.name +
        ' has found a challenge! Tap the paw sign to try “' +
        challengeAt(k)[2] +
        '”',
    );
    emitParticles('star', vec3(challengeSign.position.x, 1.2, challengeSign.position.z + 0.1), 5);
  }
}

export const openChallenge = () => {
  if (challengeSign && challengeSign.visible && raycaster.intersectObject(challengeSign, true).length) {
    goToChallenge(session.outingKey);
    return true;
  }
  return false;
};

export /* start a trip challenge, traveling there first if needed */
let tripTipTimer = 0;

export function goToChallenge(k) {
  const g = challengeAt(k);
  if (!session.selectedPet || session.isPartyOn || session.mode !== 'play') {
    return;
  }
  clearTimeout(tripTipTimer);
  if (currentPlaceKey() === k && petsHere().includes(session.selectedPet)) {
    openGames();
    startGame(g[0]);
    return;
  }
  if (session.openGame) {
    closeGame();
  }
  visitPlace(k);
  const t0 = Date.now();
  const go = () => {
    if (
      currentPlaceKey() === k &&
      session.mode === 'play' &&
      !session.openGame &&
      session.place === 'yard' &&
      OUTINGS[k] &&
      petsHere().includes(session.selectedPet) &&
      Date.now() - t0 > 1500
    ) {
      openGames();
      startGame(g[0]);
    } else if (Date.now() - t0 < 8000) {
      tripTipTimer = setTimeout(go, 300);
    }
  };
  tripTipTimer = setTimeout(go, 600);
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  CHALLENGE_PLACE = Object.fromEntries(TRIP_CHALLENGES.map((g) => [g[0], g[1]]));
  FIVE_LETTER_WORDS =
    'PUPPY KITTY TREAT LEASH SNOUT PAWED BARKS HOUND TABBY COLLIE BEARD SPOTS FLUFF CATCH FETCH ROAMS SNIFF CHASE SMELL TRICK SHAKE STAND SPEAK CRATE SLEEP TIRED HAPPY LOYAL SWEET BRAVE QUICK PURRS CLAWS STALK POUNCE PERCH CLIMB GROOM TEETH TONGUE BRUSH WATER BISCUIT CHEWS HOWLS GROWL YELPS LITER BEACH GRASS STICK SQUEAK ROPES PLUSH BASKET VISIT TRAIN AGILE CUDDLE SPAYED BREED BOXER CORGI HUSKY POODLE BEAGLE SHIBA MIXED COATS FURRY TAILS WHISKER SMALL LARGE YOUNG ADULT GREET GUARD HAPPY WAGGY MOUSE BIRDS SCENT TRAIL TRACK EARTH SUNNY SNOWY RAINY COUCH CHAIR WINDOW BLANKET PILLOW DREAM NIGHT KIBBLE BONES MEATY FEAST SNACK HUNGRY THIRSTY JUMPY LEAPS ZOOMS SPEEDY RESCUE FOSTER ADOPT FRIEND FAMILY BUDDY LOVED HEART GENTLE NAUGHTY SNEAKY CURIOUS SLEEPY PLAYFUL SIAMESE PERSIAN BENGAL CALICO TUXEDO KITTEN PUPPIES SPANIEL TERRIER BULLDOG MASTIFF WHIPPET HARNESS CATNIP FEATHER HAMMOCK TUNNEL GARDEN HYDRANT WALKIES NUZZLE SNUGGLE STRETCH SCRATCH BELLIES MITTENS'
      .split(' ')
      .filter((w, i, a) => a.indexOf(w) === i && w !== 'LITER' && w !== 'SPAYED' && w !== 'PAWED');
  Object.assign(GAMES, {
    naps: napSpots,
    sweep: hiddenBones,
    pipes: pipePuzzle,
    code: codeBreaker,
    word: wordPuzzle,
    ice: iceMaze,
    mystery: whoDidIt,
    herd: herdSheep,
    stones: memoryStones,
    path: pathPuzzle,
  });
  /* flat stones to hop between */
}
