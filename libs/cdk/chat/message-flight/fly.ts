// A sent message travels from where it was written to its place in the conversation.
// Call `flyMessage(from)` right before the message is sent. It remembers where the text is, waits for the new message to appear,
// and lets a copy of its bubble fly there: the letters start exactly where they were typed. The conversation moves up with the same
// spring, so the bubble and the older messages arrive together. The copy sits next to the conversation, because a scroller would cut
// it off; the real bubble is in the page from the start, transparent until the copy lands.
// Other lines beside the field, such as the message that is answered, fly with it: mark both ends with `data-flight-line="<name>"`.
// Things that are sent with the text, such as files, fly to their places too: mark each with `data-flight-piece="<name>"`, beside the field
// and in the message. The row they stand in may scroll (`data-flight-row`): what is out of sight there comes from the side.
// `makeRoom(from)` does the same for a message you did not send: right before it is added, so the conversation moves up and it pops in.
// Everything runs as keyframes off the main thread. Browser only: import it for a handler, nothing runs at load.
import { clamp, cloneWithoutIds, directionOf, reducesMotion, samplesDuration, springSamples } from "../../gestures/index.tsx";
import { distanceFromBottom, scrollToBottom } from "../index.tsx";

export interface MessageFlightOptions {
  /** The scroller of the conversation. Without it, the nearest `[data-chat-viewport]` around `from`. */
  viewport?: HTMLElement | null;
  /** Selector of a message you sent. The next one that appears is the one that flies. @default '[data-role="user"]' */
  message?: string;
  /** Selector of the part that flies, inside the message. @default the message itself */
  bubble?: string;
  /** Selector of the text inside the bubble. @default the bubble itself */
  text?: string;
  /** How long to wait for the message, in milliseconds. @default 1000 */
  patience?: number;
}

/** Text as it is on screen: the start of its first line, halfway up. */
interface Line {
  x: number;
  y: number;
  size: number;
  isSingle: boolean;
}

interface Source extends Line {
  element: Element;
  text: string;
  /** Middle of the whole element, for a message without the same text. */
  middle: { x: number; y: number };
  color: string;
  font: string;
  lineHeight: number;
  width: number;
}

/** A line beside the field that is in the bubble too. */
interface Passenger extends Line {
  element: HTMLElement;
  color: string;
  width: number;
}

/** A file beside the field that is in the message too. */
interface Piece {
  name: string;
  /** Where its middle-start is. Left out: it could not be seen. */
  at?: { x: number; y: number } | undefined;
}

interface Waiting {
  /** Left out: nothing flies, the conversation only makes room. */
  source?: Source;
  /** By the name in `data-flight-line`. */
  passengers: Map<string, Passenger>;
  pieces: Piece[];
  /** The row the pieces stand in, beside the field. */
  row?: HTMLElement | null | undefined;
  options: MessageFlightOptions;
  host: Element;
  timer: ReturnType<typeof setTimeout>;
}

interface Flight {
  bubble: HTMLElement;
  /** Stands where the bubble rests, and moves with the conversation. */
  carrier: HTMLElement;
  end(): void;
}

interface Conversation {
  waiting: Waiting[];
  flights: Set<Flight>;
  observer?: MutationObserver;
  sizes?: ResizeObserver;
  frame: number;
  /** Where the content was at the last frame. */
  top: number;
  /** Where its rows that can be seen stood inside it. */
  rows: Map<Element, number>;
  /** The line under a message ("18:04, Sent"), if one can be seen. */
  line?: { element: HTMLElement; copy: HTMLElement; left: number; top: number };
  slide?: { samples: readonly number[]; animations: Animation[] };
}

