/**
 * The menu
 */
import { sound } from '../audio/sound-effects.js';
import { byId } from '../core/helpers.js';
import { toast } from '../game/daily-goals.js';
import { beginGame } from '../game/scenes.js';
import { isValidSave, saveGame, savedGame } from './game-save.js';
import {
  cloneSave,
  cloudSave,
  lastPlayedAt,
  readLocal,
  saveSummary,
  setSaveStatus,
  switchToSave,
  syncSaves,
  timeAgo,
  writeLocal,
} from './save-sync.js';
import { openAdopt } from '../ui/adoption.js';
import { createElement } from '../ui/hud.js';
import { ICONS, svgIcon } from '../ui/icons.js';

export const saveSlotRow = (t, s, ...b) => {
  const li = createElement('li');
  const w = createElement('div');
  w.append(createElement('strong', t), createElement('span', s));
  li.append(w, ...b);
  return li;
};

export const saveMessage = (t) => {
  byId('svM').textContent = t;
};

export function saveLine() {
  const n = savedGame.pets.length;
  const s = cloudSave.st;
  const w = cloudSave.at ? ' ' + timeAgo(cloudSave.at) : '';
  byId('svN').textContent = !n
    ? 'Adopt a pet and your game starts saving by itself.'
    : s === 'ok'
      ? 'Your game saves by itself. Last saved to your Claude account' +
        (w || ' just now') +
        ', so you can carry on from any device where you’re signed in.'
      : s === 'wait'
        ? 'Your game saves by itself on this device. Checking your Claude account…'
        : s === 'off'
          ? 'Saved on this device. Your Claude account can’t be reached right now, so the game will keep trying.'
          : s === 'full'
            ? 'Saved on this device. Online storage for this game is full, so download a backup to be safe.'
            : s === 'ask'
              ? 'You’ve played on two devices. Which game do you want to carry on with? The other one is kept under “The game before this one”.'
              : cloudSave.big
                ? 'Saved on this device. This game has grown too big to save online, so download a backup to be safe.'
                : cloudSave.ls
                  ? 'Your game saves by itself in this browser. Progress stays on this device. Copy a save code now and then and keep it in your notes, just in case.'
                  : 'This browser is blocking saves. Turn off private browsing, or download a backup before you leave.';
}

export function drawSave() {
  saveLine();
  byId('svX').hidden = !!cloudSave.ask;
  byId('svT').textContent = cloudSave.ask ? 'Two games to choose from' : 'Save your game';
  const L = byId('svL');
  const B = (t, f, lab) => {
    const b = createElement('button', t, () => {
      sound.pop();
      f(b);
    });
    if (lab) {
      b.setAttribute('aria-label', lab);
    }
    return b;
  };
  if (cloudSave.ask) {
    const o = cloudSave.ask;
    const done = () => {
      cloudSave.ask = null;
      cloudSave.seen = lastPlayedAt(o);
    };
    L.replaceChildren(
      saveSlotRow(
        'This device: ' + saveSummary(savedGame)[0],
        saveSummary(savedGame)[1],
        B(
          'Keep',
          () => {
            done();
            if (!o.by) {
              cloudSave.mute.old = 1;
            }
            writeLocal(':prev', o);
            savedGame.ut = Date.now();
            cloudSave.live = true;
            setSaveStatus('ok');
            byId('saveD').hidden = true;
            syncSaves(true);
          },
          'Keep the game on this device',
        ),
      ),
      saveSlotRow(
        'Other device: ' + saveSummary(o)[0],
        saveSummary(o)[1],
        B(
          'Switch',
          () => {
            done();
            switchToSave(o);
            savedGame.ut = Date.now();
            cloudSave.live = true;
            setSaveStatus('ok');
            syncSaves(true);
          },
          'Switch to the game from the other device',
        ),
      ),
    );
    byId('svE').hidden = true;
    byId('svK').hidden = true;
    return;
  }
  byId('svE').hidden = !byId('svK').hidden;
  const R0 = [1, 2, 3].map((n) => {
    const o = readLocal(':s' + n);
    const ok = isValidSave(o) && o.pets.length;
    const sv = B(
      ok ? 'Replace' : 'Save here',
      (b) => {
        if (!savedGame.pets.length) {
          return saveMessage('Adopt a pet first, then there’s something to save.');
        }
        if (ok && !b.sure) {
          b.sure = 1;
          b.textContent = 'Sure?';
          saveMessage('Tap Sure? to replace the game in spot ' + n + '.');
          setTimeout(() => {
            if (b.isConnected) {
              b.sure = 0;
              b.textContent = 'Replace';
            }
          }, 9000);
          return;
        }
        saveToSlot(n);
      },
      (ok ? 'Replace save ' : 'Save to spot ') + n,
    );
    const li = ok
      ? saveSlotRow(
          saveSummary(o)[0],
          (o.coins | 0) + ' coins, saved ' + timeAgo(+o.sv || o.t),
          sv,
          B(
            'Play',
            () => {
              switchToSave(o, 1);
              savedGame.ut = Date.now();
              syncSaves(true);
              toast('Playing save ' + n + '. Your last game is kept too.');
            },
            'Play save ' + n,
          ),
        )
      : saveSlotRow('Save spot ' + n, 'Empty', sv);
    if (ok) {
      li.children[1].className = 'go';
    }
    return li;
  });
  const pv = readLocal(':prev');
  if (isValidSave(pv) && pv.pets.length) {
    const g = B('Go back', () => {
      switchToSave(pv, 1);
      savedGame.ut = Date.now();
      syncSaves(true);
    });
    R0.push(
      saveSlotRow('The game before this one', saveSummary(pv)[0] + ', ' + (pv.coins | 0) + ' coins', g),
    );
  }
  L.replaceChildren(...R0);
  byId('svD').hidden = !cloudSave.dl;
  byId('svD').disabled = !savedGame.pets.length;
}

