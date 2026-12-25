// Named scenes that spring from any one to any other. Reads its parts by attribute, so any markup works:
//   [data-scenes] data-scene="name"
//     [data-scenes-shapes]                    empty; the shapes are drawn here while they move
//     [data-scene-part]                       one shape; two parts split and join like drops
//       [data-scenes-clip] > [data-scenes-clip]
//         [data-scene-name="live open"]       a scene: laid out as it looks at rest. The others have `hidden`
//           [data-scene-press]                optional: a button over the whole scene
//           [data-scene-item=name]            the same name in two scenes = one thing that travels
//           [data-scene-item=name][data-scene-box] > [data-scene-surface] + [data-scene-item]…   a box that changes shape
//     [data-scenes-status]                    optional live region
//
// A change lays the page out once, computes every spring, and plays the whole change as transform and opacity keyframes off the
// main thread. At rest nothing is left on the elements: the scene is ordinary markup. The next change, or a finger, takes over
// from what is on screen at that moment, with its speed.
import { attachDrag, clamp, directionOf, moveFocus, reducesMotion, resist, tick, type Gesture } from "../gestures/index.tsx";
import { measureShape, placeOf, type Copy, type Shape } from "./measure.ts";
import { boxTracks, itemLayers, lookAt, planItems, seenCopies, steadiest, surfaceOf, type Box, type Going, type Seen } from "./plan.ts";
import { goo, styled, surfaceLayers, type Layer } from "./surface.ts";
import { compute, held, plus, RATE, sample, still, times, track, type Num, type Read, type Track } from "./tracks.ts";

export interface ScenesOptions {
  /**
   * A finger pulled a part from one scene to another. The change goes on from there. Return `false` to refuse: it goes back.
   */
  onSceneChange?: (scene: string) => unknown;
  /** How far a pull is: `0` the scene in `from`, `1` the one in `to`. Also in `--scene-progress` on the part. Read once. */
  onProgress?: (progress: number, part: HTMLElement) => void;
  /** Parts cannot be pulled. */
  isDisabled?: boolean;
  /** No tick in the hand. */
  isSilent?: boolean;
  /** A change has ended: the scene is ordinary markup again. */
  onRest?: (scene: string) => void;
}

export interface ScenesController {
  /** The scene that is shown, or on its way. */
  readonly scene: string;
  readonly isMoving: boolean;
  go(scene: string): void;
  press(event: PointerEvent): void;
  cancel(): void;
  destroy(): void;
}

/** A part as it is at this moment, relative to the root. */
interface SeenPart {
  x: Num;
  y: Num;
  w: Num;
  h: Num;
  r: Num;
  color: string;
  items: Seen;
  shapes: Shape[];
  shadows: { shape: Shape; opacity: Num }[];
}

interface MovingPart {
  part: HTMLElement;
  anchor: [number, number];
  x: Track;
  y: Track;
  box: Box;
  color: [from: string, to: string];
  items: Going[];
  shapes: Shape[];
  /** The scene it ends with. */
  target?: Shape;
  /** It comes out of another shape, or goes into one. */
  isSplit: boolean;
  shadows: { shape: Shape; opacity: Track }[];
  group?: HTMLElement;
}

interface Pull {
  from: string;
  to: string;
}

const COLOR_MS = 320;
const EASE = "cubic-bezier(0.2, 0, 0, 1)";
/** A pull of this much never closes or opens anything by itself. */
const SHORTEST_PULL = 60;
const FOCUSABLE = "button:not(:disabled), a[href], input:not(:disabled), [tabindex]:not([tabindex='-1'])";

const controllers = new WeakMap<HTMLElement, ScenesController>();

const namesOf = (scene: HTMLElement): string[] => (scene.dataset.sceneName ?? "").split(" ");
const pullOf = (part: HTMLElement): Pull | undefined => {
  const [from, to] = part.dataset.scenePull?.split(" ") ?? [];
  return from && to ? { from, to } : undefined;
};

