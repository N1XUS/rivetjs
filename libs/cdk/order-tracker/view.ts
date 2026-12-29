import { windowAxis } from "./axis.ts";
import { formatMoment, formatWindow, HOUR, timeOf, windowEnds } from "./times.ts";
import type { OrderNote, OrderNoteView, OrderState, OrderView, TimeFormat } from "./types.ts";

/** Makes everything a page shows of an order. Pure, so the server draws the same as the browser. */
export function orderView(state: OrderState): OrderView {
  const { steps, status = "onTime", title, window, promised, notes = [] } = state;
  const reached = steps.findIndex((step) => step.id === state.step);
  const isDelivered = reached === steps.length - 1 && status !== "failed";
  return {
    title,
    detail: detailText(state),
    status,
    labels: steps.map((step) => step.label),
    reached,
    parcel: parcelOf(reached, isDelivered),
    axis: window ? windowAxis(window, promised, state) : null,
    isClose: window ? timeOf(window[1]) - timeOf(window[0]) <= HOUR : false,
    notes: notes.map((note) => noteView(note, state)),
  };
}

/** Writes the line under the title: that of the app, or the window. */
function detailText(state: OrderState): string {
  const { detail, window } = state;
  if (typeof detail === "string") return detail;
  const text = window ? formatWindow(window, state) : "";
  if (!detail) return text;
  const [from, to] = window ? windowEnds(window, state) : ["", ""];
  return detail(text, { from, to });
}

/** Finds out how the parcel looks: before the first stop its goods can be seen, and again at the end. */
function parcelOf(reached: number, isDelivered: boolean): OrderView["parcel"] {
  if (reached < 0) return "open";
  return isDelivered ? "delivered" : "packed";
}

/** Makes what a page shows of one note. */
function noteView({ id, time, text, isProblem }: OrderNote, format: TimeFormat): OrderNoteView {
  const dateTime = new Date(timeOf(time)).toISOString();
  return {
    key: `${dateTime} ${text}`,
    ...(id === undefined ? {} : { id }),
    time: formatMoment(time, format),
    dateTime,
    text,
    isProblem: Boolean(isProblem),
  };
}
