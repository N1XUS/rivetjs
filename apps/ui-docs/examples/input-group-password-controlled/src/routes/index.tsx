import { signal } from "@rivetjs/reactivity";
import { InputGroup, InputGroupPasswordToggle } from "@rivetjs/ui/input-group";
import { Label } from "@rivetjs/ui/label";
import { TextField } from "@rivetjs/ui/textfield";

export const head = { title: "InputGroup: One Eye for Two Passwords" };

// #region demo
export function NewPassword() {
  const isVisible = signal(false);
  const labels = { show: "Show passwords", hide: "Hide passwords" };

  return (
    <div class="flex w-72 flex-col gap-4">
      <TextField name="password">
        <Label>New password</Label>
        <InputGroup fullWidth>
          <InputGroup.Input autoComplete="new-password" type="password" />
          <InputGroup.Suffix>
            <InputGroupPasswordToggle isVisible={isVisible} labels={labels} />
          </InputGroup.Suffix>
        </InputGroup>
      </TextField>
      <TextField name="repeat">
        <Label>Once more</Label>
        <InputGroup fullWidth>
          <InputGroup.Input autoComplete="new-password" type="password" />
          <InputGroup.Suffix>
            <InputGroupPasswordToggle isVisible={isVisible} labels={labels} />
          </InputGroup.Suffix>
        </InputGroup>
      </TextField>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-6 [:where(&>*)]:max-w-full">
      <NewPassword />
    </div>
  );
}
