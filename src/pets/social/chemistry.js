/**
 * How two particular animals get on
 */
import { extensible } from '../../core/extensible.js';
import { clamp, pick, randomBetween } from '../../core/helpers.js';
import { seconds } from '../../core/units.js';
import { freeCell } from '../../house/pathfinding.js';
import { stageOf } from '../growth/life-stages.js';
import { hasPersonality } from '../personality/personas.js';
import { bigMeetsSmall } from './big-meets-small.js';
import { comfortTogether } from './comfort-together.js';
import { duetTogether } from './duet-together.js';
import { heapTogether } from './heap-together.js';
import { hushTogether } from './hush-together.js';
import { leanOnFriend } from './lean-on-friend.js';
import { longStare } from './long-stare.js';
import { approachPolitely } from './meetings.js';
import { mentorTogether } from './mentor-together.js';
import { pesterFriend } from './pester-friend.js';
import { playPrank } from './play-prank.js';
import { protectTogether } from './protect-together.js';
import { showOff } from './show-off.js';
import { shyApproach } from './shy-approach.js';
import { spaceTogether } from './space-together.js';
import { PAIR_SCENES, bondKey, friendOf, playPairScene } from './together.js';
import { savedGame } from '../../save/game-save.js';
import { holdPose } from '../../scripting/script-runner.js';
import { session } from '../../state/session.js';

export const lowestNeed = (a, b, x, y) =>
  hasPersonality(a, x) && hasPersonality(b, y)
    ? [a, b]
    : hasPersonality(b, x) && hasPersonality(a, y)
      ? [b, a]
      : null;
export const eitherIs = (a, b, x) => (hasPersonality(a, x) ? [a, b] : hasPersonality(b, x) ? [b, a] : null);

export const SAME_PERSONALITY = {
  playful: 1,
  curious: 1,
  loving: 1,
  gentle: 1,
  sleepy: 1,
  chatty: 0.7,
  mischief: 0.8,
  brave: -0.2,
  proud: -0.5,
  foodie: -0.4,
  fearful: 0.2,
};

export const CHEMISTRY_TEXT = [
  ['gentle', 'fearful', 1],
  ['brave', 'fearful', 0.9],
  ['loving', 'fearful', 0.5],
  ['loving', 'gentle', 1],
  ['mischief', 'curious', 1],
  ['mischief', 'playful', 1],
  ['playful', 'curious', 0.8],
  ['playful', 'brave', 0.7],
  ['brave', 'curious', 0.6],
  ['sleepy', 'gentle', 0.9],
  ['sleepy', 'loving', 0.6],
  ['proud', 'gentle', 0.4],
  ['foodie', 'loving', 0.5],
  ['foodie', 'mischief', 0.5],
  ['chatty', 'loving', 0.7],
  ['chatty', 'curious', 0.5],
  ['proud', 'playful', -0.7],
  ['proud', 'mischief', -0.8],
  ['proud', 'loving', -0.3],
  ['proud', 'chatty', -0.6],
  ['proud', 'brave', -0.4],
  ['sleepy', 'playful', -0.6],
  ['sleepy', 'mischief', -0.5],
  ['sleepy', 'chatty', -0.6],
  ['fearful', 'mischief', -0.8],
  ['fearful', 'playful', -0.4],
  ['fearful', 'chatty', -0.3],
  ['gentle', 'mischief', -0.2],
  ['foodie', 'proud', -0.3],
];

export function chemistry(a, b) {
  const x = a.data.pn;
  const y = b.data.pn;
  let v =
    x === y
      ? SAME_PERSONALITY[x] || 0
      : (CHEMISTRY_TEXT.find((c) => (c[0] === x && c[1] === y) || (c[0] === y && c[1] === x)) || [
          0, 0, 0.15,
        ])[2];
  const oa = stageOf(a.data);
  const ob = stageOf(b.data);
  if (oa === 0 && ob === 0) {
    v += 0.4;
  }
  if (
    ((oa === 0 && ob === 3) || (ob === 0 && oa === 3)) &&
    !hasPersonality(a, 'gentle', 'loving') &&
    !hasPersonality(b, 'gentle', 'loving')
  ) {
    v -= 0.15;
  }
  return clamp(v + Math.min(0.6, (savedGame.bond[bondKey(a, b)] || 0) * 0.03), -1, 1.4);
}

