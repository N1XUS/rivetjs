import { HomePlan } from "@rivetjs/ui/home-plan";

import { HOME } from "../home.ts";

export const head = { title: "HomePlan: Zoom" };

// #region demo
const ON = { ceiling: { value: 0.6 }, pendant: { value: 0.8 }, hall: { value: 0.35 } };

export function Closer() {
  return <HomePlan id="home" class="w-full max-w-md" plan={HOME} states={ON} isZoomable />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Closer />
    </div>
  );
}
