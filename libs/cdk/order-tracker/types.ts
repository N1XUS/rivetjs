/** A `Date`, milliseconds, or an ISO text with a zone. */
export type OrderTime = Date | number | string;
/** From and to: when a parcel comes. */
export type OrderWindow = readonly [OrderTime, OrderTime];

/** Where a time stands: an end of the window, a note, a mark under the axis. */
export type TimePlace = "window" | "note" | "axis";

/** How times are written: the language, the zone, and words of the app. */
export interface TimeFormat {
  /** The language of the times. @default "en-US" */
  locale?: string;
  /** Where the parcel arrives, such as `"Europe/Berlin"`. */
  timeZone: string;
  /**
   * Writes a time your way. `undefined` leaves it to the language. It runs on the server and in the browser and has to say the same in
   * both, so it needs the time zone too.
   */
  formatTime?: (time: Date, place: TimePlace) => string | undefined;
}

/** A time that is written under the axis. */
export interface AxisMark {
  /** Where it stands on the axis, 0 to 1. */
  at: number;
  /** The hour or the day, as the language writes it. */
  text: string;
}

/** The axis with the window on it, ready to be drawn. */
export interface WindowAxis {
  /** Where the window begins on the axis, 0 to 1. */
  from: number;
  /** Where the window ends on the axis, 0 to 1. */
  to: number;
  /** The hours or days under the axis, 6 or fewer. */
  marks: AxisMark[];
}

/** One stop on the way of the parcel. */
export interface OrderStep {
  /** Names the stop, to say which one the parcel has reached. */
  id: string;
  /** One word: "Packed". It may change, when the way does. */
  label: string;
}

/** Something that happened to the order. */
export interface OrderNote {
  /** Yours, to find what belongs to the note when you draw it: a photo, a link. */
  id?: string;
  /** When it happened, written in the zone of the address. */
  time: OrderTime;
  /** What happened, in a few words. */
  text: string;
  /** Marks a note about something that went wrong. */
  isProblem?: boolean;
}

/** `late`: it will come, but not as promised. `failed`: somebody has to do something. */
export type OrderStatus = "onTime" | "late" | "failed";

/** The ends of the window as text. Both are empty without a window. */
export interface OrderWindowEnds {
  /** The earliest time, such as `"13:35"`. */
  from: string;
  /** The latest time, such as `"14:30"`. */
  to: string;
}

/** What an app knows about an order. */
export interface OrderState extends TimeFormat {
  /** The stops on the way, 3 to 6. */
  steps: readonly OrderStep[];
  /** The `id` of the last stop it has reached; `null` before the first. */
  step: string | null;
  /** Whether it comes as promised. @default "onTime" */
  status?: OrderStatus;
  /** Where it is, in a few words: "On the way". */
  title: string;
  /** Under it. A function gets the window as text, and both ends of it. @default the window */
  detail?: string | ((window: string, ends: OrderWindowEnds) => string);
  /** When it comes, as far as it is known now. */
  window?: OrderWindow | null;
  /** When it was promised. The axis shows this one, so a window that gets narrower looks narrower. */
  promised?: OrderWindow;
  /** What has happened so far, the latest first. */
  notes?: readonly OrderNote[];
}

/** One note, ready to be written. */
export interface OrderNoteView {
  /** Tells the note from others, made from its time and its words. */
  key: string;
  /** The `id` the app gave the note. */
  id?: string;
  /** The time as people read it: `Tue 13:10`. */
  time: string;
  /** The time as an ISO text, for the `<time>` element. */
  dateTime: string;
  /** What happened, in the words of the app. */
  text: string;
  /** Whether something went wrong with the parcel. */
  isProblem: boolean;
}

/** All a page shows of an order. The server draws the first one, the tracker writes the later ones. */
export interface OrderView {
  /** Where the parcel is, in a few words. */
  title: string;
  /** The line under the title, usually the window. */
  detail: string;
  /** Whether it comes as promised. */
  status: OrderStatus;
  /** The words of all stops, in their order. */
  labels: string[];
  /** Index of the last stop it has reached, -1 before the first. */
  reached: number;
  /** `open`: the goods can be seen. `packed`: closed. `delivered`: open again, with a tick. */
  parcel: "open" | "packed" | "delivered";
  /** The axis with the window, `null` while nobody knows when it comes. */
  axis: WindowAxis | null;
  /** Whether the window is an hour or less. */
  isClose: boolean;
  /** What has happened so far, the latest first. */
  notes: OrderNoteView[];
}

/** What an app passes to `attachOrderTracker`, all of it optional. */
export interface OrderTrackerOptions {
  /** What the page shows, for the words that are not in the markup because somebody draws them on their own. */
  first?: OrderView;
  /** The parcel has come to another stop: the index of the last one it has reached, -1 before the first. Later than the news. */
  onReach?: (reached: number) => void;
  /**
   * The rows get other notes, right after their old places were measured: the moment to change what you draw in them. Their motion begins
   * a microtask later, so that it knows the new heights.
   */
  onNotes?: (notes: readonly OrderNoteView[]) => void;
}

/** Drives an attached tracker from code, and lets go of it. */
export interface OrderTrackerController {
  /** Shows another state, also several steps further on, also while the last change is still on its way. */
  show(view: OrderView): void;
  /** Stops all motion and timers. What stands on the page stays. */
  destroy(): void;
}
