// API of shadcn/ui Resizable (`apps/v4/registry/new-york-v4/ui/resizable.tsx`, MIT, © shadcn) on react-resizable-panels 4.14.3
// (MIT, © Brian Vaughn) through `@rivetjs/cdk/resizable`.
import {
  Group as GroupPrimitive,
  GroupContext,
  Panel as PanelPrimitive,
  Separator as SeparatorPrimitive,
} from "@rivetjs/cdk/resizable";
import type {
  GroupProps as GroupPrimitiveProps,
  PanelProps as PanelPrimitiveProps,
  SeparatorProps as SeparatorPrimitiveProps,
} from "@rivetjs/cdk/resizable";
import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { GripHorizontal, GripVertical } from "lucide";

import { resizableVariants } from "../../../styles/src/components/resizable/index.ts";

/** Props of the group: which way its panels stand, their sizes and who hears about a new layout. */
interface ResizablePanelGroupProps extends GroupPrimitiveProps {}

/** The box around panels and the handles between them. A panel may hold another group. */
const ResizablePanelGroup = (props: ResizablePanelGroupProps): JSX.Element => {
  const className = resizableVariants().group({ class: props.class as string | undefined });
  return <GroupPrimitive data-slot="resizable-panel-group" {...props} class={className} />;
};

/** Props of a panel: its size, how small and large it may get, and whether it folds. */
interface ResizablePanelProps extends PanelPrimitiveProps {}

/** One part of the group that can get larger and smaller. Its class goes to the element around the content. */
const ResizablePanel = (props: ResizablePanelProps): JSX.Element => {
  const className = resizableVariants().panel({ class: props.class as string | undefined });
  return <PanelPrimitive data-slot="resizable-panel" {...props} class={className} />;
};

/** The dots that fit the group around: two columns between panels side by side, two rows between stacked ones. */
const useGrip = (): typeof GripVertical =>
  useContext(GroupContext)?.orientation === "vertical" ? GripHorizontal : GripVertical;

/** Props of the mark that shows where to take hold. */
interface ResizableIndicatorProps {
  /** Mark when there are no children: a rounded `pill` or the `drag` dots. @default "pill" */
  type?: "pill" | "drag";
  /** Content of yours in place of the mark. */
  children?: JSX.Element;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The mark in a handle that shows where to take hold. Put it in a `ResizableHandle` to set it yourself. */
const ResizableIndicator = (props: ResizableIndicatorProps): JSX.Element => {
  const type = props.type ?? "pill";
  const className = resizableVariants({ indicator: type }).indicator({ class: props.class });
  const grip = useGrip();
  const children = props.children;
  return (
    <div class={className} data-slot="resizable-indicator" data-type={type} aria-hidden="true">
      {children ?? (type === "drag" ? <Icon icon={grip} /> : null)}
    </div>
  );
};

/** Props of the handle: how its line looks and what marks it. */
interface ResizableHandleProps extends SeparatorPrimitiveProps {
  /**
   * Look of the handle: `line` (1px separator, default), `drag` (line + grip chip), `pill` (line + rounded pill) or `handle`
   * (a standalone pill, no line).
   */
  type?: "line" | "drag" | "pill" | "handle";
  /** Color of the line: the `separator` (default), `separator-secondary` or `separator-tertiary` token. */
  variant?: "primary" | "secondary" | "tertiary";
  /** Shows the drag dots inline on the line (`ResizableIndicator type="drag"`). */
  withIndicator?: boolean;
  /** Shows the grip chip on the line (shadcn `withHandle`; the same chip as `type="drag"`). */
  withHandle?: boolean;
}

/** Picks the mark on the line of a handle. The `drag` look has a chip of its own instead. */
const markOf = (type: ResizableHandleProps["type"], withIndicator = false): "pill" | "drag" | undefined => {
  if (type === "pill" || type === "handle") return "pill";
  return withIndicator ? "drag" : undefined;
};

/** The line between two panels that people drag, or move with the arrow keys. */
const ResizableHandle = (props: ResizableHandleProps): JSX.Element => {
  const { type: givenType, variant, withHandle, withIndicator, ...rest } = props;
  const type = givenType ?? (withHandle ? "drag" : "line");
  const slots = resizableVariants({ type, variant: variant ?? "primary" });
  const className = slots.handle({ class: props.class as string | undefined });
  const gripClass = slots.handleGrip();
  const grip = useGrip();
  const mark = markOf(type, withIndicator);
  const children = props.children;
  return (
    <SeparatorPrimitive data-slot="resizable-handle" data-type={type} {...rest} class={className}>
      {children ??
        (type === "drag" ? (
          <div class={gripClass} data-slot="resizable-handle-grip">
            <Icon icon={grip} />
          </div>
        ) : (
          mark && <ResizableIndicator type={mark} />
        ))}
    </SeparatorPrimitive>
  );
};

export { ResizableHandle, ResizableIndicator, ResizablePanel, ResizablePanelGroup };

export type { ResizableHandleProps, ResizableIndicatorProps, ResizablePanelGroupProps, ResizablePanelProps };
