import { clamp, directionOf } from "../gestures/index.tsx";
import { itemLayers, surfaceOf } from "./item-layers.ts";
import type { Copy, Shape } from "./measure.ts";
import { rectAt } from "./part-plan.ts";
import type { SceneParts } from "./parts.ts";
import { goo, styled, surfaceLayers } from "./surface.ts";
import type { Layer } from "./surface.ts";
import type { Read } from "./tracks.ts";
import type { Going, MovingPart } from "./types.ts";
import type { Dress } from "./wardrobe.ts";

/** Direction a clip box is moved in: along, against, or not at all. */
type Sign = 1 | 0 | -1;

/** Where the shapes are drawn: shadows below, and drops that may melt together above. */
interface Canvas {
  /** Holds one plate per shadow. */
  plates: HTMLElement;
  /** Holds one group per shape. */
  drops: HTMLElement;
}

/** Makes the two layers for the shapes. Only a part that splits off or joins gets the filter, it costs paint per frame. */
function createCanvas(host: HTMLElement, moving: MovingPart[]): Canvas {
  const plates = styled(host, "");
  const drops = styled(host, "right:0;bottom:0");
  if (moving.length > 1 && moving.some(({ isSplit }) => isSplit)) drops.style.filter = goo(host);
  return { plates, drops };
}

