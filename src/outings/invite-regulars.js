/** Fills a place with other people's pets. */
import { randomBetween } from '../core/helpers.js';
import { scene } from '../engine/renderer.js';
import { pets } from '../game/session.js';
import { guests } from './destinations.js';
import { freeSpot } from '../pets/movement/personal-space.js';
import { ensureNature } from '../pets/personality/nature.js';
import { Pet } from '../pets/pet.js';
import { session } from '../state/session.js';
import { drawTray } from '../ui/toolbar.js';

const MILLISECONDS_PER_DAY = 864e5;

/**
 * Tops the guests up to `count`, choosing from `regulars`. The list moves along by one each day,
 * so different pets are around tomorrow.
 */
export function inviteRegulars(regulars, count, { wear = {}, area } = {}) {
  const day = Math.floor(Date.now() / MILLISECONDS_PER_DAY);
  const isHere = (regular) => guests.some((guest) => guest.data.id === regular.id);
  for (let i = 0; i < regulars.length && guests.length < count; i++) {
    const regular = regulars[(day + i) % regulars.length];
    if (!isHere(regular)) welcomeGuest(regular, wear, area);
  }
  drawTray();
}

function welcomeGuest(regular, wear, area) {
  const data = {
    ...JSON.parse(JSON.stringify(regular)),
    food: 90,
    water: 90,
    clean: 85,
    joy: 75,
    energy: 95,
    wear: regular.wear ?? wear,
    tr: {},
    loc: session.outingKey,
  };
  ensureNature(data);
  data.per.social = Math.max(data.per.social, 0.7);
  const guest = new Pet(data);
  guest.isVisitor = true;
  guest.loc = session.outingKey;
  guest.lab = '';
  scene.add(guest.root);
  const [x, z] = freeSpot(guest, randomBetween(area.x1, area.x0), randomBetween(area.z1, area.z0));
  guest.pos.set(x, 0, z);
  guest.yaw = guest.wantYaw = randomBetween(3, -3);
  guest.ground();
  guest.set('idle', { t: randomBetween(4, 1.5) });
  pets.push(guest);
  guests.push(guest);
}
