/**
 * Design studio and saved outfits
 */
import * as THREE from 'three';
import { sound } from '../audio/sound-effects.js';
import { byId, pick } from '../core/helpers.js';
import { HALF_PI, TAU, chance } from '../core/units.js';
import { CLOTH_KINDS, CLOTH_PATTERNS, matte } from '../engine/materials.js';
import { emitParticles } from '../engine/particles.js';
import { cylinder, extrude, group, heartShape, roundedBox, starShape } from '../engine/shapes.js';
import { petBodyKey } from '../pets/breeds/fur-colors.js';
import { saveGame, savedGame } from '../save/game-save.js';
import { closet } from '../state/closet.js';
import { session } from '../state/session.js';
import { putBack } from '../ui/fitting-room.js';
import { drawCloset, thumbnailCache } from '../ui/closet.js';
import { createElement } from '../ui/hud.js';
import { ICONS, svgIcon } from '../ui/icons.js';
import { ITEMS_BY_ID, bowModel, flowerModel, neckwear } from './base-items.js';

export const GARMENT_SHAPES = [
  ['sweater', 'Sweater'],
  ['tee', 'T-shirt'],
  ['dress', 'Vest'],
  ['overalls', 'Overalls'],
  ['suit', 'Onesie'],
  ['socks', 'Socks'],
];
export const GARMENT_PATTERNS = [
  ['plain', 'Plain'],
  ['stripe', 'Stripes'],
  ['dots', 'Dots'],
  ['check', 'Checks'],
  ['hearts', 'Hearts'],
  ['stars', 'Stars'],
  ['paws', 'Paws'],
  ['zigzag', 'Zigzag'],
  ['snow', 'Fair Isle'],
  ['denim', 'Denim'],
];
export const PATTERN_SIZES = [
  [1.55, 'Small'],
  [1, 'Medium'],
  [0.62, 'Large'],
];
export const GARMENT_EXTRAS = [
  ['none', 'Nothing'],
  ['skirt', 'Tutu skirt'],
  ['hood', 'Hood'],
  ['spikes', 'Dino spikes'],
  ['bow', 'Big bow'],
  ['heart', 'Heart patch'],
  ['star', 'Star patch'],
];
export const STUDIO_PALETTE = [
  '#d9534f',
  '#f0803c',
  '#f6c544',
  '#7fbf5a',
  '#3f9a8c',
  '#5fa9d8',
  '#33527e',
  '#8e6fc9',
  '#f27a9b',
  '#f9c3d0',
  '#8a5a3a',
  '#fff4e2',
  '#33303f',
];

export const newDraft = () => ({
  kind: 'sweater',
  pat: 'hearts',
  sz: 1,
  ex: [],
  c: ['#f9c3d0', '#d9534f', '#fff4e2'],
  n: '',
});

export const deepCopy = (o) => JSON.parse(JSON.stringify(o));
export const slotOfDesign = (d) => (d.kind === 'socks' ? 'feet' : 'body');

