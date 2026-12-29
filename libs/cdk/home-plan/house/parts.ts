import { collectNamed, markerPoint } from "../placing.ts";
import { roomAt } from "../plan.ts";
import type { Point } from "../plan.ts";
import { levelOfFloor } from "./model.ts";
import type { HouseModel } from "./model.ts";

/** What an app holds at a place of the house. */
export interface Marker {
  /** The wrapper that is moved. What is inside is the app's. */
  readonly element: HTMLElement;
  /** The place in the plan it is held at. */
  readonly at: Point;
  /** How high above its floor it is held. */
  readonly height: number;
  /** The number of its floor, 0 for the lowest one. */
  readonly level: number;
  /** The room around its place. Outside of all rooms it always stays. */
  readonly room: string | undefined;
  /** The number of the layer it comes and goes with. */
  readonly layer: number | undefined;
  /** Whether it stays inside the card, even when its place is close to the edge. */
  readonly isInside: boolean;
}

/** Parts that are found by the value of `data-home-plan-<name>`. */
export type NamedParts = Record<
  "tag" | "room" | "device" | "floor" | "floor-tag" | "stairs" | "thing",
  Map<string, HTMLElement>
>;

/** The parts of the page that lie over the canvas of a house. */
export interface HouseParts {
  /** Buttons and names, by what they belong to. */
  readonly named: NamedParts;
  /** What the app holds at places of the house. */
  readonly markers: readonly Marker[];
  /** Half the width of a part that stays inside the card, in pixels. */
  halfOf(element: HTMLElement): number;
  /** Finds all parts in the page again. */
  collect(house: HouseModel): void;
  /** Stops watching the sizes of names. */
  destroy(): void;
}

/**
 * Creates the parts over the canvas of a house. Those that stay inside the card move when their words get longer or shorter: `onResize` is
 * called then.
 */
export function createHouseParts(root: HTMLElement, onResize: () => void): HouseParts {
  const named: NamedParts = {
    tag: new Map(),
    room: new Map(),
    device: new Map(),
    floor: new Map(),
    "floor-tag": new Map(),
    stairs: new Map(),
    thing: new Map(),
  };
  let markers: Marker[] = [];
  // Kept here: reading them for every picture would lay the page out every time.
  const halves = new WeakMap<Element, number>();
  /** Notes how wide a part is now. */
  const measure = (element: Element): void =>
    void halves.set(element, (element as HTMLElement).offsetWidth / 2);
  const sizes = new root.ownerDocument.defaultView!.ResizeObserver((entries) => {
    for (const { target } of entries) measure(target);
    onResize();
  });

  /** Watches the size of a part, once for as long as it lives. */
  const watch = (element: HTMLElement): void => {
    if (halves.has(element)) return;
    measure(element);
    sizes.observe(element);
  };

  /** Reads what the app has written on a marker. */
  const readMarker = (house: HouseModel, element: HTMLElement): Marker => {
    const { floor, layer, height = 0, inside } = element.dataset;
    const at = markerPoint(element);
    const level = levelOfFloor(house, floor);
    return {
      element,
      at,
      level,
      height: Number(height),
      room: roomAt(house.floors[level]!, ...at)?.id,
      layer: layer === undefined ? undefined : Number(layer),
      isInside: inside !== undefined,
    };
  };

  const parts: HouseParts = {
    named,
    get markers() {
      return markers;
    },
    halfOf: (element) => halves.get(element) ?? 0,
    collect(house) {
      for (const [name, into] of Object.entries(named)) collectNamed(root, name, into);
      const elements = [...root.querySelectorAll<HTMLElement>("[data-home-plan-marker]")];
      markers = elements.map((element) => readMarker(house, element));
      for (const name of named["floor-tag"].values()) watch(name);
      for (const { element, isInside } of markers) if (isInside) watch(element);
    },
    destroy: () => sizes.disconnect(),
  };
  return parts;
}
