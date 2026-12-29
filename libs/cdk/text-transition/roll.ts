// `rollNumber`: every digit is a wheel on a spring. A new value only moves the target of each wheel, so a number that changes
// again while it turns keeps its speed.
// - A column belongs to a place (units, tens, first decimal …), not to a position in the string: 999 → 1,000 adds a column and
//   a separator on the left, the others turn on. In a text of several numbers ("1 h 59 min") every number has its own places.
// - `motion: "step"` goes straight to the next digit: its wheel has only the rows it has shown, not the ten digits.
// - `delay` and `stagger` let the changed digits start one after the other, and one number after another.
// - In a font whose digits are not equally wide, a place travels to the width of its new digit instead of taking it at once.
// - One frame loop for all numbers of the page; none runs while they rest.
// - Ends as plain text (stage.ts). `tabular-nums` and `font-kerning: none` on the element keep the last frame and the text equal.
import { spring } from "../effects/loop.ts";
import { changesAtOnce, openStage, readText, textNodeOf, widthOf, writeText, type Stage } from "./stage.ts";

export interface RollNumberOptions {
  /** The number behind the text. It picks the direction; without it the direction comes from the digits. */
  value?: number;
  /** The number on screen before, needed with `value` for the first change only. */
  previousValue?: number;
  /** Decimal separator in `text`. @default "." */
  decimal?: string;
  /** `"turn"` passes the digits in between, `"step"` goes from the old digit straight to the new one. @default "turn" */
  motion?: "turn" | "step";
  /** Milliseconds before anything moves, so that several numbers can change one after the other. @default 0 */
  delay?: number;
  /** Milliseconds from one changed digit to the next, left to right. Leave it out while a finger holds the value. @default 0 */
  stagger?: number;
  /**
   * What keeps a digit the same digit. `"point"`: its distance from the decimal sign, for values. `"start"`: its distance from the
   * first digit, for a number being typed: a new digit joins at the end. @default "point"
   */
  align?: "point" | "start";
  /** A CSS colour the digits that change light up in, then lose. The number itself has to say more or less in another way too. */
  tint?: string;
}

interface Column {
  readonly key: string;
  readonly node: HTMLElement;
  /** Zero digit of the script this wheel shows (`0`, `٠` …); undefined for a sign, a separator and a stepping wheel. */
  readonly zero: number | undefined;
  /** What is on the rows of a stepping wheel, by row; undefined for the others. */
  rows: Map<number, string> | undefined;
  /** Seconds until it may start. */
  wait: number;
  /** Position in digits and speed in digits per second. */
  readonly turn: [number, number];
  target: number;
  shown: number | undefined;
  stiffness: number;
  /** Share of the natural width, 0..1, and its speed. */
  readonly open: [number, number];
  openTarget: 0 | 1;
  width: number;
  /** Only where digits have different widths: the width of the place in px, and its speed. */
  readonly wide: [number, number];
  /** 0: the place is as wide as what it shows. */
  wideTarget: number;
  light: Animation | undefined;
}

interface Roll {
  readonly stage: Stage;
  readonly isStepping: boolean;
  columns: Column[];
  leaving: Column[];
  value: number;
  /** Until then digits are lit. The wheels may rest already: then it needs no frames, only the end. */
  litUntil: number;
  tint: string | undefined;
  /** Widths of 0 to 9, where they differ. */
  readonly digits: readonly number[] | undefined;
  rest: ReturnType<typeof setTimeout> | undefined;
  readonly isRtl: boolean;
  /** The text the columns were last put in order for, its digits as 0. Right-to-left only. */
  shape: string | undefined;
}

const rolls = new Map<HTMLElement, Roll>();
const lastValues = new WeakMap<HTMLElement, number>();
let frame = 0;
let last = 0;

/** Fastest wheel, in rows per 60 Hz frame. Above it digits seem to stand still or turn backwards. */
const TOP_SPEED = 0.65;
/** How long a digit that changed keeps its light, in ms. */
const LIT = 1100;

/** Springs of a stepping wheel and of the place it takes. */
const STEP = 420;
const STEP_OPEN = 320;
/** An empty row that is as high as the others. */
const NOTHING = "\u200b";

const mod = (n: number): number => ((n % 10) + 10) % 10;
const DIGIT = /\p{Nd}/u;
/** Marks and letters that would reorder single columns. */
const RIGHT_TO_LEFT = /[\u0590-\u065f\u066e-\u06ef\u06fa-\u08ff\u200f\u061c]/;

