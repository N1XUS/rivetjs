import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import type { LayoutProps } from "@rivetjs/router";
import { onNavigate } from "@rivetjs/router/client";
import { clientEffect, For } from "@rivetjs/runtime/dom";
import { SwipeBack } from "@rivetjs/ui/swipe-back";
import { ChevronLeft, Disc3, Users } from "lucide";
import { Content, titleOf } from "../../../demo/music/screens.tsx";
import { createStacks, type Stacks, type Tab } from "../../../demo/music/stack.ts";

/** One page, and over it the next one, which is a `Level` again. */
function Level({ stacks, tab, depth }: { stacks: Stacks; tab: Tab; depth: number }) {
  const { path } = untrack(() => stacks.stack(tab)[depth]!);
  const below = untrack(() => stacks.stack(tab)[depth - 1]);
  const above = () => stacks.stack(tab).slice(depth + 1, depth + 2);
  return (
    <SwipeBack class="h-full" isOpen={above().length > 0} onBack={() => stacks.back(depth)}>
      <SwipeBack.Under>
        {below ? (
          // It belongs to the SwipeBack around this one: the page it goes back from is this page.
          <SwipeBack.Button
            variant="overlay"
            class="absolute start-3 top-3 z-1 flex w-auto items-center gap-1 ps-2 pe-4 text-sm font-medium"
            aria-label={`Back to ${titleOf(below.path)}`}
          >
            <Icon icon={ChevronLeft} />
            {titleOf(below.path)}
          </SwipeBack.Button>
        ) : null}
        <Content path={path} />
      </SwipeBack.Under>
      <SwipeBack.Page>
        <For each={above()} by={(screen) => screen.key}>
          {() => <Level stacks={stacks} tab={tab} depth={depth + 1} />}
        </For>
      </SwipeBack.Page>
    </SwipeBack>
  );
}

/** A link to where the tab was left. */
function TabLink({ stacks, tab, icon, label }: { stacks: Stacks; tab: Tab; icon: typeof Disc3; label: string }) {
  return (
    <a
      class="flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium text-muted no-underline -outline-offset-2 aria-[current]:text-accent"
      href={stacks.path(tab)}
      aria-current={stacks.tab() === tab ? "true" : undefined}
      onClick={(event) => stacks.pick(tab, event)}
    >
      <Icon icon={icon} size={22} />
      {label}
    </a>
  );
}

// Stays mounted from page to page, and draws every page of both stacks. The routes below it give an address, a title and a 404.
export default function Music({ url, children }: LayoutProps) {
  const stacks = createStacks(untrack(url).pathname);
  clientEffect(() => onNavigate(stacks.follow), { when: "interaction" });
  return (
    <div class="mx-auto flex h-dvh max-w-md flex-col bg-background text-foreground">
      <p class="m-0 truncate border-b border-separator px-5 py-3 text-sm text-muted" data-address="">
        {stacks.path(stacks.tab())}
      </p>
      <main class="min-h-0 flex-1">
        <div class="h-full" hidden={stacks.tab() !== "albums"}>
          <Level stacks={stacks} tab="albums" depth={0} />
        </div>
        <div class="h-full" hidden={stacks.tab() !== "artists"}>
          <Level stacks={stacks} tab="artists" depth={0} />
        </div>
        {children}
      </main>
      <nav class="flex border-t border-separator" aria-label="Tabs">
        <TabLink stacks={stacks} tab="albums" icon={Disc3} label="Albums" />
        <TabLink stacks={stacks} tab="artists" icon={Users} label="Artists" />
      </nav>
    </div>
  );
}