export function attachScenes(root: HTMLElement, options: ScenesOptions = {}): ScenesController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const view = root.ownerDocument.defaultView!;
  const own = <T extends HTMLElement>(selector: string): T[] =>
    [...root.querySelectorAll<T>(selector)].filter((each) => each.closest("[data-scenes]") === root);
  const parts = own("[data-scene-part]");
  const scenes = own("[data-scene-name]");
  const shapesHost = own("[data-scenes-shapes]")[0];
  const status = own("[data-scenes-status]")[0];
  const partOf = (scene: HTMLElement): HTMLElement => scene.closest<HTMLElement>("[data-scene-part]")!;

  let scene = root.dataset.scene ?? "";
  let moving: MovingPart[] = [];
  let layers: Layer[] = [];
  let animations: Animation[] = [];
  /** How the tracks are read now: from samples, or from where the finger is. */
  let read: Read = (each) => each.to;
  let speed: Read = () => 0;
  /** The last measured scene, to notice content that changed its size. */
  let rested: Shape[] = [];
  let frame = 0;
  let width = view.innerWidth;
  /** A finger decides where it goes. */
  let isHeld = false;

  /* ----- styles that are only there while something moves ----- */
  /** Per element, what the app had written there before. */
  const dressed = new Map<HTMLElement, Map<string, string>>();
  const dress = (element: HTMLElement, styles: Record<string, string>): void => {
    const before = dressed.get(element) ?? new Map<string, string>();
    dressed.set(element, before);
    for (const name in styles) {
      if (!before.has(name)) before.set(name, element.style.getPropertyValue(name));
      element.style.setProperty(name, styles[name]!);
    }
  };
  const write = (): void => {
    for (const { element, pose } of layers) {
      const { transform, opacity } = pose(read);
      dress(element, opacity === undefined ? { transform } : { transform, opacity: String(opacity) });
    }
  };
  const undress = (): void => {
    cancelAnimationFrame(frame);
    for (const animation of animations) animation.cancel();
    animations = [];
    layers = [];
    for (const [element, before] of dressed) for (const [name, value] of before) element.style.setProperty(name, value);
    dressed.clear();
    shapesHost?.replaceChildren();
    for (const surface of root.querySelectorAll("[data-scene-surface]")) surface.replaceChildren();
    delete root.dataset.moving;
  };

  /** Only the scenes of `name` are laid out. */
  const show = (name: string): void => {
    root.dataset.scene = name;
    for (const each of scenes) {
      each.hidden = !namesOf(each).includes(name);
      each.inert = false;
    }
  };
  const measure = (): Shape[] => {
    const place = placeOf(root);
    return scenes.filter((each) => !each.hidden).map((each) => measureShape(partOf(each), each, place));
  };

  /* ----- what is on screen now ----- */
  const num = (each: Track): Num => [read(each), speed(each)];
  const seenShape = (shape: Shape): SeenPart => ({
    x: still(shape.x),
    y: still(shape.y),
    w: still(shape.w),
    h: still(shape.h),
    r: still(shape.r),
    color: shape.color,
    items: seenCopies(shape.items),
    shapes: [shape],
    shadows: shape.shadow === "none" ? [] : [{ shape, opacity: still(1) }],
  });
  const look = (): Map<HTMLElement, SeenPart> => {
    if (!moving.length) return new Map(measure().map((shape) => [shape.part, seenShape(shape)]));
    return new Map(
      moving.map(({ part, anchor, x, y, box, items, shapes, shadows, group, color }) => {
        const w = num(box.w);
        const h = num(box.h);
        return [
          part,
          {
            x: plus(num(x), w, -anchor[0]),
            y: plus(num(y), h, -anchor[1]),
            w,
            h,
            r: num(box.r),
            color: group ? getComputedStyle(group).backgroundColor : color[1],
            items: lookAt(items, box, num),
            shapes,
            shadows: shadows.map(({ shape, opacity }) => ({ shape, opacity: num(opacity) })),
          },
        ];
      }),
    );
  };

  /* ----- from there to the next scene ----- */
  interface Rect {
    x: number;
    y: number;
    w: number;
    h: number;
    r: number;
  }
  /** A drop inside the nearest other shape: where a part comes from, and where it goes. */
  const dropAt = (center: { x: number; y: number }, size: number, others: Rect[]): Rect => {
    const distance = (o: Rect): number => Math.hypot(o.x + o.w / 2 - center.x, o.y + o.h / 2 - center.y);
    const near = others.reduce<Rect | undefined>((best, each) => (!best || distance(each) < distance(best) ? each : best), undefined);
    if (!near) return { x: center.x, y: center.y, w: 0, h: 0, r: 0 };
    const d = Math.min(near.h, near.w, size) * 0.9;
    const x = clamp(center.x, near.x + near.h / 2, Math.max(near.x + near.h / 2, near.x + near.w - near.h / 2));
    const y = clamp(center.y, near.y + d / 2 + 1, Math.max(near.y + d / 2 + 1, near.y + near.h - d / 2 - 1));
    return { x: x - d / 2, y: y - d / 2, w: d, h: d, r: d / 2 };
  };
  const flat = ({ x, y, w, h, r }: SeenPart): Rect => ({ x: x[0], y: y[0], w: w[0], h: h[0], r: r[0] });
  const middle = ({ x, y, w, h }: Rect) => ({ x: x + w / 2, y: y + h / 2 });

  const planPart = (part: HTMLElement, before: Map<HTMLElement, SeenPart>, targets: Map<HTMLElement, Shape>): MovingPart => {
    const target = targets.get(part);
    let seen = before.get(part);
    if (!seen) {
      const from = dropAt(
        middle(target!),
        target!.h,
        [...before].filter(([other]) => other !== part).map(([, each]) => flat(each)),
      );
      seen = {
        x: still(from.x),
        y: still(from.y),
        w: still(from.w),
        h: still(from.h),
        r: still(from.r),
        color: target!.color,
        items: new Map(),
        shapes: [],
        shadows: [],
      };
    }
    const goal: Rect =
      target ??
      dropAt(
        middle(flat(seen)),
        seen.h[0],
        [...targets].filter(([other]) => other !== part).map(([, each]) => each),
      );
    const at = (axis: "x" | "y", anchor: number): Num => plus(seen[axis], axis === "x" ? seen.w : seen.h, anchor);
    const end = (axis: "x" | "y", anchor: number): number => goal[axis] + anchor * (axis === "x" ? goal.w : goal.h);
    const isSplit = !target || !before.has(part);
    const pick = (axis: "x" | "y"): number => (isSplit ? 0.5 : steadiest((anchor) => at(axis, anchor)[0] - end(axis, anchor)));
    const anchor: [number, number] = [pick("x"), pick("y")];
    const box = boxTracks(seen.w, seen.h, seen.r, goal);
    const shadows = seen.shadows
      .filter(({ shape }) => shape.scene !== target?.scene)
      .map(({ shape, opacity }) => ({ shape, opacity: track("opacity", opacity, 0) }));
    if (target && target.shadow !== "none") {
      const same = seen.shadows.find(({ shape }) => shape.scene === target.scene);
      shadows.push({ shape: target, opacity: track("opacity", same?.opacity ?? still(0), 1) });
    }
    return {
      part,
      anchor,
      x: track("shape", at("x", anchor[0]), end("x", anchor[0])),
      y: track("shape", at("y", anchor[1]), end("y", anchor[1])),
      box,
      color: [seen.color, target?.color ?? seen.color],
      items: planItems(seen.items, target?.items ?? [], seen, box),
      shapes: [...seen.shapes.filter((shape) => shape.scene !== target?.scene), ...(target ? [target] : [])],
      target,
      isSplit,
      shadows,
    };
  };

  const rectAt = ({ x, y, anchor, box }: MovingPart, value: Read): Rect => {
    const w = Math.max(0, value(box.w));
    const h = Math.max(0, value(box.h));
    return { x: value(x) - anchor[0] * w, y: value(y) - anchor[1] * h, w, h, r: clamp(value(box.r), 0, Math.min(w, h) / 2) };
  };

  /** Takes the elements out of the layout where they are and says how each one is drawn. */
  const stage = (): void => {
    root.dataset.moving = "";
    const plates = shapesHost && styled(shapesHost, "");
    const drops = shapesHost && styled(shapesHost, "right:0;bottom:0");
    if (drops && moving.length > 1 && moving.some(({ isSplit }) => isSplit)) drops.style.filter = goo(shapesHost);
    const corners = (item: Going): void => {
      if (item.corner !== undefined) dress(item.main.element, { "border-radius": `${item.corner}px` });
      item.children.forEach(corners);
    };
    // What comes out of another shape, or goes into it, is painted under it.
    for (const each of [...moving].sort((a, b) => Number(b.isSplit) - Number(a.isSplit))) {
      const { part, box, target, shapes, shadows, items } = each;
      const most = Math.max(box.w.from, box.w.to, box.h.from, box.h.to) * 1.4 + 60;
      dress(part, { width: `${box.width}px`, height: `${box.height}px`, ...(target ? {} : { position: "absolute", left: "0", top: "0" }) });
      const [outer, inner] = [...part.querySelectorAll<HTMLElement>("[data-scenes-clip]")];
      for (const clip of [outer, inner])
        if (clip) dress(clip, { position: "absolute", left: "0", top: "0", width: `${most}px`, height: `${most}px`, overflow: "clip" });
      for (const { scene: element, w, h } of shapes) {
        element.hidden = false;
        element.inert = element !== target?.scene;
        dress(element, {
          position: "absolute",
          left: "0",
          top: "0",
          "box-sizing": "border-box",
          // A hair wider, so rounding never wraps a line.
          width: `${w + 0.02}px`,
          height: `${h}px`,
          margin: "0",
          background: "transparent",
          "box-shadow": "none",
          scale: "none",
          transition: "none",
        });
      }
      const home = target ?? { x: 0, y: 0 };
      layers.push({
        element: part,
        pose(value) {
          const { x, y } = rectAt(each, value);
          return { transform: `translate(${x - home.x}px, ${y - home.y}px)` };
        },
      });
      // Two boxes that move against each other cut off what is outside: the first at the right and the bottom, the second,
      // which stands still, at the left and the top.
      const cut = (x: 1 | 0 | -1, y: 1 | 0 | -1) => (value: Read) => ({
        transform: `translate(${x * (Math.max(0, value(box.w)) - most)}px, ${y * (Math.max(0, value(box.h)) - most)}px)`,
      });
      if (outer && inner) {
        // The first box reaches far out to the side a page can not be scrolled to. Right to left that is the right one, and the
        // scenes make up for it.
        const isRtl = directionOf(root) < 0;
        layers.push({ element: outer, pose: cut(isRtl ? 0 : 1, 1) }, { element: inner, pose: cut(isRtl ? 1 : -1, -1) });
        if (isRtl) for (const { scene: element } of shapes) layers.push({ element, pose: cut(-1, 0) });
      }
      items.forEach(corners);
      const opened = new Set<HTMLElement>();
      const boxes = (item: Going): void => {
        for (const { copy } of item.copies) dress(copy.element, { "transform-origin": "0 0" });
        if (!item.box) return;
        const surface = surfaceOf(item);
        for (const { copy } of item.copies) {
          opened.add(copy.element);
          dress(copy.element, { background: "transparent", "box-shadow": "none", transition: "none" });
        }
        if (surface) dress(surface, { inset: "0 auto auto 0", width: "0", height: "0", "background-color": item.main.color });
        item.children.forEach(boxes);
      };
      items.forEach(boxes);
      const drawn = itemLayers(items, box);
      layers.push(...drawn);
      // A copy whose twin has taken over.
      const isDrawn = new Set(drawn.map(({ element }) => element));
      const twins = (copy: Copy): void => {
        if (!isDrawn.has(copy.element)) dress(copy.element, { opacity: "0" });
        else if (opened.has(copy.element)) copy.children.forEach(twins);
      };
      for (const shape of shapes) if (shape !== target) shape.items.forEach(twins);

      if (!plates || !drops) continue;
      for (const { shape, opacity } of shadows)
        layers.push({
          element: styled(plates, `width:${shape.w}px;height:${shape.h}px;border-radius:${shape.r}px;box-shadow:${shape.shadow}`),
          pose(value) {
            const { x, y, w, h } = rectAt(each, value);
            return { transform: `translate(${x}px, ${y}px) scale(${w / shape.w}, ${h / shape.h})`, opacity: clamp(value(opacity), 0, 1) };
          },
        });
      const group = styled(drops, `background-color:${each.color[1]};width:0;height:0`);
      each.group = group;
      layers.push({
        element: group,
        pose(value) {
          const { x, y } = rectAt(each, value);
          return { transform: `translate(${x}px, ${y}px)` };
        },
      });
      layers.push(
        ...surfaceLayers(group, Math.max(box.r.from, box.r.to), (value) => {
          const { w, h, r } = rectAt(each, value);
          return [w, h, r];
        }),
      );
    }
  };

  const tracksOf = (each: MovingPart): Track[] => {
    const inside = (item: Going): Track[] => [
      item.x,
      item.y,
      ...(item.scale ? [item.scale] : []),
      ...(item.box ? [item.box.w, item.box.h, item.box.r] : []),
      ...item.copies.flatMap(({ opacity, arrival }) => [opacity, arrival]),
      ...item.children.flatMap(inside),
    ];
    return [each.x, each.y, each.box.w, each.box.h, each.box.r, ...each.shadows.map(({ opacity }) => opacity), ...each.items.flatMap(inside)];
  };

  /** Everything up to the first frame. `before` is on screen, `name` is where it goes. */
  const prepare = (before: Map<HTMLElement, SeenPart>, name: string, from: { x: number; y: number }): boolean => {
    undress();
    show(name);
    const to = placeOf(root);
    const targets = new Map(measure().map((shape) => [shape.part, shape]));
    // The root itself may have moved: a pill in the middle of the page got wider.
    const shift: Num = [(from.x - to.x) / to.scale, 0];
    const drop: Num = [(from.y - to.y) / to.scale, 0];
    for (const seen of before.values()) {
      seen.x = plus(seen.x, shift);
      seen.y = plus(seen.y, drop);
    }
    moving = parts.filter((part) => before.has(part) || targets.has(part)).map((part) => planPart(part, before, targets));
    rested = [...targets.values()];
    watch();
    if (!moving.length) return false;
    stage();
    return true;
  };

  const settle = (): void => {
    const last = rested;
    undress();
    show(scene);
    moving = [];
    heights.clear();
    rested = measure();
    follow();
    options.onRest?.(scene);
    // What is in the scene changed while it moved.
    if (last.some((shape) => rested.some((now) => now.scene === shape.scene && isResized(shape, now)))) resize(last);
  };

  const fly = (): void => {
    const tracks = moving.flatMap(tracksOf);
    const last = Math.ceil(Math.max(1, ...tracks.map(compute)));
    // The browser's own clock for this flight, so what is read is what is painted.
    let clock: Animation | undefined;
    const now = (): number => Number(clock?.currentTime ?? 0) * RATE;
    read = (each) => sample(each, now());
    speed = (each) => (sample(each, now() + 1) - sample(each, now())) * RATE * 1000;
    const timing: KeyframeAnimationOptions = { duration: last / RATE, fill: "both" };
    const reads: Read[] = Array.from({ length: last + 1 }, (_, i) => (each) => sample(each, i));
    for (const { element, pose } of layers) {
      const frames = reads.map(pose);
      const first = frames[0]!;
      // Most of what stands still needs no layer of its own.
      if (frames.every(({ transform, opacity }) => transform === first.transform && opacity === first.opacity)) {
        dress(element, first.opacity === undefined ? { transform: first.transform } : { transform: first.transform, opacity: String(first.opacity) });
        continue;
      }
      const animation = element.animate(frames, timing);
      // Kept by itself: Safari rounds the duration it gives back, so it can not be found by that.
      clock ??= animation;
      animations.push(animation);
    }
    const paint = (element: HTMLElement | null | undefined, frames: PropertyIndexedKeyframes): void => {
      if (element) animations.push(element.animate(frames, { duration: COLOR_MS, easing: EASE, fill: "both" }));
    };
    const inside = (item: Going): void => {
      if (item.corner !== undefined) paint(item.main.element, { borderRadius: [`${item.corner}px`, `${item.main.r}px`] });
      if (!item.box) return;
      const from = item.copies.at(-1)!.copy.color;
      if (from !== item.main.color) paint(surfaceOf(item), { backgroundColor: [from, item.main.color] });
      item.children.forEach(inside);
    };
    for (const { group, color, items } of moving) {
      if (group && color[0] !== color[1]) paint(group, { backgroundColor: color });
      items.forEach(inside);
    }
    const run = animations;
    if (!clock) return settle();
    clock.onfinish = () => {
      if (animations === run) settle();
    };
  };

  /* ----- progress of a pull, for those who asked ----- */
  const report = (part: HTMLElement, progress: number): void => {
    part.style.setProperty("--scene-progress", progress.toFixed(3));
    options.onProgress?.(progress, part);
  };
  const heights = new Map<HTMLElement, [from: number, to: number]>();
  function follow(): void {
    if (!options.onProgress) return;
    for (const part of parts) {
      const pull = pullOf(part);
      if (pull && (scene === pull.from || scene === pull.to) && !moving.length) report(part, scene === pull.to ? 1 : 0);
    }
    if (!moving.length) return;
    for (const each of moving) {
      const [from, to] = heights.get(each.part) ?? [];
      if (from !== undefined && to !== undefined && from !== to) report(each.part, (read(each.box.h) - from) / (to - from));
    }
    frame = requestAnimationFrame(follow);
  }

  /* ----- focus and words ----- */
  const announce = (previous: string): void => {
    const next = scenes.filter((each) => !each.hidden && namesOf(each).includes(scene) && !namesOf(each).includes(previous));
    const words = next.map((each) => each.dataset.sceneLabel).filter(Boolean);
    if (status && words.length) status.textContent = words.join(", ");
  };
  /** The name of what is on show has changed: another song, one more minute. */
  const renamed = new MutationObserver((records) => {
    const words = scenes.filter((each) => !each.hidden && namesOf(each).includes(scene) && records.some((record) => record.target === each));
    const text = words
      .map((each) => each.dataset.sceneLabel)
      .filter(Boolean)
      .join(", ");
    if (text && status!.textContent !== text) status!.textContent = text;
  });
  if (status) for (const each of scenes) renamed.observe(each, { attributes: true, attributeFilter: ["data-scene-label"] });
  /** The focus was on something that is going: its counterpart gets it. */
  const refocus = (active: Element | null): void => {
    const old = active?.closest<HTMLElement>("[data-scene-name]");
    if (!old || !root.contains(old) || namesOf(old).includes(scene)) return;
    const next = scenes.find((each) => partOf(each) === partOf(old) && namesOf(each).includes(scene)) ?? scenes.find((each) => namesOf(each).includes(scene));
    if (!next) return;
    const name = active!.closest<HTMLElement>("[data-scene-item]")?.dataset.sceneItem;
    const twin = name ? next.querySelector<HTMLElement>(`[data-scene-item="${CSS.escape(name)}"]`) : null;
    const target =
      (twin?.matches(FOCUSABLE) ? twin : twin?.querySelector<HTMLElement>(FOCUSABLE)) ??
      next.querySelector<HTMLElement>("[data-scene-press]") ??
      (next.matches(FOCUSABLE) ? next : next.querySelector<HTMLElement>(FOCUSABLE)) ??
      next;
    // Nothing to press in there: the scene itself holds the place of the keyboard.
    if (target === next && !next.matches(FOCUSABLE)) next.tabIndex = -1;
    moveFocus(target);
  };

  const go = (name: string, isForced = false): void => {
    if (name === scene && !isForced) return;
    for (const drag of drags) drag.cancel();
    const previous = scene;
    const active = root.ownerDocument.activeElement;
    scene = name;
    // On the way to a third scene there is no pull to report any more.
    for (const part of heights.keys()) {
      const pull = pullOf(part);
      if (pull && (name === pull.from || name === pull.to)) continue;
      heights.delete(part);
      part.style.removeProperty("--scene-progress");
    }
    if (reducesMotion() || typeof root.animate !== "function") {
      settle();
    } else {
      const from = placeOf(root);
      if (prepare(look(), name, from)) {
        fly();
        follow();
      } else settle();
    }
    if (previous !== name) {
      refocus(active);
      announce(previous);
    }
  };

  /* ----- content that changes its size ----- */
  const isResized = (a: Shape, b: Shape): boolean => Math.abs(a.w - b.w) > 0.5 || Math.abs(a.h - b.h) > 0.5;
  const resize = (last: Shape[]): void => {
    if (reducesMotion() || typeof root.animate !== "function") return;
    // A pill in the middle of the page has moved with its new size. Where it was is where the page puts it at the old size.
    for (const { part, w, h } of last) dress(part, { width: `${w}px`, height: `${h}px` });
    if (prepare(new Map(last.map((shape) => [shape.part, seenShape(shape)])), scene, placeOf(root))) {
      fly();
      follow();
    }
  };
  /** While it moves the scene has a fixed size, so what is in it tells that there is something new. */
  const isOutdated = (copies: Copy[]): boolean =>
    copies.some(({ element, w, h, children }) => Math.abs(element.offsetWidth - w) >= 1 || Math.abs(element.offsetHeight - h) >= 1 || isOutdated(children));
  const watched = new WeakSet<HTMLElement>();
  function watch(): void {
    const each = ({ element, children }: Copy): void => {
      // Observing twice would report it again.
      if (!watched.has(element)) observer.observe(element);
      watched.add(element);
      children.forEach(each);
    };
    for (const shape of rested) shape.items.forEach(each);
  }
  const observer = new ResizeObserver(() => {
    if (moving.length) {
      if (isHeld || !rested.some(({ items }) => isOutdated(items)) || !prepare(look(), scene, placeOf(root))) return;
      fly();
      return follow();
    }
    const last = rested;
    rested = measure();
    // The window changed, not the content.
    if (width !== view.innerWidth) return void (width = view.innerWidth);
    if (last.some((shape) => rested.some((now) => now.scene === shape.scene && isResized(shape, now)))) resize(last);
  });

  /* ----- a finger between two scenes ----- */
  const drags: Gesture[] = [];
  for (const part of parts) {
    if (!pullOf(part)) continue;
    let pull: Pull | undefined;
    let start = "";
    let share = 0;
    let way = 0;
    drags.push(
      attachDrag(part, {
        axis: "y",
        canStart: () => {
          pull = pullOf(part);
          return !options.isDisabled && pull !== undefined && (scene === pull.from || scene === pull.to);
        },
        onStart() {
          start = scene;
          share = 0;
          isHeld = true;
          const from = placeOf(root);
          const before = look();
          prepare(before, start === pull!.from ? pull!.to : pull!.from, from);
          // Until the finger decides, the scene it started from keeps the focus.
          for (const item of scenes) item.inert = !item.hidden && !namesOf(item).includes(start);
          const each = moving.find((item) => item.part === part);
          if (!each) return;
          const { box, y, anchor } = each;
          // The shape grows down or up; the finger pulls the edge that moves.
          const top = y.to - anchor[1] * box.h.to - (y.from - anchor[1] * box.h.from);
          const bottom = top + box.h.to - box.h.from;
          way = Math.sign(top + bottom || 1) * Math.max(SHORTEST_PULL, Math.abs(box.h.to - box.h.from));
          heights.set(part, start === pull!.from ? [box.h.from, box.h.to] : [box.h.to, box.h.from]);
          read = (item) => held(item, share);
          speed = () => 0;
          for (const { element } of layers) dress(element, { "will-change": "transform" });
          write();
        },
        onMove(delta) {
          const raw = delta.y / way;
          share = raw > 1 ? 1 + resist(raw - 1, 0.12) : raw < 0 ? resist(raw, 0.08) : raw;
          write();
          for (const { group, color } of moving)
            if (group && color[0] !== color[1]) group.style.backgroundColor = `color-mix(in srgb, ${color[1]} ${clamp(share, 0, 1) * 100}%, ${color[0]})`;
          if (options.onProgress) report(part, start === pull!.from ? share : 1 - share);
        },
        onEnd({ vy, isCancelled }) {
          isHeld = false;
          const velocity = vy / way;
          // Opening and closing both need a little less than half of the way.
          const isOver = !isCancelled && share + velocity * 0.12 > 0.45;
          const next = isOver ? (start === pull!.from ? pull!.to : pull!.from) : start;
          speed = (item) => (item.to - item.from) * clamp(velocity, -12, 12) * (share > 0 && share < 1 ? 1 : 0);
          const isTaken = next !== start && options.onSceneChange?.(next) !== false;
          if (next !== start && !options.isSilent) tick();
          // The app may have gone somewhere else already.
          if (scene === start) go(isTaken ? next : start, true);
        },
      }),
    );
  }
  // A picture that waits until it is seen would come in empty.
  for (const image of root.querySelectorAll<HTMLImageElement>("[data-scene-name][hidden] img[loading=lazy]")) image.loading = "eager";
  rested = measure();
  for (const each of scenes) observer.observe(each);
  watch();

  const self: ScenesController = {
    get scene() {
      return scene;
    },
    get isMoving() {
      return moving.length > 0;
    },
    go: (name) => go(name),
    press(event) {
      const part = (event.target as Element).closest?.<HTMLElement>("[data-scene-part]");
      const index = part ? parts.filter(pullOf).indexOf(part) : -1;
      drags[index]?.press(event);
    },
    cancel: () => drags.forEach((drag) => drag.cancel()),
    destroy() {
      drags.forEach((drag) => drag.destroy());
      observer.disconnect();
      renamed.disconnect();
      undress();
      show(scene);
      moving = [];
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  return self;
}
