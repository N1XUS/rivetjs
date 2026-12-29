import { signal } from "@rivetjs/reactivity";
import { SelectionActions } from "@rivetjs/ui/selection-actions";
import { TextSwap } from "@rivetjs/ui/text-swap";

export const head = { title: "SelectionActions: Usage" };

// #region demo
const long = "For a long time nobody from outside could visit the island, and that is why the old houses still stand as they were.";
const short = "It was closed to visitors for years, so the old houses still stand.";

function Basic() {
  const isShort = signal(false);
  const picked = signal("");
  const asked = signal("");
  return (
    <div class="grid w-full max-w-md gap-4">
      <SelectionActions onPickedChange={(next) => next && picked.set(next.text)}>
        <SelectionActions.Content class="grid min-h-36 content-start gap-3 text-base leading-7">
          <p>Ferries to Vis leave Split at 9:00 and 18:30.</p>
          <p>
            <TextSwap animation="status">{isShort() ? short : long}</TextSwap>
          </p>
        </SelectionActions.Content>
        <SelectionActions.Bar>
          <SelectionActions.Action onAction={({ text }) => asked.set(text)}>Ask</SelectionActions.Action>
          {picked().includes("old houses") && (
            <SelectionActions.Action closes={false} onAction={() => isShort.set(!isShort())}>
              <TextSwap>{isShort() ? "As it was" : "Shorter"}</TextSwap>
            </SelectionActions.Action>
          )}
        </SelectionActions.Bar>
      </SelectionActions>
      <p class="min-h-5 mt-6 text-sm text-muted">{asked() && `Asked about: ${asked()}`}</p>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Basic />
    </div>
  );
}
