// Ported from HeroUI v3.2.6 packages/react/src/components/chip/chip.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ChipVariants } from "../../../styles/src/components/chip/index.ts";
import { chipVariants } from "../../../styles/src/components/chip/index.ts";
import type { MarkLabelProps, MarkLabelSpanProps } from "../../utils/labelled-mark.tsx";
import { markLabel, markRoot } from "../../utils/labelled-mark.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";

/** The functions that give the class of each part. */
type ChipSlots = ReturnType<typeof chipVariants>;

/** The look of a chip, with every prop filled in. `size` is `null` when nothing is given. */
type ChipLook = Required<Pick<ChipVariants, "color" | "variant">> & { size: ChipVariants["size"] | null };

const SLOTS: Record<string, ChipSlots> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = ({ color, size, variant }: ChipLook): ChipSlots =>
  (SLOTS[`${color}|${size ?? "none"}|${variant}`] ??= chipVariants({
    color,
    size: size ?? undefined,
    variant,
  }));

/** What makes a mark a chip: its name in the page, its usual look and its classes. */
const CHIP = {
  kind: "chip",
  defaults: { color: "default", placement: null, size: null, variant: "secondary" },
  slotsFor,
};

/** Props of the text in the chip. */
interface ChipLabelProps<E extends keyof JSX.IntrinsicElements = "span"> extends MarkLabelProps<E> {}

/** Props of the label that is drawn as a `span`, the default. */
type ChipLabelSpanProps = MarkLabelSpanProps;

/** The text in the chip. Plain text gets it by itself, text from a signal needs it written out. */
const ChipLabel = markLabel(CHIP);

/** Props of the chip, the small rounded label. */
interface ChipRootProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<E, undefined> {
  /** A word or two, with an icon on either side if you like. */
  children: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What the chip means, from neutral to danger. @default "default" */
  color?: ChipVariants["color"];
  /** How large the chip and its text are. Without it the chip looks like `md`. */
  size?: ChipVariants["size"];
  /**
   * How strongly the chip stands out: filled with its color, on a neutral ground, without a ground, or
   * tinted.
   * @default "secondary"
   */
  variant?: ChipVariants["variant"];
}

/** Props of the chip that is drawn as a `span`, the default. */
type ChipRootSpanProps = ChipRootProps & Omit<JSX.IntrinsicElements["span"], keyof ChipRootProps>;

/** A small rounded label that says a status, a category or a filter. */
const ChipRoot = markRoot(CHIP, ChipLabel) as <E extends keyof JSX.IntrinsicElements = "span">(
  props: ChipRootProps<E> & JSX.IntrinsicElements[E],
) => JSX.Element;

export { ChipRoot, ChipLabel };

export type { ChipRootProps, ChipLabelProps, ChipRootSpanProps, ChipLabelSpanProps };
