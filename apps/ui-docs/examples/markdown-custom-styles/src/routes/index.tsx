import { Markdown } from "@rivetjs/ui/markdown";

export const head = { title: "Markdown: Custom styles" };

const NOTE = `### Before you sign

The deposit is **two months of rent**, and the landlord keeps it on a separate account.

> Repairs above €250 are paid by the owner.

Ask for the [handover list](https://example.com/handover) and take photos of every room.`;

// #region demo
function LeaseNote() {
  return <Markdown id="note" class="max-w-sm font-serif text-lg leading-relaxed" content={NOTE} />;
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <LeaseNote />
    </div>
  );
}
