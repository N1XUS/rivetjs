// @rivetjs/cdk/lightbox/motion: a picture comes out of its small version on the page and goes back into the one of the picture shown last. For
// the `motion` prop of `Lightbox`.
//
// - The small picture on the page is never touched and nothing is copied: the picture of the slide lies exactly on it, grows, and what the
//   small one cuts off comes in. At the end of the way back it fades out over the small one, so that nothing is seen of the change.
// - transform and opacity only, played by the browser. The opening is cut by four boxes around the picture, one for each corner; they are part
//   of the slide and `display: contents` at rest, so a picture is never moved in the document.
// - The page is dimmed by a layer of its own (`pageLayer`), which also follows a pulled picture. While closing it only gets lighter.
// - Which small picture belongs to a slide: `origin(index)`, else an `<img>` of the page with the same address as the slide's `thumbnail`,
//   `src` or one of its `srcSet`. Without one the lightbox fades.
// - No size, corner or color of anybody's styles is known here; everything is read, in pixels of the overlay (`zoom`, scaled parents).
// - At rest: no styles, no layers, no frames. The app's own CSS animation on the overlay wins: then this does nothing.
import { untrack } from "@rivetjs/reactivity";
import { springValue } from "../gestures/spring.ts";
import { reducesMotion } from "../gestures/utils.ts";
import { isFocusVisible, setupGlobalFocusEvents } from "../interactions/focus-visible.tsx";
import { exact, hasOwnMotion, pageLayer, scaleOf, wear } from "../modal/layers.ts";
import type { DialogMotionController, DialogParts, DialogSource } from "../modal/motion.ts";
import type { Styled } from "../panel-motion/frames.ts";
import { borrowStyles, paced, px, ramp } from "../panel-motion/layers.ts";
import type { Box } from "../panel-motion/types.ts";
import { endLightboxTurn, lightboxController, lightboxFlights } from "./behaviour.ts";
import { isImageSlide, lightboxIndex, lightboxSlides, type LightboxState } from "./state.ts";

/** How the page is dimmed while a slide is in the hand. */
export interface LightboxFlight {
  /** `1`: as it is when the lightbox is open. */
  light(value: number): void;
  lightTo(value: 1): void;
}

export interface LightboxMotion {
  attach(parts: DialogParts, source: DialogSource, state: LightboxState): DialogMotionController;
  /** The picture on the page that shows slide `index`. */
  pictureOf(state: LightboxState, index: number): HTMLImageElement | undefined;
}

/** Open looks finished after 300 ms, closed after 240. */
const OPENING = paced(20);
const CLOSING = paced(24);
/** Lying on the small picture again, it goes. */
const LANDING = 90;
/** Reduced motion. */
const FADE = 100;

const lerp = (from: number, to: number, at: number): number => from + (to - from) * at;
const sidesOf = ({ left, top, width, height }: Box): [number, number, number, number] => [left, top, left + width, top + height];
const boxOf = (left: number, top: number, right: number, bottom: number): Box => ({ left, top, width: right - left, height: bottom - top });
const between = (from: Box, to: Box, at: number): Box => ({
  left: lerp(from.left, to.left, at),
  top: lerp(from.top, to.top, at),
  width: lerp(from.width, to.width, at),
  height: lerp(from.height, to.height, at),
});
const centerOf = ({ left, top, width, height }: Box): [number, number] => [left + width / 2, top + height / 2];

/* ------------------------------------------------------------------------------------------------
 * The small picture
 * ----------------------------------------------------------------------------------------------*/

const addressOf = (url: string | undefined): string | undefined => {
  if (!url) return undefined;
  try {
    return new URL(url, document.baseURI).href;
  } catch {
    return undefined;
  }
};

