// A price range on a graph of the products. Reads its parts by attribute, so any markup works:
//   [data-price-range]                        gets --price-from, --price-to (0 to 1), data-full, data-empty, data-pieces, data-held
//     input[data-price-field="from | to"]     optional: the prices as text
//     [data-price-clear]                      optional: both ends open; inert when they are
//     [data-price-graph]                      what the finger drags; needs `touch-action: pan-y`
//       [data-price-plot]                     the scale from its left end to its right one, a little narrower than the graph
//         svg[data-price-base], svg[data-price-lit]   the same picture twice, grey and in colour, each with
//                                             path[data-price-area], path[data-price-line], path[data-price-solid]
//         svg[data-price-dots]                path[data-price-out], path[data-price-in]
//       [data-price-fill]                     the coloured part of the rail, as wide as the graph
//       [data-price-handle="from | to"]       each with an input[type=range] in it, for keys and screen readers
//     [data-price-show]                       optional: text, how many products there are
//     [data-price-status]                     optional: role="status"
//     input[data-price-value="from | to"]     optional: hidden, for a form
// The graph is laid out from left to right; on a page that runs from right to left CSS mirrors it as a whole.
import { attachDrag, clamp, directionOf, moveFocus, pairValue, springValue, tick, usesPointer, type Gesture, type Pair } from "../gestures/index.tsx";
import { cleanAmount, currencyDigits, formatMoney, readAmount, type MoneyFormat } from "../money/index.tsx";
import { stopTextSwap, swapText } from "../text-transition/index.tsx";
import { dotPaths, formOf, graphPaths, piecePaths, PRICE_FORMS, type GraphSize, type PriceForm } from "./graph.ts";
import {
  countInRange,
  endsOf,
  nearestRange,
  priceShelf,
  reachOf,
  restOf,
  stepFrom,
  valueOf,
  type PriceRangeValue,
  type PriceScale,
  type PriceShelf,
  type PriceSource,
} from "./shelf.ts";

export interface PriceRangeOptions extends PriceScale, PriceSource, MoneyFormat {
  value: PriceRangeValue;
  form?: PriceForm;
  /** How many products there are, when the app knows better: other filters, an answer of the server. */
  count?: number;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  /** The upper field while there is no upper limit. `max` is formatted. @default (max) => `${max}+` */
  openText?: (max: string) => string;
  /** For `[data-price-show]` and the status. */
  showText: (count: number) => string;
  /** The same without any product. */
  emptyText: string;
  /** What a screen reader hears on a handle. `price` is formatted, `null` for an open end. */
  valueText: (end: "from" | "to", price: string | null) => string;
  /** With every step a handle passes. */
  onChange?: (value: PriceRangeValue) => void;
  /** The finger has let go, or a price was typed. Called once, when it is known where the handles go. */
  onChangeEnd?: (value: PriceRangeValue) => void;
}

export interface PriceRangeController extends Gesture {
  readonly value: PriceRangeValue;
  readonly count: number;
  /** An event of the page that came before this was attached: `keydown`, `input`, `focusin`, `focusout`. */
  handle(event: Event): void;
  /** Both ends open. */
  clear(): void;
  /** Opens the range as far as the nearest product. */
  nearest(): void;
  /** Someone else changed the range. Ignored while a finger holds it or somebody types. */
  show(value: PriceRangeValue): void;
  /** Anything else in the options changed. */
  refresh(): void;
  destroy(): void;
}

/** Between the middles of the handles, in pixels: they never cover each other, also when the prices are close. */
const APART = 27;
/** A press this close to a handle takes it. */
const NEAR = 26;
/** Typing has paused, so 120 is not first 1 and then 12. */
const PAUSE = 450;
/** The status speaks when the range has been at rest this long. */
const QUIET = 700;

const RUN = { stiffness: 170, damping: 26 };
const TYPED = { stiffness: 230, damping: 28 };
const KEYS = { stiffness: 420, damping: 40 };

const NAMES = ["from", "to"] as const;
type End = 0 | 1;

const controllers = new WeakMap<HTMLElement, PriceRangeController>();

/** Where the two handles stand on a scale of `width` pixels, side by side when their prices are close. CSS does the same sum at rest. */
export function handlePlaces(from: number, to: number, width: number): Pair {
  const lack = Math.max(0, APART - (to - from));
  const first = Math.max(Math.min(0, from), Math.min(from - lack / 2, Math.max(width, to) - APART));
  return [first, Math.max(to, first + APART)];
}

