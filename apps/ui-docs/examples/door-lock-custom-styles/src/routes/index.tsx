import { DoorLock } from "@rivetjs/ui/door-lock";

export const head = { title: "DoorLock: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  return (
    <DoorLock
      id="door"
      label="Front door"
      class="gap-5 rounded-3xl bg-surface px-10 py-8 shadow-surface [--door-lock-color:var(--foreground)] [--door-lock-open:var(--warning)] [--door-lock-size:168px]"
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
