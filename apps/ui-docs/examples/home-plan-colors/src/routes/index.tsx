import type { HomePlanColors } from "@rivetjs/cdk/home-plan";
import { signal } from "@rivetjs/reactivity";
import { HomePlan } from "@rivetjs/ui/home-plan";
import { Segment } from "@rivetjs/ui/segment";

import { HOME } from "../home.ts";

export const head = { title: "HomePlan: Colors" };

// #region demo
const LOOKS: Record<string, HomePlanColors> = {
  night: { card: "#101828", floor: "#26324a", walls: "#7c93bd", furniture: "#3d4c6b", light: "#ffb45e" },
  clay: { card: "#fbf3ec", floor: "#eadccf", walls: "#c98f74", furniture: "#d3b8a3", light: "#ffcf87" },
  moss: { card: "#eef2ea", floor: "#d9e0d0", walls: "#6d8264", furniture: "#b3c1a6", light: "#ffe08a" },
};
const STATES = { floor: { value: 0.6 }, pendant: { value: 0.8 }, hall: { value: 0.35 }, livingBlind: { value: 0.7 }, kitchenBlind: { value: 0.45 } };

export function Looks() {
  const look = signal("night");
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <HomePlan id="home" plan={HOME} states={STATES} colors={LOOKS[look()]!} />
      <Segment aria-label="Look" class="self-center" selectedKey={look()} onSelectionChange={(key) => look.set(String(key))}>
        <Segment.Item id="night">Night</Segment.Item>
        <Segment.Item id="clay">Clay</Segment.Item>
        <Segment.Item id="moss">Moss</Segment.Item>
      </Segment>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Looks />
    </div>
  );
}
