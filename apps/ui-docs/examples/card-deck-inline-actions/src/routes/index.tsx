import { CardDeck, useCardDeck } from "@rivetjs/ui/card-deck";

import lamp from "../../../_assets/shop-lamp.jpg";
import mug from "../../../_assets/shop-mug.jpg";
import tote from "../../../_assets/shop-tote.jpg";

export const head = { title: "CardDeck: Buttons on the Card" };

// #region demo
interface Shot {
  id: string;
  name: string;
  src: string;
}
const SHOTS: Shot[] = [
  { id: "mug", name: "Mug", src: mug },
  { id: "lamp", name: "Lamp", src: lamp },
  { id: "tote", name: "Tote bag", src: tote },
];
const wide = "size-auto min-h-11 flex-1 rounded-xl px-4 font-medium";

function Place() {
  const deck = useCardDeck();
  return (
    <span id="place" class="text-sm text-muted tabular-nums">
      {deck.position()} of {deck.total()}
    </span>
  );
}

export function InlineActions() {
  return (
    <CardDeck items={SHOTS} textValue={(shot) => shot.name} class="max-w-xl" renderEmptyState={() => "Everything is sorted."}>
      <header class="mx-auto flex w-full max-w-72 items-center justify-between">
        <Place />
        <CardDeck.Action action="undo" class="size-auto min-h-11 rounded-xl px-4 text-sm font-medium">
          Undo
        </CardDeck.Action>
      </header>
      <CardDeck.Stack>
        {(shot: () => Shot) => (
          <CardDeck.Card>
            <img src={shot().src} alt="" class="aspect-square w-full object-cover" />
            <div class="flex flex-col gap-3 p-4">
              <h3 class="font-semibold">{shot().name}</h3>
              <div class="flex gap-2">
                <CardDeck.Action action="left" class={wide}>
                  Bin
                </CardDeck.Action>
                <CardDeck.Action action="right" class={wide}>
                  Keep
                </CardDeck.Action>
              </div>
            </div>
          </CardDeck.Card>
        )}
      </CardDeck.Stack>
    </CardDeck>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center py-6">
      <InlineActions />
    </div>
  );
}
