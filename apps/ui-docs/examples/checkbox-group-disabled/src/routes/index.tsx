// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/checkbox-group/disabled.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Checkbox } from "@rivetjs/ui/checkbox";
import { CheckboxGroup } from "@rivetjs/ui/checkbox-group";
import { Description } from "@rivetjs/ui/description";
import { Label } from "@rivetjs/ui/label";

export const head = { title: "CheckboxGroup: Disabled" };

// #region demo
export function Disabled() {
  return (
    <CheckboxGroup isDisabled name="reports">
      <Label>Reports</Label>
      <Description>Part of the Team plan</Description>
      <Checkbox value="summary">
        <Checkbox.Content>
          <Checkbox.Control>
            <Checkbox.Indicator />
          </Checkbox.Control>
          Monthly summary
        </Checkbox.Content>
        <Description>Sent on the first of each month</Description>
      </Checkbox>
      <Checkbox value="export">
        <Checkbox.Content>
          <Checkbox.Control>
            <Checkbox.Indicator />
          </Checkbox.Control>
          Export as a table
        </Checkbox.Content>
        <Description>For your bookkeeper</Description>
      </Checkbox>
    </CheckboxGroup>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <Disabled />
    </div>
  );
}
