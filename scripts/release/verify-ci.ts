// Runs before dependency installation. Only the push workflow for this exact main revision counts.
import { execFileSync } from "node:child_process";

interface ReleaseSource {
  ref: string;
  sha: string;
  repository: string;
  head: string;
}

export async function verifyCI(source: ReleaseSource, token: string, request = fetch): Promise<void> {
  const { ref, sha, repository, head } = source;
  if (ref !== "refs/heads/main") throw new Error("Publishing requires refs/heads/main");
  if (!/^[a-f0-9]{40}$/.test(sha) || sha !== head) throw new Error("Checkout does not match the selected release SHA");
  if (!token || !repository) throw new Error("Missing Actions credentials or repository");
  const url = new URL(`https://api.github.com/repos/${repository}/actions/workflows/ci.yml/runs`);
  url.search = new URLSearchParams({ event: "push", branch: "main", head_sha: sha, per_page: "1" }).toString();
  const response = await request(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`CI verification failed (HTTP ${response.status})`);
  const { workflow_runs } = await response.json();
  const run = workflow_runs?.[0];
  if (
    run?.head_sha !== sha ||
    run.head_branch !== "main" ||
    run.event !== "push" ||
    run.head_repository?.full_name !== repository ||
    run.path !== ".github/workflows/ci.yml" ||
    run.status !== "completed" ||
    run.conclusion !== "success"
  ) {
    throw new Error(`No successful main push CI run for ${sha}`);
  }
  console.log(`Verified CI run ${run.id} for ${sha}`);
}

if (import.meta.main) {
  const env = process.env;
  await verifyCI(
    {
      ref: env.GITHUB_REF ?? "",
      sha: env.GITHUB_SHA ?? "",
      repository: env.GITHUB_REPOSITORY ?? "",
      head: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
    },
    env.GH_TOKEN ?? "",
  );
}
