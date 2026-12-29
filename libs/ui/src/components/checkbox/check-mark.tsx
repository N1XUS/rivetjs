import type { JSX } from "@rivetjs/runtime/jsx-runtime";

/** What the mark shows: a tick, nothing, or the line for "some of them". */
export type CheckMarkState = "on" | "off" | "some";

/** Props of the drawing in a box. */
export interface CheckMarkProps {
  /** What the mark shows. Without it the stylesheet decides, from `:checked` of the input. */
  state?: () => CheckMarkState;
  /** The `data-slot` of the drawing. */
  slot: () => string;
}

/**
 * One drawing for all three states, so that a tick can bend into a line and run back along its way. Its two lines are lucide's `Check`
 * cut at the bend; lying flat they are its `Minus`. Look and motion stand in the utility `check-mark`.
 */
export const CheckMark = (props: CheckMarkProps): JSX.Element => (
  <svg
    aria-hidden="true"
    role="presentation"
    class="check-mark"
    data-slot={props.slot()}
    data-mark={props.state?.()}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="3"
    stroke-linecap="round"
  >
    <g>
      <line x1="-7.07" x2="0" />
      <line x1="0" x2="15.56" />
    </g>
  </svg>
);

/** Props of the mark that follows a box. */
interface BoxMarkProps {
  /** Whether the box is ticked. */
  isSelected: () => boolean;
  /** Whether only some of what it stands for is ticked. This one wins. */
  isIndeterminate: () => boolean;
}

/** What the mark of a box shows. */
const markOf = (props: BoxMarkProps): CheckMarkState => {
  if (props.isIndeterminate()) return "some";
  return props.isSelected() ? "on" : "off";
};

/** The mark of a box that is ticked, partly ticked or empty. */
export const BoxMark = (props: BoxMarkProps): JSX.Element => (
  <CheckMark
    state={() => markOf(props)}
    slot={() =>
      props.isIndeterminate()
        ? "checkbox-default-indicator--indeterminate"
        : "checkbox-default-indicator--checkmark"
    }
  />
);
