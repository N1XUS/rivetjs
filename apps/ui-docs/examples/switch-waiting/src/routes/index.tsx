import { signal } from "@rivetjs/reactivity";
import { Description } from "@rivetjs/ui/description";
import { Switch } from "@rivetjs/ui/switch";

export const head = { title: "Switch: Waiting for the answer" };

/** Stands in for a call to your server. */
const save = (isAccepted: boolean) => new Promise<boolean>((done) => setTimeout(done, 1200, isAccepted));

// #region demo
export function Waiting() {
  const isOn = signal(false);
  const isPending = signal(false);
  const isRefused = signal(false);

  const change = async (wanted: boolean) => {
    isRefused.set(false);
    isPending.set(true);
    // The server says no to the first try.
    const isAccepted = await save(tries++ > 0);
    isPending.set(false);
    if (isAccepted) return;
    isOn.set(!wanted);
    isRefused.set(true);
  };
  let tries = 0;

  return (
    <Switch isPending={isPending()} isSelected={isOn} onChange={change}>
      <Switch.Content>
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
        Share my location
      </Switch.Content>
      <Description>
        {isPending() ? "Saving…" : isRefused() ? "Not saved. Try once more." : isOn() ? "Your friends see where you are." : "Nobody sees where you are."}
      </Description>
    </Switch>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <Waiting />
    </div>
  );
}