export async function saveToSlot(n) {
  const o = cloneSave();
  o.sv = Date.now();
  delete o.by;
  const a = writeLocal(':s' + n, o);
  let c = false;
  drawSave();
  if (cloudSave.db) {
    try {
      await cloudSave.db.doc('data/users/' + cloudSave.id + '/slot' + n).set(o);
      c = true;
      o.up = 1;
      writeLocal(':s' + n, o);
    } catch (e) {}
  }
  saveMessage(
    c
      ? 'Saved to spot ' + n + ', here and in your Claude account.'
      : a
        ? 'Saved to spot ' + n + ' on this device.'
        : 'This browser wouldn’t store it. Download a backup instead.',
  );
  drawSave();
}

export function openSave() {
  saveMessage('');
  showSaveCodePane(0);
  drawSave();
  byId('saveD').hidden = false;
  byId('svX').focus();
}

export const closeSave = () => {
  if (!cloudSave.ask) {
    byId('saveD').hidden = true;
  }
};

export function restoreText(t, what) {
  let o = null;
  let ok = false;
  try {
    o = JSON.parse(t.replace(/[<>]/g, ''));
    ok = isValidSave(o) && o.pets.length > 0 && o.pets.every((p) => typeof p.name === 'string');
  } catch (e) {}
  if (!ok) {
    return false;
  }
  switchToSave(o, 1);
  savedGame.ut = Date.now();
  syncSaves(true);
  toast(what + ' Welcome back!');
  return true;
}

export /* a save code: the whole game squeezed into text that fits in a note or a message */
const toBase64 = (u) => {
  let s = '';
  for (let i = 0; i < u.length; i += 8192) {
    s += String.fromCharCode(...u.subarray(i, i + 8192));
  }
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

export const fromBase64 = (s) =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export const pipeThrough = async (u, z) => {
  const rd = new Blob([u]).stream().pipeThrough(z).getReader();
  const P = [];
  let n = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) {
      break;
    }
    n += value.length;
    if (n > 4e6) {
      throw 0;
    }
    P.push(value);
  }
  return new Uint8Array(await new Blob(P).arrayBuffer());
};

export async function toSaveCode() {
  const u = new TextEncoder().encode(JSON.stringify(savedGame));
  try {
    return 'PAWS1.' + toBase64(await pipeThrough(u, new CompressionStream('gzip'))) + '.END';
  } catch (e) {
    return 'PAWS0.' + toBase64(u) + '.END';
  }
}

export async function fromSaveCode(t) {
  const m = /PAWS([01])\.([\w-]+)\.END/.exec(t.replace(/\s+/g, ''));
  if (!m || t.length > 2e6) {
    return '';
  }
  const u = fromBase64(m[2]);
  return new TextDecoder().decode(m[1] === '1' ? await pipeThrough(u, new DecompressionStream('gzip')) : u);
}

export let saveCodeMode = 0;

export function showSaveCodePane(m) {
  saveCodeMode = m;
  byId('svK').hidden = !m;
  byId('svE').hidden = byId('svL').hidden = !!m;
  byId('svT2').readOnly = m === 1;
  byId('svKt').textContent = m === 1 ? 'Your save code' : 'Paste your save code here';
  byId('svKg').textContent = m === 1 ? 'Copy' : 'Play this game';
  if (m === 2) {
    byId('svT2').value = '';
    byId('svT2').focus();
  }
}

