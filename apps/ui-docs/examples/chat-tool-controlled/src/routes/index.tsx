import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { ChatTool } from "@rivetjs/ui/chat-tool";

export const head = { title: "ChatTool: Controlled" };

// #region demo
function InvoiceTool() {
  const isOpen = signal(false);
  return (
    <div class="flex w-full max-w-sm flex-col items-start gap-4">
      <ChatTool
        id="invoice"
        class="w-full"
        title="Read the invoice"
        detail="2 pages"
        state="output-available"
        isExpanded={isOpen}
        facts={[
          { label: "From", value: "Nordlys Print" },
          { label: "Total", value: "$1,284.00" },
        ]}
      />
      <Button id="details" size="sm" variant="secondary" onPress={() => isOpen.update((open) => !open)}>
        {isOpen() ? "Hide the details" : "Show the details"}
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <InvoiceTool />
    </div>
  );
}
