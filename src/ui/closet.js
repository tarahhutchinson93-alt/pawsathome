import * as THREE from 'three';
import { sound } from '../audio/sound-effects.js';
import { extensible } from '../core/extensible.js';
import { byId, color, vec3 } from '../core/helpers.js';
import { emitParticles } from '../engine/particles.js';
import { camera3d, canvas, scene } from '../engine/renderer.js';
import { resetPets, setScene } from '../game/scenes.js';
import { changeNeed, pets } from '../game/session.js';
import { dyedBodies } from '../pets/body/body-builder.js';
import { petBodyKey } from '../pets/breeds/fur-colors.js';
import { rebuildPet } from '../pets/growth/aging.js';
import { strokes } from '../pets/lookalike/paintbrush.js';
import { colorEditorRows, specOfPet } from '../pets/lookalike/photo-maker.js';
import { Pet } from '../pets/pet.js';
import { saveGame } from '../save/game-save.js';
import { stopAll } from '../scripting/script-runner.js';
import { closet } from '../state/closet.js';
import { graphics } from '../state/graphics.js';
import { lookalike } from '../state/lookalike.js';
import { props } from '../state/props.js';
import { session } from '../state/session.js';
import { view } from '../state/view.js';
import { leaveColorEditor } from './adoption.js';
import { drawFittingBar, isOwned, putBack, tryOn } from './fitting-room.js';
import { createElement, updateHud } from './hud.js';
import { ITEMS_BY_ID, WARDROBE_ITEMS, WARDROBE_SLOTS } from '../wardrobe/base-items.js';
import {
  drawSavedDesigns,
  drawSavedLooks,
  drawStudio,
  ownColors,
  putOn,
  thumbInto,
} from '../wardrobe/design-studio.js';

export const thumbnailCache = {};

export function openCloset() {
  if (!session.selectedPet) {
    return;
  }
  stopAll();
  resetPets();
  session.selectedPet.keep = [session.selectedPet.pos.x, session.selectedPet.pos.z];
  if (props.ball.by) {
    props.ball.by = null;
  }
  props.ball.on = false;
  props.ball.o.visible = props.wand.visible = false;
  session.mode = 'closet';
  session.closetPet = session.selectedPet;
  setScene();
  props.bowls.visible = false;
  putBack(session.selectedPet);
  session.selectedPet.undress(false);
  session.selectedPet.pos.set(1.75, 0, -0.35);
  session.selectedPet.ground();
  session.selectedPet.set('show', {
    pose: 'stand',
  });
  session.selectedPet.activity = 'show';
  session.selectedPet.yaw = session.selectedPet.wantYaw = 0.5;
  session.selectedPet.look = session.selectedPet.lookAt = camera3d.position;
  byId('clT').textContent = session.selectedPet.data.name + '’s closet';
  byId('closet').hidden = false;
  byId('top').hidden = byId('foot').hidden = true;
  if (closet.thumbnailPet) {
    closet.thumbnailPet.remove();
    closet.thumbnailPet = null;
  }
  drawCloset();
}

export function drawCloset() {
  const w = session.selectedPet.outfit();
  const bd = petBodyKey(session.selectedPet);
  const fid = document.activeElement && document.activeElement.id;
  const top = byId('items').scrollTop;
  byId('slots').replaceChildren(
    ...[
      ...WARDROBE_SLOTS.slice(0, 4),
      ['gown', 'Dresses'],
      ...WARDROBE_SLOTS.slice(4),
      ['design', 'Design'],
      ['looks', 'Outfits'],
      ['coat', 'Coat'],
    ].map(([k, n]) => {
      const b = createElement(
        'button',
        n,
        () => {
          if (closet.slot === 'coat' && k !== 'coat') {
            leaveColorEditor();
          }
          closet.slot = k;
          sound.pop();
          if (k === 'design') {
            closet.draft = null;
            drawStudio();
            closet.draft.live = 1;
            putOn(closet.draft);
            saveGame();
          }
          drawCloset();
          byId('items').scrollTop = 0;
        },
        closet.slot === k,
      );
      b.id = 'sl-' + k;
      return b;
    }),
  );
  closet.thumbnailQueue = [];
  byId('rand').textContent = closet.slot === 'design' ? 'Random design' : 'Surprise me';
  if (closet.slot === 'design') {
    drawStudio();
  } else if (closet.slot === 'looks') {
    drawSavedLooks();
  } else if (closet.slot === 'coat') {
    lookalike.editorPlace = 'closet';
    if (closet.editedPet !== session.selectedPet.data.id) {
      closet.editedPet = session.selectedPet.data.id;
      lookalike.spec = specOfPet(session.selectedPet.data);
      lookalike.zone = 'c';
      strokes.length = 0;
    }
    byId('items').replaceChildren(...colorEditorRows(false));
    byId('cols').replaceChildren();
  } else {
    closetTabItems(w, bd);
  }
  drawFittingBar();
  byId('items').scrollTop = top;
  if (fid && byId(fid)) {
    byId(fid).focus({
      preventScroll: true,
    });
  }
}

