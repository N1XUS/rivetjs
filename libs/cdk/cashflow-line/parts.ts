import { ownPart, ownParts } from "../gestures/index.tsx";

/** Selector of the root, so that parts of another month inside this one stay out. */
const KIND = "[data-cashflow-line]";

/** The elements of a month. Only the field has to be there. */
export interface CashflowParts {
  /** The box everything stands in. */
  readonly field: HTMLElement;
  /** Every path that draws the line. */
  readonly lines: readonly SVGPathElement[];
  /** The path between the line and zero. */
  readonly area: SVGPathElement | undefined;
  /** The drawings that show what is above zero. */
  readonly above: readonly SVGSVGElement[];
  /** The drawings that show what is below zero. */
  readonly below: readonly SVGSVGElement[];
  /** The mark that is moved down to zero. */
  readonly zero: HTMLElement | undefined;
  /** Looks for one part again, because it may come, go or be made anew. */
  find(name: "today" | "tip" | "tip-title" | "tip-text"): HTMLElement | null;
  /** Looks for the element of a bill or its stem by id. */
  findOf(name: "item" | "stem", id: string): HTMLElement | null;
}

/** Finds the parts by their `data-cashflow-…` attributes, and says so when the field is missing. */
export function findParts(root: HTMLElement): CashflowParts {
  /** Finds every part with this name. */
  const all = <E extends Element>(name: string): E[] => ownParts<E>(root, KIND, `[data-cashflow-${name}]`);
  const field = ownPart(root, KIND, "[data-cashflow-field]");
  if (!field) throw new Error("attachCashflowLine: the root needs [data-cashflow-field]");
  const parts: CashflowParts = {
    field,
    lines: all("line-path"),
    area: all<SVGPathElement>("area")[0],
    above: all("above"),
    below: all("below"),
    zero: all<HTMLElement>("zero")[0],
    find: (name) => ownPart(root, KIND, `[data-cashflow-${name}]`),
    findOf: (name, id) => ownPart(root, KIND, `[data-cashflow-${name}="${CSS.escape(id)}"]`),
  };
  return parts;
}
