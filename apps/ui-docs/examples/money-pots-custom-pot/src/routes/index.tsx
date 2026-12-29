import { Icon } from "@rivetjs/kit/icon";
import type { IconNode } from "@rivetjs/kit/icon";
import { MoneyPots } from "@rivetjs/ui/money-pots";
import { Bike, Plane } from "lucide";

export const head = { title: "MoneyPots: Custom pot" };

// #region demo
const icons: Record<string, IconNode> = { trip: Plane, bike: Bike };
const pots = [
  { id: "trip", name: "Lisbon", amount: 64000, goal: 90000 },
  { id: "bike", name: "Bike", amount: 25000, goal: 90000 },
];

export function CustomPot() {
  return (
    <MoneyPots class="w-full max-w-xs" amounts={[5000]} pots={pots}>
      <MoneyPots.Hint />
      <MoneyPots.Pots>
        {(pot) => (
          <MoneyPots.Pot pot={pot()}>
            {({ id, share }) => (
              <>
                <MoneyPots.Tank>
                  <span class="grid size-11 place-items-center rounded-full bg-surface text-foreground">
                    <Icon class="size-5" icon={icons[id]!} />
                  </span>
                </MoneyPots.Tank>
                <MoneyPots.PotName />
                <MoneyPots.PotAmount />
                <em class="text-xs text-muted not-italic">{`${Math.round(share() * 100)}% there`}</em>
              </>
            )}
          </MoneyPots.Pot>
        )}
      </MoneyPots.Pots>
    </MoneyPots>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomPot />
    </div>
  );
}