export const makeMine = (M, c, w) => {
  const d = w.d || newDraft();
  const k = CLOTH_KINDS[d.kind] === undefined ? 'sweater' : d.kind;
  const o = [
    [
      'cloth',
      {
        kind: k,
        pat: CLOTH_PATTERNS[d.pat] === undefined ? 'plain' : d.pat,
        c: d.c,
        sz: +d.sz || 1,
      },
    ],
  ];
  if (k === 'socks') {
    return o;
  }
  const ex = Array.isArray(d.ex) ? d.ex : [];
  const has = (k) => ex.includes(k);
  if (has('skirt')) {
    o.push(...ITEMS_BY_ID.tutu.make(M, [d.c[1], '#fff', '#fff'], w).slice(1, 4));
  }
  if (has('hood')) {
    o.push(...ITEMS_BY_ID.rain.make(M, [d.c[0], d.c[0], d.c[2]]).slice(1));
  }
  if (has('spikes')) {
    o.push(...ITEMS_BY_ID.dino.make(M, [d.c[0], d.c[1], d.c[2]]).slice(1));
  }
  if (has('bow')) {
    const b = bowModel(matte(d.c[2]), 0.12);
    b.position.set(0, M.H + M.Rb * 1.1 + M.fl + 0.06, M.rz + 0.17);
    b.rotation.x = -1.1;
    o.push(['body', b]);
  }
  const side = (mk, z, y = 0.03) => {
    for (const k of [-1, 1]) {
      const p = M.surf([k * 0.8, M.H + y, z], [-k, 0, 0]);
      const b = mk();
      b.rotation.y = k * HALF_PI;
      b.position.set(p.x + k * (M.fl * 0.95 + 0.006), M.H + y, z);
      o.push(['body', b]);
    }
  };
  if (has('heart')) {
    side(() => extrude(heartShape(0.055), 0.01, matte(d.c[2])), 0.0);
  }
  if (has('star')) {
    side(() => extrude(starShape(0.068), 0.01, matte(d.c[2])), -0.14, 0.05);
  }
  if (has('pockets')) {
    side(
      () =>
        group(
          roundedBox(0.11, 0.09, 0.018, 0.008, matte(d.c[1])),
          roundedBox(0.115, 0.025, 0.024, 0.008, matte(d.c[2]), 0, 0.035, 0.002),
        ),
      -0.07,
      -0.07,
    );
  }
  if (has('flower')) {
    const p = M.surf([0, M.H + 0.8, -0.03], [0, -1, 0]);
    const f = flowerModel(d.c[2], 0.12);
    f.rotation.x = -HALF_PI;
    f.position.set(0, p.y + M.fl + 0.012, -0.03);
    o.push(['body', f]);
  }
  if (has('ruffle')) {
    o.push(
      ...neckwear(M, (g, r) => {
        for (let l = 0; l < 2; l++) {
          const q = new THREE.BufferGeometry();
          const v = [];
          const ix = [];
          const N = 80;
          for (let i = 0; i <= N; i++) {
            const a = (i / N) * TAU;
            const wv = Math.sin((i * TAU * 13) / N) * 0.017;
            for (let j = 0; j < 4; j++) {
              const k = j / 3;
              const rr = r + 0.012 + k * (0.085 - l * 0.028);
              v.push(Math.sin(a) * rr, Math.cos(a) * rr, -0.03 + l * 0.02 - k * 0.02 + wv * k);
            }
          }
          for (let i = 0; i < N; i++) {
            for (let j = 0; j < 3; j++) {
              const a = i * 4 + j;
              ix.push(a, a + 1, a + 4, a + 1, a + 5, a + 4);
            }
          }
          q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
          q.setIndex(ix);
          q.computeVertexNormals();
          g.add(
            new THREE.Mesh(
              q,
              matte(d.c[l ? 0 : 2], {
                side: 2,
              }),
            ),
          );
        }
      }),
    );
  }
  if (has('buttons')) {
    for (let i = 0; i < 3; i++) {
      const y = M.H + 0.1 - i * 0.075;
      const p = M.surf([0, y, M.hz + 0.6], [0, 0, -1]);
      const b = group(cylinder(0.02, 0.02, 0.012, matte(d.c[2]), 0, 0, 0, 16));
      b.rotation.x = HALF_PI - (i - 1) * 0.35;
      b.position.set(0, y, p.z + M.fl + 0.004);
      o.push(['chest', b]);
    }
  }
  return o;
};

export const wornDesign = (d) => ({
  id: slotOfDesign(d) === 'feet' ? 'myf' : 'my',
  c: 0,
  d: deepCopy(d),
});

export function putOn(d) {
  const w = session.selectedPet.data.wear;
  for (const s of ['body', 'feet']) {
    if (w[s] && w[s].d && w[s].d.live && s !== slotOfDesign(d)) {
      delete w[s];
    }
  }
  putBack(session.selectedPet, slotOfDesign(d));
  w[slotOfDesign(d)] = wornDesign(d);
  session.selectedPet.dress();
}

export const sectionHeading = (t) => {
  const h = createElement('h3', t);
  h.className = 'wide';
  return h;
};

