/**
 * Real shoulder heights, so a Great Dane towers and a Chihuahua doesn't
 */
import { clamp, lerp } from '../../core/helpers.js';
import { STAGE_PROPORTIONS } from '../body/body-builder.js';
import { BREEDS } from './base-breeds.js';
import { weightOf } from '../growth/life-stages.js';

export const SHOULDER_HEIGHT_CM = {
  lab: 57,
  golden: 58,
  gsd: 62,
  berner: 67,
  rottie: 65,
  dobie: 69,
  dane: 87,
  boxer: 60,
  dalmatian: 58,
  husky: 56,
  samoyed: 55,
  pitbull: 49,
  whitepit: 49,
  pitmatian: 52,
  pitsky: 52,
  sharpei: 49,
  collie: 52,
  aussie: 54,
  redtri: 54,
  springer: 50,
  wspringer: 47,
  ecocker: 40,
  cocker: 37,
  cockerp: 38,
  cockerr: 38,
  clumber: 46,
  cavalier: 32,
  doodle: 58,
  poodle: 31,
  beagle: 37,
  basset: 34,
  whippet: 49,
  basenji: 42,
  boston: 38,
  frenchie: 31,
  pug: 29,
  corgi: 29,
  dachs: 22,
  jack: 30,
  jackr: 30,
  jackmix: 32,
  yorkie: 21,
  schnauzer: 34,
  westie: 28,
  shiba: 39,
  chi: 20,
  chib: 20,
  chil: 20,
  pom: 20,
  shih: 25,
  maltese: 22,
  papillon: 26,
  bluechi: 25,
  blackpeke: 22,
  horgi: 31,
  corgmat: 32,
  dalmadood: 46,
  pomsky: 32,
  goberian: 58,
  shepsky: 60,
  chiweenie: 22,
  puggle: 35,
  frug: 31,
  jackchi: 26,
  dorgi: 25,
  bernedood: 63,
  aussied: 52,
  cockapoo: 37,
  borador: 55,
  sheprador: 59,
  bassador: 39,
};

export const heightScale = (c) => (c >= 40 ? 0.6 * (c / 57) ** 1.12 : 0.403 * (c / 40) ** 0.8);

export function shoulderHeightOf(id) {
  if (SHOULDER_HEIGHT_CM[id]) {
    return SHOULDER_HEIGHT_CM[id];
  }
  if (id.startsWith('mix:')) {
    const q = id.split(':');
    const a = SHOULDER_HEIGHT_CM[q[1]];
    const b = SHOULDER_HEIGHT_CM[q[2]];
    if (!a || !b) {
      return 0;
    }
    const t = q[4] === 'a' ? 0.25 : q[4] === 'b' ? 0.75 : 0.5;
    return Math.exp(lerp(Math.log(a), Math.log(b), t));
  }
  if (id.startsWith('pic:')) {
    const b = BREEDS[id];
    return (b && b.pic && SHOULDER_HEIGHT_CM[b.pic.base]) || 0;
  }
  return 0;
}

export function scaleFromHeight(id) {
  const b = BREEDS[id];
  if (!b) {
    return 0;
  }
  if (b.k === 'cat') {
    return 1.05 * (weightOf(id) / 30) ** 0.24;
  }
  const c = shoulderHeightOf(id);
  return c ? clamp(heightScale(c) / ((b.H || 0.4) * STAGE_PROPORTIONS.H[2]), 0.5, 1.7) : 0;
}
