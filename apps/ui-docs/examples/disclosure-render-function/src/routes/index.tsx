// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/disclosure/render-function.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Disclosure } from "@rivetjs/ui/disclosure";

export const head = { title: "Disclosure: Render Function" };

// #region demo
export function RenderFunction() {
  const isExpanded = signal(true);

  return (
    <div class="w-full max-w-md text-center">
      <Disclosure isExpanded={isExpanded} render={(props) => <div {...props} data-custom="foo" />}>
        <Disclosure.Heading>
          <Button slot="trigger" variant="secondary">
            How to get in
            <Disclosure.Indicator />
          </Button>
        </Disclosure.Heading>
        <Disclosure.Content render={(props) => <div data-custom="bar" {...props} />}>
          <Disclosure.Body class="shadow-panel flex flex-col items-center rounded-3xl bg-surface p-4 text-center">
            <p class="text-sm text-muted">The key box is to the left of the door. The code comes by text on the day you arrive.</p>
            <p class="text-sm text-muted">After 22:00 use the side entrance.</p>
          </Disclosure.Body>
        </Disclosure.Content>
      </Disclosure>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <RenderFunction />
    </div>
  );
}
