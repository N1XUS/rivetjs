// Digits geared to the ruler: between two marks each digit that differs is as far on as the finger is. `rollNumber` of
// `../text-transition` cannot do this, it rolls to a target in its own time. The stage is the same one: the element keeps its
// text, the moving digits are drawn on a layer above it that is gone at rest.
import { clamp } from "../gestures/index.tsx";
import { changesAtOnce, openStage, writeText, type Stage } from "../text-transition/stage.ts";

export interface GearedDigits {
  /** `position` in marks, `2.5` is halfway between the third and the fourth. */
  show(position: number): void;
  /** At rest: only the text is left. */
  close(): void;
}

interface Column {
  node: HTMLElement;
  /** What it shows at the lower and at the upper mark. */
  faces: [HTMLElement, HTMLElement];
}

/** The digits stand still while the needle is this near to a mark, so a value can be read while the ruler moves slowly. */
const STILL = 0.2;

const gear = (position: number): number => {
  const f = clamp((position - Math.floor(position) - STILL) / (1 - 2 * STILL), 0, 1);
  return f * f * (3 - 2 * f);
};

export function gearedDigits(
  number: HTMLElement,
  /** Number and unit, centred. It keeps its middle while the number gets longer. */
  group: HTMLElement,
  options: { steps(): number; textAt(index: number): string },
): GearedDigits {
  let stage: Stage | undefined;
  let columns: Column[] = [];
  let widths = new Map<string, number>();
  let lower = -1;
  let texts: [string[], string[]] = [[], []];
  let ends: [number[], number[]] = [[], []];
  let laid = 0;

  /** Reads the layout once for all characters it does not know yet. */
  const measure = (chars: Iterable<string>): void => {
    const probes = [...new Set(chars)]
      .filter((char) => !widths.has(char))
      .map((char) => {
        const probe = number.ownerDocument.createElement("span");
        probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre";
        probe.textContent = char.repeat(10);
        stage!.node.append(probe);
        return [char, probe] as const;
      });
    for (const [char, probe] of probes) widths.set(char, (parseFloat(getComputedStyle(probe).width) || 0) / 10);
    for (const [, probe] of probes) probe.remove();
  };
  /** From the right: how far each character's right edge is from the right edge of the number. The last one is the whole width. */
  const endsOf = (chars: string[]): number[] => {
    const at = [0];
    for (let i = chars.length - 1; i >= 0; i--) at.push(at[at.length - 1]! + widths.get(chars[i]!)!);
    return at;
  };
  const open = (): boolean => {
    if (stage) return true;
    if (changesAtOnce(number)) return false;
    stage = openStage(number);
    stage.node.style.cssText += ";direction:ltr;white-space:pre;overflow-y:clip;mask:linear-gradient(transparent, #000 14%, #000 86%, transparent)";
    columns = [];
    widths = new Map();
    lower = -1;
    // The characters of the ends are most likely all there are, so nothing is measured while it moves.
    measure(`0123456789${options.textAt(0)}${options.textAt(options.steps())}`);
    return true;
  };
  const column = (i: number): Column => {
    let found = columns[i];
    if (!found) {
      const node = number.ownerDocument.createElement("span");
      node.style.cssText = "position:absolute;right:0;top:0;bottom:0;display:block";
      const faces = [0, 1].map(() => {
        const face = number.ownerDocument.createElement("span");
        face.style.cssText = "position:absolute;right:0;top:0;display:block";
        node.append(face);
        return face;
      }) as [HTMLElement, HTMLElement];
      stage!.node.append(node);
      found = columns[i] = { node, faces };
    }
    return found;
  };

  return {
    show(position) {
      const steps = options.steps();
      const at = clamp(position, 0, steps);
      const nearest = Math.round(at);
      if (!open()) {
        writeText(number, options.textAt(nearest));
        return;
      }
      const index = Math.min(Math.floor(at), Math.max(0, steps - 1));
      if (index !== lower) {
        lower = index;
        texts = [[...options.textAt(index)], [...options.textAt(Math.min(steps, index + 1))]];
        measure([...texts[0], ...texts[1]]);
        ends = [endsOf(texts[0]), endsOf(texts[1])];
        const count = Math.max(texts[0].length, texts[1].length, columns.length);
        for (let i = 0; i < count; i++) {
          const { faces } = column(i);
          for (const side of [0, 1] as const) faces[side].textContent = texts[side][texts[side].length - 1 - i] ?? "";
        }
        laid = -1;
      }
      const turned = at - index >= 1 ? 1 : gear(at);
      columns.forEach(({ node, faces }, i) => {
        const last = [ends[0].length - 1, ends[1].length - 1] as const;
        const x = ends[0][Math.min(i, last[0])]! * (1 - turned) + ends[1][Math.min(i, last[1])]! * turned;
        node.style.transform = `translate3d(${-x}px, 0, 0)`;
        const isSame = texts[0][texts[0].length - 1 - i] === texts[1][texts[1].length - 1 - i];
        faces[0].style.transform = isSame ? "" : `translate3d(0, ${-turned * 100}%, 0)`;
        faces[1].style.transform = isSame ? "" : `translate3d(0, ${(1 - turned) * 100}%, 0)`;
        faces[0].style.opacity = isSame ? "1" : String(1 - turned);
        faces[1].style.opacity = isSame ? "0" : String(turned);
      });
      if (laid !== nearest) {
        laid = nearest;
        writeText(number, options.textAt(nearest));
      }
      // The text under the stage has the width of the nearest mark: half of the rest is what the middle is off by.
      const [a, b] = [ends[0][ends[0].length - 1]!, ends[1][ends[1].length - 1]!];
      const off = (a + (b - a) * turned - (nearest === index ? a : b)) / 2;
      group.style.transform = off ? `translate3d(${off}px, 0, 0)` : "";
    },
    close() {
      stage?.close();
      stage = undefined;
      group.style.transform = "";
    },
  };
}
