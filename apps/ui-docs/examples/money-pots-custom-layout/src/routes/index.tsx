import { Button } from "@rivetjs/ui/button";
import { MoneyPots, useMoneyPots } from "@rivetjs/ui/money-pots";

export const head = { title: "MoneyPots: Custom layout" };

// #region demo
const GOAL = 90000;
const pots = [
  { id: "daily", name: "Everyday", amount: 74000 },
  { id: "trip", name: "Lisbon", amount: 71000, goal: GOAL },
];

function FillUp() {
  const { amount, held, move } = useMoneyPots();
  const missing = () => GOAL - amount("trip");
  return (
    <Button
      id="fill"
      class="mx-auto"
      size="sm"
      variant="secondary"
      isDisabled={missing() <= 0 || held() !== null}
      onPress={() => void move("daily", "trip", missing())}
    >
      {missing() > 0 ? "Fill up Lisbon" : "Lisbon is full"}
    </Button>
  );
}

export function CustomLayout() {
  return (
    <MoneyPots class="w-full max-w-xs" pots={pots}>
      <MoneyPots.Pots />
      <MoneyPots.Hint />
      <FillUp />
    </MoneyPots>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomLayout />
    </div>
  );
}
