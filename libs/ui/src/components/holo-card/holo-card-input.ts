/** The event as Safari on iOS has it, where the page must ask before it gets readings. */
type AskingOrientationEvent = typeof DeviceOrientationEvent & {
  /** Shows the question of the system. Works only inside of a tap. */
  requestPermission?: () => Promise<string>;
};

let permission: Promise<boolean> | undefined;

/** Whether the page may read the sensor. Asks once per page, also after a refusal. Call it inside of the tap. */
export function requestHoloOrientation(): Promise<boolean> {
  return (permission ??= askForOrientation());
}

/** Asks the system where that is needed. Everywhere else the answer is yes. */
function askForOrientation(): Promise<boolean> {
  const orientation = window.DeviceOrientationEvent as AskingOrientationEvent | undefined;
  if (!orientation?.requestPermission) return Promise.resolve(true);
  try {
    return orientation.requestPermission().then(
      (answer) => answer === "granted",
      () => false,
    );
  } catch {
    return Promise.resolve(false);
  }
}

/** Whether a tap may start the sensor: on a device without hover, and only when motion is welcome. */
export function isHoloTouchTap(event: PointerEvent): boolean {
  const isTouch = event.pointerType === "touch" || event.pointerType === "pen";
  return (
    (isTouch || window.matchMedia("(hover: none)").matches) &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
