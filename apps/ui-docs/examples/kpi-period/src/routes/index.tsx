// Rivet-authored Kpi demo: figures of another period.
import { signal } from "@rivetjs/reactivity";
import { Kpi } from "@rivetjs/ui/kpi";
import { KpiGroup } from "@rivetjs/ui/kpi-group";
import { ToggleButton } from "@rivetjs/ui/toggle-button";
import { ToggleButtonGroup } from "@rivetjs/ui/toggle-button-group";

export const head = { title: "Kpi: another period" };

// #region demo
const USD = { style: "currency", currency: "USD", maximumFractionDigits: 0 } as const;
const PERCENT = { style: "percent", minimumFractionDigits: 1 } as const;

type Figure = { value: number; change: number };
type Period = "week" | "month" | "year";

const FIGURES: Record<Period, { revenue: Figure; orders: Figure; refunds: Figure }> = {
  week: { revenue: { value: 12480, change: 9.6 }, orders: { value: 312, change: 4.2 }, refunds: { value: 0.021, change: -0.4 } },
  month: { revenue: { value: 48210, change: -3.1 }, orders: { value: 1284, change: 1.8 }, refunds: { value: 0.034, change: 0.9 } },
  year: { revenue: { value: 604350, change: 18.4 }, orders: { value: 15920, change: 22.5 }, refunds: { value: 0.018, change: -1.2 } },
};

const wayOf = (change: number) => (change > 0 ? "up" : change < 0 ? "down" : "neutral");

export function PeriodFigures() {
  const period = signal<Period>("week");
  const figures = signal(FIGURES.week);
  const isLoading = signal(false);
  const show = (next: Period) => {
    period.set(next);
    isLoading.set(true);
    // Your request goes here. The last press wins.
    setTimeout(() => {
      if (period() !== next) return;
      figures.set(FIGURES[next]);
      isLoading.set(false);
    }, 90);
  };
  return (
    <div class="flex w-full max-w-3xl flex-col items-start gap-4">
      <ToggleButtonGroup
        id="period"
        aria-label="Period"
        size="sm"
        disallowEmptySelection
        defaultSelectedKeys={["week"]}
        onSelectionChange={(keys) => {
          const [next] = keys;
          if (next) show(next as Period);
        }}
      >
        <ToggleButton id="week">Week</ToggleButton>
        <ToggleButton id="month">Month</ToggleButton>
        <ToggleButton id="year">Year</ToggleButton>
      </ToggleButtonGroup>
      <KpiGroup class="w-full">
        <Kpi id="revenue" isPending={isLoading()}>
          <Kpi.Title>Revenue</Kpi.Title>
          <Kpi.Body>
            <Kpi.Value value={figures().revenue.value} formatOptions={USD} />
            <Kpi.Trend trend={wayOf(figures().revenue.change)}>{Math.abs(figures().revenue.change).toFixed(1)}%</Kpi.Trend>
          </Kpi.Body>
        </Kpi>
        <KpiGroup.Separator />
        <Kpi id="orders" isPending={isLoading()}>
          <Kpi.Title>Orders</Kpi.Title>
          <Kpi.Body>
            <Kpi.Value value={figures().orders.value} />
            <Kpi.Trend trend={wayOf(figures().orders.change)}>{Math.abs(figures().orders.change).toFixed(1)}%</Kpi.Trend>
          </Kpi.Body>
        </Kpi>
        <KpiGroup.Separator />
        <Kpi id="refunds" isPending={isLoading()}>
          <Kpi.Title>Refund rate</Kpi.Title>
          <Kpi.Body>
            <Kpi.Value value={figures().refunds.value} formatOptions={PERCENT} />
            <Kpi.Trend trend={wayOf(figures().refunds.change)} isInverted>
              {Math.abs(figures().refunds.change).toFixed(1)} pt
            </Kpi.Trend>
          </Kpi.Body>
        </Kpi>
      </KpiGroup>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <PeriodFigures />
    </div>
  );
}
