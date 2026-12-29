// The bars of a recording nobody has analyzed yet: loads the file, reads its loudness and length, and remembers the result.
import { signal, untrack } from "@rivetjs/reactivity";
import { getAudioShape, type AudioShape } from "./peaks.ts";

/** Enough for the widest waveform; fewer bars are averages of these. */
const PARTS = 96;
/** Decoding a file takes many times its size in memory. About 20 minutes of speech at 128 kbit/s. */
const MOST_BYTES = 20 * 1024 * 1024;
/** Files that are loaded at the same time: a chat may show a dozen. */
const AT_ONCE = 2;
/** Recordings that are remembered. The oldest one goes first. */
const MOST_KEPT = 200;

/** A file whose length nobody told may take this long, in milliseconds. */
const LONGEST_UNSIZED = 60_000;

export type AudioShapeStatus = "idle" | "loading" | "ready" | "failed";

export interface AudioShapeOptions {
  /** Address of the file, or the file itself. Tracked. */
  source: () => string | Blob | undefined;
  /** For a file from another origin: whether the request carries cookies, as on the `<audio>` element. */
  crossOrigin?: () => "anonymous" | "use-credentials" | undefined;
  /** A larger file is left alone. @default 20971520 (20 MB) */
  maxBytes?: number;
}

export interface AudioShapeReader {
  /** Loudness and length, once they are known. */
  shape(): AudioShape | undefined;
  status(): AudioShapeStatus;
  /** Starts reading. Call it in a client effect: it follows `source` and returns what stops it. */
  load(): () => void;
}

/** One file that is read for everybody who shows it. */
interface Reading {
  shape: Promise<AudioShape>;
  readers: number;
  isDone: boolean;
  stop: AbortController;
}

const byUrl = new Map<string, Reading>();
const byFile = new WeakMap<Blob, Reading>();
const waiting: (() => void)[] = [];
let running = 0;

/** Runs when a place is free, or never when it was stopped before. */
async function inTurn<T>(stop: AbortSignal, run: () => Promise<T>): Promise<T> {
  if (running >= AT_ONCE)
    await new Promise<void>((resolve, reject) => {
      waiting.push(resolve);
      stop.addEventListener("abort", () => {
        const at = waiting.indexOf(resolve);
        // Not there any more: it has a place and gives it back below.
        if (at < 0) return;
        waiting.splice(at, 1);
        reject(stop.reason);
      });
    });
  else running++;
  try {
    stop.throwIfAborted();
    return await run();
  } finally {
    // The place goes straight to the next one, so nobody can slip in between.
    const next = waiting.shift();
    if (next) next();
    else running--;
  }
}

const savesData = (): boolean => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
const TOO_LARGE = "The audio is too large to analyze";

/** Counts while it loads: a server need not say how long a file is, and a radio station never ends. */
async function download(url: string, credentials: RequestCredentials, maxBytes: number, stop: AbortController): Promise<Blob> {
  const response = await fetch(url, { credentials, signal: stop.signal });
  const length = Number(response.headers.get("content-length"));
  if (!response.ok || length > maxBytes) {
    void response.body?.cancel();
    throw new Error(response.ok ? TOO_LARGE : `Could not load the audio: ${response.status}`);
  }
  if (!response.body) return response.blob();
  const timer = length ? undefined : setTimeout(() => stop.abort(new Error("The audio has no end")), LONGEST_UNSIZED);
  const reader = response.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return new Blob(chunks);
      size += value.length;
      if (size > maxBytes) {
        void reader.cancel();
        throw new Error(TOO_LARGE);
      }
      chunks.push(value);
    }
  } finally {
    clearTimeout(timer);
  }
}

async function read(source: string | Blob, credentials: RequestCredentials, maxBytes: number, stop: AbortController): Promise<AudioShape> {
  if (typeof source === "string" && savesData()) throw new Error("The person asked to save data");
  const file = typeof source === "string" ? await download(source, credentials, maxBytes, stop) : source;
  if (file.size > maxBytes) throw new Error(TOO_LARGE);
  return getAudioShape(file, PARTS);
}

function readingOf(source: string | Blob, credentials: RequestCredentials, maxBytes: number): Reading {
  const known = typeof source === "string" ? byUrl.get(source) : byFile.get(source);
  if (known) return known;
  const stop = new AbortController();
  const next: Reading = { shape: inTurn(stop.signal, () => read(source, credentials, maxBytes, stop)), readers: 0, isDone: false, stop };
  // A file that failed may work later, and one that was stopped is started again.
  const forget = (): void => {
    if (typeof source !== "string") byFile.delete(source);
    else if (byUrl.get(source) === next) byUrl.delete(source);
  };
  stop.signal.addEventListener("abort", forget);
  next.shape.then(() => (next.isDone = true), forget);
  if (typeof source === "string") {
    byUrl.set(source, next);
    if (byUrl.size > MOST_KEPT) byUrl.delete(byUrl.keys().next().value!);
  } else byFile.set(source, next);
  return next;
}

/** Nobody shows it any more: the rest is not loaded. A moment later, because a list that is drawn again asks for it at once. */
const leave = (reading: Reading): void => {
  reading.readers--;
  setTimeout(() => {
    if (!reading.readers && !reading.isDone) reading.stop.abort();
  });
};

/**
 * Bars and length of a recording, read in the browser from the file itself. Nothing is loaded before `load()`. The same file is
 * read once per page, however many waveforms show it. Better, when you can: store the result with the file.
 */
export function createAudioShape(options: AudioShapeOptions): AudioShapeReader {
  const shape = signal<AudioShape | undefined>(undefined);
  const status = signal<AudioShapeStatus>("idle");
  return {
    shape,
    status,
    load() {
      const source = options.source();
      let isCurrent = true;
      let reading: Reading | undefined;
      const settle = (next: AudioShapeStatus, value?: AudioShape): void => {
        if (!isCurrent) return;
        shape.set(value);
        status.set(next);
      };
      if (source === undefined || source === "") settle("idle");
      else {
        settle("loading");
        const credentials = untrack(() => options.crossOrigin?.()) === "use-credentials" ? "include" : "same-origin";
        reading = readingOf(source, credentials, options.maxBytes ?? MOST_BYTES);
        reading.readers++;
        reading.shape.then(
          (value) => settle("ready", value),
          () => settle("failed"),
        );
      }
      return () => {
        if (isCurrent && reading) leave(reading);
        isCurrent = false;
      };
    },
  };
}
