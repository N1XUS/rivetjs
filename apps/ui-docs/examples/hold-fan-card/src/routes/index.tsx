import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { HoldFan } from "@rivetjs/ui/hold-fan";
import { Bookmark, CookingPot, X } from "lucide";
import avocado from "../assets/avocado.jpg?image";

export const head = { title: "HoldFan: Links and Buttons Inside" };

// #region demo
export function Card() {
  const plan = signal("Not planned");
  return (
    <HoldFan>
      <HoldFan.Area id="recipe" class="w-72 overflow-hidden rounded-3xl bg-surface shadow-surface">
        <img src={avocado.src} alt="" class="h-36 w-full object-cover" />
        <div class="flex items-center justify-between gap-2 p-4">
          <div class="min-w-0">
            <a id="cook" href="#cook" class="font-medium underline-offset-4 hover:underline">
              Avocado on rye
            </a>
            <p id="plan" class="text-sm text-muted">
              {plan()}
            </p>
          </div>
          <HoldFan.Button aria-label="Actions for the recipe" />
        </div>
      </HoldFan.Area>
      <HoldFan.Menu aria-label="Recipe">
        <HoldFan.Item icon={<Icon icon={CookingPot} />} textValue="Tonight" onAction={() => plan.set("Planned for tonight")}>
          Cook tonight, 15 minutes
        </HoldFan.Item>
        <HoldFan.Item icon={<Icon icon={Bookmark} />} onAction={() => plan.set("Kept for later")}>
          Later
        </HoldFan.Item>
        <HoldFan.Item icon={<Icon icon={X} />} onAction={() => plan.set("Not planned")}>
          Never
        </HoldFan.Item>
      </HoldFan.Menu>
    </HoldFan>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Card />
    </div>
  );
}
