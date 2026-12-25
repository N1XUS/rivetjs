import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, signal } from "@rivetjs/reactivity";
import { MorphButton } from "@rivetjs/ui/morph-button";
import { ArrowUp } from "lucide";
import photo from "../assets/cover-dune.jpg?image";

export const head = { title: "MorphButton: Usage" };

// #region demo
export function SendPhoto() {
  const progress = signal(0);
  let timer: ReturnType<typeof setInterval> | undefined;
  onCleanup(() => clearInterval(timer));

  // Stands for a request that tells how far it is.
  const send = () =>
    new Promise<void>((resolve) => {
      clearInterval(timer);
      progress.set(0);
      timer = setInterval(() => {
        progress.set(Math.min(100, progress() + 4 + Math.random() * 14));
        if (progress() < 100) return;
        clearInterval(timer);
        resolve();
      }, 160);
    });

  return (
    <MorphButton
      id="send"
      icon={<Icon icon={ArrowUp} />}
      thumbnail={photo.src}
      progress={progress()}
      pendingLabel="Sending"
      doneLabel="Sent"
      cardLabel="Sent to Maya"
      onPress={send}
      card={() => (
        <>
          <div>
            <MorphButton.Item class="font-medium">Sent to Maya</MorphButton.Item>
            <MorphButton.Item class="text-muted">Just now</MorphButton.Item>
          </div>
          <MorphButton.Item>
            <MorphButton.Close>Undo</MorphButton.Close>
          </MorphButton.Item>
        </>
      )}
    >
      Send photo
    </MorphButton>
  );
}
// #endregion

export default () => (
  <main class="flex min-h-screen items-center justify-center p-6">
    <SendPhoto />
  </main>
);
