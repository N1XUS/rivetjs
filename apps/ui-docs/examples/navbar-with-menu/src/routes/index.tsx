import { Icon } from "@rivetjs/kit/icon";
import { Navbar } from "@rivetjs/ui/navbar";
import { Hexagon } from "lucide";

export const head = { title: "Navbar: With Menu" };

// #region demo
const LINKS = ["Dashboard", "Projects", "Team", "Settings"];

export function WithMenu() {
  return (
    <Navbar>
      <Navbar.Trigger />
      <Navbar.Brand href="#top">
        <Icon icon={Hexagon} size={22} />
        <span>Northwind</span>
      </Navbar.Brand>
      <Navbar.Content>
        {LINKS.map((link, i) => (
          <Navbar.Item href={`#${link.toLowerCase()}`} isCurrent={i === 0}>
            {link}
          </Navbar.Item>
        ))}
      </Navbar.Content>
    </Navbar>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="min-h-dvh">
      <WithMenu />
    </div>
  );
}
