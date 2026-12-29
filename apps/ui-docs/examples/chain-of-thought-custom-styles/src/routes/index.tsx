import { ChainOfThought } from "@rivetjs/ui/chain-of-thought";

export const head = { title: "ChainOfThought: Custom styles" };

// #region demo
function QuietThought() {
  return (
    <ChainOfThought id="thought" class="w-full max-w-sm text-sm [--chain-of-thought-marker:20px]" defaultExpanded>
      <ChainOfThought.Trigger class="text-xs text-muted" label="Read the lease in" duration={11000} />
      <ChainOfThought.Content>
        <ChainOfThought.Steps>
          <ChainOfThought.Step class="text-muted" label="Found the notice period" detail="page 4" />
          <ChainOfThought.Step class="text-muted" label="Checked it against the law" detail="3 months" />
        </ChainOfThought.Steps>
      </ChainOfThought.Content>
    </ChainOfThought>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <QuietThought />
    </div>
  );
}
