// A bill as one bar, cut into the parts of those who pay.
//
//   [data-split-bar]               container-type: inline-size; direction: ltr; mirrored as a whole for right to left
//     [data-split-part="id"] > *   a frame as wide as the bar that cuts off what hangs out (overflow: hidden, rounded,
//                                  transform-origin: 100% 50%), and in it the color, as wide and as rounded
//     [data-split-photo="id"]      in the middle of the part
//     [data-split-handle="id"]     role="slider": the line before this person. The first person has none
//   [data-split-total]             text
//   [data-split-person="id"]       a button that takes part or not (aria-pressed)
//     [data-split-amount]          text
//
// Amounts are whole numbers and always add up. What somebody last decided is kept as exact shares, so a tip that comes and goes leaves
// no cent behind.
import { attachDrag, clamp, directionOf, reducesMotion, springValue, tick, type Gesture, type SpringValue } from "../gestures/index.tsx";
import { splitMinor } from "../money/index.tsx";
import { rollNumber, stopNumberRoll } from "../text-transition/index.tsx";
import { splitBillPose } from "./pose.ts";

/** What everybody pays, in the smallest unit. Who does not take part is not in it. */
export type SplitBillValue = Readonly<Record<string, number>>;

export interface SplitBillOptions {
  /** In the smallest unit. */
  total: number;
  /** Everybody who can take part, in the order of the bar. */
  people: readonly string[];
  /** The smallest step of a line, in the smallest unit. @default 10 */
  step?: number;
  /** How an amount is written. */
  format: (amount: number) => string;
  /** Decimal sign in `format`. @default "." */
  decimal?: string;
  handleLabel: (before: string, after: string) => string;
  handleText: (before: string, beforeAmount: number, after: string, afterAmount: number) => string;
  /** With every change, also while a finger moves a line. */
  onChange?: (value: SplitBillValue) => void;
  /** The finger let go, a key or a button was pressed. */
  onChangeEnd?: (value: SplitBillValue) => void;
  /** The last one wanted to leave. */
  onRefuse?: (id: string) => void;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
}

export interface SplitBillController {
  readonly value: SplitBillValue;
  /** Hand over a `pointerdown` on a line that came before the controller, or a `click` on a person. */
  press(event: PointerEvent | MouseEvent): void;
  /** `keydown` on a line. */
  key(event: KeyboardEvent): void;
  toggle(id: string): void;
  /** Everybody who takes part pays the same. */
  even(): void;
  /** Shows other amounts, without a report. */
  show(value: SplitBillValue): void;
  /** Another total, or another language. Reports the new amounts when they are different. */
  refresh(): void;
  destroy(): void;
}

/** Nobody gets less than this part of two neighbours' money by dragging. */
const LEAST = 0.02;
/** Width of a bar that has none yet. */
const GUESS = 320;
/** Around the middle of two neighbours a line sticks. */
const STICKY = 0.012;

