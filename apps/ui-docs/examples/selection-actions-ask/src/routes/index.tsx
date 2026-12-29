import { signal } from "@rivetjs/reactivity";
import { Markdown } from "@rivetjs/ui/markdown";
import { PromptInput } from "@rivetjs/ui/prompt-input";
import { SelectionActions } from "@rivetjs/ui/selection-actions";
import { SwipeReply } from "@rivetjs/ui/swipe-reply";

export const head = { title: "SelectionActions: Ask in a chat" };

// #region demo
const answer = `Vis is the island **farthest from the coast**. Ferries leave Split at 9:00 and 18:30.

- The crossing takes two and a half hours.
- Cars need a booking in July and August.`;

function AskInAChat() {
  const quote = signal<string | null>(null);
  return (
    <div class="flex w-full max-w-md flex-col justify-between gap-6">
      <SelectionActions>
        <SelectionActions.Content>
          <Markdown content={answer} />
        </SelectionActions.Content>
        <SelectionActions.Bar>
          <SelectionActions.Action onAction={({ text }) => quote.set(text)}>Ask</SelectionActions.Action>
        </SelectionActions.Bar>
      </SelectionActions>
      <div>
        <SwipeReply.Quote author="Ask about" text={quote()} onDismiss={() => quote.set(null)} labels={{ dismiss: "Remove the quote" }} />
        <PromptInput onSubmit={() => quote.set(null)}>
          <PromptInput.Shell>
            <PromptInput.Content>
              <PromptInput.TextArea aria-label="Message" placeholder="Ask about it" />
            </PromptInput.Content>
            <PromptInput.Toolbar>
              <PromptInput.ToolbarEnd>
                <PromptInput.Send />
              </PromptInput.ToolbarEnd>
            </PromptInput.Toolbar>
          </PromptInput.Shell>
        </PromptInput>
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh justify-center p-6">
      <AskInAChat />
    </div>
  );
}
