// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/popover/basic.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button } from "@rivetjs/ui/button";
import { Popover } from "@rivetjs/ui/popover";

export const head = { title: "Popover: Usage" };

// #region demo
export function PopoverBasic() {
  return (
    <div class="flex items-center gap-4">
      <Popover>
        <Button>Opening hours</Button>
        <Popover.Content class="max-w-64" title="Opening hours">
          <p class="mt-2 text-sm text-muted">Tuesday to Sunday, 10:00 to 18:00. Closed on Monday.</p>
        </Popover.Content>
      </Popover>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <PopoverBasic />
    </div>
  );
}
