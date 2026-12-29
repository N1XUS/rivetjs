import { Button } from "@rivetjs/ui/button";
import { Description } from "@rivetjs/ui/description";
import { FieldError } from "@rivetjs/ui/field-error";
import { Form } from "@rivetjs/ui/form";
import { Input } from "@rivetjs/ui/input";
import { Label } from "@rivetjs/ui/label";
import { ListBox } from "@rivetjs/ui/list-box";
import { NumberField } from "@rivetjs/ui/number-field";
import { Select } from "@rivetjs/ui/select";
import { TextField } from "@rivetjs/ui/textfield";

export const head = { title: "FieldError: A Form With Several Fields" };

// #region demo
export function Checkout() {
  return (
    <Form class="flex w-80 flex-col gap-4" onSubmit={(event: SubmitEvent) => event.preventDefault()}>
      <TextField isRequired name="name">
        <Label>Name on the parcel</Label>
        <Input />
        <FieldError>Type a name</FieldError>
      </TextField>
      <Select isRequired name="country" placeholder="Choose">
        <Label>Country</Label>
        <Select.Trigger>
          <Select.Value />
          <Select.Indicator />
        </Select.Trigger>
        <FieldError>Choose a country</FieldError>
        <Select.Popover>
          <ListBox>
            <ListBox.Item id="Croatia" textValue="Croatia">
              Croatia
              <ListBox.ItemIndicator />
            </ListBox.Item>
            <ListBox.Item id="Italy" textValue="Italy">
              Italy
              <ListBox.ItemIndicator />
            </ListBox.Item>
            <ListBox.Item id="Slovenia" textValue="Slovenia">
              Slovenia
              <ListBox.ItemIndicator />
            </ListBox.Item>
          </ListBox>
        </Select.Popover>
      </Select>
      <NumberField isRequired maxValue={9} minValue={1} name="bags">
        <Label>Bags of coffee</Label>
        <NumberField.Group>
          <NumberField.DecrementButton />
          <NumberField.Input />
          <NumberField.IncrementButton />
        </NumberField.Group>
        <Description>250 g each</Description>
        <FieldError>Between 1 and 9 bags</FieldError>
      </NumberField>
      <Button class="w-full" type="submit">
        Pay
      </Button>
    </Form>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-6 [:where(&>*)]:max-w-full">
      <Checkout />
    </div>
  );
}
