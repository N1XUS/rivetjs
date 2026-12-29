import { clamp } from "../gestures/index.tsx";
import type { HoldPoint } from "./types.ts";

/** What lifted element and menu keep from the edges of the screen. */
export const MARGIN = 16;
/** Between the lifted element and the menu. */
const GAP = 12;
/** How many pixels the longer side of the lifted element gets longer. */
const GROWTH = 54;
/** How large the lifted element gets at most, a small icon for example. */
const MOST = 1.6;
/** How small a very large element gets at most. */
const LEAST = 0.2;
/** Nearer to the middle of the screen than this, the menu is centred under its element. */
const CENTRED = 40;

/** A place in the window with a size, as a share of the size on the page. */
export interface Place extends HoldPoint {
  /** `1` is as large as the element is on the page. */
  scale: number;
}

/** What has to be known to place a lifted element with its menu. All in pixels. */
export interface MenuRoom {
  /** Where the element is on the page now. */
  start: Place;
  /** Width of the element on the page, not scaled. */
  width: number;
  /** Height of the element on the page, not scaled. */
  height: number;
  /** Width of the menu when it is open. */
  menuWidth: number;
  /** Height of the menu when it is open. */
  menuHeight: number;
  /** Width of the window, without its scrollbar. */
  screenWidth: number;
  /** Height of the window that people see. */
  screenHeight: number;
}

/** Where everything stands while the menu is open. */
export interface MenuPlaces {
  /** The place and size of the lifted element. */
  end: Place;
  /** Left edge of the menu, in the window. */
  left: number;
  /** Top edge of the menu, in the window. */
  top: number;
  /** The menu stands above its element, because there is no room below. */
  isAbove: boolean;
  /** Where the menu grows from, as a share of its width: the middle of its element. */
  originX: number;
}

/** Places the lifted element near its old place, larger, with the menu below or above it. */
export function placeMenu(room: MenuRoom): MenuPlaces {
  const { start, menuWidth, menuHeight, screenWidth, screenHeight } = room;
  const scale = scaleFor(room);
  const width = room.width * scale;
  const height = room.height * scale;
  const centre = start.x + (room.width * start.scale) / 2;
  const x = clamp(centre - width / 2, MARGIN, screenWidth - MARGIN - width);

  const wanted = Math.max(MARGIN, start.y + (room.height * start.scale - height) / 2);
  const lowest = screenHeight - MARGIN - height;
  const drop = GAP + menuHeight;
  // Below, or above when only that has room. If neither has, everything moves up.
  const isBelowTooLow = wanted + height + drop > screenHeight - MARGIN;
  const isAbove = isBelowTooLow && Math.min(wanted, lowest) - drop >= MARGIN;
  const y = isAbove ? Math.min(wanted, lowest) : Math.max(MARGIN, Math.min(wanted, lowest - drop));

  const middle = x + width / 2;
  const left = clamp(menuLeft(x, width, room), MARGIN, screenWidth - MARGIN - menuWidth);
  return {
    end: { x, y, scale },
    left,
    top: isAbove ? y - drop : y + height + GAP,
    isAbove,
    originX: clamp(((middle - left) / menuWidth) * 100, 20, 80),
  };
}

/** How large the element gets: larger, unless the screen has no room for it and its menu. */
const scaleFor = ({ width, height, menuHeight, screenWidth, screenHeight }: MenuRoom): number => {
  const growth = 1 + GROWTH / Math.max(width, height);
  const widest = (screenWidth - 2 * MARGIN) / width;
  const highest = (screenHeight - 2 * MARGIN - GAP - menuHeight) / height;
  return Math.max(LEAST, Math.min(MOST, growth, widest, highest));
};

/** The menu is centred in the middle of the screen, and starts at the outer side of its element elsewhere. */
const menuLeft = (x: number, width: number, { menuWidth, screenWidth }: MenuRoom): number => {
  const middle = x + width / 2;
  const off = middle - screenWidth / 2;
  if (Math.abs(off) < CENTRED) return middle - menuWidth / 2;
  return off < 0 ? x : x + width - menuWidth;
};
