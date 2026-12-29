// `@rivetjs/cdk/field-message`: the line below a field that says what is wrong comes out from behind the field, and everything below makes
// room. For the `motion` prop of the cdk `FieldError`.
//
// - Whoever renders the message puts it in and takes it out as always. The change is seen before the browser draws it, the picture of a
//   moment ago is put back for one measurement, and only then the motion begins.
// - All messages that come and go in one step are one change: the page is laid out twice, however many fields are wrong.
// - Help text that the field hides while it is wrong goes up and away, the message takes its place letter by letter, and nothing below moves
//   unless the two differ in height.
// - Another reason in the same place turns into the new words (`swapText`).
// - A message that was there in the first picture stands still. Nothing is written, measured or running at rest.
import { glide } from "../gestures/glide.ts";
import { springSamples, springValue, type SpringValue } from "../gestures/spring.ts";
import { clamp } from "../gestures/utils.ts";
import { stopTextSwap, swapText } from "../text-transition/index.tsx";
import { changesAtOnce, readText, writeText } from "../text-transition/stage.ts";

/** `motion` of the cdk `FieldError`. */
export interface FieldMessageMotion {
  /** The browser is there: from now on it is known whether a field is being typed into or was sent. */
  watch(document: Document): void;
  /** A message that is in the page already, or one that is made and not in the page yet: call it before the element is put in. */
  attach(element: HTMLElement): { destroy(): void };
}

/** Springs without overshoot, as `[stiffness, damping]`. */
const COME = { stiffness: 576, damping: 48 };
const GO = { stiffness: 784, damping: 56 };
const NUDGE = { stiffness: 676, damping: 52 };
const PUSH = 520;
/** The things below go first, the message follows: pictures at 60 a second. */
const WAIT = 4;
/** Where nothing hides it, a message does not travel its whole height. */
const SHORT = 8;
const LEAVE = { duration: 110, easing: "cubic-bezier(.4, 0, 1, 1)" };

const CONTROLS = "input, select, textarea, button, [contenteditable], [role=spinbutton], [role=radiogroup], [role=group]";

interface Message {
  element: HTMLElement;
  parent: HTMLElement | null;
  /** 0 behind the field, 1 in its place. */
  share: SpringValue;
  way: number;
  /** The help text that is hidden while the message is there. */
  help: HTMLElement | undefined;
  text: string;
  size: readonly [width: number, height: number];
  observer: MutationObserver | undefined;
  /** `position` is ours. */
  isPlaced?: boolean;
}

const messages = new Map<HTMLElement, Message>();
/** The last message of a field, while it is on its way out. */
const leaving = new Map<HTMLElement, Message>();

const coming = new Set<Message>();
const going = new Map<Message, Node | null>();
const turning = new Set<Message>();
let isQueued = false;
/** What else changes in the page in the same step: is the field itself new, does help text come or go with the message? */
let page: MutationObserver | undefined;
let seen: MutationRecord[] = [];

const queue = (document?: Document): void => {
  if (document && !page) {
    page = new MutationObserver((records) => void seen.push(...records));
    page.observe(document, { childList: true, subtree: true });
  }
  if (isQueued) return;
  isQueued = true;
  queueMicrotask(flush);
};

/* Typed or sent ----------------------------------------------------------------------------------- */

const watched = new WeakSet<Document>();
let isTyping = false;
const SENT = ["change", "invalid", "submit", "focusout", "click"];

const listen = (event: Event): void => {
  isTyping = event.type === "input";
  if (event.type !== "invalid") return;
  // Sent again with the same mistake: the message is there already, the field says no once more.
  for (const message of messages.values()) if (!coming.has(message) && message.parent?.contains(event.target as Node)) nudge(message);
};

function watch(document: Document): void {
  if (watched.has(document)) return;
  watched.add(document);
  for (const type of ["input", ...SENT]) document.addEventListener(type, listen, true);
}

const nudges = new WeakMap<HTMLElement, SpringValue>();