export function attachSplitBill(root: HTMLElement, options: SplitBillOptions, first?: SplitBillValue): SplitBillController {
  const bar = root.querySelector<HTMLElement>("[data-split-bar]")!;
  const find = (part: string, id: string): HTMLElement | null => root.querySelector<HTMLElement>(`[data-split-${part}="${CSS.escape(id)}"]`);
  const ids = options.people;
  const parts = ids.map((id) => find("part", id)!);
  const fills = parts.map((part) => part.firstElementChild as HTMLElement);
  const photos = ids.map((id) => find("photo", id)!);
  const handles = ids.map((id) => find("handle", id));
  const people = ids.map((id) => find("person", id));

  /** What was decided, as parts of 1. */
  let shares: number[] = [];
  let isIn: boolean[] = [];
  let amounts: number[] = [];
  const read = (value: SplitBillValue | undefined): void => {
    isIn = ids.map((id) => !value || value[id] !== undefined);
    const given = ids.map((id) => value?.[id] ?? 0);
    const sum = given.reduce((all, amount) => all + amount, 0);
    const count = isIn.filter(Boolean).length || 1;
    shares = given.map((amount, i) => (sum > 0 ? amount / sum : isIn[i] ? 1 / count : 0));
    amounts = splitMinor(options.total, shares);
  };
  read(first);
  const valueNow = (): SplitBillValue => Object.fromEntries(ids.flatMap((id, i) => (isIn[i] ? [[id, amounts[i]!]] : [])));

  /* The bar */
  /** 0 while it is not on screen: in a closed receipt, a hidden tab. */
  let width = bar.clientWidth;
  let shown = shares;
  let from = shown;
  /** As the style sheet has them now. */
  const sizes = () => ({ radius: parseFloat(getComputedStyle(parts[0]!).borderTopLeftRadius) || 0.01, photo: photos[0]!.offsetWidth || 44 });
  let size = sizes();
  const between = (part: number): number[] => from.map((share, i) => share + (shown[i]! - share) * part);
  const pose = (at: readonly number[]) => {
    const { parts: frames, fills: colors, photos: places, handles: lines } = splitBillPose(at, width || GUESS, size);
    return [
      ...parts.map((element, i) => [element, frames[i]!] as const),
      ...fills.map((element, i) => [element, colors[i]!] as const),
      ...photos.map((element, i) => [element, places[i]!] as const),
      ...handles.flatMap((element, i) => (element ? [[element, lines[i]!] as const] : [])),
    ];
  };
  const move: SpringValue = springValue(1, { precision: 0.002, pose: (part) => pose(between(part)) });
  /** Takes the bar as it is on screen, also in the middle of a move. */
  const hold = (): void => {
    from = between(move.get());
    move.stop();
  };
  const settle = (spring = { stiffness: 260, damping: 24 }): void => {
    hold();
    shown = shares;
    move.set(0);
    move.to(1, { velocity: 0, ...spring });
  };
  const follow = (): void => {
    from = shown = shares;
    move.set(1);
  };

  /* Texts */
  const total = root.querySelector<HTMLElement>("[data-split-total]");
  const texts = people.map((person) => person?.querySelector<HTMLElement>("[data-split-amount]") ?? null);
  let written = [...amounts];
  let writtenTotal = options.total;
  const roll = (element: HTMLElement | null, value: number, previousValue: number, isHeld: boolean, order: number): void => {
    if (!element) return;
    rollNumber(element, options.format(value), {
      value,
      previousValue,
      decimal: options.decimal ?? ".",
      motion: "step",
      ...(isHeld ? {} : { delay: order, stagger: 26 }),
    });
  };
  const pairOf = (i: number): number => {
    for (let j = i - 1; j >= 0; j--) if (isIn[j]) return j;
    return -1;
  };
  const describe = (): void => {
    handles.forEach((handle, i) => {
      if (!handle) return;
      const before = pairOf(i);
      const isOn = isIn[i]! && before >= 0 && !options.isDisabled;
      handle.tabIndex = isOn ? 0 : -1;
      handle.toggleAttribute("inert", !isOn);
      if (before < 0) return;
      handle.setAttribute("aria-label", options.handleLabel(ids[before]!, ids[i]!));
      handle.setAttribute("aria-valuetext", options.handleText(ids[before]!, amounts[before]!, ids[i]!, amounts[i]!));
      handle.setAttribute("aria-valuemin", "0");
      handle.setAttribute("aria-valuemax", String(amounts[before]! + amounts[i]!));
      handle.setAttribute("aria-valuenow", String(amounts[before]!));
    });
    people.forEach((person, i) => person?.setAttribute("aria-pressed", String(isIn[i])));
  };
  const write = (isHeld = false): void => {
    // The sum first, then those whose part changed, one after the other.
    roll(total, options.total, writtenTotal, isHeld, 0);
    let order = 0;
    amounts.forEach((amount, i) => {
      const changed = amount !== written[i];
      roll(texts[i]!, amount, written[i]!, isHeld, changed ? 70 + 65 * order++ : 0);
    });
    written = [...amounts];
    writtenTotal = options.total;
    describe();
  };

  const report = (isDone: boolean): void => {
    const value = valueNow();
    options.onChange?.(value);
    if (isDone) options.onChangeEnd?.(value);
  };
  const decide = (next: readonly number[], spring?: { stiffness: number; damping: number }): void => {
    shares = [...next];
    amounts = splitMinor(options.total, shares);
    settle(spring);
    write();
    report(true);
  };
  const leastOf = (both: number): number => Math.min(both / 2, Math.max(both * LEAST, 1));
  /** Moves the line before `i` so that the one before it pays `amount`. Returns whether anything changed. */
  const slide = (i: number, amount: number, isSticky: boolean): boolean => {
    const before = pairOf(i);
    const both = amounts[before]! + amounts[i]!;
    const step = options.step ?? 10;
    const least = leastOf(both);
    let next = Math.round(clamp(amount, least, both - least) / step) * step;
    const half = Math.ceil(both / 2);
    if (isSticky && Math.abs(amount - both / 2) < Math.max(STICKY * options.total, step / 2)) next = half;
    next = Math.round(clamp(next, least, both - least));
    if (next === amounts[before]) return false;
    if (next === half && !options.isSilent) tick(8);
    amounts[before] = next;
    amounts[i] = both - next;
    shares = amounts.map((own) => own / (options.total || 1));
    return true;
  };

  const gestures: (Gesture | undefined)[] = handles.map((handle, i) => {
    if (!handle) return undefined;
    let start = 0;
    let room = 1;
    return attachDrag(handle, {
      // The line belongs to the finger in every direction.
      threshold: 2,
      canStart: () => !options.isDisabled && isIn[i]! && pairOf(i) >= 0,
      onStart() {
        hold();
        room = Math.max(1, width - 4 * (isIn.filter(Boolean).length - 1)) * directionOf(root);
        start = amounts[pairOf(i)]!;
        handle.setAttribute("data-dragging", "");
      },
      onMove({ x }) {
        const wanted = start + (x / room) * options.total;
        const hasChanged = slide(i, wanted, true);
        // The amounts go in steps, the line does not. Only the middle holds it.
        const before = pairOf(i);
        const both = amounts[before]! + amounts[i]!;
        const least = leastOf(both);
        const exact = amounts[before] === Math.ceil(both / 2) ? both / 2 : clamp(wanted, least, both - least);
        from = shown = shares.map((share, j) => (j === before ? exact / options.total : j === i ? (both - exact) / options.total : share));
        move.set(1);
        if (!hasChanged) return;
        write(true);
        report(false);
      },
      onEnd() {
        handle.removeAttribute("data-dragging");
        settle({ stiffness: 420, damping: 40 });
        options.onChangeEnd?.(valueNow());
      },
    });
  });

  const shake = (element: HTMLElement | null): void => {
    if (!element || reducesMotion()) return;
    element.animate({ translate: ["0", "-5px", "4px", "-3px", "2px", "0"] }, { duration: 320, easing: "ease-out" });
  };
  const toggle = (id: string): void => {
    const i = ids.indexOf(id);
    if (i < 0 || options.isDisabled) return;
    const count = isIn.filter(Boolean).length;
    if (isIn[i] && count === 1) {
      shake(people[i]!);
      options.onRefuse?.(id);
      return;
    }
    if (!options.isSilent) tick(8);
    // Somebody who comes pays an even part; the others keep their proportions.
    const part = isIn[i] ? shares[i]! : 1 / (count + 1);
    isIn[i] = !isIn[i];
    const rest = isIn[i] ? 1 - part : 1 / (1 - part);
    const others = shares.map((share, j) => (j === i ? (isIn[i] ? part : 0) : share * rest));
    decide(others.some((share) => share > 0) && others.every(Number.isFinite) ? others : isIn.map((on) => (on ? 1 : 0)));
  };

  // Another width than the server thought of: only the pictures can differ.
  move.set(1);
  describe();
  const resize = new ResizeObserver(([entry]) => {
    const next = entry!.contentRect.width;
    if (!next || next === width) return;
    width = next;
    size = sizes();
    if (!move.isMoving) move.set(1);
  });
  resize.observe(bar);

  return {
    get value() {
      return valueNow();
    },
    press(event) {
      const target = event.target as Element;
      if (event.type === "pointerdown") {
        const handle = target.closest<HTMLElement>("[data-split-handle]");
        if (handle) gestures[handles.indexOf(handle)]?.press(event as PointerEvent);
        return;
      }
      const person = target.closest<HTMLElement>("[data-split-person]");
      if (person) toggle(person.dataset.splitPerson!);
    },
    key(event) {
      const handle = (event.target as Element).closest<HTMLElement>("[data-split-handle]");
      const i = handle ? handles.indexOf(handle) : -1;
      const before = pairOf(i);
      if (i < 0 || before < 0 || options.isDisabled || event.altKey || event.ctrlKey || event.metaKey) return;
      const step = (options.step ?? 10) * 10;
      const right = directionOf(root);
      const way: Record<string, number> = {
        ArrowRight: step * right,
        ArrowLeft: -step * right,
        ArrowUp: step,
        ArrowDown: -step,
        PageUp: step * 5,
        PageDown: -step * 5,
        Home: -Infinity,
        End: Infinity,
      };
      const by = way[event.key];
      if (by === undefined) return;
      event.preventDefault();
      const both = amounts[before]! + amounts[i]!;
      if (!slide(i, clamp(amounts[before]! + by, 0, both), false)) return;
      settle({ stiffness: 420, damping: 40 });
      write(true);
      report(true);
    },
    toggle,
    even() {
      if (options.isDisabled) return;
      if (!options.isSilent) tick(8);
      decide(
        isIn.map((on) => (on ? 1 / isIn.filter(Boolean).length : 0)),
        { stiffness: 300, damping: 17 },
      );
    },
    show(value) {
      const now = valueNow();
      if (Object.keys(value).length === Object.keys(now).length && Object.entries(value).every(([id, amount]) => now[id] === amount)) return;
      read(value);
      settle();
      write();
    },
    refresh() {
      const last = amounts.join();
      amounts = splitMinor(options.total, shares);
      if (move.isMoving) settle();
      else follow();
      write();
      if (amounts.join() !== last) report(true);
    },
    destroy() {
      resize.disconnect();
      for (const gesture of gestures) gesture?.destroy();
      move.stop();
      for (const text of [total, ...texts]) if (text) stopNumberRoll(text);
    },
  };
}
