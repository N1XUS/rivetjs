import { createContext } from "@rivetjs/reactivity";

/** A page with a link, or a document that has none. */
export type ChatSourceType = "url" | "document";

/** What one source tells its parts. Plain data, read once. */
interface ChatSourceContextValue {
  /** Address of the page, missing for a document. */
  href?: string;
  /** The title that the app gave to it. */
  title?: string;
  /** Host of the address without `www.`. */
  domain?: string;
  /** A few words about it, for the card. */
  description?: string;
  /** Address of the small icon of the page. */
  faviconUrl?: string;
  /** Whether it is a page or a document. */
  sourceType?: ChatSourceType;
}

export const ChatSourceContext = createContext<ChatSourceContextValue>({});

/** A source as data: the props of `ChatSource`. */
export interface ChatSourceData {
  /** Address of the page, left out for a document. */
  href?: string;
  /** What the source is called. @default the domain of `href` */
  title?: string;
  /** A few words about it, shown in the card. */
  description?: string;
  /** Address of the small icon of the page. */
  faviconUrl?: string;
}

/** What a list of sources shares with its parts. */
interface ChatSourcesContextValue {
  /** The sources as data, live while an answer grows. */
  sources: () => readonly ChatSourceData[];
  /** The words on the line that opens the list. */
  label: () => string;
}

export const ChatSourcesContext = createContext<ChatSourcesContextValue | undefined>(undefined);

export const NO_SOURCES: readonly ChatSourceData[] = [];
