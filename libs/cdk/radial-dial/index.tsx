// `@rivetjs/cdk/radial-dial`: a round dial that turns like a knob. Behaviour only; `@rivetjs/ui/radial-dial` adds the look.
export { attachRadialDial } from "./attach.ts";
export {
  dialAngle,
  dialDigits,
  dialIndex,
  dialMarks,
  dialSteps,
  dialStepsPerMark,
  dialValue,
  isNarrow,
  markLit,
  markNear,
  SWEEP,
  type DialDigits,
  type DialMark,
  type DialRange,
} from "./scale.ts";
export type { RadialDialController, RadialDialOptions } from "./types.ts";
