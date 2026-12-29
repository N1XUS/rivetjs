import { CashflowLine } from "@rivetjs/ui/cashflow-line";

export const head = { title: "CashflowLine: Custom bubble" };

// #region demo
const bills = [
  { id: "rent", name: "Rent", amount: -95000, date: "2026-12-15" },
  { id: "gifts", name: "Gifts", amount: -22000, date: "2026-12-23" },
  { id: "salary", name: "Salary", amount: 210000, date: "2026-12-28", isFixed: true },
];

export function DueThatDay() {
  return (
    <div class="w-full max-w-lg">
      <CashflowLine balance={182000} currency="EUR" daily={1800} items={bills} start="2026-12-01" today="2026-12-12">
        <CashflowLine.Head />
        <CashflowLine.Field>
          <CashflowLine.Items />
          <CashflowLine.Ticks />
          <CashflowLine.Tip class="w-40 text-xs">
            {(tip) => (
              <>
                <span class="text-sm font-semibold tabular-nums">{tip.balance()}</span>
                <span>{tip.day()}</span>
                {tip.items().map((item) => (
                  <span class="font-medium">{item.name}</span>
                ))}
              </>
            )}
          </CashflowLine.Tip>
        </CashflowLine.Field>
      </CashflowLine>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <DueThatDay />
    </div>
  );
}
