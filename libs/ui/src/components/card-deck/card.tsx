import type { SwipeDirection } from "@rivetjs/cdk/card-deck";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { cardDeckVariants } from "../../../styles/src/components/card-deck/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";

const SLOTS = cardDeckVariants();

/** What an app passes to `CardDeck.Card`, all of it for the element. */
export interface CardDeckCardProps extends PartProps<"div"> {}

/** The face of one card, which moves with the finger. */
export const CardDeckCard = (props: CardDeckCardProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div
      data-slot="card-deck-card"
      {...rest}
      class={composeSlotClassName(SLOTS.card, local.class)}
      data-deck-face=""
    >
      {local.children}
    </div>
  );
};

/** What an app passes to `CardDeck.Mark`: its side, and an icon as the content. */
export interface CardDeckMarkProps extends PartProps<"span"> {
  /** Shown while the card is pulled to this side. */
  side: SwipeDirection;
}

/** Says on the card what letting go would do. It shows on the way to its side. */
export const CardDeckMark = (props: CardDeckMarkProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "side"]);
  return (
    <span
      aria-hidden="true"
      data-slot="card-deck-mark"
      {...rest}
      class={composeSlotClassName(SLOTS.mark, local.class)}
      data-deck-mark={local.side}
    >
      {local.children}
    </span>
  );
};
