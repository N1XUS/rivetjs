// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/fieldset/custom-styles.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Save } from "lucide";
import { Button } from "@rivetjs/ui/button";
import { Description } from "@rivetjs/ui/description";
import { FieldError } from "@rivetjs/ui/field-error";
import { FieldGroup, Fieldset } from "@rivetjs/ui/fieldset";
import { Form } from "@rivetjs/ui/form";
import { Input } from "@rivetjs/ui/input";
import { Label } from "@rivetjs/ui/label";
import { TextArea } from "@rivetjs/ui/textarea";
import { TextField } from "@rivetjs/ui/textfield";

export const head = { title: "Fieldset: Tailwind CSS" };

// #region demo
const shell =
  "rounded-xl border border-border/70 bg-linear-to-b from-neutral-50/90 to-white p-4 ring-1 ring-black/5 dark:from-neutral-900/80 dark:to-neutral-900 dark:ring-white/10";

const field =
  "rounded-xl border border-border/80 bg-surface shadow-sm ring-1 ring-black/5 transition-[box-shadow,border-color] focus-visible:ring-2 focus-visible:ring-neutral-400/25 dark:ring-white/10 dark:focus-visible:ring-neutral-500/30";

export function CustomStyles() {
  const onSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    alert("Profile saved");
  };

  return (
    <Form class="w-full max-w-96" onSubmit={onSubmit}>
      <Fieldset class={shell}>
        <Fieldset.Legend class="font-medium text-neutral-800 dark:text-neutral-100">Profile</Fieldset.Legend>
        <FieldGroup>
          <TextField
            isRequired
            name="name"
            defaultValue="Ines Halloran"
            validate={(value) => {
              if (value.length < 3) {
                return "Name must be at least 3 characters";
              }

              return null;
            }}
          >
            <Label>Name</Label>
            <Input class={field} />
            <FieldError />
          </TextField>
          <TextField isRequired name="email" type="email" defaultValue="ines@example.com">
            <Label>Email</Label>
            <Input class={field} />
            <FieldError />
          </TextField>
          <TextField
            isRequired
            name="bio"
            validate={(value) => {
              if (value.length < 10) {
                return "Write at least 10 characters";
              }

              return null;
            }}
          >
            <Label>About you</Label>
            <TextArea class={field} placeholder="Ceramics, two dogs, Lisbon" />
            <Description>Guests see this on your page</Description>
            <FieldError />
          </TextField>
        </FieldGroup>
        <Fieldset.Actions>
          <Button type="submit">Save changes</Button>
          <Button type="reset" variant="secondary">
            Cancel
          </Button>
        </Fieldset.Actions>
      </Fieldset>
    </Form>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <CustomStyles />
    </div>
  );
}
