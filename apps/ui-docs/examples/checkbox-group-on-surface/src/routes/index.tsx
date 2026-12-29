// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/checkbox-group/on-surface.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Checkbox } from "@rivetjs/ui/checkbox";
import { CheckboxGroup } from "@rivetjs/ui/checkbox-group";
import { Description } from "@rivetjs/ui/description";
import { Label } from "@rivetjs/ui/label";
import { Surface } from "@rivetjs/ui/surface";

export const head = { title: "CheckboxGroup: In Surface" };

// #region demo
export function OnSurface() {
  return (
    <Surface class="w-full rounded-3xl p-6">
      <CheckboxGroup name="tell-me-when" variant="secondary">
        <Label>Tell me when</Label>
        <Checkbox value="guest">
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            A guest writes
          </Checkbox.Content>
        </Checkbox>
        <Checkbox value="payment">
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            A payment arrives
          </Checkbox.Content>
          <Description>Only above €50</Description>
        </Checkbox>
        <Checkbox value="review">
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            A review is posted
          </Checkbox.Content>
        </Checkbox>
      </CheckboxGroup>
    </Surface>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <OnSurface />
    </div>
  );
}
