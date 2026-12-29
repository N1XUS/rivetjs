import { Icon } from "@rivetjs/kit/icon";
import { ZoomTile } from "@rivetjs/ui/zoom-tile";
import { Download, X } from "lucide";

import dunes from "../../../_assets/cover-dune.jpg";

export const head = { title: "ZoomTile: Custom Overlay" };

// #region demo
const ROUND = "grid size-11 place-items-center rounded-full bg-white/15";

export function Dunes() {
  return (
    <ZoomTile
      id="dunes"
      label="Zoom the dunes"
      closeLabel="Close the dunes"
      class="aspect-4/3 w-full max-w-sm"
      overlay={({ close }) => (
        <>
          <div class="absolute end-4 top-4 flex gap-2">
            <a href={dunes} download="dunes.jpg" class={ROUND} aria-label="Download the picture">
              <Icon icon={Download} class="size-5" />
            </a>
            <button type="button" class={ROUND} aria-label="Close the picture" onClick={close}>
              <Icon icon={X} class="size-5" />
            </button>
          </div>
          <p class="absolute inset-x-6 bottom-6 text-center text-sm text-balance">Råbjerg Mile moves about 15 metres a year, to the north-east.</p>
        </>
      )}
    >
      <img src={dunes} alt="Sand dunes in low light" class="size-full object-cover" />
    </ZoomTile>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Dunes />
    </div>
  );
}
