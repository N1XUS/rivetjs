// Ported from HeroUI v3.2.6 packages/react/src/components/chip/chip.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ChipVariants } from "../../../styles/src/components/chip/index.ts";
import { chipVariants } from "../../../styles/src/components/chip/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { withLabel } from "../../utils/with-label.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";

/** What the chip shares with its label. Empty for a label that stands outside of a `Chip`. */
interface ChipContext {
  /** What the chip means, from neutral to danger. */
  color?: ChipVariants["color"];
  /** How large the chip and its text are, `null` when nothing is given. */
  size?: ChipVariants["size"] | null;
  /** How strongly the chip stands out. */
  variant?: ChipVariants["variant"];
}

/** Connects the chip with its label. */
const ChipContext = createContext<ChipContext>({});

/** The functions that give the class of each part. */
type ChipSlots = ReturnType<typeof chipVariants>;

const SLOTS: Record<string, ChipSlots> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = (
  color: ChipVariants["color"],
  size: ChipVariants["size"] | null | undefined,
  variant: ChipVariants["variant"],
): ChipSlots =>
  (SLOTS[`${color}|${size ?? "none"}|${variant}`] ??= chipVariants({
    color,
    size: size ?? undefined,
    variant,
  }));

/**
 * The classes for a part, `undefined` outside of a `Chip`. Read in the class of the part, so that a new look
 * reaches it.
 */
const slotsOf = (context: ChipContext): ChipSlots | undefined => {
  const color = context.color;
  return color === undefined ? undefined : slotsFor(color, context.size, context.variant);
};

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
const ChipRoot = <E extends keyof JSX.IntrinsicElements = "span">(
  props: ChipRootProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as ChipRootSpanProps, [
    "children",
    "class",
    "color",
    "size",
    "variant",
  ]);
  const contextValue: ChipContext = {
    get color() {
      return local.color === undefined ? "default" : local.color;
    },
    get size() {
      return local.size ?? null;
    },
    get variant() {
      return local.variant === undefined ? "secondary" : local.variant;
    },
  };

  /** The chip itself, made inside of the provider so that its label finds the context. */
  const content = () => (
    <dom.span
      {...rest}
      class={composeSlotClassName(slotsOf(contextValue)!.base, local.class)}
      data-slot="chip"
    >
      {withLabel(local.children as Content, ChipLabel)}
    </dom.span>
  );

  return (
    <Provider token={ChipContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/** Props of the text in the chip. */
interface ChipLabelProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** The text of the chip, a word or two. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the label that is drawn as a `span`, the default. */
type ChipLabelSpanProps = ChipLabelProps & Omit<JSX.IntrinsicElements["span"], keyof ChipLabelProps>;

/** The text in the chip. Plain text gets it by itself, text from a signal needs it written out. */
const ChipLabel = <E extends keyof JSX.IntrinsicElements = "span">(
  props: ChipLabelProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as ChipLabelSpanProps, ["class"]);
  const context = useContext(ChipContext);

  // Untracked: a live class would hold on to the children, which a page from the server cannot write down.
  const base = untrack(() => slotsOf(context)?.label);
  return <dom.span class={composeSlotClassName(base, local.class)} data-slot="chip-label" {...rest} />;
};

export { ChipRoot, ChipLabel };

export type { ChipRootProps, ChipLabelProps, ChipRootSpanProps, ChipLabelSpanProps };
