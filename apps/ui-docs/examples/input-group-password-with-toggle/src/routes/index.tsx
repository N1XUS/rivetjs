import { InputGroup, InputGroupPasswordToggle } from "@rivetjs/ui/input-group";
import { Label } from "@rivetjs/ui/label";
import { TextField } from "@rivetjs/ui/textfield";

export const head = { title: "InputGroup: Password Toggle" };

// #region demo
export function PasswordWithToggle() {
  return (
    <TextField class="w-full max-w-[280px]" defaultValue="kayak-Vis-26" name="password">
      <Label>Password</Label>
      <InputGroup fullWidth>
        <InputGroup.Input autoComplete="current-password" type="password" />
        <InputGroup.Suffix>
          <InputGroupPasswordToggle />
        </InputGroup.Suffix>
      </InputGroup>
    </TextField>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <PasswordWithToggle />
    </div>
  );
}
