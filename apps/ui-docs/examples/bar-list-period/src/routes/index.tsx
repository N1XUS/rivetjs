import { signal } from "@rivetjs/reactivity";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { BarList } from "@rivetjs/ui/bar-list";
import { Card } from "@rivetjs/ui/card";
import { Segment } from "@rivetjs/ui/segment";

export const head = { title: "BarList: Period switch" };

// #region demo
const CITIES = ["Kyiv", "Lisbon", "Osaka", "Toronto", "Nairobi"];
const ORDERS: Record<string, number[]> = {
  day: [42, 18, 61, 25, 9],
  week: [388, 410, 295, 142, 176],
  month: [1720, 1210, 980, 1465, 1890],
};

function OrdersByCity() {
  const period = signal<string | null>("day");
  const rows = () => CITIES.map((label, i) => ({ label, value: ORDERS[period() ?? "day"]![i]! }));
  return (
    <Card class="grid w-full max-w-md gap-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-base font-semibold">Orders by city</h2>
        <Segment aria-label="Period" size="sm" selectedKey={period}>
          <Segment.Item id="day">Day</Segment.Item>
          <Segment.Item id="week">Week</Segment.Item>
          <Segment.Item id="month">Month</Segment.Item>
        </Segment>
      </div>
      <BarList aria-label="Orders by city" items={rows()} renderValue={(item) => <AnimatedNumber value={item().value} />} />
    </Card>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <OrdersByCity />
    </div>
  );
}
