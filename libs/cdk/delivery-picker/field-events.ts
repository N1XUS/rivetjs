import { directionOf } from "../gestures/index.tsx";
import { radioOf } from "./parts.ts";
import type { DeliveryParts } from "./parts.ts";

const TYPES = ["change", "keydown"];

/** What the radio buttons and the form around them can cause. */
interface FieldActions {
  /** Tells whether somebody may choose right now. */
  canChoose(): boolean;
  /** Chooses the day of a radio button. */
  chooseDay(date: string): void;
  /** Chooses the option of a radio button. */
  chooseOption(option: string): void;
  /** Called after the form around the picker was reset. */
  onReset(): void;
}

/** Turns changes and arrow keys of the radio buttons into choices. The rest of the keys belongs to the browser. */
export function createFieldEvents(root: HTMLElement, parts: DeliveryParts, actions: FieldActions) {
  const { ownerDocument: document } = root;
  let last: Event | undefined;
  let resetting: ReturnType<typeof setTimeout> | undefined;

  /** Finds out whether a field is one of ours, and of which group. */
  const groupOf = (field: EventTarget | null): "day" | "option" | undefined =>
    (["day", "option"] as const).find((group) => parts.all(group).some((label) => radioOf(label) === field));

  /** Chooses what a radio button stands for. */
  const choose = (group: "day" | "option", { value }: HTMLInputElement): void => {
    if (group === "day") actions.chooseDay(value);
    else actions.chooseOption(value);
  };

  /** Goes to the neighbour where everything runs from right to left: browsers take the right arrow for "next" there, too. */
  const onArrow = (group: "day" | "option", radio: HTMLInputElement, event: KeyboardEvent): void => {
    if (!isPlainSideArrow(event) || directionOf(root) > 0) return;
    event.preventDefault();
    const radios = parts
      .all(group)
      .map(radioOf)
      .filter((each) => !each.disabled);
    const step = event.key === "ArrowLeft" ? 1 : -1;
    const next = radios[(radios.indexOf(radio) + step + radios.length) % radios.length];
    if (!next || next === radio) return;
    choose(group, next);
    next.focus();
  };

  /** Takes an event of the picker once, unless the app prevented it. */
  const handle = (event: Event): void => {
    if (event === last) return;
    last = event;
    if (!actions.canChoose() || event.defaultPrevented) return;
    const radio = event.target as HTMLInputElement;
    const group = groupOf(radio);
    if (!group) return;
    if (event.type === "change") choose(group, radio);
    else onArrow(group, radio, event as KeyboardEvent);
  };

  /** Waits until the form has reset its fields, then lets the picker follow. */
  const onReset = (event: Event): void => {
    const { form } = root.querySelector<HTMLInputElement>("input[type=radio]") ?? {};
    if (event.target === form) resetting = setTimeout(actions.onReset);
  };

  for (const type of TYPES) root.addEventListener(type, handle);
  document.addEventListener("reset", onReset);

  return {
    handle,
    /** Stops listening to the fields and to the form around them. */
    destroy(): void {
      clearTimeout(resetting);
      for (const type of TYPES) root.removeEventListener(type, handle);
      document.removeEventListener("reset", onReset);
    },
  };
}

/** Tells whether a key is the left or right arrow, without a key that gives it another meaning. */
const isPlainSideArrow = ({ key, altKey, ctrlKey, metaKey }: KeyboardEvent): boolean =>
  (key === "ArrowLeft" || key === "ArrowRight") && !altKey && !ctrlKey && !metaKey;
