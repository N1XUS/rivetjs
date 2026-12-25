// ApprovalCard on the server: the whole card is in the markup, closed parts are inert, only actions with a handler have a button.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { ApprovalCard } from "../src/components/approval-card/index.ts";

const part = (html: string, name: string): string => html.match(new RegExp(`<div[^>]*data-slot="${name}"[^>]*>`))?.[0] ?? "";

test("approval-card SSR: permission with the actions that have a handler", async () => {
  const html = await renderToString(() => (
    <ApprovalCard title="Run a database migration?" description="This changes production data." onApprove={() => {}} onReject={() => {}}>
      npm run db:migrate
    </ApprovalCard>
  ));
  assert.match(html, /role="group"/);
  const id = html.match(/aria-labelledby="([^"]+)"/)![1];
  assert.match(html, new RegExp(`id="${id}"[^>]*>(<!--[^>]*-->)*Run a database migration\\?`));
  assert.match(html, /npm run db:migrate/);
  assert.match(html, />(<!--[^>]*-->)*Approve</);
  assert.match(html, />(<!--[^>]*-->)*Reject</);
  assert.doesNotMatch(html, /Request changes|aria-label="Dismiss"/);
  assert.match(part(html, "approval-card-body"), /data-open="true"/);
  assert.doesNotMatch(part(html, "approval-card-body"), /inert/);
  assert.match(part(html, "approval-card-result"), /inert/);
});

test("approval-card SSR: every question is there, one is open", async () => {
  const html = await renderToString(() => (
    <ApprovalCard
      questions={[
        { id: "a", title: "Which database?", options: [{ value: "pg", label: "Postgres", description: "Shared server" }] },
        { id: "b", title: "What else?", multiple: true, options: [{ value: "seed", label: "Sample data" }], allowCustom: true },
      ]}
      defaultStep={1}
      defaultAnswers={{ b: { values: ["seed"] } }}
    />
  ));
  assert.match(html, /1 of 2/);
  assert.match(html, /2 of 2/);
  assert.match(html, /<div[^>]*data-approval-question="a"[^>]*inert/);
  assert.match(html, /<div[^>]*data-approval-question="b"[^>]*data-open="true"/);
  assert.match(html, /<input[^>]*type="checkbox"[^>]*checked|checked[^>]*type="checkbox"/);
  assert.match(html, /placeholder="Something else"/);
  assert.match(html, /Submit response/);
  assert.doesNotMatch(html, /Approval required/);
});

test("approval-card SSR: a settled card is its result line", async () => {
  const html = await renderToString(() => <ApprovalCard title="Delete 14 files" status="rejected" />);
  assert.match(html, /data-status="rejected"/);
  assert.match(part(html, "approval-card-body"), /inert/);
  assert.match(part(html, "approval-card-result"), /data-open="true"/);
  assert.match(html, /approval-card__result-label">(<!--[^>]*-->)*Rejected/);
  const custom = await renderToString(() => <ApprovalCard status="approved" result={(status) => `Deployed (${status})`} />);
  assert.match(custom, /Deployed \(approved\)/);
});
