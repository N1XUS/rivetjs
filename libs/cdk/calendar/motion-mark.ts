// The mark of the chosen day on its way to another day. The numbers stand still. Two things travel, by a transform: the mark itself, an empty
// copy of the chosen day, and over it a window of the same outline on a second copy of the days in the look of a chosen one, pushed back by
// the same way. So a number is light exactly where the mark covers it. Copies are the elements themselves inside empty copies of the row
// and the cell around them: whatever the styles hang on, it is there. They exist while the mark moves. The days it leaves and goes to carry
// `data-mark-away` instead of `data-selected` until then: they look as a day of this calendar looks that is not chosen, whatever that is.
// `aria-selected` around them says the truth all the time.
import { pairValue, type PairValue } from "../gestures/index.tsx";
import { boxIn, scaleOf, type Box } from "./motion-box.ts";

/** Critically damped, looks finished after 200 ms. */
const PACE = { stiffness: 784, damping: 56 };
const POP = { duration: 160, easing: "cubic-bezier(.2, 0, 0, 1)" };
/** What a day says about itself besides being chosen. */
const OWN = ["id", "data-date", "data-rk", "data-today", "data-hovered", "data-pressed", "data-focused", "data-focus-visible", "data-mark-away", "tabindex"];

interface Flight {
  body: HTMLElement;
  /** What is put into the body. */
  parts: HTMLElement[];
  look: HTMLElement;
  lens: HTMLElement;
  sheet: HTMLElement;
}

interface Mark extends Flight {
  copies: Set<HTMLElement>;
  spot: PairValue;
  to: HTMLElement;
}

const tidy = (element: HTMLElement): void => {
  if (!element.getAttribute("style")) element.removeAttribute("style");
};
const strip = (element: Element): void => {
  for (const name of OWN) element.removeAttribute(name);
};
const seatOf = ({ x, y, width, height }: Box): string =>
  `position:absolute;box-sizing:border-box;left:${x}px;top:${y}px;right:auto;bottom:auto;width:${width}px;height:${height}px;margin:0;transition:none;transform:none;scale:none;`;
const PLAIN = "background:none;border-color:transparent;box-shadow:none;outline:0;";

/** A chosen day without anything that names it, in empty copies of what is around it. Those have no box of their own. */
function copyOf(body: HTMLElement, cell: HTMLElement, box: Box, isDeep: boolean): [top: HTMLElement, copy: HTMLElement] {
  const copy = cell.cloneNode(isDeep) as HTMLElement;
  strip(copy);
  copy.removeAttribute("data-outside-month");
  for (const element of copy.querySelectorAll("[id]")) element.removeAttribute("id");
  copy.dataset.selected = "true";
  copy.style.cssText += `;${seatOf(box)}${isDeep ? PLAIN : ""}`;
  let top = copy;
  for (let around = cell.parentElement; around && around !== body; around = around.parentElement) {
    const shell = around.cloneNode(false) as HTMLElement;
    strip(shell);
    // A day that is not chosen has no such attribute.
    if (around.matches("td, [role=gridcell]")) shell.setAttribute("aria-selected", "true");
    shell.style.setProperty("display", "contents", "important");
    shell.append(top);
    top = shell;
  }
  return [top, copy];
}

export interface DayMark {
  move(from: HTMLElement, to: HTMLElement): void;
  pop(cell: HTMLElement, isIn: boolean): void;
  /** Everything is where it belongs, at once. */
  end(): void;
}

