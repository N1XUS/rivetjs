// DOM suite on happy-dom: ModelPicker, EffortSlider, ContextMeter, ArtifactCard. What a choice says and to whom, sums, own parts, other words.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
// Texts and numbers change at once.
globalThis.matchMedia = ((media: string) => ({
  media,
  matches: /reduce/.test(media),
  addEventListener() {},
  removeEventListener() {},
})) as unknown as typeof matchMedia;

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { ModelPicker, useModelPicker } = await import("../src/components/model-picker/index.ts");
const { EffortSlider } = await import("../src/components/effort-slider/index.ts");
const { ContextMeter, useContextMeter } = await import("../src/components/context-meter/index.ts");
const { ArtifactCard } = await import("../src/components/artifact-card/index.ts");

const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const press = (element: Element | null | undefined) => {
  assert.ok(element, "nothing to press");
  (element as HTMLElement).click();
};
const models = [
  { id: "quick", name: "Quick", description: "Answers fast" },
  { id: "deep", name: "Deep" },
];

test("effort slider: words of the level, own levels, and a value that is a level's id", async () => {
  const value = signal("low");
  const { container, unmount } = render(() => (
    <EffortSlider
      value={value}
      levels={[
        { id: "low", label: "Мало" },
        { id: "max", label: "Усе", badge: "Дорого", tone: "ultra" },
      ]}
    />
  ));
  const input = container.querySelector<HTMLInputElement>("input[type=range]")!;
  assert.equal(input.getAttribute("aria-valuetext"), "Мало");
  input.value = "1";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await wait();
  assert.equal(value(), "max");
  assert.equal(input.getAttribute("aria-valuetext"), "Усе, Дорого");
  assert.equal(container.querySelector(".effort-slider")!.getAttribute("data-tone"), "ultra");
  unmount();
});

test("model picker: the button says the choice, picking a row tells the app, a hook reads it inside", async () => {
  const asked: string[] = [];
  const Ours = () => {
    const picker = useModelPicker();
    return <i id="ours">{`${picker.model().id}/${picker.level()?.id}`}</i>;
  };
  const { container, unmount } = render(() => (
    <ModelPicker models={models} defaultEffort="high" onModelChange={(id) => asked.push(id)} labels={{ trigger: (model, level) => `${model} + ${level}` }}>
      <ModelPicker.Trigger />
      <Ours />
      <ModelPicker.Popover />
    </ModelPicker>
  ));
  const button = container.querySelector<HTMLElement>(".model-picker__trigger")!;
  assert.equal(button.getAttribute("aria-label"), "Quick + High");
  press(button);
  await wait(20);
  const rows = [...document.querySelectorAll<HTMLElement>('[role="option"]')];
  assert.equal(rows.length, 2);
  assert.equal(rows[0]!.getAttribute("aria-selected"), "true");
  press(rows[1]);
  await wait(20);
  assert.deepEqual(asked, ["deep"]);
  assert.equal(button.getAttribute("aria-label"), "Deep + High");
  assert.equal(container.querySelector("#ours")!.textContent, "deep/high");
  unmount();
});

test("model picker without effort has no slider", async () => {
  const { container, unmount } = render(() => <ModelPicker models={models} levels={null} defaultOpen />);
  await wait(20);
  assert.equal(document.querySelectorAll(".effort-slider").length, 0);
  assert.equal(container.querySelector(".model-picker__trigger")!.getAttribute("aria-label"), "Model: Quick");
  unmount();
});

test("context meter: sums, a removed file, a cleanup that says what it gave back", async () => {
  const files = signal([
    { id: "a", name: "a.pdf", tokens: 60_000, isRemovable: true },
    { id: "b", name: "b.pdf", tokens: 30_000, isRemovable: true },
  ]);
  const talk = signal(84_000);
  let finish = () => {};
  const Left = () => {
    const meter = useContextMeter();
    return <i id="left">{String(meter.left())}</i>;
  };
  const { container, unmount } = render(() => (
    <ContextMeter
      parts={[
        { id: "files", name: "Files", items: files() },
        { id: "talk", name: "Conversation", tokens: talk() },
      ]}
      limit={200_000}
      cleanupAt={180_000}
      defaultOpen
      onRemoveItem={(part, id) => {
        assert.equal(part, "files");
        files.set(files().filter((file) => file.id !== id));
      }}
      onCleanup={() => new Promise<void>((done) => (finish = done)).then(() => void talk.set(4_000))}
    >
      <ContextMeter.Trigger />
      <Left />
      <ContextMeter.Popover />
    </ContextMeter>
  ));
  await wait(20);
  const text = (selector: string) => document.querySelector(selector)?.textContent;
  assert.equal(container.querySelector("#left")!.textContent, "6000");
  assert.equal(text(".context-meter__title"), "Nearly full");
  assert.equal(text(".context-meter__used"), "174K of 200K");
  assert.equal(container.querySelector(".context-meter__trigger")!.getAttribute("data-full"), "true");

  press(document.querySelector("button.context-meter__row"));
  await wait(40);
  press(document.querySelector('[aria-label="Take out a.pdf"]'));
  await wait(20);
  assert.equal(document.querySelector('[aria-label="Take out a.pdf"]'), null);
  assert.equal(text(".context-meter__used"), "114K of 200K");
  assert.equal(text(".context-meter__title"), "Plenty of room");

  press(document.querySelector(".context-meter__cleanup"));
  await wait(20);
  assert.equal(text(".context-meter__remaining"), "Cleaning up");
  finish();
  await wait(40);
  assert.equal(text(".context-meter__remaining"), "80K freed");
  await wait(2300);
  assert.equal(text(".context-meter__remaining"), "146K until cleanup");
  unmount();
});

test("ArtifactCard: written parts replace the usual ones, none is drawn twice", () => {
  const { container, unmount } = render(() => (
    <ArtifactCard title="Shopping list" icon={<b id="own-icon">B</b>} defaultOpen>
      <ArtifactCard.Head />
      <ArtifactCard.Open />
      <ArtifactCard.Actions>
        <button type="button">Copy</button>
      </ArtifactCard.Actions>
      <ArtifactCard.Body>Bread</ArtifactCard.Body>
    </ArtifactCard>
  ));
  const count = (selector: string) => container.querySelectorAll(selector).length;
  assert.equal(count("[data-artifact-head]"), 1);
  assert.equal(count("[data-artifact-open]"), 1);
  assert.equal(count("#own-icon"), 1);
  // Own actions replace Close as well.
  assert.equal(count("[data-artifact-close]"), 0);
  assert.equal(container.querySelector(".artifact-card__actions")?.textContent, "Copy");
  assert.equal(container.querySelector("[data-artifact-body]")?.textContent, "Bread");
  unmount();
});

test("ArtifactCard: a function gets the state, words of the app, the page is there only while it is open", () => {
  const Card = (props: { defaultOpen?: boolean }) => (
    <ArtifactCard.Frame class="room">
      <ArtifactCard title="Plan" description="2 pages" defaultOpen={props.defaultOpen} labels={{ open: (title: string) => `Show ${title}` }}>
        {(card) => (
          <>
            <ArtifactCard.Head />
            <ArtifactCard.Open />
            <ArtifactCard.Body>Text</ArtifactCard.Body>
            <b id="state">{card.isOpen() ? "open" : "shut"}</b>
          </>
        )}
      </ArtifactCard>
    </ArtifactCard.Frame>
  );
  for (const isOpen of [false, true]) {
    const { container, unmount } = render(() => <Card defaultOpen={isOpen} />);
    const find = (part: string) => container.querySelector<HTMLElement>(`[data-artifact-${part}]`);
    assert.match(find("frame")!.className, /artifact-card__frame room/);
    assert.equal(find("open")!.getAttribute("aria-label"), "Show Plan");
    assert.match(find("head")!.textContent!, /Plan2 pages/);
    assert.equal(container.querySelector("#state")!.textContent, isOpen ? "open" : "shut");
    assert.equal(find("body")?.textContent, isOpen ? "Text" : undefined);
    assert.equal(find("surface")!.getAttribute("role"), isOpen ? "dialog" : "group");
    unmount();
  }
});

test("ArtifactCard: own icon on Open, own word on Close, the title names the page", () => {
  const { container, unmount } = render(() => (
    <ArtifactCard title="Plan" defaultOpen labels={{ close: "Back" }}>
      <ArtifactCard.Head />
      <ArtifactCard.Open class="whole">
        <i id="own" />
      </ArtifactCard.Open>
      <ArtifactCard.Actions />
    </ArtifactCard>
  ));
  const open = container.querySelector("[data-artifact-open]")!;
  assert.match(open.className, /artifact-card__open whole/);
  assert.ok(open.querySelector("#own"));
  assert.equal(open.querySelector("svg"), null);
  assert.equal(container.querySelector("[data-artifact-close]")!.getAttribute("aria-label"), "Back");
  const name = container.querySelector("[data-artifact-surface]")!.getAttribute("aria-labelledby")!;
  assert.equal(document.getElementById(name)!.textContent, "Plan");
  unmount();
});
