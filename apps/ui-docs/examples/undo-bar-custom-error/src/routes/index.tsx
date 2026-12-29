import { Button } from "@rivetjs/ui/button";
import { UndoBar } from "@rivetjs/ui/undo-bar";

export const head = { title: "UndoBar: Custom Error" };

// #region demo
export function Folder() {
  let tries = 0;
  // Stands for your request. The first one fails.
  const remove = () => new Promise<void>((resolve, reject) => setTimeout(() => (tries++ ? resolve() : reject(new Error("Somebody has it open."))), 400));
  return (
    <UndoBar id="tax" class="w-full max-w-md" duration={1500} announcement="Tax letters deleted" onCommit={remove}>
      <UndoBar.Content>
        <span class="font-medium">Tax letters</span>
        <UndoBar.Trigger aria-label="Delete Tax letters" />
      </UndoBar.Content>
      <UndoBar.Error>
        {(failure) => (
          <div class="flex flex-wrap items-center gap-2">
            <span class="me-auto">{failure.error() ? (failure.error() as Error).message : ""}</span>
            <Button size="sm" variant="ghost" onPress={failure.dismiss}>
              Keep it
            </Button>
            <Button size="sm" variant="secondary" onPress={failure.retry}>
              Try again
            </Button>
          </div>
        )}
      </UndoBar.Error>
    </UndoBar>
  );
}
// #endregion

export default () => (
  <main class="flex min-h-dvh items-center justify-center p-6">
    <Folder />
  </main>
);
