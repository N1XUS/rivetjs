import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import { chatSourceVariants } from "../../../styles/src/components/chat-source/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { ChatSourcesContext, NO_SOURCES } from "./context.ts";
import type { ChatSourceData } from "./context.ts";
import { domainOf, initialOf } from "./site.ts";
import { ChatSourceRoot } from "./source.tsx";

const SLOTS = chatSourceVariants();

/** Draws one of the sources, with its place in the list. */
type DrawSource = (source: ChatSourceData, index: number) => Content;

/** Props of the list of pills. */
export interface ChatSourcesListProps extends ElementProps<"div"> {
  /** Your own pills, or a function that draws one of `sources`. @default a ChatSource for each of `sources` */
  children?: Content | DrawSource;
}

/** The usual look of a source in the list. */
const drawPill = (source: ChatSourceData): Content => <ChatSourceRoot {...source} />;

/** Finds what draws a source. Nothing when the app wrote its pills by hand. */
const drawerOf = (children: ChatSourcesListProps["children"]): DrawSource | undefined => {
  if (children === undefined) return drawPill;
  const isDrawer = typeof children === "function" && !isSlot(children);
  return isDrawer ? (children as DrawSource) : undefined;
};

/** The pills of all sources, one after the other. */
export const ChatSourcesList = (props: ChatSourcesListProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const context = useContext(ChatSourcesContext);
  const draw = drawerOf(local.children);
  return (
    <div class={composeSlotClassName(SLOTS.list, local.class)} data-slot="chat-sources-list" {...rest}>
      {draw && context
        ? context.sources().map((source, index) => draw(source, index))
        : (local.children as Content)}
    </div>
  );
};

/** Props of the small stack of icons. */
export interface ChatSourcesFaviconsProps {
  /** Sources to stack (`faviconUrl` image, else the first letter). @default `sources` of `ChatSources` */
  sources?: readonly ChatSourceData[];
  /** The most icons that are shown. @default 4 */
  max?: number;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The icons of the first sources, stacked in the line. */
export const ChatSourcesFavicons = (props: ChatSourcesFaviconsProps): JSX.Element => {
  const [local] = splitLive(props, ["sources", "max", "class"]);
  const context = useContext(ChatSourcesContext);
  // Read in the binding (not once in the body): a streamed `sources` list keeps the stack current.
  return (
    <span
      class={composeSlotClassName(SLOTS.favicons, local.class)}
      aria-hidden="true"
      data-slot="chat-sources-favicons"
    >
      {(local.sources ?? context?.sources() ?? NO_SOURCES)
        .slice(0, local.max ?? 4)
        .map((source) =>
          source.faviconUrl ? (
            <img
              class={SLOTS.favicon()}
              src={source.faviconUrl}
              alt=""
              width={20}
              height={20}
              loading="lazy"
            />
          ) : (
            <span class={`${SLOTS.favicon()} ${SLOTS.iconFallback()}`}>
              {initialOf(source.title ?? domainOf(source.href))}
            </span>
          ),
        )}
    </span>
  );
};
