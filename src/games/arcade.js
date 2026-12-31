/**
 * Puzzles and games
 */
import * as THREE from 'three';
import { sound } from '../audio/sound-effects.js';
import { REWARDS } from '../config/rewards.js';
import { byId, color, pick } from '../core/helpers.js';
import { chance, seconds } from '../core/units.js';
import { emitParticles } from '../engine/particles.js';
import { camera3d, canvas, scene } from '../engine/renderer.js';
import { earnCoins } from '../game/coins.js';
import { changeNeed } from '../game/session.js';
import {
  BRAIN_TEASERS,
  DIFFICULTY_NAMES,
  TRIP_CHALLENGES,
  basePay,
  difficultyLevel,
  gameName,
  goToChallenge,
  isBrainTeaser,
  moveOthersAside,
} from './brain-teasers.js';
import { echoGame } from './echo-game.js';
import { maze } from './maze.js';
import { pawPairs } from './paw-pairs.js';
import { slidePuzzle } from './slide-puzzle.js';
import { spotThePet } from './spot-the-pet.js';
import { treatCatch } from './treat-catch.js';
import { freeCell } from '../house/pathfinding.js';
import { OUTINGS } from '../outings/destinations.js';
import { writeDiary } from '../pets/personality/nature.js';
import { saveGame, savedGame } from '../save/game-save.js';
import {
  finishScript,
  holdPose,
  playScript,
  scripts,
  untilStill,
  walkTo,
} from '../scripting/script-runner.js';
import { SEASON_ICONS } from '../seasons/seasons.js';
import { clock } from '../state/clock.js';
import { graphics } from '../state/graphics.js';
import { props } from '../state/props.js';
import { puzzle } from '../state/puzzle.js';
import { session } from '../state/session.js';
import { view } from '../state/view.js';
import { createElement } from '../ui/hud.js';
import { drawTray, setMenu } from '../ui/toolbar.js';

export const ARCADE_GAMES = [
  ['memory', 'Paw pairs', 'Flip cards and find every pair.', 'pairs'],
  ['maze', 'Bone maze', 'Guide them through the maze and collect the bones.', 'maze'],
  ['echo', 'Copy the moves', 'Watch the tricks, then repeat them in order.', 'moves'],
  ['slide', 'Picture puzzle', 'Slide the tiles to finish a photo of your own pet.', 'size'],
  ['catch', 'Treat catch', 'Move side to side. Catch treats, dodge the soap.', 'treats'],
  ['seek', 'Hot and cold', 'Tap the floor. They’ll tell you when the treasure is near.', 'tries'],
];
export const gameLevel = (k) => (savedGame.gm && savedGame.gm[k]) || 0;

export const gamesToday = () => {
  const t = new Date();
  const d = t.getFullYear() + '-' + t.getMonth() + '-' + t.getDate();
  if (!savedGame.gd || savedGame.gd.d !== d) {
    savedGame.gd = {
      d,
      n: [],
    };
  }
  return savedGame.gd;
};

const BONUS_EVERY = 5;
/** Every fifth level pays double. */
export const isBonusLevel = (k) => (gameLevel(k) + 1) % BONUS_EVERY === 0;

export const gamePay = (k) => basePay(k) * (gamesToday().n.includes(k) ? 1 : 2) * (isBonusLevel(k) ? 2 : 1);
export const setGameBody = (...a) => byId('gmB').replaceChildren(...a);

export const setGameMessage = (t) => {
  byId('gmM').textContent = t;
};

export const gameListRow = (k, n, d, go) => {
  const D = gamesToday();
  const r = createElement('div');
  const w = createElement('div');
  const b = createElement('button', 'Play', go || (() => startGame(k)));
  r.className = 'grow';
  w.append(
    createElement('strong', n),
    createElement('span', d),
    createElement(
      'em',
      'Level ' +
        (gameLevel(k) + 1) +
        ' · ' +
        gamePay(k) +
        ' coins' +
        (D.n.includes(k) ? '' : ' (double today)') +
        (isBonusLevel(k) ? ' · bonus level!' : ''),
    ),
  );
  b.setAttribute('aria-label', 'Play ' + n);
  b.id = 'g_' + k;
  r.append(w, b);
  return r;
};