/** The digits of a script stand in a row of ten: the zero is the first of them. */
function zeroOf(digit: string): number {
  const code = digit.codePointAt(0)!;
  let zero = code;
  while (code - zero < 9 && DIGIT.test(String.fromCodePoint(zero - 1))) zero--;
  return zero;
}

const LOOK = [
  "font-style",
  "font-weight",
  "font-stretch",
  "font-size",
  "font-family",
  "font-variant-numeric",
  "font-feature-settings",
  "font-variation-settings",
  "letter-spacing",
];
/** Widths of the ten digits by look, undefined where they are equal. Measured once: a number that rolls again costs no layout. */
const looks = new Map<string, readonly number[] | undefined>();
let isListening = false;

const lookOf = (element: HTMLElement, zero: number): string => {
  const style = getComputedStyle(element);
  return zero + LOOK.map((name) => style.getPropertyValue(name)).join("|");
};

function measureDigits(stage: Stage, look: string, zero: number): readonly number[] | undefined {
  if (looks.has(look)) return looks.get(look);
  const document = stage.node.ownerDocument;
  if (!isListening) {
    isListening = true;
    // Measured in the fallback font so far.
    document.fonts?.addEventListener?.("loadingdone", () => looks.clear());
  }
  const probe = document.createElement("span");
  probe.style.cssText = "position:absolute;visibility:hidden;display:flex;white-space:pre";
  for (let digit = 0; digit < 10; digit++)
    probe.append(Object.assign(document.createElement("span"), { textContent: String.fromCodePoint(zero + digit), style: "flex:none" }));
  stage.node.append(probe);
  const widths = ([...probe.children] as HTMLElement[]).map(widthOf);
  probe.remove();
  const isEven = Math.max(...widths) - Math.min(...widths) < 0.02;
  looks.set(look, isEven ? undefined : widths);
  return looks.get(look);
}

interface Glyph {
  text: string;
  key: string;
}

/** Between two digits it says that they belong to two numbers: "1 h 59 min", "12/20", "9:59". */
const DIVIDES = /[\p{L}/:]/u;

/** The characters of a formatted number, each with the place it stands for. */
function glyphsOf(text: string, decimal: string, isFromStart: boolean): Glyph[] {
  const chars = [...text];
  const isDigit = chars.map((char) => DIGIT.test(char));
  const first = isDigit.indexOf(true);
  const end = isDigit.lastIndexOf(true);
  if (!isFromStart && first >= 0) {
    // Several numbers: each has places of its own, counted from the last number on, so the words between them stand still.
    const starts = [0];
    let hasWord = false;
    for (let i = first; i <= end; i++) {
      if (DIVIDES.test(chars[i]!)) hasWord = true;
      else if (isDigit[i] && hasWord) {
        starts.push(i);
        hasWord = false;
      }
    }
    if (starts.length > 1)
      return starts.flatMap((start, n) =>
        // The last number is named as if it stood alone: "59 min" turns on when "1 h" comes before it.
        glyphsOf(chars.slice(start, starts[n + 1]).join(""), decimal, false).map((glyph) => ({ ...glyph, key: `${starts.length - 1 - n || ""}${glyph.key}` })),
      );
  }
  if (first < 0) return chars.map((char, i) => ({ text: char, key: `p${chars.length - i}${char}` }));
  const point = chars.lastIndexOf(decimal, end);
  const comma = point > first ? point : end + 1;
  // From the start a separator belongs to the digits before it: when it moves on, one closes and the next one opens.
  let place = isFromStart ? 0 : isDigit.slice(first, comma).filter(Boolean).length;
  return chars.map((char, i) => {
    let key: string;
    if (i < first) key = `p${first - i}${char}`;
    else if (i > end) key = `s${i - end}${char}`;
    else if (i === comma) key = `.${char}`;
    else if (i > comma) key = `f${i - comma}`;
    else if (isDigit[i]) key = isFromStart ? `d${++place}` : `i${place--}`;
    else key = `g${place}${char}`;
    return { text: char, key };
  });
}

/** Rough size of a number from its digits and its minus; good enough to tell up from down. */
const sizeOf = (text: string, decimal: string): number => {
  let out = "";
  for (const char of text) {
    if (DIGIT.test(char)) out += char.codePointAt(0)! - zeroOf(char);
    else if (char === decimal) out += ".";
  }
  return (parseFloat(out) || 0) * (/[-\u2212]\P{Nd}*\p{Nd}/u.test(text) ? -1 : 1);
};

