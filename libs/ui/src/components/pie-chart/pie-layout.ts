import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { colorOf, defaultFormat, pct } from "../chart/chart.tsx";
import { polar, sectorPath, splitAngles } from "../chart/polar-math.ts";
import type { Sector } from "../chart/polar-math.ts";

import type { PieChartProps, PieRing, PieSegment } from "./pie-chart.tsx";

/** Radius of the whole pie in a drawing of 100 by 100: with names around it, and without. */
const EDGE = { labeled: 38, plain: 48 };
/** The largest hole, as a share of the radius: some ring always stays. */
const LARGEST_HOLE = 0.95;
/** Room between two rings inside each other. */
const RING_GAP = 1;
/** Where the tooltip of a slice without a hole stands, as a share of the radius. */
const SLICE_TIP = 0.62;
/** From here to the right a tooltip opens to the left, where it has more room. */
const TOOLTIP_TURNS_AT = 60;
/** Length of the line from a slice to its label. */
const LEADER = 5;
/** How far a label stands from the edge of the pie. */
const LABEL_GAP = 8;

/** One slice of the pie, ready to be drawn. */
interface DrawnSegment {
  /** Path of the slice, or of its part of a ring. */
  path: string;
  /** CSS color of the slice and its swatch. */
  color: string;
  /** Name of the slice, in the legend and the tooltip. */
  label: string;
  /** The value, formatted for people. */
  value: string;
  /** Share of its ring in whole percent. */
  share: string;
  /** Name, value and share in one line, for screen readers. */
  name: string;
  /** Middle of the slice, where its tooltip opens to the side with more room. */
  anchor: {
    /** Distance from the left edge of the plot. */
    left: string;
    /** Distance from the top edge of the plot. */
    top: string;
    /** Edge of the tooltip that stands at the point. */
    side: "start" | "end";
  };
  /** Label beside the slice. Only the outermost ring has them. */
  outside: OutsideLabel | undefined;
  /** Title of the tooltip: the name of the ring, else of the slice. */
  title: string;
  /** Tooltip of the app, in place of ours. */
  custom: JSX.Element | undefined;
}

/** A label outside of the pie with the line that leads to it. */
interface OutsideLabel {
  /** The words of the label: a share, a value or a name. */
  text: string;
  /** Path of the line between slice and label. */
  leader: string;
  /** Distance from the left edge of the plot. */
  left: string;
  /** Distance from the top edge of the plot. */
  top: string;
  /** Edge of the label that stands at the line. */
  align: "start" | "end";
}

/** All that a pie chart draws, as plain texts and numbers. */
interface PieLayout {
  /** The slices of all rings, from the outside in. */
  segments: DrawnSegment[];
  /** The slices of the outermost ring, which the legend lists. */
  legend: DrawnSegment[];
  /** Whether there is room for content in the middle. */
  hasHole: boolean;
  /** Sum of the outermost ring, for the middle of a donut. */
  total: number;
}

/** The props that decide what is drawn, without those for the look around it. */
type PieData = Pick<
  PieChartProps,
  | "data"
  | "rings"
  | "innerRadius"
  | "paddingAngle"
  | "startAngle"
  | "endAngle"
  | "labels"
  | "valueFormatter"
  | "tooltip"
  | "showTooltip"
>;

/** One ring with its place between the edge of the pie and the hole. */
interface PlacedRing {
  /** The slices of the ring and its name. */
  ring: PieRing;
  /** Radius of the outer edge. */
  outer: number;
  /** Radius of the inner edge, 0 for a pie without a hole. */
  inner: number;
  /** Whether the slices of this ring have labels beside the pie. */
  hasLabels: boolean;
}

