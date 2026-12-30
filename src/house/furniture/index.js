/** Registers every newer piece of furniture. Add a file per theme and list it here. */
import { BEDROOM_STYLES } from './bedroom-styles.js';
import { BEDROOM_FURNITURE } from './bedroom.js';
import { COZY_FURNITURE } from './cozy-corners.js';
import { defineFurniture } from './define-furniture.js';
import { KEEPSAKE_FURNITURE } from './keepsake-shelf.js';
import { KITCHEN_AND_CAFE_EXTRAS } from './kitchen-and-cafe-extras.js';
import { KITCHEN_FURNITURE } from './kitchen.js';
import { LIVING_ROOM_STYLES } from './living-room-styles.js';
import { LIVING_ROOM_FURNITURE } from './living-room.js';
import { PATIO_FURNITURE } from './patio.js';
import { PET_CAFE_FURNITURE } from './pet-cafe.js';
import { PLAYFUL_FURNITURE } from './playful-pieces.js';
import { PLAYROOM_FURNITURE } from './playroom.js';
import { READING_DEN_FURNITURE } from './reading-den.js';
import { SUNROOM_FURNITURE } from './sunroom.js';
import { updateHome } from '../room-builder.js';
import { clock } from '../../state/clock.js';
import { roomState } from '../../state/room-state.js';

export const ROOM_FURNITURE = [
  ...KEEPSAKE_FURNITURE,
  ...PATIO_FURNITURE,
  ...LIVING_ROOM_STYLES,
  ...BEDROOM_STYLES,
  ...LIVING_ROOM_FURNITURE,
  ...BEDROOM_FURNITURE,
  ...PLAYROOM_FURNITURE,
  ...KITCHEN_FURNITURE,
  ...SUNROOM_FURNITURE,
  ...READING_DEN_FURNITURE,
  ...PET_CAFE_FURNITURE,
  ...COZY_FURNITURE,
  ...PLAYFUL_FURNITURE,
  ...KITCHEN_AND_CAFE_EXTRAS,
];

export function setup() {
  ROOM_FURNITURE.forEach(defineFurniture);
  updateHome.extend(
    (base) =>
      function animateFurniture(dt) {
        base(dt);
        for (const item of roomState.items) {
          item.F.animate?.(item.o.userData, dt, clock.now);
        }
      },
  );
}
