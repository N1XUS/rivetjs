import { moveFocus, tick } from "../gestures/index.tsx";
import { createFlights } from "./flights.ts";
import { createListKeys } from "./list-keys.ts";
import { createParts, partIn, wordsIn, type RuleParts } from "./parts.ts";
import type { Chosen } from "./snapshot.ts";
import { createTryOut } from "./try-out.ts";
import type { RuleSentenceController, RuleSentenceOptions } from "./types.ts";
import { playUpdate } from "./update.ts";

const controllers = new WeakMap<HTMLElement, RuleSentenceController>();

/** Whether a press is neither on the open list, nor on a slot, nor on something the open control has put elsewhere. */
const isOutside = (event: Event, root: HTMLElement, parts: RuleParts): boolean => {
  const target = event.target as Element | null;
  const list = parts.find("options");
  if (!list || (target && (list.contains(target) || target.closest?.("[data-rule-slot]")))) return false;
  // The list of a Select, the days of a DatePicker: they lie elsewhere on the page.
  const elsewhere = target?.closest?.("[data-rivet-portal]");
  return !elsewhere || elsewhere.contains(root) || list.getAttribute("role") === "listbox";
};

/** Motion, keys and the try-out of a sentence with slots. What the sentence says is the app's. Its parts are listed in CLAUDE.md. */
export function attachRuleSentence(root: HTMLElement, options: RuleSentenceOptions): RuleSentenceController {
  const existing = controllers.get(root);
  if (existing) return existing;

  const parts = createParts(root);
  const flights = createFlights(parts);
  const tryOut = createTryOut(parts, flights);
  /** The option of the press or key that is handled right now. */
  let chosen: Chosen | undefined;

  /** Tells the app which option was chosen. Its next change lets the option fly. */
  const choose = (option: HTMLElement): void => {
    const slot = parts.openSlot();
    // One that cannot be taken now stays in the list and can be read.
    if (slot === null || option.getAttribute("aria-disabled") === "true") return;
    tick(10);
    const words = wordsIn(partIn(option, "option-text") ?? option);
    chosen = { slot, box: option.getBoundingClientRect(), words };
    options.onChoose(slot, option);
    // The app says no, or answers later: then it is not this option that comes.
    setTimeout(() => (chosen = undefined));
  };
  /** Closes the open slot, and the keys go on at it. */
  const close = (): void => {
    const id = parts.openSlot();
    if (id === null) return;
    const slot = parts.slot(id);
    if (slot) moveFocus(slot);
    options.onClose();
  };
  /** Closes on a press outside. The focus goes where the press was. */
  const onPress = (event: Event): void => {
    if (isOutside(event, root, parts)) options.onClose();
  };
  root.ownerDocument.addEventListener("pointerdown", onPress);

  const controller: RuleSentenceController = {
    update(change) {
      const from = chosen;
      chosen = undefined;
      playUpdate({ parts, flights, isAttached: () => controllers.has(root) }, change, from);
    },
    choose,
    key: createListKeys(parts, { choose, close }),
    tryOut: tryOut.run,
    halt: tryOut.halt,
    destroy() {
      tryOut.drop();
      flights.destroy();
      root.ownerDocument.removeEventListener("pointerdown", onPress);
      controllers.delete(root);
    },
  };
  controllers.set(root, controller);
  return controller;
}
