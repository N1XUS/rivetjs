import { Button } from "@rivetjs/ui/button";
import { Description } from "@rivetjs/ui/description";
import { FieldError } from "@rivetjs/ui/field-error";
import { Form } from "@rivetjs/ui/form";
import { Input } from "@rivetjs/ui/input";
import { Label } from "@rivetjs/ui/label";
import { TextField } from "@rivetjs/ui/textfield";

export const head = { title: "FieldError: In Place of Help Text" };

// #region demo
export function WithDescription() {
  return (
    <Form class="flex w-72 flex-col gap-4" onSubmit={(event: SubmitEvent) => event.preventDefault()}>
      <TextField isRequired name="address" validate={(value) => (value.length < 5 ? "At least 5 letters" : null)}>
        <Label>Shop address</Label>
        <Input placeholder="green-house" />
        <Description>Buyers see it in their browser</Description>
        <FieldError />
      </TextField>
      <Button class="w-full" type="submit">
        Open the shop
      </Button>
    </Form>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-6 [:where(&>*)]:max-w-full">
      <WithDescription />
    </div>
  );
}
