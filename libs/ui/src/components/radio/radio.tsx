// Ported from HeroUI v3.2.6 packages/react/src/components/radio/radio.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  RadioButton as RadioButtonPrimitive,
  RadioField as RadioFieldPrimitive,
} from "@rivetjs/cdk/radio-group";
import type {
  RadioButtonProps as RadioButtonPrimitiveProps,
  RadioButtonRenderProps,
  RadioFieldProps as RadioFieldPrimitiveProps,
  RadioFieldRenderProps,
} from "@rivetjs/cdk/radio-group";
import { LabelContext } from "@rivetjs/cdk/label";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import { radioVariants } from "../../../styles/src/components/radio/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive, renderChildren } from "../../utils/live.tsx";
import { DescriptionRoot } from "../description/description.tsx";
import { DEV } from "#dev";

const LABEL_SPAN_CONTEXT = { elementType: "span" as const };

/** What the root shares with the parts inside. Empty for parts that stand outside of a `Radio`. */
interface RadioContext {
  /** Set inside of a `Radio`: parts outside of one take only the classes of the app. */
  inRadio?: true;
  /** What the radio knows of itself, such as chosen or disabled, for a mark that draws itself from it. */
  state?: RadioFieldRenderProps;
}

/** Connects the root with the circle and the dot inside. */
const RadioContext = createContext<RadioContext>({});

/** The functions that give the class of each part. */
type RadioSlots = ReturnType<typeof radioVariants>;

/** The classes of all parts, made once for the first radio of the page. */
let SLOTS: RadioSlots | undefined;
/** Gives the classes of all parts, and makes them the first time it is asked. */
const slotsFor = (): RadioSlots => (SLOTS ??= radioVariants());

/** Gives a part its classes, or `undefined` when it stands outside of a `Radio`. */
const slotsOf = (context: RadioContext): RadioSlots | undefined => (context.inRadio ? slotsFor() : undefined);

/** Props of one choice: its `value`, its words, and whether it can be chosen. */
interface RadioRootProps extends RadioFieldPrimitiveProps {
  /** The words beside the circle. Only without `children`. */
  label?: Content;
  /** A line of help under the words. Only without `children`. */
  description?: Content;

  /** The name under which the form sends the choice. As a rule the group gives it. */
  name?: string;
}

/** One choice with its circle, its words and its help. The group around it keeps which one is chosen. */
const RadioRoot = (props: RadioRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "description", "label"]);
  if (DEV && local.children !== undefined) DEV.shorthandIgnored("Radio", local, ["label", "description"]);
  const live = hasLiveProp(local, ["class"]);
  /** The class of the radio, ours and the app's together. */
  const classOf = (): string | ((values: RadioFieldRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsFor().base());
  const cls = live ? (values: RadioFieldRenderProps) => renderClass(classOf(), values) : classOf();

  return (
    <RadioFieldPrimitive
      data-slot="radio"
      {...(rest as Omit<RadioFieldPrimitiveProps, "children" | "class">)}
      class={cls as never}
    >
      {(state: RadioFieldRenderProps) => {
        const contextValue: RadioContext = { inRadio: true, state };
        return (
          <Provider token={RadioContext} value={contextValue}>
            {local.children === undefined ? (
              <>
                <RadioContent>
                  <RadioControl>
                    <RadioIndicator />
                  </RadioControl>
                  {local.label}
                </RadioContent>
                {local.description !== undefined && <DescriptionRoot>{local.description}</DescriptionRoot>}
              </>
            ) : (
              renderChildren(local.children, state)
            )}
          </Provider>
        );
      }}
    </RadioFieldPrimitive>
  );
};

/** Props of the part that can be pressed: the circle and the words. */
interface RadioContentProps extends RadioButtonPrimitiveProps {}

/** The circle with the words, pressed as one. `Description` and `FieldError` stand after it, not in it. */
const RadioContent = (props: RadioContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(RadioContext);
  /** The class of this part, ours and the app's together. */
  const classOf = (): string | ((values: RadioButtonRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.content());
  const cls = hasLiveProp(local, ["class"])
    ? (values: RadioButtonRenderProps) => renderClass(classOf(), values)
    : classOf();

  return (
    <RadioButtonPrimitive data-slot="radio-content" {...(rest as object)} class={cls as never}>
      {(state: RadioButtonRenderProps) => (
        <Provider token={LabelContext} value={LABEL_SPAN_CONTEXT}>
          {renderChildren(local.children, state)}
        </Provider>
      )}
    </RadioButtonPrimitive>
  );
};

/** Props of the circle, whatever element it is drawn as. */
interface RadioControlProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** What stands in the circle, as a rule the `Radio.Indicator`. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the circle that is drawn as a `span`, the default. */
type RadioControlSpanProps = RadioControlProps & Omit<JSX.IntrinsicElements["span"], keyof RadioControlProps>;

/** The circle beside the words. It shows whether the radio is chosen, pressed or in focus. */
const RadioControl = <E extends keyof JSX.IntrinsicElements = "span">(
  props: RadioControlProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as RadioControlSpanProps, ["children", "class"]);
  const context = useContext(RadioContext);

  return (
    <dom.span
      class={composeSlotClassName(slotsOf(context)?.control, local.class)}
      data-slot="radio-control"
      {...rest}
    >
      {local.children}
    </dom.span>
  );
};

/** Props of our own for the dot in the circle. */
interface RadioIndicatorProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** A mark of yours in place of the dot. A function gets the state of the radio. @default a dot */
  children?: Content | ((props: RadioFieldRenderProps) => Content);
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the dot, together with everything a `span` takes. */
type RadioIndicatorSpanProps = RadioIndicatorProps &
  Omit<JSX.IntrinsicElements["span"], keyof RadioIndicatorProps>;

// No choice of the element here: TypeScript cannot join a function child with it (TS2322).
/** The dot in the circle of the chosen radio. It moves over from the radio that was chosen before. */
const RadioIndicator = (props: RadioIndicatorSpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(RadioContext);
  /** The mark of the app, or what its function gives for the state of the radio. */
  const content = () =>
    typeof local.children === "function" && !isSlot(local.children)
      ? (local.children as (v: RadioFieldRenderProps) => Content)(
          context.state ?? ({} as RadioFieldRenderProps),
        )
      : (local.children as Content);

  return (
    <dom.span
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context)?.indicator, local.class)}
      data-slot="radio-indicator"
      data-radio-dot={local.children === undefined ? "" : undefined}
      {...rest}
    >
      {content()}
    </dom.span>
  );
};

export { RadioRoot, RadioContent, RadioControl, RadioIndicator, RadioContext };
export type {
  RadioRootProps,
  RadioContentProps,
  RadioControlProps,
  RadioIndicatorProps,
  RadioFieldRenderProps,
  RadioButtonRenderProps,
};
export type { RadioControlSpanProps, RadioIndicatorSpanProps };
