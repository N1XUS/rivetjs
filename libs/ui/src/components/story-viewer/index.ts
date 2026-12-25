import { StoryViewerRoot, StoryViewerTrigger } from "./story-viewer.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const StoryViewer = Object.assign(StoryViewerRoot, {
  Root: StoryViewerRoot,
  Trigger: StoryViewerTrigger,
});

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { StoryViewerRoot, StoryViewerTrigger } from "./story-viewer.tsx";

export type { Story, StoryItem, StoryItemState, StoryViewerRootProps, StoryViewerTriggerProps } from "./story-viewer.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { storyViewerVariants } from "../../../styles/src/components/story-viewer/index.ts";

export type { StoryViewerVariants } from "../../../styles/src/components/story-viewer/index.ts";
