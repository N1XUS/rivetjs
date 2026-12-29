import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import { DialogTrigger as DialogTriggerPrimitive, OverlayTriggerStateContext } from "@rivetjs/cdk/dialog";
import type { PressEvent } from "@rivetjs/cdk/interactions/press";
import { Popover as PopoverPrimitive } from "@rivetjs/cdk/popover";
import type { PopoverProps as PopoverPrimitiveProps, PopoverRenderProps } from "@rivetjs/cdk/popover";
import { attachPanelMotion } from "@rivetjs/cdk/panel-motion";
import { attachRowMark } from "@rivetjs/cdk/row-mark";
import { closeOverlay } from "@rivetjs/cdk/state/overlays";
import type { OverlayTriggerState } from "@rivetjs/cdk/state/overlays";
import { createContext, useContext, type Signal } from "@rivetjs/reactivity";
import { Provider, clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { floatingTocVariants } from "../../../styles/src/components/floating-toc/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";

const SLOTS = floatingTocVariants();

/** What the root shares with its parts, so that bars and list know their side. */
interface FloatingTocContext {
  /** The side of the page the bars stand on. */
  placement?: "left" | "right";
  /** What opens the list. After a press the page behind waits until it is closed. */
  triggerMode?: "hover" | "press";
}

const FloatingTocContext = createContext<FloatingTocContext>({});

/** Props of the bars and their list as a whole. */
interface FloatingTocRootProps {
  /** The side of the page the bars stand on. The list opens to the other one. @default "right" */
  placement?: "left" | "right";
  /** What opens the list: the pointer over the bars, or a press on them. @default "hover" */
  triggerMode?: "hover" | "press";
  /** Whether the list is open: a value or a two-way Signal. */
  isOpen?: boolean | Signal<boolean>;
  /** Shows the list at the start, while you do not set `isOpen`. @default false */
  defaultOpen?: boolean;
  /** Called with the new state when the list opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /**
   * How long the pointer has to rest on the bars before the list opens, in ms. Only with `"hover"`.
   *
   * @default 200
   */
  openDelay?: number;
  /** How long the list stays after the pointer has left, in ms. Only with `"hover"`. @default 300 */
  closeDelay?: number;
  /** `FloatingToc.Trigger` with the bars and `FloatingToc.Content` with the list. */
  children?: Content;
}

/** The sections of a long page as short bars at its side, which open into a list of their names. */
const FloatingTocRoot = (props: FloatingTocRootProps): JSX.Element => {
  const [local] = splitLive(props, [
    "children",
    "placement",
    "triggerMode",
    "isOpen",
    "defaultOpen",
    "onOpenChange",
    "openDelay",
    "closeDelay",
  ]);
  const placement = local.placement ?? "right";
  const triggerMode = local.triggerMode ?? "hover";
  const value: FloatingTocContext = { placement, triggerMode };
  /** The markup, in a function because the parts in it read the context. */
  const content = () => (
    <DialogTriggerPrimitive
      trigger={triggerMode}
      delay={local.openDelay ?? 200}
      closeDelay={local.closeDelay ?? 300}
      isOpen={local.isOpen as never}
      defaultOpen={local.defaultOpen}
      onOpenChange={local.onOpenChange}
    >
      {local.children}
    </DialogTriggerPrimitive>
  );
  return (
    <Provider token={FloatingTocContext} value={value}>
      {content()}
    </Provider>
  );
};

/** Props of the button with the bars, those of the cdk `Button`. */
interface FloatingTocTriggerProps extends ButtonPrimitiveProps {
  /** One `FloatingToc.Bar` for each section. */
  children?: Content;
}

/** The stack of bars at the side of the page, a button that opens the list. */
const FloatingTocTrigger = (props: FloatingTocTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const context = useContext(FloatingTocContext);
  const cls = composeTwRenderProps(local.class as never, SLOTS.trigger()) as
    string | ((values: ButtonRenderProps) => string);
  return (
    <ButtonPrimitive
      aria-label="Table of contents"
      data-slot="floating-toc-trigger"
      data-placement={context.placement ?? "right"}
      {...(rest as object)}
      class={cls as never}
    >
      {local.children as never}
    </ButtonPrimitive>
  );
};

/** Props of one bar in the stack. */
interface FloatingTocBarProps extends Omit<JSX.IntrinsicElements["span"], "class" | "children"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Whether this is the section somebody reads now. Its bar is longer. @default false */
  active?: boolean;
  /** How deep the section lies, from 1 at the top. Deeper bars are shorter. @default 1 */
  level?: number;
}

