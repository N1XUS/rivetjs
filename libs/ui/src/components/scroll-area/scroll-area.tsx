// Parts and behaviour of Radix UI ScrollArea (@radix-ui/react-scroll-area 1.3.0, MIT, © 2022 WorkOS).
import { createContext, useContext } from "@rivetjs/reactivity";
import {
  ScrollArea as ScrollAreaPrimitive,
  ScrollAreaCorner as ScrollAreaCornerPrimitive,
  ScrollAreaScrollbar as ScrollAreaScrollbarPrimitive,
  ScrollAreaThumb as ScrollAreaThumbPrimitive,
  ScrollAreaViewport as ScrollAreaViewportPrimitive,
} from "@rivetjs/cdk/scroll-area";
import type {
  ScrollAreaCornerProps as ScrollAreaCornerPrimitiveProps,
  ScrollAreaProps as ScrollAreaPrimitiveProps,
  ScrollAreaScrollbarProps as ScrollAreaScrollbarPrimitiveProps,
  ScrollAreaThumbProps as ScrollAreaThumbPrimitiveProps,
  ScrollAreaType,
  ScrollAreaViewportProps as ScrollAreaViewportPrimitiveProps,
} from "@rivetjs/cdk/scroll-area";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ScrollAreaVariants } from "../../../styles/src/components/scroll-area/index.ts";
import { scrollAreaVariants } from "../../../styles/src/components/scroll-area/index.ts";
import { scrollShadowVariants } from "../../../styles/src/components/scroll-shadow/index.ts";
import { cx } from "../../../styles/src/utils/tv.ts";
import { splitLive } from "../../utils/live.tsx";

/** The classes of the parts, which are the same for every size and variant. */
const SLOTS = scrollAreaVariants();
const ROOT_SLOTS: Record<string, ReturnType<typeof scrollAreaVariants>> = {};
/** The classes of the area for one look, made once. */
const rootSlots = (size: ScrollAreaSize, variant: ScrollAreaVariant) =>
  (ROOT_SLOTS[`${size}|${variant}`] ??= scrollAreaVariants({ size, variant }));
const SHADOW_CLASS = {
  vertical: scrollShadowVariants({ hideScrollBar: true, orientation: "vertical" }).base(),
  horizontal: scrollShadowVariants({ hideScrollBar: true, orientation: "horizontal" }).base(),
};

/** How thick the scrollbars are: 6 px with `sm`, 10 px with `md`. */
type ScrollAreaSize = NonNullable<ScrollAreaVariants["size"]>;
/** When the scrollbars show: while the pointer is over the area, or always. */
type ScrollAreaVariant = NonNullable<ScrollAreaVariants["variant"]>;
/**
 * In which direction the edges fade: up and down with `true` or `vertical`, to the sides with `horizontal`.
 */
type ScrollAreaShadow = boolean | "vertical" | "horizontal";

/** What the area tells its viewport about the edges. */
interface ScrollAreaContext {
  /** Whether and in which direction the edges fade. */
  shadow?: ScrollAreaShadow;
  /** How wide the fade is, in px. */
  shadowSize?: number;
}

/** Connects the area with the viewport inside. */
const ScrollAreaContext = createContext<ScrollAreaContext>({});

/** Props of the area that scrolls. All of them are read once. */
interface ScrollAreaRootProps extends Omit<ScrollAreaPrimitiveProps, "class" | "type"> {
  /** Added to our classes, and wins over them. The height and the width of the area go here. */
  class?: string;
  /** How thick the scrollbars are: 6 px with `sm`, 10 px with `md`. @default "md" */
  size?: ScrollAreaSize;
  /**
   * When the scrollbars show: with `hover` while the pointer is over the area, or `always`.
   * @default "hover"
   */
  variant?: ScrollAreaVariant;
  /**
   * For the two cases that `variant` does not have, and wins over it: `auto` shows the bars whenever there is
   * more to see, `scroll` only while people scroll.
   */
  type?: ScrollAreaType;
  /**
   * Fades the edges behind which there is more to see: `true` or `vertical`, or `horizontal`. Browsers
   * without scroll timelines show no fade.
   * @default false
   */
  shadow?: ScrollAreaShadow;
  /** How wide the fade of `shadow` is, in px. @default 40 */
  shadowSize?: number;
}

