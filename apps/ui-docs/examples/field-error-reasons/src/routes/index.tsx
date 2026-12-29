import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { FieldError } from "@rivetjs/ui/field-error";
import { Form } from "@rivetjs/ui/form";
import { Input } from "@rivetjs/ui/input";
import { Label } from "@rivetjs/ui/label";
import { TextField } from "@rivetjs/ui/textfield";

export const head = { title: "FieldError: Another Reason" };

// #region demo
const reasonOf = (email: string): string => {
  if (!email.trim()) return "Type your email";
  if (!email.includes("@")) return "An @ is missing";
  return /@[^@\s]+\.[a-z]{2,}$/i.test(email) ? "" : "The part after @ is missing";
};

export function Reasons() {
  const email = signal("");
  const isSent = signal(false);
  const reason = () => (isSent() ? reasonOf(email()) : "");

  const send = (event: SubmitEvent) => {
    event.preventDefault();
    isSent.set(true);
  };

  return (
    <Form class="flex w-72 flex-col gap-4" validationBehavior="aria" onSubmit={send}>
      <TextField isInvalid={() => reason() !== ""} name="email" value={email}>
        <Label>Email</Label>
        <Input placeholder="ana@mail.com" />
        <FieldError>{reason()}</FieldError>
      </TextField>
      <Button class="w-full" type="submit">
        Continue
      </Button>
    </Form>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-6 [:where(&>*)]:max-w-full">
      <Reasons />
    </div>
  );
}