/** A little past the place and back, for the bubble and for what it pushes up. */
const RISE = { stiffness: 430, damping: 33 };
/** Sideways it is there earlier, which bends the way. */
const DRIFT = { stiffness: 540, damping: 42 };
/** What makes the bubble look like it does. */
const LOOK = [
  ...["font", "color", "letter-spacing", "text-align", "direction", "white-space", "overflow-wrap", "word-break"],
  ...["display", "flex-direction", "align-items", "gap", "padding", "border", "border-radius", "background", "box-shadow"],
];
const EASE = "cubic-bezier(0.2, 0, 0, 1)";
const APPEAR_MS = 140;
const LINE = "[data-message-line]";

const conversations = new WeakMap<HTMLElement, Conversation>();
const nothing = (): void => {};

const lineHeightOf = (style: CSSStyleDeclaration): number => parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2;

/** The first line of the text in an element. */
function lineOf(element: Element): Line | undefined {
  const range = element.ownerDocument.createRange();
  range.selectNodeContents(element);
  const rects = [...range.getClientRects()].filter(({ width, height }) => width > 0 && height > 0);
  const first = rects[0];
  if (!first) return undefined;
  const style = getComputedStyle(element);
  const box = range.getBoundingClientRect();
  return {
    x: directionOf(element) < 0 ? first.right : first.left,
    y: first.top + first.height / 2,
    size: parseFloat(style.fontSize),
    isSingle: box.height < lineHeightOf(style) * 1.5,
  };
}

function sourceOf(from: Element): Source {
  const editable = "textarea, input:not([type=file], [type=hidden], [type=checkbox], [type=radio])";
  const field = (from.matches(editable) ? from : from.querySelector(editable)) as HTMLTextAreaElement | null;
  const element = field?.value.trim() ? field : from;
  const style = getComputedStyle(element);
  const rect = element.getBoundingClientRect();
  const lineHeight = lineHeightOf(style);
  const source = {
    element,
    middle: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
    // A field with a drawn copy of its text over it, for tokens, hides its own.
    color: /^rgba\(.*, 0\)$|\/ 0\)$/.test(style.color) && element.parentElement ? getComputedStyle(element.parentElement).color : style.color,
    font: `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`,
    lineHeight,
  };
  const side = (name: "Left" | "Right"): number => parseFloat(style[`padding${name}`]) + parseFloat(style[`border${name}Width`]);
  const width = rect.width - side("Left") - side("Right");
  if (element !== field) {
    const line = lineOf(element) ?? { ...source.middle, size: parseFloat(style.fontSize), isSingle: true };
    return { ...source, ...line, text: element.textContent.trim(), width };
  }
  const above = parseFloat(style.paddingTop) + parseFloat(style.borderTopWidth);
  // The field may be taller than its text, so its height says nothing about the lines.
  const pen = field.ownerDocument.createElement("canvas").getContext("2d");
  if (pen) pen.font = source.font;
  return {
    ...source,
    x: directionOf(element) < 0 ? rect.right - side("Right") : rect.left + side("Left"),
    y: Math.max(rect.top, rect.top + above - field.scrollTop) + lineHeight / 2,
    size: parseFloat(style.fontSize),
    isSingle: !field.value.includes("\n") && (pen?.measureText(field.value).width ?? 0) <= width,
    text: field.value.trim(),
    width,
  };
}

const PASSENGER = "[data-flight-line]";
const nameOf = (element: HTMLElement): string => element.dataset.flightLine ?? "";

function passengersOf(host: Element, viewport: HTMLElement): Map<string, Passenger> {
  const passengers = new Map<string, Passenger>();
  for (const element of host.querySelectorAll<HTMLElement>(PASSENGER)) {
    if (viewport.contains(element)) continue;
    const style = getComputedStyle(element);
    const line = style.visibility === "visible" ? lineOf(element) : undefined;
    const width = element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    if (line) passengers.set(nameOf(element), { ...line, element, color: style.color, width });
  }
  return passengers;
}

const PIECE = "[data-flight-piece]";
/** The place its start edge is at, halfway up. */
const startOf = (element: Element): { x: number; y: number } => {
  const { left, right, top, height } = element.getBoundingClientRect();
  return { x: directionOf(element) < 0 ? right : left, y: top + height / 2 };
};

