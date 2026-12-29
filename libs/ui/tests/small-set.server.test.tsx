// Server suite: `TicketStub`, `ZoomTile`, `Tour` and `StoryViewer` at rest.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { StoryViewer } from "../src/components/story-viewer/index.ts";
import { TicketStub } from "../src/components/ticket-stub/index.ts";
import { Tour } from "../src/components/tour/index.ts";
import { ZoomTile } from "../src/components/zoom-tile/index.ts";

const plain = (html: string): string => html.replace(/<!--.*?-->/g, "");
const Ticket = (props: { isTorn?: boolean; isDisabled?: boolean }) => (
  <TicketStub class="mine" {...props} labels={{ used: "On board" }}>
    <TicketStub.Main>Skye</TicketStub.Main>
    <TicketStub.Stub>Tear here</TicketStub.Stub>
  </TicketStub>
);

test("ticket stub SSR: whole, with a button that comes off and a silent status", async () => {
  const html = plain(await renderToString(() => <Ticket />));
  assert.match(html, /class="ticket-stub mine"/);
  assert.match(html, /data-state="whole"/);
  assert.doesNotMatch(html, /data-torn/);
  assert.match(html, /<button[^>]*data-ticket-part[^>]*>Tear here<\/button>/);
  assert.match(html, /aria-hidden="true"[^>]*data-ticket-stamp[^>]*>On board</);
  assert.match(html, /role="status"[^>]*><\/div>/);
});

test("ticket stub SSR: used before, the stub has fallen", async () => {
  const html = plain(await renderToString(() => <Ticket isTorn />));
  assert.match(html, /data-state="used"/);
  assert.match(html, /data-torn/);
  assert.match(plain(await renderToString(() => <Ticket isDisabled />)), /<button[^>]*\bdisabled\b/);
});

test("ticket stub SSR: a stamp of an app stands in the ticket, ours after it", async () => {
  const html = plain(
    await renderToString(() => (
      <TicketStub isDisabled style={{ color: "red" }}>
        <TicketStub.Main>
          Skye
          <TicketStub.Stamp class="logo">14 June</TicketStub.Stamp>
          <TicketStub.Spinner>…</TicketStub.Spinner>
        </TicketStub.Main>
        <TicketStub.Stub disabled={false}>Tear</TicketStub.Stub>
      </TicketStub>
    )),
  );
  assert.match(html, /class="ticket-stub__stamp logo"[^>]*data-ticket-stamp[^>]*>14 June</);
  assert.ok(html.indexOf("14 June") < html.indexOf("data-default"));
  assert.match(html, /<button[^>]*\bdisabled\b/);
  await assert.rejects(async () => renderToString(() => <TicketStub.Stamp />), /TicketStub\.Stamp outside TicketStub/);
});

test("zoom tile SSR: the content and a named button over it", async () => {
  const html = plain(
    await renderToString(() => (
      <ZoomTile label="Zoom the map" id="map">
        {(isNear) => <i>{isNear() ? "near" : "far"}</i>}
      </ZoomTile>
    )),
  );
  assert.match(html, /class="zoom-tile"[^>]*id="map"|id="map"[^>]*class="zoom-tile"/);
  assert.match(html, /<i>far<\/i>/);
  assert.match(html, /<button[^>]*aria-label="Zoom the map"/);
  assert.match(html, /aria-expanded="false"/);
});

test("tour SSR: nothing", async () => {
  assert.equal(plain(await renderToString(() => <Tour steps={[{ target: "#a", title: "A", text: "B" }]} isOpen={false} />)).includes("tour"), false);
});

test("story viewer SSR: the faces, named, one of them seen; no viewer", async () => {
  const stories = [
    { id: "mia", name: "Mia", image: "/mia.webp", items: [{ src: "/a.webp" }] },
    { id: "kai", name: "Kai", image: "/kai.webp", items: [{ src: "/b.webp" }], isSeen: true },
  ];
  const html = plain(await renderToString(() => <StoryViewer stories={stories} labels={{ story: (name) => `Story of ${name}` }} />));
  assert.match(html, /<button[^>]*aria-label="Story of Mia"/);
  assert.equal(html.match(/data-seen/g)?.length, 1);
  assert.match(html, /src="\/kai\.webp"/);
  assert.doesNotMatch(html, /role="dialog"|\/a\.webp/);
});
