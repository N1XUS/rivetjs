import { ChatAttachment, ChatAttachmentGroup } from "@rivetjs/ui/chat-attachment";
import cactusImage from "../assets/cactus.jpg?image";

export const head = { title: "ChatAttachment: Cards" };

// #region demo
export function Cards() {
  return (
    <ChatAttachmentGroup aria-label="Files of the order">
      <ChatAttachment layout="card" name="cactus.jpg" src={cactusImage.src} />
      <ChatAttachment layout="card" name="Q3-report.pdf" size={482133} />
      <ChatAttachment layout="card" name="budget-2027.xlsx" size={91234} />
    </ChatAttachmentGroup>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <Cards />
    </div>
  );
}