/** What stands beside the field of `from` to be sent with it. */
function piecesOf(from: Element, viewport: HTMLElement): { pieces: Piece[]; row: HTMLElement | null | undefined } {
  const elements = [...from.querySelectorAll<HTMLElement>(PIECE)].filter((element) => !viewport.contains(element));
  const row = elements[0]?.closest<HTMLElement>("[data-flight-row]");
  const cut = row?.getBoundingClientRect();
  const pieces = elements.map((element) => {
    const { left, right } = element.getBoundingClientRect();
    const middle = (left + right) / 2;
    return { name: element.dataset.flightPiece ?? "", at: cut && (middle < cut.left || middle > cut.right) ? undefined : startOf(element) };
  });
  return { pieces, row };
}

/** The smallest element that holds both. */
function around(from: Element, viewport: HTMLElement | null | undefined): [host: Element, viewport: HTMLElement] | undefined {
  for (let host = from.parentElement; host; host = host.parentElement) {
    const found = viewport ? (host !== viewport && host.contains(viewport) ? viewport : null) : host.querySelector<HTMLElement>("[data-chat-viewport]");
    if (found) return [host, found];
  }
  return undefined;
}

const contentOf = (viewport: HTMLElement): HTMLElement => (viewport.firstElementChild ?? viewport) as HTMLElement;
const slidBy = (content: HTMLElement): number => new DOMMatrixReadOnly(getComputedStyle(content).transform).m42;

/** Puts the copies where their bubbles rest now: something else has moved the conversation. */
function follow(viewport: HTMLElement, { flights }: Conversation): void {
  const slid = slidBy(contentOf(viewport));
  for (const flight of flights) {
    if (!flight.bubble.isConnected) flight.end();
    else place(flight, slid);
  }
}

function place({ bubble, carrier }: Flight, slid: number): void {
  const rect = bubble.getBoundingClientRect();
  carrier.style.transform = "none";
  const now = carrier.getBoundingClientRect();
  // Its own animation wins over the style, so what is measured holds the slide.
  const own = carrier.getAnimations().length ? slid : 0;
  carrier.style.left = `${parseFloat(carrier.style.left) + rect.left - now.left}px`;
  carrier.style.top = `${parseFloat(carrier.style.top) + rect.top - slid - (now.top - own)}px`;
}

/** Remembers where everything is, for the change that is about to come. */
function remember(viewport: HTMLElement, conversation: Conversation): void {
  const top = (conversation.top = contentOf(viewport).getBoundingClientRect().top);
  const edge = viewport.getBoundingClientRect().top;
  const messages = viewport.querySelectorAll("[data-role]");
  conversation.rows = new Map();
  let line: HTMLElement | undefined;
  // From the end up: it is what can be seen, however long the conversation is.
  for (let row = messages[messages.length - 1]?.parentElement?.lastElementChild; row; row = row.previousElementSibling) {
    const rect = row.getBoundingClientRect();
    if (rect.bottom < edge) break;
    conversation.rows.set(row, rect.top - top);
    line ??= [...row.querySelectorAll<HTMLElement>(LINE)].find((each) => each.offsetHeight > 0);
  }
  if (!line) conversation.line = undefined;
  else if (conversation.line?.element !== line || conversation.line.copy.textContent !== line.textContent) {
    const rect = line.getBoundingClientRect();
    conversation.line = { element: line, copy: dressed(line), left: rect.left, top: rect.top - top };
  } else conversation.line.top = line.getBoundingClientRect().top - top;
}

/** A copy that looks the same outside the conversation. */
function dressed(element: HTMLElement): HTMLElement {
  const copy = cloneWithoutIds(element);
  const style = getComputedStyle(element);
  // What it gets from around it, inherited or by a rule for the conversation, it does not get out here.
  for (const name of LOOK) copy.style.setProperty(name, style.getPropertyValue(name));
  const { width, height } = element.getBoundingClientRect();
  Object.assign(copy.style, {
    position: "absolute",
    left: "0",
    top: "0",
    margin: "0",
    boxSizing: "border-box",
    maxWidth: "none",
    // A hair wider, so rounding never wraps a line.
    width: `${width + 0.02}px`,
    height: `${height}px`,
    transition: "none",
  });
  return copy;
}

