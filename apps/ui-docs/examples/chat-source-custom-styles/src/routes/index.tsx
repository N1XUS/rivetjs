import { ChatSource } from "@rivetjs/ui/chat-source";

export const head = { title: "ChatSource: Custom styles" };

// #region demo
function PlainSources() {
  return (
    <p
      id="text"
      class="max-w-sm text-sm leading-7 [&_[data-slot=chat-source-icon]]:rounded-sm [&_[data-slot=chat-source-trigger]]:bg-transparent [&_[data-slot=chat-source-title]]:underline"
    >
      The bridge stays closed until Monday <ChatSource href="https://www.bbc.com/news" title="BBC News" />, and ferries run twice as often{" "}
      <ChatSource href="https://www.theguardian.com/travel" title="The Guardian" />.
    </p>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <PlainSources />
    </div>
  );
}