/** One section as a short bar. It is hidden from screen readers, which get the list. */
const FloatingTocBar = (props: FloatingTocBarProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "active", "level"]);
  return (
    <span
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.bar, local.class)}
      data-slot="floating-toc-bar"
      data-active={local.active ? "true" : undefined}
      style={{ "--floating-toc-level": String(local.level ?? 1) }}
      {...rest}
    />
  );
};

/** Props of the panel with the list, those of the cdk `Popover`. */
interface FloatingTocContentProps extends Omit<
  PopoverPrimitiveProps,
  "children" | "isOpen" | "defaultOpen" | "onOpenChange" | "triggerRef" | "motion" | "drillIn"
> {
  /** One `FloatingToc.Item` for each section. */
  children?: Content;
  /**
   * Lets the panel come out of the bars and go back into them, and one mark follow the pointer. `false`: a
   * short fade, as styles alone can do it. Read once.
   *
   * @default true
   */
  isAnimated?: boolean;
}

/** What scrolls in the panel. A component of its own, because it only exists while the panel is open. */
const FloatingTocList = (props: {
  /** Whether one mark follows the pointer from row to row. */
  isAnimated: boolean;
  /** The rows of the list, one for each section. */
  children?: Content;
}): JSX.Element => {
  const list = ref<HTMLDivElement>();
  if (props.isAnimated)
    clientEffect(
      () => {
        const element = list();
        if (!element) return;
        const mark = attachRowMark(element, { rows: '[data-slot="floating-toc-item"]' });
        return () => mark.destroy();
      },
      { when: "interaction" },
    );
  return (
    <div ref={list} class={SLOTS.list()} data-slot="floating-toc-list">
      {props.children}
    </div>
  );
};

/** The panel with the names of the sections, beside the bars. */
const FloatingTocContent = (props: FloatingTocContentProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, ["class", "children", "offset", "placement", "isAnimated"]);
  const context = useContext(FloatingTocContext);
  const cls = composeTwRenderProps(local.class as never, SLOTS.content()) as
    string | ((values: PopoverRenderProps) => string);
  const isAnimated = local.isAnimated !== false;
  const placement = local.placement ?? (context.placement === "left" ? "right top" : "left top");
  return (
    <PopoverPrimitive
      data-slot="floating-toc-content"
      isNonModal={context.triggerMode !== "press"}
      {...(rest as object)}
      class={cls as never}
      offset={local.offset ?? 8}
      placement={placement as never}
      motion={isAnimated ? attachPanelMotion : undefined}
    >
      <FloatingTocList isAnimated={isAnimated}>{local.children}</FloatingTocList>
    </PopoverPrimitive>
  );
};

/** Props of one row in the list, those of the cdk `Button`. */
interface FloatingTocItemProps extends ButtonPrimitiveProps {
  /** Whether this is the section somebody reads now, which marks its row. @default false */
  active?: boolean;
  /** How deep the section lies, from 1 at the top. Deeper rows stand further in. @default 1 */
  level?: number;
  /** The name of the section, as it stands on the page. */
  children?: Content;
}

/** One section in the list. A press closes the list, `onPress` is where the app scrolls to it. */
const FloatingTocItem = (props: FloatingTocItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "active", "level", "onPress"]);
  const state = useContext(OverlayTriggerStateContext) as OverlayTriggerState | null | undefined;
  const cls = composeTwRenderProps(local.class as never, SLOTS.item()) as
    string | ((values: ButtonRenderProps) => string);
  const handlers = {
    /** Runs the handler of the app, then closes the list. */
    onPress: (e: PressEvent) => {
      local.onPress?.(e);
      // Both modes: in hover mode focus stays inside the list after a press, which would hold it open.
      if (state) closeOverlay(state);
    },
  };
  return (
    <ButtonPrimitive
      data-slot="floating-toc-item"
      data-active={local.active ? "true" : undefined}
      aria-current={local.active ? "location" : undefined}
      style={{ "--floating-toc-level": String(local.level ?? 1) }}
      {...(rest as object)}
      {...handlers}
      class={cls as never}
    >
      {local.children as never}
    </ButtonPrimitive>
  );
};

export { FloatingTocRoot, FloatingTocTrigger, FloatingTocBar, FloatingTocContent, FloatingTocItem };
export type {
  FloatingTocRootProps,
  FloatingTocTriggerProps,
  FloatingTocBarProps,
  FloatingTocContentProps,
  FloatingTocItemProps,
};
