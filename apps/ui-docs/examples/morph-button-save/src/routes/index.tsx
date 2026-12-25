import { Label } from "@rivetjs/ui/label";
import { MorphButton } from "@rivetjs/ui/morph-button";
import { TextArea } from "@rivetjs/ui/textarea";

export const head = { title: "MorphButton: Save, and a failure" };

// #region demo
export function SaveNote() {
  let tries = 0;
  // Stands for your request. The first one fails.
  const save = () => new Promise((resolve, reject) => setTimeout(() => (tries++ ? resolve(undefined) : reject(new Error("offline"))), 1200));

  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <Label for="note">Note</Label>
      <TextArea id="note" rows={3} defaultValue="Keys are with the neighbour on the second floor." />
      <MorphButton
        id="save"
        class="self-start"
        align="start"
        errorSide="end"
        pendingLabel="Saving"
        doneLabel="Saved"
        error={(error) => ((error as Error).message === "offline" ? "No connection. Your text is still here." : "That did not work.")}
        onPress={save}
      >
        Save
      </MorphButton>
    </div>
  );
}
// #endregion

export default () => (
  <main class="flex min-h-screen items-center justify-center p-4">
    <SaveNote />
  </main>
);
