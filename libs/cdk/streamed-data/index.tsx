// `@rivetjs/cdk/streamed-data`: a structured answer while it is still being written. Every field is a value of its own that can be shown as
// it grows, and that says when it is finished.
// Spec: docs/design/specs/2026-12-26-ai-parts-design.md ("Streamed data").
//
// - Speaks the patch batches of `tetra-stream` (`fromSSE`, `fromNDJSON`, `streamPatches`), known here by their shape only: nothing of the
//   package is imported, and any other source that yields the same batches will do.
// - Paths are those of `@rivetjs/reactivity/store` (`"steps.0.title"`). A reader runs again when its own field changes, not for every batch.
// - A key with a dot in it cannot be read by path, like in every store; it is there in the object around it.
import { batch, signal, untrack } from "@rivetjs/reactivity";
import { createStore, produce, read, write } from "@rivetjs/reactivity/store";
import type { StorePath, StoreValue } from "@rivetjs/reactivity/store";

export type StreamedPatch =
  | { readonly op: "set"; readonly path: string; readonly value: unknown }
  | { readonly op: "append"; readonly path: string; readonly value: string }
  | { readonly op: "remove"; readonly path: string }
  | { readonly op: "status"; readonly path: string; readonly value: "partial" | "complete" | null };

/** What `tetra-stream` calls a `PatchBatch`. Paths are JSON pointers. */
export interface StreamedBatch {
  /** Counts from 1. */
  readonly sequence: number;
  readonly patches: readonly StreamedPatch[];
  readonly state: "streaming" | "complete" | "error";
  readonly error?: string;
}
/** `idle`: nothing has been asked for. `stopped`: `stop()` was called before the end. What has arrived stays in both `stopped` and `error`. */
export type StreamedState = "idle" | "streaming" | "complete" | "stopped" | "error";

/** What may be there of a value that is still being written. */
export type Arriving<T> = T extends readonly (infer U)[] ? Arriving<U>[] : T extends object ? { [K in keyof T]?: Arriving<T[K]> } : T;

export type StreamedSource = AsyncIterable<StreamedBatch> | Iterable<StreamedBatch>;

export interface StreamedData<T> {
  /** All that has arrived. Runs its reader again for every change anywhere in it: read a path where one field is shown. */
  value(): Arriving<T> | undefined;
  /** One field, `undefined` until it begins. */
  value<P extends StorePath<T>>(path: P): Arriving<StoreValue<T, P>> | undefined;
  /** Whether a field can still change. Without a path: the whole answer. */
  isComplete(path?: StorePath<T>): boolean;
  state(): StreamedState;
  /** Why it broke off. */
  error(): string | undefined;
  /** Number of the last batch, for a server that can go on from there. */
  readonly sequence: number;
  /**
   * Starts over with the batches of `source` and resolves with the state it ended in; it does not throw. A function gets a signal that `stop()`
   * aborts. `continues`: what is there stays, for a source that goes on after `sequence`.
   */
  follow(
    source: StreamedSource | ((signal: AbortSignal) => StreamedSource | Promise<StreamedSource>),
    options?: { continues?: boolean },
  ): Promise<StreamedState>;
  /** One batch by hand, for a transport of your own. */
  apply(batch: StreamedBatch): void;
  stop(): void;
  /** Empty again. */
  reset(): void;
}

/** The same names a store refuses. */
const FORBIDDEN = new Set(["__proto__", "constructor", "prototype"]);
const partsOf = (pointer: string): string[] =>
  pointer === ""
    ? []
    : pointer
        .slice(1)
        .split("/")
        .map((part) => part.replace(/~1/g, "/").replace(/~0/g, "~"));
/** A path as one key of a store: a dot would lead into it. */
const keyOf = (parts: readonly string[]): string => "/" + parts.join("/").replace(/\./g, "~2");

interface Box {
  value?: unknown;
}

function put(box: Box, { op, path, ...patch }: Exclude<StreamedPatch, { op: "status" }> & { value?: unknown }): void {
  const parts = ["value", ...partsOf(path)];
  if (parts.some((part) => FORBIDDEN.has(part))) return;
  const last = parts.pop()!;
  let at = box as Record<string, unknown>;
  for (const part of parts) {
    const next = at[part];
    if (next === null || typeof next !== "object") {
      if (op === "remove") return;
      throw new Error(`Streamed data: nothing at "${path}" to write into`);
    }
    at = next as Record<string, unknown>;
  }
  if (op === "set") at[last] = patch.value;
  else if (op === "append") at[last] = String(at[last] ?? "") + String(patch.value);
  else if (Array.isArray(at)) at.splice(Number(last), 1);
  else delete at[last];
}

/**
 * A structured answer that arrives bit by bit. `initial`: one that is there already, complete. Call it where a signal may be created.
 */
export function streamedData<T>(initial?: T): StreamedData<T> {
  const data = createStore<Box>({ value: initial });
  const status = createStore<Record<string, "partial" | "complete">>({});
  const state = signal<StreamedState>(initial === undefined ? "idle" : "complete");
  const error = signal<string | undefined>(undefined);
  let sequence = 0;
  let running: AbortController | undefined;

  const clear = (): void =>
    batch(() => {
      sequence = 0;
      write(data, { value: undefined });
      write(status, {});
      error.set(undefined);
    });
  const fail = (reason: unknown): void =>
    batch(() => {
      error.set(reason instanceof Error ? reason.message : String(reason));
      state.set("error");
    });
  const apply = (next: StreamedBatch): void => {
    // The same batch again, after a reconnect.
    if (next.sequence <= sequence) return;
    if (next.sequence !== sequence + 1) throw new Error(`Streamed data: batch ${next.sequence} after ${sequence}`);
    batch(() => {
      const isValue = (patch: StreamedPatch): patch is Exclude<StreamedPatch, { op: "status" }> => patch.op !== "status";
      if (next.patches.some(isValue))
        write(
          data,
          produce<Box>((box) => next.patches.forEach((patch) => isValue(patch) && put(box, patch))),
        );
      for (const patch of next.patches) {
        if (patch.op === "status") write(status, keyOf(partsOf(patch.path)) as `${string}`, (patch.value ?? undefined) as never);
      }
      if (next.error !== undefined) error.set(next.error);
      state.set(next.state);
    });
    sequence = next.sequence;
  };
  const stop = (): void => {
    running?.abort();
    running = undefined;
    if (untrack(state) === "streaming") state.set("stopped");
  };

  return {
    value: ((path?: string) => read(data, (path ? `value.${path}` : "value") as "value")) as StreamedData<T>["value"],
    isComplete(path) {
      if (state() === "complete") return true;
      return path !== undefined && read(status, keyOf((path as string).split(".")) as `${string}`) === "complete";
    },
    state: () => state(),
    error: () => error(),
    get sequence() {
      return sequence;
    },
    apply,
    stop,
    reset() {
      stop();
      clear();
      state.set("idle");
    },
    async follow(source, { continues = false } = {}) {
      stop();
      const mine = (running = new AbortController());
      batch(() => {
        if (!continues) clear();
        error.set(undefined);
        state.set("streaming");
      });
      const isMine = (): boolean => running === mine;
      try {
        for await (const next of await (typeof source === "function" ? source(mine.signal) : source)) {
          if (!isMine()) return "stopped";
          apply(next);
          if (next.state !== "streaming") break;
        }
        if (isMine() && untrack(state) === "streaming") fail("The answer was cut off");
      } catch (reason) {
        if (isMine()) fail(reason);
      }
      if (!isMine()) return "stopped";
      running = undefined;
      return untrack(state);
    },
  };
}
