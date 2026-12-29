import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { chatAttachmentVariants } from "../../../styles/src/components/chat-attachment/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { ChatAttachmentContext } from "./context.ts";
import { inferChatAttachmentFileKind, isMedia, mediaTypeOf } from "./file-kind.ts";
import type { ChatAttachmentMediaType } from "./file-kind.ts";
import { ChatAttachmentInfo, ChatAttachmentPreview, ChatAttachmentRemove } from "./parts.tsx";

const SLOTS = chatAttachmentVariants();

/** What an app says about one file. */
export interface ChatAttachmentRootProps extends ElementProps<"div"> {
  /** What the file is for people. @default inferred from `mimeType` / `name` */
  mediaType?: ChatAttachmentMediaType;
  /** Type of the file as the browser knows it, such as "image/png". */
  mimeType?: string;
  /** File name (also picks the icon by extension). */
  name?: string;
  /** Size of the file in bytes. */
  size?: number;
  /** Address of a picture or film to show. The app makes and revokes blob URLs. */
  src?: string;
  /** One line with the name, or a card with the size under it. A picture with `src` is a tile in a card, a small preview in a chip. @default "chip" */
  layout?: "chip" | "card";
  /** Draws a `Remove` button and is called by it. */
  onRemove?: () => void;
  /** Accessible name of the `Remove` button. @default "Remove <name>" */
  removeLabel?: string;
  /** Custom composition; default: `Preview` + `Info` (+ `Remove` with `onRemove`). */
  children?: Content;
}

/** One file of a prompt or a message. */
export const ChatAttachmentRoot = (props: ChatAttachmentRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "children",
    "mediaType",
    "mimeType",
    "name",
    "size",
    "src",
    "layout",
    "onRemove",
    "removeLabel",
  ]);
  const { children, name, onRemove, src } = local;
  const layout = local.layout ?? "chip";
  const inferred = inferChatAttachmentFileKind(local.mimeType, name);
  const mediaType = local.mediaType ?? mediaTypeOf(inferred);
  const kind = isMedia(local.mediaType) ? local.mediaType : inferred;
  const context = { kind, mediaType, name, size: local.size, src, layout };
  const isTile = layout === "card" && !!src && (mediaType === "image" || mediaType === "video");
  const removeLabel = local.removeLabel ?? (name ? `Remove ${name}` : "Remove attachment");

  /** The element of the file, made inside the provider. */
  const body = () => (
    <div
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-layout={layout}
      data-variant={isTile ? "media" : "file"}
      data-media-type={mediaType}
      data-flight-piece={name}
      title={name}
      data-slot="chat-attachment"
      {...rest}
    >
      {children != null ? (
        children
      ) : (
        <>
          <ChatAttachmentPreview />
          <ChatAttachmentInfo />
          {onRemove ? <ChatAttachmentRemove aria-label={removeLabel} onPress={() => onRemove()} /> : null}
        </>
      )}
    </div>
  );
  return (
    <Provider token={ChatAttachmentContext} value={context}>
      {body()}
    </Provider>
  );
};
