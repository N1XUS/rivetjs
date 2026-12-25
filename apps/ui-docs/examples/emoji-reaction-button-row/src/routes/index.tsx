// Rivet-authored EmojiReactionButton demo: a row of reactions that others change as well.
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { EmojiReactionButton } from "@rivetjs/ui/emoji-reaction-button";

export const head = { title: "EmojiReactionButton: reactions under a message" };

// #region demo
const REACTIONS = [
  { emoji: "👍", label: "Thumbs up", others: 12 },
  { emoji: "🎉", label: "Party", others: 4 },
  { emoji: "👀", label: "Eyes", others: 9 },
];

function Reaction(props: { emoji: string; label: string; others: number }) {
  const isMine = signal(false);
  const count = () => props.others + (isMine() ? 1 : 0);
  return (
    <EmojiReactionButton isSelected={isMine} aria-label={`${props.label}, ${count()} reactions`}>
      <EmojiReactionButton.Emoji>{props.emoji}</EmojiReactionButton.Emoji>
      <EmojiReactionButton.Count>{count()}</EmojiReactionButton.Count>
    </EmojiReactionButton>
  );
}

export function Row() {
  const more = signal(0);
  return (
    <div class="flex w-full max-w-sm flex-col items-start gap-3">
      <p class="rounded-3xl bg-surface px-4 py-3 text-sm shadow-surface">The new onboarding is live for everyone. Thanks for all the late reviews.</p>
      <div id="reactions" class="flex flex-wrap gap-2">
        {REACTIONS.map((reaction) => (
          <Reaction emoji={reaction.emoji} label={reaction.label} others={reaction.others + more()} />
        ))}
      </div>
      <Button id="others" size="sm" variant="tertiary" onPress={() => more.set(more() + 1)}>
        Others react
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Row />
    </div>
  );
}
