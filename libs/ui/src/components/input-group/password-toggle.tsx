import { controllable, setControlledValue } from "@rivetjs/cdk/interactions";
import { Icon } from "@rivetjs/kit/icon";
import type { IconNode } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Eye, EyeOff } from "lucide";

import { inputGroupVariants } from "../../../styles/src/components/input-group/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { accessorIfLive, renderChildren, splitLive } from "../../utils/live.tsx";
import { askPasswordReveal, showPassword } from "../../utils/password-reveal.ts";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";

const SLOTS = inputGroupVariants();
/** The line through the eye, the last stroke of lucide `EyeOff`. */
const LINE: IconNode = [(EyeOff as IconNode)[EyeOff.length - 1]!];

/** The names of the button in your language, for screen readers. */
interface PasswordToggleLabels {
  /** What the button is called while the password is hidden. @default "Show password" */
  show?: string;
  /** What the button is called while the password is seen. @default "Hide password" */
  hide?: string;
}

/** What a function as `children` gets, to draw an eye of its own. */
interface PasswordToggleState {
  /** Whether the letters of the password are seen now. */
  isVisible: () => boolean;
}

/** Props of the eye button, together with everything a `Button` takes. */
interface InputGroupPasswordToggleProps extends Omit<ButtonRootProps, "children" | "class" | "ref"> {
  /**
   * The letters are seen: a value with `onVisibleChange`, or a two-way signal. Without it the button
   * remembers it itself, hidden at first.
   */
  isVisible?: boolean | Signal<boolean>;
  /** Called after a press with whether the letters are now seen. */
  onVisibleChange?: (isVisible: boolean) => void;
  /** An edge runs along the field and uncovers the letters, the eye blinks. Read once. @default true */
  isAnimated?: boolean;
  /** The names of the button for screen readers, one per state. */
  labels?: PasswordToggleLabels;
  /** In place of the eye: an icon of yours, or a function that gets the state and returns one. */
  children?: Content | ((state: PasswordToggleState) => Content);
  /** Added to our classes, and wins over them. */
  class?: string;
}

/**
 * The eye that shows and hides the password. Put it into the `Suffix`: it finds the first input of its field.
 */
const InputGroupPasswordToggle = (props: InputGroupPasswordToggleProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "isAnimated",
    "isVisible",
    "labels",
    "onPress",
    "onVisibleChange",
  ]);
  const isAnimated = local.isAnimated !== false;
  const state = controllable<boolean>(
    accessorIfLive(local, "isVisible") as boolean | Signal<boolean> | undefined,
    false,
    (is) => local.onVisibleChange?.(is),
  );
  /** Whether the letters are seen now, from the app or from the button itself. */
  const isVisible = (): boolean => !!state.value();
  const button = createRef<HTMLButtonElement>();
  clientEffect(
    () => {
      const is = isVisible();
      const element = button();
      if (isAnimated) askPasswordReveal();
      if (element) untrack(() => showPassword(element, is, isAnimated));
    },
    { when: "interaction" },
  );

  return (
    <ButtonRoot
      isIconOnly
      preventFocusOnPress
      size="sm"
      variant="ghost"
      {...(rest as ButtonRootProps)}
      ref={button}
      aria-label={
        isVisible() ? (local.labels?.hide ?? "Hide password") : (local.labels?.show ?? "Show password")
      }
      class={composeSlotClassName(SLOTS.passwordToggle, local.class)}
      data-slot="input-group-password-toggle"
      data-visible={isVisible() ? "true" : undefined}
      // The field keeps the focus and a phone its keyboard.
      onMouseDown={(event: MouseEvent) => event.preventDefault()}
      onPress={(event) => {
        local.onPress?.(event);
        setControlledValue(state, !untrack(isVisible));
      }}
    >
      {local.children === undefined ? (
        <span
          aria-hidden="true"
          class={SLOTS.passwordEye()}
          data-password-eye
          data-slot="input-group-password-eye"
        >
          <Icon icon={Eye} size={16} />
          <Icon icon={LINE} size={16} />
        </span>
      ) : (
        renderChildren(local.children, { isVisible })
      )}
    </ButtonRoot>
  );
};

export { InputGroupPasswordToggle };
export type { InputGroupPasswordToggleProps, PasswordToggleLabels, PasswordToggleState };
