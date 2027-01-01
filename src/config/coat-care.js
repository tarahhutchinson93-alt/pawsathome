/** Which grooming each kind of coat gets. */

/** Breeds by coat. Anything not listed is short-coated. */
export const BREEDS_BY_COAT = {
  double:
    'shiba corgi husky golden collie aussie gsd berner samoyed pom horgi pomsky goberian shepsky redtri pitsky dorgi',
  curly: 'poodle doodle schnauzer westie jackr dalmadood bernedood aussied cockapoo',
  long: `cocker ecocker springer wspringer clumber cavalier yorkie shih maltese papillon chil cockerp cockerr
    blackpeke snow coon ragdoll persian coons munchl birman norsk van minuet highfold tuxcoon torcoon ragamese`,
  hairless: 'sphynx bambino',
};

/** A mix takes after whichever parent needs the most looking after. */
export const FUSSIEST_FIRST = ['curly', 'long', 'double', 'short', 'hairless'];

/** `trim` is how long the coat is left: 1 is as it grows. */
export const COATS = {
  short: { name: 'Short coat', menu: 'Deshedding', care: 'Regular deshedding. No haircuts needed.' },
  double: {
    name: 'Double coat',
    menu: 'Deshed and tidy',
    care: 'Deshed the thick undercoat. Never shaved: it keeps them warm and cool.',
    styles: [
      { label: 'Leave it full', trim: 1, says: '{pet} keeps every bit of that magnificent coat.' },
      { label: 'Tidy paws and tail', trim: 0.9, says: 'Neat paws and a smart tail. {pet} approves.' },
    ],
  },
  long: {
    name: 'Long coat',
    menu: 'Haircut',
    care: 'Brushing to stop mats, and a trim to keep it manageable.',
    styles: [
      { label: 'Long and flowing', trim: 1, says: '{pet} swishes out like a shampoo advert.' },
      { label: 'Tidy skirt', trim: 0.7, says: 'Neatened all round. {pet} looks very elegant.' },
      {
        label: 'Puppy cut',
        catLabel: 'Lion cut',
        trim: 0.35,
        says: 'Short all over, and no more mats for {pet}.',
      },
    ],
  },
  curly: {
    name: 'Curly or wiry coat',
    menu: 'Haircut',
    care: 'Keeps on growing, so it needs regular haircuts.',
    styles: [
      { label: 'Full fluff', trim: 1, says: '{pet} is every bit as fluffy as nature intended.' },
      { label: 'Teddy bear', trim: 0.65, says: 'Round and soft. {pet} looks like a teddy bear.' },
      { label: 'Summer clip', trim: 0.35, says: 'Short and breezy. {pet} feels ten degrees cooler.' },
    ],
  },
  hairless: {
    name: 'Bare skin',
    menu: 'Skin care',
    care: 'A gentle wipe and lotion, as there is no fur to cut.',
  },
};
