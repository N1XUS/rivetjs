import { DIRECT_BODY, type BodySink, type DirectBody } from "./body.ts";

interface Budget {
  readonly maxBytes: number;
  buffered: number;
}

/** Keep candidate bytes charged until publication, including while hashing. */
export class FillBuffer {
  private readonly budget: Budget;
  private size = 0;
  hasWaiters = false;
  /** Only set when the source closed on the chunk that crossed the limit. */
  completedStream?: () => ReadableStream<Uint8Array>;
  private readonly chunks: Uint8Array[] = [];
  private readonly releases: (() => void)[] = [];

  constructor(budget: Budget) {
    this.budget = budget;
  }

  private fits(bytes: number): boolean {
    return this.size + bytes <= this.budget.maxBytes / 4 && this.budget.buffered + bytes <= this.budget.maxBytes;
  }

  private append(chunk: Uint8Array, done?: () => void): boolean {
    if (!chunk.length) {
      done?.();
      return true;
    }
    if (!this.fits(chunk.length)) return false;
    this.size += chunk.length;
    this.budget.buffered += chunk.length;
    this.chunks.push(chunk);
    if (done) this.releases.push(done);
    return true;
  }

  private clear(): void {
    this.chunks.length = 0;
    for (const done of this.releases) done();
    this.releases.length = 0;
  }

  release(): void {
    this.budget.buffered -= this.size;
    this.size = 0;
    this.clear();
  }

  private collect(): Uint8Array {
    const body = new Uint8Array(this.size);
    let offset = 0;
    for (const chunk of this.chunks) {
      body.set(chunk, offset);
      offset += chunk.length;
    }
    this.clear();
    return body;
  }

  /** A Response is a private handoff to the caller. Only complete bytes can enter the cache. */
  read(response: Response): Promise<Uint8Array | Response> {
    const length = Number(response.headers.get("content-length"));
    if (length > 0 && !this.fits(length)) return Promise.resolve(response);
    const direct = (response as { [DIRECT_BODY]?: DirectBody })[DIRECT_BODY];
    if (!direct || response.body?.locked) return this.readStream(response);
    return new Promise((resolve, reject) => {
      let overflow: BodySink | undefined;
      const attached = direct({
        write: (view, done) => {
          if (!overflow) {
            if (this.append(view, done)) return;
            const relay = directOverflow(response, this.collect());
            overflow = relay.sink;
            resolve(relay.response);
          }
          return overflow.write(view, done);
        },
        end: () => {
          if (overflow) overflow.end();
          else resolve(this.collect());
        },
        error: (error) => {
          if (overflow) overflow.error(error);
          else reject(error);
        },
      });
      if (!attached) resolve(this.readStream(response));
    });
  }

  private async readStream(response: Response): Promise<Uint8Array | Response> {
    const reader = response.body!.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return this.collect();
      if (!(value instanceof Uint8Array)) {
        void reader.cancel().catch(() => {});
        throw new TypeError("Expected a byte stream for a cached page");
      }
      if (this.append(value)) continue;

      // Retain the consumed prefix once, then let downstream reads drive the original source.
      const prefix = this.collect();
      // Check for an already closed reader without waiting for another chunk. A pending or failed
      // stream is never replayable. Each consumer owns its bytes, including when the source uses Buffers.
      if (this.hasWaiters && (await Promise.race([reader.closed, false])) !== false) {
        this.completedStream = () => completedStream(prefix, value);
        return streamed(this.completedStream(), response);
      }
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          if (prefix.length) controller.enqueue(prefix);
          controller.enqueue(value);
        },
        async pull(controller) {
          const next = await reader.read();
          if (next.done) controller.close();
          else controller.enqueue(next.value);
        },
        cancel: (reason) => reader.cancel(reason),
      });
      return streamed(stream, response);
    }
  }
}

/** Copy on demand in bounded pieces. Never concatenate the final chunk with the cached prefix. */
function completedStream(prefix: Uint8Array, tail: Uint8Array): ReadableStream<Uint8Array> {
  let chunk = prefix.length ? prefix : tail;
  let offset = 0;
  return new ReadableStream(
    {
      pull(controller) {
        const end = Math.min(offset + 65536, chunk.length);
        controller.enqueue(new Uint8Array(chunk.subarray(offset, end)));
        offset = end;
        if (end !== chunk.length) return;
        if (chunk === tail) controller.close();
        else {
          chunk = tail;
          offset = 0;
        }
      },
    },
    { highWaterMark: 0 },
  );
}

function streamed(body: ReadableStream<Uint8Array>, source: Response): Response {
  const response = new Response(body, source);
  // A declared length may already be smaller than the bytes we have consumed.
  response.headers.delete("content-length");
  return response;
}

/** A direct sink cannot be detached mid-render. Copy each subsequent slab before returning it to the pool. */
function directOverflow(source: Response, prefix: Uint8Array): { response: Response; sink: BodySink } {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  let pending: Promise<void> | undefined;
  let wake: (() => void) | undefined;
  let cancelled = false;
  function resume() {
    wake?.();
    wake = pending = undefined;
  }
  const stream = new ReadableStream<Uint8Array>({
    start(out) {
      controller = out;
      if (prefix.length) out.enqueue(prefix);
    },
    pull: resume,
    cancel(reason) {
      cancelled = true;
      resume();
      return source.body?.cancel(reason);
    },
  });
  const sink: BodySink = {
    write(view, done) {
      try {
        if (cancelled) throw new Error("Response stream closed");
        controller.enqueue(new Uint8Array(view));
      } finally {
        done();
      }
      if (controller.desiredSize! <= 0) {
        pending ??= new Promise<void>((resolve) => {
          wake = resolve;
        });
        return pending;
      }
    },
    end() {
      if (!cancelled) controller.close();
      resume();
    },
    error(error) {
      if (!cancelled) controller.error(error);
      resume();
    },
  };
  return { response: streamed(stream, source), sink };
}
