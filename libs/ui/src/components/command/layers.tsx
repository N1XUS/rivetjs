import { Autocomplete as AutocompletePrimitive } from "@rivetjs/cdk/autocomplete";
import type { AutocompleteProps as AutocompletePrimitiveProps } from "@rivetjs/cdk/autocomplete";
import { Dialog as DialogPrimitive, DialogTrigger as DialogTriggerPrimitive } from "@rivetjs/cdk/dialog";
import type { DialogProps as DialogPrimitiveProps, DialogTriggerProps } from "@rivetjs/cdk/dialog";
import { createFilter, type Filter } from "@rivetjs/cdk/i18n/filter";
import { ModalOverlay as ModalOverlayPrimitive, Modal as ModalPrimitive } from "@rivetjs/cdk/modal";
import type { ModalOverlayProps } from "@rivetjs/cdk/modal";
import { attachDialogMotion } from "@rivetjs/cdk/modal/motion";
import type { DialogMotion } from "@rivetjs/cdk/modal/motion";
import { untrack, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { CommandVariants } from "../../../styles/src/components/command/index.ts";
import { commandVariants } from "../../../styles/src/components/command/index.ts";
import type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { overlayMotion } from "../../utils/overlay-motion.ts";
import { portalTheme } from "../../utils/portal-theme.ts";
import { SurfaceContext } from "../surface/index.ts";
import { CommandContext, CommandMotionContext } from "./context.ts";
import { focusField, isKeyLast } from "./focus.ts";
import { SLOTS } from "./slots.ts";

const DEFAULT_SURFACE_CONTEXT = { variant: "default" as SurfaceVariants["variant"] };

/**
 * The way out of the trigger in 200 ms and back in 130, quicker than a dialog: a palette is opened many
 * times a day.
 */
const commandMotion: DialogMotion = (parts, source) =>
  attachDialogMotion(parts, source, { opening: 26, closing: 36, isQuick: isKeyLast });

let collator: Filter | undefined;
/**
 * The filter when the app gives none: the typed text is in the text of the row, whatever its case and
 * accents.
 */
function containsText(textValue: string, inputValue: string): boolean {
  return (collator ??= createFilter({ sensitivity: "base" })).contains(textValue, inputValue);
}

/** Props of the root, which holds what opens the palette and the palette itself. */
export type CommandRootProps = DialogTriggerProps;

/** A palette over the page where people type what they want to do. A button in it opens the palette. */
export const CommandRoot = (props: CommandRootProps): JSX.Element => <DialogTriggerPrimitive {...props} />;

/** Props of the layer over the page, which also knows how the palette closes. */
export interface CommandBackdropProps extends ModalOverlayProps {
  /** How the page behind looks: darkened, blurred or as it was. @default "opaque" */
  variant?: CommandVariants["variant"];
  /** Whether a press outside of the palette closes it. @default true */
  isDismissable?: boolean;
  /**
   * Lets the palette come out of its trigger (or `origin`) and go back into it, and the rows move to their
   * new places while somebody types. Opened with a key it only fades. `false`: short CSS fades, no motion in
   * the list. Read once.
   *
   * @default true
   */
  isAnimated?: boolean;
}

/** The layer over the page. A press on it closes the palette. */
export const CommandBackdrop = (props: CommandBackdropProps): JSX.Element => {
  overlayMotion();
  portalTheme();
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "isAnimated",
    "isDismissable",
    "onEnter",
    "variant",
  ]);
  const onEnter = local.onEnter;
  const isAnimated = untrack(() => local.isAnimated) !== false;
  const children = local.children;
  return (
    <ModalOverlayPrimitive
      data-slot="command-backdrop"
      {...rest}
      class={commandVariants({ variant: local.variant }).backdrop({
        class: local.class as string | undefined,
      })}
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

/** Props of the box that places the palette in the window. */
export interface CommandContainerProps extends Omit<ModalOverlayProps, "isDismissable"> {
  /** How wide the palette is and how high it may grow. @default "md" */
  size?: CommandVariants["size"];
}

/** The box that places the palette near the top of the window. */
export const CommandContainer = (props: CommandContainerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "size"]);
  const context: CommandContext = {
    get size() {
      return local.size;
    },
  };
  const children = local.children;
  return (
    <ModalPrimitive
      data-slot="command-container"
      {...rest}
      class={composeSlotClassName(SLOTS.container, local.class as string | undefined)}
    >
      {() => (
        <Provider token={CommandContext} value={context}>
          {children as Content}
        </Provider>
      )}
    </ModalPrimitive>
  );
};

/** Props of the palette, the surface with the field and the rows. `filter` decides which rows match. */
export interface CommandDialogProps
  extends
    Omit<DialogPrimitiveProps, "class" | "children">,
    Pick<AutocompletePrimitiveProps, "inputValue" | "defaultInputValue" | "onInputChange" | "filter"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The parts: `Command.InputGroup`, `Command.List`, and a header or a footer. */
  children?: Content;
}

/**
 * The palette itself. What is typed filters the rows, the arrow keys walk through them and Enter runs one.
 */
export const CommandDialog = (props: CommandDialogProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "defaultInputValue",
    "filter",
    "inputValue",
    "onInputChange",
  ]);
  const context = useContext(CommandContext);
  const children = local.children;
  const filter = local.filter ?? containsText;
  /** The markup, in a function because the parts in it read the context. */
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
