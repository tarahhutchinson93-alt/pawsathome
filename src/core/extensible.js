/**
 * Extension points: the one sanctioned way for a feature to change what another feature does.
 *
 * A function made with `extensible()` is called like any other function. A later feature can wrap it:
 *
 *     updateCamera.extend((base) => function (dt, snap) {
 *       base(dt, snap);
 *       drawNameLabels(dt);
 *     });
 *
 * `base` is whatever the function did before, so several features can stack without knowing each other.
 */
export function extensible(implementation) {
  let current = implementation;
  function extensionPoint(...args) {
    return current.apply(this, args);
  }
  extensionPoint.extend = (wrap) => {
    current = wrap(current);
  };
  /** The behaviour as it stands right now, unaffected by later extensions. */
  extensionPoint.current = () => current;
  return extensionPoint;
}

/** The same idea for a method on an object or prototype. */
export function extendMethod(target, name, wrap) {
  target[name] = wrap(target[name]);
}
