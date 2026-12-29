import { carouselTabId } from "@rivetjs/cdk/carousel";

/** Space that stays between the thumbnail and the edge of its strip, in pixels. */
const PADDING = 4;

/** How far to scroll along one axis until the thumbnail is inside, `0` when it is there. */
const distance = (start: number, end: number, stripStart: number, stripEnd: number): number => {
  if (start < stripStart) return start - stripStart - PADDING;
  return end > stripEnd ? end - stripEnd + PADDING : 0;
};

/** Scrolls the thumbnail of a slide into its strip. The page itself never scrolls. */
export const revealThumbnail = (carouselId: string, index: number): void => {
  const thumbnail = globalThis.document?.getElementById(carouselTabId({ id: carouselId } as never, index));
  const strip = thumbnail?.parentElement;
  if (!thumbnail || strip?.getAttribute("data-slot") !== "carousel-thumbnails") return;
  const outer = strip.getBoundingClientRect();
  const inner = thumbnail.getBoundingClientRect();
  const left = distance(inner.left, inner.right, outer.left, outer.right);
  const top = distance(inner.top, inner.bottom, outer.top, outer.bottom);
  if (!left && !top) return;
  const isReduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  strip.scrollBy({ left, top, behavior: isReduced ? "auto" : "smooth" });
};
