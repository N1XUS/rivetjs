import { Input as InputPrimitive } from "@rivetjs/cdk/input";
import type { InputProps as InputPrimitiveProps } from "@rivetjs/cdk/input";
import { SearchField as SearchFieldPrimitive } from "@rivetjs/cdk/search-field";
import type { SearchFieldProps as SearchFieldPrimitiveProps } from "@rivetjs/cdk/search-field";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { CloseButtonRoot } from "../close-button/close-button.tsx";
import type { CloseButtonRootProps } from "../close-button/close-button.tsx";
import { SLOTS } from "./slots.ts";

/** Props of the row with the search field, those of the cdk `SearchField`. */
export interface CommandInputGroupProps extends Omit<SearchFieldPrimitiveProps, "class" | "children"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** `Input`, with `Prefix`, `ClearButton` and `Suffix` around it as you need them. */
  children?: Content;
}

/** The row with the search field, which has the focus as soon as the palette is open. */
export const CommandInputGroup = (props: CommandInputGroupProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["autoFocus", "children", "class"]);
  return (
    <SearchFieldPrimitive
      aria-label="Search commands"
      data-slot="command-input-group"
      {...rest}
      autoFocus={local.autoFocus ?? true}
      class={composeSlotClassName(SLOTS.inputGroup, local.class)}
    >
      {local.children}
    </SearchFieldPrimitive>
  );
};

/** Props of the search field, those of the cdk `Input`. */
export type CommandInputProps = Omit<InputPrimitiveProps, "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** The field that people type in. Its placeholder is "Search commands..." unless you give one. */
export const CommandInput = (props: CommandInputProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "placeholder"]);
  return (
    <InputPrimitive
      data-slot="command-input"
      {...(rest as object)}
      class={composeSlotClassName(SLOTS.input, local.class)}
      placeholder={(local.placeholder ?? "Search commands...") as never}
    />
  );
};

/** Props of the button that empties the field, those of `CloseButton`. */
export type CommandClearButtonProps = CloseButtonRootProps;

/** The button that empties the search field. It hides while the field is empty. */
export const CommandClearButton = (props: CommandClearButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <CloseButtonRoot
      aria-label="Clear search"
      {...rest}
      class={composeSlotClassName(SLOTS.clearButton, local.class as string | undefined)}
    />
  );
};
