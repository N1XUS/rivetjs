// A line of a list turns into its receipt: picture, name and amount move to their places in it, the lines below come after them.
// Reads its parts by attribute, so any markup works:
//   [data-transaction-list]        optional: one open row at a time; [data-multiple] allows more
//     [data-transaction-row]       has [data-open] while the receipt has a place in the page, also while it closes
//       [data-transaction-surface] fades in behind the receipt
//       [data-transaction-head]    the button
//         [data-transaction-thumb], [data-transaction-name], [data-transaction-amount]
//       [data-transaction-more]    the receipt; its children come one after the other
// Both resting faces are CSS ([data-open]). Styles are written only on the way and taken away at the end; CLAUDE.md has the numbers.
import { clamp, directionOf, moveFocus, springValue, targetOf } from "../gestures/index.tsx";

export interface TransactionRowOptions {
  /** Pressed, closed by Escape, or closed because another row of the list opened. */
  onOpenChange?: (isOpen: boolean) => void;
}

export interface TransactionRowController {
  readonly isOpen: boolean;
  /** Without an argument the other way round. On the way it turns around where it is. */
  toggle(isOpen?: boolean): void;
  /** The click on the button. */
  press(event: MouseEvent): void;
  /** Escape closes. */
  key(event: KeyboardEvent): void;
  /** Comes in from above and pushes the others down. For a row that was just added. */
  arrive(): void;
  destroy(): void;
}

const controllers = new WeakMap<Element, TransactionRowController>();
let count = 0;

const mix = (from: number, to: number, share: number): number => from + (to - from) * share;

export function attachTransactionRow(row: HTMLElement, options: TransactionRowOptions = {}): TransactionRowController {
  const existing = controllers.get(row);
  if (existing) return existing;
  const part = (name: string): HTMLElement | null => row.querySelector<HTMLElement>(`[data-transaction-${name}]`);
  const head = part("head");
  const more = part("more");
  // The name of the relation comes with the behaviour: an id from the server would bring the id code of the framework to every page.
  if (head && more && !head.hasAttribute("aria-controls")) head.setAttribute("aria-controls", (more.id ||= `transaction-${++count}`));
  let isOpen = row.hasAttribute("data-open");
  let heights: readonly [closed: number, open: number] = [0, 0];
  let sign = 1;
  let scale = 1.7;
  let lines: HTMLElement[] = [];

  const pose = (share: number): [HTMLElement, Record<string, string>][] => {
    const out: [HTMLElement, Record<string, string>][] = [[row, { height: `${mix(...heights, share)}px` }]];
    const add = (name: string, styles: Record<string, string>): void => {
      const element = part(name);
      if (element) out.push([element, styles]);
    };
    add("surface", { opacity: String(clamp(share * 2.2, 0, 1)) });
    add("thumb", { transform: `translate(${sign * 6 * share}px, ${6 * share}px) scale(${1 + 0.5 * share})` });
    add("name", { transform: `translate(${sign * 30 * share}px, ${2 * share}px)` });
    // From the end of the row to 100 px from its start. It grows from its end, so its own width counts too. First down, then along,
    // so it passes below the name and not through it.
    const along = share > 0 && share < 1 ? share ** 1.6 : share;
    const down = share > 0 && share < 1 ? 1 - (1 - share) ** 1.9 : share;
    add("amount", {
      transform: `translate(calc((${scale * 100}% + 112px - 100cqi) * ${sign * along}), ${37 * down}px) scale(${1 + (scale - 1) * along})`,
    });
    lines.forEach((line, i) => {
      const at = clamp((share - 0.35 - Math.min(i, 5) * 0.09) / 0.35, 0, 1);
      out.push([line, { opacity: String(at), transform: `translateY(${(1 - at) * 10}px)` }]);
    });
    return out;
  };
  /** The style sheet has both ends. */
  const clear = (): void => {
    for (const [element, styles] of pose(0)) for (const name in styles) element.style.setProperty(name, "");
  };
  const way = springValue(isOpen ? 1 : 0, { pose, precision: 0.004 });
  const arrival = springValue(1, {
    pose: (share) => [[row, { marginBlockStart: `${(share - 1) * heights[0]}px`, opacity: String(clamp(share * 1.6, 0, 1)) }]],
    precision: 0.01,
  });

  /** Two layouts, once per way; the page has not been painted in between. */
  const measure = (): void => {
    const wasOpen = row.hasAttribute("data-open");
    row.removeAttribute("data-open");
    const closed = row.offsetHeight;
    row.setAttribute("data-open", "");
    heights = [closed, row.offsetHeight];
    row.toggleAttribute("data-open", wasOpen);
    sign = directionOf(row);
    scale = Number.parseFloat(getComputedStyle(row).getPropertyValue("--transaction-row-scale")) || 1.7;
    lines = more ? ([...more.children] as HTMLElement[]) : [];
  };
  const closeOthers = (): void => {
    const list = row.closest("[data-transaction-list]");
    if (!list || list.hasAttribute("data-multiple")) return;
    for (const other of list.querySelectorAll<HTMLElement>("[data-transaction-row][data-open]")) {
      if (other === row) continue;
      const controller = controllers.get(other);
      if (!controller) {
        // Open since the server and never touched: its own handler wakes it.
        other.querySelector<HTMLElement>("[data-transaction-head]")?.click();
      } else if (controller.isOpen) controller.toggle(false);
    }
  };

  const go = (next: boolean): boolean => {
    if (!more || next === isOpen) return false;
    isOpen = next;
    if (!way.isMoving) measure();
    row.setAttribute("data-open", "");
    head?.setAttribute("aria-expanded", String(next));
    more.toggleAttribute("inert", !next);
    way.to(next ? 1 : 0, {
      stiffness: next ? 260 : 300,
      damping: next ? 26 : 31,
      onRest() {
        if (!next) row.removeAttribute("data-open");
        clear();
      },
    });
    if (next) closeOthers();
    return true;
  };

  const self: TransactionRowController = {
    get isOpen() {
      return isOpen;
    },
    toggle(next = !isOpen) {
      if (go(next)) options.onOpenChange?.(next);
    },
    press(event) {
      if (head?.contains(targetOf(event))) self.toggle();
    },
    key(event) {
      if (event.key !== "Escape" || !isOpen || event.defaultPrevented) return;
      event.preventDefault();
      if (head && !head.contains(row.ownerDocument.activeElement)) moveFocus(head);
      self.toggle(false);
    },
    arrive() {
      if (!way.isMoving) measure();
      arrival.set(0);
      arrival.to(1, {
        stiffness: 260,
        damping: 28,
        onRest: () => (row.style.marginBlockStart = row.style.opacity = ""),
      });
    },
    destroy() {
      way.stop();
      arrival.stop();
      clear();
      row.style.marginBlockStart = row.style.opacity = "";
      if (!isOpen) row.removeAttribute("data-open");
      controllers.delete(row);
    },
  };
  controllers.set(row, self);
  return self;
}
