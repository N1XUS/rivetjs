// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/accordion/multiple.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Accordion } from "@rivetjs/ui/accordion";

export const head = { title: "Accordion: Multiple Expanded" };

// #region demo
export function Multiple() {
  return (
    <Accordion allowsMultipleExpanded class="w-full max-w-md">
      <Accordion.Item>
        <Accordion.Heading>
          <Accordion.Trigger>
            Hours
            <Accordion.Indicator />
          </Accordion.Trigger>
        </Accordion.Heading>
        <Accordion.Panel>
          <Accordion.Body>Tuesday to Sunday from 10:00 to 18:00. On Thursday until 21:00.</Accordion.Body>
        </Accordion.Panel>
      </Accordion.Item>

      <Accordion.Item>
        <Accordion.Heading>
          <Accordion.Trigger>
            Tickets
            <Accordion.Indicator />
          </Accordion.Trigger>
        </Accordion.Heading>
        <Accordion.Panel>
          <Accordion.Body>At the desk or online. Under 18 and over 65 the entrance is free.</Accordion.Body>
        </Accordion.Panel>
      </Accordion.Item>

      <Accordion.Item>
        <Accordion.Heading>
          <Accordion.Trigger>
            Bags and coats
            <Accordion.Indicator />
          </Accordion.Trigger>
        </Accordion.Heading>
        <Accordion.Panel>
          <Accordion.Body>Leave them in the lockers on the left. You need a one euro coin, and you get it back.</Accordion.Body>
        </Accordion.Panel>
      </Accordion.Item>

      <Accordion.Item>
        <Accordion.Heading>
          <Accordion.Trigger>
            Children
            <Accordion.Indicator />
          </Accordion.Trigger>
        </Accordion.Heading>
        <Accordion.Panel>
          <Accordion.Body>There is a drawing table on the second floor, and the café has high chairs.</Accordion.Body>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <Multiple />
    </div>
  );
}
