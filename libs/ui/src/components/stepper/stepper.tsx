import { Icon } from "@rivetjs/kit/icon";
import {
  Step as StepPrimitive,
  StepHeader,
  Stepper as StepperPrimitive,
  StepContext,
  StepperContext,
  stepperSelectedIndex,
  useStep,
} from "@rivetjs/cdk/stepper";
import type {
  StepProps as CdkStepProps,
  StepRenderProps,
  StepperOrientation,
  StepperProps as CdkStepperProps,
  StepperRenderProps,
} from "@rivetjs/cdk/stepper";
import { createContext, useContext, type Signal } from "@rivetjs/reactivity";
import { Provider, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";
import { Check } from "lucide";

import type { StepperVariants } from "../../../styles/src/components/stepper/index.ts";
import { stepperVariants } from "../../../styles/src/components/stepper/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { hasLiveProp, splitLive } from "../../utils/live.tsx";
import { DEV } from "#dev";

/** What the root shares with the parts inside. */
type StepperUiContext = {
  /** Set inside of a `Stepper`. */
  inStepper?: boolean;
};

/** Tells a part that it stands inside of a `Stepper`. */
const StepperUiContext = createContext<StepperUiContext>({});

/** The functions that give the class of each part. */
type StepperSlots = ReturnType<typeof stepperVariants>;
/** The classes of all parts, made once for the first stepper of the page. */
let SLOTS: StepperSlots | undefined;
/** Gives the classes of all parts. They are the same for every look: size and direction change only the class of the root. */
const slots = (): StepperSlots => (SLOTS ??= stepperVariants({}));

const ROOT_CONTEXT: StepperUiContext = { inStepper: true };

/** The value of a `data-*` attribute that is there or not. */
const dataAttr = (condition: boolean | undefined): "true" | undefined => (condition ? "true" : undefined);

/** Where a step stands: before the current one it is complete, after it inactive. */
export type StepperStepStatus = "inactive" | "active" | "complete";

/** What a step knows of itself. Every entry is read when it is called, and follows the current step. */
export interface StepperStepState {
  /** Which step it is, the first one is 0. */
  index: () => number;
  /** `complete` before the current step, `active` for it, `inactive` after it. Also written as `data-status`. */
  status: () => StepperStepStatus;
  /** Whether it is the last step. On the server always `false`: the steps after it are not known there yet. */
  isLast: () => boolean;
}

/** Tells from the two places how a step stands to the current one. */
const statusOf = (index: number, current: number): StepperStepStatus => {
  if (index < current) return "complete";
  return index === current ? "active" : "inactive";
};

/** What the step around knows of itself, for parts of your own. Throws outside of a `Stepper.Step`. */
export function useStepperStep(): StepperStepState {
  const step = useStep();
  // Taken from the step and not from the stepper around: the server renders the children of a provider later.
  const stepper = useContext(StepContext)!.stepper;
  return {
    index: () => step.index(),
    status: () => statusOf(step.index(), stepperSelectedIndex(stepper)),
    isLast: () => step.isLast(),
  } satisfies StepperStepState;
}

/** Props of the whole stepper: which step is the current one, and how the list looks. */
interface StepperRootProps extends StepperVariants {
  /** Steps side by side, or one below the other. @default "horizontal" */
  orientation?: StepperOrientation;
  /** The current step, the first one is 0: a number, or a function that gives one. A Signal is also written when a step is pressed. */
  currentStep?: number | Signal<number> | (() => number);
  /** The current step at the start, when the stepper keeps it itself. @default 0 */
  defaultStep?: number;
  /** Called with the step that was pressed. With it the steps are buttons, without it they only show. */
  onStepChange?: (index: number) => void;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Added to the style of the list. */
  style?: CdkStepperProps["style"];
  /** The id of the list element. */
  id?: string;
  /** The steps, each a `Stepper.Step`. */
  children?: Content;
  /** What screen readers say for the list, when no text on the page names it. */
  "aria-label"?: string;
  /** The id of the text on the page that names the list. */
  "aria-labelledby"?: string;
  /** Any `data-*` attribute reaches the list element. */
  [attribute: `data-${string}`]: unknown;
}

/** The current step as the cdk takes it: a Signal or a function as it is, a number the app changes as a function that reads it. */
const currentOf = (local: Pick<StepperRootProps, "currentStep">): StepperRootProps["currentStep"] => {
  const initial = local.currentStep;
  if (initial === undefined || typeof initial === "function") return initial;
  return hasLiveProp(local, ["currentStep"]) ? () => local.currentStep as number : initial;
};

/** A list of steps that shows how far one has come. With `onStepChange` or a Signal the steps can be pressed. */
const StepperRoot = (props: StepperRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "orientation",
    "size",
    "currentStep",
    "defaultStep",
    "onStepChange",
  ]);
  const orientation = local.orientation ?? "horizontal";
  const size = local.size ?? "md";
  /** The class of the list, ours and the app's together. */
  const classOf = () => stepperVariants({ orientation, size }).base({ class: local.class });
  const cls = hasLiveProp(local, ["class"]) ? (_values: StepperRenderProps) => classOf() : classOf();
  const current = currentOf(local);
  const onStepChange = local.onStepChange;
  const interactive =
    !!onStepChange ||
    (typeof current === "function" && typeof (current as Signal<number>).set === "function");
  /** The list with its steps, made inside the provider because JSX makes its elements at once. */
  const content = () => (
    <StepperPrimitive
      data-slot="stepper"
      {...rest}
      semantics="list"
      isReadOnly={!interactive}
      orientation={orientation}
      selectedIndex={current}
      defaultSelectedIndex={local.defaultStep ?? 0}
      onSelectedIndexChange={onStepChange ? (index: number) => onStepChange(index) : undefined}
      class={cls as never}
    >
      {local.children}
    </StepperPrimitive>
  );
  return (
    <Provider token={StepperUiContext} value={ROOT_CONTEXT}>
      {content()}
    </Provider>
  );
};

