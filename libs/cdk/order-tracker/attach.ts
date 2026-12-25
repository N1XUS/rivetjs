// An order on its way. Reads its parts by attribute, so any markup works:
//   [data-order-tracker]                gets data-status="onTime | late | failed", data-parcel="open | packed | delivered", data-close
//     [data-order-title], [data-order-detail]   text only
//     [data-order-road]                 gets --order-place: 0 at the first stop, 1 at the last
//       [data-order-tile]               the parcel, moved by transform while it rides; at rest its place comes from the variable
//       [data-order-line]               the way behind it, as long as the whole road, scaled
//       [data-order-stop]               one for each step, with [data-order-label]; data-reached, aria-current
//     [data-order-axis]                 gets --order-from, --order-to (0 to 1), data-none
//       [data-order-window]             as long as the axis, cut to the window
//       [data-order-marks]              gets a <span style="--at: 0.2"> for each mark
//     [data-order-notes]                rows for the latest notes: [data-order-note] with <time> and [data-order-text]; data-none, data-problem
//     [data-order-status]               role="status"
// It has no clock and asks nobody: the app says what is true, and this shows the way there from what was shown before.
import { animateAfter, clamp, directionOf, pairValue, reducesMotion, samplesDuration, springCurve, springSamples, springValue } from "../gestures/index.tsx";
import { swapText } from "../text-transition/index.tsx";
import type { OrderNoteView, OrderView } from "./view.ts";

export interface OrderTrackerController {
  /** Shows another state, also several steps further on, also while the last change is still on its way. */
  show(view: OrderView): void;
  destroy(): void;
}

/** The parcel rides: loose, with weight. */
const RIDE = { stiffness: 70, damping: 15 };
const WINDOW = { stiffness: 170, damping: 26 };
/** The parcel opens when it has stopped. */
const STOPPED = 560;
const QUIET = 400;

const controllers = new WeakMap<HTMLElement, OrderTrackerController>();

/** Two browsers, or one and the server, may put other spaces into the same time or amount: that is no news. */
const isSame = (one: string | null | undefined, other: string | null | undefined): boolean =>
  (one ?? "").replace(/\s/g, "") === (other ?? "").replace(/\s/g, "");

