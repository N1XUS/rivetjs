import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { UndoBar } from "@rivetjs/ui/undo-bar";

export const head = { title: "UndoBar: Usage" };

// #region demo
const FOLDERS = [
  { id: "lamps", name: "Lamp sketches", about: "12 files, yesterday" },
  { id: "harbour", name: "Harbour photos", about: "48 files, Tuesday" },
  { id: "tax", name: "Tax letters", about: "9 files, 3 March" },
  { id: "songs", name: "Old playlists", about: "31 songs, 2024" },
];

export function Folders() {
  const folders = signal(FOLDERS);
  return (
    <section class="w-full max-w-md">
      <h2 class="mb-4 text-xl font-semibold">Folders</h2>
      <ul class="flex flex-col gap-2">
        <For each={folders()} by={(folder) => folder.id}>
          {(folder) => (
            <li>
              <UndoBar
                id={folder().id}
                announcement={`${folder().name} deleted`}
                onCommit={() => folders.set(folders().filter((each) => each.id !== folder().id))}
              >
                <UndoBar.Content>
                  <span class="min-w-0">
                    <span class="block truncate font-medium">{folder().name}</span>
                    <span class="block text-sm text-muted">{folder().about}</span>
                  </span>
                  <UndoBar.Trigger aria-label={`Delete ${folder().name}`} />
                </UndoBar.Content>
              </UndoBar>
            </li>
          )}
        </For>
      </ul>
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-4 pt-8">
      <Folders />
    </div>
  );
}