export function rebuildClosetPet() {
  const o = session.selectedPet;
  const k = o.model.dk;
  const G = o.model.g;
  session.selectedPet = rebuildPet(session.selectedPet);
  session.selectedPet.tryingOn = o.tryingOn;
  session.selectedPet.dress();
  if (k && G !== session.selectedPet.model.g && !pets.some((p) => p.model.g === G)) {
    delete dyedBodies[k];
    if (o.data.breed.startsWith('pic:')) {
      G.dispose();
    }
  }
  if (lookalike.brush) {
    session.selectedPet.undress(true);
  }
  session.closetPet = session.selectedPet;
  session.selectedPet.set('show', {
    pose: o.pose,
    t: 4,
  });
  session.selectedPet.activity = 'show';
  session.selectedPet.keep = o.keep;
  session.selectedPet.pos.copy(o.pos);
  session.selectedPet.yaw = session.selectedPet.wantYaw = o.yaw;
  session.selectedPet.ground();
  session.selectedPet.look = session.selectedPet.lookAt = camera3d.position;
  if (closet.thumbnailPet) {
    closet.thumbnailPet.remove();
    closet.thumbnailPet = null;
  }
  drawCloset();
  saveGame();
}

export function closetTabItems(w, bd) {
  const sk = closet.slot === 'gown' ? 'body' : closet.slot;
  byId('items').replaceChildren(
    ...(closet.slot === 'gown' ? [] : drawSavedDesigns()),
    ...WARDROBE_ITEMS.filter(
      (i) => i.slot === sk && (sk !== 'body' || !!i.gown === (closet.slot === 'gown')),
    ).map((it) => {
      const own = isOwned(it);
      const { tryingOn } = session.selectedPet;
      const on = w[sk] && w[sk].id === it.id;
      const b = createElement('button', null, () => (own ? toggleItem(it) : tryOn(it)), !!on);
      const c = document.createElement('canvas');
      c.width = c.height = 160;
      thumbInto(
        c,
        {
          [sk]: {
            id: it.id,
            c: 0,
          },
        },
        sk,
        bd + it.id,
      );
      b.append(c, document.createTextNode(it.n));
      if (!own) {
        const isTrying = tryingOn[sk]?.id === it.id;
        const s = createElement('span', isTrying ? `Trying on · ${it.price}` : `${it.price} coins`);
        b.append(s);
      }
      return b;
    }),
  );
  const cur = w[sk] && ITEMS_BY_ID[w[sk].id];
  byId('cols').replaceChildren(
    ...(cur && !w[sk].d
      ? cur.cols.map((c, i) => {
          const b = createElement(
            'button',
            null,
            () => {
              w[sk].c = i;
              delete w[sk].x;
              session.selectedPet.dress();
              sound.pop();
              drawCloset();
              saveGame();
            },
            w[sk].c === i && !w[sk].x,
          );
          b.style.background =
            c[1] && sk !== 'hat' ? `linear-gradient(135deg,${c[0]} 55%,${c[1]} 55%)` : c[0];
          b.setAttribute('aria-label', 'Color ' + (i + 1));
          return b;
        })
      : []),
    ...ownColors(),
  );
}

/** Something the player owns goes on, or comes off. */
export const toggleItem = extensible(function (it) {
  const w = session.selectedPet.data.wear;
  putBack(session.selectedPet, it.slot);
  if (w[it.slot] && w[it.slot].id === it.id) {
    delete w[it.slot];
  } else {
    w[it.slot] = {
      id: it.id,
      c: 0,
    };
    session.selectedPet.hop(0.14);
    session.selectedPet.delight = 0.7;
    changeNeed(session.selectedPet, 'joy', 2);
    emitParticles('star', session.selectedPet.headPos(), 5, {
      sp: 2,
    });
  }
  sound.pop();
  session.selectedPet.dress();
  drawCloset();
  updateHud();
  saveGame();
});