export function chipRow(name, L, cur, fn) {
  const r = createElement('div');
  r.className = 'chips wide';
  r.setAttribute('role', 'group');
  r.setAttribute('aria-label', name);
  L.forEach(([k, n]) => {
    const b = createElement('button', n, () => fn(k), k === cur);
    b.id = 'z-' + name.toLowerCase().replace(/\W/g, '') + '-' + String(k).replace('.', '');
    r.append(b);
  });
  return [sectionHeading(name), r];
}

export let colorInputTimer = 0;

export function colorIn(id, label, val, live, done) {
  const l = createElement('label');
  const i = document.createElement('input');
  i.type = 'color';
  i.id = id;
  i.value = val;
  i.setAttribute('aria-label', label);
  i.oninput = () => {
    cancelAnimationFrame(colorInputTimer);
    colorInputTimer = requestAnimationFrame(() => live(i.value));
  };
  i.onchange = () => {
    live(i.value);
    done();
  };
  l.className = 'own';
  l.append(i);
  return l;
}

export const toFullHex = (c) => {
  c = String(c);
  return /^#[0-9a-f]{3}$/i.test(c) ? '#' + [...c.slice(1)].map((x) => x + x).join('') : c.slice(0, 7);
};

export function drawStudio() {
  const b = session.selectedPet.data.wear.body;
  const f = session.selectedPet.data.wear.feet;
  if (!closet.draft) {
    closet.draft = deepCopy((b && b.d) || (f && f.d) || newDraft());
  }
  if (!Array.isArray(closet.draft.ex)) {
    closet.draft.ex = [];
  }
  const d = closet.draft;
  const upd = () => {
    d.live = 1;
    putOn(d);
    sound.pop();
    drawCloset();
    saveGame();
  };
  const set = (k, v) => {
    d[k] = v;
    upd();
  };
  const A = [
    ...chipRow('Shape', GARMENT_SHAPES, d.kind, (k) => set('kind', k)),
    ...chipRow('Pattern', GARMENT_PATTERNS, d.pat, (k) => set('pat', k)),
  ];
  if (!['plain', 'denim', 'ombre'].includes(d.pat)) {
    A.push(...chipRow('Pattern size', PATTERN_SIZES, d.sz, (k) => set('sz', k)));
  }
  (d.pat === 'plain'
    ? [
        [0, 'Main color'],
        [2, 'Trim color'],
      ]
    : d.pat === 'denim'
      ? [
          [0, 'Main color'],
          [2, 'Stitching color'],
        ]
      : d.pat === 'rainbow'
        ? [[2, 'Trim color']]
        : [
            [0, 'Main color'],
            [1, 'Pattern color'],
            [2, d.pat === 'camo' || d.pat === 'flowers' ? 'Third color and trim' : 'Trim color'],
          ]
  ).forEach(([i, n]) => {
    const r = createElement('div');
    r.className = 'sw wide';
    STUDIO_PALETTE.forEach((c, j) => {
      const s = createElement(
        'button',
        null,
        () => {
          d.c[i] = c;
          upd();
        },
        d.c[i] === c,
      );
      s.id = 'z-c' + i + '-' + j;
      s.style.background = c;
      s.setAttribute('aria-label', n + ' ' + (j + 1));
      r.append(s);
    });
    r.append(
      colorIn(
        'z-own' + i,
        n + ', any color you like',
        toFullHex(d.c[i]),
        (v) => {
          d.c[i] = v;
          d.live = 1;
          putOn(d);
        },
        () => {
          drawCloset();
          saveGame();
        },
      ),
    );
    A.push(sectionHeading(n), r);
  });
  if (d.kind !== 'socks') {
    const [h, g] = chipRow('Extras', GARMENT_EXTRAS, null, (k) =>
      set('ex', d.ex.includes(k) ? d.ex.filter((x) => x !== k) : [...d.ex, k]),
    );
    GARMENT_EXTRAS.forEach(([k], i) => g.children[i].setAttribute('aria-pressed', d.ex.includes(k)));
    h.textContent = 'Extras (pick as many as you like)';
    A.push(h, g);
  }
  const r = createElement('div');
  const i = document.createElement('input');
  const s = createElement('button', 'Save design', () => {
    const n =
      i.value.trim() ||
      'My ' +
        GARMENT_SHAPES.find((x) => x[0] === d.kind)[1].toLowerCase() +
        ' ' +
        (savedGame.designs.length + 1);
    const o = deepCopy(d);
    delete o.live;
    o.n = n;
    o.id = Date.now().toString(36);
    savedGame.designs.unshift(o);
    if (savedGame.designs.length > 24) {
      savedGame.designs.pop();
    }
    const sl = slotOfDesign(d);
    putOn(o);
    closet.draft = null;
    closet.slot = sl;
    session.selectedPet.hop(0.16);
    session.selectedPet.delight = 0.8;
    emitParticles('star', session.selectedPet.headPos(), 6, {
      sp: 2,
    });
    sound.yay();
    drawCloset();
    byId('items').scrollTop = 0;
    closetNote('Saved! Find it in ' + (sl === 'feet' ? 'Socks' : 'Tops'));
    saveGame();
  });
  r.className = 'nameit wide';
  i.id = 'z-name';
  i.maxLength = 18;
  i.placeholder = 'Name your design';
  i.setAttribute('aria-label', 'Name your design');
  i.value = d.n || '';
  i.oninput = () => (d.n = i.value);
  i.autocomplete = 'off';
  s.id = 'z-save';
  r.append(i, s);
  A.push(sectionHeading('Name it'), r);
  byId('items').replaceChildren(...A);
  byId('cols').replaceChildren();
}

