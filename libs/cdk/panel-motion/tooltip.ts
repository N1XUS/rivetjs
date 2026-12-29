// A tooltip comes from the edge of its button. When another one takes over right away, there is one tooltip for the eye: it slides to the
// next button and changes its size on the way, the old words go and the new ones come from the side it moves to.
//
// The two are separate elements. The new one is transparent while it slides, over a layer with its colour as big as both places. Both are
// cut to the part that is seen (`frames.ts`), so nothing is measured, stretched or drawn again on the way.
import { directionOf, reducesMotion } from "../gestures/utils.ts";
import { springValue } from "../gestures/spring.ts";
import { copyInto, framesOf, frontOf, type Cut, type Styled } from "./frames.ts";
import { borrowStyles, inStyles, isDrawn, paced, px, put, scaleOf, shadowOf } from "./layers.ts";
import type { Box, PanelMotionController, PanelSource } from "./types.ts";

const EASE = "cubic-bezier(0.2, 0, 0, 1)";
/** How far the first one comes from its button. */
const STEP = 6;
const OPENING = 140;
const CLOSING = 120;
/** Reduced motion. */
const FADE = 100;
/** The next place after about 160 ms. */
const SLIDE = paced(34);
const WORDS = { leave: 70, wait: 50, come: 150, step: 8 };
/** Buttons that are further apart than this do not belong together. */
const NEAR = 320;

interface Leaving {
  readonly side: string | null;
  /** The tooltip as it is seen now. Its words fade, its box is handed over. */
  handOver(): Box;
  box(): Box;
}
/** The tooltip that is closing in this document. */
const leaving = new WeakMap<Document, Leaving>();

