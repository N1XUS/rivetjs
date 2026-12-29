import { InputOTP } from "@rivetjs/ui/input-otp";
import { Label } from "@rivetjs/ui/label";

export const head = { title: "InputOTP: Pasted with a Dash" };

// #region demo
export function PasteCode() {
  return (
    <div class="flex w-[268px] flex-col gap-2">
      <Label for="code">Sign-in code</Label>
      <InputOTP
        id="code"
        aria-describedby="sign-in-message"
        maxLength={6}
        name="code"
        pasteTransformer={(text) => text.replace(/\D/g, "")}
        placeholder="······"
      />
      <p class="text-sm text-muted" id="sign-in-message">
        Harbour Bank: your code is <span class="font-medium text-foreground select-all">482-913</span>
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-6 [:where(&>*)]:max-w-full">
      <PasteCode />
    </div>
  );
}