/** Props of one step: its words, or its parts in your order. */
interface StepperStepProps {
  /** Mark, words and line of the step in your order. A function gets what the step knows of itself. */
  children?: Content | ((state: StepperStepState) => Content);
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Added to the style of the list item. */
  style?: CdkStepProps["style"];
  /** The id of the list item. */
  id?: string;
  /** What screen readers say for the button. @default its text */
  "aria-label"?: string;
  /** Added to the classes of the button inside the list item. */
  buttonClass?: string;
  /** The name of the step. Only without `children`, when mark, words and line are drawn too. */
  title?: Content;
  /** A line of help under the name. Only without `children`. */
  description?: Content;
  /** Any `data-*` attribute reaches the list item. */
  [attribute: `data-${string}`]: unknown;
}

/** One step of the list: a button when the steps can be pressed, else plain. */
const StepperStep = (props: StepperStepProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "buttonClass",
    "aria-label",
    "title",
    "description",
  ]);
  if (DEV && local.children !== undefined)
    DEV.shorthandIgnored("Stepper.Step", local, ["title", "description"]);
  const stepper = useContext(StepperContext)!;
  const interactive = !stepper.readOnly;
  /** How this step stands to the current one. */
  const status = (values: StepRenderProps) => statusOf(values.index(), stepperSelectedIndex(stepper));
  const children = local.children;
  /** Our own mark, words and line, or what the app wrote. */
  const body = (): Content => {
    if (children === undefined && local.title !== undefined)
      return (
        <>
          <StepperIndicator />
          <StepperContent>
            <StepperTitle>{local.title}</StepperTitle>
            {local.description !== undefined && <StepperDescription>{local.description}</StepperDescription>}
          </StepperContent>
          <StepperSeparator />
        </>
      );
    if (typeof children === "function" && !isSlot(children))
      return (children as (state: StepperStepState) => Content)(useStepperStep());
    return children as Content;
  };
  return (
    <StepPrimitive
      {...rest}
      render={(attrs, values) => (
        <li
          {...(attrs as {})}
          class={composeSlotClassName(slots().step, local.class)}
          data-slot="stepper-step"
          data-status={status(values)}
        />
      )}
    >
      <StepHeader
        class={composeSlotClassName(slots().stepButton, local.buttonClass)}
        data-slot="stepper-step-button"
        data-clickable={dataAttr(interactive)}
        aria-label={local["aria-label"]}
      >
        {body()}
      </StepHeader>
    </StepPrimitive>
  );
};

