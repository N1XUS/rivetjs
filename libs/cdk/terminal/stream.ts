import type { Signal } from "@rivetjs/reactivity";

import { writeOutput } from "./output.ts";
import type { TerminalLimits, TerminalOutput } from "./types.ts";

/** Milliseconds between two writes: as often as a screen can show them. */
const PACE = 16;
/** Letters that are written at once, however little time has passed. */
const MOST_WAITING = 200_000;

/** How `streamOutput` reads: how much it keeps, and when it stops. */
export interface StreamOutputOptions extends TerminalLimits {
  /** Stops reading. The promise resolves with what is there. */
  signal?: AbortSignal;
}

/** Where the output comes from, as text or as UTF-8 bytes. */
type OutputSource = AsyncIterable<string | Uint8Array> | ReadableStream<string | Uint8Array>;

/**
 * Writes everything `source` sends into `target`: a `fetch` body, a `ReadableStream`, an async iterable of strings or
 * UTF-8 bytes. However fast it comes, `target` changes no more than once per picture.
 */
export async function streamOutput(
  target: Signal<TerminalOutput>,
  source: OutputSource,
  options: StreamOutputOptions = {},
): Promise<TerminalOutput> {
  let waiting = "";
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last = -PACE;
  /** Writes everything that has come since the last time. */
  const flush = (): void => {
    clearTimeout(timer);
    timer = undefined;
    if (!waiting) return;
    last = performance.now();
    const chunk = waiting;
    waiting = "";
    target.set(writeOutput(target(), chunk, options));
  };
  try {
    for await (const chunk of chunksOf(source, options.signal)) {
      waiting += chunk;
      if (waiting.length > MOST_WAITING) flush();
      timer ??= setTimeout(flush, Math.max(0, PACE - (performance.now() - last)));
    }
  } finally {
    flush();
  }
  return target();
}

/** Goes over a source piece by piece, until it ends or somebody stops it. */
async function* chunksOf(source: OutputSource, signal: AbortSignal | undefined): AsyncGenerator<string> {
  const decoder = new TextDecoder();
  /** Turns bytes into text; a letter cut in two waits for its other half. */
  const textOf = (chunk: string | Uint8Array): string =>
    typeof chunk === "string" ? chunk : decoder.decode(chunk, { stream: true });
  if (!("getReader" in source)) {
    for await (const chunk of source) {
      if (signal?.aborted) return;
      yield textOf(chunk);
    }
    yield decoder.decode();
    return;
  }

  // Safari cannot go over a stream with `for await`.
  const reader = source.getReader();
  /** Tells the source that nobody reads any more. */
  const stop = (): void => void reader.cancel().catch(() => {});
  signal?.addEventListener("abort", stop, { once: true });
  let isOver = false;
  try {
    while (!signal?.aborted) {
      const { value, done } = await reader.read();
      if ((isOver = done)) break;
      yield textOf(value!);
    }
    // A letter that never got its other half is shown as `U+FFFD`, not left out.
    if (isOver) yield decoder.decode();
  } finally {
    signal?.removeEventListener("abort", stop);
    if (!isOver) stop();
    reader.releaseLock();
  }
}
