// Synthetic links (rows, tags, tree items: `data-href`, opened from JavaScript) follow the framework's URL rule: a dynamic
// `javascript:` / `vbscript:` / `data:` URL renders as `about:invalid#rivet`, as `href` on an `<a>` does. The opening
// helpers are covered in `browser/utilities.test.ts`, the press path in `grid-list.browser.test.tsx`.
import { test } from "vitest";
import assert from "node:assert/strict";
import { importModule, renderHtml } from "./server.ts";

const cases: [string, string, string][] = [
  [
    "GridList",
    `import { GridList, GridListItem } from "../grid-list/index.tsx";`,
    `<GridList aria-label="l"><GridListItem href={bad}>A</GridListItem><GridListItem href="/ok">B</GridListItem></GridList>`,
  ],
  [
    "Table",
    `import { Cell, Column, Row, Table, TableBody, TableHeader } from "../table/index.tsx";`,
    `<Table aria-label="l"><TableHeader><Column isRowHeader>N</Column></TableHeader><TableBody><Row href={bad}><Cell>A</Cell></Row><Row href="/ok"><Cell>B</Cell></Row></TableBody></Table>`,
  ],
  [
    "TagGroup",
    `import { Tag, TagGroup, TagList } from "../tag-group/index.tsx";`,
    `<TagGroup aria-label="l"><TagList><Tag href={bad}>A</Tag><Tag href="/ok">B</Tag></TagList></TagGroup>`,
  ],
  [
    "Tree",
    `import { Tree, TreeItem, TreeItemContent } from "../tree/index.tsx";`,
    `<Tree aria-label="l"><TreeItem textValue="A" href={bad}><TreeItemContent>A</TreeItemContent></TreeItem><TreeItem textValue="B" href="/ok"><TreeItemContent>B</TreeItemContent></TreeItem></Tree>`,
  ],
];

for (const [name, imports, jsx] of cases)
  test(`${name}: an unsafe link URL never reaches data-href`, async () => {
    const { Page } = await importModule<{ Page: () => unknown }>(
      `link-url-safety-${name.toLowerCase()}.tsx`,
      `${imports}\nconst bad = ["java\\tscript", "alert(1)"].join(":");\nexport function Page() { return ${jsx}; }`,
    );
    const html = (await renderHtml(() => Page())).replace(/<script[\s\S]*$/, "");
    const links = [...html.matchAll(/ data-href="([^"]*)"/g)].map((match) => match[1]);
    assert.deepEqual(links, ["about:invalid#rivet", "/ok"], html);
  });
