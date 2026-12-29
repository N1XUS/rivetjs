// Ported from HeroUI v3.2.6 packages/react/src/components/input-otp/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { InputOTPGroup, InputOTPRoot, InputOTPSeparator, InputOTPSlot } from "./input-otp.tsx";
import type {
  InputOTPGroupProps,
  InputOTPRootProps,
  InputOTPSeparatorProps,
  InputOTPSlotProps,
} from "./input-otp.tsx";

/**
 * A field for a one-time code: one box per character, over a single hidden input that takes typing, pasting
 * and the code from an SMS.
 */
export const InputOTP = Object.assign(InputOTPRoot, {
  Root: InputOTPRoot,
  Group: InputOTPGroup,
  Slot: InputOTPSlot,
  Separator: InputOTPSeparator,
});

/** The props of all parts by name, such as `InputOTP["SlotProps"]`. */
export type InputOTP = {
  Props: InputOTPRootProps;
  RootProps: InputOTPRootProps;
  GroupProps: InputOTPGroupProps;
  SlotProps: InputOTPSlotProps;
  SeparatorProps: InputOTPSeparatorProps;
};

export { InputOTPGroup, InputOTPRoot, InputOTPSeparator, InputOTPSlot };

export type {
  InputOTPRootProps,
  InputOTPRootProps as InputOTPProps,
  InputOTPGroupProps,
  InputOTPSlotProps,
  InputOTPSeparatorProps,
} from "./input-otp.tsx";

export { inputOTPVariants } from "../../../styles/src/components/input-otp/index.ts";

export type { InputOTPVariants } from "../../../styles/src/components/input-otp/index.ts";

/** For `pattern`: the code takes digits only, letters and signs are refused. */
export const REGEXP_ONLY_DIGITS = "^\\d+$";
/** For `pattern`: the code takes Latin letters only, digits and signs are refused. */
export const REGEXP_ONLY_CHARS = "^[a-zA-Z]+$";
/** For `pattern`: the code takes digits and Latin letters, no signs and no spaces. */
export const REGEXP_ONLY_DIGITS_AND_CHARS = "^[a-zA-Z0-9]+$";
