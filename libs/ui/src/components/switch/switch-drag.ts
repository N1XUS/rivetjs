import { untrack } from "@rivetjs/reactivity";
import { setSelected } from "@rivetjs/cdk/state/toggle";
import type { SwitchFieldRenderProps } from "@rivetjs/cdk/switch";

/** The switches that already listen to the finger. */
const pulled = new WeakSet<HTMLElement>();

/** Lets the thumb follow the finger. The code comes with the first press on a switch, and that press counts already. */
export async function pullSwitch(event: PointerEvent, state: SwitchFieldRenderProps): Promise<void> {
  const label = event.currentTarget as HTMLElement;
  // Later presses are heard by its own listener.
  if (pulled.has(label)) return;
  pulled.add(label);
  const { attachSwitchDrag } = await import("@rivetjs/cdk/switch/drag");
  attachSwitchDrag(label, {
    /** Track and thumb, or nothing while the switch cannot be turned. */
    parts() {
      const track = label.querySelector<HTMLElement>("[data-switch-track]");
      const thumb = track?.querySelector<HTMLElement>("[data-switch-thumb]");
      return thumb && untrack(() => !state.isDisabled() && !state.isReadOnly())
        ? { track: track!, thumb }
        : undefined;
    },
    isSelected: () => untrack(state.isSelected),
    onChange: (isSelected) => setSelected(state.state, isSelected),
  }).press?.(event);
}
