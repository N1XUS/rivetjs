import { Button } from "@rivetjs/ui/button";
import { FieldError } from "@rivetjs/ui/field-error";
import { Form } from "@rivetjs/ui/form";
import { Input } from "@rivetjs/ui/input";
import { Label } from "@rivetjs/ui/label";
import { TextField } from "@rivetjs/ui/textfield";

export const head = { title: "FieldError: Without Motion" };

// #region demo
export function WithoutMotion() {
  return (
    <Form class="flex w-72 flex-col gap-4" onSubmit={(event: SubmitEvent) => event.preventDefault()}>
      <TextField isRequired name="city">
        <Label>City</Label>
        <Input />
        <FieldError isAnimated={false}>Type the city</FieldError>
      </TextField>
      <Button class="w-full" type="submit">
        Search
      </Button>
    </Form>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-6 [:where(&>*)]:max-w-full">
      <WithoutMotion />
    </div>
  );
}
