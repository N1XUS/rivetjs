import { signal } from "@rivetjs/reactivity";
import { Show } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { TypingPresence } from "@rivetjs/ui/typing-presence";

import lamp from "../../../_assets/shop-lamp.jpg";

export const head = { title: "TypingPresence: Any content, any row" };

// #region demo
export function Answer() {
  const isTyping = signal(true);
  return (
    <section class="flex w-full max-w-md flex-col gap-4">
      <h2 class="text-xl font-semibold">Repair request 218</h2>
      <ul class="flex flex-col gap-2">
        <li class="ms-auto w-fit max-w-4/5 rounded-3xl bg-accent px-4 py-2.5 text-sm leading-relaxed text-accent-foreground">
          The shade of my desk lamp is cracked. Can I get only the shade?
        </li>
        <li>
          <TypingPresence id="answer" name="Repairs" isTyping={isTyping()}>
            <Show when={!isTyping()}>
              <img src={lamp} alt="Desk lamp with a black shade" width={240} height={160} class="mt-1.5 mb-2 h-40 w-60 rounded-[14px] object-cover" />
              <p>Same lamp, new shade: €19, in stock.</p>
              <a class="font-medium underline underline-offset-4" href="#shade">
                Add the shade to my basket
              </a>
            </Show>
          </TypingPresence>
        </li>
        <li class="text-xs text-muted">Usually answers within an hour</li>
      </ul>
      <div class="flex gap-2">
        <Button id="finish" variant="tertiary" isDisabled={!isTyping()} onPress={() => isTyping.set(false)}>
          Send the answer
        </Button>
        <Button id="again" variant="ghost" isDisabled={isTyping()} onPress={() => isTyping.set(true)}>
          Back to the dots
        </Button>
      </div>
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-4 pt-8">
      <Answer />
    </div>
  );
}
