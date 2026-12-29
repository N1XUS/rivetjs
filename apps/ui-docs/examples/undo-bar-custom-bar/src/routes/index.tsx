import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { UndoBar } from "@rivetjs/ui/undo-bar";
import { MicOff } from "lucide";

export const head = { title: "UndoBar: Custom Bar" };

// #region demo
export function VoiceNote() {
  const log = signal("Nothing deleted yet");
  return (
    <div class="flex w-full max-w-md flex-col gap-3">
      <UndoBar
        id="note"
        announcement="Voice note deleted"
        onUndo={() => log.set("Taken back")}
        onCommit={() => log.set("Deleted for good")}
        bar={() => (
          <UndoBar.Bar>
            <Icon icon={MicOff} size={16} class="shrink-0 text-muted" />
            <UndoBar.Label>Note deleted</UndoBar.Label>
            <UndoBar.Undo />
            <UndoBar.Commit />
          </UndoBar.Bar>
        )}
      >
        <UndoBar.Content>
          <span>Voice note, 0:42</span>
          <UndoBar.Trigger aria-label="Delete voice note" />
        </UndoBar.Content>
      </UndoBar>
      <p id="log" class="text-center text-sm text-muted">
        {log()}
      </p>
    </div>
  );
}
// #endregion

export default () => (
  <main class="flex min-h-dvh items-center justify-center p-6">
    <VoiceNote />
  </main>
);
