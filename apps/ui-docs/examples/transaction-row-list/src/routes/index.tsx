import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { TransactionRow } from "@rivetjs/ui/transaction-row";

import lamp from "../assets/shop-lamp.jpg?image";
import oranges from "../assets/oranges.jpg?image";
import shoes from "../assets/shop-runner.jpg?image";
import tote from "../assets/shop-tote.jpg?image";

export const head = { title: "TransactionRow: A list and its receipts" };

// #region demo
export function ThisWeek() {
  return (
    <Card class="w-full max-w-sm">
      <Card.Header>
        <Card.Title>This week</Card.Title>
      </Card.Header>
      <Card.Content>
        <TransactionRow.List class="-mx-2.5 -mb-2.5">
          <TransactionRow title="Green Corner" description="Today, 09:12" amount={-1265} currency="EUR" image={oranges.src}>
            <TransactionRow.Detail label="Oranges, 2 kg">€5.80</TransactionRow.Detail>
            <TransactionRow.Detail label="Bread, eggs">€6.85</TransactionRow.Detail>
            <TransactionRow.Actions>
              <Button variant="tertiary">Split it</Button>
              <Button variant="tertiary">Get help</Button>
            </TransactionRow.Actions>
          </TransactionRow>
          <TransactionRow title="Studio Lumen" description="Yesterday, 11:47" amount={-8640} currency="EUR" image={lamp.src}>
            <TransactionRow.Detail label="Desk lamp">€79.00</TransactionRow.Detail>
            <TransactionRow.Detail label="Delivery">€7.40</TransactionRow.Detail>
            <TransactionRow.Actions>
              <Button variant="tertiary">Split it</Button>
              <Button variant="tertiary">Get help</Button>
            </TransactionRow.Actions>
          </TransactionRow>
          <TransactionRow title="Ombra Running" description="Monday, 18:05" amount={-11990} currency="EUR" image={shoes.src}>
            <TransactionRow.Detail label="Trail shoes, 42">€119.90</TransactionRow.Detail>
            <TransactionRow.Detail label="Return by">4 January</TransactionRow.Detail>
          </TransactionRow>
          <TransactionRow title="Mia Hartmann" description="Sunday, 20:31" amount={2160} currency="EUR">
            <TransactionRow.Detail label="For">Dinner at Ombra</TransactionRow.Detail>
          </TransactionRow>
          <TransactionRow title="Tote & Co" description="Sunday, 14:20" amount={-3400} currency="EUR" image={tote.src}>
            <TransactionRow.Detail label="Canvas tote">€34.00</TransactionRow.Detail>
            <TransactionRow.Detail label="Card">Everyday, 2841</TransactionRow.Detail>
          </TransactionRow>
        </TransactionRow.List>
      </Card.Content>
    </Card>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-4">
      <ThisWeek />
    </div>
  );
}
