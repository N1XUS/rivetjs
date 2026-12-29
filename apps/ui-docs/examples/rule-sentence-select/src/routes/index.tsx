import { signal } from "@rivetjs/reactivity";
import { ListBox } from "@rivetjs/ui/list-box";
import { RuleSentence } from "@rivetjs/ui/rule-sentence";
import { Select } from "@rivetjs/ui/select";

export const head = { title: "RuleSentence: A Select in a Slot" };

// #region demo
const ROOMS = ["the living room", "the bedroom", "the kitchen", "the bathroom", "the hall", "the study", "the garage"];

export function MorningRadio() {
  const where = signal(ROOMS[0]!);
  return (
    <RuleSentence
      id="speaker"
      class="max-w-sm"
      name="Morning radio"
      parts={["At 7:30 play the news in ", { slot: "where" }]}
      slots={[
        {
          id: "where",
          label: "Room",
          value: where(),
          text: where(),
          control: (slot) => (
            <Select class="w-full" aria-label="Room" selectedKey={slot.value()} onSelectionChange={(key) => slot.change(String(key))}>
              <Select.Trigger>
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  {ROOMS.map((room) => (
                    <ListBox.Item id={room} textValue={room}>
                      {room}
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>
          ),
        },
      ]}
      onChange={(_slot, value) => where.set(value!)}
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <MorningRadio />
    </div>
  );
}