/** Works out everything that a pie chart draws. */
export function layoutPie(props: PieData): PieLayout {
  const rings = props.rings ?? [{ data: props.data ?? [] }];
  const edge = props.labels ? EDGE.labeled : EDGE.plain;
  const hole = Math.max(0, Math.min(LARGEST_HOLE, props.innerRadius ?? 0)) * edge;
  const band = (edge - hole) / Math.max(1, rings.length);
  // The palette goes on from ring to ring.
  let color = 0;
  const drawn = rings.map((ring, i) => {
    const outer = edge - i * band;
    const gap = i < rings.length - 1 ? RING_GAP : 0;
    const inner = Math.max(0, outer - band + gap);
    const firstColor = color;
    color += ring.data.length;
    return segmentsOf({ ring, outer, inner, hasLabels: !!props.labels && i === 0 }, firstColor, props);
  });
  return {
    segments: drawn.flat(),
    legend: drawn[0] ?? [],
    hasHole: hole > 0,
    total: totalOf(rings[0]?.data ?? []),
  };
}

/** Adds up the slices of a ring. A negative one counts as 0. */
const totalOf = (data: PieSegment[]): number => data.reduce((sum, part) => sum + Math.max(0, part.value), 0);

/** Cuts one ring into its slices, each beginning where the one before ends. */
function segmentsOf(place: PlacedRing, firstColor: number, props: PieData): DrawnSegment[] {
  const { ring, outer, inner } = place;
  const format = props.valueFormatter ?? defaultFormat;
  const total = totalOf(ring.data);
  const sectors = splitAngles(
    ring.data.map((part) => part.value),
    props.startAngle ?? 90,
    props.endAngle ?? -270,
    props.paddingAngle ?? 0,
  );
  return ring.data.map((part, i) => {
    const sector = sectors[i]!;
    const { label } = part;
    const color = colorOf(part, firstColor + i);
    const value = format(part.value);
    const share = `${total ? Math.round((Math.max(0, part.value) / total) * 100) : 0}%`;
    const title = ring.label ?? label;
    const item = { key: part.key ?? label, name: label, value: part.value, formatted: value, color };
    return {
      path: sectorPath(outer, inner, sector.a0, sector.a1),
      color,
      label,
      value,
      share,
      name: `${ring.label ? `${ring.label}, ` : ""}${label}: ${value} (${share})`,
      anchor: anchorOf(place, sector),
      outside: place.hasLabels
        ? outsideLabelOf(outer, sector, wordsOf(props.labels, { label, value, share }))
        : undefined,
      title,
      custom:
        props.showTooltip === false ? undefined : props.tooltip?.({ index: i, label: title, items: [item] }),
    };
  });
}

/** Finds the middle of a slice, where its tooltip hangs. In a full pie it is nearer to the edge than to the middle. */
function anchorOf({ outer, inner }: PlacedRing, { mid }: Sector): DrawnSegment["anchor"] {
  const point = polar(inner > 0 ? (outer + inner) / 2 : outer * SLICE_TIP, mid);
  return { left: pct(point.x), top: pct(point.y), side: point.x > TOOLTIP_TURNS_AT ? "start" : "end" };
}

/** Picks the words of a label: the value or name of a slice, else its share. */
function wordsOf(
  kind: PieChartProps["labels"],
  { label, value, share }: Pick<DrawnSegment, "label" | "value" | "share">,
): string {
  if (kind === "value") return value;
  return kind === "name" ? label : share;
}

/** Places a label beside its slice and draws the line to it. */
function outsideLabelOf(outer: number, { mid }: Sector, text: string): OutsideLabel {
  const edge = polar(outer, mid);
  const end = polar(outer + LEADER, mid);
  const place = polar(outer + LABEL_GAP, mid);
  return {
    text,
    leader: `M${edge.x.toFixed(2)} ${edge.y.toFixed(2)} L${end.x.toFixed(2)} ${end.y.toFixed(2)}`,
    left: pct(place.x),
    top: pct(place.y),
    align: Math.cos((mid * Math.PI) / 180) >= 0 ? "start" : "end",
  };
}
