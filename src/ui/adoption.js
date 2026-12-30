import { sound } from '../audio/sound-effects.js';
import { ADOPTION_PRICE, FREE_ADOPTIONS } from '../config/economy.js';
import { extensible } from '../core/extensible.js';
import { byId, pick } from '../core/helpers.js';
import { emitParticles } from '../engine/particles.js';
import { camera3d, scene } from '../engine/renderer.js';
import { resetPets, setScene, showHome } from '../game/scenes.js';
import { pets, say } from '../game/session.js';
import { spawn } from '../game/spawning.js';
import { currentPlaceKey, ownPets } from '../house/travel.js';
import { dropGuests } from '../outings/destinations.js';
import { dyedBodies } from '../pets/body/body-builder.js';
import { BREEDS } from '../pets/breeds/base-breeds.js';
import { breedList, fillBreedSelect } from '../pets/breeds/more-breeds.js';
import { litterIn } from '../pets/care/potty.js';
import { SPECIAL_NEEDS } from '../pets/care/special-needs.js';
import { cleanSpec } from '../pets/lookalike/lookalike-breed.js';
import { resetPhotoMaker, strokes } from '../pets/lookalike/paintbrush.js';
import {
  cancelPhotoRequest,
  checkPhotoModel,
  currentLookalikeId,
  drawPhotoMaker,
  drawTintPanel,
} from '../pets/lookalike/photo-maker.js';
import { ensureNature, writeDiary } from '../pets/personality/nature.js';
import { Pet } from '../pets/pet.js';
import { saveGame, savedGame } from '../save/game-save.js';
import { stopAll } from '../scripting/script-runner.js';
import { adoption } from '../state/adoption.js';
import { closet } from '../state/closet.js';
import { lookalike } from '../state/lookalike.js';
import { props } from '../state/props.js';
import { session } from '../state/session.js';
import { rollSpecialPet } from './adoption-special-care.js';
import { closeAll } from './toolbar.js';

export const adoptionChoices = () =>
  adoption.kind === 'pic'
    ? [currentLookalikeId()]
    : adoption.kind === 'mix'
      ? [
          'mix:' +
            adoption.mixParentA +
            ':' +
            adoption.mixParentB +
            ':' +
            adoption.mixSeed +
            (adoption.mixCoat || adoption.mixColor ? ':' + adoption.mixCoat + ':' + adoption.mixColor : ''),
        ]
      : breedList(adoption.kind);

export const resetColorEditor = () => {
  if (adoption.kind !== 'pic') {
    lookalike.spec = null;
    strokes.length = 0;
  }
  adoption.colors = {};
};

export const adoptionPrice = () => (savedGame.pets.length < FREE_ADOPTIONS ? 0 : ADOPTION_PRICE);

export const openAdopt = extensible(function () {
  stopAll();
  dropGuests();
  closeAll();
  resetPets();
  adoption.colors = {};
  byId('dyeB').setAttribute('aria-pressed', 'false');
  byId('tint').hidden = true;
  byId('adopt').classList.remove('side');
  resetPhotoMaker();
  if (adoption.kind === 'pic') {
    adoption.kind = 'dog';
  }
  adoption.mixCoat = adoption.mixColor = '';
  session.mode = 'adopt';
  setScene();
  byId('adopt').hidden = false;
  byId('top').hidden = byId('foot').hidden = true;
  byId('adX').hidden = !ownPets().length;
  props.bowls.visible = false;
  pets.forEach((pet) => (pet.root.visible = false));
  if (savedGame.pets.length === 1) {
    setKind(BREEDS[savedGame.pets[0].breed].k === 'dog' ? 'cat' : 'dog');
  } else {
    setKind(adoption.kind);
  }
});

export function setKind(k) {
  cancelPhotoRequest();
  if (adoption.kind === 'pic' && k !== 'pic') {
    lookalike.keepSpec = lookalike.spec;
  }
  const wasP = adoption.kind === 'pic';
  adoption.kind = k;
  lookalike.editorPlace = 'adopt';
  lookalike.brush = null;
  strokes.length = 0;
  if (k === 'pic') {
    if (!wasP) {
      lookalike.spec = lookalike.keepSpec;
    }
  } else {
    lookalike.spec = null;
  }
  adoption.index = 0;
  adoption.colors = {};
  if (k === 'pic' && lookalike.spec && lookalike.spec.z.eye2) {
    adoption.colors.eye2 = lookalike.spec.z.eye2;
  }
  byId('kPic').setAttribute('aria-pressed', k === 'pic');
  byId('pic').hidden = k !== 'pic';
  byId('dyeB').hidden = k === 'pic';
  if (k === 'pic') {
    byId('tint').hidden = true;
    byId('dyeB').setAttribute('aria-pressed', 'false');
    if (!lookalike.model) {
      checkPhotoModel();
    }
  }
  byId('adopt').classList.toggle('side', k === 'pic' || !byId('tint').hidden);
  byId('adopt').classList.toggle('pic', k === 'pic');
  byId('adopt').classList.toggle('mix', k === 'mix');
  byId('kMix').setAttribute('aria-pressed', k === 'mix');
  byId('mixer').hidden = k !== 'mix';
  byId('prev').hidden = byId('next').hidden = k === 'mix' || k === 'pic';
  byId('kDog').setAttribute('aria-pressed', k === 'dog');
  byId('kCat').setAttribute('aria-pressed', k === 'cat');
  showBreed();
}

