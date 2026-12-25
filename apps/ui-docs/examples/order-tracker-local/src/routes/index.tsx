import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { OrderTracker } from "@rivetjs/ui/order-tracker";

import lamp from "../../../_assets/shop-lamp.jpg?image";

export const head = { title: "OrderTracker: To a locker, in Ukrainian" };

// #region demo
const at = (time: string) => `2026-12-29T${time}:00+02:00`;
const steps = [
  { id: "packed", label: "Зібрано" },
  { id: "sent", label: "Відправлено" },
  { id: "there", label: "У поштоматі" },
  { id: "taken", label: "Отримано" },
];
const notes = [
  { time: at("08:20"), text: "Виїхало зі складу у Львові" },
  { time: "2026-12-28T19:45:00+02:00", text: "Зібрано в одну посилку" },
];

export function Locker() {
  const isThere = signal(false);
  return (
    <Card class="w-full max-w-sm gap-5">
      <OrderTracker
        steps={steps}
        step={isThere() ? "there" : "sent"}
        title={isThere() ? "Можна забирати" : "Їде до поштомата"}
        detail={isThere() ? "Комірка 14, до п’ятниці" : (window) => `Сьогодні, ${window}`}
        window={isThere() ? [at("14:20"), at("14:20")] : [at("13:00"), at("16:30")]}
        promised={[at("12:00"), at("18:00")]}
        notes={isThere() ? [{ time: at("14:20"), text: "Чекає на вас у поштоматі" }, ...notes] : notes}
        timeZone="Europe/Kyiv"
        locale="uk-UA"
      >
        <OrderTracker.Header />
        <OrderTracker.Road>
          <img src={lamp.src} alt="" />
        </OrderTracker.Road>
        <OrderTracker.Window />
        <OrderTracker.Notes />
      </OrderTracker>
      <Button id="arrive" variant="secondary" fullWidth onPress={() => isThere.set(!isThere())}>
        {isThere() ? "Назад у дорогу" : "Привезти до поштомата"}
      </Button>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Locker />
    </div>
  );
}