/** What a person sees as the field: the parts beside the message that hold something to use. */
function boxesOf({ element, parent }: Message): HTMLElement[] {
  for (let place = parent, i = 0; place && i < 3 && place.localName !== "form"; place = place.parentElement, i++) {
    const boxes = ([...place.children] as HTMLElement[]).filter(
      (part) =>
        !part.contains(element) &&
        part.localName !== "label" &&
        (part.matches(CONTROLS) || part.querySelector(CONTROLS)) &&
        part.offsetWidth > 1 &&
        part.offsetHeight > 1,
    );
    if (boxes.length) return boxes;
  }
  return [];
}

function nudge(message: Message): void {
  for (const box of boxesOf(message)) nudgeField(box);
}

/** Pushes an element aside once, and it comes back: "no". Pressed again on its way it is not pushed further. `push` in px per second. */
export function nudgeField(element: HTMLElement, push = PUSH): void {
  if (changesAtOnce(element)) return;
  let x = nudges.get(element);
  if (!x) nudges.set(element, (x = springValue(0, { pose: (value) => [[element, { transform: value ? `translate3d(${value}px, 0, 0)` : "none" }]] })));
  if (x.isMoving) return;
  const own = element.style.transform;
  x.to(0, { ...NUDGE, velocity: push, onRest: () => (element.style.transform = own) });
}

/* Messages ---------------------------------------------------------------------------------------- */

const isAlone = (element: HTMLElement): boolean =>
  [...element.childNodes].every((node) => node.nodeType !== 1 || (node as Element).hasAttribute("data-text-stage")) && readText(element) !== "";

/** Asked of its own window: this may load after a test has taken the global one away. */
const isHidden = (element: Element): boolean => element.ownerDocument.defaultView?.getComputedStyle(element).display === "none";

const isHelp = (node: Node): node is HTMLElement => node instanceof HTMLElement && node.getAttribute("slot") === "description";

const helpOf = (parent: HTMLElement | null): HTMLElement | undefined => {
  for (const part of parent?.children ?? []) if (isHelp(part) && isHidden(part)) return part;
  return undefined;
};

/** Text that changes inside its own padding. */
function turnWords(element: HTMLElement, text: string): void {
  swapText(element, text, { animation: "status" });
  const stage = element.querySelector<HTMLElement>(":scope > [data-text-stage]");
  if (!stage) return;
  const look = getComputedStyle(element);
  stage.style.inset = `${look.paddingTop} ${look.paddingRight} ${look.paddingBottom} ${look.paddingLeft}`;
}

/** Words that come where other words have just gone. */
function comeAsWords(element: HTMLElement): void {
  if (isAlone(element)) {
    const text = readText(element);
    stopTextSwap(element);
    writeText(element, " ");
    return turnWords(element, text);
  }
  element.animate(
    [
      { opacity: 0, transform: "translateY(9px)" },
      { opacity: 0, transform: "translateY(9px)", offset: 0.25 },
      { opacity: 1, transform: "none" },
    ],
    { duration: 400, easing: "cubic-bezier(.22, 1, .36, 1)" },
  );
}

const ALPHA = /(?:\/|rgba\(.*,)\s*([\d.]+)(%?)\s*\)$/;
/** Can something slide under it unseen? */
const covers = (element: Element | null | undefined): boolean => {
  if (!element) return false;
  const { backgroundColor, opacity } = getComputedStyle(element);
  if (backgroundColor === "transparent" || opacity !== "1") return false;
  const alpha = ALPHA.exec(backgroundColor);
  return !alpha || Number(alpha[1]) >= (alpha[2] ? 98 : 0.98);
};

const measure = (message: Message): void => {
  const { element } = message;
  message.size = [element.offsetWidth, element.offsetHeight];
  if (isAlone(element)) message.text = readText(element);
};