export const feelingText = (a, b) => {
  const c = chemistry(a, b);
  const q = lowestNeed(a, b, 'brave', 'fearful');
  if (q) {
    return q[0] === a ? 'keeps ' + b.data.name + ' safe' : 'feels safest beside ' + b.data.name;
  }
  if (lowestNeed(a, b, 'mischief', 'curious') || lowestNeed(a, b, 'mischief', 'playful')) {
    return 'is ' + b.data.name + '’s partner in crime';
  }
  if (lowestNeed(a, b, 'gentle', 'fearful')) {
    return hasPersonality(a, 'gentle') ? 'knows how to calm ' + b.data.name : 'trusts ' + b.data.name;
  }
  if (stageOf(a.data) === 0 && stageOf(b.data) > 1) {
    return c > 0 ? 'copies everything ' + b.data.name + ' does' : 'pesters ' + b.data.name + ' all day';
  }
  if (stageOf(a.data) > 1 && stageOf(b.data) === 0) {
    return c > 0 ? 'is teaching ' + b.data.name + ' manners' : 'wishes ' + b.data.name + ' would sit still';
  }
  return c > 0.9
    ? 'adores ' + b.data.name
    : c > 0.55
      ? 'loves being near ' + b.data.name
      : c > 0.2
        ? 'gets along with ' + b.data.name
        : c > -0.2
          ? 'puts up with ' + b.data.name
          : c > -0.55
            ? 'finds ' + b.data.name + ' a bit much'
            : 'keeps a careful distance from ' + b.data.name;
};

export /* scenes that only make sense between those two. Each entry: weight, scene, who leads, who answers */
const pairChoices = extensible(function (petA, petB) {
  const L = [];
  const A = (w, k, q) => {
    if (q && w > 0) {
      L.push([w, k, q[0], q[1]]);
    }
  };
  const ya = stageOf(petA.data);
  const yb = stageOf(petB.data);
  const sa = petA.root.scale.x * petA.model.H;
  const sb = petB.root.scale.x * petB.model.H;
  const sad = (q) => q.data.joy < 45 || q.fear > 0.35;
  A(2, 'protect', lowestNeed(petA, petB, 'brave', 'fearful'));
  for (const k of ['gentle', 'loving', 'brave']) {
    if (hasPersonality(petA, k) && sad(petB)) {
      A(2.4, 'comfort', [petA, petB]);
    } else if (hasPersonality(petB, k) && sad(petA)) {
      A(2.4, 'comfort', [petB, petA]);
    }
  }
  A(1.5, 'prank', eitherIs(petA, petB, 'mischief'));
  A(1.3, 'show', eitherIs(petA, petB, 'curious'));
  A(1.2, 'lean', eitherIs(petA, petB, 'loving'));
  if (hasPersonality(petA, 'chatty') || hasPersonality(petB, 'chatty')) {
    A(1.3, 'duet', eitherIs(petA, petB, 'chatty'));
  }
  const pro = eitherIs(petA, petB, 'proud');
  if (pro) {
    A(chemistry(petA, petB) < 0.2 ? 1.8 : 0.5, 'space', pro);
  }
  if (pro || (hasPersonality(petA, 'brave') && hasPersonality(petB, 'brave'))) {
    A(0.7, 'stare', [petA, petB]);
  }
  A(
    1.4,
    'pester',
    lowestNeed(petA, petB, 'playful', 'sleepy') ||
      lowestNeed(petA, petB, 'playful', 'proud') ||
      (ya === 0 && yb === 3 ? [petA, petB] : yb === 0 && ya === 3 ? [petB, petA] : null),
  );
  A(1.5, 'shy', eitherIs(petA, petB, 'fearful'));
  A(1.1, 'eyes', eitherIs(petA, petB, 'foodie'));
  A(1.2, 'heap', eitherIs(petA, petB, 'sleepy'));
  A(0.8, 'hush', eitherIs(petA, petB, 'gentle'));
  if (ya === 0 && yb > 1) {
    A(1.9, 'mentor', [petB, petA]);
  }
  if (yb === 0 && ya > 1) {
    A(1.9, 'mentor', [petA, petB]);
  }
  if (sa / sb > 1.5) {
    A(1.1, 'bigsmall', [petA, petB]);
  } else if (sb / sa > 1.5) {
    A(1.1, 'bigsmall', [petB, petA]);
  }
  return L;
});

