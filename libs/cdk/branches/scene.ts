import { directionOf } from "../gestures/index.tsx";
import { createMotion, valueAt } from "./motion.ts";
import type { Motion, Value } from "./motion.ts";
import type { BranchesEdge, BranchesView } from "./types.ts";
import { BRANCHES_ROW } from "./units.ts";

/** The elements of the page, found once. CLAUDE.md shows how they stand in each other. */
export interface GraphParts {
  /** The element all others stand in. */
  root: HTMLElement;
  /** The box that scrolls when there are many rows. */
  graph: HTMLElement;
  /** What is scrolled, as high as the picture. */
  sheet: HTMLElement;
  /** Holds the rows, in the flow of the page. */
  list: HTMLElement;
  /** Holds the lines between the dots. */
  edges: SVGGElement;
  /** The line that would come with a merge. */
  preview: SVGPathElement;
  /** Holds the dots of the commits. */
  dots: SVGGElement;
  /** Stands around the last commit of the current branch. */
  ring: SVGCircleElement;
}

/** A commit on the page: its dot and the words beside it. */
export interface MovingCommit {
  /** Id of the commit, which stays when the commit changes. */
  id: string;
  /** Where the dot stands, from the start of the graph. */
  x: Value;
  /** Where the dot stands, from the top. */
  y: Value;
  /** Where the words stand: they do not run into the dot of a merge. */
  words: Value;
  /** Size of the dot, 0 to 1 and a little over. */
  size: Value;
  /** How much of the words is seen, 0 to 1. */
  shown: Value;
  /** How much of the actions under the words is seen. */
  actions: Value;
  /** Name of the branch it was made on. */
  branch: string;
  /** Whether it is put away into its merge. */
  isHidden: boolean;
  /** Whether it is on its way past other rows. */
  isCrossing: boolean;
  /** Whether the app has taken it out of the list. */
  isGone: boolean;
  /** Its circle; an end that is older than the list has none. */
  dot: SVGCircleElement | undefined;
  /** Its row, or a copy of it while it leaves. */
  row: HTMLElement | undefined;
  /** Where the row stands without us. */
  rest: number;
  /** Whether `row` is a copy that will be removed. */
  isCopy: boolean;
  /** Place of the dot as it was written last. */
  drawnPlace: string;
  /** Radius of the dot as it was written last. */
  drawnRadius: string;
}

/** A line on the page, between two commits. */
export interface MovingLine extends Omit<BranchesEdge, "color"> {
  /** The element that draws the line. */
  path: SVGPathElement;
  /** Id of the commit its foot stood on before. */
  old: string;
  /** Whether it is on its way out of the picture. */
  isGone: boolean;
  /** Its colour as it was written last, empty before that. */
  color: string;
  /** How much of it is drawn, 0 to 1. */
  drawn: Value;
  /** How far the foot has come from the old commit to the new one. */
  foot: Value;
}

/** A name or a fold button at the end of a row. */
export interface MovingName {
  /** `name` or `fold`, and the branch. */
  key: string;
  /** The element, or a copy of it while it leaves. */
  element: HTMLElement;
  /** Where it stands in its row, in pixels. */
  left: number;
  /** Where it stands in the list, in pixels. */
  top: number;
  /** Its width at rest, in pixels. */
  width: number;
  /** The middle of its row, in units. */
  rest: number;
  /** Whether `element` is a copy that will be removed. */
  isCopy: boolean;
  /** How far it is from its place along the row, in pixels. */
  x: Value;
  /** Height at which it is seen, in units. */
  y: Value;
  /** Its size, 0 to 1 and a little over. */
  size: Value;
  /** From its place to the finger, along the row. */
  dragX: Value;
  /** From its place to the finger, up and down. */
  dragY: Value;
}

