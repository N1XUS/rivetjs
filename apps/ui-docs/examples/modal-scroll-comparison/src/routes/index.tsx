// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/modal/scroll-comparison.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Modal } from "@rivetjs/ui/modal";
import { Radio } from "@rivetjs/ui/radio";
import { RadioGroup } from "@rivetjs/ui/radio-group";

export const head = { title: "Modal: Scroll Behavior" };

// #region demo
const HOUSE_RULES = [
  "Arrival is from 15:00. If you come later than 22:00, use the side entrance: the code is in your confirmation.",
  "Departure is until 11:00. You can leave bags in the hall until the evening.",
  "The kitchen is shared. Wash what you use, and write your name on what you keep in the fridge.",
  "Quiet hours are from 22:00 to 7:00, also in the garden.",
  "Smoking is allowed only at the table behind the house.",
  "Dogs are welcome on the ground floor. Tell us before you arrive: the rooms upstairs are kept free of animals.",
  "Bikes stay in the shed. The key hangs next to the front door.",
  "You can cancel for free until seven days before arrival. After that we keep the price of one night.",
  "If something breaks, tell us. We repair it and do not charge for small things.",
  "The heating comes on by itself below 18 degrees. Please close the windows before you go out.",
  "Towels are changed every third day, or when you leave them on the floor.",
  "The washing machine is in the cellar. One wash costs two euros, the soap is free.",
  "Guests of guests are welcome until 22:00.",
  "The stove in the hall is lit only by us. There is wood for the fire bowl outside.",
  "Glass, paper and food go into the three bins behind the shed.",
  "The wifi name and password hang on the inside of your door.",
  "Children play in the garden until 20:00. The pond is behind a fence, please keep the gate shut.",
  "Breakfast is from 8:00 to 10:00. Tell us the evening before if you leave earlier.",
  "A lost key costs forty euros, because we change the lock.",
  "In an emergency call 112 first, then the number on the door.",
];

export function ScrollComparison() {
  // Two-way signal (RadioGroup `value`); `mode` reads it as the Modal scroll value.
  const scroll = signal<string | null>("inside");
  const mode = () => (scroll() ?? "inside") as "inside" | "outside";

  return (
    <div class="flex flex-col gap-4">
      <RadioGroup orientation="horizontal" value={scroll}>
        <Radio value="inside">
          <Radio.Content>
            <Radio.Control>
              <Radio.Indicator />
            </Radio.Control>
            Inside
          </Radio.Content>
        </Radio>
        <Radio value="outside">
          <Radio.Content>
            <Radio.Control>
              <Radio.Indicator />
            </Radio.Control>
            Outside
          </Radio.Content>
        </Radio>
      </RadioGroup>

      <Modal>
        <Button variant="secondary">Open modal ({mode().charAt(0).toUpperCase() + mode().slice(1)})</Button>
        <Modal.Content scroll={mode()} class="sm:max-w-[360px]">
          <Modal.Header>
            <Modal.Heading>Scroll: {mode().charAt(0).toUpperCase() + mode().slice(1)}</Modal.Heading>
            <p class="text-sm leading-5 text-muted">
              Compare scroll behaviors - inside keeps content scrollable within the modal, outside allows page scrolling
            </p>
          </Modal.Header>
          <Modal.Body>
            {HOUSE_RULES.map((rule) => (
              <p class="mb-3">{rule}</p>
            ))}
          </Modal.Body>
          <Modal.Footer>
            <Button slot="close" variant="secondary">
              Cancel
            </Button>
            <Button slot="close">Confirm</Button>
          </Modal.Footer>
        </Modal.Content>
      </Modal>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <ScrollComparison />
    </div>
  );
}
