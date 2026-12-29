import { clientEffect, ref } from "@rivetjs/runtime/dom";
import { BlindControl } from "@rivetjs/ui/blind-control";

export const head = { title: "BlindControl: Custom view" };

// #region demo
/** Clouds of the app, drawn on a canvas. Any video or camera picture works the same way. */
export function Clouds() {
  const canvas = ref<HTMLCanvasElement>();
  clientEffect(
    () => {
      const context = canvas()?.getContext("2d");
      if (!context) return;
      context.fillStyle = "#7fb0e6";
      context.fillRect(0, 0, 400, 232);
      context.fillStyle = "#ffffffcc";
      for (const [x, y, size] of [
        [90, 80, 26],
        [120, 70, 34],
        [155, 82, 24],
        [270, 130, 22],
        [298, 122, 30],
      ] as const) {
        context.beginPath();
        context.arc(x, y, size, 0, Math.PI * 2);
        context.fill();
      }
    },
    { when: "visible" },
  );
  return <canvas ref={canvas} width="400" height="232" />;
}

export function Attic() {
  return (
    <BlindControl class="max-w-sm" label="Attic blind" defaultValue={0.7} defaultTilt={0}>
      <BlindControl.Scene>
        <BlindControl.View>
          <Clouds />
        </BlindControl.View>
      </BlindControl.Scene>
      <BlindControl.Status />
      <BlindControl.Stops />
    </BlindControl>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Attic />
    </div>
  );
}
