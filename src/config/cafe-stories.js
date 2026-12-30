/**
 * Books at the café. Each page asks how the story goes on. `scene` picks the picture and `react`
 * is what the listeners do. {pet} becomes the name of the pet who chose the book.
 */
export const CAFE_STORIES = [
  {
    title: 'The Moon in the Milk',
    opening: 'One night, a small cat found the moon floating in a bowl of milk.',
    pages: [
      {
        scene: 'moon',
        ask: 'What did the small cat do?',
        choices: [
          [
            'Drank it all up',
            'It tasted of vanilla, and the cat’s whiskers glowed until morning.',
            'delight',
          ],
          ['Boop!', 'The moon wobbled, giggled, and wobbled again.', 'boop'],
          ['Sang to it', 'The moon sang back, a little off key.', 'sing'],
        ],
      },
      {
        scene: 'stars',
        ask: 'And how did the moon get home?',
        choices: [
          ['On a balloon', 'Up, up, up it went, waving with the bit that glows.', 'lookUp'],
          ['It stayed', 'If your milk is very round tonight, now you know why.', 'cuddle'],
        ],
      },
    ],
    ending: 'And {pet} never looked at a bowl of milk the same way again. The end.',
  },
  {
    title: 'Captain Biscuit Sets Sail',
    opening: 'Captain Biscuit had a boat, a hat, and absolutely no idea where the sea was.',
    pages: [
      {
        scene: 'boat',
        ask: 'Which way did the captain sail?',
        choices: [
          ['Toward the thunder', 'Boom! Everybody hid under the hat. It was a very big hat.', 'hide'],
          ['Toward the smell of sausages', 'The nose of a captain is never wrong.', 'sniff'],
          ['Round and round', 'The crew felt dizzy, and voted to do it again.', 'spin'],
        ],
      },
      {
        scene: 'island',
        ask: 'Who was waiting on the island?',
        choices: [
          ['A hundred puppies', 'All of them wanted to be captain. All of them were.', 'cheer'],
          ['One quiet turtle', 'She had been saving them a seat for ninety years.', 'cuddle'],
        ],
      },
    ],
    ending: 'They were home in time for supper, and {pet} got to wear the hat. The end.',
  },
  {
    title: 'The Cake That Ran Away',
    opening: 'The cake was ready. The candles were lit. The cake got up and left.',
    pages: [
      {
        scene: 'cake',
        ask: 'Where did it hide?',
        choices: [
          ['Behind the sofa', 'There were three lost balls and a sock back there too.', 'sniff'],
          ['In a hat shop', 'As a hat. A very convincing one.', 'boop'],
          ['In plain sight', 'Nobody checks the table. {pet} checked the table.', 'delight'],
        ],
      },
      {
        scene: 'party',
        ask: 'What did everybody do when they found it?',
        choices: [
          ['Threw it a party', 'It had only ever wanted to be a guest.', 'cheer'],
          ['Shared it, politely', 'The cake said it did not mind, as long as nobody rushed.', 'cuddle'],
        ],
      },
    ],
    ending: 'There was one slice left, and it had {pet} written on it. The end.',
  },
  {
    title: 'A Very Small Dragon',
    opening:
      'The dragon was so small that it slept in a teacup, and so brave that it slept with the light off.',
    pages: [
      {
        scene: 'dragon',
        ask: 'What did it guard?',
        choices: [
          ['A single button', 'It was a very good button.', 'boop'],
          ['The last warm spot by the fire', 'It let you share, if you asked nicely.', 'cuddle'],
          ['A terrible secret', 'It snores. Tell no one.', 'hide'],
        ],
      },
      {
        scene: 'stars',
        ask: 'One night it learned to roar. How did it sound?',
        choices: [
          ['Like a kettle', 'Peeeeep! Everybody came for tea.', 'sing'],
          ['Like {pet}', 'Which is to say: magnificent.', 'howl'],
        ],
      },
    ],
    ending: 'And if your tea is ever warmer than you left it, say thank you. The end.',
  },
  {
    title: 'The Snow That Smelled of Bread',
    opening: 'On the first day of winter it snowed, and the snow smelled exactly like toast.',
    pages: [
      {
        scene: 'snow',
        ask: 'What did the village do?',
        choices: [
          ['Followed their noses', 'Forty noses, one long line, no talking.', 'sniff'],
          ['Caught it on their tongues', 'Buttered on one side. Every flake.', 'lookUp'],
          ['Rolled in it', 'There were crumbs until April.', 'spin'],
        ],
      },
      {
        scene: 'village',
        ask: 'Who was baking up on the hill?',
        choices: [
          ['Somebody’s grandmother', 'She had made too much, on purpose.', 'cuddle'],
          ['The wind', 'It had been practising all autumn.', 'howl'],
        ],
      },
    ],
    ending: 'They ate by the fire until the stars came out, and {pet} fell asleep first. The end.',
  },
];
