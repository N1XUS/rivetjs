// Only reuse the planning prerender. Vite still computes the client graph and class-join facts
// on every build, so a cached plan can never supply a stale decision about dropping tailwind-merge.
import { createHash } from "node:crypto";
import { globSync, readdirSync, readFileSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import type { ColoadReport } from "@rivetjs/router/static";
import { buildCache, digest } from "./build-cache.ts";
import { readGraph, siteGraphFile } from "./graph.ts";

async function inputDigest(root: string, dist: string, lean: boolean): Promise<string | undefined> {
  const repo = resolve(root, "../..");
  const hash = createHash("sha256");
  const add = (path: string) => {
    const bytes = readFileSync(path);
    hash.update(JSON.stringify([relative(repo, path), bytes.length])).update(bytes);
  };
  try {
    hash.update(JSON.stringify([process.versions, process.execArgv, Object.entries(process.env).sort(), lean]));
    // The server entry runs alongside the workspace's static adapter and rendering helpers.
    const graph = await readGraph(siteGraphFile(root));
    if (!graph?.size) return;
    const tools = globSync("libs/{router,runtime,reactivity,compiler,docs-kit}/**/*.{ts,tsx,js,json,wasm}", {
      cwd: repo,
      exclude: ["**/node_modules/**", "**/dist/**", "**/tests/**", "**/rust/**"],
    });
    // Scoped styles have virtual .rivet.css IDs. Their compiled CSS is in the client output.
    for (const file of [...new Set([...graph, ...tools])].sort()) {
      if (!file.endsWith(".rivet.css")) add(join(repo, file));
    }
    add(join(repo, "package-lock.json"));
    add(join(root, "site.config.ts"));
    add(join(root, "vite.config.ts"));
    add(siteGraphFile(root));
    // Includes chunks.json and class-joins.json, with absence distinct from an empty file.
    for (const dir of ["client", "server", "coload"]) {
      const base = join(dist, dir);
      const paths: string[] = [];
      for (const file of readdirSync(base, { recursive: true, withFileTypes: true })) {
        if (file.isDirectory()) continue;
        if (!file.isFile()) return;
        paths.push(join(file.parentPath, file.name));
      }
      for (const path of paths.sort()) add(path);
    }
    return hash.digest("hex");
  } catch {
    // A missing graph, unreadable file or incomplete build cannot prove that the inputs match.
    return;
  }
}

export async function cachedPlan(
  root: string,
  dist: string,
  lean: boolean,
  plan: () => Promise<ColoadReport>,
  log: (message: string) => void,
): Promise<ColoadReport> {
  const key = await inputDigest(root, dist, lean);
  if (!key) return plan();
  const cache = buildCache(root, "coload", "1");
  const file = join(dist, "coload/plan.json");
  const saved = cache.get(key);
  if (saved) {
    try {
      const { report, text, checksum } = JSON.parse(saved);
      if (checksum === digest(key, JSON.stringify(report), text) && report.groups > 0 && JSON.parse(text).groups.length === report.groups) {
        await writeFile(file, text);
        log("coload: reused planning prerender");
        return report;
      }
    } catch {
      // Treat truncated and malformed entries as misses.
    }
  }
  const report = await plan();
  // Only a second client pass unconditionally discards all output of the planning prerender.
  if (report.groups > 0) {
    const text = await readFile(file, "utf8");
    cache.set(key, JSON.stringify({ report, text, checksum: digest(key, JSON.stringify(report), text) }));
    cache.prune();
  }
  return report;
}
