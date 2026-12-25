// Two amounts of the same money in two currencies, and the way from one side to the other. Reads its parts by attribute:
//   [data-currency-swap]
//     [data-currency-sides]                   a grid with two equal rows; its row gap is the way between the sides
//       [data-currency-side="EUR"] twice      what is paid stands first
//         [data-currency-coin]                optional: the symbol
//         [data-currency-code]                optional: the letters, one text node
//         [data-currency-figure]
//           [data-currency-text]              the amount, one text node
//           input[data-currency-field]        the real field over it; while it has focus it shows its own text
//       [data-currency-turn]                  the button that changes the sides, between them
//     [data-currency-rate]                    optional: the rate, one text node
//     [data-currency-unit="from | to"]        optional: the codes beside the rate
//     svg[data-currency-line] > path, circle  optional: the last days
//     [data-currency-pick="EUR"]              optional: buttons that choose what is received
// State: data-role="pay | get" on a side, data-over="front | back" on a side in flight, aria-pressed on the picks, --currency-swap-turns on the root.
import { clamp, reducesMotion, samplesDuration, springCurve, springValue, tick, waitFirst } from "../gestures/index.tsx";
import { amountText, cleanAmount, convertMinor, currencyDigits, currencySymbol, decimalSign, formatMoney, readAmount } from "../money/index.tsx";
import { changesAtOnce, openStage, readText, writeText, type Stage } from "../text-transition/stage.ts";
import { rollNumber, stopNumberRoll } from "../text-transition/index.tsx";
import { trendLine } from "./line.ts";
import { formatRate, trendPoints } from "./rate.ts";

export interface CurrencySwapValue {
  /** What is paid. ISO 4217 codes. */
  from: string;
  to: string;
  /** What is paid, in the smallest unit of `from`. */
  amount: number;
}

export interface CurrencySwapOptions {
  locale?: string;
  /** How much of `to` one `from` is. */
  rate: (from: string, to: string) => number;
  /** The rate of the last days, oldest first. */
  trend?: (from: string, to: string) => readonly number[];
  /** Digits before the decimal sign. @default 9 */
  maxLength?: number;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  /** Name of a field. It changes when the sides do. */
  fieldLabel?: (currency: string, role: "pay" | "get") => string;
  /** Typed, turned around or another currency. `received` is in the smallest unit of `to`. */
  onChange?: (value: CurrencySwapValue, received: number) => void;
}

export interface CurrencySwapController {
  readonly value: CurrencySwapValue;
  readonly received: number;
  /** `click` on the button or on a pick. */
  press(event: Event): void;
  /** `focus`, `blur` and `input` of the two fields. */
  edit(event: Event): void;
  swap(): void;
  /** Another currency to receive. The one that is paid: turns around. */
  pick(currency: string): void;
  /** Someone else changed the value: it is shown and not reported. */
  show(value: CurrencySwapValue): void;
  /** The rate or the language changed. */
  refresh(): void;
  destroy(): void;
}

interface Side {
  element: HTMLElement;
  field: HTMLInputElement;
  text: HTMLElement;
  coin: HTMLElement | null;
  code: HTMLElement | null;
  currency: string;
  /** What the coin and the letters show. */
  shown: string;
  amount: number;
}

/** After the sides: the rate and the line. After a new currency: the amount, then the rate. */
const RATE_AFTER_SWAP = 260;
const AMOUNT_AFTER_PICK = 110;
const RATE_AFTER_PICK = 260;
const RATE_AFTER_TYPING = 150;
const STAGGER = 34;

const controllers = new WeakMap<HTMLElement, CurrencySwapController>();

