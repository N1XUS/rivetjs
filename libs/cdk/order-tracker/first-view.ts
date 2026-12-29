import { partIn } from "./parts.ts";
import type { OrderParts } from "./parts.ts";
import type { AxisMark, OrderNoteView, OrderView, WindowAxis } from "./types.ts";

/**
 * Reads what the page shows: news may have come before the tracker was attached. `known` stands in for words that are not in the markup,
 * because an app draws them on its own.
 */
export function readFirstView(root: HTMLElement, parts: OrderParts, known: OrderView | undefined): OrderView {
  const stops = parts.all("stop");
  const { status, parcel } = root.dataset;
  return {
    title: textOf(parts.get("title"), known?.title),
    detail: textOf(parts.get("detail"), known?.detail),
    status: (status as OrderView["status"] | undefined) ?? "onTime",
    labels: stops.map((stop, i) => textOf(partIn(stop, "label"), known?.labels[i])),
    reached: stops.filter((stop) => stop.hasAttribute("data-reached")).length - 1,
    parcel: (parcel as OrderView["parcel"] | undefined) ?? "open",
    axis: readAxis(parts),
    isClose: root.hasAttribute("data-close"),
    notes: parts
      .all("note")
      .filter((row) => !row.hasAttribute("data-none"))
      .map((row, i) => readNote(row, known?.notes[i])),
  };
}

/** Reads the axis and its marks, `null` when it is not shown. */
function readAxis(parts: OrderParts): WindowAxis | null {
  const axis = parts.get("axis");
  if (!axis || axis.hasAttribute("data-none")) return null;
  const marks = [...(parts.get("marks")?.children ?? [])] as HTMLElement[];
  return {
    from: numberOf(axis, "--order-from"),
    to: numberOf(axis, "--order-to"),
    marks: marks.map((mark): AxisMark => ({ at: numberOf(mark, "--at"), text: textOf(mark) })),
  };
}

/** Reads a note, or takes the known one when a part of its words is drawn by the app. */
function readNote(row: HTMLElement, known: OrderNoteView | undefined): OrderNoteView {
  const time = partIn<HTMLTimeElement>(row, "time");
  const words = partIn(row, "text");
  if (known && (!time || !words)) return known;
  const dateTime = time?.dateTime ?? "";
  const text = textOf(words);
  return {
    key: `${dateTime} ${text}`,
    time: textOf(time),
    dateTime,
    text,
    isProblem: row.hasAttribute("data-problem"),
  };
}

/** Reads the text of an element, or gives the other one when the element is missing. */
const textOf = (element: Element | null, missing = ""): string => element?.textContent ?? missing;

/** Reads a number from a variable in the `style` of an element. */
const numberOf = (element: HTMLElement, name: string): number => Number(element.style.getPropertyValue(name));
