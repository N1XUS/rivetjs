import { BlindControl } from "@rivetjs/ui/blind-control";

import pine from "../../../_assets/cover-pine.jpg";

export const head = { title: "BlindControl: Your picture, a slow motor" };

// #region demo
export function Garden() {
  return <BlindControl class="max-w-sm" label="Garden blind" view={pine} speed={0.25} defaultValue={0.8} defaultTilt={0.25} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Garden />
    </div>
  );
}
