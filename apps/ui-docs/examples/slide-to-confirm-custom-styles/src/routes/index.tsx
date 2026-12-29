import { Icon } from "@rivetjs/kit/icon";
import { SlideToConfirm } from "@rivetjs/ui/slide-to-confirm";
import { Rocket } from "lucide";

export const head = { title: "SlideToConfirm: Tailwind CSS" };

// #region demo
const colors = [
  "[--slide-to-confirm-track:var(--color-violet-100)] [--slide-to-confirm-track-foreground:var(--color-violet-900)]",
  "[--slide-to-confirm-pill:var(--color-violet-700)] [--slide-to-confirm-pill-foreground:var(--color-white)]",
  "[--slide-to-confirm-end:var(--color-violet-700)] [--slide-to-confirm-end-foreground:var(--color-white)]",
];

export function CustomStyles() {
  return (
    <SlideToConfirm
      class={["max-w-80 font-mono text-sm font-medium [--slide-to-confirm-height:48px] [--slide-to-confirm-inset:3px]", ...colors].join(" ")}
      label="Slide to launch"
      labels={{ action: "Launch", done: "In orbit" }}
      icon={<Icon icon={Rocket} />}
      onConfirm={() => new Promise((resolve) => setTimeout(resolve, 900))}
    />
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
