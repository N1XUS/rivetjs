// What stands at the end of a row, each kind next to an action (user bug 2026-10-09: a count and a `showOnHover` action drawn on top of
// each other). Three layouts in frames of 800 px: `#bd` and `#bd-rtl` (`dir="rtl"`) with the rows `-hover` (count + action under the
// pointer), `-always` (count + action), `-chip` (chip + actions under the pointer), `-chip-always` (chip + actions), `-sm` and `-lg`
// (sizes, count + action under the pointer); `#bd-icon` is shut to its icons, with the row `#bd-icon-item` and a group action.
import { Icon, type IconNode } from "@rivetjs/kit/icon";
import { Archive, CheckCheck, Ellipsis, Folder, Inbox, Plus } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "Sidebar badges" };

const FRAME = "h-[26rem] w-[800px] max-w-full";

/** The link of a row: icon and a name too long for it. */
const Row = (props: { icon: IconNode; name: string; size?: "sm" | "lg" }) => (
  <Sidebar.MenuButton size={props.size} href="#row">
    <Icon icon={props.icon} />
    <span>{props.name} with a name that is much too long</span>
  </Sidebar.MenuButton>
);

/** A row with a count and one action. */
const CountRow = (props: { id: string; count: string; size?: "sm" | "lg"; showOnHover?: boolean }) => (
  <Sidebar.MenuItem id={props.id}>
    <Row icon={Folder} name="Projects" size={props.size} />
    <Sidebar.MenuBadge>{props.count}</Sidebar.MenuBadge>
    <Sidebar.MenuAction showOnHover={props.showOnHover} aria-label="More">
      <Icon icon={Ellipsis} size={16} />
    </Sidebar.MenuAction>
  </Sidebar.MenuItem>
);

/** A row with a chip and two actions. */
const ChipRow = (props: { id: string; showOnHover?: boolean }) => (
  <Sidebar.MenuItem id={props.id}>
    <Sidebar.MenuButton href="#row">
      <Icon icon={Inbox} />
      <span>Inbox with a name that is much too long</span>
      <Sidebar.MenuChip color="danger">3</Sidebar.MenuChip>
    </Sidebar.MenuButton>
    <Sidebar.MenuActions aria-label="Inbox actions">
      <Sidebar.MenuAction showOnHover={props.showOnHover} aria-label="Mark all read">
        <Icon icon={CheckCheck} size={14} />
      </Sidebar.MenuAction>
      <Sidebar.MenuAction showOnHover={props.showOnHover} aria-label="Archive">
        <Icon icon={Archive} size={14} />
      </Sidebar.MenuAction>
    </Sidebar.MenuActions>
  </Sidebar.MenuItem>
);

/** A menu that cannot be shut, with one row of every kind. */
const Rows = (props: { id: string; dir: "ltr" | "rtl" }) => (
  <AppLayout id={props.id} dir={props.dir} contained collapsible="none" toggleShortcut={false} class={FRAME}>
    <Sidebar>
      <Sidebar.Content>
        <Sidebar.Menu>
          <CountRow id={`${props.id}-hover`} count="12" showOnHover />
          <CountRow id={`${props.id}-always`} count="128" />
          <ChipRow id={`${props.id}-chip`} showOnHover />
          <ChipRow id={`${props.id}-chip-always`} />
          <CountRow id={`${props.id}-sm`} count="4" size="sm" showOnHover />
          <CountRow id={`${props.id}-lg`} count="99+" size="lg" showOnHover />
        </Sidebar.Menu>
      </Sidebar.Content>
    </Sidebar>
    <AppLayout.Page>
      <Sidebar.Trigger id={`${props.id}-trigger`} />
    </AppLayout.Page>
  </AppLayout>
);

export default function SidebarBadgesStories() {
  return (
    <div class="flex flex-col gap-4 p-4">
      <Rows id="bd" dir="ltr" />
      <Rows id="bd-rtl" dir="rtl" />
      <AppLayout id="bd-icon" contained defaultOpen={false} toggleShortcut={false} class={FRAME}>
        <Sidebar>
          <Sidebar.Content>
            <Sidebar.Group>
              <Sidebar.GroupLabel id="bd-icon-label">Projects</Sidebar.GroupLabel>
              <Sidebar.GroupAction id="bd-icon-add" aria-label="Add project">
                <Icon icon={Plus} size={16} />
              </Sidebar.GroupAction>
              <Sidebar.Menu>
                <CountRow id="bd-icon-item" count="12" showOnHover />
              </Sidebar.Menu>
            </Sidebar.Group>
          </Sidebar.Content>
        </Sidebar>
        <AppLayout.Page>x</AppLayout.Page>
      </AppLayout>
    </div>
  );
}
