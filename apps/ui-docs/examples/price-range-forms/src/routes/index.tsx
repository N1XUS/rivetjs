import { signal } from "@rivetjs/reactivity";
import { Card } from "@rivetjs/ui/card";
import { PriceRange } from "@rivetjs/ui/price-range";
import type { PriceForm } from "@rivetjs/ui/price-range";
import { Segment } from "@rivetjs/ui/segment";

export const head = { title: "PriceRange: Hills, bars, dots" };

// #region demo
// How many products there are in each €10 up to €240.
const COUNTS = [1, 4, 8, 11, 9, 6, 4, 3, 5, 7, 6, 4, 2, 2, 1, 0, 1, 2, 3, 2, 1, 0, 0, 2];

export function Forms() {
  const form = signal<PriceForm>("hills");
  return (
    <Card class="w-full max-w-md gap-5">
      <Segment aria-label="Form" selectedKey={form}>
        <Segment.Item id="hills">Hills</Segment.Item>
        <Segment.Item id="bars">Bars</Segment.Item>
        <Segment.Item id="dots">Dots</Segment.Item>
      </Segment>
      <PriceRange counts={COUNTS} max={24000} currency="EUR" defaultValue={[3000, 12000]} form={form()}>
        <PriceRange.Fields />
        <PriceRange.Graph />
        <PriceRange.Action />
      </PriceRange>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Forms />
    </div>
  );
}
