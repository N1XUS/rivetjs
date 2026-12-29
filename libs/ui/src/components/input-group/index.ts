// Ported from HeroUI v3.2.6 packages/react/src/components/input-group/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  InputGroupInput,
  InputGroupPrefix,
  InputGroupRoot,
  InputGroupSuffix,
  InputGroupTextArea,
} from "./input-group.tsx";
import type {
  InputGroupInputProps,
  InputGroupPrefixProps,
  InputGroupRootProps,
  InputGroupSuffixProps,
  InputGroupTextAreaProps,
} from "./input-group.tsx";

/** One field with something before or after the text: an icon, a unit, a button. */
export const InputGroup = Object.assign(InputGroupRoot, {
  Root: InputGroupRoot,
  Input: InputGroupInput,
  TextArea: InputGroupTextArea,
  Prefix: InputGroupPrefix,
  Suffix: InputGroupSuffix,
});

/** The props of all parts by name, such as `InputGroup["PrefixProps"]`. */
export type InputGroup = {
  Props: InputGroupRootProps;
  RootProps: InputGroupRootProps;
  InputProps: InputGroupInputProps;
  TextAreaProps: InputGroupTextAreaProps;
  PrefixProps: InputGroupPrefixProps;
  SuffixProps: InputGroupSuffixProps;
};

export { InputGroupInput, InputGroupPrefix, InputGroupRoot, InputGroupSuffix, InputGroupTextArea };

export type {
  InputGroupRootProps,
  InputGroupRootProps as InputGroupProps,
  InputGroupInputProps,
  InputGroupTextAreaProps,
  InputGroupPrefixProps,
  InputGroupSuffixProps,
} from "./input-group.tsx";
// Not a member of `InputGroup`: a page with a plain group would load button and eye too.
export { InputGroupPasswordToggle } from "./password-toggle.tsx";
export type {
  InputGroupPasswordToggleProps,
  PasswordToggleLabels,
  PasswordToggleState,
} from "./password-toggle.tsx";

export { inputGroupVariants } from "../../../styles/src/components/input-group/index.ts";

export type { InputGroupVariants } from "../../../styles/src/components/input-group/index.ts";
