import { createContext } from "@rivetjs/reactivity";

import type { ChatAttachmentFileKind, ChatAttachmentMediaType } from "./file-kind.ts";

/** One line with the name, or a card with the size under it. */
export type ChatAttachmentLayout = "chip" | "card";

/** What a file tells its parts. Plain data, read once. */
interface ChatAttachmentContextValue {
  /** What the file is in detail, for its icon. */
  kind?: ChatAttachmentFileKind;
  /** Whether it is a picture, a film, a sound or something to read. */
  mediaType?: ChatAttachmentMediaType;
  /** Name of the file with its ending. */
  name?: string;
  /** Size of the file in bytes. */
  size?: number;
  /** Address of a picture or film to show. */
  src?: string;
  /** Whether it is drawn as a chip or a card. */
  layout?: ChatAttachmentLayout;
}

export const ChatAttachmentContext = createContext<ChatAttachmentContextValue>({});
