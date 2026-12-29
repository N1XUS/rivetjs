import { directionOf, usesArrows } from "../gestures/index.tsx";
import type { TourMove, TourOptions } from "./types.ts";

/** What the events need to know about the note. */
interface EventsNote {
  /** The element of the note, where presses stay. */
  element: HTMLElement;
  /** Tells whether the step asks for something before it goes on. */
  isHeld: () => boolean;
}

/** Turns keys and presses beside the note into moves. Returns a way to stop listening. */
export function listenForMoves(layer: HTMLElement, note: EventsNote, options: TourOptions): () => void {
  const page = layer.ownerDocument;

  /** Goes on with an arrow, by the direction of reading, and ends with Escape. */
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" && usesArrows(event.target)) return;
    const move = moveOf(event.key, note.element);
    if (!move) return;
    event.preventDefault();
    event.stopPropagation();
    if (move !== "next" || !note.isHeld()) options.onMove?.(move);
  };

  /** Tells whether something happened on the dark page, not in the note. */
  const isBeside = ({ target }: Event): boolean => target instanceof Node && !note.element.contains(target);

  /** Goes on with a press beside the note, where that is wanted. */
  const onClick = (event: MouseEvent): void => {
    if (options.isAdvancingOutside === false || note.isHeld()) return;
    if (isBeside(event)) options.onMove?.("next");
  };

  /** Keeps the focus in the note while somebody presses beside it. */
  const onMouseDown = (event: MouseEvent): void => {
    if (isBeside(event)) event.preventDefault();
  };

  page.addEventListener("keydown", onKeyDown, true);
  layer.addEventListener("click", onClick);
  layer.addEventListener("mousedown", onMouseDown);
  return () => {
    page.removeEventListener("keydown", onKeyDown, true);
    layer.removeEventListener("click", onClick);
    layer.removeEventListener("mousedown", onMouseDown);
  };
}

/** The way a key asks for, nothing for any other key. */
function moveOf(key: string, note: HTMLElement): TourMove | undefined {
  if (key === "Escape") return "close";
  if (key !== "ArrowRight" && key !== "ArrowLeft") return undefined;
  const forward = directionOf(note) === 1 ? "ArrowRight" : "ArrowLeft";
  return key === forward ? "next" : "back";
}
