/** The Corner café: what is on the menu and who drops in. */
export const CAFE = {
  halfWidth: 9.6,
  backZ: -2.7,
  frontZ: 2.6,
  wallZ: -4.5,
};

/**
 * Everything on the menu is safe for pets to share. `for` limits an item to dogs or cats.
 * `look` picks the model: cup, glass, plate, bowl or stack.
 */
export const CAFE_MENU = [
  {
    key: 'puppuccino',
    name: 'Puppuccino',
    look: 'cup',
    color: '#fff6e6',
    trim: '#c9966b',
    food: 4,
    water: 14,
  },
  {
    key: 'kittycream',
    name: 'Kitty cream',
    look: 'cup',
    color: '#fffaf0',
    trim: '#f3a9bd',
    food: 4,
    water: 14,
    for: 'cat',
  },
  {
    key: 'berryshake',
    name: 'Strawberry shake',
    look: 'glass',
    color: '#f7a8bb',
    trim: '#fff6ee',
    food: 5,
    water: 16,
  },
  {
    key: 'melonfizz',
    name: 'Watermelon cooler',
    look: 'glass',
    color: '#f0706e',
    trim: '#8fcf7a',
    food: 2,
    water: 24,
  },
  {
    key: 'pupcake',
    name: 'Banana pupcake',
    look: 'cake',
    color: '#f6e0a0',
    trim: '#e8735f',
    food: 10,
    water: 0,
  },
  {
    key: 'waffle',
    name: 'Peanut waffle',
    look: 'stack',
    color: '#e0a95a',
    trim: '#b9743a',
    food: 14,
    water: 0,
    for: 'dog',
  },
  {
    key: 'sushi',
    name: 'Salmon sushi',
    look: 'plate',
    color: '#f58f6e',
    trim: '#fffaf2',
    food: 12,
    water: 0,
  },
  {
    key: 'tunamelt',
    name: 'Tuna melt',
    look: 'stack',
    color: '#f3cf8a',
    trim: '#f6c544',
    food: 14,
    water: 0,
    for: 'cat',
  },
  {
    key: 'noodles',
    name: 'Chicken noodles',
    look: 'bowl',
    color: '#f6dc9a',
    trim: '#5fa9c8',
    food: 13,
    water: 8,
  },
  {
    key: 'pumpkin',
    name: 'Pumpkin soup',
    look: 'bowl',
    color: '#ef9a45',
    trim: '#e8735f',
    food: 10,
    water: 10,
  },
];

/** Each regular has one way they like to be greeted, which is how you win them over. */
export const CAFE_REGULARS = [
  {
    id: 'cMochi',
    breed: 'ragdoll',
    name: 'Mochi',
    age: 30,
    likes: 'space',
    about: 'hides behind her paws when people stare',
  },
  {
    id: 'cWaffles',
    breed: 'corgi',
    name: 'Waffles',
    age: 22,
    likes: 'snack',
    about: 'has never once finished his own plate and stopped there',
  },
  {
    id: 'cOlive',
    breed: 'tuxedo',
    name: 'Olive',
    age: 48,
    likes: 'space',
    about: 'prefers to be the one who says hello',
  },
  {
    id: 'cBiscotti',
    breed: 'dachs',
    name: 'Biscotti',
    age: 36,
    likes: 'play',
    about: 'has already bounced three times since you sat down',
  },
  {
    id: 'cPudding',
    breed: 'pug',
    name: 'Pudding',
    age: 64,
    likes: 'snack',
    about: 'is watching your plate very carefully',
  },
  {
    id: 'cPepper',
    breed: 'ginger',
    name: 'Pepper',
    age: 16,
    likes: 'play',
    about: 'keeps batting at the table legs',
  },
  {
    id: 'cHazel',
    breed: 'golden',
    name: 'Hazel',
    age: 58,
    likes: 'snack',
    about: 'is gently resting her chin on your table',
  },
  {
    id: 'cSesame',
    breed: 'siamese',
    name: 'Sesame',
    age: 40,
    likes: 'play',
    about: 'is telling everybody a very long story',
  },
];

/** The three ways to greet someone new. */
export const GREETINGS = [
  { key: 'space', label: 'Sit nearby, quietly' },
  { key: 'snack', label: 'Offer to share' },
  { key: 'play', label: 'Invite them to play' },
];

/** Friendship points needed for each step, matching the words on the pet card. */
export const FRIENDSHIP_STEP = 3;
export const FRIENDSHIP_WORDS = [
  'just met',
  'getting to know',
  'friends',
  'good friends',
  'best friends',
  'inseparable',
];
