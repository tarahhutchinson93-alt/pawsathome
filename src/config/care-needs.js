/** When pets need a groom or the vet, and what the vet does about it. */

/** All in seconds of play: nothing happens while the game is closed. */
export const CARE_SCHEDULE = {
  firstTrouble: [900, 1500],
  nextTrouble: [2100, 3900],
  groomAfter: 2100,
  dirtyBelow: 30,
  bandageStays: 600,
  bowStays: 900,
  remindAgain: 600,
};

/**
 * Small, gentle troubles. They never get worse, and the vet can always put them right.
 * `pace` slows the walk. `steps` are [button, times, what is said, tool].
 */
export const AILMENTS = {
  paw: {
    name: 'Sore paw',
    notice: 'is limping on a sore paw',
    clue: 'Limping and licking a paw',
    pace: 0.55,
    steps: [
      ['Lift the paw', 1, 'There it is: a tiny thorn between the toes.', null],
      ['Pull gently', 1, 'Out it comes. What a relief!', 'tweezers'],
      ['Wash', 3, 'Nice and clean.', 'cloth'],
      ['Wrap', 3, 'A soft bandage, snug but not tight.', 'bandage'],
    ],
    after: ['What helps the paw heal?', ['Rest and keep it dry', 'A long muddy hike', 'Chewing the bandage']],
  },
  sniffles: {
    name: 'Sniffles',
    notice: 'has the sniffles',
    clue: 'Sneezing and a runny nose',
    pace: 0.75,
    steps: [
      ['Take temperature', 1, 'Only a touch warm. Nothing to worry about.', 'thermometer'],
      ['Listen to the chest', 3, 'Breathing sounds clear.', 'heartbeat'],
      ['Give the syrup', 1, 'Down it goes. Tastes like banana.', 'spoon'],
    ],
    after: ['What is best tonight?', ['A warm bed and fresh water', 'A cold swim', 'Staying up late']],
  },
  tummy: {
    name: 'Tummy ache',
    notice: 'has a tummy ache',
    clue: 'Lying about with a grumbly tummy',
    pace: 0.6,
    steps: [
      ['Feel the tummy', 3, 'A bit gurgly. Somebody ate grass, and maybe a sock thread.', null],
      ['Listen', 2, 'Gurgle, gurgle. It is all moving along.', 'heartbeat'],
      ['Give tummy medicine', 1, 'All swallowed. Good pet.', 'spoon'],
    ],
    after: ['What should dinner be?', ['A small, plain meal', 'Birthday cake', 'Everything at once']],
  },
  ear: {
    name: 'Itchy ear',
    notice: 'keeps scratching one ear',
    clue: 'Scratching and shaking their head',
    pace: 1,
    steps: [
      ['Look inside', 1, 'A little pink and itchy in there.', null],
      ['Wipe gently', 3, 'All the gunk is coming away.', 'cloth'],
      ['Ear drops', 2, 'Drip, drip. Big head shake!', 'dropper'],
    ],
    after: [
      'How do we keep ears happy?',
      ['Dry them after baths', 'Poke a stick in', 'Fill them with water'],
    ],
  },
  tooth: {
    name: 'Toothache',
    notice: 'is chewing on one side only',
    clue: 'Chewing on one side',
    pace: 0.85,
    steps: [
      ['Open wide', 1, 'A bit of stuck food, and a sore gum.', null],
      ['Clean it out', 3, 'Gone. The gum can settle down now.', 'tweezers'],
      ['Rub on gel', 2, 'Cool and soothing.', 'spoon'],
    ],
    after: ['What keeps teeth strong?', ['Brushing often', 'Chewing rocks', 'Lots of sweets']],
  },
};

export const SHAMPOOS = [
  ['Oatmeal', '#fff3dc'],
  ['Strawberry', '#ffd3de'],
  ['Blueberry', '#d5dcff'],
];

export const WATER = [
  ['Warm', 'Just right. Look at that happy face.'],
  ['Chilly', 'One cold paw, one long look at you. Warming it up.'],
  ['Very warm', 'Too warm for a pet. Letting it cool first.'],
];

export const BOWS = [
  ['Pink bow', '#f27ea0'],
  ['Blue bow', '#5fa9d8'],
  ['Yellow bow', '#f6c544'],
  ['No bow', null],
];

/** Every this many visits, the salon card pays a little extra. */
/** Knots to tease out of a pet that is overdue a groom. Each needs its own spot on the body. */
export const KNOTS_TO_FIND = 3;

export const STAMP_CARD = { size: 5, coins: 15 };

export const HEALTH_QUIZ = [
  ['Which one is not safe for dogs or cats?', ['Chocolate', 'Fresh water', 'Their own food']],
  ['What should a pet always be able to reach?', ['Clean water', 'A plate of cake', 'The front road']],
  [
    'A car is parked on a warm day. Where should the dog be?',
    ['Not left inside', 'Left inside', 'On the roof'],
  ],
  ['Which of these can make a cat very ill?', ['Lilies', 'A cardboard box', 'A sunny window']],
  ['How should you greet a dog you do not know?', ['Ask the owner first', 'Run up and hug', 'Grab its tail']],
  ['Which of these is not safe for dogs?', ['Grapes', 'Plain carrot', 'A drink of water']],
];
