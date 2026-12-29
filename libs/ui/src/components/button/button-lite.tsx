import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ButtonVariants } from "../../../styles/src/components/button/index.ts";
import { buttonVariants } from "../../../styles/src/components/button/index.ts";

/** Props of the light button: only what the build may pass, listed in `button.tsx` (`@rivet-native-lite`). */
interface ButtonLiteProps extends ButtonVariants {
  /** What stands in the button. Never a function here. */
  children?: Content;
  /** The id of the button in the page. */
  id?: string;
  /** Whether the button is disabled: a value, or a function when it changes. */
  isDisabled?: boolean | (() => boolean);
  /** Called at a click. The build made sure that the handler does not read the event. */
  onPress?: (event: MouseEvent) => void;
  /** The corners of the button run parallel to those of the parent with padding, in place of a pill. */
  radius?: "concentric";
  /** Never a submit or reset button, those need their form. */
  type?: "button";
  /**
   * The class worked out by the build, as the props of the look are constants here.
   * @internal
   */
  $cls?: string;
  [attr: `data-${string}` | `aria-${string}`]: unknown;
}

// A mark for the build: it works out the class, so the page ships no table of looks.
// @rivet-class ButtonLite(fullWidth,isIconOnly,size,variant) buttonVariants

/**
 * The button that the build puts in place of `Button` where a press needs nothing but a click. Never written
 * by hand. It looks the same and leaves the code for press, hover and focus out of the page.
 */
const ButtonLite = (props: ButtonLiteProps): JSX.Element => {
  const attrs: Record<string, unknown> = {};
  for (const key in props)
    if (key.startsWith("data-") || key.startsWith("aria-"))
      attrs[key] = (props as Record<string, unknown>)[key];
  /** Whether the button is disabled now. */
  const disabled = (): boolean => {
    const value = props.isDisabled;
    return !!(typeof value === "function" ? value() : value);
  };
  return (
    <button
      data-radius={props.radius}
      {...attrs}
      data-slot="button"
      type="button"
      id={props.id}
      class={
        props.$cls ??
        buttonVariants({
          fullWidth: props.fullWidth,
          isIconOnly: props.isIconOnly,
          size: props.size,
          variant: props.variant,
        })
      }
      disabled={disabled()}
      data-disabled={disabled() ? "true" : undefined}
      onClick={props.onPress}
    >
      {props.children}
    </button>
  );
};

export { ButtonLite };
export type { ButtonLiteProps };