/** What is left of a box after everything around it that cuts, and the roundest corner that cuts it. */
function seenOf(element: Element, box: Box): { seen: Box; radius: number } | undefined {
  let [left, top, right, bottom] = sidesOf(box);
  let radius = 0;
  for (let part: Element | null = element; part && part !== document.documentElement; part = part.parentElement) {
    const style = getComputedStyle(part);
    if (part !== element && style.overflowX === "visible" && style.overflowY === "visible") continue;
    // What the page scrolls with cuts nothing by itself.
    if (part === document.body) continue;
    const rect = part.getBoundingClientRect();
    const scale = rect.width / ((part as HTMLElement).offsetWidth || rect.width);
    const [l, t, r, b] = sidesOf(rect);
    if (part !== element) {
      left = Math.max(left, l + parseFloat(style.borderLeftWidth) * scale);
      top = Math.max(top, t + parseFloat(style.borderTopWidth) * scale);
      right = Math.min(right, r - parseFloat(style.borderRightWidth) * scale);
      bottom = Math.min(bottom, b - parseFloat(style.borderBottomWidth) * scale);
    }
    if (right - left < 1 || bottom - top < 1) return undefined;
    const isEdge = Math.max(Math.abs(left - l), Math.abs(top - t), Math.abs(right - r), Math.abs(bottom - b)) <= 3;
    if (isEdge)
      for (const corner of [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomLeftRadius, style.borderBottomRightRadius]) {
        const length = parseFloat(corner) || 0;
        radius = Math.max(radius, corner.includes("%") ? (length / 100) * rect.width : length * scale);
      }
  }
  const seen = boxOf(left, top, right, bottom);
  return { seen, radius: Math.min(radius, seen.width / 2, seen.height / 2) };
}

const isInWindow = ({ left, top, width, height }: Box): boolean => left < innerWidth && top < innerHeight && left + width > 0 && top + height > 0;

/** The element a slide comes out of: what the app says, else the same picture on the page. */
function originOf(state: LightboxState, index: number): Element | undefined {
  if (state.origin) return state.origin(index) ?? undefined;
  const slide = lightboxSlides(state)[index] as { src?: string; thumbnail?: string; poster?: string; srcSet?: readonly { src: string }[] } | undefined;
  if (!slide) return undefined;
  const addresses = new Set([slide.thumbnail, slide.poster, slide.src, ...(slide.srcSet ?? []).map((source) => source.src)].map(addressOf));
  addresses.delete(undefined);
  let best: Element | undefined;
  let score = 0;
  for (const image of document.querySelectorAll("img")) {
    if (!addresses.has(image.currentSrc) && !addresses.has(image.src)) continue;
    // Not one of the pictures of an open lightbox, and nothing that is not drawn.
    if (image.closest("[data-lightbox-overlay]") || !image.getClientRects().length) continue;
    const active = document.activeElement;
    const isPressed = !!active && active !== document.body && active.contains(image);
    const part = seenOf(image, image.getBoundingClientRect());
    const value = !part ? 1 : isPressed ? 4 : isInWindow(part.seen) ? 3 : 2;
    if (value > score) [best, score] = [image, value];
  }
  return best;
}

const imageIn = (element: Element | undefined): HTMLImageElement | undefined => {
  if (!element || element instanceof HTMLImageElement) return element as HTMLImageElement | undefined;
  const images = element.querySelectorAll("img");
  return images.length === 1 ? images[0] : undefined;
};

interface Small {
  /** What is seen of it, and where the whole picture would be. */
  seen: Box;
  whole: Box;
  radius: number;
  /** Another cut of the picture, or no `<img>` at all: the two are not the same, one fades into the other. */
  isOther: boolean;
}

