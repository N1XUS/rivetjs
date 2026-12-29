import { tick } from "../gestures/index.tsx";
import { attachColumns } from "./columns.ts";
import { itemsOf, keyOf } from "./items.ts";
import { attachKeys } from "./keys.ts";
import { attachPinch } from "./pinch.ts";
import { attachSweep } from "./sweep.ts";
import type { SelectGridController, SelectGridOptions } from "./types.ts";

const controllers = new WeakMap<HTMLElement, SelectGridController>();

/**
 * Makes a grid of toggle buttons one that is selected by sweeping, resized by pinching and walked through
 * with keys. The owner keeps the selection and the number of columns. A second call returns the first result.
 */
export function attachSelectGrid(grid: HTMLElement, options: SelectGridOptions): SelectGridController {
  const existing = controllers.get(grid);
  if (existing) return existing;

  /** Answers with a short vibration, unless the app turned it off. */
  const feel = (ms: number): void => {
    if (!options.isSilent) tick(ms);
  };
  /** Selects every item that is not disabled. */
  const selectAll = (): void => {
    if (!options.isDisabled) options.onSelectionChange(new Set(itemsOf(grid).map(keyOf)));
  };
  /** Takes every item out of the selection. */
  const clear = (): void => {
    if (!options.isDisabled && options.selectedKeys.size) options.onSelectionChange(new Set());
  };

  const sweep = attachSweep(grid, options, { isPinching: () => pinch.isPinching(), feel });
  const columns = attachColumns(grid, options, feel);
  const pinch = attachPinch(grid, options, { columns, onSecondFinger: sweep.undo });
  const keys = attachKeys(grid, options, { selectAll, clear, columns });

  const self: SelectGridController = {
    press(event) {
      keys.takeSpace();
      pinch.press(event);
      sweep.press(event);
    },
    cancel: sweep.cancel,
    activate(item) {
      const isOpening = !keys.takeSpace() && options.onAction && !options.selectedKeys.size;
      if (isOpening && !options.isDisabled) options.onAction!(keyOf(item));
      else self.toggle(item);
    },
    toggle(item) {
      if (options.isDisabled) return;
      const selection = new Set(options.selectedKeys);
      const key = keyOf(item);
      if (!selection.delete(key)) selection.add(key);
      keys.forgetRange();
      options.onSelectionChange(selection);
    },
    selectAll,
    clear,
    key: keys.key,
    focus: keys.focus,
    destroy() {
      sweep.destroy();
      pinch.destroy();
      columns.destroy();
      keys.destroy();
      controllers.delete(grid);
    },
  };
  controllers.set(grid, self);
  return self;
}
