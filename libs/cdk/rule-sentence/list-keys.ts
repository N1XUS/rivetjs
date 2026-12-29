import { clamp } from "../gestures/index.tsx";
import type { RuleParts } from "./parts.ts";

/** Letters that come faster than this belong to one word, in milliseconds. */
const TYPING = 700;

/** What the keys of a sentence do. */
interface ListActions {
  /** Takes the option the focus is on. */
  choose(option: HTMLElement): void;
  /** Closes the list and gives the focus back to its slot. */
  close(): void;
}

/** The option an arrow, Home or End goes to. */
const placeOf = (key: string, index: number, count: number, isRtl: boolean): number | undefined => {
  const steps: Record<string, number> = {
    ArrowDown: index + 1,
    ArrowUp: index - 1,
    [isRtl ? "ArrowLeft" : "ArrowRight"]: index + 1,
    [isRtl ? "ArrowRight" : "ArrowLeft"]: index - 1,
    Home: 0,
    End: count - 1,
  };
  const next = steps[key];
  return next === undefined ? undefined : clamp(next, 0, count - 1);
};

/** What typing finds an option by. */
const nameOf = (option: HTMLElement): string =>
  (option.getAttribute("data-text") ?? option.textContent ?? "").trim().toLocaleLowerCase();

/** Handles the keys on the slots and in the open list. Returns what takes a `keydown`. */
export function createListKeys(parts: RuleParts, actions: ListActions): (event: KeyboardEvent) => void {
  let typed = "";
  let typedAt = 0;

  /** Whether a name is still being typed, so that a space belongs to it. */
  const isTyping = (event: KeyboardEvent): boolean => typed !== "" && event.timeStamp - typedAt <= TYPING;

  /** Goes to the option whose name begins with what was typed. */
  const type = (event: KeyboardEvent, items: HTMLElement[], index: number): void => {
    typed = isTyping(event) ? typed + event.key : event.key;
    typedAt = event.timeStamp;
    const start = typed.toLocaleLowerCase();
    const next = index + (typed.length > 1 ? 0 : 1);
    [...items.slice(next), ...items].find((item) => nameOf(item).startsWith(start))?.focus();
  };

  /** A key on an option of the open list. */
  const onOption = (event: KeyboardEvent, items: HTMLElement[], index: number): void => {
    const isRtl = getComputedStyle(parts.find("options")!).direction === "rtl";
    const place = placeOf(event.key, index, items.length, isRtl);
    const isChoice = event.key === "Enter" || (event.key === " " && !isTyping(event));
    if (place === undefined && !isChoice && event.key.length !== 1) return;
    event.preventDefault();
    if (place !== undefined) items[place]!.focus();
    else if (!isChoice) type(event, items, index);
    else if (!event.repeat) actions.choose(items[index]!);
  };

  /** Opens a slot with the arrow down. Tells whether the key was for a slot. */
  const onSlot = (event: KeyboardEvent, target: HTMLElement): boolean => {
    const slot = target.closest?.<HTMLElement>("[data-rule-slot]");
    if (!slot || event.key !== "ArrowDown") return false;
    event.preventDefault();
    if (slot.getAttribute("aria-expanded") !== "true") slot.click();
    return true;
  };

  return (event) => {
    const target = event.target as HTMLElement;
    if (onSlot(event, target)) return;
    if (event.key === "Escape" && parts.openSlot() !== null) {
      event.preventDefault();
      event.stopPropagation();
      return actions.close();
    }
    const list = parts.find("options");
    if (!list?.contains(target)) return;
    // From the list on, the way goes on at the slot.
    if (event.key === "Tab" && list.getAttribute("role") === "listbox") return actions.close();
    const items = parts.options(list);
    const index = items.indexOf(target);
    if (index >= 0 && !event.ctrlKey && !event.metaKey && !event.altKey) onOption(event, items, index);
  };
}
