import { ChatSource, ChatSources } from "@rivetjs/ui/chat-source";

export const head = { title: "ChatSource: Stacked Favicons" };

// #region demo
const SOURCES = [
  { href: "https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API", title: "View Transition API" },
  { href: "https://web.dev/articles/view-transitions", title: "Smooth transitions" },
  { href: "https://www.w3.org/TR/css-view-transitions-1/", title: "CSS View Transitions" },
  { href: "https://caniuse.com/view-transitions", title: "Browser support" },
];

export function StackedFavicons() {
  return (
    <ChatSources class="w-80" sources={SOURCES}>
      <ChatSources.Trigger>
        <ChatSources.Favicons max={2} />
        Read before the answer
      </ChatSources.Trigger>
      <ChatSources.Content>
        <ChatSources.List>
          {(source, index) => (
            <span class="flex items-center gap-1 text-xs text-muted">
              {index + 1}
              <ChatSource {...source} />
            </span>
          )}
        </ChatSources.List>
      </ChatSources.Content>
    </ChatSources>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-6 pt-12 [:where(&>*)]:max-w-full">
      <StackedFavicons />
    </div>
  );
}
