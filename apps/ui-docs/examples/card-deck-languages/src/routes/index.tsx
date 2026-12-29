import { Icon } from "@rivetjs/kit/icon";
import { CardDeck } from "@rivetjs/ui/card-deck";
import { Check, X } from "lucide";

export const head = { title: "CardDeck: Other Languages" };

// #region demo
const DINNERS = ["Suppe", "Nudeln", "Salat"].map((name) => ({ id: name, name }));

export function Languages() {
  return (
    <CardDeck
      lang="de"
      items={DINNERS}
      textValue={(dinner) => dinner.name}
      announcement={(name, position, total) => (name ? `${name}, ${position} von ${total}` : "Keine Karten mehr")}
      renderEmptyState={() => "Das war alles."}
      renderActions={() => (
        <CardDeck.Actions aria-label="Entscheiden">
          <CardDeck.Action action="left" aria-label="Weglassen">
            <Icon icon={X} />
          </CardDeck.Action>
          <CardDeck.Action action="right" aria-label="Merken">
            <Icon icon={Check} />
          </CardDeck.Action>
        </CardDeck.Actions>
      )}
    >
      {(dinner) => <CardDeck.Card class="grid h-44 place-items-center text-2xl font-semibold">{dinner().name}</CardDeck.Card>}
    </CardDeck>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center py-6">
      <Languages />
    </div>
  );
}
