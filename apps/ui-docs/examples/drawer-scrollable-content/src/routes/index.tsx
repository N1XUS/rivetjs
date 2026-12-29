// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/drawer/scrollable-content.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button } from "@rivetjs/ui/button";
import { Drawer } from "@rivetjs/ui/drawer";

export const head = { title: "Drawer: Scrollable Content" };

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

export function ScrollableContent() {
  return (
    <Drawer>
      <Button variant="secondary">House rules</Button>
      <Drawer.Content>
        <Drawer.Handle />
        <Drawer.Header>
          <Drawer.Heading>House rules</Drawer.Heading>
        </Drawer.Header>
        <Drawer.Body>
          {HOUSE_RULES.map((rule) => (
            <p class="mb-3">{rule}</p>
          ))}
        </Drawer.Body>
        <Drawer.Footer>
          <Button slot="close" variant="secondary">
            Decline
          </Button>
          <Button slot="close">Accept</Button>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <ScrollableContent />
    </div>
  );
}
