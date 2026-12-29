import { DoorLock } from "@rivetjs/ui/door-lock";

import { HEBREW, UKRAINIAN } from "../words.ts";

export const head = { title: "DoorLock: Other Languages" };

// #region demo
export function Languages() {
  return (
    <div class="flex justify-center gap-4">
      <DoorLock id="uk" lang="uk" size="sm" label="Вхідні двері" labels={UKRAINIAN} />
      <DoorLock id="he" lang="he" dir="rtl" size="sm" label="דלת הכניסה" defaultValue={false} labels={HEBREW} />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Languages />
    </div>
  );
}
