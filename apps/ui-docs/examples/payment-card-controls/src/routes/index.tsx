import { signal } from "@rivetjs/reactivity";
import { CellSwitch } from "@rivetjs/ui/cell-switch";
import { PaymentCard } from "@rivetjs/ui/payment-card";
import { RulerSlider } from "@rivetjs/ui/ruler-slider";

import dune from "../assets/cover-dune.jpg?image";

export const head = { title: "PaymentCard: Card settings" };

// #region demo
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export function CardSettings() {
  const isFrozen = signal(true);
  return (
    <div class="flex w-full max-w-sm flex-col gap-4">
      <PaymentCard
        label="Groceries"
        last4="7730"
        expiry="11/27"
        holder="Kai Moreno"
        art={dune.src}
        note="Online and in shops"
        isFrozen={isFrozen}
        onFreezeChange={() => new Promise((resolve) => setTimeout(resolve, 500))}
      />
      <RulerSlider
        size="sm"
        aria-label="Monthly limit"
        min={100}
        max={3000}
        step={50}
        defaultValue={1200}
        unit="a month"
        formatValue={(value) => money.format(value)}
        formatLabel={(value) => money.format(value)}
      />
      <CellSwitch isSelected={isFrozen} label="Frozen" />
    </div>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CardSettings />
    </div>
  );
}
