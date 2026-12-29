// A failing `assert.equal(document.querySelector("…"), null)` must not print the element. Node's assert inspects both sides 1000 levels deep and
// runs their getters; a happy-dom node leads to its whole window, which took 140 GB in 40 seconds (2026-12-25). When a side is a DOM node, the
// comparison fails with a short description of it instead. What passes and what fails stays the same.
import assert from "node:assert";

const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && typeof (value as Node).nodeType === "number" && typeof (value as Node).nodeName === "string";

const describe = (value: unknown): string => {
  if (!isNode(value)) return typeof value === "object" && value !== null ? Object.prototype.toString.call(value) : String(value);
  const html = (value as Element).outerHTML ?? `${value.nodeName} ${JSON.stringify(value.textContent)}`;
  return html.length > 300 ? `${html.slice(0, 300)}…` : html;
};

type Compare = (actual: unknown, expected: unknown, ...message: (string | Error)[]) => void;
type Assert = Record<string, unknown>;

const guard = (target: Assert, name: string, passes: (a: unknown, b: unknown) => boolean): void => {
  const original = target[name] as Compare;
  const guarded: Compare = function (actual, expected, ...rest) {
    if (!isNode(actual) && !isNode(expected)) return original.call(target, actual, expected, ...rest);
    if (passes(actual, expected)) return;
    const [message] = rest;
    if (message instanceof Error) throw message;
    const error = new Error(`${message ? `${message}\n` : ""}assert.${name}\nactual:   ${describe(actual)}\nexpected: ${describe(expected)}`);
    error.name = "AssertionError";
    Error.captureStackTrace(error, guarded);
    throw error;
  };
  target[name] = guarded;
};

const installed = Symbol.for("rivet.assert-nodes");
const strict = assert.strict as unknown as Assert & { [installed]?: true };
if (!strict[installed]) {
  strict[installed] = true;
  const loose = assert as unknown as Assert;
  for (const name of ["equal", "strictEqual"]) guard(strict, name, Object.is);
  for (const name of ["notEqual", "notStrictEqual"]) guard(strict, name, (a, b) => !Object.is(a, b));
  if (loose !== strict) {
    guard(loose, "strictEqual", Object.is);
    guard(loose, "notStrictEqual", (a, b) => !Object.is(a, b));
    guard(loose, "equal", (a, b) => a == b);
    guard(loose, "notEqual", (a, b) => a != b);
  }
}
