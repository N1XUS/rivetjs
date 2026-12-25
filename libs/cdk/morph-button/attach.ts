// The change from one status to the next. Every status is plain CSS on `data-status` (so the server can print any of them); a change
// is a flight between two of these rests:
// - read what is on screen, set the status, read the new rest, plan springs between them (springs.ts), hand them to the browser as
//   keyframes. When they are over nothing is left but the CSS.
// - The next change may come at any moment: it starts from the values and speeds of this one.
// - Every size is read from the content, so words of any length and language, late fonts and other widths need nothing special.
import { animateAfter, clamp, directionOf, holderOf, moveFocus, reducesMotion, type AfterTiming } from "../gestures/index.tsx";
import { rollNumber, stopNumberRoll, type TextAnimation, type TextAnimationName } from "../text-transition/index.tsx";
import { attachLoaderLine } from "./loader.ts";
import { attachPull, type Pull } from "./pull.ts";
import { RATE, springs, type Leg } from "./springs.ts";
import { wordsIn } from "./words.ts";

export type MorphButtonStatus = "idle" | "pending" | "failed" | "done" | "card";

export interface MorphButtonOptions {
  /** The edge of the button that stays where it is. The same as in your CSS. @default "center" */
  align?: "start" | "center" | "end";
  /** Where a taller shape goes: over the button, under it, or both. The same as in your CSS. @default "center" */
  side?: "top" | "center" | "bottom";
  /** Where the reason of a failure goes: under the button, or beside its end. Beside only while there is room. @default "bottom" */
  errorSide?: "bottom" | "end";
  /** How words change: a preset or a recipe of `@rivetjs/cdk/text-transition`. By default letters hand over to letters. */
  textAnimation?: TextAnimationName | TextAnimation;
  /** The card was pulled back into the button, or Escape was pressed. Call `go` with the status, or return `false`: it stays. */
  onStatusChange?: (status: "idle") => unknown;
}

export interface MorphButtonController {
  readonly status: MorphButtonStatus;
  readonly isMoving: boolean;
  /** Changes the status. Returns the milliseconds until the answer can be seen: the tick, or the line leaving its circle. */
  go(status: MorphButtonStatus): number;
  /** How much is done, `0` to `100`. `undefined`: nobody knows. */
  progress(value: number | undefined): void;
  /** Takes a press that began before this was attached. A press it has seen is ignored. */
  press(event: PointerEvent): void;
  /** Escape closes the card. */
  key(event: KeyboardEvent): void;
  destroy(): void;
}

type Part = "x" | "y" | "w" | "h" | "r" | "zoom" | "nudge" | "photoX" | "photoY" | "photo" | "photoR" | "discX" | "discY" | "disc" | "tick" | "bar";
type Rest = Record<Part, number>;

const SMOOTH = "cubic-bezier(.22, 1, .36, 1)";
/** A little past its place and back. */
const HOP = "cubic-bezier(.2, .9, .3, 1.12)";
/** Length of lucide's check in its own units. */
const TICK = 22.63;
/** Between the shape and the edge of the screen. */
const MARGIN = 16;

/** What the shape gets for the length of a change. The limits of a status would cut the way to the next one. */
const IN_FLIGHT = ["position", "left", "top", "margin", "translate", "min-width", "max-width", "min-height"];

const number = (value: string): number => parseFloat(value) || 0;
const px = (value: number): string => `${value.toFixed(2)}px`;
const frames = (ms: number): number => Math.ceil((ms * RATE) / 1000);

/** What fades or changes its colour by itself: the property, when it starts and how long it takes. */
type Change = readonly [property: "opacity" | "translate" | "scale" | "color" | "backgroundColor" | "boxShadow", wait: number, ms: number, easing?: string];

/** Two ends of a piece of the bar, 0 to 1 from its left end. */
type Piece = readonly [from: number, to: number];

