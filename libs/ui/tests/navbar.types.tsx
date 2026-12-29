// Type-level checks of `@rivetjs/ui/navbar` (`tsc -p libs/ui` only): options of the bar, items as links or buttons, `Navbar["…Props"]`,
// `useNavbar`, what is refused.
import { signal } from "@rivetjs/reactivity";

import { Navbar, useNavbar } from "../src/components/navbar/index.ts";

export const ok = () => {
  const open = signal(false);
  const current = signal(true);
  return (
    <Navbar
      position="static"
      size="sm"
      variant="cards"
      maxWidth="xl"
      height="3.5rem"
      whenScrolled="float"
      menuOpen={open}
      navigate={(path, options) => void [path, options]}
      useHref={(href) => href}
      labels={{ menuButton: "Links" }}
      class="x"
    >
      <Navbar.Trigger aria-label="Menu" />
      <Navbar.Brand href="/" name="open">
        Acme
      </Navbar.Brand>
      <Navbar.Content aria-label="Site">
        <Navbar.Item href="/docs" isCurrent={() => current()} forceReload>
          Docs
        </Navbar.Item>
        <Navbar.Item onPress={() => {}}>Action</Navbar.Item>
      </Navbar.Content>
      <Navbar.Spacer />
      <Navbar.Label>Beta</Navbar.Label>
      <Navbar.Separator />
    </Navbar>
  );
};

export const hook = (): void => {
  const bar = useNavbar();
  bar.setMenuOpen(!bar.isMenuOpen());
};

export const props: [Navbar["Props"], Navbar["ItemProps"]] = [{ position: "static" }, { href: "/", isCurrent: true }];

// @ts-expect-error unknown place
export const badPosition = () => <Navbar position="fixed" />;
// @ts-expect-error unknown size
export const badSize = () => <Navbar size="xl" />;
// @ts-expect-error unknown width
export const badMax = () => <Navbar maxWidth="3xl" />;
// @ts-expect-error unknown answer to a scroll
export const badScroll = () => <Navbar whenScrolled="shrink" />;
// @ts-expect-error the menu of a phone is a signal, not a value
export const badMenu = () => <Navbar menuOpen={true} />;
