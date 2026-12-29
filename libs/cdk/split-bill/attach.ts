import { reducesMotion, tick } from "../gestures/index.tsx";
import { createBar } from "./bar.ts";
import { createLedger } from "./ledger.ts";
import { createLines } from "./lines.ts";
import { findParts, isSameParts } from "./parts.ts";
import type { Part } from "./parts.ts";
import { createTexts } from "./texts.ts";
import type { SplitBillController, SplitBillOptions, SplitBillValue } from "./types.ts";

/** Everybody pays the same: the bar swings a little. */
const EVEN = { stiffness: 300, damping: 17 };

/**
 * A bill as one bar, cut into the parts of those who pay. Lines between them are dragged, people join and leave, and the amounts always
 * add up. The markup is in CLAUDE.md; any part may be missing.
 */
export function attachSplitBill(
  root: HTMLElement,
  options: SplitBillOptions,
  first?: SplitBillValue,
): SplitBillController {
  const ledger = createLedger(options, first);
  const bar = createBar(ledger.shares);
  let parts = findParts(root, ledger.ids);
  const texts = createTexts(() => parts, options, ledger);

  /** Tells the app what everybody pays now. */
  const report = (isDone: boolean): void => {
    const { value } = ledger;
    options.onChange?.(value);
    if (isDone) options.onChangeEnd?.(value);
  };

  /** Looks for the parts again: people, parts and texts may come and go at any time. */
  const look = (): void => {
    const now = findParts(root, ledger.ids);
    if (isSameParts(parts, now)) return;
    parts = now;
    useParts();
  };
  /** Hands the parts to the bar and the lines. */
  const useParts = (): void => {
    bar.use(parts);
    lines.use(parts.handles);
  };

  const lines = createLines({
    root,
    options,
    ledger,
    bar,
    look,
    handles: () => parts.handles,
    onMove(isDone) {
      texts.write(true);
      report(isDone);
    },
    onLetGo: () => options.onChangeEnd?.(ledger.value),
  });

  /** Shows and tells what a button has decided. */
  const showDecision = (spring?: Parameters<typeof bar.moveTo>[1]): void => {
    bar.moveTo(ledger.shares, spring);
    texts.write();
    report(true);
  };

  /** Takes over other people, when the app has changed them, and then looks for their parts. */
  const meetPeople = (): void => {
    const places = ledger.changePeople();
    if (places) {
      bar.rearrange(places, ledger.shares);
      texts.rearrange(places);
    }
    look();
  };

  useParts();
  bar.place(ledger.shares);
  texts.describe();

  const controller: SplitBillController = {
    get value() {
      return ledger.value;
    },
    press(event) {
      if (event.type === "pointerdown") return lines.press(event as PointerEvent);
      const person = (event.target as Element).closest<HTMLElement>("[data-split-person]");
      if (person) controller.toggle(person.dataset.splitPerson!);
    },
    key: lines.key,
    toggle(id) {
      look();
      const i = ledger.ids.indexOf(id);
      if (i < 0 || options.isDisabled) return;
      if (ledger.isIn(i) && ledger.count() === 1) {
        shake(parts.people[i]!);
        options.onRefuse?.(id);
        return;
      }
      if (!options.isSilent) tick(8);
      ledger.toggle(i);
      showDecision();
    },
    setAmount(id, amount) {
      look();
      const i = ledger.ids.indexOf(id);
      if (i < 0 || options.isDisabled || !Number.isFinite(amount) || !options.total) return;
      if (ledger.setAmount(i, amount)) showDecision();
    },
    even() {
      look();
      if (options.isDisabled) return;
      if (!options.isSilent) tick(8);
      ledger.even();
      showDecision(EVEN);
    },
    show(value) {
      if (isSameValue(value, ledger.value)) return;
      meetPeople();
      ledger.read(value);
      bar.moveTo(ledger.shares);
      texts.write();
    },
    refresh() {
      const last = JSON.stringify(ledger.value);
      meetPeople();
      ledger.recount();
      if (bar.isMoving) bar.moveTo(ledger.shares);
      else bar.place(ledger.shares);
      texts.write();
      if (JSON.stringify(ledger.value) !== last) report(true);
    },
    destroy() {
      lines.destroy();
      bar.destroy();
      texts.destroy();
    },
  };
  return controller;
}

/** Shows that the last person cannot leave. */
function shake(person: Part): void {
  if (!person || reducesMotion()) return;
  person.animate(
    { translate: ["0", "-5px", "4px", "-3px", "2px", "0"] },
    { duration: 320, easing: "ease-out" },
  );
}

/** Tells whether the same people pay the same. */
function isSameValue(one: SplitBillValue, other: SplitBillValue): boolean {
  const entries = Object.entries(one);
  return (
    entries.length === Object.keys(other).length && entries.every(([id, amount]) => other[id] === amount)
  );
}
