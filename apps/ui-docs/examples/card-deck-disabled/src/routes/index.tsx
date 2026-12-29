import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { CardDeck } from "@rivetjs/ui/card-deck";
import { Switch } from "@rivetjs/ui/switch";
import { Check, Undo2, X } from "lucide";

export const head = { title: "CardDeck: Disabled" };

// #region demo
const DINNERS = ["Soup", "Pasta", "Curry", "Salad", "Pie"].map((name) => ({ id: name.toLowerCase(), name }));

export function Disabled() {
  const isLocked = signal(true);
  return (
    <div class="flex w-full max-w-xl flex-col items-center gap-6">
      <Switch isSelected={isLocked()} onChange={(next) => isLocked.set(next)}>
        <Switch.Content>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
          Lock the plan
        </Switch.Content>
      </Switch>
      <CardDeck
        items={DINNERS}
        textValue={(dinner) => dinner.name}
        defaultSwiped={[
          { key: "soup", direction: "left" },
          { key: "pasta", direction: "right" },
        ]}
        isDisabled={isLocked()}
        renderEmptyState={() => "The week is full."}
        renderActions={() => (
          <CardDeck.Actions aria-label="Decide">
            <CardDeck.Action action="left" aria-label="Not this week">
              <Icon icon={X} />
            </CardDeck.Action>
            <CardDeck.Action action="undo" aria-label="Undo">
              <Icon icon={Undo2} />
            </CardDeck.Action>
            <CardDeck.Action action="right" aria-label="Plan it">
              <Icon icon={Check} />
            </CardDeck.Action>
          </CardDeck.Actions>
        )}
      >
        {(dinner) => <CardDeck.Card class="grid h-44 place-items-center text-2xl font-semibold">{dinner().name}</CardDeck.Card>}
      </CardDeck>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center py-6">
      <Disabled />
    </div>
  );
}
