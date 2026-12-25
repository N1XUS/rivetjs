import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, signal } from "@rivetjs/reactivity";
import { Segment } from "@rivetjs/ui/segment";
import { Images, Map, MessageCircle } from "lucide";
import { Chat } from "../components/chat.tsx";
import { MESSAGES } from "../components/data.ts";
import type { Message, Photo } from "../components/data.ts";
import { Photos } from "../components/photos.tsx";
import { Status } from "../components/status.tsx";
import { Trip } from "../components/trip.tsx";

export const head = { title: "Showcase: Trip on a phone" };

// #region demo
export function App() {
  const view = signal<string | null>("trip");
  const scene = signal("ferry");
  const messages = signal<Message[]>(MESSAGES);
  const sent = signal<Photo[]>([]);
  let timer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(timer));

  /** Something has happened: the pill says it, then goes back to what comes next. */
  const tell = (news: string) => {
    clearTimeout(timer);
    scene.set(news);
    timer = setTimeout(() => {
      if (scene() === news) scene.set("ferry");
    }, 3200);
  };
  const send = (photos: Photo[]) => {
    sent.set(photos);
    const before = messages();
    messages.set([...before, { id: `m${before.length + 1}`, author: "You", text: "From last year", photos, reaction: null }]);
    tell("sent");
  };
  const openChat = () => {
    view.set("chat");
    scene.set("ferry");
  };

  return (
    <div class="relative mx-auto flex h-dvh w-full max-w-md flex-col overflow-clip">
      <header class="app-status absolute inset-x-0 top-0 z-20 pt-2">
        <Status scene={scene} sent={sent()} onOpenChat={openChat} />
      </header>
      <main class="relative min-h-0 flex-1">
        <div id="view-trip" class="view" inert={view() !== "trip"}>
          <Trip onPaid={() => tell("paid")} />
        </div>
        <div id="view-photos" class="view" inert={view() !== "photos"}>
          <Photos onSend={send} />
        </div>
        <div id="view-chat" class="view" inert={view() !== "chat"}>
          <Chat messages={messages} />
        </div>
      </main>
      <nav class="relative z-10 shrink-0 border-t border-separator bg-background p-3" aria-label="Views">
        <Segment class="w-full" aria-label="View" selectedKey={view}>
          <Segment.Item id="trip" class="flex-1">
            <Icon icon={Map} />
            Trip
          </Segment.Item>
          <Segment.Item id="photos" class="flex-1">
            <Icon icon={Images} />
            Photos
          </Segment.Item>
          <Segment.Item id="chat" class="flex-1">
            <Icon icon={MessageCircle} />
            Chat
          </Segment.Item>
        </Segment>
      </nav>
    </div>
  );
}
// #endregion

export default function Demo() {
  return <App />;
}
