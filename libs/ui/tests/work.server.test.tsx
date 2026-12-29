// Server suite of the parts for an agent at work: the first picture is complete, and content is text.
import { test } from "vitest";
import assert from "node:assert/strict";
import { I18nProvider } from "@rivetjs/cdk/i18n-provider";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { AnswerVersions } from "../src/components/answer-versions/index.ts";
import { Checkpoint } from "../src/components/checkpoint/index.ts";
import { DiffReview } from "../src/components/diff-review/index.ts";
import { RunNotice } from "../src/components/run-notice/index.ts";
import { Subagents } from "../src/components/subagents/index.ts";
import { Terminal } from "../src/components/terminal/index.ts";

const html = async (view: () => unknown) => (await renderToString(view as never)).replace(/<!--.*?-->/g, "");

test("terminal SSR: passed is folded, failed is open, lines are text, numbers follow the locale", async () => {
  const passed = await html(() => <Terminal class="mine" command="npm test" duration={2800} output="ok" status="passed" />);
  assert.match(passed, /class="[^"]*terminal mine"/);
  assert.match(passed, /aria-expanded="false"/);
  assert.match(passed, /Finished/);
  assert.match(passed, /2\.8 s/);
  const failed = await html(() => (
    <I18nProvider locale="de-DE">
      <Terminal duration={72_000} maxLines={2} output={Array.from({ length: 1236 }, () => "<b>no</b>")} status="failed" />
    </I18nProvider>
  ));
  assert.match(failed, /aria-expanded="true"/);
  assert.match(failed, /1\.234 earlier lines hidden/);
  assert.match(failed, /1 min 12 s/);
  assert.equal(failed.match(/data-slot="terminal-line"/g)!.length, 2);
  assert.match(failed, /&lt;b>no&lt;\/b>|&lt;b&gt;no&lt;\/b&gt;/);
});

test("diff review SSR: both sides of a change with words for readers, and the answers that are there", async () => {
  const open = await html(() => <DiffReview after={"a\nB"} before={"a\nb"} file="x.ts" />);
  assert.match(open, /aria-label="x\.ts"/);
  assert.match(open, /Removed: /);
  assert.match(open, /Added: /);
  assert.match(open, /1 to check/);
  const kept = await html(() => <DiffReview after={"a\nB"} before={"a\nb"} defaultDecisions={{ "change-2": "kept" }} />);
  assert.doesNotMatch(kept, /diff-review-actions/);
  assert.match(kept, /data-settled="true"/);
});

test("subagents SSR: rows with their state as words", async () => {
  const card = await html(() => (
    <Subagents
      agents={[
        { id: "a", name: "Flats", status: "done" },
        { id: "b", name: "Movers", status: "waiting" },
      ]}
    />
  ));
  assert.match(card, /Needs you/);
  assert.match(card, /1 of 2/);
  assert.match(card, /Waiting for you/);
  assert.doesNotMatch(card, /Try again/);
});

test("run notice SSR: folded without a reason, with the time of the zone it is given", async () => {
  assert.match(await html(() => <RunNotice />), /role="status"[^>]*><div[^>]*inert/);
  const limit = await html(() => <RunNotice actionLabel="Use Quick" reason="limit" timeZone="Asia/Tokyo" until={Date.UTC(2027, 2, 15, 5, 5)} />);
  assert.match(limit, /Limit reached until 2:05/);
  assert.match(limit, /Use Quick/);
});

test("checkpoint SSR: set aside from the start", async () => {
  const aside = await html(() => (
    <Checkpoint count={1} defaultBack>
      <Checkpoint.Line />
      <Checkpoint.Later>later</Checkpoint.Later>
    </Checkpoint>
  ));
  assert.match(aside, /data-back="true"/);
  assert.match(aside, /1 message set aside/);
  assert.match(aside, /data-slot="checkpoint-later"[^>]*inert/);
});

test("answer versions SSR: the last answer, the arrows named", async () => {
  const answer = await html(() => (
    <AnswerVersions count={2} onAgain={() => {}}>
      {(index) => ["one", "two"][index()]}
    </AnswerVersions>
  ));
  assert.match(answer, /data-version="1"[^>]*>two</);
  for (const name of ["Previous version", "Next version", "Write again"]) assert.match(answer, new RegExp(`aria-label="${name}"`));
});
