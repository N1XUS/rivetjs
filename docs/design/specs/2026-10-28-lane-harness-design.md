# Lane harness — design

Status: draft for user review (2026-10-28). Brainstorm with the user, same day.

## Intent

- Night 2026-10-28 ran ~20 codex lanes by hand: snapshot script, brief via `sed`, `codex exec … & disown`, poll `cx-patches/*-report.md`, apply patch + hand-merge rejects, gates, temp-index commit.
- Pain the user named: **lanes**, **good result**, **improvement**, **limits**.
  - Lanes: finished lanes noticed ~40 min late (disowned processes notify nobody); a lane that died on model capacity was relaunched by hand.
  - Good result: "codex says done" ≠ green; intake found regressions (CX-CLS2) only after applying on main.
  - Improvement (user chose "б"): the same mistakes recur across lanes (class-census regex, zsh `{8..7}`, generated `api.json` in patches) — the harness must learn between runs.
  - Limits: ≤ 6 lanes (≤ 4 while any lane benchmarks), ≤ 3 GB per process tree, `nice`, disjoint port ranges, user ports 4320–4329 untouched — today held in my head.
- Dashboard on Rivet (user idea): the harness UI is a real Rivet app = dogfooding; its bugs are Rivet bugs found before external users.

## Goals

- G1 Launch: one command starts a lane from a brief (template + per-lane goal) in a fresh snapshot at a given base, with agent (codex default, claude optional), port range and env assigned.
- G2 Watch + wake: the orchestrator (Claude session) is re-invoked within ~1 min of any lane event (finished, failed, stalled, ready) — no polling by me.
- G3 Retry: transient failures (model capacity, network, rate limit, process killed) relaunch with a continuation brief, ≤ 2 retries, then a `needs-attention` event.
- G4 Verify in lane: a lane is `ready` only when its patch applies to current `HEAD` and the affected gates pass in its snapshot (gates runner, `--base <lane base>`), plus an independent review agent reads the diff (not the lane's report) and finds nothing load-bearing.
- G5 Prepare intake: `ready` = patch rebased onto current HEAD (rejects resolved or the lane marked `conflict`), paths list, commit message, baselines delta listed. The harness never commits to main.
- G6 Limits: a queue enforces lane cap (6 / 4 when bench), per-tree RSS cap 3 GB (kill + `failed:oom` above), `nice -n 10`, port ranges from a pool (4400–4799, never 4320–4329), one gates run at a time host-wide (shared semaphore, existing CPU-gate rule).
- G7 Learn: after each lane, a lessons step writes 0–3 lessons (cause → rule) to `scripts/lanes/lessons.md`; every new brief includes the current lessons; a lesson hit twice becomes a hard rule in the brief template.
- G8 Dashboard: Rivet app, layout A (chosen): KPIs (running / cap, peak tree RSS, ready to commit, unpushed / 20), lanes table (status dot, lane, stage, time, RAM bar, ports), lessons panel; sidebar: Lanes / Queue / Lessons / Commits.

## Non-goals

- Committing or pushing. Commits stay with the orchestrator (temp index). Push rule unchanged: orchestrator pushes only when ≥ 20 local unpushed commits (memory `no-auto-push`), else the user pushes.
- Editing `libs/compiler/rust/**` or running Docker builds inside lanes (root-only rule stands; lanes hand back Rust patches).
- Multi-machine / cloud lanes; a public product. Local tool for this repo.
- Replacing `scripts/gates/run.ts` — the harness calls it.

## Anti-goals (failure even if it works)

- A lane marked `ready` that turns red on main.
- The harness touching the main checkout's index / working tree, user WIP files, user ports, user Docker containers, secrets or `~/.npmrc`.
- Host overload: more than the caps, tree RSS > 3 GB unnoticed, laptop sleeping (keep-awake = `caffeinate -ims`, never `-d`).
- Lessons that are vague prose ("be careful with X") instead of checkable rules.
- Dashboard shipping noticeable JS or breaking resume — it must be a good Rivet citizen.

## Constraints

- Node ≥ 24 TS scripts (`node scripts/lanes/cli.ts …`, type-stripping like the rest of `scripts/`), PATH line from root CLAUDE.md, zsh host.
- Snapshot = existing `regress-mksnap.sh` logic (git archive + linked node_modules), moved into the harness.
- Agents: `~/.local/bin/codex exec -s workspace-write --skip-git-repo-check -C <snap>`; claude lanes via the Agent tool are out of process control — v1 supports codex lanes fully, claude lanes only as "external" rows the orchestrator updates.
- Wake mechanism: `node scripts/lanes/cli.ts wait` blocks until the next unacknowledged event and exits printing it; the orchestrator runs it with `run_in_background`, so its exit re-invokes the session (harness-tracked = notification). Long fallback, no short polling.
- State on disk, append-only event log: `.artifacts/lanes/` (gitignored): `state.json` (lanes, queue, ports), `events.jsonl`, per lane `<id>/{brief.md,codex.log,report.md,patch,paths,msg,gates.json,review.md}`.
- Lessons file committed: `scripts/lanes/lessons.md` (user can read / edit).
- Dashboard: `apps/lanes` Rivet app on `@rivetjs/ui` (AppLayout, Table, Kpi, Status, Chart), reads `.artifacts/lanes` server-side, port 4480, live refresh; lucide icons only; CLAUDE.md for the app + root repo map row.
- RAM ≤ 3 GB per tree incl. the dashboard dev server.

## Decided by the user

- Scope: lanes + good result + improvement (learning between runs) + limits.
- Harness prepares; orchestrator commits; push at ≥ 20 local commits.
- Dashboard yes, on Rivet, layout A.

## My calls (user can override)

- Name `lanes`; CLI subcommands `start | status | wait | ack | retry | stop | intake | lessons`.
- Retry budget 2; stall = no log growth 20 min → `stalled` event (not killed).
- Review agent = a second codex run with a fixed review brief over `git diff` only; its verdict gates `ready`.
- Lessons written by the review step (not the lane itself) so a lane cannot whitewash its own mistakes.
- Port pool 4400–4799 in blocks of 10.

## Builder-check answers (2026-10-28; my calls unless marked)

- Snapshot: today `scratchpad/regress-mksnap.sh` (outside the repo) = `git archive <rev>` into a dir + linked `node_modules` + `git init` + one base commit; move it into `scripts/lanes/snapshot.ts`. Snapshots have their own `.git`, so `git diff <base>` and the gates runner work there unchanged.
- `ready` tree = current main `HEAD` + the lane patch (anti-goal), not the lane base: the harness re-snapshots at HEAD, applies the patch, runs gates there. HEAD moving later marks a ready lane `stale` only if the newly landed commits touch its paths; stale = re-apply + re-gate automatically.
- Gate concurrency: reuse the existing `RIVET_HEAVY_SLOTS` semaphore; additionally one harness gates run at a time (harness lock), and the orchestrator's intake gates take the same lock (`lanes lock -- <cmd>`).
- Transient vs real failure: log patterns (`usage limit`, `capacity`, rate limit, network, process killed without a report) = transient; exit with a report = finished. Usage limit = provider down until the stated time: no retry, `blocked:<provider>` event, offer the same brief to the other provider.
- Dashboard: production build, started by `lanes dashboard` (port 4480), not kept alive by the harness; in CI only typecheck + its own tests, excluded from frames / zero-cost / size.
- Lessons: the review step gives each lesson a stable kebab id; same id twice = proposal to add it to `scripts/lanes/brief-template.md`, landed by the orchestrator in a normal commit.
- One orchestrator at a time (`state.json` lock); a second `wait` exits with an error.

## Left to the builder

- Internal module split, state schema details, how `wait` detects new events (fs watch vs tail), dashboard refresh mechanism (SSE vs periodic reload), test layout under `scripts/tests` + app tests.
