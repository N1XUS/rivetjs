import { PromptInput } from "@rivetjs/ui/prompt-input";

export const head = { title: "PromptInput: Custom styles" };

// #region demo
function SquareComposer() {
  return (
    <PromptInput id="ask" class="w-full max-w-sm" style={{ "--prompt-input-text": "18px" }} onSubmit={(text) => console.log(text)}>
      <PromptInput.Shell class="rounded-xl border border-border shadow-none">
        <PromptInput.Content>
          <PromptInput.TextArea aria-label="Question" placeholder="Ask about this contract" />
        </PromptInput.Content>
        <PromptInput.Toolbar>
          <PromptInput.ToolbarEnd>
            <PromptInput.Send class="rounded-lg" />
          </PromptInput.ToolbarEnd>
        </PromptInput.Toolbar>
      </PromptInput.Shell>
    </PromptInput>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <SquareComposer />
    </div>
  );
}
