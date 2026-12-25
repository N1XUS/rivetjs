// Transcript: what was said, word by word. Spec: docs/design/specs/2026-12-23-voice-components-design.md.
// - Words are plain text for reading and for search engines; the server renders all of them. Timing, scrolling and keys:
//   `createTranscript` of `@rivetjs/cdk/audio-player`. Marks move as attributes on the words that change, not as signals.
// - Inside an `AudioPlayer` it follows and seeks that player. Anywhere else pass `currentTime` and `onSeek`.
import { activeWordAt, AudioPlayerContext, createTranscript } from "@rivetjs/cdk/audio-player";
import { formatDuration } from "@rivetjs/cdk/voice";
import { createContext, effect, untrack, useContext } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import { createId } from "@rivetjs/runtime/id";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { transcriptVariants } from "../../../styles/src/components/transcript/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = transcriptVariants();

/** Time the page starts with, so the first words are marked in the HTML. -1: at the start. */
const StartContext = createContext(-1);

/** Keys a focused word handles (held while its code loads). */
const KEYS = "ArrowLeft ArrowRight ArrowUp ArrowDown Home End Enter Space";

interface TranscriptWordData {
  /** The word with its punctuation. */
  text: string;
  /** Seconds from the start of the recording. */
  start: number;
  end?: number;
  /** Who speaks. A new name starts a new turn. */
  speaker?: string;
}

interface TranscriptLabels {
  /** Name of the transcript. */
  transcript: string;
  /** What pressing a word does; gets the time as text ("0:12"). */
  playFrom: (time: string) => string;
  /** Keyboard help for screen readers. */
  hint: string;
}

const LABELS: TranscriptLabels = {
  transcript: "Transcript",
  playFrom: (time) => `Play from ${time}`,
  hint: "Use the arrow keys to move between words and Enter to play from a word.",
};

/* -------------------------------------------------------------------------------------------------
 * Transcript Root
 * -----------------------------------------------------------------------------------------------*/
interface TranscriptRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /** Words in order. Turns are made from `speaker`. Leave it out to write `Transcript.Turn` and `Transcript.Word` yourself. */
  words?: readonly TranscriptWordData[];
  /** Current time in seconds. Not needed inside an `AudioPlayer`. */
  currentTime?: number;
  /** A word was chosen, with its start in seconds. Not needed inside an `AudioPlayer`. */
  onSeek?: (time: number) => void;
  /**
   * Scrolls the transcript (never the page) to the spoken word when the transcript has a limited height. Stops while the
   * reader looks elsewhere and goes on once the spoken word is in view again.
   *
   * @default true
   */
  autoScroll?: boolean;
  /** Replaces the built-in English texts. */
  labels?: Partial<TranscriptLabels>;
  /** Name for assistive technology. @default `labels.transcript` */
  "aria-label"?: string;
  class?: string;
  children?: Content;
}

