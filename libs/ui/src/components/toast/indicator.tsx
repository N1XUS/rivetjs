// Ported from HeroUI v3.2.6 packages/react/src/components/toast/toast.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Icon } from "@rivetjs/kit/icon";
import { signal, untrack, useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide";

import type { ToastVariants } from "../../../styles/src/components/toast/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import { slotsOf, ToastContext } from "./context.ts";

// @rivet-class-resolvers slotsOf

/** Props of the picture at the start of a toast. */
export interface ToastIndicatorProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** Your picture, or a function that picks one: a new kind of picture comes in with a small motion. @default an icon that fits `variant` */
  children?: Content | (() => Content);
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What kind of message it is, for the icon. */
  variant?: ToastVariants["variant"];
}

/** The picture at the start of a toast: an icon for the kind of message, a spinner or something of yours. */
export const ToastIndicator = <E extends keyof JSX.IntrinsicElements = "div">(
  props: ToastIndicatorProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as ToastIndicatorProps, ["children", "class", "variant"]);
  const context = useContext(ToastContext);
  const children = local.children;
  const pick = typeof children === "function" && !isSlot(children) ? (children as () => Content) : null;
  const swap = createSwapMark();

  /** Our icon for the kind of message. */
  const getDefaultIcon = () => {
    switch (local.variant) {
      case "success":
        return <Icon icon={CircleCheck} data-slot="toast-default-icon" />;
      case "warning":
        return <Icon icon={TriangleAlert} data-slot="toast-default-icon" />;
      case "danger":
        return <Icon icon={CircleAlert} data-slot="toast-default-icon" />;
      default:
        return <Icon icon={Info} data-slot="toast-default-icon" />;
    }
  };
  /** The picked picture, or our icon when the function gives none. */
  const getPicked = (): Content => swap.follow(pick!()) ?? getDefaultIcon();
  const getDrawn = pick ? getPicked : getDefaultIcon;

  return (
    <dom.div
      {...(rest as object)}
      class={composeSlotClassName(slotsOf(context)?.indicator, local.class)}
      data-slot="toast-indicator"
      data-swapped={swap.hasSwapped() ? "true" : undefined}
    >
      {pick || children === undefined ? () => getDrawn() : (children as Content)}
    </dom.div>
  );
};

/** Remembers whether one kind of picture took the place of another. */
interface SwapMark {
  /** Whether that has happened: the css moves the new picture in, but never the first one. */
  hasSwapped: () => boolean;
  /** Looks at the picture that comes now and gives it back. */
  follow: (picture: Content) => Content;
}

/** The picture that is there now. */
interface Seen {
  /** What `kindOf` says about the picture. */
  kind: unknown;
}

/** Starts without any picture, so that the first one is no swap. */
function createSwapMark(): SwapMark {
  const hasSwapped = signal(false);
  let last: Seen | undefined;
  const mark: SwapMark = {
    hasSwapped,
    follow(picture) {
      const kind = kindOf(picture);
      if (last && last.kind !== kind) untrack(() => hasSwapped.set(true));
      last = { kind };
      return picture;
    },
  };
  return mark;
}

/** What makes two pictures the same kind: the slot or tag of an element, otherwise the text itself. */
const kindOf = (picture: unknown): unknown => {
  if (picture == null || picture === false) return "default";
  if (typeof Node === "undefined" || !(picture instanceof Node)) return picture;
  if (!(picture instanceof Element)) return picture.nodeName;
  return picture.getAttribute("data-slot") ?? picture.tagName;
};
