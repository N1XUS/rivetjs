import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import type { Rollup } from "vite";
import { classJoinDeclarations, classModuleInfo, classOverrideCandidate, classPropUse, type ClassModuleInfo, type ClassPropTarget } from "./class-merge.ts";

/**
 * Dynamic imports the bundler resolves: a literal specifier (group 1 / 2), an `import(\`…\`)` template (group 3: with
 * `${…}` the dynamic-import-vars expansion, not provable here) or `import.meta.glob` (no group). `import(expr)` of an
 * expression loads a URL outside the bundle (no group either: skipped by the caller).
 */
const DYNAMIC = /\bimport\.meta\.glob\b|\bimport\s*\(\s*(?:(["'])([^"'\n]+)\1|`([^`]*)`|(?=[^\s"'`]))/g;

/** Keep the co-load pass fixed for this plugin. Recompute module facts for each client build. */
export function classJoinAnalysis(root: () => string, classMergeScope: (path: string) => boolean, joinsDir: string | null) {
  const joinFiles = new Map<string, Map<string, number[]>>();
  // `@rivet-class-join` helpers of the module's relative imports (ui's `utils/compose.tsx`, `utils/live.tsx`).
  const importedJoins = (file: string, code: string): Map<string, number[]> => {
    const out = new Map<string, number[]>();
    for (const [, spec = ""] of code.matchAll(/\bfrom\s*["'](\.{1,2}\/[^"']+)["']/g)) {
      const target = resolve(dirname(file), spec);
      let joins = joinFiles.get(target);
      if (!joins) joinFiles.set(target, (joins = existsSync(target) ? classJoinDeclarations(readFileSync(target, "utf8")) : new Map()));
      for (const [name, args] of joins) out.set(name, args);
    }
    return out;
  };
  // Prop joins (BIG-UI-3, `class-merge.ts` `conditional`): a component whose only override sources join two forwarded
  // class props (ui Scheduler: `classNames.base` + `class`) needs the merge only when some caller passes two of them.
  // Who calls it is a whole-build fact, so it is decided across the two passes of a co-load build (env `RIVET_COLOAD`,
  // `@rivetjs/router` `build/coload.ts`): pass 1 imports the merge as for any source and records every client module's
  // uses (`class-joins.json` in that dir); pass 2 (same sources) imports it into a prop-join module only when pass 1
  // found a caller that may pass two (or a use it cannot follow). One-pass builds treat prop joins as sources.
  // Module facts are read from disk (a caller may be transformed before the component), cached per build.
  const JOINS_FILE = "class-joins.json";
  type JoinsFile = { v: 1; joins: string[]; needed: string[]; all: boolean };
  const joinsPlan: { needed: Set<string>; all: boolean } | null = (() => {
    const file = joinsDir && join(joinsDir, JOINS_FILE);
    if (!file || !existsSync(file)) return null;
    const data = JSON.parse(readFileSync(file, "utf8")) as JoinsFile;
    return { needed: new Set(data.needed), all: data.all };
  })();
  const joinsRecord = joinsDir && !joinsPlan ? { joins: new Set<string>(), needed: new Set<string>(), all: false } : null;
  const joinKey = (file: string) => relative(root(), file).split(sep).join("/");
  const classInfos = new Map<string, ClassModuleInfo | null>();
  const classInfoOf = (file: string, merge: (value: string) => string): ClassModuleInfo | null => {
    let info = classInfos.get(file);
    if (info === undefined) {
      const path = file.split("?", 1)[0]!;
      const readable = classMergeScope(path) && existsSync(path);
      const code = readable ? readFileSync(path, "utf8") : null;
      info = code === null ? null : classModuleInfo(code, path, { merge, joins: importedJoins(path, code) });
      classInfos.set(file, info);
    }
    return info;
  };
  const classResolved = new Map<string, Promise<string | null>>();
  const classResolve = (ctx: Rollup.TransformPluginContext, spec: string, importer: string): Promise<string | null> => {
    const key = (spec.startsWith(".") ? importer : dirname(importer)) + "\0" + spec;
    let hit = classResolved.get(key);
    if (!hit)
      classResolved.set(
        key,
        (hit = ctx.resolve(spec, importer, { skipSelf: true }).then(
          (r) => (r && !r.external && !r.id.startsWith("\0") ? r.id.split("?", 1)[0]! : null),
          () => null,
        )),
      );
    return hit;
  };
  type Join = { file: string; sets: string[][][] };
  // The prop join behind export `name` of `file`, through re-exports and `export *` (null: none). Modules outside the
  // merge scope (virtual, plain packages) hold no override sources and re-export none.
  const classJoinOf = async (
    ctx: Rollup.TransformPluginContext,
    file: string,
    name: string,
    merge: (value: string) => string,
    depth = 0,
  ): Promise<Join | null> => {
    const info = depth > 16 ? null : classInfoOf(file, merge);
    if (!info) return null;
    const own = info.conditional.get(name);
    if (own) return { file, sets: own };
    if (info.locals.has(name)) return null;
    for (const re of info.reexports)
      if (re.exported === name && re.imported !== "*") {
        const to = await classResolve(ctx, re.from, file);
        return to ? classJoinOf(ctx, to, re.imported, merge, depth + 1) : null;
      }
    if (name === "default") return null;
    for (const star of info.stars) {
      const to = await classResolve(ctx, star, file);
      const hit = to ? await classJoinOf(ctx, to, name, merge, depth + 1) : null;
      if (hit) return hit;
    }
    return null;
  };
  // Every prop-join module a module's namespace reaches (re-exports, `export *`, `export * as`).
  const classJoinFiles = async (
    ctx: Rollup.TransformPluginContext,
    file: string,
    merge: (value: string) => string,
    out = new Set<string>(),
    seen = new Set<string>(),
  ) => {
    if (seen.has(file) || seen.size > 4096) return out;
    seen.add(file);
    const info = classInfoOf(file, merge);
    if (!info) return out;
    if (info.conditional.size) out.add(file);
    for (const from of [...info.reexports.map((re) => re.from), ...info.stars]) {
      const to = await classResolve(ctx, from, file);
      if (to) await classJoinFiles(ctx, to, merge, out, seen);
    }
    return out;
  };
  // One namespace walk per target per build (rc2#8: a ui barrel imported as `* as UI` by thousands of modules).
  const classJoinMemo = new Map<string, Promise<Set<string>>>();
  const classJoinFilesOf = (ctx: Rollup.TransformPluginContext, file: string, merge: (value: string) => string): Promise<Set<string>> => {
    let hit = classJoinMemo.get(file);
    if (!hit) classJoinMemo.set(file, (hit = classJoinFiles(ctx, file, merge)));
    return hit;
  };
  // Pass 1: the prop-join modules a module's uses may pass two joined props to (static imports via `classPropUse`;
  // dynamic imports: a literal specifier = its whole namespace, `import.meta.glob` / `import(\`…${…}\`)` = unknown).
  const classRecordUses = async (
    ctx: Rollup.TransformPluginContext,
    filename: string,
    original: string,
    info: ClassModuleInfo,
    merge: (value: string) => string,
  ) => {
    const record = joinsRecord!;
    if (info.conditional.size) record.joins.add(joinKey(filename));
    for (const m of original.matchAll(DYNAMIC)) {
      const spec = m[2] ?? (m[3] !== undefined && !m[3].includes("${") ? m[3] : undefined);
      if (spec === undefined) {
        if (m[0].startsWith("import.meta") || m[3] !== undefined) record.all = true;
        continue;
      }
      const to = await classResolve(ctx, spec, filename);
      if (to) for (const file of await classJoinFilesOf(ctx, to, merge)) record.needed.add(joinKey(file));
    }
    if (!info.imports.size) return;
    const targets = new Map<string, ClassPropTarget>();
    const files = new Map<string, string[]>(); // hit key → prop-join modules
    for (const [local, { from, imported }] of info.imports) {
      const to = await classResolve(ctx, from, filename);
      if (!to) continue;
      if (imported === "*") {
        const all = await classJoinFilesOf(ctx, to, merge);
        if (!all.size) continue;
        files.set(local + ".*", [...all]);
        const members = new Map<string, Join | null>();
        // Member lookups happen during the synchronous scan: resolve every member the module names first.
        // `(?<![\w$])`, not `\b`: `$` is an identifier character (`import * as $ui`); the name is escaped for it too.
        const access = new RegExp(`(?<![\\w$])${local.replace(/\$/g, "\\$&")}\\s*\\.\\s*([A-Za-z_$][\\w$]*)`, "g");
        for (const [, name] of original.matchAll(access)) {
          if (members.has(name!)) continue;
          const join = await classJoinOf(ctx, to, name!, merge);
          members.set(name!, join);
          if (join) files.set(`${local}.${name}`, [join.file]);
        }
        targets.set(local, { members: (name) => members.get(name)?.sets ?? null });
        continue;
      }
      const join = await classJoinOf(ctx, to, imported, merge);
      if (!join) continue;
      targets.set(local, { sets: join.sets });
      files.set(local, [join.file]);
    }
    if (!targets.size) return;
    for (const key of classPropUse(original, filename, targets, { merge })) for (const file of files.get(key) ?? []) record.needed.add(joinKey(file));
  };

  // Watch rebuilds can skip unchanged importers. In that case absence of a recorded use proves nothing.
  let watching = false;
  async function needsMerge(ctx: Rollup.TransformPluginContext, filename: string, original: string, merge: (value: string) => string) {
    if (!joinsRecord && !classOverrideCandidate(original)) return false;
    const info = classInfoOf(filename, merge) ?? classModuleInfo(original, filename, { merge, joins: importedJoins(filename, original) });
    if (joinsRecord) await classRecordUses(ctx, filename, original, info, merge);
    if (info.hard) return true;
    return info.conditional.size > 0 && (watching || !joinsPlan || joinsPlan.all || joinsPlan.needed.has(joinKey(filename)));
  }

  function write() {
    if (joinsRecord && joinsDir) {
      const data: JoinsFile = { v: 1, joins: [...joinsRecord.joins].sort(), needed: [...joinsRecord.needed].sort(), all: joinsRecord.all };
      writeFileSync(join(joinsDir, JOINS_FILE), JSON.stringify(data) + "\n");
    }
  }

  function reset(watchMode: boolean) {
    watching = watchMode;
    joinFiles.clear();
    classInfos.clear();
    classResolved.clear();
    classJoinMemo.clear();
    if (joinsRecord) {
      joinsRecord.joins.clear();
      joinsRecord.needed.clear();
      joinsRecord.all = watching;
    }
  }
  return { recording: !!joinsRecord, needsMerge, write, reset };
}
