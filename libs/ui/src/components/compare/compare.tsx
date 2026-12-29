import {
  Compare as CdkCompare,
  CompareAfter as CdkCompareAfter,
  CompareBefore as CdkCompareBefore,
  CompareContext,
  CompareDivider as CdkCompareDivider,
  CompareHandle as CdkCompareHandle,
} from "@rivetjs/cdk/compare";
import type {
  CompareDividerProps as CdkCompareDividerProps,
  CompareHandleProps as CdkCompareHandleProps,
  CompareLayerProps,
  CompareProps,
} from "@rivetjs/cdk/compare";
import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronsLeftRight, ChevronsUpDown } from "lucide";

import { compareVariants } from "../../../styles/src/components/compare/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

/** The classes of all parts, made once. */
const slots = compareVariants();

/** Props of the frame that holds both versions and the divider. */
type CompareRootProps = CompareProps;

/** Lays two versions of one thing over each other, with a divider that people drag to see more of one. */
const CompareRoot = (props: CompareRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <CdkCompare
      data-slot="compare"
      {...(rest as CompareProps)}
      class={composeSlotClassName(slots.base, local.class)}
    />
  );
};

/** Props of the layer at the start side of the divider. */
type CompareBeforeProps = CompareLayerProps;
/** Props of the layer at the end side of the divider. */
type CompareAfterProps = CompareLayerProps;

/** The first version, seen before the divider. It gives the frame its size. */
const CompareBefore = (props: CompareBeforeProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <CdkCompareBefore
      data-slot="compare-before"
      {...(rest as CompareLayerProps)}
      class={composeSlotClassName(slots.before, local.class)}
    />
  );
};

/** The second version, seen behind the divider. It covers the whole frame, so give both the same size. */
const CompareAfter = (props: CompareAfterProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <CdkCompareAfter
      data-slot="compare-after"
      {...(rest as CompareLayerProps)}
      class={composeSlotClassName(slots.after, local.class)}
    />
  );
};

/** Props of the part that people drag. */
type CompareHandleProps = CdkCompareHandleProps;

/**
 * What people drag, a slider for the keyboard and for screen readers. Without children it draws the line and
 * the round button.
 */
const CompareHandle = (props: CompareHandleProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <CdkCompareHandle
      data-slot="compare-handle"
      {...(rest as CdkCompareHandleProps)}
      class={composeSlotClassName(slots.handle, local.class)}
    >
      {local.children ?? (
        <>
          <CompareDivider />
          <CompareThumb />
        </>
      )}
    </CdkCompareHandle>
  );
};

/** Props of the line between both versions. */
type CompareDividerProps = CdkCompareDividerProps;

/** The line between both versions, for a handle with children of yours. */
const CompareDivider = (props: CompareDividerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <CdkCompareDivider
      data-slot="compare-divider"
      {...(rest as CdkCompareDividerProps)}
      class={composeSlotClassName(slots.divider, local.class)}
    />
  );
};

/** Props of the round button on the line. */
interface CompareThumbProps extends Omit<JSX.IntrinsicElements["span"], "children" | "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** An icon of yours in the button. @default two arrows that point along the way it moves */
  children?: Content;
}

/** The round button on the line. It is only to be looked at: the handle around it is the slider. */
const CompareThumb = (props: CompareThumbProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const vertical = useContext(CompareContext)?.orientation === "vertical";
  return (
    <span
      data-slot="compare-thumb"
      aria-hidden="true"
      class={composeSlotClassName(slots.thumb, local.class)}
      {...rest}
    >
      {local.children ?? <Icon icon={vertical ? ChevronsUpDown : ChevronsLeftRight} size={20} />}
    </span>
  );
};

/** Props of a small label in a corner of a version. */
interface CompareLabelProps extends Omit<JSX.IntrinsicElements["span"], "children" | "class"> {
  /**
   * The corner: `start` at the top start, `end` at the top end, or at the bottom start when the divider lies
   * flat. Put `start` in `Compare.Before` and `end` in `Compare.After`: each label is cut off with its
   * version.
   * @default "start"
   */
  placement?: "start" | "end";
  /** Added to our classes, and wins over them. */
  class?: string;
  /** A word for the version, such as "Before". */
  children?: Content;
}

/** A small label in a corner that says which version this is. */
const CompareLabel = (props: CompareLabelProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "placement"]);
  const orientation = useContext(CompareContext)?.orientation;
  const placement = local.placement ?? "start";
  return (
    <span
      data-slot="compare-label"
      data-placement={placement}
      data-orientation={orientation}
      class={composeSlotClassName(slots.label, local.class)}
      {...rest}
    >
      {local.children}
    </span>
  );
};

export {
  CompareRoot,
  CompareBefore,
  CompareAfter,
  CompareHandle,
  CompareDivider,
  CompareThumb,
  CompareLabel,
};
export type {
  CompareRootProps,
  CompareBeforeProps,
  CompareAfterProps,
  CompareHandleProps,
  CompareDividerProps,
  CompareThumbProps,
  CompareLabelProps,
};