function carry(host: Element, copy: HTMLElement): HTMLElement {
  const carrier = copy.ownerDocument.createElement("div");
  carrier.setAttribute("aria-hidden", "true");
  carrier.setAttribute("data-flight", "");
  carrier.inert = true;
  carrier.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;margin:0;z-index:10;pointer-events:none";
  carrier.append(copy);
  host.append(carrier);
  return carrier;
}

/** Rows whose place inside the conversation is another one now go there, and a line that is gone fades where it was. */
function settle(viewport: HTMLElement, { rows, line, top }: Conversation, host: Element, takesOver: boolean): void {
  const now = contentOf(viewport).getBoundingClientRect().top;
  for (const [row, was] of rows) {
    if (!row.isConnected) continue;
    const way = was - (row.getBoundingClientRect().top - now);
    if (Math.abs(way) < 0.5) continue;
    const samples = springSamples(way, 0, RISE);
    row.animate(
      samples.map((y) => ({ transform: `translateY(${y}px)` })),
      samplesDuration(samples),
    );
  }
  if (takesOver || !line || line.element.offsetHeight > 0) return;
  const carrier = carry(host, line.copy);
  const zero = carrier.getBoundingClientRect();
  carrier.style.left = `${line.left - zero.left}px`;
  carrier.style.top = `${top + line.top - zero.top}px`;
  line.copy.animate({ opacity: [1, 0] }, { duration: 130, easing: "ease-out", fill: "forwards" }).onfinish = () => carrier.remove();
}

/** Moves the conversation from where it was to where it is, with every copy that is on its way. */
function slide(viewport: HTMLElement, conversation: Conversation, before: number): void {
  const content = contentOf(viewport);
  const last = conversation.slide;
  let velocity = 0;
  if (last) {
    const at = Math.floor((Number(last.animations[0]?.currentTime ?? 0) * 60) / 1000);
    velocity = ((last.samples[at + 1] ?? 0) - (last.samples[at] ?? 0)) * 60;
    for (const animation of last.animations) animation.cancel();
    conversation.slide = undefined;
  }
  if (Math.abs(distanceFromBottom(viewport)) > 1) scrollToBottom(viewport, "instant");
  const most = viewport.clientHeight;
  const way = clamp(before - content.getBoundingClientRect().top, -most, most);
  for (const flight of conversation.flights) place(flight, 0);
  if (Math.abs(way) < 0.5) return;
  const samples = springSamples(way, 0, { velocity, ...RISE });
  const frames = samples.map((y) => ({ transform: `translateY(${y}px)` }));
  const elements = [content, ...[...conversation.flights].map(({ carrier }) => carrier)];
  const run = { samples, animations: elements.map((element) => element.animate(frames, samplesDuration(samples))) };
  conversation.slide = run;
  run.animations[0]!.onfinish = () => {
    if (conversation.slide === run) conversation.slide = undefined;
  };
}

/**
 * Lines inside the copy start where they stood beside the field. `at` is where a point of the bubble is at the first frame.
 * Returns the parts of the bubble that hold them: those can not fade in as a whole.
 */