export function dayMark(): DayMark {
  let mark: Mark | undefined;
  /** Days without their mark, and the inline `transition` they had. */
  const away = new Map<HTMLElement, string>();
  const pops = new Map<HTMLElement, () => void>();

  /** Bodies that hold a window, how many, and the position they had. */
  const seats = new Map<HTMLElement, { count: number; position: string }>();

  /** The body becomes the box its days are measured in. Before anything is measured. */
  const seat = (body: HTMLElement): void => {
    const known = seats.get(body);
    if (known) return void known.count++;
    seats.set(body, { count: 1, position: body.style.position });
    if (getComputedStyle(body).position === "static") body.style.position = "relative";
  };
  const leave = (body: HTMLElement): void => {
    const known = seats.get(body);
    if (!known || --known.count) return;
    seats.delete(body);
    body.style.position = known.position;
    tidy(body);
  };
  const hide = (cell: HTMLElement): void => {
    if (!away.has(cell)) away.set(cell, cell.style.transition);
    // At once: the travelling mark stands there.
    cell.style.transition = "none";
    cell.setAttribute("data-mark-away", "");
    cell.removeAttribute("data-selected");
  };
  /** The day shows its own mark again, without fading it in. */
  const show = (cell: HTMLElement): void => {
    const transition = away.get(cell);
    if (transition === undefined) return;
    away.delete(cell);
    cell.removeAttribute("data-mark-away");
    if (cell.closest("[aria-selected]")?.getAttribute("aria-selected") === "true") cell.setAttribute("data-selected", "true");
    if (cell.isConnected) void getComputedStyle(cell).backgroundColor;
    cell.style.transition = transition;
    tidy(cell);
  };
  /** The mark on a day, and the window over it. */
  const launch = (body: HTMLElement, cell: HTMLElement, box: Box): Flight => {
    const [top, look] = copyOf(body, cell, { ...box, x: 0, y: 0 }, false);
    const lens = body.ownerDocument.createElement("div");
    lens.style.cssText = `${seatOf({ ...box, x: 0, y: 0 })}overflow:hidden`;
    const sheet = body.ownerDocument.createElement("div");
    sheet.style.cssText = "position:absolute;left:0;top:0";
    lens.append(sheet);
    const parts = [top, lens];
    for (const part of parts) {
      part.setAttribute("aria-hidden", "true");
      part.inert = true;
    }
    body.append(...parts);
    const { borderRadius, clipPath } = getComputedStyle(look);
    Object.assign(lens.style, { borderRadius, clipPath });
    return { body, parts, look, lens, sheet };
  };
  const land = (): void => {
    if (!mark) return;
    const { body, parts, spot } = mark;
    mark = undefined;
    spot.stop();
    for (const cell of [...away.keys()]) if (!pops.has(cell)) show(cell);
    for (const part of parts) part.remove();
    leave(body);
  };

  return {
    move(from, to) {
      const body = to.closest("tbody, [role=rowgroup]") as HTMLElement;
      if (mark && (mark.body !== body || !mark.lens.isConnected)) land();
      if (!mark) seat(body);
      const scale = scaleOf(body);
      const target = boxIn(body, to, scale);
      if (!mark) {
        const start = boxIn(body, from, scale);
        const flight = launch(body, to, target);
        const { look, lens, sheet } = flight;
        const spot = pairValue([start.x, start.y], {
          pose: (x, y) => [
            [look, { transform: `translate(${x}px, ${y}px)` }],
            [lens, { transform: `translate(${x}px, ${y}px)` }],
            [sheet, { transform: `translate(${-x}px, ${-y}px)` }],
          ],
          precision: () => 1,
        });
        mark = { ...flight, copies: new Set(), spot, to };
      }
      const { sheet, copies, spot } = mark;
      mark.to = to;
      // Every day the way can touch.
      const [x, y] = spot.get();
      const { width, height } = target;
      const isOnWay = (place: Box): boolean =>
        place.x + width > Math.min(x, target.x) - 1 &&
        place.x < Math.max(x, target.x) + width + 1 &&
        place.y + height > Math.min(y, target.y) - 1 &&
        place.y < Math.max(y, target.y) + height + 1;
      for (const cell of body.querySelectorAll<HTMLElement>("[data-date]")) {
        if (copies.has(cell)) continue;
        const place = boxIn(body, cell, scale);
        if (!isOnWay(place)) continue;
        copies.add(cell);
        sheet.append(copyOf(body, cell, place, true)[0]);
      }
      for (const cell of [...away.keys()]) if (cell !== from && cell !== to && !pops.has(cell)) show(cell);
      hide(from);
      hide(to);
      spot.to([target.x, target.y], { ...PACE, onRest: land });
    },
    pop(cell, isIn) {
      pops.get(cell)?.();
      const body = cell.closest("tbody, [role=rowgroup]") as HTMLElement;
      seat(body);
      const place = boxIn(body, cell);
      const { parts, look, lens, sheet } = launch(body, cell, place);
      sheet.append(copyOf(body, cell, { ...place, x: 0, y: 0 }, true)[0]);
      hide(cell);
      const at = `translate(${place.x}px, ${place.y}px)`;
      const small = { transform: `${at} scale(.4)`, opacity: 0 };
      const whole = { transform: `${at} scale(1)`, opacity: 1 };
      const animations = [look, lens].map((part) => part.animate(isIn ? [small, whole] : [whole, small], { ...POP, fill: "both" }));
      const done = (): void => {
        if (!pops.delete(cell)) return;
        show(cell);
        for (const animation of animations) animation.cancel();
        for (const part of parts) part.remove();
        leave(body);
      };
      pops.set(cell, done);
      animations[0]!.onfinish = done;
    },
    end() {
      land();
      for (const done of [...pops.values()]) done();
      for (const cell of [...away.keys()]) show(cell);
    },
  };
}
