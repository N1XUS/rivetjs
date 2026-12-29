import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { RuleSentence } from "@rivetjs/ui/rule-sentence";
import { DoorOpen, Footprints, Moon } from "lucide";

export const head = { title: "RuleSentence: Custom Options" };

// #region demo
const TRIGGERS = [
  { value: "door", text: "I open the front door", hint: "Sensor in the hall", icon: DoorOpen },
  { value: "leave", text: "the last person leaves", hint: "The hub knows it from the phones", icon: Footprints },
  { value: "night", text: "it is 23:30", hint: "Every day", icon: Moon },
];
const triggerOf = (value: string | null) => TRIGGERS.find((trigger) => trigger.value === value)!;

export function AllOff() {
  const when = signal("door");
  return (
    <RuleSentence
      id="leave"
      class="max-w-sm"
      name="All off"
      parts={["When ", { slot: "when" }, " switch everything off"]}
      slots={[{ id: "when", label: "Trigger", value: when(), options: TRIGGERS }]}
      onChange={(_slot, value) => when.set(value!)}
    >
      <RuleSentence.Header />
      <RuleSentence.Sentence>
        <RuleSentence.Options>
          {(option) => (
            <RuleSentence.Option option={option()} class="flex items-center gap-3">
              {(state) => (
                <>
                  <Icon class="size-5 shrink-0 text-muted" icon={triggerOf(option().value).icon} />
                  <span class="flex flex-col">
                    {state.defaultChildren()}
                    <span class="text-xs text-muted">{triggerOf(option().value).hint}</span>
                  </span>
                </>
              )}
            </RuleSentence.Option>
          )}
        </RuleSentence.Options>
      </RuleSentence.Sentence>
    </RuleSentence>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <AllOff />
    </div>
  );
}