/** Lifts an element out of the layout and keeps it at `box`, wherever its containing block is. */
function float(element: HTMLElement, box: DOMRect): void {
  const { style } = element;
  const { paddingTop, paddingRight, paddingBottom, paddingLeft } = getComputedStyle(element);
  Object.assign(style, { position: "absolute", inset: "0 auto auto 0", margin: "0", boxSizing: "border-box", pointerEvents: "none" });
  style.padding = `${paddingTop} ${paddingRight} ${paddingBottom} ${paddingLeft}`;
  const own = element.getBoundingClientRect();
  // Rects carry the zoom of the page, styles do not.
  const zoom = own.width / element.offsetWidth || 1;
  style.width = `${box.width / zoom}px`;
  style.left = `${(box.left - own.left) / zoom}px`;
  style.top = `${(box.top - own.top) / zoom}px`;
}

const tidy = (element: HTMLElement): void => {
  if (!element.getAttribute("style")) element.removeAttribute("style");
};

const isolate = (parent: HTMLElement, is: boolean): void => {
  parent.style.isolation = is ? "isolate" : "";
  if (!is) tidy(parent);
};

/** Behind the field, above the background of what both are in. */
const under = (message: Message, is: boolean): void => {
  const { element, parent } = message;
  element.style.zIndex = is ? "-1" : "";
  if (is && getComputedStyle(element).position === "static") {
    element.style.position = "relative";
    message.isPlaced = true;
  } else if (!is && message.isPlaced) {
    element.style.position = "";
    message.isPlaced = false;
  }
  if (parent) isolate(parent, is);
};

/** What moves when the message of a field takes room, and what they are all in: the form, or less when that has a face of its own. */
function around(message: Message, moving: Set<HTMLElement>): HTMLElement {
  let list = message.parent!;
  const add = (parent: Element, except: Element): void => {
    for (const part of parent.children) {
      if (part !== except && part instanceof HTMLElement) moving.add(part);
    }
  };
  add(list, message.element);
  const form = list.closest("form");
  while (form && list !== form) {
    const parent = list.parentElement!;
    const { backgroundColor, backgroundImage, borderBottomWidth, boxShadow, overflowY } = getComputedStyle(parent);
    if (borderBottomWidth !== "0px" || boxShadow !== "none" || backgroundImage !== "none" || !/^(transparent|.*[,/]\s*0\))$/.test(backgroundColor)) break;
    if (overflowY !== "visible") break;
    add(parent, list);
    list = parent;
  }
  return list;
}

const poseOf =
  (message: Message) =>
  (share: number): [[HTMLElement, { transform: string; opacity: number }]] => [
    [
      message.element,
      { transform: share === 1 ? "none" : `translate3d(0, ${((share - 1) * message.way).toFixed(2)}px, 0)`, opacity: clamp(share / 0.7, 0, 1) },
    ],
  ];

const rest = (message: Message): void => {
  const { style } = message.element;
  style.transform = style.opacity = "";
  under(message, false);
  tidy(message.element);
};

const drop = (message: Message): void => {
  message.share.stop();
  message.element.remove();
  const { parent } = message;
  if (!parent) return;
  if (leaving.get(parent) === message) leaving.delete(parent);
  isolate(parent, false);
};

