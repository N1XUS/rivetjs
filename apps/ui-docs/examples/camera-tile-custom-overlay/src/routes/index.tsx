import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { CameraTile } from "@rivetjs/ui/camera-tile";
import { ToggleButton } from "@rivetjs/ui/toggle-button";
import { ZoomIn } from "lucide";

import pine from "../assets/cover-pine.jpg?image";
import { EVENTS, NOW, ZONE } from "../garden.ts";

export const head = { title: "CameraTile: Custom Overlay" };

// #region demo
export function WithZoom() {
  const isNear = signal(false);
  const isCovered = signal(false);
  return (
    <CameraTile
      id="yard"
      class="max-w-sm"
      name="Garden"
      now={NOW}
      timeZone={ZONE}
      events={EVENTS}
      cover={{ value: isCovered() }}
      coveredAt={NOW}
      onCoverChange={(next) => isCovered.set(next)}
    >
      <CameraTile.View>
        <CameraTile.Picture>
          <img class={isNear() ? "scale-150 transition-transform" : "transition-transform"} alt="Pine trees behind the garden" src={pine.src} />
        </CameraTile.Picture>
        <CameraTile.Overlay>
          {(camera) => (
            <>
              {camera.defaultChildren()}
              <ToggleButton
                id="zoom"
                class="absolute right-2 bottom-2"
                isIconOnly
                size="sm"
                aria-label="Closer"
                isSelected={isNear()}
                onChange={(next) => isNear.set(next)}
              >
                <Icon icon={ZoomIn} />
              </ToggleButton>
            </>
          )}
        </CameraTile.Overlay>
        <CameraTile.Lid />
      </CameraTile.View>
      <CameraTile.Track />
      <CameraTile.Actions />
    </CameraTile>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <WithZoom />
    </div>
  );
}
