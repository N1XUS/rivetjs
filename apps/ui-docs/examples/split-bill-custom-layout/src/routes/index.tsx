import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { SplitBill, useSplitBill } from "@rivetjs/ui/split-bill";

export const head = { title: "SplitBill: Custom layout" };

// #region demo
const people = [
  { id: "you", name: "You" },
  { id: "mia", name: "Mia" },
  { id: "noor", name: "Noor" },
];

function Mine() {
  const bill = useSplitBill();
  return (
    <div class="flex items-center justify-between text-sm">
      <span id="mine">You pay ${(bill.amount("you") / 100).toFixed(2)} of $60.00</span>
      <Button id="less" size="sm" class="tabular-nums" variant="tertiary" onPress={() => bill.setAmount("you", bill.amount("you") - 1000)}>
        $10 less
      </Button>
    </div>
  );
}

export function Fuel() {
  return (
    <Card class="w-full max-w-sm">
      <Card.Content>
        <SplitBill people={people} total={6000} isSilent>
          <SplitBill.Bar />
          <Mine />
        </SplitBill>
      </Card.Content>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Fuel />
    </div>
  );
}
