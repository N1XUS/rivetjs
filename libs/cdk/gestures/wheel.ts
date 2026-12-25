// A wheel or a trackpad that pulls. What a turn of the wheel does is decided once, when it begins, by what it begins on: a scrolled
// list scrolls, also when it arrives at its top on the way; a list that is at its top pulls.

export interface WheelPullOptions {
  /** Everything between the pointer and the scroll container is at its top, and a pull is welcome. Asked when a turn begins. */
  canPull(event: WheelEvent): boolean;
  /** How far it is pulled, in pixels of a finger. A notch of a mouse wheel is one step: let a spring go there. */
  onPull(way: number, isStep: boolean): void;
  /** The fingers left, or the wheel stopped. */
  onEnd(): void;
}

/** A turn is over after this pause, in ms. Notches of one turn follow each other faster. */
const PAUSE = 400;
/** A pull ends this long after its last event. Notches need more. */
const QUIET = 140;
const QUIET_STEP = 320;
/** The way of one notch, whatever number the system gives it, and the share of a trackpad's way. */
const NOTCH = 34;
const SHARE = 0.45;

/** Pixels, also where the browser counts lines or pages. */
export const wheelPixels = (event: WheelEvent): number =>
  event.deltaMode === 1 ? event.deltaY * 32 : event.deltaMode === 2 ? event.deltaY * innerHeight : event.deltaY;

/** A notch of a mouse wheel: far at once, and alone. A trackpad sends an event per frame. */
export const isWheelStep = (event: WheelEvent, gap: number): boolean => Math.abs(wheelPixels(event)) >= 40 && gap > 50;

export function attachWheelPull(element: HTMLElement, options: WheelPullOptions): () => void {
  let owner: "scroll" | "pull" | "over" = "over";
  let last = -PAUSE;
  let way = 0;
  let peak = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const end = (next: typeof owner): void => {
    clearTimeout(timer);
    if (owner !== "pull") return;
    owner = next;
    options.onEnd();
  };
  const wheel = (event: WheelEvent): void => {
    // Zoom, and sideways.
    if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const down = wheelPixels(event);
    const gap = event.timeStamp - last;
    last = event.timeStamp;
    if (gap > PAUSE) {
      end("over");
      owner = down < 0 && options.canPull(event) ? "pull" : "scroll";
      way = peak = 0;
    }
    if (owner === "scroll" || event.defaultPrevented) return;
    if (owner === "over") {
      // What is left of the momentum after the pull. The other way is a scroll again.
      if (down < 0) event.preventDefault();
      else owner = "scroll";
      return;
    }
    const isStep = isWheelStep(event, gap);
    way -= isStep ? Math.sign(down) * NOTCH : down * SHARE;
    if (way <= 0) return end("scroll");
    event.preventDefault();
    options.onPull(way, isStep);
    peak = Math.max(peak, Math.abs(down));
    // The fingers have left the trackpad: only momentum gets weaker like this.
    if (!isStep && peak > 12 && Math.abs(down) < peak * 0.5) return end("over");
    clearTimeout(timer);
    timer = setTimeout(end, isStep ? QUIET_STEP : QUIET, "over");
  };
  element.addEventListener("wheel", wheel, { passive: false });
  return () => {
    clearTimeout(timer);
    element.removeEventListener("wheel", wheel);
  };
}
