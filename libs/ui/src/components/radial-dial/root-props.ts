import type { RadialDialVariants } from "../../../styles/src/components/radial-dial/index.ts";
import type { Given } from "../../utils/given.ts";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import type { RadialDialState } from "./context.ts";

/** What an app passes to `RadialDial`: the scale, the value and how both are written. */
export interface RadialDialRootProps extends Omit<ElementProps<"div">, "onChange" | "color"> {
  /** Says what is being set: "Timer". */
  "aria-label"?: string;
  /** Id of a visible label, in place of `aria-label`. */
  "aria-labelledby"?: string;
  /** The value, an accessor or a two-way Signal. */
  value?: Given<number>;
  /** The value to start with when nobody holds it. @default min */
  defaultValue?: number;
  /** Called with every step the pointer passes. */
  onChange?: (value: number) => void;
  /** Called when the dial has stopped on a step. */
  onChangeEnd?: (value: number) => void;
  /** The value at the start of the scale. @default 0 */
  min?: number;
  /** The value at the end of the scale. @default 60 */
  max?: number;
  /** The dial stops on these. @default 1 */
  step?: number;
  /** How many steps there are from one mark to the next. By default as many as it takes to have 75 marks or fewer. */
  stepsPerMark?: number;
  /** Every how many marks one is long and has a label. @default 10 */
  labelEvery?: number;
  /** The number in the middle. By default as many decimals as `step` has, small beside it. */
  formatValue?: (value: number) => string;
  /** The labels on the scale. By default without needless zeros. */
  formatLabel?: (value: number) => string;
  /** What a screen reader hears. By default the number and the unit. */
  valueText?: (value: number) => string;
  /** Stands below the number: "minutes". */
  unit?: string;
  /** Color of the handle and the marks up to it, also as a function of the value. @default the accent color */
  color?: string | ((value: number) => string);
  /** Name of the value in a form. */
  name?: string;
  /** How large the dial is. @default "md" */
  size?: RadialDialVariants["size"];
  /** Nothing can be changed, by the parts of yours neither. */
  isDisabled?: boolean;
  /** Turns off the ticks in the hand. */
  isSilent?: boolean;
  /** Turning `true` sends one wave around the marks: time is up. Say it in text too. */
  isDone?: boolean;
  /** What stands in the middle of the ring. Buttons in it keep their presses. @default Value and Below */
  children?: PartChildren<RadialDialState>;
}

/** The props the root uses itself. All others go to its element. */
export const OWN_PROPS = [
  "aria-label",
  "aria-labelledby",
  "children",
  "class",
  "color",
  "defaultValue",
  "formatLabel",
  "formatValue",
  "isDisabled",
  "isDone",
  "isSilent",
  "labelEvery",
  "max",
  "min",
  "name",
  "onChange",
  "onChangeEnd",
  "ref",
  "size",
  "step",
  "stepsPerMark",
  "style",
  "unit",
  "value",
  "valueText",
] as const;

/** The props of the root that its helpers read, each one live. */
export type OwnProps = Pick<RadialDialRootProps, (typeof OWN_PROPS)[number]>;