export function attachCurrencySwap(root: HTMLElement, options: CurrencySwapOptions): CurrencySwapController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const document = root.ownerDocument;
  const row = root.querySelector<HTMLElement>("[data-currency-sides]")!;
  const turn = row.querySelector<HTMLElement>("[data-currency-turn]");
  const rate = root.querySelector<HTMLElement>("[data-currency-rate]");
  const line = root.querySelector<SVGSVGElement>("[data-currency-line]");
  const path = line?.querySelector("path");
  const bend = path && trendLine(path, line!.querySelector("circle"));
  const sides = [...row.querySelectorAll<HTMLElement>("[data-currency-side]")].map((element): Side => {
    const currency = element.dataset.currencySide!;
    const field = element.querySelector<HTMLInputElement>("[data-currency-field]")!;
    return {
      element,
      field,
      text: element.querySelector<HTMLElement>("[data-currency-text]")!,
      coin: element.querySelector<HTMLElement>("[data-currency-coin]"),
      code: element.querySelector<HTMLElement>("[data-currency-code]"),
      currency,
      shown: currency,
      amount: readAmount(cleanAmount(field.value, { digits: currencyDigits(currency), maxLength: 15, locale: options.locale }), currency),
    };
  });
  /** In the order of the page. The way between them is `go`: 0 as they stand, 1 the other way round. */
  let [first, second] = sides as [Side, Side];
  let isTurned = false;
  let front: Side = first;
  let turns = 0;
  /** The side whose amount was typed. The other one follows from it. */
  let base = first;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const pays = (): Side => (isTurned ? second : first);
  const gets = (): Side => (isTurned ? first : second);
  const buzz = (ms: number): void => {
    if (!options.isSilent) tick(ms);
  };
  const valueNow = (): CurrencySwapValue => ({ from: pays().currency, to: gets().currency, amount: pays().amount });
  const report = (): void => options.onChange?.(valueNow(), gets().amount);
  const rateNow = (): number => options.rate(pays().currency, gets().currency) || 0;

  /* The way across: both sides are one spring, so a second press turns them around where they are, with the speed they have. */

  let gap = 0;
  const pose = (side: Side, way: number, at: number): Record<string, string | number> => {
    const lift = Math.sin(Math.PI * clamp(at, 0, 1));
    const isFront = side === front;
    return {
      transform: at === 0 ? "none" : `translateY(${way * at * 100}%) translateY(${way * at * gap}px) scale(${1 + lift * (isFront ? 0.05 : -0.05)})`,
      opacity: isFront ? 1 : 1 - 0.35 * lift,
    };
  };
  const go = springValue(0, {
    precision: 0.002,
    pose: (at) => [
      [first.element, pose(first, 1, at)],
      [second.element, pose(second, -1, at)],
    ],
  });
  /** Everything stands still: the page gets the order that people see, so the keyboard goes from the top to the bottom. */
  const settle = (): void => {
    for (const { element } of sides) element.removeAttribute("data-over");
    if (!isTurned) return clear();
    // Moving a field takes the focus away from it. It can wait for the next time.
    if (sides.some(({ element }) => element.contains(document.activeElement))) return;
    if (turn && turn.parentElement === row) {
      turn.before(second.element);
      turn.after(first.element);
    } else first.element.before(second.element);
    [first, second] = [second, first];
    isTurned = false;
    go.set(0);
    clear();
  };
  const clear = (): void => {
    for (const { element } of sides) for (const name of ["transform", "opacity"]) element.style.removeProperty(name);
  };

  /* What the sides say */

  const plain = (side: Side): string => formatMoney(side.amount, { currency: side.currency, locale: options.locale, isPlain: true });
  const figure = (side: Side, delay: number): void => {
    const isEdited = side.field === document.activeElement;
    const next = plain(side);
    if (isEdited || delay < 0) {
      stopNumberRoll(side.text);
      writeText(side.text, next);
    } else rollNumber(side.text, next, { motion: "step", stagger: STAGGER, delay, decimal: decimalSign(options.locale), value: side.amount });
    side.element.style.setProperty("--currency-swap-length", String(next.length));
    if (!isEdited) side.field.value = typed(side);
  };
  const typed = (side: Side): string => amountText(side.amount, side.currency).replace(".", decimalSign(options.locale));
  const follow = (): void => {
    const other = base === first ? second : first;
    const by = rateNow();
    if (base === pays()) other.amount = convertMinor(base.amount, by, base.currency, other.currency);
    else other.amount = by ? convertMinor(base.amount, 1 / by, base.currency, other.currency) : 0;
  };
  const showRate = (delay: number, isNew: boolean): void => {
    clearTimeout(timer);
    const run = (): void => {
      timer = undefined;
      const by = rateNow();
      for (const unit of root.querySelectorAll<HTMLElement>("[data-currency-unit]")) {
        const next = unit.dataset.currencyUnit === "to" ? gets().currency : pays().currency;
        if (readText(unit) === next) continue;
        writeText(unit, next);
        play(unit, 420, 34, 0, (at) => ({ opacity: clamp(at, 0, 1), transform: `translateY(${5 * (1 - at)}px)` }));
      }
      if (rate) rollNumber(rate, formatRate(by, options.locale), { motion: "step", stagger: 26, decimal: decimalSign(options.locale), value: by });
      if (isNew) draw();
    };
    if (delay && !reducesMotion()) timer = setTimeout(run, delay);
    else run();
  };
  /** Who is who now. */
  const name = (): void => {
    for (const side of sides) {
      const role = side === pays() ? "pay" : "get";
      side.element.dataset.role = role;
      const label = options.fieldLabel?.(side.currency, role);
      if (label) side.field.setAttribute("aria-label", label);
    }
    for (const button of root.querySelectorAll<HTMLElement>("[data-currency-pick]"))
      button.setAttribute("aria-pressed", String(button.dataset.currencyPick === gets().currency));
  };
  const draw = (): void => {
    const points = bend && options.trend?.(pays().currency, gets().currency);
    if (!line || !points) return;
    const [, , width, height] = line.getAttribute("viewBox")!.split(" ").map(Number) as [number, number, number, number];
    bend!.to(trendPoints(points, width, height));
  };

  /* A new currency: the coin turns over, the letters change one after the other. */

  const change = (side: Side, currency: string): void => {
    side.currency = currency;
    side.element.dataset.currencySide = currency;
    if (side.coin) flip(side.coin, currencySymbol({ currency, locale: options.locale }));
    if (side.code) spell(side.code, currency);
    side.shown = currency;
  };

  const self: CurrencySwapController = {
    get value() {
      return valueNow();
    },
    get received() {
      return gets().amount;
    },
    press(event) {
      const target = event.target as Element;
      if (options.isDisabled) return;
      if (turn?.contains(target)) return self.swap();
      const currency = target.closest<HTMLElement>("[data-currency-pick]")?.dataset.currencyPick;
      if (currency) self.pick(currency);
    },
    edit(event) {
      const side = sides.find(({ field }) => field === event.target);
      if (!side || options.isDisabled) return;
      const { field } = side;
      if (event.type.startsWith("focus")) {
        stopNumberRoll(side.text);
        field.select();
        return;
      }
      if (event.type !== "input") {
        field.value = typed(side);
        writeText(side.text, plain(side));
        return;
      }
      const sign = decimalSign(options.locale);
      const text = cleanAmount(field.value, { digits: currencyDigits(side.currency), maxLength: options.maxLength ?? 9, locale: options.locale });
      const next = text.replace(".", sign);
      if (field.value !== next) field.value = next;
      side.amount = readAmount(text, side.currency);
      base = side;
      follow();
      figure(first, 0);
      figure(second, 0);
      report();
    },
    swap() {
      if (options.isDisabled) return;
      turnAround();
      report();
    },
    pick(currency) {
      if (options.isDisabled || currency === gets().currency) return;
      if (currency === pays().currency) return self.swap();
      buzz(8);
      base = pays();
      change(gets(), currency);
      follow();
      figure(gets(), AMOUNT_AFTER_PICK);
      name();
      showRate(RATE_AFTER_PICK, true);
      report();
    },
    show(value) {
      const now = valueNow();
      if (value.from === now.from && value.to === now.to && value.amount === now.amount) return;
      const isSwapped = value.from === now.to && value.to === now.from;
      if (isSwapped) turnAround();
      const [from, to] = [pays(), gets()];
      const isNew = from.currency !== value.from || to.currency !== value.to;
      if (from.currency !== value.from) change(from, value.from);
      if (to.currency !== value.to) change(to, value.to);
      if (from.amount !== value.amount) {
        from.amount = value.amount;
        base = from;
      }
      follow();
      figure(from, isNew ? AMOUNT_AFTER_PICK : 0);
      figure(to, (isNew ? AMOUNT_AFTER_PICK : 0) + 65);
      name();
      if (isNew) showRate(RATE_AFTER_PICK, true);
    },
    refresh() {
      follow();
      figure(first, 0);
      figure(second, 0);
      // One is on its way already, and it reads the rate when it comes.
      if (timer === undefined) showRate(RATE_AFTER_TYPING, false);
    },
    destroy() {
      clearTimeout(timer);
      go.stop();
      bend?.stop();
      clear();
      for (const side of sides) {
        stopNumberRoll(side.text);
        if (side.code) endSpell(side.code);
      }
      if (rate) stopNumberRoll(rate);
      controllers.delete(root);
    },
  };

  function turnAround(): void {
    if (!go.isMoving) {
      // What is received comes up in front.
      front = gets();
      gap = parseFloat(getComputedStyle(row).rowGap) || 0;
      for (const side of sides) side.element.dataset.over = side === front ? "front" : "back";
    }
    isTurned = !isTurned;
    buzz(10);
    root.style.setProperty("--currency-swap-turns", String(++turns));
    follow();
    figure(first, 0);
    figure(second, 0);
    name();
    go.to(isTurned ? 1 : 0, { stiffness: 210, damping: 23, onRest: settle });
    showRate(RATE_AFTER_SWAP, true);
  }

  controllers.set(root, self);
  return self;
}

