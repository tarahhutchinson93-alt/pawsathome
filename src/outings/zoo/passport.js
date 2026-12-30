/** The zoo passport: a stamp for every kind of animal your pets have met. */
import * as THREE from 'three';
import { sound } from '../../audio/sound-effects.js';
import { FULL_PASSPORT_COINS, ZOO_STAMPS, ZOO_X } from '../../config/zoo.js';
import { matte } from '../../engine/materials.js';
import { canvasTexture } from '../../engine/renderer.js';
import { cylinder, group, roundedBox } from '../../engine/shapes.js';
import { wood } from '../../engine/surface-materials.js';
import { earnCoins } from '../../game/coins.js';
import { say } from '../../game/session.js';
import { OUTINGS } from '../destinations.js';
import { writeDiary } from '../../pets/personality/nature.js';
import { saveGame, savedGame } from '../../save/game-save.js';

export const PASSPORT_BOARD = { x: ZOO_X.gate + 0.75, z: -2.75 };
const PAGE = { width: 512, height: 320, columns: 4, cell: 118 };
const STAMP_COLORS = ['#d9705c', '#5f8fb0', '#c98a2a', '#8a6b50', '#3f6f8a', '#c9592c', '#7a8f4a', '#d9607a'];

const stamps = () => savedGame.zoo;
export const stampsCollected = () => ZOO_STAMPS.filter(([key]) => stamps()[key]).length;
export const missingStamps = () => ZOO_STAMPS.filter(([key]) => !stamps()[key]).map(([, name]) => name);

function drawPage(context) {
  context.fillStyle = '#fff8e8';
  context.fillRect(0, 0, PAGE.width, PAGE.height);
  context.fillStyle = '#4a2f1c';
  context.textAlign = 'center';
  context.font = '800 36px Inter, sans-serif';
  context.fillText('Zoo passport', PAGE.width / 2, 46);
  ZOO_STAMPS.forEach(([key, name], i) => {
    const x = 80 + (i % PAGE.columns) * PAGE.cell;
    const y = 120 + Math.floor(i / PAGE.columns) * PAGE.cell;
    const isStamped = !!stamps()[key];
    context.save();
    context.translate(x, y);
    context.rotate(isStamped ? ((i * 7) % 5) * 0.09 - 0.18 : 0);
    context.lineWidth = isStamped ? 6 : 2;
    context.strokeStyle = context.fillStyle = isStamped ? STAMP_COLORS[i] : '#d8c7ab';
    context.beginPath();
    context.arc(0, 0, 44, 0, Math.PI * 2);
    context.stroke();
    context.font = '700 16px Inter, sans-serif';
    context.fillText(name, 0, 6);
    context.restore();
  });
}

/** Every stamp changes the page, so the texture is drawn again each time. */
function pageMaterial() {
  return matte('#fff', { map: canvasTexture(PAGE.width, PAGE.height, drawPage) });
}

export function passportBoard() {
  const page = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.8), pageMaterial());
  page.position.set(0, 1.12, 0.045);
  const board = group(
    cylinder(0.05, 0.06, 1.5, wood('#a8683b'), -0.66, 0.75, 0, 10),
    cylinder(0.05, 0.06, 1.5, wood('#a8683b'), 0.66, 0.75, 0, 10),
    roundedBox(1.44, 0.95, 0.07, 0.04, wood('#c98d58'), 0, 1.12, 0),
    roundedBox(1.66, 0.07, 0.3, 0.03, matte('#e8735f'), 0, 1.65, 0.04),
    page,
  );
  board.userData.page = page;
  return board;
}

/** Stamps the passport the first time a pet meets an animal here. */
export function stampPassport(key) {
  if (stamps()[key]) return;
  stamps()[key] = 1;
  const board = OUTINGS.zoo.g && OUTINGS.zoo.passport;
  if (board) {
    const { page } = board.userData;
    page.material.map.dispose();
    page.material = pageMaterial();
  }
  const name = ZOO_STAMPS.find(([stampKey]) => stampKey === key)[1];
  const count = stampsCollected();
  if (count === ZOO_STAMPS.length) {
    sound.yay();
    earnCoins(FULL_PASSPORT_COINS, 'zooPassport');
    writeDiary('We filled the whole zoo passport.');
    say(`Passport full! All ${count} stamps, and ${FULL_PASSPORT_COINS} coins.`);
  } else {
    sound.coin();
    say(`New passport stamp: ${name}. ${count} of ${ZOO_STAMPS.length} so far.`);
  }
  saveGame();
}
