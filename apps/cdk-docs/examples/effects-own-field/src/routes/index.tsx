import { drawEffect, stopEffect, type EffectField } from "@rivetjs/cdk/effects";
import { onCleanup } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";

export const head = { title: "Write your own field" };

// #region demo
/** Rings that leave the middle and fade on the way. `distance` is a share of the width, `position` the turn around it. */
const radarField: EffectField = () => ({
  origin: "center",
  start(frame) {
    const { time, active } = frame;
    return (distance, position) => {
      if (distance > 0.5) return 0;
      frame.hue = position;
      const wave = 0.5 + 0.5 * Math.cos((distance * 7 - time * 0.7) * Math.PI * 2);
      return wave ** 4 * (1 - distance * 2) * active;
    };
  },
});

export default function Radar() {
  const layer = ref<HTMLDivElement>();
  clientEffect(
    () => {
      const element = layer();
      if (element) drawEffect(element, radarField, { motion: "rotate", palette: "ocean" });
    },
    { when: "visible" },
  );
  onCleanup(() => {
    const element = layer();
    if (element) stopEffect(element);
  });
  return (
    <figure class="m-6 grid justify-items-center gap-3 text-sm text-slate-600">
      <div id="radar" ref={layer} role="img" aria-label="Searching" class="relative size-52" />
      <figcaption>Looking for speakers nearby…</figcaption>
    </figure>
  );
}
// #endregion
