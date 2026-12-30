/** Who is visiting right now, and when they go home. */
export const playDate = {
  guest: null,
  friend: null,
  secondsLeft: 0,
  isLeaving: false,
  saidHello: false,
  /** Seconds of play at home since the last visit, or since the game was opened. */
  secondsAtHome: 0,
  /** The friend at the door while the player decides. */
  asking: null,
};
