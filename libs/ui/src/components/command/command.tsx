// Command: a palette over the page where somebody types what they want to do. A search field, the rows that match it in groups, a header and a
// footer; sizes and backdrop looks. Parts `.Backdrop`, `.Container`, `.Dialog`, `.Header`, `.InputGroup` (+ `.Prefix` / `.Input` /
// `.ClearButton` / `.Suffix`), `.List`, `.Group`, `.Item`, `.Separator`, `.Footer`.
// - Motion (`isAnimated`, default on): cdk `attachDialogMotion` with a quicker pace (out of the trigger in 200 ms, back in 130; opened with a key
//   a 90 ms fade, nothing travels), rows and the edge of the panel follow the typing (cdk `/list-motion`, loaded when a palette opens), one
//   hover mark (`/row-mark`). A trigger that looks like a search field marks its icon `data-shared="search"`: the palette starts where it is.
// - Root = cdk `DialogTrigger` (a `<Button>` child opens it; `isOpen` value or two-way Signal / `defaultOpen` / `onOpenChange`).
// - `.Backdrop` = cdk `ModalOverlay` (div overlay layer, `isDismissable` default true, `variant` opaque / blur / transparent),
//   `.Container` = cdk `Modal` (`size` sm / md / lg → the dialog's max width and height, through context).
// - `.Dialog` = cdk `Dialog` (default `aria-label` "Command palette") wrapping a cdk `Autocomplete`: the search field drives the
//   list with virtual focus (arrows move, Enter runs); `inputValue` / `defaultInputValue` / `onInputChange`; `filter` default =
//   case- and accent-insensitive substring of the item's `textValue` (collator created on first use).
// - `.InputGroup` = cdk `SearchField` (`autoFocus` default true, `data-empty` hides `.ClearButton`; Escape clears, then closes);
//   `.InputGroup.Input` = cdk `Input` (placeholder "Search commands..."), `.ClearButton` = ui `CloseButton` (the field's clear
//   button through its ButtonContext).
// - `.List` = cdk `Menu` (`renderEmptyState` default "No results"), `.Item` = `Dropdown.Item` (icon / description / shortcut
//   sugar; `textValue` carries extra search terms), `.Group` = `Dropdown.Section` with a `heading`, `.Separator` = ui `Separator`.
import { Dialog as DialogPrimitive, DialogTrigger as DialogTriggerPrimitive } from "@rivetjs/cdk/dialog";
import type { DialogProps as DialogPrimitiveProps, DialogTriggerProps } from "@rivetjs/cdk/dialog";
import { Autocomplete as AutocompletePrimitive } from "@rivetjs/cdk/autocomplete";
import type { AutocompleteProps as AutocompletePrimitiveProps } from "@rivetjs/cdk/autocomplete";
import { createFilter, type Filter } from "@rivetjs/cdk/i18n/filter";
import { Input as InputPrimitive } from "@rivetjs/cdk/input";
import type { InputProps as InputPrimitiveProps } from "@rivetjs/cdk/input";
import { Menu as MenuPrimitive } from "@rivetjs/cdk/menu";
import type { MenuProps as MenuPrimitiveProps } from "@rivetjs/cdk/menu";
import { ModalOverlay as ModalOverlayPrimitive, Modal as ModalPrimitive } from "@rivetjs/cdk/modal";
import type { ModalOverlayProps } from "@rivetjs/cdk/modal";
import { attachDialogMotion } from "@rivetjs/cdk/modal/motion";
import type { DialogMotion } from "@rivetjs/cdk/modal/motion";
import { attachRowMark } from "@rivetjs/cdk/row-mark";
import { SearchField as SearchFieldPrimitive } from "@rivetjs/cdk/search-field";
import type { SearchFieldProps as SearchFieldPrimitiveProps } from "@rivetjs/cdk/search-field";
import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { CommandVariants } from "../../../styles/src/components/command/index.ts";
import { commandVariants } from "../../../styles/src/components/command/index.ts";
import type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { moveRows } from "../../utils/list-motion.ts";
import { overlayMotion } from "../../utils/overlay-motion.ts";
import { portalTheme } from "../../utils/portal-theme.ts";
import { splitLive } from "../../utils/live.tsx";
import { CloseButtonRoot } from "../close-button/close-button.tsx";
import type { CloseButtonRootProps } from "../close-button/close-button.tsx";
import { DropdownItem, DropdownSection } from "../dropdown/dropdown.tsx";
import type { DropdownItemProps, DropdownSectionProps } from "../dropdown/dropdown.tsx";
import { HeaderRoot } from "../header/header.tsx";
import { SeparatorRoot } from "../separator/separator.tsx";
import type { SeparatorRootProps } from "../separator/separator.tsx";
import { SurfaceContext } from "../surface/index.ts";
import { focusField, isKeyLast } from "./focus.ts";

