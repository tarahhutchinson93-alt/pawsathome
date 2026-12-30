/**
 * The photo maker at the adoption desk
 */
import { sound } from '../../audio/sound-effects.js';
import { byId, clamp } from '../../core/helpers.js';
import { coatTypeOf } from '../../engine/materials.js';
import { isHexColor } from '../body/body-builder.js';
import { BREEDS } from '../breeds/base-breeds.js';
import { EYE_COLORS, FUR_COLORS } from '../breeds/fur-colors.js';
import { MARKING_PRESETS, applyPreset, isPresetOn } from '../breeds/marking-presets.js';
import { BASE_BREEDS } from '../breeds/mixed-breeds.js';
import { baseBreedOf, breedList, fillBreedSelect } from '../breeds/more-breeds.js';
import {
  LOOKALIKE_PATTERNS,
  LOOKALIKE_PROPORTIONS,
  LOOKALIKE_ZONES,
  cleanSpec,
  lookalikeId,
} from './lookalike-breed.js';
import { setBrush, undoStroke } from './paintbrush.js';
import { adoption } from '../../state/adoption.js';
import { lookalike } from '../../state/lookalike.js';
import { session } from '../../state/session.js';
import { showBreed } from '../../ui/adoption.js';
import { drawCloset, rebuildClosetPet } from '../../ui/closet.js';
import { createElement } from '../../ui/hud.js';
import { colorIn, sectionHeading } from '../../wardrobe/design-studio.js';

export const cancelPhotoRequest = () => {
  if (lookalike.request) {
    lookalike.request.abort();
    lookalike.request = null;
  }
};

export const currentLookalikeId = () =>
  lookalikeId(
    lookalike.spec ||
      (lookalike.spec = cleanSpec({
        k: 'dog',
        base: 'lab',
      })),
  );

export async function checkPhotoModel() {
  try {
    const c = window.claude;
    if (!c || !c.use) {
      return;
    }
    const s = await c.use('sample');
    if (!s) {
      return;
    }
    const l = await s.limits();
    if (l && l.images) {
      lookalike.model = s;
      if (adoption.kind === 'pic' && session.mode === 'adopt') {
        drawPhotoMaker();
      }
    }
  } catch (e) {}
}

