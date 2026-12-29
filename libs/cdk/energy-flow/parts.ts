import { ENERGY_STREAMS, type EnergyStream } from "./flows.ts";
import type { EnergyPlace } from "./moments.ts";

/** One stream: its line, and the dots that drift in it. */
interface StreamPart {
  /** Which way the power takes. */
  name: EnergyStream;
  /** The line, as wide as the power. */
  line: SVGPathElement | undefined;
  /** The dots in the line. */
  dots: SVGPathElement | undefined;
}

/** One place power comes from or goes to. */
interface PlacePart {
  /** Which of the places it is. */
  name: EnergyPlace;
  /** The element of the place, `data-idle` while nothing goes through it. */
  element: HTMLElement;
  /** The element for its number. */
  value: Element | null;
}

/** The elements there are now. Any of them may be missing, or come later. */
export interface EnergyParts {
  /** The day, from its left edge to its right one. */
  day: HTMLElement | null;
  /** The dot on the line of the day. */
  dot: HTMLElement | null;
  /** The element for the time. */
  time: HTMLElement | null;
  /** The element for the sentence. */
  text: HTMLElement | null;
  /** The element that says how full the battery is. */
  store: HTMLElement | null;
  /** The slider for keys. Without one there are no keys, and everything else works. */
  input: HTMLInputElement | null;
  /** All streams, in the order they are drawn. */
  streams: StreamPart[];
  /** All places that are drawn now. */
  places: PlacePart[];
}

/** Looks for all parts of a picture. */
export function collectParts(root: HTMLElement): EnergyParts {
  /** Finds a part by the name in its `data-energy-…` attribute. */
  const find = <Type extends Element = HTMLElement>(name: string): Type | null =>
    root.querySelector<Type>(`[data-energy-${name}]`);
  return {
    day: find("day"),
    dot: find("dot"),
    time: find("time"),
    text: find("text"),
    store: find("store"),
    input: find<HTMLInputElement>("input"),
    streams: ENERGY_STREAMS.map((name) => {
      const [line, dots] = [...(find(`stream=${name}`)?.children ?? [])] as unknown as SVGPathElement[];
      return { name, line, dots };
    }),
    places: [...root.querySelectorAll<HTMLElement>("[data-energy-place]")].map((element) => ({
      name: element.getAttribute("data-energy-place") as EnergyPlace,
      element,
      value: element.querySelector("[data-energy-value]"),
    })),
  };
}
