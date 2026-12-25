import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { InputOTP } from "@rivetjs/ui/input-otp";
import { Label } from "@rivetjs/ui/label";
import { Check } from "lucide";

export const head = { title: "InputOTP: Confirmed" };

// #region demo
export function ConfirmPayment() {
  const code = signal("");
  const state = signal<"open" | "checking" | "wrong" | "confirmed">("open");

  /** With every change, so that a single digit put right is checked too. */
  const check = (value: string) => {
    state.set(value.length < 6 ? "open" : "checking");
    if (value.length < 6) return;
    // Your bank answers here. An answer for a code that is no longer there does not count.
    setTimeout(() => code() === value && state.set(value === "204318" ? "confirmed" : "wrong"), 600);
  };

  return (
    <div class="flex w-[280px] flex-col gap-2">
      <Label>Pay €48.50 to Mira</Label>
      <InputOTP
        aria-describedby="code-status"
        maxLength={6}
        value={code}
        isConfirmed={state() === "confirmed"}
        isInvalid={state() === "wrong"}
        onChange={check}
      />
      <div class="flex h-9 items-center justify-between gap-2 text-sm">
        <span id="code-status" role="status">
          {state() === "confirmed" ? (
            <span class="flex items-center gap-1.5 font-medium text-success-soft-foreground">
              <span class="grid size-5 place-items-center rounded-full bg-success-strong text-success-strong-foreground">
                <Icon icon={Check} size={14} strokeWidth={3} />
              </span>
              Payment confirmed
            </span>
          ) : state() === "wrong" ? (
            <span class="text-danger-soft-foreground">That code does not match.</span>
          ) : state() === "checking" ? (
            <span class="text-muted">Checking…</span>
          ) : (
            <span class="text-muted">Your code: 204318</span>
          )}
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
