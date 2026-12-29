import { Icon } from "@rivetjs/kit/icon";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Aside } from "@rivetjs/ui/aside";
import { Kbd } from "@rivetjs/ui/kbd";
import { Navbar } from "@rivetjs/ui/navbar";
import { Anchor } from "lucide";

export const head = { title: "Aside: Not on phones" };

const SHORTCUTS = [
  { keys: "N", what: "New note" },
  { keys: "/", what: "Search" },
  { keys: "E", what: "Archive" },
];

// #region demo
export default function NotesApp() {
  return (
    <AppLayout>
      <Navbar>
        <Navbar.Brand href="#">
          <Icon icon={Anchor} size={16} />
          <span>Harbour</span>
        </Navbar.Brand>
        <AppLayout.Title>Notes</AppLayout.Title>
        <Navbar.Spacer />
        <Aside.Trigger id="anp-trigger" />
      </Navbar>
      <AppLayout.Page class="p-6">
        <h1 class="text-xl font-semibold">Notes</h1>
      </AppLayout.Page>
      <Aside id="anp" phone="hidden" aria-label="Shortcuts">
        <h2 class="text-sm font-semibold">Shortcuts</h2>
        <dl class="mt-3 flex flex-col gap-3 text-sm">
          {SHORTCUTS.map((shortcut) => (
            <div class="flex items-center justify-between">
              <dt class="text-muted">{shortcut.what}</dt>
              <dd>
                <Kbd>{shortcut.keys}</Kbd>
              </dd>
            </div>
          ))}
        </dl>
      </Aside>
    </AppLayout>
  );
}
// #endregion
