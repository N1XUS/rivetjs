import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

/** Package boundaries, source-package opt-ins and dependency facts belong to one build. */
export function packageLookup(root: () => string, virtual: (id: string) => boolean) {
  // Framework packages keep the plain `signal` (their state is not component state); their tests
  // directories hold apps like any other.
  const FRAMEWORK = new Set(["@rivetjs/runtime", "@rivetjs/reactivity", "@rivetjs/router", "@rivetjs/compiler", "@rivetjs/devtools", "@rivetjs/forms"]);
  const packages = new Map<string, string | null>(); // directory → package dir of its nearest package.json
  const packageOf = (dir: string): string | null => {
    let found = packages.get(dir);
    if (found === undefined) {
      found = existsSync(join(dir, "package.json")) ? dir : dirname(dir) === dir ? null : packageOf(dirname(dir));
      packages.set(dir, found);
    }
    return found;
  };
  // Package dir → a framework package (its package.json read once; rc2#13: `appModule` runs per module / resolve).
  const frameworkNames = new Map<string, boolean>();
  const frameworkPackage = (dir: string): boolean => {
    let hit = frameworkNames.get(dir);
    if (hit === undefined) {
      const { name } = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as { name?: string };
      frameworkNames.set(dir, (hit = !!name && FRAMEWORK.has(name)));
    }
    return hit;
  };
  const appModule = (file: string): boolean => {
    if (file.startsWith("\0")) return virtual(file);
    if (/[/\\]node_modules[/\\]/.test(file)) return false;
    const dir = packageOf(dirname(file));
    if (!dir) return true;
    return !frameworkPackage(dir) || /^tests[/\\]/.test(relative(dir, file));
  };
  // Installed framework packages ship their components as preserved-JSX `.jsx` (`router/client/link.jsx`,
  // `forms/components.jsx`): compiled like their workspace sources, which are not under node_modules.
  const frameworkJsx = (file: string): boolean => {
    if (!/\.[jt]sx$/.test(file)) return false;
    const dir = packageOf(dirname(file));
    return !!dir && frameworkPackage(dir);
  };
  // tailwind-merge on demand (ZERO UI-JS2, `class-merge.ts`): a production client module that can hand `@rivetjs/ui`'s
  // resolver an override tailwind-merge would change imports `@rivetjs/ui/tv-merge` (registers the merge before its code
  // runs). Scope: app modules and packages that may render ui components (`@rivetjs/*` packages other than ui that do not
  // depend on it render classes, never resolve them); third-party code under node_modules is never scanned.
  const mergeScopes = new Map<string, boolean>(); // package dir → in scope
  const classMergeScope = (file: string): boolean => {
    if (file.startsWith("\0") || !/\.[cm]?[jt]sx?$/.test(file) || file.endsWith(".d.ts")) return false;
    if (/[/\\]node_modules[/\\]/.test(file) && !sourcePackage(file)) return false;
    const dir = packageOf(dirname(file));
    if (!dir) return true;
    let hit = mergeScopes.get(dir);
    if (hit === undefined) {
      const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as { name?: string } & Record<string, Record<string, string> | undefined>;
      const deps = { ...pkg.dependencies, ...pkg.peerDependencies, ...pkg.devDependencies };
      hit = !pkg.name?.startsWith("@rivetjs/") || pkg.name === "@rivetjs/ui" || "@rivetjs/ui" in deps;
      mergeScopes.set(dir, hit);
    }
    return hit;
  };
  // Source packages (`"rivet": { "source": true }` in package.json, e.g. @rivetjs/cdk): their .tsx
  // compile like app code even under node_modules and, in resume apps, in resume mode, with module ids
  // `<package name>/<path>` (stable across apps).
  const sources = new Map<string, { name: string; dir: string } | null>(); // package dir → source package
  const sourcePackage = (file: string): { name: string; dir: string } | null => {
    if (file.startsWith("\0")) return null;
    // Files of the app itself (inside the Vite root, outside node_modules) are app modules.
    if (!/[/\\]node_modules[/\\]/.test(file) && !relative(root(), file).startsWith("..")) return null;
    const dir = packageOf(dirname(file));
    if (!dir) return null;
    let found = sources.get(dir);
    if (found === undefined) {
      const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as { name?: string; rivet?: { source?: boolean } };
      sources.set(dir, (found = pkg.name && pkg.rivet?.source === true ? { name: pkg.name, dir } : null));
    }
    return found;
  };
  // Source packages a module imports (bare specifiers resolved through node_modules from its directory):
  // the compiler treats their components as user components (`sourcePackages`, resume mode).
  const importedSources = new Map<string, string | null>(); // "<dir>\0<package name>" → source package name
  const sourcePackagesOf = (filename: string, source: string): string[] => {
    const found = new Set<string>();
    for (const [, specifier = ""] of source.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["']([^"'.\/][^"']*)["']/g)) {
      const name = specifier
        .split("/")
        .slice(0, specifier.startsWith("@") ? 2 : 1)
        .join("/");
      const key = dirname(filename) + "\0" + name;
      let hit = importedSources.get(key);
      if (hit === undefined) {
        hit = null;
        for (let dir = dirname(filename); ; dir = dirname(dir)) {
          const pkg = join(dir, "node_modules", name);
          if (existsSync(join(pkg, "package.json"))) {
            hit = sourcePackage(join(pkg, "package.json"))?.name ?? null;
            break;
          }
          if (dirname(dir) === dir) break;
        }
        importedSources.set(key, hit);
      }
      if (hit) found.add(hit);
    }
    return [...found].sort();
  };
  // ZERO CALLSITE (`facts-callsite.ts` `ContextOptions.external`): a module outside the walk an app module imports —
  // null when it holds no context app code could provide or read: the reactivity / runtime packages (their own tokens
  // are internal; `Suspense` / `Async` / `resource` / `lazy` and the runtime router are pseudo-tokens of their own),
  // assets, npm packages without an `@rivetjs/*` dependency; else its pseudo-token.
  const rivetDeps = new Map<string, boolean>(); // "<dir>\0<package>" → its package.json names an `@rivetjs/*` dependency
  const contextExternal = (file: string, spec: string): string | null => {
    if (spec.startsWith("\0") || spec.startsWith("virtual:")) return "mod:" + spec;
    if (spec.includes("?") || /\.(css|scss|json|svg|png|jpe?g|gif|webp|avif|ico|woff2?|md|txt|mp[34]|webm)$/.test(spec)) return null;
    if (/^@rivetjs\/runtime\/(async|lazy)$/.test(spec)) return "!suspense";
    if (/^@rivetjs\/runtime\/router/.test(spec)) return "pkg:@rivetjs/router";
    if (/^@rivetjs\/(reactivity|runtime)(\/|$)/.test(spec)) return null;
    if (spec.startsWith(".") || spec.startsWith("/")) return "mod:" + resolve(dirname(file), spec);
    const name = spec
      .split("/")
      .slice(0, spec.startsWith("@") ? 2 : 1)
      .join("/");
    if (name.startsWith("@rivetjs/")) return "pkg:" + name;
    const key = dirname(file) + "\0" + name;
    let deps = rivetDeps.get(key);
    if (deps === undefined) {
      deps = true;
      for (let dir = dirname(file); ; dir = dirname(dir)) {
        const pkg = join(dir, "node_modules", name, "package.json");
        if (existsSync(pkg)) {
          const json = JSON.parse(readFileSync(pkg, "utf8")) as Record<string, Record<string, string> | undefined>;
          deps = [json.dependencies, json.peerDependencies, json.optionalDependencies].some((d) => d && Object.keys(d).some((k) => k.startsWith("@rivetjs/")));
          break;
        }
        if (dirname(dir) === dir) break;
      }
      rivetDeps.set(key, deps);
    }
    return deps ? "pkg:" + name : null;
  };

  function reset() {
    packages.clear();
    frameworkNames.clear();
    mergeScopes.clear();
    sources.clear();
    importedSources.clear();
    rivetDeps.clear();
  }
  return { appModule, frameworkJsx, classMergeScope, packageOf, sourcePackage, sourcePackagesOf, contextExternal, reset };
}