export let closetNoteTimer = 0;

export function closetNote(t) {
  byId('clT').textContent = t;
  clearTimeout(closetNoteTimer);
  closetNoteTimer = setTimeout(() => {
    if (session.selectedPet) {
      byId('clT').textContent = session.selectedPet.data.name + '’s closet';
    }
  }, 2200);
}

export function thumbInto(c, wear, sl, key) {
  if (thumbnailCache[key]) {
    c.getContext('2d').drawImage(thumbnailCache[key], 0, 0);
  } else {
    closet.thumbnailQueue.push([c, wear, sl, key]);
  }
}

export function savedCard(n, wear, sl, on, go, del) {
  const x = createElement('div');
  const b = createElement('button', null, go, on);
  const c = document.createElement('canvas');
  const k = createElement('button', null, del);
  x.className = 'cell';
  c.width = c.height = 160;
  thumbInto(c, wear, sl, petBodyKey(session.selectedPet) + sl + JSON.stringify(wear));
  b.append(c, document.createTextNode(n));
  k.className = 'del';
  k.innerHTML = svgIcon(ICONS.x);
  k.setAttribute('aria-label', 'Delete ' + n);
  x.append(b, k);
  return x;
}

export function drawSavedDesigns() {
  const w = session.selectedPet.data.wear[closet.slot];
  return savedGame.designs
    .filter((d) => slotOfDesign(d) === closet.slot)
    .map((d) =>
      savedCard(
        d.n,
        {
          [closet.slot]: wornDesign(d),
        },
        closet.slot,
        !!(w && w.d && w.d.id === d.id),
        () => {
          if (w && w.d && w.d.id === d.id) {
            delete session.selectedPet.data.wear[closet.slot];
          } else {
            putOn(d);
            session.selectedPet.hop(0.14);
            session.selectedPet.delight = 0.6;
          }
          sound.pop();
          session.selectedPet.dress();
          drawCloset();
          saveGame();
        },
        () => {
          savedGame.designs.splice(savedGame.designs.indexOf(d), 1);
          sound.pop();
          drawCloset();
          closetNote('Design deleted');
          saveGame();
        },
      ),
    );
}

