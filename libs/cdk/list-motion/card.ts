// The card around a list: its edges follow the rows. The card itself keeps its place and size, and stops drawing its own colour, border and
// shadow for a moment. Two still boxes that cut do that instead: the upper one holds a skin with the upper edge, the lower one a skin with
// the lower edge, and each skin slides in its box. Transforms only, so Safari moves them while the page's script is busy.
import type { Flight, Player } from "./flight.ts";
import { dress, makeRoom, rectOf, touches, windowHeight, type SetStyle } from "./page.ts";

/** What a card is drawn with, read from the card and given to its skins. */
const LOOK = ["background", "borderTop", "borderRight", "borderBottom", "borderLeft", "borderImage", "borderRadius", "boxShadow", "backdropFilter"] as const;

const isClear = (colour: string): boolean => colour === "transparent" || /^rgba\(.*, 0\)$|\/ 0\)$/.test(colour);

/** Whether an element is something for the eye, and not only a box of the layout. */
function isDrawn(element: HTMLElement): boolean {
  const style = getComputedStyle(element);
  return (
    !isClear(style.backgroundColor) ||
    style.backgroundImage !== "none" ||
    style.boxShadow !== "none" ||
    (parseFloat(style.borderBottomWidth) > 0 && !isClear(style.borderBottomColor)) ||
    (!!style.backdropFilter && style.backdropFilter !== "none")
  );
}

/** The boxes around the rows that can be seen, the inner one first: their edges have to go with the rows. */
export function cardsOf(rows: HTMLElement | null): HTMLElement[] {
  const cards: HTMLElement[] = [];
  // What a `<tbody>` is given is not drawn.
  for (
    let box = rows?.localName === "tbody" ? rows.parentElement : rows;
    box && box !== document.body && box !== document.documentElement;
    box = box.parentElement
  )
    if (isDrawn(box)) cards.push(box);
  return cards;
}

/** Laid over the page with nothing below it that would come up when it gets smaller. */
function isAfloat(card: HTMLElement): boolean {
  for (let box: HTMLElement | null = card; box && box !== document.body; box = box.parentElement) {
    if (/absolute|fixed/.test(getComputedStyle(box).position)) return true;
    const { bottom } = rectOf(box);
    for (let next = box.nextElementSibling; next; next = next.nextElementSibling) {
      const rect = rectOf(next);
      if (rect.height && rect.top >= bottom - 0.5) return false;
    }
  }
  return false;
}

export interface Hold {
  /** The cards whose edges move, the inner one first. */
  cards: readonly HTMLElement[];
  rows: HTMLElement;
  /** The box the rows scroll in. */
  scroller: HTMLElement | null;
  /** How much of the card's height is gone. */
  hold: number;
  /** What the scroll box (or the card) was high before. */
  scrollerHeight: number;
  /** No other list of the page changes at the same time. */
  isAlone: boolean;
  style: SetStyle;
}

export interface Held {
  box: HTMLElement;
  by: number;
}

/**
 * A card that gets smaller keeps the room it had until the rows have left it: nothing is cut off and nothing on the page moves twice. One
 * that floats over the page, or stands in the middle of something, has no neighbours that would come up: there it is enough not to cut.
 */
export function holdRoom({ cards, rows, scroller, hold, scrollerHeight, isAlone, style }: Hold): Held | undefined {
  const card = cards[0]!;
  const holder = scroller && card.contains(scroller) && scroller.offsetHeight < scrollerHeight - 0.5 ? scroller : card;
  let isFloating = !isAlone || isAfloat(card);
  if (!isFloating) {
    const { top } = rectOf(card);
    const before = holder.style.paddingBottom;
    const wanted = `${parseFloat(getComputedStyle(holder).paddingBottom) + hold}px`;
    dress(holder, { paddingBottom: wanted });
    isFloating = Math.abs(rectOf(card).top - top) > 0.5;
    holder.style.paddingBottom = before;
    if (!holder.getAttribute("style")) holder.removeAttribute("style");
    if (!isFloating) style(holder, "padding-bottom", wanted);
  }
  const end = isFloating ? cards.at(-1)!.parentElement : holder;
  for (let box: HTMLElement | null = rows; box && box !== end; box = box.parentElement)
    if (getComputedStyle(box).overflowY !== "visible") style(box, "overflow", "visible");
  return isFloating ? undefined : { box: holder, by: hold };
}