export async function copyCode() {
  const a = byId('svT2');
  let ok = false;
  try {
    await navigator.clipboard.writeText(a.value);
    ok = true;
  } catch (e) {
    a.focus();
    a.select();
    a.setSelectionRange(0, a.value.length);
    try {
      ok = document.execCommand('copy');
    } catch (e) {}
  }
  saveMessage(
    ok
      ? 'Copied! Paste it into your notes or send it to yourself. It holds your game as it is right now.'
      : 'Press and hold the code, choose Select All, then Copy.',
  );
}

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  byId('savB').innerHTML = svgIcon('<path d="M5 4h11l3.500 3.500V20H5zM8.500 4v4.500h6V4M8 20v-6h8.500v6"/>');
  byId('savB').onclick = () => {
    sound.init();
    sound.pop();
    if (savedGame.pets.length) {
      saveGame();
    }
    openSave();
    if (cloudSave.live) {
      syncSaves(true);
    }
  };
  byId('svX').innerHTML = svgIcon(ICONS.x);
  byId('svX').onclick = closeSave;
  byId('saveD').onclick = (e) => {
    if (e.target === byId('saveD')) {
      closeSave();
    }
  };
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !byId('saveD').hidden) {
      closeSave();
    }
  });
  byId('svD').onclick = async () => {
    const n =
      (savedGame.pets[savedGame.sel] || savedGame.pets[0]).name.replace(/[^\p{L}\p{N}]+/gu, '') || 'pets';
    const d = new Date();
    const p = (v) => String(v).padStart(2, '0');
    saveGame();
    try {
      await cloudSave.dl.save({
        filename:
          'Paws at home ' +
          n +
          ' ' +
          d.getFullYear() +
          '-' +
          p(d.getMonth() + 1) +
          '-' +
          p(d.getDate()) +
          '.json',
        data: JSON.stringify(savedGame),
      });
      saveMessage('Backup downloaded. Keep the file somewhere safe.');
    } catch (e) {
      const c = e && e.code;
      saveMessage(
        c === 'declined'
          ? 'No backup made.'
          : c === 'rate_limited'
            ? 'One moment, then try again.'
            : 'Backups can’t be downloaded here. Try the game in a web browser.',
      );
    }
  };
  byId('svF').onchange = async () => {
    const f = byId('svF').files[0];
    byId('svF').value = '';
    if (!f) {
      return;
    }
    let t = '';
    try {
      if (f.size < 4e6) {
        t = await f.text();
      }
    } catch (e) {}
    if (!restoreText(t, 'Backup restored.')) {
      saveMessage('That file isn\u2019t a Paws at home backup.');
    }
  };
  /* a save code: the whole game squeezed into text that fits in a note or a message */
  byId('svC').onclick = async () => {
    sound.pop();
    if (!savedGame.pets.length) {
      return saveMessage('Adopt a pet first, then there\u2019s something to save.');
    }
    saveGame();
    byId('svT2').value = await toSaveCode();
    showSaveCodePane(1);
    copyCode();
  };
  byId('svP').onclick = () => {
    sound.pop();
    saveMessage('');
    showSaveCodePane(2);
  };
  byId('svKb').onclick = () => {
    sound.pop();
    saveMessage('');
    showSaveCodePane(0);
    drawSave();
  };
  byId('svKg').onclick = async () => {
    sound.pop();
    if (saveCodeMode === 1) {
      return copyCode();
    }
    let t = '';
    try {
      t = await fromSaveCode(byId('svT2').value);
    } catch (e) {}
    if (!restoreText(t, 'Save code worked.')) {
      saveMessage('That code didn\u2019t work. Check that all of it was copied, from PAWS to END.');
    }
  };
  byId('svW').onclick = () => {
    const b = byId('svW');
    sound.pop();
    if (!b.sure) {
      b.sure = 1;
      b.textContent = 'Sure? Start fresh';
      saveMessage(
        'Your current game is kept under “The game before this one”. Use a save spot to keep it for good.',
      );
      setTimeout(() => {
        b.sure = 0;
        b.textContent = 'Start a new game';
      }, 12000);
      return;
    }
    b.sure = 0;
    b.textContent = 'Start a new game';
    switchToSave(
      {
        v: 1,
        pets: [],
      },
      1,
    );
    savedGame.ut = Date.now();
  };
  beginGame.extend(
    (base) =>
      function () {
        base();
        if (!readLocal(':tip') && savedGame.pets.length) {
          writeLocal(':tip', 1);
          setTimeout(
            () => toast('Your game saves by itself. Tap the disk button for save spots and backups.'),
            5200,
          );
        }
      },
  );
  openAdopt.extend(
    (base) =>
      function () {
        base();
        byId('adS').hidden = !!savedGame.pets.length;
      },
  );
  byId('adS').onclick = () => {
    sound.init();
    sound.pop();
    openSave();
  };
}
