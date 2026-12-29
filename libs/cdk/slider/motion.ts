// Motion of a slider: a thumb that travels to a new place while its value is there at once, a bubble with the value beside the finger,
// a track that gives a little past its end, digits that roll when the value is set from outside.
// Spec: docs/design/specs/2026-12-24-numbers-design.md.
// The places stay percentages in the styles the slider writes itself; everything here is an offset from them, written as `translate`
// and `transform` and gone at rest. `Slider` takes this as its `motion` prop and knows its type only: without it none of this ships.
import { springSamples, springValue, type SpringValue } from "../gestures/spring.ts";
import { clamp, reducesMotion, resist, setText } from "../gestures/utils.ts";
import { dropPicture, isInView, pixelOf, rollOver, type PicturePart } from "../number/picture.ts";

/** How a slider stands. */
export interface SliderStand {
  /** Place of every thumb on the track, 0 to 1. */
  readonly places: readonly number[];
  readonly values: readonly number[];
  /** What every thumb says. Empty for a page that wakes up with words of its own: then `text` is what the output said. */
  readonly labels: readonly string[];
  readonly text?: string;
  /** Which thumbs a pointer holds. */
  readonly held: readonly boolean[];
}

export interface SliderChange extends SliderStand {
  readonly before: SliderStand;
  /** Id of the range input of every thumb. */
  readonly ids: readonly string[];
  readonly isVertical: boolean;
  /** Values grow from right to left. */
  readonly isRtl: boolean;
  /** Thumbs rest on steps while they are pulled (`snap="drag"`). */
  readonly isStepped: boolean;
  /** Decimal sign of the locale. */
  decimal(): string;
  /** The thumbs have arrived. */
  onRest(): void;
}

/** What a `Slider` tells its motion. */
export interface SliderMotion {
  /** What the server wrote, asked for before a page that wakes up writes something else. */
  remember?: (id: string) => { text: string; values: number[] } | undefined;
  /** The thumbs stand somewhere else, or are held or let go. */
  moved: (page: Document, change: SliderChange) => void;
  /** A held thumb is pulled past an end of the track by so many pixels: less than 0 at the start, 0 when it is back. */
  beyond?: (track: HTMLElement, distance: number, isVertical: boolean, isRtl: boolean) => void;
}

export interface SliderMotionOptions {
  /** The value beside a thumb that is pulled. Thumbs with content of their own have none. @default true */
  hasBubble?: boolean;
  /** Class of the bubble. @default "rv-SliderBubble" */
  bubbleClass?: string;
  /** Finds the coloured part inside the track. @default ".rv-SliderFill" */
  fill?: string;
}

/** Springs without a swing: a thumb that goes to the finger or to its step, and one that is sent from outside. */
const QUICK = { stiffness: 2500, damping: 100 };
const SENT = { stiffness: 900, damping: 60 };
/** The track follows a finger at most this far past its end. */
const PAST = 10;
/** The bubble stands this far from the thumb, this far inside the screen and this far from the next one. */
const GAP = 8;
const APART = 4;

const outputOf = (page: Document, id: string): HTMLElement | null => page.querySelector(`output[for~="${CSS.escape(id)}"]`);

function remember(id: string): { text: string; values: number[] } | undefined {
  if (typeof document === "undefined") return undefined;
  const values: number[] = [];
  for (let input; (input = document.getElementById(`${id}-${values.length}`));) values.push(Number(input.getAttribute("value")));
  return values.length ? { text: outputOf(document, `${id}-0`)?.textContent ?? "", values } : undefined;
}

/* The bubble. */

interface Bubble {
  /** Middle of its thumb on the screen, `moved` pixels of the track from where it was taken. */
  middle(moved: number): number;
  /** Size along the track, on the screen. */
  size(): number;
  /** Its middle should be here. The bubble moves with its thumb, so only the difference is written. */
  put(middle: number, wish: number): void;
  say(text: string): void;
  hide(): void;
  /** Place of the thumb when it was taken. */
  readonly place: number;
}