export function attachMorphButton(root: HTMLElement, options: MorphButtonOptions = {}): MorphButtonController {
  const find = <T extends Element = HTMLElement>(part: string): T | null => root.querySelector<T>(`[data-morph-${part}]`);
  const view = root.ownerDocument.defaultView!;
  const button = find("press")!;
  const place = find("place")!;
  const shape = find("shape")!;
  const card = find("card")!;
  const photo = find("photo");
  const disc = find("disc");
  const check = disc?.querySelector("path");
  const bar = find("bar");
  const fill = find("fill");
  const amount = find("amount");
  const icon = find("icon");
  const retry = find("retry");
  const error = find("error");
  const line = find<SVGElement>("loader") ? attachLoaderLine(find<SVGElement>("loader")!) : undefined;
  const words = wordsIn(find("words")!, () => options.textAnimation);

  let status = (root.dataset.status ?? "idle") as MorphButtonStatus;
  /** The shape's own animation is the clock of the flight. */
  let clock: Animation | undefined;
  let flight: Animation[] = [];
  let timers: ReturnType<typeof setTimeout>[] = [];
  let pull: Pull | undefined;

  const isBar = (): boolean => root.dataset.look === "bar";
  const isStill = (): boolean => typeof shape.animate !== "function" || reducesMotion();
  const later = (ms: number, then: () => void): void => void timers.push(setTimeout(then, ms));

  /** Where everything belongs in this status, from the CSS. */
  const restNow = (): Rest => {
    const style = getComputedStyle(shape);
    const room = getComputedStyle(root);
    const w = number(style.width);
    const h = number(style.height);
    const { align = "center", side = "center" } = options;
    const at = align === "center" ? 0.5 : (align === "start") === (directionOf(root) === 1) ? 0 : 1;
    const x = (number(room.width) - w) * at;
    // The shape stays on the screen, as far from the edge as the button is, at most by the margin.
    const box = root.getBoundingClientRect();
    const width = root.ownerDocument.documentElement.clientWidth;
    const margin = clamp(Math.min(box.left, width - box.right), 0, MARGIN);
    const left = box.left + x;
    const shift = status === "idle" || !w ? 0 : clamp(left, margin, Math.max(margin, width - margin - w)) - left;
    if (shift) root.style.setProperty("--morph-button-shift", px(shift));
    else root.style.removeProperty("--morph-button-shift");
    /** Middle, scale and corner of a round part. */
    const round = (element: HTMLElement | null): [x: number, y: number, scale: number, corner: number] => {
      if (!element) return [0, 0, 0, 0];
      const own = getComputedStyle(element);
      const half = number(own.width) / 2;
      return [number(own.insetInlineStart) + half, number(own.top) + half, scaleOf(own), number(own.borderTopLeftRadius)];
    };
    if (status === "failed" && error) placeError(box.left + x + shift, w, width);
    const [photoX, photoY, photoScale, photoR] = round(photo);
    const [discX, discY, discScale] = round(disc);
    return {
      x: x + shift,
      y: (number(room.height) - h) * (side === "top" ? 1 : side === "bottom" ? 0 : 0.5),
      w,
      h,
      r: Math.min(number(style.borderTopLeftRadius), w / 2, h / 2),
      zoom: 1,
      nudge: 0,
      photoX,
      photoY,
      photo: photoScale,
      photoR,
      discX,
      discY,
      disc: discScale,
      tick: discScale ? 1 : 0,
      bar: bar ? scaleOf(getComputedStyle(bar)) : 0,
    };
  };

  /** Beside the shape if it fits there, else under it; never over the edge of the screen. */
  const placeError = (left: number, w: number, width: number): void => {
    root.dataset.errorSide = options.errorSide ?? "bottom";
    root.style.removeProperty("--morph-button-error-shift");
    const box = error!.getBoundingClientRect();
    if (!box.width) return;
    if (root.dataset.errorSide === "end") {
      if (box.left >= 0 && box.right <= width) return;
      root.dataset.errorSide = "bottom";
    }
    const half = error!.getBoundingClientRect().width / 2;
    const middle = left + w / 2;
    const shift = clamp(middle, Math.min(MARGIN, left) + half, width - Math.min(MARGIN, width - left - w) - half) - middle;
    if (shift) root.style.setProperty("--morph-button-error-shift", px(shift));
  };

  let rest = restNow();
  const body = springs<Part>(rest, ["zoom", "photo", "disc", "tick", "bar"]);

  /** Frames since the flight began. */
  const frame = (): number => ((Number(clock?.currentTime) || 0) * RATE) / 1000;

  const items = (): HTMLElement[] => {
    const named = [...card.querySelectorAll<HTMLElement>("[data-morph-item]")];
    return named.length ? named : ([...card.children] as HTMLElement[]).filter((child) => !child.hasAttribute("data-morph-room"));
  };

  /** Everything that changes beside the springs, with the way it changes. */
  const changesTo = (next: MorphButtonStatus, from: MorphButtonStatus, lands: number): (readonly [HTMLElement | null, readonly Change[]])[] => {
    const back = from === "card" ? 50 : 0;
    const colours = next === "failed" && isBar() ? 40 : next === "idle" ? back : next === "done" && !isBar() ? lands : 0;
    // Under the disc nobody sees the colour jump.
    const isCovered = next === "card" && isBar() && body.read(frame()).disc > 0.9;
    const comes = next === "idle" ? 130 + back : 0;
    const again = next === "failed" ? 160 : 0;
    return [
      [
        shape,
        [
          ["backgroundColor", colours, isCovered ? 0 : 200, "linear"],
          // Quick, in the middle of the other: half way between white and black words cannot be read.
          ["color", colours + (isCovered ? 0 : 60), 80, "linear"],
          ["boxShadow", colours, 260, "linear"],
        ],
      ],
      [
        icon,
        [
          ["opacity", comes, 120],
          ["scale", comes, 200],
        ],
      ],
      [
        retry,
        [
          ["opacity", again, 120],
          ["scale", again, 200],
        ],
      ],
      [
        amount,
        [
          ["opacity", next === "pending" ? 200 : next === "done" ? 180 : 0, 120],
          ["translate", next === "pending" ? 200 : next === "done" ? 180 : 0, 200],
        ],
      ],
      [
        error,
        next === "failed"
          ? [
              ["opacity", 140, 180],
              ["translate", 140, 320],
            ]
          : [
              ["opacity", 0, 120],
              ["translate", 0, 140],
            ],
      ],
    ];
  };

  /** Springs of a change. `lands`: when the line leaves its circle. */
  const legsTo = (next: MorphButtonStatus, from: MorphButtonStatus, to: Rest, now: Rest, lands: number): Partial<Record<Part, Leg>> => {
    const legs: Partial<Record<Part, Leg>> = {};
    const set = (parts: Part[], stiffness: number, damping: number, at = 0): void => {
      for (const part of parts) legs[part] = { to: to[part], stiffness, damping, at };
    };
    const box: Part[] = ["x", "y", "w", "h", "r", "zoom"];
    const picture: Part[] = ["photoX", "photoY", "photo", "photoR"];
    const badge: Part[] = ["discX", "discY", "disc"];
    set(["nudge"], 900, 30);
    set(["tick"], 120, 20);
    set(badge, 420, 40);
    set(["bar"], 420, 40);
    // A shorter word: the shape follows when the old one has gone.
    const slack = !isBar() && now.w - to.w > 12 ? 90 : 0;
    if (next === "pending") {
      set(box, 380, 32, slack);
      set(picture, 340, 28);
      set(["bar"], 300, 32, 140);
    } else if (next === "failed") {
      const at = isBar() ? 40 : slack;
      set(box, 380, 32, at);
      set(picture, 420, 40, at);
      set(["bar"], 420, 40, at);
      legs.nudge = { to: 0, stiffness: 900, damping: 15, at: 60, kick: -260 };
    } else if (next === "done") {
      if (isBar()) {
        // The bar gets to its end, then it goes, the shape closes, the disc covers it, the tick is drawn.
        set(["bar"], 500, 44, 180);
        set(box, 420, 36, 270);
        set(picture, 340, 28);
        set(["disc"], 260, 26, 330);
        set(["discX", "discY"], 420, 36, 270);
        set(["tick"], 120, 20, 450);
      } else set(box, 380, 32, lands + slack);
    } else if (next === "card") {
      set(box, 340, 30);
      set(picture, 340, 30);
      set(badge, 300, 28);
    } else {
      const at = from === "card" ? 50 : slack;
      set(box, 340, 31, at);
      set(picture, 380, 36, at);
      set(badge, 420, 40, at);
      set(["bar"], 420, 40, at);
    }
    return legs;
  };

  const play = (element: Element | null | undefined, keyframes: Keyframe[], timing: AfterTiming, wait = 0): void => {
    if (element) flight.push(animateAfter(element, wait, keyframes, { fill: "both", ...timing }));
  };

  /** The springs as keyframes. Those of the shape are the clock. */
  const fly = (count: number): void => {
    const all = Array.from({ length: count + 1 }, (_, i) => body.read(i));
    const timing = { duration: (count * 1000) / RATE };
    const sign = directionOf(root);
    play(
      shape,
      all.map((at) => ({
        transform: `translate(${px(at.x + at.nudge)}, ${px(at.y)}) scale(${at.zoom.toFixed(4)})`,
        width: px(Math.max(0, at.w)),
        height: px(Math.max(0, at.h)),
        borderRadius: px(clamp(at.r, 0, Math.min(at.w, at.h) / 2)),
      })),
      timing,
    );
    clock = flight.at(-1);
    const moved = (at: Rest, x: "photoX" | "discX", y: "photoY" | "discY", scale: "photo" | "disc") =>
      `translate(${px((at[x] - rest[x]) * sign)}, ${px(at[y] - rest[y])}) scale(${Math.max(0, at[scale]).toFixed(4)})`;
    play(
      photo,
      all.map((at) => ({ transform: moved(at, "photoX", "photoY", "photo"), borderRadius: px(Math.max(0, at.photoR)) })),
      timing,
    );
    play(
      disc,
      all.map((at) => ({ transform: moved(at, "discX", "discY", "disc") })),
      timing,
    );
    // Lucide draws its check from the long end: a negative offset lets it begin at the short one, as a hand does.
    if (rest.tick)
      play(
        check,
        all.map((at) => ({ strokeDasharray: `${TICK} ${2 * TICK}`, strokeDashoffset: `${(1.2 * TICK * (clamp(at.tick, 0, 1) - 1)).toFixed(2)}` })),
        timing,
      );
    play(
      bar,
      all.map((at) => ({ transform: `scaleX(${clamp(at.bar, 0, 1).toFixed(4)})`, visibility: "visible" })),
      timing,
    );
  };

  const undress = (): void => {
    for (const style of IN_FLIGHT) shape.style.removeProperty(style);
    for (const style of ["position", "inset-inline-start", "top", "width"]) card.style.removeProperty(style);
    disc?.style.removeProperty("inset-inline-start");
  };
  /** Nothing moves any more: only the CSS of the status is left. */
  const land = (): void => {
    for (const timer of timers) clearTimeout(timer);
    timers = [];
    const all = flight;
    flight = [];
    clock = undefined;
    undress();
    delete root.dataset.moving;
    delete root.dataset.leaving;
    card.inert = false;
    for (const animation of all) animation.cancel();
    body.set(rest);
    // A label that changed on the way.
    if (status !== "idle") words.put(wordOf(status));
  };
  /** The words and the line may take longer than the shape. */
  const landWhenSaid = (own: Animation): void => {
    if (clock !== own) return;
    if (root.querySelector('[data-morph-words] [data-text-stage], [data-loader-line="move"]')) later(40, () => landWhenSaid(own));
    else land();
  };

  const wordOf = (next: MorphButtonStatus): string =>
    next === "card" || (next === "done" && isBar()) ? "" : ((next === "idle" ? find("label") : find(`size="${next}"`))?.textContent ?? "").trim();

  const write = (share: number, text: string, isInstant: boolean): void => {
    if (fill && isInstant) fill.style.transition = "none";
    fill?.style.setProperty("--morph-button-progress", `${share}`);
    if (fill && isInstant) {
      void fill.offsetWidth;
      fill.style.transition = "";
    }
    if (!amount) return;
    if (isInstant) {
      stopNumberRoll(amount);
      amount.textContent = text;
    } else rollNumber(amount, text, { motion: "step" });
  };

  /**
   * Where the travelling piece is seen, in shares of the bar from its left end. Read it before a new status is set: the bar is part of
   * the shape, and closed to a circle the shape has no room for it.
   */
  const pieceNow = (): Piece | undefined => {
    if (!bar?.hasAttribute("data-unknown") || !fill || isStill()) return undefined;
    const room = bar.getBoundingClientRect();
    if (!room.width) return undefined;
    const box = fill.getBoundingClientRect();
    const from = clamp((box.left - room.left) / room.width, 0, 1);
    const to = clamp((box.right - room.left) / room.width, 0, 1);
    // Out of the bar at this moment: it comes in at the start.
    const start = directionOf(root) === 1 ? 0 : 1;
    return to > from ? [from, to] : [start, start];
  };

  /** The number behind a travelling piece got known: the piece grows or shrinks to that share from where it is. */
  const settle = (piece: Piece | undefined, share: number): void => {
    if (!fill || !piece) return;
    const poseOfPiece = ([from, to]: Piece): Keyframe => ({
      transform: `translateX(${(from * 100).toFixed(2)}%) scaleX(${(to - from).toFixed(4)})`,
      transformOrigin: "0 0",
    });
    // Ends on what the CSS says, so nothing has to be taken away.
    animateAfter(fill, 0, [poseOfPiece(piece), poseOfPiece(directionOf(root) === 1 ? [0, share] : [1 - share, 1])], { duration: 170, easing: "ease-out" });
  };

  /** The bar is full before it goes. */
  const fillUp = (piece: Piece | undefined): void => {
    if (!bar) return;
    const isUnknown = bar.hasAttribute("data-unknown");
    bar.removeAttribute("data-unknown");
    write(1, isUnknown ? "" : "100%", isUnknown);
    settle(piece, 1);
  };

  const focusable = (): HTMLElement | null =>
    card.querySelector<HTMLElement>("button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex='0']");

  const go = (next: MorphButtonStatus): number => {
    const from = status;
    const word = wordOf(next);
    if (next === from) {
      // Another label while the status stays.
      if (next !== "idle" && !clock) words.put(word);
      return 0;
    }
    const isInstant = isStill() || !root.isConnected;
    const holder = holderOf(root.ownerDocument);
    const hadFocus = holder !== null && root.contains(holder);

    // What is on screen.
    const piece = pieceNow();
    const heldPiece = piece && getComputedStyle(fill!).transform;
    if (!clock) body.set((rest = restNow()));
    if (from === "idle" && !clock) words.put(wordOf("idle"));
    words.hold();
    const pulled = pull?.take();
    if (pulled && (pulled.y || pulled.zoom !== 1)) {
      const at = body.read(frame());
      body.set({ y: at.y + pulled.y, zoom: pulled.zoom }, { y: pulled.speed });
    }
    const now = body.read(frame());
    const since = frame();
    const lines = from === "card" || root.dataset.leaving !== undefined ? items() : [];
    const seenLines = new Map(lines.map((item) => [item, poseOf(item)]));
    const cardWidth = getComputedStyle(card).width;
    const parts = changesTo(next, from, 0);
    const seen = parts.map(([element, changes]) => {
      const style = element && getComputedStyle(element);
      return style && changes.map(([property]) => style[property]);
    });

    // The new rest.
    for (const timer of timers) clearTimeout(timer);
    timers = [];
    const before = flight;
    flight = [];
    clock = undefined;
    for (const animation of before) animation.cancel();
    undress();
    status = next;
    root.dataset.status = next;
    delete root.dataset.moving;
    delete root.dataset.leaving;
    card.inert = next !== "card";
    if (next === "done") fillUp(piece);
    else if (next === "failed" || next === "idle") fill?.style.setProperty("--morph-button-progress", "0");
    rest = restNow();

    let lands = 0;
    if (line) {
      if (next === "pending") line.spin(80);
      else if (next === "done") lands = line.land();
      else line.leave();
    }
    if (hadFocus) {
      if (next === "card") moveFocus(focusable() ?? card);
      else if (from === "card") moveFocus(button);
    }

    if (isInstant) {
      words.say(word, 0, 0, true);
      body.set(rest);
      card.inert = false;
      // Only the colours take their time.
      if (typeof shape.animate === "function")
        parts[0]![1].forEach(([property], i) =>
          animateAfter(shape, property === "color" ? 60 : 0, [{ [property]: seen[0]![i] }, { [property]: getComputedStyle(shape)[property] }] as Keyframe[], {
            duration: property === "color" ? 80 : 200,
          }),
        );
      return 0;
    }

    // The words.
    const back = from === "card" ? 50 : 0;
    // The photo is something to look at between two words; without one they come closer together.
    const gap = photo ? 100 : 60;
    if (!isBar() && next === "done") later(lands, () => words.say(word, 0, 30, false));
    else if (isBar())
      words.say(word, next === "done" ? 180 : next === "failed" ? 40 : 0, next === "pending" ? gap : next === "failed" ? gap + 30 : back + gap, false);
    else words.say(word, 0, next === "pending" ? 60 : 40, false);

    // It stops where it is while the bar goes.
    if (heldPiece && (next === "failed" || next === "idle")) play(fill, [{ transform: heldPiece }, { transform: heldPiece }], { duration: 1 });

    // The rest of it: from what was seen to what the CSS says now.
    let longest = 0;
    changesTo(next, from, lands).forEach(([element, changes], n) => {
      if (!element) return;
      const style = getComputedStyle(element);
      changes.forEach(([property, wait, duration, easing = SMOOTH], i) => {
        const start = seen[n]![i]!;
        const end = style[property];
        if (start === end) return;
        longest = Math.max(longest, wait + duration);
        play(element, [{ [property]: start }, { [property]: end }], { duration, easing }, wait);
      });
    });
    if (next === "card") {
      const middle = shape.getBoundingClientRect();
      items().forEach((item, i) => {
        const at = seenLines.get(item) ?? { opacity: "0", translate: comesFrom(item, middle) };
        const wait = 100 + 34 * i;
        longest = Math.max(longest, wait + 340);
        play(item, [{ opacity: Number(at.opacity) }, { opacity: 1 }], { duration: 180, easing: SMOOTH }, wait);
        play(item, [{ translate: at.translate }, { translate: "0px" }], { duration: 340, easing: HOP }, wait);
      });
    } else if (lines.length) {
      // The card stays as wide as it was while it goes.
      root.dataset.leaving = "";
      const middle = shape.getBoundingClientRect();
      for (const item of lines) {
        const at = seenLines.get(item)!;
        const goes = [
          { opacity: Number(at.opacity), translate: at.translate },
          { opacity: 0, translate: comesFrom(item, middle) },
        ];
        play(item, goes, { duration: 110, easing: SMOOTH });
      }
    }
    if (next === "card" || lines.length) {
      const width = next === "card" ? getComputedStyle(card).width : cardWidth;
      Object.assign(card.style, { position: "absolute", insetInlineStart: "0", top: "0", width });
    }
    Object.assign(shape.style, { position: "absolute", left: "0", top: "0", margin: "0", translate: "none", minWidth: "0", maxWidth: "none", minHeight: "0" });
    // Its place may be a share of the width, which is on its way now.
    if (disc) disc.style.insetInlineStart = px(rest.discX - disc.offsetWidth / 2);
    root.dataset.moving = "";

    fly(body.plan(since, legsTo(next, from, rest, now, lands), frames(longest)));
    const own = clock!;
    own.onfinish = () => landWhenSaid(own);
    return next === "done" ? (isBar() ? 450 : lands) : 0;
  };

  const poseOf = (item: HTMLElement): { opacity: string; translate: string } => {
    const { opacity, translate } = getComputedStyle(item);
    return { opacity, translate: translate === "none" ? "0px" : translate };
  };
  /** From behind the photo; without one from the middle of the shape. */
  const comesFrom = (item: HTMLElement, middle: DOMRect): string => {
    if (photo) return `${-36 * directionOf(root)}px`;
    const box = item.getBoundingClientRect();
    const x = clamp((middle.left + middle.width / 2 - box.left - box.width / 2) * 0.25, -24, 24);
    return `${px(x)} ${px(clamp((middle.top + middle.height / 2 - box.top - box.height / 2) * 0.5, -16, 16))}`;
  };

  const close = (): unknown => {
    if (!options.onStatusChange) return void go("idle");
    return options.onStatusChange("idle");
  };
  const key = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || event.defaultPrevented || status !== "card") return;
    const active = root.ownerDocument.activeElement;
    // Safari focuses nothing on a click: then the card is what the person is on.
    if (active && active !== root.ownerDocument.body && !root.contains(active)) return;
    event.preventDefault();
    close();
  };
  const resize = (): void => {
    if (status !== "idle" && !clock) body.set((rest = restNow()));
  };
  root.ownerDocument.addEventListener("keydown", key);
  view.addEventListener("resize", resize);
  pull = attachPull({
    shape,
    place,
    card,
    canStart: () => status === "card",
    smallest: () => Math.min(1, Math.max(button.offsetWidth / (rest.w || 1), button.offsetHeight / (rest.h || 1))),
    onRelease: close,
  });

  return {
    get status() {
      return status;
    },
    get isMoving() {
      return clock !== undefined;
    },
    go,
    progress(value) {
      if (!bar || status === "done") return;
      const piece = value === undefined || status !== "pending" ? undefined : pieceNow();
      bar.toggleAttribute("data-unknown", value === undefined);
      const share = clamp(value ?? 0, 0, 100);
      write(share / 100, value === undefined ? "" : `${Math.round(share)}%`, status !== "pending" || piece !== undefined);
      settle(piece, share / 100);
    },
    press: (event) => pull!.press(event),
    key,
    destroy() {
      root.ownerDocument.removeEventListener("keydown", key);
      view.removeEventListener("resize", resize);
      land();
      pull!.destroy();
      line?.destroy();
      words.destroy();
      if (amount) stopNumberRoll(amount);
    },
  };
}

const scaleOf = (style: CSSStyleDeclaration): number => Number(/^matrix\(([^,]+)/.exec(style.transform)?.[1] ?? 1);
