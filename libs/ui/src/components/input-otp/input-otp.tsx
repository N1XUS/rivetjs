// Ported from HeroUI v3.2.6 packages/react/src/components/input-otp/input-otp.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { FieldErrorContext } from "@rivetjs/cdk/form";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check } from "lucide";

import type { InputOTPVariants } from "../../../styles/src/components/input-otp/index.ts";
import { inputOTPVariants } from "../../../styles/src/components/input-otp/index.ts";
import { moveCode } from "../../utils/code-motion.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { hasLiveProp, splitLive } from "../../utils/live.tsx";
import { OTPInput, OTPInputContext } from "../../vendor/input-otp/input-otp.tsx";
import type { OTPInputBaseProps } from "../../vendor/input-otp/input-otp.tsx";

const EMPTY_VALIDATION_ERRORS: string[] = [];

/**
 * What the root shares with the parts inside. Parts that stand outside of an `InputOTP` get the default of
 * the token.
 */
interface InputOTPContext {
  /** Set inside of an `InputOTP`: parts outside of one take only the classes of the app. */
  inOTP?: true;
  /** The colour of the boxes: `primary` is white with a shadow, `secondary` grey without one. */
  variant?: InputOTPVariants["variant"];
  /** The code cannot be typed or changed, and the boxes look switched off. */
  isDisabled?: boolean;
  /** The code was wrong: the boxes get the colour of an error. */
  isInvalid?: boolean;
  /** The code was right: the boxes hide behind the one result. */
  isConfirmed?: boolean;
  /** The code is being checked: its digits pale in turn and no box has the frame. */
  isPending?: boolean;
  /** Whether digits, frame and result move. `false` marks every box, so styles alone can stop too. */
  isAnimated?: boolean;
}

/** Connects the root with the boxes, groups and separators inside. */
const InputOTPContext = createContext<InputOTPContext>({ isDisabled: false, isInvalid: false });

/** The functions that give the class of each part. */
type InputOTPSlots = ReturnType<typeof inputOTPVariants>;

/** The classes of all parts for one look, made once. */
const SLOTS: Record<string, InputOTPSlots> = {};
/** Gives the classes of all parts for a `variant`, and makes them the first time it is asked. */
const slotsFor = (variant: InputOTPVariants["variant"]): InputOTPSlots =>
  (SLOTS[String(variant)] ??= inputOTPVariants({ variant }));

/** Gives a part its classes, or `undefined` when it stands outside of an `InputOTP`. */
const slotsOf = (context: InputOTPContext): InputOTPSlots | undefined =>
  context.inOTP ? slotsFor(context.variant) : undefined;

/** The value of a `data-*` attribute that styles look for: `"true"`, or no attribute at all. */
const dataAttr = (condition: boolean | undefined): "true" | undefined => (condition ? "true" : undefined);

/** Props of the whole field: the code, how long it is, and whether it is being checked, right or wrong. */
type InputOTPRootProps = Omit<OTPInputBaseProps, "disabled" | "containerClass" | "onContainer"> &
  InputOTPVariants & {
    /** The code cannot be typed or changed, and the boxes look switched off. @default false */
    isDisabled?: boolean;
    /** The code was wrong: the boxes get the colour of an error, the row is nudged. @default false */
    isInvalid?: boolean;
    /**
     * The code was right: the boxes become one result with a tick, the focus leaves and a tap opens no
     * keyboard.
     * @default false
     */
    isConfirmed?: boolean;
    /** The code is being checked: its digits pale in turn. It can still be changed. @default false */
    isPending?: boolean;
    /** In place of the tick of a confirmed code. `null`: none. */
    confirmedIcon?: Content;
    /**
     * Digits come and leave, the frame glides from box to box, a wrong code nudges the row, a right one
     * becomes one result. Read once.
     * @default true
     */
    isAnimated?: boolean;
    /** The messages that a `FieldError` inside of this field shows, for example from your server. */
    validationErrors?: string[];
    /** Which rule of the browser was broken, handed to a `FieldError` inside of this field. */
    validationDetails?: ValidityState;
    /** Added to our classes of the hidden input, and wins over them. `class` goes to the row of boxes. */
    inputClass?: string;
    /** Groups, Slots, Separators. Omitted: one Group with a Slot per `maxLength` position. */
    children?: JSX.Element | JSX.Element[];
  };

