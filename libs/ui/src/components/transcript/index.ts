import { TranscriptRoot, TranscriptTurn, TranscriptWord } from "./transcript.tsx";
import type { TranscriptRootProps, TranscriptTurnProps, TranscriptWordProps } from "./transcript.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const Transcript = Object.assign(TranscriptRoot, {
  Root: TranscriptRoot,
  Turn: TranscriptTurn,
  Word: TranscriptWord,
});

export type Transcript = {
  Props: TranscriptRootProps;
  RootProps: TranscriptRootProps;
  TurnProps: TranscriptTurnProps;
  WordProps: TranscriptWordProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { TranscriptRoot, TranscriptTurn, TranscriptWord } from "./transcript.tsx";
export type {
  TranscriptLabels,
  TranscriptRootProps,
  TranscriptRootProps as TranscriptProps,
  TranscriptTurnProps,
  TranscriptWordData,
  TranscriptWordProps,
} from "./transcript.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { transcriptVariants } from "../../../styles/src/components/transcript/index.ts";

export type { TranscriptVariants } from "../../../styles/src/components/transcript/index.ts";
