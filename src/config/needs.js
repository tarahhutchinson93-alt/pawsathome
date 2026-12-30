/** How quickly needs fall, in points per minute, on a scale of 0 to 100. */
export const NEED_DECAY_PER_MINUTE = {
  food: 0.55,
  water: 0.7,
  clean: 0.3,
  joy: 0.35,
  energy: { resting: 3.3, running: 12 },
};

/** Moving faster than this (meters per second) tires a pet out. */
export const RUNNING_SPEED = 1.2;

/** Needs never fall below this, so a pet left alone is grumpy but always fine. */
export const LOWEST_NEED = 18;
