/** What sort of coat a pet has, and so what the groomer does with it. */
import { BREEDS_BY_COAT, COATS, FUSSIEST_FIRST } from '../../config/coat-care.js';

const coatOfBreed = new Map(
  Object.entries(BREEDS_BY_COAT).flatMap(([coat, breeds]) => breeds.split(/\s+/).map((b) => [b, coat])),
);

export function coatTypeOf(data) {
  // a mix of two breeds is saved as "mix:first:second:…"
  if (data.breed.startsWith('mix:')) {
    const parents = data.breed.split(':').slice(1, 3);
    const coats = parents.map((breed) => coatOfBreed.get(breed) ?? 'short');
    return FUSSIEST_FIRST.find((coat) => coats.includes(coat));
  }
  return coatOfBreed.get(data.breed) ?? 'short';
}

export const coatOf = (data) => COATS[coatTypeOf(data)];

/** The haircut button is named for whatever this pet’s coat actually gets. */
export const groomLabel = (key, pet, label) => (key === 'spatrim' && pet ? coatOf(pet.data).menu : label);
