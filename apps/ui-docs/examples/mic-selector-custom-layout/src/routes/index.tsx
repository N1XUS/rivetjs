import { MicSelector } from "@rivetjs/ui/mic-selector";
import { Link } from "@rivetjs/ui/link";

export const head = { title: "MicSelector: Custom Layout" };

// #region demo
export function CustomLayout() {
  return (
    <MicSelector id="mic" status="denied">
      <MicSelector.Trigger>
        <span>Input</span>
        <MicSelector.Alert />
        <MicSelector.Indicator />
      </MicSelector.Trigger>
      <MicSelector.MuteButton />
      <MicSelector.Popover offset={12}>
        <MicSelector.List />
        <MicSelector.Footer>
          <MicSelector.Status>
            {(state) => (
              <>
                {state.defaultChildren()}
                {state.status() === "denied" ? <Link href="#help">How to allow it</Link> : null}
              </>
            )}
          </MicSelector.Status>
        </MicSelector.Footer>
      </MicSelector.Popover>
    </MicSelector>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <CustomLayout />
    </div>
  );
}
