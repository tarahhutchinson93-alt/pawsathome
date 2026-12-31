/**
 * More in the design studio
 */
import { GARMENT_EXTRAS, GARMENT_PATTERNS, GARMENT_SHAPES } from './design-studio.js';

/** Runs once at start-up, in the order listed in app/features.js. */
export function setup() {
  GARMENT_SHAPES.splice(3, 0, ['legs', 'Leggings']);
  GARMENT_PATTERNS.push(
    ['flowers', 'Flowers'],
    ['tiger', 'Tiger'],
    ['camo', 'Camo'],
    ['ombre', 'Fade'],
    ['rainbow', 'Rainbow'],
    ['leather', 'Leather'],
    ['galaxy', 'Galaxy'],
    ['glitter', 'Glitter'],
    ['fleece', 'Fluffy'],
  );
  GARMENT_EXTRAS.shift();
  GARMENT_EXTRAS.push(
    ['flower', 'Flower patch'],
    ['ruffle', 'Ruffle collar'],
    ['buttons', 'Buttons'],
    ['pockets', 'Side pockets'],
  );
}
