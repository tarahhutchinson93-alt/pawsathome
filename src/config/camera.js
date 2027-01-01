/**
 * Camera framing. Distances and heights are in meters, angles in radians,
 * and `shift` values are a share of the screen height.
 */
export const CAMERA = {
  followRate: 3.2,
  maxPanelOrbit: 0.75,
  /** Scale times leg height of a middle-sized pet. Framing adapts around it. */
  referencePetHeight: 0.5,

  start: { targetY: 0.55, targetZ: 0.55, distance: 5.1, height: 1.55 },

  adopt: {
    petSize: { min: 0.3, max: 1.15 },
    targetY: { base: 0.06, perSize: 0.47 },
    targetZ: 1,
    distance: {
      narrow: 3.8,
      mix: 3.6,
      normal: 3.1,
      narrowMix: 4.6,
      sidePanel: 3.6,
      stacked: 4.7,
      sideways: 3.4,
    },
    distanceBySize: [0.62, 1.03],
    height: 0.75,
    heightBySize: [0.7, 1],
    shift: { normal: 0.13, mix: 0.17, narrowMix: 0.24, stacked: 0.27 },
  },

  closet: {
    targetX: { narrow: 1.75, normal: 1.95 },
    targetY: 0.62,
    targetZ: -0.35,
    distance: { normal: 3.5, stacked: 4.9 },
    height: 0.85,
    orbitGain: 1.6,
    startAngle: 0.02,
    stackedShift: 0.3,
  },

  decorate: {
    targetZ: { perRoomDepth: 0.35, offset: 0.4 },
    distance: 7.4,
    distancePerExtraWidth: 1.1,
    smallestRoomHalfWidth: 5.2,
    height: 6.6,
    stackedShift: 0.3,
    stackedDistance: 1.3,
    /** Pinch, scroll or the See all button: from normal up to the whole room, seen from above. */
    zoom: { closest: 0.55, wholeRoom: 2.2 },
    wholeRoom: { sideMargin: 0.9, depthMargin: 1.6, heightRatio: 1.5, frontZ: 2.9, panelShare: 0.17 },
    walls: { targetY: 2.15, height: 1.1, sidePanel: 8.2, stacked: 10.5, distancePerExtraWidth: 0.8 },
  },

  gardenEditor: {
    panLimit: 7,
    panPerOrbit: 5,
    targetY: 0.5,
    targetZ: -1.6,
    distance: { sidePanel: 10, stacked: 14 },
    height: 3.3,
    stackedShift: 0.3,
  },

  puzzle: {
    targetY: 0.6,
    targetZ: 0.9,
    height: 0.9,
    distance: { panel: 4.2, scene: 5.6 },
    shift: { tall: 0.36, normal: 0.31 },
    /** Puzzles played on the floor of the scene itself. */
    floor: {
      narrow: { zoomOut: 1.22, heightRatio: 0.72, targetZ: 0.1, targetY: 0.35, shift: -0.09 },
      wide: { zoomOut: 1, heightRatio: 0.56, targetZ: 0.3, targetY: 0.2, shift: -0.03 },
    },
  },

  outings: {
    hike: { raise: 0.5, heightRatio: 0.62 },
    farm: { raise: 0.22, heightRatio: 0.86 },
    zoo: { raise: 0.45, heightRatio: 0.74 },
    bistro: { raise: 0.25, heightRatio: 0.85 },
    salon: { raise: 0.3, heightRatio: 0.88 },
    vet: { raise: 0.3, heightRatio: 0.88 },
  },
  narrowDistance: 1.22,
};
