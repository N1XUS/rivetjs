import { StoryViewerCaption, StoryViewerFooter } from "./caption.tsx";
import { StoryViewerClose, StoryViewerControls, StoryViewerPause } from "./controls.tsx";
import { StoryViewerBars, StoryViewerHeader, StoryViewerWho } from "./header.tsx";
import { StoryViewerRoot } from "./root.tsx";
import { StoryViewerFace, StoryViewerTrigger } from "./trigger.tsx";

/** Stories that open out of the face that was pressed and go back into it. */
export const StoryViewer = Object.assign(StoryViewerRoot, {
  Root: StoryViewerRoot,
  Trigger: StoryViewerTrigger,
  Face: StoryViewerFace,
  Header: StoryViewerHeader,
  Bars: StoryViewerBars,
  Who: StoryViewerWho,
  Caption: StoryViewerCaption,
  Footer: StoryViewerFooter,
  Controls: StoryViewerControls,
  Pause: StoryViewerPause,
  Close: StoryViewerClose,
});

export { storyViewerVariants } from "../../../styles/src/components/story-viewer/index.ts";
export type { StoryViewerVariants } from "../../../styles/src/components/story-viewer/index.ts";
export * from "./caption.tsx";
export { useStoryViewer } from "./context.ts";
export type { StoryPageState, StoryViewerState } from "./context.ts";
export * from "./controls.tsx";
export * from "./header.tsx";
export type { StoryViewerLabels } from "./labels.ts";
export * from "./root.tsx";
export * from "./trigger.tsx";
export type { Story, StoryItem } from "./types.ts";
