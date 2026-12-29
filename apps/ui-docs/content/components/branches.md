---
title: Branches
description: "The history of a repository as lines and dots, with branches to switch, merge and put away."
template: reference
status: experimental
related: [components/diff-review, components/timeline, components/checkpoint]
---

Shows commits and the branches they are on, and asks your app to switch, merge, commit or undo. It holds no history of its own: you give it plain data and draw the next picture by giving it new data. The picture as data and the behaviour without a look are in [`@rivetjs/cdk/branches`](https://cdk.rivetjs.severyn.pro/foundations/branches/).

## Usage

```tsx
import { Branches } from "@rivetjs/ui/branches";
```

::example{id=branches-basic}

## Anatomy

```tsx
import { Branches } from "@rivetjs/ui/branches";

const commits = [{ id: "b8846fc", title: "Show delays in amber", branch: "main", parents: [] }];

export default () => (
  <Branches branches={[{ name: "main", tip: "b8846fc" }]} commits={commits} current="main" repository="ferry-times">
    <Branches.Header>
      <Branches.Icon />
      <Branches.Repository />
      <Branches.Current />
      <Branches.Undo />
    </Branches.Header>
    <Branches.Graph>
      {(commit) => (
        <Branches.Commit commit={commit()}>
          <Branches.Text>
            <Branches.Title />
            <Branches.Description />
          </Branches.Text>
          <Branches.Names>
            {(end) => (end().type === "fold" ? <Branches.Fold branch={end().branch} /> : <Branches.Name branch={end().branch} />)}
          </Branches.Names>
          <Branches.Actions>
            <Branches.BranchHere />
            <Branches.CopyId />
          </Branches.Actions>
        </Branches.Commit>
      )}
    </Branches.Graph>
    <Branches.Footer>
      <Branches.Status />
      <Branches.Buttons>
        <Branches.SideButton />
        <Branches.MainButton />
      </Branches.Buttons>
    </Branches.Footer>
  </Branches>
);
```

Without children all of them are there. `Undo` needs `onUndo`, `BranchHere` needs `onBranch`.

A commit:

| Field         | Type                     | Description                                                                                                                            |
| ------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `id`          | `string`                 | Stays the same while the commit only changes or moves.                                                                                 |
| `title`       | `string`                 | The first line.                                                                                                                        |
| `description` | `string`                 | The second line: who and when, for example.                                                                                            |
| `branch`      | `string`                 | Name of the branch it was made on.                                                                                                     |
| `parents`     | `readonly string[]`      | Ids of the commits it stands on. The second one makes it a merge. A parent that is not in the list lets the line run on to the bottom. |
| `state`       | `"empty"` \| `"stopped"` | `"empty"`: a new branch without a commit; give the first real commit the same id. `"stopped"`: a merge that waits for an answer.       |

A branch has a `name`, the id of its last commit as `tip`, and a `color` if it should not take the next of the five.

## Examples

### Graph Only

::example{id=branches-graph-only}

### Disabled

::example{id=branches-disabled}

### Controlled

`opened` and `folded` are values, accessors or two-way Signals. To set only the start use `defaultOpened` and `defaultFolded`, to only hear of changes `onOpenedChange` and `onFoldedChange`.

::example{id=branches-controlled}

### A merge that stops

Give the merge commit the state `"stopped"` and say in its `description` what is wrong. The two buttons become Cancel and Resolve.

::example{id=branches-stopped}

### Long history

::example{id=branches-long-history}

### Custom Commit

::example{id=branches-custom-commit}

### Custom Actions

`openRows` says how much an open commit grows, for all of them or for each.

::example{id=branches-custom-actions}

### Custom Layout

::example{id=branches-custom-layout}

### Languages

::example{id=branches-languages}

### Files that differ

::example{id=branches-conflict}

## Customization

### Tailwind CSS

::example{id=branches-custom-styles}

### Global CSS

```css
@layer components {
  .branches {
    --branches-line-1: light-dark(#0b8577, #3ecfb8);
    --branches-row: 52px;
  }

  .branches__name {
    font-size: 14px;
  }
}
```

## Decisions

- Give it the commits in the order they should stand. It does not sort by date.
- Pressing a name asks for `onSwitch`. Dragging it begins after 6 pixels and merges only when it is let go over a name that can take it: one that lacks something of the dragged branch.
- A finger on a name drags it, a finger anywhere else in a row scrolls the list.
- The name of a merged branch goes into the merge, and a button to fold its commits takes its place. Keep the merged branch in `branches`, so that it keeps its colour.
- After an action taken here, the list scrolls to the last commit of the current branch. Commits that come from somebody else do not move it.
- A button without its callback is disabled, and so is one that has nothing to do: Catch up when nothing is behind, Merge when nothing is ahead.
- While your app works, set `isDisabled`. Rows still open.
- All rows are in the page. Only those near the window are moved, so [a thousand commits](/components/branches/#long-history) work: a change takes less than 50 ms, on a slow phone about 150 ms, and the very first press there about half a second. For more, load the older ones when they are asked for.

## Styling Reference

### CSS Classes

- `.branches` - The card.
- `.branches__header`, `.branches__icon`, `.branches__repository`, `.branches__current`, `.branches__undo` - The head.
- `.branches__graph`, `.branches__sheet`, `.branches__lines`, `.branches__rows` - The scrolling list with the drawing under it.
- `.branches__commit`, `.branches__text`, `.branches__press`, `.branches__title`, `.branches__description` - A row.
- `.branches__names`, `.branches__name`, `.branches__mark`, `.branches__word`, `.branches__fold` - What stands at its end. The mark (our icon in a name) is not there in a card narrower than 360px.
- `.branches__actions`, `.branches__action` - What an open commit shows.
- `.branches__footer`, `.branches__status`, `.branches__buttons`, `.branches__button` - The foot.

### CSS Variables

| Variable                                  | Default                                    | Description                                        |
| ----------------------------------------- | ------------------------------------------ | -------------------------------------------------- |
| `--branches-line-0` … `--branches-line-4` | the accent, violet, green, orange, magenta | Colours of the lines; the first is the main branch |
| `--branches-on`                           | dark or light, whichever can be read       | Words on the name of the current branch            |
| `--branches-ground`                       | `var(--surface)`                           | Inside of a hollow dot                             |
| `--branches-row`                          | 44px, more with a larger text              | Height of a row; the drawing grows with it         |

Set them on `.branches` or by `class`. A value on a parent has no effect.

### Data Attributes

- `.branches__commit[data-open]` - It shows its actions.
- `.branches__commit[data-empty]`, `[data-stopped]` - The state of the commit.
- `.branches__commit[data-pale]` - Another branch is looked at.
- `.branches__name[aria-pressed="true"]` - The current branch.
- `.branches__name[data-held]`, `[data-drop]` - It is dragged, or would take the dragged one.
- `.branches__sheet[data-dragging]` - A name is dragged.

## API Reference

See the [full module API](/api/rivetjs/ui/branches/) for every named export.

### Branches

| Prop             | Type                                                                          | Default                  | Description                                                |
| ---------------- | ----------------------------------------------------------------------------- | ------------------------ | ---------------------------------------------------------- |
| `commits`        | `readonly BranchesCommit[]`                                                   | -                        | The newest first.                                          |
| `branches`       | `readonly BranchesBranch[]`                                                   | -                        | Name, last commit, colour.                                 |
| `current`        | `string`                                                                      | -                        | Name of the branch somebody is on.                         |
| `mainBranch`     | `string`                                                                      | the first of `branches`  | Runs in the first lane; the others are compared with it.   |
| `repository`     | `Content`                                                                     | -                        | Stands in the header.                                      |
| `folded`         | `readonly string[] \| Signal<readonly string[]> \| (() => readonly string[])` | -                        | Names of merged branches whose commits are put away.       |
| `defaultFolded`  | `readonly string[]`                                                           | -                        | The same at the start.                                     |
| `onFoldedChange` | `(names: readonly string[]) => void`                                          | -                        | A branch was folded or unfolded.                           |
| `opened`         | `string \| null \| Signal<string \| null> \| (() => string \| null)`          | -                        | Id of the commit that shows its actions.                   |
| `defaultOpened`  | `string \| null`                                                              | -                        | The same at the start.                                     |
| `onOpenedChange` | `(id: string \| null) => void`                                                | -                        | A commit was opened or closed.                             |
| `openRows`       | `number \| ((commit) => number)`                                              | `0.95`                   | How much an open commit grows, in rows.                    |
| `onSwitch`       | `(name: string) => void`                                                      | -                        | A name was pressed.                                        |
| `onMerge`        | `(from: string, into: string) => void`                                        | -                        | A merge was asked for. Without it names cannot be dragged. |
| `onBranch`       | `(commitId: string) => void`                                                  | -                        | A new branch from this commit.                             |
| `onCommit`       | `() => void`                                                                  | -                        | Commit on the main branch.                                 |
| `onCatchUp`      | `(name: string) => void`                                                      | -                        | The branch should get what is new on the main one.         |
| `onCancelMerge`  | `(commitId: string) => void`                                                  | -                        | Gives up the merge that has stopped.                       |
| `onResolveMerge` | `(commitId: string) => void`                                                  | -                        | The merge that has stopped can go on.                      |
| `onUndo`         | `() => void`                                                                  | -                        | Undo was pressed. Without it there is no button.           |
| `canUndo`        | `boolean`                                                                     | `true`                   | There is something to undo.                                |
| `isDisabled`     | `boolean`                                                                     | `false`                  | Nothing can be asked for.                                  |
| `labels`         | `Partial<BranchesLabels>`                                                     | -                        | The words, see Labels.                                     |
| `children`       | `Content`                                                                     | Header, Graph and Footer | Your own arrangement of the parts.                         |

### Branches.Graph

| Prop       | Type                                        | Default | Description                                                                    |
| ---------- | ------------------------------------------- | ------- | ------------------------------------------------------------------------------ |
| `children` | `(commit: () => BranchesCommit) => Content` | -       | One row: `(commit) => <Branches.Commit commit={commit()}>…</Branches.Commit>`. |

### Branches.Commit and Branches.Text

`children` is content or a function that gets the state of the row: `commit()`, `title()`, `description()`, `color()`, `isCurrent()`, `isOpen()`, `names()`, `toggle()` and `defaultChildren()`. `useBranchesCommit()` gives the same to a component inside. The row stays one button, and links and buttons in `Text` keep their own press. `Names` has to stand directly in `Commit`.

### Branches.Names and Branches.Name

| Prop             | Type                                                 | Default | Description                                                                |
| ---------------- | ---------------------------------------------------- | ------- | -------------------------------------------------------------------------- |
| `Names children` | `(end: () => BranchesEnd) => Content`                | -       | One of them. `end()` has a `type`, `"name"` or `"fold"`, and a `branch`.   |
| `Name branch`    | `string`                                             | -       | From `end().branch`.                                                       |
| `Name children`  | `Content \| ((state: BranchesNameState) => Content)` | -       | What is seen in it: `name`, `color()`, `isCurrent()`, `defaultChildren()`. |

### Other parts

| Part                            | Props             | Description                                                      |
| ------------------------------- | ----------------- | ---------------------------------------------------------------- |
| `Header`, `Footer`, `Buttons`   | `div` attributes  | Hold the parts below                                             |
| `Icon`, `Repository`, `Current` | `span` attributes | Icon, `repository`, "on photos"                                  |
| `Title`, `Description`          | `span` attributes | The two lines of a commit                                        |
| `Undo`, `BranchHere`            | Button            | Ask for `onUndo` and `onBranch`                                  |
| `CopyId`                        | CopyButton        | Copies the whole id, shows its first seven characters            |
| `Fold`                          | `branch`          | Puts the commits of a merged branch away                         |
| `Actions`                       | `children`        | Drawn when the commit is opened for the first time               |
| `Status`                        | `div` attributes  | How the current branch stands to the main one                    |
| `SideButton`, `MainButton`      | Button            | New branch and Commit, Catch up and Merge, or Cancel and Resolve |

### useBranches

Inside a `Branches`: `current()`, `main()`, `branches()`, `ahead()`, `behind()`, `status()`, `stopped()`, `opened()`, `folded()`, `canUndo()`, `canMerge(from, into)`, and the actions `switchTo(name)`, `merge(from, into)`, `startMerge(name)`, `branchFrom(id)`, `commit()`, `catchUp()`, `cancel()`, `resolve()`, `undo()`, `open(id)` and `fold(name, isFolded)`.

### Labels

| Label                            | Default                                                | Description                             |
| -------------------------------- | ------------------------------------------------------ | --------------------------------------- |
| `graph`                          | "Commits"                                              | Name of the list                        |
| `on`                             | "on"                                                   | Before the current branch               |
| `undo`                           | "Undo"                                                 | Name of the button                      |
| `empty`, `emptyDescription`      | "Nothing committed yet", "Your next commit goes here"  | A branch without a commit               |
| `branchHere`                     | "Branch from here"                                     | In an open commit                       |
| `copyId`, `copied`               | "Copy the id", "Copied"                                | The button with the id                  |
| `fold(name, count)`, `unfold(…)` | "Fold 2 commits of photos"                             | Name of the fold button                 |
| `open(count)`                    | "2 branches not merged yet"                            | Status on the main branch               |
| `distance(main, ahead, behind)`  | "2 ahead of main, 1 behind"                            | Status on another branch                |
| `stopped(from, into, reason)`    | "2 files differ between photos and main"               | Status of a merge that has stopped      |
| `pick(from, into)`               | "Merge photos into main? Enter merges, Escape cancels" | While a target is chosen by key         |
| `newBranch`, `commit`            | "New branch", "Commit"                                 | The buttons on the main branch          |
| `catchUp`, `merge(main)`         | "Catch up", "Merge into main"                          | The buttons on another branch           |
| `cancel`, `resolve`              | "Cancel", "Resolve"                                    | The buttons of a merge that has stopped |

## Accessibility

- One commit is a stop of the Tab key. Up, Down, Home and End go from commit to commit, Enter opens one.
- Merging without a drag: the button, or M on a name. The arrows choose the other branch, Enter merges, Escape cancels.
- Escape also ends a drag.
- The status is spoken when it changes. The drawing is hidden from screen readers: titles, names and the status say the same.
- With reduced motion everything is in its new place at once.
- Without JavaScript the picture is complete and can be scrolled.

## Related Components

- [DiffReview](/components/diff-review/) - answers for the files that differ
- [Timeline](/components/timeline/) - things in order, without branches
- [Checkpoint](/components/checkpoint/) - goes back to an earlier state