/** The whole field: the hidden input with the boxes over it, and the result once the code is confirmed. */
const InputOTPRoot = (props: InputOTPRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "confirmedIcon",
    "inputClass",
    "isAnimated",
    "isConfirmed",
    "isDisabled",
    "isInvalid",
    "isPending",
    "validationDetails",
    "validationErrors",
    "variant",
    "children",
  ]);

  /** What a `FieldError` inside of the field needs to show its messages. */
  const validationOf = () => ({
    isInvalid: local.isInvalid ?? false,
    validationErrors: local.validationErrors ?? EMPTY_VALIDATION_ERRORS,
    validationDetails: local.validationDetails as ValidityState,
  });
  const validation = hasLiveProp(local, ["isInvalid", "validationErrors", "validationDetails"])
    ? validationOf
    : validationOf();

  const isAnimated = local.isAnimated !== false;

  // Getters only when a field is live (readers then follow it), plain data otherwise.
  const contextValue: InputOTPContext = hasLiveProp(local, [
    "variant",
    "isConfirmed",
    "isDisabled",
    "isInvalid",
    "isPending",
  ])
    ? {
        inOTP: true,
        /** Read by the parts when asked, so a live prop changes them in place. */
        get variant() {
          return local.variant;
        },
        /** Read by the parts when asked: whether the code can be changed now. */
        get isDisabled() {
          return local.isDisabled ?? false;
        },
        /** Read by the parts when asked: whether the code is wrong now. */
        get isInvalid() {
          return local.isInvalid ?? false;
        },
        /** Read by the parts when asked: whether the code was found right. */
        get isConfirmed() {
          return local.isConfirmed;
        },
        /** Read by the parts when asked: whether the code is being checked now. */
        get isPending() {
          return local.isPending;
        },
        isAnimated,
      }
    : {
        inOTP: true,
        variant: local.variant,
        isConfirmed: local.isConfirmed,
        isDisabled: local.isDisabled ?? false,
        isInvalid: local.isInvalid ?? false,
        isPending: local.isPending,
        isAnimated,
      };

  // A code that is never confirmed has nothing for it in the page.
  const canConfirm = hasLiveProp(local, ["isConfirmed"]) || !!local.isConfirmed;

  // A function: JSX makes its elements at once, and the input needs the providers around it.
  /** The input with everything that stands over it, made inside the providers. */
  const content = () => (
    <OTPInput
      // The primitive gives `class` to the hidden input and `containerClass` to what a person sees.
      class={slotsFor(local.variant).input({ className: local.inputClass })}
      containerClass={slotsFor(local.variant).base({ className: local.class as string | undefined })}
      confirmed={local.isConfirmed}
      onContainer={(container) => moveCode(container, isAnimated)}
      aria-busy={local.isPending ? "true" : undefined}
      data-confirmed={dataAttr(local.isConfirmed)}
      data-disabled={dataAttr(local.isDisabled)}
      data-invalid={dataAttr(local.isInvalid)}
      data-pending={dataAttr(local.isPending)}
      data-slot="input-otp"
      disabled={local.isDisabled ?? false}
      {...(rest as OTPInputBaseProps)}
    >
      {local.children === undefined ? (
        <InputOTPGroup>
          {Array.from(
            {
              length: (
                rest as {
                  /** How many characters the code has, so how many boxes stand here. */
                  maxLength: number;
                }
              ).maxLength,
            },
            (_, index) => (
              <InputOTPSlot index={index} />
            ),
          )}
        </InputOTPGroup>
      ) : (
        local.children
      )}
      {canConfirm ? (
        <Show when={!!local.isConfirmed}>
          {() => (
            <ResultView
              icon={local.confirmedIcon}
              length={
                (
                  rest as {
                    /** How many characters the code has, one place each. */
                    maxLength: number;
                  }
                ).maxLength
              }
              variant={local.variant}
            />
          )}
        </Show>
      ) : null}
    </OTPInput>
  );

  return (
    <Provider token={InputOTPContext} value={contextValue}>
      <Provider token={FieldErrorContext} value={validation as never}>
        {content()}
      </Provider>
    </Provider>
  );
};

