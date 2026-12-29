import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { CopyButton } from "@rivetjs/ui/copy-button";
import { Link2 } from "lucide";

export const head = { title: "CopyButton: Custom Icon and Words" };

// #region demo
const GERMAN = { copy: "Kopieren", copied: "Kopiert", retry: "Noch einmal", refused: "Nicht kopiert", selected: "Nicht kopiert, Text ist markiert" };

export function InviteLink() {
  const state = signal("at rest");
  const count = signal(0);
  return (
    <div class="grid justify-items-center gap-4">
      <CopyButton
        id="link"
        text="https://example.com/invite"
        variant="secondary"
        icon={<Icon icon={Link2} />}
        labels={GERMAN}
        copiedFor={3000}
        refusedFor={5000}
        onStatusChange={(status) => state.set(status ?? "at rest")}
        onCopy={(copied) => copied && count.set(count() + 1)}
      >
        Link kopieren
      </CopyButton>
      <p id="state" class="text-sm text-muted">
        Now {state()}, taken {count()} times
      </p>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <InviteLink />
    </div>
  );
}
