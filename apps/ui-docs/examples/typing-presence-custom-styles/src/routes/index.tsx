import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { TypingPresence } from "@rivetjs/ui/typing-presence";

export const head = { title: "TypingPresence: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  const isTyping = signal(true);
  return (
    <div class="grid min-h-24 w-full max-w-xs content-between gap-4">
      <TypingPresence
        name="Mia"
        isTyping={isTyping()}
        class="font-medium text-accent-soft-foreground [--typing-presence-background:var(--accent-soft)] [--typing-presence-radius:16px_16px_16px_2px]"
      >
        {isTyping() ? null : "On my way, two stops left."}
      </TypingPresence>
      <Button id="send" class="justify-self-start" size="sm" variant="secondary" onPress={() => isTyping.set(!isTyping())}>
        {isTyping() ? "Send" : "Type again"}
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CustomStyles />
    </div>
  );
}
