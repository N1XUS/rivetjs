import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { InputOTP } from "@rivetjs/ui/input-otp";
import { Label } from "@rivetjs/ui/label";
import { LockOpen } from "lucide";

export const head = { title: "InputOTP: Own Icon in the Result" };

// #region demo
export function DoorCode() {
  const code = signal("");
  const box = "h-14 w-12 rounded-sm font-mono text-2xl";

  return (
    <div class="flex flex-col gap-2">
      <Label for="code">Door code: 7421</Label>
      <InputOTP
        id="code"
        confirmedIcon={<Icon icon={LockOpen} size={20} />}
        isConfirmed={code() === "7421"}
        isInvalid={code().length === 4 && code() !== "7421"}
        maxLength={4}
        value={code}
      >
        <InputOTP.Group>
          <InputOTP.Slot class={box} index={0} />
          <InputOTP.Slot class={box} index={1} />
        </InputOTP.Group>
        <InputOTP.Separator />
        <InputOTP.Group>
          <InputOTP.Slot class={box} index={2} />
          <InputOTP.Slot class={box} index={3} />
        </InputOTP.Group>
      </InputOTP>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-6 [:where(&>*)]:max-w-full">
      <DoorCode />
    </div>
  );
}
