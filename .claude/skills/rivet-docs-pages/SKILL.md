---
name: rivet-docs-pages
description: Use when writing, extending, reviewing or auditing a component page or its examples in apps/ui-docs (content/components/*.md, examples/*) - a new component needs its page, an option or part has no example, readers cannot see how to customise something, an example is too long or shows several things at once, or pages of a set look different from each other.
---

# Rivet component pages

A page answers three readers: "what is it" (first example), "how do I do X" (one small example per X), "what is it called" (reference). A story shows that a component is good; a small example is what people copy. A page needs both.

What the API must allow is `rivet-component-architecture`; finding outdated text is `rivet-docs-sweep`. Rules of the site (steps, images, gaps): `apps/ui-docs/CLAUDE.md`, step types: `libs/docs-kit/define.ts`.

## Order of work

1. Read the component's types and one shipped page of the same kind: `button.md` (one control), `select.md` (parts and data), `modal.md` (parts and behaviour).
2. Fill in the example table (below). A row without an example needs a reason.
3. Write the examples, then the page around them in the order of the outline.
4. `node .claude/skills/rivet-docs-pages/scripts/check-page.mjs <component…>`: options no example shows, missing sections, long examples.
5. Build and look: `node libs/docs-kit/cli.ts check-examples apps/ui-docs <id…>` (about 2.2 GB, one at a time), each frame light and dark, at 390 px.

## The example table (required, before writing)

| Kind | Example id | Leave out only when |
| --- | --- | --- |
| Default: one component, real data, the options most apps set | `<name>-basic` | never, stands under Usage |
| Each look: variants, sizes, colours, orientation | `<name>-variants`, `-sizes` | there is one look |
| Disabled, and each other state a person can meet: loading, empty, failed, read only. Still pictures of them side by side: `<name>-states`; a state with its own action (try again) gets its own | `<name>-disabled`, … | the prop does not exist |
| Controlled: a signal of the app, a value next to it, a button outside that sets it | `<name>-controlled` | it holds no state |
| Each remaining option of the API table | own example, or two that belong together | it cannot be seen (no vibration, a callback): one sentence in Decisions |
| One piece replaced: own item, icon, value (function child) | `<name>-custom-<piece>` | nothing is replaceable: that is a finding for the architecture audit |
| Own layout from the parts | `<name>-custom-layout` | there are no parts |
| Restyled by classes and variables | `<name>-custom-styles`, stands under Customization | never |
| In a form, other language, right to left | `<name>-form`, `<name>-languages` | it sends no value, has no words or numbers |
| A story: with two or three other components, real data. A story that stands on another component's page is linked, not repeated | `<name>-<scene>` | never; one to three, last in Examples |

## Outline of the page

1. **Frontmatter**: `title`, `description` (≤ 160 characters), `template: reference`, `status: experimental`, `related`.
2. **Intro**, one or two sentences: what for and when. Then the link to its cdk page.
3. **Usage**: the `import` line in a `tsx` fence, then `::example{id=<name>-basic}`.
4. **Anatomy**: every part once, in its place, nothing invented around it. Then what is drawn without children, and a table of the data's fields if it takes data.
5. **Examples**: one `###` per example in the order of the table. Heading = the words somebody searches for ("Disabled", "Custom Day", "Controlled"), for a story what happens in it ("When the bank says no"). Text under it only if the example does not say it itself.
6. **Customization**: `### Tailwind CSS` (`<name>-custom-styles`) and `### Global CSS` (an `@layer components` fence with the classes and CSS variables; a variable the component sets on itself does not take a value from a parent, look at its stylesheet).
7. **Decisions**: what it does by itself that a reader could take for a bug. No reasons for the design.
8. **Styling Reference**: CSS Classes, CSS Variables, Data Attributes.
9. **API Reference**: link to the full module API, one table per part, then the state a function child gets, the hook, `labels` with their English defaults in a table with the head `Label`.
10. **Accessibility**: keys, what is announced, reduced motion, without JavaScript.
11. **Related Components**: one list, each with the reason to go there. Live combinations are stories in Examples, not a second list of links.

## An example

```ts
// examples/delivery-picker-disabled/example.ts
export default defineExample({
  title: "DeliveryPicker: Disabled",
  summary: "The choice can be read, but not changed.", // what to look at or try, one sentence
  tags: ["delivery-picker"],
  status: "experimental",
  frame: { height: 420, auto: true }, // near the real height; `auto` when the content grows or wraps, not for popovers
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["[data-slot='delivery-picker']", "data-disabled", "true"] }],
});
```

- One idea, readable without scrolling: up to about 50 lines, data included. Longer data goes in its own file and `show`. Only a story may be longer, up to 120.
- Files: `example.ts`, `src/routes/index.tsx`, `src/styles.css` (copy it from an example beside it).
- Several of one component whose name is only spoken: write the name next to each.
- The demo is a named function between `// #region demo` and `// #endregion`, the page around it centres it. Only what a reader would copy is inside.
- Written like an app: public imports only, `class`, signals, lucide icons, no `data-*` or class names of ours as hooks in the code people copy (`test` steps may use them). If the example cannot be written that way, the API has a gap: report it, do not work around it.
- Shows what its title says without a click where possible; two states side by side beat a toggle.
- English, real copy, no greetings. Other languages only in the example about language.
- `test`: the state after the action that gives the example its name, not only that something is there.
- Ids stay `<component>-<what>`; `basic`, `controlled`, `disabled`, `custom-styles` have the same name on every page.

## Audit format

`check-page.mjs --all-new` prints the measurable part. Per component one row, worst first:

| Component | Example kinds missing | Options never shown | Page sections missing | Blocked by API |
| --- | --- | --- | --- | --- |

"Blocked by API" names the row of the architecture audit that has to land first: do not write an example for a part that will change.

## Common mistakes

- Two or three polished stories and nothing else: readers find no "Disabled", no "Controlled", no "Custom item" (most of the 78 pages of December 2026).
- The first example is the biggest one. Usage is the plain case, the story comes last.
- Usage without the import line.
- "Without children all parts are there", but no example with children.
- "With other components" and "Related Components" with the same links.
- An option only in the API table.
