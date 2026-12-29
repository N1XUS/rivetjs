import { activeWordAt, AudioPlayerContext, createTranscript } from "@rivetjs/cdk/audio-player";
import { formatDuration } from "@rivetjs/cdk/voice";
import { computed, createContext, effect, untrack, useContext } from "@rivetjs/reactivity";
import { bindRef, clientEffect, For, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import { createId } from "@rivetjs/runtime/id";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import { transcriptVariants } from "../../../styles/src/components/transcript/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = transcriptVariants();

/** Where the page starts, so that the words said by then are marked in the first picture. */
interface TranscriptContextValue {
  /** The time in seconds that the page starts with. -1: at the start, nothing is said yet. */
  time: number;
  /** Start of the word that is said at that time, when the words are data. */
  active: number | undefined;
}

const TranscriptContext = createContext<TranscriptContextValue | null>(null);

/** Keys a focused word handles (held while its code loads). */
const KEYS = "ArrowLeft ArrowRight ArrowUp ArrowDown Home End Enter Space";

/** One word of the recording: what was said, when, and by whom. */
interface TranscriptWordData {
  /** The word with its punctuation. */
  text: string;
  /** Seconds from the start of the recording. */
  start: number;
  /** Where the word ends, in seconds from the start of the recording. */
  end?: number;
  /** Who speaks. A new name starts a new turn. */
  speaker?: string;
}

/** What one person says until somebody else speaks. */
interface TranscriptTurnData {
  /** The name of the person who speaks, if the words carry one. */
  speaker?: string;
  /** Start of its first word, in seconds. */
  start: number;
  /** The words of this turn, in the order they are said. */
  words: readonly TranscriptWordData[];
}

/** The words that only screen readers say, for another language. */
interface TranscriptLabels {
  /** Names the transcript as a whole. @default "Transcript" */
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

/** Props of the transcript as a whole. */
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
  /** Replaces our English words, all of them or some. */
  labels?: Partial<TranscriptLabels>;
  /**
   * Names the transcript for screen readers, when a page has several of them.
   *
   * @default `labels.transcript`
   */
  "aria-label"?: string;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** With `words`: a function that draws one turn, usually `<Transcript.Turn turn={turn()}>`. Without them: your turns and words. */
  children?: Content | ((turn: () => TranscriptTurnData) => Content);
}

/** What was said, word by word. The words light up with the playback, and a press on one plays from there. */
const TranscriptRoot = (props: TranscriptRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "words",
    "currentTime",
    "onSeek",
    "autoScroll",
    "labels",
    "aria-label",
    "class",
    "children",
    "onClick",
    "onKeyDown",
    "ref",
  ]);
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
  /** Whether the recording is past its start, from when on words not said yet turn quiet. */
  const isStarted = () =>
    local.currentTime === undefined
      ? player !== undefined && (player.status() !== "idle" || player.seconds() > 0)
      : local.currentTime > 0;
  const startTime = untrack(() => local.currentTime) || -1;

  clientEffect(
    () => {
      const element = box();
      if (!element) return;
      const disconnect = transcript.connect(element);
      /** Marks the words said by this time. At the very start nothing has been said. */
      const show = (time: number) => transcript.show(time > 0 ? time : -1);
      const isOwnTime = untrack(() => local.currentTime !== undefined);
      const stop =
        isOwnTime || !player ? effect(() => show(local.currentTime ?? 0)) : untrack(() => player.watch(show));
      return () => {
        stop();
        disconnect();
      };
    },
    // The first change of the time starts this part. A transcript that begins in the middle finds its word at once.
    { when: startTime > 0 ? "visible" : "interaction" },
  );

  const start: TranscriptContextValue = {
    time: startTime,
    active: untrack(() => local.words?.[activeWordAt(local.words, startTime)]?.start),
  };
  const turns = computed((): readonly Turn[] => turnsOf(local.words ?? []));
  const drawTurn = isDrawing(local.children) ? local.children : undefined;

  /** The markup, in a function because the parts in it read the context. */
  const body = () => (
    <div
      {...rest}
      ref={(element) => {
        bindRef(element, box as never);
        bindRef(element, local.ref as never);
      }}
      role="group"
      tabIndex={0}
      aria-describedby={canSeek ? hintId : undefined}
      aria-label={local["aria-label"] ?? local.labels?.transcript ?? LABELS.transcript}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-interactive={canSeek ? "true" : undefined}
      data-rk={canSeek ? KEYS : undefined}
      data-slot="transcript"
      data-started={isStarted() ? "true" : undefined}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) transcript.onClick(event);
      }}
      onKeyDown={(event) => {
        if (appFirst(local.onKeyDown, event)) transcript.onKeyDown(event);
      }}
      onFocusIn={(event) => transcript.onFocusIn(event)}
      onFocusOut={(event) => transcript.onFocusOut(event)}
    >
      {local.words ? (
        // By place, not by entry: a row of the server whose entry is another object by now would be made again.
        <For each={() => turns().map((turn) => turn.index)} by={(index: number) => index}>
          {(index: () => number) => {
            const turn = kept(() => turns().find((one) => one.index === untrack(index)));
            return drawTurn ? drawTurn(turn) : <TranscriptTurn turn={turn()} />;
          }}
        </For>
      ) : (
        (local.children as Content)
      )}
      {canSeek ? (
        <span id={hintId} class={SLOTS.hint()}>
          {local.labels?.hint ?? LABELS.hint}
        </span>
      ) : null}
    </div>
  );
  return (
    <Provider token={TranscriptContext} value={start}>
      {body()}
    </Provider>
  );
};

