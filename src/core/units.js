/** Small helpers that give a bare number its meaning. */
export const PI = Math.PI;

export const TAU = PI * 2;

export const HALF_PI = PI / 2;
/** Converts a full field-of-view in degrees to half of it in radians. */
export const HALF_DEGREE = PI / 360;

/** A wait inside a script: `yield seconds(1.5)`. */
export const seconds = (duration) => duration;

/** True with the given probability, from 0 (never) to 1 (always). */
export const chance = (probability) => Math.random() < probability;
