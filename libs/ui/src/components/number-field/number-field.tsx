// Ported from HeroUI v3.2.6 packages/react/src/components/number-field/number-field.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import { Group as GroupPrimitive } from "@rivetjs/cdk/group";
import type { GroupProps as GroupPrimitiveProps, GroupRenderProps } from "@rivetjs/cdk/group";
import { Input as InputPrimitive } from "@rivetjs/cdk/input";
import type { InputProps as InputPrimitiveProps, InputRenderProps } from "@rivetjs/cdk/input";
import {
  heldStep,
  holdNumber,
  NumberField as NumberFieldPrimitive,
  nudgeInput,
  pullNumber,
  rollInput,
  settleInput,
} from "@rivetjs/cdk/number-field";
import type {
  NumberFieldMotion,
  NumberFieldProps as NumberFieldPrimitiveProps,
  NumberFieldRenderProps,
} from "@rivetjs/cdk/number-field";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronsLeftRight, Minus, Plus } from "lucide";

import type { NumberFieldVariants } from "../../../styles/src/components/number-field/index.ts";
import { numberFieldVariants } from "../../../styles/src/components/number-field/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";
import { DescriptionRoot } from "../description/description.tsx";
import { FieldErrorRoot, type FieldErrorRootProps } from "../field-error/field-error.tsx";
import { LabelRoot } from "../label/label.tsx";
import { DEV } from "#dev";

/** What the root shares with the parts inside. Empty for parts that stand outside of a `NumberField`. */
type NumberFieldContext = {
  /** Set inside of a `NumberField`: parts outside of one take only the classes of the app. */
  inField?: true;
  /** The field takes the whole width of its parent. */
  fullWidth?: boolean;
  /** The colour of the field: `primary` is white with a shadow, `secondary` grey without one. */
  variant?: NumberFieldVariants["variant"];
};

/** Connects the root with the group, the input and the buttons inside. */
const NumberFieldContext = createContext<NumberFieldContext>({});

/** The functions that give the class of each part. */
type NumberFieldSlots = ReturnType<typeof numberFieldVariants>;

/** The classes of all parts for one look, made once. */
const SLOTS: Record<string, NumberFieldSlots> = {};
/** Gives the classes of all parts for a look, and makes them the first time it is asked. */
const slotsFor = (
  fullWidth: boolean | undefined,
  variant: NumberFieldVariants["variant"],
): NumberFieldSlots => (SLOTS[`${!!fullWidth}|${variant}`] ??= numberFieldVariants({ fullWidth, variant }));

/** Gives a part its classes, or `undefined` when it stands outside of a `NumberField`. */
const slotsOf = (context: NumberFieldContext): NumberFieldSlots | undefined =>
  context.inField ? slotsFor(context.fullWidth, context.variant) : undefined;

const CONTEXT_KEYS = ["fullWidth", "variant"] as const;

/** Digits roll, and a held button counts faster and faster: single steps first, then five and ten at once. */
const MOTION: NumberFieldMotion = {
  hold: (press, button, number) =>
    holdNumber(press, button, {
      ...number,
      class: "value-bubble value-bubble--lifted",
      turn: (n) => number.step(heldStep(n)),
    }),
  roll: rollInput,
  settle: settleInput,
  refuse: nudgeInput,
};
/** The label can be pulled, and nothing else moves. */
const PULLED: NumberFieldMotion = { pull: pullNumber };
/** All of it together. */
const SCRUBBED: NumberFieldMotion = { ...MOTION, ...PULLED };

/** Props of the whole field: the number, its range and step, and the words around it. */
interface NumberFieldRootProps extends Omit<NumberFieldPrimitiveProps, "motion">, NumberFieldVariants {
  /**
   * Digits roll on a step, and a held button counts faster and faster with the number above the finger. `false`: React Aria's plain
   * steps. Read once at mount.
   * @default true
   */
  isAnimated?: boolean;
  /** The label can be pulled sideways to change the number. For numbers that are tried out, not known. Read once at mount. @default false */
  isScrubbable?: boolean;
  /** The words over the field. Only without `children`, when the group and its buttons are drawn too. */
  label?: Content;
  /** A line of help under the field. Only without `children`. */
  description?: Content;
  /** What is said while the number is not allowed. Only without `children`. */
  errorMessage?: FieldErrorRootProps["children"];
  /** Shown in the empty field, such as an example. Only without `children`. */
  placeholder?: string;
}

/** Picks the motion once, when the field is made. `undefined`: plain steps, nothing moves. */
const motionFor = (isAnimated: boolean, isScrubbable: boolean): NumberFieldMotion | undefined => {
  if (isAnimated) return isScrubbable ? SCRUBBED : MOTION;
  return isScrubbable ? PULLED : undefined;
};

