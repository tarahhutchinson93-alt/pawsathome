/** Screen-size rules shared by the camera and the panels. All sizes are CSS pixels. */
export const LAYOUT = {
  /** Up to this width, panels sit below the scene. Wider screens put them beside it. */
  stackedPanelsMaxWidth: 620,
  /** Width divided by height. Anything slimmer is treated as an upright phone. */
  narrowAspect: 0.85,
  /** A phone turned sideways: short, but wide enough for a side panel. */
  sidewaysPhone: { maxHeight: 520, minWidth: 560 },
};

export const hasSidePanel = (width) => width > LAYOUT.stackedPanelsMaxWidth;

export const isNarrowScreen = (width, height) => width / height < LAYOUT.narrowAspect;

export const isSidewaysPhone = (width, height) =>
  height <= LAYOUT.sidewaysPhone.maxHeight && width >= LAYOUT.sidewaysPhone.minWidth;
