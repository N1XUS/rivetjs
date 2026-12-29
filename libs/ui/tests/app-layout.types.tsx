// Type-level checks of `@rivetjs/ui/app-layout` and `@rivetjs/ui/aside` (`tsc -p libs/ui` only).
import { signal } from "@rivetjs/reactivity";
import { AppLayout, rememberedLayout, useAppLayout } from "../src/components/app-layout/index.ts";
import { Aside } from "../src/components/aside/index.ts";

const open = signal(true);

export const ok = () => (
  <AppLayout
    variant="inset"
    links="top"
    collapsible="offcanvas"
    side="right"
    size="sm"
    open={open}
    onOpenChange={(isOpen: boolean) => void isOpen}
    phoneOpen={open}
    asideOpen={() => open()}
    onAsideOpenChange={(isOpen: boolean) => void isOpen}
    menuWidth={280}
    onMenuWidthChange={(width: number, isEnd: boolean) => void [width, isEnd]}
    asideWidth="20rem"
    onAsideWidthChange={(width: number, isEnd: boolean) => void [width, isEnd]}
    scrollMode="content"
    toggleShortcut={false}
    asideToggleShortcut="mod+shift+b"
    reduceMotion
    labels={{ more: "Ще" }}
    navigate={(path, options) => void [path, options]}
    useHref={(href) => href}
    style={{ "--shell-bar": "64px" }}
  >
    <Aside.Trigger class="x" />
    <AppLayout.Title show="always">Orders</AppLayout.Title>
    <AppLayout.Page class="p-6">
      <AppLayout.Toolbar>t</AppLayout.Toolbar>
      <AppLayout.Status>s</AppLayout.Status>
    </AppLayout.Page>
    <Aside resizable minWidth={200} maxWidth="30rem" phone="hidden" aria-label="Facts">
      a
    </Aside>
  </AppLayout>
);

export const remembered = () => <AppLayout {...rememberedLayout("sidebar_state=false")} />;
export const api = (): boolean => useAppLayout().isAsideOpen();
export const props: [AppLayout["Props"], AppLayout["TitleProps"], Aside["Props"]] = [{ variant: "cards" }, { show: "scroll" }, { phone: "sheet" }];

// @ts-expect-error unknown look
export const badVariant = () => <AppLayout variant="floating" />;
// @ts-expect-error unknown scroll mode
export const badScroll = () => <AppLayout scrollMode="window" />;
// @ts-expect-error unknown rest of a shut menu
export const badCollapsible = () => <AppLayout collapsible="mini" />;
// @ts-expect-error the signal of a phone is a signal, not a value
export const badPhone = () => <AppLayout phoneOpen={true} />;
// @ts-expect-error unknown way on a phone
export const badAside = () => <Aside phone="drawer" />;
// @ts-expect-error labels are the ones we know
export const badLabel = () => <AppLayout labels={{ close: "x" }} />;
