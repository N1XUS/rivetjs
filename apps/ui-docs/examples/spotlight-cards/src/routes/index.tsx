import { Icon } from "@rivetjs/kit/icon";
import { Card } from "@rivetjs/ui/card";
import { Spotlight } from "@rivetjs/ui/spotlight";
import { Bell, ChartLine, CreditCard, FileText, Truck, Users } from "lucide";

export const head = { title: "Spotlight: Grid of Cards" };

// #region demo
const TOPICS = [
  { icon: CreditCard, title: "Payments", text: "Cards, invoices and refunds in 34 currencies." },
  { icon: Truck, title: "Shipping", text: "Labels and tracking for five carriers." },
  { icon: Users, title: "Customers", text: "One history for orders, messages and returns." },
  { icon: ChartLine, title: "Reports", text: "Sales by hour, shop and product." },
  { icon: Bell, title: "Alerts", text: "A note when stock runs low or a payment fails." },
  { icon: FileText, title: "Documents", text: "Receipts and tax forms, ready to send." },
];

function CardGrid() {
  return (
    <div class="grid w-full max-w-4xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {TOPICS.map((topic, i) => (
        <Card id={`card-${i}`} class="gap-4">
          <Spotlight size={1.4} />
          <Icon icon={topic.icon} size={20} />
          <Card.Header>
            <Card.Title>{topic.title}</Card.Title>
            <Card.Description>{topic.text}</Card.Description>
          </Card.Header>
        </Card>
      ))}
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CardGrid />
    </div>
  );
}
