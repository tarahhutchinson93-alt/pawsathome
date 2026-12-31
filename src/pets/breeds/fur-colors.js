/**
 * Fur and eye colors
 */
import { bodyCacheKey } from '../body/body-builder.js';

export const FUR_COLORS = [
  '#fdf8ee',
  '#eed3a4',
  '#e39a52',
  '#b5652d',
  '#7a4226',
  '#46302a',
  '#2e2b33',
  '#737d8c',
  '#aab2be',
  '#c9855a',
  '#efb3c0',
  '#8fb7e0',
  '#a9d3b0',
  // out of the ordinary
  '#ff9fd6',
  '#c08cff',
  '#6f86ff',
  '#5fe0d0',
  '#a6e85f',
  '#ffdc4a',
  '#ff8a5c',
  '#e0436a',
];
export const EYE_COLORS = [
  '#5b3217',
  '#8a5a2b',
  '#d99a2b',
  '#e3c33c',
  '#9fc24a',
  '#4f9a5a',
  '#5fb1ea',
  '#3f6fb8',
  '#8e79cf',
  '#98a2ae',
  '#d9705a',
  '#ff6fb5',
  '#a05cff',
  '#3fe0d0',
  '#b6ff4a',
  '#ffb300',
];
export const petBodyKey = (pet) =>
  bodyCacheKey(pet.data.breed, pet.model.st) +
  (pet.data.coat ? (pet.data.coat.f || '') + (pet.data.coat.m || '') : '') +
  (pet.data.eye || '') +
  (pet.data.eye2 || '');
