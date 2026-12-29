// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/checkbox-group/render-function.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Checkbox } from "@rivetjs/ui/checkbox";
import { CheckboxGroup } from "@rivetjs/ui/checkbox-group";
import { Description } from "@rivetjs/ui/description";
import { Label } from "@rivetjs/ui/label";

export const head = { title: "CheckboxGroup: Render Function" };

// #region demo
export function RenderFunction() {
  return (
    <CheckboxGroup name="tell-me-when" render={(props) => <div {...props} data-custom="foo" />}>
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
