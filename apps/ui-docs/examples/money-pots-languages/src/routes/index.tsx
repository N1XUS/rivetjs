import { MoneyPots } from "@rivetjs/ui/money-pots";
import type { MoneyPotsLabels } from "@rivetjs/ui/money-pots";

export const head = { title: "MoneyPots: Languages" };

// #region demo
const labels: Partial<MoneyPotsLabels> = {
  hint: "Ziehen Sie einen Tropfen, oder drücken Sie zwei Töpfe",
  pots: "Töpfe",
  drops: "Größe eines Tropfens",
  goal: (goal) => `von ${goal}`,
  pot: (name, amount, goal) => (goal ? `${name}, ${amount} von ${goal}` : `${name}, ${amount}`),
  lifted: (from, amount) => `${amount} aus ${from}. Wohin?`,
  moved: (from, to, amount) => `${amount} von ${from} nach ${to}`,
  returned: (from, amount) => `${amount} wieder in ${from}`,
  empty: (from) => `${from} ist leer`,
};
const pots = [
  { id: "alltag", name: "Alltag", amount: 74000 },
  { id: "reise", name: "Lissabon", amount: 128000, goal: 190000 },
];

export function Languages() {
  return <MoneyPots class="w-full max-w-xs" currency="EUR" labels={labels} locale="de-DE" pots={pots} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Languages />
    </div>
  );
}
