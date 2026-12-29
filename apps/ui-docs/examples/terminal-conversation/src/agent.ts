// Stands in for the server of an app: the same three functions could `fetch` a real model. The page only knows what they return.
import type { Subagent } from "@rivetjs/ui/subagents";

export const FILE = {
  before: `export const rent = {
  deposit: 1,
  currency: "EUR",
  from: "1 March",
};`,
  after: `export const rent = {
  deposit: 2,
  includes: ["water"],
  currency: "EUR",
  from: "15 March",
};`,
};

export const ANSWERS = [
  "Take the flat on Harbour Street. The rent is the same, and it has a lift.",
  "Harbour Street, from 15 March. It has a lift, the school is five minutes away on foot, and the painters need the first two weeks of the month.",
];

const NEXT =
  "Harbour Street is the better one of the two. Ask for 15 March: the painters are done by then, and the movers have half a day free on that Monday. If a garden matters more to you than a lift, look at Mill Road once more before you sign.";

export const FOUND: Subagent[] = [
  { id: "flats", name: "Flats", status: "done", detail: "3 fit your budget" },
  { id: "movers", name: "Movers", status: "done", detail: "€640, half a day" },
  { id: "schools", name: "Schools", status: "done", detail: "Two within 10 minutes" },
];

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    signal?.throwIfAborted();
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => (clearTimeout(timer), reject(signal.reason)), { once: true });
  });

/** Three helpers at the same time. `onChange` gets all of them whenever one has news. */
export async function researchFlats(onChange: (helpers: Subagent[]) => void, signal: AbortSignal): Promise<void> {
  let helpers: Subagent[] = FOUND.map(({ id, name }, i) => ({
    id,
    name,
    status: "running",
    detail: ["Reading 40 listings", "Asking four companies", "Looking at the map"][i],
  }));
  const put = (id: string, news: Partial<Subagent>) => onChange((helpers = helpers.map((helper) => (helper.id === id ? { ...helper, ...news } : helper))));
  onChange(helpers);
  await Promise.all(
    FOUND.map(async (end, i) => {
      await wait(700 + i * 250, signal);
      put(end.id, { detail: ["Comparing prices", "Two answered", "Checking free places"][i] });
      await wait([1300, 700, 400][i]!, signal);
      put(end.id, end);
    }),
  ).catch((error: unknown) => {
    onChange(helpers.map((helper) => (helper.status === "running" ? { ...helper, status: "pending", detail: "Stopped" } : helper)));
    throw error;
  });
}

/** Goes on after `written`, a few letters at a time. */
export async function* writeAnswer(written: string, signal: AbortSignal): AsyncGenerator<string> {
  await wait(500, signal);
  for (let at = written.length; at < NEXT.length; at += 7) {
    yield NEXT.slice(at, at + 7);
    await wait(90, signal);
  }
}

/** What the command prints about this file. */
export async function* runTests(file: string): AsyncGenerator<string> {
  const lines = [
    "Reading rent.ts",
    "ok  deposit follows the rent",
    `ok  ${/from: "(.*)"/.exec(file)?.[1]} is a working day`,
    "ok  currency stays with the price",
    "3 passed",
  ];
  for (const line of lines) {
    await wait(450);
    yield `${line}\n`;
  }
}