const SLOTS = commandVariants();
const DEFAULT_SURFACE_CONTEXT = { variant: "default" as SurfaceVariants["variant"] };

interface CommandContext {
  size?: CommandVariants["size"];
}
const CommandContext = createContext<CommandContext>({});
interface CommandMotionContext {
  isAnimated?: boolean;
}
const CommandMotionContext = createContext<CommandMotionContext>({});

/** Out of the field in 200 ms, back in 130: a palette is opened many times a day. */
const commandMotion: DialogMotion = (parts, source) => attachDialogMotion(parts, source, { opening: 26, closing: 36, isQuick: isKeyLast });

let collator: Filter | undefined;
/** Default filter: substring match, case- and accent-insensitive (collator created on first use). */
function containsText(textValue: string, inputValue: string): boolean {
  return (collator ??= createFilter({ sensitivity: "base" })).contains(textValue, inputValue);
}

type DivProps = Omit<JSX.IntrinsicElements["div"], "class"> & { class?: string; children?: Content };

/* -------------------------------------------------------------------------------------------------
 * Command Root / Backdrop / Container
 * -----------------------------------------------------------------------------------------------*/
type CommandRootProps = DialogTriggerProps;

const CommandRoot = (props: CommandRootProps): JSX.Element => <DialogTriggerPrimitive {...props} />;

interface CommandBackdropProps extends ModalOverlayProps {
  /** Backdrop look. @default "opaque" */
  variant?: CommandVariants["variant"];
  /** Close on a press outside the palette. @default true */
  isDismissable?: boolean;
  /**
   * The palette comes out of its trigger (or `origin`) and goes back into it, opened with a key it only fades, and the rows move to their
   * new places while somebody types. `false`: short CSS fades, no motion in the list. Read once.
   * @default true
   */
  isAnimated?: boolean;
}

const CommandBackdrop = (props: CommandBackdropProps): JSX.Element => {
  overlayMotion();
  portalTheme();
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated", "isDismissable", "onEnter", "variant"]);
  const onEnter = local.onEnter;
  const isAnimated = untrack(() => local.isAnimated) !== false;
  const children = local.children;
  return (
    <ModalOverlayPrimitive
      data-slot="command-backdrop"
      {...rest}
      class={commandVariants({ variant: local.variant }).backdrop({ class: local.class as string | undefined })}
      isDismissable={local.isDismissable ?? true}
      motion={isAnimated ? commandMotion : undefined}
      onEnter={(overlay) => {
        focusField(overlay);
        return onEnter?.(overlay);
      }}
    >
      {() => (
        <Provider token={CommandMotionContext} value={{ isAnimated }}>
          {children as Content}
        </Provider>
      )}
    </ModalOverlayPrimitive>
  );
};

interface CommandContainerProps extends Omit<ModalOverlayProps, "isDismissable"> {
  /** Palette width and maximum height. @default "md" */
  size?: CommandVariants["size"];
}