export function showBreed() {
  const L = adoptionChoices();
  adoption.index = (adoption.index + L.length) % L.length;
  const id0 = L[adoption.index];
  const tn = !byId('tint').hidden && adoption.kind !== 'pic';
  if (tn && !lookalike.spec) {
    lookalike.spec = cleanSpec({
      k: BREEDS[id0].k,
      base: id0,
    });
  }
  const id = (adoption.previewId = adoption.kind !== 'pic' && lookalike.spec ? currentLookalikeId() : id0);
  const b = BREEDS[id];
  const oy = adoption.previewPet && lookalike.brush ? adoption.previewPet.yaw : 0.35;
  if (adoption.previewPet) {
    const k = adoption.previewPet.model.dk;
    const G = adoption.previewPet.model.g;
    adoption.previewPet.remove();
    if (
      k &&
      adoption.previewPet.data.breed.startsWith('pic:') &&
      adoption.previewPet.data.breed !== id &&
      !pets.some((p) => p.model.g === G)
    ) {
      delete dyedBodies[k];
      G.dispose();
    }
  }
  rollSpecialPet(id0);
  adoption.previewPet = new Pet({
    ...adoption.colors,
    cr: byId('careS').value,
    breed: id,
    name: '',
    age: +byId('ageS').value,
    wear: {},
    tr: {},
    joy: 85,
    food: 90,
    water: 90,
    clean: 90,
  });
  adoption.previewPet.pos.set(0, 0, 1);
  adoption.previewPet.yaw = oy;
  adoption.previewPet.wantYaw = oy;
  adoption.previewPet.pose = 'stand';
  adoption.previewPet.activity = 'show';
  adoption.previewPet.t = 1.4;
  adoption.previewPet.lookAt = adoption.previewPet.look = camera3d.position;
  scene.add(adoption.previewPet.root);
  byId('bName').textContent = b.n;
  if (adoption.kind === 'pic') {
    if (byId('nameIn').dataset.b !== 'pic') {
      byId('nameIn').value = '';
      byId('nameIn').dataset.b = 'pic';
    }
    drawPhotoMaker();
  } else if (byId('nameIn').dataset.b !== id0) {
    const free = b.names.filter((n) => !savedGame.pets.some((p) => p.name === n));
    byId('nameIn').value = pick(free.length ? free : b.names);
    byId('nameIn').dataset.b = id0;
  }
  const c = adoptionPrice();
  byId('adoptB').textContent = c ? 'Adopt · ' + c : 'Adopt';
  byId('adoptB').disabled = savedGame.coins < c;
  if (tn) {
    drawTintPanel();
  }
  {
    const q = byId('breedS');
    const on = adoption.kind === 'dog' || adoption.kind === 'cat';
    q.hidden = !on;
    byId('bName').hidden = on;
    if (on) {
      if (q.dataset.k !== adoption.kind) {
        fillBreedSelect(q, adoption.kind);
        q.dataset.k = adoption.kind;
      }
      q.value = id0;
    }
  }
  for (const [i, v] of [
    ['mW', adoption.mixCoat],
    ['mC', adoption.mixColor],
  ]) {
    for (const x of byId(i).children) {
      x.setAttribute('aria-pressed', x.value === v);
    }
  }
  byId('bDesc').textContent =
    savedGame.coins < c
      ? 'You need ' + (c - savedGame.coins) + ' more coins to adopt'
      : adoption.kind === 'mix'
        ? 'Shuffle for different ears, tail and coat'
        : adoption.kind === 'pic'
          ? 'Your own pet, in the game'
          : b.d;
  if (byId('careS').value && savedGame.coins >= c) {
    byId('bDesc').textContent = SPECIAL_NEEDS[byId('careS').value].ad.replace(
      /\{n\}/g,
      byId('nameIn').value.trim() || 'This one',
    );
  }
}

export const adoptPet = extensible(function () {
  const n = byId('nameIn').value.trim() || BREEDS[adoption.previewId].names[0];
  if (savedGame.coins < adoptionPrice()) {
    return;
  }
  savedGame.coins -= adoptionPrice();
  const d = {
    ...JSON.parse(JSON.stringify(adoption.colors)),
    age: +byId('ageS').value,
    energy: 84,
    loc: currentPlaceKey(),
    id: Date.now().toString(36),
    breed: adoption.previewId,
    name: n,
    food: 62,
    water: 66,
    clean: 58,
    joy: 60,
    wear: {},
    tr: {},
  };
  if (byId('persS').value) {
    d.pn = byId('persS').value;
  }
  if (byId('careS').value) {
    d.cr = byId('careS').value;
  }
  ensureNature(d);
  savedGame.pets.push(d);
  if (BREEDS[d.breed].k === 'cat') {
    litterIn();
  }
  byId('persS').value = '';
  const pet = spawn(d, savedGame.pets.length - 1);
  pet.loc = currentPlaceKey();
  pet.pos.set(0, 0, 1);
  writeDiary(n + ' the ' + BREEDS[d.breed].n + ' came home.');
  pet.yaw = 0.35;
  pet.wantYaw = 0;
  session.selectedPet = pet;
  savedGame.sel = pets.length - 1;
  closeAll();
  showHome();
  resetPhotoMaker();
  pet.hop(0.3);
  pet.delight = 1;
  sound.init();
  sound.voice(pet);
  sound.yay();
  emitParticles('heart', pet.headPos(), 8);
  say(d.cr ? SPECIAL_NEEDS[d.cr].hi.replace(/\{n\}/g, n) : 'Welcome home, ' + n + '!');
  adoption.careTouched = false;
  byId('careS').value = '';
  saveGame();
});

export function leaveColorEditor() {
  if (lookalike.brush && session.selectedPet) {
    lookalike.brush = null;
    session.selectedPet.undress(false);
  }
  lookalike.brush = null;
  closet.editedPet = null;
  lookalike.editorPlace = 'adopt';
}
