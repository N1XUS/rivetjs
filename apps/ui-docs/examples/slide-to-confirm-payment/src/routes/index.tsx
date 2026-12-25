import { computed, signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Button } from "@rivetjs/ui/button";
import { Segment } from "@rivetjs/ui/segment";
import { Sheet } from "@rivetjs/ui/sheet";
import { SlideToConfirm } from "@rivetjs/ui/slide-to-confirm";

export const head = { title: "SlideToConfirm: Paying a bill" };

// #region demo
const ITEMS = [
  { name: "Mushroom risotto", price: 21 },
  { name: "Grilled octopus", price: 18.5 },
  { name: "Two espressos", price: 8.5 },
];
const BILL = ITEMS.reduce((sum, item) => sum + item.price, 0);
const money = (value: number) => `$${value.toFixed(2)}`;

/** Stands in for your server: the first try fails. */
let tries = 0;
const pay = () =>
  new Promise<void>((resolve, reject) => {
    setTimeout(() => (tries++ === 0 ? reject(new Error("offline")) : resolve()), 1000);
  });

export function Bill() {
  const isOpen = signal(false);
  const tip = signal<string | null>("0");
  const paid = signal(0);
  const total = computed(() => BILL * (1 + Number(tip()) / 100));

  return (
    <div class="flex flex-col items-center gap-3">
      <Button id="bill-open" isDisabled={paid() > 0} onPress={() => isOpen.set(true)}>
        See the bill
      </Button>
      <p id="bill-status" class="text-sm text-muted" role="status">
        {paid() > 0 ? `Paid ${money(paid())}. Thank you!` : "Table 12, not paid yet"}
      </p>
      <Sheet isOpen={isOpen}>
        <Sheet.Backdrop>
          <Sheet.Content>
            <Sheet.Dialog class="mx-auto max-w-md">
              <Sheet.Handle />
              <Sheet.Header>
                <Sheet.Heading>Table 12</Sheet.Heading>
              </Sheet.Header>
              <Sheet.Body class="flex flex-col gap-4">
                <ul class="flex flex-col gap-2 text-sm">
                  <For each={ITEMS} by={(item) => item.name}>
                    {(item) => (
                      <li class="flex justify-between gap-4">
                        <span>{item().name}</span>
                        <span class="text-muted tabular-nums">{money(item().price)}</span>
                      </li>
                    )}
                  </For>
                </ul>
                <Segment class="w-full" aria-label="Tip" selectedKey={tip}>
                  <Segment.Item id="0" class="flex-1">
                    No tip
                  </Segment.Item>
                  <Segment.Item id="10" class="flex-1">
                    10 %
                  </Segment.Item>
                  <Segment.Item id="15" class="flex-1">
                    15 %
                  </Segment.Item>
                  <Segment.Item id="20" class="flex-1">
                    20 %
                  </Segment.Item>
                </Segment>
                <p class="flex items-baseline justify-between gap-4">
                  <span class="text-sm text-muted">Total</span>
                  <span id="bill-total" class="text-3xl font-semibold tracking-tight text-foreground">
                    <AnimatedNumber value={total()} style="currency" currency="USD" />
                  </span>
                </p>
              </Sheet.Body>
              <Sheet.Footer>
                <SlideToConfirm
                  label={`Slide to pay ${money(total())}`}
                  actionLabel={`Pay ${money(total())}`}
                  doneLabel="Paid"
                  errorLabel="No connection. Retry"
                  onConfirm={pay}
                  onStateChange={(state) => {
                    if (state !== "done") return;
                    paid.set(total());
                    // The answer stays readable for a moment.
                    setTimeout(() => isOpen.set(false), 1100);
                  }}
                />
              </Sheet.Footer>
            </Sheet.Dialog>
          </Sheet.Content>
        </Sheet.Backdrop>
      </Sheet>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Bill />
    </div>
  );
}
