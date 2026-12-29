import { Icon } from "@rivetjs/kit/icon";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Button } from "@rivetjs/ui/button";
import { Navbar } from "@rivetjs/ui/navbar";
import { ProgressBar } from "@rivetjs/ui/progress-bar";
import { Sidebar } from "@rivetjs/ui/sidebar";
import { Anchor, CreditCard, Folder, Image, Trash2 } from "lucide";

export const head = { title: "Sidebar: Your own content" };

// #region demo
/** Any element may stand in the footer. This one says nothing beside icons, so it fades away with the names. */
function Storage() {
  return (
    <Sidebar.Group id="scp-storage" whenNarrow="hide">
      <div class="flex flex-col gap-3 rounded-xl bg-default p-4 text-sm whitespace-nowrap">
        <ProgressBar aria-label="Storage" value={82} size="sm">
          <ProgressBar.Track>
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
        <span class="text-muted">41 of 50 GB used</span>
        <Button size="sm" variant="tertiary" class="w-full bg-surface">
          Get more room
        </Button>
      </div>
    </Sidebar.Group>
  );
}

export function FilesSidebar() {
  return (
    <Sidebar>
      <Sidebar.Content>
        <Sidebar.Group>
          <Sidebar.GroupLabel>Files</Sidebar.GroupLabel>
          <Sidebar.Menu>
            <Sidebar.MenuItem>
              <Sidebar.MenuButton href="#all" isCurrent>
                <Icon icon={Folder} size={16} />
                <span>All files</span>
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
            <Sidebar.MenuItem>
              <Sidebar.MenuButton href="#photos">
                <Icon icon={Image} size={16} />
                <span>Photos</span>
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
            <Sidebar.MenuItem>
              <Sidebar.MenuButton href="#trash">
                <Icon icon={Trash2} size={16} />
                <span>Trash</span>
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
            <Sidebar.MenuItem>
              <Sidebar.MenuButton id="scp-billing" isDisabled>
                <Icon icon={CreditCard} size={16} />
                <span>Billing</span>
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
          </Sidebar.Menu>
        </Sidebar.Group>
      </Sidebar.Content>
      <Sidebar.Footer>
        <Storage />
      </Sidebar.Footer>
    </Sidebar>
  );
}
// #endregion

export default function Demo() {
  return (
    <AppLayout>
      <Navbar>
        <Sidebar.Trigger id="scp-trigger" />
        <Navbar.Brand href="#">
          <Icon icon={Anchor} size={16} />
          <span>Harbour</span>
        </Navbar.Brand>
        <AppLayout.Title>All files</AppLayout.Title>
      </Navbar>
      <FilesSidebar />
      <AppLayout.Page class="p-6">
        <h1 class="text-xl font-semibold">All files</h1>
      </AppLayout.Page>
    </AppLayout>
  );
}