type FieldFormat = MoneyFormat & Pick<PriceScale, "max"> & Pick<PriceRangeOptions, "openText">;

/** What a field shows for a price. */
export function priceFieldText(end: "from" | "to", price: number, options: FieldFormat): string {
  const text = formatMoney(Math.min(price, options.max), { currency: options.currency, locale: options.locale, isPlain: true, trimZeros: true });
  return end === "to" && price >= options.max ? (options.openText?.(text) ?? `${text}+`) : text;
}

/** Decimals people can type: none when the steps are whole. */
export const priceFieldDigits = ({ step, currency }: Pick<PriceScale, "step"> & MoneyFormat): number => {
  const digits = currencyDigits(currency);
  return step % 10 ** digits === 0 ? 0 : digits;
};

export function attachPriceRange(root: HTMLElement, options: PriceRangeOptions): PriceRangeController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const document = root.ownerDocument;
  const all = <T extends Element = HTMLElement>(name: string): T[] => [...root.querySelectorAll<T>(`[data-price-${name}]`)];
  const part = <T extends Element = HTMLElement>(name: string): T | null => root.querySelector<T>(`[data-price-${name}]`);
  const both = <T extends HTMLElement>(name: string): (T | null)[] => NAMES.map((end) => root.querySelector<T>(`[data-price-${name}="${end}"]`));

  const graph = part("graph")!;
  const plot = part("plot")!;
  const base = part<SVGElement>("base")!;
  const lit = part<SVGElement>("lit")!;
  const dots = part<SVGElement>("dots")!;
  const fill = part("fill")!;
  const handles = both("handle") as HTMLElement[];
  const sliders = handles.map((handle) => handle.querySelector<HTMLInputElement>("input[type=range]")!);
  const fields = both<HTMLInputElement>("field");
  const hidden = both<HTMLInputElement>("value");
  const clearButton = part("clear");
  const status = part("status");

  /* The products --------------------------------------------------------------------------------- */

  const source = (): unknown[] => [options.values, options.counts, options.min, options.max, options.step];
  let known = source();
  let shelf: PriceShelf = priceShelf(options);
  /** A finger has it. */
  let isHeld = false;
  /** The handles are about to run: until then everything shows where they stand, not where they go. */
  let isLeaving = false;
  /** Where the handles are, or are going. */
  let goal: Pair = endsOf(options.value, shelf);
  const isSameScale = sliders.every((slider) => slider.min === String(shelf.min) && slider.max === String(shelf.max));
  // The app may have moved the range before this was attached: it begins where the handles stand on the page, and `show` moves them.
  const placed = NAMES.map((end) => root.style.getPropertyValue(`--price-${end}`));
  const wide = shelf.max - shelf.min;
  if (isSameScale && placed.every(Boolean) && placed.some((at, i) => Math.abs(Number(at) - (goal[i]! - shelf.min) / wide) > 0.00002))
    goal = placed.map((at) => Math.round(shelf.min + Number(at) * wide)) as unknown as Pair;
  /** A typed price is shown as it is, one that runs shows the steps it passes. */
  const isExact: [boolean, boolean] = [true, true];
  const count = (): number => options.count ?? countInRange(shelf, valueOf(...goal, shelf));
  let said = goal;

  /* The picture ---------------------------------------------------------------------------------- */

  let width = 1;
  let size: GraphSize = { width: 1, height: 1 };
  let inset = 0;
  const measure = (): void => {
    size = { width: plot.clientWidth || 1, height: base.getBoundingClientRect().height || 1 };
    width = size.width;
    inset = plot.offsetLeft;
  };
  const share = (price: number): number => (price - shelf.min) / (shelf.max - shelf.min);
  const isPieces = (): boolean => form.get() > 1;

  const ends = pairValue(goal, {
    precision: () => ((shelf.max - shelf.min) / width) * 0.3,
    // The colour ends exactly at the handles, also in Safari while the app loads its products.
    isTogether: true,
    pose(from, to) {
      const [a, b] = [share(from) * width, share(to) * width];
      const [first, second] = handlePlaces(a, b, width);
      const left = a <= 0 ? -inset : a;
      const right = b >= width ? width + inset : b;
      const cut = isPieces()
        ? ["none", "none"]
        : [
            `polygon(${-inset}px 0px, ${left}px 0px, ${left}px 100%, ${right}px 100%, ${right}px 0px, ${width + inset}px 0px, ${width + inset}px 100%, ${-inset}px 100%)`,
            `inset(-2px ${width - right}px 0px ${left}px)`,
          ];
      return [
        [handles[0]!, { transform: `translate3d(${first}px, 0, 0)` }],
        [handles[1]!, { transform: `translate3d(${second}px, 0, 0)` }],
        [fill, { clipPath: `inset(0px ${Math.max(0, width - second)}px 0px ${Math.max(0, first)}px round ${inset}px)` }],
        [base, { clipPath: cut[0]! }],
        [lit, { clipPath: cut[1]! }],
      ];
    },
    follow: () => {
      write();
      if (isPieces()) drawPieces();
    },
  });

  let drawn = "";
  const setPath = (svg: Element, name: string, path: string, opacity?: number): void => {
    const element = svg.querySelector<SVGElement>(`[data-price-${name}]`)!;
    element.setAttribute("d", path);
    if (opacity !== undefined) element.style.opacity = String(opacity);
  };
  /** The range as the products see it: what a handle shows, not where it flies past. */
  const present = (): PriceRangeValue => ((ends.isMoving || isLeaving) && !isHeld ? valueOf(...ends.get(), shelf) : valueOf(...goal, shelf));
  /** Every dot is in or out, never half, so the paths change with the products and not with the pixels. */
  const drawPieces = (): void => {
    const value = present();
    const at = form.get();
    const [from, to] = [0, 1].map((end) => (value[end] === null ? "" : countInRange(shelf, end ? [null, value[1]] : [null, value[0]! - 0.5])));
    const key = `${at} ${from} ${to}`;
    if (key === drawn) return;
    drawn = key;
    const isRest = at >= 2;
    const [out, inside] = isRest ? ["", ""] : piecePaths(shelf, value, at, size);
    for (const [svg, path] of [
      [base, out],
      [lit, inside],
    ] as const)
      setPath(svg, "solid", path, 1);
    const points = isRest ? dotPaths(shelf, value) : ["", ""];
    setPath(dots, "out", points[0]!);
    setPath(dots, "in", points[1]!);
  };
  /** The curve on its way from the products before to those there are now. */
  let bend: { from: PriceShelf; to: PriceShelf } | undefined;
  const drawShape = (at: number): void => {
    drawn = "";
    const t = shape.get();
    const way = (from: readonly number[], to: readonly number[]): number[] => to.map((value, i) => from[i]! + (value - from[i]!) * t);
    const seen =
      bend && t < 1
        ? {
            hill: way(bend.from.hill, bend.to.hill),
            counts: way(
              bend.from.counts.map((n) => n / bend!.from.most),
              bend.to.counts.map((n) => n / bend!.to.most),
            ),
            most: 1,
          }
        : shelf;
    const paths = graphPaths(seen, at, size);
    for (const svg of [base, lit]) {
      setPath(svg, "area", paths.area, paths.areaOpacity);
      setPath(svg, "line", paths.line, paths.lineOpacity);
      setPath(svg, "solid", paths.solid, paths.solidOpacity);
    }
    setPath(dots, "out", "");
    setPath(dots, "in", "");
  };
  let wasPieces: boolean | undefined;
  const draw = (): void => {
    const at = form.get();
    if (at > 1) {
      if (wasPieces !== true) for (const svg of [base, lit]) for (const name of ["area", "line"]) setPath(svg, name, "", 0);
      drawPieces();
    } else drawShape(at);
    if (wasPieces === at > 1) return;
    wasPieces = at > 1;
    root.toggleAttribute("data-pieces", wasPieces);
    // The cut of the two pictures begins or ends here.
    if (!ends.isMoving) rest();
  };
  const indexOf = (): number => PRICE_FORMS.indexOf(formOf(shelf, options.form ?? "hills"));
  const form = springValue(indexOf(), { precision: 0.004, draw });
  const shape = springValue(1, { precision: 0.004, draw });

  /** At rest nothing is written in pixels, so the graph keeps its proportions when the page gets wider. */
  const rest = (): void => {
    if (isHeld) return;
    root.style.setProperty("--price-from", String(+share(goal[0]).toFixed(5)));
    root.style.setProperty("--price-to", String(+share(goal[1]).toFixed(5)));
    for (const element of handles) element.style.transform = "";
    for (const element of [fill, base, lit]) element.style.clipPath = "";
    root.removeAttribute("data-active");
    write();
    if (isPieces()) drawPieces();
  };

  /* The words ------------------------------------------------------------------------------------ */

  /** The field somebody types in is theirs. */
  let editing: { end: End; text: string; before: Pair } | undefined;
  let typing: ReturnType<typeof setTimeout> | undefined;
  let speaking: ReturnType<typeof setTimeout> | undefined;

  function write(): void {
    const isRunning = (ends.isMoving || isLeaving) && !isHeld;
    fields.forEach((field, i) => {
      if (!field || editing?.end === i) return;
      const text = priceFieldText(NAMES[i]!, isRunning && !isExact[i] ? restOf(ends.get()[i]!, shelf) : goal[i]!, options);
      if (field.value !== text) field.value = text;
    });
  }
  /** How many there are where the handles go, not what they pass on the way. */
  const tell = (): void => {
    const products = count();
    const value = valueOf(...goal, shelf);
    const isFull = value[0] === null && value[1] === null;
    root.toggleAttribute("data-full", isFull);
    const wasEmpty = root.hasAttribute("data-empty");
    root.toggleAttribute("data-empty", !products);
    if (clearButton) clearButton.inert = isFull;
    const text = products ? options.showText(products) : options.emptyText;
    for (const element of all("show")) {
      if (wasEmpty !== !products) swapText(element, text, { animation: "status" });
      else if (element.textContent !== text) {
        stopTextSwap(element);
        element.textContent = text;
      }
    }
    sliders.forEach((slider, i) => {
      slider.value = String(goal[i]);
      const price = value[i] === null ? null : formatMoney(goal[i]!, { currency: options.currency, locale: options.locale, trimZeros: true });
      slider.setAttribute("aria-valuetext", options.valueText(NAMES[i]!, price));
      if (hidden[i]) hidden[i]!.value = value[i] === null ? "" : String(value[i]);
    });
    write();
  };
  const speak = (): void => {
    if (!status) return;
    clearTimeout(speaking);
    speaking = setTimeout(() => {
      const products = count();
      const text = products ? options.showText(products) : options.emptyText;
      if (status.textContent !== text) status.textContent = text;
    }, QUIET);
  };

  /* Moves ---------------------------------------------------------------------------------------- */

  const setGoal = (from: number, to: number): void => {
    if (from === goal[0] && to === goal[1]) return;
    goal = [from, to];
    tell();
    options.onChange?.(valueOf(from, to, shelf));
  };
  const finish = (): void => {
    if (said[0] === goal[0] && said[1] === goal[1]) return;
    said = goal;
    speak();
    options.onChangeEnd?.(valueOf(...goal, shelf));
  };
  const fly = (how: Parameters<typeof ends.to>[1]): void => {
    root.setAttribute("data-active", "");
    ends.to(goal, { ...how, onRest: rest });
  };
  /** A press of a key or a word, no finger. */
  const go = (from: number, to: number, how: Parameters<typeof ends.to>[1], exact: readonly [boolean, boolean] = [false, false]): void => {
    [isExact[0], isExact[1]] = exact;
    // Before anything is written: once for the whole way.
    if (!ends.isMoving) measure();
    isLeaving = true;
    setGoal(from, to);
    fly(how);
    isLeaving = false;
    finish();
  };

  /* The finger ----------------------------------------------------------------------------------- */

  /** `both`: between the handles. `track`: beside them, a tap sends the nearer one there. */
  let grip: { ends: "both" | End; isTrack: boolean } = { ends: 0, isTrack: false };
  let start: { at: Pair; goal: Pair } = { at: goal, goal };
  let side = 1;

  const placeOf = (event: PointerEvent): number => {
    const box = plot.getBoundingClientRect();
    return side < 0 ? box.right - event.clientX : event.clientX - box.left;
  };
  const priceOf = (x: number): number => shelf.min + (x / width) * (shelf.max - shelf.min);
  const aim = (event: PointerEvent): void => {
    side = directionOf(root);
    measure();
    const x = placeOf(event);
    const [a, b] = handlePlaces(...(ends.get().map((price) => share(price) * width) as [number, number]), width);
    const [toFirst, toSecond] = [Math.abs(x - a), Math.abs(x - b)];
    if (Math.min(toFirst, toSecond) < NEAR) grip = { ends: toFirst === toSecond ? (x < a ? 0 : 1) : toFirst < toSecond ? 0 : 1, isTrack: false };
    else grip = x > a && x < b ? { ends: "both", isTrack: false } : { ends: x < a ? 0 : 1, isTrack: true };
  };
  /** Past an end it gives way a little. */
  const soft = (price: number, low: number, high: number): number => {
    const most = priceOf(4) - shelf.min;
    return price < low ? low - Math.min(most, (low - price) * 0.12) : price > high ? high + Math.min(most, (price - high) * 0.12) : price;
  };
  /** The two prices when the whole part between the handles stands at `from`. */
  const shifted = (from: number): Pair => {
    const wide = Math.max(shelf.step, Math.round((start.goal[1] - start.goal[0]) / shelf.step) * shelf.step);
    const low = clamp(restOf(from, shelf), shelf.min, Math.max(shelf.min, shelf.max - wide));
    return [low, Math.min(shelf.max, low + wide)];
  };
  const landing = (from: number, to: number): Pair => {
    if (grip.ends === "both") return shifted(from);
    return grip.ends ? [goal[0], reachOf(1, to, goal[0], shelf)] : [reachOf(0, from, goal[1], shelf), goal[1]];
  };
  const focusOn = (event: PointerEvent): void => {
    if (event.pointerType === "mouse") sliders[grip.ends === 0 ? 0 : 1]!.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
  };

  const gesture = attachDrag(graph, {
    axis: "x",
    canStart(event) {
      if (options.isDisabled) return false;
      aim(event);
      return true;
    },
    onStart(event) {
      const active = document.activeElement as HTMLElement | null;
      if (active && fields.includes(active as HTMLInputElement)) active.blur();
      ends.stop();
      isHeld = true;
      start = { at: ends.get(), goal };
      root.setAttribute("data-active", "");
      root.dataset.held = grip.ends === "both" ? "both" : NAMES[grip.ends]!;
      focusOn(event);
    },
    onMove({ x }) {
      const by = ((x * side) / width) * (shelf.max - shelf.min);
      let [from, to] = start.at;
      if (grip.ends === "both") {
        const wide = to - from;
        from = soft(from + by, shelf.min, shelf.max - wide);
        to = from + wide;
      } else if (grip.ends) to = soft(to + by, Math.min(shelf.max, from + shelf.step), shelf.max);
      else from = soft(from + by, shelf.min, Math.max(shelf.min, to - shelf.step));
      if (grip.ends !== 1) isExact[0] = false;
      if (grip.ends !== 0) isExact[1] = false;
      const before = goal;
      setGoal(...landing(from, to));
      if (!options.isSilent && before !== goal && (goal[0] <= shelf.min || goal[1] >= shelf.max)) tick(4);
      ends.set(from, to);
    },
    onEnd({ vx, isCancelled }) {
      isHeld = false;
      delete root.dataset.held;
      const speed = ((vx * side) / width) * (shelf.max - shelf.min);
      const [from, to] = ends.get();
      const ahead = speed * (grip.ends === "both" ? 0.08 : 0.06);
      isLeaving = true;
      setGoal(...(isCancelled ? start.goal : landing(from + ahead, to + ahead)));
      fly({ velocity: [grip.ends === 1 ? 0 : speed, grip.ends === 0 ? 0 : speed] });
      isLeaving = false;
      if (!options.isSilent) tick();
      finish();
    },
    onTap(event) {
      focusOn(event);
      if (!grip.isTrack || grip.ends === "both") return;
      const price = priceOf(placeOf(event));
      const next = landing(price, price);
      const exact = [...isExact] as [boolean, boolean];
      exact[grip.ends] = false;
      go(...next, {}, exact);
    },
  });

  /* Keys on a handle, and a screen reader that moves the slider ------------------------------------ */

  const stepBy = (end: End, steps: number): void => {
    const exact = [...isExact] as [boolean, boolean];
    exact[end] = false;
    const price = reachOf(end, stepFrom(goal[end], steps, shelf), goal[1 - end]!, shelf);
    go(end ? goal[0] : price, end ? price : goal[1], KEYS, exact);
  };
  const onSliderKey = (end: End, event: KeyboardEvent): void => {
    const forward = directionOf(root);
    const far = shelf.max - shelf.min;
    const steps: Record<string, number> = {
      ArrowRight: forward,
      ArrowLeft: -forward,
      ArrowUp: 1,
      ArrowDown: -1,
      PageUp: 4,
      PageDown: -4,
      End: far,
      Home: -far,
    };
    const by = steps[event.key];
    if (by === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    stepBy(end, by);
  };
  const onSlide = (end: End): void => {
    const price = sliders[end]!.valueAsNumber;
    const way = price - goal[end];
    if (Math.abs(way) < shelf.step) return way ? stepBy(end, Math.sign(way)) : undefined;
    stepBy(end, Math.trunc(way / shelf.step));
  };

  /* Typed prices: what is typed always holds. If the other end is in the way, that end opens up instead of correcting anybody. ------ */

  const typed = (end: End): number => {
    const text = cleanAmount(fields[end]!.value, { digits: priceFieldDigits(options), locale: options.locale, maxLength: 9 });
    return text ? clamp(readAmount(text, options.currency), shelf.min, shelf.max) : end ? shelf.max : shelf.min;
  };
  const take = (end: End, price: number): void => {
    const other = goal[1 - end]!;
    const isInTheWay = end ? other > price : other < price;
    const free = isInTheWay ? (end ? shelf.min : shelf.max) : other;
    const exact: [boolean, boolean] = end ? [isExact[0] && !isInTheWay, true] : [true, isExact[1] && !isInTheWay];
    go(end ? free : price, end ? price : free, TYPED, exact);
  };
  const beginTyping = (end: End): void => {
    if (editing?.end === end) return;
    // Left to right and from the first letter: what was there before anybody typed.
    editing = { end, text: priceFieldText(NAMES[end]!, goal[end], options), before: goal };
  };
  const commit = (): void => {
    clearTimeout(typing);
    if (!editing) return;
    const { end, text } = editing;
    if (fields[end]!.value !== text) take(end, typed(end));
    editing.text = priceFieldText(NAMES[end]!, goal[end], options);
  };
  const endTyping = (): void => {
    commit();
    editing = undefined;
    write();
  };
  const onFieldKey = (end: End, event: KeyboardEvent): void => {
    if (event.isComposing) return;
    const field = fields[end]!;
    beginTyping(end);
    const rewrite = (): void => {
      field.value = editing!.text = priceFieldText(NAMES[end]!, goal[end], options);
      field.select();
    };
    if (event.key === "Enter") {
      event.preventDefault();
      // On a phone this closes the keyboard, so the graph can be seen.
      commit();
      if (matchMedia("(pointer: coarse)").matches) field.blur();
      else rewrite();
    } else if (event.key === "Escape") {
      const { before, text } = editing!;
      clearTimeout(typing);
      if (field.value === text && before[0] === goal[0] && before[1] === goal[1]) return;
      // A sheet around it stays open: this Escape was for the price.
      event.preventDefault();
      event.stopPropagation();
      go(...before, TYPED, [true, true]);
      rewrite();
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      clearTimeout(typing);
      const price = field.value === editing!.text ? goal[end] : typed(end);
      take(end, clamp(stepFrom(price, event.key === "ArrowUp" ? 1 : -1, shelf), shelf.min, shelf.max));
      rewrite();
    }
  };

  /* Events --------------------------------------------------------------------------------------- */

  let seen: Event | undefined;
  const handle = (event: Event): void => {
    if (event === seen) return;
    seen = event;
    if (options.isDisabled) return;
    const target = event.target as HTMLInputElement;
    const field = fields.indexOf(target) as End | -1;
    const slider = sliders.indexOf(target) as End | -1;
    if (event.type === "keydown") {
      if (slider >= 0) onSliderKey(slider as End, event as KeyboardEvent);
      else if (field >= 0) onFieldKey(field as End, event as KeyboardEvent);
    } else if (event.type === "input") {
      if (slider >= 0) onSlide(slider as End);
      if (field < 0) return;
      beginTyping(field as End);
      // "0" is what an open end shows: typing behind it does not make 035.
      if (/^0\d/.test(target.value)) target.value = target.value.replace(/^0+(?=\d)/, "");
      clearTimeout(typing);
      typing = setTimeout(() => {
        if (editing?.end === field && target.value.trim()) commit();
      }, PAUSE);
    } else if (event.type === "focusin" && field >= 0) {
      beginTyping(field as End);
      // Its number may still be running: the field shows where it goes, or typing would land behind a number on the way.
      if (ends.isMoving && target.value !== editing!.text) {
        target.value = editing!.text;
        target.select();
      }
      // Safari puts the caret down after this event and would take the selection away.
      setTimeout(() => {
        if (document.activeElement === target && target.value === editing?.text) target.select();
      });
    } else if (event.type === "focusout" && field >= 0) endTyping();
  };
  const TYPES = ["keydown", "input", "focusin", "focusout"];
  for (const type of TYPES) root.addEventListener(type, handle);
  const onReset = (event: Event): void => {
    if (event.target === hidden[0]?.form) setTimeout(() => self.clear());
  };
  document.addEventListener("reset", onReset);

  const self: PriceRangeController = {
    get value() {
      return valueOf(...goal, shelf);
    },
    get count() {
      return count();
    },
    press: gesture.press,
    cancel: gesture.cancel,
    handle,
    clear() {
      const hadFocus = clearButton?.contains(document.activeElement);
      go(shelf.min, shelf.max, RUN);
      // The button is of no use any more. A finger needs no focus.
      if (hadFocus && !usesPointer(document)) moveFocus(sliders[1]);
    },
    nearest() {
      const next = nearestRange(shelf, valueOf(...goal, shelf));
      if (next) go(...endsOf(next, shelf), {}, [...isExact]);
    },
    show(value) {
      const next = endsOf(value, shelf);
      if (isHeld || editing || (next[0] === goal[0] && next[1] === goal[1])) return;
      if (!ends.isMoving) measure();
      goal = said = next;
      isExact[0] = isExact[1] = false;
      isLeaving = true;
      tell();
      fly(RUN);
      isLeaving = false;
    },
    refresh() {
      const now = source();
      if (now.some((value, i) => value !== known[i])) {
        known = now;
        const before = shelf;
        shelf = priceShelf(options);
        const isSameScale = before.min === shelf.min && before.max === shelf.max && before.counts.length === shelf.counts.length;
        goal = endsOf(isSameScale ? valueOf(...goal, before) : options.value, shelf);
        drawn = "";
        for (const slider of sliders) [slider.min, slider.max] = [String(shelf.min), String(shelf.max)];
        measure();
        ends.set(...goal);
        rest();
        if (isSameScale && !isPieces()) {
          bend = { from: before, to: shelf };
          shape.set(0);
          shape.to(1, { stiffness: 210, damping: 27, onRest: () => (bend = undefined) });
        } else draw();
      }
      const next = indexOf();
      if (next !== target) {
        target = next;
        measure();
        form.to(next, { stiffness: 150, damping: 23 });
      }
      for (const input of [...sliders, ...fields]) if (input) input.disabled = Boolean(options.isDisabled);
      if (options.isDisabled) gesture.cancel();
      tell();
    },
    destroy() {
      gesture.destroy();
      ends.stop();
      form.stop();
      shape.stop();
      rest();
      clearTimeout(typing);
      clearTimeout(speaking);
      for (const type of TYPES) root.removeEventListener(type, handle);
      document.removeEventListener("reset", onReset);
      controllers.delete(root);
    },
  };
  let target = indexOf();
  // The page may show another form than the options ask for by now: it was changed before this was attached.
  const shown = root.hasAttribute("data-pieces") ? 2 : lit.querySelector("[data-price-line]")?.getAttribute("d") ? 0 : 1;
  wasPieces = shown > 1;
  if (shown !== target) {
    measure();
    form.set(shown);
    form.to(target, { stiffness: 150, damping: 23 });
  }
  // The same for the products.
  const drawnAs = (name: string, svg: Element = lit): string => svg.querySelector(`[data-price-${name}]`)?.getAttribute("d") ?? "";
  const isDrawn =
    shown === 2
      ? dotPaths(shelf, valueOf(...goal, shelf)).every((path, i) => path === drawnAs(i ? "in" : "out", dots))
      : shown === 1
        ? graphPaths(shelf, 1).solid === drawnAs("solid")
        : graphPaths(shelf, 0).area === drawnAs("area");
  if (!isSameScale || !isDrawn) {
    known = [];
    self.refresh();
  }
  controllers.set(root, self);
  return self;
}
