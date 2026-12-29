import { RadialDial } from "@rivetjs/ui/radial-dial";

export const head = { title: "RadialDial: Custom value" };

// #region demo
const two = (value: number) => String(value).padStart(2, "0");
/** It is 19:00. */
const over = (minutes: number) => `over at ${19 + Math.floor(minutes / 60)}:${two(minutes % 60)}`;

export function MovieNight() {
  return (
    <RadialDial aria-label="Do not disturb" max={240} step={5} labelEvery={12} defaultValue={90} valueText={(value) => `${value} minutes`}>
      <RadialDial.Value>
        {(dial) => (
          <span id="length" class="text-3xl font-semibold tabular-nums">
            {Math.floor(dial.value() / 60)} h {two(dial.value() % 60)}
          </span>
        )}
      </RadialDial.Value>
      <RadialDial.Below>
        {(dial) => (
          <span id="over" class="text-sm text-muted">
            {over(dial.value())}
          </span>
        )}
      </RadialDial.Below>
    </RadialDial>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <MovieNight />
    </div>
  );
}
