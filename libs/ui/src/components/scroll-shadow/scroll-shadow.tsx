// Ported from HeroUI v3.2.6 packages/react/src/components/scroll-shadow/scroll-shadow.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { bindRef, clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ScrollShadowVariants } from "../../../styles/src/components/scroll-shadow/index.ts";
import { scrollShadowVariants } from "../../../styles/src/components/scroll-shadow/index.ts";
import { splitLive } from "../../utils/live.tsx";
import { clearScrollAttributes, EDGES, useScrollShadow } from "./use-scroll-shadow.tsx";
import type { UseScrollShadowProps } from "./use-scroll-shadow.tsx";

/** Which edges fade: one, both or none. `"auto"` follows the scrolling. */
export type ScrollShadowVisibility = "auto" | "both" | "top" | "bottom" | "left" | "right" | "none";

/** The direction in which the content scrolls. */
type Orientation = "vertical" | "horizontal";

/** Props of the box, together with everything a `div` takes. */
interface ScrollShadowRootProps
  extends Omit<JSX.IntrinsicElements["div"], "size" | "children" | "class">, ScrollShadowVariants {
  /** The content that scrolls in the box. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** How far the fade reaches into the content, in px. @default 40 */
  size?: number;
  /** How far one has to scroll until a fade shows, in px. @default 0 */
  offset?: number;
  /** Which edges fade. Every value but `"auto"` stays as it is while the content scrolls. @default "auto" */
  visibility?: ScrollShadowVisibility;
  /** Whether `"auto"` follows the scrolling. Without it no edge fades. @default true */
  isEnabled?: boolean;
  /** Called with the edges that fade now, when that changes by scrolling or by the content. */
  onVisibilityChange?: (visibility: ScrollShadowVisibility) => void;
}

/** The functions that give the class of each part. */
type ScrollShadowSlots = ReturnType<typeof scrollShadowVariants>;

const SLOTS: Record<string, ScrollShadowSlots> = {};
/** The classes for a set of variants, made once and then kept. */
const slotsFor = (
  hideScrollBar: boolean,
  orientation: Orientation,
  variant: ScrollShadowVariants["variant"],
): ScrollShadowSlots =>
  (SLOTS[`${hideScrollBar}|${orientation}|${variant}`] ??= scrollShadowVariants({
    hideScrollBar,
    orientation,
    variant,
  }));

/** A box that scrolls, with a fade at each edge behind which there is more to see. */
const ScrollShadowRoot = (props: ScrollShadowRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "hideScrollBar",
    "isEnabled",
    "offset",
    "onVisibilityChange",
    "orientation",
    "ref",
    "size",
    "style",
    "variant",
    "visibility",
  ]);
  const internalRef = createRef<HTMLDivElement>();
  /** The direction, vertical unless the app says something else. */
  const orientation = (): Orientation => local.orientation ?? "vertical";
  /** Whether `"auto"` follows the scrolling, which is the default. */
  const isEnabled = (): boolean => local.isEnabled ?? true;
  /** The px to scroll until a fade shows. */
  const offset = (): number => local.offset ?? 0;
  /** The px that a fade reaches into the content. */
  const size = (): number => local.size ?? 40;
  /** The edges that fade, or `"auto"` to follow the scrolling. */
  const visibility = (): ScrollShadowVisibility => local.visibility ?? "auto";

  const shadow: UseScrollShadowProps = {
    containerRef: internalRef,
    get isEnabled() {
      return isEnabled();
    },
    get offset() {
      return offset();
    },
    get onVisibilityChange() {
      return local.onVisibilityChange;
    },
    get orientation() {
      return orientation();
    },
    get visibility() {
      return visibility();
    },
  };
  useScrollShadow(shadow);

  // The app says which edges fade.
  clientEffect(() => {
    const element = internalRef();
    const mode = visibility();
    const axis = orientation();
    if (!element || mode === "auto") return;

    clearScrollAttributes(element);
    if (mode !== "none") element.dataset[mode === "both" ? EDGES[axis].both : `${mode}Scroll`] = "true";
    return () => clearScrollAttributes(element);
  });

  // The ref of the app gets the element that we need ourselves.
  clientEffect(() => {
    const element = internalRef();
    if (element) bindRef(element, local.ref as ((element: Element) => void) | null | undefined);
  });

  return (
    <div
      ref={internalRef}
      class={slotsFor(local.hideScrollBar ?? false, orientation(), local.variant ?? "fade").base({
        class: local.class,
      })}
      data-orientation={orientation()}
      // With "auto" styles make the fade from the scroll position where the browser can. Else the attributes count.
      data-scroll-shadow-mode={isEnabled() && visibility() === "auto" ? "auto" : "manual"}
      data-scroll-shadow-size={size()}
      data-slot="scroll-shadow"
      style={{
        "--scroll-shadow-size": `${size()}px`,
        "--scroll-shadow-offset": `${offset()}px`,
        ...local.style,
      }}
      {...rest}
    >
      {local.children}
    </div>
  );
};

export { ScrollShadowRoot };
export type { ScrollShadowRootProps };
