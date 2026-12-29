import { Icon } from "@rivetjs/kit/icon";
import { CircleAlert } from "lucide";
import { Button } from "@rivetjs/ui/button";
import { FieldError } from "@rivetjs/ui/field-error";
import { Form } from "@rivetjs/ui/form";
import { Input } from "@rivetjs/ui/input";
import { Label } from "@rivetjs/ui/label";
import { TextField } from "@rivetjs/ui/textfield";

export const head = { title: "FieldError: Custom Message" };

// #region demo
const RULES: [RegExp, string][] = [
  [/.{8}/, "8 characters"],
  [/[A-Z]/, "one capital letter"],
  [/\d/, "one digit"],
];
const missing = (value: string) => RULES.filter(([rule]) => !rule.test(value)).map(([, words]) => words);

export function CustomMessage() {
  return (
    <Form class="flex w-72 flex-col gap-4" onSubmit={(event: SubmitEvent) => event.preventDefault()}>
      <TextField defaultValue="kayak" name="password" validate={missing}>
        <Label>New password</Label>
        <Input />
        <FieldError class="flex items-start gap-1.5" elementType="div">
          {({ validationErrors }) => (
            <>
              <Icon class="mt-px shrink-0" icon={CircleAlert} size={14} />
              <span>Still missing: {validationErrors().join(", ")}</span>
            </>
          )}
        </FieldError>
      </TextField>
      <Button class="w-full" type="submit">
        Save
      </Button>
    </Form>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-6 [:where(&>*)]:max-w-full">
      <CustomMessage />
    </div>
  );
}
