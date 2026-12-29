// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/fieldset/basic.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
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

export const head = { title: "Fieldset: Usage" };

// #region demo
export function Basic() {
  const onSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget as HTMLFormElement);
    const data: Record<string, string> = {};

    // Convert FormData to plain object
    formData.forEach((value, key) => {
      data[key] = value.toString();
    });

    alert("Profile saved");
  };

  return (
    <Form class="w-full max-w-96" onSubmit={onSubmit}>
      <Fieldset>
        <Fieldset.Legend>Profile</Fieldset.Legend>
        <FieldGroup class="mt-4">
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
            <Input />
            <FieldError />
          </TextField>
          <TextField isRequired name="email" type="email" defaultValue="ines@example.com">
            <Label>Email</Label>
            <Input />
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
            <TextArea placeholder="Ceramics, two dogs, Lisbon" />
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
      <Basic />
    </div>
  );
}