/** What is on the page and what of it moves. Every module of the graph works on this. */
export interface Scene {
  /** The elements of the page. */
  readonly parts: GraphParts;
  /** Everything that is on its way. */
  readonly motion: Motion;
  /** The picture that the page shows now. */
  view: BranchesView;
  /** Whether nothing has been read from the page yet. */
  isFirst: boolean;
  /** Pixels of the page in one unit of the drawing. */
  unit: number;
  /** Pixels of a pointer or a box in one pixel of the page, where the page is zoomed. */
  zoom: number;
  /** Physical direction of the text, 1 or -1. */
  side: number;
  /** Every commit by its id, also those on their way out. */
  readonly commits: Map<string, MovingCommit>;
  /** Every line by its key, also those on their way out. */
  readonly lines: Map<string, MovingLine>;
  /** Every name and fold button by its key. */
  readonly names: Map<string, MovingName>;
  /** The commits that have to be drawn on every frame. */
  near: Set<MovingCommit>;
  /** The lines that have to be drawn on every frame. */
  nearLines: Set<MovingLine>;
  /** Where the words begin, which follows the number of lanes. */
  readonly indent: Value;
}

export const SVG = "http://www.w3.org/2000/svg";
/** From the edge of a row to its middle, in units. */
export const HALF_ROW = BRANCHES_ROW / 2;

/** Finds the elements, or nothing when there is no graph in the root now. */
export function findParts(root: HTMLElement): GraphParts | undefined {
  /** Finds a part by the end of its attribute. */
  const find = <T extends Element = HTMLElement>(name: string): T | null =>
    root.querySelector<T>(`[data-branches-${name}]`);
  const graph = find("graph");
  const sheet = find("sheet");
  const svg = find<SVGSVGElement>("lines");
  const list = find("rows");
  if (!graph || !sheet || !svg || !list) return undefined;
  const [edges, preview, dots, ring] = svg.children as unknown as [
    SVGGElement,
    SVGPathElement,
    SVGGElement,
    SVGCircleElement,
  ];
  return { root, graph, sheet, list, edges, preview, dots, ring };
}

/** Creates the scene of a graph that shows the given picture. */
export const createScene = (parts: GraphParts, view: BranchesView): Scene => ({
  parts,
  motion: createMotion(),
  view,
  isFirst: true,
  unit: 1,
  zoom: 1,
  side: 1,
  commits: new Map(),
  lines: new Map(),
  names: new Map(),
  near: new Set(),
  nearLines: new Set(),
  indent: valueAt(view.indent),
});

/** What a newer browser tells about the zoom of the page around an element. */
interface Zoomed {
  /** All `zoom` values from the root down, multiplied. */
  currentCSSZoom?: number;
}

/** Reads how large a unit is on the page, without the zoom of the page around it. */
export function measure(scene: Scene): void {
  const { graph, sheet } = scene.parts;
  const { height } = scene.view;
  scene.unit = (sheet.offsetHeight || height) / height;
  scene.zoom = (sheet as Zoomed).currentCSSZoom ?? 1;
  scene.side = directionOf(graph);
}

/** Tells whether a height in the drawing is on the screen, or at most half a screen away. */
export type Sight = (y: number) => boolean;

/** Reads which part of the sheet is on the screen. */
export function readSight({ parts, unit, zoom }: Scene): Sight {
  const own = parts.sheet.getBoundingClientRect();
  const box = parts.graph.getBoundingClientRect();
  const top = Math.max(box.top, 0);
  const bottom = Math.min(box.bottom, innerHeight);
  if (bottom <= top) return () => false;
  const slack = (bottom - top) / 2;
  const from = (top - slack - own.top) / unit / zoom;
  const to = (bottom + slack - own.top) / unit / zoom;
  return (y) => y > from && y < to;
}

/** The name of a branch on the page, if it has one. */
export const nameOf = (scene: Scene, branch: string | undefined): MovingName | undefined =>
  branch === undefined ? undefined : scene.names.get(`name ${branch}`);

/** The branch whose name an element belongs to, if it is in one. */
export const branchAt = (element: Element | null | undefined): string | undefined =>
  element?.closest("[data-branches-name]")?.getAttribute("data-branches-name") ?? undefined;

/** The branch that a name or a fold button belongs to. */
export const branchOf = (key: string): string => key.slice("name ".length);

/** Writes a style only when it changes, because a write costs even when it says the same. */
export const writeStyle = (
  element: HTMLElement,
  name: "transform" | "opacity" | "visibility",
  value: string,
): void => {
  if (element.style[name] !== value) element.style[name] = value;
};
