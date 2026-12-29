import { signal } from "@rivetjs/reactivity";
import { CellSlider } from "@rivetjs/ui/cell-slider";
import { RuleSentence } from "@rivetjs/ui/rule-sentence";

export const head = { title: "RuleSentence: Your own control" };

// #region demo
export function NightPath() {
  const room = signal("hall");
  const level = signal(40);
  return (
    <RuleSentence
      id="night"
      class="max-w-sm"
      name="Path at night"
      parts={["When somebody walks in ", { slot: "room" }, " after 23:00, set the lamp there to ", { slot: "level" }]}
      slots={[
        {
          id: "room",
          label: "Room",
          value: room(),
          options: [
            { value: "hall", text: "the hall" },
            { value: "stairs", text: "the stairs" },
            { value: "bathroom", text: "the bathroom" },
          ],
        },
        {
          id: "level",
          label: "Brightness",
          value: String(level()),
          text: `${level()} %`,
          control: () => (
            <CellSlider class="w-72 max-w-full" maxValue={100} minValue={5} step={5} value={level()} onChange={(next) => level.set(next as number)}>
              <CellSlider.Track>
                <CellSlider.Fill />
                <CellSlider.Thumb />
              </CellSlider.Track>
              <CellSlider.Label>Brightness</CellSlider.Label>
              <CellSlider.Output />
            </CellSlider>
          ),
        },
      ]}
      onChange={(_slot, value) => room.set(value!)}
      next="Runs from 23:00 to 6:00"
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <NightPath />
    </div>
  );
}
