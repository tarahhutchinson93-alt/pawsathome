/** The zoo's layout and rewards. Positions are in meters, `x` runs along the main path. */
export const ZOO = {
  halfWidth: 35,
  backZ: -2.9,
  frontZ: 2.6,
  path: { z: 0.55, width: 2.6 },
  railZ: -3.6,
  fenceZ: -4.25,
  fenceHeight: 0.6,
};

/** Where each part of the zoo is, from the gate on the left to the springs on the right. */
export const ZOO_X = {
  gate: -32.6,
  giraffe: -24.6,
  elephant: -16.5,
  lion: -8.5,
  carousel: 0,
  meerkat: 8.5,
  penguin: 16.5,
  redPanda: 24.4,
  flamingo: 29.4,
  capybara: 31.2,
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
