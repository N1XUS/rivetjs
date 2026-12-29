import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Card } from "@rivetjs/ui/card";
import { CashflowLine } from "@rivetjs/ui/cashflow-line";
import { Label } from "@rivetjs/ui/label";
import { Slider } from "@rivetjs/ui/slider";
import { Banknote, Gift, House, Zap } from "lucide";

export const head = { title: "CashflowLine: Spend less a day" };

// #region demo
const items = [
  { id: "food", name: "Groceries", amount: -12000, date: "2026-12-05" },
  { id: "rent", name: "Rent", amount: -95000, date: "2026-12-15", icon: <Icon icon={House} /> },
  { id: "power", name: "Power", amount: -14000, date: "2026-12-18", icon: <Icon icon={Zap} /> },
  { id: "gifts", name: "Gifts", amount: -22000, date: "2026-12-23", icon: <Icon icon={Gift} /> },
  { id: "salary", name: "Salary", amount: 210000, date: "2026-12-28", icon: <Icon icon={Banknote} />, isFixed: true },
];

export function Less() {
  const daily = signal<number | number[]>(18);
  return (
    <Card class="w-full max-w-lg gap-5 p-5">
      <CashflowLine balance={182000} currency="EUR" daily={Number(daily()) * 100} items={items} start="2026-12-01" today="2026-12-12" />
      <Slider formatOptions={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }} maxValue={40} minValue={5} value={daily}>
        <Label>On an ordinary day</Label>
        <Slider.Output />
        <Slider.Track>
          <Slider.Fill />
          <Slider.Thumb />
        </Slider.Track>
      </Slider>
    </Card>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Less />
    </div>
  );
}