export interface CardMotion {
  card: HTMLElement;
  /** The rows, for the card they stand in: what is around that one goes its own way (`follow.ts`). */
  inner: HTMLElement | undefined;
  rows: HTMLElement;
  /** Where the rows begin in the window: the flights count from there. */
  origin: number;
  upper: Flight | undefined;
  lower: Flight | undefined;
  /** The lower edge never goes below it: the card has reached its largest height and scrolls. */
  floor: number;
  /** The box that keeps its old height meanwhile: what stands below it is pushed down that far already. */
  held: Held | undefined;
  player: Player;
  style: SetStyle;
  undo: (() => void)[];
}

/** How far a shadow reaches out of its box, at most. */
const reachOf = (shadow: string): number =>
  shadow === "none"
    ? 0
    : Math.max(...shadow.split(/,(?![^(]*\))/).map((one) => (one.match(/-?[\d.]+px/g) ?? []).reduce((sum, value) => sum + Math.abs(parseFloat(value)), 0)));

const down = (y: number): Keyframe => ({ transform: `translateY(${y.toFixed(2)}px)` });

/** Whether the list scrolls inside the card: what stands below it does not follow the rows. */
export const isWithin = (scroller: HTMLElement | null | undefined, card: HTMLElement): boolean => !!scroller && scroller !== card && card.contains(scroller);

/** What stands in the card before and after the rows goes with its edges. What stands beside them stays. */
export function moveAround({ card, inner, origin, upper, lower, floor, held, player }: Omit<CardMotion, "rows" | "style" | "undo">): void {
  if (!inner || card === inner) return;
  const body = rectOf(inner);
  const view = { top: 0, bottom: windowHeight() };
  const ahead: HTMLElement[] = [];
  const behind: HTMLElement[] = [];
  for (let box: HTMLElement = inner; box !== card; box = box.parentElement!)
    for (const other of box.parentElement!.children) {
      if (other === box || !(other instanceof HTMLElement) || other.matches("[data-list-leaving], [data-list-ground]")) continue;
      const place = rectOf(other);
      if (!place.height) continue;
      const isAhead = upper && place.bottom <= body.top + 0.5;
      const flight = isAhead ? upper : lower && place.top >= body.bottom - 0.5 ? lower : undefined;
      // Seen before or after, or it is just there.
      if (!flight || ![0, flight.at[0] - flight.to[0]].some((by) => touches(view, place.top + by, place.height))) continue;
      (isAhead ? ahead : behind).push(other);
    }
  const top = rectOf(card).top - origin;
  if (upper) player.start(ahead, upper, ([y]) => down(y - top));
  if (!lower) return;
  const isPushed = (element: HTMLElement): boolean => !!held?.by && !held.box.contains(element);
  const rest = Math.min(floor, lower.to[0]);
  for (const by of held?.by ? [0, held.by] : [0])
    player.start(
      behind.filter((element) => isPushed(element) === by > 0),
      lower,
      ([y]) => down(Math.min(floor, y) - rest - by),
    );
}

