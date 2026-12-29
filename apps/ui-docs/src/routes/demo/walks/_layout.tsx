import type { LayoutProps } from "@rivetjs/router";
import { navigate, onNavigate, useParams } from "@rivetjs/router/client";
import { For } from "@rivetjs/runtime/dom";
import { SwipeBack } from "@rivetjs/ui/swipe-back";
import { WALKS } from "../../../demo/walks.ts";

let cameFromList = false;

/** Back in the history. Settles when the router shows the list. */
const goBack = () =>
  new Promise<void>((resolve) => {
    const stop = onNavigate(() => () => {
      stop();
      resolve();
    });
    // Someone who opened a link to a walk has no list to go back to.
    if (cameFromList) history.back();
    else void navigate("/demo/walks/", { replace: true, focus: false });
    cameFromList = false;
  });

// Stays mounted from walk to walk: the list keeps its place, the child route is the page over it.
export default function Walks({ url, children }: LayoutProps) {
  const params = useParams<"demo/walks/[id]">();
  return (
    <div class="mx-auto flex h-dvh max-w-md flex-col bg-background text-foreground">
      <p class="m-0 truncate border-b border-separator px-6 py-3 text-sm text-muted" data-address="">
        {url().pathname}
      </p>
      <SwipeBack class="min-h-0 w-full flex-1" isOpen={params().id !== undefined} onBack={goBack}>
        <SwipeBack.Under>
          <h1 class="m-0 px-6 pt-6 pb-3 text-2xl font-semibold">Walks</h1>
          <ul class="m-0 list-none p-0">
            <For each={WALKS} by={(walk) => walk.id}>
              {(walk) => (
                <li>
                  <a
                    class="flex items-center gap-4 px-6 py-3 text-foreground no-underline -outline-offset-2 active:bg-default"
                    href={`/demo/walks/${walk().id}/`}
                    onClick={() => (cameFromList = true)}
                  >
                    <img class="size-14 flex-none rounded-2xl object-cover" src={walk().image} alt="" />
                    <span class="flex flex-col">
                      <span class="font-medium">{walk().title}</span>
                      <span class="text-sm text-muted">
                        {walk().place}, {walk().length}
                      </span>
                    </span>
                  </a>
                </li>
              )}
            </For>
          </ul>
        </SwipeBack.Under>
        <SwipeBack.Page aria-label="Walk" role="region">
          {children}
          <SwipeBack.Button variant="overlay" class="absolute start-3 top-3" aria-label="Back to all walks" />
        </SwipeBack.Page>
      </SwipeBack>
    </div>
  );
}
