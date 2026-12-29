import { For } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { CollapsibleHeader } from "@rivetjs/ui/collapsible-header";

export const head = { title: "CollapsibleHeader: Usage" };

// #region demo
const NOTES = [
  ["Paint for the shed", "Two tins of the dark green, one brush"],
  ["Train to Lund", "Seat 41, quiet car, bring headphones"],
  ["Sourdough", "Feed at eight, fold every half hour"],
  ["Birthday, Aunt Vera", "She has the book already. Tulips?"],
  ["Bike service", "Chain, rear brake, and the bell"],
  ["Names for the boat", "Not a pun this time"],
  ["Museum late opening", "Thursday until ten"],
  ["Garden", "Beans go in after the last frost"],
  ["Loose ideas", "A lamp that dims when you close the book"],
];

export function Basic() {
  return (
    <div class="w-full max-w-sm overflow-hidden rounded-2xl bg-surface p-px shadow-surface">
      <div id="notes" class="isolate h-96 overflow-y-auto rounded-[15px]" tabIndex={0} role="region" aria-label="Notes">
        <CollapsibleHeader class="[--collapsible-header-background:var(--surface)]">
          <CollapsibleHeader.Title>Notes</CollapsibleHeader.Title>
          <CollapsibleHeader.Actions>
            <Button variant="ghost">Edit</Button>
          </CollapsibleHeader.Actions>
        </CollapsibleHeader>
        <ul>
          <For each={NOTES} by={([title]) => title!}>
            {(note) => (
              <li class="border-b border-separator px-4 py-3">
                <p class="text-sm font-medium">{note()[0]}</p>
                <p class="truncate text-sm text-muted">{note()[1]}</p>
              </li>
            )}
          </For>
        </ul>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Basic />
    </div>
  );
}
