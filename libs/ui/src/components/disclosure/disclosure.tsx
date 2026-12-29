// Ported from HeroUI v3.2.6 packages/react/src/components/disclosure/disclosure.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button } from "@rivetjs/cdk/button";
import type { ButtonProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import {
  DisclosurePanel,
  Disclosure as DisclosurePrimitive,
  DisclosureStateContext,
} from "@rivetjs/cdk/disclosure";
import type {
  DisclosurePanelProps,
  DisclosurePanelRenderProps,
  DisclosureProps,
  DisclosureRenderProps,
} from "@rivetjs/cdk/disclosure";
import { Heading as DisclosureHeadingPrimitive } from "@rivetjs/cdk/heading";
import type { HeadingProps as DisclosureHeadingPrimitiveProps } from "@rivetjs/cdk/heading";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronDown } from "lucide";

import type { DisclosureVariants } from "../../../styles/src/components/disclosure/index.ts";
import { disclosureVariants } from "../../../styles/src/components/disclosure/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";

/** What the disclosure tells its parts. Empty for parts that stand outside of a `Disclosure`. */
type DisclosureContext = {
  /** Set inside of a `Disclosure`: parts outside of one take only the classes of the app. */
  inDisclosure?: boolean;
};

/** Connects the disclosure with the parts inside. */
const DisclosureContext = createContext<DisclosureContext>({});

/** The functions that give the class of each part. */
type DisclosureSlots = ReturnType<typeof disclosureVariants>;
let SLOTS: DisclosureSlots | undefined;
/** The classes for a part, `undefined` outside of a `Disclosure`. */
const slotsOf = (context: DisclosureContext): DisclosureSlots | undefined =>
  context.inDisclosure ? (SLOTS ??= disclosureVariants({})) : undefined;

const ROOT_CONTEXT: DisclosureContext = { inDisclosure: true };

/** The value of a `data-*` attribute that is there or not. */
const dataAttr = (condition: boolean | undefined): "true" | undefined => (condition ? "true" : undefined);

/** Props of the section that opens and closes. */
interface DisclosureRootProps extends DisclosureProps, DisclosureVariants {}

/** A section with a heading that opens and closes the text below it. */
const DisclosureRoot = (props: DisclosureRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  /** Our class and the one of the app, which may depend on the state of the section. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(ROOT_CONTEXT)!.base()) as
      string | ((v: DisclosureRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: DisclosureRenderProps) => renderClass(classOf(), values)
    : classOf();
  /** The section itself, made inside of the provider so that its parts find the context. */
  const content = () => (
    <DisclosurePrimitive data-slot="disclosure" {...rest} class={cls as never}>
      {local.children}
    </DisclosurePrimitive>
  );

  return (
    <Provider token={DisclosureContext} value={ROOT_CONTEXT}>
      {content()}
    </Provider>
  );
};

/** Props of the heading around the button. `level` picks `h1` to `h6`. */
interface DisclosureHeadingProps extends DisclosureHeadingPrimitiveProps {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The heading of the section, which holds the `Disclosure.Trigger`. Screen readers list it as a heading. */
const DisclosureHeading = (props: DisclosureHeadingProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(DisclosureContext);

  return (
    <DisclosureHeadingPrimitive
      class={composeSlotClassName(slotsOf(context)?.heading, local.class)}
      data-slot="disclosure-heading"
      {...rest}
    >
      {local.children}
    </DisclosureHeadingPrimitive>
  );
};

/** Props of the button in the heading. */
interface DisclosureTriggerProps extends ButtonProps {}

/** The button that opens and closes the section. */
const DisclosureTrigger = (props: DisclosureTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(DisclosureContext);
  /** Our class and the one of the app, which may depend on the state of the button. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.trigger()) as
      string | ((v: ButtonRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: ButtonRenderProps) => renderClass(classOf(), values)
    : classOf();

  return (
    <Button class={cls as never} data-slot="disclosure-trigger" slot="trigger" {...rest}>
      {local.children}
    </Button>
  );
};

/** Props of the panel that opens and closes. */
interface DisclosureContentProps extends DisclosurePanelProps {}

/** The panel below the heading. Its height runs open and closed; put a `Disclosure.Body` in it. */
const DisclosureContent = (props: DisclosureContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(DisclosureContext);
  const state = useContext(DisclosureStateContext)!;
  /** Our class and the one of the app, which may depend on the state of the panel. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.content()) as
      string | ((v: DisclosurePanelRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: DisclosurePanelRenderProps) => renderClass(classOf(), values)
    : classOf();

  return (
    <DisclosurePanel
      class={cls as never}
      {...({
        /** `"true"` while the section is open. */
        "data-expanded": () => dataAttr(state.isExpanded()),
      } as {})}
      data-slot="disclosure-content"
      {...rest}
    >
      {local.children}
    </DisclosurePanel>
  );
};

/** Props of the space for the text of the section. */
interface DisclosureBodyContentProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** What stands in this part, in your order. */
  children?: Content;
  /** Goes to the box around the text, inside of the padding of the body. */
  class?: string;
}

/** Props of the body that is drawn as a `div`, the default. */
type DisclosureBodyDivProps = DisclosureBodyContentProps &
  Omit<JSX.IntrinsicElements["div"], keyof DisclosureBodyContentProps>;

/** The text of the section with its padding. It stands in the panel, so that the padding closes with it. */
const DisclosureBody = <E extends keyof JSX.IntrinsicElements = "div">(
  props: DisclosureBodyContentProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as DisclosureBodyDivProps, ["children", "class"]);
  const context = useContext(DisclosureContext);

  return (
    <dom.div class={slotsOf(context)?.body({})} data-slot="disclosure-body" {...rest}>
      <div class={composeSlotClassName(slotsOf(context)?.bodyInner, local.class)}>{local.children}</div>
    </dom.div>
  );
};

/** Props of the arrow that shows whether the section is open. */
interface DisclosureIndicatorProps<E extends keyof JSX.IntrinsicElements = "svg"> extends DOMRenderProps<
  E,
  undefined
> {
  /** An icon of yours in place of the arrow. It turns too. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the arrow that is drawn as an `svg`, the default. */
type DisclosureIndicatorSvgProps = DisclosureIndicatorProps &
  Omit<JSX.IntrinsicElements["svg"], keyof DisclosureIndicatorProps>;

/** The arrow in the button, which turns over when the section opens. */
const DisclosureIndicator = <E extends keyof JSX.IntrinsicElements = "svg">(
  props: DisclosureIndicatorProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as DisclosureIndicatorSvgProps, ["children", "class"]);
  const state = useContext(DisclosureStateContext)!;
  const context = useContext(DisclosureContext);
  /** `"true"` while the section is open, for the styles that turn the arrow. */
  const expanded = () => dataAttr(state.isExpanded());

  if (local.children) {
    return (
      <span
        {...(rest as {})}
        data-expanded={expanded()}
        class={composeSlotClassName(slotsOf(context)?.indicator, local.class)}
        data-slot="disclosure-indicator"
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
      data-slot="disclosure-indicator"
      {...(rest as {})}
    />
  );
};

export {
  DisclosureRoot,
  DisclosureHeading,
  DisclosureTrigger,
  DisclosureContent,
  DisclosureBody,
  DisclosureIndicator,
};

export type {
  DisclosureRootProps,
  DisclosureContentProps,
  DisclosureHeadingProps,
  DisclosureTriggerProps,
  DisclosureIndicatorProps,
  DisclosureBodyContentProps,
  DisclosureBodyDivProps,
  DisclosureIndicatorSvgProps,
};
