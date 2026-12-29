// AgentPlan on the server: header, progress, steps with a status word, sub-steps and details, closed parts inert.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { AgentPlan, agentPlanStatus } from "../src/components/agent-plan/index.ts";
import type { AgentPlanStep } from "../src/components/agent-plan/index.ts";

const STEPS: AgentPlanStep[] = [
  { id: "read", title: "Read the login code", status: "done" },
  { id: "move", title: "Move users", status: "running", detail: "8,200 of 12,480 rows", steps: [{ id: "copy", title: "Copy rows", status: "running" }] },
  { id: "test", title: "Run the tests", status: "pending", steps: [{ id: "unit", title: "Unit tests", status: "pending" }] },
];

test("agent-plan SSR: from data", async () => {
  const html = await renderToString(() => <AgentPlan title="Move login to sessions" steps={STEPS} />);
  assert.match(html, /data-status="running"/);
  assert.match(html, /1 of 3/);
  assert.match(html, /role="progressbar"/);
  assert.match(html, /aria-valuenow="1"/);
  assert.match(html, /aria-valuetext="1 of 3"/);
  assert.match(html, /aria-expanded="true"/);
  assert.doesNotMatch(html, /BorderBeam|<button[^>]*>[^<]*Retry/);
  for (const word of ["Done", "Running", "Not started", "8,200 of 12,480 rows", "Copy rows"]) assert.ok(html.includes(word), word);
  const folds = [...html.matchAll(/<div class="agent-plan__fold"[^>]*>/g)].map((m) => m[0]);
  assert.equal(folds.filter((fold) => !/data-open/.test(fold)).length, folds.filter((fold) => /inert/.test(fold)).length);
});

test("agent-plan SSR: parts, not collapsible", async () => {
  const html = await renderToString(() => (
    <AgentPlan.Root title="Release 4.2" isCollapsible={false} completed={1} total={2}>
      <AgentPlan.Header />
      <AgentPlan.Progress />
      <AgentPlan.Content>
        <AgentPlan.List>
          <AgentPlan.Item title="Build" status="done" />
          <AgentPlan.Item title="Publish" status="waiting">
            Approve first
          </AgentPlan.Item>
        </AgentPlan.List>
      </AgentPlan.Content>
    </AgentPlan.Root>
  ));
  assert.doesNotMatch(html, /<button/);
  assert.match(html, /<h3[^>]*>/);
  assert.match(html, /Release 4\.2/);
  assert.deepEqual(
    [...html.matchAll(/--agent-plan-share:\s*([\d.]+)/g)].map((m) => m[1]),
    ["1", "0"],
  );
  assert.match(html, /1 of 2/);
  assert.match(html, /Waiting for you/);
  assert.match(html, /Approve first/);
});

test("agent-plan: status of a whole plan", () => {
  const of = (...status: AgentPlanStep["status"][]) => agentPlanStatus(status.map((status) => ({ status })));
  assert.equal(of("done", "running", "pending"), "running");
  assert.equal(of("done", "waiting", "running"), "waiting");
  assert.equal(of("failed", "running"), "failed");
  assert.equal(of("done", "done"), "done");
  assert.equal(of("done", "pending"), "pending");
  assert.equal(of(), "pending");
});
