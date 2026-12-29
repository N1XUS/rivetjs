import { attachSelectionActions } from "@rivetjs/cdk/selection-actions";
import type { PickedText, SelectionActionsController } from "@rivetjs/cdk/selection-actions";
import { createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { selectionActionsVariants } from "../../../styles/src/components/selection-actions/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";

const SLOTS = selectionActionsVariants();

/** What `useSelectionActions()` returns: the picked text and a way to let go of it. */
interface SelectionActionsState {
  /** The text that is picked right now, or `undefined`. */
  picked: () => PickedText | undefined;
  /** Lets go of the picked text, which also closes the bar. */
  clear: () => void;
}
const SelectionActionsContext = createContext<SelectionActionsState | null>(null);
/** The picked text and a way to let go of it, for a component of yours inside. */
const useSelectionActions = (): SelectionActionsState => {
  const context = useContext(SelectionActionsContext);
  if (!context) throw new Error("useSelectionActions outside SelectionActions");
  return context;
};

/** Props of a part that is a `div`: its attributes, a class and what stands in it. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in this part, in your order. */
  children?: Content;
};

/** Props of the text and its bar as a whole. */
interface SelectionActionsRootProps extends DivProps {
  /** Lets one press pick a whole sentence. Without it only selected text counts. Read once. @default true */
  picksSentences?: boolean;
  /** Called when another text is picked, and with `undefined` when nothing is. */
  onPickedChange?: (picked: PickedText | undefined) => void;
  /** `SelectionActions.Content` with the text and `SelectionActions.Bar` with the actions. */
  children?: Content;
}

/** A text of which people press a sentence, or select any words, and choose what to do with them. */
const SelectionActionsRoot = (props: SelectionActionsRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "picksSentences", "onPickedChange"]);
  const element = createRef<HTMLDivElement>();
  const picked = signal<PickedText | undefined>(undefined);
  let controller: SelectionActionsController | undefined;
  clientEffect(
    () => {
      const root = element();
      if (!root) return;
      controller = untrack(() =>
        attachSelectionActions(root, {
          picksSentences: local.picksSentences,
          onChange(next) {
            picked.set(next);
            local.onPickedChange?.(next);
          },
        }),
      );
    },
    { when: "interaction" },
  );
  onCleanup(() => controller?.destroy());
  const state: SelectionActionsState = { picked: () => picked(), clear: () => controller?.clear() };
  /** The markup, in a function because the parts in it read the context. */
  const body = () => (
    <div
      ref={element}
      data-slot="selection-actions"
      role="group"
      tabIndex={local.picksSentences === false ? undefined : 0}
      {...rest}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-selection-actions=""
    >
      {local.children}
    </div>
  );
  return (
    <Provider token={SelectionActionsContext} value={state}>
      {body()}
    </Provider>
  );
};

/** The text that can be picked from. Anything may be in it: paragraphs, a `Markdown`, a list. */
const SelectionActionsContent = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div
      data-slot="selection-actions-content"
      {...rest}
      class={composeSlotClassName(SLOTS.content, local.class)}
    >
      {local.children}
    </div>
  );
};

/** The bar with the actions. It stands under what is picked and slides to the next piece. */
const SelectionActionsBar = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div
      aria-label="Actions"
      data-slot="selection-actions-bar"
      role="toolbar"
      {...rest}
      class={composeSlotClassName(SLOTS.bar, local.class)}
      data-selection-bar=""
      data-state="closed"
    >
      {local.children}
    </div>
  );
};

/** Props of one action in the bar, those of `Button`. */
interface SelectionActionsActionProps extends Omit<ButtonRootProps, "class" | "onPress"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Called at the press with the text that is picked. */
  onAction?: (picked: PickedText) => void;
  /**
   * Lets go of the text afterwards. `false` for an action that changes the words, so the same sentence stays
   * picked.
   *
   * @default true
   */
  closes?: boolean;
}

/** One thing that can be done with the picked text, a small button in the bar. */
const SelectionActionsAction = (props: SelectionActionsActionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "onAction", "closes"]);
  const state = useSelectionActions();
  return (
    <ButtonRoot
      variant="ghost"
      size="sm"
      data-slot="selection-actions-action"
      {...rest}
      class={composeSlotClassName(SLOTS.action, local.class)}
      onPress={() => {
        const picked = untrack(state.picked);
        if (!picked) return;
        local.onAction?.(picked);
        if (local.closes !== false) state.clear();
      }}
    />
  );
};

export {
  SelectionActionsAction,
  SelectionActionsBar,
  SelectionActionsContent,
  SelectionActionsRoot,
  useSelectionActions,
};
export type { SelectionActionsActionProps, SelectionActionsRootProps, SelectionActionsState };
