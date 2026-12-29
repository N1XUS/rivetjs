import type { HomePlanLayer } from "@rivetjs/ui/home-plan";
import { HomePlan } from "@rivetjs/ui/home-plan";

import { HOME } from "../home.ts";

export const head = { title: "HomePlan: Your Own Drawing" };

// #region demo
/** A plant beside the kitchen door: a pot, and leaves on top. */
const plant: HomePlanLayer = {
  things: [
    {
      box: [186, 104, 200, 118],
      draw({ box }) {
        box([186, 104, 200, 118], { height: 9, color: "#c9805a" });
        box([183, 101, 203, 121], { from: 9, height: 26, color: "#5f9e64" });
      },
    },
  ],
};

export function WithPlant() {
  return <HomePlan id="home" class="w-full max-w-md" plan={HOME} layers={[plant]} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <WithPlant />
    </div>
  );
}
