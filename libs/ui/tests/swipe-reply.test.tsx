// DOM-target suite (happy-dom): `SwipeReply` with content of the app: own reactions, numbers, more buttons, state inside and outside.
// Fingers, the flight and the box: `libs/cdk/tests/swipe-reply.browser.test.tsx` and the ui-docs examples.
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { SwipeReply, useSwipeReply } = await import("../src/components/swipe-reply/index.ts");

// Nothing flies here: a reduced motion page.
Object.assign(window, {
  matchMedia: (query: string) => ({ matches: query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {} }),
});
globalThis.matchMedia = (window as unknown as { matchMedia: typeof matchMedia }).matchMedia;
// The fake browser keeps it on its window only.
globalThis.CSS ??= { escape: (text: string) => text } as typeof CSS;

const wait = (ms = 40) => new Promise((resolve) => setTimeout(resolve, ms));
const q = (selector: string) => document.querySelector(selector) as HTMLElement | null;
const words = (selector: string) => q(selector)?.textContent?.trim();

let shown: { unmount(): void } | undefined;
afterEach(() => {
  shown?.unmount();
  shown = undefined;
});

const REACTIONS = [
  { id: "clap", label: "Clap", icon: "👏" },
  { id: "cat", label: "Cat", icon: () => <img src="/cat.png" alt="" /> },
  { id: "tea", label: "Tea", icon: "🍵" },
];

test("an emoji and a picture, in the bar and on the message; more in the bar", async () => {
  const log: (string | null)[] = [];
  const reaction = signal<string | null>(null);
  shown = render(() => (
    <SwipeReply
      reactions={REACTIONS}
      reaction={reaction()}
      onReactionChange={(next) => (log.push(next), reaction.set(next))}
      renderBar={() => (
        <SwipeReply.Bar class="mine">
          <SwipeReply.Reactions>
            {(each) => (
              <SwipeReply.Reaction reaction={each().id}>
                {(state) => (
                  <>
                    {state.defaultChildren()}
                    <i>{state.isPicked() ? "yours" : ""}</i>
                  </>
                )}
              </SwipeReply.Reaction>
            )}
          </SwipeReply.Reactions>
          <SwipeReply.More onClick={() => log.push("more")} />
        </SwipeReply.Bar>
      )}
    >
      Hi
    </SwipeReply>
  ));
  const react = () => q("[data-slot=swipe-reply-react-button]")!.click();
  react();
  await wait();
  assert.equal(words("[data-reaction=clap] [data-reaction-icon]"), "👏");
  assert.equal(q("[data-reaction=cat] img")!.getAttribute("src"), "/cat.png");
  assert.equal(q("[data-reaction-more]")!.getAttribute("aria-label"), "More reactions");
  q("[data-reaction=cat]")!.click();
  await wait();
  assert.equal(q("[data-reaction-bar]"), null);
  assert.equal(q("[data-reaction-badge=cat] [data-reaction-icon] img")!.getAttribute("src"), "/cat.png");
  react();
  await wait();
  assert.equal(words("[data-reaction=cat] i"), "yours");
  assert.equal(words("[data-reaction=clap] i"), "");
  q("[data-reaction-more]")!.click();
  await wait();
  assert.equal(q("[data-reaction-bar]"), null);
  reaction.set("tea");
  await wait();
  assert.equal(words("[data-reaction-badge=tea]"), "🍵");
  assert.deepEqual(log, ["cat", "more"]);
});

