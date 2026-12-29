import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Card } from "@rivetjs/ui/card";
import { ScrubChart } from "@rivetjs/ui/scrub-chart";
import { HandCoins, ShoppingBag } from "lucide";

export const head = { title: "ScrubChart: Custom point" };

// #region demo
const PRICES = [31.2, 31.6, 30.9, 31.4, 32.8, 33.1, 32.6, 33.9, 35.2, 34.1, 34.6, 35.8, 36.4, 35.9, 37.2];
const DATA = PRICES.map((value, day) => ({ label: `Jun ${day + 1}`, value }));
const STORIES = [
  { index: 2, icon: ShoppingBag, title: "Bought", text: "40 shares at $30.90" },
  { index: 8, icon: HandCoins, title: "Dividend", text: "$42.10 paid out" },
];

export function Shares() {
  const story = signal(STORIES[0]!);
  return (
    <Card class="w-full max-w-md">
      <ScrubChart id="shares" aria-label="Price of your shares" data={DATA} formatValue={(value) => `$${value.toFixed(2)}`}>
        <ScrubChart.Readout />
        <ScrubChart.Plot>
          {STORIES.map((one) => (
            <ScrubChart.Point index={one.index}>
              <button
                type="button"
                class="grid size-11 place-items-center rounded-full"
                aria-label={`${one.title}, ${DATA[one.index]!.label}`}
                aria-pressed={story() === one ? "true" : "false"}
                onClick={() => story.set(one)}
              >
                <span class="pointer-events-none grid size-7 place-items-center rounded-full bg-surface ring-2 ring-accent in-aria-pressed:bg-accent in-aria-pressed:text-accent-foreground">
                  <Icon class="size-3.5" icon={one.icon} />
                </span>
              </button>
            </ScrubChart.Point>
          ))}
          <ScrubChart.Tip />
        </ScrubChart.Plot>
      </ScrubChart>
      <p id="story" class="text-sm">
        <strong class="font-semibold">{story().title}</strong> <span class="text-muted">{story().text}</span>
      </p>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Shares />
    </div>
  );
}
