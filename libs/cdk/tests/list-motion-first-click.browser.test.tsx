// The first real mouse click of a page: the framework puts its changes into the page one task later (`_dispatch`), after the task the
// list looks for them in. A file of its own: there is one such click for each document.
import { signal } from "@rivetjs/reactivity";
import { For, ref } from "@rivetjs/runtime/dom";
import { render } from "@rivetjs/runtime/testing";
import { expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { attachListMotion } from "../list-motion/index.ts";

it("the page's first click adds a row: what stands below starts where it was", async () => {
  const motion = attachListMotion();
  const List = () => {
    const rows = signal(["a", "b"]);
    const list = ref<HTMLUListElement>();
    const add = () => {
      motion.before({ rows: list()! });
      rows.set([...rows(), "c"]);
    };
    return (
      <div>
        <button onClick={add}>Add</button>
        <ul ref={list} style={{ margin: 0, padding: 0 }}>
          <For each={rows()} by={(key) => key}>
            {(key) => (
              <li data-key={key()} style={{ height: "40px" }}>
                {key()}
              </li>
            )}
          </For>
        </ul>
        <footer>Below</footer>
      </div>
    );
  };
  const { container } = render(() => <List />);
  document.body.append(container);
  const foot = container.querySelector("footer")!;
  const before = foot.getBoundingClientRect().top;
  const seen: number[] = [];
  container.querySelector("button")!.addEventListener("click", ({ isTrusted }) => {
    expect(isTrusted).toBe(true);
    const look = () => {
      seen.push(foot.getBoundingClientRect().top - before);
      if (seen.length < 40) requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await userEvent.click(container.querySelector("button")!);
  await expect.poll(() => seen.length).toBe(40);
  expect(seen.at(-1)).toBeCloseTo(40, 0);
  // On the way, not there at once.
  expect(seen.filter((way) => way > 2 && way < 38).length).toBeGreaterThan(3);
  motion.destroy();
  // The real pointer goes back to the corner: left here, it would hover the pages of the tests that follow.
  const corner = document.createElement("i");
  corner.style.cssText = "position:fixed;inset:0 auto auto 0;width:2px;height:2px";
  document.body.append(corner);
  await userEvent.hover(corner);
  corner.remove();
  (container as Element).remove();
});