function createColumn(stage: Stage, glyph: Glyph, isStepping: boolean): Column {
  const document = stage.node.ownerDocument;
  const node = document.createElement("span");
  node.style.cssText = "position:relative;display:block;flex:none;overflow-y:clip;white-space:pre";
  const at = {
    key: glyph.key,
    node,
    wait: 0,
    turn: [0, 0] as [number, number],
    shown: undefined,
    open: [1, 0] as [number, number],
    openTarget: 1 as const,
    width: 0,
    wide: [0, 0] as [number, number],
    wideTarget: 0,
    light: undefined,
  };
  if (isStepping) {
    for (const _ of [0, 1]) node.append(Object.assign(document.createElement("span"), { style: "position:absolute;inset:0;display:block" }));
    // Holds the width.
    node.append(Object.assign(document.createElement("span"), { style: "display:block;visibility:hidden", textContent: glyph.text }));
    return { ...at, zero: undefined, rows: new Map([[0, glyph.text]]), target: 0, stiffness: STEP };
  }
  const zero = DIGIT.test(glyph.text) ? zeroOf(glyph.text) : undefined;
  const face = document.createElement("span");
  face.style.display = "block";
  node.append(face);
  if (zero === undefined) face.textContent = glyph.text;
  else {
    const next = document.createElement("span");
    next.style.cssText = "position:absolute;inset:0;display:block";
    node.append(next);
  }
  return { ...at, zero, rows: undefined, target: 0, stiffness: 112 };
}

function draw(column: Column): void {
  const { zero, rows } = column;
  if (zero === undefined && !rows) return;
  const row = Math.floor(column.turn[0]);
  const part = column.turn[0] - row;
  const [face, next] = column.node.children as unknown as [HTMLElement, HTMLElement];
  if (column.shown !== row) {
    column.shown = row;
    const at = (n: number): string => (rows ? rows.get(n) || NOTHING : String.fromCodePoint(zero! + mod(n)));
    face.textContent = at(row);
    next.textContent = at(row + 1);
  }
  face.style.transform = `translateY(${-part * 100}%)`;
  next.style.transform = `translateY(${(1 - part) * 100}%)`;
}

/** The place is as wide as `wide` says; what it shows stands in its middle. */
function drawWide(column: Column): void {
  const { node } = column;
  column.width = column.wide[0];
  if (node.style.display !== "flex") {
    node.style.display = "flex";
    node.style.justifyContent = "center";
    for (const face of node.children as unknown as HTMLElement[])
      if (face.style.position) Object.assign(face.style, { display: "flex", justifyContent: "center" });
  }
  if (!column.rows || column.open[0] >= 1) node.style.width = `${column.width}px`;
}

/** Gives every place the width it goes to. `isAtOnce`: it has it already. */
function widen(roll: Roll, glyphs: readonly Glyph[], isAtOnce: boolean): void {
  roll.columns.forEach((column, i) => {
    const { text } = glyphs[i]!;
    const isNew = !column.wideTarget;
    column.wideTarget = DIGIT.test(text) ? roll.digits![text.codePointAt(0)! - zeroOf(text)]! : column.wideTarget || widthOf(column.node);
    if (isNew || isAtOnce) column.wide[0] = column.wideTarget;
  });
  // Read first, written after.
  for (const column of roll.columns) drawWide(column);
}

/** A column that comes or goes slides out under the edge it is next to (the mask of the stage cuts it), not over its neighbour. */
function drawWidth(column: Column): void {
  const open = Math.max(0, Math.min(1, column.open[0]));
  column.node.style.opacity = String(open);
  if (column.rows) {
    // It turns in and out as well, so it is cut on both sides and covers no neighbour.
    column.node.style.width = open < 1 || column.wideTarget ? `${open * column.width}px` : "";
    column.node.style.overflowX = open < 1 ? "clip" : "";
    return;
  }
  column.node.style.setProperty(/^[pig]/.test(column.key) ? "margin-left" : "margin-right", `${(open - 1) * column.width}px`);
}

/**
 * The next thing a stepping wheel shows. Returns whether it is another one. All wheels of a number turn the way the number goes, also one
 * that returns to the digit it has just left (44, 55, 64): digits that go up beside digits that go down say nothing about the number.
 */
