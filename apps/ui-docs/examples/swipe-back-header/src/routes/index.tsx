import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Avatar } from "@rivetjs/ui/avatar";
import { SwipeBack } from "@rivetjs/ui/swipe-back";
import ines from "../assets/avatar-person-1.jpg?image";
import kenji from "../assets/avatar-person-5.jpg?image";
import maya from "../assets/avatar-person-3.jpg?image";

export const head = { title: "SwipeBack: One header for both pages" };

// #region demo
const CHATS = [
  { id: "ines", name: "Ines Costa", image: ines.src, lines: ["Is the van free on Saturday?", "Yes, until four.", "Then I take it for the shelves."] },
  { id: "kenji", name: "Kenji Mori", image: kenji.src, lines: ["Found your umbrella.", "Keep it, it is going to rain."] },
  { id: "maya", name: "Maya Lind", image: maya.src, lines: ["Seats 14 and 15.", "See you on the platform."] },
];

export function Chats() {
  const isOpen = signal(false);
  const chat = signal(CHATS[0]!);
  return (
    <SwipeBack id="chats" class="chats h-full w-full" startArea={1} isOpen={isOpen()} onBack={() => isOpen.set(false)}>
      <SwipeBack.Under>
        <ul class="m-0 list-none p-0 pt-14">
          <For each={CHATS} by={(each) => each.id}>
            {(each) => (
              <li>
                <button
                  type="button"
                  id={each().id}
                  class="flex w-full cursor-(--cursor-interactive) items-center gap-4 px-6 py-3 text-start -outline-offset-2 active:bg-default"
                  onClick={() => {
                    chat.set(each());
                    isOpen.set(true);
                  }}
                >
                  <Avatar>
                    <Avatar.Image src={each().image} alt="" />
                    <Avatar.Fallback>{each().name[0]}</Avatar.Fallback>
                  </Avatar>
                  <span class="flex min-w-0 flex-col">
                    <span class="font-medium">{each().name}</span>
                    <span class="truncate text-sm text-muted">{each().lines.at(-1)}</span>
                  </span>
                </button>
              </li>
            )}
          </For>
        </ul>
      </SwipeBack.Under>

      <SwipeBack.Page aria-label="Conversation" role="region">
        <ol class="m-0 flex list-none flex-col items-start gap-2 p-6 pt-18">
          <For each={chat().lines} by={(line) => line}>
            {(line) => <li class="rounded-3xl bg-default px-4 py-2.5 odd:self-start even:self-end">{line()}</li>}
          </For>
        </ol>
      </SwipeBack.Page>

      <header class="chats-header">
        <h1 class="chats-title">Messages</h1>
        <div class="chats-person" inert={!isOpen()}>
          <SwipeBack.Button aria-label="Back to messages" />
          <span class="font-semibold">{chat().name}</span>
        </div>
      </header>
    </SwipeBack>
  );
}
// #endregion

export default () => (
  <main class="flex h-screen items-center justify-center sm:p-6">
    <div class="h-full w-full overflow-clip sm:max-h-[440px] sm:max-w-sm sm:rounded-3xl sm:border sm:border-border">
      <Chats />
    </div>
  </main>
);