export function openGames() {
  if (session.mode !== 'play' || !session.selectedPet || session.isPartyOn) {
    return;
  }
  sound.init();
  sound.pop();
  if (session.menu !== 'pet') {
    setMenu('pet');
  }
  if (puzzle.state && puzzle.state.end) {
    puzzle.state.end();
  }
  puzzle.state = null;
  session.openGame = 'list';
  byId('gm').hidden = false;
  byId('foot').hidden = true;
  document.body.classList.add('gaming');
  byId('gm').classList.remove('slim', 'tall');
  byId('gmT').textContent = 'Puzzles and games';
  const D = gamesToday();
  const dn = Math.min(6, D.n.length);
  setGameMessage(
    dn < 6
      ? 'First wins pay double each day. Win ' + (6 - dn) + ' more different games today for 60 extra coins.'
      : 'Six different wins today! Every level still pays.',
  );
  const pg = createElement('div');
  pg.className = 'gdots';
  for (let q = 0; q < 6; q++) {
    const i = createElement('i');
    if (q < dn) {
      i.className = 'on';
    }
    pg.append(i);
  }
  const df = createElement('div');
  df.className = 'gdif';
  df.setAttribute('role', 'group');
  df.setAttribute('aria-label', 'Difficulty');
  DIFFICULTY_NAMES.forEach((n, i) =>
    df.append(
      createElement(
        'button',
        n,
        () => {
          savedGame.gh = i;
          saveGame();
          openGames();
          byId('gmB').querySelectorAll('.gdif button')[i].focus();
        },
        (savedGame.gh | 0) === i,
      ),
    ),
  );
  setGameBody(
    pg,
    df,
    createElement('h3', 'Brain teasers'),
    ...BRAIN_TEASERS.map(([k, n, d]) => gameListRow(k, n, d)),
    createElement('h3', 'Challenges on trips'),
    ...TRIP_CHALLENGES.map(([k, w, n, d]) =>
      gameListRow(k, n + ' · ' + OUTINGS[w].n, d, () => goToChallenge(w)),
    ),
    createElement('h3', 'Quick games'),
    ...ARCADE_GAMES.map(([k, n, d]) => gameListRow(k, n, d)),
  );
  showGamePet();
  byId('gmX').focus();
}

export function closeGame() {
  if (!session.openGame) {
    return;
  }
  session.openGame = null;
  if (puzzle.state && puzzle.state.end) {
    puzzle.state.end();
  }
  puzzle.state = null;
  byId('gm').hidden = true;
  byId('foot').hidden = false;
  document.body.classList.remove('gaming');
  for (const s of [...scripts]) {
    if (s.key === 'gm') {
      finishScript(s);
    }
  }
  props.bowls.visible = true;
  drawTray();
}
/* your pet sits with you while you play, and reacts */

export /* your pet sits with you while you play, and reacts */
function showGamePet() {
  const pet = session.selectedPet;
  moveOthersAside(pet);
  if (scripts.some((s) => s.key === 'gm' && s.ps[0] === pet)) {
    return;
  }
  for (const s of [...scripts]) {
    if (s.stage || s.ps.includes(pet)) {
      finishScript(s);
    }
  }
  const s = playScript(
    [pet],
    (function* () {
      const q = freeCell(0, 1.05);
      walkTo(pet, q[0], q[1], true);
      yield untilStill(pet);
      holdPose(pet, 'sit', 0, camera3d.position);
      for (;;) {
        pet.mood2 = null;
        while (!pet.mood2) {
          yield seconds(0);
        }
        const m = pet.mood2;
        if (m === 'yay') {
          pet.delight = 1;
          pet.wag = 1;
          pet.hop(0.2);
          if (chance(0.5)) {
            pet.open(0.3);
            sound.voice(pet);
          }
          yield seconds(0.8);
        } else if (m === 'win') {
          pet.delight = 1;
          pet.spinT = 1;
          pet.hop(0.3);
          emitParticles('star', pet.headPos(), 8);
          yield seconds(1.4);
        } else if (m === 'sniff') {
          holdPose(pet, 'sniff');
          yield seconds(1.3);
        } else if (m === 'oops') {
          pet.headTiltTimer = 1;
          pet.headTiltAngle = 0.35;
          yield seconds(0.9);
        }
        holdPose(pet, 'sit', 0, camera3d.position);
      }
    })(),
    () => {
      pet.mood2 = null;
    },
  );
  s.key = 'gm';
  s.stage = true;
}

