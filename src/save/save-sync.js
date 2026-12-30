/**
 * Saving: automatic, visible, several games, and safe across devices
 */
import { byId } from '../core/helpers.js';
import { toast } from '../game/daily-goals.js';
import { beginGame } from '../game/scenes.js';
import { pets } from '../game/session.js';
import { respawn } from '../game/spawning.js';
import { defaultHome } from '../house/room-builder.js';
import { bodyFor } from '../pets/body/body-builder.js';
import { ensureNature } from '../pets/personality/nature.js';
import { SAVE_KEY, isValidSave, loadSave, saveGame, savedGame } from './game-save.js';
import { drawSave, openSave, saveLine } from './save-menu.js';
import { stopAll } from '../scripting/script-runner.js';
import { applySeason, ensureSeason } from '../seasons/seasons.js';
import { saveState } from '../state/save-state.js';
import { session } from '../state/session.js';
import { openAdopt } from '../ui/adoption.js';
import { updateHud } from '../ui/hud.js';
import { closeAll, drawTray } from '../ui/toolbar.js';

export let EMPTY_SAVE_JSON;
export let SAVE_SESSION_ID;

export const cloudSave = {
  st: 'wait',
  at: 0,
  ck: 0,
  seen: 0,
  put: 0,
  first: 0,
  ask: null,
  mute: {},
  id: null,
  db: null,
  dl: null,
  busy: false,
  ls: true,
  big: false,
  why: '',
};

export const readLocal = (k) => {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY + k));
  } catch (e) {
    return null;
  }
};

export const writeLocal = (k, o) => {
  try {
    if (o == null) {
      localStorage.removeItem(SAVE_KEY + k);
    } else {
      localStorage.setItem(SAVE_KEY + k, JSON.stringify(o));
    }
    return true;
  } catch (e) {
    return false;
  }
};

export const cloneSave = () => JSON.parse(JSON.stringify(savedGame));
export const lastPlayedAt = (o) => (o ? +o.ut || +o.t || 0 : 0);

export const timeAgo = (t) => {
  const m = (Date.now() - t) / 6e4;
  return m < 1
    ? 'just now'
    : m < 60
      ? Math.round(m) + (m < 1.5 ? ' minute' : ' minutes') + ' ago'
      : new Date(t).toLocaleString(undefined, {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        });
};

export const saveSummary = (o) => {
  const n = o.pets.map((p) => p.name);
  const a = n.slice(0, 3).join(', ') + (n.length > 3 ? ' and ' + (n.length - 3) + ' more' : '');
  return [a || 'No pets yet', (o.coins | 0) + ' coins, ' + timeAgo(lastPlayedAt(o))];
};

export /* swap the running game for another one, keeping the old one to go back to */
function switchToSave(o, fresh, lose) {
  const sn = cloudSave.seen;
  if (savedGame.pets.length && !lose) {
    writeLocal(':prev', cloneSave());
  }
  o = JSON.parse(JSON.stringify(o));
  if (fresh) {
    o.t = Date.now();
  }
  for (const d of document.querySelectorAll('.dlg')) {
    d.hidden = true;
  }
  stopAll();
  session.gameButtons = null;
  const snd0 = savedGame.snd;
  const mus0 = savedGame.mus;
  {
    const D0 = JSON.parse(EMPTY_SAVE_JSON);
    for (const k in savedGame) {
      if (!(k in D0)) {
        savedGame[k] = Array.isArray(savedGame[k]) ? [] : 0;
      }
    }
    loadSave({
      ...D0,
      ut: 0,
      ...o,
    });
  }
  savedGame.snd = snd0;
  savedGame.mus = mus0;
  cloudSave.seen = sn;
  if (!savedGame.homes.living) {
    savedGame.homes.living = defaultHome('living');
  }
  for (const d of savedGame.pets) {
    ensureNature(d);
    bodyFor(d);
  }
  ensureSeason();
  applySeason(true);
  respawn();
  closeAll();
  byId('closet').hidden = byId('decor').hidden = byId('gdn').hidden = true;
  session.builtRoomKey = null;
  if (fresh) {
    saveState.isReplaced = 0;
  }
  if (pets.length) {
    beginGame();
    savedGame.t = Date.now();
    writeLocal('', savedGame);
  } else {
    session.place = 'room';
    session.roomKey = 'living';
    openAdopt();
  }
  updateHud();
  drawTray();
}

