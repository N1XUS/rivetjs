import assert from "node:assert/strict";
import { test, vi } from "vitest";
import { DIRECT_BODY, type BodySink } from "../server/body.ts";
import type { AppHandler } from "../server/handler.ts";
import { withRouteRules } from "../server/route-cache.ts";

const origin = "http://local.test";
const html = { "content-type": "text/html" };
const limit = 1024;
const bytes = (n: number, value = 42) => new Uint8Array(n).fill(value);
const cached = (handler: AppHandler) =>
  withRouteRules(
    handler,
    { "/**": { cache: { maxAge: 1, swr: true, cookies: true }, headers: { "x-rule": "yes" } } },
    { policy: () => false, hash: null },
    "",
    { origin, maxBytes: 4 * limit },
  );
const get = (app: AppHandler, path: string, headers?: HeadersInit) => app(new Request(origin + path, { headers }));

function openBody(length?: number) {
  let stream!: ReadableStreamDefaultController<Uint8Array>;
  const cancel = vi.fn();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      stream = controller;
    },
    cancel,
  });
  const headers = new Headers(html);
  if (length !== undefined) headers.set("content-length", String(length));
  return { stream, cancel, response: new Response(body, { headers }) };
}

for (const length of [limit + 1, undefined, 1]) {
  test(`an oversized miss streams before completion and never feeds a waiter (length=${length})`, async () => {
    const { stream, response } = openBody(length);
    let calls = 0;
    const app = cached(async (request) => {
      if (++calls === 1) return response;
      return new Response(request.headers.get("cookie") ?? "next", { headers: html });
    });
    const first = get(app, "/page");
    const waiter = get(app, "/page", { cookie: "session=waiter" });
    stream.enqueue(bytes(1, 1));
    if (length !== limit + 1) stream.enqueue(bytes(limit, 2));
    const answer = await first;
    assert.equal(answer.headers.get("x-rule"), "yes");
    assert.equal(answer.headers.get("cache-control"), "private, no-store");
    assert.equal(answer.headers.has("etag"), false);
    assert.equal(await (await waiter).text(), "session=waiter");
    assert.equal(calls, 2);
    const reader = answer.body!.getReader();
    const head = await reader.read();
    assert.equal(head.value![0], 1);
    if (length === limit + 1) stream.enqueue(bytes(limit, 2));
    stream.close();
    const body = [...head.value!];
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      body.push(...next.value);
    }
    assert.deepEqual(body, [1, ...bytes(limit, 2)]);
    assert.equal(await (await get(app, "/page")).text(), "next");
  }, 3000);
}

test("simultaneous fills share one budget and free it on success and error", async () => {
  const pending = Array.from({ length: 4 }, () => openBody());
  let calls = 0;
  const app = cached(async () => pending[calls++]?.response ?? new Response("small", { headers: html }));
  const fills = pending.map(({ stream }, i) => {
    stream.enqueue(bytes(limit));
    return get(app, "/" + i);
  });
  await new Promise((resolve) => setImmediate(resolve));
  const bypass = await get(app, "/extra");
  assert.equal(bypass.headers.get("cache-control"), "private, no-store");
  assert.equal(await bypass.text(), "small");
  const error = assert.rejects(fills[0]!, /render failed/);
  pending[0]!.stream.error(new Error("render failed"));
  await error;
  assert.equal((await get(app, "/extra")).headers.get("x-rivet-cache"), "MISS");
  for (const { stream } of pending.slice(1)) stream.close();
  for (const fill of fills.slice(1)) assert.equal((await (await fill).arrayBuffer()).byteLength, limit);
  assert.equal((await get(app, "/extra")).headers.get("x-rivet-cache"), "HIT");
}, 3000);

test("cancelling an overflow stream cancels its source", async () => {
  const { stream, response, cancel } = openBody();
  const app = cached(async () => response);
  stream.enqueue(bytes(limit + 1));
  const answer = await get(app, "/cancel");
  await answer.body!.cancel("gone");
  assert.equal(cancel.mock.calls.length, 1);
  assert.equal(cancel.mock.calls[0]![0], "gone");
}, 3000);