test("numbers of several people: a press adds yours and takes it back", async () => {
  const reaction = signal<string | null>(null);
  const others: Record<string, number> = { clap: 2, tea: 0 };
  const counts = () => Object.fromEntries(REACTIONS.map(({ id }) => [id, (others[id] ?? 0) + (reaction() === id ? 1 : 0)]));
  shown = render(() => (
    <SwipeReply
      reactions={REACTIONS}
      reaction={reaction()}
      onReactionChange={(next) => reaction.set(next)}
      renderBadge={() => <SwipeReply.Counts counts={counts()} />}
    >
      Hi
    </SwipeReply>
  ));
  const all = () => [...document.querySelectorAll("[data-reaction-count]")].map((each) => each.textContent!.trim());
  assert.deepEqual(all(), ["👏2"]);
  assert.equal(document.querySelectorAll("[data-reaction-pill]").length, 1);
  assert.equal(document.querySelectorAll("[data-reaction-count=clap] > [data-reaction-plate]").length, 1);
  const clap = q("[data-reaction-count=clap]")!;
  assert.equal(clap.getAttribute("aria-label"), "Clap, 2");
  clap.click();
  await wait();
  assert.deepEqual(all(), ["👏3"]);
  assert.equal(clap.getAttribute("aria-pressed"), "true");
  assert.equal(clap.isConnected, true);
  reaction.set("cat");
  await wait();
  assert.deepEqual(all(), ["👏2", "1"]);
  q("[data-reaction-count=cat]")!.click();
  await wait();
  assert.deepEqual(all(), ["👏2"]);
});

test("own buttons beside Reply, state deep inside, a press the app refuses", async () => {
  const log: string[] = [];
  const Inside = () => {
    const message = useSwipeReply();
    return (
      <button type="button" id="inside" onClick={() => message.pick("heart")}>
        {message.reaction() ?? "none"}
      </button>
    );
  };
  let root: HTMLElement | undefined;
  shown = render(() => (
    <SwipeReply
      ref={(element: HTMLElement) => (root = element)}
      onReply={() => log.push("reply")}
      renderActions={(message) => (
        <SwipeReply.Actions>
          <SwipeReply.Action id="copy" aria-label="Copy" onClick={() => log.push("copy")}>
            C
          </SwipeReply.Action>
          <SwipeReply.ReplyButton onClick={(event) => log.length > 1 && event.preventDefault()}>R</SwipeReply.ReplyButton>
          <button type="button" id="open" aria-pressed={message.isOpen() ? "true" : "false"} onClick={() => message.open()} />
        </SwipeReply.Actions>
      )}
    >
      <Inside />
    </SwipeReply>
  ));
  assert.equal(root, q("[data-slot=swipe-reply]"));
  q("#copy")!.click();
  const reply = q("[data-slot=swipe-reply-reply-button]")!;
  assert.equal(reply.textContent, "R");
  reply.click();
  reply.click();
  assert.deepEqual(log, ["copy", "reply"]);
  q("#open")!.click();
  await wait();
  assert.equal(q("#open")!.getAttribute("aria-pressed"), "true");
  assert.ok(q("[data-reaction-bar]"));
  q("#inside")!.click();
  await wait();
  assert.equal(words("#inside"), "heart");
  assert.equal(q("[data-reaction-bar]"), null);
  assert.ok(q("[data-reaction-badge=heart]"));
});

test("quote: an own row, open without a text, the field after a wrapper gets the focus", async () => {
  const isOpen = signal(true);
  shown = render(() => (
    <form>
      <input id="search" />
      <div>
        <SwipeReply.Quote isOpen={isOpen()} author="Ola" onDismiss={() => isOpen.set(false)}>
          <SwipeReply.QuoteIcon />
          <img src="/pot.jpg" alt="" />
          <SwipeReply.QuoteBody>
            <SwipeReply.QuoteAuthor />
            <SwipeReply.QuoteText>Photo</SwipeReply.QuoteText>
          </SwipeReply.QuoteBody>
          <SwipeReply.QuoteDismiss>x</SwipeReply.QuoteDismiss>
        </SwipeReply.Quote>
      </div>
      <input id="answer" />
    </form>
  ));
  const box = q("[data-reply-quote]")!;
  assert.ok(box.hasAttribute("data-open"));
  assert.equal(words("[data-reply-quote-text]"), "OlaPhoto");
  q("[data-slot=swipe-reply-quote-dismiss]")!.click();
  await wait();
  assert.equal(box.hasAttribute("data-open"), false);
  assert.equal(words("[data-reply-quote-text]"), "OlaPhoto");
  assert.equal(document.activeElement, q("#answer"));
});

test("a part outside says its name", () => {
  assert.throws(() => render(() => <SwipeReply.Badge />), /SwipeReply\.Badge outside SwipeReply/);
  assert.throws(() => render(() => <SwipeReply.QuoteText />), /SwipeReply\.QuoteText outside SwipeReply\.Quote/);
});