/** The confirmed code: one box over all of them. The field itself is what is read out. */
const ResultView = (props: {
  /** In place of the tick. `null` leaves it out. */
  icon: Content;
  /** How many characters the code has, so each of them gets its place. */
  length: number;
  /** The same colour as the boxes that the result covers. */
  variant: InputOTPVariants["variant"];
}): JSX.Element => {
  const otp = useContext(OTPInputContext);
  const slots = slotsFor(props.variant);

  return (
    <div aria-hidden="true" class={slots.result()} data-slot="input-otp-result">
      <span class={slots.resultPlate()} />
      <span class={slots.resultCode()}>
        {Array.from({ length: props.length }, (_, index) => (
          <span class={slots.resultChar()}>{otp.slots?.[index]?.char}</span>
        ))}
      </span>
      {props.icon === null ? null : (
        <span class={slots.resultIcon()}>
          {props.icon ?? <Icon icon={Check} size="100%" strokeWidth={2.5} />}
        </span>
      )}
    </div>
  );
};

/** Props of a group, the row of boxes that stand close together. */
interface InputOTPGroupProps extends Omit<JSX.IntrinsicElements["div"], "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** A row of boxes that stand close together, such as the three before a dash. */
const InputOTPGroup = (props: InputOTPGroupProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(InputOTPContext);

  return (
    <div
      class={composeSlotClassName(slotsOf(context)?.group, local.class)}
      data-slot="input-otp-group"
      {...rest}
    />
  );
};

/** Props of one box, which shows one character of the code. */
interface InputOTPSlotProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Which character of the code this box shows, counted from 0 over all groups. */
  index: number;
}

/** One box: it shows one character of the code, and the caret while it is the next to be typed. */
const InputOTPSlot = (props: InputOTPSlotProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "index"]);
  const context = useContext(InputOTPContext);
  const inputOTPContext = useContext(OTPInputContext);
  /** What the input says about this box: its character, and whether it is the one typed into. */
  const slot = () => inputOTPContext?.slots?.[local.index];
  /** Whether the frame stands on this box. A code that is being checked has no frame. */
  const isActive = () => !!slot()?.isActive && !context.isPending;

  return (
    <div
      {...rest}
      class={composeSlotClassName(slotsOf(context)?.slot, local.class)}
      data-active={dataAttr(isActive())}
      data-animated={context.isAnimated === false ? "false" : undefined}
      data-confirmed={dataAttr(context.isConfirmed)}
      data-disabled={dataAttr(context.isDisabled)}
      data-filled={dataAttr(!!slot()?.char)}
      data-invalid={dataAttr(context.isInvalid)}
      data-pending={dataAttr(context.isPending)}
      data-slot="input-otp-slot"
    >
      {/* `Show`, not a ternary: a ternary makes the character anew on every key, and it rolls in again. */}
      <Show when={!!slot()?.char}>
        {() => (
          <div class={slotsOf(context)?.slotValue()} data-slot="input-otp-slot-value">
            {slot()?.char}
          </div>
        )}
      </Show>
      <Show when={!!(slot()?.hasFakeCaret && isActive())}>
        {() => <div class={slotsOf(context)?.caret()} data-slot="input-otp-caret" />}
      </Show>
    </div>
  );
};

/** Props of the short line between two groups. */
interface InputOTPSeparatorProps extends Omit<JSX.IntrinsicElements["div"], "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The short line between two groups of boxes, for a code that is read in parts. */
const InputOTPSeparator = (props: InputOTPSeparatorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(InputOTPContext);

  return (
    <div
      class={composeSlotClassName(slotsOf(context)?.separator, local.class)}
      data-slot="input-otp-separator"
      {...rest}
    />
  );
};

export { InputOTPRoot, InputOTPGroup, InputOTPSlot, InputOTPSeparator, InputOTPContext };

export type { InputOTPRootProps, InputOTPGroupProps, InputOTPSlotProps, InputOTPSeparatorProps };