export const THUMBNAIL_VIEWS = {
  look: [0.62, 0.25, 1.9, 'b', 0.2],
  hat: [0.45, 0.15, 1.25, 'h', 0.1],
  face: [0.35, 0.05, 1.1, 'h', 0.0],
  neck: [0.3, -0.05, 1, 'n', 0.05],
  body: [1, 0.35, 1.7, 'b', 0.1],
  feet: [0.8, 0.25, 1.2, 'f', 0],
  back: [1.5, 0.85, 1.5, 'b', 0.14],
};

export function renderNextThumbnail() {
  if (!closet.thumbnailQueue.length) {
    return;
  }
  const [c, wr, sl, key] = closet.thumbnailQueue.shift();
  const M = session.selectedPet.model;
  if (
    !closet.thumbnailPet ||
    closet.thumbnailPet.data.breed !== session.selectedPet.data.breed ||
    closet.thumbnailPet.model.st !== M.st ||
    JSON.stringify(closet.thumbnailPet.data.coat) !== JSON.stringify(session.selectedPet.data.coat) ||
    closet.thumbnailPet.data.eye !== session.selectedPet.data.eye
  ) {
    if (closet.thumbnailPet) {
      closet.thumbnailPet.remove();
    }
    closet.thumbnailPet = new Pet({
      breed: session.selectedPet.data.breed,
      name: '',
      wear: {},
      tr: {},
      joy: 60,
      age: session.selectedPet.data.age,
      stg: session.selectedPet.data.stg,
      coat: session.selectedPet.data.coat,
      eye: session.selectedPet.data.eye,
      eye2: session.selectedPet.data.eye2,
    });
  }
  closet.thumbnailPet.root.scale.setScalar(1);
  closet.thumbnailPet.data.wear = wr;
  closet.thumbnailPet.dress();
  closet.thumbnailPet.blink = 2;
  closet.thumbnailPet.yaw = 0;
  closet.thumbnailPet.pos.set(0, 0, 0);
  closet.thumbnailPet.look = null;
  for (let i = 0; i < 3; i++) {
    closet.thumbnailPet.update(0.1, 1);
  }
  const vis = scene.children.filter((o) => !o.isLight && o.visible);
  vis.forEach((o) => (o.visible = false));
  scene.add(closet.thumbnailPet.root);
  closet.thumbnailPet.root.visible = true;
  const bg = scene.background;
  const fg = scene.fog;
  scene.background = color('#fbe6c6');
  scene.fog = null;
  const v = THUMBNAIL_VIEWS[sl];
  const k = new THREE.PerspectiveCamera(34, 1, 0.05, 20);
  const a =
    v[3] === 'h'
      ? vec3(0, M.hc[1] + v[4], M.hc[2])
      : v[3] === 'n'
        ? vec3(0, M.nk[1], M.nk[2])
        : v[3] === 'b'
          ? vec3(0, M.H + v[4], 0.08)
          : vec3(0, M.H * 0.4, 0.05);
  const d = vec3(v[0], v[1], 1).normalize();
  if (sl === 'back') {
    d.set(0.9, 0.75, -0.5).normalize();
  }
  k.position.copy(a).addScaledVector(d, v[2] * (sl === 'body' || sl === 'feet' ? 1.25 : 1.12));
  k.lookAt(a);
  const dp = graphics.renderer.getPixelRatio();
  const sz = Math.min(160 / dp, canvas.clientHeight, canvas.clientWidth);
  graphics.renderer.setViewport(0, 0, sz, sz);
  graphics.renderer.setScissor(0, 0, sz, sz);
  graphics.renderer.setScissorTest(true);
  graphics.renderer.render(scene, k);
  graphics.renderer.setScissorTest(false);
  graphics.renderer.setViewport(0, 0, view.width, view.height);
  const px = Math.floor(sz * dp);
  const x = c.getContext('2d');
  x.drawImage(canvas, 0, canvas.height - px, px, px, 0, 0, 160, 160);
  const cc = document.createElement('canvas');
  cc.width = cc.height = 160;
  cc.getContext('2d').drawImage(c, 0, 0);
  thumbnailCache[key] = cc;
  scene.remove(closet.thumbnailPet.root);
  vis.forEach((o) => (o.visible = true));
  scene.background = bg;
  scene.fog = fg;
}
