import { moveRadio, type MoveRadioOptions } from "@rivetjs/cdk/radio-group/motion";
import { bindRef } from "@rivetjs/runtime/dom";

/** What the app gave to the group and still has to get, while the dot moves. */
interface GroupProps {
  /** The `ref` of the app: a function or a signal that gets the element of the group. */
  ref?: unknown;
  /** Called with the new choice, after the dot went on its way. */
  onChange?: (value: string) => void;
}

/**
 * The `ref` and the `onChange` of a group whose dot goes over to the new choice. Those of the app are called
 * too.
 */
export function radioMotion(props: GroupProps, options?: MoveRadioOptions) {
  let group: HTMLElement | null = null;
  return {
    /** Keeps the element of the group for the motion, and hands it to the app. */
    ref(element: HTMLElement | null) {
      group = element;
      bindRef(element as never, props.ref as never);
    },
    /** Sends the dot from the old choice to the new one, then tells the app. */
    onChange(value: string) {
      if (group) moveRadio(group, value, options);
      props.onChange?.(value);
    },
  };
}
