/** Timing and feel of the extra stops at each outing. Meters, seconds and radians. */
export const BOUNCE = {
  count: 10,
  lowest: 0.3,
  highest: 1.7,
  better: 0.24,
  worse: 0.12,
  gravity: 7,
  tapWithin: 0.42,
  tapPerHeight: 0.12,
  spinsAbove: 1.05,
  matGives: 0.12,
  impressive: 1.2,
};

export const TIRE = {
  start: 0.12,
  smallest: 0.1,
  largest: 0.85,
  push: 0.13,
  badPush: 0.04,
  pushFrom: -0.55,
  rate: 2.3,
  slowing: 0.012,
  seconds: 20,
  stillBelow: 0.06,
  calmsBy: 0.75,
  nearMiddle: 0.1,
  passMiddle: 0.35,
  impressive: 0.6,
  coinsPerReach: 4,
};

export const ZIP_RIDE = {
  steps: [
    [-1.55, 0.65],
    [-0.65, 1.4],
  ],
  startSpeed: 0.4,
  topSpeed: 3.4,
  gain: 1.15,
  brakeAfter: 0.9,
  brake: 5,
  slowest: 0.8,
  swing: 0.25,
  widestSwing: 0.5,
  calming: 0.4,
  sag: 0.12,
  lean: -0.1,
  swayRate: 4,
  sway: 0.04,
  wheelSpin: 9,
};

export const RALLY = {
  goal: 10,
  flight: 1.05,
  faster: 0.045,
  fastest: 0.68,
  tapWindow: 0.38,
  lateFrames: 5,
  spin: 5,
  highest: 0.95,
  perPetHeight: 1.7,
  aboveNose: 0.1,
  crabRoam: 0.9,
};

export const FRISBEE = {
  throws: 3,
  shortest: 1.25,
  perRing: 0.42,
  arc: 0.7,
  spin: 14,
  tooEarlyUntil: 0.6,
  reach: 1.3,
  runTo: [0.35, 0.12],
};

export const SEESAW_RIDE = {
  friendWithin: 14,
  rate: 4.5,
  low: 0.8,
  high: 0.9,
  seconds: 18,
  pushes: 9,
  settled: 0.03,
  mostBonus: 4,
};

export const DRIVE = {
  lane: 3.1,
  turnBack: -9.5,
  speed: 1.9,
  turnSeconds: 1.1,
  puffEvery: 0.3,
  shake: 0.015,
  shakeRate: 20,
  towardYou: 0.5,
};

export const DRUM_TUNE = { notes: 8, patience: 9, rise: 0.2, notesPerCoin: 3 };
export const HOOTS = { rounds: 3, fewest: 2, extra: 3, gap: 0.42, gapVaries: 0.3 };
export const CAMP = { pulls: 3, sparks: 6 };
export const ICE_CREAM = { scoops: 3, crumbs: 12, licks: 7, brainFreezeAt: 4 };
export const GARDENING = { scratches: 3, waterWithin: 2.6 };
export const PARROT = { flapRate: 12, flapReach: 1.1 };
export const PRINTS = { rounds: 3, steps: 4, big: 0.42, small: 0.32, heading: 0.15 };
export const OPEN_MIC = { sway: 0.12, heardWithin: 8, loudFrom: 6 };
export const BOUQUET = { kinds: 3, bloomSize: 0.8, fan: 0.2 };
