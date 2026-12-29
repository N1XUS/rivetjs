// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/scroll-shadow/hide-scroll-bar.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ScrollShadow } from "@rivetjs/ui/scroll-shadow";

export const head = { title: "ScrollShadow: Hide Scroll Bar" };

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
  "The heating comes on by itself below 18 degrees. Close the windows before you go out.",
  "Towels are changed every third day, or when you leave them on the floor.",
  "In an emergency call 112 first, then the number on the door.",
];

export function HideScrollBar() {
  return (
    <div class="w-full p-0 sm:max-w-sm">
      <ScrollShadow hideScrollBar class="max-h-[240px] p-4">
        <div class="space-y-4">
          {HOUSE_RULES.map((rule) => (
            <p>{rule}</p>
          ))}
        </div>
      </ScrollShadow>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <HideScrollBar />
    </div>
  );
}
