import { formatMoney } from "@rivetjs/cdk/money";
import { CashflowLine, useCashflowLine } from "@rivetjs/ui/cashflow-line";

export const head = { title: "CashflowLine: Custom layout" };

// #region demo
const bills = [
  { id: "rent", name: "Rent", amount: -95000, date: "2026-12-15" },
  { id: "gifts", name: "Gifts", amount: -22000, date: "2026-12-23" },
  { id: "salary", name: "Salary", amount: 210000, date: "2026-12-28", isFixed: true },
];

/** What is left on the lowest day, spread over the days until then. */
function SafeToSpend() {
  const { plan } = useCashflowLine();
  const days = () => Math.max(1, (Date.parse(plan().lowest.date) - Date.parse("2026-12-12")) / 864e5);
  return (
    <p class="text-sm text-muted">
      Safe to spend{" "}
      <span id="safe" class="font-semibold text-foreground tabular-nums">
        {formatMoney(Math.floor(Math.max(0, plan().lowest.balance) / days()), { currency: "EUR" })}
      </span>{" "}
      more a day
    </p>
  );
}

export function LineFirst() {
  return (
    <div class="w-full max-w-lg">
      <CashflowLine balance={182000} currency="EUR" daily={1800} items={bills} start="2026-12-01" today="2026-12-12">
        <CashflowLine.Field />
        <div class="flex flex-wrap items-baseline justify-between gap-x-4">
          <CashflowLine.Headline class="text-base" />
          <SafeToSpend />
        </div>
      </CashflowLine>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <LineFirst />
    </div>
  );
}