/** The value beside the finger. It grows out of the thumb and goes back into it. */
function showBubble(thumb: HTMLElement, place: number, text: string, isVertical: boolean, className: string): Bubble {
  const document = thumb.ownerDocument;
  const at = thumb.getBoundingClientRect();
  const host = document.createElement("span");
  const face = document.createElement("span");
  host.setAttribute("aria-hidden", "true");
  host.setAttribute("data-slider-bubble", "");
  face.className = className;
  face.style.display = "block";
  face.textContent = text;
  host.style.cssText = "position:absolute;z-index:1;width:max-content;pointer-events:none";
  host.append(face);
  thumb.append(host);
  const pixel = pixelOf(host);
  host.style.width = "max-content";
  const own = host.getBoundingClientRect();
  // Beside the finger, not under it: above a horizontal slider, at the left of a vertical one, on the other side without room.
  const isTurned = (isVertical ? at.left - own.width : at.top - own.height) < GAP * 2;
  const [edge, across] = isVertical ? [isTurned ? "left" : "right", "top"] : [isTurned ? "top" : "bottom", "left"];
  host.style.setProperty(edge!, `calc(100% + ${GAP}px)`);
  host.style.setProperty(across!, "50%");
  face.style.transformOrigin = isVertical ? (isTurned ? "0 50%" : "100% 50%") : isTurned ? "50% 0" : "50% 100%";
  const out = springValue(0, {
    precision: 0.004,
    pose(a) {
      const way = `${(isTurned ? -16 : 16) * (1 - a)}px`;
      return [[face, { transform: `translate(${isVertical ? `${way}, 0` : `0, ${way}`}) scale(${0.3 + 0.7 * a})`, opacity: clamp(a * 2.4 - 0.3, 0, 1) }]];
    },
  });
  if (reducesMotion()) face.animate?.({ opacity: [0, 1] }, 120);
  else out.set(0);
  out.to(1, { stiffness: 1200, damping: 69 });
  const from = isVertical ? at.top + at.height / 2 : at.left + at.width / 2;
  return {
    place,
    middle: (moved) => from + moved * pixel,
    size: () => host.getBoundingClientRect()[isVertical ? "height" : "width"],
    put(middle, wish) {
      const { clientWidth, clientHeight } = document.documentElement;
      const px = (screen: number): string => `${((screen - middle) / pixel).toFixed(2)}px`;
      // Its own size stays with the browser: no look at it while the finger moves.
      const shift = `max(${px(GAP)}, min(${px(wish)} - 50%, ${px((isVertical ? clientHeight : clientWidth) - GAP)} - 100%))`;
      host.style.translate = isVertical ? `0 ${shift}` : `${shift} 0`;
    },
    say: (next) => setText(face, next),
    hide: () => out.to(0, { ...SENT, onRest: () => host.remove() }),
  };
}

/** A thumb with something of its own in it: it says its value itself, or has no room beside it. */
const hasContent = (thumb: HTMLElement): boolean =>
  [...thumb.childNodes].some((child) =>
    child instanceof Element ? !child.querySelector("input") && !child.hasAttribute("data-slider-bubble") : child.nodeType === 3 && !!child.nodeValue!.trim(),
  );

/* The way of the thumbs and of the colour between them. */

interface Mover {
  readonly thumbs: readonly HTMLElement[];
  readonly bubbles: Map<number, Bubble>;
  change: SliderChange;
  /** Offsets of the thumbs from their places, 60 a second, in pixels towards the end of the track. */
  ways: readonly (readonly number[])[];
  /** Length of the track. */
  size: number;
  fill: HTMLElement | null;
  /** The two ends of the colour, 0 to 1. */
  ends: readonly [number, number];
  /** Counts along the ways. */
  readonly flight: SpringValue;
  /** What the output said before the changes it is about to be looked at for. */
  said: SliderStand | undefined;
}

const movers = new WeakMap<HTMLElement, Mover>();
const pasts = new WeakMap<HTMLElement, SpringValue>();

/** Where a way is at a moment. */
function along(way: readonly number[], at: number): number {
  const index = Math.floor(at);
  const from = way[index] ?? 0;
  return from + ((way[index + 1] ?? 0) - from) * (at - index);
}

/** On the screen pixels count down the page and to the right, values up and, in some languages, to the left. */
const signOf = (change: SliderChange): 1 | -1 => (change.isVertical || change.isRtl ? -1 : 1);

