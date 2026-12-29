import { signal } from "@rivetjs/reactivity";
import { SlideToConfirm, useSlideToConfirm } from "@rivetjs/ui/slide-to-confirm";

import lamp from "../../../_assets/shop-lamp.jpg";

export const head = { title: "SlideToConfirm: Progress" };

// #region demo
/** Any component inside of the bar can ask how far the thumb is. */
function Level() {
  const slide = useSlideToConfirm();
  return <span id="level">{Math.round(slide.progress() * 100)} %</span>;
}

export function Progress() {
  const light = signal(0);
  return (
    <div class="flex w-full max-w-72 flex-col gap-4">
      <div class="aspect-square overflow-hidden rounded-3xl bg-black">
        <img id="lamp" src={lamp} alt="A table lamp" class="size-full object-cover" style={{ opacity: String(0.3 + 0.7 * light()) }} />
      </div>
      <SlideToConfirm color="default" label="Slide to light" labels={{ done: "It is on" }} onProgress={(progress) => light.set(progress)}>
        <SlideToConfirm.Content>
          <SlideToConfirm.Label />
          <SlideToConfirm.Action>
            <Level />
          </SlideToConfirm.Action>
          <SlideToConfirm.Thumb />
        </SlideToConfirm.Content>
        <SlideToConfirm.Result />
      </SlideToConfirm>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Progress />
    </div>
  );
}
