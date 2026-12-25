import { signal } from "@rivetjs/reactivity";
import { RuleSentence } from "@rivetjs/ui/rule-sentence";

export const head = { title: "RuleSentence: Saved, or not" };

// #region demo
/** Your request to the home. This one refuses more than 20°. */
const save = (value: string) =>
  new Promise<void>((resolve, reject) => setTimeout(() => (Number(value) > 20 ? reject(new Error("Too warm at night")) : resolve()), 800));

export function NightHeating() {
  const level = signal("17");
  return (
    <RuleSentence
      id="heat"
      class="max-w-sm"
      name="Warm at night"
      parts={["From 22:00 to 6:00 keep the bedroom at ", { slot: "level" }]}
      slots={[{ id: "level", label: "Temperature", value: level(), options: ["17", "19", "23"].map((value) => ({ value, text: `${value}°` })) }]}
      onChange={async (_slot, value) => {
        await save(value!);
        level.set(value!);
      }}
      next="Tonight from 22:00"
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <NightHeating />
    </div>
  );
}
