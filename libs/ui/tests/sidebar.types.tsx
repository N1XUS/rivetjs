// Type-level checks of `@rivetjs/ui/sidebar` (`tsc -p libs/ui` only): props of the parts, `Sidebar["…Props"]`, what is refused.
import { signal } from "@rivetjs/reactivity";
import { AppLayout } from "../src/components/app-layout/index.ts";
import { Sidebar, useSidebarPages } from "../src/components/sidebar/index.ts";

const open = signal(true);

export const ok = () => (
  <AppLayout>
    <Sidebar resizable minWidth={200} maxWidth="30rem" class="x">
      <Sidebar.Header>
        <Sidebar.Input placeholder="Search" />
      </Sidebar.Header>
      <Sidebar.Separator />
      <Sidebar.Content>
        <Sidebar.Group atEnd>
          <Sidebar.GroupLabel>Label</Sidebar.GroupLabel>
          <Sidebar.Menu showGuideLines="hover">
            <Sidebar.MenuItem isExpanded={open} onExpandedChange={(isExpanded: boolean) => void isExpanded}>
              <Sidebar.MenuButton isCurrent={() => open()} size="lg" variant="outline" href="/" closeMobileOnAction={false}>
                Home
              </Sidebar.MenuButton>
              <Sidebar.MenuBadge color="danger">3</Sidebar.MenuBadge>
              <Sidebar.MenuAction showOnHover aria-label="More" />
              <Sidebar.MenuExpand aria-label="Pages" />
              <Sidebar.MenuFlyout>beside</Sidebar.MenuFlyout>
              <Sidebar.MenuSub>
                <Sidebar.MenuSubItem>
                  <Sidebar.MenuSubButton size="sm" isActive>
                    Sub
                  </Sidebar.MenuSubButton>
                </Sidebar.MenuSubItem>
              </Sidebar.MenuSub>
            </Sidebar.MenuItem>
          </Sidebar.Menu>
        </Sidebar.Group>
      </Sidebar.Content>
    </Sidebar>
    <Sidebar.Trigger class="-ml-1" />
  </AppLayout>
);

export const go = (): void => useSidebarPages().setActiveValue("main");
export const props: Sidebar["MenuButtonProps"] = { children: "x", size: "sm" };

// @ts-expect-error the look belongs to AppLayout
export const badVariant = () => <Sidebar variant="cards">x</Sidebar>;
// @ts-expect-error unknown size
export const badSize = () => <Sidebar.MenuButton size="xl">x</Sidebar.MenuButton>;
// @ts-expect-error the name beside an icon comes by itself
export const badTooltip = () => <Sidebar.MenuButton tooltip="Home">x</Sidebar.MenuButton>;
// @ts-expect-error unknown colour
export const badBadge = () => <Sidebar.MenuBadge color="blue">x</Sidebar.MenuBadge>;
