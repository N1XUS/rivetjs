import { Icon } from "@rivetjs/kit/icon";
import { Card } from "@rivetjs/ui/card";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";
import { Anchor, Archive, Inbox, Send, Star } from "lucide";

export const head = { title: "Sidebar: Contained in a panel" };

// #region demo
const FOLDERS = [
  { id: "inbox", label: "Inbox", icon: Inbox, count: 4 },
  { id: "starred", label: "Starred", icon: Star },
  { id: "sent", label: "Sent", icon: Send },
  { id: "archive", label: "Archive", icon: Archive },
];

export function Contained() {
  return (
    <Card id="sbc-panel" class="h-80 w-full max-w-4xl overflow-hidden p-0">
      <AppLayout contained>
        <Navbar>
          <Sidebar.Trigger id="sbc-trigger" />
          <Navbar.Brand href="#">
            <Icon icon={Anchor} size={16} />
            <span>Harbour</span>
          </Navbar.Brand>
          <AppLayout.Title>Inbox</AppLayout.Title>
        </Navbar>
        <Sidebar>
          <Sidebar.Content>
            <Sidebar.Group>
              <Sidebar.GroupLabel>Mail</Sidebar.GroupLabel>
              <Sidebar.Menu>
                {FOLDERS.map((folder, i) => (
                  <Sidebar.MenuItem>
                    <Sidebar.MenuButton id={`sbc-${folder.id}`} href={`#${folder.id}`} isCurrent={i === 0}>
                      <Icon icon={folder.icon} size={16} />
                      <span>{folder.label}</span>
                    </Sidebar.MenuButton>
                    {folder.count ? <Sidebar.MenuBadge>{folder.count}</Sidebar.MenuBadge> : null}
                  </Sidebar.MenuItem>
                ))}
              </Sidebar.Menu>
            </Sidebar.Group>
          </Sidebar.Content>
        </Sidebar>
        <AppLayout.Page class="p-6">
          <p class="text-sm text-muted">The sidebar fills the card's height and collapses inside it.</p>
        </AppLayout.Page>
      </AppLayout>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Contained />
    </div>
  );
}
