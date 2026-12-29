import type { Gesture } from "../gestures/index.tsx";

/** A place in the window, such as the one of a finger. */
export interface HoldPoint {
  /** Pixels from the left edge of the window. */
  x: number;
  /** Pixels from the top edge of the window. */
  y: number;
}

/** What a host can set for a menu or a fan. Read when it is needed, so getters keep it live. */
export interface HoldMenuOptions {
  /** Keeps people from opening, by finger, mouse and key. */
  isDisabled?: boolean;
  /** Turns off the ticks a phone gives in the hand. */
  isSilent?: boolean;
  /**
   * `true`: the layer is needed soon (the finger rests on the trigger); render it and hand it over with `place`. `false`: it has
   * closed; take it away.
   */
  onRender?: (isNeeded: boolean) => void;
  /** Called when the layer opens, and when it begins to close. */
  onOpenChange?: (isOpen: boolean) => void;
}

/** What a host calls to open, to close and to pass events on. */
export interface HoldController extends Gesture {
  /** Whether the layer is open; `false` from the moment it begins to close. */
  readonly isOpen: boolean;
  /** Takes the layer once it is on the page, `undefined` when it is gone. Before or after `open`. */
  place(layer: HTMLElement | undefined): void;
  /**
   * Opens with the keyboard on the first action. `point`: where the finger would be, the middle of the trigger if left out. `opener`
   * gets the focus back; left out, what had it inside of the trigger, or the trigger.
   */
  open(point?: HoldPoint, opener?: HTMLElement): void;
  /** Closes without an action and gives the focus back. */
  close(): void;
  /**
   * Runs an action: closes, then `run`. With `isDismissing` the lifted element disappears first, then `run` removes the trigger from
   * the data. A trigger that is still there after that comes back.
   */
  act(item: HTMLElement, run: () => void, options?: ActOptions): void;
  /**
   * A click on the trigger. Pass it on when a click has no other meaning: keyboards and screen readers open the menu with it. For a click
   * on another button pass that as `opener`: it gets the focus back.
   */
  click(event: MouseEvent, opener?: HTMLElement): void;
  /** Takes a `keydown` on the trigger: the context menu key and Shift + F10 open. */
  key(event: KeyboardEvent): void;
  /** Takes a `contextmenu` on the trigger, and opens in place of the menu of the browser. */
  menu(event: MouseEvent): void;
}

/** How an action ends, beyond closing the layer. */
export interface ActOptions {
  /** The action takes the trigger away, so the lifted element disappears before it runs. */
  isDismissing?: boolean;
}

/** The elements of one opening, found when the layer is shown. */
export interface HoldParts {
  /** The element that is held. */
  trigger: HTMLElement;
  /** Everything we draw on top of the page. */
  layer: HTMLElement;
  /** The element with `role=menu` around the actions. */
  menu: HTMLElement;
  /** All actions in the order of the page, also those that are off. */
  items: HTMLElement[];
  /** Marks the action a finger would choose now, `undefined` for none. */
  mark(item: HTMLElement | undefined): void;
}

/** How a menu or a fan looks and moves. One look serves one opening after another. */
export interface HoldLook {
  /** Milliseconds a finger has to rest before it opens. */
  delay: number;
  /** The finger landed, or the layer came while it rests. */
  onPress?(point: HoldPoint, layer: HTMLElement | undefined): void;
  /** The finger left before the hold, or the hold is over. */
  onRelease?(): void;
  /** Puts everything into place and starts the way in. */
  show(parts: HoldParts, point: HoldPoint): void;
  /** The finger moves while the layer is open. Marks the action under it. */
  move(parts: HoldParts, point: HoldPoint, from: HoldPoint): void;
  /** Another action is marked now, or none. */
  onMark?(item: HTMLElement | undefined): void;
  /** The finger left without an action. `true`: close. */
  letGo(parts: HoldParts, hasMoved: boolean): boolean;
  /** Everything goes back to where it came from. Calls `done` at rest. */
  hide(parts: HoldParts, picked: HTMLElement | undefined, done: () => void): void;
  /** Lets the lifted element disappear, before the app removes the trigger. */
  dismiss?(parts: HoldParts): Promise<void>;
  /** The trigger is still there after a dismissal. */
  comeBack?(parts: HoldParts): void;
  /** Stops at once and leaves nothing behind. */
  reset(): void;
}
