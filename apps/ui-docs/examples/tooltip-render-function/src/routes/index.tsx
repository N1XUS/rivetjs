// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/tooltip/render-function.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Icon } from "@rivetjs/kit/icon";
import { Info } from "lucide";
import { Button } from "@rivetjs/ui/button";
import { Tooltip } from "@rivetjs/ui/tooltip";

export const head = { title: "Tooltip: Render Function" };

// #region demo
export function RenderFunction() {
  return (
    <div class="flex items-center gap-4">
      <Tooltip delay={0}>
        <Button variant="secondary">Export</Button>
        <Tooltip.Content render={(props) => <div {...props} data-custom="foo" />}>
          <p>Saves a table for your bookkeeper</p>
        </Tooltip.Content>
      </Tooltip>

      <Tooltip delay={0}>
        <Button isIconOnly aria-label="More information" variant="tertiary">
          <Icon icon={Info} />
        </Button>
        <Tooltip.Content render={(props) => <div {...props} data-custom="foo" />}>
          <p>More information</p>
        </Tooltip.Content>
      </Tooltip>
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
