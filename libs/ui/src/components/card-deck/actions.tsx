import { untrack } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { cardDeckVariants } from "../../../styles/src/components/card-deck/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { useDeck } from "./context.ts";
import type { CardDeckActionType, CardDeckState } from "./context.ts";

const SLOTS = cardDeckVariants();

/** What an app passes to `CardDeck.Actions`, all of it for the element. */
export interface CardDeckActionsProps extends PartProps<"div"> {}

/** The row of buttons below the pile. */
export const CardDeckActions = (props: CardDeckActionsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div
      role="group"
      data-slot="card-deck-actions"
      {...rest}
      class={composeSlotClassName(SLOTS.actions, local.class)}
    >
      {local.children}
    </div>
  );
};

/** What an app passes to `CardDeck.Action`: what it does, and an icon or words as the content. */
export interface CardDeckActionProps
  extends Omit<PartProps<"button">, "disabled" | "type">, DOMRenderProps<"button", CardDeckState> {
  /** Throw the top card to the left or the right, or bring the last one back. */
  action: CardDeckActionType;
  /** What it means here: "Skip", "Save", "Undo". Not needed when it has words in it. */
  "aria-label"?: string;
}

/** A button that throws the top card or brings the last one back. Works anywhere inside of the deck, also on a card. */
export const CardDeckAction = (props: CardDeckActionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["action", "children", "class", "onClick", "render"]);
  const { state } = useDeck("CardDeck.Action");
  /** Says that there is nothing to do. Not `disabled`: the button that threw the last card keeps the focus. */
  const isOff = (): "true" | undefined => (state.can(local.action) ? undefined : "true");
  /** Runs the click of the app first, which may keep ours from running. */
  const press = (event: Event): void => {
    if (appFirst(local.onClick, event)) state.act(untrack(() => local.action));
  };
  if (local.render) {
    return local.render(
      {
        "data-slot": "card-deck-action",
        ...rest,
        class: composeSlotClassName(SLOTS.action, local.class),
        "data-action": local.action,
        "aria-disabled": isOff,
        onClick: press,
        children: local.children,
      },
      state,
    );
  }
  return (
    <button
      type="button"
      data-slot="card-deck-action"
      {...rest}
      class={composeSlotClassName(SLOTS.action, local.class)}
      data-action={local.action}
      aria-disabled={isOff()}
      onClick={press}
    >
      {local.children}
    </button>
  );
};
