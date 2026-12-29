// Ported from HeroUI v3.2.6 packages/react/src/components/skeleton/skeleton.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { SkeletonVariants } from "../../../styles/src/components/skeleton/index.ts";
import { skeletonVariants } from "../../../styles/src/components/skeleton/index.ts";
import { useCSSVariable } from "../../hooks/use-css-variable.ts";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";

/** The functions that give the class of each part. */
type SkeletonSlots = ReturnType<typeof skeletonVariants>;

const SLOTS: Record<string, SkeletonSlots> = {};
/** The classes for one kind of motion, made once. */
const slotsFor = (animationType: SkeletonVariants["animationType"]): SkeletonSlots =>
  (SLOTS[animationType ?? "default"] ??= skeletonVariants({ animationType }));

/** Props of the grey block that stands for something still loading. */
interface SkeletonRootProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** Added to our classes, and wins over them. Give the block its size and corners here. */
  class?: string;
  /**
   * How the block shows that something loads: a light that runs over it, a slow fade in and out, or nothing.
   * @default the CSS variable `--skeleton-animation`, otherwise "shimmer"
   */
  animationType?: SkeletonVariants["animationType"];
}

/** Props of the skeleton that is drawn as a `div`, the default. */
type SkeletonRootDivProps = SkeletonRootProps & Omit<JSX.IntrinsicElements["div"], keyof SkeletonRootProps>;

/** A grey block in the shape of what is still loading. It has no size of its own. */
const SkeletonRoot = <E extends keyof JSX.IntrinsicElements = "div">(
  props: SkeletonRootProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as SkeletonRootDivProps, ["animationType", "class"]);
  /** The motion to use: the prop, else the CSS variable of the page, which the server cannot know. */
  const resolvedAnimationType = () =>
    useCSSVariable("--skeleton-animation", local.animationType) as SkeletonVariants["animationType"];

  return <dom.div class={slotsFor(resolvedAnimationType()).base({ class: local.class })} {...rest} />;
};

export { SkeletonRoot };

export type { SkeletonRootProps, SkeletonRootDivProps };
