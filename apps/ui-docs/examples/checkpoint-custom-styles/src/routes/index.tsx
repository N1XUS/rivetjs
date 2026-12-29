import { Checkpoint } from "@rivetjs/ui/checkpoint";

export const head = { title: "Checkpoint: Custom Styles" };

// #region demo
export function Styled() {
  return (
    <Checkpoint class="max-w-md" time="14:02">
      <Checkpoint.Line class="mb-3 min-h-0 rounded-full bg-default px-4 py-1">
        <Checkpoint.Text class="text-sm text-foreground" />
        <Checkpoint.Action class="text-foreground underline" />
      </Checkpoint.Line>
    </Checkpoint>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Styled />
    </div>
  );
}
