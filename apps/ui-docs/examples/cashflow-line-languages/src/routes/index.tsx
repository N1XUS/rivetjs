import { CashflowLine } from "@rivetjs/ui/cashflow-line";

export const head = { title: "CashflowLine: Two weeks in German" };

// #region demo
const items = [
  { id: "miete", name: "Miete", amount: -88000, date: "2026-06-08" },
  { id: "strom", name: "Strom", amount: -9500, date: "2026-06-11" },
];
const date = (value: string, options: Intl.DateTimeFormatOptions) => new Date(value).toLocaleDateString("de", { ...options, timeZone: "UTC" });

export function Fortnight() {
  return (
    <div class="w-full max-w-lg">
      <CashflowLine
        balance={170000}
        currency="EUR"
        daily={2100}
        days={14}
        formatDate={(day, size) => date(day, size === "long" ? { weekday: "long", day: "numeric", month: "long" } : { weekday: "short", day: "numeric" })}
        items={items}
        labels={{
          enough: (day) => `Es reicht bis ${day}`,
          out: (day) => `Am ${day} ist nichts mehr da`,
          lowest: (amount, day) => `Am wenigsten: ${amount} am ${day}`,
          today: "Heute",
          line: "Kontostand nach Tagen",
        }}
        locale="de"
        start="2026-06-01"
        today="2026-06-03"
      />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Fortnight />
    </div>
  );
}
