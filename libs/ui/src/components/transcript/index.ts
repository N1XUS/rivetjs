import { TranscriptRoot, TranscriptTurn, TranscriptWord } from "./transcript.tsx";
import type { TranscriptRootProps, TranscriptTurnProps, TranscriptWordProps } from "./transcript.tsx";

/** What was said, word by word. The words light up with the playback, and a press on one plays from there. */
export const Transcript = Object.assign(TranscriptRoot, {
  Root: TranscriptRoot,
  Turn: TranscriptTurn,
  Word: TranscriptWord,
});

/** The props of all parts by name, such as `Transcript["WordProps"]`. */
export type Transcript = {
  Props: TranscriptRootProps;
  RootProps: TranscriptRootProps;
  TurnProps: TranscriptTurnProps;
  WordProps: TranscriptWordProps;
};

export { TranscriptRoot, TranscriptTurn, TranscriptWord } from "./transcript.tsx";
export type {
  TranscriptLabels,
  TranscriptRootProps,
  TranscriptRootProps as TranscriptProps,
  TranscriptTurnData,
  TranscriptTurnProps,
  TranscriptWordData,
  TranscriptWordProps,
} from "./transcript.tsx";

export { transcriptVariants } from "../../../styles/src/components/transcript/index.ts";

export type { TranscriptVariants } from "../../../styles/src/components/transcript/index.ts";
