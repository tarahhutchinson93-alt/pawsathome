/** The zoo's layout and rewards. Positions are in meters, `x` runs along the main path. */
export const ZOO = {
  halfWidth: 21,
  backZ: -2.9,
  frontZ: 2.6,
  path: { z: 0.55, width: 2.6 },
  railZ: -3.6,
  fenceZ: -4.25,
  fenceHeight: 0.6,
};

/** Where each part of the zoo is, from the gate on the left to the springs on the right. */
export const ZOO_X = {
  gate: -19,
  giraffe: -14.6,
  elephant: -9.4,
  lion: -4.6,
  carousel: 0.4,
  meerkat: 5,
  penguin: 9.4,
  redPanda: 14,
  capybara: 18.6,
  flamingo: 16.9,
};

/** Meet each of these once to fill the zoo passport. */
export const ZOO_STAMPS = [
  ['giraffe', 'Giraffes'],
  ['elephant', 'Elephants'],
  ['lion', 'Lion'],
  ['meerkat', 'Meerkats'],
  ['penguin', 'Penguins'],
  ['redPanda', 'Red pandas'],
  ['capybara', 'Capybaras'],
  ['flamingo', 'Flamingos'],
];

export const FULL_PASSPORT_COINS = 30;