function moverOf(thumbs: readonly HTMLElement[], change: SliderChange, fill: HTMLElement | null): Mover {
  const flight = springValue(0, {
    pose(at) {
      const { isVertical, places } = mover.change;
      const sign = signOf(mover.change);
      const { size } = mover;
      const ways = mover.ways.map((way) => along(way, at));
      const poses: [HTMLElement, Record<string, string>][] = thumbs.map((thumb, i) => {
        const way = `${(sign * ways[i]!).toFixed(2)}px`;
        return [thumb, { translate: isVertical ? `0 ${way}` : `${way} 0` }];
      });
      if (mover.fill) {
        const [start, end] = mover.ends;
        const last = ways.length - 1;
        const shown = places.map((place, i) => place + ways[i]! / size);
        // One thumb pulls the end it stands at; the other end is where the colour begins.
        const fixed = Math.abs(start - places[0]!) < Math.abs(end - places[0]!) ? end : start;
        const [from, to] = last ? [shown[0]!, shown[last]!] : [Math.min(fixed, shown[0]!), Math.max(fixed, shown[0]!)];
        const shift = `${(sign * (from - start) * size).toFixed(2)}px`;
        const scale = Math.max(0, to - from).toFixed(5);
        poses.push([mover.fill, { transform: isVertical ? `translateY(${shift}) scaleY(${scale})` : `translateX(${shift}) scaleX(${scale})` }]);
      }
      return poses;
    },
  });
  const mover: Mover = { thumbs, bubbles: new Map(), change, ways: thumbs.map(() => [0]), size: 1, fill, ends: [0, 0], flight, said: undefined };
  return mover;
}

/** The thumbs go their ways, from the beginning. */
function fly(mover: Mover, track: HTMLElement): void {
  const { fill, change, thumbs, flight } = mover;
  const { isVertical, isRtl } = change;
  mover.size = (isVertical ? track.clientHeight : track.clientWidth) || 1;
  if (fill) {
    const { style } = fill;
    const start = parseFloat(isVertical ? style.bottom : style.insetInlineStart) / 100 || 0;
    mover.ends = [start, start + (parseFloat(isVertical ? style.height : style.width) / 100 || 0)];
    // As long as the track, so that a transform alone can make it any length, also when it ends at nothing.
    style[isVertical ? "minHeight" : "minWidth"] = "100%";
    style.transformOrigin = isVertical ? "50% 100%" : isRtl ? "100% 50%" : "0 50%";
  }
  const last = Math.max(1, ...mover.ways.map((way) => way.length - 1));
  flight.set(0);
  flight.to(last, {
    samples: Array.from({ length: last + 1 }, (_, i) => i),
    onRest() {
      mover.ways = thumbs.map(() => [0]);
      for (const thumb of thumbs) thumb.style.translate = "";
      if (fill) fill.style.minWidth = fill.style.minHeight = fill.style.transformOrigin = fill.style.transform = "";
      mover.change.onRest();
    },
  });
}

function placeBubbles(mover: Mover): void {
  const { change, bubbles, size } = mover;
  const shown = [...bubbles].map(([i, bubble]) => {
    bubble.say(change.labels[i] ?? "");
    const middle = bubble.middle(signOf(change) * (change.places[i]! - bubble.place) * size);
    return { bubble, middle, wish: middle, size: 0 };
  });
  shown.sort((a, b) => a.middle - b.middle);
  // Two fingers on two thumbs that meet: each bubble gives way by half. Only now their sizes matter.
  if (shown.length > 1) for (const one of shown) one.size = one.bubble.size();
  for (let i = 1; i < shown.length; i++) {
    const [a, b] = [shown[i - 1]!, shown[i]!];
    const missing = (a.size + b.size) / 2 + APART - (b.wish - a.wish);
    if (missing > 0) [a.wish, b.wish] = [a.wish - missing / 2, b.wish + missing / 2];
  }
  for (const { bubble, middle, wish } of shown) bubble.put(middle, wish);
}

/* The digits of the output. */

const DIGIT = /\p{Nd}/u;

