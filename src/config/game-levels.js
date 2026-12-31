/** How hard each game gets. `level` starts at 0; "Challenging" and "Expert" start further along. */
const grow = (level, from, perLevel, last) => from + Math.min(level, last) * perLevel;
const stepUp = (level, from, every, most, headStart = 0) =>
  Math.min(most, from + Math.floor((level + headStart) / every));

export const GAME_LEVELS = {
  burrows: (level) => ({
    goal: grow(level, 10, 1, 18),
    stay: Math.max(0.62, 1.45 - level * 0.055),
    pricklyShare: Math.min(0.32, 0.1 + level * 0.02),
    mostAtOnce: level < 3 ? 1 : level < 9 ? 2 : 3,
  }),
  orders: (level) => {
    const length = stepUp(level, 3, 2, 8, 1);
    return {
      length,
      choices: stepUp(level, 6, 3, 14),
      lookSeconds: Math.max(2.2, length * 1.05 - level * 0.05),
    };
  },
  bales: (level) => {
    const bales = stepUp(level, 2, 3, 5);
    return { size: stepUp(level, 7, 4, 9), bales, pulls: 6 + bales * 3 + Math.min(level, 12) };
  },
  hurdles: (level) => ({
    goal: grow(level, 8, 1, 17),
    speed: grow(level, 1.75, 0.085, 16),
    hasBunting: level > 2,
    hasDoubles: level > 6,
  }),
  round: (level) => {
    const columns = stepUp(level, 4, 3, 7, 1);
    const rows = stepUp(level, 5, 3, 8);
    // fewer stops leave more to work out
    return { columns, rows, stops: Math.max(4, Math.round((columns * rows) / grow(level, 4, 0.28, 10))) };
  },
  leads: (level) => ({ pets: grow(level, 6, 1, 10) }),
  cairn: (level) => ({
    stones: stepUp(level, 3, 2, 7, 1),
    spareMoves: Math.max(1, 7 - Math.floor(level / 2)),
    isScattered: level % 2 === 1,
  }),
  jars: (level) => ({ kinds: stepUp(level, 3, 2, 9, 1) }),
  swap: (level) => ({
    kinds: level < 6 ? 5 : 6,
    goal: grow(level, 30, 3, 16),
    moves: stepUp(level, 15, 3, 20),
  }),
  tower: (level) => ({ goal: grow(level, 6, 1, 18), speed: grow(level, 95, 11, 16) }),
};

/** Milliseconds between the last move and the result. */
export const RESULT_AFTER = { soon: 600, later: 900, muchLater: 1500 };
