import { signal } from "@rivetjs/reactivity";
import { ChatAttachment, ChatAttachmentGroup } from "@rivetjs/ui/chat-attachment";

export const head = { title: "ChatAttachment: Grouped" };

// #region demo
interface FileItem {
  id: number;
  name: string;
}

const FILES: FileItem[] = [
  { id: 1, name: "budget-2027.xlsx" },
  { id: 2, name: "contract-draft.docx" },
  { id: 3, name: "screenshots.zip" },
  { id: 4, name: "interview.mp3" },
];

export function Grouped() {
  const files = signal(FILES);
  return (
    <div class="flex w-[32rem] flex-col gap-2">
      <ChatAttachmentGroup items={files()} aria-label="Files of the project">
        {(file) => <ChatAttachment name={file.name} onRemove={() => files.set(files().filter(({ id }) => id !== file.id))} />}
      </ChatAttachmentGroup>
      <p id="attach-count" class="text-xs text-muted">
        {files().length} files
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <Grouped />
    </div>
  );
}