/** Props of the mark of a step, together with everything a `span` takes. */
interface StepperIndicatorProps extends Omit<JSX.IntrinsicElements["span"], "children"> {
  /** A mark of yours in place of ours. @default the number of the step, a check mark once it is complete */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The round mark of a step. Hidden from screen readers, which hear the place in the list. */
const StepperIndicator = (props: StepperIndicatorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const step = useStepperStep();
  const hasChildren = "children" in props && props.children !== undefined;
  return (
    <span
      {...rest}
      class={composeSlotClassName(slots().indicator, local.class)}
      data-slot="stepper-indicator"
      data-status={step.status()}
      aria-hidden="true"
    >
      {/* `Show` and not a ternary: that would draw the check of every complete step again whenever the current one changes. */}
      {hasChildren ? (
        local.children
      ) : (
        <Show when={step.status() === "complete"} fallback={<>{step.index() + 1}</>}>
          {() => <Icon icon={Check} size={16} stroke-width={3} data-slot="stepper-check" />}
        </Show>
      )}
    </span>
  );
};

/** Props of the icon and of the words, together with everything a `span` takes. */
interface StepperTextProps extends Omit<JSX.IntrinsicElements["span"], "children"> {
  /** What stands in the part. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** An icon in the mark. Without children it is a dot. */
const StepperIcon = (props: StepperTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <span {...rest} class={composeSlotClassName(slots().icon, local.class)} data-slot="stepper-icon">
      {local.children}
    </span>
  );
};

/** The place for the words of a step. */
const StepperContent = (props: StepperTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <span {...rest} class={composeSlotClassName(slots().content, local.class)} data-slot="stepper-content">
      {local.children}
    </span>
  );
};

/** The name of a step. */
const StepperTitle = (props: StepperTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <span {...rest} class={composeSlotClassName(slots().title, local.class)} data-slot="stepper-title">
      {local.children}
    </span>
  );
};

/** A line of help under the name. */
const StepperDescription = (props: StepperTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <span
      {...rest}
      class={composeSlotClassName(slots().description, local.class)}
      data-slot="stepper-description"
    >
      {local.children}
    </span>
  );
};

/** Props of the line to the next step, together with everything a `span` takes. */
interface StepperSeparatorProps extends Omit<JSX.IntrinsicElements["span"], "children"> {
  /** How far the line is filled, 0 to 1. @default 1 once the step is complete, else 0 */
  progress?: number;
  /** Shows the line after the last step too. */
  force?: boolean;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The line to the next step. It fills when the step is complete. */
const StepperSeparator = (props: StepperSeparatorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "progress", "force"]);
  const step = useStepperStep();
  /** How far the line is filled, 0 to 1. */
  const progress = () => {
    const own = local.progress;
    if (own !== undefined) return Math.min(1, Math.max(0, own));
    return step.status() === "complete" ? 1 : 0;
  };
  return (
    <span
      {...rest}
      class={composeSlotClassName(slots().separator, local.class)}
      data-slot="stepper-separator"
      data-force={dataAttr(local.force)}
      aria-hidden="true"
    >
      <span
        class={slots().separatorTrack()}
        data-slot="stepper-separator-track"
        data-complete={dataAttr(progress() >= 1)}
      >
        <span
          class={slots().separatorFill()}
          data-slot="stepper-separator-fill"
          style={{ "--stepper-separator-progress": String(progress()) }}
        />
      </span>
    </span>
  );
};

export {
  StepperRoot,
  StepperStep,
  StepperIndicator,
  StepperIcon,
  StepperContent,
  StepperTitle,
  StepperDescription,
  StepperSeparator,
  StepperUiContext,
};
export type {
  StepperRootProps,
  StepperStepProps,
  StepperIndicatorProps,
  StepperTextProps,
  StepperSeparatorProps,
};
