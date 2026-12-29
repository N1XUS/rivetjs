import { expect, it } from "vitest";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { Sidebar, useSidebarPages } from "../src/components/sidebar/index.ts";

/** Reads the pages from deep inside, as a row that leads to another page does. */
const Reader = () => <b>{useSidebarPages().activeValue()}</b>;

it("hands the pages to rows inside groups and menus on the server", async () => {
  const html = await renderToString(() => (
    <Sidebar.Pages defaultValue="one">
      <Sidebar.Page value="one">
        <Sidebar.Group>
          <Sidebar.Menu>
            <Sidebar.MenuItem>
              <Reader />
            </Sidebar.MenuItem>
          </Sidebar.Menu>
        </Sidebar.Group>
      </Sidebar.Page>
    </Sidebar.Pages>
  ));
  expect(html).toContain("<b>one</b>");
});
