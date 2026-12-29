import { Icon } from "@rivetjs/kit/icon";
import { Anchor, FileText, Folder } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "Sidebar: reduced motion" };

// #region demo
export default function SidebarReducedMotion() {
  return (
    <AppLayout reduceMotion>
      <Navbar>
        <Sidebar.Trigger id="srm-trigger" />
        <Navbar.Brand href="#">
          <Icon icon={Anchor} size={16} />
          <span>Harbour</span>
        </Navbar.Brand>
        <AppLayout.Title>Files</AppLayout.Title>
      </Navbar>
      <Sidebar>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.Menu>
              <Sidebar.MenuItem expandable>
                <Sidebar.MenuTrigger id="srm-files">
                  <Icon icon={Folder} size={16} />
                  <span>Files</span>
                  <Sidebar.MenuIndicator />
                </Sidebar.MenuTrigger>
                <Sidebar.MenuSub>
                  <Sidebar.MenuSubItem>
                    <Sidebar.MenuSubButton href="#notes">
                      <Icon icon={FileText} size={16} />
                      <span>Notes</span>
                    </Sidebar.MenuSubButton>
                  </Sidebar.MenuSubItem>
                </Sidebar.MenuSub>
              </Sidebar.MenuItem>
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
      </Sidebar>
      <AppLayout.Page class="p-6">
        <h1 class="text-xl font-semibold">Files</h1>
        <p class="mt-2 text-sm text-muted">Everything switches at once.</p>
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion
