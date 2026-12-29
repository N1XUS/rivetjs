// DOM-target suite (happy-dom): `StoryViewer` with content of the app: changes while it is open, parts, the hook, opened from outside.
// Fingers, clock and motion: `libs/cdk/tests/story-viewer.browser.test.tsx` and the ui-docs examples.
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { StoryViewer, useStoryViewer } = await import("../src/components/story-viewer/index.ts");

// Nothing flies here: a reduced motion page.
Object.assign(window, {
  matchMedia: (query: string) => ({ matches: query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {} }),
});
globalThis.matchMedia = (window as unknown as { matchMedia: typeof matchMedia }).matchMedia;
// happy-dom measures nothing.
Element.prototype.getBoundingClientRect = function (this: Element) {
  return { left: 10, top: 10, width: 80, height: 40, right: 90, bottom: 50, x: 10, y: 10, toJSON() {} } as DOMRect;
};

const wait = (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector: string) => document.querySelector(selector) as HTMLElement | null;
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const words = (selector: string) => q(selector)?.textContent?.trim();
const key = (name: string) =>
  (document.activeElement ?? document.body).dispatchEvent(
    new (window as unknown as { KeyboardEvent: typeof KeyboardEvent }).KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }),
  );
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";
const mia = { id: "mia", name: "Mia", image: PNG, items: [{ src: PNG, text: "Sand" }] };
const kai = { id: "kai", name: "Kai", image: PNG, items: [{ src: PNG, text: "Cherries" }] };

let shown: { unmount(): void } | undefined;
afterEach(() => {
  shown?.unmount();
  shown = undefined;
});

test("a story that changes while it is open: new words, a new picture, somebody new before it", async () => {
  const stories = signal([mia, kai]);
  shown = render(() => <StoryViewer stories={stories()} />);
  q("[data-story-trigger=mia]")!.click();
  await wait();
  assert.equal(words("[data-slot=story-viewer-caption]"), "Sand");
  const picture = q("[data-story-picture] img");
  stories.set([
    {
      ...mia,
      items: [
        { src: PNG, text: "Sand, 12 likes" },
        { src: PNG, text: "Sun" },
      ],
    },
    kai,
  ]);
  await wait();
  assert.equal(words("[data-slot=story-viewer-caption]"), "Sand, 12 likes");
  assert.equal(q("[data-story-picture] img"), picture);
  assert.equal(picture!.getAttribute("alt"), "Sand, 12 likes");
  assert.equal(all("[data-story-bar]").length, 2);
  stories.set([{ ...kai, id: "ines", name: "Ines" }, ...stories()]);
  await wait();
  assert.equal(q("[role=dialog]")!.getAttribute("aria-label"), "Mia's story");
  key("ArrowRight");
  await wait();
  assert.equal(words("[data-slot=story-viewer-caption]"), "Sun");
});

test("an item of the app: a vote shows, what holds it stays, its buttons work", async () => {
  const poll = (votes: number) => ({ id: "mia", name: "Mia", items: [{ text: "Tea or coffee?", votes }, { votes: 0 }] });
  const stories = signal([poll(3)]);
  let made = 0;
  shown = render(() => (
    <StoryViewer
      stories={stories()}
      renderItem={(item, state) => {
        made++;
        return (
          <div class="poll" data-at={state.index()}>
            <b>{item().votes}</b>
            <button
              type="button"
              onClick={() => {
                stories.set([poll(item().votes + 1)]);
                state.setPaused(true);
              }}
            >
              Tea
            </button>
            <button type="button" onClick={state.next}>
              Next
            </button>
            <i>{state.isCurrent() ? "now" : "soon"}</i>
          </div>
        );
      }}
    />
  ));
  q("[data-story-trigger]")!.click();
  await wait();
  assert.equal(made, 2);
  const first = q(".poll")!;
  const [vote, next] = all("[data-current] .poll button");
  vote!.click();
  await wait();
  assert.equal(words("[data-current] .poll b"), "4");
  assert.equal(q("[data-slot=story-viewer-pause]")!.getAttribute("aria-label"), "Go on");
  assert.equal(q(".poll"), first);
  assert.equal(all(".poll").length, 2);
  assert.deepEqual(
    all(".poll i").map((each) => each.textContent),
    ["now", "soon"],
  );
  next!.click();
  await wait();
  assert.deepEqual(
    all(".poll").map((each) => each.dataset["at"]),
    ["1"],
  );
  assert.equal(words(".poll i"), "now");
});