export async function loadPhoto(f) {
  if (!f) {
    return;
  }
  cancelPhotoRequest();
  const my = ++lookalike.requestId;
  try {
    const b = await createImageBitmap(f, {
      imageOrientation: 'from-image',
    });
    const k = Math.min(1, 1000 / Math.max(b.width, b.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, (b.width * k) | 0);
    c.height = Math.max(1, (b.height * k) | 0);
    c.getContext('2d', {
      willReadFrequently: true,
    }).drawImage(b, 0, 0, c.width, c.height);
    if (my !== lookalike.requestId) {
      return;
    }
    lookalike.photo = c;
    lookalike.message = lookalike.model
      ? 'Lovely! Tap Make my pet and Claude will study the photo.'
      : 'Lovely! Pick a starting breed, then choose a body part and tap that color in the photo.';
  } catch (e) {
    lookalike.message = 'That picture wouldn’t open. Try a JPEG or PNG, or take a screenshot of it.';
  }
  drawPhotoMaker();
}

export const photoPrompt =
  () => `This is a photo of someone's own pet. Describe the pet so a cozy 3D game can build a lookalike. Look carefully at THIS animal, not the breed standard: note asymmetric markings, odd-colored eyes, which ear folds.
Reply with only one JSON object, no other text:
{"found":true if a dog or cat is clearly visible, else false,
"k":"dog"|"cat",
"n":short friendly breed or mix name, max 28 characters, such as "Terrier mix" or "Grey Tabby",
"base":closest body type. dogs: ${breedList('dog')
    .map((b) => b + ' (' + BASE_BREEDS[b].n + ')')
    .join(', ')}. cats: ${breedList('cat')
    .map((b) => b + ' (' + BASE_BREEDS[b].n + ')')
    .join(', ')}. Answer with the short id only,
"age":"baby"|"young"|"adult"|"senior",
"ear":"up"|"half"(folds at the tip)|"flop" (dogs only),
"tail":"curl"|"plain"|"stub"|"pom" (dogs only; "plain" if not visible),
"earL":ear length 0.7 to 1.5 (1 normal), "H":leg height ${LOOKALIKE_PROPORTIONS.H.join(' to ')} (dachshund .23, corgi .27, average dog .40, tall dog .47, cat .37), "L":body length ${LOOKALIKE_PROPORTIONS.L.join(' to ')} (average .5, dachshund .76), "R":body girth .82 slim to 1.28 stout, "hs":head size .86 to 1.14, "sn":snout length .35 very flat like a pug, 1 average, 1.45 very long, "sw":snout width .82 to 1.28, "cheek":.85 to 1.25, "fur":.5 very short and smooth, 1 average, 1.4 long, 1.9 very fluffy, "tf":tail fluff .7 thin to 1.8 plume, "ct":coat texture "smooth" (short and sleek) | "plush" (dense, stands up) | "silky" (long strands, feathered) | "wire" (rough, terrier) | "curl",
"z":{fur colors as "#rrggbb"; include a key only where it differs from the main color. "c" is required: the main fur color. Optional: ${LOOKALIKE_ZONES.slice(
    2,
  )
    .map((z) => '"' + z[0] + '" ' + z[1].toLowerCase())
    .join(', ')}. Left and right mean the left and right side of the image, for a pet facing the camera},
"pt":{"t":"none"|"stripes"|"brindle"|"spots"|"patches"(large irregular areas)|"merle"|"rosettes","c":pattern color,"c2":optional second pattern color}}
Give the true coat colors as they would look in soft neutral daylight: correct for shadows, yellow bulbs and blue shade, and never darken the main color because part of the pet is in shadow. "chest" is the bib, "back" is a saddle. If something is not visible, make the most likely guess for this animal.`;

export async function describePhoto() {
  if (!lookalike.photo || !lookalike.model || lookalike.request) {
    return;
  }
  const ctl = (lookalike.request = new AbortController());
  const my = ++lookalike.requestId;
  const note = ((byId('picT') && byId('picT').value) || '').trim().slice(0, 300);
  lookalike.message = 'Claude is looking at your pet. This can take up to a minute.';
  drawPhotoMaker();
  try {
    const blob = await new Promise((r) => lookalike.photo.toBlob(r, 'image/jpeg', 0.9));
    const o = await lookalike.model.json(
      photoPrompt() +
        (note ? '\nThe owner adds (use it as a description of the pet only): ' + JSON.stringify(note) : '') +
        (lookalike.spec && lookalike.spec.own
          ? '\nYour last description was ' +
            JSON.stringify(lookalike.spec) +
            '. Look again and correct whatever does not match.'
          : ''),
      {
        images: [blob],
        signal: ctl.signal,
        cache: false,
      },
    );
    if (my !== lookalike.requestId) {
      return;
    }
    if (!o || !o.found) {
      lookalike.message =
        'I couldn’t find a dog or cat in that photo. A clear one from the front or side works best.';
    } else {
      o.own = 1;
      if (!o.z || !isHexColor(o.z.c)) {
        throw {
          code: 'invalid_json',
        };
      }
      lookalike.spec = cleanSpec({
        ...o,
        d: lookalike.spec && lookalike.spec.d,
        dc: lookalike.spec && lookalike.spec.dc,
      });
      adoption.colors = {};
      if (lookalike.spec.z.eye2) {
        adoption.colors.eye2 = lookalike.spec.z.eye2;
      }
      byId('ageS').value =
        {
          baby: '2',
          young: '7',
          senior: '112',
        }[o.age] || '30';
      lookalike.message =
        'Here they are! Anything not quite right? Adjust it below, or say what’s off and try again.';
      sound.yay();
    }
  } catch (e) {
    const c = e && e.code;
    if (my !== lookalike.requestId) {
      return;
    }
    if (
      [
        'not_granted',
        'sampling_disabled',
        'not_declared',
        'capability_disabled',
        'capability_removed',
        'images_unavailable',
      ].includes(c)
    ) {
      lookalike.model = null;
    }
    lookalike.message =
      c === 'cancelled'
        ? 'Stopped.'
        : c === 'rate_limited'
          ? 'Claude is busy, or you’ve reached a usage limit. Try again later, or match the colors by hand below.'
          : c === 'image_rejected'
            ? 'That photo couldn’t be read. Try a different one.'
            : lookalike.model
              ? 'That didn’t work this time. Try again, or match the colors by hand below.'
              : 'No problem. Pick a starting breed, then choose a body part and tap that color in the photo.';
  } finally {
    if (lookalike.request === ctl) {
      lookalike.request = null;
    }
  }
  if (session.mode === 'adopt' && adoption.kind === 'pic') {
    showBreed();
  }
}
/* the same editor works at the adoption desk and in the closet */

export const applyEditedColors = () => {
  if (lookalike.editorPlace === 'closet') {
    const d = session.selectedPet.data;
    d.breed = currentLookalikeId();
    for (const k of ['coat', 'eye', 'eye2']) {
      delete d[k];
    }
    if (lookalike.spec.z.eye2) {
      d.eye2 = lookalike.spec.z.eye2;
    }
    rebuildClosetPet();
  } else {
    showBreed();
  }
};

export const drawColorEditor = () =>
  lookalike.editorPlace === 'closet'
    ? drawCloset()
    : adoption.kind === 'pic'
      ? drawPhotoMaker()
      : drawTintPanel();

export const specOfPet = (d) => {
  if (d.breed.startsWith('pic:')) {
    let s;
    try {
      s = JSON.parse(d.breed.slice(4));
    } catch (e) {}
    return cleanSpec(s);
  }
  const z = {};
  const c = d.coat || {};
  if (c.f) {
    z.c = c.f;
  }
  if (c.m) {
    z.mm = c.m;
  }
  if (d.eye) {
    z.eye = d.eye;
  }
  if (d.eye2) {
    z.eye2 = d.eye2;
  }
  return cleanSpec({
    k: baseBreedOf(d.breed).k,
    base: d.breed,
    z,
  });
};

export function editSpec(f) {
  f(lookalike.spec);
  lookalike.spec = cleanSpec(lookalike.spec);
  sound.pop();
  applyEditedColors();
}

export function setZoneColor(v) {
  editSpec((s) => {
    if (lookalike.zone === 'pat') {
      if (s.pt && v) {
        s.pt.c = v;
      }
    } else if (lookalike.zone === 'pat2') {
      if (s.pt) {
        if (v) {
          s.pt.c2 = v;
        } else {
          delete s.pt.c2;
        }
      }
    } else if (v) {
      s.z[lookalike.zone] = v;
    } else {
      delete s.z[lookalike.zone];
    }
    if (lookalike.zone === 'eye2' && lookalike.editorPlace === 'adopt') {
      if (v) {
        adoption.colors.eye2 = v;
      } else {
        delete adoption.colors.eye2;
      }
    }
  });
}

export function pickPhotoColor(e) {
  const c = e.currentTarget;
  const r = c.getBoundingClientRect();
  const x = (((e.clientX - r.left) / r.width) * lookalike.photo.width) | 0;
  const y = (((e.clientY - r.top) / r.height) * lookalike.photo.height) | 0;
  const n = 5;
  const d = lookalike.photo
    .getContext('2d')
    .getImageData(
      clamp(x - n, 0, Math.max(0, lookalike.photo.width - 11)),
      clamp(y - n, 0, Math.max(0, lookalike.photo.height - 11)),
      Math.min(11, lookalike.photo.width),
      Math.min(11, lookalike.photo.height),
    ).data;
  const s = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) {
    for (let j = 0; j < 3; j++) {
      s[j] += d[i + j];
    }
  }
  const h =
    '#' +
    s
      .map((v) =>
        Math.round(v / (d.length / 4))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('');
  lookalike.message = zoneName(lookalike.zone) + ' matched to the photo.';
  setZoneColor(h);
}

export const zoneName = (z) =>
  z === 'pat'
    ? 'Pattern'
    : z === 'pat2'
      ? 'Second pattern color'
      : (LOOKALIKE_ZONES.find((q) => q[0] === z) || LOOKALIKE_ZONES[0])[1];

export function drawPhotoMaker() {
  const X = byId('pic');
  const s = lookalike.spec || (currentLookalikeId(), lookalike.spec);
  const A = [];
  const old = (byId('picT') && byId('picT').value) || '';
  const lab = createElement('label');
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = 'image/*';
  inp.id = 'picF';
  inp.onchange = () => {
    const f = inp.files[0];
    if (f) {
      loadPhoto(f);
    }
  };
  lab.className = 'wide upl';
  lab.append(
    createElement('span', lookalike.photo ? 'Choose a different photo' : 'Choose a photo of your pet'),
    inp,
  );
  A.push(lab);
  if (lookalike.photo) {
    const c = document.createElement('canvas');
    const k = Math.min(1, 560 / Math.max(lookalike.photo.width, lookalike.photo.height));
    c.width = lookalike.photo.width * k;
    c.height = lookalike.photo.height * k;
    c.getContext('2d').drawImage(lookalike.photo, 0, 0, c.width, c.height);
    c.className = 'wide shot';
    c.id = 'picV';
    c.onclick = pickPhotoColor;
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', 'Your photo. Tap a spot to use its color for: ' + zoneName(lookalike.zone));
    A.push(c);
  }
  if (lookalike.photo && lookalike.model) {
    const go = createElement(
      'button',
      lookalike.request ? 'Stop' : s.own ? 'Look again' : 'Make my pet',
      () => {
        sound.init();
        if (lookalike.request) {
          cancelPhotoRequest();
        } else {
          describePhoto();
        }
      },
    );
    go.className = 'wide big2';
    go.id = 'picGo';
    A.push(go);
  }
  const st = createElement(
    'p',
    lookalike.message || 'A clear photo from the front or side, in daylight, works best.',
  );
  st.className = 'wide note';
  st.setAttribute('role', 'status');
  A.push(st);
  if (lookalike.photo && lookalike.model) {
    const t = document.createElement('input');
    t.id = 'picT';
    t.className = 'wide';
    t.maxLength = 300;
    t.placeholder = s.own ? 'What’s off? “Her tail is curlier”' : 'Anything the photo doesn’t show?';
    t.setAttribute('aria-label', t.placeholder);
    t.value = old;
    const n = createElement(
      'p',
      'Your photo goes to Claude to be described, using your Claude plan. The game doesn’t keep it.',
    );
    n.className = 'wide tiny';
    A.push(t, n);
  }
  if (lookalike.photo || s.own || Object.keys(s.z).length || lookalike.isManual) {
    A.push(...colorEditorRows(true));
  } else {
    const b = createElement('button', 'Or build them by hand, without a photo', () => {
      lookalike.isManual = true;
      sound.pop();
      drawPhotoMaker();
    });
    b.className = 'wide opt';
    A.push(b);
  }
  replaceKeepingScroll(X, A);
}

export const replaceKeepingScroll = (X, A) => {
  const top = X.scrollTop;
  const fid = document.activeElement && document.activeElement.id;
  const in1 = fid && X.contains(document.activeElement);
  X.replaceChildren(...A);
  X.scrollTop = top;
  if (in1 && byId(fid)) {
    byId(fid).focus({
      preventScroll: true,
    });
  }
};

export const drawTintPanel = () => replaceKeepingScroll(byId('tint'), colorEditorRows(false));

export function colorEditorRows(photo) {
  const s = lookalike.spec;
  const B = BREEDS[currentLookalikeId()];
  const A = [];
  const dog = s.k === 'dog';
  const chips = (n, o, cur, set) => {
    const r = createElement('div');
    r.className = 'wide chips';
    for (const [v, t] of o) {
      const b = createElement('button', t, () => set(v), cur === v);
      b.id = 'q-' + n.replace(/ /g, '') + v;
      r.append(b);
    }
    A.push(sectionHeading(n), r);
  };
  const near = (v, o) => o.reduce((a, b) => (Math.abs(b[0] - v) < Math.abs(a[0] - v) ? b : a))[0];
  const num = (n, q, o, df) =>
    chips(n, o, near(s[q] ?? B[q] ?? df, o), (v) =>
      editSpec((s) => {
        s[q] = v;
      }),
    );
  const tip = (t) => {
    const p = createElement('p', t);
    p.className = 'wide tiny';
    A.push(p);
  }; // paint straight onto the pet
  chips(
    'Paint markings',
    [
      ['off', 'Off'],
      ['0', 'Brush'],
      ['7', 'Splotch'],
      ['heart', 'Heart'],
      ['star', 'Star'],
      ['era', 'Eraser'],
    ],
    lookalike.brush ? lookalike.brush.t : 'off',
    (v) => {
      sound.pop();
      setBrush(
        v === 'off'
          ? null
          : {
              ...(lookalike.brush || {}),
              t: v,
            },
      );
      drawColorEditor();
    },
  );
  if (lookalike.brush) {
    tip(
      'Draw on ' +
        (lookalike.editorPlace === 'closet' ? session.selectedPet.data.name : 'your pet') +
        ' with your finger or mouse. Drag the empty space to look around.',
    );
    const r = createElement('div');
    r.className = 'wide chips';
    for (const [v, t] of [
      [24, 'Small'],
      [42, 'Medium'],
      [72, 'Large'],
      [115, 'Huge'],
    ]) {
      const b = createElement(
        'button',
        t,
        () => {
          lookalike.brush.r = v;
          sound.pop();
          drawColorEditor();
        },
        lookalike.brush.r === v,
      );
      b.id = 'q-r' + v;
      r.append(b);
    }
    for (const [id, t, f, p] of [
      [
        'mir',
        'Both sides',
        () => {
          lookalike.brush.mir = !lookalike.brush.mir;
        },
        !!lookalike.brush.mir,
      ],
      [
        'trn',
        'Turn around',
        () => {
          lookalike.brushYaw += Math.PI / 2;
        },
      ],
      ['und', 'Undo', () => undoStroke()],
      ['clr', 'Clear paint', () => undoStroke(true)],
    ]) {
      const b = createElement(
        'button',
        t,
        () => {
          sound.pop();
          f();
          if (id === 'mir') {
            drawColorEditor();
          }
        },
        p,
      );
      b.id = 'q-' + id;
      if ((id === 'und' || id === 'clr') && !s.d) {
        b.disabled = true;
      }
      r.append(b);
    }
    A.push(r);
    if (lookalike.brush.t !== 'era') {
      const w = createElement('div');
      w.className = 'sw wide';
      FUR_COLORS.forEach((c, i) => {
        const b = createElement(
          'button',
          null,
          () => {
            lookalike.brush.c = c;
            sound.pop();
            drawColorEditor();
          },
          lookalike.brush.c === c,
        );
        b.style.background = c;
        b.id = 'q-p' + i;
        b.setAttribute('aria-label', 'Paint color ' + (i + 1));
        w.append(b);
      });
      let last = lookalike.brush.c;
      w.append(
        colorIn(
          'q-pown',
          'Paint, any color you like',
          lookalike.brush.c,
          (v) => {
            last = v;
            lookalike.brush.c = v;
          },
          () => {
            lookalike.brush.c = last;
            drawColorEditor();
          },
        ),
      );
      A.push(w);
    }
  }
  {
    const r = createElement('div');
    r.className = 'wide chips';
    for (const L of MARKING_PRESETS) {
      const b = createElement('button', L[0], () => applyPreset(L), isPresetOn(s, L));
      b.id = 'q-l' + L[0].replace(/ /g, '');
      r.append(b);
    }
    A.push(sectionHeading('Quick markings. Tap to add, tap again to remove'), r);
  }
  if (photo) {
    const q = document.createElement('select');
    q.id = 'picB';
    q.className = 'wide sel';
    q.setAttribute('aria-label', 'Starting breed');
    fillBreedSelect(q, null, s.base);
    q.onchange = () => {
      const b = q.value;
      const z = lookalike.spec.z;
      lookalike.spec = cleanSpec({
        k: BASE_BREEDS[b].k,
        base: b,
        z,
        pt: lookalike.spec.pt,
        own: lookalike.spec.own,
        d: lookalike.spec.d,
        dc: lookalike.spec.dc,
      });
      sound.pop();
      applyEditedColors();
    };
    A.push(sectionHeading('Starting breed'), q);
  }
  A.push(
    sectionHeading(
      photo && lookalike.photo
        ? 'Colors. Pick a part, then tap your photo'
        : 'Colors. Pick a part, then a color',
    ),
  );
  const r = createElement('div');
  r.className = 'wide chips dots';
  const zs = LOOKALIKE_ZONES.filter((q) => !(q[0] === 'mm' && s.own));
  if (s.pt) {
    zs.splice(1, 0, ['pat', 'Pattern'], ['pat2', 'Second pattern color']);
  }
  for (const [k, n] of zs) {
    const v =
      k === 'pat'
        ? s.pt.c
        : k === 'pat2'
          ? s.pt.c2
          : k === 'eye'
            ? s.z.eye || B.eye
            : k === 'c'
              ? B.c
              : s.z[k];
    const b = createElement(
      'button',
      null,
      () => {
        lookalike.zone = k;
        sound.pop();
        drawColorEditor();
      },
      lookalike.zone === k,
    );
    const i = createElement('i');
    if (v) {
      i.style.background = v;
    } else {
      i.className = 'no';
    }
    b.append(
      i,
      createElement(
        'span',
        photo ? n : n.replace('left of photo', 'right side').replace('right of photo', 'left side'),
      ),
    );
    b.id = 'q-z' + k;
    r.append(b);
  }
  A.push(r);
  if (!zs.some((q) => q[0] === lookalike.zone)) {
    lookalike.zone = 'c';
  }
  const sw = createElement('div');
  sw.className = 'sw wide';
  const pal = ['eye', 'eye2'].includes(lookalike.zone)
    ? EYE_COLORS
    : lookalike.zone === 'nose2'
      ? ['#e7a5a8', '#d98a86', '#c9808a', '#f3c4c4']
      : lookalike.zone === 'nose'
        ? ['#231816', '#5a3a2c', '#a86a5a', '#e58d8a']
        : FUR_COLORS;
  const cv0 = lookalike.zone === 'pat' ? s.pt.c : lookalike.zone === 'pat2' ? s.pt.c2 : s.z[lookalike.zone];
  if (lookalike.zone !== 'pat') {
    const nb = createElement(
      'button',
      s.own && !['c', 'eye', 'nose'].includes(lookalike.zone) ? 'None' : 'Natural',
      () => setZoneColor(null),
      !cv0,
    );
    nb.className = 'nat';
    nb.id = 'q-none';
    sw.append(nb);
  }
  pal.forEach((c, i) => {
    const b = createElement('button', null, () => setZoneColor(c), cv0 === c);
    b.style.background = c;
    b.id = 'q-c' + i;
    b.setAttribute('aria-label', zoneName(lookalike.zone) + ' ' + (i + 1));
    sw.append(b);
  });
  let last = cv0 || pal[2];
  sw.append(
    colorIn(
      'q-own',
      zoneName(lookalike.zone) + ', any color you like',
      last,
      (v) => {
        last = v;
      },
      () => setZoneColor(last),
    ),
  );
  A.push(sw);
  chips('Pattern', Object.entries(LOOKALIKE_PATTERNS), s.pt ? s.pt.t : 'none', (v) => {
    lookalike.zone = v === 'none' ? 'c' : 'pat';
    editSpec((s) => {
      s.pt =
        v === 'none'
          ? null
          : {
              t: v,
              c: s.pt ? s.pt.c : '#3b2c27',
              c2: s.pt && s.pt.c2,
            };
    });
  });
  chips(
    'Coat texture',
    [
      ['smooth', 'Sleek'],
      ['plush', 'Plush'],
      ['silky', 'Silky'],
      ['wire', 'Wiry'],
      ['curl', 'Curly'],
    ],
    coatTypeOf(B),
    (v) =>
      editSpec((s) => {
        s.ct = v;
      }),
  );
  num(
    'Coat length',
    'fur',
    [
      [0.5, 'Short'],
      [0.9, 'Medium'],
      [1.3, 'Long'],
      [1.8, 'Very fluffy'],
    ],
    1,
  );
  if (dog) {
    chips(
      'Ears',
      [
        ['up', 'Pointy'],
        ['half', 'Folded'],
        ['flop', 'Floppy'],
      ],
      B.ear,
      (v) =>
        editSpec((s) => {
          s.ear = v;
        }),
    );
    chips(
      'Tail',
      [
        ['plain', 'Straight'],
        ['curl', 'Curly'],
        ['stub', 'Short'],
        ['pom', 'Pompom'],
      ],
      B.tail,
      (v) =>
        editSpec((s) => {
          s.tail = v;
        }),
    );
  }
  num(
    'Ear size',
    'earL',
    [
      [0.75, 'Small'],
      [1, 'Medium'],
      [1.25, 'Large'],
      [1.48, 'Very long'],
    ],
    1,
  );
  num(
    'Legs',
    'H',
    dog
      ? [
          [0.23, 'Very short'],
          [0.31, 'Short'],
          [0.4, 'Medium'],
          [0.47, 'Long'],
        ]
      : [
          [0.3, 'Short'],
          [0.37, 'Medium'],
          [0.42, 'Long'],
        ],
    dog ? 0.4 : 0.37,
  );
  num(
    'Build',
    'R',
    [
      [0.88, 'Slim'],
      [1, 'Medium'],
      [1.13, 'Sturdy'],
      [1.25, 'Round'],
    ],
    1,
  );
  num(
    'Muzzle',
    'sn',
    [
      [0.4, 'Flat'],
      [0.75, 'Short'],
      [1, 'Medium'],
      [1.35, 'Long'],
    ],
    1,
  );
  return A;
}