export const hiddenTimer = (p) =>
  Promise.race([
    p,
    new Promise((a, b) =>
      setTimeout(
        () =>
          b({
            code: 'unavailable',
          }),
        25e3,
      ),
    ),
  ]);

export const setSaveStatus = (st, why) => {
  cloudSave.st = st;
  cloudSave.why = why || '';
  if (!byId('saveD').hidden) {
    saveLine();
  }
};

export /* one round trip: has another device played since we last looked? then store ours */
async function syncSaves(force) {
  if (!cloudSave.ref || cloudSave.busy || cloudSave.ask) {
    return;
  }
  cloudSave.busy = true;
  try {
    const s = await hiddenTimer(cloudSave.ref.get());
    const own = s.exists && s.data().by === SAVE_SESSION_ID;
    if (s.metadata && s.metadata.fromCache && !own) {
      setSaveStatus('off');
      return;
    }
    cloudSave.ck = Date.now();
    const r = s.exists ? s.data() : null;
    if (
      isValidSave(r) &&
      r.pets.length &&
      r.by !== SAVE_SESSION_ID &&
      lastPlayedAt(r) > cloudSave.seen &&
      !cloudSave.mute[r.by || 'old']
    ) {
      const o = JSON.parse(JSON.stringify(r));
      const f0 = cloudSave.first;
      const played =
        savedGame.pets.length &&
        f0 &&
        (savedGame.ut - f0 > 2e4 ||
          (cloudSave.live && Date.now() - savedGame.ut < 3e4 && savedGame.ut - f0 > 4e3));
      if (!savedGame.pets.length && cloudSave.live) {
        /* choosing a first pet: leave them to it */
      } else if (played) {
        cloudSave.ask = o;
        setSaveStatus('ask');
        openSave();
        return;
      } else {
        switchToSave(o, 0, 1);
        cloudSave.seen = cloudSave.put = lastPlayedAt(o);
        cloudSave.first = 0;
        savedGame.ut = lastPlayedAt(o);
        writeLocal('', savedGame);
        writeLocal(':sy', cloudSave.seen);
        if (cloudSave.live) {
          toast('Picked up where you left off on your other device.');
        }
      }
    } else if (
      isValidSave(r) &&
      !cloudSave.live &&
      r.pets.length &&
      lastPlayedAt(r) < cloudSave.seen &&
      lastPlayedAt(r) > (+readLocal(':sy') || Infinity)
    ) {
      writeLocal(':prev', JSON.parse(JSON.stringify(r)));
    }
    cloudSave.live = true;
    if (savedGame.pets.length && (force || savedGame.ut > cloudSave.put || !r)) {
      const o = cloneSave();
      const n = JSON.stringify(o).length;
      if (n > 25e4) {
        cloudSave.big = true;
        setSaveStatus('dev');
        return;
      }
      o.by = SAVE_SESSION_ID;
      o.ut = savedGame.ut = savedGame.ut || savedGame.t || Date.now();
      writeLocal('', savedGame);
      await hiddenTimer(cloudSave.ref.set(o));
      cloudSave.put = cloudSave.seen = o.ut;
      cloudSave.first = 0;
      cloudSave.at = Date.now();
      writeLocal(':sy', o.ut);
    } else if (r) {
      cloudSave.at = cloudSave.at || lastPlayedAt(r);
    }
    setSaveStatus('ok');
  } catch (e) {
    const c = e && e.code;
    setSaveStatus(
      c === 'invalid_argument' || c === 'revoked' || c === 'not_granted' || c === 'capability_disabled'
        ? 'dev'
        : c === 'quota_exceeded'
          ? 'full'
          : 'off',
    );
  } finally {
    cloudSave.busy = false;
  }
}

