/** Friends who come over: how often they knock, how long they stay, and who lives nearby. */
const DAY = 864e5;

export const PLAY_DATES = {
  /** Time between surprise visits, in milliseconds. */
  daysBetween: { fewest: 2 * DAY, most: 4 * DAY },
  /** After "Not today", they try again a little sooner. */
  tryAgainAfter: 1.5 * DAY,
  /** Seconds of play at home before anyone knocks. The very first friend gives you longer to settle in. */
  settleInSeconds: { first: 150, usual: 30 },
  /** Seconds a friend stays. */
  stay: 300,
  /** Seconds a friend has to reach the door on the way out. */
  leaveWithin: 14,
  mostFriends: 14,
  thankYou: { chance: 0.35, coins: 8 },
};

/** They introduce themselves when you have no friends yet. */
export const NEIGHBORS = [
  { id: 'nClover', breed: 'corgi', name: 'Clover', age: 24 },
  { id: 'nMarmalade', breed: 'ginger', name: 'Marmalade', age: 30 },
  { id: 'nTruffle', breed: 'dachs', name: 'Truffle', age: 20 },
  { id: 'nPebble', breed: 'tuxedo', name: 'Pebble', age: 16 },
  { id: 'nSunny', breed: 'golden', name: 'Sunny', age: 40 },
  { id: 'nPlum', breed: 'siamese', name: 'Plum', age: 34 },
];