export const setGameMood = (m) => {
  if (session.selectedPet) {
    session.selectedPet.mood2 = m;
  }
};

export function startGame(k) {
  sound.pop();
  session.openGame = k;
  if (puzzle.state && puzzle.state.end) {
    puzzle.state.end();
  }
  puzzle.state = null;
  byId('gm').classList.toggle('slim', ['catch', 'seek', 'herd', 'stones', 'path', 'hurdles'].includes(k));
  byId('gmT').textContent =
    gameName(k) + ' · level ' + (gameLevel(k) + 1) + (isBonusLevel(k) ? ' · bonus!' : '');
  byId('gm').classList.toggle('tall', isBrainTeaser(k) || k === 'mystery');
  puzzle.hintsUsed = 0;
  showGamePet();
  GAMES[k](difficultyLevel(k));
}

export function winGame(k, txt, ex = 0) {
  const n = Math.round(gamePay(k) * Math.max(0.4, 1 - puzzle.hintsUsed * 0.2)) + ex;
  const D = gamesToday();
  const first = !D.n.includes(k);
  if (puzzle.state && puzzle.state.end) {
    puzzle.state.end();
  }
  puzzle.state = null;
  savedGame.gm = savedGame.gm || {};
  savedGame.gm[k] = gameLevel(k) + 1;
  earnCoins(n, 'gm');
  if (first) {
    D.n.push(k);
  }
  let bonus = '';
  if (first && D.n.length === 6) {
    earnCoins(REWARDS.allGamesPlayed.coins, 'gmAll');
    bonus = ' And 60 more for six different wins today!';
    writeDiary(session.selectedPet.data.name + ' helped win six different puzzles today.');
  }
  changeNeed(session.selectedPet, 'joy', 14);
  sound.yay();
  setGameMood('win');
  saveGame();
  byId('gm').classList.remove('slim', 'tall');
  showGamePet();
  setGameMessage((txt || 'Solved!') + ' +' + n + ' coins.' + bonus);
  const a = createElement('button', isBonusLevel(k) ? 'Bonus level: double coins' : 'Next level', () =>
    startGame(k),
  );
  const b = createElement('button', 'All games', () => openGames());
  a.className = 'wideB';
  b.className = 'wideB alt';
  setGameBody(a, b);
  a.focus();
  session.openGame = 'won';
}

export function loseGame(k, txt) {
  if (puzzle.state && puzzle.state.end) {
    puzzle.state.end();
  }
  puzzle.state = null;
  sound.tone(330, 220, 0.3, 'triangle', 0.12);
  setGameMood('oops');
  byId('gm').classList.remove('slim', 'tall');
  showGamePet();
  setGameMessage(txt);
  const a = createElement('button', 'Try again', () => startGame(k));
  const b = createElement('button', 'All games', () => openGames());
  a.className = 'wideB';
  b.className = 'wideB alt';
  setGameBody(a, b);
  a.focus();
  session.openGame = 'lost';
}
/* little pictures for the cards */

export /* little pictures for the cards */
const CARD_PICTURES = [
  [
    '#e0564c',
    '<path d="M12 20S4 15 4 9.500A4.200 4.200 0 0 1 12 7.500 4.200 4.200 0 0 1 20 9.500C20 15 12 20 12 20z"/>',
  ],
  [
    '#f0a02c',
    '<path d="m12 3 2.700 5.800 6.300.800-4.600 4.300 1.200 6.300L12 17l-5.600 3.200 1.200-6.300L3 9.600l6.300-.800z"/>',
  ],
  ['#4a9fb8', '<path d="M3 12c4-6 10-6 14 0-4 6-10 6-14 0zM17 12l4-4v8zM8 11h.010"/>'],
  [
    '#8a5a34',
    '<path d="M7 10.500a2.500 2.500 0 1 1 1-4.500 2.500 2.500 0 1 1 1 3.500l6 5a2.500 2.500 0 1 1 1 3.500 2.500 2.500 0 1 1-3-2z"/>',
  ],
  ['#5fae72', SEASON_ICONS[2]],
  ['#e8a21c', SEASON_ICONS[1]],
  ['#6f8fd0', SEASON_ICONS[3]],
  [
    '#8e6fc9',
    '<circle cx="12" cy="12" r="8.500"/><path d="M5.500 6.500c4 3 4 8 0 11M18.500 6.500c-4 3-4 8 0 11"/>',
  ],
  [
    '#ec5f86',
    '<circle cx="12" cy="15" r="4.200"/><circle cx="6" cy="10.500" r="1.900"/><circle cx="10" cy="6.500" r="1.900"/><circle cx="14" cy="6.500" r="1.900"/><circle cx="18" cy="10.500" r="1.900"/>',
  ],
  ['#7a4226', '<path d="M4 11 12 4l8 7v9H4zM10 20v-5h4v5"/>'],
];

