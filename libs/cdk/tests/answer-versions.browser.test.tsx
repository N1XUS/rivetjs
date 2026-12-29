// `attachAnswerVersions` in Chromium: which way the texts go, what stands below, a second press halfway, the first click of a page.
import { signal } from "@rivetjs/reactivity";
import { ref } from "@rivetjs/runtime/dom";
import { render } from "@rivetjs/runtime/testing";
import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { attachAnswerVersions, type AnswerVersionsController } from "../answer-versions/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const TEXTS = [40, 120, 80];
let motion: AnswerVersionsController | undefined;
let host: HTMLElement | undefined;
afterEach(async () => {
  motion?.destroy();
  motion = undefined;
  host?.remove();
  await userEvent.unhover(document.body);
});

function mount(dir: "ltr" | "rtl" = "ltr") {
  const shown = signal(0);
  const Demo = () => {
    const root = ref<HTMLDivElement>();
    const view = ref<HTMLDivElement>();
    const go = (to: number) => {
      const way = to > shown() ? 1 : -1;
      (motion ??= attachAnswerVersions(root()!, view()!)).before(way);
      shown.set(to);
    };
    return (
      <div ref={root} dir={dir} style={{ position: "relative", width: "300px" }}>
        <div ref={view} data-view>
          <p id="text" style={{ margin: 0, height: `${TEXTS[shown()]}px` }}>
            {`answer ${shown()}`}
          </p>
        </div>
        <footer>
          <button data-to="next" onClick={() => go(shown() + 1)}>
            Next
          </button>
          <button data-to="back" onClick={() => go(shown() - 1)}>
            Back
          </button>
        </footer>
      </div>
    );
  };
  const { container } = render(() => <Demo />);
  host = container as HTMLElement;
  document.body.append(host);
  const foot = host.querySelector("footer")!;
  const top = () => Math.round(foot.getBoundingClientRect().top - host!.firstElementChild!.getBoundingClientRect().top);
  const press = (to: string) => host!.querySelector<HTMLElement>(`[data-to=${to}]`)!.click();
  const copy = () => host!.querySelector<HTMLElement>("[inert]");
  return { top, press, copy, view: () => host!.querySelector<HTMLElement>("[data-view]")! };
}

const x = (element: Element) => new DOMMatrix(getComputedStyle(element).transform).e;

describe("answer versions", () => {
  // First in the file: a document has one first click.
  it("the page's first real click: the row below starts where it was", async () => {
    const { top } = mount();
    const seen: number[] = [];
    const button = host!.querySelector<HTMLElement>("[data-to=next]")!;
    button.addEventListener("click", ({ isTrusted }) => {
      expect(isTrusted).toBe(true);
      const look = () => {
        seen.push(top());
        if (seen.length < 40) requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await userEvent.click(button);
    await expect.poll(() => seen.length).toBe(40);
    expect(seen.at(-1)).toBe(120);
    expect(seen.filter((at) => at > 44 && at < 116).length).toBeGreaterThan(3);
  });

  it("a later one comes from the end, the old one leaves to the start and is gone", async () => {
    const { press, copy, view, top } = mount();
    press("next");
    await sleep(40);
    expect(copy()!.textContent).toBe("answer 0");
    expect(copy()!.querySelector("[id]")).toBeNull();
    expect(x(copy()!)).toBeLessThan(0);
    await sleep(80);
    expect(copy()).toBeNull();
    expect(x(view())).toBeGreaterThan(0);
    await sleep(600);
    expect(x(view())).toBe(0);
    expect(top()).toBe(120);
    expect(view().style.height).toBe("");
  });

  it("back, and right to left: the other way round", async () => {
    const { press, copy } = mount("rtl");
    press("next");
    await sleep(40);
    expect(x(copy()!)).toBeGreaterThan(0);
    await sleep(500);
    press("back");
    await sleep(40);
    expect(x(copy()!)).toBeLessThan(0);
  });

  it("a second press halfway: the row goes on from its place, one copy at a time", async () => {
    const { press, top } = mount();
    press("next");
    await sleep(70);
    const before = top();
    press("back");
    await Promise.resolve();
    await Promise.resolve();
    expect(Math.abs(top() - before)).toBeLessThan(12);
    expect(host!.querySelectorAll("[inert]").length).toBeLessThan(2);
    await sleep(700);
    expect(top()).toBe(40);
  });
});
