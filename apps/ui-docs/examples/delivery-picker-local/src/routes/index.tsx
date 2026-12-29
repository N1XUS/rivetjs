import { Card } from "@rivetjs/ui/card";
import { DeliveryPicker } from "@rivetjs/ui/delivery-picker";
import type { DeliveryWay } from "@rivetjs/ui/delivery-picker";

export const head = { title: "DeliveryPicker: In Ukrainian" };

// #region demo
const DAYS = [
  { date: "2026-12-28", price: 14000 },
  { date: "2026-12-29", price: 9000 },
  { date: "2026-12-30", price: 6000, full: ["center"] },
  { date: "2026-12-31", price: 9000 },
  { date: "2027-01-01", price: 0, isClosed: true },
];
const ways: DeliveryWay[] = [
  {
    id: "branch",
    label: "Відділення",
    days: DAYS,
    options: [
      { id: "center", label: "Відділення №12", detail: "4 хв пішки" },
      { id: "market", label: "Біля ринку", detail: "7 хв пішки" },
      { id: "library", label: "Бібліотека", detail: "11 хв пішки" },
      { id: "station", label: "Поштомат на вокзалі", detail: "15 хв пішки" },
    ],
  },
  {
    id: "courier",
    label: "Кур’єр",
    days: DAYS.map((day) => ({ ...day, price: day.price + 5000 })),
    options: [
      { id: "day", label: "з 9 до 18" },
      { id: "evening", label: "з 18 до 21", extra: 4000 },
    ],
  },
];

export function Local() {
  return (
    <Card class="w-full max-w-sm">
      <DeliveryPicker
        ways={ways}
        defaultValue={{ date: "2026-12-29", option: "center" }}
        currency="UAH"
        locale="uk-UA"
        goal={150000}
        spent={118000}
        labels={{
          ways: "Спосіб доставки",
          days: "День",
          options: "Час або місце",
          included: "Без доплати",
          full: "Немає місць",
          free: "Безкоштовно",
          freeDay: "0",
          day: (date, price) => (price === null ? `${date}, доставки немає` : `${date}, ${price}`),
          goalLeft: (amount) => `Ще ${amount} до безкоштовної доставки`,
          goalReached: "Доставка за наш рахунок",
        }}
      />
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-4">
      <Local />
    </div>
  );
}
