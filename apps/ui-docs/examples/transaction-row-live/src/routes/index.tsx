import { signal, type Signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { TransactionRow, type TransactionRowStatus } from "@rivetjs/ui/transaction-row";

import kiosk from "../assets/shop-mug.jpg?image";
import lamp from "../assets/shop-lamp.jpg?image";
import oranges from "../assets/oranges.jpg?image";
import shoes from "../assets/shop-runner.jpg?image";

export const head = { title: "TransactionRow: Paying now" };

// #region demo
interface Payment {
  id: number;
  title: string;
  description: string;
  amount: number;
  image: string;
  status: Signal<TransactionRowStatus>;
}

export function PayNow() {
  const payments = signal<Payment[]>([]);
  const pay = (title: string, amount: number, image: string, result: TransactionRowStatus) => {
    const status = signal<TransactionRowStatus>("pending");
    payments.set([{ id: payments().length, title, description: "Now, contactless", amount, image, status }, ...payments()]);
    // Your payment provider answers here.
    setTimeout(() => status.set(result), 1600);
  };
  return (
    <div class="flex w-full max-w-sm flex-col gap-5">
      <div class="flex gap-2">
        <Button id="coffee" onPress={() => pay("Kiosk 21", -320, kiosk.src, "settled")}>
          Pay for a coffee
        </Button>
        <Button id="shoes" variant="tertiary" onPress={() => pay("Ombra Running", -11990, shoes.src, "failed")}>
          Pay for shoes
        </Button>
      </div>
      <TransactionRow.List>
        <For each={payments()} by={(payment) => payment.id}>
          {(payment) => (
            <TransactionRow
              isNew
              title={payment().title}
              description={payment().description}
              amount={payment().amount}
              currency="EUR"
              image={payment().image}
              status={payment().status()}
              labels={{ failed: "Over the daily limit" }}
            >
              <TransactionRow.Detail label="Card">Everyday, 2841</TransactionRow.Detail>
            </TransactionRow>
          )}
        </For>
        <TransactionRow title="Green Corner" description="Today, 09:12" amount={-1265} currency="EUR" image={oranges.src}>
          <TransactionRow.Detail label="Oranges, 2 kg">€5.80</TransactionRow.Detail>
          <TransactionRow.Detail label="Bread, eggs">€6.85</TransactionRow.Detail>
        </TransactionRow>
        <TransactionRow title="Studio Lumen" description="Yesterday, 11:47" amount={-8640} currency="EUR" image={lamp.src}>
          <TransactionRow.Detail label="Desk lamp">€79.00</TransactionRow.Detail>
          <TransactionRow.Detail label="Delivery">€7.40</TransactionRow.Detail>
        </TransactionRow>
      </TransactionRow.List>
    </div>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-4">
      <PayNow />
    </div>
  );
}
