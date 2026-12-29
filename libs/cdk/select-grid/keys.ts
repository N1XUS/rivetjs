import { directionOf } from "../gestures/index.tsx";
import type { ColumnsController } from "./columns.ts";
import { itemOf, itemsOf, keyOf, nextRow } from "./items.ts";
import type { SelectGridController, SelectGridOptions } from "./types.ts";

/** What the keys need from the grid around them. */
interface KeysHost extends Pick<SelectGridController, "selectAll" | "clear"> {
  /** The number of columns, which + and - change. */
  columns: ColumnsController;
}

/** The keyboard of the grid, with what it remembers from one key to the next. */
export interface KeysController extends Pick<SelectGridController, "key" | "focus"> {
  /** Whether the click that arrives now comes from the Space key. Asked once: the next click is a new one. */
  takeSpace(): boolean;
  /** Ends a selection with Shift: the next one starts at the item that has the focus then. */
  forgetRange(): void;
  /** Stops watching which items the grid has. */
  destroy(): void;
}

/** A selection with Shift and the arrows. */
interface Range {
  /** The place of the item where it began. */
  from: number;
  /** The selection before it began, which stays in it. */
  before: ReadonlySet<string>;
}

/** Makes the grid one stop for the Tab key, from the first focus on. */
function attachTabStop(grid: HTMLElement) {
  let stop: HTMLElement | undefined;
  /** Makes this item the only one that the Tab key goes to. */
  const set = (item: HTMLElement | undefined): void => {
    stop = item;
    for (const each of itemsOf(grid)) {
      const tabIndex = each === item ? 0 : -1;
      if (each.tabIndex !== tabIndex) each.tabIndex = tabIndex;
    }
  };
  // Items came or went.
  const members = new MutationObserver(() => {
    if (stop) set(stop.isConnected ? stop : itemsOf(grid)[0]);
  });
  members.observe(grid, { childList: true, subtree: true });
  return {
    /** Moves the stop to the item that has the focus now. */
    follow(item: HTMLElement | undefined): void {
      if (item && item !== stop) set(item);
    },
    /** Stops watching which items the grid has. */
    destroy: () => members.disconnect(),
  };
}

/** The item that an arrow, Home or End leads to. `null`: the key is one of them, but nothing is there. */
function targetOf(
  grid: HTMLElement,
  items: HTMLElement[],
  at: number,
  key: string,
): HTMLElement | null | undefined {
  if (key === "ArrowUp") return nextRow(grid, items, at, -1) ?? null;
  if (key === "ArrowDown") return nextRow(grid, items, at, 1) ?? null;
  const side = directionOf(grid);
  const steps: Record<string, number> = {
    ArrowLeft: at - side,
    ArrowRight: at + side,
    Home: 0,
    End: items.length - 1,
  };
  const next = steps[key];
  return next === undefined ? undefined : (items[next] ?? null);
}

/** Walks through the items with the keys, selects with Shift, and runs the shortcuts of the grid. */
export function attachKeys(
  grid: HTMLElement,
  options: SelectGridOptions,
  { selectAll, clear, columns }: KeysHost,
): KeysController {
  const stop = attachTabStop(grid);
  let isSpace = false;
  let range: Range | undefined;

  /** What a shortcut does. `null`: the browser gets the key. `undefined`: it is no shortcut. */
  const shortcutOf = (event: KeyboardEvent, item: HTMLElement): (() => void) | null | undefined => {
    if (event.ctrlKey || event.metaKey) return event.key.toLowerCase() === "a" ? selectAll : null;
    switch (event.key) {
      case "Escape":
        if (!options.selectedKeys.size) return null;
        return () => {
          event.stopPropagation();
          range = undefined;
          clear();
        };
      case "+":
      case "=":
        return () => columns.set(options.columns - 1);
      case "-":
        return () => columns.set(options.columns + 1);
      case "Enter":
        return options.onAction && (() => void (event.repeat || options.onAction!(keyOf(item))));
      default:
        return undefined;
    }
  };

  /** Selects everything between the item where Shift went down and this one. */
  const selectTo = (items: HTMLElement[], at: number, target: HTMLElement): void => {
    range ??= { from: at, before: options.selectedKeys };
    const to = items.indexOf(target);
    const between = items.slice(Math.min(range.from, to), Math.max(range.from, to) + 1);
    options.onSelectionChange(new Set([...range.before, ...between.map(keyOf)]));
  };

  /** Moves the focus to another item, and selects on the way while Shift is down. */
  const walk = (event: KeyboardEvent, item: HTMLElement): void => {
    if (event.key !== "Shift" && !event.shiftKey) range = undefined;
    const items = itemsOf(grid);
    const at = items.indexOf(item);
    const target = targetOf(grid, items, at, event.key);
    if (target === undefined) return;
    event.preventDefault();
    if (!target) return;
    if (event.shiftKey) selectTo(items, at, target);
    target.focus();
  };

  const self: KeysController = {
    key(event) {
      const item = itemOf(event.target);
      isSpace = event.key === " ";
      if (!item || options.isDisabled || event.altKey) return;
      const shortcut = shortcutOf(event, item);
      if (shortcut === undefined) return walk(event, item);
      if (!shortcut) return;
      shortcut();
      event.preventDefault();
    },
    focus: (event) => stop.follow(itemOf(event.target)),
    takeSpace() {
      const was = isSpace;
      isSpace = false;
      return was;
    },
    forgetRange: () => void (range = undefined),
    destroy: stop.destroy,
  };
  return self;
}
