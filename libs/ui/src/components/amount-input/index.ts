import { AmountInputKey, AmountInputKeypad } from "./keypad.tsx";
import type { AmountInputKeyProps, AmountInputKeypadProps } from "./keypad.tsx";
import { AmountInputAside, AmountInputNote } from "./note.tsx";
import type { AmountInputAsideProps, AmountInputNoteProps } from "./note.tsx";
import { AmountInputResult } from "./result.tsx";
import type { AmountInputResultProps } from "./result.tsx";
import { AmountInputRoot } from "./root.tsx";
import type { AmountInputRootProps } from "./root.tsx";
import { AmountInputDone, AmountInputSubmit } from "./submit.tsx";
import type { AmountInputDoneProps, AmountInputSubmitProps } from "./submit.tsx";
import { AmountInputField, AmountInputValue } from "./value.tsx";
import type { AmountInputFieldProps, AmountInputValueProps } from "./value.tsx";

/** An amount typed on a keypad, checked against a balance and sent. */
export const AmountInput = Object.assign(AmountInputRoot, {
  Root: AmountInputRoot,
  Value: AmountInputValue,
  Field: AmountInputField,
  Note: AmountInputNote,
  Aside: AmountInputAside,
  Keypad: AmountInputKeypad,
  Key: AmountInputKey,
  Result: AmountInputResult,
  Submit: AmountInputSubmit,
  Done: AmountInputDone,
});

/** The props of all parts by name, such as `AmountInput["RootProps"]`. */
export type AmountInput = {
  Props: AmountInputRootProps;
  RootProps: AmountInputRootProps;
  ValueProps: AmountInputValueProps;
  FieldProps: AmountInputFieldProps;
  NoteProps: AmountInputNoteProps;
  AsideProps: AmountInputAsideProps;
  KeypadProps: AmountInputKeypadProps;
  KeyProps: AmountInputKeyProps;
  ResultProps: AmountInputResultProps;
  SubmitProps: AmountInputSubmitProps;
  DoneProps: AmountInputDoneProps;
};

export type { AmountInputState } from "@rivetjs/cdk/amount-input";
export { amountInputVariants } from "../../../styles/src/components/amount-input/index.ts";
export type { AmountInputVariants } from "../../../styles/src/components/amount-input/index.ts";
export { useAmountInput } from "./context.ts";
export type { AmountInputControls } from "./context.ts";
export * from "./keypad.tsx";
export type { AmountInputLabels } from "./labels.ts";
export * from "./note.tsx";
export * from "./result.tsx";
export * from "./root.tsx";
export type { AmountInputRootProps as AmountInputProps } from "./root.tsx";
export * from "./submit.tsx";
export * from "./value.tsx";
