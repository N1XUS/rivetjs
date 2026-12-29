// Ported from HeroUI v3.2.6 packages/react/src/components/accordion/accordion.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button } from "@rivetjs/cdk/button";
import type { ButtonRenderProps } from "@rivetjs/cdk/button";
import {
  Disclosure,
  DisclosureGroup,
  DisclosurePanel,
  DisclosureStateContext,
} from "@rivetjs/cdk/disclosure";
import type {
  DisclosureGroupRenderProps,
  DisclosurePanelRenderProps,
  DisclosureRenderProps,
} from "@rivetjs/cdk/disclosure";
import { Heading as DisclosureHeading } from "@rivetjs/cdk/heading";
import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronDown } from "lucide";

import type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { SurfaceContext } from "../surface/index.ts";
import { AccordionContext, slotsFor, slotsOf, surfaceOf } from "./context.ts";
import type { AccordionContextValue, AccordionVariant } from "./context.ts";
import {
  nativeAccordionOf,
  NativeHeading,
  NativeIndicator,
  NativeItem,
  NativePanel,
  NativeRoot,
  NativeTrigger,
} from "./native.tsx";
import type {
  AccordionBodyDivProps,
  AccordionBodyProps,
  AccordionHeadingProps,
  AccordionIndicatorProps,
  AccordionIndicatorSvgProps,
  AccordionItemProps,
  AccordionPanelProps,
  AccordionRootProps,
  AccordionTriggerProps,
} from "./props.ts";

// The build looks for the parts of this line in this file: they have to stay together.
// @rivet-native AccordionRoot(children,class,variant,hideSeparator,allowsMultipleExpanded,isDisabled,id) AccordionItem(children,class,id,isDisabled) AccordionHeading(children,class,level) AccordionTrigger(children,class) AccordionPanel(children,class) AccordionIndicator(children,class) AccordionBody(children,class)
// @rivet-class-resolvers slotsFor slotsOf

/** A `class` for a cdk part, which may depend on the state of that part. */
type StateClass<State> = string | ((state: State) => string);

/** Holds the items and which of them are open. Without any handler or live prop it is plain `<details>` and ships no script. */
export const AccordionRoot = (props: AccordionRootProps): JSX.Element => {
  const native = nativeAccordionOf(props);
  if (native) return <NativeRoot given={props} native={native} />;
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "hideSeparator",
    "variant",
    "$native" as never,
  ]);
  const outerSurface = useContext(SurfaceContext);
  /** The look, with a name for none, as no variant and no accordion are not the same for a part. */
  const variant = (): AccordionVariant => local.variant ?? "__none";
  const context: AccordionContextValue = {
    get variant() {
      return variant();
    },
    get hideSeparator() {
      return local.hideSeparator ?? false;
    },
  };
  const surface: Pick<SurfaceVariants, "variant"> = {
    get variant() {
      return surfaceOf(variant(), outerSurface.variant);
    },
  };
  /** Our class and the one of the app. */
  const classOf = () =>
    composeTwRenderProps(
      local.class as never,
      slotsFor(variant()).base(),
    ) as StateClass<DisclosureGroupRenderProps>;
  const cls = hasLiveProp(local, ["class", "variant"])
    ? (state: DisclosureGroupRenderProps) => renderClass(classOf(), state)
    : classOf();
  /** A function, as JSX makes its elements at once and they have to be made inside the providers. */
  const content = () => (
    <DisclosureGroup class={cls as never} data-slot="accordion" {...rest}>
      {local.children}
    </DisclosureGroup>
  );
  return (
    <Provider token={AccordionContext} value={context}>
      <Provider token={SurfaceContext} value={surface}>
        {content()}
      </Provider>
    </Provider>
  );
};

/** One question with its answer, open or closed. */
export const AccordionItem = (props: AccordionItemProps): JSX.Element => {
  const context = useContext(AccordionContext);
  if (context.native) return <NativeItem given={props} native={context.native} />;
  const [local, rest] = splitLive(props, ["children", "class"]);
  /** Our class and the one of the app. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.item()) as StateClass<DisclosureRenderProps>;
  const cls = hasLiveProp(local, ["class"])
    ? (state: DisclosureRenderProps) => renderClass(classOf(), state)
    : classOf();
  /** Takes the line below the item away in the css. */
  const hidesSeparator = () => (context.hideSeparator ? "true" : undefined);
  return (
    <Disclosure
      class={cls as never}
      {...({ "data-hide-separator": hidesSeparator } as {})}
      data-slot="accordion-item"
      {...rest}
    >
      {local.children}
    </Disclosure>
  );
};