/** A field for a number, with a button for more and one for less. Without `children` it draws its parts itself. */
const NumberFieldRoot = (props: NumberFieldRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "description",
    "errorMessage",
    "fullWidth",
    "isAnimated",
    "isScrubbable",
    "label",
    "placeholder",
    "variant",
  ]);
  portalTheme();
  const isScrubbable = local.isScrubbable === true;
  const motion = motionFor(local.isAnimated !== false, isScrubbable);
  if (DEV && local.children !== undefined)
    DEV.shorthandIgnored("NumberField", local, ["label", "description", "errorMessage", "placeholder"]);
  const contextValue: NumberFieldContext = hasLiveProp(local, CONTEXT_KEYS)
    ? {
        inField: true,
        /** Read by the parts when asked, so a live prop changes them in place. */
        get fullWidth() {
          return local.fullWidth;
        },
        /** Read by the parts when asked, so a live prop changes them in place. */
        get variant() {
          return local.variant;
        },
      }
    : { inField: true, fullWidth: local.fullWidth, variant: local.variant };

  /** The class of the field, ours and the app's together. */
  const classOf = (): string | ((values: NumberFieldRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsFor(local.fullWidth, local.variant).base());
  const cls = hasLiveProp(local, ["class", "fullWidth", "variant"])
    ? (values: NumberFieldRenderProps) => renderClass(classOf(), values)
    : classOf();

  /** The field with its parts, made inside the provider because JSX makes its elements at once. */
  const content = () => (
    <NumberFieldPrimitive
      data-slot="number-field"
      data-scrubbable={isScrubbable ? "true" : undefined}
      {...(rest as object)}
      class={cls as never}
      motion={motion}
    >
      {local.children === undefined ? (
        <>
          {local.label !== undefined && (
            <LabelRoot>
              {local.label}
              {isScrubbable && (
                <Icon data-slot="number-field-scrub-icon" icon={ChevronsLeftRight} size={14} />
              )}
            </LabelRoot>
          )}
          <NumberFieldGroup>
            <NumberFieldDecrementButton />
            <NumberFieldInput placeholder={local.placeholder} />
            <NumberFieldIncrementButton />
          </NumberFieldGroup>
          {local.description !== undefined && <DescriptionRoot>{local.description}</DescriptionRoot>}
          {local.errorMessage !== undefined && <FieldErrorRoot>{local.errorMessage}</FieldErrorRoot>}
        </>
      ) : (
        (local.children as Content)
      )}
    </NumberFieldPrimitive>
  );

  return (
    <Provider token={NumberFieldContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/** Props of the box around the input and its buttons. */
interface NumberFieldGroupProps extends GroupPrimitiveProps {}

/** The box around the input and its buttons. It looks like one field. */
const NumberFieldGroup = (props: NumberFieldGroupProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(NumberFieldContext);
  /** The class of this part, ours and the app's together. */
  const classOf = (): string | ((values: GroupRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.group());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, CONTEXT_KEYS)
      ? (values: GroupRenderProps) => renderClass(classOf(), values)
      : classOf();

  return (
    <GroupPrimitive class={cls as never} data-slot="number-field-group" {...(rest as object)}>
      {local.children as Content}
    </GroupPrimitive>
  );
};

/** Props of the place where the number is typed. */
interface NumberFieldInputProps extends InputPrimitiveProps {}

/** Where the number is typed. It is read and rounded when the focus leaves. */
const NumberFieldInput = (props: NumberFieldInputProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(NumberFieldContext);
  /** The class of this part, ours and the app's together. */
  const classOf = (): string | ((values: InputRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.input());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, CONTEXT_KEYS)
      ? (values: InputRenderProps) => renderClass(classOf(), values)
      : classOf();

  return <InputPrimitive class={cls as never} data-slot="number-field-input" {...(rest as object)} />;
};

/** Props of the button for more. `children` replace the plus. */
interface NumberFieldIncrementButtonProps extends ButtonPrimitiveProps {}

/** Goes one step up, and on and on while it is held. */
const NumberFieldIncrementButton = (props: NumberFieldIncrementButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(NumberFieldContext);
  /** The class of this part, ours and the app's together. */
  const classOf = (): string | ((values: ButtonRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.incrementButton());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, CONTEXT_KEYS)
      ? (values: ButtonRenderProps) => renderClass(classOf(), values)
      : classOf();

  return (
    <ButtonPrimitive
      class={cls as never}
      data-slot="number-field-increment-button"
      slot="increment"
      {...(rest as object)}
    >
      {(local.children as Content) ?? (
        <Icon data-slot="number-field-increment-button-icon" icon={Plus} size={16} />
      )}
    </ButtonPrimitive>
  );
};

/** Props of the button for less. `children` replace the minus. */
interface NumberFieldDecrementButtonProps extends ButtonPrimitiveProps {}

/** Goes one step down, and on and on while it is held. */
const NumberFieldDecrementButton = (props: NumberFieldDecrementButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(NumberFieldContext);
  /** The class of this part, ours and the app's together. */
  const classOf = (): string | ((values: ButtonRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.decrementButton());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, CONTEXT_KEYS)
      ? (values: ButtonRenderProps) => renderClass(classOf(), values)
      : classOf();

  return (
    <ButtonPrimitive
      class={cls as never}
      data-slot="number-field-decrement-button"
      slot="decrement"
      {...(rest as object)}
    >
      {(local.children as Content) ?? (
        <Icon data-slot="number-field-decrement-button-icon" icon={Minus} size={16} />
      )}
    </ButtonPrimitive>
  );
};

export {
  NumberFieldRoot,
  NumberFieldGroup,
  NumberFieldInput,
  NumberFieldIncrementButton,
  NumberFieldDecrementButton,
  NumberFieldContext,
};

export type {
  NumberFieldRootProps,
  NumberFieldGroupProps,
  NumberFieldInputProps,
  NumberFieldIncrementButtonProps,
  NumberFieldDecrementButtonProps,
};
