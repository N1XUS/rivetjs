// Ported from HeroUI v3.2.6 packages/react/src/components/badge/badge.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { cx } from "../../../styles/src/utils/tv.ts";

import type { BadgeVariants } from "../../../styles/src/components/badge/index.ts";
import { badgeVariants } from "../../../styles/src/components/badge/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { withLabel } from "../../utils/with-label.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";

/** What the badge shares with its label. Empty for a label that stands outside of a `Badge`. */
interface BadgeContext {
  /** What the badge means, from neutral to danger. */
  color?: BadgeVariants["color"];
  /** The corner of the anchor on which the badge sits. */
  placement?: BadgeVariants["placement"];
  /** How large the badge and its text are. */
  size?: BadgeVariants["size"];
  /** How strongly the badge stands out. */
  variant?: BadgeVariants["variant"];
}

/** Connects the badge with its label. */
const BadgeContext = createContext<BadgeContext>({});

/** The functions that give the class of each part. */
type BadgeSlots = ReturnType<typeof badgeVariants>;

const SLOTS: Record<string, BadgeSlots> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = (
  color: BadgeVariants["color"],
  placement: BadgeVariants["placement"],
  size: BadgeVariants["size"],
  variant: BadgeVariants["variant"],
): BadgeSlots =>
  (SLOTS[`${color}|${placement}|${size}|${variant}`] ??= badgeVariants({ color, placement, size, variant }));

/**
 * The classes for a part, `undefined` outside of a `Badge`. Read in the class of the part, so that a new look
 * reaches it.
 */
const slotsOf = (context: BadgeContext): BadgeSlots | undefined => {
  const color = context.color;
  return color === undefined ? undefined : slotsFor(color, context.placement, context.size, context.variant);
};

/** Props of the wrapper that gives the badge something to sit on. */
interface BadgeAnchorProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What the badge sits on, such as an avatar or a button, and the `Badge` itself. */
  children: Content;
}

/** Props of the anchor that is drawn as a `span`, the default. */
type BadgeAnchorSpanProps = BadgeAnchorProps & Omit<JSX.IntrinsicElements["span"], keyof BadgeAnchorProps>;

/** Wraps an avatar, an icon or a button together with the `Badge` on its corner. */
const BadgeAnchor = <E extends keyof JSX.IntrinsicElements = "span">(
  props: BadgeAnchorProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as BadgeAnchorSpanProps, ["children", "class"]);

  return (
    <dom.span {...rest} class={cx("badge-anchor", local.class) ?? undefined} data-slot="badge-anchor">
      {local.children}
    </dom.span>
  );
};

/** Props of the badge, the small mark on a corner. */
interface BadgeRootProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** A number, a word or an icon. Without children the badge is a dot. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What the badge means, from neutral to danger. @default "default" */
  color?: BadgeVariants["color"];
  /** The corner of the anchor on which the badge sits. @default "top-right" */
  placement?: BadgeVariants["placement"];
  /** How large the badge and its text are. @default "md" */
  size?: BadgeVariants["size"];
  /**
   * How strongly the badge stands out: filled with its color, only the text in color, or tinted.
   * @default "primary"
   */
  variant?: BadgeVariants["variant"];
}

/** Props of the badge that is drawn as a `span`, the default. */
type BadgeRootSpanProps = BadgeRootProps & Omit<JSX.IntrinsicElements["span"], keyof BadgeRootProps>;

/** A small mark on a corner of its `Badge.Anchor`: a count, a word or a dot. */
const BadgeRoot = <E extends keyof JSX.IntrinsicElements = "span">(
  props: BadgeRootProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as BadgeRootSpanProps, [
    "children",
    "class",
    "color",
    "placement",
    "size",
    "variant",
  ]);
  const contextValue: BadgeContext = {
    get color() {
      return local.color === undefined ? "default" : local.color;
    },
    get placement() {
      return local.placement === undefined ? "top-right" : local.placement;
    },
    get size() {
      return local.size === undefined ? "md" : local.size;
    },
    get variant() {
      return local.variant === undefined ? "primary" : local.variant;
    },
  };

  /** The badge itself, made inside of the provider so that its label finds the context. */
  const content = () => (
    <dom.span
      {...rest}
      class={composeSlotClassName(slotsOf(contextValue)!.base, local.class)}
      data-slot="badge"
    >
      {withLabel(local.children as Content, BadgeLabel)}
    </dom.span>
  );

  return (
    <Provider token={BadgeContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/** Props of the text in the badge. */
interface BadgeLabelProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** The text of the badge, such as a count. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the label that is drawn as a `span`, the default. */
type BadgeLabelSpanProps = BadgeLabelProps & Omit<JSX.IntrinsicElements["span"], keyof BadgeLabelProps>;

/** The text in the badge. Plain text gets it by itself, text from a signal needs it written out. */
const BadgeLabel = <E extends keyof JSX.IntrinsicElements = "span">(
  props: BadgeLabelProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as BadgeLabelSpanProps, ["class"]);
  const context = useContext(BadgeContext);

  // Untracked: a live class would hold on to the children, which a page from the server cannot write down.
  const base = untrack(() => slotsOf(context)?.label);
  return <dom.span class={composeSlotClassName(base, local.class)} data-slot="badge-label" {...rest} />;
};

export { BadgeRoot, BadgeLabel, BadgeAnchor };

export type {
  BadgeRootProps,
  BadgeLabelProps,
  BadgeAnchorProps,
  BadgeRootSpanProps,
  BadgeLabelSpanProps,
  BadgeAnchorSpanProps,
};
