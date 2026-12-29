import type { CalendarLayer } from "@rivetjs/cdk/calendar/views";
import type { AnyCalendarState } from "@rivetjs/cdk/state/calendar";

/** Keeps the view that was seen as it was. */
const SHOWN = { opacity: "1", transition: "none", visibility: "visible" };
/** Only transparent, not hidden: the focus goes into it right away, and the browser puts none on hidden things. */
const NOT_YET = { opacity: "0", transition: "none", pointerEvents: "none" };

/** The view that a layer shows. The days themselves have no name in the markup. */
const layerOf = (element: HTMLElement): string => element.dataset.calendarLayer ?? "days";

/** Keeps `shown` in the picture although the page has gone on to another view. Returns what gives the page back. */
export function holdPicture(state: AnyCalendarState, shown: CalendarLayer): () => void {
  const root = document.querySelector(`[data-rv-calendar="${state.id}"]`);
  const views = [...(root?.querySelectorAll<HTMLElement>("[role=grid], [data-calendar-layer]") ?? [])];
  const ownStyles = views.map(({ style: { visibility, opacity, transition, pointerEvents } }) => ({
    visibility,
    opacity,
    transition,
    pointerEvents,
  }));
  for (const view of views) {
    const isShown = layerOf(view) === shown;
    if (isShown && view.dataset.calendarLayer !== undefined) view.setAttribute("data-moving", "");
    Object.assign(view.style, isShown ? SHOWN : NOT_YET);
  }
  return () => {
    views.forEach((view, index) => {
      view.removeAttribute("data-moving");
      Object.assign(view.style, ownStyles[index]);
    });
  };
}
