import { focusItem, isUsable, nameOf } from "./actions.ts";

/** Letters typed within this many milliseconds make one word. */
const TYPING_PAUSE = 600;

/** What the keys need to know and to do. */
interface MenuKeysHost {
  /** The actions of the open layer, `undefined` while nothing is open. */
  items: () => HTMLElement[] | undefined;
  /** Called with every key, before it does anything: a keyboard is in use. */
  onUse: () => void;
  /** Closes the layer and gives the focus back. */
  close: () => void;
}

/** The keyboard inside an open layer. */
export interface MenuKeys {
  /** Takes a `keydown` of the page while the layer is open. */
  press: (event: KeyboardEvent) => void;
  /** Forgets the letters typed so far. */
  destroy: () => void;
}

/** Moves between the actions by arrows, by Home and End, and by the first letters of a name. */
export function createMenuKeys(page: Document, host: MenuKeysHost): MenuKeys {
  let typed = "";
  let typing: ReturnType<typeof setTimeout> | undefined;

  /** Focuses the next action whose name starts with the letters typed so far. */
  const findByName = (letter: string, items: HTMLElement[], at: number): void => {
    clearTimeout(typing);
    typed += letter.toLowerCase();
    typing = setTimeout(() => (typed = ""), TYPING_PAUSE);
    // The first letter looks further on, the next ones may stay where the first one led.
    const start = typed.length > 1 ? Math.max(0, at) : at + 1;
    const found = [...items.slice(start), ...items.slice(0, start)].find((item) =>
      nameOf(item).toLowerCase().startsWith(typed),
    );
    if (found) focusItem(found);
  };

  /** Does what the key asks for. `false`: the key has no meaning here. */
  const answer = (event: KeyboardEvent, items: HTMLElement[]): boolean => {
    const at = items.indexOf(page.activeElement as HTMLElement);
    const next = placeFor(event.key, at, items.length);
    if (next !== undefined) focusItem(items[next]);
    // A menu is one stop: Tab leaves it.
    else if (event.key === "Escape" || event.key === "Tab") host.close();
    // A button does it by itself, a link knows Enter only.
    else if (event.key === " " && at >= 0 && items[at]!.localName !== "button") items[at]!.click();
    else if (isLetter(event)) findByName(event.key, items, at);
    else return false;
    return true;
  };

  const keys: MenuKeys = {
    press(event) {
      const items = host.items();
      if (!items) return;
      host.onUse();
      if (!answer(event, items.filter(isUsable))) return;
      event.preventDefault();
      event.stopPropagation();
    },
    destroy: () => clearTimeout(typing),
  };
  return keys;
}

/** The place a key moves to, from place `at` of `count`. `undefined`: no key that moves. */
const placeFor = (key: string, at: number, count: number): number | undefined => {
  switch (key) {
    case "ArrowDown":
    case "ArrowRight":
      return (at + 1) % count;
    case "ArrowUp":
    case "ArrowLeft":
      return at < 0 ? count - 1 : (at - 1 + count) % count;
    case "Home":
    case "PageUp":
      return 0;
    case "End":
    case "PageDown":
      return count - 1;
    default:
      return undefined;
  }
};

/** Whether a key types a letter, and is no shortcut of the browser. */
const isLetter = (event: KeyboardEvent): boolean =>
  event.key.length === 1 && event.key !== " " && !event.metaKey && !event.ctrlKey && !event.altKey;
