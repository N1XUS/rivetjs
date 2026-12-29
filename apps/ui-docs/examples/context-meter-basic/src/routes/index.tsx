import { signal } from "@rivetjs/reactivity";
import { ContextMeter } from "@rivetjs/ui/context-meter";
import type { ContextPart } from "@rivetjs/ui/context-meter";

export const head = { title: "ContextMeter: Usage" };

// #region demo
const files = [
  { id: "lease", name: "lease-2019.pdf", tokens: 38_000, isRemovable: true },
  { id: "rules", name: "house-rules.pdf", tokens: 20_000, isRemovable: true },
  { id: "inventory", name: "inventory.xlsx", tokens: 12_000, isRemovable: true },
  { id: "readings", name: "meter-readings.csv", tokens: 8_000, isRemovable: true },
];
const tools = [
  { id: "search", name: "Web search", tokens: 5_000 },
  { id: "calendar", name: "Calendar", tokens: 3_000 },
  { id: "files", name: "Files", tokens: 2_000 },
];

function Basic() {
  const attached = signal(files);
  const conversation = signal(30_000);
  const parts = (): ContextPart[] => [
    { id: "files", name: "Files", items: attached() },
    { id: "conversation", name: "Conversation", tokens: conversation() },
    { id: "tools", name: "Tools", items: tools, note: "12 more, loaded when needed" },
    { id: "instructions", name: "Instructions", tokens: 6_000 },
  ];
  return (
    <ContextMeter
      parts={parts()}
      limit={200_000}
      cleanupAt={180_000}
      onRemoveItem={(_part, id) => attached.set(attached().filter((file) => file.id !== id))}
      onCleanup={async () => {
        await new Promise((done) => setTimeout(done, 1000));
        conversation.set(6_000);
      }}
    />
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-end justify-center p-6 pt-96">
      <Basic />
    </div>
  );
}
