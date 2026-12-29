import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { CashflowLine } from "@rivetjs/ui/cashflow-line";

export const head = { title: "CashflowLine: Controlled" };

// #region demo
const BILLS = [
  { id: "rent", name: "Rent", amount: -95000, date: "2026-12-15" },
  { id: "gifts", name: "Gifts", amount: -22000, date: "2026-12-23" },
  { id: "salary", name: "Salary", amount: 210000, date: "2026-12-28", isFixed: true },
];

export function Plan() {
  const bills = signal(BILLS);
  const said = signal("Nothing moved");
  const move = (id: string, date: string) => {
    bills.set(bills().map((bill) => (bill.id === id ? { ...bill, date } : bill)));
    said.set(`${bills().find((bill) => bill.id === id)!.name} is on ${date}`);
  };
  const add = () => bills.set([...bills().filter(({ id }) => id !== "gym"), { id: "gym", name: "Climbing", amount: -6000, date: "2026-12-19" }]);
  return (
    <div class="w-full max-w-lg">
      <CashflowLine balance={182000} currency="EUR" daily={1800} items={bills()} start="2026-12-01" today="2026-12-12" onMove={move} />
      <div class="mt-4 flex flex-wrap items-center gap-2">
        <Button id="add" size="sm" variant="secondary" onPress={add}>
          Add climbing
        </Button>
        <Button
          id="back"
          size="sm"
          variant="tertiary"
          onPress={() => {
            bills.set(BILLS);
            said.set("Nothing moved");
          }}
        >
          Put back
        </Button>
        <span id="said" class="text-sm text-muted">
          {said()}
        </span>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Plan />
    </div>
  );
}
