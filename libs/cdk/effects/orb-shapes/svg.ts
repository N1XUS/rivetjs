// The lines of an SVG file, an icon or a bare path. The text is parsed in a document of its own that never runs or loads
// anything; only numbers get out of it, through attributes of a path that is measured and thrown away.
import type { OrbStroke, Point } from "./outline.ts";

const SVG = "http://www.w3.org/2000/svg";
const ATTRIBUTES: Record<string, readonly string[]> = {
  path: ["d"],
  circle: ["cx", "cy", "r"],
  ellipse: ["cx", "cy", "rx", "ry"],
  rect: ["x", "y", "width", "height", "rx", "ry"],
  line: ["x1", "y1", "x2", "y2"],
  polyline: ["points"],
  polygon: ["points"],
};
/** Parts that are not drawn where they stand. */
const UNSEEN = new Set([
  "defs",
  "clippath",
  "mask",
  "symbol",
  "marker",
  "pattern",
  "lineargradient",
  "radialgradient",
  "filter",
  "style",
  "script",
  "foreignobject",
]);
const MOST_LINES = 64;
const NUMBER = "([-+]?(?:\\d*\\.\\d+|\\d+\\.?)(?:e[-+]?\\d+)?)";
const START = new RegExp(`^m[\\s,]*${NUMBER}[\\s,]*${NUMBER}`, "i");

interface Paint {
  fill: string;
  stroke: string;
}

/** An attribute, or the same property in `style`. */
const look = (element: Element, name: string): string | undefined =>
  new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`, "i").exec(element.getAttribute("style") ?? "")?.[1]?.trim() ??
  element.getAttribute(name)?.trim() ??
  undefined;

function parse(text: string): Element | null {
  const source = /<svg[\s>]/i.test(text) ? text : `<svg xmlns="${SVG}">${text.includes("<") ? text : `<path d="${text.replace(/[^\w\s.,+-]/g, "")}"/>`}</svg>`;
  const parser = new DOMParser();
  const strict = parser.parseFromString(source, "image/svg+xml");
  if (!strict.querySelector("parsererror") && strict.documentElement.localName === "svg") return strict.documentElement;
  return parser.parseFromString(source, "text/html").querySelector("svg");
}

/** The strokes of `text`: a whole SVG, some of its elements, or the `d` of a path. Empty when there is nothing to draw. */
export function svgStrokes(text: string): OrbStroke[] {
  const root = parse(text.trim());
  if (!root) return [];
  const strokes: OrbStroke[] = [];
  // Lengths are only measured in a document.
  const desk = document.createElementNS(SVG, "svg");
  desk.style.cssText = "position:absolute;width:0;height:0;visibility:hidden";
  desk.setAttribute("aria-hidden", "true");
  document.body.append(desk);

  const measure = (tag: string, attributes: readonly (readonly [string, string])[], matrix: DOMMatrix, isClosed: boolean): Point[] | undefined => {
    const element = document.createElementNS(SVG, tag) as unknown as SVGGeometryElement;
    for (const [name, value] of attributes) element.setAttribute(name, value);
    desk.append(element);
    const length = element.getTotalLength();
    if (!length || strokes.length >= MOST_LINES) return undefined;
    // Many enough for a small icon and for a logo of a thousand units.
    const count = Math.min(160, Math.max(48, Math.round(length * 2)));
    const own = Array.from({ length: count + 1 }, (_, i): Point => {
      const { x, y } = element.getPointAtLength((length * i) / count);
      return [x, y];
    });
    const last = own.at(-1)!;
    const isShut = isClosed || Math.hypot(own[0]![0] - last[0], own[0]![1] - last[1]) < length * 0.03;
    const points = own.map(([x, y]): Point => [matrix.a * x + matrix.c * y + matrix.e, matrix.b * x + matrix.d * y + matrix.f]);
    if (isShut) points.pop();
    strokes.push({ points, isClosed: isShut });
    return own;
  };

  /** One path can hold several lines, and a relative one starts where the last one ended. */
  const measurePath = (d: string, matrix: DOMMatrix): void => {
    let pen: Point = [0, 0];
    for (const part of d.match(/m[^m]*/gi) ?? []) {
      const start = START.exec(part);
      if (!start) continue;
      const isRelative = part[0] === "m";
      const from: Point = [Number(start[1]) + (isRelative ? pen[0] : 0), Number(start[2]) + (isRelative ? pen[1] : 0)];
      const rest = part.slice(start[0].length);
      const isClosed = /z\s*$/i.test(rest);
      // Numbers right after a move are lines.
      const line = /^[\s,]*[-+.\d]/.test(rest) ? (isRelative ? "l" : "L") : "";
      const points = measure("path", [["d", `M${from}${line}${rest}`]], matrix, isClosed);
      pen = isClosed || !points ? from : points.at(-1)!;
    }
  };

  const transformOf = (element: Element, matrix: DOMMatrix): DOMMatrix => {
    const text = element.getAttribute("transform");
    if (!text) return matrix;
    const group = document.createElementNS(SVG, "g");
    group.setAttribute("transform", text);
    const own = group.transform.baseVal.consolidate()?.matrix;
    return own ? matrix.multiply(new DOMMatrix([own.a, own.b, own.c, own.d, own.e, own.f])) : matrix;
  };

  const walk = (element: Element, parent: DOMMatrix, paint: Paint, depth: number): void => {
    const tag = element.localName.toLowerCase();
    if (
      depth > 24 ||
      strokes.length >= MOST_LINES ||
      look(element, "display") === "none" ||
      look(element, "visibility") === "hidden" ||
      look(element, "opacity") === "0"
    )
      return;
    const own: Paint = { fill: look(element, "fill") ?? paint.fill, stroke: look(element, "stroke") ?? paint.stroke };
    const matrix = transformOf(element, parent);
    const attributes = ATTRIBUTES[tag];
    if (attributes) {
      // Icon sets add an invisible square around the picture.
      if (own.fill === "none" && own.stroke === "none") return;
      if (tag === "path") return measurePath(element.getAttribute("d") ?? "", matrix);
      const values = attributes.flatMap((name) => (element.hasAttribute(name) ? [[name, element.getAttribute(name)!] as const] : []));
      return void measure(tag, values, matrix, tag !== "line" && tag !== "polyline");
    }
    if (tag === "use") {
      const id = (element.getAttribute("href") ?? element.getAttribute("xlink:href") ?? "").replace(/^#/, "");
      const target = id ? [...element.ownerDocument.querySelectorAll("[id]")].find((each) => each.id === id) : undefined;
      if (!target || target.contains(element)) return;
      const place = matrix.translate(Number(element.getAttribute("x") ?? 0) || 0, Number(element.getAttribute("y") ?? 0) || 0);
      if (target.localName.toLowerCase() !== "symbol") return walk(target, place, own, depth + 1);
      for (const child of target.children) walk(child, place, own, depth + 1);
      return;
    }
    if (UNSEEN.has(tag)) return;
    for (const child of element.children) walk(child, matrix, own, depth + 1);
  };

  try {
    walk(root, new DOMMatrix(), { fill: "black", stroke: "none" }, 0);
  } finally {
    desk.remove();
  }
  return strokes;
}