export let lastPushAt = 0;

export async function pushToCloud() {
  const n = Date.now();
  const hid = document.hidden;
  if (
    !cloudSave.ref ||
    (!(savedGame.ut > cloudSave.put) && cloudSave.live) ||
    n - lastPushAt < (hid ? 0 : 15e3)
  ) {
    return;
  }
  lastPushAt = n;
  await syncSaves();
}

export async function connectCloud() {
  const c = window.claude;
  if (!c || !c.use) {
    setSaveStatus('dev');
    return;
  }
  c.use('downloads')
    .then((d) => {
      cloudSave.dl = d;
      if (!byId('saveD').hidden) {
        drawSave();
      }
    })
    .catch(() => {});
  try {
    const [db, u] = await Promise.all([c.use('db'), c.use('user')]);
    const id = db && u ? await u.id() : null;
    if (!id) {
      setSaveStatus('dev');
      return;
    }
    cloudSave.db = db;
    cloudSave.id = id;
    cloudSave.ref = db.doc('data/users/' + id + '/save');
    cloudSave.put = 0;
    lastPushAt = Date.now();
    await syncSaves();
    for (let i = 0; i < 4 && cloudSave.st === 'off'; i++) {
      await new Promise((r) => setTimeout(r, 4000));
      await syncSaves();
    }
    for (const n of [1, 2, 3]) {
      cloudSave.db
        .doc('data/users/' + id + '/slot' + n)
        .get()
        .then((s) => {
          const o = s.exists ? s.data() : null;
          const l = readLocal(':s' + n);
          if (isValidSave(o) && (!l || (+o.sv || 0) > (+l.sv || 0))) {
            writeLocal(':s' + n, o);
          } else if (!o && l && !(s.metadata && s.metadata.fromCache) && l.up) {
            writeLocal(':s' + n, null);
          }
          if (!byId('saveD').hidden) {
            drawSave();
          }
        })
        .catch(() => {});
    }
  } catch (e) {
    setSaveStatus('off');
  }
}

/** Runs once at start-up, in the order listed in app/features.js. */
function extendSaveGame(base) {
  return function () {
    let o = null;
    try {
      o = localStorage.getItem(SAVE_KEY);
    } catch (e) {}
    base();
    const m = o && /"ut":(\d+)/.exec(o);
    if (m && +m[1] > savedGame.ut && cloudSave.live && savedGame.pets.length) {
      try {
        localStorage.setItem(SAVE_KEY, o);
      } catch (e) {}
      return;
    }
    cloudSave.ls = writeLocal('', savedGame);
  };
}

export function setup() {
  EMPTY_SAVE_JSON = JSON.stringify(savedGame);
  SAVE_SESSION_ID = Math.random().toString(36).slice(2, 10);
  savedGame.ut = 0;
  for (const k of ['pointerdown', 'keydown']) {
    addEventListener(
      k,
      () => {
        const was = savedGame.ut;
        savedGame.ut = Date.now();
        if (cloudSave.live && savedGame.ut - was > 3e4) {
          lastPushAt = savedGame.ut;
          syncSaves();
        }
        if (!cloudSave.first) {
          cloudSave.first = savedGame.ut;
        }
      },
      {
        capture: true,
        passive: true,
      },
    );
  }
  loadSave.extend(
    (base) =>
      function (o) {
        base(o);
        if (!savedGame.ut) {
          savedGame.ut = +o.t || 0;
        }
        cloudSave.seen = lastPlayedAt(o);
      },
  );
  /* the same game open in two tabs: the one being played owns the save on this device */
  saveGame.extend(extendSaveGame);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && cloudSave.live) {
      lastPushAt = Date.now();
      syncSaves();
    }
  });
  addEventListener('online', () => {
    lastPushAt = 0;
  });
}
