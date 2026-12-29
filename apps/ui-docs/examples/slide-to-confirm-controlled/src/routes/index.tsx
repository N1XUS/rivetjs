import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Segment } from "@rivetjs/ui/segment";
import { SlideToConfirm, type SlideToConfirmState } from "@rivetjs/ui/slide-to-confirm";

export const head = { title: "SlideToConfirm: Controlled" };

// #region demo
export function Controlled() {
  const amount = signal("20");
  const state = signal<SlideToConfirmState>("idle");
  return (
    <div class="flex w-full max-w-sm flex-col items-center gap-5">
      <Segment
        aria-label="Amount"
        selectedKey={amount()}
        onSelectionChange={(key) => {
          amount.set(String(key));
          state.set("idle");
        }}
      >
        <Segment.Item id="20">$20</Segment.Item>
        <Segment.Item id="50">$50</Segment.Item>
        <Segment.Item id="100">$100</Segment.Item>
      </Segment>
      <SlideToConfirm label={`Slide to give $${amount()}`} labels={{ action: "Give", done: "Thank you" }} state={state} />
      <div class="flex w-full items-center justify-between text-sm text-muted">
        <span id="state">State: {state()}</span>
        <Button id="elsewhere" size="sm" variant="secondary" onPress={() => state.set("done")}>
          I gave cash
        </Button>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Controlled />
    </div>
  );
}
