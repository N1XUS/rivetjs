import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Card } from "@rivetjs/ui/card";
import { CashflowLine } from "@rivetjs/ui/cashflow-line";
import { MoneyPots } from "@rivetjs/ui/money-pots";
import { Banknote, Gift, House, Zap } from "lucide";

export const head = { title: "CashflowLine: Help from savings" };

// #region demo
const items = [
  { id: "food", name: "Groceries", amount: -12000, date: "2026-12-05" },
  { id: "rent", name: "Rent", amount: -95000, date: "2026-12-15", icon: <Icon icon={House} /> },
  { id: "power", name: "Power", amount: -14000, date: "2026-12-18", icon: <Icon icon={Zap} /> },
  { id: "gifts", name: "Gifts", amount: -22000, date: "2026-12-23", icon: <Icon icon={Gift} /> },
  { id: "salary", name: "Salary", amount: 210000, date: "2026-12-28", icon: <Icon icon={Banknote} />, isFixed: true },
];

export function Help() {
  const pots = signal([
    { id: "daily", name: "Everyday", amount: 148400 },
    { id: "savings", name: "Savings", amount: 120000 },
  ]);
  /** What came from the savings is there from the first day on. */
  const moved = signal(0);
  const move = (from: string, to: string, amount: number) => {
    pots.set(pots().map((pot) => ({ ...pot, amount: pot.amount + (pot.id === to ? amount : pot.id === from ? -amount : 0) })));
    moved.set(moved() + (to === "daily" ? amount : -amount));
  };
  return (
    <Card class="w-full max-w-lg gap-6 p-5">
      <CashflowLine balance={182000 + moved()} currency="EUR" daily={1800} items={items} start="2026-12-01" today="2026-12-12" />
      <MoneyPots amounts={[5000, 10000, 20000]} currency="EUR" defaultAmount={20000} pots={pots()} onMove={move} />
    </Card>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Help />
    </div>
  );
}
