import { signal } from "@rivetjs/reactivity";
import { SelectionActions } from "@rivetjs/ui/selection-actions";

export const head = { title: "SelectionActions: Selected text only" };

// #region demo
function SelectedOnly() {
  const notes = signal<string[]>([]);
  return (
    <div class="grid w-full max-w-md gap-12">
      <SelectionActions picksSentences={false}>
        <SelectionActions.Content class="leading-7">
          <p>
            The rent may go up once a year, <em>never</em> by more than three percent.
          </p>
        </SelectionActions.Content>
        <SelectionActions.Bar>
          <SelectionActions.Action onAction={({ text }) => notes.set([...notes(), text])}>Keep</SelectionActions.Action>
        </SelectionActions.Bar>
      </SelectionActions>
      <p class="min-h-5 text-sm text-muted">{notes().length > 0 && `Kept: ${notes().join(", ")}`}</p>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <SelectedOnly />
    </div>
  );
}
