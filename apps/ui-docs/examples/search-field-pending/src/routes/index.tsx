import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { SearchField } from "@rivetjs/ui/search-field";

export const head = { title: "SearchField: Searching" };

// #region demo
const STOPS = ["Riva", "Riva Market", "Old Town", "Harbour", "University", "Hospital"];

export function StopSearch() {
  const found = signal(STOPS);
  const isSearching = signal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const search = (text: string) => {
    clearTimeout(timer);
    isSearching.set(text !== "");
    // Your server answers here.
    timer = setTimeout(
      () => {
        found.set(STOPS.filter((stop) => stop.toLowerCase().includes(text.toLowerCase())));
        isSearching.set(false);
      },
      text ? 900 : 0,
    );
  };

  return (
    <div class="flex w-72 flex-col gap-3">
      <SearchField fullWidth isPending={isSearching()} label="Stop" name="stop" placeholder="Stop or street" onChange={search} />
      <ul class="flex flex-col gap-1.5 px-1 text-sm" id="stops">
        <For each={found()} by={(stop) => stop}>
          {(stop) => <li>{stop()}</li>}
        </For>
      </ul>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-6 [:where(&>*)]:max-w-full">
      <StopSearch />
    </div>
  );
}
