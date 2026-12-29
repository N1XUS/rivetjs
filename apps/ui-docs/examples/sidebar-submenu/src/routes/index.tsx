import { Icon } from "@rivetjs/kit/icon";
import { Anchor, Ellipsis, Folder, Plus } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "Sidebar: sub menus, actions and badges" };

// #region demo
export default function SidebarSubmenu() {
  return (
    <AppLayout>
      <Navbar>
        <Sidebar.Trigger />
        <Navbar.Brand href="#">
          <Icon icon={Anchor} size={16} />
          <span>Harbour</span>
        </Navbar.Brand>
        <AppLayout.Title>Design</AppLayout.Title>
      </Navbar>
      <Sidebar>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.GroupLabel>Projects</Sidebar.GroupLabel>
            <Sidebar.GroupAction aria-label="Add project">
              <Icon icon={Plus} size={16} />
            </Sidebar.GroupAction>
            <Sidebar.Menu>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href="#projects">
                  <Icon icon={Folder} size={16} />
                  <span>Projects</span>
                </Sidebar.MenuButton>
                <Sidebar.MenuBadge>12</Sidebar.MenuBadge>
                <Sidebar.MenuAction showOnHover aria-label="More">
                  <Icon icon={Ellipsis} size={16} />
                </Sidebar.MenuAction>
                <Sidebar.MenuSub>
                  <Sidebar.MenuSubItem>
                    <Sidebar.MenuSubButton id="sbs-design" href="#design" isCurrent>
                      Design
                    </Sidebar.MenuSubButton>
                  </Sidebar.MenuSubItem>
                  <Sidebar.MenuSubItem>
                    <Sidebar.MenuSubButton href="#marketing">Marketing</Sidebar.MenuSubButton>
                  </Sidebar.MenuSubItem>
                  <Sidebar.MenuSubItem>
                    <Sidebar.MenuSubButton href="#travel">Travel</Sidebar.MenuSubButton>
                  </Sidebar.MenuSubItem>
                </Sidebar.MenuSub>
              </Sidebar.MenuItem>
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
      </Sidebar>
      <AppLayout.Page class="p-6">
        <h1 class="text-xl font-semibold">Design</h1>
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion
