import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { Label } from "@rivetjs/ui/label";
import { ListBox } from "@rivetjs/ui/list-box";
import { Select } from "@rivetjs/ui/select";

export const head = { title: "Select: Items From Data" };

// #region demo
export function FromList() {
  const cities = signal([
    { id: "kyiv", name: "Kyiv" },
    { id: "lisbon", name: "Lisbon" },
    { id: "toronto", name: "Toronto" },
  ]);
  return (
    <div class="flex w-64 flex-col items-start gap-4">
      <Select class="w-full" placeholder="Choose">
        <Label>City</Label>
        <Select.Trigger>
          <Select.Value />
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover>
          <ListBox>
            <For each={cities()} by={(city) => city.id}>
              {(city) => (
                <ListBox.Item id={city().id} textValue={city().name}>
                  {city().name}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              )}
            </For>
          </ListBox>
        </Select.Popover>
      </Select>
      <Button id="add" size="sm" variant="secondary" isDisabled={cities().length > 3} onPress={() => cities.set([...cities(), { id: "osaka", name: "Osaka" }])}>
        Add Osaka
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <FromList />
    </div>
  );
}