/** Takes a scene out of the layout at the size it was measured with. */
const liftScene = ({ scene, w, h }: Shape, target: Shape | undefined, dress: Dress): void => {
  scene.hidden = false;
  scene.inert = scene !== target?.scene;
  dress(scene, {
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
};

/** Takes a part and its scenes out of the layout. Returns the two clip boxes, as large as `reach`. */
function liftPart({ part, box, target, shapes }: MovingPart, reach: number, dress: Dress): HTMLElement[] {
  const place: Record<string, string> = target ? {} : { position: "absolute", left: "0", top: "0" };
  dress(part, { width: `${box.width}px`, height: `${box.height}px`, ...place });
  const clips = [...part.querySelectorAll<HTMLElement>("[data-scenes-clip]")].slice(0, 2);
  const size = `${reach}px`;
  for (const clip of clips)
    dress(clip, { position: "absolute", left: "0", top: "0", width: size, height: size, overflow: "clip" });
  for (const shape of shapes) liftScene(shape, target, dress);
  return clips;
}

/** Moves the part from where it ends to where it is. */
const partLayer = (each: MovingPart): Layer => {
  const home = each.target ?? { x: 0, y: 0 };
  return {
    element: each.part,
    /** How far it is from its end. */
    pose: (value) => {
      const { x, y } = rectAt(each, value);
      return { transform: `translate(${x - home.x}px, ${y - home.y}px)` };
    },
  };
};

/**
 * Two boxes that move against each other cut off what is outside: the first at the right and the bottom, the second,
 * which stands still, at the left and the top.
 */
function clipLayers(
  { box, shapes }: MovingPart,
  clips: HTMLElement[],
  reach: number,
  isRtl: boolean,
): Layer[] {
  const [outer, inner] = clips;
  if (!outer || !inner) return [];
  /** Moves an element by the part of the clip box that the shape does not fill. */
  const cut = (element: HTMLElement, x: Sign, y: Sign): Layer => ({
    element,
    /** How far the clip box stands back. */
    pose: (value: Read) => ({
      transform: `translate(${x * (Math.max(0, value(box.w)) - reach)}px, ${y * (Math.max(0, value(box.h)) - reach)}px)`,
    }),
  });
  // The first box reaches far out to the side a page can not be scrolled to. Right to left that is the right one, and the
  // scenes make up for it.
  if (isRtl) return [cut(outer, 0, 1), cut(inner, 1, -1), ...shapes.map(({ scene }) => cut(scene, -1, 0))];
  return [cut(outer, 1, 1), cut(inner, -1, -1)];
}

/** Writes the radius that items start with, where scaling alone does not give it. */
const roundCorners = (item: Going, dress: Dress): void => {
  if (item.corner !== undefined) dress(item.main.element, { "border-radius": `${item.corner}px` });
  for (const child of item.children) roundCorners(child, dress);
};

/** Prepares items to be moved and scaled. A box that stretches loses its background, its surface draws it instead. */
function openBoxes(item: Going, opened: Set<HTMLElement>, dress: Dress): void {
  for (const { copy } of item.copies) dress(copy.element, { "transform-origin": "0 0" });
  if (!item.box) return;
  const surface = surfaceOf(item);
  for (const { copy } of item.copies) {
    opened.add(copy.element);
    dress(copy.element, { background: "transparent", "box-shadow": "none", transition: "none" });
  }
  if (surface)
    dress(surface, { inset: "0 auto auto 0", width: "0", height: "0", "background-color": item.main.color });
  for (const child of item.children) openBoxes(child, opened, dress);
}

/** Hides the copies of leaving scenes whose twin has taken over. */
function hideTwins(
  { shapes, target }: MovingPart,
  drawn: Layer[],
  opened: Set<HTMLElement>,
  dress: Dress,
): void {
  const isDrawn = new Set(drawn.map(({ element }) => element));
  /** Hides this copy, or looks at the ones inside of an open box. */
  const hide = (copy: Copy): void => {
    if (!isDrawn.has(copy.element)) dress(copy.element, { opacity: "0" });
    else if (opened.has(copy.element)) copy.children.forEach(hide);
  };
  for (const shape of shapes) if (shape !== target) shape.items.forEach(hide);
}

/** Draws the shadows of a shape, stretched to its size at that moment. */
const shadowLayers = (each: MovingPart, plates: HTMLElement): Layer[] =>
  each.shadows.map(({ shape, opacity }) => ({
    element: styled(
      plates,
      `width:${shape.w}px;height:${shape.h}px;border-radius:${shape.r}px;box-shadow:${shape.shadow}`,
    ),
    /** Stretches the shadow with the shape. */
    pose: (value) => {
      const { x, y, w, h } = rectAt(each, value);
      return {
        transform: `translate(${x}px, ${y}px) scale(${w / shape.w}, ${h / shape.h})`,
        opacity: clamp(value(opacity), 0, 1),
      };
    },
  }));

/** Draws the shape itself, from pieces that only move and scale. */
function shapeLayers(each: MovingPart, drops: HTMLElement): Layer[] {
  const group = styled(drops, `background-color:${each.color[1]};width:0;height:0`);
  each.group = group;
  const place: Layer = {
    element: group,
    /** Puts the pieces where the shape is. */
    pose: (value) => {
      const { x, y } = rectAt(each, value);
      return { transform: `translate(${x}px, ${y}px)` };
    },
  };
  const surface = surfaceLayers(group, Math.max(each.box.r.from, each.box.r.to), (value) => {
    const { w, h, r } = rectAt(each, value);
    return [w, h, r];
  });
  return [place, ...surface];
}

/** Takes the elements out of the layout where they are and says how each one is drawn. */
export function stage({ root, shapesHost }: SceneParts, moving: MovingPart[], dress: Dress): Layer[] {
  const isRtl = directionOf(root) < 0;
  root.dataset.moving = "";
  const canvas = shapesHost && createCanvas(shapesHost, moving);
  // What comes out of another shape, or goes into it, is painted under it.
  const inOrder = [...moving].sort((a, b) => Number(b.isSplit) - Number(a.isSplit));
  return inOrder.flatMap((each) => {
    const { box, items } = each;
    const reach = Math.max(box.w.from, box.w.to, box.h.from, box.h.to) * 1.4 + 60;
    const clips = liftPart(each, reach, dress);
    for (const item of items) roundCorners(item, dress);
    const opened = new Set<HTMLElement>();
    for (const item of items) openBoxes(item, opened, dress);
    const drawn = itemLayers(items, box);
    hideTwins(each, drawn, opened, dress);
    const shape = canvas ? [...shadowLayers(each, canvas.plates), ...shapeLayers(each, canvas.drops)] : [];
    return [partLayer(each), ...clipLayers(each, clips, reach, isRtl), ...drawn, ...shape];
  });
}
