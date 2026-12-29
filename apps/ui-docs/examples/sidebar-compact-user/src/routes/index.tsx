import { Icon } from "@rivetjs/kit/icon";
import { Anchor, Bell, ChevronsUpDown, House, LogOut, Search, Settings, User } from "lucide";
import { Avatar } from "@rivetjs/ui/avatar";
import { Dropdown } from "@rivetjs/ui/dropdown";
import { Label } from "@rivetjs/ui/label";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "Sidebar: compact with a user menu" };

// #region demo
export default function SidebarCompactUser() {
  return (
    <AppLayout collapsible="icon">
      <Navbar>
        <Sidebar.Trigger id="scu-trigger" />
        <Navbar.Brand href="#">
          <Icon icon={Anchor} size={16} />
          <span>Harbour</span>
        </Navbar.Brand>
        <AppLayout.Title>Home</AppLayout.Title>
      </Navbar>
      <Sidebar>
        <Sidebar.Header>
          <Sidebar.Menu>
            <Sidebar.MenuItem>
              <Sidebar.MenuButton size="lg">
                <Avatar size="sm" color="accent">
                  <Avatar.Fallback>AC</Avatar.Fallback>
                </Avatar>
                <span class="font-medium">Acme Crew</span>
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
          </Sidebar.Menu>
        </Sidebar.Header>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.Menu>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton id="scu-home" href="#home" isCurrent>
                  <Icon icon={House} size={16} />
                  <span>Home</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href="#search">
                  <Icon icon={Search} size={16} />
                  <span>Search</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href="#notifications">
                  <Icon icon={Bell} size={16} />
                  <span>Notifications</span>
                </Sidebar.MenuButton>
                <Sidebar.MenuBadge color="danger">3</Sidebar.MenuBadge>
              </Sidebar.MenuItem>
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
        <Sidebar.Footer>
          <Sidebar.Menu>
            <Sidebar.MenuItem>
              <Dropdown>
                <Sidebar.MenuButton id="scu-user" size="lg" aria-label="Account menu">
                  <Avatar size="sm">
                    <Avatar.Fallback name="Mira Kovač" />
                  </Avatar>
                  <span class="flex flex-col leading-tight">
                    <span class="font-medium">Mira Kovač</span>
                    <span class="text-xs text-muted">mira@example.com</span>
                  </span>
                  <Icon icon={ChevronsUpDown} size={16} class="ms-auto" />
                </Sidebar.MenuButton>
                <Dropdown.Popover placement="top start">
                  <Dropdown.Menu aria-label="Account">
                    <Dropdown.Item id="profile" textValue="Profile">
                      <Icon icon={User} size={16} />
                      <Label>Profile</Label>
                    </Dropdown.Item>
                    <Dropdown.Item id="settings" textValue="Settings">
                      <Icon icon={Settings} size={16} />
                      <Label>Settings</Label>
                    </Dropdown.Item>
                    <Dropdown.Item id="logout" textValue="Log out">
                      <Icon icon={LogOut} size={16} />
                      <Label>Log out</Label>
                    </Dropdown.Item>
                  </Dropdown.Menu>
                </Dropdown.Popover>
              </Dropdown>
            </Sidebar.MenuItem>
          </Sidebar.Menu>
        </Sidebar.Footer>
      </Sidebar>
      <AppLayout.Page class="p-6">
        <h1 class="text-xl font-semibold">Home</h1>
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion
