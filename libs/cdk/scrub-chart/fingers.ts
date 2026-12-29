import { claimTouch, controlIn, isSideways } from "../gestures/index.tsx";

/** A finger that rests this long reads, also without moving. Shorter, and a scroll over the chart would flash. */
const REST = 150;
/** A finger that moved this far, in pixels, has decided to read or to scroll. */
const THRESHOLD = 6;

/** A finger on the plot, or the mouse with its button down. */
interface Finger {
  /** Where it is now, from the left of the window. */
  x: number;
  /** Where it is now, from the top of the window. */
  y: number;
  /** Where it went down, from the left. A mouse compares with it. */
  fromX: number;
  /** Where it went down, from the top of the window. */
  fromY: number;
}

/** What fingers and the button of a mouse can cause. */
interface FingerActions {
  /** Tells whether there is anything to read. */
  hasPoints(): boolean;
  /** Moves the focus to the range input: the keys go on from here. */
  takeFocus(): void;
  /** It is decided that this press reads and does not scroll. */
  begin(): void;
  /** Reads at one place of the window, or compares it with another one. */
  read(x: number, otherX: number | undefined, isMouse: boolean): void;
  /** The last finger left, or the button of the mouse was let go. */
  end(event: PointerEvent): void;
}

/** Decides whether a press reads or scrolls, and follows up to two fingers while it reads. */
export function createFingers(plot: HTMLElement, actions: FingerActions) {
  const view = plot.ownerDocument.defaultView!;
  const fingers = new Map<number, Finger>();
  /** Whether the last press was one of a mouse. */
  let isMouse = false;
  let isReading = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** The last press: the page and the plot may both hand it over. */
  let seen: PointerEvent | undefined;

  /** Follows the fingers all over the window while one is down. */
  function listen(isOn: boolean): void {
    const change = isOn ? "addEventListener" : "removeEventListener";
    view[change]("pointermove", move as EventListener);
    view[change]("pointerup", up as EventListener);
    view[change]("pointercancel", up as EventListener);
  }

  /** Forgets a finger. After the last one nothing is read any more. */
  function drop(id: number): void {
    if (!fingers.delete(id) || fingers.size) return;
    clearTimeout(timer);
    listen(false);
    isReading = false;
  }

  /** Reads where the fingers are. A mouse compares with the place its button went down. */
  function read(): void {
    const [first, second] = fingers.values();
    if (!isReading || !first) return;
    actions.read(first.x, second?.x ?? (isMouse ? first.fromX : undefined), isMouse);
  }

  /** The press reads from here on, and the page does not scroll with it. */
  function begin(): void {
    clearTimeout(timer);
    isReading = true;
    actions.begin();
    read();
  }

  /** Takes a finger or the button of a mouse, unless a control in the plot was pressed. */
  function press(event: PointerEvent): void {
    if (event === seen) return;
    seen = event;
    // A first finger: whatever is still counted was lost.
    if (event.isPrimary) dropAll();
    if (event.button !== 0 || fingers.size === 2 || !actions.hasPoints()) return;
    // The handler of the page may sit further out than the plot.
    if (!plot.contains(event.target as Node) || controlIn(event.target, plot)) return;

    if (!fingers.size) listen(true);
    const { clientX: x, clientY: y } = event;
    fingers.set(event.pointerId, { x, y, fromX: x, fromY: y });
    isMouse = event.pointerType === "mouse";
    if (isMouse) {
      // Or the browser would select the text around the chart.
      event.preventDefault();
      actions.takeFocus();
    }
    if (isReading) read();
    else if (isMouse || fingers.size === 2) begin();
    else timer = setTimeout(begin, restOf(event));
  }

  /** Reads on, or finds out whether this finger wants to read or to scroll. */
  function move(event: PointerEvent): void {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    finger.x = event.clientX;
    finger.y = event.clientY;
    if (isReading) return read();

    const [dx, dy] = [finger.x - finger.fromX, finger.y - finger.fromY];
    if (Math.hypot(dx, dy) < THRESHOLD) return;
    if (isSideways(dx, dy)) begin();
    else drop(event.pointerId);
  }

  /** Goes on with the finger that is left, or ends the reading. */
  function up(event: PointerEvent): void {
    if (!fingers.has(event.pointerId)) return;
    const wasReading = isReading;
    drop(event.pointerId);
    if (!wasReading) return;
    if (fingers.size) read();
    else actions.end(event);
  }

  /** Forgets all fingers, as if they had never been down. */
  function dropAll(): void {
    for (const id of [...fingers.keys()]) drop(id);
  }

  /** Keeps the system menu of a long touch away. */
  function preventMenu(event: Event): void {
    if (fingers.size && !isMouse) event.preventDefault();
  }

  const release = claimTouch(plot, (dx, dy, event) => {
    if (!fingers.size) return false;
    const isDecided = isReading || event.touches.length > 1;
    return isDecided || (Math.hypot(dx, dy) >= THRESHOLD && isSideways(dx, dy));
  });
  plot.addEventListener("pointerdown", press);
  plot.addEventListener("contextmenu", preventMenu);

  return {
    press,
    dropAll,
    /** Tells whether a finger or the button of the mouse is down. */
    isDown: (): boolean => fingers.size > 0,
    /** Forgets all fingers and stops listening. */
    destroy(): void {
      dropAll();
      release();
      plot.removeEventListener("pointerdown", press);
      plot.removeEventListener("contextmenu", preventMenu);
    },
  };
}

/** How long a finger still has to rest: one that woke the page up has been down for a while. */
const restOf = ({ timeStamp }: PointerEvent): number =>
  Math.max(0, REST - Math.max(0, performance.now() - timeStamp) || 0);
