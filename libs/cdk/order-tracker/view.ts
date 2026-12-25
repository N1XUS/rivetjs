// What a page shows of an order: every state is data of the app, and the first picture is as complete as any other.
import { formatMoment, formatWindow, timeOf, windowAxis, type OrderTime, type OrderWindow, type TimeFormat, type WindowAxis } from "./times.ts";

export interface OrderStep {
  id: string;
  /** One word: "Packed". It may change, when the way does. */
  label: string;
}

export interface OrderNote {
  time: OrderTime;
  text: string;
  /** Something went wrong. */
  isProblem?: boolean;
}

/** `late`: it will come, but not as promised. `failed`: somebody has to do something. */
export type OrderStatus = "onTime" | "late" | "failed";

export interface OrderState extends TimeFormat {
  /** The stops on the way, 3 to 6. */
  steps: readonly OrderStep[];
  /** The `id` of the last stop it has reached; `null` before the first. */
  step: string | null;
  /** @default "onTime" */
  status?: OrderStatus;
  /** Where it is, in a few words: "On the way". */
  title: string;
  /** Under it. A function gets the window as text. @default the window */
  detail?: string | ((window: string) => string);
  /** When it comes, as far as it is known now. */
  window?: OrderWindow | null;
  /** When it was promised. The axis shows this one, so a window that gets narrower looks narrower. */
  promised?: OrderWindow;
  /** The latest first. */
  notes?: readonly OrderNote[];
}

export interface OrderNoteView {
  key: string;
  time: string;
  dateTime: string;
  text: string;
  isProblem: boolean;
}

export interface OrderView {
  title: string;
  detail: string;
  status: OrderStatus;
  labels: string[];
  /** Index of the last stop it has reached, -1 before the first. */
  reached: number;
  /** `open`: the goods can be seen. `packed`: closed. `delivered`: open again, with a tick. */
  parcel: "open" | "packed" | "delivered";
  axis: WindowAxis | null;
  /** The window is an hour or less. */
  isClose: boolean;
  notes: OrderNoteView[];
}

export function orderView(state: OrderState): OrderView {
  const { steps, status = "onTime", window } = state;
  const reached = steps.findIndex((step) => step.id === state.step);
  const text = window ? formatWindow(window, state) : "";
  return {
    title: state.title,
    detail: typeof state.detail === "function" ? state.detail(text) : (state.detail ?? text),
    status,
    labels: steps.map((step) => step.label),
    reached,
    parcel: reached < 0 ? "open" : reached === steps.length - 1 && status !== "failed" ? "delivered" : "packed",
    axis: window ? windowAxis(window, state.promised, state) : null,
    isClose: window ? timeOf(window[1]) - timeOf(window[0]) <= 3_600_000 : false,
    notes: (state.notes ?? []).map((note) => {
      const dateTime = new Date(timeOf(note.time)).toISOString();
      return { key: `${dateTime} ${note.text}`, time: formatMoment(note.time, state), dateTime, text: note.text, isProblem: Boolean(note.isProblem) };
    }),
  };
}
