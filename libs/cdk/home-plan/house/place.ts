import { clamp } from "../../gestures/index.tsx";
import { HOUSE_SIDE } from "../floors.ts";
import { smooth } from "../numbers.ts";
import { centerAt, cornersOf, placeTag, seenBeside } from "../placing.ts";
import { homeBounds, middleOf } from "../plan.ts";
import type { HomeStairs } from "../plan.ts";
import type { HouseLayers } from "./layers.ts";
import type { HouseParts, Marker } from "./parts.ts";
import { nearOf } from "./picture.ts";
import type { HousePicture } from "./picture.ts";

/** Two corners closer in height than this share of the width of a floor carry its name together. */
const SHARED = 0.22;
/** Pixels between a part that stays inside and the edge of the card. */
const EDGE = 8;

/** What the parts are placed by, besides the picture. */
interface PlaceInput {
  /** The parts that lie over the canvas. */
  readonly parts: HouseParts;
  /** The layers that markers come and go with. */
  readonly layers: HouseLayers;
  /** Whether the page is written from right to left. */
  readonly isRtl: boolean;
}

/** Numbers of one picture that several kinds of parts need. */
interface PlaceContext extends HousePicture, PlaceInput {
  /** How far the house stands up, 0 to 1. */
  readonly standing: number;
  /** How much of what belongs to a single floor is there: nothing once the floors are apart. */
  readonly together: number;
}

/** Puts all parts where the picture shows their places. */
export function placeParts(picture: HousePicture, input: PlaceInput): void {
  const context: PlaceContext = {
    ...picture,
    ...input,
    standing: clamp(picture.moment.stand, 0, 1),
    together: 1 - clamp(clamp(picture.apart, 0, 1) * 2.5, 0, 1),
  };
  picture.house.floors.forEach((_, i) => {
    placeTags(context, i);
    placeName(context, i);
  });
  placeDevices(context);
  for (const marker of input.parts.markers) placeMarker(context, marker);
  for (const stairs of picture.house.stairs) placeStairs(context, stairs);
}

/** Shows a part this much. One that is gone cannot be pressed either. */
function show(element: HTMLElement, opacity: number): void {
  element.style.opacity = String(opacity);
  element.style.visibility = opacity > 0 ? "" : "hidden";
}

/** Shows a part this much and puts its middle at a pixel. */
function put(element: HTMLElement, opacity: number, x: number, y: number): void {
  show(element, opacity);
  if (opacity > 0) centerAt(element, x, y);
}

/** Keeps a part of this half width between two edges. Without room for it, it stands in the middle. */
const keepBetween = (x: number, half: number, from: number, to: number): number =>
  to - from > 2 * half ? clamp(x, from + half, to - half) : (from + to) / 2;

/** How much of the parts of a floor is there: all of them only while that floor is looked at. */
const shareOfFloor = ({ poses }: HousePicture, level: number): number =>
  1 - clamp(Math.abs(poses[level]!.way) * 3.4, 0, 1);

/** Puts the names of the rooms of one floor in their places. */
function placeTags(context: PlaceContext, i: number): void {
  const { house, moment, parts, standing, together } = context;
  const { at } = house.painters[i]!;
  const { open, aside = 0 } = moment;
  const hasFloors = house.floors.length > 1;
  let near = 0;
  for (const share of Object.values(open)) near += clamp(share, 0, 1);
  if (!hasFloors) near = Math.min(1, near);
  for (const room of house.floors[i]!.rooms) {
    const tag = parts.named.tag.get(room.id);
    if (!tag) continue;
    const own = hasFloors || standing >= 0.5 ? 0 : clamp(open[room.id]!, 0, 1);
    const opacity = shareOfFloor(context, i) * together * seenBeside(near - own);
    show(tag, opacity);
    if (!opacity) continue;
    placeTag(tag, room, at, standing);
    tag.style.setProperty("--stand", String(Math.max(standing, aside)));
  }
}

/**
 * Puts the name of a floor at its lowest corner. Two corners that are nearly as low share it, so the name slides along the edge between
 * them when the house turns.
 */
function placeName({ house, moment, apart, parts, isRtl }: PlaceContext, i: number): void {
  const floor = house.floors[i]!;
  const name = floor.id === undefined ? undefined : parts.named["floor-tag"].get(floor.id);
  if (!name) return;
  const corners = cornersOf(house.painters[i]!.at, homeBounds(floor));
  const sides = corners.map(([x]) => x);
  const lowest = Math.max(...corners.map(([, y]) => y));
  const reach = Math.max(1, SHARED * (Math.max(...sides) - Math.min(...sides)));
  const shares = corners.map(([, y]) => Math.max(0, 1 - (lowest - y) / reach) ** 2);
  const middle =
    corners.reduce((sum, [x], n) => sum + x * shares[n]!, 0) / shares.reduce((sum, share) => sum + share, 0);
  const opacity = smooth((clamp(apart, 0, 1) - 0.45) / 0.5);
  const side = house.floors.length > 1 ? HOUSE_SIDE : 0;
  const [from, to] = isRtl ? [side, moment.width] : [0, moment.width - side];
  put(
    name,
    opacity,
    keepBetween(middle, parts.halfOf(name) + EDGE, from, to),
    lowest - 10 + (1 - opacity) * 7,
  );
}

/** Puts the buttons of all devices over the devices. */
function placeDevices({ house, parts, standing }: PlaceContext): void {
  for (const { id, at, height, level } of house.devices) {
    const mark = parts.named.device.get(id);
    if (mark) centerAt(mark, ...house.painters[level]!.at(...at, height * standing));
  }
}

/** Puts a marker in its place. It goes with its room, its layer and its floor. */
function placeMarker(
  context: PlaceContext,
  { element, at, height, level, room, layer, isInside }: Marker,
): void {
  const { house, moment, layers, parts, standing, together } = context;
  const { open, width } = moment;
  const [x, y] = house.painters[level]!.at(...at, height * standing);
  const others = room === undefined ? 0 : nearOf(house.floors[level]!, open) - clamp(open[room]!, 0, 1);
  const share = layer === undefined ? 1 : clamp(layers.runs[layer]?.share.get() ?? 0, 0, 1);
  const opacity = seenBeside(others) * share * shareOfFloor(context, level) * together;
  put(element, opacity, isInside ? keepBetween(x, parts.halfOf(element) + EDGE, 0, width) : x, y);
}

/** Puts the two buttons of a staircase on it, one for each end. Each is there only while the room at its end is open. */
function placeStairs(
  { house, moment, poses, parts, standing }: PlaceContext,
  { rooms, box, from }: HomeStairs,
): void {
  const lower = house.floors.findIndex(({ id }) => id === from);
  rooms.forEach((own, end) => {
    const level = lower + end;
    const button = parts.named.stairs.get(`${own} ${rooms[1 - end]}`);
    const painter = house.painters[level];
    if (!button || !painter) return;
    const isHere = 1 - clamp(Math.abs(poses[level]!.way) * 3, 0, 1);
    const opacity = smooth((moment.open[own]! - 0.5) / 0.45) * isHere;
    put(button, opacity, ...painter.at(...middleOf(box), 20 * standing));
    button.style.pointerEvents = opacity > 0.6 ? "" : "none";
  });
}
