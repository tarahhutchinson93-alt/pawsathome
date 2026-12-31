/** Busy café: remember what each guest ordered and put it on the tray in the same order. */
import { GAME_LEVELS, RESULT_AFTER } from '../config/game-levels.js';
import { loseGame, setGameBody, setGameMessage, setGameMood, shuffle, winGame } from './arcade.js';
import { buttonBar, hintButton } from './brain-teasers.js';
import { afterMoment } from './game-canvas.js';
import { sound } from '../audio/sound-effects.js';
import { CAFE_MENU, CAFE_REGULARS } from '../config/cafe.js';
import { pick } from '../core/helpers.js';
import { puzzle } from '../state/puzzle.js';
import { createElement } from '../ui/hud.js';
import { svgIcon } from '../ui/icons.js';

const KEY = 'orders';
const GUESTS = 3;
const HEARTS = 3;
const MILLISECONDS = 1000;
const LOOKS = {
  cup: '<path d="M5 8h11v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10h2a2.500 2.500 0 0 1 0 5h-2M8 5V3M12 5V3"/>',
  glass: '<path d="M7 5h10l-1.500 15h-7zM7.600 11h8.800M13 5l2-3"/>',
  cake: '<path d="M6 12h12l-2 8H8zM5 12a4 4 0 0 1 4-5 3.500 3.500 0 0 1 6 0 4 4 0 0 1 4 5z"/>',
  bowl: '<path d="M3 11h18a9 8 0 0 1-18 0zM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4"/>',
  stack: '<path d="M4 17h16v3H4zM4 12.500h16M4 8.500h16v4H4z"/>',
  plate: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/>',
};

function menuCard({ name, look, color }) {
  const card = createElement('span');
  card.className = 'order';
  const picture = createElement('i');
  picture.innerHTML = svgIcon(LOOKS[look] ?? LOOKS.plate);
  picture.style.background = color;
  card.append(picture, createElement('b', name));
  return card;
}

export function busyCafe(level) {
  const { length, choices: choiceCount, lookSeconds } = GAME_LEVELS.orders(level);
  const choices = shuffle([...CAFE_MENU]).slice(0, choiceCount);
  const guests = shuffle([...CAFE_REGULARS]).slice(0, GUESTS);
  let guest = 0;
  let hearts = HEARTS;
  let order = [];
  let served = 0;
  let isLooking = false;
  let isOver = false;
  let timer = 0;
  const ticket = createElement('div');
  const shelf = createElement('div');
  ticket.className = 'orders';
  shelf.className = 'orders shelf';

  const drawTicket = () => {
    ticket.replaceChildren(
      ...order.map((item, i) => {
        if (isLooking || i < served) return menuCard(item);
        const blank = createElement('span', String(i + 1));
        blank.className = 'order blank';
        return blank;
      }),
    );
  };

  const guestName = () => guests[guest].name;
  const setShelf = (isOpen) => {
    for (const button of shelf.children) button.disabled = !isOpen;
  };

  const hide = () => {
    clearTimeout(timer);
    isLooking = false;
    drawTicket();
    setShelf(true);
    setGameMessage(
      `What did ${guestName()} want? In the same order. ${hearts} ${hearts === 1 ? 'heart' : 'hearts'} left.`,
    );
  };

  const show = (seconds) => {
    isLooking = true;
    drawTicket();
    setShelf(false);
    clearTimeout(timer);
    timer = afterMoment(KEY, seconds * MILLISECONDS, hide);
  };

  const takeOrder = () => {
    served = 0;
    order = Array.from({ length }, () => pick(choices));
    setGameMessage(`Guest ${guest + 1} of ${GUESTS}: ${guestName()} orders. Remember it!`);
    show(lookSeconds);
  };

  const serve = (item) => {
    if (isLooking || isOver) return;
    if (order[served] !== item) {
      hearts--;
      sound.tone(240, 160, 0.14, 'triangle', 0.1);
      setGameMood('oops');
      if (!hearts) {
        isOver = true;
        served = length;
        drawTicket();
        afterMoment(KEY, RESULT_AFTER.muchLater, () =>
          loseGame(KEY, 'The kitchen lost track. Take a breath and open again!'),
        );
        return;
      }
      setGameMessage(`Not that one. ${hearts} ${hearts === 1 ? 'heart' : 'hearts'} left.`);
      return;
    }
    served++;
    sound.pop();
    drawTicket();
    if (served < length) return;
    sound.coin();
    setGameMood('yay');
    guest++;
    setShelf(false);
    if (guest === GUESTS) {
      isOver = true;
      afterMoment(KEY, RESULT_AFTER.soon, () => winGame(KEY, 'Three happy guests, and not a crumb left!'));
    } else afterMoment(KEY, RESULT_AFTER.later, takeOrder);
  };

  shelf.append(
    ...choices.map((item) => {
      const button = createElement('button', null, () => serve(item));
      button.append(menuCard(item));
      button.setAttribute('aria-label', item.name);
      return button;
    }),
  );
  puzzle.state = {
    serve,
    hide,
    next: () => (isLooking ? null : order[served]),
    end: () => clearTimeout(timer),
  };
  takeOrder();
  setGameBody(
    ticket,
    shelf,
    buttonBar(
      hintButton(() => {
        if (isLooking || isOver) return false;
        setGameMessage('One more look at the ticket.');
        show(lookSeconds / 2);
        return true;
      }),
    ),
  );
}