export const pointBeside = (petA, petB, s = 1, f = 0) => {
  const w = 0.2 * (petA.root.scale.x + petB.root.scale.x) + 0.1;
  return freeCell(
    petB.pos.x + Math.cos(petB.yaw) * w * s + Math.sin(petB.yaw) * f,
    petB.pos.z - Math.sin(petB.yaw) * w * s + Math.cos(petB.yaw) * f,
  );
};

export const PAIR_SCENE_TEXT = {
  protect: 'A_ is keeping watch over B_',
  comfort: 'A_ noticed B_ could use a friend',
  prank: 'A_ is up to something, and it involves B_',
  pester: 'A_ wants B_ to play. Now.',
  duet: 'A_ and B_ have something to sing about',
  show: 'A_ has something to show B_',
  lean: 'A_ is going in for a lean on B_',
  space: 'A_ would like some room, B_',
  stare: 'A_ and B_ are having a staring contest',
  shy: 'A_ is working up the courage to meet B_',
  mentor: 'A_ is giving B_ a lesson',
  bigsmall: 'A_ is getting down to B_’s level',
  eyes: 'A_ has noticed B_ has a snack',
  heap: 'A_ is looking for a pillow, and B_ looks soft',
  hush: 'A_ is sitting quietly with B_',
};

export const NATURAL_SCENES = new Set([
  'protect',
  'comfort',
  'prank',
  'pester',
  'duet',
  'show',
  'lean',
  'space',
  'stare',
  'shy',
  'mentor',
  'bigsmall',
  'eyes',
  'heap',
  'hush',
]);

export /* let them sort it out themselves: picks the scene that suits this pair */
function playTheirWay(a = session.selectedPet, b) {
  b = b || friendOf(a);
  if (!a || !b) {
    return;
  }
  const L = pairChoices(a, b);
  if (!L.length) {
    playPairScene(pick(['hello', 'groom', 'nap']), a, b);
    return;
  }
  let r = Math.random() * L.reduce((s, q) => s + q[0], 0);
  for (const [w, k, x, y] of L) {
    r -= w;
    if (r <= 0) {
      playPairScene(k, x, y);
      return;
    }
  }
}

/** Runs once at start-up, in the order listed in app/features.js. */
const morePairScenes = {
  protect: protectTogether,
  comfort: comfortTogether,
  prank: playPrank,
  pester: pesterFriend,
  duet: duetTogether,
  show: showOff,
  lean: leanOnFriend,
  space: spaceTogether,
  *stare(a, b) {
    yield* approachPolitely(a, b, 0.55);
    for (const [p, o] of [
      [a, b],
      [b, a],
    ]) {
      holdPose(p, 'stand', null, o.headPos());
    }
    yield seconds(1.8);
    a.tw = 0.3;
    yield seconds(0.8);
    b.tw = 0.3;
    const w = a.data.per.bold + randomBetween(0.2, -0.2) > b.data.per.bold ? a : b;
    const l = w === a ? b : a;
    holdPose(l, 'sit', l.yaw + 1, null);
    l.slowBlink();
    yield seconds(1);
    holdPose(w, 'sit', null, null);
    w.slowBlink();
    yield seconds(1.4);
    return l.data.name + ' looked away first. ' + w.data.name + ' is being gracious about it.';
  },
  shy: shyApproach,
  mentor: mentorTogether,
  bigsmall: bigMeetsSmall,
  eyes: longStare,
  heap: heapTogether,
  hush: hushTogether,
};

export function setup() {
  Object.assign(PAIR_SCENES, morePairScenes);
}
