// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/fieldset/on-surface.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Save } from "lucide";
import { Button } from "@rivetjs/ui/button";
import { Description } from "@rivetjs/ui/description";
import { FieldError } from "@rivetjs/ui/field-error";
import { Fieldset } from "@rivetjs/ui/fieldset";
import { Form } from "@rivetjs/ui/form";
import { Input } from "@rivetjs/ui/input";
import { Label } from "@rivetjs/ui/label";
import { Surface } from "@rivetjs/ui/surface";
import { TextArea } from "@rivetjs/ui/textarea";
import { TextField } from "@rivetjs/ui/textfield";

export const head = { title: "Fieldset: In Surface" };

// #region demo
export function OnSurface() {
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
    <div class="flex items-center justify-center rounded-3xl bg-surface p-6">
      <Surface class="w-full min-w-[380px]">
        <Form onSubmit={onSubmit}>
          <Fieldset class="w-full">
            <Fieldset.Legend>Profile</Fieldset.Legend>
            <Fieldset.Group class="mt-4">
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
                <Input variant="secondary" />
                <FieldError />
              </TextField>
              <TextField isRequired name="email" type="email" defaultValue="ines@example.com">
                <Label>Email</Label>
                <Input variant="secondary" />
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
                <TextArea placeholder="Ceramics, two dogs, Lisbon" variant="secondary" />
                <Description>Guests see this on your page</Description>
                <FieldError />
              </TextField>
            </Fieldset.Group>
            <Fieldset.Actions>
              <Button type="submit">Save changes</Button>
              <Button type="reset" variant="tertiary">
                Cancel
              </Button>
            </Fieldset.Actions>
          </Fieldset>
        </Form>
      </Surface>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <OnSurface />
    </div>
  );
}