function board(
  copy: HTMLElement,
  bubble: HTMLElement,
  passengers: Map<string, Passenger>,
  scale: number,
  at: (x: number, y: number) => [number, number],
): Set<Element> {
  const holders = new Set<Element>();
  const rest = bubble.getBoundingClientRect();
  const isRtl = getComputedStyle(bubble).direction === "rtl";
  const places = [...bubble.querySelectorAll<HTMLElement>(PASSENGER)];
  for (const [i, line] of [...copy.querySelectorAll<HTMLElement>(PASSENGER)].entries()) {
    const real = places[i]!;
    const from = passengers.get(nameOf(line));
    const to = from && lineOf(real);
    if (!from || !to) {
      line.animate({ opacity: [0, 1] }, { duration: APPEAR_MS, easing: EASE });
      continue;
    }
    const style = getComputedStyle(real);
    const size = from.size / to.size;
    const [x, y] = at(to.x, to.y);
    const share = springSamples(1, 0, { ...DRIFT, precision: 0.002 });
    const frames = share.map((left) => ({
      transform: `translate(${((from.x - x) / scale) * left}px, ${((from.y - y) / scale) * left}px) scale(${1 + (size / scale - 1) * left})`,
    }));
    const box = real.getBoundingClientRect();
    // Beside the field there was room for more words: they fade while the line leaves.
    const tail = line.cloneNode(true) as HTMLElement;
    tail.removeAttribute("data-flight-line");
    const side = isRtl ? `right:${rest.right - to.x}px` : `left:${to.x - rest.left}px`;
    tail.style.cssText = `position:absolute;${side};top:${to.y - rest.top - parseFloat(style.fontSize)}px;width:${from.width / size}px;margin:0;padding:0;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:0`;
    Object.assign(tail.style, { font: style.font, lineHeight: `${parseFloat(style.fontSize) * 2}px` });
    copy.append(tail);
    line.style.transformOrigin = `${to.x - box.left}px ${to.y - box.top}px`;
    tail.style.transformOrigin = `${isRtl ? "100%" : "0"} 50%`;
    for (const part of [line, tail]) {
      part.animate(frames, samplesDuration(share));
      part.animate({ color: [from.color, style.color] }, 80);
    }
    tail.animate({ opacity: [1, 0] }, 90);
    // The box it came from may still be closing.
    from.element.animate({ opacity: [0, 0] }, 300);
    for (let part = line.parentElement; part && part !== copy; part = part.parentElement) holders.add(part);
  }
  return holders;
}

/** The files of the new message (those in its bubble fly with that), each with what stood beside the field under the same name. */
function matchPieces(message: HTMLElement, bubble: HTMLElement, pieces: readonly Piece[]): Map<HTMLElement, Piece | undefined> {
  const left = [...pieces];
  const own = [...message.querySelectorAll<HTMLElement>(PIECE)].filter((element) => !bubble.contains(element));
  const pairs = own.map((element): [HTMLElement, Piece | undefined] => {
    const i = left.findIndex(({ name }) => name === element.dataset.flightPiece);
    return [element, i < 0 ? undefined : left.splice(i, 1)[0]];
  });
  return new Map(left.length < pieces.length ? pairs : []);
}

const flyFrom = (copy: HTMLElement, { x: fromX, y: fromY }: { x: number; y: number }, to: { x: number; y: number }): Animation => {
  const x = springSamples(fromX - to.x, 0, DRIFT);
  const y = springSamples(fromY - to.y, 0, RISE);
  const count = Math.max(x.length, y.length);
  const frames = Array.from({ length: count }, (_, i) => ({ transform: `translate(${x[i] ?? 0}px, ${y[i] ?? 0}px)` }));
  return copy.animate(frames, { duration: ((count - 1) * 1000) / 60, fill: "forwards" });
};

