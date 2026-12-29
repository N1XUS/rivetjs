import { InputGroup, InputGroupPasswordToggle } from "@rivetjs/ui/input-group";
import { Label } from "@rivetjs/ui/label";
import { TextField } from "@rivetjs/ui/textfield";

export const head = { title: "InputGroup: Password with a Word" };

// #region demo
export function PasswordWithWord() {
  return (
    <TextField class="w-72" defaultValue="kayak-Vis-26" name="password">
      <Label>Password</Label>
      <InputGroup fullWidth>
        <InputGroup.Input autoComplete="current-password" type="password" />
        <InputGroup.Suffix>
          <InputGroupPasswordToggle isIconOnly={false}>{({ isVisible }) => (isVisible() ? "Hide" : "Show")}</InputGroupPasswordToggle>
        </InputGroup.Suffix>
      </InputGroup>
    </TextField>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-6 [:where(&>*)]:max-w-full">
      <PasswordWithWord />
    </div>
  );
}
