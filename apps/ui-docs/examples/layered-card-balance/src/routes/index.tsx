import { computed, signal } from "@rivetjs/reactivity";
import { For, Show } from "@rivetjs/runtime/dom";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { LayeredCard } from "@rivetjs/ui/layered-card";
import { ScrubChart } from "@rivetjs/ui/scrub-chart";
import type { ScrubReading } from "@rivetjs/ui/scrub-chart";

export const head = { title: "LayeredCard: Bar and refresh" };

// #region demo
const MONTH = [3120, 3080, 2990, 3410, 3380, 3295, 3610, 3540, 3490, 3720, 3655, 3980, 3905, 3860, 4020, 3950, 4150, 4090, 4245.4];
const PAYMENTS = [
  { id: "p9", name: "Lindgaard Bakery", when: "Today, 08:12", amount: -6.4 },
  { id: "p8", name: "Salary", when: "Yesterday", amount: 2840 },
  { id: "p7", name: "City bikes", when: "Yesterday", amount: -12 },
  { id: "p6", name: "Harbour cinema", when: "Tuesday", amount: -24.5 },
  { id: "p5", name: "Power and heat", when: "Monday", amount: -118.3 },
  { id: "p4", name: "Bookshop Møller", when: "Sunday", amount: -31.9 },
  { id: "p3", name: "Refund, train", when: "Saturday", amount: 44 },
  { id: "p2", name: "Green grocer", when: "Saturday", amount: -27.15 },
  { id: "p1", name: "Swimming hall", when: "Friday", amount: -9 },
];
const euro = (value: number) => value.toLocaleString("en", { style: "currency", currency: "EUR" });

export function Balance() {
  const payments = signal(PAYMENTS);
  const reading = signal<ScrubReading | null>(null);
  const data = computed(() => {
    const fresh = payments().length - PAYMENTS.length;
    return [...MONTH, ...(fresh ? [4213.6] : [])].map((value, day) => ({ label: `${day + 1} June`, value }));
  });
  const now = () => data()[reading()?.index ?? data().length - 1]!;
  const load = async () => {
    await new Promise((done) => setTimeout(done, 1200));
    if (payments().length === PAYMENTS.length) payments.set([{ id: "p10", name: "Repair café", when: "Just now", amount: -31.8 }, ...PAYMENTS]);
  };
  return (
    <LayeredCard
      class="mx-auto h-dvh w-full max-w-md"
      peek="46cqh"
      onRefresh={load}
      bar={
        <>
          <span>Balance</span>
          <span class="tabular-nums">{euro(data().at(-1)!.value)}</span>
        </>
      }
    >
      <LayeredCard.Back class="balance bg-accent-soft">
        <div class="balance-value px-6 pt-12">
          <p class="text-sm text-muted">{reading() ? now().label : "Balance"}</p>
          <p class="text-4xl font-semibold tracking-tight">
            {/* Under a finger the number follows at once. It rolls when a payment comes in. */}
            <Show when={reading()} fallback={<AnimatedNumber value={data().at(-1)!.value} style="currency" currency="EUR" />}>
              <span class="tabular-nums">{euro(now().value)}</span>
            </Show>
          </p>
        </div>
        <div class="balance-chart">
          <ScrubChart
            class="h-full"
            isEdgeToEdge
            aria-label="Balance in June"
            data={data()}
            showReadout={false}
            formatValue={(value) => euro(value)}
            onScrub={(next) => reading.set(next)}
          />
        </div>
      </LayeredCard.Back>
      <LayeredCard.Card>
        <LayeredCard.Title>Payments</LayeredCard.Title>
        <ul class="px-6 pb-6">
          <For each={payments()} by={(payment) => payment.id}>
            {(payment) => (
              <li class="flex items-center justify-between gap-4 border-t border-separator py-4 text-sm">
                <span class="min-w-0">
                  <span class="block truncate font-medium">{payment().name}</span>
                  <span class="block text-muted">{payment().when}</span>
                </span>
                <span class={payment().amount > 0 ? "font-medium text-success-soft-foreground tabular-nums" : "tabular-nums"}>{euro(payment().amount)}</span>
              </li>
            )}
          </For>
        </ul>
      </LayeredCard.Card>
    </LayeredCard>
  );
}
// #endregion

export default function Demo() {
  return <Balance />;
}