export function attachTooltipMotion(panel: HTMLElement, source: PanelSource): PanelMotionController {
  const document = panel.ownerDocument;
  const frames = framesOf(panel, true);
  const own = borrowStyles();
  let state: "closed" | "opening" | "open" | "closing" = "closed";
  let running: Promise<void> = Promise.resolve();
  let animations: Animation[] = [];
  let arrive = (): void => {};
  let layers: HTMLElement[] = [];
  /** Behind the words, in the same opening. */
  let skin: HTMLElement | undefined;
  /** From the box of the old one to the own one, both from the corner of the box that holds both, and that corner in the window. */
  let from: Box | undefined;
  let to: Box | undefined;
  let corner = { left: 0, top: 0 };
  let turn = { x: 0, y: 0 };
  /** Opacity the page gives the tooltip. */
  let lit = 1;

  const lerp = (at: number): Box => {
    const between = (name: keyof Box): number => from![name] + (to![name] - from![name]) * at;
    return { left: between("left"), top: between("top"), width: between("width"), height: between("height") };
  };
  const cutTo = (seen: Box): Cut => ({
    left: seen.left,
    top: seen.top,
    right: Math.max(from!.left + from!.width, to!.left + to!.width) - seen.left - seen.width,
    bottom: Math.max(from!.top + from!.height, to!.top + to!.height) - seen.top - seen.height,
  });
  const value = springValue(0, {
    precision: 0.01,
    pose: (at) => {
      if (!from || !to) return [];
      const [shadow, front] = layers as [HTMLElement, HTMLElement | undefined];
      const seen = lerp(at);
      const x = seen.left - to.left;
      const y = seen.top - to.top;
      const step = WORDS.step * (1 - at);
      const styles: Styled[] = frames.pose(cutTo(seen), 0, 0);
      styles[styles.length - 1]![1].transform = `translate(${px(x + turn.x * step)}, ${px(y + turn.y * step)})`;
      const size = `scale(${(seen.width / to.width).toFixed(4)}, ${(seen.height / to.height).toFixed(4)})`;
      styles.push([shadow, { transform: `translate(${px(x)}, ${px(y)}) ${size}` }]);
      // The arrow is where the button is from the start.
      if (front) styles.push([front, { opacity: lit * Math.max(0, at * 2 - 1) }]);
      return styles;
    },
  });

  const clear = (): void => {
    own.giveBack();
    frames.off();
    skin?.remove();
    for (const layer of layers) layer.remove();
    layers = [];
    skin = undefined;
    from = to = undefined;
  };
  const halt = (): void => {
    value.stop();
    for (const animation of animations.splice(0)) animation.cancel();
  };
  const light = (): number => Number(getComputedStyle(panel).opacity);
  const here = (): Box => inStyles(panel.getBoundingClientRect(), scaleOf(panel));
  const boxNow = (): Box => {
    if (!from || !to) return here();
    const seen = lerp(value.get());
    return { ...seen, left: corner.left + seen.left, top: corner.top + seen.top };
  };
  const play = (elements: HTMLElement[], frames: Keyframe[], options: KeyframeAnimationOptions, done?: () => void): void => {
    const mine = elements.map((element) => element.animate(frames, { easing: EASE, ...options }));
    animations.push(...mine);
    if (done)
      mine[0]!.onfinish = () => {
        if (animations.includes(mine[0]!)) done();
      };
  };

  const slideFrom = (old: Leaving, box: Box): void => {
    const start = old.handOver();
    const left = Math.min(start.left, box.left);
    const top = Math.min(start.top, box.top);
    const { backgroundColor, borderRadius, borderColor, borderWidth } = getComputedStyle(panel);
    lit = light();
    const lie = frames.lie();
    corner = { left, top };
    const both = {
      left: lie.left + left - box.left,
      top: lie.top + top - box.top,
      width: Math.max(start.left + start.width, box.left + box.width) - left,
      height: Math.max(start.top + start.height, box.top + box.height) - top,
    };
    skin = document.createElement("div");
    skin.setAttribute("aria-hidden", "true");
    Object.assign(skin.style, { position: "absolute", backgroundColor, opacity: lit });
    put(skin, both);
    const shadow = shadowOf(panel, frames.outer);
    put(shadow, lie);
    shadow.style.opacity = String(lit);
    layers = [shadow];
    const tip = source.arrow?.() as HTMLElement | null | undefined;
    const hasBorder = /[1-9]/.test(borderWidth);
    if (tip || hasBorder) {
      const front = frontOf(panel, frames.outer);
      put(front, lie);
      // The border has one size: it is there when the box has it.
      front.style.borderColor = borderColor;
      layers.push(front);
      if (tip) {
        copyInto(front, tip);
        own.take(tip, ["opacity"]);
        tip.style.opacity = "0";
      }
    }
    from = { ...start, left: start.left - left, top: start.top - top };
    to = { width: box.width, height: box.height, left: box.left - left, top: box.top - top };
    turn = {
      x: Math.abs(to.left - from.left) > Math.abs(to.top - from.top) ? Math.sign(to.left - from.left) || directionOf(panel) : 0,
      y: Math.abs(to.left - from.left) > Math.abs(to.top - from.top) ? 0 : Math.sign(to.top - from.top),
    };
    const farthest = [cutTo(from), cutTo(to)];
    const cut = { top: 0, right: 0, bottom: 0, left: 0 };
    for (const side of ["top", "right", "bottom", "left"] as const) cut[side] = Math.max(farthest[0]![side], farthest[1]![side]);
    frames.place(both, cut, borderRadius);
    panel.before(skin);
    own.take(panel, ["transform", "background", "box-shadow", "border-color"]);
    panel.style.borderColor = "transparent";
    panel.style.background = "none";
    panel.style.boxShadow = "none";
    // The wait is part of the way: Safari starts an animation with a `delay` from the page's own thread, and a busy page held the words back.
    const duration = WORDS.wait + WORDS.come;
    play([panel], [{ opacity: 0 }, { opacity: 0, offset: WORDS.wait / duration, easing: EASE }, { opacity: lit }], { duration, easing: "linear" });
    value.set(0);
    value.to(1, {
      ...SLIDE,
      onRest: () => {
        // The words may still be coming.
        const words = animations[0];
        if (words?.playState === "running") words.onfinish = rested;
        else rested();
      },
    });
  };
  const rested = (): void => {
    if (state !== "opening") return;
    animations = [];
    clear();
    state = "open";
    arrive();
  };

  /** A picture or a gradient cannot be shown at a size it does not have: such a tooltip comes on its own. */
  const isPlain = (): boolean => getComputedStyle(panel).backgroundImage === "none";
  const isNear = (old: Leaving, box: Box): boolean => {
    if (old.side !== source.placement()) return false;
    const other = old.box();
    const dx = Math.abs(other.left + other.width / 2 - box.left - box.width / 2);
    const dy = Math.abs(other.top + other.height / 2 - box.top - box.height / 2);
    const isLevel = Math.abs(other.top - box.top) < 8 || Math.abs(other.top + other.height - box.top - box.height) < 8;
    const isUpright = Math.abs(other.left - box.left) < 8 || Math.abs(other.left + other.width - box.left - box.width) < 8;
    return (isLevel && dx < NEAR) || (isUpright && dy < NEAR);
  };

  const self: Leaving = {
    get side() {
      return source.placement();
    },
    box: boxNow,
    handOver() {
      const box = boxNow();
      const opacity = Number(getComputedStyle(panel).opacity);
      halt();
      for (const layer of [...layers, ...(skin ? [skin] : [])]) layer.style.visibility = "hidden";
      own.take(panel, ["background", "box-shadow", "opacity", "z-index"]);
      // Its last words lie on the box that has been handed over.
      const zIndex = String((parseInt(getComputedStyle(panel).zIndex) || 0) + 1);
      Object.assign(panel.style, { background: "none", boxShadow: "none", opacity: "0", zIndex });
      play([panel], [{ opacity }, { opacity: 0 }], { duration: WORDS.leave }, () => arrive());
      return box;
    },
  };

  const step = (): string => {
    const side = source.placement();
    const x = side === "left" ? STEP : side === "right" ? -STEP : 0;
    const y = side === "top" ? STEP : side === "bottom" ? -STEP : 0;
    return `translate(${x}px, ${y}px)`;
  };

  return {
    open() {
      if (state === "open") return Promise.resolve();
      if (state === "opening") return running;
      const isTurned = state === "closing";
      state = "opening";
      return (running = new Promise((resolve) => {
        arrive = resolve;
        if (leaving.get(document) === self) leaving.delete(document);
        if (!isDrawn(panel)) return rested();
        const isQuiet = reducesMotion();
        if (isTurned) {
          // Still there, on its way out: it comes back from where it is.
          const { opacity, transform } = getComputedStyle(panel);
          halt();
          clear();
          play(
            [panel],
            [
              { opacity, transform },
              { opacity: light(), transform: "none" },
            ],
            { duration: OPENING },
            rested,
          );
          return;
        }
        const old = leaving.get(document);
        if (old && !isQuiet && isPlain() && isNear(old, here())) {
          leaving.delete(document);
          return slideFrom(old, here());
        }
        const start = isQuiet ? { opacity: 0 } : { opacity: 0, transform: step() };
        const end = isQuiet ? { opacity: light() } : { opacity: light(), transform: "none" };
        play([panel], [start, end], { duration: isQuiet ? FADE : OPENING }, rested);
      }));
    },
    close() {
      if (state === "closing") return running;
      const wasThere = state !== "closed" || panel.isConnected;
      state = "closing";
      arrive();
      return (running = new Promise((resolve) => {
        arrive = () => {
          if (leaving.get(document) === self) leaving.delete(document);
          resolve();
        };
        if (!wasThere || !isDrawn(panel)) return arrive();
        const parts = [panel, ...layers, ...(skin ? [skin] : [])];
        const seen = parts.map((part) => Number(getComputedStyle(part).opacity));
        // It stays where it is while it fades, also on its way to another button.
        const at = value.get();
        const { transform } = getComputedStyle(panel);
        halt();
        own.take(panel, ["opacity", "transform"]);
        if (layers.length) value.set(at);
        else panel.style.transform = transform;
        parts.forEach((part, i) => {
          part.style.opacity = "0";
          play([part], [{ opacity: seen[i]! }, { opacity: 0 }], { duration: reducesMotion() ? FADE : CLOSING }, i ? undefined : () => arrive());
        });
        leaving.set(document, self);
      }));
    },
    update() {},
    destroy() {
      halt();
      clear();
      frames.remove();
      arrive();
      if (leaving.get(document) === self) leaving.delete(document);
    },
  };
}
