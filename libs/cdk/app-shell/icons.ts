import type { Put } from "./film.ts";
import { partSelector } from "./parts.ts";

/** Something in a link that stands elsewhere in it when the link lies in the bar. */
export interface Piece {
  /** Pixels from the start of the link in the layout that was read last. */
  offset: number;
  /** Pixels from its present place to the one it comes from. */
  away: number;
}

/** How far the links are on their way. */
interface Way {
  /** 0 where they came from, 1 where they go to. */
  readonly place: number;
}

/** An icon that goes along with the words after it. */
interface Icon {
  /** The icon itself, which only the menu shows. */
  element: SVGElement;
  /** The words it stands before. */
  words: Element;
  /** Where it stands in its link, in the menu and in the bar alike: at the start of the row. */
  start: number;
}

/** The icons of the links while these move between the menu and the bar. */
export interface Icons {
  /** Notes where the icons and their words stand in the layout there is now. */
  read(links: readonly HTMLElement[], isTop: boolean): void;
  /** Keeps every icon at its distance to the words, and lets it come or go: `soon` is the share of that. */
  draw(put: Put, soon: number): void;
}

/** Finds the icon before the words of a link, and where its row begins to have content. */
function iconOf(link: HTMLElement, isRtl: boolean): Icon[] {
  const element = link.querySelector<SVGElement>(
    `:scope > ${partSelector("row")} > svg:first-child:not(:last-child)`,
  );
  if (!element) return [];
  // An svg tells no layout of its own.
  const room = Number.parseFloat(getComputedStyle(element.parentElement!).paddingInlineStart) || 0;
  return [{ element, words: element.nextElementSibling!, start: isRtl ? -room : room }];
}

/** Creates what leads the icons: `pieces` tells where their words stand, `way` how much of the way is behind them. */
export function createIcons(root: HTMLElement, pieces: ReadonlyMap<Element, Piece>, way: Way): Icons {
  let icons: Icon[] = [];
  let isInBar = false;
  /** Distance of every icon to its words, as the menu has it. */
  const gaps = new WeakMap<Element, number>();

  /** Tells how far an icon is from its place. At the end it is there: in the bar nobody sees it any more. */
  function awayOf({ element, words, start }: Icon, gap: number): number {
    const piece = pieces.get(words);
    if (!piece || way.place >= 1) return 0;
    return piece.offset + piece.away * (1 - way.place) - gap - start;
  }

  return {
    /** Finds the icons again, and in the menu their distance to the words. */
    read(links, isTop) {
      const isRtl = getComputedStyle(root).direction === "rtl";
      isInBar = isTop;
      icons = links.flatMap((link) => iconOf(link, isRtl));
      if (isTop) return;
      for (const { element, words, start } of icons)
        gaps.set(element, (pieces.get(words)?.offset ?? start) - start);
    },
    /** Puts every icon before its words, as clear as this moment wants it. */
    draw(put, soon) {
      for (const icon of icons) {
        const gap = gaps.get(icon.element) ?? 0;
        put(icon.element as unknown as HTMLElement, {
          x: awayOf(icon, gap),
          opacity: isInBar ? 1 - soon : soon,
        });
      }
    },
  };
}