function stepTo(column: Column, text: string, direction: 1 | -1): boolean {
  const rows = column.rows!;
  if (rows.get(column.target) === text) return false;
  const isSeen = (row: number): boolean => rows.has(row) && Math.abs(column.turn[0] - row) < 0.98;
  let row = column.target + direction;
  // Where it is going to has not come into sight: that row takes the new text, or the row before it has it already.
  if ((column.target - column.turn[0]) * direction > 0 && !isSeen(column.target)) row -= rows.get(row - 2 * direction) === text ? 2 * direction : direction;
  // A row somebody sees never changes its text.
  while (rows.get(row) !== text && isSeen(row)) row += direction;
  rows.set((column.target = row), text);
  column.shown = undefined;
  if (text) column.node.lastElementChild!.textContent = text;
  return true;
}

function lightUp(roll: Roll, column: Column, tint: string): void {
  column.light?.cancel();
  column.light = column.node.animate({ color: [tint, tint, "currentcolor"], offset: [0, 0.4, 1] }, { duration: LIT });
  roll.litUntil = performance.now() + LIT;
}

const widens = (column: Column): boolean => column.wideTarget !== 0 && column.wide[0] !== column.wideTarget;
const rests = (column: Column): boolean =>
  column.turn[0] === column.target && column.open[0] === column.openTarget && !column.turn[1] && !column.open[1] && !widens(column);

/**
 * In a right-to-left line "12 rooms" is "rooms 12" and "-5" is "5-": the columns stand in the order the browser gives the text. Read
 * only when more than digits changed.
 */
function arrange(roll: Roll, text: string): void {
  const shape = text.replace(/\p{Nd}/gu, "0");
  if (shape === roll.shape) return;
  roll.shape = shape;
  const node = textNodeOf(roll.stage.node.parentElement!);
  const range = node.ownerDocument.createRange();
  let at = 0;
  const places = roll.columns.map((column, i) => {
    range.setStart(node, at);
    range.setEnd(node, (at += [...text][i]!.length));
    return { node: column.node, left: range.getBoundingClientRect().left };
  });
  places.sort((a, b) => a.left - b.left).forEach((place, i) => (place.node.style.order = String(i)));
  // One that goes stays beside its neighbour.
  const going = new Set<Element | null>(roll.leaving.map((column) => column.node));
  for (const { node: leaving } of roll.leaving) {
    let next = leaving.nextElementSibling;
    while (going.has(next) && next) next = next.nextElementSibling;
    leaving.style.order = (next as HTMLElement | null)?.style.order ?? roll.columns.at(-1)?.node.style.order ?? "";
  }
}

/**
 * Puts the columns of `text` in place. `direction` undefined: they stand on their digits at once. Returns how wide the number is on
 * screen when columns come or go. Only then widths are read: a price that ticks costs no layout.
 */