test("direct overflow releases pooled slabs before end and preserves their bytes", async () => {
  let sink!: BodySink;
  let attached!: () => void;
  const ready = new Promise<void>((resolve) => {
    attached = resolve;
  });
  const { response } = openBody();
  Object.defineProperty(response, DIRECT_BODY, {
    value: (target: BodySink) => {
      sink = target;
      attached();
      return true;
    },
  });
  const answer = get(
    cached(async () => response),
    "/slabs",
  );
  await ready;
  let released = 0;
  for (let i = 0; i < 3; i++) {
    const chunk = bytes(limit / 2, i);
    sink.write(chunk, () => {
      released++;
      chunk.fill(99);
    });
  }
  assert.equal(released, 3);
  sink.end();
  const result = new Uint8Array(await (await answer).arrayBuffer());
  assert.deepEqual(result, new Uint8Array([...bytes(512, 0), ...bytes(512, 1), ...bytes(512, 2)]));
  assert.equal(released, 3);
}, 3000);

test("a cookie visitor gets their own response when an anonymous fill cannot be verified", async () => {
  const { response, cancel } = openBody(limit + 1);
  const app = cached(async (request) => {
    const cookie = request.headers.get("cookie");
    return cookie ? new Response(cookie, { headers: { ...html, vary: "cookie" } }) : response;
  });
  const answer = await get(app, "/account", { cookie: "session=me" });
  assert.equal(await answer.text(), "session=me");
  assert.equal(cancel.mock.calls.length, 1);
}, 3000);

test("an oversized refresh cancels the unused body and retires the stale page", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  try {
    const { response, cancel } = openBody(limit + 1);
    let calls = 0;
    const app = cached(async () => (++calls === 2 ? response : new Response(String(calls), { headers: html })));
    await get(app, "/refresh");
    vi.advanceTimersByTime(2000);
    assert.equal(await (await get(app, "/refresh")).text(), "1");
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(cancel.mock.calls.length, 1);
    assert.equal(await (await get(app, "/refresh")).text(), "3");
  } finally {
    vi.useRealTimers();
  }
});

test("Node sends an oversized rendered prefix while the rest of the page is still pending", async () => {
  const { serve } = await import("../adapters/node.ts");
  const { renderDocument } = await import("../server/render.ts");
  const prefix = "x".repeat(4 * limit);
  let finish!: (value: string) => void;
  const tail = new Promise<string>((resolve) => {
    finish = resolve;
  });
  const input = { head: undefined, nonce: undefined, url: new URL(origin), status: 200, styles: [] };
  const document = () => ({ start: "<body>", end: "</body>" });
  const handler = cached(async () => renderDocument(() => [prefix, tail], input, { document }, { status: 200, headers: new Headers() }));
  const server = await serve({ handler, port: 0, origin, compress: false });
  try {
    const response = await fetch(server.url + "/slow", { signal: AbortSignal.timeout(4000) });
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    const reader = response.body!.getReader();
    const first = await reader.read();
    assert.ok(first.value?.length);
    finish("tail");
    const decoder = new TextDecoder();
    let text = decoder.decode(first.value);
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      text += decoder.decode(value);
    }
    assert.equal(text, "<body>" + prefix + "tail</body>");
  } finally {
    finish("tail");
    await server.close();
  }
}, 8000);

test("a late policy change at overflow stays private and only the initiating request gets the stream", async () => {
  const { response, stream } = openBody();
  let calls = 0;
  const app = cached(async () => (++calls === 1 ? response : new Response("different", { headers: html })));
  const first = get(app, "/late");
  const waiter = get(app, "/late");
  stream.enqueue(bytes(32));
  await new Promise((resolve) => setImmediate(resolve));
  response.headers.set("set-cookie", "visitor=first");
  response.headers.set("cache-control", "public, max-age=600");
  stream.enqueue(bytes(limit));
  stream.close();
  const answer = await first;
  assert.equal(answer.headers.get("set-cookie"), "visitor=first");
  assert.equal(answer.headers.get("cache-control"), "private, no-store");
  assert.equal((await answer.arrayBuffer()).byteLength, limit + 32);
  assert.equal(await (await waiter).text(), "different");
  assert.equal((await get(app, "/late")).headers.get("x-rivet-cache"), "MISS");
});

