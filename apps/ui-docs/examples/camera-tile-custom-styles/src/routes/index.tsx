import { CameraTile } from "@rivetjs/ui/camera-tile";

import dune from "../assets/cover-dune.jpg?image";
import { EVENTS, NOW, ZONE } from "../garden.ts";

export const head = { title: "CameraTile: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  return (
    <CameraTile
      id="wide"
      class="max-w-sm [--camera-tile-ratio:16/9] [--camera-tile-shade:rgb(0_0_0/40%)]"
      name="Road"
      now={NOW}
      timeZone={ZONE}
      events={EVENTS}
      src={dune.src}
      alt="The road in front of the house"
      onTalkStart={() => {}}
    >
      <CameraTile.View class="rounded-lg" />
      <CameraTile.Track class="[--accent:var(--success)]" />
      <CameraTile.Actions>
        <CameraTile.TalkButton class="rounded-lg border border-border bg-transparent" />
      </CameraTile.Actions>
    </CameraTile>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomStyles />
    </div>
  );
}
