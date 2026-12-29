import { CashflowLine } from "@rivetjs/ui/cashflow-line";

export const head = { title: "CashflowLine: Tailwind CSS" };

// #region demo
const bills = [
  { id: "rent", name: "Rent", amount: -95000, date: "2026-12-15" },
  { id: "gifts", name: "Gifts", amount: -22000, date: "2026-12-23" },
  { id: "salary", name: "Salary", amount: 210000, date: "2026-12-28", isFixed: true },
];

export function CustomStyles() {
  return (
    <div class="w-full max-w-lg rounded-3xl bg-accent-soft p-5">
      <CashflowLine
        class="[--cashflow-line-surface:var(--accent-soft)]"
        balance={182000}
        currency="EUR"
        daily={1800}
        items={bills}
        start="2026-12-01"
        today="2026-12-12"
      >
        <CashflowLine.Head class="text-center">
          <CashflowLine.Lowest class="text-xs" />
          <CashflowLine.Headline class="text-2xl" />
        </CashflowLine.Head>
        <CashflowLine.Field>
          <CashflowLine.Items>
            {(item) => (
              <CashflowLine.Item item={item()}>
                <CashflowLine.Coin class="rounded-lg">{item().name.slice(0, 2)}</CashflowLine.Coin>
              </CashflowLine.Item>
            )}
          </CashflowLine.Items>
          <CashflowLine.Ticks />
          <CashflowLine.Tip class="rounded-md" />
        </CashflowLine.Field>
      </CashflowLine>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomStyles />
    </div>
  );
}