/** Where the small picture is, in pixels of the window. `ratio`: of the large one. */
function smallOf(element: Element | undefined, ratio: number): Small | undefined {
  if (!element?.isConnected || !element.getClientRects().length) return undefined;
  const image = imageIn(element);
  const part = image ?? element;
  const rect = part.getBoundingClientRect();
  const cut = seenOf(part, rect);
  if (!cut || !isInWindow(cut.seen)) return undefined;
  const cover = (box: Box, wide: number): Box => {
    const width = Math.max(box.width, box.height * wide);
    const [x, y] = centerOf(box);
    return { left: x - width / 2, top: y - width / wide / 2, width, height: width / wide };
  };
  if (!image?.naturalWidth) return { ...cut, whole: cover(cut.seen, ratio), isOther: true };
  const style = getComputedStyle(image);
  const scale = rect.width / (image.offsetWidth || rect.width);
  const edge = (side: string): number =>
    (parseFloat(style.getPropertyValue(`border-${side}-width`)) + parseFloat(style.getPropertyValue(`padding-${side}`))) * scale;
  const [left, top] = [rect.left + edge("left"), rect.top + edge("top")];
  const width = rect.right - edge("right") - left;
  const height = rect.bottom - edge("bottom") - top;
  const own = image.naturalWidth / image.naturalHeight;
  const fit = style.objectFit;
  const isWide = width / height > own;
  const wide = fit === "fill" ? width : (fit === "cover") === isWide ? width : height * own;
  const high = fit === "fill" ? height : wide / own;
  const [x = "50%", y = "50%"] = style.objectPosition.split(" ");
  const at = (value: string, room: number): number => (value.endsWith("%") ? (parseFloat(value) / 100) * room : parseFloat(value) * scale) || 0;
  const painted: Box = { left: left + at(x, width - wide), top: top + at(y, height - high), width: wide, height: high };
  // `contain` leaves room at the sides: only the picture itself flies.
  const [a, b] = [sidesOf(cut.seen), sidesOf(painted)];
  const seen = boxOf(Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3]));
  if (seen.width < 1 || seen.height < 1) return undefined;
  const isOther = Math.abs(painted.width / painted.height / ratio - 1) > 0.02;
  return { seen, radius: Math.min(cut.radius, seen.width / 2, seen.height / 2), whole: isOther ? cover(painted, ratio) : painted, isOther };
}

/* ------------------------------------------------------------------------------------------------
 * The way
 * ----------------------------------------------------------------------------------------------*/

interface Way {
  slide: HTMLElement;
  pose(at: number): Styled[];
  /** Fades out when it lies on the small one. */
  landing?: HTMLElement;
}

/** How far a round corner stays behind a square one, as a part of its radius. */
const CORNER = 1 - Math.SQRT1_2;

