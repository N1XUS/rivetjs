import { CameraTile } from "@rivetjs/ui/camera-tile";

import pine from "../assets/cover-pine.jpg?image";
import { darkness, EVENTS, NOW, ZONE } from "../garden.ts";

export const head = { title: "CameraTile: Thumbnail" };

// #region demo
export function LookBack() {
  return (
    <CameraTile id="pond" class="max-w-sm" name="Pond" now={NOW} timeZone={ZONE} events={EVENTS} src={pine.src} alt="Pine trees behind the pond">
      <CameraTile.View />
      <CameraTile.Track>
        <CameraTile.Thumbnail class="overflow-hidden rounded-lg bg-black text-xs text-white shadow-overlay">
          {(camera) => (
            <>
              <img class="h-14 w-24 object-cover" alt="" src={pine.src} style={{ opacity: 1 - darkness(camera.at() ?? NOW) }} />
              <span class="absolute inset-x-0 bottom-1 text-center tabular-nums">{camera.text()}</span>
            </>
          )}
        </CameraTile.Thumbnail>
      </CameraTile.Track>
    </CameraTile>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <LookBack />
    </div>
  );
}
