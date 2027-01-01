import * as THREE from 'three';
import { extensible } from '../core/extensible.js';
import { byId, color, pick, randomBetween } from '../core/helpers.js';
import { currentSky, roomGroup, scene, yardGroup } from '../engine/renderer.js';
import { welcomeHome } from './homecoming.js';
import { changeNeed, pets, say } from './session.js';
import { closeGame } from '../games/arcade.js';
import { buildNavGrid, strollBounds, walkableBounds } from '../house/pathfinding.js';
import { buildRoom, roomDressing, settle, updateRoomLights } from '../house/room-builder.js';
import { isOutdoors, isTrip, petsHere, placeName } from '../house/travel.js';
import { OUTINGS } from '../outings/destinations.js';
import { endBath } from '../pets/care/bath.js';
import { litShow } from '../pets/care/potty.js';
import { showBirthdayButton } from '../pets/growth/birthdays.js';
import { freeSpot } from '../pets/movement/personal-space.js';
import { savedGame } from '../save/game-save.js';
import { stopAll } from '../scripting/script-runner.js';
import { freeOut } from '../seasons/seasons.js';
import { roomState } from '../state/room-state.js';
import { saveState } from '../state/save-state.js';
import { session } from '../state/session.js';
import { taps } from '../state/taps.js';
import { view } from '../state/view.js';
import { drawPetTabs } from '../ui/hud.js';
import { tabState } from '../ui/pet-card.js';
import { setMenu } from '../ui/toolbar.js';

export const resetPets = () => {
  for (const pet of pets) {
    pet.leapArc = null;
    pet.free = false;
    pet.hid = false;
    pet.pos.y = 0;
    pet.busy = 0;
    pet.onEat = null;
    pet.leaving = null;
    pet.rollAngle = 0;
    pet.sideRollAngle = null;
    pet.rolling = false;
    pet.rollTime = 0;
    pet.nudgeTime = 0;
    pet.v = 0;
    pet.forcedSpeed = 0;
  }
};

export const setScene = extensible(function () {
  const d = session.mode === 'closet' || session.mode === 'adopt';
  const y = session.place === 'yard' && !d;
  roomGroup.visible = session.place === 'room' && !d;
  yardGroup.visible = y;
  roomDressing.visible = d;
  const O = OUTINGS[session.outingKey];
  for (const k in OUTINGS) {
    if (OUTINGS[k].g && session.mode === 'play' && !(session.place === 'yard' && k === session.outingKey)) {
      freeOut(k);
    }
  }
  for (const k in OUTINGS) {
    if (OUTINGS[k].g) {
      OUTINGS[k].g.visible = y && k === session.outingKey;
    }
  }
  yardGroup.visible = y && session.outingKey === 'yard';
  if (y && O.mk && !O.g) {
    O.g = new THREE.Group();
    O.mk(O.g);
    scene.add(O.g);
  }
  const sk = currentSky();
  scene.background = color(y ? sk : '#f3d9b1');
  scene.fog = y ? new THREE.Fog(sk, O.fog || 9, O.far || 26) : null;
});

export function goPlace(p) {
  session.isPartyOn = false;
  taps.openItem = null;
  taps.openSpot = null;
  view.orbit = 0;
  view.tilt = view.mode === 2 ? 0.18 : 0;
  view.orbitVelocity = view.tiltVelocity = 0;
  if (session.openGame) {
    closeGame();
  }
  stopAll();
  endBath();
  resetPets();
  session.place = p;
  if (p === 'room' && session.builtRoomKey !== session.roomKey) {
    buildRoom();
    session.builtRoomKey = session.roomKey;
    if (!savedGame.lz && session.roomKey === 'living' && roomState.items.some((i) => i.k === 'litter')) {
      savedGame.lz = 1;
      settle();
      buildNavGrid();
    }
  } else {
    buildNavGrid();
  }
  litShow();
  setScene();
  updateRoomLights();
  const L = petsHere();
  L.forEach((q) => {
    q.set('idle', {
      t: randomBetween(2.5, 0.6),
      pose: pick(['sit', 'stand']),
    });
    q.pos.set(99, 0, 99);
  });
  const arrivals = strollBounds(0);
  L.forEach((other, i) => {
    const c = freeSpot(
      other,
      other === session.selectedPet ? 0 : randomBetween(arrivals.x1, arrivals.x0),
      other === session.selectedPet ? 1.1 : randomBetween(1.9, walkableBounds().z0),
    );
    other.pos.set(c[0], 0, c[1]);
    other.yaw = other.wantYaw = randomBetween(0.8, -0.8);
    other.ground();
    if (p === 'yard' && !other.model.cat) {
      other.delight = 0.6;
      changeNeed(other, 'joy', 3);
    }
  });
  fadeScreen();
  if (session.mode === 'play' && session.selectedPet) {
    setMenu(p === 'yard' ? 'explore' : 'pet');
    if (p === 'room') {
      say('This is the ' + placeName(session.roomKey) + '.');
    }
  }
  showBirthdayButton();
  tabState();
}

export function fadeScreen() {
  const f = byId('fade');
  f.style.transition = 'none';
  f.style.opacity = 1;
  f.offsetWidth;
  f.style.transition = f.textContent ? 'opacity .6s .7s' : '';
  f.style.opacity = 0;
  setTimeout(() => (f.textContent = ''), 1500);
}

export const beginGame = extensible(function () {
  for (const p of pets) {
    if (isTrip(p.loc)) {
      p.loc = 'living';
    }
  }
  if (session.selectedPet) {
    if (isOutdoors(session.selectedPet.loc)) {
      session.selectedPet.loc = 'living';
    }
    session.roomKey = session.selectedPet.loc;
  }
  session.outingKey = 'yard';
  session.builtRoomKey = null;
  goPlace('room');
  showHome();
  welcomeHome(saveState.isReplaced);
  saveState.isReplaced = 0;
});

export function showHome() {
  session.mode = 'play';
  setScene();
  byId('top').hidden = byId('foot').hidden = false;
  byId('adopt').hidden = byId('closet').hidden = true;
  drawPetTabs();
  setMenu('pet');
}
/* adoption */