test("own header, footer and controls, and a component of the app deep inside of them", async () => {
  const Counter = () => {
    const state = useStoryViewer();
    return (
      <em>
        {state.index() + 1} of {state.count()}
      </em>
    );
  };
  const isMuted = signal(false);
  shown = render(() => (
    <StoryViewer
      stories={[{ ...mia, items: [...mia.items, { src: PNG, text: "Sun" }] }, kai]}
      labels={{ close: "Schließen", pause: "Anhalten", play: "Weiter", story: (name) => `Story von ${name}` }}
      frameClass="mine"
      renderPage={(state) => (
        <>
          <StoryViewer.Header class="top">
            <StoryViewer.Who>
              {(who) => (
                <>
                  {who.defaultChildren()}
                  <time>{state.story().name === "Mia" ? "2 h ago" : "Yesterday"}</time>
                </>
              )}
            </StoryViewer.Who>
            <Counter />
            <StoryViewer.Bars />
          </StoryViewer.Header>
          <StoryViewer.Footer>
            <StoryViewer.Caption />
            <input aria-label="Answer" />
          </StoryViewer.Footer>
        </>
      )}
      renderControls={() => (
        <StoryViewer.Controls>
          <button type="button" id="mute" onClick={() => isMuted.set(!isMuted())}>
            {isMuted() ? "Sound on" : "Sound off"}
          </button>
          <StoryViewer.Pause>{(state) => <b>{state.isPaused() ? "go" : "stop"}</b>}</StoryViewer.Pause>
          <StoryViewer.Close />
        </StoryViewer.Controls>
      )}
    />
  ));
  assert.equal(q("[data-story-trigger=mia]")!.getAttribute("aria-label"), "Story von Mia");
  q("[data-story-trigger=mia]")!.click();
  await wait();
  assert.equal(q("[role=dialog]")!.classList.contains("mine"), true);
  assert.equal(words(".top em"), "1 of 2");
  assert.equal(words("[data-slot=story-viewer-who]"), "Mia2 h ago");
  assert.equal(q("[data-slot=story-viewer-who] img")!.getAttribute("src"), PNG);
  q("#mute")!.click();
  assert.equal(words("#mute"), "Sound on");
  assert.equal(q("[data-slot=story-viewer-pause]")!.getAttribute("aria-label"), "Anhalten");
  q("[data-slot=story-viewer-pause]")!.click();
  await wait();
  assert.equal(words("[data-slot=story-viewer-pause]"), "go");
  // Keys in a field are for the field.
  q("[data-slot=story-viewer-footer] input")!.focus();
  key("ArrowRight");
  await wait();
  assert.equal(words("[data-slot=story-viewer-caption]"), "Sand");
  q("[role=dialog]")!.focus();
  key("ArrowRight");
  await wait();
  assert.deepEqual([words("[data-slot=story-viewer-caption]"), words(".top em")], ["Sun", "2 of 2"]);
  key("ArrowRight");
  await wait();
  assert.equal(words("[data-slot=story-viewer-who]"), "KaiYesterday");
  q("[aria-label=Schließen]")!.click();
  await wait();
  assert.equal(q("[data-story-viewer]"), null);
});

test("own triggers: a badge beside ours, people without a picture, another round part, a click that is refused", async () => {
  shown = render(() => (
    <StoryViewer stories={[mia, { ...kai, image: undefined, isSeen: true }]}>
      <StoryViewer.Trigger story="mia">
        {(state) => (
          <>
            {state.defaultChildren()}
            <b class="badge">{state.isSeen() ? "" : "new"}</b>
          </>
        )}
      </StoryViewer.Trigger>
      <StoryViewer.Trigger story="kai" id="kai" />
      <StoryViewer.Trigger story="kai" id="own" onClick={(event) => event.preventDefault()}>
        <StoryViewer.Face>
          <i>KL</i>
        </StoryViewer.Face>
      </StoryViewer.Trigger>
    </StoryViewer>
  ));
  assert.equal(words("[data-story-trigger=mia] .badge"), "new");
  assert.equal(words("#kai [data-story-face]"), "K");
  assert.equal(q("#kai img"), null);
  assert.equal(q("#own [data-story-face]")!.className, "story-viewer__face");
  q("#own")!.click();
  await wait();
  assert.equal(q("[data-story-viewer]"), null);
  q("[data-story-trigger=mia]")!.click();
  await wait();
  key("Escape");
  await wait();
  assert.equal(words("[data-story-trigger=mia] .badge"), "");
});

test("opened from outside: a signal opens it, follows the person in sight and closes it", async () => {
  const openStory = signal<string | undefined>(undefined);
  const log: (string | undefined)[] = [];
  let element: HTMLElement | undefined;
  shown = render(() => (
    <StoryViewer stories={[mia, kai]} openStory={openStory} onOpenChange={(id) => log.push(id)} ref={(root: HTMLElement) => (element = root)}>
      <p>No faces here</p>
    </StoryViewer>
  ));
  await wait();
  assert.equal(element, q("[data-slot=story-viewer]"));
  openStory.set("mia");
  await wait();
  assert.equal(q("[role=dialog]")!.getAttribute("aria-label"), "Mia's story");
  key("ArrowRight");
  await wait();
  assert.equal(openStory(), "kai");
  openStory.set("mia");
  await wait();
  assert.equal(q("[role=dialog]")!.getAttribute("aria-label"), "Mia's story");
  openStory.set(undefined);
  await wait();
  assert.equal(q("[data-story-viewer]"), null);
  openStory.set("kai");
  await wait();
  key("Escape");
  await wait();
  assert.equal(openStory(), undefined);
  assert.deepEqual(log, ["kai", undefined]);
});

test("open from the start, and a part outside says its name", async () => {
  shown = render(() => <StoryViewer stories={[mia, kai]} openStory="kai" onOpenChange={() => {}} />);
  await wait();
  assert.equal(q("[role=dialog]")!.getAttribute("aria-label"), "Kai's story");
  shown.unmount();
  shown = undefined;
  assert.throws(() => render(() => <StoryViewer.Pause />), /StoryViewer\.Pause outside StoryViewer/);
});