export function moveCard({ rows, style, undo, ...around }: CardMotion): void {
  const { card, origin, upper, lower, floor, held, player } = around;
  const rect = rectOf(card);
  const edges = { top: rect.top - origin, bottom: rect.bottom - origin - (held?.by ?? 0) };
  const low = (y: number): number => Math.min(floor, y);
  moveAround(around);

  const look = getComputedStyle(card);
  if (!isDrawn(card)) return;
  const reach = reachOf(look.boxShadow);
  const isOut =
    card === rows ||
    !(
      look.overflowY === "visible" ||
      (/clip|hidden/.test(look.overflowY) && !reach && !parseFloat(look.borderTopWidth) && !parseFloat(look.borderBottomWidth))
    );
  const plate = document.createElement("div");
  plate.setAttribute("data-list-ground", "");
  plate.setAttribute("aria-hidden", "true");
  dress(plate, {
    position: look.position === "fixed" && isOut ? "fixed" : "absolute",
    left: "0px",
    top: "0px",
    width: "0px",
    height: "0px",
    margin: "0px",
    pointerEvents: "none",
    zIndex: isOut ? look.zIndex : "-2",
  });

  const tops = upper ? [upper.at[0], upper.to[0]] : [edges.top];
  const bottoms = lower ? [low(lower.at[0]), low(lower.to[0])] : [edges.bottom];
  const highest = Math.min(...tops);
  const lowest = Math.max(...bottoms);
  const least = Math.min(...bottoms) - Math.max(...tops);
  if (least <= 0) return;
  // The boxes meet where neither of them shows a corner. A card that is smaller than its corners at one end has them smaller all the way.
  const px = (corner: string): number => parseFloat(corner.split(" ").at(-1)!) || 0;
  const round = [
    Math.max(px(look.borderTopLeftRadius), px(look.borderTopRightRadius)),
    Math.max(px(look.borderBottomLeftRadius), px(look.borderBottomRightRadius)),
  ];
  const fit = Math.min(1, least / Math.max(1, round[0]! + round[1]!));
  const middle = Math.max(...tops) + (least * (round[0]! + 1)) / (round[0]! + round[1]! + 2);
  const height = lowest - highest;
  const halves = [
    {
      from: highest - reach,
      to: middle,
      place: { top: `${(upper ? upper.to[0] : edges.top) - highest + reach}px` },
      flight: upper,
      pose: ([y]: Flight["at"]) => down(y - upper!.to[0]),
    },
    {
      from: middle,
      to: lowest + reach,
      place: { bottom: `${lowest + reach - (lower ? low(lower.to[0]) : edges.bottom)}px` },
      flight: lower,
      pose: ([y]: Flight["at"]) => down(low(y) - low(lower!.to[0])),
    },
  ].map(({ from, to, place, flight, pose }) => {
    const cut = document.createElement("div");
    const skin = document.createElement("div");
    dress(cut, { position: "absolute", overflow: "hidden", height: `${to - from}px`, width: `${rect.width + 2 * reach}px` });
    dress(skin, Object.fromEntries(LOOK.map((name) => [name, look[name]])));
    if (fit < 1)
      for (const corner of ["TopLeft", "TopRight", "BottomRight", "BottomLeft"] as const)
        dress(skin, { [`border${corner}Radius`]: `${px(look[`border${corner}Radius`]) * fit}px` });
    dress(skin, { position: "absolute", boxSizing: "border-box", left: `${reach}px`, width: `${rect.width}px`, height: `${height}px`, ...place });
    cut.append(skin);
    plate.append(cut);
    return { from, cut, skin, flight, pose };
  });

  if (isOut) {
    if (look.position === "static") style(card, "position", "relative");
    card.before(plate);
    // Rules for neighbours (`:first-child`, space between) may see the new one: then the card stays as it is.
    const now = rectOf(card);
    if (Math.abs(now.top - rect.top) > 0.1 || Math.abs(now.left - rect.left) > 0.1) return plate.remove();
  } else {
    makeRoom(card, style);
    card.append(plate);
  }
  undo.push(() => plate.remove());
  const at = rectOf(plate);
  for (const { from, cut } of halves) dress(cut, { left: `${rect.left - reach - at.left}px`, top: `${origin + from - at.top}px` });
  for (const { skin, flight, pose } of halves) if (flight) player.start([skin], flight, pose);

  // The card draws nothing itself now. A transition of its own must neither fade that out nor in again.
  const hasTransition = look.transitionDuration.split(",").some((time) => parseFloat(time) > 0);
  if (hasTransition) {
    style(card, "transition", "none");
    undo.push(() => void getComputedStyle(card).backgroundColor);
  }
  style(card, "background", "none");
  style(card, "border-color", "transparent");
  style(card, "border-image", "none");
  style(card, "box-shadow", "none");
  style(card, "backdrop-filter", "none");
}