/** Shows whether the item is open: a chevron that turns, or a sign of yours in a `span`. */
export const AccordionIndicator = <E extends keyof JSX.IntrinsicElements = "svg">(
  props: AccordionIndicatorProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const context = useContext(AccordionContext);
  if (context.native) return <NativeIndicator given={props as AccordionIndicatorSvgProps} />;
  const [local, rest] = splitLive(props as AccordionIndicatorSvgProps, ["children", "class"]);
  const state = useContext(DisclosureStateContext)!;
  /** Turns the sign in the css. */
  const expanded = () => (state.isExpanded() ? "true" : undefined);
  if (local.children) {
    return (
      <span
        {...(rest as {})}
        data-expanded={expanded()}
        class={composeSlotClassName(slotsOf(context)?.indicator, local.class)}
        data-slot="accordion-indicator"
      >
        {local.children}
      </span>
    );
  }
  return (
    <Icon
      icon={ChevronDown}
      size={16}
      class={composeSlotClassName(slotsOf(context)?.indicator, local.class)}
      {...({ "data-expanded": expanded } as {})}
      data-slot="accordion-indicator"
      {...(rest as {})}
    />
  );
};

/** The heading around the trigger, for the outline of the page. */
export const AccordionHeading = (props: AccordionHeadingProps): JSX.Element => {
  const context = useContext(AccordionContext);
  if (context.native) return <NativeHeading given={props} />;
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <DisclosureHeading
      class={composeSlotClassName(slotsOf(context)?.heading, local.class)}
      data-slot="accordion-heading"
      {...rest}
    />
  );
};

/** The button that opens and closes the item. */
export const AccordionTrigger = (props: AccordionTriggerProps): JSX.Element => {
  const context = useContext(AccordionContext);
  if (context.native) return <NativeTrigger given={props} />;
  const [local, rest] = splitLive(props, ["children", "class"]);
  /** Our class and the one of the app. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.trigger()) as StateClass<ButtonRenderProps>;
  const cls = hasLiveProp(local, ["class"])
    ? (state: ButtonRenderProps) => renderClass(classOf(), state)
    : classOf();
  return (
    <Button class={cls as never} data-slot="accordion-trigger" slot="trigger" {...rest}>
      {local.children}
    </Button>
  );
};

/** The space around the words of a panel. */
export const AccordionBody = <E extends keyof JSX.IntrinsicElements = "div">(
  props: AccordionBodyProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as AccordionBodyDivProps, ["children", "class"]);
  const context = useContext(AccordionContext);
  return (
    <dom.div class={slotsOf(context)?.body({})} data-slot="accordion-body" {...rest}>
      <div class={composeSlotClassName(slotsOf(context)?.bodyInner, local.class)}>{local.children}</div>
    </dom.div>
  );
};

/** The part that opens and closes, with its height in motion. */
export const AccordionPanel = (props: AccordionPanelProps): JSX.Element => {
  const context = useContext(AccordionContext);
  if (context.native) return <NativePanel given={props} />;
  const [local, rest] = splitLive(props, ["children", "class"]);
  const state = useContext(DisclosureStateContext)!;
  /** Our class and the one of the app. */
  const classOf = () =>
    composeTwRenderProps(
      local.class as never,
      slotsOf(context)?.panel(),
    ) as StateClass<DisclosurePanelRenderProps>;
  const cls = hasLiveProp(local, ["class"])
    ? (values: DisclosurePanelRenderProps) => renderClass(classOf(), values)
    : classOf();
  /** Tells the css that the item is open. */
  const expanded = () => (state.isExpanded() ? "true" : undefined);
  return (
    <DisclosurePanel
      class={cls as never}
      {...({ "data-expanded": expanded } as {})}
      data-slot="accordion-panel"
      {...rest}
    >
      {local.children}
    </DisclosurePanel>
  );
};
