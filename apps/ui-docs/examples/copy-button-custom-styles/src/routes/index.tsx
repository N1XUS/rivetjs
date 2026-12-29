import { CopyButton } from "@rivetjs/ui/copy-button";

export const head = { title: "CopyButton: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  return (
    <CopyButton
      id="copy"
      text="npm create rivet@latest"
      class="rounded-md border border-foreground bg-transparent font-mono data-[status=copied]:border-success data-[status=copied]:bg-success data-[status=copied]:text-success-foreground"
    >
      npm create rivet
    </CopyButton>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CustomStyles />
    </div>
  );
}
