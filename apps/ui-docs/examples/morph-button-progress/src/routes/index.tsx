import { onCleanup, signal } from "@rivetjs/reactivity";
import { MorphButton } from "@rivetjs/ui/morph-button";

export const head = { title: "MorphButton: Progress in words" };

// #region demo
const FILES = 12;

export function Upload() {
  const sent = signal(0);
  let timer: ReturnType<typeof setInterval> | undefined;
  onCleanup(() => clearInterval(timer));

  // Stands for your upload, one file after the other.
  const upload = () =>
    new Promise<void>((resolve) => {
      clearInterval(timer);
      sent.set(0);
      timer = setInterval(() => {
        sent.set(sent() + 1);
        if (sent() < FILES) return;
        clearInterval(timer);
        resolve();
      }, 260);
    });

  return (
    <MorphButton
      id="upload"
      progress={(sent() / FILES) * 100}
      formatProgress={(percent) => `${Math.round((percent / 100) * FILES)} of ${FILES}`}
      labels={{ pending: "Uploading", done: "Uploaded" }}
      onPress={upload}
    >
      Upload 12 files
    </MorphButton>
  );
}
// #endregion

export default () => (
  <main class="flex min-h-screen items-center justify-center p-4">
    <Upload />
  </main>
);
