import { ChatTool } from "@rivetjs/ui/chat-tool";

export const head = { title: "ChatTool: Custom styles" };

// #region demo
function BorderedTool() {
  return (
    <ChatTool
      id="deploy"
      class="w-full max-w-sm border border-border bg-transparent shadow-none"
      style={{ "--chat-tool-radius": "12px" }}
      title="Put the preview online"
      detail="48 s"
      state="output-available"
      defaultExpanded
      facts={[
        { label: "Branch", value: "new-checkout" },
        { label: "Pages", value: "64" },
      ]}
    />
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <BorderedTool />
    </div>
  );
}
