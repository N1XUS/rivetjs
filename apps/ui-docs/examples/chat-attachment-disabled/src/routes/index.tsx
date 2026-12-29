import { ChatAttachment, ChatAttachmentInput } from "@rivetjs/ui/chat-attachment";

export const head = { title: "ChatAttachment: Disabled" };

// #region demo
function Uploading() {
  return (
    <div id="pick" class="flex items-center gap-3">
      <ChatAttachmentInput isDisabled>
        <ChatAttachmentInput.Trigger />
      </ChatAttachmentInput>
      <ChatAttachment name="lease-2027.pdf" size={318200} />
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Uploading />
    </div>
  );
}
