import { CopyButton } from "@rivetjs/ui/copy-button";

export const head = { title: "CopyButton: Usage" };

// #region demo
function Install() {
  return (
    <div class="flex flex-wrap items-center gap-4">
      <div class="flex items-center gap-2 rounded-xl bg-default py-1 ps-4 pe-1">
        <code id="command" class="text-sm">
          npm create rivet@latest
        </code>
        <CopyButton source="#command" aria-label="Copy the command" size="sm" />
      </div>
      <CopyButton text="https://rivetjs.severyn.pro" variant="secondary">
        Copy link
      </CopyButton>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Install />
    </div>
  );
}
