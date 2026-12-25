import { computed, signal } from "@rivetjs/reactivity";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Card } from "@rivetjs/ui/card";
import { Label } from "@rivetjs/ui/label";
import { Segment } from "@rivetjs/ui/segment";
import { Slider } from "@rivetjs/ui/slider";

export const head = { title: "AnimatedNumber: Price calculator" };

// #region demo
/** Ten seats and more cost less each. */
const seatPrice = (seats: number) => (seats >= 50 ? 9 : seats >= 10 ? 11 : 14);

function PriceCalculator() {
  const seats = signal(12);
  const billing = signal<string | null>("monthly");
  const monthly = computed(() => seats() * seatPrice(seats()));
  const total = () => (billing() === "yearly" ? monthly() * 10 : monthly());
  return (
    <Card class="grid w-full max-w-sm gap-6">
      <div class="flex items-center justify-between gap-4">
        <h2 class="text-base font-semibold">Team plan</h2>
        <Segment aria-label="Billing" size="sm" selectedKey={billing}>
          <Segment.Item id="monthly">Monthly</Segment.Item>
          <Segment.Item id="yearly">Yearly</Segment.Item>
        </Segment>
      </div>
      <p class="flex items-baseline gap-2">
        <AnimatedNumber id="total" class="text-4xl font-semibold" value={total()} style="currency" currency="USD" maximumFractionDigits={0} />
        <span class="text-sm text-muted">{billing() === "yearly" ? "per year" : "per month"}</span>
      </p>
      <Slider id="team" minValue={1} maxValue={100} value={seats}>
        <Label>Seats</Label>
        <Slider.Output />
        <Slider.Track>
          <Slider.Fill />
          <Slider.Thumb />
        </Slider.Track>
      </Slider>
      <dl class="grid gap-2 text-sm">
        <div class="flex justify-between gap-4">
          <dt class="text-muted">Per seat and month</dt>
          <dd>
            <AnimatedNumber value={seatPrice(seats())} style="currency" currency="USD" />
          </dd>
        </div>
        <div class="flex justify-between gap-4">
          <dt class="text-muted">Two months free with yearly billing</dt>
          <dd>
            <AnimatedNumber value={monthly() * -2} style="currency" currency="USD" maximumFractionDigits={0} />
          </dd>
        </div>
      </dl>
    </Card>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <PriceCalculator />
    </div>
  );
}
