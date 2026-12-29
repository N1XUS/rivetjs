import { Icon } from "@rivetjs/kit/icon";
import { Navbar } from "@rivetjs/ui/navbar";
import { Hexagon, Menu, X } from "lucide";

export const head = { title: "Navbar: Menu Toggle" };

// #region demo
const LINKS = ["Dashboard", "Projects", "Team"];

export function MenuToggle() {
  return (
    <Navbar>
      <Navbar.Trigger />
      <Navbar.Trigger class="[--morph-burger-size:24px] [--morph-burger-stroke:2.5px] [--morph-burger-duration:480ms]" />
      <Navbar.Trigger class="group">
        <Icon icon={Menu} size={20} class="group-aria-expanded:hidden" />
        <Icon icon={X} size={20} class="hidden group-aria-expanded:block" />
      </Navbar.Trigger>
      <Navbar.Brand href="#top">
        <Icon icon={Hexagon} size={22} />
        <span>Northwind</span>
      </Navbar.Brand>
      <Navbar.Content>
        {LINKS.map((link) => (
          <Navbar.Item href={`#${link.toLowerCase()}`}>{link}</Navbar.Item>
        ))}
      </Navbar.Content>
    </Navbar>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="min-h-dvh">
      <MenuToggle />
    </div>
  );
}