function launch(viewport: HTMLElement, conversation: Conversation, waiting: Waiting, source: Source, message: HTMLElement, fresh: Element[]): void {
  const { options, host, passengers } = waiting;
  const document = viewport.ownerDocument;
  const isStill = reducesMotion() || document.hidden || typeof message.animate !== "function";
  if (isStill) return scrollToBottom(viewport, "instant");
  const bubble = (options.bubble ? message.querySelector<HTMLElement>(options.bubble) : null) ?? message;
  const before = conversation.top;
  const style = getComputedStyle(bubble);
  const scrolled = (): void => follow(viewport, conversation);
  /** A copy over the conversation that flies in place of `element`. */
  const lift = (element: HTMLElement): { copy: HTMLElement; flight: Flight } => {
    const { opacity } = element.style;
    const copy = dressed(element);
    const carrier = carry(host, copy);
    element.style.opacity = "0";
    const flight: Flight = {
      bubble: element,
      carrier,
      end() {
        if (!conversation.flights.delete(flight)) return;
        element.style.opacity = opacity;
        carrier.remove();
        if (conversation.flights.size) return;
        conversation.sizes?.disconnect();
        viewport.removeEventListener("scroll", scrolled);
      },
    };
    conversation.flights.add(flight);
    return { copy, flight };
  };
  const { copy, flight } = lift(bubble);
  const { row } = waiting;
  const pieces = [...matchPieces(message, bubble, waiting.pieces)].map(([element, piece]) => ({
    element,
    from: piece?.at,
    lifted: piece?.at && lift(element),
  }));
  // The line under your last message ("18:04, Sent") was under the one before: it stays where it is, and the conversation moves up past it.
  const parts = bubble === message ? [] : [...message.children].filter((child) => !child.contains(bubble));
  const last = message.previousElementSibling;
  const isNext = last !== null && last.matches(options.message ?? '[data-role="user"]') && !message.hasAttribute("data-group-start");
  const status = isNext ? parts.find((child) => child.matches(LINE)) : undefined;
  settle(viewport, conversation, host, status !== undefined);
  slide(viewport, conversation, before);

  /* ----- files: from beside the field to the message ----- */
  const holders = new Set<Element>();
  if (pieces.length && row) {
    // The row shows files that go, too: here they are on their way already.
    row.setAttribute("data-flown", "");
    setTimeout(() => row.removeAttribute("data-flown"), 400);
  }
  for (const { element, from, lifted } of pieces) {
    for (let part = element.parentElement; part && part !== message; part = part.parentElement) holders.add(part);
    if (from && lifted) flyFrom(lifted.copy, from, startOf(element)).onfinish = lifted.flight.end;
    else {
      const aside = `translateX(${directionOf(element) * 14}px)`;
      element.animate({ opacity: [0, 0, 1], transform: [aside, aside, "none"], offset: [0, 0.2] }, { duration: 300, easing: EASE });
    }
  }

  /* ----- from the letters that were typed to the letters in the bubble ----- */
  const words = (options.text ? bubble.querySelector(options.text) : null) ?? bubble;
  const line = source.text !== "" && words.textContent.trim() === source.text ? lineOf(words) : undefined;
  const rest = bubble.getBoundingClientRect();
  // Everything in the conversation is moved by the slide at this moment, and so is the copy.
  const target = line ?? { x: rest.left + rest.width / 2, y: rest.top + rest.height / 2, size: 1 };
  const start = line ? source : { ...source.middle, size: 0.9 };
  const x = springSamples(start.x - target.x, 0, DRIFT);
  const y = springSamples(start.y - target.y, 0, RISE);
  const scale = start.size / target.size;
  const share = springSamples(1, 0, { ...DRIFT, precision: 0.01 });
  const count = Math.max(x.length, y.length);
  const frames = Array.from({ length: count }, (_, i) => ({
    transform: `translate(${x[i] ?? 0}px, ${y[i] ?? 0}px) scale(${1 + (scale - 1) * (share[i] ?? 0)})`,
  }));
  copy.style.transformOrigin = `${target.x - rest.left}px ${target.y - rest.top}px`;
  const fly = copy.animate(frames, { duration: ((count - 1) * 1000) / 60, fill: "forwards" });
  fly.onfinish = flight.end;

  /* ----- the bubble appears around them ----- */
  const appear = { duration: APPEAR_MS, easing: EASE, fill: "backwards" } as const;
  if (line) {
    // Lines that break at other places can not turn into each other: one text goes, the other comes.
    const isSame = source.isSingle && line.isSingle;
    // Quick: halfway between two colors the text is hard to read.
    copy.animate(
      { backgroundColor: ["transparent", style.backgroundColor], color: [isSame ? source.color : "transparent", style.color] },
      { ...appear, duration: 80 },
    );
    const lines = options.text ? copy.querySelector(options.text) : null;
    const others = [...copy.children].filter((child) => lines && !child.contains(lines));
    const origin = [line.x, line.y] as const;
    const boarded = board(copy, bubble, passengers, scale, (left, top) => [source.x + (left - origin[0]) * scale, source.y + (top - origin[1]) * scale]);
    for (const holder of boarded) holder.animate({ backgroundColor: ["transparent", getComputedStyle(holder).backgroundColor] }, appear);
    for (const child of others) if (!boarded.has(child)) child.animate({ opacity: [0, 1] }, appear);
    if (!isSame) {
      const typed = document.createElement("div");
      typed.textContent = source.text;
      const isRtl = style.direction === "rtl";
      const edge = isRtl ? rest.right - line.x : line.x - rest.left;
      typed.style.cssText = `position:absolute;${isRtl ? "right" : "left"}:${edge}px;top:${line.y - rest.top - source.lineHeight / 2}px;width:${source.width}px;white-space:pre-wrap;overflow-wrap:anywhere;opacity:0;transform-origin:${isRtl ? "100%" : "0"} ${source.lineHeight / 2}px;scale:${1 / scale}`;
      Object.assign(typed.style, { font: source.font, lineHeight: `${source.lineHeight}px`, color: source.color });
      copy.append(typed);
      typed.animate({ opacity: [1, 0] }, { duration: APPEAR_MS * 0.7, easing: "ease-out" });
    }
  } else copy.animate({ opacity: [0, 1] }, appear);

  // The field is empty now: its placeholder waits until the text is out of the way.
  const field = source.element;
  if (line && field.matches("textarea, input")) {
    const hint = field.animate({ opacity: [0, 0, 1] }, 280);
    field.addEventListener("input", () => hint.cancel(), { once: true });
  }
  // The rest of the message, such as files, and what came with it, such as an answer on its way, come in after it.
  if (last && status) {
    const above = (options.bubble ? last.querySelector(options.bubble) : null) ?? last;
    const way = springSamples(above.getBoundingClientRect().bottom - rest.bottom, 0, RISE);
    status.animate(
      way.map((at) => ({ transform: `translateY(${at}px)` })),
      samplesDuration(way),
    );
  }
  for (const element of [...parts, ...fresh]) {
    if (element === status || holders.has(element)) continue;
    element.animate({ opacity: [0, 1], transform: ["translateY(8px)", "none"] }, { duration: 200, delay: 90, easing: EASE, fill: "backwards" });
  }

  conversation.sizes ??= new ResizeObserver(() => follow(viewport, conversation));
  conversation.sizes.observe(viewport);
  conversation.sizes.observe(contentOf(viewport));
  viewport.addEventListener("scroll", scrolled, { passive: true });
}