/** A turn with the place of its first word in `words`. */
interface Turn extends TranscriptTurnData {
  /** The place of its first word in `words`, which stays while more words are added. */
  index: number;
  /** The words of this turn, to which the next ones of the same person are added. */
  words: TranscriptWordData[];
}

/** Groups the words into turns: a new one begins when somebody else speaks. */
const turnsOf = (list: readonly TranscriptWordData[]): Turn[] => {
  const turns: Turn[] = [];
  for (let i = 0; i < list.length; i++) {
    const word = list[i]!;
    const last = turns[turns.length - 1];
    // A word without a speaker belongs to whoever speaks.
    if (last && (word.speaker === undefined || word.speaker === last.speaker)) last.words.push(word);
    else turns.push({ index: i, speaker: word.speaker, start: word.start, words: [word] });
  }
  return turns;
};

/** Keeps an entry that is gone readable until its row leaves. */
function kept<T>(read: () => T | undefined): () => T {
  let last: T | undefined;
  return () => (last = read() ?? last)!;
}

/** Whether the children are a function that draws one entry, and not markup. */
function isDrawing<T>(
  children: Content | ((item: () => T) => Content),
): children is (item: () => T) => Content {
  return typeof children === "function" && !isSlot(children);
}

/** Props of what one person says until somebody else speaks. */
interface TranscriptTurnProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /** The entry of the loop: its speaker and its words. */
  turn?: TranscriptTurnData;
  /** Above the words: a name, or a picture, a name and a time. @default the speaker of `turn` */
  speaker?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** With `turn`: a function that draws one word, usually `<Transcript.Word word={word()}>`. Without it: your words. */
  children?: Content | ((word: () => TranscriptWordData) => Content);
}

/** What one person says until somebody else speaks: a name, and the words under it. */
const TranscriptTurn = (props: TranscriptTurnProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["turn", "speaker", "class", "children"]);
  /** What stands above the words: the content of the app, otherwise the name in `turn`. */
  const speaker = (): Content => local.speaker ?? local.turn?.speaker;
  /** Whether anything stands above the words. */
  const hasSpeaker = (): boolean => speaker() != null;
  /** The words of this turn, when they are data. */
  const words = (): readonly TranscriptWordData[] => local.turn?.words ?? [];
  const drawWord = isDrawing(local.children) ? local.children : undefined;
  const hasWords = drawWord !== undefined || (local.turn !== undefined && local.children === undefined);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.turn, local.class)} data-slot="transcript-turn">
      {hasSpeaker() ? (
        <div class={SLOTS.speaker()} data-slot="transcript-speaker">
          {speaker()}
        </div>
      ) : null}
      <p class={SLOTS.text()} data-slot="transcript-text">
        {hasWords ? (
          <For each={() => words().map((_, index) => index)} by={(index: number) => index}>
            {(index: () => number) => {
              const word = kept(() => words()[untrack(index)]);
              return <>{drawWord ? drawWord(word) : <TranscriptWord word={word()} />} </>;
            }}
          </For>
        ) : (
          (local.children as Content)
        )}
      </p>
    </div>
  );
};

/** Props of one word and its place in the recording. */
interface TranscriptWordProps extends Omit<JSX.IntrinsicElements["span"], "class" | "children"> {
  /** The entry of the loop: its text and its times. */
  word?: TranscriptWordData;
  /** Seconds from the start of the recording. @default the start of `word` */
  start?: number;
  /** Where the word ends. With it a transcript that begins in the middle marks a word you wrote yourself in the first picture too. */
  end?: number;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What is shown for the word. A link or a button in it keeps its click and its keys. @default the text of `word` */
  children?: Content;
}

/** One word. It lights up while it is said, and a press on it plays from there. */
const TranscriptWord = (props: TranscriptWordProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["word", "start", "end", "class", "children"]);
  const first = useContext(TranscriptContext);
  /** When the word begins, in seconds from the start of the recording. */
  const start = (): number => local.start ?? local.word?.start ?? 0;
  // What the first picture shows. After that the marks belong to the cdk.
  const { isActive, isSpoken } = untrack(() => {
    const [time, from, to] = [first?.time ?? -1, start(), local.end ?? local.word?.end];
    return {
      isSpoken: from <= time,
      isActive:
        from <= time && (first?.active === undefined ? to !== undefined && time < to : from === first.active),
    };
  });
  return (
    <span
      {...rest}
      class={composeSlotClassName(SLOTS.word, local.class)}
      data-active={isActive ? "" : undefined}
      data-slot="transcript-word"
      data-spoken={isSpoken ? "" : undefined}
      data-start={String(start())}
      data-word=""
    >
      {local.children ?? local.word?.text}
    </span>
  );
};

export { TranscriptRoot, TranscriptTurn, TranscriptWord };
export type {
  TranscriptLabels,
  TranscriptRootProps,
  TranscriptTurnData,
  TranscriptTurnProps,
  TranscriptWordData,
  TranscriptWordProps,
};