function place(roll: Roll, text: string, options: RollNumberOptions, direction: 1 | -1 | undefined): number | undefined {
  const { stage, isStepping } = roll;
  const old = [...roll.columns, ...roll.leaving];
  const { decimal = ".", delay = 0, stagger = 0, align } = options;
  const had = new Map([...roll.leaving, ...roll.columns].map((column) => [column.key, column]));
  const still = new Set([...had.values()].filter((column) => rests(column) && !column.wait));
  const glyphs = glyphsOf(text, decimal, align === "start");
  // A stepping column that goes keeps its place between its neighbours: the sign of the currency stays in front of it.
  const keys = new Set(glyphs.map((glyph) => glyph.key));
  const going = new Set<Element | null>(isStepping ? [...had.values()].filter((column) => !keys.has(column.key)).map((column) => column.node) : []);
  const nextOf = (node: Element): Element | null => {
    let next = node.nextElementSibling;
    while (next && going.has(next)) next = next.nextElementSibling;
    return next;
  };
  const columns: Column[] = [];
  const created: Column[] = [];
  const changed: Column[] = [];
  let after: Element | null = null;
  for (let i = glyphs.length - 1; i >= 0; i--) {
    const glyph = glyphs[i]!;
    let column = had.get(glyph.key);
    let isNew = false;
    const isWheel = DIGIT.test(glyph.text);
    if (column && (isStepping || ((column.zero !== undefined) === isWheel && (!isWheel || column.zero === zeroOf(glyph.text))))) had.delete(glyph.key);
    else {
      isNew = true;
      created.push((column = createColumn(stage, glyph, isStepping)));
    }
    column.openTarget = 1;
    if (isStepping) {
      if (direction && isNew) {
        column.rows!.set(-direction, "");
        column.turn[0] = -direction;
        changed.push(column);
      } else if (direction && stepTo(column, glyph.text, direction)) changed.push(column);
      draw(column);
    } else if (isWheel) {
      column.stiffness = Math.max(64, 112 - columns.length * 7);
      const digit = glyph.text.codePointAt(0)! - column.zero!;
      // A new column stands on its digit and opens; only columns that were there turn.
      if (!direction || isNew) column.turn[0] = column.target = digit;
      else {
        const now = mod(column.target);
        if (now !== digit) column.target += direction > 0 ? mod(digit - now) : -mod(now - digit);
        // Whole turns nobody can read are left out.
        const gap = column.target - column.turn[0];
        if (Math.abs(gap) >= 10) column.turn[0] += Math.trunc(gap / 10) * 10;
      }
      draw(column);
    }
    if (column.node.parentNode !== stage.node || nextOf(column.node) !== after) stage.node.insertBefore(column.node, after);
    after = column.node;
    columns.unshift(column);
  }
  for (const column of had.values()) {
    column.openTarget = 0;
    if (isStepping) stepTo(column, "", direction ?? -1);
  }
  roll.leaving = [...had.values()];
  roll.columns = columns;
  if (roll.isRtl) arrange(roll, text);
  const { digits } = roll;
  const shown = digits && direction ? old.reduce((sum, column) => sum + Math.max(0, Math.min(1, column.open[0])) * column.width, 0) : undefined;
  if (digits) widen(roll, glyphs, !direction);
  if (!direction) return undefined;
  if (options.tint) {
    // One light at a time: up and down side by side say nothing.
    if (options.tint !== roll.tint) for (const column of roll.columns) column.light?.cancel();
    roll.tint = options.tint;
    for (const column of changed) lightUp(roll, column, options.tint);
  }
  let width = shown;
  if (created.length || had.size || old.some((column) => column.open[0] !== 1)) {
    for (const column of [...columns, ...roll.leaving]) column.width ||= parseFloat(getComputedStyle(column.node).width) || 0;
    width ??= old.reduce((sum, column) => sum + Math.max(0, Math.min(1, column.open[0])) * column.width, 0);
  }
  for (const column of created) {
    column.open[0] = 0;
    drawWidth(column);
  }
  if (!(delay || stagger)) return width;
  // What moves already goes on; the rest starts one after the other.
  for (const column of roll.leaving) if (still.has(column)) column.wait = delay / 1000;
  let turn = 0;
  for (const column of columns)
    if (!rests(column)) {
      const wait = (delay + turn++ * stagger) / 1000;
      if (still.has(column) || created.includes(column)) column.wait = wait;
      else column.wait = Math.min(column.wait, wait);
    }
  return width;
}

function step(column: Column, delta: number): boolean {
  if (column.wait > 0) {
    column.wait = Math.max(0, column.wait - delta);
    return true;
  }
  let moves = false;
  if ((column.zero !== undefined || column.rows) && (column.turn[0] !== column.target || column.turn[1])) {
    const from = column.turn[0];
    spring(column.turn, column.target, delta, column.stiffness);
    const limit = TOP_SPEED * Math.min(1, delta * 60);
    if (Math.abs(column.turn[0] - from) > limit) {
      column.turn[0] = from + Math.sign(column.turn[0] - from) * limit;
      column.turn[1] = Math.sign(column.turn[1]) * (limit / delta);
    }
    if (Math.abs(column.target - column.turn[0]) < 0.002 && Math.abs(column.turn[1]) < 0.02) {
      if (column.rows) {
        column.rows = new Map([[0, column.rows.get(column.target) ?? ""]]);
        column.target = 0;
        column.shown = undefined;
      }
      column.turn[0] = column.target = mod(column.target);
      column.turn[1] = 0;
    } else moves = true;
    draw(column);
  }
  if (widens(column)) {
    spring(column.wide, column.wideTarget, delta, column.stiffness);
    if (Math.abs(column.wideTarget - column.wide[0]) < 0.05 && Math.abs(column.wide[1]) < 1) {
      column.wide[0] = column.wideTarget;
      column.wide[1] = 0;
    } else moves = true;
    drawWide(column);
  }
  if (column.open[0] !== column.openTarget) {
    spring(column.open, column.openTarget, delta, column.rows ? STEP_OPEN : 220);
    if (Math.abs(column.openTarget - column.open[0]) < 0.004) {
      column.open[0] = column.openTarget;
      column.open[1] = 0;
    } else moves = true;
    drawWidth(column);
  }
  return moves;
}