/** An area that scrolls as the browser does, with thin scrollbars of ours drawn on top. */
const ScrollAreaRoot = (props: ScrollAreaRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "size",
    "variant",
    "type",
    "shadow",
    "shadowSize",
  ]);
  const size = local.size ?? "md";
  const variant = local.variant ?? "hover";
  const type: ScrollAreaType = local.type ?? (variant === "always" ? "always" : "hover");
  const context: ScrollAreaContext = { shadow: local.shadow ?? false, shadowSize: local.shadowSize ?? 40 };
  const children = local.children;
  return (
    <ScrollAreaPrimitive
      {...(rest as ScrollAreaPrimitiveProps)}
      type={type}
      class={rootSlots(size, variant).base({ class: local.class })}
      data-slot="scroll-area"
    >
      <Provider token={ScrollAreaContext} value={context}>
        {children}
      </Provider>
    </ScrollAreaPrimitive>
  );
};

/** Props of the part that scrolls. */
interface ScrollAreaViewportProps extends Omit<ScrollAreaViewportPrimitiveProps, "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Holds the content and scrolls it. The scrollbars stand beside it in the area. */
const ScrollAreaViewport = (props: ScrollAreaViewportProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "style"]);
  const context = useContext(ScrollAreaContext);
  const shadow = context.shadow;
  const orientation = shadow === "horizontal" ? "horizontal" : "vertical";
  const cls = SLOTS.viewport({ class: shadow ? cx(SHADOW_CLASS[orientation], local.class) : local.class });
  const style = shadow
    ? { "--scroll-shadow-size": `${context.shadowSize ?? 40}px`, ...local.style }
    : local.style;
  return (
    <ScrollAreaViewportPrimitive
      {...(rest as ScrollAreaViewportPrimitiveProps)}
      class={cls}
      style={style}
      data-slot="scroll-area-viewport"
      data-scroll-shadow-mode={shadow ? "auto" : undefined}
    />
  );
};

/** Props of one scrollbar. `orientation` says which way it scrolls. */
interface ScrollAreaScrollbarProps extends Omit<ScrollAreaScrollbarPrimitiveProps, "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** One scrollbar. A direction without a scrollbar does not scroll, so write two for both. */
const ScrollAreaScrollbar = (props: ScrollAreaScrollbarProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const children = local.children;
  const cls = SLOTS.scrollbar({ class: local.class });
  return (
    <ScrollAreaScrollbarPrimitive
      {...(rest as ScrollAreaScrollbarPrimitiveProps)}
      class={cls}
      data-slot="scroll-area-scrollbar"
    >
      {children ?? <ScrollAreaThumb />}
    </ScrollAreaScrollbarPrimitive>
  );
};

/** Props of the piece of the scrollbar that people drag. */
interface ScrollAreaThumbProps extends Omit<ScrollAreaThumbPrimitiveProps, "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The piece of the scrollbar that people drag. A scrollbar without children has one by itself. */
const ScrollAreaThumb = (props: ScrollAreaThumbProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <ScrollAreaThumbPrimitive
      {...(rest as ScrollAreaThumbPrimitiveProps)}
      class={SLOTS.thumb({ class: local.class })}
      data-slot="scroll-area-thumb"
    />
  );
};

/** Props of the corner between two scrollbars. */
interface ScrollAreaCornerProps extends Omit<ScrollAreaCornerPrimitiveProps, "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Fills the corner where the two scrollbars meet. */
const ScrollAreaCorner = (props: ScrollAreaCornerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <ScrollAreaCornerPrimitive
      {...(rest as ScrollAreaCornerPrimitiveProps)}
      class={SLOTS.corner({ class: local.class })}
      data-slot="scroll-area-corner"
    />
  );
};

export {
  ScrollAreaContext,
  ScrollAreaCorner,
  ScrollAreaRoot,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
};

export type {
  ScrollAreaCornerProps,
  ScrollAreaRootProps,
  ScrollAreaScrollbarProps,
  ScrollAreaShadow,
  ScrollAreaThumbProps,
  ScrollAreaViewportProps,
};