export function drawSavedLooks() {
  const r = createElement('div');
  const i = document.createElement('input');
  const s = createElement('button', 'Save outfit', () => {
    if (Object.keys(session.selectedPet.tryingOn).length) {
      return closetNote('Buy it or put it back first');
    }
    if (!Object.keys(session.selectedPet.data.wear).length) {
      return closetNote('Put something on first');
    }
    savedGame.looks.unshift({
      n: i.value.trim() || 'Outfit ' + (savedGame.looks.length + 1),
      w: deepCopy(session.selectedPet.data.wear),
    });
    if (savedGame.looks.length > 24) {
      savedGame.looks.pop();
    }
    sound.yay();
    drawCloset();
    closetNote('Outfit saved');
    saveGame();
  });
  r.className = 'nameit wide';
  i.id = 'z-look';
  i.maxLength = 18;
  i.placeholder = 'Name this outfit';
  i.setAttribute('aria-label', 'Name this outfit');
  i.autocomplete = 'off';
  s.id = 'z-lsave';
  r.append(i, s);
  const p = createElement(
    'p',
    savedGame.looks.length
      ? 'Tap an outfit to put it on ' + session.selectedPet.data.name + '. Any pet can wear them.'
      : 'Mix pieces from every tab, then save the whole outfit here. Any pet can wear it.',
  );
  p.className = 'wide';
  byId('items').replaceChildren(
    r,
    p,
    ...savedGame.looks.map((l) =>
      savedCard(
        l.n,
        l.w,
        'look',
        JSON.stringify(l.w) === JSON.stringify(session.selectedPet.data.wear),
        () => {
          putBack(session.selectedPet);
          session.selectedPet.data.wear = deepCopy(l.w);
          session.selectedPet.dress();
          session.selectedPet.hop(0.16);
          session.selectedPet.delight = 0.7;
          emitParticles('star', session.selectedPet.headPos(), 5, {
            sp: 2,
          });
          sound.pop();
          drawCloset();
          saveGame();
        },
        () => {
          savedGame.looks.splice(savedGame.looks.indexOf(l), 1);
          sound.pop();
          drawCloset();
          closetNote('Outfit deleted');
          saveGame();
        },
      ),
    ),
  );
  byId('cols').replaceChildren();
}

export function ownColors() {
  const w = session.selectedPet.outfit()[closet.slot === 'gown' ? 'body' : closet.slot];
  const it = w && ITEMS_BY_ID[w.id];
  if (!it) {
    return [];
  }
  if (w.d) {
    return [
      (() => {
        const b = createElement('button', 'Edit this design', () => {
          closet.draft = deepCopy(w.d);
          closet.slot = 'design';
          sound.pop();
          drawCloset();
          byId('items').scrollTop = 0;
        });
        b.className = 'txt';
        return b;
      })(),
    ];
  }
  const cur = w.x || it.cols[w.c] || it.cols[0];
  const uniq = cur.map((c, i) => i).filter((i) => i < 3 && !(i && it.cols.every((k) => k[i] === k[0])));
  return uniq.map((i) =>
    colorIn(
      'own-' + i,
      'Your own color ' + (i + 1),
      toFullHex(cur[i]),
      (v) => {
        w.x = (w.x || cur).slice();
        w.x[i] = v;
        if (it.cols.every((k) => k[1] === k[0]) && i === 0 && w.x[1]) {
          w.x[1] = v;
        }
        session.selectedPet.dress();
      },
      () => {
        drawCloset();
        saveGame();
      },
    ),
  );
}

export function randomDesign() {
  const c = () => pick(STUDIO_PALETTE);
  closet.draft = {
    kind: pick(GARMENT_SHAPES)[0],
    pat: pick(GARMENT_PATTERNS)[0],
    sz: pick(PATTERN_SIZES)[0],
    ex: GARMENT_EXTRAS.map((x) => x[0]).filter(() => chance(0.17)),
    c: [c(), c(), c()],
    n: '',
    live: 1,
  };
  while (closet.draft.c[1] === closet.draft.c[0]) {
    closet.draft.c[1] = c();
  }
  putOn(closet.draft);
  session.selectedPet.hop(0.14);
  sound.pop();
  drawCloset();
  saveGame();
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  ITEMS_BY_ID.my = {
    id: 'my',
    slot: 'body',
    cols: [['#fff']],
    make: makeMine,
  };
  ITEMS_BY_ID.myf = {
    id: 'myf',
    slot: 'feet',
    cols: [['#fff']],
    make: makeMine,
  };
}
