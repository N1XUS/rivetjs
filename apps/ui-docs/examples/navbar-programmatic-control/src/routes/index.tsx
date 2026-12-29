import { Icon } from "@rivetjs/kit/icon";
import { Hexagon } from "lucide";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Navbar, useNavbar } from "@rivetjs/ui/navbar";

export const head = { title: "Navbar: Programmatic Control" };

// #region demo
function MenuState() {
  const navbar = useNavbar();
  return <Navbar.Label id="navbar-menu-state">Menu {navbar.isMenuOpen() ? "open" : "closed"}</Navbar.Label>;
}

export function ProgrammaticControl() {
  const isMenuOpen = signal(false);
  return (
    <div>
      <Navbar menuOpen={isMenuOpen}>
        <Navbar.Trigger />
        <Navbar.Brand>
          <Icon icon={Hexagon} size={20} />
          <span>Northwind</span>
          <MenuState />
        </Navbar.Brand>
        <Navbar.Content>
          <Navbar.Item href="#profile">Profile</Navbar.Item>
          <Navbar.Item href="#logout">Log out</Navbar.Item>
        </Navbar.Content>
      </Navbar>
      <div class="p-6">
        <Button id="navbar-open-menu" variant="secondary" onPress={() => isMenuOpen.set(true)}>
          Open menu from outside
        </Button>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="min-h-dvh">
      <ProgrammaticControl />
    </div>
  );
}
