import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { Navbar } from "@rivetjs/ui/navbar";
import { Hexagon } from "lucide";

export const head = { title: "Navbar: Responsive Mobile Menu" };

// #region demo
const LINKS = ["Features", "Pricing", "Customers", "Blog"];

export function ResponsiveMobileMenu() {
  return (
    <Navbar>
      <Navbar.Trigger />
      <Navbar.Brand href="#top">
        <Icon icon={Hexagon} size={22} />
        <span>Northwind</span>
      </Navbar.Brand>
      <Navbar.Content>
        {LINKS.map((link) => (
          <Navbar.Item href={`#${link.toLowerCase()}`}>{link}</Navbar.Item>
        ))}
      </Navbar.Content>
      <Navbar.Spacer />
      <Button size="sm">Sign up</Button>
    </Navbar>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="min-h-dvh">
      <ResponsiveMobileMenu />
    </div>
  );
}