function flush(): void {
  isQueued = false;
  const records = [...seen, ...(page?.takeRecords() ?? [])];
  seen = [];
  page?.disconnect();
  page = undefined;
  const isFresh = (field: Node): boolean => records.some(({ addedNodes }) => [...addedNodes].some((node) => node.contains(field)));
  const helpIn = (parent: Node, list: "addedNodes" | "removedNodes", isThere: boolean): HTMLElement | undefined => {
    for (const record of records) if (record.target === parent) for (const node of record[list]) if (isHelp(node) && node.isConnected === isThere) return node;
    return undefined;
  };
  for (const message of [...coming, ...turning]) message.parent = message.element.parentElement;
  const come = [...coming].filter((message) => {
    if (!message.parent || !message.element.isConnected) return false;
    if (!isFresh(message.parent)) return true;
    settle(message);
    return false;
  });
  const go = [...going].filter(([{ element, parent }]) => !element.isConnected && parent?.isConnected);
  const turn = [...turning].filter(({ element, parent }) => parent && element.isConnected && !come.some((message) => message.element === element));
  coming.clear();
  going.clear();
  turning.clear();

  const first = come[0] ?? go[0]?.[0] ?? turn[0];
  if (!first) return;
  if (changesAtOnce(first.parent!)) {
    for (const message of [...come, ...turn]) measure(message);
    return;
  }

  /* The picture of a moment ago. */
  const back: (() => void)[] = [];
  const boxes = new Map<Message, DOMRect>();
  const words = new Map<Message, string>();
  const hide = (element: HTMLElement, value: string): void => {
    const own = element.style.display;
    element.style.setProperty("display", value, "important");
    back.push(() => (element.style.display = own));
  };
  for (const [message, next] of go) {
    const { element, parent, help } = message;
    const { opacity, transform } = element.style;
    element.style.opacity = element.style.transform = "";
    parent!.insertBefore(element, next?.parentNode === parent ? next : null);
    message.help = help?.isConnected ? help : helpIn(parent!, "addedNodes", true);
    if (message.help && !isHidden(message.help)) hide(message.help, "none");
    back.push(() => Object.assign(element.style, { opacity, transform }));
  }
  for (const message of come) {
    hide(message.element, "none");
    const last = leaving.get(message.parent!) ?? go.find(([{ parent }]) => parent === message.parent)?.[0];
    const removed = helpIn(message.parent!, "removedNodes", false);
    message.help = last?.help ?? removed ?? helpOf(message.parent);
    if (!message.help) continue;
    stopTextSwap(message.help);
    // Taken out and put in again in one step: the help text was never there.
    if (go.some(([one]) => one === last)) continue;
    if (!message.help.isConnected) {
      const help = message.help;
      message.parent!.insertBefore(help, message.element);
      back.push(() => help.remove());
    } else if (isHidden(message.help)) hide(message.help, "revert");
  }
  for (const message of turn) {
    const { element, size, text } = message;
    if (isAlone(element) && text) {
      words.set(message, readText(element));
      writeText(element, text);
    } else if (size[0] === element.offsetWidth) {
      const own = element.style.height;
      element.style.height = `${size[1]}px`;
      back.push(() => (element.style.height = own));
    }
  }
  const all = [...go.map(([message]) => message), ...come, ...turn];
  for (const message of all) boxes.set(message, message.element.getBoundingClientRect());
  const helpBoxes = new Map(come.filter(({ help }) => help).map((message) => [message, message.help!.getBoundingClientRect()] as const));
  const tops = new Map(all.map(({ parent }) => [parent!, parent!.getBoundingClientRect()] as const));

  /* Now it is as it should be, and what has another place slides there. */
  const change = (): void => {
    for (const undo of back) undo();
    for (const [message, text] of words) writeText(message.element, text);
    for (const [{ element }] of go) element.style.display = "none";
  };
  const groups = new Map<HTMLElement, Set<HTMLElement>>();
  for (const message of all) {
    const moving = new Set<HTMLElement>();
    const list = around(message, moving);
    const known = groups.get(list);
    if (known) for (const part of moving) known.add(part);
    else groups.set(list, moving);
  }
  for (const moving of groups.values()) {
    for (const { element, help } of all) (moving.delete(element), help && moving.delete(help));
    // What is in something that moves goes with it.
    for (const part of [...moving]) for (let up = part.parentElement; up; up = up.parentElement) if (moving.has(up)) moving.delete(part);
  }
  let step = change;
  for (const [list, moving] of groups) {
    const inner = step;
    step = () => glide(moving, inner, { ...COME, list });
  }
  step();

  /* The messages themselves. */
  for (const [message] of go) {
    const { element, parent } = message;
    const top = parent!.getBoundingClientRect();
    const old = tops.get(parent!)!;
    const box = boxes.get(message)!;
    element.style.display = "";
    parent!.append(element);
    float(element, new DOMRect(box.left + top.left - old.left, box.top + top.top - old.top, box.width, box.height));
    message.isPlaced = false;
    leaving.set(parent!, message);
    if (come.some((other) => other.parent === parent)) continue;
    if (message.help?.isConnected) {
      rest(message);
      const animation = element.animate([{}, { opacity: 0, transform: "translateY(-7px)" }], { ...LEAVE, fill: "forwards" });
      animation.onfinish = () => drop(message);
      comeAsWords(message.help);
      continue;
    }
    message.way = travelOf(message, box.height);
    under(message, true);
    message.share.to(0, { ...GO, onRest: () => drop(message) });
  }
  for (const message of come) {
    const { element, parent, share, help } = message;
    measure(message);
    const last = leaving.get(parent!);
    if (!isTyping && !last) nudge(message);
    if (last && !last.help) {
      // One that is still leaving gives its place and speed to the new one.
      const velocity = last.share.velocity();
      message.way = last.way || travelOf(message, message.size[1]);
      share.set(last.share.get());
      drop(last);
      under(message, true);
      share.to(1, { ...COME, velocity, onRest: () => rest(message) });
      continue;
    }
    if (last) drop(last);
    const place = helpBoxes.get(message);
    if (help && place && !place.height) {
      comeAsWords(element);
      continue;
    }
    if (help && place) {
      const copy = help.isConnected ? (help.cloneNode(true) as HTMLElement) : help;
      if (copy === help) message.help = undefined;
      for (const part of [copy, ...copy.querySelectorAll("[id]")]) part.removeAttribute("id");
      copy.removeAttribute("slot");
      copy.setAttribute("aria-hidden", "true");
      copy.style.setProperty("display", "block", "important");
      parent!.append(copy);
      float(copy, place);
      copy.animate([{}, { opacity: 0, transform: "translateY(-7px)" }], { ...LEAVE, fill: "forwards" }).onfinish = () => copy.remove();
      comeAsWords(element);
      continue;
    }
    message.way = travelOf(message, message.size[1]);
    share.set(0);
    under(message, true);
    const samples = [...Array<number>(WAIT).fill(0), ...springSamples(0, 1, { ...COME, precision: 0.01 })];
    share.to(1, { samples, onRest: () => rest(message) });
  }
  for (const message of turn) {
    const text = words.get(message);
    if (text !== undefined && text !== message.text) {
      writeText(message.element, message.text);
      turnWords(message.element, text);
    }
    measure(message);
    message.observer?.takeRecords();
  }
  for (const message of come) message.observer?.takeRecords();
}