/** A spring from 0 to 1, played by the browser. */
function play(element: Element, stiffness: number, damping: number, wait: number, pose: (at: number) => Keyframe): Animation | undefined {
  if (reducesMotion() || typeof element.animate !== "function") return undefined;
  const samples = springCurve(stiffness, damping);
  return element.animate(...waitFirst(samples.map(pose), samplesDuration(samples), wait));
}

/** Edge-on the symbol changes. */
function flip(coin: HTMLElement, symbol: string): void {
  if (readText(coin) === symbol) return;
  for (const animation of coin.getAnimations?.() ?? []) animation.cancel();
  if (changesAtOnce(coin)) return writeText(coin, symbol);
  const turn = (degrees: number): Keyframe => ({ transform: `perspective(160px) rotateY(${degrees}deg)` });
  const away = coin.animate([turn(0), turn(90)], { duration: 120, easing: "cubic-bezier(0.4, 0, 1, 1)" });
  const change = (): void => {
    writeText(coin, symbol);
    away.onfinish = away.oncancel = null;
  };
  away.oncancel = change;
  away.onfinish = () => {
    change();
    play(coin, 300, 19, 0, (at) => turn(-90 * (1 - at)));
  };
}

const spelling = new WeakMap<HTMLElement, { stage: Stage; timer: ReturnType<typeof setTimeout> }>();
function endSpell(element: HTMLElement): void {
  const run = spelling.get(element);
  if (!run) return;
  spelling.delete(element);
  clearTimeout(run.timer);
  run.stage.close();
}