/** Starts from what the page shows: news may have come before this was attached. */
export function attachOrderTracker(root: HTMLElement): OrderTrackerController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const part = (name: string, from: HTMLElement = root): HTMLElement | null => from.querySelector<HTMLElement>(`[data-order-${name}]`);
  const all = (name: string): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(`[data-order-${name}]`)];
  const text = (element: Element | null | undefined): string => element?.textContent ?? "";
  const read = (): OrderView => {
    const axis = part("axis");
    const place = (name: string, element: HTMLElement): number => Number(element.style.getPropertyValue(name));
    return {
      title: text(part("title")),
      detail: text(part("detail")),
      status: (root.dataset.status as OrderView["status"] | undefined) ?? "onTime",
      labels: all("stop").map((stop) => text(part("label", stop))),
      reached: all("stop").filter((stop) => stop.hasAttribute("data-reached")).length - 1,
      parcel: (root.dataset.parcel as OrderView["parcel"] | undefined) ?? "open",
      axis:
        axis && !axis.hasAttribute("data-none")
          ? {
              from: place("--order-from", axis),
              to: place("--order-to", axis),
              marks: ([...(part("marks")?.children ?? [])] as HTMLElement[]).map((mark) => ({ at: place("--at", mark), text: text(mark) })),
            }
          : null,
      isClose: root.hasAttribute("data-close"),
      notes: all("note")
        .filter((row) => !row.hasAttribute("data-none"))
        .map((row) => {
          const time = row.querySelector("time");
          const words = text(part("text", row));
          const dateTime = time?.dateTime ?? "";
          return { key: `${dateTime} ${words}`, time: text(time), dateTime, text: words, isProblem: row.hasAttribute("data-problem") };
        }),
    };
  };
  const first = read();
  let shown = first;
  let opening: ReturnType<typeof setTimeout> | undefined;
  let speaking: ReturnType<typeof setTimeout> | undefined;

  /* The road --------------------------------------------------------------------------------------- */

  const placeOf = (view: OrderView): number => Math.max(0, view.reached) / Math.max(1, view.labels.length - 1);
  let length = 0;
  /** Where the parcel is going: its place at rest. */
  let goal = placeOf(first);
  let side = 1;
  const mark = (): void => {
    const at = place.get();
    const last = shown.labels.length - 1;
    all("stop").forEach((stop, i) => {
      // A stop is reached when the parcel is there, not when the news came.
      const isReached = i <= shown.reached && (i === 0 || i / last <= at + 0.02);
      if (stop.hasAttribute("data-reached") !== isReached) stop.toggleAttribute("data-reached", isReached);
    });
  };
  const place = springValue(goal, {
    precision: 0.003,
    pose(at) {
      const [tile, line] = [part("tile"), part("line")];
      return [
        ...(tile ? ([[tile, { transform: `translate3d(${((at - goal) * length * side).toFixed(2)}px, 0, 0)` }]] as const) : []),
        ...(line ? ([[line, { transform: `scaleX(${clamp(at, 0, 1).toFixed(4)})` }]] as const) : []),
      ];
    },
    follow: mark,
  });
  const stand = (): void => {
    for (const name of ["tile", "line"]) {
      const element = part(name);
      if (element) element.style.transform = "";
    }
  };
  const ride = (): void => {
    const next = placeOf(shown);
    const road = part("road");
    if (!road || (next === goal && !place.isMoving)) return mark();
    side = directionOf(road);
    length = part("line")?.offsetWidth ?? 0;
    const [now, speed] = [place.get(), place.velocity()];
    place.stop();
    goal = next;
    road.style.setProperty("--order-place", String(+next.toFixed(4)));
    place.set(now);
    place.to(next, { ...RIDE, velocity: speed, onRest: stand });
  };

  /* The window ------------------------------------------------------------------------------------- */

  const cut = ([from, to]: readonly [number, number]): string => {
    // Never shorter than it is high, so a moment is a dot.
    const [a, b] = [
      `min(${(from * 100).toFixed(3)}%, 100% - var(--order-window, 28px))`,
      `min(${((1 - to) * 100).toFixed(3)}%, ${((1 - from) * 100).toFixed(3)}% - var(--order-window, 28px))`,
    ];
    const [left, right] = side < 0 ? [b, a] : [a, b];
    return `inset(0px max(0px, ${right}) 0px max(0px, ${left}) round 999px)`;
  };
  const ends = pairValue([first.axis?.from ?? 0, first.axis?.to ?? 1], {
    precision: () => 0.003,
    pose(from, to) {
      const element = part("window");
      return element ? [[element, { clipPath: cut([from, to]) }]] : [];
    },
  });
  const settle = (): void => {
    const element = part("window");
    if (element) element.style.clipPath = "";
  };
  const writeAxis = (before: OrderView): void => {
    const element = part("axis");
    if (!element) return;
    element.toggleAttribute("data-none", !shown.axis);
    if (!shown.axis) return;
    const { from, to, marks } = shown.axis;
    element.style.setProperty("--order-from", String(from));
    element.style.setProperty("--order-to", String(to));
    side = directionOf(element);
    if (!before.axis) {
      ends.set(from, to);
      settle();
    } else if (before.axis.from !== from || before.axis.to !== to) ends.to([from, to], { ...WINDOW, onRest: settle });
    const row = part("marks");
    const isKept =
      before.axis?.marks.length === marks.length &&
      marks.every((each, i) => isSame(each.text, before.axis!.marks[i]!.text) && each.at === before.axis!.marks[i]!.at);
    if (!row || isKept) return;
    row.replaceChildren(
      ...marks.map(({ at, text }) => {
        const span = row.ownerDocument.createElement("span");
        span.style.setProperty("--at", String(at));
        span.textContent = text;
        return span;
      }),
    );
    if (before.axis && !reducesMotion()) row.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
  };

  /* The notes -------------------------------------------------------------------------------------- */

  const slides = new WeakMap<HTMLElement, Animation>();
  const writeNote = (row: HTMLElement, note: OrderNoteView | undefined): void => {
    row.toggleAttribute("data-none", !note);
    if (!note) return;
    row.toggleAttribute("data-problem", note.isProblem);
    const time = row.querySelector("time");
    if (time) {
      time.dateTime = note.dateTime;
      time.textContent = note.time;
    }
    const text = part("text", row);
    if (text) text.textContent = note.text;
  };
  /** The rows stay, the notes move through them: a new one comes in at the top, and the last one leaves at the bottom. */
  const writeNotes = (before: OrderView): void => {
    const rows = all("note");
    const [old, now] = [before.notes, shown.notes].map((notes) => notes.slice(0, rows.length)) as [OrderNoteView[], OrderNoteView[]];
    if (!rows.length || (old.length === now.length && old.every((note, i) => note.key === now[i]!.key && note.isProblem === now[i]!.isProblem))) return;
    const isStill = reducesMotion() || !rows[0]!.animate;
    const tops = isStill ? [] : rows.map((row) => row.getBoundingClientRect().top);
    rows.forEach((row, i) => writeNote(row, now[i]));
    if (isStill) return;
    const curve = springCurve(320, 32);
    rows.forEach((row, i) => {
      slides.get(row)?.cancel();
      const note = now[i];
      if (!note) return;
      const was = old.findIndex((each) => each.key === note.key);
      const from = was >= 0 && was < rows.length ? tops[was]! - row.getBoundingClientRect().top : undefined;
      if (from !== undefined && Math.abs(from) < 0.5) return;
      const samples = from === undefined ? curve : springSamples(from, 0, { stiffness: 320, damping: 32 });
      const frames =
        from === undefined
          ? samples.map((at) => ({ opacity: clamp(at * 1.4, 0, 1), transform: `translate3d(0, ${(-10 * (1 - at)).toFixed(2)}px, 0)` }))
          : samples.map((y) => ({ transform: `translate3d(0, ${y.toFixed(2)}px, 0)` }));
      slides.set(row, animateAfter(row, from === undefined ? 60 : 0, frames, { duration: samplesDuration(samples) }));
    });
  };

  /* Everything a view says -------------------------------------------------------------------------- */

  const self: OrderTrackerController = {
    show(view) {
      const before = shown;
      if (view === before) return;
      shown = view;
      const [title, detail] = [part("title"), part("detail")];
      if (title && !isSame(before.title, view.title)) swapText(title, view.title, { animation: "status" });
      if (detail && !isSame(before.detail, view.detail)) swapText(detail, view.detail, { animation: "status" });
      root.dataset.status = view.status;
      root.toggleAttribute("data-close", view.isClose);
      all("stop").forEach((stop, i) => {
        const label = part("label", stop);
        const text = view.labels[i];
        if (label && text !== undefined && !isSame(text, before.labels[i])) swapText(label, text, { animation: "status" });
        if (i === Math.max(0, view.reached)) stop.setAttribute("aria-current", "step");
        else stop.removeAttribute("aria-current");
      });
      ride();
      clearTimeout(opening);
      const open = (): void => void (root.dataset.parcel = view.parcel);
      if (view.parcel === "delivered" && place.isMoving) {
        // It may have been open: several steps in one.
        root.dataset.parcel = "packed";
        opening = setTimeout(open, STOPPED);
      } else open();
      writeAxis(before);
      writeNotes(before);
      if (isSame(before.title, view.title) && isSame(before.detail, view.detail)) return;
      clearTimeout(speaking);
      speaking = setTimeout(() => {
        const status = part("status");
        const text = shown.detail ? `${shown.title}. ${shown.detail}` : shown.title;
        if (status && status.textContent !== text) status.textContent = text;
      }, QUIET);
    },
    destroy() {
      place.stop();
      ends.stop();
      stand();
      settle();
      clearTimeout(opening);
      clearTimeout(speaking);
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  return self;
}
