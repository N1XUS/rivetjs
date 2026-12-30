// Ported from HeroUI v3.2.6 packages/react/src/components/badge/badge.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { cx } from "../../../styles/src/utils/tv.ts";

import type { BadgeVariants } from "../../../styles/src/components/badge/index.ts";
import { badgeVariants } from "../../../styles/src/components/badge/index.ts";
import type { MarkLabelProps, MarkLabelSpanProps } from "../../utils/labelled-mark.tsx";
import { markLabel, markRoot } from "../../utils/labelled-mark.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";

/** The functions that give the class of each part. */
type BadgeSlots = ReturnType<typeof badgeVariants>;

/** The look of a badge, with every prop filled in. */
type BadgeLook = Required<Pick<BadgeVariants, "color" | "placement" | "size" | "variant">>;

const SLOTS: Record<string, BadgeSlots> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = ({ color, placement, size, variant }: BadgeLook): BadgeSlots =>
  (SLOTS[`${color}|${placement}|${size}|${variant}`] ??= badgeVariants({ color, placement, size, variant }));

/** What makes a mark a badge: its name in the page, its usual look and its classes. */
const BADGE = {
  kind: "badge",
  defaults: { color: "default", placement: "top-right", size: "md", variant: "primary" },
  slotsFor,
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

/** Props of the text in the badge. */
interface BadgeLabelProps<E extends keyof JSX.IntrinsicElements = "span"> extends MarkLabelProps<E> {}

/** Props of the label that is drawn as a `span`, the default. */
type BadgeLabelSpanProps = MarkLabelSpanProps;

/** The text in the badge. Plain text gets it by itself, text from a signal needs it written out. */
const BadgeLabel = markLabel(BADGE);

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
const BadgeRoot = markRoot(BADGE, BadgeLabel) as <E extends keyof JSX.IntrinsicElements = "span">(
  props: BadgeRootProps<E> & JSX.IntrinsicElements[E],
) => JSX.Element;

export { BadgeRoot, BadgeLabel, BadgeAnchor };

export type {
  BadgeRootProps,
  BadgeLabelProps,
  BadgeAnchorProps,
  BadgeRootSpanProps,
  BadgeLabelSpanProps,
  BadgeAnchorSpanProps,
};
