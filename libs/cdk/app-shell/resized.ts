/** The styles that give an element another width while its neighbours stay where they are. */
interface SizeStyles {
  /** Holds the width from below, also against a flexible layout. */
  minWidth: string;
  /** Holds the width from above, also against a flexible layout. */
  maxWidth: string;
  /** Makes up for the difference, so that the place it takes stays the same. */
  marginInlineEnd: string;
}

/** What an element had before its width was held. */
interface Laid {
  /** Its width in the present layout, as its stylesheet counts it. */
  width: number;
  /** Its margin at the end, in pixels. */
  margin: number;
  /** Its own inline styles, to give them back. */
  own: SizeStyles;
}

/** Elements that are laid out anew for every picture, because scaling would squeeze what is in them. */
export interface Sizes {
  /** Tells the frames that lead an element through these widths, or nothing when it already has all of them. */
  framesOf(element: HTMLElement, widths: readonly number[]): PropertyIndexedKeyframes | undefined;
  /** Gives an element a width for one picture. */
  put(element: HTMLElement, width: number): void;
  /** Gives all of them back to the stylesheet. Whoever reads the layout has to call this first. */
  clear(): void;
}

/** Differences of width below this many pixels are not seen. */
const LEAST = 0.05;

/** Reads the width an element has in the layout, with the parts of a pixel that `offsetWidth` leaves out. */
export const laidWidthOf = (element: HTMLElement): number =>
  Number.parseFloat(getComputedStyle(element).width) || 0;

/** Creates the keeper of the widths of one film. */
export function createSizes(): Sizes {
  const held = new Map<HTMLElement, Laid>();

  /** Finds what an element had, noted before anything was written. */
  function laidOf(element: HTMLElement): Laid {
    let laid = held.get(element);
    if (laid) return laid;
    const { minWidth, maxWidth, marginInlineEnd } = element.style;
    laid = {
      width: laidWidthOf(element),
      margin: Number.parseFloat(getComputedStyle(element).marginInlineEnd) || 0,
      own: { minWidth, maxWidth, marginInlineEnd },
    };
    held.set(element, laid);
    return laid;
  }

  /** Writes a width as styles. */
  function stylesOf({ width: laid, margin }: Laid, width: number): SizeStyles {
    const text = `${+width.toFixed(2)}px`;
    return { minWidth: text, maxWidth: text, marginInlineEnd: `${+(margin + laid - width).toFixed(2)}px` };
  }

  return {
    /** Works out styles for every width, unless the element never changes. */
    framesOf(element, widths) {
      const laid = laidOf(element);
      if (widths.every((width) => Math.abs(width - laid.width) <= LEAST)) return undefined;
      const styles = widths.map((width) => stylesOf(laid, width));
      return {
        minWidth: styles.map((style) => style.minWidth),
        maxWidth: styles.map((style) => style.maxWidth),
        marginInlineEnd: styles.map((style) => style.marginInlineEnd),
      };
    },
    /** Writes one width inline, or the own styles where it is the laid one. */
    put(element, width) {
      const laid = laidOf(element);
      const isLaid = Math.abs(width - laid.width) <= LEAST;
      Object.assign(element.style, isLaid ? laid.own : stylesOf(laid, width));
    },
    /** Writes back what every element had before, and forgets them. */
    clear() {
      for (const [element, { own }] of held) Object.assign(element.style, own);
      held.clear();
    },
  };
}