/** The text of the output, cut into what the thumbs say and what stands between. */
function partsOf(text: string, change: SliderChange): PicturePart[] | undefined {
  const { labels, values, before } = change;
  if (before.labels.length < labels.length)
    return labels.length === 1 ? [{ text, from: before.text, value: values[0], previousValue: before.values[0] }] : undefined;
  const parts: PicturePart[] = [];
  let at = 0;
  for (let i = 0; i < labels.length; i++) {
    const next = text.indexOf(labels[i]!, at);
    if (next < 0) return undefined;
    if (next > at) parts.push({ text: text.slice(at, next) });
    parts.push({ text: labels[i]!, from: before.labels[i], value: values[i], previousValue: before.values[i] });
    at = next + labels[i]!.length;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts;
}

function turnOutput(page: Document, change: SliderChange, isHeld: boolean): void {
  const output = outputOf(page, change.ids[0]!);
  if (!output) return;
  // Under a finger the value is there at once.
  if (isHeld || output.childElementCount) return dropPicture(output);
  const text = output.textContent!;
  const parts = partsOf(text, change);
  if (!parts || parts.every((part) => part.from === undefined || part.from === part.text)) return dropPicture(output);
  if (parts.every((part) => part.from === undefined || (DIGIT.test(part.from) && DIGIT.test(part.text)))) return rollOver(output, parts, change.decimal());
  dropPicture(output);
  if (!reducesMotion() && isInView(output))
    output.animate?.([{ opacity: 0, transform: "translateY(40%)" }, {}], { duration: 180, easing: "cubic-bezier(0.2, 0, 0, 1)" });
}

/** The motion of a slider, for its `motion` prop. One for any number of sliders. */
export function sliderMotion(options: SliderMotionOptions = {}): SliderMotion {
  const { hasBubble = true, bubbleClass = "rv-SliderBubble", fill = ".rv-SliderFill" } = options;
  return {
    remember,
    moved(page, change) {
      const { before, held, places, ids, isVertical } = change;
      const thumbs = ids.map((id) => page.getElementById(id)?.closest<HTMLElement>('[style*="touch-action"]') ?? null);
      const track = thumbs[0]?.offsetParent as HTMLElement | null | undefined;
      if (!track || thumbs.includes(null)) return change.onRest();
      let mover = movers.get(track);
      if (!mover || mover.thumbs.some((thumb, i) => thumb !== thumbs[i]) || mover.thumbs.length !== thumbs.length) {
        mover = moverOf(thumbs as HTMLElement[], change, track.querySelector<HTMLElement>(fill));
        movers.set(track, mover);
      }
      mover.change = change;
      if (change.values.some((value, i) => value !== before.values[i])) {
        const its = mover;
        // The slider may write its output only after this: it is looked at when the page is written, once for all changes until then.
        if (!its.said)
          queueMicrotask(() => {
            const said = its.said!;
            its.said = undefined;
            turnOutput(page, { ...its.change, before: said }, its.change.held.some(Boolean) || said.held.some(Boolean));
          });
        its.said ??= before;
      }

      const { flight } = mover;
      const wasFlying = flight.isMoving;
      const at = wasFlying ? flight.get() : 0;
      let isNew = false;
      const size = (): number => (isVertical ? track.clientHeight : track.clientWidth);
      mover.ways = mover.ways.map((way, i) => {
        const jump = before.places[i]! - places[i]!;
        const isPulled = held[i] && before.held[i] && !change.isStepped;
        // Under a finger the place is the finger's. What is left of a way goes on, so the thumb catches up with a finger that moves.
        if (!jump || isPulled) return wasFlying ? Array.from({ length: Math.max(1, Math.ceil(way.length - at)) }, (_, k) => along(way, at + k)) : [0];
        isNew = true;
        const spring = held[i] || before.held[i] ? QUICK : SENT;
        const velocity = wasFlying ? (along(way, at + 1) - along(way, at)) * 60 : 0;
        return springSamples((wasFlying ? along(way, at) : 0) + jump * size(), 0, { velocity, ...spring });
      });
      if (isNew || wasFlying) fly(mover, track);
      else if (!held.some(Boolean)) change.onRest();

      const { bubbles } = mover;
      held.forEach((isHeld, i) => {
        if (isHeld === !!before.held[i]) return;
        if (!isHeld) {
          bubbles.get(i)?.hide();
          bubbles.delete(i);
        } else if (hasBubble && !hasContent(thumbs[i]!)) {
          mover.size = size();
          bubbles.set(i, showBubble(thumbs[i]!, places[i]!, change.labels[i] ?? "", isVertical, bubbleClass));
        }
      });
      if (bubbles.size) placeBubbles(mover);
      const past = pasts.get(track);
      if (past?.get() && !held.some(Boolean)) past.to(0, { velocity: 0, ...SENT });
    },
    beyond(track, distance, isVertical, isRtl) {
      let past = pasts.get(track);
      if (!past) {
        if (!distance || reducesMotion()) return;
        const length = (isVertical ? track.offsetHeight : track.offsetWidth) || 1;
        const [axis, way] = isVertical ? ["Y", -1] : ["X", isRtl ? -1 : 1];
        past = springValue(0, {
          precision: 0.2,
          pose(x) {
            const longer = 1 + Math.abs(x) / length;
            const thinner = 1 - Math.abs(x) / 130;
            return [
              [
                track,
                {
                  transform: x
                    ? `translate${axis}(${((way as number) * x) / 2}px) scale(${isVertical ? `${thinner}, ${longer}` : `${longer}, ${thinner}`})`
                    : "none",
                },
              ],
            ];
          },
        });
        pasts.set(track, past);
      }
      const next = resist(distance, PAST);
      if (next || past.get()) past.set(next);
    },
  };
}