const CommandContainer = (props: CommandContainerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "size"]);
  const context: CommandContext = {
    get size() {
      return local.size;
    },
  };
  const children = local.children;
  return (
    <ModalPrimitive data-slot="command-container" {...rest} class={composeSlotClassName(SLOTS.container, local.class as string | undefined)}>
      {() => (
        <Provider token={CommandContext} value={context}>
          {children as Content}
        </Provider>
      )}
    </ModalPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Command Dialog (cdk Dialog + Autocomplete)
 * -----------------------------------------------------------------------------------------------*/
interface CommandDialogProps
  extends Omit<DialogPrimitiveProps, "class" | "children">, Pick<AutocompletePrimitiveProps, "inputValue" | "defaultInputValue" | "onInputChange" | "filter"> {
  class?: string;
  children?: Content;
}

const CommandDialog = (props: CommandDialogProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "defaultInputValue", "filter", "inputValue", "onInputChange"]);
  const context = useContext(CommandContext);
  const children = local.children;
  const filter = local.filter ?? containsText;
  const content = () => (
    <DialogPrimitive
      aria-label="Command palette"
      data-slot="command-dialog"
      {...rest}
      class={commandVariants({ size: context.size }).dialog({ class: local.class })}
    >
      <AutocompletePrimitive
        defaultInputValue={local.defaultInputValue}
        filter={filter}
        inputValue={local.inputValue as never}
        onInputChange={local.onInputChange}
      >
        {children}
      </AutocompletePrimitive>
    </DialogPrimitive>
  );
  return (
    <Provider token={SurfaceContext} value={DEFAULT_SURFACE_CONTEXT}>
      {content()}
    </Provider>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Command Header / Footer / InputGroup parts
 * -----------------------------------------------------------------------------------------------*/
const divPart =
  (slot: "header" | "footer" | "prefix" | "suffix", dataSlot: string, shared?: string) =>
  (props: DivProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    return (
      <div class={composeSlotClassName(SLOTS[slot], local.class)} data-slot={dataSlot} data-shared={shared} {...rest}>
        {local.children}
      </div>
    );
  };

const CommandHeader = divPart("header", "command-header");
const CommandFooter = divPart("footer", "command-footer");
const CommandInputGroupPrefix = divPart("prefix", "command-input-group-prefix", "search");
const CommandInputGroupSuffix = divPart("suffix", "command-input-group-suffix");

interface CommandInputGroupProps extends Omit<SearchFieldPrimitiveProps, "class" | "children"> {
  class?: string;
  children?: Content;
}

const CommandInputGroup = (props: CommandInputGroupProps): JSX.Element => {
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

type CommandInputProps = Omit<InputPrimitiveProps, "class"> & { class?: string };

const CommandInput = (props: CommandInputProps): JSX.Element => {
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

type CommandClearButtonProps = CloseButtonRootProps;

const CommandClearButton = (props: CommandClearButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return <CloseButtonRoot aria-label="Clear search" {...rest} class={composeSlotClassName(SLOTS.clearButton, local.class as string | undefined)} />;
};

/* -------------------------------------------------------------------------------------------------
 * Command List / Item / Group / Separator
 * -----------------------------------------------------------------------------------------------*/
interface CommandListProps<T extends object = object> extends Omit<MenuPrimitiveProps<T>, "class"> {
  class?: string;
}

function CommandList<T extends object = object>(props: CommandListProps<T>): JSX.Element {
  const [local, rest] = splitLive(props as CommandListProps<object>, ["class", "renderEmptyState"]);
  const empty = local.renderEmptyState;
  const isAnimated = useContext(CommandMotionContext).isAnimated !== false;
  const move = isAnimated ? moveRows('[data-slot="command-dialog"]', () => true) : undefined;
  return (
    <MenuPrimitive
      aria-label="Commands"
      beforeRowsChange={
        // On its way the palette is held at one height: it takes the new one when it has arrived.
        move && ((change) => void (change.rows.closest("[data-entering], [data-exiting]") || move(change)))
      }
      data-list-motion={isAnimated ? "" : undefined}
      data-slot="command-list"
      rowMark={isAnimated ? attachRowMark : undefined}
      {...(rest as MenuPrimitiveProps<object>)}
      class={composeSlotClassName(SLOTS.list, local.class)}
      renderEmptyState={() => <div class={SLOTS.empty()}>{empty ? empty() : "No results"}</div>}
    />
  );
}

type CommandItemProps = DropdownItemProps;

const CommandItem = (props: CommandItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return <DropdownItem data-slot="command-item" {...rest} class={composeSlotClassName(SLOTS.item, local.class as string | undefined) as never} />;
};

interface CommandGroupProps extends DropdownSectionProps {
  /** The group's label. */
  heading?: Content;
}

const CommandGroup = (props: CommandGroupProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "heading"]);
  const heading = local.heading;
  return (
    <DropdownSection data-slot="command-group" {...rest} class={composeSlotClassName(SLOTS.group, local.class as string | undefined) as never}>
      {heading !== undefined && <HeaderRoot class={SLOTS.groupHeading()}>{heading}</HeaderRoot>}
      {local.children}
    </DropdownSection>
  );
};

type CommandSeparatorProps = SeparatorRootProps;

const CommandSeparator = (props: CommandSeparatorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return <SeparatorRoot {...rest} class={composeSlotClassName(SLOTS.separator, local.class as string | undefined)} />;
};

export {
  CommandRoot,
  CommandBackdrop,
  CommandContainer,
  CommandDialog,
  CommandHeader,
  CommandFooter,
  CommandInputGroup,
  CommandInputGroupPrefix,
  CommandInput,
  CommandClearButton,
  CommandInputGroupSuffix,
  CommandList,
  CommandItem,
  CommandGroup,
  CommandSeparator,
};
export type {
  CommandRootProps,
  CommandBackdropProps,
  CommandContainerProps,
  CommandDialogProps,
  DivProps as CommandPartProps,
  CommandInputGroupProps,
  CommandInputProps,
  CommandClearButtonProps,
  CommandListProps,
  CommandItemProps,
  CommandGroupProps,
  CommandSeparatorProps,
};