const travelOf = ({ element, parent }: Message, height: number): number => {
  const parts = ([...parent!.children] as HTMLElement[]).filter(
    (part) =>
      part !== element &&
      part.offsetHeight > 1 &&
      getComputedStyle(part).position !== "absolute" &&
      part.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
  const above = parts.at(-1);
  return above && above.offsetHeight >= height && covers(above) ? height : Math.min(height, SHORT);
};

/** At rest: what has to be known when it changes. */
const settle = (message: Message): void => {
  if (!message.element.isConnected) return;
  measure(message);
  message.parent = message.element.parentElement;
  message.help ??= helpOf(message.parent);
};

function attach(element: HTMLElement): { destroy(): void } {
  const isNew = !element.isConnected;
  const message = { element, parent: null, way: 0, help: undefined, text: "", size: [0, 0] } as unknown as Message;
  message.share = springValue(1, { precision: 0.01, pose: poseOf(message) });
  messages.set(element, message);
  const start = (): void => {
    message.observer = new MutationObserver(() => {
      if (isAlone(element) && readText(element) === message.text) return;
      turning.add(message);
      queue();
    });
    message.observer.observe(element, { childList: true, characterData: true, subtree: true });
  };
  start();
  if (isNew) {
    coming.add(message);
    queue(element.ownerDocument);
  } else queueMicrotask(() => settle(message));
  return {
    destroy() {
      messages.delete(element);
      message.observer?.disconnect();
      const wasSeen = !coming.delete(message);
      message.parent = element.parentElement;
      if (!wasSeen || !message.parent || !element.isConnected) return;
      stopTextSwap(element);
      element.setAttribute("aria-hidden", "true");
      for (const name of ["id", "data-slot", "role"]) element.removeAttribute(name);
      going.set(message, element.nextSibling);
      queue(element.ownerDocument);
    },
  };
}

/** The message of a field comes, changes and goes with motion: the `motion` of `FieldError`. */
export const moveFieldMessage: FieldMessageMotion = { watch, attach };
