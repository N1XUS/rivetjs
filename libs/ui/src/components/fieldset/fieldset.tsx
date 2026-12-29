// Ported from HeroUI v3.2.6 packages/react/src/components/fieldset/fieldset.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ButtonContext } from "@rivetjs/cdk/button";
import { CheckboxGroupContext } from "@rivetjs/cdk/checkbox";
import { LinkContext } from "@rivetjs/cdk/link";
import { RadioGroupContext } from "@rivetjs/cdk/radio-group";
import { SliderContext } from "@rivetjs/cdk/slider";
import { Provider as RACProvider } from "@rivetjs/cdk/slots";
import { ToggleButtonContext } from "@rivetjs/cdk/toggle-button";
import { ToggleButtonGroupContext } from "@rivetjs/cdk/toggle-button-group";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { fieldsetVariants } from "../../../styles/src/components/fieldset/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, splitLive } from "../../utils/live.tsx";

/** What the root shares with the parts inside. Empty for parts that stand outside of a `Fieldset`. */
type FieldsetContext = {
  /** Set inside of a `Fieldset`: parts outside of one take only the classes of the app. */
  inFieldset?: true;
};

/** Connects the root with the heading, the fields and the buttons inside. */
const FieldsetContext = createContext<FieldsetContext>({});

/** The functions that give the class of each part. */
type FieldsetSlots = ReturnType<typeof fieldsetVariants>;

/** The classes of all parts. A fieldset has one look, so they are the same for all. */
const SLOTS: FieldsetSlots = fieldsetVariants({});

/** Gives a part its classes, or `undefined` when it stands outside of a `Fieldset`. */
const slotsOf = (context: FieldsetContext): FieldsetSlots | undefined =>
  context.inFieldset ? SLOTS : undefined;

/** What every `Fieldset` shares, the same for all because it has no choices. */
const IN_FIELDSET: FieldsetContext = { inFieldset: true };

/** What the parts of a switched off fieldset hear, each through the context of its kind. */
const DISABLED = { isDisabled: true };

/** Props of the whole block of fields, whatever element it is drawn as. */
interface FieldsetRootProps<E extends keyof JSX.IntrinsicElements = "fieldset"> extends DOMRenderProps<
  E,
  undefined
> {
  /** `Fieldset.Legend`, `Fieldset.Group` with the fields, and `Fieldset.Actions`. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/**
 * Props of the block that is drawn as a `fieldset`, the default. `disabled` switches off everything in it.
 */
type FieldsetRootFieldsetProps = FieldsetRootProps &
  Omit<JSX.IntrinsicElements["fieldset"], keyof FieldsetRootProps>;

/** The whole block of fields. With `disabled` nothing in it can be used, and all of it looks like that. */
const FieldsetRoot = <E extends keyof JSX.IntrinsicElements = "fieldset">(
  props: FieldsetRootProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as FieldsetRootFieldsetProps, ["children", "class"]);

  // Styles look for `data-disabled` above a label or a field, as when the field itself is switched off.
  /** Whether the whole block is switched off. */
  const isDisabled = () =>
    (
      rest as {
        /** Switches off everything in the block, as on a `fieldset` of the browser. */
        disabled?: unknown;
      }
    ).disabled === true;
  const isLive = hasLiveProp(rest, ["disabled"]);
  // One object for as long as the block lives: with another one the fields would be made anew.
  const state = isLive
    ? {
        /** Read by the parts when asked, as the app changes it. */
        get isDisabled() {
          return isDisabled();
        },
      }
    : DISABLED;

  return (
    <Provider token={FieldsetContext} value={IN_FIELDSET}>
      <dom.fieldset
        class={SLOTS.base({ class: local.class })}
        data-disabled={isDisabled() || undefined}
        data-slot="fieldset"
        {...rest}
      >
        {isLive || isDisabled() ? (
          // The browser leaves parts drawn as a `div` on, and the buttons it turns off would not know it.
          <RACProvider
            values={[
              [ButtonContext, state],
              [CheckboxGroupContext, state],
              [LinkContext, state],
              [RadioGroupContext, state],
              [SliderContext, state],
              [ToggleButtonContext, state],
              [ToggleButtonGroupContext, state],
            ]}
          >
            {local.children}
          </RACProvider>
        ) : (
          local.children
        )}
      </dom.fieldset>
    </Provider>
  );
};

/** Props of the heading, whatever element it is drawn as. */
interface FieldsetLegendProps<E extends keyof JSX.IntrinsicElements = "legend"> extends DOMRenderProps<
  E,
  undefined
> {
  /** The words of the heading, as a rule plain text. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the heading that is drawn as a `legend`, the default. */
type FieldsetLegendLegendProps = FieldsetLegendProps &
  Omit<JSX.IntrinsicElements["legend"], keyof FieldsetLegendProps>;

/** The heading of the block. Screen readers say it with every field inside. */
const FieldsetLegend = <E extends keyof JSX.IntrinsicElements = "legend">(
  props: FieldsetLegendProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as FieldsetLegendLegendProps, ["class"]);
  const context = useContext(FieldsetContext);

  return (
    <dom.legend
      class={composeSlotClassName(slotsOf(context)?.legend, local.class)}
      data-slot="fieldset-legend"
      {...rest}
    />
  );
};

/** Props of the box with the fields, whatever element it is drawn as. */
interface FieldGroupProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** The fields, one under the other with even gaps. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the box that is drawn as a `div`, the default. */
type FieldGroupDivProps = FieldGroupProps & Omit<JSX.IntrinsicElements["div"], keyof FieldGroupProps>;

/** Holds the fields one under the other, with the same gap between all of them. */
const FieldGroup = <E extends keyof JSX.IntrinsicElements = "div">(
  props: FieldGroupProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as FieldGroupDivProps, ["class"]);
  const context = useContext(FieldsetContext);

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.fieldGroup, local.class)}
      data-slot="fieldset-field-group"
      {...rest}
    />
  );
};

/** Props of the row of buttons, whatever element it is drawn as. */
interface FieldsetActionsProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** The buttons of the block, such as save and cancel. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the row that is drawn as a `div`, the default. */
type FieldsetActionsDivProps = FieldsetActionsProps &
  Omit<JSX.IntrinsicElements["div"], keyof FieldsetActionsProps>;

/** The row of buttons under the fields, such as save and cancel. */
const FieldsetActions = <E extends keyof JSX.IntrinsicElements = "div">(
  props: FieldsetActionsProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as FieldsetActionsDivProps, ["children", "class"]);
  const context = useContext(FieldsetContext);

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.actions, local.class)}
      data-slot="fieldset-actions"
      {...rest}
    >
      {local.children}
    </dom.div>
  );
};

export { FieldsetRoot, FieldsetLegend, FieldGroup, FieldsetActions };

export type { FieldsetRootProps, FieldsetLegendProps, FieldGroupProps, FieldsetActionsProps };
export type {
  FieldsetRootFieldsetProps,
  FieldsetLegendLegendProps,
  FieldGroupDivProps,
  FieldsetActionsDivProps,
};
