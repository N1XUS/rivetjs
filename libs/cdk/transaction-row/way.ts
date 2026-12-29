import { clamp, directionOf } from "../gestures/index.tsx";

/** How large the amount is in the open receipt, unless the style sheet says it in `--transaction-row-scale`. */
const SCALE = 1.7;
/** Where the amount stands at rest, unless the style sheet says it in `--transaction-row-amount-top`. */
const AMOUNT_TOP = 12;
/** Where the amount stands in the open receipt, in pixels from the top. */
const AMOUNT_TOP_OPEN = 49;
/** 100 px from the start to the amount in the open receipt, and 12 px from the amount to the end of the row at rest. */
const AMOUNT_INSETS = 112;
/** Later lines of the receipt do not wait longer than this one. */
const LAST_WAIT = 5;

/** Finds one part of the row by the name in its `data-transaction-…` attribute. */
export type FindPart = (name: string) => HTMLElement | null;

/** Styles of an element by their CSS names. */
type Styles = Record<string, string>;

/** An element that moves, with its styles for each share of the way. */
type Mover = [element: HTMLElement, stylesAt: (share: number) => Styles];

/** What was measured before the row began to move. */
interface Sizes {
  /** Height of the closed row in pixels. */
  closed: number;
  /** Height of the row with its receipt in pixels. */
  open: number;
  /** 1 when text runs left to right, -1 when it runs right to left. */
  sign: number;
  /** How large the amount becomes, as a part of its size at rest. */
  scale: number;
  /** Where the amount stands at rest, in pixels from the top. */
  amountTop: number;
}

/**
 * The way from a line of the list, 0, to its receipt, 1. The style sheet has both ends: the numbers here and those of
 * `[data-open]` there have to be the same.
 */
export function createWay(row: HTMLElement, find: FindPart) {
  let sizes: Sizes = { closed: 0, open: 0, sign: 1, scale: SCALE, amountTop: AMOUNT_TOP };
  /** The lines of the receipt, which come one after the other. */
  let lines: HTMLElement[] = [];

  /** Moves a part sideways and down, seen from where the text begins. */
  const shift = (x: number, y: number): string => `translate(${sizes.sign * x}px, ${y}px)`;

  /** From the end of the row to 100 px from its start. It grows from its end, so its own width counts too. */
  const amountAt = (share: number): Styles => {
    const { sign, scale, amountTop } = sizes;
    // First down, then along, so it passes below the name and not through it.
    const isOnTheWay = share > 0 && share < 1;
    const along = isOnTheWay ? share ** 1.6 : share;
    const down = isOnTheWay ? 1 - (1 - share) ** 1.9 : share;
    const x = `calc((${scale * 100}% + ${AMOUNT_INSETS}px - 100cqi) * ${sign * along})`;
    const y = `${(AMOUNT_TOP_OPEN - amountTop) * down}px`;
    return { transform: `translate(${x}, ${y}) scale(${1 + (scale - 1) * along})` };
  };

  /** Fades a line of the receipt in, a little later than the one above it. */
  const lineAt = (share: number, index: number): Styles => {
    const shown = clamp((share - 0.35 - Math.min(index, LAST_WAIT) * 0.09) / 0.35, 0, 1);
    return { opacity: String(shown), transform: `translateY(${(1 - shown) * 10}px)` };
  };

  /** Looks up what moves, in every frame: the app may draw a part again on the way, and any may be missing. */
  function findMovers(): Mover[] {
    const parts: [HTMLElement | null, Mover[1]][] = [
      [row, (share) => ({ height: `${sizes.closed + (sizes.open - sizes.closed) * share}px` })],
      [find("surface"), (share) => ({ opacity: String(clamp(share * 2.2, 0, 1)) })],
      [find("thumb"), (share) => ({ transform: `${shift(6 * share, 6 * share)} scale(${1 + 0.5 * share})` })],
      [find("name"), (share) => ({ transform: shift(30 * share, 2 * share) })],
      [find("amount"), amountAt],
    ];
    const inReceipt = lines.map((line, i): Mover => [line, (share) => lineAt(share, i)]);
    return [...parts.filter((part): part is Mover => part[0] !== null), ...inReceipt];
  }

  return {
    /** Height of the closed row, as it was measured last. */
    get closedHeight(): number {
      return sizes.closed;
    },

    /** Measures both ends. Two layouts, once per way; the page has not been painted in between. */
    measure(): void {
      const wasOpen = row.hasAttribute("data-open");
      row.removeAttribute("data-open");
      const closed = row.offsetHeight;
      row.setAttribute("data-open", "");
      const open = row.offsetHeight;
      row.toggleAttribute("data-open", wasOpen);

      const sign = directionOf(row);
      const styles = getComputedStyle(row);
      const scale = Number.parseFloat(styles.getPropertyValue("--transaction-row-scale")) || SCALE;
      const top = styles.getPropertyValue("--transaction-row-amount-top") || String(AMOUNT_TOP);
      sizes = { closed, open, sign, scale, amountTop: Number.parseFloat(top) };
      lines = [...(find("more")?.children ?? [])] as HTMLElement[];
    },

    /** The styles of all movers at one share of the way. */
    pose: (share: number): [HTMLElement, Styles][] =>
      findMovers().map(([element, stylesAt]) => [element, stylesAt(share)]),

    /** Takes the styles of the way off again: at both ends the style sheet has them. */
    clear(): void {
      for (const [element, stylesAt] of findMovers())
        for (const name in stylesAt(0)) element.style.setProperty(name, "");
    },
  };
}
