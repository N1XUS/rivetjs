// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/scroll-shadow/with-card.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { ScrollShadow } from "@rivetjs/ui/scroll-shadow";

export const head = { title: "ScrollShadow: With Card" };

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
  "In an emergency call 112 first, then the number on the door.",
];

export function WithCard() {
  return (
    <Card class="max-w-[400px]">
      <Card.Header>
        <Card.Title>House rules</Card.Title>
        <Card.Description>Read them before you book</Card.Description>
      </Card.Header>
      <Card.Content class="p-0">
        <ScrollShadow class="h-[300px] px-4" size={80}>
          <div class="space-y-4">
            {HOUSE_RULES.map((rule) => (
              <p>{rule}</p>
            ))}
          </div>
        </ScrollShadow>
      </Card.Content>
      <Card.Footer class="mt-4 flex flex-row gap-2">
        <Button class="w-full" variant="secondary">
          Cancel
        </Button>
        <Button class="w-full">Accept</Button>
      </Card.Footer>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <WithCard />
    </div>
  );
}
