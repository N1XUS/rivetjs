import { Link } from "@rivetjs/ui/link";
import { Subagents } from "@rivetjs/ui/subagents";
import type { Subagent } from "@rivetjs/ui/subagents";

export const head = { title: "Subagents: Custom Item" };

// #region demo
const AGENTS: Subagent[] = [
  { id: "flats", name: "Flats", status: "done", detail: "3 fit your budget" },
  { id: "schools", name: "Schools", status: "running", detail: "Checking free places" },
];
const READ: Record<string, string> = { flats: "40 pages", schools: "6 pages" };

export function CustomItem() {
  return (
    <Subagents class="max-w-md" agents={AGENTS}>
      <Subagents.Header />
      <Subagents.List>
        {({ agent }) => (
          <Subagents.Item agent={agent()} action={() => <span class="shrink-0 text-sm text-muted tabular-nums">{READ[agent().id]}</span>}>
            {agent().id === "flats" && (
              <Link id="found" class="text-[13px]" href="#flats">
                Harbour Street, 3 rooms
              </Link>
            )}
          </Subagents.Item>
        )}
      </Subagents.List>
    </Subagents>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CustomItem />
    </div>
  );
}
