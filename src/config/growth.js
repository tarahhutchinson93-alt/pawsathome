/** Life stages, in months of pet age. */
export const STAGE = { baby: 0, young: 1, adult: 2, senior: 3 };

export const YOUNG_FROM_MONTHS = 6;
export const ADULT_FROM_MONTHS = 12;
export const SENIOR_FROM_MONTHS = 96;

/** Seniors grow gently older in steps: every two years, up to three times. */
export const MONTHS_PER_SENIOR_STEP = 24;
export const MAX_SENIOR_STEPS = 3;

/** Pets saved before ages existed count as this old. */
export const DEFAULT_AGE_MONTHS = 3;
