import { StreamingTextRoot } from "./streaming-text.tsx";
import type { StreamingTextProps } from "./streaming-text.tsx";

/** Text that arrives in bursts and is written letter by letter, where each letter will stay. */
export const StreamingText = Object.assign(StreamingTextRoot, { Root: StreamingTextRoot });
/** The props of the component by name, such as `StreamingText["RootProps"]`. */
export type StreamingText = { Props: StreamingTextProps; RootProps: StreamingTextProps };
export { StreamingTextRoot };
export type { StreamingTextProps, StreamingTextProps as StreamingTextRootProps };
export { streamingTextVariants } from "../../../styles/src/components/streaming-text/index.ts";
export type { StreamingTextVariants } from "../../../styles/src/components/streaming-text/index.ts";