function run(now: number): void {
  const delta = Math.min(0.034, Math.max(0.001, (now - last) / 1000));
  last = now;
  frame = 0;
  let isBusy = false;
  for (const [element, roll] of rolls) {
    if (roll.rest) continue;
    let moves = false;
    let width = 0;
    let resizes = false;
    for (const column of [...roll.columns, ...roll.leaving]) {
      if ((column.open[0] !== column.openTarget || widens(column)) && !column.wait) resizes = true;
      if (step(column, delta)) moves = true;
      width += Math.max(0, Math.min(1, column.open[0])) * column.width;
    }
    if (resizes) element.style.width = `${width}px`;
    roll.leaving = roll.leaving.filter((column) => column.open[0] > 0 || (column.node.remove(), false));
    if (moves && element.isConnected) isBusy = true;
    else if (roll.litUntil > now && element.isConnected) roll.rest = setTimeout(() => stopNumberRoll(element), roll.litUntil - now);
    else stopNumberRoll(element);
  }
  if (isBusy) frame = requestAnimationFrame(run);
}

/**
 * Rolls the digits of `element` to `text`, a formatted number (`$1,284.50`, `98 %`, `١٬٢٨٤`). The element is inline or
 * inline-block and holds the number alone; it carries the final text from the first frame on. Call it again at any time.
 */
export function rollNumber(element: HTMLElement, text: string, options: RollNumberOptions = {}): void {
  const old = readText(element);
  const decimal = options.decimal ?? ".";
  // A wheel passes the digits in between: below zero 5 to 2 counts down, though the number grows.
  const sizeFor = (value: number): number => (options.motion === "step" ? value : Math.abs(value));
  const size = options.value ?? sizeOf(text, decimal);
  let roll = rolls.get(element);
  // A value may count in cents what the text says in dollars: only a value is compared with a value.
  const known = options.value === undefined ? undefined : (roll?.value ?? options.previousValue ?? lastValues.get(element));
  const before = known ?? sizeOf(old, decimal);
  const isLess = sizeFor(known === undefined ? sizeOf(text, decimal) : size) < sizeFor(before);
  if (options.value !== undefined) lastValues.set(element, size);
  if (old === text) return;
  if (changesAtOnce(element) || !DIGIT.test(old) || RIGHT_TO_LEFT.test(old + text)) {
    stopNumberRoll(element);
    writeText(element, text);
    return;
  }
  if (!roll) {
    const zero = zeroOf(DIGIT.exec(old)![0]);
    const look = lookOf(element, zero);
    const stage = openStage(element);
    stage.node.style.cssText += ";inset:0 auto auto 0;display:flex;direction:ltr;mask:linear-gradient(transparent, #000 14%, #000 86%, transparent)";
    element.style.whiteSpace = "nowrap";
    rolls.set(
      element,
      (roll = {
        stage,
        isStepping: options.motion === "step",
        columns: [],
        leaving: [],
        value: before,
        litUntil: 0,
        tint: undefined,
        rest: undefined,
        digits: measureDigits(stage, look, zero),
        isRtl: getComputedStyle(element).direction === "rtl",
        shape: undefined,
      }),
    );
    place(roll, old, options, undefined);
  }
  clearTimeout(roll.rest);
  roll.rest = undefined;
  writeText(element, text);
  const width = place(roll, text, options, isLess ? -1 : 1);
  roll.value = size;
  // Columns come or go: the element grows with them instead of jumping to the new width.
  if (width !== undefined) element.style.width = `${width}px`;
  if (!frame) {
    last = performance.now();
    frame = requestAnimationFrame(run);
  }
}

/** Ends a running roll: the final number stands there at once. Call it when the element goes away. */
export function stopNumberRoll(element: HTMLElement): void {
  const roll = rolls.get(element);
  if (!roll) return;
  clearTimeout(roll.rest);
  rolls.delete(element);
  roll.stage.close();
}
