import { signal } from "@rivetjs/reactivity";
import { For, ref } from "@rivetjs/runtime/dom";
import { Avatar } from "@rivetjs/ui/avatar";
import { Button } from "@rivetjs/ui/button";
import { TypingPresence } from "@rivetjs/ui/typing-presence";

export const head = { title: "TypingPresence: Custom Row" };

// #region demo
type Message = { id: string; text: string; isTyping?: boolean };

function Bubble(props: { message: Message }) {
  const row = ref<HTMLElement>();
  const picture = ref<HTMLElement>();
  return (
    <li ref={row} id={props.message.id} class="flex items-end gap-2">
      <span ref={picture}>
        <Avatar size="sm">
          <Avatar.Fallback>M</Avatar.Fallback>
        </Avatar>
      </span>
      <TypingPresence isTyping={props.message.isTyping} label="Mia is at the stove, typing" row={() => row() ?? null} avatar={() => picture() ?? null}>
        {props.message.text}
      </TypingPresence>
    </li>
  );
}

export function Kitchen() {
  const messages = signal<Message[]>([{ id: "first", text: "Ten minutes." }]);
  const isTyping = () => messages().at(-1)!.isTyping;
  const next = () => {
    const [first, last] = messages();
    if (!last) messages.set([first!, { id: "mia", text: "", isTyping: true }]);
    else messages.set(last.isTyping ? [first!, { id: "mia", text: "The soup is ready" }] : [first!]);
  };
  return (
    <div class="grid w-full max-w-xs content-start gap-4">
      <Button id="type" class="justify-self-start" size="sm" variant="secondary" onPress={next}>
        {messages().length === 1 ? "Mia types" : isTyping() ? "Mia sends" : "Start over"}
      </Button>
      <ul class="grid gap-3">
        <For each={messages()} by={(message) => message.id}>
          {(message) => <Bubble message={message()} />}
        </For>
      </ul>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Kitchen />
    </div>
  );
}
