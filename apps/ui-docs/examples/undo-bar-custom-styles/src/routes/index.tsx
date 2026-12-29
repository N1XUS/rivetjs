import { UndoBar } from "@rivetjs/ui/undo-bar";

export const head = { title: "UndoBar: Tailwind CSS" };

// #region demo
export function Sketch() {
  return (
    <UndoBar
      id="sketch"
      class="w-full max-w-md [--undo-bar-background:color-mix(in_oklab,var(--color-violet-500)_15%,var(--background))] [--undo-bar-radius:8px]"
      announcement="Sketch deleted"
      bar={() => (
        <UndoBar.Bar class="font-mono">
          <UndoBar.Ring class="text-violet-600 *:last:stroke-current" />
          <UndoBar.Label />
          <UndoBar.Undo class="text-violet-700 dark:text-violet-300" />
        </UndoBar.Bar>
      )}
    >
      <UndoBar.Content class="font-mono">
        <span>lamp-03.svg</span>
        <UndoBar.Trigger aria-label="Delete sketch" />
      </UndoBar.Content>
    </UndoBar>
  );
}
// #endregion

export default () => (
  <main class="flex min-h-dvh items-center justify-center p-6">
    <Sketch />
  </main>
);
