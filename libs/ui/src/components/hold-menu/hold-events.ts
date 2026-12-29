import type { HoldContextValue } from "./context.ts";

/** A click on a button of ours, with that button as `currentTarget`. */
export type ButtonClick = MouseEvent & {
  /** The button itself, also when an icon in it was hit. */
  currentTarget: HTMLButtonElement;
};

/** The app's handler runs first. An event that was stopped before it, as on a page that starts with this very event, still counts. */
export const appAllows = (handler: unknown, event: Event): boolean => {
  const wasStopped = event.defaultPrevented;
  if (typeof handler === "function") handler(event);
  return wasStopped || !event.defaultPrevented;
};

/** The handlers of the app for the events we need too, live. */
interface AppHandlers {
  /** Runs before a hold begins, and cannot stop it. */
  onPointerDown?: unknown;
  /** Runs before a right click opens. `preventDefault()` keeps ours from running. */
  onContextMenu?: unknown;
  /** Runs before a key opens. `preventDefault()` keeps ours from running. */
  onKeyDown?: unknown;
}

/** What the trigger and the area do with their events. */
interface HoldEvents {
  /** Takes a `pointerdown`, with which every hold begins. */
  press: (event: PointerEvent) => void;
  /** Takes a `contextmenu`: a right click, or the long press of the system. */
  menu: (event: MouseEvent) => void;
  /** Takes a `keydown`: the context menu key, or Shift and F10. */
  key: (event: KeyboardEvent) => void;
}

/** Lets the app go first, then passes the events of a trigger on to the behaviour. */
export const holdEvents = (context: HoldContextValue, app: AppHandlers): HoldEvents => {
  const events: HoldEvents = {
    press(event) {
      if (typeof app.onPointerDown === "function") app.onPointerDown(event);
      context.hold()?.press(event);
    },
    menu(event) {
      if (appAllows(app.onContextMenu, event)) context.hold()?.menu(event);
    },
    key(event) {
      if (appAllows(app.onKeyDown, event)) context.hold()?.key(event);
    },
  };
  return events;
};
