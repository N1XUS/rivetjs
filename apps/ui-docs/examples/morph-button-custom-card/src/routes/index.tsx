import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { MorphButton, useMorphButton } from "@rivetjs/ui/morph-button";

export const head = { title: "MorphButton: Custom Card" };

// #region demo
function SendAgain() {
  const button = useMorphButton();
  return (
    <Button id="again" variant="tertiary" onPress={() => button.press()}>
      Send again
    </Button>
  );
}

export function Reminder() {
  const count = signal(0);
  const send = async () => {
    await new Promise((resolve) => setTimeout(resolve, 900));
    count.set(count() + 1);
  };
  return (
    <MorphButton
      id="order"
      labels={{ pending: "Sending", done: "Sent", card: "Reminder sent" }}
      onPress={send}
      card={() => (
        <>
          <div>
            <MorphButton.Item class="font-medium">Reminder for Leo</MorphButton.Item>
            <MorphButton.Item id="count" class="text-muted">
              {count()} sent
            </MorphButton.Item>
          </div>
          <MorphButton.Item class="flex gap-2">
            <SendAgain />
            <MorphButton.Close variant="primary">Done</MorphButton.Close>
          </MorphButton.Item>
        </>
      )}
    >
      Send a reminder
    </MorphButton>
  );
}
// #endregion

export default () => (
  <main class="flex min-h-screen items-center justify-center p-4">
    <Reminder />
  </main>
);
