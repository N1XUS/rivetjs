import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { ChatAttachment, ChatAttachmentGroup, ChatAttachmentInput } from "@rivetjs/ui/chat-attachment";
import { ChatConversation } from "@rivetjs/ui/chat-conversation";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { flyMessage } from "@rivetjs/ui/message-flight";
import { PromptInput } from "@rivetjs/ui/prompt-input";
import type { PromptInputStatus } from "@rivetjs/ui/prompt-input";
import { TextShimmer } from "@rivetjs/ui/text-shimmer";

export const head = { title: "ChatAttachment: Composer" };

// #region demo
interface Attached {
  id: number;
  name: string;
}
interface Turn {
  id: number;
  text: string;
  /** Set: you sent it. */
  files?: Attached[];
}

const FLATS = ["Harbour St.pdf", "Kitchen.jpg", "Prices.xlsx"];

export function Composer() {
  const files = signal<Attached[]>(FLATS.map((name, id) => ({ id, name })));
  const turns = signal<Turn[]>([{ id: 0, text: "Send me the flats you like and I compare them." }]);
  const status = signal<PromptInputStatus>("ready");
  let timer: ReturnType<typeof setTimeout> | undefined;
  const answer = (text: string) => {
    clearTimeout(timer);
    status.set("ready");
    turns.set(turns().map((turn, i, all) => (i === all.length - 1 ? { ...turn, text } : turn)));
  };
  const send = (text: string) => {
    const id = turns().length;
    turns.set([...turns(), { id, text, files: files() }, { id: id + 1, text: "" }]);
    files.set([]);
    status.set("streaming");
    timer = setTimeout(() => answer("Harbour Street: closest to the office, and the kitchen is new."), 3000);
  };
  return (
    <div class="flex h-[calc(100dvh-2rem)] w-full max-w-md flex-col gap-3">
      <ChatConversation class="min-h-0 flex-1">
        <ChatConversation.Content>
          <For each={turns} by={(turn: Turn) => turn.id}>
            {(turn: () => Turn) =>
              turn().files ? (
                <ChatMessage.User>
                  {turn().files!.length ? (
                    <ChatAttachmentGroup items={turn().files}>{(file) => <ChatAttachment name={file.name} />}</ChatAttachmentGroup>
                  ) : null}
                  <ChatMessage.Bubble>{turn().text}</ChatMessage.Bubble>
                </ChatMessage.User>
              ) : (
                <ChatMessage.Assistant>
                  <ChatMessage.Body>{() => turn().text || <TextShimmer>Reading your files</TextShimmer>}</ChatMessage.Body>
                </ChatMessage.Assistant>
              )
            }
          </For>
        </ChatConversation.Content>
      </ChatConversation>
      <PromptInput defaultValue="Which flat should I see first?" status={status()} flight={flyMessage} onSubmit={send} onStop={() => answer("Stopped.")}>
        <ChatAttachmentInput onFilesSelected={(picked) => files.set([...files(), ...picked.map((file, i) => ({ id: Date.now() + i, name: file.name }))])}>
          <ChatAttachmentInput.Dropzone
            render={(attrs) => (
              <PromptInput.Shell {...attrs}>
                <PromptInput.Attachments items={files()}>
                  {(file) => <ChatAttachment name={file.name} onRemove={() => files.set(files().filter(({ id }) => id !== file.id))} />}
                </PromptInput.Attachments>
                <PromptInput.Content>
                  <PromptInput.TextArea placeholder="Ask anything" />
                </PromptInput.Content>
                <PromptInput.Toolbar>
                  <PromptInput.ToolbarStart>
                    <ChatAttachmentInput.Trigger />
                  </PromptInput.ToolbarStart>
                  <PromptInput.ToolbarEnd>
                    <PromptInput.Send />
                  </PromptInput.ToolbarEnd>
                </PromptInput.Toolbar>
              </PromptInput.Shell>
            )}
          />
        </ChatAttachmentInput>
      </PromptInput>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Composer />
    </div>
  );
}
