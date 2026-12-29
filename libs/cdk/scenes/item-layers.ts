import { clamp } from "../gestures/index.tsx";
import { isBefore } from "./plan.ts";
import { surfaceLayers } from "./surface.ts";
import type { Layer } from "./surface.ts";
import type { Read } from "./tracks.ts";
import type { Box, Going, GoingCopy } from "./types.ts";

/** The box of an item at one moment, without the bounce of its arrival. */
const placeAt = (item: Going, box: Box, read: Read) => {
  const scale = item.scale ? read(item.scale) : 1;
  return {
    x: read(item.x) + (read(box.w) - box.width) * item.hang[0],
    y: read(item.y) + (read(box.h) - box.height) * item.hang[1],
    w: item.box ? Math.max(0, read(item.box.w)) : 0,
    h: item.box ? Math.max(0, read(item.box.h)) : 0,
    scale,
  };
};

/** One of the copies of a box draws it for all of them: the one that is painted first, so it covers no items of the others. */
export const surfaceOf = ({ copies }: Going): HTMLElement | null =>
  copies
    .map(({ copy }) => copy.element)
    .reduce((first, each) => (isBefore(each, first) ? each : first))
    .querySelector<HTMLElement>("[data-scene-surface]");

/** Draws one copy of an item, scaled to the size the item has at that moment. */
const copyLayer = (item: Going, box: Box, { copy, opacity, arrival, share }: GoingCopy): Layer => ({
  element: copy.element,
  /** Place, size and visibility of this copy. */
  pose: (read) => {
    const place = placeAt(item, box, read);
    const grown = item.box ? 1 : read(arrival);
    const scale = item.box ? 1 : place.scale / share;
    const w = item.box ? place.w : copy.w * scale;
    const h = item.box ? place.h : copy.h * scale;
    const x = place.x - item.anchor[0] * w + (w * (1 - grown)) / 2 - copy.x;
    const y = place.y - item.anchor[1] * h + (h * (1 - grown)) / 2 - copy.y;
    return {
      transform: `translate(${x}px, ${y}px) scale(${scale * grown})`,
      opacity: clamp(read(opacity), 0, 1),
    };
  },
});

/** Draws the background of a box that stretches. */
function boxLayers(item: Going, box: Box): Layer[] {
  const surface = surfaceOf(item);
  if (!surface) return [];
  return surfaceLayers(surface, Math.max(box.r.from, box.r.to), (read) => {
    const w = Math.max(0, read(box.w));
    const h = Math.max(0, read(box.h));
    return [w, h, clamp(read(box.r), 0, Math.min(w, h) / 2)];
  });
}

/** How the items are drawn. `box` is what they are in. */
export function itemLayers(items: Going[], box: Box): Layer[] {
  return items.flatMap((item) => {
    const copies = item.copies.map((each) => copyLayer(item, box, each));
    if (!item.box) return copies;
    return [...copies, ...boxLayers(item, item.box), ...itemLayers(item.children, item.box)];
  });
}
