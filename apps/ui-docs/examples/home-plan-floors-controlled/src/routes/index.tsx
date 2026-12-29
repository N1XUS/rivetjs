import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { HomePlan } from "@rivetjs/ui/home-plan";

import { HOUSE } from "../house.ts";

export const head = { title: "HomePlan: Controlled Floor" };

// #region demo
export function WhereIsTheLight() {
  const floor = signal("ground");
  const isWhole = signal(false);
  const name = () => HOUSE.floors.find(({ id }) => id === floor())!.name;
  return (
    <div class="flex w-full max-w-md flex-col gap-3">
      <HomePlan id="house" plan={HOUSE} floor={floor} isWhole={isWhole} states={{ easel: { value: 0.8 } }} />
      <div class="flex items-center justify-between gap-3">
        <p id="where">{isWhole() ? "Whole house" : name()}</p>
        <Button
          variant="secondary"
          onPress={() => {
            isWhole.set(false);
            floor.set("attic");
          }}
        >
          Show the lamp left on
        </Button>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <WhereIsTheLight />
    </div>
  );
}
