/** Distances are in meters, angles in radians. */
export const BOWLS = {
  defaultSpots: { food: [-1.75, 1.15], water: [-2.43, 1.15] },
  radius: 0.27,
  /** The space pets walk around. */
  width: 0.42,
  depth: 0.3,
  minGap: 0.58,
  roomFrontZ: 2.75,
  doorway: { depth: 0.95, fromZ: 0.85, toZ: 2.6 },
  /** Ways to stand at a bowl, best first. Zero faces the player. */
  approachAngles: [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.5, -2.5, Math.PI],
  elbowRoom: 0.36,
  edgeSlack: 0.12,
  markerHeight: 0.04,
  carryHeight: 0.14,
  /** Moving the pointer less than this many pixels still counts as a tap. */
  dragThreshold: 8,
  /** When zoomed out, a touch this close to a bowl picks it up. */
  touchRadius: 0.5,
};