function attach({ overlay, modal }: DialogParts, source: DialogSource, state: LightboxState): DialogMotionController {
  // Finger or key: asked when the focus goes back.
  setupGlobalFocusEvents(overlay);
  if (typeof overlay.animate !== "function") return { open: () => undefined, close: () => undefined, destroy() {} };
  const view = overlay.ownerDocument.defaultView!;
  // Asked before the focus goes in. Safari focuses no button that a finger or a mouse pressed: then the page has it.
  const { activeElement, body } = overlay.ownerDocument;
  const opener = activeElement === body ? null : activeElement;
  const first = opener && untrack(() => originOf(state, lightboxIndex(state)));
  /** A button without the picture opened it ("View all"): the focus goes back there, not to a small picture. */
  const isFromElsewhere = !!opener && !(first && (opener.contains(first) || first.contains(opener)));
  let phase: "closed" | "opening" | "open" | "closing" = source.isThere ? "open" : "closed";
  let isOwn = false;
  let isGone = false;
  /** Of the slide on its way, and of what is dimmed. */
  const own = borrowStyles();
  const lit = borrowStyles();
  let way: Way | undefined;
  let page: HTMLElement | undefined;
  /** What fades with the page, and how opaque it is by itself. `isPart`: together with it, not after it. */
  let parts: [element: HTMLElement, opacity: number, isPart: boolean][] = [];
  let isLit = false;
  let fading: Animation | undefined;
  /** The picture on its last moment. */
  let leaving: Animation | undefined;
  let running: Promise<void> = Promise.resolve();
  let finish = (): void => {};
  let turn = 0;

  const containerOf = (): HTMLElement | null => overlay.querySelector<HTMLElement>("[data-lightbox-container]");
  const slideOf = (): HTMLElement | null => overlay.querySelector<HTMLElement>("[data-lightbox-slide][data-current]");

  const flying = springValue(0, { precision: 0.001, pose: (at) => way?.pose(at) ?? [] });
  const light = springValue(1, {
    precision: 0.004,
    pose: (at) => {
      const styles: Styled[] = parts.map(([element, opacity, isPart]) => [element, { opacity: opacity * (isPart ? at : ramp(at, 0.57, 0.43)) }]);
      if (page) styles.push([page, { opacity: at }]);
      return styles;
    },
  });

  /** Takes the page and everything around the picture into the hand. `isWhole`: the pictures fade with it. */
  const dim = (isWhole: boolean, isClosing: boolean): void => {
    const container = containerOf();
    if (!container) return;
    const carousel = container.querySelector<HTMLElement>("[data-lightbox-carousel]");
    if (!isLit) {
      isLit = true;
      const behind = pageLayer(overlay, scaleOf(overlay), lit);
      const around = ([...container.children] as HTMLElement[]).filter((element) => element.style && element !== carousel && !element.contains(carousel));
      parts = around.map((element) => [element, Number(getComputedStyle(element).opacity), false]);
      page = behind?.layer;
      behind?.put();
    }
    const more = isWhole ? [carousel] : isClosing ? [...container.querySelectorAll<HTMLElement>("[data-lightbox-slide]:not([data-current])")] : [];
    for (const element of more) if (element && !parts.some(([part]) => part === element)) parts.push([element, 1, true]);
    // Nothing comes later than the pictures when all of it is one fade.
    if (isWhole) for (const part of parts) part[2] = true;
    for (const [element] of parts) lit.take(element, ["opacity"]);
  };
  const undim = (): void => {
    light.stop();
    lit.giveBack();
    page?.remove();
    page = undefined;
    parts = [];
    isLit = false;
  };
  const drop = (): void => {
    flying.stop();
    own.giveBack();
    way = undefined;
  };

  /** Finds the way between the small picture and the slide. Reads first, then writes. */
  const aim = (slide: HTMLElement): Way | undefined => {
    const picture = slide.querySelector<HTMLElement>("[data-lightbox-picture]");
    const target = picture ?? slide.querySelector<HTMLElement>("[data-lightbox-media]");
    const carousel = slide.parentElement;
    if (!target || !carousel || !target.offsetWidth || !target.offsetHeight) return undefined;
    const style = getComputedStyle(target);
    const scale = scaleOf(overlay);
    // The slide may be in the hand and the track may be turning: both go on by themselves while the picture flies.
    const held = slide.getBoundingClientRect();
    const size = held.width / parseFloat(getComputedStyle(slide).width) || 1;
    const rect = target.getBoundingClientRect();
    const open: Box = { left: (rect.left - held.left) / size, top: (rect.top - held.top) / size, width: rect.width / size, height: rect.height / size };
    const { m41, m42 } = new DOMMatrixReadOnly(getComputedStyle(carousel).transform);
    const track = carousel.getBoundingClientRect();
    const [x0, y0] = [track.left / scale - m41 + carousel.clientLeft, track.top / scale - m42 + carousel.clientTop];
    const small = smallOf(
      untrack(() => originOf(state, lightboxIndex(state))),
      open.width / open.height,
    );
    if (!small) return undefined;
    const local = ({ left, top, width, height }: Box): Box => ({
      left: left / scale - x0,
      top: top / scale - y0,
      width: width / scale,
      height: height / scale,
    });
    const seen = local(small.seen);
    const whole = local(small.whole);

    if (!picture) {
      // A video, a document: nothing can be cut around them without loading them again. They come out of the place, not out of the picture.
      own.take(target, ["transform", "opacity"]);
      const [from, to] = [centerOf(whole), centerOf(open)];
      const base = style.transform === "none" ? "" : style.transform;
      const opacity = Number(style.opacity);
      return {
        slide,
        pose: (at) => {
          const by = lerp(whole.width / open.width, 1, at).toFixed(5);
          const move = `translate(${px((from[0] - to[0]) * (1 - at))}, ${px((from[1] - to[1]) * (1 - at))})`;
          return [[target, { transform: `${move} scale(${by}) ${base}`, opacity: ramp(at, 0, 0.35) * opacity }]];
        },
      };
    }

    const frames: HTMLElement[] = [];
    for (let box = picture.parentElement; box?.hasAttribute("data-lightbox-frame"); box = box.parentElement) frames.unshift(box);
    if (frames.length !== 4) return undefined;
    // As the layout has it, without a zoom.
    const zoom = new DOMMatrixReadOnly(style.transform);
    const [width, height] = [parseFloat(style.width), parseFloat(style.height)];
    const [cx, cy] = centerOf(open);
    const [left, top] = [cx - zoom.m41 - width / 2, cy - zoom.m42 - height / 2];
    const corner = parseFloat(getComputedStyle(picture.querySelector("img") ?? picture).borderTopLeftRadius) || 0;
    const least = open.width / width;
    // The boxes are a little rounder and as much larger than the picture, so that at the end its own corners are the ones that are seen.
    const radius = Math.max(corner * least, small.radius / scale, 1);
    const out = (radius - corner * least) * CORNER;
    const end: Box = { left: open.left - out, top: open.top - out, width: open.width + 2 * out, height: open.height + 2 * out };
    // One size for a corner on its way: never smaller than the opening needs, or a box would end within it.
    const start = Math.max(small.radius / scale / radius, seen.width / end.width, seen.height / end.height);
    wear(own, frames[0]!, { left: exact(end.left), top: exact(end.top) });
    for (const frame of frames) {
      if (frame !== frames[0]) wear(own, frame, { left: "0", top: "0" });
      wear(own, frame, {
        display: "block",
        position: "absolute",
        width: exact(end.width),
        height: exact(end.height),
        "overflow-x": "clip",
        "overflow-y": "clip",
        "border-radius": px(radius),
        "transform-origin": "0 0",
      });
      own.take(frame, ["transform", "opacity"]);
    }
    const [inX, inY] = [left - end.left, top - end.top];
    wear(own, picture, {
      position: "absolute",
      left: exact(inX),
      top: exact(inY),
      width: exact(width),
      height: exact(height),
      "min-width": "0",
      "max-width": "none",
      "min-height": "0",
      "max-height": "none",
      "aspect-ratio": "auto",
      "transform-origin": "0 0",
    });
    own.take(picture, ["transform"]);
    const move = (x: number, y: number): { transform: string } => ({ transform: `translate(${px(x)}, ${px(y)})` });
    return {
      slide,
      landing: frames[0],
      pose: (at) => {
        const cut = between(seen, end, at);
        const by = lerp(start, 1, at);
        const now = between(whole, open, at);
        const [wide, high] = [cut.width / by - end.width, cut.height / by - end.height];
        const [x, y] = [(now.left - cut.left) / by - inX, (now.top - cut.top) / by - high - inY];
        return [
          [
            frames[0]!,
            {
              transform: `translate(${px(cut.left - end.left)}, ${px(cut.top - end.top)}) scale(${by.toFixed(5)})`,
              opacity: small.isOther ? ramp(at, 0, 0.23) : 1,
            },
          ],
          [frames[1]!, move(wide, 0)],
          [frames[2]!, move(0, high)],
          [frames[3]!, move(-wide, 0)],
          [picture, { transform: `translate(${px(x)}, ${px(y)}) scale(${(now.width / width / by).toFixed(5)})` }],
        ];
      },
    };
  };

  /** Less motion was asked for. */
  const fade = (to: 0 | 1): void => {
    const from = to && !fading && !isLit ? 0 : Number(getComputedStyle(overlay).opacity) * (isLit ? light.get() : 1);
    drop();
    undim();
    fading?.cancel();
    own.take(overlay, ["opacity"]);
    overlay.style.opacity = String(to);
    const mine = (fading = overlay.animate([{ opacity: from }, { opacity: to }], { duration: FADE }));
    mine.onfinish = () => {
      if (fading !== mine) return;
      fading = undefined;
      finish();
    };
  };

  /** What a finger threw may need a moment longer. */
  const afterThrow = (then: () => void): void => {
    if (lightboxController(state)?.y.isMoving) setTimeout(afterThrow, 16, then);
    else then();
  };

  const show = (isFlying: boolean): void => untrack(() => void state.isFlying.set(isFlying));

  const go = (to: 0 | 1): Promise<void> => {
    const before = phase;
    const mine = ++turn;
    leaving?.cancel();
    leaving = undefined;
    phase = to ? "opening" : "closing";
    overlay.inert = !to;
    show(true);
    return new Promise((resolve) => {
      finish = () => {
        if (turn !== mine || isGone) return;
        if (to) {
          phase = "open";
          drop();
          undim();
          own.giveBack();
          show(false);
        } else phase = "closed";
        resolve();
      };
      if (fading || reducesMotion()) return fade(to);
      const slide = slideOf();
      const isTurned = !!way && way.slide === slide;
      if (!isTurned) {
        drop();
        way = slide ? aim(slide) : undefined;
        if (way) flying.set(to ? 0 : 1);
        // Nothing to go back to: it goes where it is.
        else if (!to) lightboxController(state)?.y.stop();
      }
      const was = before === "closed" ? 0 : light.get();
      dim(!way, !to);
      light.set(was);
      const pace = paceOf(to);
      const { landing } = way ?? {};
      let moving = way ? 2 : 1;
      const onRest = (): void => {
        if (--moving || turn !== mine) return;
        if (to || !landing) return finish();
        afterThrow(() => {
          if (turn !== mine || isGone) return;
          leaving = landing.animate([{ opacity: Number(landing.style.opacity) }, { opacity: 0 }], { duration: LANDING });
          landing.style.opacity = "0";
          leaving.onfinish = finish;
        });
      };
      if (way) flying.to(to, { ...pace, onRest });
      light.to(to, { ...pace, onRest });
    });
  };
  const paceOf = (to: 0 | 1): { stiffness: number; damping: number } => {
    const given = state.fade;
    return given ? paced(Math.min(60, 6000 / given)) : to ? OPENING : CLOSING;
  };

  /** The small picture of the slide that is shown, where the reader can see it, and the focus on it if one of them opened the lightbox. */
  const comeBack = (): void => {
    const origin = untrack(() => originOf(state, lightboxIndex(state)));
    if (!origin) return;
    origin.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    const holder = origin.closest<HTMLElement>("button, a[href], [tabindex]");
    if (!holder || isFromElsewhere) return;
    // After the dialog has let go of it, before it is sent where it came from.
    queueMicrotask(() => {
      const { ownerDocument: doc } = holder;
      if (phase === "closing" && doc.activeElement === doc.body) holder.focus({ preventScroll: true, focusVisible: isFocusVisible() } as FocusOptions);
    });
  };

  const leaveIt = (): undefined => {
    isOwn = true;
    drop();
    undim();
    overlay.removeAttribute("data-motion");
    modal.removeAttribute("data-motion");
    const container = containerOf();
    if (container) lightboxFlights.delete(container);
    return undefined;
  };
  const hasLayout = (): boolean => !!containerOf()?.offsetWidth;
  const listen = (): void => {
    const container = containerOf();
    if (container)
      lightboxFlights.set(container, {
        light(value) {
          if (phase !== "open") return;
          dim(false, false);
          light.set(value);
        },
        lightTo(value) {
          if (phase === "open" && isLit)
            light.to(value, {
              ...CLOSING,
              onRest() {
                if (phase === "open") undim();
              },
            });
        },
      });
  };

  // The layout changes for good on the way: over, at once.
  let width = view.innerWidth;
  const onResize = (): void => {
    if (view.innerWidth === width) return;
    width = view.innerWidth;
    if (phase !== "opening" && phase !== "closing") return;
    fading?.cancel();
    fading = undefined;
    const to = phase === "opening" ? 1 : 0;
    if (way) flying.set(to);
    light.set(to);
    if (!to && way?.landing) way.landing.style.opacity = "0";
    finish();
  };
  view.addEventListener("resize", onResize);
  if (source.isThere) listen();

  return {
    open() {
      if (isOwn) return undefined;
      if (phase === "open" || phase === "opening") return running;
      if (phase === "closed") {
        if (!hasLayout()) return void (phase = "open");
        if (state.fade === 0 || hasOwnMotion(overlay, modal, modal, "data-entering")) return leaveIt();
        listen();
        return (running = go(1));
      }
      // Opened again on its way out, maybe with another picture, which is about to be drawn.
      return (running = new Promise((resolve) => {
        queueMicrotask(() => {
          if (phase === "closing" && !isGone) void go(1).then(resolve);
        });
      }));
    },
    close() {
      if (isOwn) return undefined;
      if (phase === "closing") return running;
      if (phase === "open") {
        if (!hasLayout()) return void (phase = "closed");
        if (state.fade === 0 || hasOwnMotion(overlay, modal, modal, "data-exiting")) return leaveIt();
      }
      const container = containerOf();
      if (container) endLightboxTurn(container);
      // Before anything is measured: the page may have to scroll.
      comeBack();
      return (running = go(0));
    },
    destroy() {
      isGone = true;
      turn++;
      view.removeEventListener("resize", onResize);
      fading?.cancel();
      leaving?.cancel();
      drop();
      undim();
      own.giveBack();
      show(false);
    },
  };
}

export const lightboxMotion: LightboxMotion = {
  attach,
  pictureOf: (state, index) => (isImageSlide(lightboxSlides(state)[index]) ? imageIn(originOf(state, index)) : undefined),
};
