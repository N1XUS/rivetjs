// Pages that come from a server: the pagination answers at once, the old rows stay until the new ones are there, the last page pressed wins.
import { computed, signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Pagination } from "@rivetjs/ui/pagination";

export const head = { title: "Pagination: Pages from a server" };

// #region demo
interface Member {
  name: string;
  team: string;
}

const PER_PAGE = 4;
const members: Member[] = [
  { name: "Adelaide Osei", team: "Support" },
  { name: "Bruno Tavares", team: "Design" },
  { name: "Chiara Lombardi", team: "Finance" },
  { name: "Dmytro Koval", team: "Platform" },
  { name: "Elif Aksoy", team: "Design" },
  { name: "Farid Rahimi", team: "Sales" },
  { name: "Greta Lindqvist", team: "Platform" },
  { name: "Hugo Marchand", team: "Support" },
  { name: "Ingrid Solheim", team: "Finance" },
  { name: "Jonas Weber", team: "Sales" },
  { name: "Kavya Nair", team: "Platform" },
  { name: "Liam Byrne", team: "Design" },
];
const total = 46;

/** Stands for a request: the rows of a page after a while. */
const fetchPage = (page: number): Promise<Member[]> =>
  new Promise((resolve) => {
    const first = (page - 1) * PER_PAGE;
    const rows = Array.from({ length: Math.min(PER_PAGE, total - first) }, (_, i) => members[(first + i) % members.length]!);
    setTimeout(() => resolve(rows), 450);
  });

export function WaitingPages() {
  const page = signal(1);
  const shown = signal({ page: 1, rows: members.slice(0, PER_PAGE), isNew: false });
  const isWaiting = computed(() => shown().page !== page());

  const open = async (next: number) => {
    page.set(next);
    const rows = await fetchPage(next);
    // Another page was pressed in the meantime: its rows are on their way.
    if (page() === next) shown.set({ page: next, rows, isNew: true });
  };

  return (
    <div class="flex w-full max-w-md flex-col gap-4">
      <ul
        id="pagination-waiting-rows"
        aria-busy={isWaiting()}
        class="flex h-48 flex-col transition-opacity duration-150 aria-busy:opacity-50 aria-busy:delay-120 motion-reduce:transition-none"
      >
        <For each={() => shown().rows} by={(row, i) => `${shown().page}-${i}`}>
          {(row) => (
            <li
              class={`flex h-12 shrink-0 items-center justify-between gap-4 border-b border-border px-2 motion-reduce:animate-none ${shown().isNew ? "animate-in fade-in slide-in-from-bottom-2" : ""}`}
            >
              <span class="truncate font-medium">{row().name}</span>
              <span class="text-sm text-muted">{row().team}</span>
            </li>
          )}
        </For>
      </ul>
      <p class="px-2 text-sm text-muted tabular-nums">
        <AnimatedNumber value={() => (page() - 1) * PER_PAGE + 1} /> to <AnimatedNumber value={() => Math.min(page() * PER_PAGE, total)} /> of {total}
      </p>
      <Pagination aria-label="Members" total={Math.ceil(total / PER_PAGE)} page={() => page()} onPageChange={open} />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <WaitingPages />
    </div>
  );
}
