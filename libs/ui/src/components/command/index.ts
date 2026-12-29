import { CommandBackdrop, CommandContainer, CommandDialog, CommandRoot } from "./layers.tsx";
import { CommandClearButton, CommandInput, CommandInputGroup } from "./field.tsx";
import { CommandFooter, CommandHeader, CommandInputGroupPrefix, CommandInputGroupSuffix } from "./parts.tsx";
import { CommandGroup, CommandItem, CommandList, CommandSeparator } from "./list.tsx";
import type {
  CommandBackdropProps,
  CommandContainerProps,
  CommandDialogProps,
  CommandRootProps,
} from "./layers.tsx";
import type { CommandClearButtonProps, CommandInputGroupProps, CommandInputProps } from "./field.tsx";
import type {
  CommandGroupProps,
  CommandItemProps,
  CommandListProps,
  CommandSeparatorProps,
} from "./list.tsx";
import type { CommandPartProps } from "./parts.tsx";

/** The row with the search field, with its own parts for what stands around the field. */
const InputGroup = Object.assign(CommandInputGroup, {
  Prefix: CommandInputGroupPrefix,
  Input: CommandInput,
  ClearButton: CommandClearButton,
  Suffix: CommandInputGroupSuffix,
});

/** A palette over the page where people type what they want to do. */
export const Command = Object.assign(CommandRoot, {
  Root: CommandRoot,
  Backdrop: CommandBackdrop,
  Container: CommandContainer,
  Dialog: CommandDialog,
  Header: CommandHeader,
  InputGroup,
  List: CommandList,
  Group: CommandGroup,
  Item: CommandItem,
  Separator: CommandSeparator,
  Footer: CommandFooter,
});

/** The props of the parts by name, such as `Command["DialogProps"]`. */
export type Command = {
  Props: CommandRootProps;
  RootProps: CommandRootProps;
  BackdropProps: CommandBackdropProps;
  ContainerProps: CommandContainerProps;
  DialogProps: CommandDialogProps;
  PartProps: CommandPartProps;
  InputGroupProps: CommandInputGroupProps;
  InputProps: CommandInputProps;
  ClearButtonProps: CommandClearButtonProps;
  ListProps: CommandListProps;
  GroupProps: CommandGroupProps;
  ItemProps: CommandItemProps;
  SeparatorProps: CommandSeparatorProps;
};

export { CommandRoot, CommandBackdrop, CommandContainer, CommandDialog } from "./layers.tsx";
export { CommandHeader, CommandFooter, CommandInputGroupPrefix, CommandInputGroupSuffix } from "./parts.tsx";
export { CommandInputGroup, CommandInput, CommandClearButton } from "./field.tsx";
export { CommandList, CommandItem, CommandGroup, CommandSeparator } from "./list.tsx";
export type {
  CommandRootProps,
  CommandRootProps as CommandProps,
  CommandBackdropProps,
  CommandContainerProps,
  CommandDialogProps,
} from "./layers.tsx";
export type { CommandPartProps } from "./parts.tsx";
export type { CommandInputGroupProps, CommandInputProps, CommandClearButtonProps } from "./field.tsx";
export type {
  CommandListProps,
  CommandItemProps,
  CommandGroupProps,
  CommandSeparatorProps,
} from "./list.tsx";

export { commandVariants } from "../../../styles/src/components/command/index.ts";

export type { CommandVariants } from "../../../styles/src/components/command/index.ts";
