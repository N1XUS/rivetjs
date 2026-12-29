import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { InputOTP } from "@rivetjs/ui/input-otp";
import { Label } from "@rivetjs/ui/label";
import { TextSwap } from "@rivetjs/ui/text-swap";

export const head = { title: "InputOTP: Checked and Confirmed" };

// #region demo
const SAYS = {
  open: "Sent to +385 91 555 0134",
  checking: "Checking the code",
  wrong: "That code does not match.",
  confirmed: "Payment confirmed",
};

export function ConfirmPayment() {
  const code = signal("");
  const state = signal<keyof typeof SAYS>("open");

  /** With every change, so that a single digit put right is checked too. */
  const check = (value: string) => {
    state.set(value.length < 6 ? "open" : "checking");
    if (value.length < 6) return;
    // Your bank answers here. An answer for a code that is no longer there does not count.
    setTimeout(() => {
      if (code() !== value) return;
      state.set(value === "204318" ? "confirmed" : "wrong");
      if (state() === "wrong") setTimeout(() => code() === value && code.set(""), 500);
    }, 900);
  };

  return (
    <div class="flex w-[268px] flex-col gap-2">
      <Label for="code">Pay €48.50 to Mira</Label>
      <InputOTP
        id="code"
        aria-describedby="code-status"
        maxLength={6}
        value={code}
        isConfirmed={state() === "confirmed"}
        isInvalid={state() === "wrong"}
        isPending={state() === "checking"}
        onChange={check}
      />
      <div class="flex h-9 items-center justify-between gap-2 text-sm">
        <span id="code-status" role="status" class={state() === "wrong" ? "text-danger-soft-foreground" : "text-muted"}>
          <TextSwap>{SAYS[state()]}</TextSwap>
        </span>
        {state() === "confirmed" ? (
          <Button
            size="sm"
            variant="ghost"
            onPress={() => {
              code.set("");
              state.set("open");
            }}
          >
            Pay again
          </Button>
        ) : null}
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <ConfirmPayment />
    </div>
  );
}
