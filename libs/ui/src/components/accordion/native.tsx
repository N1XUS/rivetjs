// Ported from HeroUI v3.2.6 packages/react/src/components/accordion/accordion.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
// The parts of an accordion without any script: the browser opens and closes `<details>`, `accordion.css` draws `[open]`.
import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import { createId } from "@rivetjs/runtime/id";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronDown } from "lucide";

import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { nativeAttrs, nativeProps } from "../../utils/native.ts";
import { SurfaceContext } from "../surface/index.ts";
import { AccordionContext, NativeItemContext, slotsFor, slotsOf, surfaceOf } from "./context.ts";
import type { NativeAccordion } from "./context.ts";
import type {
  AccordionHeadingProps,
  AccordionIndicatorSvgProps,
  AccordionItemProps,
  AccordionPanelProps,
  AccordionRootProps,
  AccordionTriggerProps,
} from "./props.ts";

// @rivet-class-resolvers slotsFor slotsOf

/**
 * The props of a root that needs no script. `defaultExpandedKeys` is not among them: a component around the accordion that starts
 * later would write `open` again, over what people have opened since.
 */
const ROOT_PROPS = new Set([
  "children",
  "class",
  "variant",
  "hideSeparator",
  "allowsMultipleExpanded",
  "isDisabled",
  "id",
]);

/** Decides whether this accordion needs no script. The build has to have proved it, and the props have to agree. */
export const nativeAccordionOf = (props: AccordionRootProps): NativeAccordion | null => {
  if (!nativeProps(props, ROOT_PROPS)) return null;
  const isDisabled = !!props.isDisabled;
  if (props.allowsMultipleExpanded) return { isDisabled };
  return { name: props.id != null ? `${props.id}-group` : createId(), isDisabled };
};

/** Props of a part that hands over to its version without script. */
interface NativePartProps<Props> {
  /** Everything the app gave to the part. */
  given: Props;
}

/** Props of the group without script. */
interface NativeRootProps extends NativePartProps<AccordionRootProps> {
  /** What the items need to know. */
  native: NativeAccordion;
}

/** The group of all items, a plain element. */
export const NativeRoot = (props: NativeRootProps): JSX.Element => {
  const { given, native } = props;
  const variant = given.variant ?? "__none";
  const hideSeparator = given.hideSeparator ?? false;
  const outer = useContext(SurfaceContext);
  return (
    <Provider token={AccordionContext} value={{ variant, hideSeparator, native }}>
      <Provider token={SurfaceContext} value={{ variant: surfaceOf(variant, outer.variant) }}>
        <div
          {...nativeAttrs(given)}
          data-slot="accordion"
          id={given.id != null ? String(given.id) : undefined}
          class={composeTwRenderProps(given.class as never, slotsFor(variant).base()) as string}
          data-disabled={native.isDisabled ? "true" : undefined}
          data-native=""
        >
          {given.children as Content}
        </div>
      </Provider>
    </Provider>
  );
};

/** Props of an item without script. */
interface NativeItemProps extends NativePartProps<AccordionItemProps> {
  /** What the root says about all items. */
  native: NativeAccordion;
}

/** One item, a `<details>` that starts closed. */
export const NativeItem = (props: NativeItemProps): JSX.Element => {
  const { given, native } = props;
  const context = useContext(AccordionContext);
  const isDisabled = native.isDisabled || !!given.isDisabled;
  const item = { id: createId(), isDisabled };
  return (
    <details
      {...nativeAttrs(given)}
      class={composeTwRenderProps(given.class as never, slotsOf(context)?.item()) as string}
      data-hide-separator={context.hideSeparator ? "true" : undefined}
      data-slot="accordion-item"
      id={given.id != null ? String(given.id) : undefined}
      name={native.name}
      data-disabled={isDisabled ? "true" : undefined}
    >
      <Provider token={NativeItemContext} value={item}>
        {given.children as Content}
      </Provider>
    </details>
  );
};

/** The `<summary>` that the browser toggles, with the heading in it. */
export const NativeHeading = (props: NativePartProps<AccordionHeadingProps>): JSX.Element => {
  const { given } = props;
  const isDisabled = useContext(NativeItemContext)?.isDisabled;
  return (
    <summary
      class="accordion__summary"
      data-nc=""
      tabIndex={isDisabled ? -1 : undefined}
      aria-disabled={isDisabled ? "true" : undefined}
    >
      <NativeHeadingLevel given={given} />
    </summary>
  );
};

/** The heading element of the wanted level, 3 unless the app says otherwise. */
const NativeHeadingLevel = (props: NativePartProps<AccordionHeadingProps>): JSX.Element => {
  const { given } = props;
  const cls = composeSlotClassName(slotsOf(useContext(AccordionContext))?.heading, given.class);
  const children = given.children as Content;
  switch (given.level) {
    case 1:
      return (
        <h1 class={cls} data-slot="accordion-heading">
          {children}
        </h1>
      );
    case 2:
      return (
        <h2 class={cls} data-slot="accordion-heading">
          {children}
        </h2>
      );
    case 4:
      return (
        <h4 class={cls} data-slot="accordion-heading">
          {children}
        </h4>
      );
    case 5:
      return (
        <h5 class={cls} data-slot="accordion-heading">
          {children}
        </h5>
      );
    case 6:
      return (
        <h6 class={cls} data-slot="accordion-heading">
          {children}
        </h6>
      );
    default:
      return (
        <h3 class={cls} data-slot="accordion-heading">
          {children}
        </h3>
      );
  }
};

/** The words of the trigger. The `<summary>` around them is what gets pressed. */
export const NativeTrigger = (props: NativePartProps<AccordionTriggerProps>): JSX.Element => {
  const { given } = props;
  const context = useContext(AccordionContext);
  const item = useContext(NativeItemContext);
  return (
    <span
      class={composeTwRenderProps(given.class as never, slotsOf(context)?.trigger()) as string}
      data-slot="accordion-trigger"
      id={item ? `${item.id}-trigger` : undefined}
      data-disabled={item?.isDisabled ? "true" : undefined}
    >
      {given.children as Content}
    </span>
  );
};

/** The sign of the item. `accordion.css` turns it with `[open]`. */
export const NativeIndicator = (props: NativePartProps<AccordionIndicatorSvgProps>): JSX.Element => {
  const [local, rest] = splitLive(props.given, ["children", "class"]);
  const cls = composeSlotClassName(slotsOf(useContext(AccordionContext))?.indicator, local.class);
  if (!local.children)
    return (
      <Icon icon={ChevronDown} size={16} class={cls} data-slot="accordion-indicator" {...(rest as {})} />
    );
  return (
    <span {...(rest as {})} class={cls} data-slot="accordion-indicator">
      {local.children}
    </span>
  );
};

/** The part that opens, named by its trigger for screen readers. */
export const NativePanel = (props: NativePartProps<AccordionPanelProps>): JSX.Element => {
  const { given } = props;
  const context = useContext(AccordionContext);
  const item = useContext(NativeItemContext);
  return (
    <div
      class={composeTwRenderProps(given.class as never, slotsOf(context)?.panel()) as string}
      data-slot="accordion-panel"
      id={item ? `${item.id}-panel` : undefined}
      role="group"
      aria-labelledby={item ? `${item.id}-trigger` : undefined}
    >
      {given.children as Content}
    </div>
  );
};