test.each(["before", "after"])("a direct body error %s overflow releases every slab and permits a retry", async (when) => {
  const { response } = openBody();
  let releases = 0;
  Object.defineProperty(response, DIRECT_BODY, {
    value(sink: BodySink) {
      sink.write(bytes(100), () => releases++);
      if (when === "after") sink.write(bytes(limit), () => releases++);
      sink.error(new Error("stream failed"));
      return true;
    },
  });
  let calls = 0;
  const app = cached(async () => (++calls === 1 ? response : new Response("retry", { headers: html })));
  await assert.rejects(async () => (await get(app, "/broken")).text(), /stream failed/);
  assert.equal(releases, when === "before" ? 1 : 2);
  assert.equal((await get(app, "/broken")).headers.get("x-rivet-cache"), "MISS");
  assert.equal((await get(app, "/broken")).headers.get("x-rivet-cache"), "HIT");
});

test("cancelling a direct overflow wakes a blocked producer and releases its slabs", async () => {
  const { response, cancel } = openBody();
  let waiting: Promise<void> | undefined;
  let releases = 0;
  Object.defineProperty(response, DIRECT_BODY, {
    value(sink: BodySink) {
      waiting = sink.write(bytes(limit + 1), () => releases++);
      return true;
    },
  });
  const answer = await get(
    cached(async () => response),
    "/slow",
  );
  assert.ok(waiting);
  await answer.body!.cancel("client disconnected");
  await waiting;
  assert.equal(cancel.mock.calls.length, 1);
  assert.equal(releases, 1);
}, 3000);

test("a rejected background refresh cancels the unused body without rendering a cookie visitor twice", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  try {
    const { response, cancel } = openBody();
    response.headers.set("cache-control", "private");
    let calls = 0;
    const app = cached(async () => (++calls === 1 ? new Response("public", { headers: html }) : response));
    await get(app, "/retired");
    vi.advanceTimersByTime(2000);
    const stale = await get(app, "/retired", { cookie: "session=me" });
    assert.equal(await stale.text(), "public");
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(calls, 2);
    assert.equal(cancel.mock.calls.length, 1);
  } finally {
    vi.useRealTimers();
  }
});

test("a final oversized chunk can finish matching waiters without storing the page", async () => {
  let calls = 0;
  const app = cached(async () => {
    calls++;
    const { stream, response } = openBody();
    stream.enqueue(bytes(1, 3));
    stream.enqueue(bytes(limit, 4));
    stream.close();
    return response;
  });
  const answers = await Promise.all([get(app, "/tail"), get(app, "/tail"), get(app, "/tail")]);
  const bodies = await Promise.all(answers.map((answer) => answer.bytes()));
  assert.equal(calls, 1);
  assert.deepEqual(bodies[0], new Uint8Array([3, ...bytes(limit, 4)]));
  bodies[0][0] = 42;
  assert.equal(bodies[1][0], 3);
  assert.deepEqual(bodies[1], bodies[2]);
  await get(app, "/tail");
  assert.equal(calls, 2);
});

test.each(["vary", "set-cookie", "content-security-policy", "cache-control"])("final overflow with %s never shares an unverified response", async (name) => {
  const app = cached(async (request) => {
    const { stream, response } = openBody();
    const value = request.headers.get("x-view") === "first" ? 1 : 2;
    stream.enqueue(bytes(1, value));
    setImmediate(() => {
      response.headers.set(name, name === "vary" ? "x-view" : "private");
      stream.enqueue(bytes(limit, value));
      stream.close();
    });
    return response;
  });
  const a = get(app, "/policy", { "x-view": "first" });
  const b = get(app, "/policy", { "x-view": "second" });
  assert.equal((await (await a).bytes())[0], 1);
  assert.equal((await (await b).bytes())[0], 2);
});

test("a cookie waiter gets its own render even if the anonymous stream closed at overflow", async () => {
  const app = cached(async (request) => {
    const cookie = request.headers.get("cookie");
    return new Response(cookie ?? "x".repeat(limit + 1), { headers: html });
  });
  const [first, visitor] = await Promise.all([get(app, "/anonymous"), get(app, "/anonymous", { cookie: "session=visitor" })]);
  assert.equal((await first.text()).length, limit + 1);
  assert.equal(await visitor.text(), "session=visitor");
});