/** Letters change one after the other, those that stay move over. */
function spell(element: HTMLElement, next: string): void {
  const old = readText(element);
  endSpell(element);
  if (old === next) return;
  if (changesAtOnce(element)) return writeText(element, next);
  const lefts = lettersOf(element);
  writeText(element, next);
  const places = lettersOf(element);
  const stage = openStage(element);
  let changed = 0;
  let end = 0;
  const letter = (text: string, left: number): HTMLElement => {
    const node = element.ownerDocument.createElement("span");
    node.textContent = text;
    node.style.cssText = `position:absolute;top:0;left:${left}px`;
    stage.node.append(node);
    return node;
  };
  const put = (animation: Animation | undefined): void => {
    if (animation) end = Math.max(end, Number(animation.effect!.getComputedTiming().endTime));
  };
  for (let i = 0; i < Math.max(old.length, next.length); i++) {
    const [was, is] = [old[i], next[i]];
    if (was === is) {
      const way = lefts[i]! - places[i]!;
      put(play(letter(is!, places[i]!), 420, 34, 60, (at) => ({ transform: `translateX(${way * (1 - at)}px)` })));
      continue;
    }
    const late = 60 + changed++ * 45;
    if (was) {
      const [frames, timing] = waitFirst(
        [
          { transform: "none", opacity: 1, easing: "ease-out" },
          { transform: "translateY(-60%)", opacity: 0 },
        ],
        160,
        late,
      );
      put(letter(was, lefts[i]!).animate(frames, { ...timing, fill: "forwards" }));
    }
    if (is) put(play(letter(is, places[i]!), 420, 28, late, (at) => ({ transform: `translateY(${70 * (1 - at)}%)`, opacity: clamp(at * 1.5, 0, 1) })));
  }
  spelling.set(element, { stage, timer: setTimeout(() => endSpell(element), end) });
}

/** Left edge of every letter inside the element, page transforms taken out. */
function lettersOf(element: HTMLElement): number[] {
  const node = element.firstChild as Text;
  const box = element.getBoundingClientRect();
  const seen = box.width / (element.offsetWidth || 1) || 1;
  const range = element.ownerDocument.createRange();
  return [...node.data].map((_, i) => {
    range.setStart(node, i);
    range.setEnd(node, i + 1);
    return (range.getBoundingClientRect().left - box.left) / seen;
  });
}
