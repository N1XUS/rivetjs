import { ChatAttachment, ChatAttachmentGroup } from "@rivetjs/ui/chat-attachment";

export const head = { title: "ChatAttachment: Custom styles" };

// #region demo
function OutlinedFiles() {
  return (
    <ChatAttachmentGroup id="files">
      <ChatAttachment class="rounded-lg border border-border bg-transparent" name="lease-2027.pdf" size={318200} />
      <ChatAttachment class="rounded-lg border border-border bg-transparent" name="floor-plan.zip" size={2400512} />
    </ChatAttachmentGroup>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <OutlinedFiles />
    </div>
  );
}
