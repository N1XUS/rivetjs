import type { HoldController, HoldMenuOptions, HoldPoint } from "./types.ts";

/** What the events of the trigger can ask for. */
interface TriggerEventsHost {
  /** The options of the host, read with every event. */
  options: HoldMenuOptions;
  /** Opens the layer at a point; `withKeyboard` puts the focus on the first action. */
  openAt: (point: HoldPoint, withKeyboard: boolean, opener?: HTMLElement) => void;
  /** Whether a finger or a mouse button is down on the trigger. */
  isPressed: () => boolean;
  /** Gives up a hold that is being counted. */
  cancelHold: () => void;
}

/** The ways to open that are no hold: a click, the keys, a right click, and a call of the app. */
type TriggerEvents = Pick<HoldController, "open" | "click" | "key" | "menu">;

/** Turns the events of the trigger into openings. */
export function createTriggerEvents(trigger: HTMLElement, host: TriggerEventsHost): TriggerEvents {
  const { openAt } = host;
  const events: TriggerEvents = {
    open: (point, opener) => openAt(point ?? middleOf(trigger), true, opener),
    click(event, opener) {
      if (event.defaultPrevented) return;
      // Keyboards and screen readers click without a place.
      if (event.detail === 0) openAt(middleOf(trigger), true, opener);
      else openAt(placeOf(event), false, opener);
    },
    key(event) {
      if (event.key !== "ContextMenu" && !(event.key === "F10" && event.shiftKey)) return;
      event.preventDefault();
      openAt(middleOf(trigger), true);
    },
    menu(event) {
      if (host.options.isDisabled) return;
      event.preventDefault();
      // The system's own long press, while ours counts. Control and click on a Mac is a right click.
      if (host.isPressed() && !event.ctrlKey) return;
      host.cancelHold();
      if (event.button === 2 || event.ctrlKey) openAt(placeOf(event), false);
      else openAt(middleOf(trigger), true);
    },
  };
  return events;
}

/** Where an event happened, in the window. */
export const placeOf = (event: MouseEvent): HoldPoint => ({ x: event.clientX, y: event.clientY });

/** The middle of an element, for openings without a finger. */
const middleOf = (element: HTMLElement): HoldPoint => {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};
