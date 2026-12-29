// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/accordion/custom-indicator.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { ChevronsDown, CircleChevronDown, Minus, Plus } from "lucide";
import { Accordion } from "@rivetjs/ui/accordion";

export const head = { title: "Accordion: Custom Indicator" };

// #region demo
export function CustomIndicator() {
  // Rivet: a two-way signal replaces `useState` + `onExpandedChange={setExpandedKeys}`.
  const expandedKeys = signal(new Set<string | number>([""]));

  return (
    <Accordion class="w-full max-w-md" expandedKeys={expandedKeys} variant="surface">
      <Accordion.Item id="1">
        <Accordion.Heading>
          <Accordion.Trigger>
            Plus and minus
            <Accordion.Indicator>{expandedKeys().has("1") ? <Icon icon={Minus} /> : <Icon icon={Plus} />}</Accordion.Indicator>
          </Accordion.Trigger>
        </Accordion.Heading>
        <Accordion.Panel>
          <Accordion.Body>Two icons: the open item shows the minus, the closed one the plus.</Accordion.Body>
        </Accordion.Panel>
      </Accordion.Item>

      <Accordion.Item id="2">
        <Accordion.Heading>
          <Accordion.Trigger>
            Chevron in a circle
            <Accordion.Indicator>
              <Icon icon={CircleChevronDown} />
            </Accordion.Indicator>
          </Accordion.Trigger>
        </Accordion.Heading>
        <Accordion.Panel>
          <Accordion.Body>One icon. It turns when the item opens.</Accordion.Body>
        </Accordion.Panel>
      </Accordion.Item>

      <Accordion.Item id="3">
        <Accordion.Heading>
          <Accordion.Trigger>
            Double chevron
            <Accordion.Indicator>
              <Icon icon={ChevronsDown} />
            </Accordion.Indicator>
          </Accordion.Trigger>
        </Accordion.Heading>
        <Accordion.Panel>
          <Accordion.Body>Any icon you pass turns in the same way.</Accordion.Body>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <CustomIndicator />
    </div>
  );
}
