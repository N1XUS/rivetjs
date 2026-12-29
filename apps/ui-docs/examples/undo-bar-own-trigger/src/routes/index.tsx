import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { UndoBar, useUndoBar } from "@rivetjs/ui/undo-bar";
import { Archive } from "lucide";

export const head = { title: "UndoBar: Your Own Trigger" };

// #region demo
function ArchiveButton() {
  const bar = useUndoBar();
  return (
    <Button id="archive" class="ms-auto" size="sm" variant="secondary" onPress={bar.remove}>
      <Icon icon={Archive} />
      Archive
    </Button>
  );
}

export function Letter() {
  return (
    <UndoBar id="letter" class="w-full max-w-md" labels={{ deleted: "Archived" }} announcement="Letter from the bank archived">
      <UndoBar.Content>
        <span class="min-w-0">
          <span class="block truncate font-medium">Letter from the bank</span>
          <span class="block text-sm text-muted">Yesterday</span>
        </span>
        <ArchiveButton />
      </UndoBar.Content>
    </UndoBar>
  );
}
// #endregion

export default () => (
  <main class="flex min-h-dvh items-center justify-center p-6">
    <Letter />
  </main>
);
