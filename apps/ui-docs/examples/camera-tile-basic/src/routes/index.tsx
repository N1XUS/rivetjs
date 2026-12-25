import { createDevice } from "@rivetjs/cdk/device";
import { signal } from "@rivetjs/reactivity";
import { CameraTile } from "@rivetjs/ui/camera-tile";

import pine from "../assets/cover-pine.jpg?image";
import { darkness, EVENTS, NOW, ZONE } from "../garden.ts";

export const head = { title: "CameraTile: Usage" };

// #region demo
/** The tiny picture that the build makes of every photo. */
const soft = pine.placeholder?.kind === "blur" ? pine.placeholder.src : undefined;
/** Your requests to the camera go here. */
const slow = (ms: number) => () => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function Garden() {
  const cover = createDevice({ value: false, send: slow(600) });
  const at = signal<number | null>(null);
  return (
    <CameraTile
      id="garden"
      class="max-w-sm"
      name="Garden"
      now={NOW}
      timeZone={ZONE}
      events={EVENTS}
      cover={cover.state()}
      coveredAt={NOW}
      onCoverChange={(next) => cover.ask(next)}
      onSeek={(next) => at.set(next)}
      // The live picture needs a moment to start.
      onSeekEnd={(next) => (next === null ? slow(600)() : undefined)}
      onTalkStart={slow(250)}
      preview={soft}
    >
      <img alt="Pine trees behind the garden, fog between them" src={pine.src} />
      <span class="pointer-events-none absolute inset-0 bg-[#0b1430]" style={{ opacity: darkness(at() ?? NOW) }} />
    </CameraTile>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Garden />
    </div>
  );
}
