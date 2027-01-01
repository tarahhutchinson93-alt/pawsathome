/** What makes one pet unlike another, and how often pets get up to things by themselves. */

/** Signature habits. `kind` limits one to dogs or cats. */
export const SIGNATURE_MOVES = {
  tippy: { n: 'Happy feet', d: 'does a tippy-tappy dance when something is good' },
  talker: { n: 'Chatterbox', d: 'talks back and expects an answer' },
  tilter: { n: 'Head tilter', d: 'tilts their head at every new word' },
  twirler: { n: 'Twirler', d: 'spins round for the joy of it', kind: 'dog' },
  pawer: { n: 'Polite paw', d: 'asks for things with one raised paw' },
  flopper: { n: 'Dramatic flopper', d: 'flops down with an enormous sigh' },
  bower: { n: 'Bower', d: 'greets the whole room with a long bow', kind: 'dog' },
  sneezer: { n: 'Play sneezer', d: 'sneezes when they want a game', kind: 'dog' },
  bumper: { n: 'Head bumper', d: 'comes over to bonk you with their forehead', kind: 'cat' },
  sideways: { n: 'Sideways hopper', d: 'arches up and dances sideways at nothing', kind: 'cat' },
  baker: { n: 'Biscuit maker', d: 'kneads anything soft, for ages', kind: 'cat' },
};

export const ANIMAL_MANNERS = {
  friend: { n: 'Makes friends', d: 'goes up to say hello' },
  watcher: { n: 'Quiet watcher', d: 'settles down and watches' },
  chaser: { n: 'Chaser', d: 'stalks, then charges' },
  shy: { n: 'Shy', d: 'keeps well back and peeks' },
};

/** Personalities that lean one way with other creatures. */
export const MANNERS_BY_PERSONALITY = {
  loving: ['friend'],
  gentle: ['friend', 'watcher'],
  brave: ['chaser', 'friend'],
  fearful: ['shy'],
  mischief: ['chaser'],
  curious: ['friend', 'watcher'],
};

export const FAVORITE_SPOTS = {
  front: { n: 'Right by you', d: 'settles as close to you as they can' },
  friend: { n: 'Beside a friend', d: 'naps leaning near another pet' },
  corner: { n: 'A quiet corner', d: 'likes a corner all to themselves' },
  middle: { n: 'Middle of everything', d: 'sprawls exactly where people walk' },
};

export const ANIMAL_NAMES = {
  fly: 'butterfly',
  bird: 'bird',
  sq: 'squirrel',
  cow: 'cow',
  calf: 'calf',
  sheep: 'sheep',
  lamb: 'lamb',
  pig: 'pig',
  piglet: 'piglet',
  hen: 'hen',
  chick: 'chick',
  rooster: 'rooster',
  goat: 'goat',
  horse: 'horse',
  duck: 'duck',
  deer: 'deer',
  rab: 'rabbit',
  marm: 'marmot',
};

/** Small creatures that scatter when a pet rushes them. */
export const FLIGHTY = ['fly', 'bird', 'sq'];

/** Relative chances against everything else a pet might decide to do. */
export const URGES = {
  signature: 1.5,
  spot: 0.8,
  animals: 2.4,
  checkOnSick: 2.5,
  squeezeIn: 3,
  zoomTogether: 0.6,
  yawnAround: 0.5,
  copyFriend: 0.6,
  watchTogether: 0.8,
};

/** No more than one remark about what pets are up to in this many seconds. */
export const REMARK_EVERY = 20;
