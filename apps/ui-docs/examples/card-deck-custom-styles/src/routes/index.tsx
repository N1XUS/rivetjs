import { Icon } from "@rivetjs/kit/icon";
import { CardDeck } from "@rivetjs/ui/card-deck";
import { ThumbsDown, ThumbsUp } from "lucide";

export const head = { title: "CardDeck: Tailwind CSS" };

// #region demo
const CLAIMS = [
  { id: "one", text: "Meetings need an agenda." },
  { id: "two", text: "A walk is a meeting." },
  { id: "three", text: "No calls before ten." },
];

export function CustomStyles() {
  return (
    <CardDeck
      class="gap-2 [--card-deck-radius:0.75rem] [--card-deck-width:22rem]"
      items={CLAIMS}
      textValue={(claim) => claim.text}
      renderEmptyState={() => "Thank you."}
      renderActions={() => (
        <CardDeck.Actions aria-label="Your opinion" class="gap-2">
          <CardDeck.Action action="left" aria-label="Disagree" class="h-12 w-24 rounded-lg">
            <Icon icon={ThumbsDown} />
          </CardDeck.Action>
          <CardDeck.Action action="right" aria-label="Agree" class="h-12 w-24 rounded-lg">
            <Icon icon={ThumbsUp} />
          </CardDeck.Action>
        </CardDeck.Actions>
      )}
    >
      {(claim) => (
        <CardDeck.Card class="flex h-52 items-end border-2 border-foreground p-5 text-2xl font-semibold text-balance shadow-none">
          {claim().text}
          <CardDeck.Mark side="left" class="rounded-lg">
            <Icon icon={ThumbsDown} />
          </CardDeck.Mark>
          <CardDeck.Mark side="right" class="rounded-lg">
            <Icon icon={ThumbsUp} />
          </CardDeck.Mark>
        </CardDeck.Card>
      )}
    </CardDeck>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center py-6">
      <CustomStyles />
    </div>
  );
}
