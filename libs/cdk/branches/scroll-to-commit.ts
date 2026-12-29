import { prefersStill } from "../effects/loop.ts";
import { HALF_ROW } from "./scene.ts";
import type { Scene } from "./scene.ts";

/** Room over a row that was scrolled to, in units. */
const ROOM_ABOVE = 8;
/** Room under a row that was scrolled to, in pixels. */
const ROOM_BELOW = 24;

/** Scrolls the list to a commit that cannot be seen. The page never scrolls. */
export function scrollToCommit({ parts, unit, view }: Scene, id: string | undefined): void {
  const { graph, sheet } = parts;
  const place = id === undefined ? undefined : view.places.get(id);
  if (!place || graph.scrollHeight <= graph.clientHeight + 1) return;
  const top = (place.y - HALF_ROW) * unit + sheet.offsetTop;
  const bottom = (place.y + HALF_ROW) * unit + sheet.offsetTop;
  let goal: number;
  if (top < graph.scrollTop) goal = top - ROOM_ABOVE * unit;
  else if (bottom > graph.scrollTop + graph.clientHeight) goal = bottom - graph.clientHeight + ROOM_BELOW;
  else return;
  graph.scrollTo({ top: goal, behavior: prefersStill() ? "auto" : "smooth" });
}
