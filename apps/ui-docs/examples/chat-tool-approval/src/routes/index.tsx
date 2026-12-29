import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { ChatTool } from "@rivetjs/ui/chat-tool";
import type { ChatToolState } from "@rivetjs/ui/chat-tool";

export const head = { title: "ChatTool: Approval" };

// #region demo
const FILES = 214;
const GIGABYTES = 3.8;
const FACTS = [
  { label: "From", value: "/tmp/exports" },
  { label: "Older than", value: "30 days" },
  { label: "Files", value: `${FILES}, together ${GIGABYTES} GB` },
];

export function Approval() {
  const state = signal<ChatToolState>("requires-action");
  const deleted = signal(0);
  const title = () => {
    if (state() === "requires-action") return "Delete old exports?";
    if (state() === "output-denied") return "Kept old exports";
    return state() === "output-available" ? `Deleted ${FILES} exports` : `Deleted ${deleted()} of ${FILES}`;
  };
  const run = () => {
    state.set("input-available");
    deleted.set(0);
    // Stands in for your tool.
    const timer = setInterval(() => {
      deleted.set(Math.min(FILES, deleted() + 27));
      if (deleted() < FILES) return;
      clearInterval(timer);
      setTimeout(() => state.set("output-available"), 300);
    }, 240);
  };
  return (
    <div class="flex w-96 flex-col items-start gap-4">
      <ChatTool
        state={state()}
        title={title()}
        detail={["input-available", "output-available"].includes(state()) ? `${((GIGABYTES * deleted()) / FILES).toFixed(1)} GB` : ""}
        facts={FACTS}
        isDestructive
        labels={{ approve: "Delete", reject: "Keep them" }}
        onApprove={() => run()}
        onReject={() => state.set("output-denied")}
      />
      <Button size="sm" variant="tertiary" isDisabled={!state().startsWith("output")} onPress={() => state.set("requires-action")}>
        Ask again
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-6 pt-12 [:where(&>*)]:max-w-full">
      <Approval />
    </div>
  );
}
