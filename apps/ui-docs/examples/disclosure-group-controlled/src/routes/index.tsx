// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/disclosure-group/controlled.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { ChevronDown, ChevronUp } from "lucide";
import { cn } from "tailwind-variants";
import { Button } from "@rivetjs/ui/button";
import { Disclosure } from "@rivetjs/ui/disclosure";
import { DisclosureGroup, useDisclosureGroupNavigation } from "@rivetjs/ui/disclosure-group";
import { Separator } from "@rivetjs/ui/separator";

export const head = { title: "DisclosureGroup: Controlled" };

// #region demo
export function Controlled() {
  const expandedKeys = signal(new Set<string | number>(["arrival"]));
  const itemIds = ["arrival", "parking"]; // Track our disclosure items

  // Rivet: `isPrevDisabled` / `isNextDisabled` are accessors; `onPrevious` / `onNext` read the latest keys.
  const { isNextDisabled, isPrevDisabled, onNext, onPrevious } = useDisclosureGroupNavigation({
    expandedKeys,
    itemIds,
    onExpandedChange: (keys) => expandedKeys.set(keys),
  });

  return (
    <div class="w-full max-w-md">
      <div class="flex flex-col gap-4 rounded-3xl p-4">
        <div class="mb-2 flex items-center justify-between">
          <h3 class="text-lg font-semibold">Guest guide</h3>
          <div class="flex gap-2">
            <Button aria-label="Previous disclosure" isDisabled={isPrevDisabled} size="sm" variant="secondary" onPress={onPrevious}>
              <Icon class="size-4" icon={ChevronUp} />
            </Button>
            <Button aria-label="Next disclosure" isDisabled={isNextDisabled} size="sm" variant="secondary" onPress={onNext}>
              <Icon class="size-4" icon={ChevronDown} />
            </Button>
          </div>
        </div>
        <DisclosureGroup expandedKeys={expandedKeys}>
          <Disclosure aria-label="How to get in" id="arrival">
            <Disclosure.Heading>
              <Button
                slot="trigger"
                variant={expandedKeys().has("arrival") ? "secondary" : "tertiary"}
                class={cn("w-full border-none", {
                  "bg-transparent": !expandedKeys().has("arrival"),
                })}
              >
                <span class="w-full text-start">How to get in</span>
                <Disclosure.Indicator class="text-muted" />
              </Button>
            </Disclosure.Heading>
            <Disclosure.Content>
              <Disclosure.Body class="mx-2 flex flex-col gap-2 p-4">
                <p class="text-sm text-muted">The key box is to the left of the door. The code comes by text on the day you arrive.</p>
                <p class="text-sm text-muted">After 22:00 use the side entrance.</p>
              </Disclosure.Body>
            </Disclosure.Content>
          </Disclosure>
          <Separator class="my-2" />
          <Disclosure id="parking">
            <Disclosure.Heading>
              <Button
                slot="trigger"
                variant={expandedKeys().has("parking") ? "secondary" : "tertiary"}
                class={cn("w-full border-none", {
                  "bg-transparent": !expandedKeys().has("parking"),
                })}
              >
                <span class="w-full text-start">Where to park</span>
                <Disclosure.Indicator class="text-muted" />
              </Button>
            </Disclosure.Heading>
            <Disclosure.Content>
              <Disclosure.Body class="mx-2 flex flex-col gap-2 p-4">
                <p class="text-sm text-muted">Two places behind the house are ours, numbers 4 and 5.</p>
                <p class="text-sm text-muted">On market days the street is closed until 14:00.</p>
              </Disclosure.Body>
            </Disclosure.Content>
          </Disclosure>
        </DisclosureGroup>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <Controlled />
    </div>
  );
}
