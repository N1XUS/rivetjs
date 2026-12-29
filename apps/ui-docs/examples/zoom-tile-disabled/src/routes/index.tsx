import { ZoomTile } from "@rivetjs/ui/zoom-tile";

import tide from "../../../_assets/cover-tide.jpg";

export const head = { title: "ZoomTile: Disabled" };

// #region demo
export function Still() {
  return (
    <ZoomTile id="still" label="Zoom the picture" class="aspect-4/3 w-full max-w-sm" isDisabled>
      <img src={tide} alt="A cold sea under clouds" class="size-full object-cover" />
    </ZoomTile>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Still />
    </div>
  );
}
