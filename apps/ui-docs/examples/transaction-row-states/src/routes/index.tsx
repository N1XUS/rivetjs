import { Icon } from "@rivetjs/kit/icon";
import { TransactionRow } from "@rivetjs/ui/transaction-row";
import { Coffee, Footprints, Lamp } from "lucide";

export const head = { title: "TransactionRow: States" };

// #region demo
export function States() {
  return (
    <TransactionRow.List class="w-full max-w-sm">
      <TransactionRow title="Kiosk 21" amount={-320} currency="EUR" status="pending" icon={<Icon icon={Coffee} />} />
      <TransactionRow title="Ombra Running" amount={-11990} currency="EUR" status="failed" icon={<Icon icon={Footprints} />} />
      <TransactionRow title="Studio Lumen" description="Yesterday, 11:47" amount={-8640} currency="EUR" icon={<Icon icon={Lamp} />} />
      <TransactionRow title="Mia Hartmann" description="Sunday, 20:31" amount={2160} currency="EUR" />
    </TransactionRow.List>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <States />
    </div>
  );
}
