import { signal } from "@rivetjs/reactivity";
import { CameraTile } from "@rivetjs/ui/camera-tile";

import dune from "../assets/cover-dune.jpg?image";
import { EVENTS, NOW, ZONE } from "../garden.ts";

export const head = { title: "CameraTile: Custom Picture" };

// #region demo
/** `data-fill` on the wrapper: the picture in it fills the frame. */
function Player(props: { src: string }) {
  const light = signal(100);
  return (
    <div data-fill>
      <img alt="The road in front of the house" src={props.src} style={{ filter: `brightness(${light()}%)` }} />
      <input
        id="light"
        class="absolute right-4 bottom-4 w-28 accent-white"
        type="range"
        min={50}
        max={200}
        step={10}
        value={light()}
        aria-label="Brightness"
        aria-valuetext={`Brightness ${light()} %`}
        onInput={(event) => light.set(event.currentTarget.valueAsNumber)}
      />
    </div>
  );
}

export function OwnPlayer() {
  return <CameraTile id="path" class="max-w-sm" name="Path" now={NOW} timeZone={ZONE} events={EVENTS} picture={() => <Player src={dune.src} />} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <OwnPlayer />
    </div>
  );
}
