import { signal } from "@rivetjs/reactivity";
import { SlideToConfirm } from "@rivetjs/ui/slide-to-confirm";

export const head = { title: "SlideToConfirm: Usage" };

// #region demo
const openDoor = () => new Promise<void>((resolve) => setTimeout(resolve, 900));

export function Basic() {
  const isOpen = signal(false);
  return (
    <div id="slide-basic" class="flex w-full max-w-sm flex-col gap-3">
      <SlideToConfirm
        label="Slide to unlock"
        actionLabel="Unlock"
        doneLabel="Unlocked"
        resetAfter={2000}
        onConfirm={openDoor}
        onStateChange={(state) => isOpen.set(state === "done")}
      />
      <p id="slide-basic-status" class="text-center text-sm text-muted">
        {isOpen() ? "The door is open" : "The door is locked"}
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Basic />
    </div>
  );
}