const TranscriptRoot = (props: TranscriptRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["words", "currentTime", "onSeek", "autoScroll", "labels", "aria-label", "class", "children"]);
  const player = useContext(AudioPlayerContext);
  const box = createRef<HTMLDivElement>();
  const hintId = createId();
  const canSeek = untrack(() => local.onSeek !== undefined) || player !== undefined;
  const transcript = createTranscript({
    onSeek: canSeek
      ? (time) => {
          if (local.onSeek) local.onSeek(time);
          else player?.seek(time);
        }
      : undefined,
    autoScroll: () => local.autoScroll !== false,
    describe: (time) => (local.labels?.playFrom ?? LABELS.playFrom)(formatDuration(time)),
  });
  const isStarted = () =>
    local.currentTime === undefined ? player !== undefined && (player.status() !== "idle" || player.seconds() > 0) : local.currentTime > 0;
  const startTime = untrack(() => local.currentTime) || -1;

  clientEffect(
    () => {
      const element = box();
      if (!element) return;
      const disconnect = transcript.connect(element);
      // At the very start nothing has been said.
      const show = (time: number) => transcript.show(time > 0 ? time : -1);
      const isOwnTime = untrack(() => local.currentTime !== undefined);
      const stop = isOwnTime || !player ? effect(() => show(local.currentTime ?? 0)) : untrack(() => player.watch(show));
      return () => {
        stop();
        disconnect();
      };
    },
    // `data-started` reads the time and the player, so the first change starts this part. A transcript that begins in the
    // middle finds its word right away.
    { when: startTime > 0 ? "visible" : "interaction" },
  );

  const body = () => (
    <div
      {...rest}
      ref={box}
      role="group"
      tabIndex={0}
      aria-describedby={canSeek ? hintId : undefined}
      aria-label={local["aria-label"] ?? local.labels?.transcript ?? LABELS.transcript}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-interactive={canSeek ? "true" : undefined}
      data-rk={canSeek ? KEYS : undefined}
      data-slot="transcript"
      data-started={isStarted() ? "true" : undefined}
      onClick={(event) => transcript.onClick(event)}
      onKeyDown={(event) => transcript.onKeyDown(event)}
      onFocusIn={(event) => transcript.onFocusIn(event)}
      onFocusOut={(event) => transcript.onFocusOut(event)}
    >
      {local.words
        ? turnsOf(local.words, startTime).map((turn) => (
            <TranscriptTurn speaker={turn.speaker}>
              {turn.words.map((word) => [
                <span
                  class="transcript__word"
                  data-active={word.isActive ? "" : undefined}
                  data-slot="transcript-word"
                  data-spoken={word.start <= startTime ? "" : undefined}
                  data-start={String(word.start)}
                  data-word=""
                >
                  {word.text}
                </span>,
                " ",
              ])}
            </TranscriptTurn>
          ))
        : local.children}
      {canSeek ? (
        <span id={hintId} class={SLOTS.hint()}>
          {local.labels?.hint ?? LABELS.hint}
        </span>
      ) : null}
    </div>
  );
  return (
    <Provider token={StartContext} value={startTime}>
      {body()}
    </Provider>
  );
};

interface Turn {
  speaker: string | undefined;
  words: (TranscriptWordData & { isActive: boolean })[];
}

const turnsOf = (list: readonly TranscriptWordData[], time: number): Turn[] => {
  const turns: Turn[] = [];
  const active = activeWordAt(list, time);
  for (let i = 0; i < list.length; i++) {
    const word = { ...list[i]!, isActive: i === active };
    const last = turns[turns.length - 1];
    // A word without a speaker belongs to whoever speaks.
    if (last && (word.speaker === undefined || word.speaker === last.speaker)) last.words.push(word);
    else turns.push({ speaker: word.speaker, words: [word] });
  }
  return turns;
};

/* -------------------------------------------------------------------------------------------------
 * Transcript Turn
 * -----------------------------------------------------------------------------------------------*/
interface TranscriptTurnProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /** Name above the words. */
  speaker?: Content;
  class?: string;
  children?: Content;
}

const TranscriptTurn = (props: TranscriptTurnProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["speaker", "class", "children"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.turn, local.class)} data-slot="transcript-turn">
      {local.speaker == null ? null : (
        <p class={SLOTS.speaker()} data-slot="transcript-speaker">
          {local.speaker}
        </p>
      )}
      <p class={SLOTS.text()} data-slot="transcript-text">
        {local.children}
      </p>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Transcript Word
 * -----------------------------------------------------------------------------------------------*/
interface TranscriptWordProps extends Omit<JSX.IntrinsicElements["span"], "class" | "children"> {
  /** Seconds from the start of the recording. */
  start: number;
  class?: string;
  children?: Content;
}

const TranscriptWord = (props: TranscriptWordProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["start", "class", "children"]);
  const startTime = useContext(StartContext);
  return (
    <span
      {...rest}
      class={composeSlotClassName(SLOTS.word, local.class)}
      data-slot="transcript-word"
      data-spoken={untrack(() => local.start) <= startTime ? "" : undefined}
      data-start={String(local.start)}
      data-word=""
    >
      {local.children}
    </span>
  );
};

export { TranscriptRoot, TranscriptTurn, TranscriptWord };
export type { TranscriptLabels, TranscriptRootProps, TranscriptTurnProps, TranscriptWordData, TranscriptWordProps };
