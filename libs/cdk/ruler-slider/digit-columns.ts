/** The digits of two neighbouring marks, one column for each place, on a layer above the number. */
export interface DigitColumns {
  /** Measures characters, all at once, that were not seen before. */
  learn: (chars: Iterable<string>) => void;
  /** Puts the texts of the lower and the upper mark into the columns. */
  setTexts: (lower: string, upper: string) => void;
  /** Shows them turned from the lower mark (0) to the upper one (1). */
  turn: (share: number) => void;
  /** How wide the whole text of the lower (0) or the upper mark (1) is, in pixels. */
  widthOf: (side: Side) => number;
}

/** The lower mark or the upper one. */
type Side = 0 | 1;

/** One place of the number. */
interface Column {
  /** Moves sideways while the number gets longer or shorter. */
  node: HTMLElement;
  /** What it shows at the lower and at the upper mark. */
  faces: [HTMLElement, HTMLElement];
}

/** Draws the columns into `layer`. They are counted from the right: the ones keep their column while the number grows. */
export function createDigitColumns(layer: HTMLElement): DigitColumns {
  const columns: Column[] = [];
  /** The width of each character seen so far. */
  const widths = new Map<string, number>();
  let texts: [string[], string[]] = [[], []];
  let ends: [number[], number[]] = [[], []];

  /** From the right: how far each character's right edge is from the right edge of the number. The last one is the whole width. */
  const endsOf = (chars: string[]): number[] => {
    const at = [0];
    for (let i = chars.length - 1; i >= 0; i--) at.push(at[at.length - 1]! + widths.get(chars[i]!)!);
    return at;
  };
  /** Where a column ends, or the whole number when it has no such column. */
  const endOf = (side: Side, i: number): number => ends[side][Math.min(i, ends[side].length - 1)]!;
  /** The character in a column, `undefined` when the text is shorter. */
  const charAt = (side: Side, i: number): string | undefined => texts[side][texts[side].length - 1 - i];

  const self: DigitColumns = {
    learn(chars) {
      const added = [...new Set(chars)].filter((char) => !widths.has(char));
      const probes = added.map((char) => addProbe(layer, char));
      probes.forEach((probe, i) => {
        widths.set(added[i]!, (parseFloat(getComputedStyle(probe).width) || 0) / PROBED);
      });
      for (const probe of probes) probe.remove();
    },
    setTexts(lower, upper) {
      texts = [[...lower], [...upper]];
      self.learn([...texts[0], ...texts[1]]);
      ends = [endsOf(texts[0]), endsOf(texts[1])];
      const count = Math.max(texts[0].length, texts[1].length, columns.length);
      for (let i = 0; i < count; i++) {
        const { faces } = (columns[i] ??= addColumn(layer));
        faces[0].textContent = charAt(0, i) ?? "";
        faces[1].textContent = charAt(1, i) ?? "";
      }
    },
    turn(share) {
      columns.forEach(({ node, faces: [lower, upper] }, i) => {
        const x = endOf(0, i) * (1 - share) + endOf(1, i) * share;
        const isSame = charAt(0, i) === charAt(1, i);
        node.style.transform = `translate3d(${-x}px, 0, 0)`;
        lower.style.transform = isSame ? "" : `translate3d(0, ${-share * 100}%, 0)`;
        upper.style.transform = isSame ? "" : `translate3d(0, ${(1 - share) * 100}%, 0)`;
        lower.style.opacity = isSame ? "1" : String(1 - share);
        upper.style.opacity = isSame ? "0" : String(share);
      });
    },
    widthOf: (side) => ends[side][ends[side].length - 1]!,
  };
  return self;
}

/** A character is measured this many times in a row: a browser may round the width of one. */
const PROBED = 10;

/** Adds a hidden text to measure one character. */
const addProbe = (layer: HTMLElement, char: string): HTMLElement => {
  const probe = layer.ownerDocument.createElement("span");
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre";
  probe.textContent = char.repeat(PROBED);
  layer.append(probe);
  return probe;
};

/** Adds the elements of one column. */
const addColumn = (layer: HTMLElement): Column => {
  const node = layer.ownerDocument.createElement("span");
  node.style.cssText = "position:absolute;right:0;top:0;bottom:0;display:block";
  const faces: Column["faces"] = [addFace(node), addFace(node)];
  layer.append(node);
  return { node, faces };
};

/** Adds one of the two characters of a column. */
const addFace = (node: HTMLElement): HTMLElement => {
  const face = node.ownerDocument.createElement("span");
  face.style.cssText = "position:absolute;right:0;top:0;display:block";
  node.append(face);
  return face;
};
