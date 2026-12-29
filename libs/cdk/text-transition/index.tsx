// Text transitions: `swapText` changes a short text with an animation, `rollNumber` rolls the digits of a number to a new
// value. Spec: docs/design/specs/2026-12-23-voice-components-design.md.
export { stopTextSwap, swapText, TEXT_ANIMATIONS } from "./swap.ts";
export type { LetterSharing, SwapTextOptions, TextAnimation, TextAnimationName, TextAnimationStart, UnitPlace, UnitState } from "./swap.ts";
export { pairLetters, sharedLetters } from "./shared.ts";
export { rollNumber, stopNumberRoll } from "./roll.ts";
export type { RollNumberOptions } from "./roll.ts";
