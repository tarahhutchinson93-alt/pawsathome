/**
 * What the Explore menu offers in each place, in order: [activity key, button label].
 * The key is the name the activity is registered under in ACTIVITIES.
 */
import { SEASONAL_ACTIVITIES } from '../seasons/seasons.js';
import { season } from '../state/season.js';

const COPY_THE_LEADER = ['leader', 'Copy the leader'];
const PICNIC = ['picnic', 'Picnic together'];
const HIDE_AND_SEEK = ['seek3', 'Hide and seek'];
const FAMILY_ACTIVITIES = [COPY_THE_LEADER, PICNIC];

const DIG = ['dig', 'Dig'];
const JUMP_COURSE = ['course', 'Jump course'];
const TUNNEL = ['tunnel', 'Tunnel'];
const TREAT_CUPS = ['cups', 'Treat cups'];
const ROLL_ABOUT = ['roll', 'Roll about'];

const ACTIVITY_MENUS = {
  room: [
    ['craft', 'Paw and nose crafts'],
    TREAT_CUPS,
    ['paint', 'Paw painting'],
    ['piano', 'Floor piano'],
    COPY_THE_LEADER,
  ],

  yard: [
    HIDE_AND_SEEK,
    ['trampoline', 'Trampoline'],
    ['tireSwing', 'Tire swing'],
    ...FAMILY_ACTIVITIES,
    JUMP_COURSE,
    DIG,
    ['roll', 'Roll in grass'],
    ['house', 'Little house'],
    TREAT_CUPS,
    TUNNEL,
  ],

  park: [
    ['manners', 'Meet the regulars'],
    ['frisbee', 'Frisbee'],
    ['seesaw', 'Seesaw'],
    ['pack', 'Run with the pack'],
    ['agil', 'Agility line'],
    ['launch', 'Ball machine race'],
    ['king', 'King of the hill'],
    ['splashp', 'Splash pad'],
    ['pit', 'Digging race'],
    ...FAMILY_ACTIVITIES,
    ['news', 'Sniff the hydrant'],
    ['ducks', 'Duck pond'],
    JUMP_COURSE,
    TUNNEL,
    DIG,
    ROLL_ABOUT,
  ],

  beach: [
    ['allin', 'Everybody in!'],
    ['volley', 'Beach volleyball'],
    ['icecream', 'Ice cream stand'],
    ['bball', 'Beach ball'],
    ['dockd', 'Dock diving'],
    ['surf', 'Surfing'],
    ['tide', 'Tide pool'],
    ['treas', 'Treasure hunt'],
    ['bury', 'Bury a friend'],
    ['gullz', 'Chase the gulls'],
    ...FAMILY_ACTIVITIES,
    ['swim', 'Go for a swim'],
    ['waves', 'Chase the waves'],
    ['castle', 'Sandcastle'],
    ['crab', 'Follow the crab'],
    ['towel', 'Nap on the towel'],
    DIG,
    ['roll', 'Roll in the sand'],
  ],

  woods: [
    HIDE_AND_SEEK,
    ['drums', 'Mushroom drums'],
    ['owl', 'Owl’s hoots'],
    ...FAMILY_ACTIVITIES,
    ['trail', 'Follow the trail'],
    ['log', 'Balance on the log'],
    ['squirrel', 'Chase a squirrel'],
    ['stream', 'Drink from the stream'],
    ['pile', 'Leaf pile'],
    DIG,
    ROLL_ABOUT,
  ],

  hike: [
    ['trek', 'Hike the long trail'],
    ['zip', 'Zip line'],
    ['camp', 'Camp out'],
    HIDE_AND_SEEK,
    ...FAMILY_ACTIVITIES,
    ['climb', 'Climb to the lookout'],
    ['deer', 'Meet the deer'],
    ['marm', 'Marmot peekaboo'],
    ['falls', 'Waterfall splash'],
    ['echo', 'Call across the valley'],
    ['roll', 'Roll in the grass'],
    DIG,
  ],

  farm: [
    ['chores', 'Chore list'],
    ['tractor', 'Drive the tractor'],
    ['garden', 'Grow a garden'],
    ...FAMILY_ACTIVITIES,
    ['job', 'Do your best job'],
    ['feed', 'Feed the animals'],
    ['fherd', 'Bring in the sheep'],
    ['eggs', 'Find the eggs'],
    ['cart', 'Pull the pumpkin cart'],
    ['mice', 'Barn mouse patrol'],
    ['apples', 'Catch the apples'],
    ['dlings', 'Round up the ducklings'],
    ['crows', 'Shoo the crows'],
    ['cowm', 'Meet the cow'],
    ['mud', 'Mud with the pig'],
    ['hay', 'Climb the hay'],
    ['roll', 'Roll in the grass'],
  ],

  zoo: [
    ['ztrain', 'Ride the zoo train'],
    ['parrot', 'Chatty parrot'],
    ['prints', 'Whose footprints?'],
    ['zstamps', 'Zoo passport'],
    ['zgiraffe', 'Feed a giraffe'],
    ['zelephant', 'Elephant shower'],
    ['zlion', 'Roaring lesson'],
    ['zcarousel', 'Carousel'],
    ['zmeerkat', 'Meerkat lookout'],
    ['zpenguin', 'Penguin parade'],
    ['zpanda', 'Copy the red panda'],
    ['zflamingo', 'One-leg contest'],
    ['zcapybara', 'Capybara soak'],
    ['zsnack', 'Snack cart'],
    ...FAMILY_ACTIVITIES,
    ROLL_ABOUT,
  ],

  salon: [
    ['spaday', 'Full spa day'],
    ['spatidy', 'Wash and brush'],
    ['spabath', 'Bubble bath'],
    ['spadry', 'Blow dry'],
    ['spabrush', 'Brush out'],
    ['spanails', 'Nail trim'],
    ['spapaws', 'Paw balm'],
    ['spaears', 'Ear cleaning'],
    ['spatrim', 'Haircut'],
    ['spabows', 'Finishing spritz'],
    COPY_THE_LEADER,
  ],

  vet: [
    ['vettreat', 'Treat what’s wrong'],
    ['vethello', 'Check in at the desk'],
    ['vetweigh', 'Weigh in'],
    ['vetcheck', 'Checkup'],
    ['vetboost', 'Booster and sticker'],
    ['vetteeth', 'Tooth brushing'],
    ['vetxray', 'X-ray peek'],
    ['vethelp', 'Help the doctor'],
    ['vetchart', 'Read my health chart'],
    ['vetquiz', 'Pet care quiz'],
    ['vettroubles', 'Surprise sniffles on or off'],
  ],

  bistro: [
    ['chello', 'Say hello to Toffee'],
    ['stage', 'Open mic'],
    ['flowers', 'Flower cart'],
    ['cstory', 'Story time'],
    ['ctoast', 'Toast biscuits by the fire'],
    ['cdecor', 'Decorate a pupcake'],
    ['ctuck', 'Blanket cuddle'],
    ['corder', 'Order something'],
    ['cfriend', 'Make a new friend'],
    ['cshake', 'Share a milkshake'],
    ['cshift', 'Help behind the counter'],
    ['cparty', 'Cakes for the table'],
    ['cdance', 'Jukebox dance'],
    ['cfoam', 'Milk foam art'],
    ['cballs', 'Ball pit'],
    ['cshelf', 'Climb the cat shelves'],
    ['cnap', 'Nap in the cushions'],
    ['cwall', 'Wall of friends'],
    COPY_THE_LEADER,
  ],
};

/** The same activity goes by another name when there is snow on the ground. */
const WINTER_LABELS = {
  'Roll in grass': 'Roll in snow',
  'Roll about': 'Roll in snow',
  'Leaf pile': 'Snow pile',
};

/** The menu for a place ('room' for anywhere indoors), adjusted for the season. */
export function activityMenuFor(placeKey) {
  const seasonal = placeKey === 'yard' ? SEASONAL_ACTIVITIES[season.index] : [];
  const menu = [...ACTIVITY_MENUS[placeKey], ...seasonal];
  return season.isWinter ? menu.map(([key, label]) => [key, WINTER_LABELS[label] ?? label]) : menu;
}
