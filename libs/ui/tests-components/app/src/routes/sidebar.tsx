// Sidebar on a resumed page, on a card (`variant="cards"`), icons when shut: `#sb-menu` with a person row (`#sb-person`, size lg, opens a menu) and a
// search field on top, `#sb-home` (the page one is on, count `#sb-badge`), `#sb-inbox` (a button, presses in `#sb-pressed`), `#sb-team`
// (a link with pages below, unfolded by `#sb-team-arrow`), `#sb-lists` (a button with pages, open from the start), `#sb-notes` (its
// `#sb-notes-more` shows on hover), `#sb-files` (a group of buttons over its end), `#sb-work` (a page of a page: `#sb-budget`), `#sb-chats`
// (a group that hides in the narrow menu, row `#sb-chat`) and a group at the end (`#sb-end`, `#sb-help`). Trigger `#sb-trigger`, words in
// the bar `#sb-bar-words`; rows of the page `#sb-order` with `#sb-time` at the end;
// `#sb-log` notes every change of the menu beside the page.
import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { CircleHelp, House, Inbox, Users } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Avatar } from "@rivetjs/ui/avatar";
import { Dropdown } from "@rivetjs/ui/dropdown";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "Sidebar" };

export default function SidebarStories() {
  const log = signal("");
  const pressed = signal(0);
  return (
    <AppLayout id="sb" variant="cards" onOpenChange={(isOpen) => log.set(log() + (isOpen ? "o" : "c"))}>
      <Navbar>
        <Sidebar.Trigger id="sb-trigger" />
        <Navbar.Brand>Acme</Navbar.Brand>
        <Navbar.Label id="sb-bar-words">Orders</Navbar.Label>
      </Navbar>
      <Sidebar id="sb-menu">
        <Sidebar.Header>
          <Dropdown>
            <Sidebar.MenuButton id="sb-person" size="lg">
              <Avatar id="sb-face" size="sm">
                <Avatar.Fallback>AL</Avatar.Fallback>
              </Avatar>
              <span id="sb-person-name" class="flex flex-col leading-tight">
                Ada Lovelace
              </span>
            </Sidebar.MenuButton>
            <Dropdown.Popover placement="bottom start">
              <Dropdown.Menu aria-label="Account">
                <Dropdown.Item id="profile">Profile</Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown>
          <Sidebar.Input id="sb-input" placeholder="Search" aria-label="Search" />
        </Sidebar.Header>
        <Sidebar.Separator id="sb-separator" />
        <Sidebar.Content id="sb-content">
          <Sidebar.Group id="sb-first">
            <Sidebar.GroupLabel id="sb-label">Application</Sidebar.GroupLabel>
            <Sidebar.Menu>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton id="sb-home" href="#home" isCurrent>
                  <Icon icon={House} />
                  <span>Home</span>
                </Sidebar.MenuButton>
                <Sidebar.MenuBadge id="sb-badge">24</Sidebar.MenuBadge>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton id="sb-inbox" onPress={() => pressed.set(pressed() + 1)}>
                  <Icon icon={Inbox} />
                  <span>Inbox</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem id="sb-team-item" expandable>
                <Sidebar.MenuButton id="sb-team" href="#team">
                  <Icon icon={Users} />
                  <span>Team</span>
                </Sidebar.MenuButton>
                <Sidebar.MenuExpand id="sb-team-arrow" />
                <Sidebar.MenuSub id="sb-team-pages">
                  <Sidebar.MenuSubItem>
                    <Sidebar.MenuSubButton id="sb-people" href="#people">
                      People
                    </Sidebar.MenuSubButton>
                  </Sidebar.MenuSubItem>
                </Sidebar.MenuSub>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem id="sb-lists-item" expandable defaultExpanded>
                <Sidebar.MenuButton id="sb-lists">
                  <Icon icon={Inbox} />
                  <span>Lists</span>
                  <Sidebar.MenuIndicator id="sb-lists-arrow" />
                </Sidebar.MenuButton>
                <Sidebar.MenuSub id="sb-lists-pages">
                  <Sidebar.MenuSubItem>
                    <Sidebar.MenuSubButton id="sb-today" href="#today">
                      <span>Today</span>
                    </Sidebar.MenuSubButton>
                  </Sidebar.MenuSubItem>
                </Sidebar.MenuSub>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton id="sb-notes" href="#notes">
                  <Icon icon={Inbox} />
                  <span>Notes</span>
                </Sidebar.MenuButton>
                <Sidebar.MenuAction id="sb-notes-more" showOnHover aria-label="More">
                  <Icon icon={Users} size={16} />
                </Sidebar.MenuAction>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton id="sb-files" href="#files">
                  <Icon icon={Inbox} />
                  <span>Files</span>
                </Sidebar.MenuButton>
                <Sidebar.MenuActions aria-label="Files actions">
                  <Sidebar.MenuAction showOnHover aria-label="Add a file">
                    <Icon icon={Users} size={16} />
                  </Sidebar.MenuAction>
                </Sidebar.MenuActions>
              </Sidebar.MenuItem>
              <Sidebar.MenuItem expandable defaultExpanded>
                <Sidebar.MenuButton id="sb-work">
                  <Icon icon={Inbox} />
                  <span>Work</span>
                </Sidebar.MenuButton>
                <Sidebar.MenuSub>
                  <Sidebar.MenuSubItem expandable defaultExpanded>
                    <Sidebar.MenuSubButton>
                      <span>Launch</span>
                    </Sidebar.MenuSubButton>
                    <Sidebar.MenuSub>
                      <Sidebar.MenuSubItem>
                        <Sidebar.MenuSubButton href="#budget">
                          <span id="sb-budget">Budget</span>
                        </Sidebar.MenuSubButton>
                      </Sidebar.MenuSubItem>
                    </Sidebar.MenuSub>
                  </Sidebar.MenuSubItem>
                </Sidebar.MenuSub>
              </Sidebar.MenuItem>
            </Sidebar.Menu>
          </Sidebar.Group>
          <Sidebar.Group id="sb-chats" whenNarrow="hide">
            <Sidebar.GroupLabel>Chats</Sidebar.GroupLabel>
            <Sidebar.Menu>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton id="sb-chat" href="#chat">
                  <span>Churn interviews</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            </Sidebar.Menu>
          </Sidebar.Group>
          <Sidebar.Group id="sb-end" atEnd>
            <Sidebar.Menu>
              <Sidebar.MenuItem>
                <Sidebar.MenuButton id="sb-help" href="#help">
                  <Icon icon={CircleHelp} />
                  <span>Help</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            </Sidebar.Menu>
          </Sidebar.Group>
        </Sidebar.Content>
      </Sidebar>
      <AppLayout.Page id="sb-page">
        <div class="flex justify-between p-6">
          <b id="sb-order">Hotel Miramar</b>
          <b id="sb-time">06:25</b>
        </div>
        <button id="sb-page-button">In the page</button>
        <output id="sb-log">{log()}</output>
        <output id="sb-pressed">{pressed()}</output>
      </AppLayout.Page>
    </AppLayout>
  );
}
