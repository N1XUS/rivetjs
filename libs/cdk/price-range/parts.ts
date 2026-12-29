import { ownPart, ownParts } from "../gestures/index.tsx";
import type { PriceEnd } from "./types.ts";

const ROOT = "[data-price-range]";

/** Both ends by their place in a pair: 0 is the lower one. */
export const END_NAMES: readonly [PriceEnd, PriceEnd] = ["from", "to"];

/** The place of an end in a pair: 0 is the lower one, 1 the upper one. */
export type EndIndex = 0 | 1;

/** The parts around the graph. An app may draw them later, so they are looked up when they are needed. */
export interface PriceParts {
  /** The fields for the lower and the upper price. */
  readonly fields: (HTMLInputElement | null)[];
  /** The hidden inputs that a form sends. */
  readonly formInputs: (HTMLInputElement | null)[];
  /** The buttons that open both ends. */
  readonly clearButtons: HTMLElement[];
  /** The places where it says how many products there are. */
  readonly counts: HTMLElement[];
  /** What a screen reader hears after a change. */
  readonly status: HTMLElement | null;
}

/** The graph with all that is in it. It stays the same as long as this is attached. */
export interface GraphParts {
  /** The element with `data-price-range`, which gets the state. */
  readonly root: HTMLElement;
  /** What a finger drags on. Without it there is nothing to draw. */
  readonly graph: HTMLElement | null;
  /** The scale from its left end to its right one, a little narrower than the graph. */
  readonly plot: HTMLElement | null;
  /** The picture in grey, seen outside of the range. */
  readonly base: SVGElement | null;
  /** The same picture in color, seen inside of the range. */
  readonly lit: SVGElement | null;
  /** The products as dots, when they rest. */
  readonly dots: SVGElement | null;
  /** The colored part of the rail. */
  readonly fill: HTMLElement | null;
  /** The two handles, or none without a graph. */
  readonly handles: HTMLElement[];
  /** The native sliders in the handles, for keys and screen readers. */
  readonly sliders: HTMLInputElement[];
}

/** Finds the first part with this name, and with this value if there is one. */
const find = <T extends Element = HTMLElement>(root: HTMLElement, name: string): T | null =>
  ownPart<T>(root, ROOT, `[data-price-${name}]`);

/** Finds the parts of both ends, the lower one first. */
const findBoth = <T extends HTMLElement>(root: HTMLElement, name: string): (T | null)[] =>
  END_NAMES.map((end) => find<T>(root, `${name}="${end}"`));

/** Gives the parts around the graph, each looked up when it is read. */
export function createParts(root: HTMLElement): PriceParts {
  const parts: PriceParts = {
    get fields() {
      return findBoth<HTMLInputElement>(root, "field");
    },
    get formInputs() {
      return findBoth<HTMLInputElement>(root, "value");
    },
    get clearButtons() {
      return ownParts(root, ROOT, "[data-price-clear]");
    },
    get counts() {
      return ownParts(root, ROOT, "[data-price-show]");
    },
    get status() {
      return find(root, "status");
    },
  };
  return parts;
}

/** Reads the graph once: its pieces are written on every frame. */
export function readGraph(root: HTMLElement): GraphParts {
  const handles = findBoth(root, "handle").filter((handle) => handle !== null);
  return {
    root,
    graph: find(root, "graph"),
    plot: find(root, "plot"),
    base: find<SVGElement>(root, "base"),
    lit: find<SVGElement>(root, "lit"),
    dots: find<SVGElement>(root, "dots"),
    fill: find(root, "fill"),
    handles,
    sliders: handles.map((handle) => handle.querySelector<HTMLInputElement>("[data-price-input]")!),
  };
}
