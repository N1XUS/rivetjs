// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/scroll-shadow/visibility-change.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { signal } from "@rivetjs/reactivity";
import { Card } from "@rivetjs/ui/card";
import type { ScrollShadowVisibility } from "@rivetjs/ui/scroll-shadow";
import { ScrollShadow } from "@rivetjs/ui/scroll-shadow";
import avocadoImage from "../assets/avocado.jpg?image";
import orangesImage from "../assets/oranges.jpg?image";
import robotImage from "../assets/robot.jpg?image";

export const head = { title: "ScrollShadow: Visibility Change" };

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

const EVENINGS = [
  { image: robotImage.src, title: "Robots for beginners", time: "Today, 18:30" },
  { image: avocadoImage.src, title: "Cooking with avocado", time: "Friday, 19:00" },
  { image: orangesImage.src, title: "Marmalade from oranges", time: "Sunday, 11:00" },
];

export function VisibilityChange() {
  const verticalState = signal<ScrollShadowVisibility>("none");
  const horizontalState = signal<ScrollShadowVisibility>("none");

  return (
    <div class="w-full sm:max-w-sm">
      <div class="mb-8 flex flex-col gap-2">
        <div class="rounded bg-default p-4">
          <p class="text-sm font-semibold">
            Vertical shadow: <span id="vertical-state">{verticalState()}</span>
          </p>
        </div>
        <div class="w-full">
          <ScrollShadow
            id="vertical"
            class="max-h-[240px] p-4"
            orientation="vertical"
            onVisibilityChange={(visibility: ScrollShadowVisibility) => verticalState.set(visibility)}
          >
            <div class="space-y-4">
              {HOUSE_RULES.map((rule) => (
                <p>{rule}</p>
              ))}
            </div>
          </ScrollShadow>
        </div>
      </div>

      <div class="flex flex-col gap-2">
        <div class="rounded bg-default p-4">
          <p class="text-sm font-semibold">
            Horizontal shadow: <span id="horizontal-state">{horizontalState()}</span>
          </p>
        </div>
        <div class="w-full">
          <ScrollShadow class="p-4" orientation="horizontal" onVisibilityChange={(visibility: ScrollShadowVisibility) => horizontalState.set(visibility)}>
            <div class="flex flex-row gap-4">
              {[...EVENINGS, ...EVENINGS, ...EVENINGS].map((evening) => (
                <Card class="flex min-w-[200px] flex-row gap-3 p-1" variant="transparent">
                  <img alt="" class="aspect-square h-16 w-16 shrink-0 rounded-xl object-cover select-none sm:h-20 sm:w-20" loading="lazy" src={evening.image} />
                  <div class="flex flex-1 flex-col justify-center gap-1">
                    <Card.Title class="text-sm">{evening.title}</Card.Title>
                    <Card.Description class="text-xs">{evening.time}</Card.Description>
                  </div>
                </Card>
              ))}
            </div>
          </ScrollShadow>
        </div>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <VisibilityChange />
    </div>
  );
}
