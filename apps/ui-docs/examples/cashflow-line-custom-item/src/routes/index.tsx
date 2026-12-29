import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { CashflowLine } from "@rivetjs/ui/cashflow-line";
import { Banknote, House, Zap } from "lucide";

export const head = { title: "CashflowLine: Custom bill" };

// #region demo
const bills = [
  { id: "rent", name: "Rent", amount: -95000, date: "2026-12-15", icon: <Icon icon={House} /> },
  { id: "power", name: "Power", amount: -14000, date: "2026-12-21", icon: <Icon icon={Zap} /> },
  { id: "salary", name: "Salary", amount: 210000, date: "2026-12-28", icon: <Icon icon={Banknote} />, isFixed: true },
];

export function Bills() {
  const open = signal("rent");
  const unsure = signal(["power", "salary"]);
  const bill = () => bills.find(({ id }) => id === open())!;
  return (
    <div class="w-full max-w-lg">
      <CashflowLine balance={182000} currency="EUR" daily={1800} items={bills} start="2026-12-01" today="2026-12-12">
        <CashflowLine.Head />
        <CashflowLine.Field>
          <CashflowLine.Items>
            {(item) => (
              <CashflowLine.Item item={item()} onPress={() => open.set(item().id)}>
                {(state) => (
                  <>
                    {state.defaultChildren()}
                    {unsure().includes(state.id) && <span class="absolute top-0.5 right-0.5 size-3 rounded-full border-2 border-background bg-warning" />}
                  </>
                )}
              </CashflowLine.Item>
            )}
          </CashflowLine.Items>
          <CashflowLine.Ticks />
          <CashflowLine.Tip />
        </CashflowLine.Field>
      </CashflowLine>
      <div id="bill" class="mt-4 flex min-h-10 items-center justify-between gap-3">
        <span>
          <span class="font-medium">{bill().name}</span>
          <span class="block text-sm text-muted">{unsure().includes(open()) ? "Not confirmed yet" : "Confirmed"}</span>
        </span>
        {unsure().includes(open()) && (
          <Button id="confirm" size="sm" variant="secondary" onPress={() => unsure.set(unsure().filter((id) => id !== open()))}>
            Confirm
          </Button>
        )}
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Bills />
    </div>
  );
}