/** What came without a flight: it pops in where the conversation made room for it. */
function admit(viewport: HTMLElement, conversation: Conversation, { options, host }: Waiting, fresh: HTMLElement[]): void {
  if (reducesMotion() || viewport.ownerDocument.hidden || typeof viewport.animate !== "function") return;
  settle(viewport, conversation, host, false);
  slide(viewport, conversation, conversation.top);
  for (const block of fresh) {
    const bubble = options.bubble ? block.querySelector<HTMLElement>(options.bubble) : null;
    const isMessage = bubble !== null || block.matches("[data-role]");
    const from = isMessage ? "translateY(10px) scale(0.86)" : "none";
    (bubble ?? block).animate({ opacity: [0, 1], transform: [from, "none"] }, { duration: 220, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" });
  }
}

function arrive(viewport: HTMLElement, conversation: Conversation, records: MutationRecord[]): void {
  const added = [...new Set(records.flatMap((record) => [...record.addedNodes]))].filter(
    (node): node is HTMLElement => node.nodeType === 1 && node.isConnected && viewport.contains(node),
  );
  // Only the outermost ones: a list may add its rows one by one.
  const blocks = added.filter((element) => !added.some((other) => other !== element && other.contains(element)));
  const room = conversation.waiting.find((each) => !each.source);
  if (room && !conversation.waiting.some((each) => each.source)) {
    // A resumed page first gets the marks of the framework: comments and empty texts.
    if (!added.length && !records.some((record) => [...record.removedNodes].some((node) => node.nodeType === 1))) return;
    leave(viewport, conversation, room);
    return admit(viewport, conversation, room, blocks);
  }
  for (const block of blocks) {
    const first = conversation.waiting.find((each) => each.source);
    if (!first) break;
    const selector = first.options.message ?? '[data-role="user"]';
    const message = block.matches(selector) ? block : block.querySelector<HTMLElement>(selector);
    if (!message) continue;
    // One that was not sent after all may still wait before it.
    const next = conversation.waiting.find(({ source }) => source?.text && message.textContent.includes(source.text)) ?? first;
    leave(viewport, conversation, next);
    launch(
      viewport,
      conversation,
      next,
      next.source!,
      message,
      blocks.filter((other) => other !== block && !other.matches(selector) && !other.querySelector(selector)),
    );
  }
}

function leave(viewport: HTMLElement, conversation: Conversation, waiting: Waiting): void {
  clearTimeout(waiting.timer);
  const at = conversation.waiting.indexOf(waiting);
  if (at >= 0) conversation.waiting.splice(at, 1);
  if (conversation.waiting.length) return;
  conversation.observer?.disconnect();
  conversation.observer = undefined;
  cancelAnimationFrame(conversation.frame);
}

function wait(from: Element, options: MessageFlightOptions, source?: Source): () => void {
  const found = around(from, options.viewport);
  if (!found) return nothing;
  const [host, viewport] = found;
  // Somebody who reads further up stays there.
  if (!source && Math.abs(distanceFromBottom(viewport)) > 1) return nothing;
  let conversation = conversations.get(viewport);
  if (!conversation) conversations.set(viewport, (conversation = { waiting: [], flights: new Set(), frame: 0, top: 0, rows: new Map() }));
  const own = conversation;
  const passengers = source ? passengersOf(host, viewport) : new Map<string, Passenger>();
  const { pieces, row } = source ? piecesOf(from, viewport) : { pieces: [], row: undefined };
  const waiting: Waiting = { source, passengers, pieces, row, options, host, timer: setTimeout(() => leave(viewport, own, waiting), options.patience ?? 1000) };
  own.waiting.push(waiting);
  if (!own.observer) {
    own.observer = new MutationObserver((records) => arrive(viewport, own, records));
    own.observer.observe(viewport, { childList: true, subtree: true });
    // An app that asks its server first adds the message later, and the conversation may move until then.
    const look = (): void => {
      remember(viewport, own);
      own.frame = requestAnimationFrame(look);
    };
    look();
  }
  return () => leave(viewport, own, waiting);
}

/**
 * Lets the next message you send fly from `from` to its place. `from` is the composer, its field, or a button whose text is sent.
 * Call it before you send. Returns a function that calls it off, for a message that is not sent after all.
 */
export function flyMessage(from: Element | null | undefined, options: MessageFlightOptions = {}): () => void {
  return from ? wait(from, options, sourceOf(from)) : nothing;
}

/**
 * The next change of the conversation moves it instead of jumping: older messages glide up, a new one pops in. For messages of others,
 * right before you add them. `from` is the conversation or anything next to it. Whoever has scrolled up is left where they read.
 */
export function makeRoom(from: Element | null | undefined, options: MessageFlightOptions = {}): () => void {
  if (!from) return nothing;
  const viewport = options.viewport ?? from.closest<HTMLElement>("[data-chat-viewport]");
  return wait(from, viewport ? { ...options, viewport } : options);
}