export const GRID_DIRECTIONS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

export const shuffle = (a) => {
  for (let i = a.length; i-- > 1;) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const GAMES = {
  memory: pawPairs,
  maze: maze,
  echo: echoGame,
  slide: slidePuzzle,
  catch: treatCatch,
  seek: spotThePet,
};

export /* a portrait of the real pet for the picture puzzle */
function snapPet() {
  const pet = session.selectedPet;
  const Q = 480;
  const c = document.createElement('canvas');
  c.width = c.height = Q;
  const vis = scene.children.filter((q) => !q.isLight && q.visible && q !== pet.root);
  const bg = scene.background;
  const fg = scene.fog;
  const o = {
    y: pet.yaw,
    ps: pet.pos.clone(),
    pose: pet.pose,
    l: pet.look,
  };
  vis.forEach((q) => (q.visible = false));
  const was = pet.root.visible;
  pet.root.visible = true;
  scene.background = color(pick(['#f7c9a9', '#bfe0e6', '#d9cdf0', '#cfe3bd']));
  scene.fog = null;
  pet.pos.set(0, 0, 0);
  pet.look = null;
  for (let i = 0; i < 20; i++) {
    pet.activity = 'do';
    pet.pose = 'sit';
    pet.t = 9;
    pet.yaw = pet.wantYaw = 0.35;
    pet.delight = 0.4;
    pet.update(0.05, clock.now + i * 0.05);
  }
  const k = new THREE.PerspectiveCamera(28, 1, 0.05, 40);
  const h = pet.headPos();
  k.position.set(0.25, h.y * 0.8, 3.1 * Math.max(0.8, pet.model.H / 0.4) * pet.root.scale.x);
  k.lookAt(0.05, h.y * 0.62, 0);
  const dp = graphics.renderer.getPixelRatio();
  const sz = Math.min(Q / dp, canvas.clientHeight, canvas.clientWidth);
  graphics.renderer.setViewport(0, 0, sz, sz);
  graphics.renderer.setScissor(0, 0, sz, sz);
  graphics.renderer.setScissorTest(true);
  graphics.renderer.render(scene, k);
  const d = graphics.renderer.domElement;
  c.getContext('2d').drawImage(d, 0, d.height - sz * dp, sz * dp, sz * dp, 0, 0, Q, Q);
  graphics.renderer.setScissorTest(false);
  graphics.renderer.setViewport(0, 0, view.width, view.height);
  vis.forEach((q) => (q.visible = true));
  pet.root.visible = was;
  scene.background = bg;
  scene.fog = fg;
  pet.pos.copy(o.ps);
  pet.yaw = pet.wantYaw = o.y;
  pet.pose = o.pose;
  pet.look = o.l;
  pet.ground();
  const x = c.getContext('2d');
  const f = [
    [60, 70],
    [420, 60],
    [60, 400],
    [430, 380],
    [240, 40],
  ];
  x.fillStyle = '#ffffff66';
  for (const [a, b] of f) {
    x.beginPath();
    x.ellipse(a, b + 7, 12, 10, 0, 0, 7);
    x.fill();
    for (const [q, w] of [
      [-13, -3],
      [-5, -12],
      [5, -12],
      [13, -3],
    ]) {
      x.beginPath();
      x.arc(a + q, b + w, 4.5, 0, 7);
      x.fill();
    }
  }
  return c;
}
